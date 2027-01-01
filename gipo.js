/* ============================================================================
   港美股新股（v1.60.560）——挂在「转债」页里的第三个子页，口径照「新股」子页搭
   （文件名用 gipo.js：gp.js 已是股评模块引擎，不能覆盖）
   数据源：
     港股  AAStocks IPO 频道（简中）
           https://www.aastocks.com/sc/stocks/market/ipo/mainpage.aspx  ←「正在招股」表
           https://www.aastocks.com/sc/stocks/market/ipo/listedipo.aspx  ←「已上市」表（第 1 页 20 行）
           字段：招股价 / 每手股数 / 入场费 / 招股截止日 / 上市日期 / 超额倍数 / 稳中一手
                / 一手中签率 / 现价 / 首日表现 / 累积表现
     美股  纳斯达克官方 IPO 日历 https://api.nasdaq.com/api/ipo/calendar?date=YYYY-MM
           priced / upcoming；已定价票再取腾讯美股实时价算「现价 vs 招股价」
   口径：港股给「一手成本 → 首日分布 → 预计一手盈利」；美股不给首日与预估（日历不含首日收盘），
        只用实时价给已定价票的累计对照。两边认购单位不同，一手盈利不横向比较。
   ==========================================================================*/
(function () {
  "use strict";
  var V = "1.60.703";
  var HK_OPEN = "https://www.aastocks.com/sc/stocks/market/ipo/mainpage.aspx";
  var HK_LISTED = "https://www.aastocks.com/sc/stocks/market/ipo/listedipo.aspx";
var HK_PAGES = 3;   /* v1.60.589：已上市表翻 3 页（每页 20 行、跨度约半年），三十日窗口的样本才够 */
  /* v1.60.580：补上「认购已截止、还没挂牌」这一档。AAStocks 的正在招股表一空，
     这批票（如 06800 晶存 12-15 截止、12-18 上市）从 mainpage / listedipo 两边都拿不到，
     必须走另两张表：
       ipocalendar.aspx         上市时间表（每行带 data-symbol / data-appclose / data-listdate 等生命周期日期）
       upcomingipo/company-summary  即将上市表（公司/行业/招股价/每手/入场费/招股截止/暗盘/上市日） */
  var HK_CAL = "https://www.aastocks.com/sc/stocks/market/ipo/ipocalendar.aspx";
  var HK_UP = "https://www.aastocks.com/sc/stocks/market/ipo/upcomingipo/company-summary";
  /* v1.60.580：补上「已递表」（交了 A1 / 申请版本，连招股价都没有）。
     港交所披露易的新站把申请版本表放成了 JSON（页面 /ncms/js/app_common.js 里拼出来）：
       /ncms/json/eds/appactive_app_sehk_c.json   主板「处理中」申请（-c 是繁体，-e 英文）
       /ncms/json/eds/appactive_app_gem_c.json    GEM
       /ncms/json/eds/appactive_appphip_sehk_c.json  聆讯后资料集（=已过聆讯、等招股）
     每条带 公司名 a / 日期 d / 事件列表 ls（nF 那一项就是「申請版本（第一次呈交）」或「修訂版」） */
  var HK_APP = "https://www1.hkexnews.hk/ncms/json/eds/appactive_app_sehk_c.json";
  var HK_APP_GEM = "https://www1.hkexnews.hk/ncms/json/eds/appactive_app_gem_c.json";
  var HK_APP_PHIP = "https://www1.hkexnews.hk/ncms/json/eds/appactive_appphip_sehk_c.json";
  var US_CAL = "https://api.nasdaq.com/api/ipo/calendar?date=";
  var QT = "https://qt.gtimg.cn/q=";
  var STORE = "chan_gp_v1";          /* 快照 */
  var MKEY = "chan_gp_mkt560";       /* 停在港股还是美股 */
  var SORTKEY = "chan_gp_sort560";   /* 排序档 */
  var DIRKEY = "chan_gp_sortdir581"; /* v1.60.581 排序方向：desc（默认，赚最多在上）/ asc（亏最多在上） */
  var OKEY = "chan_gp_open560";
  var FEEKEY = "chan_gp_fee595";     /* v1.60.595：卖出端费率（个百分点），按券商可改 */
  /* 上面 OKEY 是参考记录展开态 */
  var WKEY = "chan_gp_watch560";     /* 本地关注 */
  var RECENT = 60;                   /* 统计窗口（天） */
  var EST_MIN = 3;                   /* 分桶至少 3 只才算预估 */
var NET_FEE = 0.5;                 /* v1.60.591：卖出端佣金+平台费+征费≈0.5 个百分点——「扣费后真亏」的门槛 */

  var S = {
    inited: false, busy: false, err: "", ts: 0, cache: false, mkt: "hk",
    open: [], pending: [], listed: [], us: [], filed: [], filedLimit: 40, filedQ: "", filedBoard: "all", filedAge: "all", filedMsg: "",
  poolDays: 0, poolPages: 0,
    win: 7, filter: "none", sort: "list", sortDir: "desc",
    watch: {}, refOpen: false, stat: null, hkErr: "", usErr: "",
    kl: {}, klNeed: 0, klDone: 0, klErr: ""          /* v1.60.580：已上市票的日K缓存（上市后第 5/20 个交易日） */
  };

  function $(id) { return document.getElementById(id); }
  /* v1.60.580：外链一律交系统浏览器 / 外置窗口，绝不用 location.href ——
     那会把 App 自己的页面顶掉，回来得重抓一遍。顺序：Android 桥 → window.open(_blank) → 明说失败原因。 */
  function openExt(url) {
    var u = String(url || "");
    if (!/^https?:\/\//i.test(u)) return "只支持 http/https 链接";
    try {
      if (window.AndroidBridge && typeof window.AndroidBridge.openExternal === "function") {
        var r = window.AndroidBridge.openExternal(u);
        return (r == null || r === "") ? "" : String(r);
      }
    } catch (e) { return "打开失败：" + ((e && e.message) || String(e)); }
    try {
      var w = window.open(u, "_blank");
      if (w) return "";
      return "系统拦了新窗口，可长按链接复制后用浏览器打开";
    } catch (e2) { return "打开失败：" + ((e2 && e2.message) || String(e2)); }
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function ymd(d) {
    d = d || new Date();
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function dayDiff(a, b) {
    if (!a || !b) return null;
    return Math.round((new Date(String(b).slice(0, 10) + "T00:00:00") - new Date(String(a).slice(0, 10) + "T00:00:00")) / 86400000);
  }
  function isNum(v) { return typeof v === "number" && isFinite(v); }
  /* 从 "1,234.5" / "+115.700%" / "N/A" / "216-230" 里取第一个数值；取不到就是 NaN，绝不默认 0 */
  function numOf(t) {
    var m = String(t == null ? "" : t).replace(/,/g, "").match(/[+-]?\d+(?:\.\d+)?/);
    return m ? parseFloat(m[0]) : NaN;
  }
  function dmy(t) {
    var s = String(t == null ? "" : t);
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    var m = s.match(/(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})/);
    if (m) return m[1] + "-" + p(+m[2]) + "-" + p(+m[3]);
    /* 纳斯达克日历给的是 MM/DD/YYYY（12/04/2026），不认这一支就会全变「待定」 */
    var m2 = s.match(/(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
    if (m2) return m2[3] + "-" + p(+m2[1]) + "-" + p(+m2[2]);
    return "";
  }
  function shortName(n, max) {
    var s = String(n == null ? "" : n);
    return s.length > max ? s.slice(0, max) + "…" : s;
  }
  /* v1.60.589：参照池实际覆盖多少天，卡面按它写，不写死 60 */
  function poolDays() { return S.poolDays || RECENT; }
  /* v1.60.584：中位可能是 −0.004 这种值，直接 toFixed 会印出「-0.0%」——不到 0.05 个百分点一律归零显示 */
  function pct(v) {
    if (!isNum(v)) return "—";
    if (Math.abs(v) < 0.05) v = 0;
    return (v > 0 ? "+" : "") + v.toFixed(1) + "%";
  }
  /* 涨=红、跌=绿、零=灰：零涨幅给绿色会读成「涨了」，港美股平开是常态，要单独一档 */
  /* v1.60.580：原来返回 hot/warn/flat，撞上了全局 .warn（黄底胶囊），改独立前缀 m*，颜色改由 .ipo-real b.m* 承担 */
  function mvCls(v) { return !isNum(v) ? "" : (v > 0 ? "mhot" : (v < 0 ? "mwarn" : "mflat")); }
  function money(v, unit) {
    if (!isNum(v)) return "—";
    var a = Math.abs(v), s = a >= 1000 ? a.toFixed(0) : a.toFixed(2);
    return (v < 0 ? "−" : "+") + s + (unit ? " " + unit : "");
  }
  /* v1.60.580：金额恰为 0 时不再写「+0.00」——用户会读成「没算」，直接给「0.00 港元（持平）」 */
  function moneyFlat(v) { return !isNum(v) ? "—" : (v === 0 ? "0.00 港元" : money(v, "港元")); }
  /* v1.60.580：一行里并排两个金额时，小数位必须一致——否则「+1114 港元 / −700.00 港元」读起来像两个口径 */
  function moneyPair(a, b) {
    var big = Math.abs(a) >= 1000 || Math.abs(b) >= 1000;
    function f(v) {
      if (v === 0) return "0.00 港元";
      var s = Math.abs(v), d = big ? s.toFixed(0) : s.toFixed(2);
      return (v < 0 ? "−" : "+") + d + " 港元";
    }
    return [f(a), f(b)];
  }
  function num2(v) { return isNum(v) ? (Math.abs(v) >= 1000 ? v.toFixed(0) : v.toFixed(2)) : "—"; }
  function hint(t, bad) { var el = $("hipoHint"); if (el) { el.textContent = t || ""; el.className = "ipo-note-b" + (bad ? " bad" : ""); } }

  /* ---------------- 网络 ---------------- */
  /* v1.60.580：一条请求最多等 12s，一定给结论——超时/失败都抛出来，绝不无限「取数中」 */
  var NET_MS = 12000;
  function textGet(url) {
    return new Promise(function (res, rej) {
      var done = false, timer = null;
      function fin(ok, v) {
        if (done) return; done = true;
        if (timer) clearTimeout(timer);
        ok ? res(v) : rej(v);
      }
      timer = setTimeout(function () { fin(false, new Error("超时（" + (NET_MS / 1000) + "s 没响应）")); }, NET_MS);
      if (typeof window.__winFetch === "function") {
        try {
          window.__winFetch(url, function (t) {
            if (t && t.indexOf("__ERR__") === 0) fin(false, new Error(t.replace("__ERR__", "") || "取数失败"));
            else fin(true, t);
          });
        } catch (e) { fin(false, e); }
        return;
      }
      try {
        var x = new XMLHttpRequest(); x.open("GET", url, true); x.timeout = NET_MS;
        x.onload = function () { fin(true, x.responseText || ""); };
        x.onerror = function () { fin(false, new Error("网络失败")); };
        x.onabort = function () { fin(false, new Error("已取消")); };
        x.ontimeout = function () { fin(false, new Error("超时（" + (NET_MS / 1000) + "s 没响应）")); };
        x.send();
      } catch (e) { fin(false, e); }
    });
  }
  function parseAny(t) {
    if (typeof t !== "string") return null;
    try { return JSON.parse(t); } catch (e) {}
    var m = t.match(/\{[\s\S]*\}/); if (!m) return null;
    try { return JSON.parse(m[0]); } catch (e2) { return null; }
  }
  function stripTags(s) {
    return String(s || "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, " ")
      .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
      .replace(/\s+/g, " ").trim();
  }
  /* 只认 marker 所在的那张表：AAStocks 页面有几十张表，按 <table …> 回溯再按 </table> 截断 */
  function tableRows(html, marker) {
    if (typeof html !== "string") return [];
    var i = html.indexOf(marker); if (i < 0) return [];
    var s = html.lastIndexOf("<table", i); if (s < 0) return [];
    var e = html.indexOf("</table>", i); if (e < 0) e = html.length;
    return html.slice(s, e).split(/<tr[^>]*>/).slice(1)
      .map(function (r) { return r.split(/<\/td>/i).map(stripTags); });
  }

  /* ---------------- 港股解析 ---------------- */
  function hkOpen(html) {
    return tableRows(html, "公司名称/代号").filter(function (c) { return /\d{4,5}\.HK/.test(String(c[0] || "") + String(c[1] || "")); })
      .map(function (c) {
        var cell = String(c[0] || ""), cm = cell.match(/(\d{4,5})\.HK/);
        var rg = String(c[2] || "").replace(/\s+/g, "");
        var rm = rg.match(/(\d+(?:\.\d+)?)\s*[-–~]\s*(\d+(?:\.\d+)?)/);
        var lo = rm ? +rm[1] : NaN, hi = rm ? +rm[2] : NaN;
        return {
          mkt: "hk", st: "open", code: cm ? cm[1] : "",
          name: cell.replace(/\d{4,5}\.HK.*$/, "").replace(/今日截止招股|明日截止招股|招股中/g, "").trim(),
          ind: String(c[1] || ""), lot: numOf(c[3]), entry: numOf(c[4]),
          offerLo: lo, offerHi: hi, offer: rm ? (lo + hi) / 2 : numOf(rg), offerTxt: rg,
          close: dmy(c[5]), list: dmy(c[6]),
          over: NaN, lot1: NaN, last: NaN, chg: NaN, acc: NaN,
          soon: /今日截止/.test(cell) ? "今日截止招股" : (/明日截止/.test(cell) ? "明日截止招股" : "")
        };
      });
  }
  function hkListed(html) {
    return tableRows(html, 'class="ns2 dataTable"')
      .filter(function (c) { return /\d{4,5}\.HK/.test(String(c[1] || "")); })
      /* AAStocks 的「新股上市」表会混进衍生权证行（名字带 @ / 权证 / 牛熊），按名字剔掉；
         v1.60.580 修正：不能因为「招股价与上市价都是 N/A」就把整行丢掉——11-26 上市的
         「中旅港澳」就属于这种（累积 −32% 是真实成交），丢了等于用户看不到这只票。
         改成「有上市日就留」，价格缺就在卡上说清缺什么。 */
      .filter(function (c) {
        var cell = String(c[1] || "");
        if (/@|\(@|权证|牛熊/.test(cell)) return false;
        return !!dmy(c[2]);
      })
      .map(function (c) {
        var cell = String(c[1] || ""), cm = cell.match(/(\d{4,5})\.HK/);
        var code = cm ? cm[1] : "";
        return {
          mkt: "hk", st: "listed", code: code,
          name: cell.replace(/\d{4,5}\.HK.*$/, "").trim(),
          board: /^08/.test(code) ? "GEM" : "主板",
          list: dmy(c[2]), lot: numOf(c[3]), capTxt: String(c[4] || ""),
          offer: numOf(c[5]), listPx: numOf(c[6]), over: numOf(c[7]),
          midLots: String(c[8] || ""), lot1: numOf(c[9]), last: numOf(c[10]),
          chg: numOf(c[11]), acc: numOf(c[12]), ind: ""
        };
      });
  }

  /* v1.60.589：已上市表第 1 页只有 20 行（覆盖约 78 天），三十日窗口要 30 个交易日，
     能走完的票只剩 5 只。AAStocks 支持 ?page=n，逐页抓完按代号去重——不是把窗口放宽，
     而是把样本够的票补进来。第 2 页起失败不影响第 1 页。 */
  function listedUrl(n) { return n <= 1 ? HK_LISTED : (HK_LISTED + "?page=" + n); }
  function hkListedPages() {
    var jobs = [], i;
    for (i = 1; i <= HK_PAGES; i++) jobs.push(textGet(listedUrl(i)).then(hkListed).catch(function () { return []; }));
    return Promise.all(jobs).then(function (all) {
      var seen = {}, out = [];
      (all || []).forEach(function (rows) {
        (rows || []).forEach(function (r) {
          var k = r && r.code; if (!k || seen[k]) return; seen[k] = 1; out.push(r);
        });
      });
      out.sort(function (a, b) {
        var da = a.list || "", db = b.list || "";
        if (da !== db) return da < db ? 1 : -1;
        return a.code < b.code ? -1 : 1;
      });
      var dn = out.length ? new Date(out[0].list + "T00:00:00") : null;
      var dd = out.length ? new Date(out[out.length - 1].list + "T00:00:00") : null;
      S.poolDays = (dn && dd && dn > dd) ? Math.round((dn - dd) / 86400000) : RECENT;
      S.poolPages = (all || []).filter(function (rows) { return rows && rows.length; }).length;
      return out;
    });
  }

  /* v1.60.580：AAStocks「上市时间表」——每票一行，日期放在 td 的 data-* 里：
       <td class="first rel" data-symbol="06800" data-desp="晶存科技"
           data-appopen="2026/12/10" data-appclose="2026/12/15"
           data-fixeddate="2026/12/16" data-anndate="2026/12/17"
           data-listdate="2026/12/18" data-listlabel="2日后上市">
     这张表是「招股开始 → 截止 → 定价 → 公布 → 上市」全生命周期的权威日期源；
     07xxx 段是衍生权证/牛熊证（如 07682「中油瑞银八十二C(@EC)」），不是正股，丢掉 */
  function hkCal(html) {
    if (typeof html !== "string") return [];
    var re = /<td class="first rel"([^>]*)>/g, m, out = [];
    while ((m = re.exec(html))) {
      var a = m[1];
      var at = function (k) { var r = a.match(new RegExp("data-" + k + '="([^"]*)"')); return r ? r[1] : ""; };
      var code = at("symbol");
      if (!/^\d{4,5}$/.test(code)) continue;
      /* 07xxx 段是衍生权证/牛熊证（12-16 实测 07682 就是「中油瑞银八十二C(@EC)」），不是新股 */
      if (/^07\d{3}$/.test(code)) continue;
      if (/@|权证|牛熊/.test(at("desp"))) continue;
      out.push({
        code: code, name: at("desp").trim(),
        appOpen: dmy(at("appopen")), appClose: dmy(at("appclose")),
        fix: dmy(at("fixeddate")), ann: dmy(at("anndate")), list: dmy(at("listdate")),
        label: at("listlabel")
      });
    }
    return out;
  }
  /* v1.60.580：AAStocks「即将上市」表（company-summary）——
       公司名称/代号 | 行业 | 招股价 | 每手股数 | 入场费 | 招股截止日 | 暗盘日期 | 上市日期
     这是「已截止认购、等上市」的票唯一还给入场费的表（mainpage 里已经没有它们了），
     有入场费才能算一手金额，所以这张表是待上市预估带的成本来源 */
  function hkUpcoming(html) {
    return tableRows(html, "每手股数").filter(function (c) {
      var cell = String(c[1] || "");
      if (/@|\(@|权证|牛熊/.test(cell)) return false;
      return /\d{4,5}\.HK/.test(cell);
    }).map(function (c) {
      var cell = String(c[1] || ""), cm = cell.match(/(\d{4,5})\.HK/);
      var rg = String(c[3] || "").replace(/\s+/g, "");
      var rm = rg.match(/(\d+(?:\.\d+)?)\s*[-–~]\s*(\d+(?:\.\d+)?)/);
      var lo = rm ? +rm[1] : NaN, hi = rm ? +rm[2] : NaN;
      return {
        mkt: "hk", st: "pending", code: cm ? cm[1] : "",
        name: cell.replace(/\d{4,5}\.HK.*$/, "").trim(),
        ind: String(c[2] || ""), offerTxt: rg,
        offerLo: lo, offerHi: hi, offer: rm ? (lo + hi) / 2 : numOf(rg),
        lot: numOf(c[4]), entry: numOf(c[5]),
        close: dmy(c[6]), grey: dmy(c[7]), list: dmy(c[8]),
        over: NaN, lot1: NaN, last: NaN, chg: NaN, acc: NaN, soon: ""
      };
    });
  }

  /* v1.60.619：同一张 mainpage 里还有第二张表「即将上市新股暗盘（已截止申请）」——
       列：公司名称/代号 | 行业 | 定价 | 超额倍数 | 一手中签率 | 稳中一手 | 暗盘日期 | 上市日期。
       这张表是「待上市票」唯一给 超额倍数 与 一手中签率 的地方：有它，净期望的中签率就是真值，
       不用拿同批中位代理。表常常是空的（当前没有待暗盘票），那时返回 {} 不影响主流程。 */
  function hkGrey(html) {
    var map = {};
    tableRows(html, "超额倍数").forEach(function (c) {
      var cell = String(c[0] || ""), cm = cell.match(/(\d{4,5})\.HK/);
      if (!cm) return;                          /* 半新股表首列是日期，不是代号，跳过 */
      var over = numOf(c[3]), l1 = numOf(c[4]);
      map[cm[1]] = {
        over: isFinite(over) ? over : NaN, lot1: isFinite(l1) ? l1 : NaN,
        offer: numOf(c[2]), midLots: String(c[5] || ""), grey: dmy(c[6]), list: dmy(c[7])
      };
    });
    return map;
  }

  /* v1.60.580：港交所「申请版本」JSON → 已递表行。
     字段：a 公司名 / d 最新公告日（dd/mm/yyyy）/ ls 事件列表（nF=申請版本（第一次呈交）或（修訂版））
     / hasPhip 是否已出聆讯后资料集 / id 内部编号（用来拼披露易原文链接）。
     口径：这一档连招股价都没有，所以不给任何金额与预估；只回答「谁递了表、最近一次动作是什么」。 */
  function hkFiled(txt, board, phip) {
    var j = parseAny(txt); if (!j || !j.app || !j.app.length) return [];
    /* 港交所这份 JSON 的日期是 dd/mm/yyyy（17/10/2025），dmy() 是按美式 mm/dd 写的，不能直接套 */
    var dd = function (t) {
      var m = String(t == null ? "" : t).match(/(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})/);
      if (!m) return "";
      var pad = function (n) { return (n < 10 ? "0" : "") + n; };
      return m[3] + "-" + pad(+m[2]) + "-" + pad(+m[1]);
    };
    return j.app.map(function (r) {
      var ev = "", evDate = "", doc = "";
      var ls = r.ls || [];
      for (var i = 0; i < ls.length; i++) {
        if (ls[i].nF) {
          ev = ls[i].nF; evDate = dd(ls[i].d || r.d);
          doc = "https://www1.hkexnews.hk/app/" + (ls[i].u1 || "");
          break;
        }
      }
      return {
        mkt: "hk", st: "filed", board: board, name: String(r.a || "").trim(),
        d: dd(r.d), ev: ev, evDate: evDate, doc: doc,
        phip: !!phip || !!r.hasPhip, id: r.id
      };
    }).filter(function (r) { return r.name; });
  }

  /* v1.60.580：三张表按代号并成「招股中 / 待上市」两档（已上市那张表单独一档）。
     同代号只留一条：正在招股表 > 即将上市表；生命周期日期从上市时间表补齐。
     判档只看两个日期：招股截止日（close）与上市日（list）。
       close 已过 且 list 还没到  → 待上市（认购已截止、等挂牌）
       close 未到（含今日截止）   → 招股中
     已上市表里有的代号不再重复出现在上面两档（那边有真实首日收盘，口径更硬）。 */
  function hkMerge(o, up, cal, listed) {
    var calBy = {}, i;
    for (i = 0; i < (cal || []).length; i++) calBy[cal[i].code] = cal[i];
    var hasListed = {}, j;
    for (j = 0; j < (listed || []).length; j++) hasListed[listed[j].code] = 1;
    var today = ymd(), seen = {}, out = [];
    function enrich(r) {
      var c = calBy[r.code];
      if (c) {
        if (!r.appOpen) r.appOpen = c.appOpen;
        if (!r.fix) r.fix = c.fix;
        if (!r.ann) r.ann = c.ann;
        r.label = c.label || "";
        if (!r.list) r.list = c.list;
        if (!r.close) r.close = c.appClose;
        if (!r.name) r.name = c.name;
      }
      return r;
    }
    function push(r) {
      if (!r || !r.code || seen[r.code] || hasListed[r.code]) return;
      seen[r.code] = 1;
      enrich(r);
      out.push(r);
    }
    (o || []).forEach(push);
    (up || []).forEach(push);
    /* 只在时间表里出现、两张价格表都没有的票（招股价还没公布）：至少把「哪天上市」显示出来 */
    ((cal || [])).forEach(function (c) {
      if (seen[c.code] || hasListed[c.code]) return;
      if (!c.list || c.list < today) return;
      seen[c.code] = 1;
      out.push({
        mkt: "hk", st: "pending", code: c.code, name: c.name,
        ind: "", lot: NaN, entry: NaN, offer: NaN, offerLo: NaN, offerHi: NaN, offerTxt: "",
        close: c.appClose, list: c.list, appOpen: c.appOpen, fix: c.fix, ann: c.ann, label: c.label,
        over: NaN, lot1: NaN, last: NaN, chg: NaN, acc: NaN, soon: "", noPx: true
      });
    });
    /* v1.60.619：待上市票的「超额倍数 / 一手中签率」只能从 mainpage 的暗盘表来；
       有就覆盖（真值），没有就保留 NaN，由卡面退回同批中位代理。 */
    var grey = (o && o.grey) ? o.grey : null;
    if (grey) out.forEach(function (r) {
      var g = r.code ? grey[r.code] : null; if (!g) return;
      if (isNum(g.over) && g.over > 0) r.over = g.over;
      if (isNum(g.lot1) && g.lot1 > 0) r.lot1 = g.lot1;
      if (!isNum(r.offer) && isNum(g.offer) && g.offer > 0) r.offer = g.offer;
      if (!r.midLots && g.midLots && !/^N\/A$/i.test(g.midLots)) r.midLots = g.midLots;
      if (!r.grey && g.grey) r.grey = g.grey;
    });
    /* v1.60.619：自动补两个真值——① 最近中签率表（超额倍数 / 一手中签率）② 暗盘新闻（暗盘价）。
       只在当前为空时补，不覆盖 hkGrey 的截止后真值，更不覆盖用户手填（手填在渲染时最后套）。 */
    var allot = (up && up.allot) ? up.allot : [], byName = {};
    allot.forEach(function (a) { var k = nmKey(a.name); if (k) byName[k] = a; });
    var news = (o && o.news) ? o.news : {}, anyAllot = 0, anyDark = 0;
    out.forEach(function (r) {
      var k = nmKey(r.name), a = byName[k];
      if (a) {
        if (!isNum(r.over) && isNum(a.over) && a.over > 0) { r.over = a.over; r.overAuto = "最近中签率表"; anyAllot++; }
        if (!(isNum(r.lot1) && r.lot1 > 0) && isNum(a.lot1) && a.lot1 > 0) { r.lot1 = a.lot1; r.lot1Auto = "最近中签率表"; }
        if (!r.midLots && a.midLots) r.midLots = a.midLots;
      }
      var d = news[k];
      if (d && !(isNum(r.dark) && r.dark > 0)) { r.dark = d.px; r.darkAuto = d.kind; anyDark++; }
    });
    S.auto = { allot: allot.length, news: Object.keys(news).length, over: anyAllot, dark: anyDark };
    var open = [], pending = [];
    out.forEach(function (r) {
      var closed = r.close && r.close < today;
      var future = r.list && r.list >= today;
      if (closed && (future || !r.list)) { r.st = "pending"; pending.push(r); }
      else if (!r.close || r.close >= today) { r.st = "open"; open.push(r); }
      else { r.st = "pending"; pending.push(r); }   /* 兜底：日期缺一半也别丢票 */
    });
    return { open: open, pending: pending };
  }

  /* ---------------- 美股解析 ---------------- */
  function usRows(j) {
    var out = [], d = j && j.data; if (!d) return out;
    var up = (d.upcoming && d.upcoming.upcomingTable && d.upcoming.upcomingTable.rows) || [];
    up.forEach(function (r) {
      out.push({
        mkt: "us", st: "upcoming", sym: String(r.proposedTickerSymbol || ""), name: String(r.companyName || ""),
        exch: String(r.proposedExchange || "").replace(/\s*\/.*$/, ""), price: numOf(r.proposedSharePrice),
        priceTxt: String(r.proposedSharePrice || ""), shares: numOf(r.sharesOffered),
        dollars: numOf(r.dollarValueOfSharesOffered), date: dmy(r.expectedPriceDate),
        last: NaN, acc: NaN
      });
    });
    var pr = (d.priced && d.priced.rows) || [];
    pr.forEach(function (r) {
      out.push({
        mkt: "us", st: "priced", sym: String(r.proposedTickerSymbol || ""), name: String(r.companyName || ""),
        exch: String(r.proposedExchange || "").replace(/\s*\/.*$/, ""), price: numOf(r.proposedSharePrice),
        priceTxt: String(r.proposedSharePrice || ""), shares: numOf(r.sharesOffered),
        dollars: numOf(r.dollarValueOfSharesOffered), date: dmy(r.pricedDate),
        last: NaN, acc: NaN
      });
    });
    return out;
  }
  function quoteBatch(syms) {
    if (!syms.length) return Promise.resolve({});
    return textGet(QT + syms.map(function (s) { return "us" + s; }).join(",")).then(function (t) {
      var out = {}, re = /v_us([A-Za-z0-9.\-]+)="([^"]*)"/g, m;
      while ((m = re.exec(t || ""))) {
        var f = m[2].split("~"), px = parseFloat(f[3]);
        if (isFinite(px) && px > 0) out[m[1].toUpperCase()] = px;
      }
      return out;
    }).catch(function () { return {}; });
  }

  /* ---------------- 落盘 ---------------- */
  /* 数值字段在 JSON 里 NaN 会变 null，读回来统一还原成 NaN（不能落 0，0 会被当成有效价格） */
  var NUMKEYS = ["lot", "entry", "offer", "offerLo", "offerHi", "over", "lot1", "last", "chg", "acc", "price", "shares", "dollars", "listPx"];
  function fix(r) {
    if (!r || typeof r !== "object") return r;
    for (var i = 0; i < NUMKEYS.length; i++) {
      var k = NUMKEYS[i], v = r[k];
      if (v == null || v === "" || v === "null") r[k] = NaN;
      else if (!isNum(v)) r[k] = numOf(v);
    }
    return r;
  }
  function save() {
    try { localStorage.setItem(STORE, JSON.stringify({ ts: S.ts, open: S.open, pending: S.pending, listed: S.listed, us: S.us, filed: S.filed })); } catch (e) {}
  }
  function load() {
    if ((S.open.length || S.pending.length || S.listed.length || S.us.length) && !S.cache) return true;
    try {
      var o = JSON.parse(localStorage.getItem(STORE) || "null");
      if (!o || (!(o.open || []).length && !(o.pending || []).length && !(o.listed || []).length && !(o.us || []).length)) return false;
      S.open = (o.open || []).map(fix); S.pending = (o.pending || []).map(fix); S.listed = (o.listed || []).map(fix); S.us = (o.us || []).map(fix);
      S.filed = o.filed || [];
      S.ts = o.ts || 0; S.cache = true;
      klHydrate();
      stat(); return true;
    } catch (e) { return false; }
  }

  /* ---------------- 本地关注 ---------------- */
  function wLoad() {
    try { var o = JSON.parse(localStorage.getItem(WKEY) || "null"); S.watch = (o && typeof o === "object") ? o : {}; }
    catch (e) { S.watch = {}; }
    return S.watch;
  }
  function wSave() { try { localStorage.setItem(WKEY, JSON.stringify(S.watch)); } catch (e) {} }
  function wKey(r) { return (r.mkt === "us" ? "us:" : "hk:") + (r.code || r.sym || ""); }
  function wHas(r) { return !!(r && S.watch[wKey(r)]); }
  function wToggle(r) { var k = wKey(r); if (!k || k.length < 4) return false; if (S.watch[k]) delete S.watch[k]; else S.watch[k] = String(r.name || k); wSave(); return wHas(r); }
  function wCount() { var n = 0; for (var k in S.watch) if (S.watch[k]) n++; return n; }

  /* ---------------- 统计 ---------------- */
  function med(arr) {
    if (!arr.length) return NaN;
    var c = arr.slice().sort(function (a, b) { return a - b; });
    return c.length % 2 ? c[(c.length - 1) / 2] : (c[c.length / 2 - 1] + c[c.length / 2]) / 2;
  }
  function quant(arr, p) {
    if (!arr.length) return NaN;
    var c = arr.slice().sort(function (a, b) { return a - b; });
    if (c.length === 1) return c[0];
    var i = (c.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
    return c[lo] + (c[hi] - c[lo]) * (i - lo);
  }
  function stat() {
    var L = S.listed.filter(function (r) { return isNum(r.chg); });
    var chgs = L.map(function (r) { return r.chg; });
    var lot1 = S.listed.filter(function (r) { return isNum(r.lot1); }).map(function (r) { return r.lot1; });
    var accs = S.listed.filter(function (r) { return isNum(r.acc); }).map(function (r) { return r.acc; });
    /* v1.60.565：在招一手成本——AAStocks 已上市页不给入场费，只有「正在招股」表带，
       所以这里统计在招票的入场费：1 只直接给金额，多只给区间，回答「打这一手要备多少钱」 */
    var of = S.open.concat(S.pending).filter(function (r) { return isNum(r.entry) && r.entry > 0; }).map(function (r) { return r.entry; });
    S.stat = !L.length ? null : {
      n: L.length, med: med(chgs), mean: chgs.reduce(function (a, b) { return a + b; }, 0) / chgs.length,
      p10: quant(chgs, 0.1), p90: quant(chgs, 0.9),
      min: Math.min.apply(null, chgs), max: Math.max.apply(null, chgs),
      broken: chgs.filter(function (x) { return x < 0; }).length,
      flat: chgs.filter(function (x) { return x === 0; }).length,
      up: chgs.filter(function (x) { return x > 0; }).length,
      /* v1.60.564：把「打平或亏损占比」与「上涨时中位」提到统计卡，中位 0 时也有可读结论 */
      down: chgs.filter(function (x) { return x <= 0; }).length,
      /* v1.60.591：入场费只含买入端费用；卖出还要佣金+平台费，按 0.5 个点折算，
         所以「涨了但没涨够 0.5%」实际仍是亏——单列一档，别混进「上涨」 */
      netUp: chgs.filter(function (x) { return x >= NET_FEE; }).length,
      netLoss: chgs.filter(function (x) { return x < NET_FEE; }).length,
      upMed: med(chgs.filter(function (x) { return x > 0; })),
      lot1Med: med(lot1), lot1N: lot1.length, accMed: med(accs), accN: accs.length,
      feeMed: med(of), feeN: of.length,
      feeMin: of.length ? Math.min.apply(null, of) : NaN,
      feeMax: of.length ? Math.max.apply(null, of) : NaN,
      from: L.length ? String(L[L.length - 1].list || "") : "",
      to: L.length ? String(L[0].list || "") : ""
    };
    var U = S.us.filter(function (r) { return isNum(r.acc); }).map(function (r) { return r.acc; });
    if (S.stat) S.stat.us = { n: U.length, med: med(U), up: U.filter(function (x) { return x > 0; }).length, down: U.filter(function (x) { return x < 0; }).length };
  }

  /* ---------------- 预计一手盈利（港股）----------------
     一手成本 = AAStocks 的「入场费」（含佣金与征费，是真实一手金额）
     预计盈利 = 入场费 × 同板块（GEM / 主板，不足退全样本）近 60 天已上市首日表现分位
     v1.60.562：中位落在 0（平开/破发占一半）时，主数字改用 10% 截尾均值——中位 0 折算出的
     「+0.00 港元」读起来像算错，其实结论是「打新期望打平」，把这个结论写成文字，别只留一个 0。 */
  function estBase(r) {
    var ok = S.listed.filter(function (x) { return isNum(x.chg); });
    var tiers = [
      { label: "港股·" + (r.board || "主板"), arr: ok.filter(function (x) { return x.board === (r.board || "主板"); }) },
      { label: "全部港股样本", arr: ok }
    ];
    for (var i = 0; i < tiers.length; i++) if (tiers[i].arr.length >= EST_MIN) return tiers[i];
    return null;
  }
  /* 10% 截尾均值：双边各剔掉 round(n*0.1) 只，削掉 1 只暴涨票对均值的绑架；剩下不足 3 只就不截 */
  /* v1.60.619：同档样本常常只有 4–20 只，10% 截尾削不动单只暴涨票（走查里 300–1000 倍档
     被一只 +1300% 拉高 19 点）。同档专用 20% 双边截尾：56 只走查里总偏差从 +4.35 点降到 +2.59 点。 */
  function tmean2(arr) {
    if (!arr.length) return NaN;
    var c = arr.slice().sort(function (a, b) { return a - b; });
    var t = Math.max(1, Math.round(c.length * 0.2));
    var core = (c.length - 2 * t >= 3) ? c.slice(t, c.length - t) : c;
    var s = 0; for (var i = 0; i < core.length; i++) s += core[i];
    return s / core.length;
  }
  function tmean(arr) {
    if (!arr.length) return NaN;
    var c = arr.slice().sort(function (a, b) { return a - b; });
    var t = Math.max(1, Math.round(c.length * 0.1));
    var core = (c.length - 2 * t >= 3) ? c.slice(t, c.length - t) : c;
    var s = 0; for (var i = 0; i < core.length; i++) s += core[i];
    return s / core.length;
  }
  function estOf(r) {
    if (!r || (r.st !== "open" && r.st !== "pending" && r.st !== "listed")) return null;
    /* v1.60.582：已上市卡也走同一公式——一手成本先取「入场费」，没有再按 发行价 × 每手股数 折 */
    var cost = isNum(r.entry) && r.entry > 0 ? r.entry : NaN;
    if (!isNum(cost)) { var fc = oneCost(r); if (isNum(fc) && fc > 0) cost = fc; }
    if (!isNum(cost) && isNum(r.lot) && isNum(r.offer)) cost = r.lot * r.offer;
    /* v1.60.599：一手成本还没出（AAStocks 时间表只有上市日，既没入场费也没招股价）时，
       不再整块不出预估——涨幅分布本身不依赖成本，照样给；金额那几行留「待定价」。
       原来这里直接 return null，待上市卡就只剩一句「还没定价」，等于把能说的信息一起扔了。 */
    var hasCost = isNum(cost) && cost > 0;
    var base = estBase(r); if (!base) return null;
    /* v1.60.584：已上市卡算「同批平均」时剔除本票——结果已经出来了，再把自己放进参照池，
       就是把答案掺进基线。样本不够（<EST_MIN）才退回含本票的口径。 */
    var pool = base.arr, selfOut = false;
    if (r.st === "listed") {
      var loo = pool.filter(function (x) { return x.code !== r.code; });
      if (loo.length >= EST_MIN) { pool = loo; selfOut = true; }
    }
    var arr = pool.map(function (x) { return x.chg; });
    var m = med(arr), lo = quant(arr, 0.1), hi = quant(arr, 0.9);
    var mean = arr.reduce(function (a, b) { return a + b; }, 0) / arr.length;
    var tm = tmean(arr);
    var one = function (p) { return hasCost ? cost * p / 100 : NaN; };
    var broken = pool.filter(function (x) { return x.chg < 0; }).length;
    var flat = pool.filter(function (x) { return x.chg === 0; }).length;
    var up = pool.filter(function (x) { return x.chg > 0; }).length;
    /* 中位绝对值 <1% 就当「中心已被平开/破发占满」，主数字改截尾均值；否则沿用中位 */
    var mode = Math.abs(m) >= 1 ? "med" : "trim";
    var main = mode === "med" ? m : tm;
    /* v1.60.619：历史走查结论——「超额倍数」是唯一稳定的分档信号：
       同档截尾均值（n≥3）在 56 只走查里预测均 28.87% vs 实际 28.90%（偏差 −0.03 点），
       而旧口径（中位/截尾自动切换）偏差 −5.40 点、误差最大的 8 只全是热票被低估。
       有同档就先用同档，样本不足 3 只才退回旧主口径。 */
    var tgr = overTier(r.over), tarr = [], tN = 0, tierMain = NaN;
    if (tgr) {
      for (var ti = 0; ti < pool.length; ti++) {
        var to = overTier(pool[ti].over);
        if (to && to.i === tgr.i) tarr.push(pool[ti].chg);
      }
      tN = tarr.length;
      if (tN >= EST_MIN) tierMain = tmean2(tarr);
    }
    var useTier = isNum(tierMain);
    var mainRaw = main, modeRaw = mode;
    /* v1.60.619：同档值单独带出（tierP），不改写 mainP——「同批平均」这条对照仍按全样本旧口径，
       分档只接管「预估收益 / 净期望」的 S，避免把两种语义混成一个数。 */
    var mainSrc = useTier ? ("同档截尾均值 · " + tgr.label + "（n=" + tN + "）") : (mode === "med" ? "中位" : "10% 截尾均值");
    var sp = arr.filter(function (x) { return x > 0; });
    return {
      cost: hasCost ? cost : NaN, noCost: !hasCost,
      bucket: base.label, n: arr.length, selfOut: selfOut, med: m, loP: lo, hiP: hi,
      mid: one(main), loV: one(lo), hiV: one(hi), meanP: mean, meanV: one(mean),
      /* v1.60.594：卖出端再扣 NET_FEE 个点之后真正到手的钱。主数字仍是毛（区间、破发计数都是毛口径），
         净值只作并列一行，避免读者把「期望 171」当成这只票的预估。 */
      netMid: one(main - NET_FEE), netLoV: one(lo - NET_FEE), netHiV: one(hi - NET_FEE),
      feeV: hasCost ? cost * NET_FEE / 100 : NaN,
      trimP: tm, trimV: one(tm), mode: mode, mainP: main, mainRaw: mainRaw, modeRaw: modeRaw,
      mainSrc: mainSrc, tierN: tN, tierP: useTier ? tierMain : NaN,
      broken: broken, flat: flat, up: up, downP: (broken + flat) / arr.length,
      upMed: sp.length ? med(sp) : NaN,
      netFee: NET_FEE,
      netUp: pool.filter(function (x) { return x.chg >= NET_FEE; }).length,
      netLoss: pool.filter(function (x) { return x.chg < NET_FEE; }).length,
      lot1: S.stat && isNum(S.stat.lot1Med) ? S.stat.lot1Med : NaN
    };
  }
  /* ---------------- v1.60.602：上市前预估 ----------------
     用户要的是「这只票上市前的预估收益」，不是「今天能看到的同批平均」。区别在样本边界：
     v1.60.601 的池子是当下的 S.listed，里面混着上市日比本票更晚的票——对本票而言那是后来的结果，
     等于拿答案倒推预测。这一版按每只票自己的上市日切：只取 list 早于本票的同板块票（不足退全港股），
     截止日写成本票上市日前一天；再按本票「超额倍数」所在档给一段同类分布——同一档的票
     才是它上市前真正可比的参照。 */
  var OVER_TIERS = [
    { lo: 0, hi: 5, label: "<5 倍" },
    { lo: 5, hi: 30, label: "5–30 倍" },
    { lo: 30, hi: 100, label: "30–100 倍" },
    { lo: 100, hi: 300, label: "100–300 倍" },
    { lo: 300, hi: 1000, label: "300–1000 倍" },
    { lo: 1000, hi: Infinity, label: "≥1000 倍" }
  ];
  function overTier(o) {
    if (!isNum(o) || o < 0) return null;
    for (var i = 0; i < OVER_TIERS.length; i++) if (o >= OVER_TIERS[i].lo && o < OVER_TIERS[i].hi) return { i: i, label: OVER_TIERS[i].label };
    return null;
  }
  function prevDay(d) {
    if (!d) return "";
    var t = new Date(d + "T00:00:00"); if (isNaN(+t)) return "";
    t.setDate(t.getDate() - 1);
    var m = t.getMonth() + 1, dd = t.getDate();
    return t.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (dd < 10 ? "0" : "") + dd;
  }
  /* 上市前能看到的样本：上市日严格早于本票（同一天挂牌的兄弟票当时也没结果），同板块优先 */
  function prePool(r) {
    var same = [], all = [], i, x;
    for (i = 0; i < S.listed.length; i++) {
      x = S.listed[i];
      if (!x || x.code === r.code || x.mkt !== "hk" || !isNum(x.chg)) continue;
      if (!x.list || !r.list || String(x.list) >= String(r.list)) continue;
      all.push(x);
      if (x.board === (r.board || "主板")) same.push(x);
    }
    if (same.length >= EST_MIN) return { rows: same, label: "港股·" + (r.board || "主板"), sameBoard: true };
    return { rows: all, label: all.length ? "全部港股样本" : "", sameBoard: false };
  }
  function preOf(r) {
    if (!r || r.st !== "listed" || r.mkt === "us") return null;
    var base = prePool(r); if (!base.rows.length) return null;
    var arr = base.rows.map(function (x) { return x.chg; });
    var m = med(arr), tm = tmean(arr);
    var mode = Math.abs(m) >= 1 ? "med" : "trim";
    var main = mode === "med" ? m : tm;
    var lo = quant(arr, 0.1), hi = quant(arr, 0.9);
    var e = estOf(r);
    var cost = e && isNum(e.cost) && e.cost > 0 ? e.cost : NaN;
    var one = function (p) { return isNum(cost) ? cost * p / 100 : NaN; };
    var t = overTier(r.over), ts = null;
    if (t) {
      var ta = [], k, y;
      for (k = 0; k < base.rows.length; k++) {
        y = base.rows[k];
        var oy = overTier(y.over);
        if (oy && oy.i === t.i) ta.push(y.chg);
      }
      if (ta.length) ts = {
        label: t.label, n: ta.length, med: med(ta), mean: tmean2(ta), loP: quant(ta, 0.1), hiP: quant(ta, 0.9),
        up: ta.filter(function (v) { return v > 0; }).length,
        flat: ta.filter(function (v) { return v === 0; }).length,
        brk: ta.filter(function (v) { return v < 0; }).length,
        mid: one(tmean2(ta)), medV: one(med(ta)), loV: one(quant(ta, 0.1)), hiV: one(quant(ta, 0.9))
      };
    }
    /* v1.60.619：同档样本够时，上市前预估也改用同档截尾均值（与 estOf 同一口径） */
    var tierUse = !!(ts && ts.n >= EST_MIN && isNum(ts.mean));
    var mainRaw = main;
    if (tierUse) main = ts.mean;
    return {
      n: base.rows.length, bucket: base.label, sameBoard: base.sameBoard, cut: prevDay(r.list),
      med: m, trimP: tm, mode: mode, mainP: main, mainRaw: mainRaw,
      mainSrc: tierUse ? ("同档截尾均值 · " + ts.label + "（n=" + ts.n + "）") : (mode === "med" ? "中位" : "10% 截尾均值"),
      loP: lo, hiP: hi,
      up: arr.filter(function (v) { return v > 0; }).length,
      flat: arr.filter(function (v) { return v === 0; }).length,
      brk: arr.filter(function (v) { return v < 0; }).length,
      netLoss: arr.filter(function (v) { return v < NET_FEE; }).length,
      cost: cost, noCost: !isNum(cost),
      mid: one(main), loV: one(lo), hiV: one(hi),
      feeV: one(NET_FEE), netMid: one(main - NET_FEE), netLoV: one(lo - NET_FEE), netHiV: one(hi - NET_FEE),
      tier: ts, over: r.over
    };
  }

  /* ---------------- v1.60.619：香港打新「净期望」（用户口径） ----------------
     预估收益 = 中签率 × 价差 × 每手股数 × 手数 − 成本；四个量各有着落，缺一个就整条不给：
       p  一手中签率：有配售结果（lot1）直接用真实值；否则按 超额倍数 + 回拨档 推算
          回拨档：<15 倍 20% / 15–50 倍 30% / 50–100 倍 40% / ≥100 倍 50%；无强制回拨（机制 B）公售锁 10%
          份额口径 pShare = 回拨比例 ÷（超额倍数 × 10%）；回拨型票一手有优先分配，×1.3 后封顶 100%
       S  卖出价：有暗盘价（r.dark）用暗盘；否则 发行价 ×（1 + 同批真实首日分布主口径）
       C  成本：认购端（手续费 + 孖展利息，现金一手记 0）+ 卖出端 NET_FEE 个点（佣金 / 征费 / 印花合计）
     两个派生量：
       保本涨幅 g* = C ÷（P × Q），令净收益归零所需的涨幅（用户口径的「盈亏平衡点」）
       占用回报 R = E ÷（冻结资金 + 成本）× 365 ÷ 冻结天数（冻结天数 = 招股截止 → 上市） */
  var CLAW_TIERS = [
    { lo: 0, hi: 15, cb: 0.20 }, { lo: 15, hi: 50, cb: 0.30 },
    { lo: 50, hi: 100, cb: 0.40 }, { lo: 100, hi: Infinity, cb: 0.50 }
  ];
  var PRIO_BOOST = 1.3;      /* 回拨型票「一手优先分配」的加成，经验值，卡面标为估算 */
  var FREEZE_DEF = 6;        /* 招股截止 → 上市 的默认冻结天数（日期缺一个时用） */
  function clawOf(over) {
    if (!isNum(over) || over <= 0) return null;
    for (var i = 0; i < CLAW_TIERS.length; i++) if (over >= CLAW_TIERS[i].lo && over < CLAW_TIERS[i].hi) return CLAW_TIERS[i];
    return null;
  }
  /* ---------------- v1.60.619：超额倍数 / 暗盘价 手填真值 ----------------
     为什么必须手填：AAStocks 招股中表的「超额倍数」是空的（要到截止后进「即将上市暗盘」表才有），
     暗盘价更是只有 12-28 16:15 之后才有。这两个量恰好是净期望里 p 与 S 的唯一真值来源，
     取不到就只能走代理。所以给一个本机输入：填了立刻按真值重算，清空就退回代理。 */
  var OVR_KEY = "ipo_ovr_v1";
  function ovrAll() {
    try { var o = JSON.parse(localStorage.getItem(OVR_KEY) || "{}"); return (o && typeof o === "object") ? o : {}; }
    catch (e) { return {}; }
  }
  function ovrGet(code) {
    if (!code) return null;
    var a = ovrAll(), o = a[code];
    return (o && typeof o === "object") ? o : null;
  }
  function ovrSet(code, patch) {
    if (!code) return;
    var a = ovrAll(), o = a[code] || {}, k;
    for (k in patch) {
      if (isNum(patch[k]) && patch[k] > 0) o[k] = patch[k]; else delete o[k];
    }
    if (Object.keys(o).length) a[code] = o; else delete a[code];
    try { localStorage.setItem(OVR_KEY, JSON.stringify(a)); } catch (e) {}
  }
  /* 不改原对象：清空之后要能干净地退回代理值 */
  function ovrApply(r) {
    var o = ovrGet(r.code || r.sym || "");
    if (!o) return r;
    var c = {}, k;
    for (k in r) c[k] = r[k];
    if (isNum(o.over) && o.over > 0) { c.over = o.over; c.overOvr = true; }
    if (isNum(o.dark) && o.dark > 0) { c.dark = o.dark; c.darkOvr = true; }
    return c;
  }
  /* ---------------- v1.60.619：超额倍数 / 暗盘价 自动拉取 ----------------
     两个真值各有公开来源，不必只靠手填：
       超额倍数 ①「即将上市新股暗盘」表（mainpage，截止后才有，hkGrey 已解析）
                ②「最近新股中签率」表（upcoming 页 tblAllotmentResult，按公司名给 超额倍数 / 一手中签率）
       暗盘价   AAStocks 新股新闻标题：「《新股》晶存科技暗盘开报250元 高上市价14.7%」/「暗盘收报274元」
                 同一条新闻里就有公司名与价格，收报优先于开报（收报更接近首日情绪）
     匹配一律按公司名归一去空格/后缀，不做代码猜测；名字对不上就不套用。 */
  function nmKey(t) {
    return String(t == null ? "" : t).replace(/<[^>]+>/g, "").replace(/\s+/g, "")
      .replace(/[（(].*?[)）]/g, "").replace(/[·・\-–—]/g, "").replace(/科技有限公司|有限公司|集團|集团/g, "").toUpperCase();
  }
  /* upcoming 页「最近新股中签率」：<table id="tblAllotmentResult"> 公司名称 / 超额倍数 / 一手中签率 / 稳中一手 */
  function hkAllot(html) {
    var out = [], seg = String(html || "");
    /* 页面里同名字符串先出现在 <style> 选择器里，必须按 id 属性定位正文 */
    var i = seg.indexOf('id="tblAllotmentResult"');
    if (i < 0) i = seg.indexOf("id='tblAllotmentResult'");
    if (i < 0) i = seg.lastIndexOf("tblAllotmentResult");
    if (i < 0) return out;
    var sub = seg.slice(i, i + 4000);
    var end = sub.search(/<\/tbody>/i);
    if (end > 0) sub = sub.slice(0, end);      /* v1.60.619：切在 tbody 结束，别把「同期新股」表当成本表读（曾把 2026 当成瑶芯的超额倍数） */
    var rows = sub.split(/<tr[^>]*>/i).slice(1);
    rows.forEach(function (tr) {
      var tds = tr.split(/<td[^>]*>/i).slice(1);
      var cells = tds.map(function (td) { return String(td.split(/<\/td>/i)[0] || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim(); });
      if (cells.length < 3) return;
      var over = numOf(cells[1]), l1 = numOf(cells[2]);
      if (!cells[0] || !isNum(over) || over <= 0 || over > 100000) return;
      if (!/%/.test(cells[2] || "")) return;            /* 一手中签率必须是百分比，否则不是这张表 */
      out.push({ name: cells[0], over: over, lot1: isNum(l1) ? l1 : NaN, midLots: cells[3] || "" });
    });
    return out;
  }
  /* mainpage 新股新闻标题 → 暗盘价。只认「暗盘开报 / 暗盘收报 / 暗盘价 X 元」，收报优先。 */
  function hkDarkNews(html) {
    var map = {}, seg = String(html || "");
    var re = /《新股》([^<>]{2,24}?)(暗盘开报|暗盘收报|暗盘价)(\d+(?:\.\d+)?)元/g, m;
    while ((m = re.exec(seg))) {
      var k = nmKey(m[1]), px = +m[3];
      if (!k || !isFinite(px) || px <= 0) continue;
      var kind = m[2] === "暗盘收报" ? "收报" : (m[2] === "暗盘开报" ? "开报" : "暗盘价");
      var old = map[k];
      if (!old || (old.kind !== "收报" && kind === "收报")) map[k] = { name: m[1], px: px, kind: kind };
    }
    return map;
  }

  function ovrHtml(r) {
    if (r.mkt === "us") return "";
    if (r.st !== "open" && r.st !== "pending") return "";
    var code = r.code || "";
    if (!code) return "";
    var over = isNum(r.over) && r.over > 0 ? r.over : NaN;
    var dark = isNum(r.dark) && r.dark > 0 ? r.dark : NaN;
    return '<div class="ipo-ovr"><u>填真值（超购倍数截止后才准、暗盘价 16:15 后才有；填了立刻重算）</u>' +
      '<label>超额倍数<input type="number" inputmode="decimal" step="0.01" min="0" data-ovr-code="' + esc(code) +
      '" data-ovr-f="over" value="' + (isNum(over) ? over : "") + '" placeholder="如 16.28"></label>' +
      '<label>暗盘价<input type="number" inputmode="decimal" step="0.01" min="0" data-ovr-code="' + esc(code) +
      '" data-ovr-f="dark" value="' + (isNum(dark) ? dark : "") + '" placeholder="如 10.60"></label>' +
      '<i>' + (isNum(r.over) && r.overAuto ? '超购已自动（' + esc(r.overAuto) + '）· ' : (isNum(r.over) && r.overOvr ? '超购为手填 · ' : '超购暂缺（自动没取到，可手填）· ')) +
        (isNum(r.dark) && r.darkOvr ? '暗盘价为手填' : (isNum(r.dark) && r.darkAuto ? '暗盘价已自动（' + esc(r.darkAuto) + '）' : '暗盘价暂无（暗盘当晚才出，可手填）')) +
        '；只存本机，清空即恢复代理</i></div>';
  }
  /* 输入改动 → 存 → 整块重绘（document 级委托，只装一次；用 change 不用 input，避免边打字边重绘丢焦点） */
  if (!window.__ipoOvrBound) {
    window.__ipoOvrBound = true;
    document.addEventListener("change", function (ev) {
      var t = ev.target;
      if (!t || !t.getAttribute) return;
      var code = t.getAttribute("data-ovr-code"), f = t.getAttribute("data-ovr-f");
      if (!code || !f) return;
      var v = parseFloat(t.value);
      var patch = {};
      patch[f] = isNum(v) && v > 0 ? v : null;
      ovrSet(code, patch);
      try { paint(); } catch (e) {}
    }, true);
  }

  function p1Of(r) {
    /* 1) 有配售结果就是一手中签率的真值，不再推算 */
    if (isNum(r.lot1) && r.lot1 > 0) return { v: r.lot1, src: "配售结果（真实）", est: false };
    var over = r.over;
    /* 2) 没有超额倍数（待上市票常常只有上市日）：退回同批一手中签率中位做代理，并标明是代理 */
    if (!isNum(over) || over <= 0) {
      if (S.stat && isNum(S.stat.lot1Med)) return { v: S.stat.lot1Med, src: "同批一手中签率中位（代理）", est: true, proxy: true };
      return null;
    }
    var t = clawOf(over);
    var noClaw = !!r.noClaw;                          /* 机制 B / 无强制回拨：公售锁 10%，靠股份分配不靠回拨放量 */
    var cb = noClaw ? 0.10 : (t ? t.cb : 0.20);
    var share = cb / (over * 0.10);                   /* 份额口径：回拨后公售份额 ÷ 申购总份额 = cb ÷ 超购 */
    var v = Math.min(100, share * (noClaw ? 1 : PRIO_BOOST) * 100);
    return {
      v: v, share: share * 100, cb: cb, noClaw: noClaw, tier: t ? (t.cb * 100).toFixed(0) + "%" : "—", est: true, proxy: false,
      src: (r.overOvr ? "手填超购 " + over.toFixed(2) + " 倍" : (r.overAuto ? "AAStocks 超购 " + over.toFixed(2) + " 倍" : ((noClaw ? "不回拨（公售锁 10%）" : "回拨 " + cb * 100 + "%") + " ÷ 超购 " + over.toFixed(2) + " 倍")))
    };
  }
  function freezeDays(r) {
    if (!r.close || !r.list) return NaN;
    var a = new Date(r.close + "T00:00:00"), b = new Date(r.list + "T00:00:00");
    if (isNaN(+a) || isNaN(+b)) return NaN;
    var d = Math.round((b - a) / 86400000);
    return d > 0 && d < 40 ? d : NaN;
  }
  /* 核心算式（一手、n=1）：p 为百分数，P/S 为每股价，Q 为每手股数 */
  function netCalc(P, Q, pPct, S0, subFee, feePct) {
    var f = (isNum(feePct) ? feePct : NET_FEE) / 100, p = pPct / 100;
    var spread = (S0 - P) * Q;                        /* 毛价差 =（卖出 − 发行）× 每手股数 */
    var sellFee = S0 * Q * f;                         /* 卖出端费用（只在中签并卖出时发生） */
    var E = p * (spread - sellFee) - (subFee || 0);   /* 净期望：中签率 × 净价差 − 认购成本 */
    /* 保本涨幅：令 E=0 解 g：p × P×Q × [(1+g) − 1 − f(1+g)] = 认购成本 */
    var be = p > 0 ? (((subFee || 0) / (p * P * Q) + f) / (1 - f)) : NaN;
    return { spread: spread, sellFee: sellFee, E: E, bePct: be * 100, beV: P * Q * be, p: pPct, f: f };
  }
  function expectOf(r) {
    if (!r || (r.st !== "open" && r.st !== "pending")) return null;
    var P = isNum(r.offer) && r.offer > 0 ? r.offer : NaN;
    var Q = isNum(r.lot) && r.lot > 0 ? r.lot : NaN;
    if (!isNum(P) || !isNum(Q)) return null;
    var pp = p1Of(r); if (!pp) return null;
    var e = estOf(r);
    /* v1.60.619：有超额倍数且同档 ≥3 只时，S 用同档 20% 截尾均值（走查里校准最好的一档规则） */
    var g = (e && isNum(e.tierP)) ? e.tierP : ((e && isNum(e.mainP)) ? e.mainP : NaN);
    var dark = isNum(r.dark) && r.dark > 0 ? r.dark : NaN;
    var sell = isNum(dark) ? dark : (isNum(g) ? P * (1 + g / 100) : NaN);
    if (!isNum(sell)) return null;
    var subFee = isNum(r.subFee) ? r.subFee : 0;
    var c = netCalc(P, Q, pp.v, sell, subFee, NET_FEE);
    var cap = oneCost(r); if (!isNum(cap) || cap <= 0) cap = P * Q;
    var days = isNum(freezeDays(r)) ? freezeDays(r) : FREEZE_DEF;
    var R = isNum(c.E) ? c.E / (cap + subFee) * 365 / days : NaN;
    return {
      P: P, Q: Q, p: pp.v, pSrc: pp.src, pEst: pp.est, pShare: pp.share, noClaw: pp.noClaw,
      S: sell, dark: isNum(dark), g: g, subFee: subFee, cap: cap, days: days, R: R,
      mainSrc: (e && isNum(e.tierP)) ? e.mainSrc : ((e && e.mode === "trim") ? "10% 截尾均值" : "中位"), tierN: e ? e.tierN : 0, tierP: e ? e.tierP : NaN,
      spread: c.spread, sellFee: c.sellFee, E: c.E, bePct: c.bePct, beV: c.beV, feePct: NET_FEE,
      over: r.over
    };
  }
  /* v1.60.619：同批毛口径不再单独成带（一张卡只允许一个收益带），压成净期望带里的一条对照行；
     它保留「同批平均折一手」的原值与破发计数，方便和净期望对照，但字号与颜色都降为说明级。 */
  function estCompactHtml(r) {
    var e = estOf(r);
    if (!e || !isNum(e.mainP)) return "";
    return '<small class="ipo-x-net ipo-x-cmp ipo-est-rng">对照：同批毛口径 <b>' + money(e.mid, "港元") + '</b>' +
      '（按 ' + e.mainP.toFixed(1) + '% 折一手成本）· 主口径 同批平均（旧口径）' + ' ' + pct(e.mainP) + '（全样本中位 ' + pct(e.med) + '）' +
      ' · 打平或亏损 ' + (e.broken + e.flat) + '/' + e.n + '（' + Math.round(e.downP * 100) + '%）' +
      ' · 破发 ' + e.broken + '/' + e.n + ' · 区间 ' + money(e.loV, "港元") + ' ~ ' + money(e.hiV, "港元") +
      ' · 一手成本 ' + num2(e.cost) + ' 港元；未乘中签率、未扣成本，所以要看上面的净期望</small>';
  }
  /* v1.60.619：历史走查——用「本票上市前能看到的样本」逐只回放预估，再和真实首日对照。
     全部用 S.listed 的真值（chg/over/list），不构造样本；口径与卡片当前一致（同档截尾均值优先）。 */
  function walkStats() {
    if (S.walk) return S.walk;
    var rows = (S.listed || []).filter(function (x) {
      return x && isNum(x.chg) && x.list && x.mkt === "hk" && x.over != null;
    }).sort(function (a, b) { return String(a.list) < String(b.list) ? -1 : 1; });
    if (rows.length < 8) return null;
    var n = 0, sp = 0, sa = 0, ae = 0, hit = 0, outs = [];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i], same = [], all = [], j, x;
      for (j = 0; j < rows.length; j++) {
        x = rows[j];
        if (j === i || String(x.list) >= String(r.list) || !isNum(x.chg)) continue;
        all.push(x); if (x.board === r.board) same.push(x);
      }
      var pool = same.length >= EST_MIN ? same : all;
      if (!pool.length) continue;
      var arr = pool.map(function (y) { return y.chg; });
      var t = overTier(r.over), ta = [], pred;
      if (t) for (j = 0; j < pool.length; j++) { var oy = overTier(pool[j].over); if (oy && oy.i === t.i) ta.push(pool[j].chg); }
      pred = (t && ta.length >= EST_MIN) ? tmean2(ta) : (Math.abs(med(arr)) >= 1 ? med(arr) : tmean(arr));
      n++; sp += pred; sa += r.chg; ae += Math.abs(pred - r.chg);
      hit += ((pred > 0.5) === (r.chg > 0.5)) ? 1 : 0;
      outs.push({ code: r.code, pred: pred, act: r.chg });
    }
    if (n < 8) return null;
    S.walk = { n: n, predP: sp / n, actP: sa / n, mae: ae / n, hit: hit / n, rows: outs };
    return S.walk;
  }
  function walkHtml() {
    var w = walkStats();
    if (!w) return "";
    var bias = w.predP - w.actP;
    return '<div class="ipo-est-flags ipo-x-walk">历史走查 <b>' + w.n + ' 只</b>（每只只用它上市前已出首日的样本回放预估）：' +
      '预估均 <b>' + w.predP.toFixed(1) + '%</b> vs 实际均 <b>' + w.actP.toFixed(1) + '%</b>（偏差 ' + (bias >= 0 ? "+" : "−") + Math.abs(bias).toFixed(1) + ' 点）· ' +
      '单票平均误差 ' + w.mae.toFixed(0) + ' 点 · 方向命中 ' + Math.round(w.hit * 100) + '%' +
      '。结论：<b>期望层面可用，单票方向别信</b>（热票尾部厚，个别误差可达上百点）</div>';
  }
  function expectHtml(r) {
    var x = expectOf(r); if (!x) return "";
    return '<div class="ipo-est est-band ipo-x">' +
      '<div class="eb-main"><u>预估净收益 · 期望（一手）</u>' +
      '<i class="ipo-est-ref">中签率 × 价差 × 每手股数 − 成本；中不到就是 0</i>' +
      '<b class="ipo-est-mid ' + mvCls(x.E) + '">' + (Math.abs(x.E) < 0.005 ? "0.00 港元（打平）" : money(x.E, "港元")) + '</b>' +
      '<small class="ipo-x-f">E = ' + x.p.toFixed(1) + '% × [(' + num2(x.S) + ' − ' + num2(x.P) + ') 港元 × ' + x.Q.toFixed(0) +
        ' 股 − 卖出费 ' + num2(x.sellFee) + '] − 认购费 ' + num2(x.subFee) + '<em class="ipo-x-rs"> = ' + money(x.E, "港元") + '</em></small>' +
      '<small class="ipo-x-f ipo-x-sub">毛价差 ' + money(x.spread, "港元") + '（按 ' + pct(x.g) + ' 涨幅）× 中签 ' + x.p.toFixed(1) +
        '% = 期望毛收益 ' + money(x.p / 100 * x.spread, "港元") + '；未中签这一手是 0，不是负</small>' +
      '<small class="eb-net">保本涨幅 <b>' + (isNum(x.bePct) ? x.bePct.toFixed(2) + '%' : "—") + '</b>（约 ' + num2(x.beV) +
        ' 港元 / 手）· 冻结 ' + x.days + ' 天 · 占用回报 <b class="' + mvCls(x.R) + '">' + (isNum(x.R) ? (x.R > 0 ? "+" : "") + (x.R * 100).toFixed(1) + "%/年" : "—") + '</b></small>' +
      '<span class="ipo-est-mode">卖出价：' + (x.dark ? ('暗盘' + (r.darkOvr ? '（手填）' : (r.darkAuto ? '（' + r.darkAuto + '）' : '')) + ' ' + num2(x.S)) : '发行价×(1+涨幅主口径 ' + pct(x.g) + ')') +
        '；中签率：' + esc(x.pSrc) + (x.pEst ? "（估算）" : "") +
        (x.dark ? '' : '；涨幅主口径：' + esc(x.mainSrc || '同批分布')) + '</span></div>' +
      '<div class="eb-side"><div><u>一手中签率</u><b>' + x.p.toFixed(1) + "%</b></div>" +
      '<div><u>超额倍数</u><b>' + (isNum(x.over) ? x.over.toFixed(2) + ' 倍' : '—') + '</b></div></div>' +
      '<div class="ipo-est-flags">占用 ' + num2(x.cap) + ' 港元 · 卖出端 ' + x.feePct + ' 个点（佣金+征费+印花）· 利息按 0（现金一手）计' +
        '；孖展时利息 = 冻结资金 × 年利率 × ' + x.days + '/365，另从净期望里减</div>' +
      (function () { var jd = judgeOf(r, x.g, x.over);
        return jd ? '<div class="ipo-est-flags">判断线 <b>' + jd.tag + '</b>——' + jd.why +
          '（涨幅取' + (isNum(r.dark) ? '暗盘价' : '涨幅主口径代理') + '，暗盘出来后重算）</div>' : ''; })() +
      ovrHtml(r) + estCompactHtml(r) + walkHtml() +
      '<div class="ipo-est-formula">公式　E(净) = p(中签率) × (S(卖出价) − P(发行价)) × Q(每手股数) × n(手数) − C(利息 + 手续费 + 卖出费)<br>' +
      'R(占用) = E ÷ (冻结资金 + 成本) × 365 ÷ 冻结天数；盈亏平衡涨幅 = C ÷ (P × Q)<br>' +
      'p 有配售结果用真值，否则按「回拨比例 ÷（超额倍数 × 10%）」估份额口径，回拨型一手 ×1.3；S 有暗盘用暗盘，否则用同批/同档真实首日分布的主口径<br>' +
      '<b>超额倍数只决定中签率，不预测涨幅</b>；卖出价不用首日最高价（流动性只在开盘十几分钟）；破发已按同批样本计入分布，不假设只涨不跌</div>' +
      '</div>';
  }
  /* v1.60.619：用户口径的三条判断线——顺序固定，先保本涨幅（费用），再看涨幅能否覆盖（暗盘/主口径），
     最后才反推手数（超额倍数只决定中签率，不决定涨幅）。用代理涨幅时必须在文案里标出来。 */
  function judgeOf(r, g, over) {
    if (!isNum(g)) return null;
    var o = isNum(over) ? over : NaN;
    var t, why;
    if (g < 5 && (!isNum(o) || o < 15)) {
      t = "不打";
      why = "涨幅 <5% 且超额 <15 倍：中签也只够付费用，期望约等于 0";
    } else if (g > 30 && isNum(o) && o > 50) {
      t = "可小杠杆，先等暗盘";
      why = "涨幅 >30% 且超购 >50 倍才谈孖展；冻结 5–7 天的利息要求涨幅 >8%–10% 才划算";
    } else {
      t = "现金一手，不加杠杆";
      why = "涨幅 5%–30% / 超额 15–50 倍这一档，杠杆只放大损益、不降低破发概率";
    }
    return { tag: t, why: why };
  }

  /* 已上市卡：上市前口径的净期望——同一条公式，涨幅换成「按本票上市日切开」的上市前主口径 */
  function netLineHtml(r, p) {
    if (!p || !isNum(p.mainP)) return "";
    var P = isNum(r.offer) && r.offer > 0 ? r.offer : NaN;
    var Q = isNum(r.lot) && r.lot > 0 ? r.lot : NaN;
    if (!isNum(P) || !isNum(Q)) return "";
    var pp = p1Of(r); if (!pp) return "";
    var sell = P * (1 + p.mainP / 100);
    var c = netCalc(P, Q, pp.v, sell, 0, NET_FEE);
    return '<small class="ipo-x-net">上市前净期望（一手）<b class="' + mvCls(c.E) + '">' + money(c.E, "港元") + '</b>' +
      ' = 中签 ' + pp.v.toFixed(1) + '% × [(' + num2(sell) + ' − ' + num2(P) + ') × ' + Q.toFixed(0) + ' 股 − 卖出费 ' + num2(c.sellFee) +
      ']；中不到即 0，保本涨幅 ' + (isNum(c.bePct) ? c.bePct.toFixed(2) + '%' : "—") + '</small>';
  }

  function estHtml(r) {
    var e = estOf(r); if (!e) return "";
    var zeroish = Math.abs(e.mainP) < 1;
    /* v1.60.599：一手成本还没出的待上市票，也给整条预估——主数字换成「涨幅期望」，
       金额那几行标「待定价」。成本一出来（公司简介表进场费/招股价）同一块自动换回金额。 */
    if (e.noCost) {
      return '<div class="ipo-est est-band ipo-est-nocost">' +
        '<div class="eb-main"><u>预估涨幅·金额待定价</u><b class="ipo-est-mid ' + mvCls(e.mainP) + '">' +
        pct(e.mainP) + '</b>' +
        '<small class="ipo-est-rng rng">区间 P10 ' + pct(e.loP) + ' ~ P90 ' + pct(e.hiP) +
        ' · 一手成本还没出（AAStocks 时间表只有上市日，入场费 / 招股价 / 每手股数全缺），金额待定价后自动补</small>' +
        '<small class="eb-net">扣费后约 <b class="' + mvCls(e.mainP - NET_FEE) + '">' + pct(e.mainP - NET_FEE) + '</b>' +
        '（卖出端再扣 ' + NET_FEE + ' 个点；这一行同样是百分比，金额同步待定价）</small>' +
        '<span class="ipo-est-mode">' + (e.mode === "trim"
          ? "主口径 10% 截尾均值 " + pct(e.trimP) + "（中位 " + pct(e.med) + " 已打平，故不拿它当中枢）"
          : "主口径 中位 " + pct(e.med)) + '</span></div>' +
        '<div class="eb-side"><div><u>中位首日涨幅</u><b class="' + mvCls(e.med) + '">' + pct(e.med) + '</b></div>' +
        '<div><u>破发 · 平开</u><b>' + e.broken + ' · ' + e.flat + '</b></div></div>' +
        '<div class="ipo-est-flags">上涨 ' + e.up + '/' + e.n + ' · 平开 ' + e.flat + ' · 破发 ' + e.broken +
        ' · <b>打平或亏损 ' + (e.broken + e.flat) + "/" + e.n + "（" + (e.downP * 100).toFixed(0) + "%）</b>" +
        ' · 扣费后真亏 ' + e.netLoss + "/" + e.n + "（" + (e.netLoss / e.n * 100).toFixed(0) + "%）" +
        (isNum(e.upMed) ? ' · 上涨时中位 ' + pct(e.upMed) : '') + '</div>' +
        '<i class="ipo-est-tip">按' + esc(e.bucket) + '近 ' + poolDays() + ' 天已上市 ' + e.n + ' 只真实首日表现折算：中位 ' + pct(e.med) +
        '，P10 ' + pct(e.loP) + '，P90 ' + pct(e.hiP) + '；均值 ' + pct(e.meanP) + '，截尾均值 ' + pct(e.trimP) + '。' +
        '港美股打新不是稳赚：这一桶里 ' + (e.broken + e.flat) + ' 只打平或破发，只有 ' + e.up + ' 只上涨' +
        (e.downP >= 0.4 ? '，期望本来就接近打平，' : '，') +
        (e.n < 8 ? '样本只有 ' + e.n + ' 只，参考性偏弱；' : '') +
        (isNum(e.lot1) ? '样本一手中签率中位 ' + e.lot1.toFixed(1) + '%，中不到就没有这份盈利；' : '') +
        '<b>百分比不依赖成本，所以定价前就能给；一手金额等入场费出来再折</b></i></div>';
    }
    return '<div class="ipo-est est-band ipo-weak">' +
      '<div class="eb-main"><u>同批分布折算 · 毛口径（对照，不是净期望）</u><i class="ipo-est-ref">这一桶的平均涨幅折成一手金额；未乘中签率、未扣成本，净期望见下一条</i><b class="ipo-est-mid">' +
      (zeroish ? "≈ 0 港元" : money(e.mid, "港元")) + '</b>' +
      '<small class="ipo-est-rng rng">区间 ' + money(e.loV, "港元") + " ~ " + money(e.hiV, "港元") +
      ' · 一手成本 ' + num2(e.cost) + ' 港元；扣费后区间 ' + money(e.netLoV, "港元") + " ~ " + money(e.netHiV, "港元") + '</small>' +
      '<small class="eb-net">扣费后到手约 <b class="' + mvCls(e.netMid) + '">' + money(e.netMid, "港元") + '</b>' +
      '（卖出端再扣 ' + NET_FEE + ' 个点：' + pct(e.mainP) + ' → ' + pct(e.mainP - NET_FEE) + '）</small>' +
      '<span class="ipo-est-mode">' + (e.mode === "trim"
        ? "主口径 10% 截尾均值 " + pct(e.trimP) + "（中位 " + pct(e.med) + " 已打平，故不拿它当中枢）"
        : "主口径 中位 " + pct(e.med)) + '</span></div>' +
      '<div class="eb-side"><div><u>中位首日涨幅</u><b class="' + mvCls(e.med) + '">' + pct(e.med) + '</b></div>' +
      '<div><u>破发 · 平开</u><b>' + e.broken + ' · ' + e.flat + '</b></div></div>' +
      '<div class="ipo-est-flags">上涨 ' + e.up + '/' + e.n + ' · 平开 ' + e.flat + ' · 破发 ' + e.broken +
      ' · <b>打平或亏损 ' + (e.broken + e.flat) + "/" + e.n + "（" + (e.downP * 100).toFixed(0) + "%）</b>" +
      ' · 扣费后真亏 ' + e.netLoss + "/" + e.n + "（" + (e.netLoss / e.n * 100).toFixed(0) + "%）" +
      (isNum(e.upMed) ? ' · 上涨时中位 ' + pct(e.upMed) : '') + '</div>' +
      '<i class="ipo-est-tip">按' + esc(e.bucket) + '近 ' + poolDays() + ' 天已上市 ' + e.n + ' 只真实首日表现折算：中位 ' + pct(e.med) +
      '，P10 ' + pct(e.loP) + '，P90 ' + pct(e.hiP) + '；均值 ' + pct(e.meanP) + ' 折 ' + money(e.meanV, "港元") +
      '（被个别暴涨票拉高，只作对照），截尾均值 ' + pct(e.trimP) + ' 折 ' + money(e.trimV, "港元") + '。' +
      '港美股打新不是稳赚：这一桶里 ' + (e.broken + e.flat) + ' 只打平或破发，只有 ' + e.up + ' 只上涨' +
      (e.downP >= 0.4 ? '，期望本来就接近打平，' : '，') +
      (e.n < 8 ? '样本只有 ' + e.n + ' 只，参考性偏弱；' : '') +
      (isNum(e.lot1) ? '样本一手中签率中位 ' + e.lot1.toFixed(1) + '%，中不到就没有这份盈利；' : '') +
      '是量级参考不是报价</i></div>';
  }

  /* v1.60.582：已上市卡的「预估收益 · 样本折算」——公式与待上市完全一致（一手成本 × 同板块近
     RECENT 天首日分布的主口径），只是把话说清楚：实际首日已经走出来了，这一条是事后对照基线，
     不是对这只票的预测。 */
  function estListedHtml(r) {
    /* 只给港股已上市卡：美股 priced 卡走自己的「相对招股价·实时」带，别在这里凭空多一条 */
    if (!r || r.st !== "listed" || r.mkt === "us") return "";
    var e = estOf(r);
    var p = preOf(r);          /* v1.60.602：上市前口径（样本按本票上市日切开） */
    if (!e) {
      return '<div class="ipo-est est-band ipo-est-listed ipo-est-nocost"><div class="eb-main"><u>这只票 · 当前涨幅</u>' +
        '<i class="ipo-est-ref">按累积表现折算；上市前样本还没成形</i>' +
        '<b class="ipo-est-mid mwait">—</b><small class="ipo-est-rng rng">缺发行价 / 每手股数，折算不出一手</small>' +
        (p ? '<div class="ipo-est-fc"><u>预估收益 · 上市前</u><i>截止 ' + p.cut + ' · ' + p.n + ' 只</i>' +
          '<b class="ipo-est-fc-v ' + mvCls(p.mainP) + '">' + pct(p.mainP) + '</b>' +
          '<small>同批 ' + p.n + ' 只（' + esc(p.bucket) + '）区间 P10 ' + pct(p.loP) + ' ~ P90 ' + pct(p.hiP) + '；缺成本只给百分点</small></div>' : '') +
        '<span class="ipo-est-mode">真实结果看上方真实带；样本回来后这里给这只票的涨幅与上市前对照</span></div></div>';
    }
    var zeroish = Math.abs(e.mainP) < 1;
    /* 首日收盘还没出的票，chg 是 NaN；这时沿用真实带同一口径（firstOf 的开市价折算），别留空 */
    var fst = firstOf(r);
    var actP = fst ? fst.pct : NaN;
    var gapP = isNum(actP) ? actP - (p ? p.mainP : e.mainP) : NaN;
    /* v1.60.599：已上市卡也可能缺发行价（AAStocks 只给现价与涨幅），这时金额折不出，
       但「实际首日 vs 上市前预估」本来就是百分点的事，照样给；金额行标缺什么。 */
    if (e.noCost) {
      var ownPctN = isNum(r.acc) ? r.acc : actP;
      return '<div class="ipo-est est-band ipo-est-listed ipo-est-nocost">' +
        '<div class="eb-main"><u>这只票 · 当前涨幅</u>' +
        '<i class="ipo-est-ref">按累积表现折算；金额待发行价补上</i>' +
        '<b class="ipo-est-mid ' + mvCls(ownPctN) + '">' + (isNum(ownPctN) ? pct(ownPctN) : '<b class="mwait">—</b>') + '</b>' +
        '<small class="ipo-est-rng rng">缺失一手成本，金额折算不出，只给百分点</small>' +
        (p ? (function () {
          var t = p.tier, hasT = !!(t && isNum(t.med));
          var mp = hasT ? t.med : p.mainP;
          return '<div class="ipo-est-fc"><u>预估收益 · 上市前</u><i>截止 ' + p.cut + '（上市前最后一个交易日）· 只用当时已出首日的 ' + p.n + ' 只</i>' +
            '<b class="ipo-est-fc-v ' + mvCls(mp) + '">' + pct(mp) + '</b>' +
            '<small>本票' + (hasT ? '同档 ' + t.label + '：' + t.n + ' 只，中位 ' + pct(t.med) + '，上涨 ' + t.up + " / 平开 " + t.flat + " / 破发 " + t.brk : '上市前全样本中位 ' + pct(p.mainP)) +
            '；全样本 ' + p.n + ' 只折 ' + pct(p.mainP) + '（' + esc(p.mainSrc || (p.mode === "trim" ? "10% 截尾均值" : "中位")) + '）；一手成本补上后自动折成金额</small>' +
            '<div class="ipo-est-formula">公式　预估＝主口径百分比（本票同档有数时优先同档中位）；主口径＝|中位|≥1% 取中位，否则取 10% 截尾均值<br>' +
            '样本＝上市日早于本票、已出首日的同板块票（剔本票），截止上市前一日<br>' +
            '一手成本（入场费，缺失时用招股价 × 每手股数）补上后，按「成本 × 主口径」折成港元</div></div>';
        })() : '') +
        '<small class="eb-net">扣费后 ' + (p ? '<b class="' + mvCls(p.mainP - NET_FEE) + '">' + pct(p.mainP - NET_FEE) + '</b>' : '—') +
        '（上市前口径，卖出端再扣 ' + NET_FEE + ' 个点）</small>' +
        '<span class="ipo-est-mode">这只票：实际 ' + (!fst ? '<b class="mwait">还没出</b>' : '<b class="' + mvCls(actP) + '">' + pct(actP) + '</b>') +
        (isNum(gapP) ? '，首日比上市前预估' + (gapP >= 0 ? "高" : "低") + " " + Math.abs(gapP).toFixed(1) + " 个百分点" : '') +
        (p ? '；上市前预估主口径 ' + esc(p.mainSrc || "中位") + ' ' + pct(p.mainP) : '') + '</span></div>' +
        '<div class="ipo-est-flags">' + (p ?
        ('上市前样本 ' + p.n + ' 只（' + esc(p.bucket) + '，截至 ' + p.cut + '）：上涨 ' +
          p.up + ' · 平开 ' + p.flat + ' · 破发 ' + p.brk +
          '，<b>扣费后真亏 ' + p.netLoss + "/" + p.n + "（" + (p.n ? (p.netLoss / p.n * 100).toFixed(0) : "0") + "%）</b>" +
          '，中位 ' + pct(p.med) + '，P10 ' + pct(p.loP) + '，P90 ' + pct(p.hiP) +
          '。<b>主数字是这只票，后面这组是它上市前的同批分布</b>') :
        '它挂牌时池子里还没有可参照的同批票：预估与分布都不给，免得拿后来的结果倒推') + '</div></div>';
    }
    var actTxt = !fst ? '<b class="mwait">还没出</b>'
      : '<b class="' + mvCls(fst.pct) + '">' + pct(fst.pct) + '</b>' + (fst.src === "open" ? '<i class="ipo-est-src">开市折算</i>' : '');
    /* v1.60.584：把「期望一手 vs 这只票实际一手」的金额差直接并排写出来——
       光写「预估收益 +171.14」再配「首日 −85.01」，读者会以为前者是这只票的预估 */
    var actV = isNum(actP) ? e.cost * actP / 100 : NaN;
    var difV = (isNum(e.mid) && isNum(actV)) ? actV - e.mid : NaN;
    /* v1.60.600：主数字改成「这只票自己的当前一手」，不再是同批平均。
       用户看到的 +1347 港元是同批的期望，挂在「累积表现 −100%」的票上会被读成这只票的收益——
       同批平均退回副行做对照。涨幅口径：累积表现优先（现价 vs 招股价），当天收盘未出时用首日/开市折算兜底。 */
    var accP = isNum(r.acc) ? r.acc : NaN;
    var curP = isNum(accP) ? accP : actP;
    var curFrom = isNum(accP) ? "累积表现（现价 vs 招股价）" : (fst && fst.src === "open" ? "开市价折算" : "首日收盘");
    var curV = isNum(curP) ? e.cost * curP / 100 : NaN;
    var curNet = isNum(curV) ? curV - e.feeV : NaN;
    var gapPP = isNum(curP) ? curP - (p ? p.mainP : e.mainP) : NaN;
    var priceTxt = isNum(r.last) ? '现价 ' + num2(r.last) : '';
    return '<div class="ipo-est est-band ipo-est-listed ipo-est-own">' +
      '<div class="eb-main"><u>这只票 · 当前一手</u>' +
      '<i class="ipo-est-ref">按' + curFrom + '折算，卖出端另扣</i>' +
      '<b class="ipo-est-mid' + (isNum(curV) ? " " + mvCls(curV) : "") + '">' + (isNum(curV) ? (Math.abs(curV) < 0.005 ? "0.00 港元（持平）" : money(curV, "港元")) : '<b class="mwait">—</b>') + '</b>' +
      '<small class="ipo-est-rng rng">' + (priceTxt ? priceTxt + ' · ' : '') + '累积 ' + pct(accP) + ' · 一手成本 ' + num2(e.cost) + ' 港元' +
      (isNum(actP) ? ' · 首日 ' + pct(actP) : '') + '</small>' +
      /* v1.60.602：这一块改成「上市前预估」——样本按本票上市日切开，只算它挂牌前能看到的票；
         再按它自己的超额倍数给一段同档分布（同一档的票才是它当时的同类参照）。
         样本连一只都没有（最早挂牌的票）时退回原来的同批口径，不留空块。 */
      (p ? (function () {
        /* 主数字＝这只票上市前的预估（＝它挂牌前那张待上市卡上的同一条公式，样本按上市日切开）。
           同档单独一行：它自己的超额倍数那一档，才是这只票当时真正的同类参照。 */
        var t = p.tier, hasT = !!(t && isNum(t.med));
        return '<div class="ipo-est-fc">' +
          '<u>预估收益 · 上市前</u><i>截止 ' + p.cut + '（上市前最后一个交易日）· 只用当时已出首日的 ' + p.n + ' 只</i>' +
          '<b class="ipo-est-fc-v ' + mvCls(p.mid) + '">' + (isNum(p.mid) ? money(p.mid, "港元") : '<b class="mwait">—</b>') + '</b>' +
          '<small>上市前 ' + p.n + ' 只（已剔除本票；' + esc(p.bucket) + '）' + esc(p.mainSrc || (p.mode === "trim" ? "10% 截尾均值" : "中位")) + ' ' +
          pct(p.mainP) + ' × 一手成本 ' + num2(p.cost) + ' 港元；区间 ' + money(p.loV, "港元") + ' ~ ' + money(p.hiV, "港元") +
          '（扣费后区间 ' + money(p.netLoV, "港元") + ' ~ ' + money(p.netHiV, "港元") + ' · 扣费后 ' + money(p.netMid, "港元") + '）' +
          (isNum(p.mainRaw) && Math.abs(p.mainRaw - p.mainP) > 0.05
            ? '；全样本同批平均（旧口径对照）' + pct(p.mainRaw) + ' ≈ ' + money(p.cost * p.mainRaw / 100, "港元") : '') + '</small>' +
          (hasT ? '<small class="ipo-est-tier">同档预估 · 超额 ' + t.label + '：<b>' +
            (Math.abs(t.mid) < 0.005 ? '0.00 港元（打平）' : money(t.mid, "港元")) + '</b>（20% 截尾均值 ' + pct(t.mean) + ' · 中位 ' + pct(t.med) +
            '，' + t.n + ' 只，上涨 ' + t.up + " / 平开 " + t.flat + " / 破发 " + t.brk +
            '；P10 ' + pct(t.loP) + ' ~ P90 ' + pct(t.hiP) + '）</small>' : '') +
          '<div class="ipo-est-formula">公式　预估＝一手成本 × 主口径；无一手成本时只给百分比<br>' +
          '主口径＝有超额倍数且同档样本 ≥3 只：同档 20% 截尾均值；否则 |中位|≥1% 取中位，不足取 10% 截尾均值<br>' +
          '样本＝上市日早于本票、已出首日的同板块票（剔本票），截止上市前一日<br>' +
          '同档收益＝一手成本 × 超额倍数同档 20% 截尾均值</div>' + netLineHtml(r, p) +
          '</div>';
      })() : '') +
      '<small class="eb-net">扣费后到手 <b class="' + mvCls(curNet) + '">' + money(curNet, "港元") + '</b>' +
      '（主数字是毛口径，卖出端再扣 ' + num2(e.feeV) + ' 港元，即 ' + NET_FEE + ' 个点）</small>' +
      '<span class="ipo-est-mode">这只票：实际 ' + actTxt + '，现在 ' + pct(curP) + '；' + (p ? '上市前预估主口径 ' + esc(p.mainSrc || (p.mode === "trim" ? "10% 截尾均值" : "中位")) + ' ' + pct(p.mainP) : '零样本：上市前没有可比票，预估不给') +
      (isNum(gapPP) ? '，这只票比' + (p ? "上市前预估" : "同批平均") + (gapPP >= 0 ? "高" : "低") + " " + Math.abs(gapPP).toFixed(1) + " 个百分点" : '') +
      (p && p.tier && isNum(p.tier.med) ? '；同档中位 ' + pct(p.tier.med) : '') +
      '</span></div>' +
      '<div class="ipo-est-flags">' + (p ?
      ('上市前样本 ' + p.n + ' 只（' + esc(p.bucket) + '，截至 ' + p.cut + '）：上涨 ' +
        p.up + ' · 平开 ' + p.flat + ' · 破发 ' + p.brk +
        '，<b>扣费后真亏 ' + p.netLoss + "/" + p.n + "（" + (p.n ? (p.netLoss / p.n * 100).toFixed(0) : "0") + "%）</b>" +
        '，中位 ' + pct(p.med) + '，P10 ' + pct(p.loP) + '，P90 ' + pct(p.hiP) +
        '。<b>主数字是这只票，后面这组是它上市前的同批分布</b>') :
      '它挂牌时池子里还没有可参照的同批票：预估与分布都不给，免得拿后来的结果倒推') + '</div></div>';
  }

  /* v1.60.584：这张卡的实际首日比样本主口径高/低几个百分点（正=跑赢期望）。只对港股已上市有效，
     美股 priced 没有首日收盘、没有样本折算，一律 null 沉底。 */
  function excOf(r) {
    if (!r || r.mkt === "us" || r.st !== "listed") return null;
    var e = estOf(r); if (!e) return null;
    var f = firstOf(r); if (!f || !isNum(f.pct)) return null;
    var gap = f.pct - e.mainP;
    return isNum(gap) ? gap : null;
  }

  /* v1.60.585：跑赢/跑输同批平均的红绿角标——把「比同批平均好还是差」直接挂到卡头，
     不用读者在预估带里自己读数。只对港股已上市、且有首日结果的票有值。 */
  function excBadge(r) {
    var g = excOf(r);
    if (!isNum(g)) return "";
    var k = Math.abs(g) < 0.05 ? "eq" : (g > 0 ? "win" : "lose");
    var t = k === "eq" ? "平同批平均" : (k === "win" ? "赢 " : "输 ") + Math.abs(g).toFixed(1) + " 点";
    var e = estOf(r);
    var tip = "实际首日 " + pct((e && isNum(e.mainP)) ? e.mainP + g : NaN) + "，同批平均（已剔除本票）" +
      pct(e ? e.mainP : NaN) + "，差 " + (g >= 0 ? "+" : "\u2212") + Math.abs(g).toFixed(1) + " 点";
    return '<i class="ipo-exc-badge ' + k + '" data-ipoexc="' + esc(r.code) + '" role="button" title="' + tip + '">' + t + '</i>';
  }

  /* v1.60.588：角标点开看明细——手机上 title 拿不到，把三个数摊成一行行文字。
     面板默认收起，点角标展开；同一张卡只影响自己。 */
  function excDetail(r) {
    var g = excOf(r);
    if (!isNum(g)) return "";
    var e = estOf(r);
    if (!e) return "";
    var cost = isNum(e.cost) && e.cost > 0 ? e.cost : NaN;
    var mine = e.mainP + g;
    var mv = isNum(cost) ? cost * mine / 100 : NaN;
    var ev = isNum(cost) ? cost * e.mainP / 100 : NaN;
    /* 币种只在标题写一次，行内不再重复「港元」，避免长数值折行 */
    var row = function (u, p, v) {
      return '<div class="ipo-exc-d-row"><u>' + u + '</u><b class="' + (p >= 0 ? "mok" : "mwarn") + '">' +
        pct(p) + (isNum(v) ? '（一手 ' + money(v, "") + '）' : '') + '</b></div>';
    };
    return '<div class="ipo-exc-d" id="ipex-' + esc(r.code) + '" hidden>' +
      '<div class="ipo-exc-d-h">角标这三个数怎么来的<i>港元 · 同批平均已剔除本票</i></div>' +
      row("这只票 · 实际首日", mine, mv) +
      row("同批平均 · " + e.n + " 只", e.mainP, ev) +
      '<div class="ipo-exc-d-row"><u>差</u><b class="' + (g >= 0 ? "mok" : "mwarn") + '">' +
        (g >= 0 ? "+" : "-") + Math.abs(g).toFixed(1) + '&nbsp;点</b></div>' +
      '<i class="ipo-exc-d-tip">角标只做「这只票 vs 同批平均」的事后对照，不是对下一只票的预测；点角标可收起。</i></div>';
  }

  /* 角标点击：展开 / 收起自己的明细（document 级委托，只装一次） */
  if (!window.__ipoExcBound) {
    window.__ipoExcBound = true;
    document.addEventListener("click", function (ev) {
      var t = ev.target, code = "";
      while (t && t !== document) {
        if (t.getAttribute && t.getAttribute("data-ipoexc")) { code = t.getAttribute("data-ipoexc"); break; }
        t = t.parentNode;
      }
      if (!code) return;
      var box = document.getElementById("ipex-" + code);
      if (!box) return;
      box.hidden = !box.hidden;
      ev.preventDefault();
      ev.stopPropagation();
    }, false);
  }

  /* v1.60.585：前瞻——同批里已经走完第 H 个交易日的票，收盘相对招股价的累计涨幅分布。
     H=2 是「下一日」（挂牌次日收盘），H=5 是「一周」（第 5 个交易日收盘）。
     只拿已经走完这 H 天的票当样本（剔除本票）；样本少于 FWD_MIN 就不出这一格——
     少样本的「预估」比不给更坏。这是同批量级的类比，不是单票点预测。 */
  /* v1.60.588：门槛从 6 降到 5，把「三十日」这一档放出来（当前同批只有 5 只，
     靠 thin 标记说明样本偏少，而不是直接不出）。 */
  var FWD_MIN = 5;
  var FWD_K = { 2: "d2", 5: "d5", 10: "d10", 20: "d20", 30: "d30" };   /* 五档窗口 */
  function fwdOf(r, H) {
    if (!r || r.st !== "listed" || r.mkt === "us") return null;
    var key = FWD_K[H];
    if (!key) return null;
    var arr = [], brk = 0, i, x, k, c, v;
    for (i = 0; i < S.listed.length; i++) {
      x = S.listed[i];
      if (!x || x.code === r.code) continue;                 /* 剔除本票 */
      if (!isNum(x.offer) || x.offer <= 0) continue;
      k = klOf(x); if (!k) continue;
      c = k[key];
      if (!isNum(c)) continue;
      v = (c / x.offer - 1) * 100;
      arr.push(v);
      if (v < 0) brk++;                                      /* v1.60.586：收盘低于招股价 */
    }
    var cost = oneCost(r), own = klOf(r);
    var mine = own ? own[key] : NaN;
    var ownP = (isNum(mine) && isNum(r.offer) && r.offer > 0) ? (mine / r.offer - 1) * 100 : NaN;
    if (arr.length < FWD_MIN) return { H: H, n: arr.length, ok: false, ownP: ownP };
    var m = med(arr), lo = quant(arr, 0.1), hi = quant(arr, 0.9);
    /* v1.60.587：本票在同批里排第几，以及它跑赢了百分之多少的样本 */
    var better = 0, beat = 0;
    if (isNum(ownP)) {
      for (i = 0; i < arr.length; i++) { if (arr[i] > ownP) better++; if (arr[i] < ownP) beat++; }
    }
    return { H: H, n: arr.length, ok: true, med: m, lo: lo, hi: hi, cost: cost, brk: brk,
      brkP: arr.length ? brk / arr.length * 100 : NaN,
      medV: isNum(cost) ? cost * m / 100 : NaN, ownP: ownP,
      feeV: isNum(cost) ? cost * NET_FEE / 100 : NaN,
      medNetV: isNum(cost) ? cost * m / 100 - cost * NET_FEE / 100 : NaN,
      ownV: isNum(cost) && isNum(ownP) ? cost * ownP / 100 : NaN,
      ownNetV: isNum(cost) && isNum(ownP) ? cost * ownP / 100 - cost * NET_FEE / 100 : NaN,
      walked: own && isNum(own.n) ? own.n : 0,
      thin: arr.length < 10,                                  /* 样本偏少：只作量级参考 */
      rank: isNum(ownP) ? 1 + better : NaN,                   /* 1 = 同批最好 */
      beatP: isNum(ownP) && arr.length ? beat / arr.length * 100 : NaN,
      gapP: isNum(ownP) ? ownP - m : NaN };
  }
  var FWD_ROWS = [[2, "下一日"], [5, "一周"], [10, "十日"], [20, "二十日"], [30, "三十日"]];
  function fwdHtml(r) {
    if (!r || r.st !== "listed" || r.mkt === "us") return "";
    var list = [], any = false;
    FWD_ROWS.forEach(function (p) {
      var o = fwdOf(r, p[0]);
      if (o && o.ok) any = true;
      list.push([o, p[1]]);
    });
    if (!any) return "";
    function row(o, name) {
      if (!o) return "";
      if (!o.ok) return '<div class="ipo-fwd-row off"><b>' + name + '</b><i>同批只有 ' + o.n +
        ' 只走完这一天，样本不足 ' + FWD_MIN + ' 只，这一格不出</i></div>';
      var s = '<b>' + name + '</b>同批 ' + o.n + ' 只 中位 <b class="' + mvCls(o.med) + '">' + pct(o.med) +
        '</b>，区间 ' + pct(o.lo) + ' ~ ' + pct(o.hi);
      if (isNum(o.medV)) s += '；一手折 <b class="' + mvCls(o.medV) + '">' + money(o.medV, "港元") + '</b>';
      /* v1.60.599：一手折也是毛的（成本只含买入端），后面接一句扣费后的净额 */
      if (isNum(o.medNetV)) s += '<i class="ipo-fwd-net">（扣费后 ' + money(o.medNetV, "港元") + '）</i>';
      if (isNum(o.brkP)) s += '；<b class="' + (o.brkP >= 50 ? "mwarn" : "mflat") + '">破发 ' + o.brk + '/' + o.n +
        ' 只（' + o.brkP.toFixed(0) + '%）</b>';
      if (o.thin) s += '<i class="ipo-fwd-thin">样本偏少（' + o.n + ' 只），只作量级参考</i>';
      if (isNum(o.ownP)) s += '。<b>这只票已走 ' + o.walked + ' 天：实际 ' + pct(o.ownP) +
        (isNum(o.ownV) ? '（一手 ' + money(o.ownV, "港元") + (isNum(o.ownNetV) ? '，扣费后 ' + money(o.ownNetV, "港元") : '') + '）' : '') +
        (isNum(o.gapP) ? '，比同批中位' + (o.gapP >= 0 ? '高' : '低') + ' ' + Math.abs(o.gapP).toFixed(1) + ' 点' : '') +
        (isNum(o.rank) ? '；同批排第 <b>' + o.rank + '/' + o.n + '</b>（比 ' + o.beatP.toFixed(0) + '% 的样本好）' : '') + '</b>';
      return '<div class="ipo-fwd-row">' + s + '</div>';
    }
    var body = "";
    list.forEach(function (p) { body += row(p[0], p[1]); });
    return '<div class="ipo-fwd"><u>前瞻 · 下一日 / 一周 / 十日 / 二十日 / 三十日（同批类比，不是这只票的预测）</u>' + body +
      '<i class="ipo-fwd-tip">样本是「同批里已经走完这一天的票」的历史分布，只回答「这个量级的一手大概什么结果」，不预测这只票明天涨多少。破发 N/M 是同一批样本里收盘低于招股价的只数；「排第 k/n」是这只票在该窗口的同批涨幅里从高到低的名次，只在本票走完该窗口时出现。</i></div>';
  }

  /* ---------------- 取数 ---------------- */
  function usMonths() {
    var out = [], d = new Date(), y = d.getFullYear(), m = d.getMonth() + 1;
    for (var k = -1; k <= 1; k++) {
      var yy = y, mm = m + k;
      if (mm < 1) { mm = 12; yy -= 1; }
      if (mm > 12) { mm = 1; yy += 1; }
      out.push(yy + "-" + (mm < 10 ? "0" + mm : mm));
    }
    return out;
  }
  /* v1.60.580：桥回的错误串带「|0」协议尾巴，且两边同因时别重复两遍——用户只看一句人话 */
  function cleanErr(s) {
    return String(s == null ? "" : s).replace(/\|-?\d+\s*$/, "").replace(/^__ERR__/, "").trim();
  }
  function failWhy() {
    var h = cleanErr(S.hkErr), u2 = cleanErr(S.usErr);
    if (h && u2 && h === u2) return h + "（港股与美股两个源都没返回数据）";
    if (h && u2) return "港股： " + h + "；美股： " + u2;
    if (h || u2) return (h || u2) + "（另一个源也没返回数据）";
    return "两个源都没返回数据（页面结构可能变了，或本机网络被拦）";
  }
  function run(silent) {
    if (S.busy) return Promise.resolve();
    S.busy = true; S.err = ""; S.hkErr = ""; S.usErr = "";
    var btn = $("hipoRun"); if (btn) { btn.disabled = true; btn.textContent = "取数中…"; }
    if (!silent) hint("正在抓 AAStocks 港股招股/即将上市/已上市表与纳斯达克 IPO 日历…");
    paint();   /* v1.60.580：立刻把徽标切到「取数中」，别让用户读到旧的空态文案 */
    var months = usMonths();
    return Promise.all([
      textGet(HK_OPEN).then(function (h) {
        var o = hkOpen(h);
        try { o.grey = hkGrey(h); } catch (e2) {}
        try { o.news = hkDarkNews(h); } catch (e2) {}     /* v1.60.619：暗盘价新闻 */
        return o;
      }).catch(function (e) { S.hkErr = String((e && e.message) || e); return []; }),
      hkListedPages(),   /* v1.60.589：3 页合并去重 */
      /* v1.60.580：新增两张表——上市时间表（生命周期日期）与即将上市表（入场费/招股价） */
      textGet(HK_CAL).then(hkCal).catch(function (e) { S.hkErr = String((e && e.message) || e); return []; }),
      textGet(HK_UP).then(function (h) {
        var a = hkUpcoming(h);
        try { a.allot = hkAllot(h); } catch (e2) {}       /* v1.60.619：最近新股中签率表 */
        return a;
      }).catch(function (e) { S.hkErr = String((e && e.message) || e); return []; }),
      Promise.all(months.map(function (m) {
        return textGet(US_CAL + m).then(parseAny).then(usRows).catch(function (e) { S.usErr = String((e && e.message) || e); return []; });
      })),
      /* v1.60.580：已递表——港交所申请版本 JSON（主板 + GEM + 聆讯后），失败不影响上面三档 */
      textGet(HK_APP).then(function (t) { return hkFiled(t, "主板", false); }).catch(function () { return []; }),
      textGet(HK_APP_GEM).then(function (t) { return hkFiled(t, "GEM", false); }).catch(function () { return []; }),
      textGet(HK_APP_PHIP).then(function (t) { return hkFiled(t, "主板", true); }).catch(function () { return []; })
    ]).then(function (res) {
      var o = res[0] || [], l = res[1] || [], cal = res[2] || [], up = res[3] || [];
      var u = (res[4] || []).reduce(function (a, b) { return a.concat(b); }, []);
      var fd = (res[5] || []).concat(res[6] || []).concat(res[7] || []);
      var fseen = {};
      fd = fd.filter(function (r) {
        var k = String(r.name || "").replace(/\s+/g, "");
        if (!k || fseen[k]) return false; fseen[k] = 1; return true;
      }).sort(function (a, b) {
        var da = a.evDate || a.d || "", db = b.evDate || b.d || "";
        if (da !== db) return da < db ? 1 : -1;
        return a.name < b.name ? -1 : 1;
      });
      var seen = {};
      u = u.filter(function (r) {
        var k = (r.sym || "") + "|" + (r.date || "") + "|" + r.st;
        if (seen[k]) return false; seen[k] = 1; return true;
      });
      if (!o.length && !l.length && !up.length && !cal.length && !u.length && !fd.length) {
        throw new Error(failWhy());
      }
      var hk = hkMerge(o, up, cal, l);
      var priced = u.filter(function (r) { return r.st === "priced" && r.sym && isNum(r.price); });
      return quoteBatch(priced.slice(0, 20).map(function (r) { return r.sym; })).then(function (q) {
        priced.forEach(function (r) {
          var px = q[String(r.sym).toUpperCase()];
          if (isFinite(px) && px > 0) { r.last = px; r.acc = (px / r.price - 1) * 100; }
        });
        S.open = hk.open; S.pending = hk.pending; S.listed = l; S.us = u; S.filed = fd;
        S.ts = Date.now(); S.cache = false; save(); stat();
        klAll(l);   /* v1.60.580：不等它，先让清单出来；日K 到了自己补金额行 */
        if (!silent) hint("港股：待上市 " + hk.pending.length + " 只、招股中 " + hk.open.length + " 只、已上市 " + l.length + " 只（AAStocks 上市时间表 + 即将上市表 + 已上市 " + S.poolPages + " 页，覆盖近 " + poolDays() + " 天）；已递表 " + fd.length + " 只（港交所申请版本：主板 + GEM + 聆讯后）；美股：定价/待定价 " + u.length + " 只（纳斯达克日历近三个月）。");
        return true;
      });
    }).catch(function (e) {
      S.err = (e && e.message) || String(e);
      if (!silent) hint("港美股没取到：" + S.err + "。装 APK / 桌面 EXE 或稍后点「重试」。", true);
      return false;
    }).then(function (v) {
      S.busy = false;
      if (btn) { btn.disabled = false; btn.textContent = "重新抓取"; }
      paint();
      return v;
    });
  }

  /* ---------------- v1.60.580：上市后第 N 个交易日的真实一手（腾讯日K） ---------------- */
  /* 为什么要另接一个源：AAStocks 已上市表只有「首日表现」与「累积表现」两列，没有历史序列，
     给不出「上市后第 5 / 20 个交易日收盘」；东财 push2his 在本机与部分网络下直接断连
     （实测 SocketError: other side closed，连通但被对端关闭），腾讯 ifzq 日K 是公开接口：
     不需要 key、港股代码前加 hk、返回 [日期, 开, 收, 高, 低, 量] 的真实成交价（未复权）。 */
  var KLKEY = "chan_gp_kl579";
  var KL_TTL = 30 * 60000;   /* 日K 半小时内不重复抓 */
  var KL_POOL = 6;           /* v1.60.589：参照池到 60 只，并发提到 6 条，整池十来秒抓完 */
  function klUrl(code, from) {
    var to = ymd();
    var f = /^\d{4}-\d{2}-\d{2}$/.test(String(from || "")) ? from : "";
    return "https://web.ifzq.gtimg.cn/appstock/app/kline/kline?param=hk" + code + ",day," + f + "," + to + ",60";
  }
  function klParse(txt, code) {
    var j = parseAny(txt); if (!j || !j.data) return null;
    var d = j.data["hk" + code]; if (!d) return null;
    var arr = d.day || [], out = [];
    for (var i = 0; i < arr.length; i++) {
      var b = arr[i];
      if (!b || b.length < 6) continue;
      var c = +b[2];
      if (!(c > 0)) continue;
      out.push({ d: String(b[0]).slice(0, 10), c: c });
    }
    return out.length ? out : null;
  }
  /* 以「上市日」对齐：首个 ≥ 上市日的交易日就是首日；第 N 个交易日按交易条数数，不按自然日。
     v1.60.580 从 5 / 20 两档扩到 5 / 10 / 20 / 30 四档（10 日是首日热度的退潮点，30 日是次新炒作的收尾） */
  function klBuild(bars, listDate) {
    if (!bars || !bars.length) return null;
    var idx = -1;
    for (var i = 0; i < bars.length; i++) {
      if (!listDate || bars[i].d >= listDate) { idx = i; break; }
    }
    if (idx < 0) return null;
    var n = bars.length - idx;
    return {
      list: listDate || bars[idx].d, n: n,
      d1: bars[idx].c,
      d2: n >= 2 ? bars[idx + 1].c : NaN,
      d5: n >= 5 ? bars[idx + 4].c : NaN,
      d10: n >= 10 ? bars[idx + 9].c : NaN,
      d20: n >= 20 ? bars[idx + 19].c : NaN,
      d30: n >= 30 ? bars[idx + 29].c : NaN,
      last: bars[bars.length - 1].c, lastD: bars[bars.length - 1].d
    };
  }
  function klOf(r) { return (r && r.code && S.kl[r.code]) || null; }
  /* v1.60.580：四档窗口统一在这里定义，卡面与汇总条不再各自写一遍数字 */
  function klHors() { return [5, 10, 20, 30]; }
  /* 第 N 个交易日这一格：没日K 返回 null；不满 N 条或折不出一手返回 {c:NaN}，但把已走的条数带回去给文案用 */
  function klCell(r, N) {
    var k = klOf(r); if (!k) return null;
    var c = k["d" + N], cost = oneCost(r);
    if (!isNum(c) || !isNum(cost) || !isNum(r.offer) || r.offer <= 0) return { c: NaN, one: NaN, n: k.n };
    return { c: c, one: cost * (c / r.offer - 1), n: k.n };
  }
  /* v1.60.581：四档里最高的那一格（只有可比的格数 ≥ 2 才算「最佳」，一格独苗没有可比性） */
  function klBest(r) {
    var hs = klHors(), best = null, cnt = 0, i, cl;
    for (i = 0; i < hs.length; i++) {
      cl = klCell(r, hs[i]);
      if (!cl || !isNum(cl.one)) continue;
      cnt++;
      if (!best || cl.one > best.one) best = { N: hs[i], one: cl.one };
    }
    return cnt >= 2 ? best : null;
  }
  /* 汇总条四列各自一格，单位放抬头一次；单格金额只要符号与数字 */
  function numMoney(v) {
    if (!isNum(v)) return "—";
    if (v === 0) return "0.00";
    var a = Math.abs(v), d = a >= 1000 ? a.toFixed(0) : a.toFixed(2);
    return (v < 0 ? "−" : "+") + d;
  }
  /* 四格并排时小数位必须一致（一格到千就全用整数），否则「+6360 / −700.00」像两个口径 */
  function klAmt(arr) {
    var big = false, i;
    for (i = 0; i < arr.length; i++) if (isNum(arr[i]) && Math.abs(arr[i]) >= 1000) big = true;
    return function (v) {
      if (!isNum(v)) return "—";
      if (v === 0) return big ? "0" : "0.00";
      var a = Math.abs(v), d = big ? a.toFixed(0) : a.toFixed(2);
      return (v < 0 ? "−" : "+") + d;
    };
  }
  function klSave() { try { localStorage.setItem(KLKEY, JSON.stringify({ ts: Date.now(), kl: S.kl })); } catch (e) {} }
  function klHydrate() {
    try {
      var o = JSON.parse(localStorage.getItem(KLKEY) || "null");
      if (o && o.kl && Date.now() - (o.ts || 0) < KL_TTL) {
        for (var k in o.kl) if (o.kl[k] && o.kl[k].n > 0) S.kl[k] = o.kl[k];
      }
    } catch (e) {}
  }
  /* 只在「已上市」这一档抓日K：招股中/待上市/已递表都不需要历史序列 */
  function klAll(list) {
    var src = list || S.listed || [], todo = [];
    for (var i = 0; i < src.length; i++) {
      var r = src[i];
      if (r && r.code && !S.kl[r.code]) todo.push(r);
    }
    S.klNeed = todo.length; S.klDone = 0; S.klErr = "";
    if (!todo.length) return Promise.resolve(true);
    var at = 0;
    function worker() {
      if (at >= todo.length) return Promise.resolve(true);
      var r = todo[at++];
      return textGet(klUrl(r.code, r.list)).then(function (txt) {
        var k = klBuild(klParse(txt, r.code), r.list);
        if (k) S.kl[r.code] = k;
        else S.klErr = "日K 里没有 " + r.code + " 的数据";
      }).catch(function (e) {
        S.klErr = (e && e.message) || String(e);
      }).then(function () {
        S.klDone++;
        if (S.klDone === 1 || S.klDone % 5 === 0) paint();
        return worker();
      });
    }
    var pool = [];
    for (var w = 0; w < KL_POOL; w++) pool.push(worker());
    return Promise.all(pool).then(function () { klSave(); paint(); return true; });
  }
  function klEnsure() {
    if (!S.listed.length) return;
    var miss = 0;
    for (var i = 0; i < S.listed.length; i++) if (!S.kl[S.listed[i].code]) miss++;
    if (miss) klAll(S.listed);
  }
  /* 列表上方一行真实汇总（v1.60.580 扩到四档）：上市后第 5 / 10 / 20 / 30 个交易日的一手中位与为正比例 */
  function klSumHtml() {
    if (S.mkt !== "hk" || !S.listed.length) return "";
    var hs = klHors(), cells = [], any = false, miss = 0, i, h;
    for (i = 0; i < S.listed.length; i++) if (!S.kl[S.listed[i].code]) miss++;
    for (h = 0; h < hs.length; h++) {
      var N = hs[h], vals = [], up = 0;
      for (i = 0; i < S.listed.length; i++) {
        var cl = klCell(S.listed[i], N);
        if (!cl || !isNum(cl.one)) continue;
        vals.push(cl.one); if (cl.one > 0) up++;
      }
      if (!vals.length) {
        cells.push('<span class="ipo-klsum-i off"><u>' + N + ' 日</u><b>—</b><i>还没票走到这一天</i></span>');
        continue;
      }
      any = true;
      var m = med(vals);
      cells.push('<span class="ipo-klsum-i"><u>第 ' + N + ' 日</u><b class="' + mvCls(m) + '">' + numMoney(m) +
        '</b><i>' + vals.length + ' 只 · ' + up + ' 只为正（' + Math.round(up / vals.length * 100) + '%）</i></span>');
    }
    if (!any) return "";
    /* v1.60.581：四档里挑最高那一格，看「多少只票的最佳窗口落在第几日」——早卖更强还是拿久更强，一行说清 */
    var dist = {}, bn = 0, bvals = [], hs2 = klHors(), i2, h2;
    for (i2 = 0; i2 < S.listed.length; i2++) {
      var bst = klBest(S.listed[i2]);
      if (!bst) continue;
      bn++; bvals.push(bst.one);
      dist[bst.N] = (dist[bst.N] || 0) + 1;
    }
    /* v1.60.584：这条带到底有没有用，看这一行——多少只跑赢样本期望、超预期中位几个百分点 */
    var excLine = "", win = 0, tie = 0, lose = 0, gv = [], i3;
    for (i3 = 0; i3 < S.listed.length; i3++) {
      var r3 = S.listed[i3];
      var g3 = excOf(r3);
      if (g3 === null) continue;
      gv.push(g3);
      if (Math.abs(g3) < 0.05) tie++; else if (g3 > 0) win++; else lose++;
    }
    if (gv.length) {
      var gmed = med(gv);
      excLine = '<div class="klsum-exc">较同批平均（逐卡已剔除本票）：跑赢 <b class="mhot">' + win +
        '</b> 只 · 打平 <b class="mflat">' + tie + '</b> 只 · 跑输 <b class="mwarn">' + lose + '</b> 只（' + gv.length + ' 只有首日可对照）；超预期中位 ' +
        '<b class="' + mvCls(gmed) + '">' + (gmed > 0 ? "+" : "") + gmed.toFixed(1) + '</b> 个百分点' +
        '<i>——升序点「较同批平均」就是跑输最多的在最上面</i></div>';
    }
    var bestLine = "";
    if (bn) {
      var segs = [];
      for (h2 = 0; h2 < hs2.length; h2++) segs.push((dist[hs2[h2]] || 0) + " 只第 " + hs2[h2] + " 日");
      var bmed = med(bvals);
      bestLine = '<div class="klsum-best">四档里最高的那一格：' + bn + ' 只可比（至少两格有值）里 ' + segs.join(" · ") +
        '；最佳档一手盈亏中位 <b class="' + mvCls(bmed) + '">' + numMoney(bmed) + '</b> 港元' +
        '<i>——多数票是早卖更强还是拿久更强，看这一行</i></div>';
    }
    return '<div class="cb-banner ipo-klsum"><div class="klsum-h">上市后的真实表现 · 一手盈亏中位（港元，腾讯日K 未复权收盘，不是预估）</div>' +
      '<div class="klsum-g">' + cells.join("") + '</div>' +
      (S.klDone && S.klNeed && S.klDone < S.klNeed ? '<div class="klsum-n">日K 还在抓 ' + S.klDone + "/" + S.klNeed + '</div>' : "") +
      (miss ? '<div class="klsum-n">' + miss + ' 只日K 没取到（或整行缺发行价），不进上面的中位</div>' : "") + excLine + bestLine + "</div>";
  }

  /* ---------------- 状态与筛选 ---------------- */
  function stOf(r) {
    var today = ymd();
    /* v1.60.580：待上市——认购已截止、还没挂牌。这一档以前整批消失（mainpage 空了、listedipo 又还没它） */
    if (r.st === "pending") {
      if (!r.list) return { k: "pending", t: "待上市" };
      var dp = dayDiff(today, r.list);
      if (dp === 0) return { k: "pending", t: "今日上市" };
      if (dp != null && dp > 0) return { k: "pending", t: "待上市 · " + dp + " 日后上市" };
      return { k: "listed", t: "已上市" };
    }
    if (r.st === "open") {
      if (r.close && r.close < today) return { k: "closed", t: "已截止招股" };
      if (r.soon) return { k: "today", t: r.soon };
      if (r.close === today) return { k: "today", t: "今日截止招股" };
      var d = r.close ? dayDiff(today, r.close) : null;
      return { k: "open", t: d != null && d >= 0 ? "招股中 · 还有 " + d + " 天截止" : "招股中" };
    }
    /* v1.60.560 修：港股已上市的行走这里。早前一漏判就掉进下面美股那支，被当成「待定价」排到最上面 */
    if (r.st === "listed") return { k: "listed", t: "已上市" };
    if (r.st === "priced") return { k: "listed", t: "已定价" };
    var du = r.date ? dayDiff(today, r.date) : null;
    if (du != null && du >= 0) return { k: "open", t: "待定价 · T+" + du };
    return { k: "open", t: "待定价" };
  }
  function rowsAll() { return S.open.concat(S.pending).concat(S.listed); }
  function listFor() {
    var arr = S.mkt === "hk" ? rowsAll() : S.us;
    var today = ymd();
    return arr.filter(function (r) {
      var st = stOf(r).k;
      if (S.filter === "watch") return wHas(r);
      if (S.filter === "open") return st === "open" || st === "today";
      if (S.filter === "pending") return st === "pending";
      if (S.filter === "listed") return st === "listed" || st === "closed";
      if (S.win >= 9999) return true;
      var d = r.list || r.date;
      if (!d) return true;
      var dn = dayDiff(today, d);
      return dn != null && dn >= 0 && dn <= S.win;
    });
  }
  /* v1.60.581：排序用的那个数；折不出来一律 null（沉底），不用 -1e9 冒充数值 */
  function sortVal(r) {
    if (S.sort === "chg") return isNum(r.chg) ? r.chg : null;
    if (S.sort === "acc") return isNum(r.acc) ? r.acc : null;
    if (S.sort === "k5" || S.sort === "k20") {
      var N = S.sort === "k5" ? 5 : 20, c = klCell(r, N);
      return c && isNum(c.one) ? c.one : null;
    }
    /* v1.60.584：按「实际首日 − 样本期望」的百分点排——降序=跑赢最多在上，升序=跑输最多在上 */
    if (S.sort === "exc") return excOf(r);
    return null;
  }
  function sortRows(arr) {
    arr.sort(function (a, b) {
      var pa = stOf(a).k, pb = stOf(b).k;
      /* 三档排序：招股中（能打）→ 待上市（等挂牌）→ 已上市/已截止。同日按上市日升序 */
      var rank = function (k) { return (k === "open" || k === "today") ? 0 : (k === "pending" ? 1 : 2); };
      var ga = rank(pa), gb = rank(pb);
      if (ga !== gb) return ga - gb;
      /* v1.60.581：四颗可比值排序统一出口，方向按 S.sortDir（再点同一颗胶囊切一次）。
         缺值（没有涨幅 / 没有日K / 还没走到那一天）永远沉底，升序也不例外——它不是一个「很小」的数 */
      if (S.sort !== "list") {
        var va = sortVal(a), vb = sortVal(b), asc = S.sortDir === "asc";
        if (va !== null && vb !== null) {
          if (va !== vb) return asc ? (va - vb) : (vb - va);
        } else if (va === null && vb !== null) return 1;
        else if (va !== null && vb === null) return -1;
      }
      var da = a.list || a.date || "9999", db = b.list || b.date || "9999";
      if (da !== db) return da < db ? -1 : 1;
      return (a.code || a.sym || "") < (b.code || b.sym || "") ? -1 : 1;
    });
    return arr;
  }

  /* ---------------- 渲染 ---------------- */
  function kvHtml(r) {
    var c = [];
    function k(label, val, cls) { c.push("<div><u>" + label + "</u><b" + (cls ? ' class="' + cls + '"' : "") + ">" + val + "</b></div>"); }
    /* v1.60.580 卡内信息只留 4 格：一眼能扫完的发行参数；日期/板块/市值挪到卡头下的 ipo-meta，
       表现类数据挪进收益带（预估带 est-band / 真实带 ipo-real），一个卡里三段互不重复 */
    if (r.mkt === "us") {
      k("招股价", isNum(r.price) ? "$" + num2(r.price) : (esc(r.priceTxt) || "—"));
      k("发行股数", isNum(r.shares) ? (r.shares / 1e6).toFixed(1) + " 百万" : "—");
      k("募资", isNum(r.dollars) ? "$" + (r.dollars / 1e6).toFixed(0) + " 百万" : "—");
      k("定价日", r.date ? esc(r.date.slice(5)) : "待定");
      return c.join("");
    }
    if (r.st === "open" || r.st === "pending") {
      k("招股价", r.offerTxt ? esc(r.offerTxt.replace(/\s*[-–~]\s*/g, "–")) + " 港元" : "待定");
      k("每手股数", isNum(r.lot) ? r.lot + " 股" : "—");
      k("一手成本", isNum(r.entry) ? num2(r.entry) + " 港元" : "—");
      if (r.st === "pending") k("上市日", r.list ? esc(r.list.slice(5)) : "待定");
      else k("样本中签率", isNum(S.stat && S.stat.lot1Med) ? S.stat.lot1Med.toFixed(1) + "%" : "—");
      return c.join("");
    }
    k("招股价", isNum(r.offer) ? num2(r.offer) + " 港元" : "—");
    k("上市价", isNum(r.listPx) ? num2(r.listPx) + " 港元" : "—");
    k("每手股数", isNum(r.lot) ? r.lot + " 股" : "—");
    k("现价", isNum(r.last) ? num2(r.last) + " 港元" : "—");
    return c.join("");
  }
  /* 卡头下的一行小字：日期、板块、市值这类「读一眼就够」的元信息 */
  function metaHtml(r) {
    var s = [];
    if (r.mkt === "us") {
      /* 交易所已经在卡头 chip 里（NASDAQ / NYSE），元信息行只补价格状态 */
      if (!isNum(r.last)) s.push("<span>暂无实时价对照</span>");
      return s.length ? '<div class="ipo-meta">' + s.join("") + "</div>" : "";
    }
    if (r.st === "open" || r.st === "pending") {
      s.push("<span>招股截止 <b>" + (r.close ? esc(r.close.slice(5)) : "待定") + "</b></span>");
      if (r.st === "pending" && r.grey) s.push("<span>暗盘 " + esc(r.grey.slice(5)) + "</span>");
      if (r.list) s.push("<span>上市 " + esc(r.list.slice(5)) + "</span>");
      if (r.ind) s.push("<span>" + esc(r.ind) + "</span>");
      return '<div class="ipo-meta">' + s.join("") + "</div>";
    }
    s.push("<span>上市 <b>" + (r.list ? esc(r.list.slice(5)) : "—") + "</b></span>");
    if (r.midLots && r.midLots !== "N/A") s.push("<span>稳中一手 " + esc(r.midLots) + "</span>");
    if (r.capTxt && !/N\/A/i.test(r.capTxt)) s.push("<span>市值 " + esc(r.capTxt) + " 亿</span>");
    return '<div class="ipo-meta">' + s.join("") + "</div>";
  }
  /* 一手成本：优先用券商口径入场费（含佣金征费），没有就用 招股价 × 每手股数 */
  function oneCost(r) {
    if (isNum(r.entry) && r.entry > 0) return r.entry;
    if (isNum(r.offer) && isNum(r.lot) && r.offer > 0 && r.lot > 0) return r.offer * r.lot;
    return NaN;
  }
  /* v1.60.580：已上市的首日涨幅有两个来源——
     ① AAStocks 的「首日表现」列（真实收盘，src=close）；
     ② 首日收盘还没出（当天刚上市的票该列是 N/A）时，用「上市价」对「招股价」折算（src=open，是开市价不是收盘）。
     都不成立就返回 null，卡面写「待出」并说清缺什么，而不是只给一个「—」。 */
  function firstOf(r) {
    if (isNum(r.chg)) return { pct: r.chg, src: "close" };
    if (isNum(r.listPx) && isNum(r.offer) && r.offer > 0) return { pct: (r.listPx / r.offer - 1) * 100, src: "open" };
    return null;
  }

  /* 真实表现带：港股已上市给首日收盘，美股已定价只给现价相对招股价，都不叫预估 */
  function realBand(r) {
    if (r.mkt === "us") {
      if (r.st !== "priced") return "";
      if (!isNum(r.last)) {
        return '<div class="ipo-real est-band"><div class="eb-main"><u>相对招股价 · 实时</u><b>—</b>' +
          '<small class="rng">暂无实时价对照；纳斯达克日历不给首日收盘，这里永远不是首日涨幅</small></div></div>';
      }
      var perShare = r.last - r.price, per100 = perShare * 100;
      return '<div class="ipo-real est-band"><div class="eb-main"><u>相对招股价 · 实时</u><b class="' + mvCls(r.acc) + '">' + pct(r.acc) + '</b>' +
        '<small class="rng">招股 $' + num2(r.price) + ' → 现 $' + num2(r.last) + '，不是首日涨幅（纳斯达克日历不给首日收盘）</small>' +
        '<small class="rng ipo-real-money">每股 <b class="' + mvCls(perShare) + '">' + (perShare >= 0 ? "+" : "−") + "$" +
        Math.abs(perShare).toFixed(2) + '</b> · 按 100 股 <b class="' + mvCls(per100) + '">' + (per100 >= 0 ? "+" : "−") + "$" +
        Math.abs(per100).toFixed(0) + '</b>（美股无统一认购单位，这是等比折算不是报价）</small></div></div>';
    }
    if (r.st !== "listed") return "";
    var cost = oneCost(r), first = firstOf(r);
    var one = first && isNum(cost) ? cost * first.pct / 100 : NaN;
    var accOne = isNum(r.acc) && isNum(cost) ? cost * r.acc / 100 : NaN;
    var tt = first ? (first.src === "close" ? "首日表现 · 真实收盘" : "开市表现 · 按上市价折算") : "首日表现 · 待出";
    var px = '<small class="rng">上市价 ' + (isNum(r.listPx) ? num2(r.listPx) + " 港元" : "—") +
      " · 招股价 " + (isNum(r.offer) ? num2(r.offer) + " 港元" : "—") + '</small>';
    var why = first
      ? (first.src === "open" ? '<small class="rng">AAStocks 的「首日表现」列还是 N/A（当天刚上市、收盘未出），这一格按「上市价（开市价）」对招股价折算，不是首日收盘涨幅；收盘出来会自动换成真实值</small>' : "")
      : '<small class="rng">AAStocks 这一行「首日表现」与「上市价」都还是 N/A（发行价没进这张表，不一定是今天挂牌），首日涨幅与一手金额都折不出来；累积表现照常给</small>';
    var money1 = isNum(one)
      ? '<small class="rng ipo-real-money ipo-money">' + (first.src === "close" ? "首日一手收益 " : "开市一手 ") +
        '<b class="' + mvCls(one) + '">' + moneyFlat(one) + '</b>（' + (one === 0 ? "持平，" : "") + "一手成本 " + num2(cost) + " 港元" +
        (isNum(r.entry) ? " · 入场费" : (isNum(r.lot) ? " · " + r.lot + " 股" : "")) + '）</small>'
      : (first ? "" : '<small class="rng ipo-real-money">一手金额缺招股价或每手股数，暂折不出来</small>');
    var money2 = isNum(accOne)
      ? '<small class="rng ipo-real-money ipo-money">持有至今一手 ' +
        '<b class="' + mvCls(accOne) + '">' + moneyFlat(accOne) + '</b>（' + (accOne === 0 ? "持平，" : "") + "按累积表现 " + pct(r.acc) +
        ' 折算' + (isNum(r.last) ? "，现价 " + num2(r.last) + " 港元" : "") + " · 一手成本 " + num2(cost) + ' 港元）</small>'
      : "";
    /* v1.60.597：上面两条金额都是毛口径（一手成本只含买入端）。这里给一行「扣费后」，
       把首日与持有至今各再扣一次卖出端费用，量级 = 一手成本 × NET_FEE。 */
    var feeOne = isNum(cost) ? cost * NET_FEE / 100 : NaN;
    var netOne = isNum(one) && isNum(feeOne) ? one - feeOne : NaN;
    var netAcc = isNum(accOne) && isNum(feeOne) ? accOne - feeOne : NaN;
    var netMoney = "";
    if (isNum(netOne) || isNum(netAcc)) {
      var parts = [];
      if (isNum(netOne)) parts.push((first && first.src === "close" ? "首日" : "开市") + ' <b class="' + mvCls(netOne) + '">' + moneyFlat(netOne) + '</b>');
      if (isNum(netAcc)) parts.push('持有至今 <b class="' + mvCls(netAcc) + '">' + moneyFlat(netAcc) + '</b>');
      netMoney = '<small class="rng ipo-real-money eb-net ipo-net-one">扣费后到手：' + parts.join(" · ") +
        '（卖出端再扣 <b>' + num2(feeOne) + '</b> 港元，即 ' + NET_FEE + ' 个点；上面两条仍是毛口径）</small>';
    }
    /* v1.60.580：上市后第 5 / 10 / 20 / 30 个交易日的一手（腾讯日K 未复权收盘，不是任何预估）。
       四格并排：到了的给金额 + 当日收盘，没到的格写还差几个交易日——比两条长句更好扫，也不留空。 */
    var kl = klOf(r), klLine = "";
    if (kl) {
      var hs = klHors(), vals = [], cells = [], hi, cl;
      var canOne = isNum(oneCost(r)) && isNum(r.offer) && r.offer > 0;
      for (hi = 0; hi < hs.length; hi++) {
        cl = klCell(r, hs[hi]);
        vals.push(cl ? cl.one : NaN);
      }
      var fmt = klAmt(vals);
      /* v1.60.581：比出四格里最高的那一格，打「最佳」角标（一格独苗不比，见 klBest） */
      var bestOne = null, nValid = 0, bi;
      for (bi = 0; bi < vals.length; bi++) if (isNum(vals[bi])) { nValid++; if (bestOne === null || vals[bi] > bestOne) bestOne = vals[bi]; }
      for (hi = 0; hi < hs.length; hi++) {
        var N = hs[hi], v = vals[hi], c = kl["d" + N];
        if (isNum(v)) {
          var isBest = nValid >= 2 && v === bestOne;
          cells.push('<span class="kl4-i' + (isBest ? ' best' : '') + '"><u>' + N + ' 日</u><b class="' + mvCls(v) + '">' + fmt(v) +
            '</b><i>收 ' + num2(c) + '</i><em class="kl4-badge">' + (isBest ? (v < 0 ? '亏最少' : '最佳') : '') + '</em></span>');
        } else {
          /* 注意：这里必须用新名字。var 是函数作用域，叫 why 会把收益带外层「首日来源说明」覆盖掉，
             表现是卡面上凭空多出一行「差 N 天」，而真正的说明文字消失（v580 首轮截图即此） */
          var need = N - (kl.n || 0), whyOff;
          /* 折不出一手（整行缺发行价 / 缺每手股数）与「还没走到这一天」是两回事，文案要分开 */
          if (!canOne) whyOff = "缺发行价";
          else if (need > 0) whyOff = "差 " + need + " 天";
          else whyOff = "缺这根日K";
          cells.push('<span class="kl4-i off"><u>' + N + ' 日</u><b>—</b><i>' + whyOff + '</i><em class="kl4-badge"></em></span>');
        }
      }
      klLine = '<div class="ipo-kl4 ipo-money"><div class="kl4-h"><span>上市后第 N 个交易日 · 一手盈亏（港元）</span>' +
        '<span class="kl4-n">已走 <b>' + kl.n + '</b> 天</span></div>' +
        (kl.n < 5 ? '<div class="kl4-tip">不满 5 个交易日，四格都要等（上面已走 ' + kl.n + ' 天）</div>' : '') +
        '<div class="kl4-g">' + cells.join("") + '</div></div>';
    }
    return '<div class="ipo-real est-band"><div class="eb-main"><u>' + tt + '</u>' +
      (first ? '<b class="' + mvCls(first.pct) + '">' + pct(first.pct) + '</b>' : '<b class="mwait">还没出</b>') + px + why + money1 + money2 + netMoney + klLine + '</div>' +
      '<div class="eb-side"><div><u>累积表现（至今）</u><b class="' + mvCls(r.acc) + '">' + pct(r.acc) + '</b></div>' +
      '<div><u>一手中签率</u><b>' + (isNum(r.lot1) ? r.lot1.toFixed(1) + "%" : "—") + '</b></div></div>' +
      '<div class="ipo-est-flags">超额倍数 ' + (isNum(r.over) ? r.over.toFixed(1) + " 倍" : "—") + '</div></div>';
  }
  function rowHtml(r0) {
    var r = ovrApply(r0);                       /* v1.60.619：手填的超额倍数 / 暗盘价在这里生效 */
    var st = stOf(r), w = wHas(r);
    var cls = "cb-pre-row ipo-one ipo-row s-" + ((st.k === "listed" || st.k === "closed") ? "acc" : "apply");
    var tag = r.mkt === "us"
      ? ((r.exch || "").indexOf("NASDAQ") >= 0 ? "NASDAQ" : (r.exch || "美股"))
      : (r.st === "open" ? "港股 · 招股中"
        : (r.st === "pending" ? "港股 · 待上市" : "港股 · " + (r.board || "主板")));
    var id = r.code || r.sym || "";
    var nm = r.mkt === "us" ? shortName(r.name || id, 26) : (r.name || id);
    return '<div class="' + cls + '">' +
      '<div class="cb-h"><b title="' + esc(r.name || id) + '">' + esc(nm) + "</b>" +
      '<i class="cb-tag ipo-b">' + esc(tag) + "</i>" +
      '<i class="cb-stage st-' + (st.k === "today" ? "apply" : "reg") + '">' + esc(st.t) + "</i>" +
      "<small>" + esc(id) + "</small>" + excBadge(r) +
      '<button class="cb-star' + (w ? " on" : "") + '" data-hipowatch="' + esc((r.mkt === "us" ? "us:" : "hk:") + id) + '" aria-label="' +
      (w ? "取消关注" : "关注这只新股") + '">' + (w ? "★" : "☆") + "</button></div>" +
      '<div class="cb-kv">' + kvHtml(r) + "</div>" + metaHtml(r) +
      ((r.st === "open" || r.st === "pending")
        ? (expectHtml(r) || estHtml(r) || (r.noPx ? '<div class="ipo-real est-band"><div class="eb-main"><u>还没定价</u><b>—</b>' +
          '<small class="rng">AAStocks 还没出这只票的招股价与入场费（时间表只有上市日）。等公司简介那张表出现，金额行会自动补上</small></div></div>' : ""))
        : (realBand(r) + estListedHtml(r) + fwdHtml(r) + excDetail(r))) + "</div>";
  }
  function refList() {
    if (S.mkt === "us") return S.us.filter(function (r) { return r.st === "priced" && isNum(r.acc); })
      .sort(function (a, b) { return b.acc - a.acc; });
    return S.listed.filter(function (r) { return isNum(r.chg); }).sort(function (a, b) { return b.chg - a.chg; });
  }
  function refHtml() {
    var L = refList();
    if (!L.length) return { head: "", body: "" };
    var show = S.refOpen ? L : L.slice(0, 6);
    var cards = show.map(function (r) {
      if (r.mkt === "us") {
        var ps = isNum(r.last) && isNum(r.price) ? r.last - r.price : NaN;
        return '<div class="ipo-refc"><div class="ipo-refc-h"><b title="' + esc(r.name || r.sym) + '">' + esc(shortName(r.name || r.sym, 16)) + "</b>" +
          '<i class="cb-tag ipo-b">美股</i></div>' +
          '<div class="ipo-refc-chg ' + mvCls(r.acc) + '">' + pct(r.acc) + "</div>" +
          (isNum(ps) ? '<div class="ipo-refc-money ' + mvCls(ps) + '">每股 ' + (ps >= 0 ? "+" : "−") + "$" + Math.abs(ps).toFixed(2) + "</div>" : "") +
          '<div class="ipo-refc-kv"><span>定价 ' + esc(String(r.date || "").slice(5)) + "</span>" +
          (isNum(r.price) ? "<span>招股 $" + num2(r.price) + "</span>" : "") +
          (isNum(r.last) ? "<span>现 $" + num2(r.last) + "</span>" : "") + "</div></div>";
      }
      var one = isNum(r.chg) && isNum(oneCost(r)) ? oneCost(r) * r.chg / 100 : NaN;
      return '<div class="ipo-refc"><div class="ipo-refc-h"><b>' + esc(r.name || r.code) + "</b>" +
        '<i class="cb-tag ipo-b">' + esc(r.board || "主板") + "</i></div>" +
        '<div class="ipo-refc-chg ' + mvCls(r.chg) + '">' + pct(r.chg) + "</div>" +
        (isNum(one) ? '<div class="ipo-refc-money ' + mvCls(one) + '">一手 ' + money(one, "港元") + "</div>" : "") +
        '<div class="ipo-refc-kv"><span>上市 ' + esc(String(r.list || "").slice(5)) + "</span>" +
        (isNum(r.offer) ? "<span>招股 " + num2(r.offer) + "</span>" : "") +
        (isNum(r.lot) ? "<span>" + r.lot + " 股/手</span>" : "") +
        (isNum(r.lot1) ? "<span>中签 " + r.lot1.toFixed(1) + "%</span>" : "") + "</div></div>";
    }).join("");
    var more = L.length > 6 ? '<button class="ipo-refmore" id="hipoRefMore">' +
      (S.refOpen ? "收起，只看前 6 只" : "展开全部 " + L.length + " 只") + "</button>" : "";
    var head = S.mkt === "us"
      ? "参考记录 <small>近三个月已定价 " + L.length + " 只 · 按现价相对招股价排 · 不是首日涨幅</small>"
      : "参考记录 <small>AAStocks 已上市 " + S.poolPages + " 页 " + L.length + " 只（覆盖近 " + poolDays() + " 天）· 按首日表现排 · 全是真实收盘</small>";
    return { head: head, body: cards + more };
  }
  function sumHtml() {
    var st = S.stat;
    var cls = function (v) { return !isNum(v) ? "vflat" : (v > 0 ? "vhot" : (v < 0 ? "vwarn" : "vflat")); };
    var grid = function (cards, note) {
      return '<div class="ipo-statgrid">' + cards.map(function (c) {
        return '<div class="ipo-statcard"><u>' + esc(c.k) + '</u><b class="' + (c.c || "") + '">' + esc(c.v) + "</b></div>";
      }).join("") + "</div>" + (note ? '<div class="ipo-statnote">' + note + "</div>" : "");
    };
    if (S.mkt === "us") {
      var u = st && st.us;
      if (!u || !u.n) return '<span class="cb-empty">美股已定价票暂时没有拿到实时价对照。</span>';
      var upcoming = S.us.filter(function (r) { return r.st === "upcoming"; }).length;
      return grid([
        { k: "美股已定价", v: u.n + " 只", c: "" },
        { k: "待定价", v: upcoming + " 只", c: upcoming > 0 ? "vhot" : "vflat" },
        { k: "现价相对招股价 中位", v: pct(u.med), c: cls(u.med) },
        { k: "高于招股价", v: u.up + " 只", c: u.up > 0 ? "vhot" : "vflat" },
        { k: "低于招股价", v: u.down + " 只", c: u.down > 0 ? "vwarn" : "vflat" }
      ], "多为 SPAC/单元。这里给的是<b>实时累计</b>，不是首日涨幅——纳斯达克日历不含首日收盘。");
    }
    if (!st || !st.n) return "";
    var hkd = function (v) { return Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ","); };
    /* v1.60.590：卡面是「可算只数」，池子里还有首日收盘缺失的票——两个数不一致要当卡说清 */
    var poolNote = function () {
      var total = (S.listed || []).length, miss = total - st.n;
      if (!total) return "";
      return "池子 " + total + " 只" + (miss > 0 ? "（" + miss + " 只首日收盘缺失，不进分位）" : "") + " · ";
    };
    /* v1.60.580：成本与预估按档拆卡——「在招」「待上市」两张表混在一张卡里，
       12-16 真实数据（在招 0、待上市 1）会读成「在招一手成本 —」这种自相矛盾的卡 */
    var feeOf = function (arr) {
      var f = arr.map(function (r) { return oneCost(r); }).filter(isNum);
      if (!f.length) return "—";
      f.sort(function (a, b) { return a - b; });
      return (f.length > 1 ? hkd(f[0]) + " ~ " + hkd(f[f.length - 1]) : hkd(f[0])) + " 港元";
    };
    var oneOf = function (arr) {
      return arr.map(function (r) { var e = estOf(r); return e ? e.mid : NaN; }).filter(isNum);
    };
    var openN = (S.open || []).length, pendN = (S.pending || []).length;
    var money4 = [
      { k: "在招一手成本", v: feeOf(S.open || []), c: "" },
      { k: "在招预估一手收益", v: "—", c: "vflat" },
      { k: "待上市一手成本", v: feeOf(S.pending || []), c: "" },
      { k: "待上市预估一手收益", v: "—", c: "vflat" }
    ];
    var opO = oneOf(S.open || []), opP = oneOf(S.pending || []);
    /* v1.60.599：这一档一张票都没有成本时，金额卡不能只剩「—」——改报涨幅期望（不依赖一手成本），
       卡名同步改成「预估涨幅」，读者一眼知道差的是金额、不是整条预估 */
    var pctOf = function (arr) { return arr.map(function (r) { var e = estOf(r); return e ? e.mainP : NaN; }).filter(isNum); };
    var opOPct = pctOf(S.open || []), opPPct = pctOf(S.pending || []);
    money4[1].v = opO.length ? money(med(opO), "港元") : (opOPct.length ? pct(med(opOPct)) : "—");
    money4[1].c = opO.length ? cls(med(opO)) : (opOPct.length ? cls(med(opOPct)) : "vflat");
    money4[3].v = opP.length ? money(med(opP), "港元") : (opPPct.length ? pct(med(opPPct)) : "—");
    money4[3].c = opP.length ? cls(med(opP)) : (opPPct.length ? cls(med(opPPct)) : "vflat");
    if (!opO.length && opOPct.length) money4[1].k = "在招预估涨幅（金额待定价）";
    if (!opP.length && opPPct.length) money4[3].k = "待上市预估涨幅（金额待定价）";
    /* 两档都有票：四张卡都出；只有一档：只出那一档（不摆「—」）；两档都空：合成一张「在途」卡说明当前没在跑的票 */
    var moneyCards = (openN && pendN) ? money4
      : openN ? [money4[0], money4[1]]
      : pendN ? [money4[2], money4[3]]
      : [{ k: "在途一手成本", v: "—", c: "" }, { k: "在途预估一手收益", v: "—", c: "vflat" }];
    var lstOne = (S.listed || []).map(function (r) { var c = oneCost(r); return isNum(c) && isNum(r.chg) ? c * r.chg / 100 : NaN; }).filter(isNum);
    /* v1.60.580：首日一手只覆盖「收盘已出」的票；「持有至今一手」用累积表现 × 一手成本，19/20 只都算得出，
       这样已上市档给出的金额不止首日那一格 */
    var lstCur = (S.listed || []).map(function (r) { var c = oneCost(r); return isNum(c) && isNum(r.acc) ? c * r.acc / 100 : NaN; }).filter(isNum);
    var lstCurUp = lstCur.filter(function (v) { return v > 0; }).length;
    /* v1.60.580：已递表只报计数——这一档连招股价都没有，摆金额就是编
       v1.60.580：再补一张「已过聆讯」，那是全册里最接近能打的部分（聆讯后资料集已挂网，等定价） */
    var filedN = (S.filed || []).length, phipN = 0;
    (S.filed || []).forEach(function (r) { if (r.phip) phipN++; });
    var filedCard = filedN
      ? [{ k: "已递表", v: filedN + " 只", c: "vflat" }].concat(
        phipN ? [{ k: "已过聆讯", v: phipN + " 只", c: "vhot" }] : [])
      : [];
    return grid([
      { k: "近 " + poolDays() + " 天已上市", v: st.n + " 只", c: "" },
      { k: "待上市", v: S.pending.length + " 只", c: S.pending.length ? "vhot" : "vflat" },
      { k: "首日表现中位", v: pct(st.med), c: cls(st.med) },
      { k: "打平或亏损", v: isNum(st.down) ? st.down + " 只（" + Math.round(st.down / st.n * 100) + "%）" : "—", c: isNum(st.down) && st.down / st.n >= 0.4 ? "vwarn" : "vflat" },
      /* v1.60.591：涨了不等于赚——卖出端还要佣金，0.5 个点以内实际仍是亏 */
      { k: "扣费后仍赚（≥" + NET_FEE + "%）", v: isNum(st.netUp) ? st.netUp + " 只（" + Math.round(st.netUp / st.n * 100) + "%）" : "—", c: isNum(st.netUp) && st.netUp / st.n >= 0.5 ? "vhot" : "vflat" },
      { k: "扣费后真亏（<" + NET_FEE + "%）", v: isNum(st.netLoss) ? st.netLoss + " 只（" + Math.round(st.netLoss / st.n * 100) + "%）" : "—", c: isNum(st.netLoss) && st.netLoss / st.n >= 0.5 ? "vwarn" : "vflat" },
      { k: "区间", v: pct(st.min) + " ~ " + pct(st.max), c: "" },
      { k: "破发", v: st.broken + " 只", c: st.broken > 0 ? "vwarn" : "vflat" },
      { k: "零涨幅", v: st.flat + " 只", c: "vflat" },
      { k: "上涨", v: st.up + " 只", c: st.up > 0 ? "vhot" : "vflat" },
      { k: "上涨时中位", v: pct(st.upMed), c: cls(st.upMed) }
    ].concat(filedCard).concat(moneyCards).concat([
      { k: "已上市一手收益·截尾", v: lstOne.length ? money(tmean(lstOne), "港元") : "—", c: lstOne.length ? cls(tmean(lstOne)) : "vflat" },
      { k: "已上市当前一手·中位", v: lstCur.length ? money(med(lstCur), "港元") : "—", c: lstCur.length ? cls(med(lstCur)) : "vflat" },
      { k: "当前一手为正", v: lstCur.length ? lstCurUp + " 只（" + Math.round(lstCurUp / lstCur.length * 100) + "%）" : "—", c: lstCurUp > 0 ? "" : "vflat" },
      { k: "样本一手中签率中位", v: isNum(st.lot1Med) ? st.lot1Med.toFixed(1) + "%" : "—", c: "" },
      { k: "首日表现均值", v: pct(st.mean), c: cls(st.mean) }
    ]), poolNote() + esc(String(st.from).slice(5)) + " ~ " + esc(String(st.to).slice(5)) + " · 港股无涨跌幅限制，但定价贴市、首日平开很常见，别拿 A 股的中位套过来。");
  }

  /* v1.60.590：把「同批平均」整池回测一遍——池子里每只已上市票都按它自己的「剔除本票」口径
     算一次同批平均，再与真实首日收盘比，汇总出这条基线偏多少、命中多少。它回答「公式有没有
     系统性缺陷」，不是「某一只票该不该打」；单票离散本来就大，基线不偏也不等于能预测单票。 */
  function calibOf() {
    if (S.mkt !== "hk") return null;
    var L = (S.listed || []).filter(function (r) { return isNum(r.chg); });
    var gp = [], gv = [], hit = 0, n = 0, miss = 0;
    L.forEach(function (r) {
      var e = estOf(r);
      if (!e || !isNum(e.mainP) || !isNum(e.cost)) { miss++; return; }
      var d = r.chg - e.mainP;
      gp.push(d); gv.push(e.cost * d / 100);
      n++; if (d >= 0) hit++;
    });
    if (n < 8) return { n: n, miss: miss, thin: true };
    var meanOf = function (a) { return a.reduce(function (x, y) { return x + y; }, 0) / a.length; };
    var mn = function (v) { return (v >= 0 ? "+" : "\u2212") + Math.abs(v).toFixed(1); };
    return {
      n: n, miss: miss, thin: false, hit: hit,
      meanP: meanOf(gp), medP: med(gp), meanV: meanOf(gv), medV: med(gv),
      loP: quant(gp, 0.1), hiP: quant(gp, 0.9),
      best: Math.max.apply(null, gp), worst: Math.min.apply(null, gp), mn: mn
    };
  }
  function calibHtml() {
    var c = calibOf();
    if (!c) return "";
    if (c.thin) return '<div class="ipo-calib"><div class="ipo-calib-h">同批平均 · 整池回测</div>' +
      '<div class="ipo-calib-n">能算的只有 <b>' + c.n + '</b> 只，少于 8 只不出汇总——池子里缺发行价或首日收盘的票太多。' +
      '先看单卡的事后对照，别用这几只票的均值下结论。</div></div>';
    /* 判定用中位：均值会被个别暴涨票拉高（本页分位一贯拿中位 / 截尾当主口径） */
    var bias = c.medP < -1.5 ? "系统性<b>高估</b>" : (c.medP > 1.5 ? "系统性<b>低估</b>" : "<b>基本无偏</b>");
    var hitPct = Math.round(c.hit / c.n * 100);
    return '<div class="ipo-calib">' +
      '<div class="ipo-calib-h">同批平均 · 整池回测<i>每只票都按「剔除本票」算一次，再与真实首日收盘比</i></div>' +
      '<div class="ipo-calib-g">' +
      '<span><u>可比只数</u><b>' + c.n + ' 只</b><i>' + (c.miss ? "另 " + c.miss + " 只缺价/缺收盘" : "全池可算") + '</i></span>' +
      '<span><u>中位偏差 · 主判断</u><b class="' + mvCls(c.medP) + '">' + c.mn(c.medP) + ' 点</b><i>每手 ' + money(c.medV, "港元") + '</i></span>' +
      '<span><u>均值偏差 · 易被极端票拉高</u><b class="' + mvCls(c.meanP) + '">' + c.mn(c.meanP) + ' 点</b><i>每手 ' + money(c.meanV, "港元") + '</i></span>' +
      '<span><u>实际跑赢同批</u><b>' + c.hit + "/" + c.n + '</b><i>' + hitPct + '%</i></span>' +
      '</div>' +
      '<div class="ipo-calib-n">偏差 = 实际首日 − 同批平均，负数是同批平均把这一桶<b>高估</b>了。' +
      '这批 ' + c.n + ' 只：中位 ' + c.mn(c.medP) + ' 点、均值 ' + c.mn(c.meanP) + ' 点（被个别暴涨票拉高）、P10 ' + c.mn(c.loP) + ' / P90 ' + c.mn(c.hiP) +
      ' 点 → ' + bias + (Math.abs(c.medP) < 1.5 ? '' : '（中位 ' + Math.abs(c.medP).toFixed(1) + ' 点）') +
      '；单票跨度 ' + c.mn(c.worst) + ' ~ ' + c.mn(c.best) + ' 点，<b>离散远大于基线误差</b>——同批平均只能当量级参考，不构成单票预估。</div></div>';
  }
  /* v1.60.580：三百多条只能靠「展开更多」一页页翻太笨，给一个搜索框 + 板块胶囊。
     拆两段：工具栏一套（不随输入重绘，输入框才不失焦）+ 列表体一套（跟着关键词重绘）。 */
  function filedBase() {
    var q = String(S.filedQ || "").trim().toLowerCase();
    var bd = S.filedBoard || "all";
    return (S.filed || []).filter(function (r) {
      /* 三个桶互斥：主板(申请版本) / GEM / 已过聆讯；这样胶囊上的数字加起来正好等于在册总数 */
      if (bd === "gem" && !(r.board === "GEM" && !r.phip)) return false;
      if (bd === "main" && !(r.board !== "GEM" && !r.phip)) return false;
      if (bd === "phip" && !r.phip) return false;
      if (!q) return true;
      return [r.name, r.id, r.ev, r.board, r.evDate].join(" ").toLowerCase().indexOf(q) >= 0;
    });
  }
  /* v1.60.580：递表是滚动的，光看名字分不出新旧。按「最近一份文件日期」算天数，
     只做描述（近 30 天 / 近 90 天 / 90 天以上没更新），不对「是否失效」下判断。 */
  function ageDays(r) {
    var d = String(r.evDate || r.d || "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
    var t = new Date(d + "T00:00:00").getTime();
    if (!isFinite(t)) return null;
    return Math.floor((Date.now() - t) / 86400000);
  }
  function ageHit(r, age) {
    if (!age || age === "all") return true;
    var n = ageDays(r);
    if (n == null) return false;
    if (age === "d30") return n <= 30;
    if (age === "d90") return n <= 90;
    if (age === "old") return n > 90;
    return true;
  }
  function filedFiltered() {
    var age = S.filedAge || "all";
    return filedBase().filter(function (r) { return ageHit(r, age); });
  }
  function filedAgeCounts() {
    var b = filedBase(), c = { d30: 0, d90: 0, old: 0 };
    b.forEach(function (r) {
      var n = ageDays(r);
      if (n == null) return;
      if (n <= 30) c.d30++;
      if (n <= 90) c.d90++;
      if (n > 90) c.old++;
    });
    c.any = b.length;
    return c;
  }
  function filedCounts() {
    var phipN = 0, gemN = 0;
    (S.filed || []).forEach(function (r) { if (r.phip) phipN++; else if (r.board === "GEM") gemN++; });
    return { phip: phipN, gem: gemN, main: (S.filed || []).length - phipN - gemN };
  }
  function filedChipHtml() {
    var c = filedCounts(), bd = S.filedBoard || "all", ag = S.filedAge || "all", ac = filedAgeCounts();
    var chip = function (k, t) {
      return '<span class="cb-chip cb-chip-s' + (bd === k ? " on" : "") + '" data-hipofiledboard="' + k + '">' + t + "</span>";
    };
    var achip = function (k, t) {
      return '<span class="cb-chip cb-chip-s' + (ag === k ? " on" : "") + '" data-hipofiledage="' + k + '">' + t + "</span>";
    };
    return {
      board: chip("all", "全部 " + S.filed.length) + chip("main", "主板 " + c.main) +
        chip("gem", "GEM " + c.gem) + chip("phip", "已过聆讯 " + c.phip),
      age: achip("all", "不限 " + ac.any) + achip("d30", "30 天内 " + ac.d30) +
        achip("d90", "90 天内 " + ac.d90) + achip("old", "超 90 天 " + ac.old)
    };
  }
  function filedHeadHtml() {
    var ch = filedChipHtml();
    return '<div class="ipo-tool ipo-filedtool">' +
      '<div class="ipo-tool-h"><b>找一只</b><span class="ipo-tool-s">公司名 / 档案号 / 文件类型，输入即筛</span></div>' +
      '<input class="ipo-filedq" id="hipoFiledQ" type="search" autocomplete="off" autocorrect="off" spellcheck="false" ' +
      'placeholder="例如：曦華、108616、聆訊後" value="' + esc(S.filedQ || "") + '">' +
      '<div class="ipo-tgc ipo-filedchips" id="hipoFiledBoard">' + ch.board + "</div>" +
      '<div class="ipo-tgc ipo-filedchips" id="hipoFiledAge">' + ch.age + "</div></div>";
  }
  function filedBodyHtml() {
    var N = S.filed.length, c = filedCounts();
    var q = String(S.filedQ || "").trim(), bd = S.filedBoard || "all", ag = S.filedAge || "all";
    var list = filedFiltered(), M = list.length, lim = Math.min(S.filedLimit || 40, M);
    var show = list.slice(0, lim);
    var scope = bd === "gem" ? "GEM" : bd === "main" ? "主板" : bd === "phip" ? "已过聆讯" : "";
    var ageLbl = ag === "d30" ? "30 天内" : ag === "d90" ? "90 天内" : ag === "old" ? "超 90 天没更新" : "";
    var head = (q || scope || ageLbl)
      ? '<div class="cb-banner">港交所「申请版本」在册 <b>' + N + " 只</b>" +
        (scope ? "，按「" + scope + "」" : "") + (ageLbl ? "，时间窗「" + esc(ageLbl) + "」" : "") +
        (q ? "，关键词「" + esc(q) + "」" : "") +
        "筛出 <b>" + M + " 只</b>。" +
        (M ? "" : "放宽条件、点「不限」或「全部」回到整册，或换个词再搜。") + "这一档没有招股价与每手，<b>不出金额、不排预估</b>。</div>"
      : '<div class="cb-banner">港交所「申请版本」在册 <b>' + N + " 只</b>（主板 " + c.main + " · GEM " + c.gem +
        " · 已过聆讯 " + c.phip + "）。这一档只有「谁递了表、最近一份文件是什么」，招股价与每手都还没定，所以<b>不出金额、不排预估</b>——真能打新要等它进「招股中」。</div>";
    var msg0 = S.filedMsg ? '<div class="cb-banner ipo-filedmsg">' + esc(S.filedMsg) + "</div>" : "";
    if (!M) return head + msg0;
    var cards = show.map(function (r) {
      var dt = r.evDate || r.d;
      /* 这一档没有发行参数，就别摆 4 格 KV（「聆訊後資料集（第一次呈交）」在窄列里会被拆成三行）；
         一行元信息把「最近文件 · 日期 · 档案号」说完 */
      return '<div class="cb-pre-row ipo-one ipo-row s-apply">' +
        '<div class="cb-h"><b title="' + esc(r.name) + '">' + esc(r.name) + "</b>" +
        '<i class="cb-tag ipo-b">' + esc(r.board || "主板") + "</i>" +
        '<i class="cb-stage st-' + (r.phip ? "apply" : "reg") + '">' + (r.phip ? "已过聆讯" : "已递表") + "</i></div>" +
        '<div class="ipo-meta">最近文件：' + esc(r.ev || "—") + (dt ? " · " + esc(String(dt).slice(5)) : "") +
        (r.id ? " · 披露易档案 " + esc(String(r.id)) : "") +
        (r.doc ? '<b class="ipo-doclink" data-fileddoc="' + esc(r.doc) + '">看原文 PDF ↗</b>' : "") + "</div>" +
        '<div class="ipo-meta">' + (r.phip ? "聆讯后资料集已挂网，等招股价" : "申请版本在册，等聆讯") + "</div></div>";
    }).join("");
    var more = M > lim ? '<button class="ipo-refmore" id="hipoFiledMore">展开更多（还剩 ' + (M - lim) + " 只）</button>" : "";
    var note = '<div class="ipo-statnote">按最近文件日期倒序' + (q || scope ? "（当前是筛选结果）" : "") + "，先铺 " + lim + " 条" +
      (M > lim ? "；点下面的按钮继续展开" : "，已经是全部了") + "。</div>";
    return head + msg0 + cards + more + note;
  }
  function filedHtml() {
    return filedHeadHtml() + '<div id="hipoFiledBody">' + filedBodyHtml() + "</div>";
  }

  function paint() {
    var host = $("hipoList"); if (!host) return;
    /* v1.60.589：口径与提示里的「近 X 天」是一次性渲染的，池子跨度后到——每次重绘都同步一次 */
    var pdv = poolDays();
    ["hipoCalfDays", "hipoCalfDays2", "hipoCalfDays3", "hipoHintDays"].forEach(function (id) { var el = $(id); if (el) el.textContent = pdv; });
    var badge = $("hipoBadge");
    var sum = $("hipoSum"); if (sum) sum.innerHTML = sumHtml();
      var cal = $("hipoCalib"); if (cal) cal.innerHTML = calibHtml();
    var rHead = $("hipoRefHead"), rBody = $("hipoRef"), rSec = $("hipoRefSec");
    if (rHead && rBody) {
      var RH = refHtml(); rHead.innerHTML = RH.head; rBody.innerHTML = RH.body;
      if (rSec) rSec.style.display = RH.body ? "" : "none";
    }
    /* v1.60.580：已递表单独一条渲染色：三百多条不进主列表（会淹没前三档），只在勾了「只看已递表」时铺开 */
    var filedMode = (S.mkt === "hk" && S.filter === "filed");
    if (filedMode) {
      if (badge) badge.textContent = S.busy ? "取数中" : (S.filed.length ? S.filed.length + " 只" : (S.err ? "取数失败" : "0 只"));
      if (S.busy && !S.filed.length) {
        host.innerHTML = '<div class="cb-empty">正在抓港交所「申请版本」索引（单条请求最多等 12 秒）…</div>';
        return;
      }
      if (!S.filed.length) {
        host.innerHTML = S.err
          ? '<div class="cb-empty ipo-err">取数失败：' + esc(S.err) + '<br><button class="cb-run" id="hipoRetry">重试抓取</button></div>'
          : '<div class="cb-empty">港交所申请版本索引里没拿到条目。点上面的「重新抓取」再试；这份索引是 /ncms/json/eds/appactive_app_sehk_c.json。</div>';
        bindRetry();
        return;
      }
      host.innerHTML = filedHtml();
      bindFiled();
      /* 已递表这一屏不该拖着「参考记录」——那是已上市首日表现的对照，和递表名单不是一件事 */
      if (rSec) rSec.style.display = "none";
      return;
    }
    var arr = sortRows(listFor());
    if (badge) {
      var tot = S.mkt === "hk" ? (S.open.length + S.pending.length + S.listed.length) : S.us.length;
      badge.textContent = S.busy ? "取数中"
        : (S.err && !arr.length) ? "取数失败"
        : (arr.length === tot ? tot + " 只" : arr.length + " / " + tot + " 只");
    }
    var banner = "";
    if (S.cache && S.ts) banner = '<div class="cb-banner">离线快照 · 抓取于 ' + esc(new Date(S.ts).toLocaleString("zh-CN", { hour12: false }).slice(5, 16)) +
      "：下面是上次成功抓到的清单，不是实时数据。</div>";
    /* v1.60.580：空态分四种，别再一律说「换窗口」——用户看到「取数中」却读到「没有行程」是最糟的组合 */
    if (!arr.length) {
      var mk = S.mkt === "hk" ? "港股" : "美股";
      if (S.busy) {
        host.innerHTML = banner + '<div class="cb-empty">正在抓 ' + mk + " 清单（单条请求最多等 12 秒，超时会直接报错）…</div>";
        return;
      }
      if (S.err) {
        host.innerHTML = banner + '<div class="cb-empty ipo-err">取数失败：' + esc(S.err) +
          '<br><button class="cb-run" id="hipoRetry">重试抓取</button>' +
          '<br><i class="ipo-empty-tip">若是手机没有网络，先联网再点重试；桌面 EXE 走本机直连，通常比手机稳。</i></div>';
        bindRetry();
        return;
      }
      if (!S.ts && !tot) {
        host.innerHTML = '<div class="cb-empty">还没抓过' + mk + "清单。点上面的「抓取港美股」开始。</div>";
        return;
      }
      host.innerHTML = banner + '<div class="cb-empty">这个窗口里没有' + mk + "新发行程" +
        (S.cache ? "（上面是上次的快照）" : "") + "。换「未来 30 天」或「全部」再看。</div>";
      return;
    }
    var note = "";
    if (S.mkt === "hk" && !S.open.length) {
      /* v1.60.580：以前这里只说「没有正在招股的票」，读起来像整页空；把待上市一起点名 */
      if (S.pending.length) {
        note = '<div class="cb-banner">现在港股没有正在招股的票（AAStocks 正在招股表为空），但还有 <b>' + S.pending.length +
          " 只待上市</b>——认购已截止、等挂牌，下面按上市日排在最前面；再往下是已上市的 " + S.listed.length + " 只。</div>";
      } else if (S.listed.length) {
        note = '<div class="cb-banner">现在港股没有正在招股的票（AAStocks 正在招股表为空），待上市表也是空的（就是没有「认购已截止、等挂牌」的票）。下面是最近已上市的 ' +
          S.listed.length + " 只，可以按首日表现排着看。</div>";
      }
    }
    host.innerHTML = note + (S.mkt === "hk" ? klSumHtml() : "") + banner + arr.map(rowHtml).join("");
  }
  function bindRetry() {
    var b = $("hipoRetry"); if (!b) return;
    b.onclick = function () { run(false); };
  }
  /* v1.60.580：搜索框单独绑——只重绘列表体，工具栏里的输入框不动，敲字才不会丢焦点 */
  function bindFiled() {
    var q = $("hipoFiledQ");
    if (!q) return;
    q.oninput = function () {
      S.filedQ = q.value; S.filedLimit = 40; S.filedMsg = "";
      /* v1.60.580：时间窗胶囊上的数字跟着关键词走，所以也一起刷（只换胶囊的 innerHTML，输入框不动） */
      var ch = filedChipHtml();
      var bb = $("hipoFiledBoard"), aa = $("hipoFiledAge");
      if (bb) bb.innerHTML = ch.board;
      if (aa) aa.innerHTML = ch.age;
      var b = $("hipoFiledBody"); if (b) b.innerHTML = filedBodyHtml();
    };
    q.onkeydown = function (e) {
      if (e.keyCode === 13) { q.blur(); e.preventDefault(); }
    };
  }

  function body() {
    return '<div class="card cb-card"><h2><span class="cb-h2b">港</span>港美股新股日历<i class="cb-badge cb-badge-soft" id="hipoBadge">—</i></h2>' +
      '<div class="cb-sub">港股走 AAStocks（上市时间表 / 即将上市 / 正在招股 / 已上市四张表：招股价 / 每手 / 入场费 / 招股截止 / 暗盘 / 上市日 / 中签率 / 首日表现）+ 港交所申请版本索引（已递表 / 已过聆讯的名字与文件日期），美股走纳斯达克官方日历。港股分「招股中 → 待上市 → 已上市 → 已递表」四档，前三档给一手预估，已递表只报名单与计数。</div>' +
      '<div class="ipo-tool" id="hipoTool">' +
      '<div class="ipo-tool-h"><b>筛选与排序</b><span class="ipo-tool-s">市场 / 窗口 / 显示 / 排序 / 卖出费率，点选即生效</span>' +
      '<button class="cb-run" id="hipoRun">抓取港美股</button></div>' +
      '<div class="ipo-tg"><u>市场</u><div class="ipo-tgc" id="hipoMktBar">' +
      '<span class="cb-chip on" data-hipomkt="hk">港股</span>' +
      '<span class="cb-chip" data-hipomkt="us">美股</span></div></div>' +
      '<div class="ipo-tg"><u>窗口</u><div class="ipo-tgc" id="hipoBar">' +
      '<span class="cb-chip on" data-hipowin="7">本周（7 天）</span>' +
      '<span class="cb-chip" data-hipowin="30">未来 30 天</span>' +
      '<span class="cb-chip" data-hipowin="9999">全部</span></div></div>' +
      '<div class="ipo-tg"><u>显示</u><div class="ipo-tgc" id="hipoFilterBar">' +
      '<span class="cb-chip" data-hipofilter="open">只看待申购</span>' +
      '<span class="cb-chip" data-hipofilter="pending">只看待上市</span>' +
      '<span class="cb-chip" data-hipofilter="listed">只看已上市</span>' +
      '<span class="cb-chip" data-hipofilter="filed">只看已递表</span>' +
      '<span class="cb-chip" data-hipofilter="watch">只看我关注的</span></div></div>' +
      '<div class="ipo-tg"><u>排序</u><div class="ipo-tgc" id="hipoSortBar">' +
      '<span class="cb-chip on" data-hiposort="list">上市/定价日</span>' +
      '<span class="cb-chip" data-hiposort="chg">首日表现</span>' +
      '<span class="cb-chip" data-hiposort="acc">当前收益</span>' +
      '<span class="cb-chip" data-hiposort="exc">较同批平均</span>' +
      '<span class="cb-chip" data-hiposort="k5">上市后 5 日</span>' +
      '<span class="cb-chip" data-hiposort="k20">上市后 20 日</span></div></div>' +
      '<div class="ipo-tg"><u>卖出费率</u><div class="ipo-tgc" id="hipoFeeBar">' +
      '<span class="cb-chip" data-hipofee="0.3">0.3 个点</span>' +
      '<span class="cb-chip on" data-hipofee="0.5">0.5 个点</span>' +
      '<span class="cb-chip" data-hipofee="0.8">0.8 个点</span>' +
      '<span class="cb-chip" data-hipofee="1">1.0 个点</span>' +
      '<i class="ipo-tg-s">卖出佣金 + 平台费，按你的券商选</i></div></div></div>' +
      '<div class="ipo-note" id="hipoNote"><div class="ipo-note-h">口径<i>数据源与算法，一眼看完</i></div>' +
      '<div class="ipo-note-b" id="hipoHint">港股「预计一手盈利」= 入场费 × 同板块近 <b id="hipoHintDays">' + poolDays() + '</b> 天已上市首日表现分位（中位作中枢、P10–P90 作区间），是量级参考不是报价；招股中与待上市都给金额，统计卡也按这两档各出一张「一手成本 / 预估收益」（只有一档有票就只出那一档，不摆「—」）；已上市给两条真实金额——<b>首日一手</b>（收盘已出）/ <b>持有至今一手</b>（按累积表现折算），都不是预估；美股只给发行信息与已定价票的实时对照。已递表（港交所申请版本索引）只报在册数与名单，没有招股价就不出金额。</div></div>' +
      '<div class="cb-sum ipo-sum" id="hipoSum"></div>' +
      '<div id="hipoCalib"></div>' +
      '<div id="hipoList"><div class="cb-empty">还没拉到港美股清单。点上面的「抓取港美股」。</div></div>' +
      '<div class="ipo-refsec" id="hipoRefSec" style="display:none">' +
      '<div class="ipo-refhead" id="hipoRefHead"></div><div class="ipo-refgrid" id="hipoRef"></div></div>' +
      '</div>' +
      '<div class="card"><h2 style="display:flex;align-items:center;gap:8px">港美股这块的口径<button class="cb-calfbtn" id="hipoCalfBtn">展开口径</button></h2><div class="cb-form" id="hipoCalfBody" style="display:none">' +
      '<b>1. 港股清单（四张表）</b>：AAStocks IPO 频道简中页——<code>mainpage.aspx</code>（正在招股：招股价 / 每手 / 入场费 / 招股截止 / 上市日 / 行业 / 今日截止标记）、<code>listedipo.aspx</code>（已上市：每页 20 行、按 <code>?page=2/3</code> 取前 3 页合并去重（最多 60 只，覆盖约半年），含超额倍数 / 稳中一手 / 中签率 / 现价 / 首日与累积表现）、<code>ipocalendar.aspx</code>（上市时间表：每票一行，<code>data-appclose</code> 招股截止 / <code>data-fixeddate</code> 定价 / <code>data-anndate</code> 公布 / <code>data-listdate</code> 上市，还带「今日上市」「N 日后上市」倒计时）、<code>upcomingipo/company-summary</code>（即将上市：公司 / 行业 / 招股价 / 每手 / 入场费 / 招股截止 / 暗盘日 / 上市日）。四页都是公开 HTML，不登录、不带 cookie。<br>' +
      '<b>1b. 三档怎么分</b>：只看两个日期——招股截止日与上市日。<b>招股中</b> = 截止日还没到（含今日截止）；<b>待上市</b> = 截止日已过、上市日还没到（认购结束了但还没挂牌，这一档过去整批消失过，v1.60.580 补上）；<b>已上市</b> = 上市日已到，且以已上市表里的真实收盘为准。同代号只留一条（招股表 &gt; 即将上市表），已上市表里有的不再重复。<br>' +
      '<b>2. 港股字段</b>：招股价 = 官方定价（招股中的票取区间中值 <code>(低+高)/2</code>）；每手股数是真实的「一手多少股」（50 / 100 / 500 / 2000 股都有）；<b>入场费</b>是券商口径的一手金额（含佣金与征费），它就是一手成本；首日表现 = 相对招股价的首日收盘涨幅；累积表现 = 相对招股价的最新涨幅；中签率 = 一手中签率（稳中一手那一档）。<br>' +
      '<b>3. 预计一手盈利</b>：只对「招股中 + 入场费已知」的票显示。算法：取同板块（GEM / 主板）近 <b id="hipoCalfDays">' + poolDays() + '</b> 天已上市样本的首日表现，样本不足 ' + EST_MIN + ' 只就退到全部港股样本，仍不足就<b>整段不出</b>；中位作中枢、P10–P90 作区间，一手盈利 = 入场费 × 涨幅。样本少于 8 只时脚注写「参考性偏弱」。<b>中签率同一行给出</b>——中不到签就没有这份盈利。<br>' +
      '<b>4. 港股为什么不给单点价</b>：香港新股首日没有涨跌幅限制，定价本身就是博弈结果（超购几千倍的票也能首日破发），历史中位只能告诉你「这个量级的一手大概什么结果」，不能告诉你这一只赚多少。所以只给<b>分布 + 区间 + 破发/零涨幅计数</b>。<br>' +
      '<b>5. 美股清单</b>：纳斯达克官方 IPO 日历 <code>api.nasdaq.com/api/ipo/calendar?date=YYYY-MM</code>，取当月与前后各一个月；<code>priced</code> 给已定价（代码 / 公司 / 交易所 / 招股价 / 发行股数 / 募资 / 定价日），<code>upcoming</code> 给待定价（预计定价日），<code>filed</code> / <code>withdrawn</code> 只计数不展示。<br>' +
      '<b>6. 美股为什么不出首日与预估</b>：这份日历只有<b>发行侧</b>数据，没有首日收盘；美股首日表现要靠逐只日线，而公开日线接口在 WebView 里不稳定（雅虎 403、东财 push2his 断连）。已定价的票用腾讯美股实时价算「现价相对招股价」的<b>累计</b>，并明确标成累计，<b>不冒充首日涨幅</b>。<br>' +
      '<b>7. 单位不可比</b>：港股一手是固定股数、一手成本含费用；美股无统一认购单位（各券商自定，常见最低 1 股），所以两边的一手盈利不能横向比较，本页也不做跨市场汇总。<br>' +
      '<b>8. 窗口 / 排序 / 关注</b>：窗口按上市日（港股）或定价日（美股）取 7 / 30 / 全部；显示档五颗——只看待申购、只看待上市、只看已上市、只看已递表、只看我关注，可叠；其中「只看已递表」是港交所独有的档，切到美股时这颗胶囊会隐藏（不再默默退化成窗口筛选）。排序六颗（v1.60.580 五颗，v1.60.584 加「较同批平均」）：<b>「上市/定价日」为默认</b>，招股中 → 待上市 → 已上市 三档依次下沉，同日按上市日升序；<b>「首日表现」</b>只对已上市且收盘已出的票有意义，没有涨幅的沉底；<b>「当前收益」</b>按累积表现排（当天挂牌、首日列还是 N/A 的票也能比，v1.60.580）；<b>「上市后 5 日」「上市后 20 日」</b>按第 5 / 第 20 个交易日的一手盈亏金额排——赚得最多的在最上面，<b>缺日K 或还没走到那一天的一律沉底</b>（不按 0 塞进中位）；v1.60.584 起<b>「较同批平均」</b>按「实际首日 − 样本主口径」的百分点排，<b>只对港股已上市有值</b>（美股 priced 没有首日收盘，一律沉底）。v1.60.581 起<b>同一颗胶囊再点一次切升序 / 降序</b>（选中那颗带 ↓ / ↑ 箭头）——升序时缺值照样沉底，它不是一个「很小的数」，而是一个「没有的数」；方向落盘 <code>chan_gp_sortdir581</code>。落盘键 <code>chan_gp_mkt560</code> / <code>chan_gp_sort560</code> / <code>chan_gp_open560</code> / <code>chan_gp_watch560</code> / 快照 <code>chan_gp_v1</code>（含待上市与已递表）。<br>' +
      '<b>9. 关注</b>：星标只存在本机（不联网、不上传），这一版<b>不推送</b>港股/美股提醒——港股没有像 A 股那样的统一中签号日，提醒容易变成噪音；要看就打开这一页。<br>' +
      '<b>10. 待上市的钱从哪来</b>：待上市的票已经有官方招股价区间、每手股数与入场费（即将上市表给的），所以照旧能折算一手金额；预估涨幅仍取近 <b id="hipoCalfDays2">' + poolDays() + '</b> 天已上市样本的分布（中位 / 10% 截尾均值）。它和招股中唯一的差别是<b>你已经认购不了</b>——这张卡只回答「手上这份中签值多少钱」，不是还能打的票。统计卡里这两档各出一张成本卡与预估卡：只有一档有票时另一张不摆「—」，两档都空才合成一张「在途」说明当前没有在跑的票。<br>' +
      '<b>11. 「已递表」这一档（v1.60.580 接上）</b>：数据来自港交所披露易的「申请版本」索引，页面 <code>app/appindex.html</code> 只是壳，真数据在 <code>/ncms/json/eds/</code> 下：<code>appactive_app_sehk_c.json</code>（主板处理中，12-16 实测 306 条）、<code>appactive_app_gem_c.json</code>（GEM 10 条）、<code>appactive_appphip_sehk_c.json</code>（聆讯后资料集 17 条 ≈ 已过聆讯在等招股）；<code>-c</code> 是繁体、改 <code>-e</code> 是英文。每条只给公司名、最近一份文件（<code>申請版本（第一次呈交）</code> / <code>（修訂版）</code> / <code>聆訊後資料集</code>）与文件日期，<b>没有招股价、没有每手、没有上市日</b>，所以这一档只出计数与名单：不折一手、不出预估、不参与排序与统计分位，也不塞进主列表（三百多条会淹没前三档），勾「只看已递表」才铺开，先铺 40 条、点「展开更多」继续加。<b>12-16 v1.60.580 补了「找一只」搜索框与板块胶囊</b>：关键词同时匹配公司名、披露易档案号、最近文件名与日期（输入即筛，只重绘列表不动输入框），胶囊「全部 / 主板 / GEM / 已过聆讯」按在册数的板块与聆讯状态分组；统计卡另出一张「已过聆讯 N 只」——聆讯后资料集已挂网的那批是全册里最接近能打的。你截图里富途写「已递表 358」，港交所同日在册是 306 + 10 + 17 = 333：两边口径不同（富途含已撤回/被退回与重复递交的历史计数），<b>本页报的是港交所现行在册数</b>；<b>v1.60.580 再补一行时间窗胶囊</b>：不限 / 30 天内 / 90 天内 / 超 90 天，口径是「最近一份文件日期」距离今天的自然日（12-16 实测 6 / 27 / 306），只描述新旧、<b>不判断是否已失效</b>——申请表是否失效、能否续期以港交所公告为准；时间窗与板块、关键词三者叠加生效，胶囊上的数字随关键词实时重算。<br>' +
      '<b>12. 已上市卡的钱怎么算（v1.60.580）</b>：首日一手收益优先用 AAStocks 的「首日表现」（真实收盘）× 一手成本（入场费，没有就用招股价 × 每手股数）。当天刚挂牌的票，AAStocks 的「首日表现」列还是 <code>N/A</code>，这时改用<b>上市价（开市价）对招股价</b>折算，卡面标题会写成「开市表现 · 按上市价折算」并注明不是收盘涨幅；连上市价都没有时那一格写「待出」并说清缺什么，不再只剩一个「—」。每张已上市卡再补一条<b>持有至今一手</b>（v1.60.580 把标题从「当前一手」改成直白的「持有至今一手」）：累积表现 × 一手成本，标出用的是现价还是累积表现——所以即便首日收盘没出，这张卡也有金额可看。v1.60.580 起两条金额单独成行（白底、数字放大），恰为 0 时写「0.00 港元（持平）」而不是「+0.00」，免得读成没算。统计卡里的「已上市一手收益」仍只用<b>真实收盘</b>样本，不把开市折算混进分位。<br>' +
      '<b>13. 上市后第 5 / 10 / 20 / 30 个交易日一手（v1.60.579 起，v1.60.580 扩到四档）</b>：AAStocks 已上市表只有「首日表现」和「累积表现」两列，没有历史序列，所以另接<b>腾讯日K</b>（<code>web.ifzq.gtimg.cn/appstock/app/kline/kline?param=hkXXXXX,day,上市日,今天,60</code>，公开接口、不需要 key）。取的是<b>未复权真实收盘价</b>（不做前复权，免得把配股/拆股调过的价当成真实成交价）；「第 N 个交易日」按<b>上市日之后第 N 条日K</b>数，不按自然日，所以周末与假期不会多算；卡面是四格并排（5 / 10 / 20 / 30 日），每格给「一手盈亏 + 当日收盘价」，同一张卡四格统一小数位（有一格到千就全用整数）；还没走到的那一格不写 0、也不留白，直接写「差 N 天」，四格全空时抬头写「不满 5 个交易日，四格都要等」。<b>v1.60.581 起四格里最高的那一格打「最佳」角标</b>（可比的格数 ≥ 2 才比，一格独苗没有最佳可言；<b>四格全负时角标改写「亏最少」</b>，不在一张亏钱的卡上写「最佳」），汇总条再给一行「最佳窗口分布」：多少只票的最佳落在第 5 / 10 / 20 / 30 日，以及最佳档的一手中位——它回答的是「这批新股整体上早卖更强，还是拿久更强」。之所以给 10 日与 30 日：10 日是首日热度的退潮点，30 日是次新炒作收尾，两档能看出「首日的钱是当天赚的还是后面才跌掉的」。<b>东财 push2his 在部分网络下会被对端直接关连接</b>（实测 SocketError: other side closed），所以这一版不走它。日K 缓存 30 分钟（<code>chan_gp_kl579</code>），同时最多 4 条请求，取到一批就先刷一批。<br>' +
      '<b>14. 上市后金额与「预估」不是一回事（v1.60.580 说明）</b>：卡面与汇总条上的第 5 / 10 / 20 / 30 个交易日一手，全部是<b>已经成交过的收盘价</b>折算出来的真实结果，不是对未来的预估；这一页<b>不给「明天/下周会涨多少」的前瞻预估</b>，因为那需要另建模型，日历与日K 都支撑不了。同时注意两件事：①<b>未复权</b>——拆分/配股后的价格不回溯调整，所以极少数有拆股的票，早期窗口的收盘价会与当时的实际成交有出入；②<b>一手成本沿用入场费</b>（券商口径含佣金征费），不是招股价 × 每手，所以金额略小于「纯股数 × 差价」。<br>' +
      '<b>15. 已上市卡也有「预估收益」（v1.60.582）</b>：算法与待上市<b>完全同一条</b>——一手成本（入场费，没有就用招股价 × 每手股数）× 同板块近 <b id="hipoCalfDays3">' + poolDays() + '</b> 天已上市首日分布的主口径（中位，中位打平就用 10% 截尾均值），P10–P90 作区间。区别只在措辞：待上市是<b>进场前的期望</b>，已上市的是<b>事后对照基线</b>——它首日已经走出来了，这条用来一眼看出「它比同批期望好还是差」（卡面直接给出实际首日与期望差几个百分点），<b>不是对这只票的预测</b>，也不改真实带上的任何数字。<b>v1.60.619 起，这张卡把公式直接印出来</b>：预估金额 ＝ 一手成本 × 主口径；主口径 ＝ |中位| ≥ 1% 取中位，否则取 10% 截尾均值；样本 ＝ 上市日严格早于本票、且已出首日的同板块票（逐卡剔除本票），截止上市前一日；同档收益 ＝ 一手成本 × 本票超额倍数所在档的中位。<br>' +
      '<b>16. 「较同批平均」这颗排序（v1.60.583）</b>：把 15 条那条预估带真正用起来——按<b>实际首日涨幅与主口径的差值（百分点）</b>排，降序是「跑赢期望最多」在最上面，升序是「跑输最多」在最上面；<b>只有港股已上市卡有值</b>（待上市/在招还没结果，美股没有首日收盘），所以它们一律沉底，不当 0 参与排序。汇总条同步给一行：几只跑赢、几只打平、几只跑输、超预期中位几个百分点——这条回答的是「这批样本的期望值不值得参考」，不是「哪只票能涨」。<br>' +
      '<b>17. 已上市卡的「同批平均」剔除本票，并把金额差摆出来（v1.60.584）</b>：已上市票的结果已经出来了，再把自己放进参照池，等于<b>把答案掺进基线</b>，所以算它的同批平均时<b>从样本里剔除这只票</b>（样本 19 只剔到 18 只；剔除后不足 8 只才退回含本票口径）。主数字仍是一手成本 × 主口径，但它只是「同批这些票的期望」，<b>不是这只票的预估</b>——卡面因此把小标写成「同批平均 · 参考值」，并新增一行金额对照：<b>这只票实际首日一手（真实收盘）· 同批平均一手 · 差多少港元</b>。以 07682 保济元和为例：一手成本 1,320 港元，含本票的 19 只口径主口径 +13.0% 折 +171.14 港元，实际首日 −6.4% 是 −85.01 港元——两个数并不矛盾，171.14 是<b>桶的期望</b>，−85.01 是<b>这只票的成绩</b>；剔除本票后 18 只口径 +14.4% 折 +189.44 港元，差 −274.45 港元（−20.8 个百分点）。<b>算术没有错，错在把同批平均写在已上市的票上却没写清主语</b>；「较同批平均」排序与汇总行自本次起统一用剔除本票后的口径。<br>' +
      '<b>18. 前瞻：下一日 / 一周的同批类比（v1.60.585）</b>：已上市卡除了事后对照，再给一格前瞻——取「同批里已经走完第 2 个交易日（下一日）或第 5 个交易日（一周）的票」，算它们收盘相对招股价的累计涨幅分布（中位 + P10–P90，并折算一手金额）；样本剔除本票，不足 ' + FWD_MIN + ' 只这一格就不出（少样本的预估比不给更坏）。如果这只票自己已经走完那一天，就直接给它的真实值与一手金额，并写出「比同批中位高/低几个点」。<b>这是同批量级的类比，不是这只票的预测</b>：日历与日K 只支撑分布，不支撑单票点预测，也不给「明天一定涨多少」的报价。<br>' +
      '<b>19. 前瞻扩到四档，并给出破发概率（v1.60.586）</b>：上一版只有「下一日 / 一周」两行，这一版补齐<b>下一日（第 2 个交易日）/ 一周（第 5 个）/ 十日（第 10 个）/ 二十日（第 20 个）</b>四行，口径与前一版完全一致：<b>同批里已经走完这一天</b>的票才算样本、<b>逐卡剔除本票</b>、样本不足 ' + FWD_MIN + ' 只这一行不出。每行新增<b>破发 N/M 只（X%）</b>：同一批样本里收盘低于招股价的只数占比——它回答「这个窗口一手亏钱的概率有多大」，比只看中位更接近实际决策。本票自己走完该窗口时，该行照旧附上真实值并比高低。<b>这仍然不是这只票的点预测</b>：四行给的是同批量级的历史分布，不是「07682 明天会到多少」；窗口越长样本越少（二十日常见只剩 4—8 只），样本不足就整行不出，不拿 3 只票编一个中位。<br>' +
      '<b>20. 前瞻里补两个可核查的数：排第几、样本够不够（v1.60.587）</b>：四行分布之外再加两个数——①<b>「同批排第 k/n（比 X% 的样本好）」</b>：只在<b>这只票自己已经走完该窗口</b>时出现，名次按同批涨幅从高到低排，k=1 是同批最好；它回答「这只票在这批里算强还是弱」，不是预测。②<b>「样本偏少（N 只）」</b>：同批走完该窗口的票在 6—9 只之间时标出来，提醒这个中位只够看量级，不足 ' + FWD_MIN + ' 只整行不出。窗口越长样本越少（二十日 12 只、三十日 5 只），所以「样本偏少」大多出现在十日 / 二十日这两行，属于正常而非异常。<br>' +
      '<b>21. 角标点开看明细，三十日窗口放出来（v1.60.588）</b>：卡头的「赢/输 X 点」原来把三个数塞在 title 里，手机上看不到。现在点角标会展开一行行明细：这只票的实际首日（含一手金额）、同批平均（已剔除本票，写明几只）、以及两者相差几个点，再点收起；它仍然是事后对照，不是预测。前瞻从四档扩到五档，新增<b>三十日</b>（第 30 个交易日收盘）；为了让它出得来，样本门槛从 6 只降到 5 只，于是当前同批 5 只的三十日行会带上「样本偏少」标记——先给数、再标明它薄，比整行不出的信息量更大。<br>' +
      '<b>22. 参照池从 1 页扩到 3 页（v1.60.589）</b>：原先只抓 AAStocks「已上市」表第 1 页（20 行，覆盖约 78 天），三十日窗口要 30 个交易日，能走完的票只剩 5 只，这一行几乎永远是「样本偏少」。这一版按 ?page=2 / ?page=3 再抓两页，合并去重后参照池最多 60 只，跨度写到卡面「近 X 天」里（X 按池里最早与最晚的上市日实算，不再写死 60）。三页各 20 行，跨度因此拉长到半年左右——<b>这不是把窗口放宽，而是把样本够的票补进池子</b>：样本多的好处是十/二十/三十日这几行的中位与破发率不再靠 4—8 只票撑，代价是池子跨了半年，行业与行情背景比过去更杂，所以「同批」只按板块（主板 / GEM）分，不按行业再切。<br>' +
      '<b>23. 整池回测：同批平均到底偏多少（v1.60.590）</b>：前 22 条只在单卡上讲「这只票 vs 同批平均」，看不出<b>公式本身有没有系统性偏差</b>。这一版把池子里每只已上市票都按<b>它自己的剔除本票口径</b>算一次同批平均，再与真实首日收盘比，汇总四格：<b>可比只数 / 平均偏差 / 中位偏差 / 实际跑赢同批的只数与占比</b>（偏差 = 实际 − 同批平均，单位是百分点，负数是同批平均把这一桶高估了；金额按一手成本折算，另给 P10/P90 与单票最差—最好跨度）。它回答「这条基线偏不偏、离散多大」，<b>不是「某一只票该不该打」</b>——基线中位接近 0 只说明公式没错，单票照样能差几十个点。<b>统计卡的「近 X 天已上市 N 只」是可算只数</b>（首日收盘缺失的票不进分位），脚注同时给出池子总数，两个数不一致是正常的：12-16 现场池子 60 只、可算 58 只（2 只首日列为 N/A）。<br>' +
      '<b>24. 「扣费后真亏」这一档（v1.60.591）</b>：前 23 条里的「破发 / 打平或亏损」只看首日收盘相对招股价，<b>没扣卖出端的费用</b>。一手成本用的是 AAStocks 的入场费，它含买入佣金与征费，但卖出还要佣金 + 平台费，量级约 <b>' + NET_FEE + ' 个百分点</b>（本页当前取 ' + NET_FEE + ' 个点作门槛，v1.60.595 起在上方「卖出费率」里按券商改，全页同步）。所以首日涨幅在 0—' + NET_FEE + '% 之间时，「上涨」只是名义上的，<b>实际到手是亏的</b>：统计卡单列「扣费后仍赚（≥' + NET_FEE + '%）」与「扣费后真亏（<' + NET_FEE + '%）」两张，卡面 flags 补一句「扣费后真亏 N/M」。它不改既有的破发 / 上涨口径（那两个是行情口径），只把<b>到手的钱</b>另算一档。12-16 21:50 现场 58 只真读数：名义上涨 27 只，扣费后仍赚 27 / 真亏 31——<b>这批票恰好没有一只落在 0—' + NET_FEE + '% 的贴边区</b>，所以两档与行情口径同数；换一批票就会分开（涨 0.2% 的票进「上涨」，但进「扣费后真亏」）。<br>' +
    '<b>25. 主数字是毛的，卡面另给一行「扣费后到手」（v1.60.594）</b>：' +
    '一手成本取 AAStocks 入场费，只含买入端；卖出端佣金 + 平台费再吃约 ' + NET_FEE + ' 个点（见第 24 条）。' +
    '所以收益带的主数字（预计一手盈利 / 同批平均）<b>始终是毛口径</b>——区间 P10—P90、破发与平开计数、' +
    '「打平或亏损 N/M」全是毛的，单把主数字换成净的，就会和旁边那些数对不上。' +
    '净口径另起一行「扣费后到手约 X 港元」，换算就是 <b>毛 − 一手成本 × ' + NET_FEE + '%</b>：' +
    '一手 1320 港元的票，这一行约 −' + (1320 * NET_FEE / 100).toFixed(2) + ' 港元。它不改任何既有口径，只回答「这一桶的期望扣完卖出费还剩多少」，' +
    '与本页「扣费后真亏」两张统计卡同一把尺子。<br>' +
    '<b>26. 已上市卡也给「扣费后」一行（v1.60.597）</b>：第 12 条那两条真实金额（首日一手 / 持有至今一手）都是' +
    '<b>毛口径</b>——一手成本只含买入端。所以真实带下面补一行「扣费后到手：首日 X · 持有至今 Y（卖出端再扣 Z 港元，即 ' + NET_FEE + ' 个点）」' +
    '，并把收益带的区间也给一条「扣费后区间」（P10—P90 两端各减一手成本 × ' + NET_FEE + '%）。' +
    '所以一只首日 −6.4% 的票，毛亏 ' + moneyFlat(-85.01) + '、扣费后亏 ' + moneyFlat(-85.01 - 1320 * NET_FEE / 100) + '（1320 港元一手）：' +
    '<b>打新亏钱时，卖出端的费用还会再咬一口</b>，这一行就是把它摆出来。照样不改上方任何毛口径数字。<br>' +
    '<b>27. 前瞻块的一手折也补了净（v1.60.599）</b>：前瞻那五行（下一日 / 一周 / 十日 / 二十日 / 三十日）的「一手折」' +
    '同样是一手成本 × 中位涨幅，成本只含买入端，所以每行后面接一句「扣费后 X 港元」（减一手成本 × ' + NET_FEE + '%）。' +
    '这只票已经走完的那个窗口，括号里也一并给「一手毛 / 扣费后」两个数。' +
    '<b>为什么只补一句而不是换主数字</b>：前瞻行里的中位、区间、破发率、排名全是毛口径，单换主数字会让同一行前后对不上——与第 25 条同一个理由。<br>' +
    '<b>28. 一手成本还没出，预估也不整块消失（v1.60.599）</b>：待上市的票偶尔只有上市日（AAStocks 时间表这一行没给招股价 / 每手股数 / 入场费，公司简介表也还没出），' +
    '原来的实现是「折不出一手就整条预估带不出」，卡上只剩一句「还没定价」——<b>把本来能说的信息一起扔了</b>。' +
    '这版把预估拆成两层：<b>涨幅那一层不依赖成本</b>（中位 / P10—P90 / 破发与平开计数 / 扣费后真亏占比照样给），主数字改成百分比；' +
    '<b>金额那一层</b>要一手成本，标注「待定价」，等入场费或招股价出现后同一块自动换回「预计一手盈利 X 港元」。' +
    '所以这类票现在读到的是「这一桶的涨幅期望 +13.0%，一手多少等定价」，而不是一片空白。<br>' +
    '<b>29. 已上市卡的主数字改成这只票自己的当前一手（v1.60.600）</b>：第 17 条起，已上市卡的收益带主数字一直是<b>同批平均</b>，' +
    '再靠一行小字解释「不是这只票的预估」。实际读起来仍然会串：一张累积表现 −100% 的票，卡面大字写 +1347 港元，' +
    '用户只会记住那个大字。<b>主数字现在换成这只票自己</b>：一手成本 × 累积表现（现价相对招股价），当天首日收盘未出就用首日/开市折算兜底，' +
    '并按卖出端费率再给一行「扣费后到手」；同批平均退回副行（写明几只、已剔除本票、扣费后多少），' +
    '角标与「较同批平均」排序仍按同批口径算，两者不再抢同一个位置。<b>一句话：这只票赚多少写在主位，这一桶期望多少写在小字。</b><br>' +
      '<span style="color:#b3261e">港股与美股发行信息以交易所与招股书公告为准；本页只做日历、分布与统计，不构成投资建议。</span>' +
      '</div></div>';
  }

  /* v1.60.595：换费率 = 换一把尺子。NET_FEE 是全局常量（下面各处直接引用），
     所以先改它、落盘，再把整块页面按新文案重建一遍，最后还原折叠态与滚动位置。 */
  function applyFee(v) {
    NET_FEE = v;
    try { localStorage.setItem(FEEKEY, String(v)); } catch (e) {}
    var host = $("cbPaneGp"); if (!host) return;
    var oldB = $("hipoCalfBody");
    var open = !!(oldB && oldB.style.display !== "none");
    var sy = window.scrollY;
    host.innerHTML = body();
    bind();
    markChips();
    var nb = $("hipoCalfBody"), nbtn = $("hipoCalfBtn");
    if (nb && nbtn) { nb.style.display = open ? "" : "none"; nbtn.textContent = open ? "收起口径" : "展开口径"; }
    paint();
    try { window.scrollTo(0, sy); } catch (e) {}
  }

  function bind() {
    var run1 = $("hipoRun"); if (run1) run1.onclick = function () { run(false); };
    /* v1.60.595：卖出端费率一改，统计卡门槛、卡面净额、口径第 24 / 25 条里的数字都要跟着变，
       所以整块重绘一次（口径块重新切段），只保留折叠态与滚动位置。 */
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-hipofee]"), function (b) {
      b.onclick = function () {
        var v = parseFloat(b.getAttribute("data-hipofee"));
        if (!isNum(v) || v <= 0 || v > 5) return;
        applyFee(v);
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-hipomkt]"), function (b) {
      b.onclick = function () {
        S.mkt = b.getAttribute("data-hipomkt");
        /* v1.60.580：已递表只有港股这一档，切到美股就把这个筛选撤掉，别让胶囊默默变成「窗口筛选」 */
        if (S.mkt !== "hk" && S.filter === "filed") S.filter = "none";
        try { localStorage.setItem(MKEY, S.mkt); } catch (e) {} markChips(); paint();
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-hipowin]"), function (b) {
      b.onclick = function () {
        S.win = +b.getAttribute("data-hipowin");
        Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-hipowin]"), function (x) { x.className = "cb-chip" + (x === b ? " on" : ""); });
        paint();
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-hipofilter]"), function (b) {
      b.onclick = function () {
        var f = b.getAttribute("data-hipofilter"); S.filter = (S.filter === f) ? "none" : f;
        Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-hipofilter]"), function (x) {
          x.className = "cb-chip" + (S.filter === x.getAttribute("data-hipofilter") ? " on" : "");
        });
        paint();
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-hiposort]"), function (b) {
      b.onclick = function () {
        var ns = b.getAttribute("data-hiposort");
        /* v1.60.581：点当前已选中的那颗 = 切升降序（只在可排序的四颗上有意义） */
        if (ns === S.sort && ns !== "list") S.sortDir = (S.sortDir === "asc") ? "desc" : "asc";
        else if (ns !== S.sort) { S.sort = ns; S.sortDir = "desc"; }
        try { localStorage.setItem(SORTKEY, S.sort); localStorage.setItem(DIRKEY, S.sortDir); } catch (e) {}
        markChips(); paint();
      };
    });
    var hostL = $("hipoList");
    if (hostL) hostL.onclick = function (ev) {
      var t = ev.target || ev.srcElement;
      if (!t || !t.getAttribute) return;
      if (t.id === "hipoFiledMore") { S.filedLimit = (S.filedLimit || 40) + 40; paint(); return; }
      var du = t.getAttribute("data-fileddoc");
      if (du) {
        /* v1.60.580：点「看原文 PDF」交系统浏览器；页面本身不动，回来还是这一屏 */
        var er = openExt(du);
        S.filedMsg = er ? ("外链没打开：" + er + "。链接：" + du) : "";
        var fb0 = $("hipoFiledBody");
        if (fb0) fb0.innerHTML = filedBodyHtml(); else paint();
        return;
      }
      var fb = t.getAttribute("data-hipofiledboard");
      if (fb) { S.filedBoard = fb; S.filedLimit = 40; S.filedMsg = ""; paint(); return; }
      var fa = t.getAttribute("data-hipofiledage");
      if (fa) { S.filedAge = fa; S.filedLimit = 40; S.filedMsg = ""; paint(); return; }
      var k = t.getAttribute("data-hipowatch"); if (!k) return;      var r = rowsAll().concat(S.us).filter(function (x) { return ((x.mkt === "us" ? "us:" : "hk:") + (x.code || x.sym || "")) === k; })[0];
      if (!r) return;
      wToggle(r); paint();
    };
    var secR = $("hipoRefSec");
    if (secR) secR.onclick = function (ev) {
      var t = ev.target || ev.srcElement;
      if (!t || t.id !== "hipoRefMore") return;
      S.refOpen = !S.refOpen;
      try { localStorage.setItem(OKEY, S.refOpen ? "1" : "0"); } catch (e) {}
      paint();
    };
    /* v1.60.592：先把口径块切成一条一段，再挂折叠按钮 */
    calfSplit();
    /* v1.60.593：口径块编号导航 */
    var calNav = $("calfNav");
    if (calNav) calNav.onclick = function (ev) {
      var t = ev.target || ev.srcElement;
      var go = t && t.getAttribute && t.getAttribute("data-calfgo");
      if (!go) return;
      if (calfGo(go)) { ev.preventDefault && ev.preventDefault(); }
    };
    /* v1.60.562：口径卡折叠——长说明默认收起 */
    var calBtn = $("hipoCalfBtn");
    if (calBtn) calBtn.onclick = function () {
      var b = $("hipoCalfBody"); if (!b) return;
      var open = b.style.display === "none";
      b.style.display = open ? "" : "none";
      calBtn.textContent = open ? "收起口径" : "展开口径";
      try { localStorage.setItem("chan_gp_calf562", open ? "1" : "0"); } catch (e) {}
    };
  }
  /* v1.60.592：口径块原来是一整串 <b>N. …</b> + <br>，在窄屏上是一堵字墙，
     第 24 条既找不到也截不下来。这里按「每个编号小标题」切成独立段落，
     段落 id 用 calf + 编号（calf1 / calf1b / calf24），方便定位、跳读与截图。 */
  function calfSplit() {
    var b = $("hipoCalfBody");
    if (!b || b.getAttribute("data-calfsplit") === "1") return;
    var parts = b.innerHTML.split(/(?=<b>\d+b?\.\s)/);
    var out = [];
    for (var i = 0; i < parts.length; i++) {
      var t = parts[i].replace(/<br\s*\/>\s*$/, "").replace(/<br>\s*$/, "").trim();
      /* 拼接串里偶有重复的 <b>（上一段收尾与下一段开头各一个），先归一，避免整段被当粗体 */
      t = t.replace(/<b>\s*<b>/g, "<b>").replace(/<\/b>\s*<\/b>/g, "</b>");
      if (!t) continue;
      var m = /^<b>(\d+b?)\.\s/.exec(t);
      var id = m ? (' id="calf' + m[1] + '"') : "";
      /* 末尾那句免责声明不属于任何一条，单独成段，否则会挂在第 24 条尾巴上 */
      var warn = "";
      t = t.replace(/<span style="color:#b3261e">([\s\S]*?)<\/span>/g, function (m, g) { warn += g; return ""; });
      /* 取出免责声明后，段尾可能余下一个 <br>（它原本是声明与上文的隔断），再清一次 */
      t = t.replace(/<br\s*\/>\s*$/, "").replace(/<br>\s*$/, "").trim();
      out.push('<p class="calfitem"' + id + '>' + t + '</p>');
      if (warn) out.push('<p class="calfwarn">' + warn + '</p>');
      warn = "";
    }
    /* v1.60.593：24 条仍然要一路滑到底，所以切段之后再给一条编号导航：
       前面一颗「最新」直达最后一条，后面 1 … 24 各一颗，点哪颗滚到哪段。 */
    var nav = ['<div class="calfnav" id="calfNav">', '<a class="calfchip calfchip-last" data-calfgo="last">最新</a>'];
    for (var k = 0; k < out.length; k++) {
      var mm = /id="calf(\d+b?)"/.exec(out[k]);
      if (!mm) continue;
      nav.push('<a class="calfchip" data-calfgo="' + mm[1] + '">' + mm[1] + '</a>');
    }
    nav.push("</div>");
    b.innerHTML = nav.join("") + out.join("");
    b.setAttribute("data-calfsplit", "1");
  }
  /* v1.60.593：点编号 → 滚到对应那一段（收起状态下不响应） */
  function calfGo(id) {
    var b = $("hipoCalfBody");
    if (!b || b.style.display === "none") return false;
    var ps = b.querySelectorAll("p.calfitem"); var t = id === "last" ? ps[ps.length - 1] : b.querySelector("#calf" + id);
    if (!t) return false;
    t.scrollIntoView({ block: "center" });
    return true;
  }
  function markChips() {
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-hipomkt]"), function (x) {
      x.className = "cb-chip" + (x.getAttribute("data-hipomkt") === S.mkt ? " on" : "");
    });
    /* v1.60.581：当前排序那颗带方向箭头（↓ 赚最多在上 / ↑ 亏最多在上），文案回到无箭头态再拼 */
    var SORT_T = { list: "上市/定价日", chg: "首日表现", acc: "当前收益", k5: "上市后 5 日", k20: "上市后 20 日", exc: "较同批平均" };
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-hiposort]"), function (x) {
      var k = x.getAttribute("data-hiposort"), on = (k === S.sort);
      x.className = "cb-chip" + (on ? " on" : "");
      x.textContent = (SORT_T[k] || "") + (on && k !== "list" ? (S.sortDir === "asc" ? " ↑" : " ↓") : "");
    });
    /* v1.60.580：已递表是港交所独有的档，美股下没有意义——藏起来，并把筛选状态一并清掉 */
    var fd = document.querySelector('#viewCb [data-hipofilter="filed"]');
    if (fd) fd.style.display = (S.mkt === "hk") ? "" : "none";
    if (S.mkt !== "hk" && S.filter === "filed") S.filter = "none";
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-hipofilter]"), function (x) {
      var f = x.getAttribute("data-hipofilter");
      x.className = "cb-chip" + (S.filter === f ? " on" : "");
    });
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-hipofee]"), function (x) {
      x.className = "cb-chip" + (parseFloat(x.getAttribute("data-hipofee")) === NET_FEE ? " on" : "");
    });
  }

  function mount() {
    var host = $("cbPaneGp"); if (!host) return false;
    if (!S.inited) { host.innerHTML = body(); S.inited = true; bind(); }
    try {
      var m = localStorage.getItem(MKEY); if (m === "hk" || m === "us") S.mkt = m;
      var s0 = localStorage.getItem(SORTKEY); if (s0 === "list" || s0 === "chg" || s0 === "acc" || s0 === "k5" || s0 === "k20" || s0 === "exc") S.sort = s0;
      S.sortDir = localStorage.getItem(DIRKEY) === "asc" ? "asc" : "desc";
      S.refOpen = localStorage.getItem(OKEY) === "1";
      var fv = parseFloat(localStorage.getItem(FEEKEY) || "");
      if (isNum(fv) && fv > 0 && fv <= 5) NET_FEE = fv;
      var calf = localStorage.getItem("chan_gp_calf562") === "1";
      var cbody = $("hipoCalfBody"), cbtn = $("hipoCalfBtn");
      if (cbody && cbtn) { cbody.style.display = calf ? "" : "none"; cbtn.textContent = calf ? "收起口径" : "展开口径"; }
    } catch (e) {}
    markChips();
    return true;
  }

  function enter() {
    try {
      if (!mount()) return;
      wLoad();
      if (load()) { paint(); klEnsure(); if (!S.busy && (!S.ts || Date.now() - S.ts > 3600000)) run(true); }
      else if (!S.busy) run(true);
      else paint();
    } catch (e) {
      S.err = (e && e.message) || String(e);
      var h = $("hipoHint"); if (h) h.textContent = "加载出错：" + S.err;
    }
  }

  window.GIPO = {
    version: V, enter: enter, run: function () { return run(false); }, state: function () { return S; },
    paint: paint, stat: stat, body: body, mount: mount, stOf: stOf, listFor: listFor, refList: refList,
    hkOpen: hkOpen, hkListed: hkListed, hkCal: hkCal, hkUpcoming: hkUpcoming, hkMerge: hkMerge, hkFiled: hkFiled, hkAllot: hkAllot, hkDarkNews: hkDarkNews, nmKey: nmKey, hkGrey: hkGrey, filedHtml: filedHtml,
    openExt: openExt, filedFiltered: filedFiltered, filedCounts: filedCounts, filedChipHtml: filedChipHtml,
    filedAgeCounts: filedAgeCounts, ageDays: ageDays,
    usRows: usRows, quoteBatch: quoteBatch, estOf: estOf, firstOf: firstOf, oneCost: oneCost,
    preOf: preOf, overTier: overTier, walkStats: walkStats, expectOf: expectOf,
    wLoad: wLoad, wHas: wHas, wToggle: wToggle, wCount: wCount,
    klOf: klOf, klAll: klAll, klParse: klParse, klBuild: klBuild, klSumHtml: klSumHtml, klUrl: klUrl, klEnsure: klEnsure,
    klHors: klHors, klCell: klCell, klAmt: klAmt, klBest: klBest, sortVal: sortVal, excOf: excOf,
    excBadge: excBadge, fwdOf: fwdOf, fwdHtml: fwdHtml,
    calibOf: calibOf, calibHtml: calibHtml
  };
})();
