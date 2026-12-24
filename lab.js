/* lab.js — v1.60.377 复盘实验室
 * 通达信本地数据（.day/.lc1/.lc5）只读解析 → 同屏看 / 逐根回放 / 结构事件雷达 / 练习
 * 不引入原生 DLL，不改引擎判据；分析全部走现有 chan.js。
 */
(function(){
"use strict";
var $ = function(id){ return document.getElementById(id); };
var S = {
  data: {},
  files: 0,
  code: null,
  replay: null,
  timer: null,
  radar: [],
  radarBase: null,
  practice: null,
  lookLevel: "day",
  lookDir: "down"
};
/* v1.60.377：级别梯不再是日/5/1 三窗，而是 年→月→周→日→30分钟→5分钟→1分钟。
   30分钟由 5分钟×6（无5分钟时用1分钟×30）合成；周/月/年由日线（月线在线源）聚合。 */
var TF = { year: "年线", month: "月线", week: "周线", day: "日线", m30: "30分钟", lc5: "5分钟", lc1: "1分钟" };
var TF_ORDER = ["year", "month", "week", "day", "m30", "lc5", "lc1"];
window.LAB = S;

function metaOf(item, tf){
  return (item && item.meta && item.meta[tf]) ? item.meta[tf] : { kind: "local", src: "本地", adj: "不复权" };
}
function analysisOpts(sym, tf){
  var m = metaOf(S.data[sym], tf);
  return { stock: sym, code: sym, level: TF[tf], data_source: (m.kind === "online" ? "online" : "tdx-local"), adjust: m.adjust || null };
}
function adjShort(adj){
  var t = String(adj || "");
  if (/前复权/.test(t)) return "前复权";
  if (/不复权/.test(t)) return "不复权";
  return t || "口径未标注";
}
function srcShort(m){
  if (!m) return "本地";
  var base = m.kind === "online" ? ("在线 · " + (m.src || "未标注") + " · " + adjShort(m.adj)) : "本地 · 通达信 · 不复权";
  return base + (m.derived ? (" · " + (m.how || "派生")) : "");
}
function fmtStamp(ts){
  if (!ts) return "";
  var d = new Date(ts);
  return pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + " " + pad2(d.getHours()) + ":" + pad2(d.getMinutes());
}

function esc(s){ return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); }
function pad2(n){ return (n < 10 ? "0" : "") + n; }
function fmtNum(v, d){
  if (v == null || !isFinite(v)) return "—";
  return Number(v).toFixed(d == null ? 2 : d);
}
function dateStr(y,m,d){ return y + "-" + pad2(m) + "-" + pad2(d); }

/* ---------- 通达信二进制 ---------- */
function dayDate(n){
  var y = Math.floor(n / 10000), m = Math.floor(n / 100) % 100, d = n % 100;
  if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  return dateStr(y,m,d);
}
function lcDate(dv, off){
  var d = dv.getUint16(off, true), t = dv.getUint16(off + 2, true);
  var y = Math.floor(d / 2048) + 2004, m = Math.floor((d % 2048) / 100), day = (d % 2048) % 100;
  if (y < 2004 || y > 2100 || m < 1 || m > 12 || day < 1 || day > 31) return null;
  return dateStr(y,m,day) + " " + pad2(Math.floor(t / 60)) + ":" + pad2(t % 60);
}
function dayScale(sym){
  /* 与通达信本地文件口径一致：股票 /100，基金/债券按品种位数。 */
  var s = String(sym || "").toLowerCase();
  if (/^(sh(5|900)|sz1[568])/.test(s)) return 1000;
  if (/^(sh(11|13|20)|sz1[23])/.test(s)) return 10000;
  return 100;
}
function isIndexSym(sym){ return /^(sh(000|999|88)|sz399|bj899)/.test(String(sym || "").toLowerCase()); }

function parseDay(buf, sym){
  if (!buf || buf.byteLength === 0) throw new Error("文件为空");
  if (buf.byteLength % 32 !== 0) throw new Error("文件长度不是 32 字节的整数倍（可能还在下载）");
  var dv = new DataView(buf), n = buf.byteLength / 32, sc = dayScale(sym), out = [];
  for (var i = 0; i < n; i++){
    var o = i * 32, dt = dayDate(dv.getUint32(o, true));
    if (!dt) continue;
    var open = dv.getUint32(o + 4, true) / sc;
    var high = dv.getUint32(o + 8, true) / sc;
    var low  = dv.getUint32(o + 12, true) / sc;
    var close= dv.getUint32(o + 16, true) / sc;
    var amount = dv.getFloat32(o + 20, true);
    var vol = isIndexSym(sym) ? 0 : dv.getUint32(o + 24, true);
    if (!(low > 0 && high >= low && high < 1e7)) continue;
    if (high < Math.max(open, close) || low > Math.min(open, close)) continue;
    out.push({ date: dt, open: open, high: high, low: low, close: close, volume: vol, amount: amount });
  }
  if (out.length < 10) throw new Error("有效 K 线不足 10 根");
  return out;
}
function parseLc(buf, sym, tf){
  if (!buf || buf.byteLength === 0) throw new Error("文件为空");
  if (buf.byteLength % 32 !== 0) throw new Error("文件长度不是 32 字节的整数倍（可能还在下载）");
  var dv = new DataView(buf), n = buf.byteLength / 32, out = [];
  for (var i = 0; i < n; i++){
    var o = i * 32, dt = lcDate(dv, o);
    if (!dt) continue;
    var open = dv.getFloat32(o + 4, true);
    var high = dv.getFloat32(o + 8, true);
    var low  = dv.getFloat32(o + 12, true);
    var close= dv.getFloat32(o + 16, true);
    var amount = dv.getFloat32(o + 20, true);
    var vol = dv.getUint32(o + 24, true);
    if (!(low > 0 && high >= low && high < 1e7)) continue;
    if (high < Math.max(open, close) || low > Math.min(open, close)) continue;
    out.push({ date: dt, open: open, high: high, low: low, close: close, volume: vol, amount: amount });
  }
  if (out.length < 10) throw new Error("有效 K 线不足 10 根");
  return out;
}
function readBuf(file){
  if (file.arrayBuffer) return file.arrayBuffer();
  return new Promise(function(resolve, reject){
    var r = new FileReader();
    r.onload = function(){ resolve(r.result); };
    r.onerror = function(){ reject(new Error("文件读取失败")); };
    r.readAsArrayBuffer(file);
  });
}
function symbolOf(fname){
  var m = /(?:^|[\\/])(sh|sz|bj)?(\d{6})\.(day|lc1|lc5)$/i.exec(String(fname || ""));
  if (!m) return null;
  var code = m[2], mk = (m[1] || "").toLowerCase();
  if (!mk){
    if (/^(60|68|90)/.test(code)) mk = "sh";
    else if (/^(43|83|87|92)/.test(code)) mk = "bj";
    else mk = "sz";
  }
  return { sym: mk + code, tf: m[3].toLowerCase() };
}
function dataSummary(){
  var syms = Object.keys(S.data).sort(), periods = 0, bars = 0, local = 0, online = 0, derived = 0, srcs = {};
  syms.forEach(function(s){
    ensureDerived(s);
    var item = S.data[s], p = Object.keys(item.periods); periods += p.length;
    p.forEach(function(k){
      bars += item.periods[k].length;
      var m = metaOf(item, k);
      if (m.derived) derived++;
      if (m.kind === "online"){ online++; srcs[(m.src || "在线") + " · " + adjShort(m.adj)] = 1; }
      else local++;
    });
  });
  if (!syms.length) return "尚未导入或拉取数据。";
  var kind = (local && online) ? ("本地 " + local + " 个周期 / 在线 " + online + " 个周期")
    : (online ? ("在线 " + online + " 个周期") : ("本地 " + local + " 个周期"));
  var names = Object.keys(srcs).slice(0, 2).join("、"), latest = 0;
  syms.forEach(function(s){ Object.keys(S.data[s].periods).forEach(function(k){ var m = metaOf(S.data[s], k); if (m.at && m.at > latest) latest = m.at; }); });
  return "已载入 <b>" + syms.length + "</b> 个标的 / <b>" + periods + "</b> 个周期 / <b>" + bars + "</b> 根 K 线。" +
    (derived ? "其中 <b>" + derived + "</b> 个由大周期聚合或分钟合成。" : "") +
    "数据源：" + esc(kind) + (names ? "（" + esc(names) + "）" : "") + (latest ? " · " + fmtStamp(latest) : "") + "。";
}

/* ---------- 级别派生：30分钟 / 周 / 月 / 年 ---------- */
function aggHigher(bars, period){
  return loadKlines(aggKlines(barsToCsv(bars), period));
}
function agg30m(bars){
  var groups = {}, order = [];
  bars.forEach(function(b){
    var m = /^(\d{4}-\d{2}-\d{2})\s+(\d{2}):(\d{2})/.exec(String(b.date || ""));
    if (!m) return;
    var mins = (+m[2]) * 60 + (+m[3]);
    /* 分钟线时间戳是「K 线结束时间」：09:35—10:00 应归入 09:30 这根 30 分钟，
       所以减 1 分钟再分桶；否则 09:35—09:55 和 10:00 会被拆成两根错位的 30 分钟。 */
    var bucket = Math.floor((mins - 1) / 30) * 30;
    var key = m[1] + " " + pad2(Math.floor(bucket / 60)) + ":" + pad2(bucket % 60);
    var g = groups[key];
    if (!g){
      g = groups[key] = { date: key, open: b.open, high: b.high, low: b.low, close: b.close, volume: 0, amount: 0, _o: order.length };
      order.push(key);
    } else {
      g.high = Math.max(g.high, b.high);
      g.low = Math.min(g.low, b.low);
      g.close = b.close;
    }
    g.volume += (+b.volume || 0);
    g.amount += (+b.amount || 0);
  });
  return order.map(function(k){ return groups[k]; });
}
function ensureDerived(sym){
  var item = S.data[sym];
  if (!item) return;
  item.periods = item.periods || {};
  item.meta = item.meta || {};
  var p = item.periods, m = item.meta;
  function put(tf, bars, from, how){
    if (!bars || bars.length < 3) return false;
    p[tf] = bars;
    var bm = metaOf(item, from);
    m[tf] = { kind: bm.kind || "local", src: bm.src || "通达信", adj: bm.adj || "不复权",
      at: bm.at || Date.now(), derived: true, from: from, how: how };
    return true;
  }
  function dropDerived(tf){
    if (m[tf] && m[tf].derived){ delete p[tf]; delete m[tf]; }
  }
  if (p.day){
    try { put("week", aggHigher(p.day, "week"), "day", "日线聚合"); } catch (e) { dropDerived("week"); }
    if (!p.month || (m.month && m.month.derived)){
      try { put("month", aggHigher(p.day, "month"), "day", "日线聚合"); } catch (e) { dropDerived("month"); }
    }
  }
  var monthBase = p.month || p.day;
  if (monthBase){
    try {
      put("year", aggHigher(monthBase, "year"), p.month ? "month" : "day", p.month ? "月线聚合" : "日线聚合");
    } catch (e) { dropDerived("year"); }
  }
  if (p.lc5 || p.lc1){
    var base = p.lc5 ? "lc5" : "lc1";
    try {
      put("m30", agg30m(p[base]), base, TF[base] + "×" + (base === "lc5" ? 6 : 30) + "合成");
    } catch (e) { dropDerived("m30"); }
  }
}

function refreshSelectors(){
  var syms = Object.keys(S.data).sort();
  var code = $("labCodeSel"), replay = $("labReplaySel");
  if (!code || !replay) return;
  syms.forEach(ensureDerived);
  var keepCode = code.value, keepReplay = replay.value;
  code.innerHTML = syms.map(function(s){ return '<option value="' + esc(s) + '">' + esc(s) + '</option>'; }).join("");
  var opts = [];
  syms.forEach(function(s){
    TF_ORDER.forEach(function(tf){
      if (S.data[s].periods[tf]) opts.push('<option value="' + esc(s + "|" + tf) + '">' + esc(s + " · " + TF[tf]) + '（' + S.data[s].periods[tf].length + ' 根）</option>');
    });
  });
  replay.innerHTML = opts.join("");
  S.code = (keepCode && S.data[keepCode]) ? keepCode : (syms[0] || null);
  if (S.code) code.value = S.code;
  if (keepReplay && S.data[(keepReplay.split("|")[0])] && S.data[keepReplay.split("|")[0]].periods[keepReplay.split("|")[1]]) {
    replay.value = keepReplay;
    setReplayDataset(keepReplay);
  } else if (replay.options.length){
    var def = (syms[0] && S.data[syms[0]].periods.day) ? (syms[0] + "|day") : replay.options[0].value;
    setReplayDataset(def);
  }
  initLevelSelect();
  renderLevelBar(S.code);
  $("labDataSummary").innerHTML = dataSummary();
}
function initLevelSelect(){
  var sel = $("labLevelSel"); if (!sel) return;
  sel.innerHTML = TF_ORDER.map(function(tf){ return '<option value="' + esc(tf) + '">' + esc(TF[tf]) + '</option>'; }).join("");
  if (TF_ORDER.indexOf(S.lookLevel) < 0) S.lookLevel = "day";
  sel.value = S.lookLevel;
}
function renderLevelBar(sym){
  var box = $("labLevelBar"); if (!box) return;
  var item = S.data[sym];
  box.innerHTML = TF_ORDER.map(function(tf){
    var bars = item && item.periods[tf], n = bars ? bars.length : 0;
    return '<button class="lab-lv' + (tf === S.lookLevel ? " on" : "") + (n ? "" : " off") +
      '" data-lv="' + esc(tf) + '"><span>' + esc(TF[tf]) + '</span><small>' + (n ? n + "根" : "无数据") + '</small></button>';
  }).join("");
}

/* ---------- 同屏看 ---------- */
function centerText(d){
  var pv = (d && d.pivots && d.pivots.length) ? d.pivots[d.pivots.length - 1] : null;
  if (!pv) return "暂无中枢";
  var zg = pv.ZG != null ? pv.ZG : pv.zg, zd = pv.ZD != null ? pv.ZD : pv.zd;
  return "中枢 ZG " + fmtNum(zg) + " / ZD " + fmtNum(zd);
}
function lookChain(){
  var idx = TF_ORDER.indexOf(S.lookLevel);
  if (idx < 0) idx = 3;
  if (S.lookDir === "up"){
    var end = Math.max(idx, 2);
    return TF_ORDER.slice(end - 2, end + 1).reverse();
  }
  var start = Math.min(idx, TF_ORDER.length - 3);
  return TF_ORDER.slice(start, start + 3);
}
function trendText(d){
  var t = d && d.structure && (d.structure.effective_trend || d.structure.trend);
  return t ? String(t) : "—";
}
function trendDir(d){
  var t = trendText(d);
  if (/涨|上|多|上升/.test(t)) return 1;
  if (/跌|下|空|下降/.test(t)) return -1;
  return 0;
}
function lastPivotOf(d){
  return (d && d.pivots && d.pivots.length) ? d.pivots[d.pivots.length - 1] : null;
}
function dirNum(v){
  var t = String(v || "");
  if (/^(up|涨|上|多|上升)/i.test(t) || /涨|向上|上升/.test(t)) return 1;
  if (/^(down|跌|下|空|下降)/i.test(t) || /跌|向下|下降/.test(t)) return -1;
  return 0;
}
function lastSegmentOf(d){
  var segs = (d && d.segments) || [];
  if (segs.length){
    var s = segs[segs.length - 1], pens = (d.pens || []);
    var sp = pens[s.start_pen], ep = pens[s.end_pen];
    return { kind: "线段", dir: s.dir, start: s.start_date || (sp && sp.start_date), end: s.end_date || (ep && ep.end_date),
      start_price: sp && sp.start_price, end_price: ep && ep.end_price };
  }
  var ps = (d && d.pens) || [];
  if (!ps.length) return null;
  var p = ps[ps.length - 1];
  return { kind: "笔", dir: p.dir, start: p.start_date, end: p.end_date, start_price: p.start_price, end_price: p.end_price };
}
function crossLevel(parent, child){
  var pv = lastPivotOf(parent.d), seg = lastSegmentOf(parent.d);
  var pt = trendText(parent.d), ct = trendText(child.d);
  var pd = seg ? dirNum(seg.dir) : trendDir(parent.d), cd = trendDir(child.d);
  var align = (pd && cd && pd === cd) ? "区间套同向" : ((pd && cd) ? "区间套逆向" : "区间套待确认");
  var pos = "父级暂无中枢";
  if (pv){
    var zg = pv.ZG != null ? pv.ZG : pv.zg, zd = pv.ZD != null ? pv.ZD : pv.zd;
    var c = child.last.close;
    pos = (c > zg) ? "父中枢上方" : ((c < zd) ? "父中枢下方" : "父中枢内");
  }
  var inSeg = 0, segTxt = "";
  if (seg && seg.start && seg.end){
    segTxt = "父" + seg.kind + " " + (pd > 0 ? "向上" : "向下") + " " + seg.start + " → " + seg.end;
    ((child.d.pivots || [])).forEach(function(z){
      var a = String(z.start_date || ""), b = String(z.end_date || "");
      if ((!seg.start || b >= seg.start) && (!seg.end || a <= seg.end)) inSeg++;
    });
  }
  if (segTxt) segTxt += "；子级别在父段内" + (inSeg ? ("形成 " + inSeg + " 座中枢") : "尚未形成中枢");
  return {
    text: TF[parent.tf] + "→" + TF[child.tf] + "：" + align + "；" +
      (segTxt ? segTxt + "；" : "") +
      "父 " + pt + " / 子 " + ct + "；子收在" + pos,
    cls: align === "区间套同向" ? "ok" : (align === "区间套逆向" ? "warn" : "")
  };
}
function drillBtns(item, tf){
  var idx = TF_ORDER.indexOf(tf), h = [];
  if (idx > 0){
    var up = TF_ORDER[idx - 1];
    if (item.periods[up]) h.push('<button class="lab-drill" data-drill="' + esc(up) + '">上钻 ' + esc(TF[up]) + '</button>');
  }
  if (idx >= 0 && idx < TF_ORDER.length - 1){
    var dn = TF_ORDER[idx + 1];
    if (item.periods[dn]) h.push('<button class="lab-drill" data-drill="' + esc(dn) + '">下钻 ' + esc(TF[dn]) + '</button>');
  }
  return h.join("");
}
function renderLook(){
  var sym = $("labCodeSel").value, item = S.data[sym], grid = $("labLookGrid");
  if (!item){ grid.innerHTML = '<div class="empty-tip">先导入通达信数据。</div>'; return; }
  ensureDerived(sym);
  renderLevelBar(sym);
  var chain = lookChain(), rows = [], h = "";
  chain.forEach(function(tf){
    var bars = item.periods[tf];
    if (!bars) return;
    var cut = bars.slice(-Math.min(400, bars.length)), d;
    try { d = analyze(cut, analysisOpts(sym, tf)); }
    catch (e) { h += '<div class="lab-look-cell"><b>' + esc(TF[tf]) + '</b><div class="empty-tip">分析失败：' + esc(e.message) + '</div></div>'; return; }
    var last = cut[cut.length - 1], chart = "";
    try { chart = lvChart(d, cut, TF[tf]); } catch (e) { chart = ""; }
    rows.push({ tf: tf, bars: bars, cut: cut, d: d, last: last });
    h += '<div class="lab-look-cell"><div class="lab-look-h"><b>' + esc(TF[tf]) + '</b><span>' +
      cut.length + '根 · 收 ' + fmtNum(last.close) + ' · ' + esc(last.date) + ' · ' + esc(srcShort(metaOf(item, tf))) + '</span></div>' +
      (chart || '<div class="empty-tip">K 线不足，无法画结构图</div>') +
      '<div class="lab-look-foot">' + esc(centerText(d)) + '</div>' +
      '<div class="lab-look-acts">' + drillBtns(item, tf) + '</div></div>';
  });
  grid.innerHTML = h || '<div class="empty-tip">没有可用周期。</div>';
  var link = $("labLookLink");
  if (link){
    var linkRows = rows.slice();
  if (S.lookDir === "up") linkRows.reverse();
  var ls = [];
  for (var i = 0; i < linkRows.length - 1; i++) ls.push(crossLevel(linkRows[i], linkRows[i + 1]));
    link.innerHTML = ls.length ? ls.map(function(x){
      return '<div class="lab-link ' + x.cls + '">' + esc(x.text) + '</div>';
    }).join("") : '<span style="color:#999">至少要有两个相邻级别才能做父段→子段校验。</span>';
  }
  var chainTxt = chain.map(function(tf){ return TF[tf]; }).join(" → ");
  var dirTxt = S.lookDir === "down" ? "大→小" : "小→大";
  $("labLookNote").innerHTML = rows.length
    ? "级别梯：年→月→周→日→30分钟→5分钟→1分钟；当前 <b>" + esc(dirTxt) + "</b>：" + esc(chainTxt) +
      "。只画相邻三级别，不跳级；下方是父段→子段区间套校验（父线段方向 + 子级别在父段内中枢 + 父子趋势同向/逆向 + 子收在父中枢内外），不是全链递归结论。仅结构图，不是买卖建议。"
    : "当前级别没有可用数据；先导入或在线拉取。";
  var sel = $("labLevelSel"); if (sel) sel.value = S.lookLevel;
}

/* ---------- 逐根回放 ---------- */
function setReplayDataset(key){
  if (!key) return;
  var parts = key.split("|"), sym = parts[0], tf = parts[1], item = S.data[sym];
  if (!item || !item.periods[tf]) return;
  var sel = $("labReplaySel"); if (sel && sel.value !== key) sel.value = key;
  var bars = item.periods[tf];
  S.replay = { sym: sym, tf: tf, bars: bars, idx: Math.max(60, Math.min(bars.length, Math.floor(bars.length * 0.65))) };
  var range = $("labReplayRange");
  range.min = Math.min(60, Math.max(1, bars.length - 1));
  range.max = bars.length;
  range.value = S.replay.idx;
  S.radar = []; S.radarBase = null;
  renderReplay();
}
function stopReplay(){
  if (S.timer){ clearInterval(S.timer); S.timer = null; }
  var b = $("labReplayPlay"); if (b) b.textContent = "播放";
}
function renderReplay(){
  var r = S.replay; if (!r) return;
  var bars = r.bars, idx = Math.max(60, Math.min(r.bars.length, r.idx));
  if (bars.length < 80){ $("labReplayChart").innerHTML = '<div class="empty-tip">至少需要 80 根 K 线才能回放。</div>'; return; }
  r.idx = idx;
  var slice = bars.slice(0, idx);
  var d;
  try { d = analyze(slice, analysisOpts(r.sym, r.tf)); }
  catch (e) { $("labReplayInfo").textContent = "分析失败：" + e.message; return; }
  try { renderChart($("labReplayChart"), d, slice); } catch (e) { console.error("lab replay chart", e); }
  var last = slice[slice.length - 1];
  $("labReplayPos").textContent = idx + " / " + bars.length;
  $("labReplayRange").value = idx;
  var struct = (d.structure && (d.structure.effective_trend || d.structure.trend)) || "—";
  $("labReplayInfo").innerHTML = "<b>" + esc(r.sym) + " · " + TF[r.tf] + "</b>　" + esc(last.date) +
    "　收 " + fmtNum(last.close) + "　结构：" + esc(struct) +
    "　" + esc(centerText(d)) + "　<span style='color:#999'>" + esc(srcShort(metaOf(S.data[r.sym], r.tf))) +
    " · 只用当前 " + idx + " 根，未来未偷看</span>";
  radarDiff(d, slice);
}
function pivotKey(pv){
  if (!pv) return "";
  return [pv.start_date || pv.start || "", pv.end_date || pv.end || "", pv.ZG, pv.ZD].join("|");
}
function candKey(c){
  return [c.kind || c.type || "", c.date || "", c.price == null ? "" : c.price, c.action || ""].join("|");
}
function addEvent(type, text, tone){
  var r = S.replay; if (!r) return;
  S.radar.unshift({ type: type, text: text, tone: tone || "", time: (r.bars[r.idx - 1] || {}).date || "" });
  if (S.radar.length > 80) S.radar.length = 80;
}
function radarDiff(d, slice){
  var pv = (d.pivots && d.pivots.length) ? d.pivots[d.pivots.length - 1] : null;
  var cs = d.buy_sell_candidates || [];
  var base = S.radarBase;
  if (!base){
    addEvent("结构", "当前：" + ((d.structure && (d.structure.effective_trend || d.structure.trend)) || "—") + "　" + centerText(d), "p");
    if (pv) addEvent("中枢", "最近中枢：" + centerText(d), "p");
    if (cs.length) addEvent("候选", "最近候选：" + (cs[cs.length - 1].kind || cs[cs.length - 1].type || "买卖点") + " " + (cs[cs.length - 1].date || ""), "c");
    S.radarBase = { pv: pivotKey(pv), cands: cs.map(candKey), trend: (d.structure && d.structure.trend) || "" };
    renderRadar();
    return;
  }
  var pk = pivotKey(pv);
  if (pk && pk !== base.pv){
    addEvent("中枢", "中枢成立/更新：" + centerText(d), "p");
  }
  var keys = cs.map(candKey), changed = false;
  cs.forEach(function(c, i){
    if (base.cands.indexOf(keys[i]) < 0){
      changed = true;
      addEvent("候选", (c.kind || c.type || "买卖点") + " " + (c.date || "") + " " + fmtNum(c.price) +
        "　" + (c.action_label || c.action || "观察"), "c");
    }
  });
  if (changed) S.radarBase.cands = base.cands.concat(keys).filter(function(v,i,a){ return a.indexOf(v) === i; });
  var tr = (d.structure && d.structure.trend) || "";
  if (tr && base.trend && tr !== base.trend){
    addEvent("走势", "走势状态：" + base.trend + " → " + tr, "w");
  }
  S.radarBase.pv = pk || base.pv;
  S.radarBase.trend = tr || base.trend;
  renderRadar();
}
function renderRadar(){
  var box = $("labRadar"); if (!box) return;
  if (!S.radar.length){ box.innerHTML = '<span style="color:#999">回放推进后，这里只列“新出现/变化”的结构事件，不重复刷屏。</span>'; return; }
  box.innerHTML = S.radar.slice(0, 40).map(function(e){
    return '<div class="lab-ev"><span class="lab-ev-t ' + e.tone + '">' + esc(e.type) + '</span>' +
      '<span class="lab-ev-time">' + esc(e.time) + '</span>' + esc(e.text) + '</div>';
  }).join("");
}

/* ---------- 练习 ---------- */
function scoreRead(){
  try {
    var o = JSON.parse(localStorage.getItem("chan_lab_practice_v1") || "null");
    return o && o.n ? o : { n: 0, hit: 0 };
  } catch (e) { return { n: 0, hit: 0 }; }
}
function scoreWrite(o){ try { localStorage.setItem("chan_lab_practice_v1", JSON.stringify(o)); } catch (e) {} }
function scoreText(){
  var o = scoreRead();
  return o.n ? ("练习 " + o.n + " 题 · 命中 " + o.hit + " · " + Math.round(o.hit * 100 / o.n) + "%") : "还没有练习记录";
}
function practiceBars(){
  var key = $("labReplaySel").value;
  if (!key) return null;
  var p = key.split("|");
  return S.data[p[0]] && S.data[p[0]].periods[p[1]] ? { sym: p[0], tf: p[1], bars: S.data[p[0]].periods[p[1]] } : null;
}
function startPractice(){
  var ds = practiceBars();
  if (!ds || ds.bars.length < 120){
    $("labPracticeBody").innerHTML = "至少需要 120 根 K 线才能练习；先在实验室导入本地数据或在线拉取。";
    return;
  }
  var bars = ds.bars, min = 80, max = bars.length - 25;
  if (max < min) min = 60;
  var idx = min + Math.floor(Math.random() * Math.max(1, max - min + 1));
  var slice = bars.slice(0, idx), d;
  try { d = analyze(slice, analysisOpts(ds.sym, ds.tf)); }
  catch (e) { $("labPracticeBody").textContent = "分析失败：" + e.message; return; }
  var pv = (d.pivots && d.pivots.length) ? d.pivots[d.pivots.length - 1] : null;
  var zg = pv ? (pv.ZG != null ? pv.ZG : pv.zg) : null;
  var zd = pv ? (pv.ZD != null ? pv.ZD : pv.zd) : null;
  var hi = Math.max.apply(null, slice.slice(-20).map(function(b){ return b.high; }));
  var lo = Math.min.apply(null, slice.slice(-20).map(function(b){ return b.low; }));
  S.practice = { sym: ds.sym, tf: ds.tf, bars: bars, idx: idx, pv: pv, zg: zg, zd: zd, hi: hi, lo: lo, answered: false };
  try { renderChart($("labPracticeChart"), d, slice); } catch (e) { console.error("lab practice chart", e); }
  $("labPracticeScore").textContent = scoreText();
  var q = pv
    ? "未来 20 根，价格先碰中枢上沿 ZG " + fmtNum(zg) + "，还是下沿 ZD " + fmtNum(zd) + "？"
    : "未来 20 根，价格先破最近 20 根最高 " + fmtNum(hi) + "，还是最低 " + fmtNum(lo) + "？";
  $("labPracticeBody").innerHTML = '<div class="lab-q">' + esc(q) + '</div>' +
    '<div class="lab-ans">' +
    '<button class="mini-btn" data-ans="up">先碰/先破上沿</button>' +
    '<button class="mini-btn" data-ans="down">先碰/先破下沿</button>' +
    '<button class="mini-btn" data-ans="none">都没碰/都没破</button>' +
    '</div><div style="font-size:10px;color:#999;margin-top:4px">只给到 ' + esc(slice[slice.length-1].date) + '，答案揭晓前不显示后面 20 根。答完自动加 20 根。</div>';
  bindAnswers();
}
function bindAnswers(){
  Array.prototype.forEach.call(document.querySelectorAll("#labPracticeBody [data-ans]"), function(btn){
    btn.onclick = function(){ answerPractice(btn.getAttribute("data-ans")); };
  });
}
function answerPractice(ans){
  var p = S.practice; if (!p || p.answered) return;
  p.answered = true;
  var bars = p.bars, start = p.idx, end = Math.min(bars.length, start + 20);
  var up = p.zg != null ? p.zg : p.hi, dn = p.zd != null ? p.zd : p.lo;
  var firstUp = -1, firstDn = -1;
  for (var i = start; i < end; i++){
    if (firstUp < 0 && bars[i].high >= up) firstUp = i;
    if (firstDn < 0 && bars[i].low <= dn) firstDn = i;
    if (firstUp >= 0 && firstDn >= 0) break;
  }
  var actual, note;
  if (firstUp >= 0 && firstDn >= 0 && firstUp === firstDn){
    actual = "both"; note = "同一根 K 线上下沿都碰到，本题不计分（避免把并列硬判成对错）。";
  } else if (firstUp >= 0 && (firstDn < 0 || firstUp < firstDn)){
    actual = "up"; note = "先碰 " + fmtNum(up) + "，日期 " + bars[firstUp].date;
  } else if (firstDn >= 0){
    actual = "down"; note = "先碰 " + fmtNum(dn) + "，日期 " + bars[firstDn].date;
  } else {
    actual = "none"; note = "20 根内上下沿都没碰。";
  }
  var correct = actual !== "both" && actual === ans;
  var sc = scoreRead();
  if (actual !== "both"){ sc.n++; if (correct) sc.hit++; scoreWrite(sc); }
  var reveal = bars.slice(0, end), d2;
  try { d2 = analyze(reveal, analysisOpts(p.sym, p.tf)); } catch (e) { d2 = null; }
  if (d2) { try { renderChart($("labPracticeChart"), d2, reveal); } catch (e) {} }
  var label = actual === "up" ? "先碰/先破上沿" : (actual === "down" ? "先碰/先破下沿" : (actual === "none" ? "都没碰" : "同根双碰"));
  $("labPracticeBody").innerHTML = '<div class="lab-q">答案：<b style="color:' + (correct ? "#137333" : "#b26a00") + '">' + label + '</b>　' +
    (actual === "both" ? "不计分" : (correct ? "答对" : "答错")) + '</div>' +
    '<div style="font-size:10.5px;color:#666;margin:4px 0">' + esc(note) + '　已揭晓 ' + start + ' → ' + end + ' 根。</div>' +
    '<button class="mini-btn accent" id="labNextPractice">下一题</button>' +
    '<span style="font-size:10px;color:#999;margin-left:6px">' + esc(scoreText()) + '</span>';
  var n = $("labNextPractice"); if (n) n.onclick = startPractice;
  $("labPracticeScore").textContent = scoreText();
}

/* ---------- 文件导入 ---------- */
function handleFiles(files){
  var arr = Array.prototype.slice.call(files || []);
  if (!arr.length) return;
  var picks = [];
  arr.forEach(function(f){
    var m = symbolOf(f.name || (f.webkitRelativePath || ""));
    if (m) picks.push({ file: f, sym: m.sym, tf: m.tf });
  });
  if (!picks.length){
    $("labImportHint").textContent = "没有找到 .day / .lc1 / .lc5；请选通达信 vipdoc 目录或这三个后缀的文件。";
    return;
  }
  $("labImportHint").textContent = "读取 " + picks.length + " 个文件…";
  Promise.all(picks.map(function(p){
    return readBuf(p.file).then(function(buf){
      var bars = p.tf === "day" ? parseDay(buf, p.sym) : parseLc(buf, p.sym, p.tf);
      return { sym: p.sym, tf: p.tf, bars: bars, size: p.file.size };
    }).catch(function(e){ return { sym: p.sym, tf: p.tf, err: e.message }; });
  })).then(function(results){
    var ok = 0, bad = [];
    results.forEach(function(r){
      if (r.err){ bad.push(r.sym + " " + TF[r.tf] + "：" + r.err); return; }
      if (!S.data[r.sym]) S.data[r.sym] = { symbol: r.sym, periods: {}, meta: {} };
      S.data[r.sym].periods[r.tf] = r.bars;
      S.data[r.sym].meta[r.tf] = { kind: "local", src: "通达信本地", adj: "不复权", at: Date.now() };
      ok++;
      S.files++;
    });
    refreshSelectors();
    $("labImportHint").textContent = "读取完成：" + ok + " 个周期" + (bad.length ? "；跳过 " + bad.length + " 个（" + bad.slice(0,3).join("；") + "）" : "") + "。";
    if (ok){ renderLook(); }
  });
}

/* ---------- 在线拉取 ---------- */
var ONLINE_PERIODS = [
  { tf: "day", level: "日线", n: 1023, label: "日线" },
  { tf: "month", level: "月线", n: 1000, label: "月线" },
  { tf: "lc5", level: "5分钟", n: 1023, label: "5分钟" },
  { tf: "lc1", level: "1分钟", n: 1023, label: "1分钟" }
];
function onlineSym(raw){
  var t = String(raw || "").trim();
  if (!t) throw new Error("先填股票代码");
  var sym = normalizeSymbol(t);
  if (!/^(sh|sz|bj)\d{6}$/.test(sym) && !/^(hk|us)[a-z0-9.]+/.test(sym)) throw new Error("代码格式不对");
  return sym;
}
function txMonthUrl(sym, n){
  return "https://web.ifzq.gtimg.cn/appstock/app/kline/kline?param=" + sym + ",month,,," + (n || 1000);
}
function fetchOnlinePeriod(sym, p){
  return new Promise(function(resolve){
    /* v1.60.377：A股月线优先走腾讯不复权月线。东财 push2his 在本机网络常空返回，
       而日线只有 1023 根≈4年，聚合年线不足 10 根；腾讯月线可回 2006 年至今。 */
    if (p.tf === "month" && /^(sh|sz|bj)\d{6}$/.test(sym)){
      rawFetch(txMonthUrl(sym, p.n), 20000, function(text){
        try {
          var csv = txCsv(text, sym);
          var bars = loadKlines(csv);
          if (!bars.length) throw new Error("没有有效 K 线");
          resolve({ bars: bars, src: "腾讯", adj: "不复权" });
        } catch (e) { resolve({ err: "腾讯月线：" + e.message }); }
      });
      return;
    }
    var url;
    try { url = klineUrlForLevel(sym, p.level, p.n); }
    catch (e) { resolve({ err: e.message }); return; }
    fetchKlinePromise(url).then(function(text){
      if (!text){ resolve({ err: "接口无返回（可能限流或代码错误）" }); return; }
      try {
        var csv = parseKlineForLevel(text, sym, p.level);
        var bars = loadKlines(csv);
        if (!bars.length) throw new Error("没有有效 K 线");
        resolve({ bars: bars, src: window.__KSRC || "在线", adj: window.__KADJ || "未标注" });
      } catch (e) { resolve({ err: e.message }); }
    }).catch(function(e){ resolve({ err: (e && e.message) || "网络错误" }); });
  });
}
function fetchOnline(){
  var btn = $("labOnlineFetch"), input = $("labOnlineCode"), hint = $("labOnlineHint");
  if (!btn || !input) return;
  var sym;
  try { sym = onlineSym(input.value); }
  catch (e) { hint.textContent = e.message + "（例：600519 / sh601398 / 00700 / AAPL）"; hint.style.color = "#b26b00"; return; }
  try { localStorage.setItem("chan_lab_online_code", input.value.trim()); } catch (e) {}
  var data = S.data[sym] || { symbol: sym, periods: {}, meta: {} };
  if (!data.meta) data.meta = {};
  var ok = 0, errs = [], i = 0;
  btn.disabled = true; btn.textContent = "拉取中";
  hint.style.color = "#666";
  function next(){
    if (i >= ONLINE_PERIODS.length) return done();
    var p = ONLINE_PERIODS[i++];
    hint.textContent = "拉取 " + sym + " " + p.label + "（" + i + "/" + ONLINE_PERIODS.length + "）…";
    fetchOnlinePeriod(sym, p).then(function(r){
      if (r.err) errs.push(p.label + "：" + r.err);
      else {
        data.periods[p.tf] = r.bars;
        data.meta[p.tf] = { kind: "online", src: r.src, adj: r.adj, at: Date.now() };
        ok++;
      }
      setTimeout(next, 180);
    });
  }
  function done(){
    btn.disabled = false; btn.textContent = "拉取";
    if (ok){ S.data[sym] = data; ensureDerived(sym); refreshSelectors(); renderLook(); }
    var msg = "拉取完成：" + ok + "/" + ONLINE_PERIODS.length + " 个周期 · " + sym;
    if (errs.length) msg += "；失败 " + errs.join("；");
    hint.textContent = msg;
    hint.style.color = ok ? "#137333" : "#b26b00";
  }
  next();
}

function initTabs(){
  Array.prototype.forEach.call(document.querySelectorAll("#labTabs .lab-tab"), function(t){
    t.onclick = function(){
      Array.prototype.forEach.call(document.querySelectorAll("#labTabs .lab-tab"), function(x){ x.classList.remove("on"); });
      t.classList.add("on");
      var name = t.getAttribute("data-lab");
      ["labLook","labReplay","labPractice"].forEach(function(id){ $(id).style.display = "none"; });
      $("lab" + name.charAt(0).toUpperCase() + name.slice(1)).style.display = "";
      if (name === "replay") renderReplay();
      if (name === "look") renderLook();
    };
  });
}

function init(){
  if (!$("labCard")) return;
  initTabs();
  $("labPickDir").onclick = function(){ $("labDirInput").click(); };
  $("labPickFiles").onclick = function(){ $("labFileInput").click(); };
  $("labDirInput").onchange = function(e){ handleFiles(e.target.files); e.target.value = ""; };
  $("labFileInput").onchange = function(e){ handleFiles(e.target.files); e.target.value = ""; };
  $("labLookBtn").onclick = renderLook;
  initLevelSelect();
  $("labLevelSel").onchange = function(){ S.lookLevel = this.value; renderLook(); };
  $("labDirBtn").onclick = function(){
    S.lookDir = S.lookDir === "down" ? "up" : "down";
    this.textContent = S.lookDir === "down" ? "大→小" : "小→大";
    renderLook();
  };
  $("labLevelBar").onclick = function(e){
    var b = e.target && e.target.closest ? e.target.closest("[data-lv]") : null;
    if (!b) return;
    S.lookLevel = b.getAttribute("data-lv");
    renderLook();
  };
  $("labLookGrid").onclick = function(e){
    var b = e.target && e.target.closest ? e.target.closest("[data-drill]") : null;
    if (!b) return;
    S.lookLevel = b.getAttribute("data-drill");
    renderLook();
  };
  $("labOnlineFetch").onclick = fetchOnline;
  $("labOnlineCode").onkeydown = function(e){ if (e.key === "Enter"){ e.preventDefault(); fetchOnline(); } };
  try { var last = localStorage.getItem("chan_lab_online_code"); if (last && !$("labOnlineCode").value) $("labOnlineCode").value = last; } catch (e) {}
  $("labCodeSel").onchange = renderLook;
  $("labReplaySel").onchange = function(e){ stopReplay(); setReplayDataset(e.target.value); };
  $("labReplayStart").onclick = function(){ stopReplay(); if (S.replay){ S.replay.idx = Math.min(60, S.replay.bars.length); S.radar = []; S.radarBase = null; renderReplay(); } };
  $("labReplayPlay").onclick = function(){
    if (S.timer){ stopReplay(); return; }
    if (!S.replay) return;
    $("labReplayPlay").textContent = "暂停中";
    S.timer = setInterval(function(){
      if (!S.replay) return stopReplay();
      if (S.replay.idx >= S.replay.bars.length){ stopReplay(); return; }
      S.replay.idx++; renderReplay();
    }, 1200);
  };
  $("labReplayStop").onclick = stopReplay;
  $("labReplayRange").oninput = function(e){ if (S.replay){ S.replay.idx = +e.target.value; renderReplay(); } };
  $("labReplayBack5").onclick = function(){ if (S.replay){ S.replay.idx = Math.max(60, S.replay.idx - 5); renderReplay(); } };
  $("labReplayBack1").onclick = function(){ if (S.replay){ S.replay.idx = Math.max(60, S.replay.idx - 1); renderReplay(); } };
  $("labReplayFwd1").onclick = function(){ if (S.replay){ S.replay.idx = Math.min(S.replay.bars.length, S.replay.idx + 1); renderReplay(); } };
  $("labReplayFwd5").onclick = function(){ if (S.replay){ S.replay.idx = Math.min(S.replay.bars.length, S.replay.idx + 5); renderReplay(); } };
  $("labPracticeStart").onclick = startPractice;
  $("labPracticeScore").textContent = scoreText();
  $("labDataSummary").innerHTML = dataSummary();
  renderLevelBar(null);
  $("labLookGrid").innerHTML = '<div class="empty-tip">先导入本地通达信数据，或在上方输入代码在线拉取。</div>';
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
})();
