/* ============================================================================
   新股申购（v1.60.555）——挂在「转债」页里的第二个子页
   数据源：东财 datacenter 报表 RPTA_APP_IPOAPPLY（新版新股申购一览）
     APPLY_DATE 申购日 / LISTING_DATE 上市日 / ISSUE_PRICE 发行价 / ISSUE_NUM 发行总量(万股)
     ONLINE_ISSUE_NUM 网上发行量(股) / ONLINE_ISSUE_LWR 网上中签率 / AFTER_ISSUE_PE 发行后 PE
     INDUSTRY_PE 行业 PE / TOTAL_RAISE_FUNDS 募资 / TOP_APPLY_MARKETCAP 顶格申购需市值
     CLOSE_PRICE 上市首日收盘 / LD_CLOSE_CHANGE 上市首日涨跌幅 / MARKET_TYPE_NEW 板块
   口径：只做日历 + 发行信息 + 近期首日涨幅的真实分布，不做首日价格预测（新股首日无连续竞价参考，
   溢价与题材、发行规模、当日情绪强相关，样本上也没有可用的稳定定价锚）。
   ==========================================================================*/
(function () {
  "use strict";
  var V = "1.60.684";
  var API = "https://datacenter-web.eastmoney.com/api/data/v1/get";
  var REPORT = "RPTA_APP_IPOAPPLY";
  var STORE = "chan_ipo_v1";
  var WKEY = "chan_ipo_watch557";       /* 本地关注的新股（按代码） */
  var NKEY = "chan_ipo_notified557";    /* 系统通知当天去重签名 */
  var S = {
    inited: false, busy: false, err: "", rows: [], ts: 0, cache: false,
    win: 7, filter: "none", stat: null, sort: "apply", watch: {}, refOpen: false
  };
  var RECENT = 60;            // 统计「近 60 天已上市」的首日涨幅

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function ymd(d) {
    d = d || new Date();
    var p = function (n) { return (n < 10 ? "0" : "") + n; };
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }
  function dayDiff(a, b) {
    if (!a || !b) return null;
    return Math.round((new Date(String(b).slice(0, 10) + "T00:00:00") - new Date(String(a).slice(0, 10) + "T00:00:00")) / 86400000);
  }
  function num(v) { var n = Number(v); return isFinite(n) && n !== 0 ? n : (v === 0 ? 0 : NaN); }
  function pn(v) { var n = Number(v); return isFinite(n) ? n : NaN; }
  /* v1.60.559：JSON 里 NaN 会存成 null，老快照读回来就是 null；isFinite(null) 为 true，
     直接 *.toFixed() 会抛「Cannot read properties of null」——所有数值展示统一走 isNum */
  function isNum(v) { return typeof v === "number" && isFinite(v); }
  function fmt2(v) { return isNum(v) ? v.toFixed(2) : "—"; }
  var NUMKEYS = ["price", "issueNum", "onlineNum", "lwr", "pe", "indPE", "raiseF", "topCap", "close", "ldChg", "applyUpper"];
  function fixRow(r) {
    if (!r || typeof r !== "object") return r;
    for (var i = 0; i < NUMKEYS.length; i++) {
      var k = NUMKEYS[i], v = r[k];
      if (v == null || v === "") r[k] = NaN;          /* 旧快照里 NaN 被 JSON 存成 null，这里必须还原成 NaN 而不是 0 */
      else if (!isNum(v)) r[k] = pn(v);
    }
    return r;
  }
  function hint(t, bad) { var el = $("ipoHint"); if (el) { el.textContent = t || ""; el.className = "ipo-note-b" + (bad ? " bad" : ""); } }

  function textGet(url) {
    return new Promise(function (res, rej) {
      if (typeof window.__winFetch === "function") {
        try { window.__winFetch(url, function (t) { t && t.indexOf("__ERR__") === 0 ? rej(new Error(t)) : res(t); }); } catch (e) { rej(e); }
        return;
      }
      try {
        var x = new XMLHttpRequest(); x.open("GET", url, true);
        x.onload = function () { res(x.responseText || ""); };
        x.onerror = function () { rej(new Error("网络失败")); };
        x.onabort = function () { rej(new Error("已取消")); };
        x.send();
      } catch (e) { rej(e); }
    });
  }
  function parseAny(t) {
    if (typeof t !== "string") return null;
    try { return JSON.parse(t); } catch (e) {}
    var m = t.match(/\{[\s\S]*\}/); if (!m) return null;
    try { return JSON.parse(m[0]); } catch (e2) { return null; }
  }

  function rowOf(x) {
    var apply = String(x.APPLY_DATE || "").slice(0, 10), list = String(x.LISTING_DATE || "").slice(0, 10);
    var price = num(x.ISSUE_PRICE);
    return {
      code: String(x.SECURITY_CODE || ""), name: String(x.SECURITY_NAME_ABBR || x.SECURITY_NAME || ""),
      board: boardOf(String(x.SECURITY_CODE || ""), String(x.MARKET_TYPE_NEW || x.TRADE_MARKET || "")),
      applyCode: String(x.APPLY_CODE || ""),
      applyUpper: num(x.ONLINE_APPLY_UPPER),
      ballotNum: String(x.BALLOT_NUM_DATE || "").slice(0, 10),
      payDate: String(x.BALLOT_PAY_DATE || "").slice(0, 10),
      apply: apply, list: list,
      price: price, issueNum: num(x.ISSUE_NUM), onlineNum: num(x.ONLINE_ISSUE_NUM),
      lwr: num(x.ONLINE_ISSUE_LWR), pe: num(x.AFTER_ISSUE_PE), indPE: num(x.INDUSTRY_PE),
      raiseF: num(x.TOTAL_RAISE_FUNDS), topCap: num(x.TOP_APPLY_MARKETCAP),
      close: num(x.CLOSE_PRICE), ldChg: num(x.LD_CLOSE_CHANGE), state: String(x.ISSUE_STATE || "")
    };
  }

  /* 板块名统一成人话：东财原文有「科创版」「创业板注册制」「深交所其他」这类口径名，靠代码前缀定板块更稳 */
  function boardOf(code, raw) {
    if (/^68/.test(code)) return "科创板";
    if (/^(300|301|302)/.test(code)) return "创业板";
    if (/^(8|4|92)/.test(code) || /北交所|北京证券/.test(raw)) return "北交所";
    if (/^6/.test(code)) return "沪市主板";
    if (/^(00|001|002|003|0[13])/.test(code)) return "深市主板";
    return raw || "—";
  }

  function emUrl(pn0, pz) {
    return API + "?reportName=" + REPORT + "&columns=ALL&pageNumber=" + pn0 + "&pageSize=" + pz +
      "&sortColumns=APPLY_DATE&sortTypes=-1&source=WEB&client=WEB";
  }

  function load() {
    try {
      if (S.rows && S.rows.length && !S.cache) return true;   /* v1.60.558：已经有实时清单就别拿旧快照盖回去（避免误标「离线快照」） */
      var o = JSON.parse(localStorage.getItem(STORE) || "null");
      if (!o || !o.rows || !o.rows.length) return false;
      S.rows = o.rows.map(fixRow); S.ts = o.ts || 0; S.cache = true; return true;
    } catch (e) { return false; }
  }
  function save() { try { localStorage.setItem(STORE, JSON.stringify({ ts: S.ts, rows: S.rows })); } catch (e) {} }

  /* ---------------- 本地关注（v1.60.557）---------------- */
  function watchLoad() {
    try {
      var o = JSON.parse(localStorage.getItem(WKEY) || "null");
      S.watch = (o && typeof o === "object") ? o : {};
    } catch (e) { S.watch = {}; }
    return S.watch;
  }
  function watchSave() { try { localStorage.setItem(WKEY, JSON.stringify(S.watch)); } catch (e) {} }
  function watchHas(r) { return !!(r && r.code && S.watch[r.code]); }
  function watchCount() { var n = 0; for (var k in S.watch) if (S.watch[k]) n++; return n; }
  function watchToggle(r) {
    if (!r || !r.code) return false;
    if (S.watch[r.code]) delete S.watch[r.code];
    else S.watch[r.code] = String(r.name || r.code);
    watchSave(); return watchHas(r);
  }
  function watchRows() { return S.rows.filter(watchHas); }

  /* 关注票的临期提醒：申购 / 中签号 / 缴款（T-1、当天）与上市（当天）。纯本地计算，打开 App 才看得到 */
  function watchAlerts() {
    var out = [];
    watchRows().forEach(function (r) {
      var deal = [
        { d: r.apply, what: "申购" },
        { d: r.ballotNum, what: "中签号" },
        { d: r.payDate, what: "缴款" },
        { d: r.list, what: "上市", only0: true }
      ];
      deal.forEach(function (x) {
        if (!x.d) return;
        var dn = dayDiff(ymd(), x.d);
        if (dn == null) return;
        if (x.only0 ? dn === 0 : (dn >= 0 && dn <= 1)) out.push({ dn: dn, nm: r.name, code: r.code, what: x.what, d: x.d });
      });
    });
    out.sort(function (a, b) { return a.dn - b.dn; });
    return out;
  }
  function alertHtml() {
    var l = watchAlerts(); if (!l.length) return "";
    var h = l.slice(0, 4).map(function (x) {
      var tx = x.dn === 0 ? "今天" + x.what : "明天" + x.what;
      return '<span class="cb-alert-it"><b>' + esc(x.nm) + "</b> " + tx + " · " + esc(x.d.slice(5)) + "</span>";
    }).join("");
    var tip = hasNativeNotify() ? "当天同一批只发一次系统通知" : "打开 App 时提示，不发系统通知";
    return h + '<i class="cb-alert-tip">' + tip + "</i>";
  }

  /* ---------------- 系统通知（安卓壳有桥才发；桌面/浏览器静默）---------------- */
  function hasNativeNotify() {
    try { return !!(window.AndroidBridge && window.AndroidBridge.notifyWatch); } catch (e) { return false; }
  }
  function notifyTargets() { return watchAlerts().filter(function (x) { return x.dn <= 1; }); }
  function notifyWatch() {
    try {
      if (!hasNativeNotify()) return "nobridge";
      var t = notifyTargets(); if (!t.length) return "none";
      var sig = ymd() + ":" + t.map(function (x) { return x.dn + x.code + x.what; }).join(",");
      if (localStorage.getItem(NKEY) === sig) return "dup";
      var body = t.map(function (x) {
        return x.nm + " " + (x.dn === 0 ? "今天" + x.what : "明天" + x.what);
      }).join("；");
      window.AndroidBridge.notifyWatch("打新提醒 · " + t.length + " 项", body);
      try { localStorage.setItem(NKEY, sig); } catch (e2) {}
      return "sent";
    } catch (e) { return "err"; }
  }

  function run(silent) {
    if (S.busy) return Promise.resolve();
    S.busy = true; S.err = "";
    var btn = $("ipoRun"); if (btn) { btn.disabled = true; btn.textContent = "取数中…"; }
    if (!silent) hint("正在拉东财新股申购一览（最近 2 页）…");
    var pages = [1, 2];
    return Promise.all(pages.map(function (p) {
      return textGet(emUrl(p, 100)).then(parseAny).then(function (j) {
        return (j && j.result && j.result.data) || [];
      }).catch(function () { return []; });
    })).then(function (arr) {
      var raw = arr[0].concat(arr[1] || []);
      if (!raw.length) throw new Error("新股接口没返回数据");
      var rows = raw.map(rowOf).filter(function (r) { return r.name && r.apply; });
      /* 只留「近 7 天申购过」到「未来未上市」的窗口，历史太远的没意义 */
      var today = ymd();
      rows = rows.filter(function (r) {
        var d = dayDiff(r.apply, today);
        if (d != null && d <= 7 && d >= -0) return true;               // 申购日在最近 7 天内（含今天）
        if (d != null && d < -0) return true;                           // 未来的申购日
        if (r.list && r.list >= today) return true;                     // 已申购但还没上市
        if (r.list && dayDiff(r.list, today) != null && dayDiff(r.list, today) <= RECENT) return true; // 近期已上市，用来看首日涨幅
        return false;
      });
      rows.sort(function (a, b) {
        var ka = a.apply || "9999", kb = b.apply || "9999";
        if (ka !== kb) return ka < kb ? -1 : 1;
        return (a.code || "") < (b.code || "") ? -1 : 1;
      });
      S.rows = rows; S.ts = Date.now(); S.cache = false; save();
      stat();
      if (!silent) hint("拉到 " + rows.length + " 只新股（申购/上市窗口内）；同一批样本里已上市的按首日真实涨幅统计。");
      return true;
    }).catch(function (e) {
      S.err = (e && e.message) || String(e);
      if (!silent) hint("新股清单没取到：" + S.err + "。装 APK / 桌面 EXE 或稍后点「重试」。", true);
      return false;
    }).then(function (v) {
      S.busy = false;
      if (btn) { btn.disabled = false; btn.textContent = "重新抓取"; }
      paint();
      return v;
    });
  }

  function stat() {
    var listed = S.rows.filter(function (r) { return isNum(r.ldChg) && isNum(r.close) && r.close > 0; });
    if (!listed.length) { S.stat = null; return; }
    var med = function (arr) {
      if (!arr.length) return NaN;
      var c = arr.slice().sort(function (a, b) { return a - b; });
      return c.length % 2 ? c[(c.length - 1) / 2] : (c[c.length / 2 - 1] + c[c.length / 2]) / 2;
    };
    var all = listed.map(function (r) { return r.ldChg; });
    var bj = listed.filter(function (r) { return r.board === "北交所"; }).map(function (r) { return r.ldChg; });
    var hs = listed.filter(function (r) { return r.board !== "北交所"; }).map(function (r) { return r.ldChg; });
    S.stat = {
      n: listed.length, med: med(all), medBJ: med(bj), nBJ: bj.length, medHS: med(hs), nHS: hs.length,
      up: listed.filter(function (r) { return r.ldChg > 0; }).length,
      broken: listed.filter(function (r) { return r.ldChg < 0; }).length,
      max: Math.max.apply(null, all), min: Math.min.apply(null, all)
    };
  }

  function stateOf(r) {
    var today = ymd();
    if (r.list && r.list <= today && r.close > 0) return { k: "listed", t: "已上市" };
    if (r.apply === today) return { k: "today", t: "今天申购" };
    if (r.apply && r.apply > today) return { k: "future", t: "T+" + dayDiff(today, r.apply) + " 申购" };
    if (r.apply && r.apply < today && (!r.list || r.list > today)) return { k: "ballot", t: "已申购 · 等上市" };
    if (r.list && r.list > today) return { k: "future", t: "上市 " + r.list.slice(5) };
    return { k: "unk", t: "待定" };
  }

  function rows() { return S.rows; }

  /* ---------------- 参考股票记录（v1.60.558）：拿近 60 天已上市的真实首日结果做成对照卡 ---------------- */
  function refList() {
    return S.rows.filter(function (r) { return isNum(r.ldChg) && isNum(r.close) && r.close > 0; })
      .sort(function (a, b) { return b.ldChg - a.ldChg; });
  }
  function refHtml() {
    var L = refList();
    if (!L.length) return { head: "", body: "" };
    var show = S.refOpen ? L : L.slice(0, 6);
    var cards = show.map(function (r) {
      return '<div class="ipo-refc">' +
        '<div class="ipo-refc-h"><b>' + esc(r.name) + "</b>" +
        '<i class="cb-tag ipo-b">' + esc(r.board) + "</i></div>" +
        '<div class="ipo-refc-chg ' + (r.ldChg > 0 ? "hot" : "warn") + '">' +
        (r.ldChg > 0 ? "+" : "") + r.ldChg.toFixed(1) + "%</div>" +
        '<div class="ipo-refc-kv"><span>上市 ' + esc(String(r.list || "").slice(5)) + "</span>" +
        (isFinite(r.price) ? "<span>发行 " + fmt2(r.price) + "</span>" : "") +
        (isFinite(r.issueNum) ? "<span>" + r.issueNum.toFixed(0) + " 万股</span>" : "") +
        "</div></div>";
    }).join("");
    var more = L.length > 6 ? '<button class="ipo-refmore" id="ipoRefMore">' +
      (S.refOpen ? "收起，只看涨幅前 6 只" : "展开全部 " + L.length + " 只") + "</button>" : "";
    return {
      head: "参考股票记录 <small>近 " + RECENT + " 天已上市 " + L.length + " 只 · 按首日涨幅排 · 全是真实收盘</small>",
      body: cards + more
    };
  }

  /* ---------------- 预计盈利（v1.60.559）----------------
     只对「还没上市 + 发行价已知」的票，用同市场已上市样本的首日涨幅分位算一手盈利。
     不给单点报价，只给中枢（中位）+ 区间（P10–P90）+ 破发次数，样本不足 3 只就不算。
     每签股数按交易所申购单位：沪市主板 1000、深市主板/创业板/科创板 500、北交所 100。 */
  var LOT = { "北交所": 100, "沪市主板": 1000, "深市主板": 500, "创业板": 500, "科创板": 500 };
  function quant(arr, p) {
    if (!arr.length) return NaN;
    var c = arr.slice().sort(function (a, b) { return a - b; });
    if (c.length === 1) return c[0];
    var i = (c.length - 1) * p, lo = Math.floor(i), hi = Math.ceil(i);
    return c[lo] + (c[hi] - c[lo]) * (i - lo);
  }
  /* 三级口径：先同板块 → 同市场（北交所/沪深）→ 全样本；任一级样本 ≥3 才用，三级都不够就不估 */
  var EST_MIN = 3;
  function estBase(r) {
    var ok = S.rows.filter(function (x) { return isNum(x.ldChg) && isNum(x.close) && x.close > 0; });
    var bj = r.board === "北交所";
    var tiers = [
      { label: r.board, arr: ok.filter(function (x) { return x.board === r.board; }) },
      { label: bj ? "北交所" : "沪深", arr: ok.filter(function (x) { return (x.board === "北交所") === bj; }) },
      { label: "全样本", arr: ok }
    ];
    for (var i = 0; i < tiers.length; i++) if (tiers[i].arr.length >= EST_MIN) return tiers[i];
    return null;
  }
  function estOf(r) {
    /* v1.60.580：发行价「待定」的新股不再整段不出预估——先给涨幅口径（中位/P10–P90/破发计数），
       金额等定价后再折算，并在带底写明「待定价」，不硬造一个假的一手成本 */
    var noPx = !isNum(r.price) || r.price <= 0;
    var st = stateOf(r).k;
    if (st === "listed" || st === "unk") return null;                 /* 已上市看真实涨幅，不估 */
    var lot = LOT[r.board]; if (!isNum(lot)) return null;
    var base = estBase(r); if (!base) return null;
    var arr = base.arr.map(function (x) { return x.ldChg; });
    var med = quant(arr, 0.5), lo = quant(arr, 0.1), hi = quant(arr, 0.9);
    var broken = base.arr.filter(function (x) { return x.ldChg < 0; }).length;
    if (noPx) {
      return {
        noPx: true, lot: lot, bucket: base.label, n: base.arr.length,
        med: med, loP: lo, hiP: hi, broken: broken
      };
    }
    var one = function (p) { return r.price * lot * p / 100; };
    var midAll = (base.label !== "全样本" && S.stat && isNum(S.stat.med)) ? one(S.stat.med) : NaN;
    return {
      lot: lot, bucket: base.label, n: base.arr.length, med: med, loP: lo, hiP: hi, broken: broken,
      mid: one(med), loV: one(lo), hiV: one(hi), midAll: midAll
    };
  }
  function pct(v) { return (isNum(v) ? (v > 0 ? "+" : "") + v.toFixed(1) + "%" : "—"); }
  function yuan(v) { return v >= 0 ? "+" + Math.round(v) : "−" + Math.abs(Math.round(v)); }
  function estHtml(r) {
    var e = estOf(r); if (!e) return "";
    if (e.noPx) {
      /* 待定价：只给涨幅分布 + 破发计数，金额留白并说明等什么 */
      return '<div class="ipo-est est-band est-nopx"><div class="eb-main">' +
        '<u>预估首日涨幅·发行价待定</u><b class="ipo-est-mid">' + pct(e.med) + '</b>' +
        '<span class="ipo-est-rng">区间 ' + pct(e.loP) + ' ~ ' + pct(e.hiP) +
        ' · 一手 ' + e.lot + ' 股 · 金额待发行价公布后折算</span></div>' +
        '<div class="eb-side"><div><u>样本</u><b class="vflat">' + e.n + ' 只</b></div>' +
        '<div><u>破发</u><b class="' + (e.broken > 0 ? "vwarn" : "vflat") + '">' + e.broken + "/" + e.n + '</b></div></div>' +
        '<i class="ipo-est-tip">按' + e.bucket + '近 ' + RECENT + ' 天已上市 ' + e.n + ' 只真实首日涨幅（中位 ' + pct(e.med) +
        '，P10 ' + pct(e.loP) + '，P90 ' + pct(e.hiP) + '，破发 ' + e.broken + '/' + e.n + ' 只）折算；' +
        '这只还没公布发行价，所以先给收益率口径，定价后再补一手金额' +
        (e.n < 8 ? '；样本只有 ' + e.n + ' 只，参考性偏弱' : '') + '，是量级参考不是报价</i></div>';
    }
    /* v1.60.580：预估收益不再是一段文字，改成同一张卡片里的「收益带」：中枢大数字在左，
       中位涨幅 / 破发比例两个小格在右，口径说明压在带底。 */
    return '<div class="ipo-est est-band"><div class="eb-main">' +
      '<u>预计盈利·估算</u><b class="ipo-est-mid">' + yuan(e.mid) + ' 元</b>' +
      '<span class="ipo-est-rng">区间 ' + yuan(e.loV) + ' ~ ' + yuan(e.hiV) + ' 元 · 一手 ' + e.lot + ' 股' +
      (isNum(e.midAll) ? ' · 全样本折算 ' + yuan(e.midAll) + ' 元' : '') + '</span></div>' +
      '<div class="eb-side"><div><u>中位首日涨幅</u><b class="vhot">' + pct(e.med) + '</b></div>' +
      '<div><u>破发</u><b class="' + (e.broken > 0 ? "vwarn" : "vflat") + '">' + e.broken + "/" + e.n + '</b></div></div>' +
      '<i class="ipo-est-tip">按' + e.bucket + '近 ' + RECENT + ' 天已上市 ' + e.n + ' 只真实首日涨幅（中位 ' + pct(e.med) +
      '，P10 ' + pct(e.loP) + '，P90 ' + pct(e.hiP) + '，破发 ' + e.broken + '/' + e.n + ' 只）折算' +
      (e.bucket !== "全样本" && S.stat && isNum(S.stat.med)
        ? '；全样本中位 ' + pct(S.stat.med) + '（' + S.stat.n + ' 只）可作粗对照' : '') +
      (e.n < 8 ? '；样本只有 ' + e.n + ' 只，参考性偏弱' : '') + '，是量级参考不是报价</i></div>';  }

  function paint() {
    var host = $("ipoList"); if (!host) return;
    var today = ymd();
    var win = S.win;
    var list = S.rows.filter(function (r) {
      var st = stateOf(r).k;
      if (S.filter === "watch") return watchHas(r);
      if (S.filter === "listed") return st === "listed";
      if (S.filter === "apply") return st === "today" || st === "future";
      if (S.filter === "all") return true;
      if (win >= 9999) return true;          /* 「全部」= 把已入库的窗口（含近 60 天已上市）都列出来 */
      /* 时间窗：申购日或上市日落在窗口内 */
      var d1 = r.apply ? dayDiff(today, r.apply) : null;
      var d2 = r.list ? dayDiff(today, r.list) : null;
      return (d1 != null && d1 >= 0 && d1 <= win) || (d2 != null && d2 >= 0 && d2 <= win) || st === "today";
    });
    /* v1.60.556：排序三档——申购日（今天/最近在前）、上市日、首日涨幅（大在前，没有涨幅的沉底） */
    list.sort(function (a, b) {
      if (S.sort === "list") {
        var la = a.list || "9999", lb = b.list || "9999";
        if (la !== lb) return la < lb ? -1 : 1;
        return (a.apply || "") < (b.apply || "") ? -1 : 1;
      }
      if (S.sort === "chg") {
        var ca = isFinite(a.ldChg) ? a.ldChg : -1e9, cb2 = isFinite(b.ldChg) ? b.ldChg : -1e9;
        if (ca !== cb2) return cb2 - ca;
        return (a.apply || "") < (b.apply || "") ? -1 : 1;
      }
      var ka = a.apply || "9999", kb = b.apply || "9999";
      if (ka !== kb) return ka < kb ? -1 : 1;
      return (a.code || "") < (b.code || "") ? -1 : 1;
    });
    var badge = $("ipoBadge");    if (badge) badge.textContent = S.busy ? "取数中" : (S.rows.length ? S.rows.length + " 只" : "—");
    var alt = $("ipoAlert");      if (alt) alt.innerHTML = alertHtml();
    var hint = $("ipoHint");
    if (hint) {
      var base = "数据取东财「新股申购一览」；待申购票的「预计盈利」是按同板块（不足再退同市场）已上市样本折算的量级参考，不是报价。";
      var withChg = list.filter(function (r) { return isFinite(r.ldChg); }).length;
      if (S.sort === "chg" && list.length && withChg <= 1) {
        base += "当前窗口里" + (withChg ? "只有 1 只有首日涨幅" : "没有已上市的样本") + "，按涨幅排序看不出差别，想看排序换「全部」或「只看已上市」。";
      }
      hint.innerHTML = esc(base);
    }
    var sum = $("ipoSum");
    if (sum) {
      if (!S.stat) sum.innerHTML = S.rows.length ? "" : '<span class="cb-empty">还没有数据，点上面的「抓取新股」。</span>';
      else {
        var sg = function (v) { return (v > 0 ? "+" : "") + v.toFixed(1) + "%"; };
        var cls = function (v) { return !isFinite(v) ? "vflat" : (v > 0 ? "vhot" : (v < 0 ? "vwarn" : "vflat")); };
        var cards = [
          { k: "近 " + RECENT + " 天已上市", v: S.stat.n + " 只", c: "" },
          { k: "首日涨幅中位", v: sg(S.stat.med), c: cls(S.stat.med) }
        ];
        if (isFinite(S.stat.medBJ)) cards.push({ k: "北交所 " + S.stat.nBJ + " 只", v: "中位 " + sg(S.stat.medBJ), c: cls(S.stat.medBJ) });
        if (isFinite(S.stat.medHS)) cards.push({ k: "沪深 " + S.stat.nHS + " 只", v: "中位 " + sg(S.stat.medHS), c: cls(S.stat.medHS) });
        cards.push({ k: "区间", v: sg(S.stat.min) + " ~ " + sg(S.stat.max), c: "" });
        cards.push({ k: "破发", v: S.stat.broken + " 只", c: S.stat.broken > 0 ? "vwarn" : "vflat" });
        sum.innerHTML = '<div class="ipo-statgrid">' + cards.map(function (c) {
          return '<div class="ipo-statcard"><u>' + esc(c.k) + '</u><b class="' + c.c + '">' + esc(c.v) + "</b></div>";
        }).join("") + '</div>' +
          '<div class="ipo-statnote">北交所没有涨跌幅限制，首日涨幅天然比沪深高一个量级，别拿一个中位套两个市场。</div>';
      }
    }
    var rHead = $("ipoRefHead"), rBody = $("ipoRef"), rSec = $("ipoRefSec");
    if (rHead && rBody) {
      var RH = refHtml();
      rHead.innerHTML = RH.head;
      rBody.innerHTML = RH.body;
      if (rSec) rSec.style.display = RH.body ? "" : "none";
    }
    if (!list.length) {
      host.innerHTML = '<div class="cb-empty">这个窗口里没有新发行程' + (S.cache ? '（下面是上次抓到的快照）' : '') + '。</div>';
      return;
    }
    var cacheBanner = (!S.cache && S.ts && (Date.now() - S.ts > 0)) ? "" : (S.ts ? '<div class="cb-banner">离线快照 · 抓取于 ' + (new Date(S.ts).toLocaleString("zh-CN", { hour12: false }).slice(5, 16)) + '：下面是上次成功抓到的清单，不是实时数据。</div>' : "");
    var h = [cacheBanner];
    list.forEach(function (r) {
      var st = stateOf(r);
      var w = watchHas(r);
      var listPx = isNum(r.close) && r.close > 0;
      var chgTxt = isNum(r.ldChg) ? ((r.ldChg > 0 ? "+" : "") + r.ldChg.toFixed(2) + "%") : "—";
      var cls = "cb-pre-row ipo-one s-" + (st.k === "today" ? "apply" : st.k === "future" ? "reg" : st.k === "listed" ? "acc" : "board");
      h.push('<div class="' + cls + ' ipo-row">' +
        '<div class="cb-h"><b>' + esc(r.name) + "</b>" +
        '<i class="cb-tag ipo-b">' + esc(r.board || "—") + "</i>" +
        '<i class="cb-stage st-' + (st.k === "today" ? "apply" : "reg") + '">' + esc(st.t) + "</i>" +
        "<small>" + esc(r.code) + (r.list ? " · 上市 " + esc(r.list.slice(5)) : "") + "</small>" +
        '<button class="cb-star' + (w ? " on" : "") + '" data-ipowatch="' + esc(r.code) + '" aria-label="' +
        (w ? "取消关注" : "关注这只新股") + '">' + (w ? "★" : "☆") + "</button></div>" +
        '<div class="cb-kv">' +
        "<div><u>发行价</u><b>" + (isNum(r.price) ? fmt2(r.price) + " 元" : "待定") + "</b></div>" +
        "<div><u>发行量</u><b>" + (isNum(r.issueNum) ? r.issueNum.toFixed(0) + " 万股" : "—") + "</b></div>" +
        "<div><u>募资</u><b>" + (isNum(r.raiseF) ? fmt2(r.raiseF) + " 亿" : (isNum(r.price) && isNum(r.issueNum) ? fmt2(r.price * r.issueNum / 10000) + " 亿" : "—")) + "</b></div>" +
        "<div><u>网上中签率</u><b>" + (isNum(r.lwr) ? (r.lwr > 0.5 ? fmt2(r.lwr) + "%" : (r.lwr * 100).toFixed(3) + "%") : "—") + "</b></div>" +
        "<div><u>发行后 PE</u><b>" + (isNum(r.pe) ? fmt2(r.pe) : "—") + "</b></div>" +
        "<div><u>行业 PE</u><b>" + (isNum(r.indPE) ? fmt2(r.indPE) : "—") + "</b></div>" +
        "<div><u>顶格需市值</u><b>" + (isNum(r.topCap) ? (r.topCap >= 100 ? r.topCap.toFixed(0) : fmt2(r.topCap)) + " 万" : "—") + "</b></div>" +
        "<div><u>首日涨幅</u><b class=\"" + (isNum(r.ldChg) ? (r.ldChg > 0 ? "hot" : "warn") : "") + "\">" + chgTxt + "</b></div>" +
        "</div>" +
        '<div class="ipo-line">' +
        '<span>' + (r.apply ? "申购 " + esc(r.apply.slice(5)) : "申购日待定") + "</span>" +
        (r.applyCode ? '<span>申购代码 <b>' + esc(r.applyCode) + "</b></span>" : "") +
        (isNum(r.applyUpper) ? "<span>顶格申购 <b>" + (r.applyUpper / 10000).toFixed(2) + " 万股</b></span>" : "") +
        (r.ballotNum ? "<span>中签号 " + esc(r.ballotNum.slice(5)) + "</span>" : "") +
        (r.payDate ? "<span>缴款 " + esc(r.payDate.slice(5)) + "</span>" : "") +
        "</div>" +
        estHtml(r) +
        (listPx ? '<div class="cb-foot">首日收盘 ' + fmt2(r.close) + ' 元；涨幅相对发行价，用同一张报表的真实收盘算的。</div>' : "") +
        "</div>");
    });
    host.innerHTML = h.join("");
  }

  function body() {
    return '<div class="card cb-card"><h2><span class="cb-h2b">新</span>新股申购日历<i class="cb-badge cb-badge-soft" id="ipoBadge">—</i></h2>' +
      '<div class="cb-sub">沪 / 深 / 创业板 / 北交所新股：申购日、发行价、募资、中签率、PE、顶格市值，已上市补首日真实涨幅。</div>' +
      '<div class="ipo-tool" id="ipoTool">' +
      '<div class="ipo-tool-h"><b>筛选与排序</b><span class="ipo-tool-s">窗口 / 显示 / 排序，点选即生效</span>' +
      '<button class="cb-run" id="ipoRun">抓取新股</button></div>' +
      '<div class="ipo-tg"><u>窗口</u><div class="ipo-tgc" id="ipoBar">' +
      '<span class="cb-chip on" data-ipowin="7">本周（7 天）</span>' +
      '<span class="cb-chip" data-ipowin="30">未来 30 天</span>' +
      '<span class="cb-chip" data-ipowin="9999">全部</span></div></div>' +
      '<div class="ipo-tg"><u>显示</u><div class="ipo-tgc" id="ipoFilterBar">' +
      '<span class="cb-chip" data-ipofilter="apply">只看待申购</span>' +
      '<span class="cb-chip" data-ipofilter="listed">只看已上市</span>' +
      '<span class="cb-chip" data-ipofilter="watch">只看我关注的</span></div></div>' +
      '<div class="ipo-tg"><u>排序</u><div class="ipo-tgc" id="ipoSortBar">' +
      '<span class="cb-chip on" data-iposort="apply">申购日</span>' +
      '<span class="cb-chip" data-iposort="list">上市日</span>' +
      '<span class="cb-chip" data-iposort="chg">首日涨幅</span></div></div></div>' +
      '<div class="ipo-note" id="ipoNote"><div class="ipo-note-h">口径<i>数据源与算法，一眼看完</i></div>' +
      '<div class="ipo-note-b" id="ipoHint">数据取东财「新股申购一览」；待申购票的「预计盈利」是按同市场已上市样本折算的量级参考，不是报价。</div></div>' +
      '<div class="cb-alert" id="ipoAlert"></div>' +
      '<div class="cb-sum ipo-sum" id="ipoSum"></div>' +
      '<div id="ipoList"><div class="cb-empty">还没拉到新股清单。点上面的「抓取新股」。</div></div>' +
      '<div class="ipo-refsec" id="ipoRefSec" style="display:none">' +
      '<div class="ipo-refhead" id="ipoRefHead"></div><div class="ipo-refgrid" id="ipoRef"></div></div>' +
      '</div>' +
      '<div class="card"><h2 style="display:flex;align-items:center;gap:8px">新股这块的口径<button class="cb-calfbtn" id="ipoCalfBtn">展开口径</button></h2><div class="cb-form" id="ipoCalfBody" style="display:none">' +
      '<b>1. 行情清单</b>：东财 <code>RPTA_APP_IPOAPPLY</code>（新股申购一览），按申购日倒序取最近 2 页，只留「近 7 天申购过 → 未来待上市 → 近 60 天已上市」的窗口。<br>' +
      '<b>2. 字段口径</b>：发行价 = <code>ISSUE_PRICE</code>；发行量 = <code>ISSUE_NUM</code>（万股）；网上中签率 = <code>ONLINE_ISSUE_LWR</code>（东财给的是小数时乘 100，超过 0.5 的按已是百分数显示）；发行后 PE = <code>AFTER_ISSUE_PE</code>；行业 PE = <code>INDUSTRY_PE</code>；募资 = <code>TOTAL_RAISE_FUNDS</code>（亿元）；顶格申购需市值 = <code>TOP_APPLY_MARKETCAP</code>（万元）。板块按代码前缀归一（688→科创板、300/301→创业板、6→沪市主板、00x→深市主板、8/4/920→北交所），因为东财原值有「科创版」「创业板注册制」「深交所其他」这类口径名。<br>' +
      '<b>3. 首日涨幅</b>：<code>LD_CLOSE_CHANGE</code> 与 <code>CLOSE_PRICE</code>，相对发行价的真实收盘涨幅，不掺模型。<br>' +
      '<b>4. 为什么不给首日单点价</b>：可转债有「平价 → 溢价率」这个稳定锚（正股连续可算），新股没有——上市首日没有连续竞价可比价，涨幅主要由发行规模、题材热度、当日情绪与资金面决定，用历史中位去套单只新股，误差比转债大得多。所以这一块只给<b>历史分布 + 区间</b>，且<b>北交所与沪深分开统计</b>：北交所无涨跌幅限制，首日涨幅天然比沪深高一个量级，混一个中位就是错的。<br>' +
      '<b>5. 中签率与顶格</b>：中签率是网上公开发行的结果值，粒度粗；顶格市值写的是「按上限申购需要的市值门槛」，不是建议。<br>' +
      '<b>6. 申购实操行（v1.60.556 新增）</b>：<code>APPLY_CODE</code> 申购代码（沪市与股票代码不同，如科创板 688815 申购代码是 787815）；<code>ONLINE_APPLY_UPPER</code> 顶格申购股数（页面换成万股）；<code>BALLOT_NUM_DATE</code> 中签号公布日；<code>BALLOT_PAY_DATE</code> 缴款日。这四项是打新真正要照着做的，缺哪个就不显示哪一段，不补猜。<br>' +
      '<b>7. 排序</b>：申购日（今天和最近在前，默认）、上市日、首日涨幅（大的在前，还没上市／没有涨幅的沉底）；排序档位落盘 <code>chan_ipo_sort556</code>。<br>' +
      '<b>8. 关注与提醒（v1.60.557 新增）</b>：卡头星标＝本地关注（落盘 <code>chan_ipo_watch557</code>，不联网、不上传）；只对关注的票提醒，内容只看四个真实日期：申购、中签号、缴款（T-1 与当天）、上市（当天）。安卓壳有通知桥时当天同一批发一次系统通知（去重键 <code>chan_ipo_notified557</code>），桌面 EXE 与浏览器只在页内提示。<br>' +
      '<b>9. 参考股票记录（v1.60.558 新增）</b>：把近 60 天已上市的真实样本按首日涨幅排成卡片（名称 / 板块 / 首日涨幅 / 上市日 / 发行价 / 发行量），默认显示前 6 只、可展开全部（落盘 <code>chan_ipo_ref558</code>）。这些卡片是<b>已发生的结果</b>，用来对照量级，不是对任何一只待申购票的预测；北交所与沪深仍按 §4 分开看。<br>' +
      '<b>10. 预计盈利（v1.60.559 新增）</b>：只对「还没上市 + 发行价已知」的票显示，算法固定——① 取同板块已上市样本的真实首日涨幅；板块样本不足 3 只就退一档到同市场（北交所 / 沪深），还不够再退到全样本，都不够就<b>整段不出</b>；② 中位作中枢、P10–P90 作区间（线性插值分位）；③ 一手盈利 = 发行价 × 每签股数 × 涨幅。每签股数按交易所申购单位：沪市主板 1000 股、深市主板 / 创业板 / 科创板 500 股、北交所 100 股。样本少于 8 只时脚注明写「参考性偏弱」。已上市票不出估算（直接看真实涨幅）。它回答的是「这个量级的票历史上一手大概赚多少」，<b>不是报价、不是承诺</b>，破发次数同栏给出，让你知道尾部在哪。' +
      '<span style="color:#b3261e">新股发行信息以交易所公告为准；本页只做日历与统计，不构成投资建议。</span>' +
      '</div></div>';
  }

  function bind() {
    var run1 = $("ipoRun"); if (run1) run1.onclick = function () { run(false); };
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-iposort]"), function (b) {
      b.onclick = function () {
        S.sort = b.getAttribute("data-iposort");
        Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-iposort]"), function (x) {
          x.className = "cb-chip" + (x.getAttribute("data-iposort") === S.sort ? " on" : "");
        });
        try { localStorage.setItem("chan_ipo_sort556", S.sort); } catch (e) {}
        paint();
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-ipowin]"), function (b) {
      b.onclick = function () {
        S.win = +b.getAttribute("data-ipowin");
        Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-ipowin]"), function (x) { x.className = "cb-chip" + (x === b ? " on" : ""); });
        paint();
      };
    });
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-ipofilter]"), function (b) {
      b.onclick = function () {
        var f = b.getAttribute("data-ipofilter");
        S.filter = (S.filter === f) ? "none" : f;
        Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-ipofilter]"), function (x) {
          x.className = "cb-chip" + (S.filter === x.getAttribute("data-ipofilter") ? " on" : "");
        });
        paint();
      };
    });
    /* v1.60.557：星级关注（列表是动态生成的，用事件委托） */
    var hostL = $("ipoList");
    if (hostL) hostL.onclick = function (ev) {
      var t = ev.target || ev.srcElement;
      if (!t || !t.getAttribute) return;
      var code = t.getAttribute("data-ipowatch");
      if (!code) return;
      var r = S.rows.filter(function (x) { return x.code === code; })[0];
      if (!r) return;
      watchToggle(r); paint();
    };
    /* v1.60.558：「展开全部 N 只」/「收起」——按钮每次重绘都会重建，用容器事件委托 */
    var secR = $("ipoRefSec");
    if (secR) secR.onclick = function (ev) {
      var t = ev.target || ev.srcElement;
      if (!t || t.id !== "ipoRefMore") return;
      S.refOpen = !S.refOpen;
      try { localStorage.setItem("chan_ipo_ref558", S.refOpen ? "1" : "0"); } catch (e) {}
      paint();
    };
    /* v1.60.562：口径卡折叠——长说明默认收起，看的时候才展开 */
    var calBtn = $("ipoCalfBtn");
    if (calBtn) calBtn.onclick = function () {
      var b = $("ipoCalfBody"); if (!b) return;
      var open = b.style.display === "none";
      b.style.display = open ? "" : "none";
      calBtn.textContent = open ? "收起口径" : "展开口径";
      try { localStorage.setItem("chan_ipo_calf562", open ? "1" : "0"); } catch (e) {}
    };
  }

  function mount() {
    var host = $("cbPaneIpo") || $("ipoPane"); if (!host) return false;
    if (!S.inited) { host.innerHTML = body(); S.inited = true; bind(); }
    try {
      var s0 = localStorage.getItem("chan_ipo_sort556");
      if (s0 === "apply" || s0 === "list" || s0 === "chg") S.sort = s0;
      S.refOpen = localStorage.getItem("chan_ipo_ref558") === "1";
      var calf = localStorage.getItem("chan_ipo_calf562") === "1";
      var cbody = $("ipoCalfBody"), cbtn = $("ipoCalfBtn");
      if (cbody && cbtn) { cbody.style.display = calf ? "" : "none"; cbtn.textContent = calf ? "收起口径" : "展开口径"; }
    } catch (e) {}
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-iposort]"), function (x) {
      x.className = "cb-chip" + (x.getAttribute("data-iposort") === S.sort ? " on" : "");
    });
    return true;
  }

  function enter() {
    try {
      if (!mount()) return;
      watchLoad();
      if (load()) { stat(); paint(); if (!S.busy && (!S.ts || Date.now() - S.ts > 3600000)) run(true); }
      else if (!S.busy) run(true);
      else paint();
      notifyWatch();
    } catch (e) {
      S.err = (e && e.message) || String(e);
      var h = $("ipoHint"); if (h) h.textContent = "加载出错：" + S.err;
    }
  }

  window.IPO = {
    version: V, enter: enter, run: function () { return run(false); }, state: function () { return S; },
    rows: rows, paint: paint, stat: stat, dayDiff: dayDiff, stateOf: stateOf, body: body,
    watch: function () { return S.watch; }, watchLoad: watchLoad, watchHas: watchHas, watchCount: watchCount,
    watchToggle: watchToggle, watchRows: watchRows, watchAlerts: watchAlerts, notifyWatch: notifyWatch,
    hasNativeNotify: hasNativeNotify, alertHtml: alertHtml
  };
})();



