/* 同花顺金融数据 API 适配层（Hithink Financial-API，2026-12-18 开源）
   官方文档：https://fuyao.aicubes.cn/docs   Base：https://fuyao.aicubes.cn
   鉴权：请求头 X-api-key（与同花顺账号绑定，在 /admin/ 签发）
   本层只做「契约转换」：thscode 归一、URL 拼装、ApiResponse 信封解析、K 线 → CSV。
   不做缓存、不做重试、不改任何结构判据；失败一律把服务器原文 message 交给上层。 */
(function () {
  var HOST = "https://fuyao.aicubes.cn";
  var ERR = {
    "1001": "缺参数（服务器说：{m}）",
    "1002": "参数格式不对（{m}）",
    "1003": "参数越界：历史窗口超过 10 年，或 limit 非法（{m}）",
    "2001": "未认证：X-api-key 缺失或无效（{m}）",
    "2003": "Key 无效或无权限（{m}）——请到 fuyao.aicubes.cn/admin/ 确认 Key 与能力权限",
    "3001": "标的不存在（{m}）",
    "3002": "数据未就绪（{m}）",
    "3004": "该标的类型不支持此能力（{m}）",
    "4001": "触发限流（{m}）：秒限就退避，日限今天别再试",
    "5001": "服务内部错误（{m}）",
    "5002": "上游超时（{m}）",
    "5003": "数据源不可用（{m}）"
  };

  /* 601398 → 601398.SH；000001 → 000001.SZ；8/4 开头 → .BJ；港美不支持（API 只覆盖 A 股） */
  function thscode(code) {
    var c = String(code || "").trim();
    var m = c.match(/^(sh|sz|bj)(\d{6})$/i);
    if (m) return m[2] + "." + m[1].toUpperCase();
    /* 已是接口原生写法（600519.SH / 000001.SZ / 830799.BJ）就原样返回，
       否则用户从同花顺页面复制过来的代码会被再拼一次后缀。 */
    m = c.match(/^(\d{6})\.(SH|SZ|BJ)$/);
    if (m) return m[1] + "." + m[2];
    m = c.match(/^(\d{6})$/);
    if (!m) return "";
    var d = m[1];
    if (/^(6|9)/.test(d)) return d + ".SH";
    if (/^(0|2|3)/.test(d)) return d + ".SZ";
    if (/^(4|8)/.test(d)) return d + ".BJ";
    return d + ".SZ";
  }
  function isA(code) { return /^(sh|sz|bj)\d{6}$/i.test(String(code || "").trim()); }

  function snapUrl(codes) {
    return HOST + "/api/a-share/prices/snapshot?thscodes=" + encodeURIComponent(String(codes || ""));
  }
  function histUrl(code, startMs, endMs, adjust) {
    var q = "?thscode=" + encodeURIComponent(thscode(code)) +
      "&interval=1d" +
      "&start=" + Math.round(startMs) +
      "&end=" + Math.round(endMs) +
      "&adjust=" + (adjust || "forward");
    return HOST + "/api/a-share/prices/historical" + q;
  }
  /* 历史窗口：N 根日线大约需要 N×1.6 个自然日，至少 60 天；上限 10 年（接口硬约束） */
  function spanMs(n, nowMs) {
    var days = Math.min(3650, Math.max(60, Math.ceil((n || 320) * 1.6)));
    return { start: (nowMs || Date.now()) - days * 86400000, end: nowMs || Date.now() };
  }

  /* 批量历史 K 线：GET /api/a-share/prices/historical-batch
     单次最多 10 个代码、支持 1d/1w/1mo、窗口 ≤10 年、所有代码共用同一组查询条件。
     用于选股/战法批量扫描时一次性预取，避免逐只打 200 次请求。 */
  function batchUrl(codes, startMs, endMs, adjustMs, interval) {
    return HOST + "/api/a-share/prices/historical-batch" +
      "?thscodes=" + encodeURIComponent(String(codes || "")) +
      "&interval=" + (interval || "1d") +
      "&start=" + Math.round(startMs) +
      "&end=" + Math.round(endMs) +
      "&adjust=" + (adjustMs || "forward");
  }
  /* 按 10 个一组切块；重复代码去重（接口按去重前数量计额度，重复会白占名额） */
  function batchChunks(codes, max) {
    var lim = max || 10, seen = {}, out = [], cur = [];
    (codes || []).forEach(function (c) {
      var t = thscode(c);
      if (!t || seen[t]) return;
      seen[t] = 1;
      cur.push(t);
      if (cur.length >= lim) { out.push(cur); cur = []; }
    });
    if (cur.length) out.push(cur);
    return out;
  }
  /* 批量响应 → {thscode: csv}；空组（item 为空）不入表，
     上层就知道这只是「没取到」而不是「取到了 0 根」，不会拿空串当数据。 */
  function batchToCsvMap(data) {
    var map = {}, groups = (data && data.item) || [];
    groups.forEach(function (g) {
      if (!g || !g.thscode) return;
      var csv = toCsv({ item: g.item || [] });
      if (csv) map[g.thscode] = csv;
    });
    return map;
  }

  /* ApiResponse：{code,message,request_id,data}；非 0 抛错并带上服务器原文 */
  function parseEnv(text) {
    if (typeof text === "string") {
      try { text = JSON.parse(text); } catch (e) { throw new Error("响应不是 JSON：" + String(text).slice(0, 60)); }
    }
    if (!text || typeof text !== "object") throw new Error("响应为空");
    if (typeof text.code !== "number") throw new Error("不是同花顺 ApiResponse（缺 code）");
    if (text.code !== 0) {
      var tpl = ERR[String(text.code)] || "业务错误 {c}（{m}）";
      throw new Error(tpl.replace("{m}", text.message || "-").replace("{c}", text.code) + " · code=" + text.code);
    }
    if (!text.data || !Array.isArray(text.data.item)) throw new Error("业务成功但没有 item 数组");
    return text.data;
  }

  function pad2(x) { return (x < 10 ? "0" : "") + x; }
  /* 毫秒时间戳 → Asia/Shanghai 的 YYYY-MM-DD（不依赖运行环境时区） */
  function dateOf(ms) {
    var d = new Date(Math.round(ms) + 8 * 3600000);
    return d.getUTCFullYear() + "-" + pad2(d.getUTCMonth() + 1) + "-" + pad2(d.getUTCDate());
  }

  /* K 线 → "date,open,high,low,close,volume" CSV，与现有 parseKline 的兜底源口径一致。
     v1.60.619 实测口径差异：官方文档写明 volume 单位是「股」（示例 600519 单日 3,098,875 股），
     而本引擎 CSV 契约是「手」（新浪源在 parseKline 里统一 /100）。不换算会让成交量副图与
     战法1 的日线量能参考整体放大 100 倍，所以这里先 /100 再输出。 */
  function toCsv(data) {
    var items = (data && data.item) || [];
    var rows = items.filter(function (x) {
      return x && isFinite(x.date_ms) && isFinite(x.open_price) && isFinite(x.high_price)
        && isFinite(x.low_price) && isFinite(x.close_price);
    }).map(function (x) {
      return dateOf(x.date_ms) + "," + x.open_price + "," + x.high_price + "," +
        x.low_price + "," + x.close_price + "," +
        (isFinite(x.volume) ? Math.round(x.volume / 100) : 0);
    });
    return rows.length ? ("date,open,high,low,close,volume\n" + rows.join("\n")) : "";
  }

  function errText(code, message) {
    return (ERR[String(code)] || "业务错误 {c}（{m}）").replace("{m}", message || "-").replace("{c}", code);
  }

  var THS = {
    HOST: HOST, thscode: thscode, isA: isA, snapUrl: snapUrl, histUrl: histUrl, spanMs: spanMs,
    batchUrl: batchUrl, batchChunks: batchChunks, batchToCsvMap: batchToCsvMap,
    parseEnv: parseEnv, toCsv: toCsv, dateOf: dateOf, errText: errText, ERR: ERR
  };
  if (typeof window !== "undefined") window.THS = THS;
  if (typeof module !== "undefined" && module.exports) module.exports = THS;
})();
