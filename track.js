/* ChanTheory v1.60.620 —— 分析档案跟进引擎（TRK）
   ================================================================
   解决一个真问题：台账（chan_rv_scan_v1）只记「当时怎么判断的」，
   从不回答「后来对了没有」。判据改一次、阈值调一次，没人知道是变好还是变坏。

   本文件只做三件事，且全部是纯函数，便于 node 直接跑单测：
     1) parseCsv   把真实日线 CSV 变成 bars（date/ohlc/vol）
     2) evalRecord 拿「一条记录 + 它之后的真实日线」算触达、止损、止盈、T+N、R
     3) agg        按模块 / 按信号类型聚合出触达率、胜率、期望 R

   口径（写死在代码里，改动必须写报告）：
     · 记录日当天那根 K 线**不参与**评估——记录时点是盘中或盘后，
       用当日收盘价回算等于偷看答案（前视偏差）。只从「记录日之后」的第一根开始。
     · 入场：有买区就等价格回到区间（最低价 <= 区间上沿即视为成交），
       成交价 = min(区间上沿, 当日开盘)；跳空低开到区间下方则按开盘价成交（更真实）。
       没买区就等回踩到单点买价 0.5% 以内。既没买区也没买价 → 用当时现价做「参考基准」，
       只算方向、不算成交、不计入胜率。
     · 止损与止盈同日都触及时，一律按**先止损**计（防守口径；日线看不出盘中先后）。
     · 到期（记录后第 20 个交易日）未破止损/未达止盈：R>=+1 记 win，R<=-0.5 记 loss，
       其余记 flat——不把「没亏」冒充成「对」。
     · 观望记录（watch）只统计「有没有进观察区」，不计胜率。 */
