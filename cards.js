/* Chan-Theory v1.60.331 · 卡片/区块 HTML 生成器（自 app.js 拆出，纯函数：入参 → HTML 字符串）
   依赖的全局函数/常量全部在调用时解析，本文件加载期无副作用。 */
function shortBlock(dDaban, klDaban, dT0, klT0, skipT0){
  const db = computeDaban(klDaban, dDaban);
  const t0 = computeT0(klT0, dT0);
  let h = '<h2>短线打法 · 游资打板 / 低吸</h2>';
  if (!db.applicable) {
    h += '<div class="none">' + esc(db.hint) + '</div>';
  } else {
    h += '<div class="stat-grid">';
    h += '<div class="stat"><b>' + (db.pct >= 0 ? "+" : "") + db.pct.toFixed(2) + '%</b><span>当日涨幅</span></div>';
    h += '<div class="stat"><b>' + db.boards + '</b><span>连板数</span></div>';
    h += '<div class="stat"><b>' + db.volRatio.toFixed(2) + '</b><span>量比</span></div>';
    h += '<div class="stat"><b>' + db.pos.toFixed(0) + '%</b><span>20日位置</span></div>';
    h += '</div>';
    h += '<div class="cand ' + (db.stage === "退潮期" ? "sell" : (db.stage === "启动期" || db.stage === "发酵期" ? "buy" : "")) + '">';
    h += '<span class="tag">' + esc(db.stage) + '</span>';
    h += '<div style="margin-top:2px">' + esc(db.role) + '</div>';
    h += '<div style="font-size:11px;color:#666">' + esc(db.detail) + '</div>';
    /* v1.60.344 板别：10cm/20cm/30cm/ST 5cm 的统计口径不通用，逐档说明，别再拿一套阈值套所有板 */
    if (db.board_note) h += '<div style="font-size:11px;color:#b26a00;margin-top:2px">' + esc(db.board_note) + '</div>';
    h += '<div style="margin-top:4px"><b>建议：</b>' + esc(db.mode) + '</div>';
    h += '<div><b>买入区：</b>' + esc(db.entry) + '</div>';
    h += '<div><b>止损：</b>' + esc(db.stop) + '</div>';
    h += '<div><b>目标：</b>' + esc(db.target) + '</div>';
    h += '<div><b>仓位：</b>' + esc(db.posAdvice) + '</div>';
    /* v1.60.345 持有周期：打板最容易亏的不是选错票，是拿太久 */
    if (db.holdPlan) h += '<div style="display:block"><b>持有周期：</b>' + esc(db.holdPlan) + '</div>';
    if (db.hold_note) h += '<div style="font-size:11px;color:#888;margin-top:2px">' + esc(db.hold_note) + '</div>';
    h += '</div>';
  }
  if (skipT0) { h += '<div style="font-size:11px;color:#999;margin-top:6px">打板/低吸规则来源：游资打板 / 低吸战法；T+0 见上方「T+0 做T建议」（中枢口径，与复盘/选股同一套）。</div>'; return h; }
  h += '<h2 style="margin-top:16px">T+0 做T（缠论短差程序联动）</h2>';
  h += '<div class="cand ' + (t0.ok === false ? "watch" : "") + '">';
  h += '<span class="tag">' + esc(t0.mode) + '</span>';
  h += '<div style="margin-top:2px">' + esc(t0.reason) + '</div>';
  if (t0.fxNote) h += '<div style="font-size:11px;color:#b26a00;margin-top:4px">' + esc(t0.fxNote) + '</div>';
  if (t0.ok !== false) {
    h += '<div style="margin-top:4px"><b>买回区：</b>' + esc(t0.buyZone) + '</div>';
    h += '<div><b>卖出区：</b>' + esc(t0.sellZone) + '</div>';
    h += '<div><b>仓位：</b>' + esc(t0.positionAdvice) + '</div>';
    h += '<div><b>差价目标：</b>' + esc(t0.target) + '</div>';
    h += '<div><b>收盘纪律：</b>' + esc(t0.stop) + '</div>';
    h += '<div style="font-size:11px;color:#888;margin-top:3px">日内振幅 ' + (t0.amp ? t0.amp.toFixed(2) + '%' : '—') +
      (t0.intraday ? ' ｜ 白线 ' + t0.intraday.white.toFixed(2) + ' / 黄线 ' + t0.intraday.vwap.toFixed(2) + '（' + (t0.intraday.strong ? '偏强' : '偏弱') + '）' : '') + '</div>';
    h += '<div style="font-size:11px;color:#888;margin-top:3px">' + esc((t0.discipline || []).join('；')) + '</div>';
  }
  h += '</div>';
  h += '<div style="font-size:11px;color:#999;margin-top:6px">打板/做T规则来源：youzhi-daban（游资打板·低吸）、t0-trading（T+0 日内回转）；仅技术推演，不构成投资建议。</div>';
  return h;
}

/* v1.60.337 数据体检条：充分/勉强/不足三档上色，判据逐条摊开（只读，不改判定） */
function dataHealthHtml(dh){
  if (!dh || !dh.available) return '';
  var col = dh.grade === '充分' ? '#0b6b38' : (dh.grade === '不足' ? '#c62828' : '#b26a00');
  var bg = dh.grade === '充分' ? '#f3f8f3' : (dh.grade === '不足' ? '#fdf3f2' : '#fdf8ef');
  var bad = (dh.checks || []).filter(function (c) { return !c.ok && !c.soft; });
  var soft = (dh.checks || []).filter(function (c) { return !c.ok && c.soft; });
  var srcTxt = /^未回传/.test(String(dh.source)) ? '<span style="color:#b26a00">' + esc(dh.source) + '</span>' : esc(dh.source);
  return '<div style="font-size:11px;line-height:1.6;margin:2px 0 6px;padding:5px 8px;border-radius:5px;background:' + bg
    + ';border-left:3px solid ' + col + '">'
    + '<b style="color:' + col + '">数据体检（v1.60.348）：' + esc(dh.grade) + '</b>　'
    + esc(dh.bars + ' 根（处理 ' + dh.processed + '）｜' + dh.first + '~' + dh.last
      + '｜缺口 ' + dh.gaps_n + ' 处（缺约 ' + dh.miss_bars + ' 根）｜来源 ') + srcTxt + esc('｜复权 ' + dh.adjust)
    + (dh.today_lag == null ? '' : ('｜末根距今 ' + dh.today_lag + ' 天'))
    + '<br><span style="color:#4e5b52">' + esc(dh.grade_reason || '') + '</span>'
    + (bad.length ? ('<br><span style="color:' + col + '">未过线：' + esc(bad.map(function (c) { return c.name + '（' + c.detail + '）'; }).join('；')) + '</span>') : '')
    + (soft.length ? ('<br><span style="color:#78909c">提示（不影响数据可用性，但影响能否谈趋势）：' + esc(soft.map(function (c) { return c.detail; }).join('；')) + '</span>') : '')
    + (dh.gap_basis ? ('<br><span style="color:#78909c">缺口口径：' + esc(dh.gap_basis) + '</span>') : '')
    + (dh.coarse_note ? ('<br><span style="color:#8e0000">粗级别说明：' + esc(dh.coarse_note) + '</span>') : '')
    + (dh.thresholds ? ('<br><span style="color:#9aa5ad">判据阈值：' + esc(dh.thresholds)
      + '（更多 → 数据体检阈值' + (dh.cfg_custom ? ' · <b style="color:#b26a00">已自定义</b>'
        : (dh.cfg_level ? ' · <b>' + esc(dh.cfg_level) + '档默认</b>' : ' · 默认')) + '）</span>') : '')
    + '</div>';
}

