/* v1.60.649 脑体 · 端内知识库与账本
   设计边界（与桌面 future-brain 同一套铁律，端内只做确定性的事，不做判断）：
   1. 内置只读镜像 window.__BRAIN_KB = verified 知识 + open 错误模式（pending 不当结论用）
   2. 端内账本 localStorage：ct_brain_v1 = {k:[],e:[],l:[],g:[],meta:{}}
      k=知识 e=错误模式 l=变更日志 g=任务台账
   3. 硬约束：n<3 只能 pending；变更必须带回滚；错误必须有对策；来源禁词拒收；条目有上限
   4. 导出/导入走 JSONL（每行带 t 字段），可直接喂给桌面 brain.py / 人工复核
   不做：不改引擎参数、不改代码、不调用模型、不自动采纳。 */
var BRAIN = (function () {
  var K = "ct_brain_v1";
  var MAXK = 300, MAXE = 200, MAXL = 120, MAXG = 120, MAXBYTES = 400 * 1024;
  var BAD_SRC = ["经验表明", "我觉得", "大概", "据说", "众所周知", "应该是"];
  var LIMIT = 30;

  function nvget(k) { try { return (typeof nvGet === "function") ? nvGet(k) : localStorage.getItem(k); } catch (e) { return null; } }
  function nvset(k, v) { try { if (typeof nvSet === "function") nvSet(k, v); else localStorage.setItem(k, v); } catch (e) { } }
  function esc(s) { return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
  function today() { var d = new Date(); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function stamp() { return today() + " " + new Date().toTimeString().slice(0, 5); }
  function seq() { return String(Date.now()).slice(-5) + String(Math.floor(Math.random() * 90) + 10); }
  function cut(s, n) { s = String(s == null ? "" : s).trim(); return s.length > n ? s.slice(0, n) + "…" : s; }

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
    var rec = { id: "bk-" + today().replace(/-/g, "") + "-" + seq(), ts: stamp(), claim: claim, source: src,
      confidence: conf, domain: o.domain || "chan", n: n, status: st, due: o.due || null, used: 0 };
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
    var ver = 0, pen = 0, due = 0, used = 0, inner = s.k.length;
    for (var i = 0; i < s.k.length; i++) {
      if (s.k[i].status === "verified") ver++;
      if (s.k[i].status === "pending") pen++;
      if (s.k[i].due && s.k[i].due < td && s.k[i].status === "pending") due++;
      if (s.k[i].used > 0) used++;
    }
    return { k_mirror: (kbv.k || []).length, e_mirror: (kbv.e || []).length,
      k_inner: inner, k_verified: ver, k_pending: pen, overdue: due,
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
        if (has(b, ["claim", "source", "domain"])) out.push({ src: "端内", kind: "k", id: b.id, text: b.claim, meta: b.status + " · n=" + b.n + " · " + b.ts, source: b.source });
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

  /* ---------- 导出 / 导入（JSONL，一行一条，带 t 字段） ---------- */
  function exportJsonl() {
    var s = store(), lines = [];
    lines.push(JSON.stringify({ t: "__meta", ver: "1.60.649", at: stamp(), counts: { k: s.k.length, e: s.e.length, l: s.l.length, g: s.g.length } }));
    function dump(t, arr, map) {
      for (var i = 0; i < arr.length; i++) {
        var o = { t: t }, src = arr[i];
        for (var kk in map) if (Object.prototype.hasOwnProperty.call(src, map[kk])) o[kk] = src[map[kk]];
        o.id = src.id; o.ts = src.ts; lines.push(JSON.stringify(o));
      }
    }
    dump("k", s.k, {}); dump("e", s.e, {}); dump("l", s.l, {}); dump("g", s.g, {});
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
          domain: o.domain || "chan", n: o.n || 1, status: (o.n || 1) < 3 ? "pending" : (o.status || "pending"), due: o.due || null, used: o.used || 0 });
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

  /* ---------- 沉淀：把一次真实分析写成一条 pending 观察（不猜结论、只记事实） ---------- */
  function harvest(rep) {
    var LK = window.__lastK;
    if (!rep && !LK) throw new Error("当前没有可沉淀的分析（先做一次分析）");
    var stock = (rep && (rep.stock || rep.name)) || (LK && LK.stock) || "未知标的";
    var trend = (rep && (rep.verdict || rep.summary || (rep.structure && (rep.structure.trend || (rep.structure.strict_trend && rep.structure.strict_trend.last_kind)))));
    var src = (rep && (rep.bars || rep.klines || rep.kl)) || (LK && LK.klines);
    var nbar = Array.isArray(src) ? src.length : (typeof src === "number" ? src : ((rep && (rep.bars_n || rep.n || rep.count)) || 0));
    var claim = stock + "：" + (trend || "结构待定") + "，样本 " + nbar + " 根 K 线（" + ((rep && (rep.level || rep.period)) || (LK && LK.level) || "日线") + "）";
    return addKnowledge({ claim: claim, source: "端内沉淀·分析页实时结论 " + stamp() + "（" + nbar + " 根）",
      confidence: 0.3, domain: "chan", n: 1, status: "pending" });
  }

  /* ---------- 界面 ---------- */
  function rowHtml(r) {
    var color = r.kind === "e" ? "#b3261e" : "#1558b0";
    return '<div style="border-left:3px solid ' + color + ';padding:4px 0 4px 8px;margin:6px 0;background:#fbf8f4">' +
      '<div style="font-size:12px;line-height:1.55;color:#2b2b2b">' + esc(r.text) + '</div>' +
      '<div style="font-size:10px;color:#6b7078;margin-top:2px">' + esc(r.src) + ' · ' + esc(r.id || "") + ' · ' + esc(r.meta) + '</div>' +
      '<div style="font-size:10px;color:#8a5200;margin-top:1px">' + esc(r.source) + '</div></div>';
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
    if (st.overdue > 0 && st.k_pending === 1) {
      h += '<div style="font-size:11.5px;color:#8a5200;margin-top:4px">端内待验证 1 条（今天沉淀的观察），到期需 verify 或 retired，不允许无限挂 pending。</div>';
    }
    var SB = 'style="flex:0 0 auto;width:auto;height:auto;font-size:11.5px;padding:5px 12px;line-height:1.5;border-radius:9px"';
    h += '<div style="display:flex;gap:6px;margin:8px 0 6px;align-items:center"><input id="brainQ" placeholder="搜结论/错误/标的（如 分批、背驰、平安银行）" ' +
      'style="flex:1;font-size:12.5px;padding:6px 9px;border:1px solid #ded8d0;border-radius:9px;background:#fff;min-width:0">' +
      '<button class="mini-btn" id="brainSearchBtn" ' + SB + '>查</button></div>' +
      '<div id="brainList" style="margin:2px 0 8px"></div>' +
      '<div class="evo-actions" style="display:flex;flex-wrap:wrap;gap:6px">' +
      '<button class="mini-btn" id="brainCheckBtn" ' + SB + '>跑自检 8 项</button>' +
      '<button class="mini-btn ghost" id="brainHarvestBtn" ' + SB + '>沉淀当前分析</button>' +
      '<button class="mini-btn ghost" id="brainExportBtn" ' + SB + '>导出账本</button>' +
      '<button class="mini-btn ghost" id="brainClearBtn" ' + SB + '>清空账本</button></div>' +
      '<div id="brainCheck" style="margin-top:6px">' + (st.lastCheck ? renderCheck(st.lastCheck) : '<div style="font-size:11px;color:#8a8a8a">还没跑过自检</div>') + '</div>' +
      '<details class="evo-fold" style="margin-top:6px"><summary>导入账本（粘贴导出过的 JSONL）</summary>' +
      '<textarea id="brainImpArea" placeholder="每行一条，含 t 字段…" style="width:100%;height:90px;font-size:11px;margin-top:6px;border:1px solid #ded8d0;border-radius:8px;padding:6px"></textarea>' +
      '<button class="mini-btn ghost" id="brainImportBtn" style="margin-top:4px">导入</button>' +
      '<div id="brainImpOut" style="font-size:11px;color:#6b7078;margin-top:3px"></div></details>' +
      '<details class="evo-fold" style="margin-top:4px"><summary>端内账本明细（知识 ' + s.k.length + ' / 错误 ' + s.e.length + ' / 变更 ' + s.l.length + ' / 台账 ' + s.g.length + '）</summary>' +
      '<div style="max-height:260px;overflow:auto;margin-top:6px">' +
      (function () {
        var out = "";
        for (var i = 0; i < s.k.length; i++) out += rowHtml({ src: "端内知识", kind: "k", id: s.k[i].id, text: s.k[i].claim, meta: s.k[i].status + " · n=" + s.k[i].n + " · " + s.k[i].ts, source: s.k[i].source });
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
  }
  function init() {
    try {
    var hv = document.getElementById("brainKbVer");
    if (hv) { var tt = (kb() || {}).trunc || {}; hv.textContent = "镜像 v649 · " + (tt.k_verified || 0) + " 条 · 只读"; }
  } catch (e) { }
  try { render(); } catch (e) { }
  }

  return { init: init, render: render, store: store, save: save, stats: stats, check: check, search: search,
    addKnowledge: addKnowledge, addError: addError, addLog: addLog, addLedger: addLedger, verify: verify, del: del,
    harvest: harvest, exportJsonl: exportJsonl, importJsonl: importJsonl, kb: kb,
    _limits: { MAXK: MAXK, MAXE: MAXE, MAXL: MAXL, MAXG: MAXG, MAXBYTES: MAXBYTES }, _badSrc: BAD_SRC };
})();

/* 自启：本脚本在 body 末尾加载，DOM 已就绪；仍在 loading 时等一次事件。
   渲染失败不阻断应用（整体 try 包住，静默降级）。 */
try {
  if (document.readyState !== "loading") setTimeout(function () { try { BRAIN.init(); } catch (e) { } }, 0);
  else document.addEventListener("DOMContentLoaded", function () { try { BRAIN.init(); } catch (e) { } });
} catch (e) { }
