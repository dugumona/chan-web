/* Chan-Theory v1.60.332 · 复盘/复盘联动模块（163 个 rv* 函数，自 app.js 拆出）
   与 app.js 共享全局状态（RV_* 等在 app.js 顶层声明），调用时解析，加载期无副作用。 */
function rvAnaRecord(d, klines, meta, lvTxt){
  try {
    if (!d || !klines || !meta || !meta.code || meta.__rec) return;
    if (typeof rvScanPushAna !== "function") return;
    meta.__rec = true;
    var sc = (typeof d.score === "number") ? d.score : null;
    /* 名称优先用「数据源」行解析出的中文名，没有才退回代码 */
    var nm0 = (meta.stock && meta.stock !== meta.code) ? meta.stock : "";
    if (!nm0) { var se = document.getElementById("sbName"); nm0 = ((se && se.textContent) || "").replace(/（.*$/, "").trim(); }
    if (!nm0) nm0 = meta.code;
    var _lv = lvTxt || (meta && meta.level) || (d.meta && d.meta.level) || "未标级别";
    rvScanPushAna([{ u: { code: meta.code, name: nm0 }, ok: true, d: d, kl: klines, score: sc }], _lv);
  } catch (e) { console.warn("ana rec", e); }
}

function rvZeroPullOf(res, kl){
  try {
    var piv = (res && res.pivots) || (res && res.structure && res.structure.pivots) || [];
    var dif = (res && res.macd_series && res.macd_series.dif) || [];
    if (!piv.length || !dif.length || !kl || !kl.length) return null;
    var z = piv[piv.length - 1];
    var d0 = String(z.start_date || ""), d1 = String(z.end_date || "");
    var vals = [], i, d;
    for (i = 0; i < kl.length; i++) {
      d = String((kl[i] && kl[i].date) || "");
      if (d0 && d < d0) continue;
      if (d1 && d > d1) continue;
      if (typeof dif[i] === "number" && isFinite(dif[i])) vals.push(dif[i]);
    }
    if (vals.length < 5) return null;
    var sum = 0, mx = 0, a, cross = 0, prev = null;
    for (i = 0; i < vals.length; i++) {
      a = Math.abs(vals[i]); sum += a; if (a > mx) mx = a;
      if (prev !== null && ((prev > 0 && vals[i] <= 0) || (prev < 0 && vals[i] >= 0))) cross++;
      prev = vals[i];
    }
    if (!(mx > 1e-9)) return null;
    /* 回抽度 = 中枢窗口内 |DIF| 均值 ÷ 全窗口最大 |DIF|：
       黄白线反复贴零轴震荡 → 均值远小于峰值 → 小；一路远离零轴 → 逼近 1。 */
    var ratio = (sum / vals.length) / mx;
    var state = ratio <= 0.30 ? "贴合零轴" : (ratio <= 0.65 ? "部分回抽" : "远离零轴");
    return { ratio: Number(ratio.toFixed(3)), state: state, bars: vals.length, crosses: cross,
      pivot: { ZD: z.ZD, ZG: z.ZG, start: z.start_date || null, end: z.end_date || null },
      usable: ratio <= 0.65 };
  } catch (e) { return null; }
}

function rvNum(id, dflt){
  var v = parseFloat(($(id).value || "").replace(/,/g,""));
  return isNaN(v) ? dflt : v;
}

function rvPolicy(){
  var on = $("rvPolicyChips").querySelector(".chip.on");
  return on ? on.getAttribute("data-p") === "1" : true;
}

function rvTags(){
  var t = {}, els = $("rvTags").querySelectorAll(".chip.on");
  for (var i=0;i<els.length;i++) t[els[i].getAttribute("data-t")] = true;
  return t;
}

function rvTagsList(){
  var list = [];
  $("rvTags").querySelectorAll(".chip").forEach(function(c){
    var lb = (c.textContent || "").replace(/\s+\d+家\s*$/, "").replace(/\s+$/, "");
    list.push({ k: c.getAttribute("data-t"), label: lb });
  });
  return list;
}

function rvTagsRender(list, on){
  var box = $("rvTags");
  if (!box || !list || !list.length) return;
  var h = "";
  list.forEach(function(it){
    if (!it || !it.k) return;
    h += '<span class="chip' + (on && on[it.k] ? " on" : "") + '" data-t="' + esc(it.k) + '">' + esc(it.label) + '</span>';
  });
  box.innerHTML = h;
  box.querySelectorAll(".chip").forEach(function(c){
    c.onclick = function(){ c.classList.toggle("on"); rvPanelSave(); };
  });
}

function rvDirScore(dir, inp, tags){
  /* v1.55：方向热度的第一数据源是当日联网涨停池（行业分布 + 涨停股成交额），
     下面那套写死的新闻理由只在没联网时兜底，并且会明确标出「离线」。 */
  var net = rvNetDir(dir);
  if (net){
    var sN = net.n * 9;
    var whyN = ["涨停池：该方向今日涨停 " + net.n + " 家（全市场 " + (RV_NET_ZT ? RV_NET_ZT.total : 0) + " 家）"];
    if (net.amtAvg) whyN.push("涨停股成交额均值 " + net.amtAvg.toFixed(2) + " 亿（活跃度代理）");
    if (net.maxLbc && net.maxLbc > 1) whyN.push("最高连板 " + net.maxLbc + " 板");
    if (net.lead) whyN.push("成交额最大：" + net.lead + "（" + (net.leadPct >= 0 ? "+" : "") + net.leadPct.toFixed(1) + "%）");
    if (inp.sox <= -8 && /半导体|芯片|存储|光模块|电子|消费电子/.test(dir)){ sN -= 14; whyN.push("外盘费半 " + inp.sox.toFixed(1) + "%：该方向次日承压"); }
    if (inp.gold > 0 && /黄金|贵金属/.test(dir)){ sN += 8; whyN.push("金价 +" + inp.gold.toFixed(2) + "%：避险逻辑成立"); }
    if (inp.oil > 1 && /油气|石油|煤炭/.test(dir)){ sN += 8; whyN.push("油价 +" + inp.oil.toFixed(2) + "%：上游受益"); }
    if (tags && tags[dir]){ sN += 6; whyN.push("已勾选为今日事件标签"); }
    return { dir: dir, score: Math.max(0, Math.round(sN)), why: whyN, src: "net" };
  }
  var s = 0, why = [];
  if (dir === "电子布") {
    s = 28;
    why.push("11-06 07:45 证券时报：电子布价格再度走高，涨价频次/幅度高于历史；中材称Q4供不应求、2027电子纱紧缺，巨石称供给增量难匹配需求");
    if (inp.sox <= -8) { s -= 14; why.push("但下游为覆铜板→PCB→AI服务器，外盘AI链暴跌构成情绪压制，属“消息最新、需防外围拖累”"); }
    if (tags.eb) s += 6;
  } else if (dir === "黄金") {
    s = 25; why.push("COMEX黄金4089.53美元(+0.72%)，盘中一度涨约2%；美元走弱+美债收益率走低+中期选举不确定性");
    if (inp.gold > 0) { s += 8; why.push("金价当日为正，避险逻辑成立"); }
    if (inp.sox <= -8) { s += 4; why.push("外盘暴跌强化避险需求"); }
  } else if (dir === "创新药") {
    s = 22; why.push("百济神州前三季净利+431.8%、上调全年指引至463-470亿；224家创新药企三季报结构性上行");
    if (tags.drug) s += 6;
  } else if (dir === "油气") {
    s = 20; why.push("WTI原油90.59美元(+2.80%)，俄乌黑海互袭升级");
    if (inp.oil > 1) { s += 8; why.push("油价涨幅>1%，直接利好上游"); }
  } else if (dir === "并购重组") {
    s = 18; why.push("国资委拟分片区推动地方国资国企改革、稳妥开展并购重组；上交所“并购六条”以来沪市新增重组1859单（重大178单）");
    if (inp.policy) { s += 6; why.push("当日有政策对冲，主题易获资金点火"); }
    if (tags.ma) s += 5;
  } else if (dir === "光伏") {
    s = 15; why.push("11-05 光伏概念+3.16%、19家涨停（闽发铝业4板、永臻3板）；板块成交3021.89亿");
    if (inp.sectorZt >= 15) { s -= 8; why.push("但单板块涨停19家已触发R7：次日分化概率高，只做前排"); }
    if (tags.pv) s += 3;
  } else if (dir === "氢能") {
    s = 12; why.push("前三季度氢能产业投资287亿元、同比+108%；可再生能源制氢产能超35万吨占全球>50%");
    if (tags.h2) s += 5;
  } else if (dir === "低空经济") {
    s = 11; why.push("工信部：积极稳妥推进低空装备产业，先载货后载人、先隔离后融合");
    if (tags.low) s += 4;
  } else if (dir === "半导体") {
    s = -30; why.push("费半-12%、美光-17.46%、闪迪-22.26%、AMD-17%，情绪直接冲击");
    if (inp.sox <= -8) {
      s -= 10;
      // 以前这里写死"兆易创新在MA20下方6.6%"。改成拉标的库里算出来的实时值，
      // 没有结构数据时才退回中性表述，不编数字。
      var g = null;
      (RV_UNIVERSE || []).forEach(function(u){ if (u.code === "603986") g = u; });
      var maTxt = (g && isFinite(g.ma20) && isFinite(g.price))
        ? "兆易创新现价" + g.price.toFixed(2) + "、MA20 " + g.ma20.toFixed(2) + "（" + ((g.price/g.ma20-1)*100).toFixed(1) + "%）"
        : "半导体方向结构数据尚未刷新";
      why.push("触发R6：外盘半导体单日 " + inp.sox + "%，低开概率高；" + maTxt + "，属下跌趋势中的反弹");
    }
  }
  return { dir: dir, score: Math.round(s), why: why };
}

function rvScenario(inp){
  var b = Math.max(0, Math.min(50, -inp.sox * 5)) + (inp.amt < 1.5 ? 20 : 0) + (rvPolicy() ? 0 : 15) + (inp.zt < 50 ? 10 : 0);
  var a = (inp.sox <= -5 ? 24 : 10) + (rvPolicy() ? 24 : 6) + (inp.amt >= 1.8 ? 20 : 8) + (inp.zt >= 60 ? 14 : 5);
  var c = (rvPolicy() ? 18 : 4) + (inp.amt >= 2 ? 15 : 6) + (inp.zt >= 80 ? 14 : 4) + (inp.sox > -2 ? 24 : 0);
  if (inp.sox > 3) c += 10;
  var tot = a + b + c || 1;
  return [
    {key:"A", name:"低开高走 / 分化（基准）", pct: Math.round(a / tot * 100), cls:"g",
     desc:"外盘 AI 硬件暴跌致半导体大幅低开，但国内政策对冲 + 独立逻辑方向接力，指数低开后修复。", trig:"半导体低开≤5%且有承接；成交维持1.8万亿+；光伏前排竞价不弱"},
    {key:"B", name:"低开低走（补跌）", pct: Math.round(b / tot * 100), cls:"",
     desc:"外围冲击主导，资金无承接，指数补跌，题材集体退潮。", trig:"上证失守风控线；成交萎缩至1.5万亿以下；半导体放量下跌"},
    {key:"C", name:"平开 / 高开延续", pct: Math.round(c / tot * 100), cls:"b",
     desc:"国内政策强于外盘冲击，中概股逆势上涨情绪传导，反弹延续。", trig:"北向回流；成交2万亿+；涨停家数继续扩张"}
  ];
}

function rvRender(){
  var inp = {
    idx: rvNum("rvIdx", 3689.91), low: rvNum("rvLow", 3646.57),
    amt: rvNum("rvAmt", 2.12), zt: rvNum("rvZt", 80), sectorZt: rvNum("rvSectorZt", 19),
    sox: rvNum("rvSox", -12), gold: rvNum("rvGold", 0.72), oil: rvNum("rvOil", 2.80),
    policy: rvPolicy()
  };
  var tags = rvTags();
  var sc = rvScenario(inp);
  var best = sc[0];
  for (var i=1;i<sc.length;i++) if (sc[i].pct > best.pct) best = sc[i];
  var pos = best.key === "B" ? "3成以下（防守为主）" : (best.key === "C" ? "6-7成（顺势持有）" : "5成左右（结构优先）");

  var dirs = (RV_DIRS_NET && RV_DIRS_NET.length)
    ? RV_DIRS_NET.slice(0, 12).map(function(x){ return x.dir; })
    : ["电子布","黄金","创新药","油气","并购重组","光伏","氢能","低空经济","半导体"];
  var rows = dirs.map(function(d){ return rvDirScore(d, inp, tags); }).sort(function(x,y){ return y.score - x.score; });
  var watch = rows.filter(function(r){ return r.score > 12; });
  var neutral = rows.filter(function(r){ return r.score > 0 && r.score <= 12; });
  var avoid = rows.filter(function(r){ return r.score <= 0; });

  var h = '<div class="card"><h2>② 情景推演（今日）</h2>';
  sc.forEach(function(x){
    h += '<div class="prob"><div class="pt"><b>' + esc(x.name) + '</b><span>' + x.pct + '%</span></div>';
    h += '<div class="pbar ' + x.cls + '"><i style="width:' + x.pct + '%"></i></div>';
    h += '<div style="font-size:11px;color:#666;line-height:1.6;margin-top:3px">' + esc(x.desc) + '</div>';
    h += '<div style="font-size:10px;color:#6b7078;line-height:1.5">触发：' + esc(x.trig) + '</div></div>';
  });
  h += '<div class="trend-box"><div class="t">基准：' + esc(best.name) + '（' + best.pct + '%）</div>';
  h += '<div class="d">建议仓位：<b>' + esc(pos) + '</b><br>风控线：上证 <b>' + inp.low.toFixed(2) + '</b>（昨日最低），失守转情景B<br>';
  h += '量能门槛：1.8万亿（修复延续）/ 1.5万亿（转弱）</div></div>';
  h += '<h2 style="margin-top:14px">方向排序（当日涨停池行业分布 × 外盘/商品）</h2>';
  h += '<div style="font-size:10px;color:#8a8a8a;margin:-2px 0 6px">数据源：' +
       (RV_DIRS_NET && RV_DIRS_NET.length
          ? ('联网涨停池 ' + ((RV_NET_ZT && RV_NET_ZT.total) || 0) + ' 家 / ' + rvStamp(RV_POOL_ZT_TS || Date.now()))
          : '离线规则库（本轮未联网刷新，下列理由不是当日数据，点「联网刷新盘面数据」后重算）') + '</div>';
  watch.forEach(function(r, i){
    h += '<div class="cand buy"><span class="tag">第' + (i+1) + '优先 · ' + esc(r.dir) + '</span>';
    h += '<div style="margin-top:2px">' + esc(r.why.join("；")) + '</div></div>';
  });
  if (neutral.length) {
    h += '<div class="none" style="color:#8d6e00">中性观察：' + neutral.map(function(r){return esc(r.dir)+"（"+r.score+"分）";}).join("、") + '</div>';
  }
  h += '<h2 style="margin-top:12px">回避清单</h2>';
  if (!avoid.length) h += '<div class="d" style="font-size:12px;color:#777">今日无方向进入回避清单（各方向涨停池分数均 > 0，或尚未联网刷新）。</div>';
  avoid.forEach(function(r){
    h += '<div class="cand watch"><span class="tag">' + esc(r.dir) + '</span><div style="margin-top:2px">' + esc(r.why.join("；")) + '</div></div>';
  });
  /* v1.60.678：明日观察清单——每条都是可判定命题，次日用真实日线结算 */
  h += '<h2 style="margin-top:14px">④ 明日观察清单（可判定）</h2>' +
       '<div id="rvFcBox" style="font-size:11.5px;color:#6b7078;line-height:1.7">正在取指数日线与历史同类样本…</div>';
  /* v1.60.680：⑤ 盘面结构——情绪/资金/期指基差，真数据取不到就不出数 */
  h += '<h2 style="margin-top:14px">⑤ 盘面结构（真数据：情绪 / 资金 / 期指基差）</h2>' +
       '<div id="rvMkBox" style="font-size:11.5px;color:#6b7078;line-height:1.7">正在取涨停池、上证资金流与期指日线…</div>';
  h += '<h2 style="margin-top:12px">开盘30分钟检查表</h2><div class="d" style="font-size:12px;line-height:1.9;color:#555">';
  h += '① 上证 ' + inp.low.toFixed(2) + ' 是否失守<br>';
  h += '② 半导体低开幅度：≤5%且有承接→错杀修复；>7%且无量→趋势下跌<br>';
  var topLb = (RV_NET_ZT && RV_NET_ZT.pool && RV_NET_ZT.pool.length)
    ? RV_NET_ZT.pool.slice().sort(function(a, b){ return (b.lbc || 0) - (a.lbc || 0); }).slice(0, 2) : [];
  h += '③ ' + (topLb.length && topLb[0].lbc > 1
      ? (topLb.map(function(x){ return esc(x.name) + (x.lbc || 1) + '板'; }).join(' / ') + ' 竞价承接')
      : '最高板梯队（今日无 2 板以上）') + ' → 主线延续 or 一日游<br>';
  h += '④ 两市成交额：1.8万亿以上=修复延续，1.5万亿以下=转弱</div></div>';
  /* 子 Agent 复盘报告：把本页的盘面输入、情景概率、方向三档原样交出去。
     这三样错了不会「看起来不对」，只会让排序悄悄偏掉，所以必须交给独立实现核对。 */
  try {
    h += SUBAGENT.panelReview({
      inp: inp, sc: sc, best: best, pos: pos, rows: rows,
      watch: watch, neutral: neutral, avoid: avoid,
      online: !!(RV_DIRS_NET && RV_DIRS_NET.length),
      ztPoolCount: (RV_NET_ZT && RV_NET_ZT.pool) ? RV_NET_ZT.pool.length : 0,
      stamp: RV_POOL_ZT_TS ? rvStamp(RV_POOL_ZT_TS) : ""
    });
  } catch (e) { console.error("subagent review", e); }
  RV_LAST_SC = { inp: inp, sc: sc, best: best, pos: pos, rows: rows, watch: watch, avoid: avoid };
  $("rvSummary").innerHTML = rvReviewSummaryHtml(inp, sc, best, pos, rows, watch, avoid);
  $("rvOut").innerHTML = h;
  try { rvFcPaint(); } catch (e) { console.error("fc paint", e); }
  try { rvMkPaint(); } catch (e) { console.error("mk paint", e); }
  try { if (typeof COACH !== "undefined") COACH.onReviewRendered(); } catch (e) { console.error("coach review", e); }
}

function rvParseEastIdx(text){
  // 东财日线：{"data":{"klines":["日期,开,收,高,低,量,额", ...]}}
  var d = rvJson(text, "东财指数");
  var ks = (d && d.data && d.data.klines) || [];
  if (ks.length < 2) throw new Error("东财指数K线不足（" + ks.length + " 根）");
  var last = ks[ks.length - 1].split(","), prev = ks[ks.length - 2].split(",");
  return { close: parseFloat(last[2]), prevLow: parseFloat(prev[4]), amount: parseFloat(last[6]) };
}

function rvParseSinaFx(text, key){
  // var hq_str_hf_XAU="4036.81,4032.730,...";  [0]=现价 [1]=昨结
  var re = new RegExp('hq_str_' + key + '="([^"]*)"');
  var m = String(text || "").match(re);
  if (!m) return null;
  var f = m[1].split(",");
  var now = parseFloat(f[0]);
  // 新浪外盘两个品种的字段位置不一样：
  //   hf_XAU（黄金）昨结在 f[1]
  //   hf_CL（原油）f[1] 是空串，昨结在 f[7]
  // 只认 f[1] 会导致原油永远算不出来（表现为一直显示手填的旧值）。
  var candidates = [f[1], f[7], f[8]];
  var prevSettle = NaN;
  for (var i = 0; i < candidates.length; i++) {
    var v = parseFloat(candidates[i]);
    if (isFinite(v) && v > 0) { prevSettle = v; break; }
  }
  if (!isFinite(now) || !isFinite(prevSettle) || prevSettle === 0) return null;
  return (now - prevSettle) / prevSettle * 100;
}

function rvTencentSym(code){
  /* A 股标的库里存的是纯数字（600176 / 002080），腾讯报价接口要带市场前缀（sh/sz/bj）。
     v1.58.0：港美股分开处理——实测 2026-11-19：
     · 港股报价用 hk00700（5 位补零）→ v_hk00700="100~腾讯控股~00700~..."；
     · 美股报价只认 usAAPL（**不能带 .OQ**，带后缀接口返回空），返回的 f[2] 才是完整 AAPL.OQ；
     · 但 K 线 fqkline 必须用 usAAPL.OQ，两者口径不同，别合并。 */
  var sym = normalizeSymbol(code);
  if (isHK(sym)) return sym;
  if (isUS(sym)) return "us" + sym.slice(2).split(".")[0];
  var d = String(code || "").replace(/[^0-9]/g, "");
  if (/^(6|9)/.test(d)) return "sh" + d;
  if (/^(0|3)/.test(d)) return "sz" + d;
  if (/^(4|8)/.test(d)) return "bj" + d;
  return "sh" + d;
}

function rvParseTencent(text){
  // v_sh600519="1~名称~代码~现价~昨收~今开~...";  GBK 已由原生桥转好
  // v1.58.0：同一格式港美股是 v_hk00700= / v_usAAPL.OQ=，正则要放行点号；
  // 并且把「带前缀 / 去前缀 / 规范化」三种键都写进结果，持仓里存哪种写法都能命中。
  var out = {};
  (String(text || "").split(";")).forEach(function(line){
    var m = line.match(/v_([a-z]{2}[A-Za-z0-9.]+)="([^"]*)"/);
    if (!m) return;
    var f = m[2].split("~");
    if (f.length < 6) return;
    var price = parseFloat(f[3]), prevClose = parseFloat(f[4]);
    var raw = m[1];
    var bare = raw.replace(/^[a-z]{2}/, "");
    var full = String(f[2] || "").trim();   // 腾讯回的真实代码：600519 / 00700 / AAPL.OQ
    var rec = {
      name: f[1] || "",
      price: price,
      pct: (isFinite(price) && isFinite(prevClose) && prevClose) ? (price - prevClose) / prevClose * 100 : 0
    };
    var keys = [raw, bare, bare.toUpperCase(), normalizeSymbol(raw)];
    if (full) keys.push(full, full.toUpperCase(), normalizeSymbol(full));
    keys.forEach(function(k){ if (k) out[k] = rec; });
  });
  return out;
}

function rvSpotFresh(t){ return isFinite(t) && t > 0 && (Date.now() - t) <= RV_SPOT_TTL; }

function rvSpotSet(code, rec){
  RV_SPOT = { code: String(code || ""), price: rec.price, pct: rec.pct || 0, t: Date.now() };
  return RV_SPOT;
}

function rvSpotOf(code){
  if (!code) return null;
  var key = normalizeSymbol(String(code));
  if (RV_SPOT && rvSpotFresh(RV_SPOT.t) && isFinite(RV_SPOT.price) && RV_SPOT.price > 0 &&
      normalizeSymbol(RV_SPOT.code) === key) return RV_SPOT.price;
  if (RV_LIVE_QUOTE && rvSpotFresh(RV_LIVE_TS)) {
    var rec = RV_LIVE_QUOTE[key] || RV_LIVE_QUOTE[String(code)] || RV_LIVE_QUOTE[String(code).toUpperCase()];
    if (rec && isFinite(rec.price) && rec.price > 0) return rec.price;
  }
  return null;
}

function rvSpotFetch(code){
  if (!code) return Promise.resolve(null);
  var sym;
  try { sym = rvTencentSym(code); } catch (e) { return Promise.resolve(null); }
  if (!sym) return Promise.resolve(null);
  return rvGet("https://qt.gtimg.cn/q=" + sym, "腾讯快照").then(function(t){
    var q = rvParseTencent(t) || {};
    var rec = q[normalizeSymbol(sym)] || q[sym] || q[normalizeSymbol(String(code))] || q[String(code)];
    if (!rec || !isFinite(rec.price) || !(rec.price > 0)) return null;
    return rvSpotSet(code, rec);
  }).catch(function(){ return null; });
}

/* v1.60.642：报价来源标签统一走「交易时段判定」——周末/收盘后拿到的是上一交易日收盘价，
   标「实时」会骗人（真机 2026-12-26 周六实测分析页写「（实时）」）。app.js 里有 mktLabelNow，
   它在本文件之后加载，所以运行时用 typeof 守卫；没有就退回原文案。 */
function rvMktLabel(){
  return (typeof mktLabelNow === "function") ? mktLabelNow() : "实时";
}

function rvPriceAndSrc(d, kl, code){
  var spot = rvSpotOf(code);
  var close = (d && d.meta && isFinite(d.meta.last_close)) ? d.meta.last_close
            : (kl && kl.length ? kl[kl.length - 1].close : null);
  if (spot !== null) return { price: spot, src: rvMktLabel() };
  return { price: close, src: "最新收盘" };
}

function rvGet(url, tag){
  function one(){ return fetchKlinePromise(url); }
  function why(){
    var e = RV_FETCH_ERR[url];
    return e ? ("；底层原因：" + e) : "";
  }
  return one().then(function(t){
    if (t && String(t).trim()) { delete RV_FETCH_ERR[url]; return t; }
    return new Promise(function(res){ setTimeout(res, 900); }).then(one).then(function(t2){
      if (!t2 || !String(t2).trim()) throw new Error((tag || "接口") + "没有响应（重试后仍为空" + why() + "）");
      delete RV_FETCH_ERR[url];
      return t2;
    });
  });
}

function rvJson(t, tag){
  var s = String(t == null ? "" : t).trim();
  if (!s) throw new Error((tag || "接口") + "返回空");
  try { return JSON.parse(s); } catch (e) { throw new Error((tag || "接口") + "返回格式异常（" + s.length + " 字节）"); }
}

function rvNetSelfChk(){
  var out = $("netSelfOut");
  if (!out) return;
  var CASES = [
    ["腾讯指数快照", "https://qt.gtimg.cn/q=sh000001,sz399001"],
    ["腾讯个股报价", "https://qt.gtimg.cn/q=sh601398,sz000001"],
    ["新浪日K线", "https://quotes.sina.cn/cn/api/jsonp_v2.php/var%20_=/CN_MarketDataService.getKLineData?symbol=sh000001&scale=240&ma=no&datalen=30"],
    ["新浪板块列表", "https://vip.stock.finance.sina.com.cn/q/view/newSinaHy.php"],
    ["新浪板块成分", "https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/Market_Center.getHQNodeData?page=1&num=10&sort=symbol&asc=1&node=new_blhy"],
    ["东财涨停池", "https://push2ex.eastmoney.com/getTopicZTPool?ut=7eea3edcaed734bea9cbfc24409ed989&dpt=wz.ztzt&Pageindex=0&pagesize=20&sort=fbt%3Aasc&date=" + rvYmd(new Date())]
  ];
  var rows = [], i = 0;
  out.innerHTML = '<span style="color:#6b7078">自检中 0/' + CASES.length + '…</span>';
  function step(){
    if (i >= CASES.length) { render(); return; }
    var c = CASES[i++], t0 = Date.now();
    rawFetch(c[1], 25000, function(t){
      var ms = Date.now() - t0, len = t ? String(t).length : 0;
      var ok = len > 30;
      var line = (ok ? "✓ " : "✗ ") + c[0] + "　" + ms + "ms　" + (len ? len + " 字节" : "无响应");
      if (!ok) line += "　原因：" + (RV_FETCH_ERR[c[1]] || "返回内容为空/过短（" + len + " 字节）");
      else line += "　头：" + String(t).slice(0, 40).replace(/\s+/g, " ").replace(/~/g, "·");
      delete RV_FETCH_ERR[c[1]];
      rows.push(line);
      out.innerHTML = '<span style="color:#6b7078">自检中 ' + i + '/' + CASES.length + '…</span>';
      step();
    });
  }
  function render(){
    var bad = rows.filter(function(r){ return r.indexOf("✗") === 0; }).length;
    var head = bad === 0
      ? '<span style="color:#137333"><b>6/6 通过</b>：腾讯快照 2 条 + 新浪 K 线/板块 3 条 + 东财涨停池 1 条都能正常返回</span>'
      : '<span style="color:#b3261e"><b>' + (rows.length - bad) + "/" + rows.length + '</b> 条通过，' + bad + ' 条失败</span>';
    var failNames = [];
    rows.forEach(function(r, k){ if (r.indexOf("✗") === 0 && CASES[k]) failNames.push(CASES[k][0]); });
    /* v1.60.642：逐条明细不再丢掉——按钮承诺「6 条接口逐条测」，就逐条列出哪条、耗时、返回字节、失败原因。
       以前只留一行汇总，线路出问题时看不出是哪家断了，只能瞎猜。 */
    out.innerHTML = head +
      (failNames.length ? '<span style="color:#8a5200">· 失败：' + esc(failNames.join("、")) + '</span>' : "") +
      '<span style="color:#6b7078">（' + rvStamp(Date.now()) + '）</span>' +
      '<div style="margin-top:4px;font-size:10.5px;line-height:1.75;color:#6b7078">' +
      rows.map(function(r){ return '<div>' + esc(r) + '</div>'; }).join("") + '</div>';
  }
  step();
}

function rvYmd(d){
  d = d || new Date();
  return d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
}

function rvPrevTradingDay(d){
  var x = new Date(d.getTime());
  do { x.setDate(x.getDate() - 1); } while (x.getDay() === 0 || x.getDay() === 6);
  return x;
}

function rvParseTencentIdx(text){
  var out = {};
  (String(text || "").split(";")).forEach(function(line){
    var m = line.match(/v_(sh000001|sz399001)="([^"]*)"/);
    if (!m) return;
    var f = m[2].split("~");
    if (f.length < 38) return;
    var price = parseFloat(f[3]), prev = parseFloat(f[4]), amt = parseFloat(f[37]);
    if (!isFinite(price) || !isFinite(prev) || !prev) return;
    out[m[1]] = { price: price, prev: prev, amount: isFinite(amt) ? amt * 1e4 : 0 };
  });
  return out;
}

function rvYesterdayLow(code){
  return fetchKlinePromise(klineUrl(code, 240, 6)).then(function(t){
    var csv = String(parseKline(String(t || ""), code, 240) || "").trim();
    var lines = csv.split("\n");
    if (lines.length < 3) return null;
    var f = lines[lines.length - 2].split(",");
    if (f.length < 4) return null;
    var lo = parseFloat(f[3]);
    return isFinite(lo) && lo > 0 ? lo : null;
  }).catch(function(){ return null; });
}

function rvZtPoolFetch(maxBack){
  var ZTU = "https://push2ex.eastmoney.com/getTopicZTPool?ut=7eea3edcaed734bea9cbfc24409ed989" +
    "&dpt=wz.ztzt&Pageindex=0&pagesize=300&sort=fbt:asc&date=";
  var cur = new Date(), back = 0;
  function step(){
    var ds = rvYmd(cur);
    return rvGet(ZTU + ds, "涨停池").then(function(t){
      var r = rvParseZtPool(t);
      if (r && r.total > 0) { RV_ZT_DATE = ds; RV_ZT_FALLBACK = back; return r; }
      if (back >= (maxBack || 4)) { RV_ZT_DATE = ds; RV_ZT_FALLBACK = back; return r; }
      back++; cur = rvPrevTradingDay(cur);
      return step();
    });
  }
  return step();
}

function rvZtDateLabel(){
  if (!RV_ZT_DATE) return "";
  return RV_ZT_DATE.slice(4, 6) + "-" + RV_ZT_DATE.slice(6, 8);
}

function rvNetRefresh(){
  var hint = $("rvNetHint");
  var btn = $("rvNet");
  btn.disabled = true;
  hint.style.color = "#6b7078";
  hint.textContent = "正在拉取：上证/深证指数、黄金原油、标的库现价…";
  var done = [];
  var fail = [];

  var EAST = "https://push2his.eastmoney.com/api/qt/stock/kline/get?fields1=f1,f2&fields2=f51,f52,f53,f54,f55,f56,f57&klt=101&fqt=1&end=20500101&lmt=5&secid=";

  // ① 上证收盘 + 昨日最低 + 两市成交额：东财 K线 → 腾讯快照 + 新浪日线（双源兜底）
  var p12 = Promise.all([
      rvGet(EAST + "1.000001", "东财指数").then(function(t){ return rvParseEastIdx(t); }),
      rvGet(EAST + "0.399001", "东财指数").then(function(t){ return rvParseEastIdx(t); })
    ]).then(function(a){
      var total = (a[0].amount + a[1].amount) / 1e12;
      $("rvIdx").value = a[0].close.toFixed(2);
      $("rvLow").value = a[0].prevLow.toFixed(2);
      // 集合竞价阶段（9:15–9:30）成交额字段会被清 0，不能把 0.00 写进盘面输入
      if (total > 0.05) { $("rvAmt").value = total.toFixed(2); done.push("两市成交 " + total.toFixed(2) + "万亿"); }
      else { fail.push("成交额:竞价阶段尚未更新"); }
      done.push("上证 " + a[0].close.toFixed(2));
    }).catch(function(){
      // 东财对家宽 IP 常态性限流（实测连接直接被拒），换腾讯快照
      return rvGet("https://qt.gtimg.cn/q=sh000001,sz399001", "腾讯指数").then(function(t){
        var ix = rvParseTencentIdx(t);
        if (!ix.sh000001) throw new Error("腾讯指数缺少字段");
        var total = ((ix.sh000001.amount || 0) + (ix.sz399001 ? ix.sz399001.amount : 0)) / 1e12;
        $("rvIdx").value = ix.sh000001.price.toFixed(2);
        done.push("上证 " + ix.sh000001.price.toFixed(2) + "（腾讯）");
        if (total > 0.05) { $("rvAmt").value = total.toFixed(2); done.push("两市成交 " + total.toFixed(2) + "万亿"); }
        else { fail.push("成交额:竞价阶段尚未更新"); }
        return rvYesterdayLow("sh000001").then(function(low){
          if (low !== null) { $("rvLow").value = low.toFixed(2); done.push("昨日最低 " + low.toFixed(2)); }
        });
      });
    }).catch(function(e){ fail.push("指数:" + e.message); });

  // ③ 黄金 / 原油：优先腾讯，取不到再走新浪
  var p3 = rvGet("https://qt.gtimg.cn/q=hf_XAU,hf_CL", "腾讯外盘").then(function(t){
    var g = rvParseTencentFx(t, "hf_XAU"), o = rvParseTencentFx(t, "hf_CL");
    if (g !== null) { $("rvGold").value = g.toFixed(2); done.push("黄金 " + g.toFixed(2) + "%"); }
    if (o !== null) { $("rvOil").value = o.toFixed(2); done.push("原油 " + o.toFixed(2) + "%"); }
    if (g === null || o === null) {
      return fetchKlinePromise("https://hq.sinajs.cn/list=hf_XAU,hf_CL").then(function(t2){
        if (g === null) { var g2 = rvParseSinaFx(t2, "hf_XAU"); if (g2 !== null) { $("rvGold").value = g2.toFixed(2); done.push("黄金 " + g2.toFixed(2) + "%(新浪)"); } }
        if (o === null) { var o2 = rvParseSinaFx(t2, "hf_CL"); if (o2 !== null) { $("rvOil").value = o2.toFixed(2); done.push("原油 " + o2.toFixed(2) + "%(新浪)"); } }
      }).catch(function(){});
    }
  }).catch(function(e){ fail.push("外盘:" + e.message); });

  // ④ 标的库现价（腾讯批量）
  var codes = RV_UNIVERSE.map(function(u){ return rvTencentSym(u.code); }).join(",");
  var p4 = rvGet("https://qt.gtimg.cn/q=" + codes, "腾讯报价").then(function(t){
    var q = rvParseTencent(t);
    RV_LIVE_QUOTE = q;
    RV_LIVE_TS = Date.now();
    RV_LIVE_STALE = false;
    var n = Object.keys(q).length;
    if (n === 0) throw new Error("腾讯报价里没有一只标的（返回 " + String(t).length + " 字节）");
    done.push("标的库 " + n + "/" + RV_UNIVERSE.length + " 只");
    rvRenderUni();
  }).catch(function(e){ fail.push("标的库:" + e.message); });

  // ⑤ 涨停家数 + 最大板块涨停（东财涨停池；当日空池自动回退上一交易日）
  var p5 = rvZtPoolFetch(4).then(function(r){
    if (!r) throw new Error("涨停池没有返回数据");
    if (!r.total) throw new Error("涨停池为空（非交易日或盘前）");
    $("rvZt").value = r.total;
    if (r.top) $("rvSectorZt").value = r.topCount;
    // 涨停池是本轮复盘的数据底座：事件标签、方向热度、Agent 标的池方向都从它来
    RV_NET_ZT = r; RV_DIRS_NET = r.byInd; RV_POOL_ZT_TS = Date.now();
    rvTagsBuild(r);
    done.push("涨停 " + r.total + " 家" + (RV_ZT_FALLBACK ? "（" + rvZtDateLabel() + " 收盘）" : "") +
      "（" + r.byInd.slice(0,3).map(function(x){ return x.dir + x.n; }).join("/") + "）");
  }).catch(function(e){ fail.push("涨停池:" + e.message); });

  // ⑥ 费半隔夜（腾讯 usSOXX）
  var p6 = rvGet("https://qt.gtimg.cn/q=usSOXX", "腾讯SOXX").then(function(t){
    var v = rvParseSox(t);
    if (v === null) throw new Error("腾讯没有 SOXX 报价（返回 " + String(t).length + " 字节）");
    $("rvSox").value = v.toFixed(2);
    done.push("费半(SOXX) " + v.toFixed(2) + "%");
  }).catch(function(e){ fail.push("费半:" + e.message); });

  Promise.all([p12, p3, p4, p5, p6]).then(function(){
    btn.disabled = false;
    if (done.length) {
      // 这里是关键修复：联网刷新是代码写 input.value，不会触发 change 事件，
      // 以前从不落盘，所以退出应用后看到的还是上一次手填的旧值。
      rvPanelSave(true);
      // 方向排序/情景推演依赖涨停池行业分布，刷新完必须重算一遍，否则还是上一轮的旧排名
      try { rvRender(); } catch(e) {}
      if (RV_LIVE_TS) rvRenderUni();
      hint.style.color = "#137333";
      hint.innerHTML = "已联网刷新：" + done.join(" · ") + "。" +
        (fail.length ? '<span style="color:#8a5200"> 未取到：' + fail.join("；") + '</span>' : "") +
        '<div style="margin-top:3px">' + rvSavedText() + '</div>';
    } else {
      hint.style.color = "#b3261e";
      hint.textContent = "刷新失败：" + (fail.join("；") || "网络不可用") + "。可手填或稍后重试。";
    }
  });
}

function rvParseTencentFx(t, key){
  if (!t) return null;
  var m = t.match(new RegExp('v_' + key + '="([^"]*)"'));
  if (!m) return null;
  var f = m[1].split(",");
  var cur = parseFloat(f[0]), pct = parseFloat(f[1]);
  if (!isFinite(cur) || cur <= 0) return null;
  if (!isFinite(pct)) {
    var prev = parseFloat(f[7]);
    if (!isFinite(prev) || prev <= 0) return null;
    pct = (cur / prev - 1) * 100;
  }
  return pct;
}

function rvParseZtPool(t){
  if (!t) return null;
  var o;
  try { o = JSON.parse(t); } catch(e) { return null; }
  var d = (o && o.data) || null;
  if (!d || typeof d.tc === "undefined") return null;
  var pool = d.pool || [];
  var by = {};
  pool.forEach(function(x){ var k = x.hybk || "其他"; by[k] = (by[k] || 0) + 1; });
  var top = "", topN = 0;
  Object.keys(by).forEach(function(k){ if (by[k] > topN) { topN = by[k]; top = k; } });
  var byInd = Object.keys(by).map(function(k){ return { dir: k, n: by[k] }; }).sort(function(a, b){ return b.n - a.n; });
  // 完整涨停股清单：名称/现价/涨幅/成交额/流通市值/连板数/首封时间，供事件标签、方向排序、Agent 标的池共用
  var full = pool.map(function(x){
    return { code: String(x.c || ""), name: x.n || "", price: (parseFloat(x.p) || 0) / 1000,
             pct: parseFloat(x.zdp) || 0, amt: (parseFloat(x.amount) || 0) / 1e8,
             nmc: (parseFloat(x.ltsz) || 0) / 1e8, lbc: parseFloat(x.lbc) || 1,
             fbt: x.fbt || 0, dir: x.hybk || "其他" };
  }).sort(function(a, b){ return b.amt - a.amt; });
  // v1.56.11：raw 保留原始字段（hybk/amount 单位元），给板块聚合与成分筛选用；full 是归一化后的清单
  return { total: d.tc, top: top, topCount: topN, sampled: pool.length, byInd: byInd, pool: full, raw: pool };
}

function rvParseSox(t){
  if (!t) return null;
  var m = t.match(/v_usSOXX="([^"]*)"/);
  if (!m) return null;
  var f = m[1].split("~");
  var price = parseFloat(f[3]), prev = parseFloat(f[4]);
  if (!isFinite(price) || !isFinite(prev) || prev === 0) return null;
  return (price / prev - 1) * 100;
}

function rvSel(){
  var sel = $("rvUniverse"), h = "";
  RV_UNIVERSE.forEach(function(u, i){ if (!u.avoid) h += '<option value="' + i + '">' + esc(u.name) + "（" + u.code + "）· " + esc(u.dir) + '</option>'; });
  sel.innerHTML = h;
  /* v1.60.51 防御：标的池全被 avoid 过滤时没有 option，select.value 为空串，
     RV_UNIVERSE[""] 是 undefined，这一行会让 rvSel() 抛错并中断它之后的初始化。 */
  sel.onchange = function(){ var u = RV_UNIVERSE[sel.value]; if (!u) return; $("rvEntry").value = u.entry; $("rvStop").value = u.stop; $("rvTarget").value = u.target; };
  sel.onchange();
}

function rvLoad(){ try { return JSON.parse(nvGet(RV_KEYS) || "[]"); } catch(e) { return []; } }

function rvSave(list){ try { nvSet(RV_KEYS, JSON.stringify(list)); } catch(e) {} }

function rvStats(list){
  var win = 0, lose = 0, pend = 0;
  list.forEach(function(s){ if (s.status === "win") win++; else if (s.status === "lose") lose++; else pend++; });
  var n = win + lose, rate = n ? (win / n * 100).toFixed(0) : "—";
  return { win: win, lose: lose, pend: pend, n: n, rate: rate };
}

function rvRenderSigs(){
  var list = rvLoad(), st = rvStats(list);
  $("rvSigStats").innerHTML = "已登记 <b>" + list.length + "</b> 条 ｜ 待验证 " + st.pend + " ｜ 已验证 " + st.n +
    " ｜ 胜率 <b>" + (st.n >= 5 ? st.rate + "%" : "—") + "</b>" +
    (st.n < 5 ? "（n<5，样本不足，不显示命中率、不调权）" : (st.n < 30 ? "（n≥5 显示命中率 · n<30 不调权）" : "（n≥30，按Wilson下界调权）"));
  var h = "";
  if (!list.length) h = '<div class="none">暂无信号。选一只标的并点击“登记信号”。</div>';
  list.slice().reverse().forEach(function(s){
    var cls = s.status === "win" ? "win" : (s.status === "lose" ? "lose" : "");
    var txt = s.status === "win" ? "命中" : (s.status === "lose" ? "未命中" : "待验证");
    h += '<div class="sig-row"><div class="nm"><b>' + esc(s.name) + '</b> <span style="color:#6b7078">' + esc(s.dir) +
      ' @' + s.entry + '</span><br><span style="font-size:10px;color:#6b7078">止损' + s.stop + ' / 目标' + s.target +
      ' ｜ ' + esc(String(s.level || "")) + ' · ' +
      ((s.calc_mode && s.calc_mode !== "default")
        ? '<b style="color:#8e0000">口径 ' + esc(String(s.calc_mode)) + '（实验档）</b>'
        : '<span style="color:#6b7078">口径 ' + esc(String(s.calc_mode || "未记")) + '</span>') + '</span></div>';
    h += '<span class="st ' + cls + '">' + txt + '</span>';
    if (s.status !== "pending" && s.exit != null) {
      h += '<div style="font-size:10px;color:#777;width:100%">' + esc(String(s.verified || "")) +
           ' 联网回算：' + (s.exitDate || "") + ' ' + (s.exitMode === "stopOnly" ? (s.status === "win" ? "未触止损·持有到期" : "先触止损") : (s.status === "win" ? "先触目标" : "先触止损")) +
           ' @' + Number(s.exit).toFixed(2) + (s.pnl != null ? '（' + (s.pnl > 0 ? "+" : "") + Number(s.pnl).toFixed(2) + '%）' : '') +
           (s.lastPrice ? ' ｜ 最新价 ' + Number(s.lastPrice).toFixed(2) : '') + '</div>';
    }
    if (s.status === "pending") {
      h += '<button class="mini2" data-act="win" data-id="' + s.id + '">命中</button>';
      h += '<button class="mini2" data-act="lose" data-id="' + s.id + '">未命中</button>';
    }
    h += '<button class="mini2" data-act="del" data-id="' + s.id + '">×</button></div>';
  });
  $("rvSigList").innerHTML = h;
  $("rvSigList").querySelectorAll("button").forEach(function(b){
    b.onclick = function(){
      var id = b.getAttribute("data-id"), act = b.getAttribute("data-act"), l = rvLoad();
      if (act === "del") l = l.filter(function(x){ return x.id !== id; });
      else l.forEach(function(x){ if (x.id === id) x.status = act; });
      rvSave(l); rvRenderSigs(); rvRenderRules();
    };
  });
  if (typeof agRenderMem === "function") agRenderMem();
}

function rvRenderRules(){
  var list = rvLoad();
  var h = "";
  RV_RULES.forEach(function(r){
    var sub = list.filter(function(s){ return r.dir === "全局" ? true : s.dir === r.dir; });
    var st = rvStats(sub);
    h += '<div class="rule"><b>' + r.id + ' ' + esc(r.name) + '</b><br>' + esc(r.body);
    h += '<div class="meta">关联样本 ' + sub.length + ' ｜ 已验证 ' + st.n + ' ｜ 命中率 ' + (st.n >= 5 ? st.rate + "%" : "n<5 待积累") + '</div></div>';
  });
  $("rvRules").innerHTML = h;
}

function rvLoadUni(){
  // 新版整表存（含联网来源）：重启后标的池就是上次联网拉到的那批，不会退回写死的 10 只
  try {
    var saved = JSON.parse(nvGet(RV_UNI_KEY) || "null");
    if (!saved) return;
    var rows = saved.rows || (Array.isArray(saved) ? saved : null);
    if (!rows || !rows.length) return;
    var src = saved.net ? ("联网涨幅榜（" + rvStamp(saved.ts || 0) + "）") : "";
    if (saved.ts) RV_POOL_TS = saved.ts;
    if (saved.ztTs) RV_POOL_ZT_TS = saved.ztTs;
    if (src) RV_POOL_SRC = src;
    var list = rows.map(function(x, i){
      return { code: x.code || (RV_UNIVERSE[i] && RV_UNIVERSE[i].code) || "",
               name: x.name || (RV_UNIVERSE[i] && RV_UNIVERSE[i].name) || "",
               dir: x.dir || (RV_UNIVERSE[i] && RV_UNIVERSE[i].dir) || "涨幅榜",
               entry: x.entry, stop: x.stop, target: x.target, note: x.note || "",
               stale: !!x.stale, price: x.price, ma5: x.ma5, ma20: x.ma20,
               pe: x.pe, pb: x.pb, nmc: x.nmc, tr: x.tr, amt: x.amt, pct: x.pct,
               byStruct: !!x.byStruct, spark: x.spark || null, adv: x.adv || null };
    }).filter(function(x){ return x.code; });
    if (!list.length) return;
    RV_UNIVERSE = list;
  } catch(e) {}
}

function rvSaveUni(){
  try {
    nvSet(RV_UNI_KEY, JSON.stringify({
      net: RV_POOL_TS ? 1 : 0, ts: RV_POOL_TS, ztTs: RV_POOL_ZT_TS || 0,
      rows: RV_UNIVERSE.map(function(u){
        return { code: u.code, name: u.name, dir: u.dir, entry: u.entry, stop: u.stop, target: u.target,
                 note: u.note, stale: !!u.stale, price: u.price, ma5: u.ma5, ma20: u.ma20,
                 pe: u.pe, pb: u.pb, nmc: u.nmc, tr: u.tr, amt: u.amt, pct: u.pct,
                 byStruct: !!u.byStruct, spark: u.spark || null, adv: u.adv || null };
      })}));
  } catch(e) {}
}

function rvPlanFromBox(box, price){
  if (!box || !isFinite(box.ZG) || !isFinite(box.ZD)) return null;
  var ZG = box.ZG, ZD = box.ZD, GG = isFinite(box.GG) ? box.GG : ZG, DD = isFinite(box.DD) ? box.DD : ZD;
  var h = Math.max(ZG - ZD, 0.0001);
  var pos = !isFinite(price) ? "inside" : (price > ZG ? "above" : (price < ZD ? "below" : "inside"));
  var entry, stop, target, where;
  if (pos === "above") {
    entry = ZG; stop = ZD - h * 0.15; target = GG + h * 0.5; where = "中枢上方（回抽不破上沿即三买位）";
  } else if (pos === "below") {
    entry = ZD; stop = DD - h * 0.15; target = ZG; where = "中枢下方（反弹站上沿前只做观察）";
  } else {
    entry = ZD; stop = DD - h * 0.15; target = ZG; where = "中枢内（下沿买、上沿卖）";
  }
  var r = (x) => Number(x.toFixed(2));
  // 有效性校验：现价离最近中枢太远，再按它算出来的触发价会出现"要涨 50% 才买"这种不可执行的点位。
  // v1.60.220：远离要分方向——向上远离是强势离开，不能写成"中枢失效、只做反弹"；
  // 只有向下远离才按跌破处理；现价还在中枢内时，宽箱体也不能因离下沿远就判失效。
  var dev = isFinite(price) ? Math.abs(entry - price) / price * 100 : 0;
  var stale = pos !== "inside" && dev > 12;
  if (stale) {
    where += (pos === "above"
      ? "；现价高于上沿 " + dev.toFixed(1) + "% 已远离，当前不是回踩买点，等回抽到上沿附近再看，不追高"
      : "；现价低于下沿 " + dev.toFixed(1) + "% 已远离，中枢暂不构成支撑，等新中枢或重新站上再看");
  }
  return { entry: r(entry), stop: r(stop), target: r(target), where: where, stale: stale,
           /* v1.60.61：count 在笔中枢是笔数、段中枢是段数。旧版无条件写「N 段」，
              传进来的是笔中枢时就会把「12 笔」写成「12 段」。 */
           box: "中枢 " + box.ZD.toFixed(2) + "~" + box.ZG.toFixed(2) + "（"
             + (typeof box.seg_count === "number" ? (box.seg_count + " 段线段")
               : (typeof box.pen_count === "number" ? (box.pen_count + " 笔")
                 : ((box.count || 0) + " 笔"))) + "）",
           boxZG: box.ZG, boxZD: box.ZD, boxGG: GG, boxDD: DD,
           pos: pos };
}

function rvHoldOf(code){
  try {
    if (typeof rvTdLoad !== "function" || !code) return null;
    var list = rvTdLoad();
    var hit = null;
    list.forEach(function(t){
      if (!t || t.closed || !(t.qty > 0)) return;
      var c = String(t.code || "").replace(/^(sh|sz|bj)/i, "").toUpperCase();
      var k = String(code || "").replace(/^(sh|sz|bj)/i, "").toUpperCase();
      if (c === k) hit = t;
    });
    return hit;
  } catch(e) { return null; }
}

function rvHoldCap(h, cap, price, ctx){
  var out = { hold: true, cap: cap, structural: cap, why: [], gate: [], pnlPct: null, cost: null };
  if (!h) { out.hold = false; return out; }
  out.cost = isFinite(h.price) ? Number(h.price) : null;
  var px = isFinite(price) ? Number(price) : (isFinite(h.cur) ? Number(h.cur) : null);
  if (out.cost !== null && px !== null && out.cost > 0) out.pnlPct = Number(((px - out.cost) / out.cost * 100).toFixed(2));
  var zd = (ctx && ctx.plan && isFinite(ctx.plan.boxZD)) ? Number(ctx.plan.boxZD) : null;
  var sell = false;
  try {
    var cands = (ctx && ctx.cands) || [];
    cands.forEach(function(c){ if (String(c.dir) === "空" && String(c.type).indexOf("观察") < 0) sell = true; });
  } catch(e) {}
  out.sellPoint = sell;
  if (sell) { out.cap = 0; out.sellPoint = true; out.why.push("已出现本级别卖点：只减不加"); out.gate.push("卖出后要等新买点，不按「跌多了」回补"); }
  else if (zd !== null && px !== null && px < zd) { out.cap = 0; out.breached = true; out.why.push("现价 " + px.toFixed(2) + " 已跌破锚定中枢 ZD " + zd.toFixed(2) + "：结构失效"); out.gate.push("先止损或减仓，破位后不加仓"); }
  else if (out.pnlPct !== null && out.pnlPct < 0) { out.cap = 0; out.loss = true; out.why.push("持仓浮亏 " + out.pnlPct.toFixed(2) + "%：亏损不加仓"); out.gate.push("等结构重新确认（新中枢/三类买点）再谈加仓，不用摊平当理由"); }
  else if (out.pnlPct !== null) {
    out.why.push(cap === 0
      ? ("持仓浮盈 " + out.pnlPct.toFixed(2) + "%：结构上限 0 成，本档不加仓")
      : ("持仓浮盈 " + out.pnlPct.toFixed(2) + "%：按结构上限加，不超 " + cap + " 成"));
  }
  if (out.cap > cap) out.cap = cap;
  out.note = "动态上限 = 结构上限 " + cap + " 成与持仓纪律取小；持仓纪律只看浮亏/卖点/破位三件事";
  return out;
}

function rvSizeMax(txt){
  var t = String(txt || '');
  if (/T\s*仓|半仓滚动|滚动/.test(t)) return null;
  var m = t.match(/(\d+)\s*[–—~-]\s*(\d+)\s*成/);
  if (m) return Number(m[2]);
  var m1 = t.match(/^\s*(\d+)\s*成/);
  if (m1) return Number(m1[1]);
  return null;
}

function rvCapSizeText(txt, sm, cap){
  var s = String(txt || ''), orig = s.split('（')[0];
  var m = orig.match(/(\d+)\s*[–—~-]\s*(\d+)/);
  var lo = m ? Number(m[1]) : null;
  var head = (cap <= 0) ? '0 成' : ((lo !== null && lo < cap) ? (lo + '–' + cap + ' 成') : (cap + ' 成'));
  return head + '（结构上限 ' + cap + ' 成，原档 ' + orig + '）';
}

function rvAdviseCore(plan, ctx){
  if (!plan) return null;
  var pos = plan.pos, stale = plan.stale;
  var ZG = isFinite(plan.boxZG) ? plan.boxZG : null;
  var r2 = function(x){ return Number(x.toFixed(2)); };
  var price = (ctx && isFinite(ctx.price)) ? ctx.price : null;

  // 买入区间：给区间不给单点——单点成交不了，也没有容错
  var band = function(center, pct){
    pct = pct || 0.012;
    return [r2(center * (1 - pct)), r2(center * (1 + pct))];
  };
  /* v1.60.410：买区改成原文区间，不再用「入场价 ±1.2%」这种拍脑袋对称带。
     原文口径（chan-buy-sell-points.md L51-60）：三买是「次级别回抽最低点始终不跌破 ZG」，
     所以可执行买区的下沿就是上沿本身（破了就不成立，不是买区）；上沿取半个箱高，
     超过半个中枢高度已不是回抽而是追高。中枢内则按「下沿买、上沿卖」只给下沿上方一小段。 */
  var ZD0 = isFinite(plan.boxZD) ? plan.boxZD : null;
  var h0 = (ZD0 !== null && ZG !== null && ZG > ZD0) ? (ZG - ZD0) : null;
  var band3 = function(){                       // 三买 / 回抽不破上沿
    var hi = (h0 ? ZG + h0 * 0.5 : ZG * 1.015);
    /* v1.60.411：上沿再用「离开段前高」封顶。原文只约束「回抽不跌破 ZG」，
       没给上沿系数；半个箱高是工程值，但买在离开段前高之上属于追新高，不是回抽买点。 */
    var ph = null;
    if (ctx && ctx.pens && ctx.pens.length) {
      var n = ctx.pens.length;
      for (var i = Math.max(0, n - 3); i < n; i++) {
        var pd = ctx.pens[i];
        if (pd && isFinite(pd.high)) ph = (ph === null || pd.high > ph) ? pd.high : ph;
      }
    }
    if (ph !== null && ph > ZG && ph < hi) hi = ph;
    if (!(hi > ZG)) hi = ZG * 1.015;
    return [r2(ZG), r2(hi)];
  };
  var bandIn = function(){                      // 中枢内：下沿上方 1/4 箱高
    if (ZD0 === null) return band(plan.entry, 0.01);
    var hi = (h0 ? ZD0 + h0 * 0.25 : ZD0 * 1.01);
    if (!(hi > ZD0)) hi = ZD0 * 1.01;
    return [r2(ZD0), r2(hi)];
  };
  var bandWhy = function(b, kind){
    if (!b) return "";
    if (kind === "three") return "下沿=" + (ZG !== null ? ZG.toFixed(2) : b[0].toFixed(2)) +
      "（中枢上沿，跌破即三买不成立）；上沿=上沿+半个箱高，且不越过离开段前高，再往上属于追高";
    if (kind === "inside") return "下沿=" + (ZD0 !== null ? ZD0.toFixed(2) : b[0].toFixed(2)) +
      "（中枢下沿）；上沿取下沿上方 1/4 箱高，中枢中部不买";
    return "";
  };
  var tp2If = function(tp1, tp2){
    if (!tp2 || !isFinite(tp2) || !isFinite(tp1) || tp1 <= 0) return null;
    return (Math.abs(tp2 - tp1) / tp1 >= 0.01) ? r2(tp2) : null;
  };
  var inBand = function(p){
    return price !== null && price >= p[0] && price <= p[1];
  };
  var buyTxt = function(b, when){
    if (!b) return "不建仓";
    return b[0].toFixed(2) + "–" + b[1].toFixed(2) + "（" + when + "）";
  };

  /* ---------- 中枢上方且离上沿太远：不追高，等回踩 ----------
     v1.60.220：旧版把「距中枢超过 12%」一律当成中枢失效，向上突破也输出
     「只做反弹、波段仓位归零」，与同一张卡上的「盘整向上突破」正面冲突。
     向上远离仍是多头离开，只是现价离买区太远；结论应是等回抽，不是做反弹。 */
  if (stale && pos === "above") {
    var bAway = (ZG !== null) ? band3() : band(plan.entry);
    var awayPct = (ctx && isFinite(ctx.price) && plan.entry) ? ((ctx.price - plan.entry) / plan.entry * 100) : null;
    return {
      style: "中线（回踩确认，不追高）",
      cycle: "等回抽（不设时限；不回就不做）",
      posTxt: "现价在中枢上方" + (awayPct !== null ? " " + awayPct.toFixed(1) + "%" : "") + "，已远离上沿；当前不是买点",
      act: "等回抽到上沿 " + plan.entry.toFixed(2) + " 附近不破再进；不回抽就放弃，不追高。" +
           "跌破 " + plan.stop.toFixed(2) + " 说明离开段转弱",
      buy: buyTxt(bAway, "等回抽到上沿再进，不追高"),
      bandLo: bAway[0], bandHi: bAway[1], bandWhy: bandWhy(bAway, "three"), bandKind: "three",
      stop: r2(plan.stop),
      tp1: r2(plan.target),
      tp2: tp2If(r2(plan.target), plan.target + (plan.target - plan.entry) * 0.5),
      size: "0–3 成（回踩确认后再试，不追高）",
      entry: r2(plan.entry), target: r2(plan.target),
      box: plan.box, stale: true, staleDir: "above", levelWarn: plan.levelWarn || null
    };
  }

  /* ---------- 中枢下方且离下沿太远：只做反弹，给超短线 ---------- */
  if (stale && pos !== "above" && ctx && ctx.kl && ctx.kl.length >= 20) {
    var seg = ctx.kl.slice(-20), hi = -1e9, lo = 1e9;
    seg.forEach(function(k){
      if (isFinite(k.high) && k.high > hi) hi = k.high;
      if (isFinite(k.low) && k.low < lo) lo = k.low;
    });
    var b1 = [r2(lo), r2(lo * 1.02)];
    var mid = (lo + hi) / 2;
    /* v1.60.14 这里取的是本级别的 20 根 K 线，周线就是 20 周，文案不能写死「近20日」 */
    var lu = (function(lv){ lv = String(lv || "");
      if (/周/.test(lv)) return "周"; if (/月/.test(lv)) return "月";
      if (/季|年/.test(lv)) return "季"; return "日"; })(ctx && ctx.level);
    return {
      style: "超短线（只做反弹，不做波段）",
      cycle: "2–5 " + lu + "内（只做反弹）",
      posTxt: "现价在中枢下方，已跌破下沿且离得较远；中枢暂不构成支撑",
      act: "只看近 20 " + lu + "区间 " + lo.toFixed(2) + "–" + hi.toFixed(2) +
           "，跌破 " + lo.toFixed(2) + " 就停手；反弹到区间中位即走，不恋战",
      buy: buyTxt(b1, inBand(b1) ? "现价已在区间内，可小仓试" : "等回到下沿再试"),
      bandLo: b1[0], bandHi: b1[1], bandWhy: "反弹买区=近20" + lu + "最低点上方 2%，只做超短", bandKind: "bounce",
      stop: r2(lo * 0.97),
      tp1: r2(mid),
      tp2: tp2If(r2(mid), hi),
      size: "0–1 成（试单止损，不加仓）",
      entry: r2(lo), target: r2(hi),
      box: "近20" + lu + " " + lo.toFixed(2) + "~" + hi.toFixed(2),
      stale: true, staleDir: "below"
    };
  }

  /* ---------- 中枢上方：三买候选，中线 ---------- */
  if (!stale && pos === "above") {
    var bA = (ZG !== null) ? band3() : band(plan.entry);
    var inA = inBand(bA);
    return {
      style: inA ? "中线（波段做多）" : "中线（回踩确认，不追高）",
      cycle: inA ? "3–8 周（新中枢形成后重新评估）" : "等回抽（不设时限；不回就不做）",
      posTxt: "现价在中枢上方，回抽不破上沿即三买成立",
      act: "等回抽到上沿 " + plan.entry.toFixed(2) + " 附近不破再进；直接追高容易买在假突破，" +
           "跌破 " + plan.stop.toFixed(2) + " 说明三买失败",
      buy: buyTxt(bA, inA ? "现价已在区间内，可分批进" : "等回抽到上沿再进，不追高"),
      bandLo: bA[0], bandHi: bA[1], bandWhy: bandWhy(bA, "three"), bandKind: "three",
      stop: r2(plan.stop),
      tp1: r2(plan.target),
      tp2: tp2If(r2(plan.target), plan.target + (plan.target - plan.entry) * 0.5),
      size: inA ? "3–5 成（首笔五成，破位上沿加满）" : "0–3 成（回踩到上沿再试，不追高）",
      entry: r2(plan.entry), target: r2(plan.target),
      box: plan.box, stale: false, levelWarn: plan.levelWarn || null
    };
  }

  /* ---------- 中枢内部：区间震荡，短线高抛低吸 ---------- */
  if (!stale && pos === "inside") {
    var bI = bandIn();
    return {
      style: "短线（中枢内高抛低吸）",
      cycle: "3–8 个交易日",
      posTxt: "现价在中枢内震荡",
      act: "下沿 " + plan.entry.toFixed(2) + " 附近买、上沿 " + plan.target.toFixed(2) +
           " 附近卖，中间位置不动手；跌破 " + plan.stop.toFixed(2) + " 中枢破位，止损离场",
      buy: buyTxt(bI, inBand(bI) ? "现价已到下沿，可分批进" : "等回落到下沿再进"),
      bandLo: bI[0], bandHi: bI[1], bandWhy: bandWhy(bI, "inside"), bandKind: "inside",
      stop: r2(plan.stop),
      tp1: r2(plan.target),
      tp2: tp2If(r2(plan.target), plan.boxGG),
      size: "2–3 成（区间仓位，上沿减半）",
      entry: r2(plan.entry), target: r2(plan.target),
      box: plan.box, stale: false, levelWarn: plan.levelWarn || null
    };
  }

  /* ---------- 中枢下方：不建仓，等收复上沿 ---------- */
  var bNo = null;
  return {
    style: "空仓观望（结构不支持做多）",
    cycle: "不适用（未建仓）",
    posTxt: "现价在中枢下方，尚未收复上沿",
    act: "先不买。等站上 " + plan.target.toFixed(2) + " 并回抽不破，才符合三买条件；" +
         "在那之前任何反弹都只是中枢下方的弱势反抽",
    buy: "不建仓（等站上 " + plan.target.toFixed(2) + "）",
    /* v1.60.410：中枢下方没有买区——旧版记录会把这个 entry 当成「买入价」写进去，看着像可以买。 */
    bandLo: null, bandHi: null, bandKind: "none", noBuy: true,
    bandWhy: "现价在中枢下方，结构不支持做多；等站上 " + plan.target.toFixed(2) + " 并回抽不破才谈三买",
    stop: r2(plan.stop),
    tp1: r2(plan.target),
    tp2: null,
    size: "0 成（只观察）",
    entry: r2(plan.entry), target: r2(plan.target),
    box: plan.box, stale: false, levelWarn: plan.levelWarn || null
  };
}

function rvDownChain(pvArr, ZG, ZD, label){
  if (!pvArr || pvArr.length < 2) return null;
  var tolZ = Math.max(0.02, ZG * 0.003), tolD = Math.max(0.02, ZD * 0.003);
  /* v1.60.305：必须真的找到锚点那一座。找不到就返回 null——
     旧写法拿末位兜底，链尾与锚点不是同一座中枢，会拿别的箱体序列当证据（002026 就是这样被误拦的）。 */
  var k = -1, i;
  for (i = pvArr.length - 1; i >= 0; i--) {
    if (Math.abs(pvArr[i].ZG - ZG) <= tolZ && Math.abs(pvArr[i].ZD - ZD) <= tolD) { k = i; break; }
  }
  if (k < 0) return null;
  for (i = k + 1; i < pvArr.length; i++) {
    if (pvArr[i].ZG > pvArr[k].ZG && pvArr[i].ZD > pvArr[k].ZD)
      return { turned: true, steps: 0, txt: "", label: label, ovrMax: 0 };
  }
  var steps = 0, cur = k, nodes = [pvArr[k]], ovrMax = 0;
  while (cur > 0) {
    var prev = pvArr[cur - 1], now = pvArr[cur];
    var hp = Math.max(prev.ZG - prev.ZD, 1e-9), hn = Math.max(now.ZG - now.ZD, 1e-9);
    var ov = Math.min(prev.ZG, now.ZG) - Math.max(prev.ZD, now.ZD);
    var ovr = ov > 0 ? ov / Math.min(hp, hn) : 0;
    if (!(prev.ZG > now.ZG && prev.ZD > now.ZD)) break;
    if (ovr > 0.6) break;
    steps++; if (ovr > ovrMax) ovrMax = ovr;
    nodes.unshift(prev); cur--;
  }
  if (!steps) return { turned: false, steps: 0, txt: "", label: label, ovrMax: 0 };
  var txt = nodes.map(function(z){ return z.ZD.toFixed(2) + "–" + z.ZG.toFixed(2); });
  if (txt.length > 4) txt = [txt[0], "…"].concat(txt.slice(-2));
  return { turned: false, steps: steps, txt: txt.join(" → "), label: label, ovrMax: ovrMax };
}

function rvMultPlans(ctx){
  ctx = ctx || {};
  var ZG = ctx.ZG, ZD = ctx.ZD;
  if (!isFinite(ZG) || !isFinite(ZD) || ZG <= ZD) return null;
  var GG = isFinite(ctx.GG) ? ctx.GG : ZG, DD = isFinite(ctx.DD) ? ctx.DD : ZD;
  var price = isFinite(ctx.price) ? ctx.price : null;
  var h = Math.max(ZG - ZD, 0.0001);
  var r2 = function(x){ return Number(x.toFixed(2)); };
  var kl = ctx.kl || [];
  var amp = 0, seg = kl.slice(-5);
  if (seg.length){ seg.forEach(function(k){ amp += (k.high - k.low) / k.close * 100; }); amp = amp / seg.length; }
  if (!(amp > 0)) amp = 2;
  var ma5 = isFinite(ctx.ma5) ? ctx.ma5 : maAt(kl, 5);
  var ma20 = isFinite(ctx.ma20) ? ctx.ma20 : maAt(kl, 20);
  var ma60 = maAt(kl, 60), ma120 = maAt(kl, 120);
  var stale = !!ctx.stale;
  var cands = ctx.cands || [];
  var buys = cands.filter(function(c){ return c.dir === "多" && String(c.type).indexOf("观察") < 0; });
  var sells = cands.filter(function(c){ return c.dir === "空" && String(c.type).indexOf("观察") < 0; });
  var st = ctx.struct || {};
  var down = /下跌|破坏|向下/.test(String(st.effective_trend || st.trend || ""));
  var pos = price === null ? "inside" : (price > ZG ? "above" : (price < ZD ? "below" : "inside"));
  var staleAbove = stale && pos === "above";
  var staleBelow = stale && pos === "below";
  /* 未失效但现价已在买区上方 3% 以外：同样只能等回抽，不能按“破上沿加满”给仓位 */
  var farAbove = pos === "above" && price !== null && price > ZG * 1.03;
  var longUp = (ma60 !== null && ma120 !== null && ma60 > ma120 && price !== null && price > ma60);
  /* v1.60.291：中枢「算不算数」不看价格离得多近，看它在走势里的位置。
     trend_state=broken/breakout 且 breakout_dir=down 即正在走「向下离开段」；
     锚点中枢落在这段里（现价不在该中枢上方）就是下跌中继——ZD 只是这段的临时平衡点，
     不是上涨的支撑。旧版照 band(ZD) 给买区，等于把下跌段里的中枢当上涨的底。 */
  var trendState = String(st.trend_state || "");
  var downLeg = (String(st.breakout_dir || "") === "down") && (trendState === "broken" || trendState === "breakout");
  var segTxt = String(st.effective_trend || st.trend || "").replace(/（.*?）/g, "");
  /* v1.60.305：v292 的「窗口内最高中枢 + 连续两段上沿下降 + 10% 落差」是工程启发式，
     判的是「跌得够不够多」，不是原文的「走势类型」。这里改成逐座回溯的递归判据（见 rvDownChain）：
     相邻两座中枢 ZG、ZD 同时下移、重叠率 ≤ 60% 才算推进；锚点之后出现更高的中枢即视为已转折。 */
  var pvArr = null;
  if (/线段中枢|递归/.test(String(ctx.pivotSrc || "")) && ctx.pivotsMain && ctx.pivotsMain.length) pvArr = ctx.pivotsMain;
  else if (ctx.pivots && ctx.pivots.length) pvArr = ctx.pivots;
  else if (ctx.pivotsMain && ctx.pivotsMain.length) pvArr = ctx.pivotsMain;
  var pvIsMain = (pvArr === ctx.pivotsMain) && /线段中枢|递归/.test(String(ctx.pivotSrc || ""));
  var downInfo = rvDownChain(pvArr, ZG, ZD, pvIsMain ? "本级别中枢链" : "次级别中枢链");
  /* 级别递归：本级别（段中枢）链条不成链、且没被判「已转折」时，下探一级用笔中枢链。
     命中只标「次级别中枢链」，锚点与买区口径都不动。 */
  if (!downInfo || (!downInfo.steps && !downInfo.turned)) {
    var altArr = (pvArr === ctx.pivotsMain) ? ctx.pivots : ctx.pivotsMain;
    if (altArr && altArr.length >= 2 && altArr !== pvArr) {
      var alt = rvDownChain(altArr, ZG, ZD, pvIsMain ? "次级别中枢链" : "上一级中枢链");
      if (alt && alt.steps && !alt.turned) downInfo = alt;
    }
  }
  var midSeq = !!(downInfo && downInfo.steps > 0 && !downInfo.turned);
  var seqSteps = midSeq ? downInfo.steps : 0;
  var seqTxt = midSeq ? downInfo.txt : "";
  var seqBasis = midSeq ? downInfo.label : "";
  var midTag = downLeg ? "下跌中继" : "下跌趋势";
  var midWhy = downLeg
    ? ("「向下离开段」里的次级别中枢" + (midSeq ? "，且 " + seqSteps + " 段中枢依次下移：" + seqTxt : ""))
    : (seqSteps + " 段中枢依次下移：" + seqTxt);
  var midWhyFull = midWhy;
  var midFall = (downLeg || midSeq) && price !== null && pos !== "above";
  var band = function(c, pct){ pct = pct || 0.01; return [r2(c * (1 - pct)), r2(c * (1 + pct))]; };
  var zone = function(b){ return b ? (b[0].toFixed(2) + "–" + b[1].toFixed(2)) : "不建仓"; };

  /* 超短线 2–5 日：只吃本级别一段修复/反抽，不与趋势对抗 */
  var us;
  if (midFall){
    /* v1.60.291：下跌中继——下沿不是支撑，不给挂单价，只留压力位与二买/三买条件 */
    us = { buy: null, stop: null, tp1: null, tp2: null,
           cond: "锚点中枢 " + ZD.toFixed(2) + "–" + ZG.toFixed(2) + " 是" + midTag + "（" + midWhy + "），" +
                 "下沿 " + ZD.toFixed(2) + " 只是这段的震荡下界，不是上涨的支撑",
           act: "不按 " + ZD.toFixed(2) + " 挂买单；买点只认二买（回抽不创新低）或三买（站上 " + ZG.toFixed(2) +
                " 回抽不进中枢）；反弹到 " + ZG.toFixed(2) + " 附近是减仓位，不是加仓位" };
  } else if (staleBelow && kl.length >= 20){
    var lo = 1e9, hi = -1e9;
    kl.slice(-20).forEach(function(k){ if (k.high > hi) hi = k.high; if (k.low < lo) lo = k.low; });
    us = { buy: [r2(lo), r2(lo * 1.02)], stop: r2(lo * 0.97), tp1: r2((lo + hi) / 2), tp2: r2(hi),
           cond: "中枢已失效，只做近20日区间 " + r2(lo) + "–" + r2(hi) + " 的修复反弹，不当中线做",
           act: "跌破 " + r2(lo) + " 停手；到区间中位 " + r2((lo+hi)/2) + " 就走" };
  } else if (pos === "above"){
    var bUs = band(ZG, 0.008);
    us = { buy: bUs, stop: r2(ZG * 0.985), tp1: r2(Math.min(GG, price + h * 0.3)), tp2: r2(GG),
           cond: "回抽上沿 " + ZG.toFixed(2) + " 不破可做一段反抽（三买确认前的试探）",
           act: "只做一两根K线，破 " + r2(ZG * 0.985) + " 立刻走" };
  } else if (pos === "below"){
    /* v1.60.291：现价已在下沿下方，"回落到下沿再进"这句话就不成立——下沿在头顶，
       照抄 band(ZD) 等于让用户在 9% 高的位置挂单。这一档只给条件，不给挂单价。 */
    us = { buy: null, stop: null, tp1: null, tp2: null,
           cond: "现价 " + price.toFixed(2) + " 已在下沿 " + ZD.toFixed(2) + " 下方 " +
                 ((ZD - price) / price * 100).toFixed(1) + "%，贴下沿接的前提（价在中枢内）不成立",
           act: "等现价站回 " + ZD.toFixed(2) + " 上方并回抽不破，再谈这段反抽；现在买是接下跌，不是接支撑" };
  } else {
    us = { buy: band(ZD, 0.01), stop: r2(ZD * 0.98), tp1: r2(ZG * 0.99), tp2: r2(Math.min(GG, ZG + h * 0.15)),
           cond: "贴近下沿 " + ZD.toFixed(2) + " 接，博一段回到中枢内的反弹",
           act: "反弹到上沿下方 1% 就减，别拿到中枢上沿之外" };
  }

  /* 短线 3–8 日：中枢内高抛低吸（缠论高效买入法）
     v1.60.14：中枢失效时这一档也必须停手。旧版只在超短线做 stale 处理，
     短线仍用 band(ZD,0.01) 输出「7.30–7.44」——比现价 3.85 高 90% 的买区。 */
  var sh;
  if (midFall) {
    /* v1.60.291：中枢内高抛低吸的前提是「中枢仍有效」。下跌中继里做低吸，
       赌的是中枢还能回上沿，而实际更常见的是直接跌破下沿继续走。这一档不给买区。 */
    sh = { buy: null, stop: null, tp1: null, tp2: null,
           cond: "该中枢是" + midTag + "（" + segTxt + "），中枢内高抛低吸的前提（中枢仍有效）不成立",
           act: "只等二买/三买；" + ZG.toFixed(2) + " 当压力位，反弹到此不追；跌回 " + ZD.toFixed(2) + " 下方说明这段还没结束" };
  } else if (staleBelow) {
    sh = { buy: null, stop: null, tp1: null, tp2: null,
           cond: "已跌破中枢下沿且离得较远（现价距下沿 " + (isFinite(ZD) && price ? (Math.abs(ZD - price) / price * 100).toFixed(1) : "—") +
                 "%），短线档不参与",
           act: "要买只看超短线的区间反弹；等新中枢生成、现价回到中枢内再谈短线" };
  } else if (pos === "below"){
    /* v1.60.291：同上——现价在下沿下方时，短线档不得输出 band(ZD) 再给 2–3 成仓位 */
    sh = { buy: null, stop: null, tp1: null, tp2: null,
           cond: "现价在下沿 " + ZD.toFixed(2) + " 下方 " + ((ZD - price) / price * 100).toFixed(1) +
                 "%，中枢内高抛低吸的前提不成立",
           act: "等站回 " + ZD.toFixed(2) + " 上方、回抽不破再谈短线；在此之前任何反弹都只是中枢下方的弱势反抽" };
  } else if (staleAbove || farAbove) {
    sh = { buy: null, stop: null, tp1: null, tp2: null,
           cond: "现价在中枢上方且离上沿太远，短线不追高",
           act: "等回抽到 " + ZG.toFixed(2) + " 附近不破，再按中枢上沿做一段；不回抽就不做" };
  } else {
    sh = { buy: band(ZD, 0.01), stop: r2(Math.min(DD * 0.985, ZD * 0.975)), tp1: r2(ZG * 0.995), tp2: r2(GG),
           cond: "中枢 " + ZD.toFixed(2) + "–" + ZG.toFixed(2) + " 内做高抛低吸，区间被有效跌破则作废",
           act: "下沿买、上沿卖，中间不动手；有效跌破 " + r2(Math.min(DD * 0.985, ZD * 0.975)) + " 离场" };
  }

  /* 中线 3–8 周：三买/趋势延续，破上沿加满 */
  var mid;
  if (midFall){
    mid = { buy: null, stop: null, tp1: null, tp2: null, size: "0 成（" + midTag + "，不给中线仓）",
            cond: "锚点中枢是" + midTag + "，" + segTxt + "；中线三买要求「上破后回抽不进中枢」，这里连上破都没有",
            act: "等站上 " + ZG.toFixed(2) + " 并回抽不进中枢（三买）再谈；在此之前中线不看" };
  } else if (staleBelow){
    mid = { buy: null, stop: null, tp1: null, tp2: null, size: "0 成（跌破下沿，中线不进场）",
            cond: "已跌破中枢下沿且离得较远，中线仓位不参与", act: "等新的中枢重新生成再评估中线" };
  } else if (staleAbove){
    mid = { buy: band(ZG, 0.012), stop: r2(ZD - h * 0.15), tp1: r2(GG), tp2: r2(GG + h * 0.5),
            size: "0–3 成（回踩上沿确认后再试，不追高）",
            cond: "现价在中枢上方且离上沿太远；中线只在回抽 " + ZG.toFixed(2) + " 不破后成立",
            act: "等回抽 " + ZG.toFixed(2) + " 附近再进；不回抽就不做，跌破 " + r2(ZD - h * 0.15) + " 说明离开段转弱" };
  } else if (pos === "below"){
    /* v1.60.291：0 成档不给点位——旧版这里仍输出止损 DD*0.97 与目标 ZG/GG，
       用户会拿它去挂单，等于把"不建仓"读成了"到价就买" */
    mid = { buy: null, stop: null, tp1: null, tp2: null, size: "0 成（未收复上沿）",
            cond: "现价在中枢下方，中线须先站上 " + ZG.toFixed(2) + " 并回抽不破",
            act: "站上 " + ZG.toFixed(2) + " 回抽不破才进，否则只看不动" };
  } else if (farAbove){
    mid = { buy: band(ZG, 0.012), stop: r2(ZD - h * 0.15), tp1: r2(GG), tp2: r2(GG + h * 0.5),
            size: "0–3 成（等回抽上沿再试，不追高）",
            cond: "现价在中枢上方但已高于买区 3% 以外；中线只在回抽 " + ZG.toFixed(2) + " 不破后成立",
            act: "等回抽 " + ZG.toFixed(2) + " 附近再进；不回抽就不做，跌破 " + r2(ZD - h * 0.15) + " 说明离开段转弱" };
  } else {
    var bMid = pos === "above" ? band(ZG, 0.012) : band(ZD, 0.012);
    mid = { buy: bMid, stop: r2(ZD - h * 0.15), tp1: r2(GG), tp2: r2(GG + h * 0.5), size: "3–5 成（首笔五成，破位上沿加满）",
            cond: (pos === "above" && buys.length ? "已出买点（" + buys.map(function(b){ return b.type; }).filter(function(v,i,a){ return a.indexOf(v)===i; }).join("、") + "），回抽上沿不破即三买成立"
                  : (pos === "above" ? "在中枢上方，回抽上沿不破即三买成立" : "中枢内，等向上离开且回抽不进中枢")),
            act: "回抽 " + (pos === "above" ? ZG.toFixed(2) : ZD.toFixed(2)) + " 附近不破再进；跌破 " + r2(ZD - h * 0.15) + " 说明三买失败" };
  }

  /* 长线 2–6 月：周/月级方向 + 日线 60/120 均线，不追高
     v1.60.14：中枢失效时长线同样不给点位——旧版仍用 GG 给目标（9.68 / 12.1），
     在 3.85 的价位上等于要求先涨 150%~215%，这不是可执行建议。 */
  var lgBuy = null, lgStop = r2(Math.min(DD * 0.95, (ma120 || DD) * 0.97)), lgTp1 = r2(GG), lgTp2 = r2(GG * 1.25);
  var pn2 = function(x){ return (x === null || x === undefined || !isFinite(x)) ? "—" : Number(x).toFixed(2); };
  var lgAnchor = Math.max(DD, (ma60 || DD));
  if (isFinite(lgAnchor)) lgBuy = band(lgAnchor, 0.02);
  var lg;
  /* v1.60.291：MA60 未在 MA120 之上（或价在 MA60 之下）时，长线是"不建仓"档。
     旧版仍然输出 lgBuy 与「5 成以内」——于是出现「买区 17.72~18.44、仓位 5 成、
     现价 17.24 更低却说不建仓」的三重矛盾。不建仓就不该有点位。 */
  if (!longUp) { lgBuy = null; lgStop = null; lgTp1 = null; lgTp2 = null; }
  /* v1.60.291：下跌中继里长线同样不给点位——价位低只是下跌的结果，不是折价 */
  if (midFall) { lgBuy = null; lgStop = null; lgTp1 = null; lgTp2 = null; }
  if (midFall) {
    lg = { buy: null, stop: null, tp1: null, tp2: null, size: "0 成（" + midTag + "，不给长线仓）",
           cond: "锚点中枢是" + midTag + (down ? "，大级别仍是下跌" : "") + "；长线不做这段，价位低不代表该左侧接",
           act: "等本级别走出两个依次抬升的中枢（原文趋势成立）再谈长线；在此之前只观察" };
  } else if (staleBelow) {
    lg = { buy: null, stop: null, tp1: null, tp2: null, size: "0 成（跌破下沿，长线不建仓）",
           cond: "已跌破中枢下沿且离得较远，长线不给点位；等本级别新中枢生成、MA60 重新站上 MA120 再谈",
           act: "现在只观察，不左侧接；等新中枢和均线同时转好再谈长线" };
  } else {
    lg = { buy: lgBuy, stop: lgStop, tp1: lgTp1, tp2: lgTp2,
           size: longUp ? "5 成以内（不加杠杆、不满仓单票）" : "0 成（方向未转，先不建长线仓）",
           cond: (longUp ? "MA60 在 MA120 上方且价在 MA60 之上，月/周级方向向上"
                 : (down ? "大级别仍是下跌，长线只观察，不左侧接" : "大级别方向未定（MA60/MA120 未多头排列）")),
           act: (longUp ? "回落到 " + (lgBuy ? zone(lgBuy) : "MA60") + " 分批建长线仓，破 " + pn2(lgStop) + " 离场"
                 : "先不建长线仓：等 MA60（" + pn2(ma60) + "）上穿 MA120（" + pn2(ma120) + "）、且现价站上 MA60 再谈；"
                   + "在此之前长线档不给买区，价位低不代表该左侧接") };
  }

  /* 主推周期：按当前结构唯一指定，其余仅作参考 */
  var primary = staleBelow ? "超短线" : ((staleAbove || farAbove) ? "中线" : (down ? "短线" : ((pos === "above" && buys.length) ? "中线" : (pos === "inside" ? "短线" : (longUp ? "长线" : "超短线")))));
  /* v1.60.5：每档都要能对上现价——四档的差异恰恰在买区不同，只给头部一个现价，
     用户还得自己拿四组区间分别去减，等于没给。这里把每档买区中值与止损一起带下去。 */
  var midOf = function(b){
    return (b && b.length === 2 && isFinite(b[0]) && isFinite(b[1])) ? r2((b[0] + b[1]) / 2) : null;
  };
  var numOf = function(x){ return (isFinite(x) && Number(x) > 0) ? Number(x) : null; };
  /* v1.60.14 空档统一转「—」，避免 stale 档把 null 直接拼成 "null / null" */
  var pn = function(x){ return (x === null || x === undefined || !isFinite(x)) ? "—" : x; };
  /* v1.60.291：买区与仓位必须同时成立。现价不在区间里的时候，仓位不能写 2–3 成这样
     听起来"可买"的数字：在上方是没回抽到，在下方是区间已被跌破（作废）。 */
  var zState = function(b){
    if (!b || b.length !== 2 || price === null || !isFinite(b[0]) || !isFinite(b[1])) return "none";
    if (price < b[0]) return "below";
    if (price > b[1]) return "above";
    return "inside";
  };
  var zStateTxt = function(st){
    return st === "inside" ? "现价在区间内" : (st === "above" ? "未回抽到买区" : (st === "below" ? "已跌破买区·作废" : "—"));
  };
  /* v1.60.291：下跌中继档没有买区，但角标不能说「—」，要写明为什么没有 */
  var stTxt = function(b){ return (midFall && !b) ? (midTag + "·不给买区") : zStateTxt(zState(b)); };
  var guardSize = function(b, sz){
    var st = zState(b);
    /* 没有买区就不该有仓位：旧版 pos=below 时超短线 buy=null 却写「0–1 成」 */
    if (st === "none") return (/[1-9]/.test(String(sz)) ? "0 成（无买区，只观察）" : sz);
    if (st === "inside") return sz;
    if (st === "below") return "0 成（买区已被跌破，区间作废）";
    /* 现价在买区上方：计划仓位保留，但必须写成条件式——"回抽到 15.01–15.31 才生效"，
       不能再写成「2–3 成」让用户以为现在就能下单。 */
    var tok = String(sz).split("（")[0].trim();
    return tok + "（回抽到 " + b[0].toFixed(2) + "–" + b[1].toFixed(2) + " 才生效，现价未到）";
  };
  var items = [
    { k: "超短线", cycle: "2–5 个交易日", color: "#b34700", on: primary === "超短线",
      buy: zone(us.buy), stop: pn(us.stop), tp: pn(us.tp1) + " / " + pn(us.tp2),
      size: guardSize(us.buy, staleAbove ? "0 成（不追高，等回抽）" : (staleBelow ? "0–1 成（试单止损，不加仓）" : "0–1 成")),
      cond: us.cond, act: us.act, mid: midOf(us.buy), stopNum: numOf(us.stop),
      buyLo: (us.buy ? us.buy[0] : null), buyHi: (us.buy ? us.buy[1] : null), state: stTxt(us.buy) },
    { k: "短线", cycle: "3–8 个交易日", color: "#8a5200", on: primary === "短线",
      buy: zone(sh.buy), stop: pn(sh.stop), tp: pn(sh.tp1) + " / " + pn(sh.tp2),
      size: guardSize(sh.buy, !sh.buy ? "0 成（不参与）" : (staleBelow ? "0 成（跌破下沿，不参与）" : (staleAbove ? "0 成（不追高，等回抽）" : "2–3 成（到上沿减半）"))),
      cond: sh.cond, act: sh.act, mid: midOf(sh.buy), stopNum: numOf(sh.stop),
      buyLo: (sh.buy ? sh.buy[0] : null), buyHi: (sh.buy ? sh.buy[1] : null), state: stTxt(sh.buy) },
    { k: "中线", cycle: "3–8 周", color: UP_C, on: primary === "中线",
      buy: zone(mid.buy), stop: pn(mid.stop), tp: pn(mid.tp1) + " / " + pn(mid.tp2), size: guardSize(mid.buy, mid.size),
      cond: mid.cond, act: mid.act, mid: midOf(mid.buy), stopNum: numOf(mid.stop),
      buyLo: (mid.buy ? mid.buy[0] : null), buyHi: (mid.buy ? mid.buy[1] : null), state: stTxt(mid.buy) },
    { k: "长线", cycle: "2–6 个月", color: "#1a5fb4", on: primary === "长线",
      buy: zone(lg.buy), stop: pn(lg.stop), tp: pn(lg.tp1) + " / " + pn(lg.tp2), size: guardSize(lg.buy, lg.size),
      cond: lg.cond, act: lg.act, mid: midOf(lg.buy), stopNum: numOf(lg.stop),
      buyLo: (lg.buy ? lg.buy[0] : null), buyHi: (lg.buy ? lg.buy[1] : null), state: stTxt(lg.buy) }
  ];
  /* v1.60.291：四档都没到买区时，必须有一句话解释"为什么四个都是 0 成"，
     否则用户只会看到一堆买区数字和 0 成，以为页面自相矛盾。 */
  var allOut = items.every(function(it){ return it.state === "—" || it.state.indexOf("在区间内") < 0; });
  var gateNote = null;
  if (midFall) {
    /* v1.60.291：四档一律不给买区时，不能沿用"回抽到买区才生效"——那是有买区时的说法。
       这里要给的是"为什么四个都没有买区"。 */
    gateNote = "四档均不给买区（现价 " + r2(price) + "）：锚点中枢 " + r2(ZD) + "–" + r2(ZG) + " 是" +
               midTag + "（" + midWhy + "），" +
               "它的下沿只是这段的震荡下界，不是上涨的支撑。买点要等二买（回抽不创新低）或三买（站上 " + r2(ZG) +
               " 回抽不进中枢）——不是「价格更低所以更该买」，这段里的低价是下跌的结果，不是折价。";
  } else if (price !== null && allOut) {
    gateNote = "四档均未到买区（现价 " + r2(price) + "）：上面写的仓位是「回抽到各自买区才生效」的额度，"
             + "不是现在就能下的单；现价落进哪一档区间，那一档才生效，其余继续等。";
  }
  if (!midFall && price !== null && pos === "below") {
    gateNote = (gateNote ? gateNote + " " : "") + "现价在中枢 " + r2(ZD) + "–" + r2(ZG) +
      " 下方，这是中枢被向下离开，不是「比买区便宜」：贴下沿接的前提（价在中枢内）已消失，便宜不等于折价。";
  }
  return { items: items, primary: primary, ZG: r2(ZG), ZD: r2(ZD), GG: r2(GG), DD: r2(DD), gateNote: gateNote,
           anchors: { zd: r2(ZD), ma60: ma60 ? r2(ma60) : null, ma120: ma120 ? r2(ma120) : null, dd: r2(DD) },
           longUp: !!longUp, midFall: !!midFall, midSeq: !!midSeq, seqTxt: (midSeq ? seqTxt : null), seqSteps: seqSteps,
           seqBasis: seqBasis, midTag: midTag, midWhy: midWhy,
           trendState: trendState, segTxt: segTxt, 
           price: price === null ? null : r2(price), priceSrc: ctx.priceSrc || null,
           pos: pos, stale: stale, amp: r2(amp), ma60: ma60 ? r2(ma60) : null, ma120: ma120 ? r2(ma120) : null,
           buys: buys.length, sells: sells.length, trend: String(st.effective_trend || st.trend || "") };
}

function rvMultFromAnalysis(d, klines){
  if (!d) return null;
  /* v1.60.14 与 rvCtxFromAnalysis 同口径：四周期也必须用本级别中枢 */
  var pv = (d.pivots_seg && d.pivots_seg.length) ? d.pivots_seg
         : ((d.pivots_main && d.pivots_main.length) ? d.pivots_main : (d.pivots || []));
  if (!pv.length) return null;
  var box = pv[pv.length - 1];
  var kl = klines || [];
  var last = function(arr){ return (arr && arr.length) ? arr[arr.length - 1] : null; };
  var ps = rvPriceAndSrc(d, kl, (d.meta && d.meta.code) || "");
  /* v1.60.14 stale 不能写死 false：中枢失效时四周期同样必须停手 */
  var devm = (ps.price && isFinite(box.ZD)) ? Math.abs(box.ZD - ps.price) / ps.price * 100 : 0;
  var multOne = rvMultPlans({
    price: ps.price, priceSrc: ps.src,
    ZG: box.ZG, ZD: box.ZD, GG: box.GG, DD: box.DD,
    kl: kl, cands: d.buy_sell_candidates || [], struct: d.structure || {},
    ma5: last(d.ma && d.ma.ma5), ma20: last(d.ma && d.ma.ma20), stale: devm > 12
  });
  var rcCap = (d.rec_chain && d.rec_chain.bias && isFinite(d.rec_chain.bias.cap)) ? d.rec_chain.bias.cap : null;
  /* v299：动态上限也要压到四档 */
  if (rcCap !== null) {
    var code4 = (d.meta && d.meta.code) || "";
    var h4 = rvHoldOf(code4);
    if (h4) {
      var hc4 = rvHoldCap(h4, rcCap, isFinite(ps.price) ? ps.price : null,
        { plan: { boxZD: box.ZD }, cands: (d.buy_sell_candidates || []) });
      rcCap = hc4.cap;
    }
  }
  return rvCapMult(multOne, rcCap);
}

function rvAdviseFromStruct(plan, ctx){
  var base = rvAdviseCore(plan, ctx);
  if (!base) return null;
  var c = ctx || {};
  /* v1.60.305：上限来自递归链（段级定方向），档位来自级别内点位（笔级定时机）。
     旧版两张卡各说各话：段级下跌时四档仍可能给 5 成。这里统一压顶。 */
  var rcB = (c.recChain && c.recChain.bias) ? c.recChain.bias : null;
  base.recCap = (rcB && isFinite(rcB.cap)) ? Number(rcB.cap) : null;
  base.holdCap = null;
  if (base.recCap !== null) {
    var hd = rvHoldOf(c.code);
    if (hd) {
      var hc = rvHoldCap(hd, base.recCap, isFinite(c.price) ? c.price : null, c);
      base.holdCap = hc; base.recCap = hc.cap;
    }
  }
  base.price = (isFinite(c.price) ? Number(c.price.toFixed(2)) : null);   // v1.60.3：操作建议里带现价
  base.priceSrc = c.priceSrc || null;                                     // v1.60.4：现价是实时还是收盘，必须写在页面上
  base.mult = rvMultPlans({
    price: isFinite(c.price) ? c.price : null, priceSrc: c.priceSrc || null,
    ZG: plan.boxZG, ZD: plan.boxZD, GG: plan.boxGG, DD: plan.boxDD,
    kl: c.kl || [], cands: c.cands || [], struct: c.struct || {},
    pivots: c.pivots || [], pivotsMain: c.pivotsMain || [], pivotSrc: plan.pivotSrc || "",
    ma5: c.ma5, ma20: c.ma20, stale: plan.stale
  });
  /* v299：必须用取小后的 recCap，不能用 rcB.cap */
  if (base.recCap !== null) rvCapAdvise(base, base.mult, { cap: base.recCap });
  return base;
}

function rvCapAdvise(adv, mult, bias){
  var cap = bias.cap;
  if (adv) {
    var sm = rvSizeMax(adv.size);
    adv.sizeMax = sm;
    if (sm !== null && sm > cap) {
      adv.sizeOrig = adv.size; adv.size = rvCapSizeText(adv.size, sm, cap); adv.sizeCapped = true;
    }
  }
  var items = (mult && mult.items) || [], hit = 0, orig = [];
  items.forEach(function(it){
    var s = rvSizeMax(it.size);
    it.sizeMax = s;
    if (s !== null && s > cap) {
      it.sizeOrig = it.size; it.size = rvCapSizeText(it.size, s, cap); it.sizeCapped = true;
      hit++; orig.push(it.k + ' ' + it.sizeOrig);
    }
  });
  if (mult) {
    mult.recCap = cap;
    var smax = -1;
    items.forEach(function(it){ if (it.sizeMax !== null && it.sizeMax !== undefined) smax = Math.max(smax, it.sizeMax); });
    if (hit) mult.capNote = '结构上限 ' + cap + ' 成：四档有 ' + hit + ' 档超过上限，已压到 ' + cap +
      ' 成（' + orig.join('；') + '）。上限由段级/笔级联立给出，不随点位放宽。';
    else mult.capNote = '结构上限 ' + cap + ' 成：四档' + (smax >= 0 ? '最高 ' + smax + ' 成，均未超上限' : '仓位均不超上限') +
      '。上限由段级/笔级联立给出，不随点位放宽。';
  }
}

function rvCapMult(mult, cap){
  if (!mult || !isFinite(cap)) return mult;
  rvCapAdvise({ size: '' }, mult, { cap: Number(cap) });
  return mult;
}

function rvLevelAuditText(items){
  if (!items || items.length < 2) return "";
  var out = [];
  for (var i = 1; i < items.length; i++) {
    var hiItem = items[i - 1], loItem = items[i];
    if (!hiItem || !loItem) continue;
    try {
      var hi = rvCtxFromAnalysis(hiItem.res, hiItem.kl, hiItem.lv);
      var lo = rvCtxFromAnalysis(loItem.res, loItem.kl, loItem.lv);
      if (!hi || !lo) continue;
      var hz = hi.plan.boxZD, hg = hi.plan.boxZG, lz = lo.plan.boxZD, lg = lo.plan.boxZG;
      if (![hz, hg, lz, lg].every(function(x){ return isFinite(x); })) continue;
      var hName = String(hiItem.lv || "高一级"), lName = String(loItem.lv || "次一级");
      var hBox = hz.toFixed(2) + "~" + hg.toFixed(2), lBox = lz.toFixed(2) + "~" + lg.toFixed(2);
      if (lz > hg) {
        out.push(lName + " " + lBox + " 位于" + hName + " " + hBox + " 上方（向上离开）");
      } else if (lg < hz) {
        out.push('<span style="color:#c62828;font-weight:600">级别倒挂：' + lName + " " + lBox
          + " 低于" + hName + " " + hBox + "，该级别买点无效，按 0 成</span>");
      } else if (lz >= hz && lg <= hg) {
        out.push(lName + " " + lBox + " 包含在" + hName + " " + hBox + " 内");
      } else {
        out.push(lName + " " + lBox + " 与" + hName + " " + hBox + " 部分重叠");
      }
    } catch (e) {}
  }
  return out.join("；");
}

function rvCtxFromAnalysis(d, kl, lvName){
  if (!d || !kl || !kl.length) return null;
  /* v1.60.14 操作建议必须锚在「本级别中枢」：段中枢（线段构成，原文口径）优先，
     其次主口径，最后才是笔中枢。旧版直接取 d.pivots（笔中枢）最后一项，
     600733 周线便取到 7.37~8.90（level_offset=-1 的次级别中枢），
     与结构框里的 5.92~8.00 不是同一个中枢。 */
  /* v1.60.222：先取现价，再把现价交给 mainPivotOf —— 段中枢离现价超过 12% 时
     回退最近笔中枢，否则日线会一直锚在 4.58~4.81 这种很多年前的老箱体上。 */
  var ps = rvPriceAndSrc(d, kl, (d.meta && d.meta.code) || "");
  var price = (ps.price !== null && isFinite(ps.price)) ? ps.price : (kl.length ? kl[kl.length - 1].close : null);
  var mo = mainPivotOf(d, price);
  if (!mo) return null;
  var pv = mo.pivots, pivotSrc = mo.src, box = mo.box;
  var plan = rvPlanFromBox(box, price);
  if (!plan) return null;
  plan.pivotSrc = pivotSrc;
  plan.pivotFallback = mo.fallback || null;
  plan.box += " ｜ " + pivotSrc;
  /* v1.60.150：锚定中枢级别 +1 时必须红字报出，否则「本级别中枢」这句话本身是错的 */
  plan.levelOffset = (typeof mo.off === "number") ? mo.off : 0;
  plan.levelWarn = mo.warn || null;
  var last = function(a){ return (a && a.length) ? a[a.length - 1] : null; };
  return { plan: plan, price: price, priceSrc: ps.src, kl: kl, cands: (d.buy_sell_candidates || []),
           /* v1.60.411：把本级别笔也带进来——买区上沿要用「离开段前高」封顶，不能只按箱高拍系数 */
           pens: (d.pens || []),
           pivots: (d.pivots || []), pivotsMain: (d.pivots_main || []), pivotSrc: pivotSrc,
           struct: (d.structure || {}), ma5: last(d.ma && d.ma.ma5), ma20: last(d.ma && d.ma.ma20),
           level: lvName || "", recChain: (d.rec_chain || null), code: ((d.meta && d.meta.code) || "") };
}

function rvOpStance(adv, ctx){
  var plan = ctx.plan, p = ctx.price;
  var e = (adv && adv.entry !== null && adv.entry !== undefined && isFinite(Number(adv.entry)) && Number(adv.entry) > 0) ? Number(adv.entry) : null;
  var stop = (adv && isFinite(Number(adv.stop))) ? Number(adv.stop) : null;
  var stopTxt = (stop !== null ? stop.toFixed(2) : "止损位");
  var num2 = function(x, fb){ return (x !== null && x !== undefined && isFinite(Number(x))) ? Number(x).toFixed(2) : (fb || "目标位"); };
  if (plan.stale && plan.pos !== "above") {
    return { key: "只做反弹", color: "#b45309",
      line: "已跌破中枢下沿，波段仓位归零；只做超跌反弹，跌破 " + stopTxt + " 停手，不补仓。" };
  }
  if (p !== null && p !== undefined && isFinite(Number(p)) && stop !== null && Number(p) <= stop) {
    return { key: "先离场", color: "#c62828",
      line: "现价 " + Number(p).toFixed(2) + " 已跌破止损 " + stop.toFixed(2) + "，先离场，不补仓、不抄底。" };
  }
  if (/空仓/.test(String(adv.style || ""))) {
    return { key: "观望", color: "#6b7078",
      line: "暂不建仓；等站上 " + num2(adv.target) + " 并回抽不破，才符合做多条件。" };
  }
  if (/超短线/.test(String(adv.style || ""))) {
    return { key: "只做反弹", color: "#b45309",
      line: "只在近 20 根区间下沿试反弹，跌破 " + stopTxt + " 停手；到区间中位即走。" };
  }
  if (/中线/.test(String(adv.style || ""))) {
    if (p !== null && e !== null && Number(p) > e * 1.03) {
      return { key: "等回踩", color: "#1a56a0",
        line: "不追高：现价高于买区，等回抽 " + e.toFixed(2) + " 附近不破再进；跌破 " + stopTxt + " 视为三买失败。" };
    }
    if (p !== null && e !== null && Math.abs(Number(p) - e) / e <= 0.03) {
      return { key: "可试单", color: "#137333",
        line: "现价已在买区，可按仓位分批试单；跌破 " + stopTxt + " 止损，不加仓。" };
    }
    return { key: "等回踩", color: "#1a56a0",
      line: "现价在买区下方，先等止跌并回到 " + e.toFixed(2) + " 附近，不提前接。" };
  }
  if (/短线/.test(String(adv.style || ""))) {
    return { key: "区间操作", color: "#1a56a0",
      line: "下沿 " + (e !== null ? e.toFixed(2) : "买区") + " 附近买、上沿 " + num2(adv.target) + " 附近卖；跌破 " + stopTxt + " 离场。" };
  }
  return { key: "按计划执行", color: "#1a56a0", line: esc(adv.act) };
}

function rvThirdState(cands, kw){
  var hit = null;
  (cands || []).forEach(function(c){
    if (!hit && String(c.type || "").indexOf(kw) >= 0) hit = c;
  });
  if (!hit) return { state: "none", c: null };
  if (String(hit.type || "").indexOf("观察") >= 0) return { state: "watch", c: hit };
  if (hit.actionability === "tradeable") return { state: "formed", c: hit };
  return { state: "pending", c: hit };
}

function rvWindowThirdHit(nn, side, key){
  var arr = (nn && nn.windowHits && nn.windowHits[side]) || [];
  for (var i = 0; i < arr.length; i++) if (arr[i] && arr[i].key === key) return arr[i];
  return null;
}

function rvPivotRoute(plan, cands, adv, nn){
  var tb = rvThirdState(cands, "三买"), ts = rvThirdState(cands, "三卖");
  var wb = rvWindowThirdHit(nn, "buy", "three"), ws = rvWindowThirdHit(nn, "sell", "three");
  if (plan.stale) {
    if (plan.pos === "above") {
      return "中枢之上 · 现价离上沿太远：不追高，等回抽到中枢上沿附近再看三买；不回抽就不做。";
    }
    if (plan.pos === "below") {
      return "中枢之下 · 已跌破下沿且离得较远：只做超跌反弹，等新中枢成形后再谈三买/三卖。";
    }
    return "中枢内但离下沿较远：按区间上沿减、下沿买，不追中间。";
  }
  if (plan.pos === "above") {
    if (tb.state === "formed") return "中枢之上 · 三买已形成：最好在刚形成时介入；已经离买点不远，也可以介入。";
    /* v1.60.212：选股按回看窗口命中三买，分析结构候选仍可能只到「观察」；
       不能在公式卡写「窗口内三买」的同时，路线卡又说「三买未形成」。 */
    if (wb) return "中枢之上 · 三买命中（窗口内 " + wb.age + " 根前，" + (tb.state === "none" ? "结构待确认" : "候选待确认") + "）：形态已出现，不追高；等回踩买区并站稳再试单，跌破止损视为三买失败。";
    return "中枢之上 · 三买未形成：上涨段本身没有操作机会；等回调出来的第三买点，不追高。";
  }
  if (plan.pos === "below") {
    if (ts.state === "formed") return "中枢之下 · 三卖已形成：等次级别走势完成再动手；完成的标志是次级别出现第一买点。";
    if (ws) return "中枢之下 · 三卖命中（窗口内 " + ws.age + " 根前，" + (ts.state === "none" ? "结构待确认" : "候选待确认") + "）：形态已出现，不抢反弹；等反弹结束或次级别完成再处理。";
    return "中枢之下 · 三卖未形成：不操作；或按次级别走势的背驰确定反弹点，只做短线反弹。";
  }
  var range = /区间|短线/.test(String((adv && adv.style) || ""));
  return range
    ? "中枢之中 · 可操作：按盘整背驰与次级别走势做中枢震荡，下沿买、上沿卖，中间不动手。"
    : "中枢之中 · 不操作：等向上或向下破坏中枢后，出现第三买点/第三卖点再动手。";
}

function rvCutText(s, n){
  s = String(s || "").replace(/\s+/g, " ");
  return s.length > n ? s.slice(0, n) + "…" : s;
}

function rvT0FromPlan(r, livePrice, nn){
  if (!r || !r.plan) return null;
  var plan = r.plan, kl = r.kl || [], cands = r.cands || [], st = r.struct || {};
  var winBuyTxt = "";
  try {
    var wb = (nn && nn.windowHits && nn.windowHits.buy) || [];
    if (wb.length) winBuyTxt = wb[0].label + wb[0].age + "根前";
  } catch (e) { winBuyTxt = ""; }
  var price = (livePrice !== undefined && isFinite(livePrice)) ? livePrice : r.price;
  var winNote = winBuyTxt ? "（窗口内 " + winBuyTxt + " 只是形态记忆，不是当前触发买点）" : "";
  var ZG = isFinite(plan.boxZG) ? plan.boxZG : null;
  var ZD = isFinite(plan.boxZD) ? plan.boxZD : null;
  var ma5 = isFinite(r.ma5) ? r.ma5 : null;
  var r2 = function(x){ return Number(x.toFixed(2)); };
  var buys = cands.filter(function(c){ return c.dir === "多" && String(c.type).indexOf("观察") < 0; });
  var sells = cands.filter(function(c){ return c.dir === "空" && String(c.type).indexOf("观察") < 0; });
  var amp = 0, seg = kl.slice(-5);
  if (seg.length) {
    seg.forEach(function(k){ amp += (k.high - k.low) / k.close * 100; });
    amp = amp / seg.length;
  }

  // 中阴：缠论明确要求减少操作，做T双向挨打
  if (st.mid_yin) {
    return { mode: "禁做T（中阴阶段）", reason: "走势类型转换的中阴期多空齐杀，缠论要求减少操作；这时做T容易两头挨打。", ok: false, amp: amp };
  }
  // 远离中枢：方向不同，T+0 也不同
  if (plan.stale) {
    if (plan.pos === "above") {
      return { mode: "只做反T（冲高减，回踩买）", ok: true, amp: amp,
        reason: "现价在中枢（" + plan.box + "）上方且离上沿较远：结构没坏，但当前不是回踩买点；不追高、不加仓，只做冲高减、回踩买回。" + winNote,
        sellZone: (price !== null ? "现价 " + r2(price) + " 上方 2%~3% 分批减" : "冲高 2%~3% 分批减"),
        buyZone: ZG !== null ? ("回抽中枢上沿 " + r2(ZG) + " 附近买回") : (ma5 ? "回落到 5 日线 " + r2(ma5) + " 附近买回" : "回落 3%~5% 买回"),
        size: "T 仓 ≤ 三成（底仓不动，不追高加仓）",
        target: "单次 1%~2% 即走，不回抽就不补" };
    }
    return { mode: "只做反T（反弹减，不追买）", ok: true, amp: amp,
      reason: "最近中枢（" + plan.box + "）已跌破且离下沿较远，结构不支持加仓，只能拿反弹做减仓、回落再买回同等数量。",
      sellZone: (price !== null ? "现价 " + r2(price) + " 上方 2%~3% 分批减" : "反弹 2%~3% 分批减"),
      buyZone: ma5 ? "回落到 5 日线 " + r2(ma5) + " 附近买回" : "回落 3%~5% 买回",
      size: "T 仓 ≤ 三成（底仓不动）",
      target: "单次 1%~2% 即走（跌破状态下不贪）" };
  }
  // 现价在中枢上方但已高于买区 3% 以外：不加仓，只做冲高减、回踩买回
  if (plan.pos === "above" && ZG !== null && price !== null && price > ZG * 1.03) {
    return { mode: "只做反T（冲高减，回踩买）", ok: true, amp: amp,
      reason: "现价在中枢（" + plan.box + "）上方且已高于买区，结构没坏，但当前不是回踩买点；不追高、不加仓，只做冲高减、回踩买回。" + winNote,
      sellZone: "现价 " + r2(price) + " 上方 2%~3% 分批减",
      buyZone: "回抽中枢上沿 " + r2(ZG) + " 附近买回",
      size: "T 仓 ≤ 三成（底仓不动，不追高加仓）",
      target: "单次 1%~2% 即走，不回抽就不补" };
  }
  // 有买点且不属下跌趋势 → 正T
  if (buys.length && !/下跌|破坏|向下/.test(String(st.effective_trend || st.trend || ""))) {
    return { mode: "正T（先买后卖）", ok: true, amp: amp,
      reason: "本级别有买点支撑（" + buys.map(function(b){ return b.type; }).filter(function(v,i,a){ return a.indexOf(v)===i; }).join("、") + "），大方向允许低吸高抛。",
      buyZone: ZD !== null ? ("中枢下沿 " + r2(ZD) + " ~ " + r2(ZD * 1.01)) : (ma5 ? ("5 日线 " + r2(ma5) + " 附近") : "—"),
      sellZone: ZG !== null ? ("中枢上沿 " + r2(ZG * 0.99) + " ~ " + r2(ZG)) : "前高附近",
      size: "半仓滚动：底仓 50% 不动，T 仓 ≤30%",
      target: "单次 1%~3%（至少覆盖手续费 0.1%~0.15%）" };
  }
  // 转弱或有卖点 → 反T
  if (/下跌|破坏|向下/.test(String(st.effective_trend || st.trend || "")) || sells.length) {
    return { mode: "反T（先卖后买，降仓防跌）", ok: true, amp: amp,
      reason: (winBuyTxt ? "本级别当前无触发买点支撑（窗口内 " + winBuyTxt + " 只是形态记忆）" : "本级别无买点支撑") +
        (sells.length ? "且出现卖点（" + sells.map(function(b){ return b.type; }).join("、") + "）" : "，走势偏弱") +
        "，只做反T，不做正T加仓。",
      sellZone: ZG !== null ? ("中枢上沿 " + r2(ZG * 0.99) + " ~ " + r2(ZG) + " 分批减") : "反抽 5 日线附近减",
      buyZone: ZD !== null ? ("中枢下沿 " + r2(ZD) + " 附近买回") : "回落 3%~5% 买回",
      size: "T 仓 ≤ 三成（先减后买，保持底仓数量）",
      target: "单次 1%~2%，收盘前必须买回" };
  }
  // 其余：区间边缘才动手
  return { mode: "观望（结构未给方向）", ok: true, amp: amp,
    reason: "当前无明确买卖点，做T方向不明；等次级别一买/一卖出现再做。",
    buyZone: ZD !== null ? ("只在跌到中枢下沿 " + r2(ZD) + " 附近才小仓接") : "—",
    sellZone: ZG !== null ? ("只在中枢上沿 " + r2(ZG) + " 附近才减") : "—",
    size: "0~1 成（试单，不加仓）",
    target: "差价 1% 即可，不恋战" };
}

function rvMiniChart(r, livePrice, lvName){
  /* 复盘标的库的「缠论结构图」：最近 90 根日线 + 最近中枢 + 现价 + 最近买卖点
     pens 的字段是 start_idx / end_idx（不是 start_index），写错会让中枢矩形铺满全宽 */
  if (!r || !r.kl || r.kl.length < 20) return "";
  var kl = r.kl, pens = r.pens || [], pv = r.pivots || [];
  var n = Math.min(90, kl.length), off = kl.length - n;
  var seg = kl.slice(off);
  var lo = Infinity, hi = -Infinity;
  seg.forEach(function(b){ lo = Math.min(lo, b.low); hi = Math.max(hi, b.high); });
  if (!isFinite(lo) || !isFinite(hi) || hi <= lo) return "";

  var box = pv.length ? pv[pv.length - 1] : null;
  var showP = (isFinite(livePrice) && livePrice > 0) ? livePrice : r.price;
  if (box && isFinite(box.ZD) && isFinite(box.ZG)) { lo = Math.min(lo, box.ZD); hi = Math.max(hi, box.ZG); }
  if (isFinite(showP)) { lo = Math.min(lo, showP); hi = Math.max(hi, showP); }
  var padY = (hi - lo) * 0.08; lo -= padY; hi += padY;

  var W = 300, H = 96, L = 5, R = 6, T = 12, B = 14;
  function X(i){ return L + (W - L - R) * (i / Math.max(1, n - 1)); }
  function Y(v){ return T + (H - T - B) * (1 - (v - lo) / (hi - lo)); }
  function clampY(v){ return Math.max(9, Math.min(H - 6, v)); }

  var g = [];
  g.push('<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="#fff" stroke="#eceff1"/>');

  // 中枢矩形
  if (box && isFinite(box.ZG) && isFinite(box.ZD)){
    var ps = pens[box.pen_start], pe = pens[box.pen_end];
    var i0 = (ps && isFinite(ps.start_idx)) ? ps.start_idx - off : 0;
    var i1 = (pe && isFinite(pe.end_idx)) ? pe.end_idx - off : n - 1;
    var fx = Math.max(0, Math.min(n - 1, i0));
    var tx = Math.max(0, Math.min(n - 1, i1));
    if (tx - fx < 8) tx = Math.min(n - 1, fx + 10);
    var bx0 = X(fx), bx1 = X(tx);
    g.push('<rect x="' + bx0.toFixed(1) + '" y="' + Y(box.ZG).toFixed(1) + '" width="' +
           Math.max(6, bx1 - bx0).toFixed(1) + '" height="' + Math.max(2, Y(box.ZD) - Y(box.ZG)).toFixed(1) +
           '" fill="#fff3e0" fill-opacity="0.9" stroke="#b34700" stroke-width="0.9"/>');
  }

  // K 线影线
  seg.forEach(function(b, i){
    var up = b.close >= b.open;
    g.push('<line x1="' + X(i).toFixed(1) + '" y1="' + Y(b.high).toFixed(1) + '" x2="' + X(i).toFixed(1) +
           '" y2="' + Y(b.low).toFixed(1) + '" stroke="' + (up ? "#b3261e" : "#137333") + '" stroke-width="1" opacity="0.4"/>');
  });

  // 收盘折线
  var pts = seg.map(function(b, i){ return X(i).toFixed(1) + "," + Y(b.close).toFixed(1); }).join(" ");
  g.push('<polyline points="' + pts + '" fill="none" stroke="#1558b0" stroke-width="1.3"/>');

  // 现价（用实时报价，不是最后一根收盘）
  if (isFinite(showP) && showP >= lo && showP <= hi){
    var py = Y(showP);
    g.push('<line x1="' + L + '" y1="' + py.toFixed(1) + '" x2="' + (W - R) + '" y2="' + py.toFixed(1) +
           '" stroke="#2f5d8a" stroke-width="0.9" stroke-dasharray="3 2"/>');
    g.push('<rect x="' + (W - R - 60) + '" y="' + clampY(py + 2).toFixed(1) + '" width="58" height="10" fill="#fff" fill-opacity="0.86"/>');
    g.push('<text x="' + (W - R - 3) + '" y="' + clampY(py + 10).toFixed(1) +
           '" font-size="7.5" fill="#2f5d8a" text-anchor="end">现价 ' + showP.toFixed(2) + '</text>');
  }

  // 中枢上下沿：贴左侧并加白底，避免压在折线上看不清
  if (box && isFinite(box.ZG)){
    var lbY = 10;   /* 固定放图顶，窄幅区间时不会掉到框外被裁 */
    g.push('<rect x="' + L + '" y="' + (lbY - 7.5).toFixed(1) + '" width="86" height="9.5" fill="#fff" fill-opacity="0.92" stroke="#ffe0b2" stroke-width="0.5" rx="1.5"/>');
    g.push('<text x="' + (L + 2) + '" y="' + lbY.toFixed(1) + '" font-size="7" fill="#b34700">中枢 ' + box.ZD.toFixed(2) + '~' + box.ZG.toFixed(2) + '</text>');
  }

  // 最近买卖点：只画点，文字说明放图下方，避免压线
  var c = (r.cands && r.cands.length) ? r.cands[r.cands.length - 1] : null;
  var markTxt = "";
  if (c && isFinite(c.price)){
    var kx = null;
    if (c.date){ for (var k = 0; k < n; k++){ if (kl[off + k] && String(kl[off + k].date).slice(0, 10) === String(c.date).slice(0, 10)) { kx = X(k); break; } } }
    var cy = clampY(Y(c.price));
    if (kx === null) kx = W - R - 8;
    g.push('<circle cx="' + kx.toFixed(1) + '" cy="' + cy.toFixed(1) + '" r="2.8" fill="#c62828"/>');
    markTxt = esc(String(c.type || "买卖点"));
  }

  var cap = esc(lvName || "日线") + ' 近 ' + n + ' 根：<span style="color:#b34700">橙框=最近中枢</span> · ' +
            '<span style="color:#1558b0">蓝线=收盘</span>' +
            (markTxt ? ' · <span style="color:#c62828">红点=' + markTxt + '</span>' : '') +
            ' · 结构仅描述已走出的走势';
  return '<div class="minichart"><svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" ' +
    'style="display:block;width:100%;max-width:100%;height:auto">' + g.join("") + '</svg>' +
    '<div class="mcap">' + cap + '</div></div>';
}

function rvStructOf(code){
  return fetchKlinePromise(klineUrl(code, 240, 160)).then(function(t){
    var bars = parseKline(t, code, 240);   // 必须带 code/scale：新浪 JSONP 与东财 JSON 靠这两个参数分流
    if (!bars || bars.length < 40) return null;
    var kl = loadKlines(bars);
    var a = attachVolumeVerdict(analyze(kl, { code: code, level: "日线" }), kl);
    var mo = mainPivotOf(a);
    if (!mo) return null;
    var pv = mo.pivots, box = mo.box;
    var price = kl[kl.length - 1].close;
    var plan = rvPlanFromBox(box, price);
    return { plan: plan, price: price, kl: kl, box: box,
             pivots: pv, pens: (a.pens || []),
             cands: (a.buy_sell_candidates || []),
             niuniu: niuniuCore(kl, a.pens || [], { pivots: chanPivotsForKind(a), upper: chanUpperOf(a) }),
             caliber: (a.caliber || null), recChain: (a.rec_chain || null),
             struct: (a.structure || {}), ma5: (a.ma && a.ma.ma5) ? a.ma.ma5[kl.length - 1] : null,
             level: "日线", chart: null };
  }).catch(function(){ return null; });
}

function rvSrcOf(st){
  if (!st) return "最新收盘";
  if (isFinite(st.livePrice) && st.livePrice > 0) return rvMktLabel();
  if (isFinite(st.price) && st.price > 0) return rvMktLabel();       // 板块接口 f2 现价，同样受交易时段口径约束
  return "最新收盘";
}

function rvRebaseStruct(r, price, src){
  if (!r) return null;
  if (!isFinite(price) || !(price > 0)) return r;
  var plan = (r.box && typeof rvPlanFromBox === "function") ? rvPlanFromBox(r.box, price) : null;
  return { plan: plan || r.plan, price: price, priceSrc: src || rvMktLabel(), kl: r.kl,
           cands: r.cands, struct: r.struct, ma5: r.ma5, pivots: r.pivots, pens: r.pens,
           niuniu: r.niuniu, caliber: r.caliber, level: r.level, box: r.box, recChain: r.recChain };
}

function rvParseClist(t){
  if (!t) return null;
  var o;
  try { o = JSON.parse(t); } catch(e) { return null; }
  var d = (o && o.data) || null;
  if (!d || !d.diff) return null;
  return d.diff;
}

function rvLimitPct(code){
  return (/^(30|688)/.test(code)) ? 19.8 : 9.8;
}

function rvSectorQuery(n){
  return "pn=1&pz=" + n + "&po=1&np=1&fltt=2&invt=2&fid=f3&fs=m:90+t:2" +
    "&fields=f2,f3,f8,f12,f14,f62,f104";
}

function rvSectorUrl(n){
  return "https://push2.eastmoney.com/api/qt/clist/get?" + rvSectorQuery(n);
}

/* v1.60.642：东财 push2 的三个域名在本机/部分运营商网络下会长期不通（2026-12-26 实测：
   一次 601398 分析里 19 次请求失败全部落在这三处，就是逐只票反复撞）。
   原来每只票、每次刷新都要把三个域名各撞一遍，20 只票 = 120 次白等。
   这里加「本会话冷却」：连续两次请求三域名全失败 → 冷却 10 分钟，期间直接跳过东财、
   走本地缓存或留空（界面本来就写了「板块未取到」），不再反复撞死链。成功一次即清零。 */
var RV_EAST_DOWN_UNTIL = 0, RV_EAST_FAILS = 0;
function rvEastCooling(){ return Date.now() < RV_EAST_DOWN_UNTIL; }
function rvEastNote(ok){
  if (ok) { RV_EAST_FAILS = 0; return; }
  RV_EAST_FAILS++;
  if (RV_EAST_FAILS >= 2 && !rvEastCooling()) RV_EAST_DOWN_UNTIL = Date.now() + 10 * 60 * 1000;
}

function rvEastClist(qs){
  if (rvEastCooling()) return Promise.resolve(null);
  var i = 0;
  function step(){
    if (i >= RV_EAST_HOSTS.length) { rvEastNote(false); return Promise.resolve(null); }
    var u = "https://" + RV_EAST_HOSTS[i++] + ".eastmoney.com/api/qt/clist/get?" + qs;
    return fetchKlinePromise(u).then(function(t){
      var ok = !!rvParseClist(t);
      if (ok) { rvEastNote(true); return t; }
      return step();
    }).catch(function(){ return step(); });
  }
  return step();
}

function rvSinaHyUrl(){ return "https://vip.stock.finance.sina.com.cn/q/view/newSinaHy.php"; }

function rvParseSinaHy(text){
  if (!text) return null;
  var m = String(text).match(/\{[\s\S]*\}/);
  if (!m) return null;
  var obj = null;
  try { obj = JSON.parse(m[0].replace(/([{,])\s*([A-Za-z0-9_]+)\s*:/g, '$1"$2":')); } catch(e){ return null; }
  if (!obj) return null;
  var out = [];
  Object.keys(obj).forEach(function(k){
    var f = String(obj[k]).split(",");
    if (f.length < 13) return;
    out.push({ code: f[0], name: f[1], count: parseInt(f[2], 10) || 0,
               chg: parseFloat(f[5]), amount: parseFloat(f[7]) || 0, lead: f[12] || "" });
  });
  return out.filter(function(x){ return x.code && isFinite(x.chg); });
}

function rvSinaBoardUrl(node, n){
  return "https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/Market_Center.getHQNodeData" +
    "?page=1&num=" + n + "&sort=changepercent&asc=0&node=" + node;
}

function rvParseSinaBoard(text){
  var arr = null;
  try { arr = JSON.parse(text); } catch(e){ arr = null; }
  if (!arr || !arr.length) return [];
  return arr.map(function(x){
    return { code: x.code, name: x.name, price: parseFloat(x.trade),
             chg: parseFloat(x.changepercent), turn: parseFloat(x.turnoverratio),
             flow: null, amount: parseFloat(x.amount) || 0, vr: null };
  }).filter(function(x){ return x.code && isFinite(x.chg) && x.price > 0; });
}

function rvSinaScore(sc){
  return (sc.zt || 0) * 10 + Math.max(0, sc.chg) * 2 + Math.min(20, (sc.amount || 0) / 2e9);
}

function rvScanViaSina(withStocks, pool, t0){
  var hint = $("rvHotHint");
  return rvGet(rvSinaHyUrl(), "新浪板块").then(function(ht){
    var hy = rvParseSinaHy(ht);
    if (!hy || !hy.length) return null;
    RV_HOT_SRC = "sina";
    // 盘前（9:15 竞价前）新浪会把每个板块的涨跌幅写成 0，这不是接口故障，是数据现实
    var preOpen = hy.every(function(h){ return Math.abs(h.chg) < 0.001; });
    var sect = hy.map(function(h){
      return { code: h.code, name: h.name, chg: h.chg, turn: 0, flow: null,
               amount: h.amount, upCount: h.count, zt: rvCountZtBySector(pool, h.name), lead: h.lead };
    }).filter(function(x){ return x.upCount >= 5; });
    if (!sect.length) sect = hy.map(function(h){
      return { code: h.code, name: h.name, chg: h.chg, turn: 0, flow: null,
               amount: h.amount, upCount: h.count, zt: rvCountZtBySector(pool, h.name), lead: h.lead };
    });
    sect.sort(function(a,b){ return rvSinaScore(b) - rvSinaScore(a); });

    if (!withStocks) {
      rvRenderHot(sect.slice(0, 5), {}, false);
      rvHotSave(sect.slice(0, 5), {}, false);
      hint.style.color = "#137333";
      hint.innerHTML = '板块榜已更新（数据源：<b>新浪行业板块</b>，共 ' + sect.length + ' 个），涨停家数取自涨停池 ' +
        pool.length + ' 只样本' + (RV_ZT_FALLBACK ? '（' + rvZtDateLabel() + ' 收盘）' : '') +
        (preOpen ? '。当前为<b>盘前/休市</b>，新浪板块涨跌幅为 0，排序按涨停家数权重' : '') +
        '，用时 ' + ((Date.now() - t0) / 1000).toFixed(1) + 's。';
      $("rvHotScan").disabled = false; $("rvHotOnly").disabled = false;
      return true;
    }

    var top = sect.slice(0, LICX.cap("scan_sector"));
    var ps = top.map(function(sc){
      return rvGet(rvSinaBoardUrl(sc.code, 40), "新浪成分股").then(function(t2){
        var list = rvParseSinaBoard(t2);
        // 盘前成分股 trade 全是 0.000，rvParseSinaBoard 会把它们全过滤掉；
        // 这不是"接口不可达"，要按"盘前无现价"来解释。
        var closed = (!list.length && /"trade":"0\.000"/.test(String(t2)));
        return { sc: sc, list: list, closed: closed };
      }).catch(function(){ return { sc: sc, list: [], closed: false }; });
    });

    return Promise.all(ps).then(function(res){
      var picksBy = {}, shown = [], seen = {}, advTargets = [];
      var anyClosed = res.some(function(r){ return r.closed; });
      if (res.every(function(r){ return !r.list.length; })) {
        // 一只成分股都没筛出来：区分「盘前无现价」与「接口失败」
        var why = anyClosed ? "盘前（9:30 前）成分股无现价，筛不出个股" : "成分股接口返回为空";
        rvHotByZtPool(pool, why);
        hint.style.color = "#8a5200";
        hint.innerHTML = '板块榜已用<b>涨停池行业分布</b>兜底（' + pool.length + ' 只涨停样本' +
          (RV_ZT_FALLBACK ? '，取自 ' + rvZtDateLabel() + ' 收盘' : '') + '）。' +
          (anyClosed ? '个股推荐需等 <b>9:30 开盘后</b>成分股有现价才能筛（盘前 trade=0，不是接口坏了）。'
                     : '成分股接口本次为空，可点刷新重试。');
        $("rvHotScan").disabled = false; $("rvHotOnly").disabled = false;
        return true;
      }
      res.forEach(function(r){
        if (shown.length >= LICX.cap("scan_pick")) return;
        if (!r.list.length) return;
        var picks = rvPickStocks(r.list, "sina").filter(function(st){
          if (seen[st.code]) return false;
          seen[st.code] = true;
          return true;
        });
        if (!picks.length) return;
        shown.push(r.sc);
        picks.forEach(function(st){
          st.prg = (st.chg >= 0 ? "+" : "") + st.chg.toFixed(2) + "%";
          var bits = [];
          bits.push("所属【" + r.sc.name + "】今日 +" + r.sc.chg.toFixed(2) + "%，板块" +
            (r.sc.zt ? ("内 " + r.sc.zt + " 家涨停、") : "暂无涨停股、") +
            "成交 " + (r.sc.amount / 1e8).toFixed(1) + " 亿（新浪行业口径）");
          bits.push("该股 " + st.prg + " 未封板、成交 " + (st.amount / 1e8).toFixed(1) + " 亿" +
            (isFinite(st.turn) ? ("，换手 " + st.turn.toFixed(2) + "%" + (st.turn > 15 ? "，偏高需注意分歧" : "，未过热")) : "") +
            "（新浪无主力资金字段，筛选用成交额/换手代理）");
          st.reason = bits.join("；") + "。";
          advTargets.push(st);
        });
        picksBy[r.sc.code] = picks;
      });

      var runBatch = function(idx){
        if (idx >= advTargets.length) return Promise.resolve();
        var chunk = advTargets.slice(idx, idx + 4);
        return Promise.all(chunk.map(function(st){
          return rvStructOf(st.code).then(function(r){
            /* v1.60.4：建议里的价与页面上显示的现价必须同源，否则「现价 8.36」配「按 8.10 算的 +12%」自相矛盾 */
            var rr = r ? rvRebaseStruct(r, rvPriceOf(st), rvSrcOf(st)) : null;
            st.adv = rr ? rvAdviseFromStruct(rr.plan, rr) : null;
            st.rr = rr;   /* v1.60.413：把结构结果留一份，选股要把类一买/类三买候选也写进记录 */
            st.t0 = rr ? rvT0FromPlan(rr, rvPriceOf(st), rr.niuniu) : null;
            st.nn = rr ? (rr.niuniu || null) : null;
            if (r) {
              st.chart = rvMiniChart(r, rvPriceOf(st));
              if (isFinite(r.price) && r.price > 0) st.chartClose = r.price;   // 收盘价只做兜底，不冒充实时
            }
          }).catch(function(){ st.adv = null; st.rr = null; });
        })).then(function(){ return runBatch(idx + 4); });
      };

      /* v1.60.4：先补实时价再算结构建议——顺序反了的话 adv 只能拿收盘价算区间，
         页面上却显示实时价，两者对不上（原来就是这个顺序，选股建议的「距买入 x%」一直在错）。 */
      return rvFillMissingPrices(advTargets).then(function(){
        return runBatch(0);
      }).then(function(){
        /* v1.60.413：先落库、再渲染。
           v409 的落库调用排在 rvHotSave 之后，rvHotSave 一旦抛错（本地存储满 / 结构图太大），
           后面的落库就被静默跳过——页面照样显示一屏票，记录列表却是空的，这就是「筛出来的票没进记录」的直接原因。 */
        /* v1.60.417：买点筛选在建库之前生效，记录列表与筛选条件保持一致 */
        var _kf = rvPickKindApply(advTargets);
        advTargets = _kf.keep;
        var _added = 0, _n0 = advTargets.length;
        try { _added = rvScanPushPick(advTargets, "热门板块扫描（新浪行业口径）"); } catch (e) { _added = 0; }
        try { rvRenderHot(shown, picksBy, true, sect.slice(0, 5)); } catch (e) {}
        try { rvHotSave(shown, picksBy, true); } catch (e) {}
        var cnt = advTargets.length, advN = advTargets.filter(function(x){ return !!x.adv; }).length;
        rvHotFinish(cnt, advN, sect.length, shown.length, t0);
        hint.innerHTML += '<br><b style="color:' + (_added ? '#137333' : '#b3261e') + '">已写入「选股筛选记录」' +
          _added + ' 条</b>（本次候选 ' + _n0 + ' 只；含类一买/类三买/盘整背驰买点补录）' +
          (_kf.kinds.length ? ('<br>买点筛选：<b>「' + _kf.kinds.join('、') + '」</b>，剔除 ' + _kf.drop + ' 只（无该类买点或无结构位）') : '');
        hint.style.color = "#137333";
        hint.innerHTML = '数据源：<b>新浪行业板块</b>（东财板块接口本次不可达，已自动切换）。' + hint.innerHTML;
        return true;
      });
    });
  }).catch(function(){ return null; });
}

/* v1.60.409：选股命中一律落库，不再只记「算出结构建议」的票。
   v408 及以前这里 filter(function(st){ return !!st.adv; })，结构没算出来的票（取数失败 / 无中枢 /
   次级别缺失）会被静默丢掉，用户看到的是「扫了一屏票，记录列表一条没有」。 */
function rvScanPushPick(advTargets, srcTag){
  try {
    var src0 = srcTag || "热门板块扫描";
    var added = rvScanPush("选股", (advTargets || []).filter(function(st){ return st && st.code; }).map(function(st){
      var a = st.adv, px = rvPriceOf(st);
      if (!a) {
        /* 没算出结构建议：价格与入选理由照留，买区/止损/止盈留空，标观察态 */
        return { code: st.code, name: st.name, price: px, priceSrc: rvSrcOf(st),
                 watch: true, basis: "结构未算出（取数/中枢/次级别其一失败）· 仅板块条件入选",
                 src: src0 };
      }
      /* v1.60.410：记录里改成区间——adv.bandLo/bandHi 是原文买区（三买=上沿~上沿+半箱高），
         不再把入场价单点写进记录，单点既成交不了也没有容错。
         中枢下方（noBuy）没有买区，记录只能标观察，不能写一个「可以买」的价。 */
      if (a.noBuy) {
        return { code: st.code, name: st.name, price: px, priceSrc: rvSrcOf(st), watch: true,
                 basis: "结构计划 · " + a.style + " · " + a.box + " · " + (a.bandWhy || "中枢下方不建仓"),
                 src: src0 };
      }
      var bLo = isFinite(a.bandLo) ? a.bandLo : null, bHi = isFinite(a.bandHi) ? a.bandHi : null;
      return { code: st.code, name: st.name, price: px, priceSrc: rvSrcOf(st),
               buy: (bLo !== null ? bLo : (isFinite(a.entry) ? a.entry : px)),
               buyLo: bLo, buyHi: bHi,
               buyText: (bLo !== null && bHi !== null) ? (bLo.toFixed(2) + "~" + bHi.toFixed(2)) : "",
               buyWhy: a.bandWhy || "",
               stop: a.stop, tp: a.tp1,
               basis: "结构计划 · " + a.style + " · " + a.box + (a.bandWhy ? " · " + a.bandWhy : ""), src: src0 };
    }));
    /* v1.60.413：选股补「类一买 / 类三买」。
       这两类在原文里是「买点弱化但仍合法」的点（类一买=盘整背驰的一类买点，类三买=回抽进了中枢但没破 DD），
       以前只出现在分析页的候选卡上，选股筛出来的票在记录池里没有它们，等于扫完看不到这类机会。
       每只票各取最近一条，不刷屏；区间直接用 ctCandBand，与候选卡同一口径。 */
    var extra = [];
    (advTargets || []).forEach(function(st){
      var rr = st && st.rr;
      if (!rr || !rr.cands || !rr.cands.length) return;
      ["类一买", "类三买", "盘整背驰买点"].forEach(function(kind){
        var list = rr.cands.filter(function(c){
          return c && c.price !== null && c.price !== undefined && String(c.type || "").indexOf(kind) >= 0;
        });
        if (!list.length) return;
        /* v1.60.415：优先取「当下还在」的那一条（is_current），没有才退回最近一条——
           否则记录池里永远是历史位置，扫完看不到当下。 */
        var curFirst = list.filter(function (x) { return x.is_current === true; });
        var c = (curFirst.length ? curFirst[curFirst.length - 1] : list[list.length - 1]);
        var bd = (typeof ctCandBand === "function") ? ctCandBand(c) : null;
        extra.push({
          code: st.code, name: st.name, price: rvPriceOf(st), priceSrc: rvSrcOf(st),
          buyLo: bd ? bd.lo : null, buyHi: bd ? bd.hi : null,
          buyText: bd ? (bd.lo.toFixed(2) + "~" + bd.hi.toFixed(2)) : "",
          buy: bd ? Number(((bd.lo + bd.hi) / 2).toFixed(3)) : c.price,
          watch: /观察/.test(String(c.type || "")),
          stop: null, tp: null,
          basis: "选股 · " + c.type + " · " + (bd ? bd.why : (c.note || "")),
          src: src0 + " · " + c.type + (c.date ? (" " + c.date) : "")
        });
      });
    });
    if (extra.length) added += rvScanPush("选股", extra);
    return added;
  } catch(e){ return 0; }
}

function rvBoardUrl(bk, n){
  return "https://push2.eastmoney.com/api/qt/clist/get?pn=1&pz=" + n +
    "&po=1&np=1&fltt=2&invt=2&fid=f3&fs=b:" + bk +
    "&fields=f2,f3,f8,f10,f12,f14,f62";
}

function rvSectorScore(x){
  return (x.chg || 0) * 10 + (x.flow || 0) / 1e8 * 0.6 + (x.zt || 0) * 3;
}

function rvIndToSina(h){
  if (!h) return "";
  for (var i = 0; i < RV_IND_ALIAS.length; i++) if (RV_IND_ALIAS[i][0].test(h)) return RV_IND_ALIAS[i][1];
  return h;
}

function rvCountZtBySector(pool, sectorName){
  var n = 0;
  (pool || []).forEach(function(x){
    var h = rvIndToSina(x.hybk || x.dir || "");
    if (!h) return;
    if (h.indexOf(sectorName) >= 0 || sectorName.indexOf(h) >= 0) n++;
  });
  return n;
}

function rvParseSectors(diff){
  return diff.map(function(x){
    return {
      code: x.f12, name: x.f14,
      chg: parseFloat(x.f3), turn: parseFloat(x.f8),
      flow: parseFloat(x.f62) || 0,
      upCount: parseInt(x.f104) || 0,
      zt: 0
    };
  }).filter(function(x){ return x.code && isFinite(x.chg); });
}

function rvParseBoardStocks(diff, sector){
  return diff.map(function(x){
    return {
      code: x.f12, name: x.f14,
      price: parseFloat(x.f2), chg: parseFloat(x.f3),
      turn: parseFloat(x.f8), vr: parseFloat(x.f10),
      flow: parseFloat(x.f62) || 0,
      sector: sector.name
    };
  }).filter(function(x){ return x.code && isFinite(x.chg) && x.price > 0; });
}

/* v1.60.417：选股「买点筛选」。
   老口径的选股只按「涨幅 + 资金 + 换手」筛票，缠论的买点类型根本不参与筛选，
   所以类一买 / 类三买这两类（原文里买点弱化但仍合法）在选股页筛不出来，只能事后从记录补录。
   这里把 6 个买点类型做成筛选开关：勾了就只留含该类买点候选的票，不勾保持老口径。
   类型判定按原文口径：一买/二买/三买是标准买点，类一买=盘整背驰的一买，类三买=回抽进中枢未破 DD。 */
var RV_PICK_KINDS_KEY = "chan_rv_pick_kinds_v1";
var RV_PICK_KIND_LIST = ["一买", "二买", "三买", "类一买", "类三买", "盘整背驰买点"];

function rvPickKinds(){
  try {
    var raw = localStorage.getItem(RV_PICK_KINDS_KEY);
    /* v1.60.418：从未设过 → 默认六类全勾（选股默认按缠论买点筛）；
       用户手动点「不限」存的是空数组 []，那是明确选择，必须尊重。 */
    if (raw === null) return RV_PICK_KIND_LIST.slice();
    var a = JSON.parse(raw);
    a = Array.isArray(a) ? a : [];
    return a.filter(function(k){ return RV_PICK_KIND_LIST.indexOf(k) >= 0; });
  } catch (e) { return RV_PICK_KIND_LIST.slice(); }
}
function rvPickKindsSet(list){
  try { localStorage.setItem(RV_PICK_KINDS_KEY, JSON.stringify(list || [])); } catch (e) {}
  rvPickKindBar();
}
function rvPickKindHit(c, kind){
  var t = String((c && c.type) || ""), dir = String((c && c.dir) || "");
  if (!t || t.indexOf("观察") >= 0) return false;
  if (dir && dir !== "多") return false;
  if (kind === "类一买") return t.indexOf("类一买") >= 0;
  if (kind === "一买") return t.indexOf("一买") >= 0 && t.indexOf("类一买") < 0;
  if (kind === "类三买") return t.indexOf("类三买") >= 0;
  if (kind === "三买") return t.indexOf("三买") >= 0 && t.indexOf("类三买") < 0;
  if (kind === "二买") return t.indexOf("二买") >= 0;
  return t.indexOf(kind) >= 0;
}
function rvPickKindMatch(st, kinds){
  if (!kinds || !kinds.length) return true;
  var cands = (st && st.rr && st.rr.cands) ? st.rr.cands : null;
  if (!cands || !cands.length) return false;
  for (var i = 0; i < cands.length; i++)
    for (var j = 0; j < kinds.length; j++)
      if (rvPickKindHit(cands[i], kinds[j])) return true;
  return false;
}
function rvPickKindBar(){
  var box = $("rvPickKinds");
  if (!box) return;
  var on = rvPickKinds();
  var h = '<span style="font-size:10.5px;color:#6b7078;margin-right:4px">买点筛选：</span>';
  RV_PICK_KIND_LIST.forEach(function(k){
    var act = on.indexOf(k) >= 0;
    h += '<span class="chip" data-pickkind="' + k + '" style="cursor:pointer;margin:2px 3px 0 0;font-size:10px;' +
      (act ? 'background:#e8f0fe;color:#1a4d8f;font-weight:600' : 'background:#f1f3f4;color:#6b7078') + '">' + k + '</span>';
  });
  h += '<span class="chip" data-pickkind="none" style="cursor:pointer;margin:2px 0 0 0;font-size:10px;background:#fff3e0;color:#b34700">不限</span>';
  h += '<div style="font-size:10px;color:#8a8a8a;margin:3px 0 0">' +
    (on.length
      ? ('只留含「' + on.join('、') + '」买点候选的票；结构没算出来的票会被剔除（这是筛选条件，不是接口坏了）。' +
         (on.length === RV_PICK_KIND_LIST.length && !(localStorage.getItem(RV_PICK_KINDS_KEY) === "[]")
            ? '默认就是这一类口径，点「不限」恢复只看涨幅/资金的老口径。' : ''))
      : '当前不限买点类型：按涨幅/资金/换手选票（老口径）。点上面的类型即改为按缠论买点筛。') +
    '</div>';
  box.innerHTML = h;
  var els = box.querySelectorAll("[data-pickkind]");
  for (var i = 0; i < els.length; i++) els[i].onclick = function(){
    var k = this.getAttribute("data-pickkind");
    if (k === "none") { rvPickKindsSet([]); return; }
    var cur = rvPickKinds(), idx = cur.indexOf(k);
    if (idx >= 0) cur.splice(idx, 1); else cur.push(k);
    rvPickKindsSet(cur);
  };
}
/* 应用买点筛选：返回被剔除的只数，并把筛选结果写进 st.kindHit 供推荐文案引用 */
function rvPickKindApply(list){
  var kinds = rvPickKinds(), drop = 0;
  if (!kinds.length) return { keep: list, drop: 0, kinds: kinds };
  var keep = [];
  (list || []).forEach(function(st){
    var hit = rvPickKindMatch(st, kinds);
    st.kindHit = hit ? kinds.filter(function(k){
      return ((st.rr && st.rr.cands) || []).some(function(c){ return rvPickKindHit(c, k); });
    }) : [];
    if (hit) keep.push(st); else drop++;
  });
  return { keep: keep, drop: drop, kinds: kinds };
}

function rvPickStocks(list, src){
  var lim = function(x){ return rvLimitPct(x.code); };
  var ok;
  if (src === "sina") {
    // 新浪没有主力资金字段：用成交额 + 换手做门槛，避免"资金流入"这种取不到的判断
    ok = list.filter(function(x){
      return x.chg < lim(x) && x.chg > 0 && x.turn < 25 && (x.amount || 0) >= 1e8;
    });
    if (!ok.length) ok = list.filter(function(x){ return x.chg < lim(x) && x.chg > 0; });
    if (!ok.length) ok = list.filter(function(x){ return x.chg < lim(x); });
    ok.sort(function(a,b){ return (b.amount || 0) - (a.amount || 0); });
  } else {
    ok = list.filter(function(x){
      return x.chg < lim(x) && x.flow > 0 && x.turn < 25 && x.chg > 0;
    });
    if (!ok.length) ok = list.filter(function(x){ return x.chg < lim(x); });
    ok.sort(function(a,b){ return b.flow - a.flow; });
  }
  return ok.slice(0, 2);
}

function rvFmtYi(v){ return (v / 1e8).toFixed(1); }

function rvPad2(n){ return n < 10 ? ("0" + n) : ("" + n); }

function rvStamp(ms){
  if (!ms) return "";
  var d = new Date(ms);
  return (d.getMonth() + 1) + "-" + rvPad2(d.getDate()) + " " +
         rvPad2(d.getHours()) + ":" + rvPad2(d.getMinutes());
}

function rvAgo(ms){
  if (!ms) return "";
  var m = Math.round((Date.now() - ms) / 60000);
  if (m < 1) return "刚刚";
  if (m < 60) return m + " 分钟前";
  if (m < 1440) return Math.round(m / 60) + " 小时前";
  return Math.round(m / 1440) + " 天前";
}

function rvPanelSave(quiet){
  try {
    var d = { ts: Date.now(), policy: rvPolicy(), tags: rvTags(), tagList: rvTagsList(),
              live: RV_LIVE_QUOTE, liveTs: RV_LIVE_TS || 0 };
    RV_PANEL_FIELDS.forEach(function(f){ d[f[1]] = $(f[0]).value; });
    nvSet(RV_PANEL_KEY, JSON.stringify(d));
    RV_SAVE_TRIES = 0;
  } catch(e){
    // 写失败不能装作存住了：把原因留在提示行上，用户下次就知道为什么数字变了
    RV_SAVE_TRIES = (RV_SAVE_TRIES || 0) + 1;
    var el0 = $("rvNetHint");
    if (el0) { el0.style.color = "#b3261e"; el0.textContent = "本地保存失败：" + (e && e.message ? e.message : "存储不可用") + "（退出应用后这组数据会丢）"; }
    return;
  }
  if (!quiet) rvPanelStamp();
}

function rvPanelLoad(){
  var d = null;
  try { d = JSON.parse(nvGet(RV_PANEL_KEY) || "null"); } catch(e){ d = null; }
  if (!d) return;
  RV_PANEL_FIELDS.forEach(function(f){
    if (d[f[1]] !== undefined && d[f[1]] !== null && d[f[1]] !== "") $(f[0]).value = d[f[1]];
  });
  // 政策对冲
  if (d.policy !== undefined) {
    var ps = $("rvPolicyChips").querySelectorAll(".chip");
    for (var i=0;i<ps.length;i++) ps[i].className = "chip" + ((ps[i].getAttribute("data-p") === "1") === !!d.policy ? " on" : "");
  }
  // 事件标签：先按存档的标签全集重建（v1.60.12），再按 tags 打勾；
  // 老存档没有 tagList 时退回按 data-t 匹配那 6 个写死标签。
  if (d.tagList && d.tagList.length) rvTagsRender(d.tagList, d.tags || {});
  else if (d.tags) {
    var ts = $("rvTags").querySelectorAll(".chip");
    for (var k=0;k<ts.length;k++) {
      ts[k].className = "chip" + (d.tags[ts[k].getAttribute("data-t")] ? " on" : "");
    }
  }
  // 现价也要跟着回来：以前只存 8 个输入框，退出应用后标的库的实时价全丢，
  // 表格退化成预设触发价，看上去像"没拉到过"。
  if (d.live && typeof d.live === "object" && Object.keys(d.live).length) {
    RV_LIVE_QUOTE = d.live;
    RV_LIVE_TS = d.liveTs || d.ts || 0;
    RV_LIVE_STALE = true;
  }
  rvPanelStamp();
  if (RV_LIVE_TS) rvRenderUni();
  // 结论区（情景推演/风控线/开盘检查表）在 rvPanelLoad 之前就已经用写死的默认值渲染过一次
  // （rvLow 默认 3646.57 之类），恢复完真实数据必须按这组数字重算，否则表格里的点位跟输入框对不上。
  if (d && d.ts) { try { rvRender(); } catch(e) {} }
}

function rvSavedText(){
  var d = null;
  try { d = JSON.parse(nvGet(RV_PANEL_KEY) || "null"); } catch(e){ d = null; }
  if (!d || !d.ts) return "";
  return '<b style="color:#137333">已保存：' + rvStamp(d.ts) + '（' + rvAgo(d.ts) + '）</b>' +
         '　下次打开自动沿用这组数据';
}

function rvPanelStamp(){
  var el = $("rvNetHint");
  if (!el) return;
  var base = el.getAttribute("data-base") || "";
  el.setAttribute("data-base", base);
  var sv = rvSavedText();
  el.innerHTML = sv ? ((base ? base + "　" : "") + sv) : base;
}

function rvHotSave(shown, picksBy, isStock){
  try {
    var st = { ts: Date.now(), withStocks: !!isStock, shown: shown, picks: picksBy };
    nvSet(RV_HOT_KEY, JSON.stringify(st));
  } catch(e){}
  rvHotStamp();
}

function rvHotStamp(){
  var st = null;
  try { st = JSON.parse(nvGet(RV_HOT_KEY) || "null"); } catch(e){ st = null; }
  var a = $("rvHotStamp"), b = $("rvPickStamp");
  if (!st || !st.ts) {
    if (a) a.textContent = "";
    if (b) b.textContent = "";
    return;
  }
  var cnt = 0;
  if (st.picks) Object.keys(st.picks).forEach(function(k){ cnt += (st.picks[k] || []).length; });
  var txt = "上次结果：" + rvStamp(st.ts) + "（" + rvAgo(st.ts) + "）" +
            (st.withStocks ? "，含 " + cnt + " 只候选与操作建议" : "，仅板块榜") + "，点刷新可更新";
  if (a) a.textContent = txt;
  if (b) b.textContent = txt;
}

function rvHotLoad(){
  var st = null;
  try { st = JSON.parse(nvGet(RV_HOT_KEY) || "null"); } catch(e){ st = null; }
  if (!st || !st.shown || !st.shown.length) return;
  rvRenderHot(st.shown, st.picks || {}, !!st.withStocks);
  rvHotStamp();
}

function rvTdNorm(t){
  if (!t || typeof t !== "object") return t;
  if (t.qty0 == null) t.qty0 = (t.qty || 0) + (t.soldQty || 0);
  if (t.soldQty == null) t.soldQty = 0;
  if (t.soldCost == null) t.soldCost = 0;
  if (t.realized == null) t.realized = 0;
  if (!Array.isArray(t.sells)) t.sells = [];
  if (t.closed && t.qty > 0 && !t.soldQty) {
    // 旧版平仓：整笔按 sellPrice 结算，剩余数量归零
    var sp = isFinite(t.sellPrice) ? t.sellPrice : t.price;
    t.soldQty = t.qty;
    t.soldCost = t.price * t.qty;
    t.realized = (sp - t.price) * t.qty;
    t.sells.push({ q: t.qty, p: sp, at: t.sellDate || "" });
    t.qty = 0;
  }
  return t;
}

function rvTdLoad(){
  try { return (JSON.parse(nvGet(RV_TRADE_KEY) || "[]") || []).map(rvTdNorm); } catch(e){ return []; }
}

function rvTdStore(l){
  try { nvSet(RV_TRADE_KEY, JSON.stringify(l)); } catch(e){}
}

function rvHoldAct(hc){
  if (!hc || !hc.hold) return { t: "—", c: "#666" };
  if (hc.sellPoint) return { t: "只减不加", c: "#b00000" };
  if (hc.breached) return { t: "破位·先减", c: "#b00000" };
  if (hc.loss) return { t: "亏损·不加", c: "#b45309" };
  if (hc.cap >= 3) return { t: "可按结构加", c: "#1a7f37" };
  if (hc.cap > 0) return { t: "只守小仓", c: "#1a56a0" };
  return { t: "结构不给仓", c: "#b00000" };
}

function rvTdAudit(){
  var box = $("rvTdAuditBox");
  if (!box) return;
  var list = (typeof rvTdLoad === "function" ? rvTdLoad() : []).filter(function(t){ return !t.closed && t.qty > 0; });
  var seen = {}, codes = [];
  list.forEach(function(t){
    var c = String(t.code || "").replace(/^(sh|sz|bj)/i, "").toUpperCase();
    if (c && !seen[c]) { seen[c] = 1; codes.push(c); }
  });
  codes = codes.slice(0, 8);
  if (!codes.length) {
    box.style.display = "block";
    box.innerHTML = '<div style="color:#666">还没有未平仓的持仓，先在上面登记一笔再复核。</div>';
    return;
  }
  box.style.display = "block";
  box.innerHTML = '<div style="font-weight:700;color:#8e0000;margin-bottom:4px">持仓结构体检 · 日线递归链 + 持仓纪律</div>' +
    '<div style="color:#666;font-size:10.5px">正在取日线并算结构：' + codes.length + ' 只…</div>';
  var out = [], i = 0;
  function done(){
    var rows = out.map(function(r){
      if (r.err) return '<div style="color:#6b7078">' + esc(r.code) + '：' + esc(r.err) + '</div>';
      var a = rvHoldAct(r.hc);
      return '<div style="margin-top:5px;padding-top:4px;border-top:1px dashed #eee">' +
        '<b>' + esc(r.code) + '</b>　成本 ' + (r.hc.cost === null ? '—' : r.hc.cost.toFixed(2)) +
        '　现价 ' + (r.hc.px === null ? '—' : r.hc.px.toFixed(2)) +
        (r.hc.pnlPct === null ? '' : '　浮动 <b style="color:' + (r.hc.pnlPct > 0 ? '#1a7f37' : '#b00000') + '">' + (r.hc.pnlPct > 0 ? '+' : '') + r.hc.pnlPct.toFixed(2) + '%</b>') +
        '<br>结构上限 <b>' + r.hc.structural + '</b> 成（' + esc(r.bias) + '）　动态上限 <b style="color:' + (r.hc.cap === 0 ? '#b00000' : '#1a56a0') + '">' + r.hc.cap + '</b> 成　<b style="color:' + a.c + '">' + a.t + '</b>' +
        '<br><span style="color:#666">' + esc((r.hc.why || []).join('；') || '结构未给理由') + '</span></div>';
    }).join('');
    var zero = out.filter(function(r){ return !r.err && r.hc.cap === 0; }).length;
    var ok = out.filter(function(r){ return !r.err; }).length;
    box.innerHTML = '<div style="font-weight:700;color:#8e0000;margin-bottom:3px">持仓结构体检 · 日线递归链 + 持仓纪律</div>' +
      '<div style="color:#666;font-size:10.5px;margin-bottom:2px">' + ok + ' 只有效，' + zero + ' 只动态上限为 0（只减不加 / 不加仓）。口径：结构上限来自段级/笔级联立，动态上限再叠浮亏、卖点、破位三条纪律。</div>' + rows +
      '<div style="color:#6b7078;font-size:10px;margin-top:4px">这是复核，不是下单建议；结构变了再点一次。</div>';
  }
  function next(){
    if (i >= codes.length) return done();
    var code = codes[i++];
    try {
      fetchKlineText(klineUrlForLevel(code, "日线", 500), function(txt){
        try {
          var csv = parseKline(txt, code, 240);
          var kl = loadKlines(csv || "");
          if (!kl || kl.length < 60) { out.push({ code: code, err: "日线取到 " + (kl ? kl.length : 0) + " 根，算不出结构" }); return next(); }
          var d = analyze(kl, { code: code, level: "日线" });
          var ctx = rvCtxFromAnalysis(d, kl, "日线");
          var cap = (d.rec_chain && d.rec_chain.bias && isFinite(d.rec_chain.bias.cap)) ? Number(d.rec_chain.bias.cap) : 0;
          var px = kl[kl.length - 1].close;
          var hc = rvHoldCap(rvHoldOf(code), cap, px, ctx || {});
          hc.px = px;
          out.push({ code: code, bias: (d.rec_chain && d.rec_chain.bias ? d.rec_chain.bias.bias : "—"), hc: hc });
        } catch (e) { out.push({ code: code, err: "结构计算失败：" + (e && e.message ? e.message : "未知") }); }
        next();
      });
    } catch (e) { out.push({ code: code, err: "取数失败：" + (e && e.message ? e.message : "未知") }); next(); }
  }
  next();
}

function rvScanParse(raw){
  if (!raw) return null;
  try {
    var o = JSON.parse(raw);
    if (Array.isArray(o)) return o;
    if (o && Array.isArray(o.list)) return o.list;
  } catch (e) {}
  return null;
}

function rvScanLoad(){
  var a = rvScanParse(nvGet(RV_SCAN_KEY));
  if (a) return a;
  var b = rvScanParse(nvGet(RV_SCAN_BAK));
  if (b) {
    try { nvSet(RV_SCAN_KEY, JSON.stringify(b)); } catch (e) {}
    RV_SCAN_WARN = "主存储读取失败，已从备份恢复 " + b.length + " 条记录";
    return b;
  }
  return [];
}

function rvScanWrite(k, v){
  var ok = false;
  try { window.localStorage.setItem(k, v); ok = true; } catch (e) { ok = false; }
  try { NATIVE.saveSetting(k, v); } catch (e) {}
  return ok;
}

function rvScanStore(l){
  var js = JSON.stringify(l);
  var okP = rvScanWrite(RV_SCAN_KEY, js), okB = rvScanWrite(RV_SCAN_BAK, js);
  if (okP || okB) { RV_SCAN_WARN = okP ? "" : "主存储写入失败，已写入备份"; return; }
  /* 两份都写不进：多半是本地存储满，丢最旧 20% 再试一次，并在记录卡上说明 */
  var keep = l.slice(Math.ceil(l.length * 0.2));
  var ok2 = rvScanWrite(RV_SCAN_KEY, JSON.stringify(keep)) || rvScanWrite(RV_SCAN_BAK, JSON.stringify(keep));
  RV_SCAN_WARN = ok2
    ? "本地存储已满，已丢弃最旧 " + (l.length - keep.length) + " 条后写入"
    : "本地存储已满，本次记录未能保存（更多 → 清理缓存后再试）";
}

function rvScanDay(ms){ var d = new Date(ms); return d.getFullYear() + "-" + rvPad2(d.getMonth() + 1) + "-" + rvPad2(d.getDate()); }

function rvScanHM(ms){ var d = new Date(ms); return rvPad2(d.getHours()) + ":" + rvPad2(d.getMinutes()); }

function rvScanNum(v){ var n = parseFloat(v); return (isFinite(n) && n > 0) ? n : null; }

function rvScanBand(txt){
  var m = String(txt === undefined || txt === null ? "" : txt).match(/(\d+(?:\.\d+)?)\s*[~\-–—至]\s*(\d+(?:\.\d+)?)/);
  if (!m) return null;
  var a = parseFloat(m[1]), b = parseFloat(m[2]);
  if (!isFinite(a) || !isFinite(b) || a <= 0 || b <= 0) return null;
  return { lo: Math.min(a, b), hi: Math.max(a, b) };
}

function rvScanBandOf(r){
  if (!r) return null;
  var bd = rvScanBand(r.buyText);
  if (bd) return bd;
  var lo = rvScanNum(r.buyLo), hi = rvScanNum(r.buyHi);
  if (lo && hi) return { lo: Math.min(lo, hi), hi: Math.max(lo, hi) };
  return rvScanBand(r.buy);
}

/* v1.60.372：记录列表的「买入价」= 扫描那一刻的行情价（r.price）。
   买区/止损/止盈是当时结构给出的建议，不再拿买区中值冒充买入价。
   「加入持仓」仍用买区中值（rvScanBuyMid），保证成本与止损止盈同一口径。 */
function rvScanBuyPrice(r){
  if (!r) return null;
  return rvScanNum(r.price) || null;
}

/* 建议买区中值：只用于「加入持仓」的登记成本，不用于记录列表的买入价列。 */
function rvScanBuyMid(r){
  if (!r) return null;
  var bd = rvScanBandOf(r);
  if (bd) return Number(((bd.lo + bd.hi) / 2).toFixed(3));
  return rvScanNum(r.buy) || null;
}

function rvScanBatch(){ return "B" + Date.now() + String(Math.floor(Math.random() * 900 + 100)); }

function rvScanPush(mod, rows){
  if (!rows || !rows.length) return 0;
  var now = Date.now(), day = rvScanDay(now), l = rvScanLoad(), added = 0;
  var bid = rvScanBatch();
  rows.forEach(function(r){
    if (!r || !r.code) return;
    var code = String(r.code).replace(/^(sh|sz|bj)/i, "").toUpperCase();
    if (!code) return;
    l.push({
      id: "S" + now + String(Math.floor(Math.random() * 9000 + 1000)), batch: bid,
      at: now, day: day, hm: rvScanHM(now), mod: mod,
      code: code, name: ctNameShow(code, r.name) || code, src: String(r.src || ""),
      price: rvScanNum(r.price), priceSrc: r.priceSrc || "",
      buy: (function(){ var bd0 = rvScanBandOf(r); return bd0 ? Number(((bd0.lo + bd0.hi) / 2).toFixed(3)) : rvScanNum(r.buy); })(),
      buyLo: (function(){ var bd1 = rvScanBandOf(r); return bd1 ? bd1.lo : null; })(),
      buyHi: (function(){ var bd2 = rvScanBandOf(r); return bd2 ? bd2.hi : null; })(),
      buyText: (function(){ var bd3 = rvScanBandOf(r); return bd3 ? (bd3.lo.toFixed(2) + "~" + bd3.hi.toFixed(2)) : ""; })(),
      watch: !!r.watch,
      stop: rvScanNum(r.stop), tp: rvScanNum(r.tp),
      basis: String(r.basis || ""), times: 1,
      dh: r.dh ? { g: String(r.dh.g || ""), b: rvScanNum(r.dh.b), th: String(r.dh.th || ""), c: !!r.dh.c } : null
    });
    added++;
  });
  /* v1.60.409：上限 600→900 —— 选股改为「逐只全落库」后单次就可能 40 条，600 两天就滚掉旧记录 */
  if (l.length > 900) l = l.slice(l.length - 900);
  rvScanStore(l);
  ["复盘", "选股", "战法", "股评", "分析"].forEach(function(m){ rvScanRender(m); });
  return added;
}

function rvScanPushGpReport(rep){
  if (!rep || !rep.sectors) return 0;
  var items = [];
  (rep.sectors || []).forEach(function(sec){
    (sec.stocks || []).forEach(function(sk){
      if (!sk || !sk.code) return;
      var pl = sk.plan;
      if (!pl) return;
      var lo = rvScanNum(pl.buyLo), hi = rvScanNum(pl.buyHi);
      items.push({
        code: sk.code, name: ctNameShow(sk.code, sk.name) || String(sk.code), price: sk.price, priceSrc: rvMktLabel(),
        buyLo: lo, buyHi: hi,
        buyText: (lo && hi) ? (lo.toFixed(2) + "~" + hi.toFixed(2)) : "",
        buy: (lo && hi) ? Number(((lo + hi) / 2).toFixed(3)) : (lo || hi),
        watch: !!pl.watch,
        stop: pl.watch ? null : rvScanNum(pl.stop),
        tp: pl.watch ? null : rvScanNum(pl.tp1),
        basis: "股评 · " + (pl.kind || (pl.watch ? "观望观察位" : "买区")) + " · 综合分 " +
          ((sk.comp && sk.comp.score != null) ? sk.comp.score : "—"),
        src: "股评 · " + (sec.name || "")
      });
    });
  });
  return rvScanPush("股评", items);
}

function rvScanPushAna(rows, scale){
  var lv = (typeof scale === "string" && scale) ? scale
    : (scale === 0 ? "多级联立" : (scale === 240 ? "日线" : "30分钟"));
  var items = [];
  (rows || []).forEach(function(r){
    if (!r || !r.ok || !r.d || !r.kl) return;
    var ctx = null;
    try { ctx = rvCtxFromAnalysis(r.d, r.kl, (r.d.meta && r.d.meta.level) || lv); } catch(e){ ctx = null; }
    if (!ctx) return;
    var adv = null;
    try { adv = rvAdviseFromStruct(ctx.plan, ctx); } catch(e){ adv = null; }
    if (!adv) return;
    var bd = rvScanBand(adv.buy);
    var mid = isFinite(adv.entry) ? adv.entry : (bd ? (bd.lo + bd.hi) / 2 : ctx.price);
    /* v1.60.339：把当时的证据充分度连同判据阈值一起落档——
       以后调了阈值回看老记录，才知道当时是「数据不够」还是「阈值太高」。 */
    var dh0 = (r.d && r.d.data_health) || null;
    items.push({
      code: r.u.code, name: r.u.name || r.u.code, price: ctx.price, priceSrc: ctx.priceSrc || "最新收盘",
      dh: dh0 ? { g: dh0.grade || "", b: dh0.bars || 0, th: dh0.thresholds || "", c: !!dh0.cfg_custom } : null,
      buyLo: bd ? bd.lo : null, buyHi: bd ? bd.hi : null,
      buyText: bd ? (bd.lo.toFixed(2) + "~" + bd.hi.toFixed(2)) : "",
      buy: mid, watch: !!adv.watch,
      stop: adv.watch ? null : rvScanNum(adv.stop),
      tp: adv.watch ? null : rvScanNum(adv.tp1),
      basis: "分析 · " + lv + " · " + (adv.style || "") + (adv.box ? (" · " + adv.box) : "") + " · 评分 " + (r.score == null ? "—" : r.score) +
        (r.d && r.d.ma_system && r.d.ma_system.kiss ? (" · 均线" + r.d.ma_system.kiss) : "") +
        (dh0 ? (" · 体检" + (dh0.grade || "—") + ((dh0.bars || 0) ? (" " + dh0.bars + " 根") : "")) : ""),
      src: "分析页 · " + lv
    });
  });
  return rvScanPush("分析", items);
}

function rvQNavInit(){
  var el = document.getElementById("qnav");
  if (!el) return;
  function se(){ return document.scrollingElement || document.documentElement; }
  function topY(){
    var y = window.pageYOffset || 0;
    if (y) return y;
    var s = se();
    return s ? (s.scrollTop || 0) : 0;
  }
  function maxY(){
    var s = se();
    var h = s ? s.scrollHeight : document.body.scrollHeight;
    return Math.max(0, h - (window.innerHeight || s.clientHeight) - 4);
  }
  var idleTimer = null;
  function wake(){
    el.style.opacity = "1";
    el.style.pointerEvents = "auto";
    if (idleTimer) clearTimeout(idleTimer);
    /* 停手 1.4 秒后淡出到 22% 并让点击穿透，避免压住记录表最右列的「加入持仓」 */
    idleTimer = setTimeout(function(){
      if (el.style.display === "none") return;
      el.style.opacity = ".22";
      el.style.pointerEvents = "none";
    }, 1400);
  }
  function sync(){
    var y = topY(), m = maxY();
    el.style.display = (m > 60 && y > 100) ? "flex" : "none";
    var t = el.querySelector('[data-q="top"]'), b = el.querySelector('[data-q="bot"]');
    if (t) t.style.opacity = y > 80 ? "1" : ".4";
    if (b) b.style.opacity = (m - y) > 80 ? "1" : ".4";
    wake();
  }
  function jump(toBottom){
    var y = toBottom ? maxY() : 0;
    try { window.scrollTo({ top:y, behavior:"smooth" }); } catch(e){ window.scrollTo(0, y); }
    var s = se();
    if (s && Math.abs((s.scrollTop || 0) - y) > 8) { try { s.scrollTop = y; } catch(e){} }
    setTimeout(sync, 260);
  }
  window.addEventListener("scroll", sync, { passive:true });
  document.addEventListener("scroll", sync, { capture:true, passive:true });
  window.addEventListener("resize", sync);
  if (window.visualViewport) window.visualViewport.addEventListener("resize", sync);
  var hs = el.querySelectorAll("[data-q]");
  for (var i = 0; i < hs.length; i++){
    hs[i].onclick = function(){ jump(this.getAttribute("data-q") === "bot"); wake(); };
  }
  window.__qnavSync = sync;
  window.__qnavJump = jump;
  sync();
  setTimeout(sync, 300);
}

function rvScanDayCount(all, day){ var c = 0; all.forEach(function(r){ if (r.day === day) c++; }); return c; }

function rvHoldLoad(){
  try { var a = JSON.parse(localStorage.getItem(RV_HOLD_KEY) || "[]"); return (a && a.length) ? a : []; } catch (e) { return []; }
}

function rvHoldAdd(k){
  try { var a = rvHoldLoad(); if (a.indexOf(k) < 0) a.push(k); if (a.length > 800) a = a.slice(-800);
    localStorage.setItem(RV_HOLD_KEY, JSON.stringify(a)); } catch (e) {}
}

function rvHoldHas(k){ return rvHoldLoad().indexOf(k) >= 0; }

function rvScanBoxId(mod){
  return mod === "选股" ? "rvLogPick" : mod === "战法" ? "rvLogWf" : mod === "股评" ? "rvLogGp" : mod === "分析" ? "rvLogAna" : "rvLogReview";
}

/* v1.60.409：记录列表加「全部」模式——选股/复盘/战法/股评/分析的命中票写在同一条列表里，
   不再各看各的。数据仍是同一份本地记录（chan_rv_scan_v1），只是过滤条件放开。 */
function rvScanAllMode(mod){ return !!RV_LOG_UI.all[mod]; }

/* ===== v1.60.539 记录列表分批渲染 =====
   原来是「20 条 / 一次展开 200 条」：展开那一下要把 200 张卡一次塞进 DOM，账本上千条时是一次长卡顿。
   现在按 20 条一批往后追加：只新增后面的卡，不重建已经看到的卡，滚动位置不动。 */
/* ===== v1.60.542 记录列表时间窗三档 =====
   原来只有「只看今天 / 全部」两档，中间那档没有：想回看这两天做的筛选，要么只剩今天，要么翻到几个月前。
   现在一枚胶囊循环 今天 → 近 7 天 → 不限时间（默认不限，与旧行为一致）。存 chan_rv_logwin542。 */
var RV_LOG_WIN542 = (function(){
  try { var v = localStorage.getItem("chan_rv_logwin542"); return (v === "today" || v === "d7") ? v : "all"; } catch (e) { return "all"; }
})();
var RV_LOG_WINTX542 = { today: "今天", d7: "近 7 天", all: "不限时间" };
function rvLogWinCyc542(){
  RV_LOG_WIN542 = RV_LOG_WIN542 === "all" ? "today" : RV_LOG_WIN542 === "today" ? "d7" : "all";
  try { localStorage.setItem("chan_rv_logwin542", RV_LOG_WIN542); } catch (e) {}
  return RV_LOG_WIN542;
}
var RV_LOG_BATCH539 = 20;
var RV_LOG_LIM539 = {};      // mod -> 已显示条数
var RV_LOG_LIST539 = {};     // mod -> 本次筛选后的顺序（追加时复用，不重算筛选）
function rvLogLimReset539(mod){ RV_LOG_LIM539[mod] = RV_LOG_BATCH539; try { rvLogWinReset540(mod); } catch (e) {} }
function rvLogShown539(mod, total){
  var n = total == null ? (RV_LOG_LIST539[mod] || []).length : total;
  var lim = Number(RV_LOG_LIM539[mod]);
  if (!(lim > 0)) lim = RV_LOG_BATCH539;
  return Math.max(0, Math.min(lim, n));
}
function rvScanRowsHtml539(list, from, to, mod){
  var h = "";
  for (var i = from; i < to && i < list.length; i++) h += rvScanRow(list[i], mod);
  return h;
}
function rvScanBindRows539(rows){
  var i;
  for (i = 0; i < rows.length; i++) rows[i].onclick = function(ev){
    var t = ev.target;
    if (t && t.closest && (t.closest("[data-loghold]") || t.closest("[data-logana]"))) return;
    var gg = this.querySelector(".rvlg-go[data-logana]");
    if (gg) rvScanToAna(gg);
  };
  var hs = [];
  for (i = 0; i < rows.length; i++) hs = hs.concat([].slice.call(rows[i].querySelectorAll("[data-loghold]")));
  for (i = 0; i < hs.length; i++) hs[i].onclick = function(){ rvScanToHold(this); };
  var gs = [];
  for (i = 0; i < rows.length; i++) gs = gs.concat([].slice.call(rows[i].querySelectorAll("[data-logana]")));
  for (i = 0; i < gs.length; i++) gs[i].onclick = function(){ rvScanToAna(this); };
}
/* 追加下一批：只 insertAdjacentHTML 新增的卡，旧卡一行都不动 */
function rvScanAppend539(mod){
  var box = $(rvScanBoxId(mod));
  if (!box) return 0;
  var tb = box.querySelector("tbody[data-logbody]");
  if (!tb) return 0;
  var list = RV_LOG_LIST539[mod] || [];
  var from = rvLogShown539(mod, list.length), to = Math.min(list.length, from + RV_LOG_BATCH539);
  if (to <= from) return 0;
  var t0 = (window.performance && window.performance.now) ? window.performance.now() : Date.now();
  RV_LOG_LIM539[mod] = to;
  tb.insertAdjacentHTML("beforeend", rvScanRowsHtml539(list, from, to, mod));
  var allTr = tb.querySelectorAll("tr[data-st]");
  /* v1.60.540：窗口起点可能已不在 0，索引得按 DOM 尾部算，不能再拿绝对下标切片 */
  if (allTr.length) rvScanBindRows539([].slice.call(allTr, Math.max(0, allTr.length - (to - from))));
  try { rvScanFixNames(mod); } catch (e) { __diag(e, "silent"); }
  try { rvScanEstSoon541(mod); } catch (e) { __diag(e, "silent"); }   // v1.60.541：未加载部分的占位高度随加载收掉
  try { window.__rvAppend539 = { from: from, to: to, ms: ((window.performance && window.performance.now) ? window.performance.now() : Date.now()) - t0 }; } catch (e) {}
  return to - from;
}
/* 底部「再看 N 条 / 收起」按钮文案与行为 */
function rvScanMore539(mod){
  var box = $(rvScanBoxId(mod));
  if (!box) return;
  var more = box.querySelector("[data-logmore]");
  if (!more) return;
  var list = RV_LOG_LIST539[mod] || [];
  var shown = rvLogShown539(mod, list.length);
  if (list.length <= RV_LOG_BATCH539) { more.innerHTML = ""; return; }
  if (shown < list.length) {
    var step = Math.min(RV_LOG_BATCH539, list.length - shown);
    more.innerHTML = '<span class="rvlg-mbtn rvlg-mbtn539" data-logmore-btn="1">再看 <b>' + step + '</b> 条 · 已显示 ' + shown + '/' + list.length + '</span>';
    var mb = more.querySelector("[data-logmore-btn]");
    if (mb) mb.onclick = function(ev){
      if (ev && ev.stopPropagation) ev.stopPropagation();
      var n = rvScanAppend539(mod);
      if (n) {
        rvScanMore539(mod);
        try { if (window.__qnavSync) setTimeout(window.__qnavSync, 60); } catch (e) {}
      }
    };
  } else {
    more.innerHTML = '<span class="rvlg-mbtn rvlg-mbtn539 on" data-logmore-btn="1" data-logfold="1">收起 · 只留 ' + RV_LOG_BATCH539 + ' 条（共 ' + list.length + '）</span>';
    var fb = more.querySelector("[data-logmore-btn]");
    if (fb) fb.onclick = function(ev){
      if (ev && ev.stopPropagation) ev.stopPropagation();
      rvLogLimReset539(mod);
      rvScanBody(mod);
      try {
        var tb = box.querySelector("tbody[data-logbody]");
        if (tb) window.scrollTo(0, tb.getBoundingClientRect().top + window.scrollY - 90);
      } catch (e) {}
      try { if (window.__qnavSync) setTimeout(window.__qnavSync, 60); } catch (e) {}
    };
  }
}

/* ===== v1.60.540 记录列表窗口化（真·有限 DOM） =====
   v539 虽然分批铺，但一路看下去 DOM 里迟早会有几百张卡，滚动越来越重。
   这里把窗口做成「最多 80 张卡」：往下滚时把顶部整组（20 条）收进一条 spacer 里（高度用实测值，
   所以下面内容一像素都不跳），往上滚回去时再把那组原样还回来；组高都记账，回填才敢做。 */
var RV_LOG_VW540 = 80;      // DOM 内最多保留的卡数
var RV_LOG_F540 = {};       // mod -> 窗口起点（顶部已回收到的行下标）
var RV_LOG_H540 = {};       // mod -> 顶部 spacer 高度（已回收行的精确总高）
var RV_LOG_G540 = {};       // mod -> {组起点: 组高}
var RV_VSCROLL540 = false;
function rvLogWinReset540(mod){ RV_LOG_F540[mod] = 0; RV_LOG_H540[mod] = 0; RV_LOG_G540[mod] = {}; }
function rvLogFrom540(mod){ return Math.max(0, Number(RV_LOG_F540[mod]) || 0); }
function rvScanSpacer540(mod){
  var h = Math.round(RV_LOG_H540[mod] || 0);
  return h > 0 ? h : 0;
}
/* spacer 放在表格外面（表格上方一块空白）：改它高度不会让整张表重排，
   实测放在 tbody 里改高度会把整页布局带出来（一次 70–100ms），在外面只动一个 div。 */
function rvScanSpacerSync540(mod){
  var box = $(rvScanBoxId(mod));
  if (!box) return;
  var sp = box.querySelector("[data-vsp]");
  if (!sp) return;
  var h = rvScanSpacer540(mod);
  if (h > 0) { sp.removeAttribute("hidden"); sp.style.height = h + "px"; }
  else { sp.setAttribute("hidden", ""); sp.style.height = "0px"; }
}
/* ===== v1.60.541 未加载的那部分也占住滚动条长度 =====
   v540 的占位块只管「已经折叠到上面去」的行，没加载的行在滚动条上等于不存在，拖到底只到已加载处。
   这里按已渲染行的平均高，把 (总条数 - 已加载) 也撑出来；滚进这块空白就自动续批，撑出来的高度随之收掉。 */
function rvRowAvg541(mod){
  var box = $(rvScanBoxId(mod));
  if (!box) return 0;
  var tb = box.querySelector("tbody[data-logbody]");
  if (!tb) return 0;
  var rows = tb.querySelectorAll("tr[data-st]");
  if (!rows.length) return 0;
  var span = rows[rows.length - 1].getBoundingClientRect().bottom - rows[0].getBoundingClientRect().top;
  var h = span / rows.length;
  return h > 1 ? h + 7 : 0;          // +7：卡片上下 margin 各 7px 里的平均值
}
function rvScanEstSync541(mod){
  var box = $(rvScanBoxId(mod));
  if (!box) return;
  var est = box.querySelector("[data-est]");
  if (!est) return;
  var list = RV_LOG_LIST539[mod] || [], lim = rvLogShown539(mod, list.length);
  var left = Math.max(0, list.length - lim), avg = rvRowAvg541(mod);
  var h = Math.round(left * avg);
  if (list.length <= RV_LOG_BATCH539 || !left || !avg) { est.setAttribute("hidden", ""); est.style.height = "0px"; return; }
  est.removeAttribute("hidden");
  est.style.height = h + "px";
  try { window.__rvEst541 = { mod: mod, left: left, avg: Math.round(avg * 10) / 10, h: h }; } catch (e) {}
}

function rvScanEstSoon541(mod){
  /* 刚写进 DOM 那一帧卡片还是塌的（实测 74px，排版完 161px）：推太早量出来只有一半。
     这里不靠 rAF（无头/WebView 里 rAF 不一定跑），用定时器补两次，并在 fitUi528 之后兜一次。 */
  try { rvScanEstSync541(mod); } catch (e) { __diag(e, "silent"); }
  try { setTimeout(function(){ try { rvScanEstSync541(mod); } catch (e) { __diag(e, "silent"); } }, 340); } catch (e) {}
  try { setTimeout(function(){ try { rvScanEstSync541(mod); } catch (e) { __diag(e, "silent"); } }, 720); } catch (e) {}
}
function rvScanEstAll541(){
  ["分析", "选股", "复盘", "战法", "股评"].forEach(function(m){ try { rvScanEstSync541(m); } catch (e) { __diag(e, "silent"); } });
}
function rvFitWrap541(){
  /* app.js 的 fitUi528 会在卡片写完 180ms 后（MutationObserver）把行改成堆叠，行高翻倍。
     包一层：它一跑完就重算占位高度，否则滚动条长度会一直停在旧值。 */
  try {
    if (window.__rvFitWrap541 || !window.fitUi528) return;
    window.__rvFitWrap541 = 1;
    var of = window.fitUi528;
    window.fitUi528 = function(){ of.apply(this, arguments); try { rvScanEstAll541(); } catch (e) { __diag(e, "silent"); } };
  } catch (e) { __diag(e, "silent"); }
}

/* 顶部回收：删一组卡，然后把「留在版面上的那一行」钉回原处——spacer 差多少就补多少，
   连量两轮（spacing 之外还有表格折叠边框这类零头），钉住之后下面内容一像素都不动。 */
function rvScanPin540(mod, ref, wantDoc){
  for (var k = 0; k < 3; k++) {
    var now = window.scrollY + ref.getBoundingClientRect().top, d = wantDoc - now;
    if (Math.abs(d) <= 1) break;
    RV_LOG_H540[mod] = Math.max(0, (RV_LOG_H540[mod] || 0) + d);
    rvScanSpacerSync540(mod);
  }
}
function rvScanTrim540(mod, maxGroups){
  var box = $(rvScanBoxId(mod));
  if (!box) return 0;
  var tb = box.querySelector("tbody[data-logbody]");
  if (!tb) return 0;
  var total = 0, guard;
  var t0 = (window.performance && window.performance.now) ? window.performance.now() : Date.now();
  var cap = maxGroups || 40;
  RV_LOG_G540[mod] = RV_LOG_G540[mod] || {};
  for (guard = 0; guard < cap; guard++) {
    var rows = [].slice.call(tb.querySelectorAll("tr[data-st]"));
    if (rows.length <= RV_LOG_VW540 - RV_LOG_BATCH539) break;
    var cut = Math.min(RV_LOG_BATCH539, rows.length - (RV_LOG_VW540 - RV_LOG_BATCH539)), i;
    var ref = rows[cut];                       // 裁完仍留在版面上的第一行
    if (!ref) break;
    var from = rvLogFrom540(mod), hBefore = RV_LOG_H540[mod] || 0;
    var want = window.scrollY + ref.getBoundingClientRect().top;
    for (i = 0; i < cut; i++) rows[i].parentNode.removeChild(rows[i]);
    var gone = want - (window.scrollY + ref.getBoundingClientRect().top);
    if (!(gone > 0)) break;
    RV_LOG_H540[mod] = hBefore + gone;
    rvScanSpacerSync540(mod);
    rvScanPin540(mod, ref, want);              // 把残差补平
    RV_LOG_G540[mod][from] = Math.max(0, (RV_LOG_H540[mod] || 0) - hBefore);
    RV_LOG_F540[mod] = from + cut;
    total += cut;
  }
  if (!total) return 0;
  rvScanSpacerSync540(mod);
  try {
    window.__rvTrim540 = { mod: mod, cut: total, spacer: Math.round(RV_LOG_H540[mod] || 0),
      ms: ((window.performance && window.performance.now) ? window.performance.now() : Date.now()) - t0 };
  } catch (e) {}
  return total;
}
/* 往上滚回 spacer：把那一组原样还回来，spacer 减掉当时记下的组高 */
function rvScanRegrow540(mod){
  var box = $(rvScanBoxId(mod));
  if (!box) return 0;
  var tb = box.querySelector("tbody[data-logbody]");
  if (!tb) return 0;
  var from = rvLogFrom540(mod);
  if (from <= 0) return 0;
  var take = Math.min(RV_LOG_BATCH539, from), start = from - take;
  var gh = (RV_LOG_G540[mod] || {})[start];
  if (!(gh > 0)) return 0;
  var list = RV_LOG_LIST539[mod] || [];
  var ref0 = tb.querySelector("tr[data-st]");
  var want = ref0 ? (window.scrollY + ref0.getBoundingClientRect().top) : 0;
  var tmp = document.createElement("tbody");
  tmp.innerHTML = rvScanRowsHtml539(list, start, from, mod);
  var frag = document.createDocumentFragment();
  while (tmp.firstChild) frag.appendChild(tmp.firstChild);
  tb.insertBefore(frag, tb.firstChild);
  RV_LOG_F540[mod] = start;
  /* 回填到顶就没有「上面折叠的部分」了，spacer 必须归零：钉位剩下的零头不能留在这里 */
  RV_LOG_H540[mod] = start <= 0 ? 0 : Math.max(0, (RV_LOG_H540[mod] || 0) - gh);
  rvScanSpacerSync540(mod);
  if (ref0 && start > 0) rvScanPin540(mod, ref0, want);
  /* DOM 超限：把底部整组退回去（只减显示数，不删数据） */
  var rows2 = tb.querySelectorAll("tr[data-st]");
  if (rows2.length > RV_LOG_VW540) {
    var over = Math.min(RV_LOG_BATCH539, rows2.length - RV_LOG_VW540);
    var tail = [].slice.call(rows2, rows2.length - over), i;
    for (i = 0; i < tail.length; i++) tail[i].parentNode.removeChild(tail[i]);
    RV_LOG_LIM539[mod] = Math.max(start + RV_LOG_BATCH539, rvLogShown539(mod, list.length) - over);
    rvScanMore539(mod);
  }
  var fresh = [].slice.call(tb.querySelectorAll("tr[data-st]"), 0, take);
  rvScanBindRows539(fresh);
  try { rvScanFixNames(mod); } catch (e) { __diag(e, "silent"); }
  return take;
}
/* 一次滚动里的三件事：快到已加载底部就续批、spacer 露头就回填、顶部跑出视野就回收 */
function rvScanWin540(mod){
  var box = $(rvScanBoxId(mod));
  if (!box) return;
  var tb = box.querySelector("tbody[data-logbody]");
  if (!tb) return;
  var list = RV_LOG_LIST539[mod] || [];
  if (list.length <= RV_LOG_BATCH539) return;
  var rows = tb.querySelectorAll("tr[data-st]");
  if (!rows.length) return;
  var lim = rvLogShown539(mod, list.length);
  var last = rows[rows.length - 1].getBoundingClientRect();
  var est = box.querySelector("[data-est]");
  var estShown = est && !est.hasAttribute("hidden");
  /* v1.60.541：未加载那段被撑出来了，滚到它上面就续批；没有撑（条数少 / 已加载完）就看最后一行 */
  var near = estShown ? (est.getBoundingClientRect().top < window.innerHeight + 200)
                      : (last.bottom < window.innerHeight + 400);
  if (lim < list.length && near) {
    rvScanAppend539(mod);
    rvScanMore539(mod);
  }
  var sp = box.querySelector("[data-vsp]");
  if (sp && !sp.hasAttribute("hidden") && rvLogFrom540(mod) > 0) {
    var r = sp.getBoundingClientRect();
    /* 只有 spacer 真的露进视口（往上滚回来了）才回填，往下滚时不去碰它，免得裁了又填、填了又裁 */
    if (r.bottom > 0 && r.top < window.innerHeight * 0.6) rvScanRegrow540(mod);
  }
  var n = tb.querySelectorAll("tr[data-st]").length;
  if (n > RV_LOG_VW540) rvScanTrim540(mod, 2);
}
/* 停手后分帧裁：每帧最多裁 2 组（40 条），一帧约 15ms，比一次裁 300 多条（实测 120ms 一卡）顺得多 */
function rvScanTrimIdle540(){
  var more = false;
  try {
    Object.keys(RV_LOG_LIST539).forEach(function(m){ try { if (rvScanTrim540(m, 2) > 0) more = true; } catch (e) {} });
    if (window.__qnavSync) window.__qnavSync();
  } catch (e) { __diag(e, "silent"); }
  if (more) {
    if (window.requestAnimationFrame) window.__rvTrimRaf540 = window.requestAnimationFrame(rvScanTrimIdle540);
    else window.__rvTrimT540 = setTimeout(rvScanTrimIdle540, 16);
  }
}
function rvVScroll540(){
  if (RV_VSCROLL540) return;
  RV_VSCROLL540 = true;
  var run = function(){
    RV_VSCROLL540 = false;
    try {
      Object.keys(RV_LOG_LIST539).forEach(function(m){ try { rvScanWin540(m); } catch (e) {} });
      if (window.__qnavSync) window.__qnavSync();
    } catch (e) { __diag(e, "silent"); }
  };
  if (window.requestAnimationFrame) window.requestAnimationFrame(run);
  else setTimeout(run, 16);
}
function rvVScrollInit540(){
  if (window.__rvVScroll540) return;
  window.__rvVScroll540 = true;
  window.addEventListener("scroll", rvVScroll540, { passive: true });
}

/* v1.60.533：状态筛选（""=全部 / in / low / stop）。点「✓ 进买区 3」这类计数 chip 切换，
   存本地 chan_rv_logst533，刷新后保留；切换不改变记录本身，只改列表显示。 */
var RV_LOG_ST533 = (function(){
  try { var v = localStorage.getItem("chan_rv_logst533") || ""; return /^(in|low|stop)$/.test(v) ? v : ""; } catch (e) { return ""; }
})();
function rvLogSt533(v){
  if (arguments.length) {
    RV_LOG_ST533 = /^(in|low|stop)$/.test(v) ? v : "";
    try { localStorage.setItem("chan_rv_logst533", RV_LOG_ST533); } catch (e) {}
      return RV_LOG_ST533;
  }
  return RV_LOG_ST533;
}
function rvLogStToggle533(v){ return rvLogSt533(RV_LOG_ST533 === v ? "" : v); }

/* v1.60.533：口径说明默认收起，点「说明」展开；存 chan_rv_loghint533 */
var RV_LOG_HINT533 = (function(){
  try { return localStorage.getItem("chan_rv_loghint533") === "1"; } catch (e) { return false; }
})();
function rvLogHint533(v){
  if (arguments.length) {
    RV_LOG_HINT533 = !!v;
    try { localStorage.setItem("chan_rv_loghint533", RV_LOG_HINT533 ? "1" : "0"); } catch (e) {}
  }
  return RV_LOG_HINT533;
}

/* v1.60.535：记录列表排序——默认「最新在前」，可切「风险在前」（破止损置顶）；存 chan_rv_sort535
   v1.60.537：扩成四档循环 time → risk → chg → gap（涨幅在前 / 贴近买区），存储键沿用旧键 */
var RV_LOG_SORT535 = (function(){
  try {
    var v = localStorage.getItem("chan_rv_sort535");
    return (v === "risk" || v === "chg" || v === "gap") ? v : "time";
  } catch (e) { return "time"; }
})();
function rvLogSort535(v){
  if (arguments.length) {
    RV_LOG_SORT535 = (v === "risk" || v === "chg" || v === "gap") ? v : "time";
    try { localStorage.setItem("chan_rv_sort535", RV_LOG_SORT535); } catch (e) {}
  }
  return RV_LOG_SORT535;
}
var RV_LOG_SORTTX537 = { time:"⇅ 最新在前", risk:"⇅ 风险在前", chg:"⇅ 涨幅在前", gap:"⇅ 贴近买区" };
function rvLogSortNext537(){ return RV_LOG_SORT535 === "time" ? "risk" : RV_LOG_SORT535 === "risk" ? "chg" : RV_LOG_SORT535 === "chg" ? "gap" : "time"; }

/* ===== v1.60.538 排序档位面板：长按胶囊直接选档 =====
   四档循环点错要连点三下才回默认，所以加一个长按 0.5s 的面板。
   短按仍是循环（v537 的手感不变）；面板插在说明行下方，走文档流，不浮层遮挡卡片。 */
var RV_LOG_SEL538 = [["time","⇅","最新在前"],["risk","⚠","风险在前"],["chg","↗","涨幅在前"],["gap","◎","贴近买区"]];
var RV_LOG_SHEET538 = null;
var RV_LOG_SHEETT538 = 0;
function rvLogSheetClose538(){
  if (RV_LOG_SHEET538 && RV_LOG_SHEET538.parentNode) RV_LOG_SHEET538.parentNode.removeChild(RV_LOG_SHEET538);
  RV_LOG_SHEET538 = null;
  try { document.removeEventListener("click", rvLogSheetDoc538, true); } catch (e) {}
}
function rvLogSheetDoc538(e){
  if (!RV_LOG_SHEET538) return;
  var chip = document.querySelector("#rvLogAna [data-logsort]");
  if (chip && chip.contains(e.target)) return;          // 长按抬手那一瞬间落在胶囊上的 click，不算「点外面」
  if (Date.now() - RV_LOG_SHEETT538 < 260) return;     // 极快连点防误关
  if (RV_LOG_SHEET538.contains(e.target)) return;
  rvLogSheetClose538();
}
function rvLogSheet538(mod){
  if (RV_LOG_SHEET538) { rvLogSheetClose538(); return; }
  var box = document.getElementById("rvLogAna");
  if (!box) return;
  var sub = box.querySelector(".rvlg-sub533");
  if (!sub) return;
  var html = '<div class="rvlg-sheet538" data-logsheet="1">';
  RV_LOG_SEL538.forEach(function(o){
    html += '<span class="sk' + (RV_LOG_SORT535 === o[0] ? " on" : "") + '" data-logsortset="' + o[0] + '">' +
      '<b>' + o[1] + '</b><i>' + o[2] + '</i></span>';
  });
  html += '</div>';
  var host = document.createElement("div");
  host.innerHTML = html;
  var sheet = host.firstChild;
  sub.parentNode.insertBefore(sheet, sub.nextSibling);
  RV_LOG_SHEET538 = sheet;
  RV_LOG_SHEETT538 = Date.now();
  Array.prototype.forEach.call(sheet.querySelectorAll("[data-logsortset]"), function(el){
    el.onclick = function(ev){
      if (ev) { try { ev.stopPropagation(); ev.preventDefault(); } catch (e) {} }
      var v = el.getAttribute("data-logsortset") || "time";
      rvLogSheetClose538();
      rvLogSort535(v);
      rvLogLimReset539(mod);
      rvScanRender(mod);
      try { if (window.__qnavSync) setTimeout(window.__qnavSync, 60); } catch (e) {}
    };
  });
  setTimeout(function(){ document.addEventListener("click", rvLogSheetDoc538, true); }, 0);
}
/* 涨幅：只用刷新价带回来的当日涨跌；没刷新过的记录没有这个数，沉到底（不拿扫描价现编一个） */
function rvScanPct537(r){
  if (rvLive534(r) === null) return null;
  /* v1.60.542：12h 内也可能是「昨天收盘」的快照，那一天的涨跌幅跟今天不是同一天，不能拿来排今天的队 */
  if (rvLiveDay542(r) !== rvScanDay(Date.now())) return null;
  return isFinite(r.livePct) ? r.livePct : null;
}
function rvLiveDay542(r){
  if (!r || !isFinite(r.liveAt) || !(r.liveAt > 0)) return "";
  try { return rvScanDay(r.liveAt); } catch (e) { return ""; }
}
function rvLiveStale542(r){ return rvLive534(r) !== null && rvLiveDay542(r) !== rvScanDay(Date.now()); }
/* 距买区的相对偏离：买区内=0，区外按「到买区中值的百分比」的绝对值算——分母与状态标签
   「距买区 +x%」同一个 mid，界面上看到的数和排序依据必须是一回事，否则用户没法核对。 */
function rvScanGap537(r){
  var p = rvPx534(r);
  if (!isFinite(p) || !(p > 0)) return null;
  var hi = Number(r.buyHi || r.buy) || 0, lo = Number(r.buyLo || r.buy) || 0;
  if (!(hi > 0) || !(lo > 0)) return null;
  if (lo > hi) { var t = lo; lo = hi; hi = t; }
  var mid = (lo + hi) / 2;
  if (!(mid > 0)) return null;
  if (p >= lo && p <= hi) return 0;
  return Math.abs(p - mid) / mid;
}

/* ===== v1.60.534 记录列表：一键刷新现价 =====
   点「↻ 刷新现价」把记录里所有股票（跨模块去重，一次最多 20 个代码）的当前价拉一遍，
   写回每条记录的 live / livePct / liveAt；卡片「现价」列改显示刷新后的价，
   「买入价」仍是扫描那一刻的价，两者不能混。
   状态判据（进买区 / 低于买区 / 破止损）也跟着用刷新价，否则 chip 上的档数会跟现价对不上。 */
var RV_LIVE_TTL534 = 12 * 3600 * 1000;   // 超过 12 小时的刷新价不再当「现价」用，退回扫描价
var RV_LOG_RF534 = null;                 // 单飞标记：{total, done, hit, miss, at, q}
var RV_LOG_RFTXT534 = "";                // 上一次刷新的结果文案（本次会话内保留）

function rvLive534(r){
  if (!r || !isFinite(r.live) || !(r.live > 0)) return null;
  if (!isFinite(r.liveAt) || !(r.liveAt > 0)) return null;
  if ((Date.now() - r.liveAt) > RV_LIVE_TTL534) return null;
  return r.live;
}
function rvPx534(r){ var v = rvLive534(r); return v !== null ? v : r.price; }
function rvLiveTag534(r){
  var v = rvLive534(r);
  if (v === null) return { cap: "", txt: "" };
  var t = "", md = "";
  try { t = rvScanHM(r.liveAt); } catch (e) { t = ""; }
  /* v1.60.542：跨了自然日的快照，把日期写出来，并说明涨跌幅是那一天的、不是今天的 */
  var stale = rvLiveStale542(r);
  if (stale) {
    try { md = rvScanDay(r.liveAt).slice(5); } catch (e) { md = ""; }
    return { cap: "隔日 " + md + " " + t, txt: "当日涨跌不适用", stale: true };
  }
  var pct = isFinite(r.livePct) ? r.livePct : null;
  return { cap: "刷新 " + t, txt: pct === null ? "" : ((pct > 0 ? "+" : "") + pct.toFixed(2) + "%"), stale: false };
}
function rvLogCodes534(list){
  var out = [], seen = {};
  (list || []).forEach(function(r){
    var c = ctNameClean(r.code);
    if (!c || seen[c]) return;
    seen[c] = 1; out.push(c);
  });
  return out;
}
/* 全部记录的现价一次拉完：跨模块去重，20 个代码一批，批间 380ms，避免打爆接口。
   失败批次只记 miss，不影响已成功的批次；一条都没拿到就明确说「刷新失败」，不假装成功。 */
function rvLogRefresh534(mod, cb){
  if (RV_LOG_RF534) return;                       // 刷新中，忽略重复点击
  var codes = rvLogCodes534(rvScanLoad());
  if (!codes.length) { RV_LOG_RFTXT534 = "没有记录可刷新"; rvScanRender(mod); return; }
  var job = RV_LOG_RF534 = { total: codes.length, done: 0, hit: 0, miss: 0, at: 0, q: {} };
  function paint(){
    var el = document.querySelector("[data-logref]");
    if (el && RV_LOG_RF534) {
      el.className = "rvlg-rf534 busy";
      el.innerHTML = "↻ 刷新中 " + job.done + "/" + job.total;
    }
  }
  paint();
  var CH = 20, i = 0;
  function next(){
    if (i >= codes.length) {
      var n = 0, now = job.at || Date.now(), l2 = rvScanLoad();
      l2.forEach(function(r){
        var q = job.q[ctNameClean(r.code)];
        if (q && isFinite(q.price) && q.price > 0) {
          r.live = Number(q.price.toFixed(3));
          r.livePct = isFinite(q.pct) ? Number(q.pct.toFixed(2)) : null;
          r.liveAt = now; n++;
        }
      });
      if (n) rvScanStore(l2);
      RV_LOG_RF534 = null;
      RV_LOG_RFTXT534 = n ? ("已刷新 " + n + " 条 · " + rvScanHM(now)) : "刷新失败（报价没有返回）";
      ["复盘", "选股", "战法", "股评", "分析"].forEach(function(m){ rvScanRender(m); });
      if (cb) cb(job);
      return;
    }
    var chunk = codes.slice(i, i + CH);
    i += CH;
    job.at = Date.now();
    rvGet("https://qt.gtimg.cn/q=" + chunk.map(rvTencentSym).join(","), "腾讯快照").then(function(t){
      var q = rvParseTencent(t) || {};
      chunk.forEach(function(c){
        var rec = q[normalizeSymbol(c)] || q[rvTencentSym(c)] || q[c] || q[String(c).toUpperCase()];
        if (rec && isFinite(rec.price) && rec.price > 0) { job.q[ctNameClean(c)] = rec; job.hit++; }
        else job.miss++;
      });
    }).catch(function(){ job.miss += chunk.length; })
      .then(function(){
        job.done = Math.min(i, codes.length);
        if (RV_LOG_RF534) paint();
        setTimeout(next, 380);
      });
  }
  next();
}

function rvScanFiltered(mod){
  var any = rvScanAllMode(mod);
  var kw = String(RV_LOG_UI.kw[mod] || "").trim().toLowerCase();
  var day = String(rvScanDay(Date.now()) || "");
  var all = rvScanLoad().filter(function(r){ return any || r.mod === mod; }).sort(function(a, b){ return b.at - a.at; });
  var list = all.filter(function(r){
    /* v1.60.542：时间窗三档——今天 / 近 7 天（含今天，按自然日算）/ 不限 */
    if (RV_LOG_WIN542 !== "all") {
      var rd = String(r.day || "");
      if (RV_LOG_WIN542 === "today") { if (rd !== day) return false; }
      else {
        var cut = rvScanDay(Date.now() - 6 * 86400000);
        if (!(rd >= cut)) return false;
      }
    }
    if (!kw) return true;
    return (String(r.code || "") + " " + String(r.name || "")).toLowerCase().indexOf(kw) >= 0;
  });
  /* v1.60.533：状态筛选叠在「今天 / 关键词」之后，base 留给计数与 chip 用 */
  var base = list;
  if (RV_LOG_ST533) list = list.filter(function(r){ return rvScanStat(r).k === RV_LOG_ST533; });
  /* v1.60.535：风险在前 —— 破止损 → 低于买区 → 进买区 → 其它，同档再按时间倒序。
     默认仍是「最新在前」；这个开关只改排序，不改任何筛选结果。
     v1.60.537：再扩两档——涨幅在前（当日涨幅大的先看，没刷新过的沉底）、
     贴近买区（离买区远近的百分比，买区内为 0，越远越后；没买区的沉底）。 */
  if (RV_LOG_SORT535 === "risk") {
    list = list.slice().sort(function(a, b){
      var ra = rvScanRank535(rvScanStat(a).k), rb = rvScanRank535(rvScanStat(b).k);
      return ra - rb || (b.at - a.at);
    });
  } else if (RV_LOG_SORT535 === "chg") {
    list = list.slice().sort(function(a, b){
      var pa = rvScanPct537(a), pb = rvScanPct537(b);
      if (pa === null && pb === null) return b.at - a.at;
      if (pa === null) return 1;                 // 没涨跌幅的沉底，不假装是 0
      if (pb === null) return -1;
      return (pb - pa) || (b.at - a.at);
    });
  } else if (RV_LOG_SORT535 === "gap") {
    list = list.slice().sort(function(a, b){
      var ga = rvScanGap537(a), gb = rvScanGap537(b);
      if (ga === null && gb === null) return b.at - a.at;
      if (ga === null) return 1;
      if (gb === null) return -1;
      return (ga - gb) || (b.at - a.at);
    });
  }
  return { all:all, base:base, list:list };
}

function rvScanRank535(k){ return k === "stop" ? 0 : k === "low" ? 1 : k === "in" ? 2 : k === "far" ? 3 : 4; }

function rvScanStat(r){
  /* v1.60.534：判据用「刷新后的现价」优先——点过刷新以后还拿扫描价判档位，chip 和现价就对不上 */
  var p = rvPx534(r), hi = r.buyHi || r.buy, lo = r.buyLo || r.buy;
  var mid = (lo && hi) ? (lo + hi) / 2 : (r.buy || null);
  if (!p || !mid) return { k:"", t:"", c:"#6b7078" };
  if (r.stop && p <= r.stop) return { k:"stop", t:"✕ 破止损", c:"#b3261e" };
  if (lo && p < lo) return { k:"low", t:"低于买区", c:"#1a4d8f" };
  if (hi && p <= hi) return { k:"in", t:"✓ 进买区", c:"#137333" };
  var d = (p - mid) / mid * 100;
  /* v1.60.534：现价旁已经有「刷新时刻 · 当日涨跌」，这里再给一个裸百分数会看混，
     明确标成「距买区」而不是又一个涨跌幅 */
  return { k:"far", t:"距买区" + (d > 0 ? "+" : "") + d.toFixed(1) + "%", c:"#6b7078" };
}

function rvScanToAna(el){
  if (!el) return;
  var code = String(el.getAttribute("data-code") || "").replace(/^(sh|sz|bj)/i, "");
  var name = el.getAttribute("data-name") || code;
  if (!code) return;
  window.RV_UNIVERSE = [{ code:code, name:name }];
  window.RV_POOL_TS = Date.now();
  window.RV_POOL_SRC = "记录复核·单只";
  var tab = document.querySelector('.mt[data-view="analyze"]');
  if (tab) tab.click();
  window.__rvAnaFrom = code;
  setTimeout(function(){
    try { if (typeof agRun === "function") agRun(); } catch (e) {}
  }, 220);
}

function rvScanRow(r, mod){
  function num(v){ return v ? v.toFixed(2) : "—"; }
  var tag = r.priceSrc ? String(r.priceSrc).replace(/最新收盘/g, "收盘") : "";
  /* v1.60.534：现价列显示刷新后的价（有点「↻ 刷新现价」时），没刷新过就退回扫描价 */
  var lv = rvLive534(r), lvt = rvLiveTag534(r);
  var pxShow = (lv !== null) ? lv : r.price;
  var pxTag = (lv !== null) ? (lvt.cap + (lvt.txt ? ' · ' + lvt.txt : '')) : tag;
  /* v1.60.542：隔日快照拆成两行——「隔日 12-13 21:30」不折行，说明另起一行小字，不再把「不适用」拆开 */
  var pxTagH = (lv !== null && lvt.stale)
    ? ('<i class="rvst542">' + esc(lvt.cap) + '</i><i class="rvst542n">' + esc(lvt.txt) + '</i>')
    : esc(pxTag);
  var key = String(r.code) + "@" + String(r.at);
  var held = rvHoldHas(key);
  var st = rvScanStat(r);
  var bp = rvScanBuyPrice(r);
  var bmid = rvScanBuyMid(r);
  /* v1.60.370：老记录 name 可能等于 code（扫描时只给了代码），显示与「加入持仓/复核」
     一律用实时解析出的名称；解析不到才退回代码。
     v1.60.417：改走 ctNameShow——代码→名的可信映射优先，记录里的名字只当兜底；
     兜底名若已被别的代码占用（错名的特征），一律不用，宁可显示代码也不错名。 */
  var nm = ctNameShow(r.code, r.name);
  var nmShow = (nm && ctNameClean(nm) !== ctNameClean(r.code)) ? nm : "";
  /* v1.60.339：记录自带当时的体检档与阈值，换阈值后老记录仍可解释 */
  var dhH = "";
  if (r.dh && r.dh.g) {
    var dc = r.dh.g === "充分" ? "#0b6b38" : (r.dh.g === "勉强" ? "#8a5200" : "#c62828");
    dhH = '<i class="rvlg-dh" style="color:' + dc + ';border-color:' + dc + '" title="' +
      esc((r.dh.th || "阈值未记录") + (r.dh.c ? "（当时已自定义）" : "（当时默认）")) + '">体检' + esc(r.dh.g) + '</i>';
  }
  /* v1.60.409：全部模式下每行标来源模块，一眼看出这条是选股筛的还是复盘筛的 */
  var modH = (mod && rvScanAllMode(mod) && r.mod)
    ? '<i style="font-style:normal;font-size:9px;color:#6b7078;border:1px solid #dadce0;border-radius:999px;padding:0 5px;margin-left:4px;white-space:nowrap;display:inline-block">' + esc(r.mod) + '</i>' : '';
  /* v1.60.409：结构没算出来的票也留记录，但要标明白「没有结构位」，不能看着像买点 */
  var noStructH = (r.watch && !r.buyLo && !r.buyHi)
    ? '<i style="font-style:normal;font-size:9px;color:#8a5a00;border:1px solid #e8d3a3;background:#fff8e1;border-radius:999px;padding:0 5px;margin-left:4px;white-space:nowrap;display:inline-block">无结构位</i>' : '';
  return '<tr data-st="' + esc(st.k || "none") + '" data-k="' + esc(key) + '">' +
    '<td class="rvlg-t"><b>' + esc(r.hm || "") + '</b><br><span>' + esc(String(r.day || "").slice(5)) + '</span></td>' +
    '<td class="rvlg-s"><span class="rvlg-go" data-logana="1" data-code="' + esc(r.code) + '" data-name="' + esc(nmShow || r.code) + '">' +
      (nmShow ? '<b>' + esc(nmShow) + '</b><span>' + esc(r.code) + '</span>'
              : '<b>' + esc(r.code) + '</b><i style="display:block;font-size:9px;color:#8a5200;font-weight:400;font-style:normal">名称未取到</i>') + '</span>' +
      dhH + modH + noStructH + '</td>' +
    '<td class="rvlg-p"><b>' + num(pxShow) + '</b><br><span>' + pxTagH + '</span>' +
      (st.t ? '<i class="rvlg-st" style="color:' + st.c + '">' + st.t + '</i>' : '') + '</td>' +
    '<td class="rvlg-buyv"><b>' + (bp ? bp.toFixed(2) : '—') + '</b><br><span>' +
      (bp ? '扫描时' : (r.watch ? '观察' : '未记录')) + '</span></td>' +
    '<td class="rvlg-k">' +
      '<span class="rvlg-buy"><i>' + (r.watch ? "观察" : (r.buyLo && r.buyHi ? "买区" : "买")) + '</i>' +
        (r.buyLo && r.buyHi ? (r.buyLo.toFixed(2) + "~" + r.buyHi.toFixed(2)) : num(r.buy)) + '</span>' +
      '<span class="rvlg-stop"><i>损</i>' + num(r.stop) + '</span>' +
      '<span class="rvlg-tp"><i>盈</i>' + num(r.tp) + '</span>' +
    '</td>' +
    '<td><span class="rvlg-add' + (held ? ' held' : '') + '" data-loghold="1" data-key="' + esc(key) +
      '" data-code="' + esc(r.code) + '" data-name="' + esc(nmShow || r.code) + '" data-price="' + (bmid || r.price || "") +
      '" data-stop="' + (r.stop || "") + '">' + (held ? '已加入' : '加入持仓') + '</span></td>' +
  '</tr>';
}

/* v1.60.370：把「name 为空/等于代码」的记录批量补名。
   每轮最多 6 只、间隔 650ms，成功才落盘并重渲染；失败的代码本会话不再重试，
   避免离线时每次翻页都打一串请求。 */
var RV_NAME_FIXING = false;
var RV_NAME_TRIED = {};
/* v1.60.417：同步修名独立出来，不受「在线补名进行中」的互斥标记影响。
   之前整段被 RV_NAME_FIXING 挡住，异步一跑起来，错名就再也修不掉了。 */
function rvScanRepairNames(){
  var l0 = rvScanLoad(), n = 0;
  l0.forEach(function(r){
    var c = ctNameClean(r.code);
    if (!c) return;
    var nm0 = ctNameKnown(c);
    var bad = !r.name || ctNameClean(r.name) === c;
    /* v1.60.417：名字与「代码→名」不一致时以映射为准——老版本把别的股票名字写了进来，
       只补空名不修错名，错名就会一直留在记录里。 */
    if (nm0 && (bad || ctNameClean(r.name) !== ctNameClean(nm0))) { r.name = nm0; n++; }
  });
  if (n) rvScanStore(l0);
  return n;
}
function rvScanFixNames(mod){
  /* 先同步补：本地已知的名字（内置表 / 标的池 / 持仓 / 上次在线缓存）直接回写，
     不联网、不等待；只有仍未知的才进在线队列。 */
  try { rvScanRepairNames(); } catch (e) { __diag(e, "silent"); }
  if (RV_NAME_FIXING) return;
  var l0 = rvScanLoad();
  var miss = [], seen = {};
  l0.forEach(function(r){
    var c = ctNameClean(r.code);
    if (!c || seen[c]) return;
    if ((!r.name || ctNameClean(r.name) === c) && !ctNameKnown(c) && !RV_NAME_TRIED[c]) { seen[c] = 1; miss.push(c); }
  });
  if (!miss.length) return;
  RV_NAME_FIXING = true;
  var batch = miss.slice(0, 6);
  batch.forEach(function(c){ RV_NAME_TRIED[c] = Date.now(); });
  ctNameBackfill(batch, function(changed){
    RV_NAME_FIXING = false;
    if (changed) {
      var n = 0;
      try { n = rvScanRepairNames(); } catch (e) { __diag(e, "silent"); }
      if (n) ["复盘", "选股", "战法", "股评", "分析"].forEach(function(m){ rvScanRender(m); });
    } else {
      rvScanFixNames(mod);
    }
  });
}

function rvScanBody(mod){
  var box = $(rvScanBoxId(mod));
  if (!box) return;
  var tb = box.querySelector("[data-logbody]");
  if (!tb) return;
  var f533 = rvScanFiltered(mod);
  var list = f533.list, base = f533.base || list;
  RV_LOG_LIST539[mod] = list;                       // v1.60.539：追加时复用这份顺序
  var cap = rvLogShown539(mod, list.length);
  var from = rvLogFrom540(mod);                     // v1.60.540：窗口起点（顶部可能已折叠）
  if (from > cap) from = 0;
  var h = rvScanRowsHtml539(list, from, cap, mod);
  if (!list.length) h = '<tr><td colspan="6" class="rvlg-empty">没有匹配的记录</td></tr>';
  tb.innerHTML = h;
  rvScanBindRows539([].slice.call(tb.querySelectorAll("tr[data-st]")));
  try { rvScanSpacerSync540(mod); } catch (e) { __diag(e, "silent"); }
  try { rvScanEstSoon541(mod); } catch (e) { __diag(e, "silent"); }
  var cnt = box.querySelector("[data-logcnt]");
  if (cnt) {
    var nIn = 0, nStop = 0, nLow = 0;
    for (var q = 0; q < base.length; q++) { var kk = rvScanStat(base[q]).k; if (kk === "in") nIn++; else if (kk === "stop") nStop++; else if (kk === "low") nLow++; }
    /* v1.60.533：档数已由上面的状态 chip 承担，这里只报条数，不再重复三种颜色 */
    cnt.innerHTML = (RV_LOG_ST533 ? ('筛出 <b>' + list.length + '</b> · 共 <b>' + base.length + '</b> 条')
                                  : ('列表 <b>' + list.length + '</b> 条'));
  }
  try { rvScanFixNames(mod); } catch (e) { __diag(e, "silent"); }
  rvScanMore539(mod);                              // v1.60.539：底部「再看 N 条 / 收起」
  rvVScrollInit540();                              // v1.60.540：滚动时续批 / 回填 / 回收
  rvFitWrap541();                                  // v1.60.541：fitUi528 跑完就重算未加载段的占位高度
}

/* ===== v1.60.620 分析档案跟进（TRK）=====
   台账（chan_rv_scan_v1）只记「当时怎么判断的」，从不回答「后来对了没有」。
   这一段补后半句：把每条记录配上它之后的真实日线，算触达、止损、止盈、T+N、R，
   再按模块 / 按信号聚合出胜率与期望——判据改得好不好，从今往后有数可查。

   取数不新开口径：仍走既有日线链（新浪 → 同花顺 → 东财 → 腾讯 → MCP），
   只复用 klineUrl + fetchKlineText，因此「档案里用的行情」与「分析时用的行情」是同一套。 */
var TRK_KEY = "chan_trk_v620";
var TRK_BAK = "chan_trk_v620_bak";
var TRK_LAST = "chan_trk_last_v620";      /* 最近一次自动跟进日期，每天只自动跑一轮 */
var RV_TRK_OPEN = {};                      /* mod → 面板是否展开 */
var TRK_RUN = null;                        /* {done,total,cur,recs} 运行中 */
var TRK_MSG = "";
var TRK_CSV = "";
var TRK_AUTO_T = 0;

function trkStoreLoad(){
  var o = null;
  try { o = JSON.parse(nvGet(TRK_KEY) || "null"); } catch (e) { o = null; }
  if (!o || typeof o !== "object" || !o.items) {
    try { o = JSON.parse(nvGet(TRK_BAK) || "null"); } catch (e2) { o = null; }
  }
  if (!o || typeof o !== "object" || !o.items) o = { v: "620", at: 0, items: {} };
  return o;
}
function trkStoreSave(o){
  o.at = Date.now();
  var js = JSON.stringify(o), ok = false;
  try { window.localStorage.setItem(TRK_KEY, js); ok = true; } catch (e) { ok = false; }
  try { NATIVE.saveSetting(TRK_KEY, js); } catch (e) {}
  if (!ok) { try { window.localStorage.setItem(TRK_BAK, js); } catch (e2) {} }
}

/* 台账 + 跟进结果 join。trk 为 null 表示这条还没跑过。 */
function trkJoin(){
  var st = trkStoreLoad(), rows = [], miss = 0;
  rvScanLoad().forEach(function(r){
    if (!r || !r.id) return;
    var t = st.items[r.id] || null;
    if (!t) miss++;
    rows.push({ rec: r, mod: String(r.mod || "未标模块"), sig: (typeof TRK !== "undefined" ? TRK.signalOf(r.basis) : ""), trk: t });
  });
  return { rows: rows, st: st, miss: miss, done: rows.length - miss, total: rows.length };
}

function trkFetchDaily(code, cb){
  var url = "";
  try { url = klineUrl(code, 240, 400); } catch (e) { cb("__ERR__" + e); return; }
  try {
    fetchKlineText(url, function(t){
      if (!t) { cb(null); return; }
      if (/^__ERR__/.test(String(t))) { cb(String(t)); return; }
      var bars = [];
      try { bars = TRK.parseCsv(parseKline(t, code, 240)); } catch (e) { bars = []; }
      cb(bars.length ? bars : null);
    });
  } catch (e) { cb("__ERR__" + e); }
}

/* mode: "due" 只跑没结果/未到期的；"all" 全量重算。
   max: 单次最多跑几只代码（自动跟调用 8，手动不限）。
   同一只票在台账里可能有多条记录（不同批次），按代码去重只取一次日线。 */
function trkRunAll(mode, max, cb){
  if (TRK_RUN) return;
  var j = trkJoin();
  var list = j.rows.filter(function(x){ return mode === "all" ? true : TRK.needRefresh(x.trk); });
  if (!list.length) { TRK_MSG = "没有需要跟进的记录（都已有结论）"; trkPaint(); if (cb) cb(); return; }
  var byCode = {}, codes = [];
  list.forEach(function(x){
    var c = String(x.rec.code || "");
    if (!c) return;
    if (!byCode[c]) { byCode[c] = []; codes.push(c); }
    byCode[c].push(x);
  });
  if (max && codes.length > max) codes = codes.slice(0, max);
  if (!codes.length) { TRK_MSG = "可跟进的记录缺少代码"; trkPaint(); if (cb) cb(); return; }

  var st = trkStoreLoad(), i = 0, okN = 0, failN = 0;
  TRK_RUN = { done: 0, total: codes.length, cur: "", recs: 0 };
  TRK_MSG = "";
  trkPaint();

  function step(){
    if (i >= codes.length) {
      TRK_RUN = null;
      try { nvSet(TRK_LAST, TRK.dayOf(Date.now())); } catch (e) {}
      /* 清掉已不在台账里的旧结论，避免台账清空后残缺统计 */
      var alive = {};
      rvScanLoad().forEach(function(r){ if (r && r.id) alive[r.id] = 1; });
      Object.keys(st.items).forEach(function(k){ if (!alive[k]) delete st.items[k]; });
      trkStoreSave(st);
      TRK_MSG = "跟进完成：" + okN + " 只有结论" + (failN ? ("，" + failN + " 只取数失败（保留旧结论）") : "");
      trkPaint();
      if (cb) cb();
      return;
    }
    var code = codes[i++];
    TRK_RUN.cur = code;
    TRK_RUN.done = i - 1;
    trkPaint();
    trkFetchDaily(code, function(res){
      if (res && res.length) {
        byCode[code].forEach(function(x){
          var t = null;
          try { t = TRK.evalRecord(x.rec, res, { horizon: TRK.H_DEF }); } catch (e) { t = null; }
          if (!t) return;
          t.bars = res.length;
          t.px = res[res.length - 1].c;
          st.items[x.rec.id] = t;
          TRK_RUN.recs++;
        });
        okN++;
      } else {
        failN++;
      }
      TRK_RUN.done = i;
      setTimeout(step, 320);   /* 串行 + 间隔：新浪按 IP 限流，连发会被整体冷却 */
    });
  }
  step();
}

function trkPanelHtml(){
  var j = trkJoin();
  var withT = j.rows.filter(function(x){ return !!x.trk; });
  var g = TRK.agg(withT);
  var a = g.all;
  var adv = TRK.advice(g, 10);
  var dueN = j.rows.filter(function(x){ return TRK.needRefresh(x.trk); }).length;
  var pct = function(v){ return v == null ? "—" : (Math.round(v * 1000) / 10 + "%"); };
  var sign = function(v, unit){ return v == null ? "—" : ((v > 0 ? "+" : "") + v + (unit || "")); };

  var row = function(x){
    return '<tr><td>' + esc(x.key) + '</td><td>' + x.n + '</td><td>' + x.touched + '</td>' +
      '<td class="trkp-w">' + x.win + '</td><td class="trkp-l">' + x.loss + '</td>' +
      '<td>' + pct(x.winRate) + '</td><td>' + sign(x.avgT5, "%") + '</td><td>' + sign(x.avgR) + '</td></tr>';
  };
  var tb = j.rows.length ? (
    '<table class="trkp-tb"><thead><tr><th>模块</th><th>记录</th><th>触达</th><th>胜</th><th>负</th><th>胜率</th><th>均T+5</th><th>期望R</th></tr></thead><tbody>' +
    g.byMod.map(row).join("") + '</tbody></table>') : "";

  var tbSig = g.bySig.filter(function(x){ return x.touched >= 3; }).length ? (
    '<table class="trkp-tb"><thead><tr><th>信号</th><th>记录</th><th>触达</th><th>胜</th><th>负</th><th>胜率</th><th>均T+5</th><th>期望R</th></tr></thead><tbody>' +
    g.bySig.filter(function(x){ return x.touched >= 3; }).map(row).join("") + '</tbody></table>') : "";

  /* v1.60.621：反哺建议可以一键落到权重表（只降提示优先级，不改判据）。
     已经降过的显示当前档位并能恢复——不然点一次就再也回不去了。 */
  var wo621 = wLoad621();
  var advH = adv.length
    ? '<div class="trkp-adv"><b>反哺建议</b>（样本 ≥10 才说话，不拿几条样本砍模块；点「应用降权」只改提示优先级，不动判据）<br>' +
      adv.map(function(x){
        var wv = (wo621 && TRK.wOf) ? TRK.wOf(wo621, x.scope, x.key) : 1;
        var tag = 'data-trkw="' + esc(x.scope) + '|' + esc(x.key) + '|';
        var btn = wv < 1
          ? '<span class="trkp-wbtn on" ' + tag + '1">已降权 ' + Math.round(wv * 100) + '% · 恢复</span>'
          : '<span class="trkp-wbtn" ' + tag + TRK_W_DEF + '">应用降权 ' + Math.round(TRK_W_DEF * 100) + '%</span>';
        return '· ' + esc(x.scope) + '「' + esc(x.key) + '」' + esc(x.why) + ' → ' + esc(x.note) + ' ' + btn;
      }).join("<br>") + '</div>'
    : '<div class="trkp-adv trkp-ok">暂无需要降权的模块：要么触达样本不足 10 条，要么胜率/期望还没踩到降权线。</div>';

  var runH = TRK_RUN
    ? '<span class="trkp-run">↻ 取数中 ' + TRK_RUN.done + '/' + TRK_RUN.total + '（' + esc(TRK_RUN.cur || "") + '）</span>'
    : ('<span class="trkp-btn" data-trkrun="due">跟进到期' + (dueN ? ' · ' + dueN : '') + '</span>' +
       '<span class="trkp-btn" data-trkrun="all">全部重算</span>');

  return '<div class="trkp620" style="border:1px solid #dfe3e8;border-radius:8px;padding:8px 9px;margin:6px 0;background:#fbfcfd">' +
    '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:11.5px;font-weight:600;color:#202124">' +
      '<span>📈 分析档案跟进</span>' +
      '<span style="font-weight:400;color:#6b7078">已跟进 ' + j.done + '/' + j.total + ' 条' +
        (nvGet(TRK_LAST) ? (' · 上次 ' + esc(nvGet(TRK_LAST))) : '') + '</span>' +
    '</div>' +
    '<div style="font-size:11.5px;color:#3c4043;margin-top:4px;line-height:1.6">' +
      '触达 <b>' + a.touched + '</b> · 胜 <b class="trkp-w">' + a.win + '</b> / 负 <b class="trkp-l">' + a.loss + '</b>' +
      ' · 胜率 <b>' + pct(a.winRate) + '</b> · 触达率 <b>' + pct(a.hitRate) + '</b>' +
      ' · 均 T+5 <b>' + sign(a.avgT5, "%") + '</b> · 期望R <b>' + sign(a.avgR) + '</b>' +
      ' · MFE/MAE ' + sign(a.avgMFE, "%") + '/' + sign(a.avgMAE, "%") +
      (a.untouched ? (' · 未触达 ' + a.untouched) : '') + (a.watch ? (' · 观望 ' + a.watch) : '') +
      ((a.settled || 0) < 10 ? (' · <span style="color:#8a5a00">已分胜负仅 ' + (a.settled || 0) + ' 条，结论仅供参考</span>') : '') +
    '</div>' +
    '<div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 4px">' + runH +
      '<span class="trkp-btn" data-trkexport="1">导出 CSV</span>' +
      '<span class="trkp-btn" data-trkclose="1">收起</span></div>' +
    (TRK_MSG ? '<div style="font-size:11px;color:#8a5a00;background:#fff8e1;border-left:3px solid #8a5200;padding:5px 7px;border-radius:4px;margin:4px 0">' + esc(TRK_MSG) + '</div>' : '') +
    tb + (tbSig ? '<div style="font-size:11px;color:#6b7078;margin:6px 0 2px">按信号（触达 ≥3 才列）</div>' + tbSig : '') +
    advH +
    (TRK_CSV ? '<div style="font-size:11px;color:#6b7078;margin-top:5px">CSV 全文（长按全选复制）：</div>' +
      '<textarea readonly style="width:100%;height:120px;font-size:10px;font-family:monospace">' + esc(TRK_CSV) + '</textarea>' : '') +
    '<div style="font-size:10px;color:#80868b;margin-top:5px;line-height:1.55">' +
      '口径：记录日当天那根 K 线不参与评估（防前视）；有买区就等价格回到区间，成交价取 min(区间上沿, 当日开盘)，跳空低开按开盘价；' +
      '止损与止盈同日都触及时按先止损计；到期（20 个交易日）未破位则 R≥+1 记胜、R≤-0.5 记负、其余记平。' +
      '观望记录只算「有没有进观察区」，不计胜率；既无买区又无买价的记录用当时现价做参考，只算方向不算成交。' +
    '</div>' +
  '</div>';
}

function trkBoxOf(mod){
  var b = document.querySelectorAll("[data-trkbox620]");
  for (var i = 0; i < b.length; i++) if (b[i].getAttribute("data-trkbox620") === mod) return b[i];
  return null;
}

function trkBind(box, mod){
  if (!box) return;
  box.querySelectorAll("[data-trkrun]").forEach(function(el){
    el.onclick = function(){
      var m = this.getAttribute("data-trkrun");
      trkRunAll(m === "all" ? "all" : "due", 0);
    };
  });
  var ex = box.querySelector("[data-trkexport]");
  if (ex) ex.onclick = trkExport;
  var cl = box.querySelector("[data-trkclose]");
  if (cl) cl.onclick = function(){ RV_TRK_OPEN[mod] = false; trkPaint(mod); };
  /* v1.60.621：一键应用 / 恢复反哺权重 */
  box.querySelectorAll("[data-trkw]").forEach(function(el){
    el.onclick = function(){
      var raw = String(this.getAttribute("data-trkw") || ""), p = raw.split("|");
      var scope = p[0], key = p[1], val = parseFloat(p[2]);
      if (!scope || !key || !isFinite(val)) return;
      var o = wLoad621() || (TRK && TRK.wNorm ? TRK.wNorm(null) : null);
      if (!o) return;
      try { o = TRK.wSet(o, scope, key, val, Date.now(), "面板手动" + (val >= 1 ? "恢复" : "降权")); } catch (e) {}
      wSave621(o);
      TRK_MSG = scope + "「" + key + "」" + (val >= 1 ? "已恢复到 100%" : "已降权到 " + Math.round(val * 100) + "%（只改提示优先级）");
      trkPaint(mod);
      /* 记录区顶部的核心结论也要跟着披露 */
      try { coreRepaint(mod); } catch (e2) {}
    };
  });
}

function trkPaint(mod){
  var mods = mod ? [mod] : ["复盘", "选股", "战法", "股评", "分析"];
  mods.forEach(function(m){
    var box = trkBoxOf(m);
    if (box) {
      if (!RV_TRK_OPEN[m]) { box.hidden = true; box.innerHTML = ""; }
      else if (typeof TRK === "undefined") { box.hidden = false; box.innerHTML = '<div style="font-size:11px;color:#c0392b">track.js 未加载</div>'; }
      else { box.hidden = false; box.innerHTML = trkPanelHtml(); trkBind(box, m); }
    }
    /* v1.60.621：跟进结果变了，顶部那句核心结论也得跟着变，
       否则点完「跟进」上面还写着「还没回看后来的走势」——自相矛盾。 */
    coreRepaint(m);
  });
}
/* 只换核心卡这一块，不动详细区（不重建列表、不丢滚动位置） */
function coreRepaint(mod){
  if (typeof CORE === "undefined") return;
  var box = $(rvScanBoxId(mod));
  if (!box) return;
  var old = box.querySelector("[data-corecard]");
  if (!old) return;
  var h = "";
  try { h = coreCardOf(mod); } catch (e) { return; }
  if (!h) return;
  try { old.outerHTML = h; } catch (e2) {}
  try { CORE.apply(box); } catch (e3) {}
}

function trkToggle(mod){
  RV_TRK_OPEN[mod] = !RV_TRK_OPEN[mod];
  if (RV_TRK_OPEN[mod]) {
    var box = trkBoxOf(mod);
    if (box) { box.hidden = false; box.innerHTML = trkPanelHtml(); trkBind(box, mod); }
  } else {
    var b2 = trkBoxOf(mod);
    if (b2) { b2.hidden = true; b2.innerHTML = ""; }
  }
}

function trkExport(){
  var j = trkJoin();
  var rows = j.rows.filter(function(x){ return !!x.trk; });
  if (!rows.length) { TRK_MSG = "还没有跟进结论，先点「跟进到期」"; trkPaint(); return; }
  var csv = TRK.toCsv(rows.map(function(x){ return { mod: x.mod, sig: x.sig, rec: x.rec, trk: x.trk }; }));
  var nm = "chan-track-" + TRK.dayOf(Date.now()) + ".csv";
  TRK_CSV = csv;
  if (typeof NATIVE !== "undefined" && NATIVE.canSaveFile && NATIVE.canSaveFile()) {
    if (NATIVE.platform === "android") {
      var r = null;
      try { r = JSON.parse(NATIVE.saveTextFile(nm, "\ufeff" + csv)); } catch (e) { r = null; }
      TRK_MSG = (r && r.ok) ? ("已保存 " + (r.path || nm)) : ("写文件失败（" + ((r && r.err) || "未知") + "），全文已放出，可长按复制");
    } else {
      window.__onSaveText = function(js){
        var x = null;
        try { x = JSON.parse(js); } catch (e) { x = null; }
        TRK_MSG = (x && x.ok) ? ("已保存 " + (x.path || nm)) : "写文件失败，全文已放出，可长按复制";
        trkPaint();
      };
      TRK_MSG = "正在写入 " + nm + " …";
      NATIVE.saveTextFile(nm, "\ufeff" + csv);
    }
  } else {
    TRK_MSG = "当前环境不能直接写文件，全文已放出，可长按全选复制";
  }
  trkPaint();
}

/* 每日首次进记录卡时自动跑一轮（最多 8 只代码），不阻塞、不刷屏 */
function trkAutoKick(){
  try {
    if (typeof TRK === "undefined") return;
    if (TRK_RUN || TRK_AUTO_T) return;
    var today = TRK.dayOf(Date.now());
    if (nvGet(TRK_LAST) === today) return;
    TRK_AUTO_T = setTimeout(function(){
      TRK_AUTO_T = 0;
      var j = trkJoin();
      if (!j.rows.some(function(x){ return TRK.needRefresh(x.trk); })) return;
      trkRunAll("due", 8);
    }, 2500);
  } catch (e) { __diag(e, "silent"); }
}

/* ===== v1.60.621 核心结论层接线（CORE）=====
   五个模块的结果区顶部塞一张「核心结论」卡（一句话 + ≤3 条要点），
   原来的表格 / 口径 / 跟进面板一行不删，整体包进 .coredetail，
   由卡片上的「简略 / 详细」切换（只切 class，不重建 DOM，所以滚动位置和已展开的记录都不会丢）。 */
/* 反哺权重的落盘（权重的规范化/增删逻辑在 track.js 里，纯函数好测） */
var WV_KEY621 = "chan_w_v621";
var TRK_W_DEF = 0.6;      /* 一键降权的默认档（与 track.js 的 W_DEF 一致） */
function wLoad621(){
  try { return (typeof TRK !== "undefined" && TRK.wNorm) ? TRK.wNorm(JSON.parse(nvGet(WV_KEY621) || "null")) : null; }
  catch (e) { return null; }
}
function wSave621(o){
  try { if (o) nvSet(WV_KEY621, JSON.stringify(o)); } catch (e) { __diag(e, "silent"); }
}
function coreDataOf(mod){
  var all = [], st = { "in": 0, low: 0, stop: 0, far: 0, "": 0 };
  try { all = rvScanFiltered(mod).all || []; } catch (e) { all = []; }
  var top = null, topD = Infinity, risk = null, riskGap = Infinity;
  all.forEach(function(r){
    if (!r) return;
    var s = rvScanStat(r) || {}, k = s.k || "";
    st[k] = (st[k] || 0) + 1;
    var px = rvPx534(r), lo = r.buyLo || r.buy, hi = r.buyHi || r.buy;
    var mid = (lo && hi) ? (lo + hi) / 2 : (lo || hi || 0);
    /* 「最该看」：没破止损的里面，离买区中值最近的那只 */
    if (k !== "stop" && mid > 0 && isFinite(px) && px > 0) {
      var d = Math.abs(px - mid) / mid;
      if (d < topD) { topD = d; top = { code: r.code, name: r.name, price: px, lo: lo, hi: hi, stk: k }; }
    }
    /* 「最危险」：离止损百分比最小的那只；已破止损时 gap 为负 */
    if (r.stop && isFinite(px) && px > 0) {
      var g = (px - r.stop) / px * 100;
      if (g < riskGap) { riskGap = g; risk = { code: r.code, name: r.name, price: px, stop: r.stop, gap: g }; }
    }
  });
  if (!top && all.length) {
    var r0 = all[0], p0 = rvPx534(r0);
    top = { code: r0.code, name: r0.name, price: p0, lo: (r0.buyLo || r0.buy), hi: (r0.buyHi || r0.buy), stk: (rvScanStat(r0) || {}).k };
  }
  var trk = null;
  try {
    var j = trkJoin(), mine = [];
    (j.rows || []).forEach(function(x){ if (x.mod === mod && x.trk) mine.push(x); });
    if (mine.length && typeof TRK !== "undefined") trk = TRK.agg(mine).all;
  } catch (e) { trk = null; }
  /* v1.60.621 反哺权重：这一批记录命中了哪些「已降权」的模块 / 信号 */
  var w = [];
  try {
    if (typeof TRK !== "undefined" && TRK.wHits) {
      var sigSet = {};
      all.forEach(function(r){ var s = TRK.signalOf(r.basis); if (s) sigSet[s] = 1; });
      w = TRK.wHits(wLoad621(), mod, Object.keys(sigSet));
    }
  } catch (e) { w = []; }
  return { mod: mod, n: all.length, st: st, top: top, risk: risk, trk: trk, w: w };
}
/* 核心卡 html（简略空态与正常态共用一份，避免两处文案漂移） */
function coreCardOf(mod){
  if (typeof CORE === "undefined") return "";
  try { CORE.init(); } catch (e) {}
  try { if (CORE.initCards) CORE.initCards(); } catch (e) {}
  var cd = coreDataOf(mod);
  try { if (!cd.n) { var tn = rvScanLoad().length; if (tn) cd.histN = tn; } } catch (e) {}
  return CORE.cardHtml(mod, CORE.briefOf(cd));
}
try { if (typeof CORE !== "undefined") CORE.setDataProvider(coreDataOf); } catch (e) {}

function rvScanRender(mod){
  var box = $(rvScanBoxId(mod));
  if (!box) return;
  /* v1.60.624：记录区不再挂 data-corehost，也不再调 CORE.apply。
     621 的机制是「加了 host 就按全局模式加 cc-brief，再隐藏 .rvlg / .coredetail」；
     卡撤掉后 host 标记还在的话，简略模式会把整张记录列表一起藏掉（实测 box 高 0、记录看不见）。
     记录区从此完全脱离 CORE 折叠体系，回到 621 之前的结构。 */
  var all = rvScanFiltered(mod).all;
  var totalN = rvScanLoad().length;
  if (!all.length) {
    box.innerHTML = '<div class="coredetail">' + '<div style="color:#6b7078;font-size:11px">还没有' + esc(mod) + '筛选记录。' +
      (totalN ? '（其它模块已有 <b>' + totalN + '</b> 条，点下面的「全部记录」一起看）' : '') +
      '跑一次' +
      (mod === "战法" ? "「按战法选股」" : mod === "复盘" ? "「按缠论结构重建点位」" : mod === "股评" ? "「生成股评」" : mod === "分析" ? "「开始扫描」" : "「扫描并生成操作建议」") +
      '，每只命中的票都会作为一条列表记录留在这里；结构没算出来的票也会留一行并标「无结构位」，不会再静默丢记录。</div>' +
      /* v1.60.620：当前时间窗内没有记录，但历史档案可能还在——跟进入口不能跟着列表一起消失，
         否则「今天没扫」就看不到过去几十条记录的胜率。 */
      (totalN ? ('<div style="margin-top:6px;display:flex;gap:6px;align-items:center;flex-wrap:wrap">' +
        '<span class="rvlg-tg' + (RV_TRK_OPEN[mod] ? ' on' : '') + '" data-trk="1">📈 跟进（历史 ' + totalN + ' 条）</span></div>' +
        '<div data-trkbox620="' + esc(mod) + '"' + (RV_TRK_OPEN[mod] ? '' : ' hidden') + '></div>') : '') + '</div>';
    var t0 = box.querySelector("[data-trk]");
    if (t0) t0.onclick = function(){
      trkToggle(mod);
      try { if (window.__qnavSync) setTimeout(window.__qnavSync, 60); } catch (e) {}
    };
    try { trkPaint(mod); } catch (e) { __diag(e, "silent"); }
    try { trkAutoKick(); } catch (e) { __diag(e, "silent"); }
    return;
  }
  var batchN = {}, bn = 0;
  all.forEach(function(x){ var k = x.batch || (x.day + " " + x.hm); if (!batchN[k]) { batchN[k] = 1; bn++; } });
  /* v1.60.533：状态计数 chip —— 点一下只看这一档，再点一下回到全部 */
  var cIn = 0, cLow = 0, cStop = 0;
  all.forEach(function(x){ var k2 = rvScanStat(x).k; if (k2 === "in") cIn++; else if (k2 === "low") cLow++; else if (k2 === "stop") cStop++; });
  var fltH = (cIn || cLow || cStop)
    ? '<div class="rvlg-flt533">' +
        (cIn ? '<span class="rvlg-fc533 f-in' + (RV_LOG_ST533 === "in" ? ' on' : '') + '" data-logst533="in">✓ 进买区 ' + cIn + '</span>' : '') +
        (cLow ? '<span class="rvlg-fc533 f-low' + (RV_LOG_ST533 === "low" ? ' on' : '') + '" data-logst533="low">低于买区 ' + cLow + '</span>' : '') +
        (cStop ? '<span class="rvlg-fc533 f-stop' + (RV_LOG_ST533 === "stop" ? ' on' : '') + '" data-logst533="stop">✕ 破止损 ' + cStop + '</span>' : '') +
        (RV_LOG_ST533 ? '<span class="rvlg-fclr533" data-logst533="">清除筛选</span>' : '') +
      '</div>' : '';
  var h = '<div class="rvlg">' +
    '<div class="rvlg-bar">' +
      '<span class="rvlg-tg' + (RV_LOG_WIN542 !== "all" ? ' on' : '') + '" data-logwin542="1" data-logtoday="1" title="点一下换时间窗：今天 → 近 7 天 → 不限时间">' + RV_LOG_WINTX542[RV_LOG_WIN542] + '</span>' +
      '<span class="rvlg-tg' + (RV_LOG_UI.all[mod] ? ' on' : '') + '" data-logall="1">全部记录 ' + totalN + '</span>' +
      '<input class="rvlg-kw" data-logkw="1" type="text" inputmode="search" placeholder="代码 / 名称" value="' + esc(RV_LOG_UI.kw[mod] || "") + '">' +
      /* v1.60.534：一键刷新全部记录的现价（跨模块去重，20 只一批） */
      '<span class="rvlg-rf534' + (RV_LOG_RF534 ? ' busy' : '') + '" data-logref="1">' +
        (RV_LOG_RF534 ? ('↻ 刷新中 ' + RV_LOG_RF534.done + '/' + RV_LOG_RF534.total) : '↻ 刷新现价') + '</span>' +
      '<span class="rvlg-tg' + (RV_TRK_OPEN[mod] ? ' on' : '') + '" data-trk="1" title="把每条记录配上它之后的真实日线，算触达/止损/止盈/T+N/R 与胜率">📈 跟进</span>' +
      '<span class="rvlg-cnt" data-logcnt="1"></span>' +
    '</div>' +
    fltH +
    '<div class="rvlg-sub rvlg-sub533"><span class="rvlg-sum533">共 <b>' + all.length + '</b> 条 · <b>' + bn + '</b> 次筛选</span>' +
      (RV_LOG_RFTXT534 ? '<span class="rvlg-rfst534' + (/^刷新失败|^没有记录/.test(RV_LOG_RFTXT534) ? ' bad' : '') + '">' + esc(RV_LOG_RFTXT534) + '</span>' : '') +
      '<span class="rvlg-sort535' + (RV_LOG_SORT535 !== "time" ? ' on' : '') + '" data-logsort="1" title="点一下换一种排法：最新 → 风险 → 涨幅 → 贴近买区"><i class="rvlg-hold541" data-holdfill="1"></i>' +
        RV_LOG_SORTTX537[RV_LOG_SORT535] + '</span>' +
      '<span class="rvlg-hint533" data-loghint="1">' + (RV_LOG_HINT533 ? '说明 ▴' : '说明 ▾') + '</span></div>' +
    '<div class="rvlg-hintbox533" data-loghintbox="1"' + (RV_LOG_HINT533 ? '' : ' hidden') + '>每次筛选追加一条列表记录，不覆盖历史。点股票名或整张卡按该股复核日线；<b>买入价</b>是扫描那一刻的现价（当时行情），不是买区中值；买区中值只用于「加入持仓」的登记成本。现价列用来判断现在是否进买区（✓进买区 / +x% 距买区 / ✕破止损）。股票名下的「体检充分/勉强/不足」是<b>当时那一刻</b>的证据充分度，长按标签可看当时用的判据阈值——后来调过阈值也不会改写老记录。<br><b>排序胶囊</b>点一下换一档：最新 → 风险（破止损在最前）→ 涨幅（刷新后的当日涨跌，大的在前）→ 贴近买区（离买区百分比小的在前）；<b>长按</b>这枚胶囊会弹四档面板，直接点选想看的档。没刷新过的记录在「涨幅」档里沉底，不拿扫描价现编涨跌幅。</div>' +
    (RV_SCAN_WARN ? '<div class="rvlg-warn" style="background:#fff8e1;border-left:3px solid #8a5200;border-radius:5px;padding:6px 8px;margin:6px 0;font-size:10.5px;color:#8a5a00">' + esc(RV_SCAN_WARN) + '</div>' : '') +
    '<div class="rvsp540" data-vsp="1" hidden></div>' +
    '<div data-trkbox620="' + esc(mod) + '"' + (RV_TRK_OPEN[mod] ? '' : ' hidden') + '></div>' +
    '<table class="rvlg-tb"><thead><tr><th>时间</th><th>股票</th><th>现价</th><th>买入价</th><th>买区 / 损 / 盈</th><th>操作</th></tr></thead><tbody data-logbody="1"></tbody></table>' +
    '<div class="rvse541" data-est="1" hidden></div>' +
    '<div class="rvlg-basis">口径：' + (RV_LOG_UI.all[mod] ? '跨模块（选股 / 复盘 / 战法 / 股评 / 分析）同一份记录，以各自记录的当时口径为准' : esc(all[0].basis || "结构位")) + (RV_LOG_UI.all[mod] ? '' : (all[0].src ? ' · ' + esc(all[0].src) : '（每行口径不同时以各自记录为准）')) + '</div>' +
    '<div class="rvlg-foot">' +
      '<span class="rvlg-mbtn" data-logtop="1">↑顶</span>' +
      '<span class="rvlg-mbtn" data-logbot="1">↓底</span>' +
      '<div class="rvlg-more" data-logmore="1"></div>' +
      '<span class="chip" data-logclear="1" style="cursor:pointer;background:#fff3e0;color:#b34700;font-size:10px">清空记录</span>' +
    '</div>' +
  '</div>';
  /* v1.60.621：正常态不再多包一层 div —— 包了会打断 app.css 里 `#rvLogAna > .rvlg` 这类直接子选择器，
     v536 的「撤掉内缩必出重叠」那条反向断言就是因为这个量不到而变红。
     v1.60.624：核心卡整块撤掉（用户要求记录区不做简略/详细），直接落列表。 */
  box.innerHTML = h;
  rvScanBody(mod);
  try { trkPaint(mod); } catch (e) { __diag(e, "silent"); }
  try { trkAutoKick(); } catch (e) { __diag(e, "silent"); }
  /* v1.60.620：档案跟进入口 */
  var trkEl = box.querySelector("[data-trk]");
  if (trkEl) trkEl.onclick = function(){
    trkToggle(mod);
    try { if (window.__qnavSync) setTimeout(window.__qnavSync, 60); } catch (e) {}
  };
  var tg = box.querySelector("[data-logwin542]");
  if (tg) tg.onclick = function(){
    rvLogWinCyc542();
    rvLogLimReset539(mod);                       // 结果集变了，回到第一批
    ["复盘", "选股", "战法", "股评", "分析"].forEach(function(m){ rvScanRender(m); });
    try { if (window.__qnavSync) setTimeout(window.__qnavSync, 60); } catch (e) {}
  };
  /* v1.60.409：全部记录（跨模块）开关 —— 选股/复盘/战法的命中票在任一张记录卡里都能一起看 */
  var ag0 = box.querySelector("[data-logall]");
  if (ag0) ag0.onclick = function(){
    RV_LOG_UI.all[mod] = !RV_LOG_UI.all[mod];
    rvLogLimReset539(mod);
    rvScanRender(mod);
    try { if (window.__qnavSync) setTimeout(window.__qnavSync, 60); } catch (e) {}
  };
  var hn = box.querySelector("[data-loghint]");
  if (hn) hn.onclick = function(){
    rvLogHint533(!RV_LOG_HINT533);
    var bx = box.querySelector("[data-loghintbox]");
    if (bx) bx.hidden = !RV_LOG_HINT533;
    hn.innerHTML = RV_LOG_HINT533 ? "说明 ▴" : "说明 ▾";
    try { if (window.__qnavSync) setTimeout(window.__qnavSync, 60); } catch (e) {}
  };
  var fc = box.querySelectorAll("[data-logst533]");
  for (var fi = 0; fi < fc.length; fi++) fc[fi].onclick = function(){
    rvLogStToggle533(this.getAttribute("data-logst533") || "");
    rvLogLimReset539(mod);
    rvScanRender(mod);
    try { if (window.__qnavSync) setTimeout(window.__qnavSync, 60); } catch (e) {}
  };
  /* v1.60.534：一键刷新现价 */
  var rf = box.querySelector("[data-logref]");
  if (rf) rf.onclick = function(){ rvLogRefresh534(mod); };
  /* v1.60.535：排序切换（最新在前 ⇄ 风险在前）；v1.60.537 扩成四档循环，点一下换下一档；
     v1.60.538：长按 0.5s 弹出档位面板直接选，短按仍走循环 */
  var srt = box.querySelector("[data-logsort]");
  if (srt) {
    var lp538 = null, fired538 = false, tapped538 = false, onUp538 = null, hp541 = null;
    /* v1.60.541：按下就开始跑一条 0.5s 的进度（JS 驱动，不靠 CSS 动画——WebView/无头里动画时钟可能不跑） */
    function hold541Start(){
      try {
        var f = srt.querySelector(".rvlg-hold541");
        if (f) f.style.width = "0%";
        srt.classList.add("hold541");
        if (hp541) { clearInterval(hp541); hp541 = null; }
        var t0 = Date.now();
        hp541 = setInterval(function(){
          var p = Math.min(1, (Date.now() - t0) / 500);
          try { if (f) f.style.width = (p * 100).toFixed(1) + "%"; } catch (e) {}
          if (p >= 1) { clearInterval(hp541); hp541 = null; }
        }, 50);
      } catch (e) {}
    }
    function hold541End(){
      try {
        if (hp541) { clearInterval(hp541); hp541 = null; }
        srt.classList.remove("hold541");
        var f = srt.querySelector(".rvlg-hold541");
        if (f) f.style.width = "0%";
      } catch (e) {}
    }
    function kill538(){ hold541End(); if (lp538) { clearTimeout(lp538); lp538 = null; } }
    function offUp538(){ if (onUp538) { try { document.removeEventListener("pointerup", onUp538, true); } catch (e) {} onUp538 = null; } }
    function cycle538(){
      rvLogSort535(rvLogSortNext537());
      rvLogLimReset539(mod);
      rvScanRender(mod);
      try { if (window.__qnavSync) setTimeout(window.__qnavSync, 60); } catch (e) {}
    }
    srt.oncontextmenu = function(e){ e.preventDefault(); return false; };
    srt.onpointerdown = function(ev){
      kill538();
      tapped538 = false;
      var pid = ev && ev.pointerId;
      offUp538();
      /* 手指按下这一刻，上面那行说明/计数可能刚好换行把胶囊顶走，pointerup 就落不到胶囊上、
         合成 click 也随之丢失（实测首次点击命中率 1/3）。所以抬手判定挂在 document 上，不认落点。 */
      onUp538 = function(e2){
        if (pid != null && e2 && e2.pointerId !== pid) return;
        offUp538(); kill538();
        if (fired538) { fired538 = false; tapped538 = true; try { if (window.__qnavSync) setTimeout(window.__qnavSync, 60); } catch (e) {} return; }
        tapped538 = true;
        cycle538();
      };
      document.addEventListener("pointerup", onUp538, true);
      hold541Start();                                 // v1.60.541：按下去先给一条 0.5s 的进度，松手不满就收回
      lp538 = setTimeout(function(){ lp538 = null; fired538 = true; hold541End(); rvLogSheet538(mod); }, 500);
    };
    srt.onpointercancel = function(){ kill538(); offUp538(); };
    srt.onpointermove = function(e){ if (e && e.buttons === 0) kill538(); };
    srt.onclick = function(){
      if (tapped538) { tapped538 = false; return; }   // 抬手已经切过档，合成 click 不再算一次
      if (fired538) { fired538 = false; try { if (window.__qnavSync) setTimeout(window.__qnavSync, 60); } catch (e) {} return; }
      cycle538();                                     // 键盘 / 程序化 click 仍走循环
    };
  }
  var kw = box.querySelector("[data-logkw]");
  if (kw) kw.oninput = function(){
    RV_LOG_UI.kw[mod] = this.value;
    rvLogLimReset539(mod);
    rvScanBody(mod);
    var again = box.querySelector("[data-logkw]");
    if (again) { try { again.focus(); var n = RV_LOG_UI.kw[mod].length; again.setSelectionRange(n, n); } catch (e) {} }
    try { if (window.__qnavSync) setTimeout(window.__qnavSync, 60); } catch (e) {}
  };
  var bt = box.querySelector("[data-logbot]");
  if (bt) bt.onclick = function(){
    var y = box.getBoundingClientRect().bottom + (window.pageYOffset || 0) - (window.innerHeight || 0) + 76;
    try { window.scrollTo({ top: Math.max(0, y), behavior: "smooth" }); } catch (e) { window.scrollTo(0, Math.max(0, y)); }
  };
  var tp = box.querySelector("[data-logtop]");
  if (tp) tp.onclick = function(){
    var y = box.getBoundingClientRect().top + (window.pageYOffset || 0) - 64;
    try { window.scrollTo({ top: Math.max(0, y), behavior: "smooth" }); } catch (e) { window.scrollTo(0, Math.max(0, y)); }
  };
  var cl = box.querySelector("[data-logclear]");
  if (cl) cl.onclick = function(){
    var anyM = rvScanAllMode(mod);
    if (!confirm(anyM ? "确定清空全部模块（选股/复盘/战法/股评/分析）的筛选记录？持仓与交易登记不受影响。"
                      : ("确定清空" + mod + "的筛选记录？持仓与交易登记不受影响。"))) return;
    rvScanStore(anyM ? [] : rvScanLoad().filter(function(x){ return x.mod !== mod; }));
    rvScanRender(mod);
  };
  /* v1.60.316：记录表重排后复算回顶/回底按钮的可见状态 */
  try { if (window.__qnavSync) setTimeout(window.__qnavSync, 80); } catch (e) {}
}

function rvScanToHold(el){
  if (!el) return;
  var hk = el.getAttribute("data-key") || "";
  if (hk) { rvHoldAdd(hk); el.className = "rvlg-add held"; el.innerHTML = "已加入"; }
  $("rvTdCode").value = el.getAttribute("data-code") || "";
  $("rvTdName").value = el.getAttribute("data-name") || "";
  var pv = el.getAttribute("data-price"); if (pv) $("rvTdPrice").value = pv;
  var sv = el.getAttribute("data-stop"); if (sv) $("rvTdStop").value = sv;
  $("rvTdDate").value = agLocalStamp();
  $("rvTdQty").value = $("rvTdQty").value || "1000";
  var tab = document.querySelector('.mt[data-view="trade"]');
  if (tab) tab.click();
  setTimeout(function(){ var f = $("rvTdPrice"); if (f) { f.focus(); f.scrollIntoView({block:"center"}); } }, 120);
}

function rvTdPnl(t){
  // 已清仓（qty=0）返回已实现，未清仓返回剩余仓位的浮动
  if (!t.qty) {
    var sc = t.soldCost || 0;
    return { amt: t.realized || 0, pct: sc ? (t.realized || 0) / sc * 100 : 0, done: true };
  }
  if (!isFinite(t.cur)) return null;
  var c2 = t.price * t.qty, v = t.cur * t.qty;
  return { amt: v - c2, pct: c2 ? (v - c2) / c2 * 100 : 0 };
}

function rvCcyOf(code){
  var s = normalizeSymbol(code);
  if (isHK(s)) return "HKD";
  if (isUS(s)) return "USD";
  return "CNY";
}

function rvCcyUnit(c){ return c === "HKD" ? "港币" : c === "USD" ? "美元" : "元"; }

function rvCcyName(c){ return c === "HKD" ? "港股" : c === "USD" ? "美股" : "A股"; }

/* ===== v1.60.346 持仓打板周期：把「拿几天」接到真实持仓上 =====
   依据 v1.60.345 真实统计（10cm 139 次 / 20cm 75 次，40+40 只 ×1023 根）：
   首板 2 日 +1.81%、2 连板 2 日 +4.31%（第 3 日 +0.40%）、3 板+ 第 2 日 −5.81%（胜率 0%）、
   20cm 3 日 −1.77%。按档位到期收盘卖的全样本复算：10cm +2.24%（一律拿 5 天 −0.08%）、
   20cm +4.03%（一律拿 5 天 −3.29%）。
   这里只做「按买入日 K 线判板别/连板高度 → 算第几天、还剩几天、今天是否到期、有没有破位」，
   不预测明天涨跌；T+1 约束下最早可卖是买入次日。
   缓存 chan_hold_win_v1：键=代码，存最近 160 根日线，3 小时内不重复联网。 */
var HOLD_WIN_KEY = "chan_hold_win_v1";
var HOLD_WIN_TTL = 3 * 3600 * 1000;
var HOLD_WIN_BUSY = false;
var HOLD_WIN_MEM = null;
var HOLD_WIN_WAITERS = [];
var HOLD_WIN_FORCE_NEXT = false;

function holdWinMemo(){
  if (HOLD_WIN_MEM) return HOLD_WIN_MEM;
  var o = {};
  try { o = JSON.parse(nvGet(HOLD_WIN_KEY) || "{}") || {}; } catch (e) { o = {}; }
  HOLD_WIN_MEM = o;
  return o;
}

function holdWinSave(){
  try { nvSet(HOLD_WIN_KEY, JSON.stringify(HOLD_WIN_MEM || {})); } catch (e) {}
}

function holdWinCode(c){ return String(c || "").replace(/^(?:sh|sz|bj)/i, "").toUpperCase(); }

function holdWinLim(prevC, cap){ return Math.round(prevC * (1 + cap / 100) * 100) / 100; }

/* 纯函数（可单独测）：rows=[[date,open,high,low,close],…] 升序，取买入日及之前最后一根 */
function holdWinCalc(rows, buyDate, cap){
  if (!rows || rows.length < 3) return { err: "日线不足 3 根" };
  var bd = String(buyDate || "").slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(bd)) return { err: "买入日期格式不认识（" + (buyDate || "空") + "）" };
  var idx = -1;
  for (var i = rows.length - 1; i >= 0; i--) { if (String(rows[i][0]).slice(0, 10) <= bd) { idx = i; break; } }
  if (idx < 1) return { err: "买入日 " + bd + " 早于日线首根" };
  var closeAt = function(k){ return +rows[k][4]; };
  var isLim = function(k){
    if (k < 1) return false;
    return closeAt(k) >= holdWinLim(closeAt(k - 1), cap) - 0.005;
  };
  var boards = 0;
  for (var k = idx; k >= 1 && isLim(k); k--) boards++;
  var prevC = closeAt(idx - 1), close = closeAt(idx);
  var limit = boards > 0;
  var top = (cap >= 20) ? 1 : (boards >= 3 ? 1 : 2);
  return {
    ok: true, idx: idx, held: rows.length - 1 - idx, boards: limit ? boards : 0,
    limit: limit, cap: cap, top: top, low: +rows[idx][3], buy: close,
    buyChg: (close / prevC - 1) * 100, asof: String(rows[rows.length - 1][0]).slice(0, 10)
  };
}

/* v1.60.350 战法13（主力521）落在持仓侧的两个卖出点：
   第一卖出点 = 高开放量收巨阴（今开 ≥ 昨收 +2%、阴线实体 ≥2%、量 ≥1.5 倍 5 日均量）；
   第二卖出点 = 获利 20% 以上。只做提示，不代下结论。 */
function holdW13Text(t){
  var c = holdWinCode(t.code), m = holdWinMemo()[c];
  if (!m || !m.rows || m.rows.length < 6) return null;
  var rows = m.rows, n = rows.length, last = rows[n - 1], prev = rows[n - 2];
  var cur = (isFinite(t.cur) && t.cur > 0) ? +t.cur : +last[4];
  var out = [];
  var gap = (+last[1] / +prev[4] - 1) * 100;
  var body = (+last[1] > +last[4]) ? ((+last[1] - +last[4]) / +last[1] * 100) : 0;
  var v5 = 0, i;
  for (i = n - 6; i < n - 1; i++) v5 += +rows[i][5] || 0;
  v5 = v5 / 5;
  if (gap >= 2 && body >= 2 && v5 > 0 && (+last[5] || 0) >= v5 * 1.5) {
    out.push("第一卖出点：高开 " + gap.toFixed(2) + "% 收巨阴 " + body.toFixed(2) + "%、量 " + ((+last[5]) / v5).toFixed(2) + " 倍 5 日均量");
  }
  var gain = t.price > 0 ? (cur / t.price - 1) * 100 : 0;
  if (gain >= 20) out.push("第二卖出点：浮盈 +" + gain.toFixed(1) + "%（书上：获利 20% 以上）");
  if (!out.length) return null;
  return { txt: out.join("；"), c: "#b00000" };
}

function holdWinText(w, t){

  if (!w || w.err) return { txt: "周期提示不可用：" + ((w && w.err) || "日线未取到"), c: "#8a8a8a", due: 0 };
  var cur = (isFinite(t.cur) && t.cur > 0) ? +t.cur : null;
  if (!w.limit) {
    return { txt: "买入日未涨停（" + (w.buyChg >= 0 ? "+" : "") + w.buyChg.toFixed(2) +
      "%），不套打板周期；按止损/目标管理", c: "#8a8a8a", due: 0 };
  }
  var board = w.cap >= 20 ? "20cm" : (w.cap === 5 ? "ST 5cm" : (w.cap === 30 ? "30cm" : "主板 10cm"));
  var head = "打板 " + board + " " + w.boards + " 板 · 第 " + (w.held + 1) + "/" + w.top + " 日";
  if (cur !== null && t.stop && cur <= t.stop) {
    return { txt: head + " ｜ 已破止损 " + t.stop.toFixed(2) + " → 走", c: "#b00000", due: 1 };
  }
  if (cur !== null && w.low && cur < w.low - 0.001) {
    return { txt: head + " ｜ 现价 " + cur.toFixed(2) + " 跌破买入日最低 " + w.low.toFixed(2) + "（破板走弱）→ 走",
             c: "#b00000", due: 1 };
  }
  if (w.top <= 1) {
    if (w.held <= 0) {
      return { txt: head + " ｜ T+1，最早明日开盘走（" +
        (w.cap >= 20 ? "20cm 次日开盘 +4.77%" : "3 板+ 次日开盘 +7.63%") + "）", c: "#8a5200", due: 0 };
    }
    return { txt: head + " ｜ 已到卖出窗口，开盘就走（再拿下去：" +
      (w.cap >= 20 ? "第 3 日 −1.77%" : "第 2 日 −5.81%、胜率 0%") + "）", c: "#b00000", due: 1 };
  }
  var rem = w.top - 1 - w.held;
  if (rem > 0) return { txt: head + " ｜ 还剩 " + rem + " 个交易日，有溢价优先开盘走", c: "#1a56a0", due: 0 };
  if (rem === 0) {
    return { txt: head + " ｜ 今天到期 → 收盘卖（规则全样本：10cm +2.24% / 20cm +4.03%；一律拿 5 天 −0.08% / −3.29%）",
             c: "#b00000", due: 1 };
  }
  return { txt: head + " ｜ 已超期 " + (-rem) + " 个交易日 → 走（越拿期望越低）", c: "#b00000", due: 1 };
}

function holdWinBrief(t){
  var c = holdWinCode(t.code), m = holdWinMemo()[c];
  var cap = (typeof limitCapOf === "function") ? limitCapOf(t.code, t.name) : 10;
  if (!m || !m.rows || !m.rows.length) return { err: (m && m.err) || "日线未取到" };
  var w = holdWinCalc(m.rows, t.date, cap);
  if (w.err) return w;
  return { w: w, txt: holdWinText(w, t) };
}

function holdWinNeed(code){
  var m = holdWinMemo()[code];
  return !m || !m.rows || !m.rows.length || !((Date.now() - (m.at || 0)) < HOLD_WIN_TTL);
}

/* 后台补日线：每次最多 8 只，失败的要等 10 分钟再重试，避免反复打接口 */
function rvHoldWinScan(force, done){
  /* v1.60.347：正在扫描时不直接回调（否则自动巡检会拿到空结果、误报「没到卖出窗口」），
     改成排队；force 请求记下来，本轮扫完立刻再强制扫一遍。 */
  if (HOLD_WIN_BUSY) {
    if (typeof done === "function") HOLD_WIN_WAITERS.push(done);
    if (force) HOLD_WIN_FORCE_NEXT = true;
    return;
  }
  var open = rvTdLoad().filter(function(t){ return !t.closed && t.qty > 0; });
  if (!open.length) return;
  var codes = [], seen = {};
  open.forEach(function(t){ var c = holdWinCode(t.code); if (c && !seen[c]) { seen[c] = 1; codes.push(c); } });
  var todo = codes.filter(function(c){ return force ? true : holdWinNeed(c); }).slice(0, 8);
  if (!todo.length) { if (typeof done === 'function') done(); return; }
  HOLD_WIN_BUSY = true;
  var out = [], i = 0;
  function step(){
    if (i >= todo.length) {
      var m = holdWinMemo();
      out.forEach(function(o){ m[o.c] = o.v; });
      holdWinSave();
      HOLD_WIN_BUSY = false;
      if (typeof rvTdRender === "function") rvTdRender();
      var waiters = HOLD_WIN_WAITERS.splice(0);
      if (HOLD_WIN_FORCE_NEXT) {
        HOLD_WIN_FORCE_NEXT = false;
        rvHoldWinScan(true, function(){
          waiters.forEach(function(cb){ try { cb(); } catch (e) {} });
        });
        return;
      }
      if (typeof done === "function") done();
      waiters.forEach(function(cb){ try { cb(); } catch (e) {} });
      return;
    }
    var code = todo[i++];
    var bad = function(msg){
      out.push({ c: code, v: { at: Date.now() - HOLD_WIN_TTL + 600000, rows: [], err: msg } });
      step();
    };
    try {
      fetchKlineText(klineUrlForLevel(code, "日线", 300), function(txt){
        try {
          var kl = loadKlines(parseKline(txt, code, 240) || "");
          if (!kl || kl.length < 5) { bad("日线只取到 " + (kl ? kl.length : 0) + " 根"); return; }
          var rows = kl.slice(-160).map(function(x){
            return [String(x.date).slice(0, 10), +x.open, +x.high, +x.low, +x.close, +x.volume];
          });
          out.push({ c: code, v: { at: Date.now(), rows: rows } });
          step();
        } catch (e) { bad("解析日线失败"); }
      });
    } catch (e) { bad("取日线失败"); }
  }
  step();
}

function rvTdRender(){
  var list = rvTdLoad();
  var open = list.filter(function(t){ return !t.closed && t.qty > 0; });
  var done = list.filter(function(t){ return !t.qty; });
  var stat = {}, order = [];
  function grp(c){
    if (!stat[c]) { stat[c] = { n:0, cost:0, mv:0, qCost:0, qCnt:0, qAt:0, has:false }; order.push(c); }
    return stat[c];
  }
  open.forEach(function(t){
    var g = grp(rvCcyOf(t.code)); g.n++;
    g.cost += t.price * t.qty;
    // 只有取到现价的仓位才计入市值；分母也必须用同一批仓位的成本，
    // 否则"没取到价"的仓位只加了成本、没加市值，会算出 -80% 这种假浮亏
    if (isFinite(t.cur)) {
      g.mv += t.cur * t.qty; g.qCost += t.price * t.qty; g.qCnt++; g.has = true;
      if (t.curAt && t.curAt > g.qAt) g.qAt = t.curAt;
    }
  });
  // 已实现：含"分批卖出"的部分，不再只算整笔平仓
  var realized = 0, soldCnt = 0, win = 0, rlz = {};
  list.forEach(function(t){
    var amt = (t.realized || 0), c = rvCcyOf(t.code);
    rlz[c] = (rlz[c] || 0) + amt; realized += amt;
    if ((t.soldQty || 0) > 0) { soldCnt++; if (amt > 0) win++; }
  });

  var h = "";
  if (open.length) {
    h += "持仓 " + open.length + " 只";
    order.forEach(function(c){
      var g = stat[c], unit = rvCcyUnit(c);
      h += '<div style="font-size:12px;margin-top:3px">' + rvCcyName(c) + "：" + g.n + " 只　成本 " + g.cost.toFixed(0) + " " + unit;
      if (g.has) {
        var pct = g.qCost ? (g.mv - g.qCost) / g.qCost * 100 : 0;
        var qOld = g.qAt && (Date.now() - g.qAt) >= 1800000;
        h += "　市值 " + g.mv.toFixed(0) + " " + unit + '　浮动 <b style="color:' + (g.mv >= g.qCost ? "#b3261e" : "#137333") + '">' +
             (g.mv >= g.qCost ? "+" : "") + (g.mv - g.qCost).toFixed(0) + " " + unit + "（" + (pct >= 0 ? "+" : "") + pct.toFixed(2) + "%）</b>";
        if (g.qCnt < g.n) h += '<span style="color:#8a5200;font-size:10px">　按有现价的 ' + g.qCnt + "/" + g.n + ' 只计算（其余未取价）</span>';
        h += '<span style="color:#6b7078;font-size:10px">　现价 ' + (g.qAt ? rvStamp(g.qAt) + "（" + rvAgo(g.qAt) + "）" : "时间未知") +
             (qOld ? "，已超 30 分钟，建议重拉" : "") + '</span>';
      } else {
        h += "　（点「拉现价刷新盈亏」算浮动）";
      }
      h += "</div>";
    });
  } else {
    h += "当前无持仓";
  }
  if (soldCnt) {
    var rlzTxt = order.filter(function(c){ return rlz[c]; }).map(function(c){
      return (rlz[c] >= 0 ? "+" : "") + rlz[c].toFixed(0) + " " + rvCcyUnit(c);
    }).join(" / ") || ((realized >= 0 ? "+" : "") + realized.toFixed(0));
    h += "　已实现 <b style='color:" + (realized >= 0 ? "#b3261e" : "#137333") + "'>" + rlzTxt + "</b>" +
      "<span style='color:#6b7078;font-size:10px'>（卖出 " + soldCnt + " 笔，其中清仓 " + done.length + " 笔，胜率 " +
      Math.round(win / soldCnt * 100) + "%）</span>";
  }
  /* v1.60.346：持仓打板周期——先算好每笔的「第几天/还剩几天/是否到期」，统计行和列表共用 */
  var hw = {}, hwDue = [], hwOver = 0, hwErr = 0, hwAsof = "", hwBoard3 = 0;
  open.forEach(function(t){
    var b = holdWinBrief(t);
    hw[t.id] = b;
    if (!b || b.err) { hwErr++; return; }
    if (b.w && b.w.asof) hwAsof = b.w.asof;
    if (b.w && b.w.limit && b.w.held > b.w.top - 1) hwOver++;
    if (b.w && b.w.boards >= 3) hwBoard3++;
    if (b.txt && b.txt.due) {
      hwDue.push((t.name && t.name !== t.code ? t.name : t.code) + "（" +
        (b.w.boards ? b.w.boards + " 板" : "非涨停") + " 第 " + (b.w.held + 1) + "/" + b.w.top + " 日）");
    }
  });

  $("rvTdStats").innerHTML = h;

  /* 组合层「今天该走哪些」——持仓越多越需要这一行，不能只让用户自己逐条读 */
  if (open.length) {
    var hs = '<div style="margin-top:4px;font-size:11.5px">';
    if (hwDue.length) {
      hs += '<div style="color:#b00000;font-weight:700">今天该走 ' + hwDue.length + ' 笔：' + esc(hwDue.join("、")) + '</div>';
    } else if (!hwErr) {
      hs += '<div style="color:#1a7f37">打板仓都没到卖出窗口，按纪律拿住（有溢价仍可开盘走）</div>';
    }
    if (hwOver) hs += '<div style="color:#b00000">其中已超期 ' + hwOver + ' 笔（超过计划天数还在拿）</div>';
    if (hwErr) hs += '<div style="color:#8a8a8a">' + hwErr + ' 笔日线未取到，周期提示不可用（点「拉现价刷新盈亏」或稍后重试）</div>';
    if (hwAsof) {
      hs += '<div style="color:#6b7078;font-size:10px">打板周期按买入日 K 线判板别/连板，日线截至 ' + esc(hwAsof) +
        '；规则全样本复算：10cm 按档位到期卖 +2.24%（一律拿 5 天 −0.08%），20cm +4.03%（拿 5 天 −3.29%）</div>';
    }
    $("rvTdStats").innerHTML = h + hs + '</div>';
  }

  if (!list.length) {
    $("rvTdList").innerHTML = '<span style="color:#6b7078">还没有记录。登记后可追踪每笔的止损、目标和实际盈亏。</span>';
    return;
  }
  var body = "";
  list.slice().reverse().forEach(function(t){
    var p = rvTdPnl(t);
    var tag = !t.qty
      ? '<span style="color:#666">已清仓（已卖 ' + t.soldQty + ' 股，均价 ' +
        (t.soldCost && t.soldQty ? (t.soldCost / t.soldQty).toFixed(2) : "—") + '）</span>'
      : (isFinite(t.cur) ? (function(){
          // v1.56.13：现价必须带时间戳，避免把上次缓存的旧价当成刚拉的实时价
          var mins = t.curAt ? Math.round((Date.now() - t.curAt) / 60000) : null;
          var stale = mins === null || mins >= 30;
          var stamp = t.curAt ? '（' + rvStamp(t.curAt) + '，' + rvAgo(t.curAt) + '）'
                              : '（时间未知，可能是旧缓存）';
          return '现价 <b' + (stale ? ' style="color:#6b7078"' : '') + '>' + t.cur.toFixed(2) + '</b>' +
                 '<span style="color:#6b7078">' + stamp + '</span>' +
                 (stale ? ' <span style="color:#8a5200">非实时</span>' : '');
        })() : '<span style="color:#6b7078">未取现价</span>');
    var unit = rvCcyUnit(rvCcyOf(t.code));
    var pnlTxt = p ? ('<b style="color:' + (p.amt >= 0 ? "#b3261e" : "#137333") + '">' +
                      (p.amt >= 0 ? "+" : "") + p.amt.toFixed(0) + " " + unit + "（" + (p.pct >= 0 ? "+" : "") +
                      p.pct.toFixed(2) + "%</b>）") : "—";
    body += '<div style="padding:7px 0;border-bottom:1px solid #eceff1">';
    body += '<div><b>' + esc(t.name || "") + '</b> ' + esc(t.code) +
            '　买 ' + t.price.toFixed(2) + ' × ' + (t.qty0 != null ? t.qty0 : t.qty) + '　' + esc(t.date || "") + '</div>';
    body += '<div style="font-size:11px;color:#555">' + tag +
            (t.qty > 0 && t.qty < (t.qty0 || t.qty) ? '　<span style="color:#b34700">剩余 ' + t.qty + ' 股</span>' : '') +
            (t.stop ? '　止损 ' + t.stop.toFixed(2) : '') +
            '　' + (t.qty ? '浮动 ' : '已实现 ') + pnlTxt + '</div>';
    if ((t.soldQty || 0) > 0 && t.qty > 0) {
      body += '<div style="font-size:10px;color:#6b7078">已卖出 ' + t.soldQty + ' 股，累计实现 ' +
              ((t.realized || 0) >= 0 ? "+" : "") + (t.realized || 0).toFixed(0) + ' ' + unit + '</div>';
    }
    if (t.note) body += '<div style="font-size:10px;color:#6b7078">' + esc(t.note) + '</div>';
    /* v1.60.346：持仓状态行——第几天、还剩几天、是否该走（按真实日线判板别/连板） */
    if (t.qty > 0 && hw[t.id] && hw[t.id].txt) {
      body += '<div style="font-size:11px;margin-top:2px;color:' + hw[t.id].txt.c + '">周期：' + esc(hw[t.id].txt.txt) + '</div>';
    }
    /* v1.60.350 战法13：主力521 的两个卖出点（高开放量巨阴 / 获利 20%） */
    if (t.qty > 0 && typeof holdW13Text === "function") {
      var w13r = null;
      try { w13r = holdW13Text(t); } catch (e) { w13r = null; }
      if (w13r) body += '<div style="font-size:11px;margin-top:1px;color:' + w13r.c + '">战法13 卖出点：' + esc(w13r.txt) + '</div>';
    }
    body += '<div style="margin-top:3px">';
    if (t.qty > 0) {
      body += '<span class="chip" data-tdsell="' + t.id + '" style="cursor:pointer;background:#e8f0fe;color:#1a56b3">卖出 N 股</span>';
      body += '<span class="chip" data-tdclose="' + t.id + '" style="cursor:pointer;background:#fff3e0;color:#b34700">平仓</span>';
    }
    body += '<span class="chip" data-tddel="' + t.id + '" style="cursor:pointer;background:#f5f5f5;color:#777">删除</span>';
    body += '</div>';
    // v357.0：卖出改成页面内面板（股数 + 卖出价 + 确认/全部卖出），不再用 prompt。
    // 原因：Android WebView 的 prompt 依赖 WebChromeClient 默认实现，部分机型/定制 ROM 不弹窗，
    //       表现为"点了卖出没反应"，等于又回到只能看不能卖。
    if (t.qty > 0) {
      var dq2 = t.qty, dp2 = isFinite(t.cur) ? t.cur.toFixed(2) : t.price.toFixed(2);
      body += '<div data-sellbox="' + t.id + '" style="display:none;margin-top:6px;padding:7px 8px;background:#f7f9ff;border:1px solid #dfe6f5;border-radius:7px">';
      body += '<div style="font-size:11px;color:#555;margin-bottom:4px">卖出 ' + esc(t.name || t.code) +
              '（剩余 ' + t.qty + ' 股，成本 ' + t.price.toFixed(2) + '）</div>';
      body += '<div style="display:flex;gap:6px">';
      body += '<input data-sqty="' + t.id + '" type="number" min="1" max="' + t.qty + '" value="' + dq2 +
              '" style="flex:1;min-width:0;padding:5px 7px;border:1px solid #ddd;border-radius:5px;font-size:13px">';
      body += '<input data-sprice="' + t.id + '" type="number" step="0.01" value="' + dp2 +
              '" style="flex:1;min-width:0;padding:5px 7px;border:1px solid #ddd;border-radius:5px;font-size:13px">';
      body += '</div>';
      body += '<div style="margin-top:5px;display:flex;gap:6px;align-items:center">';
      body += '<button data-sellgo="' + t.id + '" style="flex:1;padding:6px 0;border:none;border-radius:6px;background:#1a56b3;color:#fff;font-size:13px">确认卖出</button>';
      body += '<button data-sellall="' + t.id + '" style="flex:1;padding:6px 0;border:none;border-radius:6px;background:#b34700;color:#fff;font-size:13px">全部卖出</button>';
      body += '<button data-sellcancel="' + t.id + '" style="padding:6px 10px;border:1px solid #ddd;border-radius:6px;background:#fff;color:#666;font-size:13px">取消</button>';
      body += '</div></div>';
    }
    body += '</div>';
  });
  $("rvTdList").innerHTML = body;

  // 绑定行内按钮
  var sells = $("rvTdList").querySelectorAll("[data-tdsell]");
  for (var s1=0;s1<sells.length;s1++) {
    // v357.0：点「卖出 N 股」只展开面板，不弹 prompt
    sells[s1].onclick = function(){
      var id = this.getAttribute("data-tdsell");
      var b = document.querySelector('[data-sellbox="' + id + '"]');
      if (!b) return;
      var on = b.style.display !== "none";
      b.style.display = on ? "none" : "block";
      if (!on) { var qi = b.querySelector("[data-sqty]"); if (qi) { qi.focus(); qi.select && qi.select(); } }
    };
  }
  var sgo = $("rvTdList").querySelectorAll("[data-sellgo]");
  for (var g1=0;g1<sgo.length;g1++) {
    sgo[g1].onclick = function(){ rvTdSellGo(this.getAttribute("data-sellgo"), false); };
  }
  var sall = $("rvTdList").querySelectorAll("[data-sellall]");
  for (var a1=0;a1<sall.length;a1++) {
    sall[a1].onclick = function(){ rvTdSellGo(this.getAttribute("data-sellall"), true); };
  }
  var scan = $("rvTdList").querySelectorAll("[data-sellcancel]");
  for (var c1=0;c1<scan.length;c1++) {
    scan[c1].onclick = function(){
      var b = document.querySelector('[data-sellbox="' + this.getAttribute("data-sellcancel") + '"]');
      if (b) b.style.display = "none";
    };
  }
  var closes = $("rvTdList").querySelectorAll("[data-tdclose]");
  for (var i=0;i<closes.length;i++) {
    closes[i].onclick = function(){ rvTdSellGo(this.getAttribute("data-tdclose"), true); };
  }
  var dels = $("rvTdList").querySelectorAll("[data-tddel]");
  for (var k=0;k<dels.length;k++) {
    dels[k].onclick = function(){
      var id = this.getAttribute("data-tddel");
      if (!confirm("删除这条记录？")) return;
      rvTdStore(rvTdLoad().filter(function(t){ return t.id !== id; }));
      rvTdRender();
    };
  }
  /* v1.60.346：日线没缓存就跑后台补齐，补完自己再渲染一次（有 BUSY 守卫，不会循环） */
  if (open.length) { try { rvHoldWinScan(); } catch (e) {} }
}

function rvTdSay(txt, color){
  var el = $("rvTdHint");
  if (!el) return;
  el.style.color = color || "#6b7078";
  el.textContent = txt;
}

function rvTdSellGo(id, all){
  var l = rvTdLoad();
  var t = l.filter(function(x){ return x.id === id; })[0];
  if (!t || !t.qty) return;
  var q = t.qty;
  var sp = (isFinite(t.cur) && t.cur > 0) ? t.cur : t.price;
  if (!all) {
    var b = document.querySelector('[data-sellbox="' + id + '"]');
    if (!b) { rvTdSay("没找到卖出面板，请刷新页面后重试", "#c62828"); return; }
    var qi = b.querySelector("[data-sqty]");
    var pi = b.querySelector("[data-sprice]");
    q = parseInt(String((qi && qi.value) || "").replace(/[^0-9]/g, ""), 10);
    sp = parseFloat((pi && pi.value) || "");
    if (!(q > 0)) { rvTdSay("股数要大于 0", "#c62828"); return; }
    if (q > t.qty) { rvTdSay("最多只能卖 " + t.qty + " 股（这是当前剩余的股数）", "#c62828"); return; }
    if (!isFinite(sp) || sp <= 0) { rvTdSay("卖出价不对，填一个大于 0 的价格", "#c62828"); return; }
  }
  var one = (sp - t.price) * q;
  t.soldQty = (t.soldQty || 0) + q;
  t.soldCost = (t.soldCost || 0) + t.price * q;
  t.realized = (t.realized || 0) + one;
  t.sells.push({ q: q, p: sp, at: agLocalStamp() });
  t.qty -= q;
  if (!t.qty) { t.closed = true; t.sellPrice = sp; t.sellDate = agLocalStamp(); }
  rvTdStore(l); rvTdRender();
  rvTdSay("已卖出 " + (t.name || t.code) + " " + q + " 股 @" + sp.toFixed(2) +
    "，本笔实现 " + (one >= 0 ? "+" : "") + one.toFixed(0) + " 元" +
    (t.qty ? "；剩余 " + t.qty + " 股，浮动盈亏改按剩余计算" : "；已清仓"), "#2e7d32");
}

function rvTdSell(id, all){ return rvTdSellGo(id, all); }

function rvTdAdd(){
  /* v1.58.0：原来是 (value).replace(/[^0-9]/g,"") + 强制 6 位，港美股连登记都进不来。
     现在 A 股仍按 6 位数字校验，港美走 normalizeSymbol（00700 → hk00700、AAPL → usAAPL.OQ）。 */
  var raw = ($("rvTdCode").value || "").trim();
  var sym = normalizeSymbol(raw);
  var foreign = isForeign(sym);
  var code = foreign ? sym : raw.replace(/[^0-9]/g, "");
  var name = ($("rvTdName").value || "").trim();
  var price = parseFloat($("rvTdPrice").value);
  var qty = parseInt($("rvTdQty").value, 10);
  var date = ($("rvTdDate").value || "").trim() || agLocalStamp();
  var stop = parseFloat($("rvTdStop").value);
  if (!raw) { toastBad("先填代码：A 股 6 位数字，港股 00700，美股 AAPL"); return; }
  if (foreign) {
    var okF = isHK(sym) ? /^\d{4,5}$/.test(sym.slice(2)) : /^[a-z][a-z0-9.]{0,9}$/.test(sym.slice(2).toLowerCase());
    if (!okF) { toastBad("港股请填 4~5 位数字（700 / 00700），美股请填字母代码（AAPL / usAAPL.OQ）"); return; }
  } else if (code.length !== 6) { toastBad("A 股代码要 6 位数字；港股填 00700，美股填 AAPL"); return; }
  if (!isFinite(price) || price <= 0) { toastBad("买入价不对：填成交价，A 股小数两位即可"); return; }
  if (!(qty > 0)) { toastBad("数量要大于 0（最少 100 股 / 1 手）"); return; }
  var l = rvTdLoad();
  l.push({ id: "T" + Date.now(), code: code, name: name || code, price: price, qty: qty, qty0: qty,
           soldQty: 0, soldCost: 0, realized: 0, sells: [],
           date: date, stop: isFinite(stop) ? stop : null,
           note: ($("rvTdNote").value || "").trim(), closed: false });
  rvTdStore(l);
  ["rvTdCode","rvTdName","rvTdPrice","rvTdQty","rvTdStop","rvTdNote"].forEach(function(id){ $(id).value = ""; });
  rvTdRender(); rvTdQuote();
}

function rvTdQuote(){
  var all = rvTdLoad();
  var open = all.filter(function(t){ return !t.closed && t.qty > 0; });
  if (!open.length) { $("rvTdHint").textContent = "没有持仓可刷新。"; return Promise.resolve({ n: 0 }); }
  $("rvTdHint").style.color = "#6b7078";
  $("rvTdHint").textContent = "正在拉 " + open.length + " 只持仓的现价…";
  var url = "https://qt.gtimg.cn/q=" + open.map(function(t){ return rvTencentSym(t.code); }).join(",");
  return fetchKlinePromise(url).then(function(txt){
    var q = rvParseTencent(txt);
    var hit = 0, miss = [], prev = [], now = Date.now();
    all.forEach(function(t){
      if (t.closed || !t.qty) return;   // 已清仓的不再拉价
      var x = q[t.code];
      // 腾讯返回的是当日最新价；停牌或代码错误时给 null，不拿 0 冒充
      if (x && isFinite(x.price) && x.price > 0) {
        t.cur = x.price; t.curAt = now;
        if (!t.name || t.name === t.code) t.name = x.name || t.name;
        hit++;
      } else {
        miss.push(t.code + (t.name && t.name !== t.code ? " " + t.name : ""));
        if (isFinite(t.cur)) prev.push(t.code + " " + t.cur.toFixed(2) + (t.curAt ? "（" + rvStamp(t.curAt) + "）" : "（时间未知）"));
      }
    });
    rvTdStore(all); rvTdRender();
    $("rvTdHint").style.color = hit ? (miss.length ? "#8a5200" : "#137333") : "#8a5200";
    var msg;
    if (hit && !miss.length) {
      msg = "已更新 " + hit + " 只持仓的现价（腾讯行情），盈亏按现价重算。";
    } else if (hit) {
      msg = "已更新 " + hit + " 只；另有 " + miss.length + " 只没取到（" + miss.join("、") +
            "），这几条显示的是上次缓存价，不是刚拉的。";
    } else {
      msg = "本次一只都没取到（可能停牌、接口限流或代码不对）。" +
            (prev.length ? "列表里现价是上次缓存：" + prev.join("、") + "，已标注时间，不要当实时价用。"
                         : "列表里这几条还没有现价。");
    }
    $("rvTdHint").textContent = msg;
  }).catch(function(e){
    $("rvTdHint").style.color = "#b3261e";
    $("rvTdHint").textContent = "拉现价失败：" + e.message;
  });
}

/* ===== v1.60.347 持仓自动巡检：按可配置的间隔自动拉现价 + 刷新日线 + 判断该不该走 =====
   口径：沿用 v346 的 holdWinText（周期/破位/止损/3 板+）。这里只解决「什么时候自动跑一次」。
   默认：开启、每 30 分钟、只在周一到周五、只在交易时段（9:30-11:30 / 13:00-15:00）。
   v1.60.359：加了原生闹钟守护（HoldTickReceiver）。前台仍是页面定时器；后台到点由
   AlarmManager 唤醒，进程活着就直接让页面跑一轮（真执行），进程被回收就发通知点开补跑。
   闹钟在开机/覆盖安装后按已存配置自动重排，所以「保存过的任务」不会因为重启消失。
   仍然要说清楚的两条边界：① 通知兜底不是执行，得点一下；② 被「强行停止」后系统会拦掉闹钟，
   要等下次手动打开 App 才会重排。 */
var HOLD_AUTO_KEY = "chan_hold_auto_v1";
var HOLD_AUTO_LAST_KEY = "chan_hold_auto_last_v1";
var HOLD_AUTO_TIMER = null;
var HOLD_AUTO_RUNNING = false;
var HOLD_AUTO_LAST = 0;

var HOLD_AUTO_DEF = { on: 1, min: 30, weekday: 1, session: 1 };
var HOLD_AUTO_VIS_BOUND = false;
var HOLD_AUTO_MIN_LO = 5, HOLD_AUTO_MIN_HI = 240;

function holdAutoClampMin(v){
  var n = parseInt(v, 10);
  if (!isFinite(n)) return HOLD_AUTO_DEF.min;
  return Math.max(HOLD_AUTO_MIN_LO, Math.min(HOLD_AUTO_MIN_HI, n));
}

function holdAutoCfgLoad(){
  var o = null;
  var raw = null;
  try { raw = nvGet(HOLD_AUTO_KEY); } catch (e) { raw = null; }
  try { o = JSON.parse(raw || "null"); } catch (e) { o = null; }
  try {                                   /* v1.60.360：本地副本丢了就从原生那份补回来 */
    if (o && !window.localStorage.getItem(HOLD_AUTO_KEY)) window.localStorage.setItem(HOLD_AUTO_KEY, raw);
  } catch (e) {}
  if (!o || typeof o !== "object") return { on: HOLD_AUTO_DEF.on, min: HOLD_AUTO_DEF.min,
    weekday: HOLD_AUTO_DEF.weekday, session: HOLD_AUTO_DEF.session };
  return {
    on: o.on ? 1 : 0,
    min: holdAutoClampMin(o.min),
    weekday: o.weekday ? 1 : 0,
    session: o.session ? 1 : 0
  };
}

function holdAutoCfgSave(c){
  HOLD_AUTO_CFG = c;
  try { nvSet(HOLD_AUTO_KEY, JSON.stringify(c)); } catch (e) {}
}

var HOLD_AUTO_CFG = null;
function holdAutoCfg(){ if (!HOLD_AUTO_CFG) HOLD_AUTO_CFG = holdAutoCfgLoad(); return HOLD_AUTO_CFG; }

function holdAutoLastLoad(){
  var raw = null;
  try { raw = nvGet(HOLD_AUTO_LAST_KEY); } catch (e) { raw = null; }
  var t = parseInt(raw || "0", 10);
  try {                                   /* v1.60.360：同上，补本地副本 */
    if (t > 0 && !window.localStorage.getItem(HOLD_AUTO_LAST_KEY)) window.localStorage.setItem(HOLD_AUTO_LAST_KEY, String(t));
  } catch (e) {}
  return isFinite(t) && t > 0 ? t : 0;
}
function holdAutoLastSave(t){ HOLD_AUTO_LAST = t; try { nvSet(HOLD_AUTO_LAST_KEY, String(t)); } catch (e) {} }

/* 纯函数（可单测）：给定配置与时间戳，判断现在该不该跑一次 */
function holdAutoDue(cfg, now, last){
  if (!cfg || !cfg.on) return false;
  var d = new Date(now);
  if (cfg.weekday && (d.getDay() === 0 || d.getDay() === 6)) return false;
  if (cfg.session) {
    var m = d.getHours() * 60 + d.getMinutes();
    var am = (m >= 570 && m <= 690);      /* 9:30-11:30 */
    var pm = (m >= 780 && m <= 900);      /* 13:00-15:00 */
    if (!am && !pm) return false;
  }
  return (now - (last || 0)) >= holdAutoClampMin(cfg.min) * 60000;   /* v1.60.359：与原生 HoldSchedule 同口径（先夹到 5—240） */
}

/* v1.60.360：状态行只有一条，四个字段永远都在——
   已保存的口径 ｜ 上次巡检 ｜ 下次（算出来的绝对时刻） ｜ 守护方式。
   保存时、切页回来、杀进程重开、后台唤醒回来，全都走这一个构造函数，
   不允许「保存时是一套、重开后又变成另一套」。 */
var HOLD_AUTO_SAY = "";        /* 本轮巡检结论后缀，如「 ｜ 该走 2 笔」 */
var HOLD_AUTO_SAY_AT = 0;      /* 后缀时间：超过 5 分钟自动收起，状态行回到干净形态 */

function holdAutoSavedLine(cfg){
  cfg = cfg || holdAutoCfg();
  var now = Date.now();
  var head = "已保存：每 " + holdAutoClampMin(cfg.min) + " 分钟" +
    (cfg.weekday ? "（周一到周五）" : "（每天）") +
    (cfg.session ? "（仅交易时段 9:30-11:30 / 13:00-15:00）" : "（全天）");
  var last = HOLD_AUTO_LAST ? "上次巡检 " + rvStamp(HOLD_AUTO_LAST) : "尚未巡检";
  return head + " ｜ " + last +
    " ｜ 下次 " + holdAutoNextText(cfg, HOLD_AUTO_LAST, now) +
    " ｜ 守护 " + holdAutoGuardText() + (HOLD_AUTO_SAY || "");
}

function holdAutoSay(s, color){
  HOLD_AUTO_SAY = s || "";
  HOLD_AUTO_SAY_AT = HOLD_AUTO_SAY ? Date.now() : 0;
  holdAutoPaintStat(null, color);
}

function holdAutoPaintStat(cfg, color, keepSay){
  cfg = cfg || holdAutoCfg();
  if (!keepSay && HOLD_AUTO_SAY && (Date.now() - HOLD_AUTO_SAY_AT) > 300000) HOLD_AUTO_SAY = "";
  if (!cfg.on) { holdAutoStat(holdAutoOffText(), "#8a8a8a"); return; }
  holdAutoStat(holdAutoSavedLine(cfg), color || "#1a7f37");
}

function holdAutoStat(txt, color){
  var el = $("rvAutoStat");
  if (!el) return;
  el.style.color = color || "#6b7078";
  el.textContent = txt || "";
}

/* v1.60.358：关闭态不许「清空」——上次巡检时间与参数都要留在屏幕上 */
function holdAutoOffText(){
  var tail = HOLD_AUTO_LAST ? " ｜ 上次巡检 " + rvStamp(HOLD_AUTO_LAST) : "";
  return "已停止定时巡检 ｜ 四组参数已保留，重新打开直接沿用" + tail;
}

/* 下次巡检的绝对时刻：上次 + 间隔；从未跑过就从「现在」起算一个间隔（纯函数，可单测） */
function holdAutoNextAt(cfg, last, now){
  if (!cfg) return 0;
  var step = holdAutoClampMin(cfg.min) * 60000;
  var base = (last && last > 0) ? last : (now || Date.now());
  return base + step;
}

/* v1.60.359：不再用「待下次触发」这种含糊字眼——算出具体时刻。
   任务一旦保存，屏幕上永远有一个确定的下一次，不会因为过了点就变成空白/待定。 */
function holdAutoCfgText(cfg){
  if (!cfg) cfg = holdAutoCfg();
  var m = holdAutoClampMin(cfg.min);
  return "每 " + m + " 分钟（" + (cfg.weekday ? "周一到周五" : "每天") +
         " · " + (cfg.session ? "交易时段" : "全天") + "）";
}

function holdAutoNextText(cfg, last, now){
  if (!cfg || !cfg.on) return "已关闭";
  now = now || Date.now();
  var next = holdAutoAt_or_next(cfg, last, now);
  if (next <= now + 30000) return holdRelDay(next, now) + "（已到点，等唤醒）";
  var mins = Math.round((next - now) / 60000);
  var left = mins >= 60
    ? (Math.floor(mins / 60) + " 小时" + (mins % 60 ? " " + (mins % 60) + " 分" : ""))
    : (mins + " 分钟");
  return holdRelDay(next, now) + "（约 " + left + "后）";
}

/* v1.60.359：与战法任务条同一套相对日（今天 09:44 / 明天 09:30 / 周四 09:30 / 01-05 09:30） */
function holdRelDay(ts, now){
  now = now || Date.now();
  var a = new Date(ts), b = new Date(now);
  var hm = rvPad2(a.getHours()) + ":" + rvPad2(a.getMinutes());
  var d0 = new Date(b.getFullYear(), b.getMonth(), b.getDate()).getTime();
  var d1 = new Date(a.getFullYear(), a.getMonth(), a.getDate()).getTime();
  var off = Math.round((d1 - d0) / 86400000);
  if (off === 0) return "今天 " + hm;
  if (off === 1) return "明天 " + hm;
  if (off === 2) return "后天 " + hm;
  if (off > 2 && off < 7) return "周" + "日一二三四五六".charAt(a.getDay()) + " " + hm;
  return rvStamp(ts);
}

/* 真正要排的时刻：如果「上次 + 间隔」已经过去，下一次就是「现在」——但显示上仍报这个时刻，
   避免出现「下次」早于「现在」这种自相矛盾的文案。 */
function holdAutoAt_or_next(cfg, last, now){
  var at = holdAutoNextAt(cfg, last, now);
  return at > 0 ? at : now;
}

var HOLD_AUTO_GUARD = 0;      /* 1 = 原生闹钟守护已登记；0 = 只有前台定时器 */
var HOLD_AUTO_BG_GAP = 45000; /* 45 秒内的重复唤醒只认一次（闹钟与定时器会撞车） */
var HOLD_AUTO_LAST_TICK = 0;

function holdAutoGuardText(){
  return HOLD_AUTO_GUARD ? "系统闹钟守护" : "仅前台";
}

/* 任务条：一直显示「生效中/已停止 + 频率 + 下次时刻 + 守护方式」，
   这是用户能一眼确认「我的定时任务还在」的那一行。 */
function holdAutoPaintTask(){
  var el = $("rvAutoTask");
  if (!el) return;
  var c = holdAutoCfg();
  var now = Date.now();
  var head, color, dot;
  if (!c.on) {
    head = "任务已停止（参数保留）";
    color = "#8a8a8a"; dot = "○";
  } else {
    head = "任务生效中 · 每 " + c.min + " 分钟" + (c.weekday ? " · 周一到周五" : " · 每天") +
           (c.session ? " · 交易时段" : " · 全天");
    color = "#1a7f37"; dot = "●";
  }
  var next = c.on ? holdAutoNextText(c, HOLD_AUTO_LAST, now)
                  : (HOLD_AUTO_LAST ? "上次 " + rvStamp(HOLD_AUTO_LAST) : "尚未跑过");
  el.style.color = color;
  el.innerHTML = '<b style="color:' + color + '">' + dot + " " + esc(head) + "</b>" +
    '<span style="color:#6b7078"> ｜ 下次 ' + esc(next) + "</span>" +
    '<span style="color:#8a8a8a"> ｜ 守护 ' + esc(holdAutoGuardText()) + "</span>";
}

/* 把当前配置交给原生闹钟：Android 返回 true；iOS/浏览器返回 false（不谎报守护已开） */
function holdAutoSyncAlarm(cfg){
  cfg = cfg || holdAutoCfg();
  var ok = false;
  try {
    ok = NATIVE.canHoldAlarm()
      ? NATIVE.setHoldAlarm(cfg.min, !!cfg.on, !!cfg.weekday, !!cfg.session, HOLD_AUTO_LAST)
      : false;
  } catch (e) { ok = false; }
  HOLD_AUTO_GUARD = ok ? 1 : 0;
  return ok;
}

/* 后台唤醒入口：闹钟到点时原生 evaluateJavascript("__holdBgTick()")。
   这时页面往往是 hidden 的，不能靠 setInterval / visibilitychange，必须直接跑。 */
function holdAutoBgTick(src){
  var cfg = holdAutoCfg();
  if (!cfg.on) return false;
  if (HOLD_AUTO_RUNNING) return false;
  var now = Date.now();
  if (now - HOLD_AUTO_LAST_TICK < HOLD_AUTO_BG_GAP) return false;
  HOLD_AUTO_LAST = holdAutoLastLoad();
  if (!holdAutoDue(cfg, now, HOLD_AUTO_LAST)) return false;
  HOLD_AUTO_LAST_TICK = now;
  rvAutoRun(src === "alarm" ? "后台唤醒" : "后台");
  return true;
}

/* 今日巡检结论：把「该走」的逐条列出来（理由直接取 holdWinText，不另编一套） */
function rvAutoSellScan(){
  var open = rvTdLoad().filter(function(t){ return !t.closed && t.qty > 0; });
  var out = [], errN = 0;
  open.forEach(function(t){
    var b = holdWinBrief(t);
    if (!b || b.err) { errN++; return; }
    if (b.txt && b.txt.due) {
      out.push({ code: t.code, name: t.name && t.name !== t.code ? t.name : t.code, txt: b.txt.txt });
    }
  });
  return { n: out.length, items: out, err: errN, total: open.length };
}

function rvAutoShow(res, when){
  var box = $("rvAutoBanner");
  if (!box) return;
  if (!res || !res.total) { box.style.display = "none"; box.innerHTML = ""; return; }
  var h = "";
  if (res.err && res.err >= res.total) {
    box.style.display = "block";
    box.style.background = "#fffaf0";
    box.style.border = "1px solid #f0d9a8";
    box.style.borderRadius = "6px";
    box.style.padding = "7px 9px";
    box.innerHTML = '<div style="font-size:12px;color:#8a5200;font-weight:700">' + rvStamp(when) +
      ' 巡检：日线没取到，本轮无法判断</div><div style="font-size:10.5px;color:#8a8a8a">' +
      '现价会照常更新；周期判断要等日线取到（网络恢复后下一轮自动补）。</div>';
    return;
  }
  if (res.n) {
    h += '<div style="font-size:12px;color:#b00000;font-weight:700">' +
         rvStamp(when) + ' 巡检：该走 ' + res.n + ' 笔</div>';
    res.items.forEach(function(x){
      h += '<div style="font-size:11px;color:#b00000;line-height:1.6">· ' + esc(x.name) + ' ' + esc(x.code) +
           ' — ' + esc(x.txt) + '</div>';
    });
  } else {
    h += '<div style="font-size:12px;color:#1a7f37">' + rvStamp(when) + ' 巡检：' + res.total +
         ' 笔持仓都没到卖出窗口</div>';
  }
  if (res.err) h += '<div style="font-size:10.5px;color:#8a8a8a">' + res.err + ' 笔日线没取到，这几笔本轮没判</div>';
  box.style.display = "block";
  box.style.background = res.n ? "#fff5f5" : "#f3faf3";
  box.style.border = "1px solid " + (res.n ? "#f3c2c2" : "#cfe8cf");
  box.style.borderRadius = "6px";
  box.style.padding = "7px 9px";
  box.innerHTML = h;
}

/* 跑一次完整巡检：现价 → 日线（强制，不吃 3 小时缓存）→ 周期判定 → 结论 */
function rvAutoRun(reason){
  if (HOLD_AUTO_RUNNING) return;
  var cfg = holdAutoCfg();
  var open = rvTdLoad().filter(function(t){ return !t.closed && t.qty > 0; });
  if (!open.length) { holdAutoSay(" ｜ 没有未平仓的持仓，本轮跳过", "#1a7f37"); return; }
  HOLD_AUTO_RUNNING = true;
  var t0 = Date.now();
  holdAutoSay(" ｜ 巡检中：" + open.length + " 只持仓，正在拉现价…", "#1a56a0");
  var released = false;
  function finish(res, errMsg){
    if (released) return;
    released = true;
    HOLD_AUTO_RUNNING = false;
    var when = Date.now();
    if (errMsg) {
      holdAutoSay(" ｜ 巡检失败：" + errMsg + "（" + ((when - t0) / 1000).toFixed(0) + "s）", "#b3261e");
      return;
    }
    holdAutoLastSave(when);
    HOLD_AUTO_LAST_TICK = when;
    holdAutoSyncAlarm(cfg);              /* 把新的上次巡检时间交给原生：下一次唤醒从它往后算 */
    holdAutoPaintTask();
    /* v1.60.360：结论只做后缀，不再把「已保存 / 下次 / 守护」挤掉 */
    if (res && res.err && res.err >= res.total) holdAutoSay(" ｜ 日线没取到，本轮没判", "#8a5200");
    else if (res && res.n) holdAutoSay(" ｜ 该走 " + res.n + " 笔", "#b00000");
    else if (res) holdAutoSay(" ｜ 没到卖出窗口", "#1a7f37");
    else holdAutoSay("", "#1a7f37");
    rvAutoShow(res, when);
  }
  var guard = setTimeout(function(){ finish(null, "超时（30 秒）"); }, 30000);
  Promise.resolve().then(function(){ return rvTdQuote(); }).catch(function(){ return null; }).then(function(){
    holdAutoSay(" ｜ 现价已拉，正在刷新日线与周期…", "#1a56a0");
    return new Promise(function(res){
      try { rvHoldWinScan(true, function(){ res(); }); } catch (e) { res(); }
    });
  }).then(function(){
    clearTimeout(guard);
    finish(rvAutoSellScan());
  }).catch(function(e){
    clearTimeout(guard);
    finish(null, (e && e.message) ? e.message : "未知错误");
  });
}

function rvAutoTick(){
  var cfg = holdAutoCfg();
  if (!cfg.on) return;
  if (HOLD_AUTO_RUNNING) return;
  holdAutoPaintTask();            /* v1.60.360：任务条与状态行每 30 秒对齐一次 */
  holdAutoPaintStat(cfg);
  if (!holdAutoDue(cfg, Date.now(), HOLD_AUTO_LAST)) return;
  rvAutoRun("定时");
}

function rvAutoStart(runNow){
  var cfg = holdAutoCfg();
  HOLD_AUTO_LAST = holdAutoLastLoad();
  if (HOLD_AUTO_TIMER) { clearInterval(HOLD_AUTO_TIMER); HOLD_AUTO_TIMER = null; }
  /* 每 30 秒看一次「到点没有」，比每 30 分钟起一个 setTimeout 更抗休眠/时钟漂移 */
  HOLD_AUTO_TIMER = setInterval(rvAutoTick, 30000);
  holdAutoSyncAlarm(cfg);                /* v1.60.359：后台守护跟着配置走，关掉即撤闹钟 */
  holdAutoPaintTask();
  /* v1.60.360：与「保存」那条完全同一个构造函数——重开 App 不许变形 */
  holdAutoPaintStat(cfg);
  /* 回到前台补跑：App 被挂起时定时器会停，这里按「是否已超过一个间隔」补一次 */
  if (document.addEventListener && !HOLD_AUTO_VIS_BOUND) {
    HOLD_AUTO_VIS_BOUND = true;
    document.addEventListener("visibilitychange", function(){
      if (document.visibilityState !== "visible") return;
      var c = holdAutoCfg();
      if (!c.on) return;
      if ((Date.now() - (HOLD_AUTO_LAST || 0)) >= c.min * 60000) rvAutoRun("补跑");
    });
  }
  /* 启动时先 tick 一次：昨天没跑完的，今天打开就补（改配置时不补跑） */
  if (runNow !== false) { try { rvAutoTick(); } catch (e) {} }
}

function rvAutoUiLoad(){
  var cfg = holdAutoCfg();
  if ($("rvAutoOn")) $("rvAutoOn").value = cfg.on ? "1" : "0";
  if ($("rvAutoMin")) $("rvAutoMin").value = String(cfg.min);
  if ($("rvAutoWeekday")) $("rvAutoWeekday").value = cfg.weekday ? "1" : "0";
  if ($("rvAutoSession")) $("rvAutoSession").value = cfg.session ? "1" : "0";
}

function rvAutoUiSave(silent){
  var c = {
    on: $("rvAutoOn") && $("rvAutoOn").value === "1" ? 1 : 0,
    min: holdAutoClampMin($("rvAutoMin") ? $("rvAutoMin").value : HOLD_AUTO_DEF.min),
    weekday: $("rvAutoWeekday") && $("rvAutoWeekday").value === "1" ? 1 : 0,
    session: $("rvAutoSession") && $("rvAutoSession").value === "1" ? 1 : 0
  };
  holdAutoCfgSave(c);
  rvAutoUiLoad();
  rvAutoStart(false);                    /* 关掉就立刻停表，打开就按新间隔跑 */
  holdAutoPaintTask();
  HOLD_AUTO_SAY = "";
  if (c.on) holdAutoPaintStat(c, "#1a7f37");
  else holdAutoStat("已保存：定时巡检已停止（四组参数已保留，打开即沿用）" +
    (HOLD_AUTO_LAST ? " ｜ 上次巡检 " + rvStamp(HOLD_AUTO_LAST) : ""), "#8a8a8a");
  holdAutoDepaint(c);
  return c;
}

/* 关闭时把「间隔 / 星期 / 时段」标灰，但值不动、仍可改（改完自动存） */
function holdAutoDepaint(c){
  var on = !!(c && c.on);
  ["rvAutoMin", "rvAutoWeekday", "rvAutoSession"].forEach(function(id){
    var el = $(id);
    if (!el) return;
    var cell = el.parentElement;
    if (!cell) return;
    if (on) cell.classList.remove("dep-off"); else cell.classList.add("dep-off");
  });
}

function rvAutoInit(){
  rvAutoUiLoad();
  holdAutoDepaint(holdAutoCfg());
  if ($("rvAutoSaveBtn")) $("rvAutoSaveBtn").onclick = function(){ rvAutoUiSave(false); };
  if ($("rvAutoRunBtn")) $("rvAutoRunBtn").onclick = function(){ rvAutoRun("手动"); };
  /* v1.60.358：四个下拉改完就存，避免「选了关闭没点按钮 → 下次进来又变回开启」 */
  ["rvAutoOn", "rvAutoMin", "rvAutoWeekday", "rvAutoSession"].forEach(function(id){
    var el = $(id);
    if (!el) return;
    el.addEventListener("change", function(){ rvAutoUiSave(true); });
  });
  rvAutoStart();
}

/* v1.60.359：原生三处回调统一挂到这里。
   __holdBgTick      闹钟到点（页面可能 hidden）→ 直接跑一轮
   __holdOnBackground 切后台/可能被杀 → 配置与上次巡检写回原生、闹钟按最新配置重排
   __holdOnForeground 回到前台 → 落盘值重读、过点就补跑、没到点就只刷新任务条 */
window.__holdBgTick = function(src){
  try { return holdAutoBgTick(src); } catch (e) { return false; }
};
window.__holdOnBackground = function(){
  try {
    var c = holdAutoCfg();
    HOLD_AUTO_LAST = holdAutoLastLoad();
    holdAutoSyncAlarm(c);
  } catch (e) { }
};
window.__holdOnForeground = function(){
  try {
    var c = holdAutoCfg();
    HOLD_AUTO_LAST = holdAutoLastLoad();
    holdAutoSyncAlarm(c);
    holdAutoPaintTask();
    if (!c.on) return;
    if (holdAutoDue(c, Date.now(), HOLD_AUTO_LAST)) rvAutoRun("补跑");
  } catch (e) { }
};

function rvTdExport(){
  var l = rvTdLoad();
  if (!l.length) { toastMsg("没有记录可导出：先登记一条持仓或信号"); return; }
  var lines = ["代码,名称,买入价,原始数量,剩余数量,已卖股数,已实现金额,买入日期,止损,现价,最后卖出价,备注"];
  l.forEach(function(t){
    lines.push([t.code, t.name, t.price, (t.qty0 != null ? t.qty0 : t.qty), t.qty || 0,
                t.soldQty || 0, (t.realized || 0).toFixed(0), t.date, t.stop || "",
                isFinite(t.cur) ? t.cur : "", t.sellPrice || "", (t.note || "").replace(/,/g, "，")].join(","));
  });
  var txt = lines.join("\n");
  $("rvTdHint").style.color = "#333";

  /* v1.57.3 起优先真正写文件（Android→下载目录，iOS→App「文件」目录并可直接分享）；
     v1.57.5 改成异步回调：iOS 的 WKWebView 桥没有返回值，结果由原生回调 __onSaveText 带回 */
  var d = new Date();
  var ymd = d.getFullYear() + String(d.getMonth() + 1).padStart(2, "0") + String(d.getDate()).padStart(2, "0");
  var nm = "缠论持仓记录_" + ymd + "_" + String(d.getHours()).padStart(2, "0") + String(d.getMinutes()).padStart(2, "0") + ".csv";

  function finish(r){
    if (r && r.ok) {
      $("rvTdHint").innerHTML = "已保存：<b>" + esc(r.path || nm) + "</b><br>" +
        '<span style="font-size:11px;color:#6b7078">' +
        (NATIVE.platform === "ios"
          ? "位置：「文件 → 我的 iPhone → 缠论分析」；点右上「分享」可存到微信/邮件或用 Excel、WPS 打开。"
          : "路径即「文件管理 → 下载 → ChanTheory」，可用 Excel / WPS 直接打开。") +
        '</span>' +
        (r.shareUrl ? ' <a href="' + esc(r.shareUrl) + '" style="font-size:12px">打开分享页</a>' : '');
      return;
    }
    if (r && r.needPerm) {
      NATIVE.requestStorage();
      $("rvTdHint").innerHTML = "需要「存储」权限：已弹出系统授权窗，请点<b>允许</b>，然后再点一次「导出记录」。<br>" +
        '<span style="font-size:11px;color:#6b7078">若没看到弹窗：设置 → 应用 → 缠论分析 → 权限 → 存储 → 允许。</span>';
      return;
    }
    $("rvTdHint").innerHTML = "写文件失败：" + esc((r && r.err) || "未知原因") + "<br>下面可手动复制：" +
      '<textarea style="width:100%;height:120px;font-size:11px;margin-top:4px">' + esc(txt) + '</textarea>';
  }

  if (NATIVE.canSaveFile()) {
    if (NATIVE.platform === "android") {
      var r = null;
      try { r = JSON.parse(NATIVE.saveTextFile(nm, txt)); }
      catch (e) { r = { ok: false, err: e.message }; }
      finish(r);
      return;
    }
    /* iOS：结果由原生 evaluateJavaScript("__onSaveText(...)") 带回 */
    $("rvTdHint").style.color = "#333";
    $("rvTdHint").textContent = "正在写入 App 文件夹…";
    window.__onSaveText = function(j){
      var x = null;
      try { x = JSON.parse(j); } catch (e) { x = { ok: false, err: "返回解析失败：" + j }; }
      finish(x);
    };
    NATIVE.saveTextFile(nm, txt);
    return;
  }

  $("rvTdHint").innerHTML = "记录已生成，长按下方文本框全选复制：" +
    '<textarea style="width:100%;height:120px;font-size:11px;margin-top:4px">' + esc(txt) + '</textarea>';
}

function rvPriceOf(st){
  if (!st) return null;
  if (isFinite(st.livePrice) && st.livePrice > 0) return st.livePrice;   // 腾讯实时报价优先
  if (isFinite(st.price) && st.price > 0) return st.price;               // 板块接口现价
  if (st.chartClose && isFinite(st.chartClose) && st.chartClose > 0) return st.chartClose;
  return null;
}

function rvFillMissingPrices(list){
  /* 批量补价：只对还缺现价的候选拉一次腾讯批量报价，一次请求搞定，不逐只打接口 */
  var need = (list || []).filter(function(st){ return !rvPriceOf(st) || !isFinite(st.price) || !(st.price > 0); });
  if (!need.length) return Promise.resolve();
  var url = "https://qt.gtimg.cn/q=" + need.map(function(st){ return rvTencentSym(st.code); }).join(",");
  return fetchKlinePromise(url).then(function(txt){
    var q = rvParseTencent(txt);
    need.forEach(function(st){
      var x = q[st.code];
      if (x && isFinite(x.price) && x.price > 0) st.livePrice = x.price;
      else if (isFinite(st.chartClose) && st.chartClose > 0) st.livePrice = st.chartClose;
    });
  }).catch(function(){});
}

function rvHotByZtPool(pool, msg){
  var by = {};
  (pool || []).forEach(function(x){
    var n = x.hybk || x.dir || "其他";
    if (!by[n]) by[n] = { name: n, n: 0, amt: 0, lbc: 0, lead: null };
    by[n].n++;
    by[n].amt += (parseFloat(x.amount) || 0);
    var lb = parseInt(x.lbc, 10) || 1;
    if (lb > by[n].lbc) { by[n].lbc = lb; by[n].lead = x.n; }
  });
  var arr = Object.keys(by).map(function(k){ return by[k]; })
    .sort(function(a, b){ return (b.n - a.n) || (b.amt - a.amt); });
  if (!arr.length) {
    $("rvHotOut").innerHTML = '<span style="color:#b3261e">没有可用的板块数据：' + esc(msg) +
      '。可先点上方「刷新板块榜」重试；盘前 9:30 前与休市日没有涨停样本，属正常。</span>';
    return false;
  }
  var h = '<div style="font-size:11px;color:#8a5200;margin-bottom:6px">板块榜改用<b>涨停池行业分布</b>（原因：' + esc(msg) +
          '；联网真实值：涨停家数 / 涨停股成交额 / 最高连板' +
          (RV_ZT_FALLBACK ? '；样本取自 ' + rvZtDateLabel() + ' 收盘（当日池为空，已自动回退）' : '') + '）。</div>';
  arr.slice(0, 8).forEach(function(x, i){
    h += '<div style="padding:7px 0;border-bottom:1px solid #eceff1"><b>' + (i + 1) + '. ' + esc(x.name) + '</b>' +
      '<span class="chip" style="background:#ffebee;color:#c62828">涨停 ' + x.n + ' 家</span>' +
      '<span class="chip" style="background:#e8f5e9;color:#2e7d32">成交 ' + (x.amt / 1e8).toFixed(1) + ' 亿</span>' +
      (x.lbc > 1 ? '<span class="chip" style="background:#fff3e0;color:#b34700">最高 ' + x.lbc + ' 板（' + esc(x.lead) + '）</span>' : '') +
      '</div>';
  });
  $("rvHotOut").innerHTML = h;
  return true;
}

function rvRefreshReviewSummary(){
  if (!RV_LAST_SC || !$("rvSummary")) return;
  var x = RV_LAST_SC;
  $("rvSummary").innerHTML = rvReviewSummaryHtml(x.inp, x.sc, x.best, x.pos, x.rows, x.watch, x.avoid);
}

function rvSecAll(){
  if (rvSecMem && (Date.now() - rvSecMem.ts) < RV_SEC_TTL) return rvSecMem.map;
  var o = null;
  try { o = JSON.parse(nvGet(RV_SEC_KEY) || "null"); } catch (e) { o = null; }
  if (o && o.map && o.ts && (Date.now() - o.ts) < RV_SEC_TTL) { rvSecMem = o; return o.map; }
  rvSecMem = { ts: Date.now(), map: {} };
  return rvSecMem.map;
}

function rvSec6(code){
  var c = String(code || "").replace(/^(sh|sz|bj)/i, "").replace(/\D/g, "");
  return c.length >= 6 ? c.slice(-6) : "";
}

function rvSecPut(code, name){
  var c6 = rvSec6(code), s = String(name == null ? "" : name).trim();
  if (c6.length !== 6 || !s || s === "-" || s === "—") return "";
  rvSecAll()[c6] = s;
  rvSecMem.ts = Date.now();
  return s;
}

function rvSecFlush(){
  try { nvSet(RV_SEC_KEY, JSON.stringify({ ts: Date.now(), map: rvSecAll() })); } catch (e) {}
}

function rvSecOf(code){
  var c6 = rvSec6(code);
  return c6 ? (rvSecAll()[c6] || "") : "";
}

function rvSecTryHosts(path, timeout, parse, ok){
  if (rvEastCooling()) return Promise.resolve(null);   /* v1.60.642：冷却期不再撞东财 */
  var i = 0;
  function step(){
    if (i >= RV_EAST_HOSTS.length) { rvEastNote(false); return Promise.resolve(null); }
    var h = RV_EAST_HOSTS[i++];
    return new Promise(function(res){
      rawFetch("https://" + h + ".eastmoney.com" + path, timeout, function(t){
        var v = null;
        try { v = parse(String(t || "")); } catch (e) { v = null; }
        res(ok(v) ? v : null);
      });
    }).then(function(v){ if (v) { rvEastNote(true); return v; } return step(); });
  }
  return step();
}

function rvSecFetchOne(code){
  var c6 = rvSec6(code);
  if (c6.length !== 6) return Promise.resolve("");
  if (rvEastCooling()) return Promise.resolve(rvSecOf(c6) || "");   /* v1.60.642：冷却期只认缓存 */
  var secid = (/^6/.test(c6) ? "1." : "0.") + c6;
  var path = "/api/qt/stock/get?fltt=2&invt=2&secid=" + secid + "&fields=f57,f58,f127";
  function run(n){
    if (rvEastCooling()) return Promise.resolve("");
    return rvSecTryHosts(path, 9000, function(t){
      var j = JSON.parse(t);
      return (j && j.data) ? String(j.data.f127 == null ? "" : j.data.f127).trim() : "";
    }, function(v){ return !!v && v !== "-" && v !== "—"; }).then(function(v){
      if (!v && n > 0) return new Promise(function(r){ setTimeout(r, 800); }).then(function(){ return run(n - 1); });
      return v || "";
    });
  }
  return run(1).then(function(v){ return rvSecPut(c6, v); });
}

function rvSecFetchBatch(codes){
  var ids = [], picked = {};
  (codes || []).forEach(function(c){
    if (ids.length >= 50) return;
    var c6 = rvSec6(c);
    if (c6.length !== 6 || picked[c6]) return;
    picked[c6] = 1;
    ids.push((/^6/.test(c6) ? "1." : "0.") + c6);
  });
  if (!ids.length) return Promise.resolve({});
  if (rvEastCooling()) return Promise.resolve({});   /* v1.60.642：冷却期整批跳过 */
  var path = "/api/qt/ulist.np/get?fltt=2&invt=2&secids=" + ids.join(",") + "&fields=f12,f13,f14,f100";
  function run(n){
    if (rvEastCooling()) return Promise.resolve({});
    return rvSecTryHosts(path, 10000, function(t){
      var got = {}, j = JSON.parse(t);
      ((j && j.data && j.data.diff) || []).forEach(function(x){
        var c6 = String(x.f12 || ""), s = String(x.f100 == null ? "" : x.f100).trim();
        if (c6.length === 6 && s && s !== "-") { got[c6] = s; rvSecPut(c6, s); }
      });
      return got;
    }, function(v){ return !!v && Object.keys(v).length > 0; }).then(function(v){
      if ((!v || !Object.keys(v).length) && n > 0) return new Promise(function(r){ setTimeout(r, 800); }).then(function(){ return run(n - 1); });
      return v || {};
    });
  }
  return run(1);
}

function rvSecResolve(list){
  var arr = (list || []).filter(Boolean);
  var need = [], seen = {};
  arr.forEach(function(it){
    if (it.sec) rvSecPut(it.code, it.sec);
    var c6 = rvSec6(it.code);
    if (!c6) return;
    if (!rvSecOf(c6) && !seen[c6]) { seen[c6] = 1; need.push(it.code); }
  });
  function settle(){
    arr.forEach(function(it){ it.sector = it.sector || it.sec || rvSecOf(it.code) || ""; });
    return arr;
  }
  if (!need.length) return Promise.resolve(settle());
  var hintEl = $("bpHint");
  var base = hintEl ? String(hintEl.textContent || "").split("　补板块")[0] : "";
  if (hintEl) hintEl.textContent = base + "　补板块 0/" + need.length + "…";
  var chunks = [];
  for (var k = 0; k < need.length; k += 50) chunks.push(need.slice(k, k + 50));
  var left = [];
  return bpMapLimit(chunks, 2, function(ch){
    return rvSecFetchBatch(ch).then(function(got){
      if (hintEl) hintEl.textContent = base + "　补板块 " + (need.length - left.length) + "/" + need.length + "…";
      ch.forEach(function(c){ var c6 = rvSec6(c); if (!got[c6] && !rvSecOf(c6) && left.indexOf(c) < 0) left.push(c); });
      return got;
    });
  }).then(function(){
    return bpMapLimit(left, 3, function(c){ return rvSecFetchOne(c); });
  }).then(function(){
    rvSecFlush();
    if (hintEl) hintEl.textContent = base;
    return settle();
  });
}

function rvOpenAnalysis(code, period){
  if (!code) return;
  try {
    if ($("klineReq")) $("klineReq").value = "";
    bpOpenAnalysis(code, period || "日线", null);
  } catch (e) { console.error("rvOpenAnalysis", e); }
}

function rvBindAna(root){
  if (!root) return;
  var as = root.querySelectorAll("[data-rvana]");
  for (var i = 0; i < as.length; i++){
    as[i].onclick = function(){
      rvOpenAnalysis(this.getAttribute("data-rvana"), this.getAttribute("data-period") || "日线");
    };
  }
}

function rvFillSectors(root){
  if (!root) return;
  function pending(){
    var miss = [], els = root.querySelectorAll(".rv-sec[data-rvsec]");
    for (var i = 0; i < els.length; i++){
      var c6 = els[i].getAttribute("data-rvsec");
      if (!c6 || rvSecOf(c6) || miss.indexOf(c6) >= 0) continue;
      if (els[i].textContent.trim() !== "板块未取到") continue;
      miss.push(c6);
    }
    return miss;
  }
  function paint(c6, nm){
    var hits = root.querySelectorAll('.rv-sec[data-rvsec="' + c6 + '"]');
    for (var j = 0; j < hits.length; j++){
      hits[j].textContent = "板块 " + nm;
      hits[j].style.background = "#eef4ff";
      hits[j].style.color = "#1a4b8c";
      hits[j].style.borderColor = "#cfe0f7";
    }
  }
  function pass(list, gap, done){
    var k = 0;
    function next(){
      if (k >= list.length) { done(); return; }
      var c6 = list[k++];
      rvSecFetchOne(c6).then(function(nm){
        if (nm) paint(c6, nm);
        setTimeout(next, gap);
      }).catch(function(){ setTimeout(next, gap); });
    }
    next();
  }
  var first = pending();
  if (!first.length) return;
  pass(first, 120, function(){
    var again = pending();
    if (!again.length) { rvSecFlush(); return; }
    pass(again, 700, function(){ rvSecFlush(); });
  });
}

function rvRenderHot(ranked, picksBySector, withStocks, sectorList){
  /* 板块榜与个股推荐拆成两张卡：
     - 板块榜（rvHotOut）总是更新，只放板块头
     - 个股推荐（rvPickOut）只在有选股时更新，避免被"只看板块榜"清空 */
  if (!ranked || !ranked.length) {
    $("rvHotOut").innerHTML = '<span style="color:#8a5200">板块榜为空</span>';
    $("rvPickSummary").innerHTML = rvPickSummaryHtml([], picksBySector, withStocks, sectorList);
    return;
  }
  var sectorHtml = "", pickHtml = "";
  $("rvPickSummary").innerHTML = rvPickSummaryHtml(ranked, picksBySector, withStocks, sectorList);
  var rankList = (sectorList && sectorList.length) ? sectorList : ranked;
  rankList.slice(0, 5).forEach(function(sc, i){
    var head = '<div style="padding:8px 0;border-bottom:1px solid #eceff1">';
    head += '<div style="font-weight:700">' + (i+1) + '. ' + esc(sc.name) +
            ' <span style="color:#b3261e">+' + sc.chg.toFixed(2) + '%</span>' +
            (sc.zt ? '<span class="chip" style="background:#ffebee;color:#c62828">涨停 ' + sc.zt + ' 家</span>' : '');
    if (sc.flow === null) {
      head += '<span class="chip" style="background:#e8f5e9;color:#2e7d32">成交 ' + (sc.amount / 1e8).toFixed(1) + ' 亿</span>' +
              '<span class="chip" style="background:#fff3e0;color:#b34700">成分 ' + sc.upCount + ' 只</span>';
    } else {
      head += '<span class="chip" style="background:#fff3e0;color:#b34700">上涨 ' + sc.upCount + ' 只</span>' +
              '<span class="chip" style="background:' + (sc.flow >= 0 ? "#e8f5e9" : "#f5f5f5") + ';color:' +
              (sc.flow >= 0 ? "#2e7d32" : "#777") + '">主力 ' + (sc.flow >= 0 ? "+" : "") + rvFmtYi(sc.flow) + '亿</span>';
    }
    head += '</div>';
    sectorHtml += head + '</div>';     // 板块榜卡到这里就结束

    if (!withStocks) return;
    pickHtml += head;
    var picks = picksBySector[sc.code] || [];
    if (!picks.length) {
      pickHtml += '<div style="color:#6b7078;font-size:11px;margin-left:14px">该板块成分股数据未取到</div>';
    } else {
      picks.forEach(function(st){
        pickHtml += '<div style="margin:5px 0 0 14px;padding:6px 8px;background:#fafafa;border-left:3px solid #c62828;border-radius:4px">';
        pickHtml += '<b>' + esc(st.name) + '</b> ' + st.code +
                    ' <span style="color:' + (st.chg >= 0 ? "#b3261e" : "#137333") + ';font-weight:700">' + st.prg + '</span>' +
                                        ' <span style="color:#555">现价 <b>' + (rvPriceOf(st) ? rvPriceOf(st).toFixed(2) : "—") + '</b></span>';
        /* v1.60.247：标出所属板块（本组就是它所在的板块榜），并给「分析 ›」一键回分析页 */
        pickHtml += rvSecChipHtml(st.code, sc.name) + rvAnaLinkHtml(st.code, "日线");
        if (st.nn && st.nn.ok && (st.nn.bias !== '中性' || st.nn.grade.indexOf('观察') >= 0)) {
          pickHtml += ' <span style="display:inline-block;padding:1px 5px;border-radius:3px;background:' + st.nn.color + ';color:#fff;font-size:10px">公式 ' + esc(st.nn.grade) + '</span>';
        }
        pickHtml += '<div style="color:#444;font-size:11px;margin-top:2px">' + esc(st.reason) + '</div>';
        if (st.adv) {
          var a = st.adv;
          pickHtml += '<div style="margin-top:5px;padding:6px 8px;background:#f3f6fb;border-left:3px solid #2f5d8a;border-radius:3px;font-size:11px;color:#1f2937;line-height:1.55">';
          pickHtml += '<div style="font-weight:700;color:#2f5d8a;margin-bottom:2px">操作建议 · ' + esc(a.style) + '</div>';
          pickHtml += '<div style="color:#555">' + esc(a.posTxt) + '</div>';
          pickHtml += '<div style="margin:1px 0 3px">' + rvPriceTagHtml(a, rvPriceOf(st), rvSrcOf(st)) + '</div>';
          pickHtml += '<div>买入：<b>' + esc(a.buy) + '</b></div>';
          pickHtml += '<div>止损：<b style="color:#137333">' + a.stop.toFixed(2) + '</b>　止盈：<b style="color:#b3261e">' +
                      a.tp1.toFixed(2) + '</b>' + (a.tp2 ? ' → <b style="color:#b3261e">' + a.tp2.toFixed(2) + '</b>' : '') + '</div>';
          pickHtml += '<div>周期：<b>' + esc(a.cycle) + '</b></div>';
          pickHtml += '<div>仓位：<b>' + esc(a.size) + '</b></div>';
          if (st.nn && st.nn.ok) {
            pickHtml += '<div>公式：<b style="color:' + st.nn.color + '">' + esc(st.nn.grade) + '</b> ｜ ' +
              esc(st.nn.buyHits.concat(st.nn.sellHits).join('/') || '无买卖点') +
              (st.nn.macd.bottomRecent ? ' ｜ 底背' + st.nn.macd.bottomDivAge + '根' : '') +
              (st.nn.t.add.hit ? ' ｜ T加' + st.nn.t.add.age + '根' : '') + '</div>';
          }
          pickHtml += '<div style="color:#555;margin-top:2px">做法：' + esc(a.act) + '</div>';
          pickHtml += '<div style="color:#6b7078;font-size:10px;margin-top:2px">' + esc(a.box) + '</div>';
          pickHtml += '</div>';
          pickHtml += rvMultHtml(st.adv && st.adv.mult);
          pickHtml += rvT0Html(st.t0, st.code, rvPriceOf(st), rvSrcOf(st));
        } else {
          pickHtml += '<div style="margin-top:4px;font-size:11px;color:#6b7078">结构数据未取到，暂无操作建议</div>';
        }
        if (st.chart) pickHtml += st.chart;
        pickHtml += '<div style="margin-top:5px"><span class="chip" data-tkbuy="' + st.code + '" data-name="' +
                    esc(st.name) + '" data-price="' + (rvPriceOf(st) ? rvPriceOf(st).toFixed(2) : (a && a.entry ? a.entry : "")) +
                    '" data-stop="' + (a && a.stop ? a.stop : "") +
                    '" style="cursor:pointer;background:#e8f5e9;color:#2e7d32;border:1px solid #c8e6c9;border-radius:4px;padding:3px 9px;font-size:10.5px;font-weight:600">加入持仓</span></div>';
        pickHtml += '</div>';
      });
    }
    pickHtml += '</div>';
  });

  $("rvHotOut").innerHTML = sectorHtml;
  if (withStocks) {
    /* 子 Agent 选股报告：板块榜 + 每只候选的涨幅/理由/点位。筛选规则和点位顺序可被独立复算。 */
    try {
      pickHtml += SUBAGENT.panelSelect({
        ranked: ranked, picksBySector: picksBySector, withStocks: true, limit: 8,
        priceOf: rvPriceOf, sectorsTotal: (sectorList && sectorList.length) ? sectorList.length : (ranked || []).length
      });
    } catch (e) { console.error("subagent select", e); }
    $("rvPickOut").innerHTML = pickHtml;
    rvBindAna($("rvPickOut"));   
    rvFillSectors($("rvPickOut"));
    // 「加入持仓」：把代码/名称/建议买入价/止损一键填进交易登记，省得手抄
    var btns = $("rvPickOut").querySelectorAll("[data-tkbuy]");
    for (var i2 = 0; i2 < btns.length; i2++) {
      btns[i2].onclick = function(){
        $("rvTdCode").value = this.getAttribute("data-tkbuy");
        $("rvTdName").value = this.getAttribute("data-name");
        var pv = this.getAttribute("data-price");
        if (pv) $("rvTdPrice").value = pv;
        var sv = this.getAttribute("data-stop");
        if (sv) $("rvTdStop").value = sv;
        $("rvTdDate").value = agLocalStamp();
        $("rvTdQty").value = $("rvTdQty").value || "1000";
        // 选股页与持仓页是两块，必须先切到持仓页，否则滚动看不到表单
        var tab = document.querySelector('.mt[data-view="trade"]');
        if (tab) tab.click();
        setTimeout(function(){
          $("rvTdPrice").focus();
          $("rvTdPrice").scrollIntoView({block:"center"});
        }, 120);
      };
    }
  }
}

function rvHotFinish(cnt, advN, allN, shownN, t0){
  var hint = $("rvHotHint");
  hint.style.color = cnt ? "#137333" : "#8a5200";
  hint.textContent = "已扫描 " + allN + " 个板块，筛出 " + shownN + " 个热门方向、共 " + cnt +
    " 只候选（其中 " + advN + " 只给出结构操作建议），用时 " +
    ((Date.now() - t0) / 1000).toFixed(1) + "s。" +
    (cnt ? "理由与建议均由板块/个股实时字段 + 日线结构算出。" : "本次没有满足条件的个股（多为普涨或资金流出）。");
  $("rvHotScan").disabled = false; $("rvHotOnly").disabled = false;
}

function rvHotScan(withStocks){
  var hint = $("rvHotHint");
  if ($("rvHotScan").disabled) return;
  if (!licConsume("scan_run","选股扫描")) return;
  $("rvHotScan").disabled = true; $("rvHotOnly").disabled = true;
  hint.style.color = "#6b7078";
  hint.textContent = withStocks ? "正在扫描板块榜、拉成分股、算结构…" : "正在拉取板块榜…";
  var t0 = Date.now();

  Promise.all([rvEastClist(rvSectorQuery(80)),
               rvZtPoolFetch(4).catch(function(){ return null; })])
  .then(function(tt){
    var pool = (tt[1] && tt[1].raw) ? tt[1].raw : [];
    var poolTotal = (tt[1] && tt[1].total) || 0;
    var diff = rvParseClist(tt[0]);
    if (!diff || !diff.length) {
      // 东财不可达 → 换新浪行业板块（成分股齐全，个股推荐也能跑）
      return rvScanViaSina(withStocks, pool, t0).then(function(ok){
        if (ok) return;
        // 两级都失败才退到涨停池聚合，只出板块榜
        rvHotByZtPool(pool, pool.length ? "东财板块与新浪板块接口本次都不可达" : "东财板块与新浪板块均无响应，且涨停池没有样本");
        hint.style.color = "#8a5200";
        hint.innerHTML = '板块榜已用<b>涨停池行业分布</b>兜底（' + pool.length + ' 只涨停样本' +
          (RV_ZT_FALLBACK ? '，取自 ' + rvZtDateLabel() + ' 收盘' : '') + ' / ' +
          ((Date.now() - t0) / 1000).toFixed(1) + 's）。个股推荐需要板块成分接口，本次东财与新浪都没返回。';
        $("rvHotScan").disabled = false; $("rvHotOnly").disabled = false;
      });
    }
    var all = rvParseSectors(diff);
    all.forEach(function(sc){ sc.zt = rvCountZtBySector(pool, sc.name); });

    // 剔掉微型板块：上涨家数 <15 的板块往往只有个位数成分股，一两只票拉出来的涨幅没有代表性。
    // 同时要求主力净流入为正，否则"资金集中"的说法跟数据自相矛盾。
    var big = all.filter(function(sc){ return sc.upCount >= 15 && sc.flow > 0; });
    if (!big.length) big = all.filter(function(sc){ return sc.upCount >= 15; });
    if (!big.length) big = all;
    all = big;
    all.sort(function(a,b){ return rvSectorScore(b) - rvSectorScore(a); });

    if (!withStocks) {
      rvRenderHot(all.slice(0, 5), {}, false);
      rvHotSave(all.slice(0, 5), {}, false);
      hint.style.color = "#137333";
      RV_HOT_SRC = "east";
      hint.textContent = "板块榜已更新（数据源：东财，共 " + all.length + " 个，涨停家数取自涨停池 " +
        pool.length + " 只样本），用时 " + ((Date.now()-t0)/1000).toFixed(1) + "s。" +
        "点「扫描热门板块 + 选股」看个股与操作建议。";
      $("rvHotScan").disabled = false; $("rvHotOnly").disabled = false;
      return;
    }

    var top = all.slice(0, LICX.cap("scan_sector"));
    var ps = top.map(function(sc){
      return fetchKlinePromise(rvBoardUrl(sc.code, 40)).then(function(t2){
        var d2 = rvParseClist(t2);
        return { sc: sc, list: d2 ? rvParseBoardStocks(d2, sc) : [] };
      }).catch(function(){ return { sc: sc, list: [] }; });
    });

    return Promise.all(ps).then(function(res){
      var picksBy = {}, shown = [], seen = {};
      res.forEach(function(r){
        if (shown.length >= LICX.cap("scan_pick")) return;
        if (!r.list.length) return;            // 成分股没取到就跳过，不留空位
        var picks = rvPickStocks(r.list, "east").filter(function(st){
          if (seen[st.code]) return false;     // 同一只票可能同属"通信"与"通信设备"，跨板块去重
          seen[st.code] = true;
          return true;
        });
        if (!picks.length) return;
        shown.push(r.sc);
        picks.forEach(function(st){
          st.prg = (st.chg >= 0 ? "+" : "") + st.chg.toFixed(2) + "%";
          var bits = [];
          var ztTxt = r.sc.zt ? "板块内 " + r.sc.zt + " 家涨停、" : "板块内暂无涨停股、";
          var flowTxt = r.sc.flow > 0
            ? "主力净流入 " + rvFmtYi(r.sc.flow) + " 亿，资金在流入"
            : "主力净流出 " + rvFmtYi(Math.abs(r.sc.flow)) + " 亿，只是价格在涨";
          bits.push("所属【" + r.sc.name + "】今日 +" + r.sc.chg.toFixed(2) + "%，" + ztTxt + flowTxt);
          bits.push("该股 " + st.prg + " 未封板，仍有参与空间；" +
            (st.flow > 0 ? "主力净流入 " + rvFmtYi(st.flow) + " 亿"
                         : "主力净流出 " + rvFmtYi(Math.abs(st.flow)) + " 亿，需谨慎"));
          if (isFinite(st.turn)) bits.push("换手 " + st.turn.toFixed(2) + "%" +
            (st.turn > 15 ? "，偏高需注意分歧" : "，未过热"));
          if (isFinite(st.vr)) bits.push("量比 " + st.vr.toFixed(2));
          st.reason = bits.join("；") + "。";
        });
        picksBy[r.sc.code] = picks;
      });

      // 所有候选都算一遍日线结构；4 路一批，避免并发打满被接口限流
      var advTargets = [];
      shown.forEach(function(sc){
        var p = picksBy[sc.code];
        if (p) p.forEach(function(st){ advTargets.push(st); });
      });

      var runBatch = function(idx){
        if (idx >= advTargets.length) return Promise.resolve();
        var chunk = advTargets.slice(idx, idx + 4);
        return Promise.all(chunk.map(function(st){
          return rvStructOf(st.code).then(function(r){
            var rr = r ? rvRebaseStruct(r, rvPriceOf(st), rvSrcOf(st)) : null;
            st.adv = rr ? rvAdviseFromStruct(rr.plan, rr) : null;
            st.rr = rr;   /* v1.60.413：同上，东财口径也要留结构结果 */
            st.t0 = rr ? rvT0FromPlan(rr, rvPriceOf(st), rr.niuniu) : null;
            st.nn = rr ? (rr.niuniu || null) : null;
            if (r) {
              st.chart = rvMiniChart(r, rvPriceOf(st));
              if (isFinite(r.price) && r.price > 0) st.chartClose = r.price;
            }
          });
        })).then(function(){ return runBatch(idx + 4); });
      };

      /* v1.60.4：先补实时价再算结构建议——顺序反了的话 adv 只能拿收盘价算区间，
         页面上却显示实时价，两者对不上（原来就是这个顺序，选股建议的「距买入 x%」一直在错）。 */
      return rvFillMissingPrices(advTargets).then(function(){
        return runBatch(0);
      }).then(function(){
        /* v1.60.413：东财口径同样先落库再渲染（原因见新浪分支同名注释） */
        /* v1.60.417：买点筛选在建库之前生效（东财口径同新浪口径） */
        var _kf = rvPickKindApply(advTargets);
        advTargets = _kf.keep;
        var _added = 0, _n0 = advTargets.length;
        try { _added = rvScanPushPick(advTargets, "热门板块扫描（东财口径）"); } catch (e) { _added = 0; }
        try { rvRenderHot(shown, picksBy, true, all.slice(0, 5)); } catch (e) {}
        try { rvHotSave(shown, picksBy, true); } catch (e) {}
        var cnt = Object.keys(picksBy).reduce(function(a,k){ return a + picksBy[k].length; }, 0);
        var advN = advTargets.filter(function(x){ return !!x.adv; }).length;
        rvHotFinish(cnt, advN, all.length, shown.length, t0);
        hint.innerHTML += '<br><b style="color:' + (_added ? '#137333' : '#b3261e') + '">已写入「选股筛选记录」' +
          _added + ' 条</b>（本次候选 ' + _n0 + ' 只；含类一买/类三买/盘整背驰买点补录）' +
          (_kf.kinds.length ? ('<br>买点筛选：<b>「' + _kf.kinds.join('、') + '」</b>，剔除 ' + _kf.drop + ' 只（无该类买点或无结构位）') : '');
      });
    });
  }).catch(function(e){
    hint.style.color = "#b3261e";
    var msg = String((e && e.message) || e);
    var fb = false;
    try {
      // 兜底：任何失败都尝试用最近的联网涨停池生成榜单，至少让用户看到当日真实行业分布
      if (RV_NET_ZT && RV_NET_ZT.pool && RV_NET_ZT.pool.length) fb = rvHotByZtPool(RV_NET_ZT.pool, msg);
    } catch(e2) {}
    hint.textContent = (fb ? "板块榜已用涨停池兜底；" : "扫描失败：") + msg + "（可稍后重试）";
    $("rvHotScan").disabled = false; $("rvHotOnly").disabled = false;
  });
}

function rvPoolRefresh(silent, cb){
  var btn = $("rvUniNet"), hint = $("rvUniNetHint");
  if (btn) btn.disabled = true;
  if (hint && !silent) { hint.style.color = "#6b7078"; hint.textContent = "拉取涨幅榜（新浪 A 股 100 只）…"; }
  var peMax = rvNum("fPe", 60), pbMax = rvNum("fPb", 10), nmcMin = rvNum("fNmc", 50), amtMin = rvNum("fAmt", 3);
  sinaRank(100, "changepercent", function(list){
    if (btn) btn.disabled = false;
    if (!list.length){
      if (hint) { hint.style.color = "#b3261e"; hint.textContent = "涨幅榜拉取失败（接口无返回），标的池保持原样"; }
      if (cb) cb(false);
      return;
    }
    var dropped = { zt:0, pe:0, pb:0, nmc:0, amt:0 };
    var pass = list.filter(function(x){
      if (!isFinite(x.price) || x.price <= 0) return false;
      if (x.pct >= 9.7){ dropped.zt++; return false; }                 // 已涨停的不适合做次日复盘标的
      if (x.pe > 0 && peMax > 0 && x.pe > peMax){ dropped.pe++; return false; }
      if (x.pb > 0 && pbMax > 0 && x.pb > pbMax){ dropped.pb++; return false; }
      if (nmcMin > 0 && isFinite(x.nmc) && x.nmc < nmcMin){ dropped.nmc++; return false; }
      if (amtMin > 0 && isFinite(x.amt) && x.amt < amtMin){ dropped.amt++; return false; }
      return true;
    }).slice(0, LICX.cap("review_pool"));
    if (!pass.length){
      if (hint) { hint.style.color = "#b3261e"; hint.textContent = "基本面过滤后 0 只通过（PE/PB/市值/成交额门槛太严），标的池未变"; }
      if (cb) cb(false);
      return;
    }
    RV_UNIVERSE = pass.map(function(x){
      return {
        code: x.code, name: x.name, dir: rvPoolDir(x.code),
        entry: +x.price.toFixed(2), stop: +(x.price * 0.94).toFixed(2), target: +(x.price * 1.08).toFixed(2),
        note: "", pe: x.pe, pb: x.pb, nmc: x.nmc, tr: x.tr, amt: x.amt, pct: x.pct, price: x.price,
        byStruct: false, spark: null
      };
    });
    RV_POOL_TS = Date.now();
    RV_POOL_SRC = "联网涨幅榜（新浪，11-12 " + new Date().toTimeString().slice(0,5) + "）";
    rvSaveUni(); rvRenderUni();
    if (typeof rvSel === "function") rvSel();
    if (hint){
      hint.style.color = "#137333";
      hint.innerHTML = "标的池已换成本次联网涨幅榜：" + RV_UNIVERSE.length + " 只（过滤掉 涨停 " + dropped.zt +
        " / PE " + dropped.pe + " / PB " + dropped.pb + " / 市值 " + dropped.nmc + " / 成交额 " + dropped.amt + "）" +
        '<br>清单：' + RV_UNIVERSE.map(function(u){ return esc(u.name) + "(" + u.code + ")"; }).join("、") +
        '<br>这些是"从全市场涨幅榜里按基本面筛出来的候选"，点位仍是估算，点「按缠论结构重建点位」用真实日线重算。';
    }
    if (cb) cb(true);
  });
}

function rvPoolDir(code){
  if (RV_NET_ZT && RV_NET_ZT.pool){
    for (var i = 0; i < RV_NET_ZT.pool.length; i++){
      if (RV_NET_ZT.pool[i].code === code) return RV_NET_ZT.pool[i].dir || "涨停池";
    }
  }
  return "涨幅榜";
}

function rvTagsBuild(zt){
  var box = $("rvTags");
  if (!box || !zt || !zt.byInd || !zt.byInd.length) return;
  var keep = {};
  box.querySelectorAll(".chip.on").forEach(function(c){ keep[c.getAttribute("data-t")] = true; });
  var sv = null;
  try { sv = JSON.parse(nvGet(RV_PANEL_KEY) || "null"); } catch(e){ sv = null; }
  if (sv && sv.tags) Object.keys(sv.tags).forEach(function(k){ if (sv.tags[k]) keep[k] = true; });
  var list = zt.byInd.slice(0, 8);
  var h = "";
  list.forEach(function(x){
    var on = keep[x.dir] ? " on" : "";
    h += '<span class="chip' + on + '" data-t="' + esc(x.dir) + '">' + esc(x.dir) + ' ' + x.n + '家</span>';
  });
  box.innerHTML = h;
  box.querySelectorAll(".chip").forEach(function(c){
    c.onclick = function(){ c.classList.toggle("on"); rvPanelSave(); };
  });
  rvPanelSave(true);
}

function rvNetDir(dir){
  if (!RV_DIRS_NET) return null;
  for (var i = 0; i < RV_DIRS_NET.length; i++) if (RV_DIRS_NET[i].dir === dir) return RV_DIRS_NET[i];
  return null;
}

function rvSparkSvg(u){
  var s = u && u.spark;
  if (!s || !s.c || s.c.length < 20) return "";
  var c = s.c, n = c.length, W = 320, H = 92;
  var lo = Math.min.apply(null, c), hi = Math.max.apply(null, c);
  if (isFinite(s.zd)) lo = Math.min(lo, s.zd);
  if (isFinite(s.zg)) hi = Math.max(hi, s.zg);
  var pad = (hi - lo) * 0.08 || 0.01; lo -= pad; hi += pad;
  function X(i){ return 3 + i / (n - 1) * (W - 6); }
  function Y(v){ return H - 5 - (v - lo) / (hi - lo) * (H - 10); }
  var pts = c.map(function(v, i){ return X(i).toFixed(1) + "," + Y(v).toFixed(1); }).join(" ");
  var h = '<svg width="100%" viewBox="0 0 ' + W + ' ' + H + '" style="display:block;max-width:100%;height:auto;margin:5px 0">';
  if (isFinite(s.zg)) h += '<line x1="3" y1="' + Y(s.zg).toFixed(1) + '" x2="' + (W-3) + '" y2="' + Y(s.zg).toFixed(1) + '" stroke="#e0a0a0" stroke-width="1" stroke-dasharray="4,3"/>' +
    '<text x="' + (W-4) + '" y="' + (Y(s.zg) - 2).toFixed(1) + '" font-size="9" fill="#b3261e" text-anchor="end">ZG ' + s.zg.toFixed(2) + '</text>';
  if (isFinite(s.zd)) h += '<line x1="3" y1="' + Y(s.zd).toFixed(1) + '" x2="' + (W-3) + '" y2="' + Y(s.zd).toFixed(1) + '" stroke="#7cb342" stroke-width="1" stroke-dasharray="4,3"/>' +
    '<text x="' + (W-4) + '" y="' + (Y(s.zd) + 10).toFixed(1) + '" font-size="9" fill="#2e7d32" text-anchor="end">ZD ' + s.zd.toFixed(2) + '</text>';
  h += '<polyline points="' + pts + '" fill="none" stroke="#8e0000" stroke-width="1.3" stroke-linejoin="round"/>';
  h += '<circle cx="' + X(n-1).toFixed(1) + '" cy="' + Y(c[n-1]).toFixed(1) + '" r="2.6" fill="#8e0000"/>';
  h += '</svg>';
  return h;
}

function rvSigVerifyAll(){
  var btn = $("rvSigVerify");
  var l = rvLoad(), pend = l.filter(function(s){ return s.status !== "win" && s.status !== "lose"; });
  if (!pend.length){ toastMsg("没有待验证的信号：先把结论「登记信号」（分析页或本页上半部），登记过的才会按真实日线回算"); return; }
  btn.disabled = true;
  var i = 0, res = { win: 0, lose: 0, open: 0, fail: 0 };
  function step(){
    if (i >= pend.length){
      rvSave(l); rvRenderSigs(); rvRenderRules(); agRenderMem();
      btn.disabled = false;
      btn.textContent = "联网校验完成：命中 " + res.win + " / 未命中 " + res.lose + " / 仍未触发 " + res.open + (res.fail ? " / 取数失败 " + res.fail : "");
      return;
    }
    var s = pend[i];
    btn.textContent = "联网校验 " + (i + 1) + "/" + pend.length + "：" + s.code + "…";
    agVerifyOne(s, function(o){
      if (o.res){
        s.status = o.res.status; s.exit = o.res.price; s.exitDate = o.res.date;
        s.verifyDate = o.res.date; s.verifyPrice = o.res.price; s.verifyHow = o.res.how;
        s.pnl = o.res.pnl; s.verified = agLocalStamp();
        res[o.res.status]++;
      } else if (o.skip){
        s.verified = agLocalStamp(); res.open++;
      } else {
        res.fail++; s.verifyErr = o.err || "取数失败";
      }
      i++; rvSave(l); setTimeout(step, 120);
    });
  }
  step();
}

function rvRebuildUni(){
  var btn = $("rvRebuild"), hint = $("rvNetHint");
  if (btn.disabled) return;
  btn.disabled = true;
  var label0 = btn.textContent;
  btn.textContent = "结构计算中 0/" + RV_UNIVERSE.length + "…";
  hint.style.color = "#6b7078";
  hint.textContent = "正在取数：0/" + RV_UNIVERSE.length + " 只…";
  var pending = RV_UNIVERSE.slice();
  var ok = 0, fail = 0, failNames = [], finished = 0;

  function tick(){
    finished++;
    btn.textContent = "结构计算中 " + finished + "/" + pending.length + "…";
    hint.textContent = "正在取数：" + finished + "/" + pending.length + " 只（成功 " + ok + "，失败 " + fail + "）";
  }
  function finish(){
    btn.disabled = false;
    btn.textContent = label0;
    /* v1.60.413：落库提到渲染之前。rvSaveUni() 写的是整套标的库（含结构图），本地存储一满就抛错，
       排在它后面的落库会被静默跳过——页面显示「重建完成 10/10」，记录列表却一条没有。 */
    var _added = 0;
    try {
      /* v1.60.409：复盘命中一律落库——v408 及以前只推 byStruct && adv 的票，
         取数失败/无中枢的标的会被静默丢掉，表现出来就是「跑完复盘，记录列表一条没有」。 */
      _added = rvScanPush("复盘", RV_UNIVERSE.filter(function(u){ return u && u.code; }).map(function(u){
        var a = u.adv;
        if (!a) {
          return { code: u.code, name: u.name, price: (isFinite(u.price) ? u.price : null),
                   priceSrc: u.priceSrc || "", watch: true,
                   basis: "结构未重建（" + (u.err || (u.byStruct ? "无操作建议" : "取数/中枢失败")) + "）· 仅标的库入选",
                   src: "复盘标的库重建" };
        }
        if (a.noBuy) {
          return { code: u.code, name: u.name, price: u.price, priceSrc: u.priceSrc || "最新收盘", watch: true,
                   basis: "结构计划 · " + a.style + " · " + (u.pivotSrc || "") + " · " + (a.bandWhy || "中枢下方不建仓"),
                   src: "复盘标的库重建" };
        }
        var bLo = isFinite(a.bandLo) ? a.bandLo : null, bHi = isFinite(a.bandHi) ? a.bandHi : null;
        return { code: u.code, name: u.name, price: u.price, priceSrc: u.priceSrc || "最新收盘",
                 buy: (bLo !== null ? bLo : (isFinite(a.entry) ? a.entry : u.price)),
                 buyLo: bLo, buyHi: bHi,
                 buyText: (bLo !== null && bHi !== null) ? (bLo.toFixed(2) + "~" + bHi.toFixed(2)) : "",
                 buyWhy: a.bandWhy || "",
                 stop: a.stop, tp: a.tp1,
                 basis: "结构计划 · " + a.style + " · " + (u.pivotSrc || "") + (a.bandWhy ? " · " + a.bandWhy : ""),
                 src: "复盘标的库重建" };
      }));
    } catch(e){}
    try { rvSaveUni(); } catch(e) {}
    try { rvRenderUni(); } catch(e) {}
    if (typeof rvSel === "function") rvSel();
    var okAll = RV_UNIVERSE.filter(function(u){ return u.byStruct; }).length;
    hint.style.color = okAll === RV_UNIVERSE.length ? "#137333" : (okAll ? "#8a5200" : "#b3261e");
    hint.innerHTML = "结构点重建完成：" + okAll + "/" + RV_UNIVERSE.length + " 只已按中枢重算，并在每只下方生成了日线结构图" +
      (failNames.length ? '；取数失败 ' + failNames.length + ' 只（' + failNames.join("、") + '），可再点一次重试' : "") +
      '<br>本次 ' + RV_UNIVERSE.length + ' 只<b>全部写入「复盘筛选记录」</b>' + (failNames.length ? '，没重建出来的标「无结构位」，价格照留' : '') + '。' +
      '<br><b style="color:' + (_added ? '#137333' : '#b3261e') + '">本地落库回执：实际写入 ' + _added + ' 条</b>' +
      (_added === RV_UNIVERSE.length ? '（与标的库一致）' : '（与标的库不一致＝本地存储写入失败，去「更多 → 清理缓存」后可重试）') + '。' +
      '<br>触发价=中枢下沿或上沿、止损=中枢外沿再让 15% 振幅、目标=中枢另一侧（上方票额外放宽半档）。' +
      '<br>标的库来源：' + (RV_POOL_SRC || '内置预设 10 只（未联网刷新）');
    try { hint.scrollIntoView({ behavior: "smooth", block: "center" }); } catch(e) {}
  }
  if (!pending.length) { finish(); return; }

  // 十只并发：以前是一只接一只串行，网络稍慢就十几秒没任何变化，看起来像"点了没反应"。
  var left = pending.length;
  pending.forEach(function(u){
    var settled = false;
    var timer = setTimeout(function(){
      if (settled) return; settled = true;
      fail++; failNames.push(u.name); u.err = "取数超时"; u.byStruct = false; u.adv = null; tick(); if (--left === 0) finish();
    }, 12000);
    fetchKlinePromise(klineUrl(u.code, 240, 320)).then(function(text){
      if (settled) return;
      settled = true; clearTimeout(timer);
      try {
        var csv = parseKline(text, u.code, 240);
        var kl = loadKlines(csv);
        if (kl.length < 30) throw new Error("K线不足");
        var d = attachVolumeVerdict(analyze(kl, { stock: u.name, code: u.code, level: "日线" }), kl);
        u.nn = niuniuCore(kl, d.pens || [], { pivots: chanPivotsForKind(d), upper: chanUpperOf(d) });
        /* v1.60.61：这里原来直接取 d.pivots（笔中枢），与页面上「本级别·线段中枢」不是同一座：
           601398 日线笔中枢末座 [7.85,8.12]、段中枢 [6.86,7.68]，两套 ZG/ZD 不同 → 点位全不同。 */
        var moU = mainPivotOf(d);
        if (!moU) throw new Error("无中枢");
        var box = moU.box, boxSrcU = moU.src;
        var lastPrice = kl[kl.length - 1].close;
        /* v1.60.4：复盘标的的「现价」也必须是查到的价，不是最后一根收盘。
           rvSpotOf 先看本轮分析快照，再看复盘刷新出来的批量报价；都没有才回落收盘并标出。 */
        var spotP = rvSpotOf(u.code);
        var livePrice = (spotP !== null) ? spotP : lastPrice;
        var priceSrc = (spotP !== null) ? rvMktLabel() : "最新收盘";
        var p = rvPlanFromBox(box, livePrice);
        if (!p) throw new Error("中枢字段不全");
        p.box += " ｜ " + boxSrcU;
        u.pivotSrc = boxSrcU;
        u.entry = p.entry; u.stop = p.stop; u.target = p.target;
        u.byStruct = true;
        u.stale = !!p.stale;
        var cl = kl.map(function(b){ return b.close; });
        u.price = livePrice;
        u.priceSrc = priceSrc;
        u.ma5  = cl.slice(-5).reduce(function(a,b){ return a+b; }, 0) / Math.min(5, cl.length);
        u.ma20 = cl.slice(-20).reduce(function(a,b){ return a+b; }, 0) / Math.min(20, cl.length);
        u.spark = { c: cl.slice(-120), zg: box.ZG, zd: box.ZD,
                    gg: isFinite(box.GG) ? box.GG : null, dd: isFinite(box.DD) ? box.DD : null, n: kl.length };
        // v1.56.4：复盘标的也给操作建议，口径与选股页「热门个股推荐」完全同一函数
        u.adv = rvAdviseFromStruct(p, { price: livePrice, priceSrc: priceSrc, kl: kl, cands: (d.buy_sell_candidates || []),
                                         struct: (d.structure || {}), ma5: u.ma5, recChain: (d.rec_chain || null) });
        u.t0 = rvT0FromPlan({ plan: p, price: livePrice, kl: kl,
                              cands: (d.buy_sell_candidates || []), struct: (d.structure || {}),
                              ma5: u.ma5 }, livePrice);
        u.note = p.box + "；" + p.where + "；现价 " + livePrice.toFixed(2) + "（" + priceSrc + "）" +
                 "；MA5 " + u.ma5.toFixed(2) + "（" + ((livePrice/u.ma5-1)*100).toFixed(1) + "%）" +
                 "；MA20 " + u.ma20.toFixed(2) + "（" + ((livePrice/u.ma20-1)*100).toFixed(1) + "%）";
        ok++;
      } catch(e) { fail++; failNames.push(u.name); u.err = (e && e.message) || "结构计算失败"; u.byStruct = false; u.adv = null; }
      tick();
      if (--left === 0) finish();
    }).catch(function(){
      if (settled) return;
      settled = true; clearTimeout(timer);
      fail++; failNames.push(u.name); u.err = "取数失败"; u.byStruct = false; u.adv = null; tick();
      if (--left === 0) finish();
    });
  });
}

function rvRenderUni(){
  var h = "";
  if (RV_LIVE_TS) {
    h += '<div style="font-size:11px;color:#6b7078;margin-bottom:5px;line-height:1.6">' +
         '现价与涨跌来自 ' + rvStamp(RV_LIVE_TS) + '（' + rvAgo(RV_LIVE_TS) + '）那次联网刷新' +
         (RV_LIVE_STALE ? '，本次启动是沿用上次结果，点上方「联网刷新盘面数据」更新' : '') + '。</div>';
  }
  RV_UNIVERSE.forEach(function(u){
    var q = RV_LIVE_QUOTE[u.code];
    h += '<div style="padding:4px 0;border-bottom:1px dashed #eee">';
    h += '<b>' + esc(u.name) + '</b> ' + u.code + ' <span class="chip' + (u.avoid ? '' : ' on') + '">' + esc(u.dir) + '</span>';
    /* v1.60.247：标的池每行同样标板块并给「分析 ›」；板块先查缓存，缺的后台补取 */
    h += rvSecChipHtml(u.code) + rvAnaLinkHtml(u.code, "日线");
    if (u.avoid) h += '<span class="chip" style="background:#ffebee;color:#c62828">回避</span>';
    if (u.stale) h += '<span class="chip" style="background:#fff3e0;color:#b34700">中枢失效·仅参考</span>';
    if (u.nn && u.nn.ok && (u.nn.bias !== '中性' || u.nn.grade.indexOf('观察') >= 0)) {
      h += '<span class="chip" style="background:' + u.nn.color + ';color:#fff">公式 ' + esc(u.nn.grade) + '</span>';
    }
    if (isFinite(u.ma5) && isFinite(u.ma20) && isFinite(u.price)) {
      var bull = u.ma5 > u.ma20 && u.price > u.ma5;
      h += '<span class="chip" style="background:' + (bull ? "#e8f5e9" : "#f5f5f5") + ';color:' + (bull ? "#2e7d32" : "#777") + '">' + (bull ? "均线多头" : "均线未修复") + '</span>';
    }
    // 联网刷新后追加实时价与相对触发价的距离，让"点位"能对着当前价格看，而不是对着一个旧数字
    if (q && isFinite(q.price)) {
      var pc = q.pct >= 0 ? "#b3261e" : "#137333";
      h += ' <span style="font-size:12px;font-weight:700;color:' + pc + '">' + q.price.toFixed(2) +
           '（' + (q.pct >= 0 ? "+" : "") + q.pct.toFixed(2) + '%）</span>';
      var gap = (q.price - u.entry) / u.entry * 100;
      h += '<span style="font-size:11px;color:#6b7078"> 距触发价 ' + (gap >= 0 ? "+" : "") + gap.toFixed(2) + '%</span>';
    }
    var noteTxt = u.note ? esc(u.note) : '结构数据未刷新，点下方「按缠论结构重建点位」按实时日线生成';
    h += '<br><span style="color:#777;font-size:11px">触发 ' + u.entry + ' / 止损 ' + u.stop + ' / 目标 ' + u.target + ' — ' + noteTxt + '</span>';
    // 基本面字段来自联网涨幅榜（PE/PB/流通市值/换手/成交额），不再只显示一个技术点位
    var f = [];
    if (isFinite(u.pe) && u.pe > 0) f.push("PE " + u.pe.toFixed(1));
    if (isFinite(u.pb) && u.pb > 0) f.push("PB " + u.pb.toFixed(2));
    if (isFinite(u.nmc)) f.push("流通 " + u.nmc.toFixed(0) + "亿");
    if (isFinite(u.tr)) f.push("换手 " + u.tr.toFixed(2) + "%");
    if (isFinite(u.amt)) f.push("成交 " + u.amt.toFixed(1) + "亿");
    if (isFinite(u.pct)) f.push("当日 " + (u.pct >= 0 ? "+" : "") + u.pct.toFixed(2) + "%");
    if (f.length) h += '<br><span style="color:#6b7078;font-size:10px">基本面（联网涨幅榜）：' + f.join(" · ") + '</span>';
    if (u.adv) {
      var a = u.adv;
      h += '<div style="margin:6px 0 2px;padding:7px 9px;background:#f3f6fb;border-left:3px solid #2f5d8a;border-radius:4px;font-size:11px;color:#1f2937;line-height:1.6">';
      h += '<div style="font-weight:700;color:#2f5d8a;margin-bottom:2px">操作建议 · ' + esc(a.style) + '</div>';
      h += '<div style="color:#555">' + esc(a.posTxt) + '</div>';
      h += '<div style="margin:1px 0 3px">' + rvPriceTagHtml(a, u.price, u.priceSrc || rvSrcOf(u)) + '</div>';
      h += '<div>买入：<b>' + esc(a.buy) + '</b></div>';
      h += '<div>止损：<b style="color:#137333">' + a.stop.toFixed(2) + '</b>　止盈：<b style="color:#b3261e">' +
           a.tp1.toFixed(2) + '</b>' + (a.tp2 ? ' → <b style="color:#b3261e">' + a.tp2.toFixed(2) + '</b>' : '') + '</div>';
      h += '<div>周期：<b>' + esc(a.cycle) + '</b>　仓位：<b>' + esc(a.size) + '</b></div>';
      if (u.nn && u.nn.ok) {
        h += '<div>公式：<b style="color:' + u.nn.color + '">' + esc(u.nn.grade) + '</b> ｜ ' +
          esc(u.nn.buyHits.concat(u.nn.sellHits).join('/') || '无买卖点') +
          (u.nn.macd.bottomRecent ? ' ｜ 底背' + u.nn.macd.bottomDivAge + '根' : '') +
          (u.nn.t.add.hit ? ' ｜ T加' + u.nn.t.add.age + '根' : '') + '</div>';
      }
      h += '<div style="color:#555;margin-top:2px">做法：' + esc(a.act) + '</div>';
      h += '<div style="color:#6b7078;font-size:10px;margin-top:2px">' + esc(a.box) + '</div>';
      h += '</div>';
      h += rvMultHtml(u.adv && u.adv.mult);
      h += rvT0Html(u.t0, u.code, u.price, u.priceSrc || rvSrcOf(u));
      h += '<div style="margin:4px 0 2px"><span class="chip" data-uni-buy="' + u.code + '" data-name="' + esc(u.name) +
           '" data-price="' + (isFinite(a.entry) ? a.entry : (isFinite(u.price) ? u.price : "")) +
           '" data-stop="' + (a.stop || "") +
           '" style="cursor:pointer;background:#e8f5e9;color:#2e7d32;border:1px solid #c8e6c9;border-radius:4px;padding:3px 9px;font-size:10.5px;font-weight:600">加入持仓</span></div>';
    } else {
      h += '<div style="margin:4px 0 2px;font-size:10px;color:#6b7078">点「按缠论结构重建点位」后这里会给出买入区间/止损/止盈与仓位（与选股页同一套口径）</div>';
    }
    var svg = rvSparkSvg(u);
    if (svg) {
      h += svg + '<div style="font-size:10px;color:#6b7078">日线最近 ' + u.spark.c.length +
           ' 根收盘折线 · ZG/ZD 为缠论最近一个中枢上下沿 · 触发/止损/目标由中枢推导</div>';
    }
    h += '</div>';
  });
  $("rvUniTable").innerHTML = h;
  rvBindAna($("rvUniTable"));      
  rvFillSectors($("rvUniTable"));  /* 板块缓存缺失时逐只补取 f127，取不到保持「板块未取到」 */
  var bs = $("rvUniTable").querySelectorAll("[data-uni-buy]");
  for (var bi = 0; bi < bs.length; bi++) {
    bs[bi].onclick = function(){
      $("rvTdCode").value = this.getAttribute("data-uni-buy");
      $("rvTdName").value = this.getAttribute("data-name");
      var pv = this.getAttribute("data-price");
      if (pv) $("rvTdPrice").value = pv;
      var sv = this.getAttribute("data-stop");
      if (sv) $("rvTdStop").value = sv;
      $("rvTdDate").value = agLocalStamp();
      $("rvTdQty").value = $("rvTdQty").value || "1000";
      var tab = document.querySelector('.mt[data-view="trade"]');
      if (tab) tab.click();
      setTimeout(function(){
        $("rvTdPrice").focus();
        $("rvTdPrice").scrollIntoView({block:"center"});
      }, 120);
    };
  }
  rvRefreshReviewSummary();
}

/* ===== v1.60.678 复盘「明日观察清单」：把判断写成可判定的命题，次日用真实日线结算 =====
   来源：一份质量较高的大盘复盘范式（结论先行 + 先交代口径 + 主动点破易误读 + 分清「一致项/唯一例外」+
   末尾给带数值阈值的明日观察清单）。这里不抄它的文字与数字，只把它最硬的那件事做成能力：
   观察清单里的每条都是「指标 + 阈值 + 判据」的命题，附带同类历史命中率与样本量，次日收盘后用真实
   日线自动判命中/未中，累计命中率写回本机台账。

   历史概率表来自真实统计（tools/_v678_stat2.py）：
   上证 sh000001 + 深证 sz399001 日线（腾讯新复权接口，成交额取第 8 列放大换算为万元），
   2018-05-30 ~ 2026-12-25，2083 个交易日；n < 30 一律不给概率（表里没有的键就是样本不足）。
     E1 明日成交额 < 今日成交额        E2 明日收盘 > 今日收盘
     E3 明日最低 < 今日最低            E4 明日收盘 < 明日 5 日线
   量能口径：两市合计（上证+深证）优先；深市取不到时降级「上证单市」并把口径写进卡面，
   结算时口径与建单时不一致的那一条不判（宁可空着，也不拿两个口径硬比）。 */
var RV_FC_KEY = "chan_rv_fc_v1";
var RV_FC_STAT = "chan_rv_fc_stat_v1";
var RV_FC_TABLE = {
  src: "上证+深证日线 2018-05-30~2026-12-25，2083 个交易日",
  all:  { n: 2083, E1: 52.6, E2: 51.5, E3: 50.2, E4: 48.1 },
  vol:  { v10:  { n: 270,  E1: 41.9, E2: 46.7, E3: 66.7, E4: 66.7 },
          v20:  { n: 414,  E1: 45.7, E2: 47.1, E3: 60.6, E4: 64.5 },
          vmid: { n: 1128, E1: 53.4, E2: 52.8, E3: 48.8, E4: 46.9 },
          v80:  { n: 541,  E1: 56.2, E2: 52.1, E3: 45.1, E4: 38.1 } },
  ma:   { above:  { n: 1081, E1: 50.0, E2: 50.6, E3: 39.5, E4: 24.8 },
          below1: { n: 268,  E1: 64.9, E2: 48.9, E3: 73.1, E4: 75.0 },
          below2: { n: 734,  E1: 51.9, E2: 53.8, E3: 57.6, E4: 72.6 } },
  brk:  { yes: { n: 514,  E1: 65.2, E2: 55.3, E3: 71.0, E4: 82.3 },
          no:  { n: 1569, E1: 48.4, E2: 50.3, E3: 43.4, E4: 36.9 } }
};

function rvFcParseTx(t){
  var j = null;
  try { j = JSON.parse(String(t || "")); } catch (e) { return null; }
  var keys = j && j.data ? Object.keys(j.data) : [];
  if (!keys.length) return null;
  var d = j.data[keys[0]] || null;
  if (!d) return null;
  var arr = d.day || d.qfqday || d.hfqday || [];
  if (!arr.length) return null;
  var rows = [];
  for (var i = 0; i < arr.length; i++){
    var x = arr[i];
    /* 腾讯日线：[日期,开,收,高,低,成交量(手),{},涨跌幅,成交额(万元),...] */
    var a = (x.length > 8 && x[8] !== null && x[8] !== undefined && isFinite(+x[8])) ? +x[8] : null;
    rows.push({ d: String(x[0]), o: +x[1], c: +x[2], h: +x[3], l: +x[4], v: +x[5], a: a });
  }
  rows.sort(function(p, q){ return p.d < q.d ? -1 : 1; });
  return rows;
}

function rvFcParseSina(t){
  var s = String(t || "");
  var i = s.indexOf("("), k = s.lastIndexOf(")");
  if (i < 0 || k <= i) return null;
  var j = null;
  try { j = JSON.parse(s.slice(i + 1, k)); } catch (e) { return null; }
  if (!j || !j.length) return null;
  var rows = j.map(function(x){
    return { d: String(x.day || "").slice(0, 10), o: +x.open, c: +x.close, h: +x.high, l: +x.low, v: +x.volume, a: null };
  });
  rows.sort(function(p, q){ return p.d < q.d ? -1 : 1; });
  return rows;
}

function rvFcParseEast(t){
  var j = null;
  try { j = JSON.parse(String(t || "")); } catch (e) { return null; }
  var kl = (j && j.data && j.data.klines) || null;
  if (!kl || !kl.length) return null;
  var rows = kl.map(function(s2){
    var p = String(s2).split(",");
    return { d: p[0], o: +p[1], c: +p[2], h: +p[3], l: +p[4], v: +p[5], a: isFinite(+p[6]) ? +p[6] : null };
  });
  rows.sort(function(p, q){ return p.d < q.d ? -1 : 1; });
  return rows;
}

function rvFcTxUrl(sym, start, end){
  return "https://proxy.finance.qq.com/ifzqgtimg/appstock/app/newfqkline/get?param=" + sym
    + ",day," + start + "," + end + ",640,";
}

/* 指数日线：上证主取（腾讯带成交额 → 东财 → 新浪成交量），深证只用于「两市成交额」，取不到就降级单市
   单飞：复盘页每渲染一次都会调它，重绘或连点「生成复盘」时复用同一个在途请求，不叠加外网请求 */
var _rvFcRun = null;
function rvFcIdxDaily(){
  if (_rvFcRun) return _rvFcRun;
  var p = _rvFcIdxOnce();
  _rvFcRun = p;
  p.then(function(){ if (_rvFcRun === p) _rvFcRun = null; },
         function(){ if (_rvFcRun === p) _rvFcRun = null; });
  return p;
}
/* 60 秒 TTL：刷新按钮会把 5 个模块全部重绘，复盘页跟着重绘时不该再打一遍外网 */
var _rvFcCache = null;
function _rvFcIdxOnce(){
  if (_rvFcCache && (Date.now() - _rvFcCache.at) < 60000) return Promise.resolve(_rvFcCache.d);
  return _rvFcRaw().then(function(d){
    if (d) _rvFcCache = { at: Date.now(), d: d };
    return d;
  });
}
function _rvFcRaw(){
  var t0 = new Date();
  var end = t0.getFullYear() + "-" + (t0.getMonth() + 1 < 10 ? "0" : "") + (t0.getMonth() + 1) + "-" +
            (t0.getDate() < 10 ? "0" : "") + t0.getDate();
  var start = (t0.getFullYear() - 3) + "-01-01";

  function fetchSh(){
    return rvGet(rvFcTxUrl("sh000001", start, end), "腾讯上证日线").then(function(t){
      var r = rvFcParseTx(t);
      if (r && r.length >= 60) return { rows: r, src: "腾讯上证日线", hasAmt: !!r[r.length - 1].a };
      throw new Error("腾讯上证日线解析为空");
    }).catch(function(){
      var EM = "https://push2his.eastmoney.com/api/qt/stock/kline/get?fields1=f1,f2"
        + "&fields2=f51,f52,f53,f54,f55,f56,f57&klt=101&fqt=1&end=20500101&lmt=330&secid=1.000001";
      return rvGet(EM, "东财上证日线").then(function(t){
        var r = rvFcParseEast(t);
        if (r && r.length >= 60) return { rows: r, src: "东财上证日线", hasAmt: !!r[r.length - 1].a };
        throw new Error("东财上证日线解析为空");
      });
    }).catch(function(){
      var SN = "https://quotes.sina.cn/cn/api/jsonp_v2.php/var%20_=/CN_MarketDataService.getKLineData?symbol=sh000001&scale=240&ma=no&datalen=330";
      return rvGet(SN, "新浪上证日线").then(function(t){
        var r = rvFcParseSina(t);
        if (r && r.length >= 60) return { rows: r, src: "新浪上证日线（成交量）", hasAmt: false, hasVol: !!r[r.length - 1].v };
        throw new Error("新浪上证日线解析为空");
      });
    });
  }

  function fetchSz(){
    return rvGet(rvFcTxUrl("sz399001", start, end), "腾讯深证日线").then(function(t){
      var r = rvFcParseTx(t);
      return (r && r.length >= 60) ? r : null;
    }).catch(function(){ return null; });
  }

  return fetchSh().then(function(sh){
    return fetchSz().then(function(szRows){
      var hasSz = !!(szRows && szRows.length && sh.hasAmt && szRows[szRows.length - 1].a);
      var md = hasSz ? "both" : (sh.hasAmt ? "sh" : (sh.hasVol ? "vol" : "none"));
      return { rows: sh.rows, sz: hasSz ? szRows : null, src: sh.src,
               hasAmt: sh.hasAmt, amtMode: md };
    });
  });
}

function rvFcAvg(rows, idx, key, n){
  var s = 0, c = 0;
  for (var k = 0; k < n; k++){
    var x = rows[idx - k];
    if (!x) return null;
    var v = (+x[key] || 0);
    if (v <= 0) return null;
    s += v; c++;
  }
  return c ? s / c : null;
}

/* 同一日期的量能：成交额（万元）/成交量（股，新浪兜底）；深市缺当日值就返回 null，不拿半截数凑 */
function rvFcAmtAt(shRows, szRows, date, mode){
  if (!shRows || !shRows.length) return null;
  var i;
  if (date){
    for (i = 0; i < shRows.length; i++) if (shRows[i].d === date) break;
    if (i >= shRows.length) return null;
  } else i = shRows.length - 1;
  var a = (mode === "vol") ? shRows[i].v : shRows[i].a;
  if (a === null || a === undefined || !(a > 0)) return null;
  if (mode === "vol") return a;      /* 成交量只取上证单市，不跨市场相加 */
  if (szRows && szRows.length){
    for (var j = 0; j < szRows.length; j++) if (szRows[j].d === shRows[i].d) break;
    if (j >= szRows.length) return null;
    var b = szRows[j].a;
    if (b === null || b === undefined || !(b > 0)) return null;
    return a + b;
  }
  return a;
}

/* 今日状态：量能分位档 / 5 日线状态 / 是否破前一日最低 —— 全部取自真实日线 */
function rvFcState(pack){
  var rows = pack.rows, n = rows.length, last = rows[n - 1];
  var st = { asof: last.d, close: last.c, low: last.l, high: last.h,
             amt: rvFcAmtAt(rows, pack.sz, null, pack.amtMode || "none"), amtMode: pack.amtMode || "none",
             src: pack.src, samples: n,
             ma5: null, below: null, below2: null, broke: null, vr: null, ok: false };
  if (n < 6) return st;
  st.ma5 = rvFcAvg(rows, n - 1, "c", 5);
  var ma5p = rvFcAvg(rows, n - 2, "c", 5);
  st.below = (st.ma5 && last.c) ? last.c < st.ma5 : null;
  st.below2 = (ma5p && rows[n - 2] && rows[n - 2].c) ? (rows[n - 2].c < ma5p) : null;
  st.broke = rows[n - 2] ? last.c < rows[n - 2].l : null;
  if (st.amt && n >= 250){
    var win = [], bad = false;
    for (var k = 0; k < 250; k++){
      var a = rvFcAmtAt(rows, pack.sz, rows[n - 1 - k].d, st.amtMode);
      if (a === null) { bad = true; break; }
      win.push(a);
    }
    if (!bad && win.length === 250){
      var le = 0;
      for (var z = 0; z < win.length; z++) if (win[z] <= st.amt) le++;
      st.vr = le / win.length;
    }
  }
  st.ok = (st.ma5 !== null && st.below !== null && st.broke !== null);
  return st;
}

function rvFcKeys(st){
  var volKey = null;
  if (st.vr !== null && st.vr !== undefined){
    volKey = st.vr <= 0.10 ? "v10" : (st.vr <= 0.20 ? "v20" : (st.vr >= 0.80 ? "v80" : "vmid"));
  }
  var maKey = st.below ? (st.below2 ? "below2" : "below1") : "above";
  var brkKey = st.broke ? "yes" : "no";
  return { vol: volKey, ma: maKey, brk: brkKey };
}

function rvFcVolName(k){
  return k === "v10" ? "量能处近 250 日最低 10% 分位（地量）"
       : k === "v20" ? "量能处近 250 日最低 20% 分位"
       : k === "v80" ? "量能处近 250 日最高 20% 分位（放量）"
       : k === "vmid" ? "量能处近 250 日 20%~80% 区间" : "全样本";
}

function rvFcName(k){
  return k === "above" ? "收在 5 日线上方"
       : k === "below1" ? "今日刚跌破 5 日线（第 1 日）"
       : k === "below2" ? "连续 2 日收在 5 日线下方"
       : k === "yes" ? "今日跌破前一日最低"
       : k === "no" ? "今日未破前一日最低" : String(k || "");
}

function rvFcAmtModeName(m){
  return m === "both" ? "两市合计"
       : m === "sh" ? "上证单市（深市未取到）"
       : m === "vol" ? "上证成交量（新浪无成交额）"
       : "量能未取到";
}

/* 定调：一句话是什么 + 若干句「不是什么」，每一句都必须挂真实概率与样本量 */
function rvFcTone(st){
  var K = rvFcKeys(st), T = RV_FC_TABLE;
  var volRow = K.vol ? T.vol[K.vol] : T.all;
  var maRow = T.ma[K.ma], brkRow = T.brk[K.brk];
  var head, neg = [], ev = [];

  if (K.ma === "below1"){
    head = "刚跌破 5 日线的第 1 天，是最危险的位置";
  } else if (K.ma === "below2"){
    head = "弱势整理，跌势在钝化但还没修复";
  } else if (K.vol === "v10" || K.vol === "v20"){
    head = "缩量磨底，量能已到低位区";
  } else if (K.vol === "v80"){
    head = "放量上行，量能支持还在";
  } else {
    head = "量能与位置都在中性区，方向未定";
  }

  if (K.vol === "v10" || K.vol === "v20"){
    neg.push("不是「地量见地价」——同类地量 " + volRow.n + " 次，次日收阳只有 " + volRow.E2 +
             "%（全样本 51.5%），破今日低反而有 " + volRow.E3 + "%；这批地量样本之后 5 日累计均值 " +
             (K.vol === "v10" ? "-0.158%" : "-0.179%") + "，全样本 +0.060%");
  }
  if (K.ma === "below1"){
    neg.push("不是「跌到位了」——破位首日同类 " + maRow.n + " 次，次日有 " + maRow.E3 + "% 再破今日低");
  }
  if (K.ma === "below2"){
    neg.push("不是「马上就反弹」——次日仍有 " + maRow.E4 + "% 收在 5 日线下方");
  }
  if (K.brk === "yes"){
    neg.push("也不是「破位就一定继续跌」——破前一日最低的 " + brkRow.n + " 次里，次日收阳 " + brkRow.E2 +
             "%，比没破位的 " + T.brk.no.E2 + "% 还高");
  }
  if (!neg.length){
    neg.push("不是「没有风险」——中性区不代表安全，样本内次日破今日低的概率也有 " + T.all.E3 + "%");
  }

  ev.push("同类 " + maRow.n + " 次（" + rvFcName(K.ma) + "）：次日收阳 " + maRow.E2 + "%、破今日低 " +
          maRow.E3 + "%、仍压 5 日线下 " + maRow.E4 + "%");
  if (K.vol){
    ev.push("量能档 " + rvFcVolName(K.vol) + "（n=" + volRow.n + "）：次日缩量 " + volRow.E1 +
            "%、收阳 " + volRow.E2 + "%、破低 " + volRow.E3 + "%");
  }
  if (K.brk === "yes"){
    ev.push("已破前一日最低（n=" + brkRow.n + "）：次日仍压 5 日线下 " + brkRow.E4 + "%，这是今天最硬的一条");
  }
  return { head: head, not: neg.join("；"), ev: ev, keys: K };
}

/* 四条可判定命题：指标 + 阈值 + 判据 + 同类历史命中率 */
function rvFcItems(st){
  var K = rvFcKeys(st), T = RV_FC_TABLE;
  var maRow = T.ma[K.ma], brkRow = T.brk[K.brk];
  var volRow = K.vol ? T.vol[K.vol] : T.all;
  var c = st.close, lo = st.low, ma = st.ma5;
  var f2 = function(x){ return isFinite(x) ? x.toFixed(2) : "—"; };
  var amtTxt = st.amt ? (st.amtMode === "vol" ? (st.amt / 1e8).toFixed(2) + " 亿股" : (st.amt / 1e4).toFixed(0) + " 亿") : "—";
  var modeName = rvFcAmtModeName(st.amtMode);
  var amtWord = (st.amtMode === "vol") ? "成交量" : "成交额";
  var amtScope = (st.amtMode === "both") ? "两市" : "上证";
  var items = [];
  items.push({ k: "E1", name: "量能",
    claim: "明日" + amtScope + amtWord + "会不会比今日更小（今日 " + amtTxt + "·" + modeName + "）",
    op: "amt_lt", ref: st.amt, hit: null, actual: null,
    p: volRow.E1, n: volRow.n,
    basis: rvFcVolName(K.vol) + (st.amtMode === "vol" ? "（量能档按成交量近似，概率表样本为成交额分位）" : "") });
  items.push({ k: "E2", name: "方向",
    claim: "明日收盘能不能站上今日收盘 " + f2(c),
    op: "close_gt", ref: c, hit: null, actual: null,
    p: brkRow.E2, n: brkRow.n, basis: rvFcName(K.brk) });
  items.push({ k: "E3", name: "低点",
    claim: "明日最低会不会跌破今日最低 " + f2(lo),
    op: "low_lt", ref: lo, hit: null, actual: null,
    p: maRow.E3, n: maRow.n, basis: rvFcName(K.ma) });
  items.push({ k: "E4", name: "均线",
    claim: "明日收盘会不会仍在 5 日线（今 " + f2(ma) + "）下方",
    op: "close_lt_ma5", ref: ma, hit: null, actual: null,
    p: brkRow.E4, n: brkRow.n, basis: rvFcName(K.brk) });
  return items;
}

function rvFcLoad(){ try { return JSON.parse(nvGet(RV_FC_KEY) || "[]"); } catch (e) { return []; } }
function rvFcSave(l){ try { nvSet(RV_FC_KEY, JSON.stringify((l || []).slice(-30))); } catch (e) {} }
function rvFcStatLoad(){
  try { return JSON.parse(nvGet(RV_FC_STAT) || "{}") || {}; } catch (e) { return {}; }
}
function rvFcStatSave(o){ try { nvSet(RV_FC_STAT, JSON.stringify(o || {})); } catch (e) {} }

/* 次日结算：用真实日线把「未结算」的清单判掉；量能口径与建单时不一致的那条不判 */
function rvFcSettle(rows, szRows, amtMode){
  var led = rvFcLoad(), i, b, j, nx, idx = -1, changed = 0;
  var stat = rvFcStatLoad();
  for (i = 0; i < led.length; i++){
    b = led[i];
    if (!b || b.settled || !b.items || !b.items.length) continue;
    idx = -1;
    for (j = 0; j < rows.length; j++) if (rows[j].d === b.asof) { idx = j; break; }
    if (idx < 0 || idx + 1 >= rows.length) continue;   /* 次日那根还没出来 */
    nx = rows[idx + 1];
    var ma5nx = rvFcAvg(rows, idx + 1, "c", 5);
    for (j = 0; j < b.items.length; j++){
      var it = b.items[j];
      if (it.hit !== null && it.hit !== undefined) continue;
      var ok = null, act = null;
      if (it.op === "amt_lt"){
        if (b.amtMode && amtMode && b.amtMode !== amtMode){ it.hit = null; it.skip = "口径变化（" +
          rvFcAmtModeName(b.amtMode) + " → " + rvFcAmtModeName(amtMode) + "），不判"; continue; }
        var aNx = rvFcAmtAt(rows, szRows, nx.d, amtMode);
        ok = (aNx !== null && it.ref) ? (aNx < it.ref) : null;
        act = (aNx === null) ? null
            : (amtMode === "vol" ? +(aNx / 1e8).toFixed(2) + " 亿股" : +(aNx / 1e4).toFixed(0) + " 亿");
      } else if (it.op === "close_gt"){
        ok = (it.ref !== null && it.ref !== undefined) ? (nx.c > it.ref) : null;
        act = +nx.c.toFixed(2);
      } else if (it.op === "low_lt"){
        ok = (it.ref !== null && it.ref !== undefined) ? (nx.l < it.ref) : null;
        act = +nx.l.toFixed(2);
      } else if (it.op === "close_lt_ma5"){
        ok = (ma5nx !== null) ? (nx.c < ma5nx) : null;
        act = +nx.c.toFixed(2);
      }
      it.hit = ok; it.actual = act; it.settle_date = nx.d;
      if (ok !== null){
        stat[it.k] = stat[it.k] || { n: 0, hit: 0 };
        stat[it.k].n++; if (ok) stat[it.k].hit++;
        changed++;
      }
    }
    b.settled = true;
    b.settle_asof = nx.d;
  }
  if (changed){ rvFcSave(led); rvFcStatSave(stat); }
  return { changed: changed, stat: stat };
}

function rvFcStatLine(){
  var st = rvFcStatLoad(), ks = ["E1", "E2", "E3", "E4"], nm = { E1: "量能", E2: "方向", E3: "低点", E4: "均线" };
  var parts = [], tot = 0, hit = 0, i;
  for (i = 0; i < ks.length; i++){
    var s = st[ks[i]];
    if (s && s.n > 0){
      parts.push(nm[ks[i]] + " " + s.hit + "/" + s.n + "（" + Math.round(s.hit / s.n * 100) + "%）");
      tot += s.n; hit += s.hit;
    }
  }
  if (!parts.length) return "本机还没有已结算的清单——下一个交易日收盘后再打开这一页，这四条会被自动判掉并计进这里。";
  return "本机累计：" + parts.join(" · ") + "；合计 " + hit + "/" + tot + "（" + Math.round(hit / tot * 100) + "%）";
}

function rvFcPct(v){ return (v === null || v === undefined) ? "样本不足" : (v.toFixed(1) + "%"); }

function rvFcHtml(st, items){
  var tone = rvFcTone(st);
  var h = '<div class="card" style="margin:0 0 10px">';
  h += '<div style="font-size:13px;font-weight:600;color:#22303c;line-height:1.6">定调：' + esc(tone.head) + '</div>';
  h += '<div style="font-size:11.5px;color:#b3261e;line-height:1.75;margin-top:3px">' + esc(tone.not) + '</div>';
  tone.ev.forEach(function(x){
    h += '<div style="font-size:11px;color:#6b7078;line-height:1.75">· ' + esc(x) + '</div>';
  });
  h += '<div style="font-size:10px;color:#8a8a8a;line-height:1.7;margin-top:4px">口径：' + esc(st.src) +
       ' · 今日 ' + esc(st.asof) + ' · 收盘 ' + (isFinite(st.close) ? st.close.toFixed(2) : "—") +
       ' · 最低 ' + (isFinite(st.low) ? st.low.toFixed(2) : "—") +
       (st.ma5 ? ' · 5 日线 ' + st.ma5.toFixed(2) : '') +
       (st.vr !== null && st.vr !== undefined ? ' · 量能分位 ' + (st.vr * 100).toFixed(1) + '%（' + (st.amtMode === 'vol' ? '成交量' : '成交额') + '口径）' : ' · 量能分位未取到') +
       ' · 量能口径 ' + esc(rvFcAmtModeName(st.amtMode)) + '</div>';
  h += '</div>';

  h += '<div style="font-size:11px;color:#4a5560;line-height:1.75;margin:6px 0 4px">下面四条是<b>可判定</b>的：下一个交易日收盘后打开这一页，会自动判命中/未中，累计写进本机台账（不上传）。</div>';
  items.forEach(function(it, i){
    var tag = (it.hit === true) ? "命中" : (it.hit === false ? "未中" : (it.skip ? "未判" : "待明日判定"));
    var col = (it.hit === true) ? "#137333" : (it.hit === false ? "#b3261e" : "#6b7078");
    h += '<div class="cand ' + (i < 2 ? "buy" : "watch") + '">';
    h += '<span class="tag">' + esc(it.name) + ' · ' + esc(tag) + '</span>';
    h += '<div style="margin-top:2px">' + esc(it.claim) + '</div>';
    h += '<div style="font-size:10.5px;color:#6b7078;line-height:1.65;margin-top:2px">同类历史命中率 <b style="color:' + col + '">' +
         rvFcPct(it.p) + '</b>（' + esc(it.basis || "") + '，n=' + it.n + '）' +
         (it.actual !== null && it.actual !== undefined ? ' · 实际 ' + esc(String(it.actual)) : '') +
         (it.skip ? ' · ' + esc(it.skip) : '') + '</div>';
    h += '</div>';
  });
  h += '<div style="font-size:10.5px;color:#6b7078;line-height:1.75;margin-top:6px">' + esc(rvFcStatLine()) + '</div>';
  h += '<div style="font-size:10px;color:#8a8a8a;line-height:1.65;margin-top:4px">历史概率样本：' + esc(RV_FC_TABLE.src) +
       '。命中率只说明「同类状态下这件事过去发生的频率」，不是对明天的预测；n&lt;30 的档不给概率。</div>';
  return h;
}

/* 复盘页渲染后异步填充；同一交易日只保留一条清单 */
function rvFcPaint(){
  var box = $("rvFcBox");
  if (!box) return;
  rvFcIdxDaily().then(function(pack){
    var st = rvFcState(pack);
    if (!st.ok){
      box.innerHTML = '<div style="font-size:11px;color:#8a5200;line-height:1.7">指数日线不足（拿到 ' + st.samples +
        ' 根，需要至少 6 根算 5 日线）或接口没返回，这次清单生成不了。点「联网刷新盘面数据」后再点一次「生成复盘」。</div>';
      return;
    }
    rvFcSettle(pack.rows, pack.sz, pack.amtMode);
    var led = rvFcLoad(), cur = null, i;
    for (i = 0; i < led.length; i++) if (led[i] && led[i].asof === st.asof) cur = led[i];
    if (!cur){
      cur = { asof: st.asof, created: agLocalStamp(), settled: false, items: rvFcItems(st),
              src: st.src, amtMode: st.amtMode, close: st.close, low: st.low, ma5: st.ma5 };
      led.push(cur); rvFcSave(led);
    } else if (!cur.settled && st.amt){
      /* 建单时量能没取到（旧版本在新浪源下 ref 为空），口径补齐后按同一个建单日重算四条，不新建第二条 */
      var e1c = cur.items && cur.items[0];
      if (e1c && e1c.op === "amt_lt" && (e1c.ref === null || e1c.ref === undefined)){
        cur.items = rvFcItems(st);
        cur.amtMode = st.amtMode; cur.src = st.src;
        rvFcSave(led);
      }
    }
    box.innerHTML = rvFcHtml(st, cur.items);
  }).catch(function(e){
    box.innerHTML = '<div style="font-size:11px;color:#8a5200;line-height:1.7">指数日线没取到（' + esc(String((e && e.message) || e)) +
      '）。清单要真实的指数日线才能算状态、才能结算，不拿假数据凑。</div>';
  });
}
window.rvFcPaint = rvFcPaint;
window.rvFcSettle = rvFcSettle;
window.rvFcItems = rvFcItems;
window.rvFcState = rvFcState;
window.rvFcTone = rvFcTone;
window.rvFcKeys = rvFcKeys;
window._RV_FC_TABLE = RV_FC_TABLE;

/* ===== v1.60.680 复盘「⑤ 盘面结构」：情绪(涨停池) / 资金(主力净额) / 期指基差 =====
   吸收对象：一份质量较高的人工大盘复盘里真正需要「取数能力」的三块——情绪（涨跌停/连板/炸板）、
   机构在远月的净空与贴水、主力资金流向；不抄它的任何数字，全部用自有接口按自己口径重算，
   并把可证伪的部分写成「指标 + 阈值 + 判据」的命题，下一个交易日打开页面自动结算进本机台账。
   数据源（全 https；浏览器走 JSONP，原生桥/file:// 走普通 fetch，两条路解析同一个文本形状）：
     涨停池    push2ex.eastmoney.com/getTopicZTPool?date=YYYYMMDD  → tc 涨停家数 / lbc 连板 / zbc 炸板 / hybk 行业
     量能      新浪上证日线 volume（rvFcIdxDaily 同一份）→ 240 日分位 + 「次日更放量」频率，全部自算
     主力净额  push2his.eastmoney.com/api/qt/stock/fflow/kline/get —— python 侧可用（离线对账口径），
               浏览器里被 CORS/连接重置挡住，取不到就让 F5 走量能，绝不拿构造数顶位
     期指日线  stock2.finance.sina.com.cn/futures/api/jsonp.php/var%20_=/InnerFuturesNewService.getDailyKLine?symbol=IF2703
     指数日线  复用 rvFcIdxDaily 的新浪→腾讯→东财三路（上证），另取 300/500/1000/50 算基差
   已核口径（2026-12-28 与人工复盘逐项对账）：IF2703 基差 -63.8、IM2703 -127.1、IF2701 -16.6、IH2703 -45.1 全对上；
   IC2703 我们 -127.6 / 对方 -131.6，差在期货取价时点（我们取收盘价，对方像是盘中快照），本工具栏不混口径。
   涨停家数：我们只认「东财涨停池」这一个口径（12-28 = 44 家），对方 53 家含 ST/新股/北交所差异，
   所以跨口径不做比较，只跟自己同口径的历史分位比。 */
var RV_MK_KEY = "chan_rv_mk_v1";
var RV_MK_STAT = "chan_rv_mk_stat_v1";
var RV_MK_ZTKEY = "chan_rv_mk_zt_v1";
var _rvMkSeq = 0, _rvMkRun = null, _rvMkCache = null;

/* 命中率表：由 tools/_v680_stat.py、tools/_v680_flow.py 在真实数据上算出（见同目录 _v680_stat.json）。
   n < 30 的档 Card 面不给概率，只写「样本不足」。 */
var RV_MK_TABLE = {
  src: "东财上证资金流 2026-07-06~2026-12-29（121 日，仅作离线口径对账）+ 期指季月日线 2026-07-20~2026-12-29（111 日）+ 东财涨停池可回溯 15 个交易日 + 新浪上证日线 260 根（量能，自算）",
  flow: {
    amt_gt:      { n: 120, p: 45.0, note: "明日主力净额比今日更流入" },
    out_then_up: { n: 85,  p: 52.9, note: "今日主力净流出后次日上证收阳" },
    out_big_up:  { n: 59,  p: 57.6, note: "今日主力净流出超 100 亿后次日收阳" }
  },
  bas: { deeper: { n: 110, p: 46.4, note: "明日季月平均贴水更深" } },
  zt:  { more:   { n: 14,  p: null, note: "明日涨停家数更多（池只可回溯 15 日，样本不足）" } }
};

function rvMkNum(x){ var v = parseFloat(x); return isFinite(v) ? v : null; }

/* ---------- JSONP：东财认 cb=，新浪认 URL 里的变元名（本模块自己注入，不吃 webJsonpFetch 的 ==== 判定） ---------- */
function rvMkJsonp(url, timeoutMs, cb){
  var isEm = /eastmoney\.com/i.test(url || "");
  var name = (isEm ? "__mkEm" : "__mkSn") + (++_rvMkSeq);
  var u = url;
  if (isEm) u += (u.indexOf("?") >= 0 ? "&" : "?") + "cb=" + name;
  else u = u.replace("__MKVAR__", name);
  var done = false, sc = null, timer = null;
  function fin(val, err){
    if (done) return; done = true;
    try { clearTimeout(timer); } catch (e) {}
    try { if (sc && sc.parentNode) sc.parentNode.removeChild(sc); } catch (e) {}
    try { delete window[name]; } catch (e) { window[name] = undefined; }
    if (err || val === undefined || val === null) {
      RV_FETCH_ERR[u] = "结构数据 JSONP 失败：" + (err || "无数据");
      cb(null);
      return;
    }
    cb(typeof val === "string" ? val : JSON.stringify(val));
  }
  if (isEm) window[name] = function(d){ fin(d, null); };
  timer = setTimeout(function(){ fin(null, "本地超时 " + Math.round((timeoutMs || 15000) / 1000) + " 秒"); }, timeoutMs || 15000);
  sc = document.createElement("script");
  sc.async = true;
  sc.charset = "utf-8";
  sc.onerror = function(){ fin(null, "脚本加载失败"); };
  sc.onload = function(){ setTimeout(function(){
    if (done) return;
    if (!isEm) {
      var v = window[name];
      if (v !== undefined && v !== null) fin(v, null); else fin(null, "JSONP 无数据");
    }
  }, 0); };
  sc.src = u;
  (document.head || document.documentElement).appendChild(sc);
}

/* 取数：URL 本身就是 JSONP 形态（新浪「var 变元名=」、东财 cb=）就直接走脚本标签——
   浏览器里对这类地址先发一次普通 fetch 只会被 CORS 打死、还要白耗两次重试。 */
function rvMkFetch(url, tag, cb){
  if (typeof document === "undefined") {                 /* node 测试环境没有 DOM，走普通取数 */
    rvGet(url, tag).then(function(t){ cb(t, tag); }, function(){ cb(null, tag); });
    return;
  }
  if (/jsonp/i.test(url)) {
    rvMkJsonp(url, 15000, function(t){ cb(t, tag + "（JSONP）"); });
    return;
  }
  rvGet(url, tag).then(function(t){
    cb(t, tag);
  }).catch(function(){
    rvMkJsonp(url, 15000, function(t){ cb(t, tag + "（JSONP）"); });
  });
}

/* ---------- 解析器 ---------- */
function rvMkParseZt(t){
  var j = null;
  try { j = JSON.parse(String(t || "")); } catch (e) { return null; }
  var d = (j && j.data) || null;
  if (!d) return null;
  var pool = d.pool || [], lb = 0, zb = 0, i, hy = {}, top = [];
  for (i = 0; i < pool.length; i++){
    var x = pool[i] || {};
    var l = +x.lbc || 0; if (l > lb) lb = l;
    if ((+x.zbc || 0) > 0) zb++;
    var k = x.hybk || "未分类";
    hy[k] = (hy[k] || 0) + 1;
  }
  for (var kk in hy) if (hy.hasOwnProperty(kk)) top.push([kk, hy[kk]]);
  top.sort(function(a, b){ return b[1] - a[1]; });
  return { date: String(d.qdate || ""), tc: +d.tc || pool.length, n: pool.length,
           maxLb: lb, zb: zb, zbRatio: pool.length ? +(zb / pool.length * 100).toFixed(1) : null,
           top: top.slice(0, 3) };
}

/* 资金流解析（push2his fflow）保留：浏览器里这条被 CORS/连接重置挡住，取不到就返回 null，
   卡面自动降级到「量能」，绝不拿旧数字或构造数字顶上空位。 */
function rvMkParseFlow(t){
  var j = null;
  try { j = JSON.parse(String(t || "")); } catch (e) { return null; }
  var kl = (j && j.data && j.data.klines) || null;
  if (!kl || !kl.length) return null;
  var rows = [];
  for (var i = 0; i < kl.length; i++){
    var p = String(kl[i]).split(",");
    if (p.length < 6) continue;   /* kline 路径只回 6 列：日期/主力/小单/中单/大单/超大单 */
    rows.push({ d: p[0], main: +p[1], small: +p[2], mid: +p[3], big: +p[4], sup: +p[5],
                close: (p.length > 12 ? +p[11] : null), pct: (p.length > 12 ? +p[12] : null) });
  }
  rows.sort(function(a, b){ return a.d < b.d ? -1 : 1; });
  return rows.length ? rows : null;
}

function rvMkParseFut(t){
  var s = String(t || "");
  var i = s.indexOf("("), k = s.lastIndexOf(")");
  var arr = null;
  if (i >= 0 && k > i) { try { arr = JSON.parse(s.slice(i + 1, k)); } catch (e) { arr = null; } }
  if (!arr || !arr.length) { try { arr = JSON.parse(s); } catch (e) { return null; } }
  if (!arr || !arr.length) return null;
  var m = {};
  for (var q = 0; q < arr.length; q++){
    var r = arr[q] || {};
    if (r.d && isFinite(+r.c)) m[String(r.d).slice(0, 10)] = +r.c;
  }
  return m;
}

/* ---------- 基差：期货收盘 − 现货指数收盘 ---------- */
var RV_MK_FUT = [
  { sym: "IF2703", sec: "IF", name: "沪深300", q: true },
  { sym: "IC2703", sec: "IC", name: "中证500", q: true },
  { sym: "IH2703", sec: "IH", name: "上证50",  q: true },
  { sym: "IM2703", sec: "IM", name: "中证1000", q: true },
  { sym: "IF2701", sec: "IF", name: "沪深300", q: false }
];

function rvMkBasisRows(futMaps, idxMaps){
  var out = [];
  for (var i = 0; i < RV_MK_FUT.length; i++){
    var c = RV_MK_FUT[i];
    var fm = futMaps[c.sym], im = idxMaps[c.sec];
    if (!fm || !im) continue;
    var dts = Object.keys(fm).sort();
    var d = dts[dts.length - 1];
    var spot = im[d];
    if (!spot) {
      var alt = Object.keys(im).sort();
      if (!alt.length) continue;
      d = alt[alt.length - 1];
      spot = im[d];
      if (!fm[d]) continue;
    }
    var f = fm[d];
    out.push({ sym: c.sym, sec: c.sec, name: c.name, q: c.q, d: d, f: f, s: spot,
               basis: f - spot, rate: (f - spot) / spot * 100 });
  }
  return out;
}

/* 季月四品种等权贴水率序列（每个交易日一条），用于分位与命题结算 */
function rvMkQAvg(futMaps, idxMaps){
  var by = {};
  for (var i = 0; i < RV_MK_FUT.length; i++){
    var c = RV_MK_FUT[i];
    if (!c.q) continue;
    var fm = futMaps[c.sym], im = idxMaps[c.sec];
    if (!fm || !im) continue;
    for (var d in fm) {
      if (!fm.hasOwnProperty(d) || !im[d]) continue;
      if (!by[d]) by[d] = [];
      by[d].push((fm[d] - im[d]) / im[d] * 100);
    }
  }
  var ds = Object.keys(by).sort(), seq = [];
  for (var k = 0; k < ds.length; k++) if (by[ds[k]].length === 4){
    var v = by[ds[k]];
    seq.push({ d: ds[k], r: (v[0] + v[1] + v[2] + v[3]) / 4 });
  }
  return seq;
}

/* 贴水深度：返回「历史上有多少比例的交易日，贴水至少和今天一样深」。
   100% = 今天是最浅的一天（所有历史都更深）；≈1/n = 今天是最陡的一天（只算今天自己这一根）。 */
function rvMkDepthPct(seq, cur){
  if (!seq || seq.length < 30 || !isFinite(cur)) return null;
  var n = 0;
  for (var i = 0; i < seq.length; i++) if (seq[i].r <= cur) n++;
  return +(n / seq.length * 100).toFixed(0);
}

/* ---------- 量能：主力净额（push2his）在浏览器里被 CORS/连接重置挡住，
   所以「资金」这一块改用同源可取的**上证日线成交量**（真值，新浪 volume 字段），
   分位与「次日量能更高」的频率都在这条序列上自己算，不用任何预置数字。 ---------- */
function rvMkVolState(rows){
  if (!rows || rows.length < 30) return null;
  var vs = [], ds = [], i;
  var st = Math.max(0, rows.length - 240);
  for (i = st; i < rows.length; i++){
    if (rows[i] && isFinite(rows[i].v) && rows[i].v > 0) { vs.push(+rows[i].v); ds.push(rows[i].d); }
  }
  var n = vs.length;
  if (n < 30) return null;
  var cur = vs[n - 1], le = 0;
  for (i = 0; i < n; i++) if (vs[i] <= cur) le++;
  var ma5 = 0, ma20 = 0, c5 = Math.min(5, n), c20 = Math.min(20, n);
  for (i = n - c5; i < n; i++) ma5 += vs[i]; ma5 /= c5;
  for (i = n - c20; i < n; i++) ma20 += vs[i]; ma20 /= c20;
  var hit = 0, cnt = 0;
  for (i = 0; i < n - 1; i++){ cnt++; if (vs[i + 1] > vs[i]) hit++; }
  return { d: ds[n - 1], v: cur, rank: Math.round(le / n * 100), ma5: ma5, ma20: ma20,
           ratio: ma5 ? +(cur / ma5).toFixed(3) : null, n: n,
           p: cnt ? +(hit / cnt * 100).toFixed(1) : null, pn: cnt };
}

/* ---------- 涨停池逐日缓存：池只可回溯 15 个交易日，取到就永久存本地，样本随使用变长 ---------- */
function rvMkZtCache(){ try { return JSON.parse(nvGet(RV_MK_ZTKEY) || "{}") || {}; } catch (e) { return {}; } }
function rvMkZtSave(o){
  try {
    var ks = Object.keys(o || {}).sort();
    if (ks.length > 120) { var t = {}; for (var i = ks.length - 120; i < ks.length; i++) t[ks[i]] = o[ks[i]]; o = t; }
    nvSet(RV_MK_ZTKEY, JSON.stringify(o || {}));
  } catch (e) {}
}
function rvMkYmd(d){ return String(d || "").replace(/-/g, ""); }

/* ---------- 台账 ---------- */
function rvMkLoad(){ try { return JSON.parse(nvGet(RV_MK_KEY) || "[]"); } catch (e) { return []; } }
function rvMkSave(l){ try { nvSet(RV_MK_KEY, JSON.stringify((l || []).slice(-30))); } catch (e) {} }
function rvMkStatLoad(){ try { return JSON.parse(nvGet(RV_MK_STAT) || "{}") || {}; } catch (e) { return {}; } }
function rvMkStatSave(o){ try { nvSet(RV_MK_STAT, JSON.stringify(o || {})); } catch (e) {} }

/* ---------- 状态汇总 ---------- */
function rvMkState(pack){
  var st = { ok: false, asof: null, zt: null, flow: null, vol: null, bas: null, qseq: null, qavg: null, qdepth: null, srcs: [] };
  var rows = (pack && pack.idx && pack.idx.rows) || [];
  if (!rows.length) return st;
  st.asof = rows[rows.length - 1].d;
  st.idxClose = rows[rows.length - 1].c;

  /* 情绪 */
  var zc = (pack.ztCache || {})[rvMkYmd(st.asof)];
  if (zc){
    var tcs = [];
    for (var d in pack.ztCache) if (pack.ztCache.hasOwnProperty(d) && pack.ztCache[d].tc) tcs.push(pack.ztCache[d].tc);
    tcs.sort(function(a, b){ return a - b; });
    var le = 0;
    for (var i = 0; i < tcs.length; i++) if (tcs[i] <= zc.tc) le++;
    st.zt = { tc: zc.tc, maxLb: zc.maxLb, zbRatio: zc.zbRatio, top: zc.top || [], n: tcs.length,
              pctRank: tcs.length >= 5 ? Math.round(le / tcs.length * 100) : null };
    st.srcs.push("涨停池 东财");
  }

  /* 量能（F5 的主口径） */
  var vs = rvMkVolState(rows);
  if (vs && vs.d === st.asof){ st.vol = vs; st.srcs.push("新浪上证日线（量能）"); }

  /* 主力净额（能给就给，给不到不算缺失：CORS 挡住的不是我们的口径问题） */
  var fl = pack.flow || [];
  if (fl.length){
    var cur = fl[fl.length - 1];
    if (cur.d === st.asof){
      var mains = [];
      for (var j = 0; j < fl.length; j++) mains.push(fl[j].main);
      mains.sort(function(a, b){ return a - b; });
      var le2 = 0;
      for (var j2 = 0; j2 < mains.length; j2++) if (mains[j2] <= cur.main) le2++;
      var s5 = 0;
      for (var j3 = Math.max(0, fl.length - 5); j3 < fl.length; j3++) s5 += fl[j3].main;
      st.flow = { d: cur.d, main: cur.main, sup: cur.sup, big: cur.big, mid: cur.mid, small: cur.small,
                  sum5: s5, rank: Math.round(le2 / mains.length * 100), n: mains.length };
      st.srcs.push("东财上证资金流");
    } else if (cur.d) {
      st.flowStale = cur.d;
    }
  }

  /* 期指基差 */
  var futs = pack.fut || {}, idx4 = pack.idx4 || {};
  var brows = rvMkBasisRows(futs, idx4);
  if (brows.length){
    var qs = rvMkQAvg(futs, idx4);
    st.bas = brows;
    st.qseq = qs;
    if (qs.length >= 30){
      var qd = qs[qs.length - 1];
      st.qavg = qd.r;
      st.qavgD = qd.d;
      st.qdepth = rvMkDepthPct(qs, qd.r);
      st.srcs.push("新浪期指日线 + 指数日线");
    } else if (qs.length){
      /* 现货历史只有快照那一根：今日基差照出、F7 照判，但分位不出（1 根不硬算） */
      var q1 = qs[qs.length - 1];
      st.qavg = q1.r; st.qavgD = q1.d; st.qseqShort = qs.length;
      st.srcs.push("新浪期指日线 + 指数快照（历史被限流）");
    }
  }
  st.ok = !!(st.zt || st.vol || st.bas || st.flow);
  return st;
}

/* ---------- 定调 + 不是什么（每句都挂真实概率与样本量） ---------- */
function rvMkHas(v){ return v !== null && v !== undefined && isFinite(v); }   /* isFinite(null)===true，必须显式判空 */
function rvMkYi(v){ return (rvMkHas(v) ? (v / 1e8).toFixed(1) : "—"); }
function rvMkPct(v, d){ return rvMkHas(v) ? v.toFixed(d === undefined ? 2 : d) : "—"; }
function rvMkDash(s){ s = String(s || ""); return s.length === 8 ? s.slice(0, 4) + "-" + s.slice(4, 6) + "-" + s.slice(6, 8) : s; }
function rvMkVolY(v){ return rvMkHas(v) ? (v / 1e8).toFixed(1) : "—"; }      /* 新浪 volume 原值 → 亿 */

function rvMkTone(st){
  var T = RV_MK_TABLE, head = "", neg = [], ev = [];
  var deep = rvMkHas(st.qdepth) && st.qdepth <= 20;
  var shallow = rvMkHas(st.qdepth) && st.qdepth >= 80;
  var hot = !!(st.zt && rvMkHas(st.zt.pctRank) && st.zt.pctRank >= 80);
  var cold = !!(st.zt && rvMkHas(st.zt.pctRank) && st.zt.pctRank <= 20);
  var thin = !!(st.vol && rvMkHas(st.vol.rank) && st.vol.rank <= 20);
  var fat = !!(st.vol && rvMkHas(st.vol.rank) && st.vol.rank >= 80);
  var outBig = !!(st.flow && st.flow.main <= -1e10);

  if (shallow && hot){
    head = "贴水已回到历史最浅一档、涨停家数又在高分位——对冲在退、情绪偏热，这种组合最容易一根放量冲高后回落";
  } else if (shallow){
    head = "季月贴水处在历史最浅一档，跨季对冲在退，指数向上的阻力比前几个月小";
  } else if (deep && cold){
    head = "季月贴水还在历史最陡档，情绪却在低位——对冲没退，做多也没来";
  } else if (deep){
    head = "季月贴水处在历史最深 20%，跨季对冲需求还在，指数很难单靠情绪翻上去";
  } else if (thin && hot){
    head = "量能掉到近 " + st.vol.n + " 日最低一档（分位 " + st.vol.rank + "%），涨停家数却在高分位——缩量里拉情绪，最容易一日游";
  } else if (thin){
    head = "量能掉到近 " + st.vol.n + " 日最低一档（分位 " + st.vol.rank + "%），价格还在原地震荡：缩量整理，方向先由次日量能给";
  } else if (hot){
    head = "涨停家数在近 15 日高分位，情绪偏热，但要看明天能不能留住";
  } else if (fat){
    head = "量能冲到近 " + st.vol.n + " 日最高一档（分位 " + st.vol.rank + "%），放量之后先看能不能站住";
  } else if (outBig){
    head = "主力大额净流出、结构又不在极端档，属于「看不出方向」的缩量区间";
  } else {
    head = "结构三件都没到极端档，方向交给价格自己给";
  }

  if (st.vol && rvMkHas(st.vol.p)){
    neg.push("不是「缩量就要涨」——近 " + st.vol.n + " 个交易日里，次日量能比今天更高的只有 " + st.vol.p + "%（n=" + st.vol.pn +
             "），缩量本身更常延续，不构成方向判断");
  }
  if (st.flow && isFinite(st.flow.main) && st.flow.main < 0){
    var big = st.flow.main <= -1e10;
    var row = big ? T.flow.out_big_up : T.flow.out_then_up;
    neg.push("不是「主力流出就必跌」——同类" + (big ? "大额" : "") + "净流出 " + row.n + " 次，次日上证收阳反而 " +
             (rvMkHas(row.p) ? row.p + "%" : "（样本不足）"));
  }
  if (deep){
    neg.push("不是「贴水最陡就必跌」——同类最深 20% 档 23 次，次日上证均值 -0.043%、收阳 56.5%，这条 n<30 只作观察，不进概率");
  }
  if (shallow){
    neg.push("不是「贴水变浅=机构看多」——贴水只反映对冲与套保成本，会员席位也不等于机构自营方向，这一条是口径提醒，不是概率");
  }
  if (hot){
    neg.push("不是「涨停多就有主线」——涨停池只可回溯 15 个交易日，" + T.zt.more.n + " 个次日样本，" +
             (rvMkHas(T.zt.more.p) ? T.zt.more.p + "%" : "样本不足 n=" + T.zt.more.n + "，不给概率"));
  }
  if (!neg.length) neg.push("不是「结构没到极端就没有风险」——三条指标都只是频率，不构成方向判断");

  if (st.zt) ev.push("情绪：涨停 " + st.zt.tc + " 家 / 最高 " + st.zt.maxLb + " 板 / 曾炸板 " + rvMkPct(st.zt.zbRatio, 1) +
                     "% / 近 " + st.zt.n + " 日分位 " + (rvMkHas(st.zt.pctRank) ? st.zt.pctRank + "%" : "—"));
  if (st.vol) ev.push("量能：今日 " + rvMkVolY(st.vol.v) + " 亿（近 " + st.vol.n + " 日分位 " + st.vol.rank + "%），5 日均 " +
                      rvMkVolY(st.vol.ma5) + " 亿、量比 " + rvMkPct(st.vol.ratio, 2));
  if (st.flow) ev.push("主力（离线口径）：今日 " + rvMkYi(st.flow.main) + " 亿（近 " + st.flow.n + " 日分位 " + st.flow.rank +
                       "%），5 日累计 " + rvMkYi(st.flow.sum5) + " 亿");
  if (rvMkHas(st.qavg)) ev.push("基差：季月四品种等权 " + rvMkPct(st.qavg) + "%" + (st.qseqShort
                                 ? "（现货历史被新浪限流，只到快照这一根，分位不出）"
                                 : "（近 " + (st.qseq ? st.qseq.length : 0) + " 日里有 " +
                                   (rvMkHas(st.qdepth) ? st.qdepth + "%" : "—") + " 的交易日比今天更深）"));
  return { head: head, not: neg.join("；"), ev: ev };
}

/* ---------- 三条可判定命题 ---------- */
function rvMkItems(st){
  var items = [], T = RV_MK_TABLE;
  if (st.vol) items.push({
    k: "F5", name: "量能",
    claim: "明日上证成交量会不会比今日更高（今日 " + rvMkVolY(st.vol.v) + " 亿，近 " + st.vol.n + " 日分位 " + st.vol.rank + "%）",
    op: "vol_gt", ref: st.vol.v, hit: null, actual: null,
    p: st.vol.p, n: st.vol.pn, basis: "近 " + st.vol.n + " 个交易日同口径自算"
  });
  if (st.flow) items.push({
    k: "F5b", name: "主力",
    claim: "明日上证主力净额会不会比今日更流入（今日 " + rvMkYi(st.flow.main) + " 亿）",
    op: "flow_gt", ref: st.flow.main, hit: null, actual: null,
    p: T.flow.amt_gt.p, n: T.flow.amt_gt.n, basis: T.flow.amt_gt.note
  });
  if (st.zt) items.push({
    k: "F6", name: "情绪",
    claim: "明日涨停家数会不会多于今日（今日 " + st.zt.tc + " 家）",
    op: "zt_gt", ref: st.zt.tc, hit: null, actual: null,
    p: T.zt.more.p, n: T.zt.more.n, basis: T.zt.more.note
  });
  if (rvMkHas(st.qavg)) items.push({
    k: "F7", name: "基差",
    claim: "明日季月平均贴水会不会比今日更深（今日 " + rvMkPct(st.qavg) + "%）",
    op: "bas_deeper", ref: st.qavg, hit: null, actual: null,
    p: T.bas.deeper.p, n: T.bas.deeper.n, basis: T.bas.deeper.note
  });
  return items;
}

/* ---------- 次日结算 ---------- */
function rvMkSettle(pack){
  var led = rvMkLoad(), stat = rvMkStatLoad(), changed = 0, dirty = 0, i, j;
  var fl = pack.flow || [], zc = pack.ztCache || {}, irows = (pack.idx && pack.idx.rows) || [];
  var qs = (pack.fut && pack.idx4) ? rvMkQAvg(pack.fut, pack.idx4) : [];
  var qmap = {};
  for (j = 0; j < qs.length; j++) qmap[qs[j].d] = qs[j].r;
  for (i = 0; i < led.length; i++){
    var b = led[i];
    if (!b || b.settled || !b.items || !b.items.length) continue;
    for (j = 0; j < b.items.length; j++){
      var it = b.items[j];
      if (it.hit !== null && it.hit !== undefined) continue;
      var ok = null, act = null, sd = null, q;
      if (it.op === "vol_gt"){
        var k0 = -1;
        for (q = 0; q < irows.length; q++) if (irows[q].d === b.asof) { k0 = q; break; }
        if (k0 >= 0 && irows[k0 + 1]) {
          sd = irows[k0 + 1].d;
          ok = +irows[k0 + 1].v > it.ref;
          act = rvMkVolY(irows[k0 + 1].v) + " 亿";
        }
      } else if (it.op === "flow_gt"){
        var k1 = -1, k2 = -1;
        for (q = 0; q < fl.length; q++){
          if (fl[q].d === b.asof) k1 = q;
          if (k1 >= 0 && q > k1) { k2 = q; break; }
        }
        if (k1 >= 0 && k2 >= 0 && fl[k1 + 1]) {
          sd = fl[k1 + 1].d;
          ok = fl[k1 + 1].main > it.ref;
          act = rvMkYi(fl[k1 + 1].main) + " 亿";
        }
      } else if (it.op === "zt_gt"){
        var cur = zc[rvMkYmd(b.asof)];
        var keys = Object.keys(zc).sort(), nxt = null;
        for (q = 0; q < keys.length; q++) if (keys[q] > rvMkYmd(b.asof)) { nxt = zc[keys[q]]; break; }
        if (cur && nxt && nxt.tc) {
          sd = rvMkDash(nxt.date);
          ok = nxt.tc > it.ref;
          act = nxt.tc + " 家";
        }
      } else if (it.op === "bas_deeper"){
        var ks = Object.keys(qmap).sort(), after = null;
        for (q = 0; q < ks.length; q++) if (ks[q] > b.asof) { after = ks[q]; break; }
        if (after !== null) {
          sd = after;
          ok = qmap[after] < it.ref;
          act = rvMkPct(qmap[after]) + "%";
        }
      }
      if (ok === null) {
        /* 老台账里那条「主力净额」：本环境取不到 fflow，永远结不了账，标成未判并放过，
           否则它会一直挂在「待明日判定」上，把 settled 卡死。 */
        if (it.op === "flow_gt" && !fl.length) { it.skip = "主力净额本环境取不到（CORS），这条不判"; dirty++; }
        else if (sd) { it.skip = "次日数据口径不一致，不判"; dirty++; }
        continue;
      }
      it.hit = ok; it.actual = act; it.settle_date = sd;
      stat[it.k] = stat[it.k] || { n: 0, hit: 0 };
      stat[it.k].n++; if (ok) stat[it.k].hit++;
      changed++;
    }
    var allDone = true;
    for (var z2 = 0; z2 < b.items.length; z2++){
      if (b.items[z2].hit === null || b.items[z2].hit === undefined) {
        if (!b.items[z2].skip) allDone = false;
      }
    }
    if (allDone) { if (!b.settled) { b.settled = true; dirty++; } }
  }
  if (changed || dirty){ rvMkSave(led); }
  if (changed) rvMkStatSave(stat);
  return { changed: changed, stat: stat };
}

function rvMkStatLine(){
  var st = rvMkStatLoad(), ks = ["F5", "F5b", "F6", "F7"], nm = { F5: "量能", F5b: "主力", F6: "情绪", F7: "基差" };
  var parts = [], tot = 0, hit = 0;
  for (var i = 0; i < ks.length; i++){
    var s = st[ks[i]];
    if (s && s.n > 0){
      parts.push(nm[ks[i]] + " " + s.hit + "/" + s.n + "（" + Math.round(s.hit / s.n * 100) + "%）");
      tot += s.n; hit += s.hit;
    }
  }
  if (!parts.length) return "本机还没有已结算的结构命题——下一个交易日收盘后再打开这一页，这几条会被自动判掉并计进这里。";
  return "本机累计：" + parts.join(" · ") + "；合计 " + hit + "/" + tot +
         (tot ? "（" + Math.round(hit / tot * 100) + "%）" : "");
}

/* ---------- 渲染 ---------- */
function rvMkHtml(st, items){
  var h = '<div class="card" style="margin:0 0 10px">';
  if (!st.ok){
    h += '<div style="font-size:11.5px;color:#8a5200;line-height:1.7">结构三件这次都没取到（涨停池 / 上证日线量能 / 期指基差）。' +
         '这三块要靠外网接口，取不到就不出数——不拿旧数字凑。点「联网刷新盘面数据」后再点一次「生成复盘」。</div></div>';
    return h;
  }
  var tone = rvMkTone(st);
  h += '<div style="font-size:13px;font-weight:600;color:#22303c;line-height:1.6">定调：' + esc(tone.head) + '</div>';
  if (tone.not) h += '<div style="font-size:11.5px;color:#b3261e;line-height:1.75;margin-top:3px">' + esc(tone.not) + '</div>';
  for (var e = 0; e < tone.ev.length; e++)
    h += '<div style="font-size:11px;color:#6b7078;line-height:1.75">· ' + esc(tone.ev[e]) + '</div>';

  /* 三行明细 */
  h += '<div style="margin-top:6px;font-size:11px;color:#4a5560;line-height:1.75">';
  if (st.zt){
    var hy = [];
    for (var t = 0; t < st.zt.top.length; t++) hy.push(st.zt.top[t][0] + " " + st.zt.top[t][1] + " 家");
    h += '<div>情绪：涨停 <b>' + st.zt.tc + '</b> 家（同口径近 ' + st.zt.n + ' 日分位 ' +
         (rvMkHas(st.zt.pctRank) ? st.zt.pctRank + '%' : '—') + '）· 最高 <b>' + st.zt.maxLb + '</b> 板 · 曾炸板 <b>' +
         rvMkPct(st.zt.zbRatio, 1) + '%</b>' + (hy.length ? ' · 行业 ' + hy.join(" / ") : '') + '</div>';
  }
  if (st.vol){
    h += '<div>量能：今日 <b>' + rvMkVolY(st.vol.v) + ' 亿</b>（近 ' + st.vol.n + ' 日分位 ' + st.vol.rank + '%）· 5 日均 ' +
         rvMkVolY(st.vol.ma5) + ' 亿 · 20 日均 ' + rvMkVolY(st.vol.ma20) + ' 亿 · 量比 <b>' + rvMkPct(st.vol.ratio, 2) +
         '</b>' + (rvMkHas(st.vol.p) ? ' · 次日更放量 ' + st.vol.p + '%（n=' + st.vol.pn + '）' : '') + '</div>';
  }
  if (st.flow){
    h += '<div>主力（离线口径）：<b>' + rvMkYi(st.flow.main) + ' 亿</b>（超大 ' + rvMkYi(st.flow.sup) + ' / 大 ' + rvMkYi(st.flow.big) +
         ' / 中 ' + rvMkYi(st.flow.mid) + ' / 小 ' + rvMkYi(st.flow.small) + '）· 5 日累计 ' + rvMkYi(st.flow.sum5) +
         ' 亿 · 近 ' + st.flow.n + ' 日分位 ' + st.flow.rank + '%</div>';
  }
  if (st.bas){
    var bl = [];
    for (var b2 = 0; b2 < st.bas.length; b2++){
      var x2 = st.bas[b2];
      bl.push((x2.q ? "季月 " : "当月 ") + x2.sym + ' ' + (x2.basis >= 0 ? "+" : "") + x2.basis.toFixed(1) +
              '（' + x2.rate.toFixed(2) + '%）');
    }
    h += '<div>基差：' + bl.join(' · ') + '</div>';
    if (rvMkHas(st.qavg))
      h += '<div>季月等权 <b>' + rvMkPct(st.qavg) + '%</b>' + (st.qseqShort
             ? ' · 现货历史这次被新浪限流，只有今天这一根快照点：分位与「比今天更深的比例」不出（1 根不硬算），基差表照出'
             : ' · 近 ' + (st.qseq ? st.qseq.length : 0) + ' 日里有 <b>' +
               (rvMkHas(st.qdepth) ? st.qdepth + '%' : '—') + '</b> 的交易日比今天更深（越接近 100% = 今天越浅）') + '</div>';
  }
  h += '</div>';
  h += '<div style="font-size:10px;color:#8a8a8a;line-height:1.7;margin-top:4px">口径：' + esc(st.srcs.join(" · ")) +
       ' · 交易日 ' + esc(st.asof) + ' · 涨停池只认东财这一口径，与人工复盘的「涨停家数」可能差 ST/新股/北交所 · ' +
       '「资金」用上证日线成交量（新浪 volume 原值/1e8 亿）：主力净额的 push2his 接口在浏览器里被 CORS 挡死，取不到就降级成量能，绝不拿构造数顶位';
  if (st.flowStale) h += ' · 资金流最新只到 ' + esc(st.flowStale) + '（今日还没更新），相关命题按当日口径不混算';
  h += '</div></div>';

  h += '<div style="font-size:11px;color:#4a5560;line-height:1.75;margin:6px 0 4px">结构命题也只写<b>可判定</b>的：下一个交易日收盘后打开这一页，用真实日线量能 / 涨停池 / 期指日线自动判命中，累计写本机台账。</div>';
  for (var i2 = 0; i2 < items.length; i2++){
    var it = items[i2];
    var tag = (it.hit === true) ? "命中" : (it.hit === false ? "未中" : (it.skip ? "未判" : "待明日判定"));
    var col = (it.hit === true) ? "#137333" : (it.hit === false ? "#b3261e" : "#6b7078");
    h += '<div class="cand ' + (i2 === 0 ? "buy" : "watch") + '">';
    h += '<span class="tag">' + esc(it.name) + ' · ' + esc(tag) + '</span>';
    h += '<div style="margin-top:2px">' + esc(it.claim) + '</div>';
    h += '<div style="font-size:10.5px;color:#6b7078;line-height:1.65;margin-top:2px">同类历史命中率 <b style="color:' + col + '">' +
         (rvMkHas(it.p) ? (it.p + '%') : '样本不足 n=' + it.n) + '</b>（' + esc(it.basis || "") + '，n=' + it.n + '）' +
         (it.actual !== null && it.actual !== undefined ? ' · 实际 ' + esc(String(it.actual)) : '') +
         (it.skip ? ' · ' + esc(it.skip) : '') + '</div>';
    h += '</div>';
  }
  h += '<div style="font-size:10.5px;color:#6b7078;line-height:1.75;margin-top:6px">' + esc(rvMkStatLine()) + '</div>';
  h += '<div style="font-size:10px;color:#8a8a8a;line-height:1.65;margin-top:4px">样本：' + esc(RV_MK_TABLE.src) +
       '。命中率只说明「同类状态下这件事过去发生的频率」，不是对明天的预测；n&lt;30 一律不给概率。</div>';
  return h;
}

/* ---------- 取数 + 渲染 ---------- */
function rvMkSinaIdxUrl(sym, len){
  return "https://quotes.sina.cn/cn/api/jsonp_v2.php/var%20__MKVAR__=/CN_MarketDataService.getKLineData?symbol="
    + sym + "&scale=240&ma=no&datalen=" + (len || 220);
}
function rvMkFutUrl(sym){
  return "https://stock2.finance.sina.com.cn/futures/api/jsonp.php/var%20__MKVAR__=/InnerFuturesNewService.getDailyKLine?symbol=" + sym;
}
function rvMkZtUrl(ymd){
  return "https://push2ex.eastmoney.com/getTopicZTPool?ut=7eea3edcaed734bea9cbfc24409ed989&dpt=wz.ztzt"
       + "&Pageindex=0&pagesize=200&sort=fbt%3Aasc&date=" + ymd;
}
/* 现货指数快照（腾讯，ACAO=*，一条请求拿四个指数）：新浪历史被限流时用它兜住「今日基差」 */
function rvMkSpotUrl(){
  return "https://qt.gtimg.cn/q=sh000300,sh000905,sh000852,sh000016";
}
function rvMkParseSpot(t){
  var s = String(t || ""), out = { d: null, m: {} };
  var re = /v_(sh\d{6})="([^"]*)"/g, m;
  while ((m = re.exec(s))){
    var f = m[2].split("~");
    if (f.length < 31) continue;
    var px = +f[3], ts = String(f[30] || "");
    if (!isFinite(px) || px <= 0) continue;
    out.m[m[1]] = px;
    if (ts.length >= 8 && (!out.d || ts.slice(0, 8) > out.d.replace(/-/g, "")))
      out.d = ts.slice(0, 4) + "-" + ts.slice(4, 6) + "-" + ts.slice(6, 8);
  }
  return (out.d && Object.keys(out.m).length) ? out : null;
}
var RV_MK_FLOW_URL = "https://push2his.eastmoney.com/api/qt/stock/fflow/kline/get?lmt=0&klt=101&secid=1.000001"
  + "&fields1=f1,f2,f3,f7&fields2=f51,f52,f53,f54,f55,f56,f57,f58,f59,f60,f61,f62,f63,f64,f65";

function rvMkIdxMap(rows){
  var m = {};
  if (!rows || !rows.length) return m;
  for (var i = 0; i < rows.length; i++) if (rows[i] && rows[i].d) m[rows[i].d] = rows[i].c;
  return m;
}

/* 串行池：一条一条发。9 条在新浪每个只要 60ms，但页面自己同时在 quotes.sina.cn 上拉几十根个股日线，
   连着发会被限流（表现：脚本标签 200 但变元没赋值 → 「JSONP 无数据」），所以给一个 gap 让每条之间喘口气，
   失败再等 1.4 秒重试一次。收尾兜底：到最后还是空洞一律记 ok:false，绝不让 undefined 悄悄变成「数据齐了」。 */
function rvMkPool(items, limit, done, gap){
  var out = new Array(items.length), i = 0, running = 0, lim = gap ? 1 : (limit || 1);
  function pump(){
    if (i >= items.length && running === 0) { done(out); return; }
    while (running < lim && i < items.length){
      var idx = i++;
      running++;
      start(it(idx));
    }
  }
  function it(k){ return items[k]; }
  function start(item){
    (function(n){
      function go(){
        n++;
        rvMkFetch(item.url, item.tag, function(t, used){
          var v = null;
          try { v = t ? item.parser(t) : null; } catch (e) { v = null; }
          if ((v === null || v === undefined) && n < 2) { setTimeout(go, 1400); return; }
          out[item.ix] = { ok: v !== null && v !== undefined, val: v, tag: used };
          running--;
          if (gap) setTimeout(pump, gap); else pump();
        });
      }
      go();
    })(0);
  }
  for (var q = 0; q < items.length; q++) items[q].ix = q;
  pump();
}

function rvMkFetchAll(){
  var items = [];
  function j(url, tag, parser){ items.push({ url: url, tag: tag, parser: parser }); }
  /* 指数（基差用） */
  j(rvMkSinaIdxUrl("sh000300"), "沪深300日线", rvFcParseSina);
  j(rvMkSinaIdxUrl("sh000905"), "中证500日线", rvFcParseSina);
  j(rvMkSinaIdxUrl("sh000852"), "中证1000日线", rvFcParseSina);
  j(rvMkSinaIdxUrl("sh000016"), "上证50日线", rvFcParseSina);
  /* 期指 */
  j(rvMkFutUrl("IF2703"), "期指IF2703", rvMkParseFut);
  j(rvMkFutUrl("IC2703"), "期指IC2703", rvMkParseFut);
  j(rvMkFutUrl("IH2703"), "期指IH2703", rvMkParseFut);
  j(rvMkFutUrl("IM2703"), "期指IM2703", rvMkParseFut);
  j(rvMkFutUrl("IF2701"), "期指IF2701", rvMkParseFut);
  function pack(arr){
    var out = { idx4: {}, fut: {}, flow: null, tags: [], ztCache: rvMkZtCache() };
    var names = ["HS300", "ZZ500", "ZZ1000", "SZ50", "IF2703", "IC2703", "IH2703", "IM2703", "IF2701"];
    for (var k = 0; k < arr.length; k++){
      if (!arr[k] || !arr[k].ok) continue;
      out.tags.push(arr[k].tag);
      if (k === 0) out.idx4.IF = rvMkIdxMap(arr[k].val);
      if (k === 1) out.idx4.IC = rvMkIdxMap(arr[k].val);
      if (k === 2) out.idx4.IM = rvMkIdxMap(arr[k].val);
      if (k === 3) out.idx4.IH = rvMkIdxMap(arr[k].val);
      if (k >= 4) out.fut[names[k]] = arr[k].val;
    }
    return out;
  }
  function has4(o){
    var ks = ["IF", "IC", "IM", "IH"], i;
    for (i = 0; i < ks.length; i++) if (!o.idx4[ks[i]] || !Object.keys(o.idx4[ks[i]]).length) return false;
    return true;
  }
  return new Promise(function(res){
    rvMkPool(items, 1, function(arr){
      var i, o = pack(arr), bad = [];
      for (i = 0; i < items.length; i++) if (!arr[i]) bad.push(i);
      function tail(){
        if (has4(o)) { res(o); return; }
        /* 现货历史被限流：用腾讯快照兜住「今日基差」，只缺分位，绝不缺今日数字 */
        rvMkFetch(rvMkSpotUrl(), "指数快照", function(t){
          var sp = null;
          try { sp = t ? rvMkParseSpot(t) : null; } catch (e) { sp = null; }
          if (sp){
            var map = { IF: "sh000300", IC: "sh000905", IM: "sh000852", IH: "sh000016" }, f = 0;
            for (var k2 in map){
              if (o.idx4[k2] && Object.keys(o.idx4[k2]).length) continue;
              var px = sp.m[map[k2]];
              if (!isFinite(px)) continue;
              var one = {}; one[sp.d] = px; o.idx4[k2] = one; f++;
            }
            if (f) { o.tags.push("指数快照 腾讯"); o.spotOnly = sp.d; }
          }
          res(o);
        });
      }
      if (!bad.length) { tail(); return; }
      var retry = bad.map(function(ix){ return items[ix]; });
      rvMkPool(retry, 1, function(arr2){
        for (i = 0; i < bad.length; i++){
          var x = arr2[i];
          if (!x || !x.ok) x = { ok: false, val: null, tag: items[bad[i]].tag };
          arr[bad[i]] = x;
        }
        for (i = 0; i < arr.length; i++) if (!arr[i]) arr[i] = { ok: false, val: null, tag: items[i].tag };
        o = pack(arr);
        tail();
      }, 300);
    }, 320);
  });
}

/* 涨停池补缓存：用上证日线最近 9 个交易日，缺哪天补哪天（逐日一次，请求串行） */
function rvMkFillZt(idxRows, cache, done){
  var ds = [], i;
  for (i = Math.max(0, idxRows.length - 9); i < idxRows.length; i++) ds.push(idxRows[i].d);
  var need = [];
  for (i = 0; i < ds.length; i++) if (!cache[rvMkYmd(ds[i])]) need.push(ds[i]);
  if (!need.length) { done(cache); return; }
  var k = 0;
  function step(){
    if (k >= need.length) { done(cache); return; }
    var d = need[k++];
    rvMkFetch(rvMkZtUrl(rvMkYmd(d)), "涨停池 " + d, function(t){
      try {
        var z = t ? rvMkParseZt(t) : null;
        if (z && z.tc) cache[rvMkYmd(d)] = { date: rvMkYmd(d), tc: z.tc, maxLb: z.maxLb, zbRatio: z.zbRatio, top: z.top };
      } catch (e) {}
      step();
    });
  }
  step();
}

function rvMkData(){
  if (_rvMkRun) return _rvMkRun;
  var p = rvFcIdxDaily().then(function(idxPack){
    return rvMkFetchAll().then(function(pack){
      pack.idx = idxPack;
      var cache = pack.ztCache || {};
      return new Promise(function(res){
        rvMkFillZt(idxPack.rows || [], cache, function(c2){
          pack.ztCache = c2;
          rvMkZtSave(c2);
          res(pack);
        });
      });
    });
  });
  _rvMkRun = p;
  p.then(function(){ if (_rvMkRun === p) _rvMkRun = null; },
         function(){ if (_rvMkRun === p) _rvMkRun = null; });
  return p;
}

function rvMkPaint(){
  var box = $("rvMkBox");
  if (!box) return;
  rvMkData().then(function(pack){
    var st = rvMkState(pack);
    if (!st.ok){
      box.innerHTML = '<div style="font-size:11px;color:#8a5200;line-height:1.7">结构三件这次都没取到（涨停池 / 上证日线量能 / 期指基差）。' +
        '这三块要外网接口，取不到就不出数——不拿旧数字凑。点「联网刷新盘面数据」后再点一次「生成复盘」。</div>';
      return;
    }
    try { rvMkSettle(pack); } catch (e) { console.error("mk settle", e); }
    var led = rvMkLoad(), cur = null;
    for (var i = 0; i < led.length; i++) if (led[i] && led[i].asof === st.asof) cur = led[i];
    if (!cur){
      cur = { asof: st.asof, created: agLocalStamp(), settled: false, items: rvMkItems(st) };
      led.push(cur);
      rvMkSave(led);
    }
    box.innerHTML = rvMkHtml(st, cur.items);
  }).catch(function(e){
    box.innerHTML = '<div style="font-size:11px;color:#8a5200;line-height:1.7">结构数据没取到（' + esc(String((e && e.message) || e)) +
      '）。涨停池/上证日线/期指日线都要真实返回才算数，不拼假数据。</div>';
  });
}
window.rvMkPaint = rvMkPaint;
window.rvMkState = rvMkState;
window.rvMkItems = rvMkItems;
window.rvMkSettle = rvMkSettle;
window.rvMkParseZt = rvMkParseZt;
window.rvMkParseFlow = rvMkParseFlow;
window.rvMkParseFut = rvMkParseFut;
window.rvMkBasisRows = rvMkBasisRows;
window.rvMkQAvg = rvMkQAvg;
window.rvMkDepthPct = rvMkDepthPct;
window.rvMkTone = rvMkTone;
window.rvMkVolState = rvMkVolState;
window.rvMkVolY = rvMkVolY;
window.rvMkSinaIdxUrl = rvMkSinaIdxUrl;
window.rvMkFutUrl = rvMkFutUrl;
window.rvMkZtUrl = rvMkZtUrl;
window.rvMkSpotUrl = rvMkSpotUrl;
window.rvMkParseSpot = rvMkParseSpot;
window.rvMkJsonp = rvMkJsonp;
window.rvMkFetch = rvMkFetch;
window.rvMkFetchAll = rvMkFetchAll;
window.rvMkPool = rvMkPool;
window.rvMkFillZt = rvMkFillZt;
window.rvMkHtml = rvMkHtml;
window.rvMkStatLine = rvMkStatLine;
window.rvMkIdxMap = rvMkIdxMap;
window.rvMkHas = rvMkHas;
window.rvMkYi = rvMkYi;
window.rvMkPct = rvMkPct;
window.rvMkDash = rvMkDash;
window.RV_MK_FLOW_URL = RV_MK_FLOW_URL;
window._RV_MK_TABLE = RV_MK_TABLE;
