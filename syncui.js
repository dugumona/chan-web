/* ================= v1.60.633 战法同步面板（SyncUI） =================
   纯 DOM 渲染，逻辑全在 sync.js（SYNC）。战法页「①b 战法同步」卡片挂载点 id=wfSyncCard。
   设计口径：
     · 导出是「用户主动点」才生成，不在进页面时就算（同步码可能较长，且要用户填别名）；
     · 导入必须「先预览后合并」，预览把 新增 / 重复 / 冲突 分开列，冲突默认保留本地；
     · 表现表只统计本地已有的记录（含同步进来的），真 R 必须走 SYNC.replay 用真实 K 线算，
       本面板不显示「估算胜率」，避免把没算过的数字当结论。 */
(function (root) {
  "use strict";

  var doc = root.document;
  function $(id) { return doc ? doc.getElementById(id) : null; }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function setMsg(t, color) {
    var el = $("wfSyncMsg");
    if (!el) return;
    el.style.color = color || "#5f6368";
    el.innerHTML = t;
  }
  function cnt() {
    var s = root.SYNC;
    if (!s) return { st: 0, sg: 0 };
    var cu = 0, sg = 0, i;
    try { cu = JSON.parse(root.localStorage.getItem(s.keys.custom) || "[]").length || 0; } catch (e) { cu = 0; }
    try { sg = JSON.parse(root.localStorage.getItem(s.keys.signal) || "[]").length || 0; } catch (e) { sg = 0; }
    return { st: cu, sg: sg };
  }

  function head() {
    var c = cnt();
    var hs = root.SYNC ? root.SYNC.history() : [];
    var last = hs.length ? (new Date(hs[0].at).toLocaleString() + " · 来自 " + esc(hs[0].from)) : "还没有同步过";
    return '<div style="font-size:11px;color:#5f6368;line-height:1.7;margin-bottom:6px">'
      + "本机现有 <b>自定义战法 " + c.st + "</b> 个、<b>分析记录 " + c.sg + "</b> 条。"
      + '<br>上次同步：' + last
      + '<br><span style="color:#8a6d00">同步只带走代码 / 日期 / 买区 / 止损 / 目标 / 依据，'
      + '<b>不带持仓成本与股数</b>；对方也拿不到你的持仓。</span></div>';
  }

  function exportBlock() {
    return ''
      + '<div style="border:1px solid #e2e6ec;border-radius:8px;padding:8px;margin-bottom:8px;background:#fbfcfe">'
      + '<div style="font-size:11.5px;font-weight:700;color:#1a4b8c;margin-bottom:5px">① 导出（把本机战法与记录发给别人）</div>'
      + '<div style="display:flex;gap:6px;align-items:center;margin-bottom:6px">'
      + '<input id="wfSyncAlias" type="text" placeholder="你的别名（对方看到「来自 XXX」）" autocomplete="off"'
      + ' style="flex:1;height:32px;font-size:12px;box-sizing:border-box">'
      + '<button class="mini-btn" id="wfSyncGen" style="width:auto;height:32px;padding:0 10px;margin-top:0;font-size:12px">生成同步码</button>'
      + '</div>'
      + '<textarea id="wfSyncOut" rows="3" readonly placeholder="点「生成同步码」后，把这里的内容整段复制给对方"'
      + ' style="width:100%;box-sizing:border-box;font-size:11px;line-height:1.5;height:64px;font-family:monospace"></textarea>'
      + '<div style="display:flex;gap:6px;margin-top:6px">'
      + '<button class="mini-btn plain" id="wfSyncCopy" style="flex:1;width:auto;height:30px;margin-top:0;font-size:12px">复制同步码</button>'
      + '<button class="mini-btn plain" id="wfSyncCopyJson" style="flex:1;width:auto;height:30px;margin-top:0;font-size:12px">复制 JSON</button>'
      + '</div></div>';
  }

  function importBlock() {
    return ''
      + '<div style="border:1px solid #e2e6ec;border-radius:8px;padding:8px;margin-bottom:8px;background:#fbfcfe">'
      + '<div style="font-size:11.5px;font-weight:700;color:#1a4b8c;margin-bottom:5px">② 导入（收别人的战法与记录）</div>'
      + '<textarea id="wfSyncIn" rows="3" placeholder="把对方给的同步码（CTSYNC1:…）或 JSON 整段粘进来"'
      + ' style="width:100%;box-sizing:border-box;font-size:11px;line-height:1.5;height:64px;font-family:monospace"></textarea>'
      + '<div style="display:flex;gap:6px;margin-top:6px">'
      + '<button class="mini-btn plain" id="wfSyncPrev" style="flex:1;width:auto;height:32px;margin-top:0;font-size:12px">先预览</button>'
      + '<button class="mini-btn" id="wfSyncMerge" style="flex:1;width:auto;height:32px;margin-top:0;font-size:12px;padding:0">合并（追加）</button>'
      + '</div>'
      + '<div id="wfSyncPrevOut" style="font-size:11px;line-height:1.7;margin-top:6px;color:#3c4043"></div>'
      + '</div>';
  }

  function historyBlock() {
    var hs = root.SYNC ? root.SYNC.history() : [];
    var h = '<div style="border:1px solid #e2e6ec;border-radius:8px;padding:8px;margin-bottom:8px;background:#fbfcfe">'
      + '<div style="font-size:11.5px;font-weight:700;color:#1a4b8c;margin-bottom:5px">③ 同步历史（可回滚，只回滚同步进来的）</div>';
    if (!hs.length) h += '<div style="font-size:11px;color:#6b7078">还没有同步记录。</div>';
    else {
      h += '<div style="font-size:10.5px;color:#3c4043;line-height:1.9">';
      hs.slice(0, 6).forEach(function (r) {
        h += '<div style="border-bottom:1px dashed #e2e6ec;padding:3px 0">'
          + '<b>' + esc(new Date(r.at).toLocaleString()) + '</b> · 来自 ' + esc(r.from)
          + ' · 新增战法 ' + (r.stAdd || 0) + ' / 记录 ' + (r.sgAdd || 0)
          + ' · 跳过 ' + ((r.stDup || 0) + (r.sgDup || 0)) + ' · 冲突 ' + (r.stConf || 0)
          + (r.rolled ? ' · <span style="color:#8a6d00">已回滚</span>'
            : ' · <span style="color:#a8090b;cursor:pointer;text-decoration:underline" onclick="SyncUI.rollback(' + r.at + ')">回滚</span>')
          + '</div>';
      });
      h += "</div>";
    }
    h += "</div>";
    return h;
  }

  function perfBlock() {
    var p = root.SYNC ? root.SYNC.perf() : [];
    var h = '<div style="border:1px solid #e2e6ec;border-radius:8px;padding:8px;background:#fbfcfe">'
      + '<div style="font-size:11.5px;font-weight:700;color:#1a4b8c;margin-bottom:5px">④ 战法命中分布（本地台账，含同步进来的）</div>';
    if (!p.length) h += '<div style="font-size:11px;color:#6b7078">台账里还没有记录。</div>';
    else {
      h += '<div style="font-size:10.5px;color:#3c4043;line-height:1.85">';
      p.slice(0, 8).forEach(function (x) {
        h += '<div style="border-bottom:1px dashed #e2e6ec;padding:3px 0">'
          + '<b>' + esc(x.mod || "—") + "｜" + esc(x.src || "未标战法") + '</b>'
          + ' · 命中 ' + x.n + ' 条 / ' + x.codes + ' 只'
          + (x.first ? ' · ' + esc(x.first) + " ~ " + esc(x.last) : "") + "</div>";
      });
      h += '</div>'
        + '<div style="font-size:10.5px;color:#8a6d00;line-height:1.6;margin-top:5px">'
        + "这里只有「命中几次」，<b>不是胜率</b>。真实胜率 / 平均 R 必须用记录日之后的真实 K 线逐条复算"
        + "（SYNC.replay，判定口径写在 sync.js 注释里），算出来的结果才进「内置战法建议」。"
        + "<br>R 分布诊断（SYNC.rDiag）：R&lt;0.5 / 0.5-1 / 1-2 / ≥2 四段，" + "R≥1 不足 40% 会提示「目标位偏近」——"
        + "目标位给太近时，胜率高也是亏的（赢 0.2R、亏 1R）。</div>";
    }
    h += "</div>";
    return h;
  }

  function replayBlock() {
    return ''
      + '<div style="border:1px solid #e2e6ec;border-radius:8px;padding:8px;margin-top:8px;background:#fbfcfe">'
      + '<div style="font-size:11.5px;font-weight:700;color:#1a4b8c;margin-bottom:5px">⑤ 用真实 K 线复算（算真实胜率与平均 R）</div>'
      + '<div style="font-size:10.5px;color:#5f6368;line-height:1.6;margin-bottom:6px">'
      + '对台账里最近 <b>40 条</b>记录（最多 <b>12 只</b>票），拉真实日线，按 sync.js 的 replay 口径逐条判'
      + '入场 / 止损 / 止盈 / 到期，再给战法建议。拉的是真行情，慢一点是正常的。</div>'
      + '<button class="mini-btn plain" id="wfSyncReplay" style="width:100%;height:34px;margin-top:0;font-size:12px">开始复算（真实行情）</button>'
      + '<div id="wfSyncReplayOut" style="font-size:11px;line-height:1.75;margin-top:6px;color:#3c4043"></div>'
      + '</div>';
  }

  function paint() {
    var host = $("wfSyncCard");
    if (!host) return;
    if (!root.SYNC) { host.innerHTML = '<div style="font-size:11px;color:#a8090b">sync.js 未加载</div>'; return; }
    host.innerHTML = '<h2 style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">①b 战法同步 · 取别人的战法与记录</h2>'
      + head() + exportBlock() + importBlock() + historyBlock() + perfBlock() + replayBlock()
      + '<div id="wfSyncMsg" style="font-size:11px;line-height:1.7;margin-top:2px"></div>';
    bind();
  }

  function bind() {
    var gen = $("wfSyncGen"), prev = $("wfSyncPrev"), mg = $("wfSyncMerge");
    if (gen) gen.onclick = function () {
      var alias = ($("wfSyncAlias") && $("wfSyncAlias").value || "").trim();
      var b = root.SYNC.buildBundle({ from: alias || "外部用户" });
      var code = root.SYNC.encode(b);
      $("wfSyncOut").value = code;
      if (!b.counts.strategies && !b.counts.signals) {
        setMsg("已生成，但本机既没有自定义战法也没有分析记录——这样的包对方导入会被拒绝（0 个战法、0 条记录）。"
          + "先在 ② 建一个战法，或跑一次战法扫描留下记录再导出。", "#b26a00");
        return;
      }
      setMsg("已生成：战法 " + b.counts.strategies + " 个 / 记录 " + b.counts.signals
        + " 条，同步码 " + code.length + " 字符。整段发给对方即可。", "#0f7b3f");
    };
    function copyVal(v, what) {
      if (!v) { setMsg("没有内容可复制，先点上面那一步。", "#b00020"); return; }
      var done = function (ok) {
        setMsg(ok ? what + "已复制到剪贴板。" : what + "复制失败：请长按输入框手动全选复制。", ok ? "#0f7b3f" : "#b26a00");
      };
      try {
        if (root.navigator && root.navigator.clipboard && root.navigator.clipboard.writeText) {
          root.navigator.clipboard.writeText(v).then(function () { done(true); }, function () { done(false); });
          return;
        }
      } catch (e) {}
      var ta = doc.createElement("textarea");
      ta.value = v; ta.style.position = "fixed"; ta.style.left = "-9999px";
      doc.body.appendChild(ta); ta.select();
      var ok = false;
      try { ok = doc.execCommand("copy"); } catch (e2) { ok = false; }
      doc.body.removeChild(ta);
      done(ok);
    }
    var cp = $("wfSyncCopy");
    if (cp) cp.onclick = function () { copyVal(($("wfSyncOut") && $("wfSyncOut").value) || "", "同步码"); };
    var cj = $("wfSyncCopyJson");
    if (cj) cj.onclick = function () {
      var t = ($("wfSyncOut") && $("wfSyncOut").value) || "";
      if (!t) { setMsg("先点「生成同步码」。", "#b00020"); return; }
      var d = root.SYNC.decode(t);
      copyVal(d.ok ? JSON.stringify(d.bundle) : t, "JSON");
    };
    if (prev) prev.onclick = function () {
      var d = root.SYNC.decode(($("wfSyncIn") && $("wfSyncIn").value) || "");
      var o = $("wfSyncPrevOut");
      if (!d.ok) { if (o) o.innerHTML = '<span style="color:#b00020">' + esc(d.err) + "</span>"; return; }
      var pv = root.SYNC.preview(d.bundle), s = pv.summary;
      var h = '<div style="color:#1a4b8c">来自 <b>' + esc(d.bundle.from) + "</b>"
        + (d.bundle.app ? " · 版本 " + esc(d.bundle.app) : "")
        + " · 战法 " + d.bundle.counts.strategies + " 个 / 记录 " + d.bundle.counts.signals + " 条</div>"
        + '<div>可新增：<b>战法 ' + s.stAdd + " 个</b>、<b>记录 " + s.sgAdd + " 条</b></div>"
        + '<div>已存在跳过：战法 ' + s.stDup + " 个、记录 " + s.sgDup + " 条</div>"
        + '<div>冲突（同 key 不同内容，默认保留本地）：<b>' + s.stConf + "</b> 个</div>";
      if (pv.strategies.add.length) {
        h += '<div style="margin-top:4px"><b>将新增的战法：</b></div><div style="color:#0f7b3f">';
        pv.strategies.add.slice(0, 10).forEach(function (x) { h += "· " + esc(x.name) + "（" + String(x.text || "").split(/\n/).length + " 步）<br>"; });
        h += "</div>";
      }
      if (pv.strategies.conflict.length) {
        h += '<div style="margin-top:4px;color:#8a6d00"><b>冲突明细：</b></div><div style="color:#8a6d00">';
        pv.strategies.conflict.slice(0, 5).forEach(function (x) {
          h += "· " + esc(x.name) + "：" + esc(x.why) + "（本地 " + esc(String(x.localText).slice(0, 30)) + "…）<br>";
        });
        h += "</div>";
      }
      if (o) o.innerHTML = h;
    };
    if (mg) mg.onclick = function () {
      var d = root.SYNC.decode(($("wfSyncIn") && $("wfSyncIn").value) || "");
      if (!d.ok) { setMsg("合并失败：" + d.err, "#b00020"); return; }
      var r = root.SYNC.merge(d.bundle, { mode: "append" });
      if (!r.ok) { setMsg("合并失败：" + (r.err || "写入被拒（存储可能已满）"), "#b00020"); return; }
      setMsg("已合并 " + esc(d.bundle.from) + "：新增战法 " + r.rec.stAdd + " 个、记录 " + r.rec.sgAdd
        + " 条；跳过 " + (r.rec.stDup + r.rec.sgDup) + " 条。战法库已刷新，可直接勾选新战法扫描。", "#0f7b3f");
      paint();
    };
    var rp = $("wfSyncReplay");
    if (rp) rp.onclick = function () { doReplay(rp); };
  }

  /* 真实复算：拉真实日线 → SYNC.replay → summary / advise / rDiag
     纪律：串行 + 间隔 260ms（东财/新浪都会限流）；任何一只失败只跳过并计数，不整批放弃；
     没有原生桥（电脑浏览器直接开 file://）时明确告知，不假装算过。 */
  function doReplay(btn) {
    var S = root.SYNC, out = $("wfSyncReplayOut");
    var all = [];
    try { all = JSON.parse(root.localStorage.getItem(S.keys.signal) || "[]") || []; } catch (e) { all = []; }
    var recs = all.filter(function (x) { return x && x.code && x.day && x.stop && x.tp && (x.buyLo || x.buyHi); })
      .slice(-40);
    if (!recs.length) {
      if (out) out.innerHTML = '<span style="color:#b26a00">台账里没有可复算的记录（要同时有代码、记录日、买区、止损、目标）。'
        + '先去战法扫描或分析页跑出一批记录，或在 ② 导入里收一批别人的。</span>';
      return;
    }
    if (!root.fetchKlinePromise || !root.klineUrlForLevel || !root.parseKlineForLevel) {
      if (out) out.innerHTML = '<span style="color:#b00020">当前环境没有行情通道（需要在 App 内运行）。'
        + '这条链路不在这里假算。</span>';
      return;
    }
    var codes = [], seen = {};
    recs.forEach(function (x) {
      var c = String(x.code).replace(/^(sh|sz|bj)/i, "");
      if (!seen[c]) { seen[c] = 1; codes.push(c); }
    });
    codes = codes.slice(0, 12);
    var klines = {}, done = 0, fail = 0;
    btn.disabled = true;
    if (out) out.innerHTML = "正在拉真实日线：0/" + codes.length + "…";
    var i = 0;
    function next() {
      if (i >= codes.length) return finish();
      var code = codes[i++];
      var sym = (/^\d{6}$/.test(code)) ? ((/^[69]/.test(code) ? "sh" : "sz") + code) : code;
      var u = null;
      try { u = root.klineUrlForLevel(sym, "日线", 1023); } catch (e) { u = null; }
      if (!u) { fail++; if (out) out.innerHTML = "正在拉真实日线：" + done + "/" + codes.length + "…"; return setTimeout(next, 60); }
      var p = null;
      try { p = root.fetchKlinePromise(u); } catch (e) { p = null; }
      if (!p || !p.then) { fail++; return setTimeout(next, 60); }
      p.then(function (t) {
        try {
          var kl = root.parseKlineForLevel(t, sym, "日线");
          if (kl && kl.length > 60) { klines[code] = kl; done++; } else fail++;
        } catch (e) { fail++; }
        if (out) out.innerHTML = "正在拉真实日线：" + (done + fail) + "/" + codes.length + "…";
        setTimeout(next, 260);
      }, function () {
        fail++;
        if (out) out.innerHTML = "正在拉真实日线：" + (done + fail) + "/" + codes.length + "…（已跳过 " + fail + " 只）";
        setTimeout(next, 260);
      });
    }
    function finish() {
      btn.disabled = false;
      var rep = S.replay(recs, klines);
      var sm = S.summary(rep.rows), ad = S.advise(rep.rows), rd = S.rDiag(rep.rows);
      if (!done) {
        if (out) out.innerHTML = '<span style="color:#b00020">一只也没拉到（失败 ' + fail + ' 只）。'
          + '可能是行情接口限流或网络不通，过几分钟再试。</span>';
        return;
      }
      var h = '<div style="color:#1a4b8c"><b>真实复算完成</b>：记录 ' + recs.length + " 条 / 拉到 K 线 " + done
        + " 只" + (fail ? "（跳过 " + fail + " 只）" : "") + "</div>"
        + '<div>可判定 <b>' + sm.fill + "</b> 条（未入场 " + sm.no_fill + "、不可判 " + sm.not_judged + "）</div>"
        + '<div>止盈 ' + sm.tp + " / 止损 " + sm.stop + " / 到期 " + sm.expire + "</div>"
        + '<div>真实胜率（R&gt;0）<b>' + (sm.winRate === null ? "—" : (sm.winRate * 100).toFixed(1) + "%")
        + "</b>　非止损率 " + (sm.notStopRate === null ? "—" : (sm.notStopRate * 100).toFixed(1) + "%")
        + "　平均 R <b>" + (sm.avgR === null ? "—" : sm.avgR) + "</b></div>"
        + '<div style="color:#8a6d00;margin-top:3px">R 分布：' + rd.note + "</div>";
      ad.rows.slice(0, 3).forEach(function (r) {
        h += '<div style="margin-top:3px">· <b>' + esc(r.src) + "</b> → " + esc(r.verdict) + "：" + esc(r.why) + "</div>";
      });
      h += '<div style="color:#6b7078;font-size:10px;margin-top:3px">' + esc(ad.note) + "</div>";
      if (out) out.innerHTML = h;
      setMsg("复算完成：可判定 " + sm.fill + " 条" + (sm.fill < S.MIN_N ? "（不足 " + S.MIN_N + " 条，只报数不给结论）" : ""), "#0f7b3f");
    }
    next();
  }

  function rollback(at) {
    var r = root.SYNC.rollback(+at);
    if (!r.ok) { alert("回滚失败：" + r.err); return; }
    paint();
    setMsg("已回滚该次同步：现存战法 " + r.custom + " 个、记录 " + r.signals + " 条。", "#0f7b3f");
  }

  root.SyncUI = { paint: paint, rollback: rollback };
  if (doc) {
    if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", paint);
    else paint();
  }
})(typeof window !== "undefined" ? window : this);
