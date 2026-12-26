/* ============================================================================
   Chan-Theory 股评模块 · 页面编排与渲染  gpui.js   v1.60.272
   ----------------------------------------------------------------------------
   依赖（全部为 index.html / chan.js 已提供的全局函数）：
     fetchKlinePromise / klineUrl / parseKline / loadKlines / analyze / esc
   数据链路（全部真实接口，逐条失败只跳过该项，不阻断整份股评）：
     新浪行业/概念板块  → 板块池与成分股
     腾讯 qt.gtimg.cn    → 现价/涨跌幅/量比/换手/PE/PB/市值/外盘
     东财 datacenter     → F10 财务指标、龙虎榜买卖席位
     东财 np-anotice     → 个股公告
     东财 push2ex        → 涨停池（板块内涨停家数、封板资金）
   ========================================================================== */
(function () {
  "use strict";
  var G = window.GP;
  if (!G) { console.warn("[股评] gp.js 未加载"); return; }

  function $(id) { return document.getElementById(id); }
  /* v1.60.277：数值兜底，避免「undefined - 数值 = NaN」污染均线/量能维度 */
  function num(v, dflt) { var n = parseFloat(v); return isFinite(n) ? n : dflt; }
  /* v1.60.277：价位格式化必须容忍 null——观察计划偶尔给不出买区，直接 toFixed 会把整份报告打挂 */
  function px2(v) { var n = parseFloat(v); return isFinite(n) ? n.toFixed(2) : "—"; }
  function pct1(v) { var n = parseFloat(v); return isFinite(n) ? n.toFixed(1) : "—"; }
  /* v1.60.278：null/undefined 一律视为缺失，isFinite(null)=true 曾把 ROE 缺失当 0，并在 toFixed 处打挂 */
  function isFin(v){ return v!==null && v!==undefined && typeof v!=="boolean" && isFinite(v); }
  function esc2(s) {
    if (typeof esc === "function") return esc(String(s == null ? "" : s));
    return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c];
    });
  }
  /* v1.60.272：新浪板块列表与腾讯快照是 GBK 编码，直接 r.text() 会按 UTF-8 解成乱码，
     板块名与个股名全花；这里按字节解码，出现替换字符再退回 GBK。
     原生桥（fetchKlinePromise）作为兜底，桌面浏览器 / WebView 都可走 JS fetch。 */
  function decodeBuf(buf) {
    var s = "";
    try { s = new TextDecoder("utf-8").decode(buf); } catch (e) { s = ""; }
    if (s.indexOf("\ufffd") >= 0) {
      try { var g = new TextDecoder("gbk").decode(buf); if (g && g.indexOf("\ufffd") < 0) return g; } catch (e) {}
    }
    return s;
  }
  function txt(url) {
    if (typeof fetch !== "function" || typeof TextDecoder !== "function") return fetchKlinePromise(url);
    return fetch(url, { cache: "no-store" }).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.arrayBuffer ? r.arrayBuffer() : r.text();
    }).then(function (b) { return (typeof b === "string") ? b : decodeBuf(b); })
      .catch(function () { return fetchKlinePromise(url); });
  }
  function pad2(n) { return n < 10 ? "0" + n : "" + n; }
  function ymd(d) { return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()); }
  function ymd8(d) { return "" + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()); }
  function fmtAmt(v) { if (!isFin(v)) return "—"; return v >= 1e8 ? (v / 1e8).toFixed(1) + " 亿" : (v / 1e4).toFixed(0) + " 万"; }
  function fmtTime(ms) { var d = new Date(ms); return pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes()); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

  /* 并发池：limit 路并发，单路失败只丢该条 */
  function pool(items, limit, fn) {
    var i = 0, out = new Array(items.length), running = 0;
    return new Promise(function (resolve) {
      if (!items.length) return resolve(out);
      function next() {
        if (i >= items.length && running === 0) return resolve(out);
        while (running < limit && i < items.length) {
          (function (k) {
            running++;
            Promise.resolve().then(function () { return fn(items[k], k); })
              .then(function (v) { out[k] = v; }, function () { out[k] = null; })
              .then(function () { running--; next(); });
          })(i++);
        }
      }
      next();
    });
  }

  /* ============================ 取数层 ============================ */
  var CACHE = {};
  function cached(key, ttl, fn) {
    var c = CACHE[key];
    if (c && Date.now() - c.t < ttl) return Promise.resolve(c.v);
    return fn().then(function (v) { CACHE[key] = { t: Date.now(), v: v }; return v; })
      .catch(function () { return null; });
  }

  function symOf(code) {
    code = String(code || "");
    if (/^(5|6|9)/.test(code)) return "sh" + code;
    if (/^(4|8)/.test(code)) return "bj" + code;
    return "sz" + code;
  }
  function emSec(code) {
    code = String(code || "");
    var suf = /^(6|9)/.test(code) ? "SH" : (/^(4|8)/.test(code) ? "BJ" : "SZ");
    return code + "." + suf;
  }
  function limitPct(code) {
    if (/^(30|688)/.test(code)) return 19.8;
    if (/^(4|8)/.test(code)) return 29.8;
    return 9.8;
  }

  function fetchIndustry() {
    return cached("hy", 10 * 60e3, function () {
      return txt("https://vip.stock.finance.sina.com.cn/q/view/newSinaHy.php").then(G.parseSinaList);
    }).then(function (x) { return x || []; });
  }
  function fetchConcepts() {
    return cached("gn", 10 * 60e3, function () {
      return txt("https://vip.stock.finance.sina.com.cn/q/view/newFLJK.php?param=class").then(G.parseSinaList);
    }).then(function (x) { return x || []; });
  }
  function fetchBoard(node, num) {
    var u = "https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/Market_Center.getHQNodeData" +
      "?page=1&num=" + (num || 30) + "&sort=amount&asc=0&node=" + encodeURIComponent(node);
    return txt(u).then(function (t) {
      return G.parseSinaBoard(t);
    }).catch(function () {
      return [];
    });
  }
  function quoteBatch(codes) {
    var uniq = [], seen = {};
    codes.forEach(function (c) { if (c && !seen[c]) { seen[c] = 1; uniq.push(c); } });
    var chunks = [];
    for (var i = 0; i < uniq.length; i += 30) chunks.push(uniq.slice(i, i + 30));
    var out = {};
    return pool(chunks, 3, function (ch) {
      return txt("https://qt.gtimg.cn/q=" + ch.map(symOf).join(",")).then(G.parseTencent);
    }).then(function (list) {
      list.forEach(function (m) { if (m) Object.keys(m).forEach(function (k) { out[k] = m[k]; }); });
      return out;
    });
  }
  function fetchF10(code) {
    return cached("f10_" + code, 6 * 3600e3, function () {
      var f = encodeURIComponent('(SECUCODE="' + emSec(code) + '")');
      var u = "https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPT_F10_FINANCE_MAINFINADATA" +
        "&columns=ALL&pageSize=4&sortColumns=REPORT_DATE&sortTypes=-1&filter=" + f;
      return txt(u).then(function (t) { return G.parseF10(JSON.parse(t)); });
    });
  }
  function fetchAnns(code) {
    return cached("ann_" + code, 60 * 60e3, function () {
      var u = "https://np-anotice-stock.eastmoney.com/api/security/ann?sr=-1&page_size=50&page_index=1" +
        "&ann_type=A&client_source=web&stock_list=" + code;
      return txt(u).then(function (t) { return G.parseAnns(JSON.parse(t)); });
    }).then(function (x) { return x || []; });
  }
  function fetchLhb(code) {
    return cached("lhb_" + code, 60 * 60e3, function () {
      var from = new Date(Date.now() - 30 * 86400e3);
      var f = encodeURIComponent('(SECURITY_CODE="' + code + '")(TRADE_DATE>=\'' + ymd(from) + '\')');
      function one(rep, side) {
        var u = "https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=" + rep +
          "&columns=ALL&pageSize=40&sortColumns=TRADE_DATE&sortTypes=-1&filter=" + f;
        return txt(u).then(function (t) { return G.parseLhb(JSON.parse(t), side); }).catch(function () { return []; });
      }
      return Promise.all([one("RPT_BILLBOARD_DAILYDETAILSBUY", "B"), one("RPT_BILLBOARD_DAILYDETAILSSELL", "S")])
        .then(function (r) { return r[0].concat(r[1]); });
    }).then(function (x) { return x || []; });
  }
  /* 大宗交易（30 日内）：龙虎榜之外的主力/游资线索，机构专用买卖 + 折溢价率 */
  function fetchBt(code) {
    return cached("bt_" + code, 2 * 3600e3, function () {
      var from = new Date(Date.now() - 30 * 86400e3);
      var f = encodeURIComponent('(SECURITY_CODE="' + code + '")(TRADE_DATE>=\'' + ymd(from) + '\')');
      var u = "https://datacenter-web.eastmoney.com/api/data/v1/get?reportName=RPT_DATA_BLOCKTRADE" +
        "&columns=ALL&pageSize=30&sortColumns=TRADE_DATE&sortTypes=-1&filter=" + f;
      return txt(u).then(function (t) { return G.parseBlockTrade(JSON.parse(t)); });
    }).then(function (x) { return x || []; });
  }
  function fetchZtPool() {    return cached("zt_" + ymd8(new Date()), 5 * 60e3, function () {
      var u = "https://push2ex.eastmoney.com/getTopicZTPool?ut=7eea3edcaed734bea9cbfc24409ed989" +
        "&dpt=wz.ztzt&Pageindex=0&pagesize=300&sort=fbt%3Aasc&date=" + ymd8(new Date());
      return txt(u).then(function (t) {
        var o = JSON.parse(t);
        var pool = o && o.data && o.data.pool;
        if (!pool) return { date: null, list: [], count: 0 };
        return {
          date: String(o.data.qdate || ""), count: o.data.tc || pool.length,
          list: pool.map(function (x) {
            return { code: String(x.c), name: x.n, price: x.p / 1000, chg: x.zdp, amount: x.amount,
                     nmc: x.ltsz, turn: x.hs, lbc: x.lbc, fund: x.fund, hybk: x.hybk, fbt: x.fbt };
          })
        };
      });
    }).then(function (x) { return x || { date: null, list: [], count: 0 }; });
  }
  /* ============================ 中金所期指持仓 ============================
   数据：中金所「成交持仓排名」XML（IF/IH/IC/IM 当月合约前 20 会员）
   路径形如 /sj/ccpm/202612/02/IF.xml；盘后才有当日数据。
   v1.60.288：当天（盘中 / 周末 / 节假日）返回 404 页或品种不足 3 个时，自动回退到最近一个已发布交易日，
   最多回看 10 个自然日（覆盖春节长假），周末不发请求；实际数据日与回退天数写进返回值，界面照实标注，不冒充当天。
   注意：中金所站点只有 http 可用（https 实测无响应），manifest 用 network_security_config 单独放行该域明文。 */
