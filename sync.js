/* ================= v1.60.633 战法 / 记录同步（SYNC） =================
   背景：战法库（wf.js 的 26 个内置 + 用户自定义 ct_wf_custom）与筛选记录台账
   （review.js 的 chan_rv_scan_v1）一直是「只进不出」的单机数据。用户要把别人
   使用过程中对股票添加的战法、跑出来的分析记录同步回来，用于两件事：
     ① 扩充本地战法库（外部战法进「自定义战法」，与内置战法同一套 evalCustom 判定）；
     ② 用真实 K 线复算这些记录的结果，得到该战法的真实胜率 / 平均 R，
        再据此给内置战法的权重与参数建议（只提示，绝不自动改判据）。

   通道：纯文本同步码。App 是本地 WebView（Android APK / Windows EXE），没有后端，
   所以同步载体只有三种，本模块全支持：
     · 同步码      CTSYNC1:<base64url(JSON)>  —— 一条消息就能发出去
     · 裸 JSON     {"magic":"CTSYNC",...}
     · 压缩后的单行 JSON（去掉换行/空白，容错解析）

   隐私边界（写死在 PICK_* 白名单里，不做「先全导出再删字段」）：
     · 只带 代码 / 日期 / 模块 / 战法名 / 买区 / 止损 / 止盈 / 依据文本
     · 不带 持仓（chan_rv_hold_v1：成本、股数、盈亏）、不带账户、不带别名以外的个人信息
     · 股票名称不导出（接收端用本地名称表显示），避免把别人的自选名带进来

   去重 / 冲突：
     · 战法：key 相同 → 同一条；key 不同但 text 归一化后相同 → 同一条（换壳复制）
       key 相同而 text 不同 → 冲突，默认保留本地，外部版本存进 ct_sync_conflict_v1
     · 记录：code|day|mod 视为同一次事件，重复不再写入
   全部合并都记 ct_sync_log_v1（来源别名 / 时间 / 新增 / 跳过 / 冲突数），可回滚。 */

