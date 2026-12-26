/*! cj.js — 缠解模块（v1.60.287 新增，v1.60.288 取数改新浪分钟接口，高级授权专属）
 * 真实行情 → 引擎结构（包含处理 / 分型 / 笔 / 线段 / 中枢 / 买卖点 / 背驰）→ Canvas 画图
 * 级别联动：主级别 → 次级别 → 次次级别，逐级拆解背驰段；也支持只看单级别
 * 只在 LIC.isPro() / 试用期为真时可见可用；结构一律调 chan.js 同一套引擎函数，不另算一套。
 * 仅供技术结构分析，不构成投资建议。
 */
(function () {
  "use strict";

  var V = "1.60.316";
  var LV_NEXT = { "周线": "日线", "日线": "30分钟", "60分钟": "30分钟", "30分钟": "5分钟", "15分钟": "5分钟", "5分钟": "1分钟" };

  var S = {
    inited: false, busy: false, code: "600519", level: "日线", n: 100,
    mode: "multi", main: null, l1: null, l2: null,
    layers: { merged: true, fx: true, bi: true, seg: true, piv: true, bs: true, div: true, macd: true },
    focus: null, err1: "", err2: "", src: "在线行情"
  };

  /* ---------------- 授权 ---------------- */
  function isPro() {
    try { return !!(window.LIC && LIC.isPro && LIC.isPro()); } catch (e) { return false; }
  }
  function tierText() {
    try {
      if (!window.LIC) return "未知";
      var t = LIC.tier ? LIC.tier() : "free";
      return t === "pro" ? "高级授权" : (t === "trial" ? "试用（视同高级）" : (t === "basic" ? "基础授权" : "免费版"));
    } catch (e) { return "未知"; }
  }

  /* ---------------- 取数 ---------------- */
  /* v1.60.287：东财分钟线在部分网络不可达（实测 ERR_EMPTY_RESPONSE），分钟级别改走新浪同一 JSONP 接口
     （scale=5/15/30/60 实测可用），失败再回退页面原取数链，两侧都不通才报错，绝不拿别的级别冒充。 */
  var SINA_SCALE = { "5分钟": 5, "15分钟": 15, "30分钟": 30, "60分钟": 60 };
  function sinaSym(code) {
    var c = String(code || "").replace(/\D/g, "");
    if (!c) return "";
    var h = c.charAt(0);
    if (h === "6" || h === "9") return "sh" + c;
    if (h === "8" || h === "4") return "bj" + c;
    return "sz" + c;
  }
  /* 新浪 jsonp_v2 在 file:// / WebView 下用 fetch 会被 CORS 挡（origin=null），改用 script 注入：
     回调变量名换成本模块唯一的 __CJ_K<n>，读到后立即清理，避免污染全局。 */
  var CJ_SEQ = 0;
  function jsonpArray(url) {
    return new Promise(function (resolve, reject) {
      var name = "__CJ_K" + (++CJ_SEQ) + "_" + Date.now();
      var el = document.createElement("script"), done = false;
      var timer = setTimeout(function () { finish(new Error("取数超时")); }, 20000);
      function cleanup() {
        try { if (el.parentNode) el.parentNode.removeChild(el); } catch (e) {}
        try { delete window[name]; } catch (e) {}
      }
      function finish(err) {
        if (done) return;
        done = true; clearTimeout(timer);
        var arr = window[name];
        cleanup();
        if (err) return reject(err);
        if (!arr || !arr.length) return reject(new Error("空响应"));
        resolve(arr);
      }
      el.onload = function () { finish(null); };
      el.onerror = function () { finish(new Error("网络错误")); };
      el.src = String(url).replace("var%20_=", "var%20" + name + "=");
      document.head.appendChild(el);
    });
  }
  function sinaBars(code, scale, n) {
    var ask = Math.min(1023, Math.max(60, n));
    var url = "https://quotes.sina.cn/cn/api/jsonp_v2.php/var%20_=/CN_MarketDataService.getKLineData?symbol=" +
      sinaSym(code) + "&scale=" + scale + "&ma=no&datalen=" + ask + "&_t=" + Date.now();
    return jsonpArray(url).then(function (arr) {
      var bars = [];
      for (var k = 0; k < arr.length; k++) {
        var r = arr[k] || {};
        var o = { date: String(r.day || ""), open: +r.open, high: +r.high, low: +r.low, close: +r.close, volume: +(r.volume || 0) };
        if (isFinite(o.open) && isFinite(o.high) && isFinite(o.close)) bars.push(o);
      }
      if (!bars.length) throw new Error("解析到 0 根");
      return bars.length > n ? bars.slice(-n) : bars;
    });
  }
  function barsFor(code, level, n) {
    var urlFn = window.klineUrlForLevel, parseFn = window.parseKlineForLevel, promise = window.fetchKlinePromise;
    if (!urlFn || !parseFn || !promise) return Promise.reject(new Error("取数函数不可用"));
    if (SINA_SCALE[level]) {
      return sinaBars(code, SINA_SCALE[level], n).catch(function () { return legacyBars(code, level, n, urlFn, parseFn, promise); });
    }
    return legacyBars(code, level, n, urlFn, parseFn, promise);
  }
  function legacyBars(code, level, n, urlFn, parseFn, promise) {
    var ask = n;
    if (level === "周线") ask = Math.min(1023, Math.max(240, n * 5));
    var url = urlFn(code, level, ask);
    return promise(url).then(function (text) {
      if (!text) throw new Error("空响应");
      var csv = parseFn(text, code, level);
      var bars = toBars(csv);
      if (!bars.length) throw new Error("解析到 0 根");
      return bars.length > n ? bars.slice(-n) : bars;
    });
  }
  function toBars(csv) {
    if (typeof window.loadKlines === "function") {
      try { var k = window.loadKlines(csv); if (k && k.length) return k; } catch (e) {}
    }
    var out = [], lines = String(csv || "").trim().split(/\r?\n/);
    for (var i = 1; i < lines.length; i++) {
      var f = lines[i].split(",");
      if (f.length < 5) continue;
      var o = { date: String(f[0]).replace(/\//g, "-").trim(), open: +f[1], high: +f[2], low: +f[3], close: +f[4], volume: +(f[5] || 0) };
      if (!isFinite(o.open) || !isFinite(o.high) || !isFinite(o.close)) continue;
      out.push(o);
    }
    return out;
  }
  function analyzeBars(bars, level) {
    if (typeof window.analyze !== "function") throw new Error("引擎 analyze 不可用");
    return window.analyze(bars, { level: level });
  }
  function mergedOf(bars) {
    try {
      var m = window.mergeInclusionWithMap ? window.mergeInclusionWithMap(bars) : null;
      if (m && m.pro && m.groups) return { pro: m.pro, groups: m.groups };
    } catch (e) {}
    return { pro: bars.slice(), groups: bars.map(function (_, i) { return [i]; }) };
  }

  /* ---------------- 页面骨架 ---------------- */
  function hero() {
    return '<div class="cj-hero">' +
      '<div class="cj-hero-b"><span class="cj-hero-tag">缠解</span><h1>结构拆解图</h1></div>' +
      '<p>取真实行情，把包含处理 → 分型 → 笔 → 线段 → 中枢 → 买卖点 / 背驰逐层画出来，再把背驰段拆到次级别、次次级别。</p>' +
      '<div class="cj-hero-note">高级授权专属 · 与「分析」页同一套 chan.js 引擎，结构口径一致</div>' +
      '</div>';
  }
  function form() {
    return '<div class="card cj-card">' +
      '<div class="cj-row">' +
      '<div class="cj-f" style="flex:0 0 34%"><label>标的</label><input id="cjCode" type="text" inputmode="numeric" placeholder="600519" value="600519"></div>' +
      '<div class="cj-f" style="flex:1"><label>主级别</label><select id="cjLevel">' +
      '<option value="日线">日线</option><option value="30分钟">30 分钟</option><option value="5分钟">5 分钟</option><option value="周线">周线</option>' +
      '</select></div>' +
      '<div class="cj-f" style="flex:0 0 21%"><label>根数</label><input id="cjN" type="number" min="60" max="1000" step="20" value="100"></div>' +
      '</div>' +
      '<div class="cj-modes"><span class="chip on" data-cjm="multi">多级别联动</span><span class="chip" data-cjm="single">只看单级别</span></div>' +
      '<div class="cj-actions"><button class="mini-btn" id="cjRun">取数并画图</button></div>' +
      '<div class="cj-hint" id="cjHint">默认 600519 日线 100 根。日线走新浪日线接口，分钟线（30/5 分钟等）走新浪分钟接口，均取真实行情。</div>' +
      '</div>';
  }
  function layerBar() {
    var L = [["merged", "合并K"], ["fx", "分型"], ["bi", "笔"], ["seg", "线段"], ["piv", "中枢"], ["bs", "买卖点"], ["div", "背驰"], ["macd", "MACD"]];
    return '<div class="card cj-card cj-layers"><div class="cj-lb">图层</div><div class="cj-chips">' +
      L.map(function (x) {
        return '<span class="chip' + (S.layers[x[0]] ? " on" : "") + '" data-cjl="' + x[0] + '">' + x[1] + "</span>";
      }).join("") + "</div></div>";
  }
  function card(id, title, sub, h) {
    return '<div class="card cj-card" id="' + id + 'Card">' +
      '<div class="cj-ct"><b>' + title + '</b><span id="' + id + 'Sub">' + sub + '</span></div>' +
      '<canvas id="' + id + '" class="cj-cv" style="height:' + h + 'px"></canvas>' +
      '<div class="cj-lg" id="' + id + 'Lg"></div>' +
      '<div class="cj-say" id="' + id + 'Say"></div>' +
      '<div class="cj-retry" id="' + id + 'Retry" style="display:none"><button class="mini-btn ghost" data-cjr="' + id + '">重新取这一层</button></div>' +
      '</div>';
  }
  function body() {
    return hero() + form() + layerBar() +
      card("cjMain", "主图", "K 线 / 合并 / 分型 / 笔 / 段 / 中枢 / 买卖点 / 背驰", 350) +
      card("cjMerge", "合并 K 图", "包含处理后的 K 与顶 / 底分型", 210) +
      card("cjL1", "次级别拆解", "同一日期区间内部结构", 220) +
      card("cjL2", "次次级别拆解", "再下一层内部结构", 220) +
      '<div class="card cj-card" id="cjStatsCard"><div class="cj-ct"><b>结构清单</b><span id="cjStatsSub"></span></div><div id="cjStats" class="cj-tb"></div></div>';
  }
  function lock() {
    return '<div class="card cj-lock">' +
      '<div class="cj-lock-t">缠解 · 高级授权专属</div>' +
      '<p>这个模块要把一笔 / 一段的背驰拆到次级别、次次级别，属于全量结构还原，只对<b>高级授权</b>开放。</p>' +
      '<p class="cj-lock-s">当前档位：<b>' + tierText() + '</b></p>' +
      '<p class="cj-lock-s">升级路径：更多 → 设置与关于 → 授权与激活（授权码绑定本机机器码）。</p>' +
      '</div>';
  }

  function injectCss() {
    if (document.getElementById("cj-css")) return;
    var st = document.createElement("style");
    st.id = "cj-css";
    st.textContent = [
      ".cj-hero{background:linear-gradient(150deg,#2b1b3a 0,#4b2456 55%,#6b2f4a 100%);border-radius:16px;padding:16px 15px 14px;color:#fff;margin-bottom:10px}",
      ".cj-hero-b{display:flex;align-items:center;gap:8px}",
      ".cj-hero-tag{background:rgba(255,255,255,.16);border:1px solid rgba(255,255,255,.28);border-radius:8px;padding:2px 8px;font-size:11px;font-weight:700}",
      ".cj-hero h1{font-size:20px;margin:0;font-weight:800;letter-spacing:.5px}",
      ".cj-hero p{font-size:11.5px;line-height:1.7;opacity:.92;margin:8px 0 0}",
      ".cj-hero-note{margin-top:8px;font-size:10.5px;opacity:.72}",
      ".cj-card{margin-bottom:10px}",
      ".cj-row{display:flex;gap:8px;align-items:flex-end}",
      ".cj-f{min-width:0}",
      ".cj-f label{display:block;font-size:10.5px;color:#8a9099;margin-bottom:4px}",
      ".cj-modes{display:flex;gap:6px;margin-top:10px}",
      ".cj-modes .chip{font-size:10.5px;padding:4px 10px;border-radius:999px;background:#f4f1ec;color:#6b7280;border:1px solid #e6e0d8}",
      ".cj-modes .chip.on{background:#fdf3f2;color:#8e1414;border-color:#e8c4c1;font-weight:700}",
      ".cj-actions{display:flex;gap:8px;margin-top:10px}",
      ".cj-actions .mini-btn{flex:1;margin-top:0}",
      ".cj-hint{font-size:10.5px;color:#8a9099;line-height:1.65;margin-top:8px}",
      ".cj-hint.bad{color:#9b1c15}",
      ".cj-layers{display:flex;align-items:center;gap:8px}",
      ".cj-lb{font-size:10.5px;color:#8a9099;flex:0 0 auto}",
      ".cj-chips{display:flex;flex-wrap:wrap;gap:5px;flex:1}",
      ".cj-chips .chip{cursor:pointer;font-size:10px;padding:3px 8px;border-radius:999px;background:#f4f1ec;color:#6b7280;border:1px solid #e6e0d8}",
      ".cj-chips .chip.on{background:#fdf3f2;color:#8e1414;border-color:#e8c4c1;font-weight:700}",
      ".cj-ct{display:flex;align-items:baseline;justify-content:space-between;gap:8px;margin-bottom:6px}",
      ".cj-ct b{font-size:13px;color:#2b3038}",
      ".cj-ct span{font-size:10px;color:#8a9099;text-align:right}",
      ".cj-cv{width:100%;display:block;border-radius:10px;background:#fff;border:1px solid #efe9e1}",
      ".cj-lg{display:flex;flex-wrap:wrap;gap:8px;font-size:9.5px;color:#8b9199;margin-top:6px}",
      ".cj-lg i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:3px;vertical-align:-1px}",
      ".cj-say{font-size:10.5px;color:#5b6270;line-height:1.7;margin-top:6px}",
      ".cj-retry{margin-top:8px}",
      ".cj-retry .mini-btn{margin-top:0;height:32px;font-size:11.5px}",
      ".cj-tb{overflow-x:auto}",
      ".cj-tb table{width:100%;border-collapse:collapse;font-size:10.5px}",
      ".cj-tb th,.cj-tb td{padding:4px 5px;border-bottom:1px solid #f1ede7;text-align:right;white-space:nowrap}",
      ".cj-tb th:first-child,.cj-tb td:first-child{text-align:left}",
      ".cj-tb th{color:#8a9099;font-weight:600}",
      ".cj-tb .up{color:#c62828}.cj-tb .dn{color:#0f7b3f}",
      ".cj-lock{padding:18px 15px}",
      ".cj-lock-t{font-size:15px;font-weight:800;color:#8e1414;margin-bottom:8px}",
      ".cj-lock p{font-size:12px;color:#5b6270;line-height:1.8;margin:0 0 6px}",
      ".cj-lock-s{font-size:11px;color:#8a9099}"
    ].join("");
    document.head.appendChild(st);
  }

  /* ---------------- 挂载 / 绑定 ---------------- */
  function mount() {
    var host = document.getElementById("viewCj");
    if (!host) return false;
    injectCss();
    if (!isPro()) { host.innerHTML = lock(); S.inited = false; return true; }
    if (!S.inited) {
      host.innerHTML = body();
      S.inited = true;
      bind();
    }
    return true;
  }
  function each(sel, fn) { Array.prototype.slice.call(document.querySelectorAll(sel)).forEach(fn); }
  function bind() {
    var run = document.getElementById("cjRun");
    if (run) run.onclick = function () { runChart(); };
    each("#viewCj .cj-chips .chip", function (c) {
      c.onclick = function () {
        var k = c.getAttribute("data-cjl");
        S.layers[k] = !S.layers[k];
        c.className = "chip" + (S.layers[k] ? " on" : "");
        repaint();
      };
    });
    each("#viewCj .cj-modes .chip", function (c) {
      c.onclick = function () {
        S.mode = c.getAttribute("data-cjm");
        each("#viewCj .cj-modes .chip", function (x) { x.className = "chip"; });
        c.className = "chip on";
        if (S.main) runChart();
      };
    });
    var code = document.getElementById("cjCode"), lv = document.getElementById("cjLevel"), n = document.getElementById("cjN");
    if (code) code.addEventListener("keydown", function (e) { if (e.key === "Enter") runChart(); });
    if (n) n.addEventListener("keydown", function (e) { if (e.key === "Enter") runChart(); });
    if (lv) lv.onchange = function () {
      if (lv.value === "30分钟" || lv.value === "5分钟") hint("分钟线走新浪分钟接口；单源上限 1023 根，日线大区间会盖不满，界面会写明实际覆盖起点。");
      runChart();
    };
    each("#viewCj .cj-retry .mini-btn", function (b) {
      b.onclick = function () { runChart(); };
    });
  }

  function hint(t, bad) {
    var el = document.getElementById("cjHint");
    if (!el) return;
    el.textContent = t || "";
    el.className = "cj-hint" + (bad ? " bad" : "");
  }

  /* ---------------- 主流程 ---------------- */
  function runChart() {
    if (S.busy || !isPro()) return;
    var codeEl = document.getElementById("cjCode"), lvEl = document.getElementById("cjLevel"), nEl = document.getElementById("cjN");
    var code = String((codeEl && codeEl.value) || "").replace(/[^\dA-Za-z.]/g, "").trim() || "600519";
    var level = (lvEl && lvEl.value) || "日线";
    var n = parseInt((nEl && nEl.value) || "100", 10);
    if (!isFinite(n)) n = 100;
    n = Math.max(60, Math.min(1000, n));
    S.code = code; S.level = level; S.n = n;
    var btn = document.getElementById("cjRun");
    if (btn) { btn.disabled = true; btn.textContent = "取数中…"; }
    S.busy = true;
    hint("正在取 " + code + " " + level + " " + n + " 根真实行情…");
    setRetry("cjMain", false); setRetry("cjL1", false); setRetry("cjL2", false);

    barsFor(code, level, n).then(function (bars) {
      var use = bars.slice(-n);
      if (use.length < 30) throw new Error("只取到 " + use.length + " 根，不足 30 根");
      var ana = analyzeBars(use, level);
      var mg = mergedOf(use);
      S.main = { k: use, ana: ana, pro: mg.pro, groups: mg.groups, level: level, n: use.length };
      S.focus = pickFocus(ana, use);
      S.l1 = null; S.l2 = null; S.err1 = ""; S.err2 = "";
      if (S.mode === "single") return null;
      return loadLower();
    }).then(function () {
      S.busy = false;
      if (btn) { btn.disabled = false; btn.textContent = "取数并画图"; }
      paintAll();
      var a = S.main.ana;
      var msg = "已取 " + S.main.n + " 根（" + d0(S.main.k) + " → " + d1(S.main.k) + "）· 笔 " + (a.pens || []).length +
        " · 段 " + (a.segments || []).length + " · 中枢 " + (a.pivots || []).length +
        " · 买卖点 " + (a.buy_sell_candidates || []).length +
        " · 背驰 " + ((a.divergence_pen_candidates || []).length + (a.divergence_candidates || []).length);
      if (S.err1) msg += "。次级别：" + S.err1;
      hint(msg, !!S.err1);
    }).catch(function (e) {
      S.busy = false;
      if (btn) { btn.disabled = false; btn.textContent = "取数并画图"; }
      S.main = null; S.l1 = null; S.l2 = null;
      hint("主图取数失败：" + emsg(e) + "。行情源被限流时等 1~2 分钟，或点「重新取这一层」重试。", true);
      setRetry("cjMain", true);
      paintAll();
    });
  }
  function emsg(e) { return String((e && e.message) || e || "未知错误").slice(0, 80); }
  function d0(k) { return k && k.length ? String(k[0].date).slice(0, 10) : "—"; }
  function d1(k) { return k && k.length ? String(k[k.length - 1].date).slice(0, 10) : "—"; }

  function pickFocus(ana, k) {
    var pens = ana.pens || [], segs = ana.segments || [];
    var a0 = d0(k), a1 = d1(k);
    var dpc = ana.divergence_pen_candidates || [];
    if (dpc.length) {
      var x = dpc[0], c = pens[x.c_pen], b = pens[x.b_pen];
      if (c && b) return { from: b.start_date || a0, to: c.end_date || a1, label: "背驰 b/c 段", kind: "div" };
    }
    if (segs.length) {
      var s = segs[segs.length - 1];
      return { from: s.start_date || a0, to: s.end_date || a1, label: "最后一段", kind: "seg" };
    }
    return { from: a0, to: a1, label: "全部", kind: "all" };
  }

  /* 下层要拉多少根：按主图覆盖的交易天数折算，避免固定 240 根盖不住主图区间（新浪 datalen 上限 1023）。 */
  var PER_DAY = { "60分钟": 4, "30分钟": 8, "15分钟": 16, "5分钟": 48, "1分钟": 240 };
  function daysOf(bars, level) {
    var n = (bars && bars.length) || 0;
    if (!n) return 60;
    if (level === "周线") return n * 5;
    return Math.max(5, Math.ceil(n / (PER_DAY[level] || 1)));
  }
  function askFor(lv, days) {
    return Math.max(120, Math.min(1023, Math.ceil(days * (PER_DAY[lv] || 1))));
  }
  function loadLower() {
    var lv1 = LV_NEXT[S.level];
    if (!lv1) { S.err1 = "该级别没有下一层"; return Promise.resolve(); }
    var days = daysOf(S.main && S.main.k, S.level);
    return barsFor(S.code, lv1, askFor(lv1, days)).then(function (k1) {
      S.l1 = mkLayer(k1, lv1);
      var lv2 = LV_NEXT[lv1];
      if (!lv2) return null;
      return barsFor(S.code, lv2, askFor(lv2, days)).then(function (k2) {
        S.l2 = mkLayer(k2, lv2);
      }).catch(function (e) {
        S.l2 = null;
        S.err2 = (lv2 === "1分钟") ? "行情源不提供 1 分钟线（新浪最小 5 分钟），次次级别无法拆解；可把主级别换成 60 分钟或以上" : emsg(e);
      });
    }).catch(function (e) {
      S.l1 = null; S.l2 = null; S.err1 = emsg(e);
    });
  }
  function mkLayer(k, level) {
    var f = S.focus;
    var win = sliceByRange(k, f && f.from, f && f.to);
    var use = win.length >= 60 ? win : k.slice(-120);
    var need = daysOf(S.main && S.main.k, S.level) * (PER_DAY[level] || 1);
    var cover = need > 0 ? win.length / need : 1;
    var ana = analyzeBars(use, level);
    var mg = mergedOf(use);
    /* v1.60.287：narrowed 原来只看 win 够不够 60 根，会误标「按主图区间裁剪」——
       新浪 datalen 上限 1023，5 分钟只够约 21 个交易日，日线 200 根的区间必然盖不全。
       现在同时看覆盖率：不足 80% 就标 full=false，界面写清实际起点，不假装覆盖完整 */
    return { k: use, ana: ana, pro: mg.pro, groups: mg.groups, level: level, n: use.length,
      narrowed: win.length >= 60, full: win.length >= 60 && cover >= 0.8, cover: Math.round(cover * 100) };
  }
  function sliceByRange(k, from, to) {
    if (!from || !to) return k;
    var a = String(from).slice(0, 10), b = String(to).slice(0, 10);
    return k.filter(function (x) { var d = String(x.date).slice(0, 10); return d >= a && d <= b; });
  }

  /* ---------------- 绘制调度 ---------------- */
  function paintAll() {
    requestAnimationFrame(function () {
      paint("cjMain", S.main, { h: 350, main: true });
      paint("cjMerge", S.main, { h: 210, mergeOnly: true });
      paint("cjL1", S.l1, { h: 220, band: true });
      paint("cjL2", S.l2, { h: 220, band: true });
      syncText();
    });
  }
  function repaint() {
    paint("cjMain", S.main, { h: 350, main: true });
    paint("cjMerge", S.main, { h: 210, mergeOnly: true });
    paint("cjL1", S.l1, { h: 220, band: true });
    paint("cjL2", S.l2, { h: 220, band: true });
  }
  function setRetry(id, on) {
    var el = document.getElementById(id + "Retry");
    if (el) el.style.display = on ? "block" : "none";
  }
  function syncText() {
    var showSub = S.mode === "multi";
    ["cjL1", "cjL2"].forEach(function (id) {
      var c = document.getElementById(id + "Card");
      if (c) c.style.display = showSub ? "block" : "none";
    });
    var lv1 = LV_NEXT[S.level] || "—", lv2 = LV_NEXT[lv1] || "—";
    var s1 = document.getElementById("cjL1Sub"), s2 = document.getElementById("cjL2Sub");
    if (s1) s1.textContent = lv1 + (S.focus ? " · 主图" + S.focus.label : "");
    if (s2) s2.textContent = lv2;
    var m = document.getElementById("cjMergeSub");
    if (m && S.main) m.textContent = "原始 " + S.main.n + " 根 → 合并后 " + S.main.pro.length + " 根";
    var t1 = document.getElementById("cjL1Say"), t2 = document.getElementById("cjL2Say");
    if (t1) t1.textContent = S.l1 ? statText(S.l1) : ("次级别未取到：" + (S.err1 || "—") + "。可点「重新取这一层」重试，或切「只看单级别」。");
    if (t2) t2.textContent = S.l2 ? statText(S.l2) : ("次次级别未取到：" + (S.err2 || "—") + "。");
    setRetry("cjL1", !S.l1);
    setRetry("cjL2", !S.l2);
    var sp = document.getElementById("cjMainSay");
    if (sp) sp.textContent = S.main ? mainSay(S.main) : "主图无数据。";
    statsTable();
  }
  function statText(D) {
    var a = D.ana, k = D.k, f = S.focus;
    var inR = function (d) {
      if (!f || !f.from) return true;
      var x = String(d || "").slice(0, 10);
      return x >= String(f.from).slice(0, 10) && x <= String(f.to).slice(0, 10);
    };
    var pens = (a.pens || []).filter(function (p) { return inR(p.end_date); }).length;
    var pivN = (a.pivots || []).filter(function (p) { return inR(p.end_date); }).length;
    return D.level + " · " + k.length + " 根（" + d0(k) + " → " + d1(k) + "）" +
      (D.full ? "，按主图区间裁剪" :
        (D.narrowed ? "，源上限 1023 根，只覆盖 " + d0(k) + " 之后（主图区间约 " + Math.min(99, D.cover || 0) + "%）"
          : "，区间内不足 60 根，改用最近 120 根")) +
      " · 笔 " + pens + " · 中枢 " + pivN + " · 段 " + (a.segments || []).length +
      " · 买卖点 " + (a.buy_sell_candidates || []).length;
  }
  function mainSay(D) {
    var a = D.ana, f = S.focus;
    var parts = [];
    parts.push(D.level + " " + D.n + " 根");
    if (f) parts.push("拆解焦点：" + f.label + "（" + String(f.from).slice(0, 10) + " → " + String(f.to).slice(0, 10) + "）");
    var piv = (a.pivots || [])[(a.pivots || []).length - 1];
    if (piv) parts.push("最近中枢 ZD " + fmtP(piv.ZD) + " / ZG " + fmtP(piv.ZG) + "（" + piv.count + " 笔）");
    var bs = (a.buy_sell_candidates || []);
    if (bs.length) {
      var b0 = bs[bs.length - 1];
      parts.push("最近信号：" + b0.type + (b0.date ? "（" + String(b0.date).slice(0, 10) + "）" : ""));
    } else parts.push("本样本无买卖点");
    var dv = (a.divergence_pen_candidates || []);
    if (dv.length) parts.push("背驰候选 " + dv.length + " 处，已标黄");
    return parts.join(" · ");
  }
  function statsTable() {
    var host = document.getElementById("cjStats");
    if (!host) return;
    if (!S.main) { host.innerHTML = '<div class="cj-say">无数据</div>'; return; }
    var a = S.main.ana;
    var rows = [];
    (a.segments || []).slice(-4).forEach(function (s, i) {
      rows.push(["段" + (i + 1), (s.dir === "up" ? "向上" : "向下"), s.start_date + " → " + s.end_date, fmtP(s.low) + "~" + fmtP(s.high)]);
    });
    (a.pivots || []).slice(-3).forEach(function (p, i) {
      var kd = p.kind === "seg" ? "段中枢" : (p.kind === "pen" ? "笔中枢" : (p.kind || "笔中枢"));
      rows.push(["中枢" + (i + 1), kd + " · " + (p.count || 0) + " 笔", p.start_date + " → " + p.end_date, "ZD " + fmtP(p.ZD) + " / ZG " + fmtP(p.ZG)]);
    });
    var bs = (a.buy_sell_candidates || []);
    bs.slice(-5).forEach(function (b) {
      var pr = bsPrice(b, a);
      rows.push([b.type, b.dir || "-", String(b.date || "").slice(0, 10), pr != null ? fmtP(pr) : "—"]);
    });
    var dv = (a.divergence_pen_candidates || []).slice(-3);
    dv.forEach(function (d, i) {
      rows.push(["背驰" + (i + 1), d.dir === "up" ? "向上" : "向下", (a.pens[d.c_pen] || {}).end_date || "", "力度 " + (d.speed_ratio != null ? (+d.speed_ratio).toFixed(2) : "—")]);
    });
    if (!rows.length) { host.innerHTML = '<div class="cj-say">这一段没构出段 / 中枢 / 买卖点，可加大根数再看。</div>'; return; }
    var h = '<table><thead><tr><th>对象</th><th>方向/类型</th><th>区间</th><th>关键位</th></tr></thead><tbody>';
    rows.forEach(function (r) {
      var cls = /买|向上/.test(r[1]) ? "up" : (/卖|向下/.test(r[1]) ? "dn" : "");
      h += "<tr><td>" + r[0] + '</td><td class="' + cls + '">' + r[1] + "</td><td>" + r[2] + "</td><td>" + r[3] + "</td></tr>";
    });
    host.innerHTML = h + "</tbody></table>";
    var sub = document.getElementById("cjStatsSub");
    if (sub) sub.textContent = S.level + " · " + a.meta.kline_count + " 根 / 合并 " + a.meta.processed_count;
  }

  function paint(id, D, opt) {
    var cv = document.getElementById(id);
    if (!cv) return;
    var lg = document.getElementById(id + "Lg");
    var dpr = window.devicePixelRatio || 1;
    var W = cv.clientWidth || 340, H = opt.h;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    var g = cv.getContext("2d");
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    if (!D) {
      g.fillStyle = "#a2a8b0"; g.font = "11px -apple-system,sans-serif"; g.textAlign = "center";
      g.fillText(opt.mergeOnly ? "无数据" : "暂无数据", W / 2, H / 2);
      if (lg) lg.innerHTML = "";
      return;
    }
    draw(g, W, H, D, opt, lg);
  }

  /* ---------------- 绘制核心 ---------------- */
  function draw(g, W, H, D, opt, lg) {
    var k = D.k, n = k.length;
    if (!n) return;
    var ana = D.ana || {}, groups = D.groups || [], L = S.layers;
    var PADL = 4, PADR = 4, PADT = 14, PADB = 15;
    var macdH = (opt.main && L.macd) ? Math.round((H - PADT - PADB) * 0.24) : 0;
    var priceB = H - PADB - (macdH ? macdH + 6 : 0);

    var lo = Infinity, hi = -Infinity;
    k.forEach(function (b) { if (b.low < lo) lo = b.low; if (b.high > hi) hi = b.high; });
    (ana.pivots || []).forEach(function (p) {
      [p.ZD, p.ZG, p.DD, p.GG].forEach(function (z) { if (isFinite(z)) { if (z < lo) lo = z; if (z > hi) hi = z; } });
    });
    if (!isFinite(lo) || !isFinite(hi) || hi <= lo) { lo = (lo || 0) - .1; hi = (hi || 1) + .1; }
    var pad = (hi - lo) * .07; lo -= pad; hi += pad;

    var spanX = W - PADL - PADR - 2;
    var x = function (i) { return PADL + 1 + spanX * (n <= 1 ? 0 : i / (n - 1)); };
    var y = function (p) { return PADT + (hi - p) / (hi - lo) * (priceB - PADT); };
    var bw = Math.max(1, Math.min(7, spanX / n * .62));

    /* 网格与价格刻度 */
    g.strokeStyle = "#f4f0ea"; g.lineWidth = 1; g.font = "9px -apple-system,sans-serif";
    g.textAlign = "left"; g.fillStyle = "#a8aeb6";
    [0, .5, 1].forEach(function (t) {
      var p = hi - (hi - lo) * t, yy = Math.round(y(p)) + .5;
      g.beginPath(); g.moveTo(PADL, yy); g.lineTo(W - PADR, yy); g.stroke();
      g.fillText(fmtP(p), PADL + 2, yy - 2);
    });
    g.textAlign = "center";
    var tk = Math.min(5, n);
    for (var t = 0; t < tk; t++) {
      var ii = Math.round((n - 1) * t / Math.max(1, tk - 1)), bb = k[ii];
      if (!bb) continue;
      g.fillStyle = "#a8aeb6";
      g.fillText(String(bb.date).slice(5, 10), Math.max(16, Math.min(W - 16, x(ii))), H - 3);
    }

    /* 中枢 */
    if (!opt.mergeOnly && L.piv) {
      (ana.pivots || []).forEach(function (p) {
        var i1 = pvIdx(p, "start", ana, groups), i2 = pvIdx(p, "end", ana, groups);
        if (i1 == null || i2 == null) return;
        var x1 = x(i1), x2 = x(i2), yT = y(Math.max(p.ZG, p.ZD)), yB = y(Math.min(p.ZG, p.ZD));
        var hh = Math.max(2, yB - yT), ww = Math.max(2, x2 - x1);
        g.fillStyle = "rgba(184,85,75,.12)";
        g.fillRect(x1, yT, ww, hh);
        g.strokeStyle = "rgba(184,85,75,.5)"; g.setLineDash([3, 2]); g.lineWidth = 1;
        g.strokeRect(x1, yT, ww, hh); g.setLineDash([]);
        if (opt.main && ww > 46) {
          g.fillStyle = "#a34a41"; g.font = "8.5px -apple-system,sans-serif"; g.textAlign = "left";
          g.fillText("ZG " + fmtP(p.ZG), x1 + 2, yT + 8);
          g.fillText("ZD " + fmtP(p.ZD), x1 + 2, Math.min(yB - 2, yT + 17));
          g.textAlign = "center";
        }
      });
    }

    /* 背驰：b 段细框、c 段（离开段）实带 + 各自标注 */
    if (!opt.mergeOnly && L.div) {
      (ana.divergence_pen_candidates || []).slice(0, 2).forEach(function (d) {
        var pa = (ana.pens || [])[d.b_pen], pc = (ana.pens || [])[d.c_pen];
        if (!pa || !pc) return;
        var bx1 = x(penA(pa, groups)), bx2 = x(penB(pa, groups));
        var cx1 = x(penA(pc, groups)), cx2 = x(penB(pc, groups));
        /* c 段：浅橙底 + 虚线边框 */
        g.fillStyle = "rgba(196,124,26,.14)";
        g.fillRect(cx1, PADT, Math.max(2, cx2 - cx1), priceB - PADT);
        g.strokeStyle = "rgba(196,124,26,.7)"; g.setLineDash([4, 3]); g.lineWidth = 1;
        g.strokeRect(cx1, PADT, Math.max(2, cx2 - cx1), priceB - PADT); g.setLineDash([]);
        /* b 段：更细的灰虚线框 */
        g.strokeStyle = "rgba(150,150,150,.75)"; g.setLineDash([2, 2]);
        g.strokeRect(bx1, PADT + 12, Math.max(2, bx2 - bx1), priceB - PADT - 12); g.setLineDash([]);
        g.font = "8.5px -apple-system,sans-serif"; g.textAlign = "center";
        var lbl = (opt.band ? "本层 " : "") + "c 背驰";
        var lw = g.measureText(lbl).width + 8;
        var blx = Math.min(W - 12, Math.max(12, (bx1 + bx2) / 2));
        var clx = Math.min(W - lw / 2 - 2, Math.max(lw / 2 + 2, (cx1 + cx2) / 2));
        g.fillStyle = "#8a8f96"; g.fillText("b", blx, PADT + 24);
        g.fillStyle = "rgba(255,255,255,.85)";
        g.fillRect(clx - lw / 2, PADT + 1, lw, 11);
        g.fillStyle = "#a8681a";
        g.fillText(lbl, clx, PADT + 9);
        if (d.speed_ratio != null) {
          g.font = "7.5px -apple-system,sans-serif";
          g.fillText("力度 " + (+d.speed_ratio).toFixed(2), clx, PADT + 19);
        }
      });
    }

    /* 次级别图：把主图拆解区间标出来，让人一眼看出「拆的是哪一段」 */
    if (opt.band && S.focus) {
      var fd0 = String(S.focus.from).slice(0, 10), fd1 = String(S.focus.to).slice(0, 10);
      var ia = -1, ib = -1;
      for (var q = 0; q < n; q++) {
        var dq = String(k[q].date).slice(0, 10);
        if (ia < 0 && dq >= fd0 && dq <= fd1) ia = q;
        if (dq >= fd0 && dq <= fd1) ib = q;
      }
      if (ia >= 0 && ib >= ia) {
        var bx1b = x(ia), bx2b = x(ib);
        g.strokeStyle = "rgba(196,124,26,.55)"; g.lineWidth = 1.4; g.setLineDash([5, 3]);
        g.beginPath(); g.moveTo(bx1b, PADT); g.lineTo(bx1b, priceB); g.stroke();
        g.beginPath(); g.moveTo(bx2b, PADT); g.lineTo(bx2b, priceB); g.stroke();
        g.setLineDash([]);
        g.fillStyle = "#a8681a"; g.font = "8px -apple-system,sans-serif"; g.textAlign = "center";
        /* v1.60.287：两级卡片标题已写明「主图最后一段 / 主图背驰 b/c 段」，两侧橙虚线本身就是区间标记；
           这里再写字会和「本层 c 背驰 / 力度」标签撞在同一行，故只留虚线不写字 */

        g.textAlign = "center";
      }
    }

    /* 原始 K */
    var dim = (L.merged && !opt.mergeOnly) ? .3 : 1;
    for (var i = 0; i < n; i++) {
      var b = k[i];
      if (opt.mergeOnly) break;
      var up = b.close >= b.open;
      var col = up ? "#c62828" : "#0f7b3f";
      g.globalAlpha = dim; g.strokeStyle = col; g.fillStyle = col; g.lineWidth = 1;
      var xx = Math.round(x(i)) + .5;
      g.beginPath(); g.moveTo(xx, y(b.high)); g.lineTo(xx, y(b.low)); g.stroke();
      var yo = y(b.open), yc = y(b.close);
      g.fillRect(xx - bw / 2, Math.min(yo, yc), bw, Math.max(1, Math.abs(yc - yo)));
      g.globalAlpha = 1;
    }

    /* 合并 K：主图淡描，专图实画 */
    if (L.merged || opt.mergeOnly) {
      var pro = D.pro || [];
      if (opt.mergeOnly) {
        /* 专图：按合并序列等距画，分型对齐处理序列索引 */
        var m = pro.length;
        var xm = function (pi) { return PADL + 1 + spanX * (m <= 1 ? 0 : pi / (m - 1)); };
        var bwm = Math.max(1.6, Math.min(10, spanX / m * .6));
        var y2 = function (p) { return PADT + (hi - p) / (hi - lo) * (H - PADT - 22); };
        for (var pi = 0; pi < m; pi++) {
          var pb = pro[pi], pUp = pb.close >= pb.open;
          var cx = xm(pi);
          g.strokeStyle = pUp ? "#c62828" : "#0f7b3f"; g.fillStyle = "rgba(255,255,255,.6)"; g.lineWidth = 1.2;
          g.beginPath(); g.moveTo(Math.round(cx) + .5, y2(pb.high)); g.lineTo(Math.round(cx) + .5, y2(pb.low)); g.stroke();
          var po = y2(pb.open), pcl = y2(pb.close);
          g.fillRect(cx - bwm / 2, Math.min(po, pcl), bwm, Math.max(1.5, Math.abs(pcl - po)));
          g.strokeRect(cx - bwm / 2, Math.min(po, pcl), bwm, Math.max(1.5, Math.abs(pcl - po)));
        }
        if (L.fx) {
          (ana.fractals || []).forEach(function (f) {
            var pj = f.idx;
            if (pj == null || pj >= m) return;
            var fx2 = xm(pj), isTop = f.type === "top";
            var py = isTop ? y2(f.high) - 6 : y2(f.low) + 6;
            g.fillStyle = isTop ? "#b26a00" : "#1a4b8c";
            g.beginPath();
            if (isTop) { g.moveTo(fx2, py + 5); g.lineTo(fx2 - 3.2, py - 1.6); g.lineTo(fx2 + 3.2, py - 1.6); }
            else { g.moveTo(fx2, py - 5); g.lineTo(fx2 - 3.2, py + 1.6); g.lineTo(fx2 + 3.2, py + 1.6); }
            g.closePath(); g.fill();
          });
        }
        if (lg) lg.innerHTML = '<span><i style="background:#c62828"></i>合并 K（红涨绿跌）</span><span><i style="background:#b26a00"></i>顶分型</span><span><i style="background:#1a4b8c"></i>底分型</span>';
        return;
      }
      for (var pj2 = 0; pj2 < pro.length; pj2++) {
        var pb2 = pro[pj2], grp = groups[pj2] || [pj2];
        var cx2 = (x(grp[0]) + x(grp[grp.length - 1])) / 2;
        var pw = Math.max(2.4, Math.min(bw * 2.4, x(grp[grp.length - 1]) - x(grp[0]) + bw));
        var up2 = pb2.close >= pb2.open;
        g.strokeStyle = up2 ? "#c62828" : "#0f7b3f"; g.fillStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1.3;
        g.beginPath(); g.moveTo(Math.round(cx2) + .5, y(pb2.high)); g.lineTo(Math.round(cx2) + .5, y(pb2.low)); g.stroke();
        var o2 = y(pb2.open), c2 = y(pb2.close);
        g.fillRect(cx2 - pw / 2, Math.min(o2, c2), pw, Math.max(1.6, Math.abs(c2 - o2)));
        g.strokeRect(cx2 - pw / 2, Math.min(o2, c2), pw, Math.max(1.6, Math.abs(c2 - o2)));
      }
    }

    /* 分型：主图只画「已连成笔」的分型（笔端点），避免几百根时被三角淹没；合并K图全画 */
    if (L.fx && !opt.mergeOnly) {
      var penIdxSet = {};
      (ana.pens || []).forEach(function (p) { penIdxSet[p.start_idx] = 1; penIdxSet[p.end_idx] = 1; });
      var useAll = !(ana.pens || []).length;
      (ana.fractals || []).forEach(function (f) {
        if (!useAll && !penIdxSet[f.idx]) return;
        var oi = origOf(groups, f.idx);
        if (oi == null) return;
        var isTop = f.type === "top", px = x(oi);
        var py = isTop ? y(f.high) - 7 : y(f.low) + 7;
        g.fillStyle = isTop ? "#b26a00" : "#1a4b8c";
        g.beginPath();
        if (isTop) { g.moveTo(px, py + 5); g.lineTo(px - 3.4, py - 2); g.lineTo(px + 3.4, py - 2); }
        else { g.moveTo(px, py - 5); g.lineTo(px - 3.4, py + 2); g.lineTo(px + 3.4, py + 2); }
        g.closePath(); g.fill();
      });
    }

    /* 笔 */
    if (L.bi && !opt.mergeOnly) {
      var pts = penPoints(ana, groups);
      if (pts.length > 1) {
        g.strokeStyle = "#33373d"; g.lineWidth = 1.4; g.beginPath();
        pts.forEach(function (p, i3) { i3 ? g.lineTo(x(p.i), y(p.p)) : g.moveTo(x(p.i), y(p.p)); });
        g.stroke();
        g.fillStyle = "#33373d";
        pts.forEach(function (p) { g.beginPath(); g.arc(x(p.i), y(p.p), 1.7, 0, 6.2832); g.fill(); });
      }
    }

    /* 线段 */
    if (L.seg && !opt.mergeOnly) {
      var sp = segPoints(ana, groups);
      if (sp.length > 1) {
        g.strokeStyle = "rgba(26,75,140,.9)"; g.lineWidth = 2.6; g.lineJoin = "round"; g.beginPath();
        sp.forEach(function (p, i4) { i4 ? g.lineTo(x(p.i), y(p.p)) : g.moveTo(x(p.i), y(p.p)); });
        g.stroke();
        g.fillStyle = "#1a4b8c";
        sp.forEach(function (p) { g.beginPath(); g.arc(x(p.i), y(p.p), 2.5, 0, 6.2832); g.fill(); });
      }
    }

    /* 买卖点 */
    if (L.bs && !opt.mergeOnly) {
      (ana.buy_sell_candidates || []).forEach(function (b) {
        var oi = idxByDate(k, String(b.date || "").slice(0, 10));
        if (oi == null) return;
        var pr = bsPrice(b, ana);
        if (pr == null || !isFinite(pr)) return;
        var buy = /买/.test(b.type || ""), obs = /观察/.test(b.type || "");
        var cx3 = x(oi), cy3 = y(pr);
        var col = buy ? "198,40,40" : "15,123,63";
        /* 信号竖线：密集 K 里也能一眼定位 */
        g.strokeStyle = "rgba(" + col + ",.45)"; g.lineWidth = 1; g.setLineDash([2, 2]);
        g.beginPath(); g.moveTo(Math.round(cx3) + .5, PADT); g.lineTo(Math.round(cx3) + .5, priceB); g.stroke();
        g.setLineDash([]);
        /* 顶部小标签 */
        var lb = bsShort(b.type);
        g.fillStyle = "rgba(" + col + "," + (obs ? .5 : .92) + ")";
        g.fillRect(Math.max(1, cx3 - 8), PADT + 2, 16, 10);
        g.fillStyle = "#fff"; g.font = "bold 7.5px -apple-system,sans-serif"; g.textAlign = "center";
        g.fillText(lb, cx3, PADT + 10);
        /* 圆点 */
        g.beginPath(); g.arc(cx3, cy3, 7.5, 0, 6.2832);
        g.fillStyle = buy ? "#c62828" : "#0f7b3f"; g.globalAlpha = obs ? .45 : 1; g.fill(); g.globalAlpha = 1;
        g.strokeStyle = "#fff"; g.lineWidth = 1.2; g.stroke();
        g.fillStyle = "#fff"; g.font = "bold 8px -apple-system,sans-serif";
        g.fillText(lb, cx3, cy3 + 2.8);
      });
    }

    /* MACD */
    if (macdH && L.macd) drawMacd(g, W, H, PADB, macdH, D);

    if (lg) {
      var it = [];
      if (L.merged) it.push(["#c62828", "合并K"]);
      if (L.fx) it.push(["#1a4b8c", "底分型"], ["#b26a00", "顶分型"]);
      if (L.bi) it.push(["#33373d", "笔"]);
      if (L.seg) it.push(["#1a4b8c", "线段"]);
      if (L.piv) it.push(["#b8554b", "中枢"]);
      if (L.bs) it.push(["#c62828", "买点"], ["#0f7b3f", "卖点"]);
      if (L.div) it.push(["#c47c1a", "背驰段"]);
      lg.innerHTML = it.map(function (x2) { return '<span><i style="background:' + x2[0] + '"></i>' + x2[1] + "</span>"; }).join("");
    }
  }

  function drawMacd(g, W, H, PADB, macdH, D) {
    var ms = D.ana.macd_series || {};
    var dif = ms.dif || [], dea = ms.dea || [], hist = ms.hist || [];
    var len = Math.max(dif.length, dea.length, hist.length);
    if (!len) return;
    var top = H - PADB - macdH, bot = H - PADB - 2, mid = (top + bot) / 2;
    var mx = 1e-4;
    dif.concat(dea).concat(hist).forEach(function (v) { if (isFinite(v) && Math.abs(v) > mx) mx = Math.abs(v); });
    g.strokeStyle = "#eae5dd"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(4, Math.round(mid) + .5); g.lineTo(W - 4, Math.round(mid) + .5); g.stroke();
    var step = (W - 8) / Math.max(1, len - 1);
    var xx = function (i) { return 4 + step * i; };
    var yy = function (v) { return mid - (v / mx) * (macdH / 2 - 4); };
    for (var i = 0; i < hist.length; i++) {
      var v = hist[i];
      if (!isFinite(v)) continue;
      g.fillStyle = v >= 0 ? "rgba(198,40,40,.55)" : "rgba(15,123,63,.55)";
      var y0 = yy(0), y1 = yy(v);
      g.fillRect(xx(i) - Math.max(.6, step * .3), Math.min(y0, y1), Math.max(1, step * .6), Math.max(.6, Math.abs(y1 - y0)));
    }
    var line = function (arr, c) {
      if (!arr.length) return;
      g.strokeStyle = c; g.lineWidth = 1.1; g.beginPath();
      var st = false;
      for (var j = 0; j < arr.length; j++) {
        if (!isFinite(arr[j])) continue;
        st ? g.lineTo(xx(j), yy(arr[j])) : (g.moveTo(xx(j), yy(arr[j])), st = true);
      }
      g.stroke();
    };
    line(dif, "#c47c1a"); line(dea, "#1a4b8c");
    g.fillStyle = "#a8aeb6"; g.font = "8px -apple-system,sans-serif"; g.textAlign = "left";
    g.fillText("MACD", 5, top + 8);
  }

  /* ---------------- 工具 ---------------- */
  function origOf(groups, proIdx) {
    var gr = groups[proIdx];
    if (!gr || !gr.length) return null;
    return gr[Math.floor(gr.length / 2)];
  }
  function penA(p, groups) { return p.raw_start_idx != null ? p.raw_start_idx : (origOf(groups, p.start_idx) || 0); }
  function penB(p, groups) { return p.raw_end_idx != null ? p.raw_end_idx : (origOf(groups, p.end_idx) || 0); }
  function pvIdx(pv, side, ana, groups) {
    var pens = ana.pens || [];
    var p = side === "start" ? pens[pv.pen_start != null ? pv.pen_start : pv.start_pen]
                             : pens[pv.pen_end != null ? pv.pen_end : pv.end_pen];
    if (!p) return null;
    return side === "start" ? penA(p, groups) : penB(p, groups);
  }
  function penPoints(ana, groups) {
    var out = [];
    (ana.pens || []).forEach(function (p) {
      var a = penA(p, groups), b = penB(p, groups);
      if (!out.length) out.push({ i: a, p: p.start_price });
      out.push({ i: b, p: p.end_price });
    });
    return out;
  }
  function segPoints(ana, groups) {
    var pens = ana.pens || [], out = [];
    (ana.segments || []).forEach(function (s) {
      var p1 = pens[s.start_pen], p2 = pens[s.end_pen];
      if (!p1 || !p2) return;
      if (!out.length) out.push({ i: penA(p1, groups), p: p1.start_price });
      out.push({ i: penB(p2, groups), p: p2.end_price });
    });
    return out;
  }
  function idxByDate(k, d) {
    if (!d) return null;
    for (var i = k.length - 1; i >= 0; i--) if (String(k[i].date).slice(0, 10) === d) return i;
    return null;
  }
  function bsPrice(b, ana) {
    if (b.price != null && isFinite(b.price)) return b.price;
    var p = (ana.pens || [])[b.pen_idx];
    return p ? p.end_price : null;
  }
  function bsShort(t) {
    t = t || "";
    if (t.indexOf("三卖") === 0) return "S3";
    if (t.indexOf("三买") === 0) return "B3";
    var m = t.match(/([一二三])(买|卖)/);
    if (m) {
      var num = ["一", "二", "三"].indexOf(m[1]) + 1;
      return (m[2] === "买" ? "B" : "S") + num;
    }
    return /买/.test(t) ? "B" : (t ? "S" : "·");
  }
  function fmtP(p) {
    if (!isFinite(p)) return "—";
    return Math.abs(p) >= 100 ? p.toFixed(1) : p.toFixed(2);
  }

  /* ---------------- 更多页入口（仅高级可见） ---------------- */
  function syncEntry() {
    var more = document.getElementById("viewMore");
    if (!more) return;
    var box = document.getElementById("cjEntry");
    if (!isPro()) { if (box && box.parentNode) box.parentNode.removeChild(box); return; }
    if (box) return;
    var d = document.createElement("div");
    d.id = "cjEntry";
    d.className = "card";
    d.style.marginBottom = "10px";
    d.innerHTML = '<div style="display:flex;align-items:center;justify-content:space-between;gap:10px">' +
      '<div style="min-width:0"><div style="font-size:13.5px;font-weight:800;color:#2b3038">缠解 · 结构拆解图</div>' +
      '<div style="font-size:10.5px;color:#8a9099;line-height:1.6;margin-top:3px">真实行情：合并 K、分型、笔、段、中枢、买卖点、背驰，逐级拆到次次级别</div></div>' +
      '<button class="mini-btn" style="flex:0 0 auto;width:auto;height:34px;padding:0 14px;margin-top:0;font-size:12px" data-cjgo="1">进入</button></div>';
    var anchor = more.querySelector(".card");
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(d, anchor);
    else more.appendChild(d);
    var b = d.querySelector("[data-cjgo]");
    if (b) b.onclick = function () { if (window.showView) window.showView("cj"); };
  }

  function enter() {
    if (!mount()) return;
    if (!isPro()) return;
    if (!S.main && !S.busy) runChart();
  }

  function hook() {
    if (window.__cjHooked) return;
    var old = window.showView;
    if (typeof old !== "function") return;
    window.__cjHooked = true;
    var wrapped = function (v) {
      old(v);
      try {
        if (v === "cj") enter();
        if (v === "more") syncEntry();
      } catch (e) {}
    };
    window.showView = wrapped;
    window.__showView = wrapped;
  }

  window.CJ = {
    version: V,
    enter: enter,
    run: runChart,
    state: function () { return S; },
    focus: function () { return S.focus; },
    isPro: isPro
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", function () { hook(); syncEntry(); });
  } else { hook(); syncEntry(); }
})();