function structCard(d, klines, label, lvName){
  /* v1.60.343：引擎返回的结果对象是不可变快照（frozen），自检不能往上挂字段——
     这里用原型继承做一个只读视图，原对象一个字节都不动，三条渲染路径（单级别/联立/回放）都自动覆盖。 */
  if (d && !d.self_check && typeof structureSelfCheck === "function") {
    try { d = Object.assign(Object.create(d), { self_check: structureSelfCheck(klines, d) }); } catch (e) {}
  }
  const s = d.structure, meta = d.meta;
  /* v1.60.184：K 线少到还没形成中枢时，下面的递归级别/段多义性会读空对象而抛
     Cannot read properties of undefined（100 根周线只会合成 20 来根，正是这条）。
     与其让整页报红，不如把「为什么算不出」直接写在卡上。 */
  if (!klines || klines.length < 30 || !d.pivots || !d.pivots.length) {
    /* v1.60.342：这条「结构不足」是早退分支，原先把体检条整个跳过了——而样本最短的
       恰恰就是季线/年线（19~26 根），体检与「粗级别说明」在最该出现的地方反而看不见。
       这里把体检条补在「结构不足」之前，缺数据的原因（根数/缺口/来源）就写在卡上。 */
    return '<div class="lvl-title">' + esc(label) + '<small> · ' + ((meta && meta.kline_count) || (klines || []).length) +
      '根</small></div>' + dataHealthHtml(d.data_health)
      + (d.self_check ? ('<div style="font-size:11px;line-height:1.5;margin:-2px 0 6px;color:' + (d.self_check.ok ? '#4e5b52' : '#c62828') + '">' + (d.self_check.ok ? '✓ ' : '✗ ') + esc(d.self_check.note) + '</div>') : '') +
      '<div class="trend-box"><div class="t">结构不足</div><div class="d">' +
      'K 线只有 <b>' + ((klines || []).length) + '</b> 根，还没形成可用中枢（成笔、成枢通常要 30 根以上）。<br>' +
      '这不是行情错，是样本太短：把「拉取根数」调大或留空用默认，再点一次拉取分析。</div></div>';
  }
  const vv = d.volume_verdict;
  /* v1.60.4：标题同时给「最新收盘」和「现价（来源）」——两者不一致时（盘中查行情）
     用户一眼就知道结构是按哪根 K 线算的、现在价在哪儿，不用自己比对 */
  const sSpot = rvSpotOf(meta && meta.code);
  /* v1.60.97：结论依赖历史起点——同一标的、同一级别，周线拉 232 根与 510 根会得出不同的背驰/方向。
     所以标题必须把「这段结论是建立在哪段历史上」写出来，用户才能判断该不该信。 */
  const span = (meta && meta.range && meta.range[0] && meta.range[1])
    ? '（' + meta.range[0] + '~' + meta.range[1] + '）' : '';
  let h = '<div class="lvl-title">' + esc(label) + '<small> · ' + meta.kline_count + '根' + span + ' · 最新收盘 ' + meta.last_close +
          (sSpot !== null ? ' · 现价 <b style="color:#1a3d6d">' + sSpot.toFixed(2) + '</b>（实时）' : '') +
          '</small></div>';
  /* v1.60.337 数据体检：结论之前先交代这份数据够不够（根数/首末/缺口/来源/复权/证据档） */
  h += dataHealthHtml(d.data_health);
  /* v1.60.343 结构自检：体检说的是「数据够不够」，这一行说的是「引擎自己有没有打架」 */
  if (d.self_check) {
    h += '<div style="font-size:11px;line-height:1.5;margin:-2px 0 6px;color:'
      + (d.self_check.ok ? '#4e5b52' : '#c62828') + '">'
      + (d.self_check.ok ? '✓ ' : '✗ ') + esc(d.self_check.note) + '</div>';
  }
  var _moCard = mainPivotOf(d), _posShow = s.position;
  var _trendCard = String(s.effective_trend || s.trend || "—");
  /* v1.60.334：趋势结论两种口径并列。上面按 [ZD,ZG]（中枢区间）判趋势，是操作口径；
     原文第 20 课「走势级别延续定理二」要求按 [DD,GG]（波动区间）判——重叠即扩张=更大级别中枢，
     本级别不成趋势。两者不一致时必须当场说明，不能让「上涨趋势」四个字单独站着。 */
  var _st334 = s.strict_trend || null;
  var _strictLine = (_st334 && _st334.last_kind && /上涨|下跌/.test(_trendCard) && /扩张|相交/.test(_st334.last_kind))
    ? '<br><b style="color:#b26a00">严格口径（第20课定理二）</b>：' + esc(_st334.last_kind)
      + ' — 相邻中枢波动区间 [DD,GG] 重叠即「扩张」，按原文属更大级别中枢，本级别不构成趋势；'
      + '上面这句是 [ZD,ZG] 操作口径，两条并列披露，买卖点判定不变'
    : '';
  if (_moCard && _moCard.fallback === "seg_stale_pen" && _moCard.box) {
    _trendCard = _trendCard.replace(/ZG\s*=\s*[\d.]+/g, "中枢上沿 " + _moCard.box.ZG.toFixed(4))
      + "（点位口径按最近笔中枢）";
    var _cb = _moCard.box, _cp = (meta && isFinite(meta.last_close)) ? meta.last_close : null;
    var _cpos = (_cp !== null && _cp > _cb.ZG) ? "上方" : ((_cp !== null && _cp < _cb.ZD) ? "下方" : "区间内");
    _posShow = "点位中枢" + _cpos + "（下沿 " + _cb.ZD.toFixed(2) + " / 上沿 " + _cb.ZG.toFixed(2) + "，最近笔中枢）";
  }
  h += '<div class="trend-box"><div class="t">' + esc(_trendCard) + '</div>';
  h += '<div class="d">位置：' + esc(_posShow) + '<br>防狼术：' + esc(s.guard_filter) + _strictLine +
       (s.finished === true
         ? '<br>走势完成度：已完成（原理一"走势终完美"的判定前提成立）'
         : (s.finished === false
           ? '<br>走势完成度：<b style="color:#c62828">未完成</b>（最后中枢仍在延伸，盘整/趋势结论仅为当下近似）'
           : '')) +
       /* v1.60.177 完成判定分档：原文强证据只有三条，近似分支必须自认 */
       (s.finished_grade
         ? '<br>完成判定档：<b>' + ({strict_divergence: "严格·本级别背驰", strict_third_point: "严格·反向三类买卖点",
             strict_reverse_break: "严格·末中枢反向有效击穿", approx_pivot_cut: "近似·仅中枢切断", unfinished: "未完成"}[s.finished_grade] || esc(s.finished_grade)) + '</b>'
           + (s.finish_evidence && s.finish_evidence.basis ? '<span style="color:#5f6368">（' + esc(s.finish_evidence.basis) + '）</span>' : '')
         : '') +
       (d.finish_grade_original && d.finish_grade_original.grade
         ? '<br>原文口径完成档：<b>' + ({strict_divergence: "严格·本级别背驰", strict_third_point: "严格·次级别确认的反向三类买卖点",
             approx_pivot_cut: "近似·未满足原文两类强证据", unfinished: "未完成"}[d.finish_grade_original.grade] || esc(d.finish_grade_original && d.finish_grade_original.grade)) + '</b>'
           + (d.finish_grade_original && d.finish_grade_original.basis ? '<span style="color:#5f6368">（' + esc(d.finish_grade_original.basis) + '）</span>' : '')
         : '') +
       (s.feature_sequence_audit
         ? '<br>特征序列审计：<b>' + s.feature_sequence_audit.n + '</b> 段 · 合并前包含 ' + s.feature_sequence_audit.containment_before
           + ' 对 · 合并后 <b style="color:' + (s.feature_sequence_audit.containment_after ? '#c62828' : '#0b6b38') + '">'
           + s.feature_sequence_audit.containment_after + '</b> 对 · 缺口终结 ' + s.feature_sequence_audit.gap_terminals
           + ' 段 · 无效 <b style="color:' + (s.feature_sequence_audit.invalid_segments ? '#c62828' : '#0b6b38') + '">'
           + s.feature_sequence_audit.invalid_segments + '</b> 段'
         : '') +
       (_moCard && _moCard.fallback === "seg_stale_pen"
         ? '<br><span style="color:#8e0000">点位口径：段中枢已远离现价，改用最近笔中枢 '
           + _moCard.box.ZD.toFixed(2) + '~' + _moCard.box.ZG.toFixed(2) + '；走势类型仍按段中枢。</span>'
         : '') +
       '</div></div>';
  /* v1.60.366 判据同源对账：走势用哪套中枢、背驰用哪套中枢，必须并排给数字 */
  var _ds = d.divergence_same_source;
  if (_ds) {
    var _dsFb = _ds.fallback === true;
    var _dsBad = (_ds.conflict_n || 0) > 0;
    var _dsCol = _dsBad ? '#b3261e' : (_dsFb ? '#8a6d00' : '#0b6b38');
    h += '<div style="font-size:10px;line-height:1.6;color:' + _dsCol + ';margin:2px 0 6px;padding:6px 8px;background:#fafafa;border-left:3px solid ' + _dsCol + '">'
      + '<b>判据同源对账</b>：走势中枢 <b>' + (_ds.main_pivots_n || 0) + '</b> 座（' + esc(_ds.main_pivot_kind || '—') + ' 口径）'
      + ' / 背驰中枢 <b>' + (_ds.pen_pivots_n || 0) + '</b> 座（笔，延伸口径 ' + esc(_ds.pen_extend_rule || '—') + '）'
      + '｜' + (_dsFb
        ? '<b>已回落笔中枢</b>：' + (_ds.rewritten_n || 0) + ' 条候选的背驰口径改写为「次级别…」，本级别不构成趋势背驰，一类点只能作次级别参考'
        : (_ds.scope_kind === "pan"
          ? '<b>同源·盘整背驰</b>：背驰与走势用同一套中枢；盘整背驰按原文只产二类点，不产一类'
          : (_ds.scope_kind === "none" ? '<b>同源</b>：本轮无背驰配对，同源判定不适用' : '<b>同源</b>：背驰与走势用同一套中枢，本级别趋势背驰成立')))
      + (_dsBad ? '<br><b>矛盾 ' + _ds.conflict_n + ' 条：走势盘整却标本级别趋势背驰</b>' : '')
      + '<br><span style="color:#777">' + esc(_ds.note || '') + '</span></div>';
  }
  /* v1.60.367 笔中枢延伸口径单一真值：默认收盘确认，旧影线口径只作数量对照 */
  var _pc = d.pen_pivot_caliber;
  if (_pc) {
    h += '<div style="font-size:10px;line-height:1.6;color:#37474f;margin:0 0 6px">'
      + '<b>笔中枢口径</b>：展示 ' + (_pc.display_rule === 'close_confirm' ? '收盘确认' : '影线相交')
      + ' <b>' + (_pc.n || 0) + '</b> 座（延伸升级 ' + (_pc.upgraded_n || 0) + ' 座）'
      + (_pc.display_rule === 'close_confirm'
        ? '｜展示即判定口径（同一份中枢），不存在两套数'
        : '｜判定口径（收盘确认）' + (_pc.cc_n || 0) + ' 座（差 ' + ((_pc.diff || 0) > 0 ? '+' : '') + (_pc.diff || 0) + '），判定一律按后者')
      + (_pc.sensitive ? '；<b>两口径差 ' + Math.round((_pc.ratio || 0) * 100) + '%，本级别笔中枢不稳，次级别参考要打折</b>' : '')
      + '</div>';
  }
  /* v1.60.177 区间套：切片实现（按信号所在走势切次级别 K 线）+ 最低级别底盘，通过数照实报 */
  var _in2 = d.interval_nesting;
  if (_in2) {
    var _passN = _in2.passed_n || 0, _sigN = _in2.signal_n || 0;
    var _lvLow = _in2.lowest_level && _in2.lowest_level.level;
    var _md = (_in2.mode === "sliced") ? "切片" : "预计算";
    h += '<div style="font-size:10px;color:' + (_passN ? "#0b6b38" : "#8a6d00") + ';margin:2px 0 4px">'
      + '<b>区间套</b>（' + esc(_md) + '·' + (_in2.layer_count || 0) + ' 层：' + esc((_in2.levels || []).join('/')) + '）'
      + '：检验 ' + _sigN + ' 个信号，两层同时成立 <b>' + _passN + '</b> 个'
      + (_passN ? '' : '（照实报 0，不拿单层 hit 冒充两层通过）')
      + (function () {
        var ps = (_in2.per_signal || []).filter(function (p) { return p.passed; });
        if (!ps.length) return '';
        var cross = ps.filter(function (p) { return p.level_pick && p.level_pick !== '相邻级别'; }).length;
        if (!cross) return '；次级别：全部用相邻级别';
        var sk = [];
        ps.forEach(function (p) { (p.skipped_levels || []).forEach(function (x) { sk.push(x.level + (x.why === 'slice_too_short' ? '(根数不足)' : '(无同向背驰)')); }); });
        var tally = {};
        sk.forEach(function (k) { tally[k] = (tally[k] || 0) + 1; });
        var uniq = Object.keys(tally).map(function (k) { return k + '×' + tally[k]; }).join('、');
        return '；次级别：<b>' + cross + '</b> 个用跨级（相邻级别在该窗口内不成形' + (uniq ? '：' + esc(uniq) : '') + '）';
      })()
      + (_lvLow ? '；最低级别 = <b>' + esc(_lvLow) + '</b>（原文 L1239 次级别不能无限下去，数据可达的最低周期就是底盘）' : '')
      + (_in2.lowest_level && _in2.lowest_level.note ? '；' + esc(_in2.lowest_level.note) : '')
      /* v1.60.179：通过数分两栏（相邻/跨级），失败必须给原因，逐信号台账可展开 */
      + (function () {
        var all = _in2.per_signal || [];
        if (!all.length) return '';
        var st = all.filter(function (p) { return p.passed && p.level_pick === '相邻级别'; }).length;
        var cr = all.filter(function (p) { return p.passed && p.level_pick && p.level_pick !== '相邻级别'; }).length;
        var R = { no_same_side_div_at_lowest: '最低级别窗口内无同向背驰', layer_not_contained: '有同向背驰但区间不被上层包含',
          only_one_layer: '只接了一层（不构成区间套）', all_levels_too_short: '各级切片根数都不足', no_self_span: '上层无可切跨度',
          coverage_gap_at_first_level: '更低级别数据不覆盖该窗口（不是判据失败）',
          window_broken: '时间窗口错', unknown: '未分类' };
        var fr = {};
        all.forEach(function (p) { if (!p.passed) { var r = p.fail_reason || 'unknown'; fr[r] = (fr[r] || 0) + 1; } });
        var fk = Object.keys(fr);
        var l1 = all.filter(function (p) { return (p.attempts || []).some(function (x) { return x.layer === 1 && x.outcome === 'hit'; }); }).length;
        var l2 = all.filter(function (p) { return (p.attempts || []).some(function (x) { return x.layer >= 2; }); }).length;
        var out = '；口径分报：相邻级别 <b>' + st + '</b> 个 · 跨级 <b>' + cr + '</b> 个（不合并成一个通过数）'
          + '；漏斗：信号 ' + all.length + ' → 首层命中 <b>' + l1 + '</b> → 接上第二层 <b>' + l2 + '</b> → 两层成立 <b>'
          + all.filter(function (p) { return p.passed; }).length + '</b>'
          + (typeof _in2.min_bars === 'number' ? '；minBars = <b>' + _in2.min_bars + '</b>（v1.60.196 已撤 18/24/30 固定门槛；原文未给数值，只要求切片至少 3 笔结构。结构不足记 slice_too_short，不判不成立）' : '');
        /* v1.60.181：每级数据覆盖区间 + 覆盖闸（数据没有 ≠ 判据不成立） */
        (function () {
          var cov = _in2.level_coverage || [];
          if (!cov.length) return;
          out += '；级别数据覆盖：' + cov.map(function (x) {
            var _s = (x.start == null ? '—' : String(x.start).slice(0, 10));
            var _e = (x.end == null ? '—' : String(x.end).slice(0, 10));
            return esc(x.level) + ' ' + esc(_s) + '→' + esc(_e) + '（' + (x.bars == null ? 0 : x.bars) + '根）';
          }).join('、');
          var stops = _in2.coverage_stops || 0;
          if (stops) out += '；<b>覆盖闸</b>：' + stops + ' 个信号因「更低级别数据不覆盖该窗口」停止下探，记 coverage_gap 并保留已成立层（不算失败层）';
          var deep = _in2.deepest_distribution || {};
          var dk = Object.keys(deep);
          if (dk.length) out += '；实际探到：' + dk.map(function (k) { return esc(k) + '×' + deep[k]; }).join('、');
        })();
        if (fk.length) out += '；未通过 ' + all.filter(function (p) { return !p.passed; }).length + ' 个，原因：' +
          fk.map(function (k) { return esc(R[k] || k) + '×' + fr[k]; }).join('、');
        var rows = all.map(function (p) {
          var lay = (p.layers || []).map(function (x) {
            return x.layer + '·' + x.level + (x.hit ? '✓' : '✗') + '(' + x.slice_bars + '根' +
              (x.div_date ? '·' + String(x.div_date).slice(5) : '') + ')';
          }).join(' → ');
          return '<tr><td>' + esc(p.type) + '</td><td>' + esc(String(p.date).slice(0, 10)) + '</td><td>' + esc(p.dir || '') + '</td>'
            + '<td style="color:' + (p.passed ? '#0b6b38' : '#8e0000') + '"><b>' + (p.passed ? (p.passed_strict ? '通过·相邻' : '通过·跨级') : '未通过') + '</b></td>'
            + '<td>' + esc(lay || '-') + '</td>'
            + '<td>' + esc(p.passed ? '-' : (R[p.fail_reason] || p.fail_reason || '-')) + '</td></tr>';
        }).join('');
        out += '<details style="margin-top:3px"><summary style="cursor:pointer;color:#1a73e8">逐信号取证台账（' + all.length + ' 条，点开看每层切了多少根、跳过哪级）</summary>'
          + '<div style="max-height:220px;overflow:auto;margin-top:3px"><table style="width:100%;border-collapse:collapse;font-size:9.5px">'
          + '<tr style="background:#f1f3f4"><th>类型</th><th>日期</th><th>向</th><th>结论</th><th>逐层（层级·级别·是否hit·根数·背驰日）</th><th>失败原因</th></tr>'
          + rows + '</table></div></details>';
        return out;
      })()
      + '</div>';
  }
  /* v1.60.157 原文口径四条：跳空成中枢 / 段划分多义性 / 递归级别 / 几何力度。
     都是为了回答「原文定义到底实现了没有」——每条都印出可复算的数字，不印结论式空话。 */
  var _gp = d.gap_pivots, _sd = d.seg_decompositions, _plt = d.pivot_levels && d.pivot_levels.by_trend, _geo = d.divergence_geometry;
  if (_gp || _sd || _plt || _geo) {
    var _l1 = [];
    if (_gp && _gp.gaps) _l1.push('<b>跳空成中枢</b>：缺口 ' + _gp.gaps.length + ' 个 → 确认中枢 ' + _gp.pivots +
      ' 个（判据=' + esc(_gp.rule || '') + '）' +
      (_gp.gaps.length && _gp.pivots ? '；最近一处 ' + esc(_gp.gaps.filter(function (x) { return x.absorbed; }).slice(-1)[0].date) : ''));
    if (_sd && _sd.variants) _l1.push('<b>段划分多义性</b>：' + _sd.variants.map(function (v) { return zhTerm(v.name) + ' ' + v.count + ' 段'; }).join(' / ') +
      (_sd.consistent ? '（一致，无多义性）' : '（<b style="color:#c62828">四套不一致</b>：' + esc(zhTerm(_sd.differing.join('、'))) + '）'));
    if (_plt && _plt.levels) _l1.push('<b>递归级别</b>：走势类型 ' + _plt.levels[0].count + ' 段 → 上级中枢 ' + _plt.depth + ' 级' +
      (_plt.depth ? '' : '（不足 3 段重叠，按原文不冒充更高级别）'));
    if (_geo) _l1.push('<b>几何力度</b>：' + (_geo.comparable
      ? ('同向 ' + esc(_geo.dir) + ' 两段 幅度比 ' + _geo.amp_ratio + ' · 单位力度比 ' + _geo.unit_ratio +
        (_geo.weakened ? ' → <b style="color:#c62828">力度萎缩（背驰的力度要件成立）</b>' : ' → 未萎缩（不具背驰力度要件）'))
      : esc(_geo.reason || '不可比')));
    var _ap = d.alt_pivots;
    if (_ap && _ap.variants) {
      var _okv = _ap.variants.filter(function (v) { return v.ok; });
      var _dd = _ap.diff || {};
      _l1.push('<b>第二套分解</b>：' + (_okv.length
        ? _okv.map(function (v) { return '起点后移 ' + v.shift + ' 笔 → ' + v.seg_count + ' 段 / ' + v.pivot_count + ' 座中枢'; }).join('；') +
          '<br>　对照主口径 ' + _ap.main_count + ' 座：' + (_dd.comparable
            ? ('配对 ' + _dd.matched + ' 座，<b>' + (_dd.unmatched_main + _dd.unmatched_alt === 0
              ? '两套一一对应（等价划分，多义性只在段端点）'
              : '实质差异：主独有 ' + _dd.unmatched_main + ' 座、次独有 ' + _dd.unmatched_alt + ' 座') + '</b>' +
              ((_dd.matched > 0 && _dd.mean_zd_shift != null && _dd.mean_zg_shift != null)
                ? ('（配对 ' + _dd.matched + ' 座，ZD 平均偏移 ' + _dd.mean_zd_shift + '、ZG 平均偏移 ' + _dd.mean_zg_shift + '）')
                : '（无可配对中枢，偏移量不适用）'))
            : esc(_dd.reason || '不可比'))
        : '笔数不足，无法生成第二套'));
    }
    var _ap2 = d.alt_points;
    if (_ap2 && _ap2.length) {
      (function () {
        var ok1 = _ap2[0], ok2 = _ap2[1] || {};
        function one(x) {
          if (!x || !x.ok) return '不可用';
          var bad = (x.main_only || []).length + (x.alt_only || []).length;
          return '次套 ' + x.alt_total + ' 个 / 同 ' + x.both_count + ' / <b style="color:' + (bad ? '#c62828' : '#2e7d32') + '">主独有 ' +
            (x.main_only || []).length + '、次独有 ' + (x.alt_only || []).length + '</b>';
        }
        var names = [];
        (ok1.main_only || []).forEach(function (r) { names.push('主独有 ' + esc(r.type) + ' ' + esc(r.date)); });
        (ok1.alt_only || []).forEach(function (r) { names.push('次独有 ' + esc(r.type) + ' ' + esc(r.date)); });
        _l1.push('<b>第二套分解真重跑买卖点</b>（不是只查中枢存续）：后移 1 笔 → ' + one(ok1) + '；后移 2 笔 → ' + one(ok2) +
          (names.length ? ('<br><span style="color:#8e0000">翻案点：' + names.slice(0, 6).join('；') + (names.length > 6 ? ' 等' : '') +
            '——这些点换分解就换结论，主口径给的是「一种合法分解下的结论」，不是唯一结论。</span>') : ''));
      })();
    }
    var _di = d.data_integrity;
    if (_di && _di.rows) {
      _l1.push('<b>数据自洽体检</b>：<b>' + _di.rows + ' 根</b>，四价不自洽 ' + _di.bad_rows + ' 行（' +
        (_di.bad_rate * 100).toFixed(_di.bad_rate > 0 && _di.bad_rate < 0.01 ? 2 : 0) + '%）' +
        (_di.clean
          ? '<br><span style="color:#2e7d32">四价校验通过（最低 ≤ 开/收中的较小值 ≤ 开/收中的较大值 ≤ 最高），可以进入笔/中枢计算。</span>'
          : '<br><span style="color:#c62828">' + esc(_di.advice) + '（示例：' + (_di.samples || []).join('、') + '）</span>'));
    }
    var _sg = d.signal_grade;
    if (_sg && _sg.total) {
      (function () {
        var g = _sg;
        if (g.no_lower === g.total) return;   /* 没接次级别时不评级，避免假装有结论 */
        _l1.push('<b>信号分级</b>：<b>可交易 ' + g.tradeable + ' / 待确认 ' + (g.pending || 0) + ' / 观察 ' + (g.watch || 0) + ' / 降级 ' + g.downgraded + ' / 数据缺口 ' + g.data_gap +
        (g.no_lower ? ' / 未接次级别 ' + g.no_lower : '') + '</b>（共 ' + g.total + '）' +
          '；降级里 有反证 ' + g.downgraded_opposed + '、无同向背驰/未成走势 ' + g.downgraded_nodiv + '、时间错位 ' + g.downgraded_time +
          (g.tradeable_rate !== null ? '<br><span style="color:#8e0000">有证据候选的可交易率 = <b>' + (g.tradeable_rate * 100).toFixed(0) + '%</b>（' + g.tradeable + '/' + g.evidenced + '）——' : '<br><span style="color:#8e0000">') +
          (g.tradeable === 0 ? '<b>这一组里没有任何候选拿到次级别确认，页面上这些点都只能算「观察」，不能当入场依据。</b></span>' : '') +
          '<br><span style="color:#5d4037">观察态是「还没有可执行的点」，行动级单列为「观察」，不再挂降级；原判据（有反证 ' + ((g.watch_raw && g.watch_raw.opposed) || 0) + '、无同向背驰/未成走势 ' + ((g.watch_raw && g.watch_raw.nodiv) || 0) + '、未覆盖 ' + ((g.watch_raw && g.watch_raw.data_gap) || 0) + '）仍保留在候选上。</span><br>' +
          '<span style="color:#5d4037">分级只看证据：数据缺口（候选日期在次级别数据之外）既不等于通过、也不等于否决，单独列。</span>');
      })();
    }
    var _ldg = d.lower_diagnose;
    if (_ldg && _ldg.counts && _ldg.counts.has_lower_axis) {
      (function () {
        var c = _ldg.counts;
        var aligned = _ldg.rows.filter(function (r) { return r.state === "failed" && r.near_pen && r.in_lower_range; });
        _l1.push('<b>次级别零确认的根因</b>：<b>确认 ' + c.confirmed + '</b>、有反证 ' + c.opposed + '、无可依（次级别没背驰）' + c.nodiv +
          '、同向但时间未落窗 <b>' + c.time_missed + '</b>、候选日期不在次级别数据范围内 ' + c.unverified + '（共 ' + c.total + '）' +
          '<br><span style="color:#5d4037">failed 三态里 <b>time_missed = 0</b>：没有一例是「方向对、只差时间」被误杀；' +
          aligned.length + ' 个失败点的候选日期在次级别轴上都有笔、且落在数据范围内——' +
          '<b>不是窗口太短，是次级别当天真的没给背驰</b>。另一半「未验证」则是候选日期（2023-07、2026-04）远在分钟数据的起点之外。</span>');
      })();
    }
    var _ag = d.alt_grouping;
    if (_ag && _ag.variants && _ag.variants.length) {
      (function () {
        var rows = _ag.variants, base = _ag.base_count;
        var mAll = 0, missAll = 0, newAll = 0;
        rows.forEach(function (v) { mAll += v.matched; missAll += v.missing.length; newAll += v.new_pivots.length; });
        var off = rows.filter(function (v) { return v.mode === "offset1"; })[0];
        var cap8 = rows.filter(function (v) { return v.mode === "cap8"; })[0];
        _l1.push('<b>不同结合律下的中枢</b>：主口径 <b>' + base + ' 座</b>；四种换法合计 <b>配上 ' + mAll + ' 座、缺 ' + missAll + '、新增 ' + newAll + '</b>' +
          '<br><span style="color:#8e0000">方向上不对称：<b>延伸上限</b>（8 段 vs 9 段）几乎不敏感——' +
          (cap8 ? ('这一组配上 ' + cap8.matched + '/' + cap8.base_count + '、缺 ' + cap8.missing.length + '、末中枢' + (cap8.last_same ? '不变' : '变了')) : '') +
          '；<b>起算段</b>最敏感——' +
          (off ? ('整体后移一段后 ' + off.base_count + ' 座变 ' + off.alt_count + ' 座、配上 ' + off.matched + '、缺 ' + off.missing.length + '、末中枢' + (off.last_same ? '不变' : '变了') + '，买卖点候选 ' + (off.cand_count === null ? '—' : off.cand_count + ' 个') + '（主口径 ' + base + ' 座下的候选另计）') : '') +
          '。</span>' +
          '<br><span style="color:#5d4037">所以「中枢区间」这四个字必须带口径读：换起算段能换掉一半以上的中枢，换延伸上限基本不换。页面上的中枢边界只对「起算段 = 第一个不重叠位置」这一取法负责。</span>');
      })();
    }
    var _lda = d.label_diff_audit;
    if (_lda && _lda.length) {
      (function () {
        var mv = 0, fl = 0, al = 0, go = 0, eg = [];
        _lda.forEach(function (v) {
          if (!v.ok) return;
          mv += v.structure_moved; fl += v.label_flicker; al += v.anchor_alive_point_gone; go += v.anchor_gone;
          v.rows.forEach(function (r) {
            if (r.verdict === "structure_moved" && eg.length < 2 && r.main_anchor && r.alt_anchor) {
              eg.push(r.date + ' ' + r.from + '→' + r.to + '（锚 ZG ' + r.main_anchor[0] + '→' + r.alt_anchor[0] + '）');
            }
          });
        });
        if (!(mv + fl + al + go)) return;
        _l1.push('<b>类型变/消失的定性</b>：<b>结构真换了 ' + mv + ' 个</b>、<b>标签抖动 ' + fl + ' 个</b>、中枢还在但点没了 ' + al + ' 个、连中枢也没了 ' + go + ' 个' +
          (fl === 0 ? '<br><span style="color:#2e7d32">标签抖动为 0 —— 「同一天两个名字」不是命名不稳，是锚定的中枢边界真的变了，换个标签是对的。</span>' : '') +
          (eg.length ? ('<br><span style="color:#8e0000">' + eg.join('；') + '</span>') : ''));
      })();
    }
    var _apa = d.alt_pair_audit;
    if (_apa && _apa.length) {
      (function () {
        var cov = 0, pr = 0, ch = 0, mi = 0, names = [];
        _apa.forEach(function (v) {
          if (!v.ok) return;
          cov += v.covered_main; pr += v.paired_count; ch += v.type_changed_count; mi += v.missing_count;
          v.type_changed.forEach(function (x) { if (names.length < 3) names.push(x.date + ' ' + x.from + '→' + x.to); });
        });
        if (!cov) return;
        _l1.push('<b>配对上限审计</b>：次级别真正覆盖得到的主口径候选共 ' + cov + ' 个（这就是配对的分母，不是候选总数），' +
          '配成 ' + pr + ' 个（<b>' + Math.round(pr * 100 / cov) + '%</b>）、换分解后<b>类型变了 ' + ch + ' 个</b>、<b>点直接消失 ' + mi + ' 个</b>' +
          (names.length ? ('<br><span style="color:#8e0000">类型翻转举例：' + names.join('；') + '——同一天、两个名字，所以配不上。</span>') : ''));
      })();
    }
    var _alv = d.alt_lower_verify;
    if (_alv && _alv.length) {
      (function () {
        var tot = 0, pr = 0, fl = 0, gain = 0, loss = 0;
        _alv.forEach(function (v) { if (!v.ok) return; tot += v.total; pr += v.paired; fl += v.flip_count; gain += v.gain; loss += v.loss; });
        _l1.push('<b>多义性对次级别确认的影响</b>：换分解后重跑出 ' + tot + ' 个点，与主口径按「类型+日期」配对 ' + pr +
          ' 对，<b>次级别三态翻转 ' + fl + ' 个</b>' + (fl ? ('（' + gain + ' 个从「没证据」变「有反证」、' + loss + ' 个反向）') :
            '——说明这一层对分解不敏感：换分解主要改「点是否存在」，不改「次级别认不认」'));
      })();
    }
    var _lv = d.lower_verify;
    if (_lv && _lv.has_lower) {
      var _pct = (_lv.cover_rate === null || _lv.cover_rate === undefined) ? "—" : (_lv.cover_rate * 100).toFixed(1) + "%";
      _l1.push('<b>次级别验证三态</b>：已确认 ' + _lv.confirmed + ' 个、未通过 ' + _lv.failed + ' 个（<b>真反证 ' + _lv.failed_opposed +
        ' 个、次级别压根没背驰 ' + _lv.failed_nodiv + ' 个</b>）、<b>未验证 ' + _lv.unverified + ' 个</b>' +
        '<br>可验证比例：主级别 ' + _lv.main_total + ' 根里只有 <b>' + _lv.main_in_window + ' 根（' + _pct + '）</b>落在次级别窗口内' +
        (_lv.confirmed === 0 && (_lv.failed + _lv.unverified) > 0 ? '<br><span style="color:#8e0000">这组数据里没有一个候选真正拿到次级别确认；' +
          (_lv.unverified ? (_lv.unverified + ' 个是次级别压根没覆盖到（没证据，不是被否决），') : '') +
          (_lv.failed ? ('另外 ' + _lv.failed + ' 个是次级别覆盖了但方向反（有反证）。') : '') + '两者要分开看。</span>' : ''));
    }
    var _lc = d.lower_coverage;
    if (_lc && _lc.has_lower && _lc.window_from) {
      var _lcBad = _lc.mislabeled;
      _l1.push('<b>次级别覆盖审计</b>：次级别窗口 ' + esc(_lc.window_from) + ' ~ ' + esc(_lc.window_to) + ' ｜ 候选 ' + _lc.total +
        ' 个：窗口内 ' + _lc.covered + '、窗口前 ' + _lc.before + '、窗口后 ' + _lc.after +
        (_lcBad ? ('<b style="color:#c62828">，其中 ' + _lcBad + ' 个把「没覆盖」写成了「次级别背驰不成立」</b>——没数据不等于不成立，这类必须当「未验证」用') :
          '，没有误标') +
        (_lc.alt && _lc.alt.total ? ('<br>第二套重跑出的 ' + _lc.alt.total + ' 个点里，' + _lc.alt.outside + ' 个日期在次级别窗口外，它们的「次级别确认」同样是空的。') : ''));
    }
    var _ap3 = d.alt_points_recalc;
    if (_ap3 && _ap3.length) {
      (function () {
        var a1 = _ap3[0], a2 = _ap3[1] || {}, s1 = (_ap2 && _ap2[0]) || {}, s2 = (_ap2 && _ap2[1]) || {};
        function c(x) { return x && x.ok ? x.both_count : '—'; }
        var diffName = [];
        (a1.main_only || []).forEach(function (r) { if (!(s1.main_only || []).some(function (q) { return q.type === r.type && q.date === r.date; })) diffName.push('背驰重算后丢 ' + esc(r.type) + ' ' + esc(r.date)); });
        _l1.push('<b>背驰也在新结构上重算</b>（不再平移主口径笔号）：保住数 后移1笔 ' + c(s1) + '→<b>' + c(a1) + '</b>、后移2笔 ' + c(s2) + '→<b>' + c(a2) + '</b>' +
          (diffName.length ? ('<br><span style="color:#8e0000">' + diffName.join('；') + '——这个点靠「背驰 + 中枢」两条腿，换分解后背驰在新线段上不成立。</span>') :
            '<br><span style="color:#2e7d32">除上述样本外，点集未因背驰重算而变：多数候选主要靠中枢结构判定，背驰只对「一买/一卖」类是硬前提。</span>'));
      })();
    }
    var _as = d.alt_sensitivity;
    if (_as && _as.total) {
      var _bad = _as.fragile + _as.invalidated;
      _l1.push('<b>多义性对结论的影响</b>：候选 ' + _as.total + ' 个 → 稳定 ' + _as.anchored + '、<b style="color:' +
        (_bad ? '#c62828' : '#2e7d32') + '">脆弱 ' + _as.fragile + ' / 失效 ' + _as.invalidated + '</b>、未知 ' + _as.unknown +
        (_bad ? ('（' + _as.rows.filter(function (r) { return r.status !== 'anchored'; })
          .map(function (r) { return esc(r.type) + ' ' + esc(r.date) + '（两套里只成立 ' + r.found_in + '/' + r.of + '）'; }).join('、') +
          '：换起点可能翻案，别当铁结论') : '（全部锚定中枢在两套分解里都成立）'));
    }
    /* v1.60.182 零轴硬判 / 线段终结路径 / 讲义七项 */
    (function () {
      var _pm = d.course_pen_modes, _bm = d.buy_point_modes, _do = d.divergence_original;
      if (!_pm && !_bm && !_do) return;
      var _m2 = [];
      if (_do && (_do.pairs || []).length) {
        var ps = _do.pairs || [];
        var aN = ps.filter(function (p) { return p.cond_a_zero_dif; }).length;
        var looseOnly = ps.filter(function (p) { return p.zero_retrace_loose && !p.cond_a_zero_dif; }).length;
        _m2.push('<b>零轴硬判</b>：背驰对 ' + ps.length + ' 个里 cond_a（回抽零轴且 DIF 不创新极值）成立 <b>' + aN +
          '</b> 个；旧 3%/金叉容差口径单独成立 <b>' + looseOnly + '</b> 个（只作对照，不再决定 hit）。' +
          '<span style="color:#6d4c41">原文没给容差，所以这里只认「DIF 真实穿越 0 轴」这个零容差事件。</span>');
      }
      var tb = {};
      (d.segments || []).forEach(function (x) { var k = x.term_by || '未标'; tb[k] = (tb[k] || 0) + 1; });
      var tbS = Object.keys(tb).map(function (k) {
        var lab = { both_pen_first: '笔破坏在先（两条都成立）', both_feature_first: '特征序列在先（两条都成立）',
          feature_only: '仅特征序列分型', pen_only: '仅笔破坏', feature_gap_confirmed: '缺口反向确认', extended: '延伸到末笔' }[k] || k;
        return lab + ' ' + tb[k];
      }).join('、');
      if (tbS) _m2.push('<b>线段终结路径</b>：共 ' + (d.segments || []).length + ' 段——' + tbS +
        '。<span style="color:#6d4c41">「仅笔破坏」的段单独计数，便于判断原文第一种情况的读法是否用过头。</span>');
      if (_pm && _pm.summary) {
        var ps2 = _pm.summary;
        _m2.push('<b>讲义七项 · 笔三项</b>：笔 ' + ps2.pens + ' ｜分型区间交集允许（补计数）<b>' + ps2.overlap_n +
          '</b> 笔 ｜打横笔 <b>' + ps2.sideway_n + '</b> 笔 ｜次低（次高）点成笔变体多出 <b>' + ps2.sub_extreme_added + '</b> 笔' +
          '<br><span style="color:#6d4c41">打横笔口径（自定）：幅度<8% 且 跨度≥20 根；次低点成笔口径（自定）：价差 ≤ 首选幅度 50%。</span>');
      }
      if (_bm && _bm.third_modes) {
        var t3 = _bm.third_modes, at3 = _bm.alt_third || {}, sc = _bm.second_class || {}, tf = _bm.top_third_sell_filter || {};
        _m2.push('<b>讲义七项 · 买点四项</b>：三买 <b>' + t3.n + '</b> 个（模式一 ' + t3.mode1_n + ' / 模式二 ' + t3.mode2_n +
          ' / 未归类 ' + t3.unclassified_n + '）｜另类三买 <b>' + (at3.n || 0) + '</b>（≥2.0× ' + (at3.alt20_n || 0) +
          ' / 1.5–2.0× ' + (at3.alt15_n || 0) + ' / 离开段≥3笔 ' + (at3.struct_ok_n || 0) + '）｜类二买 ' + (sc.n || 0) +
          '（中枢内 <b>' + (sc.complete_n || 0) + '</b> / 上沿 ' + (sc.edge_n || 0) + ' / 下沿 ' + (sc.below_edge_n || 0) +
          ' / 中枢外 ' + (sc.outside_n || 0) + '；①上移+②DIF<0 同时成立 <b>' + (sc.class2_n || 0) + '</b>）｜未出三卖通过 <b>' + (tf.pass_n || 0) +
          '</b>（放弃 ' + (tf.fail_n || 0) + '，后20根胜率差 ' + (tf.edge_pt === null ? 'NA' : tf.edge_pt + 'pt') + '）｜三买后再给一次：创新高 ' + (_bm.summary.retry_new_high_n || 0) +
          ' / 首次未创新高 ' + (_bm.summary.retry_one_more_n || 0) + ' / 按讲义放弃 ' + (_bm.summary.retry_abandon_n || 0) +
          '<br><span style="color:#6d4c41">模式二前提＝「前面真有一买」+「离开幅度≥中枢高度」（自定）；另类三买门槛＝离开幅度≥1.5 倍中枢高度（自定）。' +
          '<b>v1.60.326 修正</b>：类二买改按笔归属锚定 + DIF 前提真实计算，计数改用 form_code（旧版按前缀过滤，「完整形态」恒 0）；' +
          '另类三买补「离开段≥3笔」；未出三卖筛选的胜率差 &lt;5pt 即判无区分度，只披露。</span>');
      }
      var _v3 = d.v326;
      if (_v3) {
        var _ma = _v3.ma_cross_area || {}, _tr = _v3.trend_confirmed || {}, _d3o = _v3.div_outcome3 || {}, _up = _v3.pivot_upgrade || {}, _mm = _v3.level_mismatch || {};
        _m2.push('<b>v1.60.326 原文补全</b>：均线相交面积（S35）' +
          (_ma.valid ? ('面积缩小 ' + (_ma.shrink_share === null ? 'NA' : (_ma.shrink_share * 100).toFixed(1) + '%') +
            '（' + (_ma.n_new_extreme || 0) + ' 组 · 只披露）') : ('<span style="color:#b26a00">作废：</span>' + esc(_ma.note || ''))) +
          '｜趋势确认（S66）' + (_tr.confirmed ? '<b>已形成</b>' : '未形成') + '（上移中枢 ' + (_tr.up_pair_n || 0) +
          ' / 三买 ' + (_tr.third_after_n || 0) + ' / 向上背驰 ' + (_tr.up_div_n || 0) + '，按' + esc(_v3.trend_pivot_basis || '') + '）' +
          '｜背驰后三分类（S65）<b>' + esc(_d3o.state || 'NA') + '</b>（' + esc(_d3o.why || '') + '）' +
          '｜中枢升级（C1）' + (_up.up_n || 0) + '/' + (_up.pivot_n || 0) + ' 座' +
          ((_up.approx && _up.approx.length) ? ('，最近≈' + _up.approx[_up.approx.length - 1].level_pen + '（笔口径）') : ''));
        if (_mm.hit) _m2.push('<span style="color:#b00020"><b>⚠ 级别错配（C2）</b>：' + esc(_mm.note) + '</span>');
      }
      var _v7d = d.v327, _v328d = (d.v328 || {}).time_window_trend;
      if (_v7d) {
        var _psd = _v7d.pivot_state_ops || {}, _twd = _v7d.time_window || {},
            _rtd = _v7d.reversal_trap || {}, _lgd = _v7d.ledger || {};
        _m2.push('<b>v1.60.327 教材缺口补全</b>：中枢状态（S30）<b>' + esc(_psd.state || '判不出') + '</b>' +
          (_psd.a ? ('，前两座未合并中枢 ' + _psd.a.ZD + '~' + _psd.a.ZG + ' / ' + _psd.b.ZD + '~' + _psd.b.ZG +
            '，重叠 ' + _psd.overlap + '、间隔 ' + _psd.gap) : '') +
          '<br>时间之窗（S47）：对数 ' + (_twd.n || 0) + '，对称 ' + (_twd.sym_n || 0) +
          (_twd.mean_ratio == null ? '' : '，均值比 ' + _twd.mean_ratio) + ( _twd.valid ? '' : '（对数 &lt;8，不给结论）') +
          '<br>反转式陷阱（S75）：' + esc(_rtd.verdict || '判不出') + '，走势类型末三段 ' +
          esc((_rtd.seq || []).join('→') || '—') + (_rtd.basis ? ('，口径=' + esc(_rtd.basis)) : '') +
          (_rtd.evidence ? ('；盘整段 MACD 峰值 ' + _rtd.evidence.peak + '、末柱 ' + _rtd.evidence.last +
            '，面积' + (_rtd.evidence.closed ? '已走完' : '未走完') + '，中枢' + (_rtd.evidence.upgraded ? '已升级' : '未升级')) : '') +
          (_v328d ? ('<br>走势级时间之窗（v1.60.328，原文讲走势不讲笔）：走势段 ' + (_v328d.seg_n || 0) + ' 段，同向相邻 '
            + (_v328d.n || 0) + ' 对，对称 ' + (_v328d.sym_n || 0) + (_v328d.mean_ratio == null ? '' : '，均值比 ' + _v328d.mean_ratio)
            + ( _v328d.valid ? '' : '（段对 &lt;4，不给结论）') + '；' + esc(_v328d.compare || '')) : '') +
          (function () {
            var _sv = (d.structure || {}).strict_trend;
            if (!_sv || !_sv.stats) return '';
            var st2 = _sv.stats;
            return '<br>严格走势类型（v1.60.334 · 第20课定理二）：<b>' + esc(_sv.last_kind || '—') + '</b>'
              + '（相邻中枢 ' + (st2.pairs || 0) + ' 对：扩张 ' + ((st2.expand_up || 0) + (st2.expand_down || 0))
              + ' / 区间相交 ' + (st2.overlap || 0) + ' / 依次抬升·降低 ' + ((st2.up || 0) + (st2.down || 0)) + '）'
              + ((_sv.seq && _sv.seq.length) ? ('，序列 ' + esc(_sv.seq.map(function (x) { return x.kind; }).join('→'))) : '')
              + '<br><span style="color:#6d4c41">' + esc(_sv.cut || '') + '；按 [DD,GG] 判，与上面 [ZD,ZG] 口径的趋势并列披露，不改买入卖出判定。</span>';
          })() +
          (function () {
            /* v1.60.335 第 44 课「中枢震荡的监视器」：原文只有提法，这里把读数摊开——只报结构，不据此定买卖。 */
            var _om = (d.structure || {}).osc_monitor;
            if (!_om || !_om.available) return '';
            return '<br>中枢震荡监视器（v1.60.335 · 第44课）：末中枢 ' + _om.ZD + '~' + _om.ZG + '（高度 ' + _om.height + '）内 '
              + '越过边界的试探 <b>' + _om.probes + '</b> 次（上 ' + _om.probes_up + ' / 下 ' + _om.probes_down + '），逐次幅度 '
              + esc((_om.amps || []).join('→') || '—') + ' → <b style="color:'
              + (/发散/.test(_om.trend) ? '#b26a00' : (/收敛/.test(_om.trend) ? '#0b6b38' : '#5f6368')) + '">' + esc(_om.trend) + '</b>'
              + (_om.last_dir ? ('；最近一次' + _om.last_dir + '试探 ' + _om.last_amp + ' 倍中枢高度' + (_om.last_date ? '（' + esc(String(_om.last_date).slice(0, 10)) + '）' : '')) : '')
              + '<br><span style="color:#6d4c41">' + esc(_om.note || '') + '。原文只给「监视器」提法、未给量化阈值，本节只做读数，不作买卖依据。</span>';
          })() +
          (function () {
            /* v1.60.336 第 43 课「走势结构的表里关系」：里=结构方向、表=MACD 结构；同向才可作信号，背离只作警告。 */
            var _si = (d.structure || {}).surface_inner;
            if (!_si || !_si.available) return '';
            var _col = (_si.state === 'same_long' || _si.state === 'same_short') ? '#0b6b38'
              : (_si.state === 'undetermined' ? '#5f6368' : '#b26a00');
            return '<br>表里关系（v1.60.336 · 第43课）：里 <b>' + esc(_si.inner || '未定') + '</b>'
              + ( _si.inner_basis ? '（' + esc(_si.inner_basis) + '）' : '') +
              '　表 <b>' + esc(_si.surface || '中') + '</b>'
              + ( _si.surface_basis ? '（' + esc(_si.surface_basis) + '）' : '') +
              ' → <b style="color:' + _col + '">' + esc(_si.verdict || '表里未定') + '</b>' +
              (_si.hist3 && _si.hist3.length === 3 ? '，柱近三根 ' + _si.hist3.join('→') : '') +
              '<br><span style="color:#6d4c41">' + esc(_si.note || '') + '</span>';
          })() +
          '<br>教义台账：' + (_lgd.mapped || 0) + '/' + (_lgd.total || 0) + ' 条已落字段，剩 ' + (_lgd.unmapped_n || 0) +
          ' 条不入计算（' + esc((_lgd.unmapped || []).map(function (x) { return x.id + ' ' + x.t; }).join('、')) + '）');
      }
      if (_m2.length) {
        h += '<div style="font-size:11px;line-height:1.65;margin:6px 0 4px;padding:5px 8px;border-radius:5px;background:#f3f8f3;border-left:3px solid #2e7d32">' +
          '<b style="color:#2e7d32">原文口径收口（v1.60.182）：零轴硬判 / 线段终结路径 / 讲义七项</b><br>' + _m2.join('<br>') + '</div>';
      }
    })();
    h += '<div style="font-size:11px;line-height:1.65;margin:6px 0 4px;padding:5px 8px;border-radius:5px;background:#f6f8fb;border-left:3px solid #6a1b9a">' +
      '<b style="color:#6a1b9a">原文口径实现（v1.60.157）</b><br>' + _l1.join('<br>') + '</div>';
  }
  if (vv) h += '<div style="font-size:11px;line-height:1.6;margin:6px 0 4px;padding:5px 8px;border-radius:5px;background:#fafafa;border-left:3px solid ' + vv.color + '">' +
    '<b style="color:' + vv.color + '">量能·' + esc(vv.tag) + '</b>　' + esc(vv.txt) + '</div>';
  h += '<div class="stat-grid">';
  h += '<div class="stat"><b>' + meta.processed_count + '</b><span>处理后K线</span></div>';
  h += '<div class="stat"><b>' + d.pens.length + '</b><span>笔</span></div>';
  h += '<div class="stat"><b>' + d.segments.length + '</b><span>线段</span></div>';
  h += '<div class="stat"><b>' + d.pivots.length + '</b><span>中枢</span></div>';
  h += '<div class="stat"><b>' + (d.divergence ? (d.divergence.signal === "力度观察" ? "观察" : "背驰候选") : "无") + '</b><span>背驰</span></div>';
  /* v1.60.257 R1：笔端点与原始区间极值不一致的笔，引擎已标 extreme_conflict，但此前页面一个字都不印，
     用户看到的「笔」是个被静默修正过的结构。这里逐笔披露（最多 3 例），并写明不改划分的理由。 */
  /* v1.60.257 R5：原文说「面积明显小于」，本引擎的面积闸是「从严小于 1」。
     实测 10 份真实行情 100 个命中里 29% 落在 0.5~1、5% 落在 0.9~1（几乎等面积），
     这些在字面上谈不上「明显」。分级只披露，不改判决。 */
  /* v1.60.258 R5：原文背驰对是交叉表，长历史会到几十万对；结果只带最近 4000 对，页面必须先说清总数。 */
  if (d.divergence_original && d.divergence_original.pairs_truncated) {
    h += '<div style="font-size:10px;color:#5f6368;margin:2px 0 4px">原文背驰对共 <b>' + d.divergence_original.pairs_total + '</b> 对（每个 c 笔 × 每个 b 笔的交叉表），本页只保留并按 c 笔从新到旧列最近 <b>' + d.divergence_original.pairs.length + '</b> 对；更早的不参与展示与导出，判定不受影响。</div>';
  }
  var _dp = ((d.divergence_original && d.divergence_original.pairs) || []);
  if (_dp.length) {
    var _sc = { clear: 0, mild: 0, slight: 0, unknown: 0 };
    _dp.forEach(function (x) { if (x && _sc[x.strength] !== undefined) _sc[x.strength]++; });
    h += '<div style="font-size:11px;line-height:1.6;margin:6px 0 2px;padding:5px 8px;border-radius:5px;background:#fafafa;border-left:3px solid #1a73e8">'
      + '<b style="color:#1a73e8">背驰面积分级</b>　明显小于 ' + _sc.clear + ' · 小于但有限 ' + _sc.mild + ' · 只略小于 ' + _sc.slight
      + (_sc.unknown ? ' · 不可算 ' + _sc.unknown : '') + '（共 ' + _dp.length + ' 对）<br>'
      + '<span style="color:#5f6368">原文用「面积明显小于」；"明显"只在第一档字面成立，第三档（比值 &gt; 0.8）只够作弱背驰，看信号时按力度打折。</span>'
      + (function () {
          /* v1.60.259 R6：原文只说「力度」，没给公式。本引擎用三证（面积 / 幅度 / DIF 高度）并列披露，
             用户能看到同一对背驰这三条是否同向成立，而不是被一个综合分糊住。 */
          var a = 0, m = 0, d2 = 0, t = 0;
          _dp.forEach(function (x) {
            var c = x && x.strength_checks;
            if (!c) return;
            t++;
            if (c.area) a++;
            if (c.amp) m++;
            if (c.dif) d2++;
          });
          if (!t) return '';
          return '<br><span style="color:#1a73e8">三证同向</span>　面积减弱 ' + a + ' / ' + t + ' · 幅度减弱 ' + m + ' / ' + t + ' · DIF 降低 ' + d2 + ' / ' + t
            + '<span style="color:#5f6368">（原文未给阈值，面积比 0.5/0.8、幅度比 0.9、DIF 比 0.9 为本引擎设定，属参数层）</span>';
        })() + '</div>';
        /* v1.60.316 §六 背驰强度三档（文档口径；反转率 30/60/85% 未验证，不展示为概率） */
        (function () {
          var ds = d.div_strength_scope;
          if (!ds || !ds.n) return;
          h += '<div style="font-size:10px;color:#5f6368">背驰强度（文档 §6）：强 ' + ds.strong + ' · 中 ' + ds.mid + ' · 弱 ' + ds.weak + '（共 ' + ds.n + ' 对；满足面积<0.8 / 黄白线背离 / 量比<0.7 的个数分档，反转率未验证）</div>';
        })();
  }
  /* v1.60.259 R3：笔端点改双轨——extreme_conflict 是「合并K线口径」真违例（本版已重划到 0）；
     bar_extreme_conflict 是「原始K线口径」披露项：同一根合并K线内部的高低点先后不可知，
     按原文不能据此改笔，只披露，避免用户以为引擎静默改了结构。 */
  var _barN = (d.pens || []).filter(function (p) { return p && p.bar_extreme_conflict; }).length;
  if (_barN > 0) {
    h += '<div style="font-size:10px;line-height:1.55;margin:4px 0 2px;padding:4px 8px;border-radius:5px;background:#f1f3f4;border-left:3px solid #9aa0a6">'
      + '<b style="color:#3c4043">原始K线口径披露</b>　' + _barN + ' 笔在「未合并的原始K线」里存在比端点更极端的点。<br>'
      + '<span style="color:#5f6368">这些点都落在同一根合并K线内部（高低点先后不可知），按原文不能据此改笔，故仅披露、不改划分。</span></div>';
  }
  var _confN = (d.pens || []).filter(function (p) { return p && p.extreme_conflict; }).length;
  if (_confN > 0) {
    var _cfList = (d.pens || []).map(function (p, i) {
      return p && p.extreme_conflict ? ('#' + (i + 1) + (p.conflict_kind === 'end' ? ' 终点' : ' 起点') + ' ' + p.conflict_price + (p.conflict_date ? '@' + p.conflict_date : '')) : null;
    }).filter(Boolean).slice(0, 3);
    h += '<div style="font-size:11px;line-height:1.6;margin:6px 0 2px;padding:5px 8px;border-radius:5px;background:#fff8e1;border-left:3px solid #8a6d00">'
      + '<b style="color:#8a6d00">笔端点自检</b>　' + _confN + ' 笔的端点不是原始区间极值（' + esc(_cfList.join('；')) + (_confN > 3 ? ' 等' : '') + '）<br>'
      + '<span style="color:#5f6368">原文第 62 课要求笔端点取该方向极值；这类笔属于「仍有更极端分型但按原文不足 3 根、不能成笔」的残留，本版已把它们压到 0，出现即为异常，请按待重划处理并反馈。</span></div>';
  }
  /* v1.60.363：端点日期对齐披露。
     包含处理会把相邻一根的极值并进同一组，组首日期与极值日因此可能差 1—N 根；
     109 只真实日线 6,962 个端点里 1,437 个（20.6%）不一致，会让笔端点画歪一根、
     区间套窗口右端早一天。本版把日期对齐到极值那根原始 K，这里把「对齐过哪些」写出来。 */
  var _dtList = [];
  (d.pens || []).forEach(function (p, i) {
    if (!p) return;
    if (p.start_date_decl) _dtList.push('#' + (i + 1) + ' 起点 ' + String(p.start_date_decl).slice(0, 10) + '→' + String(p.start_date).slice(0, 10));
    if (p.end_date_decl) _dtList.push('#' + (i + 1) + ' 终点 ' + String(p.end_date_decl).slice(0, 10) + '→' + String(p.end_date).slice(0, 10));
  });
  if (_dtList.length) {
    h += '<div style="font-size:11px;line-height:1.6;margin:6px 0 2px;padding:5px 8px;border-radius:5px;background:#eef6ee;border-left:3px solid #1a7f37">'
      + '<b style="color:#1a7f37">端点日期对齐</b>　' + _dtList.length + ' 个端点的日期已从「合并K首根」改到「极值所在那根原始K」（' + esc(_dtList.slice(0, 3).join('；')) + (_dtList.length > 3 ? ' 等' : '') + '）<br>'
      + '<span style="color:#5f6368">依据原文第 62 课「端点取该方向极值」：合并只用于成笔判定，端点日期必须落在真正出现极值的那根K上；'
      + '对齐后图上标注、区间套窗口（本级别背驰段的起止）与次级别同点背驰才对得上。</span></div>';
  }
  /* v1.60.364：信号日期自检——候选的「日期」和「价格」必须指向同一个笔端点。
     v1.60.258 曾按区间的极值价重扫落点，同价并列时取「最先命中」；v1.60.363 把笔端点对齐到
     极值那根后，同价并列取的是「离区间末端最近」，于是 109 只真实日线 6 例出现
     「笔端点 06-09、候选 06-08」这种同一端点两个日期。本版统一口径，并在此把对账写出来。 */
  var _sigList = (d.buy_sell_candidates || []).filter(function (c) { return c && c.price !== null && c.price !== undefined; });
  if (_sigList.length) {
    /* v1.60.365：键用**完整日期串**，不能用 slice(0,10)。
       分钟级日期带时间（"2026-09-17 10:00:00"），压成天粒度后同一天 8 根 30m 会互相顶替：
       实测 sz000858 一买 68.87 在 10:00，旧写法把它和目标同日的 10:30 端点也算「同一个」，
       天粒度自检因此报「一致」而引擎里其实是两个时间。 */
    var _epMap = {};
    (d.pens || []).forEach(function (p) {
      if (!p) return;
      var sd = String(p.start_date), ed = String(p.end_date);
      (_epMap[sd] = _epMap[sd] || []).push(Number(p.start_price));
      (_epMap[ed] = _epMap[ed] || []).push(Number(p.end_price));
    });
    var _sigOk = 0, _sigBad = [];
    var _sigMinute = _sigList.some(function (c) { return c && String(c.date).length > 10; });
    _sigList.forEach(function (c) {
      var cdFull = String(c.date), cd = cdFull.length > 10 ? cdFull : cdFull.slice(0, 10), px = Number(c.price);
      var arr = _epMap[cd] || [];
      var tol = Math.max(0.011, Math.abs(px) * 0.0008);
      var hit = arr.some(function (v) { return Math.abs(v - px) <= tol; });
      if (hit) _sigOk++;
      else if (_sigBad.length < 3) _sigBad.push(String(c.type) + '@' + String(cdFull).slice(0, 16) + ' ' + px);
    });
    var _sigColor = _sigOk === _sigList.length ? '#1a7f37' : '#8a6d00';
    var _sigBg = _sigOk === _sigList.length ? '#eef6ee' : '#fff8e1';
    h += '<div style="font-size:11px;line-height:1.6;margin:6px 0 2px;padding:5px 8px;border-radius:5px;background:' + _sigBg + ';border-left:3px solid ' + _sigColor + '">'
      + '<b style="color:' + _sigColor + '">信号日期自检</b>　带价候选 ' + _sigOk + '/' + _sigList.length + ' 的「日期 + 价格」是同一个笔端点'
      + (_sigBad.length ? '（不符：' + esc(_sigBad.join('；')) + '）' : '') + '<br>'
      + '<span style="color:#5f6368">候选的价取该段极值、日期取极值那根K，二者必须落在同一个笔端点；'
      + (_sigMinute ? '分钟级按「日期 + 时间」逐根比对（同一天不同时段不是同一个端点）；' : '')
      + '价差在容差内时优先取价差最小的那根（近似命中不压真极值），价差相同再取离区间末端最近的，与笔端点对齐口径一致。</span></div>';
  }
  h += '</div>';
  /* v1.60.125 中枢类型（参考文档第 4 节三类）：此前一个标签都没有。
     只做可度量标签，不改任何买卖点；问题在于讲义的三类在笔口径下命中率很低（复合型占绝大多数），
     所以这里同时给出「三类各几座」，不假装能分得很干净。 */
  var _prof = d.pivot_profiles || [];
  if (_prof.length) {
    var _cnt = { "支撑型": 0, "引力型": 0, "复合型": 0 };
    for (var _i = 0; _i < _prof.length; _i++) { _cnt[_prof[_i].type] = (_cnt[_prof[_i].type] || 0) + 1; }
    var _last = _prof[_prof.length - 1];
    h += '<div style="font-size:11px;line-height:1.6;margin:6px 0 2px;padding:5px 8px;border-radius:5px;background:#fafafa;border-left:3px solid #1a3d6d">' +
      '<b style="color:#1a3d6d">中枢类型（讲义三类）</b>　支撑型 ' + _cnt["支撑型"] + ' · 引力型 ' + _cnt["引力型"] + ' · 复合型 ' + _cnt["复合型"] + '（共 ' + _prof.length + ' 座）<br>' +
      '<span style="color:#5f6368">最近中枢 #' + _last.idx + '：' + _last.n_pens + ' 笔 / 越界 ' + _last.outside_pens + ' 笔、按段落 ' + _last.break_episodes + ' 次 / ' +
      (_last.span_bars === null ? '原始根数未知' : _last.span_bars + ' 根') + ' ⇒ <b>' + esc(_last.type) + '</b>，' + esc(_last.type_note) + '</span></div>';
  }
  /* v1.60.316 精度复核清单（参考文档《缠论高精度分析标准》§八 10 项）：只读读数，不改判定 */
  /* v1.60.316 酒田 K 线形态（参考文档 43 式，辅助披露，不参与缠论判定） */
  var _sk = d.sakata;
  if (_sk && _sk.ok) {
    h += '<div style="margin:6px 0 2px;padding:5px 8px;border-radius:5px;background:#fbf7ff;border-left:3px solid #6a1b9a;font-size:10px;line-height:1.55">' +
      '<b style="color:#6a1b9a">酒田K线（参考文档 43 式·辅助）</b>　当下位置 ' + esc(_sk.pos.text) + ' · 买 ' + _sk.buy_n + ' / 卖 ' + _sk.sell_n;
    if (_sk.patterns && _sk.patterns.length) {
      _sk.patterns.forEach(function (pt) {
        var pc2 = pt.dir === '买' ? '#0b6b38' : (pt.dir === '卖' ? '#8e0000' : '#5f6368');
        h += '<div style="color:' + pc2 + '">' + esc(pt.dir) + ' · ' + esc(pt.name) + '<span style="color:#9aa0a6">（' + esc(String(pt.date).slice(5, 16)) + '）</span><span style="color:#5f6368">' + esc(pt.note) + '</span></div>';
      });
    } else {
      h += '<div style="color:#5f6368">' + esc(_sk.note) + '</div>';
    }
    h += '<div style="color:#9aa0a6">' + esc(_sk.caliber) + '</div></div>';
  }
  var _pc = d.precision_checklist;
  if (_pc && _pc.items && _pc.items.length) {
    var _pcColor = _pc.fail_items ? '#8e0000' : '#0b6b38';
    var _pcRate = (typeof _pc.pass_rate === 'number') ? ('，通过率 ' + _pc.pass_rate + '%') : '';
    h += '<div style="margin:6px 0 2px;padding:5px 8px;border-radius:5px;background:#f7f9fc;border-left:3px solid #1a73e8;font-size:10px;line-height:1.55">' +
      '<b style="color:" + _pcColor + "">精度复核清单（§八 10 项）：通过 ' + _pc.ok_items + ' · 失败 ' + _pc.fail_items + ' · 不适用 ' + _pc.na_items + _pcRate + '</b>';
    _pc.items.forEach(function (it) {
      var mk = it.ok === true ? '✓' : (it.ok === false ? '✕' : '—');
      var c2 = it.ok === true ? '#0b6b38' : (it.ok === false ? '#8e0000' : '#9aa0a6');
      h += '<div style="color:' + c2 + '">' + mk + ' ' + esc(it.name) + '<span style="color:#5f6368">（' + esc(it.detail) + '）</span></div>';
    });
    /* §五 中枢段数三档：文档口径对照，不参与判定 */
    var _pdt = { '延伸中': 0, '扩展警告': 0, '升级完成': 0 };
    (d.pivots_main || []).forEach(function (pv) { if (pv && pv.doc_tier && _pdt[pv.doc_tier] !== undefined) _pdt[pv.doc_tier]++; });
    if ((d.pivots_main || []).length) {
      h += '<div style="color:#5f6368;margin-top:2px">中枢段数三档（文档 §5 对照）：延伸中 ' + _pdt['延伸中'] + ' · 扩展警告 ' + _pdt['扩展警告'] + ' · 升级完成 ' + _pdt['升级完成'] + '（原文：9 段必须升级、扩展需三买）</div>';
    }
    h += '<div style="color:#9aa0a6">口径：' + esc(_pc.caliber) + '</div></div>';
  }
  /* v1.60.127 分型质量（参考文档第 7 节打分表）：此前主链路没有这个数、页面也不印。
     实测（十数据集 3354 个原始分型）：只有 664 个落在笔端点，过 50 分 11 个（1.7%）。
     门槛的实质是「有没有背离背景」——形态分最多 +25，不到 50，所以没有背离 +20 就永远过不了。 */
  var _fq = d.fractal_quality || [], _fqs = d.fractal_quality_scope;
  if (_fqs && _fqs.n_all) {
    var _lastPE = null;
    for (var _fi = _fq.length - 1; _fi >= 0; _fi--) { if (_fq[_fi] && _fq[_fi].is_pen_end) { _lastPE = _fq[_fi]; break; } }
    h += '<div style="font-size:11px;line-height:1.6;margin:6px 0 2px;padding:5px 8px;border-radius:5px;background:#fafafa;border-left:3px solid #6a1b9a">' +
      '<b style="color:#6a1b9a">分型质量（讲义第 7 节打分表）</b>　笔端分型 ' + _fqs.n_pen_end + ' 个 · 过 50 分 <b>' + _fqs.n_pass + '</b> 个' +
      (typeof _fqs.pass_rate === "number" ? '（' + (_fqs.pass_rate * 100).toFixed(1) + '%）' : '') +
      ' · 中位 ' + (_fqs.score_med === null ? '—' : _fqs.score_med) + ' 分 · 最高 ' + (_fqs.score_max === null ? '—' : _fqs.score_max) + ' 分；' +
      '全量分型 ' + _fqs.n_all + ' 个，其中 ' + (_fqs.n_all - _fqs.n_pen_end) + ' 个不在笔端、不参与打分<br>';
    /* v1.60.316：强度三档分布（参考文档《缠论高精度分析标准》§二），阈值自定、只披露 */
    if (typeof _fqs.n_strong === "number") {
      h += '<span style="color:#5f6368">强度档（自定）：强 <b>' + _fqs.n_strong + '</b> · 中 ' + _fqs.n_mid
        + ' · 弱 ' + _fqs.n_weak + ('；其中 ' + _fqs.n_vol_ok + ' 个中间K放量') + '</span><br>';
    }
    if (_lastPE) {
      h += '<span style="color:#5f6368">最近笔端分型 ' + esc(_lastPE.date) + '（' + (_lastPE.type === "top" ? "顶" : "底") + '）= <b>' + _lastPE.score + ' 分</b>' +
        (_lastPE.gate_pass ? '，过门槛' : '，差 ' + (51 - _lastPE.score) + ' 分') + '：';
      var _pn = [];
      for (var _pi = 0; _pi < _lastPE.parts.length; _pi++) { _pn.push((_lastPE.parts[_pi].delta > 0 ? '+' : '') + _lastPE.parts[_pi].delta + ' ' + esc(_lastPE.parts[_pi].item)); }
      h += _pn.join(' · ');
      if (_lastPE.unevaluated && _lastPE.unevaluated.length) h += '（另有 ' + _lastPE.unevaluated.length + ' 项不可评估）';
      if (_lastPE.strength) {
        var _ls = _lastPE.strength;
        h += '　强度 <b>' + _ls.tier + '</b>档（突出 ' + (_ls.protr_atr === null ? '—' : _ls.protr_atr.toFixed(2) + '×ATR20')
          + '、量比 ' + (_ls.vol_ratio === null ? '—' : _ls.vol_ratio.toFixed(2) + '×') + (_ls.vol_ok === true ? '放量）' : '未放量）') + '</span>';
      } else {
        h += '</span>';
      }
      if (!_lastPE.gate_pass && _lastPE.score >= 40) {
        h += '<br><span style="color:#8e0000">形态分已经到顶（基准 30 + 形态最多 15 = 45），差的那 20 分只能来自「背离阶段」；' +
          '没到 50 就不该按讲义操作——不是形态不好，是没有背驰背景。</span>';
      }
    }
    h += '</div>';
  }
  var ch = lvChart(d, klines, lvName || "");
  if (ch) h += ch;
  h += pivotLevelBlock(d);
  h += '<div class="d" style="font-size:11px;color:#777;margin-top:4px">' + esc(s.note) + '</div>';
  /* v1.60.316 中阴双重分析（实战技巧 §3.3）：中阴要把前一段走势作依托 */
  if (s.mid_yin && s.mid_yin_anchor && s.mid_yin_anchor.ok) {
    h += '<div class="d" style="font-size:10px;color:#5f6368">中阴依托：' + esc(s.mid_yin_anchor.note) + '</div>';
  }
  /* v1.60.259 R2：中阴按原文第 17 课严格化——必须先有完成的走势类型才有过渡态。
     没有中枢时不再写「近似中阴」，改判「判不出」（undetermined），并把依据写出来。 */
  if (s.mid_yin_state && s.mid_yin_state !== 'none') {
    var _my = s.mid_yin_state === 'mid_yin' ? '中阴（走势类型转换）' : '判不出（无完成走势类型）';
    var _myc = s.mid_yin_state === 'mid_yin' ? '#f9a825' : '#5f6368';
    h += '<div class="d" style="font-size:11px;color:' + _myc + ';margin-top:2px">中阴状态：<b>' + _my + '</b>'
      + (s.mid_yin_basis ? '　依据：' + esc(s.mid_yin_basis) : (s.mid_yin_reason ? '　' + esc(s.mid_yin_reason) : ''))
      + (s.mid_yin_state === 'undetermined' ? '　（原文：没有完成的走势类型，就谈不上中阴，这里不硬判）' : '') + '</div>';
  } else if (s.mid_yin) {
    h += '<div class="d" style="font-size:11px;color:#f9a825;margin-top:2px">中阴：' + esc(s.mid_yin_reason) + '</div>';
  }
  return h;
}