(function (root) {
  "use strict";

  var VER = 1;
  var MAGIC = "CTSYNC";
  var PREFIX = "CTSYNC1:";
  var K_CUSTOM = "ct_wf_custom";
  var K_SIGNAL = "chan_rv_scan_v1";
  var K_LOG = "ct_sync_log_v1";
  var K_CONF = "ct_sync_conflict_v1";
  var MAX_BUNDLE_SIGNALS = 900;   /* 与台账上限一致，超出只带最近的 */
  var MAX_LOG = 60;

  /* ---------------- 存储（全部 try 包裹：WebView 存储满不能把页面搞崩） ---------------- */
  function ls() { try { return root.localStorage || null; } catch (e) { return null; } }
  function rd(k, d) {
    var s = ls();
    if (!s) return d;
    try { var t = s.getItem(k); return t ? JSON.parse(t) : d; } catch (e) { return d; }
  }
  function wr(k, v) {
    var s = ls();
    if (!s) return false;
    try { s.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; }
  }

  /* ---------------- base64url（不用 btoa/escape：WebView 与 node 都能跑） ---------------- */
  var B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  function utf8Bytes(str) {
    var out = [], i, c;
    str = String(str);
    for (i = 0; i < str.length; i++) {
      c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var c2 = str.charCodeAt(i + 1);
        if (c2 >= 0xdc00 && c2 <= 0xdfff) {
          var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
          out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
          i++; continue;
        }
        out.push(0xef, 0xbf, 0xbd);
      } else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63));
    }
    return out;
  }
  function bytesToStr(b) {
    var s = "", i = 0, n = b.length, c, c2, c3, c4;
    while (i < n) {
      c = b[i++];
      if (c < 0x80) s += String.fromCharCode(c);
      else if (c >= 0xc0 && c < 0xe0) s += String.fromCharCode(((c & 31) << 6) | (b[i++] & 63));
      else if (c >= 0xe0 && c < 0xf0) { c2 = b[i++]; c3 = b[i++]; s += String.fromCharCode(((c & 15) << 12) | ((c2 & 63) << 6) | (c3 & 63)); }
      else { c2 = b[i++]; c3 = b[i++]; c4 = b[i++]; var cp = ((c & 7) << 18) | ((c2 & 63) << 12) | ((c3 & 63) << 6) | (c4 & 63); cp -= 0x10000; s += String.fromCharCode(0xd800 + (cp >> 10), 0xdc00 + (cp & 1023)); }
    }
    return s;
  }
  function b64enc(str) {
    var b = utf8Bytes(str), out = "", i, n;
    for (i = 0; i < b.length; i += 3) {
      n = (b[i] << 16) | ((b[i + 1] || 0) << 8) | (b[i + 2] || 0);
      out += B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + (i + 1 < b.length ? B64[(n >> 6) & 63] : "") + (i + 2 < b.length ? B64[n & 63] : "");
    }
    return out;
  }
  function b64dec(str) {
    var s = String(str || "").replace(/[^A-Za-z0-9\-_]/g, ""), out = [], buf = 0, bits = 0, i, v;
    for (i = 0; i < s.length; i++) {
      v = B64.indexOf(s.charAt(i));
      if (v < 0) continue;
      buf = (buf << 6) | v; bits += 6;
      if (bits >= 8) { bits -= 8; out.push((buf >> bits) & 255); }
    }
    return bytesToStr(out);
  }

  /* ---------------- 白名单：导出哪些字段 ---------------- */
  var SG_FIELDS = ["code", "day", "mod", "src", "buy", "buyLo", "buyHi", "buyText",
    "stop", "tp", "at", "price", "priceSrc", "watch", "basis"];
  function pickSignal(r) {
    if (!r || !r.code) return null;
    var o = {}, i, f, v;
    for (i = 0; i < SG_FIELDS.length; i++) {
      f = SG_FIELDS[i]; v = r[f];
      if (v === undefined || v === null || v === "") continue;
      if (f === "at" || f === "price" || f === "buy" || f === "buyLo" || f === "buyHi" || f === "stop" || f === "tp") {
        if (!isFinite(+v) || +v <= 0) continue;
        o[f] = +v;
      } else if (f === "code") o.code = String(v).replace(/^(sh|sz|bj)/i, "").toUpperCase();
      else if (f === "watch") { if (v) o.watch = true; }
      else o[f] = String(v).slice(0, 400);
    }
    return o.code ? o : null;
  }
  function pickStrategy(s) {
    if (!s || !s.key) return null;
    var o = { key: String(s.key), name: String(s.name || "自定义战法").slice(0, 60), text: String(s.text || "").slice(0, 4000) };
    if (s.conds && s.conds.length) o.conds = s.conds.slice(0, 40);
    if (s.seed) o.seed = true;
    return o.text ? o : null;
  }

  /* ---------------- 归一化与去重键 ---------------- */
  function normText(t) { return String(t || "").replace(/[\s，,。;；、:：'"“”]/g, "").toLowerCase(); }
  function sigKey(r) { return [String(r.code || ""), String(r.day || ""), String(r.mod || "")].join("|"); }

  /* ---------------- 打包 / 编码 / 解码 ---------------- */
  function localCustom() { var a = rd(K_CUSTOM, []); return Array.isArray(a) ? a : []; }
  function localSignals() { var a = rd(K_SIGNAL, []); return Array.isArray(a) ? a : []; }

  function buildBundle(opt) {
    opt = opt || {};
    var st = [], i, s;
    var cu = localCustom();
    for (i = 0; i < cu.length; i++) { s = pickStrategy(cu[i]); if (s) st.push(s); }
    var sg = [], all = localSignals();
    var tail = all.slice(Math.max(0, all.length - MAX_BUNDLE_SIGNALS));
    for (i = 0; i < tail.length; i++) { s = pickSignal(tail[i]); if (s) sg.push(s); }
    var b = {
      magic: MAGIC, v: VER,
      app: String(opt.app || (root.APP_VERSION || "")),
      at: Date.now(),
      from: String(opt.from || "外部用户").slice(0, 24),
      strategies: st, signals: sg,
      counts: { strategies: st.length, signals: sg.length }
    };
    return b;
  }

  function encode(bundle) { return PREFIX + b64enc(JSON.stringify(bundle)); }

  function decode(text) {
    var raw = String(text == null ? "" : text).trim();
    if (!raw) return { ok: false, err: "同步码为空" };
    var json = null;
    if (raw.indexOf(PREFIX) === 0) {
      var body = raw.slice(PREFIX.length).replace(/\s+/g, "");
      try { json = b64dec(body); } catch (e) { return { ok: false, err: "同步码解码失败（base64 段损坏）" }; }
    } else {
      /* 裸 JSON：允许带 BOM、换行、外层引号（有人在聊天里被自动加引号） */
      json = raw.replace(/^\uFEFF/, "").replace(/^["'`]+|["'`]+$/g, "");
    }
    var b = null;
    try { b = JSON.parse(json); } catch (e) { return { ok: false, err: "内容不是合法 JSON，也不是 CTSYNC1 同步码" }; }
    if (!b || typeof b !== "object") return { ok: false, err: "同步内容为空对象" };
    if (b.magic !== MAGIC) return { ok: false, err: "不是本 App 的同步包（magic=" + String(b.magic || "无") + "）" };
    if (+b.v > VER) return { ok: false, err: "同步包版本 " + b.v + " 高于本机支持的 " + VER + "，请先升级 App" };
    /* 字段类型必须校验：把 null / 对象静默当成空数组，会让一个损坏的包显示成
       「新增 0 条」，用户以为同步成功了其实什么都没进来。 */
    var hasSt = Array.isArray(b.strategies), hasSg = Array.isArray(b.signals);
    if (b.strategies !== undefined && b.strategies !== null && !hasSt) {
      return { ok: false, err: "同步包结构不完整：strategies 不是数组（可能是别的工具导出的格式）" };
    }
    if (b.signals !== undefined && b.signals !== null && !hasSg) {
      return { ok: false, err: "同步包结构不完整：signals 不是数组" };
    }
    if ((hasSt ? b.strategies.length : 0) + (hasSg ? b.signals.length : 0) === 0) {
      return { ok: false, err: "同步包里既没有战法也没有记录（0 个战法、0 条记录），没有可合并的内容" };
    }
    var st = [], i, s;
    if (Array.isArray(b.strategies)) for (i = 0; i < b.strategies.length; i++) { s = pickStrategy(b.strategies[i]); if (s) st.push(s); }
    var sg = [];
    if (Array.isArray(b.signals)) for (i = 0; i < b.signals.length; i++) { s = pickSignal(b.signals[i]); if (s) sg.push(s); }
    return { ok: true, bundle: { magic: MAGIC, v: +b.v || 1, app: String(b.app || ""), at: +b.at || 0,
      from: String(b.from || "外部用户").slice(0, 24), strategies: st, signals: sg,
      counts: { strategies: st.length, signals: sg.length } } };
  }

  /* ---------------- 批次号：一次同步一个时间戳，且不与历史重复 ----------------
     同一毫秒里连点两次「合并」也要能分别回滚，所以取 max(now, 历史最大 at + 1)。 */
  function nextStamp() {
    var t = Date.now(), log = rd(K_LOG, []), i, mx = 0;
    if (Array.isArray(log)) {
      for (i = 0; i < log.length; i++) if (log[i] && +log[i].at > mx) mx = +log[i].at;
    }
    return mx >= t ? mx + 1 : t;
  }

  /* ---------------- 预览：这次同步会新增什么、跳过什么、冲突什么 ---------------- */
  function preview(bundle) {
    if (!bundle) return { ok: false, err: "无同步包" };
    /* 手动拼出来的 bundle（脚本/别的工具）可能缺字段：结构不完整就明确拒绝，
       不做「按空数组继续」——否则会显示「新增 0」让人以为同步过了。 */
    if (!Array.isArray(bundle.strategies) || !Array.isArray(bundle.signals)) {
      return { ok: false, err: "同步包结构不完整（strategies / signals 必须是数组）" };
    }
    var cu = localCustom(), byKey = {}, byTxt = {}, i, s;
    for (i = 0; i < cu.length; i++) {
      if (!cu[i]) continue;
      if (cu[i].key) byKey[cu[i].key] = cu[i];
      byTxt[normText(cu[i].text)] = cu[i];
    }
    var stNew = [], stDup = [], stConf = [];
    for (i = 0; i < bundle.strategies.length; i++) {
      s = bundle.strategies[i];
      var loc = byKey[s.key];
      if (loc) {
        if (normText(loc.text) === normText(s.text)) stDup.push({ key: s.key, name: s.name, why: "同 key 同内容" });
        else stConf.push({ key: s.key, name: s.name, localText: String(loc.text || ""), extText: s.text, why: "同 key 不同内容" });
        continue;
      }
      if (byTxt[normText(s.text)]) { stDup.push({ key: s.key, name: s.name, why: "不同 key 但操作分解相同" }); continue; }
      stNew.push(s);
    }
    var have = {}, all = localSignals();
    for (i = 0; i < all.length; i++) if (all[i]) have[sigKey(all[i])] = 1;
    var sgNew = [], sgDup = 0;
    for (i = 0; i < bundle.signals.length; i++) {
      if (have[sigKey(bundle.signals[i])]) sgDup++;
      else { sgNew.push(bundle.signals[i]); have[sigKey(bundle.signals[i])] = 1; }
    }
    return { ok: true, from: bundle.from, at: bundle.at,
      strategies: { add: stNew, dup: stDup, conflict: stConf },
      signals: { add: sgNew, dup: sgDup },
      summary: { stAdd: stNew.length, stDup: stDup.length, stConf: stConf.length, sgAdd: sgNew.length, sgDup: sgDup } };
  }

  /* ---------------- 合并（append 默认 / replace 冲突用外部覆盖） ---------------- */
  function merge(bundle, opt) {
    opt = opt || {};
    var mode = opt.mode === "replace" ? "replace" : "append";
    var pv = preview(bundle);
    if (!pv.ok) return { ok: false, err: pv.err };
    var cu = localCustom().slice(0), i, s;
    /* 一次同步 = 一个批次号（v1.60.634 修）：整批只取一次时间戳，战法 / 记录 / 日志三处共用，
       回滚按批次精确删。旧写法每处各调一次 Date.now()，循环跨毫秒时 synced 会早于 rec.at，
       回滚逐字段全等比较就把这条漏掉——真实表现是「回滚显示成功、战法却还在库里」
       （v1.60.633 全量回归 A20 间歇性红抓到的竞态）。 */
    var stamp = nextStamp();
    var batchId = "SYNC-" + bundle.from + "-" + stamp;
    for (i = 0; i < pv.strategies.add.length; i++) {
      s = pv.strategies.add[i];
      /* 关键：外部战法如果只带文本没有 conds，必须用引擎的 parseText 现场解析。
         只用 text 落库 = 战法库多了个名字、evalCustom 却「没有解析出可执行条件」，
         等于一条死战法（v1.60.633 真实数据验证抓到的缺陷）。解析不出来的句子保留原文，
         由界面按「未识别」显示，绝不静默丢掉。 */
      var conds = (s.conds && s.conds.length) ? s.conds.slice(0) : [];
      var un = [];
      if (!conds.length && root.WF && typeof root.WF.parseText === "function") {
        try { var pr = root.WF.parseText(s.text); conds = (pr && pr.conds) || []; un = (pr && pr.unparsed) || []; } catch (e) { conds = []; }
      }
      cu.push({ key: s.key, name: s.name, text: s.text, conds: conds, unparsed: un,
        src: "同步 · " + bundle.from, synced: stamp, batch: batchId });
    }
    var conf = rd(K_CONF, []); if (!Array.isArray(conf)) conf = [];
    for (i = 0; i < pv.strategies.conflict.length; i++) {
      var cf = pv.strategies.conflict[i];
      conf.push({ at: stamp, from: bundle.from, key: cf.key, name: cf.name,
        localText: cf.localText, extText: cf.extText, mode: mode, applied: mode === "replace" ? 1 : 0 });
      if (mode === "replace") {
        for (var j = 0; j < cu.length; j++) {
          if (cu[j] && cu[j].key === cf.key) {
            cu[j] = { key: cf.key, name: cf.name, text: cf.extText, conds: [], src: "同步替换 · " + bundle.from, synced: stamp, batch: batchId };
            break;
          }
        }
      }
    }
    if (conf.length > 200) conf = conf.slice(conf.length - 200);
    var sig = localSignals().slice(0);
    var nowAt = stamp;
    /* 先写记录再写战法：记录是「战绩」，最好别因为战法写失败而丢 */
    for (i = 0; i < pv.signals.add.length; i++) {
      s = pv.signals.add[i];
      sig.push({ id: "X" + (s.at || nowAt) + String(i), batch: batchId, at: s.at || nowAt,
        syncAt: nowAt, day: s.day || "", hm: "", mod: s.mod || "同步", code: s.code, name: s.code, src: s.src || "",
        price: s.price || null, priceSrc: s.priceSrc || "同步",
        buy: s.buy || null, buyLo: s.buyLo || null, buyHi: s.buyHi || null, buyText: s.buyText || "",
        watch: !!s.watch, stop: s.stop || null, tp: s.tp || null,
        basis: s.basis || "", times: 1, dh: null, syncFrom: bundle.from });
    }
    if (sig.length > 900) sig = sig.slice(sig.length - 900);
    /* 战法必须走 WF.saveCustom 落盘：wf.js 自己有一层 CUSTOM 内存缓存，
       直接写 localStorage 会让「战法库」在本次会话里看不到新战法（缓存没失效）。 */
    var okS = false;
    if (root.WF && typeof root.WF.saveCustom === "function") {
      try { root.WF.saveCustom(cu); okS = true; } catch (e) { okS = false; }
    }
    if (!okS) okS = wr(K_CUSTOM, cu);
    var okR = wr(K_SIGNAL, sig), okC = wr(K_CONF, conf);
    var log = rd(K_LOG, []); if (!Array.isArray(log)) log = [];
    var rec = { at: stamp, batch: batchId, from: bundle.from, pkgAt: bundle.at || 0, app: bundle.app || "",
      mode: mode, stAdd: pv.summary.stAdd, stDup: pv.summary.stDup, stConf: pv.summary.stConf,
      sgAdd: pv.summary.sgAdd, sgDup: pv.summary.sgDup,
      ok: okS && okR, snapshot: { custom: cu.length, signals: sig.length } };
    log.push(rec);
    if (log.length > MAX_LOG) log = log.slice(log.length - MAX_LOG);
    wr(K_LOG, log);
    if (root.WF && typeof root.WF.loadCustom === "function") { try { root.WF.loadCustom(); } catch (e) {} }
    try { if (root.rvScanRender) ["战法", "分析", "复盘", "选股", "股评"].forEach(function (m) { root.rvScanRender(m); }); } catch (e) {}
    return { ok: okS && okR, rec: rec, preview: pv, storage: { custom: okS, signals: okR, conflicts: okC } };
  }

  function history() { var a = rd(K_LOG, []); return Array.isArray(a) ? a.slice(-MAX_LOG).reverse() : []; }
  function conflicts() { var a = rd(K_CONF, []); return Array.isArray(a) ? a.slice(-200).reverse() : []; }

  /* 回滚一次同步：删掉该次同步新增的战法与记录（按 syncFrom + at 窗口），并写一条补偿日志。
     只回滚「同步进来的」，永远不会动本地自己产出的东西。 */
  function rollback(at) {
    var log = rd(K_LOG, []); if (!Array.isArray(log)) return { ok: false, err: "无同步历史" };
    var rec = null, i;
    for (i = log.length - 1; i >= 0; i--) if (log[i] && log[i].at === at) { rec = log[i]; break; }
    if (!rec) return { ok: false, err: "找不到该次同步（可能已被更早的回滚清理）" };
    if (rec.rolled) return { ok: false, err: "该次同步已回滚过" };
    /* v1.60.634：主判据改成批次号（rec.batch），三个老字段只做兼容兜底——
       「同一次同步里的战法 synced 早于 rec.at 一毫秒」这种竞态不会再漏删。 */
    var cu = localCustom().filter(function (x) {
      if (!x) return false;
      if (rec.batch && x.batch === rec.batch) return false;
      if (x.synced === at) return false;
      if (x.batch === undefined && x.synced !== undefined && rec.from
        && String(x.src || "").indexOf("同步 · " + rec.from) >= 0
        && (+x.synced >= (+at - 2000)) && (+x.synced <= (+at))) return false;
      return true;
    });
    /* 记录按「写入这一刻」的批次回滚：外部记录自带 at 可能远早于同步时间，
       用 pkgAt 做窗口会把「同一批里 at 缺失、只能取当前时间」的条目漏掉。 */
    var sg = localSignals().filter(function (x) {
      if (!x) return false;
      if (rec.batch && x.batch === rec.batch) return false;
      if (+x.syncAt === +at) return false;
      if (x.syncAt === undefined && x.batch === ("SYNC-" + rec.from)) return false;
      return true;
    });
    var okS = false;
    if (root.WF && typeof root.WF.saveCustom === "function") {
      try { root.WF.saveCustom(cu); okS = true; } catch (e) { okS = false; }
    }
    if (!okS) okS = wr(K_CUSTOM, cu);
    var okR = wr(K_SIGNAL, sg);
    rec.rolled = Date.now();
    wr(K_LOG, log);
    if (root.WF && typeof root.WF.loadCustom === "function") { try { root.WF.loadCustom(); } catch (e) {} }
    try { if (root.rvScanRender) ["战法", "分析", "复盘", "选股", "股评"].forEach(function (m) { root.rvScanRender(m); }); } catch (e) {}
    return { ok: okS && okR, custom: cu.length, signals: sg.length };
  }

  /* ---------------- 战法表现统计（只统计能判定的：有 code + 日期） ---------------- */
  function perf() {
    var all = localSignals(), i, r, k, m = {}, order = [];
    for (i = 0; i < all.length; i++) {
      r = all[i];
      if (!r || !r.code) continue;
      k = String(r.mod || "未标") + "｜" + String(r.src || r.name || "未标战法");
      if (!m[k]) { m[k] = { key: k, mod: r.mod || "", src: r.src || "", n: 0, codes: {}, first: "", last: "" }; order.push(k); }
      m[k].n++;
      m[k].codes[r.code] = 1;
      if (r.day && (!m[k].first || r.day < m[k].first)) m[k].first = r.day;
      if (r.day && (!m[k].last || r.day > m[k].last)) m[k].last = r.day;
    }
    var out = [];
    for (i = 0; i < order.length; i++) {
      var x = m[order[i]];
      out.push({ key: x.key, mod: x.mod, src: x.src, n: x.n, codes: Object.keys(x.codes).length, first: x.first, last: x.last });
    }
    out.sort(function (a, b) { return b.n - a.n; });
    return out;
  }

  /* ---------------- 真实复算：把记录摊成「入场→止损/止盈/到期」的结果 ----------------
     工程口径（与报告同步披露，改口径必须改这里并升注释日期）：
       1) 起点 = 记录日之后的第一根 K 线；记录日当根不参与（避免用到当日之后才已知的信息）
       2) 入场：之后 30 个交易日内出现 low<=buyHi 且 high>=buyLo → 成交；
          成交价：开盘已在区间内取开盘（跳空则按跳空价），否则取较近的区间边界
       3) 出场按收盘价判定（避免影线假触发）：
          收盘 <= stop → 止损，r = -1；收盘 >= tp → 止盈，r = (tp-entry)/(entry-stop)
          持有满 20 个交易日都没触发 → 到期，exit = 末根收盘，r 按实际
       4) 30 日内没进买区 → no_fill，不计入胜率分母
       5) buyLo/buyHi/stop/tp 缺任何一项、或 stop>=入场价 → not_judged，绝不猜 */
  var FILL_WIN = 30, HOLD_WIN = 20;
  function replay(records, klinesByCode, opt) {
    opt = opt || {};
    var win = opt.fillWin || FILL_WIN, hold = opt.holdWin || HOLD_WIN;
    var out = [], i, j, r, ks, rec;
    for (i = 0; i < (records || []).length; i++) {
      r = records[i];
      rec = { code: r && r.code, day: r && r.day, src: (r && r.src) || "", mod: (r && r.mod) || "", status: "not_judged", r: null, note: "" };
      out.push(rec);
      if (!r || !r.code || !r.day) { rec.note = "缺代码或日期"; continue; }
      ks = klinesByCode && klinesByCode[r.code];
      if (!ks || !ks.length) { rec.note = "无该代码 K 线"; continue; }
      var lo = +r.buyLo, hi = +r.buyHi, st = +r.stop, tp = +r.tp;
      if (!(lo > 0) || !(hi > 0) || hi < lo) { rec.note = "买区缺失或反向"; continue; }
      if (!(st > 0) || !(tp > 0)) { rec.note = "缺止损或目标"; continue; }
      var g0 = -1;
      for (j = 0; j < ks.length; j++) if (String(ks[j].date || "") > String(r.day)) { g0 = j; break; }
      if (g0 < 0) { rec.note = "记录日之后没有 K 线（样本没走完）"; continue; }
      var fill = -1, entry = 0;
      for (j = g0; j < Math.min(ks.length, g0 + win); j++) {
        var b = ks[j];
        if (+b.low <= hi && +b.high >= lo) {
          fill = j;
          var op = +b.open;
          entry = (op >= lo && op <= hi) ? op : (Math.abs(op - lo) <= Math.abs(op - hi) ? lo : hi);
          if (!(entry > 0)) entry = (lo + hi) / 2;
          break;
        }
      }
      if (fill < 0) { rec.status = "no_fill"; rec.note = win + " 个交易日内没进买区"; continue; }
      rec.entry = +entry.toFixed(3);
      if (!(st < entry)) { rec.status = "not_judged"; rec.note = "止损价不低于入场价（买侧不可能）"; continue; }
      var risk = entry - st, exit = 0, j2;
      for (j2 = fill; j2 < Math.min(ks.length, fill + hold); j2++) {
        var c = +ks[j2].close;
        if (c <= st) { rec.status = "stop"; exit = st; rec.bars = j2 - fill + 1; break; }
        if (c >= tp) { rec.status = "tp"; exit = tp; rec.bars = j2 - fill + 1; break; }
      }
      if (!exit) {
        var lastIdx = Math.min(ks.length, fill + hold) - 1;
        exit = +ks[lastIdx].close;
        rec.status = "expire"; rec.bars = lastIdx - fill + 1;
      }
      rec.exit = +exit.toFixed(3);
      rec.r = +(((exit - entry) / risk)).toFixed(2);
      rec.note = rec.note || (rec.status === "stop" ? "收盘破止损" : rec.status === "tp" ? "收盘达目标" : "持有到期");
    }
    return { rows: out, win: win, hold: hold };
  }

  /* 汇总：胜率 / 平均 R / 期望，分母只算 fill 的（no_fill 与 not_judged 不进分母） */
  function summary(rows) {
    var s = { n: (rows || []).length, fill: 0, tp: 0, stop: 0, expire: 0, no_fill: 0, not_judged: 0, rSum: 0, rN: 0 };
    var i, x;
    for (i = 0; i < s.n; i++) {
      x = rows[i]; if (!x) continue;
      if (x.status === "tp" || x.status === "stop" || x.status === "expire") {
        s.fill++;
        if (x.status === "tp") s.tp++;
        else if (x.status === "stop") s.stop++;
        else s.expire++;
        if (x.r !== null && isFinite(x.r)) { s.rSum += x.r; s.rN++; }
      } else if (x.status === "no_fill") s.no_fill++;
      else s.not_judged++;
    }
    s.winRate = s.rN ? +(rows.filter(function (x) {
      return x && (x.status === "tp" || x.status === "stop" || x.status === "expire") && x.r !== null && x.r > 0;
    }).length / s.rN).toFixed(4) : null;   /* 严格胜率：按真实 R>0 计，不看是不是止损 */
    s.notStopRate = s.fill ? +(((s.tp + s.expire) / s.fill)).toFixed(4) : null;   /* 非止损率（旧口径，保留对照） */
    s.tpRate = s.fill ? +(s.tp / s.fill).toFixed(4) : null;
    s.avgR = s.rN ? +(s.rSum / s.rN).toFixed(3) : null;
    s.expectancy = s.avgR;
    return s;
  }

  /* ---------------- 内置战法建议（只提示，不改判据） ----------------
     门槛：可判定样本（fill）≥ 30 才给建议；不足只报「样本不足」，不拿 5 条数据改参数。 */
  var MIN_N = 30;
  function advise(rows, opt) {
    opt = opt || {};
    var minN = opt.minN || MIN_N;
    var by = {}, i, x, k;
    for (i = 0; i < (rows || []).length; i++) {
      x = rows[i]; if (!x) continue;
      k = String(x.src || "未标战法");
      if (!by[k]) by[k] = [];
      by[k].push(x);
    }
    var out = [];
    Object.keys(by).forEach(function (kk) {
      var sm = summary(by[kk]);
      var wr = (sm.winRate === null) ? "—" : (sm.winRate * 100).toFixed(1) + "%";
      var verdict, why;
      if (sm.fill < minN) { verdict = "样本不足"; why = "可判定 " + sm.fill + " 条 < 门槛 " + minN + "，不下结论"; }
      else if (sm.avgR !== null && sm.avgR <= 0) {
        /* 这一条是踩过的坑：只看「非止损率」会得出 88% 胜率的假象，平均 R 却是负的——
           赢的时候赚 0.2R、亏的时候亏 1R，数学期望不成立。所以降权看的是 R，不是胜率。 */
        verdict = "降权";
        why = "平均 R " + sm.avgR + " ≤ 0：胜率 " + wr + " 但赢的小亏的大（非止损率 "
          + (sm.notStopRate === null ? "—" : (sm.notStopRate * 100).toFixed(1) + "%") + "），期望不成立（" + sm.fill + " 条）";
      }
      else if (sm.avgR !== null && sm.avgR < 0.3) { verdict = "观察"; why = "平均 R " + sm.avgR + " < 0.3，未过成本线（" + sm.fill + " 条，胜率 " + wr + "）"; }
      else { verdict = "保持"; why = "平均 R " + sm.avgR + "、胜率 " + wr + "（" + sm.fill + " 条）"; }
      out.push({ src: kk, verdict: verdict, why: why, sum: sm });
    });
    out.sort(function (a, b) { return (b.sum.fill || 0) - (a.sum.fill || 0); });
    return { rows: out, minN: minN, note: "建议只作提示：改内置战法的参数与权重必须人工确认，本模块不自动改判据。" };
  }

  /* ---------------- R 分布诊断（v1.60.633 真实数据发现） ----------------
     29 只真实日线 × 3 个截断视角跑出来的 67 条结构计划里，目标位距买区普遍只有 1R 以内：
     止盈 11 条平均 R 仅 0.2 左右，止损 6 条却是 -1R，所以「胜率 54%、平均 R -0.015」。
     这条不是行情问题，是「买区取回踩位、目标取中枢上沿」的结构性不对称，必须单独报出来。 */
  function rDiag(rows) {
    var bins = { "<0.5": 0, "0.5-1": 0, "1-2": 0, ">=2": 0 }, pts = [], i, x, r;
    for (i = 0; i < (rows || []).length; i++) {
      x = rows[i]; if (!x || x.r === null || !isFinite(x.r)) continue;
      r = +x.r; pts.push(r);
      if (r < 0.5) bins["<0.5"]++; else if (r < 1) bins["0.5-1"]++; else if (r < 2) bins["1-2"]++; else bins[">=2"]++;
    }
    var n = pts.length, ge1 = bins["1-2"] + bins[">=2"];
    return { n: n, bins: bins, ge1: ge1, ge1Rate: n ? +(ge1 / n).toFixed(4) : null,
      thin: n >= 20 && (ge1 / n) < 0.4,
      note: n < 20 ? "样本 " + n + " 条 < 20，不下分布结论"
        : (n && (ge1 / n) < 0.4
          ? "R≥1 只占 " + ((ge1 / n) * 100).toFixed(1) + "%：目标位普遍偏近，止盈空间小于止损空间，建议人工复核目标口径"
          : "R≥1 占 " + ((ge1 / n) * 100).toFixed(1) + "%，R 结构正常") };
  }

  root.SYNC = {
    VER: VER, MAGIC: MAGIC, PREFIX: PREFIX, MIN_N: MIN_N,
    buildBundle: buildBundle, encode: encode, decode: decode, preview: preview, merge: merge,
    history: history, conflicts: conflicts, rollback: rollback,
    perf: perf, replay: replay, summary: summary, advise: advise, rDiag: rDiag,
    keys: { custom: K_CUSTOM, signal: K_SIGNAL, log: K_LOG, conflict: K_CONF },
    _b64: { enc: b64enc, dec: b64dec }, _normText: normText, _sigKey: sigKey
  };
})(typeof window !== "undefined" ? window : this);
