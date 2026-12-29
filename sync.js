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

  /* 结构型战法识别（v1.60.635；v1.60.636 起只用来标「翻不动的那批」）：
     别人的战法大量用缠论语言写（「回抽到中枢上沿 ZG 附近」「不破 ZG」），旧的 WF.parseText
     只认横截面数值条件，这些必然 0 条 conds，同步进来等于一条死战法。
     v1.60.636 给 WF 加了 board 条件（中枢几何：回抽不破 ZG / 三买 / 中枢上移 / 上破中枢 / 中枢内），
     能翻的都进扫描器；这个正则现在只兜住翻不动的（跨级别、纯描述），用来在界面上如实标出来。 */
  var STRUCT_RX = /中枢|上沿|下沿|ZG|ZD|GG|DD|三买|三卖|二买|二卖|一买|一卖|背驰|盘整|笔|线段|分型|回抽|回踩|离开段|区间套/;
  function isStructText(t) { return STRUCT_RX.test(String(t || "")); }

  /* 「不操作」类句子（v1.60.639 真数据验证抓到的缺陷）：
     parseText 只要句子里出现「缩量」就解析出 {type:"shrink"}，于是随笔
     「大盘缩量我就休息」同步进来被标成 cond（可扫描），扫描器就拿它去筛 49 只票、
     「命中 20 多只」——用户看到的是「别人的战法在我这儿天天出信号」，实际那是句闲话。
     判据：句子里出现「休息 / 不参与 / 观望 / 空仓 / 不动 / 算了 / 看看」这类**否定交易动作**的词，
     就把解析出的条件撤掉、保留原文当笔记（unparsed 留证据），绝不静默丢句子。
     只作用于同步进来的外部战法；本地 parseText 语义不动（避免影响既有扫描口径）。 */
  var NOACT_RX = /休息|不参与|不动手|不操作|空仓|观望|看看再说|先看着|算了|歇着|空着仓/;

  /* ---------------- 归一化与去重键 ---------------- */
  function normText(t) { return String(t || "").replace(/[\s，,。;；、:：'"“”]/g, "").toLowerCase(); }
  function sigKey(r) { return [String(r.code || ""), String(r.day || ""), String(r.mod || "")].join("|"); }

  /* 代码键容错（v1.60.635）：导出时 pickSignal 把 code 剥成 6 位（600519），
     而调用方手里的 K 线表可能是 600519 / sh600519 / 600519.SH 三种写法。
     旧实现只认完全相等，真实表现是「同步进来 22 条、复算 22 条全 not_judged：
     无该代码 K 线」——用户以为行情没拉到，其实是键没对上，整条复算链路等于空转。 */
  function keyVariants(code) {
    var raw = String(code == null ? "" : code).trim().toUpperCase();
    if (!raw) return [];
    var bare = raw.replace(/^(SH|SZ|BJ)/, "").replace(/\.(SH|SZ|BJ)$/, "");
    /* 顺序固定：先 6 位裸码（导出包里就是这个写法），再各种带前缀写法，最后放原始串。
       这样 600519 / sh600519 / 600519.SH 三种入参得到的变体集合完全一致，
       比对不会因为大小写或前缀差异漏掉——变体集合本身就是「同一个代码」的等价类。 */
    var out = [bare], seen = {}, u = [], i;
    if (bare !== raw) out.push(raw);
    if (/^\d{6}$/.test(bare)) {
      var pre = /^[69]/.test(bare) ? "SH" : (/^[48]/.test(bare) ? "BJ" : "SZ");
      out.push(pre + bare, pre.toLowerCase() + bare, bare + "." + pre, bare + "." + pre.toLowerCase());
    }
    for (i = 0; i < out.length; i++) if (out[i] && !seen[out[i]]) { seen[out[i]] = 1; u.push(out[i]); }
    return u;
  }
  function pickKlines(klinesByCode, code) {
    if (!klinesByCode) return null;
    var v = keyVariants(code), i, a;
    for (i = 0; i < v.length; i++) {
      a = klinesByCode[v[i]];
      if (a && a.length) return a;
    }
    var keys = Object.keys(klinesByCode);
    for (i = 0; i < keys.length; i++) {
      var kv = keyVariants(keys[i]);
      if (kv.indexOf(v[0]) >= 0) { a = klinesByCode[keys[i]]; if (a && a.length) return a; }
    }
    return null;
  }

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
    /* 共识（v1.60.635）：同代码 + 同一天 + 同模块被另一个来源独立得出，不能当「重复」静默丢掉。
       两个人独立给出同一结论，比单条记录强得多；旧实现直接 skip，等于把最有价值的信号扔了。
       dup 仍是「跳过数」（界面沿用），agree 里带明细，由 merge 落成 agree/froms 计数。 */
    var sgNew = [], sgDup = 0, sgAgree = [];
    for (i = 0; i < bundle.signals.length; i++) {
      var sgi = bundle.signals[i], kk = sigKey(sgi);
      if (have[kk]) {
        sgDup++;
        sgAgree.push({ key: kk, code: sgi.code, day: sgi.day || "", mod: sgi.mod || "",
          src: sgi.src || "", from: bundle.from, why: "同代码同日同模块本地已有" });
      } else { sgNew.push(sgi); have[kk] = 1; }
    }
    return { ok: true, from: bundle.from, at: bundle.at,
      strategies: { add: stNew, dup: stDup, conflict: stConf },
      signals: { add: sgNew, dup: sgDup, agree: sgAgree },
      summary: { stAdd: stNew.length, stDup: stDup.length, stConf: stConf.length,
        sgAdd: sgNew.length, sgDup: sgDup, sgAgree: sgAgree.length } };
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
      /* 声明「不参与」的句子不进扫描器（v1.60.639）：把解析出的条件撤回，原文留进 unparsed */
      if (conds.length && NOACT_RX.test(String(s.text || ""))) {
        un = un.concat([String(s.text || "")]);
        conds = [];
      }
      cu.push({ key: s.key, name: s.name, text: s.text, conds: conds, unparsed: un,
        /* kind（v1.60.635）：cond=能进扫描器的条件型；struct=缠论结构语言（中枢/ZG/三买…），
           解析器表达不了，只能当人工判定参照；note=纯笔记。界面必须把这三类分开显示，
           否则用户会以为「战法已同步、扫描器会用」，其实一条都判不了。 */
        kind: conds.length ? "cond" : (isStructText(s.text) ? "struct" : "note"),
        auto: !!conds.length,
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
        basis: s.basis || "", times: 1, dh: null, syncFrom: bundle.from,
        /* froms 从落库这一刻就带上来源，否则「来源数」只在发生共识后才出现，
           评分卡的「几个来源」会永远少数一个（v1.60.635 真实数据验证抓到）。 */
        froms: (Array.isArray(s.froms) ? s.froms.slice(0) : (bundle.from ? [String(bundle.from)] : [])),
        agree: (+s.agree || 1) });
    }
    if (sig.length > 900) sig = sig.slice(sig.length - 900);
    /* 共识落库（v1.60.635）：preview 判为「重复」的记录，如果是另一个来源独立给出的，
       就地累加 agree（从 1 起）与 froms，而不是什么都不做。这样「三个人都在这只票上给了
       同一天的买点」会变成 agree=3，进 summary / score 后能作为加权证据，而不是被静默吞掉。 */
    var agreeN = 0;
    for (i = 0; i < pv.signals.agree.length; i++) {
      var ak = pv.signals.agree[i].key, f0 = String(bundle.from || "外部用户"), q;
      for (q = sig.length - 1; q >= 0; q--) {
        if (!sig[q] || sigKey(sig[q]) !== ak) continue;
        var fs0 = Array.isArray(sig[q].froms) ? sig[q].froms.slice(0) : [];
        /* v1.60.637：同一个来源重复导入（force 重收 / 同一个包被收两次）不能涨共识。
           635 的写法是「不管来源是否已在内，agree 都 +1」，结果「每天自动收」把同一批包
           重收三遍，共识就从 3 涨到 9——数字越收越大，含义却没有变。 */
        if (fs0.indexOf(f0) >= 0) break;
        sig[q].agree = (+sig[q].agree || 1) + 1;
        fs0.push(f0);
        sig[q].froms = fs0;
        /* 时间段也要留：两次共识相隔多久，决定这算「同一波行情」还是「分两次独立判断」 */
        sig[q].agreeAt = (Array.isArray(sig[q].agreeAt) ? sig[q].agreeAt.slice(-8) : []).concat([stamp]);
        agreeN++;
        break;
      }
    }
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
      sgAdd: pv.summary.sgAdd, sgDup: pv.summary.sgDup, sgAgree: agreeN,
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
      rec = { code: r && r.code, day: r && r.day, src: (r && r.src) || "", mod: (r && r.mod) || "",
        agree: (r && +r.agree) || 1, froms: (r && r.froms) || (r && r.syncFrom ? [r.syncFrom] : []),
        status: "not_judged", r: null, note: "" };
      out.push(rec);
      if (!r || !r.code || !r.day) { rec.note = "缺代码或日期"; continue; }
      ks = pickKlines(klinesByCode, r.code);
      if (!ks || !ks.length) {
        rec.note = "无该代码 K 线（已试 " + keyVariants(r.code).length + " 种键写法，表里共 "
          + (klinesByCode ? Object.keys(klinesByCode).length : 0) + " 个代码）";
        continue;
      }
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
    var s = { n: (rows || []).length, fill: 0, tp: 0, stop: 0, expire: 0, no_fill: 0, not_judged: 0, rSum: 0, rN: 0, agreeN: 0 };
    var i, x;
    for (i = 0; i < s.n; i++) {
      x = rows[i]; if (!x) continue;
      if ((+x.agree || 1) > 1) s.agreeN++;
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

  /* ---------------- 战法评分卡（v1.60.635） ----------------
     这是「同步回来用于分析调整和内置战法」的落点：把本地 + 同步进来的记录按战法名聚起来，
     用真实 K 线逐条复算，给出样本量 / 严格胜率 / 平均 R / R≥1 占比 / 来源数 / 共识条数，
     再判「可晋升内置候选 / 观察 / 不晋升 / 样本不足」。
     门槛是三道同时满足才算 A：可判定 ≥30 条、平均 R ≥ 0.3、来源 ≥2 个。
     只有走到 A 档，外部战法才谈得上进内置库；拼接进 wf.js 一律人工确认，本模块不写模板。 */
  function pct(v) { return (v === null || v === undefined || !isFinite(v)) ? "—" : (v * 100).toFixed(1) + "%"; }
  function score(klinesByCode, opt) {
    opt = opt || {};
    var minN = opt.minN || MIN_N, minR = (opt.minR === undefined ? 0.3 : opt.minR), minSrc = opt.minSrc || 2;
    var rows = localSignals(), i, x, by = {}, ord = [];
    for (i = 0; i < rows.length; i++) {
      x = rows[i]; if (!x || !x.code) continue;
      var k = String(x.src || "未标战法");
      if (!by[k]) { by[k] = { recs: [], froms: {} }; ord.push(k); }
      by[k].recs.push(x);
      /* 来源口径：froms 里的外部别名优先；只有 syncFrom 的按它算；本地自产的记「本机」。
         少了「本机」这一档，本地攒了 100 条记录也会因为「来源数 0 < 2」永远评不到 A 档，
         等于把自己跑出来的成绩不算成绩。 */
      var fs0 = Array.isArray(x.froms) ? x.froms.filter(Boolean) : [];
      if (!fs0.length) fs0 = x.syncFrom ? [String(x.syncFrom)] : ["本机"];
      fs0.forEach(function (f) { by[k].froms[String(f)] = 1; });
    }
    var out = [];
    for (i = 0; i < ord.length; i++) {
      var k2 = ord[i], b = by[k2];
      var rp = replay(b.recs, klinesByCode, opt);
      var sm = summary(rp.rows), rd = rDiag(rp.rows);
      var srcN = Object.keys(b.froms).length;
      var agN = b.recs.filter(function (r) { return (+r.agree || 1) > 1; }).length;
      var grade, verdict, why;
      if (sm.fill < minN) { grade = "—"; verdict = "样本不足"; why = "可判定 " + sm.fill + " 条 < 门槛 " + minN + "，不下结论"; }
      else if (sm.avgR === null || sm.avgR < 0) { grade = "C"; verdict = "不晋升"; why = "平均 R " + sm.avgR + " < 0：胜率 " + pct(sm.winRate) + " 但赢的小亏的大"; }
      else if (sm.avgR < minR) { grade = "B"; verdict = "观察"; why = "平均 R " + sm.avgR + " < 门槛 " + minR + "，未过成本线"; }
      else if (srcN < minSrc) { grade = "B"; verdict = "观察"; why = "平均 R " + sm.avgR + " 达标，但只有 " + srcN + " 个来源（需 ≥" + minSrc + "）"; }
      else { grade = "A"; verdict = "可晋升内置候选"; why = "平均 R " + sm.avgR + "、胜率 " + pct(sm.winRate) + "、" + srcN + " 个来源、可判定 " + sm.fill + " 条"; }
      out.push({ src: k2, grade: grade, verdict: verdict, why: why, n: sm.n, fill: sm.fill,
        winRate: sm.winRate, avgR: sm.avgR, ge1Rate: rd.ge1Rate, thin: !!rd.thin,
        sources: srcN, froms: Object.keys(b.froms), agree: agN, diag: rd.note, sum: sm });
    }
    out.sort(function (a, b2) {
      var ga = a.grade === "A" ? 3 : (a.grade === "B" ? 2 : (a.grade === "C" ? 1 : 0));
      var gb = b2.grade === "A" ? 3 : (b2.grade === "B" ? 2 : (b2.grade === "C" ? 1 : 0));
      return gb - ga || (b2.fill - a.fill);
    });
    return { rows: out, minN: minN, minR: minR, minSrc: minSrc,
      note: "评分只作提示：晋升内置要人工确认，本模块不会自动改内置战法与判据。" };
  }

  /* ---------------- R 分布诊断 ----------------
     633 版把「R≥1 占比低」直接归因「目标位偏近」。635 用同一批真实样本做了口径 A/B
     （tools/_v635_ab.js，20 只 × 4 视角，三组取点各 59~80 条）：
       c1 窄买区(entry±0.5%)+plan.target : fill 43/80、胜率 51.2%、平均 R -0.019、R≥1 9.3%
       c2 宽买区(bandLo~bandHi)+tp1      : fill 47/62、胜率 38.3%、平均 R -0.216、R≥1 8.5%
       c3 宽买区 + tp2（目标拉远）        : fill 46/59、止盈只剩 1 条、平均 R -0.127、R≥1 15.2%
     目标拉远并没有救回来（tp 8→1、R 仍为负），真正拉开差距的是买区上沿：
     买区抬到 ZG 之上，入场价高了、止损距离仍那么远，R 被结构性地压小。
     所以这里不再断言「目标偏近」，而是把两个可能都摆出来，让人去查买区。 */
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
          ? "R≥1 只占 " + ((ge1 / n) * 100).toFixed(1) + "%：目标位普遍偏近是表象，先查买区上沿是否抬得过高"
            + "（入场价高、止损距离不变 → R 被压小），再查目标口径；"
            + "635 的真实 A/B 显示「把目标拉远」救不回来（止盈 8→1、平均 R 仍为负）"
          : "R≥1 占 " + ((ge1 / n) * 100).toFixed(1) + "%，R 结构正常") };
  }

  /* ================= v1.60.637 每日自动接收（不走同步码） =================
     633–636 的通道要人工复制粘贴同步码：能收，但没人天天愿意干这件事。用户要的是
     「内置定时任务，每天自动推送一次」——打开 App 自己就把池里新增的战法与记录收下来。

     数据端：一个静态 JSON 目录，任何 https 静态托管都能放（GitHub raw / Pages / jsDelivr / 自建）。
       pool/index.json   { v:1, at:"2026-12-25T09:00:00+08:00", packs:[ {file,from,date,st,sg,sig} ] }
       pool/<file>.json  与 buildBundle() 输出同构的包（decode 直接能吃）
     index 顶层若直接是 {"magic":"CTSYNC",...}，就按「单包源」处理，不必建目录。

     节流（「每天一次」的落点，全部写在 ct_sync_pull_st 里）：
       · 同一天成功收过（ok=true 且 day 相同）→ 再调直接跳过，不发请求、不重复合并
       · 跨天（本地日期变了）→ 必收
       · 失败不写「今天已收」→ 下次打开会自动重试，失败原因留在状态里给用户看
       · 已收过的包按 file+sig 记账，池里没更新就不再重复拉（force 可强制重收）

     纪律：
       · 只追加（merge mode=append）——冲突保留本地、不 replace、绝不改内置战法判据
       · index 里最多 12 个包、单包 >2MB 直接拒，防拉爆内存
       · 只接受 http(s)://，拒绝 file:// 与 data:（否则一个坏 index 就能读本地文件）
       · 网络通道复用 app.js 的 rawFetch（EXE 走 __winFetch 原生桥，Android 走原生桥、失败自动 fetch 兜底）
     边界（必须对用户说清楚）：App 是本地 WebView，没有后台服务。所谓「每天一次」= 当天第一次
     打开 App 自动收一次 + App 开着时每 30 分钟检查是否跨天；关掉 App 不会有后台进程去拉。 */
  var K_PULL_CFG = "ct_sync_pull_cfg";
  var K_PULL_ST = "ct_sync_pull_st";
  var DEFAULT_POOL = "https://raw.githubusercontent.com/dugumona/chan-web/master/pool/index.json";
  var MAX_PACKS = 12;
  var MAX_PACK_BYTES = 2 * 1024 * 1024;

  function pad2(n) { return (n < 10 ? "0" : "") + n; }
  function _dstr(d) {
    d = d || new Date();
    return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate());
  }
  function _hms(ts) {
    if (!ts) return "—";
    var d = new Date(ts);
    return pad2(d.getHours()) + ":" + pad2(d.getMinutes());
  }
  function pullCfg() {
    var c = rd(K_PULL_CFG, null) || {};
    return {
      url: String(c.url || DEFAULT_POOL),
      on: c.on !== false,
      at: /^([01]\d|2[0-3]):[0-5]\d$/.test(String(c.at || "")) ? String(c.at) : "09:00",
      timeoutMs: (+c.timeoutMs || 20000),
      mirror: c.mirror !== false
    };
  }
  function setPullCfg(o) {
    var c = pullCfg(), k;
    for (k in (o || {})) if (Object.prototype.hasOwnProperty.call(o, k)) c[k] = o[k];
    c.url = String(c.url || DEFAULT_POOL);
    c.on = c.on !== false;
    c.at = /^([01]\d|2[0-3]):[0-5]\d$/.test(String(c.at || "")) ? String(c.at) : "09:00";
    wr(K_PULL_CFG, c);
    return c;
  }
  function pullState() {
    var s = rd(K_PULL_ST, null);
    return (s && typeof s === "object") ? s : {};
  }
  function _pullWriteState(st) { wr(K_PULL_ST, st); return st; }

  /* 状态给界面用：一律返回可显示文本，别让 UI 自己猜字段 */
  function pullStatus() {
    var cfg = pullCfg(), st = pullState();
    var packs = st.files ? Object.keys(st.files).length : 0;
    var txt;
    if (!cfg.on) txt = "自动接收已关闭（不会再自动收别人的战法）";
    else if (!st.at) txt = "还没自动收过（下次打开 App 会收一次）";
    else if (st.ok) {
      var head = (_dstr() === (st.day || ""))
        ? ("今天已收（" + _hms(st.at) + "）：")
        : ("最近一次 " + _dstr(new Date(st.at)) + " " + _hms(st.at) + "：");
      txt = head + "战法 +" + (st.stAdd || 0) + " / 记录 +" + (st.sgAdd || 0)
        + (st.sgAgree ? "（" + st.sgAgree + " 条与他人结论一致）" : "")
        + (packs ? " · 已收 " + packs + " 个包" : "")
        + (st.src && !/^GitHub raw$/.test(String(st.src)) ? " · 走的是「" + st.src + "」" : "");
    } else {
      txt = "上次没收成（" + _dstr(new Date(st.at)) + " " + _hms(st.at) + "）：" + (st.err || "未知原因")
        + "；下次打开会自动重试";
    }
    return { on: cfg.on, url: cfg.url, atTime: cfg.at, day: st.day || "", at: st.at || 0, ok: !!st.ok,
      err: st.err || "", stAdd: st.stAdd || 0, sgAdd: st.sgAdd || 0, sgAgree: st.sgAgree || 0,
      packs: packs, today: (_dstr() === (st.day || "")), txt: txt,
      src: st.src || "", srcUrl: st.srcUrl || "", tries: st.tries || 0, mirror: cfg.mirror !== false };
  }

  function _absUrl(base, file) {
    if (/^https?:\/\//i.test(file)) return file;
    var u = String(base || "").replace(/[?#].*$/, "").replace(/\/[^\/]*$/, "/");
    return u + String(file).replace(/^\.?\//, "");
  }

  /* ===== v1.60.639 多源回退 =====
     为什么加：真机验证时 raw.githubusercontent.com 有一段时间整段超时（同一时刻 jsDelivr 1.1 秒可用），
     池本身没坏、代码也没坏，坏的是「只有一个源」。而「每天自动收一次」的机会只有一次，
     一个源不通就等于那天没收到——所以凡是 GitHub raw 形态的源，都自动配三个 jsDelivr 镜像。
     纪律：只在主源失败时才换下一个；换了哪个源要写进状态并在界面上说清楚，不静默。 */
  function _hostOf(u) { try { return String(u).replace(/^https?:\/\//i, "").split("/")[0].toLowerCase(); } catch (e) { return ""; } }
  function mirrorsOf(url) {
    url = String(url || "");
    var out = [], m;
    m = /^https?:\/\/raw\.githubusercontent\.com\/([^\/]+)\/([^\/]+)\/([^\/]+)\/(.+)$/i.exec(url);
    if (m) {
      var tail = m[4];
      ["cdn", "gcore", "fastly"].forEach(function (h) {
        out.push("https://" + h + ".jsdelivr.net/gh/" + m[1] + "/" + m[2] + "@" + m[3] + "/" + tail);
      });
      return out;
    }
    m = /^https?:\/\/(cdn|gcore|fastly)\.jsdelivr\.net\/gh\/([^@\/]+)\/([^@\/]+)@([^\/]+)\/(.+)$/i.exec(url);
    if (m) {
      out.push("https://raw.githubusercontent.com/" + m[2] + "/" + m[3] + "/" + m[4] + "/" + m[5]);
      ["cdn", "gcore", "fastly"].forEach(function (h) {
        if (h !== m[1]) out.push("https://" + h + ".jsdelivr.net/gh/" + m[2] + "/" + m[3] + "@" + m[4] + "/" + m[5]);
      });
    }
    return out;
  }
  function _srcLabel(u) {
    var h = _hostOf(u);
    if (!h) return "未知源";
    if (/jsdelivr\.net$/.test(h)) return "镜像 " + h.split(".")[0];
    if (/^raw\.githubusercontent\.com$/.test(h)) return "GitHub raw";
    if (/^raw\.giteeusercontent\.com$/.test(h)) return "Gitee raw";
    return h;
  }
  /* 按「主源 → 镜像」顺序取 index 文本；返回 {txt, url, src, tries, failed[]} */
  function _pullIndex(url, opt, cfg) {
    var base = opt.timeoutMs || cfg.timeoutMs || 20000;
    var cands = [{ url: url, src: _srcLabel(url) }];
    if (cfg.mirror !== false) {
      mirrorsOf(url).forEach(function (u) { cands.push({ url: u, src: _srcLabel(u) }); });
    }
    var i = 0, failed = [];
    function next() {
      if (i >= cands.length) {
        var msg = "主源与 " + (cands.length - 1) + " 个镜像都不通：" + failed.slice(0, 2).join(" / ");
        var e2 = new Error(msg); e2.failed = failed; return Promise.reject(e2);
      }
      var c = cands[i++], first = (i === 1);
      var t = first ? base : Math.min(base, 12000);
      return _fetchText(c.url, t, opt).then(function (txt) {
        if (!txt || !txt.length) { failed.push(c.src + " 空文本"); return next(); }
        return { txt: txt, url: c.url, src: c.src, tries: i, failed: failed.slice(0) };
      }, function (e) {
        failed.push(c.src + "：" + ((e && e.message) || e));
        return next();
      });
    }
    return next();
  }
  function _parseIndex(txt, baseUrl) {
    var o;
    try { o = JSON.parse(String(txt || "")); } catch (e) { return { err: "index 不是合法 JSON（前 40 字：" + String(txt || "").slice(0, 40) + "）" }; }
    if (!o || typeof o !== "object") return { err: "index 结构不对" };
    if (o.magic === MAGIC) return { single: o, at: "" };
    if (!Array.isArray(o.packs)) return { err: "index 里没有 packs 数组" };
    var list = [], i, p, file;
    for (i = 0; i < o.packs.length && list.length < MAX_PACKS; i++) {
      p = o.packs[i] || {};
      file = String(p.file || "");
      if (!file) continue;
      list.push({
        file: file, url: _absUrl(baseUrl, String(p.url || file)), from: String(p.from || ""), date: String(p.date || ""),
        st: +p.st || 0, sg: +p.sg || 0,
        sig: String(p.sig || (String(p.date || "") + "|" + (+p.st || 0) + "|" + (+p.sg || 0)))
      });
    }
    return { list: list, at: String(o.at || ""), total: o.packs.length };
  }

  /* 取文本：默认走 app.js 的 rawFetch；opt.fetchText 可注入（测试 / 预演用） */
  function _fetchText(url, timeoutMs, opt) {
    opt = opt || {};
    if (typeof opt.fetchText === "function") {
      return Promise.resolve().then(function () { return opt.fetchText(url, timeoutMs); });
    }
    return new Promise(function (res, rej) {
      var settled = false;
      function fin(t, e) { if (settled) return; settled = true; if (e) rej(e); else res(t); }
      var f = root.rawFetch;
      if (typeof f !== "function") { fin(null, new Error("当前环境没有网络通道（rawFetch 未加载，需要 App 内运行）")); return; }
      var timer = setTimeout(function () {
        fin(null, new Error("超时 " + Math.round((timeoutMs || 20000) / 1000) + " 秒"));
      }, (timeoutMs || 20000) + 3000);
      try {
        f(url, timeoutMs || 20000, function (txt) {
          clearTimeout(timer);
          if (txt === null || txt === undefined) {
            var why = "";
            try { why = (root.RV_FETCH_ERR && root.RV_FETCH_ERR[url]) || ""; } catch (e) {}
            fin(null, new Error(why || "无返回（网络不通 / 域名被拒 / 被限流）"));
          } else fin(String(txt));
        });
      } catch (e) {
        clearTimeout(timer);
        fin(null, new Error("发起请求异常：" + ((e && e.message) || "未知")));
      }
    });
  }

  /* 收一次。opt: {force, dry, url, now, fetchText, timeoutMs}
     force=true 忽略「今天已收」与「这个包收过」；dry=true 只预演不写库不写状态
     并发保护（v1.60.639）：后台 3 秒 tick 与用户点「立即收一次」可能撞在同一秒，
     两次都去拉同一批包 → 后到者把记录全判成「重复」，读数直接变 0。
     所以同一时刻只放行一次真实拉取，后到的直接复用同一个 Promise。 */
  var _pullInflight = null;
  function pullOnce(opt) {
    opt = opt || {};
    if (_pullInflight) return _pullInflight;
    var cfg = pullCfg(), st = pullState();
    var today = _dstr(opt.now || new Date());
    var rec = {
      at: Date.now(), day: today, ok: false, skipped: false, reason: "", err: "", url: "",
      src: "", tries: 0, failedSrc: [],
      files: [], skippedFiles: [], bad: [], froms: [],
      stAdd: 0, sgAdd: 0, stDup: 0, sgDup: 0, sgAgree: 0, stConf: 0, dry: !!opt.dry
    };
    function done(skipReason) {
      if (skipReason) { rec.skipped = true; rec.reason = skipReason; return rec; }
      if (!rec.dry) {
        var seen = st.files || {};
        var i;
        for (i = 0; i < rec.files.length; i++) seen[rec.files[i].file] = rec.files[i].sig;
        _pullWriteState({
          day: rec.day, at: rec.at, ok: rec.ok, err: rec.err,
          stAdd: rec.stAdd, sgAdd: rec.sgAdd, sgAgree: rec.sgAgree, stConf: rec.stConf,
          packs: (rec.files.length || 0), files: seen,
          src: rec.src || "", srcUrl: rec.url || "", tries: rec.tries || 0
        });
        /* 让原生闹钟按「明天同一时刻」重排（Android 才有；EXE/浏览器 poolSyncAlarm 不存在） */
        try { if (typeof root.poolSyncAlarm === "function") root.poolSyncAlarm(true); } catch (e) {}
      }
      return rec;
    }
    if (!cfg.on && !opt.force) return Promise.resolve(done("自动接收已关闭（在「自动接收」里可以打开）"));
    if (st.ok && st.day === today && !opt.force) return Promise.resolve(done("今天已经收过（" + _hms(st.at) + "），同一天不重复收"));

    var url = String(opt.url || cfg.url || DEFAULT_POOL);
    if (!/^https?:\/\//i.test(url)) {
      rec.err = "源地址必须是 http(s)://（拒绝 " + url.slice(0, 24) + "）";
      return Promise.resolve(done());
    }
    rec.url = url;
    var seen0 = st.files || {};

    var chain = _pullIndex(url, opt, cfg).then(function (g) {
      var txt = g.txt, base = g.url;
      rec.url = base; rec.src = g.src; rec.tries = g.tries;
      if (!txt || !txt.length) throw new Error("index 是空文本");
      if (txt.length > MAX_PACK_BYTES) throw new Error("index 超过 2MB，拒绝解析");
      var ix = _parseIndex(txt, base);
      if (ix.err) throw new Error(ix.err);
      var jobs;
      if (ix.single) {
        jobs = [{ file: url, url: base, from: String(ix.single.from || "外部用户"), sig: String(ix.single.at || url) }];
      } else {
        if (!ix.list.length) throw new Error("index 里 packs 为空（没人发过包，或字段名不对）");
        jobs = ix.list;
      }
      var i = 0, hadErr = null;
      function next() {
        if (i >= jobs.length) return Promise.resolve();
        var j = jobs[i++];
        if (!opt.force && seen0[j.file] === j.sig) { rec.skippedFiles.push(j.file); return next(); }
        return _fetchText(j.url, opt.timeoutMs || cfg.timeoutMs, opt).then(function (t2) {
          if (!t2 || !t2.length) { rec.bad.push(j.file + "：空文本"); hadErr = hadErr || (j.file + " 是空文本"); return next(); }
          if (t2.length > MAX_PACK_BYTES) { rec.bad.push(j.file + "：超过 2MB"); hadErr = hadErr || (j.file + " 超过 2MB，已拒"); return next(); }
          var d = decode(t2);
          if (!d.ok) { rec.bad.push(j.file + "：" + d.err); hadErr = hadErr || (j.file + " " + d.err); return next(); }
          if (opt.dry) {
            var pv = preview(d.bundle), s = pv.summary;
            rec.stAdd += s.stAdd; rec.sgAdd += s.sgAdd; rec.sgAgree += (s.sgAgree || 0);
            rec.stDup += s.stDup; rec.sgDup += s.sgDup; rec.stConf += s.stConf;
            rec.files.push({ file: j.file, sig: j.sig, from: d.bundle.from });
            rec.froms.push(String(d.bundle.from || ""));
            return next();
          }
          var r = merge(d.bundle, { mode: "append" });
          if (!r.ok) { rec.bad.push(j.file + "：合并被拒 " + (r.err || "")); hadErr = hadErr || (j.file + " 合并被拒"); return next(); }
          rec.stAdd += r.rec.stAdd || 0; rec.sgAdd += r.rec.sgAdd || 0; rec.sgAgree += r.rec.sgAgree || 0;
          rec.stDup += r.rec.stDup || 0; rec.sgDup += r.rec.sgDup || 0; rec.stConf += r.rec.stConf || 0;
          rec.files.push({ file: j.file, sig: j.sig, from: d.bundle.from });
          rec.froms.push(String(d.bundle.from || ""));
          return next();
        }, function (e) {
          rec.bad.push(j.file + "：拉取失败 " + ((e && e.message) || e));
          hadErr = hadErr || (j.file + " 拉取失败：" + ((e && e.message) || e));
          return next();
        });
      }
      return next().then(function () {
        var got = rec.files.length, skipped = rec.skippedFiles.length;
        if (!got && !skipped) { rec.ok = false; rec.err = hadErr || "一个包都没收到"; return done(); }
        rec.ok = true;
        rec.err = got ? "" : (hadErr && rec.bad.length && !skipped ? hadErr : "");
        if (rec.bad.length) rec.err = (rec.err ? rec.err + "；" : "") + "跳过 " + rec.bad.length + " 个：" + rec.bad[0];
        return done();
      });
    }, function (e) {
      rec.ok = false;
      rec.err = "拉 index 失败：" + ((e && e.message) || e);
      return done();
    }).catch(function (e) {
      /* 兜底：index 坏 / packs 结构怪 / merge 抛异常，都只能让这一轮失败，
         绝不能把异常抛给调用方——那样「每天自动收」会变成每天弹一个红字。 */
      rec.ok = false;
      rec.err = rec.err || ("处理失败：" + ((e && e.message) || e));
      return done();
    });
    _pullInflight = chain;
    chain.then(function () { _pullInflight = null; }, function () { _pullInflight = null; });
    return chain;
  }

  /* App 内定时器用：只在跨天或今天还没收成时真的去拉，别每次 tick 都发请求。
     返回 pullOnce 的 Promise；调用方自己决定要不要重绘。 */
  function autoPull(opt) {
    opt = opt || {};
    /* v1.60.641：自动接收只对高级授权（含试用）开放。
       这里必须拦一次，不能只靠界面——Android 的系统闹钟（PoolTickReceiver）到点会直接叫
       __poolBgTick → autoPull，绕过所有界面；降级后旧的闹钟也可能还在。
       注意只拦「自动」这条路：pullOnce 仍是底层能力（界面在手动态时才用到，且同样有授权门）。 */
    try {
      if (root.LICX && typeof root.LICX.allow === "function" && !root.LICX.allow("wf_pool")) {
        return Promise.resolve({ at: Date.now(), day: _dstr(), ok: false, skipped: true,
          reason: "自动接收是高级授权功能（当前" + (root.LICX.isPro() ? "高级" : (root.LICX.isBasic() ? "基础" : "免费")) + "授权）" });
      }
    } catch (e) {}
    var st = pullState();
    if (!opt.force && st.ok && st.day === _dstr()) {
      return Promise.resolve({ ok: true, skipped: true, reason: "今天已收过" });
    }
    return pullOnce(opt);
  }

  root.SYNC = {
    VER: VER, MAGIC: MAGIC, PREFIX: PREFIX, MIN_N: MIN_N,
    buildBundle: buildBundle, encode: encode, decode: decode, preview: preview, merge: merge,
    history: history, conflicts: conflicts, rollback: rollback,
    perf: perf, replay: replay, summary: summary, advise: advise, rDiag: rDiag, score: score,
    pullOnce: pullOnce, autoPull: autoPull, pullStatus: pullStatus,
    pullCfg: pullCfg, setPullCfg: setPullCfg, pullState: pullState,
    mirrorsOf: mirrorsOf, srcLabel: _srcLabel,
    DEFAULT_POOL: DEFAULT_POOL, MAX_PACKS: MAX_PACKS, MAX_PACK_BYTES: MAX_PACK_BYTES,
    keys: { custom: K_CUSTOM, signal: K_SIGNAL, log: K_LOG, conflict: K_CONF, pullCfg: K_PULL_CFG, pullState: K_PULL_ST },
    _b64: { enc: b64enc, dec: b64dec }, _normText: normText, _sigKey: sigKey,
    _keyVariants: keyVariants, _pickKlines: pickKlines, _isStructText: isStructText,
    customList: localCustom
  };
})(typeof window !== "undefined" ? window : this);
