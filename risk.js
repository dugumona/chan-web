/* ======================= 风控 · 仓位层（30 本书单的可执行判据） v1.60.619 =======================
   这本书单分三类，本文件只把「能变成数字判据」的部分落地，其余只做书单索引：

   一、技术分析经典
     1 金融市场技术分析（墨菲）        → 趋势/形态基础：本卡的「前 20 日高/低」即最朴素的形态边界
     2 股市趋势技术分析（爱德华兹/迈吉） → 形态突破需成交量确认：突破行标注量比
     3 日本蜡烛图技术（丁圣元译）        → 信号 K 的实体位置：本卡「信号 K 收在区间外」判定
     4 技术交易系统新概念（威尔德）      → ATR / RSI / DMI 的出处：本卡 ATR(14) 与其平滑口径
     5 专业投机原理（斯波朗迪）          → 2B 法则：假突破收回 → 反转提示
     6 多周期技术分析（香农）            → VWAP 作多周期均值锚：现价在 VWAP 上下决定顺势/逆势
     7 图表形态百科全书（波考斯基）      → 形态要有统计样本，不靠肉眼：本卡不给「形态胜率」空话
     8 技术分析的艺术与科学（格里姆斯）  → 概率优势：R 倍数 + 命中样本，见「20 笔」条
     9 艾略特波浪理论（普莱切特）        → 大级别周期：本卡只看本级别，不做浪型臆测
    10 期货市场技术分析（施瓦格）        → 风险管理与纪律：单笔风险 ≤1–2%、止损先定

   二、交易系统策略
    11 趋势跟踪（卡沃尔）                → 趋势跟踪长期正期望，接受连续亏损
    12 海龟交易法则（费思）              → 20/55 日唐奇安突破、2N 止损、1% 风险定头寸
    13 交易系统与方法（考夫曼）          → 回测/优化/风控三件套：本卡参数可回滚
    14 量化交易（陈）                    → 数据与概率驱动：所有数字来自真实 K 线
    15 算法交易（陈）                    → 微观结构：本卡不做（无盘口数据，不硬造）
    16 系统交易方法（卡弗）              → 稳定可复制的决策框架：判定三档固定
    17 构建量化交易系统（戴维）          → 工程化：本模块独立文件、可单测
    18 交易的逻辑（费雪）                → 订单流/流动性：无盘口数据，标「不适用」
    19 高级技术分析（布朗）              → 数学与时间维度：ATR 分位与时间窗
    20 价格行为交易（布鲁克斯）          → 信号 K + 趋势线 + 通道：本卡「信号 K 收在区间外」

   三、交易心理与大师故事
    21 股票作手回忆录（勒弗）            → 不在错误的时候加仓：连亏 3 笔减半
    22 金融怪杰（施瓦格）                → 顶尖交易者都先定风险
    23 新金融怪杰（施瓦格）              → 同一结论的第二个样本
    24 对冲基金风云录（比格斯）          → 杠杆放大的是错误
    25 富可敌国（马拉比）                → 长期存活 > 单次暴利
    26 交易心理分析（道格拉斯）          → 概率思维：单笔结果无意义，看 20 笔样本
    27 自律的交易者（道格拉斯）          → 规则先于情绪：止损不可移动
    28 交易心理学（斯蒂恩博格）          → 情绪自诊断：连续亏损后的状态检查
    29 投资最重要的事（马克斯）          → 第二层思维 + 逆向：极端情绪处反向
    30 逆向投资策略（德雷曼）            → 极端悲观才买：本卡给「距 20 日高/低分位」

   一句话：本层不新增买卖点，只回答「这个信号值不值得下单、下多少、错了在哪走」。
   ============================================================================================ */