function pivotLevelBlock(d){
  var pen = (d && d.pivots) || [], seg = (d && d.pivots_seg) || [];
  if (!pen.length && !seg.length) return "";
  if (__pivSeq > 40) { __pivSeq = 0; __pivD = {}; }   // 防止跨多次分析累积
  var uid = "pivblk" + (++__pivSeq);
  __pivD[uid] = d;
  return '<div id="' + uid + '">' + pivotLevelBlockHtml(d) + '</div>';
}

function pivotLevelBlockHtml(d){
  const piv = (d && d.pivots) || [];
  const pseg = (d && d.pivots_seg) || [];
  if (!piv.length && !pseg.length) return "";
  const view = pivotView();
  const ext = 9;
  let upN = 0, subN = 0;
  piv.forEach(z => {
    const o = (z.level_offset === undefined || z.level_offset === null) ? -1 : z.level_offset;
    if (o >= 0) upN += 1; else subN += 1;
  });
  const lvName = (d && d.meta && d.meta.level) || "本图";
  let segCur = 0, segUp = 0;
  pseg.forEach(z => {
    const o = (typeof z.level_offset === "number") ? z.level_offset : 0;
    if (o >= 1) segUp += 1; else segCur += 1;
  });
  let head = '';
  if (view !== "seg") head += '笔中枢 ' + piv.length + ' 个（次级别 ' + subN + '、本级及以上 ' + upN + '）';
  if (view === "both") head += '　·　';
  if (view !== "pen") head += '段中枢 ' + pseg.length + ' 个（本级 ' + segCur + (segUp ? '、升级 ' + segUp : '') + '）';
  let h = '<h2>中枢级别<span class="muted">（' + lvName + '：' + head + '）</span></h2>';
  h += pivViewBar();
  /* v1.59.9 主口径提示：买卖点/背驰按「本级别中枢」算，本级别 = 段中枢
     v1.60.0：口径可由用户手动切成笔中枢，提示随实际 pivot_mode 变 */
  const pmode = (d && d.pivot_mode) ? d.pivot_mode : ((d && d.pivot_fallback) ? "pen" : "seg");
  h += '<div style="font-size:10px;line-height:1.6;margin:-2px 0 6px;color:'
    + (d.pivot_fallback ? "#c62828" : (pmode === "pen" ? "#b26a00" : "#1a56a0")) + '">'
    + (d.pivot_fallback
        ? '主口径已回退：线段不足 3 段，构不出段中枢 → 买卖点/背驰/结构按<b>笔中枢</b>算（次级别，仅供参考）'
        : (pmode === "pen"
            ? '计算口径：<b>笔中枢（次级别）</b>——你手动切到了笔口径，买卖点/背驰/结构按 3 笔中枢算，信号会比段口径<b>多</b>；要看原文口径请切回段中枢'
            : '主口径：<b>段中枢（本级别）</b>——买卖点/背驰/结构都按这一套算；笔中枢只作次级别参考'))
    + '</div>';
  /* v1.60.226：背驰口径自报——本级别按段比段，回退时按笔比笔，别让用户猜数字是怎么来的 */
  if (d && d.divergence_basis) {
    h += '<div style="font-size:10px;line-height:1.6;margin:-4px 0 6px;color:#777">背驰口径：'
      + (d.divergence_basis === "seg" ? "段比段（本级别：进入段 vs 离开段，面积按整段原始 K 区间取）" : "笔比笔（次级别近似，段中枢不足时回退）")
      + '</div>';
  }
  /* v1.60.228：前导未成段——首段前那几笔不构成线段（前三笔不重叠），页面左侧留白必须给说法 */
  if (d && d.lead_pens > 0) {
    h += '<div style="font-size:10px;line-height:1.6;margin:-4px 0 6px;color:#777">前导 '
      + d.lead_pens + ' 笔未构成线段（前三笔不重叠），不计入结构、不参与背驰与买卖点</div>';
  }
  /* v1.60.68：延伸判据自解释——段/笔两把尺子各有原文与实测依据，不在页面留白让人猜 */
  if (d && d.pivot_extend_rule) {
    h += '<div style="font-size:10px;line-height:1.6;margin:-4px 0 6px;color:#777">延伸判据：'
      + String(d.pivot_extend_rule) + '</div>';
  }
  /* v1.60.1：段中枢太少（<2）时结构信息不够判趋势，直接建议换口径对照，别让用户对着一个中枢硬猜 */
  if (pmode === "seg" && !d.pivot_fallback && pseg.length > 0 && pseg.length < 2) {
    h += '<div style="font-size:10px;line-height:1.6;margin:-4px 0 6px;color:#b26a00">'
      + '只有 ' + pseg.length + ' 个段中枢：结构信息偏少，趋势容易退化成盘整。'
      + '点上面「笔中枢」切成计算口径对照着看（笔中枢信号更密，但级别低一档、易多给买点）。</div>';
  }
  if (view !== "seg") piv.forEach((z, i) => {
    const cnt = z.count || 0;
    const off = (z.level_offset === undefined || z.level_offset === null)
      ? (cnt >= ext ? 0 : -1) : z.level_offset;
    const isUp = off >= 0;
    const cyc = levelCycle(d && d.meta && d.meta.level, off);
    let lvTxt;
    if (off === -1) {
      lvTxt = '次级别' + (cyc && cyc.primary && !cyc.beyond ? '（切 ' + cyc.primary + ' 看）' : '');
    } else if (off === 0) {
      lvTxt = '本级中枢（3 个笔中枢合成 1 个段中枢）';
    } else {
      lvTxt = '级别 +' + off;
      if (cyc) lvTxt += cyc.beyond ? ' · 已超出软件可查周期' : ' · 切 ' + cyc.primary + ' 看';
    }
    h += '<div class="pivrow' + (isUp ? ' up' : '') + '">';
    h += pivKindTag("pen") + '<b>中枢 ' + (i + 1) + '</b>　' + cnt + ' 笔 · 区间 ' + fmt2p(z.ZD) + '~' + fmt2p(z.ZG)
      + '（波动 ' + fmt2p(z.DD) + '~' + fmt2p(z.GG) + '）· ' + lvTxt;
    if (isUp) {
      h += '<em>延伸 ' + cnt + ' 笔 ≥ ' + ext + ' 笔：3 个笔中枢合成 1 个段中枢，这才是 ' + lvName + '级别中枢，</em>';
      h += '<em>本级别再拿它当「次级别震荡」做买卖点就不对了，按本级中枢对待。</em>';
      const nextNeed = ext * Math.pow(3, Math.max(off, 0) + 1);
      h += '<em class="muted">档位按 3 倍递进：本级 ≥' + ext + ' 笔、+1 级 ≥' + (ext * 3) + ' 笔、+2 级 ≥' + (ext * 9)
        + ' 笔；本中枢 ' + cnt + ' 笔 = +' + off + '，要到 +' + (off + 1) + ' 级需 ' + nextNeed + ' 笔。</em>';
      /* v1.59.6：按线段口径并列。笔比线段小一级，按笔算出来的级别偏高。 */
      if (typeof z.seg_span === "number" && z.seg_span > 0) {
        const so = (typeof z.level_offset_seg === "number") ? z.level_offset_seg
          : (typeof levelOffsetOfSeg === "function" ? levelOffsetOfSeg(z.seg_span) : off);
        h += '<em class="muted">按线段口径：覆盖 ' + z.seg_span + ' 段线段 → 级别 +' + so
          + (so < off ? '（比按笔低一档，保守取这个）' : '（与按笔一致）')
          + '；3 段线段才是本级中枢的构成单位。</em>';
      }
      const nx = z.nested;
      if (nx && nx.chain && nx.chain.length > 1) {
        const L = nx.chain[nx.chain.length - 1];
        const band = (L.ZD < L.ZG) ? fmt2p(L.ZD) + '~' + fmt2p(L.ZG)
                                  : '无公共交集（各子中枢区间错开，覆盖 ' + fmt2p(L.ZG) + '~' + fmt2p(L.ZD) + '）';
        h += '<span class="pnest">次级别递归：内部 ' + L.count + ' 个次级别中枢，'
          + (L.merged ? '相邻波动区间均有重叠 → 可扩张为上一级中枢 ✓' : '相邻波动区间不连续 → 合不成上一级中枢（是多个中枢并列，不是延伸）✗')
          + '；公共重叠带 ' + band + '。</span>';
      }
    }
    h += '</div>';
  });
  /* v1.59.8 段中枢：线段为构成单位（原文口径），3 段 = 本级，9 段 = +1。 */
  if (view !== "pen" && pseg.length) {
    if (view === "both") h += '<div style="font-size:11px;color:#1a56a0;margin:8px 0 2px">按线段构成（原文口径）</div>';
    pseg.forEach((z, i) => {
      const cnt = z.count || 0;
      const off = (typeof z.level_offset === "number") ? z.level_offset : 0;
      const cyc = levelCycle(d && d.meta && d.meta.level, off);
      let lvTxt;
      if (off === 0) lvTxt = '本级（' + lvName + '级别中枢）';
      else if (off >= 1) lvTxt = '级别 +' + off + (cyc ? (cyc.beyond ? ' · 已超出软件可查周期' : ' · 切 ' + cyc.primary + ' 看') : '');
      else lvTxt = '次级别';
      h += '<div class="pivrow' + (off >= 1 ? ' up' : '') + '">';
      h += pivKindTag("seg") + '<b>段中枢 ' + (i + 1) + '</b>　' + cnt + ' 段 · 区间 ' + fmt2p(z.ZD) + '~' + fmt2p(z.ZG)
        + '（波动 ' + fmt2p(z.DD) + '~' + fmt2p(z.GG) + '）· ' + lvTxt;
      if (off >= 1) {
        const segNeed = 3 * Math.pow(3, off);
        h += '<em>延伸 ' + cnt + ' 段 ≥ ' + segNeed + ' 段：本级中枢再升一级，</em>';
        h += '<em>操作级别跟着上移，别再按 ' + lvName + ' 震荡做。</em>';
      }
      if (view === "seg" && z.end_date) {
        h += '<span class="pnest">' + esc(String(z.start_date || "").slice(0, 10)) + ' → '
          + esc(String(z.end_date || "").slice(0, 10)) + '（第 ' + (z.seg_start + 1) + '~' + (z.seg_end + 1) + ' 段线段）</span>';
      }
      h += '</div>';
    });
  }
  if (!pseg.length && view !== "pen") {
    h += '<div class="none">当前图上的线段不足 3 段，构不出段中枢——这一档只能看笔中枢（次级别）。</div>';
  }
  h += '<div style="font-size:10px;color:#999;margin-top:5px;line-height:1.6">'
    + '段中枢：3 段线段重叠（线段 = 次级别走势类型，原文第 63 课「有了线段，就可以定义1分钟的中枢」）→ 本级中枢。'
    + '笔中枢：3 笔重叠（笔比线段小一级的近似）→ 次级别。两套数量不必相同，段中枢更少是正常的。</div>';
  return h;
}

function pivotOpsBlock(d){
  var po = d && d.pivot_ops;
  if (!po) return '';
  var c = po.counts || {};
  var h = '<h2>中枢操作律（原文第 7 条）</h2>';
  h += '<div style="font-size:11px;color:#3c4043;margin:0 0 4px">'
    + '①向下离开出现底背驰＝<b>可介入</b>；②回拉顶背驰未超越前向上离开的顶背驰高点＝<b>必须走</b>；'
    + '③回抽不再重回中枢＝三买<b>买回来</b>／三卖<b>必须走</b>；④' + esc(po.discipline || '') + '。</div>';
  h += '<div style="font-size:10px;color:#5f6368;margin:0 0 6px">复算范围：' + (c.pivots || 0) + ' 座中枢——'
    + '①可介入 ' + (c.down_ok || 0) + ' 座 / 不介入 ' + (c.down_no || 0) + ' 座；'
    + '②必须走 ' + (c.pull_must_exit || 0) + ' 次 / 可走可留 ' + (c.pull_may_hold || 0) + ' 次；'
    + '③三买买回 ' + (c.third_buy || 0) + ' 座 / 三卖必须走 ' + (c.third_sell || 0) + ' 座。'
    + (c.pivots && (c.down_ok + c.down_no) < c.pivots ? '其余 ' + (c.pivots - c.down_ok - c.down_no) + ' 座至数据末端未走出向下离开。' : '') + '</div>';
  /* ② 回拉顶背驰：给出最近三次，这是「必须走」最直接的证据 */
  var pulls = (po.pulls || []).slice(-3).reverse();
  if (pulls.length) {
    h += '<div style="font-size:10px;color:#3c4043;margin:2px 0 2px"><b>②回拉顶背驰（相邻两次顶背驰高点比较）</b></div>';
    pulls.forEach(function (p) {
      var isExit = p.state === '必须走';
      h += '<div style="font-size:10px;color:' + (isExit ? '#8e0000' : '#0b6b38') + ';margin:0 0 3px">'
        + '<b>' + esc(p.state) + '</b>：回拉顶背驰 ' + esc(String(p.pull_high)) + '（' + esc(String(p.pull_date)) + '）'
        + (isExit ? ' 未过 ' : ' 已过 ') + '前顶背驰 ' + esc(String(p.prev_high)) + '（' + esc(String(p.prev_date)) + '）</div>';
    });
  }
  /* ① 向下离开可介入的逐座列出 */
  var ok = (po.items || []).filter(function (x) { return x.down_leave && x.down_leave.state === '可介入'; });
  if (ok.length) {
    h += '<div style="font-size:10px;color:#3c4043;margin:4px 0 2px"><b>①向下离开有底背驰（可介入）</b></div>';
    ok.slice(-4).forEach(function (x) {
      h += '<div class="cand buy"><span class="tag">可介入</span><span class="price">' + esc(String(x.down_leave.low)) + '</span>'
        + '<div style="font-size:10px;color:#5f6368">中枢第 ' + (x.idx + 1) + ' 座 ZD ' + esc(String(x.ZD)) + ' / ZG ' + esc(String(x.ZG))
        + ' · 离开笔 ' + esc(String(x.down_leave.date)) + ' 跌破 ZD 后底背驰 ' + esc(String(x.down_leave.div_date || '—')) + '</div></div>';
    });
  }
  /* ③ 三买买回 / 三卖走 逐座列出（只列最近若干，避免长列表） */
  var tb = (po.items || []).filter(function (x) { return x.third && x.third.buy; });
  var ts = (po.items || []).filter(function (x) { return x.third && x.third.sell; });
  if (tb.length) {
    h += '<div style="font-size:10px;color:#3c4043;margin:4px 0 2px"><b>③回抽不重回中枢：三买买回来</b>（' + tb.length + ' 座）</div>';
    tb.slice(-3).forEach(function (x) {
      h += '<div class="cand buy"><span class="tag">' + esc(x.third.buy.type) + '</span><span class="price">' + esc(String(x.third.buy.price)) + '</span>'
        + '<div style="font-size:10px;color:#5f6368">第 ' + (x.idx + 1) + ' 座中枢 ZG ' + esc(String(x.ZG)) + ' · ' + esc(String(x.third.buy.date || '')) + '</div></div>';
    });
  }
  if (ts.length) {
    h += '<div style="font-size:10px;color:#3c4043;margin:4px 0 2px"><b>③反抽不重回中枢：三卖必须走</b>（' + ts.length + ' 座）</div>';
    ts.slice(-3).forEach(function (x) {
      h += '<div class="cand sell"><span class="tag">' + esc(x.third.sell.type) + '</span><span class="price">' + esc(String(x.third.sell.price)) + '</span>'
        + '<div style="font-size:10px;color:#5f6368">第 ' + (x.idx + 1) + ' 座中枢 ZD ' + esc(String(x.ZD)) + ' · ' + esc(String(x.third.sell.date || '')) + '</div></div>';
    });
  }
  h += '<div style="font-size:10px;color:#5f6368;margin-top:4px">' + esc(po.note || '') + '。口径：' + esc(po.basis || '') + '。</div>';
  return h;
}

function candsBlock(d, lvName){
  let h = '<h2>买卖点候选' + (lvName ? '（' + esc(lvName) + ' · 初判，须次级别确认）' : '（初判，须次级别确认）') + '</h2>';
  /* v1.60.69：被门拦下的候选不再无声消失。旧版跌破一买低点又无盘整背驰的二买直接不输出，
     用户只看到「没有二买」、看不到「为什么没有」——这正是 v349.0 批过的「无声缺失」。
     现在有就明说拦了几条、拦在哪、面积比多少，且声明这是 M29 加固、原文未设此条。 */
  var blk = (d && d.blocked_candidates) || [];
  if (blk.length) {
    h += '<div style="font-size:10px;color:#8a6d00">门内拦下 ' + blk.length + ' 条候选：'
      + blk.map(function (b) {
          return esc(b.type) + ' @' + b.price + '（' + esc(b.blocked_by)
            + (b.div_area_ratio !== null && b.div_area_ratio !== undefined ? '，面积比 ' + b.div_area_ratio : '') + '）';
        }).join('、')
      + '。按 M29 加固不输出（原文 L1606-1611 未设此条），此处仅作审计留痕。</div>';
  }
  /* v1.60.229：二类买卖点被撤下必须给说法。实测中国平安 2020-01-20、北汽蓝谷 2024-11-11：
     段级背驰成立，但一卖门没过（背驰笔没收在中枢上方），旧版照样输出「二卖」并引用一个不存在的一卖。
     现在撤下并写明原因——宁可少一条信号，也不能让结论与证据对不上。 */
  var _sup = (d && d.bsp_suppressed) || [];
  if (_sup.length) {
    h += '<div style="font-size:10px;color:#8a6d00;margin:2px 0 4px">撤下 ' + _sup.length + ' 条二类信号：'
      + _sup.map(function (x) { return esc(x.type) + (x.date ? ' @' + esc(x.date) : '') + '（' + esc(x.reason) + '）'; }).join('、')
      + '。</div>';
  }
  
  var _pc2 = d.position_chain;
  if (_pc2 && _pc2.two_total) {
    h += '<div style="font-size:10px;color:#5f6368;margin:2px 0 4px"><b>持仓链</b>（原文第 29 课「一、二类买了，再观察第三类是否出现」）：二类 ' + _pc2.two_total + ' 条——'
      + (_pc2.two_with_third || 0) + ' 条之后走出三类（继续持有）、'
      + (_pc2.two_third_observed || 0) + ' 条三类已现但回试未走完（观察）、'
      + (_pc2.two_broken || 0) + ' 条被反向一类打断、'
      + (_pc2.two_other_pivot || 0) + ' 条的三类属于别的中枢（M28 不算同一条链）、'
      + (_pc2.two_without_third || 0) + ' 条至 ' + esc(_pc2.data_end || '') + ' 仍未出现三类（按原文可抛）。'
      + (_pc2.span_max_days ? '最长跨度 ' + _pc2.span_max_days + ' 天（原文不给时间上限，只披露）' : '') + '</div>';
  }
  
  var _bsl = d.buy_sell_law;
  if (_bsl) {
    var _bp = _bsl.buy ? (esc(_bsl.buy.type) + ' ' + _bsl.buy.price + ( _bsl.buy.date ? '（' + esc(_bsl.buy.date) + '）' : '')) : '本轮无买点';
    var _sp = _bsl.sell ? (esc(_bsl.sell.type) + ' ' + _bsl.sell.price + ( _bsl.sell.date ? '（' + esc(_bsl.sell.date) + '）' : '')) : '本轮无卖点';
    h += '<div style="font-size:10px;color:#5f6368;margin:2px 0 4px"><b>买二卖一铁律</b>（原文第 7 条）：买看 ' + _bp + '；卖看 ' + _sp
      + '。' + (_bsl.has_two_buy ? '' : '本轮无二类买，按原文第二个买点最佳、三类次之、一类最差。')
      + (_bsl.has_one_sell ? '' : '本轮无一类卖，二类卖已是下跌确认后的位置。')
      + '纪律：' + esc(_bsl.discipline || '') + '。</div>';
    (_bsl.notes || []).forEach(function (n) {
      h += '<div style="font-size:10px;color:#8a6d00;margin:0 0 3px">· ' + esc(n) + '</div>';
    });
  }
  /* v1.60.177 买卖点主口径：原文位置判点集（d.point_standard）与工程门槛集并列，主口径按开关显示 */
  var _psd = d.point_standard;
  if (_psd) {
    var _pc = _psd.counts || {};
    h += '<div style="font-size:10px;color:#5f6368;margin:2px 0 4px">'
      + '<b>点集口径</b>：原文 ' + (_pc.original || 0) + ' 个 / 工程门槛 ' + (_pc.engineering || 0) + ' 个 / 两套都有 ' + (_pc.both || 0)
      + '；' + esc(_psd.note || '') + (_psd.note && !/[。；]$/.test(_psd.note) ? '。' : '') + '</div>'
      + '<div style="font-size:10px;color:#5f6368;margin:0 0 4px">两套点集的密度差异是口径差异：原文口径点集按<b>笔级</b>「柱面积更小 或 黄白线回抽零轴后不再创新极值」满足其一即算（原文第 2284–2286 行的「满足其一」判据），点位天然比段级趋势背驰密；上方「背驰」一行是<b>段口径</b>主信号，两者不可相加、不可互换。</div>';
    if (_psd.chosen === "original" && (_psd.points || []).length) {
      h += '<div style="font-size:10px;color:#0b6b38;margin:0 0 4px">原文口径点集（按位置判，未过工程门槛）：</div>';
      (_psd.points || []).forEach(function (p) {
        h += '<div class="cand ' + (p.dir === "多" ? "buy" : "sell") + '">'
          + '<span class="tag">' + esc(p.type) + '</span>'
          + '<span class="price">' + (p.price === null ? "—" : p.price) + '</span>'
          + '<div style="font-size:10px;color:#5f6368">' + esc(p.date) + (p.basis ? ' · ' + esc(p.basis) : '') + '</div></div>';
      });
      h += '<div style="font-size:10px;color:#8a6d00;margin:2px 0 6px">以下「工程门槛集」只作对照，不等于原文定义。</div>';
    }
  }
  /* v1.60.258 R3：实测 102 份真实行情 241 个候选里只有 20 个是「当下」，其余 221 个是历史
     （防守位已破 / 走势已走完 / 末笔未确认）。旧版把它们和技术上仍有效的新信号平铺在一起，
     第一眼看到的往往是几条几年前的信号。这里活信号在前，历史折进折叠块，并写明条数与原因。 */
  /* v1.60.316 建仓仓位分档（参考文档《缠论实战技巧》§4 资金管理）：只给活买点区间，观察态/卖点/失效给 0 成 */
  var _pp = d.position_plan;
  if (_pp) {
    var _ppBand = (_pp.band && _pp.band.length === 2)
      ? ((_pp.band[0] === 0 && _pp.band[1] === 0) ? '0 成（不建仓）' : _pp.band[0] + '%–' + _pp.band[1] + '%')
      : '—';
    var _ppKind = _pp.type ? ('活买点 ' + _pp.type + ' · ' + _pp.level) : _pp.level;
    h += '<div class="posplan" style="margin:4px 0 6px;padding:6px 8px;border-left:3px solid #8e0000;background:#fff8f8;font-size:11px;line-height:1.55">'
      + '<b>建仓仓位（参考文档 §4）：' + _ppBand + '</b>'
      + ' · ' + _ppKind
      + (_pp.gate ? ' · <span style="color:#8e0000">' + _pp.gate + '</span>' : '')
      + '<br><span style="color:#5f6368">' + _pp.note + '</span>'
      + '<br><span style="color:#9aa0a6;font-size:10px">口径：基线见参考文档《缠论实战技巧》§4（一买 20–30 / 二买 50–60 / 三买 70–80，保留 ≥20% 现金）；级别系数 ' + _pp.factor + ' 为本引擎自定映射（参数层），不构成投资建议</span>'
      + '</div>';
  }
  var _cAll = d.buy_sell_candidates || [];
  var _cIsLive = function (c) { return c.is_current !== false && !c.stale_from_current && !c.stale_kind && !c.pen_unconfirmed; };
  var _cLiveArr = _cAll.filter(_cIsLive), _cStaleArr = _cAll.filter(function (c) { return !_cIsLive(c); });
  var _cOrder = _cLiveArr.concat(_cStaleArr), _cStaleOpened = false;
  if (!_cAll.length) {
    h += '<div class="none">当前无明确三类买卖点信号。</div>';
  } else {
    if (!_cLiveArr.length && _cStaleArr.length) {
      h += '<div style="font-size:10px;color:#8e0000;margin:2px 0 4px">当下没有活信号：下面 ' + _cStaleArr.length + ' 条全部是历史（防守位已破、走势已走完或末笔未确认），只作结构复盘，不当作现在的买卖点。</div>';
    }
    _cOrder.forEach(c => {
      if (!_cIsLive(c) && !_cStaleOpened) {
        _cStaleOpened = true;
        h += '<details class="cstale" style="margin:6px 0 2px"><summary style="font-size:11px;color:#5f6368;cursor:pointer">历史信号 ' + _cStaleArr.length + ' 条（' + (_cLiveArr.length ? '不在当下' : '当下无活信号') + '，点开看：防守位已破 / 走势已走完 / 末笔未确认）</summary>';
      }
      const cls = c.dir === "多" ? "buy" : "sell";
      const isWatch = c.type.indexOf("观察") >= 0;
      h += '<div class="cand ' + cls + (isWatch ? " watch" : "") + '">';
      h += '<span class="tag">' + esc(c.type_display || (c.type + (c.level_downgraded ? '（次级别口径）' : ''))) + '</span>';
      h += c.price !== null ? '<span class="price">' + c.price + '</span>' : '<span class="price">待确认</span>';
      /* v1.60.60：候选必须公开「相对哪座中枢」——三买要求低点不跌破 ZG、三卖要求高点不升破 ZD，
         没有参照中枢的数值，用户无法自己校验候选是否成立。 */
      if (c.anchor_zg !== undefined && c.anchor_zg !== null) {
        h += '<div style="font-size:10px;color:#5f6368">参照中枢：ZD ' + c.anchor_zd + ' / ZG ' + c.anchor_zg
          + '（DD ' + (c.anchor_dd === undefined || c.anchor_dd === null ? '—' : c.anchor_dd)
          + ' / GG ' + (c.anchor_gg === undefined || c.anchor_gg === null ? '—' : c.anchor_gg) + '）'
          + (c.anchor_pivot_idx !== undefined ? ' · 序列第 ' + (c.anchor_pivot_idx + 1) + ' 座' : '') + '</div>';
      }
      if (c.div_scope_kind) {
        var _dk = c.div_scope_kind === "trend";
        h += '<div style="font-size:10px;color:' + (_dk ? '#0b6b38' : '#8a6d00') + '">背驰口径：'
          + (c.div_scope ? esc(c.div_scope) : '—')
          + (_dk ? '；一类/二类均可派生' : '；盘整背驰只派生二类，不出一类（原文第 17 课）')
          + (c.div_weakened === false ? ' · 力度衰减未成立' : '') + '</div>';
      }
      /* v1.60.316 §九 陷阱3：跨级别提示（只提示，不改 actionability） */
      if (c.level_caution) {
        h += '<div style="font-size:10px;color:#8a6d00">级别提示：' + esc(c.level_caution) + '</div>';
      }
      /* v1.60.316：触发位分型质量（参考文档 §七 条件3「回调/反弹结束的分型确认」） */
      if (c.trigger_fq) {
        var _tf = c.trigger_fq;
        var _tc = _tf.tier === "强" ? "#0b6b38" : (_tf.tier === "中" ? "#8a6d00" : "#8e0000");
        h += '<div style="font-size:10px;color:' + _tc + '">' + (_tf.role === "observe" ? "观察笔端点分型" : "触发位分型") + '：<b>' + _tf.tier + '</b>档 · 突出 '
          + (_tf.protr_atr === null ? '—' : _tf.protr_atr.toFixed(2) + '×ATR20')
          + ' · 量 ' + (_tf.vol_ratio === null ? '—' : _tf.vol_ratio.toFixed(2) + '×')
          + (_tf.vol_ok === true ? '（放量）' : (_tf.vol_ok === false ? '（未放量）' : ''))
          + ' · 打分 ' + (_tf.score === null ? '—' : _tf.score) + '（' + _tf.confirm + '）'
          + ' · ' + esc(_tf.date) + '</div>';
      }
      /* v1.60.244 锚定中枢透明化：实测 sh601398 日线那条「三买观察」锚的是 2022-02-09→2026-11-20 的段中枢
         （ZD 4.58 ~ ZG 4.81），离开段已走到 2026-11，光看「回抽尚未出现」不知道锚点有多老——
         不把锚点摆出来，读者无法判断这个「观察」是不是早已过期。这里只披露锚点，不改判定。 */
      if (c.anchor_zg != null || c.anchor_zd != null) {
        var _az = (c.anchor_pivot_kind === 'seg') ? (d.pivots_seg || []) : (d.pivots || []);
        var _ap = (typeof c.anchor_pivot_idx === 'number') ? _az[c.anchor_pivot_idx] : null;
        h += '<div style="font-size:10px;color:#5f6368">锚定中枢：' + (c.anchor_pivot_kind === 'seg' ? '段中枢' : '笔中枢')
          + (typeof c.anchor_pivot_idx === 'number' ? ' · 第 ' + (c.anchor_pivot_idx + 1) + ' 座' : '')
          + '，ZD ' + (c.anchor_zd != null ? c.anchor_zd : '—') + ' ~ ZG ' + (c.anchor_zg != null ? c.anchor_zg : '—')
          + (_ap && _ap.end_date ? '，结束于 ' + esc(_ap.end_date) : '')
          + '（锚点越旧，"回抽"越可能早已走完；原文第 18 课三类只针对最近那座中枢）</div>';
      }
      if (c.chain_second) {
        h += '<div style="font-size:10px;color:#0b6b38">持仓链·二类：一类之后 ' + esc(c.chain_second.date) + ' 走出' + esc(c.chain_second.type) + ' ' + c.chain_second.price + '</div>';
      }
      if (c.chain_third) {
        var _cmap = { '出现': '#0b6b38', '观察': '#8a6d00', '已断': '#8e0000', '异中枢': '#5f6368', '未见': '#8e0000' };
        h += '<div style="font-size:10px;color:' + (_cmap[c.chain_third.state] || '#5f6368') + '">持仓链·三类：<b>' + esc(c.chain_third.state) + '</b> — ' + esc(c.chain_third.note)
          + (c.chain_third.span_note ? '；' + esc(c.chain_third.span_note) : '') + '</div>';
      }
      /* v1.60.257 R2：降级理由此前只写在 JSON（stale_basis），页面只显示「历史」两个字，
         用户看不出是被跌破防守位还是单纯走远了。这里把理由与偏离幅度直接印在卡上。 */
      if (c.stale_from_current) {
        h += '<div style="font-size:10px;color:#8e0000;margin-top:2px">已降为历史（不当作当下）：' + esc(c.stale_basis || '未给理由')
          + (c.stale_gap_pct !== undefined && c.stale_gap_pct !== null ? '；信号价距现价 ' + c.stale_gap_pct + '%' : '') + '</div>';
      }
      /* v1.60.258 R2：末笔未走完的候选，端点会随新K线移动，卡上必须写出来，不能和已确认信号同形。 */
      if (c.pen_unconfirmed) {
        h += '<div style="font-size:10px;color:#b3261e;margin-top:2px">笔未确认：引用第 ' + (c.pen_unconfirmed_idx + 1) + ' 笔，该笔尚未走完，端点与点位都可能变（原文第 17 课：笔完成才谈端点）。本卡不计入「当下」。</div>';
      }
      /* v1.60.258 R4：观察态的笔索引指向「离开/反抽那一笔」，不是买卖点所在笔，
         实测 115 条观察里 77 条方向与实盘相反，不说明会被误读成「买卖点在向上笔上」。 */
      /* v1.60.259 R4：三买/三卖原文要求「回抽不回到中枢区间」，力度看的是回抽的缩量。
         量能本引擎单列经验层（不改结构准入），缩量阈值 0.7、平量 0.95 属参数层。 */
      if (c.volume_state && /三买|三卖/.test(String(c.type))) {
        var _vc = c.volume_state === '缩量' ? '#1b5e20' : (c.volume_state === '放量' ? '#b3261e' : '#5f6368');
        h += '<div style="font-size:10px;color:' + _vc + '">回抽量能：<b>' + esc(c.volume_state) + '</b>'
          + (c.volume_ratio !== undefined && c.volume_ratio !== null ? '（回抽笔均量 / 离开段均量 = ' + c.volume_ratio + '）' : '')
          + '<span style="color:#5f6368"> · 经验层，结构准入不看它（原文未给量比阈值，0.7/0.95 为本引擎设定）</span></div>';
      }
      if (String(c.type).indexOf('观察') >= 0 && (c.pen_idx !== undefined || c.from_pen !== undefined)) {
        var _wp = (d.pens || [])[(c.pen_idx !== undefined ? c.pen_idx : c.from_pen)];
        if (_wp) h += '<div style="font-size:10px;color:#5f6368">观察对象：第 ' + ((c.pen_idx !== undefined ? c.pen_idx : c.from_pen) + 1) + ' 笔（' + (_wp.dir === 'up' ? '向上' : '向下') + '，' + esc(_wp.start_date) + '→' + esc(_wp.end_date) + '）——观察态盯的是离开/反抽那一笔，不是买卖点所在笔</div>';
      }
      if (c.date_fixed && c.date_pen_end) {
        h += '<div style="font-size:10px;color:#5f6368">日期口径：' + esc(c.date) + ' 为该极值出现的 K 线；笔/段结束日是 ' + esc(c.date_pen_end) + '（价与日期同源，不再拿段尾配段内极值）</div>';
      }
      h += '<div style="margin-top:2px">' + esc(c.note) + '</div>';
      if (c.actionability === "watch") {
        var _rawMap = { downgraded_opposed: "次级别有反证", downgraded_nodiv: "次级别无同向背驰",
          downgraded_time: "次级别背驰时间错位", data_gap: "次级别未覆盖", pending_confirmation: "次级别待确认",
          no_lower: "未接次级别", tradeable: "次级别已确认" };
        h += '<div style="font-size:10px;color:#8a6d00;margin-top:2px">观察态：结构还没有走成可执行的点，行动级记「观察」；原判据「'
          + esc(_rawMap[c.actionability_raw] || c.actionability_raw || "未判") + '」只作证据保留，不当入场依据。</div>';
      }
      /* v1.60.30 原文门直显：MACD 定律 0 轴 / 二三类买卖点重合 / 二买位置档与第三段 */
      if (c.macd_zero === false) {
        h += '<div style="font-size:10px;color:#b3261e">MACD 定律未过：DIF 不在 0 轴应有的一侧，按 MACD 定律只给「类」一买 / 一卖</div>';
      }
      if (c.macd_zero_cross === false) {
        h += '<div style="font-size:10px;color:#b3261e">MACD 定律未过：DIF 未穿越 0 轴，按 MACD 定律只给「类」二买 / 二卖</div>';
      }
      if (c.trend_gate === false) {
        h += '<div style="font-size:10px;color:#8a6d00">趋势门未过：第 17 课原理二要求先有趋势（两个依次同向的中枢），当前未确认，只作观察</div>';
      }
      if (c.reversed_watch && c.reversed_watch.auto === false) {
        h += '<div style="font-size:10px;color:#b3261e">' + esc(c.reversed_watch.label) + '：' + esc(c.reversed_watch.note) + '</div>';
      }
      if (c.leave_kind) {
        h += '<div style="font-size:10px;color:#5f6368">离开段性质：' + (c.leave_kind === 'trend'
          ? '次级别趋势型（段内含 ' + (c.leave_pivots || 0) + ' 座笔中枢）' : '单段离开（段内无笔中枢）')
          + ' · 原文 L4430-4438：仍算三买（条件②高级别成段已满足）</div>';
      }
      if (c.bsp_overlap_3b || c.bsp_overlap_3s) {
        h += '<div style="font-size:10px;color:#1b5e20">二三类买卖点重合（第 21 课 L1611-1615）：上/下破最后中枢后回抽不触及，原文称最强补进机会</div>';
      }
      if (c.pivot_pos) {
        h += '<div style="font-size:10px;color:#5f6368">位置档：' + esc(c.pivot_pos) + (c.third_wave ? ' · ' + esc(c.third_wave) : '') + '</div>';
      }
      /* v1.60.31 第 21 课：三买/三卖后是中枢新生（趋势）还是中枢扩张（更大级别中枢） */
      if (c.after3) {
        /* v1.60.45：原文三分「延续 / 扩张 / 新生」，延续＝三买三卖被拉回中枢、信号不再成立，比扩张更该红 */
        /* v1.60.48 六级配色：成立/新生=绿（买点已被确认）、离开=蓝（只离开了、还没回抽）、
           反抽中=橙（回抽在走，结论未定）、扩张=暗黄、延续/失效=红、其余灰 */
        const k3 = (c.after3.kind === '新生' || c.after3.kind === '成立') ? '#1b5e20'
          : (c.after3.kind === '离开' ? '#1565c0'
          : (c.after3.kind === '反抽中' ? '#a05a00'
          : (c.after3.kind === '扩张' ? '#8a6d00'
          : (c.after3.kind === '延续' ? '#b3261e' : (c.after3.kind === '失效' ? '#b3261e' : '#5f6368')))));
        /* v1.60.51 术语前提：原文说「三买之后」以三买已成立为前提（第 20 课 L3055、第 21 课 L1594-1597）。
           观察态（类型带「观察」或价格未确认）还没有三买三卖，标题只能写「形成过程」——
           否则同一张卡片上「三买观察」配「三买之后：离开」，等于把还没发生的事宣布两遍。 */
        const confirmed3 = (c.price !== null && c.price !== undefined && c.type.indexOf('观察') < 0);
        h += '<div style="font-size:10px;color:' + k3 + '">' + (confirmed3 ? '三买/三卖之后' : '三买/三卖形成过程')
          + '：' + esc(c.after3.kind) + (c.after3.trend ? '（' + esc(c.after3.trend) + '）' : '') + ' — ' + esc(c.after3.note) + '</div>';
      }
      /* v1.60.37 缠师回复：「创不成新高，3 买转 2 卖，此为小转价格表现一种」——转成二类买卖点要单独提示 */
      if (c.third_to_second && c.third_to_second.hit) {
        h += '<div style="font-size:10px;color:#b3261e;font-weight:700">三买转二卖：' + esc(c.third_to_second.note) + '</div>';
      } else if (c.third_to_second && c.third_to_second.status === 'weakening') {
        h += '<div style="font-size:10px;color:#8a6d00">转弱待破位：' + esc(c.third_to_second.note) + '</div>';
      } else if (c.third_to_second && c.third_to_second.status === 'pending') {
        /* v1.60.43：观察态也能判「3买/3卖转2」了，但回抽（反抽）段未结束，价格位还没确认——如实说待判，不假装已判 */
        h += '<div style="font-size:10px;color:#5f6368">转二类买卖点：待确认（' + (c.type && c.type.indexOf('三买') === 0 ? '回抽段未结束，三买位尚未定' : '反抽段未结束，三卖位尚未定') + '）</div>';
      }
      /* v1.60.32 第 21 课一买/一卖三态：候选 → 成立 / 失效（原文要求次级别背驰+分型确认） */
      /* v1.60.231：一类点状态改为「回中枢 / 反穿三条件」，不再把「一笔反穿」直接写成已失效；
         有背驰的跌破 = 原文允许的最弱二类，单独一档 broken_legal。 */
      if (c.bsp_state) {
        const buySide = String(c.dir || c.type || '').indexOf('空') < 0;
        const _ret = (c.bsp_state_via === 'pivot_return' || c.bsp_state_via === 'pivot_return_then_break');
        const stMap = {
          confirmed: ['#1b5e20', _ret ? '已兑现（回抽到最后中枢）' : '已确认成立'],
          invalidated: ['#b3261e', buySide ? '已失效（未回中枢即跌破、越界段无背驰）' : '已失效（未回中枢即冲过、越界段无背驰）'],
          broken_legal: ['#ef6c00', buySide ? '跌破一买·合法（最弱二类，原文允许）' : '冲过一卖·合法（最弱二卖，原文允许）'],
          pending: ['#5f6368', '待确认']
        };
        const stv = stMap[c.bsp_state] || ['#5f6368', c.bsp_state];
        h += '<div style="font-size:10px;color:' + stv[0] + '">' + stv[1] + '（本级别）：' + esc(c.bsp_state_note || '') + '</div>';
      }
      /* v1.60.185 原文口径：一买/一卖必须次级别底/顶背驰 + 分型，两者都成立才叫成立 */
      if (c.bsp_state_original) {
        const om = {
          confirmed: ['#1b5e20', '原文成立（次级别背驰+分型）'],
          invalidated: ['#b3261e', '已失效（本级别未回中枢即反穿、越界段无背驰）'],
          invalidated_lower: ['#b3261e', '已失效（次级别分型被破）'],
          failed_lower: ['#b3261e', '次级别判据不成立（有覆盖但无同向背驰）'],
          pending_local_fractal: ['#5f6368', '次级别已确认·本级别分型待确认'],
          pending_lower: ['#5f6368', '待次级别背驰确认'],
          unverified_no_lower: ['#1565c0', '未接次级别·无法验证原文条件'],
          unverified_uncovered: ['#1565c0', '次级别未覆盖该日期·无法验证']
        };
        const ov = om[c.bsp_state_original] || ['#5f6368', c.bsp_state_original];
        h += '<div style="font-size:10px;color:' + ov[0] + '">原文口径：' + ov[1] + ' — ' + esc(c.bsp_original_note || '') + '</div>';
      }
      /* v1.60.348 失效价：原文的失效条件是价位（一买低点 / 一买低点 / 中枢 ZG），之前只有事后状态没有价 */
      if (c.fail_px !== null && c.fail_px !== undefined) {
        const _fp = (c.fail_pct === null || c.fail_pct === undefined) ? ''
          : '（现价 ' + (c.fail_pct > 0 ? '+' : '') + c.fail_pct.toFixed(2) + '%）';
        h += '<div style="font-size:10px;color:#7a3b00">' + (c.fail_reference ? '参考失效位 ' : '失效价 ')
          + '<b style="color:#b3261e">' + (Math.round(c.fail_px * 100) / 100).toFixed(2) + '</b>' + _fp
          + ' · ' + esc(c.fail_src || '') + '：' + esc(c.fail_note || '')
          + '<span style="color:#999">（价位作废线，不构成止损建议）</span></div>';
      }
      /* v1.60.239 第三类点的判据是原文第 18 课的「次级别离开 + 回试不破位」，不是背驰；
     旧版一律写「区间套：」，于是同一张卡上 三卖 判「确认」、下一行却写「低级别无背驰可依」，
     读起来像自相矛盾。这里按类型换标签，别把两套判据混成一句。 */
  var _pcLab = (String(c.type || '').indexOf('三买') >= 0 || String(c.type || '').indexOf('三卖') >= 0)
    ? '次级别背驰（第三类按第 18 课离开/回试判，不靠背驰）' : '区间套';
  h += '<div style="font-size:10px;color:#999">' + _pcLab + '：' + esc(c.lower_confirm || "") + '</div>';
    /* v1.60.72：离开段性质（原文 L4430-4438）——三买/三卖是「段内直冲」还是「段里还嵌了一座次级别中枢」，
       旧版只在导出 JSON 里有，页面看不到，用户无法判断这条信号的成色。 */
    if (c.leave_kind) {
      h += '<div style="font-size:10px;color:#999">离开段：'
        + (c.leave_kind === "trend"
          ? '趋势型（段内嵌 ' + c.leave_pivots + ' 座次级别中枢，仍按原文算三买）'
          : '单段直冲（段内无次级别中枢）')
        + '</div>';
    }
    /* v1.60.194：把次级别「走势类型」和窗口实际起止露出来。
       旧版只写「N 个中枢」，分不出是趋势还是盘整；30 分钟套 5 分钟时连 10:30/15:00 都不显示。 */
    if (c.third_lower_evidence && c.third_lower_evidence.leave) {
      const tl = c.third_lower_evidence, lt = tl.leave, rt = tl.retrace || {};
      const tt = function (x) { return (x && x.trend_type) || "—"; };
      const rng = function (x) {
        const a = (x && x.from_exact) || (x && x.from) || "—", b = (x && x.to_exact) || (x && x.to) || "—";
        return a + "→" + b;
      };
      h += '<div style="font-size:10px;color:#999">次级别走势：离开段 ' + esc(tt(lt)) + '（' + (lt.pivots || 0) + ' 个' + (lt.pivot_kind === "seg" ? '段中枢' : '笔中枢') + '，净位移 ' + (lt.net === null || lt.net === undefined ? '—' : lt.net) + '）' + esc(rng(lt)) + '</div>';
      if (rt && rt.pivots !== undefined) {
        h += '<div style="font-size:10px;color:#999">次级别走势：回试段 ' + esc(tt(rt)) + '（' + (rt.pivots || 0) + ' 个' + (rt.pivot_kind === "seg" ? '段中枢' : '笔中枢') + '，净位移 ' + (rt.net === null || rt.net === undefined ? '—' : rt.net) + '）' + esc(rng(rt)) + '</div>';
      }
    }
      h += '</div>';
    });
    if (_cStaleOpened) h += '</details>';   
  }
  return h;
}

