/*!
 * lic.js — 授权与功能额度内核（v1.60.276 三档改版）
 * 纯逻辑、无 DOM 依赖，浏览器与 node 都能跑（UMD）。
 *
 * 三档（v1.60.276 起）：
 *   free  —— 免费版：结构分析可用，但级数、扫描规模、股评维度、复盘标的、进化中心受限；
 *            每日有固定次数配额（本地按自然日计数，隔日自动清零）。
 *   basic —— 基础授权：拿到原高级档的"量"上限制（40 板块 / 25 只建议 / 30 板块股评 /
 *            60 只 / 150 只复盘池 / 5 级联立 / 全市场股票池），但每日次数仍有限；
 *            龙虎榜·大宗明细与进化中心仍留给高级。
 *   pro   —— 高级授权：各项额度一律不限（内部按实现上限兜底，UI 显示"不限"）；
 *            到期日由授权码决定，FFFF = 永久。
 *   trial —— 试用：首次启动起 7 天，期间视同 pro（全部解锁），到期自动落回 free。
 *
 * 授权码与 Android 原生 License.java 完全同构：
 *   机器码前 8 位 + 等级 1 位 + 到期天数 4 位（2020-01-01 起，FFFF=永久）+ HMAC-SHA256 前 8 位
 *   共 21 位十六进制，按 4-4-4-4-5 分组。
 *   等级位：1 = pro（高级，历史码沿用），2 = basic（基础）。
 *   这里内置一份 SHA-256/HMAC 实现，用于桌面预览与离线自测与原生结果对齐；
 *   真机激活仍走原生桥（密钥在 APK 内，桌面版不含桥时只做只读校验）。
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.LICX = factory();
}(typeof self !== "undefined" ? self : this, function () {
  "use strict";

  var KEY_HEX = "E92FCC61EE6AF1147136CCD2B71144F6D73DDDF3129A7533D092084E5DBE9B01";
  var EPOCH_MS = Date.UTC(2019, 11, 31, 16, 0, 0); /* 2020-01-01 00:00 GMT+8 */
  var DAY_MS = 86400000;
  var TRIAL_DAYS = 7;

  /* ---------------- SHA-256 / HMAC（同步实现，只用于校验授权码） ---------------- */
  var K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];
  function sha256Bytes(bytes) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var l = bytes.length, withOne = l + 1, padLen = ((withOne + 8 + 63) >> 6) << 6;
    var m = new Uint8Array(padLen);
    m.set(bytes); m[l] = 0x80;
    var bitLen = l * 8, hiBits = Math.floor(bitLen / 4294967296), loBits = bitLen >>> 0;
    m[padLen - 8] = (hiBits >>> 24) & 255; m[padLen - 7] = (hiBits >>> 16) & 255;
    m[padLen - 6] = (hiBits >>> 8) & 255; m[padLen - 5] = hiBits & 255;
    m[padLen - 4] = (loBits >>> 24) & 255; m[padLen - 3] = (loBits >>> 16) & 255;
    m[padLen - 2] = (loBits >>> 8) & 255; m[padLen - 1] = loBits & 255;
    var w = new Int32Array(64);
    function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
    for (var off = 0; off < padLen; off += 64) {
      for (var i = 0; i < 16; i++) {
        w[i] = (m[off + i * 4] << 24) | (m[off + i * 4 + 1] << 16) | (m[off + i * 4 + 2] << 8) | m[off + i * 4 + 3];
      }
      for (i = 16; i < 64; i++) {
        var s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        var s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (i = 0; i < 64; i++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[i] + w[i]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var mj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + mj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = new Uint8Array(32);
    for (i = 0; i < 8; i++) { out[i * 4] = (H[i] >>> 24) & 255; out[i * 4 + 1] = (H[i] >>> 16) & 255; out[i * 4 + 2] = (H[i] >>> 8) & 255; out[i * 4 + 3] = H[i] & 255; }
    return out;
  }
  function asciiBytes(s) {
    var a = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i) & 255;
    return a;
  }
  function hex(b) {
    var s = "";
    for (var i = 0; i < b.length; i++) s += (b[i] < 16 ? "0" : "") + b[i].toString(16);
    return s.toUpperCase();
  }
  function hmacSha256Hex(keyAscii, msgAscii) {
    var block = 64, key = asciiBytes(keyAscii);
    if (key.length > block) key = sha256Bytes(key);
    var ipad = new Uint8Array(block), opad = new Uint8Array(block);
    for (var i = 0; i < block; i++) {
      var k = i < key.length ? key[i] : 0;
      ipad[i] = k ^ 0x36; opad[i] = k ^ 0x5c;
    }
    var inner = sha256Bytes(concat(ipad, asciiBytes(msgAscii)));
    return hex(sha256Bytes(concat(opad, inner)));
  }
  function concat(a, b) {
    var o = new Uint8Array(a.length + b.length);
    o.set(a); o.set(b, a.length);
    return o;
  }
  function mac8(payloadHex) { return hmacSha256Hex(KEY_HEX, payloadHex.toUpperCase()).slice(0, 8); }

  /* ---------------- 授权码 ---------------- */
  function fmt(norm) {
    return norm.slice(0, 4) + "-" + norm.slice(4, 8) + "-" + norm.slice(8, 12) + "-" + norm.slice(12, 16) + "-" + norm.slice(16, 21);
  }
  function dateOfDay(days) {
    var d = new Date(EPOCH_MS + days * DAY_MS);
    /* 按 GMT+8 输出，与原生 dateOfDay 一致 */
    var t = new Date(d.getTime() + 8 * 3600000);
    return t.getUTCFullYear() + "-" + pad2(t.getUTCMonth() + 1) + "-" + pad2(t.getUTCDate());
  }
  function pad2(n) { return n < 10 ? "0" + n : "" + n; }
  function todayDay(nowMs) { return Math.floor((nowMs - EPOCH_MS) / DAY_MS); }

  /** 校验授权码；machine 可带横线。返回 {ok, level, expire, reason, code} */
  function verify(input, machine, nowMs) {
    var now = nowMs || Date.now();
    var r = { ok: false, level: "", expire: "", reason: "", code: "" };
    if (!input) { r.reason = "授权码为空"; return r; }
    var norm = String(input).replace(/[-\s]/g, "").toUpperCase();
    if (!/^[0-9A-F]{21}$/.test(norm)) { r.reason = "格式不对：应为 21 位十六进制（XXXX-XXXX-XXXX-XXXX-XXXXX）"; return r; }
    var m8 = String(machine || "").replace(/-/g, "").toUpperCase();
    if (m8.length < 8) { r.reason = "本机机器码异常，无法校验"; return r; }
    if (norm.slice(0, 8) !== m8.slice(0, 8)) { r.reason = "授权码不是发给这台机器的（机器码不匹配）"; return r; }
    var payload = norm.slice(0, 13), mac = norm.slice(13, 21);
    if (mac !== mac8(payload)) { r.reason = "授权码校验失败（可能输入有误或被改过）"; return r; }
    var lv = payload.slice(8, 9);
    /* 1 = 高级授权（pro，历史码沿用）；2 = 基础授权（basic） */
    if (lv === "1") r.level = "pro";
    else if (lv === "2") r.level = "basic";
    else { r.reason = "授权等级无法识别（应为基础或高级授权）"; return r; }
    var expDays = parseInt(payload.slice(9, 13), 16);
    var today = todayDay(now);
    if (expDays !== 0xFFFF) {
      if (expDays < today) { r.reason = "授权已过期（到期日 " + dateOfDay(expDays) + "）"; r.expire = dateOfDay(expDays); return r; }
      r.expire = dateOfDay(expDays);
    } else {
      r.expire = "永久";
    }
    r.ok = true; r.code = fmt(norm);
    return r;
  }

  /* ---------------- 功能矩阵 ---------------- */
  /* 每个能力：free / basic / pro 三个上限；-1 = 不限；布尔 = 开关；quota:"day" 表示按自然日计数 */
  /* v1.60.276：三档授权（免费 / 基础授权 / 高级授权）
     免费档回到基线；基础授权 = 原高级档的数值额度；高级授权 = 全部不限（-1）。 */
  var MATRIX = {
    analyze_lv:       { free: 2,     basic: 5,    pro: 5,    label: "多级别联立级数" },
    scan_run:         { free: 3,     basic: 6,    pro: -1,   quota: "day", label: "选股扫描次数/日" },
    scan_sector:      { free: 3,     basic: 40,   pro: -1,   label: "单次扫描板块数" },
    scan_pick:        { free: 3,     basic: 25,   pro: -1,   label: "单次给出建议的个股数" },
    gp_run:           { free: 2,     basic: 4,    pro: -1,   quota: "day", label: "股评生成次数/日" },
    gp_dim:           { free: 3,     basic: 9,    pro: 12,   label: "股评维度数" },
    gp_sector:        { free: 2,     basic: 30,   pro: -1,   label: "股评板块数" },
    gp_stock:         { free: 4,     basic: 60,   pro: -1,   label: "股评个股数" },
    gp_main_detail:   { free: false, basic: false, pro: true, label: "龙虎榜/大宗明细" },
    review_pool:      { free: 5,     basic: 150,  pro: -1,   label: "复盘标的池只数" },
    evo_center:       { free: false, basic: false, pro: true, label: "进化中心（复核/建议/回滚/导出）" },
    doc_files:        { free: 3,     basic: 6,    pro: -1,   quota: "day", label: "文档阅读打开次数/日" },
    export_json:      { free: true,  basic: true, pro: true, label: "记录导出" },
    /* v1.60.641：别人的战法「每天自动到」（自动接收）定为高级授权能力。
       免费版与基础授权看不到这块卡片，也不会自动收；原因是这条链路会每天向外发起请求、
       并把别人上传的战法并入本机库——属于「持续联网 + 改本地战法库」，不适合默认开放。 */
    wf_pool:          { free: false, basic: false, pro: true, label: "别人的战法每天自动到（自动接收）" }
  };
  /* 高级授权"不限"在实现上的兜底上限：UI 显示"不限"，内部仍要有个数防止把界面/接口打爆 */
  var HARD = { scan_sector: 60, scan_pick: 50, gp_sector: 60, gp_stock: 100, review_pool: 500 };
  /* 搜索买点的股票池上限（不是一个独立配额，单独列出来便于页面与包检引用） */
  var POOL = { free: 200, basic: 6000, pro: 6000 };

  /* ---------------- 状态与配额 ---------------- */
  var LS_KEY = "licx.state.v1";
  var Q_KEY = "licx.quota.v1";
  var mem = { state: null, quota: null };

  function store() {
    try { return (typeof localStorage !== "undefined") ? localStorage : null; } catch (e) { return null; }
  }
  function readJson(k) {
    var s = store();
    if (!s) return mem[k === Q_KEY ? "quota" : "state"];
    try { return JSON.parse(s.getItem(k) || "null"); } catch (e) { return null; }
  }
  function writeJson(k, v) {
    var s = store();
    if (!s) { if (k === Q_KEY) mem.quota = v; else mem.state = v; return; }
    try { s.setItem(k, JSON.stringify(v)); } catch (e) { }
  }

  var state = { tier: "free", expire: "", machine: "", reason: "未激活", source: "default", trialEnd: "", trialLeftText: "" };

  function setState(o) {
    o = o || {};
    state = {
      tier: o.tier || (o.ok ? (o.level === "basic" ? "basic" : "pro") : (o.trialActive ? "trial" : "free")),
      expire: o.expire || "",
      machine: o.machine || state.machine || "",
      reason: o.reason || "",
      source: o.source || "native",
      trialEnd: o.trialEnd || "",
      trialLeftText: o.trialLeftText || ""
    };
    writeJson(LS_KEY, state);
    return state;
  }
  function restore() {
    var s = readJson(LS_KEY);
    if (s && s.tier) state = s;
    return state;
  }
  function tier() { return state.tier; }
  function isPro() { return state.tier === "pro" || state.tier === "trial"; }
  function isBasic() { return state.tier === "basic"; }
  function isTrial() { return state.tier === "trial"; }
  /** 已授权（基础或高级，含试用）；免费版为 false */
  function licensed() { return isPro() || isBasic(); }

  function rawCap(name, t) {
    var m = MATRIX[name];
    if (!m) return null;
    if (t === "pro" || t === "trial") return m.pro;
    if (t === "basic") return m.basic;
    return m.free;
  }
  /** 该能力在当前档位是否"不限"（-1） */
  function unlimited(name) { return rawCap(name, state.tier) === -1; }
  /** 实际上限值：数字 / 布尔 / null（未知能力）；-1 换算成实现兜底上限，可直接用于 slice/循环 */
  function cap(name) {
    var v = rawCap(name, state.tier);
    if (v === -1) return (HARD[name] !== undefined ? HARD[name] : 9999);
    return v;
  }
  /** 上限的展示文本：不限 / 数字 */
  function capText(name) {
    var v = rawCap(name, state.tier);
    if (v === -1) return "不限";
    if (v === true) return "有";
    if (v === false) return "—";
    return String(v);
  }
  /** 搜索买点股票池上限（随档位）；高级档在展示层按"不限"处理 */
  function pool() { return isPro() ? POOL.pro : (isBasic() ? POOL.basic : POOL.free); }
  function poolText() { return pool() >= 6000 ? "不限" : pool() + " 只"; }

  function todayStr(nowMs) {
    var t = new Date((nowMs || Date.now()) + 8 * 3600000);
    return t.getUTCFullYear() + "-" + pad2(t.getUTCMonth() + 1) + "-" + pad2(t.getUTCDate());
  }
  function quota(nowMs) {
    var q = readJson(Q_KEY) || {};
    var d = todayStr(nowMs);
    if (q.date !== d) { q = { date: d, used: {} }; writeJson(Q_KEY, q); }
    if (!q.used) q.used = {};
    return q;
  }
  /** 剩余次数：不限能力返回 Infinity；布尔能力返回 0/1 语义由 allow 处理 */
  function left(name, nowMs) {
    var m = MATRIX[name]; if (!m) return null;
    var raw = rawCap(name, state.tier), c = cap(name);
    if (raw === true || raw === -1) return Infinity;
    if (raw === false) return 0;
    if (!m.quota) return c;
    var q = quota(nowMs);
    return Math.max(0, c - (q.used[name] || 0));
  }
  function allow(name, nowMs) {
    var raw = rawCap(name, state.tier);
    if (raw === false) return false;
    if (raw === true || raw === -1) return true;
    var l = left(name, nowMs);
    return typeof l === "number" ? l > 0 : true;
  }
  /** 记账：返回 {ok, left, cap, reason} */
  function consume(name, nowMs, n) {
    var m = MATRIX[name];
    if (!m) return { ok: true, left: Infinity, cap: null, reason: "" };
    var raw = rawCap(name, state.tier), c = cap(name);
    if (raw === false) return { ok: false, left: 0, cap: 0, reason: "该功能需要高级授权" };
    if (raw === true || raw === -1) return { ok: true, left: Infinity, cap: raw, reason: "" };
    if (!m.quota) return { ok: true, left: c, cap: c, reason: "" };
    var q = quota(nowMs);
    var used = q.used[name] || 0;
    if (used + (n || 1) > c) return { ok: false, left: Math.max(0, c - used), cap: c, reason: "今日额度已用完（" + (isBasic() ? "基础授权" : "免费版") + " " + c + " 次/日）" };
    q.used[name] = used + (n || 1);
    writeJson(Q_KEY, q);
    return { ok: true, left: c - q.used[name], cap: c, reason: "" };
  }
  function resetQuota() { writeJson(Q_KEY, { date: todayStr(), used: {} }); }

  /* 试用期（原生负责写起点；桌面/预览用本地起点，保证同一套逻辑可测） */
  function trialFrom(startMs, nowMs) {
    var t = { start: startMs, end: startMs + TRIAL_DAYS * DAY_MS, active: false, leftMs: 0, leftText: "", endText: "" };
    t.leftMs = t.end - nowMs;
    t.active = t.leftMs > 0;
    var min = Math.floor(t.leftMs / 60000);
    t.leftText = t.leftMs <= 0 ? "已结束" : (min < 60 ? min + " 分钟" : (min < 1440 ? Math.floor(min / 60) + " 小时" : Math.floor(min / 1440) + " 天 " + Math.floor((min % 1440) / 60) + " 小时"));
    var d = new Date(t.end + 8 * 3600000);
    t.endText = d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate()) + " " + pad2(d.getUTCHours()) + ":" + pad2(d.getUTCMinutes());
    return t;
  }

  /** 与页面 LIC 对接：把原生返回的 {ok,level,expire,machine,trialActive,...} 归一成 tier */
  function fromNative(d) {
    d = d || {};
    if (d.ok) return setState({ tier: (d.level === "basic" ? "basic" : "pro"), expire: d.expire, machine: d.machine, reason: "", source: "native" });
    if (d.trialActive) return setState({ tier: "trial", machine: d.machine, trialEnd: d.trialEnd, trialLeftText: d.trialLeftText, reason: "试用中", source: "native" });
    return setState({ tier: "free", machine: d.machine, reason: d.reason || "未激活", source: "native" });
  }

  /** 给 UI 用的矩阵描述（三档） */
  function table() {
    var out = [];
    Object.keys(MATRIX).forEach(function (k) {
      var m = MATRIX[k];
      out.push({ key: k, label: m.label, free: m.free, basic: m.basic, pro: m.pro, quota: m.quota || "", now: cap(k), left: left(k), unlimited: unlimited(k) });
    });
    return out;
  }

  return {
    VERSION: "1.60.278",
    TRIAL_DAYS: TRIAL_DAYS,
    MATRIX: MATRIX,
    HARD: HARD,
    POOL: POOL,
    state: function () { return state; },
    restore: restore, setState: setState, fromNative: fromNative,
    tier: tier, isPro: isPro, isBasic: isBasic, isTrial: isTrial, licensed: licensed,
    cap: cap, capText: capText, unlimited: unlimited, pool: pool, poolText: poolText,
    allow: allow, left: left, consume: consume, quota: quota, resetQuota: resetQuota,
    verify: verify, trialFrom: trialFrom, table: table,
    _sha256: sha256Bytes, _mac8: mac8, _fmt: fmt, _dateOfDay: dateOfDay, _todayDay: todayDay
  };
}));
