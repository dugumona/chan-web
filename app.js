/* v1.60.330 拆包：原 index.html 内联主脚本（700 KB）整体外置到本文件，
   加载方式与执行时机不变（仍在页面末尾、其它库脚本之后同步执行）。 */

const $ = id => document.getElementById(id);
const tabs = $("tabs"), panels = { sample: $("panelSample"), online: $("panelOnline") };
let dataMode = "online", mode = "single";

/* v1.60.369 诊断环：空 catch 不再静默吞异常；只留最近 60 条，设置页可看可清 */
window.__DIAG = window.__DIAG || [];
window.__diag = function(e, where){
  try{
    var arr = window.__DIAG;
    var msg = String((e && (e.message || e.name)) || e || "unknown").slice(0, 160);
    var st = (e && e.stack) ? String(e.stack).split("\n")[1] || "" : "";
    st = st.replace(/^.*?assets\\?/,"").replace(/\).*/,"").trim().slice(0,90);
    var last = arr[arr.length - 1];
    if (last && last.msg === msg && last.where === (where||"")) { last.n = (last.n||1) + 1; last.t = Date.now(); }
    else {
      arr.push({ t: Date.now(), where: where || "", msg: msg, at: st, n: 1 });
      if (arr.length > 60) arr.splice(0, arr.length - 60);
    }
  }catch(_e){}
};
/* v1.60.369 存储写入回读：写不进去或回读不一致，当场记异常，不再让界面假装“已保存” */
(function(){
  try{
    var proto = window.Storage && window.Storage.prototype;
    if (!proto || proto.__ct369) return;
    var rawSet = proto.setItem;
    proto.__ct369 = 1;
    proto.setItem = function(k, v){
      try{ rawSet.call(this, k, v); }
      catch(e){ __diag(e, "ls.set"); throw e; }
      try{
        if (this.getItem(k) !== String(v)) __diag(new Error("写入回读不一致：" + k), "ls.set");
      }catch(_e){ __diag(_e, "ls.readback"); }
    };
  }catch(e){ __diag(e, "ls.wrap"); }
})();
/* v1.60.369 非阻塞提示：替代 alert，长文案可滚动，4.2 秒自动收 */
window.__toast = function(msg, ms){
  try{
    var t = document.getElementById("ctToast");
    if (!t) {
      t = document.createElement("div"); t.id = "ctToast";
      t.style.cssText = "position:fixed;left:12px;right:12px;bottom:56px;z-index:9999;background:#2b2b2b;color:#fff;font-size:12px;line-height:1.55;padding:10px 12px;border-radius:10px;box-shadow:0 6px 20px rgba(0,0,0,.28);white-space:pre-line;max-height:45vh;overflow:auto";
      document.body.appendChild(t);
    }
    t.textContent = String(msg || "");
    t.style.display = "block";
    clearTimeout(window.__toastT);
    window.__toastT = setTimeout(function(){ t.style.display = "none"; }, ms || 4200);
  }catch(e){ __diag(e, "toast"); }
};

tabs.querySelectorAll(".tab").forEach(t => {
  t.onclick = () => {
    tabs.querySelectorAll(".tab").forEach(x => x.classList.remove("on"));
    t.classList.add("on");
    dataMode = t.dataset.mode;
    Object.keys(panels).forEach(k => panels[k].style.display = (k === dataMode ? "block" : "none"));
    updateLinkHint();
  };
});
$("modes").querySelectorAll(".mode").forEach(m => {
  m.onclick = () => {
    $("modes").querySelectorAll(".mode").forEach(x => x.classList.remove("on"));
    m.classList.add("on");
    mode = m.dataset.mode;
    updateLinkHint();
  };
});

// 内置样例下拉
const SAMPLE_KEYS = Object.keys(window.SAMPLES || {});
function esc(s){return String(s == null ? "" : s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");}
(function(){
  const sel = $("sampleSel");
  SAMPLE_KEYS.forEach(k => { const o = document.createElement("option"); o.value = k; o.textContent = k + " · " + window.SAMPLES[k].split("\n").length + "根"; sel.appendChild(o); });
})();
function currentSampleKey(){ return $("sampleSel").value; }
// 内置样例联立组合：按标的自动发现「日线→30分」「30分→5分」等配对
const LEVEL_ORDER = ["日线","60分钟","30分钟","15分钟","5分钟"];
// v1.48 全周期：对齐通达信/同花顺等主流软件建议周期，从大到小
const ALL_LEVELS = ["年线","季线","月线","周线","日线","60分钟","30分钟","15分钟","5分钟","1分钟"];
const LEVEL_SCALE = {"日线":240,"60分钟":60,"30分钟":30,"15分钟":15,"5分钟":5,"1分钟":1,"季线":1440,"年线":5760};
const LEVEL_KLT   = {"月线":103,"周线":102,"日线":101,"60分钟":60,"30分钟":30,"15分钟":15,"5分钟":5,"1分钟":1};
const LEVEL_NAME  = {"月线":"月线","周线":"周线","日线":"日线","60分钟":"60分钟","30分钟":"30分钟","15分钟":"15分钟","5分钟":"5分钟","1分钟":"1分钟"}
function sampleLevelKey(name, lv){ return window.SAMPLES[name + "·" + lv] ? name + "·" + lv : null; }
// v1.48：联立不再用固定组合，改为「选标的 + 自由勾级别」
function buildSampleTargets(){
  /* v1.60.51 samples.js 是外挂脚本（<script src="samples.js">）。此处若直接 Object.keys(window.SAMPLES)，
   一旦该文件缺失/加载失败就会抛出 TypeError 并中断这一整块后续所有启动代码——
   一个可选数据的缺失，被放大成整个页面初始化失败。上面 SAMPLE_KEYS 那行早已防御，这行漏了。 */
const names = [...new Set(Object.keys(window.SAMPLES || {}).map(k => k.split("·")[0]))];
  return names.map(name => {
    const levels = ALL_LEVELS.filter(lv => window.SAMPLES[name + "·" + lv]);
    return { name: name, levels: levels };
  }).filter(t => t.levels.length >= 2);
}
const SAMPLE_COMBOS = buildSampleTargets();
(function(){
  const sel = $("linkCombo");
  SAMPLE_COMBOS.forEach(c => {
    const o = document.createElement("option");
    o.value = c.name;
    o.textContent = c.name + "（内置：" + c.levels.join("/") + "）";
    sel.appendChild(o);
  });
})();

// 级别联立可用性提示
function updateLinkHint(){
  const h = $("linkHint"), cw = $("linkComboWrap"), cwo = $("lvPickWrap");
  let msg = "";
  if (mode === "linked") {
    if (dataMode === "sample") {
      if (SAMPLE_COMBOS.length) {
        const n3 = SAMPLE_COMBOS.filter(c => c.levels.indexOf("日线")>=0 && c.levels.indexOf("30分钟")>=0 && c.levels.indexOf("5分钟")>=0).length;
        msg = "内置样例有 " + SAMPLE_COMBOS.length + " 只标的带多级别数据（其中 " + n3 +
              " 只可做日线→30分钟→5分钟真三层）。级别组合在上方自己勾，样例里没有的级别会标灰。";
      }
      else msg = "当前无配套多周期样例，请改用在线行情。";
    } else if (dataMode === "online") {
      msg = "在线联立：按所选组合自动依次拉取两个周期后联立分析（需网络）。";
    }
  }
  h.style.display = msg ? "block" : "none";
  h.textContent = msg;
  cw.style.display = (mode === "linked" && dataMode === "sample" && SAMPLE_COMBOS.length) ? "block" : "none";
  cwo.style.display = (mode === "linked" && (dataMode === "online" || dataMode === "sample")) ? "block" : "none";
  if (mode === "linked" && (dataMode === "online" || dataMode === "sample")) renderLevelChips();
}
$("sampleSel").onchange = updateLinkHint;
$("linkCombo") && ($("linkCombo").onchange = updateLinkHint);
$("periodSel").onchange = updateLinkHint;

/* ---------- 在线行情 ---------- */
/* v1.58.0 港美股数据接入：三种代码写法统一到这里
   · 港股：00700 / 700 / hk00700 → hk00700（腾讯要 5 位补零）
   · 美股：AAPL / NVDA / usAAPL / AAPL.N → usAAPL.OQ（腾讯要交易所后缀，默认 NASDAQ）
   · A 股：601398 / sh601398 / 430047(bj) 照旧
   判定的分界线是位数：A 股一律 6 位，港股 ≤5 位，纯字母是美股。 */
function hkSym(body){
  var d = String(body || "").replace(/[^0-9]/g, "");
  if (!d) return "hk";
  return "hk" + d.padStart(5, "0");
}
function usSym(body){
  var b = String(body || "").trim().toUpperCase();
  if (!b) return "us";
  if (b.indexOf(".") < 0) return "us" + b + ".OQ";
  return "us" + b;
}
function normalizeSymbol(code){
  code = String(code || "").trim();
  if (!code) return "";
  const low = code.toLowerCase();
  if (/^us/.test(low)) return usSym(code.slice(2));
  if (/^hk/.test(low)) return hkSym(code.slice(2));
  if (/^(8|4|92)\d{4,5}$/.test(code)) return "bj" + code;                                     // 北交所 8/4/92 开头
  if (low.indexOf(".") >= 0 && /^[a-z]{1,6}(\.[a-z]{1,2})?$/i.test(code)) return usSym(code);   // BRK.A / AAPL.N
  if (/^\d{1,5}$/.test(code)) return hkSym(code);                                              // 700 → hk00700
  if (/^[a-z]{1,6}$/i.test(code)) return usSym(code);                                          // AAPL → usAAPL.OQ
  if (/^(sh|sz|bj)\d{6}$/.test(low)) return low;
  if (/^6/.test(code)) return "sh" + code;
  if (/^(0|3)/.test(code)) return "sz" + code;
  return "sh" + code;
}
function isHK(code){ return String(code || "").toLowerCase().indexOf("hk") === 0; }
function isUS(code){ return String(code || "").toLowerCase().indexOf("us") === 0; }
function isForeign(code){ return isHK(code) || isUS(code); }
// 新浪：scale 240=日线；腾讯港股：仅日线（qfq）
/* v1.58.0 港美分流：
   · 日线/周/月 → 腾讯 fqkline（前复权，唯一稳定免费源）
   · 港股 5 分钟 → 腾讯当日分时（只有当天，聚合成分 K）
   · 其余分钟（港 15/30/60、美 5/15/30/60）→ 东财 push2his（腾讯不提供，东财按 IP 限流）
   东财 URL 是「已经成形的 K 线 CSV 生成器」，失败时 fetchKlineText 会用本源标签记账。 */
function klineUrl(code, scale, n){
  const sym = normalizeSymbol(code);
  if (isForeign(sym)) {
    /* v1.58.0 实测校正（2026-11-19）：
       · 日/周/月 → 腾讯 fqkline（前复权，唯一稳定的免费源）；
       · 所有分钟级（含港股 5 分钟）→ 东财 push2his。原先港股 5 分钟走腾讯 minute/query，
         实测只回"当天已发生的那十几分钟"（09:42 时只有 14 条），根本凑不出 5 分钟级别；
         东财 klt=5 能回 320 根完整历史。东财按 IP 限流，失败时再退腾讯当日分时。 */
    if (scale >= 240) return "https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=" + sym + ",day,,," + n + ",qfq";
    return emUrl(sym, scale, n);
  }
  return "https://quotes.sina.cn/cn/api/jsonp_v2.php/var%20_=/CN_MarketDataService.getKLineData?symbol=" + sym +
         "&scale=" + scale + "&ma=no&datalen=" + n + "&_t=" + Date.now();
}
// 按级别名取数：周线/月线没有免费接口，由日线正确聚合（通达信/同花顺也是这么合成的）
function klineUrlForLevel(code, levelName, n){
  const sym = normalizeSymbol(code);
  /* v1.60.11：周线仍由日线合成（一个月线 K 拆不出周线）；
     月线/季线/年线走「东财月线」源 —— 日线源只有 1023 根≈4 年，聚合后季线 15 根、年线 4 根，
     季/年根本画不出结构。东财月线 lmt=1000 实测 601398 回 242 根（2006-10 至今）。 */
  if (levelName === "周线") return klineUrl(code, 240, n || 1023);
  if (levelName === "月线" || levelName === "季线" || levelName === "年线") return emUrl(sym, 5040, n || 1000);
  return klineUrl(code, LEVEL_SCALE[levelName] || 240, n);
}
function parseKlineForLevel(text, code, levelName){
  if (levelName === "周线") return aggKlines(parseKline(text, code, 240), "week");
  if (levelName === "月线") {
    /* v1.60.341：月线源不可用时会拿到日线文本，这里按「相邻日期中位间隔 ≤ 5 天」判定为日线再合成，
       避免把 1023 根日线原样当月线（那会让「月线 1023 根」这种不可能的数字出现在体检里）。 */
    const csv0 = parseKline(text, code, 240);
    const ds0 = String(csv0 || "").trim().split("\n").slice(1).map(function (l) { return String(l.split(",")[0]).slice(0, 10); });
    const tms = ds0.map(function (d) { const t = new Date(d + "T00:00:00").getTime(); return isFinite(t) ? t : null; }).filter(function (x) { return x != null; });
    const diffs = [];
    for (let i = 1; i < tms.length; i++) diffs.push((tms[i] - tms[i - 1]) / 86400000);
    diffs.sort(function (a, b) { return a - b; });
    const med = diffs.length ? diffs[Math.floor(diffs.length / 2)] : null;
    if (med != null && med > 0 && med <= 5 && tms.length > 40) return aggKlines(csv0, "month");
    return csv0;
  }
  if (levelName === "季线") return aggKlines(parseKline(text, code, 240), "quarter");
  if (levelName === "年线") return aggKlines(parseKline(text, code, 240), "year");
  return parseKline(text, code, LEVEL_SCALE[levelName] || 240);
}
// 日线 → 周线/月线聚合：open 取首日开、high/low 取区间极值、close 取末日收、volume 累加
function aggKlines(csv, period){
  const lines = String(csv || "").trim().split("\n");
  const out = [];
  let cur = null;
  for (let i = 1; i < lines.length; i++) {
    const f = lines[i].split(",");
    if (f.length < 5) continue;
    const d = String(f[0]).slice(0, 10);
    const dt = new Date(d + "T00:00:00");
    if (isNaN(dt.getTime())) continue;
    let k, label;
    if (period === "week") {
      /* v1.60.363：原来是 mon.toISOString()——本地零点被按 UTC 序列化，整个周线标签早一天
         （周一写成周日，2026-02-22/2026-03-01 这种非交易日日期就是这么来的）。
         周线标签是自然周的周一（本地日期），改用本地年月日拼，不再过 toISOString。 */
      const wd = (dt.getDay() + 6) % 7;
      const mon = new Date(dt.getFullYear(), dt.getMonth(), dt.getDate() - wd);
      const pp = (n) => (n < 10 ? "0" + n : "" + n);
      k = mon.getFullYear() + "-" + pp(mon.getMonth() + 1) + "-" + pp(mon.getDate()); label = k;
    } else if (period === "quarter") {
      const q = Math.floor((+d.slice(5, 7) - 1) / 3) + 1;
      k = d.slice(0, 4) + "Q" + q;
      label = d.slice(0, 4) + "-" + String((q - 1) * 3 + 1).padStart(2, "0") + "-01";
    } else if (period === "year") {
      k = d.slice(0, 4); label = k + "-01-01";
    } else {
      k = d.slice(0, 7); label = k + "-01";
    }
    const o = +f[1], hi = +f[2], lo = +f[3], c = +f[4], v = +(f[5] || 0);
    if (!cur || cur._k !== k) {
      if (cur) out.push(cur);
      cur = { _k: k, date: label, open: o, high: hi, low: lo, close: c, volume: v };
    } else {
      cur.high = Math.max(cur.high, hi); cur.low = Math.min(cur.low, lo);
      cur.close = c; cur.volume += v;
    }
  }
  if (cur) out.push(cur);
  const PN = { week: "周线", month: "月线", quarter: "季线", year: "年线" };
  if (out.length < 10) throw new Error((PN[period] || "月线") + "聚合后不足 10 根（标的历史太短）");
  return "date,open,high,low,close,volume\n" + out.map(function(x){
    return x.date + "," + x.open + "," + x.high + "," + x.low + "," + x.close + "," + Math.round(x.volume || 0);
  }).join("\n");
}
// 腾讯当日分时（每分钟）→ 5分钟K线聚合：行 "0930 413.8 946493 391055103.98"
function hkMinuteToCsv(text, code){
  const sym = normalizeSymbol(code);
  const d = JSON.parse(String(text || "").trim());
  const rows = ((((d.data || {})[sym] || {}).data) || {}).data || [];
  if (!rows.length) throw new Error("港股当日分时为空（可能未开盘）");
  const now = new Date();
  const dateStr = (((d.data || {})[sym] || {}).data || {}).date
    ? String((((d.data || {})[sym] || {}).data || {}).date).replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3")
    : (now.getFullYear() + "-" + String(now.getMonth() + 1).padStart(2, "0") + "-" + String(now.getDate()).padStart(2, "0"));
  const bars = {};
  /* v1.58.0：腾讯港股分时第三字段是**当日累计成交量**（1634592→4766032 递增），
     直接累加会把量放大几十倍；这里取相邻差值还原每根的量。
     另外盘中只有"已发生"的几分钟，过去要求 ≥10 根会让早上开盘就报错，门槛降到 3。 */
  let prevCum = 0;
  for (const row of rows) {
    const p = String(row).split(/\s+/);
    if (p.length < 2) continue;
    const hm = p[0], price = parseFloat(p[1]), cum = parseFloat(p[2] || 0);
    const vol = Math.max(0, cum - prevCum); prevCum = cum;
    const m = Math.floor(parseInt(hm.slice(2, 4), 10) / 5) * 5;
    const key = dateStr + " " + hm.slice(0, 2) + ":" + String(m).padStart(2, "0");
    if (!bars[key]) bars[key] = { o: price, h: price, l: price, c: price, v: 0 };
    const b = bars[key];
    b.h = Math.max(b.h, price); b.l = Math.min(b.l, price); b.c = price; b.v += vol;
  }
  const keys = Object.keys(bars).sort();
  if (keys.length < 3) throw new Error("港股当日5分钟不足（" + keys.length + " 根，开盘初期数据少）");
  return "date,open,high,low,close,volume\n" + keys.map(k => {
    const b = bars[k];
    return k + "," + b.o + "," + b.h + "," + b.l + "," + b.c + "," + Math.round(b.v);
  }).join("\n");
}
// 新浪 JSONP：day,open,high,low,close,volume；腾讯港股日线：[date,open,close,high,low,volume]
function parseKline(text, code, scale){
  // v1.56.9：兜底源（东财/腾讯/MCP）已归一化成标准 CSV，直接放行，不再按各家格式解析
  if (/^\s*date,open,high,low,close,volume/.test(String(text || ""))) return String(text).trim();
  /* v1.60.11：东财 JSON 一律先认（A 股的月/季/年就走东财月线；原先只有港美分支认这个格式，
     A 股落进新浪 JSONP 正则 → 报"行情响应解析失败"）
     注：首字符判断用 charCodeAt(0)===123（左大括号的字符码），避免函数体里出现裸大括号字面量，
     否则 tools\test_hk_us.js 这类按括号计数抽函数体的测试会抽歪。 */
  const rawJson = String(text || "").trim();
  if (rawJson.charCodeAt(0) === 123) {
    try { const dj0 = JSON.parse(rawJson); if (dj0.data && Array.isArray(dj0.data.klines)) return emCsv(rawJson); } catch (e) { __diag(e, "silent"); }
  }
  const sym = normalizeSymbol(code);
  if (isHK(sym) || isUS(sym)) {
    const rawF = String(text || "").replace(/^\s*|\s*$/g, "");
    let dj;
    try { dj = JSON.parse(rawF); } catch(e) { throw new Error("行情响应解析失败（可能被限流或代码错误）"); }
    /* v1.58.0 关键修复：港美股分钟级主源已换成东财（腾讯不提供美股分钟、港股只有当日分时），
       东财返回 d.data.klines 的 JSON。不先认这个格式就会掉进下面的腾讯分支，
       把"东财能出数据"错报成"行情不足 0 根"。 */
    if (dj.data && Array.isArray(dj.data.klines)) return emCsv(rawF);
    if (isHK(sym) && scale === 5) return hkMinuteToCsv(rawF, sym);
    const arr = ((dj.data || {})[sym] || {}).day || ((dj.data || {})[sym] || {}).qfqday;
    if (!Array.isArray(arr) || arr.length < 10) throw new Error((isHK(sym) ? "港股" : "美股") +
      "行情不足（" + (arr ? arr.length : 0) + " 根，可能被限流）");
    return "date,open,high,low,close,volume\n" + arr.map(r => [r[0], r[1], r[3], r[4], r[2], r[5] || 0].join(",")).join("\n");
  }
  const m = String(text || "").match(/\((\[[\s\S]*\])\)/);
  if (!m) throw new Error("行情响应解析失败（可能被限流或代码错误）");
  const arr = JSON.parse(m[1]);
  if (!Array.isArray(arr) || arr.length < 10) throw new Error("行情数据不足（" + (arr ? arr.length : 0) + " 根）");
  /* v1.60.333：实测（2026-12-04）新浪 getKLineData 的 volume 是「股」——600519 单日 5,751,546、
     上证指数 53,889,076,000，都是股数；引擎与战法契约按「手」（1 手=100 股，腾讯源即手）。
     不换算会让成交额虚高 100 倍（战法1 第③步的日线参考值、成交量副图都跟着错），故统一 /100。 */
  return "date,open,high,low,close,volume\n" + arr.map(d => [d.day, d.open, d.high, d.low, d.close,
    Math.round((+d.volume || 0) / 100)].join(",")).join("\n");
}
/* ===== v1.56.9 多源取数链：新浪 → 东财 → 腾讯 → 通达信 MCP（可选）=====
   实测依据（2026-11-13）：
   · 新浪/腾讯 在本机与云主机两端都 200，是真正跨网络稳定的两条；
   · 东财 push2his 全周期（5/15/30/60 分、日/周/月）与港美都能出数据，但按 IP 卡：
     机房 IP 首请求即拒、家宽连发约 15 次后被封且冷却 5 分钟未恢复 → 只做低频兜底 + 冷却；
   · 通达信 MCP 是积分计费服务（https://mcp.tdx.com.cn:3001/mcp，请求头 tdx-api-key: TDX:xxx），
     Key 由用户自己填、默认不启用；查询失败不扣积分，成功一次约 1~2 积分。
   取数口径：兜底源统一转成 date,open,high,low,close,volume 的 CSV，parseKline 直接放行。 */
var SRC_CFG_KEY = "ct_src_cfg_v1";
/* v1.60.3：实测这台 MCP 只挂了 `tdx_wenda_quotes`（问小达，自然语言问答），
   `tdx_kline` 这个工具根本不存在（调用直接 -32602 Tool not found）——
   所以旧默认值「tdx_kline + symbol/period/count 模板」在真机上是永远走不通的死路。
   这版改成问小达的参数模板；若用户换到别的 MCP 服务器仍可用 {tssymbol}/{period}/{count} 老模板。 */
var SRC_DEF = {
  mcpUrl: "https://mcp.tdx.com.cn:3001/mcp",
  mcpKey: "",
  mcpTool: "tdx_wenda_quotes",
  mcpOn: false,
  mcpTpl: '{"question":{question},"range":{range},"page":{page},"size":{size}}'
};
var SRC_COOL = {};      // 源名 → 冷却到期时间戳
var SRC_FAIL = {};      // 源名 → 连续失败次数
var srcCfgCache = null;
function srcCfg(){
  if (srcCfgCache) return srcCfgCache;
  var d = {}, k;
  for (k in SRC_DEF) d[k] = SRC_DEF[k];
  try {
    var raw = nvGet(SRC_CFG_KEY);
    if (raw) {
      var o = JSON.parse(raw);
      for (k in o) if (o[k] !== "" && o[k] !== null && o[k] !== undefined) d[k] = o[k];
    }
  } catch (e) { __diag(e, "silent"); }
  srcCfgCache = d;
  return d;
}
function srcCfgSet(patch){
  var d = srcCfg(), k;
  for (k in patch) d[k] = patch[k];
  srcCfgCache = d;
  nvSet(SRC_CFG_KEY, JSON.stringify(d));
  return d;
}
function srcTag(txt){
  window.__lastSrc = txt || "";
  var el = document.getElementById("srcTag");
  if (el) el.innerHTML = txt || "";
}
/* v1.60.337：按「级别」登记行情来源与复权口径，供结果页「数据体检」读取。
   旧版只把来源写在顶部一行小字里，且多级别联立时那行字永远是最后一次拉取的那一级，
   别的级别根本不知道自己的数据从哪来（结果卡上只能写「未回传」）。 */
function srcOfText(txt){
  var s = String(txt || "");
  if (/东财/.test(s)) {
    var qfq = /fqt=1/.test(s);
    return { src: "东财", adj: qfq ? "东财 fqt=1（前复权）" : "东财 fqt=0（不复权）" };
  }
  if (/新浪/.test(s)) return { src: "新浪", adj: "新浪（不复权）" };
  if (/腾讯/.test(s)) return { src: "腾讯", adj: "腾讯 fqkline（前复权）" };
  if (/通达信/.test(s)) return { src: "通达信 MCP", adj: "通达信口径（未声明复权）" };
  if (/ifzq\.gtimg|gtimg\.cn/.test(s)) return { src: "腾讯", adj: "腾讯 fqkline（前复权）" };
  if (/eastmoney/.test(s)) return { src: "东财", adj: (/fqt=1/.test(s) ? "东财 fqt=1（前复权）" : "东财 fqt=0（不复权）") };
  if (/sina/.test(s)) return { src: "新浪", adj: "新浪（不复权）" };
  return null;
}
function lsrcSet(lv, txt){
  if (!lv) return;
  var o = srcOfText(txt);
  if (!o) return;
  if (!window.__LSRC) window.__LSRC = {};
  window.__LSRC[lv] = o;
}
function lsrcSetMonth(note){
  /* v1.60.341：月线源失败会走「日线聚合」兜底，来源必须如实登记，
     否则体检卡会拿「东财月线」去描述一份日线聚合数据（纵轴根数差 20 倍）。 */
  var nt = String(note || "");
  var dayAgg = /日线聚合/.test(nt);
  var sinaM = /新浪月线/.test(nt);
  var m0 = dayAgg
    ? { src: "日线聚合（月线源不可用）", adj: "日线源（不复权），按自然月合成" }
    : (sinaM ? { src: "新浪月线", adj: "新浪（不复权，scale=7200）" }
             : { src: "东财月线", adj: "东财 fqt=0（不复权，月线源）" });
  if (!window.__LSRC) window.__LSRC = {};
  /* v1.60.341：季线/年线是把月线再合成，来源不能原样复制「月线」，否则卡面会把
     「季线 102 根」写成「来源 新浪月线」，看不出它是二次合成的。 */
  window.__LSRC["月线"] = m0;
  window.__LSRC["季线"] = { src: "月线聚合季线（" + m0.src + "）", adj: m0.adj };
  window.__LSRC["年线"] = { src: "月线聚合年线（" + m0.src + "）", adj: m0.adj };
}
function srcCooling(name){ return (SRC_COOL[name] || 0) > Date.now(); }
function srcGood(name){ SRC_FAIL[name] = 0; }
function srcBad(name, coolMs){
  SRC_FAIL[name] = (SRC_FAIL[name] || 0) + 1;
  if (coolMs) SRC_COOL[name] = Date.now() + coolMs;
  else if (SRC_FAIL[name] >= 3) SRC_COOL[name] = Date.now() + 120000;
}
/* 从 klineUrl() 生成的 URL 反解出 (代码, 周期分钟, 根数)，兜底源要用。
   v1.58.0：加了东财 URL 的解析——港美股分钟级现在以东财为主源，必须先认出它，
   否则 fetchKlineText 会把东财的失败记到「新浪」账上，把正常的 A 股新浪源连坐冷却。 */
function urlSpec(url){
  var u = String(url || ""), m;
  m = u.match(/getKLineData\?symbol=([a-zA-Z0-9.]+)&scale=(\d+)&[\s\S]*?datalen=(\d+)/);
  if (m) return { sym: m[1], scale: +m[2], n: +m[3], src: "sina" };
  m = u.match(/fqkline\/get\?param=([a-zA-Z0-9.]+),(\w+),,,(\d+)/);
  if (m) return { sym: m[1], scale: (m[2] === "day" ? 240 : 240), n: +m[3], src: "tencent" };
  m = u.match(/minute\/query\?code=([a-zA-Z0-9.]+)/);
  if (m) return { sym: m[1], scale: 5, n: 0, src: "tencent" };
  m = u.match(/push2his[\s\S]*?secid=([^&]+)[\s\S]*?klt=(\d+)/);
  if (m) {
    var sid = m[1], klt = +m[2];
    var mk = sid.split(".")[0], body = sid.split(".")[1] || "";
    var sym2 = /^116$/.test(mk) ? ("hk" + hkSym(body).slice(2))
             : /^10[5-7]$/.test(mk) ? ("us" + body.toUpperCase() + (mk === "106" ? ".N" : mk === "107" ? ".P" : ".OQ"))
             : /^1$/.test(mk) ? ("sh" + body) : ("sz" + body);
    var lm = u.match(/lmt=(\d+)/);
    return { sym: sym2, scale: (klt === 101 ? 240 : klt), n: lm ? +lm[1] : 320, src: "em" };
  }
  return null;
}
/* ---------- 东财 ---------- */
function emSecid(sym){
  var s = String(sym || "").toLowerCase();
  if (/^hk/.test(s)) return "116." + s.slice(2);
  if (/^us/.test(s)) {
    var body = s.slice(2).toUpperCase(), mk = "105";   // 105=NASDAQ 106=NYSE 107=AMEX
    if (/\.N$/.test(body)) mk = "106";
    else if (/\.(P|A)$/.test(body)) mk = "107";
    body = body.replace(/\.(OQ|N|P|A)$/, "");
    return mk + "." + body;
  }
  var d = s.replace(/^(sh|sz|bj)/, "");
  if (/^bj/.test(s)) return "0." + d;                       // 北交所：东财归在 0 市场
  if (/^(60|68|90|51|58|56|50|11|13)/.test(d)) return "1." + d;
  if (/^(00|30|12|15|16|18|39|8|4|9)/.test(d)) return "0." + d;
  return "1." + d;
}
function emKlt(scale){
  /* v1.60.11：5040 表示"月线"（东财 klt=103），月/季/年三档共用这一条源 */
  var m = { 1: 1, 5: 5, 15: 15, 30: 30, 60: 60, 240: 101, 5040: 103 };
  return m[scale] || 101;
}
// fqt=0（不复权）与新浪主源口径对齐；用 fqt=1 会让中枢/止损位整体漂移约 2%
// v1.58.0：港美股反过来必须用 fqt=1（前复权）——港股老千股大比例配股/拆股多，不复权会在图上
// 出现断崖，直接毁掉笔和中枢；A 股仍保持 fqt=0，不动既有的口径对齐。
function emUrl(sym, scale, n){
  var s = String(sym || "").toLowerCase();
  var fqt = isForeign(s) ? 1 : 0;
  return "https://push2his.eastmoney.com/api/qt/stock/kline/get?secid=" + emSecid(sym) +
    "&fields1=f1,f2,f3&fields2=f51,f52,f53,f54,f55,f56,f57&klt=" + emKlt(scale) +
    "&fqt=" + fqt + "&end=20500101&lmt=" + (n || 320);
}
// 东财字段顺序是「日期,开,收,高,低,量,额」，第 3 位是收盘，不能按常见顺序取
function emCsv(text){
  var d = JSON.parse(String(text || "").trim());
  var arr = ((d.data || {}).klines) || [];
  if (arr.length < 10) throw new Error("东财行情不足（" + arr.length + " 根）");
  var rows = arr.map(function(s){
    var f = String(s).split(",");
    /* v1.58.0：日线时间戳是 "2026-11-19"，分钟线是 "2026-11-19 10:40"。
       原来一律 slice(0,10)，把分钟线压成同一天，同一天几十根 bar 时间戳全相同 →
       排序去重后结构全乱。含空格的保留到分钟。 */
    var ts = String(f[0]).trim();
    ts = ts.indexOf(" ") > 0 ? ts.slice(0, 16) : ts.slice(0, 10);
    return [ts, f[1], f[3], f[4], f[2], f[5] || 0];
  });
  return "date,open,high,low,close,volume\n" + rows.join("\n");
}
/* ---------- 腾讯（日线兜底；前复权，与主源口径不同，会在来源标记里注明）---------- */
function txUrl(sym, n){
  return "https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=" + sym + ",day,,," + (n || 320) + ",qfq";
}
// 腾讯：[date,open,close,high,low,volume]
function txCsv(text, sym){
  var d = JSON.parse(String(text || "").trim());
  var o = (d.data || {})[sym] || {};
  var arr = o.qfqmonth || o.month || o.qfqday || o.day || [];
  if (arr.length < 10) throw new Error("腾讯行情不足（" + arr.length + " 根）");
  var rows = arr.map(function(r){ return [r[0], r[1], r[3], r[4], r[2], r[5] || 0]; });
  return "date,open,high,low,close,volume\n" + rows.join("\n");
}
function looksLikeKline(text, spec){
  var t = String(text || "");
  if (!t || t.length < 60) return false;
  if (/^date,open,high,low,close,volume/.test(t.replace(/\s+$/, ""))) return true;
  /* v1.58.0：东财 push2his 返回 {"data":{"klines":[...]}}，不含 "day"/qfqday。
     港美股分钟级已以东财为主源，不认这个格式会把「取到数据」判成失败，
     接着把东财丢进冷却，港美分钟就永久取不到。 */
  if (/"klines"\s*:/.test(t)) return true;
  if (spec && /^(hk|us)/.test(spec.sym)) return /qfqday|"day"/.test(t);
  return /\(\[[\s\S]*\]\)/.test(t);
}
/* ================= v1.57.5 原生桥适配层（Android / iOS 双端） =================
   Android：window.AndroidBridge 是同步 JS 接口（@JavascriptInterface，能直接拿到返回值）。
   iOS：WKWebView 的 messageHandlers 只能单向 postMessage，没有返回值。所以这里分两类：
     · 同步能力（getSetting / licenseInfo）：iOS 由启动时注入的 window.__IOS_PRELOAD__ 提供；
     · 异步能力（fetchKline / postJson / activateLicense / deactivateLicense / saveTextFile）：
       回调函数名随消息一起发给原生，原生算完 evaluateJavaScript("回调名(结果)") 回来。
   对上层 JS 调用方，两端语义保持一致：Android 拿同步返回值，iOS 拿 null 并等全局回调。 */
var NATIVE = (function(){
  var ios = (window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.chanNative)
          ? window.webkit.messageHandlers.chanNative : null;
  var ab = (typeof window.AndroidBridge !== "undefined" && window.AndroidBridge) ? window.AndroidBridge : null;
  function post(m, a, cb){
    try { ios.postMessage({ m: m, a: a || [], cb: cb || "" }); return true; }
    catch (e) { return false; }
  }
  return {
    platform: ios ? "ios" : (ab ? "android" : "web"),
    inApp: function(){ return !!(ios || ab); },

    /* ---------- 网络（异步回调） ---------- */
    canFetchKline: function(){ return !!(ab && ab.fetchKline) || !!ios; },
    fetchKline: function(url, cbName){
      if (ab && ab.fetchKline) { ab.fetchKline(url, cbName); return; }
      post("fetchKline", [url, cbName], cbName);
    },
    canPostJson: function(){ return !!(ab && ab.postJson) || !!ios; },
    postJson: function(url, headers, body, cbName){
      if (ab && ab.postJson) { ab.postJson(url, headers, body, cbName); return; }
      post("postJson", [url, headers, body, cbName], cbName);
    },

    /* ---------- 设置（同步读，异步写） ---------- */
    getSetting: function(k){
      if (ab && ab.getSetting) { try { return ab.getSetting(k); } catch (e) { return ""; } }
      var pre = (window.__IOS_PRELOAD__ || {}).settings || {};
      return pre[k] || "";
    },
    saveSetting: function(k, v){
      if (ab && ab.saveSetting) { try { ab.saveSetting(k, String(v)); } catch (e) { __diag(e, "silent"); } return; }
      post("saveSetting", [k, String(v)]);
    },

    /* ---------- 授权 ---------- */
    canLicense: function(){ return !!(ab && ab.licenseInfo) || !!ios; },
    licenseInfo: function(){
      if (ab && ab.licenseInfo) { try { return ab.licenseInfo(); } catch (e) { return ""; } }
      var lic = (window.__IOS_PRELOAD__ || {}).license;
      return JSON.stringify(lic || { ok: false, reason: "未初始化", inApp: true, machine: "" });
    },
    /** Android 返回 JSON 字符串；iOS 返回 null，结果走 window.__onActivate */
    activateLicense: function(code){
      if (ab && ab.activateLicense) {
        try { return ab.activateLicense(code); }
        catch (e) { return JSON.stringify({ ok: false, reason: String((e && e.message) || e) }); }
      }
      post("activateLicense", [code], "__onActivate");
      return null;
    },
    /** Android 返回 JSON 字符串；iOS 返回 null，结果走 window.__onDeactivate */
    deactivateLicense: function(){
      if (ab && ab.deactivateLicense) {
        try { return ab.deactivateLicense(); } catch (e) { return ""; }
      }
      post("deactivateLicense", [], "__onDeactivate");
      return null;
    },

    /* ---------- 文件导出 ---------- */
    canSaveFile: function(){ return !!(ab && ab.saveTextFile) || !!ios; },
    /** Android 返回 JSON 字符串；iOS 返回 null，结果走 window.__onSaveText */
    saveTextFile: function(name, content){
      if (ab && ab.saveTextFile) {
        try { return ab.saveTextFile(name, content); }
        catch (e) { return JSON.stringify({ ok: false, err: String((e && e.message) || e) }); }
      }
      post("saveTextFile", [name, content], "__onSaveText");
      return null;
    },
    requestStorage: function(){
      if (ab && ab.requestStorage) { try { ab.requestStorage(); } catch (e) { __diag(e, "silent"); } }
    },

    /* ---------- 每日提醒 ---------- */
    canAlarm: function(){ return !!(ab && ab.setDailyAlarm) || !!ios; },
    setDailyAlarm: function(hh, mm, title, body, on, kind){
      if (ab && ab.setDailyAlarm) { try { ab.setDailyAlarm(hh, mm, title, body, on, kind); } catch (e) { __diag(e, "silent"); } return; }
      post("setDailyAlarm", [hh, mm, title, body, !!on, kind]);
    },

    /* ---------- v1.60.359 持仓巡检后台守护 ----------
       Android：交给 AlarmManager（HoldTickReceiver），切后台/锁屏也能到点唤醒页面跑一轮；
       iOS / 浏览器：没有对应能力，返回 false，页面据此把「守护」标成未启用，不谎报。 */
    canHoldAlarm: function(){ return !!(ab && ab.setHoldAlarm); },
    canWfAlarm: function(){ return !!(ab && ab.setWfAlarm); },
    setWfAlarm: function(nextAt, on, count, summary){
      if (ab && ab.setWfAlarm) {
        try { ab.setWfAlarm(Math.max(0, Number(nextAt) || 0), !!on, count | 0, String(summary || "")); return true; }
        catch (e) { return false; }
      }
      return false;
    },
    setHoldAlarm: function(min, on, weekday, session, last){
      if (ab && ab.setHoldAlarm) {
        /* last 是毫秒时间戳（约 1.8e12），不能走位运算截成 int32，必须原样传 Number */
        try { ab.setHoldAlarm(min | 0, !!on, !!weekday, !!session, Math.max(0, Number(last) || 0)); return true; }
        catch (e) { return false; }
      }
      return false;
    }
  };
})();

/* 统一封装一次 GET（有原生桥走桥，浏览器环境走 fetch）
   v1.56.14：①超时 14s→22s（原生桥读超时 20s，14s 会先判死）；
   ②原生桥失败时回传 "__ERR__原因|字节数"，这里登记到 RV_FETCH_ERR，让报错能说清卡在哪一层。 */
var RV_FETCH_ERR = {};
/* v1.60.371 Web/PWA：新浪与东财的 K 线接口不带 CORS 头，浏览器 fetch 会被同源策略拦死。
   这两家都支持 JSONP：新浪用 URL 里的 var _=，东财认 cb=。用 script 注入绕过 CORS，
   返回仍归一成原来的文本形状（新浪保留 (...) 包裹，东财给纯 JSON）。 */
var __jsonpSeq = 0;
function webJsonpFetch(url, timeoutMs, cb){
  var isSina = /getKLineData/i.test(url || "");
  var isEm = /push2his\.eastmoney|push2\.eastmoney|eastmoney\.com/i.test(url || "");
  var name = isSina ? "_" : ("__chanJsonp" + (++__jsonpSeq));
  var scriptUrl = url;
  if (!isSina) scriptUrl += (url.indexOf("?") >= 0 ? "&" : "?") + "cb=" + name;
  var done = false, script = null, timer = null;
  function finish(val, err){
    if (done) return; done = true;
    try { clearTimeout(timer); } catch (e) {}
    try { if (script && script.parentNode) script.parentNode.removeChild(script); } catch (e) {}
    try { delete window[name]; } catch (e) { window[name] = undefined; }
    if (err || val === undefined || val === null) { RV_FETCH_ERR[url] = "JSONP 失败：" + (err || "无数据"); cb(null); return; }
    var text;
    try { text = isSina ? ("(" + JSON.stringify(val) + ")") : (typeof val === "string" ? val : JSON.stringify(val)); }
    catch (e) { RV_FETCH_ERR[url] = "JSONP 序列化失败：" + e.message; cb(null); return; }
    cb(text);
  }
  window[name] = function(data){ finish(data, null); };
  timer = setTimeout(function(){ finish(null, "本地超时 " + ((timeoutMs || 20000) / 1000) + " 秒"); }, timeoutMs || 20000);
  script = document.createElement("script");
  script.async = true;
  script.charset = isSina ? "gbk" : "utf-8";
  script.onerror = function(){ finish(null, "脚本加载失败"); };
  script.onload = function(){ setTimeout(function(){
    if (!done) {
      var data = window[name];
      if (data !== undefined && data !== null) finish(data, null);
      else finish(null, "JSONP 无回调数据");
    }
  }, 0); };
  script.src = scriptUrl;
  (document.head || document.documentElement).appendChild(script);
}
function rawFetch(url, timeoutMs, cb){
  var settled = false;
  function once(t){ if (settled) return; settled = true; cb(t); }
  function done(t){
    clearTimeout(timer);
    if (typeof t === "string" && t.indexOf("__ERR__") === 0) {
      var bar = t.indexOf("|", 7);
      RV_FETCH_ERR[url] = t.slice(7, bar < 0 ? undefined : bar);
      once(null);
      return;
    }
    once(t);
  }
  var timer = setTimeout(function(){
    RV_FETCH_ERR[url] = RV_FETCH_ERR[url] || "本地超时 " + ((timeoutMs || 22000) / 1000) + " 秒未返回";
    once(null);
  }, timeoutMs || 22000);
  /* 浏览器/PWA：CORS 拦死的行情接口改走 JSONP */
  if (NATIVE.platform === "web" && /getKLineData|kline|fqkline|KLine|push2his\.eastmoney|push2\.eastmoney/i.test(url || "")) {
    try { clearTimeout(timer); } catch (e) {}
    webJsonpFetch(url, timeoutMs, done);
    return;
  }
  if (NATIVE.canFetchKline()) {
    var seq = (window.__klineSeq || 0) + 1;
    window.__klineSeq = seq;
    var name = "__klineCb" + seq;
    var viaFetch = false;
    window[name] = function(t){
      try { delete window[name]; } catch (e) { __diag(e, "silent"); }
      /* v357.0：原生桥明确失败（__ERR__：DNS/TLS/超时/HTTP 4xx）时，再用 WebView 自己的 fetch 试一次。
         两条通道的 TLS 与代理由不同组件处理，桥挂了不代表接口挂了——用户看到的就是"自检通过但业务全空"。
         桥成功时行为完全不变，不额外发请求。 */
      if (!viaFetch && typeof t === "string" && t.indexOf("__ERR__") === 0) {
        viaFetch = true;
        RV_FETCH_ERR[url] = "原生桥失败，已用 fetch 重试：" + t.slice(7, 80);
        fetch(url).then(function(r){ return r.text(); }).then(done).catch(function(){ done(t); });
        return;
      }
      done(t);
    };
    NATIVE.fetchKline(url, name);
  } else {
    fetch(url).then(function(r){ return r.text(); }).then(done).catch(function(e){ RV_FETCH_ERR[url] = "fetch 异常：" + ((e && e.message) || "未知"); done(null); });
  }
}
/* ---------- 通达信 MCP（JSON-RPC / streamable HTTP）---------- */
var MCP_PERIOD = { 1: "1m", 5: "5m", 15: "15m", 30: "30m", 60: "1h", 240: "1d" };
var MCP_PERIOD_CN = { "1m": "1分钟", "5m": "5分钟", "15m": "15分钟", "30m": "30分钟", "1h": "60分钟", "1d": "日线" };
function mcpPost(rawBody, cb){
  var cfg = srcCfg();
  if (!NATIVE.canPostJson()) { cb({ status: 0, err: "当前环境不支持 MCP（需在 App 内使用）" }); return; }
  var headers = { "tdx-api-key": cfg.mcpKey };
  if (window.__mcpSid) headers["Mcp-Session-Id"] = window.__mcpSid;
  var name = "__mcpCb" + ((window.__mcpSeq = (window.__mcpSeq || 0) + 1));
  var settled = false;
  function fin(res){ if (settled) return; settled = true; try { delete window[name]; } catch (e) { __diag(e, "silent"); } cb(res); }
  var timer = setTimeout(function(){ fin({ status: 0, err: "MCP 请求超时（45 秒）" }); }, 46000);
  window[name] = function(t){
    clearTimeout(timer);
    var res = {};
    try { res = JSON.parse(t || "{}"); } catch (e) { res = { status: 0, err: "原生桥返回不是 JSON" }; }
    if (res.sessionId) window.__mcpSid = res.sessionId;
    fin(res);
  };
  NATIVE.postJson(cfg.mcpUrl, JSON.stringify(headers), rawBody, name);
}
// MCP 应答可能是纯 JSON，也可能是 SSE（event: message / data: {...}）
function mcpParse(res){
  var body = String((res && res.body) || "");
  var err = (res && res.err) || "";
  if (res && res.status && (res.status < 200 || res.status >= 300)) err = err || ("HTTP " + res.status);
  var msgs = [];
  if (body) {
    body.split(/\r?\n\r?\n/).forEach(function(ch){
      var data = ch.split(/\r?\n/).filter(function(l){ return /^data\s*:/.test(l); })
        .map(function(l){ return l.replace(/^data\s*:\s*/, ""); });
      if (data.length) { try { msgs.push(JSON.parse(data.join("\n"))); } catch (e) { __diag(e, "silent"); } }
    });
    if (!msgs.length) {
      try { msgs.push(JSON.parse(body)); }
      catch (e) {
        var k = body.indexOf("{");
        if (k >= 0) { try { msgs.push(JSON.parse(body.slice(k))); } catch (e2) { __diag(e2, "silent"); } }
      }
    }
  }
  return { msgs: msgs, err: err, status: res && res.status };
}
function mcpRpc(method, params, cb){
  var req = JSON.stringify({
    jsonrpc: "2.0",
    id: (window.__mcpId = (window.__mcpId || 0) + 1),
    method: method,
    params: params || {}
  });
  mcpPost(req, function(res){
    var p = mcpParse(res);
    if (!p.msgs.length) { cb(null, p.err || "MCP 无响应内容"); return; }
    var msg = p.msgs[p.msgs.length - 1];
    if (msg && msg.error) { cb(null, msg.error.message || JSON.stringify(msg.error)); return; }
    cb((msg && msg.result) || {}, null);
  });
}
function mcpEnsure(cb){
  if (window.__mcpReady) { cb(null); return; }
  mcpRpc("initialize", {
    protocolVersion: "2025-06-18", capabilities: {},
    clientInfo: { name: "ChanTheory", version: "1.56.9" }
  }, function(r, e){
    if (e) { cb(e); return; }
    window.__mcpReady = true;
    try { mcpPost(JSON.stringify({ jsonrpc: "2.0", method: "notifications/initialized" }), function(){}); } catch (x) { __diag(x, "silent"); }
    cb(null);
  });
}
function mcpArgs(sym, scale, n){
  var cfg = srcCfg();
  var digits = String(sym).replace(/^(sh|sz|bj|hk|us)/i, "");
  var mk = /^sh/.test(sym) ? "SH" : (/^sz/.test(sym) ? "SZ" : (/^bj/.test(sym) ? "BJ" : (/^hk/.test(sym) ? "HK" : "US")));
  var period = MCP_PERIOD[scale] || "1d";
  var periodCn = MCP_PERIOD_CN[period] || period;
  var vars = {
    code: digits, symbol: sym, tssymbol: digits + "." + mk, market: mk,
    period: period, count: n || 320, start: "", end: "",
    /* v1.60.3 问小达参数：一句话说清「哪个品种、什么周期、要哪些字段」 */
    question: digits + " " + (mk === "HK" ? "港股" : (mk === "US" ? "美股" : "A股")) + " " + periodCn + "K线 时间 开盘 最高 最低 收盘 成交量",
    range: mk === "HK" ? "HK-GP" : (mk === "SH" || mk === "SZ" || mk === "BJ" ? "AG" : "ZS"),
    page: 1, size: Math.min(100, n || 320)
  };
  var tpl = cfg.mcpTpl || SRC_DEF.mcpTpl;
  var json = tpl.replace(/\{(\w+)\}/g, function(_, k){
    var v = vars[k];
    if (v === undefined || v === null || v === "") return "null";
    return (typeof v === "number") ? String(v) : JSON.stringify(v);
  });
  return JSON.parse(json);
}
function toBar(src){
  var o = {}, k;
  for (k in src) o[String(k).toLowerCase()] = src[k];   // Date/Open/Close 这类大写键名也要认
  var d = String(o.date || o.day || o.time || o.dt || o.trade_date || "").replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3");
  var v = {
    date: d, open: parseFloat(o.open), high: parseFloat(o.high),
    low: parseFloat(o.low), close: parseFloat(o.close),
    volume: parseFloat(o.volume != null ? o.volume : (o.vol != null ? o.vol : 0))
  };
  return v;
}
function validBar(b){
  return b.date && isFinite(b.open) && isFinite(b.high) && isFinite(b.low) && isFinite(b.close) &&
         b.high >= Math.max(b.open, b.close) - 1e-6 && b.low <= Math.min(b.open, b.close) + 1e-6;
}
// [日期, 数...] 行数组：字段顺序不明时，用"最高≥开收、最低≤开收"反推是 开收高低 还是 开高低收
function rowToBar(r){
  var date = String(r[0]).replace(/^(\d{4})(\d{2})(\d{2})$/, "$1-$2-$3").slice(0, 19);
  var nums = r.slice(1).map(function(x){ return parseFloat(x); });
  var variants = [
    { open: nums[0], close: nums[1], high: nums[2], low: nums[3], volume: nums[4] || 0 },  // 开收高低
    { open: nums[0], high: nums[1], low: nums[2], close: nums[3], volume: nums[4] || 0 }   // 开高低收
  ];
  for (var i = 0; i < variants.length; i++) {
    var b = variants[i];
    b.date = date;
    if (validBar(b)) return b;
  }
  var fb = variants[0]; fb.date = date;
  return fb;
}
function barsToCsv(bars){
  var ok = bars.filter(validBar);
  if (ok.length < 10) throw new Error("MCP 返回的有效K线不足（" + ok.length + " 根）");
  return "date,open,high,low,close,volume\n" + ok.map(function(b){
    return [b.date, b.open.toFixed(2), b.high.toFixed(2), b.low.toFixed(2), b.close.toFixed(2), Math.round(b.volume || 0)].join(",");
  }).join("\n");
}
// 在任意 MCP 返回结构里找 K 线：对象数组 / 行数组 / 并行数组（Date,Open,High,Low,Close,Volume）
/* v1.60.3 问小达（tdx_wenda_quotes）返回的是自然语言 + Markdown 表格，
   不是标准 K 线数组，所以补一层表格解析：表头中英都认，缺字段就不认。 */
var MD_COL = {
  date: ["时间", "日期", "date", "time", "dt", "trade_date"],
  open: ["开盘", "open"],
  high: ["最高", "high"],
  low: ["最低", "low"],
  close: ["收盘", "close"],
  volume: ["成交量", "volume", "vol"]
};
function mdTableBars(txt){
  var src = String(txt || "");
  if (src.indexOf("|") < 0) return null;
  var lines = src.split(/\r?\n/).filter(function(l){ return /^\s*\|/.test(l); });
  if (lines.length < 6) return null;
  function cells(l){
    return l.replace(/^\s*\|/, "").replace(/\|\s*$/, "").split("|").map(function(s){ return s.trim(); });
  }
  var head = cells(lines[0]);
  var body = lines.slice(1);
  if (body.length && body[0].replace(/[|\s:\-]/g, "") === "") body = body.slice(1);   // 去掉 |---| 分隔行
  var rows = body.map(cells).filter(function(r){ return r.length === head.length; });
  if (rows.length < 5) return null;
  var idx = {}, miss = [];
  Object.keys(MD_COL).forEach(function(n){
    var i = -1;
    for (var k = 0; k < head.length; k++) {
      var h = head[k].toLowerCase();
      for (var j = 0; j < MD_COL[n].length; j++) {
        if (h.indexOf(MD_COL[n][j]) >= 0) { i = k; break; }
      }
      if (i >= 0) break;
    }
    if (i < 0) miss.push(n); else idx[n] = i;
  });
  if (miss.length) return null;
  return rows.map(function(r){
    return toBar({
      date: r[idx.date], open: r[idx.open], high: r[idx.high],
      low: r[idx.low], close: r[idx.close], volume: r[idx.volume]
    });
  });
}
function mcpFindMdBars(node, depth){
  depth = depth || 0;
  if (node === null || node === undefined || depth > 9) return null;
  if (typeof node === "string") return mdTableBars(node);
  if (typeof node === "object") {
    var keys = Object.keys(node);
    for (var i = 0; i < keys.length; i++) {
      var r = mcpFindMdBars(node[keys[i]], depth + 1);
      if (r) return r;
    }
  }
  return null;
}
function mcpBarsToCsv(result){
  var hit = null;
  (function walk(node, depth){
    if (hit || node === null || node === undefined || depth > 9) return;
    if (Array.isArray(node)) {
      if (node.length >= 5 && node[0] && typeof node[0] === "object" && !Array.isArray(node[0])) {
        var lo = {};
        Object.keys(node[0]).forEach(function(k){ lo[k.toLowerCase()] = 1; });
        if (lo.close) { hit = { kind: "obj", rows: node }; return; }
      }
      if (node.length >= 5 && Array.isArray(node[0]) && node[0].length >= 5) { hit = { kind: "row", rows: node }; return; }
      for (var i = 0; i < node.length && !hit; i++) walk(node[i], depth + 1);
      return;
    }
    // MCP 工具常把结构化数据塞在 content[].text 的字符串里，这里再剥一层
    if (typeof node === "string") {
      var sv = node.trim();
      if (sv.length > 80 && (sv.charAt(0) === "{" || sv.charAt(0) === "[")) {
        try { walk(JSON.parse(sv), depth + 1); } catch (e) { __diag(e, "silent"); }
      }
      return;
    }
    if (typeof node === "object") {
      var map = {}, n = -1;
      Object.keys(node).forEach(function(k){
        var v = node[k];
        if (Array.isArray(v) && v.length && (typeof v[0] === "number" || typeof v[0] === "string")) {
          map[k.toLowerCase()] = v;
          if (n < 0 || v.length < n) n = v.length;
        }
      });
      var dKey = map.date ? "date" : (map.time ? "time" : (map.dt ? "dt" : (map.day ? "day" : (map.trade_date ? "trade_date" : null))));
      if (dKey && map.close && map.open && map.high && map.low) {
        hit = { kind: "par", map: map, key: dKey, len: n };
        return;
      }
      for (var k in node) walk(node[k], depth + 1);
    }
  })(result, 0);
  if (!hit) {
    var md = mcpFindMdBars(result);
    if (md) return barsToCsv(md);
    throw new Error("MCP 返回里没找到 K 线数组");
  }
  if (hit.kind === "obj") return barsToCsv(hit.rows.map(toBar));
  if (hit.kind === "row") return barsToCsv(hit.rows.map(rowToBar));
  var bars = [];
  for (var i = 0; i < hit.len; i++) {
    bars.push(toBar({
      date: hit.map[hit.key][i], open: hit.map.open[i], high: hit.map.high[i],
      low: hit.map.low[i], close: hit.map.close[i],
      volume: (hit.map.volume ? hit.map.volume[i] : (hit.map.vol ? hit.map.vol[i] : 0))
    }));
  }
  return barsToCsv(bars);
}
function mcpKline(sym, scale, n, cb){
  mcpEnsure(function(e){
    if (e) { cb(null, e); return; }
    var args;
    try { args = mcpArgs(sym, scale, n); } catch (ex) { cb(null, ex.message); return; }
    var tool = srcCfg().mcpTool || "tdx_wenda_quotes";
    mcpRpc("tools/call", { name: tool, arguments: args }, function(r, e2){
      if (e2) { cb(null, e2); return; }
      var csv;
      try { csv = mcpBarsToCsv(r); } catch (ex2) { cb(null, ex2.message + "（工具=" + tool + "，参数=" + JSON.stringify(args) + "）"); return; }
      cb(csv, null);
    });
  });
}
/* ---------- 取数链 ---------- */
function fetchKlineText(url, cb){
  /* v1.56.15：只有真正的 K 线地址才进"多源兜底链"。
     实机证据（2026-11-13 13:23）：设置页「取数链路自检」6/6 全绿（腾讯 23ms、新浪板块 150ms、
     东财涨停池 85ms），但同一分钟的选股/持仓却报"板块接口无响应""一只都没取到"。
     原因是报价、板块列表、涨停池、排行榜这些一次性文本请求也被送进了这条 K 线链：
     它们的返回不是 K 线格式 → looksLikeKline=false → srcBad("新浪") 记账，
     连记 3 次就把"新浪"整体冷却 120 秒（设置页那句"冷却中的数据源：新浪"就是这么来的），
     之后所有正常请求都被连坐判成无响应。自检按钮直接走 rawFetch，所以自检全绿、功能全红。 */
  var isKlineUrl = /getKLineData|kline|fqkline|KLine/i.test(url || "");
  if (!isKlineUrl) { rawFetch(url, 22000, cb); return; }
  var spec = urlSpec(url);
  var cfg = srcCfg();
  /* v1.58.0：主源不再恒为「新浪」——港美日线主源是腾讯、港美分钟主源是东财，
     标签必须跟着真实来源走，否则失败会记错账（详见 urlSpec 注释）。 */
  var firstKey = spec ? (spec.src === "tencent" ? "腾讯" : (spec.src === "em" ? "东财" : "新浪")) : "新浪";
  var steps = [{ key: firstKey, kind: "primary", url: url }];
  if (spec) {
    if (firstKey !== "东财") steps.push({ key: "东财", kind: "em", sym: spec.sym, scale: spec.scale, n: spec.n || 320 });
    /* v1.58.0：腾讯这条兜底只拉日线（txUrl 固定 day）。分钟级请求如果退到腾讯，
       会拿日线冒充分钟线去做 5/30 分钟结构，结论全错但界面不报错（静默污染）。
       所以分钟内不再推腾讯兜底。 */
    if (firstKey !== "腾讯" && (spec.scale || 0) >= 240) steps.push({ key: "腾讯", kind: "tx", sym: spec.sym, n: spec.n || 320 });
    /* v1.60.3：问小达的 range 只有 AG / HK-GP / JJ / ZS 四档，美股没有对应值，
       别为了拿不到的东西白跑一次扣积分，美股不进 MCP 兜底。 */
    if (cfg.mcpOn && cfg.mcpKey && spec && !/^us/i.test(spec.sym || "")) {
      steps.push({ key: "通达信MCP", kind: "mcp", sym: spec.sym, scale: spec.scale, n: spec.n || 320 });
    }
  }
  var i = 0;
  function finish(t, name, note){
    if (t) {
      /* v1.60.337：把数据源与复权口径留给「数据体检」，不再只写在顶部小字里 */
      window.__KSRC = name + (note ? "（" + note + "）" : "");
      window.__KADJ = /东财/.test(name) ? "东财口径（不复权）" : (/腾讯/.test(name) ? "前复权（腾讯 fqkline）" : (/新浪/.test(name) ? "新浪口径（不复权）" : "未标注"));
      srcTag("行情来源：<b>" + name + "</b>" + (note ? "（" + note + "）" : ""));
    } else {
      srcTag("行情来源：<span style='color:#c0392b'>全部数据源均失败</span>（已尝试 " + steps.length + " 条线路" +
        (window.__lastMcpErr ? "；MCP 报错：" + String(window.__lastMcpErr).slice(0, 80) : "") + "）");
    }
    cb(t);
  }
  function next(){
    if (i >= steps.length) { finish(null); return; }
    var st = steps[i++];
    if (st.key !== "新浪" && srcCooling(st.key)) return next();     // 冷却中的源直接跳过
    if (st.kind === "primary") {
      // v1.56.15：14s→20s，与原生桥 20s 读超时对齐，避免真机慢网被本地超时先判死
      rawFetch(st.url, 20000, function(t){
        if (looksLikeKline(t, spec)) { srcGood(st.key); finish(t, st.key, ""); }
        else { srcBad(st.key); next(); }
      });
      return;
    }
    if (st.kind === "em") {
      rawFetch(emUrl(st.sym, st.scale, st.n), 12000, function(t){
        var csv = null;
        try { csv = emCsv(t); } catch (e) { csv = null; }
        if (csv) { srcGood(st.key); finish(csv, st.key, "兜底源，不复权口径与主源一致"); }
        else { srcBad(st.key, 600000); next(); }     // 东财实测：封后 5 分钟仍未恢复，按 10 分钟冷却
      });
      return;
    }
    if (st.kind === "tx") {
      rawFetch(txUrl(st.sym, st.n), 12000, function(t){
        var csv = null;
        try { csv = txCsv(t, st.sym); } catch (e) { csv = null; }
        if (csv) { srcGood(st.key); finish(csv, st.key, "兜底源，前复权口径，价位与主源有差异"); }
        else { srcBad(st.key); next(); }
      });
      return;
    }
    if (st.kind === "mcp") {
      mcpKline(st.sym, st.scale, st.n, function(csv, err){
        if (csv) { srcGood(st.key); finish(csv, st.key, "积分计费，单次约 1~2 积分"); }
        else {
          srcBad(st.key);
          if (err) window.__lastMcpErr = err;
          next();
        }
      });
      return;
    }
    next();
  }
  next();
}
function fetchKlinePromise(url){
  return new Promise(resolve => fetchKlineText(url, resolve));
}
/* v1.60.97：周线由日线合成，而日线只拉 1023 根 → 周线仅约 232 根，实测 600733 周线 stage 直接算不出来
   （rebound_retest 为 undefined）；同时次级别日线也只有 4 年，覆盖不了 2021-10 那样的反弹笔。
   新浪 datalen 上限 1023（传 2400 实测返回 null），东财 lmt=2400 实测回 2400 根、覆盖 12 年，
   所以长历史走东财，失败再按 1023 回落新浪，并按「实际拿到多少根」择优，避免静默拿到短历史还不知道。
   cb(text, bars, srcNote) */
/* v1.60.318：拉取根数三级优先——分析页输入框（临时覆盖）→ 更多设置里的按周期值 → 自动（原默认）。
   留空返回 null，所有调用方的「null=自动」分支保持原行为。 */
function klCntCfg(){
  try {
    var o = JSON.parse(localStorage.getItem("chan_klcnt_v317") || "null");
    if (o && typeof o === "object") return o;
  } catch (e) { __diag(e, "silent"); }
  return {};
}
function klCntOf(level){
  if (!level) return null;
  var v = klCntCfg()[level];
  var n = parseInt(v, 10);
  if (!isFinite(n)) return null;
  return Math.max(60, Math.min(5000, n));
}
function klineReqN(level){
  var el = $("klineReq");
  if (el) {
    var v = String(el.value || "").trim();
    if (v) {
      var n0 = parseInt(v, 10);
      if (isFinite(n0)) return Math.max(60, Math.min(5000, n0));
    }
  }
  var lv = level || ($("periodSel") ? $("periodSel").value : "");
  return klCntOf(lv);
}
function fetchDayLong(code, cb, wantN){
  const sym = normalizeSymbol(code);
  const req = wantN || klineReqN("日线");
  const want = req || 2400;
  const altSrc = isForeign(sym) ? "腾讯" : "新浪";
  /* v1.60.203：留空根数不再只赌「东财 2400」一次。按 2400 → 1500 → 1023 → 600 逐档降级，
     哪档先到就用哪档；全部失败才报错。解决港股/弱网下「不填根数就报 replace 错误」。 */
  const tries = req
    ? [{ src: "em", n: req, label: "东财 " + req + " 根请求" },
       { src: "alt", n: Math.min(req, 1500), label: altSrc + " " + Math.min(req, 1500) + " 根请求" }]
    : [{ src: "em", n: 2400, label: "东财 2400 根请求" },
       { src: "em", n: 1500, label: "东财 1500 根请求" },
       { src: "alt", n: 1023, label: altSrc + " 1023 根请求" },
       { src: "alt", n: 600, label: altSrc + " 600 根请求" }];
  let best = { t: null, bars: 0, label: "" }, lastErr = null;
  function barsOf(t){
    try { return parseKline(t, code, 240).split("\n").length - 1; } catch(e){ return 0; }
  }
  function next(i){
    if (i >= tries.length) {
      if (best.t) return cb(best.t, best.bars, best.label + "（源上限内实到 " + best.bars + " 根）");
      return cb(null, 0, (lastErr && lastErr.message) || "日线取到空数据");
    }
    const x = tries[i];
    const url = x.src === "em" ? emUrl(sym, 240, x.n) : klineUrl(code, 240, x.n);
    fetchKlinePromise(url).then(function(t){
      const bars = barsOf(t);
      if (!t || bars < 30) throw new Error(x.label + " 仅 " + bars + " 根");
      if (bars > best.bars) best = { t: t, bars: bars, label: x.label };
      if (bars >= Math.min(want, 2400)) return cb(t, bars, x.label + "（实到 " + bars + " 根）");
      next(i + 1);
    }).catch(function(e){
      lastErr = e;
      next(i + 1);
    });
  }
  next(0);
}

/* ---------- 主分析 ---------- */
// ===== 短线打法：游资打板/低吸（youzhi-daban 规则）+ T+0 做T（t0-trading 规则）=====
function limitCapOf(code, name){
  /* v1.60.344：板别只按代码推断会漏两类——① ST/*ST 是 5cm（主板 ST 摘不掉 10% 的旧口径会漏判涨停）；
     ② 新股上市前 5 个交易日无涨跌幅（N/C 开头），按 10% 判会把 +30% 当涨停、把 +15% 当没封板。
     现在按「名称优先、代码兜底」：ST 5 / 北交所 30 / 创业板科创板 20 / 主板 10 / 新股 0（0 表示不判涨停）。 */
  const nm = String(name || "").replace(/\s/g, "").toUpperCase();
  if (/^[NC][\u4e00-\u9fa5A-Z0-9]/.test(nm)) return 0;
  if (/(^|\*)S?ST/.test(nm) || nm.indexOf("ST") === 0) return 5;
  const dig = String(code || "").replace(/^(sh|sz|bj|hk|us)/i, "").replace(/[^0-9]/g, "");
  if (/^(30|68)/.test(dig)) return 20;
  if (/^(8|4)/.test(dig)) return 30;
  return 10;
}
function boardLabelOf(cap){
  if (cap === 0) return "新股（前 5 日无涨跌幅）";
  if (cap === 5) return "ST 5cm";
  if (cap === 30) return "北交所 30cm";
  if (cap === 20) return "创业板/科创板 20cm";
  return "主板 10cm";
}
function computeDaban(klines, d){
  /* v1.58.0：打板/连板整套逻辑建立在 A 股涨停制度（主板10%、创业板/科创20%、北交所30%）之上，
     港美股没有涨跌停，limitCapOf 会算出假涨停、连板数也失去意义 → 直接声明不适用，别给错结论。 */
  if (isForeign(normalizeSymbol(d && d.meta && d.meta.code))) {
    return { applicable: false, hint: "打板/连板按 A 股涨停制度设计；港股与美股无涨跌停，本模块不适用——结构结论看上方笔/中枢/买卖点。" };
  }
  const n = klines.length;
  if (!n || n < 20) return { applicable: false, hint: "K线不足 20 根，无法做打板分析。" };
  if ((d.meta.level || "").indexOf("日线") < 0) return { applicable: false, hint: "打板/连板需日线数据：请切到「日线」级别再查看。" };
  const last = klines[n - 1], prev = klines[n - 2];
  const pct = prev.close ? (last.close - prev.close) / prev.close * 100 : 0;
  const cap = limitCapOf(d.meta.code || "", d.meta.stock || "");
  const boardName = boardLabelOf(cap);
  if (cap === 0) return { applicable: false, hint: "该标的为新股上市前 5 个交易日（N/C 开头），无涨跌幅限制，打板/连板口径不适用；看结构结论即可。" };
  const limitLine = cap - 0.2;
  let boards = 0;
  for (let i = n - 1; i > 0; i--) {
    const p = (klines[i].close - klines[i - 1].close) / klines[i - 1].close * 100;
    if (p >= limitLine) boards++; else break;
  }
  let vol5 = 0;
  for (let i = Math.max(0, n - 6); i < n - 1; i++) vol5 += (klines[i].volume || 0);
  vol5 = vol5 / 5;
  const volRatio = vol5 > 0 ? (last.volume || 0) / vol5 : 0;
  let hi = -Infinity, lo = Infinity;
  for (let i = Math.max(0, n - 20); i < n; i++) { hi = Math.max(hi, klines[i].high); lo = Math.min(lo, klines[i].low); }
  const pos = hi > lo ? (last.close - lo) / (hi - lo) * 100 : 50;
  const ma5 = (d.ma && d.ma.ma5) ? d.ma.ma5[n - 1] : null;
  const dev5 = ma5 ? (last.close - ma5) / ma5 * 100 : null;
  const isLimit = pct >= limitLine;
  // 近 5 日累计涨跌与量能趋势（退潮判定）
  const chg5 = n >= 6 ? (last.close - klines[n - 6].close) / klines[n - 6].close * 100 : 0;
  const lastUp = n >= 2 && (last.close - prev.close) > 0;
  let stage;
  if (boards >= 4 || (pos >= 90 && volRatio >= 2 && boards >= 2)) stage = "高潮期";
  else if (boards >= 2) stage = "发酵期";
  else if (isLimit && boards === 1) stage = "启动期";
  else if (chg5 <= -5 && volRatio < 0.9) stage = "退潮期";
  else stage = "震荡期";
  let role;
  if (boards >= 3) role = "龙头气质（连板高度领先，市场辨识度高）";
  else if (boards >= 1 && volRatio >= 1.5 && pos >= 60) role = "强势跟风，有晋级可能";
  else if (!isLimit && pos < 40) role = "低位杂毛（不在主流，不参与）";
  else role = "中性（非龙头，不优先）";
  let mode, entry, stop, target, posAdvice;
  if (stage === "高潮期") { mode = "观望（不接力，准备退潮）"; posAdvice = "0%-10%（空仓为主）"; }
  else if (stage === "退潮期") { mode = "空仓观望（不抄底）"; posAdvice = "0%-10%"; }
  else if (boards >= 4) { mode = "不追高（等回调至5日线再看低吸）"; posAdvice = "0%-20%"; }
  else if (boards === 3) { mode = "观察晋级（第4板不追高，等回调至5日线低吸）"; posAdvice = "0%-20%"; }
  else if (boards === 1 && isLimit) { mode = "打板试错（首板）"; posAdvice = "20%-30%（启动期小仓试错）"; }
  else if (boards === 2) { mode = "打板（发酵期确认仓）"; posAdvice = "50%-80%（确认后加仓）"; }
  else if (dev5 !== null && Math.abs(dev5) <= 2 && pos >= 50 && chg5 > 0) { mode = "低吸（回调至5日线附近）"; posAdvice = "30%-50%"; }
  else { mode = isLimit ? "观望（烂板/尾板不接力）" : "观望（未涨停不做半路板）"; posAdvice = "0%"; }
  if (/打板/.test(mode)) {
    entry = "涨停价约 " + (prev.close * (1 + cap / 100)).toFixed(2) + "（只在涨停板打，半路不追）";
    stop = "次日低开 -3% 以上即走；或跌破买入价 -5%";
    target = "次日溢价 3%~5%（开盘有溢价就出，除非开盘涨停）";
  } else if (/低吸/.test(mode)) {
    entry = "5日线 " + (ma5 ? ma5.toFixed(2) : "—") + " 附近（分时成本线上方企稳）";
    stop = "跌破 5 日线即止损；或跌破买入价 -3%";
    target = "前高 / 中枢上沿（第一目标 +5%~8%）";
  } else {
    entry = "当前位置不建仓"; stop = "—"; target = "—";
  }
  /* v1.60.345：持有周期用真实统计说话（40 只主板 139 次涨停 / 40 只创业板科创 75 次，按连板数与板别分档）。
     口径：涨停收盘价买入，持有到第 N 个交易日收盘；「开盘」= 次日开盘卖。样本 3 板+ 只有 7 次，卡面标明。 */
  let holdPlan;
  if (cap >= 20) {
    holdPlan = "1 个交易日（20cm 首板：1 日 +4.99%、2 日 +4.60%、3 日 −1.77%；次日开盘溢价 +5.81%——有溢价开盘就走更好）";
  } else if (boards >= 3) {
    holdPlan = "次日必须走（3 板+：1 日 +3.12%、2 日 −5.81%、5 日 −7.27%，第 2 日起胜率 0%；次日开盘 +7.63% 最划算；样本仅 7 次）";
  } else if (boards === 2) {
    holdPlan = "最多 2 个交易日（2 连板：1 日 +3.17%、2 日 +4.31%、3 日 +0.40%——第 3 天收益归零，别贪）";
  } else {
    holdPlan = "1~2 个交易日（首板：1 日 +1.69%、2 日 +1.81%、3 日 +1.67%、5 日 +0.49%；次日开盘溢价 +1.70%）";
  }
  return {
    applicable: true, pct, boards, volRatio, pos, dev5, ma5, isLimit, stage, role, mode, entry, stop, target, posAdvice, holdPlan,
    detail: "当日 " + (pct >= 0 ? "+" : "") + pct.toFixed(2) + "%" + (isLimit ? "（涨停）" : "") +
      " ｜ 板别 " + boardName +
      " ｜ 连板 " + boards + " ｜ 量比 " + volRatio.toFixed(2) +
      " ｜ 20日位置 " + pos.toFixed(0) + "%" +
      (dev5 !== null ? " ｜ 距5日线 " + (dev5 >= 0 ? "+" : "") + dev5.toFixed(2) + "%" : ""),
    boardName: boardName, cap: cap,
    board_note: cap === 20
      ? "20cm 板止损要更紧：真实分档统计（40 只创业板/科创 ×1023 根）涨停次日跌超 5% 占 23.2%，主板只有 7.4%；次日均涨 +4.06% 但波动是主板的两倍多，别按 10cm 的容忍度扛。"
      : (cap === 5 ? "ST 5cm：封板额小、撬板容易，连板高度通常只有 2~3 板，止损按 -3% 更严。" : ""),
    hold_note: "持有周期口径：真实统计「涨停收盘买入、持有到第 N 日收盘」，样本 10cm 139 次 / 20cm 75 次；日线分不出「一字板 vs 开板回封」（137/139 的最低都低于涨停价），这条只能按连板数分档用。" 
  };
}
function computeT0(klines, d){
  /* v1.58.0：港美股本身 T+0，可以当日买卖，不存在"用底仓做 T"这个前提。
     缠论短差（次级别一卖减、一买回补）照旧成立，但纪律口径要换成"无底仓约束"。 */
  const fx = isForeign(normalizeSymbol(d && d.meta && d.meta.code));
  const n = klines.length, last = klines[n - 1];
  const s = d.structure || {};
  if (s.mid_yin) return { mode: "禁做T（中阴阶段）", reason: "走势类型转换中阴期多空齐杀，缠论要求减少操作；双向做T易两头挨打。", ok: false };
  /* v1.60.257 R3：做 T 方向此前只看「有没有买点/卖点」，不看这个点是不是还活着。
     实测 80 份真实行情里 33 份只剩历史信号（防守位已破或走势已走完），computeT0 仍按它们给方向，
     例如 hk315 一买 2026-10-29 已 run_past 仍在推「正T（先买后卖）」。原文第 18 课破位的点不再是该级别买卖点。 */
  /* v1.60.258 R2：末笔未确认的候选不算活信号——端点还会变，按第 17 课只能算待确认 */
const _liveCand = (c) => !!c && c.is_current !== false && !c.stale_from_current && !c.stale_kind && !c.pen_unconfirmed;
  const allBuys = (d.buy_sell_candidates || []).filter(c => c.dir === "多" && c.type.indexOf("观察") < 0);
  const allSells = (d.buy_sell_candidates || []).filter(c => c.dir === "空" && c.type.indexOf("观察") < 0);
  const buys = allBuys.filter(_liveCand);
  const sells = allSells.filter(_liveCand);
  const _staleBuyN = allBuys.length - buys.length, _staleSellN = allSells.length - sells.length;
  const pvl2 = (d.pivots_seg && d.pivots_seg.length) ? d.pivots_seg
             : ((d.pivots_main && d.pivots_main.length) ? d.pivots_main : (d.pivots || []));
  const piv = pvl2.length ? pvl2[pvl2.length - 1] : null;
  const ma5 = (d.ma && d.ma.ma5) ? d.ma.ma5[n - 1] : null;
  const trend = s.effective_trend || s.trend || "";
  // 日内振幅（近5根均值）
  let amp = 0;
  const k5 = Math.max(0, n - 5);
  for (let i = k5; i < n; i++) if (klines[i].close) amp += (klines[i].high - klines[i].low) / klines[i].close * 100;
  amp = amp / (n - k5);
  // 同日分时（5分/15分数据）→ 白黄线强弱
    let intraday = null;
  const dayTag = String(last.date || "").slice(0, 10);
  const sameDay = klines.slice(-30).every(k => String(k.date || "").slice(0, 10) === dayTag) && n >= 10;
  if (sameDay) {
    let pv = 0, vv = 0;
    for (const k of klines.slice(-30)) { pv += k.close * (k.volume || 0); vv += (k.volume || 0); }
    const vwap = vv > 0 ? pv / vv : last.close;
    intraday = { vwap: vwap, white: last.close, strong: last.close >= vwap };
  }
  let mode, reason, buyZone, sellZone;
  if (buys.length > 0 && !/下跌/.test(trend)) {
    mode = "正T（先买后卖）";
    reason = "本级别存在买点支撑（" + buys.map(b => b.type).join("、") + "），大级别方向支持低吸高抛。" +
      (intraday ? (intraday.strong ? " 分时白线在黄线（" + intraday.vwap.toFixed(2) + "）上方，当日偏强。" : " 分时白线在黄线下方，正T需等企稳。") : "");
    buyZone = piv ? ("中枢下沿 " + piv.ZD.toFixed(2) + " ~ " + (piv.ZD * 1.01).toFixed(2)) : ("5日线 " + (ma5 ? ma5.toFixed(2) : "—") + " 附近");
    sellZone = piv ? ("中枢上沿 " + (piv.ZG * 0.99).toFixed(2) + " ~ " + piv.ZG.toFixed(2)) : ("前高 " + Math.max.apply(null, klines.slice(-20).map(k => k.high)).toFixed(2));
  } else if (/下跌/.test(trend) || sells.length > 0) {
    mode = "反T（先卖后买）";
    reason = "本级别无买点支撑" + (sells.length ? "且出现卖点候选（" + sells.map(b => b.type).join("、") + "）" : "、走势偏弱") + "，只做降仓防跌的反T，不做正T加仓。";
    sellZone = piv ? ("中枢上沿 " + (piv.ZG * 0.99).toFixed(2) + " ~ " + piv.ZG.toFixed(2)) : ("反抽 5 日线 " + (ma5 ? ma5.toFixed(2) : "—"));
    buyZone = piv ? ("中枢下沿 " + piv.ZD.toFixed(2) + " 附近买回") : ("回落 3%~5% 买回");
  } else {
    mode = "观望（等结构明确）";
    reason = "无明确买卖点支撑，做T方向不明；等次级别一买/一卖出现再做。"
      + ((_staleBuyN + _staleSellN) > 0
        ? "（另有 " + (_staleBuyN ? _staleBuyN + " 个历史买点" : "") + (_staleBuyN && _staleSellN ? "、" : "")
          + (_staleSellN ? _staleSellN + " 个历史卖点" : "") + "：防守位已破或走势已走完，按原文不再算当下，不参与方向判断）"
        : "");
    buyZone = piv ? ("中枢下沿 " + piv.ZD.toFixed(2) + " 附近") : "—";
    sellZone = piv ? ("中枢上沿 " + piv.ZG.toFixed(2) + " 附近") : "—";
  }
  return {
    mode, reason, buyZone, sellZone, amp, intraday, ma5,
    fxNote: fx ? "港美股本身 T+0，不需要底仓做变相 T+0；下方买卖区改按「缠论短差（次级别一卖减、一买回补）+ 可直接当日平」理解，仓位纪律不受 A 股 50% 底仓约束。" : "",
    positionAdvice: "半仓滚动：保留 50% 底仓不动，T 仓 ≤30%（新手用三成滚动）",
    target: "单次差价 1%~3%（至少覆盖手续费 0.1%~0.15%），不追求 2% 以上",
    stop: "做T方向错：收盘前必须反向平掉，保持底仓数量不变（不把做T做成加仓/减仓）",
    discipline: ["一天做T不超过 1~2 次；失败 2 次当天停手", "9:30-10:00 波动最大最易出错；13:00-14:00 找第二次机会；14:30 后只收尾", "涨停/跌停、重大事件前不做T"]
  };
}

/* v1.60.153 深度判据历史兑现率：按本标的真实 K 线回放，窗口前后不重叠，样本不足时降级为描述 */
function runDepthForward(){
  var box = document.getElementById('dfBox');
  if (!box) return;
  var LK = window.__lastK;
  if (!LK || !LK.klines) { box.innerHTML = '<span style="color:#b45309">没有可回放的 K 线</span>'; return; }
  box.innerHTML = '<span style="color:#666">回放中…（每段 20 根切窗，约 1 秒）</span>';
  var t = null;
  try { t = depthForwardTest(LK.klines, LK.level || '日线', { max: 40 }); }
  catch (e) { box.innerHTML = '<span style="color:#c62828">回放失败：' + esc(String((e && e.message) || e)) + '</span>'; return; }
  if (!t) { box.innerHTML = '<span style="color:#b45309">K 线不足 150 根，无法回放</span>'; return; }
  var h = '<div style="font-size:11.5px;line-height:1.75;border-left:3px solid #1565c0;padding-left:8px">'
    + '深度判据历史兑现率 · 回放 <b>' + t.replays + '</b> 次 → 回抽收到中枢里 <b>' + t.n_obs + '</b> 例'
    + '（独立窗口 <b>' + t.units + '</b> 个，前视 <b>' + t.forward + '</b> 根）';
  (t.groups || []).forEach(function (g) {
    if (!g.n) { h += '<br>' + esc(g.name) + '：0 例'; return; }
    h += '<br>' + esc(g.name) + ' <b>' + g.n + '</b> 例 · 突破中枢 ' + (g.crossedRate * 100).toFixed(0)
      + '% · 守住 ' + (g.heldRate * 100).toFixed(0) + '% · 20 根收益中位 ' + (g.medRet * 100).toFixed(1)
      + '% · 有利 ' + (g.medMfe * 100).toFixed(1) + '% / 不利 ' + (g.medMae * 100).toFixed(1) + '%';
  });
  /* v1.60.154：先说清楚「几座中枢」，再说分位——同一座中枢会被连续窗口反复回抽到，100 例可能只有 14 座 */
  h += '<br>独立中枢 <b>' + t.n_pivots + '</b> 座（去重前 ' + t.n_obs + ' 例）';
  if (t.pct && t.pct.extreme && t.pct.extreme.n) {
    function fp(x) { return x === null || x === undefined ? '—' : (x * 100).toFixed(1) + '%'; }
    h += '<br>深度分位（按座去重）· 极值 p10 <b>' + fp(t.pct.extreme.p10) + '</b> / p50 <b>' + fp(t.pct.extreme.p50)
      + '</b> / p90 <b>' + fp(t.pct.extreme.p90) + '</b> ｜ 收盘 p10 <b>' + fp(t.pct.close.p10)
      + '</b> / p50 <b>' + fp(t.pct.close.p50) + '</b> / p90 <b>' + fp(t.pct.close.p90) + '</b>';
    if (t.strat && t.strat.by_symbol && t.strat.by_symbol.length > 1) {
      var sl = t.strat.by_symbol.map(function (x) {
        return x.sym + ' ' + Math.round(x.share * 100) + '%' + (x.ext_p50 === null ? '（' + x.n + ' 座不报）' : ' p50 ' + (x.ext_p50 * 100).toFixed(1) + '%');
      }).join(' · ');
      h += '<br>分标的：' + sl;
      h += '<br><span style="color:#37474f;font-size:11px">池化 p50 <b>' + (t.strat.pooled_p50 === null ? '—' : (t.strat.pooled_p50 * 100).toFixed(1) + '%')
        + '</b> ｜ 标的等权 p50 <b>' + (t.strat.equal_weight_p50 === null ? '—' : (t.strat.equal_weight_p50 * 100).toFixed(1) + '%')
        + '</b> ｜ 差 <b>' + (t.strat.gap === null ? '—' : (t.strat.gap * 100).toFixed(1) + ' 个点') + '</b></span>';
    }
    if (t.thresh && t.thresh.bands) {
      var bl = t.thresh.bands.map(function (b) {
        return Math.round(b.t * 100) + '% 实心 ' + b.ext_solid + '/' + b.n;
      }).join(' · ');
      h += '<br><span style="color:#37474f;font-size:11px">阈值稳健性：' + bl + '（极值口径）'
        + (t.thresh.ext_stable ? ' — 三档完全一致，20% 不敏感' : ' — 三档有差异') + '</span>';
    }
    if (t.pct && t.pct.p90_ok === false) {
      h += '<br><span style="color:#b26a00;font-size:11px">' + esc(t.pct.p90_note) + '</span>';
    }
    h += '<br><span style="color:#8a6d3b;font-size:11px">口径：前视 ' + t.forward + ' 根（按级别折算：日线/30分钟 20、周线 8、月线 4）· 非重叠窗口（步长 ≥ 前视 '
      + t.forward + ' 根）· 去重到中枢 · N=' + t.caliber.n_pivots + ' 座' + (t.downgraded ? '（N<5，只作描述）' : '') + '</span>';
  }
  h += '<br><span style="color:#c62828">' + esc(t.note) + '</span>';
  h += '<br><span style="color:#555">判据边界：真实数据里「收盘没进」组的<b>不利偏移</b>确实更差（下行风险更大），'
    + '但 20 根<b>净收益</b>并不必然更低——这条只用来管止损与风险，不许当收益预期。</span>';
  h += '</div>';
  box.innerHTML = h;
}
/* v1.60.366 区间套自动下钻：单级别分析也挂一档次级别（原文第 66 课逐级收缩）。
   旧版 runSingle 一律不传 lower，主力路径 177/177 候选「未接次级别」，中阴恒 undetermined。
   样例路径取同名标的的下一级样例，在线路径由拉取入口带 lowerCsv；都没有就如实不挂。 */
function autoLowerOf(meta){
  if (!meta || !meta.level) return null;
  if (meta.lowerCsv) return { level: meta.lowerLevel || ((AUTO_TRIPLE[meta.level] || {}).small) || "次级别", csv: meta.lowerCsv };
  if (typeof dataMode !== "undefined" && dataMode === "sample") {
    var sm = (AUTO_TRIPLE[meta.level] || {}).small;
    if (sm && window.SAMPLES) {
      var key = String(meta.stock || "") + "\u00b7" + sm;
      if (window.SAMPLES[key]) return { level: sm, csv: window.SAMPLES[key] };
    }
  }
  return null;
}

function runSingle(csv, meta){
  window.__lastRun = function(){ runSingle(csv, meta); };
/* v1.60.366 区间套自动下钻：单级别分析也挂一档次级别（原文第 66 课逐级收缩）。
   旧版 runSingle 一律不传 lower，主力路径 177/177 候选「未接次级别」，中阴恒 undetermined。
   样例路径取同名标的的下一级样例，在线路径由拉取入口带 lowerCsv；都没有就如实不挂。 */
  /* v1.60.153：留一份原始 K 线给「深度判据历史兑现率」回放用（只在用户点按钮时才算） */   // v1.60.0：计算口径切换后按原输入重算
  pivotMode();                                             // 把存盘的图像口径注入引擎
  const klines = loadKlines(csv);
  window.__lastK = { klines: klines, level: meta.level, stock: meta.stock };
  /* v1.60.366：单级别也自动挂次级别（区间套/中阴才有数据可判） */
  var _low = autoLowerOf(meta), _lowAn = null;
  if (_low) {
    try { _lowAn = analyze(loadKlines(_low.csv), { stock: meta.stock, code: meta.code, level: _low.level }); }
    catch (e) { _lowAn = null; }
  }
  var _opts = { stock: meta.stock, code: meta.code, level: meta.level,
    data_source: (window.__LSRC && window.__LSRC[meta.level] ? window.__LSRC[meta.level].src : (window.__KSRC || null)),
    adjust: (window.__LSRC && window.__LSRC[meta.level] ? window.__LSRC[meta.level].adj : (window.__KADJ || null)) };
  if (_lowAn) _opts.lower = _lowAn;
  const d = attachVolumeVerdict(analyze(klines, _opts), klines);
  if (_low) { if (!d.meta) d.meta = meta; d.meta.lower_level = _low.level; d.meta.lower_auto = true; }
  renderResult(d, klines, meta);
}
// ===== v1.48 自由级别配置 =====
var PICK_LEVELS = ["日线", "30分钟", "5分钟"];   // 默认真三层
function pickedLevels(){ return ALL_LEVELS.filter(function(lv){ return PICK_LEVELS.indexOf(lv) >= 0; }); }
function renderLevelChips(){
  var box = $("lvChips"); if (!box) return;
  var tgt = (dataMode === "sample") ? $("linkCombo").value : "";
  var avail = null;
  if (tgt) {
    var t = SAMPLE_COMBOS.filter(function(x){ return x.name === tgt; })[0];
    if (t) avail = t.levels;
  }
  var h = "";
  ALL_LEVELS.forEach(function(lv){
    var on = PICK_LEVELS.indexOf(lv) >= 0;
    var dis = avail && avail.indexOf(lv) < 0;
    h += '<div class="lvchip' + (on ? " on" : "") + (dis ? " dis" : "") +
         '" data-lv="' + lv + '"' + (dis ? ' title="内置样例没有这个级别"' : '') + '>' + lv + '</div>';
  });
  box.innerHTML = h;
  Array.prototype.forEach.call(box.querySelectorAll(".lvchip"), function(c){
    c.onclick = function(){
      var lv = c.getAttribute("data-lv");
      // 内置样例缺某级别时只做视觉提示（划掉），不拦点击：
      // 级别链是用户的配置意图，切到在线行情后这些级别照样能拉到数据。
      // 这里 return 会让用户在多级别勾选时点不动，等于宣称支持 2~8 级却给不了。
      var isDis = (c.className.indexOf("dis") >= 0);
      var i = PICK_LEVELS.indexOf(lv);
      if (i >= 0) {
        if (PICK_LEVELS.length <= 2) { $("lvOrder").textContent = "至少保留 2 个级别。"; return; }
        PICK_LEVELS.splice(i, 1); c.classList.remove("on");
      } else { PICK_LEVELS.push(lv); c.classList.add("on"); }
      if (isDis) {
        $("lvOrder").textContent = (PICK_LEVELS.indexOf(lv) >= 0
          ? "已加入「" + lv + "」，但内置样例没有这个级别的数据；要真拉到请把数据源切到「在线行情」。"
          : "内置样例没有「" + lv + "」数据；要这个级别请把数据源切到「在线行情」。");
        return;
      }
      updateLvOrder();
    };
  });
  updateLvOrder();
}
function updateLvOrder(){
  var lvs = pickedLevels();
  var o = $("lvOrder"); if (!o) return;
  if (lvs.length < 2) { o.textContent = "当前只选了 " + lvs.length + " 个级别，联立至少要 2 个。"; return; }
  o.innerHTML = "当前 " + lvs.length + " 级联立：<b>" + lvs.join(" → ") + "</b>" +
    (lvs.length === 3 ? "（三层）" : lvs.length === 4 ? "（四级）" : "（" + lvs.length + " 级）") +
    ((typeof LICX !== "undefined" && LICX.MATRIX.analyze_lv && lvs.length > LICX.cap("analyze_lv"))
      ? '<span style="color:#8e0000"> · ' + (LICX.isBasic() ? "基础授权" : "免费版") + '最多 ' + LICX.cap("analyze_lv") + " 级，超出会拒绝计算</span>" : "");
}
/* lic.js 未加载时的兜底（老包/离线裁剪场景）：按预览全功能放行，避免页面整体报错 */
if (typeof window !== "undefined" && !window.LICX) {
  window.LICX = {
    VERSION: "shim", TRIAL_DAYS: 7, MATRIX: {},
    state: function(){ return { tier: "pro", machine: "", reason: "授权模块未加载" }; },
    tier: function(){ return "pro"; }, isPro: function(){ return true; }, isBasic: function(){ return false; },
    licensed: function(){ return true; }, isTrial: function(){ return false; },
    cap: function(){ return 9999; }, capText: function(){ return "不限"; }, unlimited: function(){ return true; },
    pool: function(){ return 6000; }, poolText: function(){ return "不限"; }, allow: function(){ return true; }, left: function(){ return Infinity; },
    consume: function(){ return { ok: true, left: Infinity, cap: -1, reason: "" }; },
    quota: function(){ return { date: "", used: {} }; }, resetQuota: function(){}, setState: function(){}, fromNative: function(){},
    table: function(){ return []; }, verify: function(){ return { ok: false, reason: "授权模块未加载" }; },
    trialFrom: function(){ return { active: false, leftMs: 0, leftText: "", endText: "" }; }
  };
}/* ================= v1.60.276 授权：三档（免费 / 基础授权 / 高级授权）+ 每日额度 + 离线激活 =================
   四种态：     free  —— 免费版：结构分析（≤2 级）、选股扫描（3 次/日、3 板块、3 只建议）、股评（2 次/日、3 维、2 板块、4 只）、
              复盘标的池 5 只、文档解析 3 次/日；记录导出可用。
     basic —— 基础授权：拿到原高级档的量上限制（扫描 6 次/日、40 板块、25 只建议；股评 4 次/日、6 维、30 板块、60 只；
              复盘池 150 只；文档 6 次/日；5 级联立；股票池全市场），龙虎榜明细与进化中心仍属高级。
     trial —— 试用：7 天内视同高级授权；到期自动落回 free（原生写起点，这里只读）。
     pro   —— 高级授权：各项额度一律不限（板块/只数/次数/复盘池/文档），页面显示“不限”；到期日由授权码决定，FFFF = 永久。
   判定一律走 lic.js 的 LICX，页面只负责弹提示与渲染，避免「文案说限、代码没限」。 */
var LIC = {
  data: { ok: false, level: "", expire: "", reason: "未激活", machine: "", inApp: false,
          trialActive: false, trialEnd: "", trialLeftText: "", trialLeftMs: 0 },
  loaded: false,
  hasBridge: function(){ return NATIVE.canLicense(); },
  /** 仅浏览器预览/端到端验收用：?lic=free|basic|pro|trial 或 window.__LIC_FORCE，App 内不生效 */
  forced: function(){
    var f = "";
    if (typeof window !== "undefined") {
      if (window.__LIC_FORCE) f = String(window.__LIC_FORCE);
      else {
        var m = /[?&]lic=(free|basic|pro|trial)\b/.exec(String(location.search || ""));
        if (m) f = m[1];
      }
    }
    return (f === "free" || f === "basic" || f === "pro" || f === "trial") ? f : "";
  },
  read: function(){
    this.loaded = true;
    var f = this.forced();
    if (f) {
      this.data = { ok: (f === "pro" || f === "basic"), level: f === "basic" ? "basic" : (f === "pro" ? "pro" : "free"),
                    expire: (f === "pro" || f === "basic") ? "预览" : "",
                    reason: "预览强制档位：" + f, machine: "PREVIEW-0000-0000-0000", inApp: false,
                    trialActive: f === "trial", trialEnd: "", trialLeftText: "预览" };
      LICX.setState({ tier: f, expire: this.data.expire, machine: this.data.machine,
                      reason: this.data.reason, source: "force", trialEnd: "", trialLeftText: "预览" });
      this.refresh();
      return this.data;
    }
    if (!this.hasBridge()) {
      /* 桌面/浏览器直接打开：默认按「预览全功能」跑（桌面不是发行渠道，App 内一律走原生桥）；
         要验免费态用 ?lic=free 或 window.__LIC_FORCE = "free"，两档 UI 与门禁完全一致 */
      this.data = { ok: true, level: "pro", expire: "桌面预览", reason: "桌面预览（默认全功能；?lic=free 可验免费态）",
                    machine: "DESKTOP-0000-0000-0000", inApp: false, trialActive: false };
      LICX.setState({ tier: "pro", machine: this.data.machine, reason: this.data.reason, source: "desktop" });
      this.refresh();
      return this.data;
    }
    try {
      var d = JSON.parse(NATIVE.licenseInfo() || "{}");
      this.data = d && (d.ok !== undefined || d.reason) ? d : this.data;
    } catch (e) {
      this.data = { ok: false, reason: "读取授权失败：" + e.message, machine: "", inApp: true };
    }
    LICX.fromNative(this.data);
    this.refresh();
    return this.data;
  },
  tier: function(){ return LICX.tier(); },
  isLicensed: function(){ return !!this.data.ok; },
  isTrial: function(){ return !this.data.ok && !!this.data.trialActive; },
  /* 试用=临时全功能；语义沿用旧调用点 */
  isPro: function(){ return LICX.isPro(); },
  isBasic: function(){ return LICX.isBasic(); },
  licensed: function(){ return LICX.licensed ? LICX.licensed() : (LICX.isPro() || LICX.isBasic()); },
  machine: function(){ return this.data.machine || (LICX.state().machine || "—"); },
  activate: function(code, done){
    var self = this;
    if (!this.hasBridge()) {
      var chk = LICX.verify(code, this.machine());
      var no = { ok: false, reason: chk.ok ? "请在 App 内激活（预览环境不写入授权）" : chk.reason,
                 machine: this.machine(), inApp: false, preview: true };
      if (done) done(no);
      return no;
    }
    var t = null;
    try { t = NATIVE.activateLicense(code); } catch (e) { t = null; }
    if (t) {
      try { self.data = JSON.parse(t); }
      catch (e) { self.data = { ok: false, reason: "激活失败：" + e.message, machine: self.data.machine, inApp: true }; }
      LICX.fromNative(self.data);
      self.refresh();
      if (done) done(self.data);
      return self.data;
    }
    window.__onActivate = function(j){
      var d = null;
      try { d = JSON.parse(j); }
      catch (e) { d = { ok: false, reason: "激活返回解析失败：" + j, machine: self.data.machine, inApp: true }; }
      self.data = d;
      LICX.fromNative(d);
      self.refresh();
      if (done) done(d);
    };
    return null;
  },
  clear: function(done){
    var self = this;
    if (!this.hasBridge()) {
      LICX.setState({ tier: "free", machine: this.machine(), reason: "预览环境已清除" });
      this.refresh(); if (done) done(this.data); return;
    }
    var t = null;
    try { t = NATIVE.deactivateLicense(); } catch (e) { t = null; }
    if (t) {
      try { self.data = JSON.parse(t); } catch (e) { __diag(e, "silent"); }
      LICX.fromNative(this.data);
      self.refresh();
      if (done) done(this.data);
      return;
    }
    window.__onDeactivate = function(j){
      try { self.data = JSON.parse(j); } catch (e) { __diag(e, "silent"); }
      LICX.fromNative(self.data);
      self.refresh();
      if (done) done(self.data);
    };
  },
  refresh: function(){
    var s = $("licState"), m = $("licMachine"), h = $("licHint");
    if (!s) return;
    var tier = LICX.tier(), MX = LICX.MATRIX;
    var expTxt = esc(this.data.expire || LICX.state().expire || "永久");
    if (tier === "pro") {
      s.innerHTML = '<b style="color:#137333">已授权 · 高级授权</b>（到期：' + expTxt + '）';
    } else if (tier === "basic") {
      s.innerHTML = '<b style="color:#137333">已授权 · 基础授权</b>（到期：' + expTxt + '）';
    } else if (tier === "trial") {
      s.innerHTML = '<b style="color:#b26a00">试用中 · 高级授权全功能</b>（剩余 ' + esc(this.data.trialLeftText || LICX.state().trialLeftText || "—") +
        (this.data.trialEnd ? '，' + esc(this.data.trialEnd) + ' 结束' : '') + '）';
    } else {
      s.innerHTML = '<b style="color:#d93025">未授权 · 免费版</b>（' + esc(LICX.state().reason || "未激活") + '）';
    }
    if (m) { m.value = this.machine(); }
    var tb = $("licMatrix");
    if (tb) {
      var rows = LICX.table();
      var hs = '<div class="lic-row lic-head"><span>功能</span><span>免费</span><span>基础</span><span>高级</span></div>';
      rows.forEach(function (r) {
        var cls = "lic-row" + (tier === "pro" || tier === "trial" ? " on-pro" : (tier === "basic" ? " on-basic" : " on-free"));
        hs += '<div class="' + cls + '"><span>' + esc(r.label) + '</span><span>' + licCapText(r.free) +
              '</span><span>' + licCapText(r.basic) + '</span><span>' + licCapText(r.pro) + '</span></div>';
      });
      tb.innerHTML = hs;
    }
    var qb = $("licQuota");
    if (qb) {
      var q = LICX.quota();
      var bits = [];
      ["scan_run", "gp_run", "doc_files"].forEach(function (k) {
        if (!MX[k]) return;
        var left = LICX.left(k), nm = MX[k].label.replace("/日", "");
        bits.push(nm + (left === Infinity ? " 不限次" : " 剩 " + left + " 次"));
      });
      qb.innerHTML = bits.length ? ("今日额度（" + esc(q.date) + "）：" + bits.join(" · ")) : "";
    }
    if (h) {
      /* lic.js 未加载时 MATRIX 为空，取默认值兜底，避免 refresh 抛错把整页打挂 */
      var mxf = function (k, d) { return (MX[k] && MX[k].free !== undefined) ? MX[k].free : d; };
      var mxb = function (k, d) { return (MX[k] && MX[k].basic !== undefined) ? MX[k].basic : d; };
      var mxp = function (k, d) { return (MX[k] && MX[k].pro !== undefined) ? MX[k].pro : d; };
      if (tier === "pro") {
        h.innerHTML = "高级授权已解锁：<b>各项额度不限</b>——选股扫描与股评不限次、板块与个股数不限、复盘池不限、文档解析不限；" + mxp("gp_dim", 11) +
          " 维股评（含国际动态/大盘环境与龙虎榜/大宗明细）、" + mxp("analyze_lv", 5) + " 级联立、进化中心全功能。<br>内部仅为防误操作保留实现上限（扫描 60 板块 / 50 只建议，股评 60 板块 / 100 只，复盘池 500 只），页面上不设卡。<br>记录导出对所有用户开放（写入手机「下载/ChanTheory/」）。";
      } else if (tier === "basic") {
        h.innerHTML = "基础授权已解锁：选股扫描 " + mxb("scan_run", 6) + " 次/日（" + mxb("scan_sector", 40) + " 板块 / " + mxb("scan_pick", 25) +
          " 只建议）、股评 " + mxb("gp_run", 4) + " 次/日（" + mxb("gp_dim", 9) + " 维、" + mxb("gp_sector", 30) + " 板块、" + mxb("gp_stock", 60) +
          " 只）、" + mxb("analyze_lv", 5) + " 级联立、复盘池 " + mxb("review_pool", 150) + " 只、文档 " + mxb("doc_files", 6) + " 次/日。<br>" +
          "与高级授权的差别只剩三处：扫描/股评/文档仍有每日次数、" + mxp("gp_dim", 11) + " 维中的国际动态/大盘环境与龙虎榜明细未开、进化中心未开。";
      } else if (tier === "trial") {
        h.innerHTML = "试用期 " + LICX.TRIAL_DAYS + " 天内按高级授权全部可用，剩余 <b>" + esc(this.data.trialLeftText || "—") +
          "</b>；到期后自动回到免费版，已产生的记录与持仓不受影响。";
      } else {
        h.innerHTML = "免费版可用：单/两级结构分析、选股扫描 " + mxf("scan_run", 3) + " 次/日（" + mxf("scan_sector", 3) + " 板块、" + mxf("scan_pick", 3) +
          " 只建议）、股评 " + mxf("gp_run", 2) + " 次/日（" + mxf("gp_dim", 3) + " 维、" + mxf("gp_sector", 2) + " 板块、" + mxf("gp_stock", 4) +
          " 只）、复盘池 " + mxf("review_pool", 5) + " 只、文档解析 " + mxf("doc_files", 3) + " 次/日、记录导出。<br>" +
          "基础授权 = 原来的满额上限（40 板块 / 25 只建议 / 30 板块 / 60 只 / 复盘池 150 只）；高级授权 = 各项额度不限（" + mxp("gp_dim", 11) + " 维 + 国际动态/大盘环境 + 龙虎榜明细 + 进化中心）。把上方机器码发来换授权码即可。";
      }
    }
    var btn = $("rvHotScan");
    if (btn) {
      var rl = LICX.left("scan_run");
      btn.title = (rl === Infinity) ? "扫描不限次" : (rl > 0 ? "今日剩余 " + rl + " 次" : "今日额度已用完");
    }
    var bl = $("bpLicLine");
    if (bl && MX.scan_run) {
      var rc = LICX.cap("scan_run"), rleft = LICX.left("scan_run");
      var tname = (tier === "pro" || tier === "trial") ? "高级授权" : (tier === "basic" ? "基础授权" : "免费版");
      var unlim = (rc === -1 || rc === Infinity || !isFinite(rc));
      var rdesc = unlim ? "扫描不限次" : ("每日 " + rc + " 次扫描（" + (isFinite(rleft) ? ("今日剩 " + rleft + " 次") : "今日不限额") + "）");
      var poolTxt = (LICX.poolText ? LICX.poolText() : ((LICX.pool ? LICX.pool() : 200) + " 只"));
      var secTxt = (LICX.capText ? LICX.capText("scan_sector") : LICX.cap("scan_sector"));
      var pickTxt = (LICX.capText ? LICX.capText("scan_pick") : LICX.cap("scan_pick"));
      bl.textContent = tname + "：" + rdesc + " · 股票池 " + (poolTxt === "不限" ? "不限" : "最多 " + poolTxt) + " · 单次最多 " + secTxt + " 板块 / " + pickTxt + " 只建议";
    }
    var ph = $("rvPickHint");
    if (ph && MX.scan_sector) {
      var pc = LICX.cap("scan_run"), pl = LICX.left("scan_run");
      var secTxt2 = (LICX.capText ? LICX.capText("scan_sector") : LICX.cap("scan_sector"));
      var pickTxt2 = (LICX.capText ? LICX.capText("scan_pick") : LICX.cap("scan_pick"));
      ph.innerHTML = "从热度前 <b>" + secTxt2 + "</b> 的板块拉成分股，剔除已涨停 / 主力净流出 / 换手&gt;25%，按主力净流入选股，" +
        "再逐只算日线结构给出买入区间、止损、止盈、周期、仓位；单次最多给 <b>" + pickTxt2 + "</b> 只建议。" +
        ((pc === -1 || pc === Infinity || !isFinite(pc)) ? "（不限次）" : ("（每日 " + pc + " 次，" + (isFinite(pl) ? ("今日剩 " + pl + " 次") : "今日不限额") + "）"));
    }
    var eb = $("evoHome");
    if (eb) eb.className = "card" + (LICX.allow("evo_center") ? "" : " lic-locked");
  }
};
function licCapText(v){
  if (v === true) return "可用";
  if (v === false) return "—";
  if (v === -1) return "不限";
  return String(v);
}
var LIC_ALIAS = { "选股扫描": "scan_run", "三级联立": "analyze_lv", "股评": "gp_run" };
function licNeed(feature){
  if (!LIC.loaded) LIC.read();
  var key = LICX.MATRIX[feature] ? feature : (LIC_ALIAS[feature] || feature);
  if (LICX.allow(key)) return true;
  var m = LICX.MATRIX[key] || { label: feature, free: false, basic: false, pro: true };
  __toast("【" + (m.label || feature) + "】需要更高级授权\n\n" +
        "免费版：" + licCapText(m.free) + "　基础授权：" + licCapText(m.basic) + "　高级授权：" + licCapText(m.pro) +
        "\n本机机器码：" + LIC.machine() +
        "\n\n到「设置 → ⓪ 授权与激活」粘贴授权码即可解锁；新机试用 " + LICX.TRIAL_DAYS + " 天内按高级授权全功能。");
  return false;
}
/** 配额类功能：先记账再放行，用完弹提示 */
function licConsume(key, label){
  if (!LIC.loaded) LIC.read();
  var r = LICX.consume(key);
  if (r.ok) return true;
  var m = LICX.MATRIX[key] || {};
  var tn = LICX.isPro() ? "高级授权" : (LICX.isBasic() ? "基础授权" : "免费版");
  __toast("【" + (label || m.label || key) + "】" + (r.reason || "今日额度已用完") +
    "\n\n" + tn + (r.cap === -1 || r.cap === true ? "额度不限" : ("每日 " + (r.cap || LICX.cap(key)) + " 次")) + "；高级授权各项额度不限（含板块与只数）。" +
    "\n本机机器码：" + LIC.machine() + "\n\n到「设置 → ⓪ 授权与激活」升级后立即可用。");
  return false;
}
/** 文档阅读：按档位配额（免费 3 / 基础 6 次/日，高级不限）；先记账再跳转 */
function openDocReader(){
  if (!licConsume("doc_files", "文档阅读")) return;
  location.href = "doc.html";
}

// 2/3 级走已验证的 renderLinked；4 级以上走 renderMulti
function runLevels(csvList, lvList, meta){
  if (lvList.length > LICX.cap("analyze_lv")) {
    throw new Error((LICX.isBasic() ? "基础授权" : "免费版") + "最多 " + LICX.cap("analyze_lv") + " 级联立，本次要求 " + lvList.length + " 级。" +
      "基础授权可到 " + LICX.MATRIX.analyze_lv.basic + " 级，高级授权可到 " + LICX.MATRIX.analyze_lv.pro + " 级：请到「设置 → ⓪ 授权与激活」输入授权码（本机机器码 " + LIC.machine() + "）");
  }
  /* v1.60.220：联立结果先给「当前/交易级别」的结论，最大级别只定方向。
     旧版把顶层结论锚在最大级别，30 分钟页会显示周线买区，周线页显示月线买区，
     看起来就像三个周期的结论被对调了。 */
  var trade = (meta && meta.trade) || lvList[1] || lvList[0];
  if (lvList.length === 2) {
    /* v1.60.9：两级时第二级必须走 mid —— 旧版传成 lower，renderLinked 里 midNm 落回默认「30分钟」，
       于是「周线 + 日线」会被标成「周线 + 30分钟」，标题与实际数据不符。 */
    runLinked(csvList[0], csvList[1], { stock: meta.stock, code: meta.code,
      upper: lvList[0], mid: lvList[1], trade: trade, autoInfo: meta.autoInfo });
  } else if (lvList.length === 3) {
    runLinked(csvList[0], csvList[1], { stock: meta.stock, code: meta.code,
      upper: lvList[0], mid: lvList[1], lower: lvList[2], trade: trade, autoInfo: meta.autoInfo }, csvList[2]);
  } else {
    runMulti(csvList, lvList, { stock: meta.stock, code: meta.code, autoInfo: meta.autoInfo, trade: trade });
  }
}

function runLinked(dayCsv, m30Csv, meta, m5Csv){
  window.__lastRun = function(){ runLinked(dayCsv, m30Csv, meta, m5Csv); };
  pivotMode();
  // v356.0 真三层：日线 → 30分钟 → 5分钟。
  // 旧版 analyze(m30, {lower: day}) 把日线当成 30 分钟的"次级别"，方向完全反了——
  // 次级别应该是更小的周期。这里改成 analyze(day, {lower: m30, lower2: m5})。
  const dayKl = loadKlines(dayCsv), m30Kl = loadKlines(m30Csv);
  const upNm = meta.upper || "日线", midNm = meta.mid || "30分钟", lowNm = meta.lower || "5分钟";
  const day0 = analyze(dayKl, { stock: meta.stock, code: meta.code, level: upNm });
  let m30 = analyze(m30Kl, { stock: meta.stock, code: meta.code, level: midNm });
  let m5 = null, m5Kl = null, day = day0;
  if (m5Csv) {
    m5Kl = loadKlines(m5Csv);
    m5 = analyze(m5Kl, { stock: meta.stock, code: meta.code, level: lowNm });
    // v1.60.224：交易级别自己也要挂上次级别。旧版只把 m30/m5 挂到日线，
    // 3号锚 30分钟时看到的仍是“无次级别”的 m30，5分钟明明已传入却无法确认一卖/三买。
    // 只把带 5 分钟复算后的候选合并回 m30，保留 m30 原趋势/中枢，避免 T+0 被下级递归误改。
    const m30L = analyze(m30Kl, { stock: meta.stock, code: meta.code, level: midNm, lower: m5 });
    m30.buy_sell_candidates = m30L.buy_sell_candidates;
    /* v1.60.239 修掉「分级与证据对不上」：旧版只换候选、不换由候选算出来的汇总，
       m30.signal_grade / lower_diagnose 还是「没接次级别」那一次 analyze 的产物——
       卡片写着「低级别无背驰可依」，上面分级却报 降级 0、未接次级别 5。
       真实数据（北汽蓝谷 30分钟套 5分钟）复现：13 条候选里 5 条三卖候选已判「次级别有反证」，
       页面却当它们不存在。这里按 m30L（已挂次级别）的汇总整体替换。 */
    ['signal_grade', 'lower_diagnose', 'bsp_suppressed', 'blocked_candidates', 'position_chain', 'buy_sell_law',
     'caliber', 'strict_audit', 'struct_evidence', 'structure_level', 'trend_done', 'divergence', 'divergence_basis']
      .forEach(function (k) { if (m30L[k] !== undefined) m30[k] = m30L[k]; });
    day = analyze(dayKl, { stock: meta.stock, code: meta.code, level: upNm, lower: m30, lower2: m5 });
  } else {
    day = analyze(dayKl, { stock: meta.stock, code: meta.code, level: upNm, lower: m30 });
  }
  renderLinked(day, m30, dayKl, m30Kl, meta, m5, m5Kl);
  /* v1.60.316：联立也留记录——取「交易级别」那一份结果，口径与单级别一致 */
  try {
    var _tw = (meta && meta.trade) || midNm, _dr = null, _kr = null;
    if (_tw === upNm) { _dr = day; _kr = dayKl; }
    else if (_tw === midNm) { _dr = m30; _kr = m30Kl; }
    else if (m5 && _tw === lowNm) { _dr = m5; _kr = m5Kl; }
    if (_dr) rvAnaRecord(_dr, _kr, meta);
  } catch (e) { console.warn("ana rec linked", e); }
}

/* ==== v1.60.13 自动配级别：只认缠论原文一条链 ==== */
/* 原文链：年 → 季 → 月 → 周 → 日 → 30分钟 → 5分钟 → 1分钟（8 级，大体 5 倍递进）。
   60 分钟、15 分钟是看盘补充周期，不在链上：不丢弃，按「夹在哪两级之间」给配套，
   表里显式列出、提示里标明，不做运行时猜测，也不再提供第二套链（v1.60.13 起只有这一套）。 */
var CHAN_LEVEL_CHAIN = ["年线", "季线", "月线", "周线", "日线", "30分钟", "5分钟", "1分钟"];
var AUTO_TRIPLE = {
  "年线":   { big: null,     small: "季线"   },
  "季线":   { big: "年线",   small: "月线"   },
  "月线":   { big: "季线",   small: "周线"   },
  "周线":   { big: "月线",   small: "日线"   },
  "日线":   { big: "周线",   small: "30分钟" },
  "30分钟": { big: "日线",   small: "5分钟"  },
  "5分钟":  { big: "30分钟", small: "1分钟"  },
  "1分钟":  { big: "5分钟",  small: null     },
  "60分钟": { big: "日线",   small: "30分钟" },
  "15分钟": { big: "30分钟", small: "5分钟"  }
};
var AUTO_KEY = "chantheory_auto_triple";
/* v1.60.13：旧版存过 chantheory_level_scheme 的机器，这里清一次，避免以后有人以为还能切 */
try { localStorage.removeItem("chantheory_level_scheme"); } catch (e) { __diag(e, "silent"); }
function autoTripleOn(){
  if (window.__bpForceSingle) return false;
  try { var v = localStorage.getItem(AUTO_KEY); return (v === null) ? true : (v === "1"); }
  catch (e) { return true; }
}
function autoTripleSet(on){
  try { localStorage.setItem(AUTO_KEY, on ? "1" : "0"); } catch (e) { __diag(e, "silent"); }
}
function autoTripleText(big, mid, small){
  /* 实测（2026-11-23）：季线 80~91 根能出 4~7 笔 1 中枢；年线只有 20~23 根，出 0~1 笔、0 中枢。
     年线不是程序坏了，是一年一根 K 线本来就翻不出波段 —— 文案里直接讲明白，别让用户以为算错。 */
  var tail = (mid === "年线") ? "；年线通常只有 20~30 根，结构极稀疏（多半 0~1 笔），主要用来定大方向"
           : (mid === "季线") ? "；季线约 80 根，能看大方向和大级别中枢"
           : (mid === "60分钟" || mid === "15分钟") ? "；该周期不在缠论原文级别链上，按相邻两级夹位配套"
           : "";
  if (!big && small)  return "已最大周期：" + mid + "交易 · " + small + "定买卖点（没有更大级别可定方向）" + tail;
  if (big && !small)  return big + "定方向 · " + mid + "交易（最小周期，没有更小级别可定买卖点）" + tail;
  if (!big && !small) return mid + "（无配套级别）";
  return big + "定方向 · " + mid + "交易 · " + small + "定精确买卖点" + tail;
}
function autoTripleChain(lv){
  var m = AUTO_TRIPLE[lv];
  if (!m) return null;
  var levels = [];
  if (m.big) levels.push(m.big);
  levels.push(lv);
  if (m.small && levels.indexOf(m.small) < 0) levels.push(m.small);
  return { mid: lv, big: m.big, small: m.small, levels: levels,
           text: autoTripleText(m.big, lv, m.small) };
}
function autoTripleHintText(lv){
  var c = autoTripleChain(lv);
  return c ? c.text : "该周期没有配套级别";
}
/* 降级路径：先去掉最小一级；若去掉后本级不在链上（如 1 分钟场景），强制回落到本级。
   保证「越降越接近本级」，不会降成只算大级别。 */
function autoTripleFallback(levels, lvName){
  if (!levels || !levels.length) return [lvName];
  if (levels.length <= 1) return levels.slice();
  var next = levels.slice(0, levels.length - 1);
  if (next.indexOf(lvName) < 0) next = [lvName];
  return next;
}
/* 自动拉取并分析：逐级试，失败自动降级（3 → 2 → 1），最后一级失败才报错。 */
function autoFetchAndRun(code, lvName, done){
  var chain = autoTripleChain(lvName);
  if (!chain) { done(new Error("「" + lvName + "」没有自动配套级别")); return; }
  if (!LIC.loaded) LIC.read();
  var levels = chain.levels.slice();
  var note = "";
  if (levels.length > LICX.cap("analyze_lv")) {
    levels = autoTripleFallback(levels, lvName);
    note = "（" + (LICX.isBasic() ? "基础授权" : "免费版") + "最多 " + LICX.cap("analyze_lv") + " 级，已自动降为 " + levels.join(" → ") + "）";
  }
  function say(t){ var h = $("onlineHint"); if (h) h.textContent = t; }
  function attempt(lvls){
    var acc = [];
    say("自动配级别：" + lvls.join(" → ") + note + "，正在拉取…");
    fetchAllLevels(code, lvls, 0, acc, function(err){
      if (err) {
        if (lvls.length > 1) {
          var next = autoTripleFallback(lvls, lvName);
          note += "（" + err.message + "，已降为 " + next.join(" → ") + "）";
          say("自动配级别：正在重试 " + next.join(" → ") + "…" + note);
          return attempt(next);
        }
        done(err);
        return;
      }
      var csvs = acc.map(function(a){ return a.csv; });
      var lvs = acc.map(function(a){ return a.lv; });
      var tags = acc.map(function(a){ return a.lv + " " + (a.csv.split("\n").length - 1) + " 根"; });
      say("就绪：" + tags.join(" · ") + note);
      rvSpotFetch(code).then(function(spot){
        if (spot) say("就绪：" + tags.join(" · ") + " · 现价 " + spot.price.toFixed(2) + "（实时）" + note);
        try {
          /* 角色按「身份」判定，不按位置、也不看降级后的长度：
             大级别=chain.big、本级=lvName、小级别=chain.small。
             降级后剩下的正好是前两个或后两个，身份不会错位。 */
          var info = lvs.length > 1
            ? lvs.map(function(l){
                var role = (l === chain.big) ? "定方向" : (l === lvName) ? "交易级别"
                         : (l === chain.small) ? "精确买卖点" : "配套级别";
                return l + "（" + role + "）";
              }).join(" → ") + note
            : "";
          if (lvs.indexOf("年线") >= 0) info += "（年线只有 20~30 根，结构极稀疏，主要用来定大方向）";
          if (lvs.length === 1) runSingle(csvs[0], { stock: code, code: code, level: lvs[0] });
          else runLevels(csvs, lvs, { stock: code, code: code, autoInfo: info, trade: lvName });
        } catch (e) { say("分析失败：" + e.message); }
        done(null);
      });
    });
  }
  attempt(levels);
}
(function(){
  var chk = $("autoTripleChk");
  if (!chk) return;
  chk.checked = autoTripleOn();
  function refresh(){
    var t = $("autoTripleTxt");
    var lv = $("periodSel") ? $("periodSel").value : "日线";
    if (t) t.textContent = autoTripleHintText(lv);
    var n = $("autoTripleNote");
    if (n) n.style.display = autoTripleOn() ? "block" : "none";
  }
  chk.onchange = function(){ window.__bpForceSingle = false; autoTripleSet(chk.checked); refresh(); };
  if ($("periodSel")) $("periodSel").addEventListener("change", refresh);
  refresh();
})();

/* v1.60.11 月/季/年专用取数：东财月线 lmt=1000；失败兜底为「日线 1023 聚合」。
   兜底路径在长历史标的上够月线用，季/年可能不足 10 根 —— 会明确报"历史太短"，走自动降级。 */
function fetchMonthCsv(code, cb, wantM){
  var sym = normalizeSymbol(code);
  var finished = false;
  function ok(csv, note){
    if (finished) return; finished = true;
    srcTag("行情来源：<b>" + (note || "东财月线") + "</b>（月/季/年共用）");
    lsrcSetMonth(note);
    cb(csv, null);
  }
  function bad(e){
    if (finished) return; finished = true;
    cb(null, e || new Error("月线取到空数据"));
  }
  const reqM = wantM || klineReqN("月线") || 1000;
  function fallbackDay(e0){
    /* v1.60.341：月线兜底顺序改成「东财月线 → 新浪月线(scale=7200) → 日线聚合」。
       实测（2026-12-06）新浪 7200 真回月线：600519 300 根回到 2001-12；
       而日线聚合最多 1023 根≈52 个月，只够判「不足」，不该当默认兜底。 */
    rawFetch(klineUrl(code, 7200, Math.min(reqM, 1000)), 20000, function(t2){
      var c2 = null;
      try { c2 = parseKline(t2, code, 7200); } catch (e) { c2 = null; }
      if (c2 && String(c2).split("\n").length > 40) { srcGood("新浪"); ok(c2, "新浪月线（scale=7200）"); return; }
      srcBad("新浪");
      rawFetch(klineUrl(code, 240, Math.min(reqM * 21, 1023)), 20000, function(t3){
        var c3 = null;
        try { c3 = parseKline(t3, code, 240); } catch (e) { bad(e0 || e); return; }
        /* 这里原先把日线原样当「月线」交下去——1023 根日线被标成「月线 1023 根」，
           结构和体检都在错的级别上算。必须按自然月合成。 */
        var agg = null;
        try { agg = aggKlines(c3, "month"); } catch (e) { bad(e0 || e); return; }
        ok(agg, "日线聚合（月线源不可用）");
      });
    });
  }
  /* 港美走腾讯 fqkline 的月线：东财 fqt=1 在早期会算出负价（腾讯控股 2004 年 -41.3），
     负价 K 线直接毁掉笔与中枢。腾讯前复权不会出负价（实测 270 根/237 根）。 */
  if (isForeign(sym)) {
    rawFetch("https://web.ifzq.gtimg.cn/appstock/app/fqkline/get?param=" + sym + ",month,,,1000,qfq", 20000, function(t){
      var csv = null;
      try { csv = txCsv(t, sym); } catch (e) { csv = null; }
      if (csv) { srcGood("腾讯"); ok(csv, "腾讯月线（前复权）"); return; }
      srcBad("腾讯");
      rawFetch(emUrl(sym, 5040, reqM), 15000, function(t2){
        var c2 = null;
        try { c2 = emCsv(t2); } catch (e) { c2 = null; }
        if (c2) { srcGood("东财"); ok(c2, "东财月线（前复权，早期可能出负价）"); return; }
        fallbackDay(null);
      });
    });
    return;
  }
  rawFetch(emUrl(sym, 5040, reqM), 15000, function(t){
    var csv = null;
    try { csv = emCsv(t); } catch (e) { csv = null; }
    if (csv) { srcGood("东财"); ok(csv, "东财月线"); return; }
    srcBad("东财");
    fallbackDay(null);
  });
}

// 逐级串行拉取（并发会被东财/新浪限流）
function fetchAllLevels(code, levels, i, acc, done){
  if (i >= levels.length) return done(null);
  const lv = levels[i];
  $("onlineHint").textContent = "正在拉取 " + lv + "…（" + (i + 1) + "/" + levels.length + "）";

  function put(text){
    let csv;
    try { csv = parseKlineForLevel(text, code, lv); }
    catch(e) { return done(new Error(lv + "：" + e.message)); }
    if (!csv || csv.split("\n").length < 3) return done(new Error(lv + "：取到 0 根"));
    /* v1.60.341：季线/年线是把月线再合成，来源别原样写「新浪月线/东财月线」 */
    if ((lv === "季线" || lv === "年线") && window.__LSRC && window.__LSRC["月线"]) {
      var _m0 = window.__LSRC["月线"];
      window.__LSRC[lv] = { src: "月线聚合" + lv + "（" + _m0.src + "）", adj: _m0.adj };
    }
    acc.push({ lv: lv, csv: csv });
    fetchAllLevels(code, levels, i + 1, acc, done);
  }

  // 日线族共用一份日线原始数据：日线、周线都用它，只请求一次（周线由日线合成）
  if (lv === "日线" || lv === "周线") {
    /* v1.60.183：日线/周线共用一份日线，但两者要的根数不同（1 周≈5 个交易日），
       按「实际要的日线根数」做缓存键，别让日线的 500 根被周线的 2500 根顶掉。 */
    var dayWant = klineReqN(lv === "周线" ? "周线" : "日线");
    if (lv === "周线" && dayWant) dayWant = Math.min(dayWant * 5, 5000);
    var dkey = "_day_" + (dayWant || "auto");
    if (acc[dkey]) return put(acc[dkey]);
    $("onlineHint").textContent = "正在拉取日线（日/周共用，长历史）…";
    return fetchDayLong(code, function(t, bars, src){
      if (!t || String(t).length < 50) { done(new Error("日线取到空数据")); return; }
      acc[dkey] = t; acc._dayBars = bars; acc._daySrc = src;
      /* 周线由日线合成，来源仍记成日线那个源，但复权口径要写明「由日线合成」 */
      lsrcSet("日线", src);
      if (lv === "周线") {
        var _d = srcOfText(src);
        if (_d) { if (!window.__LSRC) window.__LSRC = {}; window.__LSRC["周线"] = { src: _d.src + "日线合成", adj: _d.adj }; }
      }
      $("onlineHint").textContent = "日线 " + bars + " 根（" + src + "）" + (lv === "周线" ? "，周线由它合成" : "");
      put(t);
    }, dayWant);
  }
  /* v1.60.11：月/季/年共用一份「东财月线」原始数据（详见 fetchMonthCsv 注释） */
  if (lv === "月线" || lv === "季线" || lv === "年线") {
    var mkey = "_month_" + (klineReqN(lv) || "auto") + "_" + lv;
    if (acc[mkey]) return put(acc[mkey]);
    $("onlineHint").textContent = "正在拉取月线（月/季/年共用）…";
    var mult = (lv === "年线") ? 12 : (lv === "季线") ? 3 : 1;
    var monthWant = klineReqN(lv) ? klineReqN(lv) * mult : null;
    return fetchMonthCsv(code, function(t, e){
      if (!t) { done(new Error(lv + "：" + (e ? e.message : "取到空数据"))); return; }
      acc[mkey] = t; put(t);
    }, monthWant);
  }

  const n = klineReqN(lv) || 1023;
  const _u = klineUrlForLevel(code, lv, n);
  fetchKlinePromise(_u).then(function(t){
    if (!t || String(t).length < 50) throw new Error(lv + "取到空数据");
    lsrcSet(lv, _u);
    put(t);
  }).catch(function(e){ done(e); });
}

/* ---------- v1.56.9 数据源配置 UI：通达信 MCP ---------- */
function mcpCfgLoadUI(){
  var c = srcCfg();
  if (!$("mcpUrl")) return;
  $("mcpUrl").value = c.mcpUrl || SRC_DEF.mcpUrl;
  $("mcpKey").value = c.mcpKey || "";
  $("mcpTool").value = c.mcpTool || "tdx_wenda_quotes";
  $("mcpOn").value = c.mcpOn ? "1" : "0";
  $("mcpTpl").value = c.mcpTpl || SRC_DEF.mcpTpl;
  $("mcpHint").textContent = (c.mcpOn && c.mcpKey)
    ? "已启用：主源失败时会走通达信 MCP 兜底（积分计费，单次约 1~2 积分）。"
    : "未启用：只走 新浪 → 东财 → 腾讯 三条免费线路。";
}
function mcpCfgSave(){
  srcCfgSet({
    mcpUrl: $("mcpUrl").value.trim() || SRC_DEF.mcpUrl,
    mcpKey: $("mcpKey").value.trim(),
    mcpTool: $("mcpTool").value.trim() || "tdx_wenda_quotes",
    mcpOn: $("mcpOn").value === "1",
    mcpTpl: $("mcpTpl").value.trim() || SRC_DEF.mcpTpl
  });
  window.__mcpReady = false;
  window.__mcpSid = null;
}

/* ---------- v1.56.10 我的设置板块 ---------- */
window.setRenderInfo = function(){
  var el = $("setStoreInfo");
  if (!el) return;
  var n = 0, bytes = 0;
  try {
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i), v = localStorage.getItem(k) || "";
      n++; bytes += String(k).length + String(v).length;
    }
  } catch (e) { __diag(e, "silent"); }
  var c = srcCfg();
  // v1.56.15：新浪是 K 线主源，链里对它是"豁免冷却"的（永远会试），
  // 所以它不该出现在"冷却中"列表里——以前每个非 K 线请求都误记它一次，才让这行长期挂着"新浪"。
  var cooling = Object.keys(SRC_COOL).filter(function(k){ return k !== "新浪" && SRC_COOL[k] > Date.now(); });
/* v1.60.369 诊断面板：设置/更多页可见，最近 60 条异常，一键清空 */
window.__diagRender = function(){
  var el = $("diagBox");
  if (!el) return;
  var arr = window.__DIAG || [];
  if (!arr.length) {
    el.innerHTML = '异常记录（本次运行）：<b style="color:#137333">0</b> 条 · 空 catch 已接入诊断环';
    return;
  }
  var rows = arr.slice(-3).map(function(x){
    var hh = new Date(x.t).toTimeString().slice(0,8);
    var w = x.where ? "[" + esc(x.where) + "]" : "";
    var at = x.at ? " @" + esc(x.at) : "";
    var cnt = x.n > 1 ? " ×" + x.n : "";
    return hh + " " + w + cnt + " " + esc(x.msg) + at;
  }).join("<br>");
  el.innerHTML = '异常记录（本次运行）：<b style="color:#c62828">' + arr.length + '</b> 条（最近 3 条）<br>' + rows +
    '<br><button class="mini-btn ghost" id="diagClearBtn" style="margin-top:5px">清空异常记录</button>';
  var btn = $("diagClearBtn");
  if (btn) btn.onclick = function(){ window.__DIAG.length = 0; window.__diagRender(); };
};
  el.innerHTML = "本地存储：<b>" + n + "</b> 项，约 " + (bytes > 1024 ? (bytes / 1024).toFixed(1) + " KB" : bytes + " B") +
    "（设置/台账/持仓均镜像到原生 SharedPreferences，强杀进程后可回读）<br>" +
    "通达信 MCP：" + ((c.mcpOn && c.mcpKey) ? "<b style='color:#b71c1c'>已启用</b>（仅当新浪/东财/腾讯都失败时才调用）" : "未启用（只走三条免费线路）") +
    "<br>冷却中的数据源：" + (cooling.length ? cooling.join(" / ") : "无");
  if (window.__diagRender) __diagRender();
};
if ($("netSelfChk")) {
  $("netSelfChk").onclick = function(){ rvNetSelfChk(); };
}
if ($("setSyncBtn")) {
  $("setSyncBtn").onclick = function(){
    try {
      if (window.__nvSyncAll) __nvSyncAll();
      $("setHint").textContent = "已把当前设置重新写入原生存储（" + agLocalStamp() + "）";
    } catch (e) { $("setHint").textContent = "同步失败：" + e.message; }
    setRenderInfo();
  };
  $("setClearSrcBtn").onclick = function(){
    srcCfgSet({ mcpKey: "", mcpOn: false });
    window.__mcpReady = false;
    window.__mcpSid = null;
    if (mcpCfgLoadUI) mcpCfgLoadUI();
    $("setHint").textContent = "已清空通达信 MCP 的 Key 并关闭该线路；其余三条免费线路不受影响。";
    setRenderInfo();
  };
  $("setClearCoolBtn").onclick = function(){
    SRC_COOL = {};
    SRC_FAIL = {};
    $("setHint").textContent = "已重置冷却，下次拉行情会从左到右重新试一遍。";
    setRenderInfo();
  };
}

/* v1.60.201 原文口径阈值：页面只存三项工程值 + 严格中枢开关。
   引擎在 analyze() 里读 window.__CHAN_CFG，node 侧可用 opts.cfg 覆盖。 */
(function(){
  var KEY = "chantheory_chan_cfg_v1";
  var DEF = { macd_area_ratio: 0.7, slow_ratio: 0.8, reenter_closes: 3, pivot_strict: false };
  function read(){
    try {
      var o = JSON.parse(localStorage.getItem(KEY) || "null");
      if (o && typeof o === "object") return Object.assign({}, DEF, o);
    } catch (e) { __diag(e, "silent"); }
    return Object.assign({}, DEF);
  }
  function apply(c){
    window.__CHAN_CFG = { macd_area_ratio: c.macd_area_ratio, slow_ratio: c.slow_ratio, reenter_closes: c.reenter_closes };
    window.__CHAN_PIVOT_STRICT = c.pivot_strict === true;
    if ($("cfgMacd")) $("cfgMacd").value = c.macd_area_ratio;
    if ($("cfgSlow")) $("cfgSlow").value = c.slow_ratio;
    if ($("cfgReenter")) $("cfgReenter").value = c.reenter_closes;
    if ($("cfgPivotStrict")) $("cfgPivotStrict").checked = c.pivot_strict === true;
    if ($("cfgHint")) $("cfgHint").textContent = "当前：" + (c.pivot_strict ? "严格中枢（有次级别才生效）" : "线段近似中枢（默认）");
  }
  window.__chanCfg = read();
  apply(window.__chanCfg);
  if ($("cfgSaveBtn")) {
    $("cfgSaveBtn").onclick = function(){
      var m = Number($("cfgMacd") && $("cfgMacd").value), s = Number($("cfgSlow") && $("cfgSlow").value), r = Number($("cfgReenter") && $("cfgReenter").value);
      if (!(m >= 0.3 && m <= 1.2)) m = DEF.macd_area_ratio;
      if (!(s >= 0.3 && s <= 1.2)) s = DEF.slow_ratio;
      if (!(r >= 1 && r <= 10)) r = DEF.reenter_closes;
      var c = { macd_area_ratio: m, slow_ratio: s, reenter_closes: Math.round(r), pivot_strict: !!($("cfgPivotStrict") && $("cfgPivotStrict").checked) };
      window.__chanCfg = c;
      try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) { __diag(e, "silent"); }
      apply(c);
      if ($("cfgHint")) $("cfgHint").textContent = "已保存；下一次分析生效。" + (c.pivot_strict ? "严格中枢需要次级别数据，缺数据会自动退回并标注。" : "");
    };
  }
  if ($("cfgResetBtn")) {
    $("cfgResetBtn").onclick = function(){
      window.__chanCfg = Object.assign({}, DEF);
      try { localStorage.removeItem(KEY); } catch (e) { __diag(e, "silent"); }
      apply(window.__chanCfg);
      if ($("cfgHint")) $("cfgHint").textContent = "已恢复默认：面积比 0.70 / 变慢 0.80 / 回抽 3 根 / 近似中枢。";
    };
  }

  /* v1.60.318：拉取根数（按周期）——存 localStorage，留空即自动；分析页输入框优先级更高 */
  function klCntSummary(c){
    var ks = Object.keys(c || {}).filter(function(k){ return c[k] !== "" && c[k] != null && isFinite(Number(c[k])); });
    if (!ks.length) return "当前：全部按自动（与上一版一致）。";
    return "当前：" + ks.map(function(k){ return k + " " + c[k] + " 根"; }).join("、") + "；其余按自动。";
  }
  function klCntLoadUI(){
    var c = klCntCfg();
    var ins = document.querySelectorAll(".klcnt");
    for (var i = 0; i < ins.length; i++) {
      var lv = ins[i].getAttribute("data-lv") || "";
      var v = c[lv];
      ins[i].value = (v === undefined || v === null || v === "") ? "" : v;
    }
    if ($("klCntHint")) $("klCntHint").textContent = klCntSummary(c) + " 改完点保存，下一次拉取生效。";
  }
  if ($("klCntSaveBtn")) {
    $("klCntSaveBtn").onclick = function(){
      var out = {}, bad = 0, ins = document.querySelectorAll(".klcnt");
      for (var i = 0; i < ins.length; i++) {
        var lv = ins[i].getAttribute("data-lv") || "";
        var raw = String(ins[i].value || "").trim();
        if (!raw) { ins[i].value = ""; continue; }
        var n = parseInt(raw, 10);
        if (!isFinite(n)) { bad++; ins[i].value = ""; continue; }
        n = Math.max(60, Math.min(5000, n));
        if (String(n) !== raw) bad++;
        ins[i].value = n;
        out[lv] = n;
      }
      try { localStorage.setItem("chan_klcnt_v317", JSON.stringify(out)); } catch (e) { __diag(e, "silent"); }
      if ($("klCntHint")) $("klCntHint").textContent = klCntSummary(out) + (bad ? "（有 " + bad + " 格超出 60–5000，已按边界改正）" : " 已保存，下一次拉取生效。");
    };
  }
  if ($("klCntResetBtn")) {
    $("klCntResetBtn").onclick = function(){
      try { localStorage.removeItem("chan_klcnt_v317"); } catch (e) { __diag(e, "silent"); }
      var ins = document.querySelectorAll(".klcnt");
      for (var i = 0; i < ins.length; i++) ins[i].value = "";
      if ($("klCntHint")) $("klCntHint").textContent = "已全部恢复自动：日线 2400→1500→1023→600 逐档、分钟 1023、月线 300、季线 600、年线 1000、周线按日线÷5 合成。";
    };
  }
  /* v1.60.338：数据体检阈值可配置（审计 P2-1「阈值硬编码」）。
     原来 120 根 / 笔 ≥5 / 充分笔 ≥9 / 时效 10 天 / 缺口 14·21·70 天全写死在引擎里，
     换标的、换市场、换数据源都改不了，只能改代码重打包。这里落 localStorage，引擎读 window.__HCFG，
     留空即默认值，与拉取根数同一套交互（保存 / 恢复默认）。 */
  var HCFG_DEF = { min_bars: 120, min_pens: 5, strong_pens: 9, lag_days: 10, gap_d: 14, gap_w: 21, gap_m: 70, gap_max: 2 };
  /* v1.60.340（审计 P1-4）：级别默认档，与引擎 HEALTH_LEVEL_DEF 逐项一致。
     用户只覆盖「填了的那几格」，没填的按当前级别取默认——不再把 120 根一股脑套给月线。 */
  var HCFG_LV = {
    "年线": { min_bars: 20, min_pens: 3, strong_pens: 6, lag_days: 400 },
    "季线": { min_bars: 24, min_pens: 4, strong_pens: 7, lag_days: 130 },
    "月线": { min_bars: 48, min_pens: 4, strong_pens: 7, lag_days: 50 },
    "周线": { min_bars: 100, min_pens: 5, strong_pens: 9, lag_days: 14 },
    "日线": { min_bars: 120, min_pens: 5, strong_pens: 9, lag_days: 10 },
    "60分钟": { min_bars: 300, min_pens: 5, strong_pens: 9, lag_days: 7 },
    "30分钟": { min_bars: 300, min_pens: 5, strong_pens: 9, lag_days: 7 },
    "15分钟": { min_bars: 300, min_pens: 5, strong_pens: 9, lag_days: 7 },
    "5分钟": { min_bars: 300, min_pens: 5, strong_pens: 9, lag_days: 7 },
    "1分钟": { min_bars: 300, min_pens: 5, strong_pens: 9, lag_days: 7 }
  };
  var HCFG_LIM = { min_bars: [30, 3000], min_pens: [3, 50], strong_pens: [5, 80], lag_days: [1, 60], gap_d: [5, 60], gap_w: [8, 120], gap_m: [30, 400], gap_max: [0, 10] };
  var HCFG_LIM_LV = { min_bars: [8, 3000], min_pens: [3, 50], strong_pens: [5, 80], lag_days: [1, 400] };
  function hCfgStored(){
    try { var o = JSON.parse(localStorage.getItem("chan_health_v338") || "null"); return (o && typeof o === "object") ? o : {}; } catch (e) { return {}; }
  }
  function hCfgGet(){ return hCfgStored(); }
  function hCfgApply(){
    var o = hCfgStored();
    window.__HCFG = Object.keys(o).length ? o : null;
    return o;
  }
  function hCfgEff(level){
    var d = {}, lv = HCFG_LV[level] || {}, o = hCfgStored();
    Object.keys(HCFG_DEF).forEach(function (k) { d[k] = (lv[k] != null) ? lv[k] : HCFG_DEF[k]; });
    Object.keys(HCFG_DEF).forEach(function (k) {
      var v = Number(o[k]);
      if (o[k] != null && o[k] !== "" && isFinite(v)) d[k] = v;
    });
    return d;
  }
  function hCfgSummary(){
    var c = hCfgEff("日线"), o = hCfgStored(), n = Object.keys(o).length;
    var d = [];
    d.push("日线档 根数 ≥" + c.min_bars + "、笔 ≥" + c.min_pens + "、充分笔 ≥" + c.strong_pens + "、时效 ≤" + c.lag_days + " 天");
    d.push("周线 " + hCfgEff("周线").min_bars + " / 月线 " + hCfgEff("月线").min_bars + " / 60-1 分钟 " + hCfgEff("30分钟").min_bars + " 根");
    d.push("缺口门限 日 " + c.gap_d + " / 周 " + c.gap_w + " / 月 " + c.gap_m + " 天、处数 ≤" + c.gap_max);
    return "当前：" + d.join("；") + (n ? "（已覆盖 " + n + " 项）" : "（全按级别默认）") + "。";
  }
  function hCfgLoadUI(){
    var o = hCfgStored(), ins = document.querySelectorAll(".hcfg");
    for (var i = 0; i < ins.length; i++) {
      var k = ins[i].getAttribute("data-k") || "";
      ins[i].value = (o[k] == null) ? "" : String(o[k]);
      ins[i].placeholder = (HCFG_LIM_LV[k] ? "按级别" : String(HCFG_DEF[k] != null ? HCFG_DEF[k] : ""));
    }
    if ($("hCfgHint")) $("hCfgHint").textContent = hCfgSummary() + " 改完点保存，下一次分析生效。";
  }
  if ($("hCfgSaveBtn")) {
    $("hCfgSaveBtn").onclick = function(){
      var out = {}, bad = 0, ins = document.querySelectorAll(".hcfg");
      for (var i = 0; i < ins.length; i++) {
        var k = ins[i].getAttribute("data-k") || "";
        var raw = String(ins[i].value || "").trim();
        if (!raw) { ins[i].value = ""; continue; }
        var n = parseInt(raw, 10);
        if (!isFinite(n)) { bad++; ins[i].value = ""; continue; }
        /* v1.60.342：原来上限只取全局 HCFG_LIM，lag_days 被夹在 60 天，
           而年线档默认就是 400 天——用户想手改年线时效根本填不进去。
           这里下限取两边较严，上限取两边较宽。 */
        var _g = HCFG_LIM[k] || null, _l = HCFG_LIM_LV[k] || null;
        var lim = [Math.min(_g ? _g[0] : 0, _l ? _l[0] : 999999),
                   Math.max(_g ? _g[1] : 0, _l ? _l[1] : 0)];
        var n2 = Math.max(lim[0], Math.min(lim[1], n));
        if (n2 !== n) bad++;
        ins[i].value = n2;
        out[k] = n2;
      }
      if (out.strong_pens != null && out.min_pens != null && out.strong_pens < out.min_pens) {
        out.strong_pens = out.min_pens; bad++;
        if (document.querySelector('.hcfg[data-k="strong_pens"]')) document.querySelector('.hcfg[data-k="strong_pens"]').value = out.strong_pens;
      }
      try { localStorage.setItem("chan_health_v338", JSON.stringify(out)); } catch (e) { __diag(e, "silent"); }
      hCfgApply();
      if ($("hCfgHint")) $("hCfgHint").textContent = hCfgSummary() + (bad ? "（有 " + bad + " 格越界或互相矛盾，已按边界/笔数下限改正）" : " 已保存，下一次分析生效。")
        + " 注意：填过的项是全级别统一覆盖（例如时效填 400，日线也会变 400 天）；只想改粗级别就留空、按级别走。";
    };
  }
  if ($("hCfgResetBtn")) {
    $("hCfgResetBtn").onclick = function(){
      try { localStorage.removeItem("chan_health_v338"); } catch (e) { __diag(e, "silent"); }
      var ins = document.querySelectorAll(".hcfg");
      for (var i = 0; i < ins.length; i++) ins[i].value = "";
      window.__HCFG = null;
      hCfgApply();
      if ($("hCfgHint")) $("hCfgHint").textContent = "已恢复默认（级别档）：日线 根数 ≥120、笔 ≥5、充分笔 ≥9、时效 ≤10 天；周线 100 / 月线 48 / 分钟 300 根；缺口门限 日 14 / 周 21 / 月 70 天、处数 ≤2。";
    };
  }
  hCfgApply();
  hCfgLoadUI();

  klCntLoadUI();
})();

if ($("mcpSaveBtn")) {
  $("mcpSaveBtn").onclick = function(){
    var tpl = $("mcpTpl").value.trim() || SRC_DEF.mcpTpl;
    try {
      // 粗校验：占位符本身不加引号（{period} 会被替换成 1d），替换后再 JSON.parse
      JSON.parse(tpl.replace(/\{\w+\}/g, '0'));
    } catch (e) {
      $("mcpHint").textContent = "参数模板不是合法 JSON：占位符不要加引号，例如 {\"symbol\":{tssymbol},\"period\":{period},\"count\":{count}}";
      return;
    }
    mcpCfgSave();
    mcpCfgLoadUI();
  };
}
if ($("mcpTestBtn")) {
  $("mcpTestBtn").onclick = function(){
    var btn = this;
    btn.disabled = true;
    mcpCfgSave();
    if (!srcCfg().mcpKey) { $("mcpHint").textContent = "还没填 API Key（格式 TDX:xxxxxx）"; btn.disabled = false; return; }
    $("mcpHint").textContent = "正在连接 MCP…";
    mcpEnsure(function(e){
      if (e) { $("mcpHint").innerHTML = "连接失败：" + esc(e) + "（检查地址、Key 是否勾选 MCP 权限、网络）"; btn.disabled = false; return; }
      mcpRpc("tools/list", {}, function(r, e2){
        btn.disabled = false;
        if (e2) { $("mcpHint").innerHTML = "已连上，但 tools/list 失败：" + esc(e2); return; }
        var tools = (r && r.tools) || [];
        var want = ($("mcpTool").value.trim() || "tdx_wenda_quotes");
        var names = tools.map(function(t){ return t.name; });
        var has = names.indexOf(want) >= 0;
        $("mcpHint").innerHTML = "连接成功，共 " + tools.length + " 个工具；" +
          (has ? "目标工具「" + esc(want) + "」存在 ✓" : "未找到「" + esc(want) + "」，可从下面复制正确名字") +
          "<br><span style='color:#666'>" + esc(names.slice(0, 16).join(" / ")) + "</span>";
      });
    });
  };
}
mcpCfgLoadUI();

$("fetchBtn").onclick = () => {
  const typed = $("codeInput").value.trim();
  /* v1.58.0：能直接当代码用的写法扩到港美——纯 1~5 位数字是港股（00700），
     纯字母/带交易所后缀是美股（AAPL、BRK.A），不再一律送去名称解析。 */
  const looksCode = /^(sh|sz|bj)?\d{6}$/i.test(typed) || /^(sh|sz|bj)\d{5,6}$/i.test(typed) ||
                    /^hk\d{1,5}$/i.test(typed) || /^us[a-z0-9.]+$/i.test(typed) ||
                    /^\d{1,5}$/.test(typed) || /^[a-z]{1,6}(\.[a-z]{1,2})?$/i.test(typed);
  if (typed && !looksCode) {   // 输入的是名称/拼音：先联网解析成代码，再照常拉取
    const b0 = $("fetchBtn");
    b0.disabled = true;
    $("onlineHint").textContent = "正在联网解析「" + typed + "」…";
    sbResolveCode(typed, function(hit){
      b0.disabled = false;
      if (!hit) { $("onlineHint").textContent = "没找到「" + typed + "」，换个名称，或直接输入代码（601398 / 00700 / AAPL）"; return; }
      $("codeInput").value = hit.code;
      $("sbName").textContent = hit.name + "（" + hit.code + "）";
      $("onlineHint").textContent = "已识别：" + hit.name + "（" + hit.code + "）";
      setTimeout(function(){ b0.click(); }, 50);
    });
    return;
  }
  const code = typed;
  const lvName = $("periodSel").value;
  const scale = LEVEL_SCALE[lvName] || 240;
  if (!code) { $("onlineHint").textContent = "请输入股票代码（A股如 601398，港股如 hk00700）"; return; }
  const btn = $("fetchBtn");
  btn.disabled = true;
  if (mode === "linked") {
    /* v1.58.0：原来港美股在这里被硬拦（"仅提供日线，级别联立请用 A 股/ETF"）。
       现在数据层补齐了：日/周/月走腾讯，分钟级走东财，所以联立可以放行；
       只对港美的分钟级加一句风险提示（东财按 IP 限流），不阻断。 */
    if (isForeign(normalizeSymbol(code))) {
      var hasMin = pickedLevels().some(function(lv){ return lv.indexOf("分钟") >= 0; });
      if (hasMin) $("onlineHint").textContent = "港美股分钟级走东财（按 IP 限流），失败可先只勾日/周/月。";
    }
    const levels = pickedLevels();
    if (levels.length < 2) { $("onlineHint").textContent = "联立至少要勾 2 个级别。"; btn.disabled = false; return; }
    const needOf = function(lv){
      if (lv === "月线") return 300;
      if (lv === "周线") return 400;
      if (lv === "日线") return 600;
      return 1023;   // 分钟线：新浪/东财上限
    };
    const acc = [];
    fetchAllLevels(code, levels, 0, acc, function(err){
      if (err) {
        $("onlineHint").textContent = "拉取失败：" + errText(err) + "（换代码/周期可重试）";
        btn.disabled = false; return;
      }
      const tags = acc.map(function(a){ return a.lv + " " + (a.csv.split("\n").length - 1) + " 根"; });
      $("onlineHint").textContent = "就绪：" + tags.join(" · ");
      /* v1.60.4：先补一次实时快照再渲染，否则操作建议里的「现价」还是最后一根 K 线的收盘。
         快照失败不影响分析（rvSpotFetch 内部已 catch），页面会如实标「最新收盘」。 */
      rvSpotFetch(code).then(function(spot){
        if (spot) $("onlineHint").textContent += " · 现价 " + spot.price.toFixed(2) + "（实时）";
        try {
          runLevels(acc.map(function(a){ return a.csv; }), acc.map(function(a){ return a.lv; }),
                    { stock: code, code: code, trade: lvName });
        } catch(e) { $("onlineHint").textContent = "分析失败：" + e.message; }
        btn.disabled = false;
      });
    });
    return;
  } else {
    /* v1.58.0：删掉「美股只能日线」「港股只有日线和 5 分钟」两道硬拦截。
       港美现在按级别分流：日/周/月 → 腾讯 fqkline；5/15/30/60 分钟 → 东财 klt。 */
    /* v1.60.9：单级别默认自动补齐「大级别定方向 + 小级别定精确买卖点」，
       走的就是级别联立那条渲染链（runLevels → runLinked），不另做一套逻辑。 */
    if (autoTripleOn() && autoTripleChain(lvName)) {
      $("onlineHint").textContent = "自动配级别：" + autoTripleHintText(lvName) + "，正在拉取…";
      autoFetchAndRun(code, lvName, function(err){
        if (err) {
          $("onlineHint").textContent = "自动配级别失败：" + errText(err) +
            "。可临时关掉「自动配级别」只算 " + lvName + "。";
        }
        btn.disabled = false;
      });
      return;
    }

    let lvl = lvName;
    const foreign = isForeign(normalizeSymbol(code));
    /* v1.60.97：周线必须由长历史日线合成，否则只有约 232 根、stage 算不出来 */
    if (lvl === "周线") {
      $("onlineHint").textContent = "正在拉取周线（由长历史日线合成）…";
      var wkReq = klineReqN("周线");
      return fetchDayLong(code, function(t, bars, src){
        if (!t) { $("onlineHint").textContent = "拉取失败：" + errText(src) + "（换代码/周期可重试）"; btn.disabled = false; return; }
        let csv;
        try { csv = parseKlineForLevel(t, code, "周线"); }
        catch(e) { $("onlineHint").textContent = "周线合成失败：" + e.message; btn.disabled = false; return; }
        $("onlineHint").textContent = "拉取成功：" + (csv.split("\n").length - 1) + " 根（周线，由 " + bars + " 根日线合成）";
        lsrcSet("日线", src);
        var _wd = srcOfText(src);
        if (_wd) { if (!window.__LSRC) window.__LSRC = {}; window.__LSRC["周线"] = { src: _wd.src + "日线合成", adj: _wd.adj }; }
        return rvSpotFetch(code).then(function(spot){
          if (spot) $("onlineHint").textContent += " · 现价 " + spot.price.toFixed(2) + "（实时）";
          runSingle(csv, { stock: code, code: code, level: "周线" });
        }).finally(function(){ btn.disabled = false; });
      }, wkReq ? Math.min(wkReq * 5, 5000) : null);
    }
    /* v1.60.184：单级别原来固定 320 根，输入框形同虚设；现在填了就按填的根数，
       月/季/年按 1/3/12 折算月线根数，留空仍用原默认（月 300、季 600、年 1000、其它 320）。 */
    var reqN = klineReqN(lvl);
    var multM = (lvl === "年线") ? 12 : (lvl === "季线") ? 3 : 1;
    const nBar = reqN ? Math.min(reqN * multM, 5000)
                : (lvl === "月线" ? 300 : lvl === "季线" ? 600 : lvl === "年线" ? 1000 : 320);
    $("onlineHint").textContent = "正在拉取 " + code + " " + lvl + "…" +
      (foreign && lvName !== "日线" ? "（东财源，可能被限流）" : "");
    const _sbUrl = klineUrlForLevel(code, lvName === "日线" ? "日线" : lvName, nBar);
    fetchKlinePromise(_sbUrl).then(text => {
      // 月线/周线：先按日线解析，再聚合成目标周期
      const csv = parseKlineForLevel(text, code, lvName === "日线" ? "日线" : lvName);
      lsrcSet(lvl, _sbUrl);
      $("onlineHint").textContent = "拉取成功：" + (csv.split("\n").length - 1) + " 根（" + lvl + "）";
      /* v1.60.4：K 线只给到"最后一根收盘"，操作建议要的是"你现在查到的价"——多打一次快照。
         失败不阻断（rvSpotFetch 自带 catch），页面会标「最新收盘」自我说明。 */
      /* v1.60.366：单级别在线分析自动多拉一档次级别（同一时间跨度上限 1023 根），
         拉不到不阻断主分析，只让页面标「未接次级别」。 */
      var _small = (AUTO_TRIPLE[lvl] || {}).small;
      var _lowP = _small ? fetchKlinePromise(klineUrlForLevel(code, _small, 1023)).then(function(t2){
        try { return { level: _small, csv: parseKlineForLevel(t2, code, _small) }; } catch (e) { return null; }
      }).catch(function(){ return null; }) : Promise.resolve(null);
      return Promise.all([rvSpotFetch(code), _lowP]).then(function(rr){
        var spot = rr[0], low = rr[1];
        if (spot) $("onlineHint").textContent += " · 现价 " + spot.price.toFixed(2) + "（实时）";
        if (low) $("onlineHint").textContent += " · 次级别 " + _small + " " + (low.csv.split("\n").length - 1) + " 根";
        runSingle(csv, { stock: code, code: code, level: lvl,
          lowerCsv: low && low.csv, lowerLevel: low && low.level });
      });
    }).catch(e => { $("onlineHint").textContent = "拉取失败：" + errText(e) + "（换代码/周期可重试）"; })
      .finally(() => { btn.disabled = false; });
  }
};

/* v1.60.369 失败文案分型：一眼分清网络 / 接口 / 数据格式 / 引擎，原始异常保留在括号里 */
function errText(e){
  var m = String((e && e.message) || e || "");
  var tag = "";
  if (/Failed to fetch|NetworkError|ERR_|ECONNRESET|ETIMEDOUT|timeout|timed out|无返回|网络/i.test(m)) tag = "网络不可达";
  else if (/HTTP\s*(4\d\d|5\d\d)/i.test(m)) tag = "接口拒绝";
  else if (/JSON|Unexpected token|parse|解析/i.test(m)) tag = "数据格式异常";
  else if (/is not defined|Cannot read/i.test(m)) tag = "引擎异常";
  if (!tag) return m;
  var short = m.length > 96 ? m.slice(0, 96) + "…" : m;
  return tag + "（原始：" + short + "）";
}
$("runBtn").onclick = () => {
  const st = $("status"), btn = $("runBtn");
  btn.disabled = true; st.style.display = "block"; st.textContent = "分析中…";
  setTimeout(() => {
    try {
      if (dataMode === "sample") {
        const k = currentSampleKey();
        const base = k.split("·")[0];
        if (mode === "linked") {
          const nm = $("linkCombo").value;
          const lvs = pickedLevels();
          if (lvs.length < 2) throw new Error("联立至少要勾 2 个级别");
          const miss = lvs.filter(function(lv){ return !window.SAMPLES[nm + "·" + lv]; });
          if (miss.length) throw new Error("内置样例没有「" + miss.join("/") + "」，请改勾级别或把数据源切到「在线行情」");
          const csvs = lvs.map(function(lv){ return window.SAMPLES[nm + "·" + lv]; });
          st.style.display = "none";
          runLevels(csvs, lvs, { stock: nm, code: "", trade: $("periodSel").value });
        } else {
          /* v1.60.9：内置样例若带配套级别数据，同样按「大定方向 / 本级交易 / 小定买卖点」自动联立 */
          var lvNow = k.split("·")[1] || "";
          var ch0 = autoTripleOn() ? autoTripleChain(lvNow) : null;
          var lvs0 = ch0 ? ch0.levels.filter(function(lv){ return !!window.SAMPLES[base + "·" + lv]; }) : [lvNow];
          if (lvs0.indexOf(lvNow) < 0) lvs0 = [lvNow];
          if (lvs0.length > LICX.cap("analyze_lv")) lvs0 = autoTripleFallback(lvs0, lvNow);
          if (lvs0.length >= 2) {
            st.style.display = "none";
            runLevels(lvs0.map(function(lv){ return window.SAMPLES[base + "·" + lv]; }), lvs0,
              { stock: base, code: "", trade: lvNow });
          } else {
            st.style.display = "none";
            runSingle(window.SAMPLES[k], { stock: base, code: "", level: lvNow });
          }
        }
      } else {
        // 在线行情下「开始分析」以前只弹一句"请先拉取"，等于改完级别没法重跑。
        // 现在＝按当前模式与已勾级别，用同一套取数流程重跑一次。
        var code0 = $("codeInput").value.trim();
        if (!code0) {
          st.textContent = "请输入代码或股票名称（A股 601398 / 工商银行，港股 00700 / 腾讯控股，美股 AAPL / 苹果），再点拉取。";
        } else {
          st.style.display = "none";
          st.textContent = "";
          setTimeout(function(){ $("fetchBtn").click(); }, 0);
        }
      }
      $("result").scrollIntoView({ behavior: "smooth" });
    } catch (e) {
      st.textContent = "错误：" + e.message;
    } finally { btn.disabled = false; }
  }, 30);
};

/* ---------- 图表（复用 v352 已验证方案：candlestick+笔custom+中枢dashed+MACD+量） ---------- */
function renderChart(el, d, klines){
  /* v1.59.8：切换中枢口径会重绘整页，同一 dom 上重复 init 会叠加旧 series，先 dispose */
  try {
    if (window.echarts && echarts.getInstanceByDom) {
      var oldCh = echarts.getInstanceByDom(el);
      if (oldCh) oldCh.dispose();
    }
  } catch (e) { __diag(e, "silent"); }
  el.innerHTML = "";
  const myChart = echarts.init(el);
  const dates = klines.map(k => k.date);
  const ohlc = klines.map(k => [k.open, k.close, k.low, k.high]);
  const penSeries = [];
  d.pens.forEach(p => {
    const i0 = klines.findIndex(k => k.date === p.start_date);
    const i1 = klines.findIndex(k => k.date === p.end_date);
    if (i0 >= 0 && i1 >= 0) penSeries.push([i0, p.start_price, i1, p.end_price]);
  });
  const markData = [];
  d.buy_sell_candidates.forEach(c => {
    if (c.price === null) return;
    let bi = -1;
    for (let x = klines.length - 1; x >= 0; x--) {
      if (Math.abs(klines[x].close - c.price) / klines[x].close < 0.004) { bi = x; break; }
    }
    if (bi < 0) bi = klines.length - 1;
    markData.push({
      value: [bi, c.price],
      itemStyle: { color: c.dir === "多" ? "#c62828" : "#2e7d32" },
      label: { show: true, formatter: c.type.replace("候选","").replace("观察",""), fontSize: 9, position: c.dir === "多" ? "bottom" : "top" }
    });
  });
  const pivotSeries = [];
  /* v1.59.8 图上中枢跟随「显示口径」：笔中枢（绿/红细虚线）与段中枢（蓝/黄粗虚线）可切换或并列 */
  const pv = (typeof pivotView === "function") ? pivotView() : "pen";
  const zoneList = [];
  if (pv !== "seg") (d.pivots || []).forEach(z => {
    const s = d.pens[z.pen_start], e = d.pens[z.pen_end];
    if (!s || !e) return;
    zoneList.push({ z: z, i0: klines.findIndex(k => k.date === s.start_date),
                    i1: klines.findIndex(k => k.date === e.end_date), seg: false });
  });
  if (pv !== "pen") (d.pivots_seg || []).forEach(z => {
    zoneList.push({ z: z, i0: klines.findIndex(k => k.date === z.start_date),
                    i1: klines.findIndex(k => k.date === z.end_date), seg: true });
  });
  zoneList.forEach(item => {
    const z = item.z, i0 = item.i0, i1 = item.i1, isSeg = item.seg;
    if (i0 < 0 || i1 < 0) return;
    const cZD = isSeg ? "#1565c0" : "#2e7d32", cZG = isSeg ? "#f9a825" : "#c62828";
    const w = isSeg ? 2 : 1;
    pivotSeries.push({ type: "line", data: [[i0, z.ZD],[i1, z.ZD]], symbol: "none", lineStyle: { type: "dashed", width: w, color: cZD }, z: 3 });
    pivotSeries.push({ type: "line", data: [[i0, z.ZG],[i1, z.ZG]], symbol: "none", lineStyle: { type: "dashed", width: w, color: cZG }, z: 3 });
  });
  const hist = d.macd_series.hist.map((v,i)=>[i, v]);
  /* v1.60.284 进行中（未确认）笔：灰色点线，从最后确认分型极值连到当前延伸极值，
     仅供风控可视化，不代表正式笔。找不到日期时末端退到最新K线。 */
  const formingData = [];
  const formingTip = [];
  if (d.forming_pen && d.forming_pen.confirmed === false) {
    const fp = d.forming_pen;
    const fi0 = klines.findIndex(k => k.date === fp.start_date);
    let fi1 = klines.findIndex(k => k.date === fp.extreme_date);
    if (fi1 < 0) fi1 = klines.length - 1;
    if (fi0 >= 0 && fi1 >= 0 && fi1 > fi0) {
      formingData.push([fi0, fp.start_price, fi1, fp.extreme_price]);
      formingTip.push({ value: [fi1, fp.extreme_price],
        itemStyle: { color: "#7e57c2" },
        label: { show: true, formatter: (fp.dir === "up" ? "↑" : "↓") + "进行中", fontSize: 9, color: "#5e35b1",
                 position: fp.dir === "up" ? "top" : "bottom", fontWeight: "bold" } });
    }
  }
  const difArr = d.macd_series.dif.map((v,i)=>[i, v]);
  const deaArr = d.macd_series.dea.map((v,i)=>[i, v]);
  const vol = d.volume_series.map((v,i)=>[i, v]);
  const option = {
    animation: false, backgroundColor: "#fff",
    tooltip: { trigger: "axis", axisPointer: { type: "cross" } },
    axisPointer: { link: [{ xAxisIndex: "all" }] },
    grid: [
      { left: 46, right: 12, top: 10, height: "52%", containLabel: true },
      { left: 46, right: 12, top: "66%", height: "12%", containLabel: true },
      { left: 46, right: 12, top: "82%", height: "13%", containLabel: true }
    ],
    xAxis: [
      { type: "category", data: dates, gridIndex: 0, axisLabel: { show: false }, axisTick: { show: false }, boundaryGap: true },
      { type: "category", gridIndex: 1, data: dates, axisLabel: { show: false }, axisTick: { show: false } },
      { type: "category", gridIndex: 2, data: dates, axisLabel: { fontSize: 9, interval: Math.max(0, Math.floor(dates.length/3) - 1) }, axisTick: { show: false } }
    ],
    yAxis: [
      { gridIndex: 0, scale: true, axisLabel: { fontSize: 9 } },
      { gridIndex: 1, scale: true, axisLabel: { fontSize: 8 } },
      { gridIndex: 2, scale: true, axisLabel: { fontSize: 8 } }
    ],
    dataZoom: [
      { type: "inside", xAxisIndex: [0,1,2], start: 0, end: 100 },
      { type: "slider", xAxisIndex: [0,1,2], bottom: 2, height: 14, show: true }
    ],
    series: [
      { name: "K线", type: "candlestick", data: ohlc, xAxisIndex: 0, yAxisIndex: 0,
        itemStyle: { color: "#c62828", color0: "#2e7d32", borderColor: "#c62828", borderColor0: "#2e7d32" } },
      { name: "笔", type: "custom", renderItem: function(params, api){
          const start = api.coord([api.value(0), api.value(1)]);
          const end = api.coord([api.value(2), api.value(3)]);
          return { type: "line", shape: { x1: start[0], y1: start[1], x2: end[0], y2: end[1] }, style: { stroke: "#ff8f00", lineWidth: 1.5 } };
        }, encode: { x: [0,2], y: [1,3] }, data: penSeries, z: 4 },
      { name: "买卖点", type: "scatter", data: markData, xAxisIndex: 0, yAxisIndex: 0, symbolSize: 10, z: 5 },
      { name: "MACD", type: "bar", data: hist, xAxisIndex: 1, yAxisIndex: 1,
        itemStyle: { color: p => p.value[1] >= 0 ? "#c62828" : "#2e7d32" } },
      { name: "DIF", type: "line", data: difArr, xAxisIndex: 1, yAxisIndex: 1, symbol: "none", lineStyle: { width: 1, color: "#1565c0" } },
      { name: "DEA", type: "line", data: deaArr, xAxisIndex: 1, yAxisIndex: 1, symbol: "none", lineStyle: { width: 1, color: "#f9a825" } },
      { name: "量", type: "bar", data: vol, xAxisIndex: 2, yAxisIndex: 2,
        itemStyle: { color: p => klines[p.dataIndex].close >= klines[p.dataIndex].open ? "#c62828" : "#2e7d32" }, barWidth: "60%" }
    ].concat(pivotSeries).concat([
      /* v1.60.284 进行中笔：灰色点线（覆盖在中枢之上、买卖点之下） */
      { name: "进行中笔", type: "custom", xAxisIndex: 0, yAxisIndex: 0, z: 4,
        renderItem: function(params, api){
          const start = api.coord([api.value(0), api.value(1)]);
          const end = api.coord([api.value(2), api.value(3)]);
          return { type: "line",
            shape: { x1: start[0], y1: start[1], x2: end[0], y2: end[1] },
            style: { stroke: "#8e8e93", lineWidth: 1.5, lineDash: [4, 3] } };
        }, encode: { x: [0,2], y: [1,3] }, data: formingData },
      { name: "进行中标注", type: "scatter", data: formingTip, xAxisIndex: 0, yAxisIndex: 0, symbolSize: 7, z: 5,
        itemStyle: { color: "#8e8e93" } }
    ])
  };
  myChart.setOption(option);
  const ro = new ResizeObserver(() => myChart.resize());
  ro.observe(el);
}

/* ============ 成交量判据（v1.50）============
   缠论原文以结构为主判据，成交量是验证层。这里不改 chan.js 的笔/中枢口径，
   只在 analyze 结果上追加一层量能判定，供结构卡与操作建议引用：
   ① 背驰段是否缩量  ② 三买/三卖突破是否放量  ③ 中枢内是蓄势还是派发 */
function _volAvg(kl, a, b){
  var s = 0, c = 0;
  for (var i = Math.max(0, a); i <= b && i < kl.length; i++){
    var v = kl[i].volume;
    if (isFinite(v) && v > 0) { s += v; c++; }
  }
  return c ? s / c : 0;
}

function attachVolumeVerdict(d, kl){
  if (!d || !kl || kl.length < 20) return d;
  var pens = d.pens || [], boxes = d.pivots || [];
  var v5  = _volAvg(kl, kl.length - 5, kl.length - 1);
  var v20 = _volAvg(kl, kl.length - 20, kl.length - 1);
  if (!v5 || !v20) return d;

  var lastP = pens.length ? pens[pens.length - 1] : null;
  var prevP = pens.length > 1 ? pens[pens.length - 2] : null;
  var vL = lastP ? _volAvg(kl, lastP.start_idx, lastP.end_idx) : 0;
  var vP = prevP ? _volAvg(kl, prevP.start_idx, prevP.end_idx) : 0;

  var box = boxes.length ? boxes[boxes.length - 1] : null;
  var vBox = 0;
  if (box && pens[box.pen_start] && pens[box.pen_end]){
    vBox = _volAvg(kl, pens[box.pen_start].start_idx, pens[box.pen_end].end_idx);
  }

  var cands = d.buy_sell_candidates || [];
  var lastC = cands.length ? cands[cands.length - 1] : null;
  var cType = lastC ? String(lastC.type || "") : "";

  var tag = "量能平稳", color = "#5f6368", level = "neutral", txt = "";

  // ① 背驰段缩量：后段均量 / 前段同向均量
  var divInfo = d.divergence && d.divergence.signal && d.divergence.signal !== "无" && d.divergence.signal !== "力度观察";
  if (vP > 0 && vL > 0){
    var r1 = vL / vP;
    if (r1 < 0.85){
      tag = "缩量"; color = "#137333"; level = "confirm";
      txt = "末笔均量只有前一同向笔的 " + (r1 * 100).toFixed(0) + "%，量价同步衰减" +
            (divInfo ? "，与背驰方向一致，背驰成立度提高" : "（本级别暂无明确背驰，仅作观察）");
    } else if (r1 > 1.15){
      tag = "放量"; color = "#d93025"; level = "warn";
      txt = "末笔均量是前一同向笔的 " + (r1 * 100).toFixed(0) + "%，抛压/买盘仍在增强" +
            (divInfo ? "，与背驰信号矛盾，背驰存疑，别只凭面积缩小就抄" : "");
    } else {
      txt = "末笔与前一同向笔量能接近（" + (r1 * 100).toFixed(0) + "%），量能未给出额外确认";
    }
  }

  // ② 三买/三卖突破的量能（覆盖前面的结论，因为突破量能更关键）
  if (vBox > 0 && vL > 0 && (cType.indexOf("三买") >= 0 || cType.indexOf("三卖") >= 0)){
    var r2 = vL / vBox;
    var isBuy = cType.indexOf("三买") >= 0;
    if (r2 >= 1.3){
      tag = "放量突破"; color = isBuy ? "#137333" : "#d93025"; level = "confirm";
      txt = cType + " 的离开段均量是中枢内的 " + r2.toFixed(1) + " 倍，" +
            (isBuy ? "突破有量配合，不是无量假突破" : "下破有量，别接");
    } else if (r2 < 1.0){
      tag = "缩量突破"; color = "#b26a00"; level = "warn";
      txt = cType + " 的离开段均量只有中枢内的 " + r2.toFixed(1) + " 倍，缩量" +
            (isBuy ? "突破，假三买概率高，只宜轻仓或等回抽放量确认" : "下破，可能只是无量阴跌，反弹仍要减");
    }
  }

  // ③ 中枢内量能：短期缩量 = 蓄势，放量滞涨 = 派发
  if (vBox > 0 && !(cType.indexOf("三买") >= 0 || cType.indexOf("三卖") >= 0) && v5 / v20 < 0.75){
    if (level === "neutral"){
      tag = "缩量蓄势"; color = "#137333"; level = "info";
      txt = "近 5 根均量只有近 20 根的 " + ((v5 / v20) * 100).toFixed(0) + "%，中枢内缩量震荡，后面选择方向的概率在积累";
    }
  }

  d.volume_verdict = {
    tag: tag, color: color, level: level, txt: txt,
    v5: v5, v20: v20, vL: vL, vP: vP, vBox: vBox
  };
  return d;
}

function lvChart(d, klines, lvName){
  /* 每个级别的结构图：同一套 rvMiniChart，只换数据与级别名 */
  if (!klines || klines.length < 12) return "";
  return rvMiniChart({
    kl: klines, pivots: (d.pivots || []), pens: (d.pens || []),
    cands: (d.buy_sell_candidates || []),
    price: klines[klines.length - 1].close
  }, null, lvName);
}


/* v1.59.3 级别 → 观测周期换算。依据原文第35课原话：「所以才有了后面 1、5、15、30、60分钟，日、周、月、
   季、年的级别分类。在这种情况下，就可以不大严格地说，三个连续1分钟走势类型的重叠构成5分钟的中枢，
   三个连续5分钟走势类型的重叠构成15或30分钟的中枢等话。」
   所以：1→5 是原文明确；5→ 是「15 或 30」两可，这里给 primary + alt 两个候选，不硬钉死一个。
   30 之后原文序列里还有 60 才到日线，不能跳。序列末尾超出软件可查周期时直接说明。 */
/* v1.59.4 级别 → 观测周期。序列按原文递归链，不是所有可查周期都算一级：
   第 63 课「有了线段，就可以定义1分钟的中枢……按照递归的方法，可以逐步定义 5分钟、30分钟、日、周、月、
   季度、年 的中枢和走势类型」；第 33 课「用1分钟、5分钟、30分钟、日线、周线、月线、季线、年线等的级别安排」；
   第 102 课「一般来说，1、5、30 分钟三个级别的分解，就足以应付所有的走势，大资金可以考虑加上日级别」。
   三处一致：链上没有 15 和 60。15/60/120 只是同一层里更细的显微镜倍数，相邻倍数太小、
   K 线根数不够，递归出来的中枢不稳，所以不进链；当前图是它们时，就按「下一个更大的链上档」归位。
   权重用分钟数（日线按 A 股 4 小时 = 240 分钟），只为比较大小，不代表级别等于时间。 */
var CYCLE_CHAIN = [
  { name: "1分钟", w: 1 }, { name: "5分钟", w: 5 }, { name: "30分钟", w: 30 },
  { name: "日线", w: 240 }, { name: "周线", w: 1200 }, { name: "月线", w: 4800 },
  { name: "季线", w: 14400 }, { name: "年线", w: 57600 }
];
var CYCLE_W = { "1分钟": 1, "5分钟": 5, "15分钟": 15, "30分钟": 30, "60分钟": 60,
                "120分钟": 120, "日线": 240, "周线": 1200, "月线": 4800,
                "季线": 14400, "年线": 57600 };

/* v1.59.7：偏移可以为负——本引擎中枢是笔中枢，级别比本图低一级（-1）。
   off=0 就返回本图周期本身；off=-1 返回链上下一档更细的周期（日线 → 30分钟）。 */
function levelCycle(base, off) {
  off = off || 0;
  var w = CYCLE_W[base];
  if (!w) return null;                         // 周期不认识，不瞎猜
  var i = -1;
  for (var k = 0; k < CYCLE_CHAIN.length; k++) {
    if (CYCLE_CHAIN[k].name === base) { i = k; break; }
  }
  if (i < 0) {                                 // 细分周期（15/60/120）：归位到不大于它的最大链上档
    for (var k2 = CYCLE_CHAIN.length - 1; k2 >= 0; k2--) {
      if (CYCLE_CHAIN[k2].w <= w) { i = k2; break; }
    }
  }
  if (i < 0) return null;
  var onChain = (CYCLE_CHAIN[i].name === base);
  if (off === 0) return { base: base, offset: 0, beyond: false, primary: base };
  if (off === -1 && !onChain) return { base: base, offset: 0, beyond: false, primary: base };
  var j = i + off;
  if (j < 0 || j >= CYCLE_CHAIN.length) {
    return { base: base, offset: off, primary: null, beyond: true };
  }
  return { base: base, offset: off, beyond: false, primary: CYCLE_CHAIN[j].name };
}

// v1.59.2 中枢级别：延伸 ≥9 段的中枢按原文是「级别升上去了」，不是「原级别里变宽」
// 这里只做两件事——标出级别偏移、给出次级别递归透视。不提供「拆成多个同级别中枢」：
// 拆出来的两段震荡区间必然互相重叠，按原文延续定理二又要合并回更高级别中枢，等于白拆。
function fmt2p(x){ return (typeof x === "number" && isFinite(x)) ? x.toFixed(2) : "—"; }
/* v1.59.8 中枢口径切换：段中枢（线段构成 = 原文口径，本级）与笔中枢（3 笔构成 = 近似，低一级）
   并列，由用户选择显示哪一套。切换只影响显示与图上中枢框，不参与买卖点/背驰计算。 */
var PIVOT_VIEW_KEY = "chantheory_pivot_view";
/* v1.60.0 计算口径开关：显示口径只管看哪一套，计算口径决定买卖点/背驰/结构吃哪一套。
   默认段中枢（原文「本级别中枢 = 线段构成」）；用户可手动切成笔中枢做对照，切换后立即重算。 */
/* v1.60.185 线段主口径：原文 65/67 课特征序列分型定段为默认；并集只作对照。
   页面启动即注入，引擎 analyze() 读这个全局。 */
var SEG_MODE_KEY = "chantheory_seg_mode";
window.__CHAN_SEG_MODE = "original";
function segMode(){
  var v = "original";
  try {
    var s0 = window.localStorage.getItem(SEG_MODE_KEY);
    if (s0 === "original" || s0 === "union") v = s0;
  } catch (e) { __diag(e, "silent"); }
  window.__CHAN_SEG_MODE = v;
  return v;
}
function segModeSet(v){
  if (v !== "original" && v !== "union") return;
  try { window.localStorage.setItem(SEG_MODE_KEY, v); } catch (e) { __diag(e, "silent"); }
  window.__CHAN_SEG_MODE = v;
  if (typeof window.__lastRun === "function") {
    try { window.__lastRun(); return; } catch (e) { console.error("seg mode rerun", e); }
  }
  if (window.__lastRender && typeof window.__lastRender.replay === "function") {
    try { window.__lastRender.replay(); return; } catch (e) { console.error("seg mode replay", e); }
  }
}
var PIVOT_MODE_KEY = "chantheory_pivot_mode";
function pivotMode(){
  var v = "seg";
  try {
    var s = window.localStorage.getItem(PIVOT_MODE_KEY);
    if (s === "pen" || s === "seg") v = s;
  } catch (e) { __diag(e, "silent"); }
  window.__CHAN_PIVOT_MODE = v;   // 引擎 analyze() 读这个全局，避免引擎自己碰 localStorage
  return v;
}
function pivotModeSet(v){
  if (v !== "pen" && v !== "seg") return;
  try { window.localStorage.setItem(PIVOT_MODE_KEY, v); } catch (e) { __diag(e, "silent"); }
  window.__CHAN_PIVOT_MODE = v;
  /* 买卖点/背驰必须重算，不能只重绘：优先用最近一次的原始输入重跑，退而只重绘 */
  if (typeof window.__lastRun === "function") {
    try { window.__lastRun(); return; } catch (e) { console.error("pivot mode rerun", e); }
  }
  if (window.__lastRender && typeof window.__lastRender.replay === "function") {
    try { window.__lastRender.replay(); return; } catch (e) { console.error("pivot mode replay", e); }
  }
  Object.keys(__pivD).forEach(function(uid){
    var el = document.getElementById(uid);
    if (el) el.innerHTML = pivotLevelBlockHtml(__pivD[uid]);
  });
}
/* v1.60.176 级别主口径开关：递归（原文 L5486-5488）与笔数折算（3/9/27 工程近似）并列。
   只切「标签与回试级别」按哪套算，不改中枢数量、不改买卖点算法本身。 */
var LEVEL_STD_KEY = "chantheory_level_std";
function levelStd(){
  var v = "recursion";
  try {
    var s2 = window.localStorage.getItem(LEVEL_STD_KEY);
    if (s2 === "recursion" || s2 === "offset") v = s2;
  } catch (e) { __diag(e, "silent"); }
  window.__CHAN_LEVEL_STD = v;   // 引擎 analyze() 读这个全局，默认 recursion（原文）
  return v;
}
/* v1.60.177 买卖点主口径开关：原文位置判（L2320/第17课/L3056）与工程门槛集（60% 回抽 + divWeak）。
   只切「页面按哪套列点」，不改引擎算出来的任何候选本身。 */
var POINT_STD_KEY = "chantheory_point_std";
function pointStd(){
  var v = "original";
  try {
    var s3 = window.localStorage.getItem(POINT_STD_KEY);
    if (s3 === "original" || s3 === "engineering") v = s3;
  } catch (e) { __diag(e, "silent"); }
  window.__CHAN_POINT_STD = v;
  return v;
}
function pointStdSet(v){
  if (v !== "original" && v !== "engineering") return;
  try { window.localStorage.setItem(POINT_STD_KEY, v); } catch (e) { __diag(e, "silent"); }
  window.__CHAN_POINT_STD = v;
  if (typeof window.__lastRun === "function") {
    try { window.__lastRun(); return; } catch (e) { console.error("point std rerun", e); }
  }
  if (window.__lastRender && typeof window.__lastRender.replay === "function") {
    try { window.__lastRender.replay(); return; } catch (e) { console.error("point std replay", e); }
  }
}
function levelStdSet(v){
  if (v !== "recursion" && v !== "offset") return;
  try { window.localStorage.setItem(LEVEL_STD_KEY, v); } catch (e) { __diag(e, "silent"); }
  window.__CHAN_LEVEL_STD = v;
  if (typeof window.__lastRun === "function") {
    try { window.__lastRun(); return; } catch (e) { console.error("level std rerun", e); }
  }
  if (window.__lastRender && typeof window.__lastRender.replay === "function") {
    try { window.__lastRender.replay(); return; } catch (e) { console.error("level std replay", e); }
  }
  Object.keys(__pivD).forEach(function(uid){
    var el = document.getElementById(uid);
    if (el) el.innerHTML = pivotLevelBlockHtml(__pivD[uid]);
  });
}
var __pivSeq = 0, __pivD = {};
function pivotView(){
  try {
    var v = window.localStorage.getItem(PIVOT_VIEW_KEY);
    if (v === "pen" || v === "seg" || v === "both") return v;
  } catch (e) { __diag(e, "silent"); }
  return "pen";
}
function pivotViewSet(v){
  try { window.localStorage.setItem(PIVOT_VIEW_KEY, v); } catch (e) { __diag(e, "silent"); }
  if (window.__lastRender && typeof window.__lastRender.replay === "function") {
    try { window.__lastRender.replay(); return; } catch (e) { console.error("pivot view replay", e); }
  }
  Object.keys(__pivD).forEach(function(uid){
    var el = document.getElementById(uid);
    if (el) el.innerHTML = pivotLevelBlockHtml(__pivD[uid]);
  });
}
function pivKindTag(kind){
  var isSeg = (kind === "seg");
  return '<span style="display:inline-block;font-size:10px;line-height:16px;padding:0 5px;border-radius:3px;margin-right:5px;'
    + 'background:' + (isSeg ? "#e8f0fe" : "#fff3e0") + ';color:' + (isSeg ? "#1a56a0" : "#b26a00") + '">'
    + (isSeg ? "段中枢" : "笔中枢") + '</span>';
}
function pivViewBar(){
  var cur = pivotView();
  var opts = [["pen", "笔中枢"], ["seg", "段中枢"], ["both", "都显示"]];
  var h = '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:6px 0 5px;font-size:11px">'
    + '<span style="color:#777">显示口径</span>';
  opts.forEach(function(o){
    var on = (cur === o[0]);
    h += '<button onclick="pivotViewSet(\'' + o[0] + '\')" style="font-size:11px;padding:3px 10px;border-radius:12px;'
      + 'border:1px solid ' + (on ? "#1a73e8" : "#d0d0d0") + ';background:' + (on ? "#e8f0fe" : "#fff")
      + ';color:' + (on ? "#1a56a0" : "#555") + '">' + o[1] + '</button>';
  });
  h += '<span style="color:#999">'
    + (cur === "seg" ? "线段为构成单位（原文口径），本级 = 本图级别"
      : cur === "pen" ? "3 笔为构成单位，级别比本图低一级"
      : "两套并列对照") + '</span></div>';
  /* v1.60.0 计算口径开关 */
  var pm = pivotMode();
  var popts = [["seg", "段中枢"], ["pen", "笔中枢"]];
  h += '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 4px;font-size:11px">'
    + '<span style="color:#777">计算口径</span>';
  popts.forEach(function(o){
    var on = (pm === o[0]);
    h += '<button onclick="pivotModeSet(\'' + o[0] + '\')" style="font-size:11px;padding:3px 10px;border-radius:12px;'
      + 'border:1px solid ' + (on ? "#137333" : "#d0d0d0") + ';background:' + (on ? "#e6f4ea" : "#fff")
      + ';color:' + (on ? "#0b6b38" : "#555") + '">' + o[1] + '</button>';
  });
  h += '<span style="color:#999">买卖点/背驰/结构按这套算</span></div>';
  /* v1.60.185 线段口径开关：原文特征序列 / 并集对照 */
  var sm = segMode();
  var segopts = [["original", "特征序列（原文）"], ["union", "并集（对照）"]];
  h += '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 4px;font-size:11px">'
    + '<span style="color:#777">线段口径</span>';
  segopts.forEach(function(o){
    var on = (sm === o[0]);
    h += '<button onclick="segModeSet(\'' + o[0] + '\')" style="font-size:11px;padding:3px 10px;border-radius:12px;'
      + 'border:1px solid ' + (on ? "#b26a00" : "#d0d0d0") + ';background:' + (on ? "#fff3e0" : "#fff")
      + ';color:' + (on ? "#8a4b00" : "#555") + '">' + o[1] + '</button>';
  });
  h += '<span style="color:' + (sm === "original" ? "#8a4b00" : "#b3261e") + '">'
    + (sm === "original"
      ? "当前：按 65/67 课特征序列分型定段（原文口径）；笔破坏并集只作对照"
      : "当前：笔破坏 or 特征序列取较早者（并集，比原文宽，只作对照）")
    + '</span></div>';
  /* v1.60.176 级别主口径开关 */
  var ls = levelStd();
  var lopts = [["recursion", "递归（原文）"], ["offset", "笔数折算（工程）"]];
  h += '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 6px;font-size:11px">'
    + '<span style="color:#777">级别主口径</span>';
  lopts.forEach(function(o){
    var on = (ls === o[0]);
    h += '<button onclick="levelStdSet(\'' + o[0] + '\')" style="font-size:11px;padding:3px 10px;border-radius:12px;'
      + 'border:1px solid ' + (on ? "#7b1fa2" : "#d0d0d0") + ';background:' + (on ? "#f3e5f5" : "#fff")
      + ';color:' + (on ? "#5b1580" : "#555") + '">' + o[1] + '</button>';
  });
  h += '<span style="color:' + (ls === "recursion" ? "#5b1580" : "#b26a00") + '">'
    + (ls === "recursion"
      ? "当前：递归级别（原文第 5486–5488 行 / 第 7202–7206 行）——在中枢标签里写「第几层递归中枢内」"
      : "当前：笔数折算（工程近似 3/9/27 段）——只按段数换算，不看递归层级")
    + '</span></div>';
  /* v1.60.177 买卖点主口径开关 */
  var ps2 = pointStd();
  var sopts = [["original", "原文口径（位置判）"], ["engineering", "工程门槛集"]];
  h += '<div style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;margin:0 0 6px;font-size:11px">'
    + '<span style="color:#777">买卖点主口径</span>';
  sopts.forEach(function(o){
    var on = (ps2 === o[0]);
    h += '<button onclick="pointStdSet(\'' + o[0] + '\')" style="font-size:11px;padding:3px 10px;border-radius:12px;'
      + 'border:1px solid ' + (on ? "#0b6b38" : "#d0d0d0") + ';background:' + (on ? "#e6f4ea" : "#fff")
      + ';color:' + (on ? "#0b6b38" : "#555") + '">' + o[1] + '</button>';
  });
  h += '<span style="color:' + (ps2 === "original" ? "#0b6b38" : "#b26a00") + '">'
    + (ps2 === "original"
      ? "当前：原文口径（按位置判，一买=趋势背驰 / 二买=回调不破低点 / 三买=反抽不重回中枢）"
      : "当前：工程门槛集（60% 回抽 + divWeak），只作对照，不等于原文定义")
    + '</span></div>';
  return h;
}







/* v1.60.101（真实前视 537 时点·20 根）：前面几层只数「结论出现几次」，没数「结论对不对」。
   把三条结论的真实表现直接印在结论下面——样本小、方向优势弱，就得自己说出来，
   否则「三买不成立·抛出」会被当成必跌信号，「继续持有·等三买」会被当成统计支持的持有。 */
/* v1.60.102 结论有效性的双口径实测表（真实数据 · 2026-11-26 · 541 时点可测 A / 558 可测 B）
   口径A：结论之后固定 20 根（工程值，原文没给窗口）
   口径B：到「结构改变」为止——后续首个 dir 或 status 与之不同的时点（跨度中位 120 根）
   顺向定义：long+exit → 价格跌；long+hold → 价格涨；short 侧原文无离场版本 → 只按「假设照抄镜像卖出」测算，
   这不是本系统的结论，只是用来检验 v1.60.86 那个裁断。 */
const EXIT_EVIDENCE = {
  base: { nA:541, mA:-1.53, upA:43, nB:558, mB:-9.93, upB:36, barsMedB:120 },
  rules: { min_n:10, strong_pp:3, noise_pp:2 },
  groups: [
    { key:'third_buy_failed', dir:'long', claim:'exit', label:'三买不成立·抛出', nA:19, mA:-0.92, upA:47, nB:19, mB:2.93, upB:63 },
    { key:'await_third_buy', dir:'long', claim:'hold', label:'继续持有·等三买', nA:1, mA:-18.8, upA:0, nB:1, mB:-18.8, upB:0 },
    { key:'mirror_no_source', dir:'short', claim:'hypo_exit', label:'空头结构破位（原文无离场版本）', nA:29, mA:1.39, upA:52, nB:29, mB:-12.93, upB:31 }
  ]
};
function exitEvidenceTier(g, base, rules){
  if (!g) return null;
  base = base || EXIT_EVIDENCE.base; rules = rules || EXIT_EVIDENCE.rules;
  const sgn = g.claim === 'hold' ? 1 : -1;
  const eA = sgn > 0 ? (g.mA - base.mA) : (base.mA - g.mA);
  const eB = sgn > 0 ? (g.mB - base.mB) : (base.mB - g.mB);
  const r2 = (x) => Math.round(x * 100) / 100;
  let tier = 'noise';
  if (Math.min(g.nA, g.nB) < rules.min_n) tier = 'thin';
  else if ((eA > 0) !== (eB > 0) && Math.min(Math.abs(eA), Math.abs(eB)) >= rules.noise_pp) tier = 'flip';
  else if (Math.min(Math.abs(eA), Math.abs(eB)) >= rules.strong_pp) tier = (eA + eB) < 0 ? 'reverse' : 'own';
  else if (Math.max(Math.abs(eA), Math.abs(eB)) >= rules.strong_pp) tier = 'oneway';
  return { tier: tier, edgeA: r2(eA), edgeB: r2(eB) };
}
function exitStatLine(e){
  if (!e) return '';
  const key = e.exit_reason === 'third_buy_failed' ? 'third_buy_failed'
    : (e.hold_reason === 'await_third_buy' ? 'await_third_buy'
      : (e.hold_reason === 'mirror_no_source' ? 'mirror_no_source' : ''));
  if (!key) return '';
  const g = EXIT_EVIDENCE.groups.filter(x => x.key === key)[0];
  if (!g) return '';
  const t = exitEvidenceTier(g, null, null);
  const b = EXIT_EVIDENCE.base;
  const nm = t.tier;
  let verdict = '';
  if (nm === 'thin') {
    verdict = '样本不足（n=' + Math.min(g.nA, g.nB) + '）→ <b>不能当依据</b>：这条只是原文口径，没有任何真实样本支持它。';
  } else if (nm === 'flip') {
    verdict = '<b>口径矛盾</b>：两个都合理的尺度给出相反答案（A ' + t.edgeA + 'pp / B ' + t.edgeB + 'pp），'
      + '→ <b>不构成证据</b>，不能拿其中一个口径去支持任何一个方向。';
  } else if (nm === 'reverse') {
    verdict = '<b>实测反向</b>：两档口径都比基准差（A ' + t.edgeA + 'pp / B ' + t.edgeB + 'pp）→ <b>不可作为方向依据</b>。';
  } else if (nm === 'own') {
    verdict = '实测同向：两档口径都优于基准（A +' + t.edgeA + 'pp / B +' + t.edgeB + 'pp）。';
  } else if (nm === 'oneway') {
    const strong = Math.abs(t.edgeA) >= Math.abs(t.edgeB) ? t.edgeA : t.edgeB;
    verdict = (strong < 0 ? '<b>实测反向</b>' : '实测同向')
      + '（仅一档口径成立）A ' + t.edgeA + 'pp / B ' + t.edgeB + 'pp —— 另一档未显形（'
      + (strong === t.edgeA ? t.edgeB : t.edgeA) + 'pp 属噪声），'
      + (strong < 0 ? '而这一档的<b>方向是反的</b>：不能当卖出依据。' : '强度有限。');
  } else {
    verdict = '噪声级：与基准无可辨差异（A ' + t.edgeA + 'pp / B ' + t.edgeB + 'pp）。';
  }
  return '<br><span style="color:#999;font-size:11px">真实双口径实测（' + b.nA + '/' + b.nB + ' 时点）· ' + g.label + ' ·'
    + 'A 口径其后 20 根：' + g.nA + ' 例 中位 ' + g.mA + '%、涨 ' + g.upA + '%'
    + '　‖　B 口径到结构改变（跨度中位 ' + b.barsMedB + ' 根）：' + g.nB + ' 例 中位 ' + g.mB + '%、涨 ' + g.upB + '%'
    + '<br>判定：' + verdict + '</span>';
}

/* v1.60.104：把「反弹第一波次级别背驰」这个 0 例结论摊开说——成立 / 未成立 / 不可比 / 无候选。
   旧版只有一句「观察级」，与「力度差一点点」读起来一样；实测 45 个阶段 1/2 反弹笔里 29 个其实是
   进入段在同一侧根本没有柱面积（area_b=0），这条判据在那里没有可比数据，不是「差一点」。 */
function waveDivLine(w){
  if (!w || w.status === 'no_pen') return '';
  const st = w.status;
  const col = st === 'confirmed' ? '#b3261e' : (st === 'incomparable' ? '#7a5c00' : '#5f6368');
  /* v1.60.105：把「用的是哪一层证据」写出来——次级别真用上了就标次级别，用不上就写明为什么退回本级别近似。
     否则读者看到「不可比」会以为是行情结论，其实可能只是 30 分钟数据没覆盖到这一波。 */
  let basisNote = '';
  if (w.basis === 'lower') basisNote = '<span style="color:#0b5cad">（按次级别 ' + esc(w.lower_level || '') + ' 走势类型判：' + (w.lower_pens || 0) + ' 笔 / ' + (w.lower_trend_pivots || 0) + ' 中枢）</span>';
  else if (w.basis_reason === 'lower_not_covered') basisNote = '<span style="color:#7a5c00">（次级别数据没覆盖到这一波，退回本级别笔近似）</span>';
  else if (w.basis_reason === 'lower_no_trend') basisNote = '<span style="color:#7a5c00">（次级别窗内只有 ' + (w.lower_pens || 0) + ' 笔 / ' + (w.lower_trend_pivots || 0) + ' 个中枢，没走出走势类型，退回本级别笔近似）</span>';
  else if (w.basis_reason === 'lower_no_cand') basisNote = '<span style="color:#7a5c00">（次级别窗内有走势类型但没有候选，退回本级别笔近似）</span>';
  else if (w.basis_reason === 'lower_no_pens') basisNote = '<span style="color:#7a5c00">（次级别没分析出笔，退回本级别笔近似）</span>';
  else if (w.basis_reason === 'lower_no_window') basisNote = '<span style="color:#7a5c00">（反弹笔缺起止日期，退回本级别笔近似）</span>';
  let t;
  if (st === 'confirmed') {
    t = '反弹第一波次级别背驰：<b>成立</b>（面积比 ' + (w.area_ratio === null ? '—' : w.area_ratio)
      + '，两段同侧可比的 ' + w.cands + ' 个候选全部通过力度/离开/同侧门）';
  } else if (st === 'incomparable') {
    t = '反弹第一波次级别背驰：<b>不可比</b>（' + (w.side === 'b' ? '进入段' : '反弹段')
      + '在 0 轴该侧没有柱面积，area=0）——这不是「力度不弱」，是这条判据在这里没有可比数据，'
      + '不能拿它当「没背驰」的结论';
  } else if (st === 'watch') {
    const bad = [];
    if (w.area_ratio !== null && w.area_ratio >= 1) bad.push('面积比 ' + w.area_ratio + ' ≥ 1（要 < 1 才算缩）');
    if (w.move_ratio !== null && w.move_ratio > 1.05) bad.push('幅度比 ' + w.move_ratio + ' > 1.05');
    if (w.new_extreme === false) bad.push('未创新极值（反弹 ' + (w.move_c === null ? '—' : w.move_c) + ' 未超前段 ' + (w.move_b === null ? '—' : w.move_b) + '）');
    if (w.dif_confirm === false) bad.push('DIF 未确认（后段极值未缩）');
    if (w.zero_retrace === false) bad.push('黄白线未回抽零轴');
    if (w.leaving === false) bad.push('反弹段未离开中枢');
    t = '反弹第一波次级别背驰：<b>未成立</b>（可比，卡在：' + (bad.length ? bad.join('；') : '力度门未过') + '）';
  } else {
    t = '反弹第一波次级别背驰：<b>无候选</b>（反弹笔前面没有同向段可比：笔数不足或两段之间没有中枢）';
  }
  if (basisNote) t = basisNote + t;
  return '<br><span style="color:' + col + ';font-size:11px">' + t + '</span>';
}

/* v1.60.28 第 29 课抄底第三步：次级别向上走势盘整背驰就出掉 */


/* v1.60.26 第 29 课抄底第二步：反弹回试确认 */
/* v1.60.100（真实数据 572 时点）：rebound_retest 为空时整块**直接消失**，占 300 例（52%）。
   用户看到的是「这一节没了」，会把三种完全不同的情况读成同一件事：数据不足 / 结构里没中枢 / 真的没有背驰。
   实测归因：237 例「本段无成立背驰」（正常，不是判不出）、47 例「笔 < 2」（数据不足）、16 例「无中枢」（结构未成）。
   必须分开说，否则用户会以为功能坏了。 */



/* v1.60.113：数据口径自检。v2.38 定了「跨源禁止拼接」，但规则得有人执行：
   这里把「这段 K 线有多少处可疑大变动、单序列判不判得了接缝」直接摆出来，
   而不是让读者以为分析结论天然干净。 */

/* v1.60.112：次级别数据的窗口与覆盖率。分钟数据深度被免费源卡在约 1023 根（≈6 个月），
   而日线常常有 1000~2400 根；把「多少根日线落在分钟窗口内」直接写出来，
   才不会把窗口外的 no_lower 读成引擎缺功能。 */

/* v1.60.25 第 29 课抄底口径：超跌度（离最后中枢 DD 的幅度） */


/* v1.60.24 第 29 课 背驰-转折定理：背驰后的三种演化 */




// v357.0 课程判据卡片：有效击穿（连续3根收盘+顺势K）与分型质量分（基准30，>50可操作）
// 数据来自 chan.js 的 course_marks；未开启时返回空串，页面不受影响。
// v357.0b 修复：卡片原先只挂在 renderResult（单级别）一条路径上，而默认是
// 日线→30分钟→5分钟 三级联立（走 renderLinked），用户按默认操作根本看不到卡片。
// 现在拆成 body / 单级别 / 多级别 三个出口，三个渲染入口全部接入。
var COURSE_NOTE = '<div class="d" style="font-size:11px;color:#777;margin-top:4px">口径：有效击穿 = 连续 3 根原始K收盘站稳 + 顺势K（终结下跌用阳线、终结上涨用阴线）；线段终结 = 本笔不创新极值 且 下一笔反向有效击穿；'
  + '分型 = 基准 30 分，&gt;50 才考虑操作。讲义未指定处（1/2 价取高低均值、背离用 MACD 面积递减近似）见「课程判据」附录第 9 节。</div>';

function courseCardBody(d){
  const cm = d.course_marks;
  if (!cm || !cm.terminal_3bars) return '';
  const ts = cm.terminal_3bars.summary, fs = cm.fractal_scores.summary;
  let h = '<div class="stat-grid">';
  h += '<div class="stat"><b>' + ts.breaks_confirmed + '</b><span>有效击穿</span></div>';
  h += '<div class="stat"><b>' + ts.terminals + '</b><span>线段终结</span></div>';
  h += '<div class="stat"><b>' + fs.distribution.gt50 + '</b><span>分型&gt;50分</span></div>';
  h += '</div>';
  const lb = ts.last_break;
  if (lb && lb.break){
    const b = lb.break;
    const isDownEnd = (lb.dir === 'down');   // 笔方向 = 被终结的走势方向
    h += '<div class="cand ' + (isDownEnd ? 'buy' : 'sell') + '">';
    h += '<span class="tag">最近一次' + (isDownEnd ? '下跌终结确认' : '上涨终结确认') + '</span>';
    h += '<span class="price">' + lb.rev_ref + ' → ' + lb.end_price + '</span>';
    let why;
    if (b.confirmed) {
      why = '紧接的下一笔连续 3 根收盘站稳并' + (isDownEnd ? '收阳' : '收阴') + '，确认于 ' + esc(vdShort(b.confirm_date));
    } else if (b.reason === 'bars_less_than_3') {
      why = '仅 ' + b.bars + ' 根达标，数据不够 3 根';
    } else if (b.reason === 'no_dir_bar') {
      why = '3 根收盘站稳，但没有' + (isDownEnd ? '阳线' : '阴线') + '发力';
    } else {
      why = '下一笔内未击穿左侧临近' + (isDownEnd ? '高点' : '低点');
    }
    h += '<div style="margin-top:2px">' + why + '</div>';
    h += '<div style="font-size:10px;color:#999">笔#' + lb.pen_idx + ' · 线段终结=' + (lb.terminal ? '是' : '否') + '</div>';
    h += '</div>';
  }
  const lo = fs.last_operable;
  if (lo){
    h += '<div class="cand"><span class="tag">最近可操作分型</span><span class="price">' + lo.score + ' 分</span>';
    h += '<div style="margin-top:2px">' + esc(vdShort(lo.date)) + ' · ' + (lo.type === 'top' ? '顶' : '底')
      + ' · ' + esc((lo.reasons || []).join('；') || '—') + '</div></div>';
  }
  return h;
}



// 多级别（2~8 级）共用一个卡片，按级别分行，避免每级各挂一张把页面拉得过长
function courseCardLevels(items){
  const parts = (items || []).map(function(x){
    if (!x || !x.res || !x.res.course_marks || !x.res.course_marks.terminal_3bars) return '';
    return '<div style="margin-bottom:10px;padding-bottom:8px;border-bottom:1px dashed #e8eaed">'
      + '<div style="font-size:12px;font-weight:700;color:#c62828;margin-bottom:4px">' + esc(x.lv) + '</div>'
      + courseCardBody(x.res) + '</div>';
  }).filter(Boolean);
  if (!parts.length) return '';
  return '<div class="card"><h2>课程判据（分级 · 有效击穿 / 线段终结 / 分型打分）</h2>'
    + parts.join('') + COURSE_NOTE + '</div>';
}

var APP_VERSION = "1.60.371";
var APP_VC = 555;
/* ================= v1.59.0 子 Agent 报告（主 Agent 校验用） =================
   设计：主 Agent（对话里的我） ↔ 子 Agent（本 App）。
   App 的职责是「如实交出算的过程和结果」，主 Agent 的职责是「用独立实现复算并比对」。
   分析页：报告带原始 K 线 + 包含处理序列 + 全部笔/段/中枢/买卖点，能逐项复算。
   复盘页：报告带盘面输入 + 情景概率 + 方向三档 + 阈值，可校验概率与分档自洽。
   选股页：报告带板块榜 + 每只候选的涨幅/理由/建议点位，可校验筛选规则与点位逻辑。
   字段统一 snake_case，与 tools\verify_subagent.py 一一对应。 */
var SUBAGENT = (function(){
  var LV_EN = { "日线":"day", "周线":"week", "月线":"month", "季线":"quarter", "年线":"year", "120分钟":"m120",
                "60分钟":"m60", "30分钟":"m30", "15分钟":"m15", "5分钟":"m5", "1分钟":"m1" };
  var SLOTS = {};   // mode → 最近一次报告
  var NAME  = { analysis: "分析", review: "复盘", select: "选股扫描" };

  function r3(x){ return (typeof x === "number" && isFinite(x)) ? Math.round(x * 1000) / 1000 : null; }
  function r0(x){ return (typeof x === "number" && isFinite(x)) ? Math.round(x) : 0; }
  function lvEn(lv){ return LV_EN[lv] || String(lv || "lv"); }
  /* 分钟级 K 线的日期带时分，截到 10 位会把同一天几十根压成同一个时间戳，
     主 Agent 那边排序/去重后结构立刻错乱——和当年 emCsv 那个 bug 是同一个坑。 */
  function barDate(x){
    var s = String(x || "");
    return s.length > 10 ? s.slice(0, 16) : s.slice(0, 10);
  }
  function djb2(s){
    var h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) & 0xffffffff;
    /* 必须补足 8 位：djb2 高位可能为 0，toString(16) 只给 7 位，与 Python 侧 zfill(8) 对不上。 */
    return ("0000000" + (h >>> 0).toString(16).toUpperCase()).slice(-8);
  }
  function fpStr(parts){ return djb2(parts.join("|")); }
  function appMeta(){
    return { name: "Chan-Theory", version: APP_VERSION, version_code: APP_VC,
             platform: NATIVE.platform, engine: "chan.js/analyze" };
  }
  function today(){
    var d = new Date();
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }

  /* ---------------- ① 分析报告 ---------------- */
  function buildAnalysis(d, klines, meta){
    meta = meta || {};
    var m = (d && d.meta) || {};
    var pens = (d && d.pens) || [];
    var seg = (d && d.segments) || [];
    var piv = (d && d.pivots) || [];
    var cm = (d && d.course_marks) || null;
    /* 包含处理后的序列必须一起交出去：笔端点是否真的落在极值上，只能在这个序列上查，
       原始 bars 有包含关系，直接用会比出假错。同一次分析里重算一遍包含处理代价是毫秒级。 */
    var proArr = [];
    try { proArr = mergeInclusionWithMap(klines || []).pro || []; } catch (e) { proArr = []; }
    var rep = {
      protocol: "CHAN_SUBAGENT_V1",
      mode: "analysis",
      generated_at: new Date().toISOString(),
      app: appMeta(),
      stock: { code: meta.code || "", name: meta.stock || "", level: meta.level || "" },
      params: { min_gap: m.min_gap || 3, macd_ratio: 0.7, extend_segments: 9, course_marks: !!cm,
                klines_requested: (typeof klineReqN === "function" ? klineReqN() : null) },
      bars: (klines || []).map(function(k){
        return [ barDate(k.date), r3(k.open), r3(k.high), r3(k.low), r3(k.close), Math.round(k.volume || 0) ];
      }),
      processed: proArr.map(function(k, i){ return [ i, barDate(k.date), r3(k.high), r3(k.low) ]; }),
      engine: {
        kline_count: m.kline_count || (klines || []).length,
        processed_count: m.processed_count || 0,
        range: m.range || null,
        last_close: r3(m.last_close),
        counts: { pens: pens.length, segments: seg.length, pivots: piv.length,
                  pivots_seg: ((d && d.pivots_seg) || []).length,
                  candidates: ((d && d.buy_sell_candidates) || []).length },
        pens: pens.map(function(p){
          return { start_idx: p.start_idx, end_idx: p.end_idx,
                   raw_start_idx: (p.raw_start_idx === undefined ? null : p.raw_start_idx),
                   raw_end_idx: (p.raw_end_idx === undefined ? null : p.raw_end_idx),
                   dir: p.dir,
                   start_price: r3(p.start_price), end_price: r3(p.end_price),
                   start_date: p.start_date, end_date: p.end_date,
                   high: r3(p.high), low: r3(p.low) };
        }),
        /* 段的索引是「笔序号」（start_pen/end_pen），不是 pro 下标，别搞混 */
        segments: seg.map(function(s){
          return { start_pen: s.start_pen, end_pen: s.end_pen, dir: s.dir,
                   start_date: s.start_date, end_date: s.end_date,
                   high: r3(s.high), low: r3(s.low) };
        }),
        /* v1.59.2：中枢带升级标记与次级别递归摘要。只带摘要不带全部子中枢明细，
           否则报告体积翻几倍；要看根因时页面里点开就能看完整层。 */
        pivots: piv.map(function(z){
          var nx = z.nested || null;
          return { pen_start: z.pen_start, pen_end: z.pen_end,
                   ZD: r3(z.ZD), ZG: r3(z.ZG), GG: r3(z.GG), DD: r3(z.DD), count: z.count,
                   upgraded: z.upgraded === true,
                   level_offset: (z.level_offset === undefined || z.level_offset === null ? null : z.level_offset),
                   /* v1.59.6：并列给出「按线段」的保守档位。笔比线段小一级，按笔容易升得快，
                      两个口径差一级时以低的那个为准，别拿高估的级别去做跨级别判断。 */
                   seg_span: (z.seg_span === undefined ? null : z.seg_span),
                   level_offset_seg: (z.level_offset_seg === undefined ? null : z.level_offset_seg),
                   nested: nx ? { seg_count: nx.seg_count, steps: nx.steps, depth: nx.depth,
                     chain: nx.chain.map(function(c){
                       return { level: c.level, count: c.count,
                                ZD: r3(c.ZD), ZG: r3(c.ZG), GG: r3(c.GG), DD: r3(c.DD),
                                merged: c.merged === true };
                     }) } : null };
        }),
        /* v1.59.9 主口径：买卖点/背驰/结构按这一套算。pivot_fallback=true 表示段中枢为空、
           已回退笔中枢（线段不足 3 段时会发生）。pivots_main 只带判据需要的最少字段。 */
        pivot_mode: ((d && d.pivot_mode) || "seg"),
        pivot_fallback: (d && d.pivot_fallback === true),
        /* v1.60.1：这个结论的底子厚不厚，写进报告，别人不必回看页面 */
        pivot_note: ((d && d.pivot_note) || ""),
        pivots_main: ((d && d.pivots_main) || []).map(function(z){
          return { kind: (z.kind || "pen"), pen_start: z.pen_start, pen_end: z.pen_end,
                   ZD: r3(z.ZD), ZG: r3(z.ZG), count: z.count,
                   level_offset: (z.level_offset === undefined || z.level_offset === null ? null : z.level_offset) };
        }),
        /* v1.59.8：段中枢（线段为构成单位，原文口径）。与笔中枢并列交出，供主 Agent 复算对照。 */
        pivots_seg: ((d && d.pivots_seg) || []).map(function(z){
          return { seg_start: z.seg_start, seg_end: z.seg_end,
                   pen_start: z.pen_start, pen_end: z.pen_end,
                   start_date: z.start_date, end_date: z.end_date,
                   ZD: r3(z.ZD), ZG: r3(z.ZG), GG: r3(z.GG), DD: r3(z.DD), count: z.count,
                   upgraded: z.upgraded === true,
                   level_offset: (z.level_offset === undefined || z.level_offset === null ? null : z.level_offset) };
        }),
        divergence: (d && d.divergence) || null,
        /* v1.60.183：只拿一条 divergence 会把最新的那条挤掉（2026-11-19 的顶背驰就看不见），
           这里给最近 3 条「不同日期」的原文口径背驰对，cond_a / cond_b 分开标，别合并成一个布尔。
           divergence_original.pairs 是按 c_pen 从新到旧排的，从头取才是最新的。 */
        divergence_recent: (function(){
          var ps = ((d && d.divergence_original && d.divergence_original.pairs) || []);
          var seen = {}, out = [];
          for (var i = 0; i < ps.length && out.length < 3; i++) {
            var x = ps[i];
            if (!x || !x.signal) continue;
            var k = x.type + "|" + String(x.date || "").slice(0, 10);
            if (seen[k]) continue; seen[k] = 1;
            out.push({ type: x.type, date: x.date || null, price: r3(x.price), signal: x.signal,
                       scope: x.scope || "", grade: x.grade || "",
                       cond_a_zero_dif: x.cond_a_zero_dif === true,
                       cond_b_area_smaller: x.cond_b_area_smaller === true,
                       dif_confirm: x.dif_confirm === true,
                       zero_cross_pen: (x.zero_cross_pen === undefined ? null : x.zero_cross_pen),
                       b_pen: (x.b_pen === undefined ? null : x.b_pen),
                       c_pen: (x.c_pen === undefined ? null : x.c_pen),
                       area_ratio: (x.area_ratio === undefined ? null : r3(x.area_ratio)),
                       park_note: x.park_note || "" });
          }
          return out;
        })(),
        /* v1.60.183：笔中枢与线段中枢并列。三买「不回中枢」按本级别（线段）ZG 判，
           两套差 0.2 以上时按笔口径会把「回抽到中间」误判成「没回中枢」。 */
        pivot_dual: (function(){
          var penp = (d && d.pivots) || [], segp = (d && d.pivots_seg) || [];
          var lp = penp.length ? penp[penp.length - 1] : null;
          var ls = segp.length ? segp[segp.length - 1] : null;
          var cm = (d && d.buy_sell_candidates) || [], anchor = null;
          for (var i = 0; i < cm.length; i++) if (cm[i] && cm[i].is_current === true && String(cm[i].type).indexOf("三买") >= 0) { anchor = cm[i]; break; }
          return {
            main_mode: (d && d.pivot_mode) || "seg",
            rule: "三买/三卖「不回中枢」按线段中枢 ZG/ZD 判；笔中枢只作旁证，两者不一致时以线段为准",
            pen: lp ? { kind: "pen", ZD: r3(lp.ZD), ZG: r3(lp.ZG), GG: r3(lp.GG), DD: r3(lp.DD),
                        count: lp.count, pen_start: lp.pen_start, pen_end: lp.pen_end } : null,
            seg: ls ? { kind: "seg", ZD: r3(ls.ZD), ZG: r3(ls.ZG), GG: r3(ls.GG), DD: r3(ls.DD),
                        count: ls.count, pen_start: ls.pen_start, pen_end: ls.pen_end } : null,
            third_buy_gate: (anchor && anchor.anchor_zg !== undefined && anchor.anchor_zg !== null)
                            ? r3(anchor.anchor_zg) : (ls ? r3(ls.ZG) : (lp ? r3(lp.ZG) : null)),
            gap_pen_seg: (lp && ls) ? r3(Math.abs(lp.ZG - ls.ZG)) : null
          };
        })(),
        /* v1.60.183：三买观察原来的 price 是 null，拿到报告的人不知道在等什么。
           这里把「等什么、什么算成立、什么算作废」写成可核对的字段。 */
        third_buy_watch: (function(){
          var cands = (d && d.buy_sell_candidates) || [];
          var cur = null;
          for (var i = 0; i < cands.length; i++) {
            var c = cands[i];
            if (!c || String(c.type).indexOf("三买") < 0) continue;
            if (c.is_current === true) { cur = c; break; }
            if (!cur) cur = c;
          }
          var segp = (d && d.pivots_seg) || [], penp = (d && d.pivots) || [];
          var gate = (cur && cur.anchor_zg !== undefined && cur.anchor_zg !== null) ? cur.anchor_zg
                   : (segp.length ? segp[segp.length - 1].ZG : (penp.length ? penp[penp.length - 1].ZG : null));
          var lc = (m && m.last_close);
          if (lc === undefined || lc === null) lc = (klines || []).length ? klines[klines.length - 1].close : null;
          return {
            present: !!cur,
            date: cur ? (cur.date || null) : null,
            type: cur ? cur.type : null,
            confirmed: false,
            gate_zg: r3(gate),
            gate_zd: cur ? r3(cur.anchor_zd) : (segp.length ? r3(segp[segp.length - 1].ZD) : null),
            leave_high: cur ? r3(cur.leave_high) : null,
            gap_to_gate: (gate !== null && lc !== null) ? r3(lc - gate) : null,
            last_close: r3(lc),
            above_gate: (gate !== null && lc !== null) ? (lc > gate) : null,
            need: "向上离开中枢后，次级别回抽的低点不跌破本级别中枢上沿 ZG（线段口径）",
            state: cur ? ("观察中：回抽笔尚未形成，三买未确认；三买参考位（中枢上沿）" + r3(gate)) : "当前没有三买观察",
            lower_confirm: cur ? (cur.lower_confirm || null) : null,
            invalidate: "回抽跌破 ZG，或收盘回到中枢内 → 三买作废，按中枢震荡处理"
          };
        })(),
        candidates: ((d && d.buy_sell_candidates) || []).map(function(c){
          return { type: c.type, dir: c.dir, price: r3(c.price), date: c.date || null,
                   pen_idx: (c.pen_idx === undefined ? null : c.pen_idx),
                   tier: c.tier || "", is_current: c.is_current === true };
        }),
        structure: (d && d.structure) || null,
        course: cm ? { breaks_confirmed: cm.terminal_3bars.summary.breaks_confirmed,
                       terminals: cm.terminal_3bars.summary.terminals,
                       fractal_operable: cm.fractal_scores.summary.operable } : null
      }
    };
    rep.fingerprint = fpStr([ rep.stock.code, lvEn(rep.stock.level), rep.bars.length,
      rep.bars.length ? rep.bars[0][0] + ":" + rep.bars[0][4] : "-",
      rep.bars.length ? rep.bars[rep.bars.length - 1][0] + ":" + rep.bars[rep.bars.length - 1][4] : "-",
      rep.engine.counts.pens, rep.engine.counts.segments, rep.engine.counts.pivots ]);
    return rep;
  }

  /* ---------------- ② 复盘报告 ----------------
     ctx: {inp, sc, best, pos, rows, watch, neutral, avoid, online, ztPoolCount, stamp} */
  function buildReview(ctx){
    ctx = ctx || {};
    var inp = ctx.inp || {};
    var rep = {
      protocol: "CHAN_REVIEW_V1",
      mode: "review",
      generated_at: new Date().toISOString(),
      app: appMeta(),
      asof: ctx.asof || today(),
      input: {
        index: r3(inp.idx), prev_low: r3(inp.low), amount_yi: r3(inp.amt),
        zt_total: r0(inp.zt), sector_zt: r0(inp.sectorZt),
        sox: r3(inp.sox), gold: r3(inp.gold), oil: r3(inp.oil),
        policy: (inp.policy === undefined ? null : inp.policy)
      },
      scenario: (ctx.sc || []).map(function(x){
        return { key: x.key, name: x.name, pct: r0(x.pct), trigger: x.trig || "" };
      }),
      best: ctx.best ? { key: ctx.best.key, name: ctx.best.name, pct: r0(ctx.best.pct) } : null,
      suggested_position: ctx.pos || "",
      thresholds: { watch_gt: 12, neutral_gt: 0 },
      directions: {
        total: (ctx.rows || []).length,
        watch: (ctx.watch || []).map(function(r){ return { dir: r.dir, score: r0(r.score), why: r.why || [] }; }),
        neutral: (ctx.neutral || []).map(function(r){ return { dir: r.dir, score: r0(r.score), why: r.why || [] }; }),
        avoid: (ctx.avoid || []).map(function(r){ return { dir: r.dir, score: r0(r.score), why: r.why || [] }; })
      },
      data_source: { online: !!ctx.online, zt_pool_count: r0(ctx.ztPoolCount),
                     stamp: ctx.stamp || "" },
      /* v1.60.1：口径可追溯——复盘里的方向打分、区间建议都吃个股中枢，得写明当时按哪套算 */
      pivot_mode: (typeof pivotMode === "function" ? pivotMode() : "seg"),
      checklist: ctx.checklist || []
    };
    rep.fingerprint = fpStr([ "review", rep.asof, rep.scenario.length,
      rep.scenario.map(function(x){ return x.pct; }).join(","),
      rep.directions.total, rep.directions.watch.length,
      rep.directions.neutral.length, rep.directions.avoid.length ]);
    return rep;
  }

  /* ---------------- ③ 选股报告 ----------------
     ctx: {asof, ranked, picksBySector, withStocks, limit, priceOf, rules, scan:{sectors, used, seconds}} */
  function buildSelect(ctx){
    ctx = ctx || {};
    var lim = ctx.limit || 8;
    var priceOf = ctx.priceOf || function(){ return null; };
    var ranked = (ctx.ranked || []).slice(0, lim);
    var sectors = ranked.map(function(sc){
      return { code: sc.code || "", name: sc.name || "", chg: r3(sc.chg),
               zt: r0(sc.zt), up_count: r0(sc.upCount),
               flow_yi: (sc.flow === null || sc.flow === undefined) ? null : r3(sc.flow / 1e8),
               amount_yi: r3((sc.amount || 0) / 1e8) };
    });
    var picks = [];
    ranked.forEach(function(sc){
      var list = (ctx.picksBySector || {})[sc.code] || [];
      list.forEach(function(st){
        var a = st.adv || null;
        picks.push({
          code: String(st.code || ""), name: st.name || "", sector: sc.name || "",
          chg_pct: r3(st.chg), price: r3(priceOf(st)), chg_text: st.prg || "",
          reason: st.reason || "",
          adv: a ? { style: a.style || "", position_text: a.posTxt || "",
                     entry: r3(a.entry), buy: a.buy || "",
                     stop: r3(a.stop), tp1: r3(a.tp1), tp2: r3(a.tp2),
                     cycle: a.cycle || "", size: a.size || "", act: a.act || "", box: a.box || "" } : null
        });
      });
    });
    var rep = {
      protocol: "CHAN_SELECT_V1",
      mode: "select",
      generated_at: new Date().toISOString(),
      app: appMeta(),
      asof: ctx.asof || today(),
      scan: { sector_limit: lim, sectors_ranked: (ctx.ranked || []).length,
              with_stocks: !!ctx.withStocks,
              sectors_total: r0(ctx.sectorsTotal), seconds: r3(ctx.seconds) },
      rules: ctx.rules || {
        exclude_zt: "涨幅 >= 涨停幅度则剔除（10cm/20cm 分开判）",
        exclude_flow_neg: "主力净流出剔除",
        exclude_turn_over: "换手 > 25% 剔除",
        rank_by: "主力净流入降序（新浪源用成交额）",
        per_sector: 2
      },
      sectors: sectors,
      picks: picks,
      /* v1.60.1：选股的 adv.box / 买点都来自个股中枢，记下当时的口径 */
      pivot_mode: (typeof pivotMode === "function" ? pivotMode() : "seg")
    };
    rep.fingerprint = fpStr([ "select", rep.asof, rep.sectors.length,
      rep.picks.map(function(p){ return p.code; }).join(","),
      rep.picks.filter(function(p){ return !!p.adv; }).length ]);
    return rep;
  }

  /* ---------------- 面板 ---------------- */
  function hint(mode, html, color){
    var el = $("subHint-" + mode);
    if (!el) return;
    el.style.color = color || "#333";
    el.innerHTML = html;
  }

  function shell(mode, rep, intro, metaLine){
    var kb = Math.round(JSON.stringify(rep).length / 1024);
    SLOTS[mode] = rep;
    return '<div class="card">' +
      '<h2>主智能体校验（子智能体模式）</h2>' +
      '<div style="font-size:12px;color:#5f6368;line-height:1.65">' + intro + '</div>' +
      '<div style="font-size:11px;color:#8e0000;margin-top:6px">指纹 <b>' + rep.fingerprint +
        '</b> ｜ ' + metaLine + ' ｜ ' + kb + ' KB</div>' +
      '<div style="margin-top:8px">' +
        '<span class="sbtn" onclick="SUBAGENT.copy(\'' + mode + '\')">复制报告</span>' +
        '<span class="sbtn" onclick="SUBAGENT.exportJson(\'' + mode + '\')">导出 .json</span>' +
      '</div>' +
      '<div id="subHint-' + mode + '" style="font-size:12px;margin-top:6px"></div>' +
      '</div>';
  }

  function panelAnalysis(d, klines, meta){
    var rep = buildAnalysis(d, klines, meta);
    var intro = '包里带上了<b>原始 K 线 ' + rep.bars.length + ' 根</b>、引擎参数和全部笔/段/中枢/买卖点。' +
      '发给我之后，我用独立的 Python 引擎在同一份 K 线上重算并逐项比对：K 线完整性、' +
      '笔端点是否落在极值上、笔方向是否交替、中枢 ZD/ZG 是否真成区间、买卖点是否对齐笔端点，' +
      '以及两套实现的结构差异（差异会标成「规则不同」而不是「错误」）。';
    var card = shell("analysis", rep, intro,
      esc(rep.stock.name || rep.stock.code || "标的") + ' · ' + esc(rep.stock.level));
    try { card += EVO.analysisCard(rep, d, klines, meta); }
    catch (e) { console.error("evo audit", e); }
    return card;
  }

  function panelReview(ctx){
    var rep = buildReview(ctx);
    var d = rep.directions;
    var intro = '复盘报告带盘面输入（指数/昨日低/成交额/涨停家数/外盘）与情景概率、方向三档、分档阈值。' +
      '我会独立核对：情景概率是否合计 100%、基准情景是否取概率最大、仓位建议与情景是否对应、' +
      '三档切分是否严格按分数阈值且不重不漏（本报告参与排序 <b>' + d.total + ' 个方向</b>）——' +
      '这些错了不会「看起来不对」，只会让排序悄悄偏掉。';
    return shell("review", rep, intro,
      rep.asof + ' · 情景 ' + rep.scenario.length + ' 档 · 方向 ' +
      (d.watch.length + d.neutral.length + d.avoid.length) + ' 个');
  }

  function panelSelect(ctx){
    var rep = buildSelect(ctx);
    var advN = rep.picks.filter(function(p){ return !!p.adv; }).length;
    var intro = '选股报告带板块榜和每只候选的涨幅、理由、建议点位。我会独立核对：涨幅是否真低于涨停档、' +
      '代码有没有重复、每板块是否超 2 只、' + '止损 &lt; 买入 &lt; 止盈的顺序是否成立、' +
      '有结构建议的是否都有中枢依据。筛出的 <b>' + advN + ' 只有结构建议</b>。';
    return shell("select", rep, intro,
      rep.asof + ' · 板块 ' + rep.sectors.length + ' / 候选 ' + rep.picks.length);
  }

  /* ---------------- 复制 / 导出 ---------------- */
  function copyText(txt){
    var ok = false;
    try {
      var ta = document.createElement("textarea");
      ta.value = txt;
      ta.style.position = "fixed";
      ta.style.left = "-9999px";
      document.body.appendChild(ta);
      ta.select();
      ta.setSelectionRange(0, txt.length);
      ok = document.execCommand("copy");
      document.body.removeChild(ta);
    } catch (e) { ok = false; }
    if (!ok && navigator.clipboard && navigator.clipboard.writeText) {
      try { navigator.clipboard.writeText(txt); ok = true; } catch (e2) { ok = false; }
    }
    return ok;
  }

  function copy(mode){
    mode = mode || "analysis";
    var rep = SLOTS[mode];
    if (!rep) { hint(mode, "还没有" + (NAME[mode] || "") + "报告，先跑一次。", "#c0392b"); return; }
    var txt = JSON.stringify(rep);
    if (copyText(txt)) {
      hint(mode, "已复制 <b>" + Math.round(txt.length / 1024) + " KB</b>（指纹 " + rep.fingerprint + "），直接粘给我即可。");
    } else {
      hint(mode, "复制失败，请点「导出 .json」，再把文件发给我。", "#c0392b");
    }
  }

  function finishSave(mode, r, nm){
    if (r && r.ok) {
      hint(mode, "已保存 <b>" + esc(r.path || nm) + "</b><br>" +
        '<span style="font-size:11px;color:#5f6368">' +
        (NATIVE.platform === "ios"
          ? "位置：文件 → 我的 iPhone → 缠论分析；点右上「分享」可直接发给我。"
          : "位置：文件管理 → 下载 → ChanTheory；用微信/飞书把这个文件发给我。") +
        "</span>");
      return;
    }
    if (r && r.needPerm) {
      NATIVE.requestStorage();
      hint(mode, "需要「存储」权限：已弹出系统授权窗，请点<b>允许</b>，然后再点一次「导出 .json」。");
      return;
    }
    hint(mode, "写文件失败：" + esc((r && r.err) || "未知原因"));
  }

  function exportJson(mode){
    mode = mode || "analysis";
    var rep = SLOTS[mode];
    if (!rep) { hint(mode, "还没有" + (NAME[mode] || "") + "报告，先跑一次。", "#c0392b"); return; }
    var txt = JSON.stringify(rep, null, 1);
    var tag = (mode === "analysis")
      ? ((rep.stock.code || "x") + "-" + lvEn(rep.stock.level))
      : (rep.asof || "x");
    var nm = "chan-" + mode + "-" + tag + "-" + rep.fingerprint + ".json";
    if (!NATIVE.canSaveFile()) {
      hint(mode, "当前环境不能直接写文件，下面全选复制：<textarea style='width:100%;height:140px;font-size:11px;margin-top:4px'>" + esc(txt) + "</textarea>");
      return;
    }
    if (NATIVE.platform === "android") {
      var r = null;
      try { r = JSON.parse(NATIVE.saveTextFile(nm, txt)); }
      catch (e) { r = { ok: false, err: e.message }; }
      finishSave(mode, r, nm);
      return;
    }
    hint(mode, "正在写入 App 文件夹…");
    window.__onSaveText = function(j){
      var x = null;
      try { x = JSON.parse(j); } catch (e) { x = { ok: false, err: "返回解析失败：" + j }; }
      finishSave(mode, x, nm);
    };
    NATIVE.saveTextFile(nm, txt);
  }

  return { build: buildAnalysis, buildReview: buildReview, buildSelect: buildSelect,
           panelAnalysis: panelAnalysis, panelReview: panelReview, panelSelect: panelSelect,
           copy: copy, exportJson: exportJson,
           last: function(mode){ return SLOTS[mode || "analysis"]; } };
})();

function bpWindowFor(d){
  var f = window.__bpFocus;
  var c = (d && d.meta && d.meta.code) || (d && d.stock && d.stock.code) || "";
  if (!f || !f.code || !c) return 10;
  try {
    if (normalizeSymbol(c) === normalizeSymbol(f.code)) return Math.max(10, parseInt(f.win, 10) || 10);
  } catch (e) { __diag(e, "silent"); }
  return 10;
}

function coachScrollToTop(){
  
  try {
    var c = document.getElementById("coachAnalysisCard");
    if (c && c.scrollIntoView) c.scrollIntoView({ block: "start" });
  } catch (e) { __diag(e, "silent"); }
}
function coachReveal(){
  
  try { if (typeof COACH !== "undefined" && COACH.autoAnalysis) COACH.autoAnalysis(); } catch(e) { console.error("coach auto", e); }
  coachScrollToTop();
  
  if (window.__coachPendingOpen) {
    window.__coachPendingOpen = false;
    setTimeout(function(){
      try { if (typeof COACH !== "undefined" && COACH.openAnalysis) COACH.openAnalysis(); } catch (e) { __diag(e, "silent"); }
    }, 300);
  }
}
/* v1.60.260 教材补遗卡片：把「原文未定义/未量化」的口径在页面上明码标出。
   数据来自引擎 canon_supp；知识库全文来自 chan.js 的 CANON_SUPPLEMENT。 */

function canonLibToggle(el){
  var body = el.nextElementSibling;
  if (!body) return;
  var open = body.style.display !== "none";
  body.style.display = open ? "none" : "block";
  var arw = el.querySelector(".ccanon-arw");
  if (arw) arw.textContent = open ? "\u25b8" : "\u25be";
}

/* v1.60.316：分析模块自己也要有「筛选记录」——单只分析 / 两三级联立 / 多级联立，
   跑完都按「选出结构计划」的同一口径落一行，不再只能靠选股页扫描那条链。
   meta.__rec 防止切级别、重绘（__lastRender.replay）把同一次分析重复入账。 */

function renderResult(d, klines, meta){
  window.__lastRender = { replay: function(){ renderResult(d, klines, meta); } };

  const R = $("result");
  let h = "";
  
  try { if (typeof dataWarnBanner === "function") h += dataWarnBanner(d && d.data_integrity); } catch(e) { console.error("data warn banner", e); }
  /* v1.60.284 三层断链提示（结构/背驰有结论但无买卖点候选），排在数据红条之后、结论卡之前 */
  try { if (typeof layerConsistencyBanner === "function") h += layerConsistencyBanner(d); } catch(e) { console.error("layer banner", e); }
  try { if (typeof COACH !== "undefined") h += COACH.analysisCard(d, klines, meta); } catch(e) { console.error("coach analysis card", e); }
  h += bpFocusCardHtml(d, klines, meta) + rvOpConclusionCardHtml(d, klines, (meta && meta.level) || "");
  h += '<details class="analysis-detail" id="detailAnalysis" open><summary>详细分析 · 结构 / 买卖点 / 背驰 / 执行计划 / 图表</summary>';
  h += '<div class="card">' + structCard(d, klines, (meta.stock || "标的") + " · " + (meta.level || ""), meta.level || "") + '</div>';
  h += '<div class="card">' + candsBlock(d) + '</div>';
  h += '<div class="card">' + pivotOpsBlock(d) + '</div>';
  if (d.course_marks) h += '<div class="card">' + courseCard(d, meta.level) + '</div>';
  h += '<div class="card">' + divBlock(d) + '</div>';
  
  try { if (d.canon_supp) h += '<div class="card">' + canonCard(d) + '</div>'; } catch (e) { console.error('canon card', e); }
  h += '<div class="card">' + advBlock(d) + '</div>';
  h += rvAdviseSetHtml(d, klines, (meta && meta.level) || "", "", "执行计划");
  h += '<div class="card">' + shortBlock(d, klines, d, klines, true) + '</div>';
  h += '<div class="card"><h2>结构图（K线 / 笔 / 中枢 / MACD / 量）</h2><div class="chart tall" id="chart0"></div></div>';
  /* 子 Agent 报告卡片：生成失败不能连累主结果渲染，所以单独兜底 */
  try { h += SUBAGENT.panelAnalysis(d, klines, meta); }
  catch (e) { console.error("subagent panel", e); }
  h += '</details>';
  R.innerHTML = h;
  try { renderChart($("chart0"), d, klines); } catch(e) { console.error(e); }
  try { setTimeout(coachReveal, 0); } catch (e) { __diag(e, "silent"); }
  rvAnaRecord(d, klines, meta);
}

// 日期归一：只取前 10 位（YYYY-MM-DD），字典序即时间序
function normDate(x){ return String(x || "").slice(0, 10); }

// ===== v1.48 多级别（4 级以上）联立渲染 =====
function lvDirOf(res){
  const tr = String((res && res.structure && (res.structure.effective_trend || res.structure.trend)) || "");
  if (tr.indexOf("上涨") >= 0) return "多";
  if (tr.indexOf("下跌") >= 0) return "空";
  return "盘整";
}
function lvColor(d){ return d === "多" ? "#d93025" : d === "空" ? "#137333" : "#5f6368"; }
function vdShort(x){ return String(x || "").slice(0, 16); }
function runMulti(csvList, lvList, meta){
  window.__lastRun = function(){ runMulti(csvList, lvList, meta); };
  pivotMode();
  const items = lvList.map(function(lv, i){
    const kl = loadKlines(csvList[i]);
    return { lv: lv, kl: kl, res: attachVolumeVerdict(analyze(kl, { stock: meta.stock, code: meta.code, level: lv }), kl) };
  });
  renderMulti(items, meta);
  /* v1.60.316：4 级以上联立取「交易级别」的条目落记录 */
  try {
    var _tl = (meta && meta.trade) || "";
    var _it = items.filter(function(x){ return x.lv === _tl; })[0] || items[1] || items[0];
    if (_it) rvAnaRecord(_it.res, _it.kl, meta, _it.lv);
  } catch (e) { console.warn("ana rec multi", e); }
}
/* v1.60.319 讲义 §6「级别选择」：看最新中枢在哪个级别上 MACD 回抽零轴，就用那个级别分析；
   越过零轴太多的级别不适合。可计算化：最新中枢窗口内 min|DIF| / max|DIF| = 回抽度。
   口径=中枢窗口内 |DIF| 均值 ÷ 峰值；≤0.30 贴合 / ≤0.65 部分回抽 / >0.65 远离。只出建议，不改任何判定。 */




function renderMulti(items, meta){
  window.__lastRender = { replay: function(){ renderMulti(items, meta); } };
  const R = $("result");
  const N = items.length;
  /* v1.60.220：4 级以上联立同样先给「当前/交易级别」的结论。
     旧版固定 items[0]（最大级别），4 级联立时 30 分钟页会显示周线操作卡。 */
  const _tradeLv = (meta && meta.trade) || "";
  const focusA = (items.filter(function(x){ return x.lv === _tradeLv; })[0]) || (N > 1 ? items[1] : items[0]);
  const dirs = items.map(function(x){ return lvDirOf(x.res); });
  const top = dirs[0];
  const sameCnt = dirs.filter(function(d){ return d === top; }).length;

  let h = '<div class="card"><div class="lvl-title">' + N + ' 级级别联立 · ' + esc(meta.stock) +
       '<small> · ' + items.map(function(x){ return esc(x.lv); }).join(" → ") + '</small></div>';

  // ---- 联立裁决 ----
  let basis, action;
  if (sameCnt === N && top !== "盘整") {
    basis = N + " 个级别全部同向" + (top === "多" ? "上涨" : "下跌") + "，各级别结论一致";
    action = top === "多"
      ? "全级别同向多：回调到最末级别中枢下沿可低吸，跌破最大级别的中枢 ZD 才算结构坏了"
      : "全级别同向空：反弹到最末级别中枢上沿是压力，不宜抄底，等大级别底背驰";
  } else if (top === "盘整") {
    basis = "最大级别（" + items[0].lv + "）是盘整，当前段未成趋势";
    action = "大级别盘整只做区间，等它走出两个依次抬升/降低的中枢再谈方向";
  } else if (dirs[N-1] !== top) {
    basis = "最大级别 " + items[0].lv + " 偏" + top + "，最小级别 " + items[N-1].lv + " 已转" + dirs[N-1] + "（次级别正在反向调整）";
    action = top === "多"
      ? "大级别偏多、小级别回调中：等最小级别下跌段走完（底背驰成立）再找买点，现在追多风险大"
      : "大级别偏空、小级别反弹中：反弹是减仓机会，不是反转买点";
  } else {
    basis = "最大级别 " + items[0].lv + " 与最小级别同向" + top + "，中间级别存在分歧";
    action = "方向偏" + top + "但中间级别未确认，仓位减半，等中间级别也转" + top + "再加";
  }
  h += '<div style="background:#f1f6fe;border-left:3px solid #1a73e8;border-radius:6px;padding:10px 12px;margin-bottom:10px">';
  h += '<div style="font-size:13px;font-weight:700;margin-bottom:6px">联立裁决：';
  h += items.map(function(x, i){ return esc(x.lv) + '<span style="color:' + lvColor(dirs[i]) + '">' + dirs[i] + '</span>'; }).join(" · ");
  h += '</div>';
  h += '<div style="font-size:12px;color:#3c4043;line-height:1.7;margin-bottom:6px">' + esc(basis) + '</div>';
  h += '<div style="margin-top:8px;font-size:12px;font-weight:600;color:#1a73e8;line-height:1.7">→ ' + esc(action) + '</div>';
  h += '</div>';

  /* v1.60.322 各级均线状态共振：只披露，不改联立裁决 */
  try {
    var _mk = items.map(function(x){ var m = (x.res && x.res.ma_system) || {}; return { lv: x.lv, kiss: m.kiss || '—' }; });
    if (_mk.some(function(x){ return x.kiss !== '—'; })) {
      var _kc = {};
      _mk.forEach(function(x){ _kc[x.kiss] = (_kc[x.kiss] || 0) + 1; });
      var _kt = Object.keys(_kc).sort(function(a, b){ return _kc[b] - _kc[a]; })[0];
      var _ksame = _kc[_kt] === _mk.length;
      h += '<div style="font-size:11px;color:' + (_ksame ? UP_C : '#b26a00') + ';line-height:1.6;margin:-4px 0 8px 2px">均线共振：' +
        _mk.map(function(x){ return esc(x.lv) + esc(x.kiss); }).join(' · ') +
        (_ksame ? '　→ 各级同档，趋势一致'
          : '　→ 仅 ' + _kc[_kt] + '/' + _mk.length + ' 级为' + esc(_kt) + '，级别分歧：小级别给方向、大级别定仓位') +
        '</div>';
    }
  } catch (e) { console.warn('ma resonance', e); }

  h += rvLevelFitHtml(items);

  // v1.60.197 先给一条操作结论；联立裁决与各级推导全部收进「详细分析」
  const firstA0 = items[0];
  const _opExtra = "联立：" + items.map(function(x, i){ return x.lv + dirs[i]; }).join(" · ") + "；" + action;
  let _opCard = rvOpConclusionCardHtml(focusA.res, focusA.kl, focusA.lv, _opExtra);
  let _coachCard = "";
  try { if (typeof COACH !== "undefined") _coachCard = COACH.multiCard(items, { stock: (meta && meta.stock) || "", code: (meta && meta.code) || "", trade: focusA.lv }); } catch(e) { console.error("coach multi card", e); }
  h = _coachCard + _opCard + '<details class="analysis-detail" id="detailAnalysis" open><summary>详细分析 · 联立裁决 / 各级结构 / 区间套 / 图表</summary>' + h;

  // ---- 操作建议 / 四周期 / T+0（与复盘、选股同源；锚定交易级别，最大级别只定方向）----
  h += rvAdviseSetHtml(focusA.res, focusA.kl, focusA.lv, focusA.lv + "·交易级别", "执行计划");
  h += '<div class="card"><div style="font-size:11px;color:#5f6368;line-height:1.7">' +
       '上面这组建议锚定<b>交易级别 ' + esc(focusA.lv) + '</b> 的中枢与走势类型；' +
       '最大级别 <b>' + esc(firstA0.lv) + '</b> 只定方向（' + esc(top) + '），' +
       '执行时用最小级别 ' + esc(items[N-1].lv) + ' 的背驰点做进出场触发。</div></div>';

  // ---- 同结构分解 ----
  const firstA = items[0], lastA = items[N-1];
  h += '<div class="card"><h2>同结构分解（区间套）· 本次实际用法</h2>';
  h += '<div style="background:#e8f5e9;border-left:3px solid #2e7d32;border-radius:6px;padding:8px 10px;font-size:12px;line-height:1.7;margin-bottom:8px">';
  h += '<b>本次为 ' + N + ' 级同结构分解</b>：' + items.map(function(x){ return esc(x.lv); }).join(" → ") + '</div>';
  h += '<div style="font-size:12px;line-height:1.8;color:#333">';
  h += '<div style="font-weight:700;margin:2px 0 4px">分解依据（每个级别跑的是同一套流水线）</div>';
  h += '<div>· <b>不换算法</b>：' + N + ' 个级别全部走 K线包含处理 → 分型 → 笔 → 线段 → 中枢 → 背驰 → 三类买卖点，参数一致。</div>';
  h += '<div>· <b>最大级别只定方向</b>：' + esc(firstA.lv) + ' 的中枢位置与走势类型决定做多、做空还是观望，不挑点。</div>';
  h += '<div>· <b>中间级别逐级收窄</b>：' + (N > 2 ? items.slice(1, N-1).map(function(x){ return esc(x.lv); }).join("、") + ' 逐层把范围缩小到具体买卖点。' : '（本次没有中间级别）') + '</div>';
  h += '<div>· <b>最小级别精确定位</b>：' + esc(lastA.lv) + ' 重跑同一套流水线，其背驰点时间戳必须落在上级别背驰窗口内，才算区间套通过。</div>';
  h += '<div>· <b>时间不覆盖就标未通过</b>：小级别数据不覆盖上级别信号日期时，直接标「时间未覆盖」，不拿别的时段冒充。</div>';
  h += '</div>';
  h += '<div style="font-size:11px;color:#5f6368;line-height:1.7;margin-top:8px;padding-top:8px;border-top:1px dashed #e0e0e0">';
  h += '数据覆盖　' + items.map(function(x){
    return esc(x.lv) + ' ' + x.kl.length + ' 根（' + vdShort(x.kl[0].date) + ' ~ ' + vdShort(x.kl[x.kl.length-1].date) + '）';
  }).join('<br>　　　　　');
  h += '</div></div>';

  // ---- 各级结构卡 ----
  h += '<div style="display:grid;gap:8px">';
  items.forEach(function(x, i){
    const role = i === 0 ? "大级别·定方向" : (i === N-1 ? "最小级别·精确定位" : "中间级别·找买卖点");
    h += '<div>' + structCard(x.res, x.kl, (["①","②","③","④","⑤","⑥","⑦","⑧"][i] || String(i+1)) +
         ' ' + esc(x.lv) + '（' + role + '）', x.lv) + '</div>';
  });
  h += '</div></div>';

  // ---- 课程判据（分级，4 级以上口径）----
  h += courseCardLevels(items);

  // ---- 逐级区间套表 ----
  h += '<div class="card"><h2>逐级区间套确认（' + N + ' 级）</h2>';
  h += '<div style="font-size:11px;color:#70757a;margin-bottom:8px">' +
       '每一行检查：该级别的时间窗是否覆盖上一级最近一笔的起点。不覆盖就说明这一级的数据太短，做不了这一段的时间轴区间套。</div>';
  h += '<table style="width:100%;border-collapse:collapse;font-size:11px">';
  h += '<tr style="color:#70757a"><td style="padding:4px">级别</td><td>方向</td><td>走势</td><td>中枢</td><td>覆盖上级信号</td></tr>';
  items.forEach(function(x, i){
    const d = dirs[i];
    /* v1.60.14 这一列必须与本级别走势/方向同口径，不能拿笔中枢顶替 */
    const pvl = (x.res.pivots_seg && x.res.pivots_seg.length) ? x.res.pivots_seg
              : ((x.res.pivots_main && x.res.pivots_main.length) ? x.res.pivots_main : (x.res.pivots || []));
    const piv = pvl.length ? pvl[pvl.length - 1] : null;
    const zv = piv ? (piv.ZD.toFixed(2) + "~" + piv.ZG.toFixed(2)) : "—";
    let cov = "—", covColor = "#5f6368";
    if (i > 0) {
      const upperPens = items[i-1].res.pens || [];
      const upStart = upperPens.length ? String(upperPens[upperPens.length-1].start_date || "") : "";
      const lowFirst = String(x.kl[0].date || "");
      if (upStart && lowFirst) {
        const ok = normDate(lowFirst) <= normDate(upStart);
        cov = ok ? "通过" : "未覆盖(" + vdShort(upStart) + ")";
        covColor = ok ? "#137333" : "#b26a00";
      }
    }
    h += '<tr style="border-top:1px solid #f1f3f4">';
    h += '<td style="padding:5px">' + esc(x.lv) + '</td>';
    h += '<td style="color:' + lvColor(d) + ';font-weight:600">' + d + '</td>';
    h += '<td>' + esc(String((x.res.structure && (x.res.structure.effective_trend || x.res.structure.trend)) || "—")) + '</td>';
    h += '<td>' + zv + '</td>';
    h += '<td style="color:' + covColor + '">' + cov + '</td></tr>';
  });
  h += '</table></div>';

  // ---- 最小级别买卖点 ----
  try { if (typeof layerConsistencyBanner === "function") h += layerConsistencyBanner(lastA.res); } catch(e) { console.error("layer banner multi", e); }
  h += '<div class="card">' + candsBlock(lastA.res) + '</div>';
  h += '<div class="card">' + divBlock(lastA.res) + '</div>';

  // ---- 各级缠论结构大图（与单级别那张同一套 renderChart：K线/笔/中枢/MACD/量）----
  h += '<div class="card"><h2>各级缠论结构图（K线 / 笔 / 中枢 / MACD / 量）</h2>';
  h += '<div style="font-size:11px;color:#70757a;line-height:1.6;margin-bottom:6px">' +
       '每一级都是同一套流水线画出来的：红绿K线 + 笔 + 中枢虚线 + MACD 副图 + 成交量副图，买卖点标在对应位置。</div>';
  items.forEach(function(x, i){
    h += '<div style="margin-bottom:10px">';
    var ord = (["①","②","③","④","⑤","⑥","⑦","⑧"][i] || String(i + 1));
    h += '<div style="font-size:12px;font-weight:700;margin:6px 0 4px;color:#c62828">' +
         ord + ' ' + esc(x.lv) + '　<span style="font-weight:400;color:#5f6368;font-size:11px">' +
         (i === 0 ? "大级别·定方向" : (i === N-1 ? "最小级别·精确定位" : "中间级别·找买卖点")) +
         ' · ' + x.kl.length + ' 根</span></div>';
    h += '<div class="chart" id="mchart' + i + '"></div></div>';
  });
  h += '</div>';

  /* 多级别只导「大级别」这一份报告：结构验证以定方向的那一级为准，
     最小级别的笔数受噪声影响大，拿它当基准反而会把正常差异当成错误。 */
  try { h += SUBAGENT.panelAnalysis(items[0].res, items[0].kl, { stock: (meta && meta.stock) || "", code: (meta && meta.code) || "", level: items[0].lv }); }
  catch (e) { console.error("subagent panel", e); }
  h += '</details>';

  R.innerHTML = h;
  items.forEach(function(x, i){
    try { renderChart($("mchart" + i), x.res, x.kl); } catch(e) { console.error("mchart" + i, e); }
  });
  try { setTimeout(coachReveal, 0); } catch (e) { __diag(e, "silent"); }
}

/* 裁决文案里的级别名是按默认（日线/30分钟/5分钟）写死的，用户改勾选后会张冠李戴。
   引擎 chan.js 已冻结（要与 Python 逐字对齐），所以只在结果层做级别名重贴，不改引擎口径。
   用占位符两段替换，避免「日线→周线」之后又被「30分钟→日线」二次命中。 */
function relabelVerdict(V, upName, midName, lowName){
  if (!V) return V;
  var fix = function(t){
    if (!t) return t;
    return String(t)
      .replace(/日线/g, "\u0001")
      .replace(/30分钟/g, "\u0002")
      .replace(/5分钟/g, "\u0003")
      .replace(/\u0001/g, upName)
      .replace(/\u0002/g, midName)
      .replace(/\u0003/g, lowName);
  };
  var out = {};
  for (var k in V) out[k] = V[k];
  out.trend_basis = fix(V.trend_basis);
  out.action = fix(V.action);
  out.notes = (V.notes || []).map(fix);
  return out;
}

function renderLinked(day, m30, dayKl, m30Kl, meta, m5, m5Kl){
  window.__lastRender = { replay: function(){ renderLinked(day, m30, dayKl, m30Kl, meta, m5, m5Kl); } };
  const R = $("result");
  const threeLevel = !!(m5 && m5Kl);
  const upName = meta.upper || "日线";
  // 二级联立时第二级就是 meta.lower（不是 30 分钟）：旧版无条件回落 "30分钟"，
  // 选「周线→日线」会显示成「周线→30分钟」，级别名与数据对不上。
  const midName = meta.mid || (threeLevel ? "30分钟" : (meta.lower || "30分钟"));
  const lowName = meta.lower || "5分钟";
  /* v1.60.220：顶层结论必须锚定用户当前/交易级别，最大级别只定方向。
     旧版这里固定用 day（最大级别）出 3号和操作卡，于是 30 分钟页显示周线买区、
     周线页显示月线买区，三个周期看起来结论被对调。 */
  const tradeName = (meta.trade && [upName, midName, lowName].indexOf(meta.trade) >= 0 && (meta.trade !== lowName || threeLevel))
    ? meta.trade : midName;
  const tradeRes = tradeName === upName ? day : (tradeName === midName ? m30 : m5);
  const tradeKl = tradeName === upName ? dayKl : (tradeName === midName ? m30Kl : m5Kl);
  const V = relabelVerdict(threeLevel ? multiLevelVerdict(day, m30, m5) : multiLevelVerdict(day, m30, null),
                           upName, midName, lowName);

  let h = "";
  /* v1.60.218：自动配级别/两级或三级联立走 renderLinked，之前这里没有 3号卡，
     所以用户默认模式点分析后根本看不到 3号。现在和 renderMulti 一样，先放 3号结构解读。 */
  try {
    if (typeof COACH !== "undefined") {
      var citems = [{ lv: upName, kl: dayKl, res: day }, { lv: midName, kl: m30Kl, res: m30 }];
      if (threeLevel) citems.push({ lv: lowName, kl: m5Kl, res: m5 });
      h += COACH.multiCard(citems, { stock: (meta && meta.stock) || "", code: (meta && meta.code) || "", trade: tradeName });
    }
  } catch (e) { console.error("coach linked card", e); }
  h += rvOpConclusionCardHtml(tradeRes, tradeKl, tradeName, V ? ("联立裁决：" + V.action) : "");
  h += '<details class="analysis-detail" id="detailAnalysis" open><summary>详细分析 · 联立裁决 / 各级结构 / 区间套 / 图表</summary>';
  // ---- v1.60.9：自动配级别说明常驻结果页（只在本轮自动配级别时出现，手动联立不显示）----
  if (meta.autoInfo) {
    h += '<div class="card" style="border-left:4px solid #2f7d5e;background:#f3faf5">' +
         '<div style="font-size:13px;line-height:1.65">本次自动配级别：' + esc(meta.autoInfo) + '</div></div>';
  }
  // ---- 联立裁决（放最前，这是用户最需要看的一句）----
  h += '<div class="card"><div class="lvl-title">' + (threeLevel ? "三层级别联立" : "两级级别联立") + ' · ' + esc(meta.stock) +
       '<small> · ' + esc(upName) + ' → ' + esc(midName) + (threeLevel ? ' → ' + esc(lowName) : '') + '</small></div>';
  if (V) {
    const dc = V.day_dir === "多" ? "#d93025" : V.day_dir === "空" ? "#137333" : "#5f6368";
    h += '<div style="background:#f1f6fe;border-left:3px solid #1a73e8;border-radius:6px;padding:10px 12px;margin-bottom:10px">';
    h += '<div style="font-size:13px;font-weight:700;margin-bottom:6px">联立裁决：' + esc(upName) + V.day_dir +
         ' · ' + esc(midName) + V.m30_dir + (threeLevel ? ' · ' + esc(lowName) + V.m5_dir : '') + '</div>';
    h += '<div style="font-size:12px;color:#3c4043;line-height:1.7;margin-bottom:6px">' + esc(V.trend_basis) + '</div>';
    for (const n of V.notes) h += '<div style="font-size:11px;color:#5f6368;line-height:1.7">· ' + esc(n) + '</div>';
    h += '<div style="margin-top:8px;font-size:12px;font-weight:600;color:#1a73e8;line-height:1.7">→ ' + esc(V.action) + '</div>';
    h += '</div>';
  }
  /* v1.60.322 自动配级别 / 两三级联立路径同样披露各级均线状态共振（只披露，不改裁决） */
  {
    var _lk = [{ lv: upName, res: day }, { lv: midName, res: m30 }];
    if (threeLevel) _lk.push({ lv: lowName, res: m5 });
    var _lm = _lk.map(function(x){ var m = (x.res && x.res.ma_system) || {}; return { lv: x.lv, kiss: m.kiss || '—' }; });
    if (_lm.some(function(x){ return x.kiss !== '—'; })) {
      var _lc = {};
      _lm.forEach(function(x){ _lc[x.kiss] = (_lc[x.kiss] || 0) + 1; });
      var _lt = Object.keys(_lc).sort(function(a, b){ return _lc[b] - _lc[a]; })[0];
      var _lsame = _lc[_lt] === _lm.length;
      h += '<div style="font-size:11px;color:' + (_lsame ? '#137333' : '#b26a00') + ';line-height:1.6;margin:-4px 0 8px 2px">均线共振：' +
        _lm.map(function(x){ return esc(x.lv) + esc(x.kiss); }).join(' · ') +
        (_lsame ? '　→ 各级同档，趋势一致'
          : '　→ 仅 ' + _lc[_lt] + '/' + _lm.length + ' 级为' + esc(_lt) + '，级别分歧：小级别给方向、大级别定仓位') +
        '</div>';
    }
  }
  h += rvLevelFitHtml([{ lv: upName, kl: dayKl, res: day },
    { lv: midName, kl: m30Kl, res: m30 }]
    .concat(threeLevel ? [{ lv: lowName, kl: m5Kl, res: m5 }] : []));
  // ---- 同结构分解说明（用户明确要求：涉及同结构分解就标出来，并讲清依据）----
  {
    const dFirst = dayKl.length ? dayKl[0].date : "", dLast = dayKl.length ? dayKl[dayKl.length-1].date : "";
    const mFirst = m30Kl.length ? m30Kl[0].date : "", mLast = m30Kl.length ? m30Kl[m30Kl.length-1].date : "";
    const kFirst = (m5Kl && m5Kl.length) ? m5Kl[0].date : "", kLast = (m5Kl && m5Kl.length) ? m5Kl[m5Kl.length-1].date : "";
    const f = x => esc(String(x || "").slice(0, 16));
    h += '<div class="card"><h2>同结构分解（区间套）· 本次实际用法</h2>';
    h += '<div style="background:' + (threeLevel ? "#e8f5e9" : "#fff3e0") + ';border-left:3px solid ' +
         (threeLevel ? "#2e7d32" : "#e65100") + ';border-radius:6px;padding:8px 10px;font-size:12px;line-height:1.7;margin-bottom:8px">';
    h += '<b>' + (threeLevel ? "本次为真三层同结构分解" : "本次为两级同结构分解（方向 + 买卖点，第三级确认未做）") + '</b>：' +
         esc(upName) + ' → ' + esc(midName) + (threeLevel ? ' → ' + esc(lowName) : '') + '</div>';

    h += '<div style="font-size:12px;line-height:1.8;color:#333">';
    h += '<div style="font-weight:700;margin:2px 0 4px">分解依据（' + (threeLevel ? "三个级别" : "两个级别") + '跑的是同一套流水线）</div>';
    h += '<div>· <b>不换算法</b>：每个级别都走 K线包含处理 → 分型 → 笔 → 线段 → 中枢 → 背驰 → 三类买卖点，参数一致，不存在"大级别一套、小级别另一套"。</div>';
    h += '<div>· <b>上级别只定方向</b>：' + esc(upName) + ' 的中枢位置与走势类型决定做多、做空还是观望，不负责挑点。</div>';
    h += '<div>· <b>中级别找买卖点</b>：' + esc(midName) + ' 的背驰段给出候选买卖点。</div>';
    if (threeLevel) h += '<div>· <b>小级别精确定位</b>：' + esc(lowName) + ' 重跑同一套流水线，其背驰点时间戳必须落在上级别背驰窗口内，才算区间套通过。</div>';
    h += '<div>· <b>时间不覆盖就标未通过</b>：小级别数据不覆盖信号日期时，直接标「时间未覆盖」，不拿别的时段的分钟数据冒充确认。</div>';
    h += '</div>';

    h += '<div style="font-size:11px;color:#5f6368;line-height:1.7;margin-top:8px;padding-top:8px;border-top:1px dashed #e0e0e0">';
    h += '数据覆盖　' + esc(upName) + ' ' + dayKl.length + ' 根（' + f(dFirst) + ' ~ ' + f(dLast) + '）';
    h += '　·　' + esc(midName) + ' ' + m30Kl.length + ' 根（' + f(mFirst) + ' ~ ' + f(mLast) + '）';
    if (threeLevel) h += '　·　' + esc(lowName) + ' ' + m5Kl.length + ' 根（' + f(kFirst) + ' ~ ' + f(kLast) + '）';
    h += '</div>';
    if (!threeLevel) {
      h += '<div style="font-size:11px;color:#b26a00;margin-top:6px;line-height:1.7">' +
           '当前缺 ' + esc(lowName) + ' 数据，只能做两级联立。要再加一级请勾上第三个级别（如 30分钟 或 5分钟）并拉到对应数据。</div>';
    }
    h += '</div>';
  }

  // ---- 三层结构各一卡 ----
  h += '<div style="display:grid;gap:8px">';
  h += '<div>' + structCard(day, dayKl, "① " + esc(upName) + "（大级别·定方向）", upName) + '</div>';
  h += '<div>' + structCard(m30, m30Kl, "② " + esc(midName) + "（找买卖点）", midName) + '</div>';
  if (threeLevel) h += '<div>' + structCard(m5, m5Kl, "③ " + esc(lowName) + "（精确定位）", lowName) + '</div>';
  h += '</div>';
  h += '</div>';

  // ---- 课程判据（分级）——默认三级联立走的就是这条路径，卡片必须在这里也有 ----
  {
    const cmItems = [{ lv: upName, res: day }, { lv: midName, res: m30 }];
    if (threeLevel) cmItems.push({ lv: lowName, res: m5 });
    h += courseCardLevels(cmItems);
  }

  // ---- 区间套逐层确认表 ----
  const tc = (day.triple_level_confirm || []);
  if (tc.length) {
    h += '<div class="card"><h2>区间套逐层确认</h2>';
    /* v1.60.239 区间套表按「同点」口径重写：
       ① 列名取链路里真实的级别名（chain[i].level 来自 la.meta.level），不再写死 30分钟/5分钟；
       ② 状态值已经由 v239 改成语义化的「同点背驰 / 未确认 / 不适用（候选不在该背驰段内）/
          不再取证（上一层未成立）/ 未提供」，旧版只认「背驰同向」，于是整张表全是「—」，
          等于把引擎给的证据全吞了；
       ③ 每层把「背驰点日期·价位、与本级别极值差几天」的 detail 露出来，页面才能核对同不同点。 */
    h += '<div style="font-size:11px;color:#70757a;margin-bottom:8px">区间套不是「时间覆盖」就算过：低级别必须在本级别同一个转折点上背驰（价位同点）。' +
      '标「同点背驰」= 拿到了同一个点的次级别背驰；「未确认」= 段内有同向背驰但不在这个价位上；' +
      '「不适用」= 该候选根本不在本级别背驰段里；「不再取证」= 上一层已不成立，逐层向内就不必再看。</div>';
    h += '<table style="width:100%;border-collapse:collapse;font-size:11px">';
    const _lvlName = (cc, i, dflt) => { const x = (cc.chain || [])[i]; return (x && x.level) ? x.level : dflt; };
    const _l1n = tc[0] ? _lvlName(tc[0], 0, midName) : midName;
    const _l2n = tc[0] ? _lvlName(tc[0], 1, lowName) : lowName;
    h += '<tr style="color:#70757a"><td style="padding:4px">信号</td><td>' + esc(_l1n) + '</td><td>' + esc(_l2n) + '</td><td>结论</td></tr>';
    for (const c of tc) {
      const ch = c.chain || [];
      const cell = (i) => {
        const x = ch[i];
        if (!x) return { st: '—', col: '#70757a', det: '' };
        const st = String(x.status || '—');
        const col = (st === '同点背驰') ? '#137333'
          : (st === '未确认') ? '#b26a00'
          : (st.indexOf('不适用') === 0 || st.indexOf('不再取证') === 0 || st.indexOf('未提供') === 0) ? '#5f6368'
          : '#b26a00';
        return { st: st, col: col, det: String(x.detail || '') };
      };
      // 不能写 String(c.status).indexOf('通过') >= 0 —— "未通过"里也含"通过"两个字，
      // 会把「时间未覆盖」的条目判成通过。只认布尔字段。
      const okAll = c.passed === true;
      const a1 = cell(0), a2 = cell(1);
      h += '<tr style="border-top:1px solid #f1f3f4"><td style="padding:5px">' + esc(c.type) + ' ' + esc(String(c.date || '').slice(0, 10));
      if (a1.det) h += '<div style="font-size:10px;color:#9aa0a6">' + esc(a1.det.slice(0, 90)) + '</div>';
      if (a2.det) h += '<div style="font-size:10px;color:#9aa0a6">' + esc(a2.det.slice(0, 90)) + '</div>';
      h += '</td>';
      h += '<td style="color:' + a1.col + '">' + esc(a1.st) + '</td>';
      h += '<td style="color:' + a2.col + '">' + esc(a2.st) + '</td>';
      h += '<td style="color:' + (okAll ? '#137333' : '#5f6368') + ';font-weight:600">' + (okAll ? '通过' : '未通过') + '</td></tr>';
    }
    h += '</table></div>';
  }

  // ---- 小级别买卖点/背驰/进阶 ----
  /* v1.60.284 交易级别(m30)三层断链提示，排在买卖点卡之前；三级时 m5 单独再判一次 */
  try { if (typeof layerConsistencyBanner === "function") h += layerConsistencyBanner(m30); } catch(e) { console.error("layer banner linked30", e); }
  if (threeLevel) { try { if (typeof layerConsistencyBanner === "function") h += layerConsistencyBanner(m5); } catch(e) { console.error("layer banner linked5", e); } }
  h += '<div class="card">' + candsBlock(m30, midName) + '</div>';
  if (threeLevel) h += '<div class="card">' + candsBlock(m5, lowName) + '</div>';
  h += '<div class="card">' + divBlock(m30, midName) + '</div>';
  h += '<div class="card">' + advBlock(m30, midName) + '</div>';
  h += rvAdviseSetHtml(tradeRes, tradeKl, tradeName, tradeName + "·交易级别", "执行计划");
  h += '<div class="card">' + shortBlock(day, dayKl, m30, m30Kl, true) + '</div>';

  // ---- 图 ----
  h += '<div class="card"><h2>' + esc(upName) + '结构图</h2><div class="chart" id="chart1"></div></div>';
  h += '<div class="card"><h2>' + esc(midName) + '结构图</h2><div class="chart" id="chart2"></div></div>';
  if (threeLevel) h += '<div class="card"><h2>' + esc(lowName) + '结构图</h2><div class="chart" id="chart3"></div></div>';
  /* 三层联立同样只导大级别（日线/周线）报告 */
  try { h += SUBAGENT.panelAnalysis(day, dayKl, { stock: (meta && meta.stock) || "", code: (meta && meta.code) || "", level: upName }); }
  catch (e) { console.error("subagent panel", e); }
  h += '</details>';
  R.innerHTML = h;
  try {
    renderChart($("chart1"), day, dayKl);
    renderChart($("chart2"), m30, m30Kl);
    if (threeLevel) renderChart($("chart3"), m5, m5Kl);
  } catch(e) { console.error(e); }
  try { setTimeout(coachReveal, 0); } catch (e) { __diag(e, "silent"); }
}
var RV_UNIVERSE = [
 {code:"002080",name:"中材科技",dir:"电子布",entry:35.21,stop:33.75,target:40.29,note:""},
 {code:"600176",name:"中国巨石",dir:"电子布",entry:29.03,stop:28.10,target:32.53,note:""},
 {code:"688235",name:"百济神州",dir:"创新药",entry:274.05,stop:255.77,target:282.97,note:""},
 {code:"300274",name:"阳光电源",dir:"光伏",entry:85.14,stop:83.12,target:90.25,note:""},
 {code:"601012",name:"隆基绿能",dir:"光伏",entry:12.47,stop:11.75,target:13.37,note:""},
 {code:"600547",name:"山东黄金",dir:"黄金",entry:26.59,stop:25.59,target:27.33,note:""},
 {code:"601899",name:"紫金矿业",dir:"黄金",entry:29.48,stop:28.12,target:32.35,note:""},
 {code:"600938",name:"中国海油",dir:"油气",entry:30.98,stop:29.00,target:33.63,note:""},
 {code:"600150",name:"中国船舶",dir:"并购重组",entry:35.38,stop:34.74,target:37.41,note:""},
 {code:"603986",name:"兆易创新",dir:"半导体",entry:263.15,stop:281.86,target:240.00,note:"",avoid:true}
];
var RV_RULES = [
 {id:"R6",name:"外围映射",body:"费城半导体单日跌幅 ≥8% → 次日A股半导体/存储/光模块低开概率高；低开≤5%且有承接→错杀修复；低开>7%且无量→趋势下跌。",dir:"半导体"},
 {id:"R7",name:"板块分化",body:"单板块单日涨停≥15家 → 次日分化概率高，只做最先涨停+连板最高的前排，后排不参与。",dir:"光伏"},
 {id:"R8",name:"政策对冲",body:"外盘暴跌与国内产业金融利好同日出现 → 指数基准情景为“低开分化”而非单边下跌，仓位降至5成以下并聚焦逻辑独立方向。",dir:"全局"},
 {id:"R9",name:"四维复盘",body:"每日复盘固定顺序：指数情绪→基本面→消息面（按发布时间）→政策面→缠论技术面→情景推演→标的分档→回避清单。",dir:"全局"}
];
var RV_KEYS = "ct_signals_v1";




/* v1.60.12 事件标签全集 */
/* 复盘页「今日事件标签」是动态生成的（涨停池行业分布），刷新一次就重排一遍。
   以前只存勾选布尔表，冷启动时界面还是 6 个写死标签、对不上名字，等于没存住。
   这里把「标签全集 + 显示名」也存下来，下次打开先原样重建再打勾。 */





/* ---- 联网刷新：把复盘面板的"死数据"换成真实行情 ---- */
var RV_LIVE_QUOTE = {};   // code -> {price, pct, name}
var RV_LIVE_TS = 0;        // 这批现价的刷新时间戳（落盘用，退出后能标出「上次刷新」）
var RV_LIVE_STALE = false; // true = 这批现价是启动时从本地恢复的，不是本次刷新
var RV_SAVE_TRIES = 0;









/* ===== v1.60.4 分析页的「现价」必须是查询那一刻的实时报价 =====
   以前操作建议里的价格取 d.meta.last_close（最后一根 K 线收盘）——盘中看盘时那是
   昨天（或上一根分钟）的价，跟着它算「距买区多远 / 距止损剩多少」全是错的。
   这里单独存一份快照：拉 K 线之后顺手打一次腾讯报价，失败就老实回落收盘价并标出来。 */
var RV_SPOT = { code: "", price: null, pct: 0, t: 0 };   // 当前正在看的这一只
var RV_SPOT_TTL = 30 * 60 * 1000;                        // 30 分钟外的快照不再冒充"现价"（午休/隔夜会过期）


/* 快照优先级：本次分析刚抓的 → 复盘/选股刷新出来的批量报价 → 都没有才返回 null（调用方回落收盘） */

/* 单只快照：一次请求，失败静默返回 null，绝不阻断分析（主线是 K 线，价格只是标注） */

/* 价格 + 口径标签一次给全，免得每处各写一遍回落逻辑 */


/* ===== v1.56.11 取数健壮层 =====
   真机实测（2026-11-13 08:59）：东财 push2/push2his 整段连接被拒、腾讯与新浪偶发返回空，
   旧代码直接把空串丢进 JSON.parse，用户看到的是 "Unexpected end of JSON input"。
   这里做三件事：①空响应自动重试一次 ②错误信息改成能看懂的中文 ③JSON 解析前先判空。 */



/* v1.56.14 取数链路自检：把 6 条关键接口逐条串行打一遍，
   逐条列出「耗时 / 字节 / 头 40 字」，失败时给出底层原因（HTTP 码、超时、DNS）。
   串行是为了不自己把并发队列占满，测出来的才是链路真实状态。 */



/* 腾讯指数快照：f[3]=现价 f[4]=昨收 f[34]=最低 f[37]=成交额(万元)。
   东财 K线可用时优先东财（有前一日最低），否则用腾讯快照 + 新浪日线补昨日最低。 */

/* 昨日最低（风控线）：新浪日线倒数第二根的最低价（parseKline 统一成 CSV：日期,开,高,低,收,量） */

/* 涨停池：当日为空（盘前/周末/节假日）时自动回退到上一个交易日，最多退 4 次。
   真机 08:59 那次「涨停池解析失败」就是当日池子为空导致的。 */
var RV_ZT_DATE = "", RV_ZT_FALLBACK = 0;





/* 腾讯外盘（qt.gtimg.cn/q=hf_XAU,hf_CL）：字段 [0]=现价、[1]=涨跌%。
   两个品种字段位一致，比新浪那套（原油昨结在 f[7]、黄金在 f[1]）省事，优先用这个；
   新浪接口有时会 403，作为兜底。 */


/* 东财涨停池：data.tc 是涨停家数，pool 每项带 hybk（所属行业板块）。
   之前这三项一直标"需手填"，其实公开接口是有的，只是没找。 */


/* 费城半导体：腾讯 usSOX 查不到，但 usSOXX（iShares 费半 ETF）有报价，
   与 SOX 指数走势高度同步，作为隔夜涨跌代理。返回值为涨跌%。 */



/* ===== 配置读写层（v1.56）=====
   WebView 的 localStorage 写入在进程被强杀时可能来不及落盘，用户反馈"退出后设置被清空"。
   这里把每次写同步镜像到原生 SharedPreferences，读取时 localStorage 为空则回读原生副本。 */
function nvSet(k, v){
  try { window.localStorage.setItem(k, v); } catch (e) { __diag(e, "silent"); }
  try { NATIVE.saveSetting(k, String(v)); } catch (e) { __diag(e, "silent"); }
}
function nvGet(k){
  try { var v = window.localStorage.getItem(k); if (v !== null && v !== "") return v; } catch (e) { __diag(e, "silent"); }
  try { var n = NATIVE.getSetting(k); if (n) return n; } catch (e) { __diag(e, "silent"); }
  return null;
}
/* v1.60.359：定时任务与流水线状态的 7 个 key。旧版只写 localStorage，进程被回收时
   来不及落盘 → 下次进来读到空数组，又把用户改过的时间/开关冲回内置默认。 */
var WF_TASK_KEYS = ["ct_wf_sched", "ct_wf_alerts", "ct_wf_pipe_cfg", "ct_wf_w10_run",
  "ct_wf_w10_pool", "ct_wf_w10_keep", "ct_wf_w10_pick"];
window.__nvSyncAll = function(){
  try {
    var keys = [RV_KEYS, RV_UNI_KEY, RV_PANEL_KEY, RV_HOT_KEY, RV_TRADE_KEY, AG_CFG_KEY, SRC_CFG_KEY,
      "chan_hold_auto_v1", "chan_hold_auto_last_v1"].concat(WF_TASK_KEYS);             /* v1.60.358 巡检设置；v1.60.359 全部任务 key */
    for (var i = 0; i < keys.length; i++){
      var v = null;
      try { v = window.localStorage.getItem(keys[i]); } catch (e) { __diag(e, "silent"); }
      if (v) NATIVE.saveSetting(keys[i], v);
    }
  } catch (e) { __diag(e, "silent"); }
};





var RV_UNI_KEY = "ct_universe_v1";





/* 用缠论结构生成点位：
   现价在中枢上方 → 触发价取 ZG（回抽不破即三买位），止损放 ZD，目标 GG 之上留一档；
   现价在中枢下方 → 触发价取 ZD（反弹确认位），止损放 DD，目标 ZG；
   中枢内         → 触发价取 ZD，止损 DD，目标 ZG。 */


/* 由缠论结构推操作建议：位置决定仓位，不给"涨了再说"这种含糊话。
   仓位分级可解释（与标的库 rvPlanFromBox 同一套点位口径）：
     中枢上方且未失效 → 三买候选，等回抽不破上沿，3–5 成
     中枢内部         → 下沿买上沿卖，2–3 成
     中枢下方且未失效 → 未收复上沿，只观察，0–1 成
     中枢已失效       → 点位不可执行，0 成，仅记录 */
/* v1.60.305 结构上限接进四档：先把「0–3 成」「5 成」这类仓位文案解析成数字上限，
   再由递归链的 rec_chain.bias.cap 压顶。做T仓位（T 仓/半仓滚动）不是结构仓位，跳过。 */
/* v1.60.305 持仓中的动态上限：结构上限是「最多能开多少」，持仓状态下还要加两道禁止——
   浮亏不加仓（摊平是亏钱最快的做法）、已出卖点或跌破锚定 ZD 直接归零（只减不加）。
   持仓数据读 chan_rv_trade_v1（持仓页登记的同一份），不另建一套。 */






/* ============ T+0 做T建议（推荐 / 复盘标的 / 查询分析 共用一个判定） ============
   依据 t0-trading：大级别买点成立做正T，无买点或转弱只做反T，中阴阶段禁做，中枢失效只做反弹。
   日内执行细节（分时白黄线、9:30-10:00 波动段）无法从日线推出，这里只给结构层面的区间与纪律，
   不给假的"分时强弱"。 */
/* ===== v1.56.6 A股配色：涨/盈=红，跌/亏=绿，平=灰 ===== */
var UP_C = "#c62828", DN_C = "#2e7d32", FL_C = "#666";
function plColor(v){ if (!isFinite(v)) return FL_C; return v > 0 ? UP_C : (v < 0 ? DN_C : FL_C); }

/* ===== v1.56.6 四周期操作建议：与 adv/T+0 共用同一中枢(ZG/ZD/GG/DD)与同一级别 ===== */
function maAt(kl, n){
  if (!kl || kl.length < n || n <= 0) return null;
  var s = 0;
  for (var i = kl.length - n; i < kl.length; i++) s += kl[i].close;
  return s / n;
}
/* v1.60.305：把「下跌序列」的判据从窗口启发式改成原文递归口径。
   原文：下跌趋势由「同级别中枢依次下移」构成（两个同级别中枢即可构成趋势）。
   这里逐座回溯，不设固定窗口、不用「相对跌幅百分比」：
     ① 相邻两座：前一座的 ZG、ZD 都高于后一座 → 才是向下推进；
     ② 两座重叠率 ≤ 60% 才算「推进了一步」；重叠过多是同一中枢的延伸/扩张，不算新的一段；
     ③ 锚点之后又出现 ZG、ZD 同时抬高的中枢 → 下跌已被向上破坏、走势转折，不再按旧趋势判。
   返回 steps（下移步数）、中枢链文本、是否已转折。 */






/* 压顶：主建议 + 四档逐项，超过上限就改文案并留原档，页面必须能看见「被压了」。 */


/* ===== v1.60.61 主口径中枢的唯一实现 =====
   原文口径是段中枢（线段 = 次级别走势类型，第 63 课）；段不足时退主口径，再退笔中枢。
   这条链在页面上原本有三份手抄：分析页 rvCtxFromAnalysis、选股 rvStructOf、复盘标的库 rvUniverse。
   前两处修过，复盘那处一直取 d.pivots（笔中枢）——于是同一个标的在「分析页」和「复盘标的库」里
   拿到两座不同的中枢，点位 entry/stop/target 自然不同，而两边都写着「本级别」。改为单一实现。 */
function mainPivotOf(d, price){
  var segs = (d && d.pivots_seg) || [], main = (d && d.pivots_main) || [], pens = (d && d.pivots) || [];
  var px = (isFinite(price) && price > 0) ? price : ((d && d.meta && isFinite(d.meta.last_close)) ? d.meta.last_close : null);
  /* v1.60.150 数量平衡：中枢的级别由构成单元数决定（3 段=本级别、9 段=+1 级=3×3，原文 L2528-2535）。
     旧版不管段数一律写「本级别·线段中枢」——600733 日线 10 段的那座中枢其实是上一级别，
     却被拿去当本级别定方向、判回试，回试级别因此低了一档（原文 L1345 要「该中枢级别的次级别走势」）。 */
  function lvlTag(box, chain){
    if (!box) return { src: "本级别", off: 0, warn: null };
    var t = (typeof pivotLevelTag === "function") ? pivotLevelTag(box) : null;
    if (!t) t = { offset: 0, count: box.count || 0, unit: "笔", label: "本级别", note: "" };
    var off = t.offset, cnt = t.count, unit = t.unit;
    /* v1.60.176 级别主口径：递归（原文）与笔数折算（工程）由开关决定，标签与回试级别都跟着走 */
    var std = (typeof levelStd === "function") ? levelStd() : "offset";
    var roff = (typeof box.level_recursion_off === "number") ? box.level_recursion_off : null;
    if (std === "recursion" && roff !== null) {
      var rcnt = box.count || 0, runit = (box.kind === "seg" ? "段" : "笔");
      var rsrc = (roff <= 0)
        ? ("本级别·" + (chain === "seg" ? "线段" : "主口径") + "中枢（递归 L1）")
        : ("级别+" + roff + "·" + (chain === "seg" ? "线段" : "主口径") + "中枢（在第 " + (roff + 1) + " 层递归中枢内）");
      var rwarn = (roff >= 1)
        ? ("递归口径：本中枢落在第 " + (roff + 1) + " 层递归中枢内（原文 L5486-5488 线段→中枢→走势类型）。"
          + "回试须按 +" + roff + " 级的次级别走势取；笔数折算口径在此判 +" + t.offset + "，两套不同处已标注")
        : null;
      if (roff !== t.offset && roff >= 1) rwarn = (rwarn || "") + "；折算口径：" + t.label;
      return { src: rsrc, off: roff, warn: rwarn, std: std, off_offset: t.offset, cnt_rcnt: rcnt };
    }
    var src;
    if (chain === "pen") src = (off <= 0 ? "回退·笔中枢（次级别）" : "级别+" + off + "·笔中枢（" + cnt + " " + unit + " = 3×3" + (off > 1 ? "×3" : "") + "）");
    else if (off <= -1) src = "次级别·" + (chain === "seg" ? "线段" : "主口径") + "中枢（" + cnt + " " + unit + " < 3）";
    else if (off === 0) src = (chain === "seg" ? "本级别·线段中枢" : "本级别·主口径中枢");
    else src = "级别+" + off + "·" + (chain === "seg" ? "线段" : "主口径") + "中枢（" + cnt + " " + unit + " = 3×3" + (off > 1 ? "×3" : "") + "）";
    var warn = null;
    if (off >= 1) {
      warn = "数量平衡：锚定中枢 " + cnt + " " + unit + " 已够 +" + off + " 级（9 " + unit + " = 3×3 = 上一级别盘整，原文 L2532-2535）；"
        + "这一行写「本级别」是旧口径的错，回试判据（原文 L1345 要该中枢级别的次级别走势）跟着低 " + (off + 1) + " 档，只作参考";
    }
    return { src: src, off: off, warn: warn };
  }
  function distOf(box, p){
    if (!box || !isFinite(p) || p <= 0) return null;
    if (p > box.ZG) return (p - box.ZG) / p * 100;
    if (p < box.ZD) return (box.ZD - p) / p * 100;
    return 0;
  }
  function fmtBox(box){ return box.ZD.toFixed(2) + "~" + box.ZG.toFixed(2); }
  /* v1.60.222：段中枢可能是一座很多年前的老箱体（2021–2026 的日线巨型段只构出一座
     4.58~4.81），现价 9.00 时仍把它当“本级别中枢”，会给出要跌 46% 才成交的买区。
     这时优先回退到最近的笔中枢（次级别近似），但只在笔中枢确实更靠近现价、且仍延伸到
     最近几笔时才回退；否则保留段中枢并明确标“已远离”，不用一个更老的箱体替换。
     这条只影响“当前点位锚定”，不改走势类型/背驰/买卖点判据。 */
  var _segBox = segs.length ? segs[segs.length - 1] : null;
  var _penBox = pens.length ? pens[pens.length - 1] : null;
  var _segDist = distOf(_segBox, px), _penDist = distOf(_penBox, px);
  var _segStale = (_segBox && _segDist !== null && _segDist > 12);
  if (segs.length && _segStale && _penBox && _penDist !== null
      && _penDist < _segDist && (_penBox.pen_end === undefined || _penBox.pen_end >= pens.length - 6)) {
    var tp = lvlTag(_penBox, "pen");
    var warnSeg = "段中枢 " + fmtBox(_segBox) + " 距现价 " + _segDist.toFixed(1) + "% 已远离；"
      + "回退最近笔中枢 " + fmtBox(_penBox) + "（距现价 " + _penDist.toFixed(1) + "%）。"
      + "笔中枢是次级别近似，只用于当前点位，不改方向判据。";
    return { pivots: pens, box: _penBox, src: tp.src + "（段中枢远离后回退）", chain: "pen",
      off: tp.off, warn: warnSeg, fallback: "seg_stale_pen" };
  }
  if (segs.length) {
    var b1 = segs[segs.length - 1], t1 = lvlTag(b1, "seg");
    var warn1 = t1.warn;
    if (_segStale) {
      warn1 = (warn1 ? warn1 + "；" : "")
        + "段中枢 " + fmtBox(b1) + " 距现价 " + _segDist.toFixed(1) + "% 已远离，"
        + "且没有更近的最近笔中枢可回退；保留段中枢只作结构参考，当前点位按 0 成、等新中枢。";
    }
    return { pivots: segs, box: b1, src: t1.src, chain: "seg", off: t1.off, warn: warn1, segStale: !!_segStale };
  }
  if (main.length) {
    var b2 = main[main.length - 1], t2 = lvlTag(b2, "main");
    return { pivots: main, box: b2, src: t2.src, chain: "main", off: t2.off, warn: t2.warn };
  }
  if (pens.length) {
    var b3 = pens[pens.length - 1], t3 = lvlTag(b3, "pen");
    return { pivots: pens, box: b3, src: t3.src, chain: "pen", off: t3.off, warn: t3.warn };
  }
  return null;
}

/* v1.60.222：多级别中枢的「上下位」必须显式校验。
   旧版各级各取各的中枢，日线 4.58~4.81 明明落在周线 5.10~6.08 下方，页面仍写
   “日线 等回踩 · 买 4.75~4.87”，等于把周线中枢下方的次级别回撤中枢当成了独立买点。
   这里只做校验与文案，不改任何级别的 ZD/ZG。 */


/* ===== v1.56.7 分析页(单级别/2-3级/4-8级)共用：结构上下文 → 操作建议 / 四周期 / T+0 ===== */

/* v1.60.3：操作建议里必须能对上现价——否则「买入 7.40–7.60」看不出离现在多远，
   也不知道该不该等。这里统一给「现价 + 距买区中值偏离」，买区中值取 adv.entry。 */
/* ==== v1.60.8 位置测算：江恩八分 / 斐波那契 / 波浪延伸目标 ==== */
var POS_GANN = [0.125, 0.25, 0.375, 0.5, 0.625, 0.75, 0.875];
var POS_GANN_NAME = ["1/8（12.5%）", "2/8（25%）", "3/8（37.5%）", "4/8（50%）", "5/8（62.5%）", "6/8（75%）", "7/8（87.5%）"];
var POS_FIB = [0.236, 0.382, 0.5, 0.618, 0.786];
var POS_FIB_NAME = ["23.6%", "38.2%", "50%", "61.8%", "78.6%"];

function posCalcLevels(hi, lo, dir) {
  hi = Number(hi); lo = Number(lo);
  if (!isFinite(hi) || !isFinite(lo) || hi <= lo || lo <= 0) return null;
  var span = hi - lo;
  var up = (dir !== "down");
  var rows = [], waves = [], i, r, px;
  for (i = 0; i < POS_GANN.length; i++) {
    r = POS_GANN[i];
    px = up ? hi - span * r : lo + span * r;
    rows.push({ group: "江恩八分", name: POS_GANN_NAME[i], r: r, price: px, key: Math.abs(r - 0.5) < 1e-9 });
  }
  for (i = 0; i < POS_FIB.length; i++) {
    r = POS_FIB[i];
    px = up ? hi - span * r : lo + span * r;
    rows.push({ group: "斐波那契", name: POS_FIB_NAME[i], r: r, price: px,
      key: Math.abs(r - 0.618) < 1e-9 || Math.abs(r - 0.382) < 1e-9 });
  }
  var base = up ? hi : lo, sign = up ? 1 : -1;
  waves.push({ name: "3 浪·保守（0.618 延伸）", price: base + sign * span * 0.618 });
  waves.push({ name: "3 浪·常规（1 倍延伸）", price: base + sign * span });
  waves.push({ name: "3 浪·强势（1.618 延伸）", price: base + sign * span * 1.618 });
  return { hi: hi, lo: lo, span: span, dir: up ? "up" : "down", rows: rows, waves: waves };
}

function posCalcVerdict(o, px) {
  if (!o) return "";
  var p = Number(px);
  if (!isFinite(p) || p <= 0) return "";
  var ratio = o.dir === "up" ? (o.hi - p) / o.span : (p - o.lo) / o.span;
  var pct = (ratio * 100).toFixed(1);
  var txt;
  if (ratio < 0) txt = (o.dir === "up" ? "还在高点之上，这段回撤尚未发生" : "还在低点之下，这段反弹尚未发生");
  else if (ratio < 0.382) txt = "回吐不足 38.2%，属强势整理";
  else if (ratio <= 0.618) txt = "回吐在 38.2%~61.8% 之间，属正常调整（50% 是关键档）";
  else if (ratio < 1) txt = "回吐超过 61.8%，涨幅已吐大半，偏弱";
  else txt = (o.dir === "up" ? "已跌回起点下方，这段上涨整体被否" : "已涨过起点上方，这段下跌整体被否");
  return "现价 " + p.toFixed(2) + " 相对这段幅度回吐 " + pct + "%：" + txt;
}

function posCalcRender(hi, lo, px, dir) {
  var o = posCalcLevels(hi, lo, dir);
  if (!o) {
    return '<div style="color:#c62828;font-size:12px;padding:8px 0">低点和高点请填数字，且高点必须大于低点、低点大于 0。</div>';
  }
  var p = Number(px), hasP = isFinite(p) && p > 0;
  var h = '<div style="margin-top:8px;font-size:11px;color:#5f6368">这段幅度 ' + o.span.toFixed(2)
    + '（' + o.lo.toFixed(2) + ' → ' + o.hi.toFixed(2) + '），'
    + (o.dir === "up" ? '按「先涨后回撤」算回撤位' : '按「先跌后反弹」算反弹位') + '。</div>';
  h += '<table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:4px">';
  h += '<tr style="background:#fafafa;color:#666"><td style="padding:5px;width:26%">体系</td><td style="padding:5px;width:28%">位置</td><td style="padding:5px;width:22%">价位</td><td>距现价</td></tr>';
  for (var i = 0; i < o.rows.length; i++) {
    var r = o.rows[i], dist = "—";
    if (hasP) {
      var d = (r.price - p) / p * 100;
      dist = (d >= 0 ? "+" : "") + d.toFixed(2) + "%";
    }
    h += '<tr style="border-top:1px solid #eee' + (r.key ? ';background:#fffde7' : '') + '">'
      + '<td style="padding:5px">' + esc(r.group) + '</td>'
      + '<td style="padding:5px">' + esc(r.name) + (r.key ? ' ★' : '') + '</td>'
      + '<td style="padding:5px"><b>' + r.price.toFixed(2) + '</b></td>'
      + '<td style="padding:5px;color:#666">' + dist + '</td></tr>';
  }
  h += '</table>';
  h += '<div style="margin-top:10px;font-size:11px;color:#5f6368">把这段当 1 浪，3 浪的延伸目标（以这段幅度为基准）：</div>';
  h += '<table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:4px">';
  h += '<tr style="background:#fafafa;color:#666"><td style="padding:5px;width:56%">目标</td><td style="padding:5px">价位</td></tr>';
  for (var k = 0; k < o.waves.length; k++) {
    var w = o.waves[k];
    h += '<tr style="border-top:1px solid #eee"><td style="padding:5px">' + esc(w.name) + '</td>'
      + '<td style="padding:5px"><b>' + w.price.toFixed(2) + '</b></td></tr>';
  }
  h += '</table>';
  var v = posCalcVerdict(o, p);
  if (v) {
    h += '<div style="margin-top:8px;padding:6px 8px;background:#eef7ee;border-left:3px solid #2e7d32;border-radius:4px;font-size:11px;color:#1b5e20">' + esc(v) + '</div>';
  }
  return h;
}

function posCalcRun() {
  var elLo = document.getElementById("posLo");
  var elHi = document.getElementById("posHi");
  var elPx = document.getElementById("posPx");
  var elDir = document.getElementById("posDir");
  var out = document.getElementById("posOut");
  if (!out) return;
  out.innerHTML = posCalcRender(elHi ? elHi.value : "", elLo ? elLo.value : "",
    elPx ? elPx.value : "", elDir ? elDir.value : "up");
}

var POS_ROOT = (typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : {}));
POS_ROOT.__POSCALC = { levels: posCalcLevels, render: posCalcRender, verdict: posCalcVerdict, run: posCalcRun };



/* v1.60.197 操作建议唯一结论：只回答「现在做什么」，不重复结构推导。
   详细分析（结构/买卖点/背驰/执行计划/图表）统一收进下方折叠区。 */


/* v1.60.198 吸收两张原文决策图：
   图1 当前走势 → 中枢之上/之下/之中 → 三买三卖是否形成 → 做/等/不操作；
   图2 一买后 30 分钟 a+A+b+B+c 的持仓链：次级别顶背驰先卖、回踩不破前低+底背驰回补、
        a2 与 c 盘整背驰回补、a3 与 a1 盘整背驰卖出、b 与 a 盘整背驰卖出。 */





/* ==== 牛牛股公式吸收层（v1.60.200） ==== */
var niuniuCore = (function(){
/* 牛牛股 · 缠论公式（2026-11-29 精简整合版）吸收层
   只吸收可验证、非未来函数的部分：
   - 公共核心的分型/笔端点 → 用引擎已确认 pens
   - 一买/二买/三买/类二买 + 一卖/二卖/三卖/类二卖 形态
   - MACD 面积背驰（MG/MR）与「底背近/顶背近」
   - 做T加/做T减
   - 主力吸货 VAR7、疯牛马线
   - 筹码分布用成交量加权近似（通达信 WINNER 需逐笔筹码，WebView 无此数据，明确标注近似）
   不吸收：FILTERX/BACKSET/REFX/BARSNEXT 等画图或未来函数；ZIG 类会漂移的买卖点。 */
'use strict';

function nz(x) { return (typeof x === 'number' && isFinite(x)) ? x : NaN; }
function px(p) { return p ? (p.dir === 'up' ? p.end_price : p.end_price) : NaN; }

function emaArr(src, n) {
  var out = new Array(src.length), k = 2 / (n + 1), prev = NaN;
  for (var i = 0; i < src.length; i++) {
    var x = nz(src[i]);
    if (!isFinite(x)) { out[i] = prev; continue; }
    prev = isFinite(prev) ? (x * k + prev * (1 - k)) : x;
    out[i] = prev;
  }
  return out;
}
function smaArr(src, n, m) {
  var out = new Array(src.length), prev = NaN;
  for (var i = 0; i < src.length; i++) {
    var x = nz(src[i]);
    if (!isFinite(x)) { out[i] = prev; continue; }
    prev = isFinite(prev) ? ((m * x + (n - m) * prev) / n) : x;
    out[i] = prev;
  }
  return out;
}
function hhv(src, n, i) { var v = -Infinity; for (var j = Math.max(0, i - n + 1); j <= i; j++) if (isFinite(src[j])) v = Math.max(v, src[j]); return isFinite(v) ? v : NaN; }
function llv(src, n, i) { var v = Infinity; for (var j = Math.max(0, i - n + 1); j <= i; j++) if (isFinite(src[j])) v = Math.min(v, src[j]); return isFinite(v) ? v : NaN; }

function macdParts(kl) {
  var c = kl.map(function (k) { return k.close; });
  var dif = [], dea = [], hist = [], i;
  var e12 = emaArr(c, 12), e26 = emaArr(c, 26);
  for (i = 0; i < c.length; i++) dif[i] = e12[i] - e26[i];
  dea = emaArr(dif, 9);
  for (i = 0; i < c.length; i++) hist[i] = 2 * (dif[i] - dea[i]);
  var jc = [], sc = [];
  for (i = 0; i < c.length; i++) {
    jc[i] = i > 0 && dif[i - 1] < dea[i - 1] && dif[i] >= dea[i];
    sc[i] = i > 0 && dif[i - 1] > dea[i - 1] && dif[i] <= dea[i];
  }
  var sumFrom = function (from, to) { var s = 0; for (var j = Math.max(0, from); j <= to; j++) s += (hist[j] || 0); return s; };
  var lastJC = -1, lastSC = -1, lastMg = NaN, lastMr = NaN;
  var mgAt = [], mrAt = [], bottomDiv = [], topDiv = [];
  for (i = 0; i < c.length; i++) {
    if (jc[i]) {
      var mg = (lastSC >= 0) ? Math.abs(sumFrom(lastSC, i)) + hist[i] : NaN;
      if (isFinite(mg)) {
        if (isFinite(lastMg) && mg < lastMg) bottomDiv.push(i);
        lastMg = mg;
      }
      mgAt.push({ i: i, v: mg });
      lastJC = i;
    }
    if (sc[i]) {
      var mr = (lastJC >= 0) ? Math.abs(sumFrom(lastJC, i)) - hist[i] : NaN;
      if (isFinite(mr)) {
        if (isFinite(lastMr) && mr < lastMr) topDiv.push(i);
        lastMr = mr;
      }
      mrAt.push({ i: i, v: mr });
      lastSC = i;
    }
  }
  return { dif: dif, dea: dea, hist: hist, jc: jc, sc: sc, bottomDiv: bottomDiv, topDiv: topDiv,
    mgAt: mgAt, mrAt: mrAt,
    lastBottomDiv: bottomDiv.length ? bottomDiv[bottomDiv.length - 1] : -1,
    lastTopDiv: topDiv.length ? topDiv[topDiv.length - 1] : -1 };
}

function accumParts(kl) {
  var low = kl.map(function (k) { return k.low; }), high = kl.map(function (k) { return k.high; }), close = kl.map(function (k) { return k.close; });
  var n = kl.length; var var1 = [], smad = [], var2 = [], var3 = [], var4 = [], var5 = [], var7 = [];
  for (var i = 0; i < n; i++) {
    var1[i] = i > 0 ? low[i - 1] : NaN;
    smad[i] = nz(Math.max(low[i] - var1[i], 0));
  }
  var smadn = smaArr(smad, 3, 1);
  var absd = smaArr(kl.map(function (k, i) { return Math.abs(k.low - (i > 0 ? kl[i - 1].low : k.low)); }), 3, 1);
  for (i = 0; i < n; i++) var2[i] = (smadn[i] > 0) ? (absd[i] / smadn[i] * 100) : 0;
  var e2 = emaArr(var2, 3);
  for (i = 0; i < n; i++) var3[i] = e2[i] * 10;
  for (i = 0; i < n; i++) { var4[i] = llv(low, 38, i); var5[i] = hhv(var3, 38, i); }
  var raw = [];
  for (i = 0; i < n; i++) raw[i] = (low[i] <= var4[i]) ? ((var3[i] + var5[i] * 2) / 2) : 0;
  var e3 = emaArr(raw, 3);
  for (i = 0; i < n; i++) var7[i] = e3[i] / 618;
  var last = n - 1;
  var recentMax = 0; for (i = Math.max(0, n - 5); i < n; i++) recentMax = Math.max(recentMax, var7[i] || 0);
  /* 疯牛马线：主线→本→急→稳→投→散→集→马线，逐层 EMA(HHV(...,21),k) */
  var main = emaArr(emaArr(close, 1), 5);
  var ben = emaArr(main.map(function (_, i) { return hhv(main, 5, i); }), 1);
  var ji = emaArr(ben.map(function (_, i) { return hhv(ben, 21, i); }), 1);
  var wen = emaArr(ji.map(function (_, i) { return hhv(ji, 21, i); }), 2);
  var tou = emaArr(wen.map(function (_, i) { return hhv(wen, 21, i); }), 3);
  var san = emaArr(tou.map(function (_, i) { return hhv(tou, 21, i); }), 4);
  var ji2 = emaArr(san.map(function (_, i) { return hhv(san, 21, i); }), 5);
  var bull = emaArr(ji2.map(function (_, i) { return hhv(ji2, 21, i); }), 6);
  return { var7: var7, value: var7[last], recentMax: recentMax, bull: bull[last], aboveBull: close[last] >= bull[last],
    lowZone: var7[last] > 0 && var7[last] >= recentMax * 0.9 };
}

function winnerRatio(kl, price, lookback) {
  var start = Math.max(0, kl.length - (lookback || 240)), s = 0, tot = 0;
  for (var i = start; i < kl.length; i++) {
    var v = kl[i].volume || 0; tot += v;
    if (kl[i].close <= price) s += v;
  }
  return tot > 0 ? s / tot : NaN;
}

function chipParts(kl) {
  var c = kl[kl.length - 1].close;
  var w = winnerRatio(kl, c), w11 = winnerRatio(kl, c * 1.1), w09 = winnerRatio(kl, c * 0.9);
  var mainChip = emaArr([w * 70], 3)[0];
  var retail = emaArr([(w11 - w09) * 80], 3)[0];
  var mainPct = (mainChip + retail) > 0 ? mainChip / (mainChip + retail) * 100 : NaN;
  return { main: mainChip, retail: retail, mainPct: mainPct,
    profit25: winnerRatio(kl, c / 1.25) * 100, profit35: winnerRatio(kl, c / 1.35) * 100,
    approx: true };
}

function endpointArrays(pens, i) {
  var D = [], G = [], k;
  for (k = i; k >= 0; k--) { if (pens[k].dir === 'down') { D.push(pens[k].end_price); if (D.length >= 12) break; } }
  for (k = i; k >= 0; k--) { if (pens[k].dir === 'up') { G.push(pens[k].end_price); if (G.length >= 12) break; } }
  return { D: D, G: G };
}
function v(arr, i) { return (i >= 0 && i < arr.length && isFinite(arr[i])) ? arr[i] : NaN; }
function lt(a, b) { return isFinite(a) && isFinite(b) && a < b; }
function gt(a, b) { return isFinite(a) && isFinite(b) && a > b; }
function le(a, b) { return isFinite(a) && isFinite(b) && a <= b; }
function ge(a, b) { return isFinite(a) && isFinite(b) && a >= b; }
function mn(a, b) { return (isFinite(a) && isFinite(b)) ? Math.min(a, b) : NaN; }
function mx(a, b) { return (isFinite(a) && isFinite(b)) ? Math.max(a, b) : NaN; }
function and() { for (var i = 0; i < arguments.length; i++) if (!arguments[i]) return false; return true; }

function oneBuyPatterns(D, G) {
  var D1 = v(D, 1), D2 = v(D, 2), D3 = v(D, 3), D4 = v(D, 4), D5 = v(D, 5), D6 = v(D, 6), D7 = v(D, 7);
  var G1 = v(G, 0), G2 = v(G, 1), G3 = v(G, 2), G4 = v(G, 3), G5 = v(G, 4), G6 = v(G, 5), G7 = v(G, 6);
  var p = {};
  p['线1买3笔'] = and(lt(D1, mn(D2, D3)), gt(G2, mx(G1, G3)), gt(D3, D4));
  p['线1买5笔'] = and(lt(D1, mn(D2, D3)), gt(G3, mx(G2, G4)), gt(G3, G5), lt(G1, D3));
  p['线1买7笔'] = and(lt(D1, mn(D2, D3)), lt(D1, mn(D4, D5)), gt(G4, mx(G3, G5)), lt(G1, D3), lt(G2, D4));
  p['线1买9笔'] = and(lt(D1, mn(D2, D3)), lt(D1, mn(D4, D5)), gt(G5, mx(G4, G3)), lt(G1, D3), lt(G2, D4), lt(G3, D5));
  p['盘1买5笔'] = and(lt(D1, mn(D2, D3)), gt(G3, mx(G2, G1)), ge(G1, D3), lt(D1, D4));
  p['盘1买7笔'] = and(lt(D1, mn(D2, D3)), lt(D1, mn(D4, D5)), gt(G4, G3), gt(G4, mx(G1, G2)), (ge(G2, D4) || ge(G1, D3)));
  p['盘1买9笔'] = and(lt(D1, mn(D2, D3)), lt(D1, mn(D4, D5)), gt(G5, mx(G4, G6)), gt(G5, mx(G3, G2)), gt(G5, mx(G7, G1)), (ge(G1, D3) || ge(G2, D4) || ge(G3, D5)));
  p['一买五段下跌A'] = and(lt(D1, mn(D2, D3)), lt(mx(G1, G2), G3));
  p['一买七段下跌A'] = and(lt(D1, mn(D2, D3)), lt(D1, D4), lt(mx(G1, G2), G4), gt(G4, G3), ge(G2, D4), ge(G1, mx(D3, D4)), le(D2, G3), gt((G4 - D4) / G4, (G1 - D1) / G1));
  p['一买九段下跌A'] = and(lt(D1, mn(D2, D3)), lt(D1, mn(D4, D5)), lt(mx(G1, G2), G5), gt(G5, mx(G3, G4)), ge(G3, D5), ge(G2, mx(D4, D5)), ge(G1, mx(D4, D5)), le(D3, mn(G3, G4)), le(D2, mn(G3, G4)), gt((G5 - D5) / G5, (G1 - D1) / G1));
  p['一买九段下跌B'] = and(lt(D1, mn(D2, D3)), lt(D1, mn(D4, D5)), lt(mx(G1, G2), G5), gt(G5, mx(G3, G4)), ge(G3, D5), ge(G2, mx(D4, D5)), ge(G1, mx(D4, D5)), le(D3, mn(G3, G4)), le(D2, mn(G3, G4)), lt((G5 - D5) / G5, (G1 - D1) / G1));
  p['一买11段下跌A'] = and(lt(D1, mn(D2, D3)), lt(D1, mn(D4, D5)), lt(D1, D6), lt(mx(G1, G2), G6), gt(G6, mx(G3, G4)), gt(G6, G5), ge(G4, D6), ge(G3, mx(D6, D5)), ge(G2, mx(D6, D5)), ge(G1, mx(D6, D5)), le(D4, mn(G5, G4)), le(D3, mn(G5, G4)), le(D2, mn(G5, G4)), gt((G6 - D6) / G6, (G1 - D1) / G1));
  p['一买11段下跌B'] = and(lt(D1, mn(D2, D3)), lt(D1, mn(D4, D5)), lt(D1, D6), lt(mx(G1, G2), G6), gt(G6, mx(G3, G4)), gt(G6, G5), ge(G4, D6), ge(G3, mx(D6, D5)), ge(G2, mx(D6, D5)), ge(G1, mx(D6, D5)), le(D4, mn(G5, G4)), le(D3, mn(G5, G4)), le(D2, mn(G5, G4)), lt((G6 - D6) / G6, (G1 - D1) / G1));
  return p;
}

function twoBuyPatterns(D, G) {
  var D1 = v(D, 1), D2 = v(D, 2), D3 = v(D, 3), D4 = v(D, 4);
  var G1 = v(G, 0), G2 = v(G, 1), G3 = v(G, 2), G4 = v(G, 3);
  var base = and(lt(D1, G1), gt(D1, D2));
  var threeDown = and(gt(G3, G2), gt(D3, D2));
  var fiveDown = and(gt(G4, G3), gt(G4, G2), lt(D2, D3), lt(D2, D4));
  return {
    '二买AO': and(base, threeDown, gt(G1, D3), lt(D1, G2)),
    '二买B1': and(base, fiveDown, lt(G2, D4)),
    '二买B2': and(base, fiveDown, gt(G2, D4))
  };
}

function threeBuyPatterns(D, G) {
  var D1 = v(D, 1), D2 = v(D, 2), D3 = v(D, 3), D4 = v(D, 4), D5 = v(D, 5), D6 = v(D, 6);
  var G1 = v(G, 0), G2 = v(G, 1), G3 = v(G, 2), G4 = v(G, 3), G5 = v(G, 4);
  var p = {};
  var fiveUp = and(lt(D4, mn(D3, D2)), lt(mx(G2, G3), G1));
  var sevenUp = and(lt(D5, mn(D3, D2)), lt(D5, D4), gt(G4, D3), gt(G2, mx(D3, D4)), le(D2, mn(G4, G3)), lt(mx(G4, G3), G1), gt(G1, G2));
  var nine = and(lt(D6, mn(D5, D4)), lt(D6, mn(D3, D2)), gt(G1, mx(G2, D3)), gt(G1, mx(G4, G5)), gt(mn(G4, G5), D4), gt(mn(G4, G5), D3), gt(mn(G4, G5), D2), lt(mx(D4, D5), G4), lt(mx(D4, D5), G3), lt(mx(D4, D5), G2), gt(v(D, 0), mn(G4, G5)));
  p['三买A'] = and(fiveUp, le(D2, G3), gt(v(D, 0), mn(G2, G3)));
  p['三买B'] = and(lt(D3, D2), lt(D2, D1), lt(G2, G1), gt(v(D, 0), G2));
  p['三买C'] = and(sevenUp, gt(v(D, 0), mn(G4, G3)));
  p['三买D'] = nine;
  return p;
}

function classTwoBuyPatterns(D, G) {
  var D1 = v(D, 1), D2 = v(D, 2), D3 = v(D, 3), D4 = v(D, 4);
  var G1 = v(G, 0), G2 = v(G, 1);
  return {
    '类二买AO': and(lt(D1, G1), lt(D3, D2), lt(D3, D1), lt(D3, D4), gt(G2 - D3, G2 - D2), gt(G2 - D3, G1 - D1))
  };
}

function oneSellPatterns(D, G) {
  var D1 = v(D, 0), D2 = v(D, 1), D3 = v(D, 2), D4 = v(D, 3), D5 = v(D, 4);
  var G1 = v(G, 1), G2 = v(G, 2), G3 = v(G, 3), G4 = v(G, 4), G5 = v(G, 5), G6 = v(G, 6), G7 = v(G, 7), G8 = v(G, 8);
  var p = {};
  p['线1卖3笔'] = and(lt(D2, mn(D1, D3)), gt(G1, mx(D1, G3)), gt(G1, G2));
  p['线1卖5笔'] = and(gt(G1, mx(G2, G3)), gt(G1, D1), lt(D3, mn(D2, D1)), gt(D1, G3));
  p['盘1卖5笔'] = and(gt(G1, mx(G2, G3)), gt(G1, D1), lt(D3, mn(D2, D1)), le(D1, G3));
  p['盘1卖7笔'] = and(lt(D4, mn(D3, D2)), lt(D4, D1), gt(G1, mx(G2, G3)), gt(G1, G4), (le(D1, G3) || le(D2, G4)));
  p['盘1卖9笔'] = and(lt(D5, mn(D3, D4)), lt(D5, mn(D1, D2)), gt(G1, mx(G2, G3)), gt(G1, mx(G4, G5)), (le(D1, G3) || le(D2, G4) || le(D3, G5)));
  p['T减57段'] = and(lt(D2, mn(D4, D3)), (gt(G5, mx(G4, G3)) || gt(G6, mx(G4, G3)) || gt(G7, mx(G4, G3)) || gt(G8, mx(G4, G3))));
  p['做T减'] = and(p['T减57段'], lt(D2, mn(D3, D1)));
  return p;
}

function twoSellPatterns(D, G) {
  var D1 = v(D, 0), D2 = v(D, 1), D3 = v(D, 2), D4 = v(D, 3);
  var G1 = v(G, 1), G2 = v(G, 2), G3 = v(G, 3), G4 = v(G, 4);
  var base = and(gt(G1, D1), lt(G1, G2));
  return {
    '二卖AO': and(base, lt(G3, G2), lt(D3, D2), lt(D1, G3)),
    '二卖B1': and(base, gt(G2, G3), gt(G2, G4), lt(D4, D3), lt(D4, D2)),
    '二卖C1': and(base, gt(G2, G3), gt(G2, G4), lt(D1, mn(G3, G4)))
  };
}

function threeSellPatterns(D, G) {
  var D1 = v(D, 0), D2 = v(D, 1), D3 = v(D, 2), D4 = v(D, 3), D5 = v(D, 4), D6 = v(D, 5);
  var G1 = v(G, 1), G2 = v(G, 2), G3 = v(G, 3), G4 = v(G, 4), G5 = v(G, 5), G6 = v(G, 6), G7 = v(G, 7);
  var p = {};
  var fiveDown = and(gt(G4, mx(G2, G3)), gt(G2, G1), lt(D1, mn(D2, D3)));
  var central = and(ge(G2, D3), lt(G1, mx(D2, D3)));
  var gap = and(ge(G2, D3), lt(G1, D2));
  p['三卖A'] = and(fiveDown, central);
  p['三卖B'] = and(fiveDown, gap);
  p['三卖C'] = and(gt(G7, mx(G6, G5)), gt(mn(G6, G5), D5), gt(mn(G6, G5), D4), gt(mn(G6, G5), D3), gt(mn(G6, G5), D2), gt(G7, mx(G4, G3)), gt(G7, mx(G1, G2)), lt(mx(D5, D6), G5), lt(mx(D5, D6), G4), lt(mx(D5, D6), G3), lt(mx(D5, D6), G2), gt(G2, G1), lt(G1, mx(D5, D6)));
  p['三卖D'] = and(gt(G5, mx(G4, G3)), gt(G5, G2), lt(D1, mn(D2, D3)), lt(D1, D4), ge(G3, D4), ge(G2, mx(D3, D4)), le(D2, G4), lt(G1, mx(D3, D4)));
  p['三卖E'] = and(gt(G6, mx(G4, G5)), gt(G6, mx(G2, G3)), lt(D1, mn(D2, D3)), lt(D1, mn(D4, D5)), ge(G4, D5), ge(G3, mx(D5, D4)), ge(G2, mx(D5, D4)), le(D2, mn(G4, G5)), le(D3, G5), lt(G1, mx(D5, D4)));
  /* 类二转三卖：GG3>max(GG2,GG1) && GG1<DD2；GG3→G3, GG1→G1, DD2→D2 */
  p['类二转三卖'] = and(gt(G3, mx(G2, G1)), lt(G1, D2));
  return p;
}

function classTwoSellPatterns(D, G) {
  var D1 = v(D, 0), D2 = v(D, 1);
  var G1 = v(G, 1), G2 = v(G, 2), G3 = v(G, 3), G4 = v(G, 4);
  return {
    '类二卖': and(gt(G3, mx(G2, G1)), gt(G3, G4), ge(G1, D2), gt(G3 - D2, G2 - D2), gt(G3 - D2, G1 - D1))
  };
}

function barsAgo(dateMap, kl, pen) {
  var idx = dateMap[pen.end_date];
  if (idx === undefined) return 9999;
  return kl.length - 1 - idx + 1;
}

function niuniuCore(kl, pens, opts) {
  opts = opts || {};
  if (!kl || kl.length < 30 || !pens || pens.length < 4) return { ok: false, reason: '数据不足（需≥30根K线、≥4笔）' };
  var macd = macdParts(kl), accum = accumParts(kl), chip = chipParts(kl);
  var dateMap = {};
  kl.forEach(function (k, i) { dateMap[String(k.date)] = i; });
  var win = opts.window || 10;
  var buy = { one: { hit: false, age: 9999, price: NaN, pats: [] }, two: { hit: false, age: 9999, price: NaN, pats: [] },
    three: { hit: false, age: 9999, price: NaN, pats: [] }, class2: { hit: false, age: 9999, price: NaN, pats: [] } };
  var sell = { one: { hit: false, age: 9999, price: NaN, pats: [] }, two: { hit: false, age: 9999, price: NaN, pats: [] },
    three: { hit: false, age: 9999, price: NaN, pats: [] }, class2: { hit: false, age: 9999, price: NaN, pats: [] } };
  var tAdd = { hit: false, age: 9999, pats: [] }, tReduce = { hit: false, age: 9999, pats: [] };
  /* v1.60.202：搜索选股要在「窗口内」找历史买点，不能只看当前一根。
     hist 记录窗口内每次形态命中；一买另按命中当根的底背距离验 ≤3，不再拿今天的底背年龄去否历史点。 */
  var hist = { one: [], two: [], three: [], class2: [] };
  var scanFrom = Math.max(0, pens.length - 26);
  for (var i = scanFrom; i < pens.length; i++) {
    var pen = pens[i], age = barsAgo(dateMap, kl, pen);
    var arr = endpointArrays(pens, i);
    if (pen.dir === 'down') {
      if (age <= Math.min(26, Math.max(win, 10))) {
        var p1 = oneBuyPatterns(arr.D, arr.G);
        /* 优化：公式原文的 DD1/GG1 描述的是「前一把低点」，直接照搬会把「更高的回踩低点」
           也标成一买。这里加一道语义门：一买必须是当前低点创新低（D0<D1），
           二买/三买/类二买必须是更高低点（D0>D1）。 */
        var newLow = lt(v(arr.D, 0), v(arr.D, 1));
        var p1hit = [];
        for (var k in p1) if (p1[k] && newLow) { p1hit.push(k); if (buy.one.pats.indexOf(k) < 0) buy.one.pats.push(k); }
        if (p1hit.length && age <= win) {
          var penIdx = dateMap[pen.end_date];
          if (penIdx === undefined) penIdx = kl.length - 1 - age;
          var bd = -1;
          for (var q = macd.bottomDiv.length - 1; q >= 0; q--) {
            if (macd.bottomDiv[q] <= penIdx) { bd = macd.bottomDiv[q]; break; }
          }
          var bdAge = bd >= 0 ? (penIdx - bd + 1) : 9999;
          if (bdAge <= 3) hist.one.push({ age: age, price: pen.end_price, pats: p1hit, divAge: bdAge, date: pen.end_date });
        }
        if (p1hit.length && age <= Math.min(5, win) && age < buy.one.age) { buy.one.hit = true; buy.one.age = age; buy.one.price = pen.end_price; }
        var higherLow = gt(v(arr.D, 0), v(arr.D, 1));
        var p2 = twoBuyPatterns(arr.D, arr.G);
        var p2hit = [];
        for (var k2 in p2) if (p2[k2] && higherLow) p2hit.push(k2);
        if (p2hit.length && age <= win) hist.two.push({ age: age, price: pen.end_price, pats: p2hit, date: pen.end_date });
        if (p2hit.length && age <= Math.min(8, win) && age < buy.two.age) { buy.two.hit = true; buy.two.age = age; buy.two.price = pen.end_price; buy.two.pats = p2hit; }
        var p3 = threeBuyPatterns(arr.D, arr.G);
        var p3hit = [];
        for (var k3 in p3) if (p3[k3] && higherLow) p3hit.push(k3);
        if (p3hit.length && age <= win) hist.three.push({ age: age, price: pen.end_price, pats: p3hit, date: pen.end_date });
        if (p3hit.length && age <= Math.min(5, win) && age < buy.three.age) { buy.three.hit = true; buy.three.age = age; buy.three.price = pen.end_price; buy.three.pats = p3hit; }
        var pc = classTwoBuyPatterns(arr.D, arr.G);
        var pchit = [];
        for (var kc in pc) if (pc[kc] && higherLow) pchit.push(kc);
        if (pchit.length && age <= win) hist.class2.push({ age: age, price: pen.end_price, pats: pchit, date: pen.end_date });
        if (pchit.length && age <= Math.min(8, win) && age < buy.class2.age) { buy.class2.hit = true; buy.class2.age = age; buy.class2.price = pen.end_price; buy.class2.pats = pchit; }
        var t = oneBuyPatterns(arr.D, arr.G);
        var taddPats = [];
        ['一买五段下跌A', '一买七段下跌A', '一买九段下跌A', '一买九段下跌B', '一买11段下跌A', '一买11段下跌B'].forEach(function (kk) { if (t[kk] && newLow) taddPats.push(kk); });
        if (taddPats.length && age < tAdd.age) { tAdd.hit = true; tAdd.age = age; tAdd.pats = taddPats; }
      }
    } else {
      if (age <= Math.min(8, win)) {
        var s1 = oneSellPatterns(arr.D, arr.G);
        var s1hit = [];
        for (var ks in s1) if (s1[ks]) s1hit.push(ks);
        if (s1hit.length && age <= Math.min(5, win) && age < sell.one.age) { sell.one.hit = true; sell.one.age = age; sell.one.price = pen.end_price; sell.one.pats = s1hit; }
        var s2 = twoSellPatterns(arr.D, arr.G);
        var s2hit = [];
        for (var ks2 in s2) if (s2[ks2]) s2hit.push(ks2);
        if (s2hit.length && age <= Math.min(8, win) && age < sell.two.age) { sell.two.hit = true; sell.two.age = age; sell.two.price = pen.end_price; sell.two.pats = s2hit; }
        var s3 = threeSellPatterns(arr.D, arr.G);
        var s3hit = [];
        for (var ks3 in s3) if (s3[ks3]) s3hit.push(ks3);
        if (s3hit.length && age <= Math.min(8, win) && age < sell.three.age) { sell.three.hit = true; sell.three.age = age; sell.three.price = pen.end_price; sell.three.pats = s3hit; }
        var sc = classTwoSellPatterns(arr.D, arr.G);
        var schit = [];
        for (var ksc in sc) if (sc[ksc]) schit.push(ksc);
        if (schit.length && age <= Math.min(8, win) && age < sell.class2.age) { sell.class2.hit = true; sell.class2.age = age; sell.class2.price = pen.end_price; sell.class2.pats = schit; }
        if (s1['做T减'] && age < tReduce.age) { tReduce.hit = true; tReduce.age = age; tReduce.pats = ['做T减']; }
      }
    }
  }
  buy.one.hist = hist.one; buy.two.hist = hist.two; buy.three.hist = hist.three; buy.class2.hist = hist.class2;
  /* v1.60.211：扫描按「回看窗口」找命中，结论卡不能只认当前触发（一买≤5/二买≤8/三买≤5/类二买≤8）。
     窗口内 9–10 根前的类二买在选股页会命中，但旧结论卡显示「无近期买点」。
     这里把窗口内最近一次命中单独带出，供公式卡与结论顶行同口径显示；当前触发仍以 buyHits 为准。 */
  var winBuyHits = [], winSellHits = [];
  function newestHist(list){
    var best = null;
    (list || []).forEach(function(x){ if (!best || Number(x.age) < Number(best.age)) best = x; });
    return best;
  }
  [['one', '一买'], ['two', '二买'], ['three', '三买'], ['class2', '类二买']].forEach(function(x){
    var b = newestHist(buy[x[0]] && buy[x[0]].hist);
    if (b) winBuyHits.push({ key:x[0], label:x[1], age:b.age, price:b.price, date:b.date, pats:b.pats || [] });
    var s = newestHist(sell[x[0]] && sell[x[0]].hist);
    if (s) winSellHits.push({ key:x[0], label:x[1], age:s.age, price:s.price, date:s.date, pats:s.pats || [] });
  });
  var bottomDivAge = macd.lastBottomDiv >= 0 ? (kl.length - 1 - macd.lastBottomDiv + 1) : 9999;
  var topDivAge = macd.lastTopDiv >= 0 ? (kl.length - 1 - macd.lastTopDiv + 1) : 9999;
  /* 公式4 一买选股原文：线1买/盘1买 AND 底背近（BARSLAST(底背)<=3）。
     形态命中但底背已过期时，只保留 patternHit 供报告解释，不计入「一买」结论。 */
  buy.one.patternHit = buy.one.hit;
  if (buy.one.hit && bottomDivAge > 3) buy.one.hit = false;
  var buyHits = [], sellHits = [];
  if (buy.one.hit) buyHits.push('一买'); if (buy.two.hit) buyHits.push('二买');
  if (buy.three.hit) buyHits.push('三买'); if (buy.class2.hit) buyHits.push('类二买');
  if (sell.one.hit) sellHits.push('一卖'); if (sell.two.hit) sellHits.push('二卖');
  if (sell.three.hit) sellHits.push('三卖'); if (sell.class2.hit) sellHits.push('类二卖');
  var buyScore = 0, sellScore = 0;
  if (buy.one.hit) buyScore += 30; if (buy.two.hit) buyScore += 20; if (buy.three.hit) buyScore += 25; if (buy.class2.hit) buyScore += 15;
  if (buyHits.length && bottomDivAge <= 3) buyScore += 25;
  if (tAdd.hit && tAdd.age <= 3) buyScore += 10;
  if (accum.lowZone) buyScore += 10;
  if (sell.one.hit) sellScore += 30; if (sell.two.hit) sellScore += 20; if (sell.three.hit) sellScore += 25; if (sell.class2.hit) sellScore += 15;
  if (sellHits.length && topDivAge <= 3) sellScore += 25;
  if (tReduce.hit && tReduce.age <= 3) sellScore += 10;
  var net = buyScore - sellScore;
  var grade = '无共振', color = '#888', bias = '中性';
  if (buyHits.length && bottomDivAge <= 3 && (accum.lowZone || tAdd.hit)) { grade = '强共振 · 买'; color = '#8e0000'; bias = '买'; }
  else if (buyHits.length && (bottomDivAge <= 3 || tAdd.hit)) { grade = '共振 · 买'; color = '#b45309'; bias = '买'; }
  else if (buyHits.length) { grade = '仅结构买点'; color = '#5f6368'; bias = '买'; }
  else if (sellHits.length && topDivAge <= 3) { grade = '强共振 · 卖'; color = '#0b6b38'; bias = '卖'; }
  else if (sellHits.length) { grade = '卖点结构'; color = '#0b6b38'; bias = '卖'; }
  else if (bottomDivAge <= 3 || tAdd.hit) { grade = '观察 · 底背/做T窗口'; color = '#b26a00'; bias = '中性'; }
  var reasons = [];
  [['一买', buy.one], ['二买', buy.two], ['三买', buy.three], ['类二买', buy.class2]].forEach(function (x) {
    if (x[1].hit) reasons.push(x[0] + '（' + x[1].age + '根前，' + (x[1].pats.slice(0, 2).join('/') || '形态命中') + '）');
  });
  [['一卖', sell.one], ['二卖', sell.two], ['三卖', sell.three], ['类二卖', sell.class2]].forEach(function (x) {
    if (x[1].hit) reasons.push(x[0] + '（' + x[1].age + '根前，' + (x[1].pats.slice(0, 2).join('/') || '形态命中') + '）');
  });
  if (buy.one.patternHit && !buy.one.hit) reasons.push('一买形态命中，但底背已 ' + bottomDivAge + ' 根前（公式要求 ≤3，不计入）');
  if (bottomDivAge <= 3) reasons.push('MACD 面积底背 ' + bottomDivAge + ' 根前');
  if (topDivAge <= 3) reasons.push('MACD 面积顶背 ' + topDivAge + ' 根前');
  if (tAdd.hit && tAdd.age <= 5) reasons.push('做T加窗口（' + tAdd.pats.slice(0, 2).join('/') + '，' + tAdd.age + '根前）');
  if (tReduce.hit && tReduce.age <= 5) reasons.push('做T减窗口（' + tReduce.age + '根前）');
  if (accum.lowZone) reasons.push('主力吸货柱在近5根高位（' + accum.value.toFixed(2) + '）');
  if (accum.aboveBull) reasons.push('价格在疯牛马线上方');
  if (!reasons.length) reasons.push('公式派无近期信号，按引擎主口径执行');
  return {
    ok: true, version: '牛牛股2026-11-29', window: win,
    dir: pens[pens.length - 1].dir === 'down' ? 1 : -1,
    buy: buy, sell: sell, buyHits: buyHits, sellHits: sellHits,
    windowHits: { buy: winBuyHits, sell: winSellHits },
    t: { add: tAdd, reduce: tReduce },
    macd: { bottomDivAge: bottomDivAge, topDivAge: topDivAge, bottomRecent: bottomDivAge <= 3, topRecent: topDivAge <= 3,
      mg: macd.mgAt.length ? macd.mgAt[macd.mgAt.length - 1].v : NaN, mr: macd.mrAt.length ? macd.mrAt[macd.mrAt.length - 1].v : NaN },
    accum: { value: accum.value, recentMax: accum.recentMax, lowZone: accum.lowZone, bull: accum.bull, aboveBull: accum.aboveBull },
    chip: chip,
    score: { buy: buyScore, sell: sellScore, net: net },
    grade: grade, color: color, bias: bias, reasons: reasons
  };
}

return niuniuCore;
})();

/* v1.60.249 术语中文化：引擎里的字段值/标识符只在代码里用，页面一律显示中文。
   只在渲染层替换，不改引擎判据（segment_strict 等逻辑仍认原字符串）。 */
var ZH_TERMS = [
  ['union(原文口径段数不足3段，回退并集)', '并集（原文口径段数不足 3 段，退回并集）'],
  ['feature_norm(原文主)', '纯特征序列（原文主）'],
  ['feature_norm(原文)', '纯特征序列（原文口径）'],
  ['union_norm(主)', '并集（规范主口径）'],
  ['union(对照)', '并集（对照口径）'],
  ['pen3(三笔)', '三笔重叠'],
  ['feature_terminal', '特征序列（末端版）'],
  ['feature_norm', '纯特征序列'],
  ['macd_area+zero_axis', 'MACD 面积＋零轴同侧'],
  ['strict_audit', '「严格中枢审计」'],
  ['segment_proxy', '线段（次级别走势类型的近似）'],
  ['pen_proxy', '笔（更低一级的近似）'],
  ['lower_trend_type', '次级别走势类型（严格）']
];
function zhTerm(x){
  var t = (x === undefined || x === null) ? '' : String(x);
  for (var i = 0; i < ZH_TERMS.length; i++) t = t.split(ZH_TERMS[i][0]).join(ZH_TERMS[i][1]);
  return t;
}




/* 公式共振卡：牛牛股 2026-11-29 精简整合版中可验证的部分。
   只在详细分析里展开；结论卡顶部另给一行 niuniuTopLine。 */
/* v1.60.211：公式结论必须能被选股页的「回看窗口」解释。
   当前触发 buyHits 为空时，窗口内命中的类二买不能显示成「无近期买点」；
   有当前触发时也不隐藏窗口内其它类型（例如当前二买 + 9 根前类二买）。 */
function nnWindowHitText(nn, side, short){
  var arr = (nn && nn.windowHits && nn.windowHits[side]) || [];
  if (!arr.length) return "";
  return arr.map(function(h){
    return h.label + (short ? h.age + '根前' : ' · ' + h.age + '根前');
  }).join(' / ');
}
function nnHitText(nn, side){
  var cur = (side === 'sell' ? nn.sellHits : nn.buyHits) || [];
  var win = (nn && nn.windowHits && nn.windowHits[side]) || [];
  var winOnly = win.filter(function(h){ return cur.indexOf(h.label) < 0; });
  var parts = [];
  if (cur.length) parts.push(cur.join('/'));
  if (winOnly.length) parts.push('窗口内：' + winOnly.map(function(h){
    return h.label + ' · ' + h.age + '根前';
  }).join(' / '));
  if (!parts.length) return side === 'sell' ? '无近期卖点' : '无近期买点';
  return parts.join(' ｜ ');
}

function niuniuTopLine(nn){
  if (!nn || !nn.ok) return '';
  var winBuy = nnWindowHitText(nn, 'buy', true), winSell = nnWindowHitText(nn, 'sell', true);
  if (nn.bias === '中性' && nn.grade.indexOf('观察') < 0 && !winBuy && !winSell) return '';
  var bits = [];
  if (nn.buyHits.length) bits.push(nn.buyHits.join('/'));
  else if (winBuy) bits.push('窗口内买 ' + winBuy);
  if (nn.sellHits.length) bits.push(nn.sellHits.join('/'));
  else if (winSell) bits.push('窗口内卖 ' + winSell);
  if (nn.macd.bottomRecent) bits.push('底背' + nn.macd.bottomDivAge + '根');
  if (nn.macd.topRecent) bits.push('顶背' + nn.macd.topDivAge + '根');
  if (nn.t.add.hit && nn.t.add.age <= 5) bits.push('T加');
  if (nn.t.reduce.hit && nn.t.reduce.age <= 5) bits.push('T减');
  return '公式派：' + nn.grade + (bits.length ? '（' + bits.join(' · ') + '）' : '');
}



/* v1.60.305 递归级别链卡（缠析口径）：笔级中枢 → 段级中枢逐级上推，附走势类型、可知时刻、中阴 */


/* 分析页三档渲染器共用的一整组卡：操作建议 → 四周期 → T+0，与复盘/选股同源同文案 */






/* 拉一只票的日线算结构；任何异常都返回 null，不阻断整个扫描 */




/* v1.60.4：选股/复盘的价格口径。rvPriceOf 的回落链里，前两档是实时、最后一档是 K 线收盘，
   页面上写「实时」还是「最新收盘」必须跟真实来源一致，不能一律标实时。 */

/* 结构结果是按「最后一根收盘」算的；页面显示的是实时价，两者差一个涨跌停板就会让
   距买区/距止损全错。这里用实时价把 plan 重算一遍，再交给建议生成器。 */


/* ===== 热门板块扫描 =====
   数据来源（公开接口，2026-11-11 实测）：
   板块榜  https://push2.eastmoney.com/api/qt/clist/get?fs=m:90+t:2
           f2=指数 f3=涨跌% f8=换手 f12=板块代码 f14=名称 f62=主力净流入 f104=涨停家数
   成分股  https://push2.eastmoney.com/api/qt/clist/get?fs=b:BK####
           f2=现价 f3=涨跌% f8=换手 f10=量比 f12=代码 f14=名称 f62=主力净流入
   推荐理由全部由这些实测字段拼出来，没有任何写死的文案。 */

var HOT_SECTORS = [];



/* 判断"是否已涨停封死"：创业板/科创板 20cm，其余 10cm */





/* ============ 板块榜三档取数（v1.56.3） ============
   东财 push2 系列在本机/部分运营商网络下会长期返回 HTTP 000（实测 push2 / 7.push2 / 82.push2
   三个域名同时 000，不是 Referer 问题也不是接口下线）。所以取数改成三级：
     ① 东财 clist（三个域名轮流试）  ② 新浪行业板块（newSinaHy + getHQNodeData 成分）
     ③ 涨停池 hybk 行业聚合（只出板块榜，不推荐个股）
   新浪路径没有主力资金字段，个股筛选改用「成交额 + 换手率」代理，界面上明确写清口径。 */
var RV_HOT_SRC = "east";           // east | sina | zt
var RV_EAST_HOSTS = ["push2", "7.push2", "82.push2"];





/* 新浪行业板块列表是 GBK + 无引号键的对象字面量，形如
   var S_Finance_bankuai_sinaindustry = {"new_blhy":"new_blhy,玻璃行业,19,...,8160303486,sz002623,9.987,25.660,2.330,亚玛顿"}
   字段：0 代码 / 1 名称 / 2 成分数 / 5 涨跌幅 / 7 成交额 / 9 领涨股涨幅 / 12 领涨股名 */






/* 新浪口径的热度分：涨幅 + 涨停家数 + 成交额（没有主力净流入字段） */







/* 板块热度分：涨幅 + 主力净流入 + 真实涨停家数（涨停家数来自东财涨停池按行业统计，
   不是板块接口的 f104——实测 f104 是"板块内上涨家数"，通信板块 132 只成分股却给 87，
   当初误当成涨停家数，把成分股多的大板块顶到了榜首）。 */


/* v1.56.12：涨停池的 hybk 是细分行业（化学制品/影视院线/游戏Ⅱ/汽车零部），
   新浪板块是一级行业（化工行业/传媒娱乐/电子器件），两套分类体系直接按名字匹配几乎全部落空，
   实测 26 家涨停里只有 2 家能命中 → 板块"涨停家数"恒为 0，板块榜退化成纯涨幅排序。
   这里把细分行业归一到新浪一级行业再做匹配；细分特征词在前，泛词（设备/机械）在后。 */
var RV_IND_ALIAS = [
  [/光伏|风电|电池|电网|电机|电源|储能/, "发电设备"],
  [/半导体|元件|光学|消费电子|电子化学|面板/, "电子器件"],
  [/软件|IT服务|计算机|通信|互联网|数据/, "电子信息"],
  [/影视|游戏|出版|广告|数字媒体|传媒|教育/, "传媒娱乐"],
  [/化学|塑料|橡胶|化纤|农药|化肥/, "化工行业"],
  [/医疗器械/, "医疗器械"],
  [/制药|生物制品|中药|疫苗|医疗服务/, "生物制药"],
  [/汽车/, "汽车制造"],
  [/白酒|啤酒|酿酒|酒类/, "酿酒行业"],
  [/食品|饮料|乳品|调味/, "食品行业"],
  [/贵金属|有色|小金属|能源金属|工业金属/, "有色金属"],
  [/煤炭|焦炭/, "煤炭行业"],
  [/石油|油服|炼化|油气/, "石油行业"],
  [/房地产/, "房地产"],
  [/水泥/, "水泥行业"],
  [/玻璃/, "玻璃行业"],
  [/装修|建材|工程|基建/, "建筑建材"],
  [/纺织|化纤织造/, "纺织行业"],
  [/服装|家纺|鞋/, "服装鞋类"],
  [/包装|印刷/, "印刷包装"],
  [/造纸/, "造纸行业"],
  [/环保|水务/, "环保行业"],
  [/航运|港口|物流|航空|机场|铁路|公路|快递/, "交通运输"],
  [/家电|白电|厨电/, "家电行业"],
  [/银行|证券|保险|多元金融|期货/, "金融行业"],
  [/零售|商贸|贸易|连锁/, "商业百货"],
  [/旅游|酒店|餐饮|景区/, "酒店旅游"],
  [/军工|航空装备|航天|船舶/, "船舶制造"],
  [/农业|种植|养殖|渔|林业|饲料/, "农林牧渔"],
  [/电力|燃气|供水|热力/, "电力行业"],
  [/机械|设备|自动化|仪器|仪表/, "机械行业"]
];


/* 涨停池的 hybk 与板块名粒度不同，先做行业归一，再做双向包含匹配 */






/* 选股规则（可解释、可复算）：
   排除 ①已涨停封死（追不进）②主力净流出（资金不认）③换手 >25%（过热）
   排序：主力净流入降序，每板块取前 2 */




/* ==================== 本地持久化：盘面输入 / 扫描结果 / 交易登记 ====================
   三块都用 localStorage，升级覆盖安装不丢，卸载会清。
   读取时一律 try/catch，坏数据不让页面白屏。 */
var RV_PANEL_KEY = "chan_rv_panel_v1";
var RV_HOT_KEY   = "chan_rv_hot_v1";
var RV_TRADE_KEY = "chan_rv_trade_v1";





/* ---------- ① 盘面输入 ---------- */
var RV_PANEL_FIELDS = [
  ["rvIdx", "idx"], ["rvLow", "low"], ["rvAmt", "amt"], ["rvZt", "zt"],
  ["rvSectorZt", "sectorZt"], ["rvSox", "sox"], ["rvGold", "gold"], ["rvOil", "oil"]
];









/* ---------- ② 扫描结果 ---------- */






/* ---------- ③ 交易登记 ---------- */
/* v1.56.16：从"只能平仓"升级成"可分批卖出 N 股"。
   每条记录统一四个字段：
     qty0     原始买入股数（显示"买 x × N"时用它，卖出后 qty 会变小）
     qty      剩余股数（0 = 已清仓）
     soldQty / soldCost / realized  已卖出股数 / 对应成本 / 已实现金额（可多笔累加）
     sells    [{q,p,at}] 每一笔卖出的流水
   旧版本的 closed 记录（qty 未减、sellPrice 存卖价）在读取时自动迁移，不改动用户已有数据。 */




/* v1.60.305 持仓结构体检：把 v299 的动态上限搬到持仓页——持仓列表说「浮亏多少」，
   这里补「结构还认不认这笔仓」。逐只取日线 → 递归链上限 → 叠持仓纪律，输出加/守/减。 */


/* ===== v1.60.305 筛选记录：复盘 / 选股 / 战法 共用一套本机台账 =====
   记录「哪天、几点筛的、筛时现价、买入参考、止损、止盈」，并能一键加入持仓。
   v1.60.305 起改为「每次筛选追加一条列表记录」：不再按天覆盖同一只票，
   盘前扫一次、盘中扫一次、收盘再扫一次各留一组，按扫描批次分组，历史可回看。 */
var RV_SCAN_KEY = "chan_rv_scan_v1";
var RV_SCAN_BAK = "chan_rv_scan_v1_bak";   /* v1.60.320 双写备份：主存储损坏/被清也能还原 */
var RV_SCAN_WARN = "";







/* v1.60.305：买价支持区间——买入参考是区间就原样保留区间（如 26.78~27.10），加入持仓取中值 */




/* v1.60.305：股评筛选记录——每次「生成股评」把评估到的每只票记一条，买区原样保留区间 */

/* v1.60.305：分析页筛选记录——每次「开始扫描」把出了结构计划的票记一条（买区间、止损、止盈按建议原样） */

/* v1.60.316：回顶/回底——window 与 document 两种滚动都给监听，内容变长后自动复算 */



var RV_LOG_UI = { kw:{}, today:{}, open:{} };
var RV_HOLD_KEY = "chan_rv_hold_v1";













/* v1.58.0：持仓里现在可能同时有 A 股、港股、美股。各自本币是元/港币/美元，
   直接相加再显示"元"是错的（1 美元 ≠ 1 元），所以按币种分组统计。 */






/* v357.0 卖出（替代 v1.56.16 的 prompt 版）：股数与卖出价从页面内面板读取。
   all=true 表示把剩余全部卖出（平仓）。找不到面板时退回「剩余全部 + 现价/成本价」。
   改掉 prompt 的原因：Android WebView 的 prompt 走 WebChromeClient 默认实现，部分机型不弹，
   用户看到的就是"点了卖出没反应"。 */




/* 兼容旧调用点（Agent 指令或旧代码仍按 rvTdSell(id, all) 叫） */








/* 推荐个股的现价：板块接口 f2 偶尔缺失，依次退回 实时报价 / 结构图最后一根收盘 */




/* 东财板块接口（push2.eastmoney.com）对 Referer 敏感：非东财域的 Referer 直接返回 000。
   桥现在按 host 送 Referer，但都可能被拦；被拦时用涨停池的 hybk 聚合出真实榜单，界面不空白。 */


/* v1.60.199 复盘/选股与分析页同构：顶部一张结论卡，原有内容收进「详细分析」。 */
var RV_LAST_SC = null;



/* ===== v1.60.202 搜索选股：按公式买点筛股票 =====
   与热门板块扫描分开：这里只认公式层的一买/二买/三买/类二买，周期可选 30 分钟/日线/周线等，
   回看窗口按 K 线根数算。代码留空时复用已扫描的热门板块候选，不偷偷扩成全市场。 */
var BP_TYPE_LABEL = { one: "一买", two: "二买", three: "三买", class2: "类二买" };
function bpCheckedTypesRaw(){
  var out = [];
  document.querySelectorAll("input[data-bp-type]").forEach(function(x){
    if (x.checked) out.push(x.getAttribute("data-bp-type"));
  });
  return out;
}
/* v1.60.316：胶囊外观跟随勾选，改一次永久生效（事件委托，重建 DOM 也不用重绑） */
document.addEventListener("change", function(e){
  var t = e.target;
  if (!t || !t.getAttribute || !t.getAttribute("data-bp-type")) return;
  var lb = t.closest ? t.closest(".bpt") : null;
  if (lb) lb.classList.toggle("on", !!t.checked);
}, true);
function bpCheckedTypes(){
  var out = bpCheckedTypesRaw();
  return out.length ? out : ["one", "two", "three", "class2"];
}
/* ===== v1.60.279 战法选股（下拉多选，内置战法1 / 战法2） =====
   战法引擎在 wf.js（WF），与买点判定互不依赖：战法只看 K 线，不需要笔/中枢。
   多选语义 = 并集（evalAll 返回 hits 数组，任一命中即入选），行内逐个标出命中项。 */
function bpCheckedWf(){
  var out = [];
  document.querySelectorAll("input[data-wf]").forEach(function(x){
    if (x.checked) out.push(x.getAttribute("data-wf"));
  });
  return out;
}
function bpWfSummary(){
  var el = $("wfCount");
  if (!el) return;
  var keys = bpCheckedWf();
  if (!keys.length) { el.textContent = "未启用"; el.style.color = "#5f6368"; el.style.background = "#f1f3f4"; el.style.borderColor = "#e0e0e0"; return; }
  var names = keys.map(function(k){ var m = (typeof WF !== "undefined" && WF.byKey(k)); return m ? m.short : k; });
  el.textContent = "已选 " + keys.length + "：" + names.join(" + ");
  el.style.color = "#137333"; el.style.background = "#e8f5e9"; el.style.borderColor = "#b7dfba";
}
function bpMatchTypes(nn, types, win){
  var out = [];
  (types || []).forEach(function(t){
    var x = nn && nn.buy && nn.buy[t];
    if (!x) return;
    var h = (x.hist || []).filter(function(y){ return isFinite(y.age) && y.age <= win; })
      .sort(function(a, b){ return a.age - b.age; })[0];
    if (h) {
      out.push({ key: t, label: BP_TYPE_LABEL[t] || t, age: h.age, price: h.price,
                 pats: h.pats || [], divAge: h.divAge, date: h.date });
    } else if (x.hit && isFinite(x.age) && x.age <= win) {
      out.push({ key: t, label: BP_TYPE_LABEL[t] || t, age: x.age, price: x.price, pats: x.pats || [], date: "" });
    }
  });
  out.sort(function(a, b){ return a.age - b.age; });
  return out;
}
function bpParseTokens(raw){
  return String(raw || "").split(/[\s,，;；|/]+/).map(function(s){ return s.trim(); })
    .filter(function(s){ return s && s.length <= 24; });
}
function bpResolveTokens(tokens){
  var dropped = [];
  window.__bpDropped = dropped;
  return Promise.all(tokens.map(function(t){
    if (/^[0-9A-Za-z.\-]+$/.test(t) && /[0-9]/.test(t)) { var nm = ctNameKnown(t); return Promise.resolve({ code: t, name: nm }); }
    return new Promise(function(resolve){
      try {
        sbResolveCode(t, function(x){ resolve(x ? { code: x.code, name: x.name || "" } : null); });
      } catch (e) { resolve(null); }
    });
  })).then(function(list){
    var out = [];
    list.forEach(function(x, i){
      if (x && x.code) out.push(x);
      else dropped.push(String(tokens[i] || ""));
    });
    return out;
  });
}
function bpHotPool(){
  var st = null;
  try { st = JSON.parse(nvGet(RV_HOT_KEY) || "null"); } catch (e) { st = null; }
  var out = [], seen = {};
  if (st && st.picks) {
    Object.keys(st.picks).forEach(function(k){
      (st.picks[k] || []).forEach(function(p){
        var code = normalizeSymbol(p.code || "");
        if (!code || seen[code]) return;
        seen[code] = 1;
        out.push({ code: code, name: p.name || "" });
      });
    });
  }
  return out;
}
/* ===== v1.60.203 全市场股票池 =====
   东财 clist 接口一次最多 100 只，按成交额降序取前 N；limit=0 取全部约 5900 只。
   列表与 K 线分开：列表用 rawFetch（不走 K 线兜底链），1 小时内缓存，避免每次重拉。 */
var BP_UNIV_KEY = "bp_univ_v203";
var bpUnivMem = null;
function bpUnivCode(raw){
  var c = String(raw || "").replace(/\D/g, "");
  if (c.length !== 6) return "";
  if (/^6/.test(c)) return "sh" + c;
  if (/^(0|3)/.test(c)) return "sz" + c;
  if (/^(8|4|92)/.test(c)) return "bj" + c;
  return "";
}
function bpFetchText(url, timeout){
  return new Promise(function(resolve, reject){
    rawFetch(url, timeout || 15000, function(t){
      if (t == null || String(t).length < 2) reject(new Error("列表接口无响应"));
      else resolve(String(t));
    });
  });
}
function bpUnivCacheRead(){
  if (bpUnivMem && (Date.now() - bpUnivMem.ts) < 3600000) return bpUnivMem.list;
  try {
    var o = JSON.parse(nvGet(BP_UNIV_KEY) || "null");
    if (o && o.ts && (Date.now() - o.ts) < 3600000 && Array.isArray(o.list) && o.list.length) {
      bpUnivMem = o; return o.list;
    }
  } catch (e) { __diag(e, "silent"); }
  return null;
}
function bpUnivCacheSave(list){
  var o = { ts: Date.now(), list: list };
  bpUnivMem = o;
  try { nvSet(BP_UNIV_KEY, JSON.stringify(o)); } catch (e) { __diag(e, "silent"); }
}
function bpUnivPageSina(pn){
  var url = "https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/Market_Center.getHQNodeData?page=" + pn +
    "&num=100&sort=amount&asc=0&node=hs_a&symbol=&_s_r_a=page";
  return bpFetchText(url, 12000).then(function(t){
    var arr = JSON.parse(t);
    if (!Array.isArray(arr) || !arr.length) throw new Error("新浪列表为空");
    return arr.map(function(x){
      var code = bpUnivCode(x.code || x.symbol);
      var price = +x.trade;
      if (!code || !isFinite(price) || price <= 0) return null;   // 退市/长期停牌不进行情扫描
      return { code: code, name: String(x.name || "").trim(), amt: +x.amount || 0, price: price, sec: "" };
    }).filter(Boolean);
  });
}
function bpUnivPageEm(pn){
  var url = "https://push2.eastmoney.com/api/qt/clist/get?pn=" + pn +
    "&pz=100&po=1&np=1&fltt=2&invt=2&fid=f6&fs=m:0+t:6,m:0+t:80,m:1+t:2,m:1+t:23,m:0+t:81+s:2048" +
    "&fields=f12,f14,f2,f3,f6,f100";
  function once(n){
    return bpFetchText(url, 12000).then(function(t){
      var j = JSON.parse(t);
      var arr = (j && j.data && j.data.diff) || [];
      return arr.map(function(x){
        var code = bpUnivCode(x.f12);
        var price = +x.f2;
        if (!code || !isFinite(price) || price <= 0) return null;
        return { code: code, name: String(x.f14 || "").trim(), amt: +x.f6 || 0, price: price,
                 sec: String(x.f100 == null ? "" : x.f100).trim() };
      }).filter(Boolean);
    }).catch(function(e){
      if (n > 0) return once(n - 1);
      throw e;
    });
  }
  return once(1);
}
var BP_EM_DOWN = 0;
function bpUnivPage(pn){
  /* Web/PWA：新浪列表接口不带 CORS 头，浏览器必失败；直接走东财 JSONP，少等一次 12 秒超时 */
  if (NATIVE.platform === "web") return bpUnivPageEm(pn);
  return bpUnivPageSina(pn).catch(function(e1){
    if (BP_EM_DOWN >= 2) throw new Error("全市场列表取不到（新浪：" + ((e1 && e1.message) || e1) + "；东财连续失败已跳过）");
    return bpUnivPageEm(pn).catch(function(e2){
      BP_EM_DOWN++;
      throw new Error("全市场列表取不到（新浪：" + ((e1 && e1.message) || e1) +
        "；东财：" + ((e2 && e2.message) || e2) + "）");
    });
  });
}
function bpUniverse(limit, onProgress){
  var need = limit > 0 ? Math.min(limit, 6000) : 6000;
  var cached = bpUnivCacheRead();
  if (cached && cached.length >= (limit > 0 ? need : 5000)) {
    return Promise.resolve(cached.slice(0, limit > 0 ? need : cached.length));
  }
  var pages = Math.min(60, Math.ceil(need / 100));
  var jobs = [];
  for (var p = 1; p <= pages; p++) jobs.push(p);
  var done = 0, all = [];
  return bpMapLimit(jobs, 5, function(pn){
    return bpUnivPage(pn).then(function(part){
      done++; all = all.concat(part);
      if (onProgress) onProgress(Math.min(done * 100, need), need, all.length);
      return part;
    });
  }).then(function(){
    var seen = {}, list = [];
    all.forEach(function(x){
      if (x.price !== undefined && !(x.price > 0)) return;
      if (seen[x.code]) return;
      seen[x.code] = 1; list.push(x);
    });
    list.sort(function(a, b){ return b.amt - a.amt; });   // 成交额从高到低
    if (list.length < 50) throw new Error("全市场列表只取到 " + list.length + " 只");
    bpUnivCacheSave(list);
    return list.slice(0, limit > 0 ? need : list.length);
  });
}
function bpBarsFor(period){
  var v = parseInt($("bpBars").value, 10);
  if (isFinite(v) && v >= 80) return v;
  if (period === "周线") return 1000;       // 日线聚合，1000 根≈200 周
  if (period === "月线") return 1000;
  if (period === "日线") return 600;
  return 800;
}
function bpMapLimit(items, limit, fn){
  var i = 0, out = [];
  function next(){
    if (i >= items.length) return Promise.resolve(out);
    var idx = i++;
    return Promise.resolve(fn(items[idx], idx)).then(function(r){
      out[idx] = r;
      return next();
    });
  }
  var workers = [];
  for (var k = 0; k < Math.min(limit, items.length); k++) workers.push(next());
  return Promise.all(workers).then(function(){ return out; });
}
/* v1.60.208：选股取数不再「一根根试」。
   实机反馈：用户把每只根数填成 100，sz300308 / sh603083 这种长历史票在 100 根里只走出 2 笔，
   niuniuCore 直接判「数据不足（需≥30根K线、≥4笔）」，被当成失败票列出来——不是票坏了，是回看太短。
   现在：先按用户根数取；不足 4 笔就自动向更长历史回溯（100→200→600，最多 3 档）；
   主源拿到的是残缺数据（根数不再增加）时，再直连东财补一次。仍不足的只记「样本不足」，不与取数失败混在一起。 */
function bpScanParse(text, code, period, win, types, reqN, name, wfKeys){
  if (!text || String(text).length < 50) throw new Error("行情空");
  var csv = parseKlineForLevel(text, code, period);
  var kl = loadKlines(csv);
  var n = kl ? kl.length : 0;
  if (n < 30) return { ok:false, bars:n, pens:0, reason:"K线不足（" + n + "根，需≥30根）" };
  var wf = (wfKeys && wfKeys.length && typeof WF !== "undefined")
    ? WF.evalAll(kl, wfKeys, { code: code, name: name || "" }) : null;
  var a = analyze(kl, { code: code, level: period });
  var pens = (a && a.pens) || [];
  var nn = niuniuCore(kl, pens, { window: Math.max(win, 10) });
  var base = { ok:true, code: code, displayCode: String(code).replace(/^(sh|sz|bj)/i, ""), name: name || "",
    price: kl[kl.length - 1].close, bars: n, win: win, pens: pens.length, kl: kl, wf: wf,
    lastDate: kl[kl.length - 1].date, reqN: reqN, autoExtended: false };
  if (!nn || !nn.ok) {
    /* 公式层不可用时战法仍可判（战法只看 K 线，不依赖笔/中枢） */
    if (wf && wf.any) return Object.assign(base, { nn:null, hits:[], wfOnly:true,
      formulaReason:(nn && nn.reason) || "公式层不可用" });
    return { ok:false, bars:n, pens:pens.length, reason:(nn && nn.reason) || "公式层不可用", kl:kl };
  }
  /* types 为空 = 用户没勾买点、只跑战法，此时不判买点（不偷偷用默认四类） */
  var hits = (types && types.length) ? bpMatchTypes(nn, types, win) : [];
  hits.forEach(function(h){
    if (!h.date && isFinite(h.age) && kl[kl.length - 1 - h.age]) h.date = kl[kl.length - 1 - h.age].date;
  });
  if (!hits.length) {
    if (wf && wf.any) return Object.assign(base, { nn:nn, hits:[], wfOnly:true });
    return Object.assign(base, { nn:nn, hits:[] });
  }
  return Object.assign(base, { hits: hits, best: hits[0], nn: nn });
}
function bpScanAltUrl(code, period, n){
  var sym = normalizeSymbol(code);
  if (period === "日线" || period === "周线") return emUrl(sym, 240, n);
  if (period === "月线" || period === "季线" || period === "年线") return emUrl(sym, 5040, n);
  return emUrl(sym, LEVEL_SCALE[period] || 240, n);
}
function bpScanOne(item, period, win, bars, types, wfKeys){
  var code = normalizeSymbol(item.code);
  var items = [], seen = {}, maxN = 3000;
  function add(n){
    n = Math.max(30, Math.min(maxN, Math.round(n)));
    if (!seen[n] && n >= bars) { seen[n] = 1; items.push(n); }
  }
  add(bars);
  add(Math.max(bars * 2, 200));
  add(Math.max(bars * 4, 600));
  var best = null, lastErr = null, triedAlt = false, maxTry = bars;
  function keep(r){
    if (!best || r.pens > best.pens || (r.pens === best.pens && r.bars > best.bars)) best = r;
  }
  function attempt(n, isAlt){
    maxTry = Math.max(maxTry, n);
    var url = isAlt ? bpScanAltUrl(code, period, n) : klineUrlForLevel(code, period, n);
    return fetchKlinePromise(url).then(function(text){
      var r = bpScanParse(text, code, period, win, types, n, item.name || "", wfKeys);
      r.reqN = n;
      r.isAlt = isAlt;
      keep(r);
      return r;
    }).catch(function(e){
      lastErr = e;
      return { ok:false, error:(e && e.message) || String(e), bars:0, pens:0, reqN:n, isAlt:isAlt };
    });
  }
  function finish(){
    if (!best || best.error) throw (lastErr || new Error("行情空"));
    if (!best.ok) {
      return { __skip:true, code:code, displayCode:String(code).replace(/^(sh|sz|bj)/i, ""),
        name:item.name || "", bars:best.bars || 0, pens:best.pens || 0,
        reason:best.reason || "样本不足", reqBars:bars, fetchBars:maxTry,
        autoExtended:maxTry > bars };
    }
    var out = best;
    out.name = item.name || "";
    out.autoExtended = (out.reqN || bars) > bars;
    return out;
  }
  function altThenFinish(prevBars){
    if (triedAlt) return Promise.resolve(finish());
    triedAlt = true;
    return attempt(Math.max(bars * 4, 600), true).then(function(r){
      if (r.ok) return r;
      if (r.bars && r.bars <= prevBars) return finish();
      return finish();
    });
  }
  function next(i, prevBars){
    if (i >= items.length) return altThenFinish(prevBars);
    return attempt(items[i], false).then(function(r){
      if (r.ok) return r;
      if (r.error) return next(i + 1, prevBars);
      /* 根数没有增加 = 主源已经把这只票的全部历史给完了，再拉更长也只是重复；
         这时直连东财补一次，防止「主源截断」被误判成「新股」。 */
      if (r.bars && r.bars <= prevBars) return altThenFinish(prevBars);
      return next(i + 1, r.bars || prevBars);
    });
  }
  return next(0, 0).then(function(r){
    if (r && r.ok) {
      /* v1.60.279：买点没命中但战法命中时也要保留（此前这里直接丢，战法永远出不来） */
      var hasBp = !!(r.hits && r.hits.length), hasWf = !!(r.wf && r.wf.any);
      if (!hasBp && !hasWf) return null;
      r.name = item.name || "";
      r.autoExtended = (r.reqN || bars) > bars;
    }
    return r;
  }).catch(function(e){
    throw e;
  });
}
/* ===== v1.60.240 选股结果加「所属板块」 =====
   板块不是缠论判据：原文第 17/20/24 课讲的是同一级别的走势结构，行业归属不参与
   笔、中枢、背驰、买卖点的任何一步计算，也不进排序与打分，只作"这只票在哪个行业"的静态标签。
   取数口径（都是公开接口，取不到就显示「板块未取到」，绝不按名字猜）：
     ① 全市场列表 clist 的 f100（行业板块）——选「全市场」扫时顺带就有了；
     ② 单票 push2/api/qt/stock/get 的 f127（所属行业）——热门板块候选 / 自定义代码用这条补；
   结果写 ct_sector_v1（7 天 TTL），同一只票一天只问一次。 */
var RV_SEC_KEY = "ct_sector_v1";
var RV_SEC_TTL = 7 * 864e5;
var rvSecMem = null;







/* 批量口径：东财 ulist.np 一次最多 50 个 secid，字段 f100 就是行业板块。
   比一只一只问 stock/get 少 50 倍请求，也不容易在连续请求里拿到空值；域名同样按 RV_EAST_HOSTS 轮换。 */

/* 给一批扫描结果补板块：先用缓存命中，缺的按 50 只一批问 ulist，仍旧空的再单票兜底，
   全部回来后统一落到 r.sector（渲染只看这个字段，取不到就是空，页面写「板块未取到」）。 */

/* v1.60.333：书本战法三态——confirmed（书本步骤全过）/ candidate（有步骤未判定，如缺竞价数据）/ miss。
   候选绝不能显示成「命中」，否则又是拿放宽口径冒充书本。 */
function bpWfBadge(it){
  var meta = (typeof wfMeta === "function" && wfMeta(it.key)) || (typeof WF !== "undefined" && WF.byKey && WF.byKey(it.key)) || { short: it.key };
  var stt = it.state || (it.pass ? "confirmed" : (it.near ? "candidate" : "miss"));
  var isC = stt === "confirmed", isCand = stt === "candidate";
  var bg = isC ? "#e8f5e9" : "#fff4e5", bd = isC ? "#b7dfba" : "#ffd8a8", fg = isC ? "#137333" : "#9a5b00";
  /* v1.60.357：近 3 个交易日内完成的多日形态，徽标上直说「近 N 日」，不当成当天信号 */
  var tag = isC ? "" : (isCand ? " · 候选" : " · 近似");
  if (isC && it.windowed) tag = " · 近" + (it.back || 1) + "日";
  return '<span style="display:inline-block;background:' + bg + ';color:' + fg + ';border:1px solid ' + bd +
    ';border-radius:4px;padding:1px 5px;margin:0 4px 3px 0;font-size:11px">战法 ' + esc(meta.short) +
    tag + ' · ' + esc(it.note || '') + (it.windowed && it.sigDate ? '<span style="color:#5c7a63"> · 触发 ' + esc(String(it.sigDate).slice(5)) + '</span>' : '') + '</span>';
}
/* 步骤条：1✓ 2✓ 3? 4✓ 5·（·=执行层，?=未判定）。点开「分析」看日线，点「竞价复核」补第①③步。 */
function wfStepStrip(it){
  if (!it || !it.steps || !it.steps.length) return "";
  return it.steps.map(function(s){
    var mark = s.kind === "exec" ? "·" : (s.kind === "manual" ? "手" : (s.ok === true ? "✓" : (s.ok === false ? "✗" : "?")));
    var col = s.kind === "exec" ? "#9aa0a6" : (s.ok === true ? "#137333" : (s.ok === false ? "#b00020" : "#9a5b00"));
    var tip = "第" + s.no + "步 " + s.name + (s.book ? "｜书：" + s.book : "") + (s.v ? "｜" + s.v : "");
    return '<span title="' + esc(tip) + '" style="color:' + col + ';font-size:10.5px;font-weight:700;margin-right:7px;white-space:nowrap">' +
      s.no + mark + '</span>';
  }).join("");
}
function wfScanOne(item, wfKeys, bars){
  var code = normalizeSymbol(item.code);
  /* v1.60.284：港股/美股/B 股等直接说清「不参与」，不再让它去请求、再以「取数失败」含糊收场 */
  if (!/^(sh|sz|bj)\d{6}$/i.test(String(code || ""))) {
    return Promise.resolve({ __skip: true, code: code || item.code, name: item.name || "", bars: 0,
      reason: "非 A 股（" + String(code || item.code) + "），战法只吃 A 股日线" });
  }
  var url = klineUrlForLevel(code, "日线", bars);
  return fetchKlinePromise(url).then(function(text){
    if (!text || String(text).length < 50) throw new Error("行情空");
    var csv = parseKlineForLevel(text, code, "日线");
    var kl = loadKlines(csv);
    var n = kl ? kl.length : 0;
    if (n < 70) return { __skip: true, code: code, name: item.name || "", bars: n,
      reason: "日线仅 " + n + " 根（战法2 需 ≥70）" };
    var wf = (typeof WF !== "undefined")
      ? WF.evalAll(kl, wfKeys, { code: code, name: item.name || "",
          auction: (WF.auctionGet ? WF.auctionGet(code) : null),
          quote: (typeof wfPipeQuoteFor === "function" ? wfPipeQuoteFor(code) : null),
          pipe: (typeof wfPipePipeFor === "function" ? wfPipePipeFor(code) : null),
          cb: wfCbGet(),
          idxKl: (typeof wfIdxKl === "function" ? wfIdxKl() : null) })
      : { hits: [], items: [], any: false };
    var low10 = Math.min.apply(null, kl.slice(-10).map(function(b){ return b.low; }));
    var prevC = (n >= 2 && kl[n - 2].close > 0) ? kl[n - 2].close : 0;
    return { code: code, displayCode: String(code).replace(/^(sh|sz|bj)/i, ""), name: item.name || "",
      price: kl[n - 1].close, bars: n, lastDate: kl[n - 1].date, low10: low10,
      chg1: prevC ? (kl[n - 1].close / prevC - 1) * 100 : null,
      sec: item.sec || "", amt: item.amt || 0, wf: wf };
  });
}
/* v1.60.284：未命中的票也要能看「差在哪一项」，否则勾一个战法、跑出「命中 0」时
   界面上只有一句空话，用户既不知道是票不对还是条件太严。 */
function wfHardStat(r){
  var it = (r.wf && r.wf.items) ? r.wf.items[0] : null;
  if (!it) return { ok: 0, all: 0, fails: [], name: "" };
  if (it.steps && it.steps.length) {
    var f = it.steps.filter(function(s){ return s.kind === "filter"; });
    var bad = f.filter(function(s){ return s.ok === false; });
    var un = f.filter(function(s){ return s.ok === null; });
    return {
      ok: f.filter(function(s){ return s.ok === true; }).length,
      all: Math.max(0, f.length - un.length),
      fails: bad.map(function(s){ return "第" + s.no + "步 " + s.name + (s.v ? "（" + s.v + "）" : ""); })
        .concat(un.map(function(s){ return "第" + s.no + "步 未判定"; })),
      name: it.name || ""
    };
  }
  if (!it.checks) return { ok: 0, all: 0, fails: [], name: "" };
  var hard = it.checks.filter(function(c){ return c.ok !== null && !c.soft; });
  var b2 = hard.filter(function(c){ return !c.ok; });
  return {
    ok: hard.length - b2.length, all: hard.length,
    fails: b2.map(function(c){ return c.k + (c.v && c.v !== "—" ? "（" + c.v + "）" : ""); }),
    name: it.name || ""
  };
}
function wfMissRow(r){
  var disp = r.displayCode || String(r.code || "").replace(/^(sh|sz|bj)/i, "");
  var nm = String(r.name || "").trim();
  if (nm === disp || nm === String(r.code || "")) nm = "";
  var st = wfHardStat(r);
  var fenc = encodeURIComponent(JSON.stringify({ code: r.code, period: "日线", win: 10, bars: r.bars, hits: [] }));
  return '<div style="border:1px solid #eae5de;border-radius:10px;padding:8px 10px;margin-bottom:6px;background:#fcfbfa">' +
    '<div><b>' + esc(nm || disp) + '</b>' + (nm && nm !== disp ? ' <span style="color:#999">' + esc(disp) + '</span>' : '') +
    ' <span style="color:#333;margin-left:4px">' + (isFinite(r.price) ? r.price.toFixed(2) : "-") + '</span>' +
    ' <span style="color:#8e0000;cursor:pointer;margin-left:8px" data-bp-focus="' + esc(fenc) + '" onclick="bpOpenFromEl(this)">分析 ›</span></div>' +
    '<div style="font-size:11px;color:#666;margin-top:2px">' + esc(st.name) + ' 硬条件 ' + st.ok + '/' + st.all +
    ' · 未过：<span style="color:#b26a00">' + esc(st.fails.join("、") || "—") + '</span></div></div>';
}

/* v1.60.333 竞价复核：把候选票的 9:15—9:25 竞价四项存进 WF（按 6 位代码），
   扫描时喂给 evalW1 的第①③步。存的是用户从行情软件抄来的真实数据，App 不猜、不按日线换算。 */
function wfAuFill(code){
  var a = (typeof WF !== "undefined" && WF.auctionGet) ? WF.auctionGet(code) : null;
  var c6 = String(code || "").replace(/^(sh|sz|bj)/i, "");
  if ($("wfAuCode")) $("wfAuCode").value = c6;
  if ($("wfAuZt")) $("wfAuZt").value = (a && typeof a.zt === "boolean") ? (a.zt ? "1" : "0") : "";
  if ($("wfAuVr")) $("wfAuVr").value = (a && a.vr) ? a.vr : "";
  if ($("wfAuAmt")) $("wfAuAmt").value = (a && a.amt) ? a.amt : "";
  if ($("wfAuHands")) $("wfAuHands").value = (a && a.hands) ? a.hands : "";
  var card = $("wfAuCode");
  if (card && card.scrollIntoView) card.scrollIntoView({ behavior: "smooth", block: "center" });
  if (card && card.focus) card.focus();
}
function wfAuctionSave(){
  var hint = $("wfAuHint");
  var code = String((($("wfAuCode") || {}).value) || "").replace(/^(sh|sz|bj)/i, "").trim();
  if (!/^\d{6}$/.test(code)) { if (hint) { hint.style.color = "#b00020"; hint.textContent = "代码要 6 位数字，例如 600519。"; } return; }
  var zt = ($("wfAuZt") || {}).value;
  var vr = ($("wfAuVr") || {}).value, amt = ($("wfAuAmt") || {}).value, hands = ($("wfAuHands") || {}).value;
  var obj = { zt: zt === "1" ? true : (zt === "0" ? false : null), vr: vr, amt: amt, hands: hands };
  if (!zt && !vr && !amt && !hands) {
    if (typeof WF !== "undefined" && WF.auctionSet) WF.auctionSet(code, null);
    if (hint) { hint.style.color = "#5f6368"; hint.textContent = "已清除 " + code + " 的竞价数据。"; }
    return;
  }
  var rec = (typeof WF !== "undefined" && WF.auctionSet) ? WF.auctionSet(code, obj) : null;
  if (!rec) { if (hint) { hint.style.color = "#b00020"; hint.textContent = "保存失败：浏览器不允许本地存储。"; } return; }
  var bad = [];
  if (rec.zt === false) bad.push("第①步：竞价未摸涨停");
  if (isFinite(rec.vr) && (rec.vr < 1 || rec.vr > 5)) bad.push("第③步：量比 " + rec.vr + " 不在 1~5");
  if (isFinite(rec.amt) && (rec.amt < 100 || rec.amt > 6000)) bad.push("第③步：成交额 " + rec.amt + " 万 不在 100~6000 万");
  if (isFinite(rec.hands) && (rec.hands < 3000 || rec.hands > 50000)) bad.push("第③步：手数 " + rec.hands + " 不在 3000~50000");
  if (hint) {
    hint.style.color = bad.length ? "#b26a00" : "#137333";
    hint.textContent = "已保存 " + code + "：" +
      (rec.zt === true ? "竞价摸过涨停" : rec.zt === false ? "竞价未摸涨停" : "试盘未填") +
      (isFinite(rec.vr) ? "，量比 " + rec.vr : "") +
      (isFinite(rec.amt) ? "，额 " + rec.amt + " 万" : "") +
      (isFinite(rec.hands) ? "，手数 " + rec.hands : "") +
      (bad.length ? "。" + bad.join("；") + "（这一项会判否）" : "，四项都在书本区间内。") +
      " 重新扫描即按书本第①③步判定。";
  }
}
function wfScan(){
  var wfKeys = wfChecked();
  var hint = $("wfHint"), out = $("wfOut"), btn = $("wfScanBtn"), stopBtn = $("wfStopBtn");
  if (!hint || !out) return;
  if (!wfKeys.length) {
    hint.style.color = "#b26a00";
    hint.textContent = "先在①战法库里勾至少一个战法（书本战法、模板或自定义都行）。";
    return;
  }
  var tokens = bpParseTokens(($("wfCodes") && $("wfCodes").value) || "");
  var scope = $("wfScope") ? $("wfScope").value : "market";
  if (tokens.length) scope = "custom";
  var rawLimit = parseInt((($("wfLimit") && $("wfLimit").value) || ""), 10);
  var limit = isFinite(rawLimit) ? Math.max(1, Math.min(6000, rawLimit)) : 200;
  if (!licConsume("scan_run", "战法选股")) return;
  try { wfIdxEnsure(); } catch (e) { __diag(e, "silent"); }
  var poolCap = (typeof LICX !== "undefined" && LICX.pool) ? LICX.pool() : 200;
  if (limit > poolCap) limit = poolCap;
  window.__wfStop = false;
  btn.disabled = true; out.innerHTML = ""; hint.style.color = "#5f6368";
  if (stopBtn) stopBtn.style.display = "";
  hint.textContent = "正在准备股票池（" + (scope === "market" ? "全市场 · 成交额" : scope === "hot" ? "热门板块" : scope === "watch" ? "复盘池" : "自定义代码") + "）…";
  var p, poolNote = "";
  if (scope === "custom") {
    p = bpResolveTokens(tokens).then(function(list){
      var dropped = window.__bpDropped || [];
      poolNote = "股票池：自定义 " + tokens.length + " 个代码 → 有效 " + list.length + " 只" +
        (dropped.length ? "（未解析：" + dropped.slice(0, 4).join("、") + (dropped.length > 4 ? "…" : "") + "）" : "");
      return list;
    });
  } else if (scope === "hot") {
    p = Promise.resolve(bpHotPool());
    p = p.then(function(list){ poolNote = "股票池：热门板块候选 " + list.length + " 只"; return list; });
  } else if (scope === "watch") {
    p = Promise.resolve(RV_UNIVERSE.map(function(u){ return { code: u.code, name: u.name }; }));
    p = p.then(function(list){ poolNote = "股票池：复盘池 " + list.length + " 只"; return list; });
  } else {
    p = bpUniverse(limit, function(got, need, real){
      hint.textContent = "正在取全市场列表 " + Math.min(got, need) + "/" + need + "（已取 " + real + " 只）…";
    }).then(function(list){
      poolNote = "股票池：全市场按成交额 " + list.length + " 只" +
        (list.length < limit * 0.5 ? "（请求 " + limit + "，只取到 " + list.length + "，接口可能限流）" : "");
      return list;
    });
  }
  return p.then(function(list){
    if (!list.length) throw new Error(scope === "custom" ? "自定义代码没有解析出有效股票" : "没有可扫描的股票：换股票池，或填代码");
    if (list.length > limit) list = list.slice(0, limit);
    /* v1.60.356：CCI 月线战法（w12）要 ≥380 根日线才算得出月线 CCI，选中它时自动提到 520 根 */
    var bars = wfKeys.indexOf("w12") >= 0 ? 520 : 320;
    hint.textContent = "战法扫描 " + list.length + " 只 · 日线 " + bars + " 根 · " +
      wfKeys.map(function(k){ var m = wfMeta(k); return m ? m.short : k; }).join("+") + "…";
    var done = 0, errs = [];
    return bpMapLimit(list, 4, function(it){
      if (window.__wfStop) return Promise.resolve(null);
      return wfScanOne(it, wfKeys, bars).catch(function(e){
        errs.push({ code: it.code, name: it.name || "", message: (e && e.message) || String(e) });
        return null;
      }).then(function(r){
        done++; hint.textContent = "已扫 " + done + "/" + list.length + "…";
        return r;
      });
    }).then(function(rows){
      var short = rows.filter(function(r){ return r && r.__skip; });
      var alive = rows.filter(function(r){ return r && !r.__skip; });
      try { wfEmoRender(alive); } catch (e) { __diag(e, "silent"); }
      var hit = alive.filter(function(r){ return r.wf && r.wf.any; }).sort(function(a, b){
        var aw = a.wf.hits.length, bw = b.wf.hits.length;
        if (bw !== aw) return bw - aw;
        return (b.amt || 0) - (a.amt || 0);
      });
      var near = alive.filter(function(r){
        return r.wf && !r.wf.any && r.wf.items.some(function(x){ return x.near; });
      }).sort(function(a, b){ return (b.amt || 0) - (a.amt || 0); });
      /* v1.60.284：未命中的票按「硬条件差几项」排出来，让「命中 0」也有可核对的信息 */
      var miss = alive.filter(function(r){
        return r.wf && !r.wf.any && !r.wf.items.some(function(x){ return x.near; });
      }).sort(function(a, b){
        var sa = wfHardStat(a), sb = wfHardStat(b);
        var ra = sa.all ? sa.ok / sa.all : 0, rb = sb.all ? sb.ok / sb.all : 0;
        if (rb !== ra) return rb - ra;
        return (b.amt || 0) - (a.amt || 0);
      });
      var okNo = Math.max(0, done - hit.length - near.length - short.length - errs.length);
      var per = wfKeys.map(function(k){
        var m = wfMeta(k), c = 0;
        hit.forEach(function(r){ if (r.wf.hits.indexOf(k) >= 0) c++; });
        return (m ? m.short : k) + " " + c;
      }).join(" · ");
      var capHit = 30, capNear = 20, capMiss = 10;
      var onlyW1 = wfKeys.length === 1 && wfKeys[0] === "w1";
      var onlyW2 = wfKeys.length === 1 && wfKeys[0] === "w2";
      var h = "";
      if (hit.length) {
        h += '<div style="font-size:11px;color:#137333;margin:2px 0 5px">命中 <b>' + hit.length +
          '</b> 只 <span style="color:#5c7a63">· ' + per + '</span></div>' + hit.slice(0, capHit).map(wfRowHtml).join("");
        if (hit.length > capHit) h += '<div style="font-size:10.5px;color:#8a6d3b;margin:2px 0 4px">命中较多：上面显示前 ' + capHit + ' 只，另有 ' + (hit.length - capHit) + ' 只未列出（缩小扫描数量或换股票池可看全）。</div>';
      } else if (onlyW1) {
        h += '<div style="color:#b26a00;padding:2px 0 6px">没有一只通过「' + esc((wfMeta("w1") || { name: "五步核心战法" }).name) + '」的全部硬条件（高开 1%~5%、无上涨遇阻、无多方减缓、量比≥1）。' +
          '下面按「差几项」列出最接近的，并写明是哪一项没过。</div>';
      } else if (onlyW2) {
        h += '<div style="color:#b26a00;padding:2px 0 6px">没有一只走完「' + esc((wfMeta("w2") || { name: "涨停板回调介入" }).name) + '」的完整链条。差 1~2 项的列在下面「近似」，可点「分析 ›」看图复核。</div>';
      } else if (wfKeys.length === 1 && wfKeys[0].indexOf("c_") === 0) {
        var cm = wfMeta(wfKeys[0]);
        h += '<div style="color:#b26a00;padding:2px 0 6px">没有一只通过「' + esc(cm ? cm.name : "自定义战法") + '」的全部条件。' +
          '下面按通过比例列出最接近的，并写明没过哪一项（缺数据的记「未判定」，不算命中）。</div>';
      } else {
        h += '<div style="color:#b26a00;padding:2px 0 6px">没有一只通过所勾战法的全部硬条件。下面按「差几项」列出最接近的。</div>';
      }
      if (near.length) {
        h += '<div style="font-size:11px;color:#9a5b00;margin:8px 0 5px">候选 / 近似（有步骤未判定或差 ≤2 项，<b>不算命中</b>）' + near.length + ' 只</div>' +
          near.slice(0, capNear).map(wfRowHtml).join("");
        if (near.length > capNear) h += '<div style="font-size:10px;color:#8a6d3b">近似只列前 ' + capNear + ' 只，另有 ' + (near.length - capNear) + ' 只。</div>';
      }
      if (!hit.length && miss.length) {
        h += '<div style="font-size:11px;color:#666;margin:8px 0 5px">未命中，按接近度列前 ' + Math.min(capMiss, miss.length) + ' 只' +
          (miss.length > capMiss ? '（共 ' + miss.length + ' 只）' : '') + '</div>' +
          miss.slice(0, capMiss).map(wfMissRow).join("");
        if (miss.length > capMiss) h += '<div style="font-size:10px;color:#8a6d3b">另有 ' + (miss.length - capMiss) + ' 只未列。</div>';
      }
      out.innerHTML = h;
      try {
        rvScanPush("战法", hit.map(function(r){
          var px = r.price, low = r.low10, stp = (isFinite(low) && low > 0 && isFinite(px)) ? low * 0.995 : null;
          return { code: r.code, name: r.name, price: px, priceSrc: "日线收盘",
                   buy: px, stop: stp, tp: (stp && px > stp) ? (px + 2 * (px - stp)) : null,
                   basis: "战法命中 · 买入=命中日收盘，止损=近10日最低-0.5%，止盈=2R",
                   src: wfKeys.map(function(k){ var m = wfMeta(k); return m ? m.short : k; }).join("+") };
        }));
      } catch (e) { __diag(e, "silent"); }
      var stopped = !!window.__wfStop;
      hint.style.color = (errs.length || short.length || stopped) ? "#b26a00" : "#137333";
      /* v1.60.284：跳过要分两类——「日线不足」是数据不够，「非 A 股」是压根不参与，
         混在一个数字里会让人以为行情坏了。 */
      var skipBars = short.filter(function(x){ return /日线仅/.test(String(x.reason || "")); });
      var skipOther = short.filter(function(x){ return !/日线仅/.test(String(x.reason || "")); });
      var head = (stopped ? "已停止：已扫 " + done + "/" + list.length + " 只" : "战法扫描完成：" + list.length + " 只") +
        " · 命中 " + hit.length + " · 候选 " + near.length + " · 未命中 " + okNo +
        " · 日线不足 " + skipBars.length + (skipOther.length ? " · 不参与 " + skipOther.length : "") + " · 取数失败 " + errs.length;
      var tail = "";
      if (skipOther.length) tail += "不参与：" + skipOther.slice(0, 4).map(function(x){
        return esc(x.displayCode || x.code) + "（" + esc(x.reason || "") + "）";
      }).join("；") + (skipOther.length > 4 ? "…" : "");
      if (skipBars.length) tail += (tail ? "<br>" : "") + "日线不足：" + skipBars.slice(0, 3).map(function(x){
        return esc(x.displayCode || x.code) + "（" + esc(x.reason || "") + "）";
      }).join("；") + (skipBars.length > 3 ? "…" : "");
      if (errs.length) tail += (tail ? "<br>" : "") + "取数失败：" + errs.slice(0, 3).map(function(x){
        return esc(String(x.code || "").replace(/^(sh|sz|bj)/i, "")) + "（" + esc(x.message) + "）";
      }).join("；") + (errs.length > 3 ? "…" : "");
      /* v1.60.333：战法1 五步已按书本拆全，第①③步是竞价口径——没填竞价数据时只出「候选」，
         不再拿日线代理冒充命中。这里提示去 ②′ 补数据。 */
      var w1un = 0;
      alive.forEach(function(r){
        if (!r.wf || r.wf.any) return;
        (r.wf.items || []).forEach(function(x){ if (x.key === "w1" && x.state === "candidate") w1un++; });
      });
      var w1Note = (w1un && wfKeys.indexOf("w1") >= 0)
        ? "战法1 有 " + w1un + " 只走到「候选」：第①步竞价涨停试盘、第③步量比/额/手数是 9:15—9:25 竞价口径，日线判不了。" +
          "在「②′ 竞价复核」抄入竞价数据后重跑，才可能变成命中。"
        : "";
      hint.innerHTML = (poolNote ? '<div style="font-size:10px;color:#5f6368;line-height:1.7">' + esc(poolNote) + '</div>' : "") +
        esc(head) + (tail ? '<div style="font-size:10px;color:#8a6d3b;line-height:1.7;margin-top:3px">' + tail + '</div>' : "") +
        (w1Note ? '<div style="font-size:10px;color:#8a6d3b;line-height:1.7;margin-top:3px">' + w1Note + '</div>' : "");
      return hit;
    });
  }).catch(function(e){
    var rv = [];
    try { rv = Object.keys(RV_FETCH_ERR || {}).map(function(k){ return RV_FETCH_ERR[k]; }); } catch (x) { __diag(x, "silent"); }
    hint.style.color = "#b00020";
    hint.textContent = "战法选股失败：" + ((e && e.message) || e) +
      (rv.length ? "（最近失败原因：" + String(rv[rv.length - 1]).slice(0, 80) + "）" : "");
  }).then(function(){
    btn.disabled = false;
    if (stopBtn) stopBtn.style.display = "none";
  });
}

function bpOpenFromEl(el){
  var f = null;
  try { f = JSON.parse(decodeURIComponent(el.getAttribute("data-bp-focus") || "")); } catch (e) { __diag(e, "silent"); }
  if (!f || !f.code) return;
  bpOpenAnalysis(f.code, f.period || "日线", f);
}
function bpOpenAnalysis(code, period, focus){
  var tab = document.querySelector('.mt[data-view="analyze"]');
  if (tab) tab.click();
  var on = document.querySelector('#tabs .tab[data-mode="online"]');
  if (on) on.click();
  if ($("codeInput")) $("codeInput").value = code;
  if ($("periodSel")) $("periodSel").value = period || "日线";
  if ($("klineReq") && focus && focus.bars) $("klineReq").value = String(focus.bars);
  /* v1.60.204：选股与分析必须同口径。选股按日线 600 根算出的一买，进分析页后
     若仍开「自动配级别」，顶部结论会切到 30 分钟，日线买点被藏起来。
     这里锁定为选股周期单级别，并保留选股命中点供顶部联动卡复核。 */
  window.__bpFocus = focus || null;
  window.__bpForceSingle = true;
  var chk = $("autoTripleChk");
  if (chk) chk.checked = false;
  setTimeout(function(){ if ($("fetchBtn")) $("fetchBtn").click(); }, 0);
}
function bpSearch(){
  var period = $("bpPeriod").value || "日线";
  var win = Math.max(1, parseInt($("bpWindow").value, 10) || 10);
  var rawLimit = parseInt(($("bpLimit").value || ""), 10);
  var limit = isFinite(rawLimit) ? Math.max(0, Math.min(6000, rawLimit)) : 200;
  var bars = bpBarsFor(period);
  var types = bpCheckedTypesRaw();
  /* v1.60.280：战法改由「按战法选股」独立按钮执行，这里只跑缠论买点，两者不再混在同一次扫描 */
  var wfKeys = [];
  var tokens = bpParseTokens($("bpCodes").value);
  var scope = $("bpScope") ? $("bpScope").value : "market";
  if (tokens.length) scope = "custom";
  var hint = $("bpHint"), out = $("bpOut"), btn = $("bpSearchBtn"), stopBtn = $("bpStopBtn");
  if (!types.length) {
    hint.style.color = "#b26a00";
    hint.textContent = "先勾至少一个买点类型；只想按战法筛股票，请去底部「战法」板块（那里不判买点）。";
    return;
  }
  /* 两个战法的口径都是日线（涨停幅度、横盘 1 个月、高开、量比 5 日均），
     换到 30 分钟/周线后每一根 K 的含义都变了，静默套用等于算错 —— 这里直接拦。 */
  if (wfKeys.length && period !== "日线") {
    hint.style.color = "#b26a00";
    hint.textContent = "战法选股按日线设计（高开、量比 5 日均、涨停、横盘 1 个月都是日线口径），请把周期切到「日线」。当前周期 " + period + " 未执行扫描。";
    return;
  }
  /* v1.60.276：搜索买点是全市场扫描，按功能矩阵消费“选股扫描”额度；股票池按档位压（免费 200 / 基础 400 / 高级 6000），命中只展示前 N 只 */
  if (!licConsume("scan_run", "选股扫描")) return;
  var poolCap = (typeof LICX !== "undefined" && LICX.pool) ? LICX.pool() : 200;
  if (limit > 0 && limit > poolCap) limit = poolCap;
  window.__bpStop = false;
  btn.disabled = true; out.innerHTML = ""; hint.style.color = "#5f6368";
  if (stopBtn) stopBtn.style.display = "";
  hint.textContent = "正在准备股票池（" + (scope === "market" ? "全市场 · 成交额" : scope === "hot" ? "热门板块" : scope === "watch" ? "复盘池" : "自定义代码") + "）…";
  var p;
  if (scope === "custom") {
    p = bpResolveTokens(tokens);
  } else if (scope === "hot") {
    p = Promise.resolve(bpHotPool());
  } else if (scope === "watch") {
    p = Promise.resolve(RV_UNIVERSE.map(function(u){ return { code:u.code, name:u.name }; }));
  } else {
    p = bpUniverse(limit, function(got, need, real){
      hint.textContent = "正在取全市场列表 " + Math.min(got, need) + "/" + need + "（已取 " + real + " 只）…";
    });
  }
  return p.then(function(list){
    if (!list.length) throw new Error(scope === "custom"
      ? "自定义代码没有解析出有效股票" : "没有可扫描的股票：换股票池，或填代码");
    if (limit > 0 && list.length > limit) list = list.slice(0, limit);
    hint.textContent = "扫描 " + list.length + " 只 · " + period + " · 回看 " + win + " 根 · " +
      (types.length ? types.map(function(t){ return BP_TYPE_LABEL[t]; }).join("/") : "仅战法") +
      (wfKeys.length ? " + 战法 " + wfKeys.map(function(k){ var m = WF.byKey(k); return m ? m.short : k; }).join("+") : "") + "…";
    var done = 0, errs = [];
    return bpMapLimit(list, 4, function(it){
      if (window.__bpStop) return Promise.resolve(null);
      return bpScanOne(it, period, win, bars, types, wfKeys).catch(function(e){
        errs.push({ code: it.code, name: it.name || "", message: (e && e.message) || String(e) });
        return null;
      }).then(function(r){
        done++; hint.textContent = "已扫 " + done + "/" + list.length + "…";
        return r;
      });
    }).then(function(rows){
      var short = rows.filter(function(r){ return r && r.__skip; });
      var hit = rows.filter(function(r){ return r && !r.__skip; }).sort(function(a, b){
        /* 战法-only 行没有 best（战法不看笔），用 999 兜底，否则 a.best.age 直接抛 TypeError */
        var aa = (a.best && isFinite(a.best.age)) ? a.best.age : 999;
        var bb = (b.best && isFinite(b.best.age)) ? b.best.age : 999;
        if (bb !== aa) return aa - bb;
        var aw = (a.wf && a.wf.any) ? a.wf.hits.length : 0, bw = (b.wf && b.wf.any) ? b.wf.hits.length : 0;
        if (bw !== aw) return bw - aw;
        return ((b.nn && b.nn.score && b.nn.score.buy) || 0) - ((a.nn && a.nn.score && a.nn.score.buy) || 0);
      });
      var okNo = Math.max(0, done - hit.length - short.length - errs.length);
      var cutN = 0;
      if (typeof LICX !== "undefined" && !LICX.isPro()) {
        var capPick = LICX.cap("scan_pick");
        if (hit.length > capPick) { cutN = hit.length - capPick; hit = hit.slice(0, capPick); }
      }
      /* 全市场模式列表里已带 f100，按代码贴回命中的那几只，剩下的一只一只补 */
      var secBy = {};
      list.forEach(function(it){ if (it && it.sec) secBy[rvSec6(it.code)] = it.sec; });
      hit.forEach(function(r){ var s = secBy[rvSec6(r.code)]; if (s) r.sec = s; });
      function tagShort(x){
        return esc(x.displayCode || x.code) + (x.name ? " " + esc(x.name) : "") +
          "（" + x.bars + "根/" + x.pens + "笔" + (x.autoExtended ? "，已回溯" : "") + "）";
      }
      function tagErr(x){
        return esc(String(x.code || "").replace(/^(sh|sz|bj)/i, "")) + (x.name ? " " + esc(x.name) : "") +
          "（" + esc(x.message || "取数失败") + "）";
      }
      var excluded = "";
      if (short.length) excluded += "样本不足 " + short.length + " 只（已自动回溯，仍不足 4 笔）" +
        (short.length > 4 ? "：" + short.slice(0, 4).map(tagShort).join("；") + "…" : "：" + short.map(tagShort).join("；"));
      if (errs.length) excluded += (excluded ? "<br>" : "") + "取数失败 " + errs.length + " 只" +
        (errs.length > 3 ? "：" + errs.slice(0, 3).map(tagErr).join("；") + "…" : "：" + errs.map(tagErr).join("；"));
      return rvSecResolve(hit).then(function(){
      window.__bpHit = hit;
      if (!hit.length) {
        out.innerHTML = '<div style="color:#b26a00;padding:6px 0">窗口内没有命中。' +
          (short.length || errs.length ? "本次另有样本不足 / 取数失败票，原因见上方。" : "") +
          '可放宽回看根数、换周期，或调整买点 / 战法勾选。</div>';
      } else {
        var bpN0 = hit.filter(function(r){ return r.hits && r.hits.length; }).length;
        out.innerHTML = '<div style="font-size:11px;color:#137333;margin-bottom:5px">命中 <b>' + hit.length +
          '</b> 只（买点 ' + bpN0 + '；按买点新鲜度 → 买分排序。战法请用上方独立按钮）</div>' +
          hit.map(function(r){ return bpRowHtml(r, period, win); }).join("") +
          (excluded ? '<div style="font-size:10px;color:#8a6d3b;line-height:1.7;margin-top:4px">未参与排序：' + excluded + '</div>' : "");
      }
      var stopped = !!window.__bpStop;
      hint.style.color = (errs.length || short.length || stopped) ? "#b26a00" : "#137333";
      var bpOnlyN = hit.filter(function(r){ return r.hits && r.hits.length; }).length;
      var head = (stopped ? "已停止：已扫 " + done + "/" + list.length + " 只" : "扫描完成：" + list.length + " 只") +
        " · 命中 " + hit.length + "（买点 " + bpOnlyN + "）" + " · 未命中 " + okNo +
        " · 样本不足 " + short.length + " · 取数失败 " + errs.length;
      hint.innerHTML = esc(head) + (excluded ? '<div style="font-size:10px;color:#8a6d3b;line-height:1.7;margin-top:3px">' + excluded + '</div>' : "") +
        (cutN > 0 ? '<div style="font-size:10px;color:#8e0000;line-height:1.7;margin-top:3px">' +
          (LICX.isBasic() ? "基础授权" : "免费版") + '只展示前 ' + hit.length +
          " 只，另有 " + cutN + " 只未列出；升级高级授权展示全部（每日扫描不限次）。</div>" : "");
      return hit;
      });
    });
  }).catch(function(e){
    hint.style.color = "#b00020";
    hint.textContent = "搜索失败：" + e.message;
  }).then(function(){
    btn.disabled = false;
    if (stopBtn) stopBtn.style.display = "none";
  });
}
/* ================= v1.60.287 战法板块（独立页）=================
   战法库：书本 2 个（w1/w2，引擎在 wf.js）+ 模板/自定义（条件由操作分解解析而来）。
   本页所有判定都走 WF.evalAll → 自定义走 WF.evalCustom，缺数据记「未判定」，不算命中。 */
function wfMeta(k){
  var lib = (typeof WF !== "undefined" && WF.LIB) ? WF.LIB() : [];
  for (var i = 0; i < lib.length; i++) if (lib[i].key === k) return lib[i];
  return null;
}
/* v1.60.357：勾选状态不再只读 DOM。
   旧版「已选 N 个」是数当前可见的 checkbox，一搜索筛选就只剩筛出来的那几个（26 已选显示成 1 已选）；
   而且取消勾选后重新渲染会按「书本战法默认勾选」复原，用户以为勾选没保存。
   现在：一份 ct_wf_sel 落盘，渲染按 map 决定勾选，任何改动即时写回。 */
var WF_SEL = null;
function wfSelMap(){
  if (WF_SEL) return WF_SEL;
  try { WF_SEL = JSON.parse(localStorage.getItem("ct_wf_sel") || "null") || null; } catch (e) { WF_SEL = null; }
  return WF_SEL;
}
function wfSelSave(){
  try { localStorage.setItem("ct_wf_sel", JSON.stringify(wfSelMap() || {})); } catch (e) { __diag(e, "silent"); }
}
function wfSelSync(){
  var m = wfSelMap();
  if (!m) m = WF_SEL = {};
  document.querySelectorAll("input[data-wfc]").forEach(function(x){
    var k = String(x.getAttribute("data-wfc") || "");
    if (!k) return;
    if (x.checked) m[k] = 1; else delete m[k];
  });
  wfSelSave();
}
function wfChecked(){
  wfSelSync();
  var m = wfSelMap() || {}, out = [], known = {};
  try { (WF.LIB() || []).forEach(function (w) { known[w.key] = 1; }); } catch (e) { __diag(e, "silent"); }
  Object.keys(m).forEach(function (k) { if (!Object.keys(known).length || known[k]) out.push(k); });
  return out;
}
/* 首次进页面写 3 个通用形态模板：不是书本口径，标明来源，可删 */
function wfSeed(){
  try {
    if (localStorage.getItem("ct_wf_seed_v1")) return;
    localStorage.setItem("ct_wf_seed_v1", "1");
  } catch (e) { return; }
  if (typeof WF === "undefined" || !WF.loadCustom) return;
  var cur = WF.loadCustom().slice(0);
  if (cur.length) return;
  var seeds = [
    { name: "均线回踩（模板）", text: "站上 20 日线\n回撤 ≤8%\n缩量" },
    { name: "平台突破（模板）", text: "突破平台\n放量\n涨幅 ≥3%" },
    { name: "小盘低价启动（模板）", text: "股价 5~30 元\n站上 20 日线\n放量阳线 涨幅 ≥3%" }
  ];
  seeds.forEach(function(s, i){
    var p = WF.parseText(s.text);
    if (!p.conds.length) return;
    cur.push({ key: "c_seed" + (i + 1), name: s.name, text: s.text, conds: p.conds, ts: Date.now(), seed: true });
  });
  WF.saveCustom(cur);
}
var WF_OPEN = {}, WF_ONCE_ON = {};
function wfOpenLoad(){
  try { var o = JSON.parse(localStorage.getItem("ct_wf_open") || "{}"); WF_OPEN = (o && typeof o === "object") ? o : {}; }
  catch (e) { WF_OPEN = {}; }
}
/* v1.60.351：步骤口径配色 —— 竞价 / 日线 / 人工 / 执行 一眼分清 */
function wfBasisStyle(b){
  var x = String(b || "");
  if (x.indexOf("竞价") === 0) return { bg: "#fff4e5", c: "#9a5b00", b: "#f3d7ae" };
  if (x.indexOf("日线") === 0) return { bg: "#eef4ff", c: "#1a4b8c", b: "#cfe0f7" };
  if (x.indexOf("人工") === 0) return { bg: "#f3f0ff", c: "#5b3fbf", b: "#ddd3f7" };
  if (x.indexOf("执行") === 0) return { bg: "#e8f5e9", c: "#137333", b: "#b7dfba" };
  if (x.indexOf("指数") === 0) return { bg: "#fdf3f2", c: "#b3261e", b: "#f0c8c4" };
  if (x.indexOf("月线") === 0) return { bg: "#f6f1ff", c: "#5b3fbf", b: "#ded2f6" };
  if (x.indexOf("分时") === 0) return { bg: "#effaf9", c: "#0b6b62", b: "#c3e6e2" };
  if (x.indexOf("持仓") === 0) return { bg: "#fff8e6", c: "#8a5a00", b: "#f1ddb0" };
  if (x.indexOf("查表") === 0) return { bg: "#f1f7ee", c: "#3f6b2b", b: "#d5e6c8" };
  return { bg: "#f4f6fb", c: "#4a5b76", b: "#dde5f0" };
}
function wfKind(w){
  if (w.builtin) return { k: "书本", bg: "#eef4ff", c: "#1a4b8c", b: "#cfe0f7" };
  if (String(w.key).indexOf("c_seed") === 0) return { k: "模板", bg: "#f4f6fb", c: "#4a5b76", b: "#dde5f0" };
  return { k: "自定义", bg: "#e8f5e9", c: "#137333", b: "#b7dfba" };
}
function wfOpenAll(v){
  var lib = (typeof WF !== "undefined" && WF.LIB) ? WF.LIB() : [];
  lib.forEach(function(w){ WF_OPEN[w.key] = v ? 1 : 0; });
  try { localStorage.setItem("ct_wf_open", JSON.stringify(WF_OPEN)); } catch (e) { __diag(e, "silent"); }
  wfRenderLib();
}
/* 折叠/展开：状态存 ct_wf_open，刷新页面也保持 */
function wfToggleOpen(key){
  WF_OPEN[key] = WF_OPEN[key] ? 0 : 1;
  try { localStorage.setItem("ct_wf_open", JSON.stringify(WF_OPEN)); } catch (e) { __diag(e, "silent"); }
  wfRenderLib();
}
/* v1.60.355：战法库搜索 —— 中文关键词 / 战法编号 / 拼音首字母（w23 或 sy / sly 都能搜到） */
var WF_PY = {
  "五":"w","步":"b","核":"h","心":"x","战":"z","法":"f","涨":"z","停":"t","板":"b","回":"h","调":"d","介":"j","入":"r",
  "天":"t","衣":"y","无":"w","缝":"f","反":"f","包":"b","上":"s","影":"y","双":"s","均":"j","线":"x","完":"w","整":"z",
  "操":"c","盘":"p","体":"t","系":"x","成":"c","交":"j","明":"m","细":"x","识":"s","别":"b","庄":"z","家":"j","暗":"a","语":"y",
  "蛟":"j","龙":"l","出":"c","海":"h","一":"y","字":"z","形":"x","态":"t","飞":"f","雁":"y","开":"k","路":"l","竞":"j","价":"j",
  "选":"x","股":"g","器":"q","头":"t","月":"y","翻":"f","倍":"b","主":"z","力":"l","换":"h","手":"s","捉":"z","妖":"y","剖":"p",
  "析":"x","把":"b","握":"w","情":"q","绪":"x","节":"j","奏":"z","蚂":"m","蚁":"y","树":"s","擒":"q","可":"k","转":"z","债":"z",
  "三":"s","量":"l","单":"d","阴":"y","连":"l","定":"d","乾":"q","坤":"k","指":"z","标":"b","标":"b","准":"z","参":"c","数":"s",
  "定":"d","阳":"y","低":"d","吸":"x"
};
function wfInitials(txt){
  var out = "", i, ch;
  txt = String(txt || "");
  for (i = 0; i < txt.length; i++) { ch = txt.charAt(i); if (WF_PY[ch]) out += WF_PY[ch]; }
  return out;
}
function wfMatchKey(w, q){
  if (!q) return true;
  var hay = [w.key, w.name, w.desc || "", (w.conds || []).map(function (c) { return wfCondText ? wfCondText(c) : ""; }).join(" ")].join(" ").toLowerCase();
  if (hay.indexOf(q) >= 0) return true;
  if ((w.steps || []).some(function (x) { return (String(x.name || "") + String(x.book || "")).toLowerCase().indexOf(q) >= 0; })) return true;
  if (wfInitials(w.name).indexOf(q) >= 0) return true;
  if (q.replace(/^w/, "") && String(w.key).replace(/^w/, "").indexOf(q.replace(/^w/, "")) === 0) return true;
  return false;
}
function wfCondText(c){ try { return (typeof WF !== "undefined" && WF.condLabel) ? WF.condLabel(c) : ""; } catch (e) { return ""; } }
function wfQSync(){
  var box = $("wfQ"), wrap = $("wfQueryWrap");
  if (!box) return "";
  var q = (box.value || "").trim().toLowerCase();
  if (wrap) { if (q) wrap.classList.add("has"); else wrap.classList.remove("has"); }
  return q;
}
function wfLibSummaryQ(n, total, q){
  var tip = $("wfQTip");
  if (!tip) return;
  tip.textContent = q ? ("命中 " + n + " / " + total) : ("共 " + total + " 个");
}
function wfRenderLib(){
  var box = $("wfLibList");
  if (!box) return;
  var lib = (typeof WF !== "undefined" && WF.LIB) ? WF.LIB() : [];
  var allLib = lib.slice(), q = wfQSync();
  if (q) lib = lib.filter(function (w) { return wfMatchKey(w, q); });
  wfLibSummaryQ(lib.length, allLib.length, q);
  wfSelSync();                          /* 先把当前可见状态并回 map */
  var selInit = false;
  try { selInit = localStorage.getItem("ct_wf_sel_init") === "1"; } catch (e) { __diag(e, "silent"); }
  if (!selInit) {                       /* 第一次进页面（含老版本升级）：按默认值种一份 */
    var seed = {};
    allLib.forEach(function (w) { if (WF_ONCE_ON[w.key] || w.builtin) seed[w.key] = 1; });
    WF_SEL = seed; wfSelSave();
    try { localStorage.setItem("ct_wf_sel_init", "1"); } catch (e) { __diag(e, "silent"); }
  }
  var prev = wfSelMap() || {};
  var h = "";
  /* v1.60.357：多日形态不再只在「末根」成立才算，战法库里把口径写在最上面，避免误读 */
  h += '<div style="margin:6px 0 2px;padding:6px 9px;border-radius:9px;background:#f4f8f4;border:1px solid #dbe9dd;' +
    'font-size:10.4px;line-height:1.65;color:#3c4043"><b style="color:#137333">命中口径</b> · 末根当天走完算命中；' +
    '形态在<b>近 3 个交易日内</b>刚走完也算（徽标标「近N日」，并列触发日）。超过 3 日按<b>过期不追</b>处理，不回头认。</div>';
  lib.forEach(function(w){
    /* 首次进页面只勾书本战法；模板与自定义要用户自己勾，避免默认跑一堆口径不明的东西 */
    var on = prev[w.key] ? " checked" : "";
    var kd = wfKind(w);
    var open = !!WF_OPEN[w.key];
    var n = (w.conds || []).length;
    var cnt = w.builtin
      ? ((w.steps && w.steps.length ? (w.steps.length + " 步 · ") : "教材 + 查表 · ") + (w.key === "w6" ? "只读（需逐笔明细）" : "书页口径 · 只读"))
      : (n + " 条条件");
    h += '<div style="border:1px solid ' + (open ? "#cfe3d5" : "#ebeef2") + ';background:' + (open ? "#fbfdfb" : "#fff") +
      ';border-radius:10px;padding:8px 10px;margin-top:6px;box-shadow:' + (open ? "0 2px 8px rgba(15,123,63,.06)" : "none") + '">' +
      '<div style="display:flex;align-items:flex-start;gap:8px">' +
        '<input type="checkbox" data-wfc="' + esc(w.key) + '"' + on + '>' +
        '<div style="flex:1;min-width:0;cursor:pointer" onclick="wfToggleOpen(\'' + esc(w.key) + '\')">' +
          '<div style="font-size:12px;font-weight:800;line-height:1.5;word-break:break-word">' + esc(w.name) +
            ' <span style="background:' + kd.bg + ';color:' + kd.c + ';border:1px solid ' + kd.b + ';border-radius:5px;padding:0 5px;font-size:9.5px;font-weight:700;white-space:nowrap">' + kd.k + '</span></div>' +
          '<div style="font-size:10.5px;color:#6b7280;margin-top:2px">' + esc(cnt) + '</div>' +
        '</div>' +
        '<button class="mini-btn ghost" style="flex:0 0 auto;width:auto;height:30px;padding:0 8px;font-size:11px;font-weight:700;white-space:nowrap;color:#33475b;border-color:#d7dee8;background:#fff;margin-top:0;letter-spacing:0" onclick="wfToggleOpen(\'' + esc(w.key) + '\')">' + (open ? '收起 ▴' : '展开 ▾') + '</button>' +
      '</div>';
    if (open) {
      h += '<div style="margin-top:7px;border-top:1px dashed #e2e8ee;padding-top:7px">';
      if (w.builtin) {
        h += '<div style="font-size:10.8px;color:#3c4043;line-height:1.75">' + esc(w.desc || '') + '</div>';
        /* v1.60.350：书本战法的操作分解要看得见（逐步带原句与口径），不能只留一句概述 */
        if ((w.steps || []).length) {
          h += '<div style="margin:8px 0 0">' + w.steps.map(function (s) {
              var bs = wfBasisStyle(s.basis);
              return '<div style="display:flex;gap:7px;align-items:flex-start;margin-top:5px;padding:4px 7px;border-left:2px solid ' + bs.b +
                ';background:' + bs.bg + '33;border-radius:0 6px 6px 0">' +
                '<span style="flex:0 0 17px;height:17px;line-height:17px;text-align:center;border-radius:5px;background:' + bs.bg +
                ';color:' + bs.c + ';font-size:9.5px;font-weight:800;border:1px solid ' + bs.b + '">' + esc(String(s.no)) + '</span>' +
                '<div style="flex:1;min-width:0;font-size:10.6px;line-height:1.6;color:#3c4043">' +
                  '<b>' + esc(s.name) + '</b>' +
                  (s.basis ? '<span style="margin-left:5px;background:' + bs.bg + ';color:' + bs.c + ';border:1px solid ' + bs.b +
                    ';border-radius:4px;padding:0 4px;font-size:9px;font-weight:700;white-space:nowrap">' + esc(s.basis) + '</span>' : '') +
                  '<div style="color:#6b7280;font-size:10.1px;line-height:1.55;margin-top:1px">' + esc(s.book || '') + '</div>' +
                '</div></div>';
            }).join('') + '</div>';
        }
        h += '<div style="font-size:10px;color:#8a6d3b;line-height:1.6;margin-top:5px">书本战法由引擎逐项判定（硬条件 / 软条件 / 未参与 三级），改了就不是书上口径，所以不给改；要按自己的理解调，去 ② 写一条操作分解存成自定义。</div>';
      } else {
        h += '<ol style="margin:0 0 0 17px;padding:0;font-size:10.8px;color:#3c4043;line-height:1.8">' +
          (w.conds || []).map(function(c){ return '<li>' + esc(WF.condLabel(c)) + '</li>'; }).join('') + '</ol>';
        if (w.text || w.desc) h += '<div style="font-size:10px;color:#9aa0a6;margin-top:5px;line-height:1.6;word-break:break-all">原文：' + esc(String(w.text || w.desc).replace(/\n/g, ' / ')) + '</div>';
        h += '<div style="display:flex;gap:8px;margin-top:7px">' +
          '<button class="mini-btn ghost" style="flex:1;width:auto;height:28px;font-size:11px;color:#1a4b8c;border-color:#cddff5;background:#f7fbff" onclick="wfEditCustom(\'' + esc(w.key) + '\')">编辑</button>' +
          '<button class="mini-btn ghost" style="flex:1;width:auto;height:28px;font-size:11px;color:#8e0000;border-color:#e8c9c9" onclick="wfDelCustom(\'' + esc(w.key) + '\')">删除</button>' +
          '</div>';
      }
      h += '</div>';
    }
    h += '</div>';
  });
  if (!lib.length) h = q
    ? '<div class="wf-quiet" style="padding:14px 4px;text-align:center;font-size:11.5px">没有匹配的战法：换个关键词，或点右侧 × 看全部 ' + allLib.length + ' 个</div>'
    : '<div style="font-size:11px;color:#999">战法库为空</div>';
  box.innerHTML = h;
  wfLibSummary();
}
function wfLibSummary(){
  var el = $("wfCount");
  if (!el) return;
  var keys = wfChecked();
  if (!keys.length) {
    el.textContent = "未启用";
    el.style.color = "#6b7280"; el.style.background = "#f4f6f8"; el.style.borderColor = "#e2e6ec";
    return;
  }
  el.textContent = "已选 " + keys.length + " 个";
  el.style.color = "#0f7b3f"; el.style.background = "#eefaf3"; el.style.borderColor = "#cfe8d9";
}
function wfDelCustom(key){
  if (typeof WF === "undefined" || !WF.loadCustom) return;
  if (!confirm("删除这个战法？")) return;
  var list = WF.loadCustom().filter(function(x){ return x.key !== key; });
  WF.saveCustom(list);
  wfRenderLib();
  wfRenderSched();
}
function wfParsePreview(){
  var out = $("wfCParseOut");
  if (!out) return;
  var text = ($("wfCText") && $("wfCText").value) || "";
  if (!String(text).trim()) { out.innerHTML = '<span style="color:#b00020">先写操作分解（一行一步）。</span>'; return; }
  var p = WF.parseText(text);
  var h = '<div style="color:#137333">识别出 <b>' + p.conds.length + '</b> 条可执行条件' + (p.unparsed.length ? '，<span style="color:#b26a00">' + p.unparsed.length + ' 句没识别</span>' : '') + '：</div>';
  if (p.conds.length) h += '<ol style="margin:3px 0 0 16px;padding:0">' + p.conds.map(function(c){
    return '<li>' + esc(WF.condLabel(c)) + ' <span style="color:#9aa0a6;font-size:10px">← ' + esc(String(c.raw || "").slice(0, 40)) + '</span></li>';
  }).join("") + '</ol>';
  if (p.unparsed.length) {
    h += '<div style="color:#b26a00;margin-top:4px">没识别（不会计入判定，可改写）：</div>' +
      '<ul style="margin:2px 0 0 16px;padding:0;color:#8a6d3b">' + p.unparsed.map(function(x){ return '<li>' + esc(x) + '</li>'; }).join("") + '</ul>';
  }
  out.innerHTML = h;
}
var WF_EDIT_KEY = null;
function wfEditCustom(key){
  var w = wfMeta(key);
  if (!w || w.builtin) return;
  WF_EDIT_KEY = key;
  if ($("wfCName")) $("wfCName").value = w.name || "";
  if ($("wfCText")) $("wfCText").value = (w.text || w.desc || "") || (w.conds || []).map(function(c){ return WF.condLabel(c); }).join("\n");
  var bar = $("wfEditBar");
  if (bar) {
    bar.style.display = "flex";
    bar.innerHTML = '<span style="flex:1;min-width:0">正在编辑：<b>' + esc(w.name) + '</b></span>' +
      '<span style="color:#8e0000;cursor:pointer;flex:0 0 auto" onclick="wfCancelEdit()">取消编辑</span>';
  }
  var btn = $("wfCSave");
  if (btn) btn.textContent = "保存修改";
  var out = $("wfCParseOut");
  if (out) out.innerHTML = '<span style="color:#4a5b76">已载入「' + esc(w.name) + '」的操作分解，改完点「保存修改」；改坏了点「取消编辑」。</span>';
  var t = $("wfCText");
  if (t && t.scrollIntoView) { try { t.scrollIntoView({ block: "center" }); } catch (e) { __diag(e, "silent"); } }
}
function wfCancelEdit(){
  WF_EDIT_KEY = null;
  if ($("wfCName")) $("wfCName").value = "";
  if ($("wfCText")) $("wfCText").value = "";
  var bar = $("wfEditBar");
  if (bar) { bar.style.display = "none"; bar.innerHTML = ""; }
  var btn = $("wfCSave");
  if (btn) btn.textContent = "保存为战法";
  var out = $("wfCParseOut");
  if (out) out.innerHTML = "";
}
function wfSaveCustom(){
  var out = $("wfCParseOut");
  var text = (($("wfCText") && $("wfCText").value) || "").trim();
  var name = (($("wfCName") && $("wfCName").value) || "").trim();
  if (!text) { if (out) out.innerHTML = '<span style="color:#b00020">操作分解为空（框里的灰字只是示例，要自己输入）。</span>'; return; }
  var p = WF.parseText(text);
  if (!p.conds.length) {
    if (out) out.innerHTML = '<span style="color:#b00020">一句都没识别出来，不能存成战法。可按上面的写法先改一改。</span>';
    return;
  }
  var list = WF.loadCustom().slice(0);
  var editing = null;
  if (WF_EDIT_KEY) {
    for (var i = 0; i < list.length; i++) if (list[i].key === WF_EDIT_KEY) { editing = list[i]; break; }
  }
  if (editing) {
    editing.name = name || editing.name;
    editing.text = text;
    editing.conds = p.conds;
    editing.ts = Date.now();
    WF.saveCustom(list);
    var msg = '<span style="color:#137333">已更新「' + esc(editing.name) + '」：' + p.conds.length + ' 条条件' +
      (p.unparsed.length ? '（另有 ' + p.unparsed.length + ' 句没识别，未计入）' : '') + '。勾选状态不变。</span>';
    wfCancelEdit();
    wfRenderLib();
    if (out) out.innerHTML = msg;
    wfLibSummary();
    return;
  }
  var key = "c_" + Date.now().toString(36);
  list.push({ key: key, name: name || ("自定义 " + (list.length + 1)), text: text, conds: p.conds, ts: Date.now() });
  WF.saveCustom(list);
  WF_OPEN[key] = 1;
  WF_ONCE_ON[key] = 1;
  try { localStorage.setItem("ct_wf_open", JSON.stringify(WF_OPEN)); } catch (e) { __diag(e, "silent"); }
  wfRenderLib();
  if (out) out.innerHTML = '<span style="color:#137333">已保存「' + esc(name || "自定义") + '」：' + p.conds.length + ' 条条件' +
    (p.unparsed.length ? '（另有 ' + p.unparsed.length + ' 句没识别，未计入）' : '') + '。已自动勾选并展开，可直接扫描。</span>';
  if ($("wfCName")) $("wfCName").value = "";
  wfLibSummary();
}


/* ===== v1.60.352 情绪周期（战法15 · 书页 P43—P57）与内置时刻表 =====
   书页的九阶段是定性圆环。引擎 emotionOf 已把它落成可复算的量价代理（阶段判定见 wf.js），
   这里只负责两件事：① 取上证/深成日线当「指数环境」；② 用扫描池内的涨跌家数当 breadth。
   全市场涨跌家数没有稳定接口 —— 卡片上直接写「池内口径」，不冒充全市场。 */
var WF_IDX = { sh: null, sz: null, ts: 0, err: "", busy: null };
var WF_LAST_ROWS = [];
function wfIdxKl(){ return WF_IDX.sh; }
function wfParseIdxJsonp(t){
  var str = String(t || "");
  var a = str.indexOf("["), b = str.lastIndexOf("]");
  if (a < 0 || b <= a) return null;
  var arr;
  try { arr = JSON.parse(str.slice(a, b + 1)); } catch (e) { return null; }
  if (!arr || !arr.length) return null;
  var out = [];
  arr.forEach(function(x){
    var d = x.day || x.date, c = +x.close;
    if (!d || !isFinite(c) || c <= 0) return;
    out.push({ date: d, open: +x.open, high: +x.high, low: +x.low, close: c, volume: +x.volume || 0 });
  });
  return out.length >= 30 ? out : null;
}
function wfFetchIdx(sym){
  var url = "https://quotes.sina.cn/cn/api/jsonp_v2.php/var%20_=/CN_MarketDataService.getKLineData?symbol=" +
    sym + "&scale=240&ma=no&datalen=90";
  return new Promise(function(res){
    var done = false;
    rawFetch(url, 15000, function(t){ if (done) return; done = true; res(wfParseIdxJsonp(t)); });
  });
}
function wfIdxEnsure(force){
  var now = Date.now();
  if (!force && WF_IDX.sh && now - WF_IDX.ts < 300000) return Promise.resolve(WF_IDX.sh);
  if (WF_IDX.busy) return WF_IDX.busy;
  WF_IDX.busy = Promise.all([wfFetchIdx("sh000001"), wfFetchIdx("sz399001")]).then(function(r){
    WF_IDX.busy = null;
    WF_IDX.sh = r[0] || WF_IDX.sh;
    WF_IDX.sz = r[1] || WF_IDX.sz;
    WF_IDX.ts = Date.now();
    WF_IDX.err = r[0] ? "" : "指数日线没取到（网络/接口），阶段判定暂缺，其余步骤照常";
    try { wfEmoRender(WF_LAST_ROWS); } catch (e) { __diag(e, "silent"); }
    return WF_IDX.sh;
  }).catch(function(e){
    WF_IDX.busy = null; WF_IDX.err = (e && e.message) || String(e); return WF_IDX.sh;
  });
  return WF_IDX.busy;
}
function wfBreadth(rows){
  var b = { n: 0, up: 0, down: 0, flat: 0, zt: 0, dt: 0 };
  (rows || []).forEach(function(r){
    if (!r || r.__skip || !isFinite(r.chg1)) return;
    b.n++;
    if (r.chg1 > 0.01) b.up++; else if (r.chg1 < -0.01) b.down++; else b.flat++;
    if (r.chg1 >= 9.7) b.zt++;
    if (r.chg1 <= -9.7) b.dt++;
  });
  return b;
}
/* 九阶段：书页 P44 的九张图，逐条给出「此刻该做什么」——这就是把定性圆环变成操作口令 */
var WF_EMO9 = [
  { s: 1, nm: "冰点", book: "情绪冰点，市场成交低迷", act: "空仓观察。此时任何接力的加速都极易引发兑现盘（P52），不试错。", tone: 0 },
  { s: 2, nm: "低位分歧", book: "低位分歧，资金试错", act: "只挑「超跌人气核心」小仓位试错（战法15 第②③步），错了就走。", tone: 1 },
  { s: 3, nm: "分歧转强", book: "分歧转强，市场多方胜出", act: "指数回暖 + 个股首次爆量 = 第一个试错买点，小仓位，不重仓（P55）。", tone: 1 },
  { s: 4, nm: "加速", book: "加速大阳线，市场更多人看多", act: "持有，等「一致高潮」；不在加速段末端追高。", tone: 1 },
  { s: 5, nm: "一致（高潮）", book: "看法一致（高潮），做多情绪高昂", act: "只减不加。高潮不是买点，是兑现窗口。", tone: 1 },
  { s: 6, nm: "高位分歧", book: "高位分歧，风险初现", act: "不新开仓；持仓守爆量阳线最低价这条铁底。", tone: 2 },
  { s: 7, nm: "分歧转弱", book: "分歧转弱，空方胜出", act: "跌破 5 日线先减，破爆量日最低清仓。", tone: 2 },
  { s: 8, nm: "分歧加速", book: "分歧加速，争相卖出（最美大阴）", act: "空仓，等新冰点。不在下跌加速里抢反弹。", tone: 2 },
  { s: 9, nm: "新冰点", book: "新的冰点，情绪回落", act: "回到第 1 阶段，记录本轮周期长度，等下一次低位分歧。", tone: 2 }
];
function wfEmoChip(e, cur){
  var t = e.tone, st;
  if (t === 1) st = "background:#fdeeec;border-color:#f0c8c4;color:#b3261e";
  else if (t === 2) st = "background:#eaf5ee;border-color:#c3e2cf;color:#146c33";
  else st = "background:#f4f6fb;border-color:#dde5f0;color:#4a5b76";
  var on = (cur === e.s) ? ";box-shadow:0 0 0 2px rgba(15,123,63,.22);font-weight:700" : "";
  return '<div style="border:1px solid;border-radius:9px;padding:6px 7px;' + st + on + '">' +
    '<div style="font-size:11px;line-height:1.35"><b>' + e.s + ' ' + esc(e.nm) + '</b>' +
    (cur === e.s ? '<span style="margin-left:4px;font-size:9px;background:#0f7b3f;color:#fff;border-radius:999px;padding:0 5px">现在</span>' : '') + '</div>' +
    '<div style="font-size:9.5px;opacity:.82;line-height:1.35;margin-top:2px">' + esc(e.book) + '</div></div>';
}
function wfEmoRender(rows){
  if (rows) WF_LAST_ROWS = rows;
  var head = $("wfEmoHead"), ring = $("wfEmoRing"), now = $("wfEmoNow");
  if (!head || !ring || !now) return;
  var sh = WF_IDX.sh, sz = WF_IDX.sz, st = null, err = WF_IDX.err;
  if (sh && (typeof WF !== "undefined") && WF.emotionOf) {
    try { st = WF.emotionOf(sh, wfBreadth(WF_LAST_ROWS)); } catch (e) { err = "阶段判定出错：" + ((e && e.message) || e); }
  }
  function pct(x){ return (typeof x === "number" && isFinite(x)) ? (x >= 0 ? "+" : "") + x.toFixed(2) + "%" : "—"; }
  var shC = sh ? ((sh[sh.length - 1].close / sh[sh.length - 2].close - 1) * 100) : null;
  var szC = sz ? ((sz[sz.length - 1].close / sz[sz.length - 2].close - 1) * 100) : null;
  var b = wfBreadth(WF_LAST_ROWS);
  var bTxt = b.n ? ("池内 " + b.n + " 只：涨 " + b.up + " / 跌 " + b.down + " / 平 " + b.flat + "（涨停 " + b.zt + " · 跌停 " + b.dt + "）") : "池内涨跌：还没扫过（扫一次或用时刻表自动跑）";
  head.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:8px;font-size:11.5px;line-height:1.7">' +
    '<span>上证 <b style="color:' + (shC >= 0 ? "#b3261e" : "#146c33") + '">' + pct(shC) + '</b></span>' +
    '<span>深成 <b style="color:' + (szC >= 0 ? "#b3261e" : "#146c33") + '">' + pct(szC) + '</b></span>' +
    '<span style="color:#5f6368">' + esc(bTxt) + '</span></div>' +
    '<div style="font-size:10px;color:#8a6d3b;line-height:1.6;margin-top:2px">口径：指数取新浪日线（90 根）；涨跌家数只统计<b>当前扫描池</b>——全市场涨跌家数没有稳定接口，不冒充全市场。</div>';
  ring.innerHTML = WF_EMO9.map(function(e){ return wfEmoChip(e, st ? st.stage : 0); }).join("");
  if (st && st.stage >= 1) {
    var cur = WF_EMO9[st.stage - 1];
    now.innerHTML = '<div style="background:' + (cur.tone === 1 ? "#fdf3f2" : cur.tone === 2 ? "#eef8f2" : "#f7f8fa") +
      ';border:1px solid ' + (cur.tone === 1 ? "#f0c8c4" : cur.tone === 2 ? "#c3e2cf" : "#e2e6ec") + ';border-radius:10px;padding:8px 10px">' +
      '<div style="font-size:12.5px"><b>第 ' + st.stage + ' 阶段 · ' + esc(st.name) + '</b>' +
      (st.date ? '<span style="color:#5f6368;font-size:10px;margin-left:6px">' + esc(st.date) + '</span>' : '') + '</div>' +
      '<div style="font-size:11px;color:#333;line-height:1.65;margin-top:3px">' + esc(cur.act) + '</div>' +
      '<div style="font-size:10px;color:#5f6368;line-height:1.6;margin-top:3px">引擎代理：当日 ' + pct(st.chg1) + ' · 5 日 ' + pct(st.chg5) +
      ' · 5 日线 ' + (isFinite(st.ma5) ? st.ma5.toFixed(2) : "—") + ' · 20 日线 ' + (isFinite(st.ma20) ? st.ma20.toFixed(2) : "—") + '</div></div>';
  } else {
    now.innerHTML = '<div style="font-size:11px;color:#b26a00;line-height:1.7">' + esc(err || "还没有指数日线：点「刷新指数」，或等 App 联网后自动取。") + '</div>';
  }
}
function wfEmoRefresh(){
  var hint = $("wfEmoHint");
  if (hint) { hint.style.color = "#5f6368"; hint.textContent = "正在取上证 / 深成日线…"; }
  return wfIdxEnsure(true).then(function(){
    wfEmoRender(WF_LAST_ROWS);
    if (hint) {
      hint.style.color = WF_IDX.sh ? "#137333" : "#b26a00";
      hint.textContent = WF_IDX.sh ? ("指数日线已更新：" + WF_IDX.sh[WF_IDX.sh.length - 1].date + " 收 " + WF_IDX.sh[WF_IDX.sh.length - 1].close.toFixed(2)) : (WF_IDX.err || "取数失败");
    }
  });
}
/* ---------- 战法20 可转债三项数据（集思录手工录入，三项缺一即「未判定」） ---------- */
function wfCbGet(){
  var o = null;
  try { o = JSON.parse(localStorage.getItem("ct_wf_cb") || "null"); } catch (e) { o = null; }
  if (!o || typeof o !== "object") return null;
  var r = {};
  ["scaleYi", "years", "allotPct"].forEach(function(k){
    var v = parseFloat(o[k]);
    if (isFinite(v)) r[k] = v;
  });
  return (r.scaleYi != null || r.years != null || r.allotPct != null) ? r : null;
}
function wfCbSave(){
  var o = {};
  [["cbScale", "scaleYi"], ["cbYears", "years"], ["cbAllot", "allotPct"]].forEach(function(p){
    var el = $(p[0]);
    if (!el) return;
    var v = parseFloat(String(el.value || "").replace(/[^0-9.\-]/g, ""));
    if (isFinite(v)) o[p[1]] = v;
  });
  try { localStorage.setItem("ct_wf_cb", JSON.stringify(o)); } catch (e) { __diag(e, "silent"); }
  var tip = $("cbTip");
  if (tip) tip.textContent = "已保存：" + (o.scaleYi != null ? ("规模 " + o.scaleYi + " 亿") : "规模未填") +
    " · " + (o.years != null ? ("年限 " + o.years + " 年") : "年限未填") + " · " +
    (o.allotPct != null ? ("配售 " + o.allotPct + "%") : "配售未填") + "（战法20 下轮扫描即按此判）";
}
function wfCbFill(){
  var o = wfCbGet();
  if (!o) return;
  if ($("cbScale") && o.scaleYi != null) $("cbScale").value = o.scaleYi;
  if ($("cbYears") && o.years != null) $("cbYears").value = o.years;
  if ($("cbAllot") && o.allotPct != null) $("cbAllot").value = o.allotPct;
}

/* 内置时刻表：书页分时段操作的落地表。管道三段时间读 wfPipeCfg，其余读 WF_SCHED 的内置任务 */
var WF_PLAN = [
  { t: "09:15", tag: "A", src: "pipe", act: "全市场扫涨停试盘，摸过涨停价的全部收藏", use: "战法1 第①步（流水线 A 段）" },
  { t: "09:25", tag: "B", src: "pipe", act: "只留高开 1%~5% 的票", use: "战法1 第②步（流水线 B 段）" },
  { t: "09:30", tag: "C", src: "pipe", act: "书页四条：涨幅3%~5% / 量比≥5 / 流通股≤10亿 / 外盘>内盘 → 分仓", use: "战法10（只认书页 P23—P24）" },
  { t: "09:35", tag: "S1", src: "sched", id: "b0935", act: "早盘扫描：天衣无缝 / 反包上影 / 蛟龙出海 / 一字涨停 / 飞雁开路 / 擒龙捉妖 / 双阳定乾坤（第二板早盘封）", use: "w3·w4·w7·w8·w9·w17·w23" },
  { t: "10:30", tag: "S2", src: "sched", id: "b1030", act: "盘中：主力521 回踩买点 / 龙回头", use: "w13·w11" },
  { t: "14:30", tag: "S3", src: "sched", id: "b1430", act: "尾盘定生死：涨停板回调 / 换手板加速", use: "w2·w14" },
  { t: "14:55", tag: "S4", src: "sched", id: "b1455", act: "尾盘最后 5 分钟：涨停三连阴低吸 / 双阳定乾坤封板确认 / 三连阴涨停反包 / 双阳单阴", use: "w22·w23·w24·w26" },
  { t: "15:05", tag: "S5", src: "sched", id: "b1505", act: "收盘复盘：情绪周期 + 龙头剖析 + 蚂蚁上树 + 双指标妖股（含标准参数版）/ SAR / 量价反包", use: "w15·w16·w18·w19·w21·w25" },
  { t: "15:10", tag: "S6", src: "manual", scope: "manual", act: "可转债三步成妖：剩余规模 / 剩余年限 / 股东配售率三项录入后速判", use: "w20（可转债不在 A 股日线池，手工录入）" }
];
var WF_SEED = [
  { id: "b0935", at: "09:35", days: [1, 2, 3, 4, 5], keys: ["w3", "w4", "w7", "w8", "w9", "w17", "w23"], scope: "market", limit: 200, codes: "", enabled: true, lastRun: "", builtin: 1 },
  { id: "b1030", at: "10:30", days: [1, 2, 3, 4, 5], keys: ["w13", "w11"], scope: "market", limit: 200, codes: "", enabled: true, lastRun: "", builtin: 1 },
  { id: "b1430", at: "14:30", days: [1, 2, 3, 4, 5], keys: ["w2", "w14"], scope: "market", limit: 200, codes: "", enabled: true, lastRun: "", builtin: 1 },
  { id: "b1455", at: "14:55", days: [1, 2, 3, 4, 5], keys: ["w22", "w23", "w24", "w26"], scope: "market", limit: 200, codes: "", enabled: true, lastRun: "", builtin: 1 },
  { id: "b1505", at: "15:05", days: [1, 2, 3, 4, 5], keys: ["w15", "w16", "w18", "w19", "w21", "w25"], scope: "market", limit: 200, codes: "", enabled: true, lastRun: "", builtin: 1 }
];
function wfSeedSched(){
  var have = {}, touched = 0;
  (WF_SCHED || []).forEach(function(x){ if (x && x.id) have[x.id] = 1; });
  var add = 0;
  WF_SEED.forEach(function(x){
    if (!have[x.id]) {
      var c = JSON.parse(JSON.stringify(x));
      WF_SCHED.push(c); add++;
      return;
    }
    /* 已存在：老任务只做 key 合并 + 时刻同步，不动用户的开关/自选/次数 */
    WF_SCHED.forEach(function(y){
      if (!y || y.id !== x.id || !y.builtin) return;
      var ks = (y.keys || []).slice();
      x.keys.forEach(function(k){ if (ks.indexOf(k) < 0) ks.push(k); });
      if (ks.join() !== (y.keys || []).join()) { y.keys = ks; touched++; }
      /* v1.60.359：用户用「改时刻」改过的内置任务（atCustom=1）不再被种子冲回默认 */
      if (y.at !== x.at && !y.atCustom) { y.at = x.at; touched++; }
    });
  });
  /* 默认补上 w15/w16 的今日标记不受影响；只在缺项时写盘 */
  if (add || touched) wfSaveSched();
}
function wfToggleSched(id){
  WF_SCHED.forEach(function(x){ if (x.id === id) x.enabled = !x.enabled; });
  wfSaveSched(); wfRenderSched(); wfPlanRender();
  wfSyncAlarm(true);
}
function wfPlanRender(){
  var box = $("wfPlanList");
  if (!box) return;
  var cfg = (typeof wfPipeCfg === "function") ? wfPipeCfg() : { on: false, a: "09:15", b: "09:25", c: "09:30" };
  var today = wfYmd(new Date());
  box.innerHTML = WF_PLAN.map(function(p){
    var stTxt = "待跑", stC = "#8a6d3b";
    if (p.src === "pipe") {
      var k = p.tag.toLowerCase(), ago = (typeof wfPipeAgo === "function") ? wfPipeAgo(k) : null;
      if (!cfg.on) { stTxt = "流水线已关"; stC = "#8a6f5e"; }
      else if (ago != null) { stTxt = "今天已跑"; stC = "#137333"; }
    } else {
      var s = null;
      (WF_SCHED || []).forEach(function(x){ if (x.id === p.id) s = x; });
      if (p.scope === "manual") { stTxt = "手工速判"; stC = "#8a6d3b"; }
      else if (!s) { stTxt = "未建"; stC = "#8a6d3b"; }
      else if (!s.enabled) { stTxt = "已关"; stC = "#8a6f5e"; }
      else if (s.lastRun === today) { stTxt = "今天已跑"; stC = "#137333"; }
    }
    return '<div style="display:flex;gap:8px;align-items:flex-start;padding:6px 0;border-bottom:1px dashed #eee7dd">' +
      '<div style="flex:0 0 46px;text-align:center"><div style="font-size:12px;font-weight:700;color:#1a1a1a">' + esc(p.t) + '</div>' +
      '<div style="font-size:9px;color:#8a6d3b;letter-spacing:.5px">' + esc(p.tag) + '</div></div>' +
      '<div style="flex:1;min-width:0"><div style="font-size:11.5px;color:#222;line-height:1.55">' + esc(p.act) + '</div>' +
      '<div style="font-size:9.5px;color:#8a6d3b;line-height:1.5;margin-top:1px">' + esc(p.use) + '</div></div>' +
      '<div style="flex:0 0 auto;font-size:9.5px;color:' + stC + ';border:1px solid #eee1cf;border-radius:999px;padding:1px 6px;background:#fffdf8">' + esc(stTxt) + '</div></div>';
  }).join("");
}

/* ---------- 定时任务 ---------- */
var WF_SCHED = [], WF_ALERTS = [], WF_TICK_TIMER = null;
function wfPad2(n){ return (n < 10 ? "0" : "") + n; }
function wfYmd(d){ return d.getFullYear() + "-" + wfPad2(d.getMonth() + 1) + "-" + wfPad2(d.getDate()); }
function wfHM2M(s){ var a = String(s || "0:0").split(":"); return (parseInt(a[0], 10) || 0) * 60 + (parseInt(a[1], 10) || 0); }
/* v1.60.359：读走 nvGet（localStorage 空则回读原生副本），写走 nvSet（双写）。
   「内存里有、存储里没有」时立刻写回，绝不重新 seed 成默认——那正是旧版把用户配置冲掉的路径。 */
function wfLoadSched(){
  var raw = null;
  try { raw = nvGet("ct_wf_sched"); } catch (e) { raw = null; }
  var list = null;
  if (raw) { try { list = JSON.parse(raw); } catch (e) { list = null; } }
  if (list && list.length) {
    WF_SCHED = list;
    var lsRaw = null;
    try { lsRaw = localStorage.getItem("ct_wf_sched"); } catch (e) { lsRaw = ""; }
    if (!lsRaw) { try { nvSet("ct_wf_sched", JSON.stringify(list)); } catch (e) { __diag(e, "silent"); } }   /* 副本回填 */
  } else if (!WF_SCHED || !WF_SCHED.length) {
    WF_SCHED = [];
  } else {
    try { nvSet("ct_wf_sched", JSON.stringify(WF_SCHED)); } catch (e) { __diag(e, "silent"); }
  }
  var araw = null;
  try { araw = nvGet("ct_wf_alerts"); } catch (e) { araw = null; }
  if (araw) { try { WF_ALERTS = JSON.parse(araw) || []; } catch (e) { WF_ALERTS = []; } }
  wfSeedSched();
}
function wfSaveSched(){ try { nvSet("ct_wf_sched", JSON.stringify(WF_SCHED)); } catch (e) { __diag(e, "silent"); } }
function wfSaveAlerts(){ try { nvSet("ct_wf_alerts", JSON.stringify(WF_ALERTS.slice(0, 8))); } catch (e) { __diag(e, "silent"); } }

/* ===== v1.60.359 定时任务：下次时刻 · 常驻任务条 · 系统闹钟守护 =====
   要解决的两件事：
   ① 任务「存不住」：旧版只写 localStorage，进程被回收时来不及落盘，下次读到空数组 →
      重新 seed 内置任务，用户改过的时刻/开关被冲掉。现在一律 nvSet/nvGet 双写
      （见 wfLoadSched / wfSaveSched），7 个 key 已挂进 __nvSyncAll。
   ② 后台「不跑」：旧版只靠页面 setInterval(30s)，切后台被节流、锁屏即停。现在把
      「所有启用任务里最早的下次时刻」交给原生（WfTickReceiver），到点由 AlarmManager
      唤醒：进程活着就真跑，被回收就发通知点开补跑——不假装跑过。
   纯函数（wfNextAt / wfSchedState / wfAlarmPlan）不碰 DOM，可直接在页面里 evaluate 做回归。 */

var WF_GUARD = 0;          /* 1 = 原生闹钟已登记；0 = 只有前台定时器 */
var WF_ALARM_SIG = "";
var WF_BG_LAST = 0;

/* 下一次触发时刻（毫秒）：从 now 起，找 days 里最近的 at；今天已过就顺延到下一个符合的日期。
   返回 0 = 永不（没任务 / 已关 / days 为空）。 */
function wfNextAt(s, now){
  if (!s || s.enabled === false) return 0;
  now = (now == null) ? Date.now() : now;
  var atM = wfHM2M(s.at);
  var days = (s.days && s.days.length) ? s.days.map(Number) : [0, 1, 2, 3, 4, 5, 6];
  for (var i = 0; i <= 7; i++){
    var day = new Date(now);
    day.setHours(0, 0, 0, 0);
    day.setDate(day.getDate() + i);
    if (days.indexOf(day.getDay()) < 0) continue;
    var slot = day.getTime() + atM * 60000;
    if (slot > now + 1000) return slot;
  }
  return 0;
}

/* 任务状态：是否生效 / 现在是不是「已到点但今天还没跑」（4 小时内的待补跑）/ 下次时刻 */
function wfSchedState(s, now){
  now = (now == null) ? Date.now() : now;
  var on = !!(s && s.enabled !== false);
  var today = wfYmd(new Date(now));
  var atM = s ? wfHM2M(s.at) : 0;
  var d = new Date(now);
  var mins = d.getHours() * 60 + d.getMinutes();
  var dowOk = !!(s && (s.days || []).indexOf(d.getDay()) >= 0);
  var dueNow = !!(on && dowOk && s.lastRun !== today && s.skipToday !== today &&
                  mins >= atM && (mins - atM) <= 240);
  return { on: on, dueNow: dueNow, nextAt: on ? wfNextAt(s, now) : 0,
           at: s ? s.at : "", lastRun: s ? s.lastRun : "" };
}

/* 时刻文案：今天 09:35（约 12 分钟后）/ 12-08 09:35（约 18 小时后） */
function wfAtText(ts, now){
  if (!ts) return "—";
  now = (now == null) ? Date.now() : now;
  var d = new Date(ts), n = new Date(now);
  var hm = wfPad2(d.getHours()) + ":" + wfPad2(d.getMinutes());
  var sameDay = d.getFullYear() === n.getFullYear() && d.getMonth() === n.getMonth() && d.getDate() === n.getDate();
  var day = sameDay ? "今天" : (wfPad2(d.getMonth() + 1) + "-" + wfPad2(d.getDate()));
  var diff = ts - now, left = "";
  if (diff > 0 && diff < 86400000) {
    var m = Math.round(diff / 60000);
    left = m >= 60 ? (Math.floor(m / 60) + " 小时" + (m % 60 ? " " + (m % 60) + " 分" : "")) : (m + " 分钟");
  } else if (diff >= 86400000) {
    left = Math.round(diff / 3600000) + " 小时";
  }
  return day + " " + hm + (left ? "（约 " + left + "后）" : "");
}

/* 所有启用任务里最早的下次时刻；dueNow 的任务按「现在 + 5 秒」算，避免闹钟排到过去 */
function wfAlarmPlan(now){
  now = (now == null) ? Date.now() : now;
  var best = 0, n = 0;
  (WF_SCHED || []).forEach(function(s){
    if (!s || s.enabled === false) return;
    n++;
    var st = wfSchedState(s, now);
    var at = st.dueNow ? (now + 5000) : st.nextAt;
    if (at && (!best || at < best)) best = at;
  });
  return { on: n > 0, nextAt: best, count: n };
}

function wfGuardText(){ return WF_GUARD ? "系统闹钟" : "仅前台"; }

/* 任务条：一直显示「生效几个 / 停止几个 + 下一次具体时刻 + 守护方式」。
   这是用户一眼确认「我的定时任务还在」的那一行；关闭不会让它消失，只会变成「已停止」。 */
function wfTaskBarPaint(){
  var el = $("wfTaskBar");
  if (!el) return;
  var now = Date.now();
  var on = 0, off = 0, best = 0, bestAt = "", lastAny = "";
  (WF_SCHED || []).forEach(function(s){
    if (!s) return;
    var st = wfSchedState(s, now);
    if (s.lastRun && (!lastAny || s.lastRun > lastAny)) lastAny = s.lastRun;
    if (!st.on) { off++; return; }
    on++;
    var at = st.dueNow ? (now + 5000) : st.nextAt;
    if (at && (!best || at < best)) { best = at; bestAt = s.at; }
  });
  var head, color, dot;
  if (on) { head = "任务生效中 · " + on + " 个" + (off ? "（另 " + off + " 个已停止）" : ""); color = "#137333"; dot = "●"; }
  else if (off) { head = "任务全部停止 · " + off + " 个参数保留"; color = "#8a6f5e"; dot = "○"; }
  else { head = "还没有定时任务"; color = "#8a6f5e"; dot = "○"; }
  var next = on
    ? (best && best <= now + 60000 ? "现在（待跑）" : wfAtText(best, now))
    : (lastAny ? "上次 " + lastAny : "—");
  el.style.color = color;
  el.innerHTML = '<b style="color:' + color + '">' + dot + " " + esc(head) + "</b>" +
    '<span style="color:#5f6368"> ｜ 下次 ' + esc(next) + (on && bestAt ? " · " + esc(bestAt) : "") + "</span>" +
    '<span style="color:#8a8a8a"> ｜ 守护 ' + esc(wfGuardText()) + "</span>";
}

/* 把「最早的下次时刻」交给原生。sig 没变就不重复登记，避免每 30 秒折腾一次 AlarmManager。 */
function wfSyncAlarm(force){
  var p = wfAlarmPlan();
  var sig = (p.on ? 1 : 0) + "|" + p.count + "|" + p.nextAt;
  if (!force && sig === WF_ALARM_SIG) { try { wfTaskBarPaint(); } catch (e) { __diag(e, "silent"); } return WF_GUARD === 1; }
  WF_ALARM_SIG = sig;
  var ok = false;
  try {
    ok = (NATIVE.canWfAlarm && NATIVE.canWfAlarm())
      ? NATIVE.setWfAlarm(p.nextAt, p.on, p.count, "战法定时任务 " + p.count + " 个")
      : false;
  } catch (e) { ok = false; }
  WF_GUARD = (ok && p.on) ? 1 : 0;   /* 全部关掉时不该再显示「系统闹钟在守」 */
  try { wfTaskBarPaint(); } catch (e) { __diag(e, "silent"); }
  return ok;
}

/* 改内置任务的时刻（保留星期、战法、开关）：到点自动跑，不用重建 */
function wfEditSchedAt(id){
  var s = null;
  (WF_SCHED || []).forEach(function(x){ if (x && x.id === id) s = x; });
  if (!s) return;
  var v = window.prompt("改成几点跑？（HH:MM，例如 09:35）", s.at || "09:35");
  if (v == null) return;
  v = String(v).trim();
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(v)) { __toast("时间格式应为 HH:MM，例如 09:35"); return; }
  s.at = v; s.atCustom = 1;
  /* 改到一个「今天已经过去」的时刻，不要把「今天」当成待补跑立刻扫一遍——
     用户改的是「以后几点跑」，不是「现在补一次」。 */
  var nowD = new Date(), today = wfYmd(nowD);
  var dowOk = (s.days || []).indexOf(nowD.getDay()) >= 0;
  if (dowOk && (nowD.getHours() * 60 + nowD.getMinutes()) >= wfHM2M(v)) s.skipToday = today;
  else delete s.skipToday;
  wfSaveSched(); wfRenderSched(); wfPlanRender();
  wfSyncAlarm(true);
  var hint = $("wfHint");
  if (hint) { hint.style.color = "#137333"; hint.textContent = "已改到 " + v + "：其余参数（星期 / 战法 / 开关）都保留，下次按新时刻跑。"; }
}

/* 后台唤醒入口（原生 evaluateJavascript 调）：页面可能 hidden，不能指望 setInterval */
window.__wfBgTick = function(src){
  try {
    var now = Date.now();
    if (now - WF_BG_LAST < 30000) return false;      /* 闹钟与定时器撞车时只认一次 */
    WF_BG_LAST = now;
    wfLoadSched();
    wfTick();
    wfSyncAlarm(true);
    return true;
  } catch (e) { return false; }
};
window.__wfOnBackground = function(){
  try { wfLoadSched(); wfSyncAlarm(true); } catch (e) { __diag(e, "silent"); }
};
window.__wfOnForeground = function(){
  try {
    wfLoadSched();
    wfRenderSched(); wfPlanRender();
    wfTick();                       /* 过点没跑的，回来就补 */
    wfSyncAlarm(true);
  } catch (e) { __diag(e, "silent"); }
};

function wfDaysLabel(days){
  var CN = "日一二三四五六";
  var d = (days || []).map(Number).filter(function(x){ return x >= 0 && x <= 6; });
  var u = []; d.forEach(function(x){ if (u.indexOf(x) < 0) u.push(x); });
  u.sort(function(a, b){ return a - b; });
  if (!u.length) return "—";
  if (u.length === 7) return "每天";
  if (u.length === 5 && u[0] === 1 && u[4] === 5) return "周一至周五";
  var seq = u.every(function(x, i){ return i === 0 || x === u[i - 1] + 1; });
  if (seq && u.length >= 3) return "周" + CN.charAt(u[0]) + "至周" + CN.charAt(u[u.length - 1]);
  return u.map(function(x){ return "周" + CN.charAt(x); }).join("、");
}
function wfRenderSched(){
  var box = $("wfSchedList");
  if (!box) return;
  if (!WF_SCHED.length) { box.innerHTML = '<div style="color:#999;font-size:11px">还没有定时任务。</div>'; return; }
  box.innerHTML = WF_SCHED.map(function(s){
    var names = (s.keys || []).map(function(k){ var m = wfMeta(k); return m ? m.short : k; }).join(" + ");
    var bd = s.builtin ? '<span style="font-size:9px;color:#137333;background:#eefaf3;border:1px solid #cfe8d9;border-radius:999px;padding:0 5px;margin-left:4px">内置</span>' : '';
    var off = s.enabled === false;
    var st = wfSchedState(s, Date.now());
    var nextTxt = !st.on ? "已停止 · 不再排" : (st.dueNow ? "已到点，等唤醒补跑" : wfAtText(st.nextAt, Date.now()));
    return '<div style="border:1px solid ' + (off ? "#eee7dd" : "#e4ded6") + ';border-radius:10px;padding:8px 10px;margin-bottom:6px;background:' + (off ? "#fbfaf8" : "#fff") + ';box-shadow:0 1px 2px rgba(35,29,22,.04)">' +
      '<div><b>' + esc(s.at) + '</b>' + bd + ' · ' + esc(wfDaysLabel(s.days)) +
      ' · ' + esc(names || "—") + (off ? '<span style="color:#8a6f5e;font-size:10px;margin-left:4px">已关</span>' : '') + '</div>' +
      '<div style="font-size:10.5px;color:#666;margin-top:2px">' + esc(s.scope === "custom" ? "自定义代码" : s.scope === "hot" ? "热门板块" : s.scope === "watch" ? "复盘池" : "全市场 · 成交额前 " + s.limit + " 只") +
      ' · ' + (s.lastRun ? '上次 ' + esc(s.lastRun) : "还没跑过") + '</div>' +
      '<div style="font-size:10.5px;color:' + (off ? '#8a6f5e' : '#1a56a0') + ';margin-top:2px">下次 ' + esc(nextTxt) +
      (off ? ' ｜ 参数已保留，启用即沿用' : ' ｜ 守护 ' + esc(wfGuardText())) + '</div>' +
      '<div style="margin-top:5px"><span class="wf-linkbtn" onclick="wfToggleSched(\'' + s.id + '\')">' + (off ? "启用" : "关闭") + '</span>' +
      '<span class="wf-linkbtn" onclick="wfEditSchedAt(\'' + s.id + '\')">改时刻</span>' +
      (s.builtin ? '' : '<span class="wf-linkbtn danger" onclick="wfDelSched(\'' + s.id + '\')">删除</span>') +
      '<span class="wf-linkbtn go" onclick="wfRunSchedNow(\'' + s.id + '\')">立即跑一次</span></div></div>';
  }).join("");
}
function wfDelSched(id){
  WF_SCHED = WF_SCHED.filter(function(x){ return x.id !== id; });
  wfSaveSched(); wfRenderSched(); wfPlanRender();
  wfSyncAlarm(true);
}
function wfAddSched(){
  var keys = wfChecked();
  var hint = $("wfHint");
  if (!keys.length) { if (hint) { hint.style.color = "#b26a00"; hint.textContent = "先在战法库里勾至少一个战法，再建定时任务。"; } return; }
  var at = ($("wfSchedAt") && $("wfSchedAt").value) || "09:25";
  var days = (($("wfSchedDays") && $("wfSchedDays").value) || "1,2,3,4,5").split(",").map(Number);
  var lim = parseInt(($("wfLimit") && $("wfLimit").value) || "200", 10);
  WF_SCHED.push({ id: "s" + Date.now().toString(36), at: at, days: days, keys: keys,
    scope: ($("wfScope") ? $("wfScope").value : "market"), limit: isFinite(lim) ? lim : 200,
    codes: ($("wfCodes") ? $("wfCodes").value : ""), enabled: true, lastRun: "" });
  wfSaveSched(); wfRenderSched();
  wfSyncAlarm(true);
  if (hint) { hint.style.color = "#137333"; hint.textContent = "已建定时任务：" + at + "，用 " + keys.length + " 个战法。到点由系统闹钟唤醒（后台也跑）。"; }
}
function wfPushAlert(a){
  WF_ALERTS.unshift(a);
  WF_ALERTS = WF_ALERTS.slice(0, 8);
  wfSaveAlerts(); wfRenderAlert();
}
function wfRenderAlert(){
  var box = $("wfAlertList");
  if (!box) return;
  if (!WF_ALERTS.length) { box.innerHTML = '<div style="color:#5f6368">还没有提醒。定时任务跑完会写在这里。</div>'; return; }
  box.innerHTML = WF_ALERTS.map(function(a){
    var d = new Date(a.ts);
    var when = wfPad2(d.getMonth() + 1) + "-" + wfPad2(d.getDate()) + " " + wfPad2(d.getHours()) + ":" + wfPad2(d.getMinutes());
    var rows = (a.rows || []).slice(0, 10).map(function(r){
      return '<div style="font-size:11px;color:#333">' + esc(r.name || "") + ' <span style="color:#888">' + esc(r.code || "") + '</span>' +
        (isFinite(r.price) ? ' <span style="margin-left:4px">' + r.price.toFixed(2) + '</span>' : '') +
        (r.hits && r.hits.length ? ' <span style="color:#137333;font-size:10px">' + esc(r.hits.map(function(k){ var m = wfMeta(k); return m ? m.short : k; }).join("+")) + '</span>' : '') + '</div>';
    }).join("");
    return '<div style="border:1px solid #e4ded6;border-radius:10px;padding:8px 10px;margin-bottom:6px;background:#fff;box-shadow:0 1px 2px rgba(35,29,22,.04)">' +
      '<div style="font-size:11.5px"><b>' + when + '</b> · ' + (a.manual ? '手动跑' : (a.catchUp ? '<span style="color:#b26a00">补跑</span>' : '按点跑')) +
      ' · 命中 <b style="color:' + (a.hitN ? "#137333" : "#666") + '">' + a.hitN + '</b>/' + a.total + '</div>' +
      '<div style="font-size:10.5px;color:#8a6d3b;margin-top:2px">' + esc((a.keys || []).map(function(k){ var m = wfMeta(k); return m ? m.short : k; }).join(" + ")) + '</div>' +
      (rows ? '<div style="margin-top:4px">' + rows + '</div>' : '') + '</div>';
  }).join("");
}
function wfBuildPool(scope, limit, codesText){
  var tokens = bpParseTokens(codesText || "");
  if (tokens.length) scope = "custom";
  if (scope === "custom") return bpResolveTokens(tokens).then(function(l){ return l || []; });
  if (scope === "hot") return Promise.resolve(bpHotPool() || []);
  if (scope === "watch") return Promise.resolve((RV_UNIVERSE || []).map(function(u){ return { code: u.code, name: u.name }; }));
  return bpUniverse(limit, function(){}).then(function(l){ return l || []; });
}
function wfSchedRun(s, catchUp, manual){
  if (!s) return Promise.resolve(null);
  if (typeof licConsume === "function" && !licConsume("scan_run", "定时战法")) return Promise.resolve(null);
  var lim = Math.max(1, Math.min(6000, s.limit || 200));
  return wfIdxEnsure().then(function(){
  return wfBuildPool(s.scope, lim, s.codes).then(function(list){
    if (!list || !list.length) throw new Error("没有可扫的股票");
    if (list.length > lim) list = list.slice(0, lim);
    var keys = s.keys || [];
    return bpMapLimit(list, 4, function(it){
      return wfScanOne(it, keys, keys.indexOf("w12") >= 0 ? 520 : 320).catch(function(){ return null; });
    }).then(function(rows){
      var alive = (rows || []).filter(function(r){ return r && !r.__skip; });
      try { wfEmoRender(alive); } catch (e) { __diag(e, "silent"); }
      var hit = alive.filter(function(r){ return r.wf && r.wf.any; }).sort(function(a, b){ return (b.amt || 0) - (a.amt || 0); });
      wfPushAlert({ ts: Date.now(), at: s.at, keys: keys, total: list.length, hitN: hit.length,
        catchUp: !!catchUp, manual: !!manual,
        rows: hit.slice(0, 10).map(function(r){ return { code: r.displayCode || r.code, name: r.name || "", price: r.price, hits: (r.wf.hits || []).slice(0, 3) }; }) });
      return hit;
    });
  });
  });
}
function wfRunSchedNow(id){
  var s = null;
  WF_SCHED.forEach(function(x){ if (x.id === id) s = x; });
  if (!s) return;
  var hint = $("wfHint");
  if (hint) { hint.style.color = "#5f6368"; hint.textContent = "正在跑定时任务 " + s.at + " …"; }
  wfSchedRun(s, false, true).then(function(hit){
    s.lastRun = wfYmd(new Date()); wfSaveSched(); wfRenderSched();
    wfSyncAlarm(true);
    if (hint) { hint.style.color = hit && hit.length ? "#137333" : "#b26a00"; hint.textContent = "定时任务跑完：命中 " + (hit ? hit.length : 0) + " 只，已写入战法提醒。"; }
  }).catch(function(e){
    if (hint) { hint.style.color = "#b00020"; hint.textContent = "定时任务失败：" + ((e && e.message) || e); }
  });
}
function wfTick(){
  try { wfPipeTick(); } catch (e) { __diag(e, "silent"); }
  try { wfPlanRender(); } catch (e) { __diag(e, "silent"); }
  var now = new Date(), today = wfYmd(now), dow = now.getDay();
  var mins = now.getHours() * 60 + now.getMinutes();
  wfLoadSched();
  WF_SCHED.forEach(function(s){
    if (!s.enabled || s.lastRun === today || s.skipToday === today) return;
    if ((s.days || []).indexOf(dow) < 0) return;
    var atM = wfHM2M(s.at);
    if (mins < atM) return;
    /* 到点即跑；错过但仍在 4 小时内 → 补跑一次，并标明是补跑 */
    var late = mins - atM;
    if (late > 240) return;
    s.lastRun = today; wfSaveSched();
    wfSchedRun(s, late > 1).catch(function(){});
  });
  try { wfTaskBarPaint(); } catch (e) { __diag(e, "silent"); }
  try { wfSyncAlarm(); } catch (e) { __diag(e, "silent"); }
}

/* ===== v1.60.349 竞价流水线（战法10 · 书本 9:15 / 9:25 / 9:30 三步全自动）
   源：新浪涨幅榜（分页 100，按涨幅倒序）取候选 → 腾讯批量快照（GBK，按 ~ 拆，只取数值字段）
   存储：ct_wf_pipe_cfg / ct_wf_w10_pool / ct_wf_w10_keep / ct_wf_w10_pick / ct_wf_w10_run
   战法1 的第①③步：A 段写 zt=true，B 段写量比/成交额/手数（竞价口径）。 */
var WF_PIPE = { poolKey: "ct_wf_w10_pool", keepKey: "ct_wf_w10_keep", pickKey: "ct_wf_w10_pick",
  cfgKey: "ct_wf_pipe_cfg", runKey: "ct_wf_w10_run", busy: 0, lastErr: "" };

function wfPipeCfg() {
  var d = { on: true, a: "09:15", b: "09:25", c: "09:30", top: 300 };
  try {
    var o = JSON.parse(nvGet(WF_PIPE.cfgKey) || "{}");
    for (var k in o) if (o[k] !== undefined && o[k] !== null) d[k] = o[k];
  } catch (e) { __diag(e, "silent"); }
  if (!(d.top >= 100)) d.top = 300;
  return d;
}
function wfPipeReadUI() {
  var d = wfPipeCfg(), on = $("wfPipeOn"), a = $("wfPipeA"), b = $("wfPipeB"), c = $("wfPipeC");
  if (on) d.on = !!on.checked;
  if (a && a.value) d.a = a.value;
  if (b && b.value) d.b = b.value;
  if (c && c.value) d.c = c.value;
  try { nvSet(WF_PIPE.cfgKey, JSON.stringify(d)); } catch (e) { __diag(e, "silent"); }
  return d;
}
function wfPipeGet(k, def) { try { var o = JSON.parse(nvGet(k) || "null"); return o || def; } catch (e) { return def; } }
function wfPipeSet(k, o) { try { nvSet(k, JSON.stringify(o)); } catch (e) { __diag(e, "silent"); } }
function wfPipeToday() { return wfYmd(new Date()); }
function wfPipeMark(stage) {
  var today = wfPipeToday(), run = wfPipeGet(WF_PIPE.runKey, {});
  if (!run || run.date !== today) run = { date: today };
  run[stage] = Date.now();
  wfPipeSet(WF_PIPE.runKey, run);
}
function wfPipeAgo(stage) {
  var today = wfPipeToday(), run = wfPipeGet(WF_PIPE.runKey, {});
  if (!run || run.date !== today || !run[stage]) return null;
  return Date.now() - run[stage];
}
function wfPipeLimit(code, name, pre) {
  var s = String(code || ""), st = /ST/i.test(String(name || ""));
  var pct = /^(300|301|688|689)/.test(s) ? 20 : (/^(4|8|920)/.test(s) ? 30 : (st ? 5 : 10));
  return Math.round(pre * (1 + pct / 100) * 100) / 100;
}
function wfPipeTxCodes(codes) {
  return (codes || []).map(function (c) {
    var s = String(c).replace(/^(sh|sz|bj)/i, "");
    if (/^(6|9)/.test(s)) return "sh" + s;
    if (/^(4|8)/.test(s)) return "bj" + s;
    return "sz" + s;
  });
}
function wfPipeTxParse(text) {
  var out = {}, arr = String(text || "").split(";"), i, f;
  for (i = 0; i < arr.length; i++) {
    var line = arr[i];
    if (line.indexOf('="') < 0) continue;
    f = line.slice(line.indexOf('="') + 2, line.lastIndexOf('"')).split("~");
    if (f.length < 52 || !/^\d{6}$/.test(f[2] || "")) continue;
    out[f[2]] = { name: f[1], code: f[2], price: +f[3], pre: +f[4], open: +f[5], vol: +f[6],
      outer: +f[7], inner: +f[8], chg: +f[32], high: +f[33], low: +f[34], amtWan: +f[37],
      turn: +f[38], floatCapYi: +f[44], limUp: +f[47], limDn: +f[48], vr: +f[49], avg: +f[51] };
  }
  return out;
}
function wfPipeTxBatch(codes) {
  var list = wfPipeTxCodes(codes), groups = [], i;
  for (i = 0; i < list.length; i += 60) groups.push(list.slice(i, i + 60));
  var out = {}, p = Promise.resolve();
  groups.forEach(function (g) {
    p = p.then(function () {
      return new Promise(function (res) {
        rawFetch("https://qt.gtimg.cn/q=" + g.join(",") + "&_=" + Date.now(), 12000, function (t) {
          if (t && String(t).indexOf("__ERR__") !== 0) {
            var m = wfPipeTxParse(t);
            for (var k in m) out[k] = m[k];
          }
          res();
        });
      });
    });
  });
  return p.then(function () { return out; });
}
function wfPipeSinaPage(page) {
  var u = "https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/Market_Center.getHQNodeData?page=" +
    page + "&num=100&sort=changepercent&asc=0&node=hs_a&_=" + Date.now();
  return new Promise(function (res) {
    rawFetch(u, 12000, function (t) {
      if (!t || String(t).indexOf("__ERR__") === 0) return res([]);
      try { var j = JSON.parse(t); res(Array.isArray(j) ? j : []); } catch (e) { res([]); }
    });
  });
}
function wfPipeBoard(top) {
  top = Math.max(100, Math.min(600, top || 300));
  var pages = Math.ceil(top / 100), out = [], p = Promise.resolve(), i;
  for (i = 1; i <= pages; i++) {
    (function (pn) {
      p = p.then(function () {
        return wfPipeSinaPage(pn).then(function (rows) {
          (rows || []).forEach(function (r) { if (r && /^(sh|sz)\d{6}$/.test(String(r.symbol || ""))) out.push(r); });
        });
      });
    })(i);
  }
  return p.then(function () { return out; });
}
/* A 段：9:15—9:20 涨停试盘 → 全部收藏（同一交易日内多次扫取并集） */
function wfPipeStageA(manual) {
  var cfg = wfPipeCfg(), today = wfPipeToday();
  return wfPipeBoard(cfg.top).then(function (rows) {
    if (!rows.length) throw new Error("涨幅榜取数失败（新浪接口无返回）");
    return wfPipeTxBatch(rows.map(function (r) { return r.code; })).then(function (q) {
      var pool = [], scan = 0;
      rows.forEach(function (r) {
        var s = q[String(r.code).replace(/^(sh|sz)/i, "")] || null;
        if (!s || !(s.pre > 0) || !(s.price > 0)) return;
        scan++;
        var lim = s.limUp > 0 ? s.limUp : wfPipeLimit(s.code, s.name, s.pre);
        if (!(s.price >= lim * 0.999 || s.high >= lim * 0.999)) return;
        pool.push({ c: s.code, code: wfPipeTxCodes([s.code])[0], n: r.name || s.name, price: s.price, pre: s.pre,
          lim: lim, chg: s.chg, vr: s.vr, amtWan: s.amtWan, hands: s.vol, ts: Date.now() });
      });
      var old = wfPipeGet(WF_PIPE.poolKey, { list: [] });
      if (old && old.date === today && old.list && old.list.length) {
        var seen = {};
        pool.forEach(function (x) { seen[x.c] = 1; });
        old.list.forEach(function (x) { if (!seen[x.c]) pool.push(x); });
      }
      pool.sort(function (a, b) { return (b.amtWan || 0) - (a.amtWan || 0); });
      wfPipeSet(WF_PIPE.poolKey, { date: today, ts: Date.now(), scanned: scan, list: pool });
      pool.forEach(function (x) {
        if (WF.auctionSet) WF.auctionSet(x.code, { zt: true, vr: x.vr, amt: Math.round(x.amtWan || 0), hands: Math.round(x.hands || 0) });
      });
      wfPipeMark("a");
      WF_PIPE.lastErr = "";
      wfPipeRender();
      return pool;
    });
  });
}
/* B 段：9:25 只留高开 1%~5%，同时写竞价口径的量比/额/手数 */
function wfPipeStageB(manual) {
  var pool = wfPipeGet(WF_PIPE.poolKey, { list: [] }), today = wfPipeToday();
  if (!pool.list || !pool.list.length) return Promise.reject(new Error("A 段池子是空的：今天没有试盘股（或还没跑 A）"));
  return wfPipeTxBatch(pool.list.map(function (x) { return x.c; })).then(function (q) {
    var keep = [], drop = [];
    pool.list.forEach(function (x) {
      var s = q[x.c];
      if (!s || !(s.pre > 0) || !(s.open > 0)) { drop.push({ c: x.c, n: x.n, gap: null, why: "无竞价快照" }); return; }
      var gap = (s.open / s.pre - 1) * 100;
      var o = { c: s.code, code: x.code, n: x.n || s.name, pre: s.pre, open: s.open, gap: gap, price: s.price,
        chg: s.chg, vr: s.vr, amtWan: s.amtWan, hands: s.vol, fc: s.floatCapYi, ts: Date.now() };
      if (gap >= 1 && gap <= 5) keep.push(o);
      else drop.push({ c: o.c, n: o.n, gap: gap, why: gap < 1 ? "高开不足 1%" : "高开超 5%" });
    });
    keep.sort(function (a, b) { return (b.amtWan || 0) - (a.amtWan || 0); });
    keep.forEach(function (o) {
      if (WF.auctionSet) WF.auctionSet(o.code, { zt: true, vr: o.vr, amt: Math.round(o.amtWan || 0), hands: Math.round(o.hands || 0) });
    });
    wfPipeSet(WF_PIPE.keepKey, { date: today, ts: Date.now(), list: keep, drop: drop });
    wfPipeMark("b");
    WF_PIPE.lastErr = "";
    wfPipeRender();
    return keep;
  });
}
/* C 段：9:30 机构特征 + 图形细筛（stamp 战法10 六步） */

/* v1.60.350 战法10 第 5 步「图形与指标细筛」的具体化（书上：剔除上涨遇阻、多方减缓，留上升潜力大的）
   上涨遇阻：① 距 60 日高 ≤3% 且当日长上影收阴；② 近 3 日出现「上影 ≥2 倍实体且 ≥3%」的抛压 K；
   多方减缓：① 量能三日递减；② 涨幅三日逐日收窄且末日 <2%；③ 收盘跌破 5 日均线。
   返回 { ok, hit[], slow[], txt }；ok=null 表示日线不足，不表态。 */
function wfPipeShape(kl) {
  if (!kl || kl.length < 25) return { ok: null, hit: [], slow: [], txt: "日线不足 25 根" };
  var n = kl.length, b = kl[n - 1], i, hit = [], slow = [];
  var hi60 = -1e9;
  for (i = Math.max(0, n - 60); i < n; i++) hi60 = Math.max(hi60, kl[i].high);
  var body = Math.abs(b.close - b.open) || 1e-6;
  var up = b.high - Math.max(b.open, b.close);
  var near = hi60 > 0 ? (hi60 / b.close - 1) * 100 : 99;
  if (near <= 3 && up >= body * 1.5 && b.close < b.open) hit.push("距 60 日高仅 " + near.toFixed(1) + "% 且长上影收阴（上涨遇阻）");
  var v5 = 0;
  for (i = n - 5; i < n - 1; i++) v5 += +kl[i].volume;
  v5 = v5 / 4;
  var vr = v5 > 0 ? (+b.volume) / v5 : null;
  if (vr != null && vr >= 1.8 && (b.close / kl[n - 2].close - 1) * 100 < 1) hit.push("量 " + vr.toFixed(1) + " 倍 5 日均量但涨幅 <1%（放量滞涨）");
  for (i = n - 3; i < n; i++) {
    if (i < 1) continue;
    var bb = kl[i], bd = Math.abs(bb.close - bb.open) || 1e-6, uw = bb.high - Math.max(bb.open, bb.close);
    if (uw >= bd * 2 && uw >= bb.high * 0.03 && bb.close < bb.open) {
      hit.push(bb.date + " 上影 " + (uw / bb.high * 100).toFixed(1) + "%、≥2 倍实体且收阴（上方抛压）");
      break;
    }
  }
  if (n >= 4 && +kl[n - 3].volume > +kl[n - 2].volume && +kl[n - 2].volume > +kl[n - 1].volume) slow.push("量能三日递减");
  if (n >= 4) {
    var c1 = (kl[n - 3].close / kl[n - 4].close - 1) * 100, c2 = (kl[n - 2].close / kl[n - 3].close - 1) * 100, c3 = (kl[n - 1].close / kl[n - 2].close - 1) * 100;
    if (c1 > c2 && c2 > c3 && c3 < 2) slow.push("涨幅三日收窄至 " + c3.toFixed(2) + "%");
  }
  var m5 = 0;
  for (i = n - 5; i < n; i++) m5 += +kl[i].close;
  m5 = m5 / 5;
  if (b.close < m5) slow.push("收盘 " + b.close.toFixed(2) + " 跌破 5 日线 " + m5.toFixed(2));
  var txt = hit.concat(slow).join("；");
  return { ok: (hit.length === 0 && slow.length === 0), hit: hit, slow: slow, txt: txt };
}

function wfPipeStageC(manual) {
  var keep = wfPipeGet(WF_PIPE.keepKey, { list: [] }), today = wfPipeToday();
  if (!keep.list || !keep.list.length) return Promise.reject(new Error("B 段保留池是空的（或还没跑 B）"));
  return wfPipeTxBatch(keep.list.map(function (x) { return x.c; })).then(function (q) {
    var picks = [], rej = [];
    return bpMapLimit(keep.list, 2, function (o) {
      var s = q[o.c] || {};
      /* 涨幅 3%~5% 是书页 9:25 竞价口径 → 优先用 B 段快照 */
      var chg = isFinite(o.chg) ? o.chg : s.chg;
      /* v1.60.349：机构特征三阈值是「竞价口径」，必须取 B 段 9:25 的快照；
         9:30 之后的成交额/手数已含连续竞价，直接拿会把所有票判成巨量。 */
      var vr = isFinite(o.vr) ? o.vr : s.vr;
      var amtWan = isFinite(o.amtWan) ? o.amtWan : s.amtWan;
      var hands = isFinite(o.hands) ? o.hands : s.vol;
      var fc = isFinite(o.fc) ? o.fc : s.floatCapYi;
      var quote = { pre: o.pre, open: o.open, price: isFinite(s.price) ? s.price : o.price, vr: vr, amtWan: amtWan,
        volHands: hands, floatCapYi: fc, outer: isFinite(s.outer) ? s.outer : (isFinite(o.outer) ? o.outer : null),
        inner: isFinite(s.inner) ? s.inner : (isFinite(o.inner) ? o.inner : null) };
      return new Promise(function (res) {
        fetchKlinePromise(klineUrlForLevel(o.code, "日线", 320)).then(function (text) {
          if (!text || String(text).length < 50) { rej.push({ c: o.c, n: o.n, why: "日线取数失败" }); return res(); }
          var kl = loadKlines(parseKlineForLevel(text, o.code, "日线"));
          if (!kl || kl.length < 30) { rej.push({ c: o.c, n: o.n, why: "日线不足 30 根" }); return res(); }
          var rr = null;
          try { rr = WF.evalBook("w10", kl, { code: o.code, name: o.n, quote: quote, pipe: { trial: true } }); } catch (e) { rr = null; }
          /* v1.60.351：书页四条（涨幅 3%~5% / 量比≥5 / 流通股≤10 亿股 / 外盘>内盘）是竞价 9:25 口径，
             C 段在 9:30 之后跑，用它做门禁会把整池判死 —— 所以 C 段走 w10 的「扩展口径」pipe.ok。 */
          var pipe = rr && rr.pipe ? rr.pipe : null;
          var pipeOk = pipe ? pipe.ok : null;
          var bk = rr && rr.book ? rr.book : null;
          var chgOk = isFinite(chg) ? (chg >= 3 && chg <= 5) : null;
          var shape = wfPipeShape(kl);
          var rec = { c: o.c, n: o.n, gap: o.gap, chg: chg, vr: vr, amtWan: amtWan, hands: hands, fc: fc,
            state: rr ? rr.state : "miss", note: rr ? rr.note : "判定异常", score: rr ? rr.score : 0,
            chgOk: chgOk, shapeOk: shape.ok, shapeTxt: shape.txt, price: quote.price, why: "",
            bookChg: bk ? bk.chg : null, bookVr: bk ? bk.vr : null, bookShare: bk ? bk.floatSharesYi : null,
            bookOi: bk ? bk.outerInner : null, bookAll: bk ? bk.allOk : null };
          if (!rr) rec.why = "判定异常";
          else if (pipeOk === true && shape.ok !== false) picks.push(rec);
          else if (pipeOk === false) {
            var bad = [];
            if (pipe.gapOk === false) bad.push("高开 " + (pipe.gap == null ? "—" : pipe.gap.toFixed(2)) + "% 不在 1%~5%");
            if (pipe.vrOk === false) bad.push("量比 " + (pipe.vr == null ? "—" : pipe.vr.toFixed(2)) + " 不在 1~5");
            if (pipe.amtOk === false) bad.push("成交额 " + Math.round(pipe.amtWan || 0) + " 万不在 100~6000 万");
            if (pipe.handsOk === false) bad.push("手数 " + Math.round(pipe.volHands || 0) + " 不在 3000~50000");
            rec.why = bad.length ? bad.join("；") : "扩展口径未过";
            rej.push(rec);
          } else if (shape.ok === false) { rec.why = "图形细筛： " + shape.txt; rej.push(rec); }
          else { rec.why = "竞价快照不全（扩展口径未判定）；书页四条 " + (bk && bk.allOk ? "已满足" : "未满足"); rej.push(rec); }
          res();
        }).catch(function () { rej.push({ c: o.c, n: o.n, why: "日线取数异常" }); res(); });
      });
    }).then(function () {
      picks.sort(function (a, b) { return (b.amtWan || 0) - (a.amtWan || 0); });
      wfPipeSet(WF_PIPE.pickKey, { date: today, ts: Date.now(), list: picks, rej: rej });
      wfPipeMark("c");
      WF_PIPE.lastErr = "";
      wfPipeRender();
      if (picks.length && typeof wfPushAlert === "function") {
        wfPushAlert({ ts: Date.now(), at: wfPipeCfg().c, keys: ["w10"], total: keep.list.length, hitN: picks.length,
          manual: !!manual, pipe: true,
          rows: picks.slice(0, 10).map(function (x) {
            return { code: x.c, name: x.n, price: x.price, hits: ["竞价精选 · 高开 " + (x.gap == null ? "—" : x.gap.toFixed(2)) + "% · 量比 " + (x.vr || 0).toFixed(2) + " · " + Math.round(x.amtWan || 0) + " 万"] };
          }) });
      }
      return picks;
    });
  });
}
/* 扫描页 / 战法10 用：把流水线的竞价快照喂给 evalW10 */
function wfPipeQuoteFor(code) {
  var c6 = String(code || "").replace(/^(sh|sz|bj)/i, "");
  var pick = wfPipeGet(WF_PIPE.pickKey, { list: [] }), keep = wfPipeGet(WF_PIPE.keepKey, { list: [] });
  var i, x;
  for (i = 0; i < (pick.list || []).length; i++) {
    x = pick.list[i];
    if (x.c === c6) return { pre: null, open: null, price: x.price, vr: x.vr, amtWan: x.amtWan, volHands: x.hands, floatCapYi: x.fc, outer: null, inner: null, __from: "pick" };
  }
  for (i = 0; i < (keep.list || []).length; i++) {
    x = keep.list[i];
    if (x.c === c6) return { pre: x.pre, open: x.open, price: x.price, vr: x.vr, amtWan: x.amtWan, volHands: x.hands, floatCapYi: x.fc, outer: null, inner: null, __from: "keep" };
  }
  return null;
}
function wfPipePipeFor(code) {
  var c6 = String(code || "").replace(/^(sh|sz|bj)/i, "");
  var pool = wfPipeGet(WF_PIPE.poolKey, { list: [] }), i;
  for (i = 0; i < (pool.list || []).length; i++) if (pool.list[i].c === c6) return { trial: true };
  return null;
}
function wfPipeFmt(ts) {
  if (!ts) return "—";
  var d = new Date(ts);
  return wfPad2(d.getHours()) + ":" + wfPad2(d.getMinutes());
}
function wfPipeNode(at, title, sub, n, tone) {
  var done = at && at !== "—";
  var col = tone, bg = tone + "14";
  return '<div style="flex:1;min-width:0;border:1px solid ' + (done ? col + "55" : "#e8ebf0") + ";background:" + (done ? bg : "#fafbfc") +
    ';border-radius:9px;padding:5px 7px">' +
    '<div style="font-size:9.5px;color:#8a8f99;font-weight:700;letter-spacing:.4px">' + esc(title) + '</div>' +
    '<div style="display:flex;align-items:baseline;gap:4px;margin-top:1px">' +
      '<span style="font-size:15px;font-weight:800;color:' + (done ? col : "#b9bec7") + ';line-height:1.1">' + (done ? n : "—") + '</span>' +
      '<span style="font-size:9px;color:#8a8f99">' + esc(sub) + '</span></div>' +
    '<div style="font-size:9px;color:' + (done ? col : "#b9bec7") + ';margin-top:2px">' + (done ? "✔ " + esc(String(at)) : "待运行") + '</div>' +
    '</div>';
}
function wfPipeRender() {
  var st = $("wfPipeState"), out = $("wfPipeOut");
  if (!st || !out) return;
  var cfg = wfPipeCfg(), today = wfPipeToday(), run = wfPipeGet(WF_PIPE.runKey, {});
  var pool = wfPipeGet(WF_PIPE.poolKey, {}), keep = wfPipeGet(WF_PIPE.keepKey, {}), pick = wfPipeGet(WF_PIPE.pickKey, {});
  var same = function (o) { return o && o.date === today; };
  var pn = same(pool) ? (pool.list || []).length : 0;
  var kn = same(keep) ? (keep.list || []).length : 0;
  var cn = same(pick) ? (pick.list || []).length : 0;
  var rn = (run && run.date === today) ? run : {};
  /* v1.60.351：面板改成「三段流水线 + 结果卡」，一眼看清 收池 → 保留 → 精选 的漏斗 */
  st.innerHTML = '<div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;font-size:10px;color:#5f6368">' +
      '<span style="background:' + (cfg.on ? "#e8f5e9" : "#f1f3f4") + ';color:' + (cfg.on ? "#137333" : "#5f6368") +
      ';border:1px solid ' + (cfg.on ? "#b7dfba" : "#e0e3e8") + ';border-radius:5px;padding:0 6px;font-weight:700">' +
      (cfg.on ? "⚡ 自动跑 · 开" : "自动跑 · 关") + '</span>' +
      '<span>今日 ' + esc(today) + '</span>' +
      '<span style="color:#b9bec7">|</span><span>09:15 试盘 → 09:25 高开 → 09:30 精选</span></div>' +
    '<div style="display:flex;gap:5px;margin-top:6px">' +
      wfPipeNode(rn.a, "09:15 试盘池", "只", pn, "#8a6d3b") +
      '<div style="align-self:center;color:#c8ccd3;font-size:11px">›</div>' +
      wfPipeNode(rn.b, "09:25 高开保留", "只", kn, "#1a4b8c") +
      '<div style="align-self:center;color:#c8ccd3;font-size:11px">›</div>' +
      wfPipeNode(rn.c, "09:30 竞价精选", "只", cn, "#0f7b3f") +
    '</div>' +
    (WF_PIPE.lastErr ? '<div style="margin-top:5px;font-size:10px;color:#b00020;line-height:1.5">' + esc(WF_PIPE.lastErr) + "</div>" : "");
  var rows = [];
  var head = function (txt, n, col) {
    return '<div style="display:flex;align-items:center;gap:6px;margin:9px 0 3px">' +
      '<span style="width:3px;height:11px;border-radius:2px;background:' + col + '"></span>' +
      '<span style="font-size:11px;font-weight:800;color:' + col + '">' + esc(txt) + '</span>' +
      '<span style="background:' + col + '14;color:' + col + ';border-radius:9px;padding:0 6px;font-size:9.5px;font-weight:700">' + n + ' 只</span></div>';
  };
  if (cn) {
    rows.push(head("竞价精选 · 扩展口径 + 图形细筛全过", cn, "#0f7b3f"));
    (pick.list || []).forEach(function (x, i) {
      rows.push('<div style="display:flex;gap:6px;align-items:center;padding:4px 2px;border-bottom:1px solid #f1f3f5">' +
        '<span style="flex:0 0 15px;height:15px;line-height:15px;text-align:center;border-radius:4px;background:#e8f5e9;color:#137333;font-size:9px;font-weight:800">' + (i + 1) + "</span>" +
        '<span style="flex:0 0 46px;font-size:10.5px;font-weight:700;color:#202124">' + esc(x.c) + "</span>" +
        '<span style="flex:1;min-width:0;font-size:10.5px;color:#3c4043;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.n || "") + "</span>" +
        '<span style="flex:0 0 auto;font-size:9.5px;color:#0f7b3f;background:#f1f8f3;border-radius:4px;padding:1px 5px">高开 ' + (x.gap == null ? "—" : x.gap.toFixed(2)) + "% · " + Math.round(x.amtWan || 0) + " 万" +
        (x.bookAll ? ' · 书页四条✔' : '') + "</span></div>");
    });
  }
  if (kn) {
    rows.push(head("高开保留 1%~5%（等 C 段细筛）", kn, "#1a4b8c"));
    (keep.list || []).slice(0, 8).forEach(function (x) {
      rows.push('<div style="display:flex;gap:6px;align-items:center;padding:3px 2px"><span style="flex:0 0 46px;font-size:10.5px;font-weight:700;color:#202124">' + esc(x.c) + "</span>" +
        '<span style="flex:1;min-width:0;font-size:10.5px;color:#3c4043;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.n || "") + "</span>" +
        '<span style="flex:0 0 auto;font-size:9.5px;color:#5f6368">' + (x.gap == null ? "—" : x.gap.toFixed(2)) + "% · 量比 " + (isFinite(x.vr) ? x.vr.toFixed(2) : "—") + "</span></div>");
    });
  }
  if (pn) {
    rows.push(head("试盘池（9:15—9:20 摸过涨停价）", pn, "#8a6d3b"));
    (pool.list || []).slice(0, 8).forEach(function (x) {
      rows.push('<div style="display:flex;gap:6px;align-items:center;padding:3px 2px"><span style="flex:0 0 46px;font-size:10.5px;font-weight:700;color:#202124">' + esc(x.c) + "</span>" +
        '<span style="flex:1;min-width:0;font-size:10.5px;color:#3c4043;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">' + esc(x.n || "") + "</span>" +
        '<span style="flex:0 0 auto;font-size:9.5px;color:#5f6368">' + (x.price || 0).toFixed(2) + " / 涨停 " + (x.lim || 0).toFixed(2) + "</span></div>");
    });
    if (pn > 8) rows.push('<div style="color:#8a8f99;font-size:9.5px;margin-top:2px">… 另有 ' + (pn - 8) + " 只</div>");
  }
  if (!rows.length) rows.push('<div style="color:#8a8f99;font-size:10.5px;line-height:1.6;margin-top:8px">今天还没有结果。开盘前 9:15 起会自动跑；也可以点上面的 A/B/C 手动补跑。</div>');
  out.innerHTML = rows.join("");
}
function wfPipeGo(fn, label, silent) {
  var hint = $("wfPipeHint");
  if (hint) { hint.style.color = "#0f7b3f"; hint.textContent = "正在跑 " + label + " 段…"; }
  WF_PIPE.busy = 1;
  return fn(true).then(function (r) {
    WF_PIPE.busy = 0;
    if (hint) { hint.style.color = "#0f7b3f"; hint.textContent = label + " 段完成：" + ((r || []).length) + " 只。"; }
    wfPipeRender();
    return r;
  }).catch(function (e) {
    WF_PIPE.busy = 0;
    WF_PIPE.lastErr = (e && e.message) ? e.message : String(e);
    if (hint) { hint.style.color = "#b00020"; hint.textContent = label + " 段失败：" + WF_PIPE.lastErr; }
    wfPipeRender();
    throw e;
  });
}
function wfPipeTick() {
  var cfg = wfPipeCfg();
  if (!cfg.on || WF_PIPE.busy) return;
  var now = new Date(), dow = now.getDay();
  if (dow === 0 || dow === 6) return;
  var m = now.getHours() * 60 + now.getMinutes(), a = wfHM2M(cfg.a), b = wfHM2M(cfg.b), c = wfHM2M(cfg.c);
  if (!(a > 0 && b > a && c >= b)) return;
  if (m >= a && m < b - 1) {
    var ago = wfPipeAgo("a");
    if (ago == null || ago > 110000) wfPipeGo(wfPipeStageA, "A", true).catch(function () {});
    return;
  }
  if (m >= b && m < c) {
    if (wfPipeAgo("b") == null) wfPipeGo(wfPipeStageB, "B", true).catch(function () {});
    return;
  }
  if (m >= c && m <= c + 6) {
    if (wfPipeAgo("c") == null) wfPipeGo(wfPipeStageC, "C", true).catch(function () {});
  }
}
function wfPipeBindUI() {
  var cfg = wfPipeCfg(), b;
  if ((b = $("wfPipeOn"))) b.checked = !!cfg.on;
  if ((b = $("wfPipeA"))) b.value = cfg.a;
  if ((b = $("wfPipeB"))) b.value = cfg.b;
  if ((b = $("wfPipeC"))) b.value = cfg.c;
  ["wfPipeOn", "wfPipeA", "wfPipeB", "wfPipeC"].forEach(function (id) {
    var el = $(id);
    if (el && !el.__pb) { el.__pb = 1; el.onchange = function () { wfPipeReadUI(); wfPipeRender(); }; }
  });
  if ((b = $("wfPipeRunA")) && !b.__cb) { b.__cb = 1; b.onclick = function () { wfPipeGo(wfPipeStageA, "A").catch(function () {}); }; }
  if ((b = $("wfPipeRunB")) && !b.__cb) { b.__cb = 1; b.onclick = function () { wfPipeGo(wfPipeStageB, "B").catch(function () {}); }; }
  if ((b = $("wfPipeRunC")) && !b.__cb) { b.__cb = 1; b.onclick = function () { wfPipeGo(wfPipeStageC, "C").catch(function () {}); }; }
  if ((b = $("wfPipeAll")) && !b.__cb) {
    b.__cb = 1;
    b.onclick = function () {
      wfPipeGo(wfPipeStageA, "A").then(function () { return wfPipeGo(wfPipeStageB, "B"); })
        .then(function () { return wfPipeGo(wfPipeStageC, "C"); }).catch(function () {});
    };
  }
  if ((b = $("wfPipeClear")) && !b.__cb) {
    b.__cb = 1;
    b.onclick = function () {
      wfPipeSet(WF_PIPE.poolKey, { date: "", list: [] });
      wfPipeSet(WF_PIPE.keepKey, { date: "", list: [] });
      wfPipeSet(WF_PIPE.pickKey, { date: "", list: [] });
      wfPipeSet(WF_PIPE.runKey, {});
      WF_PIPE.lastErr = "";
      var hint = $("wfPipeHint");
      if (hint) { hint.style.color = "#5f6368"; hint.textContent = "池子已清空（三个阶段的今日记录也清了，可重跑）。"; }
      wfPipeRender();
    };
  }
  wfPipeRender();
}

function wfPageBind(){
  wfPipeBindUI();
  wfSeed();
  wfLoadSched();
  wfOpenLoad();
  wfRenderLib();
  wfRenderSched();
  wfRenderAlert();
  try { wfEmoRender([]); wfPlanRender(); wfIdxEnsure(); } catch (e) { __diag(e, "silent"); }
  try {
    wfCbFill();
    var cbBtn = $("cbSave");
    if (cbBtn && !cbBtn.__b) { cbBtn.__b = 1; cbBtn.addEventListener("click", wfCbSave); }
  } catch (e) { __diag(e, "silent"); }
  var b;
  if ((b = $("wfEmoRefreshBtn")) && !b.__b) { b.__b = 1; b.onclick = function(){ wfEmoRefresh(); }; }
  if ((b = $("wfCParse")) && !b.__b) { b.__b = 1; b.onclick = wfParsePreview; }
  if ((b = $("wfCSave")) && !b.__b) { b.__b = 1; b.onclick = wfSaveCustom; }
  if ((b = $("wfSchedAdd")) && !b.__b) { b.__b = 1; b.onclick = wfAddSched; }
  if ((b = $("wfLibClear")) && !b.__b) { b.__b = 1; b.onclick = function(){ document.querySelectorAll("input[data-wfc]").forEach(function(x){ x.checked = false; }); wfSelSync(); wfLibSummary(); }; }
  if ((b = $("wfLibSelectBook")) && !b.__b) { b.__b = 1; b.onclick = function(){
    document.querySelectorAll("input[data-wfc]").forEach(function(x){ var k = String(x.getAttribute("data-wfc") || ""); x.checked = /^w\d+$/.test(k); });
    wfSelSync();
    wfLibSummary();
  }; }
  var box = $("wfLibList");
  if (box && !box.__b) { box.__b = 1; box.onchange = function(){ wfSelSync(); wfLibSummary(); }; }
  if ((b = $("wfQ")) && !b.__b) {
    b.__b = 1;
    b.oninput = function(){ wfRenderLib(); };
    b.onkeydown = function(ev){ if (ev && ev.key === "Enter") { ev.preventDefault(); b.blur(); } };
  }
  if ((b = $("wfQClear")) && !b.__b) {
    b.__b = 1;
    b.onclick = function(){ var q = $("wfQ"); if (q) { q.value = ""; q.focus(); } wfRenderLib(); };
  }
  if (!WF_TICK_TIMER) WF_TICK_TIMER = setInterval(function(){ try { wfTick(); } catch (e) { __diag(e, "silent"); } }, 30000);
  try { wfTick(); } catch (e) { __diag(e, "silent"); }
  try { wfSyncAlarm(true); } catch (e) { __diag(e, "silent"); }
}

function bpBind(){
  var btn = $("bpSearchBtn");
  if (btn && !btn.__bpBound) { btn.__bpBound = 1; btn.onclick = bpSearch; }
  var stop = $("bpStopBtn");
  if (stop && !stop.__bpBound) { stop.__bpBound = 1; stop.onclick = function(){ window.__bpStop = true; }; }
  var wfBtn = $("wfScanBtn");
  if (wfBtn && !wfBtn.__wfBound) { wfBtn.__wfBound = 1; wfBtn.onclick = wfScan; }
  var wfStop = $("wfStopBtn");
  if (wfStop && !wfStop.__wfBound) { wfStop.__wfBound = 1; wfStop.onclick = function(){ window.__wfStop = true; }; }
  document.querySelectorAll("input[data-wf]").forEach(function(x){
    if (!x.__wfBound) { x.__wfBound = 1; x.onchange = bpWfSummary; }
  });
  bpWfSummary();
  
  try { wfPageBind(); } catch (e) { console.error("wf page bind", e); }
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", bpBind);
else setTimeout(bpBind, 0);



/* v1.60.247 复盘页：每只票给出「所属板块 + 分析 ›」。
   板块只有两条来源，与选股页同一口径：① 生成本组的板块名（板块榜成分股本身）；
   ② ct_sector_v1 缓存（rvSecOf，来自 clist f100 / stock get f127）。都没有就写
   「板块未取到」，绝不按证券名称猜。 */


/* 与选股页「分析 ›」同一条链路：切分析页 → 回填代码 → 触发拉取并分析。
   根数清空＝走「留空=自动多档补拉」，不沿用上一次的输入。 */


/* 标的池没有分组，板块只能查缓存；缺的逐只问东财 stock/get 的 f127，取到回填并写缓存，
   取不到保持「板块未取到」，绝不按名字猜。
   v1.60.247：改成两轮——第一轮 120ms 间隔铺一遍，第二轮对仍缺的放慢到 700ms 再试一次，
   因为东财单 IP 连发会偶发 data:null（实测 002080 首轮拿不到、隔一会儿就回「玻璃玻纤」）。 */







/* ============ v1.55 联网数据层：模糊搜索 / 标的池 / 事件标签 / 结构图 / 台账校验 ============ */

/* v357.0 离线兜底：腾讯 smartbox 不通时（弱网 / 接口限流 / 浏览器跨域），
   仍然能按「代码 / 名称 / 拼音首字母」搜到常用标的，不至于一条候选都没有、名称只能空着。
   只内置常用 40 只 + 用户自己已登记的持仓，不塞全市场大表（否则网页体积翻倍）。 */
var SB_LOCAL = [
  ["601398","工商银行","gsyh"], ["601288","农业银行","nyyh"], ["601988","中国银行","zgyh"],
  ["601166","兴业银行","xyyh"], ["601818","光大银行","gdyh"], ["600000","浦发银行","pfyh"],
  ["600036","招商银行","zsyh"], ["000001","平安银行","payh"], ["601009","南京银行","njyh"],
  ["601318","中国平安","zgpa"], ["600519","贵州茅台","gzmt"], ["000858","五粮液","wly"],
  ["600176","中国巨石","zgjs"], ["002277","友阿股份","yagf"], ["000678","襄阳轴承","xyzc"],
  ["300750","宁德时代","ndsd"], ["002594","比亚迪","byd"], ["601899","紫金矿业","zjky"],
  ["600030","中信证券","zxzq"], ["601668","中国建筑","zgjz"], ["600028","中国石化","zgsh"],
  ["601857","中国石油","zgsy"], ["000651","格力电器","gldq"], ["000333","美的集团","mdjt"],
  ["600887","伊利股份","ylgf"], ["601012","隆基绿能","ljln"], ["002415","海康威视","hkws"],
  ["600276","恒瑞医药","hryy"], ["000002","万科A","wka"], ["600048","保利发展","blfz"],
  ["601006","大秦铁路","dqutl"], ["600050","中国联通","zglt"], ["600104","上汽集团","sqjt"],
  ["601238","广汽集团","gqjt"], ["601633","长城汽车","ccqc"], ["000725","京东方A","jdfa"],
  ["002475","立讯精密","lxjm"], ["300059","东方财富","dfcf"], ["600196","复星医药","fxyy"],
  ["601607","上海医药","shyy"], ["000538","云南白药","ynby"], ["600085","同仁堂","trt"]
];
/* ===== v1.60.370 股票名称层：记录/标的池只给代码时自动补中文名 =====
   根因：bpResolveTokens 对纯数字代码直接返回 {code, name:""}，扫描记录便把代码当名字；
   老记录里已经写成 name===code，也不能只等用户重跑。这里做三层：
   ① 内存/本地缓存 ct_name_map_v1（在线补到过就记住，换页不再重复请求）；
   ② 离线已知：SB_LOCAL 40 只 + 标的池 RV_UNIVERSE + 持仓登记；
   ③ 在线兜底：腾讯 smartbox 按代码搜，命中同名代码才落缓存，绝不按猜。 */
var CT_NAME_KEY = "ct_name_map_v1";
var CT_NAME_MAP = (function(){
  try { var o = JSON.parse(localStorage.getItem(CT_NAME_KEY) || "{}"); return (o && typeof o === "object") ? o : {}; }
  catch (e) { __diag(e, "silent"); return {}; }
})();
var CT_NAME_TRY = {};
function ctNameClean(code){ return String(code || "").replace(/^(sh|sz|bj)/i, "").toUpperCase(); }
function ctNameMemo(code, name){
  var c = ctNameClean(code), n = String(name || "").trim();
  if (!c || !n || n === c || n === String(code)) return false;
  if (CT_NAME_MAP[c] === n) return false;
  CT_NAME_MAP[c] = n;
  try { localStorage.setItem(CT_NAME_KEY, JSON.stringify(CT_NAME_MAP)); } catch (e) { __diag(e, "silent"); }
  return true;
}
function ctNameKnown(code){
  var c = ctNameClean(code);
  if (!c) return "";
  if (CT_NAME_MAP[c]) return CT_NAME_MAP[c];
  try {
    for (var i = 0; i < SB_LOCAL.length; i++) if (ctNameClean(SB_LOCAL[i][0]) === c) return SB_LOCAL[i][1];
  } catch (e) { __diag(e, "silent"); }
  try {
    for (var j = 0; j < (RV_UNIVERSE || []).length; j++) {
      var u = RV_UNIVERSE[j];
      if (ctNameClean(u.code) === c && u.name && ctNameClean(u.name) !== c) return u.name;
    }
  } catch (e) { __diag(e, "silent"); }
  try {
    var tds = rvTdLoad();
    for (var k = 0; k < tds.length; k++) {
      if (ctNameClean(tds[k].code) === c && tds[k].name && ctNameClean(tds[k].name) !== c) return tds[k].name;
    }
  } catch (e) { __diag(e, "silent"); }
  return "";
}
function ctNameSym(code){
  var c = ctNameClean(code);
  if (/^[0-9]{6}$/.test(c)) return (/^[69]/.test(c) ? "sh" : (/^[03]/.test(c) ? "sz" : "bj")) + c;
  if (/^[0-9]{5}$/.test(c)) return "hk" + c;
  if (/^[A-Z.]{1,6}$/.test(c)) return "us" + c;
  return "";
}
/* 腾讯快照是普通 JS 全局赋值（v_sh601398="1~工商银行~..."），用 <script> 跨域加载，
   不受 CORS 限制；WebView 与 file:// 页面都能用。GBK 响应靠 charset 声明解。 */
function ctNameQuote(code, cb){
  var c = ctNameClean(code), sym = ctNameSym(c);
  if (!sym) { cb(""); return; }
  var g = "v_" + sym, tag = document.createElement("script"), done = false;
  function finish(nm){
    if (done) return; done = true;
    try { if (tag.parentNode) tag.parentNode.removeChild(tag); } catch (e) { __diag(e, "silent"); }
    cb(nm || "");
  }
  tag.charset = "gbk";
  tag.src = "https://qt.gtimg.cn/q=" + sym + "&_=" + Date.now();
  tag.onload = function(){
    var raw = "";
    try { raw = String(window[g] || ""); } catch (e) { __diag(e, "silent"); }
    var f = raw.split("~");
    var nm = f.length > 2 ? String(f[1] || "").trim() : "";
    if (nm && ctNameMemo(c, nm)) { finish(nm); return; }
    finish("");
  };
  tag.onerror = function(){ finish(""); };
  setTimeout(function(){ finish(""); }, 9000);
  (document.head || document.documentElement).appendChild(tag);
}
function ctNameLookupOnline(code, cb){
  var c = ctNameClean(code);
  if (!c) { cb(""); return; }
  ctNameQuote(c, function(nm){
    if (nm) { cb(nm); return; }
    try {
      sbSearch(c, function(list){
        var hit = null;
        (list || []).forEach(function(x){ if (!hit && ctNameClean(x.code) === c && x.name) hit = x; });
        if (hit && ctNameMemo(c, hit.name)) { cb(hit.name); return; }
        cb(hit && hit.name ? hit.name : "");
      });
    } catch (e) { __diag(e, "silent"); cb(""); }
  });
}
function ctNameBackfill(codes, done){
  var seen = {}, q = [];
  (codes || []).forEach(function(c){ c = ctNameClean(c); if (c && !seen[c] && !ctNameKnown(c) && !CT_NAME_TRY[c]) { seen[c] = 1; q.push(c); } });
  if (!q.length) { done(0); return; }
  var i = 0, changed = 0;
  function step(){
    if (i >= q.length) { done(changed); return; }
    var c = q[i++]; CT_NAME_TRY[c] = Date.now();
    ctNameLookupOnline(c, function(nm){
      if (nm) changed++;
      setTimeout(step, 650);
    });
  }
    step();
}

function sbLocal(kw){
  var q = String(kw || "").trim().toLowerCase();
  if (!q) return [];
  var out = [];
  SB_LOCAL.forEach(function(x){
    if (x[0].indexOf(q) >= 0 || String(x[1]).toLowerCase().indexOf(q) >= 0 || x[2].indexOf(q) >= 0)
      out.push({ market: "", code: x[0], name: x[1], py: x[2] });
  });
  try {
    rvTdLoad().forEach(function(t){
      var c = String(t.code || ""), n = String(t.name || "").toLowerCase();
      if ((c.indexOf(q) >= 0 || (n && n.indexOf(q) >= 0)) &&
          !out.some(function(o){ return o.code === c; }))
        out.push({ market: "", code: c, name: t.name || c, py: "" });
    });
  } catch (e) { __diag(e, "silent"); }
  return out.slice(0, 10);
}

/* 腾讯 smartbox 把中文名转成了 \uXXXX，这里还原成真中文 */
function sbDecode(s){
  return String(s || "").replace(/\\u([0-9a-fA-F]{4})/g, function(_, h){ return String.fromCharCode(parseInt(h, 16)); });
}
function sbSearch(kw, cb){
  var q = String(kw || "").trim();
  if (!q || q.length < 1) { cb([]); return; }
  var url = "https://smartbox.gtimg.cn/s3/?q=" + encodeURIComponent(q) + "&t=all";
  fetchKlinePromise(url).then(function(t){
    var m = String(t || "").match(/v_hint="([^"]*)"/);
    // v357.0：接口没回 v_hint（限流 / 字段变了）时走本地兜底，不再直接给空列表
    if (!m) { cb(sbLocal(q)); return; }
    var out = [];
    sbDecode(m[1]).split("^").forEach(function(seg){
      var f = seg.split("~");
      if (f.length < 5) return;
      /* v1.58.0：原来只收 GP-A，搜「腾讯控股」「苹果」「英伟达」全被丢掉，
         这就是港美股在 App 里"搜不到"的直接原因。
         实测（2026-11-19）真实格式：A 股 GP-A；港股/美股的 f[4] 就是 "GP"（没有 -HK/-US 后缀），
         所以改用市场字段 f[0] 白名单过滤，基金/指数/板块（jj/zs/bk）自然被排除。 */
      var mk = String(f[0] || "").toLowerCase();
      var gp = String(f[4] || "");
      if (!/^(sh|sz|bj|hk|us)$/.test(mk)) return;
      if (gp !== "GP-A" && gp !== "GP") return;
      var code = normalizeSymbol(f[1]);
      if (!code) return;
      // A 股仍回传 6 位纯数字：标的库、持仓、复盘全按这个口径存，加前缀会匹配不上
      if (/^(sh|sz|bj)/.test(code)) code = code.slice(2);
      out.push({ market: mk, code: code, name: f[2], py: f[3] });
    });
    cb(out.length ? out.slice(0, 10) : sbLocal(q));
  }).catch(function(){ cb(sbLocal(q)); });
}
function sbResolveCode(kw, cb){
  sbSearch(kw, function(list){
    if (!list.length) { cb(null); return; }
    var q = String(kw).trim();
    var exact = list.filter(function(x){ return x.name === q || x.code === q || (x.py && x.py.toLowerCase() === q.toLowerCase()); })[0];
    cb(exact || list[0]);
  });
}
function sbBind(){
  var inp = $("codeInput"), box = $("sbBox"), nm = $("sbName");
  if (!inp || !box || inp.__sbBound) return;
  inp.__sbBound = 1;
  function hide(){ box.style.display = "none"; box.innerHTML = ""; box.__list = null; }
  function show(list){
    if (!list || !list.length) { hide(); return; }
    box.innerHTML = list.map(function(x, i){
      return '<div class="sbi" data-i="' + i + '" style="padding:7px 10px;border-bottom:1px solid #f1f1f1;font-size:13px;cursor:pointer">' +
        '<b>' + esc(x.name) + '</b> <span style="color:#888">' + esc(x.code) + '</span>' +
        '<span style="float:right;color:#bbb;font-size:11px">' + esc(x.py) + '</span></div>';
    }).join("");
    box.__list = list;
    box.style.display = "block";
  }
  inp.addEventListener("input", function(){
    clearTimeout(inp.__sbt);
    var v = inp.value.trim();
    if (!v) { hide(); nm.textContent = ""; return; }
    inp.__sbt = setTimeout(function(){ sbSearch(v, show); }, 320);
  });
  box.addEventListener("click", function(e){
    var el = e.target;
    while (el && el !== box && !(el.getAttribute && el.getAttribute("data-i"))) el = el.parentNode;
    if (!el || el === box) return;
    var x = (box.__list || [])[parseInt(el.getAttribute("data-i"), 10)];
    if (!x) return;
    inp.value = x.code;
    nm.textContent = x.name + "（" + x.code + "）";
    hide();
  });
  inp.addEventListener("blur", function(){ setTimeout(hide, 260); });
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sbBind);
else setTimeout(sbBind, 0);

/* v1.56.16：持仓登记表单也支持「代码 / 名称 / 拼音」模糊搜索，复用分析页同一套 smartbox 接口。
   选中候选会把代码和名称一起填好；接口不通时退回「现有持仓」本地匹配，不至于一条候选都没有。 */
function sbBindTdInput(inp, box, codeEl, nameEl){
  if (!inp || !box || inp.__sbTdBound) return;
  inp.__sbTdBound = 1;
  function hide(){ box.style.display = "none"; box.innerHTML = ""; box.__list = null; }
  function show(list){
    if (!list || !list.length) { hide(); return; }
    box.innerHTML = list.map(function(x, i){
      return '<div data-i="' + i + '" style="padding:7px 10px;border-bottom:1px solid #f1f1f1;font-size:13px;cursor:pointer">' +
        '<b>' + esc(x.name) + '</b> <span style="color:#888">' + esc(x.code) + '</span>' +
        '<span style="float:right;color:#bbb;font-size:11px">' + esc(x.py || "") + '</span></div>';
    }).join("");
    box.__list = list;
    box.style.display = "block";
  }
  inp.addEventListener("input", function(){
    clearTimeout(inp.__sbTdt);
    var v = inp.value.trim();
    if (!v) { hide(); return; }
    inp.__sbTdt = setTimeout(function(){
      sbSearch(v, function(list){
        if (!list.length) {
          list = sbLocal(v);
          if (!list.length) {
            var q = v.toLowerCase();
            list = rvTdLoad().filter(function(t){
              return String(t.code).indexOf(q) >= 0 || String(t.name || "").toLowerCase().indexOf(q) >= 0;
            }).map(function(t){ return { code: t.code, name: t.name, py: "" }; });
          }
        }
        show(list);
      });
    }, 320);
  });
  box.addEventListener("click", function(e){
    var el = e.target;
    while (el && el !== box && !(el.getAttribute && el.getAttribute("data-i"))) el = el.parentNode;
    if (!el || el === box) return;
    var x = (box.__list || [])[parseInt(el.getAttribute("data-i"), 10)];
    if (!x) return;
    codeEl.value = x.code;
    if (nameEl) nameEl.value = x.name || "";
    hide();
  });
  inp.addEventListener("blur", function(){ setTimeout(hide, 260); });
}
function sbBindTd(){
  sbBindTdInput($("rvTdCode"), $("rvTdSb"), $("rvTdCode"), $("rvTdName"));
  sbBindTdInput($("rvTdName"), $("rvTdSb"), $("rvTdCode"), $("rvTdName"));
}
if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sbBindTd);
else setTimeout(sbBindTd, 0);

/* v1.56.16：分析页「计入持仓」——把当前分析标的带进交易登记表单，价格留空由用户填真实成交价
   v1.58.0：原来只接受 6 位 A 股，港美股分析完点这里会直接弹"先填 6 位 A 股代码"。
   现在统一走 normalizeSymbol：A 股仍存纯 6 位数字，港美存 hk00700 / usAAPL.OQ。 */
if ($("toHoldBtn")) {
  $("toHoldBtn").onclick = function(){
    var raw = ($("codeInput").value || "").trim();
    var sym = normalizeSymbol(raw);
    var foreign = isForeign(sym);
    var code = foreign ? sym : sym.replace(/^(sh|sz|bj)/i, "");
    if (!raw || (!foreign && !/^\d{6}$/.test(code))) {
      $("onlineHint").textContent = "先在上面填标的（A 股 601398 / 港股 00700 / 美股 AAPL），再点「计入持仓」";
      return;
    }
    var nm = ($("sbName").textContent || "").replace(/（.*$/, "").trim();
    var query = foreign ? sym.slice(2) : code;
    sbSearch(query, function(list){
      var hit = list.filter(function(x){ return x.code === code; })[0];
      // v357.0：接口没命中时用本地表补名称，别让记录只剩一个代码
      var localHit = sbLocal(query).filter(function(x){ return x.code === code; })[0];
      var useName = (hit && hit.name) || (localHit && localHit.name) || nm || "";
      $("rvTdCode").value = code;
      $("rvTdName").value = useName;
      $("rvTdDate").value = agLocalStamp();
      $("rvTdPrice").value = "";
      var tab = document.querySelector('.mt[data-view="trade"]');
      if (tab) tab.click();
      setTimeout(function(){
        $("rvTdPrice").focus();
        $("rvTdPrice").scrollIntoView({block: "center"});
        $("rvTdHint").style.color = "#5f6368";
        $("rvTdHint").textContent = "已把 " + code + (useName ? " " + useName : "") +
          " 带进表单；按真实成交价和股数填写后点「登记买入」。";
      }, 150);
    });
  };
}

/* 新浪 A 股列表：带 PE/PB/流通市值/换手/成交额，正好用来做基本面过滤 */
function sinaRankUrl(num, sort){
  return "https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/Market_Center.getHQNodeData" +
    "?page=1&num=" + (num || 100) + "&sort=" + (sort || "changepercent") + "&asc=0&node=hs_a&_t=" + Date.now();
}
function sinaRank(num, sort, cb){
  fetchKlinePromise(sinaRankUrl(num, sort)).then(function(t){
    var a = null;
    try { a = JSON.parse(String(t || "")); } catch(e) { a = null; }
    if (!a || !a.length) { cb([]); return; }
    cb(a.map(function(x){
      var nmc = parseFloat(x.nmc), mkt = parseFloat(x.mktcap);
      // 接口流通市值单位在沪/深与北交所之间不统一（万/亿元混用），统一折成亿元
      var nmcYi = nmc > 10000 ? nmc / 10000 : nmc;
      if (!isFinite(nmcYi)) nmcYi = mkt > 10000 ? mkt / 10000 : mkt;
      return {
        code: String(x.code), name: x.name, price: parseFloat(x.trade), pct: parseFloat(x.changepercent),
        pe: parseFloat(x.per), pb: parseFloat(x.pb), nmc: nmcYi,
        tr: parseFloat(x.turnoverratio), amt: parseFloat(x.amount) / 1e8
      };
    }));
  }).catch(function(){ cb([]); });
}

/* 联网标的池：涨幅榜 + 基本面过滤（PE/PB/流通市值/成交额），完全替换掉写死的 10 只 */
var RV_POOL_TS = 0, RV_POOL_SRC = "";

/* 标的池里每只标的所属方向：先按涨停池行业，再退回"涨幅榜" */


/* 事件标签由当日涨停池的行业分布生成，不再是固定 6 个写死标签。
   v1.60.12：刷新重建不能把用户勾选冲掉——先合并「界面已勾」和「存档已勾」两份，
   重建后再静默落盘一次，把新标签全集写进去，下次冷启动才认得这些名字。 */


/* 涨停池里的行业按涨停家数排序，给「方向排序」当数据源 */

var RV_DIRS_NET = null, RV_NET_ZT = null, RV_POOL_ZT_TS = 0;

/* 标的库里的缠论结构小图：日线收盘折线 + 中枢 ZG/ZD 水平位（不是箱体，避免把整个窗口都涂成中枢） */


/* 台账联网校验：按登记日之后的真实日线回算"先碰目标还是先碰止损" */





(function(){
  var mt = $("mainTabs");
  var TOP = ["analyze","pick","wf","gp","trade","review","ledger","more"];
  var MAP = {
    analyze:"viewAnalyze", pick:"viewPick", wf:"viewWf", gp:"viewGp", trade:"viewTrade", review:"viewReview",
    ledger:"viewLedger", more:"viewMore", cj:"viewCj", guide:"viewGuide", settings:"viewSettings"
  };
  /* v1.60.253：把真实渲染尺寸摊开给人看——视口 dp、像素比、屏幕宽，以及卡片左右留白换算成的设备像素。
   目的：截图里量到的左右留白差 4px 时，能一眼分清是「布局只有 6/6、差在设备取整」还是「CSS 真的写歪了」。 */
/* v1.60.254：实测纠偏。壳层把视口收口到整数 dp 之后如果左右仍不等，说明偏移不来自 CSS 取整，
   这里直接量卡片到屏幕两边的设备像素，把差值的一半分摊到左右 margin（两边的和不变，宽度不跳），
   让左右落到同一个整数设备像素上。每次切页/转屏都重新量一遍，量之前先撤掉上次的纠正，保证是裸布局读数。 */
window.__mgState = { applied: 0, L: 0, R: 0 };
function __mgStyle(){
  var el = document.getElementById("__mgStyle");
  if (!el){ el = document.createElement("style"); el.id = "__mgStyle"; document.head.appendChild(el); }
  return el;
}
function __mgMeasure(){
  var dpr = window.devicePixelRatio || 1;
  var c = null;
  var list = document.querySelectorAll(".card,.warn,.view-hero");
  for (var i = 0; i < list.length; i++){
    var rr = list[i].getBoundingClientRect();
    if (rr.width > 1 && rr.height > 1){ c = list[i]; break; }
  }
  if (!c) return null;
  var r = c.getBoundingClientRect();
  return { L: Math.round(r.left * dpr), R: Math.round((window.innerWidth - r.right) * dpr), dpr: dpr };
}
function __mgFix(){
  try{
    var st = __mgStyle();
    st.textContent = "";
    var dpr = window.devicePixelRatio || 1;
    var vw = window.innerWidth;
    var sels = [".card", ".warn", ".view-hero", ".coach-entry-strip"];
    var items = [], L = 0, R = 0, n = 0;
    for (var i = 0; i < sels.length; i++){
      var els = document.querySelectorAll(sels[i]);
      for (var k = 0; k < els.length; k++){
        var r = els[k].getBoundingClientRect();
        if (r.height <= 1 || r.width <= vw * 0.8) continue;
        var l = Math.round(r.left * dpr), rr = Math.round((vw - r.right) * dpr);
        if (l > 40 || rr > 40) continue;          /* 只处理贴屏幕左右边的容器 */
        var dup = false;
        for (var q = 0; q < items.length; q++) if (items[q].el === els[k]) { dup = true; break; }
        if (dup) continue;                        /* .card 与 .coach-entry-strip 会重复命中 */
        items.push({ el: els[k] });
        L += l; R += rr; n++;
      }
    }
    if (!n) return;
    L = Math.round(L / n); R = Math.round(R / n);
    var d = L - R;
    if (Math.abs(d) > 12){ window.__mgState = { applied: 0, L: L, R: R, skip: d, n: n }; return; }
    var t = Math.round((L + R) / 2), tc = t / dpr;   /* 每侧目标：整数设备像素 */
    for (var j = 0; j < items.length; j++){
      var el = items[j].el, p = el.parentElement;
      if (!p) continue;
      var pcs = getComputedStyle(p), pr = p.getBoundingClientRect();
      var cl = pr.left + p.clientLeft + (parseFloat(pcs.paddingLeft) || 0);
      var cw = p.clientWidth - (parseFloat(pcs.paddingLeft) || 0) - (parseFloat(pcs.paddingRight) || 0);
      var ml = Math.max(0, tc - cl);
      var mr = Math.max(0, tc - (vw - cl - cw));
      var sty = el.style;
      /* 宽度用 calc(100%) 相对父内容盒：换屏自动跟随，既不留旧 px，也不会被内容撑缩 */
      sty.setProperty("width", "calc(100% - " + (ml + mr).toFixed(4) + "px)", "important");
      sty.setProperty("max-width", "none", "important");
      sty.setProperty("margin-left", ml.toFixed(4) + "px", "important");
      sty.setProperty("margin-right", mr.toFixed(4) + "px", "important");
    }
    window.__mgState = { applied: Math.round(((t - L) / dpr) * 1000) / 1000,
      L: t, R: t, from: [L, R], n: n, m: Math.round(tc * 10000) / 10000 };
  }catch (e) { __diag(e, "silent"); }
}
window.__mgFix = __mgFix;
function __vpInfo(){
  var el = document.getElementById("vpInfo");
  if (!el) return;
  try{
    var dpr = window.devicePixelRatio || 1;
    var vw = Math.round(window.innerWidth * 100) / 100;
    var sw = (window.screen && screen.width) || 0;
    var sh = (window.screen && screen.height) || 0;
    var layoutPx = Math.round(window.innerWidth * dpr * 100) / 100;   /* 布局宽换算成设备像素 */
    var t = "渲染：视口 " + vw + "dp · " + (Math.round(dpr * 1000) / 1000) + "x · 布局宽 " + layoutPx + "px";
    if (window.__mgState && window.__mgState.L){
      t += " · 卡片左 " + window.__mgState.L + " / 右 " + window.__mgState.R + "（设备像素）";
      if (window.__mgState.from) t += " · 纠偏前 " + window.__mgState.from[0] + "/" + window.__mgState.from[1];
    }
    el.textContent = t;
  }catch(e){ el.textContent = "渲染：读取失败"; }
}
window.__vpInfo = __vpInfo;
window.addEventListener("resize", function(){ try{ if (window.__mgFix) __mgFix(); }catch (e) { __diag(e, "silent"); } });
window.addEventListener("orientationchange", function(){ try{ if (window.__mgFix) __mgFix(); }catch (e) { __diag(e, "silent"); } });
function showView(v){
    try{ setTimeout(function(){ if (window.__mgFix) __mgFix(); }, 80); }catch (e) { __diag(e, "silent"); }
    if (!MAP[v]) v = "analyze";
    try { if (typeof COACH !== "undefined" && COACH.closeSheet) COACH.closeSheet(); } catch (e) { __diag(e, "silent"); }
    /* v1.60.284：战法已是一级 tab，高亮按自己走，不再借「选股」的位子 */
    var active = (TOP.indexOf(v) >= 0 ? v : "more");
    mt.querySelectorAll(".mt").forEach(function(x){
      x.classList.toggle("on", x.getAttribute("data-view") === active);
    });
    Object.keys(MAP).forEach(function(k){
      var el = $(MAP[k]);
      if (el) el.style.display = (v === k ? "block" : "none");
    });
    if (v === "guide" && typeof syncGuideTocOffsets === "function") syncGuideTocOffsets();
    if (v === "trade") rvTdRender();
    if (v === "pick") rvHotStamp();
    if (v === "wf") { try { wfPageBind(); } catch (e) { __diag(e, "silent"); } }
    if (v === "ledger"){ rvRenderSigs(); if (typeof agRenderMem === "function") agRenderMem(); }
    if (v === "more"){ if (window.__mgFix) __mgFix(); if (window.__vpInfo) __vpInfo(); if (typeof agRenderStatus === "function") agRenderStatus(); if (window.SEC) SEC.refresh(); if (window.setRenderInfo) setRenderInfo(); if (window.EVO) EVO.renderMore(); }
    if (v === "settings" && window.setRenderInfo) setRenderInfo();
    window.scrollTo(0, 0);
  }
  window.__showView = showView;
  window.showView = showView;
  mt.querySelectorAll(".mt").forEach(function(t){
    t.onclick = function(){ showView(t.getAttribute("data-view")); };
  });
  document.querySelectorAll("[data-sub]").forEach(function(b){
    b.onclick = function(){
      var sub = b.getAttribute("data-sub"), anchor = b.getAttribute("data-anchor"), op = b.getAttribute("data-open");
      showView(sub);
      if (op){ var d = document.getElementById(op); if (d) d.open = true; }
      if (anchor){
        setTimeout(function(){
          var el = document.getElementById(anchor);
          if (el) el.scrollIntoView({ behavior:"auto", block:"start" });
        }, 80);
      }
    };
  });
  document.querySelectorAll("[data-back]").forEach(function(b){
    b.onclick = function(){ showView(b.getAttribute("data-back") || "more"); };
  });
  $("rvPolicyChips").querySelectorAll(".chip").forEach(function(c){
    c.onclick = function(){
      $("rvPolicyChips").querySelectorAll(".chip").forEach(function(x){ x.classList.remove("on"); });
      c.classList.add("on");
    };
  });
  $("rvTags").querySelectorAll(".chip").forEach(function(c){
    c.onclick = function(){ c.classList.toggle("on"); };
  });
  $("rvNet").onclick = rvNetRefresh;
  $("rvRebuild").onclick = rvRebuildUni;
  $("rvUniNet").onclick = function(){ rvPoolRefresh(false); };
  $("rvSigVerify").onclick = rvSigVerifyAll;
  $("rvHotScan").onclick = function(){ rvHotScan(true); };
  $("rvHotOnly").onclick = function(){ rvHotScan(false); };
  $("rvRun").onclick = function(){
    var hint = $("rvNetHint"), out = $("rvOut");
    try {
      rvPanelSave(true);
      rvRender();
      var zt = RV_NET_ZT;
      var src = zt ? ("联网涨停池 " + (zt.total || 0) + " 家 / " + rvStamp(RV_POOL_ZT_TS || Date.now()))
                   : "离线规则库（未联网刷新，不是当日数据）";
      hint.style.color = zt ? "#137333" : "#b26a00";
      hint.innerHTML = "已生成复盘与次日展望 · " + agLocalStamp() + "（数据源：" + src + "）" +
        '<br>下面是情景推演、方向排序（带涨停家数）、开盘30分钟检查表、回避清单。';
      if (out && out.scrollIntoView) out.scrollIntoView({ behavior: "smooth", block: "start" });
    } catch(e) {
      hint.style.color = "#d93025";
      hint.textContent = "生成失败：" + String((e && e.message) || e) + "（可先点「联网刷新盘面数据」再试）";
    }
  };
  $("rvAddSig").onclick = function(){
    var u = RV_UNIVERSE[$("rvUniverse").value];
    if (!u) { __toast("请先在标的池里选择一个标的（当前池为空或未选中）"); return; }
    var e = parseFloat($("rvEntry").value), sl = parseFloat($("rvStop").value), tg = parseFloat($("rvTarget").value);
    if (!(sl < e && e < tg)) { __toast("多单要求 止损 < 触发价 < 目标"); return; }
    var l = rvLoad();
    l.push({ id: "S" + Date.now(), name: u.name, code: u.code, dir: u.dir, entry: e, stop: sl, target: tg,
      status: "pending", created: agLocalStamp() });
    rvSave(l); rvRenderSigs(); rvRenderRules();
  };
  $("rvTdAdd").onclick = rvTdAdd;
  if (typeof rvAutoInit === "function") { try { rvAutoInit(); } catch (e) { __diag(e, "silent"); } }
  $("rvTdQuote").onclick = rvTdQuote;
  if ($("rvTdAudit")) $("rvTdAudit").onclick = rvTdAudit;
  $("rvTdExport").onclick = rvTdExport;

/* ================= v1.57.3 授权卡片初始化 ================= */
LIC.read();
LIC.refresh();
if ($("licAct")) {
  $("licAct").onclick = function(){
    var v = ($("licCode").value || "").trim();
    if (!v) { $("licHint").style.color = "#d93025"; $("licHint").textContent = "请先粘贴授权码"; return; }
    /* Android 走同步返回、iOS 走原生异步回调，统一在 done 里更新界面 */
    $("licHint").style.color = "#5f6368";
    $("licHint").textContent = "正在校验…";
    LIC.activate(v, function(r){
      if (r && r.ok) {
        $("licCode").value = "";
        $("licHint").style.color = "#137333";
        $("licHint").textContent = "激活成功，已解锁选股扫描与三级以上联立。";
        __toast("激活成功：Pro（到期 " + (r.expire || "—") + "）");
      } else {
        $("licHint").style.color = "#d93025";
        $("licHint").textContent = "激活失败：" + ((r && r.reason) || "未知原因");
      }
    });
  };
  $("licClear").onclick = function(){
    if (!confirm("确定清除本机授权？清除后「选股扫描」和「三级及以上联立」会恢复限制。")) return;
    LIC.clear(function(){
      $("licHint").style.color = "#5f6368";
      $("licHint").textContent = "已清除本机授权。";
    });
  };
  $("licCopy").onclick = function(){
    var inp = $("licMachine");
    inp.select();
    var done = false;
    try { done = document.execCommand("copy"); } catch (e) { done = false; }
    if (done) {
      $("licCopy").textContent = "已复制";
      setTimeout(function(){ $("licCopy").textContent = "复制"; }, 1500);
    } else {
      $("licHint").style.color = "#5f6368";
      $("licHint").textContent = "长按上方机器码框手动复制：" + LIC.machine();
    }
  };
}
  $("rvTdDate").value = agLocalStamp();
  rvLoadUni();
  rvSel(); rvRender(); rvRenderSigs(); rvRenderRules(); rvRenderUni();
  rvPanelLoad(); rvHotLoad(); rvTdRender();
  try { rvQNavInit(); } catch (e) { __diag(e, "silent"); }
  ["复盘", "选股", "战法", "股评", "分析"].forEach(function(m){ rvScanRender(m); });
  // 手改即存：change 只在失焦时触发，手机上半数情况用户直接按返回键就走了，
  // 所以再加 input 防抖 + 切后台/pagehide 兜底，三层都存，谁先到算谁。
  RV_PANEL_FIELDS.forEach(function(f){
    var el = $(f[0]);
    el.addEventListener("change", function(){ rvPanelSave(); });
    el.addEventListener("input", function(){
      clearTimeout(el.__sv);
      el.__sv = setTimeout(function(){ rvPanelSave(); }, 400);
    });
  });
  $("rvPolicyChips").addEventListener("click", function(){ setTimeout(function(){ rvPanelSave(); }, 0); });
  $("rvTags").addEventListener("click", function(){ setTimeout(function(){ rvPanelSave(); }, 0); });
  // 切到后台或被系统回收前再落一次盘（静默存，不改提示行）
  window.addEventListener("pagehide", function(){ rvPanelSave(true); });
  document.addEventListener("visibilitychange", function(){
    if (document.visibilityState === "hidden") rvPanelSave(true);
  });
})();

/* ==================== Agent v1.7 · 自主运行模块 ==================== */
var AG_CFG_KEY = "ct_agent_cfg_v1";

function agCfg(){
  try {
    var c = JSON.parse(nvGet(AG_CFG_KEY) || "{}");
    return { pre: c.pre || "08:30", post: c.post || "15:30", preOn: c.preOn !== false, postOn: c.postOn !== false, scale: c.scale || 240 };
  } catch(e){ return { pre:"08:30", post:"15:30", preOn:true, postOn:true, scale:240 }; }
}
function agSaveCfg(c){ try { nvSet(AG_CFG_KEY, JSON.stringify(c)); } catch (e) { __diag(e, "silent"); } }

function agLastNum(arr){
  if (!arr) return null;
  for (var i = arr.length - 1; i >= 0; i--) if (arr[i] !== null && arr[i] !== undefined && !isNaN(arr[i])) return arr[i];
  return null;
}
function agFmt(x, d){ return (x === null || x === undefined || isNaN(x)) ? "—" : Number(x).toFixed(d === undefined ? 2 : d); }

/* M3+M4：规则化打分（不预测，只描述结构强弱） */
function agScore(d){
  var s = 0, why = [];
  var st = d.structure || {};
  var pos = String(st.position || "");
  var lastClose = d.meta.last_close;
  if (pos.indexOf("上方") >= 0) { s += 3; why.push("价在中枢上方"); }
  else if (pos.indexOf("区间内") >= 0) { s += 1; why.push("价在中枢内震荡"); }
  else if (pos.indexOf("下方") >= 0) { s -= 3; why.push("价在中枢下方"); }

  var pens = d.pens || [];
  var lastPen = pens.length ? pens[pens.length - 1] : null;
  if (lastPen) {
    if (lastPen.dir === "up") { s += 1; why.push("最后一笔向上"); }
    else { s -= 1; why.push("最后一笔向下"); }
    if (!lastPen.confirmed) why.push("末笔未确认");
  }

  var ma5 = agLastNum(d.ma && d.ma.ma5), ma20 = agLastNum(d.ma && d.ma.ma20);
  if (ma5 !== null && ma20 !== null) {
    if (ma5 > ma20) { s += 1; why.push("5 日均线在 20 日均线上方"); } else { s -= 1; why.push("5 日均线在 20 日均线下方"); }
  }

  var cands = d.buy_sell_candidates || [];
  var lastCand = cands.length ? cands[cands.length - 1] : null;
  if (lastCand) {
    if (lastCand.dir === "多") { s += 2; why.push(lastCand.type + " @ " + (lastCand.price === null || lastCand.price === undefined ? "待定" : lastCand.price)); }
    else { s -= 2; why.push(lastCand.type + " @ " + (lastCand.price === null || lastCand.price === undefined ? "待定" : lastCand.price)); }
  }

  if (st.mid_yin) { s -= 2; why.push("中阴阶段·禁重仓"); }
  if (String(st.guard_filter || "").indexOf("不做多") >= 0) { s -= 1; why.push("防狼术·不做多"); }

  var div = d.divergence || {};
  if (div.weakened) why.push("背驰成立" + (div.ratio ? "（面积比" + agFmt(div.ratio, 2) + "）" : ""));

  return { score: s, why: why.join("；") };
}

/* M1+M2：单只扫描 */
/* Agent 多级别联立扫描：每个标的跑分析页勾选的全部级别，产出联立裁决 */
function agMultiLevels(){
  var lv = (typeof pickedLevels === "function") ? pickedLevels() : [];
  if (!lv || lv.length < 2) lv = ["日线", "30分钟", "5分钟"];
  return lv;
}

function agScanMulti(u, cb){
  var levels = agMultiLevels();
  var acc = [];
  fetchAllLevels(u.code, levels, 0, acc, function(err){
    if (!acc.length) {
      cb({ ok:false, u:u, err: err ? String(err.message || err) : "多级取数全失败" });
      return;
    }
    try {
      var order = (typeof ALL_LEVELS !== "undefined") ? ALL_LEVELS : [];
      var items = acc.map(function(x){
        var kl = loadKlines(x.csv);
        if (kl.length < 15) throw new Error(x.lv + " K线不足（" + kl.length + " 根）");
        return { lv: x.lv, kl: kl,
                 res: attachVolumeVerdict(analyze(kl, { stock: u.name, code: u.code, level: x.lv }), kl) };
      }).sort(function(a, b){
        var ia = order.indexOf(a.lv), ib = order.indexOf(b.lv);
        return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);   // 必须从大级别到小级别
      });
      if (!items.length) throw new Error("没有可用级别");

      var N = items.length;
      var dirs = items.map(function(x){ return lvDirOf(x.res); });
      var top = dirs[0];
      var sameCnt = dirs.filter(function(d){ return d === top; }).length;
      var allSame = (sameCnt === N) && top !== "盘整";

      var verdict, vLevel, adj = 0;
      if (allSame){
        verdict = "全级别同向" + (top === "多" ? "多" : "空");
        vLevel = "strong";
        adj = (top === "多" ? 5 : -5);
      } else if (top === "盘整"){
        verdict = "大级别盘整"; vLevel = "neutral";
      } else if (dirs[N-1] !== top){
        verdict = "小级别反向调整"; vLevel = "warn";
        adj = (top === "多" ? -2 : 2);
      } else {
        verdict = "中间级别分歧"; vLevel = "mid";
        adj = (top === "多" ? -1 : 1);
      }

      // 逐级时间覆盖：该级别首根是否早于上一级最近一笔起点
      var covOk = 0, covN = 0;
      for (var i = 1; i < N; i++){
        var up = items[i-1].res.pens || [];
        var upStart = up.length ? String(up[up.length-1].start_date || "") : "";
        var lowFirst = String(items[i].kl[0].date || "");
        if (upStart && lowFirst){
          covN++;
          if (normDate(lowFirst) <= normDate(upStart)) covOk++;
        }
      }

      // 主结构取最小级别（操作都在这一级落地），联立裁决负责方向
      var main = items[N-1];
      var sc = agScore(main.res);
      sc.score += adj;
      if (allSame) sc.why += "；" + N + " 级同向";
      else sc.why += "；联立：" + verdict;

      var volTags = items.map(function(x){
        return x.lv + " " + ((x.res.volume_verdict && x.res.volume_verdict.tag) || "—");
      });

      cb({ ok:true, u:u, d:main.res, kl:main.kl, score:sc.score, why:sc.why,
           box: (function(){ var p = (main.res.pivots_seg && main.res.pivots_seg.length) ? main.res.pivots_seg
                   : ((main.res.pivots_main && main.res.pivots_main.length) ? main.res.pivots_main : (main.res.pivots || []));
                 return p.length ? p[p.length-1] : null; })(),
           multi: { items: items, dirs: dirs, lvNames: items.map(function(x){ return x.lv; }),
                    verdict: verdict, vLevel: vLevel, allSame: allSame, top: top,
                    covOk: covOk, covN: covN, volTags: volTags } });
    } catch(e){ cb({ ok:false, u:u, err:String((e && e.message) || e) }); }
  });
}

function agScanOne(u, scale, cb){
  if (scale === 0) return agScanMulti(u, cb);      // 0 = 多级别联立
  var lv = scale === 240 ? "日线" : "30分钟";
  var url = klineUrl(u.code, scale, 320);
  fetchKlinePromise(url).then(function(text){
    try {
      var csv = parseKline(text, u.code, scale);
      var kl = loadKlines(csv);
      if (kl.length < 30) throw new Error("K线不足（" + kl.length + " 根）");
      var d = attachVolumeVerdict(analyze(kl, { stock: u.name, code: u.code, level: lv }), kl);
      var sc = agScore(d);
      var pvl1 = (d.pivots_seg && d.pivots_seg.length) ? d.pivots_seg
               : ((d.pivots_main && d.pivots_main.length) ? d.pivots_main : (d.pivots || []));
      var boxes = pvl1.length ? pvl1[pvl1.length - 1] : null;
      cb({ ok:true, u:u, d:d, kl:kl, score:sc.score, why:sc.why, box:boxes });
    } catch(e){ cb({ ok:false, u:u, err:String((e && e.message) || e) }); }
  });
}

/* 区间套：把次级别（30分钟）作为 lower 传入，重算本级别，得到每个候选的确认状态 */
function agConfTag(s){
  if (!s) return null;
  if (s.indexOf("时间轴区间套通过") >= 0) return { t:"已确认", c:"#2e7d32" };
  if (s.indexOf("未确认") >= 0 || s.indexOf("未通过") >= 0) return { t:"未确认", c:"#c62828" };
  if (s.indexOf("无候选") >= 0) return { t:"无", c:"#999" };
  return { t:"待确认", c:"#e65100" };
}

function agConfirmPhase(scale, onDone){
  if (scale === 0){ onDone(); return; }   // 多级联立时各级已算完，不再补 30 分钟
  var need = AG_ROWS.filter(function(r){ return r.ok && ((r.d.buy_sell_candidates || []).length > 0); });
  var idx = 0;
  if (!need.length){ onDone(); return; }
  function next(){
    if (idx >= need.length){ onDone(); return; }
    var r = need[idx];
    $("agProgress").textContent = "区间套确认 " + (idx + 1) + "/" + need.length + "：" + r.u.name + "（30分钟）…";
    var url = klineUrl(r.u.code, 30, 240);
    fetchKlinePromise(url).then(function(text){
      try {
        var csv = parseKline(text, r.u.code, 30);
        var kl30 = loadKlines(csv);
        if (kl30.length < 30) throw new Error("30分钟K线不足（" + kl30.length + " 根）");
        var m30 = analyze(kl30, { stock: r.u.name, code: r.u.code, level: "30分钟" });
        var d2 = analyze(r.kl, { stock: r.u.name, code: r.u.code, level: r.d.meta.level, lower: m30 });
        var c2 = d2.buy_sell_candidates || [];
        r.lower = c2.length ? c2[c2.length - 1].lower_confirm : "本级别无候选";
        r.m30div = (m30.divergence && m30.divergence.weakened) ? "30分背驰成立" : "30分无背驰";
        r.dConfirm = d2;
      } catch(e){
        r.lower = "确认失败：" + String((e && e.message) || e);
      }
      idx++;
      setTimeout(next, 150);
    });
  }
  next();
}

var AG_ROWS = [];
function agRun(){
  var raw = $("agLevel").value;
  var scale = (raw === "multi") ? 0 : (parseInt(raw, 10) || 240);
  // 标的池必须是联网的：没联网或超过 2 小时就先拉涨幅榜，别拿旧池子扫
  var stale = (!RV_POOL_TS) || (Date.now() - RV_POOL_TS > 2 * 3600 * 1000);
  if (stale && !window.__agPoolTried){
    window.__agPoolTried = 1;
    $("agRun").disabled = true;
    $("agProgress").textContent = "标的池未联网或已过期，先拉联网涨幅榜…";
    rvPoolRefresh(true, function(ok){
      if (ok) window.__agPoolTried = 0;
      $("agRun").disabled = false;
      $("agRun").onclick();
    });
    return;
  }
  var cfg = agCfg(); cfg.scale = scale; agSaveCfg(cfg);
  var pool = RV_UNIVERSE.slice();
  AG_ROWS = [];
  var i = 0;
  $("agRun").disabled = true;
  $("agOut").innerHTML = "";
  function step(){
    if (i >= pool.length){
      agConfirmPhase(scale, function(){
        $("agRun").disabled = false;
        var okN = AG_ROWS.filter(function(r){ return r.ok; }).length;
        var confN = AG_ROWS.filter(function(r){ return r.lower && agConfTag(r.lower) && agConfTag(r.lower).t === "已确认"; }).length;
        var regN = agAutoReg();
        if (scale === 0){
          var mdRows = AG_ROWS.filter(function(r){ return r.ok && r.multi; });
          var sameN = mdRows.filter(function(r){ return r.multi.allSame; }).length;
          $("agProgress").textContent = "多级联立扫描完成（标的池：" + (RV_POOL_SRC || "内置预设") + "）：" + okN + "/" + pool.length + " 只成功；全级别同向 " +
            sameN + " 只；自动登记 " + regN + " 条";
        } else {
          $("agProgress").textContent = "扫描完成（标的池：" + (RV_POOL_SRC || "内置预设") + "）：" + okN + "/" + pool.length + " 只成功；区间套已确认 " + confN +
            " 只；自动登记 " + regN + " 条";
        }
        agRenderOut(scale);
        /* v1.60.305：每次扫描把出了结构计划的票写进「分析筛选记录」 */
        try { rvScanPushAna(AG_ROWS, scale); } catch (e) { console.warn("ana log", e); }
        agRenderStatus();
        agRenderMem();
      });
      return;
    }
    var u = pool[i];
    $("agProgress").textContent = "扫描中 " + (i + 1) + "/" + pool.length + "：" + u.name + "…";
    agScanOne(u, scale, function(r){
      AG_ROWS.push(r);
      i++;
      setTimeout(step, 120);
    });
  }
  step();
}

function agRenderOut(scale){
  var ok = AG_ROWS.filter(function(r){ return r.ok; });
  var bad = AG_ROWS.filter(function(r){ return !r.ok; });
  if (!ok.length){
    $("agOut").innerHTML = '<div class="none">全部取数失败。可能原因：网络不可用 / 接口限流。稍后重试。</div>' +
      (bad.length ? '<div style="font-size:11px;color:#999">' + bad.map(function(b){ return esc(b.u.name) + "：" + esc(b.err); }).join("<br>") + '</div>' : "");
    return;
  }
  ok.sort(function(a, b){ return b.score - a.score; });
  // 数据新鲜度：取所有标的最后一根K线的时间，不一致就点名，别让"最新"变成一句空话
  var lastD = ok.map(function(r){ return String((r.kl && r.kl.length) ? r.kl[r.kl.length-1].date : ""); })
                .filter(function(x){ return x; }).sort();
  var newest = lastD.length ? lastD[lastD.length-1] : "—";
  var oldest = lastD.length ? lastD[0] : "—";
  var sameAll = newest === oldest;
  var now = new Date();
  var todayStr = now.getFullYear() + "-" + String(now.getMonth()+1).padStart(2,"0") + "-" + String(now.getDate()).padStart(2,"0");
  var mins = now.getHours() * 60 + now.getMinutes();
  var intraday = (String(newest).slice(0,10) === todayStr) && mins < 900;
  var isMulti = (scale === 0);
  var modeTxt = isMulti ? (agMultiLevels().join(" → ")) : (scale === 240 ? "日线" : "30分钟");
  var h = '<div class="card" style="margin-top:10px"><h2>扫描结果（' + esc(modeTxt) + ' · 按结构强度排序）</h2>';
  if (isMulti){
    h += '<div style="font-size:10.5px;color:#5f6368;line-height:1.6;margin-bottom:6px">' +
         '多级联立模式：每只标的都跑了上面这条级别链，从大级别到小级别逐个分解，方向由最大级别定、买点由最小级别定。</div>';
  }
  h += '<div style="font-size:11px;line-height:1.7;background:' + (sameAll ? "#e8f5e9" : "#fff3e0") +
       ';border-left:3px solid ' + (sameAll ? "#2e7d32" : "#e65100") + ';border-radius:6px;padding:7px 9px;margin-bottom:8px">';
  h += '<b>数据基准</b>：最新 ' + esc(newest) + (sameAll ? "（" + ok.length + " 只全部对齐）" : " · 最旧 " + esc(oldest) + "（有标的落后，注意逐只核对）");
  h += '<br>每只的根数：' + ok.map(function(r){ return esc(r.u.name) + " " + r.kl.length; }).join(" · ");
  if (intraday) h += '<br><span style="color:#b26a00">当前未收盘（' + now.getHours() + ":" + String(now.getMinutes()).padStart(2,"0") + '），最后一根日线是未完成K线，结构可能还会变。</span>';
  h += '</div>';
  h += '<table style="width:100%;border-collapse:collapse;font-size:11px">';
  h += '<tr style="background:#fafafa;color:#666;text-align:left"><th style="padding:4px">标的</th><th>收盘</th><th>' +
       (isMulti ? "联立" : "笔中枢") + '</th><th>位置</th><th>信号／区间套</th><th>强度</th></tr>';
  ok.forEach(function(r){
    var st = r.d.structure || {};
    var pos = String(st.position || "—").replace(/\（.*?\）/g, "");
    var cands = r.d.buy_sell_candidates || [];
    /* v1.60.257 R4：选股表「信号」列此前直接取最后一条候选，历史信号（防守位已破/走势已走完）
       会和当下信号长得一模一样。这里优先取活信号，只剩历史时在标签上明写「历史」，不让它冒充当下。 */
    var _liveC = cands.filter(function (x) { return x.is_current !== false && !x.stale_from_current && !x.stale_kind && !x.pen_unconfirmed; });
    var c = _liveC.length ? _liveC[_liveC.length - 1] : (cands.length ? cands[cands.length - 1] : null);
    var _cStale = !!(c && !_liveC.length);
    var posCol = pos.indexOf("上方") >= 0 ? UP_C : (pos.indexOf("下方") >= 0 ? DN_C : "#e65100");
    var tone = r.score >= 4 ? UP_C : (r.score <= -2 ? DN_C : "#666");
    h += '<tr style="border-bottom:1px dashed #eee">';
    var rowLast = String((r.kl && r.kl.length) ? r.kl[r.kl.length-1].date : "");
    h += '<td style="padding:4px"><b>' + esc(r.u.name) + '</b><br><span style="color:#aaa">' + r.u.code +
         '</span><br><span style="color:#bbb;font-size:10px">' + esc(rowLast.slice(5, 16)) + ' · ' + r.kl.length + '根</span></td>';
    h += '<td>' + agFmt(r.d.meta.last_close) + '</td>';
    if (isMulti && r.multi){
      var lvTxt = r.multi.lvNames.map(function(lv, i){
        var d = r.multi.dirs[i];
        var c = d === "多" ? UP_C : (d === "空" ? DN_C : "#e65100");
        return '<span style="color:' + c + '">' + esc(lv.replace("分钟","分")) + esc(d) + '</span>';
      }).join('<br>');
      var vc = r.multi.vLevel === "strong" ? plColor(r.multi.top === "多" ? 1 : -1)
             : (r.multi.vLevel === "warn" ? "#b26a00" : "#5f6368");
      h += '<td style="font-size:10px;line-height:1.5">' + lvTxt +
           '<div style="color:' + vc + ';font-weight:700;margin-top:2px">' + esc(r.multi.verdict) + '</div>' +
           (r.multi.covN ? '<div style="color:#999;font-size:9px">时间覆盖 ' + r.multi.covOk + '/' + r.multi.covN + '</div>' : '') +
           '</div></td>';
    } else {
      h += '<td>' + (r.box ? agFmt(r.box.ZD) + "~" + agFmt(r.box.ZG) : "—") + '</td>';
    }
    h += '<td style="color:' + posCol + '">' + esc(pos) + '</td>';
    h += '<td>' + (c ? esc(c.type) + (_cStale ? '<span style="color:#8e0000;font-size:10px">·历史</span>' : "") + '<br><span style="color:#999">@' + (c.price === null ? "待定" : agFmt(c.price)) + '</span>' : "—");
    var ct = agConfTag(r.lower);
    if (ct) h += '<br><span style="color:' + ct.c + ';font-size:10px">套：' + ct.t + '</span>';
    h += '</td>';
    h += '<td style="color:' + tone + ';white-space:nowrap">' + (r.score > 0 ? "+" : "") + r.score + '</td></tr>';
    h += '<tr style="border-bottom:1px solid #f2f2f2"><td colspan="6" style="padding:0 4px 6px;font-size:10px;color:#888;line-height:1.6">' + esc(r.why) +
         (isMulti && r.multi ? '<br><span style="color:#70757a">量能：' + r.multi.volTags.map(esc).join(" · ") + '</span>' : '') +
         '</td></tr>';
  });
  h += '</table></div>';

  var strong = ok.filter(function(r){ return r.score >= 4; });
  h += '<div class="card"><h2>Agent 结论（M3+M4）</h2><div class="d" style="font-size:12px;line-height:1.9;color:#555">';
  if (isMulti){
    var mAll = ok.filter(function(r){ return r.multi && r.multi.allSame; });
    var mWarn = ok.filter(function(r){ return r.multi && r.multi.vLevel === "warn"; });
    var mNeu = ok.filter(function(r){ return r.multi && (r.multi.vLevel === "neutral" || r.multi.vLevel === "mid"); });
    h += '<div style="background:#f1f6fe;border-left:3px solid #1a73e8;border-radius:6px;padding:7px 9px;margin-bottom:8px;font-size:11.5px">';
    h += '<b>联立分布</b>　全级别同向 <b style="color:' + UP_C + '">' + mAll.length + '</b> 只' +
         (mAll.length ? "（" + mAll.map(function(r){ return esc(r.u.name); }).join("、") + '）' : '') +
         '　·　小级别反向调整 <b style="color:#b26a00">' + mWarn.length + '</b> 只' +
         '　·　盘整/分歧 <b>' + mNeu.length + '</b> 只';
    h += '<br><span style="color:#5f6368">只有「全级别同向」才给 +5 分加分；小级别反向会自动扣分，避免在大级别看多、小级别已转空时追多。</span></div>';
  }
  h += '强结构（≥4 分）：<b>' + (strong.length ? strong.map(function(r){ return esc(r.u.name) + "（" + r.score + "）"; }).join("、") : "无") + '</b><br>';
  h += '弱势/回避（≤-2 分）：' + (ok.filter(function(r){ return r.score <= -2; }).map(function(r){ return esc(r.u.name); }).join("、") || "无") + '<br>';
  h += '说明：分数为规则化结构强弱（位置+末笔+均线+买卖点+中阴+防狼术），<b>不是涨跌预测</b>，也不构成投资建议。</div></div>';

  if (bad.length){
    h += '<div class="card"><h2>失败明细</h2><div style="font-size:11px;color:#999">' + bad.map(function(b){ return esc(b.u.name) + "：" + esc(b.err); }).join("<br>") + '</div></div>';
  }

  h += '<div class="card"><h2>信号候选（点"登记"入台账，进入验证闭环）</h2>';
  var regList = [];
  ok.forEach(function(r){
    var cands = r.d.buy_sell_candidates || [];
    var last = cands.length ? cands[cands.length - 1] : null;
    var plan = agTradePlan(r);
    var ct2 = agConfTag(r.lower);
    h += '<div class="sig-row"><div class="nm"><b>' + esc(r.u.name) + '</b> ' +
      '<span style="color:#999;font-size:10px">' + esc(r.u.dir || "") + (plan ? " · " + plan.dir + "单" : "") + '</span> ' +
      (ct2 ? '<span style="font-size:9px;color:' + ct2.c + '">套·' + ct2.t + '</span>' : '') +
      '<br><span style="font-size:10px;color:#aaa">结构 ' + r.score + ' 分 · ' + esc(last ? last.type : "无信号") +
      (r.m30div ? ' · ' + esc(r.m30div) : '') + '</span>' +
      (plan ? '<br><span style="font-size:9px;color:#888">触发 ' + agFmt(plan.entry) + ' ／ 止损 ' + agFmt(plan.stop) + '（' + (AG_STOP_PCT * 100).toFixed(0) + '%） ／ 参考位 ' + agFmt(plan.target) + '（不强制止盈）' + (plan.lowQuality ? '<span style="color:#c47f17"> ／ 0~3 分档仅观察</span>' : '') + '</span>' : '') +
      (r.lower ? '<br><span style="font-size:9px;color:#bbb">' + esc(r.lower) + '</span>' : '') + '</div>';
    if (plan && !plan.lowQuality) {
      var key = "K" + regList.length;
      regList.push({ key: key, plan: plan, r: r });
      h += '<button class="mini2" data-reg="' + key + '">登记</button>';
    } else if (plan && plan.lowQuality) {
      h += '<span style="font-size:10px;color:#c47f17">震荡分档 · 不入库</span>';
    } else {
      h += '<span style="font-size:10px;color:#bbb">无明确方向／价位不成立</span>';
    }
    h += '</div>';
  });
  h += '<div style="font-size:10px;color:#999;margin-top:6px">触发价取当前收盘；止损固定 ' + (AG_STOP_PCT * 100).toFixed(0) +
    '%，不设强制止盈（参考位仅供看结构，不构成离场条件）；最长持有 ' + AG_HOLD_DAYS +
    ' 个交易日，期间只由止损了结。依据 300 笔回测：设固定止盈的期望仅 +0.40%/笔，去掉后为 +2.20%/笔，但止损率约 75%。</div></div>';

  $("agOut").innerHTML = h;
  $("agOut").querySelectorAll("button[data-reg]").forEach(function(b){
    b.onclick = function(){
      var item = regList.filter(function(x){ return x.key === b.getAttribute("data-reg"); })[0];
      if (!item) return;
      var added = agAddSignal(item.r, item.plan);
      rvRenderSigs(); rvRenderRules(); agRenderMem();
      b.textContent = added ? "已登记" : "已存在";
      b.disabled = true;
    };
  });
}

/* 本地日期/时间戳（不用 toISOString，避免东八区晚间日期错位） */
function agPad(n){ return (n < 10 ? "0" : "") + n; }
function agLocalDate(d){ d = d || new Date(); return d.getFullYear() + "-" + agPad(d.getMonth() + 1) + "-" + agPad(d.getDate()); }
function agLocalStamp(){
  var d = new Date();
  return agLocalDate(d) + " " + agPad(d.getHours()) + ":" + agPad(d.getMinutes()) + ":" + agPad(d.getSeconds());
}

/* 候选类型 → 方向（"三买观察"含买，"一卖"含卖；板块名不参与方向判定） */
function agCandDir(type){
  if (!type) return null;
  if (type.indexOf("买") >= 0) return "多";
  if (type.indexOf("卖") >= 0) return "空";
  return null;
}

/* 交易计划：v1.12 起改为「固定 3% 止损 + 不设强制止盈」
   依据：300 笔历史回测中，设 +8% 止盈的期望只有 +0.40%/笔；
        去掉止盈、只留 3% 止损后升到 +2.20%/笔（剔除最大 10 笔仍有 +0.80%）。
        target 仅作结构参考位展示，不再作为强制离场条件。
   v1.13 起加一道质量闸：0~3 分（震荡分档）在回测里胜率 25.4%、期望 −1.61%，
        是唯一的负期望分档。这类信号不再入库，界面标为「震荡分档 · 不入库」，
        只作为结构观察保留。剔除后整体期望 2.20% → 2.55%，稳定性 8/11 不变。 */
var AG_STOP_PCT = 0.03;
var AG_HOLD_DAYS = 20;
var AG_MID_LOW = 0, AG_MID_HIGH = 4;

function agTradePlan(r){
  if (!r || !r.ok) return null;
  var cands = r.d.buy_sell_candidates || [];
  if (!cands.length) return null;
  var last = cands[cands.length - 1];
  var dir = agCandDir(last.type);
  if (!dir) return null;
  var lc = r.d.meta.last_close;
  if (!lc || lc <= 0) return null;
  var box = r.box;
  var stop, ref;
  if (dir === "多"){
    stop = lc * (1 - AG_STOP_PCT);
    ref = box ? Math.max(box.ZG, lc * 1.08) : lc * 1.08;
    if (!(stop < lc)) return null;
  } else {
    stop = lc * (1 + AG_STOP_PCT);
    ref = box ? Math.min(box.ZD, lc * 0.92) : lc * 0.92;
    if (!(stop > lc)) return null;
  }
  var sc = agScore(r.d);
  var lowq = (sc.score >= AG_MID_LOW && sc.score < AG_MID_HIGH);
  return { dir:dir, type:last.type, entry:+lc.toFixed(2), stop:+stop.toFixed(2),
    target:+ref.toFixed(2), exitMode:"stopOnly", score:sc.score, lowQuality:lowq };
}

function agAddSignal(r, plan){
  if (!plan || plan.lowQuality) return false;   // v1.13：震荡分档（0~3 分）不入库
  var l = rvLoad();
  var today = agLocalDate();
  var dup = false;
  for (var i = 0; i < l.length; i++){
    if (l[i].code === r.u.code && l[i].dir === plan.dir && String(l[i].created || "").slice(0, 10) === today){ dup = true; break; }
  }
  if (dup) return false;
  l.push({ id:"S" + Date.now() + "-" + Math.floor(Math.random() * 90 + 10),
    name:r.u.name, code:r.u.code, sector:r.u.dir || "", dir:plan.dir, type:plan.type,
    level:r.d.meta.level, lower:r.lower || "",
    entry:plan.entry, stop:plan.stop, target:plan.target, exitMode:plan.exitMode || "legacy",
    status:"pending", created:agLocalStamp() });
  rvSave(l);
  return true;
}

/* 扫描后自动登记（按配置开关），返回新增条数 */
function agAutoReg(){
  var cfg = agCfg();
  if (cfg.autoReg === false) return 0;
  var n = 0;
  AG_ROWS.forEach(function(r){
    var plan = agTradePlan(r);
    if (plan && agAddSignal(r, plan)) n++;
  });
  return n;
}

/* ===== 持有验证：逐根看信号日之后 K 线，只判止损；不设强制止盈 =====
   v1.12 依据回测：固定止盈把趋势单砍在半路，去掉后期望 +0.40% → +2.20%/笔。
   旧信号（带 exitMode 之外）仍按原 5 日/含目标口径判定，保证已积累样本口径不变。 */
var AG_VERIFY_DAYS = 5;

function agVerifyOne(s, cb){
  var url = klineUrl(s.code, 240, 320);
  fetchKlinePromise(url).then(function(text){
    try {
      var kl = loadKlines(parseKline(text, s.code, 240));
      var day = String(s.created || "").slice(0, 10);
      var start = -1;
      for (var i = 0; i < kl.length; i++){ if (kl[i].date <= day) start = i; }
      if (start < 0){ cb({ skip:true, why:"行情未覆盖信号日" }); return; }
      if (start >= kl.length - 1){ cb({ skip:true, why:"信号日之后暂无新K线" }); return; }

      var stopOnly = (s.exitMode === "stopOnly");
      var hold = stopOnly ? AG_HOLD_DAYS : AG_VERIFY_DAYS;
      var end = Math.min(start + 1 + hold, kl.length);
      var res = null;
      for (var j = start + 1; j < end; j++){
        var b = kl[j];
        if (s.dir === "多"){
          if (b.low <= s.stop){ res = { status:"lose", date:b.date, price:s.stop, how:"触及止损" }; break; }
          if (!stopOnly && s.target && b.high >= s.target){ res = { status:"win", date:b.date, price:s.target, how:"触及目标" }; break; }
        } else {
          if (b.high >= s.stop){ res = { status:"lose", date:b.date, price:s.stop, how:"触及止损" }; break; }
          if (!stopOnly && s.target && b.low <= s.target){ res = { status:"win", date:b.date, price:s.target, how:"触及目标" }; break; }
        }
      }
      if (!res){
        var held = end - (start + 1);
        if (held < hold){ cb({ skip:true, why:"持有期未满 " + held + "/" + hold + " 日" }); return; }
        var lastBar = kl[end - 1];
        var good = s.dir === "多" ? (lastBar.close > s.entry) : (lastBar.close < s.entry);
        res = { status: good ? "win" : "lose", date:lastBar.date, price:lastBar.close,
          how:(stopOnly ? "持有" + hold + "日按收盘" : "到期按收盘（" + hold + "日）") };
      }
      res.pnl = +(((s.dir === "多" ? res.price - s.entry : s.entry - res.price) / s.entry) * 100).toFixed(2);
      cb({ res:res });
    } catch(e){ cb({ err:String((e && e.message) || e) }); }
  });
}

function agVerify(){
  var list = rvLoad();
  /* 旧记录缺 pnl 的，用已有验证价补算，不必重验 */
  list.forEach(function(s){
    if (s.status !== "pending" && typeof s.pnl !== "number" && s.verifyPrice && s.entry && s.dir){
      s.pnl = +(((s.dir === "多" ? s.verifyPrice - s.entry : s.entry - s.verifyPrice) / s.entry) * 100).toFixed(2);
    }
  });
  var pend = list.filter(function(s){ return s.status === "pending" && s.code; });
  if (!pend.length){ $("agVerHint").textContent = "没有待验证信号。"; return; }
  $("agVerifyBtn").disabled = true;
  var i = 0, w = 0, lo = 0, sk = 0;
  function step(){
    if (i >= pend.length){
      $("agVerifyBtn").disabled = false;
      $("agVerHint").textContent = "验证完成：胜 " + w + " ／ 负 " + lo + " ／ 跳过 " + sk + "（跳过多为持有期未满或停牌）";
      rvRenderSigs(); agRenderMem();
      return;
    }
    var s = pend[i];
    $("agVerHint").textContent = "验证中 " + (i + 1) + "/" + pend.length + "：" + s.name + "（日线）…";
    agVerifyOne(s, function(o){
      if (o.res){
        s.status = o.res.status; s.verifyDate = o.res.date; s.verifyPrice = o.res.price; s.verifyHow = o.res.how; s.pnl = o.res.pnl;
        if (o.res.status === "win") w++; else lo++;
      } else sk++;
      i++;
      rvSave(list);
      setTimeout(step, 120);
    });
  }
  step();
}

/* 盈亏统计：命中率之外，看每笔赚多少亏多少 */
function agPnlStats(list){
  var m = { np:0, winN:0, loseN:0, winAvg:0, loseAvg:0, avg:0, expect:0 };
  var winSum = 0, loseSum = 0, total = 0;
  list.forEach(function(s){
    if (s.status !== "win" && s.status !== "lose") return;
    if (typeof s.pnl !== "number" || isNaN(s.pnl)) return;
    m.np++; total += s.pnl;
    if (s.status === "win"){ m.winN++; winSum += s.pnl; } else { m.loseN++; loseSum += s.pnl; }
  });
  if (!m.np) return m;
  m.avg = total / m.np;
  m.winAvg = m.winN ? winSum / m.winN : 0;
  m.loseAvg = m.loseN ? loseSum / m.loseN : 0;
  m.expect = (m.winN / m.np) * m.winAvg + (m.loseN / m.np) * m.loseAvg;
  return m;
}

/* 分组对比：区间套已确认 vs 未确认的胜率与盈亏，用来检验这条规则是否真的有用 */
function agGroupTable(list){
  var keys = ["已确认", "未确认", "待确认", "未记录"];
  var groups = {};
  keys.forEach(function(k){ groups[k] = []; });
  list.forEach(function(s){
    var t = agConfTag(s.lower);
    var k = t ? t.t : "未记录";
    if (!groups[k]) groups[k] = [];
    groups[k].push(s);
  });
  var rows = "", any = false;
  keys.forEach(function(k){
    var done = groups[k].filter(function(s){ return s.status === "win" || s.status === "lose"; });
    if (!done.length) return;
    any = true;
    var w = done.filter(function(s){ return s.status === "win"; }).length;
    var ps = agPnlStats(done);
    rows += '<tr><td style="padding:2px 4px">' + k + '</td><td>' + done.length + '</td><td>' + (w / done.length * 100).toFixed(0) + '%</td>' +
      '<td style="color:' + (ps.np ? plColor(ps.avg) : "#999") + '">' +
      (ps.np ? (ps.avg > 0 ? "+" : "") + ps.avg.toFixed(2) + "%" : "—") + '</td></tr>';
  });
  if (!any) return '<div style="color:#999;font-size:10px">暂无已验证的带区间套记录（新区间套结论随信号一起入库，老记录标「未记录」）。</div>';
  return '<table style="width:100%;border-collapse:collapse;font-size:10px;margin:2px 0">' +
    '<tr style="color:#888;text-align:left"><th>区间套</th><th>已验证</th><th>胜率</th><th>平均盈亏</th></tr>' + rows + '</table>';
}

/* ===== v1.14 复盘视图：把一笔历史信号后来怎么走的画出来 =====
   目的：让人一眼看到「当时那个判断，后面几天到底发生了什么」，
   比继续调参更有用的用法是把工具当复盘笔记。 */
function agReviewChart(el, kl, start, sig){
  var a = Math.max(0, start - 18);
  var b = Math.min(kl.length - 1, start + 28);
  var seg = kl.slice(a, b + 1);
  var dates = seg.map(function(k){ return k.date; });
  var ohlc = seg.map(function(k){ return [k.open, k.close, k.low, k.high]; });
  var si = start - a;
  el.innerHTML = "";
  var ch = echarts.init(el);
  var hasPnl = (typeof sig.pnl === "number");
  var head = (sig.name || "") + " " + (sig.dir || "") + (sig.type ? "·" + sig.type : "") +
    "  " + String(sig.created || "").slice(0, 10) +
    (hasPnl ? " → " + (sig.pnl > 0 ? "+" : "") + sig.pnl + "%" : " → 待验证");
  var lines = [
    { yAxis: sig.entry, name: "触发 " + sig.entry, lineStyle: { color: "#777", width: 1, type: "solid" } },
    { yAxis: sig.stop, name: "止损 " + sig.stop, lineStyle: { color: "#c62828", width: 1, type: "dashed" } }
  ];
  if (sig.target) lines.push({ yAxis: sig.target, name: "参考 " + sig.target, lineStyle: { color: "#1565c0", width: 1, type: "dashed" } });
  ch.setOption({
    animation: false, backgroundColor: "#fff",
    title: { text: head, left: 6, top: 2, textStyle: { fontSize: 10, fontWeight: "normal",
      color: hasPnl ? plColor(sig.pnl) : "#666" } },
    grid: { left: 44, right: 10, top: 28, bottom: 22 },
    xAxis: { type: "category", data: dates, boundaryGap: true,
      axisLabel: { fontSize: 9, interval: Math.max(0, Math.floor(dates.length / 4) - 1) }, axisTick: { show: false } },
    yAxis: { scale: true, axisLabel: { fontSize: 9 } },
    series: [{
      type: "candlestick", data: ohlc,
      itemStyle: { color: "#c62828", color0: "#2e7d32", borderColor: "#c62828", borderColor0: "#2e7d32" },
      markLine: { symbol: "none", silent: true, label: { fontSize: 9, position: "insideEndTop" }, data: lines },
      markArea: { silent: true, itemStyle: { color: "rgba(255,193,7,0.14)" },
        data: [[{ xAxis: dates[si] }, { xAxis: dates[Math.min(dates.length - 1, si + 1)] }]] },
      markPoint: { symbol: "pin", symbolSize: 20, silent: true,
        data: [{ name: "信号", coord: [si, seg[si].low], value: "信号", itemStyle: { color: "#ff8f00" }, label: { fontSize: 9 } }] }
    }]
  });
  if (typeof ResizeObserver === "function"){
    var ro = new ResizeObserver(function(){ ch.resize(); });
    ro.observe(el);
  }
  return ch;
}

function agReviewOne(sig, el, btn){
  if (!sig || !sig.code){ el.innerHTML = '<span style="color:#999">缺代码，无法取数</span>'; return; }
  btn.disabled = true;
  el.innerHTML = '<span style="color:#999">拉取行情中…</span>';
  fetchKlinePromise(klineUrl(sig.code, 240, 320)).then(function(text){
    try {
      var kl = loadKlines(parseKline(text, sig.code, 240));
      var day = String(sig.created || "").slice(0, 10);
      var start = -1;
      for (var i = 0; i < kl.length; i++){ if (kl[i].date <= day) start = i; }
      if (start < 0){ el.innerHTML = '<span style="color:#999">行情未覆盖该信号日</span>'; btn.disabled = false; return; }
      el.style.height = "240px";
      agReviewChart(el, kl, start, sig);
    } catch(e){ el.innerHTML = '<span style="color:#c62828">出错：' + esc(String((e && e.message) || e)) + '</span>'; }
    btn.disabled = false;
  }).catch(function(e){
    el.innerHTML = '<span style="color:#c62828">取数失败：' + esc(String((e && e.message) || e)) + '</span>';
    btn.disabled = false;
  });
}

/* v1.56.1：这函数在早期重构里被删掉，但初始化处仍在调用 → 每次开 App 都在 Agent 初始化里抛
   "agRenderStatus is not defined"，后面的输入框回填、面板渲染全部被打断，表现就是"卡死/无数据"。
   恢复成真实的状态行渲染。 */
function agRenderStatus(){
  var el = $("agStatus");
  if (!el) return;
  var bits = [];
  bits.push("标的池：<b>" + esc(RV_POOL_SRC || "内置预设（未联网刷新）") + "</b> · " + RV_UNIVERSE.length + " 只");
  if (RV_POOL_TS) bits.push("更新于 " + rvStamp(RV_POOL_TS) + "（" + rvAgo(RV_POOL_TS) + "）");
  var cfg = agCfg();
  bits.push("闹钟：" + (cfg.preOn ? "盘前 " + cfg.pre : "盘前关") + " / " + (cfg.postOn ? "收盘 " + cfg.post : "收盘关"));
  bits.push("信号台账 " + rvLoad().length + " 条");
  el.innerHTML = bits.join('<span style="color:#dadce0"> · </span>');
}

function agRenderMem(){
  var sigs = rvLoad(), st = rvStats(sigs);
  var h = '信号台账：<b>' + sigs.length + '</b> 条（待验证 ' + st.pend + ' / 已验证 ' + st.n + '）<br>';
  h += '命中率：<b>' + (st.n >= 5 ? st.rate + "%" : "—") + '</b>' +
    (st.n < 5 ? '（n&lt;5，样本不足，不显示命中率、不调权）' : (st.n < 30 ? '（n≥5 显示命中率 · n&lt;30 不调权）' : '（n≥30，按 Wilson 下界调权）')) + '<br>';

  /* 盈亏维度：命中率不等于收益率 */
  var ps = agPnlStats(sigs);
  if (ps.np > 0){
    h += '平均盈亏：<b style="color:' + plColor(ps.avg) + '">' + (ps.avg > 0 ? "+" : "") + ps.avg.toFixed(2) + '%</b>' +
      '（盈单 +' + ps.winAvg.toFixed(2) + '% × ' + ps.winN + ' ／ 亏单 ' + ps.loseAvg.toFixed(2) + '% × ' + ps.loseN + '）<br>';
    h += '盈亏比：<b>' + (ps.loseAvg < 0 ? (ps.winAvg / Math.abs(ps.loseAvg)).toFixed(2) : "—") + '</b>' +
      ' ｜ 期望值：<b style="color:' + plColor(ps.expect) + '">' + (ps.expect > 0 ? "+" : "") + ps.expect.toFixed(2) + '%</b>／笔<br>';
  } else {
    h += '平均盈亏：—（暂无带盈亏的记录，点「验证」或对旧记录重新验证后生成）<br>';
  }

  /* 分组对比：区间套确认是否真的提高胜率 */
  h += '<div style="margin-top:6px;color:#666">分组对比（区间套是否提高胜率）</div>' + agGroupTable(sigs);
  h += '离调权还差 <b>' + Math.max(0, 30 - st.n) + '</b> 条已验证样本' + (st.n && st.n < 30 ? '（当前胜率仅供参考）' : '');
  $("agMem").innerHTML = h;

  var box = $("agSigList");
  if (!box) return;
  if (!sigs.length){ box.innerHTML = '<span style="color:#999">暂无信号。先在上面扫描，再点"登记"（开启自动登记则扫描后直接入库）。</span>'; return; }
  var last = sigs.slice(-8).reverse();
  var h2 = '<div style="color:#666">最近 ' + last.length + ' 条（新→旧）</div>';
  last.forEach(function(s, li){
    var col = s.status === "win" ? UP_C : (s.status === "lose" ? DN_C : "#999");
    var txt = s.status === "win" ? "胜" : (s.status === "lose" ? "负" : "待验");
    var idx = sigs.length - 1 - li;
    h2 += '<div style="border-bottom:1px dashed #f0f0f0;padding:3px 0">' +
      '<span style="color:' + col + '">[' + txt + ']</span> <b>' + esc(s.name || "") + '</b> ' +
      esc(s.dir || "") + (s.type ? '·' + esc(s.type) : '') + ' @' + (s.entry || "—") +
      ' <span style="color:#aaa">损' + (s.stop || "—") + '/标' + (s.target || "—") + '</span>' +
      ' <button class="mini2" data-rev="' + idx + '">复盘</button>' +
      (s.verifyHow ? '<br><span style="color:#aaa;font-size:10px">' + esc(s.verifyDate || "") + ' ' + esc(s.verifyHow) + ' @' + (s.verifyPrice || "—") +
        (typeof s.pnl === "number" ? ' ｜ <b style="color:' + plColor(s.pnl) + '">' + (s.pnl > 0 ? "+" : "") + s.pnl + '%</b>' : '') + '</span>' : '') +
      '<div id="agRev' + idx + '" style="display:none;margin:4px 0"></div>' +
      '</div>';
  });
  box.innerHTML = h2;
  box.onclick = function(ev){
    var t = ev && ev.target;
    if (!t || !t.getAttribute) return;
    var k = t.getAttribute("data-rev");
    if (k === null || k === undefined) return;
    var sig = sigs[+k];
    var el = $("agRev" + k);
    if (!sig || !el) return;
    if (el.getAttribute("data-open") === "1"){
      el.style.display = "none"; el.setAttribute("data-open", "0"); return;
    }
    el.style.display = "block"; el.setAttribute("data-open", "1");
    agReviewOne(sig, el, t);
  };
}

/* 记忆库交互绑定（自动登记开关 + 验证按钮） */
function agBindMem(){
  var chip = $("agMemChips") ? $("agMemChips").querySelector(".chip") : null;
  var cfg = agCfg();
  if (chip){
    if (cfg.autoReg === false) chip.classList.remove("on"); else chip.classList.add("on");
    chip.onclick = function(){
      this.classList.toggle("on");
      var c = agCfg(); c.autoReg = this.classList.contains("on"); agSaveCfg(c);
    };
  }
  if ($("agVerifyBtn")) $("agVerifyBtn").onclick = agVerify;
}

/* v1.60.359：提醒也遵守「保存后一直有效、关掉只停不删」——进来就把已存时刻与开关写出来，
   不再只显示一句「已检测到系统提醒能力」，让人看不出自己到底设过什么。 */
function agAlarmStateText(){
  var cfg = agCfg();
  var pre = (cfg.pre || "08:30"), post = (cfg.post || "15:30");
  var po = cfg.preOn !== false, qo = cfg.postOn !== false;
  return "盘前提醒 <b>" + esc(pre) + "</b>" + (po ? "（开）" : "（<span style=\"color:#8a6f5e\">关 · 时刻保留</span>）") +
    " ／ 收盘复盘 <b>" + esc(post) + "</b>" + (qo ? "（开）" : "（<span style=\"color:#8a6f5e\">关 · 时刻保留</span>）") +
    "<br><span style=\"color:#5f6368\">每天按这两个时刻由系统闹钟提醒；关掉只是不响，时刻不改，重新打开即沿用。</span>";
}

function agSaveAlarms(){
  var cfg = agCfg();
  cfg.pre = ($("agPre").value || "08:30").trim();
  cfg.post = ($("agPost").value || "15:30").trim();
  var chips = $("agAlarmChips").querySelectorAll(".chip");
  for (var i = 0; i < chips.length; i++){
    var on = chips[i].classList.contains("on");
    if (chips[i].getAttribute("data-a") === "pre") cfg.preOn = on;
    if (chips[i].getAttribute("data-a") === "post") cfg.postOn = on;
  }
  if (!/^\d{1,2}:\d{2}$/.test(cfg.pre) || !/^\d{1,2}:\d{2}$/.test(cfg.post)){
    $("agAlarmHint").textContent = "时间格式应为 HH:MM，例如 08:30";
    return;
  }
  agSaveCfg(cfg);
  var has = NATIVE.canAlarm();
  if (!has){
    $("agAlarmHint").innerHTML = '已保存设置，但<b>当前环境不支持系统提醒</b>（需安装 App 版：Android APK / iOS App）。';
    return;
  }
  try {
    var p = cfg.pre.split(":");
    var q = cfg.post.split(":");
    NATIVE.setDailyAlarm(parseInt(p[0],10), parseInt(p[1],10), "盘前提醒 · ChanLun Agent", "开盘前看一眼结构：点开可一键扫描标的池", cfg.preOn, "pre");
    NATIVE.setDailyAlarm(parseInt(q[0],10), parseInt(q[1],10), "收盘复盘 · ChanLun Agent", "收盘后跑结构 + 登记信号，完成今日闭环", cfg.postOn, "post");
    $("agAlarmHint").innerHTML = '<b style="color:#137333">已注册</b>：' + agAlarmStateText();
  } catch(e){
    $("agAlarmHint").textContent = "注册失败：" + String((e && e.message) || e);
  }
}

/* 通知点击后进入「选股」页，展开自选池快速扫描并跑一次 */
window.__agentAuto = function(kind){
  if (window.__showView) window.__showView("pick");
  setTimeout(function(){
    var q = $("quickScan");
    if (q) q.open = true;
    if ($("agRun")) $("agRun").click();
  }, 400);
};

(function agInit(){
  if (!$("agRun") || !$("agPre") || !$("agMem")) return;
  var cfg = agCfg();
  $("agPre").value = cfg.pre;
  $("agPost").value = cfg.post;
  $("agLevel").value = String(cfg.scale || 240);
  var chips = $("agAlarmChips").querySelectorAll(".chip");
  chips[0].classList.toggle("on", cfg.preOn !== false);
  chips[1].classList.toggle("on", cfg.postOn !== false);
  chips[0].onclick = function(){ chips[0].classList.toggle("on"); };
  chips[1].onclick = function(){ chips[1].classList.toggle("on"); };

  var sel = $("agUniverse"), h = "";
  RV_UNIVERSE.forEach(function(u){ h += '<option>' + esc(u.name) + "（" + u.code + "）</option>"; });
  sel.innerHTML = '<option value="-1">全部 ' + RV_UNIVERSE.length + ' 只（顺序扫描）</option>' + h;
  sel.onchange = function(){ /* 预留：单只扫描 */ };

  $("agRun").onclick = agRun;
  $("agSaveAlarm").onclick = agSaveAlarms;
  $("agExport").onclick = function(){
    var box = $("agExportBox");
    box.value = JSON.stringify(rvLoad(), null, 2);
    box.style.display = "block";
    box.select();
  };

  agBindMem();
  agRenderStatus();
  agRenderMem();
  if (NATIVE.canAlarm()) {
    $("agAlarmHint").innerHTML = agAlarmStateText();
  }
})();
/* ================= v1.60.246 安全校验（原生给事实，页面只负责展示） =================
   原生 SecurityGuard 做三件事：①签名证书钉死到本项目 keystore ②assets 逐文件 SHA-256 与
   构建期摘要比对 ③记录可调试构建/调试器/root/注入框架/模拟器这些环境标志。
   页面不自己判断「安全不安全」，只把返回的字段逐条写出来，避免出现「页面结论与证据对不上」。 */
var SEC = (function(){
  var STATE = null;
  function esc2(s){
    return String(s == null ? "" : s).replace(/[&<>"]/g, function(c){
      return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c];
    });
  }
  function short(h){ h = String(h || ""); return h.length > 12 ? h.slice(0, 12) + "…" : h; }
  function block(st){
    var d = document.createElement("div");
    d.id = "secBlock";
    d.style.cssText = "position:fixed;inset:0;z-index:99999;background:#fff;padding:28px 22px;"
      + "overflow:auto;font-size:14px;line-height:1.9;color:#8e0000";
    d.innerHTML = '<div style="font-size:18px;font-weight:700;margin-bottom:10px">⚠ 安装包校验未通过</div>'
      + '<div>签名证书：' + esc2(short(st.cert)) + '，应为 ' + esc2(short(st.pin)) + '</div>'
      + (st.asset_bad ? '<div>内容不符：' + esc2(st.asset_bad) + '</div>' : '')
      + '<div style="margin-top:10px">当前安装包不是本项目签发的原件，或内容被改动后重新签名，已停止加载。'
      + '请卸载后从官方渠道重新安装。</div>';
    document.body.appendChild(d);
  }
  function refresh(){
    var st = null;
    try {
      if (window.AndroidBridge && AndroidBridge.securityInfo) st = JSON.parse(AndroidBridge.securityInfo());
    } catch (e) { st = null; }
    STATE = st;
    if (st && st.tamper && !document.getElementById("secBlock")) block(st);
    return st;
  }
  return { refresh: refresh, state: function(){ return STATE; } };
})();
SEC.refresh();

var GUIDE_TOC_LABELS = {
  "0": ["K线","分型","笔","线段","中枢","走势类型","背驰","三类买卖点","级别","为什么学其他理论"],
  "1": ["分析","选股","战法","持仓","复盘","台账","更多","T+0","3号"],
  "2": ["K线包含","分型","笔","线段","中枢","走势类型","中枢演化"],
  "3": ["背驰","MACD","防狼术"],
  "4": ["三类买卖点","区间套","级别联立","走势多义","中阴阶段"],
  "5": ["同级别定义","与区间套区别","六步流程"],
  "6": ["三买放量","一买地量","背驰缩量","中枢量能","突破回抽","结构冲突","应用接入"],
  "7": ["两种走势","级别递归","走势段","走势完成四步","常见误判"],
  "8": ["中枢六条","背驰两用法","背驰三确认","类买卖点"],
  "9": ["缺口算笔","中枢缺口","除权假缺口","涨跌停","数据不足"],
  "10": ["中枢与笔","背驰买卖点","止损仓位","T+0 三条"],
  "11": ["正T与反T","短差程序","T+0 五分支","三种滚动法","窗口与差价","收盘闭环","不适合做T","六个错误"],
  "12": ["三条前提","三种趋势","三阶段","两条确认","三条纪律","与应用关系"],
  "13": ["时间周期","价格八分","角度线","其他名词"],
  "14": ["推动五浪","三条铁律","调整三浪","常用比例","与缠论对照"],
  "15": ["三档标准","六阶段特征","三确认信号","三个误区","应用自查"],
  "16": ["输入与算法","怎么读结果"],
  "17": ["级别链","配套表","为什么30分","自动配套","失败降级","授权边界"]
};
function guideShortLabel(raw){
  var t = String(raw || "").replace(/\s+/g, " ").trim();
  t = t.replace(/^[①-⑳]\s*/, "");
  t = t.replace(/^(定义|定理|核心|公式|模式|步骤|第)[一二三四五六七八九十0-9]+[ ·、：:]*/, "");
  t = t.replace(/^[一二三四五六七八九十0-9]+[ ·、：:]+/, "");
  t = t.replace(/（[^）]*）/g, "").replace(/\([^)]*\)/g, "");
  t = t.replace(/[？?。]$/, "");
  if (t.length > 13){
    var q = t.search(/[，,：:]/);
    if (q > 5 && q < 13) t = t.slice(0, q);
    else t = t.slice(0, 12) + "…";
  }
  return t || "本节";
}
function syncGuideTocOffsets(){
  ["0","1","2","3","4","5","6","7","8","9","10","11","12","13","14","15","16","17"].forEach(function(n){
    var toc = document.getElementById("g" + n + "toc");
    if (!toc) return;
    var gap = (toc.offsetHeight || 0) + 12;
    Array.prototype.forEach.call(toc.querySelectorAll('a[href^="#g' + n + 'i"]'), function(a){
      var target = document.getElementById((a.getAttribute("href") || "").slice(1));
      if (target) target.style.scrollMarginTop = gap + "px";
    });
  });
}
function buildGuideTocs(){  var IDS = ["0","1","2","3","4","5","6","7","8","9","10","11","12","13","14","15","16","17"];
  IDS.forEach(function(n){
    var h = document.getElementById("g" + n);
    if (!h || document.getElementById("g" + n + "toc")) return;
    var card = h.parentNode;
    var entries = [];
    var LABELS = GUIDE_TOC_LABELS[n] || [];
    function add(el, label){
      if (!el) return;
      if (!el.id) el.id = "g" + n + "i" + entries.length;
      el.classList.add("guide-anchor");
      var txt = LABELS[entries.length] || label;
      if (!txt){
        var b = el.querySelector ? el.querySelector("b") : null;
        txt = b ? b.textContent : el.textContent;
      }
      entries.push({ id: el.id, label: guideShortLabel(txt) });
    }
    if (n === "1"){
      Array.prototype.forEach.call(card.querySelectorAll('div[style*="font-weight:700"][style*="color:#8e0000"]'), function(el){
        add(el, el.textContent);
      });
    } else if (n === "10"){
      var tbl = card.querySelector("table");
      if (tbl && tbl.rows){
        [[1, "中枢与笔"], [7, "背驰与买卖点"], [11, "止损与仓位"], [15, "T+0 三条"]].forEach(function(x){
          if (tbl.rows[x[0]]) add(tbl.rows[x[0]], x[1]);
        });
      }
    } else if (n === "16"){
      var box = card.querySelector('div[style*="background:#fafafa"]');
      add(box, "输入与算法");
      Array.prototype.forEach.call(card.querySelectorAll(".rule"), function(el){
        add(el, el.querySelector("b") ? el.querySelector("b").textContent : "");
      });
    } else {
      Array.prototype.forEach.call(card.querySelectorAll(".rule"), function(el){
        var b = el.querySelector("b");
        add(el, b ? b.textContent : el.textContent);
      });
    }
    if (!entries.length) return;
    var toc = document.createElement("div");
    toc.className = "doc-toc";
    toc.id = "g" + n + "toc";
    toc.setAttribute("aria-label", "本节目录");
    toc.innerHTML = entries.map(function(e){
      return '<a href="#' + e.id + '" title="' + esc(e.label) + '">' + esc(e.label) + "</a>";
    }).join("") + '<a class="toc-more" href="#guideIndex">指南总目录</a>';
    var after = h, nx = h.nextElementSibling;
    if (nx && nx.tagName === "DIV" && /^说人话/.test((nx.textContent || "").trim())) after = nx;
    after.parentNode.insertBefore(toc, after.nextSibling);

    var bar = document.createElement("div");
    bar.className = "toc-return";
    bar.innerHTML = '<a href="#g' + n + 'toc">↑ 回本节目录</a><a href="#guideIndex">← 指南总目录</a>';
    var more = document.createElement("button");
    more.type = "button";
    more.textContent = "← 返回更多";
    more.onclick = function(){
      if (window.__showView) window.__showView("more");
      setTimeout(function(){
        var el = document.getElementById("moreGuideNav");
        if (el) el.scrollIntoView({ behavior: "auto", block: "start" });
      }, 80);
    };
    bar.appendChild(more);
    card.appendChild(bar);
  });
  syncGuideTocOffsets();
}
try { buildGuideTocs(); } catch (e) { console.error("guide toc", e); }
/* 自主进化审计初始化：必须放在主脚本末尾，此时 nvGet/NATIVE/分析函数都已就绪 */
try { EVO.init(); } catch (e) { console.error("EVO init", e); }
/* 3号复盘副驾：挂在复盘页，复用同一份模型配置；只读，不改规则 */
try { COACH.init(); } catch (e) { console.error("COACH init", e); }