function divBlock(d, lvName){
  let h = '<h2>背驰初判（MACD 面积比' + (lvName ? ' · ' + esc(lvName) : '') + '）</h2>';
  if (d.divergence) {
    const dv = d.divergence;
    h += '<div class="cand ' + (dv.dir === "up" ? "sell" : "buy") + '"><span class="tag">' + esc(dv.signal) + '</span>';
    h += esc(dv.scope) + (dv.date ? '（背驰点 ' + esc(dv.date) + ' · ' + (dv.price === null || dv.price === undefined ? '—' : dv.price) + '）' : '') + '<br>面积比 area_c/area_b = ' + dv.area_c + '/' + dv.area_b;
    h += '（' + (dv.weakened ? "力度衰减 ✓" : "未衰减 ✗") + '）<br>DIF 确认：' + (dv.dif_confirm ? "是" : "否") + ' · 创新' + (dv.dir === "up" ? "高" : "低") + '：' + (dv.new_extreme ? "是" : "否") + '</div>';
    /* v1.60.231：数据源没有成交量（vol_ratio 为 null）时必须自己说清，不能让人以为「量能也支持」。 */
    if (dv.vol_ratio === null || dv.vol_ratio === undefined) {
      h += '<div style="font-size:10px;color:#8a6d00">量能辅助项：该数据源无量（vol_b/vol_c 为空），量缩/量增未参与；判决仍按原文三要素（面积、DIF、同侧），不因缺量放宽也不因缺量否决</div>';
    }
    /* v1.60.124：参考文档第 3 节两个力度口径都要报。以前只有面积一个数，
       读者无法知道「这条背驰结论是不是只靠面积得来的」。判决仍以面积阈值为准。 */
    if (dv.force) {
      h += '<div style="font-size:10px;color:' + (dv.force.verdict === "area_only" ? "#7a5c00" : "#555") + '">力度三口径 · 面积比 ' + (dv.force.area_ratio === null ? '—' : dv.force.area_ratio) + '（阈值 ' + dv.force.area_threshold + '）· 长度比 ' + (dv.force.len_ratio === null ? '—' : dv.force.len_ratio) + '（' + dv.force.len_c + '/' + dv.force.len_b + ' 根）⇒ ' + esc(dv.force.note) + '</div>';
      /* v1.60.126：讲义原话是「力度 = 长度与**速度**的结合」，上一版只补了长度，速度空着。
         实测 441 条背驰里 373 条（84.6%）是「面积与长度都缩、但每根 K 走得比前一段**更快**」——
         也就是说「力度衰减」这个结论只由面积和长度两个口径撑着，速度口径反着说。
         这一格必须单独印出来，否则读者会以为三个口径都同意。 */
      if (dv.force.speed_ratio === null || dv.force.speed_ratio === undefined) {
        h += '<div style="font-size:10px;color:#999">速度比：算不出来（幅度或长度为 0），力度只按面积与长度两个口径判</div>';
      } else {
        var _spdColor = (dv.force.speed_view === "speed_faster" ? "#b3261e" : "#555");
        h += '<div style="font-size:10px;color:' + _spdColor + '">速度比（每根 K 幅度）' + dv.force.speed_ratio + '（前段 ' + (dv.force.spd_b === null ? '—' : dv.force.spd_b) + ' → 本段 ' + (dv.force.spd_c === null ? '—' : dv.force.spd_c) + '）⇒ ' + esc(dv.force.speed_note) + '</div>';
        if (dv.force.three_way === "area_len_weaken_speed_faster") {
          h += '<div style="font-size:10px;color:#b3261e">三口径不自洽：面积与长度都缩、速度反而更快。讲义说力度要长度与速度结合，这一格只有两个口径支持「衰减」，速度口径不支持——按原文仍算背驰（判决只认面积小于前段，长度/速度只作自白），但强度要打折看</div>';
        }
      }
    }
    /* v1.60.33 第 24 课 L1889-1891 原文口径：面积比「向上看红柱、向下看绿柱」，
       只要求两段所比面积取自 0 轴同一侧，不要求段内单边主导。单边未主导标为强度弱化，不否决。 */
    if (dv.side_dominant === false) {
      h += '<div style="font-size:10px;color:#8a6d00">同侧取面积已满足（原文：向上看红柱、向下看绿柱），但该段柱体未单边主导——按第 24 课这只是力度弱化，不构成否决；若同时出现黄白线跨轴才叫伪背驰</div>';
    }
    /* v1.60.34 第 24 课 L1905-1907：当前段柱子还在长，实测面积偏小，按原文乘 2 估完再比。
       这一档必须显式标「提前判」，否则和已经走完段的确认混成一类。 */
    if (dv.est_applied) {
      h += '<div style="font-size:10px;color:#0b5394">提前判 · 第 24 课原文「看 MACD 柱子的面积不需要全出来，一般柱子伸长的力度变慢时，把已经出现的面积乘 2」：该笔仍在延伸，已出现面积 ' + dv.area_c + ' → 按外推 ' + dv.area_c_est + ' 参与比较（柱力峰值 ' + dv.shrink_peak + ' / 末三根均值 ' + dv.shrink_tail + '）。段还没走完，属提前判，不是事后确认；若外推后面积不再衰减，本条会直接降为「观察」。</div>';
    }
    /* v1.60.35 末笔未确认。阿娇回复：「只是一笔呀，我要到 14:07 后才能确定」——
       笔的成立要等终点分型之后走出反向分型。落在末笔上的结论只能算预判，不能当已确认的买卖点。 */
    if (dv.pen_confirmed === false) {
      h += '<div style="font-size:10px;color:#b3261e">末端笔尚未确认 · 缠师回复原文「只是一笔呀，我要到后面才能确定」：该笔终点分型之后还没走出反向分型，按原文这一笔尚未成立。本条建立在未确认的笔上，只能当预判。</div>';
    }
    /* v1.60.35 缠师回复（阿娇整理）：盘整背驰在中枢震荡可转折、在离开段会转三买继续 */
    if (dv.park_note) {
      h += '<div style="font-size:10px;color:#7a5c00">盘整背驰用法 · ' + esc(dv.park_note) + '</div>';
    }
  } else {
    h += '<div class="none">' + esc(d.divergence_reason || '最近同向跨中枢段对未见有效背驰（原文三要素：离开段 MACD 面积小于进入段 / 价格创新极值但 DIF 不创同向新极值 / 两段黄白线与柱面积在 0 轴同侧；另须真正离开中枢。原文两项辅助——后一段量缩、幅度更小——只作佐证，不作判决）。') + '</div>';
  }
    /* v1.60.77 可审计性：背驰基准必须自报。d.pivots 是全量中枢（含升级与嵌套），背驰用的是 d.div_pivots（本级别主口径）。 */
    h += '<div style="font-size:10px;color:#5f6368">背驰基准中枢：' + (d.div_pivots || []).length + ' 座（' + (d.pivot_mode === 'pen' ? '笔口径' : '段口径') + (d.pivot_fallback ? '·已回退' : '') + '）</div>';
  h += aftermathBlock(d.div_aftermath);
  h += dataBasisBlock(d);
  h += lowerWindowBlock(d);
  /* v1.60.366：没有次级别窗口时不能沉默——区间套与中阴必须自报「不可判定」 */
  if (!d.lower_window) {
    h += '<div style="font-size:10px;color:#8a6d00;margin:2px 0 4px">区间套/中阴：本页未接次级别数据（'
      + esc((d.meta && d.meta.lower_level) || '该级别没有更小周期') + '）——按原文只能标「未接次级别·不可判定」，不当已验证通过。</div>';
  }
  h += oversoldBlock(d);
  h += reboundBlock(d);
  h += exitBlock(d);
  return h;
}

function exitBlock(d){
  const e = d && d.exit_plan;
  if (!e) return '';
  /* v1.60.99（真实数据扫描）：572 个真实时点里有 31 例 status=hold 但 hold_reason=mirror_no_source，
     这个 reason 的含义恰恰是「不给结论」。旧实现把 hold 一律染成绿色(#1b5e20)，等于用一个安全色
     去标注「本系统对这里没有话讲」——绿字读成「可以继续拿」。无依据的 hold 一律用琥珀色，与真持有分开。 */
  const noBasis = e.status === 'hold'
    && (e.hold_reason === 'mirror_no_source' || e.hold_reason === 'level_unknown');
  const color = e.status === 'exit' ? '#b3261e'
    : (noBasis ? '#7a5c00' : (e.status === 'hold' ? '#1b5e20' : '#5f6368'));
  /* v1.60.84：第 29 课持仓链补完整后，「出掉」有两种来源——阶段 5 的三买不成立（否定结论）
     与阶段 4 的次级别走势盘整背驰（肯定结论之后的退出），标题要能一眼分开；
     阶段 3 的 hold 是「已买入、等三买」，不是普通持有。 */
  /* v1.60.88：级别扩展两档也要能一眼分开——真的扩展是「尽快退出」（落点在反弹），
     核对不到则是「不给结论」，不能都缩成「出掉」/「继续持有」。 */
  const tag = e.status === 'exit'
    ? (e.exit_reason === 'third_buy_failed' ? '三买不成立·抛出'
      : (e.exit_reason === 'level_extension' ? '最弱反弹·级别扩展·尽快退出'
        : (e.exit_reason === 'break_pen_div' ? '突破段背驰·先出掉'
          : (e.exit_reason === 'rebound_wave_div' ? '反弹第一波背驰·先出掉' : '出掉'))))
    : (e.status === 'hold'
      ? (e.hold_reason === 'await_third_buy' ? '继续持有·等三买'
        : (e.hold_reason === 'mirror_no_source' ? '原文无空头版本·不给离场结论（≠可以继续持有）'
          : (e.hold_reason === 'level_unknown' ? '扩展无法核对·不给离场结论' : '继续持有')))
      : (e.status === 'no_lower' ? '无次级别数据·不下结论' :
        (e.status === 'unconfirmed' ? '回试未确认·暂不下结论'
          : (((d.rebound_retest || {}).stage === 1 && (d.rebound_retest || {}).reached === 'to_dd')
            ? '最弱反弹只到 DD·不是买点' : '本条不适用'))));
  let h = '<div style="margin-top:8px;font-size:12px;line-height:1.9;color:#555">';
  h += '<b style="color:' + color + '">持有与退出 · 第 29 课 → ' + tag + '</b>';
  /* v1.60.79：退出规则的前提是「回试站稳买入后」，所以「站稳那笔确认没有」必须与结论同时出现，
     否则用户只看到「无次级别数据」，会以为结构没问题、只是缺分钟线。 */
  if (e.plan_confirmed !== undefined && e.plan_confirmed !== null) {
    h += '<span style="color:' + (e.plan_confirmed === true ? '#1b5e20' : '#b3261e')
      + ';font-size:11px"> · 回试笔：' + (e.plan_confirmed === true ? '已确认' : '未确认') + '</span>';
  }
  h += '<br>' + esc(e.note);
  /* v1.60.103：原文 L2591-2592「如果这个位置还不能达到最后一个中枢，那么这个股票可以基本不考虑」——
     这是原文里唯一一条「直接放弃这只票」的判据，此前完全没落地。只在真的走完这条链（第一波背驰出掉、
     且位置仍够不到中枢）时出现，不挂在别的档位上。 */
  /* v1.60.104：反弹波背驰诊断（五档），0 例也要说清卡在哪一条门 */
  if (e.wave_div && e.wave_div.status && e.wave_div.status !== 'no_pen') h += waveDivLine(e.wave_div);
  /* v1.60.107：这条判据独立于「反弹波背驰」——原文 L2591-2592 的条件是「这个位置还达不到最后一个中枢」，
     只要反弹没回到中枢区间就成立；旧版挂在背驰 exit 里，背驰 0 例它就必然 0 例，而且漏了「连 DD 都没到」。 */
  if (e.drop_candidate === true) {
    const dropWhy = (e.drop_candidate_reason === 'below_dd')
      ? '反弹连最后一个中枢的最低点 DD 都没碰到'
      : '反弹只摸到最后一个中枢的最低点 DD、没回到中枢区间';
    h += '<br><span style="color:#b3261e">该股基本不考虑：' + dropWhy
      + '（原文 L2591-2592「如果这个位置还不能达到最后一个中枢，那么这个股票可以基本不考虑」）。'
      + '这只票进不了「回试站稳 → 买回」那一步，不是「等下一根」的问题</span>';
  }
  /* v1.60.89：stage1 且反弹只到 DD 时，「够不够买点」与「已买者要不要跑」是两件事。
     用户看到「不是买点」会以为引擎漏算离场，这里把原文前提写明。 */
  if ((d.rebound_retest || {}).stage === 1 && (d.rebound_retest || {}).reached === 'to_dd') {
    h += '<br><span style="color:#5f6368">原文的「马上退出」是给<b>已经在一、二类买点买入</b>的人准备的；'
      + '这一档连三买都没形成，所以只报结构、不给买卖结论</span>';
  }
  /* v1.60.87：把「会不会是级别扩展」结论显式给出来。此前只在 note 里留一句原文备注，
     用户无法判断引擎到底核对了没有。 */
  /* v1.60.87 起显示「会不会是级别扩展」；v1.60.92 把口径来源一起写出来：
     有次级别数据时 verdict 来自跨周期结构判定（verdict_source=struct），否则才是单周期跨度近似。 */
  if (e.extension_check && e.extension_check.checked && (!e.note || e.note.indexOf('级别扩展核对') < 0)) {
    const x = e.extension_check, st = e.extension_struct;
    const byStruct = x.verdict_source === 'struct';
    h += '<br><span style="color:' + (x.verdict === 'non_extension' ? '#5f6368' : '#7a5c00') + '">'
      + '级别扩展核对（' + (byStruct ? '次级别结构' : '单周期跨度近似') + '）：反弹 ' + x.retest_bars + ' 根 vs 中枢 ' + x.pivot_bars + ' 根 → '
      + (x.verdict === 'non_extension'
        ? '不属级别扩展（原文 L2511 区分法：反弹级别低于中枢级别）'
        : '可能是级别扩展（第 29 课 L2566），结论要打折') + '</span>';
    if (st && st.checked) {
      h += '<br><span style="color:' + (st.verdict === 'at_or_above_pivot_level' ? '#7a5c00' : '#5f6368') + '">'
        + '次级别结构（' + st.lower_level + '）：反弹区间 ' + st.bars + ' 根 / ' + st.pens + ' 笔 / ' + st.zones + ' 个中枢'
        + (st.upgraded ? '，且该中枢已升级' : '')
        + (st.structure_confirmed === true ? '，区间末笔已确认'
          : st.structure_confirmed === false ? '，结构延伸到数据末端' : '，末笔确认度无法判断')
        + (st.coverage && st.coverage.full_cover === false ? '，部分覆盖' : '') + ' → '
        + (st.verdict === 'at_or_above_pivot_level'
          ? '反弹级别已达中枢级别，按 L2502-2504 属级别扩展'
          : st.verdict === 'below_pivot_level'
            ? '反弹只构成一个次级别走势，级别低于中枢，按 L2511 排除扩展'
            : '反弹连次级别走势都不完整，更低于中枢级别') + '</span>';
    }
    /* v1.60.93：有次级别数据但判不出结构（不覆盖 / 不足 12 根 / 根数够却一笔未成）时，
       必须把原因说出来，否则用户只看到跨度结论、不知道结构这一层其实是空的。 */
    if (st && !st.checked && st.note) {
      h += '<br><span style="color:#7a5c00">次级别结构未判出：' + st.note
        + (st.coverage && st.coverage.lower_from
          ? '（次级别覆盖 ' + st.coverage.lower_from + ' ~ ' + st.coverage.lower_to
            + '，反弹区间 ' + st.coverage.rebound_from + ' ~ ' + st.coverage.rebound_to + '）'
          : '') + '</span>';
    }
    /* v1.60.96：两个口径可能相反。构造样本 s5_upgrade 实测：跨度 8/78 判 non_extension，
       而日线结构判 at_or_above → 结论取结构（possible），跨度在说反话却没人知道。
       真实样本 600733 周线（长日线）两口径一致，所以这条只在矛盾时出现。 */
    if (x.span_agree === false) {
      h += '<br><span style="color:#b3261e">两口径相反：单周期跨度近似判「不属扩展」，次级别结构判「已达中枢级别」'
        + '—— 结论按结构为准，跨度只作参照；差异根源是跨度比的是根数、结构比的是级别</span>';
    }
    /* v1.60.98：用户看到「要补历史」会去多拉几次，但分钟级免费源单次上限 1023 根（新浪 datalen 传 2000 直接
       返回 null；东财 klt=30 只回 248 根），再往前是拿不到的。这里直接把「还差多少根」算出来，并说明路径。 */
    if (st && !st.checked && st.coverage && st.coverage.head_gap_days > 0
        && st.coverage.lower_from && st.coverage.lower_to && st.coverage.rebound_from) {
      const dLow = Date.parse(st.coverage.lower_from), dTo = Date.parse(st.coverage.lower_to);
      const spanDays = Math.max(1, Math.round((dTo - dLow) / 86400000));
      let dens;
      if (st.bars > 0) dens = st.bars / spanDays;
      else if (String(st.lower_level).indexOf('30分') >= 0) dens = 8;
      else if (String(st.lower_level).indexOf('60分') >= 0) dens = 4;
      else if (String(st.lower_level).indexOf('15分') >= 0) dens = 16;
      else if (String(st.lower_level).indexOf('5分') >= 0) dens = 48;
      else dens = 1;
      const need = Math.round(st.coverage.head_gap_days * dens);
      h += '<br><span style="color:#7a5c00">还差约 <b>' + need + '</b> 根' + st.lower_level +
        '（按每自然日 ' + dens.toFixed(1) + ' 根折算，缺口 ' + st.coverage.head_gap_days +
        ' 天）。分钟级免费源单次上限 1023 根，超出就只能本地导入或通达信。</span>';
    }
    /* 只有「没有次级别数据」时，跨度口径的不可达才成立；有结构结论时这条限制不适用。 */
    if (x.reachable === false && !byStruct) {
      h += '<br><span style="color:#7a5c00">口径限制：没有次级别数据时，跨度口径只能排除扩展、不能确认扩展——'
        + '中枢至少 3 笔、反弹只 1 笔，「反弹跨度 ≥ 中枢跨度」结构性几乎恒假（61 例比值中位 0.20、最大 0.60）。</span>';
    }
  }
  if (e.exit_reason === 'third_buy_failed') {
    h += '<br><span style="color:#b3261e">原因：三买/三卖不成立（回试没站住）——原文「形成就回补，不形成就不回补」，已持仓者此处抛出</span>';
  } else if (e.exit_reason === 'level_extension') {
    h += '<br><span style="color:#b3261e">原因：反弹级别不低于中枢 → 第 29 课 L2502-2504 的「背弛后最弱反弹」，把最后一个中枢变成级别上的扩展；'
      + '原文 L2506-2509：「在资金利用率的要求下，当然是要找机会马上退出，否则就会浪费时间了」——落点取反弹笔，不是等回试</span>';
  } else if (e.exit_reason === 'up_trend_div') {
    h += '<br><span style="color:#b3261e">原因：次级别向上走势出现盘整背驰</span>';
  } else if (e.exit_reason === 'break_pen_div') {
    h += '<br><span style="color:#b3261e">原因：突破这一段本身在次级别已背驰——原文「突破的次级别走势背驰时先出掉，回试形成三买就回补，不形成就不回补」</span>';
  }
  /* v1.60.59：原文 L2594 要「次级别向上走势类型」，不是「向上笔」。这里把笔数与走势是否成形分开显示，
     免得用户把「已经走出 3 笔」读成「走势已经走完」。 */
  if (e.status === 'exit' || e.status === 'hold') {
    if (e.hold_reason === 'await_third_buy') {
      h += '<br><span style="color:#666">第一次回试还没走出来：站稳 → 继续持有（之后看次级别向上走势是否盘整背驰）；没站住 → 抛出</span>';
      /* v1.60.85：原文 L2583 还有一条「突破的次级别走势背驰时先出掉」，需要把「有没有背驰、到没到成立门槛」明写出来，
         否则用户会以为引擎没在看这一段。 */
      const lv = e.break_div_level;
      h += '<br><span style="color:#666">突破笔背驰档位：'
        + (lv === 'confirmed' ? '成立（按原文应先出掉）'
          : (lv === 'watch' ? '观察级（有候选，未达成立门槛）'
            : (lv === 'none' ? '无候选' : '—'))) + '</span>';
      /* v1.60.111：这个 exit_reason 至今 0 例，必须把卡点写出来，否则「观察级」四个字没有信息量 */
      if (e.break_div_gate) {
        h += '<br><span style="color:#7a5c00">「先出掉」为什么没触发：' + esc(e.break_div_gate_note || e.break_div_gate) + '</span>';
      }
    } else if (e.hold_reason === 'level_unknown') {
      h += '<br><span style="color:#666">扩展核对缺数据：盘整背驰转三卖（此处抛出）与最弱反弹致中枢升级（反弹处尽快退出）操作相反，'
        + '分不清就不给离场结论——不把「不知道」写成本该抛</span>';
    } else if (e.hold_reason === 'mirror_no_source') {
      /* v1.60.86：空头侧没有原文依据，这里必须明确说「不给结论」，不能让「继续持有」四个字
         被空头读成「还有一条离场规则在后面」。 */
      h += '<br><span style="color:#7a5c00">空头侧：结构照报，操作结论不给——第 29 课的持仓链是「一、二类买点先买了」之后的人，'
        + '整课没有空头版本；照抄会造出一条原文没有的离场规则。</span>';
      /* v1.60.99：这句话必须自己把「不要让用户读反」写出来。真实数据里这一类占 5.4%（31/572），
         而结构事实是「已跌破 ZD 且突破笔可能背驰」——不给离场结论 ≠ 结构还好。 */
      h += '<br><span style="color:#7a5c00">读法：<b>这不是「可以继续持有」，是「这里没有结论」</b>。'
        + '结构已破（跌破 ZD），只是系统没有原文依据替你决定离不离场，处置权交回给你。</span>';
      /* v1.60.89：阶段 3 空头本来还带 break_div_level，别因为「不给操作」就把结构档位一起吞掉 */
      if (e.break_div_level) {
        h += '<br><span style="color:#666">突破笔背驰档位：'
          + (e.break_div_level === 'confirmed' ? '成立（结构事实）'
            : (e.break_div_level === 'watch' ? '观察级（有候选，未达成立门槛）' : '无候选')) + '</span>';
      }
      if (e.break_div_gate) {
        h += '<br><span style="color:#7a5c00">「先出掉」为什么没触发：' + esc(e.break_div_gate_note || e.break_div_gate) + '</span>';
      }
    } else {
      const pn = (e.up_pens === undefined || e.up_pens === null) ? 0 : e.up_pens;
      h += '<br><span style="color:#666">次级别向上：' + pn + ' 笔 · '
        + (e.trend_ready === true
          ? '已成走势类型（含 ' + (e.trend_pivots || 0) + ' 个中枢）'
          : '尚未成走势类型（0 中枢，按第 17 课原理二只算走势的一部分）') + '</span>';
    }
  }
  h += exitStatLine(e);
  h += '<br><span style="color:#999;font-size:11px">' + esc(e.rule) + '</span>';
  h += '</div>';
  return h;
}

function reboundAbsentBlock(d){
  const pens = (d && d.pens) || [], pivots = (d && d.pivots) || [], cands = (d && d.divergence_candidates) || [];
  const np = pens.length, nz = pivots.length, nc = cands.length;
  let why, tone;
  if (np < 2) {
    why = '数据不足：本段只有 <b>' + np + '</b> 笔，凑不出「趋势 → 背驰 → 反弹」三段。季线尤甚（免费源只有 80~91 根，'
      + '十几年才十几笔），换更长周期或换标的再看。';
    tone = '#7a5c00';
  } else if (nz === 0) {
    why = '结构里还没有中枢（<b>' + np + '</b> 笔、0 个中枢）：第 29 课的整条链以「背驰所在趋势的最后中枢」为锚，'
      + '没有中枢就没有锚点，这一步无从开始——是结构还没走到，不是判据判不出。';
    tone = '#7a5c00';
  } else if (nc === 0) {
    why = '本段<b>没有任何背驰候选</b>（' + np + ' 笔 / ' + nz + ' 个中枢）：第 29 课的持仓链由「趋势背驰」启动，'
      + '这里连启动条件都没有。<b>这不是判不出，是这里没有触发条件</b>——没有背驰就不谈抄底第二步。';
    tone = '#5f6368';
  } else {
    why = '有 <b>' + nc + '</b> 个背驰候选，<b>均未达成立门槛</b>（' + np + ' 笔 / ' + nz + ' 个中枢）：'
      + '结构事实已记录在「背驰」一节，但不构成第 29 课的启动条件，因此不进入反弹回试判定——观察态，不是判不出。';
    tone = '#5f6368';
  }
  return '<div style="margin-top:10px;border-top:1px dashed #e0e0e0;padding-top:8px">'
    + '<div style="font-weight:700;color:#8e0000;font-size:13px">抄底第二步 · 反弹回试确认（第 29 课）'
    + '<span style="font-weight:400;color:#999;font-size:11px"> · 未进入</span></div>'
    + '<div style="font-size:12px;line-height:1.9;color:' + tone + '">' + why + '</div></div>';
}