(function (global) {
  "use strict";

  var RISK = {};

  /* ---------- 基础指标 ---------- */
  function num(x) { return (typeof x === "number" && isFinite(x)) ? x : NaN; }

  /* 真实波幅：max(H-L, |H-PC|, |L-PC|) */
  function trOf(k, prevClose) {
    var h = num(k.high), l = num(k.low), pc = num(prevClose);
    if (!isFinite(h) || !isFinite(l)) return NaN;
    var a = h - l;
    if (!isFinite(pc)) return a;
    return Math.max(a, Math.abs(h - pc), Math.abs(l - pc));
  }

  /* ATR（Wilder 平滑，威尔德《技术交易系统新概念》）：首值取前 n 个 TR 均值，之后 N=(N*(n-1)+TR)/n */
  function atr(kl, n) {
    n = n || 14;
    if (!kl || kl.length < n + 1) return NaN;
    var trs = [];
    for (var i = 1; i < kl.length; i++) trs.push(trOf(kl[i], kl[i - 1].close));
    if (trs.length < n) return NaN;
    var v = 0;
    for (var j = 0; j < n; j++) v += trs[j];
    v = v / n;
    for (var m = n; m < trs.length; m++) v = (v * (n - 1) + trs[m]) / n;
    return v;
  }

  /* 唐奇安通道（海龟法则）：前 n 根（不含当根）的最高/最低 */
  function donchian(kl, n) {
    n = n || 20;
    if (!kl || kl.length < n + 1) return { hi: NaN, lo: NaN };
    var s = kl.slice(-(n + 1), -1), hi = -Infinity, lo = Infinity;
    s.forEach(function (k) { hi = Math.max(hi, num(k.high)); lo = Math.min(lo, num(k.low)); });
    return { hi: hi, lo: lo };
  }

  /* VWAP（香农《多周期技术分析》里大资金足迹的均值锚）：n 根成交量加权典型价 */
  function vwap(kl, n) {
    n = n || 20;
    if (!kl || kl.length < n) return NaN;
    var s = kl.slice(-n), pv = 0, vv = 0;
    s.forEach(function (k) {
      var tp = (num(k.high) + num(k.low) + num(k.close)) / 3;
      var v = num(k.volume); if (!isFinite(v) || v <= 0) v = 1;
      pv += tp * v; vv += v;
    });
    return vv > 0 ? pv / vv : NaN;
  }

  /* 唐奇安突破状态（海龟的入场信号本身）：当根最高价破前 n 日高 = 向上突破；
     另给「最近 3 根内刚突破」标记，用来区分「突破当根」与「突破后回踩」。 */
  function breakout(kl, n) {
    n = n || 20;
    if (!kl || kl.length < n + 1) return { up: false, dn: false, upDate: "", dnDate: "", fresh: false };
    var dc = donchian(kl, n);
    var last = kl[kl.length - 1];
    var up = num(last.high) > dc.hi, dn = num(last.low) < dc.lo;
    var upDate = "", dnDate = "", fresh = false;
    for (var i = kl.length - 3; i < kl.length; i++) {
      if (i < n) continue;
      var p = donchian(kl.slice(0, i + 1), n);
      if (!upDate && num(kl[i].high) > p.hi) upDate = String(kl[i].date || "").slice(0, 10);
      if (!dnDate && num(kl[i].low) < p.lo) dnDate = String(kl[i].date || "").slice(0, 10);
    }
    if (kl.length >= 4) {
      var prev = donchian(kl.slice(0, kl.length - 1), n);
      fresh = (num(kl[kl.length - 1].high) > prev.hi) || (num(kl[kl.length - 1].low) < prev.lo);
    }
    return { up: up, dn: dn, upDate: upDate, dnDate: dnDate, fresh: !!fresh, hi: dc.hi, lo: dc.lo };
  }

  /* 量比（爱德华兹/迈吉《股市趋势技术分析》：形态突破要成交量确认）：
     当根量 ÷ 前 n 根均量；≥1.5 放量、<1.0 缩量 */
  function volRatio(kl, n) {
    n = n || 20;
    if (!kl || kl.length < n + 1) return NaN;
    var s = kl.slice(-(n + 1), -1), v = 0, c = 0;
    s.forEach(function (k) { var x = num(k.volume); if (isFinite(x) && x > 0) { v += x; c++; } });
    var last = num(kl[kl.length - 1].volume);
    if (!c || !isFinite(last) || v <= 0) return NaN;
    return last / (v / c);
  }

  /* 2B 法则（斯波朗迪《专业投机原理》）：
     上升趋势里价格创新高但没延续、随后又跌回该前高之下 → 顶部 2B；底部对称。
     这里按「当根高点突破该时点前 n 日高，且随后 3 根内收盘回到该高之下」判。 */
  function twoB(kl, n) {
    n = n || 20;
    if (!kl || kl.length < n + 4) return { top: false, bottom: false, topDate: "", bottomDate: "" };
    var top = false, bottom = false, topDate = "", bottomDate = "";
    for (var i = kl.length - 10; i < kl.length - 1; i++) {
      if (i < n) continue;
      var prior = kl.slice(i - n, i);
      var hi = Math.max.apply(null, prior.map(function (k) { return num(k.high); }));
      var lo = Math.min.apply(null, prior.map(function (k) { return num(k.low); }));
      if (!top && num(kl[i].high) > hi) {
        for (var a = i + 1; a <= Math.min(kl.length - 1, i + 3); a++) {
          if (num(kl[a].close) < hi) { top = true; topDate = String(kl[a].date || "").slice(0, 10); break; }
        }
      }
      if (!bottom && num(kl[i].low) < lo) {
        for (var b = i + 1; b <= Math.min(kl.length - 1, i + 3); b++) {
          if (num(kl[b].close) > lo) { bottom = true; bottomDate = String(kl[b].date || "").slice(0, 10); break; }
        }
      }
    }
    return { top: top, bottom: bottom, topDate: topDate, bottomDate: bottomDate };
  }

  /* 信号 K 质地（布鲁克斯《价格行为交易》）：收盘位置在当根区间的位置，>0.6 视为「收在上半区」 */
  function barQuality(k) {
    if (!k) return NaN;
    var h = num(k.high), l = num(k.low), c = num(k.close);
    if (!isFinite(h) || !isFinite(l) || h <= l) return NaN;
    return (c - l) / (h - l);
  }

  /* ---------- 计划 ---------- */
  function lastLive(d) {
    var all = (d && d.buy_sell_candidates) || [];
    var live = all.filter(function (c) { return c && c.is_current === true; });
    return live.length ? live[live.length - 1] : null;
  }

  function pivotsOf(d) {
    var p = (d && d.pivots) || [];
    return p.filter(function (x) {
      if (!x) return false;
      var zd = isFinite(num(x.ZD)) ? num(x.ZD) : num(x.zd);
      var zg = isFinite(num(x.ZG)) ? num(x.ZG) : num(x.zg);
      if (!isFinite(zd) || !isFinite(zg)) return false;
      if (!isFinite(num(x.ZD))) x.ZD = zd;      /* 兼容两套字段名，只补不覆盖 */
      if (!isFinite(num(x.ZG))) x.ZG = zg;
      return true;
    });
  }

  /* cfg: { equity: 本金, riskPct: 单笔风险百分比, holdQty: 该标的现有持仓股数, unitLimit: 同标的单位上限 } */
  function plan(d, kl, cfg) {
    cfg = cfg || {};
    var equity = num(cfg.equity) > 0 ? cfg.equity : 100000;
    var riskPct = num(cfg.riskPct) > 0 ? cfg.riskPct : 1;
    var holdQty = num(cfg.holdQty) > 0 ? cfg.holdQty : 0;
    var unitLimit = num(cfg.unitLimit) > 0 ? cfg.unitLimit : 4;
    var stopMode = cfg.stopMode === "near" ? "near" : "far";
    if (!kl || kl.length < 30) return null;

    var last = kl[kl.length - 1];
    var close = num(last.close);
    var a14 = atr(kl, 14), n20 = atr(kl, 20);
    var dc20 = donchian(kl, 20), dc55 = donchian(kl, 55);
    var vw = vwap(kl, 20);
    var b2 = twoB(kl, 20);
    var sig = lastLive(d);
    var dir = sig && sig.dir === "空" ? "空" : "多";
    var entry = sig && isFinite(num(sig.price)) ? num(sig.price) : close;

    /* 止损候选：结构位（近 5 根低/高）与 2N。只保留落在价格「正确一侧」的候选：
       多单必须 stop < entry，空单必须 stop > entry。错误一侧的止损等于不设防——
       真实数据里 NVDA、TSLA、600519 的 5 分钟、工行 5 分钟都撞到过，还被判成「优先」。 */
    var recent = kl.slice(-6, -1);
    var struct = dir === "多"
      ? Math.min.apply(null, recent.map(function (k) { return num(k.low); }))
      : Math.max.apply(null, recent.map(function (k) { return num(k.high); }));
    var nStop = isFinite(n20) && n20 > 0 ? entry + (dir === "多" ? -2 * n20 : 2 * n20) : NaN;
    /* 还有一道「噪音闸」：止损离入场不足 0.5N 就等于贴在影线上，一根插针就扫掉。
       真实数据里工行日线结构位 8.32 距现价 0.03（0.5N = 0.07）→ 会把 R 虚高到 17.7 倍，
       这种「高 R」是止损太近骗出来的，不是机会。不足 0.5N 的候选直接弃用并标注。 */
    var floorD = isFinite(n20) && n20 > 0 ? 0.5 * n20 : 0;
    var stopCands = [], stopDropped = "";
    if (isFinite(struct) && ((dir === "多" && struct < entry) || (dir === "空" && struct > entry))) {
      if (Math.abs(entry - struct) >= floorD) stopCands.push({ v: struct, name: "结构位（近 5 根" + (dir === "多" ? "低" : "高") + "）" });
      else stopDropped = "结构位 " + fmt(struct) + " 距入场仅 " + fmt(Math.abs(entry - struct)) + "（< 0.5N " + fmt(floorD) + "），属噪音级，弃用";
    }
    if (isFinite(nStop) && ((dir === "多" && nStop < entry) || (dir === "空" && nStop > entry))) {
      if (Math.abs(entry - nStop) >= floorD) stopCands.push({ v: nStop, name: "2N 止损" });
    }
    var stop = NaN, stopBasis = "", whyNoStop = "";
    if (stopCands.length) {
      /* 两个有效候选时选哪个：v1.60.619 起默认「更远」（海龟原书 2N 优先），
         依据是 79,232 个真实入场点的回测——同一 4N 目标下，更远止损期望 R −0.07，更近 −0.17。 */
      var pick = stopCands.reduce(function (a, b) {
        if (dir === "多") return stopMode === "far" ? (b.v < a.v ? b : a) : (b.v > a.v ? b : a);
        return stopMode === "far" ? (b.v > a.v ? b : a) : (b.v < a.v ? b : a);
      }).v;
      stop = pick;
      stopBasis = stopCands.length === 2
        ? ("结构位与 2N 中更" + (stopMode === "far" ? "远" : "近") + "的一个")
        : stopCands[0].name;
    } else {
      whyNoStop = dir === "多"
        ? "结构位 " + fmt(struct) + " 与 2N 止损 " + fmt(nStop) + " 都在入场价上方，做多没有有效止损"
        : "结构位 " + fmt(struct) + " 与 2N 止损 " + fmt(nStop) + " 都在入场价下方，做空没有有效止损";
    }
    var dist = isFinite(stop) ? Math.abs(entry - stop) : NaN;

    var pv = pivotsOf(d);
    var tCands = [];
    if (pv.length) {
      var lastP = pv[pv.length - 1];
      var edge = dir === "多" ? num(lastP.ZG) : num(lastP.ZD);
      if (isFinite(edge) && ((dir === "多" && edge > entry) || (dir === "空" && edge < entry))) {
        tCands.push({ v: edge, name: "最近中枢" + (dir === "多" ? "上沿" : "下沿") });
      }
    }
    var dcEdge = dir === "多" ? dc20.hi : dc20.lo;
    if (isFinite(dcEdge) && ((dir === "多" && dcEdge > entry) || (dir === "空" && dcEdge < entry))) {
      tCands.push({ v: dcEdge, name: "唐奇安20 " + (dir === "多" ? "上轨" : "下轨") });
    }
    var target = NaN, targetBasis = "", whyNoTarget = "";
    if (tCands.length) {
      target = tCands.reduce(function (a, b) { return dir === "多" ? (b.v < a.v ? b : a) : (b.v > a.v ? b : a); }).v;
      targetBasis = tCands.length === 2
        ? (tCands[0].v === target ? tCands[0].name : tCands[1].name)
        : tCands[0].name;
    } else {
      whyNoTarget = dir === "多"
        ? "现价上方既没有中枢上沿、也没有唐奇安20 上轨 → 目标无处可测"
        : "现价下方既没有中枢下沿、也没有唐奇安20 下轨 → 目标无处可测";
    }
    var pR = (pv.length ? pv[pv.length - 1] : null);
    var reward = isFinite(target) ? Math.abs(target - entry) : NaN;
    var R = dist > 0 && isFinite(reward) ? reward / dist : NaN;
    var shares = dist > 0 ? Math.floor(equity * riskPct / 100 / dist) : NaN;
    var riskCash = dist * (isFinite(shares) ? shares : 0);

    /* 组合层（海龟的单位制）：1 单位 = 本金 × 1% ÷ 每股价差；同标的默认上限 4 单位。
       下单后单位数 = (现有持仓 + 本次建议股数) ÷ 1 单位股数。 */
    var unitShares = dist > 0 ? Math.floor(equity * 0.01 / dist) : NaN;
    var afterQty = (isFinite(shares) ? shares : 0) + holdQty;
    var units = (isFinite(unitShares) && unitShares > 0) ? afterQty / unitShares : NaN;
    var maxQty = isFinite(unitShares) ? Math.max(0, Math.floor(unitShares * unitLimit) - holdQty) : NaN;
    var exposure = isFinite(close) ? afterQty * close / equity : NaN;
    var brk20 = breakout(kl, 20), brk55 = breakout(kl, 55);
    var volR = volRatio(kl, 20);

    var grade = !isFinite(stop) ? "不做" : (!isFinite(R) ? "不做" : (R >= 3 ? "优先" : (R >= 2 ? "可做" : "不做")));
    var notes = [];
    if (!isFinite(stop)) notes.push("没有有效止损：" + whyNoStop + " → 这一笔不给股数、不给单位");
    else if (!isFinite(target)) notes.push("没有可测目标：" + whyNoTarget + " → R 无法计算，判不做");
    else notes.push("止损取" + stopBasis + "；目标取" + targetBasis);
    if (stopDropped) notes.push(stopDropped + " → 已改用 " + (stopBasis || "更远的止损"));
    if (b2.top && dir === "多") notes.push("顶部 2B 已成立（" + (b2.topDate || "近期") + "）→ 多单降一档，等重回前高之上再做");
    if (b2.bottom && dir === "空") notes.push("底部 2B 已成立（" + (b2.bottomDate || "近期") + "）→ 空单降一档");
    if (isFinite(vw) && dir === "多" && close < vw) notes.push("现价在 VWAP20 之下（" + vw.toFixed(2) + "）→ 逆势，降一档");
    if (isFinite(vw) && dir === "空" && close > vw) notes.push("现价在 VWAP20 之上（" + vw.toFixed(2) + "）→ 逆势，降一档");
    /* 突破 + 量确认（海龟入场 + 爱德华兹/迈吉的量确认） */
    if (dir === "多" && !brk20.up) notes.push("尚未创 20 日新高（唐奇安上轨 " + fmt2(brk20.hi) + "）→ 这是回踩单，不是突破单");
    if (dir === "空" && !brk20.dn) notes.push("尚未创 20 日新低（唐奇安下轨 " + fmt2(brk20.lo) + "）→ 这是反抽单，不是突破单");
    if (isFinite(volR) && brk20.fresh && volR < 1.0) notes.push("突破当根缩量（量比 " + volR.toFixed(2) + " <1.0）→ 按量确认规则降一档");
    if (isFinite(volR) && brk20.fresh && volR >= 1.5) notes.push("突破放量确认（量比 " + volR.toFixed(2) + " ≥1.5）");
    /* 单位上限（海龟同标的 4 单位） */
    if (isFinite(units) && units > unitLimit) notes.push("下单后 " + units.toFixed(2) + " 单位，超过同标的 " + unitLimit + " 单位上限 → 本次最多 " + (isFinite(maxQty) ? maxQty : "—") + " 股（不是预测更差，是仓位纪律）");
    if (!sig) notes.push("本轮没有活信号，本计划只是按现价做的演练，不能当买入依据");

    return {
      dir: dir, entry: entry, stop: stop, dist: dist, target: target, R: R,
      shares: shares, riskCash: riskCash, equity: equity, riskPct: riskPct,
      atr14: a14, n20: n20, dc20: dc20, dc55: dc55, vwap20: vw, twoB: b2,
      grade: grade, notes: notes, hasSig: !!sig, sigType: sig ? sig.type : "",
      close: close, date: String(last.date || "").slice(0, 10),
      barQ: barQuality(last),
      holdQty: holdQty, unitShares: unitShares, units: units, unitLimit: unitLimit,
      maxQty: maxQty, exposure: exposure, brk20: brk20, brk55: brk55, volR: volR,
      stopValid: isFinite(stop), targetValid: isFinite(target), stopBasis: stopBasis,
      targetBasis: targetBasis, whyNoStop: whyNoStop, whyNoTarget: whyNoTarget, pivotTarget: pR,
      stopFloor: floorD, stopDropped: stopDropped, stopMode: stopMode
    };
  }

  /* ---------- 卡面 ---------- */
  function fmt(x, d) { return isFinite(x) ? x.toFixed(d === undefined ? 2 : d) : "—"; }
  function fmt2(x) { return isFinite(x) ? x.toFixed(2) : "—"; }
  function esc(s) {
    return String(s === undefined || s === null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function clsOf(g) {
    if (g === "优先") return "#0b6b38";
    if (g === "可做") return "#8a6d00";
    return "#8e0000";
  }

  /* ---------- 参数（本金 / 单笔风险）：可编辑，存本机 -------------------------- */
  var CFG_KEY = "chan_risk_cfg_v1";
  var CFG_DEF = { equity: 100000, riskPct: 1, unitLimit: 4, stopMode: "far" };
  function clampCfg(c) {
    c = c || {};
    var eq = num(c.equity); eq = isFinite(eq) ? Math.min(5000000, Math.max(10000, eq)) : CFG_DEF.equity;
    var rk = num(c.riskPct); rk = isFinite(rk) ? Math.min(3, Math.max(0.5, rk)) : CFG_DEF.riskPct;
    var ul = num(c.unitLimit); ul = isFinite(ul) ? Math.min(12, Math.max(1, ul)) : CFG_DEF.unitLimit;
    var sm = c.stopMode === "near" ? "near" : "far";
    return { equity: eq, riskPct: rk, unitLimit: ul, stopMode: sm };
  }
  function cfgLoad() {
    var o = null;
    try { if (typeof localStorage !== "undefined") o = JSON.parse(localStorage.getItem(CFG_KEY) || "null"); } catch (e) { o = null; }
    return clampCfg(o);
  }
  function cfgSave(c) {
    try { if (typeof localStorage !== "undefined") localStorage.setItem(CFG_KEY, JSON.stringify(clampCfg(c))); } catch (e) {}
  }

  /* 持仓里的代码可能带 sh/sz/bj 前缀、港股可能少一位 0 —— 统一成可比键 */
  function codeKey(c) {
    return String(c === undefined || c === null ? "" : c)
      .replace(/^(sh|sz|bj|hk|us)/i, "").toUpperCase().replace(/[^0-9A-Z]/g, "");
  }
  function sameCode(a, b) {
    var x = codeKey(a), y = codeKey(b);
    if (!x || !y) return false;
    if (x === y) return true;
    return x.replace(/^0+/, "") === y.replace(/^0+/, "") && x.replace(/^0+/, "") !== "";
  }
  function holdQtyOf(trades, code) {
    if (!trades || !trades.length) return 0;
    var q = 0;
    trades.forEach(function (t) {
      if (!t || t.closed) return;
      if (!sameCode(t.code, code)) return;
      var n = num(t.qty); if (isFinite(n) && n > 0) q += n;
    });
    return q;
  }

  /* 该标的未平仓批次（按成本分行）：持仓页允许同一只票分多批登记，成本不同但同属一个标的 */
  function lotsOf(trades, code) {
    if (!trades || !trades.length) return [];
    var out = [];
    trades.forEach(function (t) {
      if (!t || t.closed) return;
      if (!sameCode(t.code, code)) return;
      var n = num(t.qty), px = num(t.price);
      if (isFinite(n) && n > 0) out.push({ code: t.code, qty: n, price: isFinite(px) ? px : NaN, stop: num(t.stop) });
    });
    return out;
  }

  /* 市场分组：美股 us* / 港股 hk* / A 股 6 位数字 / 其他 */
  function marketOf(code) {
    var c = String(code === undefined || code === null ? "" : code);
    if (/^us/i.test(c)) return "美股";
    if (/^hk/i.test(c)) return "港股";
    if (/^(sh|sz|bj)/i.test(c) || /^[0-9]{6}$/.test(c.replace(/[^0-9]/g, "")) && /^[0-9]/.test(c)) return "A股";
    return "其他";
  }

  /* 组合层（海龟的四层上限）：单标的 4 / 同市场 6 / 同方向（多头）12。
     单位只能用「每股价差」折算：有登记止损就用 |成本−止损|；没有止损的持仓无法折算，
     一律计入 unknown 并在卡面写「未计入，不等于没风险」，不拿假数补。 */
  function portfolio(trades, cfg) {
    cfg = clampCfg(cfg);
    var rows = [], unknown = [], sumUnits = 0, byMkt = {}, sumCost = 0, sumQty = 0;
    (trades || []).forEach(function (t) {
      if (!t || t.closed) return;
      var qty = num(t.qty), px = num(t.price), stop = num(t.stop);
      if (!isFinite(qty) || qty <= 0) return;
      var dist = (isFinite(px) && isFinite(stop) && px > stop) ? px - stop : NaN;
      var mkt = marketOf(t.code);
      var cost = isFinite(px) ? qty * px : 0;
      sumCost += cost; sumQty += 1;
      if (!isFinite(dist) || dist <= 0) {
        unknown.push({ code: t.code, name: t.name || t.code, qty: qty, stop: isFinite(stop) ? stop : null });
        return;
      }
      var unitShares = Math.floor(cfg.equity * 0.01 / dist);
      var units = unitShares > 0 ? qty / unitShares : NaN;
      sumUnits += isFinite(units) ? units : 0;
      byMkt[mkt] = (byMkt[mkt] || 0) + (isFinite(units) ? units : 0);
      rows.push({
        code: t.code, name: t.name || t.code, qty: qty, price: isFinite(px) ? px : NaN,
        stop: isFinite(stop) ? stop : NaN, dist: dist, unitShares: unitShares, units: units,
        cost: cost, market: mkt
      });
    });
    var caps = { single: cfg.unitLimit, market: 6, total: 12 };
    var over = [];
    rows.forEach(function (r) { if (r.units > caps.single) over.push(r.code + " 单标的 " + fmt(r.units, 2) + " 单位 > " + caps.single); });
    Object.keys(byMkt).forEach(function (k) { if (byMkt[k] > caps.market) over.push(k + " " + fmt(byMkt[k], 2) + " 单位 > 同市场 " + caps.market); });
    if (sumUnits > caps.total) over.push("合计 " + fmt(sumUnits, 2) + " 单位 > 同方向 " + caps.total);
    return { rows: rows, unknown: unknown, sumUnits: sumUnits, byMarket: byMkt, caps: caps, over: over, sumCost: sumCost, nOpen: sumQty };
  }

  RISK.atr = atr; RISK.donchian = donchian; RISK.vwap = vwap; RISK.twoB = twoB;
  RISK.barQuality = barQuality; RISK.plan = plan;
  RISK.breakout = breakout; RISK.volRatio = volRatio;
  RISK.cfgLoad = cfgLoad; RISK.cfgSave = cfgSave; RISK.sameCode = sameCode;
  RISK.lotsOf = lotsOf; RISK.marketOf = marketOf; RISK.portfolio = portfolio;

  /* 卡面主体：可被 rerender 单独重绘（不含外层 card 壳） */
  function bodyHtml(p, port, lots, bd) {
    port = port || { rows: [], unknown: [], sumUnits: 0, byMarket: {}, caps: { single: p.unitLimit, market: 6, total: 12 }, over: [] };
    bd = bd || {};
    lots = lots || [];
    var h = '<h2>风控 · 仓位（30 本书单变成可算的判据）</h2>';

    h += '<div style="font-size:10px;color:#5f6368;line-height:1.7;margin-bottom:6px">'
      + '<b>这一层只回答三件事</b>：这个信号值不值得下单、下多少、错了在哪走。它<b>不新增买卖点</b>，'
      + '买卖点仍由缠论结构决定（上方候选卡）。数字全部取自本次真实 K 线（至 ' + esc(p.date) + '），不猜。</div>';

    /* 参数行：本金 / 单笔风险 / 同标的单位上限，可改，改完立即重算 */
    h += '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;font-size:10.5px;margin-bottom:6px;'
      + 'background:#f7f9fc;border:1px solid #e3e9f2;border-radius:6px;padding:5px 7px">'
      + '<label style="display:flex;align-items:center;gap:3px;flex:0 0 auto">本金<input type="number" inputmode="decimal" min="10000" max="5000000" step="1000"'
      + ' value="' + fmt(p.equity, 0) + '" data-rk="equity" onchange="RISK.setCfg(this)"'
      + ' style="width:74px;max-width:74px;flex:0 0 74px;box-sizing:border-box;font-size:11px;padding:1px 4px;border:1px solid #cbd5e1;border-radius:4px"></label>'
      + '<label style="display:flex;align-items:center;gap:3px;flex:0 0 auto">风险<input type="number" inputmode="decimal" min="0.5" max="3" step="0.5"'
      + ' value="' + p.riskPct + '" data-rk="risk" onchange="RISK.setCfg(this)"'
      + ' style="width:44px;max-width:44px;flex:0 0 44px;box-sizing:border-box;font-size:11px;padding:1px 4px;border:1px solid #cbd5e1;border-radius:4px">%</label>'
      + '<label style="display:flex;align-items:center;gap:3px;flex:0 0 auto">单位上限<input type="number" inputmode="numeric" min="1" max="12" step="1"'
      + ' value="' + p.unitLimit + '" data-rk="unit" onchange="RISK.setCfg(this)"'
      + ' style="width:38px;max-width:38px;flex:0 0 38px;box-sizing:border-box;font-size:11px;padding:1px 4px;border:1px solid #cbd5e1;border-radius:4px"></label>'
      + '<span style="color:#8a94a6;font-size:9.5px;flex:1 1 100%">改完即时重算（本金 1万–500万、风险 0.5–3%）</span>'
      + '<span style="flex:1 1 100%;display:flex;align-items:center;gap:5px;font-size:10px;color:#5f6368">止损口径'
      + '<button type="button" onclick="RISK.setStopMode(\'far\')" style="font-size:10px;padding:1px 7px;border-radius:9px;white-space:nowrap;flex:0 0 auto;line-height:1.6;border:1px solid '
      + (p.stopMode === "far" ? "#1a56a0;background:#e8f0fb;color:#1a56a0" : "#cbd5e1;background:#fff;color:#5f6368") + '">更远（默认）</button>'
      + '<button type="button" onclick="RISK.setStopMode(\'near\')" style="font-size:10px;padding:1px 7px;border-radius:9px;white-space:nowrap;flex:0 0 auto;line-height:1.6;border:1px solid '
      + (p.stopMode === "near" ? "#1a56a0;background:#e8f0fb;color:#1a56a0" : "#cbd5e1;background:#fff;color:#5f6368") + '">更近</button>'
      + '<span style="color:#8a94a6">（79,232 个真实入场点：更远期望 R −0.07 / 更近 −0.17，同一 4N 目标）</span></span>'
      + '</div>';

    /* 第一行：环境量 */
    h += '<div style="display:flex;flex-wrap:wrap;gap:6px;font-size:10.5px;line-height:1.8;margin-bottom:6px">'
      + '<span style="flex:1 1 45%"><b>ATR14（威尔德）</b> ' + fmt(p.atr14, 3) + '</span>'
      + '<span style="flex:1 1 45%"><b>N20（海龟）</b> ' + fmt(p.n20, 3) + '（2N 止损 ' + fmt(2 * p.n20, 2) + '）</span>'
      + '<span style="flex:1 1 45%"><b>唐奇安20</b> ' + fmt(p.dc20.lo) + ' ~ ' + fmt(p.dc20.hi) + '</span>'
      + '<span style="flex:1 1 45%"><b>唐奇安55</b> ' + fmt(p.dc55.lo) + ' ~ ' + fmt(p.dc55.hi) + '</span>'
      + '<span style="flex:1 1 45%"><b>VWAP20</b> ' + fmt(p.vwap20) + '</span>'
      + '<span style="flex:1 1 45%"><b>2B</b> ' + (p.twoB.top ? '顶部已成立 ' + esc(p.twoB.topDate) : '顶部未现')
      + (p.twoB.bottom ? ' · 底部已成立 ' + esc(p.twoB.bottomDate) : ' · 底部未现') + '</span>'
      + '<span style="flex:1 1 45%"><b>20 日突破</b> '
      + (p.brk20.up ? '<b style="color:#c62828">向上' + (p.brk20.fresh ? '（当根）' : '') + '</b>' : '未破上轨')
      + ' / ' + (p.brk20.dn ? '<b style="color:#0b6b38">向下' + (p.brk20.fresh ? '（当根）' : '') + '</b>' : '未破下轨') + '</span>'
      + '<span style="flex:1 1 45%"><b>55 日突破</b> ' + (p.brk55.up ? '向上' : (p.brk55.dn ? '向下' : '在通道内')) + '</span>'
      + '<span style="flex:1 1 45%"><b>量比20</b> ' + fmt(p.volR, 2)
      + (isFinite(p.volR) ? (p.volR >= 1.5 ? '（放量）' : (p.volR < 1.0 ? '（缩量）' : '（平量）')) : '') + '</span>'
      + '</div>';

    /* 笔级轨道（吸收自 chanlun-engine guidao.rs）：只做参考，不进判定
       v617：锚点被收盘穿越后标 brokenBar；失效锚点不再给「上移止损」建议 */
    if (bd.up || bd.down) {
      var brk = function (a, d) { return a && a.brokenBar !== null && a.brokenBar !== undefined
        ? ' · <span style="color:#c62828">已于 ' + esc(d || '—') + ' ' + (a === bd.up ? '突破' : '跌破') + '</span>' : ''; };
      var upTxt = bd.up ? (fmt(bd.up.value) + '（' + esc(bd.upDate || '—') + ' · ' + esc(bd.up.kind) + '）' + brk(bd.up, bd.upBrokenDate)) : '无锚点';
      var dnTxt = bd.down ? (fmt(bd.down.value) + '（' + esc(bd.downDate || '—') + ' · ' + esc(bd.down.kind) + '）' + brk(bd.down, bd.downBrokenDate)) : '无锚点';
      h += '<div style="font-size:10.5px;color:#3c4043;line-height:1.8;margin:0 0 6px">'
        + '<b>笔级轨道</b> 上沿 ' + upTxt + ' · 下沿 ' + dnTxt
        + '<span style="color:#8a94a6">（口径照抄 chanlun-engine guidao.rs：三冲不过/三探不破/1.618；只取笔级，本引擎没有大段，不做段级轨道）</span>';
      if (bd.upDead) {
        h += '<br><span style="color:#c62828">上沿 ' + fmt(bd.up.value) + ' 已于 ' + esc(bd.upBrokenDate || '—') + ' 被突破，之后没有新锚点：该压力位失效，不再当作压力</span>';
      } else if (bd.up && isFinite(bd.close) && bd.close > bd.up.value) {
        h += '<br><span style="color:#c62828">收盘 ' + fmt(bd.close) + ' 在上沿之上：该压力位已被突破，轨道仍停在最后锚点，不追价</span>';
      }
      if (bd.downDead) {
        h += '<br><span style="color:#0b6b38">下沿 ' + fmt(bd.down.value) + ' 已于 ' + esc(bd.downBrokenDate || '—') + ' 被收盘跌破，之后没有新锚点：该支撑失效，不再当作支撑</span>';
      } else if (bd.down && isFinite(bd.close) && bd.close < bd.down.value) {
        h += '<br><span style="color:#0b6b38">收盘 ' + fmt(bd.close) + ' 在下沿之下：该支撑位已被跌破，轨道仍停在最后锚点</span>';
      }
      if (bd.trail) h += '<br>' + bd.trail;
      h += '</div>';
    }

    /* 第二行：计划表（用 flex，不用 table——app.css 把移动端表格 td 排成整行块） */
    var cols = ["方向", "入场", "止损", "目标", "R 倍数", "建议股数"];
    var vals = [
      '<b style="color:' + (p.dir === "多" ? "#c62828" : "#0b6b38") + '">' + (p.dir === "多" ? '做多' : '做空') + '</b>'
        + '<br><span style="font-size:8.5px;color:#8a94a6">' + (p.hasSig ? esc(p.sigType) : '演练') + '</span>',
      fmt(p.entry), fmt(p.stop), fmt(p.target), '<b>' + fmt(p.R, 2) + '</b>',
      (isFinite(p.shares) ? p.shares + ' 股' : '—')
    ];
    h += '<div style="display:flex;font-size:9.5px;color:#5f6368;text-align:center;padding:3px 0;border-bottom:1px dashed #e0e0e0">'
      + '<span style="flex:1.2 1 0;min-width:0">' + cols[0] + '</span>'
      + cols.slice(1).map(function (c) { return '<span style="flex:1 1 0;min-width:0">' + c + '</span>'; }).join("") + '</div>'
      + '<div style="display:flex;font-size:12px;text-align:center;padding:4px 0;align-items:center">'
      + '<span style="flex:1.2 1 0;min-width:0;line-height:1.25">' + vals[0] + '</span>'
      + vals.slice(1).map(function (v) { return '<span style="flex:1 1 0;min-width:0">' + v + '</span>'; }).join("") + '</div>';

    /* 第三行：持仓 / 单位 / 敞口（海龟单位制 + 组合纪律） */
    var uCols = ["现有持仓", "下单后", "单位数（上限 " + p.unitLimit + "）", "占本金"];
    var limitHit = isFinite(p.units) && p.units > p.unitLimit;
    var uVals = [
      (p.holdQty > 0 ? p.holdQty + ' 股' : '无'),
      ((p.holdQty + (isFinite(p.shares) ? p.shares : 0)) + ' 股'),
      '<b style="color:' + (limitHit ? "#8e0000" : "#0b6b38") + '">' + fmt(p.units, 2) + '</b>',
      (isFinite(p.exposure) ? pctF(p.exposure) : '—')
    ];
    h += '<div style="display:flex;font-size:9.5px;color:#5f6368;text-align:center;padding:3px 0;margin-top:2px;border-bottom:1px dashed #e0e0e0">'
      + uCols.map(function (c) { return '<span style="flex:1 1 0;min-width:0">' + esc(c) + '</span>'; }).join("") + '</div>'
      + '<div style="display:flex;font-size:12px;text-align:center;padding:4px 0 2px">'
      + uVals.map(function (v) { return '<span style="flex:1 1 0;min-width:0">' + v + '</span>'; }).join("") + '</div>';

    /* 批次成本：同一只票分多批登记时，按成本分行列出（成本差异不改单位数，但决定先卖哪批） */
    if (lots.length) {
      h += '<div style="font-size:9.5px;color:#5f6368;line-height:1.7;margin:1px 0 2px">'
        + '<b>持仓批次</b> ' + lots.slice(0, 4).map(function (x) {
            return (isFinite(x.price) ? fmt(x.price) : '—') + ' × ' + x.qty + ' 股';
          }).join(' · ')
        + (lots.length > 4 ? ' · 另 ' + (lots.length - 4) + ' 批' : '')
        + ' <span style="color:#8a94a6">（成本只影响先卖哪批，不影响单位数）</span></div>';
    }

    /* 组合层：单标的 4 / 同市场 6 / 同方向 12（海龟四层上限里的三层，单位用登记止损折算） */
    h += '<div style="margin-top:6px;padding:5px 7px;background:#fbfcfe;border:1px dashed #dbe3ee;border-radius:6px">'
      + '<div style="font-size:10.5px;color:#1a56a0"><b>组合层</b>（单标的 ≤' + port.caps.single
      + ' · 同市场 ≤' + port.caps.market + ' · 同方向 ≤' + port.caps.total + ' 单位）</div>';
    if (port.rows.length) {
      h += '<div style="display:flex;font-size:9px;color:#8a94a6;text-align:center;padding:2px 0;border-bottom:1px dashed #e2e8f2">'
        + ['标的', '股数', '每股价差', '单位', '市场'].map(function (c, i) {
            return '<span style="flex:' + (i === 0 ? '1.4' : '1') + ' 1 0;min-width:0">' + c + '</span>';
          }).join("") + '</div>';
      port.rows.forEach(function (r) {
        h += '<div style="display:flex;font-size:10px;text-align:center;padding:2px 0">'
          + '<span style="flex:1.4 1 0;min-width:0;text-align:left">' + esc(r.code) + '</span>'
          + '<span style="flex:1 1 0;min-width:0">' + r.qty + '</span>'
          + '<span style="flex:1 1 0;min-width:0">' + fmt(r.dist) + '</span>'
          + '<span style="flex:1 1 0;min-width:0"><b style="color:' + (r.units > port.caps.single ? '#8e0000' : '#0b6b38') + '">'
          + fmt(r.units, 2) + '</b></span>'
          + '<span style="flex:1 1 0;min-width:0">' + esc(r.market) + '</span></div>';
      });
    }
    h += '<div style="font-size:10px;color:#37474f;line-height:1.7">合计 <b>' + fmt(port.sumUnits, 2) + '</b> 单位'
      + (Object.keys(port.byMarket).length ? '（' + Object.keys(port.byMarket).map(function (k) {
          return k + ' ' + fmt(port.byMarket[k], 2);
        }).join(' · ') + '）' : '')
      + (port.unknown.length ? '<span style="color:#8a6d00">（另有 ' + port.unknown.length + ' 笔未折算，真实敞口比这个数更大）</span>' : '')
      + '</div>';
    if (port.unknown.length) {
      h += '<div style="font-size:9.5px;color:#8a6d00;line-height:1.6">'
        + port.unknown.length + ' 笔未登记止损，未折算单位：' + port.unknown.map(function (x) { return esc(x.code); }).join('、')
        + '<span style="color:#8a94a6">（未计入 ≠ 没风险，登记止损后自动进组合层）</span></div>';
      /* 补止损入口：只写用户点「存」的那一笔；当前标的一笔可用本卡算出的结构止损一键采用 */
      h += '<div style="margin-top:3px;font-size:9.5px;color:#37474f;line-height:1.9">'
        + '<b>补止损</b>（填了立刻进组合层；做多要求止损 &lt; 成本）：'
        + port.unknown.map(function (x) {
            var sug = sameCode(x.code, RISK._curCode) && isFinite(RISK._curStop) ? RISK._curStop : NaN;
            return '<div style="display:flex;align-items:center;gap:4px;flex-wrap:wrap;margin-top:2px">'
              + '<span style="min-width:104px">' + esc(x.code) + ' × ' + x.qty + ' 股</span>'
              + (isFinite(sug) ? '<span style="color:#8a94a6">建议 ' + fmt(sug) + '</span>' : '')
              + '<input type="number" inputmode="decimal" step="0.01" min="0" data-rkstop="' + esc(x.code) + '"'
              + ' placeholder="' + (isFinite(sug) ? fmt(sug) : '止损价') + '"'
              + (isFinite(sug) ? ' value="' + sug + '"' : '')
              + ' style="width:66px;max-width:66px;flex:0 0 66px;box-sizing:border-box;font-size:11px;padding:1px 4px;border:1px solid #cbd5e1;border-radius:4px">'
              + '<span onclick="RISK.saveStop(\'' + esc(x.code) + '\')"'
              + ' style="cursor:pointer;color:#1a56a0;border:1px solid #cddff5;background:#f7fbff;border-radius:5px;padding:0 6px">存</span>'
              + '</div>';
          }).join("")
        + '</div>';
    }
    if (port.over.length) {
      h += '<div style="font-size:10px;color:#8e0000;line-height:1.7">超限：' + esc(port.over.join('；')) + '</div>';
    } else if (port.rows.length) {
      h += '<div style="font-size:10px;color:#0b6b38;line-height:1.7">未触上限（按登记止损折算，不含未登记止损的仓）</div>';
    }
    if (RISK._stopMsg) {
      h += '<div style="font-size:10px;line-height:1.6;color:' + (/^已/.test(RISK._stopMsg) ? '#0b6b38' : '#8e0000') + '">'
        + esc(RISK._stopMsg) + '</div>';
    }
    h += '</div>';

    h += '<div style="font-size:10px;color:#5f6368;line-height:1.8;margin:4px 0 6px">'
      + '止损='
      + (isFinite(p.stop)
          ? (p.stopBasis.indexOf("结构位") >= 0 ? '<b>结构位</b>' : '<b>2N</b>') + '（' + esc(p.stopBasis) + '），止损优先于一切'
          : '<b style="color:#8e0000">无有效止损</b>')
      + '；目标=' + (isFinite(p.target) ? esc(p.targetBasis) : '<b style="color:#8e0000">无处可测</b>')
      + '。按本金 <b>' + fmt(p.equity, 0) + '</b>、单笔风险 <b>' + p.riskPct
      + '%</b> 算，这一笔最大亏损约 <b>' + fmt(p.riskCash, 0) + '</b>；'
      + '1 单位 = 本金 1% ÷ 每股价差 = ' + (isFinite(p.unitShares) ? p.unitShares + ' 股' : '—') + '。</div>';

    h += '<div style="font-size:12px;line-height:1.9"><b style="color:' + clsOf(p.grade) + '">判定：' + esc(p.grade) + '</b>'
      + '（R≥3 优先 · 2≤R&lt;3 可做 · R&lt;2 不做；这是施瓦格/海龟/道格拉斯三处一致的风控门槛，不是预测涨幅）</div>';

    p.notes.forEach(function (n) {
      h += '<div style="font-size:10px;color:#8a6d00;line-height:1.7">· ' + esc(n) + '</div>';
    });

    h += '<div style="font-size:10px;color:#5f6368;line-height:1.7;margin-top:5px">'
      + '<b>纪律三条</b>（道格拉斯《交易心理分析》+《自律的交易者》）：'
      + '①单笔风险固定 1–2%，连续 3 笔亏损当轮减半；'
      + '②至少 20 笔同规则样本才评估系统好坏，单笔输赢不做归因；'
      + '③止损价进场后不移动，只上移不下移。</div>';

    /* 书单出处：折叠，避免把 30 本全摊在卡面 */
    h += '<details style="margin-top:6px"><summary style="font-size:10px;color:#1a56a0;cursor:pointer">'
      + '书单依据（30 本 · 哪几条变成了上面的数字）</summary>'
      + '<div style="font-size:10px;color:#444;line-height:1.8;margin-top:4px">'
      + RISK.bookListHtml() + '</div></details>';

    return h;
  }

  /* 轨道 → 卡面数据。trail 只在「有多单未平仓、下沿在现价之下」时给一句移动止损参考：
     不下单、不改 plan，也不覆盖用户已填的止损。 */
  function bandInfo(d, kl, lots) {
    var b = (d && d.bands) || {};
    var last = kl && kl.length ? kl[kl.length - 1] : null;
    var bar = kl && kl.length ? kl.length - 1 : 0;
    var out = { up: b.lastUp || null, down: b.lastDown || null, close: last ? last.close : NaN };
    out.upDate = out.up && kl && kl[out.up.bar] ? kl[out.up.bar].date : null;
    out.downDate = out.down && kl && kl[out.down.bar] ? kl[out.down.bar].date : null;
    /* 失效标记（617）：锚点形成后收盘第一次穿越 → brokenBar；有效阶梯线只认未穿越的锚点 */
    var live = (typeof bandLive === "function") ? bandLive : null;
    out.liveUp = live ? live(b, "up", bar) : null;
    out.liveDown = live ? live(b, "down", bar) : null;
    out.upBroken = !!(out.up && out.up.brokenBar !== null && out.up.brokenBar !== undefined);
    out.downBroken = !!(out.down && out.down.brokenBar !== null && out.down.brokenBar !== undefined);
    out.upBrokenDate = out.upBroken && kl && kl[out.up.brokenBar] ? kl[out.up.brokenBar].date : null;
    out.downBrokenDate = out.downBroken && kl && kl[out.down.brokenBar] ? kl[out.down.brokenBar].date : null;
    out.upDead = !!(out.up && out.upBroken && !out.liveUp);
    out.downDead = !!(out.down && out.downBroken && !out.liveDown);
    try {
      var open = (lots || []).filter(function (l) { return l && l.qty > 0 && !l.closed; });
      if (!open.length) return out;
      var worst = null;
      open.forEach(function (l) {
        var st = isFinite(l.stop) ? l.stop : -Infinity;
        if (worst === null || st < worst) worst = st;
      });
      var cost = null;
      open.forEach(function (l) { if (isFinite(l.price) && (cost === null || l.price < cost)) cost = l.price; });
      /* 只用「最新下沿」：它未被收盘跌破才算有效支撑；已跌破则明确拒绝上移，
         不回退到更早、更低的锚点（那不是上移，是把止损往下挪） */
      if (out.down && !out.downBroken && isFinite(out.close) && out.down.value < out.close) {
        var a = out.down;
        var aDate = out.downDate;
        var aboveCost = (cost !== null && a.value > cost);
        out.trail = (worst === -Infinity || a.value > worst)
          ? ('持仓止损参考：可上移至下沿 <b>' + fmt(a.value) + '</b>（' + esc(aDate || '—') + ' 的锚点，尚未被收盘跌破；只上移不下移'
              + (aboveCost ? '；已高于成本 ' + fmt(cost) + '，属锁盈移损' : (cost !== null ? '；仍低于成本 ' + fmt(cost) : '')) + '）')
          : ('持仓止损 ' + fmt(worst) + ' 已高于下沿 ' + fmt(a.value) + '，不下移');
      } else if (out.down && out.downBroken) {
        out.trail = ('持仓止损参考：下沿 <b>' + fmt(out.down.value) + '</b> 已于 ' + esc(out.downBrokenDate || '—')
          + ' 被收盘跌破，该支撑失效，不作上移参考（原止损保持不变，或按 2N 口径）');
      }
    } catch (e) { out.trail = ""; }
    return out;
  }

  function pctF(x) { return isFinite(x) ? (x * 100).toFixed(1) + '%' : '—'; }

  RISK.cardHtml = function (d, kl, meta, opt) {
    var cfg = cfgLoad();
    opt = opt || {};
    var code = opt.code || (meta && meta.code) || "";
    var trades = opt.trades || [];
    var hold = holdQtyOf(trades, code);
    var p;
    try { p = plan(d, kl, { equity: cfg.equity, riskPct: cfg.riskPct, holdQty: hold, unitLimit: cfg.unitLimit, stopMode: cfg.stopMode }); }
    catch (e) { return ""; }
    if (!p) return "";
    RISK._ctx = { d: d, kl: kl, meta: meta, code: code, trades: trades };
    RISK._io = opt.io || RISK._io || null;
    RISK._curCode = code;
    RISK._curStop = isFinite(p.stop) ? p.stop : NaN;
    RISK._stopMsg = "";
    var port = portfolio(trades, cfg), lots = lotsOf(trades, code);
    return '<div class="card" id="rkCard">' + bodyHtml(p, port, lots, bandInfo(d, kl, lots)) + '</div>';
  };

  /* 输入框改完：存参数 → 用同一份 K 线与持仓重绘整卡 */
  RISK.setStopMode = function (mode) {
    var c = cfgLoad();
    c.stopMode = mode === "near" ? "near" : "far";
    cfgSave(c);
    RISK.rerender();
  };

  RISK.setCfg = function (el) {
    if (!el || !RISK._ctx) return;
    var c = cfgLoad();
    var k = el.getAttribute("data-rk"), v = num(parseFloat(el.value));
    if (k === "equity" && isFinite(v)) c.equity = v;
    if (k === "risk" && isFinite(v)) c.riskPct = v;
    if (k === "unit" && isFinite(v)) c.unitLimit = v;
    c = clampCfg(c); cfgSave(c);
    RISK.rerender();
  };

  /* 补止损：把用户点「存」的那一笔写回持仓页同一份登记（chan_rv_trade_v1），
     只改「同标的、未平仓、原先没有止损」的记录，不动已平仓也不改成本/股数。 */
  RISK.saveStop = function (code) {
    /* 失败时也要重绘一次：不然提示只存在内存里，用户看不到为什么没写进去 */
    function fail(msg) { RISK._stopMsg = msg; RISK.rerender(); return false; }
    RISK._stopMsg = "";
    var el = null;
    try { el = document.querySelector('[data-rkstop="' + String(code).replace(/"/g, "") + '"]'); } catch (e) { el = null; }
    if (!el) return fail("找不到输入框，重开本卡再试");
    var v = parseFloat(el.value);
    var io = RISK._io;
    if (!io || typeof io.load !== "function" || typeof io.store !== "function") {
      return fail("持仓存储不可用（需要在应用内打开本卡）");
    }
    var list = io.load() || [];
    var target = list.filter(function (t) { return t && !t.closed && sameCode(t.code, code); });
    if (!target.length) return fail("这只票没有未平仓记录");
    var minCost = Math.min.apply(null, target.map(function (t) { return num(t.price); }));
    if (!isFinite(v) || v <= 0) return fail("止损价要填正数");
    if (isFinite(minCost) && v >= minCost) {
      return fail("做多止损必须低于成本（该批最低成本 " + fmt(minCost) + "）");
    }
    var n = 0;
    list.forEach(function (t) {
      if (!t || t.closed) return;
      if (!sameCode(t.code, code)) return;
      var s = num(t.stop);
      if (isFinite(s) && s > 0) return;      /* 已有止损不覆盖，避免把用户原设定改掉 */
      t.stop = v; n++;
    });
    if (!n) return fail("这几笔已都有止损，没有改动");
    io.store(list);
    if (RISK._ctx) RISK._ctx.trades = list;
    RISK._stopMsg = "已把 " + n + " 笔记为 止损 " + fmt(v);
    RISK.rerender();
    return true;
  };

  RISK.rerender = function () {
    var c = null;
    try { c = document.getElementById("rkCard"); } catch (e) { c = null; }
    if (!c || !RISK._ctx) return false;
    var ctx = RISK._ctx, cfg = cfgLoad();
    var hold = holdQtyOf(ctx.trades, ctx.code);
    var p = plan(ctx.d, ctx.kl, { equity: cfg.equity, riskPct: cfg.riskPct, holdQty: hold, unitLimit: cfg.unitLimit, stopMode: cfg.stopMode });
    if (!p) return false;
    var port = portfolio(ctx.trades, cfg), lots = lotsOf(ctx.trades, ctx.code);
    c.innerHTML = bodyHtml(p, port, lots, bandInfo(ctx.d, ctx.kl, lots));
    return true;
  };

  /* 30 本书 → 落在哪个判据。只列真实的 30 本，不添油加醋。 */
  RISK.BOOKS = [
    ["一、技术分析经典", [
      ["金融市场技术分析", "墨菲（丁圣元译）", "趋势与形态的基础边界", "唐奇安 20 高/低当边界"],
      ["股市趋势技术分析", "爱德华兹 / 迈吉", "形态突破要成交量确认", "突破行给量比（缩量突破降一档）"],
      ["日本蜡烛图技术", "史蒂夫·尼森（丁圣元译）", "单根 K 的位置比形状重要", "信号 K 收在区间外的判定"],
      ["技术交易系统新概念", "威尔斯·威尔德", "ATR / RSI / DMI 的出处", "ATR14 与 Wilder 平滑"],
      ["专业投机原理", "维克多·斯波朗迪", "2B 法则：假突破收回即反转", "顶部/底部 2B 提示"],
      ["多周期技术分析", "香农", "VWAP 是大资金的均值锚", "VWAP20 决定顺势/逆势"],
      ["图表形态百科全书", "波考斯基", "形态要有统计样本才可信", "不给无样本的形态胜率"],
      ["技术分析的艺术与科学", "格里姆斯", "概率优势而非确定性", "R 倍数 + 20 笔样本"],
      ["艾略特波浪理论", "普莱切特", "大级别周期与浪型", "只用本级别，不臆测浪型"],
      ["期货市场技术分析", "杰克·施瓦格", "风险管理与纪律优先", "单笔风险 1–2%"]
    ]],
    ["二、交易系统策略", [
      ["趋势跟踪", "迈克尔·卡沃尔", "趋势跟踪长期正期望，必然有连亏", "连亏 3 笔减半"],
      ["海龟交易法则", "柯蒂斯·费思", "20/55 唐奇安突破 + 2N 止损 + 1% 定头寸", "唐奇安与 2N、建议股数"],
      ["交易系统与方法", "佩里·考夫曼", "回测 / 优化 / 风控三件套", "参数可回滚"],
      ["量化交易", "欧内斯特·陈", "数据与概率驱动决策", "全部数字取真实 K 线"],
      ["算法交易", "欧内斯特·陈", "微观结构与速度", "无盘口数据，本卡不硬造"],
      ["系统交易方法", "罗伯特·卡弗", "稳定可复制的决策框架", "判定固定三档"],
      ["构建量化交易系统", "凯文·戴维", "工程化落地", "独立文件 + 单测"],
      ["交易的逻辑", "马克·费雪", "订单流与流动性", "无盘口数据，标不适用"],
      ["高级技术分析", "康斯坦丝·布朗", "数学与时间维度", "ATR 与时间窗"],
      ["价格行为交易", "阿尔·布鲁克斯", "信号 K + 趋势线 + 通道", "信号 K 收盘位置"]
    ]],
    ["三、交易心理与大师故事", [
      ["股票作手回忆录", "埃德温·勒弗", "不在错误的时候加仓", "连亏减仓"],
      ["金融怪杰", "杰克·施瓦格", "顶尖交易者都先定风险", "先止损后入场"],
      ["新金融怪杰", "杰克·施瓦格", "同一结论的第二组样本", "同上（样本加倍）"],
      ["对冲基金风云录", "巴顿·比格斯", "杠杆放大的是错误", "不推杠杆仓位"],
      ["富可敌国", "塞巴斯蒂安·马拉比", "长期存活胜过单次暴利", "固定风险、长期样本"],
      ["交易心理分析", "马克·道格拉斯", "概率思维：单笔无意义，看样本", "20 笔样本提示"],
      ["自律的交易者", "马克·道格拉斯", "规则先于情绪", "止损不可移动"],
      ["交易心理学", "布雷特·斯蒂恩博格", "情绪自诊断与调节", "连亏后状态检查"],
      ["投资最重要的事", "霍华德·马克斯", "第二层思维与逆向", "极端位置提示"],
      ["逆向投资策略", "大卫·德雷曼", "极端悲观才买", "距 20 日高/低分位"]
    ]]
  ];

  RISK.bookListHtml = function () {
    return RISK.BOOKS.map(function (g) {
      return '<div style="margin:3px 0 1px;color:#1a56a0"><b>' + esc(g[0]) + '</b></div>'
        + g[1].map(function (b, i) {
            return '<div style="margin:0 0 2px">' + (i + 1) + '. <b>' + esc(b[0]) + '</b>（' + esc(b[1]) + '）——'
              + esc(b[2]) + ' → ' + esc(b[3]) + '</div>';
          }).join("");
    }).join("");
  };

  global.RISK = RISK;
})(typeof window !== "undefined" ? window : this);
