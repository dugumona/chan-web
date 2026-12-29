/* v1.60.670 脑体 · 端内知识库与账本（含到期回访闭环 + 欠账四类拆分 + 启动静默回访）
   设计边界（与桌面 future-brain 同一套铁律，端内只做确定性的事，不做判断）：
   1. 内置只读镜像 window.__BRAIN_KB = verified 知识 + open 错误模式（pending 不当结论用）
   2. 端内账本 localStorage：ct_brain_v1 = {k:[],e:[],l:[],g:[],meta:{}}
      k=知识 e=错误模式 l=变更日志 g=任务台账
   3. 硬约束：n<3 只能 pending；变更必须带回滚；错误必须有对策；来源禁词拒收；条目有上限
   4. 到期回访（v650）：沉淀时存快照（标的/末根日期/末收盘/中枢上下沿/结构态），
      到期后用真实行情回访，命中才 +1 样本，n≥3 且全命中才建议 verified —— 仍要人工点
   5. 导出/导入走 JSONL（每行带 t 字段，全字段白名单，可直接喂给桌面 brain.py）
   不做：不改引擎参数、不改代码、不调用模型、不自动采纳。 */
var BRAIN = (function () {
  var K = "ct_brain_v1";
  var MAXK = 300, MAXE = 200, MAXL = 120, MAXG = 120, MAXBYTES = 400 * 1024;
  var BAD_SRC = ["经验表明", "我觉得", "大概", "据说", "众所周知", "应该是"];
  var LIMIT = 30;
  var DUE_DAYS = 14;          /* 沉淀后多久到期（自然日，宽于 5 个交易日的兑现窗口） */
  var NEED_N = 3;             /* 铁律：n≥3 才可能 verified */
  var HIT_RATIO = 0.6;        /* 盘整延续判定：窗口内收盘落在中枢内的比例 */

  function nvget(k) { try { return (typeof nvGet === "function") ? nvGet(k) : localStorage.getItem(k); } catch (e) { return null; } }
  function nvset(k, v) { try { if (typeof nvSet === "function") nvSet(k, v); else localStorage.setItem(k, v); } catch (e) { } }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function stamp() { return today() + " " + new Date().toTimeString().slice(0, 5); }
  function seq() { return String(Date.now()).slice(-5) + String(Math.floor(Math.random() * 90) + 10); }
  function cut(s, n) { s = String(s == null ? "" : s).trim(); return s.length > n ? s.slice(0, n) + "…" : s; }
  function addDays(dstr, n) {
    var p = String(dstr || today()).split("-");
    var d = new Date(+p[0], +p[1] - 1, +p[2]);
    d.setDate(d.getDate() + n);
    return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2);
  }
  function code6(s) { var m = String(s == null ? "" : s).match(/([0-9]{6})/); return m ? m[1] : ""; }
  var autoRev = null; /* v651：启动自动回访的结果，仅内存，不落账本 */

  function empty() { return { k: [], e: [], l: [], g: [], meta: { ver: 1, since: stamp() } }; }
  function store() {
    try {
      var s = nvget(K);
      if (!s) return empty();
      var o = JSON.parse(s);
      if (!o || !o.k) return empty();
      o.e = o.e || []; o.l = o.l || []; o.g = o.g || []; o.meta = o.meta || { ver: 1 };
      return o;
    } catch (e) { return empty(); }
  }
  function save(o) { nvset(K, JSON.stringify(o)); }
  function kb() { return window.__BRAIN_KB || { k: [], e: [], trunc: {} }; }
  function errors() { return window.__brainErr || []; }

  /* ---------- 写入：每个都先过约束，不合规直接抛错（端内不静默接收垃圾） ---------- */
  function addKnowledge(o) {
    o = o || {};
    var claim = cut(o.claim, 600), src = cut(o.source, 200);
    if (!claim) throw new Error("claim 不能为空");
    if (!src) throw new Error("source 不能为空（文件名/URL/会话轮次，禁写「经验表明」）");
    for (var i = 0; i < BAD_SRC.length; i++) if (src.indexOf(BAD_SRC[i]) >= 0) throw new Error("source 含禁词「" + BAD_SRC[i] + "」，须写真实出处");
    var n = parseInt(o.n, 10); if (!isFinite(n) || n < 1) n = 1;
    var conf = (typeof o.confidence === "number") ? o.confidence : 0.6;
    var st = o.status || (n < 3 ? "pending" : (conf >= 0.8 ? "verified" : "pending"));
    if (n < 3 && st === "verified") throw new Error("n=" + n + " < 3，按铁律只能 pending");
    var due = o.due || (st === "pending" ? addDays(today(), DUE_DAYS) : null);
    var snap = null;
    if (o.snapshot && o.snapshot.symbol) {
      snap = { symbol: cut(o.snapshot.symbol, 24), level: cut(o.snapshot.level, 8) || "日线",
        lastDate: o.snapshot.lastDate || "", lastClose: +o.snapshot.lastClose || 0,
        zd: (o.snapshot.zd == null ? null : +o.snapshot.zd), zg: (o.snapshot.zg == null ? null : +o.snapshot.zg),
        state: cut(o.snapshot.state, 40), dir: cut(o.snapshot.dir, 8) };
      if (!snap.lastDate || !snap.lastClose) snap = null;
    }
    var rec = { id: "bk-" + today().replace(/-/g, "") + "-" + seq(), ts: stamp(), claim: claim, source: src,
      confidence: conf, domain: o.domain || "chan", n: n, status: st, due: due, used: 0,
      snapshot: snap, revisits: [] };
    var s = store();
    if (s.k.length >= MAXK) throw new Error("端内知识已达上限 " + MAXK + " 条，请先导出并清理");
    s.k.unshift(rec); save(s); return rec;
  }
  function addError(o) {
    o = o || {};
    var p = cut(o.phenomenon, 400), r = cut(o.root_cause, 400), g = cut(o.trigger, 300), x = cut(o.fix, 400);
    if (!p || !r || !g || !x) throw new Error("错误模式必须四件套齐全：现象/根因/触发条件/对策");
    var rec = { id: "be-" + today().replace(/-/g, "") + "-" + seq(), ts: stamp(), phenomenon: p,
      root_cause: r, trigger: g, fix: x, recurrences: 1, status: "open" };
    var s = store();
    if (s.e.length >= MAXE) throw new Error("端内错误模式已达上限 " + MAXE + " 条");
    s.e.unshift(rec); save(s); return rec;
  }
  function addLog(o) {
    o = o || {};
    var c = cut(o.change, 400), rb = cut(o.rollback, 400);
    if (!c) throw new Error("change 不能为空");
    if (!rb || rb.length < 10) throw new Error("rollback 必填且不少于 10 字（否则不能算可回滚的变更）");
    var rec = { id: "bl-" + today().replace(/-/g, "") + "-" + seq(), ts: stamp(), change: c,
      old: cut(o.old, 300), now: cut(o.now || o.new, 300), basis: cut(o.basis, 300), rollback: rb };
    var s = store();
    if (s.l.length >= MAXL) s.l.pop();
    s.l.unshift(rec); save(s); return rec;
  }
  function addLedger(o) {
    o = o || {};
    var t = cut(o.task, 300), c = cut(o.conclusion, 600), ev = cut(o.evidence, 300);
    if (!t || !c) throw new Error("台账必须写任务与结论");
    var rec = { id: "bg-" + today().replace(/-/g, "") + "-" + seq(), ts: stamp(), task: t,
      conclusion: c, evidence: ev, n: parseInt(o.n, 10) || 0, accepted: o.accepted === "no" ? "no" : "yes" };
    var s = store();
    if (s.g.length >= MAXG) s.g.pop();
    s.g.unshift(rec); save(s); return rec;
  }
  function verify(id, result) {
    var s = store(), hit = null;
    for (var i = 0; i < s.k.length; i++) if (s.k[i].id === id) hit = s.k[i];
    if (!hit) throw new Error("找不到条目 " + id);
    if (["verified", "refuted", "retired"].indexOf(result) < 0) throw new Error("结果只能是 verified / refuted / retired");
    if (result === "verified" && hit.n < 3) throw new Error("n=" + hit.n + " < 3，不能直接 verified（先补样本）");
    hit.status = result; hit.verified_at = stamp(); save(s); return hit;
  }
  function del(kind, id) {
    var s = store(), map = { k: "k", e: "e", l: "l", g: "g" }, arr = s[map[kind]] || [], out = [];
    for (var i = 0; i < arr.length; i++) if (arr[i].id !== id) out.push(arr[i]);
    s[map[kind]] = out; save(s);
  }

  /* ---------- 到期回访：用真实行情判定这条观察是否兑现（v650 新增闭环） ----------
     判定只认三件事：快照里的中枢上下沿、结构态、末根日期；数据只能来自真实日线。
     命中才 +1 样本（n = 1 首发 + 有效回访数），未命中同样记证据但不放行 verified。 */
  function judge(snap, bars) {
    var out = { ok: false, hit: false, ratio: 0, why: "", from: "", to: "", bars: 0 };
    if (!snap || !snap.lastDate) { out.why = "无快照（旧条目没有记录当时结构）"; return out; }
    var win = [];
    for (var i = 0; i < bars.length; i++) if (bars[i] && bars[i].date > snap.lastDate && bars[i].close > 0) win.push(bars[i]);
    out.bars = win.length;
    if (!win.length) { out.why = "快照末根之后还没有新 K 线（" + snap.lastDate + " 之后为空）"; return out; }
    out.from = win[0].date; out.to = win[win.length - 1].date;
    var last = win[win.length - 1].close;
    var zd = snap.zd, zg = snap.zg;
    var inZone = 0;
    if (zd != null && zg != null && zg > zd) {
      for (var j = 0; j < win.length; j++) if (win[j].close >= zd && win[j].close <= zg) inZone++;
    }
    out.ratio = win.length ? Math.round(inZone / win.length * 1000) / 1000 : 0;
    var st = String(snap.state || ""), dir = String(snap.dir || "");
    if (/breakout|突破/.test(st) && dir === "up" && zg != null) {
      out.hit = last > zg;
      out.why = "向上突破：末收盘 " + last + " vs 中枢上沿 " + zg + "（窗口 " + out.bars + " 根）";
    } else if (/breakout|突破/.test(st) && dir === "down" && zd != null) {
      out.hit = last < zd;
      out.why = "向下突破：末收盘 " + last + " vs 中枢下沿 " + zd + "（窗口 " + out.bars + " 根）";
    } else if (zd != null && zg != null && zg > zd) {
      out.hit = out.ratio >= HIT_RATIO;
      out.why = "盘整延续：窗口内收盘落在 [" + zd + ", " + zg + "] 的比例 " + Math.round(out.ratio * 100) + "%（阈值 " + (HIT_RATIO * 100) + "%）";
    } else {
      out.why = "快照无中枢上下沿，无法判定（只记录不计数）";
      return out;
    }
    out.ok = true;
    return out;
  }

  function revisit(id, bars) {
    var s = store(), hit = null;
    for (var i = 0; i < s.k.length; i++) if (s.k[i].id === id) hit = s.k[i];
    if (!hit) throw new Error("找不到条目 " + id);
    if (hit.status !== "pending") throw new Error("只有 pending 需要回访，当前是 " + hit.status);
    if (!bars || !bars.length) throw new Error("回访必须给真实 K 线（bars 为空）");
    var j = judge(hit.snapshot, bars);
    if (!j.ok) return { id: id, counted: false, result: j, n: hit.n, suggest: "pending" };
    hit.revisits = hit.revisits || [];
    hit.revisits.push({ ts: stamp(), from: j.from, to: j.to, bars: j.bars, ratio: j.ratio, hit: !!j.hit, why: j.why });
    hit.n = 1 + hit.revisits.length;
    hit.due = addDays(today(), DUE_DAYS);
    var hits = 0;
    for (var k2 = 0; k2 < hit.revisits.length; k2++) if (hit.revisits[k2].hit) hits++;
    hit.hit_rate = Math.round(hits / hit.revisits.length * 1000) / 10;
    var sug = "pending";
    if (hit.n >= NEED_N && hits === hit.revisits.length) sug = "verified";
    else if (hit.revisits.length >= 2 && hits === 0) sug = "refuted";
    hit.suggest = sug;
    save(s);
    return { id: id, counted: true, result: j, n: hit.n, hits: hits, hit_rate: hit.hit_rate, suggest: sug };
  }

  /* v651：启动时静默回访（到期且有快照的才跑；串行避开限流；失败静默跳过，不打扰用户） */
  function autoRevisit(opt) {
    opt = opt || {};
    var td = today();
    var ds = dueList().filter(function (x) { return x.hasSnap && x.symbol && x.due && x.due <= td; });
    if (opt.limit) ds = ds.slice(0, opt.limit);
    var out = { tried: 0, counted: 0, hits: 0, ids: [], skipped: 0 };
    if (!ds.length) return Promise.resolve(out);
    var i = 0;
    function step() {
      if (i >= ds.length) return Promise.resolve(out);
      var x = ds[i++];
      out.tried++;
      return fetchDaily(x.symbol, 60).then(function (bars) {
        var r = revisit(x.id, bars);
        if (r.counted) { out.counted++; if (r.result.hit) out.hits++; out.ids.push(x.id); }
        else out.skipped++;
        return step();
      }).catch(function () { out.skipped++; return step(); });
    }
    return step();
  }

  function dueList() {
    var s = store(), td = today(), out = [];
    for (var i = 0; i < s.k.length; i++) {
      var x = s.k[i];
      if (x.status !== "pending") continue;
      out.push({ id: x.id, claim: x.claim, n: x.n || 1, due: x.due || "", overdue: !!(x.due && x.due < td),
        hasSnap: !!x.snapshot, symbol: (x.snapshot && x.snapshot.symbol) || "", ts: x.ts, suggest: x.suggest || "pending",
        hit_rate: (x.hit_rate == null ? null : x.hit_rate) });
    }
    out.sort(function (a, b) { return (b.overdue ? 1 : 0) - (a.overdue ? 1 : 0); });
    return out;
  }

  /* 真实日线取数：首选代理域名，失败回退主域（端内 fetch，APK 已放行） */
  function fetchDaily(sym, n) {
    var hosts = ["https://proxy.finance.qq.com/ifzqgtimg/appstock/app/newfqkline/get",
      "https://web.ifzq.gtimg.cn/appstock/app/fqkline/get"];
    var i = 0;
    function once() {
      if (i >= hosts.length) return Promise.reject(new Error("行情取数失败（两个域名都不通）"));
      var h = hosts[i++];
      return fetch(h + "?param=" + sym + ",day,,," + (n || 60) + ",qfq", { headers: { referer: "https://gu.qq.com/" } })
        .then(function (r) { return r.text(); })
        .then(function (t) {
          if (!/^\s*\{/.test(t)) throw new Error("非 JSON");
          var j = JSON.parse(t), d = j.data && j.data[sym], rows = (d && (d.qfqday || d.day)) || [];
          var out = [];
          for (var q = 0; q < rows.length; q++) {
            var x = rows[q];
            if (+x[2] > 0) out.push({ date: x[0], open: +x[1], close: +x[2], high: +x[3], low: +x[4], volume: +x[5] });
          }
          if (!out.length) throw new Error("空数据");
          return out;
        })
        .catch(function () { return once(); });
    }
    return once();
  }

  /* ---------- 自检 8 项（对应桌面 brain.py check 的端内可执行版） ---------- */
  function check() {
    var s = store(), items = [], kbv = kb();
    function put(id, name, ok, detail) { items.push({ id: id, name: name, ok: !!ok, detail: detail == null ? "" : String(detail) }); }

    var parsable = !!(s && s.k && s.e && s.l && s.g);
    put("STORE", "账本结构可解析（k/e/l/g 四段齐）", parsable, parsable ? "ok" : "结构缺失");

    var badSrc = 0;
    for (var i = 0; i < s.k.length; i++) {
      var src = s.k[i].source || "";
      if (!src) { badSrc++; continue; }
      for (var b = 0; b < BAD_SRC.length; b++) if (src.indexOf(BAD_SRC[b]) >= 0) { badSrc++; break; }
    }
    put("SOURCE", "知识来源真实（非空、无禁词）", badSrc === 0, "违例 " + badSrc + " 条");

    var gate = 0;
    for (var j = 0; j < s.k.length; j++) if (s.k[j].n < 3 && s.k[j].status === "verified") gate++;
    put("SAMPLE", "样本 <3 必须 pending", gate === 0, "违例 " + gate + " 条");

    var noRb = 0;
    for (var m = 0; m < s.l.length; m++) if (!s.l[m].rollback || s.l[m].rollback.length < 10) noRb++;
    put("ROLLBACK", "变更均带回滚方法", noRb === 0, "缺回滚 " + noRb + " 条");

    var noFix = 0;
    for (var q = 0; q < s.e.length; q++) if (!s.e[q].fix || s.e[q].fix.length < 8) noFix++;
    put("ERRORFIX", "错误模式均有对策", noFix === 0, "缺对策 " + noFix + " 条");

    var overdue = 0, td = today();
    for (var r = 0; r < s.k.length; r++) if (s.k[r].due && s.k[r].due < td && s.k[r].status === "pending") overdue++;
    put("DUE", "无超期未验证知识", overdue === 0, "超期 " + overdue + " 条");

    var mk = (kbv.k || []).length, me = (kbv.e || []).length, badMirror = 0;
    for (var p = 0; p < mk; p++) if (!kbv.k[p].c || !kbv.k[p].s) badMirror++;
    put("MIRROR", "内置镜像完整（每条有结论与来源）", badMirror === 0, "缺字段 " + badMirror + " 条 / 镜像 " + mk + " 知识 + " + me + " 错误");

    /* 第 9 项（v650）：回访证据必须能被复算 —— 每条 revisits 都要有真实日期区间、根数、比例与命中标记 */
    var badRev = 0, revN = 0;
    for (var rv = 0; rv < s.k.length; rv++) {
      var rr = s.k[rv].revisits || [];
      for (var rw = 0; rw < rr.length; rw++) {
        revN++;
        var x = rr[rw];
        if (!x || !x.from || !x.to || !(x.bars > 0) || typeof x.ratio !== "number" || typeof x.hit !== "boolean") badRev++;
      }
    }
    put("REVISIT", "回访证据可复算（日期区间/根数/比例/命中齐）", badRev === 0, "违例 " + badRev + " 条 / 回访 " + revN + " 次");

    var bytes = 0; try { bytes = JSON.stringify(s).length * 2; } catch (e) { bytes = 0; }
    var capOk = s.k.length <= MAXK && s.e.length <= MAXE && s.l.length <= MAXL && s.g.length <= MAXG && bytes <= MAXBYTES;
    put("CAP", "条目与体积在限内（≤" + (MAXBYTES / 1024) + "KB）", capOk,
      s.k.length + "/" + MAXK + " · " + s.e.length + "/" + MAXE + " · " + Math.round(bytes / 1024) + "KB");

    var pass = 0; for (var z = 0; z < items.length; z++) if (items[z].ok) pass++;
    var out = { pass: pass, total: items.length, items: items, ts: stamp() };
    s.meta = s.meta || {}; s.meta.lastCheck = out; save(s);
    return out;
  }

  /* ---------- 统计：口径与桌面 stats 对齐（复用率只认 used） ---------- */
  function stats() {
    var s = store(), kbv = kb(), td = today();
    var ver = 0, pen = 0, due = 0, used = 0, inner = s.k.length, ref = 0, ret = 0;
    for (var i = 0; i < s.k.length; i++) {
      if (s.k[i].status === "verified") ver++;
      if (s.k[i].status === "pending") pen++;
      if (s.k[i].status === "refuted") ref++;
      if (s.k[i].status === "retired") ret++;
      if (s.k[i].due && s.k[i].due < td && s.k[i].status === "pending") due++;
      if (s.k[i].used > 0) used++;
    }
    return { k_mirror: (kbv.k || []).length, e_mirror: (kbv.e || []).length,
      k_inner: inner, k_verified: ver, k_pending: pen, overdue: due, k_refuted: ref, k_retired: ret,
      e_inner: s.e.length, log_inner: s.l.length, ledger_inner: s.g.length,
      reuse: inner ? Math.round(used / inner * 1000) / 10 : null,
      trunc: kbv.trunc || {}, lastCheck: (s.meta || {}).lastCheck || null };
  }

  /* ---------- 检索：内置 + 端内一起搜，结论优先 ---------- */
  function search(q, opt) {
    opt = opt || {};
    var kw = String(q || "").trim().toLowerCase(), kbv = kb(), s = store(), out = [];
    if (!kw) return out;
    function has(o, fields) {
      for (var i = 0; i < fields.length; i++) { var v = o[fields[i]]; if (v && String(v).toLowerCase().indexOf(kw) >= 0) return true; }
      return false;
    }
    if (opt.kind !== "e") {
      for (var i = 0; i < (kbv.k || []).length && out.length < LIMIT; i++) {
        var a = kbv.k[i];
        if (has(a, ["c", "s", "d"])) out.push({ src: "内置", kind: "k", id: a.i, text: a.c, meta: (a.d || "-") + " · n=" + a.n + " · conf=" + a.f, source: a.s });
      }
      for (var j = 0; j < s.k.length && out.length < LIMIT; j++) {
        var b = s.k[j];
        if (has(b, ["claim", "source", "domain"])) out.push({ src: "端内", kind: "k", id: b.id, text: b.claim, meta: b.status + " · n=" + b.n + " · " + b.ts, source: b.source, tone: b.status === "refuted" ? "bad" : "" });
      }
    }
    if (opt.kind !== "k") {
      for (var m = 0; m < (kbv.e || []).length && out.length < LIMIT; m++) {
        var c = kbv.e[m];
        if (has(c, ["p", "r", "g", "x"])) out.push({ src: "内置", kind: "e", id: c.i, text: c.p, meta: "错误模式 · 复发 " + c.n + " 次 · " + c.t, source: "根因：" + c.r + "｜对策：" + c.x });
      }
      for (var n2 = 0; n2 < s.e.length && out.length < LIMIT; n2++) {
        var d = s.e[n2];
        if (has(d, ["phenomenon", "root_cause", "trigger", "fix"])) out.push({ src: "端内", kind: "e", id: d.id, text: d.phenomenon, meta: "端内错误 · " + d.ts, source: "对策：" + d.fix });
      }
    }
    return out;
  }

  /* ---------- 导出 / 导入（JSONL，一行一条，带 t 字段） ----------
     v650 修 649 的隐性丢字段：以前 dump 传空 map 只导 id/ts，导出后再导入会被判 bad。
     现在按白名单逐条带全字段（含 snapshot 与 revisits），往返必须逐字相同。 */
  var KFIELDS = ["claim", "source", "confidence", "domain", "n", "status", "due", "used", "snapshot", "revisits", "hit_rate", "suggest"];
  var EFIELDS = ["phenomenon", "root_cause", "trigger", "fix", "recurrences", "status"];
  var LFIELDS = ["change", "old", "now", "basis", "rollback"];
  var GFIELDS = ["task", "conclusion", "evidence", "n", "accepted"];
  function exportJsonl() {
    var s = store(), lines = [];
    lines.push(JSON.stringify({ t: "__meta", ver: "1.60.678", at: stamp(), counts: { k: s.k.length, e: s.e.length, l: s.l.length, g: s.g.length } }));
    function dump(t, arr, fields) {
      for (var i = 0; i < arr.length; i++) {
        var o = { t: t }, src = arr[i];
        for (var f = 0; f < fields.length; f++) if (src[fields[f]] !== undefined) o[fields[f]] = src[fields[f]];
        o.id = src.id; o.ts = src.ts; lines.push(JSON.stringify(o));
      }
    }
    dump("k", s.k, KFIELDS); dump("e", s.e, EFIELDS); dump("l", s.l, LFIELDS); dump("g", s.g, GFIELDS);
    return lines.join("\n");
  }
  function importJsonl(text, opt) {
    opt = opt || {};
    var s = store(), add = { k: 0, e: 0, l: 0, g: 0 }, bad = 0;
    var rows = String(text || "").split(/\r?\n/);
    var seenK = {}, seenE = {};
    for (var i = 0; i < s.k.length; i++) seenK[s.k[i].id] = 1;
    for (var j = 0; j < s.e.length; j++) seenE[s.e[j].id] = 1;
    for (var n = 0; n < rows.length; n++) {
      var line = rows[n].trim(); if (!line) continue;
      var o = null; try { o = JSON.parse(line); } catch (e) { bad++; continue; }
      if (!o || !o.t) { bad++; continue; }
      if (o.t === "__meta") continue;
      if (o.t === "k") {
        if (!o.claim || !o.source || seenK[o.id]) { bad++; continue; }
        if (s.k.length >= MAXK) { bad++; continue; }
        s.k.push({ id: o.id, ts: o.ts || stamp(), claim: o.claim, source: o.source, confidence: o.confidence || 0.6,
          domain: o.domain || "chan", n: o.n || 1, status: (o.n || 1) < 3 ? "pending" : (o.status || "pending"),
          due: o.due || null, used: o.used || 0,
          snapshot: o.snapshot || null, revisits: Array.isArray(o.revisits) ? o.revisits : [],
          hit_rate: (o.hit_rate == null ? undefined : o.hit_rate), suggest: o.suggest || undefined });
        seenK[o.id] = 1; add.k++;
      } else if (o.t === "e") {
        if (!o.phenomenon || !o.fix || seenE[o.id]) { bad++; continue; }
        if (s.e.length >= MAXE) { bad++; continue; }
        s.e.push({ id: o.id, ts: o.ts || stamp(), phenomenon: o.phenomenon, root_cause: o.root_cause || "", trigger: o.trigger || "",
          fix: o.fix, recurrences: o.recurrences || 1, status: o.status || "open" });
        seenE[o.id] = 1; add.e++;
      } else if (o.t === "l") {
        if (!o.change || !o.rollback) { bad++; continue; }
        if (s.l.length >= MAXL) s.l.pop();
        s.l.unshift({ id: o.id, ts: o.ts || stamp(), change: o.change, old: o.old || "", now: o.now || "", basis: o.basis || "", rollback: o.rollback });
        add.l++;
      } else if (o.t === "g") {
        if (!o.task || !o.conclusion) { bad++; continue; }
        if (s.g.length >= MAXG) s.g.pop();
        s.g.unshift({ id: o.id, ts: o.ts || stamp(), task: o.task, conclusion: o.conclusion, evidence: o.evidence || "", n: o.n || 0, accepted: o.accepted || "yes" });
        add.g++;
      } else { bad++; }
    }
    if (!opt.dry) save(s);
    return { add: add, bad: bad, dry: !!opt.dry };
  }

  /* ---------- 沉淀：把一次真实分析写成一条 pending 观察（不猜结论、只记事实） ----------
     v650：同时存快照（标的/末根日期/末收盘/中枢上下沿/结构态），这样到期回访才有得比。
     快照全部来自引擎在真实 K 线上的输出，不手填。 */
  function harvest(rep) {
    var LK = window.__lastK;
    if (!rep && !LK) throw new Error("当前没有可沉淀的分析（先做一次分析）");
    var stock = (rep && (rep.stock || rep.name)) || (LK && LK.stock) || "未知标的";
    var st = (rep && rep.structure) || {};
    var trend = (rep && (rep.verdict || rep.summary)) || st.effective_trend || st.trend ||
      (st.strict_trend && st.strict_trend.last_kind);
    var src = (rep && (rep.bars || rep.klines || rep.kl)) || (LK && LK.klines);
    var nbar = Array.isArray(src) ? src.length : (typeof src === "number" ? src : ((rep && (rep.bars_n || rep.n || rep.count)) || 0));
    var level = (rep && (rep.level || rep.period)) || (LK && LK.level) || "日线";
    var bars = Array.isArray(src) ? src : (LK && LK.klines) || [];
    var lastBar = bars.length ? bars[bars.length - 1] : null;
    var om = st.osc_monitor || {};
    var pv = (rep && rep.pivots && rep.pivots.length) ? rep.pivots[rep.pivots.length - 1] : null;
    var zd = (om.ZD != null) ? om.ZD : (pv && pv.ZD != null ? pv.ZD : null);
    var zg = (om.ZG != null) ? om.ZG : (pv && pv.ZG != null ? pv.ZG : null);
    var code = (rep && (rep.code || rep.symbol)) || (LK && LK.code) || code6(stock);
    var sym = code ? (/^(sh|sz|hk)/i.test(String(code)) ? String(code).toLowerCase() : (function () {
      var c = String(code);
      if (/^6/.test(c)) return "sh" + c;
      if (/^[03]/.test(c)) return "sz" + c;
      if (/^0?7|^0?9/.test(c) && c.length === 5) return "hk" + ("00000" + c).slice(-5);
      return c;
    })()) : "";
    var claim = stock + "：" + (trend || "结构待定") + "，样本 " + nbar + " 根 K 线（" + level + "）";
    return addKnowledge({ claim: claim, source: "端内沉淀·分析页实时结论 " + stamp() + "（" + nbar + " 根）",
      confidence: 0.3, domain: "chan", n: 1, status: "pending",
      snapshot: lastBar ? { symbol: sym, level: level, lastDate: lastBar.date, lastClose: lastBar.close,
        zd: zd, zg: zg, state: (st.trend_state || "") + "|" + (st.breakout_dir || ""), dir: st.breakout_dir || "" } : null });
  }

  /* ---------- 界面 ---------- */
  function rowHtml(r) {
    var bad = r.tone === "bad";
    var color = bad ? "#9aa0a6" : (r.kind === "e" ? "#b3261e" : "#1558b0");
    return '<div style="border-left:3px solid ' + color + ';padding:4px 0 4px 8px;margin:6px 0;background:' + (bad ? "#f3f4f6" : "#fbf8f4") + '">' +
      '<div style="font-size:12px;line-height:1.55;color:' + (bad ? "#8a8a8a" : "#2b2b2b") + '">' +
      (bad ? '<b style="color:#b3261e">已证伪 · 勿引用</b> ' : "") + esc(r.text) + '</div>' +
      '<div style="font-size:10px;color:#6b7078;margin-top:2px">' + esc(r.src) + ' · ' + esc(r.id || "") + ' · ' + esc(r.meta) + '</div>' +
      '<div style="font-size:10px;color:#8a5200;margin-top:1px">' + esc(r.source) + '</div>' +
      (r.acts ? '<div style="margin-top:3px">' + r.acts + '</div>' : "") + '</div>';
  }
  /* v652：把「建议」变成「人工采纳」——闭环最后一环，铁律仍由 verify() 把住（n<3 直接抛错） */
  function adoptBtns(x) {
    var B = 'style="flex:0 0 auto;width:auto;height:auto;font-size:11px;padding:3px 9px;line-height:1.4;border-radius:8px"';
    return '<button class="mini-btn ghost" data-adopt="' + esc(x.id) + '" data-r="verified" ' + B + '>采纳为已验证</button>' +
      '<button class="mini-btn ghost" data-adopt="' + esc(x.id) + '" data-r="refuted" ' + B + '>标记已证伪</button>' +
      '<button class="mini-btn ghost" data-adopt="' + esc(x.id) + '" data-r="retired" ' + B + '>退役</button>';
  }
  function renderCheck(c) {
    var h = '<div style="font-size:11px;color:#6b7078;margin:4px 0">自检 ' + c.pass + '/' + c.total + ' · ' + esc(c.ts) + '</div>';
    for (var i = 0; i < c.items.length; i++) {
      var it = c.items[i];
      h += '<div style="font-size:11.5px;line-height:1.7;color:' + (it.ok ? "#137333" : "#b3261e") + '">' +
        (it.ok ? "✓ " : "✗ ") + esc(it.name) + ' <span style="color:#6b7078">— ' + esc(it.detail) + '</span></div>';
    }
    return h;
  }
  function render() {
    var box = document.getElementById("brainCenter"); if (!box) return;
    var st = stats(), tr = st.trunc || {}, s = store();
    var h = '<div style="display:flex;gap:8px;margin:2px 0 8px">' +
      '<div style="flex:1;background:#fdf6f5;border:1px solid #f0dcd8;border-radius:10px;padding:7px 10px">' +
      '<div style="font-size:10.5px;color:#8a6b66;line-height:1.4">可查结论</div>' +
      '<div style="font-size:20px;font-weight:700;color:#b3261e;line-height:1.25">' + (st.k_mirror + st.k_inner) + '</div>' +
      '<div style="font-size:10px;color:#8a6b66;line-height:1.4">内置 ' + st.k_mirror + ' · 端内 ' + st.k_inner + '</div></div>' +
      '<div style="flex:1;background:#fdf6f5;border:1px solid #f0dcd8;border-radius:10px;padding:7px 10px">' +
      '<div style="font-size:10.5px;color:#8a6b66;line-height:1.4">错误模式</div>' +
      '<div style="font-size:20px;font-weight:700;color:#b3261e;line-height:1.25">' + (st.e_mirror + st.e_inner) + '</div>' +
      '<div style="font-size:10px;color:#8a6b66;line-height:1.4">内置 ' + st.e_mirror + ' · 端内 ' + st.e_inner + '</div></div>' +
      '</div>' +
      '<div style="font-size:11px;color:#6b7078;line-height:1.75">桌面脑体共 ' + (tr.k_total || "-") + ' 条知识，其中 verified ' + (tr.k_verified || "-") + '；端内只装已验证的，pending 不当结论用（脑体铁律 1）。open 错误 ' + (tr.e_open || "-") + ' 条，端内带最近 ' + (tr.e_cap || "-") + ' 条，全量在桌面。</div>';
    /* v650：本版镜像与上一版的差异（生成时就比好了，端内只展示） */
    var df = tr.diff || null;
    if (df) {
      var tot = (df.added_n || 0) + (df.removed_n || 0) + (df.changed_n || 0);
      h += '<div style="font-size:11px;color:' + (tot ? "#8a5200" : "#6b7078") + ';line-height:1.7;margin-top:3px">' +
        '本版镜像 vs ' + esc(df.prev || "首版") + '：新增 <b>' + (df.added_n || 0) + '</b> · 移除 <b>' + (df.removed_n || 0) +
        '</b> · 变更 <b>' + (df.changed_n || 0) + '</b>' +
        (tot ? '' : '（与桌面一致，没有新盖章的结论）') + '</div>';
    }
    /* v651：桌面欠账拆分（把「停滞 521」拆成能办的四类，端内只读展示） */
    var au = tr.audit || null;
    if (au) {
      h += '<div style="font-size:11px;color:#6b7078;line-height:1.7;margin-top:3px">桌面 pending ' + (au.pending || "-") +
        ' 条拆开看：理论 <b>' + (au.doctrine || 0) + '</b>（靠出处与复现）· 工程 <b>' + (au.engineering || 0) +
        '</b>（靠测试复现）· 预测 <b>' + (au.forecast || 0) + '</b>（其中带标的 ' + (au.forecast_with_code || 0) +
        ' 条可走行情回访）· 外部通识 <b>' + (au.external || 0) + '</b>（靠权威出处核对）· 未分类 <b>' + (au.other || 0) + '</b></div>';
    }
    /* v652：端内状态分布（证伪/退役的条目不参与结论） */
    if (st.k_inner) {
      h += '<div style="font-size:11px;color:#6b7078;line-height:1.7;margin-top:2px">端内 ' + st.k_inner + ' 条：待验证 <b>' + st.k_pending +
        '</b> · 已验证 <b>' + st.k_verified + '</b> · 已证伪 <b>' + (st.k_refuted || 0) + '</b> · 退役 <b>' + (st.k_retired || 0) +
        '</b>（证伪的会标灰，搜索里也不再当结论用）</div>';
    }
    /* v651：启动时静默回访的结果（没有就不显示） */
    if (autoRev && autoRev.tried) {
      h += '<div style="font-size:11px;color:' + (autoRev.counted ? "#1f6f43" : "#8a5200") + ';line-height:1.7;margin-top:3px">' +
        '启动自动回访：试 ' + autoRev.tried + ' 条 · 计数 ' + autoRev.counted + ' · 命中 ' + autoRev.hits +
        (autoRev.skipped ? ' · 跳过 ' + autoRev.skipped + '（取数失败或无新 K 线）' : '') + '</div>';
    }
    if (st.overdue > 0 && st.k_pending === 1) {      h += '<div style="font-size:11.5px;color:#8a5200;margin-top:4px">端内待验证 1 条（今天沉淀的观察），到期需 verify 或 retired，不允许无限挂 pending。</div>';
    }
    var SB = 'style="flex:0 0 auto;width:auto;height:auto;font-size:11.5px;padding:5px 12px;line-height:1.5;border-radius:9px"';
    h += '<div style="display:flex;gap:6px;margin:8px 0 6px;align-items:center"><input id="brainQ" placeholder="搜结论/错误/标的（如 分批、背驰、平安银行）" ' +
      'style="flex:1;font-size:12.5px;padding:6px 9px;border:1px solid #ded8d0;border-radius:9px;background:#fff;min-width:0">' +
      '<button class="mini-btn" id="brainSearchBtn" ' + SB + '>查</button></div>' +
      '<div id="brainList" style="margin:2px 0 8px"></div>' +
      '<div class="evo-actions" style="display:flex;flex-wrap:wrap;gap:6px">' +
      '<button class="mini-btn" id="brainCheckBtn" ' + SB + '>跑自检 9 项</button>' +
      '<button class="mini-btn ghost" id="brainHarvestBtn" ' + SB + '>沉淀当前分析</button>' +
      '<button class="mini-btn ghost" id="brainRevisitBtn" ' + SB + '>到期回访</button>' +
      '<button class="mini-btn ghost" id="brainExportBtn" ' + SB + '>导出账本</button>' +
      '<button class="mini-btn ghost" id="brainClearBtn" ' + SB + '>清空账本</button></div>' +
      '<div id="brainDue" style="margin-top:6px"></div>' +
      '<div id="brainCheck" style="margin-top:6px">' + (st.lastCheck ? renderCheck(st.lastCheck) : '<div style="font-size:11px;color:#8a8a8a">还没跑过自检</div>') + '</div>' +
      '<details class="evo-fold" style="margin-top:6px"><summary>导入账本（粘贴导出过的 JSONL）</summary>' +
      '<textarea id="brainImpArea" placeholder="每行一条，含 t 字段…" style="width:100%;height:90px;font-size:11px;margin-top:6px;border:1px solid #ded8d0;border-radius:8px;padding:6px"></textarea>' +
      '<button class="mini-btn ghost" id="brainImportBtn" style="margin-top:4px">导入</button>' +
      '<div id="brainImpOut" style="font-size:11px;color:#6b7078;margin-top:3px"></div></details>' +
      '<details class="evo-fold" style="margin-top:4px"><summary>端内账本明细（知识 ' + s.k.length + ' / 错误 ' + s.e.length + ' / 变更 ' + s.l.length + ' / 台账 ' + s.g.length + '）</summary>' +
      '<div style="max-height:260px;overflow:auto;margin-top:6px">' +
      (function () {
        var out = "";
        for (var i = 0; i < s.k.length; i++) out += rowHtml({ src: "端内知识", kind: "k", id: s.k[i].id, text: s.k[i].claim,
          meta: s.k[i].status + " · n=" + s.k[i].n + " · " + s.k[i].ts, source: s.k[i].source,
          tone: s.k[i].status === "refuted" ? "bad" : "",
          acts: s.k[i].status === "pending" ? adoptBtns(s.k[i]) : "" });
        for (var j = 0; j < s.e.length; j++) out += rowHtml({ src: "端内错误", kind: "e", id: s.e[j].id, text: s.e[j].phenomenon, meta: "复发 " + s.e[j].recurrences + " · " + s.e[j].ts, source: "对策：" + s.e[j].fix });
        for (var m = 0; m < s.l.length; m++) out += rowHtml({ src: "端内变更", kind: "k", id: s.l[m].id, text: s.l[m].change, meta: s.l[m].ts, source: "回滚：" + s.l[m].rollback });
        for (var g = 0; g < s.g.length; g++) out += rowHtml({ src: "端内台账", kind: "k", id: s.g[g].id, text: s.g[g].task, meta: s.g[g].ts + " · n=" + s.g[g].n, source: s.g[g].conclusion });
        return out || '<div style="font-size:11px;color:#8a8a8a">还没有端内记录</div>';
      })() + '</div></details>';
    box.innerHTML = h;
    bind();
  }
  function bind() {
    var q = document.getElementById("brainQ");
    var list = document.getElementById("brainList");
    function run() {
      if (!list) return;
      var rs = search(q ? q.value : "", {});
      if (!rs.length) { list.innerHTML = '<div style="font-size:11px;color:#8a8a8a">没有命中，换个词试（结论/错误/标的都能搜）</div>'; return; }
      var h = '<div style="font-size:10px;color:#6b7078">命中 ' + rs.length + ' 条（结论蓝条 / 错误红条）</div>';
      for (var i = 0; i < rs.length; i++) h += rowHtml(rs[i]);
      list.innerHTML = h;
    }
    if (q) q.onkeydown = function (e2) { if (e2.key === "Enter") run(); };
    var sb = document.getElementById("brainSearchBtn"); if (sb) sb.onclick = run;
    var cb = document.getElementById("brainCheckBtn");
    if (cb) cb.onclick = function () { var c = check(); var el = document.getElementById("brainCheck"); if (el) el.innerHTML = renderCheck(c); };
    var hb = document.getElementById("brainHarvestBtn");
    if (hb) hb.onclick = function () {
      try { var r = harvest(window.__lastReport || null); alert("已沉淀：" + r.claim + "\n（n=1，状态 pending，需到期用真实行情验证）"); render(); }
      catch (e2) { alert("沉淀失败：" + e2.message); }
    };
    var eb = document.getElementById("brainExportBtn");
    if (eb) eb.onclick = function () {
      var txt = exportJsonl();
      try {
        var a = document.createElement("a");
        a.href = "data:text/plain;charset=utf-8," + encodeURIComponent(txt);
        a.download = "brain-ledger-" + today() + ".jsonl"; a.click();
      } catch (e2) { }
      var area = document.getElementById("brainImpArea");
      if (area) { area.value = txt; var d = area.parentNode; if (d) d.open = true; }
      alert("已导出 " + txt.split("\n").length + " 行（下方文本框也填好了，可复制到桌面 brain.py）");
    };
    var ib = document.getElementById("brainImportBtn");
    if (ib) ib.onclick = function () {
      var area = document.getElementById("brainImpArea"); var out = document.getElementById("brainImpOut");
      try {
        var r = importJsonl(area ? area.value : "", {});
        if (out) out.textContent = "导入 " + JSON.stringify(r.add) + "，跳过 " + r.bad + " 行";
        render();
      } catch (e2) { if (out) out.textContent = "导入失败：" + e2.message; }
    };
    var clb = document.getElementById("brainClearBtn");
    if (clb) clb.onclick = function () {
      if (!confirm("清空端内账本？内置镜像不受影响，端内未导出的记录会丢失")) return;
      save(empty()); render();
    };
    /* v650：到期回访区（每条 pending 一条，按钮走真实行情） */
    function paintDue() {
      var box2 = document.getElementById("brainDue"); if (!box2) return;
      var ds = dueList();
      if (!ds.length) { box2.innerHTML = '<div style="font-size:11px;color:#8a8a8a">端内没有待验证观察（先在分析页点「沉淀当前分析」）</div>'; return; }
      var h = '<div style="font-size:11px;color:#6b7078;margin:2px 0 4px">到期回访（n≥' + NEED_N + ' 且全命中才建议 verified；回访只认真实日线）</div>';
      for (var i = 0; i < ds.length && i < 6; i++) {
        var x = ds[i];
        h += '<div style="border-left:3px solid ' + (x.overdue ? "#b3261e" : "#c9a227") + ';background:#fbf8f4;padding:5px 8px;margin:5px 0">' +
          '<div style="font-size:11.5px;line-height:1.55;color:#2b2b2b">' + esc(cut(x.claim, 90)) + '</div>' +
          '<div style="font-size:10px;color:#6b7078;margin-top:2px">n=' + x.n + '/' + NEED_N +
          (x.hit_rate == null ? "" : " · 命中率 " + x.hit_rate + "%") +
          ' · 到期 ' + esc(x.due || "-") + (x.overdue ? ' · <b style="color:#b3261e">已超期</b>' : "") +
          (x.hasSnap ? "" : " · 无快照（旧条目不可回访）") +
          (x.suggest && x.suggest !== "pending" ? ' · 建议 ' + esc(x.suggest) : "") + '</div>' +
          (x.hasSnap && x.symbol ? '<button class="mini-btn ghost" data-rev="' + esc(x.id) + '" data-sym="' + esc(x.symbol) + '" ' +
            'style="flex:0 0 auto;width:auto;height:auto;font-size:11px;padding:3px 10px;line-height:1.4;border-radius:8px;margin-top:4px">用真实行情回访</button>' : '') +
          '</div>';
      }
      box2.innerHTML = h;
      var bs = box2.querySelectorAll("button[data-rev]");
      for (var b = 0; b < bs.length; b++) {
        bs[b].onclick = function () {
          var self = this, id = self.getAttribute("data-rev"), sym = self.getAttribute("data-sym");
          self.disabled = true; self.textContent = "取数中…";
          fetchDaily(sym, 60).then(function (bars) {
            var r = revisit(id, bars);
            self.textContent = r.counted ? (r.result.hit ? "命中 +1 样本" : "未命中 +1 样本") : "未计数";
            var msg = "回访 " + id + "\n" + r.result.from + " → " + r.result.to + "（" + r.result.bars + " 根真实日线）\n" +
              r.result.why + "\n" +
              (r.counted ? ("n=" + r.n + " · 命中率 " + (r.hit_rate == null ? "-" : r.hit_rate + "%") + " · 建议 " + r.suggest +
                "\n（建议只是建议，采纳要在账本明细里人工确认）") : "（本次未计数）");
            alert(msg);
            render();
          }).catch(function (e2) {
            self.disabled = false; self.textContent = "用真实行情回访";
            alert("取数失败：" + e2.message + "\n（检查网络；端内回访必须用真实行情，不用缓存猜）");
          });
        };
      }
    }
    paintDue();
    /* v652：采纳按钮（人工动作；n<3 会被 verify() 拒，错误原因直接显示） */
    var ads = document.querySelectorAll("button[data-adopt]");
    for (var a2 = 0; a2 < ads.length; a2++) {
      ads[a2].onclick = function () {
        var id = this.getAttribute("data-adopt"), r = this.getAttribute("data-r");
        var tip = r === "verified" ? "采纳为已验证（会进桌面镜像）" : (r === "refuted" ? "标记已证伪（以后搜索会标灰、不再当结论用）" : "退役（拿不到证据，长期挂起会被退役）");
        if (!confirm("确认对 " + id + " 执行「" + tip + "」？")) return;
        try { var x = verify(id, r); render(); alert(id + " 已置为 " + x.status + "（" + x.verified_at + "）"); }
        catch (e2) { alert("没改成：" + e2.message + "\n（这是铁律拦的，不是白忙）"); }
      };
    }
    var rb = document.getElementById("brainRevisitBtn");
    if (rb) rb.onclick = function () {
      var box2 = document.getElementById("brainDue");
      if (box2) box2.scrollIntoView({ block: "center" });
      paintDue();
    };
  }
  function init() {
    try {
      var hv = document.getElementById("brainKbVer");
      if (hv) { var tt = (kb() || {}).trunc || {}; var _kbv = String((kb() || {}).v || ""); hv.textContent = "镜像 v" + (_kbv.length >= 3 ? _kbv.slice(-3) : "…") + " · " + (tt.k_verified || 0) + " 条 · 只读"; }
    } catch (e) { }
    try { render(); } catch (e) { }
    /* v651：启动静默回访（到期 + 有快照才跑；离线、无到期、取数失败都静默跳过） */
    try {
      if (typeof navigator === "undefined" || navigator.onLine !== false) {
        setTimeout(function () {
          try {
            autoRevisit({ limit: 3 }).then(function (r) {
              if (r && r.tried) { autoRev = r; try { render(); } catch (e2) { } }
            }).catch(function () { });
          } catch (e2) { }
        }, 900);
      }
    } catch (e) { }
  }

  return { init: init, render: render, store: store, save: save, stats: stats, check: check, search: search,
    addKnowledge: addKnowledge, addError: addError, addLog: addLog, addLedger: addLedger, verify: verify, del: del,
    harvest: harvest, exportJsonl: exportJsonl, importJsonl: importJsonl, kb: kb,
    revisit: revisit, dueList: dueList, judge: judge, fetchDaily: fetchDaily,
    _limits: { MAXK: MAXK, MAXE: MAXE, MAXL: MAXL, MAXG: MAXG, MAXBYTES: MAXBYTES, DUE_DAYS: DUE_DAYS, NEED_N: NEED_N,
      HIT_RATIO: HIT_RATIO }, _badSrc: BAD_SRC };
})();

/* 自启：本脚本在 body 末尾加载，DOM 已就绪；仍在 loading 时等一次事件。
   渲染失败不阻断应用（整体 try 包住，静默降级）。 */
try {
  if (document.readyState !== "loading") setTimeout(function () { try { BRAIN.init(); } catch (e) { } }, 0);
  else document.addEventListener("DOMContentLoaded", function () { try { BRAIN.init(); } catch (e) { } });
} catch (e) { }