function reboundBlock(d){
  const r = d && d.rebound_retest;
  if (!r) return reboundAbsentBlock(d);
  const st = r.stage;
  const color = st >= 4 ? '#1b5e20' : (st >= 2 ? '#7a5c00' : '#b3261e');
  let h = '<div style="margin-top:10px;border-top:1px dashed #e0e0e0;padding-top:8px">';
  h += '<div style="font-weight:700;color:#8e0000;font-size:13px">抄底第二步 · 反弹回试确认（第 29 课）'
    + (r.preview ? '<span style="font-weight:400;color:#999;font-size:11px"> · 非信号·结构预演</span>' : '') + '</div>';
  h += '<div style="font-size:12px;line-height:1.9;color:#555">';
  h += '<b>' + esc(r.kind) + '</b>：' + (r.buy.date || '—') + ' @' + (r.buy.price === null || r.buy.price === undefined ? '—' : r.buy.price) + '（第 ' + r.buy.pen_idx + ' 笔）';
  /* v1.60.118：背驰类型决定有没有「一买」——盘整背驰不构成第一类买卖点，第 29 课整条链就没有前提 */
  if (r.bp_kind_note) {
    h += '<br><span style="color:#b3261e">前提提示：' + esc(r.bp_kind_note) + '</span>';
  }
  /* v1.60.58：pivot.DD/GG 是中枢真实极值（DD≤ZD≤ZG≤GG），不再随方向变形；「必达边界」单独显示。
     旧版空头分支把「GG 8.56」标在 r.pivot.DD 上——DD 一修成真实最低点，这行就会显示成「GG 3.56」。 */
  h += '<br>最后中枢 ZD ' + r.pivot.ZD + ' / ZG ' + r.pivot.ZG
    + '（GG ' + r.pivot.GG + ' / DD ' + r.pivot.DD + '）';
  if (r.must_reach !== undefined && r.must_reach !== null) {
    h += '<br>' + esc(r.must_reach_label || '必达边界') + ' ' + r.must_reach + '（第 29 课 L2593：反弹一定达到 DD 之上）';
  }
  /* v1.60.151：原文 L2562「回抽到中枢里」没有量化——进入深度必须印出来，擦边单列红字 */
  if (r.reached_depth && r.reached_depth.pct !== null && r.reached_depth.pct !== undefined) {
    var _db = r.reached_depth.band;
    h += '<br>进入中枢深度 <b>' + (r.reached_depth.pct * 100).toFixed(1) + '%</b>（中枢高 '
      + r.reached_depth.pivot_height + '，阈值 ' + (r.reached_depth.threshold * 100) + '%）· '
      + (_db === 'graze' ? '擦边' : (_db === 'solid' ? '站进去' : (_db === 'through' ? '已越界' : '未进入')));
  }
  /* v1.60.152：笔的终点是极值——收盘口径必须并排报出（真实切片 13 例里 3 个擦边例收盘全部不进中枢） */
  if (r.reached_depth_close && r.reached_depth_close.pct !== null && r.reached_depth_close.pct !== undefined) {
    h += '<br>收盘口径深度 <b>' + (r.reached_depth_close.pct * 100).toFixed(1) + '%</b> · '
      + (r.reached_depth_close.band === 'graze' ? '擦边' : (r.reached_depth_close.band === 'solid' ? '站进去'
        : (r.reached_depth_close.band === 'through' ? '已越界' : '收盘没进中枢')));
  }
  if (r.depth_flip) {
    h += '<br><span style="color:#c62828;font-weight:600">两口径分档不同：' + esc(r.reached_depth_close.note)
      + '——深度判据只作强度参考，阶段编号不改</span>';
  }
  if (r.graze) {
    var _sens = (r.reached_depth.sens || []).map(function (x) { return (x.threshold * 100) + '%→' + x.band; }).join(' / ');
    h += '<br><span style="color:#c62828;font-weight:600">擦边：只进入中枢 '
      + (r.reached_depth.pct * 100).toFixed(1) + '%（<' + (r.reached_depth.threshold * 100) + '% 中枢高）——'
      + '按 L2562「重新回抽最后一个中枢里」严格说不算站进去，不给「最弱那种已排除」的结论；'
      + '阈值是工程值（敏感性 ' + _sens + '）</span>';
  }
  /* v1.60.153：深度不是「越深越好」的口号——这只票自己历史上兑现得怎么样，点一下用真实 K 线回放 */
  if (r.reached === 'in_pivot') {
    h += '<br><span style="font-size:11px;color:#555">深度判据在这只票自己的历史上兑现得怎么样？'
      + '<a href="javascript:void(0)" onclick="runDepthForward()" style="color:#1565c0">按真实历史回放（约 1 秒）</a></span>'
      + '<div id="dfBox" style="margin-top:4px"></div>';
  }
  if (r.rebound) {
    h += '<br>反弹第 1 波：' + r.rebound.date + ' 到 ' + r.rebound.edge + (r.rebound.open ? '（延伸中）' : '');
  }
  if (r.retest) {
    h += '<br>第一次回试：' + r.retest.date + ' 到 ' + r.retest.edge + (r.retest.open ? '（进行中）' : '');
  }
  h += '<br><b style="color:' + color + '">阶段 ' + st + ' · ' + esc(r.stage_label) + '</b>'
    + '<span style="color:#888;font-size:11px">（依据：' + esc(r.confirmed_by || "本级别笔（近似）") + '）</span>';
  h += '<br>' + esc(r.action);
  /* v1.60.117：最弱反弹档（只到 DD/GG）不是「不买」，是「一买安全但别耗时间」——两个字段显式印出来 */
  if (r.first_bp_safety === "absolute" || r.exit_urgency === "asap") {
    h += '<br><span style="color:#7a5c00">⚠ 这一档的原文判据是「安全但不值得耗时间」：第一类买点绝对安全（L2506-2509），'
      + '但在资金利用率要求下要「马上退出」（同段）——不是没有买点，而是别把时间耗在最弱反弹上</span>';
  }
  if (r.lower_view && r.lower_view.available) {
    h += '<br><span style="color:#444">次级别回抽：'
      + (r.lower_view.retest_pen ? (r.lower_view.retest_pen.date + ' 到 ' + r.lower_view.retest_pen.edge) : '—')
      + ' · ' + esc(r.lower_view.note) + '</span>';
    /* v1.60.119：覆盖三态要说出来——只覆盖到回试段时，原文那条「反弹中第 1 个次级别走势」判据不评估 */
    if (r.lower_view.coverage === "retest_only") {
      h += '<br><span style="color:#7a5c00">覆盖提示：次级别只覆盖到回试段（未覆盖反弹起点），' +
        '原文「反弹中第 1 个次级别走势是否回抽最后一个中枢」这条判据不评估，只用它判回试</span>';
    }
  }
  /* v1.60.119：次级别根本没覆盖这一波时，必须显式说出「没拿它判」，而不是悄悄退回本级别 */
  if (r.lower_view && r.lower_view.available === false && r.lower_view.reason === "no_coverage") {
    h += '<br><span style="color:#b3261e">次级别未覆盖本次反弹：' + esc(r.lower_view.note) + '</span>';
  }
  /* v1.60.121：本轮根本评估不了的判据，必须自己列出来，不能让人以为「都判过了」 */
  /* v1.60.122：零例分支必须自己说清楚「真实扫描 0 例、能不能构造出来」 */
  /* v1.60.123：参考文档第 8 节赔率框架——R 只与买入价/止损价有关，33% 胜率保本要 RR≈2.03。
     此前页面只给阶段与文案，读者判断「值不值得买」全靠感觉；只在阶段 4（回试站稳）给数字，
     并显式写出「止损取中枢另一端、目标取中枢另一极」这两个工程口径，别让人以为是原文给的止损位。 */
  if (r.odds) {
    if (r.odds.applicable) {
      h += '<br><span style="color:#0b5cad">赔率：买 ' + r.odds.entry + ' · 止损 ' + r.odds.stop + ' · 目标 ' + r.odds.target
        + ' ⇒ R=' + r.odds.risk + '、潜在获利=' + r.odds.reward + '、RR=' + r.odds.rr
        + '、保本胜率 ' + r.odds.breakeven_winrate_pct + '%'
        + (r.odds.meets_33pct ? '（达 33% 胜率保本线）' : '（未达 33% 胜率保本线，按原文不该买）') + '</span>';
    } else {
      h += '<br><span style="color:#7a5c00">赔率：' + esc(r.odds.note) + '</span>';
    }
  }
  /* v1.60.132：赔率不能只报 rr。目标取中枢 GG，rr 会被「目标离得远」撑大；rr 大不等于胜率高。
     把 rr 与 20 根内是否真到过目标绑在一起，并照实写这一批的实测比例。 */
  if (r.odds_lite) {
    var ol = r.odds_lite;
    var olColor = (ol.verdict === "rr_high_but_unreached") ? "#b3261e" : "#0b5cad";
    h += '<br><span style="color:' + olColor + '">赔率（计划级·与路径同源）：买 ' + ol.entry + ' · 止损 ' + ol.stop + ' · 目标 ' + ol.target
      + ' ⇒ rr=' + ol.rr + '，保本需命中 ' + ol.breakeven_hit_pct + '%；20 根内真到过目标：' + (ol.reach_20 ? '是' : '否');
    /* v1.60.138：原文的 33%/60% 是经验胜率，不是本票实测。60% 假设下期望为正 ≠ 这票能赚钱 */
    if (typeof ol.ev_doc === "number") {
      h += '<br><span style="color:#8e0000">期望（按原文 ' + Math.round(ol.assumed_p * 100) + '% 胜率假设）：0.6×rr − 0.4 = '
        + (ol.ev_doc > 0 ? '+' : '') + ol.ev_doc + 'R　<span style="color:#8e0000">这是<b>假设</b>不是实测：本批 42 例 20 根内真到目标仅 4 例（9.5%），按实测胜率算中位期望 −0.64R，34 例里只有 4 例为正</span></span>';
    }
    /* v1.60.139：原文「短线按 5 日衡量风险收益比」——命中必须在 5 日窗口里判，
       20 根（周线 100 日 / 30 分钟 2.5 日）算出来的是另一道题，不能冒充短线胜率 */
    if (ol.win5 && typeof ol.win5.bars === "number") {
      if (ol.win5.coarse) {
        h += '<br><span style="color:#8e0000">5 日窗口命中：<b>不可评</b>——5 日只折算到 ' + ol.win5.bars + ' 根，只有窗口末端一个点，不许读成「5 日内没到」</span>';
      } else {
        h += '<br>5 日窗口命中（原文短线口径）：' + (ol.reach_5 ? '<b>是</b>' : '<b>否</b>')
          + '（5 日 = ' + ol.win5.bars + ' 根，判出「' + ({
            stop_only: '先破止损', target_only: '先到目标', none: '都没碰到', unknown: '数据不足'}[ol.path5_first] || ol.path5_first || '待定') + '」）'
          + '　<span style="color:#8e0000">与本票 20 根判定分开：20 根是中线口径，两者不一致时以 5 日为准说「短线」</span>';
        h += '<br><span style="color:#8e0000">本批实测：5 日内真到目标 <b>3/34</b>（8.82%），20 根内 4/34（11.76%）——差的那 1 例是第 5 根之后才到目标，按原文短线口径不算命中。</span>';
        h += '<br><span style="color:#8e0000">但这两个数都只是<b>点估计</b>：3/34 的 95% 区间是 <b>0 ~ 18.84%</b>，4/34 是 <b>0 ~ 22.55%</b>（Wilson，下界截 0）——两条区间几乎完全重叠，所以「5 日比 20 根差」这句话目前<b>没有统计依据</b>。要把上下界收到 ±3pp 才够判断，需 344 例（8.82%）/ 443 例（11.76%），本批只有 34 例。</span>';
        h += '<br><span style="color:#8e0000">同批配对看：34 例里两个窗口<b>都命中 3 例</b>、<b>只有 20 根命中 1 例</b>、<b>只有 5 日命中 0 例</b>、都没命中 30 例——不和谐对只有 1 对，McNemar 精确双侧 <b>p = 1.0</b>（阈值 0.05），所以两个窗口在这批数据上<b>不可区分</b>；那 2.94pp 的差全部来自 1 例（bjlg_day_2400 2019-01-09）。</span>';
        h += '<br><span style="color:#8e0000">但这个二值表把 <b>30 例「都没命中」压成一格</b>，里面其实是三种结局（先破止损 21、窗口内什么都没发生 8、数据不足 1）。按六档重排：对角一致 <b>29/34 = 85.29%</b>，po = 0.8529、pe = 0.4351、<b>κ = 0.7397</b>、<b>95% 区间 [0.5455, 0.9321]</b>（半宽 0.1933）——下界已经压到 0.61 以下，「实质一致」这句话在样本层面站不住，只能算「高于偶然」；可 5 日判「窗口内什么都没发生」的 8 例里，<b>有 5 例在 20 根里出了结局</b>（1 到目标、1 先破止损、3 转数据不足），说明「5 日没发生」≠「没到」，是窗口太短看不见。另外 κ 被「先破止损 21 例（61.76%）」这类单一类别抬高，报 κ 必须同时给 po 与 pe。</span>';
        h += '<br><span style="color:#8e0000">同一套办法套到「止损执行」那对口径上（碰到就走 对 3 根收盘）：42 例里对角一致 <b>31/42 = 73.81%</b>，po = 0.7381、pe = 0.2925、<b>κ = 0.6298</b>、<b>95% 区间 [0.4346, 0.8019]</b>（半宽 0.1836，种子 20261126、重抽 2000 次）——和窗口对一样，下界到不了 0.61。再按<b>票</b>重抽（8 份数据当 8 个抽样单位）：<b>[0.4262, 0.8052]</b>，半宽 0.1895，比整表还宽一点；聚到标的（<b>只有 3 个单位</b>）：<b>[0.2453, 0.7091]</b>，半宽 0.2319。42 例看着是 42 个样本，<b>独立证据只有 3 个标的</b>（北汽蓝谷 / 工行 / 恒生）——「42」这个数字本身就是虚的。11 例不和谐中 <b>10 例是 3 根收盘更宽松</b>（触碰过但没收盘确认：8 例转数据不足、2 例转「都没碰」），<b>0 例是 3 根收盘更严</b>——说明这两套不是等价标准，只是<b>严格度不同</b>；剩下 <b>1 例是结论反转</b>（bjlg_day_long 阶段 2：碰到就走判先破止损、3 根收盘判先到目标），这种必须两行并排看。再试<b>扩标的</b>（补 AAPL 日线 3 例、AAPL 月线 1 例、腾讯月线 2 例）：48 例、4 个标的，但 bjlg 仍占 <b>64.58%</b>，按 Kish 公式（1/Σshare²）算出的<b>有效独立单位只有 2.12 个</b>——比 3 个标的时的 <b>1.66 个</b>多不了多少。同期按文件的半宽从 0.1895 收到 <b>0.1671</b>（8→11 份数据，有效 5.88→7.34），按标的的半宽反而从 0.2319 涨到 <b>0.2371</b>。<b>「聚类个数」是误导指标</b>：加一个只有个位数例的新标的，个数 +1、有效单位几乎不动，区间该宽还是宽。所以判词只能写「有效单位 1.66 个」，不能写「3 个标的」。那同一票的相邻窗口是不是更相似？把「两口径是否一致」当 0/1 指标、按票做一元随机效应方差分析：<b>ρ = −0.0184</b>（按文件 −0.0832），是<b>负</b>的——同票内的例比随机更分散，不是更抱团。所以设计效应 deff 落在 1 以下，但<b>负相关不能用来说样本变多了</b>：deff 截断到 1，42 例就还是 42 例。另一面更能说明问题：把「先到目标」当指标，42 例里 <b>0 例</b>命中——零方差，ρ 根本算不出来，只能标「不可估」，不能写「相关性为 0」。那<b>负 ρ 会不会是 step=10 切片重叠造出来的伪结构</b>？按切片距离分箱算同一票内两两配对的相关：0~30 根（重叠最多）<b>26 对、r = +0.1777</b>，95% 区间 <b>[−0.2252, 0.5286]</b>——跨 0，且对数不够；31~99 根 36 对 r = −0.1236 区间 [−0.4345, 0.2136]；100~199 根 48 对 r = +0.0395 区间 [−0.2474, 0.3201]；<b>≥200 根 400 对 r = −0.0043 区间 [−0.1023, 0.0938]</b>。<b>四个箱子全部跨 0</b>，重叠最密的那箱也证明不了「重叠造相似」。所以 −0.0184 不是伪影：就是「同票不比跨票更一致」，远距 400 对那 0.004 的偏差才是这个数的真身。</span>';
      }
    }
    if (ol.verdict === "target_beyond_doc") {
      h += '　<b>目标越界：距回试边 ' + ol.target_dist_pct + '%，超过原文「成功 +10%~20%」的 20% 上限——rr 再大也不能当赔率。</b>';
    } else if (ol.verdict === "rr_high_but_unreached") {
      h += '　<b>rr 高但没到过目标——rr 大只说明目标定得远，不能当优势。</b>';
    } else if (ol.verdict === "below_gate") {
      h += '　rr 未达 60% 正收益门槛（rr≥0.667），按第 8 节口径不该做。';
    } else {
      h += '　rr 过门槛且真到过目标。';
    }
    h += '</span>';
    if (ol.cross_d) {
      var cn2 = { hit: "到过", miss: "明确没到", unknown: "判不出" };
      h += '<br><span style="color:#4a148c">按「20 个交易日」折算（' + (ol.win20 ? ol.win20.bars : 0) + ' 根）：结构 '
        + (cn2[ol.cross_d.struct_state] || ol.cross_d.struct_state) + ' · 原文 '
        + (cn2[ol.cross_d.pct_state] || ol.cross_d.pct_state)
        + '　<span style="color:#8e0000">日线两行相同（20 根正好 20 日）；周线/分钟级差异来自「日 ≠ 根」</span></span>';
    }
    if (ol.cross) {
      var cn = { hit: "到过", miss: "明确没到", unknown: "判不出（数据不够，不是没到）" };
      h += '<br><span style="color:#4a148c">可达性三态（本票）：结构口径 ' + (cn[ol.cross.struct_state] || ol.cross.struct_state)
        + ' · 原文口径 ' + (cn[ol.cross.pct_state] || ol.cross.pct_state) + '</span>';
    }
    if (ol.pct_caliber) {
      var pc = ol.pct_caliber;
      h += '<br><span style="color:#0b5cad">同帧按原文口径（失败 −5%、成功 +15%、rr=3）：止损 ' + pc.stop + ' · 目标 ' + pc.target
        + ' ⇒ 20 根内先到目标：' + (pc.reach_20 ? '是' : '否') + '（' + esc(pc.first || '无法判定') + '）</span>';
    }
    h += '<br><span style="color:#7a5c00">本批 34 例（有赔率）实测：目标越界 21 例 —— 结构口径 到过 0 / 明确没到 18 / 判不出 3；原文口径（+15%）到过 9 / 明确没到 2 / 判不出 10，可判定的 11 例里 9 例到过（81.8%）。'
      + '目标界内 13 例 —— 结构口径 到过 4 / 明确没到 9；原文口径 到过 2 / 明确没到 5 / 判不出 6，可判定 7 例里 2 例（28.6%）。'
      + '同一帧两套目标，近的那个更容易到：可达性由目标距离决定，不是行情好坏；判不出的那 19 例不许算成「没到」。</span>';
  }
  /* v1.60.128：参考文档第 8 节末条——止损执行必须区分「碰到就走」与「有效跌破再看 3 根收盘」，
     二者不可混用。此前页面只有止损价、没有执行口径，读者会默认挑对自己有利的那条。 */
  if (r.odds && r.odds.stop_exec) {
    var se = r.odds.stop_exec;
    var seColor = se.differ ? "#b3261e" : "#0b5cad";
    var seTxt = '<br><span style="color:' + seColor + '">止损执行（本页口径：碰到就走，止损价即成交价）：';
    if (!se.touch) {
      seTxt += '截至当前数据，价格还没碰到 ' + se.stop + '，止损尚未被执行；3 根收盘口径同样未触发。';
    } else if (!se.close3) {
      seTxt += '已于 ' + esc(se.touch.date) + ' 碰到 ' + se.touch.price + ' 并离场；按「3 根收盘有效跌破」这条规则则至今不必离场'
        + '（影线碰到不算）。两条口径在同一段行情里给出完全不同的结论，混用会把风控口径当成挑数字的工具。';
    } else if (!se.differ) {
      seTxt += '两口径落在同一根 K 线上（' + esc(se.touch.date) + '），这次恰好没有差别，但规则本身仍是两套。';
    } else {
      seTxt += '碰到就走：' + esc(se.touch.date) + ' @ ' + se.touch.price + '；3 根收盘有效跌破：' + esc(se.close3.date) + ' @ ' + se.close3.price
        + '，晚 ' + se.gap_bars + ' 根、多亏 ' + Math.abs(se.gap_price_pct) + '%';
      if (typeof se.r_extra_pct === "number") {
        seTxt += '——按本页 R=' + r.odds.risk + ' 折算，等于把 R 多吃掉 ' + se.r_extra_pct + '%';
      }
      seTxt += '。同一止损价、两套规则，RR 会跟着变：本页所有数字只按碰到就走算，别拿另一套口径来质疑或美化它。';
    }
    seTxt += '</span>';
    h += seTxt;
  }
  /* v1.60.129：讲义要求用 5 日 / 20 日衡量收益，此前 odds 的 note 自认「不做折算」。本版按建仓后第 5/20 根收盘算，
     并把口径不匹配的地方说清：分钟/周线上只是同一把尺子的近似，不是自然日。 */
  var hzSrc = r.horizon20 || (r.odds && r.odds.horizon);
  if (hzSrc) {
    var hz = hzSrc;
    function hzTxt(o) {
      if (!o) return '未算';
      if (!o.available) return '数据不足（看不到建仓后第 ' + o.bars + ' 根）';
      return '第 ' + o.bars + ' 根（' + esc(o.date) + '）' + (o.ret_pct > 0 ? '+' : '') + o.ret_pct + '%'
        + (typeof o.r_multiple === "number" ? '（' + (o.r_multiple > 0 ? '+' : '') + o.r_multiple + 'R）' : '');
    }
    h += '<br><span style="color:#455a64">持有期：5 根 ' + hzTxt(hz.h5) + ' ｜ 20 根 ' + hzTxt(hz.h20)
      + '　<span style="color:#8e0000">口径：' + esc(hz.basis) + '——日线上≈交易日，分钟/周线上只是近似，别当自然日读</span></span>';
    if (r.horizonD) {
      var hd = r.horizonD;
      h += '<br><span style="color:#4a148c">按「20 个交易日」折算（' + (r.win20 ? r.win20.bars : 0) + ' 根，本级别每日 '
        + (r.win20 ? r.win20.per_day : 0) + ' 根）：5 日 ' + hzTxt(hd.h5) + ' ｜ 20 日 ' + hzTxt(hd.h20)
        + '　<span style="color:#8e0000">参考文档写的是「日」，上面那行是「根」——周线上 20 根 = 100 日，30 分钟上 20 根 = 2.5 日</span></span>';
    }
  }
  /* v1.60.137：5 日窗口够不够细，必须自己报——周线上 5 日只有 1 根，数值等价但过程看不见 */
  if (r.win5) {
    var w5 = r.win5;
    h += '<br><span style="color:#00695c">5 日窗口粒度：' + w5.bars + ' 根'
      + (w5.per_day >= 1
        ? '（' + w5.per_day + ' 根/日）'
        : '（1 根 = ' + (w5.per_day > 0 ? (Math.round(10000 / w5.per_day) / 10000) : '?') + ' 交易日）')
      + (w5.coarse
        ? '　<span style="color:#8e0000">粒度过粗：5 日内只有 ' + w5.bars + ' 根，只能取到窗口末端一个收盘点，窗口内的路径与中途止损不可评——不许读成「5 日内怎么走」</span>'
        : '　<span style="color:#777">逐根可看</span>')
      + '</span>';
  }
  /* v1.60.130/131：收盘口径与路径口径可以相反，而且路径还分止损执行口径——
     「碰到就走」与「连续 3 根收盘破位」在同一批 42 例里给出 27 例 vs 16 例先破止损，11 例结论不同。
     两套都必须印，不许只挑一个好看的。 */
  if (r.path20 || r.path20c3) {
    function pathTxt(o, modeLabel) {
      if (!o) return '未算';
      var t = modeLabel + '：';
      var W = (o.window ? o.window + ' 根' : '20 根');
      if (o.first === 'stop_only') {
        t += W + '内先破止损 ' + o.stop + '（按 ' + (o.stop_fill === null ? o.stop : o.stop_fill) + ' 出局），第 ' + o.bars_to_stop + ' 根（' + esc(o.stop_date) + '）';
      } else if (o.first === 'target_only') {
        t += W + '内先到目标 ' + o.target + '，第 ' + o.bars_to_target + ' 根（' + esc(o.target_date) + '）';
      } else if (o.first === 'stop_first') {
        t += '第 ' + o.bars_to_stop + ' 根先破止损（' + esc(o.stop_date) + '），目标在更后面';
      } else if (o.first === 'target_first') {
        t += '第 ' + o.bars_to_target + ' 根先到目标（' + esc(o.target_date) + '），止损没被碰到';
      } else if (o.first === 'none') {
        t += W + '内既没到目标 ' + o.target + '、也没破止损 ' + o.stop + '（原样持有中）';
      } else {
        t += '数据只够 ' + o.bars_seen + ' 根（不足 ' + o.window + ' 根）——没碰到不等于不会碰到，不下结论';
      }
      return t;
    }
    h += '<br><span style="color:#455a64">路径（止损 ' + r.path20.stop + ' / 目标 ' + r.path20.target + '）：'
      + esc(pathTxt(r.path20, '碰到就走')) + '<br>'
      + esc(pathTxt(r.path20c3, '3 根收盘破位'))
      + '　<span style="color:#8e0000">口径：两套止损执行规则，结论不同是常态，别拿一套去否定另一套；目标一律按触碰即到</span></span>';
    /* v1.60.143：两口径结论关系单列——反转（一套判止损、一套判到目标）必须红字顶出来 */
    if (r.path_rel && r.path_rel.relation) {
      var pr = r.path_rel;
      var relTxt = pr.relation === 'same' ? '两口径同档，结论一致'
        : pr.relation === 'c3_looser' ? '3 根收盘更宽松（触碰过但未收盘确认，止损不成立）'
        : pr.relation === 'c3_stricter' ? '3 根收盘更严（触碰口径没破、收盘口径却确认破位）'
        : pr.relation === 'reversed' ? '结论反转：一套判止损出局、另一套判先到目标'
        : pr.relation === 'shifted' ? '两口径都没判止损，只是停手/数据状态不同'
        : '一侧缺档，无法比较';
      /* v1.60.316：这里原来直接印枚举（stop_only / target_only / unknown），改成中文判词 */
      var _pc = { stop_only: '先破止损', target_only: '先到目标', stop_first: '先破止损', target_first: '先到目标',
        none: '都没碰到', unknown: '数据不足', pending: '待定' };
      var _pcTxt = function(v){ var k = String(v || ''); return _pc[k] || (k ? k : '—'); };
      h += '<br><span style="color:' + (pr.relation === 'reversed' ? '#8e0000' : '#455a64') + '">止损两口径关系：'
        + esc(_pcTxt(pr.touch)) + ' 对 ' + esc(_pcTxt(pr.close3)) + ' → <b>' + esc(relTxt) + '</b>'
        + (pr.relation === 'reversed' ? '　不许择一当结论，两行都要看' : '') + '</span>';
    }
    if (!r.path20d && r.win20 && r.win20.bars === 20) {
      h += '<br><span style="color:#777">本级别每日 1 根 ⇒ 20 根正好 20 个交易日，折算结果与上一行相同（相同是碰巧，不是口径对）</span>';
    }
    if (r.unit_audit) {
      var ua = r.unit_audit;
      h += '<br><span style="color:#37474f">单位自证：数据自数 ' + ua.per_day + ' 根/日（' + esc(ua.basis || '') + '）'
        + (ua.granularity ? '，级别判定「' + esc(ua.granularity) + '」' : '')
        + (ua.stability_basis === '间隔落带率' && ua.in_band_ratio !== null && ua.in_band_ratio !== undefined && ua.band
            ? '，间隔落带率 ' + (Math.round(ua.in_band_ratio * 1000) / 10) + '%（合理带 ' + ua.band[0] + '~' + ua.band[1] + ' 日）'
            : (ua.top_ratio !== null && ua.top_ratio !== undefined ? '，众数占 ' + (Math.round(ua.top_ratio * 1000) / 10) + '%' : ''))
        + (ua.tag_per_day !== null ? '；标签「' + esc(ua.label || '') + '」应为 ' + ua.tag_per_day + ' 根/日' : '')
        + '</span>';
      if (!ua.reliable) {
        h += '<br><span style="color:#8e0000">单位不可信：' + esc(ua.conflict || '') + ' ⇒ 折算窗口（20 日/5 日）本轮不给结论，宁可空着也不按错单位算</span>';
      }
    }
    if (r.win20 && r.win20.coarse) {
      h += '<br><span style="color:#8e0000">20 日在本级别只有 ' + r.win20.bars + ' 根（' + esc(r.win20.basis || '')
        + '）⇒ 连 3 根都不到，折算路径与持有期本轮不给结论（v1.60.149：5 日早有粒度门，20 日此前一直裸跑）</span>';
    }
    if (r.path20d) {
      h += '<br><span style="color:#4a148c">路径按「20 个交易日」折算（' + r.win20.bars + ' 根）：' + esc(pathTxt(r.path20d, '碰到就走'))
        + '　<span style="color:#8e0000">上一行是 20 根（周线=100 日 / 30 分钟=2.5 日），这一行才是原文说的 20 日</span></span>';
    }
  }
  if (r.zero_scan && r.zero_scan.length) {
    h += '<br><span style="color:#999">零例分支登记（' + r.zero_scan.length + ' 条）：'
      + r.zero_scan.map(function(z){ return esc(z.item) + '［' + esc(z.status) + ' · ' + esc(z.evidence) + '］'; }).join('；') + '</span>';
  }
  if (r.unreachable && r.unreachable.length) {
    h += '<br><span style="color:#777">本轮不可评估的判据（' + r.unreachable.length + ' 条）：'
      + r.unreachable.map(function(u){ return esc(u.item) + '［' + esc(u.evidence) + '］'; }).join('；') + '</span>';
  }
  if (r.conflict) {
    h += '<br><span style="color:#b3261e">⚠ 冲突：' + esc(r.conflict_note) + '</span>';
  }
  if (r.lower_check) h += '<br><span style="color:#666">次级别佐证（' + esc(r.lower_check.level) + '）：' + esc(r.lower_check.note) + '</span>';
  /* v1.60.108：把「软条件被硬化」写在页面上。原文 L2593 用的是「最好是突破该中枢的」，
     引擎却要求必须突破才给买点；「回试后能站稳」才是原文的硬条件。 */
  /* v1.60.109：单向降级档必须写清原文依据——L2566 给的是「级别扩展」，不是「作废」 */
  if (r.downgrade_reason === "lower_break") {
    h += '<br><span style="color:#7a5c00">⚠ 本档不是原文的「结构作废」：' + esc(r.source_note)
      + '。次级别破位只说明本级别的「突破+回试」还没走出来，档位作用是不买、继续观察</span>';
  }
  if (r.soft_gate_hardened === true) {
    h += '<br><span style="color:#7a5c00">⚠ ' + esc(r.soft_gate_note)
      + '。实测（6 数据集、前视 20 根）：「回到中枢但未突破」25 例 +0.56% / 上涨 68%；'
      + '「已突破、回试还没跌回中枢」9 例 −8.37% / 上涨 0%；「已突破、回试又跌回中枢」19 例 +3.37% / 上涨 42%'
      + ' —— 突破档样本不足 30 例，<b>未据此软化判据</b>，只公示硬化</span>';
  }
  h += '<br><span style="color:#999;font-size:11px">' + esc(r.approximation) + '</span>';
  h += '</div></div>';
  return h;
}

function dataBasisBlock(d){
  const b = d && d.data_basis;
  if (!b) return '';
  const bad = b.suspicious === true;
  const col = bad ? '#a1281c' : '#5f6368';
  const ohlcBad = !!(b.ohlc && b.ohlc.ok === false);
  let h = '<div style="margin-top:10px;padding:8px 10px;border-left:3px solid ' + col + ';background:#fafafa">';
  h += '<div style="font-size:12px;color:#333"><b>数据口径</b>：' + b.bars + ' 根 ' + esc(b.from) + ' ~ ' + esc(b.to)
    + '；相邻变动 &gt;2% 的 <b>' + b.gap_n + '</b> 处；接缝级疑点 <b>' + b.jump_n + '</b> 处</div>';
  if (b.ohlc) {
    h += '<div style="font-size:11px;color:' + (ohlcBad ? '#a1281c' : '#5f6368') + ';line-height:1.7">'
      + (ohlcBad ? '<b>开高低收列序可疑：</b>' : '开高低收校验：') + esc(b.ohlc.note)
      + (ohlcBad ? '　— 分型/笔/中枢全靠最高价/最低价，这一段的结构结论不可当证据' : '') + '</div>';
  }
  if (b.gaps_top && b.gaps_top.length) {
    const arr = b.gaps_top.slice(0, 3).map(g => esc(g.date) + ' ' + (g.pct > 0 ? '+' : '') + g.pct + '%'
      + (g.ratio ? '（' + g.ratio + ' 倍常态）' : '')).join('、');
    h += '<div style="font-size:11px;color:' + col + ';line-height:1.7">最大几处：' + arr + '</div>';
  }
  h += '<div style="font-size:11px;color:' + col + ';line-height:1.7">'
    + (b.reliability === 'low'
      ? '分钟级基础波动小（中位 ' + b.median_abs_chg_pct + '%），单序列<b>判不了接缝</b>：疑点仅供参考，跨源必须用两源重叠比价。'
      : '日线级中位变动 ' + b.median_abs_chg_pct + '%，接缝级疑点已列入上表；真实行情也可能达到这个幅度，但混源拼接的接缝一定在这里。')
    + '</div>';
  h += '</div>';
  return h;
}

function lowerWindowBlock(d){
  const w = d && d.lower_window;
  if (!w) return '';
  const col = (w.coverage_pct !== null && w.coverage_pct < 50) ? '#7a5c00' : '#5f6368';
  let h = '<div style="margin-top:10px;padding:8px 10px;border-left:3px solid ' + col + ';background:#fafafa">';
  h += '<div style="font-size:12px;color:#333"><b>次级别数据窗口</b>：' + esc(w.level || '—')
    + ' ' + esc(w.from) + ' ~ ' + esc(w.to) + (w.bars ? ('（' + w.bars + ' 根）') : '') + '</div>';
  h += '<div style="font-size:11px;color:' + col + ';line-height:1.7;margin-top:4px">本级别（'
    + esc(w.upper_level || '—') + '）' + w.upper_bars + ' 根中，' + w.upper_in_window + ' 根落在该窗口'
    + (w.coverage_pct === null ? '' : ('（<b>' + w.coverage_pct + '%</b>）'))
    + '。窗口外的时点拿不到次级别，只能退回本级别笔近似或直接 <code>no_lower</code>——这是数据窗口，不是判据缺失。'
    + (w.cands_total ? ('<br>本轮候选 <b>' + w.cands_total + '</b> 条：窗口内 <b style="color:#0b6b38">' + (w.cands_in_window || 0)
        + '</b> 条可逐级验证；窗口外 <b style="color:#8a6d00">' + (w.cands_out_window || 0)
        + '</b> 条标「超窗未验证·次级别数据不足」，与「已验证未通过」分开计') : '') + '</div>';
  h += '</div>';
  return h;
}

function oversoldBlock(d){
  const o = d && d.oversold;
  if (!o) return '';
  /* v1.60.110：原文这一条是「幅度最大的」——相对排序，没有绝对阈值；
     引擎的 10%/20% 是工程值，单标的也给不出「最大」这个判断。 */
  let thNote = '';
  if (o.threshold_kind === 'engineering') {
    thNote = '<br><span style="color:#7a5c00">⚠ ' + esc(o.threshold_source || '') + '。' + esc(o.rank_note || '') + '</span>';
  }
  const color = o.level === 'strong' ? '#b3261e' : (o.level === 'medium' ? '#8e0000' : (o.level === 'light' ? '#7a5c00' : '#5f6368'));
  let h = '<div style="margin-top:10px;border-top:1px dashed #e0e0e0;padding-top:8px">';
  h += '<div style="font-weight:700;color:#8e0000;font-size:13px">超跌度 · 第 29 课抄底口径</div>';
  h += '<div style="font-size:12px;line-height:1.9;color:#555">';
  h += thNote;
  h += '<b style="color:' + color + '">' + esc(o.label) + '</b>';
  if (o.dd_gap_pct !== null && o.dd_gap_pct !== undefined) {
    h += ' · 现价 ' + o.price + ' 距最后中枢 DD ' + o.last_pivot.DD + ' 为 ' + Math.abs(o.dd_gap_pct) + '%'
      + (o.dd_gap_pct > 0 ? '（在 DD 下方）' : '（在 DD 上方）');
  }
  h += '<br>定理保证反弹至少到 DD ' + o.rebound_at_least + '；要回到中枢内须过 ZD ' + o.rebound_back_zd + '，过不了按原文「基本不考虑」';
  h += '<br><span style="color:#999">' + esc(o.note) + '</span></div></div>';
  return h;
}

