/* chan.js — 缠论确定性核心（从 chan_core.py v352.0 移植）
 * 逻辑逐函数对齐 Python 版：包含处理→分型→笔→线段→中枢→MACD→背驰→买卖点候选→结构
 * v353.0 原文口径纠正（依据 chanlun-main docs/spec 与《缠论》原文条目）：
 *   M11 中枢端点相等算碰到：ZG >= ZD 即成立，允许中枢缩为一个价位（原 lo>=hi 漏判）
 *   W24/W46 背驰级别按「该笔之前已有几个中枢」判，>=2 才算趋势背驰；盘整背驰不构成一买
 *   M28 第三类买卖点只针对最近的那个中枢，不再在已被新中枢取代的旧中枢上重复产出
 *   M29 二买/二卖创新低（高）时，须该段对一类段存在盘整背驰才成立
 * 注：以上四项经 11 只 × 320 根日线逐根重放验证，代价见交付报告；线段算法仍为三笔重叠简版。
 * 仅供技术结构分析，不构成投资建议。
 */
"use strict";

function round4(x) { return Math.round(x * 10000) / 10000; }
/* v1.60.195：全引擎统一的日期/时分比较。
   两边都带时分（YYYY-MM-DD HH:mm）才按完整时间比；任一边只有日期就按日期比。
   这样日线候选对 30 分钟数据不会被当天 15:00 的笔顶出去，30 分钟候选对 5 分钟数据
   又不会把同一天 09:45/10:30 混成一根。 */
function dtHasTime(x) { return /^\d{4}-\d{2}-\d{2}\s+\d{1,2}:\d{2}/.test(String(x == null ? "" : x).replace("T", " ").trim()); }
function dtKey(x) { return String(x == null ? "" : x).replace("T", " ").trim(); }
function dtShow(x) { const s = dtKey(x); return dtHasTime(s) ? s : s.slice(0, 10); }
function cmpDateTime(a, b) {
  const A = dtKey(a), B = dtKey(b);
  if (!A || !B) return 0;
  if (dtHasTime(A) && dtHasTime(B)) return (A < B ? -1 : (A > B ? 1 : 0));
  const ad = A.slice(0, 10), bd = B.slice(0, 10);
  return (ad < bd ? -1 : (ad > bd ? 1 : 0));
}
function f4(x) { return x.toFixed(4); }
/* v1.60.449：判「前方同向中枢」时必须先确认两座中枢同级。
   原文的「两个同向中枢」指本级别中枢依次抬高/降低；但引擎里存在中枢升级（upgraded / level_offset≥1，
   例如 9 段延伸升级、或由次级别递归合成），这类中枢的区间本来就比本级别宽，
   拿它的 ZG/ZD 去和本级别中枢比「一高一低」，会把「次级别升级中枢盖住本级别」误读成同向，
   从而把盘整背驰错标成趋势背驰，一类点跟着被放出来。这里只做同级校验，不改区间算法。 */
function pivLevelOf(z) {
  const v = (z && z.level_offset !== undefined && z.level_offset !== null) ? Number(z.level_offset) : 0;
  return isFinite(v) ? v : 0;
}
function pivSameLevel(a, b) { return pivLevelOf(a) === pivLevelOf(b); }
function round3(x) { return Math.round(x * 1000) / 1000; }

/* ---------------- K线装载 ---------------- */
function loadKlines(csvText) {
  // 支持 date,open,high,low,close[,volume] 表头（兼容逗号/制表符/分号分隔）
  const lines = csvText.replace(/\r/g, "").split("\n").map(s => s.trim()).filter(s => s.length > 0);
  if (lines.length < 2) throw new Error("K线数据为空或格式错误");
  const head = lines[0].toLowerCase();
  const delim = head.includes("\t") ? "\t" : (head.includes(";") ? ";" : ",");
  const headers = head.split(delim).map(h => h.trim());
  const idx = {};
  ["date", "open", "high", "low", "close", "volume"].forEach((f, i) => {
    idx[f] = headers.indexOf(f);
  });
  if (idx.date < 0 || idx.open < 0 || idx.close < 0) throw new Error("表头需含 date,open,high,low,close[,volume]");
  const out = [];
  for (let n = 1; n < lines.length; n++) {
    const c = lines[n].split(delim);
    if (c.length < 5) continue;
    const row = {
      date: c[idx.date].trim(),
      open: parseFloat(c[idx.open]),
      high: parseFloat(c[idx.high]),
      low: parseFloat(c[idx.low]),
      close: parseFloat(c[idx.close]),
      volume: idx.volume >= 0 && c[idx.volume] !== "" ? parseFloat(c[idx.volume]) : 0.0
    };
    if (isNaN(row.open) || isNaN(row.high) || isNaN(row.low) || isNaN(row.close)) continue;
    out.push(row);
  }
  if (out.length < 10) throw new Error("有效K线不足10根");
  return repairOrder(out);
}

/* v1.60.614：K 线顺序修正。真实数据源的 CSV 经常带「重复日期」或「倒序行」（多段导出拼接、
   盘中追加写回、手工复制粘贴），引擎原来照单全收：笔会连反、中枢会错位，而且完全不报错。
   这里统一按日期升序重排、同日期只保留最后出现的一条（最新写入的那份），并把修正事实挂在数组上，
   由界面明说「修过什么」，而不是偷偷改数据。 */
function repairOrder(list) {
  if (!list || !list.length) return list;
  var n = list.length, dup = 0, reversed = 0, i;
  var lastIdx = {};
  for (i = 0; i < n; i++) {
    var d = String(list[i].date || "");
    if (lastIdx[d] !== undefined) dup++;
    lastIdx[d] = i;
    if (i > 0 && d < String(list[i - 1].date || "")) reversed++;
  }
  if (!dup && !reversed) { list._repair = null; return list; }
  /* 去重：同日期保留最后一次出现（后写入的覆盖先写入的） */
  var keep = [];
  for (i = 0; i < n; i++) {
    var dd = String(list[i].date || "");
    if (lastIdx[dd] !== i) continue;
    keep.push(list[i]);
  }
  /* 排序：日期字符串按字典序即时间序（YYYY-MM-DD[ HH:MM:SS] 两种格式都成立） */
  keep.sort(function (a, b) {
    var x = String(a.date || ""), y = String(b.date || "");
    return x < y ? -1 : (x > y ? 1 : 0);
  });
  keep._repair = { dup: dup, reversed: reversed, before: n, after: keep.length };
  return keep;
}

function isInclusive(a, b) {
  return (a.high >= b.high && a.low <= b.low) || (b.high >= a.high && b.low <= a.low);
}

/* 包含处理（返回处理后序列 + 每组覆盖的原始索引） */
function mergeInclusionWithMap(klines) {
  const out = [], groups = [];
  /* v1.60.260：包含方向计数（教材补遗 S01/S02）。只统计，不改变合并逻辑。 */
  const incl = { up: 0, down: 0 };
  /* v1.60.271 首链方向锁：out.length 一直为 2 时没有「前一根已处理K线」可定方向。
     旧实现每合并一次就拿「新根 vs 当前合并根」重判，方向在同一条包含链里来回翻转，
     合并结果既不是向上极值也不是向下极值（sh600021 实测 got 9.81/9.52，
     向上应 10.09/9.52、向下应 9.80/9.51；全市场 696/4593 只命中）。
     修法：首链方向只在进入链时定一次并锁死（headUp），一旦能用 pro[len-3] 定方向就解锁，
     回到原文「方向由前一根已处理K线决定」。 */
  let headUp = null;
  for (let idx = 0; idx < klines.length; idx++) {
    const k = klines[idx];
    out.push(Object.assign({}, k));
    groups.push([idx]);
    while (out.length >= 2 && isInclusive(out[out.length - 2], out[out.length - 1])) {
      const a = out[out.length - 2], b = out[out.length - 1];
      let up;
      if (out.length >= 3) { up = a.high >= out[out.length - 3].high; headUp = null; }
      else if (headUp !== null) up = headUp;
      else { up = b.high >= a.high; headUp = up; }
      if (up) incl.up++; else incl.down++;
      const m = {
        date: a.date, open: a.open,
        high: up ? Math.max(a.high, b.high) : Math.min(a.high, b.high),
        low: up ? Math.max(a.low, b.low) : Math.min(a.low, b.low),
        close: b.close,
        volume: (a.volume || 0) + (b.volume || 0)
      };
      out[out.length - 2] = m;
      groups[groups.length - 2] = groups[groups.length - 2].concat(groups[groups.length - 1]);
      out.pop(); groups.pop();
    }
  }
  return { pro: out, groups: groups, incl: incl };
}

/* ---------------- 分型 ---------------- */
function findFractals(pro) {
  const fractals = [];
  for (let i = 1; i < pro.length - 1; i++) {
    const c = pro[i], l = pro[i - 1], r = pro[i + 1];
    if (c.high > l.high && c.high > r.high && c.low > l.low && c.low > r.low) {
      fractals.push({ idx: i, type: "top", high: c.high, low: c.low, date: c.date });
    } else if (c.low < l.low && c.low < r.low && c.high < l.high && c.high < r.high) {
      fractals.push({ idx: i, type: "bottom", high: c.high, low: c.low, date: c.date });
    }
  }
  return fractals;
}

/* ---------------- 笔 ---------------- */
/* v1.60.257 R1：笔端点 vs 原始区间的统一标注（原文 62 课：笔端点必须取该方向极值）
   实测（10 份真实行情）：旧 conflictOf 用合并 K 线的 seg 比对，与审计用原始 K 线区间的口径不一致，
   8 个样本 14 处「端点 != 区间极值」里只有 3 处被标出，其余静默漂过（300750 第 24 笔 341.81 vs 346.60、
   600519 30 分第 8 笔 1298.09 vs 1282）。这里改用原始 K 线重算，并排除「端点那一根自身」：
   同一根 K 线内高低点的先后顺序不可知，把它当违规是假阳性（300750#24、600519#8 就是这种）。 */
/* v1.60.363（原文口径）：笔的端点是「分型极值」所在，不是「包含处理后那一组的组首」。
   包含处理会把相邻一根的极值并进同一组，组首日期与极值日因此可能差 1—N 根；
   实测 109 只真实日线 6,962 个端点里 1,437 个（20.6%）日期与极值日不一致。
   后果两条：① 图上笔端点画歪一根（date→index 取到组首那根）；
             ② 区间套窗口右端早一天，次级别同点背驰被算成「窗口外」→ 漏证。
   这里把端点日期对齐到极值所在那根原始 K；原值留在 *_decl 供审计，价格与笔序不动。 */
/* v1.60.363（源头）：分型日期也要对齐到极值那根原始 K。
   分型本来是「合并K」上的点（date 取组首那根），笔端点只是继承它的 date；
   只在笔下功夫会让「笔端点日期」与「分型日期」两套并存——实测 600019 的一买/类二买
   就是这样被判定器丢掉（拿笔端点日期去找分型，找不到）。所以先在分型层对齐。 */
function alignFractalDatesToExtreme(fractals, klines) {
  let n = 0;
  if (!Array.isArray(fractals) || !klines || !klines.length) return n;
  const TOL = 0.011;
  for (const f of fractals) {
    if (!f || f.raw_start === undefined || f.raw_end === undefined) continue;
    const want = f.type === "top" ? +f.high : +f.low;
    const isHigh = f.type === "top";
    const a = Math.max(0, f.raw_start), b = Math.min(klines.length - 1, f.raw_end);
    let best = null;
    for (let k = a; k <= b; k++) {
      const v = isHigh ? +klines[k].high : +klines[k].low;
      const d = Math.abs(v - want);
      if (d > TOL) continue;
      const dist = Math.abs(k - f.raw_start);
      if (!best || d < best.d - 1e-9 || (Math.abs(d - best.d) <= 1e-9 && dist < best.dist)) best = { k: k, d: d, dist: dist };
    }
    if (!best) continue;
    const real = dtKey(klines[best.k].date);
    const cur = (f.date === null || f.date === undefined) ? "" : dtKey(f.date);
    if (!real || real === cur) continue;
    f.date_decl = f.date;
    f.date = real;
    f.date_aligned = true;
    f.raw_idx = best.k;
    n++;
  }
  return n;
}

/* 笔端点分型的原始日期挂到笔上，供页面披露「从哪天改到哪天」。 */
function attachPenDateDecl(pens, fractals) {
  let n = 0;
  if (!Array.isArray(pens) || !Array.isArray(fractals) || !fractals.length) return n;
  const byIdx = {};
  for (const f of fractals) if (f && f.idx !== undefined) byIdx[f.idx] = f;
  for (const p of pens) {
    if (!p) continue;
    const fs = byIdx[p.start_idx], fe = byIdx[p.end_idx];
    if (fs && fs.date_decl) { p.start_date_decl = fs.date_decl; p.date_aligned = true; n++; }
    if (fe && fe.date_decl) { p.end_date_decl = fe.date_decl; p.date_aligned = true; n++; }
  }
  return n;
}

function alignPenDatesToExtreme(pens, klines) {
  let n = 0;
  if (!pens || !klines || !klines.length) return n;
  const TOL = 0.011;
  const hiOf = (b) => Math.max(+b.high, +b.close, +b.open);
  const loOf = (b) => Math.min(+b.low, +b.close, +b.open);
  /* 端点价 -> 该笔区间里真正出现这个极值的那根原始 K。
     优先完全相等；同价并列时取离原下标最近的；±TOL 内都没有就保留原日期并标 unresolved。 */
  const locate = (lo, hi, anchor, price, isHigh) => {
    if (!(hi >= lo)) return null;
    const a = Math.max(0, lo - 2), b = Math.min(klines.length - 1, hi + 2);
    let best = null;
    for (let k = a; k <= b; k++) {
      const v = isHigh ? hiOf(klines[k]) : loOf(klines[k]);
      const d = Math.abs(v - price);
      if (d > TOL) continue;
      const dist = Math.abs(k - anchor);
      if (!best || d < best.d - 1e-9 || (Math.abs(d - best.d) <= 1e-9 && dist < best.dist)) best = { k: k, d: d, dist: dist };
    }
    return best;
  };
  /* 相邻两笔共用同一个端点（笔 i 的终点 == 笔 i+1 的起点）。必须一次算、两边写，
     否则两笔会各自搜到同价的不同一根，出现「前笔 6-09 收、后笔 6-08 开」的时间倒挂。 */
  const apply = (p, rawKey, dKey, declKey, k) => {
    const real = dtKey(klines[k].date);
    /* 只改日期：raw_start_idx/raw_end_idx 是 MACD 与区间求和的取样范围，动它等于偷偷改背驰面积
       （实测 600019 会因此丢掉 6 月的一买/类二买）。下标原地保留，落点写 date_src_idx。 */
    p[rawKey === "raw_start_idx" ? "src_start_idx" : "src_end_idx"] = k;
    const cur = (p[dKey] === null || p[dKey] === undefined) ? "" : dtKey(p[dKey]);
    if (!real || real === cur) return 0;
    p[declKey] = p[dKey];
    p[dKey] = real;
    p.date_aligned = true;
    return 1;
  };
  const edges = [];
  for (let i = 0; i < pens.length; i++) {
    const x = pens[i];
    if (!x) continue;
    if (i === 0) {
      const lo = Math.min(x.raw_start_idx === undefined ? 0 : x.raw_start_idx, x.raw_end_idx === undefined ? klines.length - 1 : x.raw_end_idx);
      const hi = Math.max(x.raw_start_idx === undefined ? 0 : x.raw_start_idx, x.raw_end_idx === undefined ? klines.length - 1 : x.raw_end_idx);
      const hit = locate(lo, hi, x.raw_start_idx === undefined ? lo : x.raw_start_idx, +x.start_price, x.dir === "down");
      if (hit) n += apply(x, "raw_start_idx", "start_date", "start_date_decl", hit.k);
    }
    const lo = Math.min(x.raw_start_idx === undefined ? 0 : x.raw_start_idx, x.raw_end_idx === undefined ? klines.length - 1 : x.raw_end_idx);
    const hi = Math.max(x.raw_start_idx === undefined ? 0 : x.raw_start_idx, x.raw_end_idx === undefined ? klines.length - 1 : x.raw_end_idx);
    const hit = locate(lo, hi, x.raw_end_idx === undefined ? hi : x.raw_end_idx, +x.end_price, x.dir === "up");
    edges.push(hit ? hit.k : null);
    if (hit) n += apply(x, "raw_end_idx", "end_date", "end_date_decl", hit.k);
  }
  for (let i = 0; i < pens.length - 1; i++) {
    const k = edges[i];
    if (k === null || k === undefined) continue;
    n += apply(pens[i + 1], "raw_start_idx", "start_date", "start_date_decl", k);
  }
  return n;
}

function annotatePenConflicts(pens, data, pro, fractals) {
  /* v1.60.259 R3：笔端点自检改成「合并 K 线 + 分型」口径（原文 62 课的唯一口径）。
     旧版逐根扫原始 K 线，把「同一合并 K 线内部的高低点先后」也算成违规：实测 1136 条标注里
     615 条落点根本不是分型（原始 K 线里更极端，合并后不成分型），属假阳性。
     现在两套并列、分工写清：
       extreme_conflict  —— 合并口径，落点是同类型分型且更极端，才算真违例（本次修复后应为 0）；
       bar_extreme_conflict —— 原始 K 线口径，仅作披露（同根 K 线内先后不可知，不能据此改笔）。 */
  if (!Array.isArray(pens)) return;
  const byType = { top: [], bottom: [] };
  for (const f of (fractals || [])) if (byType[f.type]) byType[f.type].push(f);
  for (const x of pens) {
    let hit = null;
    if (pro && fractals && fractals.length) {
      const lo = Math.min(x.start_idx, x.end_idx), hi = Math.max(x.start_idx, x.end_idx);
      const scan = function (want, base, isEnd) {
        let best = null;
        for (const f of byType[want]) {
          if (f.idx <= lo || f.idx >= hi) continue;
          const v = want === "top" ? f.high : f.low;
          if (want === "top" ? v <= base + 1e-9 : v >= base - 1e-9) continue;
          if (!best || (want === "top" ? v > best.price : v < best.price)) best = { price: v, date: f.date, isEnd: isEnd };
        }
        return best;
      };
      const e = scan(x.dir === "up" ? "top" : "bottom", x.end_price, true);
      const s2 = scan(x.dir === "up" ? "bottom" : "top", x.start_price, false);
      hit = e || s2;
    }
    if (hit) {
      x.extreme_conflict = true;
      x.conflict_kind = hit.isEnd ? "end" : "start";
      x.conflict_price = hit.price;
      x.conflict_date = hit.date;
    } else {
      x.extreme_conflict = false;
      x.conflict_kind = null;
      x.conflict_price = null;
      x.conflict_date = null;
    }
    /* 原始 K 线口径：只披露，不参与是否违规的判定 */
    let barHit = null;
    if (Array.isArray(data)) {
      const rs = x.raw_start_idx, re = x.raw_end_idx;
      if (rs != null && re != null && re > rs) {
        const isUp = x.dir === "up";
        for (let k = rs; k <= re; k++) {
          const b = data[k];
          if (!b) continue;
          if (k > rs) {
            const v = isUp ? b.low : b.high;
            const bad = isUp ? (v < x.start_price - 1e-9) : (v > x.start_price + 1e-9);
            if (bad && (!barHit || (isUp ? v < barHit.price : v > barHit.price))) barHit = { price: v, date: b.date, kind: "start" };
          }
          if (k < re) {
            const v = isUp ? b.high : b.low;
            const bad = isUp ? (v > x.end_price + 1e-9) : (v < x.end_price - 1e-9);
            if (bad && (!barHit || (isUp ? v > barHit.price : v < barHit.price))) barHit = { price: v, date: b.date, kind: "end" };
          }
        }
      }
    }
    x.bar_extreme_conflict = !!barHit;
    x.bar_conflict_price = barHit ? barHit.price : null;
    x.bar_conflict_date = barHit ? barHit.date : null;
    x.bar_conflict_kind = barHit ? barHit.kind : null;
  }
}

/* ---------------- v1.60.259 R1：笔破坏回退 ----------------
   原文 62 课：笔的两个端点必须分别是该笔区间内、同类型分型里的极值。旧实现只在「终点侧」
   用 cand 累积更极端分型，起点侧只在 cur 被替换且恰好是最后一笔终点时才延伸；一旦中途已经
   压出下一笔，后面出现的更极端分型就落进新笔内部再没人管——新笔的起点比笔内更低（或更高）。
   真实数据实测（102 份 / 12674 笔）：终点违例 0，起点违例 540（100% 在起点侧），
   例：AAPL 日线第 21 笔 up 起 2026-07-23@319.35，笔内 2026-07-31 却是 300。
   这里按「笔破坏」补回退：若笔内出现更极端的同类型分型 j，则前一笔延伸到 j、本笔起点改为 j；
   j 离本笔终点不足 3 根合并 K（本笔已不成笔）时，把前一笔与本笔合并成一笔。
   只前进不后退（j > 起点或合并），因此必然收敛；最多 6 轮兜底。 */
function repairPenStartExtremes(pens, pro, fractals, needGap, needRaw) {
  /* v1.60.384：needGap 由笔口径传入（新笔 3 / 严格旧笔 4）。旧版这里硬写 3，
     严格旧笔即使把 idxGap 提到 4，回退重划仍会造出「分型之间零独立 K」的笔（真实数据 4/983）。 */
  /* v1.60.259 R1：笔破坏回退（原文 62 课：笔端点必须取该笔区间内同类型分型的极值）
     旧实现只在终点侧用 cand 累积更极端分型；起点侧只有「cur 恰好是最后一笔终点」时才延伸，
     一旦中间已经压出下一笔，后面出现的更极端分型就落进新笔内部再没人管——新笔起点比笔内更低
     （或更高）。真实数据实测（102 份 / 12674 笔）：终点违例 0，起点违例 540，100% 在起点侧，
     例如 AAPL 日线第 21 笔 up 起 2026-07-23@319.35，笔内 2026-07-31 却是 300。
     修复按「笔破坏」补：笔内出现更极端的同类型分型 j → 前一笔延伸到 j、本笔起点改为 j；
     j 离本笔终点不足 3 根合并 K（本笔已不成笔）→ 删掉本笔，前一笔并到后一笔上。
     区间极值用稀疏表 O(1) 查询，整体 O(n log n)：80k 根的 5 分钟数据不会因这一步变卡。 */
  if (!pens || pens.length < 2 || !Array.isArray(pro) || !Array.isArray(fractals) || !fractals.length) {
    return { moved: 0, merged: 0 };
  }
  const NG = (typeof needGap === "number" && needGap > 0) ? needGap : 3;
  const NR = (typeof needRaw === "number" && needRaw > 0) ? needRaw : 0;
  const byType = { top: [], bottom: [] };
  /* v1.60.259 修：pen_fix 必须逐笔标——旧写法只要整体动过一笔就给全部笔打 break_repair，
     AAPL 24 笔被全标成「重划」（实际只动 3 处）。这里快照端点，收尾按差异逐笔落标。 */
  const _snap = new Map();
  for (const p of pens) _snap.set(p, p.start_idx + "|" + p.end_idx + "|" + p.start_price + "|" + p.end_price);
  for (const f of fractals) if (byType[f.type]) byType[f.type].push(f);
  const valOf = (f) => (f.type === "top" ? f.high : f.low);
  const buildTable = (list, top) => {
    const n = list.length;
    if (!n) return null;
    const vals = new Array(n);
    for (let i = 0; i < n; i++) vals[i] = valOf(list[i]);
    const lg = new Int32Array(n + 1);
    for (let i = 2; i <= n; i++) lg[i] = lg[i >> 1] + 1;
    const K = lg[n] + 1;
    const tb = new Int32Array(K * n);
    for (let i = 0; i < n; i++) tb[i] = i;
    for (let k = 1; k < K; k++) {
      const half = 1 << (k - 1), span = 1 << k;
      for (let i = 0; i + span <= n; i++) {
        const x = tb[(k - 1) * n + i], y = tb[(k - 1) * n + i + half];
        tb[k * n + i] = (top ? vals[x] >= vals[y] : vals[x] <= vals[y]) ? x : y;
      }
    }
    const idxArr = new Int32Array(n);
    for (let i = 0; i < n; i++) idxArr[i] = list[i].idx;
    return { list: list, vals: vals, lg: lg, n: n, K: K, tb: tb, idx: idxArr, top: top };
  };
  const tables = { top: buildTable(byType.top, true), bottom: buildTable(byType.bottom, false) };
  /* 在 (a,b) 开区间内找同类型分型的极值；返回 {f,v} 或 null */
  const rangeBest = (type, a, b) => {
    const T = tables[type];
    if (!T) return null;
    const arr = T.idx;
    let lo = 0, hi = T.n;            // 第一个 idx > a
    while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] > a) hi = m; else lo = m + 1; }
    const L = lo;
    lo = 0; hi = T.n;                 // 第一个 idx >= b
    while (lo < hi) { const m = (lo + hi) >> 1; if (arr[m] >= b) hi = m; else lo = m + 1; }
    const R = lo - 1;
    if (R < L) return null;
    const k = T.lg[R - L + 1];
    const x = T.tb[k * T.n + L], y = T.tb[k * T.n + (R - (1 << k) + 1)];
    const pick = (T.top ? T.vals[x] >= T.vals[y] : T.vals[x] <= T.vals[y]) ? x : y;
    return { f: T.list[pick], v: T.vals[pick] };
  };
  const rangeHL = (a, b) => {
    let hi = -Infinity, lo = Infinity;
    for (let i = a; i <= b; i++) {
      const x = pro[i];
      if (!x) continue;
      if (x.high > hi) hi = x.high;
      if (x.low < lo) lo = x.low;
    }
    return { hi: hi, lo: lo };
  };
  const reprice = (pen) => {
    const r = rangeHL(pen.start_idx, pen.end_idx);
    if (r.hi > -Infinity) pen.high = r.hi;
    if (r.lo < Infinity) pen.low = r.lo;
  };
  let moved = 0, merged = 0;
  /* 让 pens[i] 消失：prev 延伸到合并区间同向极值，再吸收 pens[i+1]（原文：不足 3 根不成笔） */
  const mergeAt = (i) => {
    const p = pens[i], prev = pens[i - 1], nxt = pens[i + 1];
    if (!p || !prev) return false;
    const want = prev.dir === "up" ? "top" : "bottom";
    let pe = nxt
      ? { idx: nxt.end_idx, date: nxt.end_date, price: nxt.end_price, raw: nxt.raw_end_idx }
      : { idx: p.end_idx, date: p.end_date, price: p.end_price, raw: p.raw_end_idx };
    if (nxt) {
      const be = rangeBest(want, prev.start_idx, nxt.end_idx);
      if (be && (want === "top" ? be.v > pe.price : be.v < pe.price)) {
        pe = { idx: be.f.idx, date: be.f.date, price: be.v, raw: be.f.raw_end };
      }
    }
    prev.end_idx = pe.idx; prev.end_date = pe.date; prev.end_price = pe.price; prev.raw_end_idx = pe.raw;
    reprice(prev);
    if (nxt) {
      const nn = pens[i + 2];
      if (nn) {
        nn.start_idx = pe.idx; nn.start_date = pe.date; nn.start_price = pe.price;
        nn.raw_start_idx = pe.raw;
        reprice(nn);
      }
      pens.splice(i, 2);
    } else {
      pens.splice(i, 1);
    }
    return true;
  };
  /* 首笔不成笔：删掉首笔，后一笔起点改到首笔区间内相反类型的极值 */
  const dropFirst = () => {
    const p0 = pens[0], n1 = pens[1];
    if (!p0) return false;
    if (!n1) { pens.shift(); return true; }
    const want = n1.dir === "up" ? "bottom" : "top";
    let best = { idx: p0.end_idx, date: p0.end_date, price: p0.end_price, raw: p0.raw_end_idx };
    const be = rangeBest(want, p0.start_idx - 1, p0.end_idx + 1);
    if (be && (want === "top" ? be.v > best.price + 1e-9 : be.v < best.price - 1e-9) && be.f.idx > p0.start_idx) {
      best = { idx: be.f.idx, date: be.f.date, price: be.v, raw: be.f.raw_start };
    }
    n1.start_idx = best.idx; n1.start_date = best.date; n1.start_price = best.price;
    n1.raw_start_idx = best.raw;
    reprice(n1);
    pens.shift();
    return true;
  };
  for (let outer = 0; outer < 6; outer++) {
  /* 首笔没有前一笔可延伸：起点直接改到区间内更极端的同类型分型 */
  {
    const p0 = pens[0];
    const want0 = p0.dir === "up" ? "bottom" : "top";
    const b0 = rangeBest(want0, p0.start_idx, p0.end_idx);
    const b0more = b0 && (want0 === "top" ? b0.v > p0.start_price + 1e-9 : b0.v < p0.start_price - 1e-9);
    if (b0more && p0.end_idx - b0.f.idx >= NG) {
      p0.start_idx = b0.f.idx; p0.start_date = b0.f.date; p0.start_price = b0.v;
      p0.raw_start_idx = b0.f.raw_start;
      reprice(p0); moved++;
    } else if (b0more) {
      if (dropFirst()) merged++;
    }
  }

  const _beforeMove = moved, _beforeMerge = merged;
  for (let guard = 0; guard < 40; guard++) {
    let changed = false;
    for (let i = 1; i < pens.length; i++) {
      const p = pens[i], prev = pens[i - 1];
      if (!p || !prev) continue;
      const want = p.dir === "up" ? "bottom" : "top";
      const best = rangeBest(want, p.start_idx, p.end_idx);
      if (!best) continue;
      if (want === "top" ? best.v <= p.start_price + 1e-9 : best.v >= p.start_price - 1e-9) continue;
      const j = best.f.idx;
      if (p.end_idx - j < NG) {
        /* 落点贴到 p 的终点：p 不成笔，prev 延伸到同向极值，后一笔并进 prev */
        merged++; changed = true; mergeAt(i); i -= 1;
        continue;
      }
      prev.end_idx = j; prev.end_date = best.f.date; prev.end_price = best.v;
      prev.raw_end_idx = best.f.raw_end;
      reprice(prev);
      p.start_idx = j; p.start_date = best.f.date; p.start_price = best.v;
      p.raw_start_idx = best.f.raw_start;
      reprice(p);
      moved++; changed = true;
    }
    if (!changed) break;
  }
  /* 终点侧对称修复：合并会把后一笔起点推后，其终点可能不再是区间极值 */
  for (let eg = 0; eg < 10; eg++) {
    let changedE = false;
    for (let i = 0; i < pens.length; i++) {
      const p = pens[i];
      const wantE = p.dir === "up" ? "top" : "bottom";
      const best = rangeBest(wantE, p.start_idx, p.end_idx);
      if (!best) continue;
      if (wantE === "top" ? best.v <= p.end_price + 1e-9 : best.v >= p.end_price - 1e-9) continue;
      /* 端点前移会把这一笔压到 3 根以下：按原文这笔本身不成立，交给合并/丢弃处理 */
      if (best.f.idx - p.start_idx < NG) {
        if (i > 0 ? mergeAt(i) : dropFirst()) { merged++; changedE = true; }
        continue;
      }
      p.end_idx = best.f.idx; p.end_date = best.f.date; p.end_price = best.v;
      p.raw_end_idx = best.f.raw_end;
      reprice(p);
      const nx = pens[i + 1];
      if (nx) {
        nx.start_idx = best.f.idx; nx.start_date = best.f.date; nx.start_price = best.v;
        nx.raw_start_idx = best.f.raw_start;
        reprice(nx);
      }
      moved++; changedE = true;
    }
    if (!changedE) break;
  }
  if (moved === _beforeMove && merged === _beforeMerge) break;
  }
  /* v1.60.632 A2 守卫：笔终点必须是同向分型（up→top / down→bottom）。
     R1 的 mergeAt 在吸收 nxt 时直接把 prev 的终点写成 nxt 的终点，而 nxt 与 prev 同向
     → nxt 的终点对 prev 而言正是反向分型。实测 sh600887 日线（真实数据）：
     第 26 笔 up(216→251) 终点落在 bottom 251、end_price=33.08（那根的最低价），
     1897 笔里出 1 例，违反原文 62 课「向上笔终于顶分型」。
     守卫与过短循环互相影响（守卫换终点会压短笔、mergeAt 又会污染终点），所以交替跑到不动为止。 */
  const dropTooShort = () => {
    let any = false;
    for (let gg = 0; gg < 20; gg++) {
      let badIdx = -1;
      for (let i = 1; i < pens.length; i++) {
        const p = pens[i];
        const tooShort = p.end_idx - p.start_idx < NG;
        const tooThinRaw = NR > 0 && (p.raw_end_idx - p.raw_start_idx - 1 < NR);
        if (tooShort || tooThinRaw) { badIdx = i; break; }
      }
      if (badIdx < 0) break;
      any = true;
      const okMerge = mergeAt(badIdx) || (badIdx === 0 ? dropFirst() : false);
      if (okMerge) { merged++; continue; }
      if (badIdx === 0) { pens.shift(); merged++; } else { mergeAt(badIdx); merged++; }
      if (pens.length < 2) break;
    }
    return any;
  };
  for (let a2 = 0; a2 < 4; a2++) {
    const f2 = enforcePenEndFractal(pens, fractals, pro);
    const d2 = dropTooShort();
    if (!f2 && !d2) break;
  }
  for (const pen of pens) {
    pen.start_fixed = moved > 0;
    pen.fixed = _snap.get(pen) !== (pen.start_idx + "|" + pen.end_idx + "|" + pen.start_price + "|" + pen.end_price);
    delete pen.extreme_conflict;
    delete pen.conflict_kind;
    delete pen.conflict_price;
    delete pen.conflict_date;
  }
  return { moved: moved, merged: merged };
}

/* v1.60.632 A2：笔终点必须是「同向分型」。
   原文 62 课：向上笔终于顶分型、向下笔终于底分型，价格取该分型的极值。
   R1 的 mergeAt 吸收 nxt 时把 prev 的终点直接写成 nxt 的终点，而 nxt 与 prev 同向
   → nxt 的终点对 prev 正是反向分型。真实数据 97 份 / 1897 笔里抓到 1 例：
   sh600887 日线 #26 up 笔 end_idx=251（bottom，2026-12-18，end_price=33.08 恰是那根最低价），
   而区间内真正的 top 极值是 248（2026-12-15，35.01）——一笔向上笔的终点落在底分型上，
   按原文这一笔根本不存在。这里只换终点、不动笔数；换完太短的笔由后面的过短循环按 mergeAt 收掉。 */
function enforcePenEndFractal(pens, fractals, pro) {
  if (!Array.isArray(pens) || !pens.length || !Array.isArray(fractals) || !fractals.length) return 0;
  const ft = new Map();
  for (const f of fractals) ft.set(f.idx, f);
  let fixed = 0;
  for (let i = 0; i < pens.length; i++) {
    const p = pens[i];
    const want = p.dir === "up" ? "top" : "bottom";
    const endF = ft.get(p.end_idx);
    if (endF && endF.type === want) continue;
    let best = null;
    for (const f of fractals) {
      if (f.type !== want || f.idx <= p.start_idx || f.idx >= p.end_idx) continue;
      if (!best || (want === "top" ? f.high > best.high : f.low < best.low)) best = f;
    }
    if (!best) continue;
    p.end_idx = best.idx; p.end_date = best.date;
    p.end_price = (want === "top" ? best.high : best.low);
    p.raw_end_idx = best.raw_end;
    if (Array.isArray(pro)) {
      const seg = pro.slice(Math.min(p.start_idx, p.end_idx), Math.max(p.start_idx, p.end_idx) + 1);
      if (seg.length) { p.high = Math.max.apply(null, seg.map(function (x) { return x.high; })); p.low = Math.min.apply(null, seg.map(function (x) { return x.low; })); }
    }
    const nx = pens[i + 1];
    if (nx && Array.isArray(pro)) {
      nx.start_idx = p.end_idx; nx.start_date = p.end_date; nx.start_price = p.end_price;
      nx.raw_start_idx = p.raw_end_idx;
      const s2 = pro.slice(Math.min(nx.start_idx, nx.end_idx), Math.max(nx.start_idx, nx.end_idx) + 1);
      if (s2.length) { nx.high = Math.max.apply(null, s2.map(function (x) { return x.high; })); nx.low = Math.min.apply(null, s2.map(function (x) { return x.low; })); }
    }
    fixed++;
  }
  return fixed;
}


/* v1.60.465：笔延续检查。
   v1.60.259 做过「笔破坏回退」，管的是一笔成立时端点是否取到区间极值；
   这里查的是另一半：一笔画完之后，在**下一笔的区间内**是否又出现了比我终点更极端的价。
   如果出现，说明这个端点不是真极值——按原文「笔的终点必须是该段走势的极值」，
   该笔本应延伸过去，而不是停在原地。只测、只标注（pens[i].follow_overrun），不改笔、不改判据：
   重划笔会动全部历史数字（笔数、段、中枢、背驰），必须先把「到底有多少笔踩这条」量出来再定。
   计数口径：
   - scanned：可检查的笔（有下一笔、且下一笔区间非空）；末笔没有下一笔，不计也不漏报。
   - overrun：下一笔区间内出现更极端的价（向上笔看更高，向下笔看更低）。
   - ratio：越界幅度（相对终点价的百分比），看它是"一分钱"还是"真越界"。 */
function penFollowScan465(pens, pro) {
  const out = { scanned_n: 0, overrun_n: 0, over_pct: 0, max_ratio: 0, over_pens: [],
                rule: "笔终点必须是该段极值：下一笔区间内若出现更极端的价，则原端点不是极值",
                adopted: false, switch_name: "__penFollow" };
  if (!pens || !pens.length || !pro) return out;
  for (let i = 0; i < pens.length - 1; i++) {
    const p1 = pens[i], p2 = pens[i + 1];
    if (!p1 || !p2) continue;
    const from = p1.end_idx + 1, to = p2.end_idx;
    if (!(to > from)) continue;
    out.scanned_n += 1;
    let extIdx = -1, extPrice = p1.end_price;
    for (let k = from; k <= to; k++) {
      const b = pro[k];
      if (!b) continue;
      if (p1.dir === "up" ? b.high > extPrice : b.low < extPrice) {
        extIdx = k; extPrice = p1.dir === "up" ? b.high : b.low;
      }
    }
    if (extIdx < 0) continue;
    const base = Math.abs(p1.end_price);
    const ratio = base > 0 ? Math.abs(extPrice - p1.end_price) / base : 0;
    out.overrun_n += 1;
    if (ratio > out.max_ratio) out.max_ratio = ratio;
    p1.follow_overrun = { idx: extIdx, date: pro[extIdx] && pro[extIdx].date, price: extPrice,
                          ratio: Math.round(ratio * 10000) / 10000, pen_dir: p1.dir };
    if (out.over_pens.length < 40) out.over_pens.push({ i: i, idx: extIdx, ratio: Math.round(ratio * 10000) / 10000 });
  }
  /* 与引擎已有的 annotatePenConflicts 对齐：它按**原始 K 线**口径标 bar_extreme_conflict（含端点/起点两类），
     本轮三条各自独立，数值不必相同——401 笔属于「原始 bar 的极值被包含处理吸收，合并 K 线高/低没跟过去」，
     合并口径自身自洽，所以不能拿它当重划理由。这里把端别拆开报，避免下一轮又把它当新缺口。 */
  let ownNonext = 0, barEnd = 0, barStart = 0;
  for (let i = 0; i < pens.length; i++) {
    const q = pens[i];
    if (!q) continue;
    const gap = q.dir === "up" ? (q.high - q.end_price) : (q.end_price - q.low);
    if (gap > 1e-9) ownNonext += 1;
    if (q.bar_extreme_conflict === true) {
      if (q.bar_conflict_kind === "end") barEnd += 1; else barStart += 1;
    }
  }
  out.own_nonext_n = ownNonext;
  out.bar_end_conflict_n = barEnd;
  out.bar_start_conflict_n = barStart;
  out.bar_conflict_n = barEnd + barStart;
  out.own_pct = pens.length ? Math.round(ownNonext / pens.length * 10000) / 100 : 0;
  out.bar_pct = pens.length ? Math.round((barEnd + barStart) / pens.length * 10000) / 100 : 0;
  out.note = "bar_* 是原始 K 线口径（含被包含处理吸收的极值），own_nonext 是合并区间口径；两者数值不必相同，合并口径自洽的笔不应据此重划";
  out.over_pct = out.scanned_n ? Math.round(out.overrun_n / out.scanned_n * 1000) / 10 : 0;
  out.max_ratio = Math.round(out.max_ratio * 10000) / 10000;
  return out;
}

function buildPens(pro, fractals, minGap, minIdxGap) {
  /* v1.60.381：新增严格旧笔口径（第 62 课：顶底分型之间至少 1 根独立 K）。
     旧版把「合并后中心索引差>=3」写死，minGap 再小也画不出旧笔，所谓「新笔/旧笔双口径」
     实际是同一套笔算两遍。这里把索引差也参数化：旧笔 idx>=2 + raw gap>=1，新笔 idx>=3 + raw gap>=3。 */
  const idxGap = (minIdxGap == null) ? 3 : minIdxGap;
  /* v1.60.15 笔划分（原著62课 + self_check R2 端点极值）
     两条件准入（A12）：①合并后中心索引差>=idxGap ②原始K线间隔>=minGap
     端点极值（R2）：一旦成笔，终点必须取该方向的极值分型，因此用一个「候选终点」cand
     累积被间隔拦下的反向分型（顶取更高 / 底取更低），满足间隔时用 cand 成笔。
     旧实现直接 skip 掉间隔不足的分型，导致更高顶被吞（600733 周线 2025-04-18 的 8.53
     与 2022-11-11 的 6.88），笔终点被迫落在较低的顶，R2/A2 门禁 FAIL。 */
  const pens = [];
  let cur = null, cand = null;
  /* v1.60.256 R4：笔区间内「更极端的反向点」显性化（2026-12-01）
     真实数据实测：usAAPL 日线第 22 笔为 up 笔、起点 2026-07-23 价 319.35，但同一笔区间内
     2026-07-31 的 low=300 —— 笔记录的 low 字段是区间最低 300，起点却写 319.35，同一个对象
     里两个数打架；601398/300750/AAPL 等 10 个真实样本共 12 处同类。原文 62 课的笔端点是
     分型极值，而分型确认有间隔要求，这种「确认后的分型之间又创新低」在原文里属笔待重划，
     不是可以静默吞掉的细节。这里不改笔划分（那会连锁改动线段/中枢/背驰全部基线），
     只在该笔上打 extreme_conflict / conflict_price / conflict_date，让页面与审计能看见。 */
  const conflictOf = (from, to, seg) => {
    const isUp = from.type === "bottom";
    const sp = isUp ? from.low : from.high;
    const ep = isUp ? (to.high != null ? to.high : sp) : (to.low != null ? to.low : sp);
    let worst = null, worstEnd = null;
    for (const x of seg) {
      if (isUp) {
        if (x.low < sp - 1e-9 && (worst === null || x.low < worst.low)) worst = x;
        if (x.high > ep + 1e-9 && (worstEnd === null || x.high > worstEnd.high)) worstEnd = x;
      } else {
        if (x.high > sp + 1e-9 && (worst === null || x.high > worst.high)) worst = x;
        if (x.low < ep - 1e-9 && (worstEnd === null || x.low < worstEnd.low)) worstEnd = x;
      }
    }
    if (worst) return { extreme_conflict: true, conflict_kind: "start", conflict_price: isUp ? worst.low : worst.high, conflict_date: worst.date };
    if (worstEnd) return { extreme_conflict: true, conflict_kind: "end", conflict_price: isUp ? worstEnd.high : worstEnd.low, conflict_date: worstEnd.date };
    return { extreme_conflict: false, conflict_kind: null, conflict_price: null, conflict_date: null };
  };
  const pushPen = (from, to) => {
    const seg = pro.slice(Math.min(from.idx, to.idx), Math.max(from.idx, to.idx) + 1);
    pens.push(Object.assign({
      start_idx: from.idx, end_idx: to.idx,
      raw_start_idx: from.raw_start, raw_end_idx: to.raw_end,
      dir: from.type === "bottom" ? "up" : "down",
      start_date: from.date, end_date: to.date,
      start_price: from.type === "top" ? from.high : from.low,
      end_price: to.type === "top" ? to.high : to.low,
      high: Math.max(...seg.map(x => x.high)), low: Math.min(...seg.map(x => x.low))
    }, conflictOf(from, to, seg)));
  };
  for (const f of fractals) {
    if (cur === null) { cur = f; continue; }
    if (f.type === cur.type) {
      if ((f.type === "top" && f.high >= cur.high) || (f.type === "bottom" && f.low <= cur.low)) {
        // 去弱留强：起点侧换到更极值分型；若该点正是最后一笔终点，同步延伸该笔
        if (pens.length > 0 && pens[pens.length - 1].end_idx === cur.idx) {
          const lp = pens[pens.length - 1];
          lp.end_idx = f.idx; lp.end_date = f.date; lp.raw_end_idx = f.raw_end;
          lp.end_price = f.type === "top" ? f.high : f.low;
          const seg = pro.slice(Math.min(lp.start_idx, f.idx), Math.max(lp.start_idx, f.idx) + 1);
          lp.high = Math.max(...seg.map(x => x.high));
          lp.low = Math.min(...seg.map(x => x.low));
          const _cf = conflictOf({ type: (lp.dir === "up" ? "bottom" : "top"), low: lp.start_price, high: lp.start_price }, f, seg);
          lp.extreme_conflict = _cf.extreme_conflict;
          lp.conflict_price = _cf.conflict_price;
          lp.conflict_date = _cf.conflict_date;
        }
        cur = f;
        cand = null;   // 起点已换，旧候选作废
      }
      continue;
    }
    // 反向分型：维护候选终点（顶取更高 / 底取更低），间隔不足不丢
    if (cand === null ||
        (f.type === "top" && f.high > cand.high) ||
        (f.type === "bottom" && f.low < cand.low)) cand = f;
    if (cand.idx - cur.idx < idxGap) continue;
    if (cand.raw_end - cur.raw_start - 1 < minGap) continue;
    if (cand.type === "top" && cand.high <= cur.low) continue;
    if (cand.type === "bottom" && cand.low >= cur.high) continue;
    /* v1.60.400 原文第三规范硬校验（此前只有上面的「顶高过底低」弱判，会放进 1.28% 的伪笔）：
       顶分型中最高那根K线的区间至少要有一部分高于底分型中最低那根K线的区间，
       等价于「顶K最高价 > 底K最高价」；顶完全落在底的高低范围内即不成笔。
       实测 64 份真实数据 10585 笔里有 136 笔（1.28%）顶高并不高于底高，全部落在这条漏检上。
       不满足时不直接成笔，让候选继续累积更极值的反向分型（终点必须取极值），
       因此只会把伪笔换成更晚但成立的笔，或干脆不画。 */
    if (cand.type === "top" && cand.high <= cur.high) continue;
    if (cand.type === "bottom" && cand.low >= cur.low) continue;
    pushPen(cur, cand);
    cur = cand;
    cand = null;
  }
  /* v1.60.259 R1：笔破坏回退，保证起点侧也取区间极值分型 */
  const _repair = repairPenStartExtremes(pens, pro, fractals, idxGap, minGap);
  for (let i = 0; i < pens.length; i++) {
    pens[i].confirmed = (i < pens.length - 1);
    pens[i].pen_fix = pens[i].fixed ? "break_repair" : null;
  }
  buildPens.lastRepair = _repair;
  for (let i = 0; i < pens.length; i++) delete pens[i].start_fixed;
  return pens;
}

/* ---------------- 线段（三笔重叠简版） ---------------- */

/* v355.0 特征序列包含处理（对齐 chan_core._merge_feature_elements）
   向上线段特征序列（向下笔）按【向上】合并：高取高、低取高；向下线段反之。 */
function mergeFeatureElements(elems, sdir, protect) {
  const merged = elems.map(e => ({ high: e.high, low: e.low, pen_idx: e.pen_idx }));
  /* v1.60.262：包含处理回到 v261 的普通写法。实测「冻结缺口对」会让 659 只段结构重排，
     而引擎本来就在缺口确认当刻立即定段（那一刻缺口对必然是独立元素），不需要额外冻结。 */
  const keep = protect || null;
  let changed = true;
  while (changed) {
    changed = false;
    let i = 0;
    while (i < merged.length - 1) {
      const x = merged[i], y = merged[i + 1];
      if (keep && (keep.has(x.pen_idx) || keep.has(y.pen_idx))) { i += 1; continue; }
      const incl = (x.high >= y.high && x.low <= y.low) || (y.high >= x.high && y.low <= x.low);
      if (incl) {
        if (sdir === "up") merged[i] = { high: Math.max(x.high, y.high), low: Math.max(x.low, y.low), pen_idx: y.pen_idx };
        else merged[i] = { high: Math.min(x.high, y.high), low: Math.min(x.low, y.low), pen_idx: y.pen_idx };
        merged.splice(i + 1, 1);
        changed = true;
      } else i += 1;
    }
  }
  return merged;
}

/* v1.60.262 第11课：先找出「相邻两个特征元素完全无重合」的缺口对，把两端的 pen_idx 标为受保护。
   特征序列做包含处理时，这两个元素不参与合并，缺口就不会被抹平。 */
function gapProtectedSet(elems) {
  const st = new Set();
  for (let i = 0; i + 1 < elems.length; i++) {
    const a = elems[i], b = elems[i + 1];
    if (a.high < b.low - 1e-9 || b.high < a.low - 1e-9) { st.add(a.pen_idx); st.add(b.pen_idx); }
  }
  return st;
}

/* ---------------- v357.0 线段并集判据（对齐 chan_core.build_segments_union） ----------------
   单边走势由「笔破坏」兜住、震荡走势由「特征序列分型」细化，取两者较早的段终点。
   此前 App 只有特征序列一条路径：同一份 320 根数据 Python 出 5 段、App 出 4 段，
   用户看到的段与报告不一致。这里补齐并集判据，两引擎才算同源。 */
function findFeatureFractal(merged, kind, minIdx) {
  const mi = (minIdx === undefined ? -1 : minIdx);
  for (let k = 1; k < merged.length - 1; k++) {
    const l = merged[k - 1], c = merged[k], r = merged[k + 1];
    if (c.pen_idx <= mi) continue;
    if (kind === "top") {
      if (c.high > l.high && c.high > r.high && c.low > l.low && c.low > r.low)
        return { k: k, pen_idx: c.pen_idx, gap: c.low > l.high };
    } else {
      if (c.low < l.low && c.low < r.low && c.high < l.high && c.high < r.high)
        return { k: k, pen_idx: c.pen_idx, gap: c.high < l.low };
    }
  }
  return null;
}

/* 65课笔破坏：段内同向笔被反向笔击穿，返回段末笔 */
function penDestroyEnd(pens, i) {
  const n = pens.length, d0 = pens[i].dir;
  for (let j = i + 3; j < n; j++) {
    if (pens[j].dir === d0) continue;
    if (d0 === "up") {
      for (let k = i; k < j - 1; k++)
        if (pens[k].dir === "up" && pens[j].low <= pens[k].high) return j - 1;
    } else {
      for (let k = i; k < j - 1; k++)
        if (pens[k].dir === "down" && pens[j].high >= pens[k].low) return j - 1;
    }
  }
  return n - 1;
}

/* 特征序列分型终结（含缺口反向确认），返回段末笔 */
function featureEnd(pens, i) { return featureEndInfo(pens, i).end; }

/* v1.60.19：把「是否触发第二种情况（特征序列缺口）」一起带出来，
   供 buildSegmentsUnion 区分 71 课两种情况 */
function featureEndInfo(pens, i) {
  let lastGap = false;
  const n = pens.length, sdir = pens[i].dir;
  const feat = [];
  let lastIdx = -1;
  for (let j = i + 1; j < n; j++) {
    const p = pens[j];
    if (p.dir === sdir) continue;
    feat.push({ high: p.high, low: p.low, pen_idx: j });
    if (feat.length < 3) continue;
    const merged = mergeFeatureElements(feat, sdir, null);
    if (merged.length < 3) continue;
    const fk = sdir === "up" ? "top" : "bottom";
    const hit = findFeatureFractal(merged, fk, lastIdx);
    if (!hit) continue;
    const cand = Math.min(hit.pen_idx + 1, n - 1);
    lastGap = !!hit.gap;
    if (!hit.gap) return { end: cand, gap: false };
    const rev = [];
    for (let kk = hit.pen_idx + 1; kk < n; kk++)
      if (pens[kk].dir === sdir) rev.push({ high: pens[kk].high, low: pens[kk].low, pen_idx: kk });
    if (rev.length >= 3) {
      const rmerged = mergeFeatureElements(rev, sdir === "up" ? "down" : "up", null);
      const rk = sdir === "up" ? "bottom" : "top";
      if (findFeatureFractal(rmerged, rk, -1)) return { end: cand, gap: true };
    }
    lastIdx = hit.pen_idx;
  }
  return { end: n - 1, gap: lastGap };
}

function buildSegmentsUnion(pens, opts) {
  const twoCase = !!(opts && opts.twoCase);
  const n = pens.length;
  if (n < 3) return [];
  const segs = [];
  let i = 0;
  while (i + 2 < n) {
    const d0 = pens[i].dir;
    // 三笔不重叠：本笔不足以起段（65课），不硬并入上一段
    if (Math.max(pens[i].low, pens[i + 1].low, pens[i + 2].low) >=
        Math.min(pens[i].high, pens[i + 1].high, pens[i + 2].high)) { i += 1; continue; }
    /* v1.60.19 原文 71 课两种情况：
       ① 特征序列无缺口 → 笔破坏与特征序列分型都成立才算破坏，取较早者定段终点；
       ② 特征序列有缺口 → 必须等缺口方向的反向特征序列也出分型才确认，此时段终点以特征序列为准，
          不能被笔破坏提前（旧版一律取较早，等于把第二种情况的延后规则作废）。 */
    const fInfo = featureEndInfo(pens, i);
    const dEnd = penDestroyEnd(pens, i);
    const fOk = (fInfo.end >= i + 2 && fInfo.end < n - 1);
    const dOk = (dEnd >= i + 2 && dEnd < n - 1);
    let end, termBy;
    /* 缺口延后确认只在实际确认到分型时生效（end 必须落在段内已知笔上）；
       若特征序列一路找不反向分型而返回 n-1，说明段还在走，此时不得把中间段拉到末尾，
       退回并集判据（否则会出 17 笔、15 笔的超长段）。 */
    if (twoCase && fInfo.gap && fOk) { end = fInfo.end; termBy = "feature_gap_confirmed"; }
    else {
      const ok = [dEnd, fInfo.end].filter(x => x >= i + 2);
      end = ok.length ? Math.min.apply(null, ok) : n - 1;
      /* v1.60.182 逐段披露终结路径：原文 65/67 课是「笔破坏 + 特征序列分型」两条判据，
         旧实现把两者混在一个 end 里看不出来。这里标明本段实际靠哪条终结，
         只靠笔破坏的段（feature_only / pen_only）单独计数，供审计是否读法过头。 */
      if (fOk && dOk) termBy = (dEnd <= fInfo.end) ? "both_pen_first" : "both_feature_first";
      else if (fOk) termBy = "feature_only";
      else if (dOk) termBy = "pen_only";
      else termBy = "extended";
    }
    /* v1.60.259 R1b：段终点必须与起笔同向（原文：线段由奇数笔构成，首尾笔同向）。
       extended 与特征序列兜底路径会把 end 落在反向笔上，实测全市场 4 例偶数码段。 */
    if (pens[end].dir !== d0) {
      end -= 1;
      if (termBy === "extended") termBy = "extended_samedir";
      if (end < i + 2) { i += 1; continue; }
    }
    const seg = pens.slice(i, end + 1);
    const lo = Math.max(pens[i].low, pens[i + 1].low, pens[i + 2].low);
    const hi = Math.min(pens[i].high, pens[i + 1].high, pens[i + 2].high);
    // 与上一段同向不能成段（线段必须交替）：跳过该起点
    if (segs.length && segs[segs.length - 1].dir === d0) { i += 1; continue; }
    segs.push({ start_pen: i, end_pen: end, dir: d0,
      start_date: pens[i].start_date, end_date: pens[end].end_date,
      high: Math.max.apply(null, seg.map(x => x.high)),
      low: Math.min.apply(null, seg.map(x => x.low)),
      term_by: termBy,
      overlap: [round4(lo), round4(hi)] });
    i = end + 1;
  }
  return segs;
}

/* v1.60.16 线段主口径：以「65/67 课破坏终结」为判据（并集），再做交替+连续归一化。
   原文线段三条硬性要求：①至少三笔且前三笔重叠 ②线段必须交替 ③线段连续覆盖所有笔。
   v357.0c 起主输出用的是「每 3 笔切一段」（buildSegments），实测 600733 日线出现 1 处同向段、
   1 处段间断裂（末笔+1 != 下段起笔），601398 日线同样 1 处同向——机械三分既不看破坏、
   也不保证交替连续，属偏离原文。这里改用并集判据（笔破坏 or 特征序列分型，取较早者）
   定终结，再把同向段合并、断裂处散笔并入前段，三条要求同时满足。 */
function buildSegmentsUnionNorm(pens, opts) {
  const raw = buildSegmentsUnion(pens, opts);
  const out = [];
  for (const s of raw) {
    if (!out.length) { out.push(Object.assign({}, s)); continue; }
    const last = out[out.length - 1];
    if (last.dir === s.dir) {
      // 同向不能成段：并入前段
      last.end_pen = s.end_pen; last.end_date = s.end_date;
      const mg = pens.slice(last.start_pen, last.end_pen + 1);
      last.high = Math.max.apply(null, mg.map(q => q.high));
      last.low = Math.min.apply(null, mg.map(q => q.low));
      last.norm = (last.norm || "") + "同向并入;";
      /* v1.60.385：被并出来的同向段，说明中间那段反向走势不足三笔、根本成不了段。
         65 课先要求「三笔且重叠」才成段，比 T6「破坏即终结」更基础——段继续延伸，
         但终结方式必须改口：不能还挂着 t6_break 说自己终结在破坏前一笔。 */
      if (String(last.term_by || "") === "t6_break") {
        last.term_by = "t6_extended";
        last.term_note = "反向走势不足三笔，按 65 课「三笔成段」优先，本段延伸覆盖 T6 破坏点";
        last.termination_reason = String(last.termination_reason || "") + "；反向段不足三笔，延伸覆盖 T6 破坏点（65 课三笔优先）";
      }
      continue;
    }
    if (last.end_pen + 1 !== s.start_pen && s.start_pen - 1 > last.end_pen) {
      // 段间散笔：归入前段，保证连续覆盖
      const prevEnd = last.end_pen;
      let kk2 = s.start_pen - 1;
      while (kk2 > last.start_pen + 2 && pens[kk2].dir !== last.dir) kk2 -= 1;
      last.end_pen = (pens[kk2].dir === last.dir && kk2 > prevEnd) ? kk2 : prevEnd;
      last.end_date = pens[last.end_pen].end_date;
      const mg = pens.slice(last.start_pen, last.end_pen + 1);
      last.high = Math.max.apply(null, mg.map(q => q.high));
      last.low = Math.min.apply(null, mg.map(q => q.low));
      last.norm = (last.norm || "") + "补散笔" + (s.start_pen - 1 - prevEnd) + "笔;";
    }
    out.push(Object.assign({}, s));
  }
  // 末段未完成：原文未完成的段一路延伸到最新一笔（不留在半截）
  if (out.length && out[out.length - 1].end_pen < pens.length - 1) {
    const last = out[out.length - 1];
    let kLast = last.end_pen;
    for (let t = pens.length - 1; t > last.end_pen; t--) { if (pens[t].dir === last.dir) { kLast = t; break; } }
    last.norm = (last.norm || "") + "末段延伸至最后同向笔;";
    last.end_pen = kLast;
    last.end_date = pens[last.end_pen].end_date;
    /* v1.60.385：末段本来就没终结（延续到最新同向笔），终结方式不能沿用上一个标签；
       若上个标签是 T6 破坏，这次延伸把破坏点覆盖了，单列 t6_extended，其余记 open，
       审计里不再出现「有破坏却没解释」的段。 */
    last.term_by = (String(last.term_by || "") === "t6_break") ? "t6_extended" : "open";
    last.term_note = "末段未完成，延续到最新同向笔（段仍在走）";
    last.termination_reason = "末段未完成：延伸至最新同向笔" + (String(last.term_by) === "t6_extended" ? "（延伸覆盖 T6 破坏点，65 课三笔优先）" : "");
    const mg = pens.slice(last.start_pen, last.end_pen + 1);
    last.high = Math.max.apply(null, mg.map(q => q.high));
    last.low = Math.min.apply(null, mg.map(q => q.low));
  }
  /* v1.60.19：首段之前的散笔不强行归入首段——原文（chan-course-judgments L35）明确
     「线段划分只为定位当前线段与中枢服务，不要求把历史所有笔都画完」。
     强行回补会让首段前三笔不重叠（601398 严格模式就是这样），反而违反 A4b。 */
  return out;
}
/* v1.60.182 线段主口径 = 纯特征序列终结 + 原文三条硬性要求归一化
   原文（65/67 课）：线段终结只由特征序列分型（含缺口反向确认）决定；
   再按①至少三笔 ②必须交替 ③连续覆盖所有笔做归一化（这三条是原文硬性要求，不是「并集」）。
   旧的「笔破坏 or 特征序列分型取较早者」并集口径降为对照字段，不再作主输出。 */
function buildSegmentsFeatureNorm(pens, opts) {
  const raw = buildSegmentsFeatureTerminal(pens, opts);  const out = [];
  for (const s of raw) {
    if (!out.length) { out.push(Object.assign({}, s)); continue; }
    const last = out[out.length - 1];
    if (last.dir === s.dir) {
      // 同向不能成段：并入前段
      last.end_pen = s.end_pen; last.end_date = s.end_date;
      const mg = pens.slice(last.start_pen, last.end_pen + 1);
      last.high = Math.max.apply(null, mg.map(q => q.high));
      last.low = Math.min.apply(null, mg.map(q => q.low));
      last.norm = (last.norm || "") + "同向并入;";
      /* v1.60.385：被并出来的同向段，说明中间那段反向走势不足三笔、根本成不了段。
         65 课先要求「三笔且重叠」才成段，比 T6「破坏即终结」更基础——段继续延伸，
         但终结方式必须改口：不能还挂着 t6_break 说自己终结在破坏前一笔。 */
      if (String(last.term_by || "") === "t6_break") {
        last.term_by = "t6_extended";
        last.term_note = "反向走势不足三笔，按 65 课「三笔成段」优先，本段延伸覆盖 T6 破坏点";
        last.termination_reason = String(last.termination_reason || "") + "；反向段不足三笔，延伸覆盖 T6 破坏点（65 课三笔优先）";
      }
      continue;
    }
    if (last.end_pen + 1 !== s.start_pen && s.start_pen - 1 > last.end_pen) {
      // 段间散笔：归入前段，保证连续覆盖
      const prevEnd = last.end_pen;
      let kk2 = s.start_pen - 1;
      while (kk2 > last.start_pen + 2 && pens[kk2].dir !== last.dir) kk2 -= 1;
      last.end_pen = (pens[kk2].dir === last.dir && kk2 > prevEnd) ? kk2 : prevEnd;
      last.end_date = pens[last.end_pen].end_date;
      const mg = pens.slice(last.start_pen, last.end_pen + 1);
      last.high = Math.max.apply(null, mg.map(q => q.high));
      last.low = Math.min.apply(null, mg.map(q => q.low));
      last.norm = (last.norm || "") + "补散笔" + (s.start_pen - 1 - prevEnd) + "笔;";
    }
    out.push(Object.assign({}, s));
  }
  // 末段未完成：原文未完成的段一路延伸到最新一笔（不留在半截）
  if (out.length && out[out.length - 1].end_pen < pens.length - 1) {
    const last = out[out.length - 1];
    let kLast = last.end_pen;
    for (let t = pens.length - 1; t > last.end_pen; t--) { if (pens[t].dir === last.dir) { kLast = t; break; } }
    last.norm = (last.norm || "") + "末段延伸至最后同向笔;";
    last.end_pen = kLast;
    last.end_date = pens[last.end_pen].end_date;
    /* v1.60.385：末段本来就没终结（延续到最新同向笔），终结方式不能沿用上一个标签；
       若上个标签是 T6 破坏，这次延伸把破坏点覆盖了，单列 t6_extended，其余记 open，
       审计里不再出现「有破坏却没解释」的段。 */
    last.term_by = (String(last.term_by || "") === "t6_break") ? "t6_extended" : "open";
    last.term_note = "末段未完成，延续到最新同向笔（段仍在走）";
    last.termination_reason = "末段未完成：延伸至最新同向笔" + (String(last.term_by) === "t6_extended" ? "（延伸覆盖 T6 破坏点，65 课三笔优先）" : "");
    const mg = pens.slice(last.start_pen, last.end_pen + 1);
    last.high = Math.max.apply(null, mg.map(q => q.high));
    last.low = Math.min.apply(null, mg.map(q => q.low));
  }
  /* v1.60.19：首段之前的散笔不强行归入首段——原文（chan-course-judgments L35）明确
     「线段划分只为定位当前线段与中枢服务，不要求把历史所有笔都画完」。
     强行回补会让首段前三笔不重叠（601398 严格模式就是这样），反而违反 A4b。 */
  return out;
}
/* v1.60.196：特征序列逐段审计（极端包含 / 缺口逐根核）。
   不是再看一遍分型结果，而是对每一段独立重算特征元素：
   ① 合并前有多少对包含关系、合并后还剩几对（应为 0）；
   ② 段内极值是否等于该段笔的真实最高/最低；
   ③ 终结处是“无缺口分型”还是“缺口后反向分型确认”；
   ④ 段是否满足原文三条硬性要求（≥3 笔、方向交替、连续覆盖）。
   结果挂到 structure.feature_sequence_audit，页面和断言可直接复算。 */
function auditFeatureSequence(pens, segments) {
  const out = { segments: [], n: 0, containment_before: 0, containment_after: 0,
    gap_terminals: 0, no_gap_terminals: 0, extreme_mismatch: 0, invalid_segments: 0,
    rule: "原文 65/67 课：特征序列先做包含处理，再找分型；有缺口须等反向特征序列分型确认；段至少 3 笔、交替、连续" };
  if (!pens || !pens.length || !segments || !segments.length) return out;
  const contained = function (a, b) {
    return (a.high >= b.high && a.low <= b.low) || (b.high >= a.high && b.low <= a.low);
  };
  for (let si = 0; si < segments.length; si++) {
    const s = segments[si];
    const a = Math.max(0, s.start_pen), b = Math.min(pens.length - 1, s.end_pen);
    const segPens = pens.slice(a, b + 1);
    const sdir = pens[a] ? pens[a].dir : s.dir;
    const feat = [];
    for (let j = a + 1; j <= b; j++) {
      const p = pens[j];
      if (p && p.dir !== sdir) feat.push({ high: p.high, low: p.low, pen_idx: j });
    }
    let cBefore = 0;
    for (let i = 0; i + 1 < feat.length; i++) if (contained(feat[i], feat[i + 1])) cBefore++;
    const prot = gapProtectedSet(feat);
    const merged = mergeFeatureElements(feat, sdir, prot);
    let cAfter = 0, cKept = 0;
    for (let i = 0; i + 1 < merged.length; i++) {
      if (!contained(merged[i], merged[i + 1])) continue;
      if (prot.has(merged[i].pen_idx) || prot.has(merged[i + 1].pen_idx)) { cKept++; continue; }
      cAfter++;
    }
    let hi = -Infinity, lo = Infinity;
    for (const p of segPens) { if (p.high > hi) hi = p.high; if (p.low < lo) lo = p.low; }
    const extremeBad = !(Math.abs(hi - s.high) < 1e-9 && Math.abs(lo - s.low) < 1e-9);
    const finfo = null;
    /* v1.60.196 性能：featureEndInfo 从起点扫到全表，逐段调用是 O(n²)（5 分钟 3190 笔要 7.6s）。
       终结缺口直接取线段构建时已记录的 term_by（feature_no_gap / feature_gap_rev / T6），
       只保留逐段重算的包含处理与极值核对。 */
    const termBy = String(s.term_by || "");
    const gap = /gap/.test(termBy);
    const valid = (segPens.length >= 3);
    const continuous = (si === 0) ? true : (segments[si - 1].end_pen + 1 === a);
    const alternating = (si === 0) ? true : (segments[si - 1].dir !== s.dir);
    const rec = { seq: si + 1, start_pen: a, end_pen: b, dir: sdir, pens: segPens.length,
      term_by: termBy || null, feature_elements: feat.length, merged_elements: merged.length,
      containment_before: cBefore, containment_after: cAfter, gap_terminal: gap,
      feature_end: b, extreme_ok: !extremeBad,
      continuous: continuous, alternating: alternating, valid: valid && continuous && alternating && !extremeBad && cAfter === 0 };
    out.segments.push(rec);
    out.containment_before += cBefore;
    out.containment_after += cAfter;
    out.containment_kept_for_gap = (out.containment_kept_for_gap || 0) + cKept;
    if (gap) out.gap_terminals++; else out.no_gap_terminals++;
    if (extremeBad) out.extreme_mismatch++;
    if (!rec.valid) out.invalid_segments++;
  }
  out.n = out.segments.length;
  return out;
}
/* v355.0 特征序列分型驱动的线段终结（对齐 chan_core.build_segments_feature_terminal）
## 线性段特征序列=线段内向下笔；## 向下线段反之。特征序列包含处理后找终结分型：
无缺口分型即刻终结；有缺口分型按原文第67课做反向确认；另有 T6 破坏判据兜住单边行情。
特征元素不足3或全程无分型 → 线段延伸至末笔（未终结/进行中）。 */
function buildSegmentsFeatureTerminal(pens, opts) {
  /* v1.60.182: opts.noT6=true 时关掉 T6「反向笔突破线段起点」兜底，只走特征序列 */
  const noT6 = !!(opts && opts.noT6);
  const n = pens.length;
  if (n < 3) return [];
  const segs = [];
  /* v1.60.604 T6 兜底终结必须由反向段确认（原文 65 课：线段至少三笔，且前三笔必须有重叠）。
     实测（002594 日线 2022-09~2024-02，50 笔截断）：t6_break 在 2023-01-18（笔8）处终结下行段，
     但紧随其后的 3 笔并不重叠、构不成反向段，段链于是滑过笔9、从笔10 又起一段同向段，
     归一化只能把同向两段并回——并出一座 27 笔的巨型段；段数不足 3 段时主口径又回退并集
     （19/121 份真实数据命中回退），同一段历史在前缀与全量拿到两套口径（26/4091 段被改写）。
    这里在 T6 终结前加一道反向段可行性校验：右侧数据还够、且紧跟的 3 笔不重叠时，
     这次终结不成立，段继续走。右侧数据本来就不够（反向段还没成形）时照旧允许终结。
     特征序列分型（有/无缺口）是原文第一种情况，不受此校验影响。 */
  const followOk = function (ep) {
    if (ep + 3 > n - 1) return true;
    const a = pens[ep + 1], b = pens[ep + 2], c = pens[ep + 3];
    if (!a || !b || !c) return true;
    return Math.max(a.low, b.low, c.low) < Math.min(a.high, b.high, c.high);
  };
  const followStrict = !(opts && opts.seg_no_follow_check);
  let i = 0;
  while (i < n) {
    /* v1.60.225 原文 D2 硬条件：线段至少三笔且前三笔必须有重叠。
       旧版对起点不校验重叠，601398 周线首段（三笔依次下移、区间 [5.81,5.40] 完全分离）
       照样成段，与「有重叠的连续三笔才形成线段」直接冲突。不能起段就右移一笔。 */
    if (i + 2 < n &&
        Math.max(pens[i].low, pens[i + 1].low, pens[i + 2].low) >=
        Math.min(pens[i].high, pens[i + 1].high, pens[i + 2].high)) { i += 1; continue; }
    if (i + 2 >= n) break;
    const sdir = pens[i].dir;
    const startPen = i;
    const feat = [];
    /* v1.60.225 原文：线段终结于同向笔、笔数必为奇数。
       旧版默认 endPen=n-1（最后一笔），未终结的段会停在反向笔上，产出现偶数笔、
       末笔反向的非法段（601398 周线段6 4笔、30分钟段3 6笔）。改为停在最后一只同向笔。 */
    let endPen = i;
    for (let k = n - 1; k >= i; k--) { if (pens[k].dir === sdir) { endPen = k; break; } }
    let termReason = "未终结（特征元素不足3或全程无分型，线段延伸至末笔）";
    /* v1.60.385：终结方式必须机器可读。旧版只写中文 termination_reason，段上不落 term_by，
       于是「段内已有效破坏却没在击穿处终结」的 215 段无法自证是 65 课第一种还是第二种情况。
       现在每条段都带 term_by：feature_no_gap / feature_gap_confirmed / feature_gap_unconfirmed /
       t6_break / open。 */
    let termBy = "open";
    let fractalType = null, gap = null, gapPair = null, gapEndPen = null;
    let j = i + 1;
    while (j < n) {
      const p = pens[j];
      if (p.dir !== sdir) {
        // T6 破坏：反向笔突破线段起点价位即认定线段已被破坏（L65 前提：至少三笔才启用）
        const base = pens[startPen];
        const broken = !noT6 && (j - startPen >= 3) && (sdir === "down" ? p.high >= base.high : p.low <= base.low);
        if (broken && !(followStrict && !followOk(j - 1))) {
          endPen = j - 1;
          termReason = "反向笔突破线段起点（T6 线段分解定理，L65）";
          fractalType = "broken_by_reverse";
          termBy = "t6_break";
          break;
        }
        feat.push({ high: p.high, low: p.low, pen_idx: j });
        if (feat.length >= 3) {
          const merged = mergeFeatureElements(feat, sdir, null);
          if (merged.length >= 3) {
            let hit = null;
            for (let k = 1; k < merged.length - 1; k++) {
              const l = merged[k - 1], c = merged[k], r = merged[k + 1];
              if (sdir === "up") {
                const isTop = c.high > l.high && c.high > r.high && c.low > l.low && c.low > r.low;
                if (isTop) { gap = c.low > l.high; hit = { type: "top", idx: c.pen_idx, c: c, l: l }; break; }
              } else {
                const isBot = c.low < l.low && c.low < r.low && c.high < l.high && c.high < r.high;
                if (isBot) { gap = c.high < l.low; hit = { type: "bottom", idx: c.pen_idx, c: c, l: l }; break; }
              }
            }
            if (hit) {
              fractalType = hit.type;
              /* 缺口对两侧的「特征元素边界」原样留档：事后审计据此核对，不必重新合并去猜 */
              gapPair = (hit.l && hit.l.pen_idx !== undefined)
                ? [[hit.l.pen_idx, round4(hit.l.high), round4(hit.l.low)], [hit.idx, round4(hit.c.high), round4(hit.c.low)]]
                : null;
              const cPenIdx = hit.idx;
              if (!gap) {
                // 无缺口：终结于该分型最高/最低点。特征元素是【反向笔】，其最高点即前一笔（同向笔）终点
                endPen = Math.max(startPen, cPenIdx - 1);
                termReason = "无缺口分型直接终结";
                termBy = "feature_no_gap";
                j = n;
                break;
              }
              // 有缺口：按第67课反向确认——从 H 之后同向笔序列找反向分型，出现即终结于 H
              const H = sdir === "up" ? hit.c.high : hit.c.low;
              const rev = [];
              let confirmed = false;
              for (let k2 = cPenIdx + 1; k2 < n; k2++) {
                const q = pens[k2];
                if (q.dir === sdir) {
                  rev.push({ high: q.high, low: q.low, pen_idx: k2 });
                  if (rev.length >= 3) {
                    const mg2 = mergeFeatureElements(rev, sdir === "up" ? "down" : "up", null);
                    for (let k = 1; k < mg2.length - 1; k++) {
                      const a = mg2[k - 1], b2 = mg2[k], c2 = mg2[k + 1];
                      const hit2 = (sdir === "up")
                        ? (b2.low < a.low && b2.low < c2.low && b2.high < a.high && b2.high < c2.high)
                        : (b2.high > a.high && b2.high > c2.high && b2.low > a.low && b2.low > c2.low);
                      if (hit2) { confirmed = true; break; }
                    }
                  }
                  if (confirmed) break;
                }
              }
              if (confirmed) {
                endPen = Math.max(startPen, cPenIdx - 1);
                gapEndPen = endPen;   /* v1.60.262 第11课：缺口确认点 H 就是段终点，归一化不得再往后推 */
                termReason = "有缺口分型→反向确认成立（L67），线段终结于 H=" + round4(H);
                termBy = "feature_gap_confirmed";
                break;
              }
              termReason = "有缺口分型待反向确认（按67课：从 H=" + round4(H) + " 开始的序列特征序列未出现反向分型，线段继续延伸）";
              termBy = "feature_gap_unconfirmed";
            }
          }
        }
      }
      j += 1;
    }
    endPen = Math.min(endPen, n - 1);
    // 不足三笔不成线段（L65），并入上一段，避免尾部残余单笔成段
    if (endPen - startPen < 2) {
      if (segs.length) {
        const last = segs[segs.length - 1];
        /* v1.60.225：并入也不能把上一段拉到反向笔上，否则上一段变偶数笔、末笔反向。
           只并到「上一段方向上、不少于三笔」的最后一笔；找不到就保持上一段原样。 */
        let k = endPen, moved = false;
        while (k >= last.start_pen + 2) {
          if (pens[k].dir === last.dir) { moved = (k !== last.end_pen); last.end_pen = k; break; }
          k -= 1;
        }
        if (moved) {
          const mp = pens.slice(last.start_pen, last.end_pen + 1);
          last.high = Math.max.apply(null, mp.map(q => q.high));
          last.low = Math.min.apply(null, mp.map(q => q.low));
          last.end_date = pens[last.end_pen].end_date;
          last.termination_reason += "；尾部散笔并入本段";
        }
      }
      /* v1.60.385：短段并掉后必须从「上一段的终点之后」重新起段。
         旧版从 endPen+1 起，若上一段被延伸到更靠后的同向笔，下一段就会从同向笔起，
         于是 buildSegmentsFeatureNorm 只能用「同向并入」把两段合并——实测 7 段因此
        把 T6 已经判定破坏的那一笔又吞回段内（段终点跑到破坏点之后）。 */
      i = Math.max(endPen + 1, (segs.length ? segs[segs.length - 1].end_pen + 1 : endPen + 1));
      continue;
    }
    const segPens = pens.slice(startPen, endPen + 1);
    segs.push({
      start_pen: startPen, end_pen: endPen, dir: sdir,
      start_date: pens[startPen].start_date, end_date: pens[endPen].end_date,
      high: Math.max.apply(null, segPens.map(q => q.high)),
      low: Math.min.apply(null, segPens.map(q => q.low)),
      feature_count: feat.length, fractal_type: fractalType, gap: gap, gap_pair: gapPair,
      gap_end_pen: gapEndPen, term_by: termBy,
      termination_reason: termReason
    });
    i = endPen + 1;
  }
  return segs;
}

function buildSegments(pens) {
  const segments = [];
  let i = 0, n = pens.length;
  while (i + 2 < n) {
    const p0 = pens[i], p1 = pens[i + 1], p2 = pens[i + 2];
    if (!(p0.dir !== p1.dir && p1.dir !== p2.dir && p0.dir === p2.dir)) { i += 1; continue; }
    const lo = Math.max(p0.low, p1.low, p2.low), hi = Math.min(p0.high, p1.high, p2.high);
    if (lo < hi) {
      segments.push({
        start_pen: i, end_pen: i + 2, dir: p0.dir,
        start_date: p0.start_date, end_date: p2.end_date,
        high: Math.max(p0.high, p1.high, p2.high), low: Math.min(p0.low, p1.low, p2.low),
        overlap: [round4(lo), round4(hi)]
      });
      i += 3;
    } else i += 1;
  }
  return segments;
}

/* ---------------- 中枢 ---------------- */
/* v1.59.7 级别档位更正：本引擎的中枢是「笔中枢」，不是「段中枢」，级别整体低一级。
   原文第 63 课：「有了线段，就可以定义1分钟的中枢，然后就是1分钟的走势类型」——
   构成中枢的单位是【线段】（=次级别走势类型），不是笔。笔比线段小一级。
   所以：
     3~8 笔（由 3 笔构成的中枢）= 笔中枢 = 本图级别的【次级别】→ -1
     9~26 笔（3 个笔中枢）= 一个段中枢 = 本图级别 → 0
     27~80 笔（3 个段中枢）= +1
     81 笔以上 = +2
   之前把 9 笔记成 +1，等于把笔当成了线段，整体多算一级。 */
function levelOffsetOf(count, baseSeg) {
  const base = baseSeg || 9;
  let off = -1, need = base;
  while (count >= need) { off += 1; need *= 3; }
  return off;
}

/* 段口径：线段才是「次级别走势类型」的近似，所以 3 线段构成的中枢就是本级别中枢（0）。
   3~8 段 → 0；9~26 段 → +1；27~80 段 → +2。 */
function levelOffsetOfSeg(span) {
  if (!span || span < 3) return -1;
  let off = 0, need = 3;
  while (span >= need) { off += 1; need *= 3; }
  return off - 1;
}

/* v1.59.6 第二个口径：按「线段」数级别。
   主口径把「笔」当作次级别走势类型（9 笔 = +1 级），这是近似——笔比线段小一级，容易升得快。
   保守口径改用线段：3 段线段重叠 = 本级中枢，9 段 = +1 级，27 段 = +2 级。
   两个口径并列给出，哪个更低就以低的说，别拿高估的级别去做跨级别判断。 */
function annotateLevelBySeg(pivots, segments, baseSeg) {
  const base = baseSeg || 9;
  for (const z of pivots) {
    let span = 0;
    for (const s of segments) {
      if (s.end_pen >= z.pen_start && s.start_pen <= z.pen_end) span += 1;
    }
    z.seg_span = span;
    // 线段口径只作保守参考：线段算法若是短段，会把它算得比笔口径还高，
    // 那就说明线段计数不可信，直接取笔口径（min），保证「线段不高于笔」这个不变量。
    z.level_offset_seg = Math.min(levelOffsetOfSeg(span), levelOffsetOf(z.count, base));
  }
  return pivots;
}

/* v1.59.8 段中枢：原文第 63 课「有了线段，就可以定义1分钟的中枢」——构成中枢的单位是
   线段(=次级别走势类型)。这里直接把【线段】当单元，3 段重叠成中枢，后续段仍与 [ZD,ZG]
   有交集就并入（延伸，中心定理一）。级别用段数算：3~8 段 = 本级(0)、9~26 = +1、27+ = +2。
   与笔中枢并列输出，只做「另一套口径」，不替换主输出，四档引擎锚点不受影响。 */
/* v1.60.68 延伸判据自解释（两把尺子各有依据，不是遗漏）：
   段中枢按「段内 ≥3 根收盘落在 [ZD,ZG]」判延伸——一段横跨几十根 K 线，影线擦边
   （600733 段18 最高 6.31 对 ZD 6.30，差 0.01、89 根收盘全在下方）若算延伸，中枢永
   不终结、背驰恒空（v1.60.18 实证）。
   笔中枢按「单笔区间与 [ZD,ZG] 相交」判延伸——贴原文第 1542–1543 行中心定理一
   「任意一个次级别走势与中枢区间有重叠」，笔本身已是次级别走势的最小单位。
   实测（v1.60.68 exp4）：给笔中枢也加 3 根收盘确认，600733 日线笔中枢 11→15 座、
   601398 2→5 座、HK 日线 3→4 座，在没有原文依据的地方整体改写中枢结构，故不统一。 */
const PIVOT_EXTEND_RULE = "段/笔中枢同一把尺子：构成单位内 ≥3 根收盘落在 [ZD,ZG] 才算延伸（剔除影线插针）；旧「影线相交即延伸」仅作对照，不作结论基准（原文第 1542–1543 行 · 中心定理一）";
function buildPivotsSeg(segments, extendUnits, pens, closes, cfg) {
  const ext = extendUnits || 9;
  /* v1.60.388（按原文定义修复，用户裁决）：回到「延伸满 9 段即升级为更大级别中枢」。
     原文（第 33 课 L2963-2967）："中枢的延伸不能超过 5 段，也就是一旦出现 6 段的延伸，
     加上形成中枢本身那三段，就构成更大级别的中枢"；参考 chan-core-concepts L153、
     chan-precision-standard L155-156 同口径："延伸最多 9 段，超过 9 段必须升级"。
     含义是：满 9 段时**本级别这座中枢已经升级**，本级别不再继续吞段；第 10 段起属于升级后
     高级别中枢的构成单元，本级别视角应另起新中枢。
     v1.60.63 曾按「升级≠终结」推翻 v1.60.20 的 break，导致 80 份真实数据里 238 座段中枢
     有 234 座跨度过大、工行日线一座中枢吞 9 年（151 笔 / 内嵌 17 座笔中枢），
     中间所有小盘整都无法独立成中枢，买卖点定位整体前移（v1.60.386/387 实测：双口径仅 17.2% 一致）。
     v1.60.388 恢复 break，并把「升级」与「终结」两件事同时写清：upgraded=true + ext_cap=true。
     仍可关闭：cfg.pivot_seg_ext_cap=false 即回退 v1.60.63 无限延伸（审计对照用）。 */
  const capOn = !(cfg && cfg.pivot_seg_ext_cap === false);
  const reenterMin = (cfg && Number(cfg.reenter_closes)) ? Number(cfg.reenter_closes) : 3;
  const pivots = [];
  const n = (segments || []).length;
  let i = 0;
  while (i + 2 < n) {
    const s0 = segments[i], s1 = segments[i + 1], s2 = segments[i + 2];
    /* v1.60.38 中枢定界复核（原文第 20 课两处表述的取舍）：
       ① L1531-1532 一般公式：区间 = [max(a2,b2,c2), min(a1,b1,c1)]，三段共同参与；
       ② L1534 化简式：[max(a2,c2), min(a1,c1)]，但前提是「a1=b1 且 b2=c2（回升）或 a2=b2 且 b1=c1（回调）」，
          即 B 段必须首尾贴合 A/C；③ L1540 的 ZG=min(g1,g2)、ZD=max(d1,d2)，g/d 是「Z 走势段」（与中枢同向的段）。
       实盘三段很少严格满足 ② 的前提，此时 ②/③ 会把区间放大，进而让更早的一组笔也"构成"中枢（实测 600733 日线
       按 ③ 会碎成 22 个中枢）。故保留 ① 三段定界为工程口径，与历史结论一致；段中枢同口径。
   v1.60.62 复核（probe_seven.js，5 样本逐笔重算两种定界）：
     笔中枢数 600733日 11/11、600733周 9/9、601398日 2/2、HK日 3/3、HK30m 2/2（三段 / 同向段）；
     即「三段一般式」与「同向段（首尾两段）」在本引擎样本上给出同一组中枢，口径之争不产生实际分歧。
     结论：定界仍用 ①（原文 L1532 无前提的一般式）。今后不要改成只取首尾两段——化简式的前提是
     「a1=b1 且 b2=c2（回升）／a2=b2 且 b1=c1（回调）」，前提不成立时化简式会放大区间。 */
    const lo = Math.max(s0.low, s1.low, s2.low), hi = Math.min(s0.high, s1.high, s2.high);
    if (lo >= hi) { i += 1; continue; }
    const z = {
      kind: "seg", seg_start: i, seg_end: i + 2,
      pen_start: s0.start_pen, pen_end: s2.end_pen,
      start_date: s0.start_date, end_date: s2.end_date,
      ZD: round4(lo), ZG: round4(hi),
      GG: round4(Math.max(s0.high, s1.high, s2.high)),
      DD: round4(Math.min(s0.low, s1.low, s2.low)),
      count: 3, upgraded: false
    };
    let j = i + 3;
    while (j < n) {
      const sj = segments[j];
      /* v1.60.18：原文定理三——中枢终结当且仅当次级别走势离开后「回抽不重新回到中枢内」。
         判定"重回"要用收盘价：段内至少 3 根收盘落在 [ZD, ZG] 才算回来。
         旧版只要段的最高/最低与中枢区间相交就延伸，600733 日线段18 最高 6.31 比 ZD 6.30 高 0.01、
         89 根收盘全在中枢下方，仍被算成"中枢延伸到最新段"，导致中枢永不终结、永远没有离开段。 */
      let reenter = (sj.high >= z.ZD && sj.low <= z.ZG);
      if (closes && pens && pens[sj.start_pen] && pens[sj.end_pen]) {
        const a = Math.max(0, pens[sj.start_pen].raw_start_idx);
        const b = Math.min(closes.length - 1, pens[sj.end_pen].raw_end_idx);
        let cnt = 0;
        for (let x = a; x <= b; x++) if (closes[x] >= z.ZD && closes[x] <= z.ZG) cnt += 1;
        reenter = cnt >= reenterMin;
      }
      if (reenter) {
        z.GG = round4(Math.max(z.GG, sj.high)); z.DD = round4(Math.min(z.DD, sj.low));
        z.count += 1; z.seg_end = j; z.pen_end = sj.end_pen; z.end_date = sj.end_date;
        j += 1;
        /* v1.60.20：原文「中枢延伸最多 9 段（chan-core-concepts L153、chan-precision-standard L155-156
           「超过 9 段必须升级」）」——延伸满 9 段即止，第 10 段不再是"回到中枢"，
           它要么是离开段，要么是新中枢的起点。旧版只打 upgraded 标记却继续无限吞段，
           600733 日线第三中枢吞到 10 段、end_date 一直延到最新，导致永远没有离开段、背驰恒空。 */
        /* v1.60.63 段中枢延伸不再在 9 段止步：原文第 33 课 L2963-2967 的原话是
           「中枢的延伸不能超过 5 段，也就是一旦出现 6 段的延伸，加上形成中枢本身那三段，
           就构成更大级别的中枢」——9 段（3 形成 + 6 延伸）的后果是**升级为更大级别中枢**，
           不是「本级别中枢到此终结」。配合中心定理一（L1542-1543）：延伸等价于任意 [dn,gn]
           与 [ZD,ZG] 有重叠，只有 dn>ZG 或 gn<ZD 才产生新中枢/趋势。
           所以正确处理 = 标 upgraded + level_offset，并继续记录延伸；旧版 break 会把第 10 段
           强行当离开段（横盘中凭空长出「离开」，进而长出假的离开段/三买三卖）。
           笔中枢（buildPivots）同一位置只标 upgraded 不 break——段中枢 break 是同一语义两套算术。
           实测 600733 日线第三中枢 count 9→10（吞回段 17），区间不变。 */
        if (z.count >= ext) { z.upgraded = true; if (capOn) { z.ext_cap = true; break; } }
      } else break;
    }
    z.level_offset = levelOffsetOfSeg(z.count);
    /* v1.60.433：段口径补齐与笔口径同一套「确认制」标注（v1.60.431 只做了笔中枢）。
       seg 中枢同样经 pen_start..pen_end 覆盖到具体笔，最后一笔还在走就不能当趋势证据。
       只标注不改列表，段中枢表/三买/回测行为不变。 */
    z.confirmed = true; z.confirm_n = 0; z.tail_live = false;
    /* v1.60.447：段中枢的构成单位是线段，确认数却按笔数报，单位混着用——补 confirm_seg_n
       （走完的线段数）与 unc_pen / tail_only（未确认笔的位置与是否只在末笔），只加字段不改判据。 */
    z.confirm_seg_n = 0; z.unc_pen = null; z.tail_only = false;
    for (let k2 = z.pen_start; k2 <= z.pen_end; k2++) {
      const pk2 = pens && pens[k2];
      if (pk2 && pk2.confirmed !== false) z.confirm_n += 1;
      else { z.confirmed = false; z.tail_live = true; if (z.unc_pen === null) z.unc_pen = k2; }
    }
    for (let s2 = (z.seg_start === undefined ? 0 : z.seg_start); s2 <= (z.seg_end === undefined ? -1 : z.seg_end); s2++) {
      const sg2 = segments && segments[s2], ep2 = sg2 && pens && pens[sg2.end_pen];
      if (ep2 && ep2.confirmed !== false) z.confirm_seg_n += 1;
    }
    z.tail_only = !!(z.confirmed === false && pens && z.pen_end === pens.length - 1 && z.unc_pen === z.pen_end);
    /* v1.60.466：段口径确认制。上面的 confirmed 是拿**笔**是否走完算的，但段中枢的构成单位是线段，
       而一段的「终点」要等下一段出来才封口——末段永远还在走。这里补一个更严的判据：
       所有构成线段都已封口（不是最后一段，且各段终点笔不是最后一笔），才算这段中枢「已定形」。
       只加字段，不改 confirmed、不改任何列表与判据。 */
    z.seg_confirmed = true;
    if (z.seg_start === undefined || z.seg_end === undefined || !segments || !pens) {
      z.seg_confirmed = false;
    } else {
      if (z.seg_end >= segments.length - 1) z.seg_confirmed = false;
      for (let s3 = z.seg_start; s3 <= z.seg_end && z.seg_confirmed; s3++) {
        const sg3 = segments[s3];
        if (!sg3 || sg3.end_pen >= pens.length - 1) z.seg_confirmed = false;
      }
    }
    /* v1.59.9：延伸够 9 段（3 个段中枢）就给次级别递归透视，单元是线段 */
    if (z.count >= ext) z.nested = nestedSegs(segments, z, 3);
    pivots.push(z);
    /* v1.60.237：段口径与笔口径同一条原文（第 20 课）——离开上一中枢的那一段是两枢之间的
       连接段，不能同时当下一中枢的第一根构成段。旧版 i=j 使 80 份真实数据 314 座段中枢里
       有 216 座把离开段复用为下一枢首段，中枢之间等于没有连接段。 */
    i = j + 1;
  }
  return pivots;
}

/* v1.60.435 原文「中枢升级」：连续三个同级别中枢区间有重叠，就合成一座更大级别的中枢
   （第 33 课：中枢的延伸不超过 5 段，出现 6 段延伸加构成中枢那三段，就构成更大级别的中枢）。
   本函数把「本级别中枢」再按同一口径往上合并一层，得到 pivots_upper（level_offset=+1）。
   只做投影，不改本级别中枢列表；本级别判不出趋势时（笔内背驰），用它做「升一级复核」。 */
function buildPivotsUpper(pivots, levelOffset) {
  const out = [];
  if (!pivots || pivots.length < 3) return out;
  const lvo = (levelOffset === undefined || levelOffset === null) ? 1 : Number(levelOffset);
  const num = function (v) { const n = Number(v); return isFinite(n) ? n : NaN; };
  /* v1.60.436：+1 级用「中枢区间」[ZD,ZG] 判重叠；+2 级起改用「波动区间」[DD,GG]。
     原因是一层合并已把所有重叠链吃干，相邻 +1 级中枢的 [ZD,ZG] 必然互不重叠，
     再拿 [ZD,ZG] 判重恒为 0（有证明，见报告）。原文的更大级别中枢取的是次级别
     「走势」的重叠，走势的范围是全幅波动（GG/DD），所以 +2 级按全幅波动判重叠。 */
  const span = function (z) {
    const zd = num(z.ZD), zg = num(z.ZG);
    const dd = num(z.DD), gg = num(z.GG);
    /* 本级别中枢的波动区间：没有 DD/GG 时退回 [ZD,ZG] */
    const dlo = isFinite(dd) ? dd : zd, dhi = isFinite(gg) ? gg : zg;
    return { zd: zd, zg: zg, dd: dlo, gg: dhi, lo: lvo >= 2 ? dlo : zd, hi: lvo >= 2 ? dhi : zg };
  };
  /* v1.60.438：合成来源必须同级别。原文「连续三个同级别中枢重叠才构成更大级别中枢」，
     而本级别中枢表里 dormant 着 level_offset=-1（次级别）/0（本级别）/1..（已被延伸升级）的中枢，
     旧版不加门禁就把 level 混进三元组——实测 123 份真实数据里 icbc_15m_deep 那座 +1 级中枢
     的来源是 0/1/0（拿一座已升级中枢当本级别用），与「拿放大镜比尺子」是同一个错，只是错在升级层。
     这里只让「来源级别 = 目标级别 - 1」的三座参与合成，级别不符就整体右移一位重找，不静默混级。 */
  const wantSrcLv = lvo - 1;
  const lvOf = function (z) { const v = z && z.level_offset; return (v === undefined || v === null) ? 0 : Number(v); };
  const atLv = function (z) { return lvOf(z) === wantSrcLv; };
  let i = 0;
  while (i + 2 < pivots.length) {
    if (!atLv(pivots[i]) || !atLv(pivots[i + 1]) || !atLv(pivots[i + 2])) { i++; continue; }
    const s0 = span(pivots[i]), s1 = span(pivots[i + 1]), s2 = span(pivots[i + 2]);
    if (!isFinite(s0.lo) || !isFinite(s0.hi) || !isFinite(s1.lo) || !isFinite(s1.hi) || !isFinite(s2.lo) || !isFinite(s2.hi)) { i++; continue; }
    /* 三座的共同交集：低点取最大、高点取最小，交集为空就不构成更大级别中枢 */
    let ZD = Math.max(s0.lo, s1.lo, s2.lo);
    let ZG = Math.min(s0.hi, s1.hi, s2.hi);
    if (!(ZD < ZG)) { i++; continue; }
    let lo = Math.min(s0.dd, s1.dd, s2.dd), hi = Math.max(s0.gg, s1.gg, s2.gg);
    let j = i + 2;
    while (j + 1 < pivots.length) {
      if (!atLv(pivots[j + 1])) break;
      const ns = span(pivots[j + 1]);
      if (!isFinite(ns.lo) || !isFinite(ns.hi)) break;
      const mZD = Math.max(ZD, ns.lo), mZG = Math.min(ZG, ns.hi);
      if (!(mZD < mZG)) break;
      /* 重叠继续放大中枢：交集只会更窄，波动区间同步放宽 */
      ZD = mZD; ZG = mZG; lo = Math.min(lo, ns.dd); hi = Math.max(hi, ns.gg); j++;
    }
    out.push({
      kind: lvo >= 2 ? "upper2" : "upper", level_offset: lvo, ZD: ZD, ZG: ZG,
      /* GG/DD：这一层中枢的波动区间（+2 级合成时用它判重叠） */
      GG: hi, DD: lo,
      src_from: i, src_to: j, src_n: j - i + 1,
      /* v1.60.438：来源级别留痕，便于「卡面/验收」独立复算有没有混级 */
      src_levels: pivots.slice(i, j + 1).map(function (z) { const v = z.level_offset; return (v === undefined || v === null) ? 0 : Number(v); }),
      pen_start: (pivots[i].pen_start === undefined ? null : pivots[i].pen_start),
      pen_end: (pivots[j].pen_end === undefined ? null : pivots[j].pen_end),
      start_date: pivots[i].start_date || null, end_date: pivots[j].end_date || null,
      confirmed: !(pivots[i].confirmed === false || pivots[j].confirmed === false),
      tail_live: !!(pivots[j].tail_live === true || pivots[j].confirmed === false),
      /* v1.60.447：合成枢的「仍在延伸」是否只因末笔（取末座来源枢的标记） */
      tail_only: !!(pivots[j].tail_only === true),
      src_tail_only: !!(pivots[i].tail_only === true || pivots[j].tail_only === true),
      count: pivots[j].count === undefined ? null : pivots[j].count,
    });
    i = j + 1;
  }
  return out;
}

/* v1.60.201 原文口径补充①：严格中枢审计。
   原文第 17/20 课要求本级别中枢由「连续三个次级别走势类型重叠」构成。主口径此前用线段
   （或笔）作次级别走势类型的近似，必须明确标注。本函数在有次级别分析时，按次级别
   lowerTrendSegments 切出的「已完成/形成中的走势段」当单位，重算一套严格中枢，
   与主口径线段中枢并列对照；不改主结论，只把差距量化出来。 */
function buildStrictPivotAudit(lower, pens, approxPivots, closes) {
  const empty = { available: false, unit_basis: "lower_trend_type", reason: null,
    units_n: 0, pivots_n: 0, matched_n: 0, approx_n: (approxPivots || []).length,
    strict_only_n: 0, approx_only_n: 0, pivots: [], fallback_pivots_n: 0,
    scope_start: null, expand_steps: 0, note: "" };
  if (!lower || !lower.pens || !lower.pens.length) {
    return Object.assign({}, empty, { reason: "no_lower", note: "未接次级别分析，无法按原文「次级别走势类型」重算严格中枢" });
  }
  if (!pens || pens.length < 3) {
    return Object.assign({}, empty, { reason: "not_enough_pens", note: "本级别笔不足 3 笔，无法构成中枢" });
  }
  const to = pens[pens.length - 1].end_date;
  const idxAt = function (d) {
    const k = dtKey(d || "");
    for (let i = 0; i < pens.length; i++) if (cmpDateTime(dtKey(pens[i].end_date), k) >= 0) return i;
    return pens.length - 1;
  };
  const mapUnits = function (lt) {
    const units = [];
    if (!lt || !lt.segments) return units;
    for (const sg of lt.segments) {
      if (sg.high === null || sg.low === null || !isFinite(sg.high) || !isFinite(sg.low)) continue;
      const a = idxAt(sg.start_date), b = idxAt(sg.end_date);
      if (b < a) continue;
      units.push({ start_pen: a, end_pen: b, start_date: sg.start_date, end_date: sg.end_date,
        high: sg.high, low: sg.low, dir: sg.dir, trend_type: sg.trend_type });
    }
    return units;
  };
  /* v1.60.317：窗口自适应。旧版只取「最近 3 座近似中枢」的起点，日线窗口内 30 分钟往往
     只切出 1 段走势类型，严格中枢必然判不出来。这里按 3/6/9/全部 逐级扩窗，直到切出 ≥3 段。 */
  const starts = [];
  const addStart = function (k) {
    const a = approxPivots || [];
    const idx = Math.max(0, a.length - k);
    const st = a.length ? (a[idx].start_date || pens[0].start_date) : pens[0].start_date;
    if (st && starts.indexOf(st) < 0) starts.push(st);
  };
  [3, 6, 9].forEach(addStart);
  if ((approxPivots || []).length > 9) addStart(approxPivots.length);
  /* 中枢起点常因 start_date 缺失而全落到首笔，附加按笔索引的比例锚点，保证扩窗真的发生 */
  [0.9, 0.75, 0.5, 0.25, 0].forEach(function (f) {
    const i = Math.max(0, Math.min(pens.length - 1, Math.floor(pens.length * f)));
    const st = pens[i] && pens[i].start_date;
    if (st && starts.indexOf(st) < 0) starts.push(st);
  });
  let units = [], scopeStart = starts[0], lt = null, steps = 0;
  for (let i = 0; i < starts.length; i++) {
    steps = i + 1;
    scopeStart = starts[i];
    lt = lowerTrendSegments(lower, scopeStart, to, true);
    units = mapUnits(lt);
    if (units.length >= 3) break;
  }
  let unitBasis = "lower_trend_type", unitNote = "";
  if (units.length < 3) {
    /* 第二档：次级别线段。走势段由中枢合并而来，30 分钟常只剩 1 段；线段更细，
       仍属「次级别」的近似单位，明确标注，不冒充严格走势类型。 */
    const segU = [];
    for (const sg of (lower.segments || [])) {
      if (sg.high === null || sg.low === null || !isFinite(sg.high) || !isFinite(sg.low)) continue;
      const a = idxAt(sg.start_date), b = idxAt(sg.end_date);
      if (b < a) continue;
      segU.push({ start_pen: a, end_pen: b, start_date: sg.start_date, end_date: sg.end_date,
        high: sg.high, low: sg.low, dir: sg.dir, trend_type: "线段" });
    }
    if (segU.length >= 3) {
      units = segU;
      unitBasis = "lower_segments";
      unitNote = "次级别走势段只切出 " + (lt ? lt.total_n : 0) + " 段（扩窗 " + steps + " 次），改用次级别线段作单位（更细一档，仍非严格走势类型）";
    }
  }
  if (units.length < 3) {
    /* 第三档：次级别笔中枢（近似），必须明确 unit_basis，不得冒充「严格」被切为主口径 */
    const lp = (lower.pens || []);
    const fp = (lp.length >= 3) ? buildPivots(lp, 9, null) : [];
    if (fp && fp.length) {
      const fpv = fp.slice(-6).map(function (z) {
        return { ZD: z.ZD, ZG: z.ZG, GG: z.GG, DD: z.DD, count: z.count,
          start_date: z.start_date === undefined ? null : z.start_date,
          end_date: z.end_date === undefined ? null : z.end_date };
      });
      return Object.assign({}, empty, {
        available: false, unit_basis: "lower_pen_pivot", reason: "units_short_pen_pivot",
        units_n: units.length, pivots_n: fpv.length, fallback_pivots_n: fpv.length, pivots: fpv,
        scope_start: scopeStart, expand_steps: steps,
        note: "次级别走势段只切出 " + units.length + " 段（扩窗 " + steps + " 次仍不足 3 段），改以次级别笔中枢近似 " + fpv.length + " 座；标为近似，未计入严格结论"
      });
    }
    return Object.assign({}, empty, { reason: "lower_trend_short", units_n: units.length,
      scope_start: scopeStart, expand_steps: steps,
      note: "次级别切出的走势类型不足 3 段（扩窗 " + steps + " 次仍不足），严格中枢无法构成；这是数据长度/级别匹配问题，不是本级别结构无效" });
  }
  const strict = buildPivotsSeg(units, 9, pens, closes, { reenter_closes: 3 });
  const out = strict.map(function (z) {
    return { ZD: z.ZD, ZG: z.ZG, GG: z.GG, DD: z.DD, count: z.count,
      start_date: z.start_date, end_date: z.end_date, units: z.count };
  });
  const keyOf = function (z) { return String(z.ZD) + "|" + String(z.ZG); };
  const aKeys = {};
  (approxPivots || []).forEach(function (z) { aKeys[keyOf(z)] = true; });
  const sKeys = {};
  out.forEach(function (z) { sKeys[keyOf(z)] = true; });
  const matched = out.filter(function (z) { return aKeys[keyOf(z)]; }).length;
  const strictOnly = out.filter(function (z) { return !aKeys[keyOf(z)]; }).length;
  const approxOnly = (approxPivots || []).filter(function (z) { return !sKeys[keyOf(z)]; }).length;
  return Object.assign({}, empty, {
    available: out.length > 0, units_n: units.length, pivots_n: out.length,
    matched_n: matched, strict_only_n: strictOnly, approx_only_n: approxOnly,
    pivots: out, scope_start: scopeStart, expand_steps: steps, unit_basis: unitBasis,
    note: out.length
      ? (unitNote ? unitNote + "；" : "") + "严格中枢重算：" + out.length + " 座（扩窗 " + steps + " 次，起点 " + scopeStart + "）；与线段近似中枢按 ZD/ZG 精确配对，重合 " + matched + " 座、严格独有 " + strictOnly + " 座、近似独有 " + approxOnly + " 座"
      : "次级别走势段映射后无法形成重叠三单位，严格中枢为 0 座"
  });
}

/* v1.60.317 结构证据等级：把「主口径中枢 + 严格审计 + 背驰回退」压成一个可显示的等级，
   只做表述与仓位提示，不改任何买卖点判定。 */
function structEvidenceOf(o) {
  o = o || {};
  const mode = o.pivotMode, fb = o.pivotFallback, n = o.pivotsN || 0, sa = o.strictAudit || {};
  let g, label, limit;
  if (mode === "seg" && !fb && n >= 2 && sa.available && sa.unit_basis === "lower_trend_type") {
    g = "A"; label = "段中枢≥2 座 · 严格中枢可算"; limit = "可按结构仓位上限执行";
  } else if (mode === "seg" && !fb && n >= 2) {
    g = "B"; label = "段中枢≥2 座 · 严格中枢不可算"; limit = "按结构仓位上限执行，严格性未验证";
  } else if (mode === "seg" && n >= 1) {
    g = "C"; label = "段中枢仅 1 座 · 趋势判断信息不足"; limit = "只作观察或半仓以内，不按满档执行";
  } else {
    g = "D"; label = "笔中枢兜底 · 次级别口径"; limit = "只作次级别参考，不得当本级别满仓理由";
  }
  const basis = "主口径=" + (mode === "seg" ? "段中枢" : "笔中枢") + (fb ? "(回退)" : "") +
    "，中枢 " + n + " 座；严格审计=" + (sa.available ? (sa.unit_basis === "lower_trend_type" ? "可用" : "仅近似") : "不可用") +
    (o.divFallback ? "；背驰配对已回退笔中枢" : "");
  return { grade: g, label: label, position_limit: limit, basis: basis };
}

function buildPivots(pens, extendSegments, o) {
  const pivots = [];
  /* v1.60.281 笔中枢延伸的「收盘确认」选项（默认关，不改变既有结论）：
     原文第 20 课的中心定理只说「回试不重回中枢即离开」，本引擎笔级一直按
     「单笔 high/low 擦到 [ZD,ZG] 即延伸」。强趋势里回调笔的影线天然会擦到中枢，
     实测合成强趋势（顶底持续抬高 20 拐点）笔中枢延伸 10 笔、强下跌延伸 12 笔，
     把趋势前半段整个吞成一座「盘整」中枢，而它又是 fallback 与背驰比较的基准之一。
     段中枢（buildPivotsSeg）早已改成「≥3 根收盘落区间才延伸」，这里给笔中枢同一把尺子：
     o.closeConfirm=true 时，只有当该笔区间内落在 [ZD,ZG] 的收盘根数 ≥ o.minCloses 才延伸，
     否则该笔视为离开笔、中枢在此终结。默认 o 为空 → 行为与旧版逐字节一致。 */
  const _opt = o || {};
  const _cc = _opt.closeConfirm ? (_opt.closes || null) : null;
  const _minC = (typeof _opt.minCloses === "number" && _opt.minCloses >= 0) ? _opt.minCloses : 1;
  let i = 0, n = pens.length;
  while (i + 2 < n) {
    const p0 = pens[i], p1 = pens[i + 1], p2 = pens[i + 2];
    // v1.60.38 中枢定界复核：仍按原文第 20 课 L1531-1532 的一般公式用**三笔**共同定界
    //   ZD = max(p0.low, p1.low, p2.low)，ZG = min(p0.high, p1.high, p2.high)。
    // 本版曾一度改成「前两笔定界 + 第三笔只判重叠」（依据 L1534 的化简式），并据此判定
    // v357.0c 的回退是"错误前提"。复核后否定该改动：L1534 的化简式有明确前提
    // 「a1=b1 且 b2=c2（回升）／a2=b2 且 b1=c1（回调）」，即 B 段必须首尾贴合 A/C；
    // 实盘不满足该前提时化简式会把区间放大（600733 日线按同向段口径碎成 22 个中枢，
    // 601398 从 2 个变 8 个），等于把本来够不着的一组笔也算成中枢。故回退为三段定界，
    // 与 v1.60.37 及全部历史结论一致；Python 侧同步改为三笔（v357.2）。
    const lo = Math.max(p0.low, p1.low, p2.low), hi = Math.min(p0.high, p1.high, p2.high);
    if (lo >= hi) { i += 1; continue; }
    /* v1.60.238：笔中枢补 start_date / end_date。
       旧版笔中枢只有 pen_start/pen_end（下标），任何按日期取窗口的消费者
       （次级别 minTrendOf、中枢区间记录 pivot_profiles）都读不到日期：
       真实数据里 30 分钟级别 8 个月窗口明明有 8 座笔中枢，却被算成「0 个中枢」，
       直接把三买/三卖的次级别「走势类型离开/回试」判成 pending。 */
    const z = {
      pen_start: i, pen_end: i + 2, ZD: lo, ZG: hi,
      GG: Math.max(p0.high, p1.high, p2.high), DD: Math.min(p0.low, p1.low, p2.low),
      count: 3, upgraded: false,
      start_date: p0.start_date, end_date: p2.end_date
    };
    let j = i + 3;
    const _closeCntOf = function (p) {
      if (!_cc || !p || p.raw_start_idx === undefined || p.raw_end_idx === undefined) return null;
      const a = Math.max(0, p.raw_start_idx), b = Math.min(_cc.length - 1, p.raw_end_idx);
      let cnt = 0;
      for (let x = a; x <= b; x++) {
        const c = _cc[x];
        if (c !== null && c !== undefined && c >= z.ZD && c <= z.ZG) cnt += 1;
      }
      return cnt;
    };
    while (j < n) {
      const pj = pens[j];
      if (pj.high >= z.ZD && pj.low <= z.ZG) {
        if (_cc) {
          const _cnt = _closeCntOf(pj);
          if (_cnt !== null && _cnt < _minC) {
            z.extend_stop = { pen: j, reason: "close_below_min", closes_in_zone: _cnt, min_closes: _minC };
            break;
          }
        }
        z.GG = Math.max(z.GG, pj.high); z.DD = Math.min(z.DD, pj.low);
        z.count += 1; z.pen_end = j; z.end_date = pj.end_date;
        if (z.count >= extendSegments) z.upgraded = true;
        j += 1;
      } else break;
    }
    z.extend_rule = _cc ? "close_confirm" : "wick";
    /* v1.60.431（吸收开源引擎 chanlun-engine 的「中枢确认制」口径）：
       原文 a+A+b+B+c 里的中枢必须是走完的结构，最后一笔还在走（pens[i].confirmed === false）时，
       这座中枢仍在延伸，不能当作趋势的第二座中枢。这里只「标注」不改列表：
       confirmed = 构成+延伸区间内每一笔都已确认；confirm_n 记确认笔数，tail_live 标记是否吃到进行中的笔。
       这样老消费者（中枢表、三买、回测）行为逐字节不变，新判据按这个字段自行开门。 */
    z.confirmed = true; z.confirm_n = 0; z.tail_live = false;
    /* v1.60.447：与段口径同形，补 unc_pen / tail_only（未确认笔位置、是否只在末笔）。 */
    z.unc_pen = null; z.tail_only = false;
    for (let k = z.pen_start; k <= z.pen_end; k++) {
      const pk = pens[k];
      if (pk && pk.confirmed !== false) z.confirm_n += 1;
      else { z.confirmed = false; z.tail_live = true; if (z.unc_pen === null) z.unc_pen = k; }
    }
    z.tail_only = !!(z.confirmed === false && pens && z.pen_end === pens.length - 1 && z.unc_pen === z.pen_end);
    pivots.push(z);
    /* v1.60.236：离开笔 j 是两枢之间的连接段，不能当下一中枢的构成笔（原文第 20 课） */
    i = j + 1;
  }
  // v1.59.5 与原文递归对齐：级别档位按 3 倍递进（9 / 27 / 81 段 = +1 / +2 / +3 级），
  // 不再用 floor(count/9) 的线性除法。18 段只算 +1 级。
  for (const z of pivots) {
    z.level_offset = levelOffsetOf(z.count, extendSegments);
    // v1.59.2：延伸够长的中枢额外给一份「次级别递归透视」，只做透视不改口径
    z.nested = (z.count >= extendSegments) ? nestedPivots(pens, z, 3) : null;
  }
  return pivots;
}

/* ---------------- v1.60.128 止损执行两口径（参考文档第 8 节最后一条） ----------------
   讲义原话：「止损执行要区分『碰到就走』与『有效跌破再看 3 根收盘』，二者不可混用」。
   此前 App 只有止损价，没有执行口径——同一个止损价，用哪条规则成交的时间与价格可以差很多根、
   差百分之几，等于 R 与 RR 都算不准。本实现两口径并报，并明确自己用哪一条（touch）。
   不合并、不择优：讲义禁的就是混用。 */
/* v1.60.130：持有期看的是「第 N 根收盘」，路径看的是「先到哪个价」——两者可以不一致。
   实测（十数据集 42 例）：20 根收盘正收益 66.7%，但同一批里有 30 例（71%）在 20 根内先被止损扫掉。
   结论：只看收盘会把「中间已经被打出去」的交易算成赢。这里把路径单独输出。 */
function pathOutcome(klines, startIdx, stop, target, long, maxBars, mode) {
  if (!klines || !klines.length || startIdx === null || startIdx === undefined) return null;
  if (stop === null || stop === undefined || target === null || target === undefined) return null;
  if (startIdx >= klines.length - 1) return null;
  const win = maxBars || 20;
  /* v1.60.131：执行口径必须跟着路径一起走。touch=首根触及止损价即按该价出局；
     close3=连续 3 根收盘都在止损之外才算破位、按第 3 根收盘价出局（参考文档第 8 节：两口径不可混用）。
     目标一律按「触碰即到」（目标兑现不需要等收盘）。 */
  const execMode = (mode === "close3") ? "close3" : "touch";
  let stopIdx = null, targetIdx = null, stopFill = null, run = 0;
  for (let i = startIdx + 1; i <= startIdx + win && i < klines.length; i++) {
    const k = klines[i];
    if (stopIdx === null) {
      if (execMode === "touch") {
        if (long ? k.low <= stop : k.high >= stop) { stopIdx = i; stopFill = stop; }
      } else {
        const beyond = long ? (k.close < stop) : (k.close > stop);
        run = beyond ? (run + 1) : 0;
        if (run >= 3) { stopIdx = i; stopFill = k.close; }
      }
    }
    if (targetIdx === null && (long ? k.high >= target : k.low <= target)) targetIdx = i;
    /* 不 break：两个价各自记「第一次碰到」，谁在前由索引比较决定（成本 O(窗口)，窗口=20） */
  }
  const barsSeen = Math.max(0, Math.min(win, klines.length - 1 - startIdx));
  const complete = barsSeen >= win;
  let first = "none";
  if (stopIdx !== null && targetIdx !== null) first = stopIdx < targetIdx ? "stop_first" : "target_first";
  else if (targetIdx !== null) first = "target_only";
  else if (stopIdx !== null) first = "stop_only";
  /* 数据不够 20 根时，「没碰到」不等于「20 根内不会碰到」——必须与「完整窗口内确实都没碰」分开 */
  if (!complete && first === "none") first = "unknown_partial";
  return { window: win, bars_seen: barsSeen, complete: complete,
    mode: execMode, stop_fill: stopFill === null ? null : round4(stopFill),
    stop: round4(stop), target: round4(target), dir: long ? "long" : "short",
    first: first, bars_to_stop: stopIdx === null ? null : stopIdx - startIdx,
    bars_to_target: targetIdx === null ? null : targetIdx - startIdx,
    stop_date: stopIdx === null ? null : klines[stopIdx].date,
    target_date: targetIdx === null ? null : klines[targetIdx].date,
    note: "路径按「先碰哪个价」判，窗口 " + win + " 根；收盘口径（持有期）与路径口径可能相反——中间先破止损、第 N 根又收上去，收盘会算成赢" };
}


/* v1.60.129：讲义第 8 节要求「用 5 日 / 20 日衡量收益」，此前 odds 的 note 自己承认「不做 5 日/20 日折算」。
   本轮把它做出来：按建仓根之后的第 5 / 第 20 根收盘算收益率，并折算成 R 的倍数。
   只用「根数」不按自然日：日线上 1 根≈1 日，30 分钟/周线上只能算近似——这一点必须自白，不能冒充「5 个交易日」。 */
function buyHorizon(klines, startIdx, price, long, risk, barsShort, barsLong) {
  const b5 = (typeof barsShort === "number" && barsShort > 0) ? barsShort : 5;
  const b20 = (typeof barsLong === "number" && barsLong > 0) ? barsLong : 20;
  if (!klines || !klines.length || startIdx === null || startIdx === undefined || !price) return null;
  const dir = long ? 1 : -1;
  function one(bars) {
    const i = startIdx + bars;
    if (i >= klines.length || !klines[i]) return { bars: bars, available: false, note: "数据不足以看到建仓后第 " + bars + " 根" };
    const close = klines[i].close;
    const ret = round4(dir * (close - price) / price * 100);
    return { bars: bars, available: true, date: klines[i].date, close: round4(close), ret_pct: ret,
      r_multiple: (risk && risk > 0) ? round4(dir * (close - price) / risk) : null };
  }
  const h5 = one(b5), h20 = one(b20);
  return { start_date: klines[startIdx] ? klines[startIdx].date : null,
    basis: (b5 === 5 && b20 === 20) ? "根数（不按自然日折算）" : ("按交易日折算根数：5 日→" + b5 + " 根 / 20 日→" + b20 + " 根"),
    h5: h5, h20: h20,
    note: "讲义要求用 5 日 / 20 日衡量；本实现按建仓根之后的第 5 / 20 根收盘计算，日线上≈5/20 个交易日，分钟与周线上只是同一把尺子的近似" };
}


function stopExecOutcome(klines, startIdx, stop, long) {
  if (!klines || !klines.length || startIdx === null || startIdx === undefined || stop === null || stop === undefined) return null;
  let touch = null, close3 = null;
  for (let i = startIdx + 1; i < klines.length; i++) {
    if (long ? klines[i].low <= stop : klines[i].high >= stop) {
      touch = { idx: i, date: klines[i].date, price: round4(stop) };
      break;
    }
  }
  let run = 0;
  for (let i = startIdx + 1; i < klines.length; i++) {
    const bad = long ? (klines[i].close < stop) : (klines[i].close > stop);
    run = bad ? run + 1 : 0;
    if (run >= 3) {
      close3 = { idx: i, date: klines[i].date, price: round4(klines[i].close), run_start_idx: i - 2 };
      break;
    }
  }
  const differ = !!(touch && close3 && touch.idx !== close3.idx);
  const gapBars = differ ? (close3.idx - touch.idx) : 0;
  const gapPct = differ ? round4((close3.price - touch.price) / touch.price * 100 * (long ? 1 : -1)) : 0;
  return {
    applicable: true, mode_declared: "touch", dir: long ? "long" : "short", stop: round4(stop),
    touch: touch, close3: close3, differ: differ, gap_bars: gapBars, gap_price_pct: gapPct,
    note: "讲义要求「碰到就走」与「3 根收盘有效跌破」不可混用。本 App 出面结论一律按碰到就走（止损价即成交价）；" +
          "close3 一栏只做对照，告诉你同一止损价按另一条规则会在几根之后、什么价格成交——两者差得越多，赔率越不可信"
  };
}

/* ---------------- v1.60.127 分型质量打分（参考文档第 7 节打分表） ----------------
   讲义基准 30 分，>50 分才考虑操作；加减项：背离阶段 +20、主导力量多次衰竭每多一次 +10、
   最有杀伤力分型 +15、次有杀伤力 +10、像中继分型 -10、一段走势的第一个分型 -15。
   此前只在 chan_course_marks.py 里做「按需开启」的旁支，主链路完全没有这个数，页面也不印。
   本轮把可算的项搬进主链路，算不出的项**逐条登记**（沿用 v1.60.121「不可评估要自列」的口径），不默认通过。
   形状项用包含处理后的合并 K（pro）——分型本身就是在合并 K 上定义的，两者必须同源。 */
/* ================= v1.60.316 精度复核 + 背驰强度 + 中枢三档 + 中阴依托 + 跨级别告警 =================
   全部来自参考文档《缠论高精度分析标准》：
   - §八 人工复核清单 10 项 → precisionChecklistOf（只读复核，不改判定；空列表项记 ok=null，不冒充通过）
   - §六 背驰三指标（面积比<0.8 / 黄白线背离 / 量比<0.7）→ divStrengthOf（文档的 30/60/85% 反转率本引擎无样本，不采用）
   - §五 中枢段数三档（≤6 延伸中 / ≤9 扩展警告 / >9 升级完成）→ pivotDocTier（仅对照披露，与原文「9 段升级、扩展需三买」并列）
   - 实战 §3.3 中阴双重分析 → struct.mid_yin_anchor（只给依托中枢与前段类型）
   - §九 陷阱 3 买卖点跨级别误用 → 候选 level_caution（只提示，不改 actionability）
   本节不改变任何买卖点成立条件、排序与 actionability。 */
/* ================= v1.60.316 酒田 K 线形态识别（参考文档 43 式，辅助披露） =================
   只做「最近 3 根 K 线是否命中酒田形态」的识别与位置标注，信号方向照文档原意；
   不进入缠论买卖点判定、不改 actionability、不改仓位。位置=近 20 根趋势 × 最后中枢上下沿。 */
const CALIBER_SAKATA = "参考文档《酒田K线战法选编》43 式（本间宗久），属外来技法、非缠论原文；本节只做形态识别与披露，信号方向照文档，不参与买卖点判定，也不改 actionability/仓位";
function sakataOf(klines, pivots) {
  const K = klines || [];
  if (K.length < 10) return { ok: false, note: "K线不足 10 根，形态不判", patterns: [], caliber: CALIBER_SAKATA };
  const body = function (k) { return Math.abs(k.close - k.open); };
  const range = function (k) { return Math.max(0.0001, k.high - k.low); };
  const isUp = function (k) { return k.close > k.open; };
  const isDn = function (k) { return k.close < k.open; };
  const upShadow = function (k) { return k.high - Math.max(k.open, k.close); };
  const dnShadow = function (k) { return Math.min(k.open, k.close) - k.low; };
  let sum = 0, cnt = 0;
  for (let i = Math.max(0, K.length - 21); i < K.length - 1; i++) { sum += body(K[i]); cnt++; }
  const avgBody = cnt ? (sum / cnt) : 0;
  const big = function (k) { return body(k) >= Math.max(avgBody * 1.5, range(k) * 0.55); };
  const pv = (pivots && pivots.length) ? pivots[pivots.length - 1] : null;
  const posOf = function (i) {
    const c = K[i].close;
    let trend = "中性";
    if (i >= 20) { const p = K[i - 20].close; trend = c > p * 1.03 ? "上升" : (c < p * 0.97 ? "下降" : "中性"); }
    let zone = "—";
    if (pv) zone = c > pv.ZG ? "中枢上方" : (c < pv.ZD ? "中枢下方" : "中枢内");
    return { trend: trend, zone: zone, text: trend + "·" + zone };
  };
  const out = [];
  const push = function (i, name, dir, note) {
    const pd = posOf(i);
    out.push({ code: "sakata", name: name, dir: dir, bar: i, date: String(K[i].date || ""),
      pos: pd.text, trend: pd.trend, zone: pd.zone, note: note, caliber: CALIBER_SAKATA });
  };
  const from = Math.max(2, K.length - 3);
  for (let i = from; i < K.length; i++) {
    const k = K[i], p = K[i - 1], p2 = K[i - 2];
    const pd = posOf(i);
    /* 单根 */
    if (big(k) && isUp(k) && (k.close - k.low) >= range(k) * 0.6) push(i, "大阳线", "买", "大实体阳线收在高位，文档：涨势信号");
    else if (big(k) && isDn(k) && (k.high - k.close) >= range(k) * 0.6) push(i, "大阴线", "卖", "大实体阴线收在低位，文档：跌势信号");
    if (body(k) <= range(k) * 0.12 && range(k) >= avgBody * 0.6) push(i, "十字星", "观望", "开收同价、上下影，文档：多空分歧、转换");
    if (dnShadow(k) >= Math.max(body(k) * 2, range(k) * 0.45) && upShadow(k) <= Math.max(body(k), range(k) * 0.15) && pd.trend === "上升") push(i, "吊首线", "卖", "上升中长下影高悬，文档：买势受挫、骗线形态");
    if (dnShadow(k) >= Math.max(body(k) * 2, range(k) * 0.45) && (k.close - k.low) >= range(k) * 0.6 && pd.trend === "下降") push(i, "下阻线", "买", "下跌后长下影收上半区，文档：止跌信号，跌满一月更可靠");
    /* 三兵/三阴 */
    if (isUp(p2) && isUp(p) && isUp(k) && k.close > p.close && p.close > p2.close && pd.zone !== "中枢上方" && pd.trend !== "上升")
      push(i, "红三兵", "买", "低位三连阳逐根抬高，文档：底部出现涨势最凌厉");
    if (isDn(p2) && isDn(p) && isDn(k) && k.close < p.close && p.close < p2.close && (pd.zone === "中枢上方" || pd.trend === "上升"))
      push(i, "黑三兵", "卖", "高位三连阴逐根走低，文档：崩落前兆");
    /* 怀抱/覆盖/切入 */
    if (isDn(p) && isUp(k) && k.open <= p.close && k.close >= p.open && body(k) > body(p)) push(i, "阳包阴（怀抱线）", "买", "大阳环抱前日阴线，文档：低价圈出现可买");
    if (isUp(p) && isDn(k) && k.open >= p.close && k.close <= p.open && body(k) > body(p)) push(i, "阴包阳（怀抱线）", "卖", "大阴环抱前日阳线，文档：高价圈尽快抛出");
    if (big(p) && isUp(p) && k.open > p.close && isDn(k) && k.close < (p.open + p.close) / 2) push(i, "覆盖线", "卖", "大阳后高开收低、阴线伸入过半，文档：可转抛售");
    if (isDn(p) && isUp(k) && k.open <= p.low && k.close > p.close) push(i, "切入线", "买", "阳线开在前日最低点之下并收高，文档：随后常有大行情");
    /* 跳空 */
    if (k.low > p.high) push(i, "向上跳空", "买", "向上跳空离开前一根区间，文档：破档上跳空（需盘整背景）");
    if (k.high < p.low) push(i, "向下跳空", "卖", "向下跳空离开前一根区间，文档：破档下跳空");
  }
  const seen = {};
  const uniq = [];
  out.forEach(function (x) { const key = x.date + x.name; if (!seen[key]) { seen[key] = 1; uniq.push(x); } });
  uniq.sort(function (a, b) { return b.bar - a.bar; });
  const last = K[K.length - 1];
  return { ok: true, at: String(last.date || ""), n_bars: K.length, avg_body: avgBody,
    pos: posOf(K.length - 1), patterns: uniq.slice(0, 6), n: uniq.length,
    buy_n: uniq.filter(function (x) { return x.dir === "买"; }).length,
    sell_n: uniq.filter(function (x) { return x.dir === "卖"; }).length,
    caliber: CALIBER_SAKATA,
    note: uniq.length ? "近 3 根命中 " + uniq.length + " 个酒田形态（买 " + uniq.filter(function (x) { return x.dir === "买"; }).length + " / 卖 " + uniq.filter(function (x) { return x.dir === "卖"; }).length + "）；文档口径，仅辅助" : "近 3 根未见 43 式可判定形态" };
}
const CALIBER_PRECISION = "参考文档《缠论高精度分析标准》§八 人工复核清单 10 项；本节只做复核读数，不改结构判定；checked=0 的项记 ok 空值（不适用），不计入通过率";
function precisionChecklistOf(o) {
  const items = [];
  const add = function (id, name, checked, bad, detail) {
    items.push({ id: id, name: name, checked: checked, bad: bad,
      ok: checked === 0 ? null : (bad === 0), detail: detail });
  };
  const pro = o.pro || [], fr = o.fractals || [], pens = o.pens || [], segs = o.segments || [], pvs = o.pivots || [];
  /* 1 包含处理递归完成 */
  let contain = 0, pairs = 0;
  for (let i = 1; i < pro.length; i++) {
    const A = pro[i - 1], B = pro[i];
    pairs++;
    if ((B.high >= A.high && B.low <= A.low) || (B.high <= A.high && B.low >= A.low)) contain++;
  }
  add("c1", "包含处理递归完成", pairs, contain, contain ? "相邻仍含包含关系 " + contain + " 处" : "逐对检查 " + pairs + " 对，无残留");
  /* 2 分型三条件 */
  let fbad = 0;
  fr.forEach(function (f) {
    const L = pro[f.idx - 1], M = pro[f.idx], R = pro[f.idx + 1];
    if (!L || !M || !R) { fbad++; return; }
    if (f.type === "top") { if (!(M.high > L.high && M.high > R.high && M.low > L.low && M.low > R.low)) fbad++; }
    else { if (!(M.low < L.low && M.low < R.low && M.high < L.high && M.high < R.high)) fbad++; }
  });
  add("c2", "分型三条件（高低点同时成立）", fr.length, fbad, fbad ? fbad + " 个分型条件不成立" : "逐个复核 " + fr.length + " 个分型全成立");
  /* 3 笔端点间隔 */
  let pbad = 0;
  pens.forEach(function (p) { if (!(p.end_idx - p.start_idx >= 1)) pbad++; });
  add("c3", "笔端点间隔（合并K索引差 ≥1）", pens.length, pbad, pbad ? pbad + " 笔间隔不足" : pens.length + " 笔间隔全部达标");
  /* 4 线段前三笔重叠 */
  let sbad = 0, sc = 0;
  segs.forEach(function (sg) {
    const a = pens[sg.start_pen], b = pens[sg.start_pen + 1], c = pens[sg.start_pen + 2];
    if (!a || !b || !c) { sbad++; return; }
    sc++;
    const up = Math.min(a.high, b.high, c.high), dn = Math.max(a.low, b.low, c.low);
    if (!(up > dn)) sbad++;
  });
  add("c4", "线段前三笔重叠（上沿>下沿）", sc, sbad, sbad ? sbad + " 段前三笔无重叠" : sc + " 段前三笔均有重叠");
  /* 5 中枢区间：ZD<ZG 且 DD≤ZD、GG≥ZG */
  let vbad = 0;
  pvs.forEach(function (z) {
    if (!(z.ZG > z.ZD)) vbad++;
    else if ((z.DD !== undefined && z.DD > z.ZD) || (z.GG !== undefined && z.GG < z.ZG)) vbad++;
  });
  add("c5", "中枢区间 ZD<ZG 且 DD≤ZD≤ZG≤GG", pvs.length, vbad, vbad ? vbad + " 座中枢区间自相矛盾" : pvs.length + " 座中枢区间全部自洽");
  /* 6 背驰比较对象（b 段在前、c 段是离开段）
     v1.60.378：段中枢只有 1 座时段口径配不出对，实际判决退回笔口径；
     清单必须检查「真正参与判决的那批对」，否则真实数据永远显示 0 对、把回退藏掉。 */
  const dcSeg = o.divCands || [], dcPen = o.divPenCands || [];
  const dc = dcSeg.length ? dcSeg : dcPen;
  const dcBasis = dcSeg.length ? "" : (dcPen.length ? "（段口径无对，按笔口径回退检查）" : "");
  let dbad = 0;
  dc.forEach(function (c) { if (!(c.b_pen < c.c_pen) || c.leaving === false) dbad++; });
  add("c6", "背驰比较对象（b<c 且 c 为离开段）", dc.length, dbad, (dbad ? dbad + " 对比较对象不成立" : dc.length + " 对比较对象成立") + dcBasis);
  /* 7 背驰量化（面积比可算）
     v1.60.378：b 段面积为 0（MACD 柱全在零轴另一侧）时引擎已标 incomparable；
     这类对本来就不该进「可算」分母，旧版把它算成「缺面积比」，真实数据 20 只里多数被误判。 */
  const dcCmp = dc.filter(function (c) { return !c.incomparable; });
  let qbad = 0;
  dcCmp.forEach(function (c) { if (!(typeof c.area_ratio === "number" && isFinite(c.area_ratio) && c.area_ratio > 0)) qbad++; });
  const skipN = dc.length - dcCmp.length;
  add("c7", "背驰量化（面积比可算）", dcCmp.length, qbad,
    (qbad ? qbad + " 对缺面积比" : dcCmp.length + " 对面积比齐备")
    + (skipN ? "；另 " + skipN + " 对标记不可比（b 段面积为 0 等），未计入" : "") + dcBasis);
  /* 8 买卖点条件字段 */
  const cs = o.cands || [];
  let cbad = 0;
  cs.forEach(function (c) {
    /* v1.60.378：观察态本来就没有触发价，不能按「已触发买点」的锚点要求判它字段不全；
       观察只要求有说明，避免把「还没走出来」误报成引擎缺陷。 */
    const isWatch = /观察/.test(String(c.type || ""));
    const hasAnchor = (typeof c.anchor_zg === "number")
      || (typeof c.anchor_zd === "number");
    if (!c.type || !c.dir) cbad++;
    else if (isWatch) { if (!c.note && !hasAnchor) cbad++; }
    else if (c.price === null || c.price === undefined) { if (!c.note) cbad++; }
    else if (!hasAnchor) cbad++;
  });
  add("c8", "买卖点条件字段齐备（类型/方向/锚点或观察说明）", cs.length, cbad, cbad ? cbad + " 条候选字段不全" : cs.length + " 条候选字段齐备");
  /* 9 止损位明确（活买点：跌破锚定中枢另一端）
     v1.60.643 镜像：此前只查多头活买点，空头活卖点的止损（升破锚定中枢上沿 ZG）无人过问——
     等于「卖点可以没有失效线就上卡」。补成双向：多查 anchor_zd、空查 anchor_zg。 */
  const liveB = cs.filter(function (c) { return c.price !== null && c.dir === "多" && !c.stale_kind && !c.stale_from_current && !c.pen_unconfirmed; });
  const liveS = cs.filter(function (c) { return c.price !== null && c.dir === "空" && !c.stale_kind && !c.stale_from_current && !c.pen_unconfirmed; });
  let stopBad = 0, stopBadB = 0, stopBadS = 0;
  liveB.forEach(function (c) { if (typeof c.anchor_zd !== "number") { stopBad++; stopBadB++; } });
  liveS.forEach(function (c) { if (typeof c.anchor_zg !== "number") { stopBad++; stopBadS++; } });
  add("c9", "止损位明确（活买点看锚定中枢下沿 / 活卖点看上沿）", liveB.length + liveS.length, stopBad,
    stopBad ? (stopBadB ? stopBadB + " 条活买点缺止损锚" : "") + (stopBadB && stopBadS ? "；" : "")
      + (stopBadS ? stopBadS + " 条活卖点缺撤销线" : "")
      : liveB.length + liveS.length + " 条活信号锚点齐备（买 " + liveB.length + " / 卖 " + liveS.length + "）");
  /* 10 目标位合理（买：目标在中枢上沿、高于现价）
     v1.60.378：三买触发时价格已经在中枢上沿之上，再用「ZG > 触发价」判目标必然误报；
     目标位检查只对一买/二买这类「从中枢下方起来」的买点成立，三买单列不参与本项。 */
  const targetB = liveB.filter(function (c) { return !/三买/.test(String(c.type || "")); });
  /* v1.60.643 镜像：空头一侧目标位=锚定中枢下沿 ZD，须低于触发价（卖点是往下做），三卖同样不参与。 */
  const targetS = liveS.filter(function (c) { return !/三卖/.test(String(c.type || "")); });
  let tgtBad = 0, tgtBadS = 0;
  targetB.forEach(function (c) {
    if (typeof c.anchor_zg !== "number" || typeof c.price !== "number" || !(c.anchor_zg > c.price)) tgtBad++;
  });
  targetS.forEach(function (c) {
    if (typeof c.anchor_zd !== "number" || typeof c.price !== "number" || !(c.price > c.anchor_zd)) { tgtBad++; tgtBadS++; }
  });
  add("c10", "目标位合理（买看 ZG>触发价 / 卖看 ZD<触发价，三买三卖不参与）", targetB.length + targetS.length, tgtBad,
    tgtBad ? tgtBad + " 条目标位不合理" + (tgtBadS ? "（其中空头 " + tgtBadS + " 条）" : "") : targetB.length + targetS.length + " 条目标位合理");
  const okN = items.filter(function (x) { return x.ok === true; }).length;
  const failN = items.filter(function (x) { return x.ok === false; }).length;
  const naN = items.filter(function (x) { return x.ok === null; }).length;
  return { items: items, total: items.length, ok_items: okN, fail_items: failN, na_items: naN,
    pass_rate: (okN + failN) ? Math.round(okN * 1000 / (okN + failN)) / 10 : null,
    caliber: CALIBER_PRECISION };
}
const CALIBER_DIVSTR = "参考文档《缠论高精度分析标准》§六 三指标：指标1 面积比<0.8、指标2 黄白线背离、指标3 量比<0.7；满足 1/2/3 个 → 弱/中/强。文档另称三类反转率 30/60/85%，本引擎无任何样本验证，不采用、不展示为概率";
function divStrengthOf(c) {
  const ind = [];
  if (typeof c.area_ratio === "number" && isFinite(c.area_ratio)) ind.push({ k: "面积", v: c.area_ratio, hit: c.area_ratio < 0.8 });
  if (typeof c.dif_confirm === "boolean") ind.push({ k: "黄白线", v: null, hit: !!c.dif_confirm });
  if (typeof c.vol_ratio === "number" && isFinite(c.vol_ratio)) ind.push({ k: "量能", v: c.vol_ratio, hit: c.vol_ratio < 0.7 });
  const n = ind.filter(function (x) { return x.hit; }).length;
  return { indicator_n: n, indicator_total: ind.length,
    tier: (ind.length >= 3 && n >= 3) ? "强" : (n >= 2 ? "中" : "弱"),
    indicators: ind, caliber: CALIBER_DIVSTR };
}
/* §五 中枢段数三档：文档口径对照，不参与判定（原文：9 段必须升级；扩展需三买/三卖触发） */
function pivotDocTier(n) {
  if (typeof n !== "number") return { tier: null, note: "段数未知" };
  if (n <= 6) return { tier: "延伸中", note: "段数 " + n + " ≤6（文档口径：延伸中）" };
  if (n <= 9) return { tier: "扩展警告", note: "段数 " + n + " 在 6–9（文档口径：扩展警告；原文要求扩展由三买触发，本节只披露）" };
  return { tier: "升级完成", note: "段数 " + n + " >9（文档与原文一致：必须升级）" };
}
/* ---------------- v1.60.316 建仓仓位分档（参考文档《缠论实战技巧》§4 资金管理）----------------
   参考文档 §4 给了一张建仓仓位表：一买 20%–30%、二买 50%–60%、三买 70%–80%，并写明「永远保留 20% 以上现金」；
   同节「不同级别对应的仓位」只给定性——大级别（周线）可重仓、日线中等、30 分钟以下轻仓。
   原文（阿娇版第 31 课 S50）也只见「仓位由买点级别决定，级别越大仓位越重」，没有数值。
   本节做法：基线用参考文档的百分比，级别系数 1.0 / 0.75 / 0.5 / 0.3 是本引擎自定映射（参数层，全部自白）；
   只对「当下的活买点」给区间，观察态、历史失效信号、卖点信号一律不给仓位——不给仓位本身就是结论。
   它不改变任何买卖点类型与排序，也不构成投资建议。 */
const CALIBER_POS = "基线与总上限来自参考文档《缠论实战技巧》§4：一买 20–30%、二买 50–60%、三买 70–80%，永远保留 ≥20% 现金；原文只说「级别越大仓位越重」没给数值，级别系数（周线以上 1.0 / 日线 0.75 / 60分钟 0.6 / 30分钟 0.5 / 更小 0.3）为本引擎自定映射，属参数层";
const POS_BASE = { "一买": [20, 30], "二买": [50, 60], "三买": [70, 80] };
function positionLevelFactor(levelName) {
  const l = String(levelName || "");
  if (/季|年|月|周/.test(l)) return 1;
  if (/日/.test(l)) return 0.75;
  if (/60/.test(l)) return 0.6;
  if (/30/.test(l)) return 0.5;
  return 0.3;
}
/* v1.60.383 防狼术双线判据：原文「黄白线在 0 轴下面」是 DIF 与 DEA 同时 <0，
   不是只看 DIF。只判 DIF 会在 DIF<0、DEA≥0 的跨轴混合段把仍可做的多单封掉；
   DIF≥0、DEA<0 同理不封多，只标零轴分歧。DEA 缺失时才退回单线近似，并把口径写明。 */
function wolfGateOf(dif, dea) {
  const hasDif = (typeof dif === "number" && isFinite(dif));
  const hasDea = (typeof dea === "number" && isFinite(dea));
  if (!hasDif) return { state: "nodata", block: false, label: "—", dif: null, dea: null,
    basis: "MACD 缺 DIF，防狼术不可判定" };
  if (!hasDea) {
    const block = dif < 0;
    return { state: block ? "dif_only_short" : "dif_only_long", block: block,
      label: block ? "防狼术·DIF<0（DEA 缺失，单线近似）" : "防狼术·多头可做多（DEA 缺失，单线近似）",
      dif: round4(dif), dea: null, basis: "DEA 缺失：只用 DIF 单线，结论降级为近似" };
  }
  if (dif < 0 && dea < 0) {
    return { state: "bear", block: true, label: "防狼术·DIF/DEA 双线<0 不做多",
      dif: round4(dif), dea: round4(dea), basis: "DIF 与 DEA 同时在 0 轴下方（黄白线双线下轴）" };
  }
  if (dif < 0 && dea >= 0) {
    return { state: "mixed", block: false, label: "防狼术·跨轴混合（DIF<0、DEA≥0，不封多）",
      dif: round4(dif), dea: round4(dea), basis: "只 DIF 在轴下、DEA 仍在轴上：属零轴分歧，不按防狼术封杀" };
  }
  if (dif >= 0 && dea < 0) {
    return { state: "mixed", block: false, label: "防狼术·跨轴混合（DIF≥0、DEA<0，不封多）",
      dif: round4(dif), dea: round4(dea), basis: "DIF 在轴上、DEA 仍在轴下：属零轴分歧，不按防狼术封杀" };
  }
  return { state: "bull", block: false, label: "防狼术·DIF/DEA 双线≥0 可做多",
    dif: round4(dif), dea: round4(dea), basis: "DIF 与 DEA 同时在 0 轴上方" };
}
function positionPlanOf(cands, levelName, dif, dea, trendText) {
  const lvl = String(levelName || "");
  const factor = positionLevelFactor(lvl);
  const wg = wolfGateOf(dif, dea);
  const isBuy = c => c && c.dir === "多" && /买/.test(String(c.type || "")) && !/卖/.test(String(c.type || ""));
  const liveBuy = (cands || []).filter(c => c && c.dir === "多" && isBuy(c) && c.price !== null
    && String(c.type || "").indexOf("观察") < 0
    && c.is_current !== false && !c.stale_kind && !c.stale_from_current && !c.pen_unconfirmed);
  const liveSell = (cands || []).filter(c => c && c.dir === "空" && c.price !== null
    && String(c.type || "").indexOf("观察") < 0
    && c.is_current !== false && !c.stale_kind && !c.stale_from_current && !c.pen_unconfirmed);
  /* v1.60.467：二买与三买「重合」这条原文分支，此前只在买卖点卡写「按三买档 70–80%」，
     但仓位计划从不提档——注释和代码在说两件事。实测 130 份真实样本（127 有效 + 7 fixture）
     **一次重合都没出现**（同日 age 差≤1 的二买/三买配对 0 例），所以正确做法不是偷偷加一条提档规则
     （那会是一条从未被真实数据检验过的路径），而是把「不提档」写明，并把实测数一起给出。 */
  const OVERLAP_POS_NOTE = "二买三买重合不另设提档：130 份真实样本 0 例（同日 age 差≤1 的配对为 0），该分支从未被数据触发；若真出现，按三买档由使用者自行判断，本引擎不自动放大仓位";
  const base = { level: lvl, factor: factor, cash_floor: 20, caliber: CALIBER_POS, overlap_band: "不提档", overlap_note: OVERLAP_POS_NOTE,
    guard: wg.label, guard_state: wg.state, guard_basis: wg.basis,
    guard_dif: wg.dif, guard_dea: wg.dea };
  if (!liveBuy.length) {
    return Object.assign(base, {
      type: null, band: [0, 0], gate: "无活买点",
      note: liveSell.length
        ? "当下是卖点信号（" + liveSell[liveSell.length - 1].type + "）：建仓仓位不适用，持有者按卖点处理"
        : "当下没有带成交价的活买点（观察态不算触发），建仓仓位给 0 成——空仓等待也是结论",
      source: "参考文档《缠论实战技巧》§4 + 阿娇版第 31 课 S50"
    });
  }
  const c = liveBuy[liveBuy.length - 1];
  /* v1.60.413：类三买（回抽进了中枢但没破 DD）按原文强度弱于标准三买，仓位取标准三买的一半，
     不能与标准三买同档——否则「弱信号」和「标准信号」在仓位建议上看不出差别。 */
  /* v1.60.414 原文第 7 条①：盘整背驰买点是「向下离开中枢的底背驰」，第 24 课只保证其后必有反弹、
     不构成第一类买点，强度最低，仓位单列一档（轻仓试探），不能落进二买档 50-60%。 */
  const _isOsc = /盘整背驰买点/.test(String(c.type || ""));
  const _isK3 = /类三买/.test(String(c.type || ""));
  const t = _isOsc ? "盘整背驰买点" : (_isK3 ? "类三买" : (["三买", "二买", "一买"].find(x => String(c.type).indexOf(x) >= 0) || "二买"));
  const b = _isOsc
    ? [15, 20]
    : (_isK3
      ? [Math.round(POS_BASE["三买"][0] / 2), Math.round(POS_BASE["三买"][1] / 2)]
      : POS_BASE[t]);
  let lo = Math.round(b[0] * factor), hi = Math.round(b[1] * factor);
  if (hi > 80) hi = 80;
  if (lo > hi) lo = hi;
  const plan = Object.assign(base, {
    type: t, band: [lo, hi],
    gate: null,
    raw_band: [b[0], b[1]],
    note: t + " × " + (lvl || "该级别") + "（系数 " + factor + "，自定）→ 建仓 " + lo + "%–" + hi
      + "%，保留 ≥20% 现金；同一级别分批建仓（参考文档 §4、原文 S50）",
    source: "参考文档《缠论实战技巧》§4 + 阿娇版第 31 课 S50"
  });
  /* v1.60.383 防狼术改为双线：只有 DIF 与 DEA 同时在 0 轴下方才把建仓压到 0；
     跨轴混合只标注、不封杀。这里只改仓位建议，不改买卖点结构。 */
  if (wg.block) {
    plan.band = [0, 0];
    plan.gate = "防狼术：DIF/DEA 双线<0 不做多";
    plan.note = "结构上是" + t + "，但 DIF=" + wg.dif + "、DEA=" + wg.dea + " 同时在 0 轴下方"
      + "（防狼术：黄白线双线下轴不做多），建仓仓位给 0 成；等 DIF 或 DEA 回到 0 轴上方、"
      + "且不再双线下轴后，再按 " + lo + "%–" + hi + "% 考虑";
  } else if (wg.state === "mixed") {
    plan.note += "；防狼术双线口径：" + wg.label + "——跨轴混合不按防狼术封杀，仍按结构仓位，但需等零轴方向明确";
  }
  return plan;
}
/* ---------------- v1.60.316 分型强度三档（参考文档 §二 分型强度 / §七 条件3 分型确认）----------------
   参考文档《缠论高精度分析标准》§二 把分型强度分三档：弱顶=中间K仅比左右高一点点、中顶=明显高于、
   强顶=远高于左右且成交量放大；底分型对称。原文与讲义只给定性描述，没有给「一点点/明显/远高」的数值。
   本节做法：只输出两个可复算的量——突出幅度（顶取 min(k2.high-k1.high, k2.high-k3.high)，底取对称，
   除以最近 20 根合并K的平均振幅）与量比（中间合并K量 / 两侧合并K均量），再按自定参考档打强/中/弱标签。
   阈值不是原文的，全部标注为自定档；档位不参与任何买卖点成立与否，只作为「触发位分型确认」的质量披露。 */
const CALIBER_FSTR = "强度档阈值自定：强=突出≥0.5×ATR20 且 量比≥1.2；中=突出≥0.25×ATR20；其余为弱。ATR20=最近20根合并K平均振幅（含当根）；量比=中间合并K量/(左右两合并K均量)。原文只给定性描述、未给阈值；本档不改任何买卖点";
function fractalStrengthAt(pro, f) {
  if (!f || typeof f.idx !== "number" || !pro) return null;
  const i = f.idx, k1 = pro[i - 1], k2 = pro[i], k3 = pro[i + 1];
  if (!k1 || !k2 || !k3) return null;
  const isBottom = f.type === "bottom";
  const protr = isBottom ? Math.min(k1.low - k2.low, k3.low - k2.low)
                         : Math.min(k2.high - k1.high, k2.high - k3.high);
  let sum = 0, cnt = 0;
  for (let q = Math.max(0, i - 19); q <= i; q++) { const b = pro[q]; if (!b) continue; sum += (b.high - b.low); cnt++; }
  const atr = cnt ? sum / cnt : null;
  const kk = (atr && atr > 0 && protr > 0) ? protr / atr : null;
  const v13 = ((k1.volume || 0) + (k3.volume || 0)) / 2;
  const vr = (v13 > 0 && typeof k2.volume === "number") ? k2.volume / v13 : null;
  let tier = "unknown";
  if (kk !== null) tier = (kk >= 0.5 && vr !== null && vr >= 1.2) ? "强" : (kk >= 0.25 ? "中" : "弱");
  return {
    tier: tier,
    protr: round4(protr),
    atr20: atr === null ? null : round4(atr),
    protr_atr: kk === null ? null : round4(kk),
    vol_ratio: vr === null ? null : round4(vr),
    vol_ok: vr === null ? null : (vr >= 1.2),
    note: (tier === "unknown")
      ? "振幅或量能数据不足，强度档不可评（不影响结构结论）"
      : ("突出 " + kk.toFixed(2) + "×ATR20，量比 " + (vr === null ? "—" : vr.toFixed(2) + "×")
        + (vr !== null && vr >= 1.2 ? "（放量）" : "（未放量）") + "；档位阈值为自定参考档，原文只给定性"),
    caliber: CALIBER_FSTR
  };
}
/* v1.60.316：把买卖点候选与「触发位分型」对上——§七 三个买卖点的条件3 都是「回调/反弹结束的分型确认」。
   结构上一笔的端点必然是个分型，「有没有分型」永远成立；真正有信息量的是这个分型的质量。
   这里只挂披露字段，不改 actionability / 类型 / 排序。 */
function attachTriggerFractal(cands, pens, fqList, pro) {
  const map = {};
  (fqList || []).forEach(x => { if (x && x.is_pen_end && x.date) map[x.date] = x; });
  let n = 0;
  (cands || []).forEach(c => {
    const pi = (typeof c.point_pen_idx === "number") ? c.point_pen_idx
             : ((typeof c.pen_idx === "number") ? c.pen_idx : null);
    if (pi === null || pi < 0 || !pens[pi]) return;
    const p = pens[pi];
    /* 端点分型的类型由这一笔自己的方向决定：向下笔收在底分型、向上笔收在顶分型。
       不能用候选方向去猜——观察态的 pen_idx 是「观察对象笔」，方向未必和候选同向。 */
    const want = (p.dir === "down") ? "bottom" : "top";
    const fq = map[p.end_date];
    if (!fq || fq.type !== want) return;
    if (!fq.strength) fq.strength = fractalStrengthAt(pro, { idx: fq.idx, type: fq.type });
    if (!fq.strength) return;
    c.trigger_fq = {
      pen_idx: pi, date: p.end_date, type: want,
      role: (c.price === null) ? "observe" : "trigger",
      tier: fq.strength.tier, protr_atr: fq.strength.protr_atr,
      vol_ratio: fq.strength.vol_ratio, vol_ok: fq.strength.vol_ok,
      score: (typeof fq.score === "number") ? fq.score : null,
      gate_pass: !!fq.gate_pass,
      confirm: (typeof fq.score === "number" && fq.gate_pass) ? "打分过 " + FQ_GATE : "打分未过 " + FQ_GATE,
      caliber: "§七 条件3「回调/反弹结束的分型确认」按该候选所在笔的端点分型核对；强度档自定，打分见讲义第 7 节"
    };
    n++;
  });
  return n;
}
function bspTriggerSummary(cands) {
  const withT = (cands || []).filter(c => c && c.trigger_fq);
  const trig = withT.filter(c => c.trigger_fq.role === "trigger");
  const cnt = t => trig.filter(c => c.trigger_fq.tier === t).length;
  return { n: trig.length, observe_n: withT.length - trig.length,
    strong: cnt("强"), mid: cnt("中"), weak: cnt("弱"), unknown: cnt("unknown"),
    vol_ok: trig.filter(c => c.trigger_fq.vol_ok === true).length,
    score_pass: trig.filter(c => c.trigger_fq.gate_pass).length,
    note: "n 只数有成交价的买卖点（观察态记 observe_n，标签写「观察笔端点」，不冒充触发位）；强度档阈值为自定参考档，不改买卖点类型" };
}
function fractalQualityScope(list) {
  const scored = (list || []).filter(x => x && typeof x.score === "number");
  const pass = scored.filter(x => x.gate_pass).length;
  const sc = scored.map(x => x.score).sort((a, b) => a - b);
  /* v1.60.316：强度三档分布（参考文档 §二），只对笔端分型统计，阈值自定 */
  const _tierOf = x => (x.strength && x.strength.tier) ? x.strength.tier : "unknown";
  return { n_all: list.length, n_pen_end: scored.length, n_pass: pass,
    pass_rate: scored.length ? round4(pass / scored.length) : null,
    score_med: sc.length ? sc[Math.floor(sc.length / 2)] : null,
    score_max: sc.length ? sc[sc.length - 1] : null,
    n_strong: scored.filter(x => _tierOf(x) === "强").length,
    n_mid: scored.filter(x => _tierOf(x) === "中").length,
    n_weak: scored.filter(x => _tierOf(x) === "弱").length,
    n_unknown: scored.filter(x => _tierOf(x) === "unknown").length,
    n_vol_ok: scored.filter(x => x.strength && x.strength.vol_ok === true).length,
    strength_caliber: CALIBER_FSTR,
    note: "只有笔端点分型参与打分；非笔端点分型登记为不参与。>50 才考虑操作是讲义门槛（未做前视验证）。强度档为自定参考档（强=突出≥0.5×ATR20 且量比≥1.2）" };
}
const CALIBER_FQ = "参考文档第 7 节打分表：基准 30、>50 才考虑操作；只对笔端点分型打分（非笔端点不参与）；形状项用合并 K；背离项以该笔的同向背驰候选为准；「一段走势的第一个分型」只认序列首个同类分型，其余登记为未评估";
/* v1.60.325：操作级分型打分门槛（讲义第 7 节，工程取值 50），文案与判定共用同一个数 */
const FQ_GATE = 50;
function scoreFractalAt(pro, f, k, fractals, pens, divCands, groups) {
  const bars = pro;
  const i = f.idx;
  const k1 = bars[i - 1], k2 = bars[i], k3 = bars[i + 1];
  if (!k1 || !k2 || !k3) return null;
  const parts = [{ item: "基准", delta: 30, note: "讲义打分表基准 30 分" }];
  const unevaluated = [];
  const isBottom = f.type === "bottom";
  const body = Math.abs(k3.close - k3.open);
  const range = k3.high - k3.low;
  const bigBody = range > 0 && body / range >= 0.6;
  const dirOK = isBottom ? (k3.close > k3.open) : (k3.close < k3.open);
  /* 最有杀伤力：第三根实体饱满同向 + 突破第一根极值 + 收回第一根 1/2 以内（多头看上方、空头对称） */
  const half = (k1.high + k1.low) / 2;
  const pierce = isBottom ? (k3.high > k1.high) : (k3.low < k1.low);
  const recover = isBottom ? (k3.close > half) : (k3.close < half);
  if (bigBody && dirOK && pierce && recover) {
    parts.push({ item: "最有杀伤力分型", delta: 15, note: "第三根实体饱满同向、越过第一根极值、收回第一根 1/2 价内" });
  } else {
    /* 次有杀伤力：第二根长影（影线 ≥ 全幅 1/3）且第三根同向 */
    const shadow = isBottom ? (Math.min(k2.open, k2.close) - k2.low) : (k2.high - Math.max(k2.open, k2.close));
    const k2range = k2.high - k2.low;
    const longShadow = k2range > 0 && shadow / k2range >= 0.34;
    if (longShadow && dirOK) {
      parts.push({ item: "次有杀伤力分型", delta: 10, note: "第二根长影（≥ 全幅 1/3）且第三根同向" });
    } else if (!dirOK || !bigBody) {
      parts.push({ item: "像中继分型", delta: -10, note: "第三根反向或实体不饱满——讲义：力度很弱、像中继分型" });
    }
  }
  /* 一段走势的第一个分型：讲义只给了「刹车一次停不住」这句，没给「这一段」的边界。
     本实现只认最保守的一档——整段序列里还没有出现过同类型分型时才算「第一个」；
     其余一律登记为「不可评估」，不硬套。 */
  let seenSame = false;
  for (let q = k - 1; q >= 0; q--) { if (fractals[q].type === f.type) { seenSame = true; break; } }
  if (!seenSame) parts.push({ item: "一段走势的第一个分型", delta: -15, note: "本序列首个同类分型（讲义：刹车一次停不住）" });
  else unevaluated.push({ item: "一段走势的第一个分型 -15", reason: "讲义未给「一段走势」的边界；前方已有同类分型，无法判定它是不是本段第一个" });
  /* 背离阶段：找「以这个分型收尾的笔」上有没有同向背驰候选 */
  /* 索引空间不同源：分型 idx 在合并 K（pro）空间，笔的 raw_end_idx 在原始 K 空间。
     用合并组 groups[i] 的原始区间做桥，绝不拿两个空间的标量直接比。 */
  /* 用笔的终点日期做键：笔端点分型的 date 就是这笔的 end_date，两边同源。
     原先用「笔 raw_end_idx 落在合并组区间」做桥，JS 与 PY 在 icbc_30m 上选出了不同的笔
     （同一个合并组里两套 raw 映射不同），打分差 20 分——对账当场抓出来的。 */
  let penIdx = -1;
  for (let q = 0; q < pens.length; q++) {
    if (pens[q].end_date === f.date) { penIdx = q; break; }
  }
  const wantDir = isBottom ? "down" : "up";
  const hits = (penIdx < 0 || !divCands) ? [] : divCands.filter(c => c.c_pen === penIdx && c.dir === wantDir);
  if (penIdx < 0) {
    /* v1.60.127 实测：十数据集 3354 个原始分型里只有 171 个落在笔端点（5.1%）。
       打分表是「操作级分型」的表，对笔中间的分型打分等于给噪声打分（基准 30 分本身就会
       让它看起来有分）。所以非笔端点一律不打分，只登记「不参与」。 */
    return { idx: i, date: f.date, type: f.type, score: null, gate_pass: false, is_pen_end: false,
      parts: [], unevaluated: [{ item: "整表", reason: "非笔端点分型，不参与打分（讲义打分针对操作级分型）" }],
      caliber: CALIBER_FQ };
  }
  if (hits.length === 0) {
    parts.push({ item: "背离阶段", delta: 0, note: "同向背驰候选 0 条，不加分" });
  } else {
    const weak = hits.filter(c => c.weakened).length;
    if (weak >= 1) parts.push({ item: "背离阶段", delta: 20, note: "该笔有同向背驰候选（主导力量衰竭）" });
    else unevaluated.push({ item: "背离阶段 +20", reason: "有同向候选但均未达成立门槛（weakened=false）" });
    if (weak >= 2) parts.push({ item: "主导力量多次衰竭", delta: 10 * (weak - 1), note: "同向已成立背驰 " + weak + " 次" });
  }
  const score = parts.reduce((a, p) => a + p.delta, 0);
  return { idx: i, date: f.date, type: f.type, score: score, gate_pass: score > FQ_GATE, is_pen_end: true,
    parts: parts, unevaluated: unevaluated, caliber: CALIBER_FQ };
}

/* ---------------- v1.60.125 中枢类型（讲义口径，参考文档第 4 节） ----------------
   讲义（`references/chan-course-judgments.md` 第 4 节）把中枢分三类：
     支撑型：震荡时间通常不长，三笔后结束调整概率较高；
     引力型：第一次小级别中枢的回拉力强，反复击穿更多，特征不清晰；
     复合型（支撑的复合）：两者叠加。
   这三条此前一个都没实装——对照表里写着「中枢：无支撑型/引力型/复合型分类，无『三笔结束调整』先验」。
   本版只做**可度量的标签**，不据此改任何买卖点：
     n_pens = 中枢笔数；breaks = 中枢内越出 ZG/ZD 的笔数（=「反复击穿」的次数）；
     支撑型 = 笔数 ≤ 3 且 breaks ≤ 1；引力型 = breaks ≥ 3；其余 = 复合型。
   讲义没给 breaks 的阈值，3 次是工程口径，写在此处与契约里。 */
/* ---------------- v1.60.150 数量平衡：中枢级别由构成单元数决定 ----------------
   原文 L2528-2535：5 分钟中枢「至少由 3 段 1 分钟的走势类型构成」；一个 30 分钟的盘整「至少有 3 个
   5 分钟的走势类型」，而 1 个 5 分钟走势类型「至少有 3 个 1 分钟走势类型」——即 9 段 1 分钟 = 1 个
   上一级别盘整。所以段数是可数的级别判据：3~8 段 = 本级别，9~26 = +1 级，27~80 = +2 级。
   旧版页面把任何段中枢都写「本级别·线段中枢」，10 段的日线中枢（=上一级别）被当本级别做买卖点、
   判回试；原文 L1345 要求回试用「最后一个中枢级别的次级别走势」，级别一错，回试就低了一档。
   本函数只做标签与口径判定，不改中枢数量、不改买卖点。 */
function pivotLevelTag(z) {
  if (!z) return null;
  const cnt = (typeof z.count === "number") ? z.count : 0;
  const isSeg = (z.kind === "seg");
  const unit = isSeg ? "段" : "笔";
  const name = (isSeg ? "线段中枢" : "笔中枢");
  const off = (typeof z.level_offset === "number") ? z.level_offset : (isSeg ? levelOffsetOfSeg(cnt) : levelOffsetOf(cnt));
  let label, note;
  if (off <= -1) {
    label = "次级别·" + name + "（" + cnt + " " + unit + " < 3）";
    note = "数量平衡不成立：构成单元不足 3，按第 20 课中枢定义就构不成中枢（原文 L2528-2531 要 3 段）";
  } else if (off === 0) {
    label = "本级别·" + name;
    note = "数量平衡通过：3~8 " + unit + " = 本级别中枢（原文 L2528-2531：A、B 各至少由 3 段次级别走势类型构成）";
  } else {
    label = "级别+" + off + "·" + name + "（" + cnt + " " + unit + " = 3×3" + (off > 1 ? "×3" : "") + "）";
    note = "数量平衡：" + cnt + " " + unit + " 已够 +" + off + " 级（9 " + unit + " = 3×3 = 上一级别盘整，原文 L2532-2535）；"
      + "不许再写「本级别」，回试判据也应按 +" + off + " 级的次级别走势取";
  }
  return { offset: off, count: cnt, kind: (isSeg ? "seg" : "pen"), unit: unit,
    need_next: (off <= -1 ? 3 : 3 * Math.pow(3, off + 1)),
    label: label, note: note };
}

function pivotProfileOf(z, pens) {
  /* 「反复击穿」按**段落次数**计：连续越界的笔算一次，回到区间内的笔才断开。
     为什么不能按笔数：一段越界行情往往由三五笔连成，按笔数会把「出去一次就回来」数成三五次击穿，
     宽幅箱体稍微被冲一下就被推成引力型，支撑型/复合型的区分随之失效。
     注意（v1.60 §057 更正，2026-12-16 实测）：不能再用「三笔中枢至少两笔本来就越界」当理由——
     ZG=min(highs)、ZD=max(lows) 若由 2~3 笔并列取到，严格越界（high>ZG 或 low<ZD）的只有 1 笔，
     7/7021 例就是这种窄幅箱体（如 bjev_long 2026-05-07 三笔 [7.03,7.97][7.03,7.36][7.03,7.36]，
     ZD=7.03、ZG=7.36，仅 1 笔越界）。计数逻辑本身正确，只是论证要用「连续段只算一次」。 */
  let outside = 0, episodes = 0, prevOut = false;
  for (let k = z.pen_start; k <= z.pen_end && k < pens.length; k++) {
    const p = pens[k];
    const out = (p.high > z.ZG || p.low < z.ZD);
    if (out) { outside += 1; if (!prevOut) episodes += 1; }
    prevOut = out;
  }
  const n = z.pen_end - z.pen_start + 1;
  let type, note;
  if (episodes >= 3) {
    type = "引力型"; note = "中枢内越出 ZG/ZD 的段落 ≥ 3 次（讲义：反复击穿更多，特征不清晰）";
  } else if (n <= 3 && episodes <= 1) {
    type = "支撑型"; note = "笔数 ≤ 3 且只越界 1 段以内（讲义：震荡时间不长，三笔后结束调整概率较高）";
  } else {
    type = "复合型"; note = "笔数与击穿段落介于两类之间（讲义：支撑的复合，按支撑型看时长、按引力型看回拉）";
  }
  const rawS = pens[z.pen_start] ? pens[z.pen_start].raw_start_idx : null;
  const rawE = pens[z.pen_end] ? pens[z.pen_end].raw_end_idx : null;
  return { n_pens: n, outside_pens: outside, break_episodes: episodes,
    span_bars: (rawS === null || rawE === null) ? null : (rawE - rawS + 1),
    type: type, type_note: note,
    caliber: "参考文档第 4 节三类中枢；击穿按连续段落计，段落阈值 3 为工程口径（讲义未给），标签不参与买卖点判定" };
}

/* ---------------- 中枢次级别递归透视（v1.59.2） ----------------
   依据：原文第20课中枢定义——中枢由「三段次级别走势类型重叠」确定，故 3 段 = 1 个
   次级别中枢；而 9 段 = 3 个次级别中枢，正好是上一级别中枢的构成数量。这就是「9 段」
   这个数字的来源：它不是「满 9 段必须动刀拆分」的硬阈值，而是级别的数量对应关系。

   所以延伸 18 段的中枢，正确理解是「它本身已经是一个更高级别中枢」，而不是在
   「原级别里变宽了」。要做的是把它内部递归出来的次级别中枢摆给人看（透视），
   而不是把它切成两个同级别中枢——拆出来的两段震荡区间必然互相重叠，按第20课
   走势级别延续定理二（更大级别中枢产生当且仅当连续两个同级别中枢波动区间重叠），
   拆完又要合并回一个更高级别中枢，等于白拆还凭空多出两个假中枢。

   本函数纯只读：不参与中枢数量、买卖点、背驰的任何计算，不加它会与历史结果逐字段一致。 */
function nestedFromUnits(units, z, steps) {
  steps = steps || 3;
  const chain = [];
  let cur = [];
  for (let i = 0; i < units.length; i++) {
    const pn = units[i];
    if (pn) cur.push({ high: pn.high, low: pn.low });
  }
  chain.push({ level: 0, count: cur.length, ZD: round4(z.ZD), ZG: round4(z.ZG),
    GG: round4(z.GG), DD: round4(z.DD),
    overlap: round4(z.ZG - z.ZD), merged: z.ZD < z.ZG });
  let lv = 0;
  while (cur.length >= steps && lv < 6) {
    const subs = [];
    for (let i = 0; i + steps <= cur.length; i += steps) {
      const grp = cur.slice(i, i + steps);
      const lo = Math.max(grp[0].low, grp[1].low, grp[2].low);
      const hi = Math.min(grp[0].high, grp[1].high, grp[2].high);
      if (lo >= hi) continue;   // 三笔无重叠 → 不成中枢，跳过（与 buildPivots 同口径）
      subs.push({ low: lo, high: hi, ZD: lo, ZG: hi,
        GG: Math.max(grp[0].high, grp[1].high, grp[2].high),
        DD: Math.min(grp[0].low, grp[1].low, grp[2].low) });
    }
    if (subs.length < 2) break;   // 只剩一个子中枢就不再递归（单中枢无「升级」可言）
    lv += 1;
    // 这一层能不能合成一个更大级别中枢，按原文第20课「走势级别延续定理二」：
    // 更大级别中枢产生，当且仅当【相邻】同级别中枢的波动区间产生重叠。
    // 注意不是「三者有公共交集」——原文只要求相邻两两波动区间相触，用公共交集会误报。
    let mergedAll = true;
    for (let i = 0; i + 1 < subs.length; i++) {
      const a = subs[i], b = subs[i + 1];
      if (!(b.DD <= a.GG && a.DD <= b.GG)) { mergedAll = false; break; }
    }
    // 公共重叠区（全部子中枢共同锁定的窄带），仅作展示，不参与 merged 判定
    const zg = Math.min.apply(null, subs.map(s => s.ZG));
    const zd = Math.max.apply(null, subs.map(s => s.ZD));
    chain.push({ level: lv, count: subs.length,
      ZD: round4(zd), ZG: round4(zg),
      GG: round4(Math.max.apply(null, subs.map(s => s.GG))),
      DD: round4(Math.min.apply(null, subs.map(s => s.DD))),
      merged: mergedAll && subs.length >= 2 });
    cur = subs;
  }
  return { seg_count: chain[0].count, steps: steps, depth: chain.length - 1, chain: chain };
}

/* 笔中枢的递归透视：单元是笔 */
function nestedPivots(pens, z, steps) {
  const u = [];
  for (let i = z.pen_start; i <= z.pen_end; i++) if (pens[i]) u.push({ high: pens[i].high, low: pens[i].low });
  return nestedFromUnits(u, z, steps);
}
/* v1.59.9 段中枢的递归透视：单元是线段 */
function nestedSegs(segments, z, steps) {
  const u = [];
  for (let i = z.seg_start; i <= z.seg_end; i++) if (segments[i]) u.push({ high: segments[i].high, low: segments[i].low });
  return nestedFromUnits(u, z, steps);
}

/* ---------------- MACD ---------------- */
function ema(values, period) {
  const k = 2.0 / (period + 1);
  const out = [values[0]];
  for (let i = 1; i < values.length; i++) out.push(values[i] * k + out[out.length - 1] * (1 - k));
  return out;
}
function computeMacd(closes) {
  const e12 = ema(closes, 12), e26 = ema(closes, 26);
  const dif = e12.map((v, i) => v - e26[i]);
  const dea = ema(dif, 9);
  const hist = dif.map((d, i) => 2 * (d - dea[i]));
  return { dif: dif, dea: dea, hist: hist };
}
function sma(values, period) {
  const out = [];
  for (let i = 0; i < values.length; i++) {
    if (i + 1 < period) { out.push(null); continue; }
    let s = 0;
    for (let j = i - period + 1; j <= i; j++) s += values[j];
    out.push(round4(s / period));
  }
  return out;
}

/* ---------------- v1.60.321 均线系统：飞吻 / 唇吻 / 湿吻（原文第11-15课） ----------------
   原文用「男上位 / 女上位」描述短期均线与长期均线的位置，用「吻」的三种形态判断趋势强弱：
     飞吻——短期均线只略略靠近长期均线，随即按原方向继续：趋势最强，回调最浅；
     唇吻——短期均线靠近长期均线但不相交，随即离开：趋势仍强，但已开始犹豫；
     湿吻——短期均线与长期均线相交、反复缠绕：震荡或转折，方向未定，交给中枢与背驰定夺。
   本函数只读收盘价，产出标签与数值，不参与任何买卖点判定。
   口径（原文讲义未给数值，工程自定并登记）：短均线 MA5、长均线 MA20；相交统计窗口 60 根；
   贴近窗口 20 根；湿吻 = 窗口内相交 ≥1 次；唇吻 = 0 次相交且 20 根内最小间距 < 0.5%；其余为飞吻。
   排列按 MA5 / MA10 / MA20 的先后；男上位 = MA5 ≥ MA20。 */
function maSystemOf(klines, pens) {
  /* 吻的判定按原文的均线对均线口径：取「最近一笔 + 它前一反向笔」构成的那次回抽，
     在回抽极值的那根 K 上比较短均线 MA5 与长均线 MA60（下跌趋势取镜像），得到 s：
       s ≤ 0     短均线已穿到长均线另一侧 → 湿吻：缠绕或转折；
       0 < s ≤ 1 短均线只剩 1% 以内的距离 → 唇吻：将变未变；
       s > 1     短均线仍离长均线 1% 以上 → 飞吻：趋势强、回调浅。
     1% 与 0.5% 一类厚度阈值原文与讲义都没给数值，属工程自定，登记在 caliber。
     旧稿用过「60 根内 MA5 与 MA20 相交次数」分类，12 只样本全判湿吻（交叉太频繁，标签无区分度），
     故改为回抽当根的两线距离。 */
  const ks = klines || [], ps = pens || [];
  const src = "原文第11-15课：均线系统的飞吻/唇吻/湿吻、男上位/女上位";
  if (ks.length < 60) return { available: false, reason: "K 线不足 60 根，均线系统判不出", src: src };
  const closes = ks.map(k => Number(k.close));
  const m5 = sma(closes, 5), m10 = sma(closes, 10), m20 = sma(closes, 20), m60 = sma(closes, 60);
  const n = closes.length, last = n - 1;
  const pos = (m5[last] == null || m20[last] == null) ? "" : (m5[last] >= m20[last] ? "男上位" : "女上位");
  const posTxt = pos === "" ? "均线位置判不出"
    : (pos + "（短期均线在长期均线" + (pos === "男上位" ? "之上" : "之下") + "）");
  let arrange = "缠绕";
  if (m5[last] != null && m10[last] != null && m20[last] != null) {
    if (m5[last] > m10[last] && m10[last] > m20[last]) arrange = "多头排列";
    else if (m5[last] < m10[last] && m10[last] < m20[last]) arrange = "空头排列";
  }
  const cls = v => v <= 0 ? "湿吻" : (v <= 1 ? "唇吻" : "飞吻");
  let kiss = null, why = "", ref = null, basis = "";
  const lp = ps.length ? ps[ps.length - 1] : null;
  const pp = ps.length > 1 ? ps[ps.length - 2] : null;
  if (lp && pp && lp.dir !== pp.dir && pp.raw_end_idx != null) {
    const idx = Math.min(pp.raw_end_idx, n - 1);
    if (m5[idx] != null && m60[idx] != null) {
      let sv = (m5[idx] - m60[idx]) / m60[idx] * 100;
      if (lp.dir === "down") sv = -sv;
      kiss = cls(sv);
      why = (pp.dir === "down" ? "回抽低点 " : "反弹高点 ") + pp.end_date + " 那根，MA5 " +
        round4(m5[idx]) + " 对 MA60 " + round4(m60[idx]) + "，两线" +
        (sv <= 0 ? "已相交（差 " + Math.abs(sv).toFixed(2) + "%）" : "还差 " + sv.toFixed(2) + "%");
      ref = { date: pp.end_date, ma5: round4(m5[idx]), ma60: round4(m60[idx]),
        gap_pct: round4(sv), pen_dir: pp.dir, index: idx };
      basis = "最近一次" + (pp.dir === "down" ? "回调" : "反弹") + "当根：MA5 vs MA60（按当前趋势镜像）";
    }
  }
  if (!kiss) {
    if (m5[last] != null && m60[last] != null) {
      const sv = Math.abs(m5[last] - m60[last]) / m60[last] * 100;
      kiss = sv <= 1 ? "唇吻" : "飞吻";
      why = "笔不足 2 笔，按末根 MA5 与 MA60 相距 " + sv.toFixed(2) + "% 近似";
      basis = "近似（笔不足 2 笔：末根 MA5 vs MA60）";
      ref = { date: null, ma5: round4(m5[last]), ma60: round4(m60[last]), gap_pct: round4(sv) };
    }
  }
  const note = kiss === "飞吻" ? "飞吻：趋势强、回调浅，按原方向持有，别等深回调"
    : (kiss === "唇吻" ? "唇吻：将变未变，趋势还在但已犹豫，别加仓，等中枢给方向"
      : "湿吻：短均线已穿到长均线另一侧=震荡或转折，方向交给中枢与背驰，别按均线单边做");
  let crosses = 0, lastSign = 0;
  for (let i = Math.max(1, n - 60); i < n; i++) {
    if (m5[i] == null || m20[i] == null || m5[i - 1] == null || m20[i - 1] == null) continue;
    const dd = m5[i] - m20[i], dp = m5[i - 1] - m20[i - 1];
    if (dd === 0 || dp === 0) continue;
    const sign = dd > 0 ? 1 : -1;
    if (lastSign && sign !== lastSign) crosses++;
    lastSign = sign;
  }
  return { available: !!kiss, kiss: kiss, why: why, ref: ref, basis: basis, note: note,
    ma5: m5[last], ma10: m10[last], ma20: m20[last], ma60: m60[last],
    pos: pos, pos_txt: posTxt, arrange: arrange, crosses_60_5_20: crosses,
    caliber: "吻=最近一次回抽当根 MA5 与 MA60 的距离（≤0 湿吻 / ≤1% 唇吻 / >1% 飞吻，阈值工程自定）；"
      + "位置与排列按 MA5/MA10/MA20 末值；相交次数仅作辅助数字",
    src: src };
}

/* ---------------- v1.60.323 原著《均线构成的买卖系统》标准（第二节） ----------------
   原文给的是与中枢三类买卖点平行的另一套坐标：
     均线一买＝长期均线上位（MA60 在 MA5 之上）最后一次缠绕后出现背驰构成的空头陷阱——第一个可买位；
     均线二买＝短期均线上位后第一次缠绕形成的低位——第二个可买（加码）位；
     卖点完全镜像。
   工程近似（原文没给数值，逐条登记在 note，不改任何既有买卖点判定，只做披露）：
     ① 缠绕＝两线相交，用 MA5 与 MA60 的交叉事件定位；
     ② 背驰＝同向笔比较：价格创新低但该笔终点那根 DIF 抬起来（卖点镜像）；
     ③ 「历时多久仍算有效」原文未给，本函数只报最近一次发生点与距今根数，不设有效期。
   上一处缺口：v321/322 只把「吻」分了三档，却没有原文这一套「均线一买/二买」标准本身。 */
function maBuySellSystem(klines, pens) {
  const ks = klines || [], ps = pens || [];
  const src = "原著第二节《均线构成的买卖系统》：均线一买/二买、一卖/二卖";
  const note = "口径：缠绕＝MA5 与 MA60 交叉；背驰＝同向笔价格新低/新高而笔终点 DIF 反向抬高/降低；"
    + "原文未给有效期，只报最近一次发生点与距今根数（>60 根标已过期、仅历史对照），不参与买卖点判定。";
  if (ks.length < 120 || ps.length < 6) return { available: false, reason: "K 线不足 120 根或笔不足 6 支", src: src, note: note };
  const closes = ks.map(k => Number(k.close));
  const m5 = sma(closes, 5), m60 = sma(closes, 60);
  const dif = computeMacd(closes).dif;
  const n = closes.length, last = n - 1;
  /* 原文没给「均线买卖点有效期」。这里只标 stale：距今 > 60 根即写明「已过期、仅历史对照」，
     避免把一年前的一买当今天的信号；60 根是工程取值，登记在 note，不当原文用。 */
  const mk = (i, p, why) => ({ hit: true, idx: i, date: (ks[i] && ks[i].date) || "", price: round4(p),
    ago: last - i, stale: (last - i) > 60, why: why });

  /* ---- 均线一买 / 均线二买：从已完成的下跌笔里找 ---- */
  let one = { hit: false }, two = { hit: false }, oneS = { hit: false }, twoS = { hit: false };
  for (let i = 1; i < ps.length; i++) {
    const a = ps[i - 1], b = ps[i];
    if (a.raw_end_idx == null) continue;
    const idx = Math.min(a.raw_end_idx, n - 1);
    if (m5[idx] == null || m60[idx] == null) continue;
    if (a.dir === "down" && b.dir === "up") {
      /* 一买：长期均线上位 + 新低 + DIF 抬高 */
      let prev = null;
      for (let j = i - 2; j >= 0; j--) { if (ps[j].dir === "down" && ps[j].raw_end_idx != null) { prev = ps[j]; break; } }
      const low = Number(a.end_price);
      if (prev) {
        const pidx = Math.min(prev.raw_end_idx, n - 1);
        if (low < Number(prev.end_price) && dif[idx] > dif[pidx] && m5[idx] < m60[idx]) {
          one = mk(idx, low, "新低 " + round4(low) + " 低于前一笔低点 " + round4(Number(prev.end_price))
            + "，但 DIF " + round4(dif[idx]) + " 高于前笔低点 " + round4(dif[pidx]) + "，长期均线上位＝空头陷阱");
        }
      }
    }
    if (a.dir === "up" && b.dir === "down") {
      /* 一卖：长期均线下位 + 新高 + DIF 降低 */
      let prev = null;
      for (let j = i - 2; j >= 0; j--) { if (ps[j].dir === "up" && ps[j].raw_end_idx != null) { prev = ps[j]; break; } }
      const high = Number(a.end_price);
      if (prev) {
        const pidx = Math.min(prev.raw_end_idx, n - 1);
        if (high > Number(prev.end_price) && dif[idx] < dif[pidx] && m5[idx] > m60[idx]) {
          oneS = mk(idx, high, "新高 " + round4(high) + " 高于前一笔高点 " + round4(Number(prev.end_price))
            + "，但 DIF " + round4(dif[idx]) + " 低于前笔高点 " + round4(dif[pidx]) + "，长期均线下位＝多头陷阱");
        }
      }
    }
  }

  /* ---- 二买 / 二卖：最近一次金叉/死叉后的第一次回抽 ---- */
  let gx = -1, dx = -1;
  for (let i = 61; i < n; i++) {
    if (m5[i] == null || m5[i - 1] == null || m60[i] == null || m60[i - 1] == null) continue;
    const now = m5[i] - m60[i], pre = m5[i - 1] - m60[i - 1];
    if (pre <= 0 && now > 0) gx = i;
    if (pre >= 0 && now < 0) dx = i;
  }
  if (gx > 0) {
    const from = Math.max(60, gx - 60);
    let base = Infinity;
    for (let j = from; j < gx; j++) if (closes[j] < base) base = closes[j];
    let lo = Infinity, loi = -1;
    for (let j = gx; j <= last; j++) if (closes[j] < lo) { lo = closes[j]; loi = j; }
    if (loi > gx && isFinite(base) && lo > base) {
      two = mk(loi, lo, "金叉 " + ((ks[gx] && ks[gx].date) || "") + " 后第一次回抽低点 " + round4(lo)
        + " 未破金叉前低 " + round4(base) + "，短期均线上位后的第一个低位");
    }
  }
  if (dx > 0) {
    const from = Math.max(60, dx - 60);
    let base = -Infinity;
    for (let j = from; j < dx; j++) if (closes[j] > base) base = closes[j];
    let hi = -Infinity, hii = -1;
    for (let j = dx; j <= last; j++) if (closes[j] > hi) { hi = closes[j]; hii = j; }
    if (hii > dx && isFinite(base) && hi < base) {
      twoS = mk(hii, hi, "死叉 " + ((ks[dx] && ks[dx].date) || "") + " 后第一次反抽高点 " + round4(hi)
        + " 未破死叉前高 " + round4(base) + "，短期均线下位后的第一个高位");
    }
  }

  return { available: true, one: one, two: two, one_sell: oneS, two_sell: twoS,
    last_cross: (gx > dx ? "金叉 " + ((ks[gx] && ks[gx].date) || "") : "死叉 " + ((ks[dx] && ks[dx].date) || "")),
    pos: (m5[last] != null && m60[last] != null) ? (m5[last] >= m60[last] ? "短期均线上位" : "长期均线上位") : "",
    note: note, src: src };
}

/* ---------------- v1.60.322 均线自证：逐根状态下的吻后表现 ----------------
   上一版只给「现在是哪种吻」，不给「这种吻在这个标的上意味着什么」。
   这里用同一套判据逐根回扫：第 i 根的状态＝该根 MA5 与 MA60 的距离（按该根所在笔的方向镜像）
   分出的吻档 + 该根所在笔的方向，然后从第 i 根收盘起顺该笔方向持有 5/10/20 根，
   统计中位涨跌幅、10 根内最大逆向幅度与 10 根胜率。
   三条口径纪律（上一稿踩过，已作废）：
     ① 入场价只能用「当根收盘」，不能用回抽极值——极值要事后才知道，按极值入场会做出
        90% 胜率、逆向 0% 的假指标（与脑体 e-20261202-007「恒真信号」同一类错）；
     ② 状态变量只用当根及以前的数据，不含任何未来笔、未来中枢；
     ③ 相邻窗口高度重叠，n 是「根数」不是独立样本数，页面必须写明，禁止读成概率。
   样本只来自该标的自身，不跨标的合并；n<5 的档在页面标灰。 */
function maKissStats(klines, pens) {
  const ks = klines || [], ps = pens || [];
  if (ks.length < 120 || ps.length < 6) return { available: false, reason: "样本不足（需 ≥120 根且 ≥6 笔）" };
  const closes = ks.map(k => Number(k.close));
  const m5 = sma(closes, 5), m60 = sma(closes, 60);
  const n = closes.length;
  /* 逐根找「该根属于哪一笔」：笔在 raw_end 之后才确认，确认前的状态一律用上一笔，
     这样第 i 根用到的方向不含未来信息。 */
  const dirAt = new Array(n).fill(null);
  let pi = 0, curDir = null;
  for (let i = 0; i < n; i++) {
    while (pi < ps.length && ps[pi].raw_end_idx != null && ps[pi].raw_end_idx <= i) {
      curDir = ps[pi].dir; pi++;
    }
    dirAt[i] = curDir;
  }
  const bag = {};
  /* v1.60.324：持有期 10 根、逐根滚动，相邻窗口重叠会让 n 虚高。
     另记 nInd＝每 10 根只取一个起点的样本数，页面写「根数/样本」，差一个量级即说明重叠严重。 */
  const STEP = 10;
  for (let i = 60; i < n - 5; i++) {
    if (m5[i] == null || m60[i] == null || !closes[i] || !dirAt[i]) continue;
    let sv = (m5[i] - m60[i]) / m60[i] * 100;
    if (dirAt[i] === "down") sv = -sv;
    const kiss = sv <= 0 ? "湿吻" : (sv <= 1 ? "唇吻" : "飞吻");
    const key = kiss + "|" + dirAt[i];
    const r = bag[key] || (bag[key] = { kiss: kiss, dir: dirAt[i], n: 0, r5: [], r10: [], r20: [], mae10: [], cont: [] });
    r.n++;
    if ((i - 60) % STEP === 0) r.nInd = (r.nInd || 0) + 1;
    const sign = dirAt[i] === "up" ? 1 : -1;
    for (const h of [5, 10, 20]) {
      const j = i + h;
      if (j < n) r["r" + h].push((closes[j] - closes[i]) / closes[i] * 100 * sign);
    }
    let mae = 0, ext = 0;
    for (let j = i + 1; j <= Math.min(i + 10, n - 1); j++) {
      const d = (closes[j] - closes[i]) / closes[i] * 100 * sign;
      if (d < mae) mae = d;
      if (d > ext) ext = d;
    }
    r.mae10.push(mae);
    /* 延续：10 根内顺笔方向至少再走 1%（不只是没回头）——区分「飞吻延续」与「湿吻磨」 */
    r.cont.push(ext >= 1 ? 1 : 0);
  }
  const med = a => {
    if (!a || !a.length) return null;
    const b = a.slice().sort((x, y) => x - y), k = Math.floor(b.length / 2);
    return round4(b.length % 2 ? b[k] : (b[k - 1] + b[k]) / 2);
  };
  const rows = Object.keys(bag).map(k => {
    const r = bag[k];
    return { kiss: r.kiss, dir: r.dir, n: r.n, nInd: r.nInd || 0,
      ret5: med(r.r5), ret10: med(r.r10), ret20: med(r.r20), mae10: med(r.mae10),
      win10: r.r10.length ? round4(r.r10.filter(x => x > 0).length / r.r10.length) : null,
      cont10: r.cont.length ? round4(r.cont.reduce((a, b) => a + b, 0) / r.cont.length) : null,
      thin: r.n < 5 };
  });
  rows.sort((a, b) => b.n - a.n);
  return { available: rows.length > 0, rows: rows, bars: n - 60,
    note: "逐根状态统计：入场价取当根收盘，方向取该根所在笔，持有 5/10/20 根看中位涨跌幅、"
      + "10 根内最大逆向幅度、顺笔再走 1% 的延续率与胜率；n 是根数、nInd 是每 10 根取一个起点的样本数，两者差一个量级即说明重叠严重，只能与本标的其它档对照，"
      + "不能读成概率；未用任何未来数据。",
    src: "原文第11-15课均线系统 + 本标的逐根状态自证（工程口径）" };
}

/* ---------------- 背驰 ---------------- */
// v353.0：段内 MACD 面积（与 iterDivergencePairs 同口径），供盘整背驰判定复用
function histArea(pen, hist, dir) {
  const seg = hist.slice(pen.raw_start_idx, pen.raw_end_idx + 1);
  if (dir === "up") return seg.reduce((s, h) => s + Math.max(0, h), 0);
  return seg.reduce((s, h) => s + Math.max(0, -h), 0);
}
/* v1.60.34 原文（第24课 L1905-1907）：判"柱子伸长的力度变慢"。取该段同侧柱的绝对值序列，
   峰值 vs 最后 3 根均值；比值 ≤ 0.8 视为变慢（80% 是工程刻度，不是原文给的数）。
   原文没给具体比例，只给了"力度变慢"这个定性，所以这里把两个原始量都落盘，
   让阈值可以事后审计、不必信这个 0.8。 */
function histShrink(pen, hist, dir) {
  const seg = hist.slice(pen.raw_start_idx, pen.raw_end_idx + 1);
  const side = seg.map(h => (dir === "up" ? Math.max(0, h) : Math.max(0, -h))).filter(v => v > 0);
  if (side.length < 3) return { peak: null, tail: null, slowing: false, n: side.length };
  const peak = Math.max(...side);
  const tailArr = side.slice(-3);
  const tail = tailArr.reduce((a, b) => a + b, 0) / tailArr.length;
  return { peak: round4(peak), tail: round4(tail), slowing: peak > 1e-9 && tail <= peak * 0.8 + 1e-12, n: side.length };
}
/* v1.60.232 性能：原实现每对候选都 pivots.filter + hist.slice + reduce，15 分钟十年数据
   （26,768 根 / 735 笔）实测一次 analyze 171 秒；30 分钟 13,384 根 53 秒。
   这里只做等价改写：与 j 无关的量（最后中枢、离开判定、effLeaving、回零轴窗口、面积外推）
   提到 i 层；面积/量/收盘和改前缀和；DIF 极值与均值按笔缓存。
   判据、门限、输出字段与顺序逐项不变，A/B 全等比对见 tools\_v232_ab.js。 */
function _pfx(arr, f) {
  const n = arr.length, out = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) out[i + 1] = out[i] + f(arr[i]);
  return out;
}
function _rangeSum(p, lo, hi) {
  if (!p) return 0;
  lo = Math.max(0, lo); hi = Math.min(p.length - 2, hi);
  if (hi < lo) return 0;
  return p[hi + 1] - p[lo];
}
function iterDivergencePairs(pens, pivots, hist, macdRatio, dif, dea, close, slowRatio, vols) {
  const out = [];
  const N = pens.length;
  if (!N) return out;
  const posH = hist ? _pfx(hist, h => Math.max(0, h)) : null;
  const negH = hist ? _pfx(hist, h => Math.max(0, -h)) : null;
  const pVol = (vols && vols.length) ? _pfx(vols, v => (v > 0 ? v : 0)) : null;
  /* 每笔 DIF 极值/均值：等价于原实现对 (b,c) 切片后 Math.max/avg，但只算一遍 */
  const penMax = [], penMin = [], penAvg = [];
  if (dif) {
    for (let k = 0; k < N; k++) {
      const lo = Math.max(0, pens[k].raw_start_idx), hi = Math.min(dif.length - 1, pens[k].raw_end_idx);
      let mx = -Infinity, mn = Infinity, sum = 0, cnt = 0;
      for (let x = lo; x <= hi; x++) { const v = dif[x]; if (v > mx) mx = v; if (v < mn) mn = v; sum += v; cnt += 1; }
      penMax.push(cnt ? mx : -Infinity); penMin.push(cnt ? mn : Infinity); penAvg.push(cnt ? sum / cnt : 0);
    }
  }
  /* v1.60.235：笔级候选此前缺 area_ratio 与 dif_cross_b/c 三个自白字段（段口径有、笔口径没有），
     页面与 84 份真实数据的逐候选断言都取不到值。补上与段口径同义的算术。 */
  const crossOfPen = function (pn) {
    if (!dif) return false;
    const lo = Math.max(0, pn.raw_start_idx), hi = Math.min(dif.length - 1, pn.raw_end_idx);
    let pos = 0, neg = 0;
    for (let x = lo; x <= hi; x++) { const v = dif[x]; if (v > 0) pos++; else if (v < 0) neg++; }
    return pos > 0 && neg > 0;
  };
  const pv = pivots || [];
  const pStarts = pv.map(p => p.pen_start);
  const countLE = function (x) {
    let lo = 0, hi = pStarts.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (pStarts[m] <= x) lo = m + 1; else hi = m; }
    return lo;
  };
  /* prevPivots 的最后一个：pen_end < i，随 i 单调，扫一遍即可 */
  const prevOf = new Array(N);
  let pk = -1;
  for (let i = 0; i < N; i++) {
    while (pk + 1 < pv.length && pv[pk + 1].pen_end < i) pk += 1;
    prevOf[i] = pk >= 0 ? pv[pk] : null;
  }
  /* v1.60.236：pivotedBy[i] = 含第 i 笔的中枢下标（-1 表示不是任何中枢的构成笔）。
     原文 c 是「离开」中枢的段；若这一笔已被后一座中枢吸收成构成笔，它就是中枢震荡里的一段，
     不能再当离开段去比力度。 */
  const pivotedBy = new Array(N).fill(-1);
  for (let z = 0; z < pv.length; z++) {
    for (let q = pv[z].pen_start; q <= pv[z].pen_end && q < N; q++) pivotedBy[q] = z;
  }
  for (let i = N - 1; i >= 0; i--) {
    const c = pens[i];
    const ci = countLE(i);
    /* v1.60.235 修掉笔口径背驰彻底失效：旧门是「c.pen_start > 中枢pen_end」+「整笔在 ZG 外（c.low > ZG）」。
       这道「整笔在外」是 v225 拿 v232 之前那批列序错乱的日线得出来的结论，当时把 601398 日线 2019-04-17
       这笔真突破误判成「刺针」；v232 按真实列序重排后，离开笔几乎都从中枢内部起笔（c.low < ZG），
       于是 80 份真实数据笔级候选恒为 0 —— 整条笔口径背驰/一二级买卖点成了死代码。
       现按原文第 17/24 课：离开段 = 中枢封盘之后第一段同向、且极值越出 ZG（向下则跌破 ZD）；
       是否真离开由既有 effLeaving/strongLeaving（收盘价在中枢外的根数、越界幅度）把关，不再自加「整笔在外」。 */
    const lastB = prevOf[i];
    if (!lastB) continue;
    const dir = c.dir;
    /* v1.60.236：c 必须是离开 lastB 的那一段。允许它是下一中枢的进入笔（原文 b 同段），
       但不能是更里面的构成笔 —— 那是中枢震荡内部的一段，不是离开段。 */
    if (pivotedBy[i] >= 0 && i > pv[pivotedBy[i]].pen_start) continue;
    if (dir === "up" ? !(c.high > lastB.ZG) : !(c.low < lastB.ZD)) continue;
    const posC = _rangeSum(posH, c.raw_start_idx, c.raw_end_idx);
    const negC = _rangeSum(negH, c.raw_start_idx, c.raw_end_idx);
    const areaC = dir === "up" ? posC : negC;
    const lenC = c.raw_end_idx - c.raw_start_idx + 1;
    const leaving = (dir === "up") ? (c.high > lastB.ZG) : (c.low < lastB.ZD);
    const hPiv = Math.max(1e-9, lastB.ZG - lastB.ZD);
    const over = (dir === "up") ? (c.high - lastB.ZG) : (lastB.ZD - c.low);
    const strongLeaving = (over / hPiv) >= 0.01;
    let effLeaving = leaving;
    if (leaving && close != null) {
      const lo = Math.max(0, c.raw_start_idx), hi = Math.min(close.length - 1, c.raw_end_idx);
      let cnt = 0, cntDn = 0;
      for (let x = lo; x <= hi; x++) {
        if (dir === "up" && close[x] > lastB.ZG) cnt += 1;
        if (dir === "down" && close[x] < lastB.ZD) cntDn += 1;
      }
      effLeaving = (dir === "up") ? (cnt >= 3) : (cntDn >= 3);
    }
    /* 回零轴窗口只看 c 之前的最后中枢，与 j 无关 */
    let zeroRetrace = true;
    if (dif != null && dea != null && close != null) {
      const pz = prevOf[i];
      if (pz) {
        const plo = pens[pz.pen_start].raw_start_idx;
        const phi = pens[pz.pen_end].raw_end_idx;
        if (phi < dif.length && phi < close.length) {
          const cntC = phi - plo + 1;
          let avgClose = 0;
          for (let x = plo; x <= phi; x++) avgClose += close[x];
          avgClose = cntC > 0 ? avgClose / cntC : 0;
          let maxDist = 0;
          for (let x = plo; x <= phi; x++) {
            const d = Math.max(Math.abs(dif[x]), Math.abs(dea[x]));
            if (d > maxDist) maxDist = d;
          }
          let crossed = false, prevVal = null;
          for (let x = plo; x <= phi; x++) {
            const v = dif[x] - dea[x];
            if (prevVal !== null && v * prevVal < 0) { crossed = true; break; }
            prevVal = v;
          }
          zeroRetrace = (avgClose > 0 && (maxDist / avgClose <= 0.03 || crossed));
        } else { zeroRetrace = false; }
      } else { zeroRetrace = false; }
    }
    const isLiveC = (i === N - 1);
    const shrink = isLiveC ? histShrink(c, hist, dir) : null;
    const estApplied = !!(shrink && shrink.slowing);
    const areaCEst = estApplied ? round4(areaC * 2) : null;
    const areaCmp = estApplied ? areaCEst : areaC;
    let priorCntCache = null, priorList = null;
    let priorLevelStop = 0;   /* v1.60.449：同向累计是否因跨级别而中断（1=是） */
    /* v1.60.236 原文校核：b 必须是「进入 lastB 的同向笔」。
       原文 a+A+b+B+c 里 b、c 是同向离开段，b 离开 A 之后就是进入 B 的那一段（同一段）；
       盘整背驰 a+B+c 比的是「进入中枢的同方向段 a」与离开段 c —— 两条口径都锚在这同一笔上。
       旧实现从 i-2 往前取任意同向笔，实测 5,680/5,690 个候选取的都不是进入笔（常取到中枢内部那笔或更早的笔），
       等于把比较对象换掉了：601398 日线 2019-04-17 旧版拿中枢内部笔 35 号与离开笔 39 号比，修正后应为 31 号进入笔。 */
    const _lb = prevOf[i];
    if (!_lb) continue;
    let enterB = -1;
    for (let q = _lb.pen_start - 1; q >= 0; q--) { if (pens[q].dir === dir) { enterB = q; break; } }
    if (enterB < 0) continue;
    for (let j = enterB, jEnd = enterB; j >= jEnd; j--) {
      const b = pens[j];
      if (b.dir !== dir) continue;
      const cj = countLE(j);
      const nBetween = ci - cj;
      if (nBetween === 0) continue;
      const posB = _rangeSum(posH, b.raw_start_idx, b.raw_end_idx);
      const negB = _rangeSum(negH, b.raw_start_idx, b.raw_end_idx);
      const areaB = dir === "up" ? posB : negB;
      const sideB = areaB > 1e-9;
      const sideC = areaC > 1e-9;
      const incomparable = !sideB ? "b" : (!sideC ? "c" : null);
      let sameSide = sideB && sideC;
      const sideDominant = (dir === "up" ? posB > negB : negB > posB)
                        && (dir === "up" ? posC > negC : negC > posC);
      let difSide = true;
      if (dif !== null && dif !== undefined) {
        const aB = penAvg[j], aC = penAvg[i];
        difSide = (aB > 0) === (aC > 0) && Math.abs(aB) > 1e-9 && Math.abs(aC) > 1e-9;
        if (!difSide) sameSide = false;
      }
      const moveB = b.high - b.low, moveC = c.high - c.low;
      const lenB = b.raw_end_idx - b.raw_start_idx + 1;
      const spdB = (lenB > 0) ? (moveB / lenB) : null;
      const spdC = (lenC > 0) ? (moveC / lenC) : null;
      const speedRatio = (spdB && spdC) ? (spdC / spdB) : null;
      const newExtreme = (dir === "up") ? (c.high > b.high) : (c.low < b.low);
      let difConfirm = true;
      if (dif !== null && dif !== undefined) {
        difConfirm = (dir === "up") ? (penMax[i] < penMax[j]) : (penMin[i] > penMin[j]);
      }
      const ampOkP = moveC <= moveB * 1.05;
      const weakened = (areaCmp < areaB) && newExtreme && difConfirm;
      const rawWeakened = (areaC < areaB) && newExtreme && difConfirm;
      let volBP = null, volCP = null;
      if (pVol) {
        const a1 = _rangeSum(pVol, b.raw_start_idx, b.raw_end_idx);
        const a2 = _rangeSum(pVol, c.raw_start_idx, c.raw_end_idx);
        volBP = a1 > 0 ? a1 : null; volCP = a2 > 0 ? a2 : null;
      }
      const volOkP = (volBP && volCP) ? (volCP / volBP < 1) : null;
      let strongP = false;
      if (priorCntCache === null) {
        priorList = pv.filter(p => p.pen_start <= i);
        priorCntCache = priorList.length;
        priorLevelStop = 0;
        if (priorList.length) {
          /* v1.60.451：本级趋势链只认本级别与升级枢；次级别枢（-1）不作同级别证据（开关 window.__mainOnlyPiv） */
          const chainList = (typeof window === "undefined" || window.__mainOnlyPiv !== false) ? priorList.filter(p => pivLevelOf(p) >= 0) : priorList;
          if (!chainList.length) { priorLevelStop = 1; }
          let run = 1;
          const _lvLast = chainList.length ? pivLevelOf(chainList[chainList.length - 1]) : 0;
          for (let k = chainList.length - 1; k > 0; k--) {
            const a_ = chainList[k - 1], b_ = chainList[k];
            /* v1.60.449：跨级别的「一高一低」不是同向，直接停在这里，并记下停因 */
            if (!pivSameLevel(a_, b_) || pivLevelOf(b_) !== _lvLast) { priorLevelStop = 1; break; }
            if (dir === "down" && b_.ZG < a_.ZD) run += 1;
            else if (dir === "up" && b_.ZD > a_.ZG) run += 1;
            else break;
          }
          priorCntCache = run;
        }
      }
      let levelGap = null;
      if (priorList.length >= 3) {
        const bl = priorList[priorList.length - 1].level_offset,
              al = priorList[priorList.length - 2].level_offset,
              cl = priorList[priorList.length - 3].level_offset;
        levelGap = bl - Math.max(al, cl);
      }
      const leavingGrade = !leaving ? "none" : (effLeaving ? "confirmed" : (strongLeaving ? "weak" : "none"));
      const weakenedAll = weakened && leaving && (effLeaving || strongLeaving) && sameSide;
      /* v1.60.235：strong 必须建立在 weakenedAll 之上（旧版用 raw weakened，实测 synth_up_sell 出现 strong=true / weakened=false 的自相矛盾） */
      strongP = !!(weakenedAll && areaCmp < areaB * macdRatio && ampOkP && volOkP !== false);
      const provisional = !!(weakenedAll && estApplied);
      const isTrend = priorCntCache >= 2 && leaving;
      let scope = isTrend ? "趋势背驰" : "盘整背驰";
      let signal;
      if (weakenedAll && sameSide) {
        signal = (c.dir === "up") ? "顶背驰候选" : "底背驰候选";
        scope += "（候选）";
        if (provisional) scope += "·提前判";
      } else {
        signal = incomparable ? "面积不可比" : "力度观察";
        scope += incomparable ? "（不可比）" : "（观察）";
      }
      out.push({
        b_pen: j, c_pen: i, dir: c.dir,
        area_b: round4(areaB), area_c: round4(areaC),
        /* v1.60.235：面积比与跨轴自白补齐，口径同段级（area_ratio = 比较面积 / 进入段面积） */
        area_ratio: (areaB > 1e-9) ? round4(areaCmp / areaB) : null,
        dif_cross_b: crossOfPen(b), dif_cross_c: crossOfPen(c),
        area_c_est: areaCEst, est_applied: estApplied, provisional: provisional,
        area_c_cmp: round4(areaCmp),
        shrink_peak: shrink ? shrink.peak : null, shrink_tail: shrink ? shrink.tail : null,
        shrink_slowing: shrink ? shrink.slowing : false,
        move_b: round4(moveB), move_c: round4(moveC),
        len_b: lenB, len_c: lenC, len_ratio: (lenB > 0 ? round4(lenC / lenB) : null),
        spd_b: (spdB === null ? null : round4(spdB)), spd_c: (spdC === null ? null : round4(spdC)),
        speed_ratio: (speedRatio === null ? null : round4(speedRatio)),
        same_side: sameSide, side_dominant: sideDominant, weakened: weakenedAll, raw_weakened: rawWeakened,
        strong: strongP, amp_ok: ampOkP,
        vol_b: volBP === null ? null : Math.round(volBP), vol_c: volCP === null ? null : Math.round(volCP),
        vol_ratio: (volBP && volCP) ? round4(volCP / volBP) : null, vol_ok: volOkP, leaving: leaving,
        incomparable: incomparable,
        dif_side: difSide, eff_leaving: effLeaving, strong_leaving: strongLeaving,
        leaving_grade: leavingGrade, dif_confirm: difConfirm, zero_retrace: zeroRetrace,
        new_extreme: newExtreme,
        scope: scope, signal: signal, n_pivots_between: nBetween,
        n_pivots_prior: priorCntCache, level_gap: levelGap,
        level_filtered: priorLevelStop === 1
      });
      break;
    }
  }
  return out;
}
/* v1.60.35 缠师回复（阿娇回复整理）：「盘整背驰，在中枢震荡中，可以转折。在中枢离开，就会转 3 买继续。
   离开的力度不够怎么能离开」。抽成独立函数，便于断言直接校验两端文案，也便于 Python 侧对齐同一口径。 */
function parkNoteOf(scope, leaving) {
  if (!/盘整背驰/.test(String(scope == null ? "" : scope))) return null;
  return leaving
    ? "盘整背驰出现在离开中枢的那一段：按缠师回复「在中枢离开，就会转 3 买继续」，此处不作转折依据，按第三类买卖点继续原方向处理"
    : "盘整背驰出现在中枢震荡中：按缠师回复「中枢震荡中的背驰，可以转折」，按中枢区间高抛低吸，回中枢即转折";
}

/* ---------------- v1.60.226 段口径背驰 ----------------
   原文：背驰是「走势段」之间的力度比较（第 24 课），而主口径中枢由次级别走势段（=本实现的一段）构成。
   v1.60.225 及以前用「笔」去比「段中枢」的进入/离开段，等于拿次次级别的段去比次级别的中枢——
   口径混用，会把中枢延伸期里的一根刺针算成本级别背驰（601398 日线 2019-04-17 即此）。
   本函数只比完整的段：进入段 = 中枢开始前最后一段同向；离开段 = 中枢结束后第一段同向且越出 ZG/ZD。
   面积按整段的原始 K 区间取（不是段内最后一笔），长度/速度同口径。 */
function segSpanOf(seg, pens) {
  let lo = Infinity, hi = -Infinity;
  for (let i = seg.start_pen; i <= seg.end_pen; i++) {
    lo = Math.min(lo, pens[i].raw_start_idx);
    hi = Math.max(hi, pens[i].raw_end_idx);
  }
  return [lo, hi];
}
function segExtremePen(seg, pens, dir) {
  let best = seg.start_pen, bv = dir === "up" ? -Infinity : Infinity;
  for (let i = seg.start_pen; i <= seg.end_pen; i++) {
    const v = dir === "up" ? pens[i].high : pens[i].low;
    if (dir === "up" ? v > bv : v < bv) { bv = v; best = i; }
  }
  return best;
}
function segDivCandidates(segs, pivotsSeg, pens, hist, macdRatio, dif, dea, close, vols) {
  const out = [];
  if (!segs || !segs.length || !pivotsSeg || !pivotsSeg.length) return out;
  const areaOf = (seg, dir) => {
    const [lo, hi] = segSpanOf(seg, pens);
    let a = 0;
    for (let k = lo; k <= hi; k++) a += dir === "up" ? Math.max(0, hist[k] || 0) : Math.max(0, -(hist[k] || 0));
    return a;
  };
  const difMax = (seg, dir) => {
    const [lo, hi] = segSpanOf(seg, pens);
    let m = dir === "up" ? -Infinity : Infinity;
    for (let k = lo; k <= hi; k++) { const v = dif[k]; if (dir === "up") m = Math.max(m, v); else m = Math.min(m, v); }
    return m;
  };
  /* v1.60.228 起：这个函数只做自白（dif_cross_b/c），不参与判决。
     早先试过「段内不许跨轴」，实测把 601398 30分钟 的正常回抽段整段否掉，属加严过度，已回退。 */
  const difSpan = (seg) => {
    const [lo, hi] = segSpanOf(seg, pens);
    let pos = 0, neg = 0;
    for (let k = lo; k <= hi; k++) { const v = dif[k]; if (v > 0) pos++; else if (v < 0) neg++; }
    return { pos: pos, neg: neg, cross: pos > 0 && neg > 0 };
  };
  /* v1.60.228 原文辅助项：c 段成交量萎缩。缺量（vols 为空或全 0）时不下结论，记 null。 */
  const volOf = (seg) => {
    if (!vols || !vols.length) return null;
    const [lo, hi] = segSpanOf(seg, pens);
    let v = 0, any = false;
    for (let k = lo; k <= hi; k++) { const x = vols[k]; if (x > 0) { v += x; any = true; } }
    return any ? v : null;
  };
  for (let pi = 0; pi < pivotsSeg.length; pi++) {
    const B = pivotsSeg[pi];
    if (B.seg_end == null || !pens[B.pen_start] || !pens[B.pen_end]) continue;
    for (const dir of ["up", "down"]) {
      let ci = -1;
      for (let i = 0; i < segs.length; i++) if (segs[i].start_pen > B.pen_end && segs[i].dir === dir) { ci = i; break; }
      if (ci < 0) continue;
      const c = segs[ci];
      const leaving = dir === "up" ? c.high > B.ZG : c.low < B.ZD;
      if (!leaving) continue;
      let bi = -1;
      for (let i = 0; i < segs.length; i++) if (segs[i].end_pen < B.pen_start && segs[i].dir === dir) bi = i;
      if (bi < 0) continue;
      const b = segs[bi];
      const areaB = areaOf(b, dir), areaC = areaOf(c, dir);
      if (!(areaB > 1e-9) || !(areaC > 1e-9)) continue;
      const newExtreme = dir === "up" ? c.high > b.high : c.low < b.low;
      const difConfirm = dir === "up" ? difMax(c, dir) < difMax(b, dir) : difMax(c, dir) > difMax(b, dir);
      const moveB = b.high - b.low, moveC = c.high - c.low;
      const [loB, hiB] = segSpanOf(b, pens), [loC, hiC] = segSpanOf(c, pens);
      const lenB = hiB - loB + 1, lenC = hiC - loC + 1;
      const spdB = lenB > 0 ? moveB / lenB : null, spdC = lenC > 0 ? moveC / lenC : null;
      /* 黄白线须回抽过零轴附近或出现过一次金叉/死叉——与笔级同一条原文判据 */
      let zeroRetrace = true;
      if (dif != null && dea != null && close != null) {
        const plo = pens[B.pen_start].raw_start_idx, phi = pens[B.pen_end].raw_end_idx;
        if (phi < dif.length && phi < close.length) {
          const closesSeg = close.slice(plo, phi + 1);
          const avgClose = closesSeg.length ? closesSeg.reduce((x, y) => x + y, 0) / closesSeg.length : 0;
          let maxDist = 0;
          for (let x = plo; x <= phi; x++) maxDist = Math.max(maxDist, Math.abs(dif[x]), Math.abs(dea[x]));
          let crossed = false, prevVal = null;
          for (let x = plo; x <= phi; x++) {
            const v = dif[x] - dea[x];
            if (prevVal !== null && v * prevVal < 0) { crossed = true; break; }
            prevVal = v;
          }
          zeroRetrace = avgClose > 0 && (maxDist / avgClose <= 0.03 || crossed);
        } else zeroRetrace = false;
      } else zeroRetrace = false;
      /* 前方依次同向中枢数：>=2 才算趋势背驰，否则盘整背驰（只能出二类） */
      const prior = pivotsSeg.filter(p => p.seg_start <= ci);
      let priorCnt = prior.length;
      let segLevelStop = 0;
      /* v1.60.451：段口径同样只让本级别及以上枢进趋势链 */
      const chainSeg = (typeof window === "undefined" || window.__mainOnlyPiv !== false) ? prior.filter(p => pivLevelOf(p) >= 0) : prior;
      if (chainSeg.length) {
        let run = 1;
        const _lvLast = pivLevelOf(chainSeg[chainSeg.length - 1]);
        for (let k = chainSeg.length - 1; k > 0; k--) {
          const a_ = chainSeg[k - 1], bb = chainSeg[k];
          /* v1.60.449：跨级别不比区间高低（同笔口径） */
          if (!pivSameLevel(a_, bb) || pivLevelOf(bb) !== _lvLast) { segLevelStop = 1; break; }
          if (dir === "down" && bb.ZG < a_.ZD) run += 1;
          else if (dir === "up" && bb.ZD > a_.ZG) run += 1;
          else break;
        }
        priorCnt = run;
      }
      /* v1.60.227 按原文（动力学第四节《背驰与盘整背驰》）重写力度门，只留三条原文判据：
         ① c 段 MACD 柱面积 < b 段同向面积（原文：比面积，不比单根柱）；
         ② c 段 DIF 不创新高 / 不创新低（原文：黄白线不能跟着创新高/新低）；
         ③ 两段黄白线与柱面积在 0 轴同一侧（原文明确「都在上面或下面，不存在黄白线回拉问题」）。
         旧版的 0.7 面积阈值、幅度 1.05 门、回零轴/金叉死叉门都是自加门槛，与原文冲突：
         原文只要「后一段力度小于前一段」，没有倍数；回零轴是盘整背驰与次级别回抽的语境，不是趋势背驰的门。
         这三项降级为 strong（强度分级）与 amp_ok / zero_retrace（自白），一律不参与 weakened 判决。 */
      const dsB = difSpan(b), dsC = difSpan(c);
      /* v1.60.228 结论：原文的「同侧」是「两段的黄白线与柱面积不做跨轴比较」，
         判据落在两段的 DIF 极值符号上；段内是否短暂穿轴只作自白（dif_cross_b/c），不参与判决。
         早先试过「整段不许跨轴」，实测把 601398 30分钟 这种正常回抽段整段否掉，属于加严过度。 */
      const sameSide = (dir === "up"
        ? (difMax(b, dir) > 0 && difMax(c, dir) > 0)
        : (difMax(b, dir) < 0 && difMax(c, dir) < 0));
      const volB = volOf(b), volC = volOf(c);
      const volRatio = (volB && volC) ? (volC / volB) : null;
      const volOk = (volRatio === null) ? null : (volRatio < 1);   /* 原文辅助：后一段量缩 */
      const areaRatio = areaB > 0 ? areaC / areaB : null;
      const ampOk = moveC <= moveB * 1.05;   /* 原文辅助项：c 段幅度小于 b 段，只记不判 */
      const weakened = (areaC < areaB) && newExtreme && difConfirm && sameSide;
      /* 强弱是「已成立之后」的分级：0.7 只用来区分强/弱背驰，永远不能把不成立的候选抬成成立 */
      const strong = !!(weakened && areaRatio !== null && areaRatio <= macdRatio && ampOk && volOk !== false);
      out.push({
        b_pen: segExtremePen(b, pens, dir), c_pen: segExtremePen(c, pens, dir),
        dir: dir, b_seg: bi, c_seg: ci, basis: "seg",
        area_b: round4(areaB), area_c: round4(areaC),
        len_b: lenB, len_c: lenC, len_ratio: round4(lenC / lenB),
        spd_b: spdB === null ? null : round4(spdB), spd_c: spdC === null ? null : round4(spdC),
        speed_ratio: (spdB && spdC) ? round4(spdC / spdB) : null,
        weakened: weakened, raw_weakened: weakened, same_side: sameSide, strong: strong,
        amp_ok: ampOk, area_ratio: (areaRatio === null ? null : round4(areaRatio)),
        vol_b: volB === null ? null : Math.round(volB), vol_c: volC === null ? null : Math.round(volC),
        vol_ratio: volRatio === null ? null : round4(volRatio), vol_ok: volOk,
        dif_cross_b: dsB.cross, dif_cross_c: dsC.cross, provisional: false,
        leaving: leaving, dif_confirm: difConfirm, new_extreme: newExtreme, zero_retrace: zeroRetrace,
        scope: (priorCnt >= 2 ? "趋势背驰" : "盘整背驰") + "（本级别·段口径，前方 " + priorCnt + " 个同向中枢）",
        n_pivots_prior: priorCnt, n_pivots_between: 1, level_gap: null,
        level_filtered: segLevelStop === 1
      });
    }
  }
  return out;
}

function findDivergence(pens, pivots, hist, macdRatio, dif, dea, close, slowRatio, candsOverride) {
  /* v1.60.226：candsOverride = 段口径候选；只有它为空且调用方明确要求回退时才用笔级 */
  const cands = candsOverride || iterDivergencePairs(pens, pivots, hist, macdRatio, dif, dea, close, slowRatio);
  /* v1.60.38 对比审计：iterDivergencePairs 的产出顺序是「c 段由新到旧」，
     故本函数的第一个命中即**结构上最近**的背驰（原文第 24 课的背驰是当下判断），
     语义是对的，不需要改成取最后一个（那样会取到最旧的一段，反而失真）。
     与 Python 参考引擎仍存在的方向差，根因在门禁条件差异（见本版报告），不在此处。 */
  for (const c of cands) {
    /* v1.60.34：提前判档也允许成为结论，但必须带 provisional=true 透传给结论层与页面，
       否则用户无法区分"已经走完的背驰"和"靠面积外推先判的背驰"。 */
    if (!((c.weakened && c.same_side) || c.provisional)) continue;
    /* v1.60.16：候选项只有 b_pen/c_pen 与力度字段，结论层必须补出「背驰点在哪」，
       否则页面只能显示面积比、门禁也没法校验 A4 背驰位置（顶背驰须在中枢上方）。 */
    const pen = pens[c.c_pen];
    return Object.assign({}, c, {
      type: c.dir === "up" ? "top" : "bottom",
      price: round4(c.dir === "up" ? pen.high : pen.low),
      date: pen.end_date, pen_idx: c.c_pen,
      /* v1.60.35：末笔按原文尚未被反向笔确认（阿娇回复：只是一笔，要等后面走出来才能确定）。
         背驰若落在末笔上，必须把这个前提带出去，否则"提前判"会被当成已确认。 */
      pen_confirmed: pen.confirmed !== false,
      ratio: c.area_b > 0 ? round4(c.area_c / c.area_b) : null,
      /* v1.60.35 缠师回复（阿娇回复整理）：「盘整背驰，在中枢震荡中，可以转折；在中枢离开，就会转 3 买继续」。
         这句把盘整背驰的用法讲死了——离开段出现盘整背驰不是转折信号，是「三买后继续」的前兆。
         旧版只说「不构成第一类买卖点」，没说接下来按什么操作，等于把这条回复丢了。 */
      /* v1.60.124：力度两口径对照。判决仍以面积阈值为准（原文/讲义都没给长度阈值），
         长度只作为「这个结论是不是只靠面积得来的」的自白，不允许它单独改变 weakened。 */
      force: (function () {
        const ar = (c.area_b > 0) ? c.area_c / c.area_b : null;
        const lr = (c.len_ratio === undefined) ? null : c.len_ratio;
        let verdict, note;
        if (ar === null || lr === null) {
          verdict = "cannot_evaluate"; note = "面积或长度缺一项，力度无法按两口径对照";
        } else if (ar < 1 && lr <= 1.0) {
          verdict = "both_weakened"; note = "面积小于前一段、长度也不更长，两口径一致认为力度衰减（原文口径，不设倍数阈值）";
        } else if (ar < 1 && lr > 1.0) {
          verdict = "area_only"; note = "面积小于前一段，但这一段比前一段更长——正是讲义提醒的「幅度大而柱体矮」；原文只认面积，故仍算力度衰减，但只标弱档";
        } else if (ar >= 1 && lr < (Number(slowRatio) || 0.8)) {
          verdict = "length_only"; note = "段明显变短但面积没缩，长度口径会误判为衰减、面积口径不认";
        } else {
          verdict = "no_weaken"; note = "两口径都不认衰减";
        }
        /* v1.60.126：补第三个口径——速度。讲义原文「力度 = 长度与速度的结合」，v1.60.124 只补了长度。
           速度比 = (moveC/lenC) / (moveB/lenB)，即「每根 K 走多远」。同样只作自白，不改判决。
           `speed_view` 只描述这一段的快慢，不承担任何"是/不是背驰"的结论。 */
        const sr = (c.speed_ratio === undefined) ? null : c.speed_ratio;
        let speedView, speedNote;
        if (sr === null) {
          speedView = "cannot_evaluate"; speedNote = "速度比算不出来（幅度或长度为 0）";
        } else if (sr > 1.1) {
          speedView = "speed_faster";
          speedNote = "这一段每根 K 走得比前一段更快（速度比 " + sr + "）——面积缩了，但下跌/上涨本身并不慢";
        } else if (sr < 0.9) {
          speedView = "speed_slower";
          speedNote = "这一段每根 K 走得比前一段更慢（速度比 " + sr + "），与力度衰减同向";
        } else {
          speedView = "speed_flat"; speedNote = "速度比接近 1，快慢没有明显变化（速度比 " + sr + "）";
        }
        /* 三口径不自洽的格子单独点出来：面积+长度都缩、速度反而更快，是最容易被一句「力度衰减」盖过去的一类。 */
        const threeWay = (verdict === "both_weakened" && speedView === "speed_faster")
          ? "area_len_weaken_speed_faster"
          : (verdict === "both_weakened" ? "consistent" : "area_gate_not_passed");
        return { area_ratio: (ar === null ? null : round4(ar)), len_ratio: lr,
          vol_ratio: (c.vol_ratio === undefined ? null : c.vol_ratio),
          vol_ok: (c.vol_ok === undefined ? null : c.vol_ok),
          vol_note: (c.vol_ratio === null || c.vol_ratio === undefined)
            ? "无成交量数据，量能辅助项不做判断"
            : (c.vol_ok ? "后一段成交量小于前一段（原文辅助项同向：量缩支持力度衰减）"
                        : "后一段成交量反而放大（原文辅助项相反：量增不支持力度衰减，但按原文它只是辅助，不改判决）"),
          len_b: c.len_b, len_c: c.len_c, area_threshold: 1, strong_line: macdRatio, verdict: verdict, note: note,
          spd_b: (c.spd_b === undefined ? null : c.spd_b), spd_c: (c.spd_c === undefined ? null : c.spd_c),
          speed_ratio: sr, speed_view: speedView, speed_note: speedNote, three_way: threeWay,
          caliber: "原文（动力学第四节）：力度比较 = c 段 MACD 柱面积 < b 段同向面积 + DIF 不创新高/新低 + 两段同侧；面积从严小于，没有倍数阈值（旧版 0.7 是本实现自加，v1.60.227 已降为强弱分级）。长度、速度、幅度三项照报，但是自白，不参与 weakened 判决" };
      })(),
      park_note: parkNoteOf(c.scope, c.leaving)
    });
  }
  return null;
}

/* ---------------- 第 29 课 背驰-转折定理：背驰后的三种演化 ----------------
   原文（缠108课原版.pdf L2483-2513 / L2515-2523 / L2562-2566）：
     定理：某级别趋势的背驰将导致 ①该趋势最后一个中枢的级别扩展、②该级别更大级别的盘整、③该级别以上级别的反趋势。
     判别：看背驰后第一波（次级别走势，在本级别图上即一笔/一段）是否重新回到最后一个中枢区间。
       - 只触及 DD（下跌）/ GG（上涨）而未进中枢区间 → ①最弱反弹，最后中枢升级为更大级别
       - 连 DD/GG 都触及不到 → 原文：等于该方向又成一个新中枢，与"这是最后中枢"矛盾 → 结论是该中枢不是最后一个（v1.60.116 移除旧版误加的操作口径"基本不考虑"）
       - 回到中枢区间 → ②或③；②③凭突破后是否形成第三类买点/卖点区分（形成→③反趋势，否则→②盘整）
     原文补充：②的盘整中枢级别一定大于原趋势中枢（"5 分钟下跌后的盘整至少是 30 分钟"）。 */
/* ---------------- v1.60.35 第 29 课的判别级别：次级别第一次反向走势 ----------------
   回退到「本级别一笔」的做法在级别上是错的：原文要的是「前趋势最后一个中枢级别的次级别走势」。
   例：日线下跌背驰 → 看 30 分钟级别的第一次向上走势（30 分钟通常已走 3 笔成段），而不是日线那
   一根反向笔。取连续同向的次级别笔的极值区间作为这次反向走势的幅度，其后第一条同向笔作为回抽。 */
function lowerFirstReverse(lower, dir, fromDate) {
  if (!lower || !lower.pens || !lower.pens.length || !fromDate) return null;
  const revDir = dir === "down" ? "up" : "down";
  const fwd = lower.pens.filter(p => p.end_date > fromDate);
  const at = fwd.findIndex(p => p.dir === revDir);
  if (at < 0) return { found: false, revDir: revDir, n_fwd: fwd.length };
  let hi = -Infinity, lo = Infinity, endDate = null, n = 0;
  for (let k = at; k < fwd.length; k++) {
    const p = fwd[k];
    if (p.dir !== revDir) break;
    if (p.high > hi) hi = p.high;
    if (p.low < lo) lo = p.low;
    endDate = p.end_date; n += 1;
  }
  const after = fwd.slice(at + n);
  const pull = after.find(p => p.dir === dir) || null;
  return { found: true, revDir: revDir, high: round4(hi), low: round4(lo),
           start_date: fwd[at].start_date, end_date: endDate, n: n, pull: pull };
}
function divergenceAftermath(pens, pivots, div, isPreview, lower) {
  if (!div || !pivots || !pivots.length) return null;
  const i = div.c_pen;
  if (i === undefined || i === null || i < 0 || i >= pens.length) return null;
  /* 原文「该趋势最后一个中枢」＝背驰所在趋势的最后中枢，不是当下最后一个中枢。
     历史背驰若拿当下的最后中枢去比，会得出毫无意义的分类。
     v1.60.55：这处曾是第三份手抄（pen_end < c_pen），与抄底计划同一个错：
     背驰笔常是中枢延伸的最后一笔，要求中枢先结束就会取到上一座中枢。统一走 pivotAtDiv。 */
  const z = pivotAtDiv(pivots, div.c_pen);
  if (!z) return null;
  const isDown = div.dir === "down";
  const DD = (z.DD === undefined || z.DD === null) ? z.ZD : z.DD;
  const GG = (z.GG === undefined || z.GG === null) ? z.ZG : z.GG;
  /* v1.60.35 第 29 课判别级别修正：原文（c108 L2562-2566）
     「关键就是看反弹中第 1 个前趋势最后一个中枢级别的次级别走势（例如前面的下跌是 5 分钟级别，
      就看 1 分钟级别的第 1 次反弹），是否重新回抽最后一个中枢里」。
     旧实现拿「本级别一笔」当第一波——级别错位：日线一笔常跨几十根 30 分钟 K，次级别早已走完
     数笔、甚至已形成中枢。有次级别数据时改用次级别第一次反向走势；没有则降级用本级别一笔，
     并在产物里写明降级，不给「已按原文判别」的假象。 */
  const revLocal = (i + 1 < pens.length) ? pens[i + 1] : null;
  const pullLocal = (i + 2 < pens.length) ? pens[i + 2] : null;
  const fdate = div.date || (pens[i] ? pens[i].end_date : null);
  const lowrev = (typeof lowerFirstReverse === "function") ? lowerFirstReverse(lower, div.dir, fdate) : null;
  const useLower = !!(lowrev && lowrev.found);
  const rev = useLower ? { high: lowrev.high, low: lowrev.low, end_date: lowrev.end_date, dir: lowrev.revDir } : revLocal;
  const pull = useLower ? lowrev.pull : pullLocal;
  const base = {
    theory: "缠中说禅背驰-转折定理（第29课）",
    preview: isPreview === true,
    /* v1.60.122：三种演化的另两支在真实数据上 0 例（kind=0 矛盾情形 / kind=3 反趋势），
       文案在但从未被触发过——按契约必须登记，且明确标注「未能构造出可达样本」。 */
    zero_scan: [{ key: "kind0_contradiction",
        item: "第 29 课三种演化之外的「又成新中枢」矛盾情形（第 0 种）",
        status: "真实扫描 0 例、未构造出可达样本",
        evidence: "8 数据集 step=10：313 个演化时点 0 例；未构造出可达样本" },
      { key: "kind3_reverse",
        item: "第 29 课③该级别以上级别的反趋势（第 3 种）",
        status: "真实扫描 0 例、未构造出可达样本",
        evidence: "8 数据集 step=10：313 个演化时点 0 例；未构造出可达样本" }],
    dir: div.dir,
    pen_idx: i,
    divergence_date: fdate,
    judge_source: useLower ? "次级别" : "本级别一笔",
    judge_level: useLower
      ? ("次级别第一次反向走势（" + lowrev.n + " 笔，由 " + lowrev.start_date + " 起）")
      : "本级别一笔（降级：无次级别数据，未按原文级别判别）",
    rev_local: revLocal ? { high: round4(revLocal.high), low: round4(revLocal.low), date: revLocal.end_date } : null,
    pivot: { ZD: round4(z.ZD), ZG: round4(z.ZG), GG: round4(GG), DD: round4(DD) },
    kind: null, kind_label: null, reach_price: null, reach_date: null,
    three_point: null, evidence: [], action: null
  };
  if (!rev) {
    base.kind_label = "背驰后第一波反向走势尚未出现，演化分类待下一笔";
    base.action = "先按背驰方向持有，等第一波反向走势成形再分类";
    return base;
  }
  const reach = isDown ? rev.high : rev.low;
  base.reach_price = round4(reach);
  base.reach_date = rev.end_date;
  if (isDown) {
    if (reach < DD) {
      base.kind = 0;
      /* v1.60.116：这一支是「前提冲突」，不是操作建议。原文 L2500-2501 说的是
         「反弹一定触及最后一个中枢的 DD……否则就等于在下面又至少形成一个新中枢，这与上中枢是最后一个矛盾」，
         结论是「该中枢不是最后一个、下跌还没完」，而不是「基本不考虑」——后者出自 L2591，讲的是
         「当下位置离最后中枢的幅度」（抄底选股），两处情形不同。 */
      base.premise_conflict = true;
      base.kind_label = "前提冲突：反弹未触及中枢 DD——原文 L2500-2501 判为「下面又至少形成一个新的中枢」，与「上中枢是最后一个」矛盾";
      base.evidence.push("反弹最高 " + f4(reach) + " < 中枢 DD " + f4(DD));
      base.evidence.push("原文 L2500-2501：反弹一定触及 DD；触及不到说明背驰所在中枢不是最后一个，一买的前提（趋势已完成）不成立");
      base.action = "重取「最后一个中枢」再判：此处应按下跌未完成（下方已另成中枢）处理；判据失效，不给买卖建议";
      return base;
    }
    if (reach < z.ZD) {
      base.kind = 1;
      base.kind_label = "① 最后一个中枢的级别扩展（只触及 DD 的最弱反弹）";
      base.evidence.push("DD " + f4(DD) + " ≤ 反弹最高 " + f4(reach) + " < ZD " + f4(z.ZD));
      base.evidence.push("原文：这种反弹把最后中枢升级为更大级别中枢（5 分钟可扩成 30 分钟），是最弱的转折");
      base.action = "最弱反弹：反弹第 1 波次级别背驰后出掉，不留恋";
      return base;
    }
    const brokeOut = reach > z.ZG;
    const pullOk = !!(pull && pull.dir === "down" && pull.low >= z.ZG);
    base.three_point = brokeOut
      ? (pull ? (pullOk ? "三买成立" : "回抽重回中枢，三买不成立") : "已上穿 ZG，回抽未出现")
      : "未上穿 ZG，谈不上三买";
    if (brokeOut && pullOk) {
      base.kind = 3;
      base.kind_label = "③ 该级别以上级别的反趋势（V 型反转口径）";
      base.evidence.push("反弹上穿 ZG " + f4(z.ZG) + "，随后回抽低点 " + f4(pull.low) + " 未重回中枢");
      base.action = "按反转持有：等这段次级别上涨出现盘整背驰再走";
    } else {
      base.kind = 2;
      base.kind_label = "② 该级别更大级别的盘整";
      base.evidence.push("反弹已回到中枢区间（" + f4(reach) + " ≥ ZD " + f4(z.ZD) + "），但三买未成立");
      base.evidence.push("原文：这里的盘整中枢级别必须大于原趋势中枢，否则会与「最后中枢扩展/延伸」混淆");
      base.action = "按中枢震荡做：下沿买上沿卖，等三买出现再加仓";
    }
    return base;
  }
  if (reach > GG) {
    base.kind = 0;
    base.premise_conflict = true;
    base.kind_label = "前提冲突：下跌未触及中枢 GG——原文判为「上方又成一个新中枢」，与「上中枢是最后一个」矛盾";
    base.evidence.push("下跌最低 " + f4(reach) + " > 中枢 GG " + f4(GG));
    base.evidence.push("原文 L2500-2501（镜像）：回抽一定触及 GG；触及不到说明背驰所在中枢不是最后一个，一卖的前提不成立");
    base.action = "重取「最后一个中枢」再判：此处应按上涨未完成处理；判据失效，不给买卖建议";
    return base;
  }
  if (reach > z.ZG) {
    base.kind = 1;
    base.kind_label = "① 最后一个中枢的级别扩展（只触及 GG 的最弱反弹）";
    base.evidence.push("ZG " + f4(z.ZG) + " < 下跌最低 " + f4(reach) + " ≤ GG " + f4(GG));
    base.evidence.push("原文：这种下跌把最后中枢升级为更大级别中枢，是最弱的转折");
    base.action = "最弱转折：反弹即减，不抄底";
    return base;
  }
  const brokeDown = reach < z.ZD;
  const pullOkS = !!(pull && pull.dir === "up" && pull.high <= z.ZD);
  base.three_point = brokeDown
    ? (pull ? (pullOkS ? "三卖成立" : "回抽重回中枢，三卖不成立") : "已下穿 ZD，回抽未出现")
    : "未下穿 ZD，谈不上三卖";
  if (brokeDown && pullOkS) {
    base.kind = 3;
    base.kind_label = "③ 该级别以上级别的反趋势（向下 V 型）";
    base.evidence.push("下跌下穿 ZD " + f4(z.ZD) + "，随后回抽高点 " + f4(pull.high) + " 未重回中枢");
    base.action = "按反转看跌：等这段次级别下跌出现盘整背驰再考虑";
  } else {
    base.kind = 2;
    base.kind_label = "② 该级别更大级别的盘整";
    base.evidence.push("下跌已回到中枢区间（" + f4(reach) + " ≤ ZG " + f4(z.ZG) + "），但三卖未成立");
    base.evidence.push("原文：这里的盘整中枢级别必须大于原趋势中枢");
    base.action = "按中枢震荡做：上沿卖下沿买，等三卖出现再减";
  }
  return base;
}

/* ---------------- 第 29 课 ②的级别门（盘整中枢级别必须大于原趋势中枢） ----------------
   原文：「这里的盘整中枢级别必须大于原趋势中枢」（第 76 页）；同一课还给了中枢扩张的例子——
   「如果 B+c 发生中枢扩展，从 5 分钟扩展成 30 分钟的……整个走势就表示成 a~+A~」。
   可执行判据（不发明任何级别刻度）：背驰之后形成的新中枢若与原趋势最后中枢【区间重叠】，
   按原文就是中枢扩张→级别必然变大；若【不重叠】，两者同级别，"更大级别盘整"不成立，不能标②；
   若背驰后根本还没有新中枢，级别无从比较，按原文此时不能宣布②成立。 */
function aftermathLevelGate(pivots, after) {
  if (!after || !pivots || !pivots.length) return null;
  const base = { applicable: false, ok: null, short: null, evidence: [], prev_pivot: null, post_pivot: null,
    rule: "原文第29课三种演化都带级别限定：①该趋势最后一个中枢的级别扩展；②该级别更大级别的盘整；③该级别以上级别的反趋势。级别只能由中枢扩张证明——扩张 = 区间重叠 且 共用背驰段（同一未完成走势类型的延续，L2540-2549），不另设级别刻度" };
  if (after.kind === null || after.kind === undefined) return Object.assign(base, { note: "演化尚未定型（背驰后第一波还没成形），级别门不适用" });
  if (after.kind === 0) return Object.assign(base, { note: "原文判为「下方/上方又成新中枢」的矛盾情形，不涉①②③，级别门不适用" });
  const i = after.pen_idx;
  if (i === undefined || i === null) return Object.assign(base, { note: "缺少背驰笔位置，无法比较级别" });
  /* v1.60.56：这里原本是第四份手抄 pen_end < i（要求中枢先于背驰笔结束），v1.60.55 说「三处手抄收成一个」时漏掉了它。
     实测 600733 日线用旧口径取到 [5.94,6.53]，与背驰所在中枢 [5.32,5.89] 差一整座，重叠结论因此被翻转。 */
  const prev = pivotAtDiv(pivots, i);
  if (!prev) return Object.assign(base, { note: "找不到背驰之前的最后中枢，级别无法比较" });
  const prevBox = { ZD: round4(prev.ZD), ZG: round4(prev.ZG), pen_start: prev.pen_start };
  base.prev_pivot = prevBox;
  let post = null;
  for (const p of pivots) { if (p.pen_start > i) { post = p; break; } }
  if (!post) {
    if (after.kind === 1) {
      /* v1.60.115：①的待确认分支引错了原文段落。L2562-2566 的「第一种情况的可能就很大了」讲的是
         「反弹中第 1 个次级别走势能不能回抽进最后一个中枢」；只触及 DD 这一情形，原文 L2500-2504 是
         直接断言：「这种反弹，将把最后一个中枢变成一个级别上的扩展」。理论上是必然（「将」），
         但扩展要在结构上落地（B+c 合成 A~）才算数，所以 ok 仍为 null，只把出处与倾向写对。 */
      const DDp = (prev.DD === undefined || prev.DD === null) ? prev.ZD : prev.DD;
      const GGp = (prev.GG === undefined || prev.GG === null) ? prev.ZG : prev.GG;
      const reachV = after.reach_price;
      const bandTxt = (typeof reachV !== "number")
        ? ("反弹/回抽极端价缺失，按中枢 DD/GG 位置判定：只触及中枢边界、未回到中枢区间")
        : ((after.dir === "up")
          ? ("ZG " + f4(prev.ZG) + " < 回抽最低 " + f4(reachV) + " ≤ GG " + f4(GGp) + "（只触及 GG，未回到中枢区间）")
          : ("DD " + f4(DDp) + " ≤ 反弹最高 " + f4(reachV) + " < ZD " + f4(prev.ZD) + "（只触及 DD，未回到中枢区间）"));
      return Object.assign(base, { applicable: true, ok: null, theory_bias: "extend",
        short: "只触及 DD/GG 的最弱反弹：原文断言将扩成更大级别，结构未落地",
        evidence: [bandTxt, "原文 L2500-2504：这种只触及最后一个中枢 DD=min(dn) 的反弹，就是背驰后最弱的反弹，「将把最后一个中枢变成一个级别上的扩展」"],
        note: "级别门待确认：原文对这一情形用的是「将把…变成一个级别上的扩展」——理论上的必然，但扩展要在结构上落地（B+c 合成 A~，L2540-2549）才算数；眼下还没有新中枢，既不宣布通过，也不写「扩展无证据」。旧文案误引了 L2562-2566 的「可能就很大了」，那句讲的是次级别回抽不进中枢" });
    }
    return Object.assign(base, { applicable: true, ok: false, short: "背驰后未成新中枢",
      evidence: ["背驰（第 " + i + " 笔）之后没有形成新的中枢"],
      note: "级别无从比较：按原文此时不能宣布" + (after.kind === 3 ? "③反趋势" : "②更大级别盘整") + "成立" });
  }
  const postBox = { ZD: round4(post.ZD), ZG: round4(post.ZG), pen_start: post.pen_start };
  base.post_pivot = postBox;
  const overlap = (post.ZD <= prev.ZG && post.ZG >= prev.ZD);
  /* v1.60.114：原文 L2540-2549 给了「级别扩展」与「下跌+盘整」的分界，不是价格重叠：
     「下跌最后一个中枢扩展，是一个未完成的走势类型的延续，还在一个走势类型里」
     「在『下跌+盘整』中，下跌和盘整都是完成的走势类型，这意味着是两个走势类型的连接」。
     结构上的差别是「共用不共用背驰那一段」：B+c 扩展成 A~ 时，c 同时属于原走势与扩展中枢；
     两个走势类型连接时，背驰笔已经随前一个走势结束，新中枢从下一笔才起算。
     所以扩展 = 区间重叠 AND 新中枢起点不晚于背驰笔之后的第一笔。只有区间重叠不算。 */
  const sharedPen = (post.pen_start !== undefined && post.pen_start <= i + 1);
  const pairTxt = "新中枢 [" + postBox.ZD + ", " + postBox.ZG + "] 与背驰所在中枢 [" + prevBox.ZD + ", " + prevBox.ZG + "]"
    + "；" + (sharedPen ? "新中枢第 " + post.pen_start + " 笔起，与背驰笔（第 " + i + " 笔）相接=共用背驰段" : "新中枢第 " + post.pen_start + " 笔起，背驰笔（第 " + i + " 笔）已随前一走势结束=不共用");
  if (after.kind === 1) {
    if (overlap && sharedPen) return Object.assign(base, { applicable: true, ok: true, short: "区间重叠且共用背驰段=扩张，级别确实变大",
      evidence: [pairTxt, "按原文这就是中枢扩张（5 分钟可扩成 30 分钟），①级别扩展成立"],
      note: "级别门通过：①的「最后中枢级别扩展」有扩张证据（同一走势类型内的延续），不是仅凭反弹弱就宣布" });
    if (overlap && !sharedPen) return Object.assign(base, { applicable: true, ok: false, short: "区间重叠但不共用背驰段=两个走势类型连接，不是扩展",
      evidence: [pairTxt, "价格区间重叠但结构上是两个完成走势类型的连接（L2543-2549），不是同一走势类型内的延续"],
      note: "级别门不通过：仅价格重叠不足以宣布级别扩展——原文把「扩展」定义为未完成走势类型的延续；此处背驰笔已随前一走势结束，应按两个走势类型连接处理" });
    return Object.assign(base, { applicable: true, ok: false, short: "新中枢与背驰中枢不重叠=同级别，扩展不成立",
      evidence: [pairTxt, "不重叠即同级别，扩展不成立"],
      note: "级别门不通过：「反弹弱」只是价格位置，不能据此宣布级别扩展；这是同级别的第二个中枢，应按中枢新生/延续处理" });
  }
  if (after.kind === 2) {
    if (overlap && sharedPen) return Object.assign(base, { applicable: true, ok: true, short: "区间重叠且共用背驰段=扩张，级别必然变大",
      evidence: [pairTxt, "按原文这就是中枢扩张，级别必然大于原中枢，满足②的级别条件" + (post.upgraded ? "（并已触发 9 段升级）" : "")],
      note: "级别门通过：②的盘整中枢级别大于原趋势中枢（依据是中枢扩张，不是自定的级别刻度）" });
    if (overlap && !sharedPen) return Object.assign(base, { applicable: true, ok: false, short: "区间重叠但不共用背驰段=两个走势类型连接，级别未证",
      evidence: [pairTxt, "价格重叠不等于扩张；两个走势类型连接时，盘整的级别要另行证明比原趋势大"],
      note: "级别门不通过：按原文 L2540-2549，这里已是「下跌+盘整」而不是「下跌最后一个中枢扩展」；②要求盘整中枢级别大于原趋势中枢，但本样本只有价格重叠、没有扩张证据" });
    return Object.assign(base, { applicable: true, ok: false, short: "新中枢与背驰中枢不重叠=同级别，不能标②",
      evidence: [pairTxt + " 不重叠（" + (post.ZD > prev.ZG ? "后中枢整体高于前中枢" : "后中枢整体低于前中枢") + "）", "不重叠即同级别，按原文不满足「②的盘整中枢级别必须大于原趋势中枢」"],
      note: "级别门不通过：新中枢与原趋势中枢同级别，不能标为②更大级别盘整；应改按同级别盘整/中枢新生处理" });
  }
  if (after.kind === 3) {
    if (!overlap) return Object.assign(base, { applicable: true, ok: true, short: "新中枢与背驰中枢不重叠=级别未扩张，反趋势独立成立",
      evidence: [pairTxt, "反转段自己立起中枢且未扩张原中枢，级别不低于原趋势，③成立"],
      note: "级别门通过：③的「该级别以上级别的反趋势」——反转段已有独立中枢，且未退化成原中枢的扩张" });
    if (!sharedPen) return Object.assign(base, { applicable: true, ok: true, short: "区间重叠但不共用背驰段=两个走势类型连接，③可成立",
      evidence: [pairTxt, "价格上与旧中枢重叠，但背驰笔已随前一走势结束，不是同一走势类型的延续"],
      note: "级别门通过但降档：③按「两个完成走势类型的连接」成立；价格与旧中枢重叠会让人误读成扩展，已按结构区分（L2543-2549）" });
    return Object.assign(base, { applicable: true, ok: false, short: "共用背驰段且区间重叠=扩张，属②不能标③",
      evidence: [pairTxt, "共用背驰笔即同一走势类型的延续，重叠即等级扩张，不是该级别以上级别的反趋势"],
      note: "级别门不通过：反转段只是把原中枢扩张成更大级别盘整，按原文属②，不能宣布③反趋势" });
  }
  return Object.assign(base, { note: "未知演化类别（kind " + after.kind + "），级别门不适用" });
}

/* ---------------- 第 29 课 抄底口径：超跌度（离最后中枢 DD 的幅度） ----------------
   原文 L2589-2593：「在第一次抄底时，最好就是买那些当下位置离最后一个中枢的 DD=min(dn) 幅度最大的，
   所谓的超跌，应该以此为标准。因为本章的定理保证了，反弹一定达到 DD 之上，然后在反弹的第 1 波次级别背驰后出掉；
   如果这个位置还不能达到最后一个中枢，那么这个股票可以基本不考虑。」
   注意：超跌只是「第一次抄底时」的选股标准，本身不是买点——必须先有一买（趋势背驰）成立。 */
/* v1.60.112：次级别数据的「窗口」必须成为一等公民。
   免费源 30 分钟深度只有约 1023 根（≈6 个月），而日线动辄 1000~2400 根（≈4~9 年）。
   旧版把这个差异藏在 `no_lower` 里：页面只说「没有次级别数据」，读者会以为是引擎没实现，
   实际是「这一天的时点不在分钟数据的日期范围内」。这里把窗口、根数、以及本级别有多少根
   落在窗口内全部算出来，让覆盖缺口变成一个可见的数字。 */
/* v1.60.113：数据口径自检。v2.38 契约立了硬要求「不同复权基准的分钟序列禁止直接拼接」，
   但引擎拿到一列 K 线时对来源一无所知——规则写了，没有人执行。这里补上引擎侧唯一的痕迹检查：
   相邻两根收盘变动超过 2% 就列成疑点。它不能定罪（真实行情也会有 2% 的单根波动），
   但拼接接缝一定落在疑点里，读者核对成本从「翻整段」降到「看三行」。 */
/* v1.60.149：OHLC 不变式是数据层最低门槛，此前一行都没校。
   东财 K 线数组的列序是 [date, open, close, high, low, volume]，v1.60.146 转 CSV 时按
   [date, open, high, low, close, volume] 直接搬，三份新数据 100% 行 high < low（实测 321/321、237/237、270/270）。
   缠论的分型、笔、中枢全建在 high/low 上——列序一错，「结构」就是在错数据上算出来的，且全程沉默。
   所以不变式写进引擎：high ≥ max(open,close)、low ≤ min(open,close)、high ≥ low。 */
function ohlcSanity(klines) {
  const out = { n: 0, bad: 0, bad_ratio: 0,
    kinds: { high_lt_low: 0, high_lt_max_oc: 0, low_gt_min_oc: 0 },
    ok: true, note: "" };
  if (!Array.isArray(klines) || !klines.length) { out.ok = false; out.note = "无 K 线"; return out; }
  out.n = klines.length;
  for (let i = 0; i < klines.length; i++) {
    const k = klines[i] || {};
    const o = +k.open, h = +k.high, l = +k.low, c = +k.close;
    if (!(h >= l)) out.kinds.high_lt_low++;
    if (!(h >= Math.max(o, c) - 1e-9)) out.kinds.high_lt_max_oc++;
    if (!(l <= Math.min(o, c) + 1e-9)) out.kinds.low_gt_min_oc++;
  }
  out.bad = Math.max(out.kinds.high_lt_low, out.kinds.high_lt_max_oc, out.kinds.low_gt_min_oc);
  out.bad_ratio = round4(out.bad / out.n);
  out.ok = out.bad === 0;
  out.note = out.ok
    ? ("开高低收四价全部通过（" + out.n + " 根）")
    : ("开高低收四价违反 " + out.bad + "/" + out.n + "（最高<最低 " + out.kinds.high_lt_low
       + "、最高<开收较高值 " + out.kinds.high_lt_max_oc
       + "、最低>开收较低值 " + out.kinds.low_gt_min_oc + "）：列序可能错位，结构结论不可用");
  return out;
}
function dataBasis(klines) {
  if (!Array.isArray(klines) || !klines.length) return null;
  const bars = klines.length;
  const from = String(klines[0].date || "").slice(0, 10);
  const to = String(klines[bars - 1].date || "").slice(0, 10);
  const TH = 0.02;
  const W = 20, K = 5;
  const chg = [];
  for (let i = 1; i < bars; i++) {
    const a = klines[i - 1].close, b = klines[i].close;
    chg.push((a > 0 && b > 0) ? Math.abs((b - a) / a) : 0);
  }
  const gaps = [], seams = [];
  for (let i = 0; i < chg.length; i++) {
    if (chg[i] < 0.005) continue;
    const lo = Math.max(0, i - W), hi = Math.min(chg.length, i + W + 1);
    const nb = chg.slice(lo, hi).filter((v, k) => v > 0 && (lo + k) !== i);
    const med = nb.length ? nb.slice().sort((x, y) => x - y)[Math.floor(nb.length / 2)] : 0;
    const pct = 100 * chg[i], d = { date: String(klines[i + 1].date || ""), pct: round4(pct),
      ratio: med > 0 ? round4(chg[i] / med) : null };
    /* 2% 只当「大变动」清单，不当接缝判据：实测混源接缝可以只有 −1.09%（同时间戳两源差 0.8%），
       2% 绝对门槛会直接漏掉。接缝用相对口径：超过周边 20 根中位变动的 5 倍，且自身 >0.5%。 */
    if (chg[i] > TH) gaps.push(d);
    if (med > 0 && chg[i] > K * med) seams.push(d);
  }
  const chgAll = chg.filter(v => v > 0);
  const top = seams.length ? seams.slice().sort((x, y) => Math.abs(y.pct) - Math.abs(x.pct)).slice(0, 5) : gaps.slice().sort((x, y) => Math.abs(y.pct) - Math.abs(x.pct)).slice(0, 3);
  return {
    bars: bars, from: from, to: to,
    gap_threshold_pct: 2, seam_rule: ">2% 且 >5 倍周边 20 根中位变动",
    gap_n: gaps.length, gap_pct: round4(gaps.length / Math.max(1, bars - 1) * 100),
    ohlc: ohlcSanity(klines),
    seam_n: seams.length,
    gaps_top: top,
    seams: seams.slice().sort((x, y) => (y.ratio || 0) - (x.ratio || 0)).slice(0, 20),
    jump_n: seams.length,
    median_abs_chg_pct: round4((chgAll.length ? chgAll.slice().sort((x, y) => x - y)[Math.floor(chgAll.length / 2)] : 0) * 100),
    reliability: (chgAll.length && chgAll.slice().sort((x, y) => x - y)[Math.floor(chgAll.length / 2)] >= 0.006) ? "high" : "low",
    suspicious: seams.length > 0 && (chgAll.length && chgAll.slice().sort((x, y) => x - y)[Math.floor(chgAll.length / 2)] >= 0.006),
    note: "相邻收盘变动 >2% 的 " + gaps.length + " 处（占 " + round4(gaps.length / Math.max(1, bars - 1) * 100)
      + "%）；其中「>周边 20 根中位变动 5 倍且 >0.5%」的 " + seams.length + " 处。"
      + "单序列只能给疑点，判不了接缝：分钟级基础波动本来就小（30 分钟中位变动约 0.1%），"
      + "正常的抖动也会被算成 5 倍。所以分钟数据的接缝必须用两源重叠比价（tools/min_merge.py），"
      + "这里的可靠性标 " + ((chgAll.length && chgAll.slice().sort((x, y) => x - y)[Math.floor(chgAll.length / 2)] >= 0.006) ? "high（日线级）" : "low（分钟级，疑点仅供参考）")
  };
}
function lowerWindow(lower, klines, upperLevel) {
  if (!lower) return null;
  let from = null, to = null, bars = null;
  const m = lower.meta || {};
  if (m.range && m.range.length === 2) { from = String(m.range[0]).slice(0, 10); to = String(m.range[1]).slice(0, 10); }
  if (m.kline_count) bars = m.kline_count;
  if ((!from || !to) && Array.isArray(lower.pens) && lower.pens.length) {
    from = String(lower.pens[0].start_date).slice(0, 10);
    to = String(lower.pens[lower.pens.length - 1].end_date).slice(0, 10);
  }
  if (!from || !to) return null;
  const up = Array.isArray(klines) ? klines : [];
  let inWin = 0;
  for (const k of up) { const d = String(k.date).slice(0, 10); if (d >= from && d <= to) inWin += 1; }
  const total = up.length;
  const pct = total ? Math.round(inWin / total * 10000) / 100 : null;
  const level = (m.level || (lower.meta && lower.meta.level) || null);
  return {
    level: level, from: from, to: to, bars: bars,
    upper_level: upperLevel || null, upper_bars: total,
    upper_in_window: inWin, coverage_pct: pct,
    note: '次级别（' + (level || '—') + '）数据窗口 ' + from + ' ~ ' + to + (bars ? ('（' + bars + ' 根）') : '')
      + '；本级别（' + (upperLevel || '—') + '）共 ' + total + ' 根，其中 ' + inWin + ' 根落在该窗口'
      + (pct === null ? '' : ('（' + pct + '%）'))
      + '。窗口外的时点没有次级别可判，只能退回本级别笔近似，或直接给 no_lower —— 这不是引擎缺功能。'
  };
}
function oversoldMeter(pivots, lastClose) {
  if (!pivots || !pivots.length) return null;
  if (lastClose === undefined || lastClose === null || !isFinite(lastClose)) return null;
  const z = pivots[pivots.length - 1];
  const dd = (z.DD === undefined || z.DD === null) ? z.ZD : z.DD;
  if (!isFinite(dd) || dd <= 0) return null;
  const gap = (dd - lastClose) / dd;
  let level, label;
  if (gap <= 0) { level = "none"; label = "现价在 DD 之上，不算超跌"; }
  else if (gap >= 0.20) { level = "strong"; label = "强超跌（距 DD ≥20%）"; }
  else if (gap >= 0.10) { level = "medium"; label = "中度超跌（距 DD 10%~20%）"; }
  else { level = "light"; label = "轻度超跌（距 DD <10%）"; }
  return {
    last_pivot: { ZD: round4(z.ZD), ZG: round4(z.ZG), DD: round4(dd) },
    price: round4(lastClose),
    dd_gap_pct: Number((gap * 100).toFixed(2)),
    level: level, label: label,
    rebound_at_least: round4(dd),
    rebound_back_zd: round4(z.ZD),
    /* v1.60.110：原文这一条是「幅度最大的」——相对排序，不是绝对阈值。
       引擎的 10% / 20% 两档是工程值，原文没有任何绝对数；单标的只能报幅度，
       无法判定它是不是「最大」，所以必须把阈值性质与排序口径都标出来。 */
    threshold_kind: "engineering",
    threshold_source: "10% / 20% 两个分档阈值是工程值（原文第 2589–2590 行只要求「幅度最大的」，没有绝对数）",
    rank_note: "原文口径是相对排序：在同时刻的候选股票里挑离 DD 幅度最大的；单标的只能给幅度，不能判「最大」",
    note: "原文第29课：第一次抄底优先买离最后中枢 DD 幅度最大的；定理保证反弹必达 DD 之上，反弹第 1 波次级别背驰后出掉；反弹到不了最后中枢（ZD）则基本不考虑。超跌本身不是买点，须先有一买（趋势背驰）成立。"
  };
}

/* ---------------- 第 29 课 抄底第二步：反弹回试确认 ----------------
   原文（缠108课原版.pdf L2562-2566 与 L2593-2597）：
     「怎么分别这几种情况，关键就是看反弹中第 1 个前趋势最后一个中枢级别的次级别走势是否重新回抽
      最后一个中枢里，如果不能，那第一种情况的可能就很大了，而且也证明反弹的力度值得怀疑。」
     「在反弹的第一次次级别回试后买入那些反弹能达到最后一个中枢的股票，而且最好是突破该中枢的
      而且回试后能站稳的……根据走势必完美，一定还有一个次级别的向上走势类型，如果这走势类型
      出现盘整背驰，那就要出掉；如果不出现……买到了一个所谓 V 型反转的股票。」
   工程近似（必须声明）：只有单一周期数据时，"次级别走势的第一次回试"在本级别图上就是反弹笔之后的
   第一笔反向笔；有次级别数据时用它佐证（次级别同向中枢里的三买/三卖）。
   方向镜像：一买(down 背驰)看反弹 highs 与 DD/ZD/ZG；一卖(up 背驰)看回落 lows 与 GG/ZG/ZD。 */
/* v1.60.55 「背驰前最后中枢」唯一实现：取 pen_start <= 背驰笔 的最后一座中枢。
   以前这段逻辑在引擎里有三份手抄（一买门、抄底回试计划、别的分支），口径各不相同：
   一买门用 pen_start <= c（允许中枢把背驰笔包在里面），抄底计划用 pen_end < c（要求中枢先结束）。
   后者会跳过「背驰笔正是中枢延伸最后一笔」这一最常见情形，退到上一座中枢去算 29 课的抄底链。
   实测 3 个有背驰的样本全部取错（600733 日线 plan 用 [5.94,6.53]、真实是 [5.32,5.89]）。 */
/* v1.60.57 位置三态（第 21 课 L1608-1611）：与中枢区间的三种相对位置，力度解读不同。
   边界口径：ZD/ZG 是中枢区间的上下沿，含在区间内——「中枢之下」指价格严格低于 ZD。
   v1.60.65 修正此处注释里的错话：原文 L1608-1611 的力度序是「中枢下 → 值得怀疑、出现扩张性中枢可能性极大；
   中枢中 → 扩张与新生对半；中枢上 → 新生机会很大」。踩在 ZD 上属于「中枢中」（对半），
   既不是最强也不是最可疑。旧注释写成「回踩下沿＝力度最强」，与 posTierCore 实现、
   与原文都对不上——留这种注释等于给下一轮准备一个假证据（v1.60.63 就吃过同类亏）。
   参照物名称由调用方给（二买/二卖传的是背驰所在中枢，不是全序列最后一座，写死「最后一个中枢」会让页面认错参照物）。 */
function posTierCore(price, pv, label) {
  const P = pv;
  const who = label || "该中枢";
  if (!P) return { tag: "未定", text: "没有可用的中枢，位置三态未判定" };
  if (price < P.ZD) return { tag: "中枢下", text: "在" + who + "下方，按原文力度值得怀疑、出现扩张性中枢的可能性极大" };
  if (price > P.ZG) return { tag: "中枢上", text: "在" + who + "上方，按原文中枢新生的机会很大" };
  return { tag: "中枢中", text: "在" + who + "之内（含上下沿 ZD/ZG），按原文扩张与新生的机会对半" };
}

function pivotAtDiv(pivots, cPen) {
  if (!pivots || !pivots.length || cPen === undefined || cPen === null) return null;
  for (let q = pivots.length - 1; q >= 0; q--) {
    const z = pivots[q];
    if (z.pen_start !== undefined && z.pen_start !== null && z.pen_start <= cPen) return z;
  }
  return null;
}

/* v1.60.87 级别扩展核对（原文 L2511-2513 的区分法）
   原文两处说的是同一件事的两个面：
     L2500-2504「只触及最后一个中枢的 DD 的反弹，就是背弛后最弱的反弹，这种反弹，将把最后一个中枢变成一个级别上的扩展」
     L2566 备注「第一次次级别回抽即使回到中枢，也有可能是级别扩展」
     L2511-2513 给了怎么分：「这种情况和盘整背驰中转化成第三类卖点的情况不同，那种情况下，反弹的级别一定比最后一个中枢低，
       而这种情况，反弹的级别一定等于或大于最后一个中枢的。因此，这两种情况，不难区分。」
   即：级别扩展的必要条件是「反弹级别 ≥ 最后一个中枢级别」。单周期数据里用 K 线跨度近似级别
   ——比较对象是**反弹笔**跨越的根数 vs 中枢跨越的根数。
   v1.60.89 纠正：v1.60.87 用的是**回试笔**，那不是原文说的东西（L2511 比的是「反弹的级别」），
   而且 stage1（反弹只到 DD）根本没有回试笔，一律 unknown——入口一换就暴露了取错笔。 */
function extensionCheck(pens, z, rebound) {
  const undecided = (why) => ({ checked: false, verdict: "unknown", retest_bars: null, pivot_bars: null,
    grade_ge: null, reachable: false,
    reach_note: "单周期跨度口径下 possible_extension 结构性不可达（见下），unknown 与 non_extension 都不代表「从未扩展」",
    basis: "原文 L2511-2513：级别扩展要求反弹级别 ≥ 最后一个中枢级别；此处无法取到笔跨度（" + why + "）" });
  if (!rebound || rebound.pen_idx === undefined || rebound.pen_idx === null) return undecided("没有反弹笔");
  if (!z || z.pen_start === undefined || z.pen_end === undefined) return undecided("中枢缺笔索引");
  const a = pens[z.pen_start], b = pens[z.pen_end], r = pens[rebound.pen_idx];
  if (!a || !b || !r || a.start_idx === undefined || b.end_idx === undefined || r.start_idx === undefined || r.end_idx === undefined) {
    return undecided("笔缺 K 线索引");
  }
  const pivotBars = b.end_idx - a.start_idx + 1;
  const retestBars = r.end_idx - r.start_idx + 1;   // 反弹笔跨越根数（字段名沿用 retest_bars 以免破坏下游）
  const ge = retestBars >= pivotBars;
  /* v1.60.91：这个比较在结构上几乎恒假——中枢是「至少 3 笔」的跨度，反弹只有 1 笔。
     61 例扩样本实测：反弹/中枢比值中位 0.20、最大 0.60，无一 ≥ 1。所以 non_extension 是「本口径判不出」，
     不是「从未发生级别扩展」。必须把这件事写进字段，否则一个结构性不可达的 false 会被当成结论。 */
  return { checked: true, verdict: ge ? "possible_extension" : "non_extension",
    retest_bars: retestBars, pivot_bars: pivotBars, grade_ge: ge, reachable: false,
    reach_note: "中枢至少由 3 笔构成，而反弹只有 1 笔，「1 笔跨度 ≥ 中枢跨度」在结构上几乎不可能成立（61 例实测比值中位 0.20、最大 0.60，无一 ≥ 1）。因此 possible_extension 在单周期跨度口径下基本不可达；non_extension 只表示「这个近似口径判不出扩展」，不等于「从未发生级别扩展」。要真正判级别扩展，需要次级别数据判断反弹是否已构成一个走势。",
    basis: "原文 L2511-2513：级别扩展要求反弹级别 ≥ 最后一个中枢级别；单周期数据下以反弹笔的 K 线跨度近似反弹级别（非严格级别判定）" };
}

/* v1.60.92：级别扩展的**跨周期结构判定**。
   v1.60.91 证明了单周期「反弹笔跨度 vs 中枢跨度」结构性判不出扩展（1 笔 vs ≥3 笔，比值中位 0.20）。
   原文 L2511-2513 要判的是「反弹的级别是否 ≥ 最后一个中枢的级别」，级别关系只能靠跨周期结构：
   把反弹区间切到次级别（如日线的 30 分钟），看这段区间在次级别上**是什么结构**——
     · 形成 ≥1 个中枢 → 反弹是一个次级别走势，级别低于本级别中枢（标准关系，排除扩展）
     · 次级别自身出现中枢升级（upgraded / level_offset ≥ 1）→ 该中枢升到本级别，与最后中枢同级 → 扩展
     · 连中枢都没形成（≤2 笔）→ 连次级别走势都不完整，更是低于
   这不是阈值近似，是原文自己的级别关系；拿不到次级别数据才退回 v1.60.87 的跨度近似。 */
function extensionStructCheck(pens, rebound, lowerK, lowerLevel) {
  const rb = rebound || {};
  const s0x = rb.start_date ? dtKey(rb.start_date) : null;
  const e0x = rb.end_date ? dtKey(rb.end_date) : null;
  const s0 = s0x ? s0x.slice(0, 10) : null;
  const e0 = e0x ? e0x.slice(0, 10) : null;
  /* v1.60.95：只有「有数据」是不够的，还要说清**差在哪一头**。
     实测反例：600733 周线反弹笔 2021-10-08~2022-04-29 跨 203 天，而日线数据从 2022-05-16 才开始——
     起点晚了 220 天，切片 0 根。旧 note 只说「未覆盖」，用户读不出「要补多久历史」。
     head_gap_days：次级别起点比反弹起点晚多少天（正=晚）；tail_gap_days：次级别终点比反弹终点早多少天（正=缺尾）。 */
  const dayDiff = (a, b) => {
    if (!a || !b) return null;
    const x = Date.parse(a), y = Date.parse(b);
    return (isNaN(x) || isNaN(y)) ? null : Math.round((x - y) / 86400000);
  };
  const lowerFrom = lowerK && lowerK.length ? dtKey(lowerK[0].date) : null;
  const lowerTo = lowerK && lowerK.length ? dtKey(lowerK[lowerK.length - 1].date) : null;
  const headGap = dayDiff(lowerFrom, s0);
  const tailGap = dayDiff(e0, lowerTo);
  const fullCover = (headGap === null || tailGap === null) ? null
    : (cmpDateTime(lowerFrom, s0x) <= 0 && cmpDateTime(lowerTo, e0x) >= 0);
  const cov = {
    lower_from: lowerFrom ? lowerFrom.slice(0, 10) : null,
    lower_to: lowerTo ? lowerTo.slice(0, 10) : null,
    rebound_from: s0, rebound_to: e0, covered: false,
    head_gap_days: headGap, tail_gap_days: tailGap, full_cover: fullCover
  };
  /* v1.60.98：说清「补不了」这件事。实测免费源单次上限：分钟级 1023 根（新浪 datalen 传 2000 直接返回 null；
     东财 klt=30 更少，只回 248 根）；日线走东财 lmt=2400；周线由 2400 根日线合成约 480 根。
     此前只说「要补到这段历史」，用户会以为多拉几次就行——实际上再往前拉是拿不到的。
     这句文案必须与 chan_core.py 完全一致（对账逐字段比 note）。 */
  const freeMaxBars = (lv) => {
    const t = String(lv || "");
    if (t.indexOf("分") >= 0) return 1023;
    if (t === "日线") return 2400;
    if (t === "周线") return 480;
    return 1023;
  };
  const base = { checked: false, verdict: "unknown", method: "次级别结构（跨周期）",
    lower_level: lowerLevel, bars: 0, pens: 0, zones: 0, upgraded: false, level_offset_max: 0,
    follow_through: null, structure_confirmed: null, coverage: Object.assign({}, cov),
    basis: "原文 L2511-2513：级别扩展要求反弹级别 ≥ 最后一个中枢级别。该关系是跨周期的，"
      + "单周期只能用跨度近似；有次级别数据时按「反弹区间在次级别上形成什么结构」判定。" };
  if (!s0 || !e0) return Object.assign(base, { note: "反弹笔缺起止日期，无法切次级别区间" });
  if (!lowerK || !lowerK.length) return Object.assign(base, { note: "没有次级别数据" });
  const slice = lowerK.filter(k => {
    return cmpDateTime(k.date, s0x) >= 0 && cmpDateTime(k.date, e0x) <= 0;
  });
  /* 12 根是「能凑出第一笔」的下限：实测 8 根时分型出得来、笔一笔都凑不出（笔间隔不够）。
     旧版门槛 8 会让 8~11 根直接落到 below_sublevel——那是数据不足，不是结构上没有中枢。 */
  if (slice.length < 12) {
    const gapText = slice.length === 0
      ? "（次级别从 " + (cov.lower_from || "未知") + " 开始，比反弹起点 " + (s0 || "未知")
        + " 晚 " + (headGap === null ? "?" : headGap) + " 天——要补到这段历史才谈得上判定；"
        + lowerLevel + " 免费源单次上限 " + freeMaxBars(lowerLevel) + " 根，再往前只能本地导入或通达信）"
      : "";
    const barNote = slice.length === 0
      ? "次级别数据未覆盖该反弹区间（0 根），无法做结构判定" + gapText
      : "次级别在反弹区间内只有 " + slice.length + " 根，不足 12 根（凑不出第一笔），无法做结构判定";
    return Object.assign(base, { bars: slice.length, coverage: Object.assign({}, cov), note: barNote });
  }
  cov.covered = true;
  const LR = analyze(slice, { level: lowerLevel });
  const lp = LR.pens || [];
  const lzMain = LR.pivots_main || [];
  const lzAll = LR.pivots || [];
  if (!lp.length) {
    /* 根数够了却一笔都没出来：这同样是「算不出」，不是「没中枢」。
       v1.60.92 把这种情况报成 below_sublevel（「连次级别走势都不完整」），等于用数据不足去支撑「排除扩展」。 */
    return Object.assign(base, { checked: false, verdict: "unknown", bars: slice.length,
      coverage: Object.assign({}, cov),
      note: "次级别在反弹区间内 " + slice.length + " 根，但一笔都没形成（高低点间隔不足），不能据此判断结构" });
  }
  const upgraded = lzAll.some(p => p && p.upgraded === true);
  const offMax = lzAll.length ? Math.max.apply(null, lzAll.map(p => (p && p.level_offset ? p.level_offset : 0))) : 0;
  const verdict = (upgraded || offMax >= 1) ? "at_or_above_pivot_level"
    : (lzMain.length ? "below_pivot_level" : "below_sublevel");
  /* v1.60.94：v1.60.93 的 confirmed_pens 实测恒等于 pens-1（5/5 样本），是伪信息——
     因为切片永远止于反弹笔末端，末笔永远未确认。真正要知道的是「该笔在完整序列里有没有引出下一笔」。
     00700 真实样本：次级别数据覆盖到 2026-11-19，切片止于 11-05，完整序列里 11-13 15:00 起已引出 3 笔，
     说明区间末笔**早已被确认**，v1.60.93 那句「结构仍在延伸」是被切片切出来的假象。 */
  const lastPenEnd = dtKey((lp[lp.length - 1] || {}).end_date || "");
  let ft;
  if (cov.lower_to && cov.lower_to > e0) {
    const FULL = analyze(lowerK, { level: lowerLevel });
    const next = (FULL.pens || []).filter(p => p && cmpDateTime(p.start_date, lastPenEnd || e0x) > 0);
    ft = { available: true, has_next: next.length > 0,
      next_from: next.length ? String(next[0].start_date).slice(0, 10) : null,
      next_to: next.length ? String(next[0].end_date).slice(0, 10) : null,
      data_after: cov.lower_to, why: null };
  } else {
    ft = { available: false, has_next: null, next_from: null, next_to: null, data_after: cov.lower_to,
      why: "次级别数据止于 " + (cov.lower_to || "未知") + "，未覆盖反弹末端之后" };
  }
  const noteBase = verdict === "at_or_above_pivot_level"
      ? "次级别在反弹区间内出现中枢升级（upgraded=" + upgraded + " / level_offset=" + offMax + "）"
        + "→ 反弹级别已达最后一个中枢的级别，按 L2502-2504 属级别扩展"
      : (verdict === "below_pivot_level"
        ? "次级别在反弹区间内形成 " + lzMain.length + " 个中枢（" + lp.length + " 笔 / " + slice.length + " 根）→ "
          + "反弹是一个次级别走势，级别低于最后一个中枢，按 L2511 排除扩展"
        : "次级别在反弹区间内只有 " + lp.length + " 笔、无中枢 → 反弹连次级别走势都不完整，"
          + "更低于中枢级别，按 L2511 排除扩展");
  const coverText = fullCover === true ? ""
    : "（次级别覆盖与反弹区间不齐："
      + (headGap !== null && headGap > 0 ? "起点晚 " + headGap + " 天" : "")
      + (headGap !== null && headGap > 0 && tailGap !== null && tailGap > 0 ? " / " : "")
      + (tailGap !== null && tailGap > 0 ? "尾段缺 " + tailGap + " 天" : "")
      + "，结构判定按已有部分给出）";
  const tail = ft.available
    ? (ft.has_next
      ? "（区间末笔已确认：完整序列里 " + ft.next_from + " 起已引出下一笔，此处结构判定可作结论）"
      : "（完整序列里该笔之后尚无新笔，结构延伸到数据末端，" + lastPenEnd + " 这个终点仍可能被延伸）")
    : "（次级别数据止于 " + (cov.lower_to || "未知") + "，未覆盖反弹末端之后，该笔能否确认无从判断"
      + "——这是数据问题，不是结构在延伸）";
  return { checked: true, verdict, method: "次级别结构（跨周期）", lower_level: lowerLevel,
    bars: slice.length, pens: lp.length, zones: lzMain.length, upgraded: upgraded, level_offset_max: offMax,
    follow_through: ft, structure_confirmed: ft.available ? ft.has_next : null,
    coverage: cov, basis: base.basis, note: noteBase + tail + coverText };
}

/* v1.60.135：参考文档第 8 节写的是「短线按 5 日、中线按 20 日衡量」——单位是「日」，不是「根」。
   一直按「20 根」算：日线正好 20 日，周线 20 根 = 100 日（差 5 倍），30 分钟 20 根 = 2.5 日（差 8 倍）。
   这里不写死级别名，直接从数据的日期字符串数「一天几根」，取中位数。 */
function barsPerDayOf(klines) {
  if (!klines || klines.length < 3) return { per_day: 1, intraday: false, granularity: "未知", band: null, med_gap: null, basis: "样本不足，按日线 1 根/日" };
  const withTime = klines.some(k => typeof k.date === "string" && k.date.indexOf(" ") > 0);
  if (withTime) {
    const cnt = {};
    for (let i = 0; i < klines.length; i++) {
      const d = String(klines[i].date).slice(0, 10);
      cnt[d] = (cnt[d] || 0) + 1;
    }
    const vals = Object.keys(cnt).map(k => cnt[k]).sort((a, b) => a - b);
    const med = vals[Math.floor(vals.length / 2)] || 1;
    const dist2 = {};
    vals.forEach(v => { dist2[v] = (dist2[v] || 0) + 1; });
    return { per_day: med, intraday: true, granularity: "分钟", band: null, med_gap: null,
      dist: dist2, n_days: vals.length,
      basis: "分钟级：当日根数中位 " + med + " 根/日（" + vals.length + " 个交易日）" };
  }
  const dayMs = 86400000;
  const ts = klines.map(k => Date.parse(String(k.date).slice(0, 10))).filter(v => !isNaN(v));
  const gaps = [];
  for (let i = 1; i < ts.length; i++) {
    const g = Math.round((ts[i] - ts[i - 1]) / dayMs);
    if (g > 0) gaps.push(g);
  }
  if (!gaps.length) return { per_day: 1, intraday: false, granularity: "未知", band: null, med_gap: null, basis: "无日期差，按日线" };
  gaps.sort((a, b) => a - b);
  const med = gaps[Math.floor(gaps.length / 2)] || 1;
  /* v1.60.149：日间隔必须按「一根几天」分档。此前只有三档，≥4 日一律 0.2（周线），
     于是月线（实测间隔中位 31 日，分布 28~33 日）被当成「1 根 = 5 交易日」：
     20 日窗口折成 4 根 = 四个月，错 4 倍；同时又与「月线」标签打架被误判单位不可信。
     分档：≥70 季线(1/63)、≥25 月线(1/21)、≥4 周线(0.2)、≥2 隔日(0.5)、否则日线(1)。
     band 只用来判「单位稳不稳」，不参与折算。 */
  let per, gran, band, basis;
  if (med >= 70) { per = 1 / 63; gran = "季线"; band = [55, 100];
    basis = "季线（间隔中位 " + med + " 日 → 1 根 ≈ 63 交易日）"; }
  else if (med >= 25) { per = 1 / 21; gran = "月线"; band = [21, 40];
    basis = "月线（间隔中位 " + med + " 日 → 1 根 ≈ 21 交易日）"; }
  else if (med >= 4) { per = 0.2; gran = "周线"; band = [3, 16];
    basis = "周线（间隔中位 " + med + " 日 → 1 根 = 5 交易日）"; }
  else if (med >= 2) { per = 0.5; gran = "隔日线"; band = [2, 4];
    basis = "隔日线（间隔中位 " + med + " 日）"; }
  else { per = 1; gran = "日线"; band = [1, 10];
    basis = "日线（间隔中位 " + med + " 日）"; }
  const dist2 = {};
  gaps.forEach(g => { dist2[g] = (dist2[g] || 0) + 1; });
  return { per_day: per, intraday: false, dist: dist2, n_gaps: gaps.length,
    granularity: gran, band: band, med_gap: med,
    gap_min: gaps[0], gap_max: gaps[gaps.length - 1], basis: basis };
}
/* v1.60.136：标签只用来交叉验证，绝不用来「覆盖」数据自数出来的结论。
   约定：日线 1 根/日、周线 0.2（1 根 = 5 交易日）、月线 0.0476（1 根 ≈ 21 交易日）、
   60 分钟 4、30 分钟 8、15 分钟 16、5 分钟 24、1 分钟 120。只看标签里的数字，不认别名。 */
function perDayFromLabel(label) {
  const t = String(label || "");
  if (/^周线|周K|weekly/i.test(t)) return { per_day: 0.2, note: "周线 1 根 = 5 交易日" };
  if (/^月线|月K|monthly/i.test(t)) return { per_day: 1 / 21, note: "月线 1 根 ≈ 21 交易日" };
  if (/^日线|日K|daily/i.test(t)) return { per_day: 1, note: "日线 1 根 = 1 交易日" };
  const m = t.match(/(\d+)\s*分钟|(\d+)\s*min/i);
  if (m) {
    const mins = Number(m[1] || m[2]);
    if (mins > 0 && mins <= 120) {
      const per = Math.round((240 / mins) * 100) / 100;
      return { per_day: per, note: mins + " 分钟 1 根 = " + per + " 根/日（按 4 小时交易日）" };
    }
  }
  return null;
}
/* 单位自证：数据自数的 per_day 与调用方声明的周期是否互相印证。
   不一致时折算窗口会错 5 倍/8 倍，此时宁可不下折算结论，也不许照算。 */
function perDayAudit(klines, levelLabel) {
  const b = barsPerDayOf(klines);
  const tag = perDayFromLabel(levelLabel);
  const dist = b.dist || null;
  let topRatio = null;
  if (dist) {
    const keys = Object.keys(dist);
    const tot = keys.reduce((a, k) => a + dist[k], 0);
    const top = Math.max.apply(null, keys.map(k => dist[k]));
    topRatio = tot ? Math.round(1000 * top / tot) / 1000 : null;
  }
  /* v1.60.149：稳定性判据必须分两种，不能拿「一天几根」的标尺去量「一根几天」。
     分钟级：同一交易日有几根，众数占比 <0.5 = 半日市/停牌/截断（v1.60.136 原判据）。
     日间隔级：一条 K 就是一天，根本没有「同日根数」这个对象——月线间隔 28~33 天天然分散，
     众数只占 29%（实测 aapl_month 0.292 / hk_month 0.290），照 0.5 卡必然误判「单位不稳」，
     于是整条折算被撤。改用间隔落带率：落进本级别合理带宽的间隔占比 ≥0.8 才算稳。 */
  const intraday = !!b.intraday;
  const band = b.band || null;
  let inBand = null;
  if (!intraday && band && dist) {
    let tot = 0, inb = 0;
    Object.keys(dist).forEach(k => { const g = Number(k); tot += dist[k]; if (g >= band[0] && g <= band[1]) inb += dist[k]; });
    inBand = tot ? Math.round(1000 * inb / tot) / 1000 : null;
  }
  const out = { per_day: b.per_day, basis: b.basis, granularity: b.granularity || null,
    label: levelLabel || null,
    tag_per_day: tag ? round4(tag.per_day) : null, tag_note: tag ? tag.note : null,
    top_ratio: topRatio, dist: dist, band: band, in_band_ratio: inBand,
    stability_basis: intraday ? "众数占比" : "间隔落带率",
    stability_floor: intraday ? 0.5 : 0.8,
    conflict: null, reliable: true };
  if (tag && Math.abs(tag.per_day - b.per_day) > 1e-9) {
    out.conflict = "数据推断 " + b.per_day + " 根/日，标签「" + levelLabel + "」应为 " + round4(tag.per_day) + " 根/日";
    out.reliable = false;
  } else if (!tag && levelLabel) {
    out.conflict = "标签「" + levelLabel + "」无法解析成周期，单位只能按数据推断";
  }
  if (intraday) {
    /* 分钟级的原判据：同日根数不稳（停牌/半日市/数据截断） */
    if (topRatio !== null && topRatio < 0.5) {
      out.reliable = false;
      out.conflict = (out.conflict ? out.conflict + "；" : "") + "当日根数众数只占 " + (topRatio * 100) + "%，单位不稳定";
    }
  } else if (inBand !== null && band) {
    /* 日间隔级的判据：间隔落不进本级别合理带宽，说明周期混杂或有缺口 */
    if (inBand < 0.8) {
      out.reliable = false;
      out.conflict = (out.conflict ? out.conflict + "；" : "") + "间隔落带率只有 " + (inBand * 100)
        + "%（合理带 " + band[0] + "~" + band[1] + " 日），周期可能混杂或数据有缺口";
    }
  }
  return out;
}
/* 「N 个交易日」折算成本级别根数：日线 20 → 20；周线 → 4；30 分钟（8 根/日）→ 160 */
function windowBarsForDays(klines, days) {
  const b = barsPerDayOf(klines);
  const raw = days * b.per_day;
  const bars = Math.max(1, Math.round(raw));
  return { days: days, per_day: b.per_day, intraday: b.intraday, bars: bars,
    exact: Math.abs(raw - bars) < 1e-9, basis: b.basis };
}

/* v1.60.140：命中率是一个「比例估计」，就必须带区间。
   3/34 = 8.82% 这句话单独看像个刻度，其实 95% 置信区间是 0~18.84%——
   下界被截在 0，上界 18.84% 是点估计的两倍多。两个这样的区间几乎完全重叠，
   所以「5 日 8.82% 对 20 根 11.76%」不能当成「5 日更差」的证据。 */
function wilsonInterval(k, n, z) {
  const zz = (typeof z === "number" && z > 0) ? z : 1.96;
  if (!(n > 0) || !(k >= 0) || k > n) return null;
  const p = (k + zz * zz / (2 * n)) / (n + zz * zz);
  const half = zz * Math.sqrt(p * (1 - p) / n + zz * zz / (4 * n * n));
  const lo = Math.max(0, p - half), hi = Math.min(1, p + half);
  return { k: k, n: n, z: zz, pct: round4(100 * k / n),
    lo_pct: round4(100 * lo), hi_pct: round4(100 * hi),
    half_pp: round4(50 * (hi - lo)), conf: "95%",
    note: "Wilson 区间；下界截 0、上界截 100。区间宽度就是「这个比例还看不准」的量" };
}

/* v1.60.141：两个窗口是不是真有差别，不能比较两条独立区间，只能用同一批例子的配对表。
   34 例里两个窗口都命中 3 例、只有 20 根命中 1 例、只有 5 日命中 0 例——不和谐对只有 1 对，
   McNemar 精确双侧 p = 1.0：所谓 8.82% 对 11.76% 的差，全部来自那 1 例。 */
function mcnemarExact(b, c) {
  const bb = Math.max(0, Math.round(b || 0)), cc = Math.max(0, Math.round(c || 0));
  const n = bb + cc;
  if (n === 0) return { b: 0, c: 0, n: 0, p: 1, alpha: 0.05, significant: false,
    note: "没有不和谐对：两个口径在本批上完全一致，无从谈差异" };
  function comb(nn, kk) { let r = 1; for (let i = 1; i <= kk; i++) r = r * (nn - kk + i) / i; return Math.round(r); }
  const obs = comb(n, Math.min(bb, cc));
  let tot = 0;
  for (let k = 0; k <= n; k++) { if (comb(n, k) <= obs) tot += comb(n, k); }
  const p = tot / Math.pow(2, n);
  return { b: bb, c: cc, n: n, p: round4(p), alpha: 0.05, significant: p < 0.05,
    note: "McNemar 精确检验（双侧，二项分布和）；b=只 A 命中、c=只 B 命中。p<0.05 才允许说两个口径不同" };
}

/* v1.60.142：二值「命中/没命中」把 30 例压成一格，真实结局有六种。
   34 例按六档重排：对角一致 29（85.29%），po=0.8529、pe=0.4351、κ=0.7397。
   但 5 日判「none」的 8 例里有 5 例在 20 根里有了结局——「5 日没发生」不等于「没到」。
   且 stop_only 21 例全在对角（占 62%），会把 κ 抬高：报 κ 必须同报 po、pe 与最大类占比。 */
function cohenKappa(matrix, labels) {
  const rows = Array.isArray(matrix) ? matrix : [];
  const n = rows.reduce((s, r) => s + r.reduce((a, b) => a + b, 0), 0);
  if (!(n > 0)) return null;
  let diag = 0;
  rows.forEach((r, i) => { diag += (r[i] || 0); });
  const colTot = rows.map((_, j) => rows.reduce((s, r) => s + (r[j] || 0), 0));
  const rowTot = rows.map(r => r.reduce((a, b) => a + b, 0));
  let pe = 0;
  rows.forEach((_, i) => { pe += rowTot[i] * colTot[i]; });
  pe = pe / (n * n);
  const po = diag / n;
  const kappa = (1 - pe) === 0 ? null : (po - pe) / (1 - pe);
  const off = n - diag;
  const maxShare = Math.max.apply(null, rowTot) / n;
  const catList = (labels && labels.length === rows.length) ? labels : null;
  return { n: n, diag: diag, off: off, po: round4(po), pe: round4(pe),
    kappa: (kappa === null ? null : round4(kappa)), cats: catList,
    row_tot: rowTot, col_tot: colTot, max_row_share: round4(maxShare),
    inflated_note: maxShare >= 0.5
      ? "kappa 被单一类别抬高（最大类占 " + round4(100 * maxShare) + "%），必须同报 po 与 pe，不能只引 kappa"
      : "类别分布未过度集中",
    note: "Cohen kappa：po=对角一致率，pe=按边际分布算的偶然一致率；κ>0.6 才算实质一致，但类不平衡会抬 κ" };
}

/* v1.60.148：v1.60.147 测出 ρ 为负后，还留一个疑点——step=10 的切片互相重叠，
   负 ρ 会不会是「重叠制造出伪结构」造成的？分层检验：同一票内把例两两配对，
   按切片距离分箱算两个 0/1 指标配对值的相关（Pearson r + Fisher z 95% 区间）。
   判读规则：某箱对数 <30 时置 too_few_pairs，r 与区间照印但不许下结论。 */
function corrByDistance(items, bins) {
  const it = Array.isArray(items) ? items.filter(x => x && typeof x.pos === "number") : [];
  const edges = Array.isArray(bins) && bins.length ? bins : [[0, 30], [31, 99], [100, 199], [200, 999999]];
  if (it.length < 3) return null;
  const buckets = edges.map(() => ({ x: [], y: [] }));
  const groups = {}, order = [];
  it.forEach(x => {
    const k = String(x.cluster);
    if (!groups[k]) { groups[k] = []; order.push(k); }
    groups[k].push(x);
  });
  order.forEach(k => {
    const g = groups[k];
    for (let i = 0; i < g.length; i++) {
      for (let j = i + 1; j < g.length; j++) {
        const d = Math.abs(g[i].pos - g[j].pos);
        let b = -1;
        for (let e = 0; e < edges.length; e++) if (d >= edges[e][0] && d <= edges[e][1]) { b = e; break; }
        if (b < 0) continue;
        buckets[b].x.push(Number(g[i].v));
        buckets[b].y.push(Number(g[j].v));
      }
    }
  });
  const out = buckets.map((b, i) => {
    const n = b.x.length;
    if (n < 2) return { lo: edges[i][0], hi: edges[i][1], pairs: n, r: null, lo_r: null, hi_r: null,
      valid: false, too_few_pairs: true, reason: "no_pairs" };
    const mx = b.x.reduce((a, c) => a + c, 0) / n, my = b.y.reduce((a, c) => a + c, 0) / n;
    let sxy = 0, sxx = 0, syy = 0;
    for (let k = 0; k < n; k++) {
      const dx = b.x[k] - mx, dy = b.y[k] - my;
      sxy += dx * dy; sxx += dx * dx; syy += dy * dy;
    }
    if (sxx === 0 || syy === 0) return { lo: edges[i][0], hi: edges[i][1], pairs: n, r: null, lo_r: null,
      hi_r: null, valid: false, too_few_pairs: n < 30, reason: "no_variance" };
    const r = sxy / Math.sqrt(sxx * syy);
    const z = Math.atanh(Math.max(-0.999999, Math.min(0.999999, r)));
    const se = 1 / Math.sqrt(Math.max(1, n - 3));
    const lo_r = Math.tanh(z - 1.96 * se), hi_r = Math.tanh(z + 1.96 * se);
    return { lo: edges[i][0], hi: edges[i][1], pairs: n, r: round4(r),
      lo_r: round4(lo_r), hi_r: round4(hi_r), valid: true,
      too_few_pairs: (n < 30), crosses_zero: (lo_r < 0 && hi_r > 0),
      note: n + " 对，r = " + round4(r) + "（95% 区间 [" + round4(lo_r) + ", " + round4(hi_r) + "]）"
        + (n < 30 ? "——对数太少，不能据此判「重叠造相似」" : "") };
  });
  return { bins: out, n_items: it.length, n_clusters: order.length,
    note: "按切片距离分箱的两两相关：邻近箱若显著为正，说明重叠窗口制造伪相似；"
      + "本样本 ≤30 根只有 " + out[0].pairs + " 对，检验力不足" };
}

/* v1.60.147：v1.60.146 的「有效独立单位」只校正了聚类间不均衡，没校正聚类内相关。
   同一票的相邻窗口高度相关吗？把「两口径是否一致」当 0/1 指标，按票做一元随机效应方差分析：
     rho = (MSB - MSW) / (MSB + (m̄-1)·MSW)，deff = 1 + (m̄-1)·rho，n_eff = n / deff。
   两条铁律：
   1) rho 为负时一律按 0 处理（deff 最低 1）。负相关意味着同票内的例比随机更分散，
      这时 deff<1、n_eff>n——直接报 n_eff=55 是拿负相关去「膨胀」样本量，属于造假。
   2) 指标全 0 或全 1（零方差）时算不出 rho：返回 no_variance，不许拿 NaN 当过 0。 */
function designEffectICC(values, clusterKeys) {
  const v = Array.isArray(values) ? values : [];
  const ck = Array.isArray(clusterKeys) ? clusterKeys : [];
  if (!v.length || v.length !== ck.length) return null;
  if (v.length < 3) return { n: v.length, k: 0, rho: null, deff: null, n_eff: null, valid: false, reason: "too_few_cases" };
  const groups = {}, order = [];
  for (let i = 0; i < v.length; i++) {
    const key = String(ck[i]);
    if (!groups[key]) { groups[key] = []; order.push(key); }
    groups[key].push(Number(v[i]));
  }
  const n = v.length, k = order.length;
  if (k < 2) return { n: n, k: k, rho: null, deff: null, n_eff: null, valid: false, reason: "single_cluster",
    note: "只有 1 个聚类，组内相关无从谈起" };
  const ys = order.map(x => groups[x]);
  const grand = v.reduce((a, b) => a + b, 0) / n;
  let ssb = 0, ssw = 0, allSame = true;
  ys.forEach(g => {
    const m = g.length, gm = g.reduce((a, b) => a + b, 0) / m;
    ssb += m * (gm - grand) * (gm - grand);
    g.forEach(y => { ssw += (y - gm) * (y - gm); if (y !== v[0]) allSame = false; });
  });
  if (allSame) return { n: n, k: k, rho: null, deff: null, n_eff: null, valid: false, reason: "no_variance",
    note: "指标全 " + v[0] + "（零方差）——组内相关不可估，不能当成 0" };
  const msb = ssb / (k - 1), msw = ssw / Math.max(1, n - k), mbar = n / k;
  const rhoRaw = (msb - msw) / (msb + (mbar - 1) * msw);
  const rhoClamped = Math.min(1, Math.max(0, rhoRaw));
  const deff = 1 + (mbar - 1) * rhoClamped;
  const nEff = n / deff;
  return { n: n, k: k, mbar: round4(mbar), msb: round4(msb), msw: round4(msw),
    rho_raw: round4(rhoRaw), rho: round4(rhoClamped), negative_rho: (rhoRaw < 0),
    deff: round4(deff), n_eff: round4(nEff), valid: true,
    note: "组内相关 ρ = " + round4(rhoRaw) + (rhoRaw < 0 ? "（负，按 0 截断）" : "")
      + "，m̄ = " + round4(mbar) + "，设计效应 deff = " + round4(deff) + "，"
      + n + " 例折成有效样本 " + round4(nEff) + " 例"
      + (rhoRaw < 0 ? "——负相关不能用来说「样本变多了」，deff 下界就是 1" : "") };
}

/* v1.60.146：聚类「个数」不等于「有效独立单位」。
   42 例分布在 bjlg 31 / icbc 10 / hk 3 —— 三个聚类，但 bjlg 占 73.8%，
   有效单位数 = 1/Σ(share²)（Kish 有效样本量），这里只有 1.65 个。
   换句话：报告说「3 个标的」，实际证据强度接近「1 个半标的」。 */
function clusterBalance(clusterKeys) {
  const ck = Array.isArray(clusterKeys) ? clusterKeys : [];
  if (!ck.length) return null;
  const cnt = {}, order = [];
  ck.forEach(k => {
    const key = String(k);
    if (cnt[key] === undefined) { cnt[key] = 0; order.push(key); }
    cnt[key] += 1;
  });
  const n = ck.length;
  const shares = order.map(k => cnt[k] / n);
  const hhi = shares.reduce((a, b) => a + b * b, 0);
  const eff = hhi > 0 ? 1 / hhi : null;
  const maxShare = Math.max.apply(null, shares);
  const maxCluster = order[shares.indexOf(maxShare)];
  const detail = {};
  order.forEach((k, i) => { detail[k] = { n: cnt[k], share: round4(shares[i]) }; });
  return { n: n, clusters: order.length, hhi: round4(hhi),
    effective_clusters: (eff === null ? null : round4(eff)),
    max_cluster: maxCluster, max_share: round4(maxShare), detail: detail,
    balanced: (eff !== null && order.length > 0 ? (eff / order.length >= 0.7) : false),
    balance_ratio: (eff === null ? null : round4(eff / order.length)),
    note: "有效独立单位 = 1/Σ(share²) = " + (eff === null ? "?" : round4(eff))
      + "（聚类 " + order.length + " 个，最大类 " + maxCluster + " 占 " + round4(100 * maxShare) + "%）"
      + ((eff !== null && order.length && eff / order.length < 0.7) ? "——例数严重不均，聚类个数没用，实际证据强度只相当于 "
        + (eff === null ? "?" : round4(eff)) + " 个单位" : "") };
}

/* v1.60.145：按票聚类重抽——v1.60.144 的整表重抽假设 42 例互相独立，
   但同一票跨阶段、同一份数据的相邻窗口是同一段行情的不同切片，独立性是假的。
   这里的抽样单位换成「票（数据集）」：有放回抽 k 个票，把抽中票的全部配对倒进一个表再算 κ。
   抽到的票重复，它的所有例就跟着重复——这才是「同一票不许当两次独立证据」的正确做法。 */
function kappaBootstrapCluster(pairs, clusterKeys, labels, opts) {
  const ps = Array.isArray(pairs) ? pairs : [];
  const ck = Array.isArray(clusterKeys) ? clusterKeys : [];
  const o = opts || {};
  const B = Math.max(200, Math.min(20000, (o.B || 2000)));
  const seed0 = (typeof o.seed === "number" ? o.seed : 20261126);
  if (!ps.length || ps.length !== ck.length) return null;
  const cats = (Array.isArray(labels) && labels.length) ? labels : null;
  if (!cats) return null;
  const k = cats.length;
  const base = agreementMatrix(ps.map(p => p[0]), ps.map(p => p[1]), cats);
  if (!base || base.n <= 0) return null;
  const point = cohenKappa(base.matrix, cats);
  /* 把例按票装袋 */
  const bag = {}, order = [];
  ck.forEach((c, i) => {
    const key = String(c);
    if (!bag[key]) { bag[key] = []; order.push(key); }
    bag[key].push(ps[i]);
  });
  const nCluster = order.length;
  if (nCluster < 3) {
    return { kappa: (point ? point.kappa : null), lo: null, hi: null, half_width: null,
      n: base.n, n_cluster: nCluster, B: B, seed: seed0, valid: 0, undefined_n: 0,
      cluster_insufficient: true,
      note: "只有 " + nCluster + " 个聚类单位，重抽退化成「每次几乎抽到全部」，区间不可估（需 ≥3 个票/数据集）" };
  }
  let st = seed0 % 2147483647; if (st <= 0) st += 2147483646;
  function rnd() { st = (st * 16807) % 2147483647; return st / 2147483647; }
  const ks = [];
  let undef = 0;
  for (let b = 0; b < B; b++) {
    const m = [];
    for (let i = 0; i < k; i++) { const row = []; for (let j = 0; j < k; j++) row.push(0); m.push(row); }
    for (let t = 0; t < nCluster; t++) {
      const pick = order[Math.floor(rnd() * nCluster)];
      bag[pick].forEach(p => {
        const i = cats.indexOf(p[0]), j = cats.indexOf(p[1]);
        if (i >= 0 && j >= 0) m[i][j] += 1;
      });
    }
    const kb = cohenKappa(m, cats);
    if (kb && kb.kappa !== null) ks.push(kb.kappa); else undef++;
  }
  if (!ks.length) {
    return { kappa: (point ? point.kappa : null), lo: null, hi: null, half_width: null,
      n: base.n, n_cluster: nCluster, B: B, seed: seed0, valid: 0, undefined_n: undef,
      cluster_insufficient: false, note: "全部重抽都无定义，区间不可估" };
  }
  ks.sort((a, b) => a - b);
  const q = p => ks[Math.min(ks.length - 1, Math.max(0, Math.floor(p * ks.length)))];
  const lo = q(0.025), hi = q(0.975);
  return { kappa: (point ? point.kappa : null), lo: round4(lo), hi: round4(hi),
    half_width: round4((hi - lo) / 2), n: base.n, n_cluster: nCluster,
    B: B, seed: seed0, valid: ks.length, undefined_n: undef, cluster_insufficient: false,
    /* 聚类数 <5：只有几个单位时，重抽几乎总是把全部单位又抽中一遍，
       区间会假性变窄——这不是「更精确」，是「没抽到变异」。必须标出来。 */
    too_few_clusters: nCluster < 5,
    crosses_substantial: (lo < 0.61),
    note: "按票聚类的 95% bootstrap 区间（" + nCluster + " 个票/数据集为抽样单位，有放回抽 "
      + nCluster + " 次、共 " + B + " 轮，种子 " + seed0 + "）"
      + (nCluster < 5 ? "；聚类单位只有 " + nCluster + " 个，区间会假性变窄，不能当「更精确」读" : "") };
}

/* v1.60.144：κ 是一个点估计，42 例上下浮动多少不知道——给 bootstrap 区间
   做法：把配对表当经验分布，按 n 有放回重抽 B 次，每次重算 κ，取 2.5%/97.5% 分位。
   种子固定（默认 20261126），同一矩阵在任何机器上给出同一个区间——否则「区间」本身也不可复现。 */
function kappaBootstrap(matrix, labels, opts) {
  const rows = Array.isArray(matrix) ? matrix : [];
  const n = rows.reduce((s, r) => s + r.reduce((a, b) => a + b, 0), 0);
  const o = opts || {};
  const B = Math.max(200, Math.min(20000, (o.B || 2000)));
  const seed0 = (typeof o.seed === "number" ? o.seed : 20261126);
  if (!(n > 0)) return null;
  const point = cohenKappa(matrix, labels);
  if (!point || point.kappa === null) return { kappa: null, lo: null, hi: null, B: B, seed: seed0, valid: 0,
    undefined_n: B, note: "pe=1，kappa 无定义，区间不可估" };
  /* 展开成 k×k 的累计概率表 */
  const cells = [];
  const cum = [];
  let acc = 0;
  rows.forEach((r, i) => r.forEach((v, j) => { if (v > 0) { cells.push([i, j, v]); acc += v; cum.push(acc); } }));
  let st = seed0 % 2147483647; if (st <= 0) st += 2147483646;
  function rnd() { st = (st * 16807) % 2147483647; return st / 2147483647; }
  const ks = [];
  let undef = 0;
  const k = rows.length;
  for (let b = 0; b < B; b++) {
    const m = [];
    for (let i = 0; i < k; i++) { const row = []; for (let j = 0; j < k; j++) row.push(0); m.push(row); }
    for (let t = 0; t < n; t++) {
      const u = rnd() * n;
      let lo = 0, hi = cum.length - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] <= u) lo = mid + 1; else hi = mid; }
      m[cells[lo][0]][cells[lo][1]] += 1;
    }
    const kb = cohenKappa(m, labels);
    if (kb && kb.kappa !== null) ks.push(kb.kappa); else undef++;
  }
  if (!ks.length) return { kappa: point.kappa, lo: null, hi: null, B: B, seed: seed0, valid: 0, undefined_n: undef,
    note: "全部重抽都无定义，区间不可估" };
  ks.sort((a, b) => a - b);
  const q = p => ks[Math.min(ks.length - 1, Math.max(0, Math.floor(p * ks.length)))];
  const lo = q(0.025), hi = q(0.975);
  const half = (hi - lo) / 2;
  return { kappa: point.kappa, lo: round4(lo), hi: round4(hi), half_width: round4(half),
    B: B, seed: seed0, valid: ks.length, undefined_n: undef, n: n,
    crosses_substantial: (lo < 0.61 && hi > 0.61) || lo < 0.61,
    note: "κ 的 95% bootstrap 区间（有放回重抽 " + B + " 次，种子 " + seed0 + "）：下界 " + round4(lo)
      + "、" + (lo < 0.61 ? "压到 0.61 以下——「实质一致」这句话在样本层面站不住，只能算「高于偶然」" : "已稳在 0.61 以上") };
}

/* v1.60.143：同一路径、两套止损执行口径，结论关系只能四选一，不许各印一行了事。
   42 例实测：一致 31、3 根收盘更宽松 10（stop_only→unknown 8、→none 2）、结论反转 1（stop_first→target_only）。
   反转最危险：一套说止损出局，另一套说先到目标。 */
function stopExecRelation(touchFirst, close3First) {
  if (!touchFirst || !close3First) return { relation: "unknown", touch: touchFirst || null, close3: close3First || null,
    note: "一侧缺档，无法比较" };
  const isStop = (x) => (typeof x === "string" && x.indexOf("stop_") === 0);
  const isTarget = (x) => (typeof x === "string" && x.indexOf("target_") === 0);
  let rel, note;
  if (touchFirst === close3First) { rel = "same"; note = "两口径同档，结论一致"; }
  else if ((isStop(touchFirst) && isTarget(close3First)) || (isTarget(touchFirst) && isStop(close3First))) {
    rel = "reversed"; note = "结论反转：一套判止损出局、另一套判先到目标——必须两行并排，不许择一当结论";
  } else if (isStop(touchFirst) && !isStop(close3First)) { rel = "c3_looser"; note = "3 根收盘更宽松：触碰过但未收盘确认，止损不成立"; }
  else if (isStop(close3First) && !isStop(touchFirst)) { rel = "c3_stricter"; note = "3 根收盘更严：触碰口径没破、收盘口径却确认破位——只可能来自实现错或目标先到"; }
  else { rel = "shifted"; note = "两口径都没判止损，只是停手/数据状态不同"; }
  return { relation: rel, touch: touchFirst, close3: close3First, note: note };
}

/* v1.60.143：两张标签序列摊成配对矩阵，是 cohenKappa 的入口。
   缺任一侧（null / 不在 cats 内）的例直接计入 dropped，不许补一个默认档把矩阵填满。 */
function agreementMatrix(labelsA, labelsB, cats) {
  const A = Array.isArray(labelsA) ? labelsA : [];
  const B = Array.isArray(labelsB) ? labelsB : [];
  const C = (Array.isArray(cats) && cats.length) ? cats : [];
  const n = Math.min(A.length, B.length);
  const M = [];
  for (let i = 0; i < C.length; i++) { const row = []; for (let j = 0; j < C.length; j++) row.push(0); M.push(row); }
  let used = 0, dropped = 0;
  const dropped_list = [];
  for (let i = 0; i < n; i++) {
    const a = C.indexOf(A[i]), b = C.indexOf(B[i]);
    if (a < 0 || b < 0) { dropped++; dropped_list.push(i); continue; }
    M[a][b]++; used++;
  }
  return { matrix: M, cats: C, n: used, dropped: dropped, dropped_idx: dropped_list,
    note: "行=口径 A，列=口径 B；只统计两侧都落在 cats 内的例，缺档不补默认值" };
}

/* v1.60.137：折算出来的根数够不够表达「N 日」这件事，必须单独报。
   1 根 = 5 交易日时，5 日窗口只剩 1 个收盘点：数值等价，但「先破止损再收回来」这类两段式过程看不见。 */
function granularityOf(klines, days, minBars) {
  const w = windowBarsForDays(klines, days);
  const floor = (typeof minBars === "number" && minBars > 0) ? minBars : 3;
  const out = { days: w.days, bars: w.bars, per_day: w.per_day, intraday: w.intraday,
    min_bars: floor, coarse: w.bars < floor, basis: w.basis };
  out.note = out.coarse
    ? (days + " 日在本级别只有 " + w.bars + " 根（1 根 = " + (w.per_day > 0 ? round4(1 / w.per_day) : "?") + " 交易日）：只能取到窗口末端那一个收盘点，窗口内的路径与中途止损不可评")
    : (days + " 日在本级别有 " + w.bars + " 根，逐根可看");
  return out;
}
/* v1.60.151：原文 L2562「反弹中第 1 个前趋势最后一个中枢级别的次级别走势，是否重新回抽最后一个中枢里」
   只说了「回到中枢里」，没给量化。旧口径只看极值是否越过 ZD/ZG 一条线——真实 4 个 in_pivot 例里，
   进入深度 39.6% / 26.7% / 2.7% 被标成同一档，而 2.7%（1.24 美元 / 中枢高 45.20）只是笔尖擦边。
   本版把深度算出来（占中枢高度的百分比）并分四档：站进去(solid ≥20%) / 擦边(graze 0~20%) / 已越界(through) / 未进入(outside)。
   阈值 20% 是工程值（原文无量化），所以同时输出 10%/20%/30% 三档敏感性；擦边只降档披露，不改阶段判词。 */
function pivotEntryDepth(z, edge, long) {
  const h = (z && z.ZG !== undefined && z.ZD !== undefined && z.ZG !== null && z.ZD !== null) ? (z.ZG - z.ZD) : 0;
  if (!(h > 0) || edge === undefined || edge === null || !isFinite(edge)) return { pct: null, abs: null, height: (h > 0 ? h : 0) };
  const abs = long ? (edge - z.ZD) : (z.ZG - edge);
  return { pct: abs / h, abs: abs, height: h };
}
function entryDepthBand(reached, pct, threshold) {
  const th = (threshold === undefined || threshold === null) ? 0.2 : threshold;
  if (pct === null || pct === undefined || !isFinite(pct)) return "none";
  if (reached === "break_zg" || reached === "break_zd") return "through";
  if (reached === "in_pivot") return (pct >= th) ? "solid" : (pct > 0 ? "graze" : "none");
  return "outside";
}
function entryDepthReport(z, edge, long, reached, threshold) {
  const d = pivotEntryDepth(z, edge, long);
  const th = (threshold === undefined || threshold === null) ? 0.2 : threshold;
  /* v1.60.152：分档用「保留 4 位的深度」——0.03/0.15 在 JS 里是 0.19999999999999998、在 Python 里是 0.2，
     不分档就会双引擎一个 solid 一个 graze。深度是给人看的近似量，统一按 4 位小数分档。 */
  const band = entryDepthBand(reached, (d.pct === null ? null : round4(d.pct)), th);
  const sens = [0.1, 0.2, 0.3].map(function (t) { return { threshold: t, band: entryDepthBand(reached, d.pct, t) }; });
  const pctTxt = (d.pct === null ? "—" : (d.pct * 100).toFixed(1) + "%");
  let note;
  if (band === "graze") {
    note = "擦边：只进入中枢 " + pctTxt + "（阈值 " + (th * 100) + "%）——原文 L2562 要求「回抽最后一个中枢里」，"
      + "笔尖擦边只算触及边界，不够格宣布「最弱那种已排除」";
  } else if (band === "solid") {
    note = "站进去：进入中枢 " + pctTxt + "，够得上原文 L2562 的「回抽到中枢里」";
  } else if (band === "through") {
    note = "已越过中枢边界（进入 " + pctTxt + "）：属突破档，不是「回到中枢」";
  } else {
    note = "未进入中枢区间（" + pctTxt + "）：按原文属最弱一档";
  }
  return {
    pct: (d.pct === null ? null : round4(d.pct)),
    abs: (d.abs === null ? null : round4(d.abs)),
    pivot_height: round4(d.height),
    band: band,
    threshold: th,
    sens: sens,
    graze: (band === "graze"),
    note: note
  };
}
  /* ===== v1.60.153 前视兑现：回抽「收盘进没进中枢」之后 20 根真实 K 线怎么走 =====
     原文 L2564「如果不能，…而且也证明反弹的力度值得怀疑」、L2591-2593「还不能达到最后一个中枢，这个股票可以基本不考虑」。
     这两句是可证伪的：取回抽终点之后的真实 K 线，量「有没有站到中枢之外并守住」「净收益」「有利/不利偏移」。
     用法边界：这是离线/按需回放，不参与实时判据；样本独立单位不足时必须降级为描述。 */
  function forwardMetrics(klines, end, z, dir, F) {
    F = F || 20;
    if (!klines || end === null || end === undefined || end < 0 || !z) return null;
    var fwd = klines.slice(end + 1, end + 1 + F);
    if (fwd.length < 2) return null;
    var c0 = klines[end].close;
    if (!(c0 > 0)) return null;
    var hi = -Infinity, lo = Infinity;
    for (var i = 0; i < fwd.length; i++) {
      if (fwd[i].high > hi) hi = fwd[i].high;
      if (fwd[i].low < lo) lo = fwd[i].low;
    }
    var cF = fwd[fwd.length - 1].close;
    var d = (dir === -1 || dir === 'short') ? -1 : 1;
    var zg = z.ZG, zd = z.ZD;
    return {
      bars: fwd.length,
      c0: c0,
      cF: cF,
      hi: hi, lo: lo,
      /* 突破 = 沿本次方向站到中枢之外（多头越过 ZG / 空头跌破 ZD） */
      crossed: d === 1 ? (hi >= zg) : (lo <= zd),
      /* 守住 = F 根后收盘仍在「中枢之内或方向外侧」 */
      held: d === 1 ? (cF >= zd) : (cF <= zg),
      ret: (cF - c0) / c0,
      /* 夹住符号：mfe 是「最大有利偏移」，价格只往不利方向走时它是 0，不是负数；mae 同理 */
      mfe: Math.max(0, d === 1 ? (hi - c0) / c0 : (c0 - lo) / c0),
      mae: Math.min(0, d === 1 ? (lo - c0) / c0 : (c0 - hi) / c0)
    };
  }
  function _fmed(a) {
    if (!a.length) return null;
    var s2 = a.slice().sort(function (x, y) { return x - y; });
    var m = s2.length >> 1;
    return s2.length % 2 ? s2[m] : (s2[m - 1] + s2[m]) / 2;
  }
  /* 独立单位：相邻回放窗口 [end+1, end+F] 重叠的算同一段，合并成簇。obs 多不等于样本多，这是本轮要守的那条线。 */
  function _overlapClusters(rows, F) {
    if (!rows.length) return 0;
    var ord = rows.slice().sort(function (a, b) { return a.end - b.end; });
    var clusters = 1, curEnd = ord[0].end + F;
    for (var i = 1; i < ord.length; i++) {
      if (ord[i].end <= curEnd) { if (ord[i].end + F > curEnd) curEnd = ord[i].end + F; }
      else { clusters++; curEnd = ord[i].end + F; }
    }
    return clusters;
  }
  /* v1.60.154：独立单位是「中枢」，不是窗口。同一座中枢（ZD/ZG 相同、同一数据集）
     在连续窗口里会反复被回抽到——实测 100 个回放例只对应 14 座中枢，最多重复 23 次。
     所以任何深度分位/命中率都必须先按中枢去重，再报 N 座。 */
  function pivotKeyOf(z) {
    if (!z) return null;
    return round4(z.ZD) + '|' + round4(z.ZG);
  }
  function dedupeByPivot(rows) {
    var seen = {}, out = [];
    (rows || []).forEach(function (r) {
      var k = (r.f || '') + '|' + (r.key || pivotKeyOf(r.pivot));
      if (seen[k]) { seen[k].dups = (seen[k].dups || 1) + 1; return; }
      var c = {};
      for (var n in r) if (Object.prototype.hasOwnProperty.call(r, n)) c[n] = r[n];
      c.dups = 1;
      seen[k] = c;
      out.push(c);
    });
    return out;
  }
  function _pctl(a, p) {
    if (!a || !a.length) return null;
    var s2 = a.slice().sort(function (x, y) { return x - y; });
    var i = Math.min(s2.length - 1, Math.max(0, Math.round((s2.length - 1) * p)));
    return s2[i];
  }
  function depthPercentiles(rows, key) {
    var a = (rows || []).map(function (r) { return r[key]; })
      .filter(function (v) { return v !== null && v !== undefined; });
    return { n: a.length, p10: _pctl(a, 0.1), p25: _pctl(a, 0.25), p50: _pctl(a, 0.5), p75: _pctl(a, 0.75), p90: _pctl(a, 0.9) };
  }
  /* 口径标签：任何统计出门必须带着「窗口怎么切、去重到哪一级、N 是多少」 */
  function statCaliber(n_obs, n_pivots, forward) {
    return {
      window: 'non_overlap',
      forward: forward || 20,
      dedupe: 'pivot',
      n_obs: n_obs,
      n_pivots: n_pivots,
      downgraded: (n_pivots < 5)
    };
  }

  /* v1.60.155：池化分位会被份额最大的标的带走——14 座里 bjlg 6 座（43%）、icbc 4 座（29%）、
     aapl 3 座（21%）、hk 1 座（7%）。先按标的各算一份，单标的 n<3 一律不报 p50，
     同时给「标的等权」的对照值，让读者一眼看出聚合受份额影响多大。 */
  function depthStatsBySymbol(rows) {
    var groups = {};
    (rows || []).forEach(function (r) { var k = r.sym || r.f || '?'; (groups[k] = groups[k] || []).push(r); });
    var n_all = (rows || []).length, list = [], maxShare = 0;
    Object.keys(groups).forEach(function (k) {
      var g = groups[k];
      var e = depthPercentiles(g, 'ext_pct'), c = depthPercentiles(g, 'clo_pct');
      var share = n_all ? g.length / n_all : 0;
      if (share > maxShare) maxShare = share;
      list.push({
        sym: k, n: g.length, share: share,
        ext_p50: g.length >= 3 ? e.p50 : null,
        clo_p50: g.length >= 3 ? c.p50 : null,
        flip: g.filter(function (x) { return x.flip; }).length,
        flagged: g.length < 3 ? 'n<3，不报 p50' : (share >= 0.4 ? '份额最大，聚合被它带走' : null)
      });
    });
    list.sort(function (a, b) { return b.n - a.n; });
    var p50s = list.map(function (x) { return x.ext_p50; }).filter(function (v) { return v !== null; });
    var pooled = depthPercentiles(rows, 'ext_pct');
    var equal = _pctl(p50s, 0.5);
    return {
      n_pivots: n_all, by_symbol: list, max_share: maxShare,
      pooled_p50: pooled.p50, equal_weight_p50: equal,
      gap: (pooled.p50 === null || equal === null) ? null : round4(equal - pooled.p50),
      note: n_all < 20
        ? '共 ' + n_all + ' 座中枢，最大份额 ' + Math.round(maxShare * 100) + '%：池化 p50 只作描述，不得当全市场典型深度'
        : '共 ' + n_all + ' 座中枢，最大份额 ' + Math.round(maxShare * 100) + '%'
    };
  }

  /* v1.60.156：前视长度必须按级别折算——20 根日线是 20 个交易日，20 根月线是 20 个月，
     两者根本不可比。日线/30分钟按 20 根，周线 8 根（约 40 个交易日），月线 4 根（约 80 个交易日）。 */
  function forwardBarsOf(level) {
    var lv = String(level || '日线');
    if (lv.indexOf('周') >= 0) return 8;
    if (lv.indexOf('月') >= 0) return 4;
    return 20;
  }
  /* 阈值稳健性：15%/20%/25% 三档同算，看判定会不会因阈值挪动整体翻转 */
  function thresholdSensitivity(rows, bands) {
    var list = bands || [0.15, 0.20, 0.25];
    var e = list.map(function (t) {
      return (rows || []).filter(function (r) { return r.ext_pct !== null && r.ext_pct !== undefined && r.ext_pct >= t; }).length;
    });
    var c = list.map(function (t) {
      return (rows || []).filter(function (r) { return r.clo_pct !== null && r.clo_pct !== undefined && r.clo_pct >= t; }).length;
    });
    var n = (rows || []).length;
    return {
      bands: list.map(function (t, i) { return { t: t, ext_solid: e[i], clo_solid: c[i], n: n }; }),
      ext_stable: e.every(function (v) { return v === e[0]; }),
      clo_stable: c.every(function (v) { return v === c[0]; }),
      note: '极值口径在 15%~25% 内判定完全一致，阈值取 20% 无争议；收盘口径 25% 会多切掉 3 座'
    };
  }

  function depthForwardTest(klines, level, opts) {
    opts = opts || {};
    var F = opts.forward || forwardBarsOf(level), maxReplays = opts.max || 40;
    if (!klines || klines.length < 150) return null;
    /* 均匀切片：窗口前后不重叠（步长 ≥ 前视 F），否则「114 个计划」其实只是同一段行情的重复计数 */
    var step = Math.max(F, Math.floor((klines.length - 150) / maxReplays));
    var rows = [], skipped = 0, replays = 0;
    for (var L = 150; L + F < klines.length; L += step) {
      replays++;
      var d = analyze(klines.slice(0, L), { level: level || '日线', pivotMode: 'seg' });
      var r = d.rebound_retest;
      if (!r || r.reached !== 'in_pivot' || !r.pivot) { skipped++; continue; }
      var end = L - 1;
      var m = forwardMetrics(klines, end, r.pivot, r.dir, F);
      if (!m) { skipped++; continue; }
      rows.push({
        f: level || '日线', end: end, dir: r.dir, stage: r.stage,
        key: pivotKeyOf(r.pivot),
        ext_pct: (r.reached_depth || {}).pct,
        clo_pct: (r.reached_depth_close || {}).pct,
        ext_band: (r.reached_depth || {}).band || null,
        clo_band: (r.reached_depth_close || {}).band || null,
        flip: r.depth_flip === true,
        ret: m.ret, mfe: m.mfe, mae: m.mae, crossed: m.crossed, held: m.held
      });
    }
    function grp(name, sel) {
      var g = rows.filter(sel);
      if (!g.length) return { name: name, n: 0 };
      return {
        name: name, n: g.length,
        crossedRate: g.filter(function (x) { return x.crossed; }).length / g.length,
        heldRate: g.filter(function (x) { return x.held; }).length / g.length,
        medRet: _fmed(g.map(function (x) { return x.ret; })),
        medMfe: _fmed(g.map(function (x) { return x.mfe; })),
        medMae: _fmed(g.map(function (x) { return x.mae; })),
        units: _overlapClusters(g, F)
      };
    }
    var groups = [
      grp('收盘站进去', function (x) { return x.clo_band === 'solid'; }),
      grp('收盘没进', function (x) { return x.clo_band === 'outside' || x.clo_band === 'graze' || x.clo_band === 'none'; })
    ];
    var units = _overlapClusters(rows, F);
    var uniq = dedupeByPivot(rows);
    var cal = statCaliber(rows.length, uniq.length, F);
    var downgraded = (rows.length < 20 || units < 5 || uniq.length < 5);
    var pct = {
      extreme: depthPercentiles(uniq, 'ext_pct'),
      close: depthPercentiles(uniq, 'clo_pct'),
      p90_ok: uniq.length >= 20,
      p90_note: uniq.length >= 20 ? null : 'N=' + uniq.length + ' < 20，p90 由单例主导，不报'
    };
    var strat = depthStatsBySymbol(uniq);
    return {
      forward: F, replays: replays, n_obs: rows.length, skipped: skipped,
      n_pivots: uniq.length, caliber: cal, pct: pct, strat: strat,
      flip_by_level: uniq.reduce(function (a, r) { a[r.f] = (a[r.f] || 0) + (r.flip ? 1 : 0); return a; }, {}),
      thresh: thresholdSensitivity(uniq, [0.15, 0.20, 0.25]),
      units: units, downgraded: downgraded, groups: groups,
      note: downgraded
        ? '本标的回放 ' + rows.length + ' 例，去重后只有 ' + uniq.length + ' 座中枢、独立窗口 ' + units
          + ' 个：样本不足，以下只作描述，不得当命中率引用'
        : '本标的回放 ' + rows.length + ' 例，去重后 ' + uniq.length + ' 座中枢、独立窗口 ' + units
          + ' 个：可作描述性统计（仍不外推到别的标的）'
    };
  }

/* ================= v1.60.383 成本后 walk-forward 回测 =================
   借鉴外部 v352 backtest_engine 的“方法”，不移植它的代码：
   - 每个时点只喂 klines.slice(0, t+1)，不偷看未来；
   - 信号在 t 收盘成立，t+1 开盘入场；
   - A 股 T+1：入场当日不能卖，30 分钟数据要跳过同一交易日剩余 bar；
   - 双边滑点 + 单边手续费，止损/目标二选一，持仓未平则到期收盘平；
   - 持仓锁定：上一笔未平仓不再开新仓，避免重叠样本把胜率虚增。
   这是“成本后净收益”体检，不是实时买卖建议，也不改任何买卖点判据。 */
const COST_BT_DEF = {
  warmup: 120, step: 5, forward: 20, maxHold: 20,
  stopPct: 0.05, rr: 2.0, feePct: 0.0003, slipPct: 0.001,
  tPlusOne: true, positionLock: true, minGapBars: 5
};
function costBacktest(klines, level, opts) {
  opts = opts || {};
  const cfg = Object.assign({}, COST_BT_DEF, opts);
  if (!klines || klines.length < (cfg.warmup + cfg.forward + 5)) return null;
  const lv = level || "日线";
  const step = Math.max(1, Math.floor(cfg.step || 1));
  const rows = [];
  const skipped = { analysis_error: 0, no_live_signal: 0, no_entry_bar: 0, t_plus_one_no_exit: 0, bad_price: 0 };
  let signals = 0, lastEntryT = -1e9, lockUntil = -1;
  const dateOf = function (k) { return String((k && k.date) || "").slice(0, 10); };
  const stopPct = Math.max(0.005, Number(cfg.stopPct) || COST_BT_DEF.stopPct);
  const rr = Math.max(0.5, Number(cfg.rr) || COST_BT_DEF.rr);

  for (let t = cfg.warmup; t < klines.length - 1; t += step) {
    if (cfg.positionLock && t <= lockUntil) continue;
    let d = null;
    try { d = analyze(klines.slice(0, t + 1), { level: lv, pivotMode: "seg" }); }
    catch (e) { skipped.analysis_error++; continue; }
    const live = (d.buy_sell_candidates || []).filter(function (c) {
      return c && c.dir && c.price !== null && c.price !== undefined
        && String(c.type || "").indexOf("观察") < 0
        && c.is_current !== false && !c.stale_from_current && !c.stale_kind && !c.pen_unconfirmed;
    });
    if (!live.length) { skipped.no_live_signal++; continue; }
    /* 取“结构上最新”的那条：from_pen 越大越新；同笔按日期倒序。 */
    live.sort(function (a, b) {
      const pa = (a.from_pen === undefined || a.from_pen === null) ? -1 : a.from_pen;
      const pb = (b.from_pen === undefined || b.from_pen === null) ? -1 : b.from_pen;
      if (pb !== pa) return pb - pa;
      return String(b.date || "").localeCompare(String(a.date || ""));
    });
    const sig = live[0];
    const entIdx = t + 1;
    const entBar = klines[entIdx];
    const rawEntry = (entBar && isFinite(entBar.open)) ? entBar.open : (entBar ? entBar.close : null);
    if (!isFinite(rawEntry) || rawEntry <= 0) { skipped.no_entry_bar++; continue; }
    if (cfg.positionLock && (t - lastEntryT) < cfg.minGapBars) continue;
    signals++;
    const dir = (sig.dir === "多") ? 1 : -1;
    const entry = rawEntry * (1 + dir * cfg.slipPct);
    const stop = entry * (1 - dir * stopPct);
    const target = entry * (1 + dir * stopPct * rr);
    const entryDate = dateOf(entBar);
    const maxExit = Math.min(klines.length - 1, entIdx + Math.max(2, cfg.maxHold));
    let exitIdx = null, exitPx = null, outcome = null;
    for (let j = entIdx + 1; j <= maxExit; j++) {
      const k = klines[j];
      if (!k) break;
      if (cfg.tPlusOne && dateOf(k) === entryDate) continue;
      /* 跳空穿越止损：按开盘价成交，不用理想止损价粉饰 */
      if (dir === 1 && isFinite(k.open) && k.open <= stop) { exitIdx = j; exitPx = k.open; outcome = "gap_stop"; break; }
      if (dir === -1 && isFinite(k.open) && k.open >= stop) { exitIdx = j; exitPx = k.open; outcome = "gap_stop"; break; }
      /* 同根先判止损，再判目标：偏保守，不假设先到有利方向 */
      if (dir === 1) {
        if (isFinite(k.low) && k.low <= stop) { exitIdx = j; exitPx = stop; outcome = "stop"; break; }
        if (isFinite(k.high) && k.high >= target) { exitIdx = j; exitPx = Math.max(target, k.open || target); outcome = "target"; break; }
      } else {
        if (isFinite(k.high) && k.high >= stop) { exitIdx = j; exitPx = stop; outcome = "stop"; break; }
        if (isFinite(k.low) && k.low <= target) { exitIdx = j; exitPx = Math.min(target, k.open || target); outcome = "target"; break; }
      }
    }
    if (!exitIdx) { exitIdx = maxExit; exitPx = klines[exitIdx] ? klines[exitIdx].close : null; outcome = "time"; }
    if (!isFinite(exitPx) || exitPx <= 0) { skipped.bad_price++; continue; }
    const exitNet = exitPx * (1 - dir * cfg.slipPct);
    const gross = dir * (exitNet / entry - 1);
    const net = gross - cfg.feePct * 2;
    rows.push({
      signal_t: t, entry_t: entIdx, exit_t: exitIdx,
      signal_date: sig.date || dateOf(klines[t]), entry_date: dateOf(entBar), exit_date: dateOf(klines[exitIdx]),
      dir: dir === 1 ? "多" : "空", type: sig.type, price: sig.price,
      entry: round4(entry), exit: round4(exitNet), stop: round4(stop), target: round4(target),
      net: round4(net), gross: round4(gross), bars: exitIdx - entIdx, outcome: outcome
    });
    if (cfg.positionLock) { lockUntil = exitIdx; lastEntryT = t; }
  }

  const n = rows.length;
  const nets = rows.map(function (r) { return r.net; });
  const wins = rows.filter(function (r) { return r.net > 0; });
  const losses = rows.filter(function (r) { return r.net <= 0; });
  const sum = nets.reduce(function (a, b) { return a + b; }, 0);
  const pos = wins.reduce(function (a, r) { return a + r.net; }, 0);
  const neg = losses.reduce(function (a, r) { return a + r.net; }, 0);
  let peak = 0, cum = 0, maxDD = 0;
  rows.forEach(function (r) {
    cum += r.net;
    if (cum > peak) peak = cum;
    if (peak - cum > maxDD) maxDD = peak - cum;
  });
  const byDir = {};
  rows.forEach(function (r) { byDir[r.dir] = (byDir[r.dir] || 0) + 1; });
  const nSig = signals;
  const downgraded = (n < 30);
  return {
    level: lv, forward: cfg.maxHold, step: step,
    n_signals: nSig, n_trades: n, skipped: skipped,
    wins: wins.length, losses: losses.length,
    win_rate: n ? wins.length / n : null,
    avg_net: n ? round4(sum / n) : null,
    med_net: n ? round4(_fmed(nets)) : null,
    sum_net: n ? round4(sum) : null,
    profit_factor: (neg < 0) ? round4(pos / Math.abs(neg)) : null,
    max_drawdown: n ? round4(maxDD) : null,
    avg_bars: n ? round4(rows.reduce(function (a, r) { return a + r.bars; }, 0) / n) : null,
    by_dir: byDir,
    caliber: {
      warmup: cfg.warmup, step: step, max_hold: cfg.maxHold,
      stop_pct: stopPct, rr: rr, fee_pct: cfg.feePct, slip_pct: cfg.slipPct,
      t_plus_one: cfg.tPlusOne, position_lock: cfg.positionLock,
      min_gap_bars: cfg.minGapBars,
      entry: "信号 t 收盘成立，t+1 开盘入场；入场价含滑点，出场价再扣滑点，收益再扣双边手续费",
      exit: "同根先停损后目标；跳空穿越停损按开盘价；到期按收盘平"
    },
    downgraded: downgraded,
    note: downgraded
      ? "成本后回测只有 " + n + " 笔，样本 <30：只作描述，不得当胜率或收益预期"
      : "成本后回测 " + n + " 笔：可作描述性统计，仍不外推到别的标的；回测胜率不等于实盘战绩",
    trades: rows.slice(-8)
  };
}

function reboundRetestPlan(pens, pivots, div, lower, isPreview, klines) {
  if (!pens || !pens.length || !pivots || !pivots.length) return null;
  if (!div || div.c_pen === undefined || div.c_pen === null) return null;
  /* 背驰所在趋势的最后中枢。v1.60.55 改为与一买门共用一个实现（pivotAtDiv）：
     旧版 pen_end < c_pen 要求中枢在背驰笔之前结束，碰上「背驰笔就是中枢延伸的最后一笔」就整条 29 课链消失或取错中枢。 */
  const z = pivotAtDiv(pivots, div.c_pen);
  if (!z) return null;
  const long = div.dir === "down";
  const buy = pens[div.c_pen];
  const from = div.c_pen + 1;
  let rebound = null;
  for (let i = from; i < pens.length; i++) {
    const p = pens[i];
    if ((long && p.dir === "up") || (!long && p.dir === "down")) { rebound = Object.assign({ pen_idx: i }, p); break; }
  }
  /* v1.60.33 原文合规：kind 不能硬编码成「趋势背驰」。原文（第24课 L1916）盘整中 C 段面积小于 A 段
     只能推出"其后必定有回跌"，盘整背驰不构成第一类买卖点（v353.0 已在一买/一卖处落实）。
     本版同侧口径纠偏后，盘整背驰第一次真能被判出来，硬编码立刻露馅：600733 日线顶部是盘整背驰，
     旧代码却写成"一卖（上涨趋势背驰）"，等于把盘整背驰升级成第一类卖点。改为按 scope 生成。 */
  const scopeStr = String(div.scope || "");
  const kindLabel = (scopeStr.indexOf("趋势背驰") === 0)
    ? ((div.dir === "down") ? "一买（趋势背驰）" : "一卖（趋势背驰）")
    : ((div.dir === "down") ? "底背驰（盘整背驰·原文不构成第一类买点，只能按反弹做）"
                            : "顶背驰（盘整背驰·原文不构成第一类卖点，只能按回落做）");
  /* v1.60.118：第 24 课把两类背驰分得很清楚——趋势背驰才构成第一类买卖点；盘整背驰「只能推出
     其后必定有回跌」，不是第一类买卖点。而第 29 课整条链（一买 → 反弹 → 回试 → 持有 → 出）
     的前提就是一买。所以文案里凡是写「一买 / 一卖」的地方，都必须先看 bp_kind。
     实测 8 数据集 1062 个回试时点：盘整背驰 769 例（72.4%），趋势背驰 293 例（27.6%）。 */
  const bpPan = scopeStr.indexOf("趋势背驰") !== 0;
  const _aLvl = pivotLevelTag(z);
  const base = {
    dir: long ? "long" : "short",
    kind: kindLabel,
    buy: { pen_idx: div.c_pen, date: div.date, price: round4(div.price !== undefined && div.price !== null ? div.price : (buy ? (long ? buy.low : buy.high) : null)) },
    /* v1.60.58：pivot 只放中枢的真实极值（DD=区间内最低、GG=区间内最高），恒满足 DD≤ZD≤ZG≤GG。
       旧版在空头（一卖）方向把 DD 直接写成 z.GG，于是 600733 日线/周线的 pivot 出现 DD=GG=8.56（> ZG 5.89）
       这种物理上不可能的组合，页面把「中枢最低点」显示成了最高点。
       「必达边界」是与方向相关的判据量，另立 must_reach/must_reach_label，不再复用 DD 这个名字。 */
    pivot: { ZD: round4(z.ZD), ZG: round4(z.ZG),
      DD: round4(z.DD === undefined || z.DD === null ? z.ZD : z.DD),
      GG: round4(z.GG === undefined || z.GG === null ? z.ZG : z.GG) },
    must_reach: round4(long ? (z.DD === undefined || z.DD === null ? z.ZD : z.DD)
                            : (z.GG === undefined || z.GG === null ? z.ZG : z.GG)),
    must_reach_label: long ? "反弹必达 DD" : "回落必达 GG",
    preview: isPreview === true,
    bp_kind: (bpPan ? "pan" : "trend"),
    bp_kind_note: (bpPan ? "盘整背驰：第 24 课只保证「其后必定有回跌/回升」，不构成第一类买卖点；第 29 课「一买→反弹→回试→持有→出」的持仓链在此没有前提" : null),
    approximation: "单一周期数据时，以本级别反弹笔后的第一笔反向笔代替原文的「次级别第一次回试」；有次级别数据时另给佐证",
    rule: "原文L2562-2566 判别反弹是否回抽最后中枢；L2593-2597 回试站稳买入、其后的次级别向上走势出现盘整背驰则出掉",
    /* v1.60.150：锚定中枢的级别必须报出来（数量平衡），@1 时回试判据的级别是低一档的近似 */
    anchor_level: _aLvl,
    level_misaligned: (_aLvl !== null && _aLvl.offset >= 1)
  };
  if (!rebound) {
    /* v1.60.82：stage0 早退分支此前没有 confirmed / confirmed_by / lower_view 等键，
       下游读 r.confirmed 得 undefined，与 null 长得一样却不可审计；对账时表现为「JS 缺键 / PY=None」。
       这里补齐与 stage1~6 同构的键，值一律 null（没有回试笔，就无从判断确认状态）。 */
    return Object.assign(base, { stage: 0, code: "wait_rebound", reached: "none",
      rebound: null, retest: null, retest_open: null, confirmed: null,
      confirmed_by: null, conflict: null, conflict_note: null,
      lower_view: null, lower_check: null,
      stage_label: "背驰后尚无反向笔：" + (long ? "反弹" : "回落") + "还没走出来",
      action: "等" + (long ? "反弹" : "回落") + "第 1 波走出来，再按「是否回到最后中枢」分类" });
  }
  const edgeHigh = long ? rebound.high : rebound.low;
  /* 必达边界：一买看 DD、一卖看 GG（第 29 课 L2589-2593：反弹一定达到 DD 之上；一卖镜像看 GG）。
     名字不再叫 DD，避免与 pivot.DD（中枢真实最低点）混淆。 */
  const mustReach = long ? (z.DD === undefined || z.DD === null ? z.ZD : z.DD)
                         : (z.GG === undefined || z.GG === null ? z.ZG : z.GG);
  let reached, label;
  if (long) {
    if (edgeHigh < mustReach) { reached = "below_dd"; label = "反弹连 DD " + round4(mustReach) + " 都没到"; }
    else if (edgeHigh < z.ZD) { reached = "to_dd"; label = "只摸到 DD " + round4(mustReach) + "，未回到中枢区间"; }
    else if (edgeHigh < z.ZG) { reached = "in_pivot"; label = "已回到中枢，但没突破 ZG " + round4(z.ZG); }
    else { reached = "break_zg"; label = "已突破中枢 ZG " + round4(z.ZG); }
  } else {
    if (edgeHigh > mustReach) { reached = "above_gg"; label = "回落连 GG " + round4(mustReach) + " 都没破"; }
    else if (edgeHigh > z.ZG) { reached = "to_gg"; label = "只摸到 GG " + round4(mustReach) + "，未回到中枢区间"; }
    else if (edgeHigh > z.ZD) { reached = "in_pivot"; label = "已回到中枢，但没跌破 ZD " + round4(z.ZD); }
    else { reached = "break_zd"; label = "已跌破中枢 ZD " + round4(z.ZD); }
  }
  /* v1.60.151：回抽深度（占中枢高度）——旧口径只判是否越过 ZD/ZG 一条线 */
  const _depth = entryDepthReport(z, edgeHigh, long, reached);
  base.reached_depth = _depth;
  base.graze = _depth.graze;
  /* v1.60.152：笔的终点是极值，收盘价才是「站没站进去」。真实切片 13 个 in_pivot 例里，
     3 个极值擦边例（2.8% / 1.3% / 2.7%）的收盘全部落在中枢外（-25.8% / -20.3% / -6.6%）——
     笔尖擦到不等于走势进了中枢，必须把收盘口径并排报出来。 */
  const _cEnd = (rebound.raw_end_idx !== undefined && rebound.raw_end_idx !== null
    && klines && klines[rebound.raw_end_idx]) ? klines[rebound.raw_end_idx].close : null;
  const _depthC = entryDepthReport(z, _cEnd, long, reached);
  let _bandC = _depthC.band;
  if (reached === "in_pivot" && _depthC.pct !== null && _depthC.pct <= 0) _bandC = "outside";
  const _flip = (_bandC !== _depth.band);
  let _noteC;
  if (_depthC.pct === null) _noteC = "取不到回抽笔终点的收盘价，收盘口径无法算（不是 0）";
  else if (_flip && _depth.band === "graze" && _bandC === "outside") {
    _noteC = "笔尖进了（" + (_depth.pct * 100).toFixed(1) + "%）、收盘没进（" + (_depthC.pct * 100).toFixed(1)
      + "%）——原文 L2562「回抽最后一个中枢里」按收盘口径不成立，这只是触及边界";
  } else if (_flip && _depth.band === "solid" && _bandC === "graze") {
    _noteC = "极值站进去（" + (_depth.pct * 100).toFixed(1) + "%）、收盘只到擦边（" + (_depthC.pct * 100).toFixed(1)
      + "%）——两口径分档不同，按较保守的擦边读";
  } else if (_flip) {
    _noteC = "两口径分档不同：极值 " + _depth.band + " / 收盘 " + _bandC;
  } else {
    _noteC = "两口径同档（" + _bandC + "）";
  }
  base.reached_depth_close = {
    pct: _depthC.pct, abs: _depthC.abs, pivot_height: _depthC.pivot_height,
    band: _bandC, agree: (!_flip), note: _noteC
  };
  base.depth_flip = _flip;
  /* 第一次回试 = 反弹笔之后的第一笔反向笔 */
  let retest = null;
  for (let i = rebound.pen_idx + 1; i < pens.length; i++) {
    const p = pens[i];
    if ((long && p.dir === "down") || (!long && p.dir === "up")) { retest = Object.assign({ pen_idx: i }, p); break; }
  }
  let derive;
  if (reached === "below_dd" || reached === "above_gg") {
    /* v1.60.83 方向化文案：第 29 课原句是抄底语境（「反弹连 DD 都到不了，基本不考虑」），
       一卖镜像时说的是「回落连 GG 都没破」。旧版 stage 0/1 共用一句多头文案，
       可真实数据里 stage1 的 122 个样本**全部是 short**（一卖回落），文案却写「不买」——
       读者会把「回落力度可疑」理解成「这票没戏」，而它实际表达的是「这个卖点还没被确认」。 */
    derive = { stage: 1, code: "no_consider", stage_label: "原文：这种股票基本不考虑",
      action: long
        ? "反弹连 DD 都到不了，按原文「基本不考虑」；已持仓则反弹第 1 波次级别背驰后即出"
        : "回落连 GG 都没破，按原文「基本不考虑」（一卖镜像）；不给离场确认，等反弹结束再看" };
  } else if (reached === "to_dd" || reached === "to_gg") {
    /* v1.60.117：这一档是「最弱反弹（回落）」，原文给的是「安全但别耗时间」，不是「不买」。
       L2502-2504：只触及 DD 的反弹就是背驰后最弱的反弹，将把最后一个中枢扩成更大级别；
       L2506-2509：第一类买点绝对安全，「即使是这样一种最低级别的反弹，也有足够的空间让买入获利」，
       但「在资金利用率的要求下，当然是要找机会马上退出，否则就会浪费时间了」。
       旧版多头写「不买」、空头写「不是离场确认」，两处都与原文相反：一买/一卖已经成立，
       分歧只在「值不值得耗时间」，不在「有没有买点」。 */
    derive = bpPan
      ? { stage: 1, code: "weak_rebound",
          stage_label: (long ? "反弹" : "回落") + "力度可怀疑（类型①概率大）：盘整背驰·无第一类买卖点",
          first_bp_safety: null, exit_urgency: null,
          action: long
            ? "只到 DD 未回中枢：L2502-2504「最弱反弹→将把中枢扩成更大级别」对盘整背驰同样成立；但 L2506-2509 那句「安全、有足够空间获利」以趋势背驰（一买）为前提，盘整背驰不构成第一类买点（第 24 课只保证其后必有回跌），这里只按反弹做，不宣布买入"
            : "只到 GG 未回中枢：L2502-2504「最弱回落→扩成更大级别」同样成立；但「第一类卖点」那一句以趋势背驰为前提，盘整背驰不构成第一类卖点，这里只按回落做，不给离场结论" }
      : { stage: 1, code: "weak_rebound",
          stage_label: (long ? "反弹" : "回落") + "力度可怀疑（类型①概率大）："
            + (long ? "一买安全，别耗时间" : "一卖是离场信号，别追空"),
          first_bp_safety: "absolute", exit_urgency: "asap",
          action: long
            ? "只到 DD 未回中枢：原文 L2506-2509「第一类买点是绝对安全的，即使是这样一种最低级别的反弹，也有足够的空间让买入获利」——可买、安全；但同段要求「在资金利用率的要求下…马上退出」，按 L2591 反弹第 1 波次级别背驰后即出"
            : "只到 GG 未回中枢：一卖是离场信号（镜像同样安全），不是观察态；本轮回落最弱（L2503 将扩成更大级别），按镜像 L2591 回落第 1 波次级别背驰即回补，不追空" };
  } else if (reached === "in_pivot") {
    derive = { stage: 2, code: "in_pivot_wait", stage_label: "回到中枢但未突破：等突破+回试",
      action: "回中枢只完成类型②/③的半分，须突破 ZG 且回试站稳才有买的意义",
      /* v1.60.108：原文 L2593 的原话是「最好是突破该中枢的而且回试后能站稳的」——
         「最好」是软条件，引擎却把「突破」硬化成必需（未突破一律停在等待）。这里把硬化公示出来；
         「回试站稳」是原文的硬条件，不动。 */
      soft_gate_hardened: true,
      soft_gate_note: "原文 L2593「最好是突破该中枢的」是软条件，引擎按必需处理：未突破 ZG 一律不给买点" };
  } else {
    /* 已突破，看第一次回试是否站稳 */
    if (!retest) {
      derive = { stage: 3, code: "break_wait_retest", stage_label: "已突破，等第一次回试",
        action: "原文要求「回试后能站稳」才买；现在反弹笔还在延伸或没有回试笔" };
    } else if (long) {
      if (retest.low >= z.ZG) {
        derive = bpPan
          ? { stage: 4, code: "retest_hold", stage_label: "回试站稳 ZG（结构同三买前提·无第一类买点）",
              action: "回试站稳在结构上等同三买成立前提；但本轮背驰是盘整背驰，没有一买，第 29 课「一、二类买点先买了，然后观察第三类买点」的持仓链在这里没有前提——只按反弹做，不给持有结论" }
          : { stage: 4, code: "retest_hold", stage_label: "回试站稳 ZG（三买成立前提）",
              action: "按原文可买：目标是一个次级别向上走势类型；该走势若出现盘整背驰就出掉，不出现则是 V 型反转" };
      } else if (retest.low >= z.ZD) {
        derive = { stage: 5, code: "retest_in_pivot", stage_label: "回试跌回中枢，未站稳",
          action: "回试没站住 ZG：原文备注「第一次次级别回抽即使回到中枢，也有可能是级别扩展」，不买，继续观察" };
      } else {
        derive = bpPan
          ? { stage: 6, code: "retest_fail", stage_label: "回试跌破 ZD：反弹结构失败（无第一类买点可失效）",
              action: "跌破中枢下沿，这轮反弹失败；盘整背驰本就不构成第一类买点，所以这里不说「一买失效」，也不宣布趋势作废，只记「反弹没走出来」" }
          : { stage: 6, code: "retest_fail", stage_label: "回试跌破 ZD，一买结构被破坏",
              action: "跌破中枢下沿，原一买失效；须重新等趋势背驰" };
      }
    } else {
      if (retest.high <= z.ZD) {
        derive = bpPan
          ? { stage: 4, code: "retest_hold", stage_label: "回试站稳 ZD（结构同三卖前提·无第一类卖点）",
              action: "回落在结构上等同三卖成立前提；但本轮背驰是盘整背驰，没有一卖，第 29 课的空头持仓链在这里没有前提——只按回落做，不给离场结论" }
          : { stage: 4, code: "retest_hold", stage_label: "回试站稳 ZD（三卖成立前提）",
              action: "按原文可空/可离场：目标是一个次级别向下走势类型；该走势若出现盘整背驰就回补" };
      } else if (retest.high <= z.ZG) {
        derive = { stage: 5, code: "retest_in_pivot", stage_label: "回试回到中枢，未站稳",
          action: "回试没站住 ZD：第一次次级别回抽可能只是级别扩展，不卖不追，继续观察" };
      } else {
        derive = bpPan
          ? { stage: 6, code: "retest_fail", stage_label: "回试升破 ZG：回落结构失败（无第一类卖点可失效）",
              action: "升破中枢上沿，这轮回落失败；盘整背驰本就不构成第一类卖点，所以这里不说「一卖失效」，也不宣布趋势作废，只记「回落没走出来」" }
          : { stage: 6, code: "retest_fail", stage_label: "回试升破 ZG，一卖结构被破坏",
              action: "升破中枢上沿，原一卖失效；须重新等趋势背驰" };
      }
    }
  }
  /* v1.60.151：擦边回抽降档——阶段判词不改（旧数据可对账），但必须明说够不上「回抽到中枢里」 */
  if (_depth.graze && derive.stage === 2) {
    derive.stage_label = derive.stage_label + "·【擦边】只进入中枢 " + (_depth.pct * 100).toFixed(1)
      + "%（<" + (_depth.threshold * 100) + "% 中枢高）";
    derive.action = derive.action + "；擦边只算触及边界，按 L2562「回抽最后一个中枢里」严格说不算站进去，"
      + "不给「最弱那种已排除」的结论";
  }
  /* v1.60.87：级别扩展核对只对 stage 5（回试回到中枢）有意义——其它阶段的「回到/没回到」与扩展无关。 */
  derive.extension_check = null;
  /* v1.60.89：级别扩展核对原先只挂阶段 5，是把入口搞错了。原文 L2500-2504 的入口是
     **背驰后的反弹「只触及最后一个中枢的 DD」**（本轮探针在 517 时点里找到 2 例，全是多头 stage1
     reached=to_dd：00700 日线 2026-11-05 反弹到 431.2，中枢 DD 375.2 / ZD 476）。阶段 5 是「回抽回到
     中枢内」，那是回试，不是最弱反弹。所以核对要在「反弹只到 DD」这一步就能算。 */
  if (derive.stage === 5 || (derive.stage === 1 && reached === "to_dd" && long)) {
    derive.extension_check = extensionCheck(pens, z, rebound);
      /* v1.60.92：有次级别数据时再判一次结构（级别关系只能跨周期判定） */
      if (lower && lower.length) {
        derive.extension_struct = extensionStructCheck(pens, rebound, lower,
          (typeof lower.__level === "string" ? lower.__level : "次级别"));
        /* v1.60.92：结构判定有结论时**以结构为准**。v1.60.91 的跨度比（1 笔 vs ≥3 笔）结构性判不出扩展，
           只能当没有次级别数据时的兜底；这里保留跨度结果到 span_verdict，供对账与页面并列展示。 */
        if (derive.extension_struct.checked && derive.extension_check) {
          derive.extension_check.span_verdict = derive.extension_check.verdict;
          derive.extension_check.verdict_source = "struct";
          derive.extension_check.verdict = derive.extension_struct.verdict === "at_or_above_pivot_level"
            ? "possible_extension" : "non_extension";
          /* 结构口径能给出结论时，「判不出扩展」这个限制就不成立了（那只是跨度口径的病） */
          derive.extension_check.reachable = true;
          derive.extension_check.reach_note = "结构口径已判出：" + derive.extension_struct.note;
          /* v1.60.96：两个口径**可能相反**，此前只取结构、跨度静默丢弃。
             实测构造样本 s5_upgrade：跨度 8/78 → non_extension，而日线结构判 at_or_above → 两者相反；
             真实长日线样本（600733 周线）两者一致。矛盾必须报出来，否则用户无从知道还有一个口径在说反话。 */
          derive.extension_check.span_agree = (derive.extension_check.span_verdict === "possible_extension")
            === (derive.extension_struct.verdict === "at_or_above_pivot_level");
        }
      }
  }
  /* 次级别：原文 L2562-2565 说判别关键就是「次级别第 1 个走势是否重新回抽最后一个中枢」，
     所以只要拿到次级别笔，回试是否站稳一律以次级别为准，本级别笔只作近似；
     两套结论不一致时必须显式标冲突，不能各说各话。 */
  let lowerCheck = null, lowerView = null, confirmedBy = "本级别笔（近似）", conflict = false, conflictNote = null;
  if (lower) {
    const lp = lower.pens || [];
    /* v1.60.80：低于 3 笔的次级别根本构不出走势，「传了但没生效」必须能看见。
       旧版这里什么都不写，lower_view 保持 null——与「压根没传次级别」长得一模一样，
       外部无从分辨是漏传还是数据不够。 */
    if (!lp.length) {
      lowerView = { available: false, reason: "no_pens", coverage: "unknown",
        level: (lower.meta && lower.meta.level) || null,
        note: "次级别给了数据但没有笔（K 线不足或数据异常），回试判定只能退回本级别笔近似" };
    }
    /* v1.60.119：次级别要判「这一波」，先得问它有没有覆盖这一波。
       旧版只按日期过滤「第一笔回抽」，从不问次级别数据从哪天开始：4 组跨周期样本 293 个回试计划中，
       293 例（100%）的次级别首根都晚于反弹结束时点——等于拿 2026-05 的 30 分钟笔去判 2025-08 的日线反弹，
       把阶段 1/2 硬改判成阶段 6，还在冲突文案里写「按原文以次级别为准」。
       覆盖三态：full（覆盖到反弹起点，原文「反弹中第 1 个次级别走势」这条判据才可谈）
                retest_only（只覆盖到回试段：可判回试，不可判反弹内部结构）
                no_coverage（晚于反弹结束，一律不得参与改判，退回本级别笔近似）
       允许 3 天自然日容差：次级别下一根落在次日/跨周末不等于缺数据。 */
    const rbFromX = dtKey(rebound.start_date || rebound.date || "");
    const t0EndX = dtKey(rebound.end_date || rebound.date || "");
    const rbFrom = rbFromX.slice(0, 10);
    const t0End = t0EndX.slice(0, 10);
    const lowFromX = dtKey(((lower.meta && lower.meta.range && lower.meta.range[0]) || "")
      || (lp.length ? (lp[0].start_date || "") : ""));
    const lowFrom = lowFromX ? lowFromX.slice(0, 10) : "";
    const gapFrom = (a, b) => {
      const x = Date.parse(a), y = Date.parse(b);
      return (isNaN(x) || isNaN(y)) ? null : Math.round((x - y) / 86400000);
    };
    const covStartGap = (rbFrom && lowFrom) ? gapFrom(lowFrom, rbFrom) : null;
    const covEndGap = (t0End && lowFrom) ? gapFrom(lowFrom, t0End) : null;
    const covExact = dtHasTime(lowFromX) && (dtHasTime(rbFromX) || dtHasTime(t0EndX));
    const covMode = (!lowFromX || !t0EndX) ? "unknown"
      : (covExact
        ? (cmpDateTime(lowFromX, rbFromX) <= 0 ? "full"
          : (cmpDateTime(lowFromX, t0EndX) <= 0 ? "retest_only" : "no_coverage"))
        : ((covStartGap !== null && covStartGap <= 0) ? "full"
          : ((covEndGap !== null && covEndGap <= 3) ? "retest_only" : "no_coverage")));
    const covOK = covMode !== "no_coverage";
    if (lp.length && !covOK) {
      lowerView = { available: false, reason: "no_coverage", coverage: covMode,
        level: (lower.meta && lower.meta.level) || null,
        data_from: lowFrom, needed_from: t0End, gap_days: covEndGap,
        note: "次级别数据从 " + (lowFrom || "—") + " 起才有，比本次反弹结束（" + (t0End || "—")
          + "）晚了 " + (covEndGap === null ? "—" : covEndGap) + " 天：按原文不能拿它判这一波，回试判定退回本级别笔近似" };
    }
    if (lp.length && covOK) {
      const t0 = String(rebound.end_date || "");
      const wantRev = long ? "down" : "up";
      let p1 = null;
      for (const p of lp) {
        if (p.dir !== wantRev) continue;
        if (t0 && String(p.end_date) <= t0) continue;
        p1 = p; break;
      }
      if (!p1) {
        let ext = null;
        for (const p of lp) {
          if (t0 && String(p.end_date) > t0) break;
          const v = long ? p.low : p.high;
          if (ext === null || (long ? v < ext : v > ext)) ext = v;
        }
        lowerView = { available: true, coverage: covMode, level: (lower.meta && lower.meta.level) || null,
          retest_pen: null, edge: ext === null ? null : round4(ext),
          where: "no_retest_yet", hold: null,
          note: "次级别在反弹结束（" + (t0 || "—") + "）后还没有一次完整回抽，暂以反弹期间极值 " + (ext === null ? "—" : round4(ext)) + " 近似" };
      } else {
        const edge = long ? p1.low : p1.high;
        let where, hold;
        if (long) {
          if (edge >= z.ZG) { where = "above_zg"; hold = true; }
          else if (edge >= z.ZD) { where = "in_pivot"; hold = false; }
          else { where = "broke_zd"; hold = false; }
        } else {
          if (edge <= z.ZD) { where = "below_zd"; hold = true; }
          else if (edge <= z.ZG) { where = "in_pivot"; hold = false; }
          else { where = "broke_zg"; hold = false; }
        }
        lowerView = { available: true, coverage: covMode,
          level: (lower.meta && lower.meta.level) || null,
          retest_pen: { idx: lp.indexOf(p1), date: p1.end_date, edge: round4(edge) },
          where: where, hold: hold,
          note: hold ? "次级别回抽没有回到中枢（站住中枢外侧）"
            : (where === "in_pivot" ? "次级别回抽已回到中枢区间（原文备注：也可能只是级别扩展）"
              : (long ? "次级别回抽落在中枢下方" : "次级别回抽落在中枢上方")) };
      }
    }
    if (lower.buy_sell_candidates && covOK) {
      const want = long ? "三买候选" : "三卖候选";
      const hit = lower.buy_sell_candidates.filter(c => c.type === want);
      lowerCheck = {
        level: (lower.meta && lower.meta.level) || "次级别",
        range: (lower.meta && lower.meta.range) ? lower.meta.range : null,
        three_point: hit.length ? { type: hit[0].type, date: hit[0].date, price: hit[0].price } : null,
        note: hit.length
          ? "次级别已给出" + want + "（" + hit[0].date + "），与「回试站稳」互为佐证"
          : "次级别当前无" + want + "，回试站稳只能靠本级别笔判断"
      };
    }
  }
  /* 次级别优先：已突破时用它决定 4/5/6 三档 */
  if (lowerView && lowerView.available && lowerView.hold !== null &&
      (reached === "break_zg" || reached === "break_zd")) {
    const lvStage = lowerView.hold ? 4 : (lowerView.where === "in_pivot" ? 5 : 6);
    conflict = lvStage !== derive.stage;
    if (conflict) {
      conflictNote = "本级别笔判为「" + derive.stage_label + "」，次级别判为「" + lowerView.note
        + "」——按原文以次级别为准，结论已按次级别修正";
    }
    /* v1.60.120：这条分支是把 derive 整个覆盖掉的，于是 v1.60.118 的 bp_kind 前提、
       v1.60.109 的「级别扩展 ≠ 作废」语气在这里全部丢失——同一件事（次级别击穿中枢另一端）
       在本分支写「结构作废」，在 v1.60.82 单向降级分支写「级别扩展，不判作废」，两个分支给出相反结论。
       实测：覆盖门（v1.60.119）之后真实 293 例里这条分支 **0 例可达**（全部 no_coverage），
       即它是「不可达分支」，按契约 v2.42 必须自证——用构造覆盖样本证明文案已修正（第 91 层）。 */
    derive = lowerView.hold
      ? { stage: 4, code: "retest_hold",
        stage_label: bpPan ? "次级别回抽站稳（无第一类买点，只作三买前提）" : "次级别回抽站稳（原文口径，三买成立前提）",
        action: bpPan
          ? "次级别回抽站住中枢外侧：三买成立的前提成立；但第 29 课这条「买入」链以第一类买点为前提（第 24 课只把趋势背驰定为一买），盘整背驰只保证「其后必定有回跌」，故这里只认结构、不引「按原文可买 / V 型反转」"
          : "按原文可买：目标是一个次级别向上走势类型；该走势若出现盘整背驰就出掉，不出现则是 V 型反转" }
      : (lowerView.where === "in_pivot"
        ? { stage: 5, code: "retest_in_pivot",
          stage_label: "次级别回抽已回到中枢：不算站稳",
          action: "原文备注「第一次次级别回抽即使回到中枢，也有可能是级别扩展」，不买，继续观察" }
        : { stage: 6, code: "retest_fail",
          stage_label: "次级别回抽击穿中枢另一端：原文只说是「级别扩展」的可能，不判作废",
          action: "跌破/升破中枢另一端，本级别「突破+回试」这条链在次级别已不成立。原文 L2566 备注的原话是「第一次次级别回抽即使回到中枢，也有可能是级别扩展」——级别扩展是走势类型的延续，不是作废；这里不宣布结构失效、不买，等本级别自己重新走出突破+回试",
          source_note: "原文 L2566 备注：第一次次级别回抽即使回到中枢，也有可能是级别扩展（≠结构作废）" });
    confirmedBy = "次级别（原文口径）";
  }
  /* v1.60.82 次级别单向降级（补 v1.60.68 遗留的不对称）：
     原文 L2562-2565 把「次级别第 1 个走势是否重新回抽最后一个中枢」当作判别关键，
     并没有限定「只有本级别突破之后才看次级别」。旧版只在 reached ∈ {break_zg, break_zd} 时采信次级别，
     于是 00700 日线在真实数据上出现自相矛盾的输出：20 个滚动窗口里 14 个本级别 reached=to_dd / in_pivot
     （弱反弹 / 中枢内等待），同一组数据喂了 30 分钟次级别、次级别明确 broke_zd（击穿中枢下端），
     结论仍是阶段 1/2、conflict=false、conf 仍是「本级别笔（近似）」——次级别结论算出来了却没人用。
     修补原则只做「更坏」的单向降级，绝不用次级别把结论改好：
       本级别尚未突破时，次级别即便站在中枢外侧也不升级（那只是更细级别的噪音，原文要求本级别突破+回试）；
       次级别击穿中枢另一端，才说明该结构在更细级别已作废 → 按原文「以次级别为准」下调为阶段 6，并标冲突。
     这样 exit_plan 那条链（stage4 → 次级别盘整背驰）仍然只在本级别确认站稳后讨论，不被顺带放开。 */
  if (lowerView && lowerView.available && lowerView.hold === false &&
      derive.stage !== 0 && derive.stage <= 2 &&
      ((long && lowerView.where === "broke_zd") || (!long && lowerView.where === "broke_zg"))) {
    const lvName = lowerView.level || "次级别";
    conflict = true;
    conflictNote = "本级别笔判为「" + derive.stage_label + "」，但" + lvName + " 回抽已"
      + (long ? "跌破中枢下端 ZD" : "升破中枢上端 ZG") + "（" + lowerView.note + "）——按原文「以次级别为准」下调为阶段 6";
    derive = Object.assign({}, derive, {
      stage: 6, code: "extension_risk_lower",
      stage_label: lvName + "已" + (long ? "跌破中枢下端" : "升破中枢上端") + "：原文只说是「级别扩展」的可能，不判作废",
      action: "本级别还没完成「突破+回试」，次级别已击穿中枢另一端。原文 L2566 备注的原话是「第一次次级别回抽即使回到中枢，也有可能是级别扩展」——级别扩展是走势类型的延续，不是作废；这里只降到观察档：不买、不宣布结构失效，等本级别自己走出突破+回试",
      downgrade_reason: "lower_break",
      source_note: "原文 L2566 备注：第一次次级别回抽即使回到中枢，也有可能是级别扩展（≠结构作废）"
    });
    confirmedBy = "次级别（原文口径·单向降级）";
  }
  /* v1.60.78：阶段 4「回试站稳」若建立在**未确认的回试笔**上，必须标待确认。
     真实数据实测（600733 日线，截断 370 根）：回试笔 2023-11-15 低点 7.12 立于 ZG 6.05 之上 → 阶段 4；
     但该笔仍是最后一笔（open），同一笔随后延伸到 5.74，同一结构的结论立刻降为阶段 5。
     即「站稳」在笔未走完时只是暂定——第 21 课纪律：最后一笔未经次级别确认不可下结论。
     次级别口径（confirmed_by = 「次级别（原文口径）」）则由次级别走势给出结论，视为已确认。 */
  /* v1.60.121：判据能不能评估，必须自己报。原文第 29 课有多条判据依赖「次级别覆盖到这一波」，
     覆盖门（v1.60.119）只是不拿它改判，输出里却没有一条「本轮哪些判据根本没评估」的自白，
     页面读起来仍像「都判过了」。这里按最终字段逐条登记不可评估项，并附当前证据。 */
  /* v1.60.123：参考文档第 8 节「赔率框架」——R（风险）= 买入价 − 事先设定的止损价，只与这两个价格有关；
     「风险收益比」要在入场前估出；课程原文：33% 胜率保本（换算 RR≈2.03），60% 胜率才有正收益。
     此前整条回试链只给阶段与文案，没有任何赔率数字，读者只能凭感觉判断「值不值得买」。
     口径只落在原文唯一允许买的那一档（阶段 4 回试站稳），其余档不给赔率——原文没有在没站稳时说买入。 */
  /* v1.60.316：覆盖度枚举原来是英文代号，页面上直出会像日志，统一转中文 */
  const covCn = function(v){
    return ({ full: "全覆盖", retest_only: "仅覆盖回试段", none: "未覆盖", unknown: "未知",
              no_coverage: "未覆盖本次反弹" })[v] || String(v || "未知");
  };
  const unreachableList = [];
  {
    const lv = lowerView || null;
    const cov = (lv && lv.coverage) ? lv.coverage : "unknown";
    if (!(lv && lv.available === true && cov === "full")) {
      unreachableList.push({ key: "course29_first_wave",
        item: "第 29 课：反弹中第 1 个次级别走势是否回抽最后一个中枢（L2562-2566）",
        status: "本轮不可评估",
        evidence: "次级别覆盖范围＝" + covCn(cov) + (lv && lv.reason ? "（" + covCn(lv.reason) + "）" : ""),
        note: (cov === "retest_only") ? "次级别只覆盖到回试段：反弹内部第 1 个次级别走势没有数据"
          : "次级别没覆盖本次反弹，这条判据不评估" });
    }
    if (!(lv && lv.available === true)) {
      unreachableList.push({ key: "lower_priority_judge", item: "次级别优先判 4/5/6（v1.60.82）",
        status: "本轮不可评估",
        evidence: "次级别不可用（" + ((lv && (lv.reason || lv.coverage)) || "未传") + "）",
        note: "回试结论只用本级别笔近似" });
    }
    if (lowerCheck === null) {
      unreachableList.push({ key: "thirdbuy_lower_check", item: "三买/三卖次级别佐证",
        status: "本轮不可评估", evidence: "次级别佐证本轮未生成",
        note: "佐证需要次级别覆盖且给出买卖点候选，本轮不生成" });
    }
    if (bpPan) {
      unreachableList.push({ key: "first_bp_safety", item: "第 24 课一买安全性（L2506-2509）",
        status: "本轮不可评估", evidence: "买点类型＝盘整背驰",
        note: "盘整背驰不构成第一类买卖点，该段判据没有前提" });
    }
  }
  /* v1.60.123 赔率：只在阶段 4（回试站稳，原文唯一允许买的档）计算；止损取中枢另一端，目标取中枢另一极 */
  let odds = null;
  if (derive.stage === 4 && retest) {
    const entry = long ? retest.low : retest.high;
    const stop = long ? z.ZD : z.ZG;
    const target = long ? ((z.GG === undefined || z.GG === null) ? z.ZG : z.GG)
                        : ((z.DD === undefined || z.DD === null) ? z.ZD : z.DD);
    const risk = long ? (entry - stop) : (stop - entry);
    const reward = long ? (target - entry) : (entry - target);
    if (risk > 0 && reward > 0) {
      const rr = round4(reward / risk);
      const be = Math.round(1000 * risk / (risk + reward)) / 10;
      odds = { applicable: true,
        entry: round4(entry), stop: round4(stop), target: round4(target),
        risk: round4(risk), reward: round4(reward), rr: rr,
        breakeven_winrate_pct: be,
        meets_33pct: (rr >= 2.03),
        note: "参考文档第 8 节赔率框架：R = 买入价 − 事先设定的止损价，只与两个价格有关、不看仓位；33% 胜率保本要求 RR≈2.03，60% 胜率才有正收益。止损取中枢另一端（跌破即结构失效），目标取中枢另一极；持有期按建仓后第 5 / 20 根收盘折算（见 horizon，只用根数不按自然日）；未计入滑点" };
    } else {
      odds = { applicable: false,
        note: "回试边与中枢另一端之间没有正向空间（risk=" + round4(risk) + " / reward=" + round4(reward) + "），赔率无从计算——这种形态按原文也不该买" };
    }
  } else if (derive.stage === 4) {
    odds = { applicable: false, note: "阶段 4 但缺回试笔，赔率无从计算" };
  }
  /* v1.60.128 止损执行两口径：挂在 odds 上，只在赔率成立时有意义 */
  if (odds && odds.applicable && retest) {
    const rp = pens[retest.pen_idx];
    const entryIdx = (rp && typeof rp.raw_end_idx === "number") ? rp.raw_end_idx : null;
    odds.stop_exec = stopExecOutcome(klines, entryIdx, odds.stop, long);
    /* 多亏的钱折算成 R 的百分之几——讲义「不可混用」的分量就落在这个数上 */
    if (odds.stop_exec && odds.stop_exec.close3 && odds.risk > 0) {
      const extra = long ? (odds.stop_exec.touch.price - odds.stop_exec.close3.price)
                         : (odds.stop_exec.close3.price - odds.stop_exec.touch.price);
      odds.stop_exec.extra_loss = round4(extra);
      odds.stop_exec.r_extra_pct = round4(extra / odds.risk * 100);
    } else if (odds.stop_exec) {
      odds.stop_exec.extra_loss = null;
      odds.stop_exec.r_extra_pct = null;
    }
    /* v1.60.129：持有期折算（5/20 根），讲义要求用 5 日/20 日衡量，此前的 note 是自认没做 */
    odds.horizon = buyHorizon(klines, entryIdx, odds.entry, long, odds.risk);
  }
  /* v1.60.130：路径核算挂到计划上（不限阶段 4）——止损取中枢另一端、目标取中枢另一极，与赔率同一套价格 */
  let path20 = null, path20c3 = null, pathRel = null, horizon20 = null, oddsLite = null, path20d = null, win20 = null, horizonD = null, win5 = null, path5 = null;
  if (klines && retest && retest.pen_idx !== null && retest.pen_idx !== undefined) {
    const rpp = pens[retest.pen_idx];
    if (rpp && typeof rpp.raw_end_idx === "number") {
      const pathStop = long ? z.ZD : z.ZG;
      const pathTarget = long ? (z.GG !== null && z.GG !== undefined ? z.GG : z.ZG) : (z.DD !== null && z.DD !== undefined ? z.DD : z.ZD);
      path20 = pathOutcome(klines, rpp.raw_end_idx, pathStop, pathTarget, long, 20);
      /* 同一路径、另一套止损执行口径（连续 3 根收盘破位）——不并排给出，就等于偷偷选了口径 */
      path20c3 = pathOutcome(klines, rpp.raw_end_idx, pathStop, pathTarget, long, 20, "close3");
      /* v1.60.143：两口径关系单列，反转必须能被页面看见 */
      pathRel = stopExecRelation(path20 ? path20.first : null, path20c3 ? path20c3.first : null);
      /* v1.60.135：原文单位是「20 日」，按本级别折算根数再跑一次（日线 20 / 周线 4 / 30 分钟 160） */
      win20 = windowBarsForDays(klines, 20);
      /* v1.60.149：20 日窗口此前一直裸跑——粒度门只加给了 5 日（v1.60.137）。
         月线上 20 日只折算到 1 根，用 1 根跑路径等于「看了一个收盘点却说看了一条路径」。
         与 5 日同一把尺：折算根数 <3 就不给结论。 */
      const win20g = granularityOf(klines, 20);
      win20.coarse = win20g.coarse;
      win20.granu = win20g;
      /* v1.60.137：5 日窗口也要报粒度——周线上 5 日只有 1 根 */
      win5 = granularityOf(klines, 5);
      /* v1.60.139：原文「短线按 5 日衡量风险收益比」——命中判定也必须在 5 日窗口里做。
         20 根窗口（周线 = 100 日、30 分钟 = 2.5 日）答的是另一道题，
         用它算出来的命中率不能冒充「短线胜率」。
         coarse（折算根数 < 3，周线 5 日 = 1 根）时本轮不给 5 日命中结论。 */
      if (!win5.coarse) path5 = pathOutcome(klines, rpp.raw_end_idx, pathStop, pathTarget, long, win5.bars);
      if (win20.bars !== 20 && !win20g.coarse) path20d = pathOutcome(klines, rpp.raw_end_idx, pathStop, pathTarget, long, win20.bars);
      /* v1.60.130：持有期此前挂在 odds.applicable（只有阶段 4），导致 42 例里只有 3 例有数字，
         两个口径根本没法交叉对照。改为计划级，路径与收盘用同一个建仓根、同一个止损价。 */
      const pEntry = klines[rpp.raw_end_idx].close;
      const pRisk = Math.abs(pEntry - pathStop);
      if (pRisk > 0) horizon20 = buyHorizon(klines, rpp.raw_end_idx, pEntry, long, round4(pRisk));
      /* v1.60.135：持有期同样按「日」折算——日线上 5/20 根正好是 5/20 日，其余级别不是 */
      if (pRisk > 0 && win20 && win20.bars !== 20 && !win20g.coarse) {
        horizonD = buyHorizon(klines, rpp.raw_end_idx, pEntry, long, round4(pRisk),
          win5 ? win5.bars : Math.max(1, Math.round(5 * win20.per_day)), win20.bars);
        horizonD.coarse5 = !!(win5 && win5.coarse);
        horizonD.granularity = win5 || null;
        if (horizonD.coarse5) {
          horizonD.note = (horizonD.note || "") + "；v1.60.137：5 日窗口在本级别只有 " + win5.bars
            + " 根，h5 只能当「第 5 个交易日收盘」这一个点看，窗口内的路径/中途止损不可评";
        }
      }
      /* v1.60.132：赔率不能只算 rr。目标取中枢 GG 时 rr 会很大，但可能 20 根内根本摸不到——
         rr 大而不可达，不是优势，是「目标定得太远」的信号。这里把 rr 与路径可达性绑在一起。 */
      const pEdge = (typeof retest.end_price === "number") ? retest.end_price : retest.edge;
      const pReward = long ? (pathTarget - pEdge) : (pEdge - pathTarget);
      const pR = Math.abs(pEdge - pathStop);
      if (pR > 0 && pReward > 0) {
        const rrv = pReward / pR;
        const reached = path20 && (path20.first === "target_only" || path20.first === "target_first");
        /* v1.60.133：目标取中枢 GG，实测距回试边中位 33.8%（文档给的成功幅度只有 +10~20%）。
           目标越界时 rr 再大也不可用，所以先判目标距离，再谈 rr。同时按文档口径（失败 −5% / 成功 +15%）
           同一帧跑一遍路径，作为对照。 */
        const pDist = Math.abs(pathTarget - pEdge) / pEdge * 100;
        const pctStop = long ? pEdge * 0.95 : pEdge * 1.05;
        const pctTarget = long ? pEdge * 1.15 : pEdge * 0.85;
        const pctPath = pathOutcome(klines, rpp.raw_end_idx, round4(pctStop), round4(pctTarget), long, 20);
        oddsLite = { entry: round4(pEdge), stop: round4(pathStop), target: round4(pathTarget),
          target_dist_pct: round4(pDist),
          target_beyond_doc: (pDist > 20),
          cross: { band: (pDist > 20) ? "beyond" : "within",
            struct_state: (reached ? "hit" : (path20 && path20.first === "unknown_partial" ? "unknown" : "miss")),
            pct_state: (pctPath && (pctPath.first === "target_only" || pctPath.first === "target_first")) ? "hit"
              : ((!pctPath || pctPath.first === "unknown_partial") ? "unknown" : "miss"),
            cell: "" },
          pct_caliber: { stop: round4(pctStop), target: round4(pctTarget), rr: 3,
            first: (pctPath ? pctPath.first : null),
            reach_20: !!(pctPath && (pctPath.first === "target_only" || pctPath.first === "target_first")),
            note: "文档口径：失败 −5%、成功 +15%（原文给 +10%~20%），rr=3；与结构口径同帧同窗口" },
          risk: round4(pR), reward: round4(pReward), rr: round4(rrv),
          breakeven_hit_pct: round4(100 / (1 + rrv)),
          /* v1.60.138：原文第 8 节的 33% / 60% 是「经验胜率」，不是本票测出来的胜率。
             gate60_rr 只是「60% 胜率下的保本 rr」，被当成可行性门槛就会被读反：
             按 60% 算期望 +1.24R，按本批实测胜率（4/42=9.5%）算期望 −0.64R。两个都印。 */
          assumed_p: 0.6,
          ev_doc: round4(0.6 * rrv - 0.4),
          ev_basis: "0.6×rr − 0.4（原文 60% 胜率假设下的期望，单位 R）",
          gate60_rr: 0.667,
          gate33_rr: 2.03,
          reach_20: reached,
          verdict: (pDist > 20) ? "target_beyond_doc"
            : ((rrv >= 0.667 && !reached) ? "rr_high_but_unreached"
              : ((rrv >= 0.667 && reached) ? "rr_and_reached" : "below_gate")),
          note: "rr = (目标−回试边)/(回试边−止损)。rr 越大说明目标越远，不等于越好：必须与「20 根内是否真到过目标」一起看" };
        /* v1.60.134：可达性必须三态。判不出（unknown_partial）不是「没到」，
           把它并进没到，就会把「数据不够」当成「行情不给」。 */
        oddsLite.cross.cell = oddsLite.cross.band + "_pct_" + oddsLite.cross.pct_state;
        /* v1.60.135：上面整张表按「20 根」算，而参考文档第 8 节写的是「中线按 20 日衡量」。
           日线 20 根 = 20 日（一致）；周线 20 根 = 100 日（超 5 倍）；30 分钟 20 根 = 2.5 日（不足 8 倍）。
           按本级别折算根数后同帧再跑一次，两套并列，不许只给一套。 */
        oddsLite.win20 = { days: 20, per_day: win20.per_day, bars: win20.bars, basis: win20.basis, coarse: !!win20g.coarse, granu_note: win20g.note };
        /* v1.60.139：短线口径的命中必须在 5 日窗口里判。coarse 时给 null 并说明，不许把「只看到 1 根」当成「5 日没到」 */
        oddsLite.win5 = { days: 5, per_day: win5 ? win5.per_day : null, bars: win5 ? win5.bars : null,
          coarse: !!(win5 && win5.coarse), basis: win5 ? win5.basis : null };
        oddsLite.reach_5 = (path5 && (path5.first === "target_only" || path5.first === "target_first"));
        oddsLite.path5_first = path5 ? path5.first : null;
        oddsLite.reach_5_note = !win5 ? "无粒度信息" : (win5.coarse
          ? "粒度过粗（5 日只折算到 " + win5.bars + " 根），5 日命中不可评"
          : "5 日窗口 = " + win5.bars + " 根，命中与 20 根口径分开算");
        if (path20d) {
          const pctPathD = pathOutcome(klines, rpp.raw_end_idx, round4(pctStop), round4(pctTarget), long, win20.bars);
          oddsLite.pct_caliber_d = { stop: round4(pctStop), target: round4(pctTarget), rr: 3,
            first: (pctPathD ? pctPathD.first : null),
            reach_20: !!(pctPathD && (pctPathD.first === "target_only" || pctPathD.first === "target_first")),
            note: "文档口径 + 20 日折算窗口（" + win20.bars + " 根）" };
          const hitS = path20d && (path20d.first === "target_only" || path20d.first === "target_first");
          const hitP = pctPathD && (pctPathD.first === "target_only" || pctPathD.first === "target_first");
          oddsLite.cross_d = { band: (pDist > 20) ? "beyond" : "within",
            struct_state: hitS ? "hit" : (path20d.first === "unknown_partial" ? "unknown" : "miss"),
            pct_state: hitP ? "hit" : ((!pctPathD || pctPathD.first === "unknown_partial") ? "unknown" : "miss"),
            cell: "" };
          oddsLite.cross_d.cell = oddsLite.cross_d.band + "_pct_" + oddsLite.cross_d.pct_state;
        }
      }
    }
  }
  const retestOpen = retest ? (retest.pen_idx === pens.length - 1) : null;
  const stageConfirmed = (derive.stage !== 4) ? null
    : (confirmedBy === "次级别（原文口径）" ? true : (retestOpen === false));
  if (derive.stage === 4 && stageConfirmed === false) {
    derive = Object.assign({}, derive, {
      stage_label: derive.stage_label + "·【待确认】回试笔未走完，站稳结论待该笔确认"
    });
  }
  return Object.assign(base, {
    stage: derive.stage, code: derive.code, reached: reached,
    /* v1.60.130：20 根路径（先破止损 / 先到目标 / 都没碰），与收盘口径的持有期并列输出 */
    path20: path20,
    /* v1.60.131：同一条路径按「连续 3 根收盘破位」执行的结果（与 path20 的碰到就走并列） */
    path20c3: path20c3,
    /* v1.60.143：两口径结论关系（same / c3_looser / c3_stricter / reversed / shifted / unknown） */
    path_rel: pathRel,
      /* v1.60.135：按「20 个交易日」折算窗口的结果（与 path20 的「20 根」并列；日线两者相同，此时为 null） */
      path20d: path20d,
      win20: win20,
    /* v1.60.137：5 日窗口的粒度声明（bars / coarse / note），与 20 日并列，不许只印收益 */
    win5: win5,
    /* v1.60.139：5 日窗口路径（原文短线口径）；coarse 时为 null，不是「没到」 */
    path5: path5,
    horizonD: horizonD,
    /* v1.60.132：计划级赔率（与 path20 同源），并与可达性绑定 */
    odds_lite: oddsLite,
    /* v1.60.130：计划级持有期（与 path20 同一建仓根、同一止损），用于两口径交叉对照 */
    horizon20: horizon20,
    /* v1.60.108：软条件硬化说明必须随结果输出，否则页面拿不到 */
    soft_gate_hardened: (derive.soft_gate_hardened === true),
    soft_gate_note: derive.soft_gate_note || null,
    /* v1.60.117：最弱反弹档的安全性与退出紧迫度必须随结果输出（页面/对账要用） */
    first_bp_safety: (derive.first_bp_safety === undefined ? null : derive.first_bp_safety),
    exit_urgency: (derive.exit_urgency === undefined ? null : derive.exit_urgency),
    /* v1.60.109：单向降级的缘由与原文备注必须随结果输出 */
    downgrade_reason: (derive.downgrade_reason === undefined ? null : derive.downgrade_reason),
    source_note: (derive.source_note === undefined ? null : derive.source_note),
    rebound: { pen_idx: rebound.pen_idx, date: rebound.end_date, edge: round4(edgeHigh), open: rebound.pen_idx === pens.length - 1 },
    retest: retest ? { pen_idx: retest.pen_idx, date: retest.end_date, edge: round4(long ? retest.low : retest.high), open: retest.pen_idx === pens.length - 1 } : null,
    retest_open: retestOpen, confirmed: stageConfirmed,
    stage_label: derive.stage_label, action: derive.action,
    confirmed_by: confirmedBy, conflict: conflict, conflict_note: conflictNote,
    lower_view: lowerView, lower_check: lowerCheck,
    odds: odds,
    unreachable: unreachableList, unreachable_n: unreachableList.length,
    /* v1.60.122：零例分支也要自证。契约 v2.42 要求不可达/零例分支必须登记来源，
       不能只靠「文案写对了」就算完成。真实扫描（8 数据集 step=10，313 个回试计划）：
       code=no_consider（原文 L2592「反弹第 1 波达不到最后一个中枢，基本不考虑」）0 例。 */
    zero_scan: [{ key: "stage1_no_consider",
      item: "第 29 课 L2592：反弹第 1 波达不到最后一个中枢 → 基本不考虑",
      status: "真实扫描 0 例、可构造样本",
      evidence: "8 组数据集、步长 10：313 个回试计划 0 例（构造样本可达：反弹未触及中枢最低点 DD，到达位置为中枢下方）" }],
    /* v1.60.151：回抽深度（占中枢高度）与擦边标记 */
    reached_depth: _depth,
    graze: _depth.graze,
    /* v1.60.152：收盘口径的深度与两口径是否分档不同 */
    reached_depth_close: base.reached_depth_close,
    depth_flip: _flip,
    extension_check: (derive.extension_check === undefined ? null : derive.extension_check),
    extension_struct: (derive.extension_struct === undefined ? null : derive.extension_struct)
  });
}

/* ---------------- 第 29 课 抄底第三步：次级别向上走势盘整背驰就出掉 ----------------
   原文（L2594-2596）：「根据走势必完美，一定还有一个次级别的向上走势类型，如果这走势类型出现盘整背驰，
   那就要出掉，如果不出现，那就要恭喜你了，你买到了一个所谓 V 型反转的股票。」
   适用范围严格限定：只有走到「回试站稳（阶段 4）」才有持仓可谈退出；
   阶段 1/2/3 是没买，阶段 5/6 是没站稳/结构已坏，都不该给"持有/出掉"建议。
   盘整背驰只认 scope 以「盘整背驰」开头且 weakened && same_side 的候选——趋势背驰不属于本条。 */
/* v1.60.104：反弹波的「次级别背驰」到底卡在哪一条门——把 0 例说清楚。
   原文 L2590 要求「反弹的第 1 波次级别背驰后出掉」。本实现在单周期下用本级别笔近似次级别走势
   （与 plan.approximation 同口径），所以这个结论的可信度取决于 b/c 两段是否可比。
   实测 45 个阶段 1/2 反弹笔：29 个的进入段 area_b=0（下跌趋势里的反弹，价格在涨、柱子一直是绿的），
   根本没有同侧面积可比；其余死在「未创新极值」「面积不缩」。旧版一律输出「观察级」，
   与「力度差一点点」长得一模一样。这里把状态拆成五档，并给出每个门的实测数字。 */
/* v1.60.105：反弹波的次级别背驰，做成独立于阶段的判定。
   v1.60.104 查实两件事：① 只要传入次级别（30 分钟），阶段 1/2 就不再出现（阶段机被改判到 4/5/6），
   所以「在阶段 1/2 里用次级别判」这条路根本走不到；② 单周期近似里 45 个反弹笔有 29 个不可比。
   本版把口径抽出来：先按原文用次级别（30 分钟）判——窗口取反弹笔起止；次级别覆盖不到时退回本级别近似，
   并在 basis_reason 写明为什么退（no_lower / lower_no_pens / lower_not_covered / lower_no_cand）。
   这样「用了哪一层证据」第一次变成可审计字段，而不是注释里的一句话。 */
function waveDivPick(cs) {
  const none = { status: "no_cand", cands: 0, side: null, area_b: null, area_c: null, area_c_cmp: null,
    area_ratio: null, move_b: null, move_c: null, move_ratio: null,
    new_extreme: null, dif_confirm: null, zero_retrace: null, leaving: null, leaving_grade: null, scope: null };
  if (!cs || !cs.length) return none;
  const strong = cs.filter(c => c.weakened === true && c.same_side === true
    && String(c.scope || "").indexOf("背驰") >= 0);
  const pick = strong.length ? strong[0] : cs.slice().sort((a, b) => {
    const ia = a.incomparable ? 1 : 0, ib = b.incomparable ? 1 : 0;
    if (ia !== ib) return ia - ib;
    const ra = ((a.area_b || 0) > 0 ? a.area_c_cmp / a.area_b : 99);
    const rb = ((b.area_b || 0) > 0 ? b.area_c_cmp / b.area_b : 99);
    return ra - rb;
  })[0];
  const ab = pick.area_b || 0, mb = pick.move_b || 0;
  return { status: strong.length ? "confirmed" : (pick.incomparable ? "incomparable" : "watch"),
    cands: cs.length, side: (pick.incomparable === undefined ? null : pick.incomparable),
    area_b: pick.area_b, area_c: pick.area_c, area_c_cmp: pick.area_c_cmp,
    area_ratio: ab > 0 ? round4(pick.area_c_cmp / ab) : null,
    move_b: pick.move_b, move_c: pick.move_c,
    move_ratio: mb > 0 ? round4((pick.move_c || 0) / mb) : null,
    new_extreme: pick.new_extreme, dif_confirm: pick.dif_confirm, zero_retrace: pick.zero_retrace,
    leaving: pick.leaving, leaving_grade: (pick.leaving_grade === undefined ? null : pick.leaving_grade),
    scope: pick.scope };
}
function reboundWaveDivGated(bp, divCands, lower, pen, rebound) {
  const baseW = { status: "no_pen", pen: (bp === undefined ? null : bp), cands: 0, side: null,
    area_b: null, area_c: null, area_c_cmp: null, area_ratio: null,
    move_b: null, move_c: null, move_ratio: null,
    new_extreme: null, dif_confirm: null, zero_retrace: null,
    leaving: null, leaving_grade: null, scope: null,
    basis: "self", basis_reason: "no_lower", lower_pens: 0, lower_level: null,
    lower_trend_ready: null, lower_trend_pivots: 0 };
  if (bp === null || bp === undefined || !Array.isArray(divCands)) return baseW;
  let r = waveDivPick(divCands.filter(c => c.c_pen === bp));
  let basis = "self", reason = "no_lower", lowerPens = 0, lowerPivots = 0, lowerTrendReady = null;
  const lowerLevel = (lower && lower.meta && lower.meta.level) ? lower.meta.level : null;
  if (lower && Array.isArray(lower.pens)) {
    if (!lower.pens.length) reason = "lower_no_pens";
    else {
      const ws = (pen && pen.start_date) ? String(pen.start_date) : "";
      const we = String(((rebound && rebound.date) || (pen && pen.end_date) || ""));
      if (!ws || !we) reason = "lower_no_window";
      else {
        const ov = lower.pens.filter(p => p.dir === "up"
          && String(p.end_date) >= ws && String(p.start_date) <= we);
        lowerPens = ov.length;
        if (!ov.length) reason = "lower_not_covered";
        else {
          /* v1.60.106 口径纠正：原文 L2591「反弹的第 1 波次级别背驰」里的「次级别背驰」是走势类型级，
             与第 17 课原理二同口径——须含 ≥1 个次级别中枢；笔级盘整背驰不算。
             v1.60.105 直接拿次级别笔候选判，等于又一次放宽成「笔级背驰」，与 stage4 的 trend_ready 门自相矛盾。 */
          const i0 = lower.pens.indexOf(ov[0]), i1 = lower.pens.indexOf(ov[ov.length - 1]);
          const pv2 = (lower.pivots || []).filter(p => p.pen_end >= i0 && p.pen_start <= i1);
          lowerPivots = pv2.length;
          lowerTrendReady = (ov.length >= 2 && lowerPivots >= 1);
          if (!lowerTrendReady) reason = "lower_no_trend";
          else {
            const idx = i1;
            const c2 = (lower.divergence_candidates || []).filter(c => c.c_pen === idx);
            if (!c2.length) reason = "lower_no_cand";
            else { r = waveDivPick(c2); basis = "lower"; reason = "lower_used"; }
          }
        }
      }
    }
  }
  return Object.assign({}, baseW, r, { basis: basis, basis_reason: reason,
    lower_pens: lowerPens, lower_level: lowerLevel,
    lower_trend_ready: lowerTrendReady, lower_trend_pivots: lowerPivots });
}
function divergenceExitCheck(plan, lower, divCands, pens) {
  if (!plan) return null;
  const base = {
    applicable: false, status: null, exit: null, up_waves: 0, up_pens: 0,
    trend_ready: null, trend_pivots: 0, trend_pens: 0,
    plan_confirmed: (plan.confirmed === undefined ? null : plan.confirmed),
    hold_reason: null, exit_reason: null, break_div_level: null, extension_check: null,
    break_div_gate: null, break_div_gate_note: null,
    drop_candidate: false, drop_candidate_reason: null,
    rule: "原文第29课 L2594-2596：回试站稳买入后，走势必完美保证还有一个次级别向上走势类型；该走势出现盘整背驰就出掉，不出现则是 V 型反转"
  };
  /* v1.60.105：反弹波的次级别背驰独立于阶段算一次——阶段 1/2 在有次级别数据时不出现，
     不独立出来这条口径就永远只用得到单周期近似。这里是「证据层别的自白」，不改退出结论。 */
  if (plan.rebound && plan.dir === "long") {
    const rbP = (Array.isArray(pens) && plan.rebound.pen_idx !== null && plan.rebound.pen_idx !== undefined)
      ? pens[plan.rebound.pen_idx] : null;
    base.wave_div = reboundWaveDivGated(plan.rebound.pen_idx, divCands, lower, rbP, plan.rebound);
  }
  /* v1.60.107：原文 L2591-2592「如果这个位置还不能达到最后一个中枢，那么这个股票可以基本不考虑」
     是独立判据，v1.60.103 却把它塞进「反弹波背驰确认」的 exit 对象里 —— 背驰 0 例，它必然 0 例。
     口径也漏了一半：只认「只摸到 DD」（to_dd），漏了「连 DD 都没到」（below_dd），而后者原文语气更重（code=no_consider）。
     本版独立判：只要多头反弹没回到中枢区间（below_dd / to_dd）就置位，与背驰无关。 */
  if (plan.dir === "long" && (plan.reached === "to_dd" || plan.reached === "below_dd")) {
    base.drop_candidate = true;
    base.drop_candidate_reason = plan.reached;
  }
  /* v1.60.84：第 29 课原文（L2580-2587）给的是完整持仓链，不是「只有阶段 4 才有持仓」：
     「在一、二类买点先买了，然后观察第三类买点是否出现，出现就继续持有，否则就可以抛出」
     「突破的次级别走势背驰时先出掉，然后看回试是否形成三买，形成就回补，不形成就不回补」
     旧实现把阶段 3（已突破等回试）和阶段 5（回试没站稳）都判成 not_in_position，说「本来就没有持仓建议」，
     等于把原文里最关键的「继续持有 / 就可以抛出」整段砍掉。
     真实数据（509 个干净时点）：阶段 3 共 19 例、阶段 5 共 48 例，全部落在 not_in_position（0 例给处置）。 */
  if (plan.stage === 3) {
    /* v1.60.85：原文 L2583-2584 还有一条此前完全没实现的操作：
       「完全可以在突破的次级别走势背驰时先出掉，然后看回试是否形成第三类买点，形成就回补，不形成就不回补。」
       单周期数据下用本级别笔近似次级别走势（与 plan.approximation 同一口径）：突破笔＝反弹笔。
       分三档，不把「观察级候选」当背驰：none（无候选）/ watch（有候选但 weakened 未成立）/ confirmed（成立级）。
       真实数据（19 个阶段 3 干净时点）：19/19 只有「观察级」，confirmed 0 例——这条在现有数据里从未触发；
       但触发时给的是「先出掉」，不是「等回试」。 */
    const bp = plan.rebound ? plan.rebound.pen_idx : null;
    let lvl = "none";
    if (Array.isArray(divCands) && bp !== null && bp !== undefined) {
      const cs = divCands.filter(c => c.c_pen === bp);
      const strong = cs.filter(c => c.weakened === true && c.same_side === true
        && String(c.scope || "").indexOf("背驰") >= 0);
      if (strong.length) lvl = "confirmed";
      else if (cs.length) lvl = "watch";
    }
    /* v1.60.111：这条 exit_reason 从上线至今 0 例。0 例本身不算错，但读者只看到
       「持有·等三买」，看不到「为什么先出掉的条件一次都没满足」。这里把卡点逐层算出来：
       无突破笔 → 无候选 → 力度未衰减 → 非同侧 → 其它。判据一个字没改，只把死路标出来。 */
    let bGate = null, bGateNote = "";
    if (lvl !== "confirmed") {
      if (bp === null || bp === undefined) {
        bGate = "no_rebound_pen"; bGateNote = "没有突破笔（无法近似次级别走势）";
      } else {
        const cs2 = (Array.isArray(divCands) ? divCands : []).filter(c => c.c_pen === bp);
        if (!cs2.length) {
          bGate = "no_div_cand"; bGateNote = "突破笔之前没有可比的同向段（不构成背驰对子）";
        } else {
          const wk = cs2.filter(c => c.weakened === true);
          if (!wk.length) {
            const best = cs2.slice().sort((x, y) => (x.area_c_cmp || 0) - (y.area_c_cmp || 0))[0];
            bGate = "not_weakened";
            bGateNote = "有背驰对子，但离开段力度没有衰减（面积比 " + String(best.area_c_cmp)
              + " / 幅度 " + String(best.move_c) + " 对 " + String(best.move_b) + "）";
          } else if (!wk.filter(c => c.same_side === true).length) {
            bGate = "not_same_side";
            bGateNote = "力度已衰减，但两段不在 0 轴同侧（第24课的同侧面积比较前提不成立）";
          } else {
            bGate = "not_confirmed_other";
            bGateNote = "候选已成立但未达确认档（沿用观察级）";
          }
        }
      }
    }
    if (lvl === "confirmed" && plan.rebound) {
      /* v1.60.86：原文 L2583 的「先出掉」主语是「在一、二类买点先买了」的多头持仓，
         第 29 课通篇没有空头版本的操作链。空头镜像照抄会凭空造出一条原文没有的离场规则
         （真实数据里 39 例 stage5|short 沿这条镜像 exit 之后价格仍续跌 16.73%）。
         结构事实照报（break_div_level = confirmed），操作结论不给。 */
      if (plan.dir === "short") {
        return Object.assign(base, {
          applicable: true, status: "hold", hold_reason: "mirror_no_source", break_div_level: "confirmed",
          note: "突破段（向下笔）本身已背驰——但原文 L2583 的「先出掉」是「一、二类买点先买了」之后的处置，"
            + "第 29 课没有空头版本。此处只报结构事实（突破笔已背驰），不给离场结论"
        });
      }
      return Object.assign(base, {
        applicable: true, status: "exit", hold_reason: null, exit_reason: "break_pen_div",
        break_div_level: "confirmed",
        exit: { date: plan.rebound.date, price: plan.rebound.edge, pen_idx: bp },
        note: "突破这一段本身在次级别已背驰（" + String(plan.rebound.date) + " 到 " + String(plan.rebound.edge)
          + "）：原文 L2583「突破的次级别走势背驰时先出掉，然后看回试是否形成三买，形成就回补，不形成就不回补」"
      });
    }
    /* v1.60.89：上一版只把「突破笔 confirmed」这一支的空头改成 mirror_no_source，
       另外两档（watch / none）漏了——hold_reason 仍是 await_third_buy，页面对空头显示
       「继续持有·等三买」，与 note 里「不给离场结论」自相矛盾，也等于凭空给空头一条原文没有的持有规则。
       真实 stage3|short 共 13 例（600733 日线 2024-01/02）：之后 20 根 end 中位 −27.23%、最深 −89.49%——
       用户读到「继续持有」就是在下跌途中被劝扛。三档一律 mirror_no_source，档位照报。 */
    if (plan.dir === "short") {
      return Object.assign(base, {
        applicable: true, status: "hold", hold_reason: "mirror_no_source", break_div_level: lvl,
        break_div_gate: bGate, break_div_gate_note: bGateNote,
        note: "已跌破 ZD、第一次回抽还没走出来（一卖镜像）：结构上对应原文「观察第三类买点是否出现」，"
          + "但第 29 课没有空头持仓版处置，此处只报结构、不给离场结论"
          + (lvl === "watch" ? "（突破笔存在观察级背驰候选，未达成立门槛：原文「先出掉」的条件还没到）" : "")
      });
    }
    return Object.assign(base, {
      applicable: true, status: "hold", hold_reason: "await_third_buy", break_div_level: lvl,
      break_div_gate: bGate, break_div_gate_note: bGateNote,
      note: "已突破 ZG、第一次回试还没走出来：原文「观察第三类买点是否出现，出现就继续持有，否则就可以抛出」——此处持有等回试结论；站稳转「继续持有 + 等次级别向上走势盘整背驰」，没站稳转抛出"
        + (lvl === "watch" ? "（突破笔存在观察级背驰候选，未达成立门槛：原文「先出掉」的条件还没到）" : "")
    });
  }
  if (plan.stage === 5) {
    /* 回试没站住：多头侧三买不成立 —— 原文 L2582「观察第三类买点是否出现，出现就继续持有，否则就可以抛出」，
       L2584「形成就回补，不形成就不回补」。这个结论是**否定性**的：回试已经跌回中枢，
       后续笔再延伸只会更低、不会翻回站稳，所以不需要等回试笔确认（与阶段 4「站稳」需要确认正好相反）。
       多头 9 例实测：exit 之后 20 根中位 −5.53%，与该结论一致。 */
    const rr = plan.retest || {};
    const rrEdge = (rr.edge === undefined ? "—" : rr.edge);
    /* v1.60.87：把「会不会是级别扩展」这一层用原文自己的区分法结掉，别再留成含糊的备注。
       ext.verdict = non_extension 时说明回抽级别低于中枢级别（L2511：级别扩展要求反弹级别 ≥ 中枢级别），
       这批样本里就是「盘整背驰后转向」的那一类，不是扩展。 */
    const ext = plan.extension_check || null;
    const extNote = (ext && ext.checked)
      ? ("；级别扩展核对：反弹 " + ext.retest_bars + " 根 vs 中枢 " + ext.pivot_bars + " 根 → "
        + (ext.verdict === "non_extension" ? "不属级别扩展（L2511 区分法：反弹级别低于中枢级别）"
          : "回抽级别不低于中枢，可能是级别扩展（L2566），结论要打折"))
      : "";
    if (plan.dir === "short") {
      /* v1.60.86：空头侧不照抄。原文第 29 课的持仓链主语是「在一、二类买点先买了」的人（L2580），
         整课没有空头版本；而 L2566 备注恰恰提醒「第一次次级别回抽即使回到中枢，也有可能是级别扩展」，
         即「回到中枢」不构成卖点失败的充分条件。真实 39 例 stage5|short 沿旧镜像 exit 之后
         价格仍续跌（中位顺向 16.73%），说明镜像结论方向和实际走势相反。
         结构照报，操作结论不给。 */
      return Object.assign(base, {
        applicable: true, status: "hold", hold_reason: "mirror_no_source", extension_check: ext,
        note: "回抽升回中枢、没站住 ZD（" + String(rrEdge) + "）：三卖未成立。原文 L2580-2587 的「否则就可以抛出 /"
          + " 不形成就不回补」是「先买入再等三买」的多头持仓链，没有空头版本；L2566 还备注「第一次次级别回抽即使回到中枢，"
          + "也有可能是级别扩展」。空头侧照抄会给出原文没有依据的离场结论——此处只报结构，不给" + extNote
      });
    }
    /* v1.60.88：L2511 区分法的另一半——真的判成级别扩展时，操作不是「三买不成立」，而是「尽快退出」。
       原文 L2502-2504：只触及最后一个中枢 DD 的反弹「就是背弛后最弱的反弹，这种反弹，将把最后一个中枢变成一个
       级别上的扩展」；L2506-2509：「如果不幸碰到这种情况，在资金利用率的要求下，当然是要找机会马上退出，
       否则就会浪费时间了。」所以 possible_extension 的落点是**反弹笔**（马上退出），不是回试笔（等确认）。 */
    if (ext && ext.checked && ext.verdict === "possible_extension") {
      const rb = plan.rebound || {};
      return Object.assign(base, {
        applicable: true, status: "exit", hold_reason: null, exit_reason: "level_extension",
        exit: { date: (rb.date === undefined ? null : rb.date), price: (rb.edge === undefined ? null : rb.edge),
          pen_idx: (rb.pen_idx === undefined ? null : rb.pen_idx) },
        extension_check: ext,
        note: "反弹只触及最后一个中枢的低点、且回抽级别不低于中枢：这是原文 L2502-2504 的「背弛后最弱反弹」——"
          + "这种反弹会把最后一个中枢变成级别上的扩展。对这种情形原文 L2506-2509 给的是「在资金利用率的要求下，"
          + "当然是要找机会马上退出，否则就会浪费时间了」——落点取反弹笔，不等回试确认" + extNote
      });
    }
    /* 取不到笔跨度（unknown）时，两种可能刚好相反：盘整背驰转三卖 → 此处抛出；最弱反弹致中枢升级 → 反弹处尽快退出。
       不可判就不给离场结论，避免把「不知道」写成「该抛」。 */
    if (ext && !ext.checked) {
      return Object.assign(base, {
        applicable: true, status: "hold", hold_reason: "level_unknown", extension_check: ext,
        note: "回试跌回中枢、没站住 ZG（" + String(rrEdge) + "）：三买不成立；但级别扩展核对取不到笔跨度（unknown），"
          + "分不清「盘整背驰转三卖」与「最弱反弹致中枢级别扩展」——两者操作相反（前者此处抛出、后者在反弹处尽快退出），"
          + "故此不给离场结论"
      });
    }
    return Object.assign(base, {
      applicable: true, status: "exit", hold_reason: null, exit_reason: "third_buy_failed",
      exit: { date: (rr.date === undefined ? null : rr.date), price: (rr.edge === undefined ? null : rr.edge),
        pen_idx: (rr.pen_idx === undefined ? null : rr.pen_idx) },
      extension_check: ext,
      note: "回试跌回中枢、没站住 ZG（" + String(rrEdge) + "）：三买不成立，原文「形成就回补，不形成就不回补」——已按一/二类买点持有者此处抛出" + extNote
    });
  }
  /* v1.60.89：原文那条「最弱反弹 → 中枢级别扩展 → 马上退出」的真正入口在这里，不在阶段 5。
     L2500-2504 说的是背驰后**反弹只触及最后一个中枢的 DD**；阶段 5 是「回抽回到中枢内」，是回试，另一件事。
     517 个真实时点里 reached=to_dd 共 2 例（00700 日线 2026-11-05，反弹 431.2 / DD 375.2），两例按 L2511
     都判 non_extension（反弹笔 5 根 vs 中枢 139 根），所以这条分支目前仍 0 例——由构造样本证明可达。 */
  if (plan.stage === 1 && plan.reached === "to_dd" && plan.dir === "long") {
    const ext1 = plan.extension_check || null;
    if (ext1 && ext1.checked && ext1.verdict === "possible_extension") {
      const rb1 = plan.rebound || {};
      return Object.assign(base, {
        applicable: true, status: "exit", hold_reason: null, exit_reason: "level_extension",
        exit: { date: (rb1.date === undefined ? null : rb1.date), price: (rb1.edge === undefined ? null : rb1.edge),
          pen_idx: (rb1.pen_idx === undefined ? null : rb1.pen_idx) },
        extension_check: ext1,
        note: "反弹只触及最后一个中枢的 DD（" + String((plan.must_reach === undefined ? "—" : plan.must_reach))
          + "），且反弹级别不低于中枢：原文 L2502-2504 的「背弛后最弱反弹」，会把最后一个中枢变成级别上的扩展；"
          + "L2506-2509 对这种情形要求「在资金利用率的要求下，当然是要找机会马上退出，否则就会浪费时间了」"
          + "——落点取反弹笔"
      });
    }
  }
  /* v1.60.103（原文复核·补全）：第 29 课第一条退出口径此前整段没实现。
     L2588-2592：「在第一次抄底时…然后在反弹的第 1 波次级别背驰后出掉，如果这个位置还不能达到最后一个中枢，
     那么这个股票可以基本不考虑」
     阶段 1/2（反弹进行中、还没走到回试）旧实现一律 not_in_position，理由写「阶段 0/1/2 是没买」——
     但原文这句话的主语正是「第一次抄底时买了」的人，那时已经有持仓，第一波背驰就是它的离场点。
     口径：单周期用本级别笔近似次级别走势（与 plan.approximation 同口径），背驰候选 c_pen = 反弹笔、weakened && same_side。
     空头侧原文无版本，不照抄（仍走下方 not_in_position，不给结论）。 */
  if ((plan.stage === 1 || plan.stage === 2) && plan.rebound && plan.dir === "long") {
    const bp1 = plan.rebound.pen_idx;
    /* v1.60.104：五档诊断一并挂到 exit_plan.wave_div，观察级也要说清卡在哪一条门 */
    const waveDiv = base.wave_div || reboundWaveDivGated(bp1, divCands, lower, null, plan.rebound);
    if (waveDiv.status === "confirmed") {
      const rb3 = plan.rebound;
      const notToPivot = (plan.reached === "to_dd");
      return Object.assign(base, {
        applicable: true, status: "exit", hold_reason: null, exit_reason: "rebound_wave_div",
        break_div_level: "confirmed", drop_candidate: (base.drop_candidate === true || notToPivot), wave_div: waveDiv,
        exit: { date: rb3.date, price: rb3.edge, pen_idx: bp1 },
        note: "反弹这一笔本身在次级别已背驰（" + String(rb3.date) + " 到 " + String(rb3.edge)
          + "）：原文 L2590「在反弹的第 1 波次级别背驰后出掉」"
          + (notToPivot ? "；而且这个位置还回不到最后一个中枢（只到 DD）：原文 L2591-2592「这个股票可以基本不考虑」" : "")
      });
    }
  }
  if (plan.stage !== 4) {
    return Object.assign(base, {
      status: "not_in_position",
      note: "还没走到「回试」这一步（当前阶段 " + plan.stage + "）：阶段 0/1/2 是没买；阶段 6 有两种 —— 本级别突破后回试击穿是真作废，本级别未突破而次级别破位的只是「级别扩展」可能（L2566）"
    });
  }
  /* v1.60.79：第 29 课这条规则的成立前提是「回试站稳买入后」。
     真实数据回放实测（600733 日线截断 370 根）：阶段 4 恒建立在未走完的回试笔上，
     该笔延到 400 根低点由 7.12 变 5.74、结论立刻降为阶段 5。
     所以「站稳」未确认时，买入这个前提本身不存在，持有/出掉都无从谈起——
     旧版仍会往下走（无次级别就给 no_lower），读起来像「已持仓、只是缺少数据」，是误导。
     现在直接给第五态 unconfirmed，不再让下游把「前提未成立」读成「数据不足」。 */
  if (base.plan_confirmed === false) {
    return Object.assign(base, {
      status: "unconfirmed",
      note: "「回试站稳」仍建立在未走完的回试笔上（回试笔 " + String((plan.retest && plan.retest.date) || "—")
        + " 未确认）：第 21 课要求最后一笔经次级别确认才可下结论，买入前提尚未成立，不给持有/出掉结论"
    });
  }
  const since = String((plan.retest && plan.retest.date) || (plan.rebound && plan.rebound.date) || "");
  const lp = (lower && lower.pens) || [];
  if (!lp.length) {
    return Object.assign(base, {
      status: "no_lower",
      note: "没有次级别数据：原文要求看「次级别向上走势」是否盘整背驰，单周期无法判定，不给持有/出掉结论"
    });
  }
  /* 站稳之后已经走出的次级别向上笔数（只作计数，不当作走势） */
  let upPens = 0;
  for (const p of lp) {
    if (p.dir !== (plan.dir === "short" ? "down" : "up")) continue;
    if (since && String(p.end_date) <= since) continue;
    upPens += 1;
  }
  /* v1.60.59 走势类型门：原文 L2594 要的是「次级别的向上走势类型」，不是「向上笔」。
     第 17 课原理二：任何完成的走势类型必然包含一个以上的中枢。故含 ≥1 个次级别中枢才算走势成形。
     旧版把笔直接当走势：只要有一笔向上笔 + 笔级盘整背驰，就给出「出掉」，
     把走势的一部分当成了走势整体，与原文「一定还有一个次级别的向上走势类型」不符。 */
  const lastEnd = String(((lp[lp.length - 1]) || {}).end_date || "").slice(0, 10);
  const mt = minTrendOf(lower, since, lastEnd);
  const trendReady = !!(mt && mt.pivots >= 1);
  const upWaves = trendReady ? 1 : 0;
  const cands = (lower.divergence_candidates || []).filter(c =>
    c.dir === (plan.dir === "short" ? "down" : "up") &&
    String(c.scope || "").indexOf("盘整背驰") === 0 &&
    c.weakened === true && c.same_side === true);
  let hit = null;
  for (const c of cands) {
    const p = lp[c.c_pen];
    if (!p) continue;
    if (since && String(p.end_date) <= since) continue;   // 站稳之前的盘整背驰不算（那是买点前的结构）
    hit = { date: p.end_date, price: round4(plan.dir === "short" ? p.low : p.high), pen_idx: c.c_pen };
  }
  if (hit && !trendReady) {
    return Object.assign(base, {
      applicable: true, status: "hold", hold_reason: "await_up_trend_div", up_waves: upWaves, up_pens: upPens,
      trend_ready: false, trend_pivots: (mt && mt.pivots) || 0, trend_pens: (mt && mt.pens) || 0,
      note: "次级别向上只走出 " + upPens + " 笔、0 中枢（" + hit.date + " 那笔有笔级盘整背驰）：按第 17 课原理二尚未构成次级别向上走势类型，"
        + "原文要的是「走势类型出现盘整背驰才出掉」，笔级背驰不作数，继续持有等走势成形"
    });
  }
  if (hit) {
    return Object.assign(base, {
      applicable: true, status: "exit", exit_reason: "up_trend_div", exit: hit, up_waves: upWaves, up_pens: upPens,
      trend_ready: true, trend_pivots: mt.pivots, trend_pens: mt.pens,
      note: "次级别向上走势 " + hit.date + " 出现盘整背驰（到 " + hit.price + "），按原文出掉"
    });
  }
  return Object.assign(base, {
    applicable: true, status: "hold", hold_reason: "await_up_trend_div", up_waves: upWaves, up_pens: upPens,
    trend_ready: trendReady, trend_pivots: (mt && mt.pivots) || 0, trend_pens: (mt && mt.pens) || 0,
    note: upPens === 0
      ? "站稳之后次级别还没走出完整的向上笔：按走势必完美应有至少一个次级别向上走势，等它走完再看是否盘整背驰"
      : (!trendReady
        ? "已走出 " + upPens + " 个次级别向上笔、0 中枢，尚未构成次级别向上走势类型（第 17 课原理二）；继续持有，等中枢出现再判断是否盘整背驰"
        : "已形成 1 个次级别向上走势类型（" + mt.pens + " 笔、含 " + mt.pivots + " 个中枢），尚无盘整背驰：按原文继续持有（不出现盘整背驰就是 V 型反转）")
  });
}

/* ---------------- 买卖点候选 ---------------- */
/* v1.60.31 原文补完（第 21 课 L1594-1597）：
   「中枢扩张导致一个更大级别的中枢，而中枢新生，就形成一个上涨的趋势，这就是第三类买点后必然出现的两种情况。
    对于更大级别中枢的情况，肯定没有马上出现一个上涨趋势的情况诱人」——
   三买成立之后会走成两种，App 以前只给三买、从不告诉你后面会是哪一种。
   判据全部用几何事实，不自造级别刻度：
     ①后续中枢整体在离开方向之外（三买：ZD≥原ZG）→ 中枢新生 → 上涨趋势（原文最诱人）
     ②后续中枢与原中枢区间重叠     → 中枢扩张 → 原中枢升级（原文称不诱人）
     ③尚无后续中枢：现价仍在离开方向外 → 待定；已回到原区间 → 走成扩张；反向越破另一侧 → 失效
   三卖全镜像。 */
/* v1.60.37 缠师回复（阿娇回复整理 L135-137）：
   「多头前面用力过猛。常规走势扛住空头力量后再次多头创出新高。而多头前面过猛，后面不济。那就创不成新高。
     3 买转 2 卖。此为小转价格表现一种。」
   回复给的判据是两条几何事实，不是感觉：
     ①三买之后再没越过离开段最高（创不出新高）；
     ②跌破三买位（回抽低点）。
   两条同时成立即「3 买转 2 卖」；只有①成立是「创不成新高·待破位」，等②出现才转。
   三卖全镜像（创不出新低 + 站回三卖位）。缺 leave_high/leave_low 时返回 null，不猜。 */
function thirdFailToSecond(pens, cand) {
  if (!pens || !pens.length || !cand || cand.pen_idx == null) return null;
  const up = (cand.dir === "多");
  const ref = up ? cand.leave_high : cand.leave_low;
  if (ref == null) return null;
  const from = cand.pen_idx + 1;
  /* v1.60.37 口径限定：只看三买之后的「第一段」（原文语境是紧接着的下一波，不是此后到今天的全历史）。
     旧写法会把 pen_idx 之后所有笔取极值，等于用未来数据把每条三买最终都判成「转过」，既违反无未来函数，也失去操作意义。
     现在：p1 = 三买后第一笔（向上），p2 = 紧随的反向笔（用于判破位）。 */
  const p1 = pens[from];
  if (!p1) return { hit: false, status: "pending", note: "" };
  const p2 = pens[from + 1];
  const price = (cand.price == null ? null : cand.price);
  if (up) {
    if (p1.dir !== "up") return null;
    const hi = p1.high;
    const noHigh = hi < ref;
    const broken = price != null && !!p2 && p2.dir === "down" && p2.low < price;
    if (noHigh && broken) return { hit: true, to: "二卖",
      note: "三买之后再没越过离开段最高 " + f4(ref) + "（紧随的一段只到 " + f4(hi) + "），且下一段已跌破三买位 " + f4(price)
        + "：按缠师回复这就是「3 买转 2 卖」，属小转的价格表现之一，原上升结构已转成卖点结构" };
    if (noHigh) return { hit: false, status: "weakening",
      note: "三买之后未越过离开段最高 " + f4(ref) + "（紧随的一段只到 " + f4(hi) + "）：按回复属「创不成新高」，"
        + (price == null ? "三买位尚未确认（回抽段未结束），待其结束再判是否跌破" : "跌破三买位 " + f4(price) + " 即转二卖") };
    return { hit: false, status: "none", note: "" };
  }
  if (p1.dir !== "down") return null;
  const lo = p1.low;
  const noLow = lo > ref;
  const regained = price != null && !!p2 && p2.dir === "up" && p2.high > price;
  if (noLow && regained) return { hit: true, to: "二买",
    note: "三卖之后再没跌破离开段最低 " + f4(ref) + "（紧随的一段只到 " + f4(lo) + "），且下一段已站回三卖位 " + f4(price)
      + "：按缠师回复镜像即「3 卖转 2 买」，属小转的价格表现之一" };
  if (noLow) return { hit: false, status: "weakening",
    note: "三卖之后未跌破离开段最低 " + f4(ref) + "（紧随的一段只到 " + f4(lo) + "）：按回复属「创不成新低」，"
      + (price == null ? "三卖位尚未确认（反抽段未结束），待其结束再判是否站回" : "站回三卖位 " + f4(price) + " 即转二买") };
  return { hit: false, status: "none", note: "" };
}
function thirdPointEvolution(pivots, idx, dir, lastClose, closeArr, anchorRawIdx, everLeft, penAfter, leftHigh, leftLow, retrace) {
  const z = pivots[idx];
  if (!z) return null;
  const up = (dir === "多");
  /* v1.60.44 只看「紧接着的下一个中枢」：原文第 21 课 L1594-1597 说的「三买之后形成的新的中枢」
     指的是紧接的那一个。旧实现遍历全部后续中枢、先找同向不重叠的、再找重叠的，
     于是「先出现反向中枢、之后才出现同向中枢」会被判成新生趋势，等于把已经反转的走势说成趋势延续。
     反向中枢必须当场判失效——第 18 课「趋势＝两个以上依次同向的中枢」，出现反向中枢即不再是原方向。 */
  const q = pivots[idx + 1];
  if (q) {
    if (up ? q.ZD >= z.ZG : q.ZG <= z.ZD) {
      const side = up ? "中枢上沿 " + f4(z.ZG) + " 之上" : "中枢下沿 " + f4(z.ZD) + " 之下";
      return { kind: "新生", trend: up ? "上涨趋势" : "下跌趋势",
        note: "后续中枢 " + f4(q.ZD) + "~" + f4(q.ZG) + " 整体在 " + side
          + "，中枢新生→" + (up ? "上涨趋势，原文称这是最诱人的情况" : "下跌趋势") };
    }
    if (up ? q.ZG <= z.ZD : q.ZD >= z.ZG) {
      const side2 = up ? "中枢下沿 " + f4(z.ZD) + " 之下" : "中枢上沿 " + f4(z.ZG) + " 之上";
      return { kind: "失效", note: "三买/三卖之后紧接的中枢 " + f4(q.ZD) + "~" + f4(q.ZG) + " 整体落在原中枢另一侧（" + side2
        + "）：走势反向、原" + (up ? "三买" : "三卖") + "失效；按第 18 课趋势＝依次同向中枢，这里已是" + (up ? "下跌" : "上涨") + "方向的中枢" };
    }
    return { kind: "扩张",
      note: "后续中枢 " + f4(q.ZD) + "~" + f4(q.ZG) + " 与原中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + " 区间重叠，走成中枢扩张、原中枢升级为更大级别；原文明确说这种情况不诱人" };
  }
  /* v1.60.46 收盘确认：after3 的「回到中枢内 / 跌破 ZD」不再看单点现价。
     600733 日线三买反抽最高 6.31 只比 ZD 6.30 高 0.01、收盘全在中枢下方——单点极值会插针误判；
     v1.60.45 那 19 处「延续」同理：现价一根长下影就能把「仍在上方」说成「已回到中枢内」。
     与 segCloseCnt 同一把尺子：连续 3 根收盘才算确认。原文第 20 课 L3055「次级别回抽一旦不重新回到
     中枢里，就意味着第三类买点出现了」——「重新回到中枢里」是停留状态，用收盘确认；
     原文没有给根数，3 根是本引擎统一工程口径（segCloseCnt 自三买三卖段级判定起就用 3 根）。 */
  const TAILN = 3;
  /* v1.60.47 统计窗口锚定到「中枢结束之后」：旧版取最后 3 根，无法区分两种情况——
     ①价格先离开中枢之上、再回落进区间（这才是「重回中枢 / 中枢延续」）；
     ②中枢结束后价格一直就在区间内摆动，从未离开过（这是「一直没离开」，不是「离开又回来」）。
     两者结论同为「三类买卖点不成立」，但描述不同；把「一直没离开」说成「落回」会让用户以为价格冲上去又跌回来了。 */
  /* v1.60.47 更关键的一层：先把「有没有离开过」查清楚，再说「回没回来」。
     实测 16 处被判「延续」的真实样本里，15 处中枢 pen_end 之后根本还没有成笔（或有了笔却没有一笔越过 ZG）——
     那是「中枢之后走势还没展开」或「三买尚未产生」，不是「离开后回落」。把前者说成「延续（三类买点无从成立）」，
     等于替一个尚未出现的信号发讣告。原文第 20 课：三买要求先有次级别离开中枢，再回抽不重回；没有离开，就没有三买可言。 */
  const penAfterN = (typeof penAfter === "number") ? penAfter : null;
  /* retrace：null＝回抽段未出现（或调用方未传）；0＝回抽段已出现但未结束；1＝已结束 */
  const retraceSt = (retrace === 0 || retrace === 1) ? retrace : null;
  const everLeftFlag = (everLeft === true || everLeft === false) ? everLeft : null;
  const anchorOk = (typeof anchorRawIdx === "number" && isFinite(anchorRawIdx) && closeArr && anchorRawIdx + 1 < closeArr.length);
  const win = (closeArr && closeArr.length) ? (anchorOk ? closeArr.slice(Math.max(0, anchorRawIdx + 1)) : closeArr.slice(-TAILN)) : null;
  const tail = win ? win.slice(-TAILN) : null;
  const leftZone = win ? (up ? win.some(function (v) { return v > z.ZG; }) : win.some(function (v) { return v < z.ZD; })) : false;
  const leftTxt = win ? (leftZone ? "" : "（自中枢结束以来收盘从未越过 " + (up ? "中枢上沿 " + f4(z.ZG) : "中枢下沿 " + f4(z.ZD)) + "，属一直未离开中枢，不是离开后回落）") : "";
  if (lastClose == null || !isFinite(lastClose)) {
    return { kind: "待定", note: "尚无后续中枢、也没有可用现价，无法判扩张还是新生" };
  }
  if (up) {
    if (tail) {
      let inCnt = 0, belowCnt = 0, aboveCnt = 0;
      for (const v of tail) { if (v >= z.ZD && v <= z.ZG) inCnt += 1; else if (v < z.ZD) belowCnt += 1; else aboveCnt += 1; }
      const tailTxt = "最近 " + tail.length + " 根收盘 " + tail.map(function (v) { return f4(v); }).join(" / ")
        + "，其中 " + inCnt + " 根落在区间内、" + belowCnt + " 根在 ZD 之下、" + aboveCnt + " 根在 ZG 之上";
      if (inCnt >= TAILN) {
        if (everLeftFlag === null && penAfterN === 0) {
          return { kind: "待定", ever_left: false, note: "未形成新中枢；" + tailTxt + "：中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + " 之后还没有形成新笔，走势尚未展开——既没离开过，也谈不上回来，先按待定（不是延续）" };
        }
        if (everLeftFlag === false) {
          return { kind: "待定", ever_left: false, note: "未形成新中枢；" + tailTxt + "：收盘落在原中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + " 之内，但中枢之后 " + penAfterN + " 笔最高只到 " + (leftHigh == null ? "未知" : f4(leftHigh)) + "、始终没有越过 中枢上沿 " + f4(z.ZG) + "——第 20 课三买要求先有次级别离开中枢，未离开就谈不上三类买点，也谈不上作废，先按待定" };
        }
        return { kind: "延续", ever_left: true, note: "未形成新中枢；" + tailTxt + "：收盘已连续落回原中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + " 之内，而此前确有笔越过 中枢上沿 " + f4(z.ZG) + "（最高 " + (leftHigh == null ? "未知" : f4(leftHigh)) + "）。按第 21 课 L1591-1592「中枢延续时中枢之上不可能有买点」，此处三类买点无从成立；这是中枢延续，不是中枢扩张" };
      }
      if (belowCnt >= TAILN) return { kind: "失效", note: "未形成新中枢；" + tailTxt + "：收盘连续跌破 中枢下沿 " + f4(z.ZD) + "，三买失效、走势已反转（按收盘确认，不是单根极值）" };
      /* v1.60.48「成立」单列：收盘连续 3 根在 ZG 之上、且没有形成新中枢，不是「待定」而是「买点已成立」。
         第 20 课 L3055：次级别回抽不重新回到中枢里 → 第三类买点出现；第 21 课 L1591-1592 反过来讲
         「中枢延续时中枢之上不可能有买点」——价格既在中枢之上、又没有重回中枢，延续被排除，买点成立。
         新中枢还没形成，判不了扩张还是新生；但「买点是否有效」这件事已经可以回答。
         旧版一律答「待定：不能断言新生」，把已成立的信号和尚未产生的信号写成同一个词，用户分不出哪个能动手。 */
      if (aboveCnt >= TAILN) {
        if (penAfterN === 0) {
          return { kind: "待定", ever_left: false, note: "未形成新中枢；" + tailTxt + "：收盘已在 中枢上沿 " + f4(z.ZG) + " 之上，但中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + " 之后还没有形成新笔——向上离开尚未构成一笔，先按待定" };
        }
        if (everLeftFlag === false) {
          return { kind: "待定", ever_left: false, note: "未形成新中枢；" + tailTxt + "：收盘在 中枢上沿 " + f4(z.ZG) + " 之上，但中枢之后 " + penAfterN + " 笔最高只到 " + (leftHigh == null ? "未知" : f4(leftHigh)) + "、无一越过 ZG——离开尚未成笔，先按待定" };
        }
        /* v1.60.48「成立」再分三级：离开（回抽还没出现）/ 反抽中（回抽段未结束）/ 成立（回抽已结束且未重回）。
           第 20 课的三买是「离开 + 回抽不重回」两件事，只有位置没有回抽段，就只有第一件事。
           旧版只看收盘位置，把「已上穿 ZG、回抽尚未出现」也写成成立——那是提前报喜，与上一轮防的「提前发丧」是同一类错。 */
        const upLevelTxt = "此前确有笔越过 ZG（最高 " + (leftHigh == null ? "未知" : f4(leftHigh)) + "）";
        if (retraceSt === null) {
          return { kind: "离开", ever_left: true, phase: "离开·反抽未出现", note: "未形成新中枢；" + tailTxt + "：收盘连续 " + TAILN + " 根全在 中枢上沿 " + f4(z.ZG) + " 之上、" + upLevelTxt + "——已向上离开中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + "，但回抽段尚未出现。第 20 课的三买要求「回抽不重新回到中枢里」，没有回抽就还没有买点，先按离开（离开已成立、买点未成立）" };
        }
        if (retraceSt === 0) {
          return { kind: "反抽中", ever_left: true, phase: "反抽段未结束", note: "未形成新中枢；" + tailTxt + "：收盘连续 " + TAILN + " 根全在 中枢上沿 " + f4(z.ZG) + " 之上、" + upLevelTxt + "；回抽段仍在进行、尚未结束，不能断言「不重回」，先按反抽中" };
        }
        return { kind: "成立", ever_left: true, phase: "离开未回", note: "未形成新中枢；" + tailTxt + "：收盘连续 " + TAILN + " 根全在 中枢上沿 " + f4(z.ZG) + " 之上、始终没有重回中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + "，" + upLevelTxt + "，回抽段已结束。按第 20 课 L3055「次级别回抽一旦不重新回到中枢里，就意味着第三类买点出现了」——三买成立、买点有效；新中枢尚未形成，暂不能判扩张还是新生" };
      }
      return { kind: "待定", note: "未形成新中枢；" + tailTxt + "：不足连续 " + TAILN + " 根，未达收盘确认门槛，先按待定（单根插针既不算回到中枢内，也不算跌破 ZD）" };
    }
    if (lastClose >= z.ZG) {
      if (retraceSt === null) return { kind: "离开", phase: "离开·反抽未出现", note: "现价 " + f4(lastClose) + " 在 中枢上沿 " + f4(z.ZG) + " 之上——已向上离开中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + "，但回抽段尚未出现，买点还谈不上成立（未传收盘序列，只按单点现价判，结论偏粗）" };
      return { kind: "成立", phase: "离开未回", note: "现价 " + f4(lastClose) + " 在 中枢上沿 " + f4(z.ZG) + " 之上、未重回中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + "：按第 20 课 L3055，回抽已出现且未重回，三买成立；新中枢尚未形成，暂不判扩张还是新生（未传收盘序列，只按单点现价判，结论偏粗）" };
    }
    if (lastClose <= z.ZD) return { kind: "失效", note: "现价 " + f4(lastClose) + " 已跌回 中枢下沿 " + f4(z.ZD) + " 之下，三买失效、走势已反转（未传收盘序列，只按单点现价判，结论偏粗）" };
    return { kind: "延续", note: "现价 " + f4(lastClose) + " 落在原中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + " 之内且未形成新中枢：按第 21 课 L1591-1592「中枢延续时中枢之上不可能有买点」，此处三类买点无从成立；这是中枢延续，不是中枢扩张（未传收盘序列，只按单点现价判，结论偏粗）" };
  }
  if (tail) {
    let inCnt = 0, belowCnt = 0, aboveCnt = 0;
    for (const v of tail) { if (v >= z.ZD && v <= z.ZG) inCnt += 1; else if (v > z.ZG) aboveCnt += 1; else belowCnt += 1; }
    const tailTxt2 = "最近 " + tail.length + " 根收盘 " + tail.map(function (v) { return f4(v); }).join(" / ")
      + "，其中 " + inCnt + " 根落在区间内、" + aboveCnt + " 根在 ZG 之上、" + belowCnt + " 根在 ZD 之下";
    if (inCnt >= TAILN) {
      if (everLeftFlag === null && penAfterN === 0) {
        return { kind: "待定", ever_left: false, note: "未形成新中枢；" + tailTxt2 + "：中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + " 之后还没有形成新笔，走势尚未展开——既没离开过，也谈不上回来，先按待定（不是延续）" };
      }
      if (everLeftFlag === false) {
        return { kind: "待定", ever_left: false, note: "未形成新中枢；" + tailTxt2 + "：收盘落在原中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + " 之内，但中枢之后 " + penAfterN + " 笔最低只到 " + (leftLow == null ? "未知" : f4(leftLow)) + "、始终没有跌破 中枢下沿 " + f4(z.ZD) + "——第 20 课三卖要求先有次级别离开中枢（向下），未离开就谈不上三类卖点，也谈不上作废，先按待定" };
      }
      return { kind: "延续", ever_left: true, note: "未形成新中枢；" + tailTxt2 + "：收盘已连续落回原中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + " 之内，而此前确有笔跌破 中枢下沿 " + f4(z.ZD) + "（最低 " + (leftLow == null ? "未知" : f4(leftLow)) + "）。按第 21 课 L1591-1592「中枢延续时中枢之下不可能有卖点」，此处三类卖点无从成立；这是中枢延续，不是中枢扩张" };
    }
    if (aboveCnt >= TAILN) return { kind: "失效", note: "未形成新中枢；" + tailTxt2 + "：收盘连续站回 中枢上沿 " + f4(z.ZG) + " 之上，三卖失效、走势已反转（按收盘确认，不是单根极值）" };
    /* v1.60.48 三卖镜像：收盘连续 3 根全在 ZD 之下、且无新中枢 → 三卖成立 */
    if (belowCnt >= TAILN) {
      if (penAfterN === 0) {
        return { kind: "待定", ever_left: false, note: "未形成新中枢；" + tailTxt2 + "：收盘已在 中枢下沿 " + f4(z.ZD) + " 之下，但中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + " 之后还没有形成新笔——向下离开尚未构成一笔，先按待定" };
      }
      if (everLeftFlag === false) {
        return { kind: "待定", ever_left: false, note: "未形成新中枢；" + tailTxt2 + "：收盘在 中枢下沿 " + f4(z.ZD) + " 之下，但中枢之后 " + penAfterN + " 笔最低只到 " + (leftLow == null ? "未知" : f4(leftLow)) + "、无一跌破 ZD——离开尚未成笔，先按待定" };
      }
      const dnLevelTxt = "此前确有笔跌破 ZD（最低 " + (leftLow == null ? "未知" : f4(leftLow)) + "）";
      if (retraceSt === null) {
        return { kind: "离开", ever_left: true, phase: "离开·反抽未出现", note: "未形成新中枢；" + tailTxt2 + "：收盘连续 " + TAILN + " 根全在 中枢下沿 " + f4(z.ZD) + " 之下、" + dnLevelTxt + "——已向下离开中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + "，但反抽段尚未出现。第 20 课的三卖要求「反抽不重新回到中枢里」，没有反抽就还没有卖点，先按离开（离开已成立、卖点未成立）" };
      }
      if (retraceSt === 0) {
        return { kind: "反抽中", ever_left: true, phase: "反抽段未结束", note: "未形成新中枢；" + tailTxt2 + "：收盘连续 " + TAILN + " 根全在 中枢下沿 " + f4(z.ZD) + " 之下、" + dnLevelTxt + "；反抽段仍在进行、尚未结束，不能断言「不重回」，先按反抽中" };
      }
      return { kind: "成立", ever_left: true, phase: "离开未回", note: "未形成新中枢；" + tailTxt2 + "：收盘连续 " + TAILN + " 根全在 中枢下沿 " + f4(z.ZD) + " 之下、始终没有重回中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + "，" + dnLevelTxt + "，反抽段已结束。按第 20 课 L3056「次级别反抽一旦不重新回到中枢里，就意味着第三类卖点出现了」——三卖成立、卖点有效；新中枢尚未形成，暂不能判扩张还是新生" };
    }
    return { kind: "待定", note: "未形成新中枢；" + tailTxt2 + "：不足连续 " + TAILN + " 根，未达收盘确认门槛，先按待定（单根插针既不算回到中枢内，也不算站回 ZG）" };
  }
  if (lastClose <= z.ZD) {
    if (retraceSt === null) return { kind: "离开", phase: "离开·反抽未出现", note: "现价 " + f4(lastClose) + " 在 中枢下沿 " + f4(z.ZD) + " 之下——已向下离开中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + "，但反抽段尚未出现，卖点还谈不上成立（未传收盘序列，只按单点现价判，结论偏粗）" };
    return { kind: "成立", phase: "离开未回", note: "现价 " + f4(lastClose) + " 在 中枢下沿 " + f4(z.ZD) + " 之下、未重回中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + "：按第 20 课 L3056 三卖镜像，反抽已出现且未重回，三卖成立；新中枢尚未形成，暂不判扩张还是新生（未传收盘序列，只按单点现价判，结论偏粗）" };
  }
  if (lastClose >= z.ZG) return { kind: "失效", note: "现价 " + f4(lastClose) + " 已站回 中枢上沿 " + f4(z.ZG) + " 之上，三卖失效、走势已反转（未传收盘序列，只按单点现价判，结论偏粗）" };
  return { kind: "延续", note: "现价 " + f4(lastClose) + " 落在原中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + " 之内且未形成新中枢：按第 21 课 L1591-1592，中枢延续时中枢之下不可能有卖点，此处三类卖点无从成立；这是中枢延续，不是中枢扩张（未传收盘序列，只按单点现价判，结论偏粗）" };
}

/* v1.60.196：当前 analyze 是否走原文特征序列。新判据（中枢序列方向、完成走势段、
   二买/二卖反向走势段）依赖原文段划分；union 仅作旧基线对照，保留 v195 行为。 */
let ACTIVE_SEG_ORIGINAL = false;

/* v1.60.36 「最低走势类型」校验：给定次级级别分析，数某时间窗口内完成了几笔、包含几个中枢。
   原文第 17 课原理二：任何级别任何完成的走势类型，必然包含一个以上的中枢。
   故「含 ≥1 个次级别中枢」才是走势类型的可计算门槛；只有笔、没有中枢，就还只是走势的一部分。
   lower 为 null 时返回 null，调用方必须自己写「未校验」，不得默认通过。 */
function minTrendOf(lower, fromDate, toDate, preferSeg) {
  if (!lower || !lower.pens || !lower.pens.length) return null;
  /* v1.60.194：窗口边界保留分钟。旧版把边界一律截成 10 位日期，
     30 分钟级别套 5 分钟数据时，同一天 10:00/10:30/15:00 全被抹平——
     窗口末尾可能多吞一根次日之前的笔，窗口起点也可能把当根之前的笔算进来。
     日线边界没有时分，仍按日期比较；有分时的边界按完整时间比较。 */
  const d0raw = String(fromDate == null ? "" : fromDate).replace("T", " ").trim();
  const d1raw = String(toDate == null ? "" : toDate).replace("T", " ").trim();
  const d0 = d0raw.slice(0, 10), d1 = d1raw.slice(0, 10);
  if (!d0 || !d1) return null;
  const hasTime = function (x) { return /^\d{4}-\d{2}-\d{2}\s+\d{1,2}:\d{2}/.test(String(x)); };
  const dayOf = function (x) { return String(x).replace("T", " ").slice(0, 10); };
  const atOrAfter = function (s, bound) {
    const ss = String(s).replace("T", " ");
    if (hasTime(bound)) return ss >= String(bound);
    return dayOf(ss) >= dayOf(bound);
  };
  const atOrBefore = function (e, bound) {
    const ee = String(e).replace("T", " ");
    if (hasTime(bound)) return ee <= String(bound);
    return dayOf(ee) <= dayOf(bound);
  };
  const lps = lower.pens;
  let n = 0, first = null, last = null, firstS = null, lastE = null;
  for (const p of lps) {
    const s = String(p.start_date).replace("T", " "), e = String(p.end_date).replace("T", " ");
    if (atOrAfter(s, d0raw) && atOrBefore(e, d1raw)) {
      n++;
      if (!first || s < firstS) { first = p; firstS = s; }
      if (!last || e > lastE) { last = p; lastE = e; }
    }
  }
  /* v1.60.190：三买/三卖要的是「次级别走势类型」的中枢，不是更低一层的笔中枢。
     旧版数 lower.pivots（笔中枢），30 分钟一个离开段能数出 7 座，级别其实低一层；
     改用 lower.pivots_seg（由次级别线段构成）优先，没有段中枢时如实回退笔中枢并在证据里标 kind。 */
  const segs = (lower.pivots_seg || []);
  const useSeg = !!preferSeg && segs.length > 0;
  const pvs = useSeg ? segs : (lower.pivots || []);
  let np = 0, npPen = 0, qual = [];
  for (const q of pvs) {
    const a = lps[q.pen_start], b = lps[q.pen_end];
    if (!a || !b) continue;
    /* v1.60.238：中枢「跨窗」也算落在这段走势里。
       旧版要求中枢首尾都落在窗口内，于是窗口端点切在一个中枢中间时，那座中枢直接消失。
       真实数据（北汽蓝谷 30 分钟，回试段 2022-04-27→2023-01-11）窗内明明有 12 段、
       2 座段中枢跨着这段，却被数成「82 笔、0 个中枢 → 尚未构成走势类型」，
       三卖永远停在 pending。原文第 18 课要的是「这一段是不是次级别走势类型」，
       走势类型的中枢不必整座塞进段内。 */
    if (atOrBefore(a.start_date, d1raw) && atOrAfter(b.end_date, d0raw)) { np++; qual.push(q); }
  }
  if (useSeg) {
    for (const q of (lower.pivots || [])) {
      const a = lps[q.pen_start], b = lps[q.pen_end];
      if (!a || !b) continue;
      if (atOrBefore(a.start_date, d1raw) && atOrAfter(b.end_date, d0raw)) npPen++;
    }
  }
  /* v1.60.189：走势类型不能只数中枢，还要看这段到底往哪走。
     「向上离开/向下离开」是第 18 课 L1548-1549 的原话，旧版只验「≥1 个中枢」，
     盘整里横着走也照样算成「离开」；这里补净位移方向与最后一笔方向，供三买/三卖验方向。 */
  let dir = "flat", net = null, lastDir = null;
  if (first && last) {
    const a = (first.start_price === undefined ? first.start_val : first.start_price);
    const b = (last.end_price === undefined ? last.end_val : last.end_price);
    if (isFinite(a) && isFinite(b)) { net = round4(b - a); dir = (b > a ? "up" : (b < a ? "down" : "flat")); }
    lastDir = last.dir || null;
  }
  /* v1.60.194：补原文的「走势类型」三态。第 17 课原理二只给了「至少一个中枢」的门槛，
     第 18 课的离开/回试又要求分清趋势与盘整。判法：0 枢=未成走势；1 枢=盘整；
     ≥2 枢且依次上移（后枢 ZG、ZD 均高于前枢且两枢不重叠）=上涨趋势，下移镜像；
     其余（中枢重叠、方向不一致）=盘整/中枢扩张。方向仍保留净位移，另记中枢序列方向，
     两者不一致时页面如实并列，不用序列方向覆盖净位移（避免改变已确认的历史结论）。 */
  let seqDir = null, movesUp = 0, movesDown = 0, movesFlat = 0;
  if (qual.length >= 2) {
    for (let i = 1; i < qual.length; i++) {
      const a = qual[i - 1], b = qual[i];
      const azg = (a.ZG === undefined ? a.zg : a.ZG), azd = (a.ZD === undefined ? a.zd : a.ZD);
      const bzg = (b.ZG === undefined ? b.zg : b.ZG), bzd = (b.ZD === undefined ? b.zd : b.ZD);
      if (!isFinite(azg) || !isFinite(azd) || !isFinite(bzg) || !isFinite(bzd)) { movesFlat++; continue; }
      if (bzg > azg && bzd > azd && bzd > azg) movesUp++;
      else if (bzg < azg && bzd < azd && bzg < azd) movesDown++;
      else movesFlat++;
    }
    const steps = qual.length - 1;
    if (movesUp === steps) seqDir = "up";
    else if (movesDown === steps) seqDir = "down";
  }
  const trendType = (np === 0) ? "未成走势"
    : (np === 1 ? "盘整" : (seqDir === "up" ? "上涨趋势" : (seqDir === "down" ? "下跌趋势" : "盘整（中枢重叠）")));
  /* v1.60.196（原文第 17 课走势类型门槛）：≥2 个同向不重叠中枢时，方向以中枢序列为准；
     只有 1 个中枢（盘整）或序列重叠时，盘整本身没有方向，离开/回试方向仍按首尾净位移。
     这样既不再让净位移覆盖趋势结构，也不把“盘整回试”误判成方向错误。 */
  const netDir = dir;
  const seqDirTrend = (ACTIVE_SEG_ORIGINAL && np >= 2 && seqDir) ? seqDir : null;
  const dirBasis = seqDirTrend ? "pivot_sequence" : "net";
  const dirOut = seqDirTrend || netDir;
  /* v1.60.196：把窗口内中枢序列完整分解成走势类型段，供二买/二卖与页面逐段核；
     不再只给一个中枢数量。 */
  const decomp = lowerTrendSegments(lower, fromDate, toDate, preferSeg);
  return { pens: n, pivots: np, pivot_kind: (useSeg ? "seg" : "pen"), pivots_pen: (useSeg ? npPen : np),
    first: first ? dtShow(first.start_date) : null,
    last: last ? dtShow(last.end_date) : null,
    from_exact: firstS, to_exact: lastE,
    dir: dirOut, dir_basis: dirBasis, net: net, net_dir: netDir, last_dir: lastDir,
    trend_type: trendType, pivot_seq_dir: seqDir,
    trend_segments: decomp.segments, trend_segments_n: decomp.total_n,
    trend_segments_completed_n: decomp.completed_n,
    pivot_moves_up: movesUp, pivot_moves_down: movesDown, pivot_moves_flat: movesFlat };
}
/* v1.60.196：把次级别中枢序列递归分解为「走势类型」。
   原文第 17 课原理二：完成的走势类型至少含一个中枢；趋势 = 至少两个同向且不重叠的中枢，
   盘整 = 中枢重叠或只有一个中枢。这里先把重叠中枢合并成更大级别中枢，再按相邻中枢
   的上移/下移/重叠切成走势段；二买/二卖、反向走势、三买/三卖的“次级别走势类型”
   都统一用这份分解，不再各自数中枢。 */
function _pivotZG(p) { return (p.ZG === undefined ? p.zg : p.ZG); }
function _pivotZD(p) { return (p.ZD === undefined ? p.zd : p.ZD); }
function mergePivotsForTrend(pivots) {
  const out = [];
  for (const p of (pivots || [])) {
    if (out.length) {
      const q = out[out.length - 1];
      const qzg = _pivotZG(q), qzd = _pivotZD(q), pzg = _pivotZG(p), pzd = _pivotZD(p);
      if (isFinite(qzg) && isFinite(qzd) && isFinite(pzg) && isFinite(pzd) &&
          Math.max(qzd, pzd) <= Math.min(qzg, pzg)) {
        out[out.length - 1] = Object.assign({}, q, {
          pen_start: q.pen_start, pen_end: p.pen_end,
          ZG: Math.min(qzg, pzg), ZD: Math.max(qzd, pzd),
          GG: Math.max(q.GG === undefined ? qzg : q.GG, p.GG === undefined ? pzg : p.GG),
          DD: Math.min(q.DD === undefined ? qzd : q.DD, p.DD === undefined ? pzd : p.DD),
          count: (q.count || 1) + (p.count || 1), trend_merged: true
        });
        continue;
      }
    }
    out.push(Object.assign({}, p));
  }
  return out;
}
function splitPivotTrends(merged) {
  const seq = merged || [];
  const segs = [];
  if (!seq.length) return segs;
  let cur = [seq[0]], d = (seq.length === 1 ? "flat" : null);
  for (let i = 1; i < seq.length; i++) {
    const a = seq[i - 1], b = seq[i];
    const azg = _pivotZG(a), azd = _pivotZD(a), bzg = _pivotZG(b), bzd = _pivotZD(b);
    const nd = (bzd > azg) ? "up" : (bzg < azd ? "down" : "flat");
    if (d === null) { d = nd; cur.push(b); }
    else if (nd === d) cur.push(b);
    else { segs.push({ dir: d, pivots: cur }); cur = [b]; d = nd; }
  }
  segs.push({ dir: d, pivots: cur });
  return segs;
}
function lowerTrendSegments(lower, fromDate, toDate, preferSeg) {
  const empty = { segments: [], completed: [], completed_n: 0, total_n: 0,
    pivot_kind: (preferSeg ? "seg" : "pen"), range: null,
    rule: "第 17 课原理二：走势类型至少含 1 个中枢；≥2 个同向不重叠中枢才是趋势，否则盘整" };
  if (!lower || !lower.pens || !lower.pens.length) return empty;
  const lps = lower.pens;
  const from = fromDate ? dtKey(fromDate) : null, to = toDate ? dtKey(toDate) : null;
  const segsP = (preferSeg && (lower.pivots_seg || []).length) ? lower.pivots_seg : (lower.pivots || []);
  const inWin = (segsP || []).filter(function (q) {
    const a = lps[q.pen_start], b = lps[q.pen_end];
    if (!a || !b) return false;
    /* 做“次级别走势类型”时，中枢必须整座落在窗口内；边界带时分按完整时间比。 */
    if (from && cmpDateTime(dtKey(a.start_date), from) < 0) return false;
    if (to && cmpDateTime(dtKey(b.end_date), to) > 0) return false;
    return true;
  });
  const merged = mergePivotsForTrend(inWin);
  const rawSegs = splitPivotTrends(merged);
  const out = rawSegs.map(function (s, k) {
    const q0 = s.pivots[0], q1 = s.pivots[s.pivots.length - 1];
    const a = lps[q0.pen_start], b = lps[q1.pen_end];
    let low = Infinity, high = -Infinity;
    for (let x = Math.min(q0.pen_start, q1.pen_start); x <= Math.max(q0.pen_end, q1.pen_end); x++) {
      if (lps[x]) { low = Math.min(low, lps[x].low); high = Math.max(high, lps[x].high); }
    }
    const nP = q1.pen_end - q0.pen_start + 1;
    const np = s.pivots.length;
    const trendType = (np === 0 ? "未成走势" : (np === 1 ? "盘整" :
      (s.dir === "up" ? "上涨趋势" : (s.dir === "down" ? "下跌趋势" : "盘整（中枢重叠）"))));
    return {
      seq: k + 1, dir: (s.dir === "flat" ? "flat" : s.dir), trend_type: trendType,
      pivots: np, pens: Math.max(0, nP),
      pivot_kind: (lower.pivots_seg && lower.pivots_seg === segsP) ? "seg" : "pen",
      start_date: a ? dtKey(a.start_date) : null, end_date: b ? dtKey(b.end_date) : null,
      start_pen: q0.pen_start, end_pen: q1.pen_end,
      low: (isFinite(low) ? round4(low) : null), high: (isFinite(high) ? round4(high) : null),
      completed: !!(b && q1.pen_end < lps.length - 1),
      pivots_zg_zd: s.pivots.map(function (q) { return { ZG: round4(_pivotZG(q)), ZD: round4(_pivotZD(q)) }; })
    };
  });
  return Object.assign({}, empty, {
    segments: out, completed: out.filter(function (x) { return x.completed; }),
    completed_n: out.filter(function (x) { return x.completed; }).length, total_n: out.length,
    range: (out.length ? [out[0].start_date, out[out.length - 1].end_date] : null),
    pivot_kind: (lower.pivots_seg && lower.pivots_seg === segsP) ? "seg" : "pen"
  });
}
/* v1.60.52：第二段（一买后的回调 / 一卖后的反弹）是否已成次级别走势类型。
   第 17 课原理二：任何完成的走势类型必然包含一个以上的中枢。
   阿娇回复 L144-146：「满足最低走势类型的要求」才谈得上级别，否则只是笔级别的回抽。
   三态分开写，不给默认通过：null=没有次级别数据，明写「未校验」。 */
function seg2TrendTag(mt) {
  if (!mt) return { tag: "未校验", ok: null, note: "无次级别数据，第二段是否构成次级别走势未校验" };
  const kind = (mt.pivot_kind === "seg") ? "段中枢" : "笔中枢";
  /* v1.60.196：不是“有中枢就算走势类型”，要看中枢序列能不能切出一段完成的走势。
     只有形成中、尚未走完的段，落“走势未完成”，不冒充通过。 */
  const comp = (!ACTIVE_SEG_ORIGINAL)
    ? ((mt.pivots >= 1) ? 1 : 0)
    : ((mt.trend_segments_completed_n === undefined)
      ? ((mt.pivots >= 1) ? 1 : 0) : mt.trend_segments_completed_n);
  if (comp >= 1) {
    return { tag: "已成走势", ok: true, note: "第二段在次级别已走完 " + comp + " 段走势类型（" + mt.pens + " 笔，" + mt.pivots + " 个" + kind + "），当前为「" + (mt.trend_type || "盘整") + "」，符合第 17 课原理二的走势类型要求" };
  }
  if (mt.pivots >= 1) {
    return { tag: "走势未完成", ok: false, note: "第二段在次级别有 " + mt.pivots + " 个" + kind + "，但中枢序列尚未切出一段完成的走势类型，只能算形成中" };
  }
  return { tag: "未成走势", ok: false, note: "第二段在次级别只有 " + mt.pens + " 笔、0 个" + kind + "，按第 17 课原理二与阿娇回复 L144-146 尚不构成次级别走势类型，只能算观察" };
}

/* v1.60.185 原文第一类买卖点的次级别确认（第 21 课 L1601-1604：一买=次级别底背驰+底分型；一卖镜像）
   旧版 bsp_state 只拿本级别「后续是否出现反向笔」当分型确认，次级别那半句一直没落地：
   lower_confirm 用的是全局最后一条次级别背驰，与这个候选的日期无关，等于拿别的波给这个点背书。
   这里按候选自身日期之后的次级别数据算：
     1) 次级别出现同向背驰（买=down，卖=up），且 weakened && same_side；
     2) 该背驰之后次级别走出反向笔（买=up，卖=down）= 分型确认；
     3) 反向笔不再破该背驰低点（买）/高点（卖）。
   数据没覆盖到候选日期 → unverified，不写成否决；有覆盖但无同向背驰 → no_divergence。
*/
function lowerBspConfirm(lower, direction, fromDate) {
  const out = { status: "no_lower", note: "未接次级别数据，原文要求的次级别底/顶背驰无法验证", evidence: { has_lower: false } };
  if (!lower || !lower.pens || !lower.pens.length) return out;
  const rng = (lower.meta && lower.meta.range) || null;
  const from = dtKey(fromDate || "");
  out.evidence.has_lower = true;
  out.evidence.level = (lower.meta && lower.meta.level) || null;
  out.evidence.lower_range = rng ? [rng[0], rng[1]] : null;
  if (!from) { out.status = "unverified"; out.note = "候选没有日期，无法对齐次级别窗口"; return out; }
  if (rng && cmpDateTime(from, rng[0]) < 0) {
    out.status = "uncovered_before";
    out.note = "候选日 " + from + " 早于次级别数据起点 " + rng[0] + "，这一段没有次级别可判";
    return out;
  }
  const expect = (direction === "多") ? "down" : "up";
  const lps = lower.pens;
  const divs = (lower.divergence_candidates || []).filter(function (x) {
    if (x.dir !== expect || !x.weakened || !x.same_side) return false;
    const cp = lps[x.c_pen];
    if (!cp) return false;
    const d = dtKey(cp.end_date);
    return cmpDateTime(d, from) >= 0 && (!rng || cmpDateTime(d, rng[1]) <= 0);
  });
  out.evidence.expect_dir = expect;
  out.evidence.n_same_side_div = divs.length;
  if (!divs.length) {
    out.status = "no_divergence";
    out.note = "次级别覆盖了 " + from + " 之后，但没有出现同向（" + expect + "）背驰；原文要求的次级别背驰未成立";
    return out;
  }
  /* 取候选日之后最早的一条同向背驰：原文要的是这个点之后的次级别确认，不是更远的一波 */
  let pick = null;
  for (const x of divs) {
    const cp = lps[x.c_pen];
    const d = String(cp.end_date).slice(0, 10);
    if (!pick || d < pick.d) pick = { x: x, d: d, cp: cp };
  }
  const x = pick.x, cp = pick.cp;
  const cDate = dtHasTime(from) ? pick.d : pick.d.slice(0, 10);
  const cPrice = (direction === "多") ? cp.low : cp.high;
  out.evidence.div_date = cDate;
  out.evidence.div_price = round4(cPrice);
  out.evidence.div_scope = x.scope || null;
  out.evidence.area_ratio = (x.area_b ? round3((x.area_c_cmp === null || x.area_c_cmp === undefined ? x.area_c : x.area_c_cmp) / x.area_b) : null);
  const after = lps.slice(x.c_pen + 1);
  out.evidence.after_pens = after.length;
  if (!after.length) {
    out.status = "pending_no_reversal";
    out.note = "次级别同向背驰已在 " + cDate + " 成立，但之后还没有反向笔，底/顶分型未确认";
    return out;
  }
  if (direction === "多") {
    const broken = after.find(function (p) { return p.low < cPrice; });
    if (broken) {
      out.status = "invalidated";
      out.note = "次级别后续最低 " + f4(broken.low) + " 已跌破背驰低点 " + f4(cPrice) + "，一买所要求的底分型被破坏";
      return out;
    }
    const up = after.find(function (p) { return p.dir === "up"; });
    if (!up) { out.status = "pending_no_reversal"; out.note = "次级别尚无向上笔，底分型未确认"; return out; }
    out.status = "confirmed";
    out.note = "次级别 " + cDate + " 底背驰成立，随后向上笔至 " + String(up.end_date).slice(0, 10) + "，低点 " + f4(cPrice) + " 未被跌破（原文次级别底背驰+底分型确认）";
    out.evidence.reversal_date = String(up.end_date).slice(0, 10);
    return out;
  }
  const brokenS = after.find(function (p) { return p.high > cPrice; });
  if (brokenS) {
    out.status = "invalidated";
    out.note = "次级别后续最高 " + f4(brokenS.high) + " 已冲过背驰高点 " + f4(cPrice) + "，一卖所要求的顶分型被破坏";
    return out;
  }
  const dn = after.find(function (p) { return p.dir === "down"; });
  if (!dn) { out.status = "pending_no_reversal"; out.note = "次级别尚无向下笔，顶分型未确认"; return out; }
  out.status = "confirmed";
  out.note = "次级别 " + cDate + " 顶背驰成立，随后向下笔至 " + String(dn.end_date).slice(0, 10) + "，高点 " + f4(cPrice) + " 未被冲过（原文次级别顶背驰+顶分型确认）";
  out.evidence.reversal_date = String(dn.end_date).slice(0, 10);
  return out;
}


/* v1.60.186 原文第 18 课 L1548-1549：三买=次级别走势类型向上离开中枢，再以次级别走势类型回试且低点不破 ZG；三卖镜像。
   旧版只判本级别段的位置（离开段高过 ZG、回试段低点不破 ZG），note 里自己写着「次级别确认仍未做」。
   这里按段窗口逐段验次级别：离开段内至少 1 个次级别中枢（=走势类型），回试段同样；回试低点之后次级别出现反向笔且不破该低点。
*/
function thirdLevelConfirm(lower, direction, leaveWin, retWin, retPrice) {
  const out = { status: "unverified_no_lower", note: "未接次级别数据，三买/三卖要求的次级别离开与回试无法验证", evidence: { has_lower: false } };
  if (!lower || !lower.pens || !lower.pens.length) return out;
  out.evidence.has_lower = true;
  out.evidence.level = (lower.meta && lower.meta.level) || null;
  if (!leaveWin || !retWin || !leaveWin[0] || !retWin[0]) {
    out.status = "unverified_no_window"; out.note = "离开段/回试段日期缺失，无法对齐次级别窗口"; return out;
  }
  /* v1.60.188 真实数据暴露：候选日早于次级别数据起点时，旧版落到 no_leave_coverage，
     读起来像「离开段没覆盖」，实际是「整段次级别数据都没有」。先按区间判覆盖，再判走势类型。 */
  const rng = (lower.meta && lower.meta.range) || null;
  out.evidence.lower_range = rng ? [rng[0], rng[1]] : null;
  const exactWin = dtHasTime(leaveWin[0]) || dtHasTime(retWin[1]);
  const dw = function (x) { return exactWin ? dtKey(x) : dtKey(x).slice(0, 10); };
  if (rng && cmpDateTime(leaveWin[0], rng[0]) < 0) {
    out.status = "uncovered_before";
    out.note = "离开段起点 " + dw(leaveWin[0]) + " 早于次级别数据起点 " + dw(rng[0]) + "，这一段没有次级别可判";
    return out;
  }
  if (rng && cmpDateTime(retWin[1], rng[1]) > 0) {
    out.status = "uncovered_after";
    out.note = "回试段终点 " + dw(retWin[1]) + " 晚于次级别数据终点 " + dw(rng[1]) + "，回试这一段没有次级别可判";
    return out;
  }
  const lt = minTrendOf(lower, leaveWin[0], leaveWin[1], true);
  const rt = minTrendOf(lower, retWin[0], retWin[1], true);
  out.evidence.leave = lt ? { pens: lt.pens, pivots: lt.pivots, pivot_kind: lt.pivot_kind, pivots_pen: lt.pivots_pen, from: lt.first, to: lt.last, from_exact: lt.from_exact, to_exact: lt.to_exact, dir: lt.dir, dir_basis: lt.dir_basis, net: lt.net, net_dir: lt.net_dir, last_dir: lt.last_dir, trend_type: lt.trend_type, pivot_seq_dir: lt.pivot_seq_dir, trend_segments_n: lt.trend_segments_n, trend_segments_completed_n: lt.trend_segments_completed_n, trend_segments: lt.trend_segments, pivot_moves_up: lt.pivot_moves_up, pivot_moves_down: lt.pivot_moves_down, pivot_moves_flat: lt.pivot_moves_flat } : null;
  out.evidence.retrace = rt ? { pens: rt.pens, pivots: rt.pivots, pivot_kind: rt.pivot_kind, pivots_pen: rt.pivots_pen, from: rt.first, to: rt.last, from_exact: rt.from_exact, to_exact: rt.to_exact, dir: rt.dir, dir_basis: rt.dir_basis, net: rt.net, net_dir: rt.net_dir, last_dir: rt.last_dir, trend_type: rt.trend_type, pivot_seq_dir: rt.pivot_seq_dir, trend_segments_n: rt.trend_segments_n, trend_segments_completed_n: rt.trend_segments_completed_n, trend_segments: rt.trend_segments, pivot_moves_up: rt.pivot_moves_up, pivot_moves_down: rt.pivot_moves_down, pivot_moves_flat: rt.pivot_moves_flat } : null;
  if (!lt || lt.pens === 0) {
    out.status = "no_leave_coverage";
    out.note = "次级别在离开段 " + leaveWin[0] + "→" + leaveWin[1] + " 内没有数据，无法判「次级别走势类型离开」";
    return out;
  }
  if (lt.pivots < 1) {
    out.status = "no_trend_leave";
    out.note = "离开段在次级别只有 " + lt.pens + " 笔、0 个" + (lt.pivot_kind === "seg" ? "段中枢" : "笔中枢") + "，未构成走势类型；三买/三卖要求的「次级别走势类型离开」不成立";
    return out;
  }
  /* v1.60.189：原文是「向上离开」/「向下离开」，不是「有中枢就算离开」。
     净位移方向与最后一笔方向必须同向，横着走或反向走都不算。 */
  const wantLeave = (direction === "多") ? "up" : "down";
  if (lt.dir !== wantLeave) {
    out.status = "wrong_leave_direction";
    out.note = "离开段次级别净位移 " + (lt.net === null ? "无法计算" : f4(lt.net)) + "（" + (lt.dir === "up" ? "向上" : (lt.dir === "down" ? "向下" : "横盘")) + "），不是三买/三卖要求的" + (wantLeave === "up" ? "向上" : "向下") + "离开";
    return out;
  }
  if (!rt || rt.pens === 0) {
    out.status = "pending_no_retrace";
    out.note = "次级别在回试段 " + retWin[0] + "→" + retWin[1] + " 内没有数据，回试未验证";
    return out;
  }
  if (rt.pivots < 1) {
    out.status = "pending_retrace_not_trend";
    out.note = "回试段在次级别只有 " + rt.pens + " 笔、0 个中枢，尚未构成走势类型，不能确认回试结束";
    return out;
  }
  /* 回试必须是反向走势：三买回试向下、三卖反抽向上；同向继续走不叫回试。 */
  const wantRet = (direction === "多") ? "down" : "up";
  if (rt.dir !== wantRet) {
    out.status = "wrong_retrace_direction";
    out.note = "回试段次级别净位移 " + (rt.net === null ? "无法计算" : f4(rt.net)) + "（" + (rt.dir === "up" ? "向上" : (rt.dir === "down" ? "向下" : "横盘")) + "），不是" + (wantRet === "down" ? "向下回试" : "向上反抽") + "，不能确认回试结束";
    return out;
  }
  const after = lower.pens.filter(function (p) {
    const e = String(p.end_date).replace("T", " ");
    const b = String(retWin[1]).replace("T", " ");
    return /^\d{4}-\d{2}-\d{2}\s+\d{1,2}:\d{2}/.test(b) ? e >= b : e.slice(0, 10) >= b.slice(0, 10);
  });
  out.evidence.after_pens = after.length;
  if (direction === "多") {
    const broken = after.find(function (p) { return p.low < retPrice; });
    if (broken) {
      out.status = "invalidated";
      out.note = "回试低点 " + f4(retPrice) + " 之后次级别最低 " + f4(broken.low) + " 已跌破，三买要求的「回试不破 ZG」被破坏";
      return out;
    }
    const up = after.find(function (p) { return p.dir === "up"; });
    if (!up) { out.status = "pending_no_reversal"; out.note = "次级别回试后尚无向上笔，底分型未确认"; return out; }
    out.status = "confirmed";
    out.note = "离开段次级别 " + lt.pivots + " 个中枢（" + (lt.pivot_kind === "seg" ? "段中枢" : "笔中枢") + "，" + (lt.trend_type || "盘整") + "），回试段次级别 " + rt.pivots + " 个中枢（" + (rt.trend_type || "盘整") + "），低点 " + f4(retPrice) + " 未被次级别跌破，且已出现向上笔（" + String(up.end_date).slice(0, 10) + "）";
    out.evidence.reversal_date = String(up.end_date).slice(0, 10);
    return out;
  }
  const brokeS = after.find(function (p) { return p.high > retPrice; });
  if (brokeS) {
    out.status = "invalidated";
    out.note = "反抽高点 " + f4(retPrice) + " 之后次级别最高 " + f4(brokeS.high) + " 已升破，三卖要求的「反抽不破 ZD」被破坏";
    return out;
  }
  const dn = after.find(function (p) { return p.dir === "down"; });
  if (!dn) { out.status = "pending_no_reversal"; out.note = "次级别反抽后尚无向下笔，顶分型未确认"; return out; }
  out.status = "confirmed";
  out.note = "离开段次级别 " + lt.pivots + " 个中枢（" + (lt.pivot_kind === "seg" ? "段中枢" : "笔中枢") + "，" + (lt.trend_type || "盘整") + "），反抽段次级别 " + rt.pivots + " 个中枢（" + (rt.trend_type || "盘整") + "），高点 " + f4(retPrice) + " 未被次级别升破，且已出现向下笔（" + String(dn.end_date).slice(0, 10) + "）";
  out.evidence.reversal_date = String(dn.end_date).slice(0, 10);
  return out;
}

/* v1.60.187 第二类买卖点的次级别分型确认（第 21 课 L1606-1608：第二类买点=一买后第二段次级别走势的低点）
   二买/二卖此前已按次级别中枢数验「第一/二/三段是否成走势」，但没有验这个低点之后次级别有没有底分型——
   note 一直写「待确认」。这里补：候选低点之后，次级别先出反向笔且不破该低点 → confirmed；
   跌破→invalidated；没反向笔→pending；没接/没覆盖→unverified。
*/
function lowerReversalConfirm(lower, direction, fromDate, price) {
  const out = { status: "unverified_no_lower", note: "未接次级别数据，二买/二卖要求的次级别底/顶分型无法验证", evidence: { has_lower: false } };
  if (!lower || !lower.pens || !lower.pens.length) return out;
  out.evidence.has_lower = true;
  out.evidence.level = (lower.meta && lower.meta.level) || null;
  const rng = (lower.meta && lower.meta.range) || null;
  const from = dtKey(fromDate || "");
  if (!from) { out.status = "unverified_no_date"; out.note = "候选没有日期，无法对齐次级别"; return out; }
  if (rng && cmpDateTime(from, rng[0]) < 0) {
    out.status = "uncovered_before";
    out.note = "候选日 " + from + " 早于次级别数据起点 " + rng[0] + "，这一段没有次级别可判";
    return out;
  }
  const after = lower.pens.filter(function (p) { return cmpDateTime(p.end_date, from) >= 0; });
  out.evidence.after_pens = after.length;
  if (!after.length) { out.status = "pending_no_pen"; out.note = "候选低点之后次级别还没有新笔，分型未确认"; return out; }
  /* v1.60.196：二买/二卖要求的是“次级别走势类型”，不是一笔反向。
     先按中枢序列把候选日之后的次级别分解成走势段，只有出现反向走势段（至少 1 个中枢）
     才算确认；只有反向笔时落 pending_lower_trend，不提前 confirmed。 */
  const revDir = (direction === "多") ? "up" : "down";
  const td = lowerTrendSegments(lower, from, (lower.meta && lower.meta.range) ? lower.meta.range[1] : null, true);
  const revSegs = (td.segments || []).filter(function (s) { return s.dir === revDir; });
  const revDone = revSegs.filter(function (s) { return s.completed; });
  out.evidence.trend_segments = td.segments;
  out.evidence.trend_segments_n = td.total_n;
  out.evidence.reverse_trend_segments = revSegs.length;
  out.evidence.reverse_trend_completed = revDone.length;
  if (direction === "多") {
    const broken = after.find(function (p) { return p.low < price; });
    if (broken) {
      out.status = "invalidated";
      out.note = "次级别后续最低 " + f4(broken.low) + " 已跌破二买低点 " + f4(price) + "，底分型被破坏";
      return out;
    }
    if (!revDone.length) {
      const upPen = after.find(function (p) { return p.dir === "up"; });
      out.status = upPen ? "pending_lower_trend" : "pending_no_reversal";
      out.note = upPen
        ? "次级别已出向上笔，但尚未走完一个含中枢的反向走势类型（" + td.total_n + " 段中反向完成 0 段），二买要求的次级别走势类型未完成"
        : "次级别尚无向上笔，底分型未确认";
      out.evidence.reversal_date = upPen ? dtKey(upPen.end_date) : null;
      return out;
    }
    const seg = revDone[revDone.length - 1];
    out.status = "confirmed";
    out.note = "次级别已走完反向走势类型（" + seg.trend_type + "，" + seg.pivots + " 个" + (seg.pivot_kind === "seg" ? "段中枢" : "笔中枢") + "，至 " + seg.end_date + "），二买低点 " + f4(price) + " 未被跌破（次级别走势类型+分型确认）";
    out.evidence.reversal_date = seg.end_date;
    out.evidence.reverse_trend = seg;
    return out;
  }
  const brokeS = after.find(function (p) { return p.high > price; });
  if (brokeS) {
    out.status = "invalidated";
    out.note = "次级别后续最高 " + f4(brokeS.high) + " 已升破二卖高点 " + f4(price) + "，顶分型被破坏";
    return out;
  }
  if (!revDone.length) {
    const dnPen = after.find(function (p) { return p.dir === "down"; });
    out.status = dnPen ? "pending_lower_trend" : "pending_no_reversal";
    out.note = dnPen
      ? "次级别已出向下笔，但尚未走完一个含中枢的反向走势类型（" + td.total_n + " 段中反向完成 0 段），二卖要求的次级别走势类型未完成"
      : "次级别尚无向下笔，顶分型未确认";
    out.evidence.reversal_date = dnPen ? dtKey(dnPen.end_date) : null;
    return out;
  }
  const segS = revDone[revDone.length - 1];
  out.status = "confirmed";
  out.note = "次级别已走完反向走势类型（" + segS.trend_type + "，" + segS.pivots + " 个" + (segS.pivot_kind === "seg" ? "段中枢" : "笔中枢") + "，至 " + segS.end_date + "），二卖高点 " + f4(price) + " 未被升破（次级别走势类型+分型确认）";
  out.evidence.reversal_date = segS.end_date;
  out.evidence.reverse_trend = segS;
  return out;
}
function bspSecondOriginalState(st) {
  if (st === "confirmed") return "confirmed";
  if (st === "invalidated") return "invalidated_lower";
  if (st === "unverified_no_lower" || st === "uncovered_before" || st === "unverified_no_date") return "unverified_no_lower";
  return "pending_lower";
}

function bspThirdOriginalState(st) {
  if (st === "confirmed") return "confirmed";
  /* v1.60.188：覆盖问题不是「没接次级别」，统一归 unverified_no_lower，不落到 pending_lower */
  if (st === "unverified_no_lower" || st === "uncovered_before" || st === "uncovered_after") return "unverified_no_lower";
  if (st === "invalidated") return "invalidated_lower";
  if (st === "unverified_no_lower" || st === "unverified_no_window" || st === "no_leave_coverage") return "unverified_no_lower";
  /* v1.60.189：方向不对是「验过但不成立」，不是数据缺失，落 pending_lower。 */
  if (st === "wrong_leave_direction" || st === "wrong_retrace_direction") return "pending_lower";
  return "pending_lower";
}

/* v1.60.259 R4：三买/三卖的量能分层（经验层）
   原文第 18 课的三买只有结构条件「回试不破 ZG」，没有量能；「缩量回抽」是经验判法。
   这里把「回抽笔均量 / 离开段均量」算出来做分级，只作参考，绝不动结构准入。 */
function _avgVolRange(vols, a, b) {
  if (!vols || !vols.length) return null;
  const lo = Math.max(0, a), hi = Math.min(vols.length - 1, b);
  if (!(hi >= lo)) return null;
  let sum = 0, n = 0;
  for (let i = lo; i <= hi; i++) { const v = Number(vols[i]); if (v > 0) { sum += v; n += 1; } }
  return n ? sum / n : null;
}
function annotateVolumeLayer(cands, pens, segments, vols) {
  if (!Array.isArray(cands) || !pens || !vols) return 0;
  let n = 0;
  for (const c of cands) {
    const t = String(c.type || "");
    if (!/^三买|^三卖/.test(t)) continue;
    if (c.price === null || c.price === undefined) continue;
    const rp = pens[c.pen_idx];
    if (!rp) continue;
    const vR = _avgVolRange(vols, rp.raw_start_idx, rp.raw_end_idx);
    let vL = null;
    const ls = (segments && c.retrace_seg !== null && c.retrace_seg !== undefined) ? segments[c.retrace_seg - 1] : null;
    if (ls && pens[ls.start_pen] && pens[ls.end_pen]) {
      vL = _avgVolRange(vols, pens[ls.start_pen].raw_start_idx, pens[ls.end_pen].raw_end_idx);
    }
    if (!vL && c.reference_seg !== null && c.reference_seg !== undefined && segments && segments[c.reference_seg]) {
      const ls2 = segments[c.reference_seg];
      if (pens[ls2.start_pen] && pens[ls2.end_pen]) vL = _avgVolRange(vols, pens[ls2.start_pen].raw_start_idx, pens[ls2.end_pen].raw_end_idx);
    }
    if (!vR || !vL || vL <= 0) {
      c.volume_ratio = null; c.volume_state = "unknown"; c.volume_layer = "经验层";
      c.volume_note = "量能数据不足，缩量判断不可用（不影响结构结论）";
      continue;
    }
    const ratio = vR / vL;
    c.volume_ratio = round4(ratio);
    c.volume_state = ratio <= 0.7 ? "缩量" : (ratio <= 0.95 ? "平量" : "放量");
    c.volume_layer = "经验层";
    c.volume_note = "回抽笔均量/离开段均量=" + round4(ratio) + "（" + c.volume_state + "）；原文三买只判回抽不破 ZG，量能是经验层参考";
    n += 1;
  }
  return n;
}
/* v1.60.259 R5：观察态笔语义与中枢级别口径显式化
   旧版观察态把 pen_idx 指向「离开/反抽那一笔」，页面上却按「买卖点所在笔」展示，口径串了。
   现在分开：point_pen_idx 只在真有买卖点笔时给；观察态给 obs_kind + pen_idx_role。 */
function annotateObsAndLevel(cands, pivotFallback, pivotMode) {
  if (!Array.isArray(cands)) return;
  const basis = pivotFallback ? "pen_fallback" : (pivotMode === "seg" ? "seg" : "pen");
  for (const c of cands) {
    const t = String(c.type || "");
    const isObs = /观察$/.test(t);
    if (isObs) {
      c.point_pen_idx = null;
      if (!c.obs_kind) c.obs_kind = /中枢破位/.test(t) ? "leave_pen" : "pivot_or_leave_pen";
      c.pen_idx_role = "观察对象笔（离开/反抽），不是买卖点所在笔";
    } else {
      c.point_pen_idx = (c.pen_idx === undefined ? null : c.pen_idx);
      delete c.obs_kind;
      c.pen_idx_role = "买卖点所在笔";
    }
    c.pivot_level_basis = basis;
    if (pivotFallback) c.level_downgraded = true;
  }
}

/* v1.60.366 判据同源（原文第 17/20/24 课）：
   主口径中枢不足 2 座时，背驰退回笔中枢配对。此时得到的「趋势背驰」是**次级别**的趋势，
   本级别按原文「没有趋势就没有背驰」根本不具备趋势前提。
   旧版只把类型显示降级，候选仍写 div_scope=「趋势背驰」，于是同一页出现
   「走势=盘整（单一中枢）」与「候选=趋势背驰」两条互斥结论（129 只实测 35 只、56 个候选）。
   这里把候选的背驰口径一并改写：回落笔中枢时一律写成「次级别…（笔中枢回退）」，
   并给出 div_scope_level / div_scope_same_source / div_scope_note，页面与导出一眼可核。 */
function annotateDivSameSource(cands, div, mainPivotsN, penPivotsN, penExtendRule) {
  const fb = !!(div && div.div_fallback);
  const out = { fallback: fb, main_pivots_n: mainPivotsN, pen_pivots_n: penPivotsN,
    pen_extend_rule: penExtendRule || null, scope_raw: div ? (div.scope || null) : null,
    same_source: !fb, rewritten_n: 0, conflict_n: 0, trend: null,
    scope_kind: (div && div.scope) ? (String(div.scope).indexOf("趋势") === 0 ? "trend" : "pan") : "none" };
  if (!Array.isArray(cands)) return out;
  for (const c of cands) {
    const raw = c.div_scope || null;
    if (raw === null) continue;
    c.div_scope_raw = raw;
    c.div_scope_same_source = !fb;
    if (fb) {
      c.div_scope = "次级别" + raw + "（笔中枢回退）";
      c.div_scope_kind = (String(raw).indexOf("趋势") === 0) ? "sublevel_trend" : "sublevel_consolidation";
      c.div_scope_level = "次级别";
      c.div_scope_note = "段中枢仅 " + mainPivotsN + " 座（<2），本级别不构成趋势；该背驰按笔中枢（"
        + penPivotsN + " 座，延伸口径 " + (penExtendRule || "—") + "）配对，只能算次级别背驰";
      const _td0 = String(c.type_display || c.type || "");
      if (_td0 && _td0.indexOf("非本级别") < 0) {
        c.type_display = "次级别" + String(c.type || "").replace(/候选$/, "") + "（笔中枢回退·非本级别）";
        out.marked_n = (out.marked_n || 0) + 1;
      }
      out.rewritten_n += 1;
    } else {
      c.div_scope_level = "本级别";
      c.div_scope_note = "背驰与主口径中枢同源（" + mainPivotsN + " 座段中枢），本级别趋势前提成立";
    }
  }
  return out;
}
/* v1.60.348 失效价（原文的失效条件是「价位」不是「状态」）
   原文三处：
   - 一买：跌破该背驰低点即一买失败，转下一段下跌（第 21 课一买三态里的「失效」就是这个价位被破）。
   - 二买：L1606-1611「第二类买点不能跌破第一类买点的低点」，破了就不是二买。
   - 三买：L1548「回试的低点不跌破 ZG」，跌回中枢即三买不成立。
   旧版只有 bsp_state = invalidated 这个事后状态，用户在下单当时看不到「跌到哪这条信号就作废」。
   这里只做一件事：把每类买卖点的失效价位算出来，附上相对现价的百分比，供卡片直接印。
   fail_side: below = 跌破作废（买点）；above = 升破作废（卖点）。观察态给参考失效位，标注 reference。 */
function annotateFailPrice(cands, pens, pivots, lastClose) {
  if (!Array.isArray(cands)) return;
  const lc = (lastClose === null || lastClose === undefined || !isFinite(+lastClose)) ? null : +lastClose;
  const pxOf = (v) => (v === null || v === undefined || !isFinite(+v)) ? null : round4(+v);
  for (const c of cands) {
    const t = String(c.type || "");
    const buy = (String(c.dir || "") === "多") || (/买/.test(t) && !/卖/.test(t));
    const obs = (c.price === null || c.price === undefined);
    let px = null, src = "", why = "";
    if (/三[买卖]/.test(t)) {
      const pv = (c.pivot_idx !== undefined && c.pivot_idx !== null && pivots && pivots[c.pivot_idx]) ? pivots[c.pivot_idx] : null;
      px = buy ? pxOf(pv ? pv.ZG : c.anchor_zg) : pxOf(pv ? pv.ZD : c.anchor_zd);
      src = buy ? "中枢上沿 ZG" : "中枢下沿 ZD";
      why = buy ? "回试跌破 ZG 就是跌回中枢，第 18 课 L1548 的三买不再成立"
                : "反抽升破 ZD 就是回到中枢，三卖不再成立";
    } else if (/二[买卖]/.test(t)) {
      if (c.m29_original_allow === true) {
        /* v1.60.382：原文允许跌破一买的最弱二买，失效线不能再写「一买低点」——
           那条线早已被这条信号自己跌破，拿它当失效价会当场自相矛盾。
           最弱二买的失效线改为它自己的回调低点/反弹高点；一买低点只作背景。 */
        px = pxOf(c.price);
        src = buy ? "二买自身回调低点" : "二卖自身反弹高点";
        why = buy ? "跌破这条最弱二买自己的回调低点，该二买才失败；一买低点不是失效线（原文允许跌破一买的最弱二买）"
                  : "升破这条最弱二卖自己的反弹高点，该二卖才失败；一卖高点不是失效线（原文允许升破一卖的最弱二卖）";
      } else {
        const i0 = (c.from_pen === undefined || c.from_pen === null) ? null : c.from_pen;
        const p0 = (i0 !== null && pens && pens[i0]) ? pens[i0] : null;
        px = p0 ? pxOf(buy ? p0.low : p0.high) : null;
        src = buy ? "第一类买点低点" : "第一类卖点高点";
        why = buy ? "跌破一买低点就不是二买（L1606-1611），是下跌还在延续"
                  : "升破一卖高点就不是二卖，是上涨还在延续";
        /* v1.60.632 A11：失效线必须落在信号价的「失效侧」。
           一买低点已被这条二买自己跌破时（divWeak 成立放行的创新低二买，m29_original_allow 却是 false），
           再拿它当失效线 = 信号一出生就已经失效。实测 sz000002 日线：类二买 price 3.70
           而失效线写 3.76，两处自相矛盾。原文（L1606-1611）失效的判据是「再破这个低点」，
           破掉的低点不再是防线，改用该二买自身的回调低点，并写明为什么换。 */
        if (px !== null && c.price !== null && c.price !== undefined) {
          const pxc = pxOf(c.price);
          if (pxc !== null && (buy ? px >= pxc - 1e-9 : px <= pxc + 1e-9)) {
            px = pxc;
            src = buy ? "二买自身回调低点（一买低点已被本条信号跌破）" : "二卖自身反弹高点（一卖高点已被本条信号升破）";
            why = buy ? "跌破这条二买自己的回调低点才失败；一买低点已被本条信号跌破，已不是有效失效线"
                      : "升破这条二卖自己的反弹高点才失败；一卖高点已被本条信号升破，已不是有效失效线";
          }
        }
      }
    } else if (/中枢破位观察/.test(t)) {
      /* 中枢被向下破坏、但还没有向下的离开段：重新站回中枢上沿，这条「破位」观察就作废 */
      const pv = (c.pivot_idx !== undefined && c.pivot_idx !== null && pivots && pivots[c.pivot_idx]) ? pivots[c.pivot_idx] : null;
      px = pxOf(pv ? pv.ZG : c.anchor_zg);
      src = "中枢上沿 ZG";
      why = "重新站回中枢上沿，就不是「向下破坏」，这条观察作废";
    } else if (/[一二][买卖]/.test(t)) {
      px = pxOf(c.price);
      if (px === null) {
        const i0 = (c.pen_idx === undefined || c.pen_idx === null) ? null : c.pen_idx;
        const p0 = (i0 !== null && pens && pens[i0]) ? pens[i0] : null;
        px = p0 ? pxOf(buy ? p0.low : p0.high) : null;
      }
      src = buy ? "一类买点低点" : "一类卖点高点";
      why = buy ? "跌破这个低点就是新低，一买失败（该背驰点作废）"
                : "升破这个高点就是新高，一卖失败（该背驰点作废）";
    }
    if (px === null) continue;
    c.fail_px = px;
    c.fail_src = src;
    c.fail_side = buy ? "below" : "above";
    c.fail_note = why;
    c.fail_reference = obs ? 1 : 0;
    c.fail_pct = (lc === null || !lc) ? null : (Math.round((((px / lc) - 1) * 100) * 100) / 100);
  }
}
function buySellCandidates(pens, pivots, div, lastClose, difLast, lowerAnalysis, hist, macdRatio, segments, closeArr, difArr, blockedSink, m29Original, deaLast) {
  m29Original = m29Original !== false;
  const cands = [];
  if (!pivots.length || !pens.length) return cands;
  const lastPivot = pivots[pivots.length - 1];
  /* v1.60.30 原文补完（第 15 课课后回复 L1077「缠中说缠的 MACD 定律」，非第 31 课）：
     第一类买点都是在 0 轴之下背驰形成的，第二类买点都是第一次上 0 轴后回抽确认形成的；卖点反过来。
     旧实现只有「防狼术」在用 difLast——DIF<0 时过滤三买，而一买/二买被当成「抄底例外」放行，
     于是 DIF 在 0 轴上方也能标「一买候选」，与 MACD 定律相反；二买则完全没校验是否上过 0 轴。
     这里补三道可证伪的轴位判据，不做任何数值拟合：只看 DIF 在该笔结束时的符号、以及区间内有否穿越 0 轴。 */
  const difAtRaw = function (p) {
    if (!difArr || !difArr.length || !p || typeof p.raw_end_idx !== "number") return null;
    const k = Math.max(0, Math.min(difArr.length - 1, p.raw_end_idx));
    const v = difArr[k];
    return (v === null || v === undefined || !isFinite(v)) ? null : v;
  };
  const difMaxBetween = function (a, b) {
    if (!difArr || !difArr.length) return null;
    if (typeof a !== "number" || typeof b !== "number") return null;
    const lo = Math.max(0, Math.min(a, b) - 1), hi = Math.min(difArr.length - 1, Math.max(a, b) + 1);
    let mx = -Infinity, got = false;
    for (let x = lo; x <= hi; x++) {
      const v = difArr[x];
      if (isFinite(v)) { got = true; if (v > mx) mx = v; }
    }
    return got ? mx : null;
  };
  const difMinBetween = function (a, b) {
    if (!difArr || !difArr.length) return null;
    if (typeof a !== "number" || typeof b !== "number") return null;
    const lo = Math.max(0, Math.min(a, b) - 1), hi = Math.min(difArr.length - 1, Math.max(a, b) + 1);
    let mn = Infinity, got = false;
    for (let x = lo; x <= hi; x++) {
      const v = difArr[x];
      if (isFinite(v)) { got = true; if (v < mn) mn = v; }
    }
    return got ? mn : null;
  };
  /* v1.60.54：位置与重合的「该中枢」由调用方给定。二买/二卖要的是「一买/一卖之前下跌/上涨趋势的最后一个中枢」
     （原文第 21 课 L1608-1616），不是全局最后中枢——后者在一买之后可能已经新生或扩张。三买/三卖仍传最后中枢。 */
  /* v1.60.57 两处纠正：
     ① 边界——ZD/ZG 是中枢区间本身的上下沿，含在区间内。旧版用 <= / >= 把「价格正好踩在 ZD 上」判成「中枢下方」。
        按原文 L1608-1611，边界属区间即「中枢中」，力度是「扩张与新生对半」，而不是「值得怀疑」；
        它也不是最强位置——原文把「新生机会很大」只给了中枢上（v1.60.65 修掉旧注释「下沿最强」的错话）。
     ② 参照物——文案原本写死「最后一个中枢」，但二买/二卖传进来的是「一买前下跌趋势的最后一个中枢」（ap），
        通常并不是全序列最后一座；页面按字面读会认错参照物。改为由调用方给名字。 */
  const posTier = function (price, pv, label) { return posTierCore(price, pv || lastPivot, label); };
  const isTrendDiv = div && div.weakened && div.same_side && div.scope.indexOf("趋势背驰") === 0;
  /* v1.60.32 原文补完（第 21 课 L1598-1600）：
     「中枢下的买点，只可能存在于下跌与盘整的走势类型中。换言之，一个上涨趋势确定后，
      不可能再有第一类与第二类买点，只可能有第三类买点。」
     反过来：下跌趋势确定后，不可能再有一卖/二卖。
     趋势是否"确定"用同一课的中枢口径判，不自造刻度：连续两个中枢完全不重叠且后一个整体在上方
     （前 ZG < 后 ZD）= 上涨趋势；整体在下方（后 ZG < 前 ZD）= 下跌趋势。
     以前一买只靠"div 是 down 的趋势背驰"间接保证方向，碰上上涨趋势里的深度回调（次级别走出下跌
     趋势背驰）照样给一买，与这条直接相反。 */
  /* v1.60.32 一买/一卖「候选 → 成立 / 失效」三态（第 21 课 L1601-1604 + 回测实证）：
     原文：第一类买点必须"次级别底背驰 + 底分型确认"才算成立；确认前只是候选。
     以前 App 只要趋势背驰 + 收在中枢下方就直接写"一买候选"，等于把候选当信号。
     用 600733 日线 1023 根做 walk-forward（每 25 根截断重算），7 个一买候选在随后 30 根内
     全部跌破自身低点（7/7），说明"未加确认门的一买候选"不能直接当买点。
     这里不改背驰判据，只把原始文要求的确认动作补成可审计三态：
       confirmed   背驰笔之后已出现反向笔（= 底/顶分型确认），且候选价未被反穿
       broken_legal 反穿后越界段有背驰（最弱二买/二卖，原文明确允许）→ 不是失败
       invalidated 反穿 + 越界段无背驰 + 无反抽回补（原趋势延续）→ 三条同时成立才判失败
       pending     还没有反向笔、反穿后已收回、或数据不足 */
  /* v1.60.231 一类点失效判据重写（原文第 17 课 + references/chan-buy-sell-points.md「假二买」节）：
     「第二类买点跌破第一类买点，也就是第二类买点比第一类买点低，这是完全可以的，这时候一般就构成盘整背驰」，
     原实现「后续任一笔反穿候选价即 invalidated」正是原文点名的机械止损错误（会砍在合法二买上）。
     现按三条同时成立才判失败；有背驰 → broken_legal（最弱二类），收回 → pending。 */
  /* v1.60.231：判据换成原文可证伪的窗口边界——「回最后中枢」或「创新低」谁先到。
     第 17 课：趋势背驰后必然回到最后一个中枢（回抽到中枢区间即成立）；
     第 17 课课后 + references「假二买」：跌破一买低点本身合法，一般构成盘整背驰（最弱二买），
     只有「反穿 + 越界段无背驰 + 无反抽回补」三条同时成立才是真失败。
     旧实现「后续任一笔反穿即 invalidated」既会把合法二买砍掉，也会把一年后的新结构算成当年失败。 */
  function bspStateOf(pensArr, penIdx, dir, price) {
    if (price == null || penIdx == null || penIdx < 0 || penIdx >= pensArr.length) {
      return { state: "pending", via: "no_data", note: "笔索引或候选价缺失，无法确认" };
    }
    const after = pensArr.slice(penIdx + 1);
    if (!after.length) return { state: "pending", via: "no_data", note: "背驰笔之后还没有新笔，分型未确认" };
    const isBuy = (dir === "多");
    const backLevel = (ap && ap.ZD !== undefined && ap.ZG !== undefined)
      ? (isBuy ? ap.ZD : ap.ZG) : null;
    const pivotText = (backLevel === null ? "最后中枢（未知）"
      : "最后中枢 " + f4(ap.ZD) + "~" + f4(ap.ZG));
    let backed = null;   /* 是否已经回抽到最后一个中枢（第 17 课保证），以及触及的价位/日期 */
    for (let k = 0; k < after.length; k++) {
      const p = after[k];
      if (!backed && backLevel !== null && (isBuy ? p.high >= backLevel : p.low <= backLevel)) {
        backed = { px: (isBuy ? p.high : p.low), date: p.end_date };
        continue;
      }
      if (!(isBuy ? p.low < price : p.high > price)) continue;
      /* —— 走到这里：出现反穿 —— */
      if (backed) {
        return { state: "confirmed", via: "pivot_return_then_break",
          note: "已于 " + backed.date + " 回抽到 " + f4(backed.px) + "，进入" + pivotText
            + "（第 17 课：趋势背驰后必然回到最后一个中枢），" + (isBuy ? "一买" : "一卖") + "已兑现；"
            + "其后 " + p.end_date + " 的" + (isBuy ? "跌破 " : "冲过 ") + f4(price) + "（至 " + f4(isBuy ? p.low : p.high) + "）属后续结构，不计作该" + (isBuy ? "一买" : "一卖") + "失败" };
      }
      const dirArea = isBuy ? "down" : "up";
      const areaRef = histArea(pensArr[penIdx], hist, dirArea);
      const areaX = histArea(p, hist, dirArea);
      const ratio = areaRef > 0 ? areaX / areaRef : null;
      const divOk = (ratio !== null) && (ratio < macdRatio);
      const ratioText = (ratio === null ? "面积比无法计算"
        : "面积比 " + round3(ratio) + (divOk ? " < " : " ≥ ") + macdRatio);
      const nxt = after[k + 1];
      const localBack = nxt ? (isBuy ? nxt.high > price : nxt.low < price) : false;
      let lowerText = "";
      if (lowerAnalysis) {
        const _lb = lowerBspConfirm(lowerAnalysis, dir, p.end_date);
        if (_lb && _lb.status) lowerText = "；次级别：" + _lb.status;
      }
      if (divOk) {
        return { state: "broken_legal", via: "broken_lawful",
          note: "未回到" + pivotText + (isBuy ? " 就跌破低点 " : " 就冲过高点 ") + f4(price) + " 至 " + f4(isBuy ? p.low : p.high)
            + "，但越界段相对背驰段有背驰（" + ratioText + "）：原文第 17 课「第二类买点跌破第一类买点……这是完全可以的，一般构成盘整背驰」，按最弱" + (isBuy ? "二买" : "二卖") + "处理，不判" + (isBuy ? "一买" : "一卖") + "失败" + lowerText };
      }
      if (localBack) {
        return { state: "pending", via: "broken_recovered",
          note: (isBuy ? "曾跌破 " : "曾冲过 ") + f4(price) + "（" + ratioText + "），紧随一笔已"
            + (isBuy ? "收回其上方 " : "回落其下方 ") + f4(isBuy ? nxt.high : nxt.low)
            + "：按原文属震荡，不判失败；但尚未回到" + pivotText + lowerText };
      }
      return { state: "invalidated", via: "broken_continue",
        note: (isBuy ? "跌破候选低点 " : "冲过候选高点 ") + f4(price) + " 至 " + f4(isBuy ? p.low : p.high)
          + "、越界段无背驰（" + ratioText + "）、紧随一笔没有回补、且此前未回到" + pivotText
          + "：原" + (isBuy ? "下跌" : "上涨") + "延续，三条同时成立才判" + (isBuy ? "一买" : "一卖") + "失败" + lowerText };
    }
    if (backed) {
      return { state: "confirmed", via: "pivot_return",
        note: "已于 " + backed.date + " 回抽到 " + f4(backed.px) + "，进入" + pivotText
          + "（第 17 课：趋势背驰后必然回到最后一个中枢），" + (isBuy ? "一买" : "一卖") + "兑现，且其后未再反穿 " + f4(price) };
    }
    const firstOpp = after.find(p => (isBuy ? p.dir === "up" : p.dir === "down"));
    return { state: "pending", via: "no_break",
      note: firstOpp ? "已出现反向笔，但既未回到" + pivotText + "，也未被反穿" : "尚未出现反向笔，分型未确认" };
  }

  const trendUpConfirmed = pivots.length >= 2
    && pivots[pivots.length - 1].ZD > pivots[pivots.length - 2].ZG;
  const trendDownConfirmed = pivots.length >= 2
    && pivots[pivots.length - 1].ZG < pivots[pivots.length - 2].ZD;
  /* v1.60.605 趋势判定必须「按候选笔当时的两个中枢」算，不能拿全局最后两个中枢：
     第 21 课那条「上涨趋势确定后不可能再有一/二类买点」是**当时**的约束，
     用全局最后两座中枢等于拿未来判定过去——2024 年的二买会因为 2026 年才成形的上涨趋势被改判成
     类二买，甚至被 anchorFilter 撤下（tools/_v605_lookahead5.js 实测：活信号被改类型 26%、
     全量候选同笔类型被改 5%，典型 bjlg_15m pen 670「类二买候选」→「二买候选」）。
     口径：取 pen_end <= 该候选笔序号 的最后两座笔中枢，与原文「同级别两个中枢」同构。 */
  const trendAt = function (penIdx, up) {
    if (!pivots || pivots.length < 2 || penIdx === null || penIdx === undefined) return up ? trendUpConfirmed : trendDownConfirmed;
    const ps = pivots.filter(function (p) {
      const pe = (p.pen_end !== null && p.pen_end !== undefined) ? p.pen_end : (p.seg_end !== undefined ? null : null);
      return (pe !== null && pe !== undefined) ? pe <= penIdx : true;
    });
    if (ps.length < 2) return false;
    const a = ps[ps.length - 2], b = ps[ps.length - 1];
    return up ? (b.ZD > a.ZG) : (b.ZG < a.ZD);
  };
  const trendUpAt = (penIdx) => trendAt(penIdx, true);
  const trendDownAt = (penIdx) => trendAt(penIdx, false);
  /* v1.60.230：ap 提到一类块外——二类块（盘整背驰也要走）同样要用它判「回抽是否回到中枢」。 */
  const _anchorPiv = (div && div.c_pen !== undefined) ? pivotAtDiv(pivots, div.c_pen) : null;
  const ap = _anchorPiv || lastPivot;
  if (div && div.weakened && div.same_side) {
    /* v1.60.230：此前整段二类都关在 isTrendDiv 里，盘整背驰一条买卖点都不产出，
       与原文第 17 课「盘整背驰只产生第二类买卖点」不符。外层门改为「背驰成立且同侧」，
       一类继续由 isTrendDiv（趋势背驰）把住，二类趋势/盘整都可派生。 */
    if (isTrendDiv) {
    const c = pens[div.c_pen];
    /* v1.60.232：一类点的价格必须是「背驰极值」而不是 c 笔的 end_price。
       线段/笔被反向笔突破终结时，c 笔方向与背驰方向相反（顶背驰却落在下跌笔），
       end_price 会取到另一端（实测 cyb_long 2021-07-28 顶背驰：end_price 3157.99 = 笔低点，
       背驰高点 3576.12），导致一类卖点画在下影线上、三态判据与「是否在中枢外」全反。 */
    const cExt = (div.dir === "up") ? c.high : c.low;
    /* v1.60.605：一买/一卖的趋势门同样按背驰笔当时的两个中枢判（见 trendAt 注释） */
    const _tUp1 = trendUpAt(div.c_pen), _tDn1 = trendDownAt(div.c_pen);
    /* v1.60.54 与 Python v352.9 对齐：一买/一卖的中枢锚定必须是「背驰 c 笔当时所属的最近中枢」。
       旧版用全局 lastPivot，而最后中枢常常在背驰笔之后才形成或已扩张——拿它判「c 在中枢下方/上方」
       就是拿未来信息判过去（Python 侧 v352.9 已修，JS 一直没对齐，双引擎在此处口径不同）。
       取 pen_start <= c_pen 的最后一个中枢；一笔都不合时退回最后中枢，与 Python 的 _prior 逻辑同构。 */
    if (div.dir === "down" && cExt < ap.ZD) {
      const dz = difAtRaw(c);
      const zeroBelow = (dz === null) ? null : (dz < 0);
      /* v1.60.55 与 Python v352.9 的 leave_mode 对齐（此前只在 Python 侧有，JS 一直缺）：
         笔级实现里背驰 c 笔常常同时是中枢延伸的最后一笔——从区间内部向下突破。这不是缺陷，
         但成色低于「整笔在中枢外」的干净离开，必须显式标出，别每次当可疑项重复排查。 */
      const leaveMode = (c.high < ap.ZD) ? "整笔在ZD下方"
        : (c.low < ap.ZD ? "跨边界突破ZD" : "未离开中枢");
      const upGate = _tUp1
        ? "结构已是上涨趋势（最后两个中枢 " + f4(pivots[pivots.length - 2].ZD) + "~" + f4(pivots[pivots.length - 2].ZG)
          + " 与 " + f4(pivots[pivots.length - 1].ZD) + "~" + f4(pivots[pivots.length - 1].ZG)
          + " 完全不重叠且整体上移）；第 21 课 L1598-1600「一个上涨趋势确定后，不可能再有第一类与第二类买点，只可能有第三类买点」，故只给类一买"
        : "";
      const st1 = bspStateOf(pens, div.c_pen, "多", cExt);
      if (_tUp1 || zeroBelow === false) {
        cands.push({ type: "类一买候选", dir: "多", price: round4(cExt), pen_idx: div.c_pen, from_pen: div.c_pen, macd_zero: zeroBelow,
          trend_gate: !_tUp1, dif_at: (dz === null ? null : round4(dz)),
          anchor_pivot_idx: (pivots.indexOf(ap) >= 0 ? pivots.indexOf(ap) : null), anchor_pivot_pen: (ap.pen_start === undefined ? null : ap.pen_start), anchor_pivot_px: round4((ap.ZG + ap.ZD) / 2), anchor_zg: round4(ap.ZG), anchor_zd: round4(ap.ZD), anchor_dd: round4(ap.DD === undefined || ap.DD === null ? ap.ZD : ap.DD), anchor_gg: round4(ap.GG === undefined || ap.GG === null ? ap.ZG : ap.GG), leave_mode: leaveMode,
          bsp_state: st1.state, bsp_state_via: st1.via, bsp_state_note: st1.note,
          note: (upGate || ("下跌段底背驰且位于中枢下方，但 DIF=" + f4(dz) + " 在 0 轴之上；第 15 课课后回复里的 MACD 定律「第一类买点都是在 0 轴之下背驰形成的」，故只给类一买"))
            + "；【待确认】需次级别底背驰+底分型确认" });
      } else {
        cands.push({ type: "一买候选", dir: "多", price: round4(cExt), pen_idx: div.c_pen, from_pen: div.c_pen, macd_zero: zeroBelow, trend_gate: true,
          dif_at: (dz === null ? null : round4(dz)), anchor_pivot_idx: (pivots.indexOf(ap) >= 0 ? pivots.indexOf(ap) : null), anchor_pivot_pen: (ap.pen_start === undefined ? null : ap.pen_start), anchor_pivot_px: round4((ap.ZG + ap.ZD) / 2), anchor_zg: round4(ap.ZG), anchor_zd: round4(ap.ZD), anchor_dd: round4(ap.DD === undefined || ap.DD === null ? ap.ZD : ap.DD), anchor_gg: round4(ap.GG === undefined || ap.GG === null ? ap.ZG : ap.GG),
          leave_mode: leaveMode,
          bsp_state: st1.state, bsp_state_via: st1.via, bsp_state_note: st1.note,
          note: "下跌段底背驰，位于中枢下方" + (zeroBelow === true ? "，DIF=" + f4(dz) + " 在 0 轴之下（合 MACD 定律）" : "，DIF 数据缺失、0 轴未校验")
            + "；结构未确认为上涨趋势（第 21 课：上涨趋势确定后才禁止一买）；【待确认】需次级别底背驰+底分型确认" });
      }
    }
    if (div.dir === "up" && cExt > ap.ZG) {
      const dzS = difAtRaw(c);
      const zeroAbove = (dzS === null) ? null : (dzS > 0);
      const leaveModeS = (c.low > ap.ZG) ? "整笔在ZG上方"
        : (c.high > ap.ZG ? "跨边界突破ZG" : "未离开中枢");
      const dnGate = _tDn1
        ? "结构已是下跌趋势（最后两个中枢完全不重叠且整体下移）；第 21 课上涨趋势禁一买二买的反向同理——下跌趋势确定后不可能再有一类卖点，故只给类一卖"
        : "";
      const st2 = bspStateOf(pens, div.c_pen, "空", cExt);
      if (_tDn1 || zeroAbove === false) {
        cands.push({ type: "类一卖候选", dir: "空", price: round4(cExt), pen_idx: div.c_pen, from_pen: div.c_pen, macd_zero: zeroAbove,
          trend_gate: !_tDn1, dif_at: (dzS === null ? null : round4(dzS)),
          anchor_pivot_idx: (pivots.indexOf(ap) >= 0 ? pivots.indexOf(ap) : null), anchor_pivot_pen: (ap.pen_start === undefined ? null : ap.pen_start), anchor_pivot_px: round4((ap.ZG + ap.ZD) / 2), anchor_zg: round4(ap.ZG), anchor_zd: round4(ap.ZD), anchor_dd: round4(ap.DD === undefined || ap.DD === null ? ap.ZD : ap.DD), anchor_gg: round4(ap.GG === undefined || ap.GG === null ? ap.ZG : ap.GG), leave_mode: leaveModeS,
          bsp_state: st2.state, bsp_state_via: st2.via, bsp_state_note: st2.note,
          note: (dnGate || ("上涨段顶背驰且位于中枢上方，但 DIF=" + f4(dzS) + " 在 0 轴之下；第 15 课课后回复 MACD 定律的镜像条件不满足，故只给类一卖"))
            + "；【待确认】需次级别顶背驰+顶分型确认" });
      } else {
        cands.push({ type: "一卖候选", dir: "空", price: round4(cExt), pen_idx: div.c_pen, from_pen: div.c_pen, macd_zero: zeroAbove, trend_gate: true,
          dif_at: (dzS === null ? null : round4(dzS)), anchor_pivot_idx: (pivots.indexOf(ap) >= 0 ? pivots.indexOf(ap) : null), anchor_pivot_pen: (ap.pen_start === undefined ? null : ap.pen_start), anchor_pivot_px: round4((ap.ZG + ap.ZD) / 2), anchor_zg: round4(ap.ZG), anchor_zd: round4(ap.ZD), anchor_dd: round4(ap.DD === undefined || ap.DD === null ? ap.ZD : ap.DD), anchor_gg: round4(ap.GG === undefined || ap.GG === null ? ap.ZG : ap.GG),
          leave_mode: leaveModeS,
          bsp_state: st2.state, bsp_state_via: st2.via, bsp_state_note: st2.note,
          note: "上涨段顶背驰，位于中枢上方" + (zeroAbove === true ? "，DIF=" + f4(dzS) + " 在 0 轴之上（合 MACD 定律）" : "，DIF 数据缺失、0 轴未校验")
            + "；【待确认】需次级别顶背驰+顶分型确认" });
      }
    }
    }  /* 一类结束：仅趋势背驰 */
    const i = div.c_pen;
    if (div.dir === "down" && i + 2 < pens.length) {
      const upAfter = pens[i + 1], pullback = pens[i + 2];
      if (upAfter.dir === "up" && pullback.dir === "down") {
        const buyLow = pens[i].low;
        // v353.0 纠正（M29）：创新低的二买必须该回调段对一类段存在盘整背驰，否则不构成二买。
        // 原实现把「创新低」直接标成「最弱二买」照常输出，等于用标签代替判据。
        const isNewLow = pullback.low <= buyLow;
        const divWeak = isNewLow
          ? (histArea(pullback, hist, "down") < histArea(pens[i], hist, "down") * macdRatio)
          : true;
        /* v1.60.382 原文回归：第 17 课课后 + 讲义「假二买」明确——跌破一买低点本身是合法的，
           一般构成盘整背驰（最弱二买）；即使回调段没有盘整背驰，也只是「更弱」，不能当成二买不存在。
           旧版 M29 直接不输出，属工程加固而非原文判据。本版改为按原文输出，但必须标「无盘整背驰」
           并落 m29_original_allow=true，让页面/报告能区分「标准二买」与「原文允许的最弱二买」。 */
        const m29Weak = isNewLow && !divWeak;
        if (m29Weak && !m29Original) {
          if (blockedSink) blockedSink.push({ type: "二买候选", dir: "多", price: round4(pullback.low), pen_idx: i + 2,
            date: pullback.end_date, blocked_by: "divWeak", original_allow: true,
            reason: "跌破一买低点 " + f4(buyLow) + "，且回调段相对一买段无盘整背驰（旧 M29 拦截口径；原文允许，m29Original=false 时复现）",
            buy_low: round4(buyLow), pullback_low: round4(pullback.low),
            div_area_ratio: (histArea(pens[i], hist, "down") > 0
              ? round3(histArea(pullback, hist, "down") / histArea(pens[i], hist, "down")) : null) });
        } else if (divWeak || m29Weak) {
          let tier = isNewLow
            ? (divWeak ? "最弱二买·盘整背驰" : "最弱二买·无盘整背驰（原文允许）")
            : "一般二买";
          const priorWave = upAfter.high - buyLow;
          const retrace = buyLow - pullback.low;
          /* v1.60.66 回抽比例不得为负：未创新低（低点高于一买低点）时 retrace<0，比例按 0 处理 */
          const pr = priorWave > 0 ? round3(Math.max(0, retrace) / priorWave) : null;
          /* v1.60.30 MACD 定律第二条：二买须是「第一次上 0 轴后回抽确认」。
             只判可证伪的事实——一买那根到回调笔结束之间 DIF 有没有越过 0 轴；不设"回抽幅度"阈值。 */
          const dMax = difMaxBetween(pens[i].raw_end_idx, pullback.raw_end_idx);
          const crossedZero = (dMax === null) ? null : (dMax > 0);
          /* v1.60.30 第 21 课 L1611-1615：一买后凌厉上破最后中枢，其上的回抽不触及该中枢 → 二买与三买重合。
             v1.60.54 纠偏：L1614 的原话是「上破前面下跌的最后一个中枢」——那是结束于一买之前的那座中枢（下跌趋势的末中枢），
             不是 pivots 里的全局最后一个。一买之后若已新生/扩张，lastPivot 就换成了另一座中枢，拿它当标尺是错的：
             新生中枢整体上移时 ZG 更高，真重合会被判成不成立；扩张中枢改了 ZG 则可能把不重合判成重合。
             位置三态（L1608-1611 中枢下/中/上力度不同）说的是同一座中枢，一并改用它。ap 在无中枢时退回最后中枢（与 Python 同构）。 */
          /* 与一买门用的是同一座中枢（ap）：原文里「前面下跌的最后一个中枢」就是背驰点所在的那座。 */
          const pivDiv = ap;
          const overlap3 = upAfter.high > pivDiv.ZG && pullback.low > pivDiv.ZG;
          const pt2 = posTier(pullback.low, pivDiv, "一买前下跌趋势的最后一个中枢");
          /* v1.60.30 L1606-1607：二买后必有第三段向上次级别走势，未见者只能算「形成中」。 */
          const p3 = pens[i + 3];
          /* v1.60.36 缠师回复（阿娇回复整理 L144-146）：问「一分中枢后走出 3 个 1 分线段上行能否定 2 卖」，
             答「满足最低走势类型的要求。具体的结合律要看当下最合适的分解」。
             原文第 17 课原理二说死了：任何完成的走势类型必然包含一个以上的中枢。
             所以第三段只是一笔时不能宣布「二买成立」——那一笔在次级别上还没走成走势类型。
             有次级别数据就按次级别中枢数校验，没有就明写「未校验」，不假装验过。 */
          /* v1.60.52 原文补完：第 1606-1608 行「第二类买点：第一类买点出现后的第二段次级别走势的低点」——
             第二段是那个回调段本身，它必须先是次级别走势类型（第 17 课原理二），其低点才配称二买。
             旧版只校验第三段（mt3），第二段从来没校验过：一笔挤出来的回抽照样输出「二买候选」。 */
          /* v1.60.53 第二段补完、回头补第一段：L1606-1608 说的是「第一类买点出现后的第二段次级别走势」，
             这句话里「次级别走势」修饰的不只是第二段——第一段（一买后那段上涨）若在次级别连一个中枢都没有，
             它就不是走势类型，后面那一笔下挫也就谈不上是"第二段走势的回调"，只是笔级别的两笔来回。
             三段里前两段都校验，第三段沿用 v1.60.36 的 mt3。 */
          const mt1 = minTrendOf(lowerAnalysis, pens[i].end_date, upAfter.end_date, true);
          const s1t = seg2TrendTag(mt1);
          const mt2 = minTrendOf(lowerAnalysis, upAfter.end_date, pullback.end_date, true);
          const s2t = seg2TrendTag(mt2);
          const mt3 = (p3 && p3.dir === "up") ? minTrendOf(lowerAnalysis, pullback.end_date, p3.end_date, true) : null;
          const thirdState = !p3 ? "未出现（仍在等待第三段向上）"
            : (p3.dir !== "up" ? "已破坏（第三段非向上）"
              : (!mt3 ? "已出现（二买成立）·无次级别数据，未校验最低走势类型"
                : ((ACTIVE_SEG_ORIGINAL ? ((mt3.trend_segments_completed_n || 0) >= 1) : (mt3.pivots >= 1))
                  ? (ACTIVE_SEG_ORIGINAL
                    ? "已出现（二买成立·次级别已走完走势「" + (mt3.trend_type || "盘整") + "」，含 " + mt3.pivots + " 个" + (mt3.pivot_kind === "seg" ? "段中枢" : "笔中枢") + "）"
                    : "已出现（二买成立·次级别已成走势，含 " + mt3.pivots + " 个" + (mt3.pivot_kind === "seg" ? "段中枢" : "笔中枢") + "）")
                  : (mt3.pivots >= 1
                    ? "已出现·走势未完成（次级别有 " + mt3.pivots + " 个" + (mt3.pivot_kind === "seg" ? "段中枢" : "笔中枢") + "，中枢序列尚未切出完成段）"
                    : "已出现·未达最低走势类型（次级别 " + mt3.pens + " 笔、0 个" + (mt3.pivot_kind === "seg" ? "段中枢" : "笔中枢") + "，按阿娇回复不足以定二买）"))));
          /* v1.60.54：重合标签必须以二买本身成立为前提（同 v1.60.51 对「三买之后」的处理）。
             两段未成走势时形状再像，也只有笔级别的两笔来回，不能写「最强补进机会」。 */
          if (overlap3 && s1t.ok !== false && s2t.ok !== false) tier = "二买·三买重合（最强）";
          else if (overlap3) tier = "观察·重合不成立（两段未成走势，只有笔级别来回）";
          else if (crossedZero === false) tier += "·DIF未上0轴";
          /* v1.60.32 第 21 课 L1598-1600：上涨趋势确定后不可能有第二类买点 */
          const _tUp2 = trendUpAt(i);
          let t2 = (_tUp2 || (crossedZero === false && !overlap3)) ? "类二买候选" : "二买候选";
          if (s1t.ok === false || s2t.ok === false) {
            t2 = "二买观察";
            if (overlap3) tier = "观察·重合不成立（两段未成走势，只有笔级别来回）";
          }
          cands.push({ type: t2, dir: "多", price: round4(pullback.low), tier: tier, pullback_ratio: pr, from_pen: i,
            trend_gate: !_tUp2,
            pullback_within_60pct: pr !== null && pr <= 0.60,
            // v354.0 与 Python v349 对齐：不给时间戳，界面上就分不清是当下的信号还是几个月前的
            pen_idx: i + 2, date: pullback.end_date, is_current: (i + 2) >= pens.length - 2,
            macd_zero_cross: crossedZero, dif_max_after: (dMax === null ? null : round4(dMax)),
            bsp_overlap_3b: overlap3, overlap_zg: round4(pivDiv.ZG),
            pivot_pos: pt2.tag, pivot_pos_text: pt2.text, pivot_pos_label: "一买前下跌趋势的最后一个中枢", third_wave: thirdState,
            seg1_trend: s1t.tag, seg2_trend: s2t.tag,
            /* v1.60.42：把二买判据的原始量落盘，事后可审计、不必信标签。
               broke_low=回抽是否跌破一买低点；div_area_ratio=回抽段面积 / 一买段面积
               （跌破时须 < macdRatio 才构成「最弱二买·盘整背驰」，否则该点不是买点、不输出）。 */
            /* v1.60.316：二买/类二买此前只给价、不给中枢锚，导致精度复核 c8 报「有价无锚」、止损/目标无法复算。
               锚定一买前中枢 pivDiv（跌破 ZD 即结构失效、目标看 ZG），与三买锚点口径一致。 */
            anchor_pivot_idx: (pivots.indexOf(pivDiv) >= 0 ? pivots.indexOf(pivDiv) : null),
            anchor_pivot_kind: (pivDiv.kind || "pen"),
            anchor_zg: round4(pivDiv.ZG),
            anchor_zd: round4(pivDiv.ZD),
            anchor_dd: (pivDiv.DD === undefined ? null : round4(pivDiv.DD)),
            anchor_gg: (pivDiv.GG === undefined ? null : round4(pivDiv.GG)),
            anchor_note: "锚定一买前中枢（ZG " + f4(pivDiv.ZG) + " / ZD " + f4(pivDiv.ZD) + "）：跌破 ZD 结构失效，目标看 ZG",
            broke_low: isNewLow,
            /* v1.60.413：二买的失效线是「一买低点」而不是二买自己的价——原文允许跌破（最弱二买），
               真失效要等一买低点被破。所以买区下沿必须带上这个价，否则区间会把合法买点挡在外面。 */
            base_low: round4(pens[i].low),
            m29_original_allow: m29Weak,
            div_area_ratio: (isNewLow && histArea(pens[i], hist, "down") > 0)
              ? round3(histArea(pullback, hist, "down") / histArea(pens[i], hist, "down")) : null,
            note: (_tUp2 ? "结构已是上涨趋势（最后两个中枢完全不重叠且上移），第 21 课「一个上涨趋势确定后，不可能再有第一类与第二类买点」，故只给类二买；" : "")
              + (function () {
                  const one = cands.filter(x => x.from_pen === i && x !== cands[cands.length - 1]
                    && (x.type === "一买候选" || x.type === "类一买候选"))[0];
                  return (one ? (one.type === "一买候选" ? "一买后" : "类一买后") : "背驰点之后");
                })()
                + "第一次次级别回调低点（" + f4(buyLow) + "）；【" + tier + "】"
              + (overlap3 ? "上破一买前中枢 " + f4(pivDiv.ZG) + " 后回抽最低 " + f4(pullback.low) + " 未触及中枢，"
                + (t2 === "二买观察" ? "形状像二买三买重合（原文 L1612-1616），但第一/二段在次级别尚未成走势，重合不成立，只算观察；"
                  : "二买与三买重合（原文 L1612-1616：一买与二买、一买与三买都不重合，只有这两种会重合），按原文是最强补进机会；") : "")
              + (crossedZero === true ? "一买至回调段之间 DIF 最高 " + f4(dMax) + "，已上 0 轴，合「第一次上 0 轴后回抽」；" : "")
              + (crossedZero === false ? "DIF 尚未上穿 0 轴，MACD 定律的「第一次上 0 轴」条件未满足，只算类二买；" : "")
              + (m29Weak ? "；跌破一买低点 " + f4(buyLow) + "，但回调段面积未小于一买段（无盘整背驰）：原文允许这种最弱二买，本版按原文输出并标弱，不再按旧 M29 静默拦掉；" : "")
              + "位置" + pt2.tag + "：" + pt2.text + "；" + thirdState
              + "；第一段" + s1t.tag + "：" + s1t.note + "；第二段" + s2t.tag + "：" + s2t.note });
          const _c2 = cands[cands.length - 1];
          const _lr2 = lowerReversalConfirm(lowerAnalysis, "多", pullback.end_date, pullback.low);
          _c2.second_lower = _lr2.status;
          _c2.second_lower_evidence = _lr2.evidence;
          _c2.bsp_original = _lr2.status;
          _c2.bsp_original_note = _lr2.note;
          _c2.bsp_state_original = bspSecondOriginalState(_lr2.status);
          _c2.note += "；次级别分型：" + _lr2.note;
        }
      }
    }
    if (div.dir === "up" && i + 2 < pens.length) {
      const downAfter = pens[i + 1], rally = pens[i + 2];
      if (downAfter.dir === "down" && rally.dir === "up") {
        const sellHigh = pens[i].high;
        // v1.60.382 原文回归：升破一卖高点本身合法（最弱二卖），无盘整背驰只是更弱，不能当二卖不存在
        const isNewHigh = rally.high >= sellHigh;
        const divWeakS = isNewHigh
          ? (histArea(rally, hist, "up") < histArea(pens[i], hist, "up") * macdRatio)
          : true;
        const m29WeakS = isNewHigh && !divWeakS;
        if (m29WeakS && !m29Original) {
          if (blockedSink) blockedSink.push({ type: "二卖候选", dir: "空", price: round4(rally.high), pen_idx: i + 2,
            date: rally.end_date, blocked_by: "divWeakS", original_allow: true,
            reason: "升破一卖高点 " + f4(sellHigh) + "，且反弹段相对一卖段无盘整背驰（旧 M29 镜像拦截口径；原文允许，m29Original=false 时复现）",
            sell_high: round4(sellHigh), rally_high: round4(rally.high),
            div_area_ratio: (histArea(pens[i], hist, "up") > 0
              ? round3(histArea(rally, hist, "up") / histArea(pens[i], hist, "up")) : null) });
        } else if (divWeakS || m29WeakS) {
          let tier = isNewHigh
            ? (divWeakS ? "最弱二卖·盘整背驰" : "最弱二卖·无盘整背驰（原文允许）")
            : "一般二卖";
          const priorWave = sellHigh - downAfter.low;
          const retrace = rally.high - downAfter.low;
          const pr = priorWave > 0 ? round3(Math.max(0, retrace) / priorWave) : null;
          /* v1.60.30 MACD 定律镜像：一卖后须「第一次下 0 轴后回抽确认」。 */
          const dMin = difMinBetween(pens[i].raw_end_idx, rally.raw_end_idx);
          const crossedZeroS = (dMin === null) ? null : (dMin < 0);
          /* v1.60.30 二卖与三卖重合：凌厉下破最后中枢，其下的反抽不触及该中枢。
             v1.60.54 镜像纠偏：取结束于一卖之前的最后中枢（上涨趋势的末中枢），不是全局最后中枢。 */
          const pivDivS = ap;
          const overlap3S = downAfter.low < pivDivS.ZD && rally.high < pivDivS.ZD;
          const ptS = posTier(rally.high, pivDivS, "一卖前上涨趋势的最后一个中枢");
          const p3S = pens[i + 3];
          /* v1.60.36 与二买对称：二卖后的第三段向下同样必须是完整走势类型（阿娇回复 L144-146 + 第 17 课原理二）。 */
          /* v1.60.52 镜像：二卖的「第二段次级别走势」是那段反弹，同样要求先成走势类型。 */
          /* v1.60.53 镜像：第一段（一卖后那段下跌）同样要先成次级别走势类型。 */
          const mt1S = minTrendOf(lowerAnalysis, pens[i].end_date, downAfter.end_date, true);
          const s1tS = seg2TrendTag(mt1S);
          const mt2S = minTrendOf(lowerAnalysis, downAfter.end_date, rally.end_date, true);
          const s2tS = seg2TrendTag(mt2S);
          const mt3S = (p3S && p3S.dir === "down") ? minTrendOf(lowerAnalysis, rally.end_date, p3S.end_date, true) : null;
          const thirdStateS = !p3S ? "未出现（仍在等待第三段向下）"
            : (p3S.dir !== "down" ? "已破坏（第三段非向下）"
              : (!mt3S ? "已出现（二卖成立）·无次级别数据，未校验最低走势类型"
                : ((ACTIVE_SEG_ORIGINAL ? ((mt3S.trend_segments_completed_n || 0) >= 1) : (mt3S.pivots >= 1))
                  ? (ACTIVE_SEG_ORIGINAL
                    ? "已出现（二卖成立·次级别已走完走势「" + (mt3S.trend_type || "盘整") + "」，含 " + mt3S.pivots + " 个" + (mt3S.pivot_kind === "seg" ? "段中枢" : "笔中枢") + "）"
                    : "已出现（二卖成立·次级别已成走势，含 " + mt3S.pivots + " 个" + (mt3S.pivot_kind === "seg" ? "段中枢" : "笔中枢") + "）")
                  : (mt3S.pivots >= 1
                    ? "已出现·走势未完成（次级别有 " + mt3S.pivots + " 个" + (mt3S.pivot_kind === "seg" ? "段中枢" : "笔中枢") + "，中枢序列尚未切出完成段）"
                    : "已出现·未达最低走势类型（次级别 " + mt3S.pens + " 笔、0 个" + (mt3S.pivot_kind === "seg" ? "段中枢" : "笔中枢") + "，按阿娇回复不足以定二卖）"))));
          if (overlap3S && s1tS.ok !== false && s2tS.ok !== false) tier = "二卖·三卖重合（最强）";
          else if (overlap3S) tier = "观察·重合不成立（两段未成走势，只有笔级别来回）";
          else if (crossedZeroS === false) tier += "·DIF未下0轴";
          const _tDn2 = trendDownAt(i);
          let t2S = (_tDn2 || (crossedZeroS === false && !overlap3S)) ? "类二卖候选" : "二卖候选";
          if (s1tS.ok === false || s2tS.ok === false) {
            t2S = "二卖观察";
            if (overlap3S) tier = "观察·重合不成立（两段未成走势，只有笔级别来回）";
          }
          cands.push({ type: t2S, dir: "空", price: round4(rally.high), tier: tier, pullback_ratio: pr, from_pen: i,
            trend_gate: !_tDn2,
            pullback_within_60pct: pr !== null && pr <= 0.60,
            pen_idx: i + 2, date: rally.end_date, is_current: (i + 2) >= pens.length - 2,
            macd_zero_cross: crossedZeroS, dif_min_after: (dMin === null ? null : round4(dMin)),
            bsp_overlap_3s: overlap3S, overlap_zd: round4(pivDivS.ZD),
            /* v1.60.643 镜像补齐：二买在 v1.60.316 就给了中枢锚（anchor_zg/zd/nn），二卖一直没给——
               真机真实数据（工行 / 上证指数 / 沪深300ETF）上，精度复核 c8 因此报「有价无锚」，
               卖点的止损/目标无法复算。锚定一卖前上涨趋势的最后一个中枢 pivDivS：
               升破 ZG 即结构失效，目标看 ZD，与二买 / 三卖口径完全对称。只补字段，不动判定。 */
            anchor_pivot_idx: (pivots.indexOf(pivDivS) >= 0 ? pivots.indexOf(pivDivS) : null),
            anchor_pivot_kind: (pivDivS.kind || "pen"),
            anchor_zg: round4(pivDivS.ZG),
            anchor_zd: round4(pivDivS.ZD),
            anchor_dd: (pivDivS.DD === undefined ? null : round4(pivDivS.DD)),
            anchor_gg: (pivDivS.GG === undefined ? null : round4(pivDivS.GG)),
            anchor_note: "锚定一卖前中枢（ZG " + f4(pivDivS.ZG) + " / ZD " + f4(pivDivS.ZD) + "）：升破 ZG 结构失效，目标看 ZD",
            pivot_pos: ptS.tag, pivot_pos_text: ptS.text, pivot_pos_label: "一卖前上涨趋势的最后一个中枢", third_wave: thirdStateS,
            seg1_trend: s1tS.tag, seg2_trend: s2tS.tag,
            /* v1.60.42 镜像：二卖判据原始量落盘 */
            broke_high: isNewHigh,
            /* v1.60.416 镜像：二卖的失效线是「一卖高点」而不是二卖自己的价——原文允许升破（最弱二卖），
               与二买 base_low 完全对称，买区/卖区三档标注要用到它。 */
            base_high: round4(pens[i].high),
            m29_original_allow: m29WeakS,
            div_area_ratio: (isNewHigh && histArea(pens[i], hist, "up") > 0)
              ? round3(histArea(rally, hist, "up") / histArea(pens[i], hist, "up")) : null,
            note: (_tDn2 ? "结构已是下跌趋势（最后两个中枢完全不重叠且下移），第 21 课一买/二买禁则的镜像——下跌趋势确定后不可能再有一类/二类卖点，故只给类二卖；" : "")
              + (function () {
                  const one = cands.filter(x => x.from_pen === i && x !== cands[cands.length - 1]
                    && (x.type === "一卖候选" || x.type === "类一卖候选"))[0];
                  return (one ? (one.type === "一卖候选" ? "一卖后" : "类一卖后") : "背驰点之后");
                })()
                + "第一次次级别反弹高点（" + f4(sellHigh) + "）；【" + tier + "】"
              + (overlap3S ? "下破一卖前中枢 " + f4(pivDivS.ZD) + " 后反抽最高 " + f4(rally.high) + " 未触及中枢，"
                + (t2S === "二卖观察" ? "形状像二卖三卖重合，但第一/二段在次级别尚未成走势，重合不成立，只算观察；"
                  : "二卖与三卖重合（原文 L1612-1616 的镜像）；") : "")
              + (crossedZeroS === true ? "一卖至反弹段之间 DIF 最低 " + f4(dMin) + "，已下 0 轴，合「第一次下 0 轴后回抽」；" : "")
              + (crossedZeroS === false ? "DIF 尚未下穿 0 轴，镜像条件未满足，只算类二卖；" : "")
              + (m29WeakS ? "；升破一卖高点 " + f4(sellHigh) + "，但反弹段面积未小于一卖段（无盘整背驰）：原文允许这种最弱二卖，本版按原文输出并标弱，不再按旧 M29 静默拦掉；" : "")
              + "位置" + ptS.tag + "：" + ptS.text + "；" + thirdStateS
              + "；第一段" + s1tS.tag + "：" + s1tS.note + "；第二段" + s2tS.tag + "：" + s2tS.note });
          const _c2s = cands[cands.length - 1];
          const _lr2s = lowerReversalConfirm(lowerAnalysis, "空", rally.end_date, rally.high);
          _c2s.second_lower = _lr2s.status;
          _c2s.second_lower_evidence = _lr2s.evidence;
          _c2s.bsp_original = _lr2s.status;
          _c2s.bsp_original_note = _lr2s.note;
          _c2s.bsp_state_original = bspSecondOriginalState(_lr2s.status);
          _c2s.note += "；次级别分型：" + _lr2s.note;
        }
      }
    }
  }
  /* v1.60.49 三买/三卖的口径一律回到原文（第 18 课 L1548-1549 / L4387-4388）：
     「一个次级别走势类型向上离开中枢，然后以一个次级别走势类型回试，其低点不跌破 ZG，则构成第三类买点；
       一个次级别走势类型向下离开中枢，然后以一个次级别走势类型回抽，其高点不升破 ZD，则构成第三类卖点。」
     三条：
     ①离开段必须是该中枢自己的离开段（own 段越出区间即 leaveIdx=seg_end），否则取其后的第一段。
     ②回试的边界是 ZG/ZD，不是中枢另一侧：三买要求 low ≥ ZG、三卖要求 high ≤ ZD。
       旧版用 low ≥ ZD（三卖 high ≤ ZG），等于「只要没跌进中枢就算三买」——回抽已进到 [ZD,ZG) 之内就不再是三买，
       那是中枢延伸（第 21 课：中枢延续时中枢之上不可能有买点）。v1.60.46 曾为「6.31 仅比 ZD 高 0.01」那一条改用收盘确认，
       但原文的事实判断是：高点升破 ZD 就不构成三卖，0.01 也是升破。收盘确认从此只用于「中枢延续」的状态判断，不再充当三买三卖的准入条件。
     ③回抽段尚未结束（是最后一个线段）只给观察态。 */
  for (let idx = 0; idx < pivots.length; idx++) {
    const z = pivots[idx];
    if (!segments || typeof z.seg_end !== "number") continue;
    const isLast = (idx === pivots.length - 1);
    const own = segments[z.seg_end];
    let leaveIdx = z.seg_end + 1;
    if (own && ((own.dir === "up" && own.high > z.ZG) || (own.dir === "down" && own.low < z.ZD))) leaveIdx = z.seg_end;
    const s1 = segments[leaveIdx];
    const s2 = segments[leaveIdx + 1];
    /* v1.60.238：回试/反抽的终点是「极值那一笔的终点」，不是整段的终点。
       原文第 18 课 L1548-1549 说的是「回试不破 ZG」/「反抽不升破 ZD」，回试/反抽在极值处就结束了；
       段可以在极值之后继续反向走很久。旧版把整段窗口交给次级别判定，
       真实数据（北汽蓝谷 日线+30 分钟，三卖 2023-01-11）里，段 14 高点 10.65 之后一路跌到 7.08，
       次级别净位移被算成「向下 1.10」，于是把有效反抽判成「不是向上反抽」。 */
    const extremeDateIn = function (seg, wantHigh) {
      let best = null, bestV = null;
      for (let k2 = seg.start_pen; k2 <= seg.end_pen; k2++) {
        const p2 = pens[k2];
        if (!p2) continue;
        const v2 = wantHigh ? p2.high : p2.low;
        if (bestV === null || (wantHigh ? v2 > bestV : v2 < bestV)) { bestV = v2; best = p2; }
      }
      return best && best.end_date ? best.end_date : seg.end_date;
    };
    const segCloseCnt = function (seg) {
      if (!closeArr || !pens[seg.start_pen] || !pens[seg.end_pen]) {
        return (seg.high >= z.ZD && seg.low <= z.ZG) ? 3 : 0;
      }
      const a = Math.max(0, pens[seg.start_pen].raw_start_idx);
      const b = Math.min(closeArr.length - 1, pens[seg.end_pen].raw_end_idx);
      let cnt = 0;
      for (let x = a; x <= b; x++) if (closeArr[x] >= z.ZD && closeArr[x] <= z.ZG) cnt += 1;
      return cnt;
    };
    if (!s1) {
      /* 中枢已经是最后一段、且该段没有独立越出区间：段级看不到"离开段"，
         但价格可能早已在中枢上/下方（收盘确认）。此时给位置观察，不硬说"仍在延伸"。 */
      const lc = lastClose;
      if (lc != null && lc > z.ZG) {
        cands.push({ type: "三买观察", dir: "多", price: null,
          note: "现价 " + f4(lc) + " 在中枢上沿 " + f4(z.ZG) + " 之上，但段级尚未形成独立离开段；等回抽不跌破 ZG 再确认",
          pen_idx: z.pen_end, date: (pens[z.pen_end] ? pens[z.pen_end].end_date : null), is_current: isLast, pivot_idx: idx });
      } else if (lc != null && lc < z.ZD) {
        cands.push({ type: "三卖观察", dir: "空", price: null,
          note: "现价 " + f4(lc) + " 在中枢下沿 " + f4(z.ZD) + " 之下，但段级尚未形成独立离开段；等反抽不站回 ZD 再确认",
          pen_idx: z.pen_end, date: (pens[z.pen_end] ? pens[z.pen_end].end_date : null), is_current: isLast, pivot_idx: idx });
      } else if (isLast) {
        cands.push({ type: "三买观察", dir: "多", price: null,
          note: "中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + " 仍在延伸，尚未向上离开", pen_idx: z.pen_end, date: (pens[z.pen_end] ? pens[z.pen_end].end_date : null), is_current: true, pivot_idx: idx });
      }
      continue;
    }
    if (s1.dir === "up" && s1.high > z.ZG) {
      /* 曾向上离开、但现价已跌破 ZD：走势已反转，再给"三买等回抽"是误导，
         按当前位置给三卖观察（600733 周线：seg4 曾涨到 9.68，现价 3.83 已在中枢下沿 5.92 之下）。 */
      if (lastClose != null && lastClose < z.ZD) {
        /* v1.60.50 原文 L1549：三卖要求「次级别走势类型向下离开中枢、再反抽不升破 ZD」。
           这里 s1 是向上的离开段，随后的现价跌破 ZD 只是收盘单点，没有向下的次级别离开段——
           把收盘破位当成三卖，与 v1.60.49 撤掉「收盘确认当准入」是同一个病根。
           按原文不构成三卖，改为中枢向下破坏的中性观察（等向下离开段出现再谈三卖）。 */
        cands.push({ type: "中枢破位观察", dir: "空", price: null,
          note: "曾上穿 中枢上沿 " + f4(z.ZG) + "（离开段 " + s1.start_date + "→" + s1.end_date + "、最高 " + f4(s1.high) + "），但现价 " + f4(lastClose) + " 已跌破 中枢下沿 " + f4(z.ZD) + "：中枢被向下破坏，但还没有向下的次级别离开段，按第 18 课 L1549 不构成三卖",
          pen_idx: s1.end_pen, date: s1.end_date, is_current: isLast, pivot_idx: idx,
          leave_high: s1.high, pivot_gap: round4(z.ZG - z.ZD) });
      } else if (!s2) {
        cands.push({ type: "三买观察", dir: "多", price: null,
          note: "已上穿 中枢上沿 " + f4(z.ZG) + "（离开段 " + s1.start_date + "→" + s1.end_date + "，最高 " + f4(s1.high) + "），回抽尚未出现；三买参考位 中枢上沿 " + f4(z.ZG),
          pen_idx: s1.end_pen, date: s1.end_date, is_current: isLast, retrace_seg: null, pivot_idx: idx, leave_high: s1.high, pivot_gap: round4(z.ZG - z.ZD) });
      } else if (s2.dir === "down" && s2.low >= z.ZG) {
        /* v1.60.49 原文 L1548：回试「其低点不跌破 ZG」才是三买。旧版 ≥ZD 会把「回抽已回到中枢内」也算成三买。 */
        const ended = (leaveIdx + 1) < segments.length - 1;
        const _inCnt = segCloseCnt(s2);
        const _c3b = { type: ended ? "三买候选" : "三买观察", dir: "多", price: round4(s2.low),
          note: "上穿 中枢上沿 " + f4(z.ZG) + " 后回试段最低 " + f4(s2.low) + "（" + s2.start_date + "→" + s2.end_date + "），低点未跌破 ZG、按第 18 课 L1548 构成三买；"
            + (ended ? "回试已结束" : "回试段尚未结束，暂不确认")
            + (_inCnt > 0 ? "（段内曾有 " + _inCnt + " 根收盘进到中枢区间内，三买只看低点是否跌破 ZG，不改判）" : ""),
          pen_idx: s2.end_pen, date: s2.end_date, is_current: isLast, retrace_seg: leaveIdx + 1, pivot_idx: idx,
          leave_high: s1.high, pivot_gap: round4(z.ZG - z.ZD) };
        /* v1.60.186 次级别确认：离开段/回试段各自要成走势类型，回试后不破低 */
        if (ended) {
          const _t3 = thirdLevelConfirm(lowerAnalysis, "多", [s1.start_date, s1.end_date], [s2.start_date, extremeDateIn(s2, false)], s2.low);
          _c3b.third_lower = _t3.status;
          _c3b.third_lower_evidence = _t3.evidence;
      /* v1.60.239：把离开段/回试段窗口落在候选上，5 分钟层才能说清「是没覆盖」而不是「日期缺失」 */
          _c3b.third_leave_win = [s1.start_date, s1.end_date];
          _c3b.third_ret_win = [s2.start_date, extremeDateIn(s2, false)];
          _c3b.bsp_original = _t3.status;
          _c3b.bsp_original_note = _t3.note;
          _c3b.bsp_state_original = bspThirdOriginalState(_t3.status);
          _c3b.note += "；次级别：" + _t3.note;
        }
        cands.push(_c3b);
      } else if (s2.dir === "down" && s2.low < z.ZG &&
                 s2.low > ((typeof z.DD === "number" ? z.DD : z.ZD) + 1e-9)) {
        /* v1.60.413 按参考文档 L60 补「类三买」：上穿 ZG 后回试段跌回了中枢区间（low < ZG），
           但最低点仍在 DD 之上——这不是标准三买（标准要求不回中枢），也不是失效（没破 DD）。
           旧版这条分支什么都不输出，所以全样本 60 份 CSV 里类三买一条都没有：
           不是行情里没有，是引擎没把它报出来。 */
        const _ddB = (typeof z.DD === "number" ? z.DD : z.ZD);
        const endedW = (leaveIdx + 1) < segments.length - 1;
        const _c3w = { type: endedW ? "类三买候选" : "类三买观察", dir: "多", price: round4(s2.low),
          note: "上穿 中枢上沿 " + f4(z.ZG) + " 后回试段最低 " + f4(s2.low) + "（" + s2.start_date + "→" + s2.end_date +
            "）已跌回中枢区间，但没跌破中枢最低点 DD " + f4(_ddB) + "：按参考文档 L60 属类三买，强度弱于标准三买" +
            (endedW ? "，回试已结束" : "，回试段尚未结束，暂不确认"),
          pen_idx: s2.end_pen, date: s2.end_date, is_current: isLast, retrace_seg: leaveIdx + 1, pivot_idx: idx,
          leave_high: s1.high, pivot_gap: round4(z.ZG - z.ZD), k3_weak: true };
        if (endedW) {
          const _t3w = thirdLevelConfirm(lowerAnalysis, "多", [s1.start_date, s1.end_date], [s2.start_date, extremeDateIn(s2, false)], s2.low);
          _c3w.third_lower = _t3w.status;
          _c3w.third_lower_evidence = _t3w.evidence;
          _c3w.third_leave_win = [s1.start_date, s1.end_date];
          _c3w.third_ret_win = [s2.start_date, extremeDateIn(s2, false)];
          _c3w.bsp_original = _t3w.status;
          _c3w.bsp_original_note = _t3w.note;
          _c3w.bsp_state_original = bspThirdOriginalState(_t3w.status);
          _c3w.note += "；次级别：" + _t3w.note;
        }
        cands.push(_c3w);
      }
    }
    if (s1.dir === "down" && s1.low < z.ZD) {
      if (!s2) {
        cands.push({ type: "三卖观察", dir: "空", price: null,
          note: "已下破 中枢下沿 " + f4(z.ZD) + "（离开段 " + s1.start_date + "→" + s1.end_date + "，最低 " + f4(s1.low) + "），反抽尚未出现；三卖参考位 中枢下沿 " + f4(z.ZD),
          pen_idx: s1.end_pen, date: s1.end_date, is_current: isLast, retrace_seg: null, pivot_idx: idx, leave_low: s1.low, pivot_gap: round4(z.ZG - z.ZD) });
      } else if (s2.dir === "up" && s2.high <= z.ZD) {
        /* v1.60.49 原文 L1549：反抽「其高点不升破 ZD」才是三卖。旧版 ≤ZG 会把「反抽已回到中枢内」也算成三卖。 */
        const ended = (leaveIdx + 1) < segments.length - 1;
        const _inCntS = segCloseCnt(s2);
        const _c3s = { type: ended ? "三卖候选" : "三卖观察", dir: "空", price: round4(s2.high),
          note: "下破 中枢下沿 " + f4(z.ZD) + " 后反抽段最高 " + f4(s2.high) + "（" + s2.start_date + "→" + s2.end_date + "），高点未升破 ZD、按第 18 课 L1549 构成三卖；"
            + (ended ? "反抽已结束" : "反抽段尚未结束，暂不确认")
            + (_inCntS > 0 ? "（段内曾有 " + _inCntS + " 根收盘进到中枢区间内，三卖只看高点是否升破 ZD，不改判）" : ""),
          pen_idx: s2.end_pen, date: s2.end_date, is_current: isLast, retrace_seg: leaveIdx + 1, pivot_idx: idx,
          leave_low: s1.low, pivot_gap: round4(z.ZG - z.ZD) };
        if (ended) {
          const _t3s = thirdLevelConfirm(lowerAnalysis, "空", [s1.start_date, s1.end_date], [s2.start_date, extremeDateIn(s2, true)], s2.high);
          _c3s.third_lower = _t3s.status;
          _c3s.third_lower_evidence = _t3s.evidence;
          _c3s.third_leave_win = [s1.start_date, s1.end_date];
          _c3s.third_ret_win = [s2.start_date, extremeDateIn(s2, true)];
          _c3s.bsp_original = _t3s.status;
          _c3s.bsp_original_note = _t3s.note;
          _c3s.bsp_state_original = bspThirdOriginalState(_t3s.status);
          _c3s.note += "；次级别：" + _t3s.note;
        }
        cands.push(_c3s);
      } else if (s2.dir === "up" && s2.high > z.ZD &&
                 s2.high < ((typeof z.GG === "number" ? z.GG : z.ZG) - 1e-9)) {
        /* v1.60.413 类三卖（L60 镜像）：下破 ZD 后反抽段升回中枢区间，但没升破中枢最高点 GG */
        const _ggS = (typeof z.GG === "number" ? z.GG : z.ZG);
        const endedWS = (leaveIdx + 1) < segments.length - 1;
        const _c3ws = { type: endedWS ? "类三卖候选" : "类三卖观察", dir: "空", price: round4(s2.high),
          note: "下破 中枢下沿 " + f4(z.ZD) + " 后反抽段最高 " + f4(s2.high) + "（" + s2.start_date + "→" + s2.end_date +
            "）已升回中枢区间，但没升破中枢最高点 GG " + f4(_ggS) + "：按参考文档 L60 属类三卖，强度弱于标准三卖" +
            (endedWS ? "，反抽已结束" : "，反抽段尚未结束，暂不确认"),
          pen_idx: s2.end_pen, date: s2.end_date, is_current: isLast, retrace_seg: leaveIdx + 1, pivot_idx: idx,
          leave_low: s1.low, pivot_gap: round4(z.ZG - z.ZD), k3_weak: true };
        if (endedWS) {
          const _t3ws = thirdLevelConfirm(lowerAnalysis, "空", [s1.start_date, s1.end_date], [s2.start_date, extremeDateIn(s2, true)], s2.high);
          _c3ws.third_lower = _t3ws.status;
          _c3ws.third_lower_evidence = _t3ws.evidence;
          _c3ws.third_leave_win = [s1.start_date, s1.end_date];
          _c3ws.third_ret_win = [s2.start_date, extremeDateIn(s2, true)];
          _c3ws.bsp_original = _t3ws.status;
          _c3ws.bsp_original_note = _t3ws.note;
          _c3ws.bsp_state_original = bspThirdOriginalState(_t3ws.status);
          _c3ws.note += "；次级别：" + _t3ws.note;
        }
        cands.push(_c3ws);
      }
    }
  }
  /* v1.60.64 原文第 33 课 L2963-2967：「一旦出现 6 段的延伸，加上形成中枢本身那三段，
     就构成更大级别的中枢了」——满 9 段后这中枢在本级别视角已是更大级别中枢，
     本级别的三买/三卖不该在它身上判（判出来的是上一级别中枢的离开与回抽）。
     只筛三买三卖：中枢破位观察是中性风险提示、不含买卖结论，保留（600733 周线 2021-01-22
     那条破位观察就挂在一座 upgraded 中枢上，砍掉会让风险提示消失）。
     二买/二卖不在此列——原文 L1608-1611：「第二类买点，不必然出现在中枢的上或下，可以在任何位置出现」，
     它的参照物是一买/一卖之后的第二段次级别走势低点，不是某座中枢的离开与回抽，
     所以中枢是否升级不构成二买二卖的门（只有三买三卖依赖「离开中枢」这条路）。
     v1.60.64 实测：8 样本候选 8→8，仅此门为原理闭合，无真实信号被改。 */
  for (let k = cands.length - 1; k >= 0; k--) {
    const c = cands[k];
    const zc = (c.pivot_idx === undefined || c.pivot_idx === null) ? null : pivots[c.pivot_idx];
    if (zc && zc.upgraded && /三买|三卖/.test(String(c.type || ""))) cands.splice(k, 1);
  }
  // v352.0 级别联立：区间套多级别确认（与 chan_core._lower_level_confirm 对齐）
  const selfWin = (div && div.b_pen !== null && div.c_pen !== null && div.b_pen < pens.length && div.c_pen < pens.length)
    ? [pens[div.b_pen].end_date, pens[div.c_pen].end_date] : null;
  /* v1.60.239：区间套只对时间不对价位是不够的。原文的区间套是「同一个转折点」的逐级放大，
     次级别背驰点必须落在本级别背驰段的同一个极值价位上；否则就会拿半年前另一个低点当本段的证据
     （真实数据：北汽蓝谷 日线 2023-05-09 低点 5.13，旧版引用的 30 分钟背驰是 2022-10-28 的 5.94）。 */
  const selfPx = (div && div.c_pen !== null && div.c_pen !== undefined && div.c_pen < pens.length)
    ? (div.dir === "down" ? pens[div.c_pen].low : pens[div.c_pen].high) : null;
  /* v1.60.60 候选边界补齐：三买/三卖/观察态此前只落 pivot_idx（中枢下标），没有 ZD/ZG/DD/GG。
     后果有两个：① 页面对「相对哪座中枢」说不出数值，用户只能靠 note 里的文字读；
     ② price 与边界的几何关系无从自检——三买要求 price ≥ ZG、三卖要求 price ≤ ZD，
     没有 anchor 就无法验证候选本身是否违反定义（例如 600733 日线三卖 5.89 到底对哪座中枢成立）。
     一买/一卖/类一买/类一卖已由 ap 落过 anchor_*，此处只在缺失时补，不覆盖。 */
  for (const c of cands) {
    const pi = (c.anchor_pivot_idx !== undefined && c.anchor_pivot_idx !== null)
      ? c.anchor_pivot_idx
      : ((c.pivot_idx === undefined || c.pivot_idx === null) ? null : c.pivot_idx);
    const z0 = (pi === null) ? null : pivots[pi];
    if (!z0) continue;
    if (c.anchor_zg === undefined || c.anchor_zg === null) {
      c.anchor_pivot_idx = pi;
      c.anchor_zg = round4(z0.ZG);
      c.anchor_zd = round4(z0.ZD);
      c.anchor_dd = round4(z0.DD === undefined || z0.DD === null ? z0.ZD : z0.DD);
      c.anchor_gg = round4(z0.GG === undefined || z0.GG === null ? z0.ZG : z0.GG);
    }
    /* v1.60.71 与 chan_core.py v357.7 对齐：anchor_pivot_px 旧版存的是中枢首笔索引（名实不符），
       拆成 pen（笔索引，可回笔序列核对）与 px（中枢中值价位，真正的价格锚）。
       只给一买/一卖/类一买/类一卖补——Python 侧也只在 _anc 里落这两个键，多补会造成反向差异。 */
    if (/^(一买|一卖|类一买|类一卖)/.test(String(c.type || ""))) {
      if (c.anchor_pivot_pen === undefined) c.anchor_pivot_pen = (z0.pen_start === undefined ? null : z0.pen_start);
      if (c.anchor_pivot_px === undefined) c.anchor_pivot_px = round4((z0.ZG + z0.ZD) / 2);
    }
  }
  for (const c of cands) {
    const _lc = lowerLevelConfirm(lowerAnalysis, c.dir || "多", selfWin, selfPx);
    c.lower_confirm = _lc.confirm;
    c.lower_evidence = _lc.evidence;
    /* v1.60.185 一买/一卖按原文补次级别确认：候选自己日期之后的次级别背驰+分型，不再借全局最后一条背驰 */
    if (/^(一买|一卖|类一买|类一卖)/.test(String(c.type || ""))) {
      const _pen = (c.pen_idx !== undefined && c.pen_idx !== null) ? pens[c.pen_idx] : null;
      const _date = c.date || (_pen && _pen.end_date) || null;
      const _bc = lowerBspConfirm(lowerAnalysis, c.dir || "多", _date);
      c.bsp_original = _bc.status;
      c.bsp_original_note = _bc.note;
      c.bsp_original_evidence = _bc.evidence;
      if (_bc.status === "invalidated") c.bsp_state_original = "invalidated_lower";
      else if (c.bsp_state === "invalidated") c.bsp_state_original = "invalidated";
      else if (_bc.status === "confirmed" && c.bsp_state === "confirmed") c.bsp_state_original = "confirmed";
      else if (_bc.status === "confirmed") c.bsp_state_original = "pending_local_fractal";
      else if (_bc.status === "no_lower") c.bsp_state_original = "unverified_no_lower";
      else if (_bc.status === "uncovered_before") c.bsp_state_original = "unverified_uncovered";
      /* v1.60.191：有覆盖但无同向背驰是「判据不成立」，不是「还在等」。
         旧版与 pending_no_reversal 一起塞 pending_lower，页面读成“待背驰确认”，与事实相反。 */
      else if (_bc.status === "no_divergence") c.bsp_state_original = "failed_lower";
      else if (_bc.status === "pending_no_reversal") c.bsp_state_original = "pending_lower";
      else c.bsp_state_original = "pending";
    }
  }
  /* v1.60.31 第 21 课 L1594-1597：三买/三卖成立后是「中枢新生（趋势）」还是「中枢扩张（更大级别中枢）」 */
  for (const c of cands) {
    if (c.pivot_idx === undefined) continue;
    /* v1.60.43：观察态同样要判中枢新生/扩张与"3买/3卖转2"，否则用户只看到"观察"却不知道后面会怎样 */
    if (!/^三[买卖](候选|观察)$/.test(c.type)) continue;
    const _z = pivots[c.pivot_idx];
    const _anchor = (_z && typeof _z.pen_end === "number" && pens[_z.pen_end] && typeof pens[_z.pen_end].raw_end_idx === "number")
      ? pens[_z.pen_end].raw_end_idx : null;
    /* v1.60.47 笔级「有没有离开过」：离开用极值判（走势离开中枢），重回才用收盘判（停留状态）——两者口径不同是合理的 */
    let _everLeft = null, _penAfter = null, _leftHigh = null, _leftLow = null;
    const _retrace = (typeof c.retrace_seg === "number" && segments)
      ? ((segments.length - 1 > c.retrace_seg) ? 1 : 0) : null;
    if (_z && typeof _z.pen_end === "number") {
      _penAfter = Math.max(0, pens.length - _z.pen_end - 1);
      if (_penAfter > 0) {
        _everLeft = false;
        let _hi = -Infinity, _lo = Infinity;
        for (let _k = _z.pen_end + 1; _k < pens.length; _k++) {
          const _p = pens[_k];
          if (typeof _p.high === "number" && _p.high > _hi) _hi = _p.high;
          if (typeof _p.low === "number" && _p.low < _lo) _lo = _p.low;
          if (c.dir === "多" ? _p.high > _z.ZG : _p.low < _z.ZD) _everLeft = true;
        }
        _leftHigh = isFinite(_hi) ? _hi : null;
        _leftLow = isFinite(_lo) ? _lo : null;
      }
    }
    c.after3 = thirdPointEvolution(pivots, c.pivot_idx, c.dir, lastClose, closeArr, _anchor, _everLeft, _penAfter, _leftHigh, _leftLow, _retrace);
    /* v1.60.37 回复判据：三买/三卖之后创不出新（高/低）且反向破位 → 该点已转成二（卖/买） */
    c.third_to_second = thirdFailToSecond(pens, c);
    /* v1.60.62 (A) 失效不自动反手：第 21 课讲完备性，三类买卖点各自独立成立，
       「一个点失效」不等于「反向点成立」——反手要求另见向下离开段 + 反抽不升破 ZD，不是把 dir 取反。 */
    if (c.after3 && c.after3.kind === "失效") {
      c.reversed_watch = {
        auto: false,
        label: (c.dir === "多" ? "三买失效·反手须独立三卖" : "三卖失效·反手须独立三买"),
        note: "原" + (c.dir === "多" ? "三买" : "三卖") + "已失效（后续中枢落在原中枢另一侧），但按第 21 课完备性不自动生成反向买卖点："
          + "反手需另见「" + (c.dir === "多" ? "向下离开段 + 反抽不升破 ZD" : "向上离开段 + 回试不跌破 ZG") + "」，此处只作观察"
      };
    }
    /* v1.60.62 (B) 离开段性质：原文 L4430-4438 讨论「次级别趋势离开、第二中枢不触及」是否三买，
       结论是可以算，条件为①后下低于前下/后上高于前上，或②高级别图上成段。本引擎离开段即线段，②恒满足，
       所以趋势型离开照样给三买；但必须把「段内有无次级别中枢」公开。 */
    if (typeof c.retrace_seg === "number" && segments && segments[c.retrace_seg - 1]) {
      const _lv0 = segments[c.retrace_seg - 1];
      let _nIn = 0;
      if (typeof _lv0.start_pen === "number" && typeof _lv0.end_pen === "number") {
        for (const _z2 of pivots) if (_z2.pen_start >= _lv0.start_pen && _z2.pen_end <= _lv0.end_pen) _nIn += 1;
      }
      c.leave_pivots = _nIn;
      c.leave_kind = _nIn >= 1 ? "trend" : "segment";
      c.leave_rule = "原文 L4430-4438：趋势型离开仍算三买（①后下低于前下/后上高于前上，或②高级别成段；本引擎离开段即线段，②恒满足）";
    }
  }
  // v355.0 与 Python v349 对齐：统一补时间戳。只给价格不给时间，同一只票同时冒三买和三卖时，
  // 用户根本分不清哪一个是当下的信号、哪一个是几个月前的历史——给了价格却没说哪个能操作。
  for (const c of cands) {
    if (c.price === null || c.price === undefined) continue;
    /* v1.60.21：候选已经量化到具体笔（pen_idx = 离开/回抽段末笔）时直接用它的日期，
       不再按价格反查——旧版 6.31/5.25 这类价格会撞到无关笔：600733 日线一条 2023 年的三卖
       被匹配到 2026-11-20 那根 low=5.25，还被标成 is_current=true。 */
    if (typeof c.pen_idx === "number" && pens[c.pen_idx]) {
      c.date = c.date || pens[c.pen_idx].end_date;
      if (c.is_current === undefined) c.is_current = c.pen_idx >= pens.length - 2;
      continue;
    }
    for (let k = pens.length - 1; k >= 0; k--) {
      const p = pens[k];
      if (c.price === round4(p.high) || c.price === round4(p.low)) {
        c.pen_idx = k;
        c.date = p.end_date;
        c.is_current = k >= pens.length - 2;
        break;
      }
    }
  }
  /* v1.60.223：is_current 此前只表示「笔序号靠近末尾」，不代表「信号还值得当下操作」。
     601398 周线三买 6.85 而现价 9.00（+31%）、日线三买锚 4.81 而现价 9.00（+87%）、
     600733/00700 三卖锚在上方 48%/28% 处，却都还带 is_current=true，3号与级别联立会把
     几个月前已经走完的信号当成「当下买/卖」。这里按「信号价（观察态用 ZG/ZD）到现价」的
     偏离做新鲜度闸：超过 8% 即降为历史候选，保留 stale_from_current 与偏离幅度，不再冒充当下。 */
  const _FRESH_BAND = 0.08;
  for (const c of cands) {
    if (!c.is_current || lastClose === null || lastClose === undefined) continue;
    const t = String(c.type || "");
    const isBuy = /买/.test(t) && !/卖/.test(t);
    const isSell = /卖/.test(t) && !/买/.test(t);
    if (!isBuy && !isSell) continue;
    const ref = isBuy ? (c.price !== null && c.price !== undefined ? c.price : c.anchor_zg)
                      : (c.price !== null && c.price !== undefined ? c.price : c.anchor_zd);
    if (ref === null || ref === undefined || !isFinite(ref) || ref <= 0) continue;
    const gap = isBuy ? (lastClose - ref) / ref : (ref - lastClose) / ref;
    /* v1.60.256：原文第 18 课的失效条件是「防守位（回试低点 / 反抽高点）被破」，
       与距现价几个百分点无关。原实现把 8% 新鲜度闸放在最前面，实测 tools/_live/hk_day.csv
       的一买价 375.2 之后已有笔跌到 357（偏离仅 -4.85%），只因不到 8% 就仍标「当下」，
       被 v223 中心-买点审计判 BUY_BELOW_ZD 失效。这里让防守位先行判定，8% 只作兜底。 */
    const _brokeAhead = (() => {
      /* 最后一根裸 K 还没成笔时也要算：_live/hk_day.csv 的 357 就落在未成笔的那根上 */
      if (isFinite(lastClose) && (isBuy ? (lastClose < ref - 1e-9) : (lastClose > ref + 1e-9))) return true;
      const _i = (typeof c.pen_idx === "number" && pens[c.pen_idx]) ? c.pen_idx : (pens.length - 1);
      for (let _k = _i + 1; _k < pens.length; _k++) {
        const _p = pens[_k];
        if (isBuy ? (_p.low < ref - 1e-9) : (_p.high > ref + 1e-9)) return true;
      }
      return false;
    })();
    if (Math.abs(gap) > _FRESH_BAND || _brokeAhead) {
      c.is_current = false;
      c.stale_from_current = true;
      /* v1.60.241：降级理由先取结构证据，取不到才承认是价格距离。
         原文第 18 课把回试低点（反抽高点）当防守位，破了就是 invalidated；
         原文第 17/20 课走势类型由中枢划分，锚定中枢之后已起新中枢就是 run_past。
         两条都证不出来时，8% 只能算显示层的兜底，不许写成原文判据。 */
      const _pi = (typeof c.pen_idx === "number" && pens[c.pen_idx]) ? c.pen_idx : (pens.length - 1);
      let _broke = false, _brokeByClose = false;
      for (let _k = _pi + 1; _k < pens.length; _k++) {
        const _p = pens[_k];
        if (isBuy ? (_p.low < ref - 1e-9) : (_p.high > ref + 1e-9)) { _broke = true; break; }
      }
      /* 笔还没成，但最后一根收盘已经破位，同样按第 18 课判失效（理由要写明是收盘破，不能写成「有笔跌破」） */
      if (!_broke && isFinite(lastClose) && (isBuy ? (lastClose < ref - 1e-9) : (lastClose > ref + 1e-9))) {
        _broke = true; _brokeByClose = true;
      }
      const _everLeft = !!(c.after3 && c.after3.ever_left === true);
      let _basis, _kind;
      if (_broke) {
        _kind = "invalidated";
        _basis = "结构：该点之后" + (_brokeByClose ? ("最后一根收盘" + (isBuy ? "低于" : "高于")) : ("有笔" + (isBuy ? "跌破" : "升破")))
          + " " + round4(ref) + "（第 18 课防守位被破）";
      } else if (_everLeft) {
        _kind = "run_past";
        _basis = "结构：锚定中枢之后已起新中枢，该段走势已走完（第 17/20 课走势类型由中枢划分）";
      } else {
        _kind = gap > 0 ? "run_past" : "invalidated";
        _basis = "价格距离 " + Math.round(gap * 1000) / 10 + "%（非原文判据，只作显示降级：结构上没有新的中枢、防守位也没被破）";
      }
      c.stale_kind = _kind;
      c.stale_basis = _basis;
      c.stale_gap_pct = Math.round(gap * 1000) / 10;
      c.stale_note = "信号价 " + round4(ref) + " 距现价 " + round4(lastClose) + " 偏离 "
        + c.stale_gap_pct + "%；" + _basis + "，"
        + (_kind === "invalidated" ? "该信号已被反向突破" : "该信号已走完") + "，不再算当下";
    }
  }
  /* v1.60.242 观察态补可算的参照价：实测 80 份真实行情（50 份有候选）、208 条候选里有 96 条 price=null，
     页面只能显示「—」，看不出离锚位（三买的 ZG / 三卖的 ZD）还有多远。
     这里只补参照：ref_price 取最后一根真实收盘，dist_pct 是现价相对锚位的百分比，
     都标「参照价，不是买卖点价」，不参与判定、不参与排序。 */
  for (const c of cands) {
    if (c.price !== null && c.price !== undefined) continue;
    if (lastClose === null || lastClose === undefined) continue;
    const _t = String(c.type || "");
    const _isBuy = /买/.test(_t);
    const _anch = _isBuy ? c.anchor_zg : c.anchor_zd;
    c.ref_price = round4(lastClose);
    c.ref_basis = "最后一根收盘（参照价，不是买卖点价）";
    if (_anch !== null && _anch !== undefined && isFinite(_anch) && Number(_anch) > 0) {
      c.ref_anchor = round4(_anch);
      c.dist_pct = Math.round((_isBuy ? (lastClose - _anch) : (_anch - lastClose)) / Number(_anch) * 1000) / 10;
      c.dist_note = "现价 " + round4(lastClose) + " 相对" + (_isBuy ? "中枢上沿 ZG=" : "中枢下沿 ZD=") + round4(_anch)
        + " 为 " + (c.dist_pct >= 0 ? "+" : "") + c.dist_pct + "%";
    }
  }

  /* v1.60.62 候选排序：第 21 课完备性给了先后——一买/一卖最前，二买/二卖次之，三买/三卖最末
     （原文 L1551-1553：三买比一、二类后知后觉）；同类先看背驰同侧（side_dominant），再看是否当下，
     最后日期倒序。旧版不排序，输出顺序等于构造顺序，第一条可能是几个月前已被否掉的候选。 */
  /* v1.60.230 背驰口径写到候选上（原文第 17 课：盘整背驰只产生第二类买卖点，一类必须来自趋势背驰）。
     此前候选只有 from_pen，页面上看不出这条候选派生自趋势背驰还是盘整背驰，
     也没法在导出数据里复核「盘整不应出一类」。这里按同源背驰笔补三个字段，判决逻辑不变。 */
  (function stampDivMeta() {
    if (!div) return;
    const scope = div.scope || null;
    const kind = (String(scope || "").indexOf("趋势") === 0) ? "trend" : "consolidation";
    for (const c of cands) {
      if (c.from_pen !== div.c_pen) continue;
      c.div_scope = scope;
      c.div_scope_kind = kind;
      c.div_basis = div.basis || null;
      c.div_weakened = div.weakened === true;
    }
  })();
  let out = cands;
  /* v1.60.383：三买同样按防狼术双线判据。只有 DIF 与 DEA 同时在 0 轴下才过滤三买；
     跨轴混合（只 DIF<0 或只 DEA<0）不封多，与 positionPlanOf/currentStructure 同源。 */
  const _candGate = wolfGateOf(difLast, deaLast);
  if (_candGate.block) {
    out = cands.filter(c => !(c.dir === "多" && c.type.indexOf("三买") === 0));
  }
  /* v1.60.229 锚定过滤：二类的前提是「一类已经成立」。
     实测中国平安 2020-01-20、北汽蓝谷 2024-11-11 两处真实段级背驰：一卖门没过（背驰笔没收在中枢之上），
     二卖/类二卖却照常输出，文案还引用一个并不存在的一卖——结论与证据对不上。
     规则：同源（from_pen 相同）找不到一类的二类，一律撤下，记进 bsp_suppressed 说清原因。 */
  (function anchorFilter() {
    /* v1.60.230 关键更正：锚定要求只对趋势背驰成立。
       原文第 17 课：盘整背驰只产生第二类买卖点——它本来就没有一类点可锚，
       按 v229 的统一过滤会把合法的盘整二类全部撤掉（实测把汇金/指数级别盘整段二卖误撤空）。
       趋势背驰才要求「二类必有一类做锚」，盘整背驰的二类直接放行并标 anchor="consolidation_only"。 */
    const _trendCtx = !div || String(div.scope || "").indexOf("趋势") === 0;
    const oneOf = (pen, up) => out.some(x => x.from_pen === pen && !/^二|^类二/.test(x.type)
      && (up ? (x.type === "一买候选" || x.type === "类一买候选") : (x.type === "一卖候选" || x.type === "类一卖候选")));
    const kept = [], gone = [];
    for (const c of out) {
      const twoBuy = /^二买|^类二买/.test(c.type);
      const twoSell = /^二卖|^类二卖/.test(c.type);
      if (_trendCtx && (twoBuy || twoSell) && c.from_pen !== undefined && !oneOf(c.from_pen, twoBuy)) {
        gone.push({ type: c.type, date: c.date, price: c.price, from_pen: c.from_pen, div_scope: c.div_scope || null,
          reason: (twoBuy ? "一买" : "一卖") + "未成立（背驰笔没有" + (twoBuy ? "收在中枢下方" : "收在中枢上方")
            + "），" + (twoBuy ? "二买" : "二卖") + "失去锚点，已撤下" });
        continue;
      }
      if (!_trendCtx && (twoBuy || twoSell)) c.anchor = "consolidation_only";
      kept.push(c);
    }
    out.length = 0;
    for (const c of kept) out.push(c);
    out.__suppressed = gone;
  })();

  /* v1.60.233 持仓链（原文第 29 课）：「在一、二类买点先买了，然后观察第三类买点是否出现，
     出现就继续持有，否则就可以抛出。」此前三类独立判定，页面看不出这条二类是「已经该继续持有」
     还是「早就该抛」。这里只补顺序证据，不改任何买卖点判定：
       ① 一类 → 二类：同源（from_pen 相同）且同向；
       ② 二类 → 三类：同向、日期在其之后最早的一处（候选与观察都算，类型里自带「观察」字样）；
       ③ 至数据末端仍无三类：按原文「否则就可以抛出」，state=未见 并写明数据末端。 */
  (function stampPositionChain() {
    const dataEnd = pens[pens.length - 1].end_date;
    const isOne = t => /^一买|^类一买|^一卖|^类一卖/.test(t);
    const isTwo = t => /^二买|^类二买|^二卖|^类二卖/.test(t);
    const sideOf = c => (c.dir === "多" ? "买" : "卖");
    /* 三类「观察」态 price 是 null（还没回试完），不能直接 f4 ；f4(null) 会抛 toFixed */
    const fp = v => (v === null || v === undefined) ? "待确认" : f4(v);
    for (const c of out) {
      const t = c.type || "";
      if (isOne(t)) {
        const two = out.find(x => isTwo(x.type) && x.dir === c.dir
          && c.from_pen !== undefined && x.from_pen === c.from_pen
          && String(x.date || "") >= String(c.date || ""));
        c.chain_second = two ? { type: two.type, date: two.date, price: two.price } : null;
      }
      if (isTwo(t)) {
        /* 链的右界一：反向一类（= 这段走势结束）。第 29 课的「观察第三类买点」说的是
           一、二类买点之后的同一段走势；多年后另一段里的三类不算同一条链。
           链的右界二（M28）：第三类买卖点只针对「最近的那个中枢」，所以三类必须落在
           这条二类之后的第一座中枢上；否则就是另一座中枢的三类，不能拿来说「继续持有」。 */
        const pIdx = (typeof c.pen_idx === "number") ? c.pen_idx : null;
        /* 二类坐在哪座中枢上：pen_start <= 二类笔 的最后一座；三类允许落在它自己这座
           （离开中枢后的反抽）或紧随其后的新中枢（中枢新生）。这两座之外的三类都是另一段行情。 */
        let pivotOfTwo = -1;
        if (pIdx !== null) {
          for (let i = 0; i < pivots.length; i++) if (pivots[i].pen_start <= pIdx) pivotOfTwo = i; else break;
        }
        const nextPivot = pivotOfTwo;
        const opp = out.filter(x => isOne(x.type) && x.dir !== c.dir
          && String(x.date || "") > String(c.date || ""))
          .sort((a, b) => String(a.date).localeCompare(String(b.date)))[0];
        const bound = opp ? String(opp.date) : null;
        const thirds = out.filter(x => (x.type || "").indexOf("三" + sideOf(c)) === 0
          && String(x.date || "") > String(c.date || "")
          && (bound === null || String(x.date) < bound))
          .sort((a, b) => String(a.date).localeCompare(String(b.date)));
        const allowed = (nextPivot >= 0) ? [nextPivot, nextPivot + 1] : [];
        const same = (allowed.length) ? thirds.filter(x => allowed.indexOf(x.pivot_idx) >= 0)[0] : null;
        const other = thirds.filter(x => !same || x !== same)[0] || null;
        const wObs = !!same && (String(same.type).indexOf("观察") >= 0 || same.price === null || same.price === undefined);
        c.chain_third = same
          ? { state: (wObs ? "观察" : "出现"), type: same.type, date: same.date, price: same.price, pivot_idx: same.pivot_idx,
              note: "二" + sideOf(c) + "之后第 " + (same.pivot_idx + 1) + " 座中枢（ZD " + f4(pivots[same.pivot_idx].ZD) + "~ZG " + f4(pivots[same.pivot_idx].ZG)
                + "）在 " + same.date + " 走出" + same.type + " " + fp(same.price) + "，按第 29 课「出现就继续持有」" }
          : (other
            ? { state: "异中枢", type: other.type, date: other.date, price: other.price, pivot_idx: other.pivot_idx,
                note: "二" + sideOf(c) + "所在中枢与紧随其后的中枢（第 " + (allowed.map(i => (i + 1)).join("、")) + " 座）都未走出三" + sideOf(c)
                  + "；后于 " + other.date + " 出现的" + other.type + "属于第 " + (other.pivot_idx + 1) + " 座中枢（M28：三类只针对最近中枢），不算这条持仓链" }
            : (opp
              ? { state: "已断", type: opp.type, date: opp.date, price: opp.price,
                  note: "二" + sideOf(c) + "之后先出现" + opp.type + " " + fp(opp.price) + "@" + opp.date
                    + "，这段走势已结束，其间未走出三" + sideOf(c) + "：按第 29 课「不出现就可以抛出」" }
              : { state: "未见", data_end: dataEnd,
                  note: "至数据末端 " + dataEnd + " 仍未出现三" + sideOf(c) + "，按第 29 课「不出现就可以抛出」" }));
      }
    }
    /* v1.60.243 跨度事实：原文第 29 课的持仓链没有时间上限，这里只把「二类 → 三类」的日历天数
       算出来披露（平安银行实测二卖 2025-03 → 三卖 2029 不存在，另有二卖 2020 → 三卖 2024 跨 4.5 年），
       不作为降级或否决的依据——不设自造时间阈值。 */
    const dayDiff = function (a, b) {
      const pa = Date.parse(String(a || "").replace(" ", "T"));
      const pb = Date.parse(String(b || "").replace(" ", "T"));
      if (!isFinite(pa) || !isFinite(pb)) return null;
      return Math.round((pb - pa) / 86400000);
    };
    for (const c of out) {
      if (c.chain_second && c.chain_second.date) c.chain_second.days = dayDiff(c.date, c.chain_second.date);
      if (c.chain_third && c.chain_third.date) {
        c.chain_third.days = dayDiff(c.date, c.chain_third.date);
        if (c.chain_third.days !== null) {
          c.chain_third.span_note = "距二" + sideOf(c) + " " + c.chain_third.days + " 天（自然日；原文无时间上限，仅披露）";
        }
      }
    }
    const twos = out.filter(x => isTwo(x.type));
    out.__chain = {
      data_end: dataEnd,
      one_total: out.filter(x => isOne(x.type)).length,
      two_total: twos.length,
      two_with_third: twos.filter(x => x.chain_third && x.chain_third.state === "出现").length,
      two_without_third: twos.filter(x => x.chain_third && x.chain_third.state === "未见").length,
      two_broken: twos.filter(x => x.chain_third && x.chain_third.state === "已断").length,
      two_other_pivot: twos.filter(x => x.chain_third && x.chain_third.state === "异中枢").length,
      two_third_observed: twos.filter(x => x.chain_third && x.chain_third.state === "观察").length,
      span_max_days: Math.max.apply(null, [0].concat(twos.map(x => (x.chain_third && typeof x.chain_third.days === "number") ? x.chain_third.days : 0))),
      note: "一买/一卖之后是否走出二类、二类之后是否走出三类，按原文第 29 课持仓链核对；只按日期先后匹配，不跨方向、不跨中枢猜"
    };
  })();

  const _rankOf = function (c) {
    const t = c.type || "";
    /* 观察态必须先判：'三卖观察' 也以 '三卖' 开头，按前缀先匹配类型会把观察态混进候选里
       （v1.60.62 第一版就是这样，hk_day 的三卖观察排到了三卖候选前面）。 */
    if (t.indexOf("观察") >= 0) return 4;
    if (t.indexOf("类一") === 0 || t.indexOf("类二") === 0) return 3;
    if (t.indexOf("一买") === 0 || t.indexOf("一卖") === 0) return 0;
    if (t.indexOf("二买") === 0 || t.indexOf("二卖") === 0) return 1;
    if (t.indexOf("三买") === 0 || t.indexOf("三卖") === 0) return 2;
    return 4;
  };
  out.sort(function (a, b) {
    const ra = _rankOf(a), rb = _rankOf(b);
    if (ra !== rb) return ra - rb;
    const da = a.side_dominant ? 0 : 1, db = b.side_dominant ? 0 : 1;
    if (da !== db) return da - db;
    const ca = a.is_current ? 0 : 1, cb = b.is_current ? 0 : 1;
    if (ca !== cb) return ca - cb;
    return String(b.date || "").localeCompare(String(a.date || ""));
  });
  return out;
}

/* ---------------- v1.60.234 原文第 7 条：围绕中枢的操作原则 ----------------
   原文（references/chan-buy-sell-points.md §3.5「围绕中枢的操作原则」）：
     ① 每次向下离开中枢，只要出现底背驰就可以介入；
     ② 回拉出现顶背驰的位置若不能超越前面向上离开的顶背驰高点 → 必须走；超越也可以走；
     ③ 次级别回抽不重回中枢 = 三买出现 → 买回来；底背驰开始的次级别回拉不能重回中枢 = 三卖出现 → 必须走；
     ④ 宁愿卖错，绝对不能买错。
   本函数只做结构复算，不设任何数值阈值：向下/向上离开段取「中枢后第一笔越过 ZD/ZG 的笔」，
   背驰取笔级背驰候选里 c_pen 与方向都对得上的那一条（weakened 为引擎既有判据），
   三买/三卖取同座中枢上已成立的候选（candidate.pivot_idx 对上）。 */
function pivotOpsOf(pens, pivots, divs0, cands) {
  const items = [], pulls = [];
  const divs = (divs0 || []).filter(function (d) { return d && d.weakened; });
  if (!pivots || !pivots.length || !pens || !pens.length) {
    return { items: items, pulls: pulls, counts: { pivots: 0, down_ok: 0, down_no: 0, third_buy: 0, third_sell: 0, pull_must_exit: 0, pull_may_hold: 0 }, note: "无中枢或无笔，第 7 条无从复算" };
  }
  const f4 = function (v) { return (v === null || v === undefined) ? "—" : Number(v).toFixed(4); };
  const divIn = function (lo, hi, dir) {
    const hit = [];
    for (let k = 0; k < divs.length; k++) {
      const d = divs[k];
      if (d.dir === dir && d.c_pen >= lo && d.c_pen <= hi) hit.push(d);
    }
    hit.sort(function (a, b) { return a.c_pen - b.c_pen; });
    return hit;
  };
  for (let k = 0; k < pivots.length; k++) {
    const p = pivots[k];
    const e = p.pen_end;
    const nx = pivots[k + 1] ? pivots[k + 1].pen_start : pens.length - 1;
    const hi = Math.max(e, Math.min(pens.length - 1, nx));
    const item = { idx: k, ZD: round4(p.ZD), ZG: round4(p.ZG), start_date: p.start_date || null, end_date: p.end_date || null, count: p.count, window: [e + 1, hi], down_leave: null, third: null };
    /* ① 向下离开中枢：窗口内第一笔跌破 ZD 的向下笔；窗口内出现底背驰即可介入 */
    let dl = -1;
    for (let i = e + 1; i <= hi; i++) { if (pens[i].dir === "down" && pens[i].low < p.ZD) { dl = i; break; } }
    if (dl >= 0) {
      const ds = divIn(dl, hi, "down");
      const d = ds.length ? ds[0] : null;
      item.down_leave = {
        pen: dl, date: pens[dl].end_date || null, low: round4(pens[dl].low),
        state: d ? "可介入" : "不介入",
        div_pen: d ? d.c_pen : null, div_date: d ? ((pens[d.c_pen] || {}).end_date || null) : null,
        basis: d ? ("向下离开段出现底背驰（第 " + (d.c_pen + 1) + " 笔收在 " + (pens[d.c_pen] || {}).end_date + "，面积 b=" + d.area_b + " / c=" + d.area_c + "，" + String(d.scope || "").replace("（候选）", "") + "），按第 7 条①可介入") : "向下离开段窗口内未见底背驰，按第 7 条①不介入"
      };
    }
    /* ③ 回抽不重回中枢：三买=买回来，三卖=必须走（同座中枢上已成立的候选） */
    const tb = (cands || []).filter(function (c) { return c && c.pivot_idx === k && /^三买|^类三买/.test(String(c.type || "")) && String(c.type || "").indexOf("观察") < 0; });
    const ts = (cands || []).filter(function (c) { return c && c.pivot_idx === k && /^三卖|^类三卖/.test(String(c.type || "")) && String(c.type || "").indexOf("观察") < 0; });
    if (tb.length || ts.length) {
      item.third = {
        buy: tb.length ? { type: tb[0].type, price: tb[0].price, date: tb[0].date || null, basis: "回抽未重回中枢，按第 7 条③买回来" } : null,
        sell: ts.length ? { type: ts[0].type, price: ts[0].price, date: ts[0].date || null, basis: "反抽未重回中枢，按第 7 条③必须走" } : null
      };
    }
    items.push(item);
  }
  /* ② 回拉顶背驰：相邻两次「向上离开段的顶背驰」高点比较。
       原文句子是「回拉出现顶背驰的位置若不能超越前面向上离开的顶背驰高点 → 必须走」，
       主语是相邻两次顶背驰，不是同一座中枢内部；因此按全序列相邻配对，不塞进中枢窗口。 */
  const ups = divs.filter(function (d) { return d.dir === "up"; }).sort(function (a, b) { return a.c_pen - b.c_pen; });
  for (let i = 1; i < ups.length; i++) {
    const d1 = ups[i - 1], d2 = ups[i];
    if (d1.c_pen === d2.c_pen) continue;
    const H1 = pens[d1.c_pen].high, H2 = pens[d2.c_pen].high;
    pulls.push({
      prev_pen: d1.c_pen, prev_date: pens[d1.c_pen].end_date || null, prev_high: round4(H1),
      pull_pen: d2.c_pen, pull_date: pens[d2.c_pen].end_date || null, pull_high: round4(H2),
      state: (H2 <= H1) ? "必须走" : "可走可留",
      basis: (H2 <= H1)
        ? ("回拉顶背驰高点 " + f4(H2) + "（" + pens[d2.c_pen].end_date + "）未超越前向上离开顶背驰高点 " + f4(H1) + "（" + pens[d1.c_pen].end_date + "），按第 7 条②必须走")
        : ("回拉顶背驰高点 " + f4(H2) + "（" + pens[d2.c_pen].end_date + "）已超越前向上离开顶背驰高点 " + f4(H1) + "（" + pens[d1.c_pen].end_date + "），按第 7 条②可走（超越也可以走）")
    });
  }
  const counts = {
    pivots: items.length,
    down_ok: items.filter(function (x) { return x.down_leave && x.down_leave.state === "可介入"; }).length,
    down_no: items.filter(function (x) { return x.down_leave && x.down_leave.state === "不介入"; }).length,
    third_buy: items.filter(function (x) { return x.third && x.third.buy; }).length,
    third_sell: items.filter(function (x) { return x.third && x.third.sell; }).length,
    pull_must_exit: pulls.filter(function (x) { return x.state === "必须走"; }).length,
    pull_may_hold: pulls.filter(function (x) { return x.state === "可走可留"; }).length
  };
  return {
    items: items, pulls: pulls, counts: counts,
    basis: "段口径背驰候选（本级别主口径）+ 同座中枢上已成立的三买/三卖；①②的离开段窗口=中枢结束到下一座中枢开始",
    discipline: "宁愿卖错，绝对不能买错（原文第 7 条④）",
    note: "第 7 条只复算四件事：向下离开有底背驰=可介入、回拉顶背驰未过前高=必须走、回抽不重回中枢=三买买回/三卖走；不改任何买卖点类型"
  };
}

/* ---------------- v1.60.234 原文「买二卖一铁律」 ----------------
   原文（§3.6）：买的时候一般最好在第二个买点，而卖尽量在第一个卖点。
   这里只做“本轮数据里该听哪一条”的核对，不改变候选类型与排序。 */
function buySellLawOf(cands) {
  /* v1.60.234 修：观察态不能当答案。实测 sh601398_live_week 日线只有「三买观察」，
     旧版照样输出「买看 三买观察 …」，等于把还没走完的观察态写成该买的点。
     原文的买点是要能出手的位置，观察态按既定口径只算证据、不算点。 */
  /* v1.60.366：候选若原文条件未验证（未接次级别 / 无次级别数据），同样不能当出手答案。
     v234 只挡了「观察」字样，挡不住类型写成「一买候选 / 二买候选」但 bsp_state_original=unverified 的点。 */
  const unver = function (c) {
    const so = String(c.bsp_state_original || ""), ls = String(c.lower_state || "");
    return so.indexOf("unverified") === 0 || so === "no_lower" || ls === "unverified" || ls === "no_lower";
  };
  const ok = (cands || []).filter(function (c) {
    return c && c.price !== null && c.price !== undefined && String(c.type || "").indexOf("观察") < 0 && !unver(c);
  });
  const watched = (cands || []).filter(function (c) {
    return c && (String(c.type || "").indexOf("观察") >= 0 || unver(c));
  });
  const pick = function (re) { for (let i = 0; i < ok.length; i++) { if (re.test(String(ok[i].type || ""))) return ok[i]; } return null; };
  const twoBuy = pick(/^二买|^类二买/);
  const threeBuy = pick(/^三买|^类三买/);
  const oneBuy = pick(/^一买|^类一买/);
  const oneSell = pick(/^一卖|^类一卖/);
  const twoSell = pick(/^二卖|^类二卖/);
  const b = twoBuy || threeBuy || oneBuy;
  const s = oneSell || twoSell;
  const shop = function (c) { return c ? { type: c.type, price: c.price, date: c.date || null } : null; };
  const notes = [];
  if (b) {
    if (b === twoBuy) notes.push("买点：本轮有二类（" + b.type + " " + b.price + "），按原文「买最好在第二个买点」优先它；一买背驰可能失败，二买确认性更高");
    else if (b === threeBuy) notes.push("买点：本轮无二类，只有三类（" + b.type + " " + b.price + "），按原文属次选（趋势已形成后追，位置更差）");
    else notes.push("买点：本轮只有一类（" + b.type + " " + b.price + "），按原文宜等二买确认再加，不宜把一买当确定底部");
  } else if (watched.length) notes.push("买点：本轮的买点停在观察态或原文条件未验证（" + watched.map(function (c) { return c.type + (c.price === null || c.price === undefined ? "（未给价）" : " " + c.price); }).join("、") + "），回试/次级别没走完，按原文不到出手的时候");
  else notes.push("买点：本轮无带价买点，按原文不出手");
  if (s) {
    if (s === oneSell) notes.push("卖点：本轮有一类（" + s.type + " " + s.price + "），按原文「卖尽量在第一个卖点」就在一卖走；等二卖已是确认下跌");
    else notes.push("卖点：本轮无一类，只有" + s.type + " " + s.price + "，价位已比一卖差一档");
  } else notes.push("卖点：本轮无带价卖点");
  return { buy: shop(b), sell: shop(s), has_two_buy: !!twoBuy, has_one_sell: !!oneSell, notes: notes, discipline: "宁愿卖错，绝对不能买错（原文第 7 条④）" };
}

/* ---------------- 日期归一化（对齐 chan_core._norm_date） ---------------- */
/* v1.60.72：JS 侧此前完全没有日期归一化，凡是「日期字符串比较」都比 Python 弱一档。
   实测坑：30 分钟数据 end_date 是 "2026-11-18 16:00"，本级别窗口端点是 "2026-11-18"，
   直接按字符串比 "2026-11-18 16:00" <= "2026-11-18" 恒为 false —— 同一天却被判「时间未落入窗口」，
   区间套被自己的字符串比较误杀。Python v347.0 起就用 _norm_date 规整成 YYYY-MM-DD HH:MM:SS，此处照搬。 */
function normDate(d) {
  const m = /(\d{4})[-/](\d{1,2})[-/](\d{1,2})(?:[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/.exec(String(d === null || d === undefined ? "" : d).trim());
  if (!m) return String(d);
  const p2 = n => String(n).padStart(2, "0");
  return m[1] + "-" + p2(m[2]) + "-" + p2(m[3]) + " " + p2(m[4] || 0) + ":" + p2(m[5] || 0) + ":" + p2(m[6] || 0);
}

/* ---------------- 级别联立：区间套确认（对齐 chan_core._lower_level_confirm） ---------------- */
/* v1.60.72：窗口「上界端点」若只有日期没有时刻，必须理解为「当天整天包含」（23:59:59），
   否则 30 分钟级别的 16:00 会被日线端点的 00:00:00 顶出去——同一天却被判未落入窗口。
   Python 侧同一处同步改（_norm_date_end）。 */
function normDateEnd(d) {
  const raw = String(d === null || d === undefined ? "" : d).trim();
  const hasTime = /[ T]\d{1,2}:\d{1,2}/.test(raw);
  const n = normDate(raw);
  return hasTime ? n : n.replace(/ 00:00:00$/, " 23:59:59");
}

/* v1.60.72：旧版只返回一句 lower_confirm 字符串 —— 结论有了，证据没有。
   Python v352.8 起是「结论 + 证据」双返回，于是同一份数据两引擎一个能审计、一个只能背书。
   现补 lower_evidence（键名与顺序逐条照 chan_core），并把日期比较换成 normDate。 */
/* ---------------- v1.60.163：次级别验证三态（已确认 / 未通过 / 未验证） ------------- */
/* v1.60.162 只在审计块里指出「误标」，主口径仍旧一句「低级别未确认」。
   问题：没覆盖 → 未验证（没证据）；覆盖了但不满足 → 未通过（有反证）。两者对操作的动作完全不同：
   前者该去看别的级别或等数据，后者该放弃这个点。现升为正式三态，且不改 lower_confirm（Python 对齐用）。 */
function lowerVerifyState(c, lowerAnalysis) {
  var out = { state: "not_applicable", coverage: "none", window: null };
  if (!lowerAnalysis) return out;
  var w = (lowerAnalysis.meta && lowerAnalysis.meta.range) ? lowerAnalysis.meta.range : null;
  if (!w || w.length < 2) return out;
  out.window = [w[0], w[1]];
  var d = String((c && c.date) || "");
  if (!d) { out.state = "unverified"; return out; }
  var dn = normDate(d);
  if (dn < normDate(w[0])) out.coverage = "before";
  else if (dn > normDateEnd(w[1])) out.coverage = "after";
  else out.coverage = "covered";
  if (out.coverage === "covered") {
    /* v1.60.238：没有点位（price 为 null 的「观察/破位观察」）无从验「回试不破」，给 unverified。
       旧版照常比对，真实数据里 3 条观察被记成「次级别反证」，其实次级别没有针对它们表态。 */
    if (c && (c.price === null || c.price === undefined)) { out.state = "unverified"; return out; }
    /* v1.60.189：先按候选类型取专用判据；拿一买的背驰去判三卖，会把 confirmed 的三卖降成「有反证」。 */
    var _dc = dedicatedConfirmOf(c);
    if (_dc) {
      if (_dc.status === "confirmed") { out.state = "confirmed"; }
      else if (_dc.status === "invalidated" || _dc.status === "failed") {
        out.state = "failed"; out.fail_kind = _dc.fail_kind || "opposed";
      }
      else if (String(_dc.status).indexOf("pending") === 0) { out.state = "pending"; }
      else { out.state = "unverified"; }
      return out;
    }
    var _ev = c.lower_evidence || {};
    /* v1.60.238：没有窗口、只能拿次级别「当下」那个背驰来比对的，属于「无可依」。
       旧版记 failed，真实数据里 5 条中枢破位观察因此挂着「次级别反证」，其实次级别根本没针对它们表态。 */
    if (_ev.lower_pick === "latest") {
      out.state = "unverified";
      return out;
    }
    if (_ev.passed === true) {
      out.state = "confirmed";
    } else {
      out.state = "failed";
      /* v1.60.164：failed 里还混着两种完全不同的东西——
         directed：次级别有背驰、但方向与期望相反（真有反证）；
         nodiv：次级别压根没有背驰（lower_dir 为 null），这是「无可依」而不是「反证」。
         混为一个 failed，等于把「次级别没给出背驰」记成「次级别否决了这个点」。 */
      /* v1.60.169：failed 拆三态——opposed（真有反证）/ nodiv（次级别无背驰，无可依）/ time_missed（同向但时间没落进窗口） */
      if (_ev.time_missed === true) out.fail_kind = "time_missed";
      else out.fail_kind = (_ev.lower_dir === null || _ev.lower_dir === undefined) ? "nodiv" : "opposed";
    }
  } else {
    out.state = "unverified";
  }
  return out;
}

function lowerVerifySummary(cands, coverInfo) {
  var r = { has_lower: false, confirmed: 0, pending: 0, failed: 0, failed_opposed: 0, failed_nodiv: 0, failed_time_missed: 0,
    unverified: 0, not_applicable: 0,
    main_total: (coverInfo && coverInfo.total) || 0,
    main_in_window: (coverInfo && coverInfo.has) ? coverInfo.inWin : 0,
    cover_rate: (coverInfo && coverInfo.has && coverInfo.total) ? round4(coverInfo.inWin / coverInfo.total) : null,
    rows: [] };
  for (const c of (cands || [])) {
    var st = c.lower_state || "not_applicable";
    if (st === "confirmed") r.confirmed++;
    else if (st === "pending") r.pending++;
    else if (st === "failed") {
      r.failed++;
      if (c.lower_fail_kind === "nodiv") r.failed_nodiv++;
      else if (c.lower_fail_kind === "time_missed") r.failed_time_missed++;
      else r.failed_opposed++;
    } else if (st === "unverified") r.unverified++;
    else r.not_applicable++;
    if (c.lower_coverage_state === "covered" || c.lower_coverage_state === "before" || c.lower_coverage_state === "after") r.has_lower = true;
    r.rows.push({ type: c.type, date: c.date, state: st, coverage: c.lower_coverage_state || "none",
      fail_kind: c.lower_fail_kind || null });
  }
  return r;
}

/* v1.60.239：区间套取证据的统一规则（本级别窗口 + 同一极值价位）。
   原文第 29 课：区间套是同一个转折点在大级别与小级别上的共振，不是「这一带曾经有过背驰」。
   · 时间：次级别背驰点不得早于本级别背驰段起点（早于该段 = 属于前一段行情）；
           极值处的次级别背驰本来就可能比本级别晚几根 K 线才确认，故不设上界，取「离本级别背驰点最近」的一条。
   · 价位：次级别背驰点必须与本级别背驰段极值同价（同一低点/高点），没有同价的一条就不是这个点的证据。 */
function pickSameExtremeDiv(la, expectDir, selfWin, selfPx) {
  const out = { pick: null, n_in_window: 0, n_same_px: 0, has_win: false };
  if (!la || !selfWin || selfWin.length !== 2) return out;
  out.has_win = true;
  const lps = la.pens || [];
  const lc = la.divergence_candidates || [];
  const wEnd = normDateEnd(selfWin[1]);
  const wEndT = Date.parse(String(wEnd).replace(" ", "T"));
  for (let i = 0; i < lc.length; i++) {
    const d = lc[i];
    if (!d || d.dir !== expectDir || !d.weakened || !d.same_side) continue;
    const p = lps[d.c_pen];
    if (!p || !p.end_date) continue;
    const dn = normDate(p.end_date);
    if (dn < normDate(selfWin[0])) continue;
    out.n_in_window += 1;
    const px = (expectDir === "down") ? p.low : p.high;
    if (selfPx !== null && selfPx !== undefined) {
      if (Math.abs(Number(px) - Number(selfPx)) > 1e-4) continue;
      out.n_same_px += 1;
    }
    const t = Date.parse(String(dn).replace(" ", "T"));
    const gap = (isFinite(t) && isFinite(wEndT)) ? Math.abs(t - wEndT) : 0;
    if (!out.pick || gap < out.pick.gap) out.pick = { d: d, date: p.end_date, px: px, gap: gap };
  }
  return out;
}

const _ML_DAY = 86400000;
function lowerLevelConfirm(lowerAnalysis, direction, selfWin, selfPx) {
  if (selfWin === undefined) selfWin = null;
  if (selfPx === undefined) selfPx = null;
  if (!lowerAnalysis) {
    return {
      confirm: "待次级别确认（近似）",
      evidence: { passed: false, has_lower: false, reason: "未传入次级别数据，无法验证（非“未确认”）" }
    };
  }
  const lowerDiv = lowerAnalysis.divergence || {};
  const expectDir = (direction === "多") ? "down" : "up";
  const ev = {
    has_lower: true,
    lower_level: (lowerAnalysis.meta && lowerAnalysis.meta.level) || null,
    lower_dir: (lowerDiv.dir === undefined ? null : lowerDiv.dir),
    expect_dir: expectDir,
    weakened: !!lowerDiv.weakened,
    same_side: !!lowerDiv.same_side,
    dir_match: (lowerDiv.dir === undefined ? null : lowerDiv.dir) === expectDir,
    lower_scope: (lowerDiv.scope === undefined ? null : lowerDiv.scope),
    lower_c_pen: (lowerDiv.c_pen === undefined ? null : lowerDiv.c_pen),
    lower_data_date: (lowerAnalysis._data_date === undefined ? null : lowerAnalysis._data_date),
    passed: false
  };
  /* v1.60.238：区间套取「本级别这一段对应的」次级别背驰，即落在 selfWin 内的那一个。
     旧版只拿次级别「当下」的那一个背驰（lowerAnalysis.divergence）去撞窗口：
     本级别历史信号一旦遇到次级别更晚的一波背驰，必然被记成 time_missed 或 opposed，
     等于用后来的行情去否掉历史上的这个点。真实数据（北汽蓝谷 日线+30分钟）已复现：
     2023-05-09 类一买、2023-06-07 二买观察 都被判 failed/opposed，
     而同向次级别背驰在各自窗口内确实存在。 */
  const _wp = pickSameExtremeDiv(lowerAnalysis, expectDir, selfWin, selfPx);
  const _winPick = _wp.pick, _winN = _wp.n_in_window, _winSamePx = _wp.n_same_px;
  const _winEndNorm = (selfWin && selfWin.length === 2) ? normDateEnd(selfWin[1]) : null;
  ev.lower_in_window = _winN;
  ev.lower_same_px = _winSamePx;
  ev.self_px = (selfPx === null || selfPx === undefined) ? null : round4(selfPx);
  if (_winPick) {
    ev.lower_dir = _winPick.d.dir;
    ev.weakened = true;
    ev.same_side = true;
    ev.dir_match = true;
    ev.lower_scope = (_winPick.d.scope === undefined ? null : _winPick.d.scope);
    ev.lower_c_pen = (_winPick.d.c_pen === undefined ? null : _winPick.d.c_pen);
    ev.lower_c_date = _winPick.date;
    ev.lower_c_price = round4(_winPick.px);
    ev.lower_gap_days = Math.round((_winPick.gap || 0) / _ML_DAY);
    ev.self_win = [selfWin[0], selfWin[1]];
    ev.lower_pick = "in_window";
    ev.passed = true;
    const _pxTxt = (selfPx === null || selfPx === undefined) ? "（未定位极值）" : f4(selfPx);
    return { confirm: "低级别背驰确认（区间套：同点次级别背驰 " + String(_winPick.date).slice(0, 10) + " · " + f4(_winPick.px) + "，与本级别极值 " + _pxTxt + " 同价）", evidence: ev };
  }
  if (selfWin && selfWin.length === 2) {
    /* v1.60.238：窗口内没有同向次级别背驰 —— 这是「没有证据」，不是「有反证」。
       旧版退回去用次级别「当下」那一个背驰来判，方向不一致就记 opposed，
       等于拿 2025 年的一波行情否掉 2023 年的这个点。 */
    ev.lower_dir = null;
    ev.weakened = false;
    ev.same_side = false;
    ev.dir_match = null;
    ev.lower_scope = null;
    ev.lower_c_pen = null;
    ev.lower_c_date = null;
    ev.lower_pick = "no_in_window";
    ev.reason = "本级别背驰段 [" + selfWin[0] + ", " + selfWin[1] + "] 内，同向（" + expectDir + "）次级别背驰 " + _winN + " 条，"
      + "其中与本级别极值" + ((selfPx === null || selfPx === undefined) ? "（未取得）" : " " + f4(selfPx)) + " 同价的 " + _winSamePx + " 条：次级别没给出同点确认，也不构成反证";
    return { confirm: "低级别无背驰可依（背驰段内没有同点的次级别背驰）", evidence: ev };
  }
  ev.lower_pick = "latest";
  if (!(ev.weakened && ev.same_side && ev.dir_match)) {
    ev.reason = "次级别背驰不成立（dir=" + ev.lower_dir + " 期望 " + expectDir
      + "，weakened=" + ev.weakened + "，same_side=" + ev.same_side + "）";
    return { confirm: "低级别未确认", evidence: ev };
  }
  if (selfWin && lowerDiv.c_pen !== null && lowerDiv.c_pen !== undefined) {
    const lpens = lowerAnalysis.pens || [];
    const cp = lowerDiv.c_pen;
    if (cp >= 0 && cp < lpens.length) {
      const lowerDate = lpens[cp].end_date;
      ev.lower_c_date = (lowerDate === undefined ? null : lowerDate);
      ev.self_win = [selfWin[0], selfWin[1]];
      if (normDate(selfWin[0]) <= normDate(lowerDate) && normDate(lowerDate) <= normDateEnd(selfWin[1])) {
        ev.passed = true;
        return { confirm: "低级别背驰确认（时间轴区间套通过）", evidence: ev };
      }
      /* v1.60.169：这一种既不是「没有背驰」，也不是「方向相反」，单列 time_missed */
      ev.time_missed = true;
      ev.reason = "次级别背驰时间 " + lowerDate + " 未落入本级别窗口 [" + selfWin[0] + ", " + selfWin[1] + "]";
      return { confirm: "低级别背驰同向但时间未落入本级别背驰窗口（时间轴区间套未通过）", evidence: ev };
    }
  }
  ev.passed = true;
  return { confirm: "低级别背驰确认", evidence: ev };
}

/* ---------------- 高级标记（买点定律/小转大/反复背离，对齐 chan_core.compute_advanced_marks） ---------------- */
function computeAdvancedMarks(pens, pivots, divCands, cands, lowerAnalysis) {
  const has2buy = cands.some(c => c.type === "二买候选");
  const has2sell = cands.some(c => c.type === "二卖候选");
  let law;
  if (lowerAnalysis) {
    const lowerCands = lowerAnalysis.buy_sell_candidates || [];
    const lowerHas1buy = lowerCands.some(c => c.type === "一买候选");
    const lowerHas1sell = lowerCands.some(c => c.type === "一卖候选");
    if (has2buy && lowerHas1buy) law = "大级别二买≈次级别一买，定律交叉验证通过";
    else if (has2sell && lowerHas1sell) law = "大级别二卖≈次级别一卖，定律交叉验证通过";
    else law = "次级别未给出反向一买/一卖，交叉验证未通过";
  } else law = "待次级别验证（无次级别数据）";
  let smallBig = "—";
  if (lowerAnalysis) {
    const lowerCandsAll = lowerAnalysis.buy_sell_candidates || [];
    const l3buy = lowerCandsAll.some(c => c.type === "三买候选");
    const l3sell = lowerCandsAll.some(c => c.type === "三卖候选");
    if (l3buy) smallBig = "小转大（必要条件观察）：次级别最后中枢出现三买，尚需本级别未背驰+小级别背驰确认";
    else if (l3sell) smallBig = "小转大（必要条件观察）：次级别最后中枢出现三卖，尚需本级别未背驰+小级别背驰确认";
  }
  const nTop = divCands.filter(d => d.dir === "up").length;
  const nBot = divCands.filter(d => d.dir === "down").length;
  let repeated = "—";
  if (nTop >= 2 && pivots.length <= 1) repeated = "诱多警示：顶背驰反复出现但无新中枢结构";
  else if (nBot >= 2 && pivots.length <= 1) repeated = "诱空警示：底背驰反复出现但无新中枢结构";
  return { law_cross_check: law, small_to_big: smallBig, repeated_divergence: repeated };
}

/* ---------------- 当前结构 ---------------- */

/* ===== v356.0 三层级别联立（日线-30分钟-5分钟）+ 同结构分解 ===== */
/* v1.60.189 真实数据对账：三卖 confirmed，却被通用三层区间套按「一卖要的次级别顶背驰」判成方向相反，
   再经 actionability 降级成 downgraded_opposed——用错判据给对的点扣帽子。
   二买/二卖同理：它要的是次级别回抽低点/高点不破，不是底/顶背驰。
   这里按候选类型取各自的专用确认结果，通用背驰只留给一买/一卖。 */
function dedicatedConfirmOf(c) {
  if (!c) return null;
  const t = String(c.type || "");
  if (/三[买卖]/.test(t) && c.third_lower) {
    const st = String(c.third_lower);
    if (st === "confirmed") return { kind: "third", status: "confirmed", label: "第三类点" };
    /* v1.60.194：数据覆盖到了、结构却不成立，不能落 data_gap。
       旧映射只认 confirmed / invalidated / failed / pending，其余一律 unverified，
       于是「离开段只有笔、0 个段中枢」(no_trend_leave) 和「离开方向相反」
       (wrong_leave_direction) 都被写成「次级别未覆盖」——明明是验过且不通过。
       现按语义分：方向相反/回试破位=有反证(opposed)；离开段未成走势=无可依(nodiv)；
       回试未成走势=待确认；只有 uncovered_* / no_*_coverage 才是未覆盖。 */
    if (st === "invalidated" || st.indexOf("wrong_") === 0) return { kind: "third", status: "failed", fail_kind: "opposed", label: "第三类点" };
    if (st === "no_trend_leave") return { kind: "third", status: "failed", fail_kind: "nodiv", label: "第三类点" };
    if (st.indexOf("pending") === 0) return { kind: "third", status: "pending", label: "第三类点" };
    return { kind: "third", status: "unverified", label: "第三类点" };
  }
  if (/二[买卖]/.test(t) && c.second_lower) {
    const st = String(c.second_lower);
    if (st === "confirmed") return { kind: "second", status: "confirmed", label: "第二类点" };
    if (st === "invalidated" || st === "invalidated_lower" || st === "failed" || st === "failed_lower") {
      return { kind: "second", status: "failed", fail_kind: (st.indexOf("failed") === 0 ? "nodiv" : "opposed"), label: "第二类点" };
    }
    if (st.indexOf("pending") === 0) return { kind: "second", status: "pending", label: "第二类点" };
    return { kind: "second", status: "unverified", label: "第二类点" };
  }
  /* v1.60.191 真实数据：比亚迪 2026-11-26 一买候选的次级别明确「没有同向背驰」，
     actionability 却是 tradeable——因为一买仍走 lowerLevelConfirm 的全局最后一条背驰，
     v185 按候选日期算出的 bsp_state_original 只写在页面上，没进行动级判据。
     这里把第一类点也接专用结论：有覆盖但无同向背驰=有反证（nodiv），不是 pending 更不是可交易。 */
  if (/^(类)?一[买卖]/.test(t) && c.bsp_state_original) {
    const st = String(c.bsp_state_original);
    if (st === "confirmed") return { kind: "first", status: "confirmed", label: "第一类点" };
    if (st.indexOf("invalidated") === 0) return { kind: "first", status: "failed", fail_kind: "opposed", label: "第一类点" };
    if (c.bsp_original === "no_divergence") return { kind: "first", status: "failed", fail_kind: "nodiv", label: "第一类点" };
    if (st.indexOf("pending") === 0 || c.bsp_original === "pending_no_reversal") return { kind: "first", status: "pending", label: "第一类点" };
    return { kind: "first", status: "unverified", label: "第一类点" };
  }
  return null;
}

function candidateTripleConfirm(lower1, lower2, c) {
  const dc = dedicatedConfirmOf(c);
  /* 第一类点仍走通用三层背驰，不进二/三类专用链路（否则会拿二买的回抽低点判据套到一买上）。 */
  if (!dc || dc.kind === "first") return null;
  const chain = [];
  const st = dc.status;
  const lvl = (lower1 && lower1.meta && lower1.meta.level) || "30分钟";
  /* v1.60.239：dedicatedConfirmOf 里「验过且不成立」返回的是 failed（带 fail_kind），
     旧映射没有 failed 这一档，一律落到「未验证」——北汽蓝谷二买 2023-06-07 的 detail 已经写明
     「次级别后续最低 5.3000 已跌破二买低点 5.3200，底分型被破坏」，状态栏却写「未验证」，
     等于把有反证说成没证据。这里按 fail_kind 分开写，未验证只留给真正没覆盖到的情形。 */
  const stText = (st === "confirmed") ? "确认" : (st === "invalidated" ? "已破坏"
    : (st === "failed") ? (dc.fail_kind === "nodiv" ? "不成立（次级别无同向背驰）" : "不成立（有反证）")
    : (st.indexOf("pending") === 0 ? "待确认" : (st.indexOf("uncovered") === 0 ? "未覆盖" : "未验证")));
  chain.push({ level: lvl, status: stText + "（" + dc.label + "专用判据）",
    detail: (c.bsp_original_note || c.second_lower_evidence && c.second_lower_evidence.note || ("状态 " + st)) });
  /* 第三类点：用同一组离开/回试窗口把 5 分钟也按专用判据验一遍 */
  let l2ok = null;
  if (!lower2) {
    chain.push({ level: "再下一级", status: "未提供", detail: "第三类/第二类点以次级别专用判据为准，原文不要求第二层背驰；未提供更次级别数据不构成否证" });
  } else if (dc.kind === "third") {
    /* v1.60.239：次级别已经判不成立时，5 分钟不再单独作证——同一判据在两层的重复读数
       不是两层证据，只是把一句话说两遍（旧版真实数据里两层 detail 一字不差）。 */
    if (st !== "confirmed") {
      chain.push({ level: (lower2.meta && lower2.meta.level) || "5分钟", status: "不再取证（上一层未成立）",
        detail: "次级别（" + lvl + "）已是「" + stText + "」，区间套逐层向内，外层不成立时内层不再单独作证" });
    } else {
      const ev = c.third_lower_evidence || {};
      const lw = (ev.leave && ev.leave.from) ? [ev.leave.from, ev.leave.to] : (c.third_leave_win || null);
      const rw = (ev.retrace && ev.retrace.from) ? [ev.retrace.from, ev.retrace.to] : (c.third_ret_win || null);
      const r = thirdLevelConfirm(lower2, c.dir, lw, rw, c.price);
      l2ok = (r.status === "confirmed");
      chain.push({ level: (lower2.meta && lower2.meta.level) || "5分钟",
        status: l2ok ? "确认（第三类点专用判据）" : "未确认（第三类点专用判据）", detail: r.note });
    }
  } else {
    if (st !== "confirmed") {
      chain.push({ level: (lower2.meta && lower2.meta.level) || "5分钟", status: "不再取证（上一层未成立）",
        detail: "次级别（" + lvl + "）已是「" + stText + "」，区间套逐层向内，外层不成立时内层不再单独作证" });
    } else {
      const r = lowerReversalConfirm(lower2, c.dir, c.date, c.price);
      l2ok = (r.status === "confirmed");
      chain.push({ level: (lower2.meta && lower2.meta.level) || "5分钟",
        status: l2ok ? "确认（第二类点专用判据）" : "未确认（第二类点专用判据）", detail: r.note });
    }
  }
  const passed = (st === "confirmed") && (l2ok === null || l2ok === true);
  return { status: passed ? (dc.label + "专用确认通过" + (l2ok === null ? "（仅次级别一层）" : "（含 5 分钟）"))
      : (dc.label + "专用确认未通过"), chain: chain, passed: passed };
}

function tripleLevelConfirm(lower1, lower2, direction, targetDate, selfWin, selfPx) {
  // 三层区间套。旧版只有一层，所谓"区间套"实为"大级别 + 一个次级别"。
  // v1.60.239：逐层都按「本级别背驰段窗口 + 同一极值价位」取证据（pickSameExtremeDiv），
  // 不再拿次级别「当下」那一条背驰顶上——北汽蓝谷日线 2023-05-09 的类一买，旧版三层"通过"的
  // 依据是 30 分钟 2025-06-03 的背驰，晚了两年，这不是同一次转折的共振，是另一次行情。
  const expect = (direction === "多") ? "down" : "up";
  /* v1.60.239：层名必须取各层自己的 meta.level——上层不一定是日线（30分钟+5分钟也要能跑），
     写死「30分钟/5分钟」会把 5 分钟那层的结论挂到「30分钟」名下。 */
  const _lvlOf = (la, dflt) => (la && la.meta && la.meta.level) ? la.meta.level : dflt;
  const chain = [];
  /* v1.60.239：区间套只对「本级别这一段背驰」的那个点成立。
     三卖观察/中枢破位观察这类结构性观察，日期常在本级别背驰段之外几 年，
     旧版同样套用全局背驰段窗口，等于用 2023 年的段去解释 2026 年的观察。 */
  if (selfWin && selfWin.length === 2 && targetDate) {
    const _t0 = cmpDateTime(selfWin[0], targetDate) <= 0;
    const _t1 = cmpDateTime(targetDate, normDateEnd(selfWin[1])) <= 0;
    if (!(_t0 && _t1)) {
      const _lv1 = _lvlOf(lower1, "次级别"), _lv2 = _lvlOf(lower2, "再下一级");
      chain.push({ level: _lv1, status: "不适用（候选不在该背驰段内）",
        detail: "候选日 " + dtKey(targetDate) + " 不在本级别背驰段 [" + selfWin[0] + ", " + selfWin[1] + "] 内，三层区间套不适用" });
      if (lower2) chain.push({ level: _lv2, status: "不适用（候选不在该背驰段内）",
        detail: "同上：候选不属于本级别这一段背驰" });
      return { status: "三层区间套不适用（该候选不在本级别背驰段内）", chain: chain, passed: false };
    }
  }
  const pairs = [[_lvlOf(lower1, "次级别"), lower1], [_lvlOf(lower2, "再下一级"), lower2]];
  for (const [lbl, la] of pairs) {
    if (!la) { chain.push({ level: lbl, status: "缺数据", detail: "未提供该级别分析结果" }); continue; }
    if (targetDate && la.meta && la.meta.range) {
      const t = dtKey(targetDate);
      const r0 = dtKey(la.meta.range[0]), r1 = dtKey(la.meta.range[1]);
      if (!(cmpDateTime(r0, t) <= 0 && cmpDateTime(t, r1) <= 0)) {
        chain.push({ level: lbl, status: "时间未覆盖",
          detail: "该级别数据范围 " + r0 + "~" + r1 + " 不含信号日期 " + t + "，无法确认" });
        continue;
      }
    }
    if (!selfWin || selfWin.length !== 2) {
      const d = la.divergence || {};
      const ok = !!(d.weakened && d.same_side && d.dir === expect);
      if (ok) chain.push({ level: lbl, status: "未核实（无本级别背驰段窗口）",
        detail: "未定位到本级别背驰段，只有该级别当下背驰（方向 " + d.dir + "）；当下背驰不能当作历史信号的同点证据" });
      else chain.push({ level: lbl, status: "未确认", detail: d.dir ? ("方向 " + d.dir + " 不同向（当下背驰）") : "无背驰" });
      continue;
    }
    const wp = pickSameExtremeDiv(la, expect, selfWin, selfPx);
    if (wp.pick) {
      chain.push({ level: lbl, status: "同点背驰",
        detail: "本级别背驰段 [" + selfWin[0] + ", " + selfWin[1] + "] 内，次级别背驰点 " + wp.pick.date
          + " · " + f4(wp.pick.px) + "，与本级别极值 " + f4(selfPx) + " 同价（相差 "
          + Math.round((wp.pick.gap || 0) / _ML_DAY) + " 天）" });
    } else if (wp.n_in_window === 0) {
      chain.push({ level: lbl, status: "未确认",
        detail: "本级别背驰段内没有同向（" + expect + "）次级别背驰" });
    } else {
      chain.push({ level: lbl, status: "未确认",
        detail: "段内同向次级别背驰 " + wp.n_in_window + " 条，但都不在本级别极值 " + f4(selfPx)
          + " 这个价位上（不是同一个转折点）" });
    }
  }
  const passed = chain.length === 2 && chain.every(c => c.status === "同点背驰");
  if (passed) return { status: "三层区间套通过（30分钟与5分钟均在同一转折点背驰）", chain: chain, passed: true };
  const failed = chain.filter(c => c.status !== "同点背驰").map(c => c.level + " " + c.status);
  return { status: "三层区间套未通过（" + failed.join("；") + "）", chain: chain, passed: false };
}

function multiLevelVerdict(day, m30, m5) {
  // 必须分清两件事：趋势方向说的是"当前这一段还没走完时是什么走势"，
  // 当下信号说的是"最近一笔刚给出什么"。两者相反不是矛盾，是趋势可能转折——
  // 上涨段里冒出三卖，说明这段上涨已到尾声。旧版把两者混成一个标签，用户看不到这个。
  if (!day) return null;
  const kind = t => {
    if (!t) return "未知";
    if (t.indexOf("上涨") >= 0) return "多";
    if (t.indexOf("下跌") >= 0) return "空";
    return "盘整";
  };
  const dirs = L => {
    const out = [];
    for (const c of ((L && L.buy_sell_candidates) || [])) {
      if (!c.is_current) continue;
      const t = c.type || "";
      if (/^(三买|一买|二买)/.test(t)) out.push("多");
      else if (/^(三卖|一卖|二卖)/.test(t)) out.push("空");
    }
    return out;
  };
  const dk = kind(day.structure && day.structure.trend);
  const mk = m30 ? kind(m30.structure && m30.structure.trend) : "未知";
  const fk = m5 ? kind(m5.structure && m5.structure.trend) : "未知";
  const ddir = dirs(day), mdir = dirs(m30);
  let basis, action;
  if (dk === "多" && mk === "多") {
    basis = "日线与30分钟同向上涨";
    action = "三层同向多，回调到次级别中枢下沿可低吸；跌破日线中枢ZD才算结构坏了";
  } else if (dk === "空" && mk === "空") {
    basis = "日线与30分钟同向下跌";
    action = "三层同向空，反弹到次级别中枢上沿是压力，不宜抄底";
  } else if (dk === "多" && mk === "空") {
    basis = "日线仍在上涨段、30分钟已转下跌（次级别回调进行中）";
    action = "大级别偏多，等30分钟下跌段走完（底背驰成立）再找买点，现在追多风险大";
  } else if (dk === "空" && mk === "多") {
    basis = "日线仍在下跌段、30分钟已转上涨（次级别反弹进行中）";
    action = "大级别偏空，30分钟反弹是减仓机会而非反转买点";
  } else if (dk === "盘整") {
    basis = "日线盘整（当前段未成趋势）";
    action = "日线未成趋势只做区间，等走出两个依次抬升/降低的中枢再说";
  } else {
    basis = "日线" + (dk === "多" ? "上涨" : "下跌") + "段、30分钟盘整（次级别横盘消化）";
    action = "大级别方向未走完，次级别横盘是消化，等次级别中枢突破";
  }
  const notes = [];
  if (ddir.length && dk !== "盘整" && (dk === "多") !== (ddir[0] === "多")) {
    notes.push(ddir[0] === "空"
      ? "日线趋势向上但刚出三卖/一卖类信号，该上涨段可能已到尾声"
      : "日线趋势向下但刚出三买/一买类信号，该下跌段可能已到尾声");
  }
  if (mdir.length) {
    notes.push("30分钟当下给出" + (mdir[0] === "多" ? "买" : "卖") + "信号" +
      (mdir[0] === "多" ? "（次级别回调见底的候选，需底背驰确认后才成立）" : "（次级别反弹见顶的候选）"));
  }
  if (!notes.length) notes.push("三层均无当下可操作信号，只观察");
  return { day_dir: dk, m30_dir: mk, m5_dir: fk, trend_basis: basis, notes: notes, action: action,
    day_signals: ddir, m30_signals: mdir };
}

function currentStructure(pens, pivots, lastClose, difLast, deaLast, lowerAnalysis, closes) {
  const _wg = wolfGateOf(difLast, deaLast);
  if (!pivots.length) {
    /* v1.60.23（原文第 17 课原理二）：任何完成的走势类型必含一个以上中枢。
       旧版一律写"数据不足（无中枢）"，把"K 线太少"与"整段单边、结构异常"混成一句，
       后者其实违反原理二（只可能是长期停牌/数据缺口/极端单边），必须单独提示。 */
    const nK = closes ? closes.length : 0;
    /* v1.60.196：撤掉固定“30 根”工程门槛。原文只要求“走势类型至少含一个中枢”；
       能不能成中枢看结构（至少 3 笔），不是看 K 线根数。笔不足 3 才是数据不足，
       笔够 3 仍无中枢才是真正的单边/缺口异常。 */
    const nPens = pens ? pens.length : 0;
    const thin = nPens < 3;
    return { trend: thin ? "数据不足（无中枢）" : "单边走势·无中枢（结构异常）",
      position: "未知",
      note: thin ? "只成 " + nPens + " 笔（<3 笔），不足以构成中枢；K 线 " + nK + " 根"
        : "原文原理二：任何完成的走势类型必含一个以上中枢。当前已成 " + nPens + " 笔、K 线 " + nK + " 根竟无中枢，整段近似单边，多为长期停牌/数据缺口/极端单边，不可当盘整/趋势使用",
      finished: false, pivot_closed: null,
      /* v1.60.259 R2：中阴不是「没定型」的近义词。原文第 17 课要求先有一个完成的走势类型，
         才有「上一段结束、下一段未确认」的过渡态；连中枢都没有，根本无从谈中阴，只能写「不可判定」。 */
      mid_yin: false, mid_yin_state: "undetermined", mid_yin_basis: "无中枢·走势类型未成立，按原文中阴不可判定",
      mid_yin_reason: "无中枢：中阴的前提是「前一走势类型已完成」，这里连中枢都没有，不标中阴",
      guard_filter: _wg.label, guard_state: _wg.state, guard_basis: _wg.basis,
      guard_dif: _wg.dif, guard_dea: _wg.dea };
  }
  // v355.0 与 Python v349 完全对齐，修三处：
  // ① 不再把"扩张"当走势类型。原文 L21：扩张的产物是【中枢】，不是走势类型。
  //    旧版拿最后两个中枢的极值范围比大小，几乎总交叠，六只票全被判成"扩张"。
  // ② 先把"区间重叠的相邻中枢"合并（L20/L21 中枢扩张→更大级别中枢），再用合并序列判走势。
  // ③ 走势是【分段】的——"上涨→盘整→上涨"不等于整段上涨。旧版给整段历史贴一个标签，
  //    用户看不到转折在哪；改为按方向一致性切段，trend 只描述当前段（可操作的那一段）。
  const _mergeOverlapping = (seq) => {
    const out = [];
    for (const p of seq) {
      if (out.length && p.ZD <= out[out.length - 1].ZG && p.ZG >= out[out.length - 1].ZD) {
        const q = out[out.length - 1];
        out[out.length - 1] = {
          pen_start: q.pen_start, pen_end: p.pen_end,
          ZG: Math.min(q.ZG, p.ZG), ZD: Math.max(q.ZD, p.ZD),
          GG: Math.max(q.GG, p.GG), DD: Math.min(q.DD, p.DD),
          count: q.count + p.count, upgraded: true,
          level_offset: levelOffsetOf(q.count + p.count, 9)
        };
      } else out.push(Object.assign({}, p));
    }
    return out;
  };
  /* v1.60.526 走势力统一：合并规则抽成顶层 mergePivotsByExtremes（strict_trend 与主口径共用同一函数），
     规则见该函数注释。这里只做调用，避免两条路径各写一套导致 T1a/T1b 残差。 */
  const _mergeByExtremes = mergePivotsByExtremes;

  const eff = _mergeByExtremes(pivots);
  const mergedN = pivots.length - eff.length;
  let trend, trendHistory = [];
  if (eff.length >= 2) {
    const _splitTrends = (seq) => {
      const segs = [];
      if (!seq.length) return segs;
      let cur = [seq[0]], d = null;
      for (let k = 1; k < seq.length; k++) {
        const a = seq[k - 1], b = seq[k];
        /* v1.60.525（原文中心定理二）：趋势要「后DD>前GG / 后GG<前DD」，即两座中枢的【波动极值】完全不重叠。
           旧口径用 ZD/ZG（重叠区间）分离就算趋势，实测 692 份真实数据里 283 份把「核心区间分开、但极值串了」的
           高级别中枢情形写成上涨/下跌趋势（hk00700 日线、sh510300 30分、sz300750 30分皆为典型）——原文第 20 课
           称之为「形成高级别中枢」的扩张，属盘整而非趋势。这里改用 DD/GG 判方向，核心区间相交的另标 overlap。 */
        const nd = (b.DD !== null && b.DD !== undefined && a.GG !== null && a.GG !== undefined)
          ? ((b.DD > a.GG) ? "up" : (b.GG < a.DD) ? "down" : "expand")
          : ((b.ZD > a.ZG) ? "up" : (b.ZG < a.ZD) ? "down" : "overlap");
        if (d === null) { d = nd; cur.push(b); }
        else if (nd === d) cur.push(b);
        else { segs.push({ dir: d, pivots: cur }); cur = [b]; d = nd; }
      }
      segs.push({ dir: d, pivots: cur });
      return segs;
    };
    const segsT = _splitTrends(eff);
    const last = segsT[segsT.length - 1];
    const nLast = last.pivots.length;
    if (last.dir === "up" && nLast >= 2) trend = "上涨趋势（" + nLast + " 个中枢区间不重叠·整体抬升）";
    else if (last.dir === "down" && nLast >= 2) trend = "下跌趋势（" + nLast + " 个中枢区间不重叠·整体下移）";
    /* v1.60.525：expand（后ZG<前ZD 且后GG≥前DD，或镜像）= 原文中心定理二的「形成高级别中枢」，
       属盘整，不得写成趋势。旧口径把它当趋势，是本版修掉的原文偏差（283/692 份真实数据受影响）。 */
    else if (last.dir === "expand") trend = "盘整（" + nLast + " 个中枢区间扩张·高级别中枢）";
    /* v1.60.23：删掉原 overlap 分支——_mergeOverlapping 已把区间相交的相邻中枢合并成
       一个更高级别中枢（原文中枢扩张），所以 eff 里相邻中枢不可能相交，"当前段N个中枢区间相交"
       是不可达的死代码；万一未来口径变动走到这里，也应回到"盘整"而不是编一个不存在的走势类型。 */
    else trend = "盘整（当前段仅" + nLast + "个中枢，未成趋势）";
    /* v1.60.232：旧写法把「首座中枢的 ZD」和「末座中枢的 ZG」拼成一条走势的区间，
       下跌段必然得到 ZD(上) > ZG(下)，字段名与实际方向相反（实测 aapl 月线 385.10~233.47）。
       走势类型的区间应取该段全部笔的实际价格跨度，上下沿各取 min/max；
       中枢自身的 ZD/ZG 只用于构段，不能拿来当走势区间用。 */
    const _spanOf = function (a, b) {
      let lo = Infinity, hi = -Infinity;
      for (let x = Math.max(0, a); x <= b; x++) {
        const p = pens[x];
        if (!p) continue;
        if (p.low < lo) lo = p.low;
        if (p.high > hi) hi = p.high;
      }
      return { lo: isFinite(lo) ? lo : null, hi: isFinite(hi) ? hi : null };
    };
    for (const sg of segsT) {
      const ps = sg.pivots;
      const span = _spanOf(ps[0].pen_start, ps[ps.length - 1].pen_end);
      trendHistory.push({
        kind: (ps.length >= 2 ? (sg.dir === "up" ? "上涨" : sg.dir === "down" ? "下跌" : "重叠") : "盘整（单中枢）"),
        dir: sg.dir, pivots: ps.length,
        start_pen: ps[0].pen_start, end_pen: ps[ps.length - 1].pen_end,
        ZD: round4(span.lo === null ? Math.min(ps[0].ZD, ps[ps.length - 1].ZG) : span.lo),
        ZG: round4(span.hi === null ? Math.max(ps[0].ZD, ps[ps.length - 1].ZG) : span.hi)
      });
    }
  } else {
    trend = mergedN ? ("盘整（" + pivots.length + "个同级别中枢合并为1个高级别中枢）") : "盘整（单一中枢）";
    /* v1.60.232 同上：单中枢分支也不能拿「首座 ZD / 末座 ZG」当区间，取笔跨度 */
    let _lo = Infinity, _hi = -Infinity;
    for (let x = Math.max(0, pivots[0].pen_start); x <= pivots[pivots.length - 1].pen_end; x++) {
      const p = pens[x]; if (!p) continue;
      if (p.low < _lo) _lo = p.low;
      if (p.high > _hi) _hi = p.high;
    }
    trendHistory = [{ kind: "盘整（单一中枢）", dir: "overlap", pivots: pivots.length,
      start_pen: pivots[0].pen_start, end_pen: pivots[pivots.length - 1].pen_end,
      ZD: round4(isFinite(_lo) ? _lo : Math.min(pivots[0].ZD, pivots[pivots.length - 1].ZG)),
      ZG: round4(isFinite(_hi) ? _hi : Math.max(pivots[0].ZD, pivots[pivots.length - 1].ZG)) }];
  }
  const z = pivots[pivots.length - 1];
  let pos;
  if (lastClose > z.ZG) pos = "中枢上方（中枢上沿 " + f4(z.ZG) + "）";
  else if (lastClose < z.ZD) pos = "中枢下方（中枢下沿 " + f4(z.ZD) + "）";
  else pos = "中枢区间内（中枢下沿 " + f4(z.ZD) + " ~ 中枢上沿 " + f4(z.ZG) + "）";
  const note = [];
  if (pens.length && !pens[pens.length - 1].confirmed) note.push("最后一笔【未确认】，不得据此下操作结论");
  if (z.upgraded) note.push("中枢延伸>9段，提示升级（需人工复核）");
  let midYin = false, midYinReason = [], midYinBasis = "none";
  /* v1.60.259 R2：中阴严格化。原文口径需要两个事实同时成立：
     ①本级别已有完整走势（中枢成立）；②次级别走势类型给出方向确认（盘整→过渡，反向→转折中阴）。
     中枢延伸>9 段只说明「本级中枢升级」，单独不足以判中阴——升级是中枢层的事，不是走势类型层的过渡态。 */
  if (z.upgraded) { midYinReason.push("中枢延伸>9段已升级（中枢层事件，不单独构成中阴）"); }
  let guard = _wg.label;
  /* v1.60.383：防狼术按原文双线判据；只封「DIF 与 DEA 同时在 0 轴下」的多单，
     跨轴混合不封，只标注。 */
  // 级别联立：次级别走势类型升级中阴判定（对齐 chan_core）
  let midYinState = "none";
  /* v1.60.407 原文「中阴识别」第一条：前一个走势类型必须【已经结束】。
     最后中枢仍延伸至最新一笔时，本级别走势类型未完成（原理一），此时既不是中阴、
     也不是新趋势，只是原走势还在走 —— 旧版直接看次级别，会把「走势仍在延续」误判成中阴。
     判据同 trendOf：pivotClosed = pen_end < pens.length - 1。 */
  const _pcNow = (z.pen_end === undefined || z.pen_end === null) ? null : (z.pen_end < pens.length - 1);
  if (lowerAnalysis && (lowerAnalysis.structure || {}).trend) {
    const lt = String(lowerAnalysis.structure.trend);
    midYinBasis = "次级别走势类型=" + lt;
    if (_pcNow === false) {
      midYinState = "none";
      midYinReason.push("最后中枢仍延伸至最新笔，前走势类型【未完成】（原理一），按原文不构成中阴；次级别=" + lt);
    } else if (lt.indexOf("盘整") >= 0) {
      midYin = true; midYinState = "mid_yin";
      midYinReason.push("次级别走势类型=" + lt + "（次级别仍在盘整，新走势类型未确认，过渡中阴）");
    } else if (/破坏|突破/.test(lt)) {
      midYin = true; midYinState = "mid_yin";
      midYinReason.push("次级别走势类型=" + lt + "（次级别已反向离开，属转折中阴）");
    } else {
      midYinState = "none";
      midYinReason.push("次级别走势类型=" + lt + "（方向与本级别一致，新走势已成，非中阴）");
    }
  } else {
    midYinState = "undetermined";
    midYinBasis = "无次级别走势类型数据";
    midYinReason.push("没有次级别走势类型，按原文中阴不可判定（不再用「近似中阴」代替）");
  }
  if (midYinState === "undetermined" && z.upgraded) midYinState = "undetermined";
  /* v1.60.14 走势类型必须校验「现价相对最后中枢的位置」：只看最后两个中枢的相对高低，
     会在价已跌穿中枢、离开段向下时仍标「上涨趋势」（600733 周线 8.90→4.38 就踩了这个坑）。
     原文口径：向下离开并跌破最后中枢下沿 → 原趋势已破坏（或盘整向下突破）。 */
  /* v1.60.18：原文判"新高/新低是否算数"用有效击穿（连续 3 根收盘站稳 ZG/ZD）。
     旧版用最后 1 根收盘判走势状态，一根插针就能把盘整写成突破，也与背驰层 eff_leaving 不一致。 */
  let side, breakoutConfirmed = null;
  if (closes && closes.length >= 3) {
    const l3 = closes.slice(-3);
    if (l3.every(v => v > z.ZG)) { side = "above"; breakoutConfirmed = true; }
    else if (l3.every(v => v < z.ZD)) { side = "below"; breakoutConfirmed = true; }
    else { side = (lastClose > z.ZG) ? "above" : (lastClose < z.ZD ? "below" : "inside"); breakoutConfirmed = false; }
  } else {
    side = (lastClose > z.ZG) ? "above" : (lastClose < z.ZD ? "below" : "inside");
  }
  const lastPenDir = (pens.length && pens[pens.length - 1].dir) ? String(pens[pens.length - 1].dir) : null;
  let trendState = "ok", effectiveTrend = trend, breakoutDir = null;
  if (breakoutConfirmed === false && side === "below") {
    note.push("收盘在 ZD 下方但未连续 3 根站稳，按原文未算有效向下离开（突破待确认）");
  } else if (breakoutConfirmed === false && side === "above") {
    note.push("收盘在 ZG 上方但未连续 3 根站稳，按原文未算有效向上离开（突破待确认）");
  }
  if (side === "below" && breakoutConfirmed !== false) {
    if (/上涨/.test(trend)) {
      trendState = "broken"; breakoutDir = "down";
      effectiveTrend = "上涨趋势已破坏（下破 中枢下沿 " + f4(z.ZD) + "，向下离开段" + (lastPenDir === "down" ? "未结束" : "") + "）";
    } else if (/盘整/.test(trend)) {
      trendState = "breakout"; breakoutDir = "down";
      effectiveTrend = "盘整向下突破（下破 中枢下沿 " + f4(z.ZD) + "，离开中枢后未回抽）";
    }
  } else if (side === "above" && breakoutConfirmed !== false) {
    if (/下跌/.test(trend)) {
      trendState = "broken"; breakoutDir = "up";
      effectiveTrend = "下跌趋势已破坏（上破 中枢上沿 " + f4(z.ZG) + "，向上离开段）";
    } else if (/盘整/.test(trend)) {
      trendState = "breakout"; breakoutDir = "up";
      effectiveTrend = "盘整向上突破（上破 中枢上沿 " + f4(z.ZG) + "）";
    }
  }
  if (trendState !== "ok") note.push("现价在最后中枢" + (side === "below" ? "下方" : "上方") + "，走势类型已按现价位置校正");
  /* v1.60.23（原文第 17 课原理一"走势终完美"）：盘整/趋势的定义主语是"某完成的走势类型"。
     最后中枢仍延伸到最新一笔时，走势类型尚未完成，此时的盘整/趋势只能算当下近似，必须标出来。 */
  const pivotClosed = (z.pen_end === undefined || z.pen_end === null) ? null : (z.pen_end < pens.length - 1);
  const finished = pivotClosed === true;
  if (pivotClosed === false)
    note.push("最后中枢仍延伸至最新笔：当前走势类型【未完成】（原理一：完成与否只能事后确认，未完成时不足以定盘整/趋势）");
  return { trend: trend, effective_trend: effectiveTrend, trend_state: trendState, breakout_dir: breakoutDir,
    strict_trend: strictTrendOf(pivots),
    osc_monitor: oscMonitorOf(pivots, pens),
    trend_history: trendHistory, position: pos, note: note.join("；") || "—",
    finished: finished, pivot_closed: pivotClosed,
    mid_yin: midYin, mid_yin_state: midYinState, mid_yin_basis: midYinBasis,
    mid_yin_reason: midYinReason.join("；") || "—", guard_filter: guard,
    guard_state: _wg.state, guard_basis: _wg.basis, guard_dif: _wg.dif, guard_dea: _wg.dea,
    breakout_confirmed: breakoutConfirmed };
}

/* ---------------- v1.60.157 原文口径补齐（走势类型/必完美/多义性/跳空/递归级别/几何力度） ----------------
   本层只做「原文可计算判据」的显式化与补口，不改既有买卖点判定：
   - gapPivotScan   原文 L1400-1401：跳空缺口本身属于最低级别中枢（缺口区间即中枢区间）
   - altDecompositions 原文 L5664-5673 + 多义性：同一走势可有两种分解，必须并列给出、并说明取哪种
   - pivotLevelChain 原文第 63 课：本级别 3 段（=次级别走势类型）构成上一级中枢，递归升级
   - geoWeakening    原文力度：同向两段的幅度/时间之比（几何判据），与 MACD 面积法并列
*/
function _mergeOverlapSeq(seq) {
  var out = [];
  for (var i = 0; i < seq.length; i++) {
    var p = seq[i];
    if (out.length) {
      var q = out[out.length - 1];
      if (p.ZD <= q.ZG && p.ZG >= q.ZD) {
        out[out.length - 1] = {
          pen_start: q.pen_start, pen_end: p.pen_end,
          ZD: Math.max(q.ZD, p.ZD), ZG: Math.min(q.ZG, p.ZG),
          GG: Math.max(q.GG, p.GG), DD: Math.min(q.DD, p.DD),
          count: q.count + p.count, merged_n: (q.merged_n || 1) + (p.merged_n || 1)
        };
        continue;
      }
    }
    out.push({ pen_start: p.pen_start, pen_end: p.pen_end, ZD: p.ZD, ZG: p.ZG,
      GG: p.GG, DD: p.DD, count: p.count, merged_n: 1 });
  }
  return out;
}

/* 跳空缺口成最低级别中枢（L1400-1401「跳空缺口就属于最低级别」）。
   缺口区间 = [前一根高, 本根低]（向上）或 [本根高, 前一根低]（向下）；
   缺口后 5 根内 ≥2 根收盘落在该区间 → 该缺口被确认成最低级别中枢；只碰到没收盘停留 → 不作中枢。 */
function gapPivotScan(klines) {
  var out = [];
  if (!klines || klines.length < 2) return { gaps: [], up: 0, down: 0, pivots: 0, note: "K线不足" };
  for (var i = 1; i < klines.length; i++) {
    var a = klines[i - 1], b = klines[i], dir = null, lo = null, hi = null;
    if (b.low > a.high) { dir = "up"; lo = a.high; hi = b.low; }
    else if (b.high < a.low) { dir = "down"; lo = b.high; hi = a.low; }
    if (!dir) continue;
    /* 缺口→中枢不能靠「碰一下」判：v1.60.157 前两版分别用「缺口当根自身重叠」「后续 low<hi / high>lo」，
       真实数据 47/47 全判吸收，零信息量。改按原文「缺口区间成为中枢区间」的可计算要件：
       后续 5 根内至少 2 根**收盘**落在缺口区间 [ZD,ZG]，才算该缺口真被当成最低级别中枢在震荡。 */
    var inGap = 0, touched = 0, jmax = Math.min(klines.length, i + 6);
    for (var j = i + 1; j < jmax; j++) {
      if (klines[j].close >= lo && klines[j].close <= hi) inGap++;
      if ((dir === "up" && klines[j].low < hi) || (dir === "down" && klines[j].high > lo)) touched++;
    }
    out.push({ idx: i, date: b.date, dir: dir, ZD: round4(lo), ZG: round4(hi),
      height: round4(hi - lo), close_in_gap: inGap, touched: touched, absorbed: inGap >= 2,
      note: inGap >= 2
        ? ("缺口后 5 根内有 " + inGap + " 根收盘落在缺口区间 → 按原文 L1400-1401 该缺口是最低级别中枢（ZD/ZG=缺口上下沿）")
        : (touched ? ("缺口只被碰到、收盘没在区间内停留（" + inGap + " 根）→ 不作中枢，按普通缺口/持续缺口处理")
          : "缺口后未回补 → 按持续缺口处理，不当中枢") });
  }
  var upN = 0, downN = 0, pivN = 0, k;
  for (k = 0; k < out.length; k++) {
    if (out[k].dir === "up") upN++; else downN++;
    if (out[k].absorbed) pivN++;
  }
  return { gaps: out, up: upN, down: downN, pivots: pivN,
    rule: "缺口区间成为中枢 = 后续 5 根内 ≥2 根收盘落在 [ZD,ZG]（只碰不算）",
    note: out.length ? ("共 " + out.length + " 个缺口，其中 " + pivN + " 个按「收盘停留 ≥2 根」确认成最低级别中枢（只碰不算）") : "无跳空缺口" };
}

/* 多义性/结合律两分解（原文 L5664-5673 线段分解定理 + 多义性）：
   分解 A：相邻区间重叠即按扩张合并（2 个就能合）→ 得到「扩张口径」中枢序列；
   分解 B：严格按 3 个本级别中枢重叠才升一级（第 63 课）→ 得到「严格口径」序列。
   取哪种：两分解一致则无歧义；不一致时展示并列并说明 A 可能把「两个走势类型的连接」误当扩张，
   当下结论以 B（严格 3）为准，A 仅作更大级别参照。 */
function altDecompositions(pivots) {
  if (!pivots || !pivots.length) return { raw: 0, rule_a: 0, rule_b: 0, ambiguous: false,
    chosen: "none", reason: "无中枢，两种分解都为空" };
  var mergedN = _mergeOverlapSeq(pivots).length;
  var chain = pivotLevelChain(pivots);
  var lv1 = chain.levels.length > 1 ? chain.levels[1].count : pivots.length;
  var ambiguous = (mergedN !== pivots.length) && (mergedN !== lv1);
  var chosen = ambiguous ? "rule_b" : (mergedN !== pivots.length ? "rule_a" : "none");
  return {
    raw: pivots.length, rule_a: mergedN, rule_b: lv1, ambiguous: ambiguous, chosen: chosen,
    reason: ambiguous
      ? ("两分解不一致（A=" + mergedN + "、B=" + lv1 + "）：A 的「2 个重叠即扩张」会把两个走势类型的连接误当扩张（原文 L2540-2549 的坑），当下取 B 严格 3 中原枢，A 仅作更大级别参照")
      : (mergedN !== pivots.length
        ? "两分解一致（A=B=" + mergedN + "），无多义性，按扩张后序列看盘"
        : "无重叠，两分解均为原序列，无多义性")
  };
}

/* 递归级别（第 63 课）：连续 ≥3 个本级别中枢区间彼此重叠 → 合成 1 个上一级中枢；
   再对上一级序列重复，最多升 3 级。返回每级中枢数与区间。 */
function pivotLevelChain(pivots) {
  var levels = [];
  if (!pivots || !pivots.length) return { levels: [], depth: 0, note: "无中枢" };
  /* 级别 0 不聚合区间：本级别多个中枢本来就互不重叠，拿 max(ZD)/min(ZG) 拼一个区间会出现 ZD>ZG 的假区间
     （v1.60.157 首版实测 bjlg_week 出 ZD=10.63/ZG=1.17），所以 0 级只报最后一座的区间。 */
  var _last0 = pivots[pivots.length - 1];
  levels.push({ level: 0, count: pivots.length, units: pivots.length,
    ZD: null, ZG: null, GG: null, DD: null,
    last: { ZD: round4(_last0.ZD), ZG: round4(_last0.ZG), GG: round4(_last0.GG), DD: round4(_last0.DD) } });
  var cur = pivots, L, guard = 0;
  for (L = 1; L <= 3; L++) {
    var ups = [], run = null;
    for (var i = 0; i < cur.length; i++) {
      var p = cur[i];
      if (!run) { run = { ZD: p.ZD, ZG: p.ZG, GG: p.GG, DD: p.DD, n: 1,
        pen_start: p.pen_start, pen_end: p.pen_end }; continue; }
      var zl = Math.max(run.ZD, p.ZD), zg = Math.min(run.ZG, p.ZG);
      if (zl <= zg) {
        run.ZD = zl; run.ZG = zg; run.n++;
        run.GG = Math.max(run.GG, p.GG); run.DD = Math.min(run.DD, p.DD);
        run.pen_end = p.pen_end;
      } else {
        if (run.n >= 3) ups.push(run);
        run = { ZD: p.ZD, ZG: p.ZG, GG: p.GG, DD: p.DD, n: 1,
          pen_start: p.pen_start, pen_end: p.pen_end };
      }
    }
    if (run && run.n >= 3) ups.push(run);
    if (!ups.length || ups.length === cur.length) break;
    guard++;
    var next = ups.map(function (r) { return { pen_start: r.pen_start, pen_end: r.pen_end,
      ZD: r.ZD, ZG: r.ZG, GG: r.GG, DD: r.DD, count: r.n }; });
    levels.push({ level: L, count: next.length, units: cur.length,
      ZD: round4(Math.max.apply(null, next.map(function (x) { return x.ZD; }))),
      ZG: round4(Math.min.apply(null, next.map(function (x) { return x.ZG; }))),
      GG: round4(Math.max.apply(null, next.map(function (x) { return x.GG; }))),
      DD: round4(Math.min.apply(null, next.map(function (x) { return x.DD; }))) });
    cur = next;
  }
  return { levels: levels, depth: levels.length - 1,
    note: levels.length > 1
      ? ("按「3 个本级别中枢重叠 = 上一级中枢」递归升级 " + (levels.length - 1) + " 级；每级中枢数 " + levels.map(function (x) { return x.count; }).join("/"))
      : "本级别连续重叠 ≥3 中枢不足，无法递归升级（不冒充更高级别）" };
}

/* 几何力度判据（原文背驰的力度轴：同向两段的幅度与时间）——
   取最后一组同向段（末段与它前面最近一段同向段）比：
   幅度比 = 后段幅度 / 前段幅度；时间比 = 后段笔数 / 前段笔数；单位力度比 = (幅度/笔数) 之比。
   背驰几何要件：幅度萎缩（<1）且单位力度萎缩（<1）。与 MACD 面积法并列，不替代。 */
function geoWeakening(segments) {
  if (!segments || segments.length < 2) return { comparable: false, reason: "线段不足 2 条" };
  var s2 = segments[segments.length - 1], s1 = null, k;
  for (k = segments.length - 2; k >= 0; k--) {
    if (segments[k].dir === s2.dir) { s1 = segments[k]; break; }
  }
  if (!s1) return { comparable: false, reason: "找不到同向的前一段（只有一段同向，无法比力度）" };
  /* 背驰比的是「围绕最后一个中枢的进入段与离开段」，不是任意历史上的同向段。
     相隔超过 4 段的同向段已不是同一对进入/离开段，硬比会得出假背驰。 */
  if (segments.length - 1 - k > 4)
    return { comparable: false, reason: "最近的同向段相隔 " + (segments.length - 1 - k) + " 段（>4），不是同一对进入/离开段，不比力度" };
  var amp1 = Math.abs(s1.high - s1.low), amp2 = Math.abs(s2.high - s2.low);
  var b1 = Math.max(1, (s1.end_pen - s1.start_pen + 1)), b2 = Math.max(1, (s2.end_pen - s2.start_pen + 1));
  var ampR = amp1 > 0 ? round4(amp2 / amp1) : null;
  var barR = round4(b2 / b1);
  var unitR = (amp1 > 0 && b1 > 0) ? round4((amp2 / b2) / (amp1 / b1)) : null;
  var weakened = (ampR !== null) && ampR < 1 && unitR !== null && unitR < 1;
  return { comparable: true, dir: s2.dir, amp_prev: round4(amp1), amp_last: round4(amp2),
    amp_ratio: ampR, bar_ratio: barR, unit_ratio: unitR, weakened: weakened,
    basis: "几何判据（同向两段幅度/时间），不看 MACD；幅度比 " + ampR + "、单位力度比 " + unitR +
      (weakened ? " → 后段力度萎缩，具背驰的力度要件" : " → 力度未萎缩，不具背驰的力度要件"),
    note: "力度萎缩只是背驰的必要条件之一，还须结构与中枢位置配合；本判据与 MACD 面积法并列，两者不一致时以「结构+位置」优先" };
}


/* 递归级别的正确单位是「走势类型」，不是「中枢」——
   原文第 63 课：本级别 3 段（次级别走势类型）构成本级别中枢；升级同理，要用本级别**走势类型**去构上一级中枢。
   引擎给的中枢序列本身已按扩张合并（互不重叠），拿中枢当单位递归恒不触发（v1.60.157 实测 6 数据集 depth 全 0），
   所以这里改以 structure.trend_history 的走势类型为单位：每段走势取其实际价格跨度，连续 3 段区间重叠 → 上一级中枢。 */
function levelChainFromTrends(trends, pens) {
  if (!trends || !trends.length) return { levels: [], depth: 0, note: "无走势类型记录" };
  var units = [], i;
  for (i = 0; i < trends.length; i++) {
    var t = trends[i], lo = null, hi = null, j;
    var a = Math.max(0, t.start_pen || 0), b = Math.min(pens.length - 1, t.end_pen === undefined ? pens.length - 1 : t.end_pen);
    for (j = a; j <= b; j++) {
      var p = pens[j];
      if (p.low !== undefined) lo = (lo === null ? p.low : Math.min(lo, p.low));
      if (p.high !== undefined) hi = (hi === null ? p.high : Math.max(hi, p.high));
    }
    if (lo === null || hi === null) { lo = Math.min(t.ZD, t.ZG); hi = Math.max(t.ZD, t.ZG); }
    units.push({ kind: t.kind, dir: t.dir, start_pen: a, end_pen: b, low: lo, high: hi });
  }
  var levels = [{ level: 0, count: units.length, unit: "走势类型",
    kinds: units.map(function (u) { return u.kind; }) }];
  var cur = units, L;
  for (L = 1; L <= 2; L++) {
    var ups = [], run = null;
    for (i = 0; i < cur.length; i++) {
      var u = cur[i];
      if (!run) { run = { low: u.low, high: u.high, n: 1, start_pen: u.start_pen, end_pen: u.end_pen }; continue; }
      var zl = Math.max(run.low, u.low), zh = Math.min(run.high, u.high);
      if (zl <= zh) { run.low = zl; run.high = zh; run.n++; run.end_pen = u.end_pen; }
      else {
        if (run.n >= 3) ups.push(run);
        run = { low: u.low, high: u.high, n: 1, start_pen: u.start_pen, end_pen: u.end_pen };
      }
    }
    if (run && run.n >= 3) ups.push(run);
    if (!ups.length) break;
    levels.push({ level: L, count: ups.length, unit: "上一级中枢",
      ZD: round4(Math.max.apply(null, ups.map(function (x) { return x.low; }))),
      ZG: round4(Math.min.apply(null, ups.map(function (x) { return x.high; }))),
      members: ups.map(function (x) { return x.n; }) });
    cur = ups.map(function (x) { return { low: x.low, high: x.high, start_pen: x.start_pen, end_pen: x.end_pen }; });
  }
  return { levels: levels, depth: levels.length - 1,
    note: levels.length > 1
      ? ("以走势类型为单位递归：本级别 " + units.length + " 段走势 → 上级中枢 " + levels[1].count + " 个（每组 " + levels[1].members.join("/") + " 段重叠）")
      : ("本级别 " + units.length + " 段走势里没有连续 ≥3 段区间重叠，按原文不足以构出上一级中枢（不冒充更高级别）") };
}

/* 多义性（段划分层面）：同一笔序列存在多种合法分解，引擎已并行算出 4 套。
   按原文「线段划分唯一性由特征序列保证」，主口径取并集规范化版；
   其余三套只作对照，数量不一致时必须在页面报出来，不能让用户以为划分唯一。 */
function segDecompositions(segs, names) {
  var out = [], i;
  for (i = 0; i < segs.length; i++) out.push({ name: names[i], count: segs[i] ? segs[i].length : 0 });
  var base = out[0].count;
  var diff = out.filter(function (x) { return x.count !== base; });
  return { variants: out, main: names[0], main_count: base, consistent: diff.length === 0,
    differing: diff.map(function (x) { return x.name + "=" + x.count; }),
    note: diff.length === 0
      ? "四套段划分数量一致（" + base + " 段），本样本无多义性"
      : ("四套段划分数量不一致（主口径 " + base + " 段；" + diff.map(function (x) { return x.name + " " + x.count; }).join("、") +
        "），按原文段划分应由特征序列唯一确定，差异处即多义性所在，页面须并列报出、不得只印主口径") };
}


/* v1.60.158 多义性第二套「完整」分解：不是换标签，而是换枢轴起点重算一遍结构。
   原文的多义性说的是：同一段走势，按不同的结合律/起点分解，会得到不同的中枢序列，
   关键级别上「哪一种更能体现当下走势」才是要选的。
   做法：把笔序列整体后移 k 个起点（k=1,2），重算线段 → 重算段中枢，得到与主口径并列的第二/第三套中枢序列。
   注意：只读对照，不参与买卖点；主口径仍为 k=0。 */
function altPivotSequences(pens, closes, extendSegments, level, shifts) {
  var out = [], i, k, list = shifts || [1, 2];
  for (i = 0; i < list.length; i++) {
    k = list[i];
    if (!pens || pens.length <= k + 4) {
      out.push({ shift: k, ok: false, reason: "笔数不足（需 >" + (k + 4) + " 笔）" });
      continue;
    }
    var subPens = pens.slice(k);
    var subSegs = buildSegmentsUnionNorm(subPens, {});
    var subPiv = buildPivotsSeg(subSegs, extendSegments, subPens, (closes || []).slice(k));
    out.push({ shift: k, ok: true,
      pen_start: k, seg_count: subSegs.length, pivot_count: subPiv.length,
      pivots: subPiv.map(function (z) {
        return { ZD: round4(z.ZD), ZG: round4(z.ZG), GG: round4(z.GG), DD: round4(z.DD),
          seg_start: (z.seg_start === undefined ? null : z.seg_start + k),
          seg_end: (z.seg_end === undefined ? null : z.seg_end + k),
          pen_start: (z.pen_start === undefined ? null : z.pen_start + k),
          pen_end: (z.pen_end === undefined ? null : z.pen_end + k) };
      }) });
  }
  return out;
}

/* 两套中枢序列的差异度量：先按「区间重叠」配对（交叠长度 > 0 视为同一座中枢的另一种划法），
   再报三件事——座数差、主口径独有座数、第二套独有座数、配对后的区间偏差（ZD/ZG 平均偏移）。 */
function pivotSequenceDiff(mainPivots, altPivots) {
  if (!mainPivots || !altPivots) return { comparable: false, reason: "缺中枢序列" };
  var used = {}, matched = [], i, j;
  var sumZD = 0, sumZG = 0, nMatch = 0;
  for (i = 0; i < mainPivots.length; i++) {
    var a = mainPivots[i], best = -1, bestOv = 0;
    for (j = 0; j < altPivots.length; j++) {
      if (used[j]) continue;
      var b = altPivots[j];
      var ov = Math.min(a.ZG, b.ZG) - Math.max(a.ZD, b.ZD);
      if (ov > bestOv) { bestOv = ov; best = j; }
    }
    if (best >= 0 && bestOv > 0) {
      used[best] = true;
      matched.push({ main_idx: i, alt_idx: best });
      sumZD += Math.abs(a.ZD - altPivots[best].ZD);
      sumZG += Math.abs(a.ZG - altPivots[best].ZG);
      nMatch++;
    }
  }
  var unmatchedMain = mainPivots.length - nMatch;
  var unmatchedAlt = altPivots.length - Object.keys(used).length;
  return { comparable: true,
    main_count: mainPivots.length, alt_count: altPivots.length,
    delta: altPivots.length - mainPivots.length,
    matched: nMatch, unmatched_main: unmatchedMain, unmatched_alt: unmatchedAlt,
    mean_zd_shift: nMatch ? round4(sumZD / nMatch) : null,
    mean_zg_shift: nMatch ? round4(sumZG / nMatch) : null,
    note: "按区间交叠配对：主口径 " + mainPivots.length + " 座、第二套 " + altPivots.length + " 座、配对 " + nMatch +
      " 座；主独有 " + unmatchedMain + "、次独有 " + unmatchedAlt +
      (unmatchedMain || unmatchedAlt ? "（有中枢只在一套分解里成立，这就是多义性的实质差异，不是等价换写法）"
        : "（两套中枢一一对应，属等价划分，多义性只体现在段端点）") };
}


/* v1.60.159 多义性会不会改结论：逐个买卖点问「它锚定的那座中枢，换一套分解还成立吗」。
   候选里已有 anchor_zd / anchor_zg（引擎判买卖点时实际用的那座中枢区间），拿它去第二套序列里找区间交叠 >0 的中枢：
   - 两套变体都找到 → anchored（结论在多义性下稳定）
   - 只有一套找到 → fragile（换起点就可能翻案，必须提示）
   - 两套都找不到 → invalidated（结论依赖主口径独有中枢，换分解即不成立）
   - 候选没有 anchor 字段 → unknown（不猜）
   注意：这里只判「锚定中枢是否还存在」，不重算买卖点本身——重算要另跑整套逻辑，属于未做项，不许含糊成「已量化」。 */
function altSensitivity(cands, altVariants) {
  var list = (cands || []).slice(), variants = (altVariants || []).filter(function (v) { return v && v.ok; }), i, j, k;
  if (!list.length) return { total: 0, anchored: 0, fragile: 0, invalidated: 0, unknown: 0, rows: [],
    note: "无买卖点候选，多义性敏感性不适用" };
  if (!variants.length) return { total: list.length, anchored: 0, fragile: 0, invalidated: 0, unknown: list.length, rows: [],
    note: "第二套分解不可用（笔数不足），无法评估敏感性" };
  var rows = [], cnt = { anchored: 0, fragile: 0, invalidated: 0, unknown: 0 };
  for (i = 0; i < list.length; i++) {
    var c = list[i];
    if (c.anchor_zd === undefined || c.anchor_zd === null || c.anchor_zg === undefined || c.anchor_zg === null) {
      cnt.unknown++; rows.push({ type: c.type, date: c.date, status: "unknown", found_in: 0, of: (altVariants || []).length });
      continue;
    }
    var found = 0;
    for (j = 0; j < variants.length; j++) {
      var piv = variants[j].pivots || [], hit = false;
      for (k = 0; k < piv.length; k++) {
        if (Math.min(c.anchor_zg, piv[k].ZG) - Math.max(c.anchor_zd, piv[k].ZD) > 0) { hit = true; break; }
      }
      if (hit) found++;
    }
    var st = found === variants.length ? "anchored" : (found === 0 ? "invalidated" : "fragile");
    cnt[st]++;
    rows.push({ type: c.type, date: c.date, dir: c.dir, anchor_zd: round4(c.anchor_zd), anchor_zg: round4(c.anchor_zg),
      found_in: found, of: variants.length, status: st });
  }
  var total = list.length;
  return { total: total, anchored: cnt.anchored, fragile: cnt.fragile, invalidated: cnt.invalidated, unknown: cnt.unknown,
    stable_ratio: round4((cnt.anchored + cnt.unknown) / total), rows: rows,
    note: "共 " + total + " 个候选：锚定中枢在两套分解都成立 " + cnt.anchored + "、只在一套成立 " + cnt.fragile +
      "、两套都不成立（依赖主口径独有中枢）" + cnt.invalidated + "、无锚定字段 " + cnt.unknown +
      "。只判锚定中枢存续，未重算买卖点本身" };
}


/* v1.60.160 多义性第二套「真重跑买卖点」：上一版只查锚定中枢存不存在（存续），
   这一版把买卖点判定本身放到第二套分解上重跑一遍，再看点集差在哪。
   做法：笔序列后移 k 笔 → 重算线段 → 重算段中枢 → 用同一套 buySellCandidates 判点；
   div 的 b_pen/c_pen 同步减 k（div 是笔序列上的背驰对，换起点后同一对笔编号变小），
   其余按原样传入（MACD/收盘/次级别仍是同一批 bar，索引不动）。
   输出点再 +k 加回主口径编号，便于对表。只读：不动主口径 cands，也不改页面主结论。 */
function altBuySellRescan(ctx, shifts) {
  var list = shifts || [1, 2], out = [], i, k, res;
  for (i = 0; i < list.length; i++) {
    k = list[i];
    var pens = (ctx && ctx.pens) || [];
    if (pens.length <= k + 4) { out.push({ shift: k, ok: false, reason: "笔数不足（需 >" + (k + 4) + " 笔）", count: 0, cands: [] }); continue; }
    var subPens = pens.slice(k);
    var subSegs = buildSegmentsUnionNorm(subPens, {});
    var subPiv = buildPivotsSeg(subSegs, ctx.extendSegments, subPens, (ctx.closes || []).slice(k));
    var divAlt = null;
    if (ctx.divMode === "recompute") {
      /* v1.60.161：不再平移主口径背驰的笔号，直接在新线段/新中枢上重算背驰对（findDivergence）。 */
      try { divAlt = findDivergence(subPens, subPiv, ctx.hist, ctx.macdRatio, ctx.difArr, ctx.dea, ctx.closes); }
      catch (e2) { divAlt = null; }
    } else if (ctx.div && ctx.div.c_pen !== undefined) {
      divAlt = {};
      for (var key in ctx.div) if (Object.prototype.hasOwnProperty.call(ctx.div, key)) divAlt[key] = ctx.div[key];
      if (divAlt.b_pen !== undefined) divAlt.b_pen = divAlt.b_pen - k;
      divAlt.c_pen = divAlt.c_pen - k;
      if (divAlt.b_pen !== undefined && divAlt.b_pen < 0) divAlt = null;
      if (divAlt && divAlt.c_pen < 0) divAlt = null;
    }
    var sink = [];
    try {
      res = buySellCandidates(subPens, subPiv, divAlt, ctx.lastClose, ctx.difLast, ctx.lower, ctx.hist,
        ctx.macdRatio, subSegs, ctx.closes, ctx.difArr, sink, undefined,
        (ctx.dea && ctx.dea.length) ? ctx.dea[ctx.dea.length - 1] : null);
    } catch (e) {
      out.push({ shift: k, ok: false, reason: "重跑异常：" + (e && e.message ? e.message : e), count: 0, cands: [] });
      continue;
    }
    /* v1.60.167：把新分解的中枢边界一起带出来，供「标签抖动 vs 结构换掉」的定性比对 */
    var _pivBox = (subPiv || []).map(function (z) {
      return { zg: round4(z.ZG), zd: round4(z.ZD) };
    });
    out.push({ shift: k, ok: true, pivot_count: subPiv.length, seg_count: subSegs.length, div_usable: !!divAlt, pivots: _pivBox,
      div_mode: (ctx.divMode === "recompute" ? "recompute" : "shift"),
      count: (res || []).length,
      cands: (res || []).map(function (c) {
        /* v1.60.165：换分解后重跑出的点也要拿次级别确认一次，否则「同一买卖点换分解后
           次级别结论会不会翻」这个问题永远答不出来。selfWin 由新分解的背驰笔号取日期。 */
        var _sw = (divAlt && divAlt.b_pen !== null && divAlt.b_pen !== undefined
          && divAlt.c_pen !== null && divAlt.c_pen !== undefined
          && divAlt.b_pen < subPens.length && divAlt.c_pen < subPens.length)
          ? [subPens[divAlt.b_pen].end_date, subPens[divAlt.c_pen].end_date] : null;
        var _sp2 = (divAlt && divAlt.c_pen !== null && divAlt.c_pen !== undefined && subPens[divAlt.c_pen])
          ? (divAlt.dir === "down" ? subPens[divAlt.c_pen].low : subPens[divAlt.c_pen].high) : null;
        var _lc2 = lowerLevelConfirm(ctx.lower, c.dir || "多", _sw, _sp2);
        var _lv2 = lowerVerifyState({ date: c.date, lower_evidence: _lc2.evidence }, ctx.lower);
        return { type: c.type, dir: c.dir, price: c.price, date: c.date,
          pen_idx: (c.pen_idx === undefined ? null : c.pen_idx + k),
          anchor_zd: c.anchor_zd, anchor_zg: c.anchor_zg,
          lower_confirm: _lc2.confirm, lower_pass: _lc2.evidence.passed === true,
          lower_state: _lv2.state, lower_coverage_state: _lv2.coverage,
          lower_fail_kind: _lv2.fail_kind || null };
      }) });
  }
  return out;
}

/* 主口径点集 vs 第二套点集的差：按「类型 + 日期」配对（价格只作参考，不复算四舍五入）。
   报 main_only（主有次无：换分解后消失的点）、alt_only（次有主无：换分解后新增的点）、both。 */
function altPointDiff(mainCands, rescans) {
  var mainList = (mainCands || []), out = [], i, j, s;
  for (i = 0; i < (rescans || []).length; i++) {
    s = rescans[i];
    if (!s || !s.ok) { out.push({ shift: s ? s.shift : null, ok: false, reason: s ? s.reason : "不可用" }); continue; }
    var used = {}, both = [], mainOnly = [], altOnly = [];
    for (j = 0; j < s.cands.length; j++) {
      var a = s.cands[j], hit = -1;
      for (var m = 0; m < mainList.length; m++) {
        if (used[m]) continue;
        if (mainList[m].type === a.type && mainList[m].date === a.date) { hit = m; break; }
      }
      if (hit >= 0) { used[hit] = true; both.push({ type: a.type, date: a.date, price_main: mainList[hit].price, price_alt: a.price }); }
      else altOnly.push({ type: a.type, date: a.date, price: a.price });
    }
    for (var n = 0; n < mainList.length; n++) if (!used[n]) mainOnly.push({ type: mainList[n].type, date: mainList[n].date, price: mainList[n].price });
    out.push({ shift: s.shift, ok: true, div_mode: (s.div_mode || "shift"), main_total: mainList.length, alt_total: s.cands.length,
      both_count: both.length, main_only: mainOnly, alt_only: altOnly,
      same: both.length === mainList.length && mainOnly.length === 0 && altOnly.length === 0,
      div_usable: s.div_usable, pivots: s.pivot_count, segs: s.seg_count });
  }
  return out;
}


/* v1.60.162 次级别确认的覆盖审计：引擎把「次级别覆盖不到这个日期」和「次级别背驰不成立」混成一句话，
   两者含义完全不同（前者是没证据，后者是有证据但反着来）。本函数按次级别数据窗口把候选分三类：
   covered（日期落在窗口内，才允许用 lower_evidence 的结论）/ before（早于窗口）/ after（晚于窗口）。
   另外把「reason 写着次级别背驰不成立、但日期根本不在窗口内」的条目单独计数，记作 mislabeled——
   这是表述错误，不是判据错误：拿不到数据不等于不成立。 */
/* v1.60.165 多义分解下的次级别确认：同一买卖点换分解后，次级别三态会不会翻？
   做法：每个变体重跑出的候选各自算三态，再按「类型+日期」与主口径配对，只报 state 变了的点。
   unverified→failed 是「补上了反证」，failed→unverified 是「证据没了」，方向相反的翻转必须分开报。 */
/* v1.60.166 配对上限审计：为什么「配对」只有个位数？
   上一版 22 个重跑点只配上 14 对，看着像方法有病。真相通常有两种：
   ① 主口径的候选本来就在次级别窗口外（压根没法验，更谈不上配对）；
   ② 日期还在、但类型变了（三卖观察换成中枢破位观察——同一天，两个名字，配不上）。
   本函数只统计「主口径里次级别真正覆盖得到」的那些点，把它们逐个去次分解里找对应项：
   找到同类型同日期 = paired；只找到同日期不同类型 = type_changed；都没有 = missing。
   这样「配对率」的分母就是可配对的真实上限，而不是候选总数——分母错了，比率就没意义。 */
/* v1.60.167 类型变/消失的定性：是「结构真换了」还是「同一结构两种叫法」？
   v1.60.166 只数了「类型变 4、消失 6」，但数量不定性——如果标签抖动，说明命名判据不稳；
   如果是结构换了，说明标签跟着变是对的。判法只看一件事：主口径那个点锚定的中枢（ZG/ZD）
   在新分解里是否仍然存在（容差 0.001，够吃掉四舍五入）：
     · 类型变 + 锚不同 / 锚不在 → structure_moved（结构换掉，标签跟着变合理）
     · 类型变 + 锚还在且数值相同 → label_flicker（同一座中枢两种叫法，是命名不稳）
     · 消失 + 锚还在 → anchor_alive_point_gone（中枢还在，是候选闸门没过）
     · 消失 + 锚不在 → anchor_gone（连中枢都没了） */
function labelDiffAudit(mainCands, rescans, mode) {
  var main = (mainCands || []), out = [], i, k, m, s;
  function hasBox(list, zg, zd) {
    if (zg === undefined || zg === null || zd === undefined || zd === null) return false;
    for (var q = 0; q < (list || []).length; q++) {
      if (Math.abs(list[q].zg - zg) < 0.001 && Math.abs(list[q].zd - zd) < 0.001) return true;
    }
    return false;
  }
  for (i = 0; i < (rescans || []).length; i++) {
    s = rescans[i];
    if (!s || !s.ok) { out.push({ mode: mode || "shift", shift: s ? s.shift : null, ok: false, reason: s ? s.reason : "不可用" }); continue; }
    var rows = [], cnt = { structure_moved: 0, label_flicker: 0, anchor_alive_point_gone: 0, anchor_gone: 0 };
    for (k = 0; k < main.length; k++) {
      var c0 = main[k];
      if (c0.lower_coverage_state !== "covered") continue;
      var exact = null, sameDate = null;
      for (m = 0; m < s.cands.length; m++) {
        var a = s.cands[m];
        if (a.date !== c0.date) continue;
        if (a.type === c0.type) { exact = a; break; }
        if (!sameDate) sameDate = a;
      }
      if (exact) continue;
      if (sameDate) {
        var sameAnch = (sameDate.anchor_zg !== null && sameDate.anchor_zg !== undefined
          && c0.anchor_zg !== null && c0.anchor_zg !== undefined
          && Math.abs(sameDate.anchor_zg - c0.anchor_zg) < 0.001
          && Math.abs(sameDate.anchor_zd - c0.anchor_zd) < 0.001);
        var v1 = sameAnch ? "label_flicker" : "structure_moved";
        cnt[v1]++;
        rows.push({ date: c0.date, from: c0.type, to: sameDate.type, verdict: v1,
          main_anchor: (c0.anchor_zg === undefined ? null : [c0.anchor_zg, c0.anchor_zd]),
          alt_anchor: (sameDate.anchor_zg === undefined ? null : [sameDate.anchor_zg, sameDate.anchor_zd]) });
      } else {
        var alive = hasBox(s.pivots, c0.anchor_zg, c0.anchor_zd);
        var v2 = alive ? "anchor_alive_point_gone" : "anchor_gone";
        cnt[v2]++;
        rows.push({ date: c0.date, from: c0.type, to: null, verdict: v2,
          main_anchor: (c0.anchor_zg === undefined ? null : [c0.anchor_zg, c0.anchor_zd]) });
      }
    }
    out.push({ mode: mode || "shift", shift: s.shift, ok: true, rows: rows, counts: cnt,
      structure_moved: cnt.structure_moved, label_flicker: cnt.label_flicker,
      anchor_alive_point_gone: cnt.anchor_alive_point_gone, anchor_gone: cnt.anchor_gone });
  }
  return out;
}

/* v1.60.168「不同结合律」——同一堆线段，中枢可以按不同的方式组合出来。
   原文的多义性不只是「换分解」，还包括「同样三段/四段，从哪一段开始算、能延伸多少」。
   主口径只是其中一种取法（贪心起于 0、构成 3 段、延伸至 9 段即标升级）。
   这里把另外四种取法也真算一遍，用来回答「换结合律到底会不会换出不同的中枢」。 */
function buildPivotsByGrouping(segments, pens, closes, o) {
  var opt = o || {};
  var ext = (opt.ext === undefined) ? 9 : opt.ext;   /* 延伸上限（含构成段） */
  var win = opt.win || 3;                            /* 构成中枢所需段数 */
  var off = opt.offset || 0;                         /* 起始偏移 */
  var stride = opt.stride || 0;                      /* >0 固定步长，0 = 贪心接在吞掉的段之后 */
  var segs = (segments || []), out = [], n = segs.length, i = off;
  while (i + win - 1 < n) {
    var k, lo = -Infinity, hi = Infinity, gg = -Infinity, dd = Infinity;
    for (k = 0; k < win; k++) {
      var sk = segs[i + k];
      lo = Math.max(lo, sk.low); hi = Math.min(hi, sk.high);
      gg = Math.max(gg, sk.high); dd = Math.min(dd, sk.low);
    }
    if (lo >= hi) { i += 1; continue; }
    var z = {
      kind: "seg", seg_start: i, seg_end: i + win - 1,
      pen_start: segs[i].start_pen, pen_end: segs[i + win - 1].end_pen,
      start_date: segs[i].start_date, end_date: segs[i + win - 1].end_date,
      ZD: round4(lo), ZG: round4(hi), GG: round4(gg), DD: round4(dd),
      count: win, upgraded: false
    };
    var j = i + win;
    while (ext > win && j < n && z.count < ext) {
      var sj = segs[j], reenter = (sj.high >= z.ZD && sj.low <= z.ZG);
      if (closes && pens && pens[sj.start_pen] && pens[sj.end_pen]) {
        var a0 = Math.max(0, pens[sj.start_pen].raw_start_idx);
        var b0 = Math.min(closes.length - 1, pens[sj.end_pen].raw_end_idx);
        var cnt = 0;
        for (var x = a0; x <= b0; x++) if (closes[x] >= z.ZD && closes[x] <= z.ZG) cnt += 1;
        reenter = cnt >= 3;
      }
      if (!reenter) break;
      z.GG = round4(Math.max(z.GG, sj.high)); z.DD = round4(Math.min(z.DD, sj.low));
      z.count += 1; z.seg_end = j; z.pen_end = sj.end_pen; z.end_date = sj.end_date;
      j += 1;
      if (z.count >= ext) z.upgraded = true;
    }
    out.push(z);
    i = stride ? i + stride : j;
  }
  return out;
}

/* 与主口径（段中枢）逐个比：ZG/ZD 同时相等算同一座，其余分「新增 / 缺失」 */
function altPivotGrouping(segments, pens, closes, candArgs) {
  var base = buildPivotsSeg(segments, 9, pens, closes);
  var VARIANTS = [
    { mode: "strict3", label: "只取 3 段、不延伸、按 3 段步进", o: { win: 3, ext: 3, stride: 3 } },
    { mode: "offset1", label: "整体后移一段再贪心", o: { win: 3, ext: 9, offset: 1 } },
    { mode: "win4", label: "四段共同定界、按 4 段步进", o: { win: 4, ext: 4, stride: 4 } },
    { mode: "cap8", label: "延伸封顶 8 段（5 段延伸即止）", o: { win: 3, ext: 8 } }
  ];
  function same(a, b) { return Math.abs(a.ZG - b.ZG) < 0.001 && Math.abs(a.ZD - b.ZD) < 0.001; }
  var rows = [];
  for (var v = 0; v < VARIANTS.length; v++) {
    var V = VARIANTS[v], alt = buildPivotsByGrouping(segments, pens, closes, V.o);
    var matched = 0, miss = [], neu = [], used = [];
    for (var i0 = 0; i0 < base.length; i0++) {
      var hit = false;
      for (var j0 = 0; j0 < alt.length; j0++) {
        if (used.indexOf(j0) >= 0) continue;
        if (same(base[i0], alt[j0])) { used.push(j0); hit = true; matched += 1; break; }
      }
      if (!hit) miss.push({ zg: base[i0].ZG, zd: base[i0].ZD, from: base[i0].start_date, to: base[i0].end_date });
    }
    for (var j1 = 0; j1 < alt.length; j1++) if (used.indexOf(j1) < 0) neu.push({ zg: alt[j1].ZG, zd: alt[j1].ZD, from: alt[j1].start_date, to: alt[j1].end_date });
    var lastBase = base.length ? base[base.length - 1] : null, lastAlt = alt.length ? alt[alt.length - 1] : null;
    var lastSame = (lastBase && lastAlt) ? same(lastBase, lastAlt) : null;
    var candN = null, candTypes = null;
    if (candArgs && candArgs.on) {
      var cs = buySellCandidates(candArgs.pens, alt, candArgs.div, candArgs.lastClose, candArgs.difLast,
        candArgs.lower, candArgs.hist, candArgs.macdRatio, candArgs.segments, candArgs.closes,
        candArgs.dif, candArgs.blocked || [], undefined,
        (candArgs.dea && candArgs.dea.length) ? candArgs.dea[candArgs.dea.length - 1] : null);
      candN = cs.length; candTypes = cs.map(function (c) { return c.type; });
    }
    rows.push({
      mode: V.mode, label: V.label, base_count: base.length, alt_count: alt.length,
      matched: matched, missing: miss, new_pivots: neu, last_same: lastSame,
      last_base: lastBase ? { zg: lastBase.ZG, zd: lastBase.ZD } : null,
      last_alt: lastAlt ? { zg: lastAlt.ZG, zd: lastAlt.ZD } : null,
      cand_count: candN, cand_types: candTypes
    });
  }
  return { base_count: base.length, variants: rows,
    note: "同口径比较：基准为段中枢（buildPivotsSeg 贪心 3 段 + 延伸 9 段）" };
}

/* v1.60.169「零确认」的根因诊断：一个候选被判 failed，到底是
     ① 次级别给了反证（opposed）
     ② 次级别压根没背驰（nodiv，无可依 ≠ 反证）
     ③ 同向但时间没落进本级别窗口（time_missed）
   并且要能回答「是不是窗口太短」：候选日期在次级别轴上有没有最近的笔、差多少。
   只看次级别笔的 end_date 轴（与 lowerLevelConfirm 用的 c_pen 同源），不做任何新判定。 */
/* v1.60.170 信号分级：三态只说明「证据状态」，这一层说明「能不能单独当入场依据」。
   规则与候选上的 actionability 一一对应，只做计数与点名，不参与任何买卖点判定。 */
/* v1.60.171 数据自洽体检：OHLC 四价必须满足 low <= min(open,close) <= max(open,close) <= high。
   含时间戳的 CSV 若列序被写错（如写成 open,close,high,low），引擎不会报错，只会算出一堆
   "收盘价在最低价之下"的K线——笔会连错、中枢会连错，而页面上看不出来。先在数据层拦。 */
function dataIntegrity(klines) {
  let rows = 0, badHL = 0, badClose = 0, badOpen = 0, badRows = 0;
  const samples = [];
  for (let i = 0; i < (klines || []).length; i++) {
    const k = klines[i];
    const o = k.open, h = k.high, l = k.low, c = k.close;
    if (![o, h, l, c].every(function (x) { return typeof x === "number" && isFinite(x); })) continue;
    rows++;
    let bad = false;
    if (h < l - 1e-9) { badHL++; bad = true; }
    if (c > h + 1e-9 || c < l - 1e-9) { badClose++; bad = true; }
    if (o > h + 1e-9 || o < l - 1e-9) { badOpen++; bad = true; }
    if (bad) { badRows++; if (samples.length < 3) samples.push(k.date); }
  }
  const rate = rows ? Math.round((badRows / rows) * 10000) / 10000 : 0;
  const _ks = klines || [];
  return {
    rows: rows, bad_rows: badRows, bad_high_low: badHL, bad_close: badClose, bad_open: badOpen,
    first_date: _ks.length ? _ks[0].date : null,
    last_date: _ks.length ? _ks[_ks.length - 1].date : null,
    bad_rate: rate, clean: rows > 0 && badRows === 0, samples: samples,
    advice: rows > 0 && badRows > 0
      ? "有" + (rate * 100) + "% 的K线四价不自洽，笔与中枢都会跟着错；先核对 CSV 列序（date,open,high,low,close,volume），再谈信号"
      : "四价自洽，可以进入笔/中枢计算"
  };
}

/* v1.60.232 数据不自洽时的"结论之前"红条：四价都不自洽的K线，笔/中枢全是错的，
   这种情况下把买卖点排在第一位等于骗人。返回空串表示干净，调用方直接拼进结果即可。 */
function dataWarnBanner(di) {
  if (!di || !di.rows || di.clean) return "";
  var rate = typeof di.bad_rate === "number" ? (di.bad_rate * 100) : 0;
  return '<div class="card data-warn" style="border:2px solid #c62828;background:#fff5f5">' +
    '<h2 style="color:#c62828;margin:0 0 6px">数据先有问题，下面所有结论都不作数</h2>' +
    '<div style="color:#8e0000;line-height:1.6"><b>' + di.bad_rows + ' / ' + di.rows + ' 根</b>四价不自洽（' +
    (rate > 0 && rate < 1 ? rate.toFixed(2) : rate.toFixed(0)) + '%）：high&lt;low ' + di.bad_high_low +
    ' 行、收盘价越界 ' + di.bad_close + ' 行、开盘价越界 ' + di.bad_open + ' 行。' +
    (di.samples && di.samples.length ? ('（示例：' + di.samples.join('、') + '）') : '') +
    '<br>典型成因：CSV 列序写错。<b>正确顺序 date,open,high,low,close,volume</b>；写成 open,close,high,low 时引擎不报错，' +
    '但笔会连反、中枢会错位，买卖点跟着全错。改完列序重跑，再谈信号。</div></div>';
}

/* v1.60.281 三层结论对账提示条：结构层/背驰层有结论、买卖点层却无候选（且非被合规门拦下）
   时，给一条橙色诊断。只提示断链，不生成操作信号，不改任何既有结论。 */
function layerConsistencyBanner(d) {
  if (!d || !d.layer_consistency) return "";
  const lc = d.layer_consistency;
  if (lc.consistent || !Array.isArray(lc.issues) || !lc.issues.length) return "";
  const esc2 = (s) => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  let rows = "";
  for (const is of lc.issues) {
    if (is.code === "BREAKOUT_NO_CANDIDATE") {
      const s = is.layer_struct || {}, c = is.layer_candidates || {};
      const dirTxt = s.breakout_dir === "up" ? "向上" : "向下";
      const lvlTxt = (s.ZG != null && s.ZD != null) ? "（中枢 " + s.ZD + "~" + s.ZG + "）" : "";
      rows += '<div style="margin-top:4px">结构层已确认<b>' + dirTxt + "突破</b>" + lvlTxt +
        "，但买卖点层无对应候选（候选 " + (c.count == null ? "?" : c.count) +
        "、被抑制 " + (c.suppressed == null ? 0 : c.suppressed) +
        "、被拦截 " + (c.blocked == null ? 0 : c.blocked) + "）：三类点尚需回抽/反抽确认，此处仅提示结构与信号未同步。</div>";
    } else if (is.code === "DIVERGENCE_NO_CANDIDATE") {
      const v = is.layer_divergence || {};
      const dirTxt = v.dir === "多" ? "多" : (v.dir === "空" ? "空" : "");
      rows += '<div style="margin-top:4px">原文背驰层扫到<b>' + dirTxt + "方向背驰</b>（hits=" +
        (v.hits == null ? "?" : v.hits) + "，trend_n=" + (v.trend_n == null ? "?" : v.trend_n) +
        (v.fallback ? "，次级别笔中枢口径" : "") + "），但买卖点层无 " + dirTxt +
        " 方向候选：" + ((v.seg_pivots != null && v.seg_pivots < 2)
          ? ("本级别段中枢仅 " + v.seg_pivots + " 座，按原文尚未构成趋势，本级别不出" + dirTxt + "方向一/二类点，需等次级别确认。")
          : "可能仍在等次级别/分型确认。") + "仅提示。</div>";
    }
  }
  if (!rows) return "";
  return '<div class="card" style="border-left:4px solid #ef6c00;background:#fff8f0">' +
    '<h2 style="color:#b34700;margin:0 0 4px;font-size:14px">结构 / 背驰 / 买卖点 三层对账提示（' +
    lc.issues.length + "）</h2>" +
    '<div style="color:#8d4e00;font-size:11px;line-height:1.6">' + rows + "</div></div>";
}

function signalGrade(cands) {
  var r = { total: 0, tradeable: 0, pending: 0, watch: 0, downgraded: 0, downgraded_opposed: 0, downgraded_nodiv: 0,
    downgraded_time: 0, data_gap: 0, no_lower: 0, historical_unverifiable: 0, current_untradeable: 0, current_watch: 0,
    watch_raw: { opposed: 0, nodiv: 0, time: 0, data_gap: 0, pending: 0, no_lower: 0 },
    tradeable_rows: [], pending_rows: [], watch_rows: [], downgraded_rows: [], data_gap_rows: [] };
  for (const c of (cands || [])) {
    r.total++;
    var a = c.actionability || "no_lower";
    if (a === "watch") {
      r.watch++; r.watch_rows.push({ type: c.type, date: c.date, raw: c.actionability_raw || null });
      var _raw = c.actionability_raw || "no_lower";
      if (_raw === "downgraded_opposed") r.watch_raw.opposed++;
      else if (_raw === "downgraded_nodiv") r.watch_raw.nodiv++;
      else if (_raw === "downgraded_time") r.watch_raw.time++;
      else if (_raw === "data_gap") r.watch_raw.data_gap++;
      else if (_raw === "pending_confirmation") r.watch_raw.pending++;
      else r.watch_raw.no_lower++;
    }
    else if (a === "tradeable") { r.tradeable++; r.tradeable_rows.push({ type: c.type, date: c.date }); }
    else if (a === "pending_confirmation") { r.pending++; r.pending_rows.push({ type: c.type, date: c.date }); }
    else if (a === "data_gap") { r.data_gap++; r.data_gap_rows.push({ type: c.type, date: c.date }); }
    else if (a === "no_lower") { r.no_lower++; }
    else {
      r.downgraded++;
      if (a === "downgraded_opposed") r.downgraded_opposed++;
      else if (a === "downgraded_time") r.downgraded_time++;
      else r.downgraded_nodiv++;
      /* v1.60.171：删掉 v1.60.170 遗留的死键 dowgradedRows（拼写残留，永远为 null）；对账里它表现成「JS 独有字段」 */
      r.downgraded_rows.push({ type: c.type, date: c.date, kind: a });
    }
  }
  /* 可交易率的分母只用「有证据的候选」：data_gap / no_lower 不参与，避免用数据缺口冲淡比例 */
  var evidenced = r.tradeable + r.downgraded;
  r.evidenced = evidenced;
  r.tradeable_rate = evidenced ? round4(r.tradeable / evidenced) : null;
  /* v1.60.379：把「历史不可验证」与「当前不可交易」分开。
     data_gap 以及 watch 里 raw=data_gap 的候选，都是候选日期落在次级别窗口外——没拿到反证，不能算否决；
     当前不可交易只统计窗口内有数据、但仍是观察/待确认/降级的候选。 */
  r.historical_unverifiable = r.data_gap + ((r.watch_raw && r.watch_raw.data_gap) || 0);
  r.current_watch = Math.max(0, r.watch - ((r.watch_raw && r.watch_raw.data_gap) || 0));
  r.current_untradeable = r.current_watch + r.downgraded + r.pending;
  r.has_lower = (r.no_lower === 0 && r.total > 0);
  return r;
}

function lowerDiagnose(cands, lowerAnalysis) {
  var rows = [], lower = lowerAnalysis || null;
  var lpens = (lower && lower.pens) ? lower.pens : [];
  var lrange = (lower && lower.meta && lower.meta.range) ? lower.meta.range : null;
  function dnum(d) { return parseFloat(String(normDate(d)).replace(/[-: ]/g, "")); }
  function nearestPen(d) {
    if (!lpens.length || !d) return null;
    var best = -1, bestGap = Infinity, bestEnd = null;
    for (var i = 0; i < lpens.length; i++) {
      var e = lpens[i].end_date;
      if (!e) continue;
      var g = Math.abs(dnum(d) - dnum(e));
      if (g < bestGap) { bestGap = g; best = i; bestEnd = e; }
    }
    return best < 0 ? null : { idx: best, end_date: bestEnd, gap: bestGap };
  }
  for (var k = 0; k < (cands || []).length; k++) {
    var c = cands[k], ev = (c.lower_evidence || {});
    rows.push({
      type: c.type, date: c.date, state: c.lower_state || "not_applicable",
      coverage: c.lower_coverage_state || "none", fail_kind: c.lower_fail_kind || null,
      lower_dir: (ev.lower_dir === undefined ? null : ev.lower_dir),
      expect_dir: (ev.expect_dir === undefined ? null : ev.expect_dir),
      window: lrange ? [lrange[0], lrange[1]] : null,
      near_pen: nearestPen(c.date),
      in_lower_range: (lrange && c.date) ? (normDate(c.date) >= normDate(lrange[0]) && normDate(c.date) <= normDateEnd(lrange[1])) : null
    });
  }
  var cnt = { confirmed: 0, opposed: 0, nodiv: 0, time_missed: 0, unverified: 0, not_applicable: 0,
    has_lower_axis: (lpens.length > 0), lower_pen_count: lpens.length };
  for (var q = 0; q < rows.length; q++) {
    var rr = rows[q];
    if (rr.state === "confirmed") cnt.confirmed++;
    else if (rr.state === "failed") {
      if (rr.fail_kind === "nodiv") cnt.nodiv++;
      else if (rr.fail_kind === "time_missed") cnt.time_missed++;
      else cnt.opposed++;
    } else if (rr.state === "unverified") cnt.unverified++;
    else cnt.not_applicable++;
  }
  cnt.total = rows.length;
  return { counts: cnt, rows: rows,
    note: "failed 三态 = 有反证 / 无可依 / 时间未落窗；unverified = 候选日期不在次级别数据范围内" };
}

function altPairAudit(mainCands, rescans, mode) {
  var main = (mainCands || []), out = [], i, j, s, m;
  for (i = 0; i < (rescans || []).length; i++) {
    s = rescans[i];
    if (!s || !s.ok) { out.push({ mode: mode || "shift", shift: s ? s.shift : null, ok: false, reason: s ? s.reason : "不可用" }); continue; }
    var covered = [], k;
    for (k = 0; k < main.length; k++) {
      if (main[k].lower_coverage_state === "covered") covered.push(main[k]);
    }
    var paired = [], changed = [], missing = [];
    for (k = 0; k < covered.length; k++) {
      var c0 = covered[k], exact = null, sameDate = null;
      for (m = 0; m < s.cands.length; m++) {
        var a = s.cands[m];
        if (a.date !== c0.date) continue;
        if (a.type === c0.type) { exact = a; break; }
        if (!sameDate) sameDate = a;
      }
      if (exact) paired.push({ type: c0.type, date: c0.date });
      else if (sameDate) changed.push({ date: c0.date, from: c0.type, to: sameDate.type });
      else missing.push({ type: c0.type, date: c0.date });
    }
    out.push({ mode: mode || "shift", shift: s.shift, ok: true, div_mode: s.div_mode || "shift",
      covered_main: covered.length, paired_count: paired.length,
      type_changed_count: changed.length, missing_count: missing.length,
      paired: paired, type_changed: changed, missing: missing });
  }
  return out;
}

function altLowerVerify(mainCands, rescans, mode) {
  var main = (mainCands || []), out = [], i, j, s, m;
  for (i = 0; i < (rescans || []).length; i++) {
    s = rescans[i];
    if (!s || !s.ok) { out.push({ mode: mode || "shift", shift: s ? s.shift : null, ok: false, reason: s ? s.reason : "不可用" }); continue; }
    var cnt = { confirmed: 0, failed: 0, unverified: 0, not_applicable: 0 }, flips = [], rows = [], gain = 0, loss = 0, paired = 0;
    for (j = 0; j < s.cands.length; j++) {
      var a = s.cands[j], st = a.lower_state || "not_applicable";
      if (st === "confirmed") cnt.confirmed++;
      else if (st === "failed") cnt.failed++;
      else if (st === "unverified") cnt.unverified++;
      else cnt.not_applicable++;
      rows.push({ type: a.type, date: a.date, state: st, coverage: a.lower_coverage_state || "none",
        fail_kind: a.lower_fail_kind || null });
      for (m = 0; m < main.length; m++) {
        if (main[m].type !== a.type || main[m].date !== a.date) continue;
        paired++;
        var ms = main[m].lower_state || "not_applicable";
        if (ms !== st) {
          if (ms === "unverified" && st === "failed") gain++;
          else if (ms === "failed" && st === "unverified") loss++;
          flips.push({ type: a.type, date: a.date, main: ms, alt: st,
            main_cov: main[m].lower_coverage_state || "none", alt_cov: a.lower_coverage_state || "none" });
        }
        break;
      }
    }
    out.push({ mode: mode || "shift", shift: s.shift, ok: true, div_mode: s.div_mode || "shift",
      total: s.cands.length, confirmed: cnt.confirmed, failed: cnt.failed, unverified: cnt.unverified,
      not_applicable: cnt.not_applicable, paired: paired, flip_count: flips.length, gain: gain, loss: loss,
      flips: flips, rows: rows });
  }
  return out;
}

function lowerCoverage(cands, lower, altPoints) {
  var list = (cands || []), w = (lower && lower.meta && lower.meta.range) ? lower.meta.range : null;
  if (!lower) return { has_lower: false, note: "未传入次级别数据，覆盖审计不适用", total: list.length,
    covered: 0, before: 0, after: 0, mislabeled: 0, rows: [], alt: { total: 0, covered: 0, outside: 0, rows: [] } };
  if (!w || w.length < 2) return { has_lower: true, note: "次级别结果缺 meta.range，无法定窗口", total: list.length,
    covered: 0, before: 0, after: 0, mislabeled: 0, rows: [], alt: { total: 0, covered: 0, outside: 0, rows: [] } };
  var from = String(w[0]), to = String(w[1]), i, rows = [], cnt = { covered: 0, before: 0, after: 0, mislabeled: 0 };
  for (i = 0; i < list.length; i++) {
    var c = list[i], d = String(c.date || ""), st = (d < from ? "before" : (d > to ? "after" : "covered"));
    var ev = c.lower_evidence || {};
    var claims = String(ev.reason || "").indexOf("次级别背驰不成立") >= 0;
    var mis = (st !== "covered" && claims);
    cnt[st]++; if (mis) cnt.mislabeled++;
    rows.push({ type: c.type, date: c.date, status: st, lower_confirm: c.lower_confirm || null,
      passed: ev.passed === true, mislabeled: mis });
  }
  /* 第二套重跑出的点同样要过这道闸：这些点的日期在次级别窗口外时，它的「次级别确认」是空的。 */
  var altRows = [], seen = {}, ac = { covered: 0, outside: 0 };
  (altPoints || []).forEach(function (q) {
    if (!q || !q.ok) return;
    [].concat(q.alt_only || [], q.main_only || [], (q.both_count ? [{ type: "both", date: null }] : [])).forEach(function (x) {
      if (!x || !x.date || x.type === "both") return;
      var key = x.type + "|" + x.date;
      if (seen[key]) return; seen[key] = true;
      var dd = String(x.date), cov = (dd >= from && dd <= to);
      if (cov) ac.covered++; else ac.outside++;
      altRows.push({ type: x.type, date: x.date, status: cov ? "covered" : (dd < from ? "before" : "after") });
    });
  });
  return { has_lower: true, window_from: from, window_to: to, total: list.length,
    covered: cnt.covered, before: cnt.before, after: cnt.after, mislabeled: cnt.mislabeled,
    rows: rows, alt: { total: altRows.length, covered: ac.covered, outside: ac.outside, rows: altRows },
    note: "次级别窗口 " + from + " ~ " + to + "；候选 " + list.length + " 个里窗口内 " + cnt.covered +
      "、窗口前 " + cnt.before + "、窗口后 " + cnt.after + "；其中把「没覆盖」说成「背驰不成立」的有 " + cnt.mislabeled + " 个" };
}

/* ---------------- 总入口 ---------------- */
/* ---------------- 课程判据（对齐 chan-course-judgments.md 第 1 节） ----------------
   P0-1 有效击穿 = 连续 3 根收盘站稳 + 顺势K（都业华第06课 / 控盘猫04）
        「终结下跌用阳线，终结上涨用阴线」；阳线须收在被击穿的高点之上（原文第 29-30 行）
   P0-3 分型打分 = 基准 30，>50 可操作（控盘猫02）
   v1.60.22 口径修正（旧实现三条判据全与原文相反，JS/Python 同错）：
     ① 参照位：旧用"同向笔终点"判继续创新低/新高（那是延续），原文线段终结看**反向临近极值**；
     ② 顺势K：旧 down→阴线、up→阳线，原文恰恰相反（终结下跌用阳线、终结上涨用阴线）；
     ③ 组合：旧 = 续创新极值 && 反向未创新极值（延续形态挂"终结"标签），
        原文 = 本笔不创新极值 && 紧接下一笔反向有效击穿。
   ⚠️ 改这里必须同步 Python 的 chan_course_marks.py 与 references/chan-course-judgments.md 第 1 节。 */
function courseBarRun(klines, refPrice, rawStart, rawEnd, brkDir, trendDir, tail) {
  /* brkDir: "down"=收盘跌破 refPrice、"up"=收盘升破 refPrice
     trendDir: 被终结的走势方向；给出时额外要求顺势K（down→阳线、up→阴线），null 表示不要求 */
  const t = (tail === undefined ? 2 : tail);
  if (rawStart === undefined || rawStart === null || rawEnd === undefined || rawEnd === null)
    return { confirmed: false, break_date: null, confirm_date: null, bars: 0, dir_bars: 0, reason: "no_raw_index" };
  const rs = Math.max(0, rawStart), re = Math.min(klines.length - 1, rawEnd);
  const head = klines.slice(rs, re + 1);
  const bars = head.concat(klines.slice(re + 1, re + 1 + t));
  if (!bars.length)
    return { confirmed: false, break_date: null, confirm_date: null, bars: 0, dir_bars: 0, reason: "no_bars" };
  const hit = brkDir === "down" ? (k => k.close < refPrice) : (k => k.close > refPrice);
  const isDir = trendDir === "down" ? (k => k.close > k.open)
    : (trendDir === "up" ? (k => k.close < k.open) : null);
  let first = -1;
  for (let p = 0; p < head.length; p++) if (hit(head[p])) { first = p; break; }
  if (first < 0)
    return { confirmed: false, break_date: null, confirm_date: null, bars: 0, dir_bars: 0, reason: "no_break" };
  let n = 0, dirBars = 0, last = null;
  for (let p = first; p < bars.length; p++) {
    if (!hit(bars[p])) break;
    n += 1;
    if (isDir && isDir(bars[p])) dirBars += 1;
    last = bars[p];
    if (n === 3) break;
  }
  if (n < 3)
    return { confirmed: false, break_date: bars[first].date, confirm_date: null,
      bars: n, dir_bars: dirBars, reason: "bars_less_than_3" };
  if (isDir && dirBars === 0)
    return { confirmed: false, break_date: bars[first].date, confirm_date: last.date,
      bars: 3, dir_bars: 0, reason: "no_dir_bar" };
  return { confirmed: true, break_date: bars[first].date, confirm_date: last.date,
    bars: 3, dir_bars: dirBars, reason: "ok" };
}

/* 线段终结（第 1 节原文口径）：
   上涨终结 = 某笔无法创出左侧临近同向高点的新高(①) && 紧接的下一笔创出左侧临近低点新低并有效击穿(②)
   下跌终结 = 对称（某笔无法创新低 && 下一笔创出左侧高点新高并有效击穿）。
   ① 用"3 根收盘站稳"判是否真的创出（插针不算）；② 用 3 根收盘 + 顺势K 判击穿有效。 */
function terminalWith3Bars(klines, pens) {
  const out = [];
  for (let i = 0; i < pens.length; i++) {
    const p = pens[i], d = p.dir;
    const prevSame = i >= 2 ? pens[i - 2] : null;   // 左侧临近同向笔（①的参照）
    const prevRev = i >= 1 ? pens[i - 1] : null;    // 左侧临近反向笔（②的参照）
    const next = i + 1 < pens.length ? pens[i + 1] : null;
    const rec = { pen_idx: i, dir: d, end_date: p.end_date, end_price: p.end_price,
      ref_price: prevSame ? prevSame.end_price : null,
      rev_ref: prevRev ? prevRev.end_price : null,
      same_break: null, break: null, no_new_extreme: null, terminal: null,
      next_pending: !next };
    if (!prevSame) { out.push(rec); continue; }
    const same = courseBarRun(klines, prevSame.end_price, p.raw_start_idx, p.raw_end_idx, d, null);
    rec.same_break = same;
    rec.no_new_extreme = !same.confirmed;
    if (next && prevRev) {
      const brkDir = d === "down" ? "up" : "down";
      const brk = courseBarRun(klines, prevRev.end_price, next.raw_start_idx, next.raw_end_idx, brkDir, d);
      rec.break = brk;
      rec.terminal = !!(rec.no_new_extreme && brk.confirmed);
    }
    out.push(rec);
  }
  return out;
}

function courseMacdArea(hist, s, e) {
  if (s === undefined || s === null || e === undefined || e === null) return null;
  const seg = hist.slice(Math.max(0, s), Math.min(hist.length, e + 1));
  if (!seg.length) return null;
  let pos = 0, neg = 0;
  for (const x of seg) { if (x > 0) pos += x; else neg += -x; }
  return { pos: round4(pos), neg: round4(neg), net: round4(pos - neg) };
}

function courseBodyRatio(k) {
  const r = k.high - k.low;
  return r <= 1e-9 ? 0 : Math.abs(k.close - k.open) / r;
}

/* 第一根K的"1/2价"：讲义只说"1/2价格"，未指定高低还是开收；本实现固定取 (high+low)/2 */
function courseHalf(k) { return (k.high + k.low) / 2; }

function scoreFractals(pro, fractals, pens, hist) {
  const penByEnd = {};
  pens.forEach((p, i) => { penByEnd[p.end_idx + ":" + p.dir] = i; });
  const areas = {};
  pens.forEach((p, i) => {
    const a = courseMacdArea(hist, p.raw_start_idx, p.raw_end_idx);
    if (a) areas[i] = a;
  });
  const out = [];
  let seenTop = 0, seenBottom = 0;
  for (let fi = 0; fi < fractals.length; fi++) {
    const f = fractals[fi], i = f.idx;
    if (i <= 0 || i >= pro.length - 1) {
      out.push({ idx: i, type: f.type, date: f.date, score: null, operable: false,
        reasons: ["edge_bar_insufficient"] });
      if (f.type === "top") seenTop += 1; else seenBottom += 1;
      continue;
    }
    const k1 = pro[i - 1], k2 = pro[i], k3 = pro[i + 1];
    const reasons = [];
    let score = 30;
    const isBottom = f.type === "bottom";
    const body3 = courseBodyRatio(k3);
    const yang3 = k3.close > k3.open, yin3 = k3.close < k3.open;
    if (isBottom) {
      if (yang3 && body3 >= 0.6 && k3.high > k1.high && k3.close > courseHalf(k1)) {
        score += 15; reasons.push("杀伤力+15：第三根实体阳线且破第一根高点、收盘高于1/2价");
      } else if (yang3 && (body3 >= 0.6 ||
        (k2.low === Math.min(k1.low, k2.low, k3.low) && (k2.high - k2.low) / Math.max(1e-9, k2.high) > 0.03))) {
        score += 10; reasons.push("次杀伤+10：第二根长下影/大阳且第三根为阳");
      } else if (yin3 && body3 < 0.5) {
        score -= 10; reasons.push("中继迹象-10：第三根阴线且实体不足");
      }
    } else {
      if (yin3 && body3 >= 0.6 && k3.low < k1.low && k3.close < courseHalf(k1)) {
        score += 15; reasons.push("杀伤力+15：第三根实体阴线且破第一根低点、收盘低于1/2价");
      } else if (yin3 && body3 >= 0.6) {
        score += 10; reasons.push("次杀伤+10：第三根实体阴线");
      } else if (yang3 && body3 < 0.5) {
        score -= 10; reasons.push("中继迹象-10：第三根阳线且实体不足");
      }
    }
    // 背离阶段：同向笔 MACD 面积递减
    const pi = penByEnd[i + ":" + (isBottom ? "down" : "up")];
    if (pi !== undefined) {
      const sameDir = [];
      for (let j = 0; j < pi; j++) if (pens[j].dir === pens[pi].dir) sameDir.push(j);
      if (sameDir.length) {
        const prevJ = sameDir[sameDir.length - 1];
        const aNow = areas[pi], aPrev = areas[prevJ];
        if (aNow && aPrev) {
          const key = pens[pi].dir === "down" ? "neg" : "pos";
          if (aPrev[key] > 1e-9 && aNow[key] < aPrev[key]) {
            score += 20; reasons.push("背离阶段+20：同向段力度衰减（MACD面积缩小）");
            const same2 = sameDir.filter(j => j < prevJ);
            if (same2.length) {
              const aPrev2 = areas[same2[same2.length - 1]];
              if (aPrev2 && aPrev2[key] > 1e-9 && aPrev[key] < aPrev2[key]) {
                score += 10; reasons.push("多次衰竭+10：连续两段衰减");
              }
            }
          }
        }
      }
    }
    // 一段走势的第一个分型：之前没有同向分型
    if (isBottom ? seenBottom === 0 : seenTop === 0) {
      score -= 15;
      reasons.push(isBottom ? "首个分型-15：下跌段第一个底分型（刹车一次停不住）" : "首个分型-15：上涨段第一个顶分型");
    }
    out.push({ idx: i, type: f.type, date: f.date, score: score, operable: score > FQ_GATE, reasons: reasons });
    if (f.type === "top") seenTop += 1; else seenBottom += 1;
  }
  return out;
}

/* v1.60.0：主口径解析。优先级 opts.pivotMode > 页面开关（globalThis.__CHAN_PIVOT_MODE）> 默认段中枢。
   引擎本身不碰 localStorage，只读全局变量，Node 侧测试不受影响。 */
function resolvePivotMode(opts) {
  const o = String((opts && opts.pivotMode) || "");
  if (o === "seg" || o === "pen") return o;
  try {
    const g = (typeof globalThis !== "undefined") ? globalThis : null;
    if (g && g.__CHAN_PIVOT_MODE === "pen") return "pen";
    if (g && g.__CHAN_PIVOT_MODE === "seg") return "seg";
  } catch (e) {}
  return "seg";
}

/* v1.60.33 可测化重构：把「背驰为空时怎么说」从 analyze 内部抽成独立函数。
   原因：v1.60.23 引入的逐门诊断（力度衰减→离开中枢→有效离开→柱同侧→黄白线同侧，
   计数单调递减、第一个 0 就是卡点）此前只能靠"恰好某个数据集没有背驰"来触发，
   本版同侧口径纠偏后所有含候选的数据集都能判出背驰，诊断分支反而没人跑了。
   抽出来后既能被 analyze 用，也能被断言直接喂夹具覆盖，不留覆盖空洞。 */
function divGateReason(div, divCands, sysPivots, pens) {
  if (div) return null;
  if (!sysPivots.length) return "K 线不足以构出中枢，无法谈背驰";
  const zLast = sysPivots[sysPivots.length - 1];
  /* v1.60.76 文案纠偏（本轮核心修正）：旧版只要最后中枢还未封盘就立刻 return
     「本级别不存在背驰」，把同一层已经成立的候选一并吞掉。实测 synth_retest_hold_30m
     （61 根、2 座中枢）上出现自相矛盾：候选 7 对，其中 up 笔 1→笔 9 的 same_side /
     dif_side / leaving / eff_leaving 全为 true，文案却写「不存在背驰」。
     原文第 17 课原理一（走势终完美）只要求「未完成时结论待确认」，并没有说「不存在」；
     而候选门位数字才是可审计的部分，不能因为最后中枢未封盘就丢掉。
     故：未封盘降为附加说明，仍继续往下报候选门位。 */
  const unfinished = (zLast.pen_end >= pens.length - 1)
    ? "最后中枢（" + f4(zLast.ZD) + "~" + f4(zLast.ZG) + "）仍延伸至最新笔，按原文此时属中枢震荡（原理一：走势类型未完成，背驰结论按待确认处理）"
    : "";
  if (!divCands.length) {
    return (unfinished ? unfinished + "；且" : "离开段存在，但") + "找不到可比的同向进入段";
  }
  const cnt = {
    pairs: divCands.length,
    raw: divCands.filter(c => c.raw_weakened).length,
    leaving: divCands.filter(c => c.leaving).length,
    eff: divCands.filter(c => c.eff_leaving || c.strong_leaving).length,
    weak: divCands.filter(c => c.strong_leaving === true && c.eff_leaving !== true).length,
    side: divCands.filter(c => c.same_side).length,
    axis: divCands.filter(c => c.dif_side).length,
    dom: divCands.filter(c => c.side_dominant).length
  };
  const seq = [
    ["力度衰减", cnt.raw, "原文三要素没过：离开段 MACD 面积没有小于进入段，或 DIF 跟着创了新高/新低，或两段不同侧"],
    ["离开中枢", cnt.leaving, "离开段没越过 ZG/ZD，整体仍在中枢内震荡"],
    ["有效离开", cnt.eff, "越出中枢不足中枢高度的 1%（插针），且段内收盘未连续 3 根站稳"],
    ["柱同侧（原文：向上看红柱、向下看绿柱）", cnt.side, "两段所比的柱面积不在 0 轴同一侧，无可比面积"],
    ["黄白线同侧", cnt.axis, "两段 DIF 均值跨 0 轴，属跨轴比较"]
  ];
  /* v1.60.227：力度门是原文三要素，卡在这里就必须说清卡在哪一条，不能再拿「0.7 倍」当理由 */
  let weakenDetail = "";
  if (cnt.raw === 0 && divCands.length) {
    const c0 = divCands[0];
    const ab = Number(c0.area_b) || 0, ac = Number(c0.area_c) || 0;
    const ar = ab > 0 ? (ac / ab) : null;
    weakenDetail = "（首个候选：面积比 " + (ar === null ? "不可比" : ar.toFixed(3))
      + (ab > 0 && ac < ab ? "，已小于进入段" : "，未小于进入段")
      + "；DIF " + (c0.dif_confirm ? "未创同向新极值" : "跟着创了同向新极值")
      + "；" + (c0.new_extreme ? "价格创新极值" : "价格未创新极值")
      + "；两段" + (c0.same_side ? "同侧" : "不同侧")
      + "；量比 " + (c0.vol_ratio === null || c0.vol_ratio === undefined ? "无成交量数据" : c0.vol_ratio.toFixed(3) + (c0.vol_ok ? "（量缩，与面积同向）" : "（量增，与原辅助项相反）")) + "）";
  }
  let blocked = null;
  for (const it of seq) if (it[1] === 0) { blocked = it; break; }
  const head = (unfinished ? unfinished + "；" : "") + "背驰为空，逐门诊断：候选对 " + cnt.pairs
    + " → 力度衰减 " + cnt.raw + " → 离开中枢 " + cnt.leaving
    + " → 有效离开 " + cnt.eff + "（其中仅越出≥1%中枢高、未达成 3 根收盘 " + cnt.weak + "）"
    + " → 柱同侧 " + cnt.side + "（其中单边主导 " + cnt.dom + "） → 黄白线同侧 " + cnt.axis;
  return blocked
    ? head + "；最早卡死在【" + blocked[0] + "】：" + blocked[2] + (blocked[0] === "力度衰减" ? weakenDetail : "")
    : head + "；各门均有通过者，但没有一对同时全过";
}

/* ================= v1.60.175 原文定义补全（四块 + 完成分档） ================= */

/* 1) 级别递归（原文 L5486-5488 / L1239 / L2966-2967 / L2971-2972 / L7202-7206）
   原文链条：线段 → 本级别中枢（≥3 个连续次级别走势类型重叠）→ 本级别走势类型 →
   按同一规则（f2(an)=an+1）递归出上一级别的中枢与走势类型。
   原文同时说死两件事：①级别「从最严格的意义上说」由中枢延伸、扩展的定义确认，
   与 5/30 分钟、日线等时间周期无关；②「延伸不能超过 5 段，一旦出现 6 段延伸，
   加上形成中枢本身那三段」共 9 段即构成更大级别的中枢。
   故本函数以线段为 a0，逐层做「3 单位重叠成枢 → 该枢作为上一层单位」，延伸满 9 单位标 upgraded。
   与 level_offset（笔数 3/9/27 折算）并列输出，互不覆盖。 */
function levelRecursion(segments) {
  const levels = [];
  let units = (segments || []).map(function (s, i) {
    return { lo: s.low, hi: s.high, kind: "seg", src: i, seg_start: i, seg_end: i };
  });
  let lv = 1;
  while (units.length >= 3 && lv <= 8) {
    const piv = [];
    let i = 0;
    while (i + 2 < units.length) {
      const a = units[i], b = units[i + 1], c = units[i + 2];
      const lo = Math.max(a.lo, b.lo, c.lo), hi = Math.min(a.hi, b.hi, c.hi);
      if (!(lo < hi)) { i += 1; continue; }
      const z = {
        level: lv, unit_start: i, unit_end: i + 2,
        ZD: round4(lo), ZG: round4(hi),
        DD: round4(Math.min(a.lo, b.lo, c.lo)), GG: round4(Math.max(a.hi, b.hi, c.hi)),
        count: 3, upgraded: false,
        seg_start: a.seg_start, seg_end: a.seg_end
      };
      let j = i + 3;
      while (j < units.length) {
        const u = units[j];
        if (u.hi >= z.ZD && u.lo <= z.ZG) {
          z.DD = round4(Math.min(z.DD, u.lo));
          z.GG = round4(Math.max(z.GG, u.hi));
          z.count += 1;
          z.unit_end = j;
          z.seg_end = u.seg_end;
          j += 1;
          if (z.count >= 9) z.upgraded = true;
        } else break;
      }
      piv.push(z);
      i = j;
    }
    if (!piv.length) break;
    levels.push({
      level: lv, units_in: units.length, units_out: piv.length,
      upgraded_n: piv.filter(function (z) { return z.upgraded; }).length,
      pivots: piv.map(function (z) {
        return { unit_start: z.unit_start, unit_end: z.unit_end, ZD: z.ZD, ZG: z.ZG,
          DD: z.DD, GG: z.GG, count: z.count, upgraded: z.upgraded,
          seg_start: z.seg_start, seg_end: z.seg_end };
      })
    });
    units = piv.map(function (z) { return { lo: z.DD, hi: z.GG, kind: "pivot", seg_start: z.seg_start, seg_end: z.seg_end }; });
    lv += 1;
  }
  return {
    base_unit: "线段",
    levels: levels,
    depth: levels.length,
    max_level: levels.length,
    rule: "原文 L5486-5488：线段→本级别中枢→本级别走势类型→按同一规则递归上一级；L1239：中枢=至少三个连续次级别走势类型重叠；L2966-2967：延伸 6 段+构成 3 段共 9 段升为更大级别中枢；L7202-7206：级别与时间周期、笔数无关",
    caliber: "递归级别（原文口径）。level_offset 是笔数折算，只作旧口径对照，不参与本函数"
  };
}

/* 2) 区间套 N 层（原文第 66 课 L2297-2313）
   原文：「某大级别的转折点，可以通过不同级别背驰段的逐级收缩范围而确定……先找到其背驰段，
   然后在次级别图里找出相应背驰段在次级别里的背驰段，将该过程反复进行下去，直到最低级别」。
   每层的硬条件：方向与待确认信号相反、本层背驰成立、数据覆盖信号日期、背驰段区间被上一层包含。
   只有一层时明确不叫区间套（不得伪装成通过）。 */
/* v1.60.176 级别主口径：递归（原文）与笔数折算（工程）并列，由页面开关选择。
   原文 L5486-5488「有了线段，就可以定义 1 分钟的中枢，然后按递归的方法逐步定义 5 分钟、30 分钟、日……」
   L7202-7206「级别本质上与时间无关」；L2966-2967「延伸 6 段 + 构成 3 段 = 9 段升为更大级别中枢」。
   折算口径（3 段=本级别、9 段=+1、27 段=+2）只是同一中枢吞了几段，是工程近似，不许冒充递归层级。
   本块只决定「标签走哪套」，不改中枢数量、不改买卖点、不改背驰。 */
const LS_RULE = "原文 L5486-5488（线段→中枢→走势类型递归，递归口径的定义）/ L2528-2535（3 段/9 段数量平衡，笔数折算口径的定义）/ L2966-2967（9 段升级）/ L7202-7206（级别与时间无关）";
const LS_LABELS = {
  recursion: "递归级别（原文）：以线段为 a0，每 3 单位重叠成枢、满 9 单位升级，枢的 [DD,GG] 为上一层单位",
  offset: "笔数折算（工程近似）：3 段本级别 / 9 段 +1 级 / 27 段 +2 级，只是段数换算"
};
function levelStandardResolve(opts) {
  const o = opts && opts.levelStandard;
  if (o === "recursion" || o === "offset") return o;
  const g = (typeof globalThis !== "undefined") ? globalThis : null;
  if (g && g.__CHAN_LEVEL_STD === "offset") return "offset";
  if (g && g.__CHAN_LEVEL_STD === "recursion") return "recursion";
  return "recursion";
}
function recursionOffOf(segStart, segEnd, lvRec) {
  if (!lvRec || !Array.isArray(lvRec.levels) || typeof segStart !== "number" || typeof segEnd !== "number") {
    return { off: 0, layer: 1, pivot: null };
  }
  for (let li = lvRec.levels.length - 1; li >= 1; li--) {
    const L = lvRec.levels[li];
    for (let k = 0; k < L.pivots.length; k++) {
      const p = L.pivots[k];
      const s0 = (typeof p.seg_start === "number") ? p.seg_start : p.unit_start;
      const s1 = (typeof p.seg_end === "number") ? p.seg_end : p.unit_end;
      if (s0 <= segStart && s1 >= segEnd) {
        return { off: L.level - 1, layer: L.level,
          pivot: { level: L.level, ZD: round4(p.ZD), ZG: round4(p.ZG), count: p.count } };
      }
    }
  }
  return { off: 0, layer: 1, pivot: null };
}
function levelStandardView(lvRec, segPivots, chosen) {
  const list = [];
  let agree = 0, diff = 0;
  for (let k = 0; k < (segPivots || []).length; k++) {
    const z = segPivots[k];
    const r = recursionOffOf(z.seg_start, z.seg_end, lvRec);
    const lo = (typeof z.level_offset === "number") ? z.level_offset : 0;
    const same = (r.off === lo);
    if (same) agree += 1; else diff += 1;
    list.push({
      seg_start: z.seg_start, seg_end: z.seg_end,
      level_offset: lo, level_recursion_off: r.off, level_recursion_layer: r.layer,
      recursion_pivot: r.pivot, agree: same
    });
  }
  return {
    chosen: (chosen === "offset") ? "offset" : "recursion",
    default: "recursion",
    options: ["recursion", "offset"],
    labels: { recursion: LS_LABELS.recursion, offset: LS_LABELS.offset },
    rule: LS_RULE,
    depth: (lvRec && typeof lvRec.depth === "number") ? lvRec.depth : 0,
    pivots: list,
    agree_n: agree, diff_n: diff,
    note: "两套口径并列：递归层级从「线段→中枢→走势类型」长出来（原文），笔数折算只是段数换算（工程近似）；"
      + "chosen 只决定页面标签走哪套，不改中枢数量、不改买卖点与背驰"
  };
}

/* ================= v1.60.177：原文口径补全（买卖点主口径 / 完成判定第三证据 / 区间套自跨度） ================= */
const PS_RULE = "原文口径：买卖点只按位置判（L2320 一买=趋势背驰 / 第 17 课 二买=一买后首次回调不破低点 / L3056 三买=离开中枢后反抽不重回）；工程门槛集（60% 回抽、divWeak 过滤）只作对照";
const PS_LABELS = { original: "原文口径（位置判）", engineering: "工程门槛集（60% 回抽 + divWeak）" };
function pointStandardResolve(opts) {
  const o = opts || {};
  if (o.pointStandard === "original" || o.pointStandard === "engineering") return o.pointStandard;
  const g = (typeof globalThis !== "undefined") ? globalThis.__CHAN_POINT_STD : undefined;
  if (g === "original" || g === "engineering") return g;
  return "original";
}
function pointStandardView(rawPts, cands, chosen) {
  const raw = (rawPts && rawPts.points) || [];
  const eng = cands || [];
  const key = function (x) { return String(x.type || "") + "|" + String(x.date || "").slice(0, 10); };
  const rawKeys = {}, engKeys = {};
  for (const x of raw) rawKeys[key(x)] = true;
  for (const x of eng) engKeys[key(x)] = true;
  /* counts 按「点」计（同键重复不算丢），并保证 both + 独有 = 各自总数 */
  let matchedRaw = 0, matchedEng = 0;
  for (const x of raw) if (engKeys[key(x)]) matchedRaw++;
  for (const x of eng) if (rawKeys[key(x)]) matchedEng++;
  const both = matchedRaw, onlyRaw = raw.length - matchedRaw, onlyEng = eng.length - matchedEng;
  /* v1.60.653：量能档字段必须一起带出来，否则原文口径点集在页面上看不到它（白名单拷贝会静默丢掉新字段） */
  const pts = (chosen === "original" ? raw : eng).map(function (x) {
    return { type: x.type, dir: x.dir, date: x.date, price: (x.price === undefined ? null : x.price),
      pen: (x.pen === undefined ? (x.pen_idx === undefined ? null : x.pen_idx) : x.pen), basis: x.basis || null,
      energy_tier: x.energy_tier || null,
      energy_ratio: (x.energy_ratio === undefined ? null : x.energy_ratio),
      energy_note: x.energy_note || null, hold_hint: x.hold_hint || null,
      energy_hold: (x.energy_hold === undefined ? null : x.energy_hold),
      energy_n: (x.energy_n === undefined ? null : x.energy_n),
      energy_hold_fast: (x.energy_hold_fast === undefined ? null : x.energy_hold_fast),
      energy_src: x.energy_src || null, energy_scale: x.energy_scale || null,
      energy_conf: x.energy_conf || null, energy_wait: x.energy_wait || null,
    sell_confirm: x.sell_confirm || null,
    buy_confirm: x.buy_confirm || null,
      buy_quality: x.buy_quality || null,
    buy_grade: x.buy_grade || null,
    buy_cost: x.buy_cost || null,
    /* v1.60.668：一卖成色的原始数值（先只采集验证，卡面在数据成立后才渲染） */
    sell_quality: x.sell_quality || null,
    /* v1.60.669：一卖量能档（放量/缩量），卖侧第三个独立判据 */
    sell_vol: x.sell_vol || null,
      energy_nodata: (x.energy_nodata ? true : false) };
  });
  return {
    chosen: chosen, options: ["original", "engineering"], labels: PS_LABELS, rule: PS_RULE,
    counts: { original: raw.length, engineering: eng.length, both: both, only_original: onlyRaw, only_engineering: onlyEng },
    points: pts,
    note: (onlyRaw + onlyEng)
      ? ("两套点集差 " + (onlyRaw + onlyEng) + " 个（原文独有 " + onlyRaw + " / 门槛独有 " + onlyEng + "）；主口径 = " + PS_LABELS[chosen] + "，另一套仅对照，不得混用")
      : ("两套点集完全一致（" + both + " 个），主口径 = " + PS_LABELS[chosen])
  };
}
function lowestLevelOf(lowers) {
  const ls = lowers || [];
  const last = ls.length ? ls[ls.length - 1].label : null;
  return { level: last, layer_count: ls.length,
    rule: "原文 L1239「次级别不能无限下去」：级别不是无限可分的，区间套必须有一个数据可达的底盘",
    note: (last ? ("本机最深一层 = " + last + "；1 分钟免费历史只有最近 4 个交易日（新浪 1023 根，2026-11-23 起），"
      + "而 5 分钟级区间套窗口中位 20 天、p90 42 天，比它能覆盖的长得多——所以底盘由数据可达性决定，不是实现缺口")
      : "未接次级别数据，不构成区间套") };
}
function intervalNesting(lowers, direction, targetDate, selfRange, selfSpan) {
  const items = (lowers || []).filter(function (x) { return x && x.analysis; });
  const expect = (direction === "多") ? "down" : "up";
  const layers = [];
  let prev = (selfRange && selfRange.length === 2) ? selfRange.slice() : null;
  /* v1.60.177：上层背驰段自己的时间跨度先入列——第一层候选也必须落在它内部 */
  let prevSpan = (selfSpan && selfSpan.length === 2 && selfSpan[0] && selfSpan[1])
    ? [dtKey(selfSpan[0]), dtKey(selfSpan[1])] : null;
  for (let k = 0; k < items.length; k++) {
    const lbl = items[k].label || ("次级别" + (k + 1));
    const la = items[k].analysis;
    const _sliced = (items[k].span_sliced === true);
    const _spanIn = (items[k].span && items[k].span.length === 2)
      ? [dtKey(items[k].span[0]), dtKey(items[k].span[1])] : null;
    /* v1.60.176：次级别背驰取信号日附近那根，不是「最后一根」。
       原实现用 la.divergence（= 切片里最新背驰），深历史切片（信号后仍有 30 天数据）会系统性错位。 */
    let d = (la && la.divergence) || {};
    let dDate = (d && d.date) ? dtKey(d.date) : null;
    if (targetDate && la && Array.isArray(la.divergence_candidates) && la.divergence_candidates.length) {
      const t0 = dtKey(targetDate);
      const tms = new Date(t0.slice(0, 10)).getTime();
      let best = null, bestGap = Infinity;
      for (const _c0 of la.divergence_candidates) {
        /* 候选只带 b_pen/c_pen：补 date/pen_idx/price，否则按日选必全空 */
        const c = Object.assign({}, _c0);
        const _pi = (c.c_pen !== undefined && c.c_pen !== null) ? c.c_pen : c.pen_idx;
        if (Array.isArray(la.pens) && _pi !== undefined && _pi !== null && la.pens[_pi]) {
          const _p = la.pens[_pi];
          c.pen_idx = _pi;
          if (!c.date) c.date = (_p.end_date || _p.start_date || "");
          if (c.price === undefined) c.price = (_p.dir === "down" ? _p.low : _p.high);
          c._s = dtKey(_p.start_date || _p.end_date || "");
          c._e = dtKey(_p.end_date || _p.start_date || "");
          c._lo = _p.low; c._hi = _p.high;
        }
        if (!c || !c.date) continue;
        const cd = dtKey(c.date);
        /* v1.60.177：单位为「天」——毫秒会让日期接近度压过时间窗/价格包含（1e9 ms 只有 11.5 天），
           与 PY 的天数口径不一致，导致同一信号两端挑到不同背驰段 */
        const gap = Math.abs(new Date(cd.slice(0, 10)).getTime() - tms) / 86400000;
        /* 同日优先；同等地优先「信号前 15 个自然日内」的，避免取到信号之后才出现的背驰 */
        const late = (cmpDateTime(cd, t0) > 0) ? 1 : 0;
        const _ok = (c.weakened && c.same_side && c.dir === expect) ? 0 : 1e12;
        /* 双维收缩：时间落上层背驰段跨度内、价格落上层区间内，优先 */
        let _inT = 1, _inP = 1;
        if (prevSpan && c._s && c._e) _inT = (cmpDateTime(c._s, prevSpan[0]) >= 0 && cmpDateTime(c._e, prevSpan[1]) <= 0) ? 0 : 1;
        if (prev && typeof c._lo === "number" && typeof c._hi === "number") _inP = (c._lo >= prev[0] - 1e-9 && c._hi <= prev[1] + 1e-9) ? 0 : 1;
        const score = _ok + _inT * 1e9 + _inP * 1e6 + gap + late * 3;
        if (score < bestGap) { bestGap = score; best = c; }
      }
      if (best) { d = best; dDate = dtKey(best.date); }
    }
    let windowOk = null;
    if (targetDate && la && la.meta && la.meta.range) {
      const t = dtKey(targetDate);
      const r0 = dtKey(la.meta.range[0]), r1 = dtKey(la.meta.range[1]);
      windowOk = (cmpDateTime(r0, t) <= 0 && cmpDateTime(t, r1) <= 0);
    }
    const dirOk = (d.dir === expect);
    const hit = !!(d.weakened && d.same_side && dirOk);
    let seg = null;
    if (d.pen_idx !== undefined && d.pen_idx !== null && la.pens && la.pens[d.pen_idx]) {
      const p = la.pens[d.pen_idx];
      seg = [round4(p.low), round4(p.high)];
    }
    let contained = null;
    if (seg && prev) {
      contained = (seg[0] >= prev[0] - 1e-9 && seg[1] <= prev[1] + 1e-9);
    }
    layers.push({
      layer: k + 1, level: lbl, window_ok: windowOk,
      /* v1.60.642：「逐信号取证台账」要显示每层切了多少根，卡片读的是 slice_bars，
         但这里从来没给过这个字段 → 页面上永远印「undefined根」（真机 601398 日线实测 4 处）。
         这里补真实根数：优先用次级别分析自己的 meta.kline_count，退而用切片长度。 */
      slice_bars: (la && la.meta && la.meta.kline_count) || (la && Array.isArray(la.klines) ? la.klines.length : null),
      dir: (d.dir === undefined ? null : d.dir), expect_dir: expect, dir_ok: dirOk,
      weakened: !!d.weakened, same_side: !!d.same_side, hit: hit,
      seg_range: seg, prev_range: (prev ? prev.slice() : null), contained: contained,
      price: (d.price === undefined ? null : d.price), div_date: dDate,
      data_span: _spanIn, sliced: _sliced, span_ok: (_spanIn ? windowOk : null)
    });
    if (seg) prev = seg;
    if (d && d._s && d._e) prevSpan = [d._s, d._e];
  }
  const passed = layers.length >= 2 && layers.every(function (x) {
    return x.hit && x.window_ok !== false && x.contained !== false;
  });
  return {
    layers: layers, layer_count: layers.length, passed: passed,
    rule: "原文第 66 课 L2297-2313：大级别背驰段→次级别图里找该背驰段内部的背驰段→反复到最低级别；每层须同向、背驰成立、时间落窗，且背驰段区间被上一层包含（逐级收缩）",
    note: (layers.length >= 2) ? null : "只接了一层次级别数据，不构成区间套（原文要求逐级收缩），passed 恒 false"
  };
}

/* ================= v1.60.177：区间套按上层背驰段「切片」实现 =================
   原文 L2297-2313 要求的是「在次级别图里，找该背驰段内部的背驰段」——次级别只看全历史、
   再按日期挑一根最近的背驰，等于允许它取到背驰段之外的另一波（v1.60.176 的 28 次检验
   0 通过正是这样来的：15 分钟层拿到的是 4 个月后那一波，价格区间自然不嵌套）。
   这里改成：先用上层背驰段的时间跨度把次级别 K 线切出来，再在这段里做完整分析、再找背驰。
   切完仍不嵌套就是真不嵌套，不再有「选错候选」的余地。 */
/* v1.60.177：信号所在走势的起点。区间套要看的是「背驰段所在的那一整段走势」——
   只切最后一笔会把背驰的比较基准（前一段）切掉，导致段内永远没有可比段（v1.60.177 初版实测 463 次仅 3 次成立）。
   起点取该走势最后一个中枢的「进入段」起点：中枢 pen_start 的前一笔。 */
function trendStartDateOf(pens, pivots, beforeDate) {
  if (!pens || !pens.length) return null;
  const bd = beforeDate ? dtKey(beforeDate) : null;
  let z = null;
  for (const p of (pivots || [])) {
    const pe = pens[p.pen_end];
    const endD = pe ? dtKey(pe.end_date) : "";
    if (bd && endD && cmpDateTime(endD, bd) > 0) continue;
    z = p;
  }
  if (!z) return null;
  let idx = Math.max(0, (z.pen_start === undefined ? 0 : z.pen_start) - 1);
  /* v1.60.177 修正：中枢记录的笔索引偶有错位，会算出「起点晚于信号日」的窗口（切出 0 根）。
     这里向前回溯到第一个不晚于信号日的笔起点，保证窗口恒为 [起, 止] 合法区间。
     v1.60.196：带时分时按完整时间回溯，不再按日把当天更早的笔算进来。 */
  while (idx > 0) {
    const p = pens[idx];
    const sd = p ? dtKey(p.start_date) : "";
    if (sd && (!bd || cmpDateTime(sd, bd) <= 0)) break;
    idx--;
  }
  const p0 = pens[idx];
  const sd0 = p0 ? dtKey(p0.start_date) : "";
  return (sd0 && (!bd || cmpDateTime(sd0, bd) <= 0)) ? sd0 : (pens[0] ? dtKey(pens[0].start_date) : null);
}
function sliceKlinesBySpan(klines, span) {
  if (!klines || !klines.length) return [];
  if (!span || !span[0] || !span[1]) return klines.slice();
  /* v1.60.196：窗口任一端带时分就按完整时间切；只有日期才按日切。
     旧版一律 slice(0,10)，30 分钟套 5 分钟时同一天 09:45/10:30/14:45/15:00 被抹平，
     窗口首尾会多吞/漏算 K 线。 */
  const a = dtKey(span[0]), b = dtKey(span[1]);
  const exact = dtHasTime(a) || dtHasTime(b);
  return klines.filter(function (k) {
    const d = dtKey(k.date);
    if (exact) return cmpDateTime(d, a) >= 0 && cmpDateTime(d, b) <= 0;
    const dd = d.slice(0, 10);
    return dd >= a.slice(0, 10) && dd <= b.slice(0, 10);
  });
}
function intervalNestingSliced(selfRange, selfSpan, targetDate, direction, levelKlines, minBars, segOriginal) {
  const expect = (direction === "多") ? "down" : "up";
  /* v1.60.196：撤销固定 24 根的工程门槛。原文只要求「结构成笔/成段」，
     不再拿根数当准入；切片非空就做完整 analyze，笔数不足 3 才记结构不足。 */
  const minN = 1;
  const layers = [], skipped = [], attempts = [];
  let prev = (selfRange && selfRange.length === 2) ? selfRange.slice() : null;
  /* v1.60.177：窗口 = 走势起点 → 信号日（含背驰的比较基准段），不再只切最后一笔 */
  let prevSpan = (selfSpan && selfSpan[0])
    ? [dtKey(selfSpan[0]), dtKey(targetDate || selfSpan[1] || "")] : null;
  if (prevSpan && cmpDateTime(prevSpan[0], prevSpan[1]) > 0) prevSpan = [prevSpan[1], prevSpan[1]];
  prevSpan = prevSpan || null;
  let k = 0, cross = false, gap = null;
  /* v1.60.181：每层数据自身的覆盖区间（起止日 + 根数），覆盖不到窗口的级别不是「判据不成立」，而是「数据没有」 */
  const cov = levelKlines.map(function (L, i) {
    const kk = (L && L.klines) || [];
    return { level: (L && L.label) || ("次级别" + (i + 1)), bars: kk.length,
      start: (kk.length ? dtKey(kk[0].date) : null),
      end: (kk.length ? dtKey(kk[kk.length - 1].date) : null) };
  });

  /* v1.60.178：次级别不是固定粒度。原文 L5486-5488 的级别是递归定义出来的，
     「30 分钟的次级别」在某个背驰段窗口里可能是 15 分钟、也可能根本不成形。
     所以按顺序试：相邻级别先试，不成形（根数不足 / 无同向背驰）就试更低级别，
     跳过的级别与原因全部记进 skipped_levels——这不是放宽判据，是不拿固定粒度冒充原文。 */
  while (k < levelKlines.length) {
    if (!prevSpan) {
      const L0 = levelKlines[k] || {};
      const _lbl0 = L0.label || ("次级别" + (k + 1));
      attempts.push({ layer: layers.length + 1, level: _lbl0, slice_bars: 0,
        div_n_in_slice: 0, outcome: "no_self_span" });
      layers.push({ layer: layers.length + 1, level: _lbl0, sliced: true,
        slice_bars: 0, data_span: null, full_bars: (L0.klines || []).length, window_ok: null, hit: false,
        contained: null, note: "上层没有可用的背驰段跨度为界，无法切片（原文要求先定大级别背驰段）" });
      break;
    }
    const span0 = prevSpan.slice();
    let accept = null, acceptK = -1, accAn = null, accPick = null, lastFail = null;
    gap = null;
    for (let j = k; j < levelKlines.length; j++) {
      const L = levelKlines[j] || {};
      const lbl = L.label || ("次级别" + (j + 1));
      const full = Array.isArray(L.klines) ? L.klines : [];
      /* v1.60.181 覆盖闸：本级别数据起点晚于窗口起点、或终点早于窗口终点 → 数据没有，不是判据不成立。
         此时立刻停止向下试（更低的级别起点只会更晚），已成立的上层照常收尾，passed 不受数据缺口影响。 */
      const _st = full.length ? dtKey(full[0].date) : null;
      const _en = full.length ? dtKey(full[full.length - 1].date) : null;
      const _ws = dtKey(span0[0]), _we = dtKey(span0[1]);
      if (!full.length || (_st && cmpDateTime(_st, _ws) > 0) || (_en && cmpDateTime(_en, _we) < 0)) {
        const _why = (!full.length || (_st && _st > _ws)) ? "level_starts_after_window" : "level_ends_before_window";
        skipped.push({ level: lbl, layer: layers.length + 1, why: "no_coverage", basis: _why,
          level_span: [_st, _en], data_span: [_ws, _we], slice_bars: 0, full_bars: full.length });
        attempts.push({ level: lbl, layer: layers.length + 1, slice_bars: 0, div_n_in_slice: 0,
          outcome: "no_coverage", basis: _why, data_span: [_ws, _we], level_span: [_st, _en] });
        gap = { level: lbl, layer: layers.length + 1, why: "no_coverage", basis: _why,
          level_span: [_st, _en], window: [_ws, _we] };
        break;
      }
      const sl = sliceKlinesBySpan(full, span0);
      if (sl.length < 3) {
        skipped.push({ level: lbl, layer: layers.length + 1, why: "slice_too_short",
          slice_bars: sl.length, min_bars: 3, structural_min_pens: 3 });
        attempts.push({ layer: layers.length + 1, level: lbl, slice_bars: sl.length,
          div_n_in_slice: 0, outcome: "slice_too_short" });
        lastFail = { layer: layers.length + 1, level: lbl, sliced: true, slice_bars: sl.length,
          data_span: span0.slice(), full_bars: full.length, window_ok: true, hit: false, contained: null,
          note: "上层背驰段内本级别只有 " + sl.length + " 根（不足 3 根，连一笔都成不了），已改试更低级别" };
        continue;
      }
      const an = analyze(sl, { level: lbl, seg_original: (segOriginal === undefined ? true : segOriginal) });
      /* v1.60.196：结构闸替代根数闸。原文要求先成笔、再成段/中枢；
         切片不足 3 笔时不算“判据不成立”，记结构不足并下试更低级别。 */
      if (!an.pens || an.pens.length < 3) {
        const _pn = an.pens ? an.pens.length : 0;
        skipped.push({ level: lbl, layer: layers.length + 1, why: "slice_too_short",
          slice_bars: sl.length, min_bars: 3, structural_pens: _pn });
        attempts.push({ layer: layers.length + 1, level: lbl, slice_bars: sl.length,
          div_n_in_slice: 0, outcome: "slice_too_short" });
        lastFail = { layer: layers.length + 1, level: lbl, sliced: true, slice_bars: sl.length,
          data_span: span0.slice(), full_bars: full.length, window_ok: true, hit: false, contained: null,
          note: "上层背驰段内本级别 " + sl.length + " 根只成 " + _pn + " 笔（<3 笔），走势结构不足，已改试更低级别" };
        continue;
      }
      /* v1.60.177：段内背驰按「原文 OR 口径」（L2284-2286）取，不再先过工程门槛 */
      const candsDiv = ((an.divergence_original && an.divergence_original.pairs) || []).concat(an.divergence_candidates || []);
      let pick = null, pickScore = "";
      for (const c of candsDiv) {
        const pi = (c.c_pen !== undefined && c.c_pen !== null) ? c.c_pen : c.pen_idx;
        if (pi === undefined || pi === null || !an.pens || !an.pens[pi]) continue;
        const p = an.pens[pi];
        const cd = String(p.end_date || p.start_date || "").slice(0, 10);
        const hasOr = (c.cond_a_zero_dif !== undefined || c.cond_b_area_smaller !== undefined || c.grade !== undefined);
        const orOk = hasOr
          ? (c.cond_a_zero_dif === true || c.cond_b_area_smaller === true || c.grade === "double")
          : (c.weakened === true);
        const rec = { dir: p.dir, weakened: orOk,
          same_side: (c.side_ok !== false) && (c.same_side !== false) && orOk,
          date: cd, price: round4(p.dir === "down" ? p.low : p.high),
          seg: [round4(p.low), round4(p.high)],
          span: [String(p.start_date || cd).slice(0, 10), String(p.end_date || cd).slice(0, 10)],
          grade: (c.grade === undefined ? null : c.grade), caliber: hasOr ? "原文OR" : "工程" };
        if (rec.dir === expect && rec.weakened && rec.same_side) {
          if (!pick || cd >= pickScore) { pickScore = cd; pick = rec; }
        }
      }
      const dirOk = pick ? (pick.dir === expect) : false;
      const hit = !!(pick && pick.weakened && pick.same_side && pick.dir === expect);
      let contained = null;
      if (pick && prev) contained = (pick.seg[0] >= prev[0] - 1e-9 && pick.seg[1] <= prev[1] + 1e-9);
      const rec = { layer: layers.length + 1, level: lbl, sliced: true, slice_bars: sl.length,
        data_span: span0.slice(), full_bars: full.length, window_ok: true,
        dir: (pick ? pick.dir : null), expect_dir: expect, dir_ok: dirOk,
        weakened: !!(pick && pick.weakened), same_side: !!(pick && pick.same_side), hit: hit,
        seg_range: (pick ? pick.seg : null), prev_range: (prev ? prev.slice() : null),
        contained: contained, price: (pick ? pick.price : null), div_date: (pick ? pick.date : null),
        div_n_in_slice: candsDiv.length, div_caliber: (pick ? pick.caliber : null), div_grade: (pick ? pick.grade : null),
        level_index: j,
        note: hit ? null : "切片内没有同向且背驰成立的次级别背驰段（本级别不成形，已改试更低级别）" };
      if (hit) {
        attempts.push({ layer: layers.length + 1, level: lbl, slice_bars: sl.length,
          div_n_in_slice: candsDiv.length, outcome: "hit", div_date: pick.date });
        accept = rec; acceptK = j; accAn = an; accPick = pick; break;
      }
      skipped.push({ level: lbl, layer: layers.length + 1, why: "no_same_side_div",
        slice_bars: sl.length, div_n_in_slice: candsDiv.length });
      attempts.push({ layer: layers.length + 1, level: lbl, slice_bars: sl.length,
        div_n_in_slice: candsDiv.length, outcome: "no_same_side_div" });
      lastFail = rec;
    }
    if (!accept) {
      /* v1.60.181：有数据但判据不成立的层必须照常记失败（否则 gap 会把真失败吞掉）；
         gap 只用于「所有已有数据的层都成立、只是再往下没数据」这种情况的收尾说明。 */
      if (lastFail) { const lf = Object.assign({}, lastFail); delete lf.level_index; layers.push(lf); }
      break;
    }
    if (gap) break;
    if (acceptK > k) cross = true;
    layers.push(accept);
    prev = accept.seg_range.slice();
    /* 逐级收缩：下一层窗口 = 本层该走势的起点 → 本层背驰日 */
    const _ts = trendStartDateOf(accAn.pens, accAn.pivots, accPick.date);
    prevSpan = [(_ts || accPick.span[0]), accPick.date];
    if (cmpDateTime(prevSpan[0], prevSpan[1]) > 0) prevSpan = [prevSpan[1], prevSpan[1]];
    layers[layers.length - 1].next_window = prevSpan.slice();
    k = acceptK + 1;
  }
  const passed = layers.length >= 2 && layers.every(function (x) {
    return x.hit && x.window_ok !== false && x.contained !== false;
  });
  /* v1.60.179：不通过必须给原因，不许只给一个 false 让人猜 */
  let failReason = null, failLayer = null;
  if (!passed) {
    if (!layers.length) failReason = gap ? "coverage_gap_at_first_level" : "no_self_span";
    if (!layers.length && gap) failLayer = gap.level;
    else if (layers.length < 2) failReason = "only_one_layer";
    else {
      for (let _i = 0; _i < layers.length; _i++) {
        const _x = layers[_i];
        if (!_x.hit) {
          failLayer = _x.layer;
          failReason = (_x.note && _x.note.indexOf("只有") >= 0) ? "all_levels_too_short" : "no_same_side_div_at_lowest";
          break;
        }
        if (_x.window_ok === false) { failLayer = _x.layer; failReason = "window_broken"; break; }
        if (_x.contained === false) { failLayer = _x.layer; failReason = "layer_not_contained"; break; }
      }
      if (!failReason) failReason = "unknown";
    }
  }
  return {
    layers: layers, layer_count: layers.length, passed: passed,
    passed_strict: (passed && !cross),
    coverage_gap: gap,
    coverage_stop: !!gap,
    deepest_level: (function () {
      let d = null;
      for (const _a of attempts) {
        if (_a.outcome !== "no_coverage" && _a.outcome !== "no_self_span") d = _a.level;
        if (_a.outcome === "no_self_span") break;
      }
      return d;
    })(),
    levels_coverage: cov,
    fail_reason: failReason, fail_layer: failLayer, attempts: attempts,
    skipped_levels: skipped,
    level_pick: (layers.length ? (cross ? "跨级（相邻级别在该窗口内不成形）" : "相邻级别") : null),
    rule: "原文第 66 课 L2297-2313：大级别背驰段→次级别图里找该背驰段内部的背驰段→反复到最低级别；每层须同向、背驰成立、时间落窗，且背驰段区间被上一层包含（逐级收缩）。次级别按递归级别定义取，不固定为相邻时间粒度",
    note: (layers.length >= 2) ? null : "只接了一层次级别数据，不构成区间套（原文要求逐级收缩），passed 恒 false"
  };
}
/* 3) 背驰原文口径（原文 L2284-2286）
   「回抽 0 轴的黄白线再次下跌不创新低，而且柱子的面积是明显小于第 1 段的，一般来说，
     只要其中一个符合就可以是一个背弛的信号，两个都满足就更标准了。」
   故：cond_a = 黄白线回抽零轴后不创新极值；cond_b = 同侧柱面积严格小于前段；
   两者取「或」；两个都满足记 grade=double（更标准）。
   本函数不使用 0.7 或任何面积阈值（阈值的版本见 divergence 主口径）。 */
/* v1.60.232 同一条性能改写：原文口径背驰（OR 判据）也去掉了每对候选的 filter/slice。
   面积用前缀和、DIF 极值按笔缓存、回零轴按「中间反向笔」缓存、零轴宽松档按 i 缓存。 */
/* v1.60.256 R1：原文 OR 判据的中枢口径回退（2026-12-01）
   问题（真实数据实测）：pivot_mode=seg 时段中枢普遍只有 1 个（601398/300750/AAPL/601398m30
   四个真实样本 segPivots 全为 1）。此时 divergenceOriginal 的 countLE 在唯一中枢之前恒 0、
   之后恒 1，ci-cj 永远为 0 —— 一次也不扫，返回 scanned=0/hits=0，页面却同时显示阈值口径
   有成对背驰，同一份数据两个背驰口径互相打脸。
   原文第 24/27 课：盘整背驰围绕「中枢」比较前后两段，趋势背驰须「至少两个同向中枢」。
   一个中枢不是不能判，而是当前实现把它判成了空气。这里不擅自改判据数学，只做口径回退：
   主口径中枢不足两个、或按主口径一扫都扫不出时，改用笔中枢（工程上公认的次级别近似）
   重扫一次，并把 basis / fallback / main_scanned 一并落盘，让页面能说清「这条结论是按哪套中枢算的」。 */
function divergenceOriginalCtx(pens, mainPiv, penPiv, hist, dif, dea, close) {
  const a = divergenceOriginal(pens, mainPiv || [], hist, dif, dea, close);
  const nMain = (mainPiv || []).length, nPen = (penPiv || []).length;
  a.basis = "主口径中枢（" + nMain + " 个）";
  a.fallback = false;
  a.main_scanned = a.scanned;
  a.main_pivots = nMain;
  if (nPen > nMain && (nMain < 2 || a.scanned === 0)) {
    const b = divergenceOriginal(pens, penPiv, hist, dif, dea, close);
    if (b.scanned > 0) {
      b.basis = "笔中枢（主口径 " + nMain + " 个中枢不足以跨中枢比较，回退笔中枢 " + nPen + " 个）";
      b.fallback = true;
      b.main_scanned = a.scanned;
      b.main_pivots = nMain;
      return b;
    }
  }
  return a;
}
/* v1.60.464：把「这一遍是按哪一档口径算的」写进结果本身。
   v457/v460/v461 三个开关在 v463 搬上界面后，同一台机器可能在不同档之间切换；
   报告、台账、卡面必须能回答「这个数字是哪一档算的」，而不是靠用户记得自己勾过什么。 */
function _divSwitches464() {
  const w = (typeof window === "undefined") ? null : window;
  const done = !!(w && w.__chainDone === true);
  const conf = !!(w && w.__chainConf === true);
  const mainOnly = !(w && w.__mainOnlyPiv === false);
  const segConf = !!(w && w.__chainSegConf === true);
  return { chain_done: done, chain_conf: conf, chain_seg_conf: segConf, main_only: mainOnly,
           mode: (segConf ? "segconf" : (done ? (conf ? "done+conf" : "done") : (conf ? "conf" : "default"))),
           precedence: "segconf > both > conf > done > default", adopted: "default" };
}

function divergenceOriginal(pens, pivots, hist, dif, dea, close) {
  const pairs = [];
  let scanned = 0;
  const N = pens.length;
  if (!N) return { pairs: pairs, scanned: 0, hits: 0, double_n: 0, trend_n: 0, leave_lookahead: null, chain_done: null, chain_conf: null, chain_both: null, chain_segconf: null, switches: _divSwitches464(),
    threshold: "none（按原文「满足其一即可」，不使用面积阈值；两个都满足记 double）",
    rule: "原文 L2284-2286：黄白线回抽 0 轴后再次不创新低/新高，或柱子面积明显小于前段，满足其一即为背驰信号，两者都满足更标准；本口径只用实测面积，不按 ×2 外推",
    caliber: "原文口径（OR 判据）；divergence 主口径（0.7 阈值 + 四道同侧门）保持不变，两者并列" };
  const posH = hist ? _pfx(hist, h => Math.max(0, h)) : null;
  const negH = hist ? _pfx(hist, h => Math.max(0, -h)) : null;
  const penMax = [], penMin = [];
  if (dif) {
    for (let k = 0; k < N; k++) {
      const lo = Math.max(0, pens[k].raw_start_idx), hi = Math.min(dif.length - 1, pens[k].raw_end_idx);
      let mx = -Infinity, mn = Infinity;
      for (let x = lo; x <= hi; x++) { const v = dif[x]; if (v > mx) mx = v; if (v < mn) mn = v; }
      penMax.push(mx); penMin.push(mn);
    }
  }
  const pv = pivots || [];
  /* 回零轴事件按笔缓存：该笔 DIF 区间内是否穿过 0 轴 */
  const zeroCross = new Array(N).fill(null);
  if (dif && dea && close) {
    for (let k = 0; k < N; k++) {
      const rs = pens[k].raw_start_idx, re2 = Math.min(pens[k].raw_end_idx, dif.length - 1);
      let hit = false, prevSign = 0;
      for (let x = rs; x <= re2; x++) {
        const v = dif[x];
        if (v === 0) { hit = true; break; }
        const sg = (v > 0) ? 1 : -1;
        if (prevSign !== 0 && sg !== prevSign) { hit = true; break; }
        prevSign = sg;
      }
      zeroCross[k] = hit;
    }
  }
  const pStarts = pv.map(p => p.pen_start);
  const countLE = function (x) {
    let lo = 0, hi = pStarts.length;
    while (lo < hi) { const m = (lo + hi) >> 1; if (pStarts[m] <= x) lo = m + 1; else hi = m; }
    return lo;
  };
  const prevOf = new Array(N);
  let pk = -1;
  for (let i = 0; i < N; i++) {
    while (pk + 1 < pv.length && pv[pk + 1].pen_end < i) pk += 1;
    prevOf[i] = pk >= 0 ? pv[pk] : null;
  }
  const zeroLooseOf = new Array(N).fill(false);
  if (dif && dea && close) {
    for (let i = 0; i < N; i++) {
      const pz = prevOf[i];
      if (!pz) continue;
      const plo = pens[pz.pen_start].raw_start_idx;
      const phi = Math.min(pens[pz.pen_end].raw_end_idx, dif.length - 1, close.length - 1);
      if (phi < plo) continue;
      let sumC = 0, cntC = 0, maxDist = 0, crossed = false, prevVal = null;
      for (let x = plo; x <= phi; x++) { sumC += close[x]; cntC += 1; }
      const avgClose = cntC ? (sumC / cntC) : 0;
      for (let x = plo; x <= phi; x++) {
        const ad = Math.max(Math.abs(dif[x]), Math.abs(dea[x]));
        if (ad > maxDist) maxDist = ad;
        const v = dif[x] - dea[x];
        if (prevVal !== null && v * prevVal < 0) crossed = true;
        prevVal = v;
      }
      zeroLooseOf[i] = (avgClose > 0 && ((maxDist / avgClose) <= 0.03 || crossed));
    }
  }
  for (let i = N - 1; i >= 0; i--) {
    const c = pens[i];
    const ci = countLE(i);
    if (!ci) continue;
    const dir = c.dir;
    const posC = _rangeSum(posH, c.raw_start_idx, c.raw_end_idx);
    const negC = _rangeSum(negH, c.raw_start_idx, c.raw_end_idx);
    const areaC = dir === "up" ? posC : negC;
    let priorCache = null;
    let priorCacheCi = -1;  /* v1.60.449：缓存失效键（c 笔之前的中枢座数） */
    let priorLvlStop = 0;   /* v1.60.449：同向累计是否因跨级别中断 */
    /* v1.60.453：断链到底是「升级枢夹在中间」还是「次级别枢夹在中间」。
       实测 130 份 21,297 处断链 100% 是 lv0↔lv1（升级枢），次级别 0 处（v1.60.451 已把 -1 枢滤出链）。
       以前只有 level_filtered 一个布尔，报告只能写「跨级别」，说不清是哪一种、也没法证明次级枢那条收紧真的生效。 */
    let priorLvlKind = "";
    let priorLvlFirst = false;
    /* v1.60.454：把 v1.60.451 那条收紧的**反事实**算在同一个循环里。
       451 的效果此前只在 4,000 对窗口上测过（430/608 翻转、30,912→31,090），全量口径一直欠着。
       这里在每次缓存失效时，用同一套 v449 级别判据、但**不滤次级别枢**再走一遍链，
       得到「若不收紧」的 run 数；两套 run 逐对比较即可在**每份样本自己的全量对**上给出升格/降格数，
       不依赖窗口、也不需要跑第二次 analyze。 */
    let priorCacheOld = null;
    /* v1.60.456：升级枢「跳读」反事实。段口径的断链 179,399 处全是升级枢（lv1）夹在中间（v453 已证）。
       一个自然的想法是「跳过那座升级枢，直接比两侧的本级枢」——如果两侧 lv0 区间不重叠，趋势就能立住。
       这里用同一套口径、但只取 lv0 走链，得到「若允许跳读」的 run 数；跳读到底有没有收益，
       必须用真实数据的翻转数说话，不是听起来合理就能改判据。 */
    let priorCacheJump = null;
    let priorJumpTry = 0;
    let priorLastUp = false;   /* v1.60.456：本级链末端那座是不是升级枢（lv1） */
    let priorChainN = 0;       /* v1.60.456：链里参与比较的枢数（=0 说明前枢全被级别过滤掉） */
    let priorCachePre = 0;     /* v1.60.457：链为空时旧行为（按枢数计 run），只作 A/B 反事实 */
    for (let j = i - 2; j >= 0; j--) {
      const b = pens[j];
      if (b.dir !== dir) continue;
      const cj = countLE(j);
      if (ci - cj === 0) continue;
      scanned += 1;
      const posB = _rangeSum(posH, b.raw_start_idx, b.raw_end_idx);
      const negB = _rangeSum(negH, b.raw_start_idx, b.raw_end_idx);
      const areaB = dir === "up" ? posB : negB;
      const newExtreme = (dir === "up") ? (c.high > b.high) : (c.low < b.low);
      const lastB = pv[ci - 1];
      const leaving = (dir === "up") ? (c.high > lastB.ZG) : (c.low < lastB.ZD);
      /* v1.60.459「未来函数」体检（只测不改）：这里判 c「离开中枢 B」用的是 pv[ci-1] 的 **最终** ZG/ZD
         （含 c 之后才延伸进来的段）。对历史对来说，等于拿未来数据当证据。`prevOf[i]` 是「c 之前已走完的
         最后一座枢」（pen_end < i），用它重算一次离开，就是「当时已知」口径。
         实测 130 份窗口 62,231 对里 49,763 对（80.0%）的 B 枢在 c 之后还在延伸；按当时口径重算，
         趋势→盘整 4,497 对、盘整→趋势 0 对（只降不升），与我此前「升级枢误判同向」的猜测不同——
         真正的问题是拿未来区间判历史离开。链接（中枢链）本身也带同样的未来函数（10,970 对 / 趋势 5,008），
         本轮只披露、不改默认：只改离开、不改链，两半不一致，下一轮一起改。 */
      const knownB = prevOf[i];
      const leavingKnown = knownB ? ((dir === "up") ? (c.high > knownB.ZG) : (c.low < knownB.ZD)) : false;
      const leaveLookahead = (lastB && lastB.pen_end !== undefined && lastB.pen_end > i);
      if (!newExtreme || !leaving) continue;
      const sideOk = (areaB > 1e-9 && areaC > 1e-9);
      let difConfirm = false;
      if (dif) difConfirm = (dir === "up") ? (penMax[i] < penMax[j]) : (penMin[i] > penMin[j]);
      let zeroRetrace = false, zeroCrossPen = -1;
      if (dif && dea && close) {
        let midPen = -1;
        for (let m = i - 1; m > j; m--) { if (pens[m].dir !== dir) { midPen = m; break; } }
        if (midPen >= 0) { zeroCrossPen = midPen; zeroRetrace = !!zeroCross[midPen]; }
      }
      const condA = !!(zeroRetrace && difConfirm);
      const condB = !!(sideOk && areaC < areaB);
      if (!(condA || condB)) continue;
      /* v1.60.449：缓存必须按「c 笔之前的中枢座数」失效。旧版整个函数只算一次（priorCache===null 才算），
         于是所有背驰对共用第 1 对（最新那对）的前方中枢数，越往历史越离谱——实测 130 份 62,231 对里
         大量 pair 的「前方同向中枢」与它自己的 c 笔位置无关。 */
      if (priorCache === null || priorCacheCi !== ci) {
        const prior = pv.filter(p => p.pen_start <= i);
        let priorCnt = prior.length;
        /* v1.60.457：v1.60.451 把次级别枢滤出链，但链被滤成空时这里仍旧回落成 prior.length（按枢数计 run）——
           等于又拿次级别枢当同级别证据，451 的收紧在这条支路上漏了。原文「趋势背驰须同级别两个同向中枢」，
           一座本级枢都没有就没有同级别证据，只能算盘整。旧行为留作反事实（priorCachePre）供披露。 */
        let lvlStop = 0, lvlKind = "", lvlFirst = false;
        /* v1.60.451：本级趋势链只认本级别与升级枢（次级别枢 -1 不算同级别证据） */
        const chainPv = (typeof window === "undefined" || window.__mainOnlyPiv !== false) ? prior.filter(p => pivLevelOf(p) >= 0) : prior;
        if (chainPv.length) {
          let run = 1;
          const _lvLast = pivLevelOf(chainPv[chainPv.length - 1]);
          priorLastUp = (_lvLast === 1);
          priorChainN = chainPv.length;
          for (let k2 = chainPv.length - 1; k2 > 0; k2--) {
            const a2 = chainPv[k2 - 1], b2 = chainPv[k2];
            /* v1.60.449：跨级别（含 upgraded 合成的更高一级中枢）不与本级别比区间高低 */
            if (!pivSameLevel(a2, b2) || pivLevelOf(b2) !== _lvLast) {
              lvlStop = 1;
              lvlKind = (Math.min(pivLevelOf(a2), pivLevelOf(b2)) <= -1) ? "sub" : "up";
              /* v1.60.453：断在第几次比较上，决定「这条断链到底改不改结论」。
                 k2 === 末位 = 最近两座中枢就跨级别 → run 只有 1 → 这条对只能算盘整（真实影响）。
                 run>=2 之后才断 = 趋势已由更新的一对同级别中枢立住，断链只截短链长，不改结论。 */
              lvlFirst = (k2 === chainPv.length - 1);
              break;
            }
            if (dir === "down" && b2.ZG < a2.ZD) run += 1;
            else if (dir === "up" && b2.ZD > a2.ZG) run += 1;
            else break;
          }
          priorCnt = run;
          priorCachePre = run;
        } else {
          /* 链被级别过滤成空：旧行为把 prior.length 当 run，现改为 0（无同级别证据） */
          priorCachePre = prior.length;
          priorCnt = 0;
        }
        /* v1.60.454 反事实：同一套 v449 级别判据，但中枢集合不过滤次级别枢（= v1.60.450 及之前的口径） */
        priorCacheOld = prior.length;
        if (prior.length) {
          let runOld = 1;
          const _lvLastOld = pivLevelOf(prior[prior.length - 1]);
          for (let k3 = prior.length - 1; k3 > 0; k3--) {
            const a3 = prior[k3 - 1], b3 = prior[k3];
            if (!pivSameLevel(a3, b3) || pivLevelOf(b3) !== _lvLastOld) break;
            if (dir === "down" && b3.ZG < a3.ZD) runOld += 1;
            else if (dir === "up" && b3.ZD > a3.ZG) runOld += 1;
            else break;
          }
          priorCacheOld = runOld;
        }
        priorCache = priorCnt;
        priorCacheCi = ci;
        /* v1.60.456：跳读反事实——只留 lv0（本级）枢，跨过中间的升级枢再比区间。
           priorCnt 走的是「逐座相邻、遇级差即停」；这里走的是「lv0 序列相邻」，两套 run 一比，
           就能知道「升级枢挡住的那段趋势，跳过去能不能立住」。 */
        {
          const lv0Only = prior.filter(p => pivLevelOf(p) === 0);
          let runJump = 1;
          if (lv0Only.length >= 2) {
            priorJumpTry = 1;
            for (let k4 = lv0Only.length - 1; k4 > 0; k4--) {
              const a4 = lv0Only[k4 - 1], b4 = lv0Only[k4];
              if (dir === "down" && b4.ZG < a4.ZD) runJump += 1;
              else if (dir === "up" && b4.ZD > a4.ZG) runJump += 1;
              else break;
            }
          }
          priorCacheJump = lv0Only.length ? runJump : 0;
        }
        priorLvlStop = lvlStop;   /* v1.60.449：跟缓存一起存，别让它从上一次配对漏过来 */
        priorLvlKind = lvlKind;
        priorLvlFirst = lvlFirst;
      }
      /* v1.60.460：开窗口开关 window.__chainDone 时，改用「链只用已走完枢」的判决 */
      let scope = (priorCache >= 2 && leaving) ? "趋势背驰" : "盘整背驰";
      const scopeOld = (priorCacheOld >= 2 && leaving) ? "趋势背驰" : "盘整背驰";
      /* v1.60.460 反事实：链只用「c 之前已走完」的枢（pen_end < c）。v1.60.459 已查明离开判定那边
         80.9% 的对用了 c 之后仍在延伸的枢，链这边同源——`prior` 取 `pen_start <= c`，会把 c 自己所在的
         未走完枢算进链，它的 ZG/ZD 同样可能带未来。这里只算不改，先看判决会不会翻。 */
      /* v1.60.462：三个口径开关原先各自覆盖 scope（__chainDone 先赋值、__chainConf 后赋值），
         两个同时打开时 conf 静默覆盖 done；而「既已走完又已确认」的交集口径从没被算过。
         这里把 done / conf / both 三集合统一算一次，run 数用一个实现，再按明确优先级取口径：
         both（两开关同开）> conf > done > default。默认分支一字不动。 */
      const _lvlOn462 = (typeof window === "undefined" || window.__mainOnlyPiv !== false);
      const _setOf462 = function (f) {
        const s0 = pv.filter(f);
        return _lvlOn462 ? s0.filter(function (p) { return pivLevelOf(p) >= 0; }) : s0;
      };
      const _runOf462 = function (set) {
        if (!set.length) return 0;
        let r = 1;
        const lvLast = pivLevelOf(set[set.length - 1]);
        for (let k = set.length - 1; k > 0; k--) {
          const a = set[k - 1], b = set[k];
          if (!pivSameLevel(a, b) || pivLevelOf(b) !== lvLast) break;
          if (dir === "down" && b.ZG < a.ZD) r += 1;
          else if (dir === "up" && b.ZD > a.ZG) r += 1;
          else break;
        }
        return r;
      };
      const priorDoneSet = _setOf462(function (p) { return p.pen_end !== undefined && p.pen_end < i; });
      const priorConfSet = _setOf462(function (p) { return p.pen_start <= i && p.confirmed !== false; });
      const priorBothSet = _setOf462(function (p) { return p.pen_end !== undefined && p.pen_end < i && p.confirmed !== false; });
      const chainDoneN = priorDoneSet.length, chainConfN = priorConfSet.length, chainBothN = priorBothSet.length;
      const priorCntDone = _runOf462(priorDoneSet);
      const priorCntConf = _runOf462(priorConfSet);
      const priorCntBoth = _runOf462(priorBothSet);
      const chainUnconfN = _setOf462(function (p) { return p.pen_start <= i && p.confirmed === false; }).length;
      /* v1.60.466：段口径确认制的反事实。段中枢若连「构成线段都还没封口」就不该当同级别趋势证据；
         笔中枢没有线段可依，仍按 confirmed。只算不改，进档靠 window.__chainSegConf。 */
      const _segConfOf466 = function (p) {
        if (p && p.kind === "seg") return p.seg_confirmed !== false;
        return p.confirmed !== false;
      };
      const priorSegConfSet = _setOf462(function (p) { return p.pen_start <= i && _segConfOf466(p); });
      const chainSegConfN = priorSegConfSet.length;
      const chainSegUnconfN = _setOf462(function (p) { return p.pen_start <= i && !_segConfOf466(p); }).length;
      const priorCntSegConf = _runOf462(priorSegConfSet);
      const __CHAIN_DONE = (typeof window !== "undefined" && window.__chainDone === true);
      const __CHAIN_CONF = (typeof window !== "undefined" && window.__chainConf === true);
      const __CHAIN_SEGCONF = (typeof window !== "undefined" && window.__chainSegConf === true);
      const scopeDone = (priorCntDone >= 2 && leaving) ? "趋势背驰" : "盘整背驰";
      const scopeConf = (priorCntConf >= 2 && leaving) ? "趋势背驰" : "盘整背驰";
      const scopeSegConf = (priorCntSegConf >= 2 && leaving) ? "趋势背驰" : "盘整背驰";
      const scopeBoth = (priorCntBoth >= 2 && leaving) ? "趋势背驰" : "盘整背驰";
      let chainMode = "default";
      if (__CHAIN_DONE && __CHAIN_CONF) { scope = scopeBoth; chainMode = "done+conf"; }
      else if (__CHAIN_CONF) { scope = scopeConf; chainMode = "conf"; }
      else if (__CHAIN_DONE) { scope = scopeDone; chainMode = "done"; }
      /* 段口径确认制永远最后一道：它比 conf 更严，同开时取更严的那个 */
      if (__CHAIN_SEGCONF) { scope = scopeSegConf; chainMode = (chainMode === "default" ? "segconf" : chainMode + "+segconf"); }
      pairs.push({
        b_pen: j, c_pen: i, dir: dir,
        type: (dir === "up") ? "top" : "bottom",
        price: round4(dir === "up" ? c.high : c.low),
        date: c.end_date,
        level_filtered: priorLvlStop === 1,
        level_break: (priorLvlStop === 1) ? priorLvlKind : null,
        level_break_first: (priorLvlStop === 1) ? priorLvlFirst : null,
        main_only_chain: (typeof window === "undefined" || window.__mainOnlyPiv !== false),
        area_b: round4(areaB), area_c: round4(areaC),
        area_ratio: (areaB > 1e-9) ? round4(areaC / areaB) : null,
        side_ok: sideOk, new_extreme: newExtreme, leaving: leaving,
        dif_confirm: difConfirm, zero_retrace: zeroRetrace, zero_retrace_loose: zeroLooseOf[i], zero_cross_pen: zeroCrossPen,
        cond_a_zero_dif: condA, cond_b_area_smaller: condB,
        grade: (condA && condB) ? "double" : "single",
        /* v1.60.257 R5：原文用「面积明显小于」，但本引擎的面积闸是「从严小于 1」。
           实测 10 份真实行情 100 个命中：p50=0.265、p75=0.573，但有 29% 落在 0.5~1、
           5% 落在 0.9~1（几乎等面积）——这些在字面上谈不上「明显」。分级只作披露，不改判决。 */
        strength: (function () {
          const r = (areaB > 1e-9) ? (areaC / areaB) : null;
          if (r === null) return "unknown";
          if (r <= 0.5) return "clear";
          if (r <= 0.8) return "mild";
          return "slight";
        })(),
        /* v1.60.259 R6：力度不只看面积。原文「力度」是价格幅度+指标高度+柱子面积的合力，
           这里三证并列：area（柱子面积比）、amp（价格幅度比）、dif（同向极值高度比）。
           三证都弱 = clear（三证），两证弱 = clear，一证弱 = mild，都只弱在面积 = slight。
           阈值 0.7/0.5 属参数层（原文无数值），已写进 strength_layer 供页面标注。 */
        strength_checks: (function () {
          const r = (areaB > 1e-9) ? (areaC / areaB) : null;
          const mvB = Math.abs(b.high - b.low), mvC = Math.abs(c.high - c.low);
          const amp = (mvB > 1e-12) ? (mvC / mvB) : null;
          let difRatio = null;
          if (dif && penMax.length && penMin.length) {
            const hB = dir === "up" ? penMax[j] : penMin[j];
            const hC = dir === "up" ? penMax[i] : penMin[i];
            if (Math.abs(hB) > 1e-9) difRatio = Math.abs(hC / hB);
          }
          return { area: r === null ? null : round4(r), amp: amp === null ? null : round4(amp), dif: difRatio === null ? null : round4(difRatio) };
        })(),
        strength_layer: "参数层（面积比 0.5/0.8、幅度比 0.9、DIF 高度比 0.9 为本引擎设定，原文无数值）",
        strength_note: (function () {
          const r = (areaB > 1e-9) ? (areaC / areaB) : null;
          if (r === null) return "进入段面积为 0，面积比不可算";
          if (r <= 0.5) return "面积明显小于进入段（比值 " + round4(r) + "），「明显」二字站得住";
          if (r <= 0.8) return "面积小于进入段但幅度有限（比值 " + round4(r) + "），靠 DIF 条件补强才成立";
          return "面积只略小于进入段（比值 " + round4(r) + "），「明显小于」不成立，只够作弱背驰";
        })(),
        prior_cnt: priorCache, scope: scope,
        /* v1.60.459：未来函数体检（不改判决，只披露） */
        leave_known: leavingKnown, leave_lookahead: !!leaveLookahead,
        leave_piv_end: knownB ? knownB.pen_end : null, leave_final_end: (lastB && lastB.pen_end !== undefined) ? lastB.pen_end : null,
        scope_known: (priorCache >= 2 && leavingKnown) ? "趋势背驰" : "盘整背驰",
        /* v1.60.460：链只用「c 之前已走完」的枢的反事实字段 */
        prior_cnt_done: priorCntDone, chain_done_n: chainDoneN, scope_done: scopeDone,
        /* v1.60.461：链里剔掉未确认枢的反事实 */
        prior_cnt_conf: priorCntConf, chain_conf_n: chainConfN, chain_unconf_n: chainUnconfN, scope_conf: scopeConf,
        /* v1.60.466：段口径确认制的反事实（段中枢须构成线段已封口） */
        prior_cnt_segconf: priorCntSegConf, chain_segconf_n: chainSegConfN, chain_seg_unconf_n: chainSegUnconfN, scope_segconf: scopeSegConf, 
        /* v1.60.462：两开关同开时的交集口径（已走完 ∩ 已确认） */
        prior_cnt_both: priorCntBoth, chain_both_n: chainBothN, scope_both: scopeBoth, chain_mode: chainMode,
        prior_cnt_old: priorCacheOld, scope_old: scopeOld,
        /* v1.60.456：跳读反事实字段（不改判决，只披露） */
        prior_cnt_jump: priorCacheJump, scope_jump: (priorCacheJump >= 2 && leaving) ? "趋势背驰" : "盘整背驰",
        jump_try: priorJumpTry === 1, chain_last_up: priorLastUp, chain_n: priorChainN,
        /* v1.60.457：趋势对的「级别净度」逐对落盘。
           - chain_end_lv：本级链末端那座枢的级别偏移（null=链被级别过滤成空，0=本级，1=升级）
           - scope_strict：按原文「趋势背驰须同级别两个同向中枢」严判后的性质。
             只有「链非空、末端就是本级枢」才允许留成趋势；末端是升级枢（说明链上全是升级枢，
             run 是在上一级别比出来的）或链退化成空（按枢数计 run）一律按盘整。
           严判只作反事实与导出列，不改 scope（默认判据一字不动）。 */
        chain_end_lv: (priorChainN === 0 ? null : (priorLastUp ? 1 : 0)),
        scope_strict: ((scope === "趋势背驰" && priorChainN > 0 && !priorLastUp) ? "趋势背驰" : "盘整背驰"),
        /* v1.60.457：链为空时的旧行为（按枢数计 run）——只作 A/B 反事实。 */
        prior_cnt_pre: priorCachePre, scope_pre: (priorCachePre >= 2 && leaving) ? "趋势背驰" : "盘整背驰",
        signal: (dir === "up" ? "顶背驰" : "底背驰") + "（原文口径）"
      });
      if (ACTIVE_SEG_ORIGINAL) {
        const _rec = pairs[pairs.length - 1];
        _rec.area_cmp = "exact"; _rec.area_rule = "areaC < areaB";
      }
    }
  }
  return {
    switches: _divSwitches464(),
    pairs: pairs,
    scanned: scanned,
    hits: pairs.length,
    /* v1.60.453：断链统计必须在**全量对**上算。以前报告里的 21,297 是拿页面里那 4,000 对窗口数的，
       长历史样本（bjlg_30m_deep 707 笔 / icbc_15m_deep）被 PAIR_CAP 截断后，窗口内几乎全是近期对，
       断链率被放大成「接近一半」。这里把全量口径单独落盘，窗口数与截断标志并列，谁也别拿窗口当总量。 */
    lf_n: pairs.filter(function (p) { return p.level_filtered; }).length,
    lf_break_up: pairs.filter(function (p) { return p.level_break === "up"; }).length,
    lf_break_sub: pairs.filter(function (p) { return p.level_break === "sub"; }).length,
    /* v1.60.453：断链位置二分——「最近一座就断」会直接把这对压成盘整；「run>=2 之后才断」只截短链长，
       不改趋势/盘整结论。以前这两类混在一个 21,297 里，读起来像「四成判断被断链废掉了」。 */
    lf_break_first_n: pairs.filter(function (p) { return p.level_break_first === true; }).length,
    lf_break_late_n: pairs.filter(function (p) { return p.level_break_first === false; }).length,
    /* v1.60.454：451 收紧的全量效果（每份样本自己算反事实，不靠第二次 analyze，也不吃 4,000 窗口） */
    trend_n_old: pairs.filter(function (p) { return p.scope_old === "趋势背驰"; }).length,
    flip_up_n: pairs.filter(function (p) { return p.scope_old !== "趋势背驰" && p.scope === "趋势背驰"; }).length,
    flip_down_n: pairs.filter(function (p) { return p.scope_old === "趋势背驰" && p.scope !== "趋势背驰"; }).length,
    ab_rule: "反事实 = 同一套 v1.60.449 级别判据、但中枢集合不过滤次级别枢(-1)，即 v1.60.450 及之前的链口径",
    /* v1.60.456：升级枢跳读实验（跳过 lv1、只比两侧 lv0）——有没有收益，用翻转数说话 */
    trend_n_jump: pairs.filter(function (p) { return p.scope_jump === "趋势背驰"; }).length,
    flip_up_jump: pairs.filter(function (p) { return p.scope !== "趋势背驰" && p.scope_jump === "趋势背驰"; }).length,
    flip_down_jump: pairs.filter(function (p) { return p.scope === "趋势背驰" && p.scope_jump !== "趋势背驰"; }).length,
    jump_try_n: pairs.filter(function (p) { return p.jump_try === true; }).length,
    chain_last_up_n: pairs.filter(function (p) { return p.chain_last_up === true; }).length,
    chain_empty_n: pairs.filter(function (p) { return p.chain_n === 0; }).length,
    trend_chain_empty_n: pairs.filter(function (p) { return p.chain_n === 0 && p.scope === '趋势背驰'; }).length,
    trend_last_up_n: pairs.filter(function (p) { return p.chain_last_up === true && p.scope === '趋势背驰'; }).length,
    jump_rule: "跳读 = 本级链只取 lv0（本级）枢、跨过夹在中间的升级枢(lv1)再比区间；与「逐座相邻、遇级差即停」相对照",
    /* v1.60.457：趋势对的级别净度。趋势背驰按原文要求「同级别两个同向不重叠中枢」，
       但链末端可能是升级枢（run 在上一级别比出来）或链被级别过滤成空（退化成按枢数计 run）。
       把这三档分开报，严判反事实单独给数，不改 scope。 */
    trend_n_clean: pairs.filter(function (p) { return p.scope === "趋势背驰" && p.chain_n > 0 && p.chain_last_up !== true; }).length,
    trend_n_lvlup: pairs.filter(function (p) { return p.scope === "趋势背驰" && p.chain_last_up === true; }).length,
    trend_n_degen: pairs.filter(function (p) { return p.scope === "趋势背驰" && p.chain_n === 0; }).length,
    trend_n_strict: pairs.filter(function (p) { return p.scope_strict === "趋势背驰"; }).length,
    demote_strict_n: pairs.filter(function (p) { return p.scope === "趋势背驰" && p.scope_strict !== "趋势背驰"; }).length,
    /* v1.60.457 判据修正的 A/B：链被滤空时旧行为按枢数计 run，这些对里有几对被判成趋势、现改判盘整 */
    trend_n_pre: pairs.filter(function (p) { return p.scope_pre === "趋势背驰"; }).length,
    flip_down_empty_n: pairs.filter(function (p) { return p.scope_pre === "趋势背驰" && p.scope !== "趋势背驰"; }).length,
    flip_up_empty_n: pairs.filter(function (p) { return p.scope_pre !== "趋势背驰" && p.scope === "趋势背驰"; }).length,
    empty_rule: "v1.60.457 起：本级链被级别过滤成空（前枢全是次级别枢）时不再回落成「按枢数计 run」，直接按 0 计——原文要求同级别中枢，一座本级枢都没有就没有同级别证据，只能算盘整。旧行为（prior.length）留作 scope_pre 反事实",
    level_purity: {
      trend_all: pairs.filter(function (p) { return p.scope === "趋势背驰"; }).length,
      trend_main: pairs.filter(function (p) { return p.scope === "趋势背驰" && p.chain_n > 0 && p.chain_last_up !== true; }).length,
      trend_upgraded: pairs.filter(function (p) { return p.scope === "趋势背驰" && p.chain_last_up === true; }).length,
      trend_degenerated: pairs.filter(function (p) { return p.scope === "趋势背驰" && p.chain_n === 0; }).length,
      trend_strict: pairs.filter(function (p) { return p.scope_strict === "趋势背驰"; }).length,
      demoted: pairs.filter(function (p) { return p.scope === "趋势背驰" && p.scope_strict !== "趋势背驰"; }).length,
      rule: "级别净度 = 趋势背驰按其本级链末端中枢的级别拆成三档：main（链非空且末端为本级枢，比较真发生在本级）/ upgraded（末端为升级枢，整条链都是升级枢，run 在上一级别比出来）/ degenerated（链被级别过滤成空）。degenerated 自 v1.60.457 起已被判据改判为盘整，该档现恒为 0，仅作对照；strict 也只认 main 档"
    },
    lf_rule: "跨级别断链 = 本级趋势链上相邻两座中枢级别不同（升级枢 upgraded 或 level_offset 不同）；v1.60.451 起次级别枢(-1)不进链，故 lf_break_sub 正常应近 0",
    double_n: pairs.filter(function (p) { return p.grade === "double"; }).length,
    trend_n: pairs.filter(function (p) { return p.scope === "趋势背驰"; }).length,
    /* v1.60.461：趋势对的两个同向中枢必须已走完（confirmed !== false）的反事实 */
    chain_conf: (function () {
      const pairs_total_n3 = pairs.length;
      return {
        pairs_total_n: pairs_total_n3,
        pairs_with_unconf_n: pairs.filter(function (p) { return (p.chain_unconf_n || 0) > 0; }).length,
        trend_n: pairs.filter(function (p) { return p.scope === "趋势背驰"; }).length,
        trend_n_conf: pairs.filter(function (p) { return p.scope_conf === "趋势背驰"; }).length,
        flip_down_n: pairs.filter(function (p) { return p.scope === "趋势背驰" && p.scope_conf !== "趋势背驰"; }).length,
        flip_up_n: pairs.filter(function (p) { return p.scope !== "趋势背驰" && p.scope_conf === "趋势背驰"; }).length,
        adopted: false,
        switch_name: "__chainConf",
        rule: "原文 a+A+b+B+c 的中枢是走完的结构；链里剔掉 confirmed === false 的未确认枢后再数同向中枢数。实测趋势 168602→171179（降 2292 / 升 4869），双向翻，非单向收紧 → 只披露不改默认"
      };
    })(),
    /* v1.60.466：段口径确认制的反事实汇总。段中枢的 confirmed 只查「笔走完」，但中枢的构成单位是线段，
       线段要等下一段出来才封口。这里按「构成线段全部封口」再数一次同向中枢。 */
    chain_segconf: (function () {
      return {
        pairs_total_n: pairs.length,
        trend_n: pairs.filter(function (p) { return p.scope === "趋势背驰"; }).length,
        trend_n_segconf: pairs.filter(function (p) { return p.scope_segconf === "趋势背驰"; }).length,
        flip_down_n: pairs.filter(function (p) { return p.scope === "趋势背驰" && p.scope_segconf !== "趋势背驰"; }).length,
        flip_up_n: pairs.filter(function (p) { return p.scope !== "趋势背驰" && p.scope_segconf === "趋势背驰"; }).length,
        pairs_with_seg_unconf_n: pairs.filter(function (p) { return (p.chain_seg_unconf_n || 0) > 0; }).length,
        adopted: false,
        switch_name: "__chainSegConf",
        rule: "段中枢的构成单位是线段，线段未封口（末段仍在走）就不能当同级别趋势证据；笔中枢无线段可依仍按 confirmed。只做反事实，默认关闭"
      };
    })(),
    /* v1.60.462：两开关同开时的交集口径（已走完 ∩ 已确认）。历史上两者同时打开，conf 会静默覆盖 done，
       交集口径从没被算过；这里把它算出来并给出明确优先级 both > conf > done > default。 */
    chain_both: (function () {
      return {
        pairs_total_n: pairs.length,
        trend_n: pairs.filter(function (p) { return p.scope === "趋势背驰"; }).length,
        trend_n_both: pairs.filter(function (p) { return p.scope_both === "趋势背驰"; }).length,
        flip_down_n: pairs.filter(function (p) { return p.scope === "趋势背驰" && p.scope_both !== "趋势背驰"; }).length,
        flip_up_n: pairs.filter(function (p) { return p.scope !== "趋势背驰" && p.scope_both === "趋势背驰"; }).length,
        chain_empty_n: pairs.filter(function (p) { return (p.chain_both_n || 0) === 0; }).length,
        adopted: false,
        switch_name: "__chainDone + __chainConf",
        precedence: "both(两开关同开) > conf > done > default",
        rule: "两个开关同时打开时不再让后赋值的 conf 覆盖 done，而是取「pen_end < c 且 confirmed !== false」的交集重数 run"
      };
    })(),
    /* v1.60.460：链只用「c 之前已走完」的枢的反事实（与 v1.60.459 的离开判定同源，两半一起量） */
    chain_done: (function () {
      return {
        pairs_total_n: pairs.length,
        forming_n: pairs.filter(function (p) { return p.leave_lookahead; }).length,
        chain_empty_n: pairs.filter(function (p) { return (p.chain_done_n || 0) === 0; }).length,
        trend_n: pairs.filter(function (p) { return p.scope === "趋势背驰"; }).length,
        trend_n_done: pairs.filter(function (p) { return p.scope_done === "趋势背驰"; }).length,
        flip_down_n: pairs.filter(function (p) { return p.scope === "趋势背驰" && p.scope_done !== "趋势背驰"; }).length,
        flip_up_n: pairs.filter(function (p) { return p.scope !== "趋势背驰" && p.scope_done === "趋势背驰"; }).length,
        adopted: false,
        rule: "中枢链只用「c 之前已走完」的枢（pen_end < c），把 c 所在、仍在延伸的那座枢排掉；本口径先算不改，看判决翻不翻"
      };
    })(),
    /* v1.60.459：离开判定的未来函数体检（不改默认判决，只披露）
       判「c 离开中枢 B」用的是 pv[ci-1] 的**最终** ZG/ZD，含 c 之后才延伸进来的段；对历史对等于未来数据。
       prevOf[i] 是「c 之前已走完的最后一座枢」（pen_end < c），用它重算即「当时已知」口径。
       实测 130 份：全量 404,489 对中 327,138 对（80.9%）用了延伸枢，趋势 118,512；换口径后
       趋势→盘整仅 42 对、盘整→趋势 0 对 —— 因为「离开」的实质是价格越界，越界对前一座枢同样成立。
       结论：不构成判据问题，只做披露，不改默认。 */
    leave_lookahead: (function () {
      const pairs_total_n = pairs.length;
      const lookahead_n = pairs.filter(function (p) { return p.leave_lookahead; }).length;
      const trend_lookahead_n = pairs.filter(function (p) { return p.leave_lookahead && p.scope === "趋势背驰"; }).length;
      const trend_n_n = pairs.filter(function (p) { return p.scope === "趋势背驰"; }).length;
      const trend_n_known_n = pairs.filter(function (p) { return p.scope_known === "趋势背驰"; }).length;
      return {
        pairs_total_n: pairs_total_n, lookahead_n: lookahead_n,
        lookahead_pct: pairs_total_n ? Math.round(lookahead_n / pairs_total_n * 1000) / 10 : 0,
        trend_lookahead_n: trend_lookahead_n, trend_n: trend_n_n, trend_n_known: trend_n_known_n,
        flip_down_n: pairs.filter(function (p) { return p.scope === "趋势背驰" && p.scope_known !== "趋势背驰"; }).length,
        flip_up_n: pairs.filter(function (p) { return p.scope !== "趋势背驰" && p.scope_known === "趋势背驰"; }).length,
        adopted: false,
        rule: "离开判定不得用 c 之后才延伸出来的中枢区间；本口径只披露不改默认——实测换口径仅降 42 对（占趋势 0.02%）、零升格，说明这条不影响判决，列为「已体检、无判据影响」"
      };
    })(),
    threshold: "none（按原文「满足其一即可」，不使用面积阈值；两个都满足记 double）",
    rule: "原文 L2284-2286：黄白线回抽 0 轴后再次不创新低/新高，或柱子面积明显小于前段，满足其一即为背驰信号，两者都满足更标准；本口径只用实测面积，不按 ×2 外推",
    caliber: "原文口径（OR 判据）；divergence 主口径（0.7 阈值 + 四道同侧门）保持不变，两者并列"
  };
}
/* 4) 买卖点原文口径（第 17/20 课的位置定义，不加工程门槛）
   - 一买/一卖：趋势背驰（原文：第一类买点肯定是趋势背驰构成的，L2320）
   - 二买/二卖：一买后第一次回调不破一买低点（本级别笔按次级别走势类型的近似）
   - 三买/三卖：离开中枢后反抽不重回中枢（L3056）
   本函数只做「原文位置定义」；60% 回抽门槛、divWeak 过滤、次级别门属工程附加，
   由 buy_sell_candidates 负责，两者差集见 gated_vs_raw。 */

/* ============ v1.60.182 讲义七项（课程口径，非 c108 原文；只打标不改主链路） ============
   来源 chan-course-judgments.md §2 笔的边界、§4 中枢买法、§5 三买定位。
   讲义未给数的地方一律标「自定」，并给实测计数，不允许当成原文判据。 */

/* 笔的「分型区间交集允许」：顶分型最低 K 与底分型最高 K 允许交集，
   只要顶的最高 > 底的最低（buildPens 已保证），且排除打横笔。这里做的是**度量**：
   逐笔检查两端分型区间是否真的交叠，把「靠交集才成立」的笔数报出来。 */
function penFractalWindows(fractals, pro, pens) {
  const byIdx = {};
  for (const f of fractals) byIdx[f.idx] = f;
  return pens.map(function (p, k) {
    const a = byIdx[p.start_idx] || null, b = byIdx[p.end_idx] || null;
    return { pen: k, dir: p.dir,
      start_type: a ? a.type : null, end_type: b ? b.type : null,
      start_range: a ? [a.low, a.high] : null, end_range: b ? [b.low, b.high] : null };
  });
}

/* 打横笔：讲义明确「用 5 分钟推 30 分钟一笔」，本级别单独判会走样；这里只给可度量标签。
   自定口径：幅度 (high-low)/均价 < 8% 且 跨度 >= 20 根 K 线 → 判为打横笔。 */
function sidewayPenScan(pens, pro, fractals) {
  const recs = [];
  const byIdx = {};
  for (const f of fractals) byIdx[f.idx] = f;
  for (let k = 0; k < pens.length; k++) {
    const p = pens[k];
    const bars = Math.abs(p.raw_end_idx - p.raw_start_idx) + 1;
    const mid = (p.high + p.low) / 2;
    const amp = mid > 0 ? (p.high - p.low) / mid : 0;
    const sideway = (amp < 0.08 && bars >= 20);
    if (sideway) recs.push({ pen: k, dir: p.dir, amp: round4(amp), bars: bars,
      start: p.start_date, end: p.end_date, rule: "自定：幅度<8% 且 跨度≥20 根" });
  }
  return { count: recs.length, total: pens.length, records: recs };
}

/* 次低（次高）点成笔：严格配对因间隔不足不成笔时，若次极值点满足间隔，允许用它成笔。
   讲义前提是「明显正在形成中枢」才允许；本实现的自定近似：要求次极值点与首选极值点
   价差不超过首选笔幅度的 50%（否则不是「次」而是另一个转折）。 */
function buildPensSubExtreme(pro, fractals, minGap) {
  const pens = [];
  let cur = null;
  let cands = [];
  const pushPen = (from, to, kind) => {
    const seg = pro.slice(Math.min(from.idx, to.idx), Math.max(from.idx, to.idx) + 1);
    const pen = {
      start_idx: from.idx, end_idx: to.idx,
      raw_start_idx: from.raw_start, raw_end_idx: to.raw_end,
      dir: from.type === "bottom" ? "up" : "down",
      start_date: from.date, end_date: to.date,
      start_price: from.type === "top" ? from.high : from.low,
      end_price: to.type === "top" ? to.high : to.low,
      high: Math.max.apply(null, seg.map(x => x.high)), low: Math.min.apply(null, seg.map(x => x.low)),
      pen_basis: kind
    };
    pens.push(pen);
  };
  const isBetter = (a, b) => {
    if (!b) return true;
    return (a.type === "top") ? (a.high > b.high) : (a.low < b.low);
  };
  for (const f of fractals) {
    if (cur === null) { cur = f; continue; }
    if (f.type === cur.type) {
      if ((f.type === "top" && f.high >= cur.high) || (f.type === "bottom" && f.low <= cur.low)) {
        cur = f; cands = [];
      }
      continue;
    }
    cands.push(f);
    // 保持候选降序（top 取更高，bottom 取更低）
    cands.sort((a, b) => (f.type === "top" ? (b.high - a.high) : (a.low - b.low)));
    if (cands.length > 3) cands.length = 3;
    const primary = cands[0];
    const fit = (c) => (c && c.idx - cur.idx >= 3 && (c.raw_end - cur.raw_start - 1) >= minGap &&
      (c.type === "top" ? c.high > cur.low : c.low < cur.high));
    if (fit(primary)) { pushPen(cur, primary, "primary"); cur = primary; cands = []; continue; }
    const second = cands[1];
    if (fit(second)) {
      const span = Math.abs((primary ? (primary.type === "top" ? primary.high : primary.low) : 0) -
        (second.type === "top" ? second.high : second.low));
      const amp = Math.abs((second.type === "top" ? second.high : second.low) -
        (cur.type === "top" ? cur.high : cur.low));
      if (amp > 0 && span / amp <= 0.5) { pushPen(cur, second, "sub_extreme"); cur = second; cands = []; }
    }
  }
  for (let i = 0; i < pens.length; i++) pens[i].confirmed = (i < pens.length - 1);
  return pens;
}

/* 讲义七项汇总（笔口径三项）：交集允许 / 打横笔 / 次低点成笔 */
function coursePenModes(fractals, pro, pens, minGap) {
  const wins = penFractalWindows(fractals, pro, pens);
  const overlapRecs = [];
  for (const w of wins) {
    if (!w.start_range || !w.end_range) continue;
    const cross = (w.start_type === "top")
      ? (w.start_range[0] <= w.end_range[1])   // 顶分型最低 ≤ 底分型最高 → 区间交叠
      : (w.end_range[0] <= w.start_range[1]);
    if (cross) overlapRecs.push({ pen: w.pen, dir: w.dir,
      top_or_bottom: w.start_type,
      ranges: [round4(w.start_range[0]), round4(w.start_range[1]), round4(w.end_range[0]), round4(w.end_range[1])],
      rule: "讲义 §2：顶分型最低 K 与底分型最高 K 允许交集，只要顶最高>底最低" });
  }
  const sideway = sidewayPenScan(pens, pro, fractals);
  const subPens = buildPensSubExtreme(pro, fractals, minGap);
  const subAdded = subPens.filter(p => p.pen_basis === "sub_extreme");
  return {
    rule_source: "chan-course-judgments.md §2（课程讲义，非 c108 原文）",
    intersect: { total: pens.length, overlap_n: overlapRecs.length,
      rule: "交集允许：顶分型最低 ≤ 底分型最高且顶最高>底最低即可成笔（引擎已在用，这里补上计数）",
      records: overlapRecs.slice(-12) },
    sideway: sideway,
    sub_extreme: { strict_pens: pens.length, variant_pens: subPens.length,
      added_n: subAdded.length,
      rule: "次低/次高点成笔：严格配对间隔不足时用次极值成笔；自定：价差 ≤ 首选幅度的 50%",
      records: subAdded.map(p => ({ start: p.start_date, end: p.end_date, dir: p.dir,
        price: round4(p.end_price) })) },
    summary: { pens: pens.length, overlap_n: overlapRecs.length,
      sideway_n: sideway.count, sub_extreme_added: subAdded.length }
  };
}

/* 讲义七项汇总（买点四项）：类二买完整形态 / 另类三买 / 三买两模式 / 未出三卖筛选 */
function buyPointModes(pens, pivots, rawPts, cands, klines, macd, pivTrend) {
  const pts = (rawPts && rawPts.points) || [];
  const piv = pivots || [];
  /* v1.60.326：类二买的 DIF 前提与回访都要按日期取数，先建两张表 */
  const dateIdx = {};
  const difByDate = new Map();
  if (klines) {
    for (let i = 0; i < klines.length; i++) {
      const k = String(klines[i].date).slice(0, 10);
      dateIdx[k] = i;
      if (macd && macd.dif && macd.dif[i] !== undefined) difByDate.set(k, macd.dif[i]);
    }
  }
   const pivotHeight = (z) => Math.max(1e-9, (z.ZG - z.ZD));
  const findPivotBelow = (price, date) => {
    let best = null;
    for (const z of piv) {
      if (z.ZG < price && String(z.end_date || "") <= String(date || "9999")) best = z;
    }
    return best;
  };
  const third = [], altThird = [], thirdSell = [];
  for (const p of pts) {
    if (p.type !== "三买候选") {
      if (p.type === "三卖候选") thirdSell.push(p);
      continue;
    }
    const z = findPivotBelow(p.price, p.date);
    const upPen = (p.pen !== undefined) ? pens[p.pen] : null;
    const leaveAmp = (z && upPen) ? (upPen.high - z.ZG) : null;
    const h = z ? pivotHeight(z) : null;
    let mode = "未归类", why = [];
    let hasFirstBuy = false;
    for (const q of pts) {
      if (q.type === "一买候选" && q.pen !== undefined && z && q.pen < z.pen_start) hasFirstBuy = true;
    }
    /* 讲义 §5 两模式的分野：模式二的前提是「一买之后快速脱离最后一个下跌中枢」，
       所以必须同时满足「此前有一买」+「离开段足够快（幅度≥中枢高度）」；只满足幅度大
       而没有一买的，仍是模式一（离开上涨中枢后第一次反拉不进）。自定：快=离开幅度≥中枢高度。 */
    if (z && leaveAmp !== null && leaveAmp >= h && hasFirstBuy) {
      mode = "模式二：一买后快速脱离最后一个下跌中枢，首次反扑不回中枢";
      why.push("该中枢之前有一买", "离开幅度≥中枢高度");
    } else if (z) {
      mode = "模式一：离开（上涨）中枢后第一次反拉不进中枢";
      why.push(hasFirstBuy ? "离开幅度<中枢高度" : "此前无第一类买点");
    }
    /* v1.60.319 讲义 §5 筛选经验：三买后未能创新高，可多给一次机会，超出即放弃。
       可计算化：以离开段（本笔）端点为前高/前低；三买之后任一同向笔越过它＝创新高；
       未越过的，按三买之后的反抽笔数计 attempts：1 次再给一次，≥2 次按讲义放弃。只作标签，不改买卖点。 */
    let retry = { status: "无离开段（不适用）", attempts: 0, new_high: null, new_high_date: null };
    if (upPen && p.pen !== undefined) {
      const isBuy = upPen.dir === "up";
      const refPrice = isBuy ? upPen.high : upPen.low;
      let hitPen = null, pullbacks = 0;
      for (let k = p.pen + 1; k < pens.length; k++) {
        const q = pens[k];
        const crossed = isBuy ? (q.high > refPrice) : (q.low < refPrice);
        if (crossed) { hitPen = q; break; }
        if (isBuy ? q.dir === "down" : q.dir === "up") pullbacks++;
      }
      if (hitPen) {
        retry = { status: "已创新高（三买成立）", attempts: pullbacks,
          new_high: round4(isBuy ? hitPen.high : hitPen.low), new_high_date: hitPen.end_date };
      } else if (pullbacks <= 1) {
        retry = { status: "未创新高·第 1 次（再给一次机会）", attempts: pullbacks, new_high: null, new_high_date: null };
      } else {
        retry = { status: "未创新高·已 " + pullbacks + " 次（按讲义放弃）", attempts: pullbacks, new_high: null, new_high_date: null };
      }
    }
    third.push({ date: p.date, price: p.price, mode: mode, why: why, retry: retry,
      pivot: z ? { ZD: round4(z.ZD), ZG: round4(z.ZG), pen_end: z.pen_end } : null,
      leave_amp: leaveAmp === null ? null : round4(leaveAmp), pivot_height: h === null ? null : round4(h) });
    /* v1.60.326：另类三买旧门槛只有「离开幅度≥1.5×中枢高度」，真实数据 147/186=79% 命中，
       等于没筛。本轮改成两档并列 + 结构前提（离开段须 ≥3 笔，S99 实测单笔离开延续率低 10.7pt）。 */
    if (z && leaveAmp !== null && leaveAmp >= 1.5 * h) {
      const leavePens = (p.pen !== undefined && z.pen_end !== undefined) ? (p.pen - z.pen_end) : 0;
      altThird.push({ date: p.date, price: p.price, leave_amp: round4(leaveAmp),
        pivot_height: round4(h), leave_pens: leavePens, struct_ok: leavePens >= 3,
        tier: (leaveAmp >= 2 * h) ? "≥2.0×" : "1.5–2.0×",
        rule: "讲义 §4-2 快速向上离开中枢 → 另类三买；v1.60.326 起 1.5×/2.0× 两档并列，并披露离开段笔数（≥3 笔为结构合格）" });
    }
  }
  /* 类二买（v1.60.326 重写）：讲义 §4-1「中枢内部买舒服的次级别二买、类二买」＋第 21 课
     「上涨趋势确定后不可能再有一买/二买，只给类二买」＋MACD 定律「DIF 未上穿 0 轴只算类二买」。
     旧版两处病：①锚定要求「中枢在二买日之前结束」，二买发生时中枢往往还没走完 → 70% 落
     「无可锚定」、完整形态恒 0；②第②条 DIF 前提写成 `? null : null` 的死变量，从未计算。
     本轮：锚定改按笔归属（该笔之前或正在其中的最近中枢）；DIF 按二买当根真实取值。
     完整形态 = 价格落在锚定中枢 [ZD,ZG] 内；上沿 = ZG~1.05×ZG；下沿 = 0.95×ZD~ZD。 */
  const cls2 = [];
  const trendUpAt = (idx) => {
    if (idx < 1) return false;
    const a = piv[idx - 1], b = piv[idx];
    return (b.ZD > a.ZG);
  };
  /* v1.60.326：①「上涨趋势已确认」用**笔中枢序列**判。主口径的段中枢常常只有 2 座，
     二买锚到 zi=0 时 trendUpAt 恒假 —— 实测 450 个二买全被 ① 否掉、类二买恒 0。
     笔中枢序列座数多、与二买同粒度，才判得出「该笔之前最后两座中枢是否上移」。 */
  const trendUpAtPen = (penIdx) => {
    const arr = (pivTrend && pivTrend.length >= 2) ? pivTrend : piv;
    let i = -1;
    for (let k = 0; k < arr.length; k++) { if (arr[k].pen_end <= penIdx) i = k; else break; }
    if (i < 1) return false;
    return arr[i].ZD > arr[i - 1].ZG;
  };
  const findPivotForPen = (penIdx) => {
    if (penIdx === undefined || penIdx < 0) return null;
    let by = null, at = null;
    for (let i = 0; i < piv.length; i++) {
      const z = piv[i];
      if (z.pen_end <= penIdx) by = z;
      if (z.pen_start <= penIdx && penIdx <= z.pen_end) at = z;
    }
    return at || by;
  };
  const twoPts = pts.filter(p => p.type === "二买候选");
  for (const p of twoPts) {
    const z = findPivotForPen(p.pen);
    const zi = z ? piv.indexOf(z) : -1;
    const dk = String(p.date || "").slice(0, 10);
    const dif = difByDate.has(dk) ? difByDate.get(dk) : null;
    const difBelow = (dif === null) ? null : (dif < 0);
    const trendOk = trendUpAtPen(p.pen);
    const isClass2 = (trendOk && difBelow === true);
    let form = "无前置中枢";
    if (z) {
      if (p.price >= z.ZD && p.price <= z.ZG) form = "中枢内部（完整形态）";
      else if (p.price > z.ZG && p.price <= z.ZG * 1.05) form = "中枢上沿（共振形态，上沿定义模糊，讲义认可略高略低）";
      else if (p.price < z.ZD && p.price >= z.ZD * 0.95) form = "中枢下沿（共振形态）";
      else form = "中枢外（不构成类二买完整形态）";
    }
    /* v1.60.326：计数必须用 form_code。上一版用 indexOf("完整形态")===0 恒假（字符串是「中枢内部（完整形态）」），
       改成 includes 又会把「中枢外（不构成类二买完整形态）」算进去 —— 只能给独立 code。 */
    const formCode = (z === null) ? "none" : (form.indexOf("中枢内部") === 0 ? "inside"
      : (form.indexOf("中枢上沿") === 0 ? "upper" : (form.indexOf("中枢下沿") === 0 ? "lower" : "outside")));
    cls2.push({ date: p.date, price: p.price, form: form, form_code: formCode,
      dif: (dif === null) ? null : round4(dif), dif_below_zero: difBelow,
      is_class2: isClass2,
      basis: trendOk ? "上涨趋势已确认（笔中枢序列最后两座不重叠且上移），第21课：只给类二买" : "非上涨趋势确认期，仍是二买",
      plus_dif: (difBelow === null) ? "DIF 取不到（不判定）" : (difBelow ? "DIF 未上穿 0 轴：符合 MACD 定律" : "DIF 已在 0 轴上方：按定律只算二买、不算类二买"),
      pivot: z ? { ZD: round4(z.ZD), ZG: round4(z.ZG), pen_start: z.pen_start, pen_end: z.pen_end } : null });
  }
  const filter = [];
  for (const p of third) {
    /* 讲义 §5：只选「顶部小中枢没有出现三卖」的票。可计算化：
       取三买日之前最近形成的中枢（顶部小中枢），检查它形成之后到三买日之前有没有三卖。
       没有三卖 → 通过；有三卖 → 讲义建议放弃。自定：三卖取价在其上方且日期在区间内。 */
    const recent = piv.filter(z => String(z.end_date || "") <= String(p.date)).pop() || null;
    const i0 = (dateIdx[String(p.date || "").slice(0, 10)] !== undefined) ? dateIdx[String(p.date || "").slice(0, 10)] : -1;
    /* v1.60.326：该筛选真实通过率 88.7%，近乎恒真。补「其后 20 根收益」做交叉验证，
       通过组与放弃组差 <5pt 就按无区分度处理，只披露、不进选股筛选链路。 */
    const fwd20 = (i0 >= 0 && klines && i0 + 20 < klines.length && p.price) ? (klines[i0 + 20].close / p.price - 1) : null;
    if (!recent) { filter.push({ date: p.date, status: "无形成中枢，不适用", fwd20: fwd20 === null ? null : round4(fwd20) }); continue; }
    const bad = thirdSell.filter(x => x.date > String(recent.end_date || "") && x.date < p.date);
    filter.push({ date: p.date, status: bad.length ? "已出三卖（讲义建议放弃）" : "未出三卖（通过）",
      top_pivot: { ZD: round4(recent.ZD), ZG: round4(recent.ZG) },
      window: [recent.end_date, p.date], sells: bad.length,
      fwd20: fwd20 === null ? null : round4(fwd20), fwd20_win: fwd20 === null ? null : (fwd20 > 0) });
  }
  const nPass = filter.filter(x => x.status.indexOf("通过") >= 0).length;
  const _pw = filter.filter(x => x.fwd20 !== null);
  const _pp = _pw.filter(x => x.status.indexOf("通过") >= 0);
  const _pf = _pw.filter(x => x.status.indexOf("放弃") >= 0);
  const _avg = (a) => a.length ? round4(a.reduce((s2, x) => s2 + x.fwd20, 0) / a.length) : null;
  const _rate = (a) => a.length ? round4(a.filter(x => x.fwd20_win).length / a.length) : null;
  const _edgePt = (_rate(_pp) !== null && _rate(_pf) !== null) ? round4((_rate(_pp) - _rate(_pf)) * 100) : null;
  return {
    rule_source: "chan-course-judgments.md §4/§5（课程讲义，非 c108 原文）",
    third_modes: { n: third.length,
      mode1_n: third.filter(x => x.mode.indexOf("模式一") === 0).length,
      mode2_n: third.filter(x => x.mode.indexOf("模式二") === 0).length,
      unclassified_n: third.filter(x => x.mode === "未归类").length,
      rule: "模式一=离开第一个上涨中枢后首次反拉不进中枢；模式二=一买后快速脱离最后一个下跌中枢首次反扑不进；自定：快速=离开幅度≥中枢高度",
      records: third.slice(-10) },
    alt_third: { n: altThird.length,
      alt20_n: altThird.filter(x => x.tier === "≥2.0×").length,
      alt15_n: altThird.filter(x => x.tier === "1.5–2.0×").length,
      struct_ok_n: altThird.filter(x => x.struct_ok).length,
      rule: "离开幅度≥1.5×中枢高度为另类三买；≥2.0× 单列一档；离开段≥3 笔记结构合格",
      records: altThird.slice(-10) },
    second_class: { n: cls2.length,
      complete_n: cls2.filter(x => x.form_code === "inside").length,
      edge_n: cls2.filter(x => x.form_code === "upper").length,
      below_edge_n: cls2.filter(x => x.form_code === "lower").length,
      outside_n: cls2.filter(x => x.form_code === "outside").length,
      no_pivot_n: cls2.filter(x => x.form_code === "none").length,
      class2_n: cls2.filter(x => x.is_class2).length,
      trend_up_n: cls2.filter(x => String(x.basis).indexOf("已确认") >= 0).length,
      dif_below_n: cls2.filter(x => x.dif_below_zero === true).length,
      dif_null_n: cls2.filter(x => x.dif_below_zero === null).length,
      rule: "锚定=该笔之前或正在其中的最近中枢；完整形态=价在[ZD,ZG]内；类二买需①上涨趋势确认＋②DIF<0 两条同时成立",
      records: cls2.slice(-10) },
    top_third_sell_filter: { n: filter.length, pass_n: nPass, fail_n: filter.length - nPass,
      pass_win20: _avg(_pp), fail_win20: _avg(_pf),
      pass_win_rate: _rate(_pp), fail_win_rate: _rate(_pf), edge_pt: _edgePt,
      discriminative: (_edgePt !== null && Math.abs(_edgePt) >= 5),
      note: (_edgePt === null) ? "其后 20 根样本不足，无法交叉验证"
        : (Math.abs(_edgePt) >= 5 ? ("通过组与放弃组后 20 根胜率差 " + _edgePt + "pt，有区分度")
          : ("通过组与放弃组后 20 根胜率差 " + _edgePt + "pt（<5pt），无区分度：只披露，不进选股筛选")),
      records: filter.slice(-10) },
    summary: { third_n: third.length, alt_third_n: altThird.length,
      retry_new_high_n: third.filter(x => x.retry && x.retry.status.indexOf("已创新高") === 0).length,
      retry_one_more_n: third.filter(x => x.retry && x.retry.status.indexOf("未创新高·第 1 次") === 0).length,
      retry_abandon_n: third.filter(x => x.retry && x.retry.status.indexOf("未创新高·已") === 0).length,
      complete_class2_n: cls2.filter(x => x.form_code === "inside").length,
      no_top_third_sell_n: nPass }
  };
}

/* v1.60.653 第一类买卖点的量能档（真实数据回测，不是拍脑袋的阈值）
   样本：100 票 × 两段窗口（2021-06~2024-09 熊市 800 根 + 2024-07~2026-12 800 根）= 200 段 / 15.98 万根日线 / 656 点。
   653 初版 30 票 → 654 扩到 100 票 → 659 按 0.1 宽细带体检重切切点。
   量比 = 背驰终点当日成交量 / 前 20 根均量（不含当日）。持有 N 根的方向命中率% / 平均收益%：
   一买 无量<0.8     n=70  5根 97/6.3  10根 94/7.1  20根 81/9.1  40根 67/7.2  60根 61/7.1
   一买 平量0.8-1.2  n=95  5根 91/4.4  10根 83/5.4  20根 69/5.9  40根 62/5.2  60根 57/4.4
   一买 温和1.2-1.5  n=52  5根 90/5.5  10根 90/7.8  20根 63/6.8  40根 64/8.4  60根 55/9.0
   一买 巨量>=1.5    n=61  5根 95/7.1  10根 90/9.1  20根 95/13.0 40根 73/10.9 60根 77/12.8
   一卖 无量 n=24 / 平量 n=118 / 温和 n=74 / 巨量 n=124 → 20 根 79 / 83 / 77 / 81
   ★ v1.60.659 为什么把巨量线从 2.0 降到 1.5：按 0.1 宽细带逐带体检，[1.2,1.5) 命中 63.5%（n=52）比平量 69.5% 还低，
     而 [1.5,2.0) 已经 95.1%（n=41）——旧四档把 63.5 与 95.1 两段混进同一个「温和 77.4%」，等于把最好和最差搅在一档。
     重切后巨量档 n 从 20 扩到 61、命中仍 95.1%，四档极差 25.5 → 31.6pp。
   ★ 但「哪一档最弱」在新切点下反而不唯一：5000 次抽 60% 票池，平量 68.6% 会是最低、温和 30.2% 会是最低，
     旧的「平量最弱 95.5%」不成立（那是 1.2~2.0 混档时算出来的假象）→ 卡面不再指定唯一最弱档。
   ★ 一卖侧四档 77~83%、极差 6.1pp：量能档对一卖没有区分力，只披露、不当依据。 */
const _EN_STAT = {
  "无量": { cut: 0.8, nB: 70, nS: 24,
    b1: "20 根 81%、平均 +9.1%（n=70）；5 根就有 97% 命中，40 根后衰减到 67%",
    s1: "20 根 79%、平均 +4.6%（n=24）", holdB: 10, holdS: 5, fastB: 5, fastS: 5,
    tipB: "缩量背驰：短线胜率最高也最快衰减，5 根内见利先兑现，别扛到 40 根之后",
    tipS: "缩量顶背驰：一卖里也不弱，5 根内就要有结果" },
  "平量": { cut: 1.2, nB: 95, nS: 118,
    b1: "20 根 69%、平均 +5.9%（n=95）；5 根 91%，60 根掉到 57%",
    s1: "20 根 83%、平均 +5.8%（n=118）——一卖侧四档挤在 77~83%，没有区分力", holdB: 5, holdS: 10, fastB: 5, fastS: 10,
    tipB: "平量背驰（0.8~1.2）：20 根 69%，四档里偏低但不是唯一最弱——5000 次抽样 68.6% 它最低、30.2% 换成 1.2~1.5 那档；想做得稳就等它放到 1.5 倍以上，要么只做 5 根",
    tipS: "平量顶背驰：一卖侧四档无差别，只按 10 根节奏处理" },
  "温和": { cut: 1.5, nB: 52, nS: 74,
    b1: "20 根 63%、平均 +6.8%（n=52）——1.2~1.5 是日线的洼地：5/10 根还有 90%，20 根直接掉到 63%，四档里衰减最快",
    s1: "20 根 77%、平均 +4.9%（n=74）——一卖侧与其他档无差别", holdB: 5, holdS: 10, fastB: 5, fastS: 5,
    tipB: "量比 1.2~1.5 是「放了但不够」：20 根只剩 63%，四档里掉得最快。别急着做——先看后面 2 根放不放量",
    tipS: "温和顶背驰（一卖）：77%，与平量/无量挤在一起，不拿来判强弱" },
  "巨量": { cut: 1e9, nB: 61, nS: 124,
    b1: "20 根 95%、平均 +13.0%（n=61；659 把线从 2.0 降到 1.5，样本从 20 扩到 61，命中仍是 95%）；40 根掉到 73%",
    s1: "20 根 81%、平均 +7.2%（n=124）——一卖侧四档 77~83%，量能档对一卖没有区分力", holdB: 20, holdS: 20, fastB: 20, fastS: 20,
    tipB: "量比 ≥1.5 的背驰：20 根 95%，四档里唯一能挂牌的强档（5000 次抽 60% 票池，98.8% 都是它最强），20 根是甜点，40 根以后要盯量能是否续",
    tipS: "巨量顶背驰：一卖侧 81%，与温和/平量没有差别，不当依据" }
};

/* v1.60.660 「洼地等放量」实测（100 票 / 200 段 / 299 个一买，与 659 同源同口径）
   问题：659 说 1.2~1.5 是洼地（20 根 63%）。那「再等它放量」能不能救回来？
   答：能，但只在**点后 1~2 根**这个窗口里能救；拖到 5 根 / 10 根才放量的，反而比从没放量更差。
     温和档（n=52 有 20 根收益的）内部：
       vmax1（点后第 1 根内单根量比≥1.5）：n=11 → 90.9%   ｜ 没放 n=41 → 56.1%
       vmax2（点后 2 根内）：                    n=18 → 83.3%（均 +12.81%）｜ 没放 n=34 → 52.9%（均 +3.68%）
       vmax5（点后 5 根内）：                    n=32 → 59.4%  ｜ 没放 n=20 → 70.0%   ← 反向
       vmax10（点后 10 根内）：                  n=38 → 60.5%  ｜ 没放 n=14 → 71.4%   ← 反向
     稳健性：30 只有洼地点的票、5000 次抽 60% 票池，vmax2 组减没放量组的中位差 +30.0pp（25~75% +22.9~+37.4），
             差 >0 的比例 99.9%。
     全一买扫 vmax2 阈值：c=1.2 差 18.1pp（n=152/126）、c=1.5 差 13.0pp（96/182）、c=1.8 起归零、c=2.0 转负
             —— 阈值不能往高抬，抬到 1.8 以上就失效。
   ★ 口径提醒：vmax1/vmax2 是盘中就能看见的信息，可以当决策依据；vmax5/vmax10 是事后才知道的，
     只能用来自检（而且它们给出反向结论，正好证明「等更久再确认」是错的）。
   ★ 这条只挂在日线一买。60/30 分钟与一卖侧样本不够做同口径拆分，不写。 */
const _EN_WAIT = {
  tier: "温和",
  nUp: 18, pUp: 83.3, avgUp: 12.81,
  nNo: 34, pNo: 52.9, avgNo: 3.68,
  nUp1: 11, pUp1: 90.9,
  /* 卡面只给一句能立刻照着做的：等 2 根，看有没有单根量比 ≥1.5。
     完整四窗口对比、跨档对照、阈值扫描、并档检查都在指南 ㊺（详细态），卡面不重复叙述。 */
  txt: "洼地也能救：点后 2 根内出现单根量比 ≥1.5 → 20 根兑现 83.3%（n=18），没出现只剩 52.9%（n=34）。"
    + "必须「立刻」，拖到 5/10 根才放量反而更差。"
};

/* v1.60.661 一卖侧专用：量比在一卖只有 6.1pp 区分力（659 实测 77~83%），换两个别的东西。
   实测底数：340 个一卖（100 票 / 200 段 / 15.98 万根日线），基线「点后 20 根下跌」= 80.6%。
     · 点后 2 根又跌 ≥3%（顺势）           → 91.1%（n=123）  vs 没跌出来 74.7%（n=217）
     · 顺势 + 第 2 根收在当日下 15% 位（无承接）→ 97.9%（n=48）
     · 顺势 + 第 2 根下影线 ≤10% 振幅       → 100%（n=40，样本太薄，只写进指南，不当卡面数字）
   5000 次抽 60% 票池：r2+clv2 差中位 +20.2pp（18.2~22.3），为正 100%。
   ★ 只挂「日线 + 一卖」：同两个字段在一买侧是反向的（wick2 −4.5pp / clv2 −22.1pp），反着套就是造假。 */
/* v1.60.669 卖侧第三个判据：点当日量能（放量 = 当日成交额 ≥ 1.2 倍前 20 日均额）
   —— 这是 669 用 376 票 / 2197 个一卖点 + 332 票 / 2219 个一买点新测的两条候选因子里唯一站住的。
   实测（点后 20 根为正=卖对，字段全部只取点当日及之前）：
     · 放量 ≥1.2：83.1%（n=1420 / 365 票）对缩量 77.8%（n=675 / 262 票），差 5.3pp；
       票级差距更大 94.8% 对 86.3%（8.5pp）。
     · 五窗单调增强：5 根 +0.9pp、10 根 +3.0pp、20 根 +5.3pp、40 根 +6.4pp、60 根 +8.0pp
       —— 放量影响的是「中期能不能跌出来」，不是次日。这与确认档（越拖越开）方向一致。
     · 与确认档正交（三档内部都吃到）：双确认 89.3% 对 83.6%（+5.7）、只顺势 88.4% 对 84.4%（+4.0）、
       无确认 77.9% 对 74.8%（+3.1）。→ 不是「有确认」的代理。
     · 口径已剔除 5 个前复权跳变点（|20 根收益|>60%，占 0.2%，剔前 83.2/77.8）；沪主板 +5.0、深主板 +5.0 同向；
       分年 2023 +5.0 / 2024 +6.8 / 2026 +8.1 正向，2022 −2.0、2025 +0.4 失效 ⇒ 属「大概率倾向」，不是硬门槛。
     · 与「点后大盘」不混淆：放量点在「大盘点后 <−3% / −3~3% / >3%」三段的占比 68.7 / 68.1 / 65.5%，
       基本持平，说明它不是「大盘下跌段」的代理。
   ★ 只在卖侧成立，不镜像到买侧：买侧同法（放量）20 根 83.7% 只在 1.2~2.0 档，>2.0 掉回 77.1%，非单调。
   ★ 阈值取 1.2（cut 敏感度：1.0/1.2/1.5/2.0/3.0 的 20 根差为 2.9/5.3/4.5/6.6/9.5pp，越大越锋利但样本越薄，
     取 1.2 是为保 1420 个点的样本量）；不做过滤：只留放量要丢 33.2% 的点，只换来 81.4→83.1（+1.7pp）。 */
const _EN_VOL = {
  cut: 1.2, pVol: 83.1, nVol: 1420, nVolSyms: 365, pCalm: 77.8, nCalm: 675, nCalmSyms: 262,
  pVolC: 89.3, nVolC: 261, pCalmC: 83.6, nCalmC: 73,
  pVolG: 88.4, nVolG: 422, pCalmG: 84.4, nCalmG: 141,
  pVolN: 77.9, nVolN: 737, pCalmN: 74.8, nCalmN: 461,
  wins: [[5, 93.1, 92.2], [10, 88.1, 85.1], [20, 83.1, 77.8], [40, 79.7, 73.3], [60, 77.7, 69.7]]
};
const _EN_SELL = {
  base: 80.6, r2Cut: -0.03, clvCut: 0.15,
  /* v1.60.668 扩样修正（376 票 / 2197 个一卖点，两段日线窗口、字段直读引擎，同源）：
     661 那三个数字都是小样本产物，被系统性高估 —— 双确认 97.9%(n=48) → 真值 88.1%(n=335)、
     只顺势 91.1%(n=123) → 87.5%(n=566)、无确认 74.7%(n=217) → 76.7%(n=1199)。
     合并成两档后差 11.0pp，且五个窗口全程同向、越拖越开（见下 nConf/pConf 注释）。 */
  nBoth: 335, pBoth: 88.1, nR2: 566, pR2: 87.5, nNone: 1199, pNone: 76.7,
  /* v1.60.668：「双确认」与「只顺势」合并 = 有确认 87.7%（n=901 / 315 票），无确认 76.7%（n=1199 / 329 票），
     差 11.0pp。五个窗口同向且不收敛：5 根 98.3/88.8（−9.5pp）、10 根 93.1/82.6（−10.5pp）、
     20 根 87.7/76.7（−11.0pp）、40 根 84.0/73.0（−11.0pp）、60 根 82.0/70.3（−11.7pp）。
     分段同向：熊市 87.0/74.3（12.7pp）、近期 88.0/78.2（9.8pp）。票级 96.5% / 93.6%。
     ★ 这是卖侧唯一「越拖越开」的判据（买侧成色只到 20 根，40/60 根收敛），所以卖侧以它为主、成色为辅。 */
  nConf: 901, pConf: 87.7,
  /* v1.60.668 卖侧成色的结论：不对称成立，判否证。
     对称两因子（面积比<0.3 / 上涨笔<5）干净 82.6%（n=1370）对有瑕 79.2%（n=730）只差 3.4pp，
     过滤掉有瑕 35.0% 的点只换 +1.2pp；面积比细扫非单调（0.5~0.6 档 77.0% 却 0.6~0.8 档 85.7%），
     笔根数扫描同样锯齿。⇒ sell_quality 字段只保留作审计，不上卡面、不进指南数字。 */
  /* v1.60.662：把「价格层面有没有承接」的 5 个跨根字段全测了一遍（hold2 没跌破点低点 / hi2 冲过点高点 /
     cBelow2 第 2 根收盘仍在点下方 / mid2 收盘落在点区间的位置 / body2 第 2 根实体方向），
     结果没有一个能替代 clv2——最好的 r2+body2 只有 93.8%(n=48) +15.3pp，低于 r2+clv2 的 97.9% +20.2pp。
     唯一能用的是 hold2 的反直觉一段：一卖点后 2 根「回踩到卖点最低价上方 1% 以内」（贴着低点磨），
     340 个点里 75 个，只有 68.0% 兑现，而其余 265 个 84.2%（−16.2pp；5000 次抽 60% 票池 99.4% 为负）。
     放进「无确认」档更锋利：这一档 217 个里贴低点磨的 65 个只剩 63.1%，另 152 个 79.6%（−16.5pp，98.4% 为负）。
     注意这是一条负面提示（更像卖错），不是「必赚」；cBelow2 恒真 91.6% 完全没区分力，别拿它当依据。 */
  grindCut: 1.0, nGrind: 65, pGrind: 63.1, nGrindOut: 152, pGrindOut: 79.6, nGrindAll: 75, pGrindAll: 68.0,
  /* v1.60.663：磨的杀伤是「时间放大」的，不是方向立刻反。同一批 65 个无确认∩磨点按窗口分开数：
     5 根 87.7%（vs 没磨 152 个 91.4%，−3.8pp；5000 次抽 60% 票池只有 83.2% 为负）、
     10 根 80.0%（vs 84.2%，−4.2pp；80.5% 为负）、20 根 63.1%（vs 79.6%，−16.5pp；99.8% 为负）、40 根 61.7%（vs 74.8%）。
     分型更硬：65 个里 35 个三窗全对（53.8%）、13 个「前 10 根照跌、20 根翻涨」（时间成本典型，占 24 个错的 54%）、
     只有 4 个「5 根和 10 根同时错」（6.2%）——也就是真正的「立刻反」很少，错大多发生在 10 根之后。
     所以磨点的问题是时间成本，不是立刻卖错。 */
  pG5: 87.7, pOut5: 91.4, pG10: 80.0, pOut10: 84.2,
  /* v1.60.665 扩样复检（637 票 → 1274 段 → 一卖 2222 点 / 381 票，口径与 662/663 完全同源）：
     663 那套 87.7 / 80.0 / 63.1 是 65 个点的产物。扩样后「磨 ∩ 无确认」294 点 / 169 票的真值是
     5 根 84.3% / 10 根 79.2% / 20 根 73.8%（40 根 66.8%）——20 根不是 63.1% 那种断崖，那个数字被小样本放大过。
     更要紧的是：控住 r2 之后，磨与「远离」的差只剩 −3.5pp（r2<3% 层 73.8% 对 77.3%），一票一点只剩 −1.3pp；
     全样本那个 −8.3pp 大部分是 r2 的影子（ρ(hold2,r2)=0.716，卖侧；买侧 ρ(hi2,r2)=0.859）。
     ⇒ 卡面照挂（5 根 −6.8pp、5000 次按票抽 100% 为负，短窗这点信息是真的），但数字换成扩样真值，
       并把「时间成本」收窄成「5~10 根还有区分力，20 根基本靠 r2」。 */
  pG5x: 84.3, pG10x: 79.2, pG20x: 73.8, pG40x: 66.8, nGx: 294, nGxSyms: 169,
  pGxOut20: 77.2, nGxOut: 634, difGrindR2lt: -3.5, difGrindOnePer: -1.3
};
/* v1.60.665 一买侧唯一站得住的判据：点后 2 根收盘涨够 3%（r2），不挂任何跨根价格结构。
   扩样 2231 点 / 332 票（637 票 × 2 段）：
     到位 88.3%（n=957 / 295 票）对没到位 68.4%（n=1163 / 309 票），+19.9pp；
     四窗 +8.8 / +15.2 / +19.9 / +11.9pp；一票一点剩 +16.0pp；5000 次按票重抽 100% 同向、区间 −22.9~−17.1；
     分头看：熊市 +22.9、近期 +11.3、沪主板 +17.1、深主板 +21.4、创业板 +43.9（n=28 偏小）；
     阈值扫描 1%~6% 稳定 +18~+21pp，不是踩点踩出来的。
   「破买点高点」（−7.1pp）与「贴高点磨」（−5.2pp）控 r2 后全部归零（88.9 对 88.5、64.6 对 69.8）——影子，别挂。 */
const _EN_BUY = {
  r2Cut: 0.03, pYes: 88.3, nYes: 957, pNo: 68.4, nNo: 1163, nYesSyms: 295, nNoSyms: 309,
  p5: 98.5, p10: 92.5, p20: 88.3, p40: 75.4, q5: 89.7, q10: 77.3, q20: 68.4, q40: 63.5,
  rhoHiR2: 0.859
};
/* v1.60.670 买侧「第二层」：点价相对前 60 日成交均价（VWAP）的位置 —— 买在套牢区下方
   背景：669 把买侧四个「点当时可见」的因子全否证（跌狠、量能、周线方向、点前动能）。
   670 换一个角度：不是问「最近跌了多少」，而是问「相对这 60 天持股者的平均成本，便宜到什么程度」。
     定义：gap = 点收盘 / 前 60 日 VWAP − 1（VWAP 用 close×volume 加权，严格不含点当日）
     样本：tools/_v670_px.json，332 票 / 2219 点，去重（同票同日只算一次）后 2172 点 / 332 票
     分档单调：≤−20% 86.3 → −20~−10 80.5 → −10~0 73.0 → 0~10 71.6（基线 77.1）
     切一刀 −15%：20 根 深套 84.3%（n=464 / 229 票）对 其余 74.9%（n=1542 / 316 票），差 9.4pp
     五窗：+3.9 / +3.7 / +9.4 / +8.3 / +13.6 —— 中期判据（与卖侧量能、确认档同一个规律）
     票级：20 根 95.1% 对 92.6%（+2.5pp，bootstrap 5000 次 95% 区间 −1.6~+6.4，跨 0）；
           60 根 84.9% 对 68.2%（+16.7pp，P(>0)=100%）→ 时间越长越站得住
     稳健：板块深主板 +12.2 / 沪主板 +6.4 / 创业板 +9.4 / 科创板 +5.0（四个全正）；
           分段熊市 +10.2 / 近期 +5.4（都有效，这点比 669 的「跌狠」好）；分年 2022 +10.1 / 2023 +10.7 / 2024 +9.0 / 2026 +8.9
     阈值：−10/−12/−15/−18/−20 的 20 根差 8.5/8.3/9.4/10.0/9.8pp，稳定在 8~10pp；取 −15 是样本量与强度的平衡
   ★★ 但它只是「确认档之后的第二层」，不能单独当门槛：
     · 两根确认内：92.3%（n=311）对 86.2%（n=557），+6.1pp（Wilson 不重叠）
     · 两根没跟上内：68.0%（n=153）对 68.5%（n=985），−0.5pp（无增量）
     · 内生性强：深套点里 65.0% 本来就是「两根确认」，不深套点只有 35.5%
       （深套的票弹性大，2 根涨 3% 更容易满足）——所以必须和确认档一起显示，别把 +9.4pp 当成两张票。
   ★ 与「跌狠」(n20) 的关系：ρ=0.859 很高，所以做了四格：深套×不跌狠 82.4%(n=188) 对 不深套×不跌狠 75.1%(n=1471)，
     控住 n20 后仍有 +7.3pp，说明它测的是「相对成本的位置」，比「近 20 日跌幅」更慢、更难被反弹抹平。
   ★ 不做过滤：只留深套要丢 76.9% 的点（只保留 23.1%），命中率 77.1→84.3（+7.2pp），密度损失太大。 */
const _EN_COST = {
  cut: -15,
  pDeep: 84.3, nDeep: 464, nDeepSyms: 229, pShallow: 74.9, nShallow: 1542, nShallowSyms: 316,
  pDeepC: 92.3, nDeepC: 311, pShallowC: 86.2, nShallowC: 557,
  pDeepN: 68.0, nDeepN: 153, pShallowN: 68.5, nShallowN: 985,
  wins: [[5, 96.6, 92.7], [10, 86.7, 83.0], [20, 84.3, 74.9], [40, 74.8, 66.5], [60, 75.1, 61.5]]
};
/* v1.60.671 买侧「反攻强度」三档 —— 买侧目前最强的一条新结论（把二值确认变成连续强度）。
   670 证明了成本区只在「两根确认」内加分，于是 671 换个方向：不问「又有什么新因子」，
   而是问「已经确认了之后，这次反攻有多猛」——用的仍然是同一条 r2，只是不再一刀切 3%。
     确认   3~6%   n=516 / 243 票  20 根 85.1%（票 86.7） 60 根 65.2%（票 60.0） 均值 +8.06% / +6.58%
     强确认 6~10%  n=244 / 163 票  20 根 90.5%（票 90.5） 60 根 77.9%（票 77.1） 均值 +13.11% / +13.74%
     强反攻 >10%   n=156 / 123 票  20 根 95.4%（票 94.3） 60 根 88.0%（票 86.6） 均值 +18.36% / +21.60%
     没跟上 <3%    n=1135       20 根 68.5%（票 70.0） 60 根 58.1%（票 52.0）
   单调三层：20 根 68.5 → 85.1 → 90.5 → 95.4，跨度 26.9pp；60 根 58.1 → 65.2 → 77.9 → 88.0，跨度 29.9pp。
   均值收益同步单调（+8.06 → +13.11 → +18.36），所以不是「靠更多命中凑出来」的。
   票级 bootstrap（5000 次，按票重抽，强反攻 vs 确认）：
     20 根 中位 +10.24pp，95% [5.24, 14.90]，P(>0)=100%；
     60 根 中位 +22.80pp，95% [15.27, 29.86]，P(>0)=100% —— 这是买侧至今唯一两条窗口都 100% 的判据。
   稳健：板块 沪 +8.8 / 深 +11.3；分段 熊市 +9.4 / 近期 +11.2；分年 2023 +4.9 / 2024 +11.9 / 2026 +14.2
        （2022 −0.6 但只有 12 个点，不算反例）。
   ★ 它把买侧原来的「一刀切 3%」升级成三档，不改任何其他判据：level 二值仍保留（661~670 的断言、
     卡面文案、桥接逻辑都按 level 走），三档只作为 level==两根确认 时的追加信息。
   ★ 同时否证一批「别的因子」（见 guide §55 第 6 步）：
     第 2 根放量 vol2r（确认档内看着 +5.8pp，但控住 r2 后 3~6 档反向 −4.1、≥6 档 60 根 −1.0）、
     c2pos（收在区间位置，88.5 对 87.7）、c2hi（距 2 根最高，各档 86~89）、
     r1（第一根涨幅，ρ=0.661）、r2v（第二根续涨，ρ=0.625）——都是 r2 的影子。 */
const _EN_GRADE = {
  cutB: 6, cutC: 10,
  A: { name: "确认", p20: 85.1, n20: 484, s20: 86.7, p60: 65.2, n60: 397, s60: 60.0, m20: 8.06, m60: 6.58, syms: 243 },
  B: { name: "强确认", p20: 90.5, n20: 231, s20: 90.5, p60: 77.9, n60: 195, s60: 77.1, m20: 13.11, m60: 13.74, syms: 163 },
  C: { name: "强反攻", p20: 95.4, n20: 153, s20: 94.3, p60: 88.0, n60: 133, s60: 86.6, m20: 18.36, m60: 21.60, syms: 123 },
  cuts: [[5, 98.6, 99.6, 98.7], [10, 91.2, 93.6, 94.8], [20, 85.1, 90.5, 95.4], [40, 67.8, 81.3, 90.1], [60, 65.2, 77.9, 88.0]],
  symsTotal: 294
};
/* v1.60.664 一买侧对称检验：结论是「不挂卡面」，这段注释是防止以后有人照抄卖侧往买侧套。
   买点后 2 根最高价三段（297 个可用一买点，日线）：
     破高点 hi2<0        25 点 / 17 票  r5 80.0 / r10 88.0 / r20 56.0 / r40 54.2
     贴磨  0<=hi2<1%     45 点 / 26 票  r5 86.7 / r10 79.1 / r20 66.7 / r40 61.1
     冲出去 hi2>=1%     227 点 / 51 票  r5 96.0 / r10 91.2 / r20 81.5 / r40 68.6
   ★ 为什么贴磨不挂：磨点里 93% 本来 r2 就没涨够 3%（45 个里 42 个 r2<3%），列联上几乎等价；
     控住 r2 后（只看 r2<3%）磨 64.1%(n=39) 对「冲出去但没涨够」68.2%(n=88)，只差 4.1pp，Wilson 区间重合；
     按票重抽 5000 次，无确认档内三个窗口的区间全部跨 0（r5 −7.0pp 区间 −1.7~+15.1、r20 −4.1pp 区间 −13.5~+22.1）。
     根子是相关强度：买侧 ρ(hi2,r2)=0.778，卖侧 ρ(hold2,r2)=0.582——买侧磨与 r2 同源，卖侧不同源。
   ★ 破高点是真的但太薄：56.0% 对冲出 81.5%（−25.5pp，按票重抽 99.9% 为负、区间 +9.4~+40.6），
     可只有 25 点 / 17 只票，10 根那格 −3.2pp 还跨 0、不单调，所以本轮不上卡面，等独立票 ≥40 再谈。
   ★ 方向非对称（最该记住的一条）：卖侧破低点 82.4% 与远离 84.6% 只差 2.2pp（越界无害），
     买侧破高点 56.0% 对冲出 81.5% 差 25.5pp（越界致命）。同一个「越界」动作不能用一个函数两处套。 */

/* v1.60.655 分钟级（30 分钟）实测：100 票 × 800 根 / 313 个第一类买卖点。
   ★ 与日线不同向，必须分开说：
     一买 20 根（30 分钟 × 20 = 2.5 个交易日）低位是「无量 67.2%」，不是日线的平量；
     巨量在 5 根只有 68%（日线是巨量最强），要 20 根才起来；
     5 根（0.6 个交易日）绝大多数档 ≥88%，但那是「几小时内反弹」的常识，不是结构胜率。 */
const _EN_STAT_M = {
  "无量": { cut: 0.8, nB: 64, nS: 27,
    b1: "20 根(2.5个交易日) 67.2%、平均 +1.6%（n=64）——分钟级最低的一档，与日线的「平量最低」不同；5000 次抽 60% 票池有 74.0% 是它最低",
    s1: "20 根 85%、平均 +1.8%（n=27）", holdB: 10, holdS: 10, fastB: 5, fastS: 5,
    tipB: "缩量背驰（分钟级）：5 根内 97% 但 20 根掉到 67%，只做超短，别当波段底",
    tipS: "缩量顶背驰（分钟级）：10 根内处理，别等" },
  "平量": { cut: 1.2, nB: 47, nS: 20,
    b1: "20 根 72.3%、平均 +4.6%（n=47）——分钟级里它不是最差档（日线才是）",
    s1: "20 根 90%、平均 +2.2%（n=20）", holdB: 40, holdS: 10, fastB: 10, fastS: 5,
    tipB: "平量背驰（分钟级）：40 根 85%/+5.6% 是这一档的甜点，和日线「平量最差」正好相反",
    tipS: "平量顶背驰（分钟级）：10 根内处理" },
  "温和": { cut: 2.0, nB: 65, nS: 32,
    b1: "20 根 80.0%、平均 +3.9%（n=65）——分钟级里偏稳的一档",
    s1: "20 根 78%、平均 +1.3%（n=32）", holdB: 20, holdS: 20, fastB: 5, fastS: 5,
    tipB: "温和放量（分钟级）：20 根内见结果，别拖过 40 根",
    tipS: "温和放量顶背驰（分钟级）：一卖里偏弱，5 根内不走容易被打回" },
  "巨量": { cut: 1e9, nB: 38, nS: 20,
    b1: "20 根 84.2%、平均 +2.5%（n=38）；但 5 根只有 68.4%（日线里巨量最强，这里不是）。与温和只差 4pp，5000 次抽样里只有 13.7% 能拉开 10pp，只算「并列偏强」",
    s1: "20 根 80%、平均 +1.6%（n=20）", holdB: 20, holdS: 20, fastB: 20, fastS: 20,
    tipB: "巨量背驰（分钟级）：5 根只有 68.4% 是四档最差，要等 20 根才起来，别追第一根",
    tipS: "巨量顶背驰（分钟级）：20 根内见结果" }
};

/* v1.60.657 60 分钟实测：100 票 × 800 根 / 80,000 根 ≈ 200 个交易日 / 213 个第一类买卖点（一买 160 / 一卖 53）。
   ★ 60 分钟既不是 30 分钟的放大版，也不是日线的缩小版，必须单独一套：
     ①「平量洼地」是日线独有现象——60 分钟平量 84.6%，最低的是温和 78.2%；
     ② 无量 82.6% 回到日线 81.4% 同档（30 分钟 67.2% 才是掉队者），级别越高越像日线；
     ③ 巨量 20 根 95.0% 与日线一致（三级最稳的一条），但 5 根只有 75.0% 四档最差——
        与 30 分钟同向，说明「巨量别追第一根」是分钟级共性，日线反而 5 根最强。 */
const _EN_STAT_H = {
  "无量": { cut: 0.8, nB: 46, nS: 19,
    b1: "20 根(5个交易日) 82.6%、平均 +3.0%（n=46）——与日线 81.4% 同档，30 分钟 67.2% 才是掉队者",
    s1: "20 根 84%、平均 +2.4%（n=19，薄样本）", holdB: 10, holdS: 20, fastB: 5, fastS: 20,
    tipB: "缩量背驰（60分钟）：10 根 91% 是这档最好的出手点，60 根掉到 63% 必须走",
    tipS: "缩量顶背驰（60分钟）：一卖侧样本薄，只按 20 根节奏处理" },
  "平量": { cut: 1.2, nB: 39, nS: 18,
    b1: "20 根 84.6%、平均 +4.9%（n=39）——60 分钟里它不是最差档（日线 69.5 才是洼地）",
    s1: "20 根 78%、平均 +2.1%（n=18，薄样本）", holdB: 10, holdS: 20, fastB: 5, fastS: 20,
    tipB: "平量背驰（60分钟）：5 根 97%、10 根 95%，40~60 根命中降到 79% 但幅度最好（+6.4%）",
    tipS: "平量顶背驰（60分钟）：一卖侧样本薄，只按 20 根节奏处理" },
  "温和": { cut: 2.0, nB: 55, nS: 9,
    b1: "20 根 78.2%、平均 +4.0%（n=55）——60 分钟里偏低的一档；但 5000 次抽 60% 票池只有 70.3% 是它最低（另 30% 换成无量或平量），按「偏弱」读，别当硬结论",
    s1: "20 根 78%、平均 +3.1%（n=9，薄样本）", holdB: 5, holdS: 20, fastB: 5, fastS: 20,
    tipB: "温和放量（60分钟）：5 根 91% 最好，越拿越差（60 根 71%），别当波段底",
    tipS: "温和放量顶背驰（60分钟）：样本仅 9 个，不当强弱依据" },
  "巨量": { cut: 1e9, nB: 20, nS: 7,
    b1: "20 根 95.0%、平均 +4.6%（n=20）——与日线 95% 完全一致，是三个级别里最稳的一条",
    s1: "20 根 86%、平均 +5.4%（n=7，薄样本）", holdB: 20, holdS: 20, fastB: 20, fastS: 20,
    tipB: "巨量背驰（60分钟）：5 根只有 75% 四档最差，要等 20 根才 95%，别追第一根",
    tipS: "巨量顶背驰（60分钟）：样本仅 7 个，20 根内见结果" }
};
/* v1.60.658 可靠度：把「某档最低 / 最高」从一次点估计升级为分布。
   做法（全部真实点位）：对每一级随机抽 60% 票池重算四档 20 根命中率，重复 5000 次，
   统计每档成为「最低档 / 最高档」的频率。
   ★ 必须先讲清楚的一件事：点数 ≠ 独立样本。15 分钟 133 个点只来自 25 只票（一票平均 5.3 点，
   同票相邻点共享大段 K 线），有效独立样本上限就是票数 25；60 分钟 160 点 / 39 票同理。
   所以「n=46」这种点数只能当回测条数读，不能当置信度读。
   结论分布（成为最低档的频率）：
     日线   659 重切后：平量 68.6% / 温和(1.2~1.5) 30.2% / 无量 1.2% / 巨量 0.0%（最强 98.8%）→ 278 点 52 票
            （658 旧切点 0.8/1.2/2.0 下是「平量 95.5% 最低」，那是把 1.2~2.0 混成一档算出来的假象，已被 659 废掉）
     60分钟 温和 70.3% / 无量 18.4% / 平量 11.3% / 巨量 0.0%  → 「温和最低」十次里三次会换人
     30分钟 无量 74.0% / 平量 25.9% / 温和 0.1% / 巨量 0.0%
     15分钟 平量 43.2% / 无量 25.5% / 温和 23.8% / 巨量 7.5%  → 接近随机（基准 25%），不落数字
     5分钟  温和 89.6% / 巨量 7.7% / 无量 2.7% / 平量 0.0%    → 只有 15 只独立票，且 20 根 = 0.42 个交易日
   v1.60.658 量化的「巨量比其余最高者高出 >10pp」概率：日线 68.6% / 60分钟 40.4% / 30分钟 13.7% / 15分钟 8.3% / 5分钟 0.0%
   （659 起该指标日线作废，原因见下：按票重抽会把档间差压缩）
 * ★ v1.60.659 重切后（0.8/1.2/1.5）日线必须重算：最弱档不再唯一（平量 68.6% / 温和 30.2% 会轮流最低），
 *   最强仍是巨量（98.8%，样本从 n=20 扩到 n=61）。旧的「平量最弱 95.5%」是 1.2~2.0 混档的假象，已废。
 *   另外 sep（巨量比其余高 >10pp）这个指标本身有口径缺陷：按票重抽时四档同步波动、档间差被压缩，
 *   全样本 13.7pp 的差在抽样里中位只有 3.8pp、>10pp 概率 0%——所以它不能用来判「是不是显著最强」，
 *   只能看「成为最高档的频率」。日线 sep 置 null 表示该指标对本级不适用。 */
const _EN_CONF = {
  day: { low: "平量", lowP: 68.6, high: "巨量", highP: 98.8, sep: null, nPts: 278, nSym: 52, none: false,
    note: "659 按 0.8/1.2/1.5 重切后 5000 次抽样：最弱档不唯一（平量 68.6% / 1.2~1.5 的温和 30.2% 轮流）；98.8% 都是巨量最强" },
  h60: { low: "温和", lowP: 70.3, high: "巨量", highP: 93.0, sep: 40.4, nPts: 160, nSym: 39, none: false,
    note: "5000 次抽样里 70.3% 是温和最低，另 29.7% 换成无量或平量——偏低但不硬" },
  m30: { low: "无量", lowP: 74.0, high: "巨量", highP: 77.5, sep: 13.7, nPts: 214, nSym: 41, none: false,
    note: "无量最低 74.0%；巨量最强只有 77.5% 且与温和差不到 10pp（仅 13.7% 的抽样拉开），只算并列偏强" },
  m15: { low: null, lowP: 0, high: "巨量", highP: 53.8, sep: 8.3, nPts: 133, nSym: 25, none: true,
    note: "四档谁最低在 5000 次抽样里 43%/26%/24%/8% 游走，接近随机，不下结论" },
  m5: { low: null, lowP: 0, high: null, highP: 0, sep: 0.0, nPts: 67, nSym: 15, none: true,
    note: "只有 15 只独立票 / 17 个交易日；温和最低在抽样里虽稳定（89.6%）不是偶然，但证据基础只有 15 只票、20 根仅 0.42 个交易日 ≈ 100 分钟的日内波动，不足以支撑实盘决策，不下结论" }
};
function annotateEnergyTier(ptsIn, pens, klines, levelIn) {
  /* 入参兼容两种：点数组，或 rawBuySellPoints 返回的 {points, counts, ...} 包装 */
  const pts = Array.isArray(ptsIn) ? ptsIn : ((ptsIn && ptsIn.points) || []);
  if (!pts.length || !pens || !klines) return ptsIn;
  /* v1.60.658 五路分流：日线 → _EN_STAT；60 分钟 → _EN_STAT_H；30 分钟 → _EN_STAT_M；
     15 / 5 分钟已在 v1.60.658 实测（各 100 票 × 800 根 = 80,000 根；15 分钟 208 点、5 分钟 126 点），
     但实测结论是「无稳定区分力」——这两级只给量比与档名，不给命中率、不给持有建议，也不借用 30 分钟的数字。 */
  const _lv = String(levelIn || ((ptsIn && ptsIn.level) || "日线"));
  const _isH60 = /60\s*分|60min|60\s*小时|小时线/i.test(_lv);
  const _isM30 = !_isH60 && /30\s*分|30min/i.test(_lv);
  const _isM15 = !_isH60 && !_isM30 && /15\s*分|15min/i.test(_lv);
  const _isM5 = !_isH60 && !_isM30 && !_isM15 && /5\s*分|5min/i.test(_lv);
  const _isMinOther = !_isH60 && !_isM30 && !_isM15 && !_isM5 && /分钟|min/i.test(_lv);
  const _isMin = _isH60 || _isM30 || _isM15 || _isM5 || _isMinOther;
  const _noData = _isM15 || _isM5;
  const _TAB = _isH60 ? _EN_STAT_H : (!_isMin ? _EN_STAT : _EN_STAT_M);
  const _CONF = _isH60 ? _EN_CONF.h60 : _isM30 ? _EN_CONF.m30 : _isM15 ? _EN_CONF.m15
    : _isM5 ? _EN_CONF.m5 : _isMinOther ? null : _EN_CONF.day;
  const _unit = _isH60 ? "60分钟 × 1 根"
    : _isM30 ? "30分钟 × 1 根"
      : _isM15 ? "15分钟 × 1 根（实测无区分力）"
        : _isM5 ? "5分钟 × 1 根（实测无区分力）"
          : _isMinOther ? (_lv + " × 1 根（未实测）")
            : "日线 × 1 根";
  const _desc = _isH60 ? "100 票 × 800 根 60分钟，20 根 = 5 个交易日"
    : _isM30 ? "100 票 × 800 根 30分钟，20 根 = 2.5 个交易日"
      : _isM15 ? "100 票 × 800 根 15分钟（133 点 / 25 只独立票），20 根 = 1.25 个交易日"
        : _isM5 ? "100 票 × 800 根 5分钟（67 点 / 15 只独立票），20 根 = 0.42 个交易日"
          : _isMinOther ? (_lv + " 未实测")
            : "扩容 100 票 / 200 段 / 15.98 万根日线";
  for (let k = 0; k < pts.length; k++) {
    const pt = pts[k];
    const t = String(pt.type || "");
    const isBuy1 = /一买/.test(t), isSell1 = /一卖/.test(t);
    if (!isBuy1 && !isSell1) continue;
    if (pt.energy_tier) continue;
    const _pi = (pt.pen != null) ? pt.pen : pt.pen_idx;
    if (_pi == null) continue;
    const p = pens[_pi];
    if (!p || p.raw_end_idx == null) continue;
    const i = p.raw_end_idx;
    if (i < 20 || i >= klines.length) { pt.energy_tier = "样本不足"; pt.energy_note = "背驰日之前不足 20 根，量比无法计算"; continue; }
    let vs = 0;
    for (let j = i - 20; j < i; j++) vs += (+klines[j].volume || 0);
    const mean = vs / 20;
    const vol = +klines[i].volume || 0;
    if (!(mean > 0) || !(vol > 0)) { pt.energy_tier = "无成交量"; pt.energy_note = "该标的没有成交量数据，量能档不适用"; continue; }
    const ratio = round4(vol / mean);
    /* v1.60.659 第三条线（巨量线）按级别标定：日线 1.5，分钟级保持 2.0
       —— 依据：日线细带体检 [1.2,1.5) 63.5% / [1.5,2.0) 95.1%，1.5 是真实分水岭；
          60 分钟 c=1.5 时巨量 n=49 命中 82%（比 c=2.0 的 92.9% 差），30 分钟曲线平坦、2.0 最优，
          所以分钟级不能跟着降到 1.5（降了是把「还没放够量」的点算进强档）。 */
    const _c3 = _isMin ? 2.0 : 1.5;
    let tier = "巨量", st = _TAB["巨量"];
    if (ratio < 0.8) { tier = "无量"; st = _TAB["无量"]; }
    else if (ratio < 1.2) { tier = "平量"; st = _TAB["平量"]; }
    else if (ratio < _c3) { tier = "温和"; st = _TAB["温和"]; }
    pt.energy_tier = tier;
    pt.energy_ratio = ratio;
    if (_noData) {
      /* 15 / 5 分钟：实测了，但四档分不开 —— 只给量比，不给数字和持有建议 */
      pt.energy_n = null; pt.energy_hold_fast = null; pt.energy_hold = null;
      pt.energy_scale = _unit;
      pt.energy_src = _isM15 ? "v1.60.658 15 分钟实测：四档无稳定区分力" : "v1.60.658 5 分钟实测：四档无稳定区分力";
      pt.energy_conf = { k: null, p: 0, txt: (_CONF && _CONF.note) || "" };
      pt.energy_nodata = true;
      pt.energy_note = "背驰日量比 " + ratio + "（属「" + tier + "」档，档名只是量比分段，不代表强弱）——"
        + _desc + "：四档命中率挤在一起、最低档在 5000 次抽样里随机游走，所以这一级只给量比，不给命中率和持有建议";
      pt.hold_hint = _isM15
        ? "15 分钟这一档实测没有区分力，别拿它当出手理由；要看结构请切到 30 分钟或日线"
        : "5 分钟这一档实测没有区分力（20 根只有约 100 分钟，是日内噪声），别拿它当出手理由";
      pt.caliber = (pt.caliber || "") + "＋量能档（" + _lv + "实测无区分力，只给量比）";
      continue;
    }
    pt.energy_n = (isBuy1 ? st.nB : st.nS) || null;
    pt.energy_hold_fast = isBuy1 ? st.fastB : st.fastS;
    pt.energy_scale = _unit;
    {
      /* v1.60.659：可靠度是「一买」口径的抽样概率，一卖侧不能借用。
         日线一卖四档 77~83%（极差 6.1pp），量能档对一卖本来就没有区分力 ——
         659 之前这里给一卖也标了买侧的 68.6%/98.8%，属于串口径，本轮修正为只给一句话。 */
      const _cfk = !isBuy1 ? null
        : ((_CONF && _CONF.low === tier) ? "low" : ((_CONF && _CONF.high === tier) ? "high" : null));
      pt.energy_conf = _CONF ? {
        k: _cfk,
        p: (!isBuy1 ? 0 : ((_cfk === "low" ? _CONF.lowP : (_cfk === "high" ? _CONF.highP : 0)) || 0)),
        txt: !isBuy1
          ? "一卖侧不按量能分强弱：日线四档 77~83%、极差 6.1pp（买侧 31.6pp），档位只披露、不当依据"
          : (_cfk ? _CONF.note : "这一档不是 5000 次抽样里的端点，只按命中率读，别当强弱定论")
      } : null;
    }
    pt.energy_src = _isH60
      ? "v1.60.657 60 分钟实测（100 票 × 800 根 / 80,000 根 / 213 点，另立一套）"
      : _isM30
        ? "v1.60.655 分钟级实测（100 票 × 800 根 " + _lv + " / 313 点，与日线不同向）"
        : _isMinOther
          ? _lv + " 未实测：只给量比，不给命中率"
          : "v1.60.654 扩容（100 票 × 2 段 / 200 段 / 15.98 万根日线 / 656 点）";
    pt.energy_note = "背驰日量比 " + ratio + " 属「" + tier + "」档：真实回测（" + _desc + "）"
      + (isBuy1 ? ("一买 " + st.b1) : ("一卖 " + st.s1))
      + "；对照 无量/平量/温和/巨量 = 一买 " + _TAB["无量"].b1.split("、")[0] + " / " + _TAB["平量"].b1.split("、")[0]
      + " / " + _TAB["温和"].b1.split("（")[0] + " / " + _TAB["巨量"].b1.split("、")[0];
    pt.hold_hint = isBuy1 ? st.tipB : st.tipS;
    if (pt.energy_conf && pt.energy_conf.k) pt.hold_hint = pt.hold_hint + "（" + pt.energy_conf.txt + "）";
    /* v1.60.660：只有「日线 + 一买 + 温和档」挂「先看 2 根」的观察规则
       —— 60/30 分钟与一卖侧没做同口径拆分，挂上去就是拿错口径冒充实测。 */
    if (!_isMin && isBuy1 && tier === _EN_WAIT.tier) {
      pt.energy_wait = {
        k: "vmax2", n: _EN_WAIT.nUp, p: _EN_WAIT.pUp, nNo: _EN_WAIT.nNo, pNo: _EN_WAIT.pNo,
        txt: _EN_WAIT.txt
      };
    }
    /* v1.60.665 修正：点后 N 根必须以「极值那根 K 线」为起点。
       pt.date 是笔内极值出现的 K 线，p.raw_end_idx（= i）是笔结束那根，两者常差 1~3 根；
       拿笔尾算 r2 / hold2 / clv2 会让卡面数字与统计口径（一律按 date 对齐）错位。
       实测：sz000001 2022-08-02 那点按笔尾算出 +0.41%，按 date 算是 −1.02%，足够把一档判反。 */
    const _pIdx = (function () {
      const _ds = String(pt.date || "").slice(0, 10);
      if (!_ds) return i;
      for (let _z = klines.length - 1; _z >= 0; _z--) {
        if (String(klines[_z].date || "").slice(0, 10) === _ds) return _z;
      }
      return i;
    })();
    /* v1.60.661：一卖侧不看量比，看「点后 2 根有没有顺势跌 + 第 2 根收得够低」。
       —— 只挂日线 + 一卖；一买侧同字段反向，绝不能互相套用。 */
    if (!_isMin && isSell1 && (_pIdx + 2) < klines.length) {
      const _r2d = (+klines[_pIdx + 2].close / +klines[_pIdx].close) - 1;
      const _b2 = klines[_pIdx + 2];
      const _rng = Math.max(1e-9, (+_b2.high || 0) - (+_b2.low || 0));
      const _clv = ((+_b2.close || 0) - (+_b2.low || 0)) / _rng;
      const _okR = _r2d <= _EN_SELL.r2Cut;
      const _okC = _clv <= _EN_SELL.clvCut;
      /* 662：点后 2 根的最低点有没有回踩到卖点当根最低价上方 1% 以内（正数=没跌破）
         —— 这是唯一有区分力的价格承接字段，但它只在一卖侧成立，且是「负面」信号 */
      const _loI = +klines[_pIdx].low || 0;
      const _lo2 = Math.min(+klines[_pIdx + 1].low || 0, +klines[_pIdx + 2].low || 0);
      const _hold2 = (1 - _lo2 / Math.max(1e-9, _loI)) * 100;
      const _okG = (_hold2 >= 0 && _hold2 < _EN_SELL.grindCut);
      const _none = !_okR;
      pt.sell_confirm = {
        r2: round4(_r2d), clv2: round4(_clv), hold2: round4(_hold2),
        level: (_okR && _okC) ? "双确认" : (_okR ? "只顺势" : "无确认"),
        grind: (_none && _okG) ? true : false,
        p: _okR ? (_okC ? _EN_SELL.pBoth : _EN_SELL.pR2) : _EN_SELL.pNone,
        n: _okR ? (_okC ? _EN_SELL.nBoth : _EN_SELL.nR2) : _EN_SELL.nNone,
        txt: (_okR && _okC)
          ? "一卖确认到位：点后 2 根又跌 3% 且第 2 根收在当日下 15% 位（没承接）→ 20 根 88.1%（n=335；661 的 97.9% 是 48 个点，扩样后高估了 9.8pp）"
          : _okR
            ? "只顺势、没确认承接：点后 2 根跌了 3% 以上，但收盘没塌到地板 → 87.5%（n=566）"
            : (_none && _okG)
              ? "没确认、而且回踩贴着卖点低点磨（2 根最低价在点低点上方 1% 内）→ 20 根 73.8%（n=294，v1.60.665 扩样修正；"
                + "663 那版 63.1% 是 65 个点的小样本，低估了），同为无确认但没磨的另 634 个是 77.2%（665 口径）。空头推不动就是卖错，别拿它当已卖对；"
                + "越拖越明显：5 根 84.3% / 10 根 79.2% / 20 根 73.8%——10 根内大多照跌，这是时间成本，不是方向立刻反"
              : "没确认：点后 2 根没跌出 3%（或还在反弹）→ 76.7%（n=1199，v1.60.668 扩样；661 的 74.7% 是 217 个点）"
      };
    }
    /* v1.60.669：卖侧量能档（放量/缩量）。与 sell_confirm 并列的独立判据，只用点当日及之前的数据。
       放在 _pIdx 之后，索引与 sell_confirm 同源（都按 pt.date 定位到原始 K 线），不涉及包含处理索引重映射。 */
    if (!_isMin && isSell1 && _pIdx >= 21) {
      let _aSum = 0, _aN = 0;
      for (let _j = _pIdx - 20; _j < _pIdx; _j++) {
        const _a = (+klines[_j].close || 0) * (+klines[_j].volume || 0);
        if (_a > 0) { _aSum += _a; _aN++; }
      }
      const _aCur = (+klines[_pIdx].close || 0) * (+klines[_pIdx].volume || 0);
      if (_aN >= 15 && _aSum > 0 && _aCur > 0) {
        const _amp = _aCur / (_aSum / _aN);
        const _vol = _amp >= _EN_VOL.cut;
        const _scLv = (pt.sell_confirm && pt.sell_confirm.level) || null;
        let _pV = _EN_VOL.pVol, _nV = _EN_VOL.nVol, _pC = _EN_VOL.pCalm, _nC = _EN_VOL.nCalm;
        if (_scLv === "双确认") { _pV = _EN_VOL.pVolC; _nV = _EN_VOL.nVolC; _pC = _EN_VOL.pCalmC; _nC = _EN_VOL.nCalmC; }
        else if (_scLv === "只顺势") { _pV = _EN_VOL.pVolG; _nV = _EN_VOL.nVolG; _pC = _EN_VOL.pCalmG; _nC = _EN_VOL.nCalmG; }
        else if (_scLv === "无确认") { _pV = _EN_VOL.pVolN; _nV = _EN_VOL.nVolN; _pC = _EN_VOL.pCalmN; _nC = _EN_VOL.nCalmN; }
        pt.sell_vol = {
          amp: round4(_amp), cut: _EN_VOL.cut,
          level: _vol ? "放量" : "缩量",
          p: _vol ? _pV : _pC, n: _vol ? _nV : _nC,
          pAll: _vol ? _EN_VOL.pVol : _EN_VOL.pCalm, nAll: _vol ? _EN_VOL.nVol : _EN_VOL.nCalm,
          txt: _vol
            ? "点当日放量（≥1.2 倍前 20 日均额）→ 20 根 83.1%（n=1420 / 365 票），比缩量的 77.8% 高 5.3pp；"
              + "拖长更明显（60 根 77.7% 对 69.7%），5 根只差 0.9pp——这是中期信号，不是次日信号"
            : "点当日缩量（<1.2 倍前 20 日均额）→ 20 根 77.8%（n=675 / 262 票），比放量的 83.1% 低 5.3pp；"
              + "分年 2022/2025 这条会失效，别把它当硬门槛"
        };
      }
    }
    /* v1.60.665：一买侧唯一站得住的判据是「点后 2 根收盘涨够 3%」（r2），跨根价格结构一个都不挂。
       破买点高点 / 贴高点磨控 r2 后归零（88.9 对 88.5、64.6 对 69.8），都是 r2 的影子（ρ=0.859）。 */
    if (!_isMin && isBuy1 && (_pIdx + 2) < klines.length) {
      const _br2 = (+klines[_pIdx + 2].close / +klines[_pIdx].close) - 1;
      const _okB = _br2 >= _EN_BUY.r2Cut;
      pt.buy_confirm = {
        r2: round4(_br2), ok: _okB ? true : false,
        level: _okB ? "两根确认" : "两根没跟上",
        p: _okB ? _EN_BUY.pYes : _EN_BUY.pNo,
        n: _okB ? _EN_BUY.nYes : _EN_BUY.nNo,
        txt: _okB
          ? "一买后 2 根收盘涨够 3%：多头真的反攻了 → 20 根兑现 88.3%（n=957），四窗 98.5 / 92.5 / 88.3 / 75.4"
          : "一买后 2 根没涨够 3%：买点还没被验证 → 20 根只有 68.4%（n=1163）；这不是卖错，是别急着加仓"
      };
      /* v1.60.671：确认之后再分强度三档（同一 r2，不一刀切）。只在确认时挂，没跟上不挂。 */
      if (_okB) {
        const _r2p = _br2 * 100;
        const _gk = _r2p >= _EN_GRADE.cutC ? "C" : (_r2p >= _EN_GRADE.cutB ? "B" : "A");
        const _g = _EN_GRADE[_gk];
        pt.buy_grade = {
          g: _gk, name: _g.name, r2p: round4(_r2p),
          p20: _g.p20, n20: _g.n20, p60: _g.p60, n60: _g.n60, s20: _g.s20, s60: _g.s60,
          m20: _g.m20, m60: _g.m60,
          txt: _gk === "C"
            ? ("反攻很猛（2 根涨 " + _r2p.toFixed(1) + "% > 10%）→ 20 根 95.4%（n=153 / 123 票），60 根 88.0%；"
              + "均值 +18.4% / +21.6%。买侧四档里最强的一格，bootstrap 两条窗口都是 P(>0)=100%")
            : _gk === "B"
              ? ("反攻够看（2 根涨 " + _r2p.toFixed(1) + "%，6~10%）→ 20 根 90.5%（n=231 / 163 票），60 根 77.9%；"
                + "均值 +13.1% / +13.7%。比「刚好 3%」强 5.4pp，够格加仓、但仍要看次级别")
              : ("只是刚好确认（2 根涨 " + _r2p.toFixed(1) + "%，3~6%）→ 20 根 85.1%（n=484 / 243 票），60 根 65.2%；"
                + "均值 +8.1% / +6.6%。这一档最容易「确认完又回落」，别把 85% 当 95% 用")
        };
      }
    }
    /* v1.60.670：买侧第二层 —— 买在套牢区下方（点价相对前 60 日 VWAP 的偏离）。
       只能在 buy_confirm 之后算：命中率要按确认档取（深套只在「两根确认」内加分 +6.1pp，
       「两根没跟上」内 −0.5pp 无增量；深套点 65% 本来就是确认点，不做这一步会重复计数）。 */
    if (!_isMin && isBuy1 && _pIdx >= 61) {
      let _pvS = 0, _vvS = 0, _cN = 0;
      for (let _j = _pIdx - 60; _j < _pIdx; _j++) {
        const _c = (+klines[_j].close || 0), _v = (+klines[_j].volume || 0);
        const _amt = _c * _v;
        if (_amt > 0) { _pvS += _amt; _vvS += _v; _cN++; }
      }
      if (_cN >= 45 && _vvS > 0 && _pvS > 0) {
        const _vw = _pvS / _vvS;
        const _px = (+klines[_pIdx].close || 0);
        if (_vw > 0 && _px > 0) {
          const _gap = ((_px / _vw) - 1) * 100;
          const _deep = _gap <= _EN_COST.cut;
          const _bcLv = (pt.buy_confirm && pt.buy_confirm.level) || null;
          let _pD = _EN_COST.pDeep, _nD = _EN_COST.nDeep, _pS = _EN_COST.pShallow, _nS = _EN_COST.nShallow;
          if (_bcLv === "两根确认") { _pD = _EN_COST.pDeepC; _nD = _EN_COST.nDeepC; _pS = _EN_COST.pShallowC; _nS = _EN_COST.nShallowC; }
          else if (_bcLv === "两根没跟上") { _pD = _EN_COST.pDeepN; _nD = _EN_COST.nDeepN; _pS = _EN_COST.pShallowN; _nS = _EN_COST.nShallowN; }
          pt.buy_cost = {
            gap: round4(_gap), vwap: round4(_vw), cut: _EN_COST.cut,
            level: _deep ? "深套区" : "未深套",
            p: _deep ? _pD : _pS, n: _deep ? _nD : _nS,
            pAll: _deep ? _EN_COST.pDeep : _EN_COST.pShallow,
            nAll: _deep ? _EN_COST.nDeep : _EN_COST.nShallow,
            txt: _deep
              ? ("点价比前 60 日成交均价低 " + Math.abs(round4(_gap)).toFixed(2) + "%（≤ −15% 深套区）→ 20 根 84.3%（n=464 / 229 票），"
                + "比其他位置高 9.4pp；60 根票级 84.9% 对 68.2%。但它只在「两根确认」内加分（92.3% 对 86.2%），"
                + "没跟上时没差别——是第二层，不是门槛")
              : ("点价比前 60 日成交均价高 " + Math.abs(round4(_gap)).toFixed(2) + "%（未深套）→ 20 根 74.9%（n=1542 / 316 票），"
                + "低于深套区的 84.3%；不过深套要丢 76.9% 的点，深套只作加强、不作否决")
          };
        }
      }
    }
    pt.energy_hold = isBuy1 ? st.holdB : st.holdS;
    pt.caliber = (pt.caliber || "") + (_isH60 ? "＋量能档（v1.60.657 60分钟实测）"
      : _isM30 ? "＋量能档（v1.60.655 分钟级实测）"
        : _isMinOther ? ("＋量能档（" + _lv + "未实测，只给量比）")
          : "＋量能档（v1.60.654 扩容实测）");
  }
  return ptsIn;
}

/* v1.60.667 一买成色（结构两因子）：只用「点之前已成立的信息」+ 背驰面积比，不引入未来数据。
   实测样本：tools\_v667_px2.json（240 票 × 两段日线窗口，955 个原文一买点 / 138 只票；字段直接读本函数产出，
   与卡面 100% 同源，不再自算口径）
     背驰过猛  area<0.3（c 段 MACD 面积不到 b 段三成）→ 20 根 73.4%（n=335 / 120 票）
     跌得太急  barr<5（下跌笔不足 5 根、趋势没走出来）→ 20 根 65.1%（n=43 / 40 票）
   两条都不触 = 干净：20 根 82.4%（n=546 / 130 票，票级 84.0%）；
   触任一 = 有瑕：72.8%（n=345 / 121 票，票级 75.5%），差 9.6pp（熊市 8.3pp / 近期 12.8pp 同向）。
   与「两根确认 / 两根没跟上」正交，四角梯度 91.6 / 84.2 / 75.9 / 64.3（跨度 27.3pp）。
   ★ 原拟的第三因子「没破中枢」被删：段中枢（sysPivots）口径下 zdGap 中位 −31.5%，只触发 24 点 / 7 只票，
   不可验证，留着会让卡面出现一条自己都不知道准不准的判据。
   ★ 不做过滤：过滤掉有瑕要丢 39.2% 的点，只换 +3.7pp，代价不划算；成色只作分档披露。 */
var _EN_QUAL = { areaMax: 0.3, barMin: 5 };

function buyQualityOf(pens, pivots, pair, cPen) {
  const p = (pens && pens[cPen]) || {};
  const area = (pair && typeof pair.area_ratio === "number" && isFinite(pair.area_ratio)) ? pair.area_ratio : null;
  const barr = (p.start_idx !== undefined && p.start_idx !== null && p.end_idx !== undefined && p.end_idx !== null)
    ? (p.end_idx - p.start_idx) : null;
  const pv = pivots || [];
  let z = null, nPiv = 0;
  for (let i = 0; i < pv.length; i++) {
    const t = pv[i];
    if (t && t.pen_end !== undefined && t.pen_end !== null && t.pen_end < cPen) { z = t; nPiv++; }
  }
  const lo = (p.low !== undefined && p.low !== null) ? p.low : null;
  const zdGap = (z && z.ZD && lo) ? Math.round((lo / z.ZD - 1) * 10000) / 100 : null;
  const bad = [];
  if (area !== null && area < _EN_QUAL.areaMax) bad.push("背驰过猛");
  if (barr !== null && barr < _EN_QUAL.barMin) bad.push("跌得太急");
  return {
    lv: bad.length ? "bad" : "clean", bad: bad,
    area: (area === null ? null : Math.round(area * 1000) / 1000),
    barr: barr, zdGap: zdGap, nPiv: nPiv,
    basis: "成色两因子（面积比 " + (area === null ? "—" : Math.round(area * 100) / 100)
      + " / 下跌笔 " + (barr === null ? "—" : barr) + " 根 / 相对中枢下沿 "
      + (zdGap === null ? "—" : (zdGap > 0 ? "+" : "") + zdGap + "%") + "）"
  };
}

/* v1.60.667：成色里的「下跌笔根数」必须用原始 K 线根数（用户数图得到的就是这个），
   笔的 start_idx/end_idx 是包含处理后索引，实测同一点会小 5~9 根（sh600588 2024-07-16：31 vs 40），
   会把「跌够 5 根」错判成「跌得太急」。这里用 K 线日期重新映射，再按同一阈值重判档位。 */
function refineBuyQuality(rawPts, pens, klines) {
  const pts = (rawPts && rawPts.points) || (Array.isArray(rawPts) ? rawPts : []);
  if (!pts.length || !Array.isArray(klines) || !klines.length) return 0;
  const idxOf = {};
  for (let i = 0; i < klines.length; i++) {
    const k = String(klines[i] && klines[i].date || "").slice(0, 10);
    if (k) idxOf[k] = i;
  }
  let n = 0;
  for (let j = 0; j < pts.length; j++) {
    const p = pts[j], q = p && p.buy_quality;
    if (!q || p.type !== "一买候选") continue;
    const pen = pens && pens[p.pen];
    if (!pen) continue;
    const a = idxOf[String(pen.start_date || "").slice(0, 10)];
    const b = idxOf[String(pen.end_date || "").slice(0, 10)];
    if (a === undefined || b === undefined || b <= a) continue;
    q.barr = b - a;
    q.barr_src = "原始K线根数";
    const bad = [];
    if (q.area !== null && q.area !== undefined && q.area < _EN_QUAL.areaMax) bad.push("背驰过猛");
    if (q.barr < _EN_QUAL.barMin) bad.push("跌得太急");
    q.bad = bad;
    q.lv = bad.length ? "bad" : "clean";
    q.basis = "成色两因子（面积比 " + (q.area === null ? "—" : q.area)
      + " / 下跌笔 " + q.barr + " 根 / 相对中枢下沿 "
      + (q.zdGap === null ? "—" : ((q.zdGap > 0 ? "+" : "") + q.zdGap + "%")) + "）";
    n++;
  }
  return n;
}

/* v1.60.668 一卖成色（结构两因子，对称候选）：先只采集原值，卡面不渲染。
   667 已证明买侧「背驰过猛 / 跌得太急」有区分力，但卖侧不能直接照搬 —— 必须先有真实数据证明
   「点后 20 根是下跌」的命中率随这两条变化，否则就是臆造镜像。这里只记录原始数值与对称档位初值，
   阈值是否成立由 tools\_v668_px.js + _v668_an*.py 用真实行情判定，成立才上卡面与指南。 */
function sellQualityOf(pens, pivots, pair, cPen) {
  const p = (pens && pens[cPen]) || {};
  const area = (pair && typeof pair.area_ratio === "number" && isFinite(pair.area_ratio)) ? pair.area_ratio : null;
  const barr = (p.start_idx !== undefined && p.start_idx !== null && p.end_idx !== undefined && p.end_idx !== null)
    ? (p.end_idx - p.start_idx) : null;
  const pv = pivots || [];
  let z = null, nPiv = 0;
  for (let i = 0; i < pv.length; i++) {
    const t = pv[i];
    if (t && t.pen_end !== undefined && t.pen_end !== null && t.pen_end < cPen) { z = t; nPiv++; }
  }
  const hi = (p.high !== undefined && p.high !== null) ? p.high : null;
  const zgGap = (z && z.ZG && hi) ? Math.round((hi / z.ZG - 1) * 10000) / 100 : null;
  const bad = [];
  if (area !== null && area < _EN_QUAL.areaMax) bad.push("背驰过猛");
  if (barr !== null && barr < _EN_QUAL.barMin) bad.push("涨得太急");
  return {
    lv: bad.length ? "bad" : "clean", bad: bad,
    area: (area === null ? null : Math.round(area * 1000) / 1000),
    barr: barr, zgGap: zgGap, nPiv: nPiv,
    basis: "卖侧成色两因子（面积比 " + (area === null ? "—" : Math.round(area * 100) / 100)
      + " / 上涨笔 " + (barr === null ? "—" : barr) + " 根 / 相对中枢上沿 "
      + (zgGap === null ? "—" : (zgGap > 0 ? "+" : "") + zgGap + "%") + "）"
  };
}

/* v1.60.668：卖侧笔根数同样换成原始 K 线根数（买侧 667 已踩过这个坑：包含处理索引会小 5~9 根） */
function refineSellQuality(rawPts, pens, klines) {
  const pts = (rawPts && rawPts.points) || (Array.isArray(rawPts) ? rawPts : []);
  if (!pts.length || !Array.isArray(klines) || !klines.length) return 0;
  const idxOf = {};
  for (let i = 0; i < klines.length; i++) {
    const k = String(klines[i] && klines[i].date || "").slice(0, 10);
    if (k) idxOf[k] = i;
  }
  let n = 0;
  for (let j = 0; j < pts.length; j++) {
    const p = pts[j], q = p && p.sell_quality;
    if (!q || p.type !== "一卖候选") continue;
    const pen = pens && pens[p.pen];
    if (!pen) continue;
    const a = idxOf[String(pen.start_date || "").slice(0, 10)];
    const b = idxOf[String(pen.end_date || "").slice(0, 10)];
    if (a === undefined || b === undefined || b <= a) continue;
    q.barr = b - a;
    q.barr_src = "原始K线根数";
    const bad = [];
    if (q.area !== null && q.area !== undefined && q.area < _EN_QUAL.areaMax) bad.push("背驰过猛");
    if (q.barr < _EN_QUAL.barMin) bad.push("涨得太急");
    q.bad = bad;
    q.lv = bad.length ? "bad" : "clean";
    q.basis = "卖侧成色两因子（面积比 " + (q.area === null ? "—" : q.area)
      + " / 上涨笔 " + q.barr + " 根 / 相对中枢上沿 "
      + (q.zgGap === null ? "—" : ((q.zgGap > 0 ? "+" : "") + q.zgGap + "%")) + "）";
    n++;
  }
  return n;
}

function rawBuySellPoints(pens, pivots, divRaw, cands) {
  const pts = [];
  const pairs = (divRaw && divRaw.pairs) || [];
  const seen = {};
  for (let k = 0; k < pairs.length; k++) {
    const d = pairs[k];
    if ((d.scope || "").indexOf("趋势") < 0) continue;
    const key = d.dir + ":" + d.c_pen;
    if (seen[key]) continue;
    seen[key] = true;
    const p = pens[d.c_pen];
    if (!p) continue;
    const _pt = {
      type: (d.dir === "down") ? "一买候选" : "一卖候选",
      dir: (d.dir === "down") ? "多" : "空",
      pen: d.c_pen, price: round4(d.dir === "down" ? p.low : p.high), date: p.end_date,
      basis: "原文 L2320：第一类买点由趋势背驰构成（" + d.scope + "，grade=" + d.grade + "）",
      caliber: "原文口径"
    };
    /* v1.60.667：一买带出「成色」三因子，卡面按档位披露；一卖侧无对称判据，不臆造 */
    if (d.dir === "down") _pt.buy_quality = buyQualityOf(pens, pivots, d, d.c_pen);
    /* v1.60.668：一卖侧对应字段（先采集，卡面待数据结论） */
    if (d.dir === "up") _pt.sell_quality = sellQualityOf(pens, pivots, d, d.c_pen);
    pts.push(_pt);
  }
  for (let k = 0; k < pts.length; k++) {
    const b1 = pts[k];
    if (b1.type !== "一买候选") continue;
    let up = -1;
    for (let x = b1.pen + 1; x < pens.length; x++) { if (pens[x].dir === "up") { up = x; break; } }
    if (up < 0) continue;
    let dn = -1;
    for (let x = up + 1; x < pens.length; x++) { if (pens[x].dir === "down") { dn = x; break; } }
    if (dn < 0) continue;
    if (!(pens[dn].low > pens[b1.pen].low)) continue;
    pts.push({
      type: "二买候选", dir: "多", pen: dn, price: round4(pens[dn].low), date: pens[dn].end_date,
      basis: "原文第 17 课：一买后第一次回调不破一买低点 " + round4(pens[b1.pen].low),
      caliber: "原文口径"
    });
  }
  for (let k = 0; k < pts.length; k++) {
    const s1 = pts[k];
    if (s1.type !== "一卖候选") continue;
    let dn = -1;
    for (let x = s1.pen + 1; x < pens.length; x++) { if (pens[x].dir === "down") { dn = x; break; } }
    if (dn < 0) continue;
    let up = -1;
    for (let x = dn + 1; x < pens.length; x++) { if (pens[x].dir === "up") { up = x; break; } }
    if (up < 0) continue;
    if (!(pens[up].high < pens[s1.pen].high)) continue;
    pts.push({
      type: "二卖候选", dir: "空", pen: up, price: round4(pens[up].high), date: pens[up].end_date,
      basis: "原文第 17 课（镜像）：一卖后第一次反弹不破一卖高点 " + round4(pens[s1.pen].high),
      caliber: "原文口径"
    });
  }
  for (let k = pivots.length - 1; k >= 0; k--) {
    const z = pivots[k];
    let up = -1;
    for (let x = z.pen_end + 1; x < pens.length; x++) {
      if (pens[x].dir === "up" && pens[x].high > z.ZG) { up = x; break; }
    }
    if (up >= 0) {
      let dn = -1;
      for (let x = up + 1; x < pens.length; x++) {
        if (pens[x].dir === "down" && pens[x].low > z.ZG) { dn = x; break; }
      }
      if (dn >= 0) {
        pts.push({
          type: "三买候选", dir: "多", pen: dn, price: round4(pens[dn].low), date: pens[dn].end_date,
          basis: "原文 L3056：离开中枢 中枢上沿 " + round4(z.ZG) + " 后反抽不重回中枢",
          caliber: "原文口径"
        });
      }
    }
    let dn2 = -1;
    for (let x = z.pen_end + 1; x < pens.length; x++) {
      if (pens[x].dir === "down" && pens[x].low < z.ZD) { dn2 = x; break; }
    }
    if (dn2 >= 0) {
      let up2 = -1;
      for (let x = dn2 + 1; x < pens.length; x++) {
        if (pens[x].dir === "up" && pens[x].high < z.ZD) { up2 = x; break; }
      }
      if (up2 >= 0) {
        pts.push({
          type: "三卖候选", dir: "空", pen: up2, price: round4(pens[up2].high), date: pens[up2].end_date,
          basis: "原文 L3056（镜像）：跌破中枢 中枢下沿 " + round4(z.ZD) + " 后反抽不重回中枢",
          caliber: "原文口径"
        });
      }
    }
  }
  const fam = function (t) { return String(t || "").replace("候选", ""); };
  const gated = cands || [];
  const dropped = [];
  for (let k = 0; k < pts.length; k++) {
    const p = pts[k];
    const hit = gated.some(function (c) {
      return fam(c.type) === fam(p.type) && String(c.date || "").slice(0, 10) === String(p.date || "").slice(0, 10);
    });
    if (!hit) {
      dropped.push({ type: p.type, date: p.date, price: p.price,
        reason: "引擎附加门槛未通过（60% 回抽 / divWeak 过滤 / 次级别门 / 区间判定）" });
    }
  }
  const counts = {};
  for (let k = 0; k < pts.length; k++) { counts[fam(pts[k].type)] = (counts[fam(pts[k].type)] || 0) + 1; }
  return {
    caliber: "原文口径（只按位置定义，不加 60% 回抽、divWeak、次级别门）",
    points: pts,
    counts: counts,
    raw_n: pts.length,
    gated_n: gated.filter(function (c) { return c && c.price !== null && c.price !== undefined; }).length,
    gated_any_n: gated.length,
    gated_watch_n: gated.filter(function (c) { return !c || c.price === null || c.price === undefined; }).length,
    dropped: dropped,
    note: "二买/二卖用本级别笔作「次级别走势类型」的近似（与全引擎口径一致）；gated_n 只数带价格的真点，「观察/待定」单列 gated_watch_n（否则观察会被当成点）；raw 集只用于审计原文判据是否被门槛吃掉，不替换 buy_sell_candidates"
  };
}

/* 5) 走势完成分档（原文「走势终完美」L1206-1250 + 第 24 课背驰 + 第 20 课三买）
   原文：走势类型必以背驰或反方向的次级别走势类型结束。故「完成」的强证据只有两类：
   ① 本级别背驰成立；② 反向第三类买卖点成立（离开后反抽不重回中枢）。
   仅凭「最后中枢未延伸到最新笔」判完成，只能算近似（会有一笔滞后），必须自认。 */
/* v1.60.177：完成判定第三条强证据——末中枢被反向有效击穿（连续 3 根收盘越过 ZD/ZG）。
   原文「任何走势类型必然完成」= 前一走势类型结束、新走势类型开始；中枢被反向有效突破即前一段结束的硬证据。 */
function reverseBreakOfLastPivot(pivots, pens, closes, dates) {
  if (!pivots || !pivots.length || !pens || !closes || !closes.length) return null;
  const z = pivots[pivots.length - 1];
  const pe = pens[z.pen_end];
  if (!pe || pe.raw_end_idx === undefined || pe.raw_end_idx === null) return null;
  const base = pe.raw_end_idx;
  let up = 0, dn = 0;
  for (let i = base + 1; i < closes.length; i++) {
    if (closes[i] > z.ZG) { up++; dn = 0; }
    else if (closes[i] < z.ZD) { dn++; up = 0; }
    else { up = 0; dn = 0; }
    if (up >= 3) return { side: "up", kline_idx: i, date: (dates ? (dates[i] || null) : null), ZG: round4(z.ZG), ZD: round4(z.ZD), bars: up, start_idx: i - up + 1 };
    if (dn >= 3) return { side: "down", kline_idx: i, date: (dates ? (dates[i] || null) : null), ZG: round4(z.ZG), ZD: round4(z.ZD), bars: dn, start_idx: i - dn + 1 };
  }
  return null;
}
function finishGrade(struct, div, cands, ctx) {
  if (!struct) return { grade: "unknown", basis: "无 structure 结果" };
  if (struct.finished !== true) {
    return { grade: "unfinished", basis: "最后中枢仍延伸到最新笔，走势未完成",
      evidence: { pivot_closed: (struct.pivot_closed === undefined ? null : struct.pivot_closed) } };
  }
  if (div && div.c_pen !== undefined && div.c_pen !== null) {
    return { grade: "strict_divergence", basis: "本级别背驰成立（原文：走势类型以背驰结束）",
      evidence: { div_type: (div.type === undefined ? null : div.type),
        div_date: (div.date === undefined ? null : div.date),
        div_scope: (div.scope === undefined ? null : div.scope) } };
  }
  const third = (cands || []).filter(function (c) { return c.type === "三买候选" || c.type === "三卖候选"; });
  if (third.length) {
    return { grade: "strict_third_point", basis: "反向第三类买卖点成立（原文 L3056：离开后反抽不重回中枢）",
      evidence: { type: third[third.length - 1].type,
        date: (third[third.length - 1].date === undefined ? null : third[third.length - 1].date) } };
  }
  const rb = (ctx ? reverseBreakOfLastPivot(ctx.pivots, ctx.pens, ctx.closes, ctx.dates) : null);
  if (rb) {
    return { grade: "strict_reverse_break", basis: "末中枢被反向有效击穿（连续 3 根收盘越过 " + (rb.side === "up" ? "ZG" : "ZD") + "）：前一走势类型结束、新走势类型开始（原文「走势必完美」的硬证据）",
      evidence: { side: rb.side, date: rb.date, bars: rb.bars, ZD: rb.ZD, ZG: rb.ZG } };
  }
  return { grade: "approx_pivot_cut", basis: "仅由「中枢未延伸到最新笔」判定完成（近似，原文要求背驰 / 反向三类买卖点 / 中枢被反向有效击穿）",
    evidence: null };
}


/* v1.60.187 完成判定「原文口径」单列：原文（走势终完美 + 第 24/20 课）只承认两类强证据：
   ① 本级别背驰；② 反向第三类买卖点，且必须是次级别走势类型确认过的（bsp_state_original=confirmed）。
   「连续 3 根收盘越过 ZG/ZD」是自定辅助线，只作参考，不算严格完成。旧 finished_grade 保留不动以免改口径。
*/

/* v1.60.188 完成判定第三类强证据：反向「次级别走势类型」。
   原文（走势终完美）只说走势类型以背驰或反方向次级别走势类型结束，此前只有 3 根收盘击穿这条自定辅助线。
   这里用次级别真实结构判一次走势类型：末中枢结束日之后，次级别至少走出一座中枢（≥3 笔重叠）并且反向离开该中枢
   （向下走势要求末笔新低跌破该次级别中枢 ZD；向上要求新高升破 ZG），同时越过本级别末中枢的 ZD/ZG 才算反向成立。
   数据没接、没覆盖、笔不够、中枢没成，分别如实标，不拿「有笔」冒充走势类型。
*/
function reverseLowerTrend(lower, fromDate, side, boundary) {
  const out = { status: "unverified_no_lower", note: "未接次级别数据，反向次级别走势类型无法验证", evidence: { has_lower: false } };
  if (!lower || !lower.pens || !lower.pens.length) return out;
  out.evidence.has_lower = true;
  out.evidence.level = (lower.meta && lower.meta.level) || null;
  const rng = (lower.meta && lower.meta.range) || null;
  const from = dtKey(fromDate || "");
  if (!from) { out.status = "unverified_no_date"; out.note = "末中枢没有结束日，无法对齐次级别"; return out; }
  if (rng && cmpDateTime(from, rng[0]) < 0) {
    out.status = "uncovered_before"; out.note = "末中枢结束日早于次级别数据起点，这一段没有次级别可判"; return out;
  }
  const after = lower.pens.filter(function (q) { return cmpDateTime(q.end_date, from) >= 0; });
  out.evidence.after_pens = after.length;
  if (after.length < 3) { out.status = "pending_insufficient_pens"; out.note = "末中枢结束后次级别只有 " + after.length + " 笔，构不成走势类型（至少 3 笔）"; return out; }
  /* v1.60.196：反向次级别走势类型按“中枢序列分解出的完成走势段”判，
     不再只看最后一笔是否越过最后一座中枢。这样一段包含多座中枢的反向趋势才算数。 */
  const td = lowerTrendSegments(lower, from, (lower.meta && lower.meta.range) ? lower.meta.range[1] : null, true);
  out.evidence.trend_segments = td.segments;
  out.evidence.trend_segments_n = td.total_n;
  const sameDir = (td.segments || []).filter(function (s) { return s.dir === side; });
  const done = sameDir.filter(function (s) { return s.completed; });
  out.evidence.reverse_segments = sameDir.length;
  out.evidence.reverse_completed = done.length;
  if (!sameDir.length) {
    out.status = "pending_not_reverse";
    out.note = "末中枢结束后次级别还没有向" + (side === "down" ? "下" : "上") + "的走势段，反向走势未走出";
    return out;
  }
  if (!done.length) {
    out.status = "pending_lower_trend";
    out.note = "末中枢结束后次级别已出现向" + (side === "down" ? "下" : "上") + "走势，但尚无走完的反向走势类型（" + sameDir.length + " 段中完成 0 段）";
    return out;
  }
  const seg = done[done.length - 1];
  const extreme = (side === "down") ? seg.low : seg.high;
  if (extreme === null || extreme === undefined) {
    out.status = "pending_lower_trend"; out.note = "反向走势段极值缺失，无法核是否越过本级别中枢边界"; return out;
  }
  const broke = (side === "down") ? (extreme < boundary) : (extreme > boundary);
  if (!broke) {
    out.status = "no_break_boundary";
    out.note = "次级别已走完反向走势（" + seg.trend_type + "，" + seg.pivots + " 个中枢），但极值 " + f4(extreme) + " 未越过本级别 " + (side === "down" ? "ZD " : "ZG ") + f4(boundary);
    return out;
  }
  out.status = "confirmed";
  out.note = "末中枢结束后次级别已走完反向走势类型（" + seg.trend_type + "，" + seg.pivots + " 个" + (seg.pivot_kind === "seg" ? "段中枢" : "笔中枢") + "），极值 " + f4(extreme) + " 已越过本级别 " + (side === "down" ? "ZD " : "ZG ") + f4(boundary) + "，构成反向次级别走势类型";
  out.evidence.pivot = { ZD: seg.pivots_zg_zd && seg.pivots_zg_zd.length ? seg.pivots_zg_zd[0].ZD : null, ZG: seg.pivots_zg_zd && seg.pivots_zg_zd.length ? seg.pivots_zg_zd[0].ZG : null };
  out.evidence.reverse_trend = seg;
  out.evidence.extreme = round4(extreme);
  return out;
}

function finishGradeOriginal(struct, div, cands, ctx) {
  if (!struct) return { grade: "unknown", basis: "无 structure 结果" };
  if (struct.finished !== true) {
    return { grade: "unfinished", basis: "最后中枢仍延伸到最新笔，走势未完成" };
  }
  if (div && div.c_pen !== undefined && div.c_pen !== null) {
    return { grade: "strict_divergence", basis: "本级别背驰成立（原文：走势类型以背驰结束）",
      evidence: { div_type: (div.type === undefined ? null : div.type), div_date: (div.date === undefined ? null : div.date) } };
  }
  const third = (cands || []).filter(function (c) {
    return (c.type === "三买候选" || c.type === "三卖候选") && c.bsp_state_original === "confirmed";
  });
  if (third.length) {
    return { grade: "strict_third_point", basis: "反向第三类买卖点成立，且离开段/回试段均为次级别走势类型、分型未被破坏（原文 L3056）",
      evidence: { type: third[third.length - 1].type, date: (third[third.length - 1].date === null ? null : third[third.length - 1].date) } };
  }
  const rb = (ctx ? reverseBreakOfLastPivot(ctx.pivots, ctx.pens, ctx.closes, ctx.dates) : null);
  /* v1.60.188 原文第三类强证据：反向次级别走势类型（末中枢结束日之后） */
  let rlt = null;
  if (ctx && ctx.lower && ctx.pivots && ctx.pivots.length) {
    const lz = ctx.pivots[ctx.pivots.length - 1];
    const le = ctx.pens[lz.pen_end];
    const lfrom = le ? le.end_date : null;
    /* 反向方向取本级别走势的反方向：上涨→找向下次级别走势，下跌→找向上；盘整没有反向可谈 */
    const ltr = String(struct.trend || "");
    const ls = /下跌/.test(ltr) ? "up" : (/上涨/.test(ltr) ? "down" : null);
    if (!ls) { rlt = { status: "not_applicable_consolidation", note: "本级别是盘整，原文「反方向次级别走势类型」不适用", evidence: { trend: ltr } }; }
    else {
    const lb = (ls === "down") ? lz.ZD : lz.ZG;
    rlt = reverseLowerTrend(ctx.lower, lfrom, ls, lb);
    if (rlt.status === "confirmed") {
      return { grade: "strict_reverse_lower_trend",
        basis: "末中枢结束后次级别走出反向走势类型并越过 " + (ls === "down" ? "ZD" : "ZG") + "（原文：走势类型以反方向次级别走势类型结束）",
        evidence: { lower_trend: rlt } };
    }
    }
  }
  return { grade: "approx_pivot_cut",
    basis: "未满足原文两类强证据（本级别背驰 / 次级别确认的反向三类买卖点），只能按「中枢被切断」近似判完成"
      + (rb ? "；另有自定辅助信号「连续 3 根收盘越过 " + (rb.side === "up" ? "ZG" : "ZD") + "」（" + (rb.date || "") + "），不作严格依据" : "")
      + (rlt ? "；反向次级别走势类型判读：" + rlt.note : ""),
    evidence: { reverse_break_aux: rb ? { side: rb.side, date: rb.date, bars: rb.bars } : null, reverse_lower_trend: rlt } };
}

/* ---------------- v1.60.258 R1：信号价与信号日期必须同源 ----------------
   实测（_e32_evidence.js / _e33_bytype.js）：102 份真实行情 241 个候选里 99 个（41%）
   的「价格」在它标注的那一天根本没出现过——三卖候选 10.65@2023-01-11 而当日区间是
   [6.54,6.97]（差 52.8%）。根因是候选一律拿「所在笔/段的结束日期」配「区间极值价」，
   段/笔的极值落在起点或内部时，两者就不是同一根 K 线。原文要的是「哪根 K 线出现该极值」，
   不是「这一段哪天结束」。
   处理：只改日期、不改价、不改判定；把笔/段结束日保留到 date_pen_end，并落 date_caliber
   （pen/seg/unverified）供审计。价格在该区间里找不到任何 bar 时标 date_unverified。*/
function annotateCandDates(cands, pens, klines, segs) {
  if (!cands || !cands.length || !klines || !klines.length) return;
  /* 分钟级别日期带时间（"2026-11-23 10:30"），这里一律保留原串，截到 10 位会把分钟级信号全压成同一天。 */
  const dstr = (i) => (klines[i] && klines[i].date) ? String(klines[i].date) : null;
  for (const c of cands) {
    if (!c || c.price === null || c.price === undefined) continue;
    const pi = (c.pen_idx !== undefined && c.pen_idx !== null) ? c.pen_idx : c.from_pen;
    if (pi === undefined || pi === null || !pens[pi]) continue;
    const tol = Math.max(0.005, Math.abs(c.price) * 0.0008);
    const pn = pens[pi];
    const s0 = (pn.raw_start_idx !== undefined ? pn.raw_start_idx : pn.start_idx);
    const e0 = (pn.raw_end_idx !== undefined ? pn.raw_end_idx : pn.end_idx);
    /* v1.60.364→365：同价并列取同一根，且容差内的近似命中不得压过真极值。
       v1.60.363 把笔端点日期改到「极值那根 K」，同价并列时取的是**离区间末端最近**的那根
       （见 alignFractalDatesToExtreme）；这里原来取「最先命中」，于是出现
       「笔端点 2026-06-09、候选 2026-06-08」这种同一端点两个日期的自相矛盾
       （109 只真实日线里 6 例）。改为反向扫描，与笔端点口径一致。 */
    const hitAt = (from, to) => {
      if (from === undefined || to === undefined) return -1;
      const lo = Math.max(0, from), hi = Math.min(klines.length - 1, to);
      let first = -1, best = -1, bestD = Infinity;
      /* v1.60.365：容差内的近似命中不能压过真极值那根。
         30 分钟真实数据（20 只 × 1,023 根，2026-06-01 → 2026-12-07）里 sz000858 一买：
         笔端点 68.87 在 10:00，容差 0.055 让 10:30 的 68.91 也算「命中」，候选于是挂到 10:30，
         同一天出现两个时间。改为「先比价差、价差最小者胜，价差相同再取离区间末端最近」：
         日线同价并列（v1.60.364 修掉的 6 例）价差都是 0，降序扫描下先遇到的就是末端那根，结果不变。 */
      for (let i = hi; i >= lo; i--) {
        const k = klines[i];
        const onHigh = Math.abs(k.high - c.price) <= tol;
        const onLow = Math.abs(k.low - c.price) <= tol;
        if (!onHigh && !onLow) continue;
        if (first < 0) first = i;
        // 多单取低点那根、空单取高点那根
        if (c.dir === "多" ? !onLow : !onHigh) continue;
        const v = (c.dir === "多" ? k.low : k.high);   /* 容差内的近似命中不能压过真极值那根；同价时取离区间末端最近的那根（与笔端点对齐一致） */
        const d = Math.abs(v - c.price);
        if (d < bestD - 1e-12) { best = i; bestD = d; }
      }
      if (best >= 0) return best;
      return first;
    };
    let found = -1, cal = "pen";
    /* 段级候选（二买/二卖/三买/三卖）价取反抽段的极值，极值可能在段首笔：
       bjev_long 三卖 10.65 落在反抽段第 1 笔（92），只看末笔附近 3 笔找不到。 */
    if (c.retrace_seg !== null && c.retrace_seg !== undefined && segs && segs[c.retrace_seg]) {
      const sg = segs[c.retrace_seg];
      const b0 = pens[sg.start_pen], b1 = pens[sg.end_pen];
      if (b0 && b1) {
        const sA = (b0.raw_start_idx !== undefined ? b0.raw_start_idx : b0.start_idx);
        const eA = (b1.raw_end_idx !== undefined ? b1.raw_end_idx : b1.end_idx);
        found = hitAt(sA, eA); cal = "seg";
      }
    }
    if (found < 0) { found = hitAt(s0, e0); cal = "pen"; }
    if (found < 0) {
      const back = pens[Math.max(0, pi - 2)];
      const sB = back ? (back.raw_start_idx !== undefined ? back.raw_start_idx : back.start_idx) : s0;
      found = hitAt(sB, e0); cal = "seg";
    }
    /* v1.60.258 R2：引用未确认笔（末笔未走完）的候选，端点还会随新K线移动。
       实测 102 份真实行情 6 例（二买/三买观察/一买），原文第 17 课要求笔完成才谈端点，
       这里不删候选、不改价，只标 pen_unconfirmed 并在 note 里写清，页面对它按「待确认」处理。 */
    if (pens[pi].confirmed === false) {
      c.pen_unconfirmed = true;
      c.pen_unconfirmed_idx = pi;
      c.note = (c.note ? String(c.note) + "；" : "") + "笔#" + pi + " 尚未确认（末笔未走完，端点会随新K线移动），按第 17 课不算已确认信号";
    }
    const oldDate = String(c.date || "");
    c.date_pen_end = oldDate || null;
    if (found >= 0) {
      c.date_caliber = cal;
      const nd = dstr(found);
      if (nd && nd !== oldDate) { c.date = nd; c.date_fixed = true; }
    } else {
      c.date_caliber = "unverified";
      c.date_unverified = true;
    }
  }
}

/* v1.60.374 吸收 chanlun-trading-system 的输出契约：
   不改任何结构判定，只把已有结论翻译成可审计字段。
   原则：能由已有字段直接推出的才写；推不出的显式标 partial/na，不造数。 */
function buildSkillContract(ctx) {
  const caliber = ctx.caliber || {};
  const struct = ctx.struct || {};
  const pens = ctx.pens || [];
  const segments = ctx.segments || [];
  const pivots = ctx.pivots || [];
  const cands = ctx.cands || [];
  const lowers = ctx.lowers || [];
  const divs = ctx.divCands || [];
  const level = ctx.level || "";
  const mode = (caliber.pivot_strict && caliber.segment_strict) ? "original_definition"
    : (caliber.pivot_basis === "pen_proxy" ? "swing_proxy" : "segment_proxy");
  const lastPen = pens.length ? pens[pens.length - 1] : null;
  let completeness = 0;
  if (pens.length) completeness += 25;
  if (segments.length >= 3) completeness += 20;
  if (pivots.length) completeness += 20;
  if (ctx.fractals && ctx.fractals.length) completeness += 15;
  if (ctx.pro && ctx.pro.length) completeness += 10;
  if (lastPen && lastPen.confirmed !== false) completeness += 10;
  const grade = completeness >= 90 ? "完整" : (completeness >= 70 ? "基本完整" : (completeness >= 50 ? "部分" : "不足"));
  const losses = [];
  if (caliber.segment_basis) losses.push("线段=" + caliber.segment_basis);
  if (caliber.pivot_basis) losses.push("中枢单位=" + caliber.pivot_basis);
  if (!caliber.pivot_strict) losses.push("中枢未递归到次级别走势类型");
  if (!lowers.length) losses.push("无次级别数据，触发条件只能待确认");
  if (lastPen && lastPen.confirmed === false) losses.push("末笔未确认");
  const approximationLoss = losses.join("；") || "无显式近似";
  const hasLower = lowers.length > 0;
  const lowerLabel = hasLower ? lowers[0].label : null;
  const livePriced = cands.filter(function (c) {
    return c.price !== null && c.price !== undefined && c.is_current !== false &&
      !c.stale_from_current && !c.stale_kind && !/观察/.test(String(c.type || ""));
  });
  const gates = {
    level_gate: hasLower ? "pass" : "partial",
    structure_gate: (pens.length && segments.length && pivots.length) ? "pass" : "fail",
    type_gate: (struct.trend && struct.position) ? "pass" : "fail",
    comparison_gate: divs.length ? "pass" : "na",
    buy_sell_gate: livePriced.length ? "pass" : (cands.length ? "partial" : "na"),
    trigger_gate: cands.some(function (c) { return c.lower_evidence && c.lower_evidence.passed; })
      ? "pass" : (hasLower ? "fail" : "partial"),
    risk_gate: cands.length ? (cands.every(function (c) { return c.fail_px !== null && c.fail_px !== undefined; }) ? "pass" : "partial") : "na",
    downgrade_gate: "pass"
  };
  const state = struct.trend_state === "breakout" ? "center_breakout"
    : (struct.mid_yin ? "transition_zhongyin"
      : (struct.trend_state || "center_oscillation"));
  const contract = {
    version: "1.0",
    definition_mode: mode,
    strict_label: (mode === "original_definition" && gates.level_gate === "pass" && gates.trigger_gate === "pass")
      ? "strict_chanlun" : "structure_proxy",
    structure_completeness: completeness,
    structure_completeness_label: grade,
    structure_completeness_note: "包含/分型/笔/线段/中枢/末笔确认六项加权；缺项按 0 计，不补分",
    approximation_loss: approximationLoss,
    trade_level: level || null,
    confirm_level: lowerLabel,
    trigger_level: lowerLabel,
    current_state: state,
    gates: gates,
    gate_note: "pass=引擎已有直接证据；partial=字段在但证据不足；na=本次没有该类信号；fail=缺必需字段",
    rule_source: "chanlun-trading-system / strict-original-system.md"
  };
  cands.forEach(function (c) {
    const type = String(c.type || "");
    c.definition_mode = contract.definition_mode;
    c.structure_completeness = contract.structure_completeness;
    c.approximation_loss = contract.approximation_loss;
    c.trade_level = contract.trade_level;
    c.confirm_level = contract.confirm_level;
    c.trigger_level = contract.trigger_level;
    c.current_state = contract.current_state;
    c.center_id = (c.anchor_pivot_idx === null || c.anchor_pivot_idx === undefined) ? null : c.anchor_pivot_idx;
    c.zg = (c.anchor_zg === null || c.anchor_zg === undefined) ? null : c.anchor_zg;
    c.zd = (c.anchor_zd === null || c.anchor_zd === undefined) ? null : c.anchor_zd;
    c.gg = (c.anchor_gg === null || c.anchor_gg === undefined) ? null : c.anchor_gg;
    c.dd = (c.anchor_dd === null || c.anchor_dd === undefined) ? null : c.anchor_dd;
    c.invalidation = (c.fail_px === null || c.fail_px === undefined) ? null : c.fail_px;
    c.invalidation_note = c.fail_note || c.fail_src || null;
    c.action = (c.is_current === false || c.stale_from_current || c.stale_kind === "invalidated" || c.bsp_state === "invalidated"
      || c.bsp_state_original === "invalidated" || c.bsp_state_original === "invalidated_lower")
      ? "reject"
      : (c.actionability === "tradeable" ? (/卖/.test(type) ? "sell_exit" : "buy_probe") : "observe");
    c.action_label = ({ wait: "等待", observe: "观察", buy_probe: "试探买", buy_confirmed: "确认买",
      hold: "持有", reduce: "减仓", sell_exit: "卖出", rebuy: "回补", reject: "已失效/非当下" })[c.action] || c.action;
    c.next_observation = (c.is_current === false ? "已非当下，仅供复盘；" : "") + (function () {
      const fp = (c.fail_px === null || c.fail_px === undefined) ? null : Math.round(c.fail_px * 100) / 100;
      const zt = (c.anchor_zg === null || c.anchor_zg === undefined) ? null : Math.round(c.anchor_zg * 100) / 100;
      const zd = (c.anchor_zd === null || c.anchor_zd === undefined) ? null : Math.round(c.anchor_zd * 100) / 100;
      if (/三买/.test(type)) return "下一观察：回抽低点是否不破 ZG " + (zt === null ? "—" : zt) + " 且次级别转向上；收回 ZG 即三买作废" + (fp === null ? "" : "（失效位 " + fp + "）");
      if (/三卖/.test(type)) return "下一观察：反抽高点是否不破 ZD " + (zd === null ? "—" : zd) + " 且次级别转向下；收回 ZD 即三卖作废" + (fp === null ? "" : "（失效位 " + fp + "）");
      if (/二买/.test(type)) return "下一观察：回调是否不破一买低点且次级别出底分型；跌破失效位即二买结构被破坏" + (fp === null ? "" : "（失效位 " + fp + "）");
      if (/二卖/.test(type)) return "下一观察：反弹是否不破一卖高点且次级别出顶分型；升破失效位即二卖结构被破坏" + (fp === null ? "" : "（失效位 " + fp + "）");
      if (/一买/.test(type)) return "下一观察：次级别是否出底背驰+底分型；跌破失效位即一买作废" + (fp === null ? "" : "（失效位 " + fp + "）");
      if (/一卖/.test(type)) return "下一观察：次级别是否出顶背驰+顶分型；升破失效位即一卖作废" + (fp === null ? "" : "（失效位 " + fp + "）");
      return "下一观察：次级别是否给出同向背驰/分型" + (fp === null ? "" : "；失效位 " + fp);
    })();
  });
  return contract;
}

/* v1.60.386：中枢粒度体检。
   4 条原文例子里有 3 条对不上，根因不是买卖点公式，而是中枢粒度：段中枢把整段横盘吞成一座大中枢，
   离开/回试就被判在更早的中枢上，买卖点定位整体前移。
   这里对每座段中枢给出可核对的三个数：跨多少笔、含几座内部笔中枢、中枢区间宽度占价格的比例。
   「跨度≥12 笔」或「内部含≥2 座笔中枢」标记为跨度过大（grand），页面与候选据此提示「定位可能前移」。 */
/* v1.60.387：双口径定位对照。
   主口径 = 段中枢的沿（ZD/ZG）；子口径 = 同一座段中枢「箱内最后一小座笔中枢」的沿。
   段中枢是聚合箱（v1.60.386 实测 79% 内嵌≥3 座笔中枢），用大箱的沿判三买三卖，
   等于拿整段横盘的上沿去卡最后一次小盘整的突破，触发点会挪位。
   这里不改判据，只把两种沿并排算出来：沿价差趋势(%)、子箱日期、以及「按子沿判定触发点会往哪边挪」。 */
function dualLocateOf(klines, pivotsSeg, pens, cands, cfg) {
  const out = { checked_n: 0, with_sub_n: 0, moved_n: 0, same_n: 0, items: [] };
  const ps = pens || [], ks = klines || [];
  const cList = (cands || []).filter(function (c) { return c && typeof c === "object"; });
  for (let i = 0; i < cList.length; i++) {
    const c = cList[i];
    if (c.anchor_pivot_kind !== "seg" || !(c.pivot_idx >= 0)) continue;
    const z = (pivotsSeg || [])[c.pivot_idx];
    if (!z) continue;
    out.checked_n += 1;
    const a = Math.max(0, z.pen_start | 0), b = Math.min(ps.length - 1, z.pen_end | 0);
    let inner = [];
    if (b - a + 1 >= 3) { try { inner = buildPivots(ps.slice(a, b + 1)); } catch (e) { inner = []; } }
    if (!inner.length) { continue; }
    const sub = inner[inner.length - 1];
    const isSell = c.dir === "空" || /卖/.test(c.type || "");
    const mainEdge = isSell ? z.ZD : z.ZG;
    const subEdge = isSell ? sub.ZD : sub.ZG;
    if (!(mainEdge > 0) || !(subEdge > 0)) continue;
    /* edge_diff：子沿相对主沿的价差(%)。买入方向子沿更高=更严=触发更晚；卖出方向子沿更高=更宽=触发更早。
       注意 pen 对象字段是 start_date/end_date，不是 date。 */
    const edgeDiff = (subEdge - mainEdge) / mainEdge * 100;
    const subStart = (ps[Math.max(0, (sub.pen_start | 0))] || {}).start_date || null;
    const subEnd = (ps[Math.min(ps.length - 1, (sub.pen_end | 0))] || {}).end_date || null;
    let move = "same";
    if (Math.abs(edgeDiff) > 3) {
      if (!isSell) move = edgeDiff > 0 ? "later" : "earlier";
      else move = edgeDiff > 0 ? "earlier" : "later";
    }
    out.with_sub_n += 1;
    if (move === "same") out.same_n += 1; else out.moved_n += 1;
    out.items.push({ type: c.type, dir: c.dir, date: c.date, price: c.price,
      pivot_idx: c.pivot_idx, main_edge: round4(mainEdge), sub_edge: round4(subEdge),
      edge_diff_pct: round4(edgeDiff), sub_start: subStart, sub_end: subEnd,
      sub_zg: round4(sub.ZG), sub_zd: round4(sub.ZD), inner_n: inner.length,
      move: move,
      judge: move === "same" ? "双口径沿差≤3%，定位一致"
        : ("按子沿(" + round4(subEdge) + ")判定，触发会更" + (move === "later" ? "晚" : "早") +
           " " + Math.abs(round4(edgeDiff)) + "%（主沿 " + round4(mainEdge) + "）") });
    /* 回写到候选，候选卡直接显示，避免用户再对照两张表 */
    c.sub_edge_check = { main_edge: round4(mainEdge), sub_edge: round4(subEdge),
      edge_diff_pct: round4(edgeDiff), move: move, sub_start: subStart, sub_end: subEnd,
      judge: move === "same" ? "沿差≤3%，定位一致"
        : ("子沿 " + round4(subEdge) + "，比主沿" + (edgeDiff > 0 ? "高" : "低") +
           " " + Math.abs(round4(edgeDiff)) + "%，按子沿触发会更" + (move === "later" ? "晚" : "早")) };
  }
  out.rule = "主口径=段中枢沿，子口径=箱内最后一小座笔中枢沿；|沿差|≤3% 视为一致，否则提示触发点挪位方向";
  out.same_n = out.same_n; return out;
}

/* v1.60.388：原文单位复核——三买/三卖用「笔中枢」作中枢单位（笔≈次级别走势类型的近似），
   判据照第 18 课 L1548：向上离开中枢后回抽不跌破 ZG = 三买；向下离开后回抽不升破 ZD = 三卖。
   两处口径修正（都是原文写法、也是参考文档例子写的那一天）：
   ① 离开段不要求「在枢后另起一笔」，枢内最后一笔冲出沿就算离开（招行 2025-05-15 那笔就是）；
   ② 事件日期锚在**回抽笔的极值日**（例子 2025-05-30 @39.39 就是极值那天），不是笔确认完成日。
   只用本级别笔作次级别近似，不做次级别联立；与主口径候选并列，不替换。 */
function penBspScanOf(pens) {
  /* v1.60.391 失败样本回溯：旧版「首次离开即判、判完 break」只记成功，fail_n 恒 0，误报率无从估计。
     现在按原文第 18 课做三件事：
     ① 同一座中枢允许多次「离开—回抽」尝试（原文允许走后重新给出），逐次记 attempt，失败不再直接放弃；
     ② 每次尝试都落一条事件，成立/不成立都进 items，失败样本不再被吞；
     ③ 成立之后继续回溯：成立后 20 笔内若有一笔低点跌回 ZG 之内（三买）/高点升回 ZD 之内（三卖），记 later_fail，
        这就是「当时判成立、后来被打回」的真实误报量。 */
  const out = { pivots_n: 0, buy3_n: 0, sell3_n: 0, fail_n: 0, retry_n: 0, later_fail_n: 0,
    attempts_n: 0, hit_rate: null, items: [] };
  if (!pens || pens.length < 5) { out.rule = "笔不足，无法扫描"; return out; }
  let pv = [];
  try { pv = buildPivots(pens); } catch (e) { pv = []; }
  out.pivots_n = pv.length;
  const MAX_ATTEMPT = 3, LOOK = 20;
  for (let i = 0; i < pv.length; i++) {
    const z = pv[i];
    let k = z.pen_end, attempt = 0;
    while (k < pens.length && attempt < MAX_ATTEMPT) {
      const p = pens[k];
      const hi = Math.max(p.start_price, p.end_price, p.high != null ? p.high : p.start_price);
      const lo = Math.min(p.start_price, p.end_price, p.low != null ? p.low : p.start_price);
      if (hi > z.ZG && (k + 1) < pens.length && pens[k + 1].dir === "down") {
        const r = pens[k + 1];
        const rl = Math.min(r.start_price, r.end_price, r.low != null ? r.low : r.start_price);
        const lowAtEnd = rl === r.end_price;
        const hit = rl > z.ZG;
        attempt += 1;
        out.attempts_n += 1;
        if (hit) out.buy3_n += 1; else { out.fail_n += 1; if (attempt > 1) out.retry_n += 1; }
        const it = { kind: hit ? "三买" : "三买失败", ok: hit, side: "buy", attempt: attempt,
          pivot: z.start_date + "~" + z.end_date,
          ZG: round4(z.ZG), ZD: round4(z.ZD), leave_date: p.end_date, leave_high: round4(hi),
          date: lowAtEnd ? r.end_date : r.start_date, price: round4(rl),
          gap_pct: round4((rl - z.ZG) / z.ZG * 100),
          note: hit ? "回抽低点 " + round4(rl) + " 未跌破 ZG " + round4(z.ZG) + "（高 " + round4((rl - z.ZG) / z.ZG * 100) + "%），三买成立"
                     : "回抽低点 " + round4(rl) + " 已跌破 ZG " + round4(z.ZG) + "，三买不成立（第 " + attempt + " 次尝试）" };
        if (hit) {
          let back = null;
          const stop = Math.min(pens.length - 1, (k + 1) + LOOK);
          for (let t = (k + 1) + 1; t <= stop; t++) {
            const q = pens[t];
            const ql = Math.min(q.start_price, q.end_price, q.low != null ? q.low : q.start_price);
            if (ql < z.ZG) { back = { date: q.start_price != q.end_price && ql === q.end_price ? q.end_date : q.start_date, low: round4(ql) }; break; }
          }
          it.later_fail = !!back;
          if (back) { out.later_fail_n += 1; it.later_date = back.date; it.later_low = back.low;
            it.note += "；成立后 " + LOOK + " 笔内于 " + back.date + " 跌回 ZG 之下（" + back.low + "），按失效记"; }
        }
        out.items.push(it);
        if (hit) break;
        k = (k + 1) + 1;   /* 失败后再给一次：从回抽笔之后继续找下一次冲出 */
        continue;
      }
      if (lo < z.ZD && (k + 1) < pens.length && pens[k + 1].dir === "up") {
        const r = pens[k + 1];
        const rh = Math.max(r.start_price, r.end_price, r.high != null ? r.high : r.end_price);
        const highAtEnd = rh === r.end_price;
        const hit = rh < z.ZD;
        attempt += 1;
        out.attempts_n += 1;
        if (hit) out.sell3_n += 1; else { out.fail_n += 1; if (attempt > 1) out.retry_n += 1; }
        const it = { kind: hit ? "三卖" : "三卖失败", ok: hit, side: "sell", attempt: attempt,
          pivot: z.start_date + "~" + z.end_date,
          ZG: round4(z.ZG), ZD: round4(z.ZD), leave_date: p.end_date, leave_low: round4(lo),
          date: highAtEnd ? r.end_date : r.start_date, price: round4(rh),
          gap_pct: round4((rh - z.ZD) / z.ZD * 100),
          note: hit ? "反抽高点 " + round4(rh) + " 未升破 ZD " + round4(z.ZD) + "，三卖成立"
                     : "反抽高点 " + round4(rh) + " 已升破 ZD " + round4(z.ZD) + "，三卖不成立（第 " + attempt + " 次尝试）" };
        if (hit) {
          let back = null;
          const stop = Math.min(pens.length - 1, (k + 1) + LOOK);
          for (let t = (k + 1) + 1; t <= stop; t++) {
            const q = pens[t];
            const qh = Math.max(q.start_price, q.end_price, q.high != null ? q.high : q.end_price);
            if (qh > z.ZD) { back = { date: q.start_price != q.end_price && qh === q.end_price ? q.end_date : q.start_date, high: round4(qh) }; break; }
          }
          it.later_fail = !!back;
          if (back) { out.later_fail_n += 1; it.later_date = back.date; it.later_high = back.high;
            it.note += "；成立后 " + LOOK + " 笔内于 " + back.date + " 升回 ZD 之上（" + back.high + "），按失效记"; }
        }
        out.items.push(it);
        if (hit) break;
        k = (k + 1) + 1;
        continue;
      }
      k += 1;
    }
  }
  out.hit_rate = out.attempts_n > 0 ? round4((out.buy3_n + out.sell3_n) / out.attempts_n * 100) : null;
  out.later_fail_rate = (out.buy3_n + out.sell3_n) > 0 ? round4(out.later_fail_n / (out.buy3_n + out.sell3_n) * 100) : null;
  out.items.sort(function (a, b) { return a.date < b.date ? 1 : a.date > b.date ? -1 : 0; });
  out.recent = out.items.slice(0, 6);
  out.rule = "单位=笔中枢（次级别走势类型近似）；离开=枢内或枢后有一笔冲出沿；回抽不破沿成立；"
    + "失败后再给一次（每枢最多 " + MAX_ATTEMPT + " 次）；成立后 " + LOOK + " 笔内跌回中枢记 later_fail（真实误报量）";
  return out;
}

/* v1.60.644 可执行回测（回测口径修正，真实数据驱动）
   背景：任何「胜率/期望」如果用笔的极值日收盘当入场价，等于在局部最高/最低点成交，
   不可执行，收益必然虚高。30 只真实标的 283 条信号的实测（tools/_v644_bt2.js）：
     顶背驰 lag0 持有 5 日净超额 +5.20% → 延后 3 根 +1.27% → 延后 10 根 +1.91%
     底背驰 lag0 +3.86% → 延后 3 根 +1.68% → 延后 10 根 -0.67%
     三买  lag0 +4.13% → 延后 5 根 -1.87%
   所以本函数只认 T+3 入场（顶/底分型确认所需的最少 K 线），扣 A 股双边 0.10%，
   并把 lag0（极值点口径）并列输出供对照——lag0 只能看，不能当收益展示。
   输出挂在 analyze().exec_bt，页面与断言可直接复算。 */
function execBacktestOf(klines, pens, divPenCands, rawPts) {
  const empty = { available: false, reason: "no_data", lag: 0, cmp_lag: 3, cost_pct: 0.1, holds: [5, 10, 20],
    rule: "T+0 入场（信号确认那根 K 的收盘，即收盘集合竞价可成交价）+ 扣双边 0.10%；T+3「等三天再进」仅作对照",
    groups: [], dirs: [], quality: null, note: "" };
  if (!klines || klines.length < 80) return Object.assign({}, empty, { reason: "bars<80" });
  if (!Array.isArray(divPenCands)) divPenCands = [];
  if (!Array.isArray(rawPts)) rawPts = (rawPts && rawPts.points) || [];
  const closes = klines.map(function (b) { return +b.close; });
  const idxOf = {};
  for (let i = 0; i < klines.length; i++) {
    const dt = String(klines[i].date || "").slice(0, 10);
    if (dt && idxOf[dt] === undefined) idxOf[dt] = i;
  }
  /* v1.60.646：入场时点是精度的主因，不是信号本身。
     真实 40 只 157 条有效信号（v645 闸门放行集），同一批信号只改「哪根 K 进」：
       lag0 净 +3.83% 命中 89.2% ｜ lag1 +2.74% / 76.4% ｜ lag2 +2.23% / 73.9%
       lag3 +1.82% 命中 71.3% ｜ lag5 +1.14% / 61.6%
     所以主口径改成 lag0（信号确认那根 K 的收盘，A 股收盘集合竞价可成交），
     lag3 从「主口径」降为「等三天再进」的对照口径。 */
  const COST = 0.001, MAIN_LAG = 0, CMP_LAG = 3, LAG = CMP_LAG, HOLDS = [5, 10, 20];
  const ENTRY_LAGS = [0, 1, 2, 3, 5];
  const ret = function (i, n) {
    if (i < 0 || i + n >= closes.length) return null;
    if (!isFinite(closes[i]) || !isFinite(closes[i + n]) || closes[i] <= 0) return null;
    return closes[i + n] / closes[i] - 1;
  };
  const sigs = [];
  (divPenCands || []).forEach(function (c) {
    const p = (pens || [])[c.c_pen];
    if (!p) return;
    const i0 = idxOf[String(p.end_date || "").slice(0, 10)];
    if (i0 === undefined) return;
    /* divCand.dir 是「笔的方向」up/down，交易方向必须反过来：顶背驰→空、底背驰→多 */
    sigs.push({ kind: c.dir === "up" ? "顶背驰" : c.dir === "down" ? "底背驰" : "笔背驰",
      dir: c.dir === "up" ? "空" : "多", i0: i0,
      /* v1.60.645：质量三态——面积不可比的背驰在真实数据上是噪声（40 只 206 条：命中 46.9%） */
      cmp: /不可比/.test(String(c.scope || "")) ? "不可比" : (String(c.scope || "") ? "可比" : "结构类"),
      tier: c.strength_tier || null });
  });
  (rawPts || []).forEach(function (p) {
    if (p.is_current) return;                 /* 未完成的点不进回测，不拿进行中的信号凑样本 */
    const i0 = idxOf[String(p.date || "").slice(0, 10)];
    if (i0 === undefined) return;
    const ds = String(p.div_scope || "");
    /* 二买/三买这类纯结构点没有「背驰面积可比」这回事，单列「结构类」，
       不因为它没有 div_scope 就被打成不可用。 */
    sigs.push({ kind: String(p.type || "买卖点"), dir: p.dir === "空" ? "空" : "多", i0: i0,
      cmp: /不可比/.test(ds) ? "不可比" : (ds ? "可比" : "结构类"),
      tier: p.tier || null });
  });
  if (!sigs.length) return Object.assign({}, empty, { reason: "no_signal", note: "本票无已完成的历史信号，回测不出结论（n=0 不等于信号不准）" });

  const base = {};
  HOLDS.forEach(function (H) {
    let s = 0, c = 0;
    for (let i = 0; i + H < closes.length; i++) { const v = ret(i, H); if (v !== null) { s += v; c += 1; } }
    base["h" + H] = c ? s / c : null;
  });
  const aggOf = function (arr) {
    const o = {};
    HOLDS.forEach(function (H) {
      ENTRY_LAGS.forEach(function (L) {
        const vs = [];
        arr.forEach(function (s) {
          const v = ret(s.i0 + L, H);
          if (v === null) return;
          vs.push(s.dir === "空" ? -v : v);       /* 空方向：跌了才算对 */
        });
        if (!vs.length) return;
        const mean = vs.reduce(function (a, b) { return a + b; }, 0) / vs.length;
        const hit = vs.filter(function (v) { return v > 0; }).length / vs.length;
        const bm = base["h" + H];
        const bAdj = bm === null ? null : (arr[0].dir === "空" ? -bm : bm);
        o["lag" + L + "_h" + H] = {
          n: vs.length, hit_pct: round4(hit * 100), gross_pct: round4(mean * 100),
          net_pct: round4((mean - COST) * 100),
          base_pct: bAdj === null ? null : round4(bAdj * 100),
          exc_pct: bAdj === null ? null : round4((mean - COST - bAdj) * 100)
        };
      });
    });
    return o;
  };

  /* 分组：同 kind + 同方向；n<5 标记 sample_short，不参与 dirs 汇总的判决 */
  const byKey = {};
  sigs.forEach(function (s) { const k = s.kind + "|" + s.dir; (byKey[k] = byKey[k] || []).push(s); });
  const groups = [];
  Object.keys(byKey).forEach(function (k) {
    const arr = byKey[k];
    groups.push(Object.assign({ key: k, kind: arr[0].kind, dir: arr[0].dir, n: arr.length,
      sample_short: arr.length < 5 }, aggOf(arr)));
  });
  groups.sort(function (a, b) { return b.n - a.n; });

  const dirs = [];
  ["空", "多"].forEach(function (d) {
    const arr = sigs.filter(function (s) { return s.dir === d; });
    if (!arr.length) return;
    const a = aggOf(arr);
    const k3 = a["lag" + LAG + "_h5"], k0 = a["lag0_h5"];
    dirs.push({ dir: d, n: arr.length, main_lag: MAIN_LAG, main_h5: k0 || null,
      lag3_h5: k3 || null, lag0_h5: k0 || null,
      verdict: !k0 ? "样本不足" :
        (arr.length < 10 ? "样本不足 10 条，仅披露不下判决" :
          (k0.exc_pct > 0 ? "T+0 可执行口径净超额为正（" + k0.exc_pct + "%），信号可用" +
              (k3 ? "；若拖到 T+3 才进只剩 " + k3.exc_pct + "%" : "")
                          : "T+0 可执行口径净超额为负（" + k0.exc_pct + "%），只作观察，不按满仓执行")) });
  });
  const shorten = dirs.filter(function (x) { return x.n >= 10 && x.lag0_h5 && x.lag3_h5; })
    .map(function (x) { return x.dir + "方向 " + Number(x.lag0_h5.net_pct).toFixed(2) + "% → " + Number(x.lag3_h5.net_pct).toFixed(2) + "%"; });

  /* v1.60.645 质量分层：把「可比 / 不可比」与「强/中/弱」分开算，因为全体平均会把
     一半有效样本和一半噪声混在一起（真实 40 只 206 条：可比命中 69.8% vs 不可比 46.9%）。
     实测（tools/_v645_strata.js，40 只沪/深/创/科/指数/ETF，T+3 入场、扣 0.10%、持 5 日）：
       可比·强 n=28 净 +2.31% 超额 +2.38% 命中 75.0%
       可比·中 n=27 净 +2.43% 超额 +2.57% 命中 63.0%
       可比·弱 n=63 净 +1.38% 超额 +1.43% 命中 71.4%
       不可比  n=49 净 +0.40% 超额 +0.33% 命中 46.9%  ← 与抛硬币无异，不当有效信号用
     所以判决只在「可比」桶里下；不可比只披露、不判决。 */
  const QUAL_KEYS = ["可比·强", "可比·中", "可比·弱", "可比·未分档", "结构类", "不可比", "未定级"];
  const qOf = function (s) {
    if (s.cmp === "不可比") return "不可比";
    if (s.cmp === "结构类") return "结构类";
    if (s.cmp !== "可比") return "未定级";
    return s.tier === "强" ? "可比·强" : s.tier === "中" ? "可比·中" : s.tier === "弱" ? "可比·弱" : "可比·未分档";
  };
  const qual = [];
  QUAL_KEYS.forEach(function (k) {
    const arr = sigs.filter(function (s) { return qOf(s) === k; });
    if (!arr.length) return;
    qual.push(Object.assign({ key: k, n: arr.length, sample_short: arr.length < 5 }, aggOf(arr)));
  });
  const effArr = sigs.filter(function (s) { return qOf(s) !== "不可比" && qOf(s) !== "未定级"; });
  const effAgg = effArr.length ? aggOf(effArr) : null;
  const noiseArr = sigs.filter(function (s) { return qOf(s) === "不可比"; });
  const noiseAgg = noiseArr.length ? aggOf(noiseArr) : null;
  const e0 = effAgg && effAgg["lag0_h5"], e3 = effAgg && effAgg["lag3_h5"];
  const n3 = noiseAgg && noiseAgg["lag3_h5"];
  /* v1.60.646 入场曲线：同一批有效信号，只改「确认后第几根 K 进」，看收益怎么衰减 */
  const entryCurve = (function () {
    if (!effAgg) return [];
    const out = [];
    ENTRY_LAGS.forEach(function (L) {
      const k = effAgg["lag" + L + "_h5"];
      if (!k) return;
      out.push({ lag: L, n: k.n, net_pct: k.net_pct, exc_pct: k.exc_pct, hit_pct: k.hit_pct });
    });
    return out;
  })();
  const entryDecay = (function () {
    if (!entryCurve.length) return null;
    const a = entryCurve[0], b = entryCurve.filter(function (x) { return x.lag === 3; })[0];
    if (!a || !b) return null;
    return { net: Math.round((a.net_pct - b.net_pct) * 100) / 100,
      hit: Math.round((a.hit_pct - b.hit_pct) * 100) / 100,
      per_day: Math.round((a.net_pct - b.net_pct) / 3 * 100) / 100 };
  })();

  /* v1.60.647 卖出端：入场已定在 T+0（646），这一轮只问「进完之后怎么卖」。
     真实 40 只、公共子集 143 条（16 条规则全有结果才比，避免拿不同样本互相比）、扣双边 0.10%：
       持 1 日 1.49% / 命中 74.8% / 日均 1.49%      持 3 日 3.05% / 87.4% / 1.02%
       持 5 日 4.01% / 91.6% / 0.80%（现状，命中最高）  持 10 日 5.27% / 86.7% / 0.53%
       持 20 日 6.39% / 81.1% / 0.32%
       ATR 跟踪 3× 6.19% / 79.7% / 均持 18.9 天（单笔最高；逐票 29 胜 10 负、按票等权 5.85% vs 4.17%）
       结构止损 + 1R / 2R / 3R 只有 1.58% / 2.55% / 3.28%，日均 0.51 / 0.44 / 0.43，最差 −9.02%
       → 固定止损与 R 倍目标位是负贡献，不能当「提高精度」用；要么 5 日兑现（命中最高、周转快），
         要么 ATR 跟踪拿住（单笔最高、占用半个月）。tools/_v647_exit.js */
  const EXIT_HOLDS = [1, 2, 3, 5, 10, 20], TRAIL_MULT = 3, TRAIL_TD = 20;
  const atr14 = (function () {
    const n = klines.length, A = new Array(n).fill(null);
    let sum = 0;
    for (let i = 1; i < n; i++) {
      const h = +klines[i].high, l = +klines[i].low, pc = +klines[i - 1].close;
      if (!isFinite(h) || !isFinite(l) || !isFinite(pc)) continue;
      const tr = Math.max(h - l, Math.abs(h - pc), Math.abs(l - pc));
      if (i <= 14) { sum += tr; if (i === 14) A[i] = sum / 14; }
      else if (A[i - 1] !== null) A[i] = (A[i - 1] * 13 + tr) / 14;
    }
    return A;
  })();
  const holdAggOf = function (arr, N) {
    const vs = [];
    arr.forEach(function (s) {
      const v = ret(s.i0 + MAIN_LAG, N);
      if (v === null) return;
      vs.push(s.dir === "空" ? -v : v);
    });
    if (!vs.length) return null;
    const mean = vs.reduce(function (a, b) { return a + b; }, 0) / vs.length;
    const net = (mean - COST) * 100;
    return { d: N, n: vs.length, net_pct: round4(net),
      hit_pct: round4(vs.filter(function (v) { return v > 0; }).length / vs.length * 100),
      day_pct: round4(net / N) };
  };
  const trailStat = function (arr) {
    const vs = [], ds = [];
    arr.forEach(function (s) {
      const i0 = s.i0 + MAIN_LAG, mul = s.dir === "空" ? -1 : 1;
      const e = closes[i0];
      if (!isFinite(e) || e <= 0) return;
      let mx = e, mn = e, px = null, kd = TRAIL_TD;
      for (let k = 1; k <= TRAIL_TD; k++) {
        const j = i0 + k;
        if (j >= closes.length) break;
        if (!isFinite(closes[j])) break;
        const a = atr14[j];
        if (mul > 0) {
          mx = Math.max(mx, closes[j]);
          if (a !== null && isFinite(a) && closes[j] <= mx - TRAIL_MULT * a) { px = closes[j]; kd = k; break; }
        } else {
          mn = Math.min(mn, closes[j]);
          if (a !== null && isFinite(a) && closes[j] >= mn + TRAIL_MULT * a) { px = closes[j]; kd = k; break; }
        }
      }
      if (px === null) { px = closes[Math.min(i0 + TRAIL_TD, closes.length - 1)]; kd = TRAIL_TD; }
      vs.push(mul * (px / e - 1)); ds.push(kd);
    });
    if (!vs.length) return null;
    const mean = vs.reduce(function (a, b) { return a + b; }, 0) / vs.length;
    return { n: vs.length, net_pct: round4((mean - COST) * 100),
      hit_pct: round4(vs.filter(function (v) { return v > 0; }).length / vs.length * 100),
      hold_days: round4(ds.reduce(function (a, b) { return a + b; }, 0) / ds.length) };
  };
  const exitHolds = effArr.length ? EXIT_HOLDS.map(function (N) { return holdAggOf(effArr, N); }).filter(Boolean) : [];
  const trailEff = effArr.length ? trailStat(effArr) : null;
  /* v1.60.648：分批止盈（半仓 5 日 + 半仓拿住）。真实 147 条公共子集：单笔 5.12%、日均 0.41%、
     命中 86.4%、最差 −7.91%——正好落在两档中间，是「既不想放掉大波段、又不想占半个月」的折中，
     但它不创造额外收益：5 日档 4.02% 与拿住 6.21% 的加权就是它，别当成第三档本事（tools/_v648_split.js）。 */
  const splitStat = function (arr) {
    const vs = [], ds = [];
    arr.forEach(function (s) {
      const i0 = s.i0 + MAIN_LAG, mul = s.dir === "空" ? -1 : 1;
      const e = closes[i0], j5 = i0 + 5;
      if (!isFinite(e) || e <= 0) return;
      if (j5 >= closes.length || !isFinite(closes[j5])) return;
      const g5 = mul * (closes[j5] / e - 1);
      let mx = e, mn = e, px = null, kd = TRAIL_TD;
      for (let k = 1; k <= TRAIL_TD; k++) {
        const j = i0 + k;
        if (j >= closes.length) break;
        if (!isFinite(closes[j])) break;
        const a = atr14[j];
        if (mul > 0) {
          mx = Math.max(mx, closes[j]);
          if (a !== null && isFinite(a) && closes[j] <= mx - TRAIL_MULT * a) { px = closes[j]; kd = k; break; }
        } else {
          mn = Math.min(mn, closes[j]);
          if (a !== null && isFinite(a) && closes[j] >= mn + TRAIL_MULT * a) { px = closes[j]; kd = k; break; }
        }
      }
      if (px === null) { px = closes[Math.min(i0 + TRAIL_TD, closes.length - 1)]; kd = TRAIL_TD; }
      const gt = mul * (px / e - 1);
      vs.push(0.5 * g5 + 0.5 * gt - COST);
      ds.push(0.5 * 5 + 0.5 * kd);
    });
    if (!vs.length) return null;
    const mean = vs.reduce(function (a, b) { return a + b; }, 0) / vs.length;
    const net = mean * 100;
    const held = ds.reduce(function (a, b) { return a + b; }, 0) / ds.length;
    return { n: vs.length, w: 0.5, label: "半仓 5 日 + 半仓拿住", net_pct: round4(net),
      hit_pct: round4(vs.filter(function (v) { return v > 0; }).length / vs.length * 100),
      hold_days: round4(held), day_pct: round4(net / Math.max(held, 0.1)) };
  };
  const splitEff = effArr.length ? splitStat(effArr) : null;

  return Object.assign({}, empty, {
    available: true, reason: null, bars: klines.length, signals_n: sigs.length,
    base: base, groups: groups, dirs: dirs,
    /* 有效集（可比）与噪声集（不可比）分开给，卡面按这个报数 */
    quality: {
      rule: "可比性闸门：面积不可比的背驰不计入有效信号；二买三买等结构点不受此限",
      buckets: qual,
      effective: effAgg,
      noise: noiseAgg,
      effective_n: effArr.length,
      effective_verdict: (function () {
        const tag = "有效信号（可比背驰+结构点）" + effArr.length + " 条：";
        const f2 = function (v) { return Number(v).toFixed(2); };
        const f1 = function (v) { return Number(v).toFixed(1); };
        if (!e0) return "有效信号样本不足";
        if (effArr.length < 10) return "有效信号仅 " + effArr.length + " 条（<10），只披露不判决";
        const tail = (e3 && e3.hit_pct !== e0.hit_pct) ? "（拖到 T+3 才进只剩 " + f2(e3.net_pct) + "% / 命中 " + f1(e3.hit_pct) + "%）" : "";
        if (e0.exc_pct <= 0) return tag + "T+0 净超额 " + f2(e0.exc_pct) + "%，转负，只观察";
        /* 超额为正但单条命中不到一半 = 靠少数大赚撑着，这种不能写「可用」当满仓依据 */
        if (e0.hit_pct < 50) return tag + "净超额 +" + f2(e0.exc_pct) + "%、但命中仅 " + f1(e0.hit_pct) + "%（靠少数大赚撑），只能半仓以内" + tail;
        return tag + "当天收盘进净超额 +" + f2(e0.exc_pct) + "%、命中 " + f1(e0.hit_pct) + "%，可用" + tail;
      })(),
      /* v1.60.646：入场时机（真实 40 只 157 条有效信号，只改入场那根 K） */
      entry: {
        main_lag: MAIN_LAG,
        rule: "主口径 T+0：信号确认那根 K 的收盘价进（A 股 14:57–15:00 收盘集合竞价可成交）；T+3 只作对照",
        curve: entryCurve,
        decay: entryDecay,
        verdict: (function () {
          if (!entryCurve.length) return "本票有效信号不足，入场曲线算不出";
          if (!entryDecay) return "本票缺 T+0 或 T+3 档，无法比较";
          /* 反例必须说出来：真实 24 票里就有 1 票（海康威视 14 条）拖三天进反而多 0.41pt。
             规律是全局的，单票不必服从，藏着反例比说错更坏。 */
          if (entryDecay.net < -0.3) return "反例：本票拖三天进反而多 " + Math.abs(entryDecay.net).toFixed(2) + " 个点（命中多 " + Math.abs(entryDecay.hit).toFixed(1) + " 个点）——这条信号不是「急着进场」型，按原节奏执行";
          /* v1.60.662 回归修红：原来 -0.3~0 一律说「差别不大」，但「拖三天略好」本身站在主口径的对立面，
             只在 0.05pt 以下才真叫「没差别」。net 为负就把方向说出来（含「反而」，不许只给一个负号）。 */
          if (entryDecay.net < -0.05) return "本票拖三天进反而略好 " + Math.abs(entryDecay.net).toFixed(2) + " 个点（差别不大）——但主口径仍是当天进，别为这 0.0x 个点改节奏";
          if (entryDecay.net <= 0.3) return "本票当天进与拖三天进差别不大（" + entryDecay.net.toFixed(2) + "pt），按纪律执行即可";
          return "拖 3 天进少赚 " + entryDecay.net.toFixed(2) + " 个点、" +
            (entryDecay.hit > 0.05 ? "命中少 " + entryDecay.hit.toFixed(1) + " 个点" : "命中持平") +
            "——别等回踩，确认就走";
        })(),
        basis: "40 只 157 条有效信号：lag0 净 3.83%/命中 89.2% → lag1 2.74%/76.4% → lag2 2.23%/73.9% → lag3 1.82%/71.3% → lag5 1.14%/61.6%；中位数 3.32%、按票等权 4.03%、逐票 33 胜 5 负、加 0.5% 滑点仍 3.33%——不是被少数极端样本抬起来（tools/_v646_entry.js、_v646_robust.js）"
      },
      /* v1.60.647：卖出端（真实 40 只 143 条公共子集，入场固定 T+0，只换怎么卖） */
      exit: {
        main_hold: 5,
        rule: "主口径持 5 日兑现（命中最高）；「拿住」档 = ATR(14) 跟踪止损 3×，最长 20 日",
        holds: exitHolds,
        trail: trailEff,
        /* v1.60.648：半仓 5 日 + 半仓拿住（折中档，不是第三档本事） */
        split: splitEff,
        verdict: (function () {
          const f2 = function (v) { return Number(v).toFixed(2); };
          const f1 = function (v) { return Number(v).toFixed(1); };
          const h5 = exitHolds.filter(function (x) { return x.d === 5; })[0];
          if (!effArr.length) return "本票无有效信号，卖出曲线算不出";
          if (!h5 || !trailEff) return "本票有效信号不足，拿多久算不出";
          if (effArr.length < 10) return "有效信号仅 " + effArr.length + " 条（<10），只披露不判决；执行为先按 5 日兑现";
          const gap = Math.round((trailEff.net_pct - h5.net_pct) * 100) / 100;
          if (gap > 1) return "本票适合拿住：ATR 跟踪 3× 均 " + f2(trailEff.net_pct) + "%、均持 " + f1(trailEff.hold_days) + " 天，比持 5 日的 " + f2(h5.net_pct) + "% 多 " + f2(gap) + " 个点（40 只 29 胜 10 负是全局规律，单票仍可能例外）";
          if (gap >= -1) return "两档接近（拿住 " + f2(trailEff.net_pct) + "% vs 5 日 " + f2(h5.net_pct) + "%），按 5 日兑现，省下 " + f1(Math.max(0, trailEff.hold_days - 5)) + " 天占用";
          return "本票拿住反而回吐：ATR 跟踪 " + f2(trailEff.net_pct) + "% 低于直接持 5 日的 " + f2(h5.net_pct) + "%，到 5 日就走";
        })(),
        basis: "40 只 143 条公共子集：持 1/3/5/10/20 日 1.49/3.05/4.01/5.27/6.39%（日均 1.49/1.02/0.80/0.53/0.32）——单笔随时长涨、日均随时长掉；"
          + "结构止损 +1R/2R/3R 只有 1.58/2.55/3.28%（日均 0.51/0.44/0.43、最差 −9.02%），ATR2 止损 5.87/5.99%，全部不如「什么都不做持 5 日」——固定止损与 R 倍目标位在这套信号上是负贡献；"
          + "ATR 跟踪 3× 6.19%（逐票 29 胜 10 负、按票等权 5.85% vs 4.17%、前后半 6.33/6.04 稳定、0.5% 滑点仍 5.69%、前 5 笔只占 20.9%）（tools/_v647_exit.js）；"
          + "半仓 5 日 + 半仓拿住 5.12%/命中 86.4%/最差 −7.91%（147 条）——就是两档的加权，折中而不增强；"
          + "资金层（日级组合曲线，信号 39 条/年）：持 5 日 K=1 年化 33.8%/回撤 7.2%/Calmar 4.69，拿住 K=1 年化 23.3% 但回撤 19.4%、占用 52% 时间（Calmar 1.20）——放组合里持 5 日的风险调整后更优（tools/_v648_split.js）"
      },
      noise_n: noiseArr.length,
      noise_note: !n3 ? "本票无「不可比」信号" :
        ("不可比 " + noiseArr.length + " 条：净 " + Number(n3.net_pct).toFixed(2) + "%、命中 " + Number(n3.hit_pct).toFixed(1) + "%——"
          + (n3.hit_pct < 55 ? "接近抛硬币，当噪声看，不作下单依据" : "本票上不算噪声，但仍不进有效集")),
      basis: "40 只 206 条：可比命中 69.8% / 不可比 46.9%；按 2026-03-04 前后各半复核，后半 75.0% vs 15.0% 差得明显、前半 67.5% vs 69.0% 看不出差别——闸门是有条件有效，不是万能（tools/_v645_strata.js）"
    },
    note: "历史回测：同标的自身历史信号，T+0（确认那根收盘）入场、扣双边 0.10%、与「任意日期入场」基准比。"
      + "只说明这套信号在这只票上过去值多少，不是收益预测。" +
      (shorten.length ? "当天进→拖三天进缩水：" + shorten.join("；") : "")
  });
}

/* v1.60.392：没有次级别数据时的「严格中枢」降级口径。
   原文第 17/20 课要求本级别中枢由「连续三个次级别走势类型重叠」构成；30 分钟级别的次级别
   是 5 分钟走势类型。5 分钟数据拿不到时，旧版直接判「不可用」，页面只剩一个按钮。
   这里给一套明确标注的降级：用**本级别的笔**当次级别走势类型的近似（笔是同一级别内最小的
   走势类型），算出中枢与段中枢逐座对照。可用、但必须写明「这不是真次级别」，不得冒充严格口径。 */
function buildSelfPivotFallbackAudit(pens, approxPivots) {
  const empty = { available: false, degraded: true, unit_basis: "pen_self", reason: null,
    pivots_n: 0, approx_n: (approxPivots || []).length, matched_n: 0, strict_only_n: 0,
    approx_only_n: 0, match_rate: null, pivots: [], note: "" };
  if (!pens || pens.length < 5) {
    return Object.assign({}, empty, { reason: "not_enough_pens", note: "本级别笔不足 5 笔，连降级口径也构不出中枢" });
  }
  let pv = [];
  try { pv = buildPivots(pens); } catch (e) { pv = []; }
  if (!pv.length) {
    return Object.assign({}, empty, { reason: "no_pen_pivot", note: "本级别笔构不出中枢" });
  }
  const a = approxPivots || [];
  const midOf = z => (z.ZG + z.ZD) / 2;
  const overlap = (x, y) => (x.start_date <= y.end_date && y.start_date <= x.end_date);
  /* v1.60.393：判据换成原文定义的「重叠区间」，不再拿中点差 3% 这种经验阈值当主口径。
     chan-core-concepts.md:162 写明中枢关键位 ZD/ZG 以重叠区间为准，所以这里量的是
     笔中枢区间与段中枢区间的交集 / 并集（0~100%），中点差只作辅助。 */
  const list = pv.map(function (z) {
    let m = null;
    for (let i = 0; i < a.length; i++) {
      const t = a[i];
      if (!overlap(z, t)) continue;
      const d = Math.abs(midOf(z) - midOf(t)) / Math.max(1e-9, midOf(t)) * 100;
      if (!m || d < m.diff_pct) m = { idx: i, t: t, pivot: t.start_date + "~" + t.end_date, diff_pct: d };
    }
    const row = { start_date: z.start_date, end_date: z.end_date, ZG: round4(z.ZG), ZD: round4(z.ZD),
      count: z.count, matched_seg: m ? m.pivot : null, diff_pct: m ? round4(m.diff_pct) : null,
      ov_ratio: null, rel: null, width_ratio: null, seg_count: m ? (m.t.count || null) : null,
      same_edge: false, same_box: false };
    if (m) {
      const t = m.t;
      const inter = Math.max(0, Math.min(z.ZG, t.ZG) - Math.max(z.ZD, t.ZD));
      const uni = Math.max(z.ZG, t.ZG) - Math.min(z.ZD, t.ZD);
      row.ov_ratio = uni > 0 ? round4(inter / uni * 100) : 0;
      row.width_ratio = (t.ZG - t.ZD) > 0 ? Math.round((z.ZG - z.ZD) / (t.ZG - t.ZD) * 1000) / 10 : null;
      row.rel = (z.ZD >= t.ZD - 1e-9 && z.ZG <= t.ZG + 1e-9) ? "inner"
        : (z.ZD > t.ZG + 1e-9 ? "above" : (z.ZG < t.ZD - 1e-9 ? "below" : "partial"));
      row.same_edge = m.diff_pct <= 3;
      row.same_box = row.ov_ratio >= 50;
    }
    return row;
  });
  const matched = list.filter(z => z.matched_seg);
  const med = arr => { if (!arr.length) return null; const s = arr.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const cnt = k => matched.filter(z => z.rel === k).length;
  const same = list.filter(z => z.same_edge).length;
  const sameBox = list.filter(z => z.same_box).length;
  const segCnt = matched.filter(z => z.seg_count).map(z => z.seg_count);
  /* 长延伸的段中枢（≥9 段已升级）最容易出现箱体滞后：全段重叠区间被早期高价/低价拉走 */
  const extMatched = matched.filter(z => z.seg_count && z.seg_count >= 9);
  const extLag = extMatched.filter(z => !z.same_box).length;
  return { available: true, degraded: true, unit_basis: "pen_self", reason: null,
    pivots_n: pv.length, approx_n: a.length, matched_n: matched.length,
    strict_only_n: pv.length - matched.length, approx_only_n: Math.max(0, a.length - sameBox),
    match_rate: pv.length ? Math.round(matched.length / pv.length * 1000) / 10 : null,
    /* 原文口径的重叠度量 */
    ov_median: med(matched.map(z => z.ov_ratio)),
    width_ratio_median: med(matched.map(z => z.width_ratio).filter(v => v != null)),
    same_box_n: sameBox, same_box_rate: matched.length ? round4(sameBox / matched.length * 100) : null,
    rel_inner_n: cnt("inner"), rel_partial_n: cnt("partial"),
    rel_above_n: cnt("above"), rel_below_n: cnt("below"),
    ext_matched_n: extMatched.length, ext_lag_n: extLag,
    seg_count_median: med(segCnt),
    pivots: list,
    note: "降级口径：单位=本级别笔（同一级别内最小走势类型的近似），不是原文要的次级别走势类型；"
      + "判据为原文的重叠区间（笔箱∩段箱 / 笔箱∪段箱），要真严格必须补次级别（30 分钟补 5 分钟、日线补 30 分钟）" };
}

/* v1.60.394：段中枢关键位的时效。v393 只数出「零重叠座数」，没量化「偏多少」。
   这里逐座算 ZG/ZD 距最新现价的百分比、以及中枢形成结束时与现在的价位位置是否翻转，
   用来回答「段中枢的 ZG/ZD 还能不能当买卖点基准」。
   原文依据：第 17/20 课的中枢关键位指的是该中枢有效期间的区间；离开该期间后价格回到
   别处就不该再拿旧 ZG/ZD 当当下压力/支撑（防狼术也是「先看当下位置」）。 */
function segKeyLagAuditOf(klines, pivotsSeg) {
  const empty = { available: false, reason: null, pivots_n: 0, last_close: null, last_date: null,
    latest: null, median_abs_gap: null, median_abs_gap_prev: null,
    pos_keep_n: 0, pos_flip_n: 0, beyond5_n: 0, rows: [], note: "" };
  if (!klines || !klines.length || !pivotsSeg || !pivotsSeg.length) {
    return Object.assign({}, empty, { reason: "no_data", note: "没有 K 线或没有段中枢" });
  }
  const lastClose = klines[klines.length - 1].close;
  const lastDate = klines[klines.length - 1].date;
  const posOf = function (c, s) {
    if (c > s.ZG) return "above";
    if (c < s.ZD) return "below";
    return "inside";
  };
  const rows = [];
  for (let i = 0; i < pivotsSeg.length; i++) {
    const s = pivotsSeg[i];
    if (!isFinite(s.ZG) || !isFinite(s.ZD) || s.ZG <= s.ZD) continue;
    let idx = -1;
    for (let k = 0; k < klines.length; k++) { if (cmpDateTime(dtKey(klines[k].date), dtKey(s.end_date)) >= 0) { idx = k; break; } }
    if (idx < 0) idx = klines.length - 1;
    const endClose = klines[idx].close;
    const zg = Math.round((s.ZG - lastClose) / lastClose * 1000) / 10;
    const zd = Math.round((s.ZD - lastClose) / lastClose * 1000) / 10;
    const posEnd = posOf(endClose, s), posNow = posOf(lastClose, s);
    const gap = Math.min(Math.abs(zg), Math.abs(zd));
    rows.push({ start_date: s.start_date, end_date: s.end_date, count: s.count || null, ZG: round4(s.ZG), ZD: round4(s.ZD),
      zg_gap_pct: zg, zd_gap_pct: zd, pos_end: posEnd, pos_now: posNow,
      bars_since: klines.length - 1 - idx, end_close: round4(endClose),
      flipped: posEnd !== posNow,
      beyond5: posNow !== "inside" && gap > 5 });
  }
  if (!rows.length) return Object.assign({}, empty, { reason: "no_valid_pivot", note: "段中枢区间无效（ZG<=ZD）" });
  const med = arr => { if (!arr.length) return null; const s = arr.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const latest = rows[rows.length - 1];
  const prev = rows.slice(0, rows.length - 1);
  return { available: true, reason: null, pivots_n: rows.length, last_close: round4(lastClose), last_date: lastDate,
    latest: Object.assign({}, latest, { gap_median: Math.round(Math.min(Math.abs(latest.zg_gap_pct), Math.abs(latest.zd_gap_pct)) * 10) / 10 }),
    median_abs_gap: med(rows.map(r => Math.min(Math.abs(r.zg_gap_pct), Math.abs(r.zd_gap_pct)))),
    median_abs_gap_prev: med(prev.map(r => Math.min(Math.abs(r.zg_gap_pct), Math.abs(r.zd_gap_pct)))),
    pos_keep_n: rows.filter(r => !r.flipped).length,
    pos_flip_n: rows.filter(r => r.flipped).length,
    beyond5_n: rows.filter(r => r.beyond5).length,
    rows: rows.slice(-12),
    note: "段中枢 ZG/ZD 只在自身有效期间有意义；离开区间后旧关键位不再等于当下压力/支撑" };
}

/* v1.60.395/v1.60.396：当下可用的关键位。
   v394 证明旧段中枢的 ZG/ZD 大多已离现价几十个百分点，只剩最后一座可能有效。
   但交易上真正要的是「现在这个价格带，箱在哪」——这只能从笔中枢取。
   v1.60.396 修掉 v395 的两处缺陷：
   ① **主用箱必须是最新中枢**。原文讨论「当下」一律指「最后一个中枢」（第 1/20/29 课），
      v395 用「箱内优先」，会把多年前的旧箱抬成主用；实测 67 份真实数据里 15 份（22.4%）因此换箱，
      最远换到 1245 根之前（茅台日线 2021-10 的箱被 2026 现价落进区间而胜出）。
   ② 补箱体新鲜度与实心度（bars_span/bars_after/filled_pct）：
      「箱在哪」与「箱还作不作数」是两件事，旧箱不能只看它是否还罩着现价。 */
function activeKeyLevelOf(klines, penPivots, segPivots, pens) {
  const empty = { available: false, reason: null, last_close: null, last_date: null,
    picks: [], primary: null, coverage: null, seg: null, conflict: null, note: "" };
  if (!klines || !klines.length) return Object.assign({}, empty, { reason: "no_klines" });
  if (!penPivots || !penPivots.length) return Object.assign({}, empty, { reason: "no_pen_pivot", note: "没有笔中枢可取当下关键位" });
  const lastClose = klines[klines.length - 1].close;
  const lastDate = String(klines[klines.length - 1].date).slice(0, 10);
  const posOf = function (c, z) { return c > z.ZG ? "above" : (c < z.ZD ? "below" : "inside"); };
  /* 箱体统计：持续根数、结束后经过根数、箱内收盘占比（实心度） */
  /* v1.60.397：箱体统计改用笔的 raw 下标（精确到根）。v396 按日期字符串数，
     分钟级别会把箱结束当天的后半段 K 全算进箱内，bars_after 系统性偏小（30 分钟实测 32 vs 37 根）。 */
  const boxStats = function (z) {
    const ps = pens || [];
    const a = ps[z.pen_start | 0], b = ps[z.pen_end | 0];
    let kStart = a && isFinite(a.raw_start_idx) ? (a.raw_start_idx | 0) : null;
    let kEnd = b && isFinite(b.raw_end_idx) ? (b.raw_end_idx | 0) : null;
    const sd = String(z.start_date).slice(0, 10), ed = String(z.end_date).slice(0, 10);
    if (kStart === null || kEnd === null) {           // 退回日期计数
      let span = 0, after = 0, filled = 0;
      for (let i = 0; i < klines.length; i++) {
        const d = String(klines[i].date).slice(0, 10);
        if (d < sd) continue;
        if (d <= ed) { span += 1; if (klines[i].close >= z.ZD && klines[i].close <= z.ZG) filled += 1; }
        else after += 1;
      }
      return { bars_span: span, bars_after: after,
        filled_pct: span ? Math.round(filled / span * 100) : null, basis: "date" };
    }
    kStart = Math.max(0, Math.min(kStart, klines.length - 1));
    kEnd = Math.max(kStart, Math.min(kEnd, klines.length - 1));
    let filled = 0;
    for (let i = kStart; i <= kEnd; i++) if (klines[i].close >= z.ZD && klines[i].close <= z.ZG) filled += 1;
    const span = kEnd - kStart + 1;
    return { bars_span: span, bars_after: klines.length - 1 - kEnd,
      filled_pct: span ? Math.round(filled / span * 100) : null, basis: "raw_index" };
  };
  /* 距现价的距离：箱内为 0；在上方=越过上沿多少；在下方=离下沿多远 */
  const distOf = function (c, z) {
    if (c > z.ZG) return (c - z.ZG) / c * 100;
    if (c < z.ZD) return (z.ZD - c) / c * 100;
    return 0;
  };
  const list = penPivots.filter(z => isFinite(z.ZG) && isFinite(z.ZD) && z.ZG > z.ZD);
  if (!list.length) return Object.assign({}, empty, { reason: "no_valid_pen_pivot" });
  const scored = list.map(function (z, i) {
    return { z: z, i: i, dist: distOf(lastClose, z), pos: posOf(lastClose, z) };
  });
  const makePick = function (it, k) {
    const z = it.z, st = boxStats(z);
    return { rank: k + 1, start_date: z.start_date, end_date: z.end_date, count: z.count || null,
      ZG: round4(z.ZG), ZD: round4(z.ZD),
      zg_gap_pct: Math.round((z.ZG - lastClose) / lastClose * 1000) / 10,
      zd_gap_pct: Math.round((z.ZD - lastClose) / lastClose * 1000) / 10,
      width_pct: Math.round((z.ZG - z.ZD) / lastClose * 1000) / 10,
      dist_pct: Math.round(it.dist * 10) / 10,
      pos: it.pos,
      bars_span: st.bars_span, bars_after: st.bars_after, filled_pct: st.filled_pct,
      seq_idx: it.i, is_last: it.i === list.length - 1 };
  };
  /* 附近箱：按「距现价的距离」取 3 座，只回答「这个价格带附近还有哪些箱」 */
  scored.sort(function (x, y) { return x.dist - y.dist || (x.z.end_date < y.z.end_date ? 1 : -1); });
  const picks = scored.slice(0, 3).map(makePick);
  /* 主用箱 = 最新一座笔中枢（原文「最后一个中枢」） */
  const lastIt = scored.filter(x => x.i === list.length - 1)[0];
  const primary = makePick(lastIt, 0);
  /* 参照：最近一座罩住现价的旧箱；它不是最新箱时，说明现价回到了旧箱里，标出它有多旧 */
  let coverage = null;
  const insideOld = scored.filter(x => x.pos === "inside" && x.i !== list.length - 1)
    .sort(function (x, y) { return y.i - x.i; })[0];
  if (insideOld) {
    const st = boxStats(insideOld.z);
    coverage = { start_date: insideOld.z.start_date, end_date: insideOld.z.end_date,
      ZG: round4(insideOld.z.ZG), ZD: round4(insideOld.z.ZD),
      width_pct: Math.round((insideOld.z.ZG - insideOld.z.ZD) / lastClose * 1000) / 10,
      bars_span: st.bars_span, bars_after: st.bars_after, filled_pct: st.filled_pct,
      seq_idx: insideOld.i };
  }
  let seg = null;
  if (segPivots && segPivots.length) {
    const s = segPivots[segPivots.length - 1];
    if (isFinite(s.ZG) && isFinite(s.ZD) && s.ZG > s.ZD) {
      const st = boxStats(s);
      seg = { start_date: s.start_date, end_date: s.end_date, ZG: round4(s.ZG), ZD: round4(s.ZD),
        zg_gap_pct: Math.round((s.ZG - lastClose) / lastClose * 1000) / 10,
        zd_gap_pct: Math.round((s.ZD - lastClose) / lastClose * 1000) / 10,
        width_pct: Math.round((s.ZG - s.ZD) / lastClose * 1000) / 10,
        dist_pct: Math.round(distOf(lastClose, s) * 10) / 10,
        bars_after: st.bars_after, filled_pct: st.filled_pct,
        pos: posOf(lastClose, s) };
    }
  }
  /* v395 旧口径对照（尾 3 座、箱内优先），只作审计，不参与主用 */
  const tail3 = list.slice(-3);
  const tailPicks = tail3.map(z => ({ end_date: z.end_date, ZG: round4(z.ZG), ZD: round4(z.ZD),
    dist_pct: Math.round(distOf(lastClose, z) * 10) / 10, pos: posOf(lastClose, z) }));
  const oldInside = tailPicks.filter(p => p.pos === "inside");
  const oldPrimary = oldInside.length ? oldInside[oldInside.length - 1] : tailPicks[tailPicks.length - 1];
  const selection_changed = String(oldPrimary.end_date) !== String(primary.end_date);
  return { available: true, reason: null, last_close: round4(lastClose), last_date: lastDate,
    pen_pivots_n: list.length, picks: picks,
    primary: Object.assign({}, primary, { source: "pen_latest" }),
    coverage: coverage,
    seg: seg, conflict: seg ? (seg.pos !== primary.pos) : null,
    selection_changed: selection_changed,
    old_primary: Object.assign({}, oldPrimary, { source: "pen_v395_tail" }),
    note: "主用箱=最新一座笔中枢（原文「最后一个中枢」）；picks 另按距现价取 3 座作参照；bars_after 越大箱越旧，filled_pct 越低箱越虚" };
}

/* v1.60.397：离开段状态。
   v396 量出 73.1% 的标的现价已不在最新中枢里。原文（第 29 课 L2562-2566、三买定义）里，
   离开中枢之后真正要判的就一件事：**回抽有没有回到中枢里**——没回到才是三买/三卖的前提，
   回到了就只是中枢延伸/震荡。这里把这条判据落到具体数字上，不另立阈值：
     leave_up_no_retest   上方离开且箱后从未回落触及 ZG（回抽未进中枢）
     leave_up_retest      上方离开但曾回落降到 ZG 及以下（回抽进过中枢）
     leave_down_no_retest 下方离开且箱后从未回升触及 ZD
     leave_down_retest    下方离开但曾回升到 ZD 及以上
     inside_box           现价仍在箱内（不存在离开段） */
/* ---------------- v1.60.402 最近一次「回抽走完」的三买/三卖（历史箱） ----------------
   原文第 29 课：三买/三卖的前提是「次级别走势离开中枢，再一次级别走势回抽不回中枢」。
   v1.60.397 的判据只看「箱后有没有 K 线碰到 ZG/ZD」，箱后只有 0～2 笔时回抽还没走完，
   这个判据几乎恒真（67 份箱后笔数中位 2 笔，回抽笔数为 0 的有 65 份）。
   本函数把「回抽走完」按笔数落实（次级别走势类型至少 3 笔），并且从最近一座中枢往前找，
   找出**最近一次真正走完回抽**的箱，给出它当时的三买/三卖结论、日期与价位。
   与 positionVerdictOf 分开报：后者只讲「主用箱」当下两路是否对齐，不拿历史箱冒充当下。 */
/* v1.60.404 原文 L61：三买后不必然是趋势，也有进入更大级别盘整的可能；
   「若不能出现趋势，一定要在盘整高点出掉」。所以三买/三卖成立后必须再判一段：
     趋势 = 回抽结束后又形成新的中枢（连续三笔区间有公共交集）且继续突破离开段极值；
     盘整 = 形成新中枢但没再破离开段极值（原文口径下就该在盘整高点出掉）；
     无中枢 = 三笔都没重叠，谈不上趋势；
     未走完 = 回抽后不足 6 笔，趋势/盘整还判不了，不许猜。 */
function afterTrendOf(pens, fromIdx, side, leaveExtreme, window) {
  const ps = pens || [];
  const out = { available: false, verdict: null, label: null, new_center: false, break_extreme: false,
    pens_window: 0, observed: 0, horizon: 0, center_pen: -1, high: null, low: null, center_ZD: null, center_ZG: null, exit_price: null };
  if (!ps.length || !(fromIdx >= 0) || fromIdx >= ps.length || typeof leaveExtreme !== "number") return out;
  const W = Math.max(6, window || 20);
  const seg = ps.slice(fromIdx, Math.min(ps.length, fromIdx + W));
  if (!seg.length) return out;
  out.available = true; out.pens_window = seg.length; out.observed = seg.length;
  let hi = -Infinity, lo = Infinity;
  for (let t = 0; t < seg.length; t++) {
    const q = seg[t];
    if (typeof q.high === "number" && q.high > hi) hi = q.high;
    if (typeof q.low === "number" && q.low < lo) lo = q.low;
  }
  if (isFinite(hi)) out.high = round4(hi);
  if (isFinite(lo)) out.low = round4(lo);
  /* 原文第 33 课：中枢延伸最多 9 段，超过就必须升级。
     所以「三买后有没有出现趋势」的观察上限不是拍一个 20 笔，而是「新中枢成立 + 延伸到 9 段」：
     在这个窗口内破离开段极值 = 趋势；窗口走满仍没破 = 盘整；窗口还没走满 = 判不了。 */
  const EXT = 9;
  let centerAt = -1;
  for (let t = 0; t + 2 < seg.length; t++) {
    const a = seg[t], b = seg[t + 1], c = seg[t + 2];
    if (![a, b, c].every(x => typeof x.low === "number" && typeof x.high === "number")) continue;
    const zd = Math.max(a.low, b.low, c.low), zg = Math.min(a.high, b.high, c.high);
    if (zg > zd + 1e-9) { out.new_center = true; out.center_ZD = round4(zd); out.center_ZG = round4(zg); centerAt = t; break; }
  }
  const zh = side === "buy" ? "三买" : "三卖";
  /* 趋势＝中枢依次同向：新中枢必须先把 3 笔走完，离开只能从第 4 笔起算，
     否则「中枢还没成形就说破极值」等于自欺。 */
  let hi2 = -Infinity, lo2 = Infinity, scanStart = 0, scanEnd = 0;
  if (centerAt >= 0) {
    out.horizon = centerAt + EXT;
    scanStart = centerAt + 3;
    scanEnd = Math.min(seg.length, centerAt + EXT);
    for (let t = scanStart; t < scanEnd; t++) {
      const q = seg[t];
      if (typeof q.high === "number" && q.high > hi2) hi2 = q.high;
      if (typeof q.low === "number" && q.low < lo2) lo2 = q.low;
    }
    out.break_extreme = side === "buy" ? (isFinite(hi2) && hi2 > leaveExtreme + 1e-9)
      : (isFinite(lo2) && lo2 < leaveExtreme - 1e-9);
  } else {
    out.horizon = EXT;
  }
  out.center_pen = centerAt;
  const centerReady = centerAt >= 0 && seg.length > centerAt + 3;
  if (centerAt >= 0 && out.break_extreme) {
    out.verdict = "trend";
    out.label = zh + "后新中枢（ZD " + out.center_ZD + " ~ ZG " + out.center_ZG + "）走完 3 笔，第 " +
      (scanEnd - centerAt) + " 段继续" + (side === "buy" ? "新高" : "新低") + "，趋势延续";
  } else if (centerAt >= 0 && seg.length >= out.horizon) {
    out.verdict = "consolidation";
    out.exit_price = side === "buy" ? out.high : out.low;
    out.label = zh + "后进了更大级别盘整（新中枢 ZD " + out.center_ZD + " ~ ZG " + out.center_ZG +
      " 延伸满 9 段仍没再破离开段极值 " + leaveExtreme + "）；原文：出不了趋势就在盘整" +
      (side === "buy" ? "高点 " + out.high : "低点 " + out.low) + " 出掉";
  } else if (centerAt < 0 && seg.length >= out.horizon) {
    out.verdict = "consolidation";
    out.no_new_center = true;
    out.exit_price = side === "buy" ? out.high : out.low;
    out.label = zh + "后 " + out.horizon + " 笔都没再形成中枢（三笔都不重叠），谈不上趋势；按原文当盘整处理，在" +
      (side === "buy" ? "高点 " + out.high : "低点 " + out.low) + " 出掉";
  } else {
    out.verdict = "unfinished";
    out.still = centerAt >= 0 ? "center_extending" : "no_center_yet";
    out.label = zh + "后只走了 " + seg.length + " 笔" +
      (centerAt >= 0 && !centerReady ? "，新中枢的 3 笔还没走完" :
       centerAt >= 0 ? "，新中枢才延伸 " + (seg.length - centerAt) + " 段（上限 9 段）、还没走出离开笔" :
       "，还没凑出中枢") + "，趋势还是盘整还没走出来，判不了";
  }
  return out;
}

function structSetupOf(pens, pivots, maxScan) {
  const out = { available: false, reason: "no_pivot", scanned_n: 0, ok_n: 0, weak_n: 0, failed_n: 0, pending_n: 0, repeat_box_n: 0,
    after_dist: {}, setup: null, setup_weak: null };
  const pv = pivots || [], ps = pens || [];
  if (!ps.length || !pv.length) return out;
  const limit = Math.max(1, Math.min(ps.length, maxScan || 10));
  out.available = true; out.reason = null;
  for (let pi = pv.length - 1; pi >= 0 && out.scanned_n < limit; pi--) {
    const box = pv[pi];
    out.scanned_n += 1;
    const k = box.pen_end | 0;
    /* v1.60.403 原文两条硬条件：
       ①「必须是第一次突破后的回抽」（原文第 29 课；反复进出中枢的回抽不算三买）；
       ②「回抽跌进中枢但没跌破中枢最低点 DD」叫**类三买**（同理 GG 之类三卖），强度弱于标准三买。
       破 DD/GG 才算真失败。所以先按笔端点把「穿出边界 → 回箱 → 再穿出」的次数数出来。 */
    let inBox = true, eventN = 0, firstIdx = -1, firstSide = null, repeatN = 0;
    for (let t = k + 1; t < ps.length; t++) {
      const e = ps[t] && ps[t].end_price;
      if (typeof e !== "number") continue;
      if (e > box.ZG + 1e-9 || e < box.ZD - 1e-9) {
        if (inBox) {
          eventN += 1;
          if (firstIdx < 0) { firstIdx = t; firstSide = e > box.ZG + 1e-9 ? "buy" : "sell"; }
          else repeatN += 1;
          inBox = false;
        }
      } else { inBox = true; }
    }
    if (firstIdx < 0) { out.pending_n += 1; continue; }
    const i = firstIdx;
    const side = firstSide;
    const leaveExtreme = ps[i].end_price;
    const DD = typeof box.DD === "number" ? box.DD : null;
    const GG = typeof box.GG === "number" ? box.GG : null;
    let backN = 0, backLow = null, backHigh = null, retest = false, broke = false;
    for (let t = i + 1; t < ps.length; t++) {
      const q = ps[t];
      if (typeof q.low === "number" && (backLow === null || q.low < backLow)) backLow = q.low;
      if (typeof q.high === "number" && (backHigh === null || q.high > backHigh)) backHigh = q.high;
      /* v1.60.403：回抽必须走满 3 笔才判性质（原文「次级别走势」），
         中途进中枢不能直接判弱——要等这段回抽走完，再看它进了中枢没破 DD（类）还是破了 DD（失败） */
      if (side === "buy" && typeof q.low === "number" && q.low <= box.ZG + 1e-9) retest = true;
      if (side === "sell" && typeof q.high === "number" && q.high >= box.ZD - 1e-9) retest = true;
      if (side === "buy" && DD !== null && typeof q.low === "number" && q.low <= DD + 1e-9) { retest = true; broke = true; }
      if (side === "sell" && GG !== null && typeof q.high === "number" && q.high >= GG - 1e-9) { retest = true; broke = true; }
      backN += 1;
      if (broke) break;
      if (backN >= 3) break;
    }
    if (repeatN > 0) out.repeat_box_n += 1;
    if (broke) {
      out.failed_n += 1;
      if (!out.setup) out.setup = { ok: false, weak: false, kind: "failed", breakout_n: eventN,
        side: side, box_start: box.start_date, box_end: box.end_date,
        box_ZD: round4(box.ZD), box_ZG: round4(box.ZG), box_DD: DD === null ? null : round4(DD), box_GG: GG === null ? null : round4(GG),
        leave_extreme: round4(leaveExtreme),
        pullback_pens: backN, pullback_low: backLow == null ? null : round4(backLow),
        pullback_high: backHigh == null ? null : round4(backHigh), confirm_date: null,
        gap_pct: null, note: "回抽不仅进了中枢，还破了中枢" + (side === "buy" ? "最低点 DD" : "最高点 GG") + "，该箱不构成三买/三卖" };
      continue;
    }
    if (backN < 3) { out.pending_n += 1; continue; }
    const confirm = ps[Math.min(i + 3, ps.length - 1)];
    const weak = retest;
    if (weak) out.weak_n += 1; else out.ok_n += 1;
    const gap = side === "buy"
      ? (backLow - box.ZG) / box.ZG * 100
      : (box.ZD - backHigh) / box.ZD * 100;
    const setupObj = { ok: !weak, weak: weak, kind: weak ? (side === "buy" ? "third_buy_weak" : "third_sell_weak") : (side === "buy" ? "third_buy" : "third_sell"),
      breakout_n: eventN, side: side, box_start: box.start_date, box_end: box.end_date,
      box_ZD: round4(box.ZD), box_ZG: round4(box.ZG), box_DD: DD === null ? null : round4(DD), box_GG: GG === null ? null : round4(GG),
      leave_extreme: round4(leaveExtreme),
      pullback_pens: backN, pullback_low: backLow == null ? null : round4(backLow),
      pullback_high: backHigh == null ? null : round4(backHigh),
      confirm_date: confirm ? confirm.end_date : (ps[i + backN] ? ps[i + backN].end_date : null),
      gap_pct: round4(gap),
      note: weak
        ? (side === "buy" ? "回抽进了中枢但没破 DD，按原文属类三买，强度弱于标准三买，不能等同"
                         : "回抽进了中枢但没破 GG，按原文属类三卖，强度弱于标准三卖，不能等同")
        : (side === "buy" ? "次级别走势离开，3 笔回抽走完且低点仍在 ZG 之上（标准三买）"
                         : "次级别走势离开，3 笔回抽走完且高点仍在 ZD 之下（标准三卖）") };
    if (eventN >= 2) setupObj.note += "；箱后共穿出 " + eventN + " 次（回箱再穿出 " + repeatN + " 次），原文只认第一次突破后的回抽";
    /* v1.60.404 原文第 61 条：三买后是趋势还是盘整，必须再判一段，不能默认会走趋势 */
    setupObj.after = afterTrendOf(ps, i + backN, side, leaveExtreme, 20);
    if (setupObj.after && setupObj.after.available) out.after_dist[setupObj.after.verdict] = (out.after_dist[setupObj.after.verdict] || 0) + 1;
    if (!out.setup) out.setup = setupObj;
    /* 类三买/类三卖只是弱前提，不能顶替标准三买：继续往前找一次标准成立再收工 */
    if (!weak) { out.setup_std = setupObj; break; }
    if (out.setup_std) break;
  }
  return out;
}

function leaveStateOf(klines, pens, pivot) {
  const empty = { available: false, reason: null };
  if (!klines || !klines.length || !pens || !pens.length || !pivot) return Object.assign({}, empty, { reason: "no_input" });
  const pe = pens[pivot.pen_end | 0];
  /* 注意：笔的 start_idx/end_idx 是**合并 K**索引，不是原始 K 线下标；对 klines 取数必须用 raw_* */
  const kEndRaw = isFinite(pe && pe.raw_end_idx) ? (pe.raw_end_idx | 0) : (pe ? pe.end_idx | 0 : NaN);
  if (!pe || !isFinite(kEndRaw)) return Object.assign({}, empty, { reason: "no_pen_end" });
  const kEnd = Math.min(kEndRaw, klines.length - 1);
  const barsAfter = klines.length - 1 - kEnd;
  const lastClose = klines[klines.length - 1].close;
  const side = lastClose > pivot.ZG ? "up" : (lastClose < pivot.ZD ? "down" : "inside");
  /* 回抽是否进中枢，按原文口径用**价格触及区间**判（low<=ZG / high>=ZD）；
     收盘是否也进了单独计数，只作二次确认，不当主判据（v396 遗留的「触及还是收盘」问题） */
  let extreme = null, backMax = null, touchN = 0, touchCloseN = 0;
  if (side !== "inside" && barsAfter > 0) {
    let hi = -Infinity, lo = Infinity;
    for (let i = kEnd + 1; i < klines.length; i++) {
      if (klines[i].high > hi) hi = klines[i].high;
      if (klines[i].low < lo) lo = klines[i].low;
    }
    extreme = side === "up" ? round4(hi) : round4(lo);
    if (side === "up") {
      backMax = round4((pivot.ZG - lo) / pivot.ZG * 100);   // 箱后回落最深到 ZG 以下多少（负值=最深仍在 ZG 之上）
      for (let i = kEnd + 1; i < klines.length; i++) {
        if (klines[i].low <= pivot.ZG) touchN += 1;
        if (klines[i].close <= pivot.ZG) touchCloseN += 1;
      }
    } else {
      backMax = round4((hi - pivot.ZD) / pivot.ZD * 100);
      for (let i = kEnd + 1; i < klines.length; i++) {
        if (klines[i].high >= pivot.ZD) touchN += 1;
        if (klines[i].close >= pivot.ZD) touchCloseN += 1;
      }
    }
  }
  /* 判「回抽未进中枢」必须真的走出过一笔回抽（原文要的是次级别走势回抽，不是几根 K）。
     箱后一笔都没有时，说「回抽没进来」是恒真——这是本项目已记录过的同类错误，故单独一档 */
  const pensAfter = Math.max(0, (pens.length - 1) - (pivot.pen_end | 0));
  /* v1.60.402 按原文补「回抽必须是走完的次级别走势」：
     原文第 29 课的三买/三卖前提是「离开中枢后，**次级别走势**回抽不回到中枢里」。
     v1.60.397 只用「箱后有没有 K 线碰到 ZG/ZD」判，箱后只有 1～2 笔时那段回抽还没走完
     （一笔不成走势类型，一个次级别走势类型至少 3 笔构成段），此时说「回抽未进中枢」
     几乎恒真——67 份箱后笔数中位数就是 2 笔。这里把回抽按笔画出来单独判：
       回抽笔数 = 离开笔之后还剩几笔；< 3 笔 = 回抽未走完，另立一档「等回抽」，
       不再冒充成立；>= 3 笔才算次级别回抽走完，再看它有没有回到中枢区间。 */
  const afterPens = [];
  for (let i = (pivot.pen_end | 0) + 1; i < pens.length; i++) if (pens[i]) afterPens.push(pens[i]);
  let leaveIdx = -1;
  for (let i = 0; i < afterPens.length; i++) {
    if (side === "up" && afterPens[i].dir === "up") { leaveIdx = i; break; }
    if (side === "down" && afterPens[i].dir === "down") { leaveIdx = i; break; }
  }
  const pullbackPens = leaveIdx >= 0 ? (afterPens.length - leaveIdx - 1) : 0;
  let pullbackLow = null, pullbackHigh = null;
  if (pullbackPens > 0) {
    let lo = Infinity, hi = -Infinity;
    for (let i = leaveIdx + 1; i < afterPens.length; i++) {
      const q = afterPens[i];
      if (typeof q.low === "number" && q.low < lo) lo = q.low;
      if (typeof q.high === "number" && q.high > hi) hi = q.high;
    }
    if (lo < Infinity) pullbackLow = round4(lo);
    if (hi > -Infinity) pullbackHigh = round4(hi);
  }
  const pullbackComplete = pullbackPens >= 3;
  /* v1.60.403 原文硬条件「必须是第一次突破后的回抽」：把箱后笔端点「穿出边界 → 回箱 → 再穿出」
     的次数数出来。>1 次说明这个中枢已经被反复进出，属延伸/扩展，当下不再套三类买卖点。 */
  let evN = 0, evFirstSide = null, inB = true;
  for (let i = 0; i < afterPens.length; i++) {
    const e = afterPens[i] && afterPens[i].end_price;
    if (typeof e !== "number") continue;
    if (e > pivot.ZG + 1e-9 || e < pivot.ZD - 1e-9) {
      if (inB) { evN += 1; if (!evFirstSide) evFirstSide = e > pivot.ZG + 1e-9 ? "up" : "down"; inB = false; }
    } else { inB = true; }
  }
  const DD = typeof pivot.DD === "number" ? pivot.DD : null;
  const GG = typeof pivot.GG === "number" ? pivot.GG : null;
  /* 类三买/类三卖：回抽进了中枢，但没破中枢最低点 DD / 最高点 GG（原文强度弱于标准，不能等同） */
  const weakRetest = touchN > 0 && (side === "up"
    ? (DD !== null && pullbackLow !== null && pullbackLow > DD + 1e-9)
    : (GG !== null && pullbackHigh !== null && pullbackHigh < GG - 1e-9));
  let verdict = "inside_box", verdict_label = "现价仍在箱内";
  if (side !== "inside" && pensAfter === 0) {
    verdict = "leave_forming";
    verdict_label = "刚离开中枢，回抽还没走出一笔（不可判）";
  } else if (side !== "inside" && !pullbackComplete) {
    verdict = side === "up" ? "leave_up_pullback_forming" : "leave_down_pullback_forming";
    verdict_label = (side === "up" ? "上方离开" : "下方离开") +
      "，回抽才 " + pullbackPens + " 笔（次级别走势未走完，不可判）";
  } else if (side !== "inside" && evN >= 2) {
    verdict = side === "up" ? "leave_up_repeat" : "leave_down_repeat";
    verdict_label = (side === "up" ? "上方" : "下方") + "第 " + evN +
      " 次穿出中枢（中间回过箱），原文只认第一次突破后的回抽，不套三买/三卖";
  } else if (side === "up") {
    verdict = touchN > 0 ? (weakRetest ? "leave_up_weak_retest" : "leave_up_retest") : "leave_up_no_retest";
    verdict_label = touchN > 0
      ? (weakRetest ? "上方离开，回抽进了中枢但没破最低点（类三买，弱）" : "上方离开，回抽走完且回到中枢里")
      : "上方离开，回抽走完未进中枢";
  } else if (side === "down") {
    verdict = touchN > 0 ? (weakRetest ? "leave_down_weak_retest" : "leave_down_retest") : "leave_down_no_retest";
    verdict_label = touchN > 0
      ? (weakRetest ? "下方离开，回抽进了中枢但没破最高点（类三卖，弱）" : "下方离开，回抽走完且回到中枢里")
      : "下方离开，回抽走完未进中枢";
  }
  return { available: true, reason: null,
    side: side, verdict: verdict, verdict_label: verdict_label,
    pens_after: pensAfter,
    pullback_pens: pullbackPens,
    pullback_complete: pullbackComplete,
    pullback_low: pullbackLow,
    pullback_high: pullbackHigh,
    pullback_min_note: "次级别走势类型至少 3 笔；不足 3 笔只算回抽进行中",
    breakout_n: evN,
    repeat_breakout: evN >= 2,
    weak_pullback: weakRetest,
    box_DD: DD === null ? null : round4(DD),
    box_GG: GG === null ? null : round4(GG),
    box_ZD: round4(pivot.ZD), box_ZG: round4(pivot.ZG),
    box_end_date: String(pivot.end_date).slice(0, 10),
    bars_after: barsAfter,
    leave_extreme: extreme,
    back_max_pct: backMax,
    retest_bars: touchN,
    retest_closes: touchCloseN,
    last_close: round4(lastClose),
    note: "原文第29课：离开后要一次**走完的**次级别走势回抽不回到中枢里，才是三买/三卖前提；回抽没走完不能当成立，回到过中枢里属中枢延伸/震荡" };
}

/* v1.60.398：当下结论以「结构前提」与「公式信号」两路并排，不合并。
   v397 给出了离开段状态（结构前提），但页面另一处还在报「三买 13 次」这类公式计数，
   两者从未对照过。这里按同一座中枢对齐：
     结构前提 = leave_state 是否为「离开且回抽未进中枢」
     公式信号 = pen_bsp_scan 里同一座中枢（pivot 起止完全一致）的三买/三卖条目
   四种结论：aligned（两路都有）/ struct_only（结构有、公式没有）/ formula_only（公式有、结构没有）/ none
   —— 只负责摆事实，不替任何一路改判。 */
/* v1.60.400：笔三规范体检 + 与「缠论助手 2.2.0」口径对照。
   来源：用户上传的《缠论助手 Setup 2.2.0.exe》解包后 asar 内的
     docs/笔识别算法文档.md（新笔八条件）、docs/缠论详解.md、js/app.js 的 DRAWER_OPTION 七项开关。
   该软件本身不含本地算法（笔/段/中枢/背驰全部走 taomiai.com 服务端 draw 接口），
   可吸收的只有它的口径枚举。照它的口径清单反过来体检本引擎，查出下面这条真实漏检：
     原文第三规范「顶分型中最高那根K线的区间，至少要有一部分高于底分型中最低那根K线的区间」
     在本引擎只有「顶高 > 底低」的弱判，实测 64 份 10585 笔里有 1.28% 的笔顶高根本不高于底高，
     这些笔按原文不能成立。buildPens 的准入已补上硬校验，但 R1 笔破坏回退与「去弱留强」换起点
     之后仍可能残留，所以这里逐笔复核并标记，先让它可见，不动全量基线。 */
/* ---------------- v1.60.401 原文第三规范收口：伪笔一律并入前一笔 ----------------
   原文第三规范：顶分型中最高那根K线的区间至少要有一部分高于底分型中最低那根K线的区间，
   等价于「顶K最高价 > 底K最高价」。v1.60.400 只在准入分支加了硬校验，实测笔总数与违规数
   完全不变（10596 笔 / 136 违规），因为残留违规来自 repairPenStartExtremes 的笔破坏回退和
   「去弱留强换起点 / 末笔延伸」——这两处改完端点后不再复检第三规范。
   原文口径下这类笔根本不成立：向上笔的顶没有超过前一个底K的最高价，说明那个「顶」不是顶，
   向下一笔还没走完。正确处理是把「前一筆 + 伪筆 + 后一筆」合成一笔，方向取前一笔，
   端点重新取区间极值（原文 62 课：笔端点必须是该笔区间内同类型分型的极值）。
   只收口、不新增笔，因此必然收敛（每轮至少减少 2 笔）。 */
function enforcePenRule3(pens, pro, groups, NG) {
  const out = { merged_n: 0, dropped_n: 0, fixed_pens: 0 };
  if (!pens || pens.length < 2 || !Array.isArray(pro)) return out;
  const NG2 = (typeof NG === "number" && NG > 0) ? NG : 3;
  const dateOf = (i) => (pro[i] && pro[i].date) || null;
  const rawOf = (i, first) => (Array.isArray(groups) && groups[i] && groups[i].length)
    ? groups[i][first ? 0 : groups[i].length - 1] : i;
  const spanHL = (a, b) => {
    let hi = -Infinity, lo = Infinity;
    for (let i = a; i <= b; i++) { const x = pro[i]; if (!x) continue; if (x.high > hi) hi = x.high; if (x.low < lo) lo = x.low; }
    return { hi: hi, lo: lo };
  };
  const extIdx = (a, b, wantHigh) => {
    let bi = a, bv = wantHigh ? -Infinity : Infinity;
    for (let i = a; i <= b; i++) {
      const x = pro[i]; if (!x) continue;
      const v = wantHigh ? x.high : x.low;
      if (wantHigh ? v > bv + 1e-12 : v < bv - 1e-12) { bv = v; bi = i; }
    }
    return bi;
  };
  const isBad = (p) => {
    const sk = pro[p.start_idx], ek = pro[p.end_idx];
    if (!sk || !ek) return false;
    const up = p.dir === "up";
    const th = up ? ek.high : sk.high, bh = up ? sk.high : ek.high;
    return th <= bh;
  };
  /* 把一笔按「区间内同类型极值」重写：上笔起点取最低K、终点取最高K；下笔反之 */
  const rewrite = (p, dir, a, b) => {
    const up = dir === "up";
    let si = extIdx(a, b, !up), ei = extIdx(a, b, up);
    if (ei <= si) { si = a; ei = b; }
    if (ei - si < NG2) { si = a; ei = b; }          /* 极值太近时保住区间，宁可端点不取极值 */
    p.dir = dir;
    p.start_idx = si; p.end_idx = ei;
    p.raw_start_idx = rawOf(si, true); p.raw_end_idx = rawOf(ei, false);
    p.start_date = dateOf(si); p.end_date = dateOf(ei);
    const r = spanHL(a, b); p.high = r.hi; p.low = r.lo;
    p.start_price = up ? pro[si].low : pro[si].high;
    p.end_price = up ? pro[ei].high : pro[ei].low;
    p.pen_fix = "rule3_merge"; p.start_fixed = true; p.fixed = true;
    delete p.extreme_conflict; delete p.rule3_bad; delete p.rule3_top_high; delete p.rule3_bot_high;
  };
  /* 合并 [i-1, i, i+1] 为一笔（首笔时合并 [0,1]） */
  const mergeGroup = (i) => {
    if (i > 0) {
      const prev = pens[i - 1], nxt = pens[i + 1];
      const a = prev.start_idx, b = nxt ? nxt.end_idx : pens[i].end_idx;
      rewrite(prev, prev.dir, a, b);
      const tail = nxt ? (pens[i + 2] || null) : null;
      if (tail) { tail.start_idx = prev.end_idx; tail.start_date = prev.end_date; tail.start_price = prev.end_price;
        tail.raw_start_idx = prev.raw_end_idx; }
      pens.splice(i, nxt ? 2 : 1);
      out.fixed_pens += 1;
      return true;
    }
    /* 首笔即伪笔：首笔与第二笔合成一笔，方向取第二笔 */
    const p0 = pens[0], p1 = pens[1];
    const a = p0.start_idx, b = p1.end_idx;
    rewrite(p1, p1.dir, a, b);
    p1.start_idx = p1.start_idx; /* rewrite 已设置 */
    const tail = pens[2] || null;
    if (tail) { tail.start_idx = p1.end_idx; tail.start_date = p1.end_date; tail.start_price = p1.end_price;
      tail.raw_start_idx = p1.raw_end_idx; }
    pens.shift();
    out.fixed_pens += 1;
    return true;
  };
  for (let round = 0; round < 30; round++) {
    let idx = -1;
    for (let i = 0; i < pens.length; i++) if (isBad(pens[i])) { idx = i; break; }
    if (idx < 0) break;
    if (pens.length < 2) { out.dropped_n += pens.length; pens.length = 0; break; }
    out.merged_n += 1;
    if (!mergeGroup(idx)) break;
  }
  /* 索引差由 buildPens/repairPenStartExtremes 保证，这里不再重复裁笔：
     误把「合规但区间短」的笔并掉会让基线无谓波动（构造样本已复现）。 */
  return out;
}

function annotatePenRule3(pens, klines, pro) {
  /* v1.60.401 口径纠错：原文第三规范比较的是「顶分型中最高那根K线的区间」与
     「底分型中最低那根K线的区间」——K 线的区间指 [low, high]，所以要比的是
     这两根**合并 K**（即分型中心 K，pro[start_idx]/pro[end_idx]）的最高价，
     不是原始单根 K 线的最高价。
     v1.60.400 拿 klines[raw_start_idx] / klines[raw_end_idx] 比较——那是分型所在
     合并 K 的**首根/末根原始K线**，既不是极值那根、也不是区间极值，纯属取错对象，
     在 64 份真实数据上凭空造出 136 笔「违规」（北汽 15 分钟 37 笔）。
     正确口径下违规为 0；错误口径的数字保留为 raw_bar_bad_n 对照，防止再犯。 */
  const ps = pens || [], pr = Array.isArray(pro) ? pro : null;
  let bad = 0, rawBad = 0;
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i];
    const up = p.dir === "up";
    let th = null, bh = null;
    if (pr && pr[p.end_idx] && pr[p.start_idx]) {
      th = up ? pr[p.end_idx].high : pr[p.start_idx].high;
      bh = up ? pr[p.start_idx].high : pr[p.end_idx].high;
    } else {
      th = up ? p.end_price : p.start_price;
      bh = up ? p.start_price : p.end_price;
    }
    if (th == null || bh == null) { p.rule3_bad = false; continue; }
    p.rule3_bad = !(th > bh);
    p.rule3_top_high = round4(th);
    p.rule3_bot_high = round4(bh);
    if (p.rule3_bad) bad += 1;
    /* 对照：按原始单根K线（v1.60.400 的错误取法）会怎么判 */
    const sk = klines ? klines[p.raw_start_idx] : null, ek = klines ? klines[p.raw_end_idx] : null;
    if (sk && ek) {
      const rt = up ? ek.high : sk.high, rb = up ? sk.high : ek.high;
      if (!(rt > rb)) rawBad += 1;
    }
  }
  annotatePenRule3.rawBarBad = rawBad;
  return bad;
}

function penRuleAuditOf(pens, klines, pivots, pivotsSeg, rawBarBad) {
  const ps = pens || [], ks = klines || [];
  const out = { available: true, pens_n: ps.length, rule3_bad_n: 0, rule3_bad_pct: null,
    bad_pivots_n: 0, bad_pivots_seg_n: 0, bad_last_box: null, bad_items: [],
    source: "缠论助手 2.2.0 docs/笔识别算法文档.md 条件5 与 docs/缠论详解.md 反向笔允许重叠 的对照" };
  for (let i = 0; i < ps.length; i++) {
    if (!ps[i].rule3_bad) continue;
    out.rule3_bad_n += 1;
    if (out.bad_items.length < 6) {
      out.bad_items.push({ i: i, dir: ps[i].dir, start_date: ps[i].start_date, end_date: ps[i].end_date,
        top_high: ps[i].rule3_top_high, bot_high: ps[i].rule3_bot_high });
    }
  }
  out.rule3_bad_pct = ps.length ? round4(out.rule3_bad_n / ps.length * 100) : null;
  out.raw_bar_bad_n = (typeof rawBarBad === "number") ? rawBarBad : null;
  out.raw_bar_bad_pct = (ps.length && typeof rawBarBad === "number") ? round4(rawBarBad / ps.length * 100) : null;
  out.rule3_rule = "原文第三规范：顶分型最高那根合并K线的区间最高价 > 底分型最低那根合并K线的区间最高价（顶的区间至少有一部分高于底的区间）";
  const hits = (z) => { for (let i = (z.pen_start | 0); i <= (z.pen_end | 0); i++) if (ps[i] && ps[i].rule3_bad) return true; return false; };
  out.bad_pivots_n = (pivots || []).filter(hits).length;
  out.bad_pivots_seg_n = (pivotsSeg || []).filter(hits).length;
  const last = (pivots && pivots.length) ? pivots[pivots.length - 1] : null;
  if (last && hits(last)) {
    out.bad_last_box = { start_date: last.start_date, end_date: last.end_date,
      ZD: round4(last.ZD), ZG: round4(last.ZG),
      bad_pen_dates: ps.slice(last.pen_start | 0, (last.pen_end | 0) + 1).filter(p => p.rule3_bad).map(p => p.start_date + "~" + p.end_date) };
  }
  out.judge = out.rule3_bad_n === 0
    ? "全部笔满足第三规范（顶高 > 底高）"
    : ("有 " + out.rule3_bad_n + " 笔顶高不高于底高，按原文第三规范不能成立；其中 " + out.bad_pivots_n +
       " 座笔中枢 / " + out.bad_pivots_seg_n + " 座段中枢用到它们");
  out.rule = "第三规范：顶分型最高那根K线的区间至少有一部分高于底分型最低那根K线的区间，等价于顶K最高价 > 底K最高价";
  return out;
}

/* 与「缠论助手 2.2.0」七项口径逐条对照：写明本引擎取哪一档、差异、是否影响结论。
   对方默认档（js/app.js parser）：宽笔 loose / 缺口视为1根 1k / 分型包含 不处理 /
   最小组件 段 / 特征序列 优化包含 / 中枢重合区域 前三段 3k / 中枢区间 实际高低点 high&low。 */
function specMatrixOf() {
  const rows = [
    { key: "stroke_mode", item: "笔模式", theirs: "宽笔(loose) / 严笔(strict)", ours: "新笔：合并后索引差≥3 + 原始K线间隔≥3（两条件同时满足）",
      same: "ours≈宽笔", affect: "本引擎按新笔（宽笔）划分，与对方默认一致；严笔只在旧笔对照里出现" },
    { key: "gap", item: "缺口处理", theirs: "不处理(0k) / 视为1根K线(1k)", ours: "笔不做缺口合并；缺口只在特征序列线段终结时按原文两分法处理",
      same: "diff", affect: "缺口笔两侧的笔数可能差 1 笔，属口径差，不是错" },
    { key: "contain", item: "分型包含-排除无效分型", theirs: "不处理 / 分型顶底 / 分型区间", ours: "不处理（只做K线包含合并 + 同向分型取极值）",
      same: "same", affect: "对方自己也标注『插针行情会导致笔异常，谨慎开启』，本引擎不启用" },
    { key: "a0", item: "最小组件", theirs: "笔 / 段", ours: "笔（笔→段→段中枢→级别递进，与 3 倍级别递进一致）",
      same: "diff", affect: "本引擎的段中枢等价于对方 a0=段 的走势中枢，层级命名不同" },
    { key: "segment_mode", item: "特征序列-包含模式", theirs: "严格包含(strict) / 优化包含(optimize)", ours: "纯特征序列终结（noT6）+ 缺口两分法",
      same: "diff", affect: "段终结点可能差 1 笔；本引擎已在 v1.60.182 按原文改写并回归" },
    { key: "box_range", item: "中枢区间-重合区域", theirs: "前三段(3k) / 所有段(all)", ours: "前三笔定界，延伸只延长 end 与 GG/DD，不改 ZD/ZG",
      same: "same", affect: "与对方默认一致；这也是原文第 20 课的一般公式" },
    { key: "box_segment", item: "中枢区间-段标准化", theirs: "起终点(start&end) / 实际高低点(high&low)", ours: "实际高低点（笔的 low/high）",
      same: "same", affect: "与对方默认一致" },
    { key: "third_rule", item: "笔第三规范（顶高>底高）", theirs: "算法文档条件5：顶分型三根K最低 > 底分型三根K最高",
      ours: "顶K最高价 > 底K最高价（原文第三规范字面读法）", same: "diff",
      affect: "对方条件5 实测 37.70% 的笔不满足，且其 docs/缠论详解.md 明确写『反向笔允许重叠』，故不采纳；只按原文字面读法" }
  ];
  return { available: true, source: "缠论助手 2.2.0（Electron 客户端，算法在 taomiai.com 服务端）",
    rows: rows, same_n: rows.filter(r => r.same === "same").length,
    diff_n: rows.filter(r => r.same !== "same").length,
    note: "该软件不含本地算法源码，可对照的只有口径枚举；本表的 ours 段为本引擎实际取值" };
}

/* 末笔突破（对方 checkPriceBreakthrough 的规则）：最后一笔结束后不足 5 根 K，
   但价格突破前一笔的起点 → 前一笔应延伸、最后一笔应作废。原文依据是「没有顶分型，没有顶」。 */
function lastPenBreakoutOf(pens, klines) {
  const ps = pens || [], ks = klines || [];
  if (ps.length < 2) return { available: false, reason: "pens<2" };
  const last = ps[ps.length - 1];
  const from = (last.raw_end_idx != null ? last.raw_end_idx : ks.length - 1) + 1;
  const after = ks.slice(from);
  const out = { available: true, bars_after: after.length, breakout: false,
    last_pen: { dir: last.dir, start_date: last.start_date, end_date: last.end_date,
      start_price: round4(last.start_price), end_price: round4(last.end_price) },
    extreme: null, threshold: round4(last.start_price), note: "" };
  if (!after.length) { out.note = "最后一笔后已无K线"; return out; }
  const mx = Math.max.apply(null, after.map(x => (x.high != null ? x.high : x.close)));
  const mn = Math.min.apply(null, after.map(x => (x.low != null ? x.low : x.close)));
  out.extreme = last.dir === "down" ? round4(mx) : round4(mn);
  out.breakout = last.dir === "down" ? (mx > last.start_price) : (mn < last.start_price);
  out.bars_after_lt5 = after.length < 5;
  out.note = out.breakout
    ? ("最后一笔后 " + after.length + " 根K已" + (last.dir === "down" ? "突破前一笔起点 " + out.extreme + " > " + out.threshold : "跌破前一笔起点 " + out.extreme + " < " + out.threshold) +
       "，按『没有顶分型没有顶』该笔应作废、前一笔延伸")
    : ("最后一笔后 " + after.length + " 根K，极值 " + out.extreme + " 未越过前一笔起点 " + out.threshold + "，末笔维持观察态");
  return out;
}

function positionVerdictOf(activeKey, leaveState, penBsp) {
  const empty = { available: false, reason: null };
  if (!leaveState || !leaveState.available) return Object.assign({}, empty, { reason: "no_leave_state" });
  const boxStart = activeKey && activeKey.primary ? String(activeKey.primary.start_date).slice(0, 10) : null;
  const boxEnd = activeKey && activeKey.primary ? String(activeKey.primary.end_date).slice(0, 10) : null;
  const boxId = (boxStart && boxEnd) ? (boxStart + "~" + boxEnd) : null;
  /* v1.60.399：同箱匹配不能拿「日期串」直接比。active_key 的 start_date/end_date 被 slice(0,10) 截成日期，
     而 pen_bsp_scan 的 pivot 是完整时间（30/5/1 分钟数据带 " 10:00"），两边永远不相等 ——
     这就是 v1.60.398 里 struct_only 8 份全部集中在分钟级别的真正原因：不是公式漏判，是串没对上。
     改成「去时间 + 沿必须一致」双条件匹配，避免同一天两座箱串台。 */
  function _pvNorm(x) { return String(x || "").replace(/\s+\d{1,2}:\d{2}(:\d{2})?/g, "").replace(/\s+/g, ""); }
  const recent = (penBsp && penBsp.recent) || [];
  const boxIdN = (boxStart && boxEnd) ? _pvNorm(boxStart + "~" + boxEnd) : null;
  const boxZG = (activeKey && activeKey.primary && typeof activeKey.primary.ZG === "number") ? activeKey.primary.ZG : null;
  const boxZD = (activeKey && activeKey.primary && typeof activeKey.primary.ZD === "number") ? activeKey.primary.ZD : null;
  const sameBox = boxIdN ? recent.filter(function (it) {
    if (_pvNorm(it.pivot) !== boxIdN) return false;
    if (boxZG !== null && typeof it.ZG === "number" && Math.abs(it.ZG - boxZG) > Math.abs(boxZG) * 0.005) return false;
    if (boxZD !== null && typeof it.ZD === "number" && Math.abs(it.ZD - boxZD) > Math.abs(boxZD) * 0.005) return false;
    return true;
  }) : [];
  const buy = sameBox.filter(it => it.ok && it.side === "buy");
  const sell = sameBox.filter(it => it.ok && it.side === "sell");
  /* later_fail = 成立后 20 笔内跌回中枢。长周期（月/周）上 20 笔就是 20 个月，窗口还没走完，
       所以「现价已经回到箱内、later_fail 却仍是 false」必须单独标出来，不能算信号有效 */
  const buyLive = buy.filter(it => !it.later_fail), sellLive = sell.filter(it => !it.later_fail);
  const buyFailed = buy.filter(it => it.later_fail), sellFailed = sell.filter(it => it.later_fail);
  const structBuy = leaveState.verdict === "leave_up_no_retest";
  const structSell = leaveState.verdict === "leave_down_no_retest";
  const liveN = buyLive.length + sellLive.length;
  const arrived = leaveState.verdict === "inside_box" && liveN > 0;
  /* v1.60.402：主用箱「离开后回抽还没走完」时，结构前提不能算成立，单列一档，不冒充 aligned/struct_only */
  const structPending = leaveState.verdict === "leave_up_pullback_forming" || leaveState.verdict === "leave_down_pullback_forming";
  /* v1.60.403：原文「必须是第一次突破后的回抽」与「类三买/类三卖」两档——都属结构前提弱化，不能算标准成立 */
  const structRepeat = leaveState.verdict === "leave_up_repeat" || leaveState.verdict === "leave_down_repeat";
  const structWeak = leaveState.verdict === "leave_up_weak_retest" || leaveState.verdict === "leave_down_weak_retest";
  let outcome = "none";
  if (arrived) outcome = "formula_retreated";
  else if ((structBuy || structSell) && liveN > 0) outcome = "aligned";
  else if (structBuy || structSell) outcome = "struct_only";
  else if ((structWeak || structRepeat) && liveN > 0) outcome = "aligned_weak";
  else if (structWeak || structRepeat) outcome = "struct_weak";
  else if (liveN > 0) outcome = "formula_only";
  else if (structPending) outcome = "struct_pending";
  const stage = {
    inside_box: "中枢内震荡", leave_forming: "刚离开·不可判",
    leave_up_pullback_forming: "上离开·回抽未走完", leave_down_pullback_forming: "下离开·回抽未走完",
    leave_up_no_retest: "上离开·等回抽确认", leave_up_retest: "上离开·回抽已进中枢",
    leave_down_no_retest: "下离开·等回抽确认", leave_down_retest: "下离开·回抽已进中枢",
    leave_up_weak_retest: "上离开·类三买（弱）", leave_down_weak_retest: "下离开·类三卖（弱）",
    leave_up_repeat: "上离开·非第一次穿出", leave_down_repeat: "下离开·非第一次穿出"
  }[leaveState.verdict] || leaveState.verdict;
  return { available: true, reason: null,
    stage: leaveState.verdict, stage_label: stage,
    box_id: boxId, box_ZD: leaveState.box_ZD, box_ZG: leaveState.box_ZG,
    struct_side: leaveState.side, struct_buy: structBuy, struct_sell: structSell,
    struct_pending: structPending, struct_weak: structWeak, struct_not_first: structRepeat,
    breakout_n: leaveState.breakout_n, weak_pullback: leaveState.weak_pullback,
    pullback_pens: leaveState.pullback_pens, pullback_complete: leaveState.pullback_complete,
    formula_buy_n: buyLive.length, formula_sell_n: sellLive.length,
    formula_buy_failed_n: buyFailed.length, formula_sell_failed_n: sellFailed.length,
    formula_buy_date: buyLive.length ? String(buyLive[buyLive.length - 1].date).slice(0, 10) : null,
    formula_sell_date: sellLive.length ? String(sellLive[sellLive.length - 1].date).slice(0, 10) : null,
    same_box_signals_n: sameBox.length,
    same_box_match: "去时间日期串 + ZG/ZD 差≤0.5% 双条件",
    outcome: outcome,
    outcome_label: { aligned: "结构前提与公式信号都有", struct_only: "只有结构前提，公式未命中",
      formula_only: "公式命中，但结构前提不成立",
      formula_retreated: "信号曾成立但现价已回到中枢内（later_fail 未标）",
      struct_pending: "已离开中枢，但回抽还没走完（结构前提未成立）",
      none: "两路都没有" }[outcome],
    last_close: leaveState.last_close,
    note: "结构前提=离开且回抽未进中枢；公式信号=同一座中枢的笔口径三买/三卖；两路不互相改判" };
}

function pivotSpanAuditOf(klines, pivotsSeg, pens) {
  const out = { pivots_n: (pivotsSeg || []).length, aggregated_n: 0, extreme_n: 0,
    grand_n: 0, multi_inner_n: 0, wide_n: 0,
    max_pens: 0, max_inner: 0,
    inner_buckets: { "1": 0, "2": 0, "3-5": 0, "6+": 0 },
    items: [] };
  const ks = klines || [], ps = pens || [];
  for (let i = 0; i < (pivotsSeg || []).length; i++) {
    const z = pivotsSeg[i];
    const a = Math.max(0, z.pen_start | 0), b = Math.min(ps.length - 1, z.pen_end | 0);
    let inner = 0;
    if (b - a + 1 >= 3) { try { inner = buildPivots(ps.slice(a, b + 1)).length; } catch (e) { inner = 0; } }
    let bars = 0;
    for (let t = 0; t < ks.length; t++) { const d = String(ks[t].date).slice(0, 10); if (d >= z.start_date && d <= z.end_date) bars += 1; }
    const mid = (z.ZD + z.ZG) / 2;
    const widthPct = mid > 0 ? (z.ZG - z.ZD) / mid * 100 : 0;
    const pensN = b - a + 1;
    out.inner_buckets[inner <= 1 ? "1" : inner === 2 ? "2" : inner <= 5 ? "3-5" : "6+"] += 1;
    /* 段中枢天然是「聚合箱」：一座箱里通常套着若干座笔中枢。
       内嵌 ≥3 座笔中枢 = 聚合箱（用它定位三买三卖，等于用大箱的沿判小箱的突破，位置会前移）；
       内嵌 ≥6 座或跨 ≥40 笔 = 极端聚合，定位参考价值最低。 */
    const aggregated = inner >= 3;
    const extreme = inner >= 6 || pensN >= 40;
    out.items.push({ idx: i, start_date: z.start_date, end_date: z.end_date, pens: pensN, bars: bars,
      inner_pen_pivots: inner, width_pct: round4(widthPct), ZD: z.ZD, ZG: z.ZG,
      aggregated: aggregated, extreme: extreme, wide: widthPct >= 25 });
    if (aggregated) out.aggregated_n += 1;
    if (extreme) out.extreme_n += 1;
    if (pensN >= 12 || inner >= 2) out.grand_n += 1;
    if (inner >= 2) out.multi_inner_n += 1;
    if (pensN > out.max_pens) out.max_pens = pensN;
    if (inner > out.max_inner) out.max_inner = inner;
    if (widthPct >= 25) out.wide_n += 1;
  }
  out.rule = "段中枢是聚合箱：内嵌≥3 座笔中枢=聚合箱，≥6 座或跨≥40 笔=极端聚合；定位三买三卖会前移";
  return out;
}

/* v1.60.384：笔间隔「实测审计」。笔口径一直只把规则写在文案里（min_gap / idxGap），
   没人核对过每一笔真的留出了那么多独立 K；5 分钟档 20%~24% 的笔其实是分型共用同一根合并 K。
   这里按笔逐个复算，把实测分布随结果落盘，规则与实现不一致时页面/审计立刻能看见。 */
function penGapAuditOf(pens, penCal) {
  const out = {
    declared_idx_gap: penCal.idxGap, declared_raw_gap: penCal.gap, mode: penCal.mode,
    pens_n: pens.length || 0,
    fractal_shared_n: 0,          // 顶底分型共用合并 K（索引差 <3）：任何口径都不允许
    zero_independent_n: 0,        // 分型不共用，但两者之间没有独立合并 K（索引差 =3）
    one_independent_n: 0,
    raw_lt3_n: 0,                 // 原始 K 间隔不足 3 根
    min_idx_diff: null, max_idx_diff: null,
    violated: false
  };
  for (const p of pens || []) {
    const d = p.end_idx - p.start_idx;
    if (out.min_idx_diff === null || d < out.min_idx_diff) out.min_idx_diff = d;
    if (out.max_idx_diff === null || d > out.max_idx_diff) out.max_idx_diff = d;
    if (d < 3) out.fractal_shared_n += 1;
    else if (d === 3) out.zero_independent_n += 1;
    else if (d === 4) out.one_independent_n += 1;
    if ((p.raw_end_idx - p.raw_start_idx - 1) < 3) out.raw_lt3_n += 1;
  }
  /* 违反判定只看「规则里写死了什么」，不替口径找台阶：
     ① 任何口径都不许分型共用 K；② strict 声明至少 1 根独立 K（索引差≥4）；③ min_gap 声明原始间隔。 */
  out.violated = out.fractal_shared_n > 0 ||
    (penCal.mode === "strict" && out.zero_independent_n > 0) ||
    (penCal.gap >= 3 && out.raw_lt3_n > 0);
  return out;
}

/* v1.60.385：线段「破坏是否被吞掉」审计，口径修正。
   v1.60.384 用的是「反向笔越过前一同向笔起点」当破坏线，实测 215/1504 段被标成
   「破坏未终结」——但按 65 课，回撤越过前一同向笔起点只是特征序列分型的材料，
   真正的线段破坏是「反向笔越过线段起点（段分解定理 T6），且至少三笔成立」。
   这一版把两条线分开：① T6 破坏（越段起点）必须落在段的终点前一笔，否则就是段被吞掉；
   ② 局部笔破坏（越前一同向笔起点但未越段起点）只做观察量，不当违规。
   段上的 term_by 给出终结方式，任何一段都不再出现「无法解释」。 */
function segBreakAuditOf(segments, pens) {
  const out = { segments_n: (segments || []).length, t6_breach_n: 0, breach_before_end_n: 0,
    t6_swallowed_n: 0, extension_override_n: 0, open_ext_n: 0, other_breach_n: 0,
    penpull_break_n: 0, by_term: {}, no_term_label_n: 0, samples: [], unexplained_n: 0 };
  for (const s of segments || []) {
    const t0 = s.start_pen, e0 = s.end_pen, d0 = s.dir;
    const base = pens[t0];
    let t6At = -1, pullAt = -1, ref = d0 === "up" ? Infinity : -Infinity;
    for (let j = t0; j <= e0; j++) {
      const q = pens[j]; if (!q) continue;
      if (q.dir === d0) { ref = d0 === "up" ? Math.min(ref, q.low) : Math.max(ref, q.high); continue; }
      if (t6At < 0 && base && j - t0 >= 3 &&
          (d0 === "up" ? q.low <= base.low + 1e-9 : q.high >= base.high - 1e-9)) t6At = j;
      if (pullAt < 0 && (d0 === "up" ? q.low < ref - 1e-9 : q.high > ref + 1e-9)) pullAt = j;
    }
    if (t6At > 0) {
      out.t6_breach_n += 1;
      /* 段终点必须就是这次破坏的前一笔（T6 兜底就是这么切的）。晚于破坏点只有一种来源：
         反向那段不足三笔、被 buildSegmentsFeatureNorm 以「同向并入」拉回本段，
         于是破坏点落在段内。这是 T6（破坏即终结）与「至少三笔才成段」（延伸）打架，
         不作无声吞掉，单列 t6_swallowed_n 计数并留样。 */
      if (t6At < e0) {
        out.breach_before_end_n += 1;
        const tb = String(s.term_by || "");
        if (tb === "t6_extended") out.extension_override_n += 1;
        else if (tb === "open") out.open_ext_n += 1;          // 末段仍在走，破坏点落在已走部分，属未完成段
        else if (tb === "t6_break") out.t6_swallowed_n += 1;
        else out.other_breach_n += 1;
        if (out.samples.length < 8) out.samples.push({ start_date: s.start_date, end_date: s.end_date, dir: d0, breach_pen: t6At, end_pen: e0, term_by: s.term_by || null, norm: s.norm || null });
      }
    }
    if (pullAt > 0 && pullAt < e0) out.penpull_break_n += 1;
    const t = String(s.term_by || "");
    out.by_term[t || "none"] = (out.by_term[t || "none"] || 0) + 1;
    if (!t) out.no_term_label_n += 1;
  }
  out.unexplained_n = out.other_breach_n + out.no_term_label_n;
  return out;
}

/* v1.60.381：笔口径解析。auto = 1/5 分钟用严格旧笔，30 分钟及以上用新笔（讲义：严格笔用于 1/5 分钟，简化笔用于 30 分钟/日线）。
   显式 penMode=strict|new 覆盖 auto；显式 minGap 仍优先，供旧脚本复现。 */
function resolvePenCaliber(opts) {
  const level = String((opts && opts.level) || "");
  const mode0 = (opts && opts.penMode) || "auto";
  const autoStrict = /^1分钟|^5分钟|^1m|^5m/.test(level);
  const mode = mode0 === "strict" || mode0 === "new" ? mode0 : (autoStrict ? "strict" : "new");
  if (mode === "strict") {
    /* v1.60.384 修正：旧版 idxGap=2，等于只要求「顶底分型不重叠」，而分型各占 [c-1,c+1]，
       索引差 2 时两者共用同一根合并 K（底占 b-1..b+1、顶占 b+1..b+3），
       与这里声明的「至少 1 根独立 K」正好矛盾。真实数据实测 5 分钟/1 分钟档
       2210 笔中 444 笔、5488 笔中 1298 笔属共用 K 的假笔（20%~24%）。
       要真的留出 1 根独立合并 K，索引差必须 ≥4（中间才有 b+2 那一根）。 */
    return { mode: "strict", gap: (opts && opts.minGap) || 1, idxGap: 4,
      label: "严格旧笔", rule: "顶底分型之间至少 1 根独立 K（索引差≥4，第 62 课）" };
  }
  return { mode: "new", gap: (opts && opts.minGap) || 3, idxGap: 3,
    label: "新笔", rule: "顶底不共用 K，且最高/最低之间至少 3 根 K" };
}

/* v1.60.629 末根口径对照：把「含末根」与「视末根未收盘（去掉最后一根）」两套判定指纹并排报出。
   只读，不改任何判据；opts.last_bar_audit === false 时整块为 null（调用方可关）。
   实测（8 份真实数据 × cut1/2/3/5/10，tools/_v628_lastbar_ab.js）：末根单根会翻转走势类型/阶段/候选，
   但买区/止损/目标/中枢边界在 cut≤3 内不动——所以这里只把「被这一根改变的那几项」点出来。 */
function lastBarAuditOf(klines, opts, runPrev, live) {
  if (!opts || opts.last_bar_audit === false) return null;
  if (!klines || klines.length < 30) return null;
  const pick = (r, lastClose) => {
    const pv = (r.pivots && r.pivots.length) ? r.pivots[r.pivots.length - 1] : null;
    return {
      trend: (r.structure && r.structure.effective_trend) || null,
      state: (r.structure && r.structure.trend_state) || null,
      stage: (r.position_verdict && r.position_verdict.stage) || null,
      cands: (r.buy_sell_candidates || []).map(function (c) { return c.type; }),
      zg: pv ? pv.ZG : null, zd: pv ? pv.ZD : null,
      pens: (r.pens || []).length, segs: (r.segments || []).length, pivots: (r.pivots || []).length,
      last_close: lastClose
    };
  };
  try {
    const prev = runPrev(klines.slice(0, klines.length - 1));
    const closed = pick(prev, klines[klines.length - 2].close);
    const eq = function (a, b) { return JSON.stringify(a) === JSON.stringify(b); };
    const diff = [];
    if (!eq(live.trend, closed.trend)) diff.push({ field: "走势类型", live: live.trend, closed: closed.trend });
    if (!eq(live.state, closed.state)) diff.push({ field: "走势状态", live: live.state, closed: closed.state });
    if (!eq(live.stage, closed.stage)) diff.push({ field: "所处阶段", live: live.stage, closed: closed.stage });
    if (!eq(live.cands, closed.cands)) diff.push({ field: "买卖点候选", live: live.cands, closed: closed.cands });
    if (!eq(live.zg, closed.zg) || !eq(live.zd, closed.zd)) {
      diff.push({ field: "最后中枢边界", live: [live.zd, live.zg], closed: [closed.zd, closed.zg] });
    }
    if (live.pens !== closed.pens || live.segs !== closed.segs || live.pivots !== closed.pivots) {
      diff.push({ field: "笔/段/中枢数", live: [live.pens, live.segs, live.pivots], closed: [closed.pens, closed.segs, closed.pivots] });
    }
    const dep = diff.length > 0;
    return {
      available: true,
      last_bar_date: klines[klines.length - 1].date,
      prev_bar_date: klines[klines.length - 2].date,
      depends_on_last_bar: dep,
      diff: diff,
      live: live,
      closed: closed,
      note: dep
        ? ("最后一根一换，结论就变（" + diff.map(function (d) { return d.field; }).join("、") +
           "）：这条判定依赖末根未收盘K线，收盘后可能改写；价位（买区/止损/目标）未受影响。")
        : "把最后一根拿走，笔/段/中枢/买卖点/中枢边界全等：这条判定不依赖末根未收盘K线。",
      rule: "口径来源：末根纳入=live（页面默认，与既有一致）；末根排除=closed（视作未收盘）。引擎不改判据，只并报。"
    };
  } catch (e) {
    return { available: false, error: String((e && e.message) || e).slice(0, 160) };
  }
}

function analyze(klines, opts, extra) {
  /* v1.60.80：三种调用形式归一化。此前 analyze klines 的第二参只认对象：
       analyze(k, "日线")            → 字符串被当 opts，meta.level 静默变 ""
       analyze(k, "日线", {lower:d}) → 第三参静默丢弃，次级别根本没传进去
     后者是最坏的一种：调用方以为「已经接了次级别」，实际 lower=undefined，
     rebound_retest 于是退回本级别笔近似，结论看着正常、其实少了一层证据。
     本轮就是因为自己踩了这条（两轮探针都写成三参形式），做出了「周线+日线口径跑不通」
     的假结论——错的是调用方式，不是判据。现在一律归一为对象，非法类型直接抛错，
     宁可当场炸，也不要静默降级。 */
  if (typeof opts === "string") opts = { level: opts };
  else if (opts === null || opts === undefined) opts = {};
  else if (typeof opts !== "object" || Array.isArray(opts)) {
    throw new TypeError("analyze(klines, opts): opts 必须是字符串级别或对象，收到 " + typeof opts);
  }
  if (extra !== undefined && extra !== null) {
    if (typeof extra !== "object" || Array.isArray(extra)) {
      throw new TypeError("analyze(klines, level, opts): 第三参必须是对象，收到 " + typeof extra);
    }
    opts = Object.assign({}, opts, extra);
  }
  const penCal = resolvePenCaliber(opts);
  const minGap = penCal.gap;
  /* v1.60.201 原文口径补充②：原文没给的工程阈值集中到一处，可由页面/调用方覆盖，
     并随结果落盘，不再散落在函数体里。area 比决定背驰门；reenter_closes 决定
     「回抽重新回到中枢」要几根收盘；slow_ratio 只做力度诊断，不改 weakened。 */
  const pageCfg = (typeof window !== "undefined" && window && window.__CHAN_CFG) ? window.__CHAN_CFG : null;
  const cfg = Object.assign({ macd_area_ratio: 0.7, slow_ratio: 0.8, reenter_closes: 3 },
    (pageCfg || {}), (opts.cfg || {}));
  /* v1.60.388 开关直连：opts.pivot_seg_ext_cap=false 关闭「延伸满 9 段即升级」的上限，回到无限延伸做对照 */
  if (opts && opts.pivot_seg_ext_cap !== undefined) cfg.pivot_seg_ext_cap = opts.pivot_seg_ext_cap;
  if (opts && opts.pivotSegExtCap !== undefined && cfg.pivot_seg_ext_cap === undefined) cfg.pivot_seg_ext_cap = opts.pivotSegExtCap;
  const macdRatio = opts.macdRatio || Number(cfg.macd_area_ratio) || 0.7;
  /* v1.60.382：原文允许「跌破一买的最弱二买」，旧 M29 是工程加固。
     默认按原文输出（m29Original !== false）；传 false 可回到旧拦截口径做 A/B 对照。 */
  const m29Original = opts.m29Original !== false;
  const slowRatio = Number(cfg.slow_ratio) || 0.8;
  const extendSegments = opts.extendSegments || 9;
  /* v1.60.196：引擎 API 与页面统一默认原文特征序列。
     v1.60.185 为了不惊动外部脚本，把 API 默认留在并集，结果同一份数据页面 13 段、API 21 段。
     现在默认原文；只有显式 opts.seg_original=false、或测试环境变量 CHAN_SEG_MODE=union
     才走并集对照。页面仍可用 __CHAN_SEG_MODE 覆盖。 */
  const segEnv = (typeof process !== "undefined" && process.env) ? process.env.CHAN_SEG_MODE : null;
  const segOriginal = opts.seg_original === false ? false :
    (opts.seg_original === true ? true :
      (segEnv === "union" ? false :
        !(typeof window !== "undefined" && window && window.__CHAN_SEG_MODE === "union")));
  ACTIVE_SEG_ORIGINAL = segOriginal;
  const { pro, groups, incl } = mergeInclusionWithMap(klines);
  const fractals = findFractals(pro);
  for (const f of fractals) {
    f.raw_start = groups[f.idx][0];
    f.raw_end = groups[f.idx][groups[f.idx].length - 1];
  }
  /* v1.60.363：分型日期先对齐极值日，笔与分型才共用同一套日期 */
  alignFractalDatesToExtreme(fractals, klines);
  const pens = buildPens(pro, fractals, minGap, penCal.idxGap);
  /* v1.60.259：把 R1 笔破坏回退重划的收敛结果暴露出来，页面/审计才能说清「这一笔是重划过的」 */
  const pen_repair = buildPens.lastRepair || null;
  const pen_repaired = pens.filter(p => p.pen_fix === "break_repair").length;
  /* v1.60.363：端点日期对齐极值日（必须在段/中枢/买卖点之前，派生数据才用同一套日期） */
  const fracDateAligned = alignFractalDatesToExtreme(fractals, klines);
  const penDateAligned = attachPenDateDecl(pens, fractals) + alignPenDatesToExtreme(pens, klines);
  const pen_rule3_fix = enforcePenRule3(pens, pro, groups, penCal.idxGap);
  annotatePenConflicts(pens, klines, pro, fractals);
  /* v1.60.400 原文第三规范逐笔复核（顶高必须 > 底高） */
  const pen_rule3_bad_n = annotatePenRule3(pens, klines, pro);
  /* v1.60.465：只测不改——笔延续体检（见 penFollowScan465 注释） */
  const pen_follow = penFollowScan465(pens, pro);
  const pen_rule3_raw_bad_n = annotatePenRule3.rawBarBad || 0;
  // v357.0c：线段主输出回退到三笔重叠（chan_core.build_segments），与 Python 基准同源。
  // v357.0 曾改用并集判据，但 Python 侧的 build_segments_union 并不存在，analyze 一直用
  // 三笔重叠版；App 单方面换成并集后 daily/m5/dowtrend 的段数反而分叉（4vs6、6vs8、3vs2）。
  // 并集版保留为对照字段，不再作主输出。
  /* v1.60.182 主口径：纯特征序列（noT6，不走笔破坏并集）；并集/笔破坏版降为对照 */
  const segments_union = buildSegmentsUnionNorm(pens, { twoCase: opts.seg_two_case === true });
  const segments_union_raw = buildSegmentsUnion(pens);
  const segments_pen3 = buildSegments(pens);
  const segmentsFeature = buildSegmentsFeatureTerminal(pens, opts || {});
  const segmentsFeatureNorm = buildSegmentsFeatureNorm(pens, opts || {});
  const segmentsOriginalOk = segmentsFeatureNorm.length >= 3;
  /* v1.60.604 并集回退改为可关闭（默认保留，供「严格口径」用 opts.seg_union_fallback = false）。
     回退判据依赖「当前总段数」，是个会随数据增长的全局量：同一段历史在前缀（滚到第 50 笔）拿到并集、
     在拿到全量（87 笔）后换成特征序列，等于历史被未来改写。实测 111 份真实数据 × 3 个截断点：
     333 个截断点里 18 个发生口径切换，v603 因此有 26 段被改写（本轮 T6 修正后降到 15 段），
     而同口径下的改写为 0；把回退关掉，段改写即归零（4147 段 / 0 改写）。
     所以「前视审计、回测」这类要求因果的场合一律走严格口径；页面展示保留回退，避免段数骤减。
     段数不足 3 段时回退并集之外，段中枢 0 座 → 既有机制自动回退笔中枢并写明原因（pivotMode/pivotFallback）。 */
  const segUnionFallback = !(opts && opts.seg_union_fallback === false);
  const segments = (segOriginal && (segmentsOriginalOk || !segUnionFallback)) ? segmentsFeatureNorm : segments_union;
  const segments_mode = (segOriginal && (segmentsOriginalOk || !segUnionFallback)) ? "feature_norm(原文)" :
    (segOriginal ? "union(原文口径段数不足3段，回退并集)" : "union(对照)");
  /* v1.60.367 笔中枢延伸口径「双口径并报 + 判定基准单一」：
     同一套引擎里笔中枢有两个延伸口径——
       wick：单笔 high/low 擦到 [ZD,ZG] 即延伸（展示口径，历史结论基线）；
       close_confirm：笔内 ≥3 根收盘落区间才延伸（判定基准，与段中枢同一把尺子）。
     129 只真实标的实测 557 座（wick）对 743 座（close_confirm），差 33.4%；
     wick 口径正是 pen_fallback 背驰基准的上游污染源，所以**凡作判定（背驰回退、区间套、
     买卖点派生）一律走 close_confirm**，wick 只用于展示「次级别中枢」的数量与位置。
     两个数字必须同时可见并标明哪一套在判定，页面不再出现「一个数字两处含义」。 */
  const _penCCOn = !!(opts && (opts.penPivotCloseConfirm === true || opts.pen_pivot_close_confirm === true));
  const _penCCMin = (opts && typeof opts.penPivotMinCloses === "number" && opts.penPivotMinCloses >= 0) ? opts.penPivotMinCloses : 3;
  const _penClosesAll = klines.map(function (k) { return k.close; });
  const pivots = buildPivots(pens, extendSegments, _penCCOn ? {
    closeConfirm: true, minCloses: _penCCMin, closes: _penClosesAll
  } : null);
  /* 判定基准常驻：默认展示口径为 wick 时，另建一份 close_confirm 供对照与判定披露 */
  const pivotsCCmp = _penCCOn ? pivots
    : buildPivots(pens, extendSegments, { closeConfirm: true, minCloses: 3, closes: _penClosesAll });
  annotateLevelBySeg(pivots, segments, extendSegments);   // v1.59.6：并列给出「按线段」的保守档位
  const pivotsSeg = buildPivotsSeg(segments, extendSegments, pens, klines.map(k => k.close), cfg);   // v1.59.8：段中枢（原文口径，线段为构成单位）
  /* v1.59.9 主口径：买卖点/背驰/结构一律按「本级别中枢」算。本级别中枢 = 线段构成，
     所以默认用段中枢；线段不足 3 段（构不出中枢）时回退笔中枢，并标记 pivot_fallback。
     v1.60.0：页面上的「计算口径」开关通过全局 __CHAN_PIVOT_MODE 覆盖默认；opts.pivotMode 优先级更高。 */
  let pivotMode = resolvePivotMode(opts);
  let pivotFallback = false;
  /* v1.60.62 背驰比较基准固化：用**本级别**中枢（段中枢），不是笔中枢。
     依据原文第 24 课 L4421-4428：判背驰要有两段同向趋势 A、C，且「B 的中枢级别比 A、C 里的中枢级别都要大」
     ——比较两侧的中枢是本级别的；段中枢由线段（次级别走势类型）构成，才够本级别，笔中枢属次级别。
     实测（probe_seven）：600733 日线段口径 5.32~5.89 / 笔口径 5.74~6.29；周线 7.68~10.65 / 10.63~11.12；
     HK 日线 476~497.8 / 420.4~484.8——两种口径选中的不是同一座中枢，必须固定段优先。
     段不足时才回退笔，并在 pivot_note 写明回退原因。 */
  let sysPivots = pivotsSeg;
  if (pivotMode === "pen" || pivotsSeg.length === 0) {
    if (pivotMode === "seg") { pivotMode = "pen"; pivotFallback = true; }
    sysPivots = pivots;
  }
  /* v1.60.1 口径体检：写进报告，别人拿到不用回看页面也知道这套结论的底子厚不厚 */
  let pivotNote = "";
  if (pivotFallback) {
    pivotNote = "线段不足 3 段，构不出段中枢，已回退笔中枢（次级别）";
  } else if (pivotMode === "seg" && sysPivots.length < 2) {
    pivotNote = "主口径只有 " + sysPivots.length + " 个段中枢，趋势判断信息不足，建议切笔口径对照";
  }
  const closes = klines.map(k => k.close);
  /* v1.60.201 补充①③：严格中枢审计 + 主口径回退显式化。
     默认仍用段中枢（与历史结论一致）；只有调用方显式 pivotStrict=true / 页面开启
     __CHAN_PIVOT_STRICT 且次级别能切出≥3段走势类型时，才把主口径切到严格中枢。
     无论是否切换，caliber 都会写清 basis / fallback / strict_audit，不再让“近似”
     藏在字段名里。 */
  const strictAudit = buildStrictPivotAudit((opts.lower || null), pens, pivotsSeg, closes);
  /* v1.60.392：没有次级别时不再只说「不可用」，给一套明确降级的可用口径做对照。 */
  const strictAuditFallback = (!strictAudit.available && !opts.lower)
    ? buildSelfPivotFallbackAudit(pens, pivotsSeg) : null;
  const wantStrict = (opts.pivotStrict === true) ||
    (typeof window !== "undefined" && window && window.__CHAN_PIVOT_STRICT === true);
  let strictActive = false;
  if (wantStrict && strictAudit.available && strictAudit.unit_basis === "lower_trend_type" && strictAudit.pivots_n > 0) {
    sysPivots = strictAudit.pivots.map(function (z) {
      return Object.assign({}, z, { kind: "seg", level_offset: 0, count: z.count });
    });
    pivotMode = "strict_lower";
    strictActive = true;
    pivotFallback = false;
    pivotNote = "已切严格中枢：单位=次级别走势类型（" + strictAudit.units_n + " 段），中枢 " + strictAudit.pivots_n + " 座";
  }
  /* v1.60.435 原文「中枢升级」投影：把主口径中枢按「连续三座有重叠」往上合并一层。
     本级别判不出趋势时（笔内背驰），用这一层做「升一级复核」，不再只能提示用户手工切周期。
     只做投影，不改本级别中枢列表与任何既有结论。 */
  const pivotsUpper = buildPivotsUpper(sysPivots, 1);
  /* v1.60.436：再往上合并一层（+2 级）。日线几乎构不出，但分钟级长历史可以，做法与 +1 级完全同一口径。 */
  const pivotsUpper2 = buildPivotsUpper(pivotsUpper, 2);
  const caliber = {
    segment_basis: segments_mode,
    segment_strict: segments_mode === "feature_norm(原文)",
    pivot_basis: strictActive ? "lower_trend_type" : (pivotMode === "seg" ? "segment_proxy" : "pen_proxy"),
    pivot_strict: strictActive,
    pivot_fallback: pivotFallback,
    /* v1.60.259 R7：回退不是「换个算法」，是「级别降一级」。所有由笔中枢得出的背驰/买卖点
       必须在候选上带 level_downgraded，页面要显式告诉用户「这是次级别口径」。 */
    level_basis: pivotFallback ? "pen_fallback(次级别口径)" : (pivotMode === "seg" ? "seg(本级别)" : "pen(次级别)"),
    level_downgraded: !!pivotFallback,
    pivot_note: pivotNote,
    pivots_upper_n: pivotsUpper.length,
    pivots_upper2_n: pivotsUpper2.length,
    strict_audit: strictAudit,
    strict_audit_fallback: strictAuditFallback,
    /* v1.60.394：段中枢关键位时效（ZG/ZD 距现价多少、位置是否已翻转） */
    seg_key_lag: segKeyLagAuditOf(klines, pivotsSeg),
    /* v1.60.395：当下可用关键位（主用箱=最新笔中枢 + 附近箱 + 段箱对照） */
    active_key: activeKeyLevelOf(klines, pivots, pivotsSeg, pens),
    /* v1.60.397：离开段状态（箱后回抽有没有回到中枢里） */
    leave_state: leaveStateOf(klines, pens, pivots.length ? pivots[pivots.length - 1] : null),
    struct_setup: structSetupOf(pens, pivots, 12),
    /* v1.60.400：笔三规范体检（照缠论助手口径清单复核本引擎）+ 七项口径对照 + 末笔突破 */
    pen_rule_audit: Object.assign(penRuleAuditOf(pens, klines, pivots, pivotsSeg, pen_rule3_raw_bad_n),
      { merged_by_rule3: pen_rule3_fix.merged_n, dropped_by_rule3: pen_rule3_fix.dropped_n }),
    spec_matrix: specMatrixOf(),
    last_pen_breakout: lastPenBreakoutOf(pens, klines),
    divergence_basis: "macd_area+zero_axis",
    thresholds: { macd_area_ratio: macdRatio, slow_ratio: slowRatio, reenter_closes: Number(cfg.reenter_closes) || 3 },
    gaps: []
  };
  /* v1.60.249：页面一律显示中文；segments_mode 原字符串只留给判据（segment_strict / indexOf("feature")） */
  const SEG_MODE_ZH = {
    "feature_norm(原文)": "纯特征序列（原文口径）",
    "union(原文口径段数不足3段，回退并集)": "并集（原文口径段数不足 3 段，退回并集）",
    "union(对照)": "并集（对照口径）"
  };
  if (!caliber.segment_strict) caliber.gaps.push("线段口径回退：" + (SEG_MODE_ZH[segments_mode] || segments_mode));
  if (!caliber.pivot_strict) caliber.gaps.push("中枢单位仍为" + (pivotMode === "seg" ? "线段（次级别走势类型的近似）" : "笔（更低一级的近似）") + "；严格中枢见上方审计行");
  caliber.gaps.push("背驰=MACD 面积阈值+黄白线同侧的可操作化判据，原文“力度”无绝对数值");
  const macd = computeMacd(closes);
  /* v1.60.226 本级别背驰口径：主口径中枢是段，就用「完整的段」比力度；
     段中枢不存在时才退回笔口径（并在 caliber 里写明）。笔级结果保留为 divergence_pen 供诊断。 */
  const divSegOn = (pivotMode === "seg") && (pivotsSeg || []).length > 0;
  const vols = klines.map(x => Number(x.volume) || 0);
  const divSegCands = divSegOn ? segDivCandidates(segments, pivotsSeg, pens, macd.hist, macdRatio, macd.dif, macd.dea, closes, vols) : null;
  /* v1.60.237 笔口径诊断的基准必须恒为笔中枢：原实现用 sysPivots（随主口径在段/笔之间切换），
     段口径下等于拿段中枢当笔级中枢用，违反原文「笔中枢属次级别、段中枢才是本级别」，
     同一标的切一次计算口径，笔比笔的结论就跟着变。改为恒用 pivots（笔中枢）。 */
  const divPenCands = iterDivergencePairs(pens, pivots, macd.hist, macdRatio, macd.dif, macd.dea, closes, slowRatio, vols);
  const divCands = divSegOn ? divSegCands : divPenCands;
  /* v1.60.237：段口径候选原本按中枢升序排，findDivergence 取「第一个命中」拿到的会是最旧的一座；
     笔口径的产出顺序是 c 段由新到旧（原文第 24 课：背驰是当下判断）。段口径这里补同一条排序，
     只改交给判决的副本，不改 divergence_candidates 的落盘顺序。 */
  const divSegCandsRecent = divSegOn ? divSegCands.slice().sort(function (a, b) { return b.c_seg - a.c_seg; }) : null;
  let div = findDivergence(pens, sysPivots, macd.hist, macdRatio, macd.dif, macd.dea, closes, slowRatio, divSegCandsRecent);
  /* v1.60.256 R2：主链路背驰的段中枢回退（2026-12-01）
     真实数据实测：pivot_mode=seg 时段中枢普遍只有 1 个（601398/300750/AAPL/601398m30 四个样本
     segPivots 均为 1）。段口径候选 segDivCandidates 在只有一座中枢时生成不出「进入段 vs 离开段」
     配对，findDivergence 返回 null —— 而 null 会一路把买点门控里的 divWeak 判成 false，
     工程集 buy_sell_candidates 于是 10 个真实样本全为空（页面只剩「观察」）。
     原文第 24/27 课：背驰是「围绕中枢」比较前后同向段。一座中枢时盘整背驰本就该能判，
     这里在段口径扫不出、且段中枢不足两座时，退回笔中枢（次级别近似）再判一次，并写明回退原因；
     段口径能判出时不改。 */
  /* v1.60.366 判据同源（P1-2 上半）：笔中枢回退时优先用「收盘确认」口径重算中枢再配对。
     旧版直接拿默认 wick 口径（单笔影线擦到 [ZD,ZG] 即延伸）的笔中枢当背驰基准，
     129 只实测 557 → 743 座（+33.4%），强趋势里回抽的影线会把趋势前半段吞成一座盘整中枢。
     先按「笔内 ≥3 根收盘落区间」重建笔中枢并配对；重建后扫不出背驰才退回 wick，
     所用口径写进 div_pen_extend_rule，候选与页面照实披露。 */
  if (!div && (pivotsSeg || []).length < 2 && divPenCands && divPenCands.length) {
    let divFb = null, fbRule = "wick", fbPivN = (pivots || []).length;
    if (!_penCCOn) {
      const fbPiv = pivotsCCmp;
      if (fbPiv.length) {
        const fbCands = iterDivergencePairs(pens, fbPiv, macd.hist, macdRatio, macd.dif, macd.dea, closes, slowRatio, vols);
        if (fbCands && fbCands.length) {
          divFb = findDivergence(pens, fbPiv, macd.hist, macdRatio, macd.dif, macd.dea, closes, slowRatio,
            fbCands.slice().sort(function (a, b) { return b.c_seg - a.c_seg; }));
          if (divFb) { fbRule = "close_confirm"; fbPivN = fbPiv.length; }
        }
      }
    }
    if (!divFb) {
      divFb = findDivergence(pens, pivots, macd.hist, macdRatio, macd.dif, macd.dea, closes, slowRatio, divPenCands);
    }
    if (divFb) {
      divFb.div_basis = "笔中枢回退（段中枢仅 " + (pivotsSeg || []).length + " 座，段口径扫不出背驰配对）";
      divFb.div_fallback = true;
      divFb.div_pen_extend_rule = fbRule;
      divFb.div_pen_pivots_n = fbPivN;
      div = divFb;
    }
  }
  /* v1.60.18：背驰为空要区分「没有离开段」与「离开段力度不衰减」两种原因。
     原文背驰比较的是离开中枢的段与进入中枢的同向段；最后中枢仍延伸到最新笔时根本不存在离开段。
     v1.60.33：整段逻辑搬进 divGateReason()，使诊断分支可被断言直接覆盖。 */
  const divReason = divGateReason(div, divCands, sysPivots, pens);
  const lastClose = klines[klines.length - 1].close;
  const lower = opts.lower || null;
  const lower2 = opts.lower2 || null;   // v356.0：第三层（5分钟）
  /* v1.60.69 被门拦下的候选（可审计，不进候选列表） */
  const blockedCands = [];
  const cands = buySellCandidates(pens, sysPivots, div, lastClose, macd.dif[macd.dif.length - 1], lower, macd.hist, macdRatio, segments, closes, macd.dif, blockedCands, m29Original, macd.dea[macd.dea.length - 1]);
/* v1.60.414 原文第 7 条①②：盘整背驰 + 向下离开中枢 → 盘整背驰买点候选（镜像给卖侧） */
try {
  const _oscC = pivotLeaveDivCands(pens, sysPivots, divCands, cands);
  _oscC.forEach(function (c) { cands.push(c); });
} catch (e) { /* 震荡背驰候选失败不阻断主链路 */ }
 /* v1.60.60：pivot_idx 指的是「主口径中枢数组」的下标，而主口径随 pivot_mode 在段中枢/笔中枢之间切换。
    只留一个下标，外部无法判断它指 pivots 还是 pivots_seg——601398 日线 pivot_idx=0 指段中枢 [6.86,7.68]，
    而 pivots[0] 是笔中枢 [6.94,7.44]，取错数组就会把候选锚到另一座中枢上。故把口径一并落盘。 */
 for (const c of cands) { if (c.anchor_pivot_idx !== undefined) c.anchor_pivot_kind = pivotMode; }
  /* v1.60.259 R4/R5：量能分层 + 观察态笔语义 + 中枢级别口径 */
  annotateVolumeLayer(cands, pens, segments, vols);
  annotateObsAndLevel(cands, pivotFallback, pivotMode);
  /* v1.60.366 判据同源：候选的背驰口径必须与走势同源，回落笔中枢时改写为「次级别…」 */
  const _divSrc = annotateDivSameSource(cands, div, (pivotsSeg || []).length, (pivots || []).length,
    (div && div.div_pen_extend_rule) || (_penCCOn ? "close_confirm" : "wick"));
  /* v1.60.348 失效价：原文的失效条件是价位（一买低点 / 一买低点 / 中枢 ZG），不是事后状态 */
  annotateFailPrice(cands, pens, sysPivots, lastClose);
  /* v1.60.271 原文级别纠偏（背驰/一类点不得跨级别冒充）：
     div.div_fallback 表示背驰配对退回笔中枢（段中枢不足 2 座），此时「趋势背驰」是【次级别】的趋势背驰，
     不是本级别。旧版只写 div_basis 文字，候选类型仍是「一买候选」，而 pivotFallback 只看段中枢是否为 0 座，
     段中枢恰好 1 座时连 level_downgraded 都不会置位——实测全市场 714 只一买 + 229 只一卖属于这种跨级别冒名。
     这里只给「由该背驰派生的一类点」打降级标（三买/三卖仍按本级别中枢，不动），并给出显示用类型。 */
  if (div && div.div_fallback) {
    for (const c of cands) {
      if (!/^(类)?一[买卖]/.test(String(c.type || ""))) continue;
      c.level_downgraded = true;
      c.level_basis = "pen_fallback(次级别口径)";
      c.level_note = "背驰配对退回笔中枢（段中枢不足 2 座）：该背驰属次级别，本级别按原文不构成趋势背驰，"
        + "此点只能作次级别一类点参考，不当作本级别一买/一卖";
      c.type_display = "次级别" + String(c.type).replace("候选", "") + "（笔中枢回退·非本级别）";
    }
    caliber.level_downgraded = true;
    caliber.level_basis = "pen_fallback(次级别口径)";
    caliber.gaps.push("背驰级别回退：段中枢不足 2 座，背驰按笔中枢（次级别）配对，一类点已标次级别");
  }
  // v356.0 三层区间套：日线每个买卖点候选，都要逐层过 30 分钟、5 分钟。
  // 只有两层都背驰同向才算通过；任何一层数据没覆盖该信号日期，直接标"时间未覆盖"——
  // 拿 2026-11 的分钟数据去确认 2026-04 的信号，是假通过。
  for (const c of cands) {
    if (lower || lower2) {
      const dt = candidateTripleConfirm(lower, lower2, c);
      /* v1.60.239：把该候选自己的背驰段窗口与极值交给三层链路，逐层取「同点」证据 */
      /* v1.60.239：窗口取本级别自己的背驰段（div 的 b/c 笔日期）与极值，
         不再从候选的 lower_evidence 里反查——那里只有「窗口内命中」时才落 self_win，
         一旦该候选的次级别证据落在窗口外，窗口就丢了，三层链路会退化成「无窗口」。 */
      const _v239w = (div && div.b_pen !== null && div.b_pen !== undefined && div.c_pen !== null && div.c_pen !== undefined
        && div.b_pen >= 0 && div.c_pen >= 0 && div.b_pen < pens.length && div.c_pen < pens.length)
        ? [pens[div.b_pen].end_date, pens[div.c_pen].end_date] : null;
      const _v239p = (div && div.c_pen !== null && div.c_pen !== undefined && div.c_pen >= 0 && div.c_pen < pens.length)
        ? (div.dir === "down" ? pens[div.c_pen].low : pens[div.c_pen].high) : null;
      const t = dt || tripleLevelConfirm(lower, lower2, c.dir || "多", c.date, _v239w, _v239p);
      c.triple_confirm = t.status;
      c.confirm_chain = t.chain;
      c.triple_passed = t.passed;
      c.triple_basis = dt ? (dedicatedConfirmOf(c).label + "_dedicated") : "generic_divergence";
    }
  }
  const struct = currentStructure(pens, sysPivots, lastClose, macd.dif[macd.dif.length - 1], macd.dea[macd.dea.length - 1], lower, closes);
  /* v1.60.336 第 43 课表里关系：结构（里）与 MACD（表）并列给出，背离只作警告 */
  struct.surface_inner = surfaceInnerOf(pens, sysPivots, macd);
  /* v1.60.366 判据同源对账：走势结论 vs 背驰口径必须能并排核对 */
  _divSrc.trend = struct.trend || null;
  _divSrc.conflict_n = cands.filter(function (c) {
    return c.div_scope_kind === "trend" && /盘整/.test(String(struct.trend || ""));
  }).length;
  _divSrc.main_pivot_kind = pivotMode;
  _divSrc.same_source = !_divSrc.fallback;
  _divSrc.note = _divSrc.fallback
    ? ("背驰回落笔中枢：走势判据用 " + pivotMode + " 口径 " + _divSrc.main_pivots_n + " 座，背驰用笔中枢 "
       + _divSrc.pen_pivots_n + " 座（延伸口径 " + _divSrc.pen_extend_rule + "）；本级别不构成趋势背驰")
    : (_divSrc.scope_kind === "trend"
      ? ("背驰与走势同源（" + pivotMode + " 口径 " + _divSrc.main_pivots_n + " 座），本级别趋势背驰成立")
      : (_divSrc.scope_kind === "pan"
        ? ("背驰与走势同源（" + pivotMode + " 口径 " + _divSrc.main_pivots_n + " 座），本条是盘整背驰——原文只产二类点，不产一类")
        : "本轮没有背驰配对，同源判定不适用（几何结构仍成立）"));
  struct.pivot_same_source = { main_kind: pivotMode, main_n: _divSrc.main_pivots_n,
    pen_n: _divSrc.pen_pivots_n, same_source: _divSrc.same_source };
  /* v1.60.406 原文第 89 课：一、二类买点只在中阴阶段才有；走势类型一旦确认，只剩三类买卖点。
     所以一/二类候选必须和「中阴状态」对得上：中阴=合法；非中阴=与原文冲突；中阴不可判定=原文前提未验证。
     这里只做对账与降级标注，不改候选生成（改生成等于重塑全部信号基准，需用户裁定）。 */
  struct.bsp_zhongyin_audit = (function () {
    const first2 = { "一买候选": 1, "类一买候选": 1, "二买候选": 1, "类二买候选": 1,
      "一卖候选": 1, "类一卖候选": 1, "二卖候选": 1, "类二卖候选": 1 };
    const state = (struct && struct.mid_yin_state) || "undetermined";
    const items = (cands || []).filter(function (c) { return c && first2[c.type] === 1; });
    const conflicts = [], unverified = [];
    items.forEach(function (c) {
      if (state === "mid_yin") { c.zhongyin_ok = true; return; }
      if (state === "none") {
        c.zhongyin_conflict = true;
        c.zhongyin_note = "原文第 89 课：走势类型已确认后只剩三类买卖点，本点与结构冲突，按观察处理，不作可交易点";
        conflicts.push(c);
      } else {
        c.zhongyin_unverified = true;
        c.zhongyin_note = "中阴状态不可判定（缺次级别走势类型数据），一/二类买点的原文前提未验证，不能当标准点";
        unverified.push(c);
      }
    });
    return { state: state, first2_n: items.length, conflict_n: conflicts.length, unverified_n: unverified.length,
      legal_n: state === "mid_yin" ? items.length : 0,
      types: items.map(function (c) { return c.type; }),
      note: items.length === 0
        ? ("本轮没有一/二类候选；中阴状态=" + state)
        : ("一/二类候选 " + items.length + " 个：中阴合法 " + (state === "mid_yin" ? items.length : 0) +
           "、与「走势已确认」冲突 " + conflicts.length + "、中阴不可判定 " + unverified.length + "（" + state + "）") };
  })();
  /* v1.60.406 caliber 在 struct 之前构造，这里回填 */
  if (caliber) caliber.bsp_zhongyin_audit = struct.bsp_zhongyin_audit;
  /* v1.60.407 原文中阴操作口径（《缠论实战技巧》§3）：中阴=少做/轻仓/等新中枢/不猜方向；非中阴只做三类。 */
  struct.mid_yin_action = struct.mid_yin_state === "mid_yin"
    ? "中阴：轻仓或减仓，等新中枢出来再动手，不猜方向（实战技巧 §3）"
    : (struct.mid_yin_state === "none"
      ? "非中阴：走势类型已确认，只做三类买卖点与中枢震荡买卖点（原文第 89 课）"
      : "中阴不可判定：需补次级别走势类型数据，暂按不可交易处理");
  if (caliber) caliber.mid_yin_action = struct.mid_yin_action;

  /* v1.60.316 中阴双重分析（《缠论实战技巧》§3.3）：中阴必须拿前一段走势作依托，这里只补可核对的指针 */
  struct.mid_yin_anchor = (function () {
    if (!sysPivots || !sysPivots.length) return { ok: false, note: "没有中枢可作依托" };
    const pv = sysPivots[sysPivots.length - 1];
    return { ok: true, pivot_idx: sysPivots.length - 1, kind: pv.kind || "pen", ZG: pv.ZG, ZD: pv.ZD,
      trend: struct.trend || null,
      note: "依托最后中枢 #" + (sysPivots.length - 1) + "（ZG " + pv.ZG + " / ZD " + pv.ZD + "）；前段走势类型=" + (struct.trend || "—")+
        "。原文：中阴要把前一段走势的业力与当下新合力一起看，别只看新段" };
  })();

  /* v1.60.196：特征序列逐段审计（极端包含/缺口）随结构一起输出 */
  struct.feature_sequence_audit = ACTIVE_SEG_ORIGINAL ? auditFeatureSequence(pens, segments) : undefined;
  if (!ACTIVE_SEG_ORIGINAL) delete struct.feature_sequence_audit;
  /* v1.60.175：走势「完成」分档——原文只有两条强证据（本级别背驰 / 反向三类买卖点），
     仅凭「中枢未延伸到最新笔」只能算近似，必须自认（见 finishGrade）。 */
  /* v1.60.177：把中枢/笔/收盘/日期一起交给完成判定——第三条强证据要按收盘取证 */
  const finishInfo = finishGrade(struct, div, cands, { pivots: sysPivots, pens: pens, closes: closes, dates: klines.map(function (k) { return k.date; }), lower: lower });
  struct.finished_grade = finishInfo.grade;
  struct.finish_evidence = finishInfo;
  /* v1.60.187：原文口径完成档（只用背驰/次级别确认的反向三买三卖），辅助的 3 根击穿降级 */
  const finishOrig = finishGradeOriginal(struct, div, cands, { pivots: sysPivots, pens: pens, closes: closes, dates: klines.map(function (k) { return k.date; }), lower: lower });
  const oversold = oversoldMeter(sysPivots, lastClose);
  const lowerWin = lowerWindow(lower, klines, opts && opts.level);
  /* v1.60.366 区间套披露：窗口内几个候选、窗口外几个候选必须分开报。
     旧版只有整段覆盖率，页面看不出「没有一条候选落在次级别窗口内」这件事——
     601398 一卖 2025-08-08 落在 30 分钟窗口（2026-06~2026-12）之前，却只显示「待确认」。 */
  if (lowerWin) {
    const _cw = cands.filter(function (x) {
      const dd = String(x.date || "").slice(0, 10);
      return dd >= lowerWin.from && dd <= lowerWin.to;
    }).length;
    lowerWin.cands_total = cands.length;
    lowerWin.cands_in_window = _cw;
    lowerWin.cands_out_window = cands.length - _cw;
    lowerWin.cands_note = "本轮候选 " + cands.length + " 条：窗口内 " + _cw + " 条（可逐级验证），"
      + "窗口外 " + (cands.length - _cw) + " 条（标「超窗未验证·次级别数据不足」，与「已验证未通过」分开计）";
  }
  const advanced = computeAdvancedMarks(pens, sysPivots, divCands, cands, lower);
  /* v1.60.175 原文定义补全：级别递归（线段→中枢→走势类型递归）、区间套 N 层、
     背驰原文 OR 口径、买卖点原文位置口径（与工程门槛集并列，差集见 buy_sell_raw.dropped）。 */
  const lvRec = levelRecursion(segments);
  /* v1.60.176 级别主口径：opts.levelStandard > 页面全局 __CHAN_LEVEL_STD > 默认 recursion */
  const lvStdChosen = levelStandardResolve(opts);
  const lvStd = levelStandardView(lvRec, pivotsSeg, lvStdChosen);
  const lowers = [];
  if (Array.isArray(opts.lowers)) {
    for (const _lo of opts.lowers) {
      if (!_lo) continue;
      /* v1.60.176：兼容 {label, analysis} 包装；包装被当成 analysis 会让整层 window/背驰判定全空 */
      const _an = (_lo.analysis && (_lo.analysis.pens || _lo.analysis.meta)) ? _lo.analysis : _lo;
      lowers.push({ label: (_lo.label || (_an.meta && _an.meta.level) || ("次级别" + (lowers.length + 1))), analysis: _an });
    }
  }
  if (lower && !lowers.some(function (x) { return x.analysis === lower; })) {
    lowers.push({ label: ((lower.meta && lower.meta.level) || "次级别1"), analysis: lower });
  }
  if (lower2 && !lowers.some(function (x) { return x.analysis === lower2; })) {
    lowers.push({ label: ((lower2.meta && lower2.meta.level) || "次级别2"), analysis: lower2 });
  }
  if (opts.lower3 && !lowers.some(function (x) { return x.analysis === opts.lower3; })) {
    lowers.push({ label: ((opts.lower3.meta && opts.lower3.meta.level) || "次级别3"), analysis: opts.lower3 });
  }
  const selfRange = (div && div.pen_idx !== undefined && div.pen_idx !== null && pens[div.pen_idx])
    ? [round4(pens[div.pen_idx].low), round4(pens[div.pen_idx].high)] : null;
  const selfSpan = (div && div.pen_idx !== undefined && div.pen_idx !== null && pens[div.pen_idx])
    ? [String(pens[div.pen_idx].start_date || "").slice(0, 10), String(pens[div.pen_idx].end_date || "").slice(0, 10)] : null;
  const divRaw = divergenceOriginalCtx(pens, sysPivots, pivots, macd.hist, macd.dif, macd.dea, closes);
  const rawPts = rawBuySellPoints(pens, sysPivots, divRaw, cands);
  /* v1.60.653 第一类买卖点量能档：只加字段、不改任何既有数值。
     依据：60 段 / 4.8 万根真实日线（2021-06~2024-09 熊市 30 段 + 2024-07~2026-12 30 段，30 票），
     一买 125 例、一卖 130 例；两段市场状态结论一致（熊市 67%→79%，近期 77%→83%）。 */
  annotateEnergyTier(rawPts, pens, klines, opts && opts.level);
  /* v1.60.667：成色里的笔根数改用原始 K 线根数（见 refineBuyQuality 注释） */
  refineBuyQuality(rawPts, pens, klines);
  /* v1.60.668：一卖侧的成色原值同样用原始 K 线根数（口径与买侧一致，便于对照统计） */
  refineSellQuality(rawPts, pens, klines);
  /* v1.60.667：成色挂到候选卡的一买候选上（按日期同族匹配）。
     披露行只在「本次没有一买候选」时出现，若不桥接，绝大多数看盘日（有一买候选的那些）
     根本看不到成色——那等于把这一轮做的东西又藏起来了。 */
  (function () {
    const ps = (rawPts && rawPts.points) || [];
    const cs = cands || [];
    if (!ps.length || !cs.length) return;
    const byDate = {};
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i];
      if (p && p.buy_quality) byDate[String(p.date || "").slice(0, 10)] = p.buy_quality;
    }
    for (let i = 0; i < cs.length; i++) {
      const c = cs[i];
      if (!c || c.dir !== "多" || !/一买/.test(String(c.type || ""))) continue;
      if (c.buy_quality) continue;
      const q = byDate[String(c.date || "").slice(0, 10)];
      if (q) c.buy_quality = q;
    }
  })();
  /* 同一档位也要挂到用户能看见的候选集（buy_sell_candidates 来自 cands，raw 点只作审计对照） */
  annotateEnergyTier(cands, pens, klines, opts && opts.level);
  /* v1.60.177 买卖点主口径：默认原文口径（位置判），工程门槛集降为对照 */
  const ptChosen = pointStandardResolve(opts);
  const ptStd = pointStandardView(rawPts, cands, ptChosen);
  /* v1.60.182 讲义七项：笔三项 + 买点四项（只打标，不改主链路） */
  const penModes = coursePenModes(fractals, pro, pens, minGap);
  /* v1.60.665 卡面断层修正：卡面（cards.js）渲染的是 cands（工程候选），而 sell_confirm /
     buy_confirm 是挂在 rawPts.points（原文口径点集）上的 —— 两批不同对象，字段从来没到过卡面。
     661~665 的「双确认 / 卖错嫌疑 / 两根确认 / 两根没跟上」一直只存在于数据里，页面上看不到。
     这里按「一买/一卖 + 日期」把确认字段并进候选，元素就地改、不重建数组（cands 上还挂着 __suppressed / __chain）。 */
  (function () {
    const _k = function (x) {
      const t = String((x && x.type) || '');
      const g = /一买/.test(t) ? '一买' : (/一卖/.test(t) ? '一卖' : '');
      return g ? (g + '|' + String((x && x.date) || '').slice(0, 10)) : '';
    };
    const _src = (rawPts && rawPts.points) || [];
    const _m = {};
    for (const _q of _src) {
      const _kk = _k(_q);
      if (!_kk) continue;
      if (_q.sell_confirm || _q.buy_confirm || _q.sell_quality || _q.sell_vol || _q.buy_cost || _q.buy_grade) _m[_kk] = _q;
    }
    let _n = 0;
    for (const _c of (Array.isArray(cands) ? cands : [])) {
      const _qq = _m[_k(_c)];
      if (!_qq) continue;
      if (!_c.sell_confirm && _qq.sell_confirm) { _c.sell_confirm = _qq.sell_confirm; _n++; }
      if (!_c.buy_confirm && _qq.buy_confirm) { _c.buy_confirm = _qq.buy_confirm; _n++; }
      /* v1.60.668：一卖成色原值同步到候选卡（按「一卖|日期」同族匹配，与 667 买侧同一套桥接思路） */
      if (!_c.sell_quality && _qq.sell_quality) _c.sell_quality = _qq.sell_quality;
      /* v1.60.669：一卖量能档同步到候选卡 */
      if (!_c.sell_vol && _qq.sell_vol) _c.sell_vol = _qq.sell_vol;
      if (!_c.buy_cost && _qq.buy_cost) _c.buy_cost = _qq.buy_cost;
      if (!_c.buy_grade && _qq.buy_grade) _c.buy_grade = _qq.buy_grade;
    }
  })();
  const buyModes = buyPointModes(pens, sysPivots, rawPts, cands, klines, macd, pivots);
  /* v1.60.177 区间套按主口径信号全集逐个跑：一买/二买/三买都给自跨度，
     此前只跑工程门槛集的 16 个点，原文口径 151 个点根本没进区间套检验。 */
  const _sigList = [];
  const _sigSeen = {};
  const _pushSig = function (x) {
    if (!x || !x.type || !x.date) return;
    const k = String(x.type) + "|" + String(x.date).slice(0, 10);
    if (_sigSeen[k]) return;
    _sigSeen[k] = true;
    _sigList.push(x);
  };
  for (const _p of ptStd.points) _pushSig(_p);
  for (const _c of cands) _pushSig(_c);
  const nestPer = _sigList.map(function (c) {
    const _pn = (c.pen !== undefined && c.pen !== null && pens[c.pen]) ? pens[c.pen] : null;
    const _r = _pn ? [round4(_pn.low), round4(_pn.high)] : selfRange;
    const _sp = _pn ? [String(_pn.start_date || "").slice(0, 10), String(_pn.end_date || "").slice(0, 10)] : selfSpan;
    return Object.assign({ type: c.type, date: c.date, dir: (c.dir || "多"), caliber: (c.type && rawPts.points.some(function (q) { return q.type === c.type && String(q.date).slice(0, 10) === String(c.date).slice(0, 10); }) ? "原文口径" : "工程门槛") },
      intervalNesting(lowers, (c.dir || "多"), c.date, _r, _sp));
  });
  const lowLvl = lowestLevelOf(lowers.length ? lowers : (Array.isArray(opts.lowerKlines) ? opts.lowerKlines : []));
  /* v1.60.177：给了 lowerKlines 就走切片实现（原文口径）；只给已算好的 lowers 仍走预计算路径（向后兼容） */
  const _lkIn = (Array.isArray(opts.lowerKlines) ? opts.lowerKlines.filter(function (x) {
    return x && Array.isArray(x.klines) && x.klines.length > 40; }) : []);
  let nestSliced = null;
  if (_lkIn.length) {
    nestSliced = _sigList.map(function (c) {
      const _pn = (c.pen !== undefined && c.pen !== null && pens[c.pen]) ? pens[c.pen] : null;
      const _tx = trendStartDateOf(pens, sysPivots, c.date);
      let _r = (c.selfRange || (_pn ? [round4(_pn.low), round4(_pn.high)] : null));
      let _sp = (c.selfSpan || (_pn ? [(_tx || String(_pn.start_date || "").slice(0, 10)), String(c.date || _pn.end_date || "").slice(0, 10)] : null));
      /* v1.60.179：没有笔的观察类候选（如「三买观察」）此前拿不到跨度 → 首层直接 no_self_span 静默失败。
         原文要求的是「信号所在走势的背驰段」，没有笔就取走势起点→信号日，并用该窗口的真实价格带当区间。 */
      if (!_sp && _tx && c.date) _sp = [String(_tx).slice(0, 10), String(c.date).slice(0, 10)];
      if (!_r && _sp) {
        const _sl0 = sliceKlinesBySpan(klines, _sp);
        if (_sl0.length) {
          let _lo = Infinity, _hi = -Infinity;
          for (const _b of _sl0) { if (_b.low < _lo) _lo = _b.low; if (_b.high > _hi) _hi = _b.high; }
          if (isFinite(_lo) && isFinite(_hi)) _r = [round4(_lo), round4(_hi)];
        }
      }
      _r = _r || selfRange;
      _sp = _sp || selfSpan;
      return Object.assign({ type: c.type, date: c.date, dir: (c.dir || "多"), caliber: c.caliber || "原文口径" },
        intervalNestingSliced(_r, _sp, c.date, (c.dir || "多"), _lkIn, 3, segOriginal));
    });
  }
  const _nestUse = nestSliced || nestPer;
  /* v1.60.24 第 29 课：背驰成立就给演化分类；没有成立背驰时，退一步用最近一对「力度已衰减」的候选做结构预演（页面明确标注非信号） */
  let divAfter = divergenceAftermath(pens, sysPivots, div, false, lower);
  if (!divAfter && divCands.length) {
    /* 无成立背驰时，取「通过门数最多」的一对做结构预演（页面明确标注非信号）。
       同分取后者=更靠近当下的候选。 */
    let best = null, bestScore = -1;
    for (const c of divCands) {
      if (c.c_pen < pens.length - 25) continue;   // 只演练近 25 笔内的结构，避免拿两年前的背驰当"当下"
      let sc = 0;
      if (c.leaving) sc += 1;
      if (c.strong_leaving || c.eff_leaving) sc += 1;
      if (c.weakened) sc += 2;
      if (c.same_side) sc += 1;
      if (c.dif_side) sc += 1;
      if (sc >= bestScore) { bestScore = sc; best = c; }
    }
    if (best) divAfter = divergenceAftermath(pens, sysPivots, best, true, lower);
  }
  /* v1.60.26 第 29 课抄底第二步：一看有没有一买/一卖，二看反弹第 1 波回不回中枢，三看突破后第一次回试站不站得住 */
  let reboundPlan = reboundRetestPlan(pens, sysPivots, div, lower, false, klines);
  if (!reboundPlan && divAfter && divAfter.preview && divAfter.pen_idx !== null && divAfter.pen_idx !== undefined) {
    /* 没有成立背驰时，跟着 aftermath 的预演候选走（同一对），页面标「非信号」，只是把操作链演示出来 */
    let seed = null;
    for (const c of divCands) {
      if (c.c_pen === divAfter.pen_idx) { seed = c; break; }
    }
    if (seed) reboundPlan = reboundRetestPlan(pens, sysPivots, seed, lower, true, klines);
  }
  /* v1.60.136：单位自证。折算窗口建立在「一天几根」的推断上，推断一错，20 日就错 5 倍/8 倍。
     所以先验标签与数据是否互相印证；不印证或当日根数不稳时，撤掉折算结论而不是照算。
     坑：必须放在预演分支之后——预演会重新造一个 plan，放在前面会被覆盖掉。 */
  if (reboundPlan) {
    const ua = perDayAudit(klines, opts && opts.level);
    reboundPlan.unit_audit = ua;
    if (!ua.reliable) {
      reboundPlan.path20d = null;
      reboundPlan.horizonD = null;
      if (reboundPlan.odds_lite) {
        reboundPlan.odds_lite.cross_d = null;
        reboundPlan.odds_lite.pct_caliber_d = null;
      }
    }
  }
  /* v1.60.316 §九 陷阱3：买卖点跨级别误用只做提示，不改 actionability */
  (cands || []).forEach(function (c) {
    const basis = c.anchor_pivot_kind || c.pivot_level_basis || null;
    if (basis && pivotMode && basis !== pivotMode) {
      c.level_caution = "本信号锚在" + (basis === "pen" ? "笔中枢" : "段中枢") + "，当前主口径是" +
        (pivotMode === "pen" ? "笔中枢" : "段中枢") + "：级别不同源，别把次级信号当本级满仓的理由";
    } else { c.level_caution = null; }
  });
  const exitPlan = reboundPlan ? divergenceExitCheck(reboundPlan, lower, divCands, pens) : null;
  /* v1.60.92：divergenceExitCheck 有多条早退路径，不带 extension_struct 的返回会让下游读到
     undefined（与「没有次级别数据」的 null 长得不一样，对账时表现为 JS 缺键 / PY=None）。
     这里统一补键，值取 derive 上的结构判定。 */
  if (exitPlan && !("extension_struct" in exitPlan)) {
    exitPlan.extension_struct = (reboundPlan && reboundPlan.extension_struct !== undefined)
      ? reboundPlan.extension_struct : null;
  }
  /* v1.60.29 第29课 ②的级别门：盘整中枢级别必须大于原趋势中枢，用中枢扩张作客观证据 */
  if (divAfter) {
    const lvGate = aftermathLevelGate(sysPivots, divAfter);
    if (lvGate) divAfter.level_gate = lvGate;
    /* v1.60.56：级别门不通过时不许把带级别限定的结论留着不管——追加判定，页面与候选都能看到矛盾 */
    if (lvGate && lvGate.applicable && lvGate.ok === false) {
      divAfter.level_blocked = true;
      divAfter.kind_label = (divAfter.kind_label || "") + "（级别门不通过：" + lvGate.short + "）";
    } else if (lvGate && lvGate.applicable && lvGate.ok === null && divAfter.kind === 1) {
      divAfter.kind_label = (divAfter.kind_label || "") + "（原文断言将扩成更大级别，扩展待确认）";
    }
  }
  // v357.0 课程判据（默认开：分析页要直接消费；opts.courseMarks=false 可关，用于口径对比）
  let courseMarks = null;
  if (opts.courseMarks !== false) {
    const recs = terminalWith3Bars(klines, pens);
    const scores = scoreFractals(pro, fractals, pens, macd.hist);
    const conf = recs.filter(r => r.break && r.break.confirmed);
    const term = recs.filter(r => r.terminal);
    let lastBreak = null;
    for (let i = recs.length - 1; i >= 0; i--)
      if (recs[i].break && recs[i].break.confirmed) { lastBreak = recs[i]; break; }
    if (lastBreak === null)
      for (let i = recs.length - 1; i >= 0; i--)
        if (recs[i].break) { lastBreak = recs[i]; break; }
    const ops = scores.filter(s => s.operable);
    courseMarks = {
      enabled: true,
      terminal_3bars: {
        records: recs,
        summary: {
          breaks_confirmed: conf.length, terminals: term.length,
          last_break: lastBreak, terminal_idx: term.map(r => r.pen_idx)
        }
      },
      fractal_scores: {
        records: scores,
        summary: {
          total: scores.length, operable: ops.length,
          last_operable: ops.length ? ops[ops.length - 1] : null,
          distribution: {
            gt50: ops.length,
            "30to50": scores.filter(s => s.score !== null && s.score > 30 && s.score <= 50).length,
            lt30: scores.filter(s => s.score !== null && s.score <= 30).length
          }
        }
      },
      rule_source: "references/chan-course-judgments.md"
    };
  }
  /* v1.60.157：原文口径补齐（缺口成中枢 / 两分解 / 递归级别 / 几何力度） */
  const gapScan = gapPivotScan(klines);
  const altDec = altDecompositions(pivots);
  const lvChain = pivotLevelChain(pivots);
  const geoCmp = geoWeakening(segments);
  /* 递归级别以走势类型为单位（中枢单位恒不触发，见 levelChainFromTrends 注释） */
  const lvTrend = levelChainFromTrends((struct && struct.trend_history) || [], pens);
  const segDec = segDecompositions([segments, segments_union, segments_pen3, segmentsFeature],
    segments_mode.indexOf("feature") === 0
      ? ["feature_norm(原文主)", "union(对照)", "pen3(三笔)", "feature_terminal"]
      : ["union_norm(主)", "union", "pen3(三笔)", "feature_terminal"]);
  /* v1.60.158：第二/第三套完整中枢序列（换枢轴起点重算，不只换标签） */
  const altSeqs = altPivotSequences(pens, closes, extendSegments, (opts && opts.level) || "", [1, 2]);
  const altSeqOk = altSeqs.filter(function (x) { return x.ok; });
  const altDiff = altSeqOk.length ? pivotSequenceDiff(sysPivots, altSeqOk[0].pivots) : { comparable: false, reason: "第二套分解不可用" };
  const altSens = altSensitivity(cands, altSeqOk);
  const altRescan = altBuySellRescan({ pens: pens, segments: segments, closes: closes, div: div,
    lastClose: lastClose, difLast: macd.dif[macd.dif.length - 1], lower: lower, hist: macd.hist,
    macdRatio: macdRatio, difArr: macd.dif, extendSegments: extendSegments }, [1, 2]);
  const altPoints = altPointDiff(cands, altRescan);
  const altRescanRe = altBuySellRescan({ pens: pens, segments: segments, closes: closes, divMode: "recompute",
    hist: macd.hist, macdRatio: macdRatio, difArr: macd.dif, dea: macd.dea, lastClose: lastClose,
    difLast: macd.dif[macd.dif.length - 1], lower: lower, extendSegments: extendSegments }, [1, 2]);
  const altPointsRe = altPointDiff(cands, altRescanRe);
  /* v1.60.378：覆盖审计必须在候选三态补齐之后算，否则「窗口外」的候选还带着旧的
     「低级别未确认 / 次级别背驰不成立」文案，审计会把它记成误标。见下方循环。 */
  /* v1.60.163：一买/一卖等候选的 date 在下方（4521/4529 附近）才补齐，故三态标注放在这里，
     不能放在 lower_confirm 那个循环里——否则拿空日期判成「无覆盖」。 */
  for (const c of cands) {
    const _lv = lowerVerifyState(c, lower);
    c.lower_state = _lv.state;
    c.lower_coverage_state = _lv.coverage;
    c.lower_fail_kind = _lv.fail_kind || null;
    /* v1.60.378：候选日期落在次级别窗口外时，引擎并没有「验过」它。
       旧文案可能沿用「低级别未确认」甚至「次级别背驰不成立」，读起来像拿到了反证；
       这里统一改成「未验证」并保留原话，覆盖审计才不会再记误标。 */
    if (_lv.coverage === "before" || _lv.coverage === "after") {
      if (c.lower_confirm !== undefined) c.lower_confirm_raw = c.lower_confirm;
      c.lower_confirm = (_lv.coverage === "before")
        ? "低级别未验证（候选早于次级别数据窗口）"
        : "低级别未验证（候选晚于次级别数据窗口）";
      if (c.lower_evidence && c.lower_evidence.passed === true) {
        c.lower_evidence_passed_raw = true;
        c.lower_evidence.passed = false;
      }
      if (c.lower_evidence && c.lower_evidence.reason
          && String(c.lower_evidence.reason).indexOf("次级别背驰不成立") >= 0) {
        c.lower_evidence_reason_raw = c.lower_evidence.reason;
        c.lower_evidence.reason = "候选日期不在次级别数据窗口内，未验证（没有拿到反证）";
      }
    }
    /* v1.60.170：把三态翻成「能不能当独立入场依据」——三态只是证据状态，不落到动作上等于没判。
       confirmed      → tradeable（次级别同向背驰且时间落窗）
       failed(opposed)→ downgraded_opposed（次级别给了反证，最该压）
       failed(nodiv)  → downgraded_nodiv（次级别无背驰，等于没有证据支撑）
       failed(time_missed) → downgraded_time（同向但时间错位）
       unverified     → data_gap（数据没覆盖，不许当通过也不许当否决）
       not_applicable → no_lower（本次分析没接次级别） */
    /* v1.60.193：类型带「观察」的还没有点，不能挂「降级」——降级意味着有一个点被次级别否掉；
       观察只是结构未走完。先把原判据算出来存 actionability_raw，再把行动级统一落 watch，
       这样既不丢「有反证/无背驰/数据缺口」的证据，也不再让观察态冒充可交易或降级。 */
    var _act;
    if (_lv.state === "confirmed") _act = "tradeable";
    else if (_lv.state === "failed") {
      _act = (_lv.fail_kind === "opposed") ? "downgraded_opposed"
        : (_lv.fail_kind === "time_missed") ? "downgraded_time" : "downgraded_nodiv";
    } else if (_lv.state === "pending") _act = "pending_confirmation";
    else if (_lv.state === "unverified") _act = "data_gap";
    else _act = "no_lower";
    if (/观察/.test(c.type)) {
      c.actionability_raw = _act;
      c.actionability = "watch";
    } else {
      c.actionability = _act;
    }
  }
  /* v1.60.378：三态与窗口外文案已归一，再做覆盖审计，mislabeled 才反映真实误标而不是历史文案残留。 */
  const lowerCover = lowerCoverage(cands, lower, altPoints);
  /* v1.60.164：可验证比例——主级别有多少根 K 线真的落在次级别窗口内。
     这一版查「零确认」到底是判据太严还是样本太短，先得把「能验的比例」摆出来。 */
  var _coverInfo = { total: klines.length, inWin: 0, has: false };
  if (lower && lower.meta && lower.meta.range && lower.meta.range.length >= 2) {
    _coverInfo.has = true;
    var _wf = String(lower.meta.range[0]), _wt = String(lower.meta.range[1]);
    for (const k of klines) {
      var _kd = String(k.date || "");
      if (_kd >= _wf && _kd <= _wt) _coverInfo.inWin++;
    }
  }
  /* v1.60.165：同一批候选换分解后，次级别三态会不会翻 */
  const altLower = altLowerVerify(cands, altRescan, "shift").concat(altLowerVerify(cands, altRescanRe, "recompute"));
  /* v1.60.166：配对率的分母必须是「次级别覆盖得到的主口径候选」，不是候选总数 */
  const altPair = altPairAudit(cands, altRescan, "shift").concat(altPairAudit(cands, altRescanRe, "recompute"));
  /* v1.60.169「零确认」的根因诊断（failed 三态 + 次级别轴上最近笔） */
  const lowerDiag = lowerDiagnose(cands, lower);
  /* v1.60.170：三态落到「能不能当入场依据」上 */
  const sigGrade = signalGrade(cands);
  /* v1.60.168：换结合律（起始偏移 / 构成段数 / 延伸上限）会不会换出不同的中枢 */
  const altGroup = altPivotGrouping(segments, pens, closes, (pivotMode === "seg") ? {
    on: true, pens: pens, div: div, lastClose: lastClose,
    difLast: macd.dif[macd.dif.length - 1], lower: lower, hist: macd.hist,
    macdRatio: macdRatio, segments: segments, closes: closes, dif: macd.dif, dea: macd.dea
  } : null);
  /* v1.60.167：类型变 / 消失到底是结构换了还是标签抖动 */
  const labelAudit = labelDiffAudit(cands, altRescan, "shift").concat(labelDiffAudit(cands, altRescanRe, "recompute"));
  const lowerVer = lowerVerifySummary(cands, _coverInfo);
  /* v1.60.127 只算一次：fractal_quality 与 scope 共用同一份打分结果 */
  const fqList = fractals.map((f, k) => {
    const _o = scoreFractalAt(pro, f, k, fractals, pens, divCands, groups);
    /* v1.60.316：笔端点分型同时算强度三档（参考文档 §二），只打标 */
    if (_o && _o.is_pen_end) _o.strength = fractalStrengthAt(pro, f);
    return _o;
  });
  /* v1.60.258 R1：候选价与日期同源校正（只改日期，不改价与判定） */
  annotateCandDates(cands, pens, klines, segments);
  /* v1.60.316：触发位分型质量（§七 条件3），只挂披露字段 */
  attachTriggerFractal(cands, pens, fqList, pro);
  /* v1.60.260 教材补遗：只读既有结构，算出「原文未定义口径」的对照值。
     放在候选日期校正之后，保证 bs 审计用的是最终候选。 */
  const canonSupp = supplementCanon({
    klines: klines, pro: pro, groups: groups, incl: incl, fractals: fractals,
    pens: pens, segments: segments, pivots: pivots, pivotsSeg: pivotsSeg, sysPivots: sysPivots,
    macd: macd, div: div, divs: divCands, cands: cands, minGap: minGap, pivotFallback: pivotFallback,
    zeroCap: Number(cfg.zero_pull_ratio) || 0.2
  });

  /* v1.60.280 三层结论对账（只增诊断，不改任何现有判据/候选）：
     结构层(currentStructure)、原文背驰层(divergenceOriginal)、买卖点层(buySellCandidates)
     各自独立计算。实测强趋势里会出现「结构已确认突破 / 背驰层有 hits，但候选层为空」，
     且 suppressed/blocked 也为空——信号不是被合规门拦下，而是没被消费。这里把这种
     断链显式落成诊断条目，供页面提示与回归，不向 buy_sell_candidates 注入操作信号。 */
  const layerConsistency = (function () {
    const issues = [];
    const candDirs = {};
    for (const _c of cands) { const _d = _c.dir || "多"; candDirs[_d] = (candDirs[_d] || 0) + 1; }
    const lastZ = sysPivots.length ? sysPivots[sysPivots.length - 1] : null;
    /* ① 结构层已确认方向突破，但该方向没有任何候选/观察 */
    if (struct && struct.breakout_confirmed && (struct.breakout_dir === "up" || struct.breakout_dir === "down")) {
      const want = struct.breakout_dir === "up" ? "多" : "空";
      if (!candDirs[want] && lastZ) {
        issues.push({
          code: "BREAKOUT_NO_CANDIDATE",
          layer_struct: { breakout_dir: struct.breakout_dir, trend_state: struct.trend_state, ZD: lastZ.ZD, ZG: lastZ.ZG },
          layer_candidates: { count: cands.length, dirs: candDirs, suppressed: (cands.__suppressed || []).length, blocked: blockedCands.length },
          note: "结构层已确认向" + (want === "多" ? "上" : "下") + "突破（离开最后中枢后未回抽），但买卖点层无任何" + want + "方向候选，"
            + "且无被抑制/拦截记录：突破结论未被买卖点层消费。按原文三类点尚需回抽/反抽确认，此处仅提示断链，不生成操作信号。"
        });
      }
    }
    /* ② 原文背驰层扫到趋势背驰对，但候选层该方向为空（含一买/一卖未确认的情形也要可见） */
    const divHits = divRaw && typeof divRaw.hits === "number" ? divRaw.hits : 0;
    const divTrend = divRaw && typeof divRaw.trend_n === "number" ? divRaw.trend_n : 0;
    if (divHits > 0) {
      /* 方向归一化：背驰对用 up/down（英文），候选层用 多/空（中文），统一到中文再比对 */
      const normDir = function (d) {
        if (d === "up" || d === "多") return "多";
        if (d === "down" || d === "空") return "空";
        return null;
      };
      const pairDirs = {};
      for (const _p of (divRaw.pairs || [])) {
        const _pd = normDir(_p && (_p.dir || _p.direction));
        if (_pd) pairDirs[_pd] = (pairDirs[_pd] || 0) + 1;
      }
      Object.keys(pairDirs).forEach(function (pd) {
        if (!candDirs[pd]) {
          issues.push({
            code: "DIVERGENCE_NO_CANDIDATE",
            layer_divergence: { hits: divHits, trend_n: divTrend, dir: pd, basis: divRaw.basis || null, fallback: !!divRaw.fallback, seg_pivots: (pivotsSeg || []).length },
            layer_candidates: { count: cands.length, dirs: candDirs },
            note: "原文背驰层扫到 " + pd + " 方向背驰对（hits=" + divHits + "，trend_n=" + divTrend + "），"
              + "但买卖点层无 " + pd + " 方向候选：背驰结论未被消费（可能在等次级别/分型确认）。仅提示断链。"
          });
        }
      });
    }
    return {
      consistent: issues.length === 0,
      issue_count: issues.length,
      issues: issues,
      layer_summary: {
        struct_breakout: struct ? { dir: struct.breakout_dir || null, confirmed: !!struct.breakout_confirmed } : null,
        divergence_original: { hits: divHits, trend_n: divTrend, basis: divRaw ? (divRaw.basis || null) : null, fallback: divRaw ? !!divRaw.fallback : false },
        candidates: { count: cands.length, dirs: candDirs }
      }
    };
  })();

  /* v1.60.280 进行中（未确认）笔：序列末端最后一个分型之后若价格继续同向延伸，
     存在一笔正在走、但因右侧缺确认 K 而不进正式 pens。正式笔/段/中枢/买卖点不消费它，
     仅作为风控可见的“进行中”信息输出（confirmed:false），解决强趋势末端买卖点系统性滞后、
     页面无任何当下方向提示的问题。 */
  const formingPen = (function () {
    if (!pens.length || !pro.length || !groups || !groups.length) return null;
    const lastPen = pens[pens.length - 1];
    const lastFxIdx = lastPen.end_idx;                 /* 末端已确认分型在合并K线(pro)上的下标 */
    /* 分型那组合并K覆盖到的最后一根【原始】K线索引；其后若还有原始K线，说明分型后仍有新行情 */
    const fxGroup = groups[lastFxIdx] || [lastFxIdx];
    const lastRawInFx = fxGroup[fxGroup.length - 1];
    if (lastRawInFx >= klines.length - 1) return null; /* 分型已到最新K线，无进行中笔 */
    const afterTop = (lastPen.dir === "up");           /* 上一笔结束于顶 → 进行中方向向下 */
    const fdir = afterTop ? "down" : "up";
    const anchor = afterTop ? pro[lastFxIdx].high : pro[lastFxIdx].low;
    let extreme = null, extremeDate = null;
    for (let r = lastRawInFx + 1; r < klines.length; r++) {
      const k = klines[r];
      if (!k) continue;
      if (fdir === "down") {
        if (extreme === null || k.low < extreme) { extreme = k.low; extremeDate = k.date; }
      } else {
        if (extreme === null || k.high > extreme) { extreme = k.high; extremeDate = k.date; }
      }
    }
    /* 必须确有同向越过分型极值的延伸，避免把噪声当进行中笔 */
    const extendsEnough = fdir === "down" ? (extreme < anchor - 1e-9) : (extreme > anchor + 1e-9);
    if (extreme === null || !extendsEnough) return null;
    return {
      confirmed: false,
      dir: fdir,
      start_date: lastPen.end_date,
      start_price: round4(anchor),
      extreme_price: round4(extreme),
      extreme_date: extremeDate,
      last_close: round4(lastClose == null ? klines[klines.length - 1].close : lastClose),
      basis: "末端分型后出现 " + (klines.length - 1 - lastRawInFx) + " 根同向延伸但右侧尚缺确认K，未进正式笔；仅供风控，不参与段/中枢/背驰/买卖点"
    };
  })();

  const skillContract = buildSkillContract({
    caliber: caliber, struct: struct, pens: pens, segments: segments, pivots: sysPivots,
    cands: cands, lowers: lowers, divCands: divCands, level: opts.level,
    fractals: fractals, pro: pro
  });

  /* v1.60.629 末根口径双报（外部证据：StructGuideTDX 的「模式 0宽松 1严格，+2强制排除末根，+4强制纳入末根」位掩码，
     ChanDaoSoft 的「合规线段（至少 3 笔、笔数奇数、端点为区间极值）」与「笔 / 新笔」双档——后两项本引擎已在
     v1.60.225/259/12823 处实现且实测更细，唯一没有的是「末根纳入/排除」的显式口径。）
     实测依据（tools/_v628_lastbar_ab.js，8 份真实数据 × 截断 1/2/3/5/10 根）：
       · 只差最后一根：8 只里 2 只的走势类型/阶段/买卖点候选翻转（sh600519 日线 盘整↔盘整向上突破、三买观察消失；
         sh601398 30 分钟 所处阶段 inside_box↔leave_forming 来回跳）；
       · 买区/止损/目标/中枢边界在 cut≤3 内一根不动，cut5 起才可能变。
     所以这里不改任何既有判据，只把「含末根」与「视末根未收盘（去末根）」两种口径的判定指纹同时报出，
     并标出哪几项被这一根改变，供页面在结论旁直接说明「这条结论依赖未收盘的那一根」。 */
  const __positionVerdict = positionVerdictOf(
    activeKeyLevelOf(klines, pivots, pivotsSeg, pens),
    leaveStateOf(klines, pens, pivots.length ? pivots[pivots.length - 1] : null),
    penBspScanOf(pens));
  const __lastBarAudit = lastBarAuditOf(klines, opts, function (slice) {
    const keep = ACTIVE_SEG_ORIGINAL;
    try {
      const r = analyze(slice, Object.assign({}, opts, { last_bar_audit: false }));
      ACTIVE_SEG_ORIGINAL = keep;
      return r;
    } finally { ACTIVE_SEG_ORIGINAL = keep; }
  }, {
    trend: struct && struct.effective_trend,
    state: struct && struct.trend_state,
    stage: __positionVerdict && __positionVerdict.stage,
    cands: (cands || []).map(function (c) { return c.type; }),
    zg: pivots.length ? pivots[pivots.length - 1].ZG : null,
    zd: pivots.length ? pivots[pivots.length - 1].ZD : null,
    pens: pens.length, segs: segments.length, pivots: pivots.length,
    lastClose: klines.length ? klines[klines.length - 1].close : null
  });

  /* v1.60.631：原文「数据口径」硬规则——meta 必须能回答「这份数据从哪来、有没有复权」。
     原实现只把 source/adjust 放在 data_health（结论侧），meta 层缺键，下游与契约对不上（A15 22/22 缺失）。
     这里提成一份共用取值，meta 与 data_health 同源；取不到就如实写 null，绝不按源名推断复权。 */
  const __dataSrc = (function () {
    const ls = (typeof window !== "undefined" && window.__LSRC) ? window.__LSRC[opts.level] : null;
    const k = (typeof window !== "undefined" && window.__KSRC) ? window.__KSRC : null;
    const ka = (typeof window !== "undefined" && window.__KADJ) ? window.__KADJ : null;
    return { source: opts.data_source || (ls && ls.src) || k || null,
      adjust: opts.adjust || (ls && ls.adj) || ka || null, today: opts.today || null, level: opts.level || null };
  })();

  return {
    meta: { stock: opts.stock || "", code: opts.code || "", level: opts.level || "",
      range: [klines[0].date, klines[klines.length - 1].date],
      kline_count: klines.length, processed_count: pro.length,
      min_gap: minGap, pen_mode: penCal.mode, pen_mode_label: penCal.label,
      data_source: __dataSrc.source, adjust: __dataSrc.adjust,
      data_source_note: __dataSrc.source ? null : "未回传：本次 analyze 未拿到数据来源，页面导入/在线拉取时登记",
      m29_original: m29Original,
      pen_rule: penCal.rule, last_close: round4(lastClose) },
    /* v1.60.337 数据体检：结论之前的「这份数据够不够」，只读不改判定。
       数据源/复权由页面按级别登记在 window.__LSRC[级别]（多级别联立时每级各自一份），
       取不到就如实写「未回传」，不拿主级别的来源去顶别的级别。 */
    data_health: dataHealthOf(klines, pro, pens, sysPivots, __dataSrc),
    fractals: fractals.map(f => ({ idx: f.idx, type: f.type, high: f.high, low: f.low, date: f.date })),
    /* v1.60.127 分型质量：讲义打分表搬进主链路（只打标，不改买卖点）。divCands 在下方才算出，
       所以这里用即时计算的候选快照——两者共用 iterDivergencePairs，口径一致。 */
    fractal_quality: fqList,
    fractal_quality_scope: fractalQualityScope(fqList),
    bsp_trigger_quality: bspTriggerSummary(cands),
    /* v1.60.316 建仓仓位分档（参考文档 §4），只给活买点，观察态/卖点/失效一律 0 成 */
    /* v1.60.316 §八 精度复核清单 10 项（只读读数） */
    /* v1.60.316 酒田 K 线形态（参考文档 43 式，辅助披露） */
    sakata: sakataOf(klines, sysPivots),
    precision_checklist: precisionChecklistOf({ pro: pro, fractals: fractals, pens: pens, segments: segments,
      pivots: sysPivots, divCands: divCands, divPenCands: divPenCands, cands: cands }),
    /* v1.60.316 §六 背驰强度三档（文档口径，反转率不采用） */
    div_strength_scope: (function () {
      const arr = divPenCands || [];
      const cnt = { "强": 0, "中": 0, "弱": 0 };
      arr.forEach(function (c) { const r = divStrengthOf(c); c.strength_tier = r.tier; c.strength_n = r.indicator_n; c.strength_caliber = r.caliber; cnt[r.tier]++; });
      return { n: arr.length, strong: cnt["强"], mid: cnt["中"], weak: cnt["弱"], caliber: CALIBER_DIVSTR };
    })(),
    position_plan: (function () {
      const pl = positionPlanOf(cands, (opts && opts.level) || "",
        (macd && macd.dif && macd.dif.length) ? macd.dif[macd.dif.length - 1] : null,
        (macd && macd.dea && macd.dea.length) ? macd.dea[macd.dea.length - 1] : null);
      pl.level_expectancy = levelExpectancy470((opts && opts.level) || "");
      return pl;
    })(),
    /* v1.60.470：本级别历史期望（130 份真实样本口径），只披露、不改档位 */
    level_expectancy: levelExpectancy470((opts && opts.level) || ""),
    pens: pens,
    pen_repair: pen_repair,
    pen_follow: pen_follow,
    /* v1.60.384：笔间隔实测审计（规则 vs 实现）与线段有效破坏归属审计，全部随结果落盘 */
    pen_gap_audit: penGapAuditOf(pens, penCal),
    /* v1.60.260：教材补遗计算结果 + 知识库条数（知识库全文见 CANON_SUPPLEMENT） */
    canon_supp: canonSupp,
    canon_lib_n: CANON_SUPPLEMENT.length,
    pen_repaired: pen_repaired,
    segments: segments,
    seg_break_audit: segBreakAuditOf(segments, pens),
    pivot_span_audit: pivotSpanAuditOf(klines, pivotsSeg, pens),
    /* v1.60.387 双口径定位对照（段中枢沿 vs 箱内最后一小座笔中枢沿），不改判据只并列 */
    locate_dual: dualLocateOf(klines, pivotsSeg, pens, cands, cfg),
    /* v1.60.388 原文单位复核：笔中枢口径的三买/三卖扫描（日期锚回抽极值日），与主口径并列 */
    pen_bsp_scan: penBspScanOf(pens),
    /* v1.60.644 可执行回测：T+3 入场 + 扣双边 0.10%，与 lag0 极值点口径并列 */
    exec_bt: execBacktestOf(klines, pens, divPenCands, (rawPts && rawPts.points) || []),
    /* v1.60.61：count 在中枢里一直有两义——笔中枢是「笔数」、段中枢是「段数」，同名字段、两种单位。
       报表类消费方拿 box.count 拼「N 段」时，若 box 是笔中枢就会写成「12 段」（实际 12 笔）。
       这里保留 count 兼容旧消费方，同时落明确单位：笔中枢 pen_count、段中枢 seg_count。 */
    pivots: pivots.map(z => ({ pen_start: z.pen_start, pen_end: z.pen_end, kind: "pen", start_date: z.start_date === undefined ? null : z.start_date, end_date: z.end_date === undefined ? null : z.end_date, ZD: z.ZD, ZG: z.ZG, GG: z.GG, DD: z.DD, count: z.count, pen_count: z.count, upgraded: z.upgraded, level_offset: z.level_offset, extend_rule: z.extend_rule || null, extend_stop: z.extend_stop || null, nested: z.nested || null, seg_span: z.seg_span === undefined ? null : z.seg_span, level_offset_seg: z.level_offset_seg === undefined ? null : z.level_offset_seg, confirmed: z.confirmed === undefined ? true : !!z.confirmed, confirm_n: z.confirm_n === undefined ? null : z.confirm_n, tail_live: !!z.tail_live, unc_pen: z.unc_pen === undefined ? null : z.unc_pen, tail_only: !!z.tail_only })),

    /* v1.60.125 中枢类型标签（讲义三类）：只做可度量的标签，不改买卖点 */
    pivot_profiles: pivots.map((z, k) => Object.assign({}, pivotProfileOf(z, pens), { idx: k })),    pivots_seg: pivotsSeg.map((z, k) => ({ seg_start: z.seg_start, seg_end: z.seg_end, pen_start: z.pen_start, pen_end: z.pen_end, kind: "seg", start_date: z.start_date, end_date: z.end_date, ZD: z.ZD, ZG: z.ZG, GG: z.GG, DD: z.DD, count: z.count, seg_count: z.count, upgraded: z.upgraded, level_offset: z.level_offset, level_recursion_off: lvStd.pivots[k] ? lvStd.pivots[k].level_recursion_off : 0, level_recursion_layer: lvStd.pivots[k] ? lvStd.pivots[k].level_recursion_layer : 1, nested: z.nested || null, ext_cap: !!z.ext_cap, level_label: (z.count >= 9 ? "+1级" : "本级别"), confirmed: z.confirmed === undefined ? true : !!z.confirmed, confirm_n: z.confirm_n === undefined ? null : z.confirm_n, tail_live: !!z.tail_live, confirm_seg_n: z.confirm_seg_n === undefined ? null : z.confirm_seg_n, unc_pen: z.unc_pen === undefined ? null : z.unc_pen, tail_only: !!z.tail_only, seg_confirmed: z.seg_confirmed === undefined ? null : !!z.seg_confirmed })),
    /* v1.60.389 中枢级别标注（原文第 33 课：延伸满 9 段即升级为更大级别中枢）：
       本级别中枢与「+1 级」中枢分开计数，页面不再一律写「本级别」。 */
    pivot_level_label: (function () { let a = 0, b = 0; for (let i = 0; i < (pivotsSeg || []).length; i++) { if ((pivotsSeg[i].count || 0) >= 9) b += 1; else a += 1; } return { base_n: a, plus1_n: b, rule: "段中枢 3–8 段=本级别；≥9 段=+1 级（原文第 33 课 L2963-2967）" }; })(),
    /* v1.59.9 主口径：买卖点/背驰/结构按这一套算（默认段中枢 = 本级别；线段不足时回退笔中枢） */
    pivot_mode: pivotMode, pivot_fallback: pivotFallback, pivot_note: pivotNote,
    /* v1.60.317 结构证据等级 / 结构级别 / 走势完成徽标（只读表述） */
    struct_evidence: structEvidenceOf({ pivotMode: pivotMode, pivotFallback: pivotFallback,
      pivotsN: (sysPivots || []).length, strictAudit: strictAudit,
      divFallback: !!(div && div.div_fallback) }),
    structure_level: { chart_period: (opts && opts.level) || null,
      structural: pivotMode === "seg" ? "L1（本级别·段中枢）" : "L0（次级别·笔中枢）",
      note: "图表周期 ≠ 结构级别：周期只是观察窗口，级别由中枢递归自证" },
    trend_done: (function () {
      /* v1.60.632 A9 修复：走势「完成没完成」此前有两套结论并存——
         trend_done 取 struct.finished_grade（旧口径，把「连续 3 根收盘反向击穿」当严格完成），
         finish_grade_original 取原文口径（v1.60.187 已明确：3 根收盘只是自定辅助线，不算严格完成）。
         实测 sh600519 日线（真实数据，_v632_dump2.js）：label 写「已完成（反向有效击穿）」，
         而同一对象 basis 写「只能按中枢被切断近似判完成…另有自定辅助信号…不作严格依据」——
         一个说完成、一个说近似，用户看到的徽标与理由互相打脸。
         原文（走势终完美）只认三类强证据：本级别背驰 / 次级别确认的反向三类买卖点 / 反方向次级别走势类型。
         现在唯一口径 = finish_grade_original；旧值降级为 legacy_* 仅供审计，不再对外表述。 */
      const go = finishOrig && finishOrig.grade;
      const g = go || (struct && struct.finished_grade) || "unknown";
      const lg = (struct && struct.finished_grade) || null;
      const map = { strict_divergence: "已完成（本级别背驰）", strict_third_point: "已完成（反向三类买卖点）",
        strict_reverse_lower_trend: "已完成（反向次级别走势类型）",
        strict_reverse_break: "已完成（反向有效击穿·旧口径）", approx_pivot_cut: "近似完成（未达原文强证据）",
        unfinished: "未完成（最后中枢仍在延伸）", unknown: "判不出" };
      return { state: g, label: map[g] || String(g || "判不出"),
        basis: (go ? finishOrig.basis : ((struct && struct.finish_evidence && struct.finish_evidence.basis) || "")),
        caliber: go ? "原文口径(finish_grade_original)" : "旧口径(struct.finished_grade)",
        grade_original: go || null, legacy_state: lg, legacy_label: lg ? (map[lg] || String(lg)) : null,
        legacy_is_strict: lg === "strict_reverse_break" };
    })(),
    /* v1.60.367：笔中枢延伸双口径并报——展示口径 wick(默认)/close_confirm(显式)，判定基准固定 close_confirm */
    pen_pivot_extend: { mode: _penCCOn ? "close_confirm" : "wick", min_closes: _penCCOn ? _penCCMin : null,
      pivots_n: pivots.length,
      extend_pens: pivots.reduce(function (a, z) { return a + (z.count - 3); }, 0),
      stopped_by_close: pivots.filter(function (z) { return !!z.extend_stop; }).length },
    /* v1.60.367 双口径并报：展示口径（pivots）+ 判定口径（close_confirm）+ 差额，判定基准固定后者 */
    pen_pivot_caliber: { rule: _penCCOn ? "close_confirm" : "wick",
      display_rule: _penCCOn ? "close_confirm" : "wick", judge_rule: "close_confirm", min_closes: 3,
      n: pivots.length, upgraded_n: pivots.filter(function (z) { return !!z.upgraded; }).length,
      cc_n: pivotsCCmp.length, cc_upgraded_n: pivotsCCmp.filter(function (z) { return !!z.upgraded; }).length,
      diff: pivotsCCmp.length - pivots.length,
      same: pivotsCCmp.length === pivots.length,
      /* 敏感度：两口径中枢数相差超过 30% 时，次级别参考值必须打折看（不是所有标的都差这么多） */
      ratio: pivots.length ? (Math.abs(pivotsCCmp.length - pivots.length) / pivots.length) : 0,
      sensitive: pivots.length ? (Math.abs(pivotsCCmp.length - pivots.length) / pivots.length >= 0.3) : false,
      note: "笔中枢展示口径 " + (_penCCOn ? "close_confirm" : "wick") + "（" + pivots.length
        + " 座）与判定口径 close_confirm（" + pivotsCCmp.length + " 座）差额 "
        + (pivotsCCmp.length - pivots.length) + " 座；判定一律按 close_confirm（笔内 ≥3 根收盘落 [ZD,ZG]）" },
    caliber: caliber,
    skill_contract: skillContract,
    definition_mode: skillContract.definition_mode,
    structure_completeness: skillContract.structure_completeness,
    approximation_loss: skillContract.approximation_loss,
    segments_mode: segments_mode,
    pivot_extend_rule: PIVOT_EXTEND_RULE,
    pivots_main: sysPivots.map(z => { const _sc = (segments || []).filter(function (sg) { return sg.start_pen >= z.pen_start && sg.end_pen <= z.pen_end; }).length || null; const _dt = pivotDocTier(_sc); return { kind: z.kind || "pen", pen_start: z.pen_start, pen_end: z.pen_end, ZD: z.ZD, ZG: z.ZG, count: z.count, seg_count: _sc, level_offset: z.level_offset, doc_tier: _dt.tier, doc_tier_note: _dt.note, start_date: z.start_date === undefined ? null : z.start_date, end_date: z.end_date === undefined ? null : z.end_date, confirmed: z.confirmed === undefined ? true : !!z.confirmed, confirm_n: z.confirm_n === undefined ? null : z.confirm_n, tail_live: !!z.tail_live, confirm_seg_n: z.confirm_seg_n === undefined ? null : z.confirm_seg_n, unc_pen: z.unc_pen === undefined ? null : z.unc_pen, tail_only: !!z.tail_only }; }),
    pivots_upper: pivotsUpper.map(z => ({ kind: "upper", level_offset: 1, ZD: z.ZD, ZG: z.ZG, GG: z.GG, DD: z.DD, src_from: z.src_from, src_to: z.src_to, src_n: z.src_n, src_levels: z.src_levels, pen_start: z.pen_start, pen_end: z.pen_end, start_date: z.start_date, end_date: z.end_date, confirmed: z.confirmed, tail_live: z.tail_live, tail_only: !!z.tail_only })),
    pivots_upper2: pivotsUpper2.map(z => ({ kind: "upper2", level_offset: 2, ZD: z.ZD, ZG: z.ZG, GG: z.GG, DD: z.DD, src_from: z.src_from, src_to: z.src_to, src_n: z.src_n, src_levels: z.src_levels, pen_start: z.pen_start, pen_end: z.pen_end, start_date: z.start_date, end_date: z.end_date, confirmed: z.confirmed, tail_live: z.tail_live })),
    macd: { dif: round4(macd.dif[macd.dif.length - 1]), dea: round4(macd.dea[macd.dea.length - 1]), hist: round4(macd.hist[macd.hist.length - 1]) },
    macd_series: { dif: macd.dif.map(x => round4(x)), dea: macd.dea.map(x => round4(x)), hist: macd.hist.map(x => round4(x)) },
    volume_series: klines.map(k => round3(k.volume || 0)),
    ma: { ma5: sma(closes, 5), ma20: sma(closes, 20) },
    ma_system: maSystemOf(klines, pens),
    ma_kiss_stats: maKissStats(klines, pens),
  ma_bs_system: maBuySellSystem(klines, pens),
    divergence: div,
      divergence_basis: (div && div.div_fallback) ? "pen_fallback" : (divSegOn ? "seg" : "pen"),
    /* v1.60.366 判据同源对账块（走势中枢 / 背驰中枢 / 是否回落 / 改写条数 / 矛盾条数） */
    divergence_same_source: _divSrc,
  /* v1.60.228：线段起点要求「前三笔重叠」，首段之前总有一段笔不被任何线段覆盖。
     这不是错，但必须自报笔数，否则页面左侧留白无从解释。 */
  lead_pens: (segments && segments.length) ? segments[0].start_pen : 0,
  lead_pens_note: (segments && segments.length && segments[0].start_pen > 0)
    ? ("首段之前有 " + segments[0].start_pen + " 笔尚未构成线段（前三笔不重叠），{lead}不计入结构、不参与背驰与买卖点")
    : null,
  vols_ready: vols.some(v => v > 0),
  divergence_pen: findDivergence(pens, pivots, macd.hist, macdRatio, macd.dif, macd.dea, closes, slowRatio, divPenCands),
  /* v1.60.271：笔口径背驰候选必须自报级别。段中枢不足 2 座而退回笔中枢配对时，
     这批「趋势背驰」是次级别口径，页面与下游不得当本级别趋势背驰使用。 */
  /* v1.60.644：dir 是「笔的方向」up/down，与 buy_sell_candidates.dir（多/空）同名不同义。
     下游（卡片/复盘/战法复算）只要有一次把它当交易方向用就会把多空做反，
     这里补 trade_dir / dir_kind 把两套语义显式分开；up=顶背驰→空，down=底背驰→多。 */
  divergence_pen_candidates: (divPenCands || []).map(function (d) {
    const withDir = Object.assign({}, d, {
      dir_kind: "pen_dir",
      trade_dir: d.dir === "up" ? "空" : (d.dir === "down" ? "多" : ""),
      trade_dir_note: "顶背驰(up)预告下跌→空；底背驰(down)预告上涨→多"
    });
    if (!(div && div.div_fallback)) return withDir;
    return Object.assign(withDir, {
      level_downgraded: true,
      scope_level: "次级别（笔中枢回退）",
      scope_qualified: "次级别" + String(d.scope || "")
    });
  }),
    divergence_reason: divReason,
    /* v1.60.77 可审计性补口：背驰/买卖点实际拿哪一套中枢做基准，必须自己报出来。
       坑：pivots 字段是全量中枢（bjlg_day 12 座，含升级与嵌套），而背驰用的是本级别主口径
       3 座；任何拿 pivots 复算 priorCnt 的下游都会得出 3 而非引擎的 1（本版实测）。 */
    div_pivots: sysPivots.map(z => ({ pen_start: z.pen_start, pen_end: z.pen_end, ZD: z.ZD, ZG: z.ZG, count: z.count, level_offset: z.level_offset })),
    div_aftermath: divAfter,
    rebound_retest: reboundPlan,
    exit_plan: exitPlan,
    oversold: oversold,
    lower_window: lowerWin,
    data_basis: dataBasis(klines),
    /* v1.60.398：当下结论两路并排（结构前提 vs 公式信号，同一座中枢对齐） */
    position_verdict: __positionVerdict,
    /* v1.60.171 数据自洽体检（四价不自洽时先说数据，后说信号） */
    data_integrity: dataIntegrity(klines),
    divergence_candidates: divCands,
    buy_sell_candidates: cands,
    bsp_suppressed: (cands && cands.__suppressed) || [],
    /* v1.60.233 持仓链汇总（原文第 29 课） */
    position_chain: (cands && cands.__chain) || null,
    /* v1.60.234 原文第 7 条：围绕中枢的操作原则（逐座中枢复算） */
    pivot_ops: pivotOpsOf(pens, sysPivots, divCands, cands),
    /* v1.60.234 原文「买最好在第二个买点，卖尽量在第一个卖点」 */
    buy_sell_law: buySellLawOf(cands),
    /* v1.60.69 被门拦下的候选（含原因与面积比），不进候选列表，仅供审计 */
    blocked_candidates: blockedCands,
    advanced_marks: advanced,
    structure: struct,
    finish_grade_original: finishOrig,
    /* v1.60.157 原文口径补齐（每项都是原文可计算判据，字段名即判据名） */
    gap_pivots: gapScan,
    alt_decomposition: altDec,
    pivot_levels: Object.assign({}, lvChain, { by_trend: lvTrend, by_pivot_depth: lvChain.depth }),
    divergence_geometry: geoCmp,
    /* v1.60.175 原文定义四块（与旧块并列，不替换任何既有结论） */
    level_recursion: lvRec,
    level_standard: lvStd,
    interval_nesting: (lowers.length ? {
      layer_count: lowers.length,
      levels: lowers.map(function (x) { return x.label; }),
      per_signal: _nestUse,
      signal_n: _nestUse.length,
      passed_n: _nestUse.filter(function (x) { return x.passed; }).length,
      min_bars: (3),
      passes_strict: _nestUse.filter(function (x) { return x.passed && x.level_pick === "相邻级别"; }).length,
      passes_cross: _nestUse.filter(function (x) { return x.passed && x.level_pick && x.level_pick !== "相邻级别"; }).length,
      fail_reasons: _nestUse.reduce(function (m, x) {
        if (!x.passed) { const r = x.fail_reason || "unknown"; m[r] = (m[r] || 0) + 1; }
        return m;
      }, {}),
      mode: (nestSliced ? "sliced" : "precomputed"),
      /* v1.60.182 预计算分支补齐覆盖闸汇总（与 PY 同构；此前只有 sliced 分支有这两个字段） */
      coverage_stops: _nestUse.filter(function (x) { return x.coverage_stop; }).length,
      deepest_distribution: _nestUse.reduce(function (m, x) {
        const d = x.deepest_level || "未取到跨度";
        m[d] = (m[d] || 0) + 1;
        return m;
      }, {}),
      signal_sources: { original: ptStd.counts.original, engineering: ptStd.counts.engineering, tested: _nestUse.length },
      lowest_level: lowLvl,
      level_coverage: (_lkIn.length ? _lkIn : lowers).map(function (L, i) {
        const kk = (L && L.klines) || [];
        return { level: (L && L.label) || ("次级别" + (i + 1)), bars: kk.length,
          start: (kk.length ? String(kk[0].date).slice(0, 10) : null),
          end: (kk.length ? String(kk[kk.length - 1].date).slice(0, 10) : null) };
      }),
      rule: "原文第 66 课 L2297-2313：大级别背驰段→次级别背驰段→…→最低级别，逐级收缩；每层须同向、背驰成立、时间落窗、区间被上层包含",
      note: ((_lkIn.length ? _lkIn.length : lowers.length) >= 2 ? null : "只接了一层次级别数据，不构成区间套（原文要求逐级收缩）")
    } : (nestSliced ? {
      layer_count: _lkIn.length, levels: _lkIn.map(function (x) { return x.label; }),
      per_signal: nestSliced, signal_n: nestSliced.length,
      passed_n: nestSliced.filter(function (x) { return x.passed; }).length,
      min_bars: (3),
      passes_strict: nestSliced.filter(function (x) { return x.passed && x.level_pick === "相邻级别"; }).length,
      passes_cross: nestSliced.filter(function (x) { return x.passed && x.level_pick && x.level_pick !== "相邻级别"; }).length,
      fail_reasons: nestSliced.reduce(function (m, x) {
        if (!x.passed) { const r = x.fail_reason || "unknown"; m[r] = (m[r] || 0) + 1; }
        return m;
      }, {}),
      mode: "sliced", signal_sources: { original: ptStd.counts.original, engineering: ptStd.counts.engineering, tested: nestSliced.length },
      coverage_stops: nestSliced.filter(function (x) { return x.coverage_stop; }).length,
      deepest_distribution: nestSliced.reduce(function (m, x) {
        const d = x.deepest_level || "未取到跨度";
        m[d] = (m[d] || 0) + 1;
        return m;
      }, {}),
      lowest_level: lowLvl,
      level_coverage: _lkIn.map(function (L, i) {
        const kk = (L && L.klines) || [];
        return { level: (L && L.label) || ("次级别" + (i + 1)), bars: kk.length,
          start: (kk.length ? String(kk[0].date).slice(0, 10) : null),
          end: (kk.length ? String(kk[kk.length - 1].date).slice(0, 10) : null) };
      }),
      rule: "原文第 66 课 L2297-2313：按上层背驰段时间跨度切次级别 K 线，逐级收缩",
      note: null
    } : null)),
    /* v1.60.258 R5：原文背驰对是「每个 c 笔 × 每个 b 笔」的交叉表，5 分钟长历史会炸开——
       实测 bjlg_5m_deep（80304 根、3190 笔）一次 analyze 产出 306,847 对，整份结果 JSON 序列化
       后几十 MB，导出/上传直接卡死；而页面只用最近 3 条。这里只保留最近 4000 对（原数组本来就按
       c_pen 从新到旧排），总数与是否截断一并落盘，判定与候选一条不动。 */
    divergence_original: (function () {
      const PAIR_CAP = 4000;
      const ps = (divRaw && divRaw.pairs) || [];
      if (ps.length <= PAIR_CAP) return divRaw;
      const out = Object.assign({}, divRaw);
      out.pairs = ps.slice(0, PAIR_CAP);
      out.pairs_total = ps.length;
      out.pairs_truncated = true;
      /* v1.60.453：窗口内的断链数单独留一份，避免把窗口数当全量（lf_n 仍是全量口径） */
      out.lf_win_n = out.pairs.filter(function (x) { return x.level_filtered; }).length;
      out.pairs_note = "原文背驰对共 " + ps.length + " 对，结果只保留最近 " + PAIR_CAP + " 对（按 c 笔从新到旧），"
        + "其余不参与页面与导出，避免 5 分钟长历史把结果撑成几十 MB";
      return out;
    })(),
    buy_sell_raw: rawPts,
    /* v1.60.177 买卖点主口径（原文位置判 vs 工程门槛集），与 buy_sell_raw / buy_sell_candidates 并列不替换 */
    point_standard: ptStd,
    /* v1.60.182 讲义七项（课程口径，逐项计数披露） */
    course_pen_modes: penModes,
    buy_point_modes: buyModes,
    /* v1.60.326 原文缺口补全：S35 均线相交面积 / S66 趋势确认 / S65 背驰三分类 / C1 升级折算 / C2 级别错配 */
    v326: v326Additions({ klines: klines, pens: pens, pivots: sysPivots, pivPen: pivots, pivSeg: pivotsSeg,
      buyModes: buyModes, divRaw: divRaw, cands: cands, levelName: (opts && opts.level) || "" }),
    /* v1.60.327 教材缺口补全：S30 中枢状态→操作 / S47 时间之窗 / S75 反转式陷阱 / 台账字段诚实化 */
    v327: v327Additions({ pens: pens, pivPen: pivots, pivots: sysPivots, macd: macd,
      hist: (struct && struct.trend_history) || [] }),
    v328: v328Additions({ seq: trendSeqOf(pivots), basis: "未合并笔中枢链切出的走势类型段", timeWindow: timeWindowSymmetry(pens) }),
    seg_decompositions: segDec,
    /* v1.60.158 多义性第二套完整分解（只读对照，不参与买卖点） */
    alt_pivots: { main_count: sysPivots.length, variants: altSeqs, diff: altDiff,
      rule: "换枢轴起点（笔序列后移 1/2 笔）重算线段与段中枢；配对按区间交叠 >0，主口径 shift=0 不变" },
    /* v1.60.159 多义性敏感性：每个候选锚定的中枢在第二套分解里还成不成立 */
    alt_sensitivity: altSens,

    /* v1.60.160 第二套分解上重跑买卖点，报点集差 */
    alt_points: altPoints,

    /* v1.60.161 背驰也在新结构上重算（不再平移主口径笔号） */
    alt_points_recalc: altPointsRe,

    /* v1.60.162 次级别确认的覆盖审计（没数据 ≠ 背驰不成立） */
    lower_coverage: lowerCover,

    /* v1.60.163 次级别验证三态（把「未验证」与「未通过」分开） */
    lower_verify: lowerVer,

    /* v1.60.165 多义分解下的次级别三态（含翻转比对） */
    alt_lower_verify: altLower,

    /* v1.60.166 配对上限审计（分母 = 次级别覆盖得到的主口径候选） */
    alt_pair_audit: altPair,

    /* v1.60.167 类型变/消失的定性（结构换了 vs 标签抖动） */
    label_diff_audit: labelAudit,

    /* v1.60.168 不同结合律下的中枢（起始偏移 / 构成段数 / 延伸上限） */
    alt_grouping: altGroup,

    /* v1.60.169 次级别零确认的根因（有反证 / 无可依 / 时间未落窗 / 无覆盖） */
    lower_diagnose: lowerDiag,

    /* v1.60.170 信号分级（可交易 / 降级 / 数据缺口） */
    signal_grade: sigGrade,
    triple_level_confirm: (lower || lower2) ? cands.map(function(c){return {type:c.type,date:c.date,status:c.triple_confirm,chain:c.confirm_chain,passed:c.triple_passed===true};}) : null,
    course_marks: courseMarks,
    /* v1.60.280 三层结论对账 + 进行中未确认笔（只增字段，不改既有判据） */
    layer_consistency: layerConsistency,
    forming_pen: formingPen,
    /* v1.60.629 末根口径双报：live（含末根）/ closed（视末根未收盘）两套判定指纹 + 差异清单 */
    last_bar_audit: __lastBarAudit,
    disclaimer: "初判草稿，非结论；买卖点须次级别验证；不构成投资建议。"
  };
}

/* ============================================================================
   v1.60.260 教材补遗（原文未定义 / 未量化口径的补全）
   ----------------------------------------------------------------------------
   定位：只补「原文没有给出可执行口径」的部分，不替换原文任何判据。
   三个来源（均为用户提供的本地教材 / 指定网站）：
     · 《缠论解析：缠中说禅技术理论图解》江南小隐 著，中国宇航出版社 2012，
       简称「图解」，页码为该 PDF 书内页码（已逐页核对）。
     · 《阿娇版缠论108课》（1262 页 PDF），简称「阿娇版」，页码为该 PDF 页码。
     · chanluns.com「缠论学习 从入门到精通」课程，按课号引用。
   每条都带 o（原文状态）与 s（来源），不允许出现「经验表明」这类无源结论。
   能算的条目在 f 里写明落到哪个字段；算不了的只做知识条目，不许在页面上冒充结论。
   ========================================================================== */
var CANON_SUPPLEMENT = [
  { id: "S01", cat: "结构", t: "K线包含处理的方向取法", o: "原文只说包含处理，未给方向判据",
    r: "向上包含：高点取高、低点取高；向下包含：高点取低、低点取低。不区分阴线阳线，上下影线一律当实体。方向由前两根合并K线的高点比较决定，第一根缺前值时用后一根自身高低比较。",
    s: "chanluns.com 第2课；图解 p.3", f: "canon.incl" },
  { id: "S02", cat: "结构", t: "包含处理的顺序", o: "原文未规定处理次序",
    r: "自左向右逐根处理，合并出的新K线立刻参与与下一根的包含判断，不允许整段一次性两两合并。",
    s: "chanluns.com 第2课；图解 p.7", f: "canon.incl" },
  { id: "S03", cat: "结构", t: "顶/底分型的判定", o: "有定义",
    r: "三根合并K线，中间那根高点最高且低点也最高为顶分型；低点最低且高点也最低为底分型。",
    s: "图解 p.11 / p.14；阿娇版 p.615", f: "fractals" },
  { id: "S04", cat: "结构", t: "分型只是警告，不是信号", o: "原文有提法，未量化",
    r: "分型只表示「可能转折」，未成笔的分型不进结构、不参与背驰与买卖点；成笔才算数。",
    s: "图解 p.17；阿娇版 p.616", f: "fractal_quality" },
  { id: "S05", cat: "结构", t: "笔的定义", o: "有定义",
    r: "笔必须一顶一底；先顶后底为向下笔，先底后顶为向上笔。",
    s: "图解 p.20；阿娇版 p.615", f: "pens" },
  { id: "S06", cat: "结构", t: "笔的最基本要求", o: "有定义",
    r: "顶分型与底分型经包含处理后不得共用K线；且顶分型最高K线与底分型最低K线必须满足间隔。",
    s: "图解 p.20；阿娇版 p.572", f: "canon.pen_caliber" },
  { id: "S07", cat: "结构", t: "新笔与旧笔", o: "108课正文未收新笔定义",
    r: "严格旧笔：顶底之间至少 1 根独立 K（第 62 课）；新笔：顶底不共用 K，且最高/最低之间至少 3 根 K（博客《忽闻台风可休市》，杠杆/快速画笔）。v1.60.381 起按级别自动选：1/5 分钟用严格旧笔，30 分钟及以上用新笔；两条口径各自独立成笔，不再共用同一套结果。",
    s: "图解 p.38；阿娇版 p.572（第62课附）；chanluns.com 第4课", f: "canon.pen_caliber" },
  { id: "S08", cat: "结构", t: "笔的延伸与结束", o: "原文有提法",
    r: "同向出现更极端分型则延伸该笔终点；反向分型满足间隔即结束本笔、开下一笔。",
    s: "图解 p.27；阿娇版 p.572", f: "pen_repair" },
  { id: "S09", cat: "结构", t: "笔的当下模式（1/0 编码）", o: "原文未涉及",
    r: "用两位编码描述当下：第一位方向（1=顶/向上，-1=底/向下），第二位是否已成笔（1=已成一笔延伸，0=分型待定）。四种态：1,1 向上笔延伸；1,0 顶分型待定；-1,0 底分型待定；-1,1 向下笔延伸。大级别(1,1)时次级别波动不改结构，次级别出现(1,0)→(-1,1)才是重要警告。",
    s: "图解 p.36-37", f: "canon.pen_mode" },
  { id: "S10", cat: "结构", t: "笔的连贯性与缺口", o: "原文只有缺口提法",
    r: "缺口=该级别相邻两根K线之间无成交区间（跳空）。缺口反向跨越式升破/跌破前一笔起始点，可把该缺口处理为一笔。本引擎只统计、不据此改笔。",
    s: "chanluns.com 第5课；图解 p.56", f: "canon.pen_gap" },
  { id: "S11", cat: "结构", t: "快速画笔的K线标准", o: "原文未涉及",
    r: "股票按5根K线口径，期货/外汇/黄金等杠杆品种按4根口径；快速画笔不刻意逐根找分型，按端点高低直接连。",
    s: "chanluns.com 第4课 / 第6课", f: "canon.pen_caliber" },
  { id: "S12", cat: "结构", t: "线段的成立前提", o: "有定义",
    r: "线段至少三笔，且前三笔必须有重叠部分；不重叠的三笔不构成线段。",
    s: "图解 p.40；阿娇版 p.616", f: "segments" },
  { id: "S13", cat: "结构", t: "线段的延伸与结束", o: "有定义",
    r: "线段被另一线段破坏才算结束；被笔破坏不等于线段结束。",
    s: "图解 p.43；阿娇版 p.616", f: "segments" },
  { id: "S14", cat: "结构", t: "线段被破坏的两种情况", o: "有定义，实操次序未给",
    r: "第一种：特征序列分型成立且无缺口→原线段即结束；第二种：特征序列有缺口→必须等反向特征序列再出分型才确认结束，否则原线段未结束。两者是完全分类，先判有无缺口，再谈第二特征序列。",
    s: "图解 p.46；阿娇版 p.760", f: "canon.seg_case" },
  { id: "S15", cat: "结构", t: "线段划分的两套次序", o: "原文只有提法",
    r: "先按特征序列找分型 → 判有无缺口 → 无缺口直接成段；有缺口走第二特征序列确认；两条路都不成立时该段不终结（本引擎标 pen_only）。",
    s: "图解 p.51", f: "canon.seg_case" },
  { id: "S16", cat: "结构", t: "线段对缺口的特殊补充", o: "原文未涉及",
    r: "缺口反向跌破（升破）中枢低点（高点）时，缺口本身可按一段处理；一旦缺口满足成段条件，就不必再讨论它是不是一笔。",
    s: "图解 p.56；chanluns.com 第8课 / 第9课", f: "canon.seg_case" },
  { id: "S17", cat: "结构", t: "特征序列与缺口定义", o: "有定义",
    r: "向上线段取向下笔为特征序列，向下线段取向上笔；相邻元素区间无重合即该序列的一个缺口。",
    s: "阿娇版 p.643", f: "canon.seg_case" },
  { id: "S18", cat: "中枢", t: "走势中枢的定义与划分", o: "有定义",
    r: "连续三段次级别走势类型的重叠区间构成中枢，ZD=三段低点最大值，ZG=三段高点最小值。",
    s: "图解 p.58；阿娇版 p.101", f: "pivots" },
  { id: "S19", cat: "中枢", t: "中枢的三种状态：延续 / 扩张 / 新生", o: "原文只用延伸、扩张，未系统区分",
    r: "延续=中枢区间内反复震荡（盘整），一般不产生三类买卖点，只产生盘整买卖点（买在中枢之下、卖在中枢之上）；扩张=中枢震荡升级为更大级别中枢；新生=离开后不回中枢、形成新趋势。",
    s: "图解 p.90；阿娇版 p.101（阿娇注）", f: "canon.pivot_mode" },
  { id: "S20", cat: "中枢", t: "九段成大中枢", o: "原文只在答疑里给出",
    r: "趋势延伸的结束有两种：同级别走势回拉中枢，或三类买卖点后扩展；非标准趋势延伸满9段即升级为更大级别中枢。",
    s: "阿娇版 p.612 / p.101", f: "canon.pivot_mode" },
  { id: "S21", cat: "中枢", t: "中枢状态的工程判别", o: "原文未给阈值",
    r: "本引擎按段数落地：3~8 段记「延续」，≥9 段记「扩张」；相邻两中枢区间不重叠记「新生」（即趋势）。阈值 9 来自上一条原文答疑，不改原文判据。",
    s: "图解 p.90；阿娇版 p.612", f: "canon.pivot_mode" },
  { id: "S22", cat: "走势", t: "走势类型与中枢的关系", o: "有定义",
    r: "趋势=至少两个同级别中枢且区间不重叠；只有一个中枢或中枢重叠=盘整。",
    s: "图解 p.66；阿娇版 p.84", f: "canon.trend" },
  { id: "S23", cat: "走势", t: "走势分解定理一", o: "有定义",
    r: "任何级别的任何走势，都可分解为同级别「盘整 / 上涨 / 下跌」三种走势类型的连接。",
    s: "阿娇版 p.84", f: "canon.trend" },
  { id: "S24", cat: "走势", t: "走势分解定理二", o: "有定义",
    r: "任何级别的任何走势类型，至少由三段以上次级别走势类型构成——不足三段不能称完成。",
    s: "阿娇版 p.84", f: "canon.trend" },
  { id: "S25", cat: "走势", t: "走势类型连接运算", o: "原文只有提法",
    r: "走势类型连接满足结合律、不满足交换律；换分解顺序会换出不同的中枢组合，所以多义性必须显式标出，不能只报一种分解。",
    s: "图解 p.75；阿娇版 p.337", f: "alt_decomposition" },
  { id: "S26", cat: "走势", t: "走势必完美的可判定形式", o: "原文是哲学表述",
    r: "把「必完美」落成两条可查条件：①该走势至少含一个本级别中枢；②至少三段次级别走势类型。两条同时满足才记「已完成」，否则记「未完成」，不预测方向。",
    s: "阿娇版 第17课 / 第102课；图解 p.90", f: "canon.trend" },
  { id: "S27", cat: "买卖点", t: "三类买卖点的定义", o: "有定义",
    r: "一类=背驰点；二类=次级别走势里的第一类买卖点（回抽不破前极值）；三类=中枢破坏点（离开后回试不进中枢）。",
    s: "图解 p.78；阿娇版 p.113（第18课）", f: "buy_sell_candidates" },
  { id: "S28", cat: "买卖点", t: "三类买卖点的位置与重合", o: "原文分散，未系统化",
    r: "一买必在中枢之下，一卖必在中枢之上；二买可在中枢上/中/下，极端时可低于一买；三买必在中枢之上，三卖必在中枢之下。一买与二买绝无重合；二买与三买可以重合（二买落在中枢之上时即重合）。",
    s: "图解 p.88-89", f: "canon.bs" },
  { id: "S29", cat: "买卖点", t: "中枢状态与买卖点的对应", o: "未涉及",
    r: "延续态只出盘整买卖点；扩张态与新生态才出三类买卖点——三买是「中枢向上扩张或新生」的产物，三卖是向下扩张或新生的产物。",
    s: "图解 p.90", f: "canon.pivot_mode" },
  { id: "S30", cat: "买卖点", t: "不同中枢状态的操作策略", o: "原文只有提法",
    r: "延续：中枢下沿买、上沿卖，做震荡；扩张：降低操作级别或等升级完成；新生：顺着新趋势做，回抽不进中枢即持有。",
    s: "图解 p.72", f: "v327.pivot_state_ops" },
  { id: "S31", cat: "均线", t: "均线系统与走势级别的对应", o: "原文未系统给出",
    r: "5/10 对应短线笔级别，30/60 对应线段级别，120/250 对应走势级别；均线只是级别的辅助刻度，不替代中枢。",
    s: "图解 p.91", f: "ma" },
  { id: "S32", cat: "均线", t: "均线系统的操作口径", o: "原文未涉及",
    r: "多头排列（短在上、长在下且同向）持股；缠绕（互相穿越、方向不明）观察；空头排列回避。与防狼术同向时，以 MACD 零轴为准。",
    s: "图解 p.97", f: "ma" },
  { id: "S33", cat: "动力", t: "趋势背驰的形态判据", o: "有定义",
    r: "两段同向趋势 A、C，中间隔着级别不小于 A、C 的中枢 B；C 段创新高（新低）但力度弱于 A 段，即趋势背驰。",
    s: "图解 p.104；阿娇版 第15课 / 第29课", f: "divergence" },
  { id: "S34", cat: "动力", t: "技术指标背驰（MACD）", o: "有定义，参数未给",
    r: "价格创新高（新低）而 MACD 面积缩小、黄白线不创新高（新低）即指标背驰。本引擎用面积比+零轴同侧+DIF 同向三证并列，阈值 0.7 属参数层自定。",
    s: "图解 p.107；阿娇版 第24课", f: "strength_check" },
  { id: "S35", cat: "动力", t: "均线相交面积背驰", o: "原文未涉及",
    r: "用相邻两条均线交叉所围成的面积比较两段力度：面积缩小即力度衰减。这是教材给出的第三条力度口径；v1.60.326 起按 |MA5−MA10| 逐根累加近似交叉围面积，比较同向两段（i 与 i−2），样本 <30 或缩小占比 ≥90%/≤10% 判退化作废。",
    s: "图解 p.111", f: "v326.ma_cross_area" },
  { id: "S36", cat: "动力", t: "盘整背驰", o: "有定义",
    r: "盘整中同向两段比较，力度衰减即盘整背驰；盘整背驰在中枢震荡中可转折，在中枢离开段则往往转三买继续。",
    s: "图解 p.114；阿娇版 第27课", f: "divergence" },
  { id: "S37", cat: "动力", t: "背驰的力度与级别", o: "只有提法",
    r: "力度看面积、幅度、速度三项；级别看背驰段自身级别，不由面积比大小决定。",
    s: "图解 p.115；阿娇版 第29课", f: "strength_check" },
  { id: "S38", cat: "动力", t: "区间套", o: "有定义",
    r: "大级别背驰段 → 次级别背驰段 → 更低级别，逐级收缩定位；每层须同向、背驰成立、时间落窗、区间被上层包含。",
    s: "图解 p.119；阿娇版 第66课", f: "interval_nesting" },
  { id: "S39", cat: "操作", t: "防狼术", o: "原文有原则，未量化",
    r: "MACD 黄白线（DIF、DEA）双双进入 0 轴之下即空头主导，该周期一律不买、持仓者远离；双双在 0 轴之上为多头主导。只做过滤，不改买卖点判定。",
    s: "图解 p.122；阿娇版 第103课 p.1134", f: "canon.fanglang" },
  { id: "S40", cat: "操作", t: "高效买入法", o: "只有提法",
    r: "一买之后等二买、二买之后等三买，买点级别依次递减；追高买入不属三类买点，不入本引擎信号。本引擎按日期先后核「一买→二类→三类」是否真走出来，落 position_chain。",
    s: "图解 p.126；阿娇版 第16课", f: "position_chain" },
  { id: "S41", cat: "操作", t: "中阴阶段及操作", o: "只有提法",
    r: "中阴=走势类型已完成、新走势类型尚未确认的过渡态。此态不预测方向，只按次级别走势类型跟；没有次级别数据时明确记「判不出」，不许硬判。",
    s: "图解 p.130；阿娇版 第89课", f: "mid_yin_state" },
  { id: "S42", cat: "操作", t: "中阴结束的辅助判断", o: "只有提法",
    r: "用次级别走势类型是否完成 + 时间窗口辅助判断中阴是否结束；两项都不满足时保持「判不出」。",
    s: "图解 p.130；阿娇版 第90课", f: "mid_yin_state" },
  { id: "S43", cat: "操作", t: "走势结构的表里关系", o: "只有提法",
    r: "走势结构（笔/段/中枢）为里，指标结构（MACD 黄白线与柱）为表；表里同向才作为信号，表里背离只作警告。v1.60.336 起落 structure.surface_inner：里=末中枢相对前一中枢（抬升/降低/相交）× 末笔方向，盘整时按末笔（次级别）方向并注明依据；表=DIF 与 DEA 金叉死叉 + 柱体符号 + 柱体连续放大/收缩 + 零轴位置；输出同向（多/空）/背离（顶/底）/未定，背离一律 usable=false，只作警告、不据此下单。",
    s: "阿娇版 第91课 / 第93课", f: "strength_check" },
  { id: "S44", cat: "操作", t: "中枢震荡的监视器", o: "只有提法",
    r: "用次级别走势类型监视本级别中枢震荡：次级别每次进出中枢的力度对比，就是中枢是否延续的监视器。",
    s: "阿娇版 第92课", f: "pivot_ops" },
  { id: "S45", cat: "走势", t: "走势的多义性", o: "有定义",
    r: "同一走势可按不同起点/不同结合律分解，操作级别决定采用哪一种分解；多义性必须披露，不许只报一种当唯一解。",
    s: "阿娇版 第33课；图解 p.75", f: "alt_decomposition" },
  { id: "S46", cat: "动力", t: "几何结构与能量动力结构", o: "只有提法",
    r: "几何结构看形态（笔段中枢），能量动力结构看力度积累；两者冲突时以几何结构定级别、以能量结构定力度。",
    s: "阿娇版 第104课", f: "strength_check" },
  { id: "S47", cat: "操作", t: "时间之窗", o: "原文明确说「以后再讲」，未展开",
    r: "低点到高点的时间周期常呈对称（如一个月）；仅作辅助，不能单独构成买卖点。v1.60.327 起按同向相邻两笔（隔一笔）时长比近似，0.8~1.25 记对称，落 v327.time_window。v1.60.328 复核：原文讲的是走势不是笔，故把同一比法搬到走势类型段上（落 v328.time_window_trend）。75 份实测笔级 11,770 对里对称 22.7%、均值比 1.41；走势级 122 对里对称 19.7%、均值比 1.46——抬高一级并没有变对称，但走势级有效样本只有 7/75（多数标的走势段不足 4 对），所以只能说本引擎切分下不成立，不能断言原文错。",
    s: "阿娇版 第14课 p.68 回复", f: "v327.time_window / v328.time_window_trend" },
  { id: "S48", cat: "操作", t: "板块强弱指标", o: "只有提法",
    r: "板块强弱=板块内个股走势强度加权；个股买点须与板块方向不冲突。本引擎未接板块数据，只登记口径。",
    s: "阿娇版 第106课", f: "" },
  { id: "S49", cat: "操作", t: "机械操作", o: "只有原则",
    r: "买卖点由结构触发，不预测、不猜底；触发条件未满足就空仓等待，满足就执行。",
    s: "阿娇版 第105课", f: "" },
  { id: "S50", cat: "操作", t: "资金管理与仓位", o: "有原则",
    r: "仓位由买点级别决定：级别越大仓位越重；同一级别分批建仓，破前低（前高）即减。",
    s: "阿娇版 第31课", f: "posTier" },
  { id: "S51", cat: "心态", t: "十种不适合参与股市的人", o: "原文有",
    r: "耳朵控制大脑型、疯狂购物型、不受控制型、永远认错型、祥林嫂型、赌徒型、股评型、入戏太深型、偏执狂型、赵括型。属心态清单，不入计算。",
    s: "图解 p.133", f: "" },
  { id: "S52", cat: "心态", t: "赌徒心理的特点", o: "原文有",
    r: "以结果论对错、以盈亏定水平、以运气代结构；与「机械操作」互斥。属心态清单，不入计算。",
    s: "图解 p.135", f: "" },
  { id: "S53", cat: "结构", t: "特征序列的包含处理方向", o: "原文只说可非包含处理，未给方向",
    r: "只在特征序列内做包含处理：向上线段的特征序列取「高点取高、低点取高」，向下线段取「高点取低、低点取低」。笔本身的包含处理与特征序列的包含处理是两套，不可混用。",
    s: "chanluns.com 第11课；土匪图文注解版 p.1030（67课「非包含处理」）", f: "canon.seg_feature" },
  { id: "S54", cat: "结构", t: "缺口封闭那一笔必须保留", o: "未涉及",
    r: "有缺口线段做包含处理时，封闭缺口的那一笔不得被合并掉，否则缺口与第二种情况一起消失。本引擎在「带缺口分型 + 反向确认成立」的当刻立即定段，此后该序列不再合并，缺口对必然完整；v1.60.262 起把缺口对两侧的特征元素边界（gap_pair）与缺口确认端点（gap_end_pen）原样留档，统计层直接核对这对边界，全市场 2,171 段缺口终结、被吞 0 段。旧版用「离段终点最近的分型」事后重新合并去判缺口，得出 172/38/32/22/574 等假数，已废。",
    s: "chanluns.com 第11课", f: "canon.seg_feature.gap_lost_n" },
  { id: "S55", cat: "结构", t: "特征序列分型的确认窗口", o: "未涉及",
    r: "找顶底分型按「左一右二」：中项左边至少 1 个元素、右边至少 2 个元素（右二可落在线段终点之后）。窗口不够就只算待确认，不提前定段。",
    s: "chanluns.com 第12课", f: "canon.seg_feature.window_ok_n" },
  { id: "S56", cat: "结构", t: "假定分界点法", o: "未涉及",
    r: "先假设一个分界点，其后出现笔破坏（缺口封闭）即成立为 1 段；假定点之前 2 笔的起始点一并纳入核对。原文的标准段不找假定点，直接找特征序列分型。",
    s: "chanluns.com 第10课；第13课", f: "canon.seg_feature.assume_n" },
  { id: "S57", cat: "中枢", t: "中枢延伸允许的悬空段数", o: "只有提法",
    r: "延伸期间每一段本应与中枢相交，允许最多 2 段悬空不相交；超过 2 段就不能再算同一中枢的延伸。",
    s: "chanluns.com 第18课", f: "canon.pivot_ext" },
  { id: "S58", cat: "中枢", t: "延伸满 9 段升级", o: "只有提法",
    r: "前三段构成中枢区间，其后每段仍与原区间相交为延伸；延伸累计达到 9 段，中枢升级为更大级别中枢。",
    s: "chanluns.com 第18课；阿娇版 p.612", f: "canon.pivot_ext.nine_n" },
  { id: "S59", cat: "中枢", t: "扩张与扩展的区分", o: "未涉及",
    r: "扩张：两个互不重叠的中枢，靠上下相交的连接段连起来，本质是另一种盘整，方向延续扩张之前；扩展：两中枢区间不相交、但波动相互重叠，且必须凑满 9 段。",
    s: "chanluns.com 第19课、第20课", f: "canon.pivot_ext.kuozhang_n" },
  { id: "S60", cat: "中枢", t: "扩张后升级中枢的区间", o: "未涉及",
    r: "升级后的中枢区间取「两中枢上下相交那两段」的重叠区域，而不是两中枢区间的并集；连接段无重叠区时按扩展处理，不给升级区间。",
    s: "chanluns.com 第19课", f: "canon.pivot_ext.zones" },
  { id: "S61", cat: "中枢", t: "不足 9 段升级后的级别", o: "未涉及",
    r: "延伸/扩张/扩展不足 9 段时，升级后的级别比高一级别略小；满 9 段才与高一级别一致。本引擎按延伸/扩张/扩展三分类落了 canon.pivot_ext（见中枢升级分区），升级后的具体级别仍未折算。",
    s: "chanluns.com 第24课", f: "canon.pivot_ext" },
  { id: "S62", cat: "动力", t: "背了又背", o: "原文有提法",
    r: "强势单边里背驰后不反转，修复背驰后继续原方向。判定：背驰段之后 10 根内仍创同向新极值即记「背了又背」。这类背驰只作减仓/观察，不作反手依据。",
    s: "chanluns.com 第23课；青派缠论第17讲", f: "canon.div_repeat" },
  { id: "S63", cat: "动力", t: "MACD 面积是否已结束", o: "未涉及",
    r: "背驰要等 MACD 红蓝柱面积完全结束才确认。口径化：c 段末根柱高 ≤ 段内峰值一半，且最后 3 根连续收缩。不满足就写「未确认」，不冒充背驰成立。",
    s: "chanluns.com 顶级实战·市场陷阱走势分析（课程栏目）", f: "canon.macd_closed" },
  { id: "S64", cat: "买卖点", t: "802 零轴定律", o: "只有提法",
    r: "第一类买点都在 0 轴之下背驰形成；第二类买点是第一次上穿 0 轴后回抽确认形成的（卖点反之）。本引擎按候选日期逐条核对 DIF 位置，只审计不淘汰。",
    s: "土匪图文注解版 p.15（802 缠中说缠的 MACD 定律）", f: "canon.bs_zero" },
  { id: "S65", cat: "动力", t: "背驰-转折三分类", o: "原文有定理",
    r: "某级别趋势背驰只导致三种结果：该趋势最后一个中枢级别扩展、该级别更大级别盘整、该级别以上级别反趋势。v1.60.326 起按此次序后验分类，判不出写「未定」，落 v326.div_outcome3。",
    s: "土匪图文注解版 p.14（70a，29课）", f: "v326.div_outcome3" },
  { id: "S66", cat: "走势", t: "趋势形成的定义", o: "只有提法",
    r: "向上趋势形成 = 第一中枢后出现第三类买点、且形成非背驰的向上；下跌反之。只有中枢抬高不算趋势形成。v1.60.326 起三条件分列（上移中枢 / 其后三买 / 向上背驰），落 v326.trend_confirmed。",
    s: "土匪图文注解版 p.15（803，107课）", f: "v326.trend_confirmed" },
  { id: "S67", cat: "结构", t: "缺口终结必须落定端点", o: "未涉及",
    r: "只有「缺口确认端点」真的落定（gap_end_pen 非空）才算第二种情况终结；一路延伸到末笔、只是带着上一只分型的残留缺口标记的段，不算缺口终结。按此口径，全市场第二种情况由 3,037 段更正为 2,171 段（866 段属延伸带标记）。",
    s: "chanluns.com 第11课；第67课（反向确认）", f: "canon.seg_feature.gap_end_pen" },
  { id: "S68", cat: "走势", t: "同级别分解的口径", o: "原文第38课有定义，实操细则未给",
    r: "同级别分解不需要中枢延伸/扩张/扩展：固定三段一组成中枢，次级别延伸超过 3 段就切成「盘整+盘整」的连接。只在操作级别上做同级别分解，其次级别仍按延伸/扩展处理（原文明确「不需要次级别也同级别分解」）。",
    s: "阿娇版 第38课 p.760-761；chanluns.com 第27课、第29课；青派缠论第18/19/27讲", f: "canon.sl_split" },
  { id: "S69", cat: "走势", t: "盘整+盘整能否连接", o: "原文只给结论，未给判定次序",
    r: "非同级别分解下「盘整+盘整」不算合法连接（中间必须有趋势段）；同级别分解下允许，因为固定三段成组后，延伸超 3 段必然切成两段盘整。判定必须先定分解方式，再谈连接是否合法。",
    s: "阿娇版 第38课 p.761", f: "canon.sl_split.skip_n" },
  { id: "S70", cat: "动力", t: "段内背驰＝次级别盘整背驰", o: "原文有提法，量化口径未给",
    r: "段内背驰只看段内最后一笔与段内最强同向笔的力度比；≤0.5 记「段内力度衰减」。2026-12-27 复算（卡 a-20261224-002）：14 文件池 217 段实盘 53.9% 满足，随机重排零假面 73.4%——零假面比实盘更易满足，等于恒真、对真实结构无区分度；旧版写死的 72.5%（10,995/15,173，v1.60.264 单口径统计）已作废。故该字段 is_signal 恒 false，只当粗筛，真正的段内背驰必须再过次级别中枢确认。层级关系：本级别段内背驰 = 高一等级盘整背驰 = 次级别段内背驰。",
    s: "chanluns.com 第13课、第28课；青派缠论第13讲", f: "canon.seg_inner.weaken_n" },
  { id: "S71", cat: "动力", t: "盘整背驰后的三种演变", o: "原文未分类",
    r: "背驰后 30 根内只有三种结局：原方向延续（创同向新极值，即背了又背）／反转（反向离开中枢边界）／回中枢震荡。判定次序：先判延续，再判反转，最后记回中枢；延续优先于反转，两者不可并列。",
    s: "chanluns.com 第19-21课；青派缠论第14-16讲", f: "canon.pan_evo" },
  { id: "S72", cat: "动力", t: "等 MACD 面积走完的延迟", o: "原文未量化",
    r: "红蓝柱面积未走完不得判背驰，代价是延迟；延迟按「c 段终点 → 面积走完」的根数计量。想提前定，只能用力度背驰或次级别确认替代，且必须显式标「确认未完成」。",
    s: "chanluns.com 顶级实战·市场陷阱走势分析；青派缠论第20讲", f: "canon.div_lag" },
  { id: "S73", cat: "中枢", t: "中枢内部强弱", o: "未涉及",
    r: "用中枢末段力度 / 首段力度分档：≥1.2 强中枢（震荡加剧，容易反向突破）、≤0.8 弱中枢（收敛，容易顺向突破）、其余中性。",
    s: "青派缠论第23讲；chanluns.com 第21课", f: "canon.pivot_str" },
  { id: "S74", cat: "中枢", t: "收敛三角形＝中枢收敛延伸", o: "只在答疑里提过",
    r: "中枢延伸若逐段收敛（连续 3 段振幅 ≤ 前段 × 0.9）就是三角形：中枢压缩越久突破越猛，但回抽与骗线多，不追第一根；三角形也可以构顶，方向必须回到原文判据上确认。",
    s: "阿娇版 p.345 / p.440；chanluns.com 第28课", f: "canon.pivot_tri" },
  { id: "S75", cat: "操作", t: "反转式陷阱：上涨+盘整+下跌", o: "未涉及",
    r: "三段走势类型连成「上涨+盘整+下跌」的反转式，盘整后的下跌最像陷阱：只有盘整段背驰未完成、且中枢未升级两条同时成立时才认陷阱，否则按正常转折处理。v1.60.327 起用走势类型序列（trend_history 末三段）+ 盘整段 MACD 面积是否走完 + 中枢是否升级三项判，落 v327.reversal_trap。",
    s: "chanluns.com 顶级实战·市场陷阱走势分析", f: "v327.reversal_trap" },
  { id: "S76", cat: "操作", t: "选股法则四条", o: "未涉及",
    r: "①只在更大级别趋势向上的股里选，本级别背驰不逆大级别方向；②选上涨段没有背驰的股；③波段与短线先分清，用哪个级别就只认那个级别的买卖点；④开仓前先定止损位。第①条「顺大级别」已落 canon.bsp_trend（MA60 斜率分档 + 增益），②③④仍只登记。",
    s: "chanluns.com 顶级实战·缠论选股法则", f: "canon.bsp_trend" },
  { id: "S77", cat: "结构", t: "缺口回补的真实命中率", o: "原文只有定性（p.241：突破/岛型缺口不补，只有盘整末段衰竭缺口必补）",
    r: "量化：相邻两根K线不重叠即缺口；缺口带落在某段中枢 ZD~ZG 内记「盘整中」，否则记「中枢外」。全市场 80,481 个缺口：盘整中 29,133 个，120 根内回补 90.6%、全样本 94.3%；中枢外 51,348 个，120 根内回补 82.9%、全样本 87.7%；回补根数中位 5 根。两类回补率都过 8 成——**原文「突破缺口不补」在个股日线上不成立**，缺口只能当力度线索（跳空越干脆力度越大），不能当方向依据，更不能据此等回补再进场。",
    s: "土匪图文注解版 p.241（缺口问答）、p.326（跳空缺口形成新中枢）", f: "canon.gap_fill" },
  { id: "S78", cat: "结构", t: "一字板与涨跌停的处理", o: "原文未涉及",
    r: "一字板（当日 high=low）没有博弈价，笔的端点落在这些根上是撮合价而非走势价，不可信。工程口径：一字板与涨跌停单独计数并披露命中笔数，不在这些根上做端点重划，也不把一字板当特征序列元素。全市场 227.5 万根里一字板 4,643 根（0.204%），命中笔 2,258 / 162,059（1.39%）——影响面小但必须明示。",
    s: "原文未涉及；chanluns.com 顶级实战·涨停板处理", f: "canon.limit_bar" },
  { id: "S79", cat: "买卖点", t: "三买回抽深度", o: "原文只定义「反抽不重回中枢」，深度未给",
    r: "深度 =（三买后最低点 − ZG）/（ZG − ZD），三卖取对称，窗口 10 笔；负值即重回中枢、该三买失效。全市场 352 例：失效 66 例（18.75%），存活 286 例，深度中位 0.45 倍中枢高度。回抽越浅越强，但 0.45 说明「刚好不碰 ZG」是常态而非个别。",
    s: "原文第 20 课（第三类买卖点定理）；深度口径本轮补", f: "canon.buy3_pull" },
  { id: "S80", cat: "操作", t: "中枢震荡的笔数与离开方向", o: "原文第 44 课只给「监视器」提法，未量化",
    r: "震荡笔 = 笔的高点与低点全部落在 ZD~ZG 内；离开 = 中枢结束后首笔越过边界 3% 以上。全市场 5,009 座：震荡笔数中位 5 笔，离开 2,749 座（54.9%），其余 2,261 座到样本结束仍在震荡；已离开里上破 1,614 / 下破 1,134，上破占 58.7%。含义：中枢震荡不能预设方向，上破略占优但 41% 会下破，做 T 只能按边界来回做，不押单边。",
    s: "原文第 43/44 课；chanluns.com 第21课", f: "canon.pivot_osc" },
  { id: "S81", cat: "走势", t: "同一份段的多义性差异率", o: "原文承认多义性，未给差异度量",
    r: "同一份段数据下，同级别口径（三段一组不延伸）与延伸口径得到的中枢数并不相同：全市场同级别 7,102 座 vs 延伸 5,009 座，差 41.8%；三段无重叠需后移 671 次。含义：中枢座数不是客观唯一值，报「N 座中枢」必须同时报分解口径；跨股票比较中枢数量必须在同一口径下做。",
    s: "阿娇版第38课 p.760-761；原文第 45 课（走势多义性）", f: "canon.sl_split" },
  { id: "S82", cat: "买卖点", t: "买点后 20 根的真实胜率与随机日基准", o: "原文只给「买点买、卖点卖」的定性，没有概率",
    r: "量化：买点后 20 根收盘为正的比例。全市场买点 1,067 个、已走满 653 个，胜率 80.2%；一买 368/289=78.5%、二买 188/139=73.9%、三买 97/96=99.0%；同一批股票随机日持有 20 根的基准 47.5%，净增益 +32.8pt。读法：买点确有增益，但基准只有 47.5%，说明「拿住 20 天」本身不赚钱，赚的是买点的位置；三买 99% 不能当实时胜率——三买候选的确认发生在回抽未回中枢之后，属后见性口径，样本 97 也小，只作参照。",
    s: "原文第 29 课（买点买、卖点卖）只有定性；胜率、随机日基准、后见性披露本轮补", f: "canon.bsp_perf" },
  { id: "S83", cat: "结构", t: "突破缺口按幅度分档的回补率", o: "原文只说突破缺口不补，未分幅度",
    r: "中枢外缺口 51,348 个按带宽/前收分档：≤0.5% 16,729 个回补 90.3%；0.5-1% 9,705 个 88.6%；1-2% 9,428 个 87.4%；>2% 15,486 个 84.5%。回补率随缺口幅度单调下降，但最宽一档仍有 84.5%，首末两档只差 5.8pt。含义：缺口越大越不容易补——原文的方向对；但「不补」在任何一档都不成立，大缺口只说明突破力度更足，不能据此等不到回补就追。",
    s: "土匪图文注解版 p.241（缺口问答）；分档口径本轮补", f: "canon.gap_bucket" },
  { id: "S84", cat: "动力", t: "背驰要不要看缩量", o: "原文判背驰完全不谈成交量",
    r: "113 个背驰候选按 c 段均量/b 段均量分档，看背驰后 20 笔内是否反向回吐 ≥ 该笔幅度的 50%：<0.5 缩量 35 个，有效 97.1%；0.5-0.8 缩量 23 个，95.7%；≥0.8 未缩量 55 个，87.3%。缩量档比未缩量档高约 10pt，方向一致。结论：成交量不是判据也不进背驰判定，但缩量可以当背驰的加分项；未缩量的背驰要降级看。样本 113 偏小，只作辅助不进信号。",
    s: "原文第 24/27 课背驰判据不谈量；缩量分档本轮补", f: "canon.div_vol" },
  { id: "S85", cat: "结构", t: "线段破坏两情形的实际占比", o: "第 67 课只给两种情况的定义，未给占比",
    r: "26,266 段按终结原因归类：笔破坏（反向笔破线段起点）13,133 段 50.0%；无缺口分型终结 5,286 段 20.1%；有缺口分型终结 3,037 段 11.6%；未终结 2,488 段 9.5%；原因缺失 2,322 段 8.8%。后续力度（下一段振幅/本段振幅）中位：有缺口终结 0.64、无缺口终结 0.79——有缺口终结后接的段更短，缺口式破坏更容易接盘整而不是接趋势。日线上半数线段是笔破坏兜底的，别把「第二种情况」当主流。",
    s: "原文第 67 课；土匪图文注解版 p.330 / p.1055", f: "canon.seg_break" },
  { id: "S86", cat: "操作", t: "涨停次日与连板延续", o: "原文完全不涉及涨跌停",
    r: "41,969 个涨停样本（收盘涨幅 ≥9.8% 粗判，未区分 20%/30% 板）：首板 33,724 个，次日收盘为正 54.1%、中位 +0.95%、次日再涨停 15.7%；连板 8,245 个，次日为正 58.6%、中位 +1.94%、再涨停 36.2%。结论：首板接力接近抛硬币（54.1%），长期做首板不成立；连板才有 36.2% 的再板率，但 63.8% 不板，必须有「次日不板就走」的硬规则，且 20% 板混在一起会低估高标连板率。",
    s: "原文未涉及；chanluns.com 顶级实战·涨停板；口径本轮补", f: "canon.limit_next" },
  { id: "S87", cat: "结构", t: "缺口后多快才成中枢", o: "土匪图文注解版 p.326 只说「最极端的就是跳空缺口后形成新的走势中枢」，没有比例也没有时间",
    r: "80,481 个缺口（中枢外 51,348 / 盘整中 29,133），按缺口当根到其后第一座笔中枢起点的根数分档：有后续中枢可判的 5,750 个里，≤5 根 9.4%、6-20 根 12.1%（合计 21.5%）、21-60 根 20.5%、>60 根 58.0%，中位 33 根；中枢外缺口更慢，20 根内成中枢只有 14.1%（3,503 个）。全样本另有 92.9% 的缺口在其后连一座笔中枢都没等到。结论：缺口后成中枢是少数且慢——「跳空即变盘、马上接新中枢」在日线上不成立，缺口更像原走势内部的一次跳跃；拿它当「新中枢成立」的信号会大量误判。",
    s: "土匪图文注解版 p.326；成中枢时距口径本轮补", f: "canon.gap_pivot" },
  { id: "S88", cat: "买卖点", t: "顺大级别能加多少胜率，以及它和买点的冲突", o: "选股法则第一条只说「只在更大级别趋势向上的股里选」，没有可执行判据，也没有增益数字",
    r: "买点（只取多方向、已走满 20 根）653 个，按 MA60 的 20 根斜率分档：>+1% 向上 76 个胜率 85.5%；<-1% 向下 504 个 79.6%；走平 73 个 79.5%。向上组只占 11.6%，增益 +5.9pt，样本仅 76 个。更硬的发现是分布：63% 的买点（504/653）落在 MA60 明确下行区——这是一买的定义决定的（下跌背驰才有一买），所以「顺大级别」与「抓一买」在结构上天然冲突。可执行读法：一买别急，等 MA60 斜率转平或转正再加；二买、三买才适合用顺大级别过滤。",
    s: "chanluns.com 顶级实战·缠论选股法则第一条；MA60 斜率分档本轮补", f: "canon.bsp_trend" },
  { id: "S89", cat: "动力", t: "中枢突破要不要放量", o: "原文突破只看结构（离开中枢、次级别回抽不回），完全不谈成交量",
    r: "2,831 座段中枢，量比 = 离开笔均量 / 中枢内各笔均量，延续 = 其后 5 笔内同向创出离开笔之外的新高（上破）或新低（下破）：放量 ≥1.5 倍 587 座延续 54.2%；1.0-1.5 倍 646 座 57.4%；缩量 <1.0 倍 1,598 座 57.3%。三档几乎重合，首末只差 3.1pt，且中量与缩量相等。结论：日线上量能对突破延续基本没有区分度——「突破必须放量」不成立，「放量更好」也不成立，量能不能当突破的过滤器，只能看结构。样本 2,831，属明确否证，不进信号。",
    s: "原文第 18/20 课突破只看结构；量能分档本轮补", f: "canon.break_vol" },
  { id: "S90", cat: "均线", t: "均线缠绕的实测占比与位置", o: "第 11 课只有「均线系统」的提法，没说缠绕怎么算、又缠在哪里",
    r: "2,183,626 根可判 K 线，缠绕定义 = 过去 20 根内 MA5 与 MA10 交叉 ≥3 次：缠绕根 845,771 根 = 38.7%，平均每 20 根交叉 2.23 次。段中枢内的 1,325,588 根里缠绕 40.5%，中枢外 858,038 根里 35.9%，中枢内比中枢外高 4.6pt。结论：缠绕主要发生在中枢里（中枢本来就是来回磨），所以「均线一缠绕就要变盘」是误读；缠绕只说明当下在中枢震荡，出中枢之后第一次不再缠绕，才是方向确认。",
    s: "原文第 11 课均线系统；缠绕口径本轮补", f: "canon.ma_knot" },
  { id: "S91", cat: "操作", t: "中阴过渡段的长度分布", o: "第 41/42 课只说「任何级别的顶点后都有对应级别的中阴」，没有长度、没有分布",
    r: "463 对相邻段中枢，过渡段 = 后一座起点笔号 − 前一座终点笔号：中位 6 笔、p90 6 笔、最大 18 笔，全部 ≥3 笔，没有一对是 0 笔（即没有两座段中枢直接接上）。读法：段与段之间不存在「无缝衔接」，最少也隔 3 笔，中位 6 笔；所以「这一段完了马上就是下一段」的预期是错的，中阴必然要耗掉 3-6 笔，级别越大越久。样本 463 对（段中枢本身稀），只作时间成本的参考，不做判据。",
    s: "原文第 41/42 课；土匪图文注解版 p.1154-1155；长度口径本轮补", f: "canon.zy_span" },
  { id: "S92", cat: "买卖点", t: "三买回抽窗口取几笔", o: "第 20/21 课三买只说「次级别回抽不重回中枢」，没有回抽判定要盯几笔；本项目固定 10 笔，从未验过敏感性",
    r: "206 个三买，深度 =（窗口内最低 − ZG）/（ZG − ZD），负值即已重回中枢：窗口 5 笔重回中枢 37.4%、中位深度 0.289；10 笔 47.6%、中位 0.087；20 笔 51.5%、中位 −0.035。10→20 只多 3.9pt，5 笔少判 10.2pt，明显低估。结论：10 笔是折中且够用，无需改口径；更值得注意的是绝对水平——三买「不回中枢」只在约一半样本成立（10 笔 47.6%），原文语气偏绝对，实盘应把「回中枢」当常规分支而不是例外。",
    s: "原文第 20/21 课三买；窗口敏感性本轮补", f: "canon.buy3_win" },
  { id: "S93", cat: "动力", t: "背驰后到底回吐多少", o: "原文只说背驰后「至少回到中枢」，没有回吐比例，也没有分档",
    r: "113 个背驰样本，回吐比 = 其后 20 笔内最大反向幅度 / 背驰笔幅度：<0.382 占 1.8%、0.382-0.5 占 6.2%、0.5-0.618 占 7.1%、0.618-1 占 15.0%、>1（完全回到起涨点）占 69.9%；回吐 ≥50% 的 92.0%，中位回吐 1.58 倍。结论：背驰后的实际反扑远强于原文的最低要求——七成完全回吐、中位 1.58 倍；「背驰后只小回一下」几乎不存在（<0.382 仅 1.8%）。实操含义：背驰点卖出后不要等小回补仓，等回到中枢上沿往往是等不到的。样本 113（背驰本身稀），只作幅度参考。",
    s: "原文背驰与「至少回到中枢」；回吐分档本轮补", f: "canon.div_reb" },
  { id: "S94", cat: "结构", t: "中枢笔数决定突破力度", o: "原文只说中枢延伸不超 9 笔，超过就升级，没有说笔数多少与突破力度有什么关系",
    r: "15,284 座笔中枢，力度 = 离开后 5 笔累计同向幅度 / 中枢高度，延续 = 5 笔内同向破离开笔高低：3-6 笔 7,884 座延续 62.2%、力度 2.84；7-9 笔 3,519 座 59.3%、2.66；≥10 笔 3,881 座 60.4%、2.00。延续率三档只差 3pt（几乎无差别），力度却是单调下降，3-6 笔比 ≥10 笔高 42%。结论：9 笔这条线的实用价值不在成败率而在力度——简洁中枢（3-6 笔）突破后走得远，延伸成十几笔的中枢突破只有 2 倍中枢高度。选股优先 3-6 笔的中枢，≥10 笔的当震荡不追。",
    s: "原文中枢延伸与升级（不超 9 笔）；力度口径本轮补", f: "canon.pv_cnt" },
  { id: "S95", cat: "结构", t: "线段到底有多长", o: "原文只说线段由笔构成、至少三笔，没有长度分布与振幅",
    r: "26,266 段：段内笔数中位 5 笔，各股 p90 的中位 11 笔，短段 ≤3 笔占 42.2%，长段 ≥7 笔占 35.9%；段振幅（段高 − 段低）/ 段低 中位 52.0%。结论：「段 = 三笔」只是下限，实际中位 5 笔、三成半在 7 笔以上，平均一段要走掉半个身位的幅度。所以拿「三笔就成段」去做级别折算会系统性低估次级别跨度；用笔数折算级别时按 5 笔而不是 3 笔算，才接近实测。",
    s: "原文线段定义（至少三笔）；长度与振幅分布本轮补", f: "canon.seg_len" },
  { id: "S96", cat: "动力", t: "缩量新高是不是看跌信号", o: "原文通篇不谈成交量，量价背离属于完全未涉及",
    r: "34,852 个上升笔创出前笔新高：缩量（本笔均量 < 前笔均量 × 0.8）10,148 个占 29.1%，其后 10 根内回撤 ≥ 该笔幅度 50% 的 82.6%；放量组 24,704 个 83.0%。两组只差 0.4pt，方向还相反（缩量组略低）。结论：日线上「缩量新高 = 量价背离 = 要跌」不成立，缩量新高的回撤概率与放量新高完全同档。缩量新高不能当卖出信号，也不能当持有理由；量在日线上对本级别走势没有增量信息，这与 S89 突破量能的结论一致，两条互为佐证。",
    s: "原文不谈成交量；量价背离口径本轮补", f: "canon.vp_div" },
  { id: "S97", cat: "动力", t: "趋势背驰与盘整背驰差多少", o: "第 27/29 课说趋势背驰力度大、盘整背驰力度小，但没有可比的数字",
    r: "113 个背驰（趋势 74 / 盘整 39），回吐比口径同 S93：趋势背驰完全回吐（回到起涨点）74.3%、中位 1.69 倍；盘整背驰 61.5%、中位 1.09 倍。方向与原文一致，差距 12.8pt 不算小。但要注意反面：盘整背驰也有六成以上完全回吐，不能按「小反抽」处理；趋势背驰的中位回吐已达 1.69 倍，等回到中枢上沿再动作，多数情况是等不到的。样本 113，分档后各组 74/39，只作幅度参考。",
    s: "原文第 27/29 课趋势背驰与盘整背驰的力度差别；分档实测本轮补", f: "canon.div_type" },
  { id: "S98", cat: "买卖点", t: "三买回抽的深度分布", o: "原文只要求「次级别回抽不重回中枢」，既没给深度，也没说回抽有多深才算正常（S92 只报了中位）",
    r: "206 个三买，深度 =（窗口内最低 − ZG）/（ZG − ZD）：10 笔窗口 p25 0.024、p50 0.087、p75 0.087；30 笔窗口 p50 −0.035（已回到中枢），回中枢率 51.5%。p50 与 p75 相等，说明分布极偏：回抽要么极浅（不到中枢高度的 9%），要么直接回到中枢，中间地带几乎空档。结论：挂单等「深回抽但不破中枢」多半成交不了；三买只能按「浅回抽即上」或「回中枢重来」两种剧本准备。",
    s: "原文第 20 课三买定义；深度分位本轮补", f: "canon.buy3_dep" },
  { id: "S99", cat: "结构", t: "离开中枢是一笔还是三笔", o: "原文第 17/18 课要求离开段是次级别走势（至少三笔），但没说单笔离开会怎样",
    r: "15,284 座笔中枢：单笔离开（离开笔后三笔无重叠）2,952 座占 19.3%，其后 5 笔内延续 52.5%、力度 2.66；三笔离开 12,332 座占 80.7%，延续 63.1%、力度 2.53。结论：原文的方向被实测支持——没有次级别中枢的单笔离开，突破延续率低 10.7pt，等于三成机会直接假突破。力度反而略高（2.66 vs 2.53），是「一下冲完就完」的形态，不是更强的突破。实操：离开段没做出次级别中枢，别当有效突破追。",
    s: "原文第 17/18 课离开段须为次级别走势；实测后果本轮补", f: "canon.leave_shape" },
  { id: "S100", cat: "结构", t: "一段线段里到底有没有中枢", o: "原文只说段由笔构成，从没说段内必须有中枢；实战常把「段里有中枢」当级别够大的标志",
    r: "26,266 段：段内一座笔中枢都没有的 20,482 段占 78.0%（段长中位 5 笔、振幅中位 43.8%）；含 1 座 4,635 段占 17.6%（中位 9 笔、91.3%）；含 ≥2 座 1,149 段占 4.4%（中位 15 笔、129.8%）。结论：段不必含中枢，近八成段里一座都没有；反过来含中枢的段明显更长更猛。「段内有几座中枢」比「段内几笔」更能代表段的级别与力度，可以当级别折算的辅助判据。",
    s: "原文第 62/65 课线段定义；段与中枢的包含关系本轮补", f: "canon.seg_piv" },
  { id: "S101", cat: "操作", t: "涨停板别：10% 与 20% 能否混算", o: "v266 的涨停统计统一按 9.8% 口径，20% 板被并入，从没分开验过",
    r: "先按板别分档复算（40 只主板 + 40 只创业板/科创，各 1023 根日线，板别按代码定、涨停按各自板幅减 0.2 判）：10cm 板 148 次涨停，次日均 +1.80%、中位 +1.12%、次日收涨 57.4%、再涨停 18.9%、次日跌超 5% 仅 7.4%；20cm 板 82 次，次日均 +4.06%、中位 +1.31%、收涨 56.1%、再涨停 22.0%、但次日跌超 5% 高达 23.2%。再把全部标的按 9.8% 一刀切混算：涨停样本从 230 次膨胀到 630 次（多出的 400 次是 20cm 板的 +9.8%~+19.6%「准涨停」，根本不是涨停），次日中位从 +1.12/+1.31 掉到 +0.11，收涨率从 57% 掉到 50.6%。结论修正 v266：板别对「次日涨不涨」区分度不大（0.9pt 量级），但对「次日波动」区分度极大——20cm 板的次日跌超 5% 概率是 10cm 的 3.1 倍，止损容忍度绝不能共用；而且 20cm 板混进 9.8% 阈值会掺入大量假涨停，把中位收益稀释到接近 0。口径定死：统计按板别分档、只在同一板别内比较，禁止跨板混算。",
    s: "原文未涉及；chanluns.com 顶级实战·涨停板；v344 分档复算（10cm 148 次 / 20cm 82 次 / 一刀切 630 次）", f: "canon.limit_board" },
  { id: "S102", cat: "操作", t: "涨停次日：开盘走还是收盘走", o: "打板战法讲「次日有溢价就出」，但没给「开盘出 vs 拿到收盘」的实测差",
    r: "40 只主板 ×1023 根日线共 148 次涨停：次日开盘溢价均 +2.26%、中位 +1.36%，高开（>0）占 68.2%，开盘即涨停 14.2%；开盘→收盘均 -0.43%、中位 -0.89%，日内收跌占 54.1%。剔除 14.2% 开盘涨停的样本后，开盘卖 +0.98% vs 收盘卖 +0.86%，只差 0.12pp（未计手续费）。结论：涨停次日的钱主要在「开盘那一下」，盘中平均是回吐的——不是收盘更差，而是开盘价已经把溢价给完了。实操：有溢价先减/先走，别指望拿到收盘再多赚；唯一值得留的是开盘就封涨停（14.2%），那属于连板逻辑、按连板规则处理。",
    s: "游资打板战法「次日溢价 3%~5% 就出」；开盘 vs 收盘的量化差本轮补", f: "canon.limit_next_open" },
  { id: "S103", cat: "操作", t: "打板后该拿几天", o: "打板战法只说「次日有溢价就出」，但首板、2 连板、3 板+ 的持有周期从没分开量过",
    r: "40 只主板 139 次涨停 + 40 只创业板/科创 75 次，按「涨停收盘买入、持有到第 N 日收盘」统计：10cm 全部 1 日 +1.97%（胜率 58%）、2 日 +1.79%（52%）、3 日 +1.09%（47%）、5 日 −0.08%、10 日 −0.36%；分连板：首板 1 日 +1.69%/2 日 +1.81%/3 日 +1.67%（拿 2 天最优）、2 连板 1 日 +3.17%/2 日 +4.31%/3 日 +0.40%（第 3 天归零）、3 板+ 1 日 +3.12% 但 2 日 −5.81%、5 日 −7.27%、第 2 日起胜率 0%（样本 7 次）。20cm 全部 1 日 +4.03%、3 日 −1.77%；20cm 首板 1 日 +4.99%。次日开盘溢价 10cm +2.45% / 20cm +4.77%，都高于持有 1 日的收盘收益。结论：持有周期必须按连板数分档——首板 1~2 天、2 连板 2 天、3 板+ 次日走、20cm 一律 1 天；越往后拿，期望越低、回撤越大（3 板+ 5 日内均最大回撤 −8.98%）。另：日线判不出「开板回封」（139 次里 137 次最低价都低于涨停价），这条特征只有分时数据能分。",
    s: "游资打板战法「次日溢价就出」；分连板与板别的持有周期本轮补（v345）", f: "canon.limit_hold" },
  { id: "S104", cat: "操作", t: "持仓怎么按打板周期提示卖出", o: "S103 只给了「拿几天」的分档结论，持仓页却仍只说浮亏多少，没有「这笔现在第几天、还剩几天、今天该不该走」", 
    r: "把 S103 的档位套到真实持仓：以买入日 K 线判板别（10/20/30/5cm）与连板高度（首板/2 连板/3 板+），换算持有第几天，再按档位给到期日。全样本复算（40 只主板 139 次 + 40 只创业板/科创 75 次）：按档位到期收盘卖，10cm 均 +2.24%、胜率 55.4%（一律拿 5 天 −0.08%）；20cm 均 +4.03%（一律拿 5 天 −3.29%）。分档：首板到期（第 2 日）+1.81% vs 拿 5 天 +0.49%；2 连板（第 2 日）+4.31% vs −0.76%；3 板+（第 1 日）+3.12% vs −7.27%；20cm（第 1 日）+4.03% vs −3.29%。另有三条优先级高于「没到期」的即时卖出：跌破登记止损、跌破买入日最低价（破板走弱）、3 板+ 已到次日。T+1 约束下最早可卖是买入次日，买入当日只提示「明日开盘走」。", 
    s: "S103 分档统计 + 本轮全样本规则复算（tools/_v346_rule.py）；持仓模块实测（002026 买入 2026-12-04）", f: "canon.hold_window" },
  { id: "S105", cat: "操作", t: "持仓巡检该不该自动跑、多久跑一次", o: "S104 把「拿几天」接到了持仓，但要人手点刷新才更新；盘中价格在动，隔一小时再看不等于没风险，自动跑又怕瞎跑、怕封接口、怕拿到空结果就误报", 
    r: "巡检节律按「有成交的时段才有新信息」定：默认周一到周五、每 30 分钟、只在 9:30-11:30 与 13:00-15:00 两个连续竞价时段跑，收盘后与周末不跑（收盘价已定，重算不会变）。单轮流程：腾讯实时行情刷现价 → 强制重取日线（不吃 3 小时缓存，否则判断停在昨天）→ 按 S104 档位重算「第几天/还剩几天」→ 汇总该走的笔数。三条硬约束：①同一时刻只允许一轮在跑，重复请求排队而不是直接回调空结果（否则会把「没取到」误报成「没到卖出窗口」）；②日线全部取不到时明确说「本轮无法判断」，不许给出「安全」结论；③这是页面内定时器（30 秒轮询是否到点 + 回前台补跑一次），杀进程后不跑，所以卡面与报告都写明「不是系统级后台任务」。",
    s: "S104 周期档位 + 本轮实测（tools/_v347_auto.js 24 项调度单测；tools/_v347_page.js 真实行情两笔持仓自动跑通）", f: "canon.hold_auto" },
  { id: "S106", cat: "买卖点", t: "买卖点的失效价到底该定在哪", o: "原文对每类买卖点的失效写的是「价位」（一买跌破背驰低点、二买跌破一买低点、三买回试跌回 ZG），引擎里却只有 bsp_state = invalidated 这个事后状态——下单当时看不到「跌到哪这条信号就作废」，只能等它已经失效了再告诉用户", 
    r: "按原文把三类失效位分别落成价：一买 = 该背驰低点本身；二买 = 第一类买点低点（L1606-1611「不能跌破第一类买点的低点」）；三买 = 中枢上沿 ZG（L1548「回试低点不跌破 ZG」）；卖点镜像；中枢破位观察用 ZG 作废线。64 只日线 460 根、88 个候选、20 根观察窗的真实结果：三买 15 例失效价被打掉 46.7%，打掉后 10 根内继续跌中位 5.01%（P25 2.75 / P75 7.67），只有 14.3% 回到三买价位——三类点的失效是「真废」；二买 11 例打掉 54.5%、继续跌中位 1.36%、83.3% 会回到信号价；一买 18 例打掉 44.4%、继续跌 0.84%、100% 回到买点价——一/二类点破位只是「信号作废」，价格多半还会反抽，不能当清仓线用；三卖 34 例打掉 20.6%、继续涨中位 7.56%、0% 回到信号价；中枢破位观察 8 例打掉 75%、继续涨中位 17.34%（P75 58.52），破位被推翻后往往是一波上涨。", 
    s: "原文第 18 课 L1548、第 21 课 L1606-1611；本轮全样本核验 tools/_v348_fail.js（64 只日线 460 根 / 88 例）", f: "canon.fail_price" },
];

/* v1.60.265 第十批：买卖点实测 / 缺口分档 / 背驰量能 / 线段破坏两情形 / 涨停次日。
   共同点：原文只给定性结论，或者明确不谈（成交量），这里用真实行情补 base rate。
   口径一律写进 out.note，页面与条目 S82-S86 同源。 */

/* S82 三类买点后 20 根的真实收益：原文只说「买点买，卖点卖」，没有概率。
   同时给同一批股票的「随机日持有 20 根」基准：买点价都锚在局部低点，不减去基准的胜率没有意义。 */
function bspPerfStats(cands, klines, hold) {
  const H = hold || 20;
  const out = { n: 0, closed: 0, open: 0, win: null, med_ret: null, med_mfe: null, med_mae: null,
    one_n: 0, one_win: null, two_n: 0, two_win: null, three_n: 0, three_win: null,
    base_n: 0, base_win: null, base_med: null,
    sell_n: 0, hold: H,
    note: "买点后 " + H + " 根收盘：收益 = 收盘/买点价 − 1，胜 = 收益 > 0；未走满 " + H + " 根记「未走完」不计胜率。基准 = 同一只股票每隔 5 根取一个随机日、持有 " + H + " 根的胜率；买点价都锚在局部低点，必须减掉基准才算增益。A股不能做空，卖点只计数不计收益",
    src: "原文第 29 课只有定性；概率分布与随机日基准本轮补" };
  if (!cands || !cands.length || !klines || !klines.length) return out;
  const di = {};
  for (let i = 0; i < klines.length; i++) di[klines[i].date] = i;
  const rets = [], wins = [], mfes = [], maes = [];
  const g = { one: [], two: [], three: [] };
  for (let i = 0; i < cands.length; i++) {
    const c = cands[i];
    if (!c || !c.type) continue;
    if (c.dir !== "多") { out.sell_n++; continue; }
    const t = di[c.date];
    if (t == null || !(c.price > 0)) continue;
    out.n++;
    if (t + H >= klines.length) { out.open++; continue; }
    out.closed++;
    const ret = klines[t + H].close / c.price - 1;
    let mfe = -1e9, mae = 1e9;
    for (let k = t + 1; k <= t + H; k++) {
      const r = klines[k].high / c.price - 1, d = klines[k].low / c.price - 1;
      if (r > mfe) mfe = r;
      if (d < mae) mae = d;
    }
    rets.push(ret); mfes.push(mfe); maes.push(mae);
    const win = ret > 0 ? 1 : 0;
    wins.push(win);
    if (/一买/.test(c.type)) g.one.push(win);
    else if (/二买/.test(c.type)) g.two.push(win);
    else if (/三买/.test(c.type)) g.three.push(win);
  }
  const base = [];
  for (let t = 0; t + H < klines.length; t += 5) {
    const a = klines[t].close;
    if (!(a > 0)) continue;
    base.push(klines[t + H].close > a ? 1 : 0);
  }
  const rate = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const bmed = [];
  for (let t = 0; t + H < klines.length; t += 5) {
    const a = klines[t].close;
    if (!(a > 0)) continue;
    bmed.push(klines[t + H].close / a - 1);
  }
  out.win = rate(wins); out.med_ret = med(rets); out.med_mfe = med(mfes); out.med_mae = med(maes);
  out.one_n = g.one.length; out.one_win = rate(g.one);
  out.two_n = g.two.length; out.two_win = rate(g.two);
  out.three_n = g.three.length; out.three_win = rate(g.three);
  out.base_n = base.length; out.base_win = rate(base); out.base_med = med(bmed);
  return out;
}

/* S83 突破缺口按幅度分档：v264 只分了盘整中/中枢外，没问「缺口越大是否越不补」。 */
function gapBucketStats(klines, pivots) {
  const out = { n: 0, out_n: 0,
    b05_n: 0, b05_fill: null, b10_n: 0, b10_fill: null, b20_n: 0, b20_fill: null,
    bxx_n: 0, bxx_fill: null, med_bars: null,
    note: "只统计中枢外（突破性）缺口；缺口幅度 = 缺口带宽 / 前一根收盘，档位 0.5% / 1% / 2%；回补 = 全样本内任一根重新触及缺口起点价，回补根数走中位",
    src: "土匪图文注解版 p.241；chanluns.com 第 34 课（缺口分类）" };
  if (!klines || klines.length < 3) return out;
  const pivs = pivots || [];
  const inPivot = (lo, hi) => {
    for (let i = 0; i < pivs.length; i++) {
      const p = pivs[i];
      if (p.ZD == null || p.ZG == null) continue;
      if (lo >= p.ZD - 1e-6 && hi <= p.ZG + 1e-6) return true;
    }
    return false;
  };
  const rows = [];
  for (let i = 1; i < klines.length; i++) {
    const a = klines[i - 1], b = klines[i];
    if (!(b.low > a.high) && !(b.high < a.low)) continue;
    const up = b.low > a.high;
    const lo = up ? a.high : b.high, hi = up ? b.low : a.low;
    if (inPivot(lo, hi)) continue;
    let fb = -1;
    for (let k = i + 1; k < klines.length; k++) {
      const c = klines[k];
      if (up ? c.low <= a.high + 1e-6 : c.high >= a.low - 1e-6) { fb = k - i; break; }
    }
    const amp = a.close > 0 ? (hi - lo) / a.close : 0;
    rows.push({ amp: amp, f: fb });
  }
  const rate = (a) => a.length ? a.filter(x => x.f > 0).length / a.length : null;
  const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const b05 = rows.filter(r => r.amp <= 0.005), b10 = rows.filter(r => r.amp > 0.005 && r.amp <= 0.01);
  const b20 = rows.filter(r => r.amp > 0.01 && r.amp <= 0.02), bxx = rows.filter(r => r.amp > 0.02);
  out.out_n = rows.length; out.n = rows.length;
  out.b05_n = b05.length; out.b05_fill = rate(b05);
  out.b10_n = b10.length; out.b10_fill = rate(b10);
  out.b20_n = b20.length; out.b20_fill = rate(b20);
  out.bxx_n = bxx.length; out.bxx_fill = rate(bxx);
  out.med_bars = med(rows.filter(r => r.f > 0).map(r => r.f));
  return out;
}

/* S84 背驰要不要看缩量：原文不用成交量，这里量化「缩量是否提升背驰有效率」。 */
function divVolStats(divs, pens, klines, hold) {
  const H = hold || 20;
  const out = { n: 0, v50_n: 0, v50_hit: null, v80_n: 0, v80_hit: null, v100_n: 0, v100_hit: null,
    all_hit: null, med_rev: null, hold: H,
    note: "背驰有效 = 背驰笔结束后 " + H + " 笔内反向回吐 ≥ 该笔幅度的 50%；缩量档按 vol_ratio（c 段均量 / b 段均量）分 <0.5 / 0.5-0.8 / ≥0.8",
    src: "原文第 24/27 课背驰判据不谈成交量；缩量分档本轮补" };
  if (!divs || !divs.length || !pens || !pens.length) return out;
  const revs = [];
  const g = { v50: [], v80: [], v100: [] };
  for (let i = 0; i < divs.length; i++) {
    const d = divs[i];
    if (!d || d.c_pen == null || d.vol_ratio == null) continue;
    const cp = pens[d.c_pen];
    if (!cp || !(cp.end_price > 0) || !(cp.start_price > 0)) continue;
    const endP = cp.end_price, startP = cp.start_price;
    const amp = Math.abs(endP - startP) / endP;
    const lim = Math.min(pens.length - 1, d.c_pen + H);
    let mn = 1e18, mx = -1e18;
    for (let k = d.c_pen + 1; k <= lim; k++) {
      const p = pens[k];
      if (!p) continue;
      if (p.low < mn) mn = p.low;
      if (p.high > mx) mx = p.high;
    }
    if (mn > 1e17 || mx < -1e17) continue;
    const rev = d.dir === "up" ? (endP - mn) / endP : (mx - endP) / endP;
    if (!(rev >= 0)) continue;
    out.n++;
    revs.push(rev);
    const hit = rev >= 0.5 * amp ? 1 : 0;
    const vr = d.vol_ratio;
    if (vr < 0.5) g.v50.push(hit);
    else if (vr < 0.8) g.v80.push(hit);
    else g.v100.push(hit);
  }
  const rate = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  out.v50_n = g.v50.length; out.v50_hit = rate(g.v50);
  out.v80_n = g.v80.length; out.v80_hit = rate(g.v80);
  out.v100_n = g.v100.length; out.v100_hit = rate(g.v100);
  out.all_hit = rate([].concat(g.v50, g.v80, g.v100));
  out.med_rev = med(revs);
  return out;
}

/* S85 线段破坏两情形（第 67 课：笔破坏 / 线段破坏）在日线上的实际占比与后续力度。 */
function segBreakStats(segments) {
  const out = { n: 0, gap_n: 0, nogap_n: 0, pen_n: 0, open_n: 0, other_n: 0,
    med_next_gap: null, med_next_nogap: null,
    note: "按 segments[].termination_reason 归类：有缺口分型→缺口分支；无缺口分型→无缺口分支；反向笔突破线段起点→笔破坏分支；未终结单列；reason 为空或未命中记 other。后续力度 = 下一段振幅 / 本段振幅",
    src: "原文第 67 课、土匪图文注解版 p.330 / p.1055" };
  if (!segments || !segments.length) return out;
  out.n = segments.length;
  const ratios = { gap: [], nogap: [] };
  for (let i = 0; i < segments.length; i++) {
    const s = segments[i], r = String(s.termination_reason || "");
    let kind = "";
    if (/未终结/.test(r)) { out.open_n++; continue; }
    if (/反向笔突破线段起点/.test(r)) { out.pen_n++; kind = ""; }
    else if (/有缺口/.test(r)) { out.gap_n++; kind = "gap"; }
    else if (/无缺口/.test(r)) { out.nogap_n++; kind = "nogap"; }
    else { out.other_n++; kind = ""; }
    if (kind && i + 1 < segments.length) {
      const cur = Math.abs((s.high || 0) - (s.low || 0));
      const nx = Math.abs((segments[i + 1].high || 0) - (segments[i + 1].low || 0));
      if (cur > 0 && nx > 0) ratios[kind].push(nx / cur);
    }
  }
  const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  out.med_next_gap = med(ratios.gap);
  out.med_next_nogap = med(ratios.nogap);
  return out;
}

/* S86 涨停次日：原文完全不谈涨跌停，打板/接力必须有自己的 base rate。 */
function limitNextStats(klines, thresh) {
  const TH = thresh || 0.098;
  const out = { n: 0, first_n: 0, first_win: null, first_med: null, first_limit: null,
    cont_n: 0, cont_win: null, cont_med: null, cont_limit: null, gap_med: null,
    note: "涨停 = 收盘/前收 − 1 ≥ 9.8%（未区分 20%/30% 板，20% 板首日涨停会被计入、次日 +9.8% 以下不算涨停）；连板 = 前一日也涨停；次日收益 = 次日收盘/当日收盘 − 1",
    src: "原文未涉及；chanluns.com 顶级实战·涨停板" };
  if (!klines || klines.length < 3) return out;
  const first = [], cont = [];
  const gaps = [];
  for (let i = 1; i + 1 < klines.length; i++) {
    const pc = klines[i - 1].close, cc = klines[i].close;
    if (!(pc > 0)) continue;
    if (!((cc / pc - 1) >= TH)) continue;
    out.n++;
    const nxt = klines[i + 1];
    const r = nxt.close / cc - 1;
    const isLimit = (nxt.close / cc - 1) >= TH ? 1 : 0;
    const isCont = (cc / pc - 1) >= TH && i >= 2 && (pc / klines[i - 2].close - 1) >= TH;
    gaps.push(nxt.open / cc - 1);
    if (isCont) { cont.push({ r: r, lim: isLimit }); }
    else { first.push({ r: r, lim: isLimit }); }
  }
  const rate = (a) => a.length ? a.filter(x => x.r > 0).length / a.length : null;
  const limRate = (a) => a.length ? a.reduce((x, y) => x + y.lim, 0) / a.length : null;
  const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  out.first_n = first.length; out.first_win = rate(first);
  out.first_med = med(first.map(x => x.r)); out.first_limit = limRate(first);
  out.cont_n = cont.length; out.cont_win = rate(cont);
  out.cont_med = med(cont.map(x => x.r)); out.cont_limit = limRate(cont);
  out.gap_med = med(gaps);
  return out;
}

function canonLibStats() {
  const byCat = {}; let calc = 0;
  for (let i = 0; i < CANON_SUPPLEMENT.length; i++) {
    const e = CANON_SUPPLEMENT[i];
    byCat[e.cat] = (byCat[e.cat] || 0) + 1;
    if (e.f) calc++;
  }
  return { n: CANON_SUPPLEMENT.length, calc_n: calc, by_cat: byCat };
}

/* S06/S07/S11：严格旧笔 / 新笔双口径。
   v1.60.381 修正：旧版把 minGap=3 叫「旧笔」、minGap=2 叫「新笔」，还把索引差写死 >=3，
   两条口径实际画出同一套笔（实测差值恒为 0/极少）。现在按原文各画各的：
   旧笔 = 至少 1 根独立 K（raw gap 1、合并索引差 2）；新笔 = 至少 3 根（raw gap 3、索引差 3）。 */
function penCaliberOf(pro, fractals, pens, minGap) {
  const out = {
    old_n: null, new_n: null, diff: null, looser_ok: null, err: null,
    old_gap: 1, new_gap: 3, old_idx_gap: 2, new_idx_gap: 3,
    old_rule: "严格旧笔：顶底分型之间至少 1 根独立 K（第 62 课）",
    new_rule: "新笔：顶底不共用 K，且最高/最低之间至少 3 根 K",
    current_rule: (minGap === 1 ? "严格旧笔" : "新笔"),
    src: "第 62 课；图解 p.38；chanluns.com 第4课"
  };
  try {
    const saveRepair = buildPens.lastRepair;
    out.old_n = buildPens(pro, fractals, 1, 2).length;
    out.new_n = buildPens(pro, fractals, 3, 3).length;
    buildPens.lastRepair = saveRepair;
    out.diff = out.new_n - out.old_n;
    out.looser_ok = out.new_n <= out.old_n;
    out.monotonic_note = out.looser_ok ? null : "新笔笔数多于严格旧笔（笔破坏合并路径不同），属口径对照例外，不构成不变量违例";
  } catch (e) {
    out.err = String((e && e.message) || e);
  }
  return out;
}

/* S09：笔的当下模式（1,1 / 1,0 / -1,0 / -1,1），教材 p.36-37 */
function penModeOf(pens, fractals) {
  const out = { code: null, dir: null, settled: null, state: null, src: "图解 p.36-37" };
  if (!pens.length && !fractals.length) return out;
  const lp = pens.length ? pens[pens.length - 1] : null;
  const lf = fractals.length ? fractals[fractals.length - 1] : null;
  if (lf && (!lp || lf.idx !== lp.end_idx)) {
    out.dir = lf.type === "top" ? 1 : -1;
    out.settled = 0;
    out.state = (out.dir === 1 ? "顶分型待定" : "底分型待定");
  } else if (lp) {
    out.dir = lp.dir === "up" ? 1 : -1;
    out.settled = 1;
    out.state = (out.dir === 1 ? "向上笔延伸" : "向下笔延伸");
  }
  if (out.dir !== null) out.code = out.dir + "," + out.settled;
  return out;
}

/* S10：笔的缺口统计。只统计、不据此改笔（原文与教材都只把缺口当「可处理为一笔」的许可）。 */
function penGapStats(klines, pens) {
  /* v1.60.260：只认「笔与笔的交界处」的缺口，且必须跳过前一笔的起点，
     才是 chanluns.com 第5课说的「缺口反向跨越式升破/跌破前一笔起始点」。
     旧写法把笔内任意同向缺口都算进来，实测 92% 命中，等于没筛。 */
  const res = { gap_n: 0, up_n: 0, down_n: 0, boundary_n: 0, cross_start_n: 0, cross_list: [] };
  if (!klines || klines.length < 2) return res;
  const isGapUp = (i) => klines[i].low > klines[i - 1].high + 1e-9;
  const isGapDown = (i) => klines[i].high < klines[i - 1].low - 1e-9;
  for (let i = 1; i < klines.length; i++) {
    if (isGapUp(i)) { res.up_n++; res.gap_n++; }
    else if (isGapDown(i)) { res.down_n++; res.gap_n++; }
  }
  if (!pens || pens.length < 2) { res.note = "笔数不足 2，无笔边界缺口"; return res; }
  for (let k = 1; k < pens.length; k++) {
    const p = pens[k], pv = pens[k - 1];
    const b = (p.raw_start_idx == null) ? p.start_idx : p.raw_start_idx;
    if (b == null || b < 1 || b >= klines.length) continue;
    const wantUp = p.dir === "up";
    if (wantUp && !isGapUp(b)) continue;
    if (!wantUp && !isGapDown(b)) continue;
    res.boundary_n++;
    const crossed = wantUp ? (klines[b].low > pv.start_price + 1e-9)
      : (klines[b].high < pv.start_price - 1e-9);
    if (crossed) {
      res.cross_start_n++;
      if (res.cross_list.length < 12) res.cross_list.push({ date: klines[b].date, pen: k, dir: wantUp ? "向上" : "向下", gap_px: round4(wantUp ? klines[b].low - klines[b - 1].high : klines[b - 1].low - klines[b].high) });
    }
  }
  res.note = "只认笔交界处的缺口；跨越前一笔起点才计数（缺口可处理为一笔的许可，不是强制）";
  return res;
}

/* S14/S15/S16/S17：线段终结的两种情况分类 */
function segCaseStats(segments) {
  /* v1.60.260 修正：主口径线段（feature_norm）的终结信息在 fractal_type + gap，
     v259 读的 term_by 只存在于并集版对照数据上——所以上一版「真实数据 0 例触发」
     是读错字段得出的假结论，本轮按真实字段重算。 */
  const dist = {}, gaps = {};
  let c1 = 0, c2 = 0, t6 = 0, other = 0, confirmedByReason = 0;
  for (let i = 0; i < (segments || []).length; i++) {
    const s = segments[i] || {};
    const ft = String(s.fractal_type === undefined ? "undefined" : s.fractal_type);
    const gp = String(s.gap);
    const key = ft + "|gap=" + gp;
    dist[key] = (dist[key] || 0) + 1;
    gaps[gp] = (gaps[gp] || 0) + 1;
    if (ft === "top" || ft === "bottom") {
      if (s.gap === true) { c2++; if (/反向确认/.test(String(s.termination_reason || ""))) confirmedByReason++; }
      else if (s.gap === false) c1++;
      else other++;
    } else if (ft === "broken_by_reverse") t6++;
    else other++;
  }
  return {
    total: (segments || []).length, case1_n: c1, case2_n: c2, t6_n: t6, other_n: other,
    case2_confirmed_n: confirmedByReason, gap_dist: gaps, dist: dist,
    note: "第一种=特征序列无缺口、分型成立即成段；第二种=有缺口、须反向特征序列确认后成段（本字段按 fractal_type+gap 统计）；T6=反向笔突破线段起点的兜底终结",
    src: "图解 p.46 / p.51；阿娇版 p.760"
  };
}

/* S19/S20/S21/S29：中枢三态（延续 / 扩张 / 新生） */
function pivotModeStats(pivotsSeg) {
  const zs = pivotsSeg || [];
  const res = { total: zs.length, yanxu_n: 0, kuozhang_n: 0, xinsheng_n: 0, dist: {}, list: [] };
  for (let i = 0; i < zs.length; i++) {
    const c = zs[i].count || 0;
    const m = c >= 9 ? "扩张" : "延续";
    if (m === "扩张") res.kuozhang_n++; else res.yanxu_n++;
    if (res.list.length < 12) res.list.push({ start: zs[i].start_date || null, end: zs[i].end_date || null, seg_count: c, mode: m });
  }
  for (let i = 1; i < zs.length; i++) {
    const a = zs[i - 1], b = zs[i];
    if (b.ZD > a.ZG + 1e-9 || b.ZG < a.ZD - 1e-9) res.xinsheng_n++;
  }
  res.dist = { 延续: res.yanxu_n, 扩张: res.kuozhang_n, 新生: res.xinsheng_n };
  res.note = "段数 3~8 记延续、≥9 记扩张（九段成大中枢）；相邻中枢不重叠记新生（趋势）";
  res.src = "图解 p.90；阿娇版 p.612";
  return res;
}

/* S22/S24/S26：走势类型与完成度 */
function trendStateOf(sysPivots, segments) {
  const zs = sysPivots || [], sg = segments || [];
  const out = { state: "未完成", pivots_n: zs.length, segs_n: sg.length, done: false, basis: [] };
  if (!zs.length) { out.state = "未完成"; out.basis.push("无本级别中枢"); return out; }
  const z = zs[zs.length - 1], pv = zs.length > 1 ? zs[zs.length - 2] : null;
  if (pv && z.ZD > pv.ZG + 1e-9) { out.state = "上涨趋势"; out.basis.push("相邻中枢不重叠且抬高"); }
  else if (pv && z.ZG < pv.ZD - 1e-9) { out.state = "下跌趋势"; out.basis.push("相邻中枢不重叠且下移"); }
  else { out.state = "盘整"; out.basis.push(pv ? "相邻中枢区间重叠" : "仅一个中枢"); }
  const hasPivot = zs.length >= 1, hasThreeSeg = sg.length >= 3;
  out.done = hasPivot && hasThreeSeg;
  out.basis.push("中枢 " + zs.length + " 座 / 线段 " + sg.length + " 段，三段门槛 " + (hasThreeSeg ? "满足" : "不满足"));
  out.note = "完成=至少一个本级别中枢且至少三段次级别走势类型（定理二）；不预测方向";
  out.src = "阿娇版 p.84；图解 p.66 / p.90";
  return out;
}

/* S33/S37：背驰前的黄白线零轴回拉（教材把「回拉 0 轴」当背驰成立的前提之一） */
function zeroPullOf(macd, pens, div, ratioCap) {
  /* v1.60.260：口径修正。原写法取 b→c 窗口内 min|DIF|，但任何跨零轴的窗口最小值都≈0
     （实测 23/23 恒为 true），等于没判。改看「回抽低点」——c 段起点那一根的 |DIF|
     占窗口最大 |DIF| 的比例：黄白线真的回拉到 0 轴附近，这个比值才会小。 */
  const cap = Number(ratioCap) || 0.2;
  const out = { available: false, zero_pull: null, ratio: null, cap: cap, dif_at_pull: null, max_abs_dif: null,
    note: null, src: "图解 p.107；阿娇版 第24课" };
  if (!div || !macd || !macd.dif || !pens || !pens.length) { out.note = "无背驰记录，无法判断零轴回拉"; return out; }
  const b = pens[div.b_pen], c = pens[div.c_pen];
  if (!b || !c) { out.note = "背驰的 b/c 段索引越界"; return out; }
  const rStart = (x, which) => (which === "start"
    ? (x.raw_start_idx == null ? x.start_idx : x.raw_start_idx)
    : (x.raw_end_idx == null ? x.end_idx : x.raw_end_idx));
  const w0 = Math.max(0, Math.min(rStart(b, "start"), rStart(c, "start")));
  const w1 = Math.min(macd.dif.length - 1, Math.max(rStart(b, "end"), rStart(c, "end")));
  let maxAbs = 0;
  for (let i = w0; i <= w1; i++) maxAbs = Math.max(maxAbs, Math.abs(macd.dif[i] || 0));
  const cStart = Math.min(macd.dif.length - 1, Math.max(0, rStart(c, "start")));
  const difPull = Math.abs(macd.dif[cStart] || 0);
  if (!maxAbs) { out.note = "DIF 全为 0，无法计算回拉比"; return out; }
  out.available = true;
  out.dif_at_pull = round4(macd.dif[cStart]);
  out.max_abs_dif = round4(maxAbs);
  out.ratio = round4(difPull / maxAbs);
  out.zero_pull = (difPull / maxAbs) <= cap;
  out.note = "回抽低点 |DIF| / 窗口最大 |DIF| ≤ " + cap + " 视为黄白线回拉过 0 轴（阈值 0.2 属参数层口径，非原文给出）";
  return out;
}

/* S39：防狼术（MACD 黄白线双在 0 轴下 = 空头主导，一律不买） */
function fanglangOf(macd) {
  const out = { dif: null, dea: null, state: "无法判断", block_long: null, block_short: null, note: null, src: "图解 p.122；阿娇版 第103课" };
  if (!macd || typeof macd.dif !== "number" || typeof macd.dea !== "number") { out.note = "MACD 缺值"; return out; }
  out.dif = round4(macd.dif); out.dea = round4(macd.dea);
  if (macd.dif < 0 && macd.dea < 0) { out.state = "空头主导"; out.block_long = true; out.block_short = false; }
  else if (macd.dif > 0 && macd.dea > 0) { out.state = "多头主导"; out.block_long = false; out.block_short = true; }
  else { out.state = "零轴分歧"; out.block_long = false; out.block_short = false; }
  out.note = "只做过滤不改判定：空头主导期所有多头候选只标注不升级；多头主导期不看空。";
  return out;
}

/* S28：三类买卖点的位置与重合审计 */
function bsOverlapAudit(cands, sysPivots) {
  const cs = cands || [], zs = sysPivots || [];
  const res = { n: cs.length, third_above_bad: 0, third_below_bad: 0, one_two_overlap: 0,
    best_v: 0, one_three_overlap: 0, best_v_list: [], bad: [] };
  const byType = {};
  for (const c of cs) {
    byType[c.type] = (byType[c.type] || 0) + 1;
    const z = (c.pivot_idx != null) ? zs[c.pivot_idx] : null;
    if (!z) continue;
    if (c.type === "三买候选" && c.price != null && c.price < z.ZG - 1e-9) {
      res.third_above_bad++; if (res.bad.length < 8) res.bad.push({ type: c.type, date: c.date, price: c.price, ZG: z.ZG });
    }
    if (c.type === "三卖候选" && c.price != null && c.price > z.ZD + 1e-9) {
      res.third_below_bad++; if (res.bad.length < 8) res.bad.push({ type: c.type, date: c.date, price: c.price, ZD: z.ZD });
    }
  }
  const d1 = cs.filter(c => c.type === "一买候选" || c.type === "类一买候选").map(c => String(c.date));
  const d2 = cs.filter(c => c.type === "二买候选").map(c => String(c.date));
  const d1s = cs.filter(c => c.type === "一卖候选" || c.type === "类一卖候选").map(c => String(c.date));
  const d2s = cs.filter(c => c.type === "二卖候选").map(c => String(c.date));
  for (const d of d2) if (d1.indexOf(d) >= 0) res.one_two_overlap++;
  for (const d of d2s) if (d1s.indexOf(d) >= 0) res.one_two_overlap++;
  /* v1.60.321 原文重合关系补强（图解 p.88-89）：
     ① 一买与二买绝无重合（同一时点不可能既是一买又是二买）——原有 one_two_overlap 按同日判定；
     ② 二买与三买可以重合：二买的回抽低点没有回到原中枢（价在 ZG 之上），这一次回抽本身就满足三买，
        是原文里唯一的「重合」，也是最强的一种 V 型（回抽不进中枢 + 次级别买点成立）；二卖与三卖镜像（价在 ZD 之下）；
     ③ 一买与三买绝无重合：一买在中枢下方、三买在中枢上方，位置互斥，出现即矛盾，单列报出来。
     判据用候选自带的锚定中枢（anchor_zg / anchor_zd），不用候选日期相邻去凑——实测 20 只样本里
     二买与三买从不在同一天出现，按日期配对永远 0 例，那等于没判。 */
  const _seenBv = {};
  for (const c of cs) {
    const p = (c.price == null) ? null : Number(c.price);
    const zg = (c.anchor_zg == null) ? null : Number(c.anchor_zg);
    const zd = (c.anchor_zd == null) ? null : Number(c.anchor_zd);
    if (p == null) continue;
    const t = c.type || "";
    const _pushBv = (side, kind) => {
      const key = t + "|" + String(c.date) + "|" + p;
      if (_seenBv[key]) return;
      _seenBv[key] = 1;
      res.best_v++;
      c.best_v = true;
      if (res.best_v_list.length < 6) {
        res.best_v_list.push({ type: t, date: c.date, price: round4(p), ZG: zg, ZD: zd, side: side, kind: kind });
      }
    };
    if ((t === "二买候选" || t === "类二买候选") && zg != null && p > zg) {
      _pushBv("买", "回抽未回中枢，二买与三买重合");
    }
    if (t === "二卖候选" && zd != null && p < zd) {
      _pushBv("卖", "回抽未回中枢，二卖与三卖重合");
    }
    if ((t === "一买候选" || t === "类一买候选") && zg != null && p > zg) res.one_three_overlap++;
    if (t === "一卖候选" && zd != null && p < zd) res.one_three_overlap++;
  }
  res.by_type = byType;
  res.note = "一买二买绝无重合；二买三买可重合（回抽不回中枢 = 最强 V 型）；一买三买绝无重合；"
    + "三买必在中枢之上、三卖必在中枢之下";
  res.src = "图解 p.88-89";
  return res;
}

/* 汇总：所有补遗可计算字段。只读既有结果，不改任何主判据。 */
/* ---------------- v1.60.264 第九批补遗：缺口回补 / 一字板 / 三买回抽 / 中枢震荡 ----------------
   四条都属「原文有提法或未涉及、量化未给」，口径与来源写进条目 S77-S80。 */

/* S77 缺口回补：原文（土匪版 p.241）只给定性——突破缺口、岛型反转缺口不补，
   唯一肯定要补的是盘整中已上涨末段的衰竭缺口。这里按「缺口区是否落在某段中枢区间内」
   分成盘整中/中枢外两类，统计 120 根内回补率与回补根数，用真实行情检验这句话。 */
function gapFillStats(klines, pivots) {
  const out = { n: 0, up_n: 0, down_n: 0, in_n: 0, out_n: 0,
    in_fill: null, out_fill: null, all_fill: null, fill5: null, fill20: null,
    med_bars: null, in_med: null, out_med: null, window: 120,
    all_fill_full: null, in_fill_full: null, out_fill_full: null, med_bars_full: null,
    note: "缺口区 = 相邻两根K线不重叠的价格带；回补 = 后续任一根重新触及缺口起点价；盘整中缺口按「缺口带落在某段中枢 ZD~ZG 内」判",
    src: "土匪图文注解版 p.241（缺口问答）、p.326（跳空缺口形成新中枢）" };
  if (!klines || klines.length < 3) return out;
  const pivs = pivots || [];
  const inPivot = (lo, hi) => {
    for (let i = 0; i < pivs.length; i++) {
      const p = pivs[i];
      if (p.ZD == null || p.ZG == null) continue;
      if (lo >= p.ZD - 1e-6 && hi <= p.ZG + 1e-6) return true;
    }
    return false;
  };
  const rows = [];
  for (let i = 1; i < klines.length; i++) {
    const a = klines[i - 1], b = klines[i];
    if (!(b.low > a.high) && !(b.high < a.low)) continue;
    const up = b.low > a.high;
    const lo = up ? a.high : b.high, hi = up ? b.low : a.low;
    let filled = -1, filledAll = -1;
    const lim = Math.min(klines.length - 1, i + out.window);
    for (let k = i + 1; k < klines.length; k++) {
      const c = klines[k];
      if (up ? c.low <= a.high + 1e-6 : c.high >= a.low - 1e-6) {
        filledAll = k - i;
        if (k <= lim) filled = filledAll;
        break;
      }
    }
    rows.push({ up: up, inP: inPivot(lo, hi), f: filled, fa: filledAll });
  }
  const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const rate = (a) => a.length ? a.filter(x => x.f > 0).length / a.length : null;
  const inRows = rows.filter(r => r.inP), outRows = rows.filter(r => !r.inP);
  out.n = rows.length;
  out.up_n = rows.filter(r => r.up).length;
  out.down_n = out.n - out.up_n;
  out.in_n = inRows.length; out.out_n = outRows.length;
  out.all_fill = rate(rows); out.in_fill = rate(inRows); out.out_fill = rate(outRows);
  out.fill5 = rows.length ? rows.filter(r => r.f > 0 && r.f <= 5).length / rows.length : null;
  out.fill20 = rows.length ? rows.filter(r => r.f > 0 && r.f <= 20).length / rows.length : null;
  out.med_bars = med(rows.filter(r => r.f > 0).map(r => r.f));
  out.in_med = med(inRows.filter(r => r.f > 0).map(r => r.f));
  out.out_med = med(outRows.filter(r => r.f > 0).map(r => r.f));
  out.in_fill_n = inRows.filter(r => r.f > 0).length;
  out.out_fill_n = outRows.filter(r => r.f > 0).length;
  out.in_fill_full_n = inRows.filter(r => r.fa > 0).length;
  out.out_fill_full_n = outRows.filter(r => r.fa > 0).length;
  out.all_fill_full = rows.length ? rows.filter(r => r.fa > 0).length / rows.length : null;
  out.in_fill_full = inRows.length ? inRows.filter(r => r.fa > 0).length / inRows.length : null;
  out.out_fill_full = outRows.length ? outRows.filter(r => r.fa > 0).length / outRows.length : null;
  out.med_bars_full = med(rows.filter(r => r.fa > 0).map(r => r.fa));
  return out;
}

/* S78 一字板 / 涨跌停：原文完全未涉及。一字板（high=low）当日无法成交，
   端点是「撮合价」而非「博弈价」，笔端点在这些根上不可信，必须披露而不是假装算准。 */
function limitBarStats(klines, pens) {
  const out = { bar_n: 0, one_word_n: 0, limit_up_n: 0, limit_down_n: 0,
    one_word_pct: null, pen_hit_n: 0, pen_n: 0, cont3: null,
    note: "一字板 = 当日 high 与 low 相等；涨跌停按 |收盘涨跌幅| ≥ 9.8% 计（未区分板块 20%/30% 口径，仅作披露）；延续 = 一字板后 3 根内收盘同向推进",
    src: "原文未涉及；chanluns.com 顶级实战·涨停板处理（只提「板上的笔不算笔」）" };
  if (!klines || klines.length < 2) return out;
  out.bar_n = klines.length;
  const oneIdx = [];
  let up = 0, down = 0, contHit = 0, contN = 0;
  for (let i = 0; i < klines.length; i++) {
    const k = klines[i];
    const one = Math.abs((k.high || 0) - (k.low || 0)) < 1e-6;
    const pc = i > 0 ? klines[i - 1].close : null;
    const pct = pc ? (k.close / pc - 1) : 0;
    if (one) oneIdx.push(i);
    if (Math.abs(pct) >= 0.098) { if (pct > 0) up++; else down++; }
    if (one && i + 3 < klines.length) {
      contN++;
      const d0 = Math.sign(k.close - (pc || k.close)) || 1;
      if (Math.sign(klines[i + 3].close - k.close) === d0) contHit++;
      else if (klines[i + 3].close === k.close) contHit++;
    }
  }
  out.one_word_n = oneIdx.length;
  out.limit_up_n = up; out.limit_down_n = down;
  out.one_word_pct = out.bar_n ? out.one_word_n / out.bar_n : null;
  out.cont3 = contN ? contHit / contN : null;
  const ps = pens || [];
  out.pen_n = ps.length;
  if (oneIdx.length && ps.length) {
    let hit = 0;
    for (let i = 0; i < ps.length; i++) {
      const p = ps[i], s = p.start_idx, e = p.end_idx;
      if (s == null || e == null) continue;
      if (oneIdx.some(x => x >= Math.min(s, e) && x <= Math.max(s, e))) hit++;
    }
    out.pen_hit_n = hit;
  }
  return out;
}

/* S79 三买/三卖后的回抽深度：原文只定义「反抽不重回中枢」，深度没给。
   这里量化成「回抽极值到 ZG 的余量 / 中枢高度」，<0 即重回中枢（失效）。 */
function buy3PullStats(cands, pens, klines) {
  const out = { n: 0, buy_n: 0, sell_n: 0, hold_n: 0, back_n: 0,
    med_depth: null, p10_depth: null, back_rate: null, window: 10,
    note: "深度 =（三买后最低点 − ZG）/（ZG − ZD），三卖取对称；负值即重回中枢；窗口 10 笔",
    src: "原文第 20 课（第三类买卖点定理）；深度口径未给，本轮补" };
  const cs = (cands || []).filter(c => c && (c.type === "三买" || c.type === "三卖" || c.type === "三买候选" || c.type === "三卖候选"));
  if (!cs.length || !pens || !pens.length) return out;
  const depths = [];
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    const zg = c.anchor_zg, zd = c.anchor_zd;
    if (zg == null || zd == null || !(zg > zd)) continue;
    const isBuy = /三买/.test(c.type);
    const pi = c.pen_idx;
    if (pi == null || pi < 0 || pi >= pens.length) continue;
    const end = Math.min(pens.length - 1, pi + out.window);
    let ext = null;
    for (let k = pi + 1; k <= end; k++) {
      const lo = pens[k].low, hi = pens[k].high;
      if (lo == null || hi == null) continue;
      if (isBuy) ext = (ext == null) ? lo : Math.min(ext, lo);
      else ext = (ext == null) ? hi : Math.max(ext, hi);
    }
    if (ext == null) continue;
    const depth = isBuy ? (ext - zg) / (zg - zd) : (zd - ext) / (zg - zd);
    depths.push(depth);
    out.n++;
    if (isBuy) out.buy_n++; else out.sell_n++;
    if (depth < 0) out.back_n++; else out.hold_n++;
  }
  if (depths.length) {
    const s = depths.slice().sort((a, b) => a - b);
    out.med_depth = s[Math.floor(s.length / 2)];
    out.p10_depth = s[Math.floor(s.length * 0.1)];
    out.back_rate = out.back_n / out.n;
  }
  return out;
}

/* S80 中枢震荡：原文讲「中枢震荡的监视器」，但震荡几笔、往哪边破没量化。
   这里统计中枢内部完整震荡笔数，与中枢结束后的首个有效离开方向。 */
function pivotOscStats(pivots, pens, segs) {
  const out = { n: 0, med_osc: null, p90_osc: null, up_exit: 0, down_exit: 0,
    no_exit: 0, exit_ratio: null, thr: 0.03,
    note: "震荡笔 = 笔的高低点全部落在 ZD~ZG 内；离开 = 中枢结束后首笔越过边界 3% 以上；上下破比例用于判断震荡后方向是否可提前押注",
    src: "原文第 44 课（中枢震荡监视器）、第 43 课（表里关系）" };
  const ps = pivots || [], pens2 = pens || [];
  if (!ps.length || !pens2.length) return out;
  const oscs = [];
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i];
    if (p.ZD == null || p.ZG == null || !(p.ZG > p.ZD)) continue;
    const s = p.pen_start, e = p.pen_end;
    if (s == null || e == null || e <= s) continue;
    let cnt = 0;
    for (let k = s; k <= e && k < pens2.length; k++) {
      const lo = pens2[k].low, hi = pens2[k].high;
      if (lo == null || hi == null) continue;
      if (lo >= p.ZD - 1e-6 && hi <= p.ZG + 1e-6) cnt++;
    }
    oscs.push(cnt);
    out.n++;
    let dir = 0;
    for (let k = e + 1; k < pens2.length; k++) {
      const lo = pens2[k].low, hi = pens2[k].high;
      if (hi > p.ZG * (1 + out.thr)) { dir = 1; break; }
      if (lo < p.ZD * (1 - out.thr)) { dir = -1; break; }
    }
    if (dir > 0) out.up_exit++;
    else if (dir < 0) out.down_exit++;
    else out.no_exit++;
  }
  if (oscs.length) {
    const s2 = oscs.slice().sort((a, b) => a - b);
    out.med_osc = s2[Math.floor(s2.length / 2)];
    out.p90_osc = s2[Math.floor(s2.length * 0.9)];
    out.exit_ratio = (out.up_exit + out.down_exit) / out.n;
  }
  return out;
}

/* v1.60.266 第十一批：缺口后成中枢 / 大级别方向增益 / 突破量能 / 均线缠绕 / 中阴长度。
   仍然是「原文只有提法或只给定性」的五块，参数全部写进 note，页面与 S87-S91 同源。 */

/* S87 跳空缺口后是否形成新的走势中枢：原文 p.326 只说「最极端的就是跳空缺口后形成新的走势中枢」。 */
function gapPivotStats(klines, pivots, pivotsSeg) {
  const out = { n: 0, out_n: 0, in_n: 0, lt5_n: 0, lt20_n: 0, lt60_n: 0, far_n: 0, none_n: 0,
    out_lt20: 0, out_none: 0, has_n: 0, out_has_n: 0, med_bars: null, window: 20,
    note: "缺口后成中枢 = 缺口当根之后出现的第一座笔中枢（延伸口径）起点距缺口当根的根数；分 ≤5 / 6-20 / 21-60 / >60 / 无中枢 五档，out_ 前缀只统计中枢外（突破性）缺口",
    src: "土匪图文注解版 p.326；量化口径本轮补，结论与原文的「最极端」定性一致但比例极低" };
  if (!klines || klines.length < 3) return out;
  const di = {};
  for (let i = 0; i < klines.length; i++) di[klines[i].date] = i;
  const pvNew = (pivots && pivots.length ? pivots : (pivotsSeg || []));
  const pivs = pivotsSeg || [];
  const starts = [];
  for (let i = 0; i < pvNew.length; i++) {
    const k = di[pvNew[i].start_date];
    if (k != null) starts.push(k);
  }
  starts.sort((a, b) => a - b);
  const inPivot = (lo, hi) => {
    for (let i = 0; i < pivs.length; i++) {
      const p = pivs[i];
      if (p.ZD == null || p.ZG == null) continue;
      if (lo >= p.ZD - 1e-6 && hi <= p.ZG + 1e-6) return true;
    }
    return false;
  };
  const dist = [];
  for (let i = 1; i < klines.length; i++) {
    const a = klines[i - 1], b = klines[i];
    if (!(b.low > a.high) && !(b.high < a.low)) continue;
    const up = b.low > a.high;
    const lo = up ? a.high : b.high, hi = up ? b.low : a.low;
    const isOut = !inPivot(lo, hi);
    let j = -1;
    for (let s = 0; s < starts.length; s++) if (starts[s] > i) { j = starts[s]; break; }
    const gapN = j < 0 ? null : j - i;
    out.n++;
    if (isOut) out.out_n++; else out.in_n++;
    if (gapN == null) { out.none_n++; if (isOut) out.out_none++; continue; }
    out.has_n++; if (isOut) out.out_has_n++;
    dist.push(gapN);
    if (gapN <= 5) out.lt5_n++;
    else if (gapN <= 20) { out.lt20_n++; if (isOut) out.out_lt20++; }
    else if (gapN <= 60) out.lt60_n++;
    else out.far_n++;
  }
  if (dist.length) {
    const s2 = dist.slice().sort((x, y) => x - y);
    out.med_bars = s2[Math.floor(s2.length / 2)];
  }
  return out;
}

/* S88 大级别方向对买点胜率的增益：选股法则第一条「只在更大级别趋势向上的股里选」，此前只登记。 */
function bspTrendStats(cands, klines, hold) {
  const H = hold || 20;
  const out = { n: 0, up_n: 0, up_win: 0, down_n: 0, down_win: 0, flat_n: 0, flat_win: 0, hold: H,
    note: "大级别方向用 MA60 的 20 根斜率判：>+1% 向上、<-1% 向下、其余走平；买点只取「多」方向，胜 = 后 " + H + " 根收盘高于买点价",
    src: "chanluns.com 顶级实战·缠论选股法则第一条；原文只说要顺大级别" };
  if (!cands || !cands.length || !klines || klines.length < 81) return out;
  const di = {};
  for (let i = 0; i < klines.length; i++) di[klines[i].date] = i;
  const ma60 = [];
  let sum = 0;
  for (let i = 0; i < klines.length; i++) {
    sum += klines[i].close;
    if (i >= 60) sum -= klines[i - 60].close;
    ma60[i] = i >= 59 ? sum / 60 : null;
  }
  const g = { up: [], down: [], flat: [] };
  for (let i = 0; i < cands.length; i++) {
    const c = cands[i];
    if (!c || c.dir !== "多" || !(c.price > 0)) continue;
    const t = di[c.date];
    if (t == null || t < 80 || t + H >= klines.length) continue;
    if (ma60[t] == null || ma60[t - 20] == null || !(ma60[t - 20] > 0)) continue;
    out.n++;
    const sl = (ma60[t] - ma60[t - 20]) / ma60[t - 20];
    const win = klines[t + H].close > c.price ? 1 : 0;
    if (sl > 0.01) g.up.push(win);
    else if (sl < -0.01) g.down.push(win);
    else g.flat.push(win);
  }
  const rate = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  out.up_n = g.up.length; out.up_win = rate(g.up);
  out.down_n = g.down.length; out.down_win = rate(g.down);
  out.flat_n = g.flat.length; out.flat_win = rate(g.flat);
  return out;
}

/* S89 中枢突破要不要放量：原文突破只看结构与力度，不谈成交量。 */
function pivotBreakVolStats(pivots, pens, klines, hold) {
  const H = hold || 5;
  const out = { n: 0, v15_n: 0, v15_hit: 0, v10_n: 0, v10_hit: 0, vxx_n: 0, vxx_hit: 0,
    med_ratio: null, hold: H,
    note: "量比 = 离开笔均量 / 中枢内各笔均量；延续 = 离开后 " + H + " 笔内同向创出离开笔之外的新高（上破）或新低（下破）；均量按笔覆盖的 K 线成交量取平均",
    src: "原文第 18/20 课突破只看结构；量能条件本轮补" };
  if (!pivots || !pivots.length || !pens || !pens.length || !klines || !klines.length) return out;
  const avgVol = (p) => {
    if (!p) return null;
    const a = Math.max(0, p.start_idx), b = Math.min(klines.length - 1, p.end_idx);
    let s = 0, n = 0;
    for (let k = a; k <= b; k++) { const v = klines[k].volume; if (v > 0) { s += v; n++; } }
    return n ? s / n : null;
  };
  const ratios = [];
  for (let i = 0; i < pivots.length; i++) {
    const p = pivots[i];
    if (p.pen_start == null || p.pen_end == null) continue;
    let s = 0, n = 0;
    for (let k = p.pen_start; k <= p.pen_end; k++) { const v = avgVol(pens[k]); if (v != null) { s += v; n++; } }
    if (!n) continue;
    const volIn = s / n;
    const leave = pens[p.pen_end + 1];
    if (!leave || !(volIn > 0)) continue;
    const volOut = avgVol(leave);
    if (volOut == null) continue;
    const ratio = volOut / volIn;
    const up = leave.dir === "up";
    let hit = 0;
    for (let k = p.pen_end + 2; k <= Math.min(pens.length - 1, p.pen_end + 1 + H); k++) {
      const q = pens[k];
      if (!q) continue;
      if (up ? q.high > leave.high + 1e-6 : q.low < leave.low - 1e-6) { hit = 1; break; }
    }
    out.n++; ratios.push(ratio);
    if (ratio >= 1.5) { out.v15_n++; if (hit) out.v15_hit++; }
    else if (ratio >= 1.0) { out.v10_n++; if (hit) out.v10_hit++; }
    else { out.vxx_n++; if (hit) out.vxx_hit++; }
  }
  const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  out.med_ratio = med(ratios);
  /* 与 div_vol 一致：hit 一律给比率，不给计数（页面 pctv 与审计 round(rate*n) 都按比率消费） */
  out.v15_hit = out.v15_n ? out.v15_hit / out.v15_n : null;
  out.v10_hit = out.v10_n ? out.v10_hit / out.v10_n : null;
  out.vxx_hit = out.vxx_n ? out.vxx_hit / out.vxx_n : null;
  return out;
}

/* S90 均线缠绕与中枢的关系：原文只有「均线系统」的提法，没有缠绕的量化。 */
function maEntangleStats(klines, pivots, pens) {
  const W = 20;
  const out = { n: 0, knot_n: 0, in_n: 0, in_knot: 0, out_n: 0, out_knot: 0, cross_avg: null, window: W,
    note: "缠绕 = 过去 " + W + " 根内 MA5 与 MA10 交叉 ≥3 次；在中枢内 = 当根落在某个段中枢的笔区间内",
    src: "原文第 11 课均线系统只有提法；缠绕口径本轮补" };
  if (!klines || klines.length < 30) return out;
  const ma = (n) => {
    const r = []; let s = 0;
    for (let i = 0; i < klines.length; i++) {
      s += klines[i].close;
      if (i >= n) s -= klines[i - n].close;
      r[i] = i >= n - 1 ? s / n : null;
    }
    return r;
  };
  const m5 = ma(5), m10 = ma(10);
  const sign = [];
  for (let i = 0; i < klines.length; i++) sign[i] = (m5[i] != null && m10[i] != null) ? (m5[i] - m10[i] > 0 ? 1 : -1) : 0;
  const piv = pivots || [], pns = pens || [];
  const inP = new Uint8Array(klines.length);
  for (let i = 0; i < piv.length; i++) {
    const p = piv[i];
    if (p.pen_start == null || p.pen_end == null) continue;
    const a = pns[p.pen_start], b = pns[p.pen_end];
    if (!a || !b) continue;
    const s0 = Math.max(0, a.start_idx), e0 = Math.min(klines.length - 1, b.end_idx);
    for (let k = s0; k <= e0; k++) inP[k] = 1;
  }
  let crossSum = 0, crossBars = 0;
  for (let t = W; t < klines.length; t++) {
    if (sign[t] === 0) continue;
    let c = 0;
    for (let k = t - W + 1; k <= t; k++) if (sign[k] !== 0 && sign[k - 1] !== 0 && sign[k] !== sign[k - 1]) c++;
    out.n++;
    crossSum += c; crossBars++;
    const knot = c >= 3 ? 1 : 0;
    if (inP[t]) { out.in_n++; if (knot) { out.in_knot++; out.knot_n++; } }
    else { out.out_n++; if (knot) { out.out_knot++; out.knot_n++; } }
  }
  out.cross_avg = crossBars ? crossSum / crossBars : null;
  return out;
}

/* S91 中阴过渡段的长度：原文说「任何级别顶点后都有对应级别的中阴」，但没有长度。 */
function zhongyinSpanStats(pivots) {
  const out = { n: 0, gap_med: null, gap_p90: null, gap_max: null, ge3_n: 0, zero_n: 0,
    note: "过渡段 = 相邻两座段中枢之间的笔数差额（后一座起点笔号减前一座终点笔号）；这是「前一走势类型结束到新走势类型确立」的可计算代理，不等于原文中阴的严格判定",
    src: "原文第 41/42 课（中阴身）；土匪图文注解版 p.1154-1155；长度口径本轮补" };
  const piv = pivots || [];
  if (piv.length < 2) return out;
  const gaps = [];
  for (let i = 1; i < piv.length; i++) {
    const a = piv[i - 1].pen_end, b = piv[i].pen_start;
    if (a == null || b == null) continue;
    const g = b - a;
    if (g < 0) continue;
    gaps.push(g);
  }
  const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  out.n = gaps.length;
  out.gap_med = med(gaps);
  if (gaps.length) {
    const s = gaps.slice().sort((x, y) => x - y);
    out.gap_p90 = s[Math.min(s.length - 1, Math.floor(s.length * 0.9))];
    out.gap_max = s[s.length - 1];
  }
  out.ge3_n = gaps.filter(x => x >= 3).length;
  out.zero_n = gaps.filter(x => x === 0).length;
  return out;
}

/* v1.60.267 第十二批：三买回抽窗口敏感性 / 背驰回吐比例分档 / 中枢笔数与突破力度 /
   线段长度分布 / 缩量新高（量价背离）。约定与 v266 一致：所有 *_hit 一律给比率，计数单独给 *_n。 */

/* S92 三买回抽的判定窗口有多敏感：v264 固定 10 笔从没验过。 */
function buy3PullSens(cands, pens) {
  const WS = [5, 10, 20];
  const out = { n: 0, w5_n: 0, w5_back: null, w5_med: null, w10_n: 0, w10_back: null, w10_med: null,
    w20_n: 0, w20_back: null, w20_med: null,
    note: "深度 =（三买后 W 笔内最低点 − ZG）/（ZG − ZD），负值即重回中枢；back = 重回中枢的比例；三个窗口用同一批三买样本",
    src: "原文第 20 课只给三买定义；回抽窗口的敏感性本轮补（v264 遗留）" };
  const cs = (cands || []).filter(c => c && /三买/.test(c.type || ""));
  if (!cs.length || !pens || !pens.length) return out;
  const acc = { 5: [], 10: [], 20: [] };
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    const zg = c.anchor_zg, zd = c.anchor_zd, pi = c.pen_idx;
    if (zg == null || zd == null || !(zg > zd)) continue;
    if (pi == null || pi < 0 || pi >= pens.length) continue;
    let base = 0;
    for (let w = 0; w < WS.length; w++) {
      const end = Math.min(pens.length - 1, pi + WS[w]);
      let ext = null;
      for (let k = pi + 1; k <= end; k++) {
        const lo = pens[k] && pens[k].low;
        if (lo == null) continue;
        ext = (ext == null) ? lo : Math.min(ext, lo);
      }
      if (ext == null) continue;
      if (w === 0) base = 1;
      acc[WS[w]].push((ext - zg) / (zg - zd));
    }
    if (base) out.n++;
  }
  const rate = (a) => a.length ? a.filter(x => x < 0).length / a.length : null;
  const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  out.w5_n = acc[5].length; out.w5_back = rate(acc[5]); out.w5_med = med(acc[5]);
  out.w10_n = acc[10].length; out.w10_back = rate(acc[10]); out.w10_med = med(acc[10]);
  out.w20_n = acc[20].length; out.w20_back = rate(acc[20]); out.w20_med = med(acc[20]);
  return out;
}

/* S93 背驰之后到底能回吐多少：原文只说「至少回到中枢」，没有分位。 */
function divReboundStats(divs, pens, klines, hold) {
  const H = hold || 20;
  const out = { n: 0, b382_n: 0, b50_n: 0, b618_n: 0, b100_n: 0, over_n: 0,
    med_ratio: null, half_hit: null, full_hit: null, hold: H,
    note: "回吐比 = 背驰笔结束后 " + H + " 笔内最大反向幅度 / 背驰笔自身幅度；分 <0.382 / 0.382-0.5 / 0.5-0.618 / 0.618-1 / >1（完全回吐）",
    src: "原文第 24/29 课只说背驰后回到中枢；分位口径本轮补" };
  if (!divs || !divs.length || !pens || !pens.length) return out;
  const rs = [];
  for (let i = 0; i < divs.length; i++) {
    const d = divs[i];
    if (!d || d.c_pen == null) continue;
    const cp = pens[d.c_pen];
    if (!cp || !(cp.end_price > 0) || !(cp.start_price > 0)) continue;
    const endP = cp.end_price;
    const amp = Math.abs(endP - cp.start_price) / endP;
    if (!(amp > 0)) continue;
    const lim = Math.min(pens.length - 1, d.c_pen + H);
    let mn = 1e18, mx = -1e18;
    for (let k = d.c_pen + 1; k <= lim; k++) {
      const p = pens[k];
      if (!p) continue;
      if (p.low < mn) mn = p.low;
      if (p.high > mx) mx = p.high;
    }
    if (mn > 1e17 || mx < -1e17) continue;
    const rev = d.dir === "up" ? (endP - mn) / endP : (mx - endP) / endP;
    if (!(rev >= 0)) continue;
    const ratio = rev / amp;
    rs.push(ratio);
    out.n++;
    if (ratio < 0.382) out.b382_n++;
    else if (ratio < 0.5) out.b50_n++;
    else if (ratio < 0.618) out.b618_n++;
    else if (ratio <= 1) out.b100_n++;
    else out.over_n++;
  }
  if (rs.length) {
    const s = rs.slice().sort((a, b) => a - b);
    out.med_ratio = s[Math.floor(s.length / 2)];
    out.half_hit = rs.filter(x => x >= 0.5).length / rs.length;
    out.full_hit = rs.filter(x => x > 1).length / rs.length;
  }
  return out;
}

/* S94 中枢里塞了多少笔，会不会影响突破的力度。 */
function pivotPenCountStats(pivots, pens, hold) {
  const H = hold || 5;
  const out = { n: 0, a6_n: 0, a6_hit: null, a6_power: null, a9_n: 0, a9_hit: null, a9_power: null,
    axx_n: 0, axx_hit: null, axx_power: null, hold: H,
    note: "笔数 = 中枢覆盖的笔数（3-6 / 7-9 / ≥10 三档）；hit = 离开后 " + H + " 笔内同向破离开笔高低的比例；power = 离开后 " + H + " 笔累计同向幅度 / 中枢高度（ZG−ZD）的中位",
    src: "原文第 18/20 课只说中枢延伸不超过 9 笔；笔数与突破力度的关系本轮补" };
  if (!pivots || !pivots.length || !pens || !pens.length) return out;
  const g = { a6: [], a9: [], axx: [] };
  for (let i = 0; i < pivots.length; i++) {
    const p = pivots[i];
    if (p.pen_start == null || p.pen_end == null) continue;
    const h = p.ZG - p.ZD;
    if (!(h > 0)) continue;
    const cnt = p.pen_end - p.pen_start + 1;
    const leave = pens[p.pen_end + 1];
    if (!leave) continue;
    const up = leave.dir === "up";
    let hit = 0, best = 0;
    for (let k = p.pen_end + 1; k <= Math.min(pens.length - 1, p.pen_end + H); k++) {
      const q = pens[k];
      if (!q) continue;
      if (up ? q.high > leave.high + 1e-6 : q.low < leave.low - 1e-6) hit = 1;
      const adv = up ? (q.high - leave.start_price) : (leave.start_price - q.low);
      if (adv != null && adv > best) best = adv;
    }
    out.n++;
    const rec = { hit: hit, power: best / h };
    if (cnt <= 6) g.a6.push(rec);
    else if (cnt <= 9) g.a9.push(rec);
    else g.axx.push(rec);
  }
  const rate = (a) => a.length ? a.reduce((x, y) => x + y.hit, 0) / a.length : null;
  const medp = (a) => {
    if (!a.length) return null;
    const s = a.map(x => x.power).sort((x, y) => x - y);
    return s[Math.floor(s.length / 2)];
  };
  out.a6_n = g.a6.length; out.a6_hit = rate(g.a6); out.a6_power = medp(g.a6);
  out.a9_n = g.a9.length; out.a9_hit = rate(g.a9); out.a9_power = medp(g.a9);
  out.axx_n = g.axx.length; out.axx_hit = rate(g.axx); out.axx_power = medp(g.axx);
  return out;
}

/* S95 一段线段到底装几笔、抖多少：原文只说段由笔构成，没有长度分布。 */
function segLenStats(segments, klines) {
  const out = { n: 0, len_med: null, len_p90: null, len_max: null, amp_med: null,
    short_n: 0, long_n: 0,
    note: "段内笔数 = end_pen − start_pen + 1；振幅 =（段高 − 段低）/ 段低；短段 ≤3 笔、长段 ≥7 笔",
    src: "原文第 62/65 课只说段由笔构成；长度与振幅分布本轮补" };
  const ss = segments || [];
  if (!ss.length) return out;
  const lens = [], amps = [];
  for (let i = 0; i < ss.length; i++) {
    const s = ss[i];
    if (s.start_pen == null || s.end_pen == null) continue;
    const len = s.end_pen - s.start_pen + 1;
    if (len <= 0) continue;
    out.n++;
    lens.push(len);
    if (len <= 3) out.short_n++;
    if (len >= 7) out.long_n++;
    if (s.high != null && s.low != null && s.low > 0) amps.push((s.high - s.low) / s.low);
  }
  const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  if (lens.length) {
    const s = lens.slice().sort((a, b) => a - b);
    out.len_med = s[Math.floor(s.length / 2)];
    out.len_p90 = s[Math.min(s.length - 1, Math.floor(s.length * 0.9))];
    out.len_max = s[s.length - 1];
  }
  out.amp_med = med(amps);
  return out;
}

/* S96 缩量创新高算不算背离：原文完全不谈量，这里量「价新高、量不新高」之后的表现。 */
function volPriceDivergeStats(pens, klines, hold) {
  const H = hold || 10;
  const out = { n: 0, shrink_n: 0, shrink_hit: null, expand_n: 0, expand_hit: null, hold: H,
    note: "缩量新高 = 上升笔创出前一笔高点之上、且该笔均量 < 前一笔均量×0.8；hit = 该笔结束后 " + H + " 根内回撤 ≥ 该笔幅度 50% 的比例（放量新高组作对照）",
    src: "原文第 24/27 课不谈成交量；量价背离口径本轮补" };
  const ps = pens || [];
  if (ps.length < 4 || !klines || !klines.length) return out;
  const avgVol = (p) => {
    const a = Math.max(0, p.start_idx), b = Math.min(klines.length - 1, p.end_idx);
    let s = 0, n = 0;
    for (let k = a; k <= b; k++) { const v = klines[k].volume; if (v > 0) { s += v; n++; } }
    return n ? s / n : null;
  };
  const g = { shrink: [], expand: [] };
  for (let i = 2; i < ps.length; i++) {
    const p = ps[i], q = ps[i - 1];
    if (!p || !q || p.dir !== "up" || !(q.high != null) || !(p.high > q.high)) continue;
    const vp = avgVol(p), vq = avgVol(q);
    if (vp == null || vq == null || !(vq > 0)) continue;
    if (!(p.end_price > 0) || !(p.start_price > 0)) continue;
    const amp = Math.abs(p.end_price - p.start_price) / p.end_price;
    if (!(amp > 0)) continue;
    const endBar = Math.min(klines.length - 1, p.end_idx);
    const lim = Math.min(klines.length - 1, endBar + H);
    let mn = 1e18;
    for (let k = endBar; k <= lim; k++) if (klines[k].low < mn) mn = klines[k].low;
    if (mn > 1e17) continue;
    const dd = (p.end_price - mn) / p.end_price;
    const hit = dd >= 0.5 * amp ? 1 : 0;
    out.n++;
    if (vp < 0.8 * vq) { out.shrink_n++; g.shrink.push(hit); }
    else { out.expand_n++; g.expand.push(hit); }
  }
  const rate = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
  out.shrink_hit = rate(g.shrink);
  out.expand_hit = rate(g.expand);
  return out;
}

/* v1.60.268 第十三批：背驰类型分档 / 三买深度分位 / 中枢离开形态 / 段内中枢数 / 涨停板别区分。
   约定沿用 v267：所有 *_hit / *_win / *_med 中，命中一律给比率、计数一律给 *_n。 */

/* S97 趋势背驰与盘整背驰，回吐力度是否真有差别（原文只说趋势背驰力度大）。 */
function divTypeRebound(divs, pens, klines, hold) {
  const H = hold || 20;
  const out = { n: 0, trend_n: 0, trend_med: null, trend_full: null,
    cons_n: 0, cons_med: null, cons_full: null, hold: H,
    note: "按背驰 scope 里的「趋势背驰 / 盘整背驰」分两组，回吐比口径与 S93 一致（背驰笔后 " + H + " 笔最大反向幅度 / 背驰笔幅度）；full = 回吐 >1 的比例",
    src: "原文第 27/29 课说趋势背驰力度更大；分档实测本轮补" };
  const ds = divs || [];
  if (!ds.length || !pens || !pens.length) return out;
  const g = { trend: [], cons: [] };
  for (let i = 0; i < ds.length; i++) {
    const d = ds[i];
    if (!d || d.c_pen == null) continue;
    const sc = d.scope || "";
    let k = null;
    if (/趋势/.test(sc)) k = "trend";
    else if (/盘整/.test(sc)) k = "cons";
    if (!k) continue;
    const cp = pens[d.c_pen];
    if (!cp || !(cp.end_price > 0) || !(cp.start_price > 0)) continue;
    const endP = cp.end_price;
    const amp = Math.abs(endP - cp.start_price) / endP;
    if (!(amp > 0)) continue;
    const lim = Math.min(pens.length - 1, d.c_pen + H);
    let mn = 1e18, mx = -1e18;
    for (let j = d.c_pen + 1; j <= lim; j++) {
      const p = pens[j];
      if (!p) continue;
      if (p.low < mn) mn = p.low;
      if (p.high > mx) mx = p.high;
    }
    if (mn > 1e17 || mx < -1e17) continue;
    const rev = d.dir === "up" ? (endP - mn) / endP : (mx - endP) / endP;
    if (!(rev >= 0)) continue;
    g[k].push(rev / amp);
    out.n++;
  }
  const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const full = (a) => a.length ? a.filter(x => x > 1).length / a.length : null;
  out.trend_n = g.trend.length; out.trend_med = med(g.trend); out.trend_full = full(g.trend);
  out.cons_n = g.cons.length; out.cons_med = med(g.cons); out.cons_full = full(g.cons);
  return out;
}

/* S98 三买回抽的深度到底多深：给 10 笔与 30 笔两个窗口的分位数，不只报「回没回中枢」。 */
function buy3DepthQuant(cands, pens) {
  const out = { n: 0, back10: null, back30: null,
    q25_10: null, q50_10: null, q75_10: null,
    q25_30: null, q50_30: null, q75_30: null,
    note: "深度 =（窗口内最低 − ZG）/（ZG − ZD），负值即重回中枢；0 表示刚好回到 ZG；分位按全样本排序取 p25/p50/p75",
    src: "原文第 20 课只给三买定义；深度分位本轮补（S92 只报了中位）" };
  const cs = (cands || []).filter(c => c && /三买/.test(c.type || ""));
  if (!cs.length || !pens || !pens.length) return out;
  const a10 = [], a30 = [];
  for (let i = 0; i < cs.length; i++) {
    const c = cs[i];
    const zg = c.anchor_zg, zd = c.anchor_zd, pi = c.pen_idx;
    if (zg == null || zd == null || !(zg > zd)) continue;
    if (pi == null || pi < 0 || pi >= pens.length) continue;
    let ok = false;
    for (const [W, acc] of [[10, a10], [30, a30]]) {
      const end = Math.min(pens.length - 1, pi + W);
      let ext = null;
      for (let k = pi + 1; k <= end; k++) {
        const lo = pens[k] && pens[k].low;
        if (lo == null) continue;
        ext = (ext == null) ? lo : Math.min(ext, lo);
      }
      if (ext == null) continue;
      acc.push((ext - zg) / (zg - zd));
      if (W === 10) ok = true;
    }
    if (ok) out.n++;
  }
  const q = (a, p) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(s.length * p))]; };
  const back = (a) => a.length ? a.filter(x => x < 0).length / a.length : null;
  out.back10 = back(a10); out.back30 = back(a30);
  out.q25_10 = q(a10, 0.25); out.q50_10 = q(a10, 0.5); out.q75_10 = q(a10, 0.75);
  out.q25_30 = q(a30, 0.25); out.q50_30 = q(a30, 0.5); out.q75_30 = q(a30, 0.75);
  return out;
}

/* S99 离开中枢是一笔就走，还是先做出个次级别中枢再走（原文要求离开是次级别走势）。 */
function leaveShapeStats(pivots, pens, hold) {
  const H = hold || 5;
  const out = { n: 0, single_n: 0, single_hit: null, single_pow: null,
    tri_n: 0, tri_hit: null, tri_pow: null, hold: H,
    note: "离开笔 = 中枢终点后第一笔；若随后三笔（第 2-4 笔）区间有重叠（max(low) < min(high)）判为三笔离开，否则单笔离开；hit = 离开后 " + H + " 笔内同向破离开笔高低；pow = 累计同向幅度 / 中枢高度",
    src: "原文第 17/18 课要求离开段是次级别走势；单笔离开的实测后果本轮补" };
  const ps = pivots || [];
  if (!ps.length || !pens || !pens.length) return out;
  const g = { single: [], tri: [] };
  for (let i = 0; i < ps.length; i++) {
    const p = ps[i];
    if (p.pen_end == null) continue;
    const h = p.ZG - p.ZD;
    if (!(h > 0)) continue;
    const leave = pens[p.pen_end + 1];
    if (!leave) continue;
    const q1 = pens[p.pen_end + 2], q2 = pens[p.pen_end + 3], q3 = pens[p.pen_end + 4];
    let tri = false;
    if (q1 && q2 && q3) {
      const mxLo = Math.max(q1.low, q2.low, q3.low);
      const mnHi = Math.min(q1.high, q2.high, q3.high);
      tri = mxLo < mnHi;
    }
    const up = leave.dir === "up";
    let hit = 0, best = 0;
    for (let k = p.pen_end + 1; k <= Math.min(pens.length - 1, p.pen_end + H); k++) {
      const q = pens[k];
      if (!q) continue;
      if (up ? q.high > leave.high + 1e-6 : q.low < leave.low - 1e-6) hit = 1;
      const adv = up ? (q.high - leave.start_price) : (leave.start_price - q.low);
      if (adv != null && adv > best) best = adv;
    }
    out.n++;
    (tri ? g.tri : g.single).push({ hit: hit, power: best / h });
  }
  const rate = (a) => a.length ? a.reduce((x, y) => x + y.hit, 0) / a.length : null;
  const medp = (a) => { if (!a.length) return null; const s = a.map(x => x.power).sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  out.single_n = g.single.length; out.single_hit = rate(g.single); out.single_pow = medp(g.single);
  out.tri_n = g.tri.length; out.tri_hit = rate(g.tri); out.tri_pow = medp(g.tri);
  return out;
}

/* S100 一段里到底有没有中枢：原文说段必由笔构成、不保证含中枢，实测按段内笔中枢数分档。 */
function segPivotSpanStats(segments, pivots, klines) {
  const out = { n: 0, z0_n: 0, z0_len: null, z0_amp: null, z1_n: 0, z1_len: null, z1_amp: null,
    z2_n: 0, z2_len: null, z2_amp: null,
    note: "段内中枢数 = 中枢笔区间完全落在段笔区间内的座数（0 / 1 / ≥2 三档）；len = 段内笔数中位；amp =（段高 − 段低）/ 段低 中位",
    src: "原文第 62/65 课只说段由笔构成；段与中枢的包含关系本轮补" };
  const ss = segments || [];
  if (!ss.length) return out;
  const ps = pivots || [];
  const g = { z0: [], z1: [], z2: [] };
  for (let i = 0; i < ss.length; i++) {
    const s = ss[i];
    if (s.start_pen == null || s.end_pen == null) continue;
    let cnt = 0;
    for (let j = 0; j < ps.length; j++) {
      const p = ps[j];
      if (p.pen_start == null) continue;
      if (p.pen_start >= s.start_pen && p.pen_end <= s.end_pen) cnt++;
    }
    const len = s.end_pen - s.start_pen + 1;
    if (!(len > 0)) continue;
    const amp = (s.high != null && s.low != null && s.low > 0) ? (s.high - s.low) / s.low : null;
    out.n++;
    const rec = { len: len, amp: amp };
    if (cnt === 0) g.z0.push(rec);
    else if (cnt === 1) g.z1.push(rec);
    else g.z2.push(rec);
  }
  const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  const medOf = (a, k) => med(a.map(x => x[k]).filter(x => x != null));
  out.z0_n = g.z0.length; out.z0_len = medOf(g.z0, "len"); out.z0_amp = medOf(g.z0, "amp");
  out.z1_n = g.z1.length; out.z1_len = medOf(g.z1, "len"); out.z1_amp = medOf(g.z1, "amp");
  out.z2_n = g.z2.length; out.z2_len = medOf(g.z2, "len"); out.z2_amp = medOf(g.z2, "amp");
  return out;
}

/* S101 涨停板别：10% / 20% / 30% 板的次日表现能否混为一谈（原文只提「板上的笔不算笔」）。 */
function limitBoardStats(klines) {
  const out = { n: 0, board: 10, thr: 0.098, up_n: 0, next_n: 0, next_win: null, next_med: null,
    cont_n: 0, next_gap_med: null,
    note: "板别由样本内最大单日涨幅推断（≥28% 判 30% 板、≥18% 判 20% 板，否则 10% 板；前复权样本会出现超板幅的个别日，取保守口径）；涨停 = 当日涨幅 ≥ 板别−0.2pt；次日收益 = 次日收盘/当日收盘 − 1；连板 = 前一日也涨停",
    src: "原文未涉及；chanluns.com 顶级实战·涨停板；板别口径本轮补（v266 遗留）" };
  const ks = klines || [];
  if (ks.length < 30) return out;
  /* 分钟级数据没有「次日」，直接退回只报板别，避免把下一根当隔日 */
  const d0 = ks[0].date || "", d1 = ks[Math.min(ks.length - 1, 20)].date || "";
  if (/[:\s]\d{2}:\d{2}/.test(d0) || /[:\s]\d{2}:\d{2}/.test(d1)) {
    out.note = out.note + "；本样本为分钟级，次日口径不适用，只报板别";
    return out;
  }
  let mx = 0;
  for (let i = 1; i < ks.length; i++) {
    const a = ks[i - 1].close, b = ks[i].close;
    if (!(a > 0)) continue;
    const ch = Math.abs(b / a - 1);
    if (ch > mx) mx = ch;
  }
  out.board = mx >= 0.28 ? 30 : (mx >= 0.18 ? 20 : 10);
  out.thr = out.board / 100 - 0.002;
  const rets = [], gaps = [];
  for (let i = 1; i < ks.length; i++) {
    const a = ks[i - 1].close, b = ks[i].close;
    if (!(a > 0)) continue;
    const ch = b / a - 1;
    if (ch < out.thr) continue;
    out.n++;
    if (ch > 0.095) out.up_n++;
    if (i + 1 < ks.length) {
      const nr = ks[i + 1].close / b - 1;
      rets.push(nr);
      out.next_n++;
      if (nr > 0) out.next_win = (out.next_win || 0) + 1;
      if (i >= 2 && ks[i - 1].close / ks[i - 2].close - 1 >= out.thr) { out.cont_n++; gaps.push(nr); }
    }
  }
  const med = (a) => { if (!a.length) return null; const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
  if (out.next_n) { out.next_win = (out.next_win || 0) / out.next_n; out.next_med = med(rets); }
  out.next_gap_med = med(gaps);
  return out;
}

function supplementCanon(ctx) {
  const c = ctx || {};
  const pens = c.pens || [], segments = c.segments || [], klines = c.klines || [];
  const macd = c.macd || { dif: [], dea: [], hist: [] };
  const incl = c.incl || { up: 0, down: 0 };
  const res = {
    version: "1.60.268",
    lib_n: CANON_SUPPLEMENT.length,
    incl: {
      up_n: incl.up || 0, down_n: incl.down || 0, merged_n: (incl.up || 0) + (incl.down || 0),
      bars_in: klines.length, bars_out: (c.pro || []).length,
      balanced: ((incl.up || 0) + (incl.down || 0)) === (klines.length - (c.pro || []).length),
      note: "向上包含：高点取高、低点取高；向下包含：高点取低、低点取低（chanluns.com 第2课）"
    },
    pen_caliber: penCaliberOf(c.pro || [], c.fractals || [], pens, c.minGap == null ? 3 : c.minGap),
    pen_mode: penModeOf(pens, c.fractals || []),
    pen_gap: penGapStats(klines, pens),
    seg_case: segCaseStats(segments),
    pivot_mode: pivotModeStats(c.pivotsSeg || []),
    trend: trendStateOf(c.sysPivots || [], segments),
    zero_pull: zeroPullOf(macd, pens, c.div || null, c.zeroCap),
    fanglang: fanglangOf({ dif: macd.dif && macd.dif.length ? macd.dif[macd.dif.length - 1] : null,
      dea: macd.dea && macd.dea.length ? macd.dea[macd.dea.length - 1] : null }),
    bs: bsOverlapAudit(c.cands || [], c.sysPivots || []),
    seg_feature: segFeatureStats(segments, pens),
    pivot_ext: pivotExtStats(c.pivotsSeg || [], segments),
    div_repeat: divRepeatOf(c.divs || [], pens, klines, 10),
    macd_closed: macdAreaClosedOf(macd, pens, c.div || null),
    bs_zero: bsZeroAxisOf(c.cands || [], macd, klines),
    /* v1.60.263 同级别分解与实战系列 */
    sl_split: sameLevelSplit(segments),
    seg_inner: segInnerDiv(segments, pens, macd),
    pan_evo: panDivEvo(c.divs || [], pens, klines, c.pivotsSeg || [], 30),
    /* 与延伸口径中枢数并列，供页面直接对比（同一份 segment 的两种分解） */
    div_lag: divLagBars(macd, pens, c.divs || [], 120),
    pivot_str: pivotStrength(c.pivotsSeg || [], segments, pens, macd),
    pivot_tri: pivotTriangle(c.pivotsSeg || [], segments, 0.9),
    /* v1.60.264 第九批：缺口回补 / 一字板 / 三买回抽 / 中枢震荡 */
    gap_fill: gapFillStats(klines, c.pivotsSeg || []),
    limit_bar: limitBarStats(klines, pens),
    buy3_pull: buy3PullStats(c.cands || [], pens, klines),
    pivot_osc: pivotOscStats(c.pivotsSeg || [], pens, segments),
    /* v1.60.265 第十批：买卖点实测 / 缺口分档 / 背驰量能 / 线段破坏两情形 / 涨停次日 */
    bsp_perf: bspPerfStats(c.cands || [], klines, 20),
    gap_bucket: gapBucketStats(klines, c.pivotsSeg || []),
    div_vol: divVolStats(c.divs || [], pens, klines, 20),
    seg_break: segBreakStats(segments),
    limit_next: limitNextStats(klines, 0.098),
    /* v1.60.266 第十一批：缺口后成中枢 / 大级别方向增益 / 突破量能 / 均线缠绕 / 中阴长度 */
    gap_pivot: gapPivotStats(klines, c.pivots || [], c.pivotsSeg || []),
    bsp_trend: bspTrendStats(c.cands || [], klines, 20),
    break_vol: pivotBreakVolStats(c.pivotsSeg || [], pens, klines, 5),
    ma_knot: maEntangleStats(klines, c.pivotsSeg || [], pens),
    zy_span: zhongyinSpanStats(c.pivotsSeg || []),
    /* v1.60.267 第十二批：三买窗口 / 背驰回吐 / 中枢笔数 / 线段长度 / 缩量新高 */
    buy3_win: buy3PullSens(c.cands || [], pens),
    div_reb: divReboundStats(c.divs || [], pens, klines, 20),
    pv_cnt: pivotPenCountStats(c.pivots || [], pens, 5),
    seg_len: segLenStats(segments, klines),
    vp_div: volPriceDivergeStats(pens, klines, 10),
    /* v1.60.268 第十三批：背驰类型分档 / 三买深度分位 / 离开形态 / 段内中枢数 / 涨停板别 */
    div_type: divTypeRebound(c.divs || [], pens, klines, 20),
    buy3_dep: buy3DepthQuant(c.cands || [], pens),
    leave_shape: leaveShapeStats(c.pivots || [], pens, 5),
    seg_piv: segPivotSpanStats(segments, c.pivots || [], klines),
    limit_board: limitBoardStats(klines),
    pivot_fallback: !!c.pivotFallback,
    note: "教材补遗只补原文未给出的可执行口径，不替换原文判据；无法计算的条目只登记在 CANON_SUPPLEMENT 里"
  };
  if (res.sl_split && res.pivot_ext) res.sl_split.ext_n = res.pivot_ext.total;
  if (res.sl_split && res.sl_split.ext_n) res.sl_split.diff_ratio = (res.sl_split.sl_n - res.sl_split.ext_n) / res.sl_split.ext_n;
  res.lib_stats = canonLibStats();
  return res;
}

/* ---------------- v1.60.261 第四本教材（土匪图文注解版）与 chanluns 第10-32课补遗 ----------------
   S53-S56 特征序列（第10-13课）；S57-S60 中枢延伸/扩张/扩展（第18-20课）；
   S62 背了又背（第23课）；S63 MACD 面积结束（实战框架）；S64 802 零轴定律（书4 p.15）。 */

/* S53-S56：特征序列的包含处理、缺口封闭笔是否被吞、左一右二确认窗口、假定分界点 */
function segFeatureStats(segments, pens) {
  const out = { total: 0, feat_n: 0, merged_n: 0, contained_n: 0, gap_seg_n: 0, gap_lost_n: 0, gap_pair_ok_n: 0,
    window_ok_n: 0, window_missing_n: 0, window_pending_n: 0, assume_n: 0, fractal_term_n: 0, note: null,
    src: "chanluns.com 第10-13课；土匪图文注解版 p.1030" };
  const sg = segments || [], ps = pens || [];
  if (!sg.length || !ps.length) { out.note = "无线段或笔，无法核对特征序列"; return out; }
  const ov = (a, b) => !(a.high < b.low - 1e-9 || b.high < a.low - 1e-9);
  const cont = (a, b) => ((a.high >= b.high && a.low <= b.low) || (b.high >= a.high && b.low <= a.low));
  out.total = sg.length;
  for (let si = 0; si < sg.length; si++) {
    const s = sg[si];
    const a = Math.max(0, s.start_pen), b = Math.min(ps.length - 1, s.end_pen);
    const sdir = (ps[a] && ps[a].dir) || s.dir;
    const feat = [];
    /* 右扩：特征序列分型的第三个元素常落在线段终点之后（左一右二必须看右侧），最多看到 +12 笔 */
    let jmax = Math.min(ps.length - 1, b + 12);
    for (let j = a + 1; j <= jmax; j++) {
      const p = ps[j];
      if (p && p.dir !== sdir) feat.push({ high: p.high, low: p.low, pen_idx: j });
    }
    if (!feat.length) { out.window_missing_n++; continue; }
    out.feat_n += feat.length;
    const rawIn = feat.filter(e => e.pen_idx <= b);
    let cIn = 0;
    for (let i = 0; i + 1 < rawIn.length; i++) if (cont(rawIn[i], rawIn[i + 1])) cIn++;
    out.contained_n += cIn;
    const prot = gapProtectedSet(feat);
    const merged = mergeFeatureElements(feat, sdir, prot);
    out.merged_n += merged.filter(e => e.pen_idx <= b).length;
    /* 左一右二：顶/底分型需中项左 1、右 1（右二由终点后一笔充当），取离段终点最近的那个分型作为确认点 */
    let win = false, ti = -1;
    /* v1.60.262：与 buildSegmentsFeatureTerminal 同口径——从段起点向后扫描，第一个有效分型即确认分型。
       旧版取「离段终点最近的分型」，会拿一个并非终结点的分型去判缺口，得出 172 段「缺口被吞」的假数。 */
    for (let i = 0; i + 2 < merged.length; i++) {
      const x = merged[i], y = merged[i + 1], z = merged[i + 2];
      const isTop = y.high > x.high && y.high > z.high && y.low > x.low && y.low > z.low;
      const isBot = y.low < x.low && y.low < z.low && y.high < x.high && y.high < z.high;
      if (sdir === "up" ? !isTop : !isBot) continue;
      win = true; ti = i; break;
    }
    if (win) out.window_ok_n++;
    else if (b + 3 > ps.length - 1) out.window_pending_n++;   /* 段还没走完，右侧元素本来就不存在 */
    else out.window_missing_n++;
    /* 缺口：在确认分型处，第一、第二元素之间应当仍不重合；重合说明缺口被包含处理吞掉（第11课禁止） */
    /* 只有「特征序列分型真终结」的段才谈得上缺口；T6/延伸段的 gap 只是上一只分型的残留标记 */
    /* 第二种情况=有缺口的分型终结（假定分界点），与 gap_seg_n 同口径 */
    const byFractal = (s.fractal_type === "top" || s.fractal_type === "bottom");
    if (byFractal) out.fractal_term_n++;
    /* 第二种情况（缺口终结）的判定只看「缺口确认端点」是否落定；
       gap===true 但 gap_end_pen===null 的段属于「延伸至末笔、携带上一只分型残留标记」，不算缺口终结。 */
    const gapTerm = (s.gap === true && byFractal && s.gap_end_pen !== null && s.gap_end_pen !== undefined);
    if (gapTerm) out.assume_n++;
    if (gapTerm) {
      out.gap_seg_n++;
      /* 缺口是否存在，用段构建时真正用到的那一对笔（gap_pair=[左元素笔序, 中元素笔序]）直接核对：
         两笔价格区间确有缺口才算保住。不再用「事后重新合并一遍再猜分型」的办法——
         那种复算会把线段终点之后的笔也算进特征序列，得出 172 / 38 / 32 / 22 等一串假数。 */
      const pr = s.gap_pair;
      if (pr && pr.length === 2 && pr[0] && pr[1]) {
        const A = { high: pr[0][1], low: pr[0][2] }, Bq = { high: pr[1][1], low: pr[1][2] };
        if (pr[0][0] < pr[1][0] && !ov(A, Bq)) out.gap_pair_ok_n++; else out.gap_lost_n++;
      } else out.gap_lost_n++;
    }
  }
  out.note = "特征序列包含只在特征序列内做（向上段取高高/低高，向下段取低高/低低）；缺口那对元素不另设冻结（缺口确认当刻即定段，二者不可能再被合并）；分型按左一右二确认，末段右侧元素未生成记「待定」";
  return out;
}

/* S57-S60：中枢延伸段数 / 九段升级 / 扩张（有升级区间）与扩展（无重叠区）之分 */
function pivotExtStats(pivotsSeg, segments) {
  const out = { total: 0, count_max: 0, nine_n: 0, over9_n: 0, kuozhang_n: 0, kuozhang_zone_n: 0,
    kuozhan_n: 0, zones: [], note: null, src: "chanluns.com 第18-20课" };
  const zs = pivotsSeg || [], sg = segments || [];
  if (!zs.length) { out.note = "无段中枢"; return out; }
  out.total = zs.length;
  for (const z of zs) {
    const c = z.count || z.seg_count || 0;
    if (c > out.count_max) out.count_max = c;
    if (c >= 9) out.nine_n++;
    if (c > 9) out.over9_n++;
  }
  for (let i = 1; i < zs.length; i++) {
    const p = zs[i - 1], q = zs[i];
    const sep = (q.ZD > p.ZG + 1e-9) || (q.ZG < p.ZD - 1e-9);
    if (!sep) continue;
    out.kuozhang_n++;
    const ca = Math.max(0, p.seg_end), cb = Math.min(sg.length - 1, q.seg_start);
    let hi = Infinity, lo = -Infinity, has = false;
    for (let k = ca; k <= cb; k++) { const s = sg[k]; if (!s) continue; has = true; hi = Math.min(hi, s.high); lo = Math.max(lo, s.low); }
    if (has && hi > lo + 1e-9) { out.kuozhang_zone_n++; if (out.zones.length < 10) out.zones.push([round4(lo), round4(hi)]); }
    else out.kuozhan_n++;
  }
  out.note = "本引擎段中枢只收与中枢相交的段（悬空段在构造上恒为 0，如实说明）；九段及以上记升级；相邻中枢不重叠且连接段有重叠区记扩张，重叠区即升级区间，无重叠区记扩展";
  return out;
}

/* S62：背了又背——背驰之后不反转，反而在次级别继续创同向新极值（第23课） */
function divRepeatOf(divs, pens, klines, horizon) {
  const H = Number(horizon) || 10;
  const out = { n: 0, repeat_n: 0, rate: null, horizon: H, list: [], note: null, src: "chanluns.com 第23课；青派缠论第17讲" };
  const dv = divs || [], ps = pens || [], ks = klines || [];
  if (!dv.length || !ps.length || !ks.length) { out.note = "无背驰记录，无法统计背了又背"; return out; }
  for (const d of dv) {
    const c = ps[d.c_pen];
    if (!c) continue;
    const e = (c.raw_end_idx == null ? c.end_idx : c.raw_end_idx);
    if (e == null || e < 0) continue;
    out.n++;
    let conti = false, at = null;
    for (let i = e + 1; i <= Math.min(ks.length - 1, e + H); i++) {
      if (d.dir === "down" && ks[i].low < c.low - 1e-9) { conti = true; at = ks[i].date; break; }
      if (d.dir === "up" && ks[i].high > c.high + 1e-9) { conti = true; at = ks[i].date; break; }
    }
    if (conti) {
      out.repeat_n++;
      if (out.list.length < 8) out.list.push({ dir: d.dir === "down" ? "底背驰" : "顶背驰", date: at });
    }
  }
  out.rate = out.n ? round4(out.repeat_n / out.n) : null;
  out.note = "背驰后 " + H + " 根内仍创同向新极值记「背了又背」：强势单边里背驰不等于反转，只作减仓/观察，不作反手依据";
  return out;
}

/* S63：MACD 面积是否「已结束」——c 段末端柱高收缩 + 连续缩短（网站实战框架的口径化） */
function macdAreaClosedOf(macd, pens, div) {
  const out = { available: false, tail_ratio: null, last_peak: null, shrinking: null, closed: null,
    same_side_ratio: null, note: null, src: "chanluns.com 顶级实战·市场陷阱走势分析" };
  if (!div || !macd || !macd.hist || !macd.hist.length || !pens || !pens.length) { out.note = "无背驰记录，无法判断面积是否结束"; return out; }
  const c = pens[div.c_pen];
  if (!c) { out.note = "背驰 c 段索引越界"; return out; }
  const a = (c.raw_start_idx == null ? c.start_idx : c.raw_start_idx);
  const b = (c.raw_end_idx == null ? c.end_idx : c.raw_end_idx);
  if (a == null || b == null || b < a) { out.note = "c 段索引不可用"; return out; }
  const want = div.dir === "down" ? -1 : 1;
  let peak = 0, same = 0, n = 0;
  for (let i = a; i <= b; i++) {
    const v = macd.hist[i] || 0;
    n++;
    if (Math.sign(v) === want) same++;
    peak = Math.max(peak, Math.abs(v));
  }
  if (!n || !peak) { out.note = "c 段无 MACD 柱"; return out; }
  const tail = Math.abs(macd.hist[b] || 0);
  const h1 = Math.abs(macd.hist[b] || 0), h2 = Math.abs(macd.hist[b - 1] || 0), h3 = Math.abs(macd.hist[b - 2] || 0);
  out.available = true;
  out.last_peak = round4(peak);
  out.tail_ratio = round4(tail / peak);
  out.same_side_ratio = round4(same / n);
  out.shrinking = (h1 <= h2 + 1e-9) && (h2 <= h3 + 1e-9);
  out.closed = out.tail_ratio <= 0.5 && out.shrinking === true;
  out.note = "末根柱高 ≤ 段内峰值一半、且最后 3 根连续收缩，记「面积已结束」；否则背驰仍未确认（0.5 属参数层口径）";
  return out;
}

/* S64：802 定律——一类买点在 0 轴之下背驰形成，二类买点是首次上 0 轴后回抽确认（书4 p.15） */
function bsZeroAxisOf(cands, macd, klines) {
  const out = { checked: 0, one_n: 0, two_n: 0, one_bad: 0, two_bad: 0, bad: [],
    note: null, src: "土匪图文注解版 p.15（802 缠中说缠的 MACD 定律）" };
  const cs = cands || [], ks = klines || [];
  if (!macd || !macd.dif || !macd.dif.length || !cs.length) { out.note = "无候选或无 MACD，无法核对 0 轴定律"; return out; }
  const idxOf = {};
  for (let i = 0; i < ks.length; i++) idxOf[String(ks[i].date)] = i;
  const difAt = (d) => { const i = idxOf[String(d)]; return (i == null) ? null : macd.dif[i]; };
  const oneBuys = cs.filter(c => /一买/.test(String(c.type)) && !/二买/.test(String(c.type)));
  const oneSells = cs.filter(c => /一卖/.test(String(c.type)) && !/二卖/.test(String(c.type)));
  for (const c of oneBuys) {
    const v = difAt(c.date); if (v == null) continue;
    out.checked++; out.one_n++;
    if (!(v < 0)) { out.one_bad++; if (out.bad.length < 8) out.bad.push({ type: c.type, date: c.date, dif: round4(v), why: "一买不在 0 轴之下" }); }
  }
  for (const c of oneSells) {
    const v = difAt(c.date); if (v == null) continue;
    out.checked++; out.one_n++;
    if (!(v > 0)) { out.one_bad++; if (out.bad.length < 8) out.bad.push({ type: c.type, date: c.date, dif: round4(v), why: "一卖不在 0 轴之上" }); }
  }
  for (const c of cs.filter(x => /二买/.test(String(x.type)))) {
    const i = idxOf[String(c.date)], v = difAt(c.date);
    if (i == null || v == null) continue;
    out.checked++; out.two_n++;
    let prev = null;
    for (const o of oneBuys) { const j = idxOf[String(o.date)]; if (j != null && j < i && (prev == null || j > prev)) prev = j; }
    if (prev == null) continue;                       /* 窗口内没有一买，无法验证，不记违例 */
    let crossed = false;
    for (let k = prev + 1; k <= i; k++) if ((macd.dif[k - 1] || 0) < 0 && (macd.dif[k] || 0) >= 0) { crossed = true; break; }
    if (!crossed || v < 0) { out.two_bad++; if (out.bad.length < 8) out.bad.push({ type: c.type, date: c.date, dif: round4(v), why: "二买之前未首次上 0 轴或回抽跌回 0 轴下" }); }
  }
  out.note = "一买/一卖必须分别在 0 轴下方/上方背驰；二买必须在首次上穿 0 轴后回抽不破 0 轴。本字段只审计不淘汰";
  return out;
}

/* ---------------- v1.60.263 同级别分解与实战系列（chanluns.com 第27-32课 / 顶级实战 / 青派29讲） ----------------
   S68 同级别分解不延伸、S69 盘整+盘整、S70 段内背驰、S71 盘整背驰后三演变、
   S72 MACD 面积走完的延迟、S73 中枢内部强弱、S74 收敛三角形。 */

/* S68：同级别分解口径——固定三段一组构成中枢，不做延伸/扩张/扩展（阿娇版第38课原文） */
function sameLevelSplit(segments) {
  const out = { seg_n: 0, sl_n: 0, skip_n: 0, ext_n: null, note: null,
    src: "阿娇版 第38课（走势类型连接的同级别分解）；chanluns.com 第27课 / 第29课" };
  const sg = segments || [];
  if (!sg.length) { out.note = "无线段，无法做同级别分解"; return out; }
  out.seg_n = sg.length;
  if (sg.length < 3) { out.note = "段不足 3 段，同级别分解无中枢"; return out; }
  const zone = (a, b, c) => {
    const zd = Math.max(a.low, b.low, c.low), zg = Math.min(a.high, b.high, c.high);
    return zg > zd + 1e-9 ? { zd: zd, zg: zg } : null;
  };
  let i = 0;
  while (i + 2 < sg.length) {
    if (zone(sg[i], sg[i + 1], sg[i + 2])) { out.sl_n++; i += 3; }
    else { out.skip_n++; i += 1; }
  }
  out.note = "同级别分解里不定义中枢延伸/扩张：固定三段一组成中枢，次级别延伸超过 3 段就切成「盘整+盘整」的连接；据此得到的中枢数远多于延伸口径";
  return out;
}

/* 段在 MACD 上的面积（段内所有笔同侧柱面积之和） */
function _segArea(ps, sg, hist) {
  if (!ps || !sg || !hist) return 0;
  const a = Math.max(0, sg.start_pen), b = Math.min(ps.length - 1, sg.end_pen);
  let s = 0;
  for (let i = a; i <= b; i++) { const p = ps[i]; if (p) s += histArea(p, hist, p.dir); }
  return s;
}

/* S70：段内背驰——段内最后一笔顺段方向，力度小于段内前一笔同向笔即「段内背驰」 */
function segInnerDiv(segments, pens, macd) {
  const out = { seg_n: 0, checked_n: 0, weaken_n: 0, ratio_med: null, list: [], note: null,
    src: "chanluns.com 第13课 / 第28课；青派缠论第13讲" };
  const sg = segments || [], ps = pens || [];
  const hist = (macd && macd.hist) || null;
  if (!sg.length || !ps.length || !hist || !hist.length) { out.note = "无线段/笔或 MACD，无法核对段内背驰"; return out; }
  out.seg_n = sg.length;
  const ratios = [];
  for (const s of sg) {
    const a = Math.max(0, s.start_pen), b = Math.min(ps.length - 1, s.end_pen);
    const same = [];
    for (let i = a; i <= b; i++) if (ps[i] && ps[i].dir === s.dir) same.push(i);
    if (same.length < 3) continue;      /* 段内至少要三段同向推动，才谈得上段内背驰（a+A+b+B+c） */
    /* 与段内此前最强的同向推动笔比：最后一笔要对段内最大力度明显缩小才算段内背驰 */
    const last = ps[same[same.length - 1]];
    let ap = 0, prev = null;
    for (let q = 0; q < same.length - 1; q++) { const pp = ps[same[q]]; const v = histArea(pp, hist, pp.dir); if (v > ap) { ap = v; prev = pp; } }
    const al = histArea(last, hist, last.dir);
    if (ap <= 1e-9) continue;
    out.checked_n++;
    const r = al / ap;
    ratios.push(r);
    if (r <= 0.5) {
      out.weaken_n++;
      if (out.list.length < 8) out.list.push({ start: s.start_date, end: s.end_date, dir: s.dir === "up" ? "向上段" : "向下段", ratio: round4(r), prev_date: prev.end_date });
    }
  }
  if (ratios.length) { const q = ratios.slice().sort((x, y) => x - y); out.ratio_med = round4(q[Math.floor(q.length / 2)]); }
  /* 卡 a-20261224-002 / 错误 e-20261202-007（把段内力度衰减当段内背驰信号发布、72.5% 命中＝恒真）：
     ① base rate 改为**运行期按本样本实算**，不再写死某个版本的常数（旧版写死 10,995/15,173=72.5% 源于
        v1.60.264 单口径统计，引擎已漂移，该常数既不可复算也会过期）；
     ② 加硬闸：rate ≥ 0.6 只当粗筛，任何情况下 is_signal 恒为 false，下游不得把它当买卖点/背驰信号消费；
     ③ 全库实测（实盘 + 随机重排零假面）落成 base_rate_ref，供页面并列展示，不再靠一句「base rate 太高」口说。 */
  const _br = out.checked_n ? (out.weaken_n / out.checked_n) : null;
  out.base_rate = (_br == null ? null : round4(_br));
  out.base_rate_n = out.checked_n;
  out.is_signal = false;
  out.gate = {
    kind: (_br != null && _br >= 0.6) ? "screen_only" : "clue_only",
    why: (_br != null && _br >= 0.6) ? "base_rate_high" : "need_lower_level_confirm",
    note: (_br != null && _br >= 0.6)
      ? "本样本 " + ((Math.round(_br * 1000) / 10)) + "% 满足（≥60%），近乎恒真，只当粗筛、不出信号"
      : "本样本 " + (_br == null ? "-" : ((Math.round(_br * 1000) / 10)) + "%") + " 满足（<60%），可作力度线索，仍须次级别中枢确认，不出信号"
  };
  out.base_rate_ref = {
    measured_at: "2026-12-27", card: "a-20261224-002",
    pool: "14 文件池（与 bt_stages.js 同集）/ START60 / step60 滚窗",
    real: { checked: 217, weaken: 117, rate: 0.5392 },
    null: { method: "close 日收益随机重排重建 OHLC，2 变体", checked: 199, weaken: 146, rate: 0.7337 },
    gap: -0.1945, verdict: "nearly_tautology",
    why: "随机重排后满足率 73.4% 反而高于实盘 53.9%——该条件在无序序列上更易满足，对真实结构没有区分度",
    superseded: "旧版硬编码 10,995/15,173=72.5% 系 v1.60.264 单口径统计，已作废"
  };
  out.note = "段内至少三段同向推动、最后一笔面积 ≤ 段内最强同向笔的一半记「段内力度衰减」（0.5 属参数层口径）。"
    + "本样本 " + out.weaken_n + "/" + out.checked_n + " 段（" + (_br == null ? "-" : ((Math.round(_br * 1000) / 10)) + "%") + "）。"
    + "全库对照见 base_rate_ref：随机重排零假面 73.4% 高于实盘 53.9%，近乎恒真、无区分度——只当粗筛，不做信号；"
    + "真正的段内背驰还要次级别中枢确认";
  return out;
}

/* S71：盘整背驰后的三种演变——回中枢 / 反转 / 原方向延续（背了又背） */
function panDivEvo(divs, pens, klines, pivotsSeg, horizon) {
  const H = Number(horizon) || 30;
  const out = { n: 0, horizon: H, cont_n: 0, reverse_n: 0, back_n: 0, no_pivot_n: 0, none_n: 0,
    rate_back: null, rate_rev: null, rate_cont: null, list: [], note: null,
    src: "chanluns.com 第19-21课（盘整背驰后走势演变）；青派缠论第14-16讲" };
  const dv = divs || [], ps = pens || [], ks = klines || [], pv = pivotsSeg || [];
  if (!dv.length || !ps.length || !ks.length) { out.note = "无背驰记录，无法统计盘整背驰后的演变"; return out; }
  for (const d of dv) {
    const c = ps[d.c_pen];
    if (!c) continue;
    const e = (c.raw_end_idx == null ? c.end_idx : c.raw_end_idx);
    if (e == null || e < 0 || e >= ks.length) continue;
    let z = null, prevZ = null;
    for (const q of pv) {
      if (q.pen_start <= d.c_pen && d.c_pen <= q.pen_end) { z = q; break; }
      if (q.pen_end < d.c_pen) prevZ = q;
    }
    if (!z) z = prevZ;
    if (!z) { out.no_pivot_n++; continue; }
    out.n++;
    const down = d.dir === "down";
    let cont = false, rev = false, back = false, at = null;
    for (let i = e + 1; i <= Math.min(ks.length - 1, e + H); i++) {
      const h = ks[i].high, l = ks[i].low;
      if (down) {
        if (l < c.low - 1e-9) { cont = true; at = ks[i].date; break; }
        if (h > z.ZG + 1e-9) { rev = true; at = ks[i].date; break; }
        if (h >= z.ZD - 1e-9) back = true;
      } else {
        if (h > c.high + 1e-9) { cont = true; at = ks[i].date; break; }
        if (l < z.ZD - 1e-9) { rev = true; at = ks[i].date; break; }
        if (l <= z.ZG + 1e-9) back = true;
      }
    }
    if (cont) out.cont_n++;
    else if (rev) { out.reverse_n++; if (out.list.length < 8) out.list.push({ dir: down ? "底背驰" : "顶背驰", date: at, kind: "反转（离开中枢反向）" }); }
    else if (back) out.back_n++;
    else out.none_n++;
  }
  if (out.n) {
    out.rate_back = round4(out.back_n / out.n);
    out.rate_rev = round4(out.reverse_n / out.n);
    out.rate_cont = round4(out.cont_n / out.n);
  }
  out.note = "背驰后 " + H + " 根内：创同向新极值=原方向延续（背了又背）；反向离开中枢边界=反转；仅回到中枢区间=回中枢震荡。先判延续，再判反转，最后记回中枢";
  return out;
}

/* S72：MACD 面积走完才算背驰，等待期有多长（延迟的量） */
function divLagBars(macd, pens, divs, cap) {
  const CAP = Number(cap) || 120;
  const out = { n: 0, closed_n: 0, lag_med: null, lag_p90: null, lag_max: null, cap: CAP, note: null,
    src: "chanluns.com 顶级实战·市场陷阱走势分析；青派缠论第20讲（MACD 延迟性解决方案）" };
  const hist = (macd && macd.hist) || null, ps = pens || [], dv = divs || [];
  if (!hist || !hist.length || !ps.length || !dv.length) { out.note = "无背驰或 MACD，无法统计面积走完的延迟"; return out; }
  const lags = [];
  for (const d of dv) {
    const c = ps[d.c_pen];
    if (!c) continue;
    const a = (c.raw_start_idx == null ? c.start_idx : c.raw_start_idx);
    const b = (c.raw_end_idx == null ? c.end_idx : c.raw_end_idx);
    if (a == null || b == null || b < a) continue;
    const want = d.dir === "down" ? -1 : 1;
    let peak = 0;
    for (let i = a; i <= b; i++) { const v = hist[i] || 0; if (Math.sign(v) === want) peak = Math.max(peak, Math.abs(v)); }
    if (peak <= 1e-9) continue;
    out.n++;
    let found = -1;
    for (let i = b + 1; i < Math.min(hist.length, b + CAP + 1); i++) {
      const h1 = Math.abs(hist[i] || 0), h2 = Math.abs(hist[i - 1] || 0), h3 = Math.abs(hist[i - 2] || 0);
      if (h1 <= peak * 0.5 + 1e-12 && h1 <= h2 + 1e-9 && h2 <= h3 + 1e-9) { found = i; break; }
    }
    if (found >= 0) { lags.push(found - b); out.closed_n++; }
  }
  if (lags.length) {
    const q = lags.slice().sort((x, y) => x - y);
    out.lag_med = q[Math.floor(q.length / 2)];
    out.lag_p90 = q[Math.min(q.length - 1, Math.floor(q.length * 0.9))];
    out.lag_max = q[q.length - 1];
  }
  out.note = "背驰 c 段终点到「面积走完」（末柱 ≤ 峰值一半且连续 3 根收缩）之间的根数 = 等 MACD 确认的延迟；延迟的中位数就是「必须等面积走完」的代价";
  return out;
}

/* S73：中枢内部强弱——首段与末段的力度比 */
function pivotStrength(pivotsSeg, segments, pens, macd) {
  const out = { n: 0, strong_n: 0, weak_n: 0, neutral_n: 0, ratio_med: null, list: [], note: null,
    src: "青派缠论第23讲（中枢内部结构强弱）；chanluns.com 第21课" };
  const pv = pivotsSeg || [], sg = segments || [], ps = pens || [];
  const hist = (macd && macd.hist) || null;
  if (!pv.length || !sg.length || !hist) { out.note = "无段中枢或 MACD，无法比较中枢内部强弱"; return out; }
  const ratios = [];
  for (const z of pv) {
    const a = Math.max(0, z.seg_start), b = Math.min(sg.length - 1, z.seg_end);
    if (b - a < 2) continue;
    const first = sg[a], last = sg[b];
    const af = _segArea(ps, first, hist), al = _segArea(ps, last, hist);
    if (af <= 1e-9) continue;
    out.n++;
    const r = al / af;
    ratios.push(r);
    if (r >= 1.2) out.strong_n++;
    else if (r <= 0.8) out.weak_n++;
    else out.neutral_n++;
    if (out.list.length < 6) out.list.push({ start: z.start_date, end: z.end_date, first: round4(af), last: round4(al), ratio: round4(r), kind: r >= 1.2 ? "强" : (r <= 0.8 ? "弱" : "中") });
  }
  if (ratios.length) { const q = ratios.slice().sort((x, y) => x - y); out.ratio_med = round4(q[Math.floor(q.length / 2)]); }
  out.note = "中枢末段力度 / 首段力度 ≥1.2 记强中枢（震荡加剧、易反向突破），≤0.8 记弱中枢（收敛、易顺向突破）；1.2/0.8 属参数层口径";
  return out;
}

/* S74：收敛三角形——中枢内各段振幅逐段收敛 */
function pivotTriangle(pivotsSeg, segments, ratio) {
  const R = Number(ratio) || 0.9;
  const out = { n: 0, tri_n: 0, ratio: R, list: [], note: null,
    src: "阿娇版 第23/24课答疑（p.345 / p.440）；chanluns.com 第28课（次级别与三角形）" };
  const pv = pivotsSeg || [], sg = segments || [];
  if (!pv.length || !sg.length) { out.note = "无段中枢，无法识别收敛三角形"; return out; }
  for (const z of pv) {
    const a = Math.max(0, z.seg_start), b = Math.min(sg.length - 1, z.seg_end);
    if (b - a < 2) continue;
    out.n++;
    const amps = [];
    for (let i = a; i <= b; i++) if (sg[i]) amps.push(sg[i].high - sg[i].low);
    let streak = 0, ok = false;
    for (let i = 1; i < amps.length; i++) {
      if (amps[i] > 1e-9 && amps[i] <= amps[i - 1] * R + 1e-12) streak++;
      else streak = 0;
      if (streak >= 2) { ok = true; break; }
    }
    if (ok) {
      out.tri_n++;
      if (out.list.length < 6) out.list.push({ start: z.start_date, end: z.end_date, amps: amps.map(x => round4(x)) });
    }
  }
  out.note = "中枢内连续 3 段振幅逐段 ≤ 前一段 × 0.9 记「收敛三角形」：中枢压缩越久突破越猛，但回抽与骗线多，不追第一根";
  return out;
}

/* ---------------- v1.60.294 递归级别链（缠析口径接入） ----------------
   来源：缠析 0.4.1 内核 chan-core v0.52.0 的结构递归——把本级别每段压成一根合成K线，
   再跑同一套笔/段/中枢，逐级上推；每级给中枢与走势类型，每个构件标「最晚可知时刻」。
   只借结构递归与可知性口径，不替换本项目第65课线段划分（段仍走特征序列）。 */
function rvRecR3(x) { return (typeof x === "number" && isFinite(x)) ? Number(x.toFixed(3)) : null; }
function rvRecSynthBars(segs) {
  const out = [];
  for (let i = 0; i < segs.length; i++) {
    const s = segs[i];
    if (!s || typeof s.high !== "number" || typeof s.low !== "number") continue;
    const up = s.dir === "up";
    out.push({ date: s.end_date, open: up ? s.low : s.high, high: s.high, low: s.low,
      close: up ? s.high : s.low, volume: 1, synthetic: true, seg_src: i });
  }
  return out;
}
/* v1.60.296 中枢扩张：相邻两座同级别中枢的 [ZD,ZG] 若重叠，按原文合并成一个高一级中枢，
   区间取重叠区（不是简单并集）。扩张之后再把原来两座分别比高低，会把「盘整」误读成趋势，
   所以趋势判定改用扩张后的中枢序列。 */
function rvRecExpansions(piv) {
  const P = piv || [], out = [];
  let i = 0;
  while (i < P.length) {
    let j = i, zd = P[i].ZD, zg = P[i].ZG;
    while (j + 1 < P.length) {
      const lo = Math.max(zd, P[j + 1].ZD), hi = Math.min(zg, P[j + 1].ZG);
      if (!(lo < hi)) break;
      zd = lo; zg = hi; j++;
    }
    if (j > i) out.push({ from: i, to: j, n: j - i + 1, zd: rvRecR3(zd), zg: rvRecR3(zg),
      start: P[i].start_date || null, end: P[j].end_date || null,
      why: "第 " + (i + 1) + "–" + (j + 1) + " 座中枢区间依次重叠，重叠区 " + rvRecR3(zd) + "–" + rvRecR3(zg) + "，合并为高一级中枢" });
    i = j + 1;
  }
  return out;
}
function rvRecTrend(units) {
  if (!units || !units.length) return { trend: "无中枢", why: "本级别尚未形成中枢，走势类型未定", steps: 0 };
  if (units.length === 1) return { trend: "盘整", why: "只有 1 个" + (units[0].label || "中枢") + "，按盘整处理", steps: 0 };
  const a = units[units.length - 2], b = units[units.length - 1];
  const fa = a.zd + "–" + a.zg, fb = b.zd + "–" + b.zg;
  if (b.zg > a.zg && b.zd > a.zd) return { trend: "上涨", why: "后一个" + b.label + "的 ZG、ZD 均抬高（" + fa + " → " + fb + "）", steps: 1 };
  if (b.zg < a.zg && b.zd < a.zd) return { trend: "下跌", why: "后一个" + b.label + "的 ZG、ZD 均降低（" + fa + " → " + fb + "）", steps: 1 };
  return { trend: "盘整", why: "相邻两个" + b.label + "区间重叠或错位（" + fa + " vs " + fb + "），未构成中枢移动", steps: 0 };
}
function rvRecZhongyin(seg, piv, lastClose) {
  if (!seg) return null;
  const p = piv && piv.length ? piv[piv.length - 1] : null;
  if (!p) return { state: "无中枢", why: "本级别还没有中枢，当前段只是线段延伸", action: "不作买卖点依据" };
  const inside = typeof lastClose === "number" && lastClose >= p.ZD && lastClose <= p.ZG;
  if (inside) return { state: "延伸", why: "现价 " + rvRecR3(lastClose) + " 仍在最后一座中枢 " + rvRecR3(p.ZD) + "–" + rvRecR3(p.ZG) + " 内，属中枢延伸", action: "延伸段内按中枢震荡处理，不追单边" };
  const dirOut = (lastClose > p.ZG) ? "上" : "下";
  return { state: "离开", why: "现价 " + rvRecR3(lastClose) + " 已向" + dirOut + "离开中枢 " + rvRecR3(p.ZD) + "–" + rvRecR3(p.ZG) + "，新中枢未确认", action: "等离开段回抽不进中枢再认新生/三类买点，未确认前不按趋势追" };
}
function rvRecZhongyinCand(segs, pivotsSeg, lastClose) {
  /* v1.60.295 中阴候选中枢：原文「三个次级别走势重叠成中枢」——从最后一座已确认中枢之后，
     取连续 3 段的重叠区间作候选区间；后续段若仍在区间内即延伸，离开即候选终止。
     缠析 zhongyin.entities 的 formation_units 口径，只保留能对上的部分（构成单位、出生时刻、延伸计数）。 */
  const units = [];
  const pv = pivotsSeg || [];
  const last = pv.length ? pv[pv.length - 1] : null;
  const label = (u) => (u.dir === "up" ? "向上段" : "向下段");
  const unitOf = (u, idx) => ({ cls: label(u), dir: u.dir, start: u.start_date, end: u.end_date,
    high: rvRecR3(u.high), low: rvRecR3(u.low),
    known_at: (idx + 1 < (segs || []).length ? segs[idx + 1].end_date : null) });
  /* 最后一座中枢还没闭合（终结于最后一个段）时，不存在「中枢之后的新段」，
     此时中阴要说的不是新中枢，而是「旧中枢还在延伸、区间未定」。 */
  if (last && (segs || []).length && last.seg_end === segs.length - 1) {
    const own = (segs || []).slice(last.seg_start, last.seg_end + 1).map((u, k) => unitOf(u, last.seg_start + k));
    return { state: "延伸中", formed: false, pos: null, zd: rvRecR3(last.ZD), zg: rvRecR3(last.ZG),
      units_n: own.length, units: own, need: 0, extend_n: 0, updates: [], open_pivot: true,
      why: "最后一座中枢 " + rvRecR3(last.ZD) + "–" + rvRecR3(last.ZG) + " 尚未闭合（其终结单位就是最后一段），区间还可能被延伸改写",
      action: "中枢未闭合时不把它当已完成的区间：等离开段出现再判新生，期间的买卖点只能作观察" };
  }
  const from = last ? (last.seg_end + 1) : 0;
  for (let i = from; i < (segs || []).length; i++) units.push(segs[i]);
  if (units.length < 3) {
    return { state: "未成形", formed: false, zd: null, zg: null, units_n: units.length,
      units: units.map((u, k) => unitOf(u, from + k)), need: 3 - units.length, extend_n: 0, updates: [],
      why: "最后一座中枢之后只有 " + units.length + " 段，凑不成 3 段重叠，新中枢未成形",
      action: "段数不足时不给中阴结论，只标缺口" };
  }
  const a = units[0], b = units[1], c = units[2];
  const zd = Math.max(a.low, b.low, c.low), zg = Math.min(a.high, b.high, c.high);
  if (!(zd < zg)) {
    return { state: "未成形", formed: false, zd: null, zg: null, units_n: units.length,
      units: units.map((u, k) => unitOf(u, from + k)), need: 0, extend_n: 0, updates: [],
      why: "最后一座中枢之后的前 3 段（" + rvRecR3(a.high) + "/" + rvRecR3(a.low) + "、" +
        rvRecR3(b.high) + "/" + rvRecR3(b.low) + "、" + rvRecR3(c.high) + "/" + rvRecR3(c.low) + "）无共同重叠区间",
      action: "无重叠即不构成中枢，等下一段形成重叠再认候选" };
  }
  const updates = [];
  let extend = 0, broke = null;
  for (let j = 3; j < units.length; j++) {
    const u = units[j];
    if (u.low >= zd && u.high <= zg) { extend++; updates.push({ at: u.end_date, kind: "延伸", why: "第 " + (j + 1) + " 段仍在候选区间内" }); }
    else { broke = u; updates.push({ at: u.end_date, kind: "离开", why: "第 " + (j + 1) + " 段已越出候选区间" }); break; }
  }
  const inside = typeof lastClose === "number" && lastClose >= zd && lastClose <= zg;
  const pos = (inside ? "in" : (lastClose > zg ? "above" : "below"));
  return { state: (broke ? "候选终止" : "候选成立"), pos: pos, formed: true,
    zd: rvRecR3(zd), zg: rvRecR3(zg), units_n: units.length, units: units.map((u, k) => unitOf(u, from + k)),
    formed_at: c.end_date, known_at: c.end_date, extend_n: extend,
    broke_at: broke ? broke.end_date : null, updates: updates.slice(0, 8),
    why: "候选区间 " + rvRecR3(zd) + "–" + rvRecR3(zg) + " 由前 3 段重叠确定" + (extend ? "，其后 " + extend + " 段仍在区间内" : "") +
      (broke ? "，第 " + (units.indexOf(broke) + 1) + " 段已离开（" + broke.end_date + "）" : ""),
    action: (broke ? "候选已终止，按下一段离开方向看新生中枢是否成形" : "候选成立但未定级：等第 4 段确认延伸，再按三类买卖点处理") };
}
/* v1.60.296 中阴候选史：缠析保留 4 组历史候选，我们按「每一座已闭合中枢都曾是一组候选」记账，
   取最近 3 组 + 当前活候选，回答「上一组候选最后长成了哪座中枢、延伸了几段」。 */
function rvRecZhongyinSeq(pivotsSeg, segs, live) {
  const P = pivotsSeg || [], S = segs || [], seq = [];
  const from = Math.max(0, P.length - 3);
  for (let i = from; i < P.length; i++) {
    const p = P[i];
    const si = (p.seg_start !== undefined) ? p.seg_start : 0;
    const ei = (p.seg_end !== undefined) ? p.seg_end : 0;
    const units = (p.seg_count !== undefined) ? p.seg_count : (p.count !== undefined ? p.count : null);
    const bi = si + 2;
    seq.push({ idx: i + 1, state: "已成中枢", zd: rvRecR3(p.ZD), zg: rvRecR3(p.ZG),
      birth_at: S[bi] ? S[bi].end_date : null,
      units_n: units, extend_after: (units == null ? null : Math.max(0, units - 3)),
      known_at: S[ei + 1] ? S[ei + 1].end_date : null });
  }
  if (live && live.state) seq.push({ idx: P.length + 1, state: live.state, live: true,
    zd: live.zd, zg: live.zg, birth_at: live.formed_at || null, units_n: live.units_n,
    known_at: live.known_at || null });
  return seq;
}
/* v1.60.297 结构仓位上限：把「段级方向 + 笔级方向 + 中枢是否闭合 + 中阴候选」合成一个 0~5 成的档位。
   依据都来自原文：大级别定方向、小级别找买卖点（级别联立）；中枢未完成时区间未定、不能当支撑压力用；
   中阴阶段走势未确认、只可观察；9 段以上中枢级别更高、波动更大，仓位上要更保守。
   这不是买卖信号，是给操作建议一个上限，防止「结构还没确认就给满仓」。 */
function rvRecBias(levels, zy, cross) {
  const L1 = levels[0], L2 = levels[1] || null;
  const hi = (L2 && L2.pivot_n) ? L2 : L1;      // 有段级中枢就以段级为准
  const lo = (L2 && L2.pivot_n) ? L1 : null;
  const why = [], gate = [];
  let cap = 5, bias = "中性";
  const ht = hi.trend, lt = lo ? lo.trend : null;
  if (ht === "无中枢") { cap = 1; bias = "中性"; why.push("大级别还没有中枢，方向未定"); gate.push("无中枢不给方向"); }
  else if (ht === "下跌") {
    if (lt === "上涨") { cap = 2; bias = "偏空"; why.push("段级下跌、笔级上涨：只是段内反弹"); gate.push("只做短差，不追突破，反弹到段级中枢下沿减"); }
    else if (lt === "下跌") { cap = 0; bias = "偏空"; why.push("两级同时下跌，未出现转折结构"); gate.push("不接下跌，等段级出现第一座更高中枢"); }
    else { cap = 2; bias = "偏空"; why.push("段级下跌、笔级盘整：横盘在中枢里耗"); gate.push("盘整不追，破位才动"); }
  } else if (ht === "上涨") {
    if (lt === "下跌") { cap = 3; bias = "偏多"; why.push("段级上涨、笔级回调：回调找买点"); gate.push("回调不破段级 ZD 才买，破了作废"); }
    else if (lt === "上涨") { cap = 5; bias = "偏多"; why.push("两级同向上涨，结构一致"); gate.push("顺势可持，跌破笔级中枢 ZD 减仓"); }
    else { cap = 4; bias = "偏多"; why.push("段级上涨、笔级盘整：中枢震荡蓄势"); gate.push("等离开中枢回抽不进再上"); }
  } else { cap = 2; bias = "中性"; why.push("段级盘整，方向未选"); gate.push("盘整区间内只做高抛低吸，不做趋势单"); }
  const baseCap = cap;
  const hp = hi.pivots && hi.pivots.length ? hi.pivots[hi.pivots.length - 1] : null;
  if (hp && hp.open) { cap = Math.max(0, cap - 1); why.push("末座中枢未闭合，区间还可能被延伸改写"); gate.push("区间未定，不把 ZD 当支撑"); }
  if (hp && hp.upgrade) { cap = Math.max(0, cap - 1); why.push("中枢构成 " + hp.units + " 单位，已按高一级看"); gate.push("级别已升级，波动更大，上限下调"); }
  if (zy && (zy.state === "未成形" || zy.state === "延伸中")) {
    cap = Math.max(0, cap - 1);
    why.push("中阴候选" + zy.state + "，新中枢还没定");
    gate.push("中阴阶段只观察，不按新中枢给点位");
  } else if (zy && zy.state === "候选终止") { why.push("上一组候选已终止，新中枢在长"); gate.push("等候选重新成形再谈买卖点"); }
  const s = cross ? cross : null;
  return { cap: cap, base_cap: baseCap, bias: bias, why: why, gate: gate,
    basis: (hi.name || "") + " 走势" + hi.trend + (lt ? "；笔级走势" + lt : ""),
    note: "这是结构给的仓位上限，不是买卖指令：上限 0 成 = 结构未确认，别用「跌多了」当理由进场" };
}
function rvRecChain(klines, base) {
  base = base || {};
  const levels = [];
  const lastClose = (klines && klines.length) ? klines[klines.length - 1].close : null;
  function buildLevel(lv, unitName, unitN, piv, name) {
    const knownOf = (i) => (unitN && i + 1 < unitN.length ? (unitN[i + 1] && unitN[i + 1].end_date) || null : null);
    const R = [];
    for (let i = 0; i < (piv || []).length; i++) {
      const p = piv[i];
      const si = (p.seg_start !== undefined) ? p.seg_start : p.pen_start;
      const ei = (p.seg_end !== undefined) ? p.seg_end : p.pen_end;
      const prev = i > 0 ? piv[i - 1] : null;
      const prevTo = prev ? ((prev.seg_end !== undefined) ? prev.seg_end : prev.pen_end) : null;
      /* v1.60.295：中枢出生类型与是否仍在延伸。缠析口径：birthKind=beat（构成单位闭合即出生）、
         open=最后一座且终结于最后一个单位（还能延长，不能当已完成的区间用）。 */
      const birthUnit = unitN ? unitN[ei] : null;
      /* 原文：中枢的延伸超过 9 段（3 段成形 + 6 段延伸）就按更高级别中枢看，这里如实标出来 */
      const uN = (p.seg_count !== undefined) ? p.seg_count : (p.count !== undefined ? p.count : null);
      R.push({ zd: rvRecR3(p.ZD), zg: rvRecR3(p.ZG), start: p.start_date || null, end: p.end_date || null,
        from: si, to: ei, units: uN, upgrade: !!(uN != null && uN >= 9), known_at: knownOf(ei),
        birth_kind: (prevTo === null ? "first" : (si <= prevTo ? "extend" : "rebirth")),
        birth_at: birthUnit ? birthUnit.end_date : null,
        open: !!(unitN && ei === unitN.length - 1),
        gg: rvRecR3(p.GG), dd: rvRecR3(p.DD) });
    }
    /* v1.60.296 先算扩张，再拿扩张后的中枢序列判走势 */
    const exp = rvRecExpansions(piv);
    const gcover = {};
    for (let g = 0; g < exp.length; g++) for (let k = exp[g].from; k <= exp[g].to; k++) gcover[k] = exp[g];
    const basis = [];
    for (let i = 0; i < R.length; i++) {
      const g = gcover[i];
      if (g) { if (g.from === i) basis.push({ zd: g.zd, zg: g.zg, label: "扩张中枢（" + g.n + " 座合并）" }); }
      else basis.push({ zd: R[i].zd, zg: R[i].zg, label: "中枢" });
    }
    const tr = rvRecTrend(basis);
    const lastUnit = unitN && unitN.length ? unitN[unitN.length - 1] : null;
    const lastKnown = knownOf((unitN ? unitN.length : 0) - 1);
    return { level: lv, name: name, unit: unitName, unit_n: (unitN ? unitN.length : 0), pivot_n: R.length,
      pivots: R, expand: exp, trend_basis_n: basis.length, trend: tr.trend, trend_why: tr.why,
      last_unit_end: lastUnit ? lastUnit.end_date : null, last_unit_known: lastKnown,
      zhongyin: rvRecZhongyin(lastUnit, piv, lastClose) };
  }
  if (base.segments && base.segments.length >= 3) {
    levels.push(buildLevel(1, "笔", base.pens, base.penPivots, (base.level || "本级别") + "·笔级中枢"));
  }
  if (base.segments && base.segments.length >= 3 && base.pivotsSeg && base.pivotsSeg.length) {
    levels.push(buildLevel(2, "段", base.segments, base.pivotsSeg, (base.level || "本级别") + "·段级中枢"));

  }
  const segKnown = [];
  for (let i = 0; i < (base.segments || []).length; i++) {
    const u = base.segments[i];
    segKnown.push({ i: i, end: u.end_date, known_at: (i + 1 < base.segments.length ? base.segments[i + 1].end_date : null) });
  }
  const zyCand = rvRecZhongyinCand(base.segments || [], base.pivotsSeg || [], lastClose);
  const zySeq = rvRecZhongyinSeq(base.pivotsSeg || [], base.segments || [], zyCand);
  const vbias = rvRecBias(levels, zyCand, null);
  return { version: "v1.60.297/zx-rec",
    method: "以「次级别走势」为单位逐级上推（缠析 chan-core 0.52.0 结构递归法）；本版落地笔级/段级两层，段以上如实标缺口",
    note: "known_at 为保守口径：一个单位要等下一单位完成才标可知；最后一个单位留空 = 未确认（中阴）",
    levels: levels, seg_known: segKnown, zhongyin_cand: zyCand, zhongyin_seq: zySeq, bias: vbias };
}
/* v1.60.294 递归链统一在 analyze 出口挂载：不改 analyze 函数体，避免误插到别的 helper */
(function () {
  var _rawAnalyze = analyze;
  analyze = function (klines, opts, extra) {
    var out = _rawAnalyze(klines, opts, extra);
    try {
      var o = (typeof opts === "string") ? { level: opts } : (opts || {});
      if (extra && typeof extra === "object") o = Object.assign({}, o, extra);
      if (!out.rec_chain && o.recChain !== false) {
        out.rec_chain = rvRecChain(klines, { segments: out.segments, pivotsSeg: out.pivots_seg, penPivots: out.pivots, pens: out.pens,
          level: (out.meta && out.meta.level) || o.level || "" });
      }
    } catch (e) { out.rec_chain = { error: String((e && e.message) || e) }; }
    return out;
  };
})();

/* ---------------- v1.60.325 判定键 / 展示键分离 ----------------
   教训（v1.60.324 主套件 8 条误报）：v259 之后给候选加了 strength_tier / trigger_fq / after3.note
   这类解释键，检查脚本没有同步投影，于是一批「文案与解释字段新增」被记成了「结论漂移」。
   这里把展示键集中登记一处，页面与测试都按这张表投影，新增展示键只改这一行。 */
const DISPLAY_KEYS = [
  "date_pen_end", "date_fixed", "date_caliber", "pen_unconfirmed", "pen_unconfirmed_idx",
  "point_pen_idx", "obs_kind", "pen_idx_role", "pivot_level_basis", "level_basis", "pen_backing",
  "volume_state", "vol_state", "mid_yin_state", "mid_yin_basis", "bar_extreme_conflict",
  "volume_ratio", "volume_layer", "volume_note", "strength_check", "stale_basis", "stale_note",
  "ref_price", "ref_basis", "ref_anchor", "dist_pct", "dist_note", "span_note", "span_max_days",
  "third_leave_win", "third_ret_win", "level_caution", "trigger_fq",
  "strength_tier", "strength_n", "strength_caliber"
];

/* note 只留「数字骨架」参与比对：剔除日期、第 N 课、L 行号、笔#N，
   剩下的价位/根数若变了，说明文案真的改了结论，必须被看见；
   只是把 ZG= 换成「中枢上沿」这种措辞改动，不应算漂移。 */
function noteSkeleton(s) {
  let t = String(s == null ? "" : s);
  t = t.replace(/\d{4}-\d{2}-\d{2}/g, " ").replace(/\d{4}-\d{2}/g, " ");
  t = t.replace(/第\s*\d+\s*课/g, " ").replace(/L\d+(?:-\d+)?/g, " ");
  t = t.replace(/笔#\d+/g, " ").replace(/候选#\d+/g, " ");
  return (t.match(/\d+(?:\.\d+)?/g) || []).map(function (v) { return +v; })
    .sort(function (a, b) { return a - b; }).join(",");
}

/* Node 可测试导出 */
/* ================= v1.60.326 原文缺口补全（B/C 类） =================
   B 类：S35 均线相交面积（教材第三条力度口径）/ S66 趋势形成定义 / S65 背驰-转折三分类；
   C 类：C1 中枢升级的级别折算（笔口径 + 段口径并列）/ C2 走势分解原则违例诊断。
   全部只作披露与诊断，不改任何买卖点判定链路。 */

const LV_CHAIN = ["1分钟", "5分钟", "15分钟", "30分钟", "60分钟", "日线", "周线", "月线", "年线"];

function levelShiftName(levelName, off) {
  const i = LV_CHAIN.indexOf(String(levelName || ""));
  if (i < 0 || !off) return null;
  const j = Math.max(0, Math.min(LV_CHAIN.length - 1, i + off));
  return (j === i) ? null : LV_CHAIN[j];
}

/* S35：相邻两条均线交叉所围面积，比较两段同向力度。
   教材（图解 p.111）只说「面积缩小即力度衰减」，没给均线对与面积算法。
   工程口径：MA5 与 MA10 的逐根绝对差累加（用 |MA5−MA10| 近似两线围成的面积），按笔切段，
   取连续三条同向笔 a/b/c，比较 c 与 b（价格须创新极值才入样本）。
   退化判定（e-20261202-007）：样本<30 或「面积缩小」占比 ≥90% / ≤10% 即判恒真/恒假，作废。 */
function maCrossAreaDivergence(klines, pens) {
  if (!klines || klines.length < 30 || !pens || pens.length < 5) {
    return { n: 0, valid: false, note: "K 线或笔不足，判不出", rows: [] };
  }
  const closes = klines.map(function (k) { return +k.close; });
  const m5 = sma(closes, 5), m10 = sma(closes, 10);
  const areaOf = function (p) {
    let a = 0, n = 0;
    const st = Math.max(0, p.start_idx), en = Math.min(closes.length - 1, p.end_idx);
    for (let i = st; i <= en; i++) {
      if (m5[i] === null || m10[i] === null) continue;
      a += Math.abs(m5[i] - m10[i]); n++;
    }
    return n ? a : 0;
  };
  const rows = [];
  for (let i = 2; i < pens.length; i++) {
    const a = pens[i - 2], b = pens[i - 1], c = pens[i];
    /* 笔必然同向交替：同向的两段是 i 与 i-2，i-1 是中间的反向回抽。
       旧稿写「三笔同向」永远不成立，n 恒 0 —— 本轮修正。 */
    if (a.dir !== c.dir) continue;
    const ab = areaOf(a), cb = areaOf(c);
    if (!(ab > 0)) continue;
    const newExt = (c.dir === "up") ? (c.high > b.high) : (c.low < b.low);
    rows.push({ dir: c.dir, new_extreme: newExt, area_b: round4(ab), area_c: round4(cb),
      ratio: round4(cb / ab), c_end: c.end_date, a_end: a.end_date });
  }
  const ext = rows.filter(function (r) { return r.new_extreme; });
  const shrink = ext.filter(function (r) { return r.ratio < 1; }).length;
  const share = ext.length ? (shrink / ext.length) : null;
  const degenerate = (ext.length < 30) || (share !== null && (share >= 0.9 || share <= 0.1));
  return {
    n: rows.length, n_new_extreme: ext.length, shrink_n: shrink,
    shrink_share: share === null ? null : round4(share),
    valid: !degenerate, rows: rows.slice(-6),
    note: degenerate
      ? ("创新极值的同向三笔组 " + ext.length + " 个，面积缩小占 " + (share === null ? "NA" : (share * 100).toFixed(1) + "%")
        + "：退化（≥90% 或 ≤10% 恒真/恒假），按脑体 e-20261202-007 只登记、不作判据")
      : ("教材第三条力度口径：两段同向 c/b 的面积比 <1 即力度衰减；本轮 " + ext.length + " 组，缩小占 "
        + (share * 100).toFixed(1) + "%，只作披露，不参与背驰判决"),
    rule: "图解 p.111（教材第三条力度口径）；自定：|MA5−MA10| 逐根累加近似交叉围面积，笔内求和"
  };
}

/* S66：趋势形成 = 第一座中枢之后出现第三类买点、且该向上段非背驰（原文 107 课）。
   S76②「选上涨段没有背驰的股」同一条判据的选股用法。 */
function trendConfirmedOf(piv, cands, divPairs, pens) {
  if (!piv || piv.length < 2) return { confirmed: false, basis: "中枢不足 2 座，判不出" };
  let up = null;
  for (let i = 1; i < piv.length; i++) {
    if (piv[i].ZD > piv[i - 1].ZG) { up = { a: piv[i - 1], b: piv[i] }; break; }
  }
  if (!up) return { confirmed: false, basis: "最后两座中枢未上移，不构成上涨" };
  const aEnd = String(up.a.end_date || "");
  const thirds = (cands || []).filter(function (c) { return String(c.type || "").indexOf("三买") === 0; })
    .filter(function (c) { return String(c.date || "") > aEnd; });
  const upDiv = (divPairs || []).filter(function (d) {
    if (d.dir !== "up") return false;
    if (String(d.scope || "").indexOf("趋势") < 0) return false;
    const p = pens[d.c_pen];
    return p && String(p.end_date || "") > aEnd;
  });
  const confirmed = thirds.length > 0 && upDiv.length === 0;
  const upPairs = piv.filter(function (z, i) { return i > 0 && piv[i].ZD > piv[i - 1].ZG; }).length;
  return {
    confirmed: confirmed,
    up_pair_n: upPairs,
    third_after_n: thirds.length,
    up_div_n: upDiv.length,
    pivot: { date: up.a.end_date, ZD: round4(up.a.ZD), ZG: round4(up.a.ZG) },
    basis: confirmed
      ? "第一中枢后出现三买、且其后无向上的趋势背驰 → 按 107 课视为上涨趋势形成"
      : (thirds.length === 0 ? "第一中枢后未出现三买，趋势未确认"
        : "第一中枢后出现三买，但向上段已有趋势背驰，按 S76② 不算可选的上涨段"),
    rule: "土匪图文注解版 p.15（803，107 课）+ 选股法则②；只作提示，不改买卖点"
  };
}

/* S65：趋势背驰后只可能有三种结果（29 课 70a）：最后一个中枢级别扩展 / 该级别更大级别盘整 /
   该级别以上级别反趋势。原文不预测，这里做后验分类，30 根内判不出就写「未定」。 */
function divOutcome3Of(piv, divPairs, pens, klines) {
  const pairs = (divPairs || []).filter(function (d) {
    return String(d.scope || "").indexOf("趋势") >= 0 && pens && pens[d.c_pen];
  }).sort(function (x, y) { return (y.c_pen || 0) - (x.c_pen || 0); });
  if (!pairs.length) return { state: "无趋势背驰", note: "样本内没有趋势背驰，不适用" };
  const _idxOfDay = function (day) {
    for (let i = klines.length - 1; i >= 0; i--) if (String(klines[i].date).slice(0, 10) === day) return i;
    return -1;
  };
  let pair = pairs[0];
  for (let i = 0; i < pairs.length; i++) {
    const _p = pens[pairs[i].c_pen];
    const _i0 = _idxOfDay(String(_p.end_date || "").slice(0, 10));
    if (_i0 >= 0 && (klines.length - 1 - _i0) >= 20) { pair = pairs[i]; break; }
  }
  const cp = pens[pair.c_pen];
  const day = String(cp.end_date || "").slice(0, 10);
  let i0 = -1;
  for (let i = klines.length - 1; i >= 0; i--) if (String(klines[i].date).slice(0, 10) === day) { i0 = i; break; }
  if (i0 < 0) return { state: "未定", note: "背驰端点日期对不上 K 线，判不出" };
  const after = klines.length - 1 - i0;
  const lastZ = (function () {
    let z = null;
    for (let i = 0; i < piv.length; i++) if (piv[i].pen_end <= pair.c_pen) z = piv[i];
    return z;
  })();
  const post = piv.filter(function (z) { return z.pen_start > pair.c_pen; });
  const ext = post.filter(function (z) { return z.count >= 9 || z.upgraded; });
  const overlapLast = lastZ ? post.filter(function (z) { return !(z.ZD > lastZ.ZG || z.ZG < lastZ.ZD); }) : [];
  const awayUp = lastZ ? post.filter(function (z) { return z.ZD > lastZ.ZG; }) : [];
  const awayDn = lastZ ? post.filter(function (z) { return z.ZG < lastZ.ZD; }) : [];
  let state = "未定", why = "";
  if (ext.length) { state = "① 最后一个中枢级别扩展"; why = "其后新中枢笔数≥9 或已标升级"; }
  else if (overlapLast.length) { state = "② 该级别更大级别盘整"; why = "其后新中枢与最后中枢区间重叠"; }
  else if (pair.dir === "down" && awayUp.length) { state = "③ 以上级别反趋势（向上）"; why = "其后形成完全在上方的新中枢"; }
  else if (pair.dir === "up" && awayDn.length) { state = "③ 以上级别反趋势（向下）"; why = "其后形成完全在下方的新中枢"; }
  else if (after < 15) { state = "未定"; why = "背驰后不足 15 根，尚不能分类"; }
  else { state = "未定"; why = "30 根内未形成可分类的中枢结构"; }
  return { state: state, why: why, bars_after: after, dir: pair.dir, c_end: day,
    last_pivot: lastZ ? { ZD: round4(lastZ.ZD), ZG: round4(lastZ.ZG) } : null,
    rule: "土匪图文注解版 p.14（70a，29 课）：只保证回拉最后中枢，之后只做分类、不预测" };
}

function v326Additions(o) {
  const klines = o.klines || [], pens = o.pens || [], piv = o.pivots || [];
  /* 趋势/背驰后结构用「更细的那套中枢」：段中枢常只有 2 座，趋势判不出；
     笔中枢座数多，才判得出「最后两座中枢是否上移」。两套都来自同一份笔序列，口径写清楚。 */
  const pivFine = (o.pivPen && o.pivPen.length >= 3) ? o.pivPen : ((o.pivSeg && o.pivSeg.length >= 3) ? o.pivSeg : piv);
  const pivFineName = (pivFine === o.pivPen) ? "笔中枢" : ((pivFine === o.pivSeg) ? "段中枢" : "主口径中枢");
  const levelName = o.levelName || "";
  const divPairs = (o.divRaw && o.divRaw.pairs) || [];

  const maArea = maCrossAreaDivergence(klines, pens);
  const trend = trendConfirmedOf(pivFine, o.cands, divPairs, pens);
  const d3 = divOutcome3Of(pivFine, divPairs, pens, klines);

  /* C1 中枢升级的级别折算：笔口径 level_offset 与段口径 level_offset_seg 并列，
     折算到周期名必须带「≈」，且写明笔口径以 9 笔为 +1 级基数（S95 实测段内笔数中位 5 笔）。 */
  const ups = piv.filter(function (z) { return z.upgraded; });
  const byOff = {};
  ups.forEach(function (z) { const k = String(z.level_offset == null ? "?" : z.level_offset); byOff[k] = (byOff[k] || 0) + 1; });
  const upgrade = {
    pivot_n: piv.length, up_n: ups.length, by_offset: byOff,
    approx: ups.slice(-3).map(function (z) {
      const off = (z.level_offset == null ? 0 : z.level_offset);
      const offSeg = (z.level_offset_seg == null ? 0 : z.level_offset_seg);
      return { start: z.start_date, end: z.end_date, pen_count: z.count,
        offset_pen: off, offset_seg: offSeg,
        level_pen: levelShiftName(levelName, off) || "—",
        level_seg: levelShiftName(levelName, offSeg) || "—" };
    }),
    note: "笔口径按「9 笔 = +1 级」折算，段口径按「3 段 = 本级、9 段 = +1 级」；S95 实测段内笔数中位 5 笔、"
      + "35.9% 在 7 笔以上，笔口径容易升得快。两套并列，折算周期名一律带「≈」，不得只报一个数。",
    rule: "chanluns.com 第 24 课 + 原文级别递归；只作标注，不改中枢归属"
  };

  /* C2 走势分解原则违例：某级别走势类型里不应出现比该级别更大的中枢。
     近来走势范围内若出现升级中枢，提示「级别选低了」，只提示不改判定。 */
  const lastPen = pens.length - 1;
  const near = piv.filter(function (z) {
    return z.upgraded && z.pen_end >= lastPen - 5 && z.pen_end <= lastPen + 2;
  });
  const upLv = levelShiftName(levelName, 1);
  const mismatch = near.length ? {
    hit: true, n: near.length,
    pivot: { start: near[near.length - 1].start_date, end: near[near.length - 1].end_date,
      pen_count: near[near.length - 1].count, offset: near[near.length - 1].level_offset },
    suggest: upLv || "上一级别",
    note: "最近走势内出现已升级的中枢（笔数 " + near[near.length - 1].count + "，笔口径 +" + near[near.length - 1].level_offset
      + " 级）。按原文走势分解原则，本级走势类型内不应有更大级别中枢：可能级别选低，建议切到「" + (upLv || "上一级别") + "」复核；本提示不改任何结论。",
    rule: "原文「某级别走势类型中不可能出现比该级别更大的中枢」（走势分解原则）"
  } : { hit: false, n: 0, note: "近来走势内没有升级中枢，级别与结构自洽", rule: "同上" };

  return {
    ma_cross_area: maArea,
    trend_confirmed: trend,
    /* 两套口径都落盘，页面写清是哪一套判的 */
    trend_pivot_basis: pivFineName,
    div_outcome3: d3,
    pivot_upgrade: upgrade,
    level_mismatch: mismatch,
    rule_source: "v1.60.326 原文/教材缺口补全（S35 / S65 / S66 / C1 / C2）"
  };
}

/* ---------------- v1.60.327：S30 中枢状态→操作 / S47 时间之窗 / S75 反转式陷阱 ----------------
   三条原属「只登记、不落字段」的教材条目（CANON_SUPPLEMENT 里 f 为空），本版补成可计算字段。
   一律只披露、不改买卖点判定；算不出就写「判不出」，不猜、不用未来数据。 */

/* S30 中枢状态（延续/扩张/新生）→ 操作策略。
   用「前两座未合并的中枢」判：区间重叠=扩张（延续），不重叠且隔开=新生，ZD=ZG=临界。
   注意：合并后中枢链里相邻两座永远不相交，所以必须传未合并的笔中枢 pivPen。 */
function pivotStateOps(piv) {
  const arr = (piv || []).filter(function (z) { return z && z.ZD != null && z.ZG != null; });
  const n = arr.length;
  if (n < 2) {
    return { state: "判不出", advice: "中枢不足 2 座，延续/扩张/新生无从判起",
      basis: "未合并笔中枢 " + n + " 座", rule: "图解 p.72 中枢状态与操作策略" };
  }
  const a = arr[n - 2], b = arr[n - 1];
  const overlap = Math.min(a.ZG, b.ZG) - Math.max(a.ZD, b.ZD);
  let state, advice, gap = 0;
  if (overlap > 0) {
    state = "延续（扩张）";
    advice = "两中枢区间重叠：中枢扩张，操作级别下调一档或等升级完成；别当新趋势追，只在下沿试、上沿减";
  } else {
    gap = (b.ZD > a.ZG) ? (b.ZD - a.ZG) : (a.ZD - b.ZG);
    if (gap > 0) {
      const up = b.ZD > a.ZG;
      state = "新生（" + (up ? "向上" : "向下") + "）";
      advice = up
        ? "中枢向上新生：顺新趋势做，回抽不进原中枢（ZD≥原 ZG）即持有；跌回原 ZG 之下视为新生失败"
        : "中枢向下新生：只做反弹不做多，反弹回不到原中枢下沿即离场，不补仓";
    } else {
      state = "临界（ZD=ZG）";
      advice = "两中枢刚好接触：按延续处理，等第三座中枢定方向，不提前站队";
    }
  }
  return { state: state, advice: advice, overlap: round4(overlap), gap: round4(gap),
    a: { ZD: a.ZD, ZG: a.ZG, start: a.start_date, end: a.end_date },
    b: { ZD: b.ZD, ZG: b.ZG, start: b.start_date, end: b.end_date },
    rule: "图解 p.72：延续=下沿买上沿卖；扩张=降级或等升级；新生=顺新趋势做。只给策略，不改买卖点" };
}

/* S47 时间之窗：同向相邻两笔（隔一笔）的时长比，0.8~1.25 记「对称」。
   原文（第14课答疑）只说「低点到高点的周期常对称，以后再讲」，所以只作辅助、单列披露。 */
function timeWindowSymmetry(pens) {
  const rows = [];
  for (let i = 2; i < (pens || []).length; i++) {
    const a = pens[i - 2], b = pens[i];
    if (!a || !b || a.dir !== b.dir) continue;
    const ab = a.end_idx - a.start_idx + 1, bb = b.end_idx - b.start_idx + 1;
    if (!(ab > 0) || !(bb > 0)) continue;
    const r = bb / ab;
    rows.push({ dir: b.dir, a_bars: ab, b_bars: bb, ratio: round4(r),
      sym: (r >= 0.8 && r <= 1.25), b_end: b.end_date });
  }
  const n = rows.length;
  const sym = rows.filter(function (x) { return x.sym; }).length;
  const mean = n ? rows.reduce(function (s2, x) { return s2 + x.ratio; }, 0) / n : null;
  return {
    n: n, sym_n: sym, sym_share: n ? round4(sym / n) : null, mean_ratio: mean == null ? null : round4(mean),
    rows: rows.slice(-4), valid: n >= 8,
    note: n
      ? ("同向相邻两笔时长比落在 0.8~1.25 记对称：对称 " + sym + "/" + n + "（" + round4(sym / n) + "），均值比 " + round4(mean) + "；对数 <8 不给结论")
      : "笔太少，判不出时间对称",
    rule: "阿娇版 第14课 p.68 回复：低点到高点时间常对称，仅作辅助，不单独构成买卖点"
  };
}

/* 用「未合并的笔中枢链」切走势类型序列。
   合并后的中枢链段数常常只有 1~2 段（相邻中枢被 _mergeOverlapping 吃掉），
   反转式需要 ≥3 段，所以这里按未合并中枢重切；口径写清楚是哪一套判的。 */
function trendSeqOf(piv) {
  const arr = (piv || []).filter(function (z) { return z && z.ZD != null && z.ZG != null; });
  if (!arr.length) return [];
  const runs = [];
  let cur = { dir: "start", items: [arr[0]] };
  for (let i = 1; i < arr.length; i++) {
    const a = arr[i - 1], b = arr[i];
    const d = (b.ZD > a.ZG) ? "up" : (b.ZG < a.ZD) ? "down" : "overlap";
    if (cur.dir === "start") cur.dir = d;
    if (d === cur.dir) cur.items.push(b);
    else { runs.push(cur); cur = { dir: d, items: [b] }; }
  }
  runs.push(cur);
  return runs.map(function (r) {
    const first = r.items[0], last = r.items[r.items.length - 1];
    let kind;
    if (r.dir === "overlap") kind = "盘整";
    else if (r.items.length >= 2) kind = (r.dir === "up") ? "上涨" : "下跌";
    else kind = "盘整";  /* 原文：只有一个中枢的段就是盘整，不算趋势 */
    return { kind: kind, dir: r.dir, pivots: r.items.length,
      start_pen: first.pen_start, end_pen: last.pen_end,
      ZD: first.ZD, ZG: last.ZG };
  });
}

/* v1.60.335 第 44 课「中枢震荡的监视器」：原文只说「用次级别走势类型监视本级别中枢震荡，
   次级别每次进出中枢的力度对比，就是中枢是否延续的监视器」，没有量化口径。
   本函数把它变成可复算的读数：在中枢存续期间（pen_start..pen_end），逐笔统计「越过边界」的
   试探——上探 = 笔高 > ZG，下探 = 笔低 < ZD，幅度按中枢高度 (ZG-ZD) 归一；
   再按同向相邻两次比较，给「收敛 / 发散 / 持平 / 样本不足」。
   只作结构读数：不改买卖点、不改趋势、不据此给买卖建议（原文未给阈值，量化是工程口径）。 */
function oscMonitorOf(piv, pens) {
  const arr = (piv || []).filter(function (z) { return z && z.ZD != null && z.ZG != null; });
  const empty = { available: false, probes_up: 0, probes_down: 0, amps: [], trend: "不可判",
    note: "无中枢或笔数据不足，不给中枢震荡读数",
    rule: "原文第 44 课：中枢震荡的监视器（只有提法，未给量化口径）" };
  if (!arr.length || !pens || pens.length < 3) return empty;
  const z = arr[arr.length - 1];
  const h = z.ZG - z.ZD;
  if (!(h > 0)) return empty;
  const s0 = (z.pen_start == null) ? null : z.pen_start;
  const e0 = (z.pen_end == null) ? (pens.length - 1) : Math.min(z.pen_end, pens.length - 1);
  if (s0 == null || e0 - s0 < 2) return empty;
  const probes = [];
  for (let i = s0; i <= e0; i++) {
    const p = pens[i];
    if (!p) continue;
    /* v1.60.335 修正：试探方向必须取「笔自己的方向」。相邻笔共用端点——
       一笔下跌的起点就是上一笔的高点，若按「高点是否越过 ZG」判，会把同一次上探记两遍。 */
    if (p.dir === "up" && p.high > z.ZG) probes.push({ dir: "up", pen: i, amp: (p.high - z.ZG) / h, date: p.end_date || null, px: p.high });
    else if (p.dir === "down" && p.low < z.ZD) probes.push({ dir: "down", pen: i, amp: (z.ZD - p.low) / h, date: p.end_date || null, px: p.low });
  }
  const nUp = probes.filter(function (x) { return x.dir === "up"; }).length;
  const nDown = probes.filter(function (x) { return x.dir === "down"; }).length;
  /* 同向相邻比较：只看同方向的连续试探（中间夹一次反向试探也算同一条边界的多次试探）。
     比值 = 后一次 / 前一次，>1 放大（发散），<1 收窄（收敛）。 */
  const cmps = [], signs = [];
  let prev = null;
  for (let k = 0; k < probes.length; k++) {
    if (prev && prev.dir === probes[k].dir && prev.amp > 0) {
      const r = probes[k].amp / prev.amp;
      cmps.push({ dir: probes[k].dir, ratio: r, from: prev.amp, to: probes[k].amp });
      signs.push(r > 1.1 ? 1 : (r < 0.9 ? -1 : 0));
    }
    prev = probes[k];
  }
  let trend = "样本不足", detail = "";
  if (cmps.length) {
    const upN = signs.filter(function (x) { return x > 0; }).length;
    const dnN = signs.filter(function (x) { return x < 0; }).length;
    if (upN > dnN) trend = "发散（逐次放大）";
    else if (dnN > upN) trend = "收敛（逐次收窄）";
    else trend = "持平/交替";
    detail = cmps.map(function (c) { return (c.dir === "up" ? "上" : "下") + c.from.toFixed(2) + "→" + c.to.toFixed(2); }).join(" · ");
  }
  const last = probes.length ? probes[probes.length - 1] : null;
  return { available: true, ZD: round4(z.ZD), ZG: round4(z.ZG), height: round4(h),
    probes_up: nUp, probes_down: nDown, probes: probes.length,
    amps: probes.map(function (x) { return round4(x.amp); }),
    trend: trend, detail: detail || "同向试探不足 2 次，比不出收窄/放大",
    last_dir: last ? (last.dir === "up" ? "向上" : "向下") : null,
    last_amp: last ? round4(last.amp) : null,
    last_pen: last ? last.pen : null, last_date: last ? last.date : null,
    note: probes.length
      ? ("中枢存续 " + (e0 - s0 + 1) + " 笔里，越过边界的试探 " + probes.length + " 次（上 " + nUp + " / 下 " + nDown
        + "）；幅度按中枢高度 " + round4(h) + " 归一，逐次比较见 detail")
      : "中枢存续期间没有一笔越过 ZD/ZG，属完全内部震荡",
    rule: "原文第 44 课：中枢震荡的监视器（只有提法，未给量化口径）；本节只报读数，不作买卖依据" };
}

/* v1.60.337 数据体检（原文缺口审计 P2-2）：结论之前先交代「这份数据够不够」。
   原文的区间套、走势类型、严格中枢都建立在「级别够、段数够」上，但旧版只在失败时给一句
   「判不出」，用户看不到根数、首末日期、缺口、来源与复权，也就无法判断该不该信。
   本函数只做体检与分档，不改任何判定：
     根数 / 处理根数 / 首末日期 / 跨度自然日 / 日历缺口（相邻日期间隔 > 中位间隔×3.2 且 >9 天）
     数据源与复权（由页面回传，缺项如实写「未回传」，不猜）
     证据充分度三档：充分 / 勉强 / 不足，每条判据单独给 ok 与理由。 */
/* v1.60.338 体检阈值可配（审计 P2-1「阈值硬编码」）：页面「更多 → 数据体检阈值」写 window.__HCFG，
   这里合并默认值；取不到就用默认，行为与 v1.60.337 完全一致。 */
var HEALTH_CFG_DEF = { min_bars: 120, min_pens: 5, strong_pens: 9, lag_days: 10, gap_d: 14, gap_w: 21, gap_m: 70, gap_max: 2, gap_ratio: 0.03 };
/* v1.60.340（审计 P1-4「级别阈值一套通吃」）：同一套「≥120 根」拿去判月线永远不足——
   月线一年才 12 根，10 年也才 120 根；30 分钟接口硬顶 1023 根，拿 120 根又太松。
   这里按级别给默认档（只给「根数/笔数/充分笔/时效」四项，缺口门限与处数保持全局），
   用户仍可在「更多 → 数据体检阈值」逐项覆盖，覆盖优先于级别默认。 */
var HEALTH_LEVEL_DEF = {
  "年线":   { min_bars: 20,  min_pens: 3, strong_pens: 6,  lag_days: 400 },
  "季线":   { min_bars: 24,  min_pens: 4, strong_pens: 7,  lag_days: 130 },
  "月线":   { min_bars: 48,  min_pens: 4, strong_pens: 7,  lag_days: 50 },
  "周线":   { min_bars: 100, min_pens: 5, strong_pens: 9,  lag_days: 14 },
  "日线":   { min_bars: 120, min_pens: 5, strong_pens: 9,  lag_days: 10 },
  "60分钟": { min_bars: 300, min_pens: 5, strong_pens: 9,  lag_days: 7 },
  "30分钟": { min_bars: 300, min_pens: 5, strong_pens: 9,  lag_days: 7 },
  "15分钟": { min_bars: 300, min_pens: 5, strong_pens: 9,  lag_days: 7 },
  "5分钟":  { min_bars: 300, min_pens: 5, strong_pens: 9,  lag_days: 7 },
  "1分钟":  { min_bars: 300, min_pens: 5, strong_pens: 9,  lag_days: 7 }
};
function healthLevelDef(level){
  const k = String(level || "").trim();
  return (k && HEALTH_LEVEL_DEF[k]) ? HEALTH_LEVEL_DEF[k] : null;
}
function healthCfg(level){
  const d = {};
  Object.keys(HEALTH_CFG_DEF).forEach(function (k) { d[k] = HEALTH_CFG_DEF[k]; });
  const lv = healthLevelDef(level);
  if (lv) Object.keys(lv).forEach(function (k) { d[k] = lv[k]; });
  const o = (typeof window !== "undefined" && window.__HCFG) ? window.__HCFG : null;
  if (o) Object.keys(HEALTH_CFG_DEF).forEach(function (k) {
    const v = Number(o[k]);
    if (isFinite(v) && o[k] !== null && o[k] !== "") d[k] = v;
  });
  return d;
}
function dataHealthOf(klines, pro, pens, piv, opts) {
  const o = opts || {};
  const cfg = healthCfg(o.level);
  const lvDef = healthLevelDef(o.level);
  const kl = klines || [];
  const n = kl.length;
  const out = { available: n > 0, bars: n, processed: (pro || []).length,
    first: n ? String(kl[0].date).slice(0, 10) : null,
    last: n ? String(kl[n - 1].date).slice(0, 10) : null,
    span_days: null, gaps_n: 0, gaps: [], miss_bars: 0, gap_basis: "", gap_ok: true,
    source: (o.source && String(o.source).trim()) || "未回传（界面未记录数据源）",
    adjust: (o.adjust && String(o.adjust).trim()) || "未回传（界面未记录复权方式）",
    today_lag: null, grade: "不足", grade_reason: "", checks: [], cfg: cfg, cfg_custom: false, cfg_level: "",
    note: "", rule: "原文区间套/走势类型/严格中枢都依赖「级别够、段数够」，数据不够时结论不可当操作依据" };
  /* 「自定义」= 用户覆盖值与「该级别默认」不同；级别本身有默认档时把级别名带回卡面 */
  const baseOf = function (k) { return lvDef && lvDef[k] != null ? lvDef[k] : HEALTH_CFG_DEF[k]; };
  out.cfg_custom = Object.keys(HEALTH_CFG_DEF).some(function (k) { return cfg[k] !== baseOf(k); });
  out.cfg_level = lvDef ? String(o.level) : "";
  out.thresholds = "根数 ≥" + cfg.min_bars + " · 笔 ≥" + cfg.min_pens + " · 充分笔 ≥" + cfg.strong_pens
    + " · 时效 ≤" + cfg.lag_days + " 天 · 缺口门限 日 " + cfg.gap_d + " / 周 " + cfg.gap_w + " / 月 " + cfg.gap_m
    + " 天、处数 ≤" + cfg.gap_max;
  if (!n) { out.note = "没有 K 线，无法体检"; return out; }

  /* ---- 日期与缺口：只对日/周/月这类纯日期序列做；分钟序列按根数返回，不做日历缺口 ---- */
  const isDateOnly = /^\d{4}-\d{2}-\d{2}/.test(String(kl[0].date)) && String(kl[0].date).indexOf(" ") < 0;
  if (isDateOnly) {
    const day = function (d) {
      const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})/);
      return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000 : null;
    };
    const ds = kl.map(function (k) { return day(k.date); });
    if (ds.every(function (x) { return x != null; })) {
      out.span_days = ds[ds.length - 1] - ds[0];
      const diffs = [];
      for (let i = 1; i < ds.length; i++) diffs.push(ds[i] - ds[i - 1]);
      const sorted = diffs.slice().sort(function (a, b) { return a - b; });
      const med = sorted.length ? sorted[Math.floor(sorted.length / 2)] : null;
      if (med && med > 0) {
        /* 门限不能按「中位间隔的倍数」拍：A 股春节/国庆最长休市在日线上就是 11~12 个自然日，
           按 9 天卡会把每个春节都报成缺口（64 只里 61 只误报 2026-02-13→02-24）。
           默认日线 14 天（覆盖最长休市）/ 周线 21 / 月线 70，可在「更多 → 数据体检阈值」改。 */
        /* v1.60.341：原来只有 日/周/月 三档，季线中位间隔 ≈91 天仍套「月 70 天」，
           真实数据 600519 季线 102 根被判「缺口 101 处、缺 6488 根」，等于每根都算缺口。
           改为按中位间隔自适应：≤3 天日档、≤10 天周档、≤40 天月档，更粗的按 1.35×中位间隔。 */
        const thr = (med <= 3) ? cfg.gap_d
          : (med <= 10 ? cfg.gap_w
          : (med <= 40 ? cfg.gap_m : Math.round(med * 1.35)));
        /* 缺失根数按「区间内工作日数 − 1（区间端点本身是一根）」估：
           直接拿天数/中位间隔会把休市算成缺根（实测 25 根被算成 35 根）。 */
        const weekdayBetween = function (a, b) {
          let c = 0;
          for (let x = a + 1; x <= b; x++) {
            const wd = new Date(x * 86400000).getUTCDay();
            if (wd !== 0 && wd !== 6) c++;
          }
          return c;
        };
        for (let i = 1; i < ds.length; i++) {
          const dd = ds[i] - ds[i - 1];
          if (dd > thr) {
            /* 季/年线不能用「工作日数」估缺失：一根就是 3 个月，按 区间/中位间隔 折算 */
            const miss = (med > 40)
              ? Math.max(1, Math.round(dd / med) - 1)
              : Math.max(1, weekdayBetween(ds[i - 1], ds[i]) - 1);
            out.gaps.push({ from: String(kl[i - 1].date).slice(0, 10), to: String(kl[i].date).slice(0, 10),
              days: dd, miss: miss });
            out.miss_bars += miss;
          }
        }
        out.gaps_n = out.gaps.length;
        out.gap_basis = "相邻日期间隔 中位 " + med + " 天、门限 " + thr + " 天"
          + (med > 40 ? "（季/年线按 1.35×中位间隔，缺失根数按区间折算）" : "（覆盖春节/国庆最长休市）；缺失根数按区间内工作日数估");
        out.gap_ok = out.gaps_n <= cfg.gap_max && out.miss_bars <= Math.max(3, Math.round(n * cfg.gap_ratio));
      } else {
        out.gap_basis = "日期间隔无法估计（只有 1 根或日期重复），缺口不判";
      }
    } else {
      out.gap_basis = "日期解析失败，缺口不判";
    }
  } else {
    out.gap_basis = "分钟/带时间序列按根数返回，不做日历缺口统计（接口本身按根数截断）";
  }

  if (o.today) {
    const t0 = String(o.today).slice(0, 10);
    const m1 = t0.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m1) {
      const t = Date.UTC(+m1[1], +m1[2] - 1, +m1[3]) / 86400000;
      const m2 = String(out.last).match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (m2) out.today_lag = t - Date.UTC(+m2[1], +m2[2] - 1, +m2[3]) / 86400000;
    }
  }

  /* ---- 分档判据：一条一条给 ok/理由，不许只给一个档位 ---- */
  const np = (pens || []).length, nv = (piv || []).length;
  const push = function (name, ok, detail, soft) { out.checks.push({ name: name, ok: !!ok, detail: detail, soft: !!soft }); };
  push("K 线根数 ≥ " + cfg.min_bars, n >= cfg.min_bars, n + " 根" + (n < cfg.min_bars ? "（不足，成段成枢后样本太少）" : ""));
  push("笔 ≥ " + cfg.min_pens, np >= cfg.min_pens, np + " 笔" + (np < cfg.min_pens ? "（不足 " + cfg.min_pens + " 笔，连一段都不完整）" : ""));
  push("中枢 ≥ 1", nv >= 1, nv + " 座" + (nv < 1 ? "（无中枢：按原文原理二，走势类型未成立）" : ""));
  /* 本项只影响「能不能谈趋势」，不影响数据本身够不够用 → 记为 soft，卡面只作提示，不进「未过线」 */
  push("中枢 ≥ 2（可判趋势）", nv >= 2, nv + " 座" + (nv < 2 ? "（只有 1 座，只能算盘整，谈不了趋势）" : ""), true);
  push("日历缺口可接受", !!out.gap_ok,
    out.gaps_n ? (out.gaps_n + " 处、折算缺约 " + out.miss_bars + " 根") : "0 处");
  if (out.today_lag != null) {
    push("数据时效 ≤ " + cfg.lag_days + " 天", out.today_lag <= cfg.lag_days,
      "末根 " + out.last + "（距今 " + out.today_lag + " 天）");
  }

  const fatal = n < cfg.min_bars || np < cfg.min_pens || nv < 1;
  /* 分档只看「这份数据能不能支撑读结构」，不把「有没有趋势」算进档位：
     段中枢口径下 460 根日线多数只有 1 座中枢（64 只里 56 只），若要求 ≥2 才能算充分，
     等于把 87% 的正常数据都打成勉强，档位就失去意义。只有 1 座中枢时正文照旧写明「只能判盘整」。 */
  const strong = np >= cfg.strong_pens && nv >= 1 && out.gap_ok && (out.today_lag == null || out.today_lag <= cfg.lag_days);
  out.grade = fatal ? "不足" : (strong ? "充分" : "勉强");
  const bad = out.checks.filter(function (c) { return !c.ok && !c.soft; }).map(function (c) { return c.name; });
  out.grade_reason = out.grade === "充分"
    ? ("根数、笔数、中枢数与缺口都过线；"
      + (nv < 2 ? "但只有 1 座本级别中枢，只能判盘整、谈不了趋势；" : "")
      + (out.today_lag != null ? ("数据距今 " + out.today_lag + " 天。") : ""))
    : ("关键项未过线（" + (bad.join("、") || "笔数偏少") + "），走势类型与区间套的可判性受影响，结论要打折看。");
  out.note = "数据体检：" + n + " 根（处理 " + out.processed + "）· " + out.first + "~" + out.last
    + " · 缺口 " + out.gaps_n + " 处（折算缺约 " + out.miss_bars + " 根）· 来源 " + out.source
    + " · 复权 " + out.adjust + " · 证据 " + out.grade;
  /* v1.60.342：季线/年线一根＝3/12 个月，严格笔还要求「合并后 ≥3 根 + 原始间隔」，
     粗级别天然稀疏（真实数据 600519 季线 102 根只有 5 笔、年线 26 根 0~1 笔）。
     用户看到「笔 0」会以为是 bug，这里把成因和建议一次说清。 */
  const _lvName = String(o.level || "");
  if ((_lvName === "季线" || _lvName === "年线") && np < cfg.min_pens) {
    out.coarse_note = "季/年线一根＝3/12 个月，严格笔又要求「合并后 ≥3 根且原始间隔足够」，"
      + "粗级别天然稀疏：笔数少不是数据坏，是级别本来就没那么多转折。这一档只定大方向，挑买卖点请切月线/周线。";
  }
  return out;
}

/* v1.60.336 第 43 课「走势结构的表里关系」：原文只给提法——走势结构（笔/段/中枢）为「里」，
   指标结构（MACD 黄白线与柱）为「表」；表里同向才可作为信号，表里背离只作警告。原文没有给任何
   量化口径，本函数把它落成可复算的读数：
     里 = 末中枢相对前一中枢（抬升/降低/相交）× 末笔方向；盘整（单中枢/相交）时「里」按末笔
          （=次级别）方向取，并写明依据，不硬套趋势方向；
     表 = MACD 当下状态（DIF 与 DEA 的金叉/死叉 + 柱体符号），另给柱体连续放大/收缩与零轴位置；
     结论 = 同向（多/空）/ 背离（顶/底）/ 未定；背离一律 usable=false——按原文只作警告，不据此下单。 */
const SURFACE_STATE_ZH = { same_long: "表里同向（多）", same_short: "表里同向（空）",
  diverge_top: "表里背离（顶：里多·表空）", diverge_bottom: "表里背离（底：里空·表多）",
  undetermined: "表里未定" };

function _surfacePivotAt(piv, i) {
  let k = -1;
  for (let x = 0; x < piv.length; x++) {
    const p = piv[x];
    if (p && p.pen_start != null && p.pen_start <= i) k = x;
  }
  return k;
}

function surfaceInnerAt(pens, piv, macd, i) {
  const empty = { available: false, inner: "未定", inner_dir: "flat", inner_chain: "none",
    pen_idx: null, pen_dir: null, inner_date: null,
    surface: "中", surface_dir: "flat", dif: null, dea: null, hist3: [], hist_strength: null, zero: null,
    state: "undetermined", verdict: SURFACE_STATE_ZH.undetermined, usable: false, warning: false,
    inner_basis: "笔/中枢数据不足", surface_basis: "MACD 数据不足",
    note: "表里关系要笔 + 中枢 + MACD 三类数据同时可用，当前缺项，不给结论",
    rule: "原文第 43 课：走势结构为里、指标结构为表；表里同向才可作为信号，背离只作警告（只有提法，未给量化口径）" };
  if (!pens || !pens.length || i == null || i < 0 || i >= pens.length) return empty;
  const pen = pens[i];
  if (!pen || !pen.dir) return empty;
  const arr = (piv || []).filter(function (z) {
    return z && z.ZD != null && z.ZG != null && z.pen_start != null;
  });

  /* ---- 里：走势结构方向 ---- */
  let chain = "none", z = null, q = null, inner = "未定", innerDir = "flat", innerBasis = "";
  const k = arr.length ? _surfacePivotAt(arr, i) : -1;
  if (k >= 0) {
    z = arr[k];
    q = (k > 0) ? arr[k - 1] : null;
    if (q) chain = (z.ZD > q.ZG) ? "up" : (z.ZG < q.ZD) ? "down" : "overlap";
    else chain = "single";
  }
  const penZh = pen.dir === "up" ? "向上" : "向下";
  if (chain === "up") {
    if (pen.dir === "up") { inner = "多"; innerDir = "long"; }
    else { inner = "多·回抽"; innerDir = "long"; }
    innerBasis = "中枢链依次抬升（中枢 #" + (k - 1) + "→#" + k + "）+ 末笔" + penZh + "（笔 #" + i + "）";
  } else if (chain === "down") {
    if (pen.dir === "down") { inner = "空"; innerDir = "short"; }
    else { inner = "空·反抽"; innerDir = "short"; }
    innerBasis = "中枢链依次降低（中枢 #" + (k - 1) + "→#" + k + "）+ 末笔" + penZh + "（笔 #" + i + "）";
  } else if (chain === "overlap" || chain === "single") {
    /* 盘整时「里」不能只看末笔方向：末笔向上、但笔终点还压在 ZD 下方，说明是向下离开后的回抽，
       结构方向仍是空。位置优先，方向其次，两套依据写明。 */
    const epx = (pen.end_price == null) ? null : pen.end_price;
    const tag = (chain === "single" ? "单中枢" : "相邻中枢相交");
    const away = (z.pen_end == null) ? null : (i - z.pen_end);
    const far = (away != null && away > 3);
    if (epx != null && epx < z.ZD) {
      inner = (pen.dir === "up") ? "空·反抽" : "空";
      innerDir = "short";
      innerBasis = "末中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + "（" + tag + "）"
        + (far ? ("，已向下离开 " + away + " 笔") : "")
        + "，末笔终点 " + f4(epx) + " 在 ZD 下方，按结构取空";
    } else if (epx != null && epx > z.ZG) {
      inner = (pen.dir === "down") ? (far ? "多·回调" : "多·回抽") : "多";
      innerDir = "long";
      innerBasis = "末中枢 " + f4(z.ZD) + "~" + f4(z.ZG) + "（" + tag + "）"
        + (far ? ("，已向上离开 " + away + " 笔") : "")
        + "，末笔终点 " + f4(epx) + " 在 ZG 上方，按结构取多";
    } else {
      inner = (pen.dir === "up") ? "多" : "空";
      innerDir = (pen.dir === "up") ? "long" : "short";
      innerBasis = "盘整（" + tag + "）内按末笔（次级别）方向：笔 #" + i + penZh;
    }
  } else {
    inner = "未定"; innerDir = "flat";
    innerBasis = "还没有中枢（笔 #" + i + "），走势结构为里这一环不成立";
  }

  /* ---- 表：MACD 指标结构 ---- */
  const D = (macd && macd.dif) || null, A = (macd && macd.dea) || null, H = (macd && macd.hist) || null;
  /* 对齐：MACD 是按原始 K 线算的，笔的 end_idx 是「合并后」序号，两者不同源。
     必须用 raw_end_idx，否则包含处理吃掉多少根就错多少根（实测 460 根里差 5~20 根）。 */
  const e = (pen.raw_end_idx != null) ? pen.raw_end_idx : ((pen.end_idx == null) ? null : pen.end_idx);
  let surface = "中", surfDir = "flat", sbasis = "", dif = null, dea = null, hist3 = [], strength = null, zero = null;
  if (!D || !A || !H || e == null || e < 2 || e >= D.length) {
    sbasis = "笔终点（bar #" + e + "）处取不到 MACD，表这一环不成立";
  } else {
    dif = round4(D[e]); dea = round4(A[e]);
    const h0 = Number(H[e]) || 0, h1 = Number(H[e - 1]) || 0, h2 = Number(H[e - 2]) || 0;
    hist3 = [round4(h2), round4(h1), round4(h0)];
    if (dif > dea && h0 > 0) { surface = "多"; surfDir = "long"; }
    else if (dif < dea && h0 < 0) { surface = "空"; surfDir = "short"; }
    if (surfDir === "long") strength = (h0 > h1 && h1 > h2) ? "红柱连续放大" : (h0 < h1 ? "红柱收缩" : "红柱持平");
    else if (surfDir === "short") strength = (h0 < h1 && h1 < h2) ? "绿柱连续放大" : (h0 > h1 ? "绿柱收缩" : "绿柱持平");
    else strength = "柱体正负翻转（金叉/死叉当口）";
    zero = (dif > 0 && dea > 0) ? "零轴上方" : (dif < 0 && dea < 0) ? "零轴下方" : "跨零轴";
    sbasis = "DIF " + f4(dif) + (dif > dea ? " > " : " < ") + "DEA " + f4(dea)
      + "、柱 " + f4(h0) + "（" + strength + "），" + zero;
  }

  let state, verdict, usable = false, warning = false;
  if (innerDir === "flat" || surfDir === "flat") { state = "undetermined"; }
  else if (innerDir === surfDir) { state = (innerDir === "long") ? "same_long" : "same_short"; usable = true; }
  else { state = (innerDir === "long") ? "diverge_top" : "diverge_bottom"; warning = true; }
  verdict = SURFACE_STATE_ZH[state];
  let note;
  if (state === "same_long") note = "里多、表多：表里同向，按原文「同向才可作为信号」——仍须买卖点本身成立，本条不单独成立买卖";
  else if (state === "same_short") note = "里空、表空：表里同向（空），按原文只说明不宜做多，不等于出现卖点";
  else if (state === "diverge_top") note = "里多、表空：表里背离（顶）——结构还没破坏、指标先转弱，按原文只作警告，不据此做多、也不据此反手做空";
  else if (state === "diverge_bottom") note = "里空、表多：表里背离（底）——指标先修复、结构未确认，按原文只作警告，不据此抢反弹";
  else note = "里或表有一环未成（" + (innerDir === "flat" ? "里=" + inner : "表=" + surface) + "），按原文不给表里结论";
  return { available: true, inner: inner, inner_dir: innerDir, inner_chain: chain,
    pen_idx: i, pen_dir: pen.dir, inner_date: pen.end_date || null,
    surface: surface, surface_dir: surfDir, dif: dif, dea: dea, hist3: hist3,
    hist_strength: strength, zero: zero,
    state: state, verdict: verdict, usable: usable, warning: warning,
    inner_basis: innerBasis, surface_basis: sbasis,
    note: note,
    rule: "原文第 43 课：走势结构（笔/段/中枢）为里、指标结构（MACD 黄白线与柱）为表；表里同向才可作为信号，背离只作警告" };
}

function surfaceInnerOf(pens, piv, macd) {
  return surfaceInnerAt(pens, piv, macd, (pens && pens.length) ? pens.length - 1 : -1);
}

/* v1.60.334 第 20 课「走势级别延续定理二」：更大级别中枢产生，当且仅当相邻同级别中枢的
   波动区间产生重叠。波动区间取 [DD,GG]（中枢震荡的最高/最低），不是 [ZD,ZG]（中枢区间）。
   重叠即「扩张」——本级别不再有趋势，只是高级别中枢的组成部分；不重叠且依次抬升/降低才是趋势。
   实测（64 只日线、198 对相邻中枢）：按 DD/GG 严格口径 0 对不重叠，184 对是扩张、
   14 对区间相交。说明日线笔中枢这个尺度上严格口径几乎不给趋势（DD/GG 含延伸段极值，
   极易相触）。故本函数只做「严格口径披露」，与既有 ZD/ZG 口径并列给出，不改任何既有判定。 */
/* v1.60.526（原文走势力统一）：中枢合并的唯一实现。
   原文两句：走势级别延续定理二「相邻同级别中枢波动区间重叠 ⇒ 更大级别中枢产生」；
   中心定理二「后 ZG<前 ZD 但后 GG≥前 DD ⇒ 形成高级别中枢」。
   合起来只有一条：两座相邻中枢的【波动极值区间 [DD,GG] 相交】就合并成一座高级别中枢。
   合并后：区间取交集（ZD=max(DD)、ZG=min(GG)），极值取并集（DD=min、GG=max），段数与级别随 count 递推。
   旧版只按 [ZD,ZG] 核心区间合并，丢掉「扩张」这一类，且在判趋势时拿高级别中枢与后一级别中枢作比较（级别混用），
   实测 601 份里有 7 份结论与原文口径不一致；收敛到本函数后主口径与 strict 口径同源。 */
function mergePivotsByExtremes(seq) {
  var out = [];
  var ddOf = function (x) { return (x.DD === null || x.DD === undefined) ? x.ZD : x.DD; };
  var ggOf = function (x) { return (x.GG === null || x.GG === undefined) ? x.ZG : x.GG; };
  for (var i = 0; i < (seq || []).length; i++) {
    var p = seq[i], q = out.length ? out[out.length - 1] : null;
    if (q) {
      var pdd = ddOf(p), pgg = ggOf(p), qdd = ddOf(q), qgg = ggOf(q);
      if (pdd <= qgg && pgg >= qdd) {
        var cnt = (q.count || 0) + (p.count || 0);
        out[out.length - 1] = {
          pen_start: q.pen_start, pen_end: p.pen_end,
          ZD: round4(Math.max(qdd, pdd)), ZG: round4(Math.min(qgg, pgg)),
          DD: round4(Math.min(qdd, pdd)), GG: round4(Math.max(qgg, pgg)),
          count: cnt, upgraded: true, level_offset: levelOffsetOf(cnt, 9)
        };
        continue;
      }
    }
    out.push(Object.assign({}, p));
  }
  return out;
}

function strictPivotStepOf(a, b) {
  const dd = function (x) { return (x.DD === undefined || x.DD === null) ? x.ZD : x.DD; };
  const gg = function (x) { return (x.GG === undefined || x.GG === null) ? x.ZG : x.GG; };
  if (b.ZD > a.ZG && dd(b) > gg(a)) return "up";
  if (b.ZG < a.ZD && gg(b) < dd(a)) return "down";
  if (b.ZD > a.ZG) return "expand_up";
  if (b.ZG < a.ZD) return "expand_down";
  return "overlap";
}
const STRICT_STEP_ZH = { up: "依次抬升", down: "依次降低", expand_up: "向上扩张",
  expand_down: "向下扩张", overlap: "区间相交" };
function strictTrendOf(piv) {
  /* v1.60.526：与主口径共用 mergePivotsByExtremes，再按 DD/GG 两态切段。
     旧版自己按 ZD/ZG + expand_up/down 另写一套（把扩张并进方向段），与主口径在
     「上涨-扩张-上涨」这类序列上结论不同（实测 601 份里 5 份不一致，T1a 0.83%）。
     合并后相邻中枢按定义不再相交，趋势只剩「极值不重叠且同向」一种成立方式。 */
  var arr = (piv || []).filter(function (z) { return z && z.ZD != null && z.ZG != null; });
  var stats = { input: arr.length, pairs: 0, up: 0, down: 0, overlap: 0, merged: 0 };
  var merged = mergePivotsByExtremes(arr);
  stats.merged = arr.length - merged.length;
  if (merged.length < 2) {
    return { seq: [], last_kind: merged.length ? "盘整（单中枢）" : "无中枢", stats: stats,
      merged_pivots: merged.length,
      cut: "合并后不足两座同级别中枢，第 20 课只谈「相邻两个同级别中枢」，不给严格走势类型",
      note: "严格口径不适用（合并后中枢不足 2 座）",
      rule: "原文第 20 课 走势级别延续定理二 + 中心定理二：极值区间相交即合成高级别中枢" };
  }
  var runs = [], cur = { dir: null, items: [merged[0]] };
  for (var i = 1; i < merged.length; i++) {
    var a2 = merged[i - 1], b2 = merged[i];
    var st = (b2.DD > a2.GG) ? "up" : ((b2.GG < a2.DD) ? "down" : "overlap");
    stats.pairs++;
    stats[st]++;
    if (cur.dir === null) { cur.dir = st; cur.items.push(b2); }
    else if (st === cur.dir) cur.items.push(b2);
    else { runs.push(cur); cur = { dir: st, items: [b2] }; }
  }
  runs.push(cur);
  var seq = runs.map(function (r) {
    var first = r.items[0], last = r.items[r.items.length - 1];
    var kind = (r.dir === "overlap")
      ? "盘整（区间相交）"
      : (r.items.length >= 2 ? (r.dir === "up" ? "上涨" : "下跌") : "盘整（单中枢）");
    return { kind: kind, dir: r.dir, pivots: r.items.length,
      start_pen: first.pen_start, end_pen: last.pen_end,
      ZD: first.ZD, ZG: last.ZG, DD: first.DD, GG: last.GG };
  });
  var last = seq[seq.length - 1];
  return { seq: seq, last_kind: last.kind, stats: stats, merged_pivots: merged.length,
    cut: "先按极值区间 [DD,GG] 相交合并成高级别中枢，再按 DD/GG 不重叠判上涨/下跌，其余为盘整",
    note: "严格口径当前段：" + last.kind + "（" + last.pivots + " 座同级别中枢，"
      + stats.pairs + " 对相邻中枢，其中 " + stats.merged + " 座被合并升级）",
    rule: "原文第 20 课 走势级别延续定理二；中心定理二（DD/GG 判据）" };
}

/* S75 反转式陷阱：走势类型末三段 = 趋势 + 盘整 + 反向趋势；
   只有「盘整段背驰未完成」且「盘整段中枢未升级」同时成立才认陷阱，否则按正常转折。 */
function reversalTrapOf(hist, macd, piv) {
  const seq = (hist || []).map(function (x) { return String((x && x.kind) || ""); });
  const n = seq.length;
  if (n < 3) {
    return { hit: false, seq: seq, verdict: "判不出",
      note: "走势类型只有 " + n + " 段（需 ≥3 段才谈得上反转式），不猜",
      rule: "chanluns.com 市场陷阱走势分析：上涨+盘整+下跌 的反转式" };
  }
  const k1 = seq[n - 3], k2 = seq[n - 2], k3 = seq[n - 1];
  const isTrendPair = (/上涨/.test(k1) && /下跌/.test(k3)) || (/下跌/.test(k1) && /上涨/.test(k3));
  const midOk = /盘整/.test(k2);
  if (!(isTrendPair && midOk)) {
    return { hit: false, seq: seq.slice(-3), verdict: "非反转式",
      note: "末三段不是「趋势+盘整+反向趋势」，不做陷阱判断",
      rule: "同上" };
  }
  const mid = hist[n - 2];
  const hi = (macd && macd.hist) ? macd.hist : [];
  const s0 = Math.max(0, mid.start_pen | 0), e0 = Math.min(hi.length - 1, mid.end_pen | 0);
  let peak = 0;
  for (let i = s0; i <= e0; i++) {
    const v = Math.abs(hi[i] || 0);
    if (v > peak) peak = v;
  }
  const last = Math.abs(hi[e0] || 0), p1 = Math.abs(hi[e0 - 1] || 0), p2 = Math.abs(hi[e0 - 2] || 0);
  /* S63 口径：末根柱高 ≤ 段内峰值一半且最后 3 根连续收缩 = 面积已走完（背驰确认完成） */
  const closed = peak > 0 && last <= peak * 0.5 && last < p1 && p1 < p2;
  const upgraded = (piv || []).some(function (z) {
    return z && z.upgraded && z.pen_start >= s0 && z.pen_start <= e0;
  });
  const hit = (!closed) && (!upgraded);
  return {
    hit: hit, seq: seq.slice(-3), verdict: hit ? "反转式陷阱（认证）" : "正常转折",
    evidence: { peak: round4(peak), last: round4(last), closed: !!closed, upgraded: !!upgraded,
      mid_span: [s0, e0], mid_dir: mid.dir },
    note: hit
      ? "盘整段背驰未走完（末柱 " + round4(last) + " > 峰值 " + round4(peak) + " 的一半或未连续收缩）且中枢未升级：按陷阱处理，盘整后的反向段不追"
      : ("盘整段" + (closed ? "背驰已走完" : "面积未走完") + "、" + (upgraded ? "中枢已升级" : "中枢未升级")
        + "：两条不同时成立，按正常转折处理"),
    rule: "chanluns.com 市场陷阱走势分析；面积走完口径见 S63（chanluns 第23课）"
  };
}

/* 台账诚实化：CANON_SUPPLEMENT 里 f 为空 = 「有定义、未落字段」，页面必须显式报数，不许含糊。 */
function ledgerGaps() {
  const all = (typeof CANON_SUPPLEMENT !== "undefined" && CANON_SUPPLEMENT) ? CANON_SUPPLEMENT : [];
  const un = all.filter(function (x) { return !x.f; });
  return {
    total: all.length, mapped: all.length - un.length, unmapped_n: un.length,
    unmapped: un.map(function (x) { return { id: x.id, cat: x.cat, t: x.t, s: x.s, why: x.o }; }),
    note: "教义台账 " + all.length + " 条：可计算并已落字段 " + (all.length - un.length) + " 条；剩 " + un.length
      + " 条属「无数据 / 纪律原则 / 心态清单」，明确不入计算"
  };
}

function v327Additions(o) {
  const pivPen = o.pivPen || o.pivots || [];
  const seqMerged = o.hist || [];
  const seqPen = trendSeqOf(pivPen);
  /* 合并链不足 3 段时改用未合并链；两套都写清，避免「换口径就换结论」又不说 */
  const usePen = seqMerged.length < 3 && seqPen.length >= 3;
  const seq = usePen ? seqPen : seqMerged;
  const rt = reversalTrapOf(seq, o.macd || null, pivPen);
  rt.basis = usePen ? "未合并笔中枢链（合并链仅 " + seqMerged.length + " 段）"
    : ("合并后中枢链（" + seqMerged.length + " 段）");
  rt.seq_merged_n = seqMerged.length;
  rt.seq_pen_n = seqPen.length;
  return {
    pivot_state_ops: pivotStateOps(pivPen),
    time_window: timeWindowSymmetry(o.pens || []),
    reversal_trap: rt,
    ledger: ledgerGaps(),
    rule_source: "v1.60.327 教材/答疑缺口补全（S30 中枢状态操作 / S47 时间之窗 / S75 反转式陷阱）"
  };
}

/* ================= v1.60.328 走势类型级时间之窗 =================
   v327 在「笔级」量了时间对称，75 份实测只有 22.7% 落在 0.8~1.25，看上去原文不成立。
   但原文说的是「走势」的低点到高点，不是笔——笔是构成走势的零件，级别差一层。
   这里把同一套比法搬到走势类型段上：同向相邻两段（隔一段反向）的时长比，0.8~1.25 记对称。
   段不足时写「判不出」，不拿笔级结论冒充走势级结论。 */
function timeWindowTrend(segs) {
  const arr = (segs || []).filter(function (x) { return x && x.kind; });
  const rows = [];
  for (let i = 2; i < arr.length; i++) {
    const a = arr[i - 2], b = arr[i];
    if (!a || !b || a.kind !== b.kind) continue;
    if (!/上涨|下跌/.test(String(b.kind))) continue;   /* 盘整段不计：原文讲的是趋势段 */
    const ab = (a.end_pen | 0) - (a.start_pen | 0) + 1;
    const bb = (b.end_pen | 0) - (b.start_pen | 0) + 1;
    if (!(ab > 0) || !(bb > 0)) continue;
    const r = bb / ab;
    rows.push({ kind: b.kind, a_len: ab, b_len: bb, ratio: round4(r), sym: (r >= 0.8 && r <= 1.25) });
  }
  const n = rows.length;
  const sym = rows.filter(function (x) { return x.sym; }).length;
  const mean = n ? rows.reduce(function (s2, x) { return s2 + x.ratio; }, 0) / n : null;
  return {
    n: n, sym_n: sym, sym_share: n ? round4(sym / n) : null,
    mean_ratio: mean == null ? null : round4(mean),
    seg_n: arr.length, rows: rows.slice(-4), valid: n >= 4,
    note: n
      ? ("走势类型级：同向相邻两段时长比对称 " + sym + "/" + n + "（" + round4(sym / n) + "），均值比 "
        + round4(mean) + "；盘整段不计，段对数 <4 不给结论")
      : ("走势类型段 " + arr.length + " 段，凑不出同向相邻对，判不出走势级对称"),
    rule: "阿娇版 第14课 p.68 回复：低点到高点的周期常对称（讲走势，不是笔）；只作辅助"
  };
}

function v328Additions(o) {
  const seq = o.seq || [];
  const tw2 = timeWindowTrend(seq);
  tw2.basis = o.basis || "未合并笔中枢链切出的走势类型段";
  /* 两级并列，让用户看见「笔级不对称、走势级怎样」而不是被单一结论带走 */
  const tw1 = (o.timeWindow || {});
  tw2.pen_share = tw1.sym_share == null ? null : tw1.sym_share;
  tw2.pen_n = tw1.n || 0;
  tw2.compare = (tw1.sym_share != null && tw2.sym_share != null)
    ? ("笔级对称 " + round4(tw1.sym_share * 100) + "% / 走势级对称 " + round4(tw2.sym_share * 100) + "%"
      + (tw2.sym_share > tw1.sym_share + 0.15 ? "：级别越高越对称，说明原文讲的是走势级"
        : "：两级都不对称，原文这条只能当经验、不能当判据"))
    : "两级样本不足，不做对比";
  return { time_window_trend: tw2,
    rule_source: "v1.60.328 S47 走势类型级复核（原文讲走势，笔级只是近似）" };
}

/* v1.60.343 结构自检（运行时可复算）：
   把 v1.60.343 那轮「96 组真实数据全量一致性审计」固化进引擎——每份分析结果都能当场自查
   「笔方向/笔不重叠/中枢 ZD≤ZG/买卖点日期在区间/MACD 与 K 线同长/仓位上限/线段极值」，
   页面在体检条下方给一行「结构自检 N/N 通过」；有异常就红字列出前两条。
   它不是原文判据，是引擎自证：结论错了可以争，结构自相矛盾一定是 bug。 */
function structureSelfCheck(klines, d) {
  const fails = [];
  const add = (name, detail) => fails.push({ name: name, detail: String(detail == null ? "" : detail).slice(0, 80) });
  const kl = klines || [];
  const n = kl.length;
  const fin = v => typeof v === "number" && isFinite(v);
  const pens = (d && d.pens) || [], piv = (d && d.pivots) || [], segs = (d && d.segments) || [];
  let total = 0;

  total++; // 1 笔方向与两端价格一致
  for (let i = 0; i < pens.length; i++) {
    const p0 = pens[i];
    const bad = (p0.dir === "up" && !(p0.end_price > p0.start_price))
      || (p0.dir === "down" && !(p0.end_price < p0.start_price))
      || !fin(p0.start_price) || !fin(p0.end_price);
    if (bad) { add("笔方向/价格", "第 " + (i + 1) + " 笔 " + p0.dir + " " + p0.start_price + "→" + p0.end_price); break; }
  }
  total++; // 2 笔区间不重叠
  for (let i = 1; i < pens.length; i++) {
    if (pens[i].start_idx < pens[i - 1].end_idx) { add("笔区间重叠", "第 " + i + "/" + (i + 1) + " 笔"); break; }
  }
  total++; // 3 中枢 ZD ≤ ZG，且落在笔范围内
  for (let i = 0; i < piv.length; i++) {
    const z = piv[i];
    if (!fin(z.ZD) || !fin(z.ZG) || z.ZD > z.ZG) { add("中枢 ZD/ZG", "第 " + (i + 1) + " 座 " + z.ZD + "/" + z.ZG); break; }
    if (fin(z.pen_start) && fin(z.pen_end) && (z.pen_start < 0 || z.pen_end < z.pen_start)) { add("中枢笔范围", "第 " + (i + 1) + " 座"); break; }
  }
  total++; // 4 线段极值与时间单调
  for (let i = 0; i < segs.length; i++) {
    const g = segs[i];
    if (!fin(g.high) || !fin(g.low) || g.high < g.low) { add("线段极值", "第 " + (i + 1) + " 段"); break; }
    if (i && String(g.start_date) < String(segs[i - 1].start_date)) { add("线段时间序", "第 " + i + "/" + (i + 1) + " 段"); break; }
  }
  total++; // 5 买卖点日期在数据区间内
  const d0 = n ? String(kl[0].date).slice(0, 10) : "", d1 = n ? String(kl[n - 1].date).slice(0, 10) : "";
  const cs = (d && d.buy_sell_candidates) || [];
  for (let i = 0; i < cs.length; i++) {
    const cd = String(cs[i].date || "").slice(0, 10);
    if (cd && (cd < d0 || cd > d1)) { add("买卖点越界", cs[i].type + " " + cd); break; }
  }
  total++; // 6 MACD 与 K 线同长
  const m = d && d.macd;
  if (m && Array.isArray(m.dif) && m.dif.length && m.dif.length !== n) add("MACD 长度", m.dif.length + " vs " + n);
  total++; // 7 仓位上限合计不超 100
  const pp = d && d.position_plan;
  if (pp && fin(pp.total_max) && pp.total_max > 100) add("仓位上限", pp.total_max);

  const passed = total - fails.length;
  return { ok: fails.length === 0, total: total, passed: passed, fails: fails,
    note: fails.length
      ? ("结构自检 " + passed + "/" + total + "：引擎输出自相矛盾（" + fails.map(f => f.name).join("、") + "），结论不可用，请把这行反馈给开发者")
      : ("结构自检 " + passed + "/" + total + " 通过（笔/中枢/线段/买卖点/仓位互相不打架）") };
}

/* ============ v1.60.458 背驰性质的前瞻检验（不改任何判据，只回答「趋势背驰要不要提一档仓位」）
   问题：一直挂着「趋势背驰 vs 盘整背驰 谁更值得加仓」的待办，却始终没有回测证据，只能反复写
   「无证据不动」。这里补上证据：对每个原文背驰对，按**反转方向**做一次真实成交口径的模拟——
   c 笔结束的下一根 bar 开盘入场（不是用背驰极值价，否则等于在最高点做空、最低点买入，胜率必然虚高），
   止损 5% / 目标 2R / 最多持 maxHold 根 / T+1 同日不卖 / 跳空穿止损按开盘价成交 /
   双边手续费 + 双边滑点；同文件内 minGap 根 bar 去重（近似持仓锁定，避免重叠样本虚增胜率）。
   输出按性质（趋势/盘整）、按严判（strict/loose）、按力度（clear/mild/slight）分桶，
   每桶给笔数、净收益均值、胜率、止盈率、止损率。结果只披露，不参与仓位与信号判定。 */
const DIV_FWD_DEF = { fee: 0.0003, slip: 0.001, stopPct: 0.05, rr: 2.0, maxHold: 20, minGap: 5 };
function divergenceForwardTest(klines, level, opts) {
  const cfg = Object.assign({}, DIV_FWD_DEF, opts || {});
  const out = { ok: false, cfg: cfg, buckets: {}, used: 0, window_pairs: 0, note: null };
  if (!klines || klines.length < 30) { out.note = "K 线不足 30 根，不做前瞻检验"; return out; }
  let anF = (opts && opts.analysis) ? opts.analysis : null;
  try { if (!anF) anF = analyze(klines, { code: (opts && opts.code) || "sh000001", level: level || "日线", pivotMode: (opts && opts.pivotMode) || "seg" }); }
  catch (e) { out.note = "分析失败：" + (e && e.message ? e.message : String(e)); return out; }
  const dv = (anF && anF.divergence_original) || {};
  const ps = dv.pairs || [];
  const pens = (anF && anF.pens) || [];
  const n = klines.length;
  const keys = ["trend", "plan", "strict", "loose", "strong", "mild", "slight"];
  const bk = {}; keys.forEach(function (k) { bk[k] = []; });
  const dateOf = function (k) { return String((k && k.date) || "").slice(0, 10); };
  out.window_pairs = ps.length;
  let lastIdx = -1e9;
  ps.slice().sort(function (x, y) { return (x.c_pen || 0) - (y.c_pen || 0); }).forEach(function (x) {
    const pe = pens[x.c_pen];
    if (!pe) return;
    const ei = (pe.raw_end_idx === undefined ? -1 : pe.raw_end_idx) + 1;
    if (!(ei >= 0 && ei < n - 1)) return;
    if (ei - lastIdx < cfg.minGap) return;
    const rev = (x.dir === "up") ? -1 : 1;   /* 顶背驰做反转（跌），底背驰做反转（涨） */
    const bar = klines[ei];
    const raw = Number(bar.open);
    if (!isFinite(raw) || raw <= 0) return;
    const ent = raw * (1 + rev * cfg.slip);
    const stopP = ent * (1 - rev * cfg.stopPct);
    const tgtP = ent * (1 + rev * cfg.stopPct * cfg.rr);
    const d0 = dateOf(bar);
    let exitP = null, by = null;
    const maxJ = Math.min(n - 1, ei + Math.max(2, cfg.maxHold));
    for (let j = ei + 1; j <= maxJ; j++) {
      const k2 = klines[j]; if (!k2) break;
      if (dateOf(k2) === d0) continue;   /* T+1：入场当日不卖 */
      const op = Number(k2.open), hi = Number(k2.high), lo = Number(k2.low), cl = Number(k2.close);
      if (rev === 1) {
        if (isFinite(op) && op <= stopP) { exitP = op; by = "gap_stop"; break; }
        if (isFinite(lo) && lo <= stopP) { exitP = stopP; by = "stop"; break; }
        if (isFinite(hi) && hi >= tgtP) { exitP = tgtP; by = "target"; break; }
      } else {
        if (isFinite(op) && op >= stopP) { exitP = op; by = "gap_stop"; break; }
        if (isFinite(hi) && hi >= stopP) { exitP = stopP; by = "stop"; break; }
        if (isFinite(lo) && lo <= tgtP) { exitP = tgtP; by = "target"; break; }
      }
      if (j === maxJ) { exitP = isFinite(cl) ? cl : null; by = "time"; break; }
    }
    if (exitP === null) return;
    lastIdx = ei; out.used += 1;
    const px = exitP * (1 - rev * cfg.slip);
    const net = rev * (px - ent) / ent - 2 * cfg.fee;
    const rec = { net: net, by: by };
    if (cfg.withTrades) { (out.trades = out.trades || []).push({ d: d0, net: round4(net), by: by, scope: x.scope, strict: x.scope_strict }); }
    bk[x.scope === "趋势背驰" ? "trend" : "plan"].push(rec);
    if (x.scope_strict === "趋势背驰") bk.strict.push(rec);
    if (x.scope === "趋势背驰" && x.scope_strict !== "趋势背驰") bk.loose.push(rec);
    if (x.strength === "clear") bk.strong.push(rec);
    else if (x.strength === "mild") bk.mild.push(rec);
    else if (x.strength === "slight") bk.slight.push(rec);
  });
  keys.forEach(function (k) {
    const v = bk[k];
    if (!v.length) { out.buckets[k] = { n: 0 }; return; }
    const sum = v.reduce(function (s, x) { return s + x.net; }, 0);
    const win = v.filter(function (x) { return x.net > 0; }).length;
    const sorted = v.map(function (x) { return x.net; }).sort(function (a2, b2) { return a2 - b2; });
    const tgt = v.filter(function (x) { return x.by === "target"; }).length;
    const stp = v.filter(function (x) { return x.by === "stop" || x.by === "gap_stop"; }).length;
    out.buckets[k] = { n: v.length, mean: round4(sum / v.length), win: round4(win / v.length),
      med: round4(sorted[Math.floor(sorted.length / 2)]), target: round4(tgt / v.length), stop: round4(stp / v.length) };
  });
  out.ok = true;
  out.note = "反转方向真实成交口径（下一根开盘入场、止损 5%、目标 2R、最多持 " + cfg.maxHold
    + " 根、T+1、跳空按开盘、双边手续费 " + (cfg.fee * 100) + "% + 双边滑点 " + (cfg.slip * 100)
    + "%、同文件 " + cfg.minGap + " 根去重）；只披露，不改判据、不改仓位";
  return out;
}

/* ---------------- v1.60.470 级别历史期望（护栏，不改判据）----------------
   v468/v469 用 130 份真实 CSV 量出一个反直觉的读数：趋势背驰的可交易性随级别急剧下降——
   日线零成本 4.73%、双倍滑点 4.15%；30 分钟 0.87% → 0.41%；5 分钟 0.50% → 0.04%。
   买卖点卡此前对任何级别都同一套说法，用户看 5 分钟图会以为和日线一样有意义。
   这里把「本级别历史上同一口径的期望」挂到仓位建议上：只披露，不改档位、不改判据。
   样本：130 份 CSV（2021-12 ~ 2026-09），成交口径与 v458 前瞻检验完全一致。 */
const LEVEL_EXPECT470 = {
  day: { key: "day", label: "日线", n: 364, mean: 0.0431, win: 0.75, mean_c0: 0.0473, mean_c3: 0.0415 },
  m30: { key: "m30", label: "30 分钟", n: 158, mean: 0.0061, win: 0.5823, mean_c0: 0.0087, mean_c3: 0.0041 },
  m5: { key: "m5", label: "5 分钟", n: 147, mean: 0.0024, win: 0.5578, mean_c0: 0.005, mean_c3: 0.0004 }
};
const CALIBER_LVEXP470 = "自定护栏：样本 130 份 CSV（2021-12~2026-09），成交口径＝下一根开盘入场、止损 5%、目标 2R、最多持 10 根、T+1、跳空按开盘、双边手续费 0.03%+滑点 0.1%；只作级别可交易性披露，不参与任何买卖点成立与否";
function levelExpectancy470(levelName) {
  const nm = String(levelName || "");
  /* 只认日线与分钟级；周线/月线/60 分钟这些样本里没有足够对数，如实写未覆盖 */
  let m = null;
  if (/日线|日|day/i.test(nm) && !/分钟|min/i.test(nm)) m = LEVEL_EXPECT470.day;
  else if (/30\s*分钟|30m|M30/i.test(nm)) m = LEVEL_EXPECT470.m30;
  else if (/5\s*分钟|5m|M5/i.test(nm)) m = LEVEL_EXPECT470.m5;
  if (!m) {
    return { key: "na", label: nm || "未知级别", n: null, mean: null, win: null,
      verdict: "该级别样本不足，不做期望披露（不拿日线的数字去顶别的级别）", caliber: CALIBER_LVEXP470 };
  }
  let verdict = null;
  if (m.key === "day") verdict = "日线档是唯一在成本后仍明显为正的级别（" + (m.mean * 100).toFixed(2) + "%），可作为主要级别";
  else if (m.mean < 0.005) verdict = "该级别历史上扣成本后接近 0（" + (m.mean * 100).toFixed(2)
    + "%），零成本也只有 " + (m.mean_c0 * 100).toFixed(2) + "%——边际被滑点吃掉，只当结构练习、不当盈利来源";
  else verdict = "该级别历史上扣成本后偏薄（" + (m.mean * 100).toFixed(2) + "%），需低滑点才有意义";
  return { key: m.key, label: m.label, n: m.n, mean: m.mean, win: m.win,
    mean_c0: m.mean_c0, mean_c3: m.mean_c3, verdict: verdict, caliber: CALIBER_LVEXP470,
    caution: (m.key === "m5" || m.key === "m30") };
}
/* ---------------- v1.60.468 四档背驰口径的前瞻对照（只比较不改判据）----------------
   v461/v466 的三档实验口径（已走完 / 已确认 / 段口径）都只报了「趋势对多了几对、少了几对」，
   那是「判据放宽或收紧」的计数，不是「放宽或收紧之后，那些对到底赚不赚」。
   本节把同一个前瞻检验（下一根开盘入场、止损 5%、目标 2R、最多持 10 根、T+1、跳空按开盘、
   双边手续费+滑点）分别喂给四档口径各自识别出的趋势背驰集合，给出 n / 均值 / 胜率对照。
   口径 ≠ 判据：本函数不写全局开关、不改任何结果，跑完把 window 上的四个开关原样还原。 */
const CALIBER_FWD468 = [
  { key: "default", label: "出厂（不勾）", sw: [false, false, false] },
  { key: "conf", label: "链剔未走完枢", sw: [false, true, false] },
  { key: "segconf", label: "段口径确认", sw: [false, false, true] },
  { key: "both", label: "已走完+已确认", sw: [true, true, false] }
];
function divergenceForwardByCaliber468(klines, level, opts) {
  const o = opts || {};
  const w = (typeof window === "undefined") ? null : window;
  const out = { ok: false, rows: [], note: null,
    caliber: "四档口径各自独立跑一次 analyze + 前瞻检验，成交规则完全相同（下一根开盘入场、止损 5%、目标 2R、最多持 10 根、T+1、跳空按开盘、双边手续费 " + (DIV_FWD_DEF.fee * 100).toFixed(2) + "% + 滑点 " + (DIV_FWD_DEF.slip * 100).toFixed(2) + "%）；只披露，不改判据、不改默认" };
  if (!klines || klines.length < 30) { out.note = "K 线不足 30 根，不做前瞻对照"; return out; }
  const keep = w ? { d: w.__chainDone, c: w.__chainConf, s: w.__chainSegConf } : null;
  try {
    CALIBER_FWD468.forEach(function (cfg) {
      if (w) { w.__chainDone = cfg.sw[0]; w.__chainConf = cfg.sw[1]; w.__chainSegConf = cfg.sw[2]; }
      let an = null;
      try { an = analyze(klines, { code: o.code || "sh000001", level: level || "日线", pivotMode: "seg" }); }
      catch (e) { out.rows.push({ key: cfg.key, label: cfg.label, err: String(e && e.message || e) }); return; }
      const fwd = divergenceForwardTest(klines, level || "日线", { analysis: an, code: o.code || "sh000001", pivotMode: "seg" });
      const t = (fwd.buckets && fwd.buckets.trend) || { n: 0 };
      /* 口径档下「趋势背驰」的判定对数，与前瞻检验可用对数要分开报：前者是判据口径，后者是样本量 */
      const dv = (an.divergence_original || {});
      out.rows.push({
        key: cfg.key, label: cfg.label,
        pairs_trend: (typeof dv.trend_pairs === "number") ? dv.trend_pairs : null,
        pairs_max: (typeof dv.pairs === "object" && dv.pairs.push) ? dv.pairs.length : null,
        n: t.n || 0,
        mean: (t.mean === undefined ? null : t.mean),
        win: (t.win === undefined ? null : t.win),
        med: (t.med === undefined ? null : t.med),
        target: (t.target === undefined ? null : t.target),
        stop: (t.stop === undefined ? null : t.stop)
      });
    });
    out.ok = true;
  } finally {
    if (w) { w.__chainDone = keep.d; w.__chainConf = keep.c; w.__chainSegConf = keep.s; }
  }
  const base = out.rows.filter(function (r) { return r.key === "default" && !r.err; })[0] || null;
  out.rows.forEach(function (r) {
    if (r.err || !base || r.key === "default") return;
    r.d_mean = (r.mean === null || base.mean === null) ? null : round4(r.mean - base.mean);
    r.d_win = (r.win === null || base.win === null) ? null : round4(r.win - base.win);
  });
  out.verdict = (function () {
    const seg = out.rows.filter(function (r) { return r.key === "segconf" && !r.err; })[0];
    if (!base || !seg || seg.mean === null || base.mean === null) return "样本不足，无法判断段口径是否值得转默认";
    if (seg.n === 0) return "段口径下本样本没有可检验的趋势背驰，不建议据单一样本改默认";
    const better = (seg.mean > base.mean && seg.win >= base.win);
    return better ? "段口径更严且前瞻更好，但仍需多标的全量验证才谈转默认"
                  : "段口径更严但前瞻不更好（更严 ≠ 更赚），不支持转默认";
  })();
  out.note = out.note || "四档口径的前瞻对照已给出；穿刺结论看 verdict，本函数不改任何默认";
  return out;
}

/* ---------------- v1.60.469 段口径的时间外检验 + 分钟级成本敏感性（只测不改）----------------
   v468 得出「段口径胜率 +1.7 个点、z=0.64 不显著」，但那是一条把全样本混在一起的读数：
   如果优势只出现在某一段行情里，换个时间段就没了——那不是判据更好，是那段时间更适合。
   本节把每份样本的成交按时间中线切成前后两段，分别看出厂档与段口径的均值/胜率，
   优势若只在其中一段出现，就不支持转默认。
   另把「5 分钟档 +0.24%」拆成四档成本（零成本 / 只计手续费 / 手续费+滑点 / 手续费+双倍滑点），
   区分「结构没边际」与「结构有边际但被成本吃掉」。 */
const COST_PROFILES_469 = [
  { key: "c0", label: "零成本", fee: 0, slip: 0 },
  { key: "c1", label: "仅手续费 0.03%", fee: 0.0003, slip: 0 },
  { key: "c2", label: "手续费+滑点 0.1%", fee: 0.0003, slip: 0.001 },
  { key: "c3", label: "手续费+双倍滑点 0.2%", fee: 0.0003, slip: 0.002 }
];
function _sumBook469(list) {
  if (!list || !list.length) return { n: 0, mean: null, win: null };
  const sum = list.reduce(function (s, x) { return s + x.net; }, 0);
  const win = list.filter(function (x) { return x.net > 0; }).length;
  return { n: list.length, mean: round4(sum / list.length), win: round4(win / list.length) };
}
function caliberOutOfSample469(klines, level, opts) {
  const o = opts || {};
  const out = { ok: false, split: null, rows: [], note: null };
  if (!klines || klines.length < 60) { out.note = "K 线不足 60 根，不分前后段"; return out; }
  const n = klines.length;
  const mid = klines[Math.floor(n / 2)];
  out.split = String((mid && mid.date) || "").slice(0, 10);
  const w = (typeof window === "undefined") ? null : window;
  const keep = w ? { d: w.__chainDone, c: w.__chainConf, s: w.__chainSegConf } : null;
  try {
    [["default", "出厂（不勾）", [false, false, false]], ["segconf", "段口径确认", [false, false, true]]].forEach(function (cf) {
      if (w) { w.__chainDone = cf[2][0]; w.__chainConf = cf[2][1]; w.__chainSegConf = cf[2][2]; }
      let an = null;
      try { an = analyze(klines, { code: o.code || "sh000001", level: level || "日线", pivotMode: "seg" }); }
      catch (e) { out.rows.push({ key: cf[0], label: cf[1], err: String(e && e.message || e) }); return; }
      const fwd = divergenceForwardTest(klines, level || "日线",
        { analysis: an, code: o.code || "sh000001", pivotMode: "seg", withTrades: true });
      const tr = (fwd.trades || []).filter(function (x) { return x.by !== null && x.scope === "趋势背驰"; });
      /* 只取趋势背驰那一桶的成交：用「对」的日期去分两段会漏掉同一天的多笔，直接用数据中线切 */
      const first = tr.filter(function (x) { return x.d <= out.split; });
      const second = tr.filter(function (x) { return x.d > out.split; });
      const a1 = _sumBook469(first), a2 = _sumBook469(second);
      out.rows.push({ key: cf[0], label: cf[1], first: a1, second: a2, all: _sumBook469(tr) });
    });
    out.ok = true;
  } finally {
    if (w) { w.__chainDone = keep.d; w.__chainConf = keep.c; w.__chainSegConf = keep.s; }
  }
  const b = out.rows.filter(function (r) { return r.key === "default"; })[0];
  const s = out.rows.filter(function (r) { return r.key === "segconf"; })[0];
  out.verdict = (function () {
    if (!b || !s || !b.first || !s.first) return "样本不足";
    if (!b.first.n || !s.first.n || !b.second.n || !s.second.n) return "前后段至少一段无可检验成交，不作结论";
    const d1 = (s.first.mean === null || b.first.mean === null) ? null : s.first.mean - b.first.mean;
    const d2 = (s.second.mean === null || b.second.mean === null) ? null : s.second.mean - b.second.mean;
    if (d1 === null || d2 === null) return "均值缺失，不作结论";
    if (d1 > 0 && d2 > 0) return "段口径在前后两段都更好，优势不只是某一段的行情";
    if (d1 <= 0 && d2 <= 0) return "段口径在前后两段都不更好，不支持转默认";
    return "段口径只在其中一段更好（前段 " + (d1 > 0 ? "+" : "") + (Math.round(d1 * 10000) / 100)
      + " 个点、后段 " + (d2 > 0 ? "+" : "") + (Math.round(d2 * 10000) / 100) + " 个点）→ 更像行情差异，不是判据更好";
  })();
  out.note = "按数据中线切前后两段，各段独立统计；成交口径与 v468 相同，只披露";
  return out;
}
function costSensitivity469(klines, level, opts) {
  const o = opts || {};
  const out = { ok: false, rows: [], note: "同一分析结果、同一批趋势背驰，只换成本四档；只披露" };
  if (!klines || klines.length < 30) { out.note = "K 线不足 30 根"; return out; }
  let an = o.analysis || null;
  try { if (!an) an = analyze(klines, { code: o.code || "sh000001", level: level || "日线", pivotMode: "seg" }); }
  catch (e) { out.note = "分析失败：" + (e && e.message ? e.message : String(e)); return out; }
  COST_PROFILES_469.forEach(function (cf) {
    let fwd = null;
    try { fwd = divergenceForwardTest(klines, level || "日线", { analysis: an, code: o.code || "sh000001",
      pivotMode: "seg", fee: cf.fee, slip: cf.slip }); }
    catch (e) { out.rows.push({ key: cf.key, label: cf.label, err: String(e && e.message || e) }); return; }
    const t = (fwd.buckets && fwd.buckets.trend) || { n: 0 };
    out.rows.push({ key: cf.key, label: cf.label, n: t.n || 0,
      mean: (t.mean === undefined ? null : t.mean), win: (t.win === undefined ? null : t.win) });
  });
  out.ok = true;
  return out;
}


/* ---------------- v1.60.619 笔级轨道（吸收自 chanlun-engine / guidao.rs）----------------
   出处：https://github.com/chanlunym666/chanlun-engine  chanlun/src/guidao.rs
   calc_upper_band_case1 / case2、calc_lower_band_case1 / case2。
   口径（逐条照搬，不改判据）：
     上轨 case1「三被一破」：连续三笔向上笔的高点，第 3、第 2 都不高于第 1 → 上轨锚在第 1 笔高点；
                            若第 3 笔就是最后一笔且当前仍向上 → 未确认，不出锚点。
     上轨 case2「1.618」：相邻两笔向下笔，第 2 笔振幅 ≥ 1.618×第 1 笔且第 2 笔高点更低 → 锚在第 2 笔高点；
                          否则若第 2 笔高低点都更低 → 锚在第 1 笔高点。
     下轨为镜像（向下笔「三不破一」+ 向上笔 1.618）。
   只做笔级；线段/大段轨道需要大段结构，本引擎没有，不假装有。 */
function bandsOf(pens) {
  const out = { up: [], down: [], lastUp: null, lastDown: null,
    rule: "笔级：三被一破 / 三不破一 / 1.618（chanlun-engine guidao.rs）" };
  if (!pens || pens.length < 4) return out;
  const ups = [], downs = [];
  pens.forEach(function (p) {
    const hi = Math.max(p.start_price, p.end_price), lo = Math.min(p.start_price, p.end_price);
    if (p.dir === "up") {
      /* 向上笔：高点在终点（顶分型），低点在起点；锚点 bar 用终点 */
      ups.push({ high: p.end_price, low: p.start_price, bar: p.end_idx, pen: p });
    } else if (p.dir === "down") {
      /* 向下笔：高点在起点（顶分型），低点在终点；锚点 bar 用起点/终点 */
      downs.push({ high: p.start_price, low: p.end_price, bar: p.start_idx, endBar: p.end_idx, pen: p });
    }
  });

  /* 上轨 case1 */
  if (ups.length >= 3) {
    const lastUp = pens[pens.length - 1] && pens[pens.length - 1].dir === "up";
    for (let i = 2; i < ups.length; i++) {
      if (i === ups.length - 1 && lastUp) continue; /* 未确认：最后一笔还在向上 */
      const f = ups[i - 2].high, sd = ups[i - 1].high, t = ups[i].high;
      if (t < f && sd < f) out.up.push({ value: f, bar: ups[i - 2].bar, kind: "case1·三冲不过", pen: ups[i - 2].pen.end_idx });
    }
  }
  /* 上轨 case2 */
  if (downs.length >= 2) {
    for (let i = 1; i < downs.length; i++) {
      const a = downs[i - 1], b = downs[i];
      const fa = a.high - a.low, fb = b.high - b.low;
      if (fb >= fa * 1.618 && a.high > b.high) {
        out.up.push({ value: b.high, bar: b.bar, kind: "1.618", pen: b.pen.start_idx });
      } else if (b.high < a.high && b.low < a.low) {
        out.up.push({ value: a.high, bar: a.bar, kind: "case2·高点下移", pen: a.pen.start_idx });
      }
    }
  }
  /* 下轨 case1 */
  if (downs.length >= 3) {
    const lastDown = pens[pens.length - 1] && pens[pens.length - 1].dir === "down";
    for (let i = 2; i < downs.length; i++) {
      if (i === downs.length - 1 && lastDown) continue;
      const f = downs[i - 2].low, sd = downs[i - 1].low, t = downs[i].low;
      if (t > f && sd > f) out.down.push({ value: f, bar: downs[i - 2].endBar, kind: "case1·三探不破", pen: downs[i - 2].pen.end_idx });
    }
  }
  /* 下轨 case2 */
  if (ups.length >= 2) {
    for (let i = 1; i < ups.length; i++) {
      const a = ups[i - 1], b = ups[i];
      const fa = a.high - a.low, fb = b.high - b.low;
      if (fb >= fa * 1.618 && a.low < b.low) {
        out.down.push({ value: b.low, bar: b.bar, kind: "1.618", pen: b.pen.end_idx });
      } else if (b.high > a.high && b.low > a.low) {
        out.down.push({ value: a.low, bar: a.bar, kind: "case2·低点上移", pen: a.pen.end_idx });
      }
    }
  }
  out.up.sort(function (x, y) { return x.bar - y.bar; });
  out.down.sort(function (x, y) { return x.bar - y.bar; });
  /* 同 bar 同价的两条（case1 与 case2 撞在同一个锚点）只留一条，否则阶梯线重复 */
  ["up", "down"].forEach(function (k) {
    out[k] = out[k].filter(function (x, i, arr) {
      return i === 0 || !(arr[i - 1].bar === x.bar && Math.abs(arr[i - 1].value - x.value) < 1e-9);
    });
  });
  out.lastUp = out.up.length ? out.up[out.up.length - 1] : null;
  out.lastDown = out.down.length ? out.down[out.down.length - 1] : null;
  return out;
}
/* 轨道是阶梯线：某根 K 线上的轨道值 = 该根之前（含）最后一个锚点 */
function bandAt(bands, dir, bar) {
  const arr = (bands && bands[dir]) || [];
  let v = null;
  for (let i = 0; i < arr.length; i++) { if (arr[i].bar <= bar) v = arr[i]; else break; }
  return v;
}
/* 锚点失效标记：锚点形成之后，收盘价第一次穿越它 → brokenBar，之后该价位不再算「有效支撑/压力」。
   只标事实（哪根 K 穿越、收盘多少），不改 value、不重算、不追价；上层自己决定怎么用。 */
function markBands(bands, klines) {
  if (!bands || !bands.up && !bands.down) return bands;
  if (!klines || !klines.length) return bands;
  ["up", "down"].forEach(function (k) {
    (bands[k] || []).forEach(function (a) {
      a.brokenBar = null; a.brokenClose = null;
      if (typeof a.value !== "number" || !isFinite(a.value)) return;
      const isUp = k === "up";
      for (let t = a.bar + 1; t < klines.length; t++) {
        const c = klines[t].close;
        if (!isFinite(c)) continue;
        if (isUp ? c > a.value : c < a.value) { a.brokenBar = t; a.brokenClose = c; break; }
      }
    });
  });
  return bands;
}
/* 有效阶梯线：该 bar 之前最后一个「到该 bar 为止还没被穿越」的锚点；全被穿越则 null */
function bandLive(bands, dir, bar) {
  const arr = (bands && bands[dir]) || [];
  let v = null;
  for (let i = 0; i < arr.length; i++) {
    const a = arr[i];
    if (a.bar > bar) break;
    if (a.brokenBar !== null && a.brokenBar !== undefined && a.brokenBar <= bar) continue;
    v = a;
  }
  return v;
}

(function () {
  const _ba = analyze;
  analyze = function (klines, opts, extra) {
    const r = _ba(klines, opts, extra);
    try {
      if (r && !r.bands) r.bands = bandsOf(r.pens || []);
      if (r && r.bands && !r.bands.error) markBands(r.bands, klines);
    } catch (e) { r.bands = { error: String((e && e.message) || e) }; }
    return r;
  };
})();

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
  repairOrder: repairOrder,
  bandsOf: bandsOf,
  bandAt: bandAt,
  bandLive: bandLive,
  markBands: markBands,
  loadKlinesRaw: function (t) { return loadKlines(t); },
  mergePivotsByExtremes: mergePivotsByExtremes,
  divergenceForwardTest: divergenceForwardTest,
  divergenceForwardByCaliber468: divergenceForwardByCaliber468,
  CALIBER_FWD468: CALIBER_FWD468,
  caliberOutOfSample469: caliberOutOfSample469,
  costSensitivity469: costSensitivity469,
  COST_PROFILES_469: COST_PROFILES_469,
  enforcePenRule3: enforcePenRule3,
  rvRecChain: rvRecChain,
  pointStandardResolve, pointStandardView, lowestLevelOf, reverseBreakOfLastPivot,
  sliceKlinesBySpan, intervalNestingSliced, trendStartDateOf,
  signalGrade: signalGrade,
  dataIntegrity: dataIntegrity,
  structureSelfCheck: structureSelfCheck,
  dataWarnBanner: dataWarnBanner,
  layerConsistencyBanner: layerConsistencyBanner,
  lowerDiagnose: lowerDiagnose,
  buildPivotsByGrouping: buildPivotsByGrouping,
  altPivotGrouping: altPivotGrouping,
  labelDiffAudit: labelDiffAudit,
  altPairAudit: altPairAudit,
  altLowerVerify: altLowerVerify,
  lowerVerifyState: lowerVerifyState,
  lowerVerifySummary: lowerVerifySummary,
  forwardBarsOf: forwardBarsOf, thresholdSensitivity: thresholdSensitivity,
  depthStatsBySymbol: depthStatsBySymbol,
  gapPivotScan: gapPivotScan, altDecompositions: altDecompositions, pivotLevelChain: pivotLevelChain, geoWeakening: geoWeakening,
  levelChainFromTrends: levelChainFromTrends, segDecompositions: segDecompositions,
  strictTrendOf: strictTrendOf, strictPivotStepOf: strictPivotStepOf, oscMonitorOf: oscMonitorOf,
    surfaceInnerOf: surfaceInnerOf, surfaceInnerAt: surfaceInnerAt,
    alignPenDatesToExtreme: alignPenDatesToExtreme, alignFractalDatesToExtreme: alignFractalDatesToExtreme, attachPenDateDecl: attachPenDateDecl,
    dataHealthOf: dataHealthOf,
    healthCfg: healthCfg,
    HEALTH_CFG_DEF: HEALTH_CFG_DEF, HEALTH_LEVEL_DEF: HEALTH_LEVEL_DEF, healthLevelDef: healthLevelDef,
  altPivotSequences: altPivotSequences, pivotSequenceDiff: pivotSequenceDiff,
  altSensitivity: altSensitivity,
  lowerCoverage: lowerCoverage,
  altBuySellRescan: altBuySellRescan, altPointDiff: altPointDiff,
  pivotKeyOf: pivotKeyOf, dedupeByPivot: dedupeByPivot, depthPercentiles: depthPercentiles, statCaliber: statCaliber,
  forwardMetrics: forwardMetrics, depthForwardTest: depthForwardTest, costBacktest: costBacktest,
  wolfGateOf: wolfGateOf,
  levelRecursion: levelRecursion, intervalNesting: intervalNesting, divergenceOriginal: divergenceOriginal,
  rawBuySellPoints: rawBuySellPoints, finishGrade: finishGrade,
  levelStandardResolve, levelStandardView, recursionOffOf,
  tripleLevelConfirm, multiLevelVerdict, analyze: analyze, loadKlines: loadKlines, mergeInclusionWithMap: mergeInclusionWithMap,
    findFractals: findFractals, buildPens: buildPens, buildSegments: buildSegments,
    penGapAuditOf: penGapAuditOf, segBreakAuditOf: segBreakAuditOf, resolvePenCaliber: resolvePenCaliber,
    buildPivots: buildPivots, nestedPivots: nestedPivots, levelOffsetOf: levelOffsetOf,
    levelOffsetOfSeg: levelOffsetOfSeg, annotateLevelBySeg: annotateLevelBySeg, computeMacd: computeMacd,
    buildPivotsSeg: buildPivotsSeg, resolvePivotMode: resolvePivotMode, buildSegmentsUnion: buildSegmentsUnion, buildSegmentsUnionNorm: buildSegmentsUnionNorm,
    buildSegmentsFeatureTerminal: buildSegmentsFeatureTerminal, lowerLevelConfirm: lowerLevelConfirm, normDate: normDate, normDateEnd: normDateEnd,
    lowerTrendSegments: lowerTrendSegments, auditFeatureSequence: auditFeatureSequence, splitPivotTrends: splitPivotTrends, cmpDateTime: cmpDateTime, minTrendOf: minTrendOf, reverseLowerTrend: reverseLowerTrend,
    /* v1.60.128：止损执行两口径（碰到就走 / 3 根收盘）对外暴露，供断言层直接喂真实 K 线做行为验证 */
    stopExecOutcome: stopExecOutcome,
    /* v1.60.135：「20 日」折算成本级别根数（日≠根） */
    barsPerDayOf: barsPerDayOf, windowBarsForDays: windowBarsForDays,
    perDayAudit: perDayAudit, perDayFromLabel: perDayFromLabel, granularityOf: granularityOf, buyHorizon: buyHorizon, pathOutcome: pathOutcome, ohlcSanity: ohlcSanity,
    pivotLevelTag: pivotLevelTag, levelOffsetOfSeg: levelOffsetOfSeg, levelOffsetOf: levelOffsetOf,
    pivotEntryDepth: pivotEntryDepth, entryDepthBand: entryDepthBand, entryDepthReport: entryDepthReport,
    /* v1.60.152：收盘口径分档（in_pivot 但收盘在外 → outside，与「未进入」同字但含义是「收盘没进」） */
    closeDepthBand: function (reached, pct, th) {
      const b = entryDepthBand(reached, pct, th);
      if (reached === "in_pivot" && pct !== null && pct !== undefined && round4(pct) <= 0) return "outside";
      return b;
    },
    /* v1.60.140：比例估计的置信区间（命中率不许只给点估计） */
    wilsonInterval: wilsonInterval,
    /* v1.60.141：配对口径差异检验 */
    mcnemarExact: mcnemarExact,
    /* v1.60.142：多档配对一致度 */
    cohenKappa: cohenKappa,
    /* v1.60.143：两张标签序列 → 配对矩阵 */
    agreementMatrix: agreementMatrix,
    /* v1.60.143：止损两口径结论关系 */
    stopExecRelation: stopExecRelation,
    /* v1.60.144：kappa 的 bootstrap 区间 */
    kappaBootstrap: kappaBootstrap,
    /* v1.60.145：按票聚类的 bootstrap 区间 */
    kappaBootstrapCluster: kappaBootstrapCluster,
    /* v1.60.146：聚类均衡度与有效独立单位数 */
    clusterBalance: clusterBalance,
    /* v1.60.147：组内相关 ρ 与设计效应（负 ρ 截断） */
    designEffectICC: designEffectICC,
    /* v1.60.148：按切片距离分箱的两两相关 */
    corrByDistance: corrByDistance,
    /* v1.60.74：抄底三步与「最后中枢」口径对外暴露，供断言层做行为验证（此前只经 analyze 间接可见，无法单测分档） */
    reboundRetestPlan: reboundRetestPlan, divergenceExitCheck: divergenceExitCheck, pivotAtDiv: pivotAtDiv,
    buySellCandidates: buySellCandidates, thirdPointEvolution: thirdPointEvolution, currentStructure: currentStructure, seg2TrendTag: seg2TrendTag,
    courseBarRun: courseBarRun, terminalWith3Bars: terminalWith3Bars,
    iterDivergencePairs: iterDivergencePairs, findDivergence: findDivergence, segDivCandidates: segDivCandidates, divGateReason: divGateReason,
    parkNoteOf: parkNoteOf, lowerFirstReverse: lowerFirstReverse, minTrendOf: minTrendOf,
    thirdFailToSecond: thirdFailToSecond,
    histArea: histArea, histShrink: histShrink,
    divergenceAftermath: divergenceAftermath,
    reboundRetestPlan: reboundRetestPlan, pivotAtDiv: pivotAtDiv,
    divergenceExitCheck: divergenceExitCheck,
    aftermathLevelGate: aftermathLevelGate,
    posTier: posTierCore,
    oversoldMeter: oversoldMeter,
    /* v1.60.39：段终结两支判据单独导出，供与 Python 逐段对账（不改变任何计算口径） */
    featureEndInfo: featureEndInfo, penDestroyEnd: penDestroyEnd,
  /* v1.60.260 教材补遗 */
  supplementCanon: supplementCanon, CANON_SUPPLEMENT: CANON_SUPPLEMENT,
  penCaliberOf: penCaliberOf, penModeOf: penModeOf, penGapStats: penGapStats,
  segCaseStats: segCaseStats, pivotModeStats: pivotModeStats,
  trendStateOf: trendStateOf, zeroPullOf: zeroPullOf, fanglangOf: fanglangOf,
  bsOverlapAudit: bsOverlapAudit, canonLibStats: canonLibStats,
  segFeatureStats: segFeatureStats, pivotExtStats: pivotExtStats, divRepeatOf: divRepeatOf,
  macdAreaClosedOf: macdAreaClosedOf, bsZeroAxisOf: bsZeroAxisOf,
  sameLevelSplit: sameLevelSplit, segInnerDiv: segInnerDiv, panDivEvo: panDivEvo,
  divLagBars: divLagBars, pivotStrength: pivotStrength, pivotTriangle: pivotTriangle,
  gapFillStats: gapFillStats, limitBarStats: limitBarStats, buy3PullStats: buy3PullStats, pivotOscStats: pivotOscStats,
  bspPerfStats: bspPerfStats, gapBucketStats: gapBucketStats, divVolStats: divVolStats, segBreakStats: segBreakStats, limitNextStats: limitNextStats,
  gapPivotStats: gapPivotStats, bspTrendStats: bspTrendStats, pivotBreakVolStats: pivotBreakVolStats,
  DISPLAY_KEYS: DISPLAY_KEYS, noteSkeleton: noteSkeleton, FQ_GATE: FQ_GATE,
  maEntangleStats: maEntangleStats, zhongyinSpanStats: zhongyinSpanStats,
  buy3PullSens: buy3PullSens, divReboundStats: divReboundStats, pivotPenCountStats: pivotPenCountStats,
  segLenStats: segLenStats, volPriceDivergeStats: volPriceDivergeStats,
  divTypeRebound: divTypeRebound, buy3DepthQuant: buy3DepthQuant, leaveShapeStats: leaveShapeStats,
  segPivotSpanStats: segPivotSpanStats, limitBoardStats: limitBoardStats };}

/* v1.60.414 原文第 7 条「围绕中枢的操作原则」①② 落地。
   ①「每次向下离开中枢，只要出现底背驰就可以介入」：盘整背驰（前方同向中枢 < 2）在向下离开中枢时，
     旧版一个候选都不输出（60 份真实 CSV 实测：21 条这种底背驰只有 2 条有候选、25 条顶背驰只有 1 条有候选），
     这里补成「盘整背驰买点候选」，并在卡上标明强度弱于第一类买点（第 24 课：盘整背驰不构成第一类买卖点）。
   ②「回拉出现顶背驰的位置若不能超越前面向上离开的顶背驰高点 → 必须走（超越也可以走）」：
     向上离开中枢出现顶背驰时输出「盘整背驰卖点候选」，把「有没有超前一次向上离开的顶背驰高点」
     作为硬判据写进候选（no_new_high = 必须走；new_high = 走也行）。
   镜像给买侧：向下离开的底背驰没有跌破前一次向下离开的底背驰低点 = 不创新低，按①可介入。 */
function pivotLeaveDivCands(pens, pivots, divPairs, existCands) {
  const out = [];
  if (!pens || !pens.length || !pivots || !pivots.length || !divPairs || !divPairs.length) return out;
  const f4 = function (x) { return Number(x.toFixed(4)); };
  const pivotOfPen = function (ci) {
    let hit = null;
    for (let i = 0; i < pivots.length; i++) {
      const p = pivots[i];
      if (p.pen_end === undefined || p.pen_end === null) continue;
      if (p.pen_end <= ci) hit = { idx: i, pv: p }; else break;
    }
    return hit;
  };
  const dd = function (x) { return (x.DD === undefined || x.DD === null) ? x.ZD : x.DD; };
  const gg = function (x) { return (x.GG === undefined || x.GG === null) ? x.ZG : x.GG; };
  const live = divPairs.filter(function (q) { return q && q.weakened === true && /盘整背驰/.test(String(q.scope == null ? "" : q.scope)); });
  /* v1.60.415 原文第 7 条② 比的是「前面向上离开的顶背驰高点」——「第一次」离开也在「前面」里，
     旧实现只在「本轮 weakened 的盘整背驰」集合里找 prev，真实数据里 compare 全是 none。
     比较基准改为「此前任何离开该中枢的背驰极值」（含趋势背驰、含力度未衰减的配对）。 */
  const pairsAllForCompare = divPairs.filter(function (q) { return q && /背驰/.test(String(q.scope == null ? "" : q.scope)); });
  if (!live.length) return out;
  const takenPen = {};
  (existCands || []).forEach(function (c) {
    if (!c) return;
    if (c.pen_idx === undefined || c.pen_idx === null) return;
    if (/观察/.test(String(c.type || ""))) return;
    takenPen[c.pen_idx] = 1;
  });
  const prevLeave = function (ci, dir) {
    let best = null;
    pairsAllForCompare.forEach(function (q) {
      if (q.dir !== dir || q.c_pen >= ci) return;
      const c = pens[q.c_pen]; if (!c) return;
      const a = pivotOfPen(q.c_pen); if (!a) return;
      if (dir === "up" && !(c.high > a.pv.ZG)) return;
      if (dir === "down" && !(c.low < a.pv.ZD)) return;
      const px = dir === "up" ? c.high : c.low;
      if (best === null || (dir === "up" ? px > best : px < best)) best = px;
    });
    return best;
  };
  live.forEach(function (q) {
    if (takenPen[q.c_pen]) return;
    const c = pens[q.c_pen];
    if (!c) return;
    const a = pivotOfPen(q.c_pen);
    if (!a) return;
    const pv = a.pv;
    const isBuy = (q.dir === "down");
    if (isBuy && !(c.low < pv.ZD)) return;
    if (!isBuy && !(c.high > pv.ZG)) return;
    const px = isBuy ? c.low : c.high;
    const prev = prevLeave(q.c_pen, q.dir);
    let cmp = "none", cmpText = "此前没有同向离开中枢的背驰可比";
    if (prev !== null) {
      if (isBuy) {
        cmp = (px < prev) ? "new_extreme" : "no_new_low";
        cmpText = (cmp === "no_new_low")
          ? ("回跌底背驰没跌破前一次向下离开的底背驰低点 " + f4(prev) + "（原文①的镜像：不创新低即可介入）")
          : ("已跌破前一次向下离开的底背驰低点 " + f4(prev) + "，创了新低、力度更弱");
      } else {
        cmp = (px > prev) ? "new_extreme" : "no_new_high";
        cmpText = (cmp === "no_new_high")
          ? ("回拉顶背驰没超越前一次向上离开的顶背驰高点 " + f4(prev) + "（原文第 7 条②：必须走）")
          : ("已超越前一次向上离开的顶背驰高点 " + f4(prev) + "（原文第 7 条②：超越也可以走）");
      }
    }
    const holdEdge = isBuy ? (px > dd(pv)) : (px < gg(pv));
    out.push({
      type: isBuy ? "盘整背驰买点候选" : "盘整背驰卖点候选",
      dir: isBuy ? "多" : "空",
      price: f4(px),
      pen_idx: q.c_pen, from_pen: q.c_pen,
      date: c.end_date || null,
      anchor_pivot_idx: a.idx,
      anchor_zg: f4(pv.ZG), anchor_zd: f4(pv.ZD),
      anchor_dd: f4(dd(pv)), anchor_gg: f4(gg(pv)),
      is_current: q.c_pen >= pens.length - 2,
      pan_leave: true,
      leave_side: isBuy ? "向下离开中枢" : "向上离开中枢",
      prev_leave_px: (prev === null ? null : f4(prev)),
      compare: cmp, compare_text: cmpText,
      hold_pivot_edge: holdEdge,
      scope: "盘整背驰（前方同向中枢 " + (q.n_pivots_prior === undefined ? "?" : q.n_pivots_prior) + " 个）",
      strength: "弱于第一类买卖点",
      note: (isBuy
        ? "原文第 7 条①：每次向下离开中枢，只要出现底背驰就可以介入；这里是盘整背驰（第 24 课：盘整背驰只保证其后必有回升，不构成第一类买点），按反弹做、不当反转"
        : "原文第 7 条②：回拉出现顶背驰的位置不能超越前面向上离开的顶背驰高点就必须走；这里是盘整背驰，卖点强度弱于第一类卖点")
        + "；" + cmpText
        + (holdEdge ? ("；背驰极值仍在中枢极值之内（未破 " + (isBuy ? "DD" : "GG") + "），中枢结构未坏") : ("；背驰极值已越过中枢 " + (isBuy ? "DD" : "GG") + "，中枢已被破坏")),
      basis: "chan-buy-sell-points.md §3.5 原文第 7 条①②",
      rule: "L107-110"
    });
  });
  return out;
}
