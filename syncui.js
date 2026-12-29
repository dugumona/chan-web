/* ================= v1.60.633 战法同步面板（SyncUI） =================
   纯 DOM 渲染，逻辑全在 sync.js（SYNC）。战法页「①b 战法与记录」卡片挂载点 id=wfSyncCard（v1.60.640 起手动同步码下线，全自动接收）。
   设计口径：
     · 接收全自动：内置定时任务每天从静态池收一次，用户不用点、不用复制任何东西（v1.60.640 起手动码下线）；
     · 冲突默认保留本地、不覆盖用户自己改过的战法；每次接收都留一条可回滚的历史；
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
    el.style.color = color || "#6b7078";
    el.innerHTML = t;
  }

  /* ---------------- 高级授权门（v1.60.641） ----------------
     「别人的战法每天自动到」= 持续联网 + 会改本机战法库，所以只对高级授权（含试用）开放。
     判定统一走 lic.js 的能力矩阵 wf_pool（free/basic 都是 false），不在 UI 里另写一套档位判断——
     否则将来改档位会两处不一致。
     lic.js 没加载时（极端兜底）放行：宁可让它能用，也不要因为缺模块把整张卡锁死。 */
  function proOK() {
    try {
      if (root.LICX && typeof root.LICX.allow === "function") return !!root.LICX.allow("wf_pool");
    } catch (e) {}
    return true;
  }
  function tierName() {
    try {
      if (root.LICX) {
        if (root.LICX.isTrial && root.LICX.isTrial()) return "试用中（按高级授权全功能）";
        var t = root.LICX.tier ? root.LICX.tier() : "";
        if (t === "pro") return "高级授权";
        if (t === "basic") return "基础授权";
        return "免费版";
      }
    } catch (e) {}
    return "未授权";
  }
  /* 去「更多 → ⓪ 授权与激活」：不跨模块直接调内部函数，点导航 + 滚到那一段 */
  function goLic() {
    try {
      var mt = doc.querySelector('.mt[data-view="more"]');
      if (mt) mt.click();
      setTimeout(function () {
        var e = $("licState");
        if (e && e.scrollIntoView) e.scrollIntoView({ block: "center", behavior: "smooth" });
      }, 80);
    } catch (e) {}
  }
  root.__wfGoLic = goLic;

  /* 免费 / 基础授权看到的锁卡：说清「是什么、为什么要授权、免费能做什么」，不摆灰掉不能点的控件 */
  function lockBlock() {
    var st = null;
    try { st = root.SYNC ? root.SYNC.pullStatus() : null; } catch (e) { st = null; }
    var last = "还没有接收过";
    try {
      var hs = root.SYNC ? root.SYNC.history() : [];
      if (hs && hs.length) last = new Date(hs[0].at).toLocaleString() + " · 来自 " + esc(hs[0].from);
    } catch (e) {}
    return ''
      + '<div style="border:1px solid #e6d9b8;border-radius:8px;padding:10px;background:#fffdf5">'
      + '<div style="font-size:12px;font-weight:700;color:#8a6d00;margin-bottom:6px">🔒 高级授权功能 · 当前档位：'
      + esc(tierName()) + '</div>'
      + '<div style="font-size:11px;color:#3c4043;line-height:1.75">'
      + '这个能力叫「<b>别人的战法每天自动到你本机</b>」：装好就每天 09:00 自动收一次，'
      + '把别人在池子里公开的战法（含买区/止损/目标/依据）并进本机战法库，冲突一律保留你自己的版本。'
      + '<br><b style="color:#8a6d00">为什么放在高级授权：</b>它会每天向外发请求、并写入你的战法库，'
      + '属于「持续联网 + 改本地数据」，不适合默认开启。'
      + '<br><b>免费版仍然能用：</b>自己加战法、跑分析、看命中分布、用真实 K 线复算，都不受影响；'
      + '只是<u>不会自动收别人的</u>，也不会把你的任何东西传出去（这条链路是单向拉取，从不上传）。'
      + '<br>上次接收：' + last
      + '</div>'
      + '<button class="mini-btn" id="wfGoLic" style="width:100%;height:34px;margin-top:8px;font-size:12.5px;padding:0"'
      + ' onclick="if(window.__wfGoLic)window.__wfGoLic()">去「更多 → ⓪ 授权与激活」</button>'
      + '<div style="font-size:10.5px;color:#6b7078;line-height:1.6;margin-top:6px">'
      + '机器码在那一页最上面，发来换授权码粘贴进去即可；新机试用期内按高级授权全功能，这块会直接可用。'
      + (st && st.on ? '<br><span style="color:#8a5200">你之前把「自动接收」开成了常开——设置会照旧保存，但免费/基础授权下它不会发任何请求，升级后按你原来的设置继续跑。</span>' : "")
      + '</div></div>';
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
    var last = hs.length ? (new Date(hs[0].at).toLocaleString() + " · 来自 " + esc(hs[0].from)) : "还没有接收过";
    return '<div style="font-size:11px;color:#6b7078;line-height:1.7;margin-bottom:6px">'
      + "本机现有 <b>自定义战法 " + c.st + "</b> 个（可扫描 <b>" + c.cond + "</b> · 结构类翻不动 " + c.struct + " · 笔记 " + c.note
      + "）、<b>分析记录 " + c.sg + "</b> 条。"
      + (c.struct ? '<br><span style="color:#8a6d00">「结构类翻不动 ' + c.struct + "」这批战法用缠论语言写，但翻不成日线能判的条件"
        + "（跨级别的 30 分钟一买 / 区间套、或者只剩描述没有阈值），只能当人工判定参照、不参与选股自动判定。"
        + "能用中枢几何判定（回抽不破 ZG / 三买 / 中枢上移 / 上破中枢）的已经算进「可扫描」。</span>" : "")
      + '<br>上次接收：' + last
      + '<br><span style="color:#8a6d00">对方看到的只有代码 / 日期 / 买区 / 止损 / 目标 / 依据，'
      + '<b>没有持仓成本与股数</b>；你也不用手动发任何东西——装好就在收。</span></div>';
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
      + '<div style="font-size:11.5px;font-weight:700;color:#0f7b3f;margin-bottom:5px">自动接收 · 每天一次（装好就在收，不用你做任何操作）</div>'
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
      + '<div style="font-size:10.5px;color:#6b7078;line-height:1.6;margin-top:5px">'
      + "口径：<b>每天 " + esc(st.atTime || "09:00") + " 自动收一次</b>，同一天只收一次；打开 App 时如果今天还没收过，会立刻补一次。"
      + '<br>' + guard + "。"
      + "<br>只追加：冲突保留本地、不覆盖你改过的战法、不动内置战法判据。"
      + "池是一个静态 JSON 目录（index.json + 若干包），谁都能往上传，地址可以自己换。</div>"
      + "</div>";
  }

  /* v1.60.640：手动「导出同步码 / 导入同步码」整块下线。
     理由：这套东西要用户自己复制一长串码、再让对方粘贴，实际没人愿意做；
     现在走「内置定时任务 + 静态池」，别人的战法每天自动到本机，用户不做任何操作。
     能力还在（SYNC.buildBundle / encode / decode / merge 全保留），只是不再摆到界面上。 */

  function historyBlock() {
    var hs = root.SYNC ? root.SYNC.history() : [];
    var h = '<div style="border:1px solid #e2e6ec;border-radius:8px;padding:8px;margin-bottom:8px;background:#fbfcfe">'
      + '<div style="font-size:11.5px;font-weight:700;color:#1a4b8c;margin-bottom:5px">① 接收记录（每次自动收都留痕，可回滚）</div>';
    if (!hs.length) h += '<div style="font-size:11px;color:#6b7078">还没有接收记录。</div>';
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
      + '<div style="font-size:11.5px;font-weight:700;color:#1a4b8c;margin-bottom:5px">② 战法命中分布（本地台账，含接收进来的）</div>';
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
      + '<div style="font-size:11.5px;font-weight:700;color:#1a4b8c;margin-bottom:5px">④ 用真实 K 线复算（算真实胜率与平均 R）</div>'
      + '<div style="font-size:10.5px;color:#6b7078;line-height:1.6;margin-bottom:6px">'
      + '对台账里最近 <b>40 条</b>记录（最多 <b>12 只</b>票），拉真实日线，按 sync.js 的 replay 口径逐条判'
      + '入场 / 止损 / 止盈 / 到期，再给战法建议。拉的是真行情，慢一点是正常的。</div>'
      + '<button class="mini-btn plain" id="wfSyncReplay" style="width:100%;height:34px;margin-top:0;font-size:12px">开始复算（真实行情）</button>'
      + '<div id="wfSyncReplayOut" style="font-size:11px;line-height:1.75;margin-top:6px;color:#3c4043"></div>'
      + '<div id="wfSyncScoreOut" style="font-size:11px;line-height:1.75;margin-top:6px;color:#3c4043"></div>'
      + '</div>';
  }


  /* v1.60.677：③ 外部战法体检。收到的东西先过闸，判「不可用」的只在笔记里留着。
     编号接在 ② 命中分布之后、④ 复算之前，保证 ①②③④ 连续（_v640_ui 按序号校验）。 */
  function auditBlock() {
    var S = root.SYNC;
    var a = (S && typeof S.customList === "function") ? (S.customList() || []) : [];
    var h = '<div style="border:1px solid #e2e6ec;border-radius:8px;padding:8px;margin-top:8px;background:#fbfcfe">'
      + '<div style="font-size:11.5px;font-weight:700;color:#1a4b8c;margin-bottom:5px">③ 外部战法体检（收到的先过闸）</div>'
      + '<div style="font-size:10.5px;color:#6b7078;line-height:1.6;margin-bottom:5px">'
      + '只查三件事：<b>有没有未来函数</b>（ZIG / PEAK / BACKSET / REFX 这类，新 K 线一到历史信号就重绘）、'
      + '<b>买卖点是不是数拐点</b>、<b>有没有中枢与背驰判据</b>。'
      + '2026-12-29 用 120 只票真实日线实测：这类公式的「一买」20 根到期 44.4%，随机买 53.7%，本引擎一买 69.2%。</div>';
    if (!a.length) h += '<div style="font-size:11px;color:#6b7078">还没有收到外部战法。</div>';
    else {
      var rej = 0;
      a.slice(0, 8).forEach(function (x) {
        var au = null;
        try { au = root.auditFormulaText ? root.auditFormulaText(x.text) : null; } catch (e) { au = null; }
        var tag = "—", col = "#6b7078";
        if (au) {
          if (au.level === "reject") { tag = "不可用"; col = "#a8090b"; rej++; }
          else if (au.level === "caution") { tag = "谨慎"; col = "#8a6d00"; }
          else if (au.level === "na") { tag = "非公式"; col = "#6b7078"; }
          else { tag = "过闸"; col = "#0b6b38"; }
        }
        h += '<div style="font-size:10.5px;border-bottom:1px dashed #e2e6ec;padding:3px 0;color:#3c4043">'
          + '<b>' + esc(x.name || "自定义战法") + '</b> <span style="color:' + col + '">［' + tag + '］</span>'
          + (au && au.verdict ? '<br><span style="color:#6b7078">' + esc(au.verdict) + '</span>' : "") + '</div>';
      });
      h += '<div style="font-size:10.5px;color:#8a6d00;margin-top:5px">'
        + (rej ? '其中 <b>' + rej + '</b> 条判为不可用：只作笔记，不进扫描器、不参与胜率统计。' : '这一批都过闸或不是公式。')
        + '</div>';
    }
    h += "</div>";
    return h;
  }

  function paint() {
    var host = $("wfSyncCard");
    if (!host) return;
    if (!root.SYNC) { host.innerHTML = '<div style="font-size:11px;color:#a8090b">sync.js 未加载</div>'; return; }
    /* v1.60.641：高级授权门。没有 wf_pool 就只渲染锁卡——不摆控件、不装自动 tick、
       也不让别人以为「已经收过」（锁卡里会如实写上次接收时间，但只在真有记录时才有）。 */
    if (!proOK()) {
      host.innerHTML = '<h2 style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">①b 战法与记录 · 别人的每天自动到'
        + '<span style="font-size:10px;font-weight:400;color:#8a6d00;border:1px solid #e6d9b8;border-radius:9px;padding:0 6px">高级授权</span></h2>'
        + lockBlock()
        + '<div id="wfSyncMsg" style="font-size:11px;line-height:1.7;margin-top:2px"></div>';
      return;
    }
    host.innerHTML = '<h2 style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">①b 战法与记录 · 别人的每天自动到</h2>'
      + head() + pullBlock() + historyBlock() + perfBlock() + auditBlock() + replayBlock()
      + '<div id="wfSyncMsg" style="font-size:11px;line-height:1.7;margin-top:2px"></div>';
    bind();
    bootAuto();
  }

  /* 自动接收的触发点（v1.60.637）：进战法页 3 秒后自动收一次 + 每 30 分钟看一次是否跨天。
     只在第一次 paint 时装定时器，避免每合并一次就多一个 interval。 */
  function bootAuto() {
    if (root.__wfPullBooted || !root.SYNC) return;
    /* 没授权就不装定时器：不装 = 不会发请求，也不会有「今天已收」的假状态 */
    if (!proOK()) return;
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
    /* 授权门：绕过界面直接点到入口（旧缓存页面）时也要拦，并且给出去哪儿激活 */
    if (!proOK()) {
      setMsg("自动接收是高级授权功能：当前档位 " + esc(tierName()) + "，免费版不会自动收别人的战法。"
        + '去「更多 → ⓪ 授权与激活」粘贴授权码即可。', "#8a5200");
      return;
    }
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

  /* v1.60.640：手动「导出同步码 / 导入同步码」的绑定随 UI 一起下线。
     能力仍在 sync.js（buildBundle / encode / decode / merge），只是不再有界面入口。 */
  function bind() {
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
      setMsg(c.on ? "自动接收已打开：每天 " + esc(c.at) + " 收一次，打开 App 时也会补一次。" : "自动接收已关闭（关掉后就不会再自动收别人的战法了）。", "#0f7b3f");
    };
    var pmr = $("wfPullMirror");
    if (pmr) pmr.onchange = function () {
      var c = root.SYNC.setPullCfg({ mirror: !!pmr.checked });
      paint();
      setMsg(c.mirror ? "已开启镜像回退：主源不通时自动依次试 jsDelivr 三个域（同一份池）。"
        : "已关闭镜像回退：只用主源，主源不通这一天就收不到。", c.mirror ? "#0f7b3f" : "#8a5200");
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
      if (out) out.innerHTML = '<span style="color:#8a5200">台账里没有可复算的记录（要同时有代码、记录日、买区、止损、目标）。'
        + '先去战法扫描或分析页跑出一批记录，或者等下次自动接收（别人的战法与记录会自己进来）。</span>';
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
        + '<div style="font-size:10.5px;color:#6b7078;margin-bottom:4px">档位门槛：可判定 ≥' + sc.minN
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
    if (!r.ok) { toastBad("回滚失败：" + r.err); return; }
    paint();
    setMsg("已回滚该次同步：现存战法 " + r.custom + " 个、记录 " + r.signals + " 条。", "#0f7b3f");
  }

  root.SyncUI = { paint: paint, rollback: rollback };
  if (doc) {
    if (doc.readyState === "loading") doc.addEventListener("DOMContentLoaded", paint);
    else paint();
  }
})(typeof window !== "undefined" ? window : this);
