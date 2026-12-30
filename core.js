/* ===== v1.60.621 核心结论层（CORE）=====
   要解决的事：五个模块（复盘 / 选股 / 战法 / 股评 / 分析）算出来的结果，全是表格、口径、结构位，
   看得懂的人不需要，看不懂的人看不下去。所以每个模块的结果区顶部加一张「核心结论」：
   一句人话 + 最多三条要点，剩下的详细表格一行不删，用「简略 / 详细」切换。

   三条硬约束（都是踩过的坑）：
   1) 只用已有数据推：记录状态（进买区 / 低于买区 / 破止损 / 距买区）+ 跟进结算（胜/负/平/期望R）。
      不新取数、不猜行情、不给"必涨"这类结论。
   2) 详细结果一律保留在原 DOM（.coredetail 里），简略模式只是 CSS 隐藏，不销毁、不重算。
      所以来回切不会丢滚动位置、不会丢已展开的记录。
   3) 样本不够就说不够：已分胜负 < 3 条不判"灵不灵"，只报事实。 */
(function (root) {
  "use strict";

  var VER = "1.60.701";
  var KEY = "chan_core621";
  var MODES = ["brief", "full"];

  function cNum(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function cesc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;")
      .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function cFmt(v, d) {
    var n = Number(v);
    if (!isFinite(n)) return "—";
    return n.toFixed(d == null ? 2 : d);
  }
  function cSign(v, d) {
    var n = Number(v);
    if (!isFinite(n)) return "—";
    return (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toFixed(d == null ? 2 : d);
  }

  /* 现价相对买区的档位（review.js 里叫 rvScanStat，这里只做文案，不重算档位） */
  var ST_TX = { stop: "已破止损", low: "跌到买区下方", "in": "已在买区", far: "还在买区上方", "": "位置不明" };

  /* ---------------- 纯函数：给一组模块数据，出一句话结论 ----------------
     o = {
       mod:   "分析",
       n:     记录条数,
       st:    {in, low, stop, far, na},      // 现价档位计数
       top:   {code,name,price,lo,hi,stk,px},// 最该看的一只（离买区最近且没破止损）
       risk:  {code,name,price,stop,gap},    // 离止损最近的一只（gap 为剩余百分比，负=已破）
       trk:   {n,touched,win,loss,flat,settled,winRate,avgR,avgT5}  // 跟进聚合，可为 null
     }
     返回 {tone, head, pts[], sub, facts{}}
     tone: good(还行) / mid(中性) / bad(偏弱) / idle(没数据) */
  function briefOf(o) {
    o = o || {};
    var mod = String(o.mod || "");
    var n = cNum(o.n);
    var st = o.st || {};
    var sIn = cNum(st["in"]), sLow = cNum(st.low), sStop = cNum(st.stop), sFar = cNum(st.far);
    var t = o.trk || null;
    var win = t ? cNum(t.win) : 0, loss = t ? cNum(t.loss) : 0, flat = t ? cNum(t.flat) : 0;
    var sep = t ? (t.settled != null ? cNum(t.settled) : win + loss) : 0;
    var winRate = (t && t.winRate != null) ? Number(t.winRate) : null;
    var histN = cNum(o.histN);
    var facts = { mod: mod, n: n, sep: sep, winRate: winRate, sIn: sIn, sLow: sLow, sStop: sStop, sFar: sFar, histN: histN };

    if (!n) {
      if (histN > 0) {
        return {
          tone: "idle",
          head: "当前时间窗里没有记录，历史 " + histN + " 条还在",
          pts: [],
          sub: "点上面的时间窗胶囊（今天 → 近 7 天 → 不限时间）就能翻到历史；记录没删，只是被筛掉了。",
          facts: facts
        };
      }
      return {
        tone: "idle",
        head: "这个模块还没有记录",
        pts: [],
        sub: "跑一次筛选就有记录；想先看历史，点上面的「全部记录」。",
        facts: facts
      };
    }

    /* 一、现状：只用计数，不做推测 */
    var now;
    if (n === 1) {
      now = sStop ? "这 1 只已经跌破止损" : sIn ? "这 1 只已经回到买区" :
        sLow ? "这 1 只跌到买区下方" : sFar ? "这 1 只还在买区上方" : "这 1 只还在观察中";
    }
    else if (sStop >= n) now = n + " 只全部跌破止损";
    else if (sStop > 0) now = n + " 只里有 " + sStop + " 只跌破止损";
    else if (sIn >= n) now = n + " 只都回到了买区";
    else if (sIn > 0) now = n + " 只里有 " + sIn + " 只回到买区";
    else if (sLow >= n) now = n + " 只都跌到买区下方";
    else if (sLow > 0) now = n + " 只里有 " + sLow + " 只跌到买区下方";
    else if (sFar >= n) now = n + " 只都还在买区上方";
    else now = n + " 只都在观察中";

    /* 二、判断：只有「已分胜负 >= 3」才敢下结论，否则只说事实 */
    var verdict = "", tone = "mid";
    var nWatch = t ? cNum(t.watch) : 0;
    if (nWatch >= n) {
      /* 整批都是观望记录：这类只看「有没有进观察区」，永远不进胜率 */
      verdict = "这批是观望记录，只看有没有进观察区，不计胜率";
    } else if (sep >= 3 && winRate != null) {
      if (winRate >= 0.6) { verdict = "回看 " + sep + " 只赢了 " + win + " 只，这批判断是灵的"; tone = "good"; }
      else if (winRate >= 0.4) { verdict = "回看 " + sep + " 只赢 " + win + " 输 " + loss + "，五五开"; tone = "mid"; }
      else { verdict = "回看 " + sep + " 只只赢 " + win + " 只，这批判断偏弱"; tone = "bad"; }
    } else if (sep > 0) {
      verdict = "回看样本才 " + sep + " 只，胜负还说明不了什么（要 3 只以上）";
    } else if (t && cNum(t.touched) > 0) {
      verdict = "还没到期，先看它怎么走";
    } else if (t && cNum(t.n) > 0) {
      /* 现价明明已经在买区里，就不能再说「价格没碰到买区」——那是自相矛盾 */
      verdict = (sIn > 0 || sLow > 0) ? "价格已经在买区附近，等它走完再判" : "价格还没碰到买区，先不动";
    } else {
      verdict = "还没回看后来的走势，切「详细」就能跑跟进";
    }
    /* 止损数是硬伤，压过胜率结论 */
    if (sStop >= 2 && sStop * 2 >= n) tone = "bad";
    if (sStop >= 1 && tone === "good") tone = "mid";

    var head = now + "，" + verdict;

    /* 三、要点：最该看 / 最危险 / 后来怎么走（最多三条，宁少不凑） */
    var pts = [];
    var top = o.top, risk = o.risk;
    if (top) {
      var band = (top.lo && top.hi && top.lo !== top.hi) ? (cFmt(top.lo) + "~" + cFmt(top.hi)) : (top.lo ? cFmt(top.lo) : (top.hi ? cFmt(top.hi) : "—"));
      var px = (top.price == null ? null : Number(top.price));
      pts.push("最该看 " + String(top.name || top.code || "") + (isFinite(px) ? (" " + cFmt(px)) : "") +
        "，买区 " + band + "，" + (ST_TX[String(top.stk || "")] || "位置不明"));
    }
    if (risk) {
      var g = Number(risk.gap);
      if (isFinite(g) && g < 0) {
        pts.push("最危险 " + String(risk.name || risk.code || "") + " 已破止损（现价 " + cFmt(risk.price) + " < " + cFmt(risk.stop) + "），别摊");
      } else if (isFinite(g)) {
        pts.push("最危险 " + String(risk.name || risk.code || "") + " 现价 " + cFmt(risk.price) + "，离止损只剩 " + cFmt(g, 1) + "%");
      }
    }
    if (t && cNum(t.n) > 0) {
      var tail = sep > 0 ? ("，" + win + " 赢 " + loss + " 亏 " + flat + " 平") : "";
      var ar = (t.avgR != null ? Number(t.avgR) : null);
      pts.push("后来怎么走：回看 " + cNum(t.n) + " 只" + tail +
        (ar != null && isFinite(ar) ? ("，期望 " + cSign(ar, 2) + "R") : "") +
        (sep > 0 && sep < 3 ? "（样本少，仅供参考）" : ""));
    }

    var sub;
    if (sep >= 3) sub = "按最近一次跟进的真实日线结算；破止损与止盈同日都触及时按先止损算，没破位要满 20 个交易日才判胜负。";
    else if (t && cNum(t.n) > 0) sub = "跟进结论要「已分胜负 ≥ 3 只」才有意义，现在只报事实不下判断。";
    else sub = "点「📈 跟进」会用记录日之后的真实日线回看一遍，再这里给胜率与期望。";

    /* 反哺权重：把「已降权」这件事摊在明面上，别让人以为这套结论还是全额可信 */
    var wl = (o.w || []).filter(function (x) { return x && Number(x.val) > 0 && Number(x.val) < 1; });
    if (wl.length) {
      var wtxt = wl.map(function (x) { return x.scope + "「" + x.key + "」降到 " + Math.round(Number(x.val) * 100) + "%"; }).join("、");
      sub = "已按反哺建议降权：" + wtxt + "（只影响提示优先级，不改判据、不改结构位）。" + sub;
      facts.w = wl.map(function (x) { return { scope: x.scope, key: x.key, val: Number(x.val) }; });
    }

    return { tone: tone, head: head, pts: pts, sub: sub, facts: facts };
  }

  /* ---------------- 卡片 DOM ---------------- */
  function cardHtml(mod, b) {
    b = b || briefOf({ mod: mod });
    var mode = modeNow();
    var seg = '<span class="cc-seg">' +
      '<i data-coremode="brief"' + (mode === "brief" ? ' class="on"' : "") + '>简略</i>' +
      '<i data-coremode="full"' + (mode === "full" ? ' class="on"' : "") + '>详细</i>' +
      '</span>';
    var pts = (b.pts || []).map(function (x) { return '<li>' + cesc(x) + '</li>'; }).join("");
    return '<div class="corecard cc-' + cesc(b.tone || "mid") + '" data-corecard="' + cesc(mod) + '">' +
      '<div class="cc-top"><span class="cc-tag">核心结论</span>' +
        '<span class="cc-mod">' + cesc(mod) + '</span>' + seg + '</div>' +
      '<div class="cc-head">' + cesc(b.head || "") + '</div>' +
      (pts ? '<ul class="cc-pts">' + pts + '</ul>' : "") +
      (b.sub ? '<div class="cc-sub">' + cesc(b.sub) + '</div>' : "") +
      '</div>';
  }

  /* ---------------- 模式开关（简略 / 详细） ---------------- */
  function modeNow() {
    var v = "";
    try { v = window.localStorage.getItem(KEY) || ""; } catch (e) { v = ""; }
    return MODES.indexOf(v) >= 0 ? v : "brief";      /* 默认简略：先给结论 */
  }
  function modeSet(v) {
    if (MODES.indexOf(v) < 0) return modeNow();
    try { window.localStorage.setItem(KEY, v); } catch (e) {}
    try { if (root.NATIVE && root.NATIVE.saveSetting) root.NATIVE.saveSetting(KEY, v); } catch (e2) {}
    applyAll();
    return v;
  }

  /* 把所有挂了 data-corehost 的容器的显示模式刷一遍；不动里面的 DOM，只切 class。
     scope 传元素时，如果这个元素自己就是宿主（review.js 传的就是记录区本身），
     必须一并处理——querySelectorAll 只查后代，不查自己，漏掉就会出现「点了简略但没生效」。 */
  function applyAll(scope) {
    var m = modeNow();
    var doc = scope || (typeof document !== "undefined" ? document : null);
    if (!doc || !doc.querySelectorAll) return m;
    var hosts = [];
    if (doc.nodeType === 1 && doc.getAttribute && doc.getAttribute("data-corehost") != null) hosts.push(doc);
    var list = doc.querySelectorAll("[data-corehost]");
    for (var k = 0; k < list.length; k++) hosts.push(list[k]);
    for (var i = 0; i < hosts.length; i++) {
      var h = hosts[i];
      if (m === "brief") h.classList.add("cc-brief"); else h.classList.remove("cc-brief");
      var segs = h.querySelectorAll("[data-coremode]");
      for (var j = 0; j < segs.length; j++) {
        var on = segs[j].getAttribute("data-coremode") === m;
        if (on) segs[j].classList.add("on"); else segs[j].classList.remove("on");
      }
    }
    return m;
  }

  /* 一个模块结果区的外壳：核心卡 + 原有的详细结果（原样保留） */
  function wrap(mod, detailHtml) {
    var b = briefOf(modData(mod));
    return cardHtml(mod, b) + '<div class="coredetail">' + String(detailHtml == null ? "" : detailHtml) + '</div>';
  }

  /* 由调用方注入的数据源（review.js 里覆写），默认空数据，保证 core.js 单独可跑 */
  var dataFn = null;
  function setDataProvider(fn) { dataFn = fn; }
  function modData(mod) { try { return dataFn ? (dataFn(mod) || {}) : { mod: mod }; } catch (e) { return { mod: mod }; } }

  /* 事件委托：全页点一次就够，不随模块重渲染重复绑定 */
  function init() {
    if (typeof document === "undefined" || init._done) return;
    init._done = true;
    document.addEventListener("click", function (e) {
      var el = e.target;
      while (el && el !== document.body) {
        var v = el.getAttribute && el.getAttribute("data-coremode");
        if (v) { e.preventDefault(); modeSet(v); return; }
        el = el.parentNode;
      }
    }, true);
    applyAll();
  }

  /* ================= v1.60.622：卡片级核心结论 =================
     上一版（621）把核心结论加在「记录区」顶部，位置错了：用户要看的是**上面那张个股分析卡**本身。
     这一版把同一个能力下沉到卡片内部：每张分析结论卡自带「简略 / 详细」，
     简略只留一句人话 + 几个关键价，详细是原来那一整张卡（一行不删、不重算、不重新取数）。

     与 621 的区别（别混）：
     - 621 = 记录区（rvLog*）的汇总结论，按模块算。要不要留是产品问题，这里不动它。
     - 622 = 单只个股卡的结论，按卡片算，**每张卡独立记忆**（点开这只不影响那只）。
     默认值仍存 chan_ccard622，用户点过某只就以那只为准。 */
  var CKEY = "chan_ccard622";
  var cmem = {};                                  /* key -> "brief"|"full"，本页内存，重渲染不丢 */

  function cardDefault() {
    try { var v = window.localStorage.getItem(CKEY) || ""; return MODES.indexOf(v) >= 0 ? v : "brief"; }
    catch (e) { return "brief"; }
  }
  function cardMode(key) {
    var v = cmem[String(key == null ? "" : key)];
    return MODES.indexOf(v) >= 0 ? v : cardDefault();
  }
  function cardSet(key, v) {
    if (MODES.indexOf(v) < 0) return;
    cmem[String(key == null ? "" : key)] = v;
    /* 只切这一张卡，不写全局默认：点开一只不该把满页都撑开 */
    var hosts = document.querySelectorAll('[data-ccx="1"]');
    for (var i = 0; i < hosts.length; i++) {
      if (String(hosts[i].getAttribute("data-ccxk")) !== String(key)) continue;
      if (v === "brief") hosts[i].classList.add("ccx-brief"); else hosts[i].classList.remove("ccx-brief");
      var segs = hosts[i].querySelectorAll("[data-ccx-mode]");
      for (var j = 0; j < segs.length; j++) {
        if (segs[j].getAttribute("data-ccx-mode") === v) segs[j].classList.add("on");
        else segs[j].classList.remove("on");
      }
    }
  }

  /* opt = {key, tag, head, pts[], detail, top, attrs}
     - head：一句话结论（必填，简略态就靠它）
     - pts ：关键数字，最多三条（买区/止损/止盈/仓位这类，能直接照着做的）
     - top ：卡片原有的标题行（名称、代码、现价），简略态也保留，否则不知道在说谁
     - detail：原来的整张卡内容，**原样拼在后面，不再包一层 div**
       为什么不再包：621 就是因为多包了一层 .coredetail，打断了 app.css 里
       `#rvLogAna > .rvlg` 这类直接子选择器，一次性打红 11 套几何测试。
       这里改用 `<i class="ccx-cut">` 当分割标记，靠 `~ *` 通用兄弟选择器隐藏后面的内容，
       不新增任何层级，卡片里的元素父子关系与原来完全一致。 */
  function cardHtml2(opt) {
    opt = opt || {};
    var key = String(opt.key == null ? "" : opt.key);
    var m = cardMode(key);
    var pts = (opt.pts || []).filter(function (x) { return x; }).slice(0, 3)
      .map(function (x) { return '<li>' + cesc(x) + '</li>'; }).join("");
    return '<div class="ccx' + (m === "brief" ? " ccx-brief" : "") + '" data-ccx="1" data-ccxk="' + cesc(key) + '"' +
        (opt.attrs ? " " + opt.attrs : "") + '>' +
      (opt.top || "") +
      '<div class="ccx-top"><span class="ccx-tag">' + cesc(opt.tag || "核心结论") + '</span>' +
        '<span class="ccx-seg">' +
          '<i data-ccx-mode="brief"' + (m === "brief" ? ' class="on"' : "") + '>简略</i>' +
          '<i data-ccx-mode="full"' + (m === "full" ? ' class="on"' : "") + '>详细</i>' +
        '</span></div>' +
      '<div class="ccx-head">' + cesc(opt.head || "") + '</div>' +
      (pts ? '<ul class="ccx-pts">' + pts + '</ul>' : "") +
      '<i class="ccx-cut"></i>' +
      String(opt.detail == null ? "" : opt.detail) +
      '</div>';
  }

  /* v1.60.623：把「已经生成好、自己带 ccx-keep 与开关」的卡同步到记忆里的模式。
     为什么不在生成时就写死 class：cards.js 是纯字符串拼接，拿不到当前模式；
     而且同一张卡在同一页可能被渲染多次（单级/联立/三层），必须按 key 各自的记忆走。 */
  function applyCards(root) {
    var doc = root || (typeof document !== "undefined" ? document : null);
    if (!doc || !doc.querySelectorAll) return 0;
    var list = doc.querySelectorAll('[data-ccx="1"]');
    var n = 0;
    for (var i = 0; i < list.length; i++) {
      var el = list[i];
      /* #result 是分析页外壳，它的简略/详细由 anaFold 管 details，不走卡内折叠 */
      if (el.id === "result") continue;
      var key = el.getAttribute("data-ccxk");
      if (key == null) continue;
      var m = cardMode(key);
      if (m === "brief") el.classList.add("ccx-brief"); else el.classList.remove("ccx-brief");
      var segs = el.querySelectorAll("[data-ccx-mode]");
      for (var j = 0; j < segs.length; j++) {
        if (segs[j].getAttribute("data-ccx-mode") === m) segs[j].classList.add("on");
        else segs[j].classList.remove("on");
      }
      n++;
    }
    /* v1.60.625：分析页 details 里的论证卡可能渲染后才补进来（子智能体 / 进化审计），
       每次批量同步顺带重打一遍隐藏标记，保证简略态不会漏出一两张。 */
    try {
      var dets = doc.querySelectorAll("details.analysis-detail");
      for (var q = 0; q < dets.length; q++) anaDetTag(dets[q]);
    } catch (e) {}
    return n;
  }

  function initCards() {
    if (typeof document === "undefined" || initCards._done) return;
    initCards._done = true;
    document.addEventListener("click", function (e) {
      var el = e.target;
      while (el && el !== document.body) {
        var v = el.getAttribute && el.getAttribute("data-ccx-mode");
        if (v) {
          e.preventDefault();
          var host = el;
          while (host && host !== document.body && !(host.getAttribute && host.getAttribute("data-ccxk") != null)) host = host.parentNode;
          cardSet(host && host.getAttribute ? host.getAttribute("data-ccxk") : "", v);
          return;
        }
        el = el.parentNode;
      }
    }, true);
    /* 卡片可能由任何模块随时拼进页面（分析页 / 复盘 / 选股 / 股评），
       没人会记得渲染后调 applyCards；这里盯 body 的新增节点，批量同步一次。
       只监听 childList，不监听 attributes —— 否则 applyCards 自己改 class 会自激。 */
    try {
      if (root.MutationObserver && document.body) {
        var pend = null;
        new root.MutationObserver(function(){
          if (pend) return;
          pend = setTimeout(function(){ pend = null; applyCards(); }, 60);
        }).observe(document.body, { childList: true, subtree: true });
      }
    } catch (e) {}
  }

  /* ---------------- v1.60.622：分析页（#result）的简略 / 详细 ----------------
     分析页本来就是「结论卡 + <details class="analysis-detail"> 详细分析」两段，
     所以这里不重排结构、不搬 DOM，只做一件事：控制那个 details 的 open。
     简略 = 只留结论卡（买卖点聚焦 + 操作结论），详细 = 展开结构/买卖点/背驰/执行计划/图表。
     之所以不重排：#result 下面有大量既有测试按 DOM 结构量尺寸，搬节点一定会连锁红。 */
  function anaFold(root, key) {
    root = root || (typeof document !== "undefined" ? document.getElementById("result") : null);
    if (!root || !root.querySelector) return null;
    key = String(key == null ? "ana" : key);
    root.setAttribute("data-ccx", "1");
    root.setAttribute("data-ccxk", key);
    var det = root.querySelector("details.analysis-detail");
    if (!det) return null;
    if (!root.querySelector(".anafold-bar")) {
      var bar = document.createElement("div");
      bar.className = "anafold-bar";
      bar.innerHTML = '<span class="ccx-tag">分析结论</span>' +
        '<span class="ccx-seg">' +
          '<i data-anafold="brief">简略</i><i data-anafold="full">详细</i>' +
        '</span>' +
        '<span class="anafold-hint">简略只留结论卡，详细展开结构 / 买卖点 / 背驰 / 执行计划 / 图表</span>';
      det.parentNode.insertBefore(bar, det);
      /* 开关要放在结果区最上面：结论卡本身也有几千像素，放中间等于让人往下翻才找得到 */
      if (root.firstChild && root.firstChild !== bar) root.insertBefore(bar, root.firstChild);
    }
    anaDetBar(det);
    anaSet(root, cardMode(key));
    try { applyCards(root); } catch (e) {}
    return root;
  }

  /* ---------------- v1.60.625：详细分析内部再分简略 / 详细 ----------------
     外层 anafold-bar 管的是 details 的 open（要不要展开这坨）；
     展开之后这坨本身还有上万像素的论证（区间套分解 / 各级结构 / 买卖点候选初判 / 背驰初判 /
     三张结构图 / 主智能体校验 / 进化审计），所以再给它一档：
     简略只留联立裁决（含均线共振、级别适配）、执行计划、四周期、T+0、短线打法，
     详细才把这些推演铺开。
     为什么不像 623 那样插 .ccx-cut 空标记：分析页的卡是十几段字符串拼出来的，
     历史上存在跨块未闭合的 div，插进去会被吞进卡里（本轮实测落进了「三层级别联立」卡内部，
     只隐藏到卡内两个小 div）。改成按卡标题打 data-anadet-hide，display:none 对深层同样有效。 */
  /* v1.60.626 白名单收紧（用户要求「言简意赅、通俗易懂的核心内容」）：
     - 去掉泛化的「级别联立」：「级别联立标记（日线）」那 40 字纯术语、且三条全是「待验证 / — / —」，
       没有任何可执行信息，属于过程状态位，移到详细。
     - 去掉「短线打法」：96 字只在说「打板/连板需日线数据」，是数据缺口提示，不是做法。
     保留的五块都能直接照着做：自动配级别（在哪一级做）/ 联立裁决（做什么、为什么）/
     执行计划（买哪、止损在哪）/ 四周期（各周期仓位与买区）/ T+0（怎么滚动做）。 */
  var DET_KEEP = /^(本次自动配级别|三层级别联立|两级级别联立|执行计划|四周期操作建议|T\+0)/;
  function detMode(key) {
    var v = cmem[String(key == null ? "" : key) + ":det"];
    return MODES.indexOf(v) >= 0 ? v : "brief";
  }
  function anaDetTag(det) {
    if (!det || !det.children) return 0;
    var n = 0, kept = [];
    for (var i = 0; i < det.children.length; i++) {
      var k = det.children[i];
      if (!k.tagName || k.tagName === "SUMMARY") continue;
      if (k.className && String(k.className).indexOf("anadet-bar") >= 0) continue;
      /* 只认卡（div.card）与 ccx 卡；其它零散 div 不动，避免误伤 */
      var isCard = k.classList && (k.classList.contains("card") || k.classList.contains("ccx"));
      if (!isCard) continue;
      var head = String(k.textContent || "").replace(/\s+/g, "");
      if (DET_KEEP.test(head)) { k.removeAttribute("data-anadet-hide"); kept.push(k); }
      else { k.setAttribute("data-anadet-hide", "1"); n++; }
    }
    /* 兜底：单级别那条渲染分支（没有多级别联立卡）白名单可能只命中一两张，
       简略态会空得没法看 —— 少于两张就把排在前面的两张放回来。 */
    if (kept.length < 2) {
      for (var j = 0; j < det.children.length && kept.length < 2; j++) {
        var c = det.children[j];
        if (!c.tagName || c.tagName === "SUMMARY") continue;
        if (c.className && String(c.className).indexOf("anadet-bar") >= 0) continue;
        if (!(c.classList && (c.classList.contains("card") || c.classList.contains("ccx")))) continue;
        if (c.hasAttribute("data-anadet-hide")) { c.removeAttribute("data-anadet-hide"); kept.push(c); n--; }
      }
    }
    return n;
  }
  /* 分析页的卡是十几段字符串拼的，历史上存在跨块未闭合的 div：「三层级别联立」那张卡
     实测吞进了两万多像素（各级结构 / 买卖点候选 / 背驰 / 图表都落在它内部）。
     所以保留下来的卡如果还是太长，就再裁一刀：只留前四个直接子块
     （标题、联立裁决、均线共振、级别适配），其余进「详细」。 */
  function anaDetTrim(det, brief) {
    if (!det || !det.children) return 0;
    var n = 0;
    for (var i = 0; i < det.children.length; i++) {
      var k = det.children[i];
      if (!k.children || k.tagName === "SUMMARY") continue;
      if (!brief) {
        for (var j = 0; j < k.children.length; j++) { if (k.children[j].removeAttribute) k.children[j].removeAttribute("data-anadet-sub"); }
        continue;
      }
      if (k.hasAttribute && k.hasAttribute("data-anadet-hide")) continue;
      var h = k.getBoundingClientRect ? k.getBoundingClientRect().height : 0;
      if (h > 2500 && k.children.length >= 6) {
        for (var q = 4; q < k.children.length; q++) { k.children[q].setAttribute("data-anadet-sub", "1"); n++; }
      }
    }
    return n;
  }
  function anaDetSet(det, m) {
    if (!det || !det.classList) return;
    if (m === "full") det.classList.remove("anadet-brief");
    else det.classList.add("anadet-brief");
    try { anaDetTag(det); } catch (e) {}
    try { anaDetTrim(det, m !== "full"); } catch (e) {}
    var segs = det.querySelectorAll("[data-anadet-mode]");
    for (var i = 0; i < segs.length; i++) {
      if (segs[i].getAttribute("data-anadet-mode") === m) segs[i].classList.add("on");
      else segs[i].classList.remove("on");
    }
    /* 图表卡在简略态是 display:none，容器量到 0；切回详细要补一次 resize，
       否则 echarts 画布还是 0 高（仓库里多图都挂了 ResizeObserver，但补一刀更保险）。 */
    if (m === "full") {
      var _w = (det.ownerDocument && det.ownerDocument.defaultView) || null;
      if (_w && _w.setTimeout) _w.setTimeout(function(){ try { _w.dispatchEvent(new _w.Event("resize")); } catch (e) {} }, 60);
    }
  }
  function anaDetBar(det) {
    if (!det || !det.querySelector || det.querySelector(".anadet-bar")) return;
    var bar = document.createElement("div");
    bar.className = "anadet-bar";
    bar.innerHTML = '<span class="ccx-tag">详细分析</span>' +
      '<span class="ccx-seg">' +
        '<i data-anadet-mode="brief">简略</i><i data-anadet-mode="full">详细</i>' +
      '</span>' +
      '<span class="anafold-hint">简略只留联立裁决与结构结论，详细再铺区间套分解 / 各级结构推导 / 图表 / 口径自检</span>';
    /* 插在 summary 之后：summary 是详情把手，开关条必须一展开就在最上面 */
    det.insertBefore(bar, det.children[1] || null);
  }
  function anaSet(root, m) {
    if (!root) return;
    var det = root.querySelector("details.analysis-detail");
    if (!det) return;
    if (m === "full") det.setAttribute("open", "open"); else det.removeAttribute("open");
    /* v1.60.625：details 内部那档也要跟着同一份 key 的记忆走（重渲染后不回退成简略） */
    var _dk = (root.getAttribute && root.getAttribute("data-ccxk") != null) ? String(root.getAttribute("data-ccxk")) : "";
    anaDetSet(det, detMode(_dk));
    var segs = root.querySelectorAll("[data-anafold]");
    for (var i = 0; i < segs.length; i++) {
      if (segs[i].getAttribute("data-anafold") === m) segs[i].classList.add("on");
      else segs[i].classList.remove("on");
    }
    var bar = root.querySelector(".anafold-bar");
    if (bar) bar.setAttribute("data-anamode", m);
  }
  function initAna() {
    if (typeof document === "undefined" || initAna._done) return;
    initAna._done = true;
    document.addEventListener("click", function (e) {
      var el = e.target;
      while (el && el !== document.body) {
        /* v1.60.625：详细分析内部那档（简略 / 详细），挂在 details 里，不走外层 data-anafold */
        var dv = el.getAttribute && el.getAttribute("data-anadet-mode");
        if (dv) {
          e.preventDefault();
          var dt = el;
          while (dt && dt !== document.body && !(dt.tagName && String(dt.tagName).toLowerCase() === "details")) dt = dt.parentNode;
          if (dt) {
            var kr = dt.parentNode;
            while (kr && kr !== document.body && !(kr.getAttribute && kr.getAttribute("data-ccxk") != null)) kr = kr.parentNode;
            if (kr && kr.getAttribute && kr.getAttribute("data-ccxk") != null) {
              cmem[String(kr.getAttribute("data-ccxk")) + ":det"] = dv;
            }
            anaDetSet(dt, dv);
          }
          return;
        }
        var v = el.getAttribute && el.getAttribute("data-anafold");
        if (v) {
          e.preventDefault();
          var root = el;
          while (root && root !== document.body && !(root.getAttribute && root.getAttribute("data-ccxk") != null)) root = root.parentNode;
          if (root && root.getAttribute) {
            cmem[String(root.getAttribute("data-ccxk"))] = v;
            anaSet(root, v);
          }
          return;
        }
        el = el.parentNode;
      }
    }, true);
  }

  var API = {
    VER: VER, KEY: KEY,
    briefOf: briefOf, cardHtml: cardHtml, wrap: wrap,
    mode: modeNow, setMode: modeSet, apply: applyAll,
    setDataProvider: setDataProvider, init: init,
    ST_TX: ST_TX, cFmt: cFmt, cSign: cSign,
    /* v1.60.622 卡片级 */
    CKEY: CKEY, cardWrap: cardHtml2, cardMode: cardMode, cardSet: cardSet, initCards: initCards,
    anaFold: anaFold, anaSet: anaSet, initAna: initAna,
    /* v1.60.623 卡内简略/详细（分析结论 · 操作建议 · 选股联动复核） */
    applyCards: applyCards
  };

  if (typeof module !== "undefined" && module.exports) module.exports = API;
  if (root) root.CORE = API;

  /* 页面一加载就把卡片开关的点击委托接上：卡片可能在任何页面被渲染，不能等某个模块记得调。 */
  if (typeof document !== "undefined") {
    try {
      if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", function () { initCards(); initAna(); });
      else { initCards(); initAna(); }
    } catch (e) {}
  }
})(typeof window !== "undefined" ? window : (typeof globalThis !== "undefined" ? globalThis : this));
