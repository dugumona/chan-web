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
    if (!s) return { st: 0, sg: 0, cond: 0, struct: 0, note: 0 };
    var cu = [], sg = 0, i;
    try { cu = JSON.parse(root.localStorage.getItem(s.keys.custom) || "[]") || []; } catch (e) { cu = []; }
    try { sg = JSON.parse(root.localStorage.getItem(s.keys.signal) || "[]").length || 0; } catch (e) { sg = 0; }
    /* 战法分三类：cond 能进扫描器；struct 是缠论结构语言（扫描器表达不了）；note 是纯笔记。
       必须分开报数，否则「同步了 5 个战法」听起来很值钱，其实一个也判不了。 */
    var k = { cond: 0, struct: 0, note: 0 };
    for (i = 0; i < cu.length; i++) {
      var kk = cu[i] && cu[i].kind;
      if (kk === "cond" || kk === "struct" || kk === "note") k[kk]++;
      else k[(cu[i] && cu[i].conds && cu[i].conds.length) ? "cond" : "note"]++;
    }
    return { st: cu.length, sg: sg, cond: k.cond, struct: k.struct, note: k.note };
  }

  function head() {
    var c = cnt();
    var hs = root.SYNC ? root.SYNC.history() : [];
    var last = hs.length ? (new Date(hs[0].at).toLocaleString() + " · 来自 " + esc(hs[0].from)) : "还没有同步过";
    return '<div style="font-size:11px;color:#5f6368;line-height:1.7;margin-bottom:6px">'
      + "本机现有 <b>自定义战法 " + c.st + "</b> 个（可扫描 <b>" + c.cond + "</b> · 结构类翻不动 " + c.struct + " · 笔记 " + c.note
      + "）、<b>分析记录 " + c.sg + "</b> 条。"
      + (c.struct ? '<br><span style="color:#8a6d00">「结构类翻不动 ' + c.struct + "」这批战法用缠论语言写，但翻不成日线能判的条件"
        + "（跨级别的 30 分钟一买 / 区间套、或者只剩描述没有阈值），只能当人工判定参照、不参与选股自动判定。"
        + "能用中枢几何判定（回抽不破 ZG / 三买 / 中枢上移 / 上破中枢）的已经算进「可扫描」。</span>" : "")
      + '<br>上次同步：' + last
      + '<br><span style="color:#8a6d00">同步只带走代码 / 日期 / 买区 / 止损 / 目标 / 依据，'
      + '<b>不带持仓成本与股数</b>；对方也拿不到你的持仓。</span></div>';
  }

  function pullBlock() {
    var S = root.SYNC;
    var st = S ? S.pullStatus() : { on: false, url: "", ok: false, err: "", txt: "sync.js 未加载" };
    var guard = "当前环境没有后台定时（网页/EXE）：只在打开 App 时收，退到后台不会跑";
    try {
      if (root.NATIVE && root.NATIVE.canPoolAlarm && root.NATIVE.canPoolAlarm()) {
        guard = st.on ? ("Android 系统闹钟已登记：每天 " + esc(st.atTime || "09:00") + " 到点自动叫醒收一次，App 关着也生效") : "后台定时已关闭";
      }
    } catch (e) {}
    return ''
      + '<div style="border:1px solid #b7e0c6;border-radius:8px;padding:8px;margin-bottom:8px;background:#f4fbf6">'
      + '<div style="font-size:11.5px;font-weight:700;color:#0f7b3f;margin-bottom:5px">自动接收 · 每天一次（不用同步码）</div>'
      + '<div id="wfPullSt" style="font-size:11px;line-height:1.7;color:' + ((st.err && !st.ok) ? "#b00020" : "#3c4043") + '">'
      + esc(st.txt) + "</div>"
      + '<div style="display:flex;gap:6px;align-items:center;margin-top:6px">'
      + '<input id="wfPullUrl" type="text" value="' + esc(st.url) + '" placeholder="池地址 https://…/pool/index.json" autocomplete="off"'
      + ' style="flex:1;height:30px;font-size:11px;box-sizing:border-box">'
      + '<input id="wfPullAt" type="text" value="' + esc(st.atTime || "09:00") + '" placeholder="09:00" autocomplete="off"'
      + ' style="width:58px;height:30px;font-size:11px;box-sizing:border-box;text-align:center;padding:0 2px">'
      + '<button class="mini-btn plain" id="wfPullSave" style="width:auto;height:30px;padding:0 7px;margin-top:0;font-size:11.5px">保存</button>'
      + '</div>'
      + '<div style="display:flex;gap:6px;margin-top:6px">'
      + '<button class="mini-btn" id="wfPullNow" style="flex:1;width:auto;height:32px;margin-top:0;font-size:12px;padding:0">立即收一次</button>'
      + '<button class="mini-btn plain" id="wfPullSw" style="width:92px;height:32px;margin-top:0;font-size:12px;padding:0">'
      + (st.on ? "关闭自动" : "打开自动") + "</button>"
      + '</div>'
      + '<label style="display:flex;align-items:center;gap:5px;font-size:11px;color:#3c4043;margin-top:6px">'
      + '<input id="wfPullMirror" type="checkbox" ' + (st.mirror === false ? "" : "checked") + ' style="margin:0">'
      + '主源不通时自动换镜像（jsDelivr 三个域，同一份池）'
      + (st.src && st.tries > 1 ? '<span style="color:#0f7b3f;margin-left:2px">· 上次走的是「' + esc(st.src) + '」</span>' : "")
      + '</label>'
      + '<div style="font-size:10.5px;color:#5f6368;line-height:1.6;margin-top:5px">'
      + "口径：<b>每天 " + esc(st.atTime || "09:00") + " 自动收一次</b>，同一天只收一次；打开 App 时如果今天还没收过，会立刻补一次。"
      + '<br>' + guard + "。"
      + "<br>只追加：冲突保留本地、不覆盖你改过的战法、不动内置战法判据。"
      + "池是一个静态 JSON 目录（index.json + 若干包），谁都能往上传，地址可以自己换。</div>"
      + "</div>";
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
        + "<br>R 分布诊断（SYNC.rDiag）：R&lt;0.5 / 0.5-1 / 1-2 / ≥2 四段，R≥1 不足 40% 会提示复核取点。"
        + "<b>别急着怪目标太近</b>：635 用真实样本做过三组取点 A/B，把目标从 tp1 拉到 tp2 之后止盈反而从 8 条掉到 1 条、"
        + "平均 R 仍为负；真正压小 R 的是买区上沿——买区抬到 ZG 之上，入场价高了、止损距离没变。所以先查买区，再查目标。</div>";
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
      + '<div id="wfSyncScoreOut" style="font-size:11px;line-height:1.75;margin-top:6px;color:#3c4043"></div>'
      + '</div>';
  }

  function paint() {
    var host = $("wfSyncCard");
    if (!host) return;
    if (!root.SYNC) { host.innerHTML = '<div style="font-size:11px;color:#a8090b">sync.js 未加载</div>'; return; }
    host.innerHTML = '<h2 style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">①b 战法同步 · 取别人的战法与记录</h2>'
      + head() + pullBlock() + exportBlock() + importBlock() + historyBlock() + perfBlock() + replayBlock()
      + '<div id="wfSyncMsg" style="font-size:11px;line-height:1.7;margin-top:2px"></div>';
    bind();
    bootAuto();
  }

  /* 自动接收的触发点（v1.60.637）：进战法页 3 秒后自动收一次 + 每 30 分钟看一次是否跨天。
     只在第一次 paint 时装定时器，避免每合并一次就多一个 interval。 */
  function bootAuto() {
    if (root.__wfPullBooted || !root.SYNC) return;
    root.__wfPullBooted = true;
    function tick(force) {
      var S = root.SYNC;
      if (!S || typeof S.autoPull !== "function") return;
      /* 自动化环境（navigator.webdriver=true）不自动拉：避免污染注入精确条数的页面用例 */
      try { if (root.poolAutoOK && !root.poolAutoOK()) return; } catch (e) { return; }
      S.autoPull(force ? { force: true } : {}).then(function (r) {
        if (!r || r.skipped) return;
        if (r.ok && (r.stAdd || r.sgAdd)) {
          paint();
          setMsg("今日自动收到 " + esc((r.froms || []).join("、") || "池") + "：新增战法 " + r.stAdd
            + " 个 / 记录 " + r.sgAdd + " 条"
            + (r.sgAgree ? "（其中 " + r.sgAgree + " 条与他人结论一致）" : ""), "#0f7b3f");
          try { if (root.WF && root.WF.loadCustom) root.WF.loadCustom(); } catch (e) {}
          try { if (root.renderWfList) root.renderWfList(); } catch (e) {}
        } else if (!r.ok) {
          paint();
        }
      }, function () {});
    }
    setTimeout(function () { tick(false); }, 3000);
    try { setInterval(function () { tick(false); }, 30 * 60 * 1000); } catch (e) {}
  }

  /* 手动「立即收一次」：force 绕过「今天已收」与「这个包收过」，失败原因直接摆出来 */
  function doPull(btn) {
    var S = root.SYNC;
    if (!S) { setMsg("sync.js 未加载", "#b00020"); return; }
    if (btn) { btn.disabled = true; btn.textContent = "正在收…"; }
    var out = $("wfPullSt");
    if (out) out.innerHTML = "正在拉池…（主源不通会自动换镜像，最多 4 个源）";
    S.pullOnce({ force: true }).then(function (r) {
      if (btn) { btn.disabled = false; btn.textContent = "立即收一次"; }
      if (r.skipped) { paint(); setMsg("跳过：" + esc(r.reason), "#8a6d00"); return; }
      if (!r.ok) { paint(); setMsg("没收到：" + esc(r.err || "未知原因"), "#b00020"); return; }
      var msg = "收到 " + esc((r.froms || []).join("、") || "池") + "：新增战法 " + r.stAdd + " 个 / 记录 " + r.sgAdd + " 条"
        + (r.sgAgree ? "（其中 " + r.sgAgree + " 条与他人结论一致）" : "")
        + (r.skippedFiles && r.skippedFiles.length ? "；已收过的 " + r.skippedFiles.length + " 个包没重复拉" : "")
        + (r.bad && r.bad.length ? "；失败 " + r.bad.length + " 个（" + esc(r.bad[0]) + "）" : "")
        + (r.tries > 1 ? "；源：" + esc(r.src) : "");
      paint();
      setMsg(msg, "#0f7b3f");
      try { if (root.WF && root.WF.loadCustom) root.WF.loadCustom(); } catch (e) {}
      try { if (root.renderWfList) root.renderWfList(); } catch (e) {}
    }, function (e) {
      if (btn) { btn.disabled = false; btn.textContent = "立即收一次"; }
      paint();
      setMsg("没收到：" + esc((e && e.message) || e), "#b00020");
    });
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
      var kindOf = function (x) {
        /* 预览里的战法还没落库，conds 往往是空的（对方包里不含解析结果），
           所以必须先用 WF.parseText 试解析一次——否则「缩量回踩20日线」这种明明能扫的战法
           会被预览写成「笔记」，与合并后的实际 kind=cond 打脸（v1.60.635 页面核验抓到）。 */
        var cs = (x && x.conds) || [];
        if (!cs.length && root.WF && typeof root.WF.parseText === "function") {
          try { cs = (root.WF.parseText(String((x && x.text) || "")).conds) || []; } catch (e) { cs = []; }
        }
        if (cs.length) return "可扫描";
        return (root.SYNC._isStructText && root.SYNC._isStructText(x && x.text)) ? "结构类·翻不动（只能人工看）" : "笔记";
      };
      var h = '<div style="color:#1a4b8c">来自 <b>' + esc(d.bundle.from) + "</b>"
        + (d.bundle.app ? " · 版本 " + esc(d.bundle.app) : "")
        + " · 战法 " + d.bundle.counts.strategies + " 个 / 记录 " + d.bundle.counts.signals + " 条</div>"
        + '<div>可新增：<b>战法 ' + s.stAdd + " 个</b>、<b>记录 " + s.sgAdd + " 条</b></div>"
        + '<div>已存在跳过：战法 ' + s.stDup + " 个、记录 " + s.sgDup + " 条"
        + (s.sgAgree ? "（其中 <b>" + s.sgAgree + "</b> 条是别人独立给过同一结论 → 合并时累计为共识）" : "") + "</div>"
        + '<div>冲突（同 key 不同内容，默认保留本地）：<b>' + s.stConf + "</b> 个</div>";
      if (pv.strategies.add.length) {
        h += '<div style="margin-top:4px"><b>将新增的战法：</b></div><div style="color:#0f7b3f">';
        pv.strategies.add.slice(0, 10).forEach(function (x) {
          h += "· " + esc(x.name) + "（" + String(x.text || "").split(/\n/).length + " 步 · " + kindOf(x) + "）<br>";
        });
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
    /* ---- 自动接收（v1.60.637）---- */
    var pn = $("wfPullNow");
    if (pn) pn.onclick = function () { doPull(pn); };
    var psv = $("wfPullSave");
    if (psv) psv.onclick = function () {
      var u = (($("wfPullUrl") && $("wfPullUrl").value) || "").trim();
      var at = (($("wfPullAt") && $("wfPullAt").value) || "09:00").trim();
      if (u && !/^https?:\/\//i.test(u)) { setMsg("源地址要以 http:// 或 https:// 开头（不支持 file:// / data:）。", "#b00020"); return; }
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(at)) { setMsg("每天几点收要写成 HH:MM，例如 09:00。", "#b00020"); return; }
      var c = root.SYNC.setPullCfg({ url: u || root.SYNC.DEFAULT_POOL, at: at });
      paint();
      try { if (root.poolSyncAlarm) root.poolSyncAlarm(true); } catch (e) {}
      setMsg("已保存：每天 " + esc(c.at) + " 收一次 · " + esc(c.url), "#0f7b3f");
    };
    var psw = $("wfPullSw");
    if (psw) psw.onclick = function () {
      var c = root.SYNC.setPullCfg({ on: !root.SYNC.pullCfg().on });
      paint();
      try { if (root.poolSyncAlarm) root.poolSyncAlarm(true); } catch (e) {}
      setMsg(c.on ? "自动接收已打开：每天 " + esc(c.at) + " 收一次，打开 App 时也会补一次。" : "自动接收已关闭（手动同步码照常可用）。", "#0f7b3f");
    };
    var pmr = $("wfPullMirror");
    if (pmr) pmr.onchange = function () {
      var c = root.SYNC.setPullCfg({ mirror: !!pmr.checked });
      paint();
      setMsg(c.mirror ? "已开启镜像回退：主源不通时自动依次试 jsDelivr 三个域（同一份池）。"
        : "已关闭镜像回退：只用主源，主源不通这一天就收不到。", c.mirror ? "#0f7b3f" : "#b26a00");
    };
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
      /* 评分卡（v1.60.635）：把每个战法在真实 K 线上的成绩摆出来，并给「能否晋升内置」的档位。
         这是「同步回来用于分析调整和内置战法」的落点，不是只看命中次数。 */
      try { renderScore(S.score(klines, {})); } catch (e) { renderScore(null); }
      setMsg("复算完成：可判定 " + sm.fill + " 条" + (sm.fill < S.MIN_N ? "（不足 " + S.MIN_N + " 条，只报数不给结论）" : ""), "#0f7b3f");
    }
    function renderScore(sc) {
      var o = $("wfSyncScoreOut");
      if (!o) return;
      if (!sc || !sc.rows || !sc.rows.length) { o.innerHTML = ""; return; }
      var COLOR = { A: "#0f7b3f", B: "#8a6d00", C: "#b00020", "—": "#6b7078" };
      var h = '<div style="font-size:11px;font-weight:700;color:#1a4b8c;margin-bottom:3px">⑥ 战法评分卡（按战法聚合，真实 K 线复算）</div>'
        + '<div style="font-size:10.5px;color:#5f6368;margin-bottom:4px">档位门槛：可判定 ≥' + sc.minN
        + " 条、平均 R ≥" + sc.minR + "、来源 ≥" + sc.minSrc + " 个，三条全过才是 A（可晋升内置候选）。</div>";
      sc.rows.slice(0, 6).forEach(function (x) {
        h += '<div style="border-top:1px dashed #e2e6ec;padding:4px 0">'
          + '<span style="display:inline-block;min-width:16px;font-weight:700;color:' + (COLOR[x.grade] || "#3c4043") + '">' + esc(x.grade) + "</span>"
          + "<b>" + esc(x.src) + "</b> · " + esc(x.verdict)
          + '<div style="color:#3c4043;font-size:10.5px">可判定 ' + x.fill + " / " + x.n + " 条 · 胜率 "
          + (x.winRate === null ? "—" : (x.winRate * 100).toFixed(1) + "%") + " · 平均 R "
          + (x.avgR === null ? "—" : x.avgR) + " · R≥1 " + (x.ge1Rate === null ? "—" : (x.ge1Rate * 100).toFixed(1) + "%")
          + " · 来源 " + x.sources + " 个" + (x.agree ? " · 共识 " + x.agree + " 条" : "") + "</div>"
          + '<div style="color:#6b7078;font-size:10px">' + esc(x.why) + (x.thin ? "；" + esc(x.diag) : "") + "</div>"
          + "</div>";
      });
      h += '<div style="color:#6b7078;font-size:10px;margin-top:3px">' + esc(sc.note) + "</div>";
      o.innerHTML = h;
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
