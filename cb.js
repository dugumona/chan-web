/*! cb.js — 可转债模块（v1.60.543 新增）
 * 只做两件事：把「最近一周要上市的可转债」从东财公开清单里捞出来，
 * 再用真实盘口（正股价、已上市同评级转债的溢价率中位数）算出上市首日的合理价与一手收益。
 * 数据源：datacenter-web.eastmoney.com（可转债发行与上市清单，含评级/规模/转股价/中签率）
 *         qt.gtimg.cn（正股与已上市转债的实时价）
 * 口径全部写在页面「口径与算法」卡里，算出来的只是区间中枢，不是承诺，不构成投资建议。
 */
(function () {
  "use strict";

  var V = "1.60.679";
  var EM = "https://datacenter-web.eastmoney.com/api/data/v1/get";
  var KL = "https://push2his.eastmoney.com/api/qt/stock/kline/get";
  var COLS = "SECURITY_CODE,SECUCODE,SECURITY_NAME_ABBR,LISTING_DATE,PUBLIC_START_DATE,BOND_START_DATE,RATING," +
             "ACTUAL_ISSUE_SCALE,INITIAL_TRANSFER_PRICE,CONVERT_STOCK_CODE,SECURITY_SHORT_NAME,ONLINE_GENERAL_LWR,ISSUE_PRICE";
  var STORE = "chan_cb_v1", SORTKEY = "chan_cb_sort544", WKEY = "chan_cb_watch1", NOTIFY_KEY = "chan_cb_notified1";
  var FKEY = "chan_cb_fd1";     // 首日快照缓存：{ld, par1, px1, prem}，首日数据不变，取到一次就一直用
  var BASE_DAYS = 90;          // 基准溢价取最近 90 天已上市的同评级转债
  var MIN_BASE_N = 3;          // 同评级不足 3 只就不算该桶中位数，退回全样本
  var PB_EDGES = [80, 100, 120];                                              // 首日平价分档（文章口径：低平价给高溢价）
  var PB_LABEL = ["平价 <80", "平价 80–100", "平价 100–120", "平价 ≥120"];

  var S = {
    inited: false, busy: false, pre: [], preBusy: false, preTs: 0, preCache: false, preStage: "all", preLim: 20, preStale: 0, preSort: "prog", win: 7, rate: "all", only: false,
    watch: {}, watchOnly: false, fd: {}, fdN: 0, fdMiss: 0, fdBusy: false, raw: null, quotes: null,
    rows: [], listed: [], base: {}, baseAll: null, ts: 0, err: "", realtime: true, sample: 0, sort: "space", dev: null
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ymd(ms) { var d = new Date(ms == null ? Date.now() : ms); return d.getFullYear() + "-" + (d.getMonth() + 1 < 10 ? "0" : "") + (d.getMonth() + 1) + "-" + (d.getDate() < 10 ? "0" : "") + d.getDate(); }

  /* ---------------- 取数 ---------------- */
  /* 东财 datacenter 支持 callback= 的 JSONP；file:// 下用 script 注入最稳（fetch 也通，但先走 JSONP 不挑壳） */
  var SEQ = 0;
  function jsonp(url, timeout) {
    return new Promise(function (resolve, reject) {
      var name = "__CB_K" + (++SEQ) + "_" + Date.now();
      var el = document.createElement("script"), done = false;
      var tm = setTimeout(function () { fin(new Error("请求超时（东财清单）")); }, timeout || 15000);
      function clean() {
        try { if (el.parentNode) el.parentNode.removeChild(el); } catch (e) {}
        try { delete window[name]; } catch (e) {}
      }
      function fin(err) {
        if (done) return;
        done = true; clearTimeout(tm);
        var v = window[name];
        clean();
        if (err) return reject(err);
        if (!v) return reject(new Error("空响应（东财清单）"));
        resolve(v);
      }
      el.onload = function () { fin(null); };
      el.onerror = function () { fin(new Error("网络错误（东财清单）")); };
      el.src = url + "&callback=" + name;
      document.head.appendChild(el);
    });
  }

  /* v1.60.544：手机 WebView 里 file:// 页面直接 fetch https 会被拦（Origin: null 被当成不可信），
     所以安卓包内优先走 MainActivity 的 AndroidBridge.fetchKline（原生取、原生按 charset 解码），
     桌面 EXE / 浏览器再退回 fetch，最后才是 JSONP。 */
  function bridgeGet(url) {
    return new Promise(function (res, rej) {
      if (!(window.AndroidBridge && typeof AndroidBridge.fetchKline === "function")) return rej(new Error("没有原生桥"));
      var name = "__cbr" + Math.random().toString(36).slice(2);
      var done = false;
      var timer = setTimeout(function () {
        if (done) return;
        done = true; try { delete window[name]; } catch (e) {}
        rej(new Error("原生桥超时（20s）"));
      }, 20000);
      window[name] = function (txt) {
        if (done) return;
        done = true; clearTimeout(timer);
        try { delete window[name]; } catch (e) {}
        txt = (typeof txt === "string") ? txt : String(txt == null ? "" : txt);
        if (txt.indexOf("__ERR__") === 0) rej(new Error("原生桥：" + txt.slice(7).split("|")[0]));
        else res(txt);
      };
      try { AndroidBridge.fetchKline(url, name); } catch (e) { rej(e); }
    });
  }
  /* 桌面壳（windows\ChanTheory.Win\Form1.cs）在页面脚本之前装了 __winFetch：
     postMessage → 原生 HttpClient，回调 "__ERR__..." 表示失败。纯浏览器里没有这个函数。 */
  function winGet(url) {
    return new Promise(function (res, rej) {
      if (typeof window.__winFetch !== "function") return rej(new Error("没有桌面桥"));
      try {
        window.__winFetch(url, function (txt) {
          txt = (typeof txt === "string") ? txt : String(txt == null ? "" : txt);
          if (txt.indexOf("__ERR__") === 0) rej(new Error("桌面桥：" + txt.slice(7).split("|")[0]));
          else res(txt);
        }, 22000);
      } catch (e) { rej(e); }
    });
  }
  function textGet(url) {
    return bridgeGet(url).catch(function (e1) {
      return winGet(url).catch(function (e2) {
        if (typeof fetch !== "function") throw e2;
        return fetch(url, { cache: "no-store" }).then(function (r) {
          if (!r.ok) throw new Error("HTTP " + r.status);
          return r.text();
        }).catch(function (e3) {
          throw new Error([e1 && e1.message, e2 && e2.message, e3 && e3.message].filter(Boolean).join(" / "));
        });
      });
    });
  }
  /* 响应可能是纯 JSON，也可能被 callback 包成 cbXXX({...})，统一剥壳 */
  function parseAny(t) {
    var x = String(t || "").replace(/^\uFEFF/, "").trim();
    if (!x) throw new Error("空响应");
    if (x.indexOf("__ERR__") === 0) throw new Error("取数失败：" + x.slice(7).split("|")[0]);
    if (x.charAt(0) !== "{") {
      var a = x.indexOf("("), b = x.lastIndexOf(")");
      if (a > 0 && b > a) x = x.slice(a + 1, b);
    }
    return JSON.parse(x);
  }

  function emPage(p, size) {
    var url = EM + "?reportName=RPT_BOND_CB_LIST&columns=" + COLS +
      "&pageNumber=" + p + "&pageSize=" + size + "&sortColumns=LISTING_DATE&sortTypes=-1&source=WEB&client=WEB&_t=" + Date.now();
    function pick(j) {
      if (!j || !j.result || !j.result.data) throw new Error("东财清单没有返回数据");
      return j.result.data;
    }
    return textGet(url).then(function (t) { return pick(parseAny(t)); })
      .catch(function (e) {
        window.__cbFetchErr = String(e && e.message || e);
        return jsonp(url, 15000).then(pick);
      });
  }
  function emAll(pages) {
    var i = 1, out = [];
    function step() {
      if (i > pages) return Promise.resolve(out);
      return emPage(i, 200).then(function (d) { out = out.concat(d); i++; return step(); });
    }
    return step();
  }

  /* 腾讯：一次可带几十个代码，返回 v_shXXXXXX="..."；GBK 编码，用 arrayBuffer + TextDecoder 解 */
  function qtRaw(symbols) {
    var url = "https://qt.gtimg.cn/q=" + symbols.join(",") + "&_t=" + Date.now();
    /* 桥回来的已经是按 charset（腾讯是 GBK）解好的文本，直接用；桌面才自己解 GBK */
    return bridgeGet(url).catch(function () {
      if (typeof fetch !== "function") throw new Error("没有可用的取数通路");
      return fetch(url, { cache: "no-store" }).then(function (r) { return r.arrayBuffer(); }).then(function (buf) {
        if (typeof TextDecoder === "function") {
          try { return new TextDecoder("gbk").decode(buf); } catch (e) {}
          return new TextDecoder("utf-8").decode(buf);
        }
        var bin = "";
        var u8 = new Uint8Array(buf);
        for (var i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
        return bin;   // 没有 TextDecoder 时数字字段仍是 ASCII，价格照旧能解析
      });
    });
  }
  function qtParse(txt) {
    var out = {}, re = /v_([a-z]{2}[0-9A-Za-z.]+)="([^"]*)"/g, m;
    while ((m = re.exec(txt))) {
      var f = String(m[2]).split("~");
      if (f.length < 4) continue;
      var px = +f[3];
      if (!(px > 0)) continue;
      out[m[1]] = { price: px, name: f[1], pct: +f[32], chg: +f[31] };
    }
    return out;
  }

  function prefix(code, market) {
    var c = String(code || "").replace(/\D/g, "");
    if (!c) return "";
    if (market === "CNSESH" || c.charAt(0) === "6" || c.charAt(0) === "9") return "sh" + c;
    if (market === "CNSESZ" || c.charAt(0) === "0" || c.charAt(0) === "3") return "sz" + c;
    if (c.charAt(0) === "8" || c.charAt(0) === "4") return "bj" + c;
    return "sz" + c;
  }
  function secSym(secucode, code) {
    var sc = String(secucode || "");
    if (sc.indexOf(".") > 0) {
      var tail = sc.split(".")[1].toUpperCase();
      return (tail === "SH" ? "sh" : tail === "SZ" ? "sz" : "bj") + code;
    }
    return prefix(code);
  }

  function batches(arr, n) {
    var out = [];
    for (var i = 0; i < arr.length; i += n) out.push(arr.slice(i, i + n));
    return out;
  }
  function qtAll(symbols) {
    var uniq = [], seen = {};
    symbols.forEach(function (s) { if (s && !seen[s]) { seen[s] = 1; uniq.push(s); } });
    var out = {};
    function pull(b) {
      return qtRaw(b).then(function (t) { var q = qtParse(t); Object.keys(q).forEach(function (k) { out[k] = q[k]; }); })
        .catch(function () { return null; });
    }
    function missing() {
      return uniq.filter(function (s) { return !out[s]; });
    }
    /* 实测腾讯一次给 24 个以上时偶发只回一半，所以按 25 一批走，缺的再补一次 */
    return batches(uniq, 25).reduce(function (p, b) {
      return p.then(function () { return b.length ? pull(b) : null; });
    }, Promise.resolve()).then(function () {
      var miss = missing();
      if (!miss.length) return null;
      return new Promise(function (res) { setTimeout(res, 260); }).then(function () {
        return batches(miss.slice(0, 60), 20).reduce(function (p, b) { return p.then(function () { return pull(b); }); }, Promise.resolve());
      });
    }).then(function () { return out; });
  }

  /* ---------------- 计算 ---------------- */
  function par(r) {          // 转股价值（平价）：100 × 正股价 / 转股价
    var tp = +r.INITIAL_TRANSFER_PRICE, sp = +r.stockPx;
    if (!(tp > 0) || !(sp > 0)) return null;
    return 100 * sp / tp;
  }
  function median(a) {
    if (!a.length) return null;
    var s = a.slice().sort(function (x, y) { return x - y; }), n = s.length;
    return n % 2 ? s[(n - 1) / 2] : (s[n / 2 - 1] + s[n / 2]) / 2;
  }
  /* 分位（模块级，待发行区的区间兜底也要用） */
  function pctl(a, p) {
    if (!a || !a.length) return null;
    var b = a.slice().sort(function (x, y) { return x - y; });
    var k = (b.length - 1) * p, lo = Math.floor(k), hi = Math.ceil(k);
    return lo === hi ? b[lo] : b[lo] + (b[hi] - b[lo]) * (k - lo);
  }
  function rateKey(r) {
    var x = String(r || "").toUpperCase().replace(/\s/g, "");
    if (/^(AAA|AA\+|AA-|AA|A\+|A)$/.test(x)) return x;
    if (x.indexOf("AAA") >= 0) return "AAA";
    if (x.indexOf("AA+") >= 0) return "AA+";
    if (x.indexOf("AA-") >= 0) return "AA-";
    if (x.indexOf("AA") >= 0) return "AA";
    if (x.indexOf("A+") >= 0) return "A+";
    if (x.indexOf("A") >= 0) return "A";
    return "其他";
  }

  /* 评级档：先看首日涨幅空间，再看同评级样本里的破发概率。阈值写死，页面说明卡同步展示 */
  function gradeOf(yieldPct, breakProb) {
    if (!(yieldPct > 0)) return { k: "D", t: "慎 · 估出来低于面值", c: "d" };
    if (breakProb != null && breakProb >= 0.3) return { k: "D", t: "慎 · 破发概率高", c: "d" };
    if (yieldPct >= 20) return { k: "A", t: "优 · 空间厚", c: "a" };
    if (yieldPct >= 8) return { k: "B", t: "可 · 空间够", c: "b" };
    return { k: "C", t: "薄 · 空间有限", c: "c" };
  }

  function build(raw, quotes) {
    var out = [], listed = [], listedRows = [], bases = [];
    var today = ymd(), seen = {};
    raw.forEach(function (r) {
      var lp = String(r.LISTING_DATE || "").slice(0, 10);
      var tp = +r.INITIAL_TRANSFER_PRICE;
      var stockSym = prefix(r.CONVERT_STOCK_CODE, r.TRADE_MARKET);
      var bondSym = secSym(r.SECUCODE, r.SECURITY_CODE);
      var sq = quotes[stockSym] || {};
      var bq = quotes[bondSym] || {};
      var stockPx = sq.price > 0 ? sq.price : null;
      var row = {
        code: String(r.SECURITY_CODE || ""), name: String(r.SECURITY_NAME_ABBR || ""),
        stock: String(r.SECURITY_SHORT_NAME || ""), stockCode: String(r.CONVERT_STOCK_CODE || ""),
        rate: rateKey(r.RATING), rateRaw: String(r.RATING || ""), scale: +r.ACTUAL_ISSUE_SCALE || null,
        tp: tp > 0 ? tp : null, listDay: lp, stockPx: stockPx, lwr: +r.ONLINE_GENERAL_LWR || null,
        bondPx: bq.price > 0 ? bq.price : null, stockSym: stockSym, bondSym: bondSym,
        pubDay: String(r.PUBLIC_START_DATE || "").slice(0, 10),
        bondStart: String(r.BOND_START_DATE || "").slice(0, 10)
      };
      if (!row.listDay) {
        /* 已发行但还没公告上市日：中签的人已经缴款，第 5 个交易日左右上市，这类必须算「预上市」，
           没缴款的旧券（如退市债）用「发行日早于 45 天」挡掉 */
        var age = row.pubDay ? (new Date(today) - new Date(row.pubDay)) / 86400000 : 9999;
        if (age <= 45 && row.tp && row.stockPx && !seen[row.code]) { seen[row.code] = 1; row.pending = true; out.push(mark(row)); }
        return;
      }
      if (row.listDay > today) {                 // 已公告上市日、还没到
        if (seen[row.code]) return;              // 翻页时清单可能重叠，同一只只留一条
        seen[row.code] = 1;
        row.pending = true;
        out.push(mark(row));
      } else {                                   // 已上市：算基准溢价 + 留作「最近上市对照」
        /* v1.60.565：翻页重叠时同一只券会在清单里出现两次，已上市分支以前没有去重，
           会让「基准样本」与「最近上市对照」凭空多出重复条目（真机上对照卡出现两张同券）。 */
        if (seen[row.code]) return;
        seen[row.code] = 1;
        if (row.tp && row.stockPx) {
          var p0 = 100 * row.stockPx / row.tp;
          var premNow = row.bondPx ? (row.bondPx / p0 - 1) * 100 : null;
          /* 首日快照优先：文章口径是「申购时平价 → 首日溢价」，
             拿今天的溢价当基准会把上市后的涨跌混进来（正股涨了溢价被压、正股跌了溢价被抬）。 */
          var fd = S.fd[row.code];
          var useFd = !!(fd && fd.ld === row.listDay && isFinite(fd.par1) && isFinite(fd.prem));
          var parUse = useFd ? fd.par1 : p0;
          var premUse = useFd ? fd.prem : premNow;
          row.parNow = p0; row.premNow = premNow; row.fd = useFd ? 1 : 0;
          row.pxFirst = useFd ? fd.px1 : null; row.parFirst = useFd ? fd.par1 : null;
          if (premUse !== null && isFinite(premUse) && premUse > -60 && premUse < 300) {
            var days = (new Date(today) - new Date(row.listDay)) / 86400000;
            if (days <= BASE_DAYS) listed.push({ rate: row.rate, prem: premUse, premNow: premNow, fd: row.fd,
              days: days, name: row.name, scale: row.scale, par: parUse, bondPx: useFd ? fd.px1 : row.bondPx,
              code: row.code, listDay: row.listDay });
          }
          row.par = parUse; row.premReal = premUse;
          row.pxRef = useFd ? fd.px1 : row.bondPx;      // 对照卡拿它跟「模型估」比
          row.days = (new Date(today) - new Date(row.listDay)) / 86400000;
          if (row.days <= BASE_DAYS) listedRows.push(row);
        }
      }
    });

    /* 基准溢价：分评级桶取中位数，桶内不足 3 只退回全样本 */
    var buckets = {};
    listed.forEach(function (x) {
      (buckets[x.rate] = buckets[x.rate] || []).push(x.prem);
    });
    var allMed = median(listed.map(function (x) { return x.prem; }));
    Object.keys(buckets).forEach(function (k) {
      var m = median(buckets[k]);
      if (m !== null && buckets[k].length >= MIN_BASE_N) bases[k] = { med: m, n: buckets[k].length, arr: buckets[k] };
    });
    /* ---- 基准溢价（v1.60.551 改按公开文章口径，v1.60.553 补首日快照 + 平价档） ----
       文章口径：上市价 = 平价 ×（1 + 溢价），溢价由散户可流通盘 / 题材 / 情绪决定；
       并且溢价与平价强相关——平价 95 给 43.86%，平价 130 以上溢价就被压。
       所以基准样本取「上市首日平价 + 首日收盘」算出来的首日溢价（不再用今天漂移过的溢价），
       并按平价档分组取中位；哪个口径更准仍由 90 天真实样本 leave-one-out 决定。 */
    function pctOf(a, p) {
      if (!a || !a.length) return null;
      var b = a.slice().sort(function (x, y) { return x - y; });
      var k = (b.length - 1) * p, lo = Math.floor(k), hi = Math.ceil(k);
      return lo === hi ? b[lo] : b[lo] + (b[hi] - b[lo]) * (k - lo);
    }
    var bandArr = [[], [], [], []];
    listed.forEach(function (x) { if (isFinite(x.scale)) bandArr[szIdx(x.scale)].push(x.prem); });
    var sbands = bandArr.map(function (arr, i) {
      return { i: i, label: SZ_LABEL[i], n: arr.length, med: median(arr), q25: pctOf(arr, 0.25), q75: pctOf(arr, 0.75), arr: arr };
    });
    S.baseSz = sbands;
    /* 平价档：平价越高，市场愿意给的溢价越低（文章里平价 95→溢价 43.86%，平价 156→溢价被压到负）。
       某一档样本不足 3 只时不硬退回全样本（那会把 60%+ 的溢价压成 28%），而是往相邻档合并到够 3 只为止。 */
    var parArr = [[], [], [], []];
    listed.forEach(function (x) { if (isFinite(x.par) && x.par > 0) parArr[pbIdx(x.par)].push(x.prem); });
    function parPoolStat(list, par) {
      var i = pbIdx(par), lo = i, hi = i;
      function grab() {
        var out = [];
        for (var k = lo; k <= hi; k++) {
          list.forEach(function (x) { if (isFinite(x.par) && x.par > 0 && pbIdx(x.par) === k) out.push(x.prem); });
        }
        return out;
      }
      var a = grab();
      while (a.length < MIN_BASE_N && (lo > 0 || hi < parArr.length - 1)) {
        if (lo > 0) lo--; else hi++;         // 先往低平价档扩，低平价样本的溢价规律更稳
        a = grab();
      }
      var lab = lo === hi
        ? (lo === 0 ? "平价 <" + PB_EDGES[0] : (hi === PB_EDGES.length ? "平价 " + PB_EDGES[lo - 1] + " 以上" : "平价 " + PB_EDGES[lo - 1] + "–" + PB_EDGES[hi]))
        : (lo === 0 ? "平价 <" + PB_EDGES[hi] : (hi === PB_EDGES.length ? "平价 " + PB_EDGES[lo - 1] + " 以上" : "平价 " + PB_EDGES[lo - 1] + "–" + PB_EDGES[hi]));
      return { i: i, lo: lo, hi: hi, n: a.length, med: median(a), arr: a, label: lab };
    }
    var parRep = [70, 90, 110, 130];        // 每档的代表平价，用来预算合并后的档位统计
    var pbands = parRep.map(function (p) { return parPoolStat(listed, p); });
    S.basePar = pbands;
    var allArr = listed.map(function (x) { return x.prem; });
    S.fdN = listed.filter(function (x) { return x.fd; }).length;
    S.fdDiff = listed.filter(function (x) { return x.fd && isFinite(x.premNow) && Math.abs(x.premNow - x.prem) > 1; }).length;
    S.baseAll = { med: allMed, q10: pctOf(allArr, 0.10), q90: pctOf(allArr, 0.90),
      q25: pctOf(allArr, 0.25), q75: pctOf(allArr, 0.75), n: listed.length, arr: allArr,
      fdN: S.fdN, fdDiff: S.fdDiff, buckets: Object.keys(buckets).map(function (k) { return k + ":" + buckets[k].length; }) };
    S.base = bases;
    S.sample = listed.length;

    /* 回测：同一批真实样本做 leave-one-out，三种取基准的口径谁更准。
       误差按「价格」算（est vs 真实现价），与对照卡的偏差口径一致，不是按溢价率算。 */
    function bt() {
      if (!listed.length) return null;
      var err = { all: [], bucket: [], band: [], par: [] }, cover = 0, covN = 0;
      listed.forEach(function (t, i) {
        var o = listed.filter(function (_, k) { return k !== i; });
        if (!o.length || !isFinite(t.par) || !isFinite(t.bondPx)) return;
        var aMed = median(o.map(function (x) { return x.prem; }));
        var bk = o.filter(function (x) { return x.rate === t.rate; }).map(function (x) { return x.prem; });
        var ba = o.filter(function (x) { return isFinite(x.scale) && szIdx(x.scale) === szIdx(t.scale || 0); }).map(function (x) { return x.prem; });
        var bp = parPoolStat(o, t.par).arr;
        var bdMed = median(ba), bpMed = median(bp);
        var eAll = t.par * (1 + aMed / 100);
        var eBk = t.par * (1 + (bk.length >= MIN_BASE_N ? median(bk) : aMed) / 100);
        var eBd = t.par * (1 + (ba.length >= MIN_BASE_N ? bdMed : aMed) / 100);
        var eBp = t.par * (1 + (bp.length >= MIN_BASE_N ? bpMed : aMed) / 100);
        err.all.push(Math.abs(eAll - t.bondPx));
        err.bucket.push(Math.abs(eBk - t.bondPx));
        err.band.push(Math.abs(eBd - t.bondPx));
        err.par.push(Math.abs(eBp - t.bondPx));
        covN++; if (t.bondPx >= t.par * (1 + pctOf(o.map(function (x) { return x.prem; }), 0.10) / 100) &&
          t.bondPx <= t.par * (1 + pctOf(o.map(function (x) { return x.prem; }), 0.90) / 100)) cover++;
      });
      function avg(a) { return a.length ? a.reduce(function (s, x) { return s + x; }, 0) / a.length : null; }
      return { n: listed.length, maeAll: avg(err.all), maeBucket: avg(err.bucket), maeBand: avg(err.band),
        maePar: avg(err.par), cover: cover, covN: covN, fdN: S.fdN };
    }
    S.bt = bt();
    /* 四口径里谁在真实样本上 MAE 最小就用谁，但换档要「明显更好」：
       候选口径必须比全样本低 2 元以上才切换，免得十几只样本上每天来回抖。 */
    S.basisMode = (function () {
      var b = S.bt;
      if (!b || !isFinite(b.maeAll)) return "all";
      var H = 2.0, best = "all", v = b.maeAll;
      if (isFinite(b.maeBucket) && b.maeBucket < v - H) { best = "bucket"; v = b.maeBucket; }
      if (isFinite(b.maeBand) && b.maeBand < v - H) { best = "band"; v = b.maeBand; }
      if (isFinite(b.maePar) && b.maePar < v - H) { best = "par"; }
      return best;
    })();
    S.basisWhy = (function () {
      var b = S.bt;
      if (!b || !isFinite(b.maeAll)) return "样本未就绪，先按全样本中位";
      var nm = { bucket: "评级桶", band: "规模档", par: "平价档" };
      if (S.basisMode === "all") {
        return "候选口径都没有比全样本低 2 元以上（评级桶 " + (isFinite(b.maeBucket) ? b.maeBucket.toFixed(1) : "—") +
          " / 规模档 " + (isFinite(b.maeBand) ? b.maeBand.toFixed(1) : "—") +
          " / 平价档 " + (isFinite(b.maePar) ? b.maePar.toFixed(1) : "—") + "），保持全样本";
      }
      return "比全样本低 2 元以上，自动切到「" + nm[S.basisMode] + "」";
    })();

    /* 一只券的定价基准：按 leave-one-out 选出的口径取中枢（全样本 / 评级桶 / 规模档 / 平价档，
       桶内不足 3 只回落全样本），区间统一用全样本 P10–P90（分桶分位在十几只样本上太窄，覆盖率反而低）。 */
    function basisFor(r) {
      if (!S.baseAll || !isFinite(S.baseAll.med)) return null;
      var sc = isFinite(r.scale) ? r.scale : (isFinite(r.amount) ? r.amount : null);
      var band = isFinite(sc) ? sbands[szIdx(sc)] : null;
      var pa = isFinite(r.par) ? pbands[pbIdx(r.par)] : null;
      var rk = r.rating ? rateKey(r.rating) : (r.rate ? rateKey(r.rate) : "");
      var rb = (rk && rk !== "其他" && S.base && S.base[rk] && S.base[rk].n >= MIN_BASE_N) ? S.base[rk] : null;
      var mode = S.basisMode || "all", prem = S.baseAll.med, label = "全样本", n = S.baseAll.n, sel = null;
      if (mode === "band" && band && band.n >= MIN_BASE_N && isFinite(band.med)) { prem = band.med; label = "规模档「" + band.label + "」"; n = band.n; sel = band; }
      else if (mode === "bucket" && rb && isFinite(rb.med)) { prem = rb.med; label = "评级桶「" + rk + "」"; n = rb.n; sel = rb; }
      else if (mode === "par" && pa && pa.n >= MIN_BASE_N && isFinite(pa.med)) { prem = pa.med; label = "平价档「" + pa.label + "」"; n = pa.n; sel = pa; }
      /* 区间跟着中枢走：用所选那一档自己的 P10–P90，保证 low ≤ 中枢 ≤ high；
         档内样本不足 3 只才退回全样本分位。 */
      var qa = (sel && sel.arr && sel.arr.length >= MIN_BASE_N) ? sel.arr : S.baseAll.arr;
      return { base: prem, prem: prem, label: label, mode: mode,
        q10: pctOf(qa, 0.10), q90: pctOf(qa, 0.90), arr: qa, n: n,
        band: (band && band.n >= MIN_BASE_N) ? band : null, rateBucket: rb,
        parBand: (pa && pa.n >= MIN_BASE_N) ? pa : null,
        bandLabel: (band && band.n >= MIN_BASE_N) ? band.label : null,
        basisLabel: label };
    }

    function score(r) {      var b = basisFor(r);
      if (r.par === null || !b) return;
      r.basePrem = b.prem; r.baseN = b.n; r.baseFallback = b.mode !== "all" && b.label === "全样本";
      r.baseBand = b.label; r.basisMode = b.mode;
      r.refBand = b.bandLabel; r.refBandN = b.band ? b.band.n : 0;
      r.refBandPrem = b.band ? b.band.med : null;
      r.refRatePrem = b.rateBucket ? b.rateBucket.med : null;
      r.est = r.par * (1 + b.prem / 100);
      r.low = b.q10 == null ? null : r.par * (1 + b.q10 / 100);
      r.high = b.q90 == null ? null : r.par * (1 + b.q90 / 100);
      r.smallCap = isFinite(r.scale) && r.scale < SZ_EDGES[0];
      r.gain = (r.est - 100) * 10;             // 一手 = 10 张 × 100 元面值
      r.yieldPct = (r.est / 100 - 1) * 100;
      /* 破发概率：样本里溢价低于「保本所需溢价」的比例，是经验分布而不是模型猜的 */
      var be = (100 / r.par - 1) * 100;
      var arr = b.arr || [];
      var under = arr.filter(function (x) { return x < be; }).length;
      r.breakEvenPrem = be;
      r.breakProb = arr.length ? under / arr.length : null;
      r.grade = gradeOf(r.yieldPct, r.breakProb);
      if (!isFinite(r.gain)) { r.grade = { k: "?", t: "缺数 · 算不出", c: "x" }; }
    }
    out.forEach(score);
    listedRows.sort(function (a, b) { return a.days - b.days; });
    listedRows = listedRows.slice(0, 8);
    listedRows.forEach(score);
    S.listed = listedRows;
    /* 偏差统计：用最近 8 只真实盘口，看「同一套算法」的偏差中位、平均绝对、±10 点内命中。
       v1.60.553：有首日快照的券按「首日收盘 vs 首日估」比，没有的退回「今日现价 vs 用今日平价出的估」。 */
    var devs = listedRows.filter(function (r) {
      return isFinite(r.est) && isFinite(r.pxRef) && r.pxRef > 0;
    }).map(function (r) { return r.pxRef - r.est; });
    var abs = devs.map(function (x) { return Math.abs(x); });
    S.dev = devs.length ? {
      n: devs.length,
      med: median(abs),
      medSigned: median(devs),
      mean: abs.reduce(function (a, b) { return a + b; }, 0) / devs.length,
      hit10: abs.filter(function (x) { return x <= 10; }).length
    } : null;
    return out;
  }
  function mark(row, _x) {
    /* row 里存的是 tp（转股价）而不是原始字段名，par() 读不到，所以在这里直接算 */
    row.par = (row.tp > 0 && row.stockPx > 0) ? 100 * row.stockPx / row.tp : null;
    return row;
  }

  /* ---------------- 渲染 ---------------- */
  function css() {
    if (document.getElementById("cbStyle")) return;
    var st = document.createElement("style");
    st.id = "cbStyle";
    st.textContent = [
      ".cb-bar{display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin:2px 0 8px}",
      ".cb-chip{cursor:pointer;font-size:11px;padding:5px 10px;border-radius:999px;background:#f4f1ec;color:#6b7280;border:1px solid #e6e0d8;line-height:1.55;min-height:28px;display:inline-flex;align-items:center}",
      ".cb-chip.on{background:#fdf3f2;color:#8e1414;border-color:#e8c4c1;font-weight:700}",
      ".cb-run{margin-left:auto;width:auto;padding:0 14px;height:32px;font-size:12px;border-radius:9px;border:0;background:linear-gradient(180deg,#a52121,#8e1414);color:#fff;font-weight:700}",
      ".cb-run[disabled]{opacity:.55}",
    ".cb-run.cb-mini{display:inline-block;margin:6px 0 0;height:28px;padding:0 10px;font-size:11px;border-radius:8px;background:#fff5f5;color:#8e1414;border:1px solid #f0c9c9;font-weight:600}",
      ".cb-hint{font-size:11px;color:#8a9099;line-height:1.6;margin:0 0 6px}",
      ".cb-hint.bad{color:#b3261e}",
      ".cb-sum{display:flex;flex-wrap:wrap;gap:6px;font-size:11px;color:#5b6270;margin:0 0 9px}",
      ".cb-sum span{background:#f7f5f1;border:1px solid #eee8df;border-radius:8px;padding:3px 8px}",
      ".cb-sum span.red{color:#fff;background:linear-gradient(180deg,#c62828,#a52121);border-color:#a52121;font-weight:700}",
      ".cb-row{border:1px solid #efe9e1;border-left:4px solid #cfc6ba;border-radius:12px;padding:9px 10px;margin:0 0 8px;background:#fff}",
      ".cb-row.g-a{border-left-color:#0f7b3f}.cb-row.g-b{border-left-color:#2f6f9f}.cb-row.g-c{border-left-color:#8a5200}.cb-row.g-d{border-left-color:#c62828}.cb-row.g-x{border-left-color:#6b7078}",
      ".cb-h{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px}",
      ".cb-h b{font-size:14px;color:#2b3038}",
      ".cb-rate{font-style:normal;font-size:9.5px;border:1px solid #dadce0;border-radius:999px;padding:0 5px;color:#6b7078}",
      ".cb-h em{margin-left:auto;font-style:normal;font-size:10.5px;font-weight:800;border-radius:999px;padding:2px 8px}",
      ".cb-h em.a{color:#0b6b38;background:#e9f6ee}.cb-h em.b{color:#22587f;background:#e9f2f9}.cb-h em.c{color:#8a5a00;background:#fdf4e3}.cb-h em.d{color:#b3261e;background:#fdeceb}.cb-h em.x{color:#6b7078;background:#f1f3f4}",
      ".cb-h small{font-size:10px;color:#8a9099}",
      ".cb-kv{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px 8px;margin:4px 0 2px}",
      ".cb-kv.g3{grid-template-columns:repeat(3,minmax(0,1fr))}",
      ".cb-kv div{min-width:0}",
      ".cb-kv u{display:block;font-size:9px;color:#8a9099;text-decoration:none}",
      ".cb-kv b{display:block;font-size:11.5px;color:#2b3038;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".cb-kv b.hot{color:#a52121}",
    ".cb-kv small.rng{display:block;font-size:9px;color:#8a9099;margin-top:1px;white-space:normal;line-height:1.32;overflow-wrap:anywhere}",
    ".cb-tag{font-style:normal;font-size:9.5px;border-radius:4px;padding:0 4px;line-height:16px}",
    ".cb-tag.small{background:#fff3e0;color:#b45309;border:1px solid #fcd9a8}",
      ".cb-foot{font-size:10px;color:#8a9099;line-height:1.6;margin-top:3px}",
      ".cb-note{font-size:10.5px;color:#666d77;line-height:1.7;background:#f7f8fa;border-left:2px solid #d9dde4;border-radius:0 7px 7px 0;padding:7px 9px;margin:2px 0 8px}",
      /* v1.60.548 关注与临期提醒 */
      ".cb-alert{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:6px 0 2px}",
      ".cb-alert:empty{display:none}",
      ".cb-alert-it{font-size:11px;color:#7a4a00;background:#fff8e8;border:1px solid #f0dfb8;border-radius:8px;padding:3px 8px}",
      ".cb-alert-it b{color:#8a4b00}",
      ".cb-alert-tip{font-style:normal;font-size:9.5px;color:#6b7078}",
      ".cb-star{flex:none;width:22px;height:22px;margin-left:auto;padding:0;border:1px solid #e6e0d8;border-radius:7px;background:#fbf9f6;color:#6b7078;font-size:13px;line-height:1;cursor:pointer}",
      ".cb-star.on{color:#b3261e;border-color:#e8c4c1;background:#fff4f3}",
      ".cb-chip-star{margin-left:0}.cb-chip-star i{font-style:normal;font-weight:700;margin-left:2px}",
      ".cb-chip-star.on{color:#8e1414;border-color:#e8c4c1;background:#fff4f3}",
      ".cb-empty{font-size:11.5px;color:#8a9099;padding:8px 2px}",
      ".cb-form{font-size:11px;color:#5b6270;line-height:1.9}",
      ".cb-form code{font-family:inherit;background:#f7f5f1;border:1px solid #eee8df;border-radius:5px;padding:0 4px}",
      ".cb-ref{margin-top:12px;border-top:1px dashed #e6e0d8;padding-top:9px}",
      ".cb-ref-h b{font-size:12.5px;color:#2b3038}.cb-ref-h small{display:block;font-size:10px;color:#8a9099;line-height:1.6;margin:2px 0 6px}",
      /* v1.60.550：对照样本改成卡片（名称/评级/日期/偏差角标 + 两列 KV） */
      ".cb-ref-list{display:flex;flex-direction:column;gap:6px;margin:2px 0 0}",
      ".cb-rc{background:#fffdfb;border:1px solid #f0eae2;border-left:3px solid #e6e0d8;border-radius:10px;padding:7px 9px 8px;box-shadow:0 1px 2px rgba(40,28,16,.05)}",
      ".cb-rc.d-hit{border-left-color:#2e7d32;background:#fbfdf9}",
      ".cb-rc.d-over{border-left-color:#a52121;background:#fffbfa}",
      ".cb-rc.d-under{border-left-color:#8a5200;background:#fffcf6}",
      ".cb-rc-h{display:flex;align-items:center;gap:5px;flex-wrap:wrap}",
      ".cb-rc-h b{font-size:12.5px;color:#22262c;line-height:1.3}",
      ".cb-rc-rate{font-style:normal;font-size:9px;color:#6b7280;background:#faf8f5;border:1px solid #e6e2dc;border-radius:999px;padding:0 5px;line-height:1.5}",
      ".cb-rc-date{font-style:normal;font-size:9.5px;color:#6b7078;margin-left:auto}",
      ".cb-rc-badge{flex:none;font-size:9.5px;font-weight:700;border-radius:6px;padding:1px 5px;line-height:1.5;color:#6b7280;background:#f4f2ee;border:1px solid #e6e2dc}",
      ".cb-rc-badge.hit{color:#fff;background:#2e7d32;border-color:#2e7d32}",
      ".cb-rc-badge.over{color:#fff;background:#a52121;border-color:#a52121}",
      ".cb-rc-badge.under{color:#fff;background:#8a5200;border-color:#8a5200}",
      ".cb-rc-kv{display:grid;grid-template-columns:1fr 1fr;gap:3px 10px;margin-top:5px}",
      ".cb-rc-kv div{min-width:0}",
      ".cb-rc-kv u{display:block;text-decoration:none;font-size:9px;color:#a3a9b0;line-height:1.4}",
      ".cb-rc-kv b{display:block;font-size:11px;color:#2b3038;font-weight:700;line-height:1.4;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".cb-rc-kv .wide{grid-column:1/-1}",
      ".cb-rc-kv .up b{color:#a52121}",
      ".cb-rc-kv .dn b{color:#1d7a3a}",
      ".cb-diff{color:#a52121;font-weight:700}",
      ".cb-devstat{font-size:10.5px;color:#5b6270;margin:6px 0 0;line-height:1.7}.cb-devstat b{color:#2b3038}",
      ".cb-sort{font-weight:600}",
      ".cb-pre-row{background:#fcfbf9}",
      ".cb-pre-row .cb-foot{color:#8a9099}",
      /* v1.60.547 视觉：卡头徽标、阶段胶囊、行卡阴影 */
      ".cb-card h2{display:flex;align-items:center;gap:7px}",
      ".cb-h2b{width:20px;height:20px;border-radius:7px;background:linear-gradient(135deg,#b3261e,#7f1010);color:#fff;font-size:11px;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-style:normal;flex:none}",
      ".cb-badge{margin-left:auto;font-style:normal;font-size:10px;font-weight:700;color:#8a9099;background:#f5f2ee;border:1px solid #e8e2d9;border-radius:999px;padding:2px 8px;white-space:nowrap}",
      ".cb-badge.hot{color:#fff;background:linear-gradient(180deg,#c62828,#a52121);border-color:#a52121}",
      ".cb-badge.on{color:#8e1414;background:#fdf3f2;border-color:#e8c4c1}",
      ".cb-sub{font-size:10.5px;color:#97a0aa;line-height:1.6;margin:-3px 0 9px}",
      ".cb-bar-sub{margin-top:-2px}",
      /* v1.60.563：筛选/排序不再散落成一片胶囊，一律收进「筛选与排序」卡片，按窗口/显示/排序分组 */
      ".ipo-tool{margin:4px 0 9px;padding:9px 11px 5px;border:1px solid rgba(31,26,20,.09);border-radius:12px;background:linear-gradient(180deg,#fffdfb,#fbf8f4)}",
      ".ipo-tool-h{display:flex;align-items:center;gap:8px;margin-bottom:3px}",
      ".ipo-tool-h b{font-size:11.5px;font-weight:700;color:#2f3336;flex:none}",
      ".ipo-tool-s{flex:1;min-width:0;font-size:9.5px;color:#a8a29e;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".ipo-tool-h .cb-run{margin-left:auto;flex:none;padding:5px 12px;font-size:10.5px}",
      ".ipo-tg{display:flex;align-items:flex-start;gap:7px;padding:5px 0;border-top:1px dashed rgba(31,26,20,.08)}",
      ".ipo-tg u{flex:none;width:26px;padding-top:2px;text-decoration:none;font-size:9.5px;color:#a8a29e;line-height:18px}",
      ".ipo-tgc{display:flex;flex-wrap:wrap;gap:5px;flex:1;min-width:0}",
      ".ipo-tgc .cb-chip{padding:4px 9px;font-size:10.5px;line-height:1.45}",
      ".ipo-tgc .cb-chip.on{font-weight:700}",
      ".ipo-filedtool{margin:0 0 8px}",
      ".ipo-filedq{display:block;width:100%;box-sizing:border-box;margin:3px 0 6px;padding:7px 10px;font-size:12px;line-height:1.4;color:#2f3336;background:#fff;border:1px solid #e6e0d8;border-radius:9px;outline:none}",
      ".ipo-filedq:focus{border-color:#e0b7b3;box-shadow:0 0 0 2px rgba(165,33,33,.07)}",
      ".ipo-filedq::placeholder{color:#b6b0a8}",
      ".ipo-filedchips{margin:0}",
      ".ipo-doclink{flex:none;margin-left:auto;padding:2px 7px;border-radius:999px;border:1px solid #e8c4c1;background:#fff7f6;color:#8e1414;font-weight:700;font-size:9.5px;line-height:1.5;white-space:nowrap;cursor:pointer}",
      ".ipo-doclink:active{background:#fbeae7}",
      ".ipo-filedmsg{color:#8e1414 !important;background:#fdf2f1 !important;border-color:#e8c4c1 !important}",
      ".cb-chip-s{padding:3px 8px;font-size:10px}",
      ".cb-chip-s.on{font-weight:700}",
      ".cb-chip{box-shadow:0 1px 1px rgba(31,26,20,.03)}",
      ".cb-chip.on{background:linear-gradient(180deg,#fdf5f3,#fbeae7);box-shadow:0 1px 2px rgba(165,33,33,.10)}",
      ".cb-stage{font-style:normal;font-size:9.5px;font-weight:700;padding:1px 7px;border-radius:999px;background:#f1f3f4;color:#6b7078}",
      ".cb-stage.st-apply{background:#fdeceb;color:#b3261e}",
      ".cb-stage.st-reg{background:#fbeff0;color:#8e1414}",
      ".cb-stage.st-lc{background:#eef3fb;color:#22587f}",
      ".cb-stage.st-acc{background:#eef6ef;color:#0b6b38}",
      ".cb-stage.st-gm{background:#f7f2e8;color:#8a5a00}",
      ".cb-stage.st-board{background:#f3f2f6;color:#5b5f75}",
      ".cb-pre-row{border-left-width:5px;border-radius:13px;box-shadow:0 1px 2px rgba(40,33,25,.04)}",
      ".cb-pre-row.s-apply{border-left-color:#c62828;background:linear-gradient(180deg,#fffaf8,#fff)}",
      ".cb-pre-row.s-reg{border-left-color:#a52121}",
      ".cb-pre-row.s-lc{border-left-color:#2f6f9f}",
      ".cb-pre-row.s-acc{border-left-color:#0f7b3f}",
      ".cb-pre-row.s-gm{border-left-color:#8a5200}",
      ".cb-pre-row.s-board{border-left-color:#6b7078}",
      ".cb-pre-row .cb-h b{font-size:15px}",
      ".cb-pre-row .cb-kv b.hot{font-size:13.5px}",
      ".cb-pre-row .cb-kv b.warn{color:#b3261e}",
      ".cb-pre-row .cb-kv u{font-size:9.5px;color:#98a0aa}",
      ".cb-row{box-shadow:0 1px 2px rgba(40,33,25,.04)}",
      ".cb-fail{font-size:12px;color:#b3261e;line-height:1.7;background:#fdf3f2;border:1px solid #f0cfcb;border-radius:8px;padding:8px 10px;margin:6px 0 4px}",
      ".cb-boot{font-size:11.5px;color:#8a9099;line-height:1.8}",
      ".cb-tag.newb{background:#f3efea;color:#7a6a55;border:1px solid #e2d8c8;font-weight:600}",
      /* v1.60.555：转债 / 新股子页切换 + 新股行 */
      ".cb-tabs{display:flex;gap:0;margin:0 0 12px;padding:4px;background:#f5f2ee;border:1px solid #ece6dd;border-radius:12px}",
      ".cb-tabs .cb-tab{flex:1;text-align:center;font-size:12.5px;font-weight:600;color:#8a9099;padding:7px 0;border-radius:9px;cursor:pointer;transition:background .15s,color .15s}",
      ".cb-tabs .cb-tab.on{background:#fff;color:#8e1414;box-shadow:0 1px 3px rgba(80,40,25,.10);font-weight:700}",
      ".cb-pane{display:block}",
      ".ipo-row{margin-bottom:8px}",
      ".ipo-row .cb-h .cb-tag.ipo-b{background:#eef3fb;color:#22587f;border-color:#d8e3f2}",
      ".ipo-row .cb-kv{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px 8px;margin-top:6px}",
      ".ipo-row .cb-kv div{min-width:0}",
      ".ipo-row .cb-kv u{display:block;text-decoration:none;font-size:9px;color:#98a0aa;line-height:1.4;white-space:nowrap}",
      ".ipo-row .cb-kv b{display:block;font-size:11.5px;color:#2b3038;font-weight:700;line-height:1.45;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".ipo-row .cb-kv b.hot{color:#a52121}",
      ".ipo-row .cb-kv b.warn{color:#1d7a3a}",
      ".ipo-line{display:flex;flex-wrap:wrap;gap:4px 8px;margin-top:6px;padding-top:5px;border-top:1px dashed #efe9e0;font-size:10px;color:#7a818c}",
      ".ipo-line b{color:#8e1414;font-weight:700}",
      /* v1.60.558 参考股票记录卡片 */
      ".ipo-refsec{margin:8px 0 2px}",
      ".ipo-refhead{font-size:11px;color:#6b7280;margin:2px 0 6px}",
      ".ipo-refhead small{font-size:10px;color:#6b7078;margin-left:4px}",
      ".ipo-refgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}",
      ".ipo-refc{min-width:0;overflow:hidden;background:#fbf9f6;border:1px solid #efe9e0;border-radius:9px;padding:6px 8px}",
      ".ipo-refc-h{display:flex;align-items:center;gap:4px;min-width:0}",
      ".ipo-refc-h b{font-size:11.5px;color:#2c2f36;font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}",
      ".ipo-refc-h .cb-tag{flex:none;white-space:nowrap}",
      ".ipo-row .cb-h b{overflow:hidden;text-overflow:ellipsis}",
      ".ipo-row .cb-h .ipo-b{white-space:nowrap;flex:none}",
      ".ipo-refc-chg{font-size:16px;font-weight:800;line-height:1.25;margin:2px 0 3px}",
      ".ipo-refc-chg.hot{color:#b3261e}",
      ".ipo-refc-chg.warn{color:#1d7a3a}",
      ".ipo-refc-chg.flat{color:#6b7280}",
      ".ipo-row .cb-kv b.flat{color:#6b7280}",
      ".ipo-refc-kv{display:flex;flex-wrap:wrap;gap:2px 6px;font-size:9.5px;color:#8a8f98}",
      ".ipo-refmore{display:block;width:100%;grid-column:1 / -1;margin-top:2px;padding:7px 0;font-size:11px;color:#8e1414;background:#fff;border:1px dashed #e8c4c1;border-radius:9px;cursor:pointer}",
      /* v1.60.559 预计盈利 */
      ".ipo-est{display:flex;flex-wrap:wrap;align-items:baseline;gap:3px 8px;margin-top:6px;padding:6px 8px;background:#fdf6f5;border:1px solid #f0d6d2;border-radius:8px}",
      ".ipo-est u{flex:none;font-size:10px;color:#8b5c57;text-decoration:none;border-bottom:1px dotted #d8b5b1}",
      ".ipo-est-mid{font-size:15px;font-weight:800;color:#b3261e}",
      ".ipo-est-rng{font-size:10.5px;color:#7a818c}",
      ".ipo-est-tip{flex-basis:100%;font-size:9.5px;color:#6b7078;font-style:normal;line-height:1.5}",
      ".ipo-est-mode{flex-basis:100%;font-size:10px;color:#8b5c57;line-height:1.5}",
      ".ipo-est-flags{flex-basis:100%;font-size:10px;color:#7a818c;line-height:1.5}",
      ".ipo-est-flags b{color:#b3261e;font-weight:700}",
  ".ipo-est-listed{margin-top:10px;background:#fbf9f4;border-color:#eee6d6;border-top:1px dashed #ece2d2}",
  ".ipo-est-listed u{color:#8a6a16;border-bottom-color:#e3cfa4}",
  ".ipo-est-listed .ipo-est-mid{font-size:18px;display:block}",
    /* v1.60.584：已上市卡的「桶期望」小标签——把它和「这只票的预估」分开，避免把桶期望读成本票预测 */
    ".ipo-est-listed .ipo-est-ref{display:inline-block;font-style:normal;font-size:9px;line-height:1.5;color:#8a6a16;background:#fdf6e4;border:1px solid #eadcbb;border-radius:4px;padding:0 4px;margin:1px 0 0}",
      /* v1.60.585：跑赢/跑输角标 + 前瞻块 */
      ".ipo-exc-badge{display:inline-block;cursor:pointer;margin-left:6px;padding:1px 6px;border-radius:9px;font-style:normal;font-size:9.5px;font-weight:700;vertical-align:middle;white-space:nowrap;line-height:1.5}",
      ".ipo-exc-badge.win{background:#fdecea;color:#b3261e}",      ".ipo-exc-badge.lose{background:#e8f5e9;color:#1b5e20}",      ".ipo-exc-badge.eq{background:#f1f3f4;color:#6b7078}",      ".ipo-fwd{margin-top:8px;padding:9px 10px;border:1px solid #e7e0cf;border-radius:10px;background:#fffdf6}",      ".ipo-fwd u{display:block;font-size:11px;font-weight:700;color:#8a6d1f;text-decoration:none;margin-bottom:5px}",      ".ipo-fwd-row{font-size:11px;line-height:1.6;color:#4a4a4a;margin-top:3px}",      ".ipo-fwd-row b{color:#222}",      ".ipo-fwd-row.off{color:#9a9a9a;font-style:italic}",      ".ipo-exc-d{margin:8px 2px 2px;padding:8px 10px;border:1px solid #e6dcc8;border-radius:9px;background:#fffdf6}",
      ".ipo-exc-d-h{font-size:10.5px;font-weight:700;color:#8a6a2f;margin-bottom:4px}",
      ".ipo-exc-d-h i{margin-left:6px;font-size:9.5px;font-weight:400;color:#a9a29a;font-style:normal}",
      ".ipo-exc-d-row{display:flex;justify-content:space-between;gap:8px;font-size:11px;line-height:1.7}",
      ".ipo-exc-d-row u{color:#8b8b8b;text-decoration:none;flex:0 0 auto}",
      ".ipo-exc-d-row b{margin-left:auto;font-variant-numeric:tabular-nums}",
      ".ipo-exc-d-tip{display:block;margin-top:5px;font-size:9.5px;color:#a9a29a;line-height:1.5;font-style:normal}",
      ".ipo-fwd-thin{display:inline-block;margin-left:4px;padding:0 5px;border-radius:6px;background:#fff4dc;font-size:9.5px;color:#a06000;font-style:normal;line-height:1.6;vertical-align:middle}",
      ".ipo-fwd-tip{display:block;margin-top:6px;font-size:10px;color:#8d8d8d;font-style:normal}", 
  ".ipo-est.ipo-est-listed .eb-main .ipo-est-mode b{display:inline;font-size:11px;font-weight:800;line-height:inherit}",
  ".ipo-est-listed .ipo-est-src{font-size:9px;color:#6b7078;font-style:normal;margin-left:3px}",
  /* v1.60.601：预估收益独立成块（同批平均折算的桶期望），与上面的「当前一手」分开 */
  ".ipo-est-fc{flex-basis:100%;margin-top:6px;padding:6px 8px 7px;border:1px dashed #e2cfa4;border-radius:8px;background:#fffdf6}",
  ".ipo-est-fc u{font-size:10px;font-weight:700;color:#8a6a16;text-decoration:none}",
  ".ipo-est-fc i{margin-left:5px;font-size:9px;color:#a1916d;font-style:normal}",
  ".ipo-est-fc-v{display:block;margin-top:1px;font-size:15px;font-weight:800;font-variant-numeric:tabular-nums}",
  ".ipo-est-fc small{display:block;font-size:9.5px;line-height:1.5;color:#8d8577}",
  /* v1.60.602：预估块改成「上市前」口径——同档（超额倍数）那一行单独描线，和同批分开看 */
  ".ipo-est-fc .ipo-est-tier{margin-top:3px;padding-top:3px;border-top:1px dotted #e8dcc0;color:#7d6a3f}",
  /* v1.60.619：把预估的算法摆到卡上——公式、主口径、样本边界、同档折算，四行小字 */
  ".ipo-est-formula{margin-top:4px;padding:4px 0 0;border-top:1px dashed #ded2b6;font-size:8.8px;line-height:1.55;color:#9a8b68}",
      /* v1.60.580 一股/一债一卡片：卡内容器 + 卡内「收益带」 */
      ".ipo-one{border:1px solid #eee7de;border-left:5px solid #cfc6ba;border-radius:14px;background:#fff;box-shadow:0 2px 10px rgba(40,33,25,.055);padding:10px 11px 11px;margin:0 0 10px}",
      ".ipo-one.s-apply{border-left-color:#c62828;background:linear-gradient(180deg,#fffaf8,#fff)}",
      ".ipo-one.s-reg{border-left-color:#a52121}",
      ".ipo-one.s-acc{border-left-color:#0f7b3f}",
      ".ipo-one.s-board{border-left-color:#6b7078}",
      ".est-band{display:block;margin-top:8px;padding:8px 10px 9px;border:1px solid #f6e4e1;border-radius:10px;background:#fff9f8}",
      ".cb-estb{margin-top:8px}",
      ".est-band .eb-main u{display:block;font-size:9.5px;color:#8b5c57;text-decoration:none;border:none}",
      ".est-band .eb-main b{display:block;font-size:20px;line-height:1.2;font-weight:800;color:#b3261e}",
      ".est-band .eb-main small.rng{display:block;font-size:10px;color:#7a818c;margin-top:2px}",
      ".est-band .eb-main span{display:block;font-size:10.5px;color:#7a818c;margin-top:2px}",
      ".est-band .eb-side{display:flex;gap:10px;margin-top:7px;padding-top:7px;border-top:1px dashed #f0dedb}",
      ".est-band .eb-side div{flex:1 1 0;min-width:0}",
      ".est-band .eb-side u{display:block;font-size:9px;color:#8a9099;text-decoration:none}",
      ".est-band .eb-side b{display:block;font-size:13px;font-weight:700;color:#2b3038;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".est-band .eb-side b.hot{color:#b3261e}",
      /* v1.60.580 港美股也走一卡：卡内行脚与收益带之间加分隔，收益带里多出的 flags 行也压一层虚线 */
      ".ipo-one .ipo-line{margin-top:7px;padding-top:7px;border-top:1px dashed #eee7de}",
      ".est-band .ipo-est-flags{margin-top:6px;padding-top:6px;border-top:1px dashed #f0dedb}",
      /* 卡内 KV 允许换行：卡面自带左右边框+内边距，390 宽下 4 列会挤，靠省略号会把「216 – 230 港元」吃掉 */
      ".ipo-one .cb-kv b{white-space:normal;word-break:keep-all;overflow-wrap:break-word;line-height:1.3}",
      /* v1.60.580 卡内三段：4 格参数 → 元信息小字 → 收益带（预估粉 / 真实中性） */
      ".ipo-meta{display:flex;flex-wrap:wrap;gap:4px 10px;margin-top:7px;font-size:10px;color:#8a9099;line-height:1.55}",
      ".ipo-meta b{color:#4b5158;font-weight:600}",
      ".ipo-real{background:#fbfaf8;border-color:#eae3d7}",
      ".ipo-real .eb-main u{color:#7a6a5c}",
      ".ipo-real .eb-main b{color:#2b3038}",
      ".ipo-real .eb-main b.hot{color:#b3261e}",
      ".ipo-real .eb-main b.warn{color:#0f7b3f}",
      ".ipo-real .eb-side,.ipo-real .ipo-est-flags{border-top-color:#eee7de}",
      /* v1.60.580 金额补齐：真实带上的一手/每股钱数、参考卡上的金额行 */
      ".ipo-real .ipo-real-money{display:block;margin-top:5px;padding-top:5px;border-top:1px dashed #eee7de;color:#7a6a5c}",
      ".ipo-real .ipo-real-money b{display:inline;font-size:13px;font-weight:800;line-height:1.35}",
      /* v1.60.580：金额线原来只是灰色小字，用户会当成脚注直接跳过——做成白底结果行，数字放大 */
      ".ipo-real .ipo-real-money.ipo-money{background:#fff;border:1px solid #ece6dc;border-radius:8px;padding:6px 8px;margin-top:7px;color:#5d564c}",
      ".ipo-real .ipo-real-money.ipo-money b{font-size:17px;letter-spacing:-.01em}",
      /* v1.60.580 上市后 5/10/20/30 个交易日一手：四格并排比四条长句省纵向，数字仍按一手金额放大 */
      ".ipo-real .ipo-kl4{margin-top:7px;padding:7px 8px;background:#fff;border:1px solid #ece6dc;border-radius:8px}",
      ".ipo-real .ipo-kl4 .kl4-h{display:flex;align-items:baseline;justify-content:space-between;gap:8px;font-size:10px;line-height:1.5;color:#8a7f74}",
      ".ipo-real .ipo-kl4 .kl4-h span:first-child{min-width:0;overflow:hidden}",
      ".ipo-real .ipo-kl4 .kl4-n{flex:0 0 auto;white-space:nowrap;color:#7a6a5c}",
      ".ipo-real .ipo-kl4 .kl4-tip{font-size:10px;line-height:1.5;color:#8a7f74;margin-top:1px}",
      ".ipo-real .ipo-kl4 .kl4-h b{display:inline;font-size:10px;color:#5d564c}",
      ".ipo-real .ipo-kl4 .kl4-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:5px;margin-top:5px}",
      ".ipo-real .ipo-kl4 .kl4-i{min-width:0;text-align:center;position:relative}",
".ipo-real .ipo-kl4 .kl4-i.best{background:#fffaf0;border-radius:6px;box-shadow:inset 0 0 0 1px #efdfb8}",
".ipo-real .ipo-kl4 .kl4-i.best u{color:#8a6a16}",
".ipo-real .ipo-kl4 .kl4-badge{display:block;min-height:13px;font-size:9px;font-style:normal;line-height:13px;color:#8a6a16;letter-spacing:.04em}",
      ".ipo-real .ipo-kl4 .kl4-i u{display:block;font-size:10px;color:#8a7f74;text-decoration:none;font-style:normal}",
      ".ipo-real .ipo-kl4 .kl4-i b{display:block;font-size:15px;font-weight:800;letter-spacing:-.03em;line-height:1.25;font-variant-numeric:tabular-nums}",
      ".ipo-real .ipo-kl4 .kl4-i i{display:block;font-size:10px;font-style:normal;color:#8a7f74;line-height:1.4}",
      ".ipo-real .ipo-kl4 .kl4-i.off b{font-size:14px;font-weight:600;color:#a29a8e}",
      ".ipo-real .ipo-kl4 .kl4-i.off i{color:#a29a8e}",
      "@media(max-width:360px){.ipo-real .ipo-kl4 .kl4-g{grid-template-columns:repeat(2,minmax(0,1fr));row-gap:7px}}",
      /* v1.60.580 四档汇总条：四列，各给中位与「多少只为正」 */
      ".ipo-klsum{padding:8px 10px}",
      ".ipo-klsum .klsum-h{font-size:10px;color:#7a6a5c;margin-bottom:4px}",
      ".ipo-klsum .klsum-g{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px}",
      ".ipo-klsum .ipo-klsum-i{min-width:0}",
      ".ipo-klsum .ipo-klsum-i u{display:block;font-size:10px;color:#8a7f74;text-decoration:none;font-style:normal}",
      ".ipo-klsum .ipo-klsum-i b{display:block;font-size:14px;font-weight:800;letter-spacing:-.03em;line-height:1.3;font-variant-numeric:tabular-nums;white-space:nowrap}",
      ".ipo-klsum .ipo-klsum-i i{display:block;font-size:10px;font-style:normal;color:#8a7f74;line-height:1.4}",
      ".ipo-klsum .ipo-klsum-i.off b{font-weight:600;color:#a29a8e}",
      ".ipo-klsum .klsum-n{font-size:10px;color:#8a7f74;margin-top:3px}",
".ipo-klsum .klsum-best{font-size:10px;line-height:1.6;color:#5d564c;margin-top:5px;padding-top:5px;border-top:1px dashed #ece2d2}",
".ipo-klsum .klsum-best b{font-size:11px;font-variant-numeric:tabular-nums}",
".ipo-klsum .klsum-best i{font-style:normal;color:#8a7f74}",
    ".ipo-klsum .klsum-exc{font-size:10px;line-height:1.6;color:#5d564c;margin-top:5px;padding-top:5px;border-top:1px dashed #ece2d2}",
    ".ipo-klsum .klsum-exc b{font-size:11px;font-variant-numeric:tabular-nums}",
    ".ipo-klsum .klsum-exc b.mhot{color:#c0392b}",
    ".ipo-klsum .klsum-exc b.mwarn{color:#1f8a5b}",
    ".ipo-klsum .klsum-exc i{font-style:normal;color:#8a7f74}",
      "@media(max-width:360px){.ipo-klsum .klsum-g{grid-template-columns:repeat(2,minmax(0,1fr));row-gap:7px}}",
      /* 首日数据还没出时那个大号「—」会被 .ipo-real b 撑成一根粗杠，单独压回小字灰色 */
      ".ipo-real .eb-main b.mwait{font-size:15px;font-weight:600;color:#8a8378;letter-spacing:.02em}",
      ".ipo-refc-money{font-size:11px;font-weight:800;line-height:1.3;margin:0 0 3px}",
      ".ipo-refc-money.hot{color:#b3261e}",
      ".ipo-refc-money.warn{color:#1d7a3a}",
      /* v1.60.580 涨跌色统一走 m* 前缀：全局 .warn 是黄底提示条，数字不能借它的类名 */
      ".mhot{color:#b3261e}",
      ".mwarn{color:#0f7b3f}",
      ".mflat{color:#6b7280}",
      /* v1.60.580 待定价收益带：主数字是涨幅不是金额，整条走中性色，别用红把「没定价」装成「有赚头」 */
      ".est-nopx .eb-main b{color:#2b3038}",
      ".est-nopx .eb-main u{color:#8a7f74}",
      /* v1.60.580 取数失败态：给原因 + 重试按钮 */
      ".ipo-err{color:#b3261e}",
      ".ipo-err .cb-run{margin:8px 0 4px}",
      ".ipo-empty-tip{color:#7a6a5c;font-size:11px;font-style:normal}",
      /* v1.60.562 说明与统计从长段落改成卡片 */
      ".ipo-note{background:#fff;border:1px solid rgba(0,0,0,.06);border-radius:12px;padding:9px 11px;margin:8px 0}",
      ".ipo-note-h{display:flex;align-items:baseline;gap:6px;font-size:11px;font-weight:700;color:#8b5c57;margin-bottom:3px}",
      ".ipo-note-h i{font-style:normal;font-size:9px;font-weight:400;color:#a8a29e}",
      ".ipo-note-b{font-size:10.5px;color:#6b7280;line-height:1.6}",
      ".ipo-note-b.bad{color:#b3261e}",
      ".ipo-statgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}",
      ".ipo-statcard{background:#fbf7f4;border:1px solid rgba(0,0,0,.05);border-radius:10px;padding:7px 9px;min-width:0;overflow:hidden}",
      ".ipo-statcard u{display:block;font-size:9.5px;color:#6b7078;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".ipo-statcard b{display:block;font-size:14px;line-height:1.25;font-weight:700;color:#1f2430;margin-top:2px}",
      ".ipo-statcard b.vhot{color:#c0392b}",
      ".ipo-statcard b.vwarn{color:#0f8a5f}",
      ".ipo-statcard b.vflat{color:#8a8f99}",
      ".ipo-statnote{font-size:10px;color:#6b7078;line-height:1.55;margin-top:6px}",
      ".ipo-calib{margin-top:9px;border:1px solid rgba(0,0,0,.06);border-radius:10px;background:#fffdf9;padding:8px 9px}",
      ".ipo-calib-h{display:flex;align-items:baseline;gap:6px;flex-wrap:wrap;font-size:11px;font-weight:700;color:#1f2430}",
      ".ipo-calib-h i{font-style:normal;font-weight:400;font-size:9.5px;color:#6b7078}",
      ".ipo-calib-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin-top:6px}",
      ".ipo-calib-g span{background:#fbf7f4;border-radius:8px;padding:6px 8px;min-width:0;overflow:hidden}",
      ".ipo-calib-g u{display:block;font-size:9.5px;color:#6b7078;text-decoration:none;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}",
      ".ipo-calib-g b{display:block;font-size:13.5px;line-height:1.25;font-weight:700;color:#1f2430;margin-top:2px}",
      ".ipo-calib-g b.mhot{color:#c0392b}",".ipo-calib-g b.mwarn{color:#0f8a5f}",".ipo-calib-g b.mflat{color:#8a8f99}",
      ".ipo-calib-g i{display:block;font-style:normal;font-size:9.5px;color:#8a8f99;margin-top:1px}",
      ".ipo-calib-n{font-size:10px;color:#6b7280;line-height:1.65;margin-top:6px}",
      ".cb-calfbtn{margin-left:auto;font:inherit;font-size:10px;font-weight:400;color:#8b5c57;background:#fff;border:1px solid rgba(0,0,0,.08);border-radius:8px;padding:2px 8px}",
      ".cb-banner{font-size:10.5px;color:#8a5a00;background:#fffaf0;border:1px solid #f0e0b8;border-radius:8px;padding:6px 9px;line-height:1.7;margin:0 0 8px}",
      ".ipo-sum{display:block;line-height:1.75;font-size:11px;color:#5b6270}",
      "@media (max-width:360px){.ipo-row .cb-kv{grid-template-columns:repeat(2,minmax(0,1fr))}}",
      "@media (max-width:360px){.cb-kv{grid-template-columns:repeat(2,minmax(0,1fr))}}",
      "body.dense530 .cb-row{padding:7px 9px;margin-bottom:6px}",
      "body.dense530 .cb-kv{gap:4px 6px}"
    ].join("\n");
    document.head.appendChild(st);
  }

  function hero() {
    return '<div class="view-hero hero-more"><div class="vh-badge"><b>债</b><small>可转债</small></div>' +
      '<div class="vh-copy"><div class="vh-kicker">可申购 · 预上市 · 空间</div>' +
      '<div class="vh-title">可转债</div>' +
      '<div class="vh-desc">先看「现在能不能打」：集思录在途清单按预案 → 受理 → 过会 → 注册 → 公告申购排好，有申购日就给 T-N。再看「上市能赚多少」：用<b>真实正股价</b>和<b>近 90 天同评级转债的真实溢价率中位数</b>，算上市首日中枢与一手浮盈，再按空间给 A/B/C/D。算的是中枢，不是承诺。</div>' +
      '<div class="vh-steps"><span>可申购清单</span><span>平价</span><span>溢价基准</span><span>一手收益</span></div></div></div>';
  }

  function body() {
    return hero() +
      '<div class="cb-tabs" id="cbTabs">' +
      '<span class="cb-tab on" data-cbtab="debt">可转债</span>' +
      '<span class="cb-tab" data-cbtab="ipo">新股</span>' +
      '<span class="cb-tab" data-cbtab="gp">港美股</span></div>' +
      '<div id="cbPaneDebt" class="cb-pane">' +
      '<div class="card cb-card cb-card-pre"><h2><span class="cb-h2b">申</span>可申购 · 待发行<i class="cb-badge" id="cbPreBadge">—</i></h2>' +
      '<div class="cb-sub">先看「现在能不能打」，再看「上市能赚多少」；申购公告一出，这里自动变 T-N 倒计时。</div>' +
      '<div class="cb-alert" id="cbAlert"></div>' +
      '<div class="ipo-tool" id="cbPreTool">' +
      '<div class="ipo-tool-h"><b>在途筛选</b><span class="ipo-tool-s">看进度，也看值不值得盯</span>' +
      '<button class="cb-run" id="cbPreRun">刷新待发行</button></div>' +
      '<div class="ipo-tg"><u>进度</u><div class="ipo-tgc" id="cbPreBar">' +
      '<span class="cb-chip on" data-cbstage="all">全部在途</span>' +
      '<span class="cb-chip" data-cbstage="apply">可申购</span>' +
      '<span class="cb-chip" data-cbstage="reg">同意注册</span>' +
      '<span class="cb-chip" data-cbstage="lc">上市委通过</span>' +
      '<span class="cb-chip" data-cbstage="acc">交易所受理</span>' +
      '<span class="cb-chip" data-cbstage="gm">股东大会</span>' +
      '<span class="cb-chip" data-cbstage="board">董事会预案</span></div></div>' +
      '<div class="ipo-tg"><u>排序</u><div class="ipo-tgc" id="cbPreSortBar">' +
      '<span class="cb-chip on" data-cbpre="prog">进展优先</span>' +
      '<span class="cb-chip" data-cbpre="apply">申购日优先</span>' +
      '<span class="cb-chip" data-cbpre="scale">规模优先</span>' +
      '<span class="cb-chip cb-chip-star" data-cbwatchonly="1">★ 只看关注 <i id="cbWatchN">0</i></span></div></div></div>' +
      '<div class="cb-hint" id="cbPreHint">预案 → 受理 → 过会 → 注册 → 公告申购，走完全流程才会有申购日和中签率；这一块看的是「接下来会不会有新券」。</div>' +
      '<div class="cb-sum cb-sum-pre ipo-sum" id="cbPreSum"></div>' +
      '<div id="cbPre"><div class="cb-empty">还没拉到在途项目。点上面的「刷新待发行」。</div></div>' +
      '<div id="cbPreMore"></div></div>' +
      '<div class="card cb-card"><h2><span class="cb-h2b">测</span>本周预上市 · 收益测算<i class="cb-badge cb-badge-soft" id="cbMainBadge">—</i></h2>' +
      '<div class="cb-sub">已公告上市日、还没上市的券：用真实正股价 + 样本溢价（口径按真实回测自动选），算上市首日中枢、区间与一手浮盈。</div>' +
      '<div class="ipo-tool" id="cbTool">' +
      '<div class="ipo-tool-h"><b>筛选与排序</b><span class="ipo-tool-s">窗口 / 排序 / 评级，点选即生效</span>' +
      '<button class="cb-run" id="cbRun">抓取并测算</button></div>' +
      '<div class="ipo-tg"><u>窗口</u><div class="ipo-tgc" id="cbBar">' +
      '<span class="cb-chip on" data-cbwin="7">本周（7 天）</span>' +
      '<span class="cb-chip" data-cbwin="30">未来 30 天</span>' +
      '<span class="cb-chip" data-cbwin="9999">全部待上市</span></div></div>' +
      '<div class="ipo-tg"><u>排序</u><div class="ipo-tgc" id="cbSortBar">' +
      '<span class="cb-chip cb-sort on" data-cbsort="space">空间优先</span>' +
      '<span class="cb-chip cb-sort" data-cbsort="day">上市日优先</span></div></div>' +
      '<div class="ipo-tg"><u>评级</u><div class="ipo-tgc" id="cbRateBar">' +
      '<span class="cb-chip on" data-cbrate="all">全部</span>' +
      '<span class="cb-chip" data-cbrate="AAA">AAA</span>' +
      '<span class="cb-chip" data-cbrate="AA+">AA+</span>' +
      '<span class="cb-chip" data-cbrate="AA">AA</span>' +
      '<span class="cb-chip" data-cbrate="AA-">AA-</span>' +
      '<span class="cb-chip" data-cbrate="A">A 及以下</span></div></div></div>' +
      '<div class="cb-hint" id="cbHint">点「抓取并测算」拉一次真实清单；结果会存本地，下次打开直接看。</div>' +
      '<div class="cb-sum ipo-sum" id="cbSum"></div>' +
      '<div id="cbList"><div class="cb-empty">还没有数据。点上面的「抓取并测算」。</div></div></div>' +
      '<div class="card"><h2>口径与算法</h2><div class="cb-form">' +
      '<b>1. 预上市清单</b>：东财可转债清单里 <code>上市日 &gt; 今天</code> 的记录（含已公告日期未到的），按上市日升序。<br>' +
      '<b>2. 转股价值（平价）</b> = <code>100 × 正股现价 ÷ 转股价</code>。正股价取腾讯实时（盘中即当时价，收盘后为收盘价）。<br>' +
      '<b>3. 基准溢价</b>：候选四种口径——<code>全样本中位</code>、<code>同评级桶中位</code>、<code>同发行规模档中位</code>、<code>同首日平价档中位</code>（评级/规模桶内不足 3 只回落全样本；平价档不足 3 只向相邻档合并）。' +
      '基准样本用<b>上市首日口径</b>：取上市日当天转债收盘与正股收盘，还原 <code>首日平价 = 100 × 转股价 ÷ 首日正股收盘</code>、<code>首日溢价 = 首日收盘 ÷ 首日平价 − 1</code>；' +
      '取不到首日快照的券退回「今日溢价」代理，口径卡会写明用上了几只。' +
      '本版对最近 <code>90 天</code>已上市样本做 leave-one-out（误差按价格算，与对照卡同口径），候选口径要比全样本的 MAE 低 <b>2 元以上</b>才换（小样本上换档要保守）：<b>' +
      '<b><span id="cbBasisTx">' + (S.bt && isFinite(S.bt.maeAll) ? "全样本 " + S.bt.maeAll.toFixed(1) + " / 评级桶 " + S.bt.maeBucket.toFixed(1) + " / 规模档 " + S.bt.maeBand.toFixed(1) +
        " / 平价档 " + (isFinite(S.bt.maePar) ? S.bt.maePar.toFixed(1) : "—") +
        "，当前选「" + (({ all: "全样本", bucket: "评级桶", band: "规模档", par: "平价档" })[S.basisMode] || "全样本") + "」" +
        (S.basisWhy ? "（" + S.basisWhy + "）" : "") : "样本未就绪，先用全样本中位") + '</span></b>。' +
      '样本只有十几只，选择会随新券上市自动重算，不是固定结论。<br>' +
      '<b>3.1 区间</b>：区间跟着中枢走——用所选那一档自己的 <code>P10–P90</code> 首日溢价分位换成价格，保证「低–高」一定夹住中枢；档内样本不足 3 只才退回全样本分位（分桶分位在十几只样本上本来就窄）。<br>' +
      '<b>3.2 平价档为什么单独列</b>：公开文章里平价 95 的券给 43.86% 溢价、平价 130 以上的溢价被明显压缩，用同一个中位溢价套所有平价是错的，所以把「平价 &lt;80 / 80–100 / 100–120 / ≥120」单列一档参与回测，让真实样本决定它该不该当基准。<br>' +
      '<b>3.3 小盘标记</b>：发行规模 <code>&lt;4 亿</code> 的券标「小盘·易炒」。文章的说法是<b>网上实际流通盘</b>越小、首日越容易被炒高（大股东配售锁定越多），但东财清单没有网上发行量与配售占比字段，只能用发行规模近似，<b>不进公式</b>，只作提示；别把「4 亿发行规模」当成「1 亿流通盘」。<br>' +
      '<b>4. 预估上市价</b> = <code>平价 × (1 + 基准溢价)</code>。中枢 + 区间，不是报价。<br>' +
      '<b>5. 一手收益</b> = <code>(预估上市价 − 100) × 10 张</code>，即 1 手 1000 元面值的浮盈；收益率 = <code>预估上市价 ÷ 100 − 1</code>。<br>' +
      '<b>6. 评级档</b>：首日涨幅空间 <code>≥20%</code> 记 <b>A 优</b>；<code>8%~20%</code> 记 <b>B 可</b>；<code>0~8%</code> 记 <b>C 薄</b>；估出来 <code>&lt;0</code> 或破发概率 <code>≥30%</code> 记 <b>D 慎</b>。<br>' +
      '<b>6.1 破发概率</b>：保本所需溢价 <code>= (100 ÷ 平价 − 1) × 100%</code>；在 90 天全样本里数「实际溢价低于这条线」的比例，就是经验破发概率（18 只样本，粒度 5.6%，只作量级参考）。<br>' +
      '<b>7. 待发行/可申购</b>：<b>这一页全是可转债（新债），不是新股打新</b>；卡头名称为发行主体（正股）名称，转债简称上市前才确定，所以统一标「正股 · 转债待发」。集思录在途清单（董事会预案 → 股东大会通过 → 交易所受理 → 上市委通过 → 同意注册 → 公告申购）。有申购日的按 T-N 显示；平价 = <code>100 × 正股现价 ÷ 转股价</code>，定价与预上市同口径（自动选中枢 + P10–P90 区间），行脚列出同规模档与同评级桶的中位数供对照；破发概率用同一批样本里「溢价低于保本线」的比例。未发行的转股价可能再调整，估出来只当量级。<br><b>8. 中签率</b>：用发行公告的网上中签率；每手期望 = 一手收益 × 中签率，只作参考（实际还受申购户数、账户上限影响）。<br>' +
      '<b>9. 新股子页</b>：本页上方切到「新股」即可看沪/深/创业板/北交所的新股申购日历（申购日、发行价、发行量、募资、网上中签率、发行后 PE 与行业 PE、顶格申购需市值、已上市首日真实涨幅），口径见那一页的说明卡片；新股<b>不做首日估价</b>，只给历史分布。<br>' +
      '<span style="color:#b3261e">数据可能有延迟与缺项（新券上市日变更、正股停牌、评级为空都会让该只算不出，页面会写明原因）。本页只做测算，不构成投资建议。</span>' +
      '</div></div></div>' +
      '<div id="cbPaneIpo" class="cb-pane" style="display:none"></div>' +
      '<div id="cbPaneGp" class="cb-pane" style="display:none"></div>';
  }

  /* 口径人话名：待发行区行脚与口径卡都用它，模块级（paintPre 在 run 之外也会调用） */
  function basisLabel() {
    return S.basisMode === "bucket" ? "同评级桶中位" : (S.basisMode === "band" ? "同发行规模档中位" : "全样本中位");
  }
  /* 发行规模分档（模块级：待发行区估价的兜底参照也要用） */
  var SZ_EDGES = [4, 8, 20], SZ_LABEL = ["<4 亿", "4–8 亿", "8–20 亿", "≥20 亿"];
  function szIdx(v) { var i = 0; while (i < SZ_EDGES.length && v >= SZ_EDGES[i]) i++; return i; }
  /* 首日平价分档（模块级）：文章的做法是「平价 → 溢价率」逐档对照，低价券给高溢价、高平价券溢价被压，
     所以真实样本要按平价档分组取中位，而不是拿一个全样本中位套所有券。 */
  function pbIdx(p) { var i = 0; while (i < PB_EDGES.length && p >= PB_EDGES[i]) i++; return i; }
  /* 一只券的定价基准（模块级副本，供待发行区在主卡还没抓完时也能算）：
     中枢按 S.basisMode 取全样本/评级桶/规模档/平价档，区间用全样本 P10–P90。 */
  function cbBasis(r) {
    if (!S.baseAll || !isFinite(S.baseAll.med)) return null;
    var sc = isFinite(r.scale) ? r.scale : (isFinite(r.amount) ? r.amount : null);
    var bands = S.baseSz || [];
    var band = isFinite(sc) ? bands[szIdx(sc)] : null;
    var pa = isFinite(r.par) ? (S.basePar || [])[pbIdx(r.par)] : null;
    var rk = r.rating ? rateKey(r.rating) : (r.rate ? rateKey(r.rate) : "");
    var rb = (rk && rk !== "其他" && S.base && S.base[rk] && S.base[rk].n >= MIN_BASE_N) ? S.base[rk] : null;
    var mode = S.basisMode || "all", prem = S.baseAll.med, label = "全样本", n = S.baseAll.n, sel = null;
    if (mode === "band" && band && band.n >= MIN_BASE_N && isFinite(band.med)) { prem = band.med; label = "规模档「" + band.label + "」"; n = band.n; sel = band; }
    else if (mode === "bucket" && rb && isFinite(rb.med)) { prem = rb.med; label = "评级桶「" + rk + "」"; n = rb.n; sel = rb; }
    else if (mode === "par" && pa && pa.n >= MIN_BASE_N && isFinite(pa.med)) { prem = pa.med; label = "平价档「" + pa.label + "」"; n = pa.n; sel = pa; }
    var qa = (sel && sel.arr && sel.arr.length >= MIN_BASE_N) ? sel.arr : S.baseAll.arr;
    return { base: prem, prem: prem, label: label, mode: mode,
      q10: pctl(qa, 0.10), q90: pctl(qa, 0.90), arr: qa, n: n,
      band: (band && band.n >= MIN_BASE_N) ? band : null, rateBucket: rb,
      parBand: (pa && pa.n >= MIN_BASE_N) ? pa : null,
      bandLabel: (band && band.n >= MIN_BASE_N) ? band.label : null };
  }
  /* 口径卡第 3 条里的「当前选哪种口径」，跑完回测后再补一次，别让用户看到「样本未就绪」 */
  function basisTxRefresh() {
    var el = document.getElementById("cbBasisTx");
    if (!el || !S.bt || !isFinite(S.bt.maeAll)) return;
    var label = ({ all: "全样本", bucket: "评级桶", band: "规模档", par: "平价档" })[S.basisMode] || "全样本";
    el.textContent = "全样本 " + S.bt.maeAll.toFixed(1) + " / 评级桶 " + S.bt.maeBucket.toFixed(1) +
      " / 规模档 " + S.bt.maeBand.toFixed(1) + " / 平价档 " + (isFinite(S.bt.maePar) ? S.bt.maePar.toFixed(1) : "—") +
      "，当前选「" + label + "」" + (S.basisWhy ? "（" + S.basisWhy + "）" : "") +
      (S.fdN ? "；基准用首日口径 " + S.fdN + " 只" : "；基准暂用今日溢价代理（首日快照未取到）");
  }
  function fmtPx(v) { return isFinite(v) ? (Math.round(v * 100) / 100).toFixed(2) : "—"; }  function fmtPct(v, d) { return isFinite(v) ? (v > 0 ? "+" : "") + v.toFixed(d == null ? 2 : d) + "%" : "—"; }

  function rows() {
    var today = Date.now(), out = S.rows.filter(function (r) {
      if (S.rate !== "all") {
        if (S.rate === "A") { if (!(r.rate === "A" || r.rate === "A+" || r.rate === "其他")) return false; }
        else if (r.rate !== S.rate) return false;
      }
      if (!r.listDay) return true;              // 上市日待定：已缴款，按预上市对待
      if (S.win >= 9999) return true;
      var d = (new Date(r.listDay + "T00:00:00") - new Date(ymd() + "T00:00:00")) / 86400000;
      return d >= 0 && d <= S.win;
    });
    out.sort(function (a, b) {
      if (S.sort === "day") {                       // 上市日优先：谁先上市谁在前
        return String(a.listDay || "9999") < String(b.listDay || "9999") ? -1 : 1;
      }
      var ga = a.grade ? "ABCD?".indexOf(a.grade.k) : 9, gb = b.grade ? "ABCD?".indexOf(b.grade.k) : 9;
      if (ga !== gb) return ga - gb;
      if (isFinite(a.gain) && isFinite(b.gain) && a.gain !== b.gain) return b.gain - a.gain;   // 同档按一手收益降序
      return String(a.listDay || "9999") < String(b.listDay || "9999") ? -1 : 1;
    });
    return out;
  }

  function rateLabel() {
    return { all: "全部", A: "A 及以下", AAA: "AAA", "AA+": "AA+", AA: "AA", "AA-": "AA-" }[S.rate] || S.rate;
  }

  /* 卡头右侧计数徽标：可申购优先显示红底，其次在途；主卡显示待上市只数 */
  function setBadges() {
    var pb = $("cbPreBadge");
    if (pb) {
      var all = (S.pre || []).filter(function (r) { return preStage(r) !== "listed"; });
      var ap = all.filter(function (r) { return preStage(r) === "apply"; }).length;
      pb.textContent = ap ? ("可申购 " + ap + " 只") : (all.length ? ("在途 " + all.length) : "待抓取");
      pb.className = "cb-badge" + (ap ? " hot" : (all.length ? "" : " cb-badge-soft"));
    }
    var mb = $("cbMainBadge");
    if (mb) {
      var n = (S.rows || []).length;
      mb.textContent = n ? ("待上市 " + n + " 只") : (S.ts ? "暂无新券" : "待抓取");
      mb.className = "cb-badge cb-badge-soft" + (n ? " on" : "");
    }
  }

  function paintWatchCount() {
    var n = watchCount();
    var e = $("cbWatchN"); if (e) e.textContent = String(n);
    var chip = document.querySelector("#viewCb [data-cbwatchonly]");
    if (chip) chip.className = "cb-chip cb-chip-star" + (S.watchOnly ? " on" : "");
    var al = $("cbAlert"); if (al) al.innerHTML = alertHtml();
  }

  function paint() {
    var box = $("cbList"); if (!box) return;
    var list = rows();
    setBadges();
    paintWatchCount();
    var sum = $("cbSum");
    var cnt = { A: 0, B: 0, C: 0, D: 0, "?": 0 };
    S.rows.forEach(function (r) { if (r.grade) cnt[r.grade.k] = (cnt[r.grade.k] || 0) + 1; });
    if (sum) {
      var listedHit = (S.listed || []).filter(rateHit).length;
      sum.innerHTML = '<div class="ipo-statgrid">' +
        '<div class="ipo-statcard"><u>待上市 </u><b>' + S.rows.length + ' 只</b></div>' +
        '<div class="ipo-statcard"><u>A 优 </u><b class="' + ((cnt.A || 0) ? "vhot" : "vflat") + '">' + (cnt.A || 0) + '</b></div>' +
        '<div class="ipo-statcard"><u>B 可 </u><b>' + (cnt.B || 0) + '</b></div>' +
        '<div class="ipo-statcard"><u>C 薄 </u><b>' + (cnt.C || 0) + '</b></div>' +
        '<div class="ipo-statcard"><u>D 慎 </u><b class="' + ((cnt.D || 0) ? "vwarn" : "vflat") + '">' + (cnt.D || 0) + '</b></div>' +
        (S.sample ? '<div class="ipo-statcard"><u>基准样本 </u><b>' + S.sample + ' 只</b></div>' : "") +
        '</div>' +
        '<div class="ipo-statnote">近 ' + BASE_DAYS + ' 天样本滚动校准' +
        (S.ts ? " · 取数 " + new Date(S.ts).toTimeString().slice(0, 5) : "") +
        ' · 评级 ' + esc(rateLabel()) + ' · 对照 ' + listedHit + "/" + (S.listed || []).length + ' 只已上市</div>';
    }
    if (!list.length) {
      var lastL = (S.listed || []).slice().sort(function (a, b) { return String(b.listDay || "").localeCompare(String(a.listDay || "")); })[0];
      var lastTxt = "东财清单里最近一只已上市";
      if (lastL && lastL.listDay) {
        var days = Math.round((new Date(ymd() + "T00:00:00") - new Date(lastL.listDay + "T00:00:00")) / 86400000);
        lastTxt = "最近一只已上市是 " + (lastL.name || lastL.code) + "（" + lastL.code + "，" + lastL.listDay.slice(5) +
          (days >= 0 ? "，距今 " + days + " 天" : "") + "）";
      }
      var tx = S.rows.length
        ? "这个条件下没有可转债。换个时间窗或评级试试。"
        : (S.rate === "all"
          ? "此刻没有已公告待上市的可转债——" + lastTxt + "，之后暂无新券入池。下面用最近 8 只已上市的真实盘口做了模型对照，可以看看这套算法现在的偏差有多大。"
          : "此刻没有待上市券，评级「" + rateLabel() + "」在最近 8 只已上市样本里筛出 " + (S.listed || []).filter(rateHit).length + " 只；下方对照已按这个评级过滤。");
      box.innerHTML = '<div class="cb-empty">' + esc(tx) + "</div>" + refHtml();
      paintPre();
      return;
    }
    var h = [];
    list.forEach(function (r) {
      var g = r.grade || { k: "?", t: "缺数 · 算不出", c: "x" };
      var dd = r.listDay ? r.listDay.slice(5) : "待定";
      if (r.pending && r.listDay) {
        var dn = Math.round((new Date(r.listDay + "T00:00:00") - new Date(ymd() + "T00:00:00")) / 86400000);
        if (dn > 0 && dn <= 10) dd += " · T-" + dn;
      }
      var rest = "";
      if (r.par === null) rest = "转股价或正股现价缺失，算不出平价";
      else if (!isFinite(r.est)) rest = "同评级基准溢价样本不足，算不出预估价";
      h.push('<div class="cb-row g-' + g.c + '">' +
        '<div class="cb-h"><b>' + esc(r.name || r.code) + "</b>" +
        '<i class="cb-rate">' + esc(r.rateRaw || r.rate) + "</i>" +
        (r.smallCap ? '<i class="cb-tag small" title="发行规模 <4 亿，散户可流通盘小，首日溢价常高于模型">小盘·易炒</i>' : "") +
        "<small>上市 " + esc(dd) + " · " + esc(r.code) + "</small>" +
        '<button class="cb-star' + (watchHas(r) ? " on" : "") + '" data-cbwatch="' + esc(wkey(r)) + '" aria-label="' +
        (watchHas(r) ? "取消关注" : "加关注") + '">' + (watchHas(r) ? "★" : "☆") + "</button>" +
        '<em class="' + g.c + '">' + esc(g.t) + "</em></div>" +
        '<div class="cb-kv g3">' +
        "<div><u>正股 " + esc(r.stockCode) + "</u><b title=\"" + esc(r.stock || "") + "\">" + esc(r.stock || r.stockCode) + "</b></div>" +
        "<div><u>转股价</u><b>" + (r.tp ? r.tp.toFixed(2) : "—") + "</b></div>" +
        "<div><u>正股现价</u><b>" + fmtPx(r.stockPx) + "</b></div>" +
        "<div><u>平价（转股价值）</u><b>" + fmtPx(r.par) + "</b></div>" +
        "<div><u>基准溢价 · " + esc(r.baseBand || (r.baseFallback ? "全样本" : "—")) +
        (r.rateAdj ? "（评级 " + (r.rateAdj > 0 ? "+" : "") + r.rateAdj.toFixed(1) + "）" : "") + "</u><b>" + fmtPct(r.basePrem, 1) + "</b></div>" +
        "</div>" +
        /* v1.60.580：一只券一张卡片——预估收益统一收进卡内「收益带」，信息与预估不再拆成两块 */
        '<div class="cb-estb est-band"><div class="eb-main">' +
        "<u>预估上市价（中枢）</u><b class=\"hot\">" + fmtPx(r.est) + "</b>" +
        (isFinite(r.low) && isFinite(r.high) ? '<small class="rng">区间 ' + fmtPx(r.low) + "–" + fmtPx(r.high) + "</small>" : "") +
        "</div>" +
        '<div class="eb-side"><div><u>一手收益</u><b class="hot">' + (isFinite(r.gain) ? (r.gain > 0 ? "+" : "") + r.gain.toFixed(0) + " 元" : "—") + "</b></div>" +
        "<div><u>收益率</u><b>" + fmtPct(r.yieldPct) + "</b></div></div></div>" +
        '<div class="cb-foot">规模 ' + (r.scale ? r.scale.toFixed(2) + " 亿" : "—") +
        " · 中签率 " + (r.lwr ? (r.lwr * 100).toFixed(3) + "%" : "—") +
        " · 每手期望 " + (r.lwr && isFinite(r.gain) ? ((r.gain * r.lwr).toFixed(2) + " 元") : "—") +
        (r.refBand ? " · 同规模档「" + esc(r.refBand) + "」" + r.refBandN + " 只中位 " + fmtPct(r.refBandPrem, 1) : "") +
        (rest ? " · " + rest : "") + "</div></div>");
    });
    box.innerHTML = h.join("") + refHtml();
    Array.prototype.forEach.call(box.querySelectorAll("[data-cbwatch]"), function (b) {
      b.onclick = function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        var k = b.getAttribute("data-cbwatch");
        if (!k) return;
        if (S.watch[k]) delete S.watch[k]; else S.watch[k] = k;
        watchSave(); paint();
      };
    });
    paintPre();
    var fb = box.querySelector("#cbFdBtn");
    if (fb) fb.onclick = function () { fb.disabled = true; fb.textContent = "取首日中…"; fdRun(false); };
    notifyWatch();
  }
  /* 最近上市对照：模型用「同评级中位溢价」估出来的价，跟真实现价放一起看偏差 */
  function refHtml() {
    var all = S.listed || [];
    var L = all.filter(rateHit);
    if (!all.length) return "";
    if (!L.length) {
      return '<div class="cb-ref"><div class="cb-ref-h"><b>最近上市 · 模型对照</b>' +
        '<small>评级「' + esc(rateLabel()) + '」下，最近 8 只样本里没有这一档；换成「评级 全部」可以看 ' + all.length + ' 只。</small></div></div>';
    }
    var h = ['<div class="cb-ref"><div class="cb-ref-h"><b>最近上市 · 模型对照</b><small>同一套算法 vs 真实盘口：有首日快照的按「首日收盘 − 首日估」比（同一时点，偏差不含时间）；暂无首日快照的退回「今日现价 − 估」，卡上会标。角标绿＝±10 点内、红＝模型高估、橙＝模型低估' +
      (S.rate === "all" ? "" : " · 评级「" + esc(rateLabel()) + "」筛出 " + L.length + "/" + all.length + " 只") + '</small></div>'];
    h.push('<div class="cb-ref-list">');
    L.slice(0, 8).forEach(function (r) {
      var diff = (isFinite(r.est) && isFinite(r.pxRef) && r.pxRef > 0) ? (r.pxRef - r.est) : null;
      var cls = diff === null ? "" : (Math.abs(diff) <= 10 ? "hit" : (diff < 0 ? "over" : "under"));
      var dtxt = diff === null ? "—" : (diff > 0 ? "+" : "") + diff.toFixed(1);
      h.push('<div class="cb-rc' + (cls ? " d-" + cls : "") + '">' +
        '<div class="cb-rc-h"><b>' + esc(r.name) + "</b>" +
        '<em class="cb-rc-rate">' + esc(r.rateRaw || r.rate || "—") + "</em>" +
        '<em class="cb-rc-date">上市 ' + esc(String(r.listDay).slice(5)) + "</em>" +
        '<span class="cb-rc-badge ' + cls + '" title="偏差 = ' + (r.fd ? "首日收盘 − 首日估" : "今日现价 − 估") + '">偏差 ' + dtxt + "</span></div>" +
        '<div class="cb-rc-kv">' +
        "<div><u>平价" + (r.fd ? "（首日）" : "（今日）") + "</u><b>" + fmtPx(r.par) + "</b></div>" +
        "<div><u>实际溢价" + (r.fd ? "（首日）" : "（今日）") + "</u><b>" + (isFinite(r.premReal) ? fmtPct(r.premReal, 1) : "—") + "</b></div>" +
        '<div class="wide"><u>模型估 → ' + (r.fd ? "首日收" : "今日现价") + "</u><b>" + fmtPx(r.est) + " → " + fmtPx(r.pxRef) + "</b>" +
        (isFinite(r.low) && isFinite(r.high) ? '<small class="rng">模型区间 ' + fmtPx(r.low) + "–" + fmtPx(r.high) + "</small>" : "") + "</div>" +
        "</div></div>");
    });
    h.push("</div>");
    var d = S.dev;
    if (d) {
      h.push('<div class="cb-devstat">偏差统计（全样本 ' + d.n + ' 只' +
        (S.rate !== "all" && L.length !== d.n ? '，评级「' + esc(rateLabel()) + '」筛后 ' + L.length + ' 只' : '') +
        '）：中位 <b>' + d.med.toFixed(1) + '</b> · 平均绝对 <b>' + d.mean.toFixed(1) +
        '</b> · ±10 点内 <b>' + d.hit10 + '/' + d.n + '</b>' + (d.medSigned ? '（带符号中位 ' + (d.medSigned > 0 ? "+" : "") + d.medSigned.toFixed(1) + '）' : '') + '</div>');
    }
    h.push('<div class="cb-foot">偏差 = 实际盘口 − 模型估。首日口径的 8 只用「首日收盘」比，同一时点所以只看算法本身的误差；' +
      (S.fdN ? "当前 " + S.fdN + " / " + S.sample + " 只基准样本已取到首日快照。" : "当前基准还在用今日溢价代理（首日快照没取到），偏差会偏大一些。") +
      (S.sample && S.fdN < S.sample ? ' <button class="cb-run cb-mini" id="cbFdBtn">补齐首日快照（还差 ' + (S.sample - S.fdN) + ' 只）</button>' : "") +
      '</div></div>');
    return h.join("");
  }


  /* ---------------- 待发行 / 可申购（v1.60.545） ----------------
     数据源：集思录 cbnew/pre_list（返回 JSON，无 CORS 头，所以安卓走原生桥、桌面走 __winFetch）。
     它给的是「在途项目」：董事会预案 → 股东大会通过 → 交易所受理 → 上市委通过 → 同意注册 → 公告申购，
     公告申购之后才有申购日/中签率。所以这一块是「接下来会不会有新券」，而不是「已经能买的券」。 */
  var STORE_PRE = "chan_cb_pre1";
  var PRE_LIST = "https://www.jisilu.cn/data/cbnew/pre_list/";
  var PRE_BATCH = 20;

  function pn(v) { var x = (+v); return isFinite(x) ? x : null; }

  /* ---------------- 关注（本地自选）：只存代码，不存行情，换版本不丢 ---------------- */
  function wkey(r) { return String((r && (r.code || r.bond || r.stock)) || ""); }
  function watchLoad() {
    try { var o = JSON.parse(localStorage.getItem(WKEY) || "{}"); S.watch = (o && typeof o === "object" && !Array.isArray(o)) ? o : {}; }
    catch (e) { S.watch = {}; }
  }
  function watchSave() { try { localStorage.setItem(WKEY, JSON.stringify(S.watch)); } catch (e) {} }
  /* 关注匹配：优先按代码；老缓存/换源后代码可能对不上，再按债名兜底匹配（存的值就是债名） */
  function watchNameKey(r) {
    var nm = String((r && (r.bond || r.stock)) || ""), hit = "";
    for (var k in S.watch) if (S.watch[k] === nm) { hit = k; break; }
    return hit;
  }
  function watchHas(r) { var k = wkey(r); if (k && S.watch[k]) return true; return !!watchNameKey(r); }
  function watchCount() { var n = 0; for (var k in S.watch) if (S.watch[k]) n++; return n; }
  function watchToggle(r) {
    var k = wkey(r); if (!k) return false;
    var nk = watchNameKey(r);
    if (S.watch[k]) delete S.watch[k];
    else if (nk) delete S.watch[nk];
    else S.watch[k] = String(r.bond || r.stock || k);
    watchSave(); return watchHas(r);
  }
  function dayDiff(d) { return Math.round((new Date(d + "T00:00:00") - new Date(ymd() + "T00:00:00")) / 86400000); }
  /* 关注券的临期提醒：申购日 T-7 内、上市日 T-3 内。纯本地计算，App 打开才看得到，不做系统推送 */
  function watchAlerts() {
    var out = [];
    S.pre.forEach(function (r) {
      if (preStage(r) === "listed" || !watchHas(r) || !r.apply) return;
      var dn = dayDiff(r.apply);
      if (dn >= 0 && dn <= 7) out.push({ dn: dn, nm: r.bond || r.stock, what: "申购", d: r.apply });
    });
    (S.rows || []).forEach(function (r) {
      if (!watchHas(r) || !r.listDay) return;
      var dn = dayDiff(r.listDay);
      if (dn >= 0 && dn <= 3) out.push({ dn: dn, nm: r.stock || r.bond, what: "上市", d: r.listDay });
    });
    out.sort(function (a, b) { return a.dn - b.dn; });
    return out;
  }
  function alertHtml() {
    var l = watchAlerts(); if (!l.length) return "";
    var h = l.slice(0, 3).map(function (x) {
      var tx = x.dn === 0 ? "今天" + x.what : (x.dn === 1 ? "明天" + x.what : "T-" + x.dn + " " + x.what);
      return '<span class="cb-alert-it"><b>' + esc(x.nm) + "</b> " + tx + " · " + esc(x.d.slice(5)) + "</span>";
    }).join("");
    var tip = hasNativeNotify()
      ? "同样的提醒当天只发一次系统通知，不重复打扰"
      : "打开 App 时提示，不发系统通知";
    return h + '<i class="cb-alert-tip">' + tip + "</i>";
  }

  /* ---------------- 系统通知（安卓壳有桥才发，纯浏览器/桌面壳静默） ---------------- */
  function hasNativeNotify() {
    try { return !!(window.AndroidBridge && window.AndroidBridge.notifyWatch); } catch (e) { return false; }
  }
  function notifyTargets() { return watchAlerts().filter(function (x) { return x.dn <= 1; }); }
  function notifyWatch() {
    try {
      if (!hasNativeNotify()) return "nobridge";
      var t = notifyTargets(); if (!t.length) return "none";
      var sig = ymd() + ":" + t.map(function (x) { return x.dn + x.nm; }).join(",");
      if (localStorage.getItem(NOTIFY_KEY) === sig) return "dup";       // 同一天同一批只发一次
      var body = t.map(function (x) {
        var w = x.dn === 0 ? "今天" + x.what : (x.dn === 1 ? "明天" + x.what : "T-" + x.dn + " " + x.what);
        return x.nm + " " + w;
      }).join("；");
      window.AndroidBridge.notifyWatch("转债提醒 · " + t.length + " 只临期", body);
      try { localStorage.setItem(NOTIFY_KEY, sig); } catch (e2) {}
      return "sent";
    } catch (e) { return "err"; }
  }

  function preStage(r) {
    if (r.apply && r.apply >= ymd()) return "apply";      // 已公告申购日、且还没到 → 可申购 / 即将申购
    var p = String(r.progress || "");
    if (p.indexOf("上市委") >= 0) return "lc";          // 先判「上市委通过」，否则会被下面的「上市」误吞
    if (p.indexOf("同意注册") >= 0 || p.indexOf("核准") >= 0) return "reg";
    if (p.indexOf("上市") >= 0) return "listed";
    if (p.indexOf("受理") >= 0) return "acc";
    if (p.indexOf("股东大会") >= 0) return "gm";
    if (p.indexOf("董事会") >= 0) return "board";
    return "other";
  }
  function preStageTx(k) {
    return { apply: "可申购", reg: "同意注册", lc: "上市委通过", acc: "交易所受理", gm: "股东大会通过", board: "董事会预案", listed: "已上市", other: "其他" }[k] || "其他";
  }
  /* v1.60.565：阶段越靠前离发行越近，空状态要用它点名「最靠前的那只」 */
  function preStageRank(k) {
    return { apply: 0, reg: 1, lc: 2, acc: 3, gm: 4, board: 5, listed: 8, other: 6 }[k] == null ? 7 : { apply: 0, reg: 1, lc: 2, acc: 3, gm: 4, board: 5, listed: 8, other: 6 }[k];
  }

  function preParse(raw) {
    var rows = (raw && raw.rows) || [], out = [];
    rows.forEach(function (x) {
      var c = (x && x.cell) || {};
      if (!c.stock_nm) return;
      out.push({
        stock: c.stock_nm, stockCode: String(c.stock_id || ""), bond: String(c.bond_nm || ""),
        code: String(c.bond_id || ""), amount: pn(c.amount), cv: pn(c.convert_price), px: pn(c.price),
        rating: String(c.rating_cd || ""), apply: String(c.apply_date || "").slice(0, 10),
        list: String(c.list_date || "").slice(0, 10), progress: String(c.progress_nm || ""),
        progressDt: String(c.progress_dt || "").slice(0, 10), lucky: pn(c.lucky_draw_rt),
        online: pn(c.online_amount), type: String(c.cb_type || "")
      });
    });
    return out;
  }

  function preLoad() {
    try {
      var o = JSON.parse(localStorage.getItem(STORE_PRE) || "null");
      if (!o || !o.rows || !o.rows.length) return false;
      /* 兼容两种历史缓存：老版存的是原始集思录行（cell 结构），新版存的是解析后的行 */
      S.pre = (o.rows[0] && o.rows[0].cell) ? preParse({ rows: o.rows }) : o.rows;
      S.preTs = o.ts || 0; S.preCache = true; return true;
    } catch (e) { return false; }
  }
  function preSave() { try { localStorage.setItem(STORE_PRE, JSON.stringify({ ts: S.preTs, rows: S.pre })); } catch (e) {} }

  function preHint(t, bad) { var el = $("cbPreHint"); if (el) { el.textContent = t || ""; el.className = "cb-hint" + (bad ? " bad" : ""); } }

  function preRun(silent) {
    if (S.preBusy) return Promise.resolve();
    S.preBusy = true;
    var b = $("cbPreRun");
    if (b) { b.disabled = true; b.textContent = "取数中…"; }
    if (!silent) preHint("正在拉在途项目清单（预案 / 受理 / 过会 / 注册）…");
    return textGet(PRE_LIST).then(parseAny).then(function (j) {
      S.pre = preParse(j); S.preTs = Date.now(); S.preCache = false; S.preBusy = false;
      if (b) { b.disabled = false; b.textContent = "刷新待发行"; }
      var n = S.pre.length, ap = S.pre.filter(function (r) { return preStage(r) === "apply"; }).length;
      preHint("已拉取 " + n + " 个在途项目；其中已公告申购 " + ap + " 只。申购日以发行公告为准。");
      preSave(); paintPre();
    }).catch(function (e) {
      S.preBusy = false;
      if (b) { b.disabled = false; b.textContent = "重试"; }
      preHint(S.pre.length
        ? "网络/跨域被拦，已用上次成功抓到的在途清单（时间见下）；装 APK / 桌面 EXE 可实时刷新，也可以点「重试」。"
        : "待发行清单没取到：纯浏览器直开会被跨域拦（集思录接口不带跨域头）。装 APK / 桌面 EXE 可正常拉取，或稍后点「重试」。", true);
      paintPre();
    });
  }

  function preRows() {
    var staleLine = ymd(Date.now() - 730 * 86400000);   // 超 24 个月没进展的挂起项目单独计数，不占列表
    var out = S.pre.filter(function (r) { return preStage(r) !== "listed"; });
    if (S.preStage !== "all") out = out.filter(function (r) { return preStage(r) === S.preStage; });
    if (S.watchOnly) out = out.filter(watchHas);
    var stale = out.filter(function (r) { return r.progressDt && r.progressDt < staleLine; });
    S.preStale = stale.length;
    out = out.filter(function (r) { return !(r.progressDt && r.progressDt < staleLine); });
    var ORD = { apply: 0, reg: 1, lc: 2, acc: 3, gm: 4, board: 5, other: 6 };
    var mode = S.preSort || "prog";
    out.sort(function (a, b) {
      if (mode === "apply") {                          // 申购日优先：有申购日的一律置顶并按日期近远排，没日期的回到常规次序
        var ha = !!a.apply, hb = !!b.apply;
        if (ha !== hb) return ha ? -1 : 1;
        if (ha && a.apply !== b.apply) return a.apply < b.apply ? -1 : 1;
      }
      var sa = ORD[preStage(a)], sb = ORD[preStage(b)];
      if (sa !== sb) return sa - sb;
      if (mode === "scale") return (b.amount || 0) - (a.amount || 0);   // 规模优先：同阶段先看发行体量
      var da = String(a.progressDt || ""), db = String(b.progressDt || "");
      if (da !== db) return da < db ? 1 : -1;          // 最近有进展的排前面
      return (b.amount || 0) - (a.amount || 0);
    });
    return out;
  }

  function preHtml() {
    var box = $("cbPre"); if (!box) return;
    var all = S.pre.filter(function (r) { return preStage(r) !== "listed"; });
    if (!S.pre.length) {
      box.innerHTML = '<div class="cb-empty">还没拉到在途项目。点上面的「刷新待发行」。</div>';
      var sm0 = $("cbPreSum"); if (sm0) sm0.innerHTML = "";
      setBadges();
      paintWatchCount();
      return;
    }
    var cnt = { apply: 0, reg: 0, lc: 0, acc: 0, gm: 0, board: 0, other: 0 };
    all.forEach(function (r) { cnt[preStage(r)] = (cnt[preStage(r)] || 0) + 1; });
    var sm = $("cbPreSum");
    if (sm) {
      sm.innerHTML = '<div class="ipo-statgrid">' +
        '<div class="ipo-statcard"><u>在途 </u><b>' + all.length + ' 个</b></div>' +
        '<div class="ipo-statcard"><u>可申购 </u><b class="' + (cnt.apply ? "vhot" : "vflat") + '">' + (cnt.apply || 0) + '</b></div>' +
        '<div class="ipo-statcard"><u>同意注册 </u><b>' + (cnt.reg || 0) + '</b></div>' +
        '<div class="ipo-statcard"><u>上市委通过 </u><b>' + (cnt.lc || 0) + '</b></div>' +
        '<div class="ipo-statcard"><u>交易所受理 </u><b>' + (cnt.acc || 0) + '</b></div>' +
        '<div class="ipo-statcard"><u>股东大会 </u><b>' + (cnt.gm || 0) + '</b></div>' +
        '<div class="ipo-statcard"><u>董事会预案 </u><b>' + (cnt.board || 0) + '</b></div>' +
        '</div>' +
        (S.preTs ? '<div class="ipo-statnote">取数 ' + new Date(S.preTs).toTimeString().slice(0, 5) +
          ' · 阶段按最新公告归位，越靠前离发行越近；点「在途筛选」只看某一阶段。</div>' : "");
    }
    var list = preRows();
    var lim = S.preLim || PRE_BATCH;
    var h = [];
    if (S.preCache) {
      var cd = S.preTs ? new Date(S.preTs) : null;
      var ctxt = cd ? (cd.getMonth() + 1) + "-" + cd.getDate() + " " + cd.toTimeString().slice(0, 5) : "未知时间";
      h.push('<div class="cb-hint bad" style="margin:0 4px 8px">离线快照 · 抓取于 ' + ctxt +
        '：下面是上次成功抓到的在途清单，行情已过期，只作参照。纯浏览器直开会被跨域拦（集思录接口不带跨域头），装 APK / 桌面 EXE 才能实时刷新。</div>');
    }
    if (!list.length) {
      h.push('<div class="cb-empty">' + (S.watchOnly
        ? '关注里还没有在途项目。点行右侧的 ☆ 加关注，之后这里只显示你盯的。'
        : '当前阶段下没有项目。换成「全部在途」看看，共 ' + all.length + ' 个。') + '</div>');
    } else {
      if (!(cnt.apply)) {
        /* v1.60.565：空状态点名「最靠前的那只」+ 它停在哪个阶段，避免被读成没抓到数据 */
        var near = all.filter(function (r) { return preStage(r) !== "listed"; })
          .sort(function (a, b) { return preStageRank(preStage(a)) - preStageRank(preStage(b)); })[0];
        h.push('<div class="cb-empty">当前没有已公告申购日的可转债（在途 ' + all.length + ' 个里，最靠前的是' +
          (near ? "「" + esc(near.bond || near.stock || "") + "」停在「" + esc(preStageTx(preStage(near))) + "」" : "「同意注册」") +
          '）。等公告申购日一出来，这里会变成 T-N 倒计时并给出一手收益。</div>');
      }
      if (S.preStale) h.push('<div class="cb-foot" style="padding:0 4px 6px">另有 ' + S.preStale + ' 个项目超过 24 个月没有新进展（长期挂起），已折叠不占列表。</div>');
      var allMed = (S.baseAll && isFinite(S.baseAll.med)) ? S.baseAll.med : null;
      h.push('<div class="cb-note">预估价口径：' +
        (allMed == null ? "先点「刷新待发行」或上方「重新抓取」拿到基准溢价"
          : "近 90 天全样本中位溢价 " + allMed.toFixed(1) + "%（n=" + ((S.baseAll && S.baseAll.arr) ? S.baseAll.arr.length : S.sample || 0) + "）") +
        '。上市价 = 平价 ×（1+溢价），溢价中枢按真实回测自动选口径（' + basisLabel() + '），区间取样本 P10–P90。' +
        (S.bt && isFinite(S.bt.maeAll) ? "真实样本 leave-one-out：" + S.bt.n + " 只，全样本 " + S.bt.maeAll.toFixed(1) +
          " / 评级桶 " + S.bt.maeBucket.toFixed(1) + " / 规模档 " + S.bt.maeBand.toFixed(1) + "（误差按价格算）。" : "") +
        '发行规模只近似流通盘：大股东配售锁定、网上实际流通量、题材热度与当日情绪都拿不到，模型不含这些因子，<4 亿的券会标「小盘·易炒」提示实际首日可能高于中枢。转股价发行前可能调整，估出来只当量级。</div>');
      list.slice(0, lim).forEach(function (r) {
        var st = preStage(r), stx = preStageTx(st);
        var par = (r.cv > 0 && r.px > 0) ? 100 * r.px / r.cv : null;
        var bs = (par != null) ? cbBasis(r) : null;
        var est = (bs && isFinite(bs.prem)) ? par * (1 + bs.prem / 100) : null;
        var lowP = (bs && bs.q10 != null) ? par * (1 + bs.q10 / 100) : null;
        var highP = (bs && bs.q90 != null) ? par * (1 + bs.q90 / 100) : null;
        var gain = (est != null && isFinite(est)) ? (est - 100) * 10 : null;
        var be = par != null ? (100 / par - 1) * 100 : null;                       // 保本所需溢价
        var arr = bs ? bs.arr : null;
        var bp = (be != null && arr && arr.length) ? arr.filter(function (x) { return x < be; }).length / arr.length : null;
        var small = isFinite(r.amount) && r.amount < 4;
        var dd = "";
        if (r.apply) {
          var dn = Math.round((new Date(r.apply + "T00:00:00") - new Date(ymd() + "T00:00:00")) / 86400000);
          dd = "申购 " + r.apply.slice(5) + (dn >= 0 && dn <= 14 ? " · T-" + dn : "");
        } else dd = "公告 " + (r.progressDt ? r.progressDt.slice(5) : "—");
        h.push('<div class="cb-row cb-pre-row s-' + st + '">' +
          '<div class="cb-h"><b>' + esc(r.bond || r.stock) + "</b>" +
          (r.bond ? "" : '<i class="cb-tag newb" title="这里是可转债申购，不是新股；卡头为发行主体（正股）名称，转债简称上市前才定">正股 · 转债待发</i>') +
          '<i class="cb-stage st-' + st + '">' + esc(stx) + "</i>" +
          (r.rating && r.rating !== "未定" ? '<i class="cb-rate">' + esc(r.rating) + "</i>" : "") +
          (small ? '<i class="cb-tag small" title="发行规模 <4 亿，散户可流通盘小，首日溢价常高于模型">小盘·易炒</i>' : "") +
          "<small>" + esc(dd) + (r.code ? " · " + esc(r.code) : "") +
          ((r.bond && r.stock && r.bond !== r.stock) ? " · 正股 " + esc(r.stock) : "") + "</small>" +
          '<button class="cb-star' + (watchHas(r) ? " on" : "") + '" data-cbwatch="' + esc(wkey(r)) + '" aria-label="' +
          (watchHas(r) ? "取消关注" : "加关注") + '">' + (watchHas(r) ? "★" : "☆") + "</button></div>" +
          '<div class="cb-kv">' +
          "<div><u>发行规模</u><b>" + (r.amount ? r.amount.toFixed(2) + " 亿" : "—") + "</b></div>" +
          "<div><u>转股价</u><b>" + (r.cv ? r.cv.toFixed(2) : "—") + "</b></div>" +
          "<div><u>正股现价</u><b>" + (r.px ? r.px.toFixed(2) : "—") + "</b></div>" +
          "<div><u>平价（转股价值）</u><b>" + (par != null ? par.toFixed(2) : "—") + "</b></div>" +
          "</div>" +
          '<div class="cb-estb est-band"><div class="eb-main"><u>预估上市价（中枢）</u><b class="hot">' +
          (est != null && isFinite(est) ? est.toFixed(2) : "—") + "</b>" +
          (lowP != null && highP != null && isFinite(lowP) && isFinite(highP) ? '<small class="rng">区间 ' + lowP.toFixed(2) + "–" + highP.toFixed(2) + "</small>" : "") + "</div>" +
          '<div class="eb-side"><div><u>一手收益</u><b class="hot">' + (gain != null && isFinite(gain) ? (gain > 0 ? "+" : "") + gain.toFixed(0) + " 元" : "—") + "</b></div>" +
          "<div><u>破发概率</u><b" + (bp != null && bp >= 0.3 ? ' class="warn"' : "") + ">" + (bp != null ? (bp * 100).toFixed(0) + "%" : "—") + "</b></div></div></div>" +
          (bs ? '<div class="cb-foot">中枢取' + esc(bs.label) + " " + bs.prem.toFixed(1) + "%，区间为 P10–P90；" +
            (bs.bandLabel ? "同规模档「" + esc(bs.bandLabel) + "」" + bs.band.n + " 只中位 " + bs.band.med.toFixed(1) + "%" : "同规模档不足 3 只") +
            (bs.rateBucket ? "，评级桶「" + esc(r.rating || "") + "」" + bs.rateBucket.n + " 只中位 " + bs.rateBucket.med.toFixed(1) + "%" : "") +
            "，参照值只作对照。</div>" : "") + "</div>");
      });
    }
    box.innerHTML = h.join("");
    Array.prototype.forEach.call(box.querySelectorAll("[data-cbwatch]"), function (b) {
      b.onclick = function (ev) {
        if (ev && ev.stopPropagation) ev.stopPropagation();
        var k = b.getAttribute("data-cbwatch");
        if (!k) return;
        if (S.watch[k]) delete S.watch[k]; else S.watch[k] = k;
        watchSave(); paintPre(); paintWatchCount();
      };
    });
    var al = $("cbAlert"); if (al) al.innerHTML = alertHtml();
    setBadges();
    paintWatchCount();
    notifyWatch();
    var more = $("cbPreMore");
    if (more) {
      more.innerHTML = list.length > lim
        ? '<button class="cb-run" id="cbPreMoreBtn">再看 ' + Math.min(PRE_BATCH, list.length - lim) + ' 个（已显示 ' + lim + "/" + list.length + "）</button>"
        : (list.length ? '<button class="cb-run" id="cbPreMoreBtn" disabled>已显示全部 ' + list.length + " 个</button>" : "");
      var mb = $("cbPreMoreBtn");
      if (mb && list.length > lim) mb.onclick = function () { S.preLim = lim + PRE_BATCH; paintPre(); };
    }
  }
  function paintPre() { try { preHtml(); } catch (e) { window.__preErr = String((e && e.stack) || e); } }

  function rateHit(r) {
    if (S.rate === "all") return true;
    var rr = String(r.rate || "");
    if (S.rate === "A") return rr === "A" || rr === "A+" || rr === "其他";
    return rr === S.rate;
  }

  function hint(t, bad) { var el = $("cbHint"); if (el) { el.textContent = t || ""; el.className = "cb-hint" + (bad ? " bad" : ""); } }

  function save() {
    try { localStorage.setItem(STORE, JSON.stringify({ ts: S.ts, base: S.base, baseAll: S.baseAll, sample: S.sample,
      rows: S.rows.map(function (r) { var o = {}; for (var k in r) if (k !== "grade") o[k] = r[k]; return o; }) })); } catch (e) {}
  }
  function load() {
    try {
      var o = JSON.parse(localStorage.getItem(STORE) || "null");
      if (!o || !o.rows || !o.rows.length) return false;
      S.rows = o.rows; S.base = o.base || {}; S.baseAll = o.baseAll || null; S.sample = o.sample || 0; S.ts = o.ts || 0;
      preLoad(); watchLoad();
      return true;
    } catch (e) { return false; }
  }

  /* ---------------- 首日快照（v1.60.553） ----------------
     文章算的是「上市首日」的价：用申购时的平价配一个首日溢价。页面以前的基准溢价是拿今天
     的价和今天的平价算的，正股一涨，溢价就被压，基准跟着变——这不是文章口径，也不是稳定基准。
     这里对每只已上市样本取「上市日当天」的转债收盘与正股收盘，还原首日平价与首日溢价。
     首日数据永不变化，所以按代码缓存、不设过期；一天最多补几只，避免一进页面打几十个请求。 */
  function fdLoad() {
    try {
      var o = JSON.parse(localStorage.getItem(FKEY) || "null");
      var d = (o && o.d && typeof o.d === "object" && !Array.isArray(o.d)) ? o.d : {};
      S.fd = d;
    } catch (e) { S.fd = {}; }
  }
  function fdSave() { try { localStorage.setItem(FKEY, JSON.stringify({ v: 1, d: S.fd })); } catch (e) {} }
  /* 东财 secid：沪市股票与 11x 转债是 1.，深市 0/3 与 12x 转债是 0.，北交所也用 0. */
  function emSecid(code) {
    var c = String(code || "").replace(/\D/g, "");
    if (!c) return "";
    if (c.indexOf("11") === 0) return "1." + c;
    if (c.indexOf("12") === 0) return "0." + c;
    if (c.charAt(0) === "6" || c.charAt(0) === "9" || c.charAt(0) === "5") return "1." + c;
    return "0." + c;
  }
  /* 首日快照的取数兜底：东财 push2his 不带跨域头，纯浏览器里 fetch 会被拦、但支持 cb= JSONP，
     所以先走 textGet（APK 原生桥 / 桌面 __winFetch / 浏览器 fetch），失败再走 script 注入。 */
  function klineJsonp(url) {
    return new Promise(function (resolve, reject) {
      var name = "__CBKP" + (++SEQ) + "_" + Date.now();
      var slot = name + "_v";
      var el = document.createElement("script"), done = false;
      var tm = setTimeout(function () { fin(new Error("首日快照超时")); }, 15000);
      /* 远端是 name({...}) 的形态，所以必须先把回调函数挂上去，不能只等 onload 去读变量 */
      window[name] = function (v) { window[slot] = v; };
      function clean() {
        try { if (el.parentNode) el.parentNode.removeChild(el); } catch (e) {}
        try { delete window[name]; delete window[slot]; } catch (e) {}
      }
      function fin(err) {
        if (done) return;
        done = true; clearTimeout(tm);
        var v = window[slot];
        clean();
        if (err) return reject(err);
        if (!v) return reject(new Error("空响应（首日快照）"));
        resolve(v);
      }
      el.onload = function () { fin(null); };
      el.onerror = function () { fin(new Error("网络错误（首日快照）")); };
      el.src = url + "&cb=" + name;
      document.head.appendChild(el);
    });
  }
  function klineRaw(code, date, tries) {
    var d8 = String(date || "").replace(/-/g, "");
    var sym = emSecid(code);
    if (!sym || d8.length !== 8) return Promise.resolve(null);
    var u = KL + "?secid=" + sym + "&ut=fa5fd1943c7b386f172d6893dbfba10b&fields1=f1,f2,f3,f4,f5,f6" +
      "&fields2=f51,f52,f53,f54,f55,f56&klt=101&fqt=0&beg=" + d8 + "&end=" + d8;
    var n = tries == null ? 2 : tries;
    return textGet(u).catch(function () { return klineJsonp(u); }).then(function (t) {
      var d = parseAny(t), kl = (d && d.data && d.data.klines) || [];
      if (!kl.length) return null;
      var f = String(kl[0]).split(",");
      var close = +f[2];
      return close > 0 ? { date: f[0], close: close } : null;
    }).catch(function () {
      if (n <= 0) return null;
      return new Promise(function (res) { setTimeout(res, 700 + Math.random() * 600); }).then(function () { return klineRaw(code, date, n - 1); });
    });
  }
  function klineDay(code, date) { return klineRaw(code, date, 3); }
  function fdOne(x) {
    return Promise.all([klineDay(x.code, x.ld), klineDay(x.stockCode, x.ld)]).then(function (a) {
      var cb = a[0], st = a[1];
      if (!cb || !st || !(cb.close > 0) || !(st.close > 0) || !(x.tp > 0)) return null;
      var par1 = 100 * x.tp / st.close;                 // 首日平价 = 100 × 转股价 ÷ 首日正股收盘
      var prem = (cb.close / par1 - 1) * 100;           // 首日溢价 = 首日转债收盘 ÷ 首日平价 − 1
      if (!isFinite(par1) || !isFinite(prem) || prem < -60 || prem > 300) return null;
      return { ld: x.ld, par1: par1, px1: cb.close, st1: st.close, prem: prem, ts: Date.now() };
    });
  }
  function fdRun(quiet) {
    if (S.fdBusy || !S.raw) return Promise.resolve(false);
    fdLoad();
    var today = ymd(), need = [], seen = {};
    S.raw.forEach(function (r) {
      var lp = String(r.LISTING_DATE || "").slice(0, 10);
      if (!lp || lp > today) return;
      if ((new Date(today) - new Date(lp)) / 86400000 > BASE_DAYS) return;
      var code = String(r.SECURITY_CODE || ""), tp = +r.INITIAL_TRANSFER_PRICE;
      if (!code || !(tp > 0) || !r.CONVERT_STOCK_CODE || seen[code]) return;
      var c = S.fd[code];
      if (c && c.ld === lp && isFinite(c.par1) && isFinite(c.prem)) return;
      seen[code] = 1;
      need.push({ code: code, stockCode: String(r.CONVERT_STOCK_CODE), ld: lp, tp: tp });
    });
    if (!need.length) { if (!quiet) hint("首日快照已齐（" + Object.keys(S.fd).length + " 只），不用再取。"); return Promise.resolve(false); }
    S.fdBusy = true;
    var batch = need.slice(0, 24), got = 0, miss = 0, i = 0;
    if (!quiet) hint("正在取 " + batch.length + " 只已上市券的首日快照（上市日收盘 + 正股收盘）…");
    function worker() {
      if (i >= batch.length) return Promise.resolve();
      var x = batch[i++];
      return fdOne(x).then(function (v) {
        if (v) { S.fd[x.code] = v; got++; } else { miss++; missList.push(x); }
        return worker();
      });
    }
    var ws = [], missList = [];
    for (var w = 0; w < 3; w++) ws.push(worker());
    /* 第一轮漏掉的（东财并发下常给 501/断连）串行再补一次，间隔抖动，别把接口打死 */
    function retryWorker() {
      if (!missList.length) return Promise.resolve();
      var x = missList.shift();
      return new Promise(function (res) { setTimeout(res, 300 + Math.random() * 500); })
        .then(function () { return fdOne(x); })
        .then(function (v) {
          if (v) { S.fd[x.code] = v; got++; miss--; return retryWorker(); }
          return retryWorker();
        });
    }
    return Promise.all(ws).then(function () { return retryWorker(); }).then(function () {
      S.fdBusy = false; S.fdMiss = miss;
      if (got) fdSave();
      if (got && S.raw) {
        S.rows = build(S.raw, S.quotes);
        S.ts = Date.now(); save(); paint(); basisTxRefresh();
        if (!quiet) hint("首日快照补齐 " + got + " 只" + (miss ? "，" + miss + " 只没取到（停牌或代码对不上）" : "") +
          "；基准改成「首日平价 → 首日溢价」，共 " + S.fdN + "/" + S.sample + " 只用上首日口径。");
      } else if (!quiet) hint("首日快照没取到（" + miss + " 只全失败，多半是接口临时不给数据），基准继续用今日溢价代理。", true);
      return got > 0;
    }).catch(function (e) {
      S.fdBusy = false;
      if (!quiet) hint("首日快照取数出错：" + ((e && e.message) || e), true);
      return false;
    });
  }

  function run(silent) {
    if (S.busy) return Promise.resolve();
    S.busy = true;
    var btn = $("cbRun");
    if (btn) { btn.disabled = true; btn.textContent = "取数中…"; }
    if (!silent) hint("正在拉东财可转债清单（最近上市日倒序 2 页）…");
    S.err = "";
    return emAll(2).then(function (raw) {
      var needStock = [], needBond = [];
      raw.slice(0, 160).forEach(function (r) {
        var lp = String(r.LISTING_DATE || "").slice(0, 10);
        var today = ymd();
        var fresh = lp && lp <= today ? (new Date(today) - new Date(lp)) / 86400000 <= BASE_DAYS : true;
        if (!fresh) return;
        if (r.CONVERT_STOCK_CODE) needStock.push(prefix(r.CONVERT_STOCK_CODE, r.TRADE_MARKET));
        if (r.SECUCODE) needBond.push(secSym(r.SECUCODE, r.SECURITY_CODE));
      });
      hint("正在取 " + needStock.length + " 只正股与 " + needBond.length + " 只已上市转债的实时价…");
      return qtAll(needStock.concat(needBond)).then(function (q) {
        S.raw = raw; S.quotes = q; fdLoad();          // 首日快照读缓存，命中就先按首日口径算
        return build(raw, q);
      });
    }).then(function (rowsOut) {
      S.rows = rowsOut; S.ts = Date.now(); S.busy = false;
      if (btn) { btn.disabled = false; btn.textContent = "重新抓取"; }
      var ok = rowsOut.filter(function (r) { return isFinite(r.est); }).length;
      hint("已拉取 " + rowsOut.length + " 只待上市；" + ok + " 只算出预估价；基准溢价取自近 " + BASE_DAYS + " 天 " + S.sample + " 只已上市转债。");
      save(); paint();
      basisTxRefresh();
      fdRun(true).catch(function () { return false; });   // 首日快照缺的，后台补，补完自会重画
      if (!S.preBusy) preRun(true);   // 基准溢价更新了，待发行的预估也跟着重算
    }).catch(function (e) {
      S.busy = false; S.err = e && e.message ? e.message : String(e);
      if (btn) { btn.disabled = false; btn.textContent = "重试"; }
      /* 一点数据都没有的时候，别只丢一行灰字提示——直接把失败原因画成卡片，别让人对着空白猜 */
      if (!S.rows.length && !(S.listed || []).length) { fail(e); return; }
      hint("抓取失败：" + S.err + "（下面是上次存下来的数据）", true);
      paint();
    });
  }

  /* v1.60.555：转债页里的子页；v1.60.560 加第三页「港美股」 */
  function switchTab(k) {
    k = (k === "ipo" || k === "gp") ? k : "debt";
    var d = $("cbPaneDebt"), i = $("cbPaneIpo"), g = $("cbPaneGp");
    if (d) d.style.display = (k === "debt") ? "block" : "none";
    if (i) i.style.display = (k === "ipo") ? "block" : "none";
    if (g) g.style.display = (k === "gp") ? "block" : "none";
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-cbtab]"), function (x) {
      x.className = "cb-tab" + (x.getAttribute("data-cbtab") === k ? " on" : "");
    });
    try { localStorage.setItem("chan_cb_tab555", k); } catch (e) {}
    if (k === "ipo" && window.IPO) { try { window.IPO.enter(); } catch (e2) {} }
    if (k === "gp" && window.GIPO) { try { window.GIPO.enter(); } catch (e3) {} }
    /* v1.60.564：汇总改成卡片后，切回复债页要补一次重绘——面板晚于首次 paint 建好时，
       统计卡会留在空壳里（汇总区空白），重绘代价很轻。 */
    if (k === "debt") { try { paint(); } catch (e4) {} try { paintPre(); } catch (e5) {} }
  }
  function tabRestore() {
    var k = "debt";
    try { k = localStorage.getItem("chan_cb_tab555") || "debt"; } catch (e) {}
    switchTab(k);
    return k;
  }

  function bind() {
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-cbtab]"), function (c) {
      c.onclick = function () { switchTab(c.getAttribute("data-cbtab")); };
    });
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-cbwin]"), function (c) {
      c.onclick = function () { S.win = +c.getAttribute("data-cbwin"); markChips(); paint(); };
    });
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-cbsort]"), function (c) {
      c.onclick = function () { S.sort = c.getAttribute("data-cbsort"); markChips(); paint(); try { localStorage.setItem(SORTKEY, S.sort); } catch (e) {} };
    });
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-cbrate]"), function (c) {
      c.onclick = function () { S.rate = c.getAttribute("data-cbrate"); markChips(); paint(); };
    });
    var b = $("cbRun"); if (b) b.onclick = function () { run(false); };
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-cbstage]"), function (c) {
      c.onclick = function () { S.preStage = c.getAttribute("data-cbstage"); S.preLim = PRE_BATCH; markChips(); paintPre(); };
    });
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-cbpre]"), function (c) {
      c.onclick = function () { S.preSort = c.getAttribute("data-cbpre"); markChips(); paintPre(); };
    });
    var pb = $("cbPreRun"); if (pb) pb.onclick = function () { preRun(false); };
    var wc = document.querySelector("#viewCb [data-cbwatchonly]");
    if (wc) wc.onclick = function () {
      S.watchOnly = !S.watchOnly; S.preLim = PRE_BATCH;
      paintWatchCount(); paintPre();
    };
  }
  function markChips() {    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-cbwin]"), function (c) {
      c.className = "cb-chip" + (+c.getAttribute("data-cbwin") === S.win ? " on" : "");
    });
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-cbrate]"), function (c) {
      c.className = "cb-chip" + (c.getAttribute("data-cbrate") === S.rate ? " on" : "");
    });
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-cbsort]"), function (c) {
      c.className = "cb-chip cb-sort" + (c.getAttribute("data-cbsort") === S.sort ? " on" : "");
    });
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-cbstage]"), function (c) {
      c.className = "cb-chip" + (c.getAttribute("data-cbstage") === (S.preStage || "all") ? " on" : "");
    });
    Array.prototype.forEach.call(document.querySelectorAll("#viewCb [data-cbpre]"), function (c) {
      c.className = "cb-chip" + (c.getAttribute("data-cbpre") === (S.preSort || "prog") ? " on" : "");
    });
  }

  function fail(e) {
    var host = $("viewCb");
    var msg = String((e && e.message) || e || "未知错误");
    if (!host) return;
    try {
      host.innerHTML = '<div class="card"><h2>可转债 · 没加载出来</h2>' +
        '<div class="cb-fail">原因：' + esc(msg) + '</div>' +
        '<div class="cb-foot">点下面的按钮可以再来一次；如果一直失败，多半是接口临时不可用或当前没网，本页不缓存假数据。</div>' +
        '<button class="cb-run" id="cbRetry">重新加载</button></div>';
      var b = $("cbRetry");
      if (b) b.onclick = function () { S.inited = false; try { enter(); } catch (e2) { fail(e2); } };
      host.style.display = "block";
    } catch (e3) {}
  }

  function mount() {
    var host = $("viewCb"); if (!host) return false;
    css();
    if (!S.inited) { host.innerHTML = body(); S.inited = true; bind(); try { tabRestore(); } catch (e) {} }
    try { var st = localStorage.getItem(SORTKEY); if (st === "day" || st === "space") S.sort = st; } catch (e) {}
    watchLoad();                       // 关注是本地的，与有没有行情缓存无关
    if (load()) { markChips(); paint(); if (!S.ts) hint("读到本地缓存，可点「重新抓取」更新。"); }
    else { markChips(); paintWatchCount(); }
    return true;
  }
  function enter() {
    try {
      if (!mount()) return;
      fdLoad();
      if (!S.cacheLoaded) { S.cacheLoaded = true; preLoad(); watchLoad(); }   // 待发行与关注单独落盘，别等主卡缓存才恢复
      if (S.pre.length) { paintWatchCount(); paintPre(); }                    // 缓存里的行先画出来，别等主卡抓完
      var first = !S.rows.length && !S.busy;
      if (first) run(true);
      if (!S.pre.length && !S.preBusy) preLoad();                     // 主卡缓存里没有待发行时，单独把待发行缓存捞回来
      if (!S.pre.length && !S.preBusy) preRun(true);
      else if (S.preCache && !S.preBusy && (!S.preTs || Date.now() - S.preTs > 43200000)) preRun(true);   // 缓存超 12 小时就后台悄悄试一次
      if (S.raw && !S.fdBusy && Object.keys(S.fd).length < S.sample) fdRun(true).catch(function () { return false; });   // 老缓存没首日快照时补一次
    } catch (e) { fail(e); }
  }

  function bindEntry() {
    /* 底栏 [data-view="cb"] 与更多页 [data-sub="cb"] 的 onclick 由 app.js 在启动时就绑死了，
       外面再怎么包 window.showView 都拦不到；所以额外挂一层自己的监听，点完再补一次 enter()。 */
    try {
      Array.prototype.forEach.call(document.querySelectorAll('[data-view="cb"],[data-sub="cb"]'), function (b) {
        if (b.__cbEntryBound) return;
        b.__cbEntryBound = 1;
        b.addEventListener("click", function () {
          setTimeout(function () { try { enter(); } catch (e) { fail(e); } }, 0);
        }, false);
      });
    } catch (e) {}
  }

  function hook() {
    /* app.js 在 showView 末尾会调 __cbOnView —— 这是主通路，底栏、更多页入口、代码调用都能覆盖 */
    window.__cbOnView = function (v) { if (v === "cb") enter(); };
    if (!window.__cbHooked) {
      var old = window.showView;
      if (typeof old === "function") {
        window.__cbHooked = true;
        var wrapped = function (v) { old(v); try { if (v === "cb") enter(); } catch (e) { fail(e); } };
        window.showView = wrapped; window.__showView = wrapped;
      }
    }
    bindEntry();
    if (document.body) {
      try {
        var mo = new MutationObserver(function () { bindEntry(); });
        mo.observe(document.body, { childList: true, subtree: true });
      } catch (e) {}
    }
  }

  window.CB = {
    version: V,
    enter: enter,
    run: function () { return run(false); },
    state: function () { return S; },
    rows: rows,
    gradeOf: gradeOf,
    rateKey: rateKey,
    preStage: preStage,
    preRows: preRows,
    watchHas: watchHas,
    watchCount: watchCount,
    watchAlerts: watchAlerts,
    wkey: wkey,
    notifyWatch: notifyWatch,
    notifyTargets: notifyTargets,
    hasNativeNotify: hasNativeNotify,
    paint: paint,
    paintPre: paintPre,
    switchTab: switchTab,
    median: median,
    formulaPar: par,
    fdRun: fdRun,
    fdState: function () { return S.fd; }
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", hook);
  else hook();
})();