function aftermathBlock(a){
  if (!a) return '';
  const KIND = {
    0: ['#b3261e', '未触及中枢边界（原文判矛盾）'],
    1: ['#8e0000', '① 最后中枢级别扩展（最弱反弹）'],
    2: ['#7a5c00', '② 该级别更大级别的盘整'],
    3: ['#1b5e20', '③ 该级别以上级别的反趋势']
  };
  const k = (a.kind === null || a.kind === undefined) ? ['#5f6368', '待定'] : KIND[a.kind];
  let h = '<div style="margin-top:10px;border-top:1px dashed #e0e0e0;padding-top:8px">';
  h += '<div style="font-weight:700;color:#8e0000;font-size:13px">背驰后演化 · 第 29 课 背驰-转折定理';
  if (a.preview) h += '<span style="color:#b3261e">（结构预演：本级别无成立背驰，仅按最近力度衰减候选演练，不构成信号）</span>';
  h += '</div>';
  h += '<div style="font-size:12px;line-height:1.9;color:#555">';
  h += '<b style="color:' + k[0] + '">' + esc(a.kind_label || k[1]) + '</b><br>';
  if (a.pivot) h += '最后中枢 ' + a.pivot.ZD + '~' + a.pivot.ZG
    + ((a.pivot.GG !== undefined && a.pivot.GG !== null) ? '（GG ' + a.pivot.GG + ' / DD ' + a.pivot.DD + '）' : '')
    + ' · 背驰点 ' + esc(String(a.divergence_date || '—')) + '<br>';
  if (a.reach_price !== null && a.reach_price !== undefined) {
    h += '第一波反向极值 ' + a.reach_price + '（' + esc(String(a.reach_date || '—')) + '） · 三' + (a.dir === 'up' ? '卖' : '买') + '：' + esc(a.three_point || '未判定') + '<br>';
  }
  /* v1.60.35 第 29 课判别级别：原文要的是「前趋势最后中枢级别的次级别走势」，不是本级别一笔。
     降级时必须写在页面里，否则读者会以为已经按原文判别过。 */
  if (a.judge_level) {
    const ok = a.judge_source === '次级别';
    h += '<b style="color:' + (ok ? '#1b5e20' : '#b3261e') + '">判别级别：' + esc(a.judge_level) + '</b>';
    if (!ok && a.rev_local) {
      h += '<span style="color:#888">（本级别一笔实际到 ' + a.rev_local.high + '/' + a.rev_local.low + ' @ ' + esc(String(a.rev_local.date || '—')) + '，级别不同、幅度差得远，仅供对照）</span>';
    }
    h += '<br>';
  }
  if (a.evidence && a.evidence.length) h += a.evidence.map(function (x) { return '· ' + esc(x); }).join('<br>') + '<br>';
  if (a.level_gate) {
    const g = a.level_gate;
    /* v1.60.56：级别门不再只管②——①/③都带级别限定词，标题随演化类别走；ok===null 是「待确认」，不能渲染成「不通过」 */
    const gateName = (a.kind === 1 ? '①' : (a.kind === 3 ? '③' : '②')) + '的级别门';
    if (g.applicable) {
      const verdict = (g.ok === true) ? '通过' : ((g.ok === false) ? '不通过' : '待确认');
      const gcol = (g.ok === true) ? '#1b5e20' : ((g.ok === false) ? '#b3261e' : '#7a5c00');
      h += '<b style="color:' + gcol + '">' + gateName + '：' + verdict + '</b> · ' + esc(g.note) + '<br>';
    } else {
      h += '<span style="color:#888">' + gateName + '：不适用 · ' + esc(g.note || '') + '</span><br>';
    }
  }
  if (a.action) h += '<span style="color:#1a73e8">操作：' + esc(a.action) + '</span>';
  /* v1.60.122：kind=0 / kind=3 在真实扫描里 0 例，必须登记且标明是否构造得出 */
  if (a.zero_scan && a.zero_scan.length) {
    h += '<div style="font-size:11px;color:#999;line-height:1.8">零例分支登记（' + a.zero_scan.length + ' 条）：'
      + a.zero_scan.map(function(z){ return esc(z.item) + '［' + esc(z.status) + ' · ' + esc(z.evidence) + '］'; }).join('；') + '</div>';
  }
  h += '</div></div>';
  if (a.zero_scan && a.zero_scan.length) {
    h += '<div style="font-size:11px;color:#999;line-height:1.8">零例分支登记（' + a.zero_scan.length + ' 条）：'
      + a.zero_scan.map(function(z){ return esc(z.item) + '［' + esc(z.status) + ' · ' + esc(z.evidence) + '］'; }).join('；') + '</div>';
  }
  return h;
}

function advBlock(d, lvName){
  const a = d.advanced_marks || {};
  let h = '<h2>级别联立标记' + (lvName ? '（' + esc(lvName) + '）' : '') + '</h2><div class="d" style="font-size:12px;line-height:1.9;color:#555">';
  h += '买点定律：' + esc(a.law_cross_check || "—") + '<br>';
  h += '小转大：' + esc(a.small_to_big || "—") + '<br>';
  h += '反复背离：' + esc(a.repeated_divergence || "—") + '</div>';
  return h;
}

function courseCard(d, lv){
  if (!d || !d.course_marks || !d.course_marks.terminal_3bars) return '';
  return '<h2>课程判据' + (lv ? ' · ' + esc(lv) : '') + '（都业华第06课 / 控盘猫02·04）</h2>'
    + courseCardBody(d) + COURSE_NOTE;
}

function bpFocusCardHtml(d, klines, meta){
  var f = window.__bpFocus;
  if (!f || !f.code || !meta || !meta.code) return "";
  try { if (normalizeSymbol(meta.code) !== normalizeSymbol(f.code)) return ""; } catch (e) { return ""; }
  var hits = f.hits && f.hits.length ? f.hits : [];
  var lv = f.period || (meta && meta.level) || "日线";
  var ok = 0, checked = 0, rows = "";
  var nn = null;
  try { nn = niuniuCore(klines, (d && d.pens) || [], { window: Math.max(10, f.win || 10) }); } catch (e) {}
  hits.forEach(function(h){
    var label = h.label || BP_TYPE_LABEL[h.key] || h.key;
    var txt = label + " · " + h.age + "根前" + (isFinite(h.price) ? " · " + Number(h.price).toFixed(2) : "") +
      (h.date ? " · " + String(h.date).slice(0,10) : "");
    var still = false;
    checked++;
    if (nn && nn.ok && h.key && nn.buy[h.key]) {
      var list = nn.buy[h.key].hist || [];
      still = list.some(function(x){
        var sameDate = h.date && String(x.date || "").slice(0,10) === String(h.date).slice(0,10);
        var samePrice = isFinite(h.price) && isFinite(x.price) && Math.abs(Number(x.price) - Number(h.price)) < 0.0001;
        return (sameDate && samePrice) || (!h.date && Number(x.age) === Number(h.age) && samePrice);
      });
      if (!still && nn.buy[h.key].hit && Number(nn.buy[h.key].age) === Number(h.age) &&
          (!isFinite(h.price) || Math.abs(Number(nn.buy[h.key].price) - Number(h.price)) < 0.0001)) still = true;
    }
    if (still) ok++;
    rows += '<div style="margin-top:3px">' + esc(txt) +
      ' <b style="color:' + (still ? "#137333" : "#b26a00") + '">' + (still ? "同口径仍在窗口内" : "本次重算未再命中") + '</b></div>';
  });
  var status = checked
    ? (ok === checked ? "同口径复核通过：" + ok + "/" + checked + " 个选股命中点在本次分析中仍成立。"
      : (ok ? "同口径复核：" + ok + "/" + checked + " 个命中点仍成立，其余已被新 K 线或结构重算推出窗口。"
            : "同口径复核：本次重算没有再命中选股页的点，选股页是扫描时快照，以本次分析为准。"))
    : "选股页没有带回具体命中点，只锁定周期与根数。";
  return '<div class="card op-card" id="bpFocusCard" style="border-left:3px solid #8e0000">' +
    '<h2>选股联动复核</h2>' +
    '<div class="op-kicker">' + esc(lv) + ' 单级别 · 与选股同口径</div>' +
    '<div class="op-line">选股按 <b>' + esc(lv) + '</b> 命中：' + (rows || '未记录命中点') + '</div>' +
    '<div class="op-route" style="margin-top:6px;color:' + (checked && ok === checked ? "#137333" : "#b26a00") + '">' +
      esc(status) + '</div>' +
    '<div class="op-meta">本次进入分析页时自动配级别已暂停，避免日线一买被 30 分钟结论盖住；需要多级别确认，可在上方重新开启“自动配级别”。</div></div>';
}