(function (root) {
  "use strict";

  var VER = "1.0.0";
  var H_DEF = 20;                                   /* 到期根数：20 个交易日 ≈ 一个自然月 */
  var PICK_TOL = 0.005;                             /* 单点买价的触达容差 0.5% */

  function num(v) { var n = parseFloat(v); return isFinite(n) ? n : null; }
  function pos(v) { var n = num(v); return (n != null && n > 0) ? n : null; }
  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function r2(v) { return v == null ? null : Math.round(v * 100) / 100; }
  function r3(v) { return v == null ? null : Math.round(v * 1000) / 1000; }

  function dayOf(ms) {
    var d = new Date(ms);
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function dayMs(d) {
    var m = String(d == null ? "" : d).match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : null;
  }

  /* "date,open,high,low,close,volume" → [{d,o,h,l,c,v}]，按日期升序，坏行直接丢 */
  function parseCsv(text) {
    var out = [], t = String(text == null ? "" : text).trim();
    if (!t) return out;
    var lines = t.split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i].trim();
      if (!ln || /^date\s*,/i.test(ln)) continue;
      var p = ln.split(",");
      if (p.length < 5) continue;
      var d = p[0].slice(0, 10);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
      var o = num(p[1]), h = num(p[2]), l = num(p[3]), c = num(p[4]), v = num(p[5]);
      if (o == null || h == null || l == null || c == null) continue;
      if (l > h || l <= 0 || c <= 0) continue;
      out.push({ d: d, o: o, h: h, l: l, c: c, v: v == null ? 0 : v });
    }
    out.sort(function (a, b) { return a.d < b.d ? -1 : (a.d > b.d ? 1 : 0); });
    return out;
  }

  /* 买区：记录里的 buyText("26.78~27.10") 或 buyLo/buyHi 都认，取不到就 null */
  function bandOf(rec) {
    if (!rec) return null;
    var m = String(rec.buyText == null ? "" : rec.buyText)
      .match(/(\d+(?:\.\d+)?)\s*[~\-–—至]\s*(\d+(?:\.\d+)?)/);
    if (m) {
      var a = num(m[1]), b = num(m[2]);
      if (a > 0 && b > 0) return { lo: Math.min(a, b), hi: Math.max(a, b) };
    }
    var lo = pos(rec.buyLo), hi = pos(rec.buyHi);
    if (lo && hi) return { lo: Math.min(lo, hi), hi: Math.max(lo, hi) };
    if (lo && !hi) return { lo: lo, hi: lo };
    if (hi && !lo) return { lo: hi, hi: hi };
    return null;
  }

  /* 从 basis 里认出信号类型：一买/类三买/一卖…… 认不出返回 "" */
  function signalOf(basis) {
    var s = String(basis == null ? "" : basis);
    var m = s.match(/(类[一二三][买卖]|[一二三][买卖点]?)/);
    if (!m) return "";
    var k = m[1].replace(/点$/, "");
    return k;
  }

  function statusText(st) {
    var map = { win: "赢", loss: "亏", flat: "平", open: "未到期", untouched: "未触达",
      watch: "观望", nodata: "无数据", ref: "仅参考" };
    return map[st] || String(st || "");
  }

  /* 核心：一条记录 + 真实日线 → 跟进结论
     rec: {day|at, price, buy, buyLo, buyHi, buyText, stop, tp, watch, basis}
     bars: parseCsv 的结果（必须覆盖记录日之后）
     opt:  {horizon: 20, tol: 0.005}
     返回：{st, mode, entry, entryDay, exit, exitDay, reason, ret, t1,t3,t5,t10,t20, mfe, mae, R, bars, after, need} */
  function evalRecord(rec, bars, opt) {
    opt = opt || {};
    var H = opt.horizon || H_DEF;
    var tol = (opt.tol == null) ? PICK_TOL : opt.tol;
    var out = { ver: VER, st: "nodata", after: 0, watch: !!(rec && rec.watch) };
    if (!rec) return out;

    var arr = bars || [];
    var recDay = rec.day || (rec.at ? dayOf(rec.at) : "");
    if (!recDay) return out;

    /* 只看记录日之后：当日那根是「当时看得见或看不见都说不清」的一根，一律剔除 */
    var after = [];
    for (var i = 0; i < arr.length; i++) {
      var b = arr[i];
      if (b && b.d && b.d > recDay) after.push(b);
    }
    out.after = after.length;
    if (!after.length) return out;

    var band = bandOf(rec);
    var pick = pos(rec.buy);
    var ref = pos(rec.price);
    var stop = pos(rec.stop), tp = pos(rec.tp);

    var i0 = -1, entry = null, mode = "";
    if (band) {
      mode = "band";
      out.need = r2(band.lo);
      for (var j = 0; j < after.length; j++) {
        var bj = after[j];
        if (bj.l != null && bj.l <= band.hi) {
          i0 = j;
          var o0 = (bj.o != null) ? bj.o : band.hi;
          entry = Math.min(band.hi, o0);
          if (entry < band.lo) entry = o0;            /* 跳空低开在区间下方 → 按开盘价成交 */
          break;
        }
      }
    } else if (pick) {
      mode = "pick";
      /* 浮点坑：10*1.005 = 10.049999999999999，直接比较会把「刚好踩到 10.05」判成没触达。
         统一 round 到 3 位再比（A 股最小报价单位 0.01，3 位足够）。 */
      var hitPx = Math.round(pick * (1 + tol) * 1000) / 1000;
      out.need = hitPx;
      for (var k = 0; k < after.length; k++) {
        var bk = after[k];
        if (bk.l != null && bk.l <= hitPx) {
          i0 = k;
          entry = Math.min(hitPx, (bk.o != null ? bk.o : hitPx));
          break;
        }
      }
    } else if (ref) {
      mode = "ref";
      i0 = 0;
      entry = ref;
      out.need = ref;
    }
    out.mode = mode;

    if (i0 < 0) {
      out.st = (rec.watch ? "watch" : "untouched");
      return out;
    }
    if (!(entry > 0)) { out.st = "nodata"; return out; }

    out.entry = r3(entry);
    out.entryDay = after[i0].d;
    out.i0 = i0;

    var endIdx = Math.min(after.length - 1, i0 + H - 1);
    var mfe = -Infinity, mae = Infinity, exit = null, exitDay = "", reason = "";
    for (var q = i0; q <= endIdx; q++) {
      var bq = after[q];
      if (bq.h != null && bq.h > mfe) mfe = bq.h;
      if (bq.l != null && bq.l < mae) mae = bq.l;
      if (stop && bq.l != null && bq.l <= stop) { exit = stop; exitDay = bq.d; reason = "stop"; break; }
      if (tp && bq.h != null && bq.h >= tp) { exit = tp; exitDay = bq.d; reason = "tp"; break; }
    }
    if (exit == null) {
      exit = after[endIdx].c;
      exitDay = after[endIdx].d;
      reason = (endIdx - i0 + 1 >= H) ? "expire" : "running";
    }

    out.reason = reason;
    out.exit = r3(exit);
    out.exitDay = exitDay;
    out.bars = endIdx - i0 + 1;
    out.ret = r2((exit / entry - 1) * 100);

    var hz = [1, 3, 5, 10, 20];
    for (var z = 0; z < hz.length; z++) {
      var idx = i0 + hz[z] - 1;
      var bb = (idx <= after.length - 1) ? after[idx] : null;
      out["t" + hz[z]] = (bb && bb.c != null) ? r2((bb.c / entry - 1) * 100) : null;
    }

    var risk = (stop && stop < entry) ? (entry - stop) : null;
    out.riskPct = risk ? r2((1 - stop / entry) * 100) : null;
    out.R = risk ? r2((exit - entry) / risk) : null;
    out.mfe = (mfe > -Infinity) ? r2((mfe / entry - 1) * 100) : null;
    out.mae = (mae < Infinity) ? r2((mae / entry - 1) * 100) : null;

    if (reason === "stop") out.st = "loss";
    else if (reason === "tp") out.st = "win";
    else if (reason === "expire") {
      if (out.R != null) out.st = (out.R >= 1) ? "win" : (out.R <= -0.5 ? "loss" : "flat");
      else out.st = (out.ret >= 8) ? "win" : (out.ret <= -4 ? "loss" : "flat");
    } else out.st = "open";

    /* 参考基准（没给买区也没给买价）：只算方向、不算成交。原状态留在 sub 里，
       聚合与 UI 都按「不算成交」处理——不拿当时现价冒充「买到了」。 */
    if (mode === "ref") { out.sub = out.st; out.st = "ref"; }
    if (out.watch) {
      out.sub = out.sub || out.st;
      out.st = "watch_" + out.st;
    }
    return out;
  }

  /* 分组聚合：items = [{mod, sig, trk}]
     只有「真正成交过」的样本（st 不以 watch_/ref/untouched/nodata 开头）才进胜率分母 */
  function blank() {
    return { n: 0, touched: 0, win: 0, loss: 0, flat: 0, open: 0, untouched: 0,
      watch: 0, nodata: 0, ref: 0, sumT5: 0, nT5: 0, sumR: 0, nR: 0,
      sumMFE: 0, sumMAE: 0, nMM: 0, sumRet: 0, nRet: 0 };
  }
  function fold(o, t) {
    if (!t) return;
    o.n++;
    var st = String(t.st || "");
    if (st.indexOf("watch") === 0) { o.watch++; return; }
    if (st === "nodata") { o.nodata++; return; }
    if (st === "untouched") { o.untouched++; return; }
    if (st === "ref") {
      o.ref++;
      if (t.ret != null) { o.sumRet += t.ret; o.nRet++; }
      return;
    }
    o.touched++;
    if (st === "win") o.win++;
    else if (st === "loss") o.loss++;
    else if (st === "flat") o.flat++;
    else o.open++;
    if (t.t5 != null) { o.sumT5 += t.t5; o.nT5++; }
    if (t.R != null) { o.sumR += t.R; o.nR++; }
    if (t.mfe != null && t.mae != null) { o.sumMFE += t.mfe; o.sumMAE += t.mae; o.nMM++; }
    if (t.ret != null) { o.sumRet += t.ret; o.nRet++; }
  }
  function seal(o, key) {
    return {
      key: key, n: o.n, touched: o.touched, win: o.win, loss: o.loss, flat: o.flat,
      open: o.open, untouched: o.untouched, watch: o.watch, nodata: o.nodata, ref: o.ref,
      hitRate: (o.n - o.nodata) > 0 ? r3(o.touched / (o.n - o.nodata)) : null,
      winRate: (o.win + o.loss) > 0 ? r3(o.win / (o.win + o.loss)) : null,
      avgT5: o.nT5 ? r2(o.sumT5 / o.nT5) : null,
      avgR: o.nR ? r2(o.sumR / o.nR) : null,
      expR: o.nR ? r2(o.sumR / o.nR) : null,
      avgMFE: o.nMM ? r2(o.sumMFE / o.nMM) : null,
      avgMAE: o.nMM ? r2(o.sumMAE / o.nMM) : null,
      avgRet: o.nRet ? r2(o.sumRet / o.nRet) : null,
      settled: o.win + o.loss
    };
  }

  function agg(items) {
    var all = blank(), byMod = {}, bySig = {};
    (items || []).forEach(function (x) {
      if (!x || !x.trk) return;
      fold(all, x.trk);
      var m = String(x.mod || "未标模块");
      if (!byMod[m]) byMod[m] = blank();
      fold(byMod[m], x.trk);
      var s = String(x.sig || "");
      if (s) {
        if (!bySig[s]) bySig[s] = blank();
        fold(bySig[s], x.trk);
      }
    });
    var outMod = [], outSig = [], k;
    for (k in byMod) outMod.push(seal(byMod[k], k));
    for (k in bySig) outSig.push(seal(bySig[k], k));
    outMod.sort(function (a, b) { return b.n - a.n; });
    outSig.sort(function (a, b) { return b.n - a.n; });
    return { all: seal(all, "全部"), byMod: outMod, bySig: outSig };
  }

  /* 反哺建议：只提「样本够 + 表现差」的，样本不足一律不说，避免拿 3 条样本砍掉一整个模块 */
  function advice(g, minN) {
    minN = minN || 10;
    var a = [];
    (g && g.byMod ? g.byMod : []).forEach(function (x) {
      if (x.touched < minN) return;
      if (x.winRate != null && x.winRate < 0.4) {
        a.push({ scope: "模块", key: x.key, why: "胜率 " + Math.round(x.winRate * 100) + "%（n=" + x.touched + "）", note: "建议降权或收紧入场条件" });
      } else if (x.avgR != null && x.avgR < 0) {
        a.push({ scope: "模块", key: x.key, why: "期望 R " + x.avgR + "（n=" + x.touched + "）", note: "负期望，建议复核止损距离" });
      }
    });
    (g && g.bySig ? g.bySig : []).forEach(function (x) {
      if (x.touched < minN) return;
      if (x.avgR != null && x.avgR < 0) {
        a.push({ scope: "信号", key: x.key, why: "期望 R " + x.avgR + "（n=" + x.touched + "）", note: "该买点在本市场样本里不赚钱" });
      }
    });
    return a;
  }

  /* 导出 CSV：一行一条记录 + 它的跟进结论 */
  var CSV_HEAD = ["记录时间", "模块", "代码", "名称", "信号", "记录日", "当时现价", "买区", "止损", "止盈",
    "状态", "入场日", "入场价", "退出日", "退出价", "原因", "收益%", "T+1", "T+3", "T+5", "T+10", "T+20",
    "MFE%", "MAE%", "R"];
  function cell(v) {
    if (v == null) return "";
    var s = String(v);
    return /[",\n]/.test(s) ? ('"' + s.replace(/"/g, '""') + '"') : s;
  }
  function toCsv(pairs) {
    var lines = [CSV_HEAD.join(",")];
    (pairs || []).forEach(function (p) {
      var r = p.rec || {}, t = p.trk || {};
      lines.push([r.day || "", p.mod || "", r.code || "", r.name || "", p.sig || "",
        r.day || "", r.price == null ? "" : r.price,
        r.buyText || ((r.buyLo && r.buyHi) ? (r.buyLo + "~" + r.buyHi) : (r.buy || "")),
        r.stop == null ? "" : r.stop, r.tp == null ? "" : r.tp,
        statusText(t.st), t.entryDay || "", t.entry == null ? "" : t.entry,
        t.exitDay || "", t.exit == null ? "" : t.exit, t.reason || "",
        t.ret == null ? "" : t.ret, t.t1 == null ? "" : t.t1, t.t3 == null ? "" : t.t3,
        t.t5 == null ? "" : t.t5, t.t10 == null ? "" : t.t10, t.t20 == null ? "" : t.t20,
        t.mfe == null ? "" : t.mfe, t.mae == null ? "" : t.mae, t.R == null ? "" : t.R
      ].map(cell).join(","));
    });
    return lines.join("\n");
  }

  /* 是否还值得再跑一次：没数据（可能当天还没开盘）/未到期 → 要；已 settle → 不用 */
  function needRefresh(t) {
    if (!t) return true;
    var st = String(t.st || "").replace(/^watch_/, "");
    return (st === "nodata" || st === "open");
  }

  /* ===== v1.60.621 反哺权重 =====
     反哺建议原来是「只建议、不落地」：看完知道一买在跌，但下次还是照旧全信。
     现在可以把建议一键落到一个权重表上（模块 / 信号 → 0~1 的系数），
     并且只用于两件事：①面板上标「已降权 x%」 ②核心结论里披露「这批结论要打折看」。
     绝对不改判据、不改结构位、不自动调参——那属于口径变更，必须人点头。 */
  var W_DEF = 0.6;                 /* 一键降权的默认档：砍到 60% */
  var W_MAXAUDIT = 60;

  function wNorm(o) {
    o = o || {};
    var out = { v: VER, at: num(o.at), sig: {}, mod: {}, audit: [] };
    ["sig", "mod"].forEach(function (k) {
      var s = (o[k] && typeof o[k] === "object") ? o[k] : {};
      Object.keys(s).forEach(function (x) {
        var v = Number(s[x]);
        if (isFinite(v) && v > 0 && v < 1) out[k][x] = r2(v);
      });
    });
    (o.audit || []).forEach(function (x) {
      if (x && x.key) out.audit.push({ at: num(x.at), scope: String(x.scope || ""), key: String(x.key), val: isFinite(Number(x.val)) ? Number(x.val) : 1, why: String(x.why || "") });
    });
    return out;
  }
  /* 取 sig/mod 袋。注意：已经是规范对象时直接返回它自己，不能重新 wNorm 一遍——
     那样返回的是新对象，调用方写进去的值当场丢掉（wSet 曾因此永远读回 100%）。 */
  function wBag(o, scope) {
    var n = (o && o.v === VER && o.sig && o.mod) ? o : wNorm(o);
    return n[scope === "信号" ? "sig" : "mod"];
  }
  function wOf(o, scope, key) {
    var m = wBag(o, scope);
    var v = m[key];
    return (v == null ? 1 : v);
  }
  /* val 给 1 或空 → 恢复（删掉该项）；给 0<val<1 → 降权 */
  function wSet(o, scope, key, val, at, why) {
    var n = wNorm(o), bag = wBag(n, scope), k = String(key || "");
    if (!k) return n;
    var v = Number(val), keep = (isFinite(v) && v > 0 && v < 1);
    if (keep) bag[k] = r2(v); else delete bag[k];
    n.at = num(at) || Date.now();
    n.audit.push({ at: n.at, scope: String(scope || ""), key: k, val: keep ? r2(v) : 1, why: String(why || "") });
    if (n.audit.length > W_MAXAUDIT) n.audit = n.audit.slice(-W_MAXAUDIT);
    return n;
  }
  /* 这批记录命中了哪些已降权项（模块 + 信号），给核心结论披露用 */
  function wHits(o, mod, sigs) {
    var n = wNorm(o), out = [];
    var mv = n.mod[String(mod || "")];
    if (mv != null && mv < 1) out.push({ scope: "模块", key: String(mod || ""), val: mv });
    (sigs || []).forEach(function (s) {
      var v = n.sig[String(s || "")];
      if (v != null && v < 1) out.push({ scope: "信号", key: String(s || ""), val: v });
    });
    return out;
  }

  var API = {
    VER: VER, H_DEF: H_DEF, PICK_TOL: PICK_TOL, W_DEF: W_DEF,
    num: num, pos: pos, r2: r2, r3: r3, dayOf: dayOf, dayMs: dayMs,
    parseCsv: parseCsv, bandOf: bandOf, signalOf: signalOf, statusText: statusText,
    evalRecord: evalRecord, agg: agg, advice: advice, toCsv: toCsv, needRefresh: needRefresh, CSV_HEAD: CSV_HEAD,
    wNorm: wNorm, wOf: wOf, wSet: wSet, wHits: wHits
  };

  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (root) root.TRK = API;
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