function cffexPath(d) { return "" + d.getFullYear() + pad2(d.getMonth() + 1) + "/" + pad2(d.getDate()); }
function isWeekend(d) { var w = d.getDay(); return w === 0 || w === 6; }
function cfGapText(cf) {
  if (!cf || !cf.day) return "";
  var g = cf.gap || 0;
  if (!g) return "（当日已发布）";
  return "（" + (cf.askDay || "当日") + " 未发布，回退 " + g + " 天取最近交易日）";
}
function fmtHand(v) {
  if (!isFin(v)) return "—";
  var a = Math.abs(v);
  var t = a >= 10000 ? (a / 10000).toFixed(2) + " 万手" : Math.round(a) + " 手";
  return (v < 0 ? "-" : "") + t;
}
function fetchCffexPos() {
  return cached("cffex_" + ymd8(new Date()), 10 * 60e3, function () {
    var base = new Date(), tries = [], seen = {};
    for (var i = 0; i < 10; i++) {
      var d = new Date(base.getTime() - i * 864e5);
      if (i > 0 && isWeekend(d)) continue;
      var key = cffexPath(d);
      if (seen[key]) continue;
      seen[key] = 1;
      tries.push(d);
    }
    function step(k) {
      if (k >= tries.length) return Promise.resolve(null);
      var d = tries[k];
      return Promise.all(["IF", "IH", "IC", "IM"].map(function (p) {
        return txt("http://www.cffex.com.cn/sj/ccpm/" + cffexPath(d) + "/" + p + ".xml").then(function (t) {
          return { p: p, r: G.parseCffexPos(t, p) };
        }).catch(function () { return null; });
      })).then(function (arr) {
        var prods = {}, ok = 0;
        arr.forEach(function (x) { if (x && x.r) { prods[x.p] = x.r; ok++; } });
        if (ok < 3) return step(k + 1);
        var sumNet = 0, sumD = 0;
        Object.keys(prods).forEach(function (p) { sumNet += prods[p].net; sumD += prods[p].dNet; });
        return {
          ok: true, day: ymd(d), askDay: ymd(base),
          gap: Math.round((base.getTime() - d.getTime()) / 864e5),
          prods: prods, sum: { net: sumNet, dNet: sumD }
        };
      });
    }
    return step(0);
  });
}
function fetchIntl() {
    return cached("intl", 60e3, function () {
      return txt("https://qt.gtimg.cn/q=hf_XAU,hf_CL,usIXIC,usSOXX,hkHSI,usDJI").then(G.parseIntl);
    });
  }
  function fetchIndex() {
    return cached("idx", 60e3, function () {
      return txt("https://qt.gtimg.cn/q=sh000001,sz399001,sz399006").then(G.parseTencent);
    }).then(function (x) { return x || {}; });
  }

  /* 缠论结构：日线 300 根 → analyze → 中枢 + 最近买卖点 + 均线 */
  function structOf(code) {
    return txt(klineUrl(code, 240, 300)).then(function (t) {
      var bars = parseKline(t, code, 240);
      if (!bars || bars.length < 80) return null;
      var kl = loadKlines(bars);
      var r = analyze(kl, { code: code, level: "日线" });
      var pv = (r.pivots_seg && r.pivots_seg.length) ? r.pivots_seg
             : ((r.pivots_main && r.pivots_main.length) ? r.pivots_main : (r.pivots || []));
      if (!pv.length) return null;
      var box = pv[pv.length - 1];
      var last = kl[kl.length - 1];
      var cands = (r.buy_sell_candidates || []).filter(function (c) { return c && !c.__suppressed; });
      var cand = cands.length ? cands[cands.length - 1] : null;
      var k = G.candKind(cand);
      var age = null;
      if (cand && cand.date) {
        for (var i = kl.length - 1; i >= 0; i--) {
          if (String(kl[i].date).slice(0, 10) === String(cand.date).slice(0, 10)) { age = kl.length - 1 - i; break; }
        }
      }
      var dv = r.divergence || null, divDir = null;
      if (dv) {
        if (dv.dir === "bottom" || dv.kind === "bottom" || /底背驰/.test(String(dv.type || ""))) divDir = "bottom";
        else if (dv.dir === "top" || dv.kind === "top" || /顶背驰/.test(String(dv.type || ""))) divDir = "top";
      }
      var ma5 = (r.ma && r.ma.ma5) ? r.ma.ma5[kl.length - 1] : null;
      var ma20 = (r.ma && r.ma.ma20) ? r.ma.ma20[kl.length - 1] : null;
      /* v1.60.277：趋势/量价维度要用的真实序列字段，全部从同一批 240 根日线现算 */
      function maAt(n) {
        if (kl.length < n) return null;
        var s = 0;
        for (var q = kl.length - n; q < kl.length; q++) s += num(kl[q].close, 0);
        return s / n;
      }
      var ma10 = maAt(10), ma60 = maAt(60);
      var vol5Ratio = null;
      var lastVol = num(kl[kl.length - 1].volume, 0);
      if (kl.length >= 6 && lastVol > 0) {
        var vs = 0;
        for (var vi = kl.length - 6; vi < kl.length - 1; vi++) vs += num(kl[vi].volume, 0);
        var v5 = vs / 5;
        if (v5 > 0) vol5Ratio = lastVol / v5;
      }
      var chg20 = null;
      if (kl.length >= 21) {
        var c0 = num(kl[kl.length - 21].close, 0);
        if (c0 > 0) chg20 = (num(last.close, 0) / c0 - 1) * 100;
      }
      var hi60 = null, lo60 = null;
      for (var hi = Math.max(0, kl.length - 60); hi < kl.length; hi++) {
        var hh = num(kl[hi].high, null), ll = num(kl[hi].low, null);
        if (isFin(hh)) hi60 = hi60 === null ? hh : Math.max(hi60, hh);
        if (isFin(ll)) lo60 = lo60 === null ? ll : Math.min(lo60, ll);
      }
      return {
        kl: kl, box: box, cand: cand, kind: k ? k.kind : null, candRaw: k ? k.raw : null,
        candPrice: k ? k.price : null, candAge: age,
        price: last.close, ma5: ma5, ma10: ma10, ma20: ma20, ma60: ma60, count: box.count || 0,
        vol5Ratio: vol5Ratio, chg20: chg20, hi60: hi60, lo60: lo60,
        div: divDir, struct: r.structure || {}, caliber: r.caliber || null
      };
    }).catch(function () { return null; });
  }

  /* ============================ 状态 ============================ */
  var GPD = {
    running: false, sel: {}, last: null,
    KEY: "chan_gp_last_v1"
  };
  window.GPD = GPD;
  G.DIMS.forEach(function (d) { GPD.sel[d.key] = true; });

  function selectedKeys() {
    return G.DIMS.filter(function (d) { return GPD.sel[d.key]; }).map(function (d) { return d.key; });
  }

  function setProg(html, color) {
    var el = $("gpProg");
    if (!el) return;
    el.innerHTML = html;
    el.style.color = color || "#6b7078";
  }

  /* ============================ 维度选择 UI ============================ */
  /* v1.60.277 三档 11 维：免费 3 维（结构/题材/基本面）、
     基础授权 9 维（+消息/政策/主力/量价/趋势/涨停强度）、高级 11 维（+国际动态/大盘环境） */
  function dimAllow() {
    if (typeof LICX === "undefined" || LICX.isPro()) return null;   /* null = 全开 */
    return LICX.isBasic()
      ? ["tech", "theme", "fund", "news", "policy", "main", "vol", "trend", "zt"]
      : ["tech", "theme", "fund"];
  }
  function dimLocked(k) {
    var a = dimAllow();
    return a ? a.indexOf(k) < 0 : false;
  }
  function dimTierName() {
    if (typeof LICX === "undefined") return "当前档位";
    return LICX.isPro() ? "高级授权" : (LICX.isBasic() ? "基础授权" : "免费版");
  }
  /* 生成结束/被拦后按钮文案要能还原档位与额度，不能一律写「约 30~60 秒」 */
  function runBtnLabel() {
    if (typeof LICX === "undefined") return "生成股评（真实数据 · 约 30~60 秒）";
    if (LICX.isPro()) return "生成股评（高级授权 · 额度不限）";
    return "生成股评（" + dimTierName() + " " + LICX.cap("gp_sector") + " 板块 / " + LICX.cap("gp_stock") +
      " 只 · " + LICX.cap("gp_dim") + " 维 · " + LICX.cap("gp_run") + " 次/日）";
  }
  function renderDims() {
    var host = $("gpDims");
    if (!host) return;
    var h = "";
    G.DIMS.forEach(function (d) {
      var on = !!GPD.sel[d.key];
      var locked = dimLocked(d.key);
      h += '<span class="chip' + (on ? " on" : "") + '" data-k="' + d.key + '" title="' +
        esc2(locked ? d.desc + "（" + dimTierName() + "不含此维度，需升级）" : d.desc) + '" ' +
        'style="margin:3px 5px 3px 0;display:inline-block' + (locked ? ";opacity:.42;text-decoration:line-through" : "") + '">' + esc2(d.name) +
        '<small style="opacity:.62;margin-left:3px">' + Math.round(d.w * 100) + "%</small>" +
        (locked ? '<small style="opacity:.85;margin-left:3px">锁</small>' : "") + '</span>';
    });
    host.innerHTML = h;
    Array.prototype.forEach.call(host.querySelectorAll(".chip"), function (c) {
      c.onclick = function () {
        var k = c.getAttribute("data-k");
        if (dimLocked(k)) {
          if (typeof licNeed === "function") licNeed("gp_dim");
          return;
        }
        GPD.sel[k] = !GPD.sel[k];
        if (!selectedKeys().length) GPD.sel[k] = true;   // 不允许全关
        renderDims();
      };
    });
  }

  /* ============================ 主流程 ============================ */
  async function run() {
    if (GPD.running) return;
    GPD.running = true;
    var btn = $("gpRun");
    if (btn) { btn.disabled = true; btn.textContent = "生成中…"; }
    var t0 = Date.now();
    var sel = selectedKeys();
    /* v1.60.275：板块数 / 每股只数上限一律跟随授权矩阵（免费 2/4、基础 4/8、高级 30/60），不写死 */
    var maxSec = (typeof LICX !== "undefined" && LICX.cap("gp_sector")) || 30;
    var maxStock = (typeof LICX !== "undefined" && LICX.cap("gp_stock")) || 60;
    var N = Math.max(1, Math.min(maxSec, parseInt(($("gpSectorN") || {}).value, 10) || 6));
    var K = Math.max(1, Math.min(maxStock, parseInt(($("gpStockN") || {}).value, 10) || 2));
    var notes = [];

    /* v1.60.273：按授权矩阵收口——次数配额 → 板块数 → 个股预算 → 维度集合 */
    var LX = (typeof LICX !== "undefined") ? LICX : null;
    var PRO = LX ? LX.isPro() : false;
    var TIER_NM = LX ? (PRO ? "高级授权" : (LX.isBasic() ? "基础授权" : "免费版")) : "当前档位";
    if (LX && !PRO) {
      var qrun = LX.consume("gp_run");
      if (!qrun.ok) {
        setProg("今日" + TIER_NM + "股评已用完（" + qrun.cap + " 次/日）。升级后可不限次生成，并解锁更多维度与龙虎榜明细。", "#b26a00");
        GPD.running = false;
        if (btn) { btn.disabled = false; btn.textContent = runBtnLabel(); }
        return;
      }
      notes.push((PRO ? "" : TIER_NM + "额度") + "：今日剩余 " + Math.max(0, qrun.left) + " 次股评");
    }
    var capSec = LX ? LX.cap("gp_sector") : 6, capStock = LX ? LX.cap("gp_stock") : 12;
    if (typeof capSec === "number" && N > capSec) { notes.push("板块数按授权上限从 " + N + " 收到 " + capSec); N = capSec; }
    var stockBudget = (typeof capStock === "number") ? capStock : 12;
    /* v1.60.278：高级授权（-1 不限）不再按板块数摊分——否则设 6×100 会被静默压成 6×16，
       用户以为算了 100 只其实没有；基础/免费仍按总预算摊分控流量。 */
    var kCap = (LX && LX.unlimited && LX.unlimited("gp_stock")) ? 100 : Math.max(1, Math.floor(stockBudget / Math.max(1, N)));
    if (K > kCap) { notes.push("每板块个股按授权上限从 " + K + " 收到 " + kCap); K = kCap; }
    /* 维度按档位收口：免费 3 维（结构/题材/基本面）、基础授权 6 维（+消息/政策/主力）、高级 7 维全开 */
    var allowed = dimAllow();
    var lockedDims = [];
    if (allowed) {
      lockedDims = sel.filter(function (k) { return allowed.indexOf(k) < 0; });
      sel = sel.filter(function (k) { return allowed.indexOf(k) >= 0; });
      if (!sel.length) sel = allowed.slice(0, LX ? LX.cap("gp_dim") : allowed.length);
      var capDim = LX ? LX.cap("gp_dim") : allowed.length;
      if (sel.length > capDim) sel = sel.slice(0, capDim);
      if (lockedDims.length) notes.push(TIER_NM + "本次只算 " + sel.length + " 维，另有 " + lockedDims.length + " 维需升级");
    }

    try {
      /* --- 1. 基础数据并发 --- */
      setProg("① 取板块池 / 外盘 / 涨停池 … 0%");
      var basics = await Promise.all([fetchIndustry(), fetchConcepts(), fetchIntl(), fetchZtPool(), fetchIndex(), (sel.indexOf("idx") >= 0 ? fetchCffexPos() : Promise.resolve(null))]);
      var inds = basics[0], cons = basics[1], intl = basics[2], zt = basics[3], idx = basics[4], cffex = basics[5];
      if (!inds.length && !cons.length) {
        setProg("板块接口无返回（网络不可达），无法生成股评。请检查网络后重试。", "#d93025");
        return;
      }
      setProg("① 板块池：行业 " + inds.length + " 个 / 概念 " + cons.length + " 个；涨停 " + (zt.count || 0) + " 家；外盘 " + Object.keys((intl && intl.quotes) || {}).length + " 个 … 12%");

      /* --- 2. 板块池打分（先用板块自身热度 + 三维环境） --- */
      /* 板块内涨停归集：家数 / 最高连板 / 封板资金，一次遍历出三个真实字段 */
      function indZtStat(name) {
        var o = { cnt: 0, maxLbc: 0, seal: 0 };
        if (!zt.list || !zt.list.length) return o;
        zt.list.forEach(function (x) {
          var h = (typeof rvIndToSina === "function") ? rvIndToSina(x.hybk || "") : (x.hybk || "");
          if (h && (h.indexOf(name) >= 0 || name.indexOf(h) >= 0)) {
            o.cnt++;
            if (isFin(x.lbc)) o.maxLbc = Math.max(o.maxLbc, x.lbc);
            if (isFin(x.fund)) o.seal += x.fund;
          }
        });
        return o;
      }
      function indZt(name) { return indZtStat(name).cnt; }
      var cands = [];
      inds.forEach(function (x) {
        cands.push({ code: x.code, name: x.name, kind: "industry", chg: x.chg, amount: x.amount, count: x.count, lead: x.lead, zt: indZt(x.name), ztStat: indZtStat(x.name) });
      });
      cons.forEach(function (x) {
        cands.push({ code: x.code, name: x.name, kind: "concept", chg: x.chg, amount: x.amount, count: x.count, lead: x.lead, zt: 0, ztStat: { cnt: 0, maxLbc: 0, seal: 0 } });
      });
      cands.forEach(function (s) {
        var th = G.scoreTheme([s.name], {});   // 占位，稍后按热度覆盖
        s.dim = {};
        s.dim.theme = { score: Math.round(Math.max(0, Math.min(100, 50 + s.chg * 6 + s.zt * 3.5))), status: "ok", items: [], note: "板块自身涨幅与涨停数" };
        s.dim.policy = G.scorePolicy([s.name]);
        s.dim.intl = G.scoreIntl(intl, [s.name]);
        s.dim.zt = G.scoreZt({ zt: s.ztStat.cnt, ztMax: s.ztStat.maxLbc, sealAmt: s.ztStat.seal });
        s.dim.macro = G.scoreMacro({ idx: idx, ztCount: zt.count || 0 });
        /* v1.60.278：期指维度未选中时不计算，避免未授权维度渗入板块环境分 */
        if (sel.indexOf("idx") >= 0) s.dim.idx = G.scoreIdx({ pos: cffex });
    var envs = [s.dim.theme.score];
        ["policy", "intl", "zt", "macro", "idx"].forEach(function (k) {
          if (s.dim[k] && s.dim[k].status === "ok") envs.push(s.dim[k].score);
        });
        var env = envs.reduce(function (a, b) { return a + b; }, 0) / envs.length;
        s.heat = Math.round(Math.max(0, Math.min(100, 50 + s.chg * 7 + Math.min(12, (s.amount || 0) / 1e9 * 1.2) + s.zt * 3.5)));
        s.pre = 0.58 * s.heat + 0.42 * env;
        s.env = Math.round(env);
      });
      cands.sort(function (a, b) { return b.pre - a.pre; });

      /* v1.60.277：用户设 6 板块时，要先扫全部板块再取前 6——
         旧实现是「先取前 N 再过滤」，这里改成「全量准入过滤 → 预分排序 → 取前 N」。
         准入只剔除无法验证的板块（成分股 < 3 只），不做行业/概念配额硬切。 */
      var eligible = cands.filter(function (s) { return (s.count || 0) >= 3; });
      if (eligible.length < Math.min(N, 3)) eligible = cands.slice();
      var scanStat = {
        total: cands.length, industry: inds.length, concept: cons.length,
        eligible: eligible.length, requested: N,
        rule: "全量 " + cands.length + " 个板块（行业 " + inds.length + " + 概念 " + cons.length + "）准入过滤后 "
            + eligible.length + " 个可算，按预分排序取前 " + N
      };
      var picked = eligible.slice(0, N);
      /* 软多样性：仅当结果清一色同类且板块数 ≥4 时，把末位换成另一类最高分，避免整屏概念或整屏行业 */
      if (N >= 4 && picked.length >= 4) {
        var allSame = picked.every(function (s) { return s.kind === picked[0].kind; });
        if (allSame) {
          var otherKind = picked[0].kind === "industry" ? "concept" : "industry";
          var alt = null;
          for (var ai = 0; ai < eligible.length; ai++) {
            if (eligible[ai].kind === otherKind && picked.indexOf(eligible[ai]) < 0) { alt = eligible[ai]; break; }
          }
          if (alt) { picked[picked.length - 1] = alt; scanStat.diversitySwap = alt.name; }
        }
      }
      picked.sort(function (a, b) { return b.pre - a.pre; });
      picked.forEach(function (s, si) { s.rank = si + 1; s.scanTotal = scanStat.eligible; });
      setProg("② 全量扫描 " + scanStat.total + " 个板块 → 取前 " + picked.length + "，拉成分股 … 22%");
      notes.push("扫描口径：" + scanStat.rule);
      notes.push("板块节点：" + picked.map(function (s) { return s.code; }).slice(0, 4).join(","));

      /* --- 3. 热概念成分映射（题材维度用） --- */
      var extraCons = cons.slice(0, 8);
      /* v1.60.277：成分股一次按需多拉——用户把「每板块个股数」设大时，30 只不够挑，
         会导致「明明板块里有票却显示不满」。上限 200 只（新浪接口单页上限）。 */
      var boardNum = Math.min(200, Math.max(60, K * 8));
      var boardJobs = [];
      picked.forEach(function (s) { boardJobs.push({ s: s, node: s.code, main: true }); });
      extraCons.forEach(function (c) {
        if (!picked.some(function (p) { return p.code === c.code; })) boardJobs.push({ s: c, node: c.code, main: false });
      });
      var hotMap = {};
      cons.slice(0, 20).forEach(function (c) {
        hotMap[c.name] = { chg: c.chg, amount: c.amount, heat: Math.round(Math.max(0, Math.min(100, 50 + c.chg * 6 + Math.min(20, (c.amount || 0) / 2e9)))) };
      });
      var codeConcepts = {};
      await pool(boardJobs, 4, function (job) {
        return fetchBoard(job.node, boardNum).then(function (list) {
          /* v1.60.272：成分股必须挂回板块对象本身（job.s），
             只挂 job.list 会让后续 picked[i].list 全是空，个股一只都出不来 */
          job.list = list;
          job.s.list = list;
          if (job.s.kind === "concept" || !job.main) {
            list.forEach(function (st) {
              (codeConcepts[st.code] = codeConcepts[st.code] || []).push(job.s.name);
            });
          }
          return list;
        }).catch(function (e) {
          if (notes.length < 12) notes.push("成分股失败 " + job.node + "：" + ((e && e.message) || e));
          return [];
        });
      });
      setProg("③ 成分股已取，批量拉实时报价 … 40%");
      var boardTotal = 0;
      picked.forEach(function (s) { boardTotal += (s.list || []).length; });
      notes.push("板块成分股合计 " + boardTotal + " 只（" + picked.length + " 个板块）");

      /* --- 4. 批量报价 --- */
      var allCodes = [];
      picked.forEach(function (s) { (s.list || []).forEach(function (st) { allCodes.push(st.code); }); });
      var quotes = await quoteBatch(allCodes);
      var quoteStat = { req: allCodes.length, got: Object.keys(quotes).length };
      notes.push("报价返回 " + quoteStat.got + " 只 / 请求 " + quoteStat.req + " 只");

      /* --- 5. 每板块先选 K 只候选（粗筛 + 粗分），再深挖 --- */
      function prelimScore(st, sec) {
        var q = quotes[st.code] || st;
        var fundLite = G.scoreFund({ f10: null, quote: { pe: st.pe, pb: st.pb } });
        var mainLite = G.scoreMain({ lhb: [], quote: { vr: q.vr, turn: q.turn } });
        var themeLite = G.scoreTheme(codeConcepts[st.code] || [], hotMap);
        var pol = G.scorePolicy([sec.name].concat(codeConcepts[st.code] || []));
        var arr = [];
        if (fundLite.score !== null) arr.push(fundLite.score);
        if (mainLite.score !== null) arr.push(mainLite.score);
        arr.push(themeLite.score, pol.score);
        return arr.reduce(function (a, b) { return a + b; }, 0) / arr.length;
      }
      picked.forEach(function (s) {
        var list = (s.list || []).slice();
        s.ztCodes = {};
        if (zt.list) zt.list.forEach(function (x) { s.ztCodes[x.code] = x; });
        /* v1.60.277：把「为什么没票」按原因计数留在板块对象上，
           板块可跟进但个股没有可跟进时，直接用这份归因说话，不写空话。 */
        var ex = { total: list.length, price: 0, st: 0, zt: 0, limit: 0, turn: 0, amt: 0 };
        var ok = list.filter(function (st) {
          var q = quotes[st.code] || st;
          var px = q.price || st.price;
          if (!(px > 2)) { ex.price++; return false; }
          if (/ST|退/.test(st.name || "")) { ex.st++; return false; }
          if (s.ztCodes[st.code]) { ex.zt++; return false; }     // 已封板，追不进
          if ((st.chg || 0) >= limitPct(st.code) - 0.05) { ex.limit++; return false; }
          if ((q.turn || st.turn || 0) > 25) { ex.turn++; return false; }
          if ((st.amount || 0) < 3e7) { ex.amt++; return false; }
          return true;
        });
        s.funnel = ex;
        s.fallback = false;
        if (!ok.length) { ok = list.filter(function (st) { return (quotes[st.code] || st).price > 0; }); s.fallback = true; }
        ok.forEach(function (st) { st._pre = prelimScore(st, s); });
        ok.sort(function (a, b) { return b._pre - a._pre; });
        /* 深挖池：至少 8 只，或设置数的 3 倍——保证「显示前 K」真的是全板块排名靠前，
           而不是只在前 K*2 里挑。 */
        s.candN = ok.length;
        s.digN = Math.min(ok.length, Math.max(K * 3, 8));
        s.picks = ok.slice(0, s.digN);
      });
      setProg("④ 逐只深挖：日线结构 / 财务 / 公告 / 龙虎榜 … 55%");

      /* --- 6. 深挖 --- */
      var jobs = [];
      picked.forEach(function (s) { (s.picks || []).forEach(function (st) { jobs.push({ s: s, st: st }); }); });
      var done = 0;
      await pool(jobs, 4, function (job) {
        var code = job.st.code;
        return Promise.all([
          structOf(code), fetchF10(code), fetchAnns(code), fetchLhb(code), fetchBt(code)
        ]).then(function (r) {
          job.struct = r[0]; job.f10 = r[1]; job.anns = r[2] || []; job.lhb = r[3] || []; job.bt = r[4] || [];
          done++;
          if (done % 3 === 0) setProg("④ 深挖 " + done + "/" + jobs.length + " 只 … " + (55 + Math.round(done / jobs.length * 30)) + "%");
          return true;
        });
      });
      setProg("⑤ 合成评分与买卖计划 … 88%");

      /* --- 7. 逐只合成 --- */
      jobs.forEach(function (job) {
        var st = job.st, q = quotes[st.code] || {}, sec = job.s, stc = job.struct;
        var px = isFin(q.price) && q.price > 0 ? q.price : st.price;
        var concepts = codeConcepts[st.code] || [];
        var dim = {};
        dim.fund = G.scoreFund({ f10: job.f10, quote: { pe: isFin(q.pe) ? q.pe : st.pe, pb: isFin(q.pb) ? q.pb : st.pb } });
        dim.news = G.scoreNews(job.anns);
        dim.theme = G.scoreTheme(concepts, hotMap);
        dim.policy = G.scorePolicy([sec.name].concat(concepts));
        dim.intl = G.scoreIntl(intl, [sec.name].concat(concepts));
        dim.main = G.scoreMain({ lhb: job.lhb, bt: job.bt, quote: { vr: q.vr, turn: q.turn, nmc: q.nmc || st.nmc }, zt: (sec.ztCodes || {})[st.code] });
        dim.tech = stc ? G.scoreTech({ box: stc.box, price: px, kind: stc.kind, candAge: stc.candAge,
                                       div: stc.div, ma5: stc.ma5, ma20: stc.ma20, count: stc.count })
                       : { score: null, status: "none", items: [], note: "日线结构未取到（K 线接口失败）" };
        /* v1.60.277 新增 4 维：量价 / 趋势 / 涨停强度 / 大盘环境（全部真实字段，缺则 none） */
        dim.vol = G.scoreVol({ vr: q.vr, turn: q.turn, vol5Ratio: stc ? stc.vol5Ratio : null });
        dim.trend = stc
          ? G.scoreTrend({ ma5: stc.ma5, ma10: stc.ma10, ma20: stc.ma20, ma60: stc.ma60, price: px,
                           chg20: stc.chg20, hi60: stc.hi60, lo60: stc.lo60 })
          : { score: null, status: "none", items: [], note: "日线未取到" };
        dim.zt = G.scoreZt({ zt: (sec.ztStat && sec.ztStat.cnt) || sec.zt || 0,
                             ztMax: (sec.ztStat && sec.ztStat.maxLbc) || 0,
                             sealAmt: (sec.ztStat && sec.ztStat.seal) || 0 });
        dim.macro = G.scoreMacro({ idx: idx, ztCount: zt.count || 0 });
        /* v1.60.278：期指持仓——按流通市值匹配 IF/IH（大盘）、IC（中盘）、IM（小盘） */
    dim.idx = G.scoreIdx({ pos: cffex, nmc: isFin(q.nmc) ? q.nmc : st.nmc });
    var comp = G.composite(dim, sel);
        var plan = stc ? G.buildPlan({ box: stc.box, price: px, kind: stc.kind, candPrice: stc.candPrice, count: stc.count }) : null;
        var risk = [];
        if (/ST/.test(st.name || "")) risk.push("ST");
        if ((q.turn || 0) > 20) risk.push("换手过热");
        if ((q.chgPct || st.chg || 0) > 7) risk.push("当日涨幅偏大");
        var pos = G.positionOf(comp.score, plan, risk.join("|"));
        job.dim = dim; job.comp = comp; job.plan = plan; job.pos = pos; job.price = px; job.risk = risk;
        job.concepts = concepts;
        job.quote = q;
      });

      /* --- 8. 板块合成 --- */
      picked.forEach(function (s) {
        var all = jobs.filter(function (j) { return j.s === s; })
          .sort(function (a, b) { return (b.comp.score || 0) - (a.comp.score || 0); });
        s.totalJobs = all.length;
        /* v1.60.277：板块内合格个股 ≤ 设置数 → 全部显示；> 设置数 → 只显示排名靠前的 K 只 */
        s.scored = all.length <= K ? all : all.slice(0, K);
        s.shownN = s.scored.length;
        var stockScores = all.map(function (j) { return j.comp.score; }).filter(function (v) { return isFin(v); });
        var sdim = {}; sel.forEach(function (k) { if (s.dim[k]) sdim[k] = s.dim[k]; });
        s.sec = G.scoreSector({ chg: s.chg, amount: s.amount, zt: s.zt, dims: sdim, stockScores: stockScores });
        (s.scored || []).forEach(function (j) {
          j.pos = capPos(j.pos, stockVerdict(j.comp && j.comp.score, j.plan, s.sec && s.sec.score).tier);
        });
        s.gap = buildGap(s, K);
      });
      picked.sort(function (a, b) { return (b.sec ? b.sec.score : 0) - (a.sec ? a.sec.score : 0); });

      var report = {
        ts: Date.now(), dims: sel, scan: scanStat, quoteStat: quoteStat, sectors: picked.map(function (s) {
          return {
            name: s.name, code: s.code, kind: s.kind, chg: s.chg, amount: s.amount, zt: s.zt, lead: s.lead,
            dim: s.dim, sec: s.sec, heat: s.heat,
            rank: s.rank, scanTotal: s.scanTotal,
            funnel: s.funnel, candN: s.candN, digN: s.digN,
            totalJobs: s.totalJobs, shownN: s.shownN, fallback: s.fallback, gap: s.gap,
            stocks: (s.scored || []).map(function (j) {
              return {
                code: j.st.code, name: j.st.name, price: j.price, chg: j.quote.chgPct != null ? j.quote.chgPct : j.st.chg,
                turn: j.quote.turn, vr: j.quote.vr, amount: j.st.amount,
                dim: j.dim, comp: j.comp, plan: j.plan, pos: j.pos, risk: j.risk,
                secScore: s.sec ? s.sec.score : null,
                concepts: j.concepts,
                lhb: (j.lhb || []).slice(0, 8),
                bt: (j.bt || []).slice(0, 6),
                anns: (j.anns || []).slice(0, 4),
                f10: j.f10, quote: { pe: j.quote.pe, pb: j.quote.pb, nmc: j.quote.nmc, mktcap: j.quote.mktcap }
              };
            })
          };
        }),
        market: {
          idx: ["000001", "399001", "399006"].map(function (c) {
            var q = (idx || {})[c] || {};
            return { code: c, name: q.name, price: q.price, chgPct: q.chgPct };
          }),
          ztCount: zt.count || 0, ztDate: zt.date || null,
      cffex: cffex || null,
          intl: (intl && intl.quotes) || {}
        },
        notes: notes, elapsed: Date.now() - t0
      };
      /* v1.60.479：股评的买卖价位全部由**日线**结构推导（笔/中枢/买卖点都在日线上算），
         但页面上从来没写过「这个级别历史上的期望是多少」——同一套价位在日线与分钟级
         含义完全不同。这里把 v470/v471 的级别期望挂进结果对象，渲染与导出都带着。 */
      report.levelExpectancy = (typeof levelExpectancy470 === "function")
        ? (function () { try { return levelExpectancy470("日线"); } catch (e) { return null; } })()
        : null;
      report.stockGate = stockGate(report);
      report.check = selfCheck(report, { N: N, K: K });
      notes.push("结论自测：" + report.check.pass + "/" + report.check.total + " 通过" +
        (report.check.warn ? "，" + report.check.warn + " 项存疑" : "") +
        (report.check.info ? "，" + report.check.info + " 项背离提示" : ""));
      GPD.last = report;
      try { localStorage.setItem(GPD.KEY, JSON.stringify(report)); } catch (e) {}
      render(report);
      setProg("✅ 股评已生成：板块 " + report.sectors.length + " 个 · 个股 " +
        report.sectors.reduce(function (a, s) { return a + s.stocks.length; }, 0) + " 只 · 用时 " +
        (report.elapsed / 1000).toFixed(1) + "s", "#137333");
    } catch (e) {
      setProg("生成失败：" + (e && e.message ? e.message : "未知错误") + "（已取到的部分不会显示，可重试）", "#d93025");
      /* v1.60.277：把栈打到控制台，页面上只留一句人话——否则只看到「某某为空」根本没法定位 */
      try { console.error("[股评] 生成失败栈：", e && e.stack ? e.stack : e); } catch (_) {}
    } finally {
      GPD.running = false;
      if (btn) { btn.disabled = false; btn.textContent = runBtnLabel(); }
    }
  }

  /* ============================ 板块-个股背离归因（v1.60.277） ============================
     用户重点要看的场景：板块分到了「可跟进」，但板块里挑不出可跟进个股。
     这里不写「暂无可跟进」这种空话，而是把过滤漏斗里每一步砍掉多少只、砍在哪，
     以及离买区最近的那只差多少，全部按本次真实数据算出来。 */
  function buildGap(s, K) {
    var score = s.sec ? s.sec.score : null;
    var v = verdict(score);
    var arr = s.scored || [];
    var good = arr.filter(function (j) {
      var v = stockVerdict(j.comp && j.comp.score, j.plan, score);
      return v.tier === "follow" || v.tier === "observe";
    });
    var divergent = isFin(score) && score >= 75 && !good.length;
    var f = s.funnel || {};
    var reasons = [];
    if (f.zt) reasons.push({ k: "已封涨停", n: f.zt, txt: f.zt + " 只当日已封板，追不进" });
    if (f.limit) reasons.push({ k: "接近涨停", n: f.limit, txt: f.limit + " 只已接近涨停价，盈亏比不足" });
    if (f.turn) reasons.push({ k: "换手过热", n: f.turn, txt: f.turn + " 只换手 >25%，接盘风险高" });
    if (f.amt) reasons.push({ k: "流动性不足", n: f.amt, txt: f.amt + " 只成交额 <3000 万，进出困难" });
    if (f.st) reasons.push({ k: "ST/退市", n: f.st, txt: f.st + " 只 ST/退市，直接排除" });
    if (f.price) reasons.push({ k: "无有效报价", n: f.price, txt: f.price + " 只停牌或无有效报价" });
    var waitCnt = 0, noStruct = 0, nearest = null;
    arr.forEach(function (j) {
      if (!j.plan) { noStruct++; return; }
      if (j.plan.watch) {
        waitCnt++;
        if (!nearest && isFin(j.plan.distPct) && isFin(j.plan.buyLo) && isFin(j.plan.buyHi)) {
          nearest = { name: j.st.name, lo: j.plan.buyLo, hi: j.plan.buyHi, dist: j.plan.distPct };
        }
      }
    });
    if (waitCnt) reasons.push({ k: "结构未完成", n: waitCnt, txt: waitCnt + " 只结构在买点之外，要等站回买区才成立" });
    if (noStruct) reasons.push({ k: "结构缺失", n: noStruct, txt: noStruct + " 只日线结构未取到，给不出买卖价" });

    var level = divergent ? "strong" : ((isFin(score) && score >= 65 && !good.length) ? "warn" : "");
    var advice = "";
    if (level) {
      var top = reasons.slice().sort(function (a, b) { return b.n - a.n; })[0];
      if (top && top.k === "已封涨停") {
        advice = "板块强度主要由涨停股贡献，而涨停股当日买不进；可等次日竞价看是否给低吸，或只看板块内跟涨但未封板的第二梯队，回落到买区才动手。";
      } else if (waitCnt) {
        advice = "板块方向没问题，问题是个股结构没跟上：" +
          (nearest ? ("离买区最近的是 " + nearest.name + "（观察位 " + nearest.lo.toFixed(2) + "~" + nearest.hi.toFixed(2) +
            "，距现价 " + (nearest.dist >= 0 ? "+" : "") + nearest.dist.toFixed(1) + "%）") : "多数个股还没走出买点") +
          "；等站回再动，不追。";      } else if (top) {
        advice = "板块分高但可交易标的被过滤掉了（" + top.txt + "），这不是买点信号；等过滤条件解除，或换同题材里成交额更大的板块。";
      } else {
        advice = "板块分高，但板块内个股合成分普遍不到 65，属于「板块强、个股弱」；优先等结构，不抢。";
      }
      advice += " 本次每板块设 " + K + " 只，该板块实际展示 " + arr.length + " 只。";
    }
    return {
      divergent: divergent, level: level, score: score, verdict: v.t,
      good: good.length, waitCnt: waitCnt, noStruct: noStruct,
      reasons: reasons, advice: advice,
      candN: s.candN || 0, digN: s.digN || 0,
      shownN: arr.length, totalJobs: s.totalJobs || 0, fallback: !!s.fallback
    };
  }

  /* ============================ 股评结论自测（v1.60.277） ============================
     每次生成后对「已经算出来的这份报告」做一遍一致性审计：
     分数区间、综合分能否重算、买区与现价是否自相矛盾、展示数是否越界、
     板块结论与个股结论是否背离、报价完整度。存疑项只标注不静默丢弃。 */
  function selfCheck(r, cfg) {
    var items = [];
    function add(name, ok, detail, level) {
      items.push({ name: name, ok: !!ok, detail: detail, level: level || (ok ? "pass" : "warn") });
    }
    var secs = r.sectors || [];
    var scan = r.scan || {};
    add("板块全量扫描", (scan.total || 0) > secs.length, "全量 " + (scan.total || 0) + " 个板块（行业 " +
      (scan.industry || 0) + " + 概念 " + (scan.concept || 0) + "）→ 准入 " + (scan.eligible || 0) + " → 取前 " + secs.length);
    add("板块数符合设置", secs.length === Math.min(cfg.N, scan.eligible == null ? cfg.N : scan.eligible),
      "设置 " + cfg.N + "，实出 " + secs.length + (scan.diversitySwap ? ("（多样性替换：" + scan.diversitySwap + "）") : ""));

    var over = secs.filter(function (s) { return (s.shownN || 0) > cfg.K; });
    var maxShown = secs.reduce(function (a, s) { return Math.max(a, s.shownN || 0); }, 0);
    add("每板块个股数未超设置", over.length === 0,
      over.length ? over.map(function (s) { return s.name + " 展示 " + s.shownN + " > " + cfg.K; }).join("；")
                  : "设置上限 " + cfg.K + " 只，实际最多 " + maxShown + " 只");

    var short = secs.filter(function (s) { return (s.totalJobs || 0) < cfg.K && (s.shownN || 0) !== (s.totalJobs || 0); });
    add("不足设置数的板块已全显示", short.length === 0,
      short.length ? short.map(function (s) { return s.name + " 候选 " + s.totalJobs + " / 展示 " + s.shownN; }).join("；")
                   : "所有候选 ≤ " + cfg.K + " 的板块均全量展示");

    var bad = [];
    secs.forEach(function (s) {
      (s.stocks || []).forEach(function (k) {
        Object.keys(k.dim || {}).forEach(function (key) {
          var v = k.dim[key];
          if (v && v.score != null && (!isFin(v.score) || v.score < 0 || v.score > 100)) bad.push(k.code + "." + key + "=" + v.score);
        });
      });
    });
    add("维度分在 0~100", bad.length === 0, bad.length ? bad.slice(0, 4).join("；") : "全部维度分数合法");

    var mism = [];
    secs.forEach(function (s) {
      (s.stocks || []).forEach(function (k) {
        var rc = G.composite(k.dim, r.dims);
        if (k.comp && isFin(k.comp.score) && isFin(rc.score) && Math.abs(rc.score - k.comp.score) > 2) {
          mism.push(k.code + "（" + k.comp.score + " vs " + rc.score + "）");
        }
      });
    });
    add("综合分可重算复现", mism.length === 0, mism.length ? mism.slice(0, 4).join("；") : "按当前维度与权重重算，全部误差 ≤2 分");

    var contra = [];
    secs.forEach(function (s) {
      (s.stocks || []).forEach(function (k) {
        if (k.plan && !k.plan.watch && isFin(k.price) && isFin(k.plan.buyLo) && k.price < k.plan.buyLo * 0.9) {
          contra.push(k.name + "（现价 " + k.price.toFixed(2) + " < 买区下沿 " + k.plan.buyLo.toFixed(2) + "）");
        }
      });
    });
    add("买区与现价不矛盾", contra.length === 0, contra.length ? contra.slice(0, 3).join("；") : "无「现价远低于买区却仍给买点」的条目");

    var gaps = secs.filter(function (s) { return s.gap && s.gap.divergent; });
    add("板块结论与个股结论一致性", gaps.length === 0,
      gaps.length ? (gaps.length + " 个板块「可跟进但个股无入口」：" + gaps.map(function (s) { return s.name; }).join("、") + "，已在板块下逐条归因")
                  : "无背离",
      gaps.length ? "info" : "pass");

    var q = r.quoteStat || {};
    var ratio = q.req ? q.got / q.req : null;
    add("实时报价完整度", ratio === null ? false : ratio >= 0.6,
      q.req ? ("请求 " + q.req + " 只，返回 " + q.got + " 只（" + Math.round(ratio * 100) + "%）") : "无报价请求");

    var cf = (r.market || {}).cffex;
  var idxSel = (r.dims || []).indexOf("idx") >= 0;
  if (!idxSel) add("期指持仓数据日", true, "本档维度未包含期指持仓（高级授权可用）", "info");
  else add("期指持仓数据日", !!(cf && cf.ok),
    cf && cf.ok ? ("数据日 " + cf.day + cfGapText(cf) + "，四品种合计净空 " + fmtHand(cf.sum.net) + "（较昨 " + (cf.sum.dNet >= 0 ? "+" : "") + Math.round(cf.sum.dNet) + " 手）")
      : "中金所持仓排名未取到（每日盘后发布，已回看 10 个自然日）",
    cf && cf.ok ? "pass" : "warn");

  add("数据新鲜度", Date.now() - (r.ts || 0) < 10 * 60e3, "报告生成于 " + fmtTime(r.ts) + "，10 分钟内视为新鲜");

    var pass = items.filter(function (x) { return x.level === "pass"; }).length;
    var warn = items.filter(function (x) { return x.level === "warn"; }).length;
    var info = items.filter(function (x) { return x.level === "info"; }).length;
    return { items: items, pass: pass, warn: warn, info: info, total: items.length, checkTs: Date.now() };
  }

  /* ============================ 渲染 ============================ */
  function dimBars(dim, dims) {
    var h = '<div style="display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:4px">';
    dims.forEach(function (k) {
      var d = G.DIM_MAP[k], s = dim[k];
      var v = s && isFin(s.score) ? s.score : null;
      var col = v === null ? "#bbb" : (v >= 70 ? "#137333" : (v >= 55 ? "#6b7078" : "#8e0000"));
      h += '<span style="font-size:10.5px;color:#444">' + esc2(d.name) +
        ' <b style="color:' + col + '">' + (v === null ? "—" : v) + "</b></span>";
    });
    return h + "</div>";
  }
  function verdict(score) {
    if (score === null || !isFin(score)) return { t: "数据不足", c: "#6b7078" };
    if (score >= 75) return { t: "可跟进", c: "#137333" };
    if (score >= 65) return { t: "可观察·小仓", c: "#8a6d00" };
    if (score >= 55) return { t: "观望", c: "#6b7078" };
    return { t: "回避", c: "#8e0000" };
  }

  /* ============================ 个股判定（v1.60.289） ============================
     个股综合分与板块分不是同一把尺子，不能共用 75/65/55：
     个股 comp 是 12 个维度（每个都以 50 为中性锚）的加权均值，实测 199 只真实样本
     P50=54 / P75=57 / P90=59 / P99=61 / 最高 61；套用板块阈值后「可跟进」恒不成立，
     等于个股层面永远没有结论。这里按个股实测分布定标，并加两道交易条件：
     可跟进 = 买点成立（非观望）+ 盈亏比 ≥1.2 + 分 ≥58（约前 15%）+ 所在板块分 ≥65。 */
  var STK_T = { follow: 58, observe: 54, avoid: 48, rr: 1.2, sector: 65 };
  function stockVerdict(score, plan, secScore) {
    if (!isFin(score)) return { t: "数据不足", c: "#6b7078", tier: "none", why: "维度分缺失" };
    var okPlan = !!(plan && plan.kind && !plan.watch);
    var rr = okPlan && isFin(plan.rr) ? plan.rr : null;
    /* 买区必须贴现价：三买预备允许 -20% 的回抽等待区，但那是「等回抽」，不是现在能跟进 */
    var near = okPlan && isFin(plan.distPct) && plan.distPct >= -8 && plan.distPct <= 2;
    if (okPlan && near && rr !== null && rr >= STK_T.rr && score >= STK_T.follow && (!isFin(secScore) || secScore >= STK_T.sector))
      return { t: "可跟进", c: "#137333", tier: "follow",
               why: "买点成立 · 盈亏比 " + rr + " · 板块 " + (isFin(secScore) ? secScore : "—") };
    if (okPlan && score >= STK_T.observe)
      return { t: "可观察·小仓", c: "#8a6d00", tier: "observe",
               why: !near ? ("买区距现价 " + (plan.distPct >= 0 ? "+" : "") + plan.distPct + "%，要等回抽") :
                    (rr === null ? "盈亏比未算出" :
                    (rr < STK_T.rr ? "盈亏比 " + rr + " < " + STK_T.rr
                                   : "板块分 " + (isFin(secScore) ? secScore : "—") + " < " + STK_T.sector)) };
    if (score >= STK_T.avoid)
      return { t: "观望", c: "#6b7078", tier: "watch",
               why: okPlan ? "分 " + score + " < 可观察线 " + STK_T.observe
                           : "买点未成立（" + ((plan && plan.kind) || "无结构") + "）" };
    return { t: "回避", c: "#8e0000", tier: "avoid", why: "分 " + score + " < " + STK_T.avoid };
  }

  /* 仓位跟随判定：可跟进按原档，可观察封顶 2 成，观望/回避给 0——避免「结论观望、仓位 3 成」自相矛盾 */
  function capPos(pos, tier) {
    if (!pos) return pos;
    if (tier === "avoid") return { pct: 0, text: "0（回避）" };
    if (tier === "watch" || tier === "none") return { pct: 0, text: "0（观望）" };
    if (tier === "observe" && isFin(pos.pct) && pos.pct > 2) return { pct: 2, text: "2 成（≤总资金 20%）" };
    return pos;
  }

  /* 本次池的可跟进筛查：逐级漏斗，全部按本次真实数据计数，不写空话 */
  function stockGate(report) {
    var rows = [];
    function dedupe(arr) {
      var seen = {}, out = [];
      arr.forEach(function (r) { if (!seen[r.code]) { seen[r.code] = 1; out.push(r); } });
      return out;
    }
    (report.sectors || []).forEach(function (s) {
      (s.stocks || []).forEach(function (k) {
        var v = stockVerdict(k.comp && k.comp.score, k.plan, s.sec && s.sec.score);
        rows.push({ code: k.code, name: k.name, s: s.name, score: k.comp && k.comp.score,
                    tier: v.tier, t: v.t, why: v.why, plan: k.plan, pos: k.pos, price: k.price });
      });
    });
    var okPlan = rows.filter(function (r) { return r.plan && r.plan.kind && !r.plan.watch; });
    var rrOk = okPlan.filter(function (r) { return isFin(r.plan.rr) && r.plan.rr >= STK_T.rr; });
    var scOk = rrOk.filter(function (r) { return isFin(r.score) && r.score >= STK_T.follow; });
    function pack(r) {
      return { code: r.code, name: r.name, s: r.s, score: r.score, kind: r.plan.kind,
               buyLo: r.plan.buyLo, buyHi: r.plan.buyHi, rr: r.plan.rr, dist: r.plan.distPct,
               stop: r.plan.stop, pos: r.pos && r.pos.text };
    }
    return {
      n: rows.length, plan: okPlan.length, rr: rrOk.length, score: scOk.length,
      follow: dedupe(rows.filter(function (r) { return r.tier === "follow"; })).length,
      observe: rows.filter(function (r) { return r.tier === "observe"; }).length,
      items: dedupe(rows.filter(function (r) { return r.tier === "follow"; })).map(pack),
      top: dedupe(rows.filter(function (r) { return r.tier === "observe"; }))
                 .sort(function (a, b) { return (b.score || 0) - (a.score || 0); }).slice(0, 3).map(pack),
      t: STK_T
    };
  }

  /* v1.60.622：把这张卡拆成「简略一句人话 + 详细原样」。
     一句话只从已有评分与买卖计划里取，不新算、不预测、不说"必涨"。 */
  function stockLine(sk, c, v, plan) {
    var used = (c.used && c.used.length) ? c.used : selectedKeys();
    var best = null, worst = null;
    used.forEach(function (k) {
      var s = sk.dim && sk.dim[k];
      var x = s && isFin(s.score) ? s.score : null;
      if (x === null) return;
      if (!best || x > best.v) best = { n: G.DIM_MAP[k].name, v: x };
      if (!worst || x < worst.v) worst = { n: G.DIM_MAP[k].name, v: x };
    });
    var head;
    if (plan && plan.watch) {
      head = "买点还没成立，先等它站回 " + px2(plan.buyLo) + "~" + px2(plan.buyHi) + "，别提前埋";
    } else if (plan && isFin(plan.distPct)) {
      var d = Number(plan.distPct);
      if (d < -0.5) head = "现价还在买区上方，等回踩 " + px2(plan.buyLo) + "~" + px2(plan.buyHi) + " 再小仓（还差 " + Math.abs(d).toFixed(1) + "%）";
      else if (d > 0.5) head = "现价已跌到买区下方，先别接，等它回到 " + px2(plan.buyLo) + "~" + px2(plan.buyHi);
      else head = "现价就在买区 " + px2(plan.buyLo) + "~" + px2(plan.buyHi) + " 里，可按仓位分批";
    } else {
      head = "没取到日线结构，只给评分、不给买卖价";
    }
    head = v.t + "：" + head;
    if (best && worst && best.n !== worst.n) {
      head += "；" + best.n + " 强（" + best.v + "）· " + worst.n + " 弱（" + worst.v + "）";
    }
    var pts = [];
    if (plan && !plan.watch) {
      pts.push("买区 " + px2(plan.buyLo) + "~" + px2(plan.buyHi) +
        (isFin(plan.distPct) ? "（距现价 " + (plan.distPct >= 0 ? "+" : "") + plan.distPct.toFixed(1) + "%）" : "") +
        "｜止损 " + px2(plan.stop) + "（" + (isFin(plan.stopPct) ? plan.stopPct.toFixed(1) : "—") + "%）" +
        "｜止盈 " + px2(plan.tp1) + " / " + px2(plan.tp2));
      pts.push("盈亏比 " + (plan.rr == null ? "—" : plan.rr) + "｜仓位 " + ((sk.pos && sk.pos.text) || "—") +
        "｜持仓 " + (plan.holdText || "—"));
    } else if (plan && plan.watch) {
      pts.push("观察位 " + px2(plan.buyLo) + "~" + px2(plan.buyHi) + "｜仓位 " + ((sk.pos && sk.pos.text) || "—") +
        "｜止损止盈等买点成立再给");
    }
    if (v.why) pts.push("卡在哪：" + v.why);
    return { head: head, pts: pts };
  }

  function renderStock(sk) {
    var c = sk.comp || {}, plan = sk.plan, v = stockVerdict(c.score, plan, sk.secScore);
    var line = stockLine(sk, c, v, plan);
    var canWrap = (typeof CORE !== "undefined" && CORE && CORE.cardWrap);
    var top = '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px">' +
      '<div><b style="font-size:13px">' + esc2(sk.name) + '</b> <span style="font-size:11px;color:#8b9199">' + esc2(sk.code) + '</span></div>' +
      '<div style="font-size:12px"><b>' + (isFin(sk.price) ? sk.price.toFixed(2) : "—") + '</b> ' +
      '<span style="color:' + ((sk.chg || 0) >= 0 ? "#d93025" : "#137333") + '">' +
      (isFin(sk.chg) ? (sk.chg >= 0 ? "+" : "") + sk.chg.toFixed(2) + "%" : "—") + '</span></div></div>';
    if (!canWrap) {   /* CORE 没加载时退回原来的整张卡，不能因为开关挂了就丢结果 */
      top = '<div style="background:#fafbfc;border:1px solid #eef1f4;border-radius:9px;padding:8px 9px;margin-top:7px">' + top;
    }
    var h = "";
    h += '<div style="font-size:11px;margin-top:3px">综合 <b style="color:' + v.c + '">' + (c.score == null ? "—" : c.score) + '</b>' +
      ' <span style="color:' + v.c + '">· ' + v.t + '</span>' +
      ' <span style="color:#999;font-size:10px">（' + esc2(v.why || "") + '）</span>' +
      (c.missing && c.missing.length ? ' <span style="color:#999">（缺 ' + c.missing.map(function (k) { return G.DIM_MAP[k].name; }).join("/") + '）</span>' : "") + '</div>';
    h += dimBars(sk.dim, (c.used && c.used.length) ? c.used : selectedKeys())

    if (plan && plan.watch) {
      /* 买点未成立：只给观察位，不给止损/止盈，避免出现「止损高于现价」这种自相矛盾的数字 */
      h += '<div style="margin-top:6px;font-size:11.5px;line-height:1.75">' +
        '<div><b>买点：观望</b> <span style="color:#8b9199;font-size:10px">' + esc2(plan.levelText || "") + '</span></div>' +
        '<div>观察位 <b>' + px2(plan.buyLo) + "~" + px2(plan.buyHi) + '</b>' +
        (isFin(plan.distPct) ? '<span style="color:#8b9199">（距现价 ' + (plan.distPct >= 0 ? "+" : "") + plan.distPct.toFixed(1) + '%，站回才算）</span>' : '') +
        '</div>' +
        '<div style="color:#8e0000">止损 / 止盈 / 持仓周期：<b>买点未成立，暂不给</b>（先等站回中枢下沿）</div>' +
        '<div>仓位 <b>' + esc2(sk.pos.text) + '</b></div>' +
        '<div style="color:#666">触发：' + esc2(plan.cond) + '</div>' +
        '</div>';
    } else if (plan) {
      h += '<div style="margin-top:6px;font-size:11.5px;line-height:1.75">' +
        '<div><b>买点：' + esc2(plan.kind) + '</b>' + (sk.plan && sk.plan.levelText ? ' <span style="color:#8b9199;font-size:10px">' + esc2(plan.levelText) + '</span>' : '') + '</div>' +
        '<div>买区 <b>' + plan.buyLo.toFixed(2) + "~" + plan.buyHi.toFixed(2) + '</b>' +
        (isFin(plan.distPct) ? '<span style="color:#8b9199">（距现价 ' + (plan.distPct >= 0 ? "+" : "") + plan.distPct.toFixed(1) + '%）</span>' : '') +
        ' ｜ 止损 <b style="color:#8e0000">' + plan.stop.toFixed(2) + '</b>（' + plan.stopPct.toFixed(1) + '%）' +
        ' ｜ 止盈1 <b style="color:#137333">' + plan.tp1.toFixed(2) + '</b>（+' + plan.tp1Pct.toFixed(1) + '%）' +
        ' ｜ 止盈2 <b style="color:#137333">' + plan.tp2.toFixed(2) + '</b>（+' + plan.tp2Pct.toFixed(1) + '%）</div>' +
        '<div>盈亏比 <b>' + plan.rr + '</b> ｜ 持仓周期 <b>' + esc2(plan.holdText) + '</b> ｜ 仓位 <b>' + esc2(sk.pos.text) + '</b></div>' +
        '<div style="color:#666">触发：' + esc2(plan.cond) + '<br>失效：' + esc2(plan.invalid) + '</div>' +
        '</div>';
    } else {
      h += '<div style="margin-top:6px;font-size:11px;color:#8e0000">未取到日线结构（K 线接口失败），本只只给评分、不给买卖价。</div>';
    }

    /* 主力与游资：明细（席位/大宗）是授权版功能，免费只给一行结论 */
    var det = (typeof LICX === "undefined") ? true : LICX.cap("gp_main_detail");
    if (!det) {
      var nb = 0;
      if (sk.lhb) nb += sk.lhb.filter(function (r) { return r.side === "B"; }).length;
      if (sk.bt) nb += sk.bt.length;
      h += '<div style="margin-top:6px;font-size:10.5px;color:#8e0000">主力/游资明细（席位、大宗买卖）为授权版功能：本只命中 ' + nb +
        ' 条记录，授权后逐条展开。</div>';
    } else if (sk.lhb && sk.lhb.length) {
      h += '<div style="margin-top:6px;font-size:10.5px;color:#444"><b>主力/游资（近 30 日龙虎榜）</b></div>';
      sk.lhb.slice(0, 5).forEach(function (r) {
        var amt = r.side === "B" ? r.buy : r.sell;
        h += '<div style="font-size:10.5px;color:#555;line-height:1.6">· ' + esc2(r.date) + " " +
          esc2((r.dept || "").slice(0, 22)) + " <b style=\"color:" + (r.side === "B" ? "#d93025" : "#137333") + "\">" +
          (r.side === "B" ? "买入 " : "卖出 ") + fmtAmt(amt) + "</b>" +
          (isFin(r.ratio) ? "（占当日成交 " + (r.ratio * 100).toFixed(1) + "%）" : "") + "</div>";
      });
    } else if (det) {
      h += '<div style="margin-top:6px;font-size:10.5px;color:#999">主力/游资：近 30 日无龙虎榜席位记录（不代表无资金，小额成交不上榜）</div>';
    }
    if (det && sk.bt && sk.bt.length) {
      h += '<div style="margin-top:5px;font-size:10.5px;color:#444"><b>主力/游资（近 30 日大宗交易）</b></div>';
      sk.bt.slice(0, 4).forEach(function (r) {
        var tag = /机构专用/.test(r.buyer) ? "机构买" : (/机构专用/.test(r.seller) ? "机构卖" : "营业部");
        h += '<div style="font-size:10.5px;color:#555;line-height:1.6">· ' + esc2(r.date) + " " + esc2(tag) + " " +
          fmtAmt(r.amt) + (isFin(r.vol) && r.vol > 0 ? " / " + (r.vol / 1e4).toFixed(0) + " 万股" : "") +
          " @" + (isFin(r.price) ? r.price.toFixed(2) : "—") +
          (isFin(r.premium) ? (r.premium >= 0 ? "（溢价 " : "（折价 ") + Math.abs(r.premium).toFixed(1) + "%）" : "") +
          " <span style=\"color:#8b9199\">" + esc2((r.buyer || "—").slice(0, 14)) + " ← " + esc2((r.seller || "—").slice(0, 14)) + "</span></div>";
      });
    }

    /* 公告 */
    if (sk.anns && sk.anns.length) {
      h += '<div style="margin-top:5px;font-size:10.5px;color:#444"><b>消息</b></div>';
      sk.anns.slice(0, 3).forEach(function (a) {
        h += '<div style="font-size:10.5px;color:#555;line-height:1.6">· ' + esc2(a.date.slice(5)) + " " + esc2(a.title.slice(0, 40)) + "</div>";
      });
    }
    /* 财务 */
    var f = sk.f10;
    if (f) {
      h += '<div style="margin-top:5px;font-size:10.5px;color:#666">基本面：ROE ' + (isFin(f.roe) ? f.roe.toFixed(2) + "%" : "—") +
        " ｜ 营收同比 " + (isFin(f.revYoY) ? f.revYoY.toFixed(1) + "%" : "—") +
        " ｜ 净利同比 " + (isFin(f.npYoY) ? f.npYoY.toFixed(1) + "%" : "—") +
        " ｜ PE " + (isFin(sk.quote.pe) ? sk.quote.pe.toFixed(2) : "—") +
        " ｜ PB " + (isFin(sk.quote.pb) ? sk.quote.pb.toFixed(2) : "—") +
        " ｜ 流通市值 " + (isFin(sk.quote.nmc) ? sk.quote.nmc.toFixed(0) + " 亿" : "—") + "</div>";
    }
    if (sk.risk && sk.risk.length) {
      h += '<div style="margin-top:4px;font-size:10.5px;color:#8e0000">风险：' + esc2(sk.risk.join(" / ")) + "</div>";
    }
    h += '<button class="mini-btn ghost" style="margin-top:6px;font-size:11px" onclick="(function(){try{var i=document.getElementById(\'codeInput\');if(i){i.value=\'' + esc2(sk.code) + '\';}if(window.__showView)window.__showView(\'analyze\');var b=document.getElementById(\'fetchBtn\');if(b)b.click();}catch(e){}})()">在「分析」页复核 ›</button>';
    if (canWrap) {
      /* 简略态：头部 + 一句人话 + 关键数字，其余（12 维、买点明细、主力、消息、基本面、风险、按钮）原样藏在分割标记之后 */
      return CORE.cardWrap({
        key: "gp:" + String(sk.code || ""), tag: "股评", top: top,
        head: line.head, pts: line.pts, detail: h,
        attrs: 'style="background:#fafbfc;border:1px solid #eef1f4;border-radius:9px;padding:8px 9px;margin-top:7px"'
      });
    }
    h += "</div>";
    return top + h;
  }

  /* v1.60.289：把「本次有没有可跟进个股」直接摊在页面上：
     有几只、卡在哪一级、最近的可观察标的离条件差多少，全部按本次真实数据算。 */
  function renderStockGate(g) {
    if (!g) return "";
    var h = '<div class="card" style="padding:10px 12px">';
    var c = g.follow ? "#137333" : (g.observe ? "#8a6d00" : "#6b7078");
    h += '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">' +
      '<h2 style="margin-bottom:2px">可跟进个股</h2>' +
      '<div style="font-size:11px;color:#444">本次 <b>' + g.n + '</b> 只 · 可跟进 <b style="color:' + c + '">' + g.follow +
      '</b> · 可观察 ' + g.observe + '</div></div>';
    h += '<div style="font-size:10.5px;color:#444;line-height:1.75;margin-top:2px">' +
      '逐级漏斗：买点成立 <b>' + g.plan + '</b> → 盈亏比 ≥' + g.t.rr + " <b>" + g.rr + '</b> → 分 ≥' + g.t.follow +
      " <b>" + g.score + '</b> → 板块分 ≥' + g.t.sector + " <b>" + g.follow + '</b></div>';

    if (g.follow && g.items.length) {
      h += '<div style="margin-top:5px">';
      g.items.forEach(function (x) {
        h += '<div style="font-size:11px;color:#333;line-height:1.7;border-top:1px dashed #eee;padding-top:4px">' +
          '<b>' + esc2(x.name) + '</b> <span style="color:#8b9199">' + esc2(x.code) + " · " + esc2(x.s) + '</span>' +
          ' ｜ 分 <b>' + x.score + '</b> ｜ ' + esc2(x.kind) +
          ' ｜ 买区 <b>' + px2(x.buyLo) + "~" + px2(x.buyHi) + '</b>' +
          (isFin(x.dist) ? '（距现价 ' + (x.dist >= 0 ? "+" : "") + x.dist.toFixed(1) + '%）' : "") +
          ' ｜ 盈亏比 <b>' + x.rr + '</b>' + (isFin(x.stop) ? ' ｜ 止损 ' + px2(x.stop) : "") +
          ' ｜ ' + esc2(x.pos || "") + '</div>';
      });
      h += '</div>';
    } else {
      h += '<div style="font-size:11px;color:#8e0000;margin-top:4px">本次没有同时满足「买点成立 + 盈亏比 ≥' + g.t.rr +
        ' + 分 ≥' + g.t.follow + ' + 板块 ≥' + g.t.sector + '」的个股，按漏斗如实给出卡点；不做「凑一只」的处理。</div>';
      if (g.top && g.top.length) {
        h += '<div style="font-size:11px;color:#444;line-height:1.7;margin-top:4px"><b>最接近的观察标的</b>（仅供盯盘，不是买点）：</div>';
        g.top.forEach(function (x) {
          h += '<div style="font-size:11px;color:#555;line-height:1.65">· ' + esc2(x.name) + " " + esc2(x.code) +
            " 分 <b>" + x.score + "</b> · " + esc2(x.kind) + ' 买区 ' + px2(x.buyLo) + "~" + px2(x.buyHi) +
            " 盈亏比 " + (x.rr == null ? "—" : x.rr) + "</div>";
        });
      }
    }
    h += '<div style="font-size:10px;color:#999;margin-top:5px;line-height:1.6">个股分与板块分不是同一把尺子：个股分是 12 维加权均值（中性锚 50），' +
      '实测 199 只真实样本 P50=54 / P90=59 / 最高 61；板块分按热度 35% + 成分股 40% + 环境 25% 重算，才用 75/65/55。</div>';
    h += "</div>";
    return h;
  }

  function renderSector(s, i) {
    var sc = s.sec || {}, v = verdict(sc.score);
    var h = '<div class="card" style="padding:10px 12px">';
    h += '<div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">' +
      '<div><b style="font-size:14px">' + (i + 1) + ". " + esc2(s.name) + '</b>' +
      ' <span style="font-size:10px;color:#999">' + (s.kind === "concept" ? "概念" : "行业") + '</span>' +
      (s.rank ? ' <span style="font-size:10px;color:#aaa">全量第 ' + s.rank + (s.scanTotal ? " / " + s.scanTotal : "") + '</span>' : '') + '</div>' +
      '<div style="font-size:12px;color:' + v.c + '"><b style="font-size:15px">' + (sc.score == null ? "—" : sc.score) + '</b> ' + v.t + '</div></div>';
    h += '<div style="font-size:11px;color:#444;margin-top:3px">板块 ' +
      '<b style="color:' + ((s.chg || 0) >= 0 ? "#d93025" : "#137333") + '">' + (isFin(s.chg) ? (s.chg >= 0 ? "+" : "") + s.chg.toFixed(2) + "%" : "—") + '</b>' +
      " ｜ 成交 " + fmtAmt(s.amount) + " ｜ 涨停 " + (s.zt || 0) + " 家" +
      (s.lead ? " ｜ 领涨 " + esc2(s.lead) : "") +
      (s.candN != null ? " ｜ 候选 " + s.candN + " 只 / 深挖 " + (s.digN || 0) + " / 展示 " + (s.shownN || 0) : "") + "</div>";
    h += '<div style="font-size:10.5px;color:#6b7078;margin-top:3px">板块分 = 热度 ' + sc.heat + "（35%）· 环境 " + (sc.env == null ? "—" : sc.env) + "（25%）· 成分股 " + (sc.stocks == null ? "—" : sc.stocks) + "（40%）</div>";
    h += dimBars(s.dim, ["theme", "policy", "intl", "zt", "macro", "idx"].filter(function (k) { return ((GPD.last && GPD.last.dims) || []).indexOf(k) >= 0; }));
    /* 驱动理由：取各维第一条证据 */
    var drives = [];
    ["policy", "intl", "theme", "zt", "macro", "idx"].forEach(function (k) {
      var d = s.dim && s.dim[k];
      if (d && d.items && d.items.length) {
        var it = d.items[0];
        drives.push(G.DIM_MAP[k].name + "：" + it.value);
      }
    });
    if (drives.length) {
      h += '<div style="margin-top:4px;font-size:10.5px;color:#444;line-height:1.65">' +
        drives.slice(0, 4).map(function (x) { return "· " + esc2(x); }).join("<br>") + "</div>";
    }
    /* v1.60.277：板块可跟进但板块内没有可跟进个股——逐条归因 + 可操作提示 */
    if (s.gap && (s.gap.divergent || s.gap.level === "warn")) {
      var g = s.gap;
      var gc = g.divergent ? "#8e0000" : "#8a6d00";
      var gbg = g.divergent ? "#fdf3f3" : "#fffbf0";
      var gbd = g.divergent ? "#f3c2c2" : "#f0e0b0";
      h += '<div style="margin-top:8px;border:1px solid ' + gbd + ';background:' + gbg + ';border-radius:8px;padding:8px 9px">';
      h += '<div style="font-size:12px;font-weight:700;color:' + gc + '">板块可跟进 · 个股暂无入口</div>';
      h += '<div style="font-size:10.5px;color:#444;line-height:1.7;margin-top:3px">板块分 <b>' + g.score + '</b>（' + g.verdict +
        '），但展示的 ' + g.shownN + ' 只候选里判为可跟进/可观察的有 <b>' + g.good + '</b> 只。逐项归因：</div>';
      if (g.reasons.length) {
        h += '<div style="font-size:10.5px;color:#444;line-height:1.7;margin-top:2px">';
        g.reasons.slice().sort(function (a, b) { return b.n - a.n; }).forEach(function (r) {
          h += '<div>· <b>' + esc2(r.k) + "</b> " + r.n + " 只 — " + esc2(String(r.txt).replace(/^\d+\s*只/, "")) + "</div>";
        });
        h += '</div>';
      }
      if (g.advice) h += '<div style="font-size:10.5px;color:' + gc + ';line-height:1.7;margin-top:4px">→ ' + esc2(g.advice) + '</div>';
      h += '</div>';
    }
    (s.stocks || []).forEach(function (sk) { h += renderStock(sk); });
    if ((!s.stocks || !s.stocks.length) && !(s.gap && (s.gap.divergent || s.gap.level === "warn"))) {
      h += '<div style="font-size:11px;color:#8e0000;margin-top:6px">本板块没有筛出可跟进个股（全部封板 / 换手过热 / 结构失败）。</div>';
    }
    h += "</div>";
    return h;
  }

  function render(r) {
    var host = $("gpOut");
    if (!host) return;
    if (!r || !r.sectors) { host.innerHTML = ""; return; }
    var m = r.market || {}, h = "";

    h += '<div class="card" style="padding:10px 12px"><h2 style="margin-bottom:4px">市场温度</h2>';
    h += '<div style="font-size:11.5px;color:#333;line-height:1.8">';
    (m.idx || []).forEach(function (x) {
      if (!x.name) return;
      h += '<span style="margin-right:12px">' + esc2(x.name) + ' <b>' + (isFin(x.price) ? x.price.toFixed(2) : "—") + '</b> ' +
        '<span style="color:' + ((x.chgPct || 0) >= 0 ? "#d93025" : "#137333") + '">' +
        (isFin(x.chgPct) ? (x.chgPct >= 0 ? "+" : "") + x.chgPct.toFixed(2) + "%" : "—") + "</span></span>";
    });
    h += "涨停 <b>" + (m.ztCount || 0) + "</b> 家";
    var cf = m.cffex;
    if (cf && cf.ok) {
      var cparts = [];
      ["IF", "IH", "IC", "IM"].forEach(function (p) {
        var d = cf.prods && cf.prods[p];
        if (!d) return;
        cparts.push(p + " 净空 " + fmtHand(d.net) + "（" + (d.dNet >= 0 ? "+" : "") + Math.round(d.dNet) + "）");
      });
      h += '<div style="font-size:10.5px;color:#444;margin-top:3px">期指持仓 ' + esc2(cf.day || "") + esc2(cfGapText(cf)) + "：" + cparts.join(" ｜ ") + "</div>";
    }
    var iq = m.intl || {};
    ["hf_XAU", "hf_CL", "usIXIC", "usSOXX", "hkHSI"].forEach(function (k) {
      var q = iq[k];
      if (!q || !isFin(q.chg)) return;
      h += '<span style="margin-left:12px;color:#6b7078">' + esc2(q.name || k) + " " +
        (q.chg >= 0 ? "+" : "") + q.chg.toFixed(2) + "%</span>";
    });
    h += "</div>";
    h += '<div style="font-size:10px;color:#999;margin-top:4px">生成时间 ' + fmtTime(r.ts) +
      " ｜ 维度 " + r.dims.map(function (k) { return G.DIM_MAP[k].name; }).join("+") +
      " ｜ 用时 " + (r.elapsed / 1000).toFixed(1) + "s ｜ 数据：新浪板块 / 腾讯报价与外盘 / 东财财报·公告·龙虎榜</div>";
    /* v1.60.479：级别期望披露——本页买卖价位 100% 来自日线结构，所以能给的就是日线那一档的期望；
       分钟级数字不搬过来顶（不同级别边际差一个数量级）。样本不足时如实写，不硬凑数字。 */
    h += (function () {
      var le = r.levelExpectancy;
      if (!le && typeof levelExpectancy470 === "function") { try { le = levelExpectancy470("日线"); } catch (e) { le = null; } }
      if (!le) return '<div style="font-size:10.5px;color:#8a6d3b;margin-top:5px">本页价位来自日线结构，但级别期望表缺失，暂不披露期望。</div>';
      if (le.n === null) return '<div style="font-size:10.5px;color:#8a6d3b;margin-top:5px">本页价位来自日线结构：日线样本不足，不做期望披露（不拿别的级别数字顶替）。</div>';
      return '<div style="font-size:10.5px;color:' + (le.caution ? "#8e0000" : "#0b5cad") + ';margin-top:5px;line-height:1.65">' +
        '本页买卖价位全部取自 <b>日线</b> 结构（笔/中枢/买卖点都在日线上算），对应历史期望（130 份真实样本）：' +
        '<b>' + le.n + '</b> 笔 · 扣成本净 <b>' + (le.mean * 100).toFixed(2) + '%</b>／胜率 <b>' + (le.win * 100).toFixed(1) +
        '%</b>（零成本 ' + (le.mean_c0 * 100).toFixed(2) + '% → 双倍滑点 ' + (le.mean_c3 * 100).toFixed(2) + '%）→ ' +
        esc2(le.verdict || "") + '。换到分钟级看同一套价位，历史边际差一个数量级，别把日线结论套到分钟图上。</div>';
    })();
    h += "</div>";

    if (r.stockGate) h += renderStockGate(r.stockGate);

    /* v1.60.277：结论自测卡——每次生成都审计一遍，存疑项不隐藏 */
    if (r.check && r.check.items) {
      var ck = r.check;
      var ckc = ck.warn ? "#8a6d00" : "#137333";
      h += '<div class="card" style="padding:10px 12px"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:8px">' +
        '<h2 style="margin-bottom:2px">结论自测</h2>' +
        '<div style="font-size:11px;color:' + ckc + '">通过 <b>' + ck.pass + "</b>/" + ck.total +
        (ck.warn ? " · 存疑 " + ck.warn : "") + (ck.info ? " · 背离 " + ck.info : "") + "</div></div>";
      h += '<div style="font-size:10.5px;line-height:1.75;margin-top:2px">';
      ck.items.forEach(function (it) {
        var ic = it.level === "pass" ? "✓" : (it.level === "info" ? "!" : "✗");
        var cc = it.level === "pass" ? "#137333" : (it.level === "info" ? "#8a6d00" : "#d93025");
        h += '<div style="color:#444"><b style="color:' + cc + '">' + ic + " " + esc2(it.name) + '</b> <span style="color:#666">' + esc2(it.detail) + "</span></div>";
      });
      h += "</div></div>";
    }

    h += '<div class="card" style="padding:8px 12px"><div style="font-size:11px;color:#444;line-height:1.7">' +
      "<b>怎么读这份股评</b>：先看板块分（>75 可跟进 / 65~75 观察小仓 / <55 回避），再看板块里个股的<b>买区与止损</b>。" +
      "个股分是另一把尺子：可跟进 = 买点成立 + 盈亏比 ≥1.2 + 分 ≥58 + 板块 ≥65，结果见顶部「可跟进个股」漏斗。" +
      "每份结果顶部有「<b>结论自测</b>」：维度分数区间、综合分能否复算、买区与现价是否矛盾、展示数是否越界，逐项打勾或标存疑。" +
      "板块判为可跟进但板块内挑不出可跟进个股时，板块下会给出<b>过滤漏斗归因</b>（封板 / 换手过热 / 流动性 / 结构未完成）与等待位。" +
      "买区来自本级别中枢（段中枢优先，不足回退笔中枢并标注），止盈按中枢高度投射，持仓周期由级别与买点类型决定。" +
      "龙虎榜只记录<b>上榜的大额席位</b>，没上榜不等于没资金。</div></div>";

    r.sectors.forEach(function (s, i) { h += renderSector(s, i); });

    h += '<div class="card" style="padding:10px 12px"><div style="font-size:10.5px;color:#8e0000;line-height:1.7">' +
      "免责声明：本模块是用公开数据 + 固定公式算出来的量化评估，<b>不是投资建议</b>，也不预测涨跌。" +
      "买卖价是结构位置，不是承诺成交价；停牌、涨跌停、流动性不足都会让计划失效。" +
      "政策维度来自内置映射库（人工维护，条目含机构与年份），消息维度只读公告标题关键词，两者都不等于完整基本面研究。</div></div>";
    host.innerHTML = h;
    /* v1.60.316：每生成一次股评就把这批票写进「股评筛选记录」（买区区间原样保留） */
    try { if (window.rvScanPushGpReport) window.rvScanPushGpReport(r); } catch (e) {}
  }

  /* ============================ 初始化 ============================ */
  function restore() {
    var raw = null;
    try { raw = localStorage.getItem(GPD.KEY); } catch (e) {}
    if (!raw) return;
    try {
      var r = JSON.parse(raw);
      if (r && r.sectors && Date.now() - r.ts < 24 * 3600e3) {
        GPD.last = r;
        render(r);
        setProg("已恢复上次股评（" + fmtTime(r.ts) + "），可点上面按钮重新生成。", "#6b7078");
      }
    } catch (e) {}
  }

  function init() {
    if (!$("gpDims")) return;
    renderDims();
    /* v1.60.276：非高级态把输入框直接压到矩阵上限，并写明原因——不然用户填 30 板块却只出 2/4 个，会以为算错了 */
    if (typeof LICX !== "undefined" && !LICX.isPro()) {
      var capSec = LICX.cap("gp_sector"), capStock = LICX.cap("gp_stock");
      var tn = LICX.isBasic() ? "基础授权" : "免费版";
      var dimNames = LICX.isBasic() ? "结构/题材/基本面/消息/政策/主力/量价/趋势/涨停强度" : "缠论结构 / 题材 / 基本面";
      var sn = $("gpSectorN"), kn = $("gpStockN");
      if (sn && typeof capSec === "number") { sn.value = capSec; sn.max = capSec; }
      if (kn && typeof capStock === "number") {
        var per = Math.max(1, Math.floor(capStock / Math.max(1, capSec || 1)));
        kn.value = per;
        /* v1.60.277：单板块只数上限放到总预算，板块数调小后可提高每板块只数（run 内再按 N 收口并提示） */
        kn.max = capStock;
      }
      if ($("gpRun")) $("gpRun").textContent = runBtnLabel();
      if ($("gpLicNote")) {
        var proTxt = "高级授权：额度不限（" + LICX.MATRIX.gp_dim.pro + " 维，含国际动态/大盘环境与龙虎榜/大宗明细）";
        var basicTxt = "基础授权：" + LICX.MATRIX.gp_dim.basic + " 维 · " + LICX.MATRIX.gp_sector.basic + " 板块 · " + LICX.MATRIX.gp_stock.basic + " 只 · 每日 " + LICX.MATRIX.gp_run.basic + " 次";
        $("gpLicNote").innerHTML = tn + "：" + LICX.cap("gp_dim") + " 维（" + dimNames + "）· " + capSec + " 板块 · " + capStock +
          " 只 · 每日 " + LICX.cap("gp_run") + " 次。<br>" + (LICX.isBasic() ? proTxt : (basicTxt + "；" + proTxt)) + "。";
        $("gpLicNote").style.display = "";
      }
    } else if ($("gpLicNote")) {
      $("gpLicNote").style.display = "none";
    }
    /* v1.60.277：按钮文案统一由 runBtnLabel() 决定（高级态此前漏设，一直显示默认文案） */
    if ($("gpRun")) $("gpRun").textContent = runBtnLabel();
    if ($("gpRun")) $("gpRun").onclick = run;
    if ($("gpClear")) $("gpClear").onclick = function () {
      GPD.last = null;
      try { localStorage.removeItem(GPD.KEY); } catch (e) {}
      if ($("gpOut")) $("gpOut").innerHTML = "";
      setProg("已清空。", "#6b7078");
    };
    restore();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  GPD.run = run;
  GPD.render = render;
  /* v1.60.277：自检与背离归因导出给验收脚本直接调（页面行为不变） */
  GPD._buildGap = buildGap;
  GPD._selfCheck = selfCheck;
})();