function canonCard(d){
  var c = (d && d.canon_supp) || null;
  if (!c) return "";
  var lib = (typeof CANON_SUPPLEMENT !== "undefined" && CANON_SUPPLEMENT) ? CANON_SUPPLEMENT : [];
  var esc = function(x){ return String(x == null ? "" : x).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;"); };
  var row = function(k, v, note){
    return '<div style="display:flex;gap:8px;padding:5px 0;border-bottom:1px dashed #eee">'
      + '<div style="flex:0 0 34%;font-size:12px;color:#5f6368">' + esc(k) + '</div>'
      + '<div style="flex:1 1 auto;font-size:12px;color:#202124"><b>' + esc(v) + '</b>'
      + (note ? '<span style="display:block;color:#80868b;font-size:11px;margin-top:2px">' + esc(note) + '</span>' : '')
      + '</div></div>';
  };
  var h = '<h2>教材补遗 · 原文未定义口径</h2>';
  h += '<div style="font-size:11px;color:#5f6368;line-height:1.6;margin-bottom:6px">'
    + '来源：《缠论解析：缠中说禅技术理论图解》（江南小隐，中国宇航出版社 2012）、《阿娇版缠论108课》、《缠中说禅炒股108课·土匪图文注解版》、chanluns.com 缠论课程（第10-32课）与顶级实战栏目。'
    + '只补原文没给的口径，不替换原文判据；算不出来的条目只登记，不冒充结论。</div>';

  h += '<div style="font-size:12px;font-weight:700;margin:8px 0 2px;color:#8e0000">K线包含处理（S01/S02）</div>';
  h += row("包含方向", "向上 " + c.incl.up_n + " 次 · 向下 " + c.incl.down_n + " 次",
    "合并 " + c.incl.merged_n + " 次，原始 " + c.incl.bars_in + " 根 → 合并后 " + c.incl.bars_out + " 根，配平 " + (c.incl.balanced ? "通过" : "不通过"));
  h += row("取法", "向上包含取高高、低高；向下包含取低高、低低", c.incl.note);

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">笔（S05-S11）</div>';
  var pc = c.pen_caliber || {};
  h += row("新笔 / 旧笔", "旧笔 " + pc.old_n + " 笔 · 新笔 " + (pc.new_n == null ? "算不出" : pc.new_n + " 笔") + "（差 " + (pc.diff == null ? "-" : pc.diff) + "）",
    pc.new_rule + (pc.monotonic_note ? "；" + pc.monotonic_note : ""));
  var pm = c.pen_mode || {};
  h += row("笔的当下模式", pm.code ? (pm.code + " · " + pm.state) : "无", "第一位方向（1=顶/-1=底），第二位是否已成笔（1=已成笔，0=分型待定）；图解 p.36-37");
  var pg = c.pen_gap || {};
  h += row("缺口", "跳空 " + pg.gap_n + " 处（上 " + pg.up_n + " / 下 " + pg.down_n + "）· 落在笔交界 " + pg.boundary_n + " 处 · 跨越前笔起点 " + pg.cross_start_n + " 处", pg.note);

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">线段（S14-S17）</div>';
  var sc = c.seg_case || {};
  h += row("终结情况", "第一种（无缺口）" + sc.case1_n + " 段 · 第二种（有缺口→反向确认）" + sc.case2_n + " 段 · T6 兜底 " + sc.t6_n + " 段 · 其他 " + sc.other_n + " 段（共 " + sc.total + " 段）", sc.note);

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">中枢三态（S19-S21/S29）</div>';
  var pv = c.pivot_mode || {};
  h += row("延续 / 扩张 / 新生", "延续 " + pv.yanxu_n + " 座 · 扩张 " + pv.kuozhang_n + " 座 · 新生（相邻不重叠）" + pv.xinsheng_n + " 对", pv.note);

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">走势类型（S22-S26）</div>';
  var tr = c.trend || {};
  h += row("走势类型", tr.state + " · " + (tr.done ? "已完成（三段门槛与中枢均满足）" : "未完成"),
    (tr.basis || []).join("；"));

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">动力（S34/S37）</div>';
  var zp = c.zero_pull || {};
  h += row("黄白线零轴回拉", zp.available ? (zp.zero_pull ? "是（回抽低点 |DIF| " + zp.dif_at_pull + "，占窗口峰值 " + (zp.ratio * 100).toFixed(1) + "%）" : "否（回抽低点 |DIF| 占窗口峰值 " + (zp.ratio * 100).toFixed(1) + "%，未回拉）") : "无背驰记录",
    zp.note);

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">操作（S39/S28）</div>';
  var fl = c.fanglang || {};
  h += row("防狼术", fl.state + "（DIF " + fl.dif + " / DEA " + fl.dea + "）",
    (fl.block_long ? "空头主导：多头候选只标注不升级。" : (fl.block_short ? "多头主导：不看空。" : "零轴分歧：不过滤，按结构判定。")) + fl.note);
  var bs = c.bs || {};
  h += row("三类买卖点审计", (bs.n || 0) + " 条候选 · 三买越界 " + (bs.third_above_bad || 0) + " · 三卖越界 " + (bs.third_below_bad || 0) + " · 一买二买重合 " + (bs.one_two_overlap || 0) + " · 二买三买重合 " + (bs.best_v || 0) + " · 一买三买重合 " + (bs.one_three_overlap || 0), bs.note);

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">特征序列（S53-S56）</div>';
  var sf = c.seg_feature || {};
  h += row("特征元素", "原始 " + (sf.feat_n || 0) + " 个 · 段内包含 " + (sf.contained_n || 0) + " 处 · 合并后 " + (sf.merged_n || 0) + " 个", sf.note);
  h += row("缺口保留", "有缺口终结 " + (sf.gap_seg_n || 0) + " 段 · 逐段核对被吞 " + (sf.gap_lost_n || 0) + " 段",
    "第11课：封闭缺口的那一笔必须保留。v1.60.262 起用段构建当刻真正用到的那对特征元素边界逐段核对"
    + "（不再事后重新合并去猜终结点——那样会把段终点之后的笔也算进特征序列，得出 172/38/32/22 一串假数）；"
    + "缺口确认当刻立即定段、序列不再继续合并，被吞 0 是结构保证。");
  h += row("左一右二确认", "可确认 " + (sf.window_ok_n || 0) + " 段 · 窗口不足 " + (sf.window_missing_n || 0) + " 段 · 末段待定 " + (sf.window_pending_n || 0) + " 段",
    "分型右侧元素允许落在线段终点之后（+12 笔内取），末段右侧未生成记待定、不算缺。");
  h += row("假定分界点", (sf.assume_n || 0) + " 段", "第10课：先假设分界点，其出现笔破坏（缺口封闭）即成 1 段；原文标准段直接找特征序列分型，不找假定点。");

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">中枢升级（S57-S60）</div>';
  var pe = c.pivot_ext || {};
  h += row("延伸段数", "最大 " + (pe.count_max || 0) + " 段 · 满 9 段升级 " + (pe.nine_n || 0) + " 座", pe.note);
  h += row("扩张 / 扩展", "扩张 " + (pe.kuozhang_n || 0) + " 对（有升级区间 " + (pe.kuozhang_zone_n || 0) + "）· 扩展 " + (pe.kuozhan_n || 0) + " 对",
    "扩张：两中枢不重叠、靠相交的连接段相连，升级区间取连接段重叠区；扩展：两中枢区间不相交但波动相互重叠。");
  if (pe.zones && pe.zones.length) h += row("升级区间", pe.zones.map(function(z){ return z[0] + " – " + z[1]; }).join(" ｜ "), "扩张对的升级中枢区间（价，最多列 10 个）");

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">动力确认（S62-S64）</div>';
  var dr = c.div_repeat || {}, mcl = c.macd_closed || {}, bz = c.bs_zero || {};
  h += row("背了又背", dr.n ? (dr.repeat_n + " / " + dr.n + "（" + (dr.rate * 100).toFixed(1) + "%）· " + dr.horizon + " 根内仍创同向新极值") : "无背驰记录", dr.note);
  h += row("MACD 面积结束", mcl.available
    ? ((mcl.closed ? "已结束" : "未结束") + "（末柱占段内峰值 " + (mcl.tail_ratio * 100).toFixed(1) + "% · 同侧占比 " + (mcl.same_side_ratio * 100).toFixed(0) + "% · " + (mcl.shrinking ? "末 3 根连续收缩" : "末 3 根未连续收缩") + "）")
    : "无背驰记录", mcl.note);
  h += row("802 零轴定律", "一买/一卖核对 " + (bz.one_n || 0) + " 条 · 越轴 " + (bz.one_bad || 0) + " · 二买核对 " + (bz.two_n || 0) + " 条 · 越轴 " + (bz.two_bad || 0), bz.note);

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">同级别分解（S68-S69）</div>';
  var sl = c.sl_split || {};
  h += row("分解口径对照", "同级别分解 " + (sl.sl_n || 0) + " 座（三段一组、不延伸）· 延伸口径 " + (sl.ext_n == null ? "-" : sl.ext_n) + " 座"
    + (sl.skip_n ? " · 三段无重叠后移 " + sl.skip_n + " 次" : ""),
    "第38课：同级别分解里不定义中枢延伸/扩张，次级别延伸超过 3 段就切成「盘整+盘整」的连接；两列是同一份段的两种合法分解，不是谁对谁错。");
  h += row("盘整+盘整", sl.sl_n ? "同级别分解下允许（" + (sl.sl_n || 0) + " 座按三段成组）" : "无",
    "非同级别分解下「盘整+盘整」不算合法连接（中间必须有趋势段）；先定分解方式，再谈连接是否合法。");

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">实战口径（S70-S74）</div>';
  var si = c.seg_inner || {}, ev = c.pan_evo || {}, dg = c.div_lag || {}, st = c.pivot_str || {}, tri = c.pivot_tri || {};
  h += row("段内力度衰减", si.checked_n ? (si.weaken_n || 0) + " / " + si.checked_n + " 段（中位比 " + si.ratio_med + "）" : "可比对段不足",
    "段内至少三段同向推动、最后一笔面积 ≤ 段内最强同向笔的一半才记。全市场 10,995/15,173（72.5%）都满足——base rate 太高，只当粗筛，不做信号；真正的段内背驰还要次级别中枢确认。");
  h += row("盘整背驰后", ev.n ? ("延续 " + ev.cont_n + " · 反转 " + ev.reverse_n + " · 回中枢 " + ev.back_n + " · 无力 " + (ev.none_n || 0) + "（" + ev.horizon + " 根内，共 " + ev.n + " 条）") : "无背驰记录",
    "判定次序：先看是否创同向新极值（背了又背），再看是否反向离开中枢，最后记回中枢震荡；三者都不是记「无力」。");
  h += row("面积走完延迟", dg.n ? ("已走完 " + dg.closed_n + " / " + dg.n + " · 中位 " + dg.lag_med + " 根 · P90 " + dg.lag_p90 + " 根 · 最长 " + dg.lag_max + " 根") : "无背驰记录",
    "红蓝柱面积未走完不得判背驰；这段等待就是延迟，" + dg.cap + " 根内仍未走完记未结束。");
  h += row("中枢强弱", st.n ? ("强 " + st.strong_n + " · 弱 " + st.weak_n + " · 中 " + st.neutral_n + "（末/首力度中位 " + st.ratio_med + "）") : "无段中枢",
    "末段力度 / 首段力度 ≥1.2 强（易反向突破）、≤0.8 弱（收敛、易顺向突破），1.2/0.8 属参数层口径。");
  h += row("收敛三角形", tri.n ? (tri.tri_n + " / " + tri.n + " 座中枢连续 3 段振幅收敛" + (tri.list && tri.list.length ? "（如 " + tri.list[0].start + " 起）" : "")) : "无段中枢",
    "振幅逐段 ≤ 前段 × " + (tri.ratio || 0.9) + " 记收敛中枢：突破猛但回抽骗线多，不追第一根；三角形也可成顶。");

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">缺口与盘口（S77-S78）</div>';
  var gf = c.gap_fill || {}, lb = c.limit_bar || {};
  var pctv = function(x){ return x == null ? "-" : (x * 100).toFixed(1) + "%"; };
  h += row("缺口回补", gf.n ? ("本股 " + gf.n + " 个缺口（盘整中 " + gf.in_n + " / 中枢外 " + gf.out_n + "）· 120 根内回补 " + pctv(gf.all_fill) + "（盘整中 " + pctv(gf.in_fill) + " / 中枢外 " + pctv(gf.out_fill) + "）· 全样本 " + pctv(gf.all_fill_full) + " · 中位 " + (gf.med_bars_full == null ? "-" : gf.med_bars_full) + " 根") : "无缺口",
    "全市场 80,481 个：盘整中 29,133（全样本回补 94.3%）/ 中枢外 51,348（87.7%）——原文「突破缺口不补」在个股日线上不成立，缺口只当力度线索，不当方向依据。");
  h += row("一字板 / 涨跌停", lb.bar_n ? ("一字板 " + lb.one_word_n + " / " + lb.bar_n + " 根（" + pctv(lb.one_word_pct) + "）· 涨跌停 上 " + lb.limit_up_n + " / 下 " + lb.limit_down_n + " · 命中笔 " + lb.pen_hit_n + " / " + lb.pen_n) : "无数据",
    "一字板当日没有博弈价，端点落在这类根上不可信；全市场命中笔 2,258 / 162,059（1.39%），只披露、不据此重划。");
  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">回抽与震荡（S79-S81）</div>';
  var bp = c.buy3_pull || {}, po = c.pivot_osc || {};
  h += row("三买回抽深度", bp.n ? (bp.n + " 例 · 存活 " + bp.hold_n + " / 重回中枢 " + bp.back_n + "（" + pctv(bp.back_rate) + "）· 深度中位 " + (bp.med_depth == null ? "-" : bp.med_depth.toFixed(2)) + " 倍中枢高") : "无三买/三卖记录",
    "深度 =（三买后最低点 − ZG）/（ZG − ZD），负值即重回中枢；全市场 352 例，失效 18.75%，中位 0.45 倍中枢高。");
  h += row("中枢震荡", po.n ? (po.n + " 座 · 震荡笔中位 " + po.med_osc + " · P90 " + po.p90_osc + " · 已离开 " + po.up_exit + " 上破 / " + po.down_exit + " 下破，仍在震荡 " + po.no_exit) : "无段中枢",
    "震荡笔 = 笔的高低全在 ZD~ZG 内；离开 = 后续首笔越界 3%。全市场离开 54.9%，上破占 58.7%——不预设方向，只按边界来回做。");
  h += row("分解差异率", (c.sl_split && c.sl_split.ext_n) ? ("同级别 " + c.sl_split.sl_n + " 座 vs 延伸 " + c.sl_split.ext_n + " 座，差 " + pctv(c.sl_split.diff_ratio) + (c.sl_split.skip_n ? "，后移 " + c.sl_split.skip_n + " 次" : "")) : "无段中枢",
    "同一份段两种合法分解，中枢座数不是唯一值；报「N 座中枢」必须同时报口径。全市场差 41.8%。");

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">背驰类型·三买深度·离开形态·段内中枢·涨停板别·持有周期·持仓到期·自动巡检·失效价（S97-S106）</div>';
  var dt2 = c.div_type || {}, bd2 = c.buy3_dep || {}, lv2 = c.leave_shape || {}, sp2 = c.seg_piv || {}, lb2 = c.limit_board || {};
  h += row("背驰类型", dt2.n ? ("背驰 " + dt2.n + " 个 · 趋势 " + dt2.trend_n + "（完全回吐 " + pctv(dt2.trend_full) + "·中位 " + (dt2.trend_med == null ? "-" : dt2.trend_med.toFixed(2)) + " 倍）· 盘整 " + dt2.cons_n + "（" + pctv(dt2.cons_full) + "·" + (dt2.cons_med == null ? "-" : dt2.cons_med.toFixed(2)) + " 倍）") : "背驰样本不足",
    "全市场 113 个：趋势背驰完全回吐 74.3% vs 盘整 61.5%，中位 1.69 vs 1.09 倍。「趋势背驰力度大」成立；但盘整背驰也有六成完全回吐，不能当小反抽。");
  h += row("三买深度分位", bd2.n ? ("三买 " + bd2.n + " 个 · 10 笔 p25 " + (bd2.q25_10 == null ? "-" : bd2.q25_10.toFixed(3)) + " / p50 " + (bd2.q50_10 == null ? "-" : bd2.q50_10.toFixed(3)) + " / p75 " + (bd2.q75_10 == null ? "-" : bd2.q75_10.toFixed(3)) + " · 30 笔 p50 " + (bd2.q50_30 == null ? "-" : bd2.q50_30.toFixed(3)) + "（回中枢 " + pctv(bd2.back30) + "）") : "三买样本不足",
    "全市场 206 个：p50 与 p75 相等，回抽要么浅到不足中枢高度 9%，要么直接回中枢，中间地带空档——挂单等深回抽不破中枢，多半成交不了。");
  h += row("离开形态", lv2.n ? ("中枢 " + lv2.n + " 座 · 单笔离开 " + lv2.single_n + "（延续 " + pctv(lv2.single_hit) + "·力度 " + (lv2.single_pow == null ? "-" : lv2.single_pow.toFixed(2)) + "）· 三笔离开 " + lv2.tri_n + "（" + pctv(lv2.tri_hit) + "·" + (lv2.tri_pow == null ? "-" : lv2.tri_pow.toFixed(2)) + "）") : "笔中枢不足",
    "全市场 15,284 座：单笔离开只占 19.3%、延续 52.5%，比三笔离开（63.1%）低 10.7pt，力度反而更高——「一下冲完就完」。离开段没做出次级别中枢，别当有效突破追。");
  h += row("段内中枢数", sp2.n ? ("段 " + sp2.n + " 段 · 无中枢 " + sp2.z0_n + "（" + pctv(sp2.n ? sp2.z0_n / sp2.n : null) + "·" + (sp2.z0_len == null ? "-" : sp2.z0_len) + " 笔）· 1 座 " + sp2.z1_n + "（" + pctv(sp2.n ? sp2.z1_n / sp2.n : null) + "·" + (sp2.z1_len == null ? "-" : sp2.z1_len) + " 笔）· ≥2 座 " + sp2.z2_n + "（" + pctv(sp2.n ? sp2.z2_n / sp2.n : null) + "·" + (sp2.z2_len == null ? "-" : sp2.z2_len) + " 笔）") : "段样本不足",
    "全市场 26,266 段：78.0% 的段里一座中枢都没有；含 ≥2 座的段中位 15 笔、振幅 130%。段不必含中枢，「段内中枢数」比「段内笔数」更能代表段的级别。");
  h += row("涨停板别", lb2.n ? ("涨停 " + lb2.n + " 个 · 10% 板 " + lb2.up_n + " · 次日上涨 " + pctv(lb2.next_win) + " · 中位 " + pctv(lb2.next_med) + (lb2.cont_n ? " · 连板 " + lb2.cont_n : "")) : ("样本内无涨停（板别判定 " + (lb2.board || 10) + "%）"),
    "全市场 34,546 个：10% 板次日 56.7%（31,462 次）vs 20% 板 57.6%（3,010 次），差 0.9pt。板别无区分度，v266 合并口径不扭曲结论；30% 板样本仅 9 个，不足以下结论。");

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">三买窗口·背驰回吐·中枢笔数·段长·缩量新高（S92-S96）</div>';
  var b32 = c.buy3_win || {}, dr2 = c.div_reb || {}, pc2 = c.pv_cnt || {}, sg2 = c.seg_len || {}, vp2 = c.vp_div || {};
  h += row("三买回抽窗口", b32.n ? ("三买 " + b32.n + " 个 · 5 笔回中枢 " + pctv(b32.w5_back) + "（深度中位 " + (b32.w5_med == null ? "-" : b32.w5_med.toFixed(2)) + "）· 10 笔 " + pctv(b32.w10_back) + "（" + (b32.w10_med == null ? "-" : b32.w10_med.toFixed(2)) + "）· 20 笔 " + pctv(b32.w20_back) + "（" + (b32.w20_med == null ? "-" : b32.w20_med.toFixed(2)) + "）") : "三买样本不足",
    "全市场 206 个三买：10 笔窗口 47.6%、20 笔 51.5%，只多 3.9pt，10 笔够用；三买「不回中枢」只在约一半成立，回中枢是常规分支不是例外。");
  h += row("背驰回吐比例", dr2.n ? ("背驰 " + dr2.n + " 个 · 完全回吐(>1) " + pctv(dr2.n ? dr2.over_n / dr2.n : null) + " · ≥50% " + pctv(dr2.half_hit) + " · 中位 " + (dr2.med_ratio == null ? "-" : dr2.med_ratio.toFixed(2)) + " 倍") : "背驰样本不足",
    "全市场 113 个背驰：七成完全回到起涨点（>1 占 69.9%）、中位 1.58 倍，<0.382 只小回的仅 1.8%。原文「至少回到中枢」偏保守，卖出后别等小回补仓。");
  h += row("中枢笔数与力度", pc2.n ? ("笔中枢 " + pc2.n + " 座 · 3-6 笔 " + pc2.a6_n + "（延续 " + pctv(pc2.a6_hit) + "·力度 " + (pc2.a6_power == null ? "-" : pc2.a6_power.toFixed(2)) + "）· 7-9 笔 " + pc2.a9_n + "（" + pctv(pc2.a9_hit) + "·" + (pc2.a9_power == null ? "-" : pc2.a9_power.toFixed(2)) + "）· ≥10 笔 " + pc2.axx_n + "（" + pctv(pc2.axx_hit) + "·" + (pc2.axx_power == null ? "-" : pc2.axx_power.toFixed(2)) + "）") : "笔中枢不足",
    "全市场 15,284 座：延续率三档只差 3pt，力度单调降 2.84 → 2.66 → 2.00（降 42%）。9 笔这条线的价值在力度不在成败率，选股优先 3-6 笔的简洁中枢，≥10 笔当震荡不追。");
  h += row("线段长度", sg2.n ? ("段 " + sg2.n + " 段 · 中位 " + (sg2.len_med == null ? "-" : sg2.len_med) + " 笔 · p90 " + (sg2.len_p90 == null ? "-" : sg2.len_p90) + " 笔 · 短段≤3 " + pctv(sg2.n ? sg2.short_n / sg2.n : null) + " · 长段≥7 " + pctv(sg2.n ? sg2.long_n / sg2.n : null) + " · 振幅中位 " + pctv(sg2.amp_med)) : "段样本不足",
    "全市场 26,266 段：中位 5 笔、p90 11 笔，长段 ≥7 笔占 35.9%，振幅中位 52%。「段 = 三笔」只是下限，按 3 笔折算级别会系统性低估跨度。");
  h += row("缩量新高", vp2.n ? ("新高笔 " + vp2.n + " 个 · 缩量 " + vp2.shrink_n + "（回撤 " + pctv(vp2.shrink_hit) + "）· 放量 " + vp2.expand_n + "（" + pctv(vp2.expand_hit) + "）") : "新高笔不足",
    "全市场 34,852 个：缩量组回撤 82.6% vs 放量 83.0%，只差 0.4pt 且方向相反。「缩量新高 = 量价背离 = 要跌」在日线上不成立，与 S89 互为佐证。");

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">缺口成中枢·大级别·突破量能·缠绕·中阴（S87-S91）</div>';
  var gp2 = c.gap_pivot || {}, bt2 = c.bsp_trend || {}, bv2 = c.break_vol || {}, mk2 = c.ma_knot || {}, zs2 = c.zy_span || {};
  h += row("缺口后成中枢", gp2.n ? ("缺口 " + gp2.n + " 个（中枢外 " + gp2.out_n + "）· 可判 " + gp2.has_n + " 个中 ≤20 根成中枢 " + pctv(gp2.has_n ? (gp2.lt5_n + gp2.lt20_n) / gp2.has_n : null) + " · 中位 " + (gp2.med_bars == null ? "-" : gp2.med_bars) + " 根 · 另 " + gp2.none_n + " 个其后无新中枢") : "无缺口样本",
    "全市场 80,481 个缺口：可判 5,750 个里 20 根内成中枢 21.5%、中位 33 根；中枢外更慢 14.1%。缺口更像原走势内部的一次跳跃，别当「新中枢成立」的信号。");
  h += row("顺大级别", bt2.n ? ("买点 " + bt2.n + " 个 · MA60 上行 " + bt2.up_n + "（胜 " + pctv(bt2.up_win) + "）· 下行 " + bt2.down_n + "（" + pctv(bt2.down_win) + "）· 走平 " + bt2.flat_n + "（" + pctv(bt2.flat_win) + "）") : "买点样本不足",
    "全市场 653 个买点：向上组只占 11.6%、胜率 85.5%（+5.9pt vs 全体 79.9%），样本仅 76；63% 的买点落在 MA60 下行区——一买与顺大级别天然冲突，一买等 MA60 转平再加。");
  h += row("突破量能", bv2.n ? ("中枢突破 " + bv2.n + " 座 · 放量≥1.5 " + bv2.v15_n + "（延续 " + pctv(bv2.v15_hit) + "）· 1.0-1.5 " + bv2.v10_n + "（" + pctv(bv2.v10_hit) + "）· 缩量 " + bv2.vxx_n + "（" + pctv(bv2.vxx_hit) + "）· 中位量比 " + (bv2.med_ratio == null ? "-" : bv2.med_ratio.toFixed(2))) : "段中枢不足",
    "全市场 2,831 座：放量 54.2% / 中量 57.4% / 缩量 57.3%，三档几乎重合（首末差 3.1pt）——「突破必须放量」不成立，量能不能当突破过滤器。");
  h += row("均线缠绕", mk2.n ? ("可判 " + mk2.n + " 根 · 缠绕 " + mk2.knot_n + "（" + pctv(mk2.n ? mk2.knot_n / mk2.n : null) + "）· 中枢内 " + pctv(mk2.in_n ? mk2.in_knot / mk2.in_n : null) + " vs 中枢外 " + pctv(mk2.out_n ? mk2.out_knot / mk2.out_n : null) + " · 每 20 根交叉 " + (mk2.cross_avg == null ? "-" : mk2.cross_avg.toFixed(2)) + " 次") : "K 线不足",
    "全市场 218 万根：缠绕 38.7%、中枢内 40.5% vs 中枢外 35.9%。缠绕主要发生在中枢里，「一缠绕就要变盘」是误读，出中枢后不再缠绕才是方向确认。");
  h += row("中阴过渡段", zs2.n ? ("相邻段中枢 " + zs2.n + " 对 · 中位 " + (zs2.gap_med == null ? "-" : zs2.gap_med) + " 笔 · p90 " + (zs2.gap_p90 == null ? "-" : zs2.gap_p90) + " 笔 · 最大 " + (zs2.gap_max == null ? "-" : zs2.gap_max) + " 笔") : "段中枢不足两座",
    "全市场 463 对：中位 6 笔、p90 6 笔、最大 18 笔，全部 ≥3 笔、无一对为 0。段与段之间不存在无缝衔接，中阴必然耗 3-6 笔。");

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">买卖点实测（S82 / S84）</div>';
  var bp2 = c.bsp_perf || {}, dvv = c.div_vol || {};
  h += row("买点后 20 根", bp2.n ? ("买点 " + bp2.n + " 个（已走完 " + bp2.closed + " / 未走完 " + bp2.open + "）· 胜 " + pctv(bp2.win) + " · 中位 " + (bp2.med_ret == null ? "-" : (bp2.med_ret * 100).toFixed(2) + "%") + " · 一买 " + bp2.one_n + " / 二买 " + bp2.two_n + " / 三买 " + bp2.three_n) : "本股无买点样本",
    "全市场 1,067 个买点、已走满 653 个，胜率 80.2%（一买 78.5% / 二买 73.9% / 三买 99.0%）；同批股票随机日持有 20 根基准 47.5%，净增益 +32.8pt。三买 99% 属后见性口径，不当实时胜率。");
  h += row("背驰缩量", dvv.n ? ("背驰 " + dvv.n + " 条 · 缩量<0.5 " + dvv.v50_n + "（有效 " + pctv(dvv.v50_hit) + "）· 0.5-0.8 " + dvv.v80_n + "（" + pctv(dvv.v80_hit) + "）· 未缩量 " + dvv.v100_n + "（" + pctv(dvv.v100_hit) + "）") : "无背驰候选",
    "有效 = 背驰后 20 笔内反向回吐 ≥ 该笔幅度 50%。全市场缩量档 97.1% / 95.7%、未缩量 87.3%——成交量不是判据，缩量可当加分项，未缩量的背驰降级看。");
  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">缺口分档·线段·涨停（S83/S85/S86）</div>';
  var gb2 = c.gap_bucket || {}, sb2 = c.seg_break || {}, ln2 = c.limit_next || {};
  h += row("缺口幅度分档", gb2.out_n ? ("中枢外 " + gb2.out_n + " 个 · ≤0.5% " + gb2.b05_n + "（补 " + pctv(gb2.b05_fill) + "）· 0.5-1% " + gb2.b10_n + "（" + pctv(gb2.b10_fill) + "）· 1-2% " + gb2.b20_n + "（" + pctv(gb2.b20_fill) + "）· >2% " + gb2.bxx_n + "（" + pctv(gb2.bxx_fill) + "）· 回补中位 " + (gb2.med_bars == null ? "-" : gb2.med_bars) + " 根") : "无中枢外缺口",
    "全市场 51,348 个中枢外缺口：90.3% / 88.6% / 87.4% / 84.5%，随幅度单调下降但最宽档仍 84.5%——「缺口越大越不补」成立，「突破缺口不补」仍不成立。");
  h += row("线段终结两情形", sb2.n ? ("共 " + sb2.n + " 段 · 笔破坏 " + sb2.pen_n + " · 无缺口 " + sb2.nogap_n + " · 有缺口 " + sb2.gap_n + " · 未终结 " + sb2.open_n + (sb2.other_n ? " · 原因缺失 " + sb2.other_n : "") + " · 后续力度 " + (sb2.med_next_gap == null ? "-" : sb2.med_next_gap.toFixed(2)) + " vs " + (sb2.med_next_nogap == null ? "-" : sb2.med_next_nogap.toFixed(2))) : "段数不足",
    "全市场 26,266 段：笔破坏 50.0%、无缺口 20.1%、有缺口 11.6%、未终结 9.5%。有缺口终结后接的段更短（0.64 vs 0.79），缺口式破坏更容易接盘整。");
  h += row("涨停次日", ln2.n ? ("涨停 " + ln2.n + " 个 · 首板 " + ln2.first_n + "（次日胜 " + pctv(ln2.first_win) + " · 中位 " + (ln2.first_med == null ? "-" : (ln2.first_med * 100).toFixed(2) + "%") + " · 再板 " + pctv(ln2.first_limit) + "）· 连板 " + ln2.cont_n + "（次日胜 " + pctv(ln2.cont_win) + " · 中位 " + (ln2.cont_med == null ? "-" : (ln2.cont_med * 100).toFixed(2) + "%") + " · 再板 " + pctv(ln2.cont_limit) + "）") : "无涨停样本",
    "全市场 41,969 个涨停：首板次日胜 54.1%、再板 15.7%；连板次日胜 58.6%、再板 36.2%。首板接力接近抛硬币，连板才有 36% 再板率，但 63.8% 不板。");

  h += '<div class="ccanon-lib" style="margin-top:10px">';
  h += '<div class="ccanon-head" onclick="canonLibToggle(this)" style="font-size:12px;color:#1a73e8;cursor:pointer;padding:6px 0">'
    + '<span class="ccanon-arw">\u25b8</span> 展开补遗知识库（' + (c.lib_n || lib.length) + ' 条，其中 ' + ((c.lib_stats && c.lib_stats.calc_n) || 0) + ' 条已落到计算字段）</div>';
  h += '<div class="ccanon-body" style="display:none">';
  var cats = (c.lib_stats && c.lib_stats.by_cat) || {};
  var catOrder = ["结构", "中枢", "走势", "动力", "买卖点", "均线", "操作", "心态"];
  h += '<div style="font-size:11px;color:#80868b;margin:6px 0">分类：' + catOrder.map(function(k){ return k + " " + (cats[k] || 0); }).join(" · ") + '</div>';
  for (var ci = 0; ci < catOrder.length; ci++) {
    var cat = catOrder[ci];
    var items = lib.filter(function(e){ return e.cat === cat; });
    if (!items.length) continue;
    h += '<div style="font-size:12px;font-weight:700;margin:10px 0 4px">' + cat + '</div>';
    for (var i = 0; i < items.length; i++) {
      var e = items[i];
      h += '<div style="padding:6px 0;border-bottom:1px dashed #eee">'
        + '<div style="font-size:12px;color:#202124"><b>' + esc(e.id) + ' ' + esc(e.t) + '</b>'
        + '<span style="margin-left:6px;font-size:10px;color:' + (e.f ? "#137333" : "#b06000") + '">' + (e.f ? "已计算 " + esc(e.f) : "仅登记口径") + '</span></div>'
        + '<div style="font-size:11px;color:#5f6368;line-height:1.6;margin-top:2px">原文：' + esc(e.o) + '。补全：' + esc(e.r) + '</div>'
        + '<div style="font-size:10px;color:#9aa0a6;margin-top:2px">来源：' + esc(e.s) + '</div>'
        + '</div>';
    }
  }
  h += '</div></div>';
  return h;
}

function rvLevelFitHtml(rows){
  var fitL = [], i;
  for (i = 0; i < (rows || []).length; i++) {
    var x = rows[i]; if (!x || !x.res) continue;
    var f = rvZeroPullOf(x.res, x.kl);
    if (f) fitL.push({ lv: x.lv, fit: f });
  }
  if (!fitL.length) return "";
  var usable = fitL.filter(function (o) { return o.fit.usable; })
    .sort(function (a, b) { return a.fit.ratio - b.fit.ratio; });
  var best = usable[0] || null;
  /* 差距 ≤0.05 视为同一档：不因 0.02 的差就劝用户换到更小级别（噪音更大） */
  var tie = usable.length > 1 && (usable[1].fit.ratio - usable[0].fit.ratio) <= 0.05;
  var h = '<div style="background:#fffdf5;border-left:3px solid #b26a00;border-radius:6px;padding:8px 12px;margin-bottom:10px">';
  h += '<div style="font-size:12px;font-weight:700;margin-bottom:4px">级别适配（讲义 §6 · MACD 回抽零轴定级别）</div>';
  h += '<div style="font-size:11.5px;color:#3c4043;line-height:1.7">' + fitL.map(function (o) {
    return esc(o.lv) + ' 回抽度 <b>' + o.fit.ratio + '</b>（' + esc(o.fit.state) + '，过轴 ' + o.fit.crosses + ' 次，中枢窗口 ' + o.fit.bars + ' 根）';
  }).join(' ｜ ') + '</div>';
  h += '<div style="margin-top:4px;font-size:12px;font-weight:600;color:' + (best ? '#2e7d32' : '#b00000') + '">→ ' +
    (!best ? '各级都远离零轴（>0.65），按讲义这组周期都不适合，建议换更大或更小级别'
     : (tie ? ('各级回抽度接近（差 ≤0.05，最小 ' + esc(best.lv) + '），按原交易级别分析即可，不必为此换级')
            : ('建议用 ' + esc(best.lv) + ' 作为分析级别（回抽度最小且在 0.65 内）'))) + '</div>';
  h += '<div style="font-size:9.5px;color:#8a6d3b;line-height:1.55;margin-top:2px">' +
    '口径：最新中枢窗口内 |DIF| 均值 ÷ 峰值（越小越贴零轴）；≤0.30 贴合、≤0.65 部分回抽、&gt;0.65 越过零轴太多。只给选级建议，不改结构判定。</div>';
  return h + '</div>';
}

function rvMultHtml(mult){
  if (!mult) return '<div style="font-size:11px;color:#999">四周期操作建议待结构数据</div>';
  var h = '<div id="rvMultBox" style="border-left:3px solid ' + UP_C + ';background:#fbf7f7;border-radius:6px;padding:8px 9px;margin:6px 0">';
  h += '<div style="font-size:11.5px;font-weight:700;color:#333;margin-bottom:1px">四周期操作建议 · 同级别同中枢口径</div>';
  h += '<div style="font-size:10px;color:#888;line-height:1.6">中枢 ' + mult.ZD + '–' + mult.ZG + '（GG ' + mult.GG + ' / DD ' + mult.DD +
       '）· 现价 ' + (mult.price === null || mult.price === undefined ? '—'
         : '<b>' + mult.price.toFixed(2) + '</b><span style="color:#bbb;font-size:9px">' + esc(mult.priceSrc || "最新收盘") + '</span>') +
       '（' + (mult.pos === "above" ? "中枢上方" : (mult.pos === "below" ? "中枢下方" : "中枢内")) + '）' +
       ' · 近5日振幅 ' + mult.amp + '% · 主推 <b style="color:' + UP_C + '">' + esc(mult.primary) + '</b></div>';
  /* v1.60.291：四档不是同一把尺子——短线锚中枢下沿、中线锚中枢上下沿、长线锚 MA60/DD。
     不写出来，用户只会看到"短线买价比长线高"，以为是算错。 */
  var an = mult.anchors || {};
  h += '<div style="font-size:9.5px;color:#8a6d3b;line-height:1.55;margin-top:2px">锚点不同：超短线/短线锚中枢下沿 ' +
       mult.ZD + '；中线锚中枢下沿 ' + mult.ZD + ' 或上沿 ' + mult.ZG + '；长线锚 MA60 ' + (an.ma60 == null ? '—' : an.ma60) +
       ' 与 DD ' + (an.dd == null ? '—' : an.dd) + '。<b>档位价高低不代表优劣</b>，只看现价在不在买区里；' +
       (mult.longUp ? '长线方向已转多' : '长线方向未转多，故长线档不给买区') + '。' +
       (mult.midFall ? '<b style="color:#c62828">锚点中枢方向：' + esc(mult.midTag || '下跌中继') + '（' +
         esc(mult.midWhy || mult.segTxt || '向下离开段') +
         '），ZD 只作这段的震荡下界，不作建仓价</b>' : '') + '</div>';
  if (mult.capNote) h += '<div style="font-size:10px;color:#8e0000;line-height:1.6;margin-top:3px;background:#fdf0f0;' +
       'border-left:2px solid #8e0000;padding:3px 6px;border-radius:3px">' + esc(mult.capNote) + '</div>';
  if (mult.gateNote) h += '<div style="font-size:10px;color:#b45309;line-height:1.6;margin-top:3px;background:#fffaf0;' +
       'border-left:2px solid #b45309;padding:3px 6px;border-radius:3px">' + esc(mult.gateNote) + '</div>';
  mult.items.forEach(function(it){
    h += '<div style="margin-top:6px;padding-top:5px;border-top:1px dashed #eadada">';
    h += '<div style="font-size:11.5px"><b style="color:' + it.color + '">' + esc(it.k) + '</b>' +
         (it.on ? '<span style="margin-left:5px;background:' + it.color + ';color:#fff;border-radius:3px;padding:0 4px;font-size:9.5px">主推</span>' : '') +
         '<span style="color:#999;font-size:10px"> ｜ ' + esc(it.cycle) + ' ｜ 仓位 ' + esc(it.size) + '</span>' +
         (it.state && it.state !== '—' ? '<span style="margin-left:4px;font-size:9.5px;border:' + (it.state.indexOf('作废') >= 0 || it.state.indexOf('未回抽') >= 0 ? '1px solid #c62828;color:#c62828' : '1px solid #2e7d32;color:#2e7d32') + ';border-radius:3px;padding:0 4px">' + esc(it.state) + '</span>' : '') +
         '</div>';
    h += '<div style="font-size:11px;color:#444;line-height:1.65">买区 ' + esc(it.buy) + ' ｜ 止损 <b style="color:' + DN_C + '">' + it.stop +
         '</b> ｜ 目标 ' + esc(it.tp) + '</div>';
    /* 每档一行现价：同一现价、不同买区 → 偏离各不相同，这才是四档真正要对比的东西 */
    var tagOne = rvPriceTagHtml({ entry: it.mid, stop: it.stopNum }, mult.price, mult.priceSrc);
    if (tagOne) h += '<div style="font-size:10.5px;color:#444;line-height:1.6">' + tagOne + '</div>';
    h += '<div style="font-size:10.5px;color:#666;line-height:1.6">条件：' + esc(it.cond) + '<br>做法：' + esc(it.act) + '</div>';
    h += '</div>';
  });
  h += '<div style="font-size:9.5px;color:#aaa;margin-top:5px">四档共用同一个中枢与同一级别数据，止损/目标随结构变化；不构成投资建议。</div>';
  h += '</div>';
  return h;
}

function rvPriceTagHtml(adv, price, srcTxt){
  /* 注意 isFinite(null) 是 true（Number(null)=0），必须先把 null/空串挡掉，否则会印出「现价 0.00」 */
  if (price === null || price === undefined || price === "") return "";
  var p = Number(price);
  if (!isFinite(p) || p <= 0) return "";
  var h = '现价 <b style="color:#1a3d6d">' + p.toFixed(2) + '</b>';
  /* 分析页的「现价」其实是最后一根 K 线的收盘，不是实时报价——不标出来会被当成实时价 */
  if (srcTxt) h += '<span style="color:#999;font-size:9.5px">（' + srcTxt + '）</span>';
  var e = (adv && adv.entry !== null && adv.entry !== undefined && adv.entry !== "" && isFinite(Number(adv.entry)) && Number(adv.entry) > 0)
    ? Number(adv.entry) : null;
  var gap = null;
  if (e !== null) {
    gap = (p - e) / e * 100;
    h += '<span style="color:' + (gap >= 0 ? "#d93025" : "#137333") + '">（'
      + (gap >= 0 ? "+" : "") + gap.toFixed(2) + '% 距买区中值 ' + e.toFixed(2) + '）</span>';
  }
  /* 光有现价还不够：买之前得知道止损离自己多远，否则「止损 7.20」在 8.1 的现价下等于没意义 */
  var st = (adv && adv.stop !== null && adv.stop !== undefined && adv.stop !== "" && isFinite(Number(adv.stop)) && Number(adv.stop) > 0)
    ? Number(adv.stop) : null;
  if (st !== null) {
    if (p > st) h += '<span style="color:#8a6d3b">（距止损 ' + st.toFixed(2) + ' 只剩 ' + ((p - st) / p * 100).toFixed(2) + '%）</span>';
    else h += '<span style="color:#c62828;font-weight:600">（已跌破止损 ' + st.toFixed(2) + '，先离场再看）</span>';
  }
  /* v1.60.291：旧文案「现价已低于买区，先确认止跌」把"区间被跌破"说成"再等等"。
     现价低于买区下沿 = 买区作废，不是等跌到位；高于上沿 = 还没回抽到，不是可以追。
     有 buyLo/buyHi 时按区间判三态，没有时退回旧的中值偏离口径。 */
  var lo = (adv && adv.buyLo !== null && adv.buyLo !== undefined && isFinite(Number(adv.buyLo))) ? Number(adv.buyLo) : null;
  var hi = (adv && adv.buyHi !== null && adv.buyHi !== undefined && isFinite(Number(adv.buyHi))) ? Number(adv.buyHi) : null;
  if (lo !== null && hi !== null && hi >= lo) {
    if (p < lo) h += '<span style="color:#b45309;font-weight:600">（现价低于买区下沿 ' + lo.toFixed(2) + ' 达 ' +
      ((lo - p) / p * 100).toFixed(2) + '%，买区已跌破、区间作废——不是等跌到位再买）</span>';
    else if (p > hi) h += '<span style="color:#b45309;font-weight:600">（现价高于买区上沿 ' + hi.toFixed(2) + ' 达 ' +
      ((p - hi) / hi * 100).toFixed(2) + '%，未回抽到区间，不追）</span>';
    else h += '<span style="color:#137333">（现价在买区内）</span>';
  } else if (gap !== null && gap <= -3) h += '<span style="color:#b45309;font-weight:600">（现价已低于买区，先确认止跌）</span>';
  return h;
}

function rvAdviseBlockHtml(adv, label){
  if (!adv) return '<div style="font-size:11px;color:#999;line-height:1.7">该级别没有可用中枢（笔段不足以构成中枢），暂无结构点位。</div>';
  var a = adv;
  var h = '<div style="margin:6px 0 2px;padding:7px 9px;background:#f3f6fb;border-left:3px solid #2f5d8a;border-radius:4px;font-size:11px;color:#1f2937;line-height:1.6">';
  h += '<div style="font-weight:700;color:#2f5d8a;margin-bottom:2px">' + (label || "操作建议") + ' · ' + esc(a.style) + '</div>';
  h += '<div style="color:#555">' + esc(a.posTxt) + '</div>';
  /* 口径标签由调用方给：分析页给「实时 / 最新收盘」，复盘/选股给「实时」 */
  h += '<div style="margin:1px 0 3px">' + rvPriceTagHtml(a, a.price, a.priceSrc || "最新收盘") + '</div>';
  h += '<div>买入：<b>' + esc(a.buy) + '</b></div>';
  h += '<div>止损：<b style="color:#137333">' + a.stop.toFixed(2) + '</b>　止盈：<b style="color:#d93025">' +
       a.tp1.toFixed(2) + '</b>' + (a.tp2 ? ' → <b style="color:#d93025">' + a.tp2.toFixed(2) + '</b>' : '') + '</div>';
  h += '<div>周期：<b>' + esc(a.cycle) + '</b>　仓位：<b' + (a.sizeCapped ? ' style="color:#8e0000"' : '') + '>' + esc(a.size) + '</b></div>';
  if (a.recCap !== null && a.recCap !== undefined) {
    if (a.sizeCapped) h += '<div style="color:#8e0000;font-weight:600;font-size:10.5px;margin-top:2px">结构上限压制：本档原给 ' +
      esc(a.sizeOrig) + '，递归链结构上限只有 ' + a.recCap + ' 成（' + (a.recCap === 0 ? '结构未确认，不给仓位' : '段级/笔级联立的上限') + '）</div>';
    else h += '<div style="color:#666;font-size:10px;margin-top:1px">结构上限 ' + a.recCap + ' 成，本档未超</div>';
  }
  if (a.holdCap && a.holdCap.hold) {
    h += '<div style="color:' + (a.holdCap.cap === 0 ? '#b00000' : '#1a56a0') + ';font-size:10.5px;font-weight:600;margin-top:2px">持仓中 · 成本 ' +
      (a.holdCap.cost === null ? '—' : a.holdCap.cost.toFixed(2)) + (a.holdCap.pnlPct === null ? '' : (' · 浮动 ' + (a.holdCap.pnlPct > 0 ? '+' : '') + a.holdCap.pnlPct.toFixed(2) + '%')) +
      ' · 动态上限 ' + a.holdCap.cap + ' 成（结构 ' + a.holdCap.structural + ' 成）</div>' +
      '<div style="color:#666;font-size:10px;line-height:1.55">' + esc((a.holdCap.why || []).join('；')) +
      ((a.holdCap.gate || []).length ? ('　闸门：' + esc(a.holdCap.gate.join('；'))) : '') + '</div>';
  }
  h += '<div style="color:#555;margin-top:2px">做法：' + esc(a.act) + '</div>';
  h += '<div style="color:#999;font-size:10px;margin-top:2px">' + esc(a.box) + '</div>';
  if (a.levelWarn) h += '<div style="color:#c62828;font-weight:600;font-size:10.5px;margin-top:2px">' + esc(a.levelWarn) + '</div>';
  h += '</div>';
  return h;
}

function rvHoldFlowHtml(cands){
  var first = null;
  (cands || []).forEach(function(c){
    var t = String(c.type || "");
    if (!first && /一买/.test(t) && !/一卖/.test(t)) first = c;
  });
  var h = '<div class="op-sec"><div class="op-sec-h">一买后持仓 / 卖出路线</div>';
  if (first) {
    h += '<div class="op-kv"><span>最近一买</span><b>' + esc(first.type) + ' ' +
         (first.price === null || first.price === undefined ? "待确认" : first.price) +
         (first.date ? ' · ' + esc(String(first.date).slice(0, 10)) : '') + '</b></div>';
  } else {
    h += '<div class="op-kv"><span>最近一买</span><b>本轮无已标注一买，以下为通用持仓链</b></div>';
  }
  h += '<div class="op-flow">';
  h += '<div><i class="n">1</i><span>先卖：次级别上涨出现<b>顶背驰</b>，先出掉 a1 段，不等本级别转空。</span></div>';
  h += '<div><i class="n">2</i><span>回补：回踩<b>不破前一段低点</b>且次级别底背驰 → 买回；跌破前低时看 <b>a2 与 c 盘整背驰</b>；两者都不背驰 → 观望。</span></div>';
  h += '<div><i class="n">3</i><span>再卖：a3 <b>超过 a1 高点</b>且次级别背驰 → 卖；未过 a1 高点且背驰 → 中枢扩展；a3 与 a1 盘整背驰 → 卖，不背驰 → 持有。</span></div>';
  h += '<div><i class="n">4</i><span>持有后：b 与 a 盘整背驰 → 卖；不背驰 → 不形成第三买点、按中枢震荡处理；盘整背驰可转化第三买点。</span></div>';
  h += '</div></div>';
  return h;
}

function caliberCardHtml(d){
  var c = d && d.caliber;
  if (!c) return '';
  var basis = ({ segment_proxy: '线段（次级别走势类型的近似）', pen_proxy: '笔（更低一级的近似）', lower_trend_type: '次级别走势类型（严格）' })[c.pivot_basis] || c.pivot_basis;
  var sa = c.strict_audit || {};
  var grade = (c.pivot_strict && c.segment_strict) ? '严格' : '近似';
  var gc = (grade === '严格') ? '#1b5e20' : '#b26a00';
  var h = '<div class="op-sec"><div class="op-sec-h">原文口径自检 · 线段 / 中枢 / 背驰</div>';
  h += '<div class="op-kv"><span>口径等级</span><b style="color:' + gc + '">' + grade + '</b></div>';
  /* v1.60.259 R7：中枢是用本级别线段还是次级别笔算出来的，直接决定级别是否被降级。
     此前只写「严格/近似」，用户看不出是「线段中枢」还是「笔中枢兜底」。 */
  if (c.level_basis) {
    var _lb = ({ 'seg(本级别)': '本级别线段', 'pen(次级别)': '次级别笔', 'pen_fallback(次级别口径)': '笔中枢兜底（段中枢不足）' })[c.level_basis] || c.level_basis;
    var _lc = c.level_downgraded ? '#b26a00' : '#1b5e20';
    h += '<div class="op-kv"><span>中枢级别口径</span><b style="color:' + _lc + '">' + esc(_lb) + (c.level_downgraded ? '（已降级）' : '') + '</b></div>';
  }
  h += '<div class="op-kv"><span>线段</span><b>' + esc(zhTerm(c.segment_basis) || '—') + '</b></div>';
  h += '<div class="op-kv"><span>中枢单位</span><b>' + esc(basis || '—') + '</b></div>';
  if (c.pivot_fallback && c.pivot_note) h += '<div class="op-flow"><div>' + esc(c.pivot_note) + '</div></div>';
  if (sa && sa.available) {
    var _ubZh = (sa.unit_basis === 'lower_segments') ? '次级别线段' : (sa.unit_basis === 'lower_pen_pivot' ? '次级别笔中枢' : '次级别走势类型');
    h += '<div class="op-flow"><div>严格中枢审计：' + _ubZh + ' ' + sa.units_n + ' 段，重算 ' + sa.pivots_n +
         ' 座；与近似中枢重合 ' + sa.matched_n + ' 座，严格独有 ' + sa.strict_only_n + ' 座，近似独有 ' + sa.approx_only_n + ' 座。</div>' +
         '<div>窗口 ' + esc(sa.scope_start || '—') + ' 起；' + esc(sa.note || '') + '</div></div>';
  } else {
    h += '<div class="op-flow"><div>严格中枢审计不可用：' + esc((sa && (sa.note || sa.reason)) || '未接次级别分析') + '。</div></div>';
  }
  var th = c.thresholds || {};
  var tv = function(x){ return (x === undefined || x === null) ? '—' : x; };
  h += '<div class="op-kv"><span>分级线</span><b>强背驰分级 · 面积比 ' + esc(String(tv(th.macd_area_ratio))) + ' · 变慢 ' + esc(String(tv(th.slow_ratio))) +
       ' · 回抽 ' + esc(String(tv(th.reenter_closes))) + ' 根收盘（只做分级参考，不参与判定）</b></div>';
  h += '<div class="op-flow"><div>背驰判据：' + esc(zhTerm(c.divergence_basis || 'macd_area+zero_axis')) +
       '；原文“力度”没有绝对数值，阈值可在设置页调整，改完下一次分析生效。</div></div>';
  if (c.gaps && c.gaps.length) {
    h += '<div class="op-flow"><div>仍然存在的口径缺口：</div>' + c.gaps.map(function(x){ return '<div>· ' + esc(zhTerm(x)) + '</div>'; }).join('') + '</div>';
  }
  return h + '</div>';
}

function rvOpExtrasHtml(d, kl, ctx, adv){
  var plan = ctx.plan, cands = ctx.cands || [];
  var nn = null;
  try { nn = niuniuCore(kl, (d && d.pens) || [], { window: bpWindowFor(d) }); } catch (e) { nn = null; }
  var h = '<div class="op-sec"><div class="op-sec-h">中枢位置路线 · 第三类买卖点</div>' +
          '<div class="op-route">' + esc(rvPivotRoute(plan, cands, adv, nn)) + '</div></div>';
  h += rvHoldFlowHtml(cands);

  var t0 = null, db = null;
  try { t0 = rvT0FromPlan(ctx, ctx.price, nn); } catch (e) { t0 = null; }
  try { db = computeDaban(kl, d); } catch (e) { db = null; }
  h += '<div class="op-sec"><div class="op-sec-h">T+0 · 短线打法（游资打板 / 低吸）</div>';
  if (t0 && t0.mode) {
    h += '<div class="op-kv"><span>T+0</span><b>' + esc(t0.mode) + '</b></div>';
    if (t0.reason) h += '<div class="op-flow"><div>' + esc(rvCutText(t0.reason, 76)) + '</div></div>';
  } else {
    h += '<div class="op-kv"><span>T+0</span><b>暂不生成</b></div>';
  }
  if (db && db.applicable) {
    h += '<div class="op-kv"><span>游资</span><b>' + esc(db.mode) + '</b></div>';
    h += '<div class="op-flow"><div>' + esc(db.stage) + ' ｜ ' + esc(db.role) + ' ｜ ' + esc(db.posAdvice) + '</div>' +
         '<div>' + esc(db.detail) + '</div>';
    /* v1.60.344 板别：10cm/20cm/30cm/ST 5cm 口径不通用（分析页也要给，别只在短打卡里） */
    if (db.board_note) h += '<div style="color:#b26a00">' + esc(db.board_note) + '</div>';
    /* v1.60.345 持有周期：按连板高度分档，越拿期望越低 */
    if (db.holdPlan) h += '<div style="display:block"><b>持有周期：</b>' + esc(db.holdPlan) + '</div>';
    if (db.hold_note) h += '<div style="display:block;font-size:11px;color:#888">' + esc(db.hold_note) + '</div>';
    h += '</div>';
  } else {
    h += '<div class="op-kv"><span>游资</span><b>不适用</b></div>';
    h += '<div class="op-flow"><div>' + esc((db && db.hint) || "无短线数据，打板/低吸不参与。") + '</div></div>';
  }
  h += '</div>';

  h += niuniuCardHtml(nn);
  h += caliberCardHtml(d);

  var mult = null;
  try {
    mult = rvMultPlans({
      ZG: plan.boxZG, ZD: plan.boxZD, GG: plan.boxGG, DD: plan.boxDD,
      kl: kl, price: ctx.price, priceSrc: ctx.priceSrc, cands: cands,
      struct: ctx.struct, stale: plan.stale, ma5: ctx.ma5, ma20: ctx.ma20
    });
  } catch (e) { mult = null; }
  if (mult) {
    /* v299：这张四档是另一份 rvMultPlans 直调，按同一上限压 */
    try {
      var _rc = (ctx.recChain && ctx.recChain.bias && isFinite(ctx.recChain.bias.cap)) ? Number(ctx.recChain.bias.cap) : null;
      if (_rc !== null) {
        var _hd = rvHoldOf(ctx.code);
        if (_hd) _rc = rvHoldCap(_hd, _rc, isFinite(ctx.price) ? ctx.price : null,
          { plan: { boxZD: plan.boxZD }, cands: cands }).cap;
        rvCapAdvise({ size: '' }, mult, { cap: _rc });
      }
    } catch (e) {}
    h += '<div class="op-sec"><div class="op-sec-h">四周期操作建议 · 主推 ' + esc(mult.primary) + '</div>';
    mult.items.forEach(function(it){
      h += '<div class="op-cyc"><span class="k" style="color:' + it.color + '">' + esc(it.k) + (it.on ? ' ●' : '') + '</span>' +
           '<span class="b">买 ' + esc(it.buy) + ' ｜ 止 ' + esc(String(it.stop)) + ' ｜ ' + esc(String(it.size).split("（")[0]) + '</span></div>';
    });
    h += '</div>';
  }
  return h;
}

function niuniuCardHtml(nn){
  if (!nn || !nn.ok) {
    return '<div class="op-sec"><div class="op-sec-h">公式共振 · 牛牛股</div>' +
      '<div class="op-flow"><div>' + esc((nn && nn.reason) || '数据不足，未计算。') + '</div></div></div>';
  }
  var buyTxt = nnHitText(nn, 'buy');
  var sellTxt = nnHitText(nn, 'sell');
  var h = '<div class="op-sec"><div class="op-sec-h">公式共振 · 牛牛股 2026-11-29 精简整合版</div>';
  h += '<div class="op-kv"><span>公式结论</span><b style="color:' + nn.color + '">' + esc(nn.grade) + '</b></div>';
  h += '<div class="op-kv"><span>买点</span><b>' + esc(buyTxt) + '</b></div>';
  h += '<div class="op-kv"><span>卖点</span><b>' + esc(sellTxt) + '</b></div>';
  h += '<div class="op-kv"><span>MACD 面积背驰</span><b>底背 ' +
    (nn.macd.bottomDivAge < 9000 ? nn.macd.bottomDivAge + ' 根前' : '—') + ' ｜ 顶背 ' +
    (nn.macd.topDivAge < 9000 ? nn.macd.topDivAge + ' 根前' : '—') + '</b></div>';
  h += '<div class="op-kv"><span>做T</span><b>' +
    (nn.t.add.hit ? 'T加 ' + nn.t.add.age + ' 根前' : '无 T加') + ' ｜ ' +
    (nn.t.reduce.hit ? 'T减 ' + nn.t.reduce.age + ' 根前' : '无 T减') + '</b></div>';
  h += '<div class="op-kv"><span>主力吸货</span><b>' +
    (isFinite(nn.accum.value) ? nn.accum.value.toFixed(2) : '—') +
    (nn.accum.lowZone ? '（近5根高位）' : '') + ' ｜ 疯牛马线 ' +
    (nn.accum.aboveBull ? '上方' : '下方') + '</b></div>';
  if (isFinite(nn.chip.mainPct)) {
    h += '<div class="op-kv"><span>筹码（量价近似）</span><b>主力 ' + nn.chip.mainPct.toFixed(1) + '% ｜ 获利25% ' +
      nn.chip.profit25.toFixed(0) + '% ｜ 获利35% ' + nn.chip.profit35.toFixed(0) + '%</b></div>';
  }
  h += '<div class="op-flow">';
  nn.reasons.slice(0, 5).forEach(function (r) { h += '<div>' + esc(r) + '</div>'; });
  h += '</div>';
  h += '<div class="op-meta">“窗口内”是回看窗口里的历史命中，不等于当前触发；公式结论与买点仍按当前触发评分。</div>';
  h += '<div class="op-meta">口径：引擎确认笔 + 公式形态；MACD 面积底背按公式9重算；' +
    '不吸收任何未来函数（不用「回看前值」「引用未来周期」「跳到下一根」这类写法）；获利筹码按成交量加权近似，不是通达信逐笔筹码的原值。</div>';
  h += '</div>';
  return h;
}

function rvOpConclusionCardHtml(d, kl, lvName, extra){  var ctx = rvCtxFromAnalysis(d, kl, lvName);
  if (!ctx) {
    return '<div class="card op-card" id="opConclusionCard"><h2>操作建议</h2>'
      + '<div class="op-kicker">操作结论</div>'
      + '<div class="op-stance" style="color:#888">暂不生成</div>'
      + '<div class="op-line">该级别没有有效中枢（笔/段不足），点位不可执行；先看下方详细分析，等结构成形。</div>'
      + '<div class="op-jump"><a href="#detailAnalysis">查看详细分析 ↓</a></div></div>';
  }
  var adv = rvAdviseFromStruct(ctx.plan, ctx);
  if (!adv) return '<div class="card op-card" id="opConclusionCard"><h2>操作建议</h2><div class="op-stance" style="color:#888">暂不生成</div></div>';
  var st = rvOpStance(adv, ctx);
  var plan = ctx.plan;
  var price = (ctx.price !== null && ctx.price !== undefined && isFinite(Number(ctx.price))) ? Number(ctx.price).toFixed(2) : "—";
  var tp = Number(adv.tp1).toFixed(2) + (adv.tp2 ? " → " + Number(adv.tp2).toFixed(2) : "");
  var trend = String((ctx.struct && (ctx.struct.effective_trend || ctx.struct.trend)) || "—");
  if (plan.pivotFallback === "seg_stale_pen" && isFinite(plan.boxZG)) {
    trend = trend.replace(/ZG\s*=\s*[\d.]+/g, "中枢上沿 " + Number(plan.boxZG).toFixed(4))
      + "（点位口径按最近笔中枢）";
  }
  var h = '<div class="card op-card" id="opConclusionCard"><h2>操作建议' + (lvName ? '（' + esc(lvName) + '）' : '') + '</h2>';
  h += '<div class="op-kicker">操作结论</div>';
  h += '<div class="op-stance" style="color:' + st.color + '">' + esc(st.key) + '</div>';
  h += '<div class="op-line">' + esc(st.line) + '</div>';
  /* v1.60.317 结构与证据：结构级别（周期≠级别）/ 证据等级 / 走势完成 / 数据跨度 */
  try {
    var _se = d.struct_evidence || {}, _sl = d.structure_level || {}, _td = d.trend_done || {}, _di = d.data_integrity || {};
    if (_se.grade || _sl.structural || _td.label) {
      h += '<div class="op-line" style="font-size:10.5px;color:#3c4043">结构级别 <b>' + esc(_sl.structural || '—') +
        '</b> ｜ 证据 <b>' + esc(_se.grade || '—') + '</b>：' + esc(_se.label || '—') +
        ' ｜ 走势' + esc(_td.label || '判不出') + '</div>';
      h += '<div class="op-line" style="font-size:9.5px;color:#8a6d3b">图表周期 ≠ 结构级别：' +
        esc((_sl.chart_period || (meta && meta.level) || '本图') + '只是观察窗口，级别由中枢递归自证') + '</div>';
      if (_se.grade === 'C' || _se.grade === 'D') {
        h += '<div class="op-line" style="font-size:10.5px;color:#b26a00">证据等级 ' + esc(_se.grade) + ' 的仓位限制：' + esc(_se.position_limit || '') + '</div>';
      }
    }
    var _zf = rvZeroPullOf(d, kl);
    if (_zf) {
      h += '<div class="op-line" style="font-size:10px;color:' + (_zf.usable ? '#3c4043' : '#b26a00') + '">级别适配（讲义 §6）：回抽度 <b>' +
        _zf.ratio + '</b>（' + esc(_zf.state) + '，最新中枢窗口 ' + _zf.bars + ' 根）' +
        (_zf.usable ? '' : '　本级越过零轴太多（>0.65），按讲义不适合用它分析，建议换相邻级别') + '</div>';
    }
    /* v1.60.321 均线系统（原文第11-15课）：飞吻/唇吻/湿吻 + 男上位/女上位 + 排列 */
    var _msy = d.ma_system || {};
    if (_msy.available && _msy.kiss) {
      var _kc = _msy.kiss === '飞吻' ? UP_C : (_msy.kiss === '唇吻' ? '#b26a00' : '#8a6d3b');
      h += '<div class="op-line" style="font-size:10px;color:' + _kc + '">均线系统：<b>' + esc(_msy.kiss) + '</b>（' +
        esc(_msy.ref && _msy.ref.gap_pct != null ? (Math.abs(_msy.ref.gap_pct)).toFixed(2) + '% ' + (_msy.ref.gap_pct <= 0 ? '已相交' : '未相交') : _msy.basis) +
        '）· ' + esc(_msy.arrange) + ' · ' + esc(_msy.pos_txt) + '</div>';
      h += '<div class="op-line" style="font-size:9.5px;color:#888">' + esc(_msy.note) + '　' + esc(_msy.why || '') + '</div>';
      /* v1.60.322 均线自证：本标的逐根状态的吻后表现（只用当根收盘入场，不含未来数据） */
      var _mks = d.ma_kiss_stats || {};
      if (_mks.available && _mks.rows && _mks.rows.length) {
        h += '<div class="op-line" style="font-size:9.5px;color:#5f6368">均线自证（本标的逐根）：' +
          _mks.rows.slice(0, 3).map(function(r){
            return esc(r.kiss) + (r.dir === 'up' ? '↑' : '↓') + ' ' + r.n + '根/' + (r.nInd || 0) + '样本 · 10根 ' +
              (r.ret10 == null ? '—' : (r.ret10 > 0 ? '+' : '') + Number(r.ret10).toFixed(2) + '%') +
              (r.cont10 == null ? '' : ' · 续' + Math.round(r.cont10 * 100) + '%');
          }).join(' ｜ ') +
          '　（续=顺笔再走1%；根数/样本差一个量级即重叠严重，只横比）</div>';
      }
      /* v1.60.323 原著第二节《均线构成的买卖系统》：均线一买/二买、一卖/二卖（只披露，不改判定） */
      var _mbs = d.ma_bs_system || {};
      if (_mbs.available) {
        var _one = function(x, nm){
          if (!x || !x.hit) return nm + ' 无';
          return nm + ' ' + String(x.date).slice(5) + ' ' + x.price + (x.stale ? '（过期' : '（') + x.ago + '根前）';
        };
        h += '<div class="op-line" style="font-size:9.5px;color:#5f6368">均线买卖（原著第二节）：' +
          _one(_mbs.one, '一买') + ' ｜ ' + _one(_mbs.two, '二买') + ' ｜ ' +
          _one(_mbs.one_sell, '一卖') + ' ｜ ' + _one(_mbs.two_sell, '二卖') +
          '<br>' + esc(_mbs.note) + '</div>';
      }
      /* v1.60.326 原文缺口补全：类二买形态 / 另类三买两档 / 未出三卖交叉验证 / S35 面积 / S66 趋势 / S65 背驰后 / C1 升级 / C2 错配 */
      var _v6 = d.v326, _bm6 = d.buy_point_modes || {};
      if (_v6) {
        var _s6 = [];
        var _sc6 = _bm6.second_class || {};
        if (_sc6.n) {
          _s6.push('类二买 完整<b>' + _sc6.complete_n + '</b>/上沿' + _sc6.edge_n + '/下沿' + _sc6.below_edge_n +
            '/外' + _sc6.outside_n + '（共' + _sc6.n + '；①上移+②DIF&lt;0 <b>' + _sc6.class2_n + '</b>）');
        }
        var _at6 = _bm6.alt_third || {};
        if (_at6.n) {
          _s6.push('另类三买 ≥2.0×<b>' + _at6.alt20_n + '</b>/1.5-2×' + _at6.alt15_n +
            '，离开段≥3笔 ' + _at6.struct_ok_n + '/' + _at6.n);
        }
        var _fl6 = _bm6.top_third_sell_filter || {};
        if (_fl6.pass_n != null && _fl6.n) {
          _s6.push('未出三卖 通过 ' + _fl6.pass_n + '/' + _fl6.n + '（后20根 ' +
            (_fl6.pass_win20 == null ? '—' : (_fl6.pass_win20 > 0 ? '+' : '') + (_fl6.pass_win20 * 100).toFixed(1) + '%') +
            (_fl6.edge_pt == null ? '，样本不足' : '，胜率差 ' + (_fl6.edge_pt > 0 ? '+' : '') + Number(_fl6.edge_pt).toFixed(1) + 'pt') +
            (_fl6.discriminative ? '，有区分度' : (_fl6.edge_pt == null ? '' : '，无区分度')) + '）');
        }
        var _ma6 = _v6.ma_cross_area || {};
        if (_ma6.valid) {
          _s6.push('均线相交面积 创新极值 ' + _ma6.n_new_extreme + ' 组中缩小 <b>' +
            (_ma6.shrink_share == null ? '—' : Math.round(_ma6.shrink_share * 100) + '%') + '</b>');
        }
        var _tr6 = _v6.trend_confirmed || {};
        if (_tr6.up_pair_n) {
          _s6.push('趋势确认 <b>' + (_tr6.confirmed ? '是' : '否') + '</b>（上移中枢 ' + _tr6.up_pair_n +
            '，三买 ' + _tr6.third_after_n + '，向上背驰 ' + _tr6.up_div_n + '）');
        }
        var _d6 = _v6.div_outcome3 || {};
        if (_d6.state && _d6.state !== '无趋势背驰') {
          var _why6 = String(_d6.why || '');
          _s6.push('背驰后 ' + esc(_d6.state) + (_d6.bars_after ? '（' + _d6.bars_after + '根后' +
            (_why6 ? '·' + esc(_why6.slice(0, 12)) : '') + '）' : ''));
        }
        var _up6 = _v6.pivot_upgrade || {};
        if (_up6.up_n) {
          _s6.push('中枢升级 ' + _up6.up_n + '/' + (_up6.pivot_n || 0) + ' 座' +
            ((_up6.approx && _up6.approx.length) ? '，最近≈' + esc(_up6.approx[_up6.approx.length - 1].level_pen) : ''));
        }
        if (_s6.length) {
          h += '<div class="op-line" style="font-size:9.5px;color:#5f6368">原文补全（v1.60.326）：' + _s6.join(' ｜ ') +
            '　<span style="color:#6d4c41">均按原文定义披露，不改买卖点判定</span></div>';
        }
        var _mm6 = _v6.level_mismatch || {};
        if (_mm6.hit) {
          h += '<div class="op-line" style="font-size:9.5px;color:#b00020">⚠ 级别错配（C2）：' + esc(_mm6.note) + '</div>';
        }
      }
      /* v1.60.327 教材缺口补全：S30 中枢状态→操作 / S47 时间之窗 / S75 反转式陷阱 / 台账字段数 */
      var _v7 = d.v327, _v8 = d.v328 || {};
      if (_v7) {
        var _s7 = [], _ps7 = _v7.pivot_state_ops || {}, _tw7 = _v7.time_window || {},
            _rt7 = _v7.reversal_trap || {}, _lg7 = _v7.ledger || {};
        if (_ps7.state) _s7.push('中枢状态 <b>' + esc(_ps7.state) + '</b>');
        if (_tw7.n) _s7.push('时间之窗 对称 ' + _tw7.sym_n + '/' + _tw7.n + '（' + (Math.round(_tw7.sym_share * 100)) + '%）' +
          (_tw7.valid ? '' : '（对数&lt;8，不给结论）'));
        var _tw8 = _v8.time_window_trend || {};
        if (_tw8.n >= 4) _s7.push('走势级对称 ' + _tw8.sym_n + '/' + _tw8.n + '（' + Math.round(_tw8.sym_share * 100) + '%）');
        else if (_tw8.seg_n) _s7.push('走势级段对不足 ' + (_tw8.n || 0) + ' 对');
        if (_rt7.verdict && _rt7.verdict !== '判不出') _s7.push('反转式 ' + esc(_rt7.verdict));
        if (_lg7.total) _s7.push('教义台账 ' + _lg7.mapped + '/' + _lg7.total + ' 条已落字段');
        if (_s7.length) {
          h += '<div class="op-line" style="font-size:9.5px;color:#5f6368">教材补全（v1.60.327/328）：' + _s7.join(' ｜ ') +
            (_rt7.basis ? '　<span style="color:#6d4c41">反转式口径=' + esc(_rt7.basis) + '</span>' : '') + '</div>';
        }
        if (_ps7.advice) {
          h += '<div class="op-line" style="font-size:9.5px;color:#5f6368">中枢状态策略（S30 · 图解 p.72）：' +
            esc(_ps7.advice) + '</div>';
        }
      }
    }
    var _bsA = (d.canon_supp && d.canon_supp.bs) || {};
    if (_bsA.best_v) {
      h += '<div class="op-line" style="font-size:10.5px;color:' + UP_C + '">二买三买重合 <b>' + _bsA.best_v +
        '</b> 处：回抽未回中枢、二买与三买同点成立（原文唯一可重合，最强 V 型）</div>';
    }
    if (_di.rows) {
      h += '<div class="op-line" style="font-size:9.5px;color:#888">数据：' + _di.rows + ' 根（' + esc((_di.first_date || '—') + ' → ' + (_di.last_date || '—')) +
        '），四价' + (_di.clean ? '自洽' : '异常 ' + _di.bad_rows + ' 根，结论不作数') + '</div>';
    }
  } catch (e) { console.warn('evidence line', e); }
  h += '<div class="op-grid">';
  h += '<div><span>方向 / 打法</span><b>' + esc(adv.style) + '</b></div>';
  h += '<div><span>现价</span><b>' + price + (ctx.priceSrc ? '<span style="display:inline;font-size:9px;color:#999">（' + esc(ctx.priceSrc) + '）</span>' : '') + '</b></div>';
  h += '<div><span>买区</span><b>' + esc(adv.buy) + '</b></div>';
  var _rTxt = "";
  try {
    var _bm = parseFloat((String(adv.buy).match(/[\d.]+/) || [])[0]);
    var _stp = Number(adv.stop), _tp1 = Number(adv.tp1);
    var _bTxt = String(adv.buy || "");
    /* 观望 / 不建仓没有真实入场价，算 R 没有意义 */
    if (_bTxt.indexOf("不建仓") < 0 && _bTxt.indexOf("观望") < 0 &&
        isFinite(_bm) && isFinite(_stp) && isFinite(_tp1) && _bm > _stp) {
      var _risk = (_bm - _stp) / _bm * 100, _R = (_tp1 - _bm) / (_bm - _stp);
      if (!(_tp1 > _bm)) {
        _rTxt = '<span style="display:inline;font-size:9px;color:#8a8a8a">　R 不适用（第一目标 ' + _tp1.toFixed(2) + ' 未高于买价 ' + _bm + '，按结构目标执行）</span>';
      } else if (_risk < 1) {
        _rTxt = '<span style="display:inline;font-size:9px;color:#b26a00">　R 不适用（止损距买价仅 ' + _risk.toFixed(2) + '%，风险过近）</span>';
      } else {
        _rTxt = '<span style="display:inline;font-size:9px;color:' + (_R >= 2.0 ? '#2e7d32' : '#b26a00') + '">　R ' +
          _R.toFixed(1) + ' 倍' + (_R >= 2.0 ? '（≥2.0：讲义 33% 胜率可保本）' : '（<2.0：讲义 33% 胜率打不平）') + '</span>';
      }
    }
  } catch (e) { _rTxt = ""; }
  h += '<div><span>止损 / 目标</span><b>' + Number(adv.stop).toFixed(2) + ' / ' + tp + '</b>' + _rTxt + '</div>';
  h += '<div><span>仓位</span><b>' + esc(adv.size) + '</b></div>';
  h += '<div><span>周期</span><b>' + esc(adv.cycle) + '</b></div>';
  h += '</div>';
  if (extra) h += '<div class="op-extra">' + esc(extra) + '</div>';
  var nnTop = null;
  try { nnTop = niuniuCore(kl, (d && d.pens) || [], { window: bpWindowFor(d) }); } catch (e) { nnTop = null; }
  var nnLine = niuniuTopLine(nnTop);
  if (nnLine) h += '<div class="op-extra">' + esc(nnLine) + '</div>';
  h += rvOpExtrasHtml(d, kl, ctx, adv);
  h += '<div class="op-meta">结构：' + esc(trend) + ' ｜ 锚定：' + esc(plan.pivotSrc || plan.box || "本级别中枢") + '</div>';
  h += '<div class="op-jump"><a href="#detailAnalysis">详细推导见下方「详细分析」↓</a></div>';
  h += '</div>';
  return h;
}

function rvRecChainHtml(rc){
  var h = '<h2>递归级别链 · 缠析口径</h2>';
  if (!rc || !rc.levels || !rc.levels.length) {
    return h + '<div style="font-size:11px;color:#999">本级别段数不足 3 段，无法上推：递归链以「次级别走势」为单位，至少 3 段才成链。</div>';
  }
  h += '<div style="font-size:9.5px;color:#888;line-height:1.6">' + esc(rc.method || '') + '</div>';
  var bz = rc.bias;
  if (bz && typeof bz.cap === 'number') {
    var bc = bz.cap === 0 ? '#b00000' : (bz.cap <= 2 ? '#b45309' : UP_C);
    h += '<div style="margin-top:5px;padding:4px 6px;background:#fafafa;border-left:3px solid ' + bc + ';border-radius:3px">' +
      '<div style="font-size:11.5px;font-weight:700;color:' + bc + '">结构仓位上限 ' + bz.cap + ' 成 · ' + esc(bz.bias) + '</div>' +
      '<div style="font-size:10px;color:#666;line-height:1.55">依据：' + esc(bz.basis || '') + '；' + esc((bz.why || []).join('；')) + '</div>' +
      ((bz.gate || []).length ? '<div style="font-size:10px;color:#b45309;line-height:1.55">' + esc(bz.gate.join('；')) + '</div>' : '') +
      '</div>';
  }
  rc.levels.forEach(function(L){
    h += '<div style="margin-top:6px;padding-top:5px;border-top:1px dashed #e5e5e5">';
    h += '<div style="font-size:11.5px"><b>第 ' + L.level + ' 级 · ' + esc(L.name) + '</b>' +
      '<span style="color:#999;font-size:10px"> ｜ ' + esc(L.unit) + ' ' + L.unit_n + ' ｜ 中枢 ' + L.pivot_n + ' 座' +
      ((L.expand && L.expand.length) ? (' ｜ <b style="color:#8a6d3b">扩张 ' + L.expand.length + ' 处</b>') : '') +
      ' ｜ 走势 <b>' + esc(L.trend) + '</b></span></div>';
    if (L.trend_why) h += '<div style="font-size:10px;color:#666;line-height:1.55">' + esc(L.trend_why) + '</div>';
    if (L.expand && L.expand.length) {
      h += '<div style="font-size:10px;color:#8a6d3b;line-height:1.6">扩张：' + L.expand.map(function(g){
        return '第' + (g.from + 1) + '–' + (g.to + 1) + '座 → ' + g.zd + '–' + g.zg + '（' + g.n + ' 座合并成高一级）';
      }).join('；') + '</div>';
    }
    var ps = L.pivots || [];
    if (ps.length) {
      var p = ps[0];
      h += '<div style="font-size:10px;color:#444;line-height:1.6">首座中枢 ' + p.zd + '–' + p.zg +
        '（' + (p.units == null ? '—' : p.units) + ' ' + esc(L.unit) + (p.start ? '，' + esc(p.start) + ' → ' + esc(p.end) : '') + '）' +
        (p.upgrade ? ' · <b style="color:#8a6d3b">构成 ' + p.units + ' ' + esc(L.unit) + '（≥9，按高一级看）</b>' : '') +
        (p.birth_at ? ' · <span style="color:#8a6d3b">出生 ' + esc(p.birth_at) + '</span>' : '') +
        (p.known_at ? ' · <span style="color:#8a6d3b">' + esc(p.known_at) + ' 才可知</span>' : ' · <span style="color:#8a6d3b">尚未确认</span>') + '</div>';
      if (ps.length > 1) {
        var q = ps[ps.length - 1];
        h += '<div style="font-size:10px;color:#444;line-height:1.6">最后一座 ' + q.zd + '–' + q.zg +
          (q.start ? '（' + esc(q.start) + ' → ' + esc(q.end) + '）' : '') +
          (q.open ? ' · <b style="color:#b45309">未闭合（仍在延伸）</b>' : (q.known_at ? ' · 可知 ' + esc(q.known_at) : ' · 未确认')) +
          (q.birth_kind === 'rebirth' ? ' · 新生' : (q.birth_kind === 'extend' ? ' · 延伸自上一座' : '')) +
          (q.upgrade ? ' · <b style="color:#8a6d3b">构成 ' + q.units + ' ' + esc(L.unit) + '（≥9，按高一级看）</b>' : '') + '</div>';
      }
    }
    if (L.zhongyin) {
      h += '<div style="font-size:10px;color:#b45309;line-height:1.6;margin-top:3px;background:#fffaf0;border-left:2px solid #b45309;padding:3px 6px;border-radius:3px">中阴：<b>' + esc(L.zhongyin.state) + '</b> —— ' + esc(L.zhongyin.why) + '。' + esc(L.zhongyin.action || '') + '</div>';
    }
    h += '<div style="font-size:9.5px;color:#888;line-height:1.55">末段 ' + esc(L.last_unit_end || '—') +
      (L.last_unit_known ? ' · 下一段完成才可知（' + esc(L.last_unit_known) + '）' : ' · 未确认') + '</div>';
    h += '</div>';
  });
  var zy = rc.zhongyin_cand;
  if (zy) {
    h += '<div style="margin-top:7px;padding-top:6px;border-top:1px solid #eadfd2">';
    h += '<div style="font-size:11.5px;font-weight:700;color:#333">中阴候选中枢 · 最后中枢之后的新区间</div>';
    h += '<div style="font-size:10px;color:#444;line-height:1.65">状态 <b style="color:' + (zy.formed ? UP_C : '#b45309') + '">' + esc(zy.state) + '</b>' +
      (zy.zd ? ' ｜ 候选区间 ' + zy.zd + '–' + zy.zg : '') +
      ' ｜ 之后已有 ' + zy.units_n + ' 段' +
      (zy.formed ? ' ｜ 延伸 ' + zy.extend_n + ' 段' : '') +
      (zy.formed_at ? ' ｜ 区间成立于 ' + esc(zy.formed_at) : '') + '</div>';
    if (zy.why) h += '<div style="font-size:10px;color:#666;line-height:1.55">' + esc(zy.why) + '</div>';
    var us = (zy.units || []).slice(0, 3);
    if (us.length) {
      h += '<div style="font-size:9.5px;color:#555;line-height:1.6;margin-top:2px">构成单位：' +
        us.map(function(u, i){ return (i ? '；' : '') + esc(u.cls) + ' ' + u.low + '–' + u.high + '（' + esc(u.start || '') + '→' + esc(u.end || '') + '，' + (u.known_at ? esc(u.known_at) + ' 可知' : '未确认') + '）'; }).join('') + '</div>';
    }
    if (zy.action) h += '<div style="font-size:10px;color:#b45309;line-height:1.6;margin-top:2px">' + esc(zy.action) + '</div>';
    var zs = rc.zhongyin_seq || [];
    if (zs.length) {
      h += '<div style="font-size:9.5px;color:#555;line-height:1.6;margin-top:3px">候选史：' + zs.map(function(x){
        var r = '第' + x.idx + '组 ' + (x.zd ? (x.zd + '–' + x.zg) : '—') + ' ' + esc(x.state);
        if (x.birth_at) r += '（出生 ' + esc(x.birth_at) + '）';
        if (!x.live) r += (x.extend_after ? '，3 段成立 + 延伸 ' + x.extend_after + ' 段' : '，3 段成立');
        else r += (x.units_n != null ? '，已有 ' + x.units_n + ' 段' : '');
        return r;
      }).join('；') + '</div>';
    }
    h += '</div>';
  }
  h += '<div style="font-size:9.5px;color:#888;line-height:1.55;margin-top:5px">' + esc(rc.note || '') + '</div>';
  return h;
}

function rvAdviseSetHtml(d, kl, lvName, tag, headLabel){
  var ctx = rvCtxFromAnalysis(d, kl, lvName);
  var hd = headLabel || "操作建议";
  if (!ctx) return '<div class="card"><h2>' + hd + (tag ? '（' + esc(tag) + '）' : '') + '</h2>' +
                   '<div style="font-size:11px;color:#999">该级别无有效中枢，无法生成操作建议。</div></div>';
  var adv = rvAdviseFromStruct(ctx.plan, ctx);
  var t0 = rvT0FromPlan(ctx, ctx.price);
  var h = '';
  h += '<div class="card"><h2>' + hd + (tag ? '（' + esc(tag) + '）' : '') + ' · 缠论结构</h2>' + rvAdviseBlockHtml(adv, hd) + '</div>';
  h += '<div class="card">' + rvMultHtml(adv && adv.mult) + '</div>';
  h += '<div class="card">' + rvRecChainHtml(d && d.rec_chain) + '</div>';
  h += '<div class="card"><h2>T+0 做T建议' + (lvName ? '（' + esc(lvName) + ' 级别中枢）' : '') + '</h2>' +
       rvT0Html(t0, "", ctx.price, ctx.priceSrc) + '</div>';
  return h;
}

function rvT0Html(t0, code, price, priceSrc){
  if (!t0) return '<div style="margin-top:4px;font-size:10px;color:#999">T+0 建议待结构数据（点重启结构计算后生成）</div>';
  /* 现价行：T+0 的买回区/卖出区都是相对现价说的话，不摆出现价看不出自己落在哪一段。
     中阴禁做T 的分支也要现价——正因为"不许动"，才更要看清现在离两侧区间多远。 */
  var tag = rvPriceTagHtml(null, price, priceSrc || "最新收盘");
  if (t0.ok === false) {
    return '<div style="margin-top:5px;padding:6px 8px;background:#fff8e1;border-left:3px solid #ef9a00;border-radius:4px;font-size:11px;color:#6d4c00">' +
      '<span style="font-weight:700">T+0 · ' + esc(t0.mode) + '</span>' +
      (tag ? '<div style="margin-top:2px">' + tag + '</div>' : '') +
      '<div style="color:#7a5b00;margin-top:2px">' + esc(t0.reason) + '</div></div>';
  }
  var h = '<div style="margin-top:5px;padding:6px 8px;background:#fff8e1;border-left:3px solid #ef9a00;border-radius:4px;font-size:11px;color:#4e3b00;line-height:1.55">';
  h += '<span style="font-weight:700;color:#8a5a00">T+0 · ' + esc(t0.mode) + '</span>';
  if (isFinite(t0.amp) && t0.amp > 0) h += ' <span style="color:#8a5a00;font-size:10px">近5日振幅 ' + t0.amp.toFixed(2) + '%</span>';
  if (tag) h += '<div style="margin-top:2px">' + tag + '</div>';
  h += '<div style="margin-top:2px">' + esc(t0.reason) + '</div>';
  if (t0.buyZone)  h += '<div>买回区：<b>' + esc(t0.buyZone) + '</b></div>';
  if (t0.sellZone) h += '<div>卖出区：<b>' + esc(t0.sellZone) + '</b></div>';
  if (t0.size)     h += '<div>仓位：<b>' + esc(t0.size) + '</b>　差价：<b>' + esc(t0.target || "1%~3%") + '</b></div>';
  h += '<div style="color:#8a6a00;font-size:10px;margin-top:2px">纪律：收盘前必须反向平掉保持底仓数量不变；一天不超过 1~2 次，失败 2 次当天停手</div>';
  h += '</div>';
  return h;
}

function rvReviewSummaryHtml(inp, sc, best, pos, rows, watch, avoid){
  var tone = best.key === "B" ? ["防守", "#b45309"] : (best.key === "C" ? ["顺势", "#0b6b38"] : ["结构优先", "#8e0000"]);
  var top2 = (watch || []).slice(0, 2).map(function(r){ return r.dir; });
  var bad2 = (avoid || []).slice(0, 2).map(function(r){ return r.dir; });
  var uni = (typeof RV_UNIVERSE !== "undefined" ? RV_UNIVERSE : []).filter(function(u){ return u && u.adv && !u.avoid; });
  var nnUni = uni.filter(function(u){ return u.nn && u.nn.ok && u.nn.bias === '买' && u.nn.buyHits.length; });
  nnUni.sort(function(a, b){ return (b.nn.score.net || 0) - (a.nn.score.net || 0); });
  var pick = nnUni[0] || uni[0] || null;
  var h = '<div class="card op-card" id="rvConclusionCard"><h2>复盘建议 · 今日与次日</h2>';
  h += '<div class="op-kicker">复盘结论</div>';
  h += '<div class="op-stance" style="color:' + tone[1] + '">' + tone[0] + '</div>';
  h += '<div class="op-line">基准情景「' + esc(best.name) + '」概率 ' + best.pct + '%；上证失守 ' + inp.low.toFixed(2) +
       ' 转情景B，量能跌破 1.5 万亿同步降档。</div>';
  h += '<div class="op-grid">';
  h += '<div><span>基准情景</span><b>' + esc(best.name) + '</b></div>';
  h += '<div><span>建议仓位</span><b>' + esc(pos) + '</b></div>';
  h += '<div><span>首选方向</span><b>' + esc(top2[0] || "无（观望）") + '</b></div>';
  h += '<div><span>次选 / 回避</span><b>' + esc(top2[1] || "—") + ' / ' + esc(bad2[0] || "无") + '</b></div>';
  h += '<div><span>风控线</span><b>上证 ' + inp.low.toFixed(2) + '</b></div>';
  h += '<div><span>涨停家数</span><b>' + inp.zt + ' 家</b></div>';
  h += '</div>';
  if (pick) {
    h += '<div class="op-route" style="margin-top:8px"><b>标的库首选</b>：' + esc(pick.name) + ' ' + pick.code +
         ' ｜ 买区 ' + esc(pick.adv.buy) + ' ｜ 止损 ' + Number(pick.adv.stop).toFixed(2) +
         ' ｜ 仓位 ' + esc(pick.adv.size) + '</div>';
    if (pick.nn && pick.nn.ok) {
      h += '<div class="op-route" style="margin-top:4px"><b>公式共振</b>：' +
        '<span style="color:' + pick.nn.color + ';font-weight:700">' + esc(pick.nn.grade) + '</span>' +
        ' ｜ 买点 ' + esc(nnHitText(pick.nn, 'buy')) +
        (pick.nn.macd.bottomRecent ? ' ｜ 底背 ' + pick.nn.macd.bottomDivAge + ' 根前' : '') +
        (pick.nn.t.add.hit ? ' ｜ T加 ' + pick.nn.t.add.age + ' 根前' : '') +
        ' ｜ 主力吸货 ' + (isFinite(pick.nn.accum.value) ? pick.nn.accum.value.toFixed(2) : '—') + '</div>';
    }
  } else {
    h += '<div class="op-route" style="margin-top:8px;color:#888">标的库尚未重建点位；先在详细分析里点「按缠论结构重建点位」。</div>';
  }
  h += '<div class="op-meta">方向打分基于当日涨停池行业分布 × 外盘/商品；情景概率与仓位为同一套规则。</div>';
  h += '<div class="op-jump"><a href="#rvDetail">详细推导见下方「详细分析」↓</a></div>';
  h += '</div>';
  return h;
}

function wfRowHtml(r){
  var disp = r.displayCode || String(r.code || "").replace(/^(sh|sz|bj)/i, "");
  var nm = String(r.name || "").trim();
  if (nm === disp || nm === String(r.code || "")) nm = "";
  var items = (r.wf && r.wf.items) ? r.wf.items.filter(function(x){ return x.pass || x.near; }) : [];
  var sec = r.sec || "";
  var focus = { code: r.code, period: "日线", win: 10, bars: r.bars, hits: [] };
  var fenc = encodeURIComponent(JSON.stringify(focus));
  return '<div style="border:1px solid #e4ded6;border-radius:10px;padding:8px 10px;margin-bottom:6px;background:#fff;box-shadow:0 1px 2px rgba(35,29,22,.04)">' +
    '<div><b>' + esc(nm || disp) + '</b>' + (nm && nm !== disp ? ' <span style="color:#888">' + esc(disp) + '</span>' : '') +
    (sec ? ' <span style="background:#eef4ff;color:#1a4b8c;border:1px solid #cfe0f7;border-radius:4px;padding:0 4px;font-size:10px;margin-left:2px">板块 ' + esc(sec) + '</span>' : '') +
    ' <span style="color:#333;margin-left:6px">' + (isFinite(r.price) ? r.price.toFixed(2) : "-") + '</span>' +
    ' <span style="color:#8e0000;cursor:pointer;margin-left:8px" data-bp-focus="' + esc(fenc) + '" onclick="bpOpenFromEl(this)">分析 ›</span></div>' +
    '<div style="margin-top:5px">' + items.map(bpWfBadge).join("") + '</div>' +
    '<div style="margin-top:3px;display:flex;flex-wrap:wrap;align-items:center">' + items.map(function(x){
      var strip = (typeof wfStepStrip === "function") ? wfStepStrip(x) : "";
      var mm = (typeof wfMeta === "function" && wfMeta(x.key)) || { short: x.key };
      return strip ? '<span style="margin-right:8px;white-space:nowrap">' + esc(mm.short || x.key) + ' ' + strip + '</span>' : "";
    }).join("") +
    ((items.some(function(x){ return x.key === "w1" && x.state === "candidate"; }))
      ? '<a style="font-size:10px;color:#9a5b00" href="javascript:;" onclick="wfAuFill(\'' + esc(String(r.code || "").replace(/^(sh|sz|bj)/i, "")) + '\')">补竞价数据 ›</a>' : "") +
    '</div>' +
    '<div style="font-size:10.5px;color:#7b818b;margin-top:3px">' + (r.bars || 0) + ' 根日线 · 末根 ' + esc(String(r.lastDate || "").slice(5)) +
    ((r.wf && r.wf.hits && r.wf.hits.length) ? ' · <span style="color:#137333;font-weight:600">命中 ' + r.wf.hits.length + ' 个</span>' : '') +
    (function(){
      /* v1.60.357：命中里有多少是「近 3 日内刚走完」，行尾一句话交代，避免当成当天信号 */
      var wl = (r.wf && r.wf.items ? r.wf.items : []).filter(function(x){ return x.pass && x.windowed; });
      if (!wl.length) return "";
      return ' · <span style="color:#5c7a63">其中近 3 日触发 ' + wl.length + ' 个（' +
        wl.map(function(x){ return esc(String(x.sigDate || "").slice(5)) + ' 完成'; }).join(' / ') + '）</span>';
    })() + '</div></div>';
}

function bpRowHtml(r, period, win){
  var disp = r.displayCode || String(r.code || "").replace(/^(sh|sz|bj)/i, "");
  var hits = r.hits || [];
  var wfItems = (r.wf && r.wf.items) ? r.wf.items.filter(function(x){ return x.pass || x.near; }) : [];
  var wfB = wfItems.map(bpWfBadge).join("");
  var h = hits.map(function(x){
    var pats = (x.pats || []).slice(0, 2).join("/");
    return '<span style="display:inline-block;background:#fff1f0;color:#8e0000;border:1px solid #f3c2bd;' +
      'border-radius:4px;padding:1px 5px;margin:0 4px 3px 0;font-size:11px">' + esc(x.label) +
      ' · ' + x.age + '根前' + (isFinite(x.price) ? ' · ' + x.price.toFixed(2) : '') +
      (pats ? ' · ' + esc(pats) : '') + '</span>';
  }).join("");
  var buyScore = r.nn && r.nn.score && isFinite(r.nn.score.buy) ? r.nn.score.buy : null;
  var focus = { code: r.code, period: period || "日线", win: win || r.win || 10, bars: r.bars,
    hits: (r.hits || []).map(function(x){ return { key:x.key, label:x.label, age:x.age, price:x.price, date:x.date || "", pats:x.pats || [], divAge:x.divAge }; }) };
  var fenc = encodeURIComponent(JSON.stringify(focus));
  return '<div style="border:1px solid #eee;border-radius:8px;padding:8px 9px;margin-bottom:6px;background:#fff">' +
    '<div>' + (r.name && r.name !== r.code
      ? '<b>' + esc(r.name) + '</b> <span style="color:#888">' + esc(disp) + '</span>'
      : '<b>' + esc(disp) + '</b>') +
    (r.sector ? ' <span style="background:#eef4ff;color:#1a4b8c;border:1px solid #cfe0f7;' +
      'border-radius:4px;padding:0 4px;font-size:10px;margin-left:2px">板块 ' + esc(r.sector) + '</span>' : '<span style="color:#bdbdbd;font-size:10px;margin-left:2px">板块未取到</span>') +
      ' <span style="color:#333;margin-left:6px">' + (isFinite(r.price) ? r.price.toFixed(2) : "-") + '</span>' +
      ' <span style="color:#8e0000;cursor:pointer;margin-left:8px" data-bp-focus="' + esc(fenc) + '" ' +
        'onclick="bpOpenFromEl(this)">分析 ›</span></div>' +
    '<div style="margin-top:5px">' + h + wfB + '</div>' +
    '<div style="font-size:11px;color:#666;margin-top:2px">' +
      (r.nn ? '公式：' + esc(r.nn.grade || "命中") + ' · 买分 ' + (buyScore == null ? "-" : buyScore)
            : '公式层不可用（' + esc(r.formulaReason || "样本不足") + '）· 本行仅战法命中') +
      ' · 末根 ' + esc(r.lastDate || "") +
      ' · 实到 ' + r.bars + ' 根' + (r.autoExtended ? '（自动回溯至 ' + (r.reqN || r.bars) + ' 根）' : '') + '</div></div>';
}

function rvPickSummaryHtml(ranked, picksBySector, withStocks, sectorList){
  var list = ranked || [];
  if (!list.length) {
    return '<div class="card op-card" id="pickConclusionCard"><h2>选股建议</h2>' +
      '<div class="op-kicker">选股结论</div><div class="op-stance" style="color:#888">暂不生成</div>' +
      '<div class="op-line">板块榜为空或尚未刷新；先点详细分析里的「刷新板块榜」，再扫描个股。</div></div>';
  }
  var rankList = (sectorList && sectorList.length) ? sectorList : list;
  var sc = rankList[0];
  var picks = [], cnt = 0;
  rankList.slice(0, 5).forEach(function(s){
    var arr = (picksBySector && picksBySector[s.code]) || [];
    cnt += arr.length;
    arr.forEach(function(st){ picks.push(st); });
  });
  var advPicks = picks.filter(function(st){ return st && st.adv; });
  var nnPicks = advPicks.filter(function(st){ return st.nn && st.nn.ok && st.nn.bias === '买' && st.nn.buyHits.length; });
  nnPicks.sort(function(a, b){ return (b.nn.score.net || 0) - (a.nn.score.net || 0); });
  var nnTop = nnPicks[0] || null;
  var first = nnTop || advPicks[0] || picks[0] || null;
  var stance = "观望", color = "#888", line = "";
  if (!withStocks) {
    stance = "待扫描"; color = "#5f6368";
    line = '板块「' + sc.name + '」热度第一（+' + sc.chg.toFixed(2) + '%）；尚未扫描个股，点详细分析里的「扫描并生成操作建议」。';
  } else if (!first) {
    stance = "观望"; color = "#b45309";
    line = '板块「' + sc.name + '」热度第一，但成分股没有满足条件的候选；当日不追，等下一次扫描。';
  } else if (nnTop) {
    stance = "公式共振"; color = "#8e0000";
    line = '板块「' + sc.name + '」热度第一；' + first.name + '（' + first.code + '）命中公式 ' +
      nnTop.nn.grade + '（' + nnTop.nn.buyHits.join('/') + '），优先按买区与止损执行。';
  } else if (first.adv && !/空仓|观望/.test(String(first.adv.style))) {
    stance = "可试单"; color = "#8e0000";
    line = '板块「' + sc.name + '」热度第一；' + first.name + '（' + first.code + '）结构可用，按买区与止损执行。';
  } else {
    stance = "等回踩"; color = "#b26a00";
    line = '板块「' + sc.name + '」热度第一；' + first.name + '（' + first.code + '）结构还不支持追高，等回踩买区。';
  }
  var h = '<div class="card op-card" id="pickConclusionCard"><h2>选股建议 · 热门板块与首选</h2>';
  h += '<div class="op-kicker">选股结论</div>';
  h += '<div class="op-stance" style="color:' + color + '">' + stance + '</div>';
  h += '<div class="op-line">' + esc(line) + '</div>';
  h += '<div class="op-grid">';
  h += '<div><span>热门板块</span><b>' + esc(sc.name) + ' +' + sc.chg.toFixed(2) + '%</b></div>';
  h += '<div><span>首选标的</span><b>' + (first ? esc(first.name) + ' ' + first.code : "无") + '</b></div>';
  h += '<div><span>现价</span><b>' + (first && rvPriceOf(first) ? rvPriceOf(first).toFixed(2) : "—") + '</b></div>';
  h += '<div><span>买区</span><b>' + (first && first.adv ? esc(first.adv.buy) : "—") + '</b></div>';
  h += '<div><span>止损 / 目标</span><b>' + (first && first.adv ? Number(first.adv.stop).toFixed(2) + ' / ' + Number(first.adv.tp1).toFixed(2) : "—") + '</b></div>';
  h += '<div><span>仓位 / 候选</span><b>' + (first && first.adv ? esc(first.adv.size) : "—") + ' / ' + cnt + ' 只</b></div>';
  h += '</div>';
  if (first && first.nn && first.nn.ok) {
    h += '<div class="op-route" style="margin-top:8px"><b>公式共振</b>：' +
      '<span style="color:' + first.nn.color + ';font-weight:700">' + esc(first.nn.grade) + '</span>' +
      ' ｜ 买点 ' + esc(first.nn.buyHits.join('/') || '无') +
      (first.nn.macd.bottomRecent ? ' ｜ 底背 ' + first.nn.macd.bottomDivAge + ' 根前' : '') +
      (first.nn.t.add.hit ? ' ｜ T加 ' + first.nn.t.add.age + ' 根前' : '') +
      ' ｜ 主力吸货 ' + (isFinite(first.nn.accum.value) ? first.nn.accum.value.toFixed(2) : '—') + '</div>';
  }
  if (first && first.reason) h += '<div class="op-route" style="margin-top:8px">入选理由：' + esc(rvCutText(first.reason, 90)) + '</div>';
      h += '<div class="op-meta">筛选：热度前 ' + (typeof LICX !== "undefined" ? (LICX.capText ? LICX.capText("scan_sector") : LICX.cap("scan_sector")) : 40) + ' 板块 → 剔除涨停/主力净流出/换手>25% → 主力净流入排序 → 日线结构点位。</div>';
  h += '<div class="op-jump"><a href="#pickDetail">逐只结构、图表与四周期见下方「详细分析」↓</a></div>';
  h += '</div>';
  return h;
}

function rvSecChipHtml(code, secName){
  var c6 = rvSec6(code);
  var nm = String(secName || "").trim() || rvSecOf(code);
  if (nm) rvSecPut(code, nm);
  var bg = nm ? "#eef4ff" : "#f5f5f5", fg = nm ? "#1a4b8c" : "#9e9e9e";
  var bd = nm ? "#cfe0f7" : "#e0e0e0";
  return ' <span class="chip rv-sec" data-rvsec="' + esc(c6) + '" style="background:' + bg +
         ';color:' + fg + ';border:1px solid ' + bd + ';font-size:10px">' +
         esc(nm ? ("板块 " + nm) : "板块未取到") + '</span>';
}

function rvAnaLinkHtml(code, period){
  if (!code) return "";
  return ' <span class="rv-ana" data-rvana="' + esc(code) + '" data-period="' + esc(period || "日线") +
         '" style="color:#8e0000;cursor:pointer;font-size:11px;margin-left:6px">分析 ›</span>';
}
