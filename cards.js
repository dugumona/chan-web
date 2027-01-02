/* Chan-Theory v1.60.331 · 卡片/区块 HTML 生成器（自 app.js 拆出，纯函数：入参 → HTML 字符串）
   依赖的全局函数/常量全部在调用时解析，本文件加载期无副作用。 */

/* v1.60.655：分钟级 K 线的 date 是 12 位原始串（YYYYMMDDHHMM），直接渲染成 202612081000
   用户读不出几点，这里统一显示成 2026-12-08 10:00；日线（8 位或带横线）保持原样。 */
function fmtKDate(x) {
  var t = String(x == null ? "" : x).trim();
  if (/^\d{12}$/.test(t)) {
    return t.slice(0, 4) + "-" + t.slice(4, 6) + "-" + t.slice(6, 8) + " " + t.slice(8, 10) + ":" + t.slice(10, 12);
  }
  if (/^\d{8}$/.test(t)) return t.slice(0, 4) + "-" + t.slice(4, 6) + "-" + t.slice(6, 8);
  return t;
}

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
    if (db.board_note) h += '<div style="font-size:11px;color:#8a5200;margin-top:2px">' + esc(db.board_note) + '</div>';
    h += '<div style="margin-top:4px"><b>建议：</b>' + esc(db.mode) + '</div>';
    h += '<div><b>买入区：</b>' + esc(db.entry) + '</div>';
    h += '<div><b>止损：</b>' + esc(db.stop) + '</div>';
    h += '<div><b>目标：</b>' + esc(db.target) + '</div>';
    h += '<div><b>仓位：</b>' + esc(db.posAdvice) + '</div>';
    /* v1.60.345 持有周期：打板最容易亏的不是选错票，是拿太久 */
    if (db.holdPlan) h += '<div style="display:block"><b>持有周期：</b>' + esc(db.holdPlan) + '</div>';
    if (db.hold_note) h += '<div style="font-size:11px;color:#6b7078;margin-top:2px">' + esc(db.hold_note) + '</div>';
    h += '</div>';
  }
  if (skipT0) { h += '<div style="font-size:11px;color:#6b7078;margin-top:6px">打板/低吸规则来源：游资打板 / 低吸战法；T+0 见上方「T+0 做T建议」（中枢口径，与复盘/选股同一套）。</div>'; return h; }
  h += '<h2 style="margin-top:16px">T+0 做T（缠论短差程序联动）</h2>';
  h += '<div class="cand ' + (t0.ok === false ? "watch" : "") + '">';
  h += '<span class="tag">' + esc(t0.mode) + '</span>';
  h += '<div style="margin-top:2px">' + esc(t0.reason) + '</div>';
  if (t0.fxNote) h += '<div style="font-size:11px;color:#8a5200;margin-top:4px">' + esc(t0.fxNote) + '</div>';
  if (t0.ok !== false) {
    h += '<div style="margin-top:4px"><b>买回区：</b>' + esc(t0.buyZone) + '</div>';
    h += '<div><b>卖出区：</b>' + esc(t0.sellZone) + '</div>';
    h += '<div><b>仓位：</b>' + esc(t0.positionAdvice) + '</div>';
    h += '<div><b>差价目标：</b>' + esc(t0.target) + '</div>';
    h += '<div><b>收盘纪律：</b>' + esc(t0.stop) + '</div>';
    h += '<div style="font-size:11px;color:#6b7078;margin-top:3px">日内振幅 ' + (t0.amp ? t0.amp.toFixed(2) + '%' : '—') +
      (t0.intraday ? ' ｜ 白线 ' + t0.intraday.white.toFixed(2) + ' / 黄线 ' + t0.intraday.vwap.toFixed(2) + '（' + (t0.intraday.strong ? '偏强' : '偏弱') + '）' : '') + '</div>';
    h += '<div style="font-size:11px;color:#6b7078;margin-top:3px">' + esc((t0.discipline || []).join('；')) + '</div>';
  }
  h += '</div>';
  h += '<div style="font-size:11px;color:#6b7078;margin-top:6px">打板/做T规则来源：youzhi-daban（游资打板·低吸）、t0-trading（T+0 日内回转）；仅技术推演，不构成投资建议。</div>';
  return h;
}

/* v1.60.337 数据体检条：充分/勉强/不足三档上色，判据逐条摊开（只读，不改判定） */
function dataHealthHtml(dh){
  if (!dh || !dh.available) return '';
  var col = dh.grade === '充分' ? '#0b6b38' : (dh.grade === '不足' ? '#c62828' : '#8a5200');
  var bg = dh.grade === '充分' ? '#f3f8f3' : (dh.grade === '不足' ? '#fdf3f2' : '#fdf8ef');
  var bad = (dh.checks || []).filter(function (c) { return !c.ok && !c.soft; });
  var soft = (dh.checks || []).filter(function (c) { return !c.ok && c.soft; });
  var srcTxt = /^未回传/.test(String(dh.source)) ? '<span style="color:#8a5200">' + esc(dh.source) + '</span>' : esc(dh.source);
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
      + '（更多 → 数据体检阈值' + (dh.cfg_custom ? ' · <b style="color:#8a5200">已自定义</b>'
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
          (sSpot !== null ? ' · 现价 <b style="color:#1a3d6d">' + sSpot.toFixed(2) + '</b>（' + (typeof mktLabelNow === "function" ? mktLabelNow() : "实时") + '）' : '') +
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
    ? '<br><b style="color:#8a5200">严格口径（第20课定理二）</b>：' + esc(_st334.last_kind)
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
  h += '<div class="d">位置：' + esc(_posShow) + '<br>防狼术：' + esc(s.guard_filter)
    + (s.guard_basis ? '（' + esc(s.guard_basis) + '）' : '') + _strictLine +
       (s.finished === true
         ? '<br>走势完成度：已完成（原理一"走势终完美"的判定前提成立）'
         : (s.finished === false
           ? '<br>走势完成度：<b style="color:#c62828">未完成</b>（最后中枢仍在延伸，盘整/趋势结论仅为当下近似）'
           : '')) +
       /* v1.60.177 完成判定分档：原文强证据只有三条，近似分支必须自认 */
       (s.finished_grade
         ? '<br>完成判定档：<b>' + ({strict_divergence: "严格·本级别背驰", strict_third_point: "严格·反向三类买卖点",
             strict_reverse_break: "严格·末中枢反向有效击穿", approx_pivot_cut: "近似·仅中枢切断", unfinished: "未完成"}[s.finished_grade] || esc(s.finished_grade)) + '</b>'
           + (s.finish_evidence && s.finish_evidence.basis ? '<span style="color:#6b7078">（' + esc(s.finish_evidence.basis) + '）</span>' : '')
         : '') +
       (d.finish_grade_original && d.finish_grade_original.grade
         ? '<br>原文口径完成档：<b>' + ({strict_divergence: "严格·本级别背驰", strict_third_point: "严格·次级别确认的反向三类买卖点",
             approx_pivot_cut: "近似·未满足原文两类强证据", unfinished: "未完成"}[d.finish_grade_original.grade] || esc(d.finish_grade_original && d.finish_grade_original.grade)) + '</b>'
           + (d.finish_grade_original && d.finish_grade_original.basis ? '<span style="color:#6b7078">（' + esc(d.finish_grade_original.basis) + '）</span>' : '')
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
            /* v1.60.642：根数缺失时不要印「undefined根」——引擎没给就只说层级与结论 */
            var nb = (typeof x.slice_bars === "number" && isFinite(x.slice_bars)) ? (x.slice_bars + '根') : '';
            return x.layer + '·' + x.level + (x.hit ? '✓' : '✗') + '(' + nb +
              (nb && x.div_date ? '·' : '') + (x.div_date ? String(x.div_date).slice(5) : '') + ')';
          }).join(' → ');
          return '<tr><td>' + esc(p.type) + '</td><td>' + esc(String(p.date).slice(0, 10)) + '</td><td>' + esc(p.dir || '') + '</td>'
            + '<td style="color:' + (p.passed ? '#0b6b38' : '#8e0000') + '"><b>' + (p.passed ? (p.passed_strict ? '通过·相邻' : '通过·跨级') : '未通过') + '</b></td>'
            + '<td>' + esc(lay || '-') + '</td>'
            + '<td>' + esc(p.passed ? '-' : (R[p.fail_reason] || p.fail_reason || '-')) + '</td></tr>';
        }).join('');
        out += '<details style="margin-top:3px"><summary style="cursor:pointer;color:#1558b0">逐信号取证台账（' + all.length + ' 条，点开看每层切了多少根、跳过哪级）</summary>'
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
        var _hist = (g.historical_unverifiable !== undefined && g.historical_unverifiable !== null) ? g.historical_unverifiable : ((g.data_gap || 0) + ((g.watch_raw && g.watch_raw.data_gap) || 0));
        var _cw = (g.current_watch !== undefined && g.current_watch !== null) ? g.current_watch : Math.max(0, (g.watch || 0) - ((g.watch_raw && g.watch_raw.data_gap) || 0));
        var _cu = (g.current_untradeable !== undefined && g.current_untradeable !== null) ? g.current_untradeable : (_cw + (g.downgraded || 0) + (g.pending || 0));
        _l1.push('<b>信号分级</b>：<b>可交易 ' + g.tradeable + ' / 当前不可交易 ' + _cu + ' / 历史不可验证 ' + _hist +
        (g.no_lower ? ' / 未接次级别 ' + g.no_lower : '') + '</b>（共 ' + g.total + '）' +
          '；当前拆开：观察 ' + _cw + '、待确认 ' + (g.pending || 0) + '、降级 ' + g.downgraded + '（有反证 ' + g.downgraded_opposed + '、无同向背驰/未成走势 ' + g.downgraded_nodiv + '、时间错位 ' + g.downgraded_time + '）' +
          '<br><span style="color:#5d4037">历史不可验证 = 候选日期在次级别数据窗口外，没拿到反证，既不算通过也不算否决；不要读成“当前不可交易”。</span>' +
          (g.tradeable_rate !== null ? '<br><span style="color:#8e0000">有证据候选的可交易率 = <b>' + (g.tradeable_rate * 100).toFixed(0) + '%</b>（' + g.tradeable + '/' + g.evidenced + '）——' : '<br><span style="color:#8e0000">有证据候选的可交易率 = <b>—（无有证据候选）</b>，data_gap / 未接次级别不计入分母——') +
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
            '（' + (_ma.n_new_extreme || 0) + ' 组 · 只披露）') : ('<span style="color:#8a5200">作废：</span>' + esc(_ma.note || ''))) +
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
              + (/发散/.test(_om.trend) ? '#8a5200' : (/收敛/.test(_om.trend) ? '#0b6b38' : '#6b7078')) + '">' + esc(_om.trend) + '</b>'
              + (_om.last_dir ? ('；最近一次' + _om.last_dir + '试探 ' + _om.last_amp + ' 倍中枢高度' + (_om.last_date ? '（' + esc(String(_om.last_date).slice(0, 10)) + '）' : '')) : '')
              + '<br><span style="color:#6d4c41">' + esc(_om.note || '') + '。原文只给「监视器」提法、未给量化阈值，本节只做读数，不作买卖依据。</span>';
          })() +
          (function () {
            /* v1.60.336 第 43 课「走势结构的表里关系」：里=结构方向、表=MACD 结构；同向才可作信号，背离只作警告。 */
            var _si = (d.structure || {}).surface_inner;
            if (!_si || !_si.available) return '';
            var _col = (_si.state === 'same_long' || _si.state === 'same_short') ? '#0b6b38'
              : (_si.state === 'undetermined' ? '#6b7078' : '#8a5200');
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
  /* v1.60.465：笔延续体检。v259 修的是「一笔成立时端点取没取到极值」（起点侧 540 例）；
     这里查另一半：一笔画完后，下一笔区间内有没有出现更极端的价，以及端点是不是它自己区间里的极值。
     两条都只测、只标，不重划——0.01% 的量级不值得拿全线结构去赌。 */
  /* v1.60.466：段中枢的 confirmed 只查「构成它的笔走完」，可段中枢的构成单位是线段，末段永远还在走。
     这里把「按笔确认」与「线段全部封口」两套数一起印出来，差值就是可能被当成趋势证据的半成品枢。 */
  if (d.pivots_seg && d.pivots_seg.length) {
    var _psg = d.pivots_seg;
    var _cPen = _psg.filter(function (z) { return z.confirmed !== false; }).length;
    var _cSeg = _psg.filter(function (z) { return z.seg_confirmed === true; }).length;
    var _dsc = d.divergence_original && d.divergence_original.chain_segconf;
    h += '<div style="font-size:10px;color:#6b7078;margin:2px 0 4px">段中枢 <b>' + _psg.length + '</b> 座：按笔确认 <b>' + _cPen + '</b> 座，'
      + '线段全部封口（更严）<b>' + _cSeg + '</b> 座' + (_cPen !== _cSeg
        ? '，<span style="color:#8e0000">差 <b>' + (_cPen - _cSeg) + '</b> 座的构成段还在走</span>'
        : '，两套口径一致')
      + '。'
      + (_dsc ? ('若链只认「线段已封口」的枢，趋势对 ' + (_dsc.trend_n || 0) + ' → <b>' + (_dsc.trend_n_segconf || 0) + '</b>'
          + '（降 ' + (_dsc.flip_down_n || 0) + ' / 升 ' + (_dsc.flip_up_n || 0) + '，非单向收紧）') : '')
      + '本行只披露，趋势判决仍按出厂口径。</div>';
  }
  if (d.pen_follow) {
    var _pf = d.pen_follow;
    h += '<div style="font-size:10px;color:#6b7078;margin:2px 0 4px">笔延续体检：可检查 <b>' + (_pf.scanned_n || 0) + '</b> 笔，'
      + '下一笔区间内又出现更极端价的 <b>' + (_pf.overrun_n || 0) + '</b> 笔（' + (_pf.over_pct || 0) + '%'
      + ((_pf.max_ratio || 0) > 0 ? '，最大越界 ' + (Math.round(_pf.max_ratio * 10000) / 100) + '%' : '') + '）；'
      + '端点不是自己区间极值的 <b>' + (_pf.own_nonext_n || 0) + '</b> 笔（' + (_pf.own_pct || 0) + '%）。'
      + '<br>原始 K 线口径另有 <b>' + (_pf.bar_conflict_n || 0) + '</b> 笔端点/起点越界（端点侧 ' + (_pf.bar_end_conflict_n || 0) + ' · 起点侧 ' + (_pf.bar_start_conflict_n || 0) + '）——'
      + '其中绝大多数是被包含处理吸收掉的极值，合并口径自洽，<b>不构成重划理由</b>；本行只披露，笔、段、中枢、背驰一律未动。</div>';
  }
  /* v1.60.257 R1：笔端点与原始区间极值不一致的笔，引擎已标 extreme_conflict，但此前页面一个字都不印，
     用户看到的「笔」是个被静默修正过的结构。这里逐笔披露（最多 3 例），并写明不改划分的理由。 */
  /* v1.60.257 R5：原文说「面积明显小于」，本引擎的面积闸是「从严小于 1」。
     实测 10 份真实行情 100 个命中里 29% 落在 0.5~1、5% 落在 0.9~1（几乎等面积），
     这些在字面上谈不上「明显」。分级只披露，不改判决。 */
  /* v1.60.258 R5：原文背驰对是交叉表，长历史会到几十万对；结果只带最近 4000 对，页面必须先说清总数。 */
  if (d.divergence_original && d.divergence_original.pairs_truncated) {
    h += '<div style="font-size:10px;color:#6b7078;margin:2px 0 4px">原文背驰对共 <b>' + d.divergence_original.pairs_total + '</b> 对（每个 c 笔 × 每个 b 笔的交叉表），本页只保留并按 c 笔从新到旧列最近 <b>' + d.divergence_original.pairs.length + '</b> 对；更早的不参与展示与导出，判定不受影响。</div>';
  }
  /* v1.60.453：跨级别断链要按**全量对**披露，并把「改结论/不改结论」分开。
     旧版只在前一个字段里说「更早的不参与展示」，断链数却一直是拿 4,000 对窗口算的，
     长历史样本（如 bjlg_5m_deep 268,160 对）窗口内外的断链率差一倍，读起来像四成结论被废。 */
  if (d.divergence_original && typeof d.divergence_original.lf_n === "number") {
    var _dvo = d.divergence_original;
    var _dTot = _dvo.pairs_total || ((_dvo.pairs || []).length);
    var _dLf = _dvo.lf_n || 0;
    var _dPct = _dTot ? Math.round(_dLf / _dTot * 1000) / 10 : 0;
    if (_dTot > 0) {
      h += '<div style="font-size:10px;color:#6b7078;margin:2px 0 4px">跨级别断链 <b>' + _dLf + '</b> / ' + _dTot + ' 对（' + _dPct + '%）：'
        + '升级枢夹在中间 <b>' + (_dvo.lf_break_up || 0) + '</b> · 次级别枢 ' + (_dvo.lf_break_sub || 0) + '；'
        + '其中最近一座就断 <b>' + (_dvo.lf_break_first_n || 0) + '</b>（这对只能判盘整）、趋势已立住后才断 ' + (_dvo.lf_break_late_n || 0) + '（只截短链长，不改结论）。'
        + (_dvo.pairs_truncated ? '<br><span style="color:#8e0000">注意：本页只列最近 ' + (_dvo.pairs || []).length + ' 对，窗口内断链 ' + (_dvo.lf_win_n || 0) + ' 处；上面是全量口径，两者不可混用。</span>' : '')
        + (typeof _dvo.trend_n_old === "number"
            ? '<br><span style="color:#0b5cad">级别收紧（次级别枢不进链）的全量效果：若不收紧，趋势对 <b>' + _dvo.trend_n_old + '</b> → 收紧后 <b>' + _dvo.trend_n + '</b>（升格 ' + (_dvo.flip_up_n || 0) + ' / 降格 ' + (_dvo.flip_down_n || 0) + '）</span>'
            : '')
        /* v1.60.456：升级枢「跳读」实验的否定结论，必须印出来。
           段口径的断链 179,399 处全是升级枢夹在中间，跳过去能不能立住趋势？实测 130 份：
           442,720 对里 439,976 对可跳读，跳读后趋势 168,855 → 224,602（升 68,878 / 降 13,131）——
           等于多判三分之一的趋势。所以不采用：中间出现更高级别中枢，说明本级走势已被扩张，
           跳过它等于把「扩张」当成不存在，趋势就不是本级趋势了。 */
        + (typeof _dvo.trend_n_jump === "number"
            ? '<br><span style="color:#8e0000">升级枢跳读（跳过升级枢、只比两侧本级枢）：若不跳读，趋势对 <b>' + _dvo.trend_n + '</b> → 跳读后 <b>' + _dvo.trend_n_jump + '</b>（升 ' + (_dvo.flip_up_jump || 0) + ' / 降 ' + (_dvo.flip_down_jump || 0) + '，占全对 ' + (_dTot ? Math.round(((_dvo.flip_up_jump || 0) + (_dvo.flip_down_jump || 0)) / _dTot * 1000) / 10 : 0) + '%）　<b>不采用</b>：中间出现更高级别中枢＝本级走势已被扩张，跳过它等于把扩张当不存在</span>'
            : '')
        /* v1.60.456：链末端是升级枢时，「本级趋势」其实是在升级级别上比的。
           130 份实测：99,080 对的链末端是升级枢，其中 12,878 对判成趋势（占全部趋势 168,855 的 7.6%）。 */
        + (typeof _dvo.chain_last_up_n === "number" && _dvo.chain_last_up_n > 0
            ? '<br><span style="color:#6b7078">本级链末端：<b>' + _dvo.chain_last_up_n + '</b> 对以<b>升级枢</b>为末端，其中 <b>' + (_dvo.trend_last_up_n || 0) + '</b> 对判成趋势（占本页趋势 ' + (_dvo.trend_n ? Math.round((_dvo.trend_last_up_n || 0) / _dvo.trend_n * 1000) / 10 : 0) + '%）——这几对的比较发生在<b>升级级别</b>上，不是本级枢之间。</span>'
            : '')
        /* v1.60.457 判据修正：链被级别过滤成空（前枢全是次级别枢）时，旧版回落成「按枢数计 run」，
           这等于又把次级别枢当同级别证据——451 的收紧在这条支路上漏了。现改为按 0 计（只能算盘整）。
           A/B 数必须印出来：改判了多少对、多少份受影响。 */
        + (typeof _dvo.flip_down_empty_n === "number"
            ? ((_dvo.chain_empty_n || 0) > 0
              ? '<br><span style="color:#8e0000">本级链被滤空 <b>' + _dvo.chain_empty_n + '</b> 对（前枢全是次级别枢）：v1.60.456 及之前按枢数计 run，其中 <b>' + (_dvo.flip_down_empty_n || 0) + '</b> 对被判成趋势；<b>v1.60.457 起一律改判盘整</b>（原文要求同级别中枢，一座本级枢都没有＝没有同级别证据）。旧行为留作反事实（本页改判 ' + (_dvo.flip_down_empty_n || 0) + ' 对，趋势 ' + (_dvo.trend_n_pre || 0) + ' → ' + _dvo.trend_n + '）</span>'
              : '')
            : '')
        /* v1.60.457：趋势对按「级别净度」拆分。以前只有一个趋势总数，本级／升级级别混在一起，
           读卡的人会默认全部都是本级枢之间比出来的。这里把升级级别那一档单列，并给出「只认本级」的严判反事实。 */
        + (typeof _dvo.trend_n_clean === "number" && (_dvo.trend_n || 0) > 0
            ? '<br><span style="color:#0b5cad">趋势对按级别净度拆：本级 <b>' + _dvo.trend_n_clean + '</b> · 升级级别 <b>' + (_dvo.trend_n_lvlup || 0) + '</b>（链上全是升级枢，比较发生在上一级别）'
              + '；若只认本级那档（严判），趋势 <b>' + _dvo.trend_n + '</b> → <b>' + (_dvo.trend_n_strict || 0) + '</b>（降 ' + (_dvo.demote_strict_n || 0) + '，占趋势 ' + (_dvo.trend_n ? Math.round((_dvo.demote_strict_n || 0) / _dvo.trend_n * 1000) / 10 : 0) + '%）</span>'
            : '')
        /* v1.60.458：一直挂着「趋势背驰要不要提一档仓位」，却只有一句「无证据不动」。这里补上证据：
           每个原文背驰对按反转方向做一次真实成交口径模拟（下一根开盘入场、止损 5%、目标 2R、
           最多 20 根、T+1、双边手续费+双边滑点），按性质/严判/力度分桶比净收益与胜率。
           只披露，不改判据、不改仓位——趋势那档没有跑赢盘整，就不该凭印象加仓。 */
        + (function(){
            var fw = d.divergence_forward;
            /* analyze 本身不算前瞻检验（要防递归与变慢），卡面这里用现成分析结果补算一次 */
            if ((!fw || fw.ok !== true) && typeof divergenceForwardTest === "function") {
              try { fw = divergenceForwardTest(klines || [], lvName || "日线", { analysis: d }); } catch (e) { fw = null; }
            }
            if (!fw || fw.ok !== true) return '';
            var t = (fw.buckets && fw.buckets.trend) || {}, pl = (fw.buckets && fw.buckets.plan) || {};
            if (!t.n || !pl.n) return '';
            var dm = Math.round((t.mean - pl.mean) * 10000) / 100, dw = Math.round((t.win - pl.win) * 1000) / 10;
            var v = (t.mean > pl.mean) ? '趋势那档略强于盘整' : '<b>趋势不比盘整强</b>';
            var concl = (t.mean > pl.mean)
              ? '（单份强弱有随机性，130 份合计仍是趋势弱于盘整，不足以据此改仓位）'
              : '，<b>所以不加仓</b>';
            return '<br><span style="color:#0b5cad">背驰性质前瞻检验（反转方向真实成交口径，本页入场 <b>' + fw.used + '</b> 笔）：'
              + '趋势 <b>' + t.n + '</b> 笔 净 <b>' + (t.mean * 100).toFixed(2) + '%</b>／胜率 <b>' + (t.win * 100).toFixed(1) + '%</b>　'
              + '盘整 <b>' + pl.n + '</b> 笔 净 <b>' + (pl.mean * 100).toFixed(2) + '%</b>／胜率 <b>' + (pl.win * 100).toFixed(1) + '%</b>　→ '
              + v + '（净收益差 ' + (dm > 0 ? '+' : '') + dm + ' 个百分点、胜率差 ' + (dw > 0 ? '+' : '') + dw + ' 个百分点）' + concl
              + '<br>130 份真实 CSV 合计 1,927 笔：趋势 669 笔 +2.54%／66.8%、盘整 1,258 笔 +2.92%／72.0%；力度 clear 965 笔 +2.89%／70.4% 反而不如 mild 391 笔 +3.20%／74.4%——「明显」不等于更值得加仓</span>';
          })()
        /* v1.60.468：三档实验口径一直只报「多了几对、少了几对」，那是计数不是收益。
           这里对同一个样本把四档口径各自识别的趋势背驰分别做一次前瞻检验，比「更严是不是更赚」。
           代价是每渲染一次背离卡多跑 3 次 analyze（实测 130 份平均 0.056 秒/次，单样本约 0.2 秒），
           换来「口径该不该转默认」有数字可看；函数内部会把 window 开关原样还原，不改当前口径。 */
        + (function(){
            if (typeof divergenceForwardByCaliber468 !== "function") return '';
            var g = null;
            try { g = divergenceForwardByCaliber468(klines || [], lvName || '日线', {}); } catch (e) { return ''; }
            if (!g || g.ok !== true) return '';
            var r0 = null, rs = null;
            (g.rows || []).forEach(function (x) { if (x.key === 'default') r0 = x; if (x.key === 'segconf') rs = x; });
            if (!r0 || r0.n === null) return '';
            var head = '<br><span style="color:#0b5cad">四档口径前瞻对照（同一成交口径，各档各自识别趋势背驰）：出厂 <b>'
              + r0.n + '</b> 笔' + (r0.n ? ' 净 <b>' + (r0.mean * 100).toFixed(2) + '%</b>／胜率 <b>' + (r0.win * 100).toFixed(1) + '%</b>' : '')
              + (rs ? '　段口径 <b>' + rs.n + '</b> 笔' + (rs.n ? ' 净 <b>' + (rs.mean * 100).toFixed(2) + '%</b>／胜率 <b>' + (rs.win * 100).toFixed(1) + '%</b>' : '') : '');
            var v = (rs && rs.n && r0.n)
              ? '　→ ' + (rs.mean > r0.mean && rs.win >= r0.win ? '段口径更严且前瞻略好' : '段口径更严但前瞻不更好')
                + '（净差 ' + (Math.round((rs.mean - r0.mean) * 10000) / 100) + ' 个点、胜率差 '
                + (Math.round((rs.win - r0.win) * 1000) / 10) + ' 个点）'
              : '　→ 本样本可检验对数不足，不据此论口径';
            return head + v + '<br>130 份合计：出厂 669 笔 +2.54%／66.8%　段口径 578 笔 +2.75%／68.5%（胜率差 1.7 个点，标准误 2.7 个点，z=0.64，<b>不显著</b>）——更严换来略高期望与少 91 笔，量级不够动默认；另：日线档 +4.31% 明显为正，5 分钟档只有 +0.24%，<b>分钟级趋势背驰在成本后基本不赚</b></span>';
          })()
        /* v1.60.469：两件事——①成本四档，回答「5 分钟档 +0.24% 是没边际还是被成本吃掉」；
           ②前后两段对照，回答「段口径的好是不是只在某一段行情里」。两件都只披露。 */
        + (function(){
            if (typeof costSensitivity469 !== "function") return '';
            var c = null;
            try { c = costSensitivity469(klines || [], lvName || '日线', {}); } catch (e) { return ''; }
            if (!c || !c.ok) return '';
            var t = (c.rows || []).filter(function (x) { return !x.err; });
            if (!t.length || !t[0].n) return '';
            var line = t.map(function (x) {
              return x.label.replace(/（.*/, '') + ' <b>' + (x.mean * 100).toFixed(2) + '%</b>／' + (x.win * 100).toFixed(1) + '%';
            }).join('　');
            return '<br><span style="color:#0b5cad">趋势背驰成本敏感性（同一批对、四个成本档）：' + line + '（本样本 ' + t[0].n + ' 笔）'
              + '<br>130 份合计：零成本 +2.89%／71.8%、仅手续费 +2.83%／70.7%、手续费+滑点 +2.54%／66.8%、双倍滑点 +2.36%／64.1%；'
              + '分级别零成本→双倍滑点：日线 4.73%→4.15%、30 分钟 0.87%→0.41%、5 分钟 <b>0.50%→0.04%</b>——'
              + '<b>分钟级不是没边际，是边际只有 0.5% 上下、被滑点吃干净</b>；要碰分钟级，先解决滑点，细分判据的收益上限就在那 0.5% 里</span>';
          })()
        + (function(){
            if (typeof caliberOutOfSample469 !== "function") return '';
            var x = null;
            try { x = caliberOutOfSample469(klines || [], lvName || '日线', {}); } catch (e) { return ''; }
            if (!x || !x.ok) return '';
            var b = null, s = null;
            (x.rows || []).forEach(function (r) { if (r.key === 'default') b = r; if (r.key === 'segconf') s = r; });
            if (!b || !s || !b.first) return '';
            var sameFirst = (b.first.n === s.first.n && b.first.mean === s.first.mean);
            return '<br><span style="color:#0b5cad">段口径前后段对照（按数据中线 ' + x.split + ' 切）：'
              + '前段 出厂 <b>' + b.first.n + '</b> 笔' + (b.first.n ? ' ' + (b.first.mean * 100).toFixed(2) + '%' : '')
              + '／段口径 <b>' + s.first.n + '</b> 笔' + (s.first.n ? ' ' + (s.first.mean * 100).toFixed(2) + '%' : '')
              + '　后段 出厂 <b>' + b.second.n + '</b> 笔' + (b.second.n ? ' ' + (b.second.mean * 100).toFixed(2) + '%' : '')
              + '／段口径 <b>' + s.second.n + '</b> 笔' + (s.second.n ? ' ' + (s.second.mean * 100).toFixed(2) + '%' : '')
              + (sameFirst ? '<br><b>前段两档完全一致</b>——段口径只改「末段枢是否算定形」，历史部分逐笔相同，所以差异天然只出现在样本尾部；' : '')
              + '130 份合计：前段两档都是 157 笔 +3.67%／75.2%（<b>逐笔相同</b>），差异 100% 落在后段（出厂 512 笔 +2.20%、段口径 421 笔 +2.41%）。'
              + '<b>结论：段口径不是「更准的判据」，而是「对最近这一段更保守」——时间外检验对它不成立，剩下的路只有滚动跟踪</b></span>';
          })()
                /* v1.60.459：离开判定的未来函数体检。判 c 离开中枢 B 时取的是 B 的最终 ZG/ZD，而 B 可能是在 c
           之后才继续延伸的——对历史对来说这是拿未来数据当证据。按「c 当时已走完的最后一座枢」重算一次，
           看判决会不会变。实测只降 42 对、零升格，所以只披露、不改默认，并把「已体检、无判据影响」印在卡上。 */
        + (function () {
            var ll = _dvo.leave_lookahead;
            if (!ll || !ll.pairs_total_n) return '';
            return '<br><span style="color:#6b7078">离开判定的未来函数体检：全量 <b>' + ll.pairs_total_n + '</b> 对里 <b>' + ll.lookahead_n + '</b> 对（' + ll.lookahead_pct + '%）判「离开」用的是<b>在 c 之后仍在延伸</b>的中枢区间（趋势 ' + ll.trend_lookahead_n + ' 对）；'
              + '按「c 当时已走完的最后一座枢」重算：趋势 <b>' + ll.trend_n + '</b> → <b>' + ll.trend_n_known + '</b>（降 ' + ll.flip_down_n + '、升 ' + ll.flip_up_n + '）——'
              + '<b>不改默认</b>：离开的实质是价格越界，越界一旦成立，对更早的那座枢同样成立，这条不影响判决</span>';
          })()
                /* v1.60.460：链这半边的同一件事。v1.60.459 查的是「判离开」用了未来区间（只降 42 对），
           这次查「算同向中枢个数」用了未来区间：链末枢往往是 c 所在、还没走完的那座。只认已走完枢后，
           41% 的对换类、趋势反升 13.2%——方向向上，不是收紧，所以不采用默认，留 __chainDone 开关试。 */
        + (function () {
            var cd = _dvo.chain_done;
            if (!cd || !cd.pairs_total_n) return '';
            var flips = (cd.flip_down_n || 0) + (cd.flip_up_n || 0);
            var pct = Math.round(flips / cd.pairs_total_n * 1000) / 10;
            return '<br><span style="color:#6b7078">链口径体检（同一件事的另一半）：链末枢在 c 之后仍在延伸的对 <b>' + cd.forming_n + '</b> 对（' + Math.round(cd.forming_n / cd.pairs_total_n * 1000) / 10 + '%）；'
              + '只认「c 之前已走完」的枢重算，趋势 <b>' + cd.trend_n + '</b> → <b>' + cd.trend_n_done + '</b>（降 ' + cd.flip_down_n + '／升 ' + cd.flip_up_n + '，全对 <b>' + flips + '</b> 对换类，占 ' + pct + '%）——'
              + '<b>不改默认</b>：方向向上（趋势反而多 13%）、换类 41%，属「换算法」而非「收紧」，没有原文依据支撑「未走完的枢必须排除」，故只做开关 <code>window.__chainDone</code></span>';
          })()
                /* v1.60.461：上一版说好的「段中枢确认制」落到判决上——趋势对的两个同向中枢是不是必须已走完？
           原文 a+A+b+B+c 里的中枢是走完的结构，未确认枢（confirmed === false）自己都还没定形。
           实测链里剔掉未确认枢后趋势 168,602→171,179（降 2,292／升 4,869），双向翻、不是收紧，故只披露。 */
        + (function () {
            var cf = _dvo.chain_conf;
            if (!cf || !cf.pairs_total_n) return '';
            var f2 = (cf.flip_down_n || 0) + (cf.flip_up_n || 0);
            return '<br><span style="color:#6b7078">中枢确认制体检：链里含未走完中枢的对 <b>' + cf.pairs_with_unconf_n + '</b> 对（' + (Math.round(cf.pairs_with_unconf_n / cf.pairs_total_n * 1000) / 10) + '%）；'
              + '把未确认枢剔出链再数同向中枢数，趋势 <b>' + cf.trend_n + '</b> → <b>' + cf.trend_n_conf + '</b>（降 ' + cf.flip_down_n + '／升 ' + cf.flip_up_n + '，合计 <b>' + f2 + '</b> 对换类）——'
              + '<b>不改默认</b>：剔除未确认枢后趋势反而多了 2,577 对（占了 1.8% 的对换类），双向翻，属「换算法」；留开关 <code>window.__chainConf</code> 供试。原文管的是中枢定义（三段重叠），「必须已走完」是本项目的收紧，无原文出处</span>';
          })()
                /* v1.60.462：三开关的冲突修掉了。done 与 conf 同开时，历史上 conf 静默覆盖 done，
           交集口径从没被算过。实测交集与 done 完全相同——未确认枢必然在 c 之后，「已走完」已蕴含「已确认」。 */
        + (function () {
            var cb = _dvo.chain_both;
            if (!cb || !cb.pairs_total_n) return '';
            return '<br><span style="color:#6b7078">口径开关优先级：<b>both（两开关同开）&gt; conf &gt; done &gt; default</b>（此前是后赋值者赢，conf 会静默盖掉 done）；'
              + '交集口径趋势 <b>' + cb.trend_n_both + '</b>，与 done 口径<b>完全相同</b>（降 ' + cb.flip_down_n + '／升 ' + cb.flip_up_n + '）——'
              + '因为未确认枢必然是 c 之后还在延伸的末位枢，<code>pen_end &lt; c</code> 早已把它排除，<b>「已走完」在结构上蕴含「已确认」</b>；'
              + '所以两开关同开不该退化成 conf 那档更松的口径。默认仍 <b>' + cb.trend_n + '</b>，本行只披露不改判</span>';
          })()
                /* v1.60.464：同上——开关能点了，就必须随时能看出「这一张卡是哪一档算的」，
           否则关掉 App 再打开、勾还在，人已经不记得了。 */
        + (function () {
            var sw = _dvo.switches;
            if (!sw) return '';
            var exp = (sw.chain_done === true || sw.chain_conf === true || sw.main_only === false);
            if (!exp) return '<br><span style="color:#8a8a8a">本卡口径：出厂档（default，三开关全关）'
              + '；级别链只认本级与升级枢</span>';
            var parts = [];
            if (sw.chain_done === true) parts.push('已走完链');
            if (sw.chain_conf === true) parts.push('已确认链');
            if (sw.main_only === false) parts.push('关级别过滤');
            return '<br><span style="color:#8e0000"><b>本卡口径：实验档 ' + sw.mode + '</b>（' + parts.join(' + ')
              + '）——数字与出厂口径不可直接比较；「更多 → 口径实验」里取消勾选并重跑即可回到 168,602 对口径</span>';
          })()
+ '</div>';
    }
  }
  /* v1.60.455：口径对照不能靠猜。段/笔两种口径的对数、断链率、趋势占比差得很远
     （真实 130 份：段口径断链 40.9%、趋势占比 37.9%；笔口径 7.3%、54.1%），
     所以这里只放一个「按另一口径重算」的入口——点了才真跑一次 analyze，跑完两组数并排印出来。
     笔口径断链少的原因不是判得更准，而是 3–8 笔的枢直接算本级（本级定得更细），趋势占比会同时升高。 */
  if (d.divergence_original && typeof d.divergence_original.lf_n === "number") {
    var _k455 = "A" + ((window.__ALT_SEQ = (window.__ALT_SEQ || 0) + 1));
    window.__ALT_KL = window.__ALT_KL || {};
    var _ks455 = Object.keys(window.__ALT_KL);
    if (_ks455.length > 7) { delete window.__ALT_KL[_ks455[0]]; }
    window.__ALT_KL[_k455] = { kl: klines, code: (d.code || ""), lv: (lvName || "") };
    var _dvo2 = d.divergence_original;
    var _cp455 = _dvo2.pairs_total || ((_dvo2.pairs || []).length);
    var _cl455 = _dvo2.lf_n || 0, _ct455 = _dvo2.trend_n || 0;
    var _cpct455 = _cp455 ? Math.round(_cl455 / _cp455 * 1000) / 10 : 0;
    var _pm455 = (d && d.pivot_mode) ? d.pivot_mode : (typeof pivotMode === "function" ? pivotMode() : "seg");
    h += '<div style="font-size:10px;color:#6b7078;margin:2px 0 4px">口径对照：'
      + '<a href="javascript:;" onclick="altCaliberRun(\'' + _k455 + '\')" style="color:#1565c0">按' + (_pm455 === "pen" ? "段" : "笔") + '口径重算一遍</a>'
      + '　（同一批 K 线，只换中枢口径；本页 ' + _cp455 + ' 对 · 断链 <b>' + _cl455 + '</b>（' + _cpct455 + '%））'
      + '<div id="altbox_' + _k455 + '" data-p="' + _cp455 + '" data-l="' + _cl455 + '" data-t="' + _ct455 + '" style="margin-top:2px"></div>'
      + '</div>';
  }
  var _dp = ((d.divergence_original && d.divergence_original.pairs) || []);
  if (_dp.length) {
    var _sc = { clear: 0, mild: 0, slight: 0, unknown: 0 };
    _dp.forEach(function (x) { if (x && _sc[x.strength] !== undefined) _sc[x.strength]++; });
    h += '<div style="font-size:11px;line-height:1.6;margin:6px 0 2px;padding:5px 8px;border-radius:5px;background:#fafafa;border-left:3px solid #1558b0">'
      + '<b style="color:#1558b0">背驰面积分级</b>　明显小于 ' + _sc.clear + ' · 小于但有限 ' + _sc.mild + ' · 只略小于 ' + _sc.slight
      + (_sc.unknown ? ' · 不可算 ' + _sc.unknown : '') + '（共 ' + _dp.length + ' 对）<br>'
      + '<span style="color:#6b7078">原文用「面积明显小于」；"明显"只在第一档字面成立，第三档（比值 &gt; 0.8）只够作弱背驰，看信号时按力度打折。</span>'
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
          return '<br><span style="color:#1558b0">三证同向</span>　面积减弱 ' + a + ' / ' + t + ' · 幅度减弱 ' + m + ' / ' + t + ' · DIF 降低 ' + d2 + ' / ' + t
            + '<span style="color:#6b7078">（原文未给阈值，面积比 0.5/0.8、幅度比 0.9、DIF 比 0.9 为本引擎设定，属参数层）</span>';
        })() + '</div>';
        /* v1.60.316 §六 背驰强度三档（文档口径；反转率 30/60/85% 未验证，不展示为概率） */
        (function () {
          var ds = d.div_strength_scope;
          if (!ds || !ds.n) return;
          h += '<div style="font-size:10px;color:#6b7078">背驰强度（文档 §6）：强 ' + ds.strong + ' · 中 ' + ds.mid + ' · 弱 ' + ds.weak + '（共 ' + ds.n + ' 对；满足面积<0.8 / 黄白线背离 / 量比<0.7 的个数分档，反转率未验证）</div>';
        })();
  }
  /* v1.60.259 R3：笔端点改双轨——extreme_conflict 是「合并K线口径」真违例（本版已重划到 0）；
     bar_extreme_conflict 是「原始K线口径」披露项：同一根合并K线内部的高低点先后不可知，
     按原文不能据此改笔，只披露，避免用户以为引擎静默改了结构。 */
  var _barN = (d.pens || []).filter(function (p) { return p && p.bar_extreme_conflict; }).length;
  if (_barN > 0) {
    h += '<div style="font-size:10px;line-height:1.55;margin:4px 0 2px;padding:4px 8px;border-radius:5px;background:#f1f3f4;border-left:3px solid #9aa0a6">'
      + '<b style="color:#3c4043">原始K线口径披露</b>　' + _barN + ' 笔在「未合并的原始K线」里存在比端点更极端的点。<br>'
      + '<span style="color:#6b7078">这些点都落在同一根合并K线内部（高低点先后不可知），按原文不能据此改笔，故仅披露、不改划分。</span></div>';
  }
  var _confN = (d.pens || []).filter(function (p) { return p && p.extreme_conflict; }).length;
  if (_confN > 0) {
    var _cfList = (d.pens || []).map(function (p, i) {
      return p && p.extreme_conflict ? ('#' + (i + 1) + (p.conflict_kind === 'end' ? ' 终点' : ' 起点') + ' ' + p.conflict_price + (p.conflict_date ? '@' + p.conflict_date : '')) : null;
    }).filter(Boolean).slice(0, 3);
    h += '<div style="font-size:11px;line-height:1.6;margin:6px 0 2px;padding:5px 8px;border-radius:5px;background:#fff8e1;border-left:3px solid #8a6d00">'
      + '<b style="color:#8a6d00">笔端点自检</b>　' + _confN + ' 笔的端点不是原始区间极值（' + esc(_cfList.join('；')) + (_confN > 3 ? ' 等' : '') + '）<br>'
      + '<span style="color:#6b7078">原文第 62 课要求笔端点取该方向极值；这类笔属于「仍有更极端分型但按原文不足 3 根、不能成笔」的残留，本版已把它们压到 0，出现即为异常，请按待重划处理并反馈。</span></div>';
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
      + '<span style="color:#6b7078">依据原文第 62 课「端点取该方向极值」：合并只用于成笔判定，端点日期必须落在真正出现极值的那根K上；'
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
      + '<span style="color:#6b7078">候选的价取该段极值、日期取极值那根K，二者必须落在同一个笔端点；'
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
      '<span style="color:#6b7078">最近中枢 #' + _last.idx + '：' + _last.n_pens + ' 笔 / 越界 ' + _last.outside_pens + ' 笔、按段落 ' + _last.break_episodes + ' 次 / ' +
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
        var pc2 = pt.dir === '买' ? '#0b6b38' : (pt.dir === '卖' ? '#8e0000' : '#6b7078');
        h += '<div style="color:' + pc2 + '">' + esc(pt.dir) + ' · ' + esc(pt.name) + '<span style="color:#6b7078">（' + esc(String(pt.date).slice(5, 16)) + '）</span><span style="color:#6b7078">' + esc(pt.note) + '</span></div>';
      });
    } else {
      h += '<div style="color:#6b7078">' + esc(_sk.note) + '</div>';
    }
    h += '<div style="color:#6b7078">' + esc(_sk.caliber) + '</div></div>';
  }
  var _pc = d.precision_checklist;
  if (_pc && _pc.items && _pc.items.length) {
    var _pcColor = _pc.fail_items ? '#8e0000' : '#0b6b38';
    var _pcRate = (typeof _pc.pass_rate === 'number') ? ('，通过率 ' + _pc.pass_rate + '%') : '';
    h += '<div style="margin:6px 0 2px;padding:5px 8px;border-radius:5px;background:#f7f9fc;border-left:3px solid #1558b0;font-size:10px;line-height:1.55">' +
      '<b style="color:" + _pcColor + "">精度复核清单（§八 10 项）：通过 ' + _pc.ok_items + ' · 失败 ' + _pc.fail_items + ' · 不适用 ' + _pc.na_items + _pcRate + '</b>';
    _pc.items.forEach(function (it) {
      var mk = it.ok === true ? '✓' : (it.ok === false ? '✕' : '—');
      var c2 = it.ok === true ? '#0b6b38' : (it.ok === false ? '#8e0000' : '#6b7078');
      h += '<div style="color:' + c2 + '">' + mk + ' ' + esc(it.name) + '<span style="color:#6b7078">（' + esc(it.detail) + '）</span></div>';
    });
    /* §五 中枢段数三档：文档口径对照，不参与判定 */
    var _pdt = { '延伸中': 0, '扩展警告': 0, '升级完成': 0 };
    (d.pivots_main || []).forEach(function (pv) { if (pv && pv.doc_tier && _pdt[pv.doc_tier] !== undefined) _pdt[pv.doc_tier]++; });
    if ((d.pivots_main || []).length) {
      h += '<div style="color:#6b7078;margin-top:2px">中枢段数三档（文档 §5 对照）：延伸中 ' + _pdt['延伸中'] + ' · 扩展警告 ' + _pdt['扩展警告'] + ' · 升级完成 ' + _pdt['升级完成'] + '（原文：9 段必须升级、扩展需三买）</div>';
    }
    h += '<div style="color:#6b7078">口径：' + esc(_pc.caliber) + '</div></div>';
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
      h += '<span style="color:#6b7078">强度档（自定）：强 <b>' + _fqs.n_strong + '</b> · 中 ' + _fqs.n_mid
        + ' · 弱 ' + _fqs.n_weak + ('；其中 ' + _fqs.n_vol_ok + ' 个中间K放量') + '</span><br>';
    }
    if (_lastPE) {
      h += '<span style="color:#6b7078">最近笔端分型 ' + esc(_lastPE.date) + '（' + (_lastPE.type === "top" ? "顶" : "底") + '）= <b>' + _lastPE.score + ' 分</b>' +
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
    h += '<div class="d" style="font-size:10px;color:#6b7078">中阴依托：' + esc(s.mid_yin_anchor.note) + '</div>';
  }
  /* v1.60.259 R2：中阴按原文第 17 课严格化——必须先有完成的走势类型才有过渡态。
     没有中枢时不再写「近似中阴」，改判「判不出」（undetermined），并把依据写出来。 */
  if (s.mid_yin_state && s.mid_yin_state !== 'none') {
    var _my = s.mid_yin_state === 'mid_yin' ? '中阴（走势类型转换）' : '判不出（无完成走势类型）';
    var _myc = s.mid_yin_state === 'mid_yin' ? '#f9a825' : '#6b7078';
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
  /* v1.60.447：确认制要在表头就有总数——判性质只取已确认中枢，用户在表里数不出「几座被剔掉」。 */
  let penLive = 0, segLive = 0, penTailOnly = 0, segTailOnly = 0;
  piv.forEach(z => { if (z.confirmed === false) { penLive += 1; if (z.tail_only) penTailOnly += 1; } });
  pseg.forEach(z => { if (z.confirmed === false) { segLive += 1; if (z.tail_only) segTailOnly += 1; } });
  if (view !== "seg") head += '笔中枢 ' + piv.length + ' 个（次级别 ' + subN + '、本级及以上 ' + upN + '）'
    + (penLive ? '，<b>' + penLive + '</b> 座仍在延伸' : '，全部走完');
  if (view === "both") head += '　·　';
  if (view !== "pen") head += '段中枢 ' + pseg.length + ' 个（本级 ' + segCur + (segUp ? '、升级 ' + segUp : '') + '）'
    + (segLive ? '，<b>' + segLive + '</b> 座仍在延伸' : '，全部走完');
  /* v1.60.439：升级中枢（+1/+2 级投影）也进这张表——卡面早就写了区间与来源，
     中枢级别页此前完全没有它们，用户点进来对着 0 座没法核。 */
  const _up1 = (d && d.pivots_upper) || [], _up2 = (d && d.pivots_upper2) || [];
  /* v1.60.439：0 座也照样写出来——「有没有升级中枢」本身就是这张表要回答的问题，
     缺省不写会被读成功能没做。 */
  head += '　·　升级中枢 +1 级 <b>' + _up1.length + '</b>/2 级 <b>' + _up2.length + '</b>';
  let h = '<h2>中枢级别<span class="muted">（' + lvName + '：' + head + '）</span></h2>';
  h += pivViewBar();
  /* v1.59.9 主口径提示：买卖点/背驰按「本级别中枢」算，本级别 = 段中枢
     v1.60.0：口径可由用户手动切成笔中枢，提示随实际 pivot_mode 变 */
  const pmode = (d && d.pivot_mode) ? d.pivot_mode : ((d && d.pivot_fallback) ? "pen" : "seg");
  h += '<div style="font-size:10px;line-height:1.6;margin:-2px 0 6px;color:'
    + (d.pivot_fallback ? "#c62828" : (pmode === "pen" ? "#8a5200" : "#1a56a0")) + '">'
    + (d.pivot_fallback
        ? '主口径已回退：线段不足 3 段，构不出段中枢 → 买卖点/背驰/结构按<b>笔中枢</b>算（次级别，仅供参考）'
        : (pmode === "pen"
            ? '计算口径：<b>笔中枢（次级别）</b>——你手动切到了笔口径，买卖点/背驰/结构按 3 笔中枢算，信号会比段口径<b>多</b>；要看原文口径请切回段中枢'
            : '主口径：<b>段中枢（本级别）</b>——买卖点/背驰/结构都按这一套算；笔中枢只作次级别参考'))
    + '</div>';
  /* v1.60.453：段枢密度披露。分钟级长历史里段枢常常只有十几座（bjlg_30m_deep 15 座 / 707 笔），
     本级趋势链天然稀疏——「判不出趋势」多半是口径密度问题，不是引擎不会判。 */
  {
    const _sgN = (d.pivots_seg || []).length, _pnN = (d.pens || []).length;
    if (_sgN > 0 && _pnN >= 100 && _pnN / _sgN >= 30) {
      h += '<div style="font-size:10px;line-height:1.6;margin:-2px 0 6px;color:#6b7078">'
        + '段枢密度：<b>' + _sgN + '</b> 座 / <b>' + _pnN + '</b> 笔（平均 ' + Math.round(_pnN / _sgN) + ' 笔才 1 座）'
        + '——本级趋势链天然稀疏，分钟级长历史尤其如此；看到「盘整/断链」偏多时先看这条，再考虑切笔口径对照'
        + '</div>';
    }
  }
  /* v1.60.447：证据资格自报。判背驰性质（趋势 vs 盘整）只取 confirmed 的枢，
     被剔掉几座、为什么剔，必须在表头就能看见，否则「这单没给背驰」会被读成引擎没算。 */
  {
    const useSeg = (pmode !== "pen" && pseg.length > 0);
    const nAll = useSeg ? pseg.length : piv.length;
    const nLive = useSeg ? segLive : penLive;
    const nTail = useSeg ? segTailOnly : penTailOnly;
    if (nAll > 0) {
      h += '<div style="font-size:10px;line-height:1.6;margin:-2px 0 6px;color:'
        + (nLive ? '#8a4b08' : '#0b6b38') + '">'
        + '证据资格：判背驰性质（趋势/盘整）只取<b>走完的中枢</b>——' + (useSeg ? '段' : '笔') + '口径 ' + nAll + ' 座里 <b>'
        + (nAll - nLive) + '</b> 座可用'
        + (nLive ? '，' + nLive + ' 座仍在延伸被剔除' + (nTail === nLive ? '（全部只因末笔还没走完）' : '（其中 ' + nTail + ' 座只因末笔）') : '')
        + '</div>';
    }
  }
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
    h += '<div style="font-size:10px;line-height:1.6;margin:-4px 0 6px;color:#8a5200">'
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
    /* v1.60.439：笔中枢也印确认制（v1.60.431 起引擎已标注，页面此前不显示）——
       笔口径是「次级别近似」，但同样是判性质时的证据来源，走没走完必须能看见。 */
    if (z.confirmed === false) {
      h += '<span class="pnest" style="color:#c47f17">仍在延伸未确认（含进行中的笔）'
        + (z.tail_only ? '：未确认的就是最后一笔，中枢其余部分都已走完' : '：覆盖区间内有非末笔的笔未走完')
        + '</span>';
    } else if (typeof z.confirm_n === "number" && z.confirm_n > 0) {
      h += '<span class="pnest" style="color:#0b6b38">已确认 ' + z.confirm_n + ' 笔</span>';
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
      /* v1.60.439：确认制上表。v1.60.433 起引擎给每座中枢标了 confirmed / confirm_n / tail_live，
         但中枢级别页一直只印段数与区间，用户在页面上看不出「这座是否还在走」——
         而判背驰性质时恰恰只拿已确认的中枢当证据，必须让两者能对上。 */
      if (z.confirmed === false) {
        h += '<span class="pnest" style="color:#c47f17">仍在延伸未确认：'
          + (z.tail_only ? '未确认的就是最后一笔（末笔还在走），中枢本身已成立' : '覆盖区间内有非末笔的笔未走完')
          + '，判性质时不计入证据链</span>';
      } else if (typeof z.confirm_n === "number" && z.confirm_n > 0) {
        h += '<span class="pnest" style="color:#0b6b38">已确认：' + (typeof z.confirm_seg_n === "number" ? z.confirm_seg_n + '/' + cnt + ' 段' : '')
          + '全部走完（覆盖 ' + z.confirm_n + ' 笔）</span>';
      }
      h += '</div>';
    });
  }
  /* v1.60.439 升级中枢逐座（不受「显示口径」影响：它不是段中枢的子集，pen/seg/both 三种视图都该看见）：
     区间取交集、来源级别必须一致（v1.60.438 的门禁），来源座号指同一口径下的「第几座」。 */
  const upBlock = function (list, lv) {
    const lay = lv >= 2 ? '（来源：+1 级中枢）' : '（来源：本级段中枢）';
    let s = '<div style="font-size:11px;color:' + (lv >= 2 ? '#8e0000' : '#6b7078') + ';margin:8px 0 2px">看得见的过程：'
      + '+' + lv + ' 级中枢 ' + list.length + ' 座' + lay + '</div>';
    list.slice(-3).forEach(function (z, ix) {
      const no = list.length - Math.min(list.length, 3) + ix + 1;
      const lvs = (z.src_levels && z.src_levels.length) ? z.src_levels.join('/') : '—';
      s += '<div class="pivrow' + (lv >= 2 ? ' up' : '') + '">';
      s += '<span class="kind" style="display:inline-block;font-size:10px;line-height:16px;padding:0 5px;border-radius:3px;margin-right:5px;background:'
        + (lv >= 2 ? '#8e0000' : '#455a64') + ';color:#fff">+' + lv + '</span>'
        + '<b>升级中枢 ' + no + '</b>　区间 ' + fmt2p(z.ZD) + '~' + fmt2p(z.ZG)
        + '（波动 ' + fmt2p(z.DD) + '~' + fmt2p(z.GG) + '）';
      if (z.src_n) {
        const a = (typeof z.src_from === "number" ? z.src_from + 1 : '?'), b = (typeof z.src_to === "number" ? z.src_to + 1 : '?');
        /* v1.60.439：同级别判据按「来源级别是否全部相同」，不是「串里有没有斜杠」（旧写法恒判混级） */
        const lvSet = {}; (z.src_levels || []).forEach(function (v) { lvSet[String(v)] = 1; });
        const sameLv = Object.keys(lvSet).length <= 1;
        s += '<em>由 ' + z.src_n + ' 座合成（第 ' + a + '~' + b + ' 座），来源级别 ' + esc(lvs)
          + (sameLv ? '（同级别 ✓）' : '（混级 ✗，不该出现）') + '</em>';
      }
      if (z.start_date && z.end_date) {
        s += '<span class="pnest">' + esc(String(z.start_date).slice(0, 10)) + ' → ' + esc(String(z.end_date).slice(0, 10)) + '</span>';
      }
      s += z.tail_live ? '<span class="pnest" style="color:#c47f17">仍在延伸未确认' + (z.tail_only ? '（只因末笔还在走）' : '') + '</span>'
                       : '<span class="pnest" style="color:#0b6b38">已确认</span>';
      s += '</div>';
    });
    if (list.length > 3) s += '<div class="none">另有 ' + (list.length - 3) + ' 座更早的 +' + lv + ' 级中枢未列出</div>';
    return s;
  };
  if (_up1.length || _up2.length) {
    h += '<div style="font-size:11px;color:#8e0000;margin:10px 0 2px">中枢升级（连续三座同级别中枢区间重叠 → 合成一座上一级别中枢；只做标注，不改笔/段划分与买卖点）</div>';
    if (_up2.length) h += upBlock(_up2, 2);
    if (_up1.length) h += upBlock(_up1, 1);
  } else {
    /* v1.60.439：0 座也要给一句为什么——否则读者会以为升级判定没跑 */
    h += '<div style="font-size:11px;color:#8e0000;margin:10px 0 2px">中枢升级（连续三座同级别中枢区间重叠 → 合成一座上一级别中枢；只做标注，不改笔/段划分与买卖点）</div>'
      + '<div class="none">本级没有升级中枢：连续三座同级别中枢的区间都没能连成公共重叠（或座数不足三座），所以 0 座。</div>';
  }
  if (!pseg.length && view !== "pen") {
    h += '<div class="none">当前图上的线段不足 3 段，构不出段中枢——这一档只能看笔中枢（次级别）。</div>';
  }
  h += '<div style="font-size:10px;color:#6b7078;margin-top:5px;line-height:1.6">'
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
  h += '<div style="font-size:10px;color:#6b7078;margin:0 0 6px">复算范围：' + (c.pivots || 0) + ' 座中枢——'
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
        + '<div style="font-size:10px;color:#6b7078">中枢第 ' + (x.idx + 1) + ' 座 ZD ' + esc(String(x.ZD)) + ' / ZG ' + esc(String(x.ZG))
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
        + '<div style="font-size:10px;color:#6b7078">第 ' + (x.idx + 1) + ' 座中枢 ZG ' + esc(String(x.ZG)) + ' · ' + esc(String(x.third.buy.date || '')) + '</div></div>';
    });
  }
  if (ts.length) {
    h += '<div style="font-size:10px;color:#3c4043;margin:4px 0 2px"><b>③反抽不重回中枢：三卖必须走</b>（' + ts.length + ' 座）</div>';
    ts.slice(-3).forEach(function (x) {
      h += '<div class="cand sell"><span class="tag">' + esc(x.third.sell.type) + '</span><span class="price">' + esc(String(x.third.sell.price)) + '</span>'
        + '<div style="font-size:10px;color:#6b7078">第 ' + (x.idx + 1) + ' 座中枢 ZD ' + esc(String(x.ZD)) + ' · ' + esc(String(x.third.sell.date || '')) + '</div></div>';
    });
  }
  h += '<div style="font-size:10px;color:#6b7078;margin-top:4px">' + esc(po.note || '') + '。口径：' + esc(po.basis || '') + '。</div>';
  return h;
}

/* v1.60.380 数据与证据体检：把「数据够不够、次级别盖没盖住、严格中枢能不能用、有没有有证据候选」
   四件事放在结论之前，避免把数据缺口读成引擎否决，也避免把一段只覆盖 1 个月的次级别当成全历史。 */
function evidenceCardHtml(d, meta) {
  d = d || {}; meta = meta || {};
  var di = d.data_integrity || {};
  var lw = d.lower_window || null;
  var cal = d.caliber || {};
  var sa = cal.strict_audit || {};
  var sg = d.signal_grade || {};
  var rows = di.rows || 0, first = di.first_date || "—", last = di.last_date || "—";
  var baseOk = rows >= 300 && di.clean !== false;
  var cov = (lw && lw.coverage_pct !== null && lw.coverage_pct !== undefined) ? lw.coverage_pct : null;
  var covOk = cov !== null && cov >= 80;
  var strictOk = !!sa.available && sa.unit_basis === "lower_trend_type";
  var strictMain = sa.available ? ((sa.pivots_n || 0) + " 座 · " + esc(sa.unit_basis || "—")) : "不可用";
  var strictSub = strictOk ? "单位=次级别走势类型，具备切换条件"
    : (sa.available ? "仅审计对照，不切主口径" : "未接次级别，无法审计");
  var evN = sg.evidenced || 0, total = sg.total || 0, hist = sg.historical_unverifiable || 0;
  var evOk = evN > 0;
  var tag = function (ok, mid, yes, no, midTxt) {
    if (ok) return '<span style="color:#2e7d32;font-weight:600">' + yes + '</span>';
    return '<span style="color:' + (mid ? '#8a6d00' : '#c62828') + ';font-weight:600">' + (mid ? (midTxt || no) : no) + '</span>';
  };
  var rowHtml = function (label, main, sub, badge) {
    return '<div style="display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:10px;align-items:center;padding:7px 0;border-bottom:1px dashed #eceff1">'
      + '<div style="min-width:0"><div style="font-size:12px;line-height:1.45;color:#202124"><b>' + label + '</b> ' + main + '</div>'
      + '<div style="font-size:10px;color:#6b7078;line-height:1.5;margin-top:1px">' + sub + '</div></div>'
      + '<div style="white-space:nowrap;font-size:11px">' + badge + '</div></div>';
  };
  var lvMain = lw ? (esc(lw.level || "次级别") + (lw.bars ? " · " + lw.bars + " 根" : "")) : "未接次级别";
  var lvSub = lw
    ? (esc(lw.from || "—") + " ~ " + esc(lw.to || "—") + " · " + (cov === null ? "覆盖 —" : "覆盖本级别 " + cov + "%"))
    : "买卖点只有本级别初判，历史候选无法验证";
  var h = '<div class="card evidence-card" id="evidenceCard" style="border-left:4px solid #6b7078">'
    + '<h2 style="margin:0 0 2px">数据与证据体检</h2>'
    + rowHtml("本级别", esc(meta.level || "—") + " · " + rows + " 根", esc(first) + " ~ " + esc(last),
        tag(baseOk, false, "可用", di.clean === false ? "四价不自洽" : "偏短"))
    + rowHtml("次级别", lvMain, lvSub,
        lw ? tag(covOk, true, "覆盖够", "", "覆盖不足") : tag(false, false, "", "未接"))
    + rowHtml("严格中枢", strictMain, strictSub,
        tag(strictOk, !!sa.available, "严格可用", "不可用", "仅对照"))
    + rowHtml("信号证据", total + " 个候选", "有证据 " + evN + " · 历史不可验证 " + hist + " · " + (evN ? "可算可交易率" : "不计算可交易率"),
        tag(evOk, false, "有证据", "证据不足"))
    + '<div style="font-size:11px;line-height:1.65;color:#6b7078;margin-top:7px">'
    + (di.clean === false ? '<b>四价不自洽：</b>先修数据（CSV 列序 date,open,high,low,close,volume），否则笔、中枢、买卖点全部不作数。' :
        rows < 300 ? '<b>本级别数据偏短：</b>先补数据，别把结构结论当定论。' :
        !lw ? '<b>未接次级别：</b>买卖点只有本级别初判，历史候选无法验证；这不是引擎否决。' :
        cov !== null && cov < 50 ? '<b>次级别只覆盖本级别 ' + cov + '%：</b>窗口外候选只能标「历史不可验证」，不能读成当前不可交易。' :
        (evN === 0 && rows > 0 && rows < 800) ? ('<b>当前没有有证据候选，且本级别只有 ' + rows + ' 根：</b>'
          + '同批 12 只真实行情实测，401 根时有买卖点的只 42%、641 根 75%（平均 6.2 个点）——信号可得率主要由根数决定，'
          + '窗口短到断在中枢中途时，引擎给「无可交易候选」是如实，不是标的没机会；把拉取根数提到 800 根以上再判一次。') :
        evN === 0 ? '<b>当前没有有证据候选：</b>可交易率显示「—」而不是 0%；不要把无证据读成全市场不可交易。' :
        '<b>数据与证据链基本完整：</b>可按上方结论执行；仍不构成投资建议。')
    + '</div></div>';
  return h;
}

function candsBlock(d, lvName){
  let h = '<h2>买卖点候选' + (lvName ? '（' + esc(lvName) + ' · 初判，须次级别确认）' : '（初判，须次级别确认）') + '</h2>';
  /* v1.60.69：被门拦下的候选不再无声消失。旧版跌破一买低点又无盘整背驰的二买直接不输出，
     用户只看到「没有二买」、看不到「为什么没有」——这正是 v349.0 批过的「无声缺失」。
     现在有就明说拦了几条、拦在哪、面积比多少，且声明这是 M29 加固、原文未设此条。 */
  /* v1.60.415：候选卡顶部先回答「现在能不能动手」。is_current=false 的一律是历史位置
     （卡上已标「已失效/非当下」），但一屏历史信号最容易被误读成可买，所以这里给一句结论。 */
  (function () {
    var all = (d && d.buy_sell_candidates) || [];
    var liveBuy = all.filter(function (c) { return c && c.dir === '多' && c.is_current === true && !/观察/.test(String(c.type || '')); });
    var liveSell = all.filter(function (c) { return c && c.dir === '空' && c.is_current === true && !/观察/.test(String(c.type || '')); });
    var msg, color;
    if (liveBuy.length || liveSell.length) {
      color = '#137333';
      msg = '<b>当下活信号 ' + (liveBuy.length + liveSell.length) + ' 条</b>：'
        + (liveBuy.length ? ('买 ' + liveBuy.map(function (c) { return esc(c.type) + ' @' + c.price; }).join('、')) : '买 无')
        + '；' + (liveSell.length ? ('卖 ' + liveSell.map(function (c) { return esc(c.type) + ' @' + c.price; }).join('、')) : '卖 无');
    } else {
      color = '#8a6d00';
      msg = '<b>当下无活信号</b>（买 0 / 卖 0）：下面全部是历史位置，只能用于复盘校验，不能当现在的买点；'
        + '等新的背驰 / 三买 / 中枢震荡买卖点出来再看';
    }
    h += '<div style="font-size:10px;color:' + color + ';margin:2px 0 4px">' + msg + '</div>';
  })();
  /* v1.60.666：一买侧可见性。实测（40 只票 × 熊市窗口 / 1945 次真实分析）：
     工程门槛集 buy_sell_candidates 只在这 1945 次里的 58 次产出一买候选（3.0%），
     同一批数据原文口径有 2374 个一买点 —— 卡面 97% 的时间根本看不到一买这一侧，
     661~665 挂的「两根确认 / 两根没跟上」等于白挂。
     这里不放开工程门槛（放开 = 把噪声塞进候选），只在卡顶披露「原文口径最近一买点 + 它的确认档」，
     并明说它不是候选。 */
  (function () {
    var _all = (d && d.buy_sell_candidates) || [];
    var _hasB = false;
    for (var _i = 0; _i < _all.length; _i++) { if (/一买/.test(String((_all[_i] || {}).type || ''))) { _hasB = true; break; } }
    if (_hasB) return;
    var _raw = ((d && d.buy_sell_raw && d.buy_sell_raw.points) || []).filter(function (q) { return q && /一买/.test(String(q.type || '')); });
    if (!_raw.length) return;
    _raw.sort(function (a, b) { return String(a.date || '') < String(b.date || '') ? 1 : -1; });
    var _p = _raw[0], _bc = _p.buy_confirm || null;
    var _tail;
    if (!_bc) _tail = '· 点后不足 2 根，还没到验证窗口';
    else if (_bc.level === '两根确认') _tail = '· <b>两根确认</b> → 点当日买 20 根 <b>89.6%</b>（均值 +16.76%，n=1101 / 295 票），'
      + '确认这根才买 <b>74.3%</b>（+10.41%）——追买损耗 15.3pp / 6.36pp；但 20 根内最低平均 −6.32%，'
      + '按 +5%/−3% 止损算 69.4% 先被打掉（R −0.59%）：确认组别追，等回踩 1% 再买（R +0.90%）';
    else _tail = '· <b>两根没跟上</b> → 第 2 根买 20 根 <b>71.5%</b>（+6.82%，n=1307 / 298 票），'
      + '最低平均 −4.29%、止损口径 R +2.35% —— 位置更好，直接买就行，不必等回踩';
    /* v1.60.667：一买「成色」两因子（结构维度，与上面确认档正交）。
       955 个原文一买点 / 138 只票实测（字段直接读引擎 buy_quality，与卡面同源）：
       干净 82.4%（n=546）vs 有瑕 72.8%（n=345），差 9.6pp；
       与确认档交叉四角：确认+干净 91.6% / 确认+有瑕 84.2% / 没跟上+干净 75.9% / 没跟上+有瑕 64.3%。 */
    var _q = _p.buy_quality || null;
    var _ql = '';
    if (_q && _q.area !== null && _q.area !== undefined) {
      var _dim = '面积比 ' + _q.area + ' / 下跌笔 ' + (_q.barr === null || _q.barr === undefined ? '—' : _q.barr) + ' 根 / 相对中枢下沿 '
        + (_q.zdGap === null || _q.zdGap === undefined ? '—' : ((_q.zdGap > 0 ? '+' : '') + _q.zdGap + '%'));
      var _corner = '';
      if (_bc && _bc.level === '两根确认') {
        _corner = (_q.lv === 'clean')
          ? '；两根确认 + 成色干净 = 20 根 <b>91.6%</b>（n=227 / 102 票）——本软件目前最强的一买档'
          : '；两根确认 + 成色有瑕 = 20 根 84.2%（n=146 / 85 票），比干净档低 7.4pp';
      } else if (_bc) {
        _corner = (_q.lv === 'clean')
          ? '；两根没跟上 + 成色干净 = 20 根 75.9%（n=319 / 115 票），可等次级别确认后小仓试'
          : '；两根没跟上 + 成色有瑕 = 20 根 64.3%（n=199 / 95 票），两条都差，别当一买用';
      }
      _ql = '<div style="font-size:10px;margin:1px 0 4px;border-left:3px solid '
        + (_q.lv === 'clean' ? '#0b6b38' : '#8a6d00') + ';padding-left:6px;color:'
        + (_q.lv === 'clean' ? '#0b6b38' : '#8a6d00') + '">'
        + '一买成色 <b>' + (_q.lv === 'clean' ? '干净' : '有瑕') + '</b>'
        + (_q.lv === 'clean' ? '（两因子全过）' : '（' + esc((_q.bad || []).join('、')) + '）')
        + '：' + esc(_dim)
        + ' → 20 根 ' + (_q.lv === 'clean' ? '<b>82.4%</b>（n=546 / 130 票）' : '<b>72.8%</b>（n=345 / 121 票）')
        + '，干净比有瑕高 9.6pp' + _corner
        + '。判据只看点之前的结构，不用未来数据。</div>';
    }
    h += '<div style="font-size:10px;color:#6b7078;margin:2px 0 4px;border-left:3px solid #d0d4d9;padding-left:6px">'
      + '原文口径最近一买 <b>' + esc(String(_p.date || '').slice(0, 10)) + '</b>'
      + ((_p.price !== null && _p.price !== undefined) ? (' @' + esc(_p.price)) : '')
      + _tail + '。本次工程门槛没产出一买候选（不是没信号，是门槛更严），这一条只作对照、不算候选。'
      /* v1.60.674：口径提醒 —— 「摸到过」与「持有到期」是两个数，不能混读 */
      + '<br>口径提醒：卡面所有「20 根 %」都是<b>持有 20 根到期、收盘价计</b>；'
      + '「摸到 +3%」是期间最高价曾达到（536 票全池：一买 79.3% / 二买 83.1% / 三买 94.0% / 一卖 92.8%），'
      + '两者的差就是一买「看得到吃不到」的那一段（79.3 → 60.3，差 19pp）。'
      /* v1.60.673 买侧同样标新鲜度（引擎 14576 后统一挂 age_bars / age_days） */
      + (_p.age_bars !== undefined && _p.age_bars !== null
        ? ('<br>距今 <b>' + esc(String(_p.age_bars)) + ' 根</b>'
          + (_p.age_days !== undefined && _p.age_days !== null ? '（' + esc(String(_p.age_days)) + ' 个自然日）' : '')
          + '——' + (_p.age_bars <= 3 ? '仍在 20 根兑现窗口开头，可当现在的观察点'
            : (_p.age_bars <= 20 ? '20 根兑现窗口已走过 ' + esc(String(_p.age_bars)) + ' 根、只剩 ' + esc(String(20 - _p.age_bars)) + ' 根'
              : '窗口早已走完，只作结构复盘，不能当现在的买点')))
        : '')
      + '</div>'
      + _ql
      /* v1.60.675：追买损耗（851 票复核，字段直接读引擎 buy_chase） */
      + (_p.buy_chase
        ? ('<div style="font-size:10px;margin:1px 0 4px;border-left:3px solid '
          + (_p.buy_chase.ok ? '#b3261e' : '#0b6b38') + ';padding-left:6px;color:'
          + (_p.buy_chase.ok ? '#b3261e' : '#0b6b38') + '">'
          + '追买损耗 <b>' + esc(String(_p.buy_chase.dHit)) + 'pp</b>：点当日买 20 根 '
          + esc(String(_p.buy_chase.hitA)) + '%（均值 ' + (_p.buy_chase.mA > 0 ? '+' : '') + esc(String(_p.buy_chase.mA)) + '%）'
          + ' → 确认当日买 ' + esc(String(_p.buy_chase.hitB)) + '%（均值 ' + (_p.buy_chase.mB > 0 ? '+' : '') + esc(String(_p.buy_chase.mB)) + '%）；'
          + '摸到 +3% ' + esc(String(_p.buy_chase.touch3)) + '% / +5% ' + esc(String(_p.buy_chase.touch5)) + '%；'
          + '期间最低均值 ' + esc(String(_p.buy_chase.dLow)) + '%、+5%/−3% 止损口径 R '
          + (_p.buy_chase.uR > 0 ? '+' : '') + esc(String(_p.buy_chase.uR)) + '%'
          + '（n=' + esc(String(_p.buy_chase.n)) + ' / ' + esc(String(_p.buy_chase.syms)) + ' 票）</div>') : '')
      /* v1.60.675：确认别追 · 等回踩（只挂确认组） */
      + (_p.buy_entry
        ? ('<div style="font-size:10px;margin:1px 0 4px;border-left:3px solid #0b6b38;padding-left:6px;color:#0b6b38">'
          + '确认别追 · 等回踩：直接买 R ' + esc(String(_p.buy_entry.directR)) + '%（胜 ' + esc(String(_p.buy_entry.directWin)) + '%）'
          + ' → 回踩 1%（3 根内，能等到 ' + esc(String(_p.buy_entry.t1.fill)) + '%）R <b>+'
          + esc(String(_p.buy_entry.t1.R)) + '%</b>（胜 ' + esc(String(_p.buy_entry.t1.win)) + '%）；'
          + '回踩 2% 等到 ' + esc(String(_p.buy_entry.t2.fill)) + '% → R +' + esc(String(_p.buy_entry.t2.R)) + '%；'
          + '回踩 3% 等到 ' + esc(String(_p.buy_entry.t3.fill)) + '% → R +' + esc(String(_p.buy_entry.t3.R)) + '%'
          + '</div>') : '')
      /* v1.60.675：一买周线水位 —— 只标位置（851 票复核三档无差，674 的单调已撤回） */
      + (_p.buy_wdif
        ? ('<div style="font-size:10px;margin:1px 0 4px;border-left:3px solid #6b7078;padding-left:6px;color:#6b7078">'
          + '一买周线水位（仅位置）<b>' + esc(_p.buy_wdif.name) + '</b>（周线 DIF/现价 '
          + (_p.buy_wdif.pct > 0 ? '+' : '') + esc(String(_p.buy_wdif.pct)) + '%）；851 票复核三档点级 '
          + '72.5 / 73.1 / 73.2%，没有单调性 —— 674 的 63.1 / 56.5 / 44.1 已撤回</div>') : '')
      /* v1.60.676：大盘择时（指数序列未就绪时整块不出现，不留空档位） */
      + (_p.buy_mkt
        ? ('<div style="font-size:10px;margin:1px 0 4px;border-left:3px solid '
          + (_p.buy_mkt.tier === 'deep' ? '#0b6b38' : (_p.buy_mkt.tier === 'hot' ? '#b3261e' : '#6b7078'))
          + ';padding-left:6px;color:'
          + (_p.buy_mkt.tier === 'deep' ? '#0b6b38' : (_p.buy_mkt.tier === 'hot' ? '#b3261e' : '#6b7078')) + '">'
          + '大盘择时 <b>' + esc(_p.buy_mkt.name) + '</b>：上证 20 日 '
          + (_p.buy_mkt.idx20 > 0 ? '+' : '') + esc(String(_p.buy_mkt.idx20)) + '%'
          + (_p.buy_mkt.maGap !== null && _p.buy_mkt.maGap !== undefined
            ? '（距 MA60 ' + (_p.buy_mkt.maGap > 0 ? '+' : '') + esc(String(_p.buy_mkt.maGap)) + '%）' : '')
          + '，指数 ' + esc(String(_p.buy_mkt.mktDate || '')) + '；'
          + '851 票 / 8.6 年：点级 <b>' + esc(String(_p.buy_mkt.pPt)) + '%</b> / 票级 '
          + esc(String(_p.buy_mkt.p)) + '%（n=' + esc(String(_p.buy_mkt.n)) + ' / ' + esc(String(_p.buy_mkt.syms)) + ' 票，均值 +'
          + esc(String(_p.buy_mkt.m)) + '%），'
          + (_p.buy_mkt.pPt <= 63.1
            ? '是全软件最差的一档（比大盘超跌档低 21.0pp / 24.6pp）'
            : '比大盘过热档高 21.0pp（点级）/ 24.6pp（票级）')
          + '；<b>只作择时参考，不改本点概率</b></div>') : '')
      /* v1.60.670：买侧第二层 —— 成本区（点价相对前 60 日 VWAP）。放在成色之后，
         因为它必须先读 buy_confirm.level 才能给出正确的命中率（确认内 +6.1pp / 没跟上 −0.5pp）。 */
      + (function () {
        var _c = _p.buy_cost || null;
        if (!_c) return '';
        var _deep = _c.level === '深套区';
        var _ct = _deep
          ? ('；深套档整体 20 根 84.3%（n=464 / 229 票）对未深套 74.9%，五窗 3.9/3.7/9.4/8.3/13.6 —— 中期信号，'
            + '60 根票级 84.9% 对 68.2%；但只在「两根确认」内加分（92.3% 对 86.2%，+6.1pp），'
            + '「两根没跟上」里 −0.5pp 无差别，所以它是第二层、不是门槛')
          : ('；未深套档整体 20 根 74.9%（n=1542 / 316 票）对深套 84.3%，'
            + '但只留深套要丢 76.9% 的点（只保留 23.1%）只换 +7.2pp，深套只作加强、不作否决');
        return '<div style="font-size:10px;margin:1px 0 4px;border-left:3px solid '
          + (_deep ? '#8a2b7a' : '#7a8088') + ';padding-left:6px;color:' + (_deep ? '#8a2b7a' : '#5b6169') + '">'
          + '一买成本区 <b>' + esc(_c.level) + '</b>'
          + '（点价比前 60 日成交均价' + (_c.gap < 0 ? '低 ' : '高 ') + esc(Math.abs(_c.gap).toFixed(2)) + '%，阈值 −15%）'
          + ' → 本档 20 根 <b>' + esc(String(_c.p)) + '%</b>（n=' + esc(String(_c.n)) + '）' + _ct + '</div>';
      })()
      /* v1.60.671：确认之后再分「反攻强度」三档 —— 买侧目前最强的一条（20 根跨度 26.9pp，bootstrap 两条窗口 P=100%）。 */
      + (function () {
        var _g = _p.buy_grade || null;
        if (!_g) return '';
        var _col = _g.g === 'C' ? '#0b6b38' : (_g.g === 'B' ? '#1a56a0' : '#6b7078');
        var _row = _g.g === 'C'
          ? '20 根 95.4%（n=153 / 123 票）、60 根 88.0%，均值 +18.4% / +21.6%'
          : _g.g === 'B'
            ? '20 根 90.5%（n=231 / 163 票）、60 根 77.9%，均值 +13.1% / +13.7%'
            : '20 根 85.1%（n=484 / 243 票）、60 根 65.2%，均值 +8.1% / +6.6%';
        return '<div style="font-size:10px;margin:1px 0 4px;border-left:3px solid ' + _col
          + ';padding-left:6px;color:' + _col + '">'
          + '一买反攻强度 <b>' + esc(_g.name) + '</b>（2 根涨 ' + esc(String(_g.r2p)) + '%，本次实际值）'
          + ' → ' + _row
          + '；四档 20 根 68.5 / 85.1 / 90.5 / 95.4、60 根 58.1 / 65.2 / 77.9 / 88.0 —— 单调三档，'
          + '不是「换个阈值」，是把反攻力度当信息用</div>';
      })()
      /* v1.60.681：一买深跌层（点前 20 根跌幅 ≤ −20%）。双样本：在样本 93.9%（n=231） / 样本外 96.4%（n=111）→ 合并 94.7%。 */
      + (function () {
        var _d = _p.buy_deep || null;
        if (!_d) return '';
        var _hit = _d.level === '深跌';
        var _col = _hit ? '#0b6b38' : '#7a8088';
        var _more = (_hit && _d.pCombo)
          ? ('；再叠成本区深套 ' + esc(String(_d.pCombo)) + '%（n=' + esc(String(_d.nCombo)) + '）')
          : '';
        return '<div style="font-size:10px;margin:1px 0 4px;border-left:3px solid ' + _col
          + ';padding-left:6px;color:' + _col + '">'
          + '一买深跌层 <b>' + esc(_d.level) + '</b>（点前 20 根 '
          + (_d.drop < 0 ? '跌 ' : '涨 ') + esc(Math.abs(_d.drop).toFixed(1)) + '%，阈值 −20%）'
          + ' → 本档 20 根 <b>' + esc(String(_d.p)) + '%</b>（n=' + esc(String(_d.n)) + '）'
          + '；深跌 94.7%（n=342 / 219 票）对非深跌 88.6%（n=1303），差 6.1pp' + _more
          + '；两池票不重叠、方向一致，不是单池噪声</div>';
      })()
      + (function () {
        /* 深跌层只挂在「当前最新一笔」，最新一笔多数不是一买 → 补历史最近一次一买，明确标注不是当前点 */
        if (_p.buy_deep) return '';
        var _last = null;
        for (var _i = 0; _i < _raw.length; _i++) {
          var _x = _raw[_i];
          if (_x && _x.buy_deep && String(_x.type || '').indexOf('一买') >= 0) { _last = _x; break; }
        }
        if (!_last) return '';
        var _d2 = _last.buy_deep, _hit2 = _d2.level === '深跌';
        return '<div style="font-size:10px;margin:1px 0 4px;border-left:3px dashed '
          + (_hit2 ? '#0b6b38' : '#9aa0a6') + ';padding-left:6px;color:#5b6169">'
          + '历史最近一次一买深跌层 <b>' + esc(String(_last.date || '').slice(0, 10)) + '</b> '
          + '<b>' + esc(_d2.level) + '</b>：点前 20 根 '
          + (_d2.drop < 0 ? '跌 ' : '涨 ') + esc(Math.abs(_d2.drop).toFixed(1)) + '%（阈值 −20%）'
          + ' → 本档 20 根 <b>' + esc(String(_d2.p)) + '%</b>（n=' + esc(String(_d2.n)) + '）'
          + '；<b>不是当前点</b>，只说明上一次一买落在哪一档，别当今天的入场依据</div>';
      })();
  })();
  /* v1.60.668 一卖侧对称披露（诊断发现卖侧确认档此前完全看不见）：
     工程门槛集 buy_sell_candidates 在真实看盘日几乎不产出一卖候选 —— sh600588 近期窗口
     3 个抽样日里 0 个一卖候选，而同批 raw 有一卖 6 个（全部带确认档）。661 建的卖侧
     「双确认 / 只顺势 / 无确认」因此只存在于数据里。这里与买侧同法：卡顶披露原文口径最近一卖。
     376 票 / 2197 个一卖点实测：有确认 87.7%（n=901 / 315 票）对无确认 76.7%（n=1199 / 329 票），
     差 11.0pp 且越拖越开（5 根 98.3/88.8、10 根 93.1/82.6、20 根 87.7/76.7、40 根 84.0/73.0、60 根 82.0/70.3）；
     卖侧结构成色只差 3.4pp（过滤 +1.2pp），判为不成立，所以这里不印成色数字。 */
  (function () {
    var _selAll = (d && d.buy_sell_candidates) || [];
    for (var _si = 0; _si < _selAll.length; _si++) { if (/一卖/.test(String((_selAll[_si] || {}).type || ''))) return; }
    var _selRaw = ((d && d.buy_sell_raw && d.buy_sell_raw.points) || []).filter(function (q) { return q && /一卖/.test(String(q.type || '')); });
    if (!_selRaw.length) return;
    _selRaw.sort(function (a, b) { return String(a.date || '') < String(b.date || '') ? 1 : -1; });
    var _sp = _selRaw[0], _sc = _sp.sell_confirm || null, _st;
    var _sv = _sp.sell_vol || null;
    var _sg = _sp.sell_grade || null;
    if (!_sc) _st = '· 点后不足 2 根，还没到验证窗口';
    else if (_sc.level === '无确认') _st = '· <b>无确认</b> → 20 根 73.4%（n=3268 / 637 票），只减一半、留观察仓，别当已卖对';
    else _st = '· <b>' + esc(_sc.level) + '</b> → 20 根 ' + esc(String(_sc.p || '')) + '%（n=' + esc(String(_sc.n || '')) + '），有确认档整体 84.5%';
    h += '<div style="font-size:10px;color:#6b7078;margin:2px 0 4px;border-left:3px solid #d0d4d9;padding-left:6px">'
      + '原文口径最近一卖 <b>' + esc(String(_sp.date || '').slice(0, 10)) + '</b>'
      + ((_sp.price !== null && _sp.price !== undefined) ? (' @' + esc(_sp.price)) : '')
      + ' ' + _st + '。本次工程门槛没产出一卖候选，这一条只作对照、不算候选。'
      /* v1.60.673 新鲜度：把「最近一卖」到底是前几天还是两年前说清楚，并给出 20 根兑现窗口还剩多少。 */
      + (_sp.age_bars !== undefined && _sp.age_bars !== null
        ? ('<br>距今 <b>' + esc(String(_sp.age_bars)) + ' 根</b>'
          + (_sp.age_days !== undefined && _sp.age_days !== null ? '（' + esc(String(_sp.age_days)) + ' 个自然日）' : '')
          + '——' + (_sp.age_bars <= 3 ? '仍在 20 根兑现窗口开头，可当现在的观察点'
            : (_sp.age_bars <= 20 ? '20 根兑现窗口已走过 ' + esc(String(_sp.age_bars)) + ' 根、只剩 ' + esc(String(20 - _sp.age_bars)) + ' 根'
              : '窗口早已走完，只作结构复盘，不能当现在的卖点')))
        : '')
      + '<br>一卖确认档：有确认 <b>84.5%</b>（n=3305 / 694 票）对无确认 <b>73.4%</b>（n=3268 / 637 票），差 11.1pp；'
      + '60 根 77.4 / 68.0——越拖越开（差 11.1 → 9.4pp，仍同向）。结构成色在卖侧只差 3.4pp，判为不成立，未上卡面。'
      + '<br>★ v1.60.685 40 根：<b>79.7%</b>（n=3162 / 681 票）对 <b>70.2%</b>（n=3176 / 626 票），差 9.5pp——比 20 根的 11.3pp 收窄，'
      + '承接这条判据的威力集中在 5~20 根，越往后越让位给「破位强度」。40 根为 675+681 两池合并主口径；'
      + '684 的第三池单池口径曾给 82.0 对 73.8（差 8.2pp），样本只有两池的 1/4.5 且抽到偏强一段，已降级为备注。'
      + '<br>★ v1.60.683 前两窗：5 根 <b>98.1%</b> 对 <b>90.6%</b>（差 7.5pp）、10 根 <b>91.7%</b> 对 <b>82.1%</b>（差 9.6pp）'
      + '——承接是卖侧分层最早的判据（三档 5 根只差 1.5pp），5 根就能分出「有没有承接」。'
      + '★ v1.60.682 两池合并重算：668 的 87.7 / 76.7 是 376 票 2197 点单池，池子扩到 745 票 20305 点后'
      + '水平下移 3.2 / 3.3pp，档间差 11.0 → 11.1pp 原样复现（在样本 84.3 / 74.1、样本外 84.8 / 72.2）。'
      + ((_sp.sell_t20 && _sp.sell_t20.v !== null && _sp.sell_t20.v !== undefined)
        ? ('<br>★ v1.60.697 tb（离 20 日低点涨幅，无前视）<b>' + esc(String(_sp.sell_t20.v)) + '%</b>'
          + '（' + esc(String(_sp.sell_t20.tier || '—')) + ' 档，切点 ' + esc(String(_sp.sell_t20.cut)) + '）→ '
          + esc(String(_sp.sell_t20.txt || '')))
        : '')
      + (_sv
        ? ('<br>一卖量能（新判据）：<b>' + esc(_sv.level) + ' ' + esc(String(_sv.amp)) + ' 倍</b>'
          + ' → 20 根 <b>' + esc(String(_sv.p)) + '%</b>（n=' + esc(String(_sv.n)) + '）'
          + '；放量 83.1%（n=1420）对缩量 77.8%（n=675），差 5.3pp，票级 94.8% 对 86.3%，'
          + '5 根 93.1/92.2、60 根 77.7/69.7——5 根几乎没差、越拖越开，属中期信号。分年 2022/2025 这条会失效，别当硬门槛。')
        : '')
      + (_sg
        ? ('<br>一卖破位强度（新判据）：<b>' + esc(_sg.lv) + '</b>（2 根跌 ' + esc(String(_sg.d2)) + '%）'
          + ' → 20 根 <b>' + (+_sg.p20).toFixed(1) + '%</b>（n=' + esc(String(_sg.n20)) + '）'
          + '、60 根 ' + (+_sg.p60).toFixed(1) + '%（n=' + esc(String(_sg.n60)) + '）'
          + '，均值 +' + esc(String(_sg.m20)) + '% / +' + esc(String(_sg.m60)) + '%。'
          + '三档 81.3 / 87.9 / 90.1（20 根）单调、60 根 74.6 / 79.2 / 85.1（跨度 10.5pp），'
          + '票级 bootstrap（745 票）强破位−确认 +8.76pp [5.45, 12.01] P=100%、强确认−确认 +5.98pp [3.09, 8.94] P=100%。'
          + '<br>★ v1.60.685 40 根：<b>77.0 / 81.5 / 87.3</b>（n=1830 / 898 / 434）；各档自身 5→40 根降幅 <b>20.5 / 17.5 / 11.5pp</b>，'
          + '而三档之间跨度按窗看 5 根 1.3 → 10 根 6.7 → 20 根 9.7 → 40 根 10.3pp，20 根以后只再开 0.6pp——'
          + '「破位有多猛」在 10~20 根就基本显出区分力，40 根是平台，别按「越拖越开」推持仓周期。'
          + '40 根为 675+681 两池合并主口径（851+374 票、6338 点 / 734 票）；684 的第三池单池值 78.7 / 84.7 / 91.2 系统性偏高 1.7 / 3.2 / 3.9pp，仅作历史备注。'
          + '<br>★ v1.60.683 前两窗：5 根 97.5 / 98.9 / 99.0（跨度仅 1.5pp）、10 根 89.3 / 94.2 / 96.1（6.8pp）。'
          + '5 根几乎无差不是「三档一样准」，而是切档用的就是「点后第 2 根跌幅」，5 根窗口与判据同源——不能当独立证据；'
          + '10 根跨过判据用的那 2 根，才算真窗口。'
          + '<br>★ 20 根路径：最低点中位 −14.83 / −19.09 / −24.32%，20 根内反弹 ≥+2% 的 38.3 / 28.4 / 22.9%——'
          + '但「先给 +2% 回抽、之后才跌破 −5%」只有 <b>2.8 / 0.0 / 0.0%</b>，等回抽再走的窗口近乎不存在，'
          + '看到的 +2% 反弹多数是「先跌到 −10% 再弹回来」。'
          + '★ 强破位档 48.1% 是单日近跌停、实际卖不掉（672 的 322 票样本口径，本轮未重算），剔掉后可成交部分'
          + ' 20 根 94.1%（n=51）、60 根 97.7%（n=44）——这一档读成「事后确认崩了」，不是「这里还能卖」。'
          + (_sg.limitRisk ? '本点第 1 根跌幅已 ≥9.8%，正属这一类。' : ''))
        : '')
      /* v1.60.686 卖点后怎么走：双达标窗口（跌≥5% 且最高未过 +3%），两池 6338 点 / 734 票 */
      + '<br>★ v1.60.686 卖点后怎么走（双达标＝窗口内最低 ≤−5% 且最高 <+3%）：'
      + '全部一卖 5/10/20/40 根 <b>68.0 / 70.4 / 61.6 / 51.2%</b>——峰值在 <b>10 根</b>，拖到 40 根掉 19pp；'
      + '同期「反弹过 +3%」的比例 9.5 / 19.7 / 34.5 / 47.8%，40 根近一半会反弹回去。'
      + '有确认档 5 根 <b>94.1%</b>（n=3162），无确认档 5 根只有 <b>42.0%</b>、10 根才到峰值 53.8%（n=3176）。'
      + '机制：5 根内已跌到 −5% 的占比，有确认 <b>96.9%</b>、无确认仅 <b>51.0%</b>——无确认不是走得慢，是前 5 根常常还没塌。'
      + '⇒ 有确认的一卖：<b>5 根内就走</b>；无确认：拖到 10 根是极限；40 根以上不叫持有，叫等反弹。'
      + '（这条与上面 685 的「40 根兑现率 74.9%」不是同一件事：兑现率只问收盘在卖点之下，双达标才问「跌到位且没反弹」。）'
      /* v1.60.687 首根方向：一卖后第 1 根收盘涨跌决定窗口，无确认 3176 点四档 */
      + '<br>★ v1.60.687 先看首根：一卖「后第 1 根收盘涨跌」决定窗口（无确认 3176 点，5 / 10 根双达标）——'
      + '首根 ≤−1%：<b>54.9 / 66.1%</b>；−1~0：31.1 / 46.1%；0~+1：27.0 / 40.7%；+1~+3：14.1 / <b>20.9%</b>（10 根反弹过 +3% 达 70.9%）。'
      + '⇒ 首根还在涨就把窗口从「10 根」压到「不等」：跌是照跌（该档 40 根 91.9% 跌过 5%、最低中位 −17.0%），脏的是路径。'
      + '（有确认 ≡ 首根 ≤−3%，与档位是同一件事；687 只在无确认内部再切一刀。）'
      /* v1.60.688 第二根确认：首根 ≤−1% 后再看第 2 根是续跌还是反弹 */
      + '<br>★ v1.60.688 第二根确认：首根 ≤−1% 之后，第 2 根<span style="color:#e5484d">续跌 ≥1pp → 78.7%</span>（n=808，5 根 78.5% ≈ 10 根，第 5 根内已到位）；'
      + '平 ±1pp → 56.1%（n=758）；反弹 ≥1pp → 53.6%（n=209）。'
      + '⇒ 「平」档 33.4% 卡在「10 根还没跌到 −5%」，所以这条筛子真正筛的是<b>磨</b>，不是跌深；'
      + '反弹档的失败 33.0% 是「弹过 +3%」而不是「不跌」（该档 20 根最低中位 −11.29%）。'
      /* v1.60.689 适用范围：同一条筛子换池子跑的结果 */
      + '<br>★ v1.60.689 适用范围：这条筛子只在<b>首根已跌</b>时才是强因子。首根 &gt;−1% 的 1401 点里，续跌 43.0% / 平 35.3% / <span style="color:#e5484d">反弹 14.9%</span>（基准 38.3%，幅度只剩 +4.8pp）；'
      + '但<span style="color:#e5484d">首根没跌 + 第 2 根还弹 ≥1pp</span> 的 94 点，10 根双达标仅 14.9%、会弹过 +3% 的占 63.8% ⇒ 这是「别在弹上加弹」的硬排除。'
      + '全体无确认一卖（3176 点）61.2 / 47.6 / 41.6 仍单调但只差 19.6pp；<b>含确认的全量池禁用</b>——74.6 / 65.6 / 68.3 非单调（反弹档反高于平档），信号一混入首根 ≤−3% 的样本就失效。'
      /* v1.60.690 聚合假象：689 的 +4.8pp 是 C/D/E 合并值，拆开后 C 档与 B 档同效力 */
      + '<br>★ v1.60.690 更正 689：那句「首根没跌只有 +4.8pp」是<b>聚合假象</b>。把首根四档拆开、各算续跌档相对<b>本档基准</b>的提升：'
      + '−3~−1 66.1→<span style="color:#e5484d">78.7%（+12.6）</span>、−1~0 46.1→<span style="color:#e5484d">57.5%（+11.4）</span>、0~+1 40.7→47.2（+6.6）、&gt;+1 16.1→16.4（+0.3，池A +1.4 / 池B −1.8 两池反向）。'
      + 'C 档（−1~0）与 B 档效力几乎相同，被 E 档 305 点（占合并档 22%）拖平到 +4.8 ⇒ <b>适用边界从「−3~−1」扩到「−3~+1」</b>，真正失效的只有首根 &gt;+1。'
      /* v1.60.691 第二道筛子：t20（离 20 日低点的涨幅），与首根档独立可叠加 */
      + '<br>★ v1.60.691 第二道筛子 <b>t20 = 点当日收盘相对 20 日最低价的涨幅</b>（<span style="color:#b71c1c">697 更正：这句话是引擎侧 tb 的定义；池数据里那个也叫 t20 的字段实为「点后 20 根最高涨幅」，前视，下面的数字因此全部作废，见 v1.60.697 五行</span>）。它和首根档几乎无关（ρ=−0.11）、和 r20 同族但不重合（ρ=0.55），所以能叠在 66.10~66.12 之上。四档各切三档（低 ≤2.13 / 中 / 高 &gt;5.12）：'
      + 'B 66.1→<span style="color:#e5484d">80.1 / 81.3</span> / 36.9、C 46.1→<span style="color:#e5484d">64.2</span> / 43.5 / 27.4、D 40.7→<span style="color:#e5484d">65.5</span> / 23.8 / 22.9、E 16.1→32.5 / 3.5 / 7.1。'
      + '再叠「第 2 根续跌」：<b>B 78.7→91.3（n=288）/ 92.3（n=284）</b>、<b>C 57.5→82.2（n=135）</b>，是这条链目前最高的一格。'
      + '反过来 <span style="color:#e5484d">t20 &gt;5.12（20 日内已离低点涨 5% 以上）四档全崩</span>——B 档掉到 36.9（−29.2pp），这种点位连「再跌到 −5%」的本钱都没有，<b>别拿 78.7% 硬套</b>。'
      + '<br>★ v1.60.692 <b>首根就涨（&gt;+1%）那一档：只看 t20 极低，别再叠第 2 根</b>。这档本来只有 16.1%（n=305），但 t20 &lt;1.37（它自己的下四分位）→ <span style="color:#e5484d">44.7%（n=76）</span>，切点从 0.5 挪到 5.12 是单调的 50.0/46.2/44.7/36.5/32.5/26.3/23.3/20.4，八年每年都高于 16.1%；而「第 2 根续跌 16.4 / 平 19.7 / 反弹 0.0」在这一档里分不开——第 2 根在这里没有信息量。'
      + '<br>★ v1.60.692 <b>极弱势双确认：t20&lt;2.13 且 r20&lt;−9.7 → 127 点全部双达标（100%）</b>，池A 93 / 池B 34 各自 100%，2019~2026 每年 100%；网格 t20&lt;1~4 × r20&lt;−15~−9.7 的 15 个格子全都 ≥98.1%，最宽一格 219 点仍 100%。<b>但这是位置状态不是因果预测，实盘按 ≥95% 对待，别当必胜</b>。反向同样硬：t20≥5.12 掉到 47.0%、r20≥−1.83 掉到 59.4%。另外 r20 单独替代不了 t20（B 档中档 85.5 vs 93.7）。'
      + '<br>★ v1.60.693 <b>双确认不用绑「续跌」，也别用在首根已涨的档</b>：同一组切点套四个首根档，B 168 点 99.4% / C 82 点 100% / D 51 点 96.1% / <span style="color:#e5484d">E 76 点只剩 38.2%</span>。B+C+D 合成 <b>301 点 99.0%</b>（池A 99.0/206、池B 98.9/95，2019~2026 只有 2023 93.9、2024 96.6），覆盖是 692 的 2.4 倍而精度只掉 1pp；B 里面非续跌的 41 点也有 97.6%，第 2 根不是门槛。唯一硬门槛是<b>首根 ≤+1%</b>。'
      + '<br>★ v1.60.693 <b>689 那句「首根没跌 + 第 2 根还弹 = 硬排除」是标签不是过滤器</b>：那 94 点只有 14.9% 双达标、63.8% 会在 10 根内弹过 +3%，三档都成立（C 24.1 / D 4.6 / E 0.0），可拿它过滤只抬 B +1.7 / C +1.7 / D +2.5 / E +1.0pp（被剔的只占 6~12%）。正确用法：<b>标中即按 10 根期望 15% 降权，别当筛子</b>。'
      + '<br>★ v1.60.693 <b>全池合并的 19.6pp 作废</b>：拆开是 B 25.1 / C 33.4 / D 42.7 / E 19.7，合并后 19.58 比最小的档内极差 19.67 还低，而 B 与 E 基准差 50.0pp。<b>新规则：合并极差 ≤ 最小档内极差 ⇒ 合并值禁用</b>（690 那条「基准差&gt;15pp 禁合并」的第二入口）。t20 不用改自适应：年度 p17 稳定在 1.22~1.60，改成「当年 p17」8 年里 7 年更差、平均 −3.2pp；衰减在增量（B 续跌低档 +16.9→+10.1pp），2024 的 76.9% 是因为本档基准只有 67.5%。'
      + '<br>★ v1.60.694 <b>t20 管的不是「跌得深」，是「跌下去不弹回来」</b>：换个绕开 −5% 定义的口径，只问「10 根内最高价有没有超过卖点收盘 +3%」。扩样到 4015 点：全池不反弹 72.08%，t20&lt;2.13 → <b>93.98%（n=1345）</b>，t20≥2.13 → 61.05%（n=2670）。分档看最硬：B 100%（657 点）/ C 100%（366）/ D 100%（181）三档<b>一个都没弹过 +3%</b>，合计 1204 点在 5/10/15/20 根四个窗口全是 100%，30 根才掉到 91.20%、40 根 83.89%；E 档只有 42.55%。' 
      + '<br>★ v1.60.694 <b>这个 100% 不是抽分母抽出来的</b>：全池有 3020 个点「跌够 −5%」，其中 826 个（27.35%）仍会弹过 +3%；而双确认选出的 BCD 386 个跌够点里，弹过的是 <b>0 个</b>。也就是说：控不住「会不会跌」，控得住「跌完会不会弹」，t20 正好管后者。窗口越长区分度越大（10 根 +32.93pp → 20 根 +54.01pp → 40 根 +50.05pp），不是短窗噪声；对照 r20&lt;−9.7 单筛 10 根只 72.43%（比 t20 低 21.5pp），所以 r20 替代不了 t20。' 
      + '<br>★ v1.60.694 <b>扩样复核：旧结论全部守住</b>（3176 → 4015 点，6 池去重，v674 的 344 点因缺 close0/seq 整批排除）。四档基准几乎没动（B 65.80 / C 47.59 / D 42.55 / E 15.76，B−E 差 50.04pp）；双确认 B+C+D <b>390 点 98.72%</b>（旧 301/99.00，覆盖 +29.6% 只掉 0.28pp），E 档 91 点 37.36%（旧 38.16）；E 档 t20&lt;1.37 仍是 44.94%（89 点）；up 标签 115 点 17.39%（过滤增益仍只 1.0~2.0pp，仍是标签不是过滤器）。5 条失败点全部「跌不到位」（10 根最低只到 −3.66~−4.88），没有一条「跌够了却又弹过 +3%」。' 
      + '<br>★ v1.60.694 <b>t20 取消「中档」独立成档，改两档</b>：2.13~5.12 这个中档只在 B 档真有效（+14.64pp），C −1.41（噪声）、D −20.55、E −12.90 是反向。合并成「≥2.13」后全池 47.38%（n=2670，比基准 −7.09pp），四档全部不优于本档基准 → <b>&lt;2.13 留作筛子，≥2.13 一律降权</b>，不必再分中/高。另外「双达标下沿放宽到 −3.5 能到 64.78%」是定义放宽不是变准，别当成果。' 
      + '<br>★ v1.60.694 <b>693 的「合并极差 ≤ 最小档内极差」这条第二入口，扩样后不触发了</b>：合并 21.10 &gt; 最小档内 16.97（693 时是 19.58 对 19.67，只差 0.09pp 才卡住）。<b>把它降级成辅助提示</b>；真正稳的主判据是「基准差 &gt;15pp」，本轮 50.04pp 仍明确触发，合并值照旧禁用。' 
      + '<br>★ v1.60.695 <b>694 那条「t20≥2.13 一律降权」在 B 档砍错了</b>：把中档 2.13~5.12 单独拎出来看，B 档是 <b>81.84%（n=859）</b>，比低档 &lt;2.13 的 80.97%（n=657）还高 0.87pp；真正崩的只有 <b>≥5.12 的 34.52%（n=759）</b>。按 694 执行，等于把 B 档 2275 点里 <b>37.8% 的好点</b>一起降权。新规则：<b>B 档切点放到 5.12，C/D/E 仍用 2.13</b>。' 
      + '<br>★ v1.60.695 <b>合并后的净效果（4015 点，命中＝10 根内跌够 −5% 且没弹过 +3%）</b>：不过滤 54.65%；694 两档 70.71%（n=1345，覆盖 33.5%）；<b>695 分档 75.05%（n=2204，覆盖 54.9%）</b>——命中高 4.34pp、覆盖还多 21.4pp；只有双确认 78.29%（n=1018，覆盖 25.4%）；<b>695 分档 + 双确认 92.18%（n=716，覆盖 17.8%）</b>，而 694 同口径 91.81% 却只有 354 点，<b>覆盖直接翻倍</b>。' 
      + '<br>★ v1.60.695 <b>t20 第一次真的接进信号了</b>：此前 691~694 四轮，t20 只活在统计表里，运行时一个字都没算。现在每个一卖点都现算 t20 = 当根收盘 ÷ 20 日最低价 − 1（20 日含当根），再按档位给切点，输出「过没过 / 本档历史命中 / 该不该降权」。B 档拿 2.13 去砍会错杀，这句话直接写在信号文案里。' 
      + '<br>★ v1.60.695 <b>9 根与 10 根口径正式合并</b>：以前「双达标」用 j=n−2（实为 9 根）、「不反弹」用 j=n−1（真 10 根），两套窗口同时存在。把双达标也换成真 10 根重算：B 65.80（±0.00）/ C 48.33（+0.74）/ D 41.83（−0.72）/ E 16.58（+0.82）/ 全池 54.65（+0.18）——<b>差都在 ±0.82pp 内，旧结论一条不翻</b>，但从此只认 10 根一个口径。' 
      + '<br>★ v1.60.695 <b>分年复核：8 年 8 年都比 694 高</b>（2019 +4.41 / 2020 +2.00 / 2021 +2.95 / 2022 +2.96 / 2023 +3.64 / 2024 +2.01 / 2025 +5.36 / 2026 +5.27pp），不是某一年撑起来的。最弱的仍是 2025（695 也只有 63.04%），但那年全池基准本来只有 45.72%。' 
      + '<br>★ v1.60.696 <b>量能第一次接进信号：E 档放天量的卖点，多半不是顶</b>：802 票日线补采 volume（33 MB，4015 点里 3989 点可算），E 档（点后首根已涨 &gt;1%）在「最近 60 根量能分位 ≥90%」时 10 根命中只有 <b>10.53%（n=190）</b>，分位 &lt;90% 是 <b>23.16%（n=177）</b>——差 12.64pp，而且 2020~2026 七年七年都是这个方向。'
      + '<br>★ v1.60.696 <b>量能只能用在 E 档，B/C 档几乎无效</b>：同一把尺子，B 档缩量/天量 65.98% vs 65.33%（+0.65pp）、C 档 48.75% vs 47.57%（+1.17pp），等于没差别；D 档看着有 12.78pp，但叠上 695 的 t20 之后砍掉的那 53 点命中 67.92%、留下的 67.97% —— 纯属白杀样本。所以这条规则<b>只对 E 档生效</b>，不是全局阈值（694 就栽在拿聚合差升级成全局规则上）。'
      + '<br>★ v1.60.696 <b>E 档强缩量才是真卖点</b>：当根量只有 20 日均量的 1 倍以下时，E 档命中 <b>40.00%（n=45）</b>，其余只有 13.35%（n=322）；再叠上 t20 低档（&lt;1.368）后 58.33%（n=24）；反过来 t20 低档里若是天量，只剩 32.50%（n=40）。「无量反抽才是顶，放量上冲是启动」这句老话，在 4015 点上是能验出来的。'
      + '<br>★ v1.60.696 <b>叠加 695 分档规则的净效果</b>：75.05%（n=2204，覆盖 54.9%）→ <b>76.72%（n=2135，覆盖 53.2%）</b>，砍掉 69 个 E 档天量点（这批只有 23.19%），命中 +1.67pp、覆盖只少 1.7pp；和双确认叠加后仍是 92.18%（n=716）不变——因为双确认点首根必然在跌，压根不在 E 档。'
      + '<br>★ v1.60.696 <b>分年：2020~2026 七年全正，2019 持平</b>（2020 +4.13 / 2021 +1.85 / 2022 +2.49 / 2023 +1.88 / 2024 +0.82 / 2025 +1.23 / 2026 +1.26pp；2019 那年 24 点里没有 E 档天量，所以没动）。量能维度不是靠某一年堆出来的。' 
      + '<br>★ v1.60.697 <b>口径纠错：695/696 的 t20 数字是前视的，全部作废</b>。池数据里那个 t20 实测是「<b>点后 20 根最高涨幅</b>」（与点后最高涨幅相关 <b>r=0.976</b>，与点后最低跌幅只有 0.185）——它用了卖点之后的数据，实盘算不出来；更要命的是命中条件本身要求「10 根内最高 &lt; +3%」，涨得高自然不可能命中，<b>「t20 越高命中越低」是恒等式，不是发现</b>。694 那套「≥5.12 四档全崩」就是这么来的。'
      + '<br>★ v1.60.697 <b>换成无前视口径后，方向整片反过来</b>。tb = 当根收盘 / 20 日最低（含当根）−1，只看当根及之前，在 4015 点上重扫：B 档 tb≥12 <b>68.29%（n=1476）</b> vs tb&lt;12 60.91%（n=788）；C 档 56.19/557 vs 37.18/390；D 档 45.10/255 vs 37.34/158；只有 E 档反着来——tb&lt;8 是 <b>28.95%（n=38）</b>、tb≥8 只有 15.15%（n=330）。'
      + '<br>★ v1.60.697 <b>为什么高 tb 反而更靠得住</b>：tb 低 = 才刚离开 20 日低点就报卖，那是跌途里的小反抽，空头还没走完；tb 高 = 已经反弹 12% 以上才报卖，一卖打在反弹末端，跌回去的概率大。E 档相反是因为 E 本身就「首根还在涨」，此时 tb 又高就是强势延续。'
      + '<br>★ v1.60.697 <b>定稿与新净效果（这是现在唯一能引用的数字）</b>：B/C/D 档 tb≥12 通过、E 档 tb&lt;8 通过（A 档不判；当时以为 A 档只有 23 点，<span style="color:#b71c1c">698 已查实那是「无确认」子集里的 23 点，全部一卖里 A 档其实有 3998 点，见下方 698 五行</span>），无确认池 <b>54.65%（n=4015）→ 62.56%（n=2313，覆盖 57.6%）</b>，2019~2026 <b>八年八年全正</b>（+2.6 ~ +11.6pp）。比 695 宣称的 76.72% 低 14pp——因为那个数字本来就不存在。'
      + '<br>★ v1.60.697 <b>量能在新口径下更硬，而且不再靠前视字段</b>：E 档 tb&lt;8 且非天量 <b>44.00%（n=25）</b>、天量 <b>0.00%（n=13）</b>；E 档 tb≥8 里天量 11.17%（n=188）对非天量 20.57%（n=141）。13 个点全灭不能当结论，但方向和 696 完全一致。'
      + '<br>★ v1.60.698 <b>把规则搬出「无确认」这一档，放到全部一卖点上</b>：补齐 141 票日线后一卖类 943 票、8013 点（tb 可算 6931）。697 的切点原封不动照用，全池 <b>67.97% → 75.72%（n=5252，覆盖 75.8%）</b>，被砍的 1679 点只有 43.72%，2019~2026 <b>八年八年全正</b>（+3.6 ~ +9.6pp）。<b>规则的全部作用都在「无确认」那一档（54.63%→62.56%，+7.9pp）</b>——只顺势与双确认全在 A 档，A 档不判，所以这两档一点没动（86.41% 与 85.52% 原样）。'
      + '<br>★ v1.60.698 <b>sc 不是独立因子，它只是档位的影子</b>：A 档 3998 点 100% 是「只顺势 2461 + 双确认 1537」（无确认 0 点）；B/C/D/E 4015 点 100% 是「无确认」（只顺势/双确认 0 点），交叉表零例外。因为 A 档判据「首根收盘跌 ≥3%」必然蕴含 sc 判据「2 根内最低跌 ≥3%」。<b>所以 683 立的「有确认 84.5% 对无确认 73.4%，有确认是加分项」，只是「A 档 86.0% 对 BCDE 54.65%」的另一种说法，以后不许再当独立加分项叠加。</b>'
      + '<br>★ v1.60.698 <b>A 档不能设切点（本轮唯一被否证的候选改进）</b>：A 档 tb&lt;8 有 92.09%（n=177）、tb&lt;12 有 90.65%（n=460），看着很香；但分年一拆就散（2020 只有 79.03% 对本档 86.06%、2025 84.08% 对 87.19%，两年反向），而且把「A 档 tb&lt;16」并进规则后全池从 <b>75.72% 掉到 69.20%</b>（n=3133）——A 档本身 85.99%，拿任何切点去筛都在砍八十几命中的样本，纯白杀（696 铁律）。<b>A 档维持不判。</b>'
      + '<br>★ v1.60.698 <b>「切点不能按留批命中率优化」这个坑必须记住</b>：按票 LOO（943 折 × 1715 个组合），每一折都选到网格边界 B20/C20/D20/E4、留出集 79.03%（n=4048）——因为 A 档占 57.7% 且不判，B/C/D 砍得越狠留批越接近 A 档的 86%，所以「命中率最大化」永远偏好砍到底、在数学上不可识别。正确定切点只能看<b>档内切点两边的命中差</b>：B 档 8→7.50 / 10→7.54 / 12→7.38 / 14→6.74，C 档 8→21.66 / 12→19.01 / 16→14.32，D 档 10→10.05 / 12→7.76 / 16→0.62 —— 峰值都在 8~12 这一段，<b>12 就在平台上</b>。逐档微调到 B14/C16/D12/E8 能把自评做到 76.82%、B16/C20/D12/E6 做到 77.63%，但每档增量只有 0.4~0.5pp，而 n≈500 的标准误约 2.3pp，全部落在抽样误差内，且 C/D 抬到 20 时档内区分度从 19.01 掉到 6.31，是靠砍量换的。<b>切点锁死 12/8，本轮不改。</b>'
      + '<br>★ v1.60.698 <b>顺带否掉一个长期假设</b>：只顺势 86.41%（n=1862）对双确认 85.52%（n=1077），差 0.89pp、分年八年在 −2.86 ~ +7.95 之间来回摆、没有一致方向 ⇒「双确认比只顺势更靠得住」不成立。这个假设活了很久，是因为「双确认」在交叉表里总和 A 档一起出现，把档位的作用记到了它头上。'
      + '<br>★ v1.60.699 <b>兑现窗口审计：一卖报出后 5~8 根是主要兑现段，不是 10 根</b>：全池（8013 点）W3 63.11 / W5 70.05 / <b>W8 71.50</b> / W10 70.29 / W12 68.26 / W15 65.12 / W20 61.24 / W30 55.35。分档峰值不同：A 档 W5 93.52 最高、B 档 W8 66.07、E 档 W12 16.85。10 根以后「没弹过 +3%」这条约束开始吃掉命中率（A 档 W10 85.99 → W30 64.78，掉 21.21pp）。<b>兑现盯 5~8 根，别死等 10 根。</b>'
      + '<br>★ v1.60.699 <b>阈值敏感度：A 档结论最稳，B/C/D 的数字高度依赖 −5% 口径</b>：窗口固定 10 根时，A 档 −3 86.57 / −5 85.99 / −6 84.52 / −8 79.36（掉 7.21pp）；B 档 −3 77.80 / −5 65.80 / −6 58.07 / −8 44.00（掉 33.80pp）；C 63.91→31.07、D 54.57→26.20。<b>以后引用「B 档 65.80%」这类数字，必须把「10 根 / 跌够 −5% / 没弹过 +3%」三条口径一起带上</b>，否则换个阈值就是另一个数。'
      + '<br>★ v1.60.699 <b>A 档内部能再分层：首根跌幅越深，后续命中越高</b>：浅（3~5%）82.65%（n=1712）/ 中（5~7%）86.44%（n=981）/ 深（7% 以上）<b>90.04%</b>（n=1305）。深−浅 <b>+7.39pp，SE 1.23pp，z=5.98</b>；分年 <b>7/7 年深 &gt; 浅</b>（+0.9~+11.6pp）；按票留一 876 折次序翻转 0 折、最差 gap 仍 +7.19pp。这是 698 否掉 tb 切点之后，A 档里唯一还站得住的增量信息。'
      + '<br>★ v1.60.699 <b>但深度只能排序，不能砍点（696 铁律第三次）</b>：只砍最浅 1pp 桶（3~4%，955 点）→ 全池 70.29% 掉到 68.89%（n=7058）；砍到 5%（3~5%，1712 点）→ 66.93%（n=6301）；只留 A 档深跌+全部非 A → 63.33%（n=5320）。因为浅档本身 82.65% 仍远高于全池 70.29%，砍它必然降全池。<b>用法：深档优先、可按最大仓位；中档正常；浅档仓位减半 —— 一点都不砍。</b>'
      + '<br>★ v1.60.700 <b>池里一半以上的字段是点后量（前视），这轮差点又栽一次</b>：A 档内按 r20 三分位，低组 92.49%（n=1332）对高组 72.62%（n=1333），z=−13.52，分年 7/7 同向、按票 5 折/10 折全同向、砍尾还把全池抬 0.89pp —— 结果查生成脚本（tools/_v685_collect.js 142~146 行）发现 <b>r20 = 点后第 2 根起算 20 根涨幅</b>，和命中条件「10 根内别弹过 +3%」同义反复。同样的坑 697 踩过（t20，r=0.976），这是第二次，所以白名单写死在引擎里。'
      + '<br>★ v1.60.700 <b>能用的只有这几个</b>：c1（档位，点后第 1 根，属「档」不属「因子」）、pre20 / pre60（点前 20 / 60 日涨幅）、周线那组（wDifPct / wHistPct / wPos / wDifUp / wHistD，取点前一周）。<b>r20 / r40 / r60 / ri20 / ri40 / ri60 / t20 / d20 / t40 / d40 / t60 / d60 全部前视，一个都不能进判定。</b>'
      + '<br>★ v1.60.700 <b>唯一真非前视的 pre20（点前 20 日涨幅）只值 4.19pp，而且不稳</b>：A 档内低 1/3（≤6.8%）88.06%（n=1332）/ 高 1/3（≥18.54%）83.87%（n=1333），差 4.19pp、z=3.12；但十分位从 87.22 到 89.75 再回到 81.50（不单调），分年 5/7（2020 −11.06、2025 −4.41 反向），按票 5 折有一折 −1.36、10 折有两折为负。<b>结论：只标强弱、不改判定、不设切点。</b>'
      + '<br>★ v1.60.700 <b>699 留下的「深档内部再分」这条，到此为止</b>：深档 1305 点按首根跌幅再分三档——−7~−10 有 88.90%（n=739）/ −10~−15 有 <b>92.77%</b>（n=429）/ ≤−15 只剩 87.59%（n=137），最深那批反而回落，最深−最浅 gap=−1.31pp（z=−0.45）。<b>不单调 ⇒ 深档内部不能再分，A 档到「三档」就到底了。</b>'
  + '<br>★ v1.60.701 <b>这轮换了问法：不再找新因子，改问「卖点报出之后该什么时候卖」</b>——第一步就把前几轮的直觉推翻了：不是拿得越久越好，是越早越好。'
  + '<br>★ v1.60.701 <b>持有曲线（8013 点 / 943 票真实回测，多头口径：成交价比卖点当根低多少）</b>：次日 −3.76% / 第 5 根 −6.72% / 第 10 根 −7.30% / 第 15 根 −7.47% / 第 24 根 −7.56%。<b>「次日全卖」比「等满 10 根」好 3.54pp，分年 8/8、按票 20 折 0 负折（+1.18 ~ +7.90）</b>；尾部同向：P5 次日 −11.34% vs 第 10 根 −21.63%。'
  + '<br>★ v1.60.701 <b>分批止盈被否证</b>：次日一半 + 第 5 根一半是 −5.24%（比次日全卖差 1.48pp），次日一半 + 第 10 根一半 −5.53%（差 1.77pp），<b>8/8 年全负、20 折全负</b>。以前「分批更稳」的直觉在这批一卖点上不成立：命中组（该卖的）等 10 根多亏 5.55pp，假信号组等 10 根才回本 1.2pp，可事前分不出是哪一类。'


  + '<br>★ v1.60.706 <b>样本外复核过了：位置分档的切点不用重估</b>——换一批<b>完全不重叠</b>的票池（候选表下标 1400 之后，705 最大用到 1283）重采 <b>1155 点 / 371 票</b>，同一采集器同口径硬套 705 的三档：弱 53.6% / 中 82.7% / 强 95.0%，<b>强 − 弱 +41.4pp</b>（原池 +46.0pp）。合池 2425 点：49.8 / 82.7 / 94.3，+44.5pp，按票 20 折 <b>20/20</b>（最差 +14.2pp）。但 706 单独池只有 13/15，最差 −5.9pp —— 整体迁移成立，单池折内不总成立。'

  + '<br>★ v1.60.706 <b>一次被自己否掉的修法：波幅改成「相对自己」反而更差</b>——我先猜 atr20 绝对值跨票不可比，做了 atr_rel = atr20 ÷ 该票点前 120 根滚动 atr 中位。结果强档从 <b>94.3% 掉到 87.8%</b>，弱−中差从 33pp 缩到 28pp。两池 atr_rel 分布几乎相同（下四分位 0.838 / 0.841），说明差异来自「哪些票」而不是「票内位置」——<b>绝对阈值不是缺陷，是特征：本来波动就大的票确实更容易跌。</b>'

  + '<br>★ v1.60.706 <b>多切出一档「极强」(atr &gt; 5.00)：命中只高 4 个点，空间几乎翻倍</b>——两池 96.2% / <b>96.9%</b>，合池 <b>96.5%</b> 跌 3%、<b>90.2%</b> 跌 5%、10 根后 <b>−7.04%</b>（强档 −3.75%）；分年 2025 96.6% / 2026 96.5%。阈值 4.50~6.00 平坦（96.4~96.6%）。另查：<b>量能救不了弱档</b>（弱档内缩量/平量/放量 50.5/46.1/52.9，两池方向相反），但量能是「空间」维度（中档 79.7→85.7、强档 92.3→96.3）。'

  + '<br>★ v1.60.707 <b>数据层自查：你看到的卖点里 72% 会被引擎自己改写</b>——此前所有样本都只有最近 3 年（接口单次 800 根）。这轮改成<b>分段拉 6 段拼成 13 年</b>（约 3228 根，2014-03 ~ 2026-11），重采 <b>503 点 / 132 票</b>，并给每个点记一个「存活」标记：拿到全量数据后，这个点还在不在。结果 <b>只有 27.6%（139/503）站得住</b>，其余 72.4% 被后续的笔/中枢延伸把趋势背驰重算掉。两类的兑现完全不是一回事：站住 <b>跌3% 89.9% / 跌5% 74.1% / 10 根后 −6.02%</b>，改写 <b>66.5% / 44.5% / +0.55%</b>（几乎不跌）。按票 20 折 <b>18/19</b>（最差折差 +0.0pp），<b>2015~2026 十二个年份逐年一致</b>，没有一年反过来。'

  + '<br>★ v1.60.707 <b>这一条改写了 706 的「极强档 −7.04%」</b>——同一批极强点，站住的那批：跌 3% <b>100%</b>、跌 5% <b>100%</b>、10 根后 <b>−9.42%</b>；被改写的那批：跌 5% 77.1%，10 根后 <b>+2.27%（反而小涨）</b>。也就是说 706 那个 −7.04% 是「72% 临时点混进平均」后的数字，真实的极强空间比它深 2.4pp。四档各自的存活率：弱 26.9% / 中 23.5% / 强 <b>33.6%</b> / 极强 31.4%（波幅大的票点更容易站住，这也是 706 极强档命中率高的另一半原因）。卡面的 sell_pos 因此多了一个 <b>keep</b> 字段：这一格的点有多大比例站得住，以及「报点后 40 根内回看，点不在了就是临时点」。'

  + '<br>★ v1.60.707 <b>顺手查清了「周线一卖跑不通」的真相：不是数据不足，是级别本身太稀</b>——原生周线（<code>param=xx,week</code>，键名 <code>hfqweek</code>）能拉 <b>480 根 / 9.4 年</b>，结构是够的（笔 28~37、段 3~6、中枢 3~5，远多于之前「800 根日线聚成 170 根周线」的 4~14 笔），<b>但一卖仍然 0 个</b>。根因在一卖的定义：它要求「趋势背驰」，而周线级的趋势要跨多年才出现一次 —— 所以多级别共振这条路天然稀疏，别再指望「日线一卖 + 周线一卖同时报」能当筛子。另：<code>ifzq</code> 带日期区间（<code>param=xx,day,起,止,800,hfq</code>）就能往前分段取，单次 800 根的上限不再是天花板 —— 这一条让后续所有样本都能做到 13 年跨度。'

  + '<br>★ v1.60.708 <b>跨池复核：27.6% 不是常数，是「你手上能看到多少根历史」的函数</b>——换<b>零重叠的第二池</b>（706 池 1106 点 / 315 票）同口径重算存活，只有 <b>16.2%</b>，比 707 的 27.6% 低 11.4pp。先别急着说「口径不可迁移」：按采点当时的可见根数分桶，两池在同一桶上几乎重合 —— 300~500 根 <b>11.1% vs 8.4%</b>、500~700 根 <b>20.3% vs 16.0%</b>、700~900 根 <b>26.5% vs 20.9%</b>。合并 1609 点后三档是：&lt;900 根 <b>16.6%</b>（n=1208）/ 900~1600 根 <b>22.6%</b>（n=137）/ &gt;=1600 根 <b>32.6%</b>（n=264），存活率与可见长度的 Pearson r = <b>+0.785</b>。所以两池的差不是池子差，是窗口差。'
  + '<br>★ v1.60.708 <b>这条直接修正 707 的读法：默认 800 根窗口只有 16.6%，不是 27.6%</b>——App 默认取 800 根日线，它落在短档：你此刻看到的卖点，真正站得住的只有约六分之一，不是四分之一。反过来，把窗口拉到 1600 根以上再报的点，存活率升到 <b>32.6%</b>（近三分之一）。四档在合并池上的存活率：弱 <b>16.8%</b> / 中 <b>15.7%</b> / 强 <b>23.5%</b> / 极强 <b>24.3%</b>（全池 19.8%），站住 vs 改写的 10 根后差 <b>7.1pp</b>（−8.30% vs −1.24%），方向与 707 一致、幅度更大。另有一格值得记：<b>极强 × 短窗口</b>的点一旦站住，10 根后是 <b>−15.20%</b>（改写 −4.14%），是所有组合里空间最大的一格 —— 短窗口不是一无是处，是「赌对了赔率最高、赌错了白干」。'
  + '<br>★ v1.60.709 <b>「报点后 40 根回看」真能判点：一致率 91.1%</b>——把窗口截到「点后第 40 根」再跑一次 analyze，点还在的比例 <b>26.8%</b>；这 408 个点里最终站住的 285 个 = <b>69.9%</b>（全池基线只有 <b>19.5%</b>），recall <b>95.6%</b>、一致率 <b>91.1%</b>（1525 个可判点 / 476 票，13 年长历史）。这是第一条<b>不用偷看未来</b>的判点规则：在报点后第 40 根收盘那一刻就能算出来。按窗口分：短 &lt;900 根通过率 46.2% 但其中真站住只有 <b>47.8%</b>（几乎抛硬币）/ 中 <b>70.1%</b> / 长 <b>76.1%</b> —— 窗口短的地方，连引擎自己的 40 根自检都不可信。'
  + '<br>★ v1.60.709 <b>但它只能诊断点、不能改卖出时点：等 40 根再卖要吐掉 6.15 个百分点</b>——conf40 通过的点，在那 40 根里价格已经跌了 <b>−6.96%</b>（全池只跌 −2.14%），等到确认才卖，卖价比「次一交易日开盘卖」低 <b>−6.15pp</b>（全池 −1.50pp）。真会站住的点，是<b>报出来就已经在跌</b>的点；等它自证清白，等于把这段跌幅还回去。价格侧另有两条硬边界可直接用：<b>conf40=0 且 40 根内最高涨幅 ≥15% → 392 点存活 0 个</b>（跨 13 年、两池、三档窗口、四档位置全为 0，等于「这个点百分之百会被改写」）；<b>conf40=1 且最高涨幅 ≤5% → 244 点存活 72.1%</b>。用法：卖出照旧次一交易日开盘（66.28），40 根回看只用来在复盘里给这个点盖章。'
  + '<br>★ v1.60.716 <b>样本采完了：2699 → <u>3561 点 / 558 票</u>（253 只缓存票一只不剩），三段 95% 区间还是全部不跨 1，但<u>跌段下界没有继续抬</u>（1.03 → 1.03）—— 加样本的收益到顶了</b>——715 剩下的 112 只票用同一条快臂采完（4 批前台，每批 32~40 票），新增 862 点（原始 3807 点，去重 246），rk=10 通过 <b>2578 点 / 429 票</b>，基线 52.75%。三段：跌超2% <b>1.088×</b>（1772 点，点级 [1.03,1.15]、票级 [1.06,1.11]）、基本平 <b>0.889×</b>（516 点，[0.80,0.98]）、反抽&gt;2% <b>0.660×</b>（290 点，[0.55,0.77]）。<b>反抽段区间比 715 更紧（上界 0.81 → 0.77），跌段反而原地踏步，说明 715 那句「补样本能抬下界」是个局部现象</b>。只用新采的 233 票单算（1709 点，基线 52.4%）：跌段 1.085（[1.01,1.16]）、平段 0.904、反抽 0.636，同一结论。最狠的独立性检验也做了：每票最多只留 <b>1 个点</b>（429 点池，基线 59.82%），200 次重抽给跌段 <b>1.094 [1.052,1.148]</b>、平段 0.866 [0.737,0.990]、反抽 0.600 [0.417,0.785] —— <b>「区间不跨 1」不是同票多点撑出来的</b>（池平均 6.0 点/票，最多单票 37 点）。'
  + '<br>★ v1.60.716 <b>唯一方向变了的一格：反抽段·三卖从 <u>1.00 抬到 1.50</u>（42.9% → 46.9%，z 从 1.07 到 2.29）—— 九格整体小幅下移，Brier 反而更好</b>——三卖池 459 点 / 296 票：跌段三卖 <b>84.8%</b>（297）对非三卖 51.9%（1475），z=10.49；平段 <b>70.4%</b>（98）对 41.4%（418），z=5.18；<b>反抽段 46.9%（64）对 31.4%（226），1.50×、z=2.29 —— 点级第一次显著</b>，票级聚类区间 [1.06,2.09] 下界也过了 1。<b>但这一格仍是九格里最粗的</b>：票内配对只有 19 票、+20.9pp 区间 [−3.9,+46.5] 跨 0；UP_S 的票级区间 [35.1,60.4] 和 UP_N 的 [22.8,36.6] 仍然重叠。所以卡面写的是「1.50 但有保留」，不是「反抽段三卖可以做多」。九格（rk=10、2578 点）：跌段 51.9/84.8、平段 41.4/70.4、反抽 31.4/46.9，pp5 直接用这张表（k=10 等于表值，只随回看根数缩放）。六种写法同一批点算 Brier：现役 <b>0.24371</b> / 点估计 0.24356 / ×三卖 0.23332 / 反抽 1.00 版 0.23356 / <b>九格 0.22997</b> / 三卖常数 1.35 版 0.23326，九格留一票仍 0.23158；票级 bootstrap 九格相对现役 <b>−0.01374，区间 [−0.01897,−0.00888] 显著更准</b>（715 是 −0.02814，池变大后优势收窄但仍然显著）。现役口径的偏差表：跌段·三卖 −10.6pp、平段·三卖 −4.9pp、<b>反抽段·三卖 +7.6pp 是唯一被低估的一格</b>，这正是把 1.00 改成 1.50 的依据。'
  + '<br>★ v1.60.716 <b>两件「原结论不成立」的自我纠错：① 715 的「平−反抽 +10.6pp 显著」这轮变成 +9.1pp 区间 [−0.6,19.1] <u>跨 0</u> —— 这条差本来就不稳；② 跨池校准倍率从 0.7802 收到 <u>0.7735</u>，而九格口径根本不该乘它</b>——票内配对（扣掉票与票之间的基线差异）这轮：跌−反抽 <b>+18.6pp</b>（152 票，[11.0,26.0]）、跌−平 <b>+9.5pp</b>（205 票，[3.6,15.4]）仍显著，<b>平−反抽 +9.1pp（114 票）掉出显著</b>；三卖格内的配对也一并报：跌段 +37.5pp（143 票）、平段 +35.5pp（39 票）、反抽段 +20.9pp（19 票，跨 0）。校准：池基线 52.75 / 主样本 68.2 = 0.7735，但九格率本身就是在 52.75% 的池上实测的，<b>再乘一次校准等于把同一件事做两遍</b>（715 就是这样在「跌段·三卖」上算出 94.9%、实测 85.5%），所以 pp5 只走九格 × 回看根数曲线，PP_CALIB716 只留作「换算回主样本口径」的对照。'
  + '<br>★ v1.60.715 <b>样本翻到 2699 点（461 票），三段 95% 区间<u>第一次全部不跨 1</u>：跌段下界从 0.99 抬到 <u>1.03</u>，「跌段更安全」终于可以当结论用</b>——把 kcache 里 1651 只 13 年长历史和新票池取差集，捞出 <b>136 只从未进过任何池的票、1249 点</b>（原始 2948 点，去重后 2699 点 / 461 票，rk=10 通过 <b>1870 点 / 332 票</b>，基线 53.2%）。三段：跌超2% <b>1.096×</b>（1272 点，点级 [1.03,1.17]、票级 [1.07,1.13]）、基本平 <b>0.860×</b>（378 点，[0.76,0.96]）、反抽&gt;2% <b>0.683×</b>（220 点，[0.56,0.81]）。<b>714 卡在跌段下界 0.99 差 0.01，这一轮把点数翻了一倍就过了线，说明当时缺的是样本不是结论</b>。怕结论是合并出来的？只用 136 只新票单算（1001 点，基线 52.9%）：跌段 <b>1.098×</b>（681 点，[1.01,1.20] 下界也过 1）、平段 0.861（204 点）、反抽 0.668（116 点）—— 同一结论。同票多点不独立也查了：票级聚类 bootstrap 比点级更窄（跌段点级宽 0.196、票级 0.083），再用票内配对差分把「票与票之间的基线差异」扣掉：跌−反抽 <b>+19.1pp</b>（110 票）、跌−平 +10.1pp（144 票）、平−反抽 +10.6pp（83 票），<b>三个差全部显著</b>。'
  + '<br>★ v1.60.715 <b>「三卖」在段里值多少钱第一次量化：跌段 <u>1.63 倍</u>、平段 <u>1.66 倍</u>、反抽段 <u>1.00 倍（不给加成）</u>；九格后验替掉原来的三重相乘，Brier 从 0.26266 掉到 <u>0.22986</u></b>——三卖池外 336 点 / 218 票：跌段三卖 85.5%（221 点）对非三卖 52.6%（1051 点），z=9.02；平段 68.2%（66）对 41.0%（312），z=4.02；<b>反抽段 42.9%（49）对 34.5%（171），只高 8.4pp、z=1.07 不显著 → 按 1.00 算</b>（九个格子里 UP 两格的区间是重叠的，不是拍脑袋）。原来的写法是 rp × 段倍数 × 三卖倍数 × 跨池校准 0.7802，逐层乘出来在「跌段·三卖」上给 <b>94.9%</b>，而这一格实测是 <b>85.5%</b> —— 高估的正好是最容易被当成「高确定性」去加仓的那一格，所以改成直接用九格实测率（k=10 时等于表值，只随回看根数缩放）。六种写法在同一批 1870 点上算 Brier：现役 0.26266 / 池基线×段倍数 0.24299 / 再加三卖 0.23453 / <b>九格 0.22986</b> / 三卖单常数 1.63 版 0.23446 / 九格留一票 0.23206（<b>不是过拟合</b>），票级 bootstrap 相对现役 <b>−0.02814，区间 [−0.03969,−0.01691] 显著更准</b>；只用 136 只新票验 0.26277 → 0.23269。'
  + '<br>★ v1.60.715 <b>顺手修掉一个 714 没发现的可用性缺陷：路径判据只活在报点后第 10~11 根，真实数据里 197 个可算卖点落在窗口内的有 <u>0 个</u> —— 等于 pp、区间、九格后验在界面上永远看不到</b>——k 是按「点距今多少根」算的，13 年数据里绝大多数点都是几百根，两格的窗口根本命不中。改法：<b>k ≥ 12 时不再假装还能预测</b>，改用「这 10 根已经走完」的事实口径，给该 net10 段的实测站住率（跌超6% <b>77.0%</b> / 跌2~6% 73.9% / 平 59.8% / 反抽 37.2%，711 四段同 4223 点主样本），并明确写「回顾口径：不是在预测」。改完 197 个点从 0 个有结论变成 <b>197 个都有结论</b>，仍守住两条红线：窗口内才给概率、窗口外不给概率。'
  + '<br>★ v1.60.714 <b>样本翻到 1450 点，区间收窄：反抽段 0.70× 的上界从 0.95 压到 <u>0.88</u>，「更危险」从勉强跨线变成坐实；跌段下界抬到 0.99 仍差 0.01</b>——外样池扩到接口上限（712 两臂 + 713 的 13 年臂 + 800 根自洽臂），原始 1476 点、去重 26 条后 <b>1450 点 / 320 票</b>，rk=10 通过 <b>869 点</b>，基线 53.5%。重算三段区间：跌超2% <b>0.99~1.20</b>（591 点，1.09×，713 是 0.97~1.21）、基本平 <b>0.71~1.01</b>（174 点，0.86×）、反抽&gt;2% <b>0.52~0.88</b>（104 点，0.70×，713 是 0.53~0.95）。<b>跌段点数从 437 涨到 591，区间宽度只从 0.24 收到 0.21、下界还差 0.01 —— 说明「跌段更安全」本来就不成立，不是样本不够；反抽段相反，补样本只会让它更明显</b>。Brier 869 点：冻结 0.26622 / 点估计 0.26485（差 0.00137，区间 [−0.0004,+0.0030] 跨 0）/ 不用路径 0.27035 → <b>数值照旧不动，只把区间换成更窄的一版</b>。'
  + '<br>★ v1.60.714 <b>「显著窗口 11 根」第一次由区间直接算出来，和 712 猜的 <u>validWin = 11</u> 完全吻合；两个想上线的功能被实测否证</b>——① 反抽段 95% 区间：rk=10 <b>0.52~0.88</b> 显著、rk=11 <b>0.58~0.95</b> 显著、<b>rk=12 起 0.66~1.08 跨 1 就不显著了</b> —— 712 当年是靠「倍数反号」定的窗口上限，现在区间独立给出同一个数，<b>两条证据指向 11 根，这个参数可以放心用</b>。注意反抽段倍数回到 1.00 的位置从 13 根推迟到 <b>17 根</b>，但失效门槛看的是区间，不是倍数是否等于 1。② <b>按区间下界排序</b>：pp 与 pp_lo 都是段的单调函数，排序完全相同，AUC 都 <b>0.5729</b>、top10% 精度 <b>53.5% = 基线</b>（跌段一个段就占 68% 的点，段内没有可排序的量）→ 不加这个功能。③ <b>类型×段交叉</b>：池内「一卖·平段 28.4% 对二卖·平段 56.3%」看着像 28pp 真差别，回到主样本 4223 点是 <b>21.2% 对 21.2%、z=0.00</b>，全部交叉格 |z|≤1.10 → 不做 type×band 档。'
  + '<br>★ v1.60.713 <b>给 1.11 / 0.86 / 0.60 配上 95% 区间：跌段 0.97~1.21 跨 1、平段 0.69~1.03 也跨 1，三段里只有「反抽段更危险」站得住（0.73，0.53~0.95）</b>——用 712 两臂 1167 点（rk=10 通过 644 点，基线 53.3%）做 2000 次 bootstrap：跌超2% <b>1.09×</b>（437 点，区间 0.97~1.21）、基本平 <b>0.86×</b>（135 点，0.69~1.03）、反抽&gt;2% <b>0.73×</b>（72 点，<b>0.53~0.95，上界&lt;1</b>）。<b>所以「跌段更安全」降级成「点估计偏高」，只有「反抽段更危险」能当结论说出口</b>。逐根看反抽段倍数 0.89(12 根) → <b>1.00(13 根)</b>，13 根之后每格区间都跨 1 —— 712 说的「过了 11 根反号」要改口成 <b>「12 根后两边都不显著、判据失去区分力」</b>。数值一个字没动，只新增 <code>pathCI/pathSig/pathFinalCI</code> 挂区间与显著性。'
  + '<br>★ v1.60.713 <b>三个「点一报出来就能判」的零延迟候选全被否证：确认 10 根的等待省不掉</b>——① <b>次日开盘缺口 o1</b>（入场那一刻唯一可得的量）分箱倍数 <b>0.82 / 0.96 / 0.87 / 1.00 / 1.17 / 1.05</b>，|z| 最大 1.3、非单调 → 无区分力；② <b>按一卖/二卖三分</b>：主样本 4223 点里一卖 <b>68.0%</b>（587）对二卖 <b>66.3%</b>（502）<b>只差 1.7pp</b>，712 外样的「43.7 对 55.1」是池子效应；而三卖 82.9%（主）/ 80.2%（外样）两批一致 → <code>aliveProb</code> 的三卖档被外样独立验证、保持不动；③ <b>倍数向 1 收缩</b>：Brier 冻结 0.24469 / 点估计 0.24405 / 收缩一半 0.24470 / 完全不用路径 0.24894，收缩−冻结差 +0.00005、区间 [−0.0034,+0.0035] → 无统计差别，但「用路径」比「不用路径」好 <b>0.00425</b> Brier，所以判据整体有效、只是不能细到三格都当实值念。另有一条工程事实：<b>腾讯 ifzq 日线接口已退化（忽略起止日期、只给最后约 800 根，退市票返回空）</b>，13 年长历史外样<b>不可再生产</b>，后续只走 800 根自洽臂。'
  + '<br>★ v1.60.712 <b>换一批没见过的票再验：四段的 A/B 高低翻过来了，只留三段 54.2 / 41.2 / 35.4</b>——新票池 <b>666 点 / 89 票</b>（与 704/704c/705/706/707 五池 985 票零重叠），把 711 的四条边界原样套上：A 跌超6% <b>50.2%</b>（243 点）/ B 小跌2~6% <b>61.5%</b>（130）/ C 基本平 41.2%（114）/ D 反抽&gt;2% <b>35.4%</b>（65）—— <b>711 里 A 只比 B 高 3.1pp（本来就靠不住），外样直接翻成 B 高 11.3pp</b>，说明 A/B 细分是噪声。合并成三段后外样单调：跌超2% <b>54.2%</b> / 基本平 41.2% / 反抽&gt;2% <b>35.4%</b>（跨度 18.8pp）。换成「倍数」两臂才一致：跌 1.111 / 平 0.877 / 涨 0.545（711）× 跌 1.100 / 平 0.836 / 涨 0.718（712）→ 加权 <b>1.11 / 0.86 / 0.60</b>。引擎新增 <code>pathBand3/pathLift3/pathName3/pathWin/pathFinal</code>。'
  + '<br>★ v1.60.712 <b>路径判据只活到 11 根：12 根起「跌段」不再加价、「反抽段」反而翻正，所以 pp 必须跟 rk 走</b>——① 同一批 666 点逐根扫 rk=10..20：通过率 82.9→75.7%，通过里站住 <b>49.3→54.6</b>；<b>10→15 拿 +3.7pp，15→20 只拿 +1.6pp，10→11 只 +0.5pp</b> —— 710 的「20 是拐点」偏乐观，15 已拿到大部分。② 跌段倍数 1.10(10) → 0.99(12) → 0.95(15) → 0.93(20)，涨段 0.72(10) → 0.89(12) → 1.08(15) → 1.13(20)：过了 11 根不是衰减而是<b>反号</b>，所以 <code>pp = rp(k) × 倍数</code>，<b>rk&gt;11 一律给 null</b>，不拿 10 根的概率解释 20 根的点。③ 否决格外样仍在：<code>rk≥10 且 net10≥+2%</code> 65 点（占 11.8%）只有 <b>35.4%</b>；但幅度比 711 的 −31pp 缩到 <b>−13.9pp</b>，别再按旧力度下注。'
  + '<br>★ v1.60.711 <b>「过了 10 根还在」里有 68.2%，再按点后前 10 根收盘切成四段：77.0 / 73.9 / 59.8 / 37.2</b>——同一批 <b>1165 个「N=10 仍通过」的卖点</b>（4223 点 / 917 票），按点后前 10 根收盘相对点当日收盘（<code>net10</code>）分四段：跌超6% <b>77.0%</b>（495 点）/ 小跌2~6% 73.9%（326）/ 基本平 <b>59.8%</b>（199）/ 反抽&gt;2% <b>37.2%</b>（145）—— <b>四段单调，跨度 39.8 个百分点</b>。票级 50/50 两半都单调（train 76.8/76.0/60.2/29.9、test 77.1/71.6/59.4/45.6），不是一小撮票撑起来的。落地：引擎新增 <code>pathBand/pathProb/pathName</code>，每个卖点挂 <code>pn</code>（net10）/ <code>pb</code> / <code>pbn</code> / <code>pp</code>（段概率）。'
  + '<br>★ v1.60.711 <b>路径信息只活在前 10 根：等到 40 根就被「回看根数」吸收，只剩反抽段还有否决力</b>——① 换窗口就衰减：同一批点在 N=20 用 net20 分四段只剩 <b>78.6/77.1/72.1/69.0</b>（跨度压到 9.6pp），到 40 根是 80.2/79.5/77.6/<b>66.7</b>。② 否决格：<code>rk≥10 且 net10≥+2%</code> 的 145 点（占通过点 12.4%）只有 <b>37.2%</b> 站住，其中假点 91 个 —— 等于再多砍掉通过点里 24.6% 的假点；同时 <code>hi10≥12%</code> 只剩 53 点 26.4%（几乎等于不设回看的基线）。③ <b>否证</b>：最高涨幅类变量不能当判据 —— hi10 分档 74.1/72.7/56.1/50.0/65.7/31.7/20.0 <b>非单调</b>，hi20 同样非单调；只有收盘路径单调（与 706 atr_rel、707 六代理同一条线：幅度类不单调）。④ 分母提醒：<code>pp</code> 的分母是「已经过了 10 根还在」（68.2%），不是全样本 26.4%，两个数字不能相加。'
  + '<br>★ v1.60.710 <b>回看根数扫到 6 档：40 是经验值，20 才是拐点</b>——样本从 476 票扩到 <b>985 票 / 4841 点</b>（五池去重、13 年长历史），把「报点后回看 N 根」按 10/20/30/40/60/80 全扫一遍：N=10 通过 27.6% 时站住 <b>68.2%</b>（全池基线 26.4%，2.59 倍）/ N=20 <b>75.7%</b> / N=30 78.1% / N=40 79.3% / N=60 82.0% / N=80 <b>84.0%</b>。边际：10→20 <b>+7.5pp</b>、20→30 只 +2.4pp、30→40 只 +1.2pp —— <b>最大一跳在 10→20，40 相对 20 只多 3.6 个百分点</b>。四个池各自都在 10→20 拿最大增量（704 +3.0 / 705 +9.0 / 706 +12.4 / 707 +8.4），拐点不是某一池的偶然。落地：引擎新增 <code>aliveProb(k,type)</code>，每个卖点直接挂 <code>rk</code> / <code>rp</code> / <code>rlab</code>（已回看几根 → 站住概率）。'
  + '<br>★ v1.60.710 <b>同一条规则三种读法：三卖最硬、池口径最脏、10 根就能判死假点</b>——① 类型分层：N=40 时 <b>三卖候选 93.3%</b>，一卖只有 77.8%、二卖 78.9%（N=10 时 82.9% vs 68.0 / 66.3），三卖同根数高 12~15 个百分点，<b>不能和一卖二卖共用一张表</b>。② 池口径漂移：同一个 N=40，<b>704 池 86.4%、707 池只有 54.2%</b>（各自基线 32.3% / 23.9%），标定表必须带「同口径」字样，不能跨池照搬。③ 否决前移：<b>N=10 时「点已撤销 且 10 根内最高涨幅≥15%」216 点存活 1.4%</b>（N=40 是 912 点 2.5%），早 30 根就能判死一个假点。④ <b>六档延迟成本全为负</b>：−4.74 / −6.01 / −5.78 / −6.51 / −7.21 / −8.02pp —— 709 只证了 40 根一档，现在任何根数等确认再卖都是亏的，最省的 10 根也要吐 4.74 个百分点。用法：卖出照旧次一交易日开盘（66.28），回看根数只用来给点盖章。'
  + '<br>★ v1.60.705 <b>顺手挖出一个更老的洞：卖点里 73% 从来没有过点前分层</b>——引擎点循环开头 <code>if (!isBuy1 &amp;&amp; !isSell1) continue;</code> 把二卖三卖整段跳过，所以 661 确认档 / 669 量能 / 697 t20 全只挂在「日线 + 一卖」上。实测 1270 点：一卖 566 里有字段 305，<b>二卖 622 + 三卖 82 一个字段都没有</b>，此前所有卖点分层结论其实只覆盖 27%。'
  + '<br>★ v1.60.705 <b>补上位置强弱 sell_pos，三类卖点全挂</b>——只用两个点前量：tb（当根收盘 ÷ 点前 20 根最低 − 1）与 atr20（点前 20 根真实波幅均值 ÷ 当根收盘）。<b>弱（低波幅 ≤2.50 且 tb ≤7.09）47.7%、中 82.7%、强（atr20 &gt; 3.65）93.7%</b>（全池 82.8%）；但只有强档有实质跌幅（10 根后 −5.52%），中档 −0.99% 是「破位即回头」。三类同向：一卖 42/86/95、二卖 58/79/93、三卖 <b>19/81/83</b>。'
  + '<br>★ v1.60.705 <b>一处自白：裸 tb 的单调是波幅混杂</b>——tb 八桶看着一路单调（≤3 跌 43.5% → &gt;35 跌 98.0%），但同样本按 tb÷atr20 归一化五分位是 <b>81.6 / 78.0 / 79.9 / 83.5 / 91.3</b>，单调性基本消失；中波幅层里 tb≤8 的 89% 反而高于 8~20 的 86%。<b>所以「tb 越小越该卖」是错的，落地必须二维（波幅 × 位置）</b>。分年 +47.2 / +40.7pp，按票 20 折 20/20 同向。'
  + '<br>★ v1.60.704 <b>「等一根确认再卖」也堵死了</b>——这是 703 之后唯一还立得住的一条：无确认档既然弱，等它真跌破再卖不是更稳？<b>三档全差</b>：无确认 −0.33 → 等确认 −0.74、只顺势 −1.47 → −4.88、双确认 −1.31 → −4.17；全池「等第 1 根跌破 1% / 2% / 3% 再卖」分别是 −2.39 / −2.36 / −2.34，都输给开盘卖的 −0.69。<b>「没确认就不卖、持到 10 根」更差（−3.91）</b>。'
  + '<br>★ v1.60.704 <b>为什么：确认到来时，价格已经在更低处</b>——出现确认（第 1 根跌破 1%）的那批点，次日开盘是 −0.57（无确认）/ −1.60（只顺势）/ −1.46（双确认），而次 2 开盘是 −2.30 / −5.41 / −5.06，<b>晚一天再付 1.72 / 3.81 / 3.60pp</b>。确认本身就是下跌已经发生的结果，等它等于用更低的价买这条信息。'
  + '<br>★ v1.60.704 <b>无确认档到底值多少：两个口径差 13 倍</b>——历史点全收时它省 4.82pp（10.2% 的点早卖反而更差、85.3% 早卖优于拿 10 根）；但只收「当时刚报出的点」（更贴实盘）时<b>它只剩 0.35pp</b>，而确认档几乎不动（9.09→7.89、10.52→7.74）。<b>说明那 4.82pp 主要是口径造成的，不是信号能挣的钱</b>：无确认档照卖（方向仍对：开盘 −0.17%、拿 10 根 −0.52%），但别指望它挣钱，也别为它设条件单。'
  + '<br>★ v1.60.704 <b>换一套引擎、换一批票再核一遍</b>：605 只票 × 800 根 hfq 日线，在引擎上重算 <b>2313 个卖点 / 422 票</b>（不借 685 那个池）：开盘 −0.69 / 收盘 −2.18 / 拿 5 根 −6.04 / 拿 10 根 −7.16 / 拿 20 根 −7.93，<b>三档最优出场仍然全是开盘卖</b>，按票 20 折三档 20/20 同向。唯一要留意的角落是<b>无确认 + t20 落在 C/D 档 + 点后贴着低点磨（104 点）</b>：卖出价值只有 2.51pp，约为其余一半——不是别卖，是别为它付折腾成本。'
  + '<br>★ v1.60.703 <b>「再等等」的三条路全堵死了</b>——挂限价等回升（702 否证）、等收盘（贵 1.05pp）、设止损等确认。这轮把止损做穷举：<b>止损 1%~20% × 持有 3/5/10/15 根，80 组参数没有一组赢过「次一交易日开盘就卖」</b>，最好的一组（止损 1%、3 根内出）也只有 −3.07%，仍输 0.36pp；常用的止损 5% 是 −4.90%，输 2.19pp。'
  + '<br>★ v1.60.703 <b>止损为什么必然更差</b>：它只在下跌里成交。止损 5% 的触发率 87.25%、平均 3.47 根才出去，而且 <b>75.4% 的成交额就落在 −10%~−5% 这一段</b>——本来开盘 −2.71% 就能走掉的仓，被止损改成了 −5% 到 −10% 出。加止盈也救不回来（止损5+止盈3 是 −4.46%，五组组合全负）。'
  + '<br>★ v1.60.703 <b>顺手把 702 的档位口径改成点前可用的</b>：702 那张「A 档 / 非 A 档」其实按「次日跌超 3%」分组，那是点后才知道的事。换成引擎点前字段后：<b>无确认档开盘 −0.99 vs 收盘 −0.98（差 0.01pp，等于没差）</b>、只顺势 <b>+1.06pp</b>、双确认 <b>+3.83pp</b>、sg 强确认 +2.60pp、强破位 <b>+4.41pp</b>——<b>确认档才是该抢开盘的，无确认档早走晚走都一样</b>。'
  + '<br>★ v1.60.703 <b>天花板在哪</b>：点后前 10 根的日内最高价平均是 +1.12%（最低价 −12.24%），区间宽 13.36pp。也就是说 −2.71% 距离「事后完美卖点」还有 3.83pp，但那要事后知道最高点在哪；<b>能在事前拿到的只有开盘这一格</b>。20 折 0/20、分年 0/8 全负，同向。'
  + '<br>★ v1.60.702 <b>再往前一步：不是「次日收盘卖」，是「次日开盘就走」</b>——701 把卖出时点从 10 根压到 1 根，这轮把 1 根再压到开盘：把采集时丢掉的日线开盘价补回来重采 932 票，同一批 8002 个点上，<b>次一交易日开盘卖 −2.71%，等次日收盘 −3.76%，开盘多拿 1.05pp</b>。'
  + '<br>★ v1.60.702 <b>1.05pp 是结构性的，不是噪声</b>：逐点看 <b>67.77% 的点开盘更好</b>；按票 20 折 <b>0/20 为负</b>（+0.76 ~ +1.17）、8 年留一年 8/8 全正（+0.98 ~ +1.11）、分年 8/8 全正（+0.82 ~ +1.26）。反向组（等收盘更好）只占 9.79%，而且要点后收盘才知道，事前用不上。'
  + '<br>★ v1.60.702 <b>跳空的代价分层极清楚</b>：A 档（次日已跌破 3%）开盘 −4.43% vs 收盘 −6.56%，<b>多拿 2.12pp</b>；非 A 档 −0.99% vs −0.98%，<b>基本持平</b>。按次日跌幅分桶：≤−9% 差 +4.12pp、−9~−6 差 +2.46pp、−6~−3 差 +1.32pp、−3~0 差 +0.30pp，而 0~+3 与 >+3 反而是收盘更好（−1.04 / −3.48）—— <b>所以「早走」不是无条件占便宜，是「晚走要赌当天能反包」，而反包只有 9.8%</b>。'
  + '<br>★ v1.60.702 <b>能不能真卖掉</b>：全程只有 3 个点（0.04%）次一交易日一字跌停、开盘挂单成交不了；另有 190 点（2.37%）开盘就到跌停价、保守按当天收盘算，全池仍是 −2.72%（比收盘 −3.76% 好 <b>1.04pp</b>）。<b>用法：报出一卖，次一交易日集合竞价挂单卖出，不看盘、不等反弹、不分批。</b>'
  + '<br>★ v1.60.701 <b>周线位置也没能变成切点</b>：wPos（点前那一周收盘在周线区间里的位置）在非 A 档五分位完全单调 60.77→47.82（z=−5.21），砍掉 wPos>0.79 能把全池从 70.29% 抬到 72.02%（n=5390），但<b>票级 20 折有 4 折为负（min −5.23）、十分位 6/9 逆序</b> → 只标位置、不设切点。'
      + '</div>';
  })();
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
    h += '<div style="font-size:10px;color:#6b7078;margin:2px 0 4px"><b>持仓链</b>（原文第 29 课「一、二类买了，再观察第三类是否出现」）：二类 ' + _pc2.two_total + ' 条——'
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
    h += '<div style="font-size:10px;color:#6b7078;margin:2px 0 4px"><b>买二卖一铁律</b>（原文第 7 条）：买看 ' + _bp + '；卖看 ' + _sp
      + '。' + (_bsl.has_two_buy ? '' : '本轮无二类买，按原文第二个买点最佳、三类次之、一类最差。')
      + (_bsl.has_one_sell ? '' : '本轮无一类卖，二类卖已是下跌确认后的位置。')
      + '纪律：' + esc(_bsl.discipline || '') + '。</div>';
    (_bsl.notes || []).forEach(function (n) {
      h += '<div style="font-size:10px;color:#8a6d00;margin:0 0 3px">· ' + esc(n) + '</div>';
    });
  }
  /* v1.60.420 中阴门禁（原文）：只有在中阴状态（回升过程中）才存在第一、二类买点；
     上涨趋势确立之后，所有中枢震荡只存在第三类买卖点及中枢震荡买卖点，不再有一买/二买。
     这里不删信号，只按原文把一买/二买标注为「回溯用、不作操作依据」。 */
  (function zhongYinGate(){
    var st = (d && (d.structure || d.struct)) || null;
    if (!st) return;
    if (st.mid_yin_state === "mid_yin") return;
    var tr = String(st.trend || st.effective_trend || "");
    if (/上涨/.test(tr)) {
      h += '<div style="font-size:10px;color:#8e0000;margin:2px 0 4px"><b>中阴门禁</b>（原文）：本级别 <b>' + esc(tr) +
        '</b> 已成、非中阴——按原文此时不应再有一买/二买，只可能有三类买卖点（含类三买）；上面若出现一买/二买，只作回溯，不作操作依据。</div>';
      return;
    }
    /* v1.60.421 卖侧对称：下跌趋势确立、非中阴时，一卖/二卖同样不成立，只可能有三类卖点（含类三卖）。 */
    if (/下跌/.test(tr)) {
      h += '<div style="font-size:10px;color:#0b6b38;margin:2px 0 4px"><b>中阴门禁（卖侧）</b>（原文）：本级别 <b>' + esc(tr) +
        '</b> 已成、非中阴——按原文此时不应再有一卖/二卖，只可能有三类卖点（含类三卖）；上面若出现一卖/二卖，只作回溯，不作操作依据。</div>';
    }
  })();
  /* v1.60.177 买卖点主口径：原文位置判点集（d.point_standard）与工程门槛集并列，主口径按开关显示 */
  var _psd = d.point_standard;
  if (_psd) {
    var _pc = _psd.counts || {};
    h += '<div style="font-size:10px;color:#6b7078;margin:2px 0 4px">'
      + '<b>点集口径</b>：原文 ' + (_pc.original || 0) + ' 个 / 工程门槛 ' + (_pc.engineering || 0) + ' 个 / 两套都有 ' + (_pc.both || 0)
      + '；' + esc(_psd.note || '') + (_psd.note && !/[。；]$/.test(_psd.note) ? '。' : '') + '</div>'
      + '<div style="font-size:10px;color:#6b7078;margin:0 0 4px">两套点集的密度差异是口径差异：原文口径点集按<b>笔级</b>「柱面积更小 或 黄白线回抽零轴后不再创新极值」满足其一即算（原文第 2284–2286 行的「满足其一」判据），点位天然比段级趋势背驰密；上方「背驰」一行是<b>段口径</b>主信号，两者不可相加、不可互换。</div>';
    if (_psd.chosen === "original" && (_psd.points || []).length) {
      h += '<div style="font-size:10px;color:#0b6b38;margin:0 0 4px">原文口径点集（按位置判，未过工程门槛）：</div>';
      (_psd.points || []).forEach(function (p) {
        var _en = "";
        if (p.energy_tier && /一买|一卖/.test(String(p.type))) {
          var _ec2 = p.energy_tier === '平量' ? '#a05a00' : (p.energy_tier === '无量' ? '#1565c0' : (p.energy_tier === '巨量' ? '#1b5e20' : '#6b7078'));
          if (p.energy_nodata) _ec2 = '#6b7078';
          _en = '<div style="font-size:10px;color:' + _ec2 + '">背驰量能：<b>' + esc(p.energy_tier) + '</b>'
            + (p.energy_ratio !== null && p.energy_ratio !== undefined ? '（量比 ' + p.energy_ratio + '）' : '')
            + (p.energy_scale ? ' · 口径 ' + esc(p.energy_scale) : '')
            + (p.energy_n ? ' · 同档 n=' + p.energy_n + (p.energy_n < 30 ? '（薄样本）' : '') : '')
            + (p.energy_hold_fast ? ' · ' + p.energy_hold_fast + ' 根内兑现' : '')
            + (p.energy_hold ? ' · 建议持有 ' + p.energy_hold + ' 根' : '')
            + '<br><span style="color:#6b7078">' + esc(p.hold_hint || '') + '</span></div>';
          if (p.energy_conf && (p.energy_conf.p || p.energy_conf.txt)) {
            _en += '<div style="font-size:10px;color:' + (p.energy_conf.p ? '#7a4bb0' : '#6b7078') + '">'
              + (p.energy_conf.p ? '可靠度 ' + p.energy_conf.p + '%：' : '') + esc(p.energy_conf.txt || '') + '</div>';
          }
          if (p.energy_wait && p.energy_wait.txt) {
            _en += '<div style="font-size:10px;color:#0b6b38;margin-top:2px">' + esc(p.energy_wait.txt) + '</div>';
          }
          if (p.sell_confirm && p.sell_confirm.txt) {
            /* 一卖侧确认：双确认蓝紫、只顺势琥珀、无确认灰、无确认且贴低点磨暗红
               —— 颜色本身就是「能不能当依据」的提示（662 加的暗红是负面提示，不是更强推荐） */
            var _sc = p.sell_confirm;
            var _scC = _sc.level === '双确认' ? '#1f4e9c'
              : (_sc.level === '只顺势' ? '#8a6d00' : (_sc.grind ? '#8c2b2b' : '#6b7078'));
            _en += '<div style="font-size:10px;color:' + _scC + ';margin-top:2px">'
              + '<b>' + esc(_sc.level === '无确认' && _sc.grind ? '卖错嫌疑' : _sc.level) + '</b> · ' + esc(_sc.txt) + '</div>';
          }
          if (p.energy_nodata) {
            _en += '<div style="font-size:10px;color:#7a4bb0">实测结论：这一级四档分不开，只给量比，不给命中率</div>';
          }
        }
        h += '<div class="cand ' + (p.dir === "多" ? "buy" : "sell") + '">'
          + '<span class="tag">' + esc(p.type) + '</span>'
          + '<span class="price">' + (p.price === null ? "—" : p.price) + '</span>'
          + '<div style="font-size:10px;color:#6b7078">' + esc(fmtKDate(p.date)) + (p.basis ? ' · ' + esc(p.basis) : '') + '</div>'
          + _en + '</div>';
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
      + (_pp.guard ? ' · <span style="color:#6b7078;font-size:10px">' + _pp.guard + '</span>' : '')
      + '<br><span style="color:#6b7078">' + _pp.note + '</span>'
      + '<br><span style="color:#6b7078;font-size:10px">口径：基线见参考文档《缠论实战技巧》§4（一买 20–30 / 二买 50–60 / 三买 70–80，保留 ≥20% 现金）；级别系数 ' + _pp.factor + ' 为本引擎自定映射（参数层），不构成投资建议</span>'
      /* v1.60.470：把「这个级别历史上同一口径到底赚不赚」挂在仓位旁边。分钟级期望接近 0，
         此前卡片对任何级别都是同一套说法，用户看 5 分钟图会误以为和日线一样有意义。只披露，不改档位。 */
      + (function(){
          var le = _pp.level_expectancy || d.level_expectancy;
          if (!le || le.n === null) return '';
          return '<br><span style="color:' + (le.caution ? '#8e0000' : '#0b5cad') + '">本级别历史期望（130 份真实样本，同口径前瞻检验）：'
            + le.label + ' <b>' + le.n + '</b> 笔 · 扣成本净 <b>' + (le.mean * 100).toFixed(2) + '%</b>／胜率 <b>' + (le.win * 100).toFixed(1) + '%</b>'
            + (le.mean_c0 !== undefined ? '（零成本 ' + (le.mean_c0 * 100).toFixed(2) + '% → 双倍滑点 ' + (le.mean_c3 * 100).toFixed(2) + '%）' : '')
            + '　→ ' + le.verdict + '</span>';
        })()
      + '</div>';
  }
  /* v1.60.383 成本后 walk-forward：只在这只票自己的真实 K 线上跑，用户点才计算 */
  h += '<div style="margin:4px 0 6px;padding:6px 8px;border-left:3px solid #1565c0;background:#f6f9ff;font-size:11px;line-height:1.55">'
    + '<b>成本后回测（walk-forward）</b>：'
    + '<a href="javascript:void(0)" onclick="runCostBacktest()" style="color:#1565c0">按真实历史跑一次</a>'
    + '<br><span style="color:#6b7078">含 T+1、双边滑点 0.10%、手续费 0.03%、持仓锁、止损 5% / 目标 10%；'
    + '回测胜率不等于实盘战绩，不构成投资建议。</span>'
    + '<div id="cbBox" style="margin-top:4px"></div>'
    + '</div>';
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
        h += '<details class="cstale" style="margin:6px 0 2px"><summary style="font-size:11px;color:#6b7078;cursor:pointer">历史信号 ' + _cStaleArr.length + ' 条（' + (_cLiveArr.length ? '不在当下' : '当下无活信号') + '，点开看：防守位已破 / 走势已走完 / 末笔未确认）</summary>';
      }
      const cls = c.dir === "多" ? "buy" : "sell";
      const isWatch = c.type.indexOf("观察") >= 0;
      h += '<div class="cand ' + cls + (isWatch ? " watch" : "") + '">';
      h += '<span class="tag">' + esc(c.type_display || (c.type + (c.level_downgraded ? '（次级别口径）' : ''))) + '</span>';
      h += c.price !== null ? '<span class="price">' + c.price + '</span>' : '<span class="price">待确认</span>';
      /* v1.60.382：跌破一买/升破一卖的「最弱二类」按原文允许输出，但必须在候选卡上标弱，
         不能只靠 note 里的长句，否则用户第一眼分不清标准二买和原文允许的最弱二买。 */
      if (c.m29_original_allow === true) {
        h += '<div style="font-size:10px;color:#8a6d00">原文允许的最弱' + (c.dir === "空" ? '二卖' : '二买')
          + '：' + (c.dir === "空" ? '升破一卖高点' : '跌破一买低点') + '，但'
          + (c.dir === "空" ? '反弹段' : '回调段') + '面积未小于一类段（无盘整背驰，面积比 '
          + (c.div_area_ratio === null || c.div_area_ratio === undefined ? '—' : c.div_area_ratio)
          + '）。按第 17 课课后回复「跌破一买本身合法，属最弱二买」输出，只标弱、不删判据。</div>';
      }
      /* v1.60.60：候选必须公开「相对哪座中枢」——三买要求低点不跌破 ZG、三卖要求高点不升破 ZD，
         没有参照中枢的数值，用户无法自己校验候选是否成立。 */
      /* v1.60.387：双口径定位——同一座段中枢「箱内最后一小座笔中枢」的沿，与主口径沿并列。
         聚合箱沿可能远离最后一次小盘整，沿差越大，说明按主沿判定的触发点挪位越多。 */
      if (c.sub_edge_check && c.sub_edge_check.sub_edge > 0) {
        var _se = c.sub_edge_check, _sc = _se.move === 'same' ? '#1b5e20' : '#8a5200';
        h += '<div style="font-size:10px;color:' + _sc + '">双口径定位：主沿 ' + _se.main_edge + ' / 子沿 '
          + _se.sub_edge + '（差 ' + _se.edge_diff_pct + '%）· ' + esc(_se.judge || '') + '</div>';
      }
      if (c.anchor_zg !== undefined && c.anchor_zg !== null) {
        h += '<div style="font-size:10px;color:#6b7078">参照中枢：ZD ' + c.anchor_zd + ' / ZG ' + c.anchor_zg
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
        /* v1.60.643：锚定说明按方向分流——空头卖点的失效线是「升破 ZG」、目标是 ZD，
           沿用「回抽 / 第 18 课三类」的买点措辞会让卖点卡读起来自相矛盾。 */
        var _isShort = (c.dir === '空');
        h += '<div style="font-size:10px;color:#6b7078">锚定中枢：' + (c.anchor_pivot_kind === 'seg' ? '段中枢' : '笔中枢')
          + (typeof c.anchor_pivot_idx === 'number' ? ' · 第 ' + (c.anchor_pivot_idx + 1) + ' 座' : '')
          + '，ZD ' + (c.anchor_zd != null ? c.anchor_zd : '—') + ' ~ ZG ' + (c.anchor_zg != null ? c.anchor_zg : '—')
          + (_ap && _ap.end_date ? '，结束于 ' + esc(_ap.end_date) : '')
          + (_isShort
            ? '（空方向：升破 ZG ' + (c.anchor_zg != null ? c.anchor_zg : '—') + ' 结构失效，目标看 ZD ' + (c.anchor_zd != null ? c.anchor_zd : '—') + '；锚点越旧，"反抽"越可能早已走完）'
            : '（锚点越旧，"回抽"越可能早已走完；原文第 18 课三类只针对最近那座中枢）') + '</div>';
      }
      if (c.chain_second) {
        h += '<div style="font-size:10px;color:#0b6b38">持仓链·二类：一类之后 ' + esc(c.chain_second.date) + ' 走出' + esc(c.chain_second.type) + ' ' + c.chain_second.price + '</div>';
      }
      if (c.chain_third) {
        var _cmap = { '出现': '#0b6b38', '观察': '#8a6d00', '已断': '#8e0000', '异中枢': '#6b7078', '未见': '#8e0000' };
        h += '<div style="font-size:10px;color:' + (_cmap[c.chain_third.state] || '#6b7078') + '">持仓链·三类：<b>' + esc(c.chain_third.state) + '</b> — ' + esc(c.chain_third.note)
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
        var _vc = c.volume_state === '缩量' ? '#1b5e20' : (c.volume_state === '放量' ? '#b3261e' : '#6b7078');
        h += '<div style="font-size:10px;color:' + _vc + '">回抽量能：<b>' + esc(c.volume_state) + '</b>'
          + (c.volume_ratio !== undefined && c.volume_ratio !== null ? '（回抽笔均量 / 离开段均量 = ' + c.volume_ratio + '）' : '')
          + '<span style="color:#6b7078"> · 经验层，结构准入不看它（原文未给量比阈值，0.7/0.95 为本引擎设定）</span></div>';
      }
      /* v1.60.654 第一类买卖点的量能档（扩容反证：100 票 × 2 段 / 200 段 / 15.98 万根日线 / 656 点）：
         一买四档 20 根 = 无量 81%/+9.1%（n=70）、平量 70%/+5.9%（n=95）、温和 77%/+9.6%（n=93）、巨量 95%/+12.7%（n=20）。
         653 的「平量只有 55%」是 60 段样本的低估，扩容后上修到 70%——仍然是四档最低，但领先幅度从 20pp 收窄到 8pp，
         所以文案从「最差、别做」改成「最低的一档，但不是不能做」，并强制显示同档样本 n（n<30 视为薄样本）。
         一卖侧排序不成立（平量 83% 反而不是最差），只用「巨量偏强 / 温和偏弱」做方向暗示。 */
      if (c.energy_tier && /一买|一卖/.test(String(c.type))) {
        var _ec = c.energy_tier === '平量' ? '#a05a00'
          : (c.energy_tier === '无量' ? '#1565c0'
          : (c.energy_tier === '巨量' ? '#1b5e20' : '#6b7078'));
        if (c.energy_nodata) _ec = '#6b7078';
        h += '<div style="font-size:10px;color:' + _ec + '">背驰量能：<b>' + esc(c.energy_tier) + '</b>'
          + (c.energy_ratio !== undefined && c.energy_ratio !== null ? '（背驰日量 / 前 20 根均量 = ' + c.energy_ratio + '）' : '')
          + (c.energy_scale ? ' · 口径 ' + esc(c.energy_scale) : '')
          + (c.energy_n ? ' · 同档 n=' + c.energy_n + (c.energy_n < 30 ? '（薄样本）' : '') : '')
          + (c.energy_hold_fast ? ' · ' + c.energy_hold_fast + ' 根内兑现' : '')
          + (c.energy_hold ? ' · 建议持有 ' + c.energy_hold + ' 根' : '')
          + '<br><span style="color:#6b7078">' + esc(c.hold_hint || '') + '</span>'
          + (c.energy_conf && (c.energy_conf.p || c.energy_conf.txt)
            ? '<br><span style="color:' + (c.energy_conf.p ? '#7a4bb0' : '#6b7078') + '">'
            + (c.energy_conf.p ? '可靠度 ' + c.energy_conf.p + '%：' : '') + esc(c.energy_conf.txt || '') + '</span>' : '')
          + (c.energy_wait && c.energy_wait.txt
            ? '<br><span style="color:#0b6b38">' + esc(c.energy_wait.txt) + '</span>' : '')
          + (c.sell_confirm && c.sell_confirm.txt
            ? '<br><span style="color:' + (c.sell_confirm.level === '双确认' ? '#1f4e9c'
              : (c.sell_confirm.level === '只顺势' ? '#8a6d00'
                : (c.sell_confirm.grind ? '#8c2b2b' : '#6b7078'))) + '"><b>'
            + esc(c.sell_confirm.level === '无确认' && c.sell_confirm.grind ? '卖错嫌疑' : c.sell_confirm.level)
            + '</b> · ' + esc(c.sell_confirm.txt) + '</span>' : '')
          /* v1.60.682：一卖确认档改用两池合并真值（694+637 票）。双确认 86.0% 与只顺势 83.5% 差 2.5pp，
             合并 = 有确认 84.5%（n=3305），无确认 73.4%（n=3268），差 11.1pp，60 根 77.4 / 68.0。 */
          + (c.sell_confirm && /一卖/.test(String(c.type || ''))
            ? ('<br><span style="color:' + (c.sell_confirm.level === '无确认' ? '#8a6d00' : '#1f4e9c') + '">'
              + '一卖确认档：<b>' + (c.sell_confirm.level === '无确认' ? '无确认 73.4%' : '有确认 84.5%') + '</b>'
              + '（有确认 n=3305 / 无确认 n=3268，两池合并 694+637 票真行情；两档差 11.1pp）'
              + '· 60 根 77.4 / 68.0（差 9.4pp；20 根 11.1pp 才是峰值，40 根 9.5pp——往后是收窄，不是越拖越开）'
              + '</span>') : '')
          /* v1.60.669：卖侧量能档（点当日成交额 / 前 20 日均额）。376 票 / 2197 点实测：
             放量 ≥1.2 倍 83.1%（n=1420）对缩量 77.8%（n=675），差 5.3pp；票级 94.8% 对 86.3%；
             五窗 0.9/3.0/5.4/6.4/8.1 单调增强，与确认档正交（三档内部都吃到）。 */
          + (c.sell_vol && /一卖/.test(String(c.type || ''))
            ? ('<br><span style="color:' + (c.sell_vol.level === '放量' ? '#1f4e9c' : '#6b7078') + '">'
              + '一卖量能：<b>' + esc(c.sell_vol.level) + ' ' + esc(String(c.sell_vol.amp)) + ' 倍</b>'
              + '（点当日成交额 / 前 20 日均额，阈值 ' + esc(String(c.sell_vol.cut)) + '）'
              + ' → 20 根 <b>' + esc(String(c.sell_vol.p)) + '%</b>（n=' + esc(String(c.sell_vol.n)) + '）'
              + (c.sell_vol.level === '放量'
                ? '；放量档整体 83.1%（n=1420/365 票）对缩量 77.8%，5 根只差 0.9pp、60 根差 8.0pp——中期信号'
                : '；缩量档整体 77.8%（n=675/262 票）对放量 83.1%，分年 2022/2025 会失效，不是硬门槛')
              + '</span>') : '')
          /* v1.60.672：卖侧破位强度三档（与 671 买侧三档对称，同一套 6% / 10% 切点）。
             实测：确认 84.4 / 强确认 91.2 / 强破位 95.0（20 根），60 根 76.9 / 87.3 / 94.3，
             均值 +9.2 / +15.1 / +22.9。★ 强破位档 48.1% 是单日近跌停（实际卖不掉），
             剔掉这 51 个可成交部分 20 根 94.1%（n=51）、60 根 97.7%（n=44）——
             所以这一档读成「事后确认崩了」而不是「这里还能卖」。 */
          + (c.sell_grade && /一卖/.test(String(c.type || ''))
            ? ('<br><span style="color:' + (c.sell_grade.lv === '强破位' ? '#8c2b2b' : (c.sell_grade.lv === '强确认' ? '#a35a00' : '#6b7078')) + '">'
              + '一卖破位强度 <b>' + esc(c.sell_grade.lv) + '</b>（2 根跌 ' + esc(String(c.sell_grade.d2)) + '%）'
              + ' → 20 根 <b>' + (+c.sell_grade.p20).toFixed(1) + '%</b>（n=' + esc(String(c.sell_grade.n20)) + '）'
              + ' · 60 根 ' + (+c.sell_grade.p60).toFixed(1) + '%（n=' + esc(String(c.sell_grade.n60)) + '）'
              + ' · 均值 ' + (c.sell_grade.m20 > 0 ? '+' : '') + esc(String(c.sell_grade.m20)) + '% / '
              + (c.sell_grade.m60 > 0 ? '+' : '') + esc(String(c.sell_grade.m60)) + '%'
              + (c.sell_grade.limitRisk
                ? '；<b>第 1 根已近跌停，实际卖不出</b>（该档 48.1% 如此，剔掉后 20 根 94.1% / 60 根 97.7%）'
                : '')
              + '</span>') : '')
          + (c.buy_confirm && c.buy_confirm.txt
            ? '<br><span style="color:' + (c.buy_confirm.ok ? '#0b6b38' : '#8a6d00') + '"><b>'
            + esc(c.buy_confirm.level) + '</b> · ' + esc(c.buy_confirm.txt) + '</span>' : '')
          /* v1.60.671：确认之后再分反攻强度三档（同一 r2，不一刀切 3%）。
             实测：确认 85.1 / 强确认 90.5 / 强反攻 95.4（20 根），60 根 65.2 / 77.9 / 88.0，均值 +8.1 / +13.1 / +18.4。 */
          + (c.buy_grade && /一买/.test(String(c.type || ''))
            ? ('<br><span style="color:' + (c.buy_grade.g === 'C' ? '#0b6b38' : (c.buy_grade.g === 'B' ? '#1a56a0' : '#6b7078')) + '">'
              + '一买反攻强度 <b>' + esc(c.buy_grade.name) + '</b>（2 根涨 ' + esc(String(c.buy_grade.r2p)) + '%）'
              + ' → 20 根 <b>' + esc(String(c.buy_grade.p20)) + '%</b>（n=' + esc(String(c.buy_grade.n20)) + '）'
              + ' · 60 根 ' + esc(String(c.buy_grade.p60)) + '%（n=' + esc(String(c.buy_grade.n60)) + '）'
              + ' · 均值 ' + (c.buy_grade.m20 > 0 ? '+' : '') + esc(String(c.buy_grade.m20)) + '% / '
              + (c.buy_grade.m60 > 0 ? '+' : '') + esc(String(c.buy_grade.m60)) + '%' + '</span>') : '')
          /* v1.60.667：候选卡上的「一买成色」（结构两因子，点前就能算）。四角实测：
             确认+干净 91.6%（n=227/102 票）/ 确认+有瑕 84.2% / 没跟上+干净 75.9% / 没跟上+有瑕 64.3% */
          + (c.buy_quality && /一买/.test(String(c.type || ''))
            ? ('<br><span style="color:' + (c.buy_quality.lv === 'clean' ? '#0b6b38' : '#8a6d00') + '">'
              + '一买成色（候选）<b>' + (c.buy_quality.lv === 'clean' ? '干净' : '有瑕') + '</b>'
              + (c.buy_quality.lv === 'clean' ? '（两因子全过）' : '（' + esc((c.buy_quality.bad || []).join('、')) + '）')
              + '：' + esc(c.buy_quality.basis || '')
              + ' → 20 根 ' + (c.buy_quality.lv === 'clean' ? '82.4%' : '72.8%')
              + (function () {
                  var ok = !!(c.buy_confirm && c.buy_confirm.ok);
                  var cl = c.buy_quality.lv === 'clean';
                  if (ok && cl) return '；两根确认 + 干净 = <b>91.6%</b>（n=227/102 票，本软件最强一买档）';
                  if (ok && !cl) return '；两根确认 + 有瑕 = 84.2%（n=146/85 票），比干净档低 7.4pp';
                  if (!ok && cl) return '；两根没跟上 + 干净 = 75.9%（n=319/115 票），等次级别确认再动手';
                  return '；两根没跟上 + 有瑕 = 64.3%（n=199/95 票），两条都差，只当反弹看';
                })() + '</span>') : '')
          + (c.energy_nodata ? '<br><span style="color:#7a4bb0">实测结论：这一级四档分不开，只给量比，不给命中率</span>' : '')
          /* v1.60.675：追买损耗 —— 概率要按「你什么时候能下单」量，不能按事后分组。
             851 票 / 8.6 年：确认组 89.6%（+16.76%）→ 74.3%（+10.41%），但 20 根内最低均值 −6.32%，
             按 +5%/−3% 止损口径 69.4% 先被打止损、R −0.59%；没跟上组 R +2.35%。 */
          + (c.buy_chase && /一买/.test(String(c.type || ''))
            ? ('<br><span style="color:' + (c.buy_chase.ok ? '#b3261e' : '#0b6b38') + '">'
              + '<b>追买损耗</b>：点当日买 20 根 ' + esc(String(c.buy_chase.hitA)) + '%（均值 '
              + (c.buy_chase.mA > 0 ? '+' : '') + esc(String(c.buy_chase.mA)) + '%）'
              + ' → 确认当日买 ' + esc(String(c.buy_chase.hitB)) + '%（均值 '
              + (c.buy_chase.mB > 0 ? '+' : '') + esc(String(c.buy_chase.mB)) + '%）'
              + '，差 <b>' + esc(String(c.buy_chase.dHit)) + 'pp</b> / ' + esc(String(c.buy_chase.dM)) + 'pp；'
              + '期间最低均值 ' + esc(String(c.buy_chase.dLow)) + '%，按 +5%/−3% 止损算先止盈只有 '
              + esc(String(c.buy_chase.uWin)) + '%、先被打止损 ' + esc(String(c.buy_chase.uStop)) + '%（R '
              + (c.buy_chase.uR > 0 ? '+' : '') + esc(String(c.buy_chase.uR)) + '%）'
              + '（n=' + esc(String(c.buy_chase.n)) + ' / ' + esc(String(c.buy_chase.syms)) + ' 票）'
              + '</span>') : '')
          /* v1.60.675：确认别追 —— 等回踩 1% 再买，R 从 −0.59% 修到 +0.90%（64.7% 的点 3 根内能等到）。 */
          + (c.buy_entry && /一买/.test(String(c.type || ''))
            ? ('<br><span style="color:#0b6b38"><b>确认别追 · 等回踩</b>：直接买胜 '
              + esc(String(c.buy_entry.directWin)) + '%、R <b>' + esc(String(c.buy_entry.directR)) + '%</b>'
              + ' → 等回踩 1%（3 根内，能等到 ' + esc(String(c.buy_entry.t1.fill)) + '%）胜 '
              + esc(String(c.buy_entry.t1.win)) + '%、R <b>+' + esc(String(c.buy_entry.t1.R)) + '%</b>；'
              + '回踩 2% 等到 ' + esc(String(c.buy_entry.t2.fill)) + '% → R +' + esc(String(c.buy_entry.t2.R)) + '%；'
              + '回踩 3% 等到 ' + esc(String(c.buy_entry.t3.fill)) + '% → R +' + esc(String(c.buy_entry.t3.R)) + '%'
              + '（+5% 止盈 / −3% 止损 / 20 根；n=' + esc(String(c.buy_entry.n)) + ' / '
              + esc(String(c.buy_entry.syms)) + ' 票）</span>') : '')
          /* v1.60.675：一买周线水位 —— 只标位置，不是预测档（851 票复核三档无差）。 */
          + (c.buy_wdif && /一买/.test(String(c.type || ''))
            ? ('<br><span style="color:#6b7078">'
              + '一买周线水位（仅位置）<b>' + esc(c.buy_wdif.name) + '</b>：周线 DIF/现价 '
              + (c.buy_wdif.pct > 0 ? '+' : '') + esc(String(c.buy_wdif.pct)) + '%'
              + '；851 票 / 8.6 年复核三档点级 72.5 / 73.1 / 73.2%，<b>没有单调性</b> —— '
              + '674 的 63.1 / 56.5 / 44.1 已撤回</span>') : '')
          /* v1.60.676：大盘择时（上证 20 日涨幅，只作择时参考、不改本点概率） */
          + (c.buy_mkt && /一买/.test(String(c.type || ''))
            ? ('<br><span style="color:' + (c.buy_mkt.tier === 'deep' ? '#0b6b38' : (c.buy_mkt.tier === 'hot' ? '#b3261e' : '#6b7078')) + '">'
              + '大盘择时 <b>' + esc(c.buy_mkt.name) + '</b>：上证 20 日 '
              + (c.buy_mkt.idx20 > 0 ? '+' : '') + esc(String(c.buy_mkt.idx20)) + '%'
              + (c.buy_mkt.maGap !== null && c.buy_mkt.maGap !== undefined
                ? '（距 MA60 ' + (c.buy_mkt.maGap > 0 ? '+' : '') + esc(String(c.buy_mkt.maGap)) + '%）' : '')
              + ' → 这一档一买 20 根点级 <b>' + esc(String(c.buy_mkt.pPt)) + '%</b> / 票级 '
              + esc(String(c.buy_mkt.p)) + '%（n=' + esc(String(c.buy_mkt.n)) + ' / ' + esc(String(c.buy_mkt.syms)) + ' 票）；'
              + (c.buy_mkt.pPt <= 63.1
                ? '是全软件最差的一档（比大盘超跌档 84.1% / 87.2% 低 <b>21.0pp</b> / <b>24.6pp</b>）'
                : '比大盘过热档（63.1% / 62.6%）高 <b>' + (c.buy_mkt.pPt - 63.1).toFixed(1) + 'pp</b> / <b>'
                  + (c.buy_mkt.p - 62.6).toFixed(1) + 'pp</b>')
              + '，只作择时参考、不改本点概率</span>') : '')
          /* v1.60.670：候选卡上的「一买成本区」（点价相对前 60 日 VWAP 的位置）。
             深套 ≤−15% 只在「两根确认」内加分（92.3% 对 86.2%，+6.1pp）；没跟上时无差别（68.0 对 68.5）。 */
          + (c.buy_cost && /一买/.test(String(c.type || ''))
            ? ('<br><span style="color:' + (c.buy_cost.level === '深套区' ? '#8a2b7a' : '#6b7078') + '">'
              + '一买成本区（候选）<b>' + esc(c.buy_cost.level) + '</b>：点价相对前 60 日成交均价（VWAP） '
              + (c.buy_cost.gap >= 0 ? '+' : '') + esc(String(c.buy_cost.gap)) + '%（阈值 −15%）'
              + ' → 20 根 <b>' + esc(String(c.buy_cost.p)) + '%</b>（n=' + esc(String(c.buy_cost.n)) + '）'
              + (c.buy_cost.level === '深套区'
                ? '；深套档整体 84.3%（n=464/229 票）对未深套 74.9%（差 9.4pp），五窗 3.9/3.7/9.4/8.3/13.6——中期信号；'
                  + '只在两根确认内加分（92.3% 对 86.2%），没跟上时没差别，是第二层不是门槛'
                : '；未深套档整体 74.9%（n=1542/316 票）对深套 84.3%（差 9.4pp），但只留深套要丢 76.9% 的点，深套只作加强、不作否决')
              + '</span>') : '')
          + '<br><span style="color:#8c8c8c">' + esc(c.energy_note || '') + '</span></div>';
        + (function () {
          var _d = c.buy_deep || null;
          if (!_d) return '';
          var _hit = _d.level === '深跌';
          return '<div style="font-size:10px;margin:1px 0 4px;border-left:3px solid '
            + (_hit ? '#0b6b38' : '#7a8088') + ';padding-left:6px;color:' + (_hit ? '#0b6b38' : '#5b6169') + '">'
            + '一买深跌层（候选）<b>' + esc(_d.level) + '</b>：点前 20 根 '
            + (_d.drop < 0 ? '跌 ' : '涨 ') + esc(Math.abs(_d.drop).toFixed(1)) + '%（阈值 −20%）'
            + ' → 本档 20 根 <b>' + esc(String(_d.p)) + '%</b>（n=' + esc(String(_d.n)) + '）</div>';
        })()
      }
      if (String(c.type).indexOf('观察') >= 0 && (c.pen_idx !== undefined || c.from_pen !== undefined)) {
        var _wp = (d.pens || [])[(c.pen_idx !== undefined ? c.pen_idx : c.from_pen)];
        if (_wp) h += '<div style="font-size:10px;color:#6b7078">观察对象：第 ' + ((c.pen_idx !== undefined ? c.pen_idx : c.from_pen) + 1) + ' 笔（' + (_wp.dir === 'up' ? '向上' : '向下') + '，' + esc(_wp.start_date) + '→' + esc(_wp.end_date) + '）——观察态盯的是离开/反抽那一笔，不是买卖点所在笔</div>';
      }
      if (c.date_fixed && c.date_pen_end) {
        h += '<div style="font-size:10px;color:#6b7078">日期口径：' + esc(fmtKDate(c.date)) + ' 为该极值出现的 K 线；笔/段结束日是 ' + esc(fmtKDate(c.date_pen_end)) + '（价与日期同源，不再拿段尾配段内极值）</div>';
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
        h += '<div style="font-size:10px;color:#6b7078">离开段性质：' + (c.leave_kind === 'trend'
          ? '次级别趋势型（段内含 ' + (c.leave_pivots || 0) + ' 座笔中枢）' : '单段离开（段内无笔中枢）')
          + ' · 原文 L4430-4438：仍算三买（条件②高级别成段已满足）</div>';
      }
      if (c.bsp_overlap_3b || c.bsp_overlap_3s) {
        h += '<div style="font-size:10px;color:#1b5e20">二三类买卖点重合（第 21 课 L1611-1615）：上/下破最后中枢后回抽不触及，原文称最强补进机会</div>';
      }
      if (c.pivot_pos) {
        h += '<div style="font-size:10px;color:#6b7078">位置档：' + esc(c.pivot_pos) + (c.third_wave ? ' · ' + esc(c.third_wave) : '') + '</div>';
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
          : (c.after3.kind === '延续' ? '#b3261e' : (c.after3.kind === '失效' ? '#b3261e' : '#6b7078')))));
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
        h += '<div style="font-size:10px;color:#6b7078">转二类买卖点：待确认（' + (c.type && c.type.indexOf('三买') === 0 ? '回抽段未结束，三买位尚未定' : '反抽段未结束，三卖位尚未定') + '）</div>';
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
          pending: ['#6b7078', '待确认']
        };
        const stv = stMap[c.bsp_state] || ['#6b7078', c.bsp_state];
        h += '<div style="font-size:10px;color:' + stv[0] + '">' + stv[1] + '（本级别）：' + esc(c.bsp_state_note || '') + '</div>';
      }
      /* v1.60.185 原文口径：一买/一卖必须次级别底/顶背驰 + 分型，两者都成立才叫成立 */
      if (c.bsp_state_original) {
        const om = {
          confirmed: ['#1b5e20', '原文成立（次级别背驰+分型）'],
          invalidated: ['#b3261e', '已失效（本级别未回中枢即反穿、越界段无背驰）'],
          invalidated_lower: ['#b3261e', '已失效（次级别分型被破）'],
          failed_lower: ['#b3261e', '次级别判据不成立（有覆盖但无同向背驰）'],
          pending_local_fractal: ['#6b7078', '次级别已确认·本级别分型待确认'],
          pending_lower: ['#6b7078', '待次级别背驰确认'],
          unverified_no_lower: ['#1565c0', '未接次级别·无法验证原文条件'],
          unverified_uncovered: ['#1565c0', '次级别未覆盖该日期·无法验证']
        };
        const ov = om[c.bsp_state_original] || ['#6b7078', c.bsp_state_original];
        h += '<div style="font-size:10px;color:' + ov[0] + '">原文口径：' + ov[1] + ' — ' + esc(c.bsp_original_note || '') + '</div>';
      }
      /* v1.60.348 失效价：原文的失效条件是价位（一买低点 / 一买低点 / 中枢 ZG），之前只有事后状态没有价 */
      if (c.fail_px !== null && c.fail_px !== undefined) {
        const _fp = (c.fail_pct === null || c.fail_pct === undefined) ? ''
          : '（现价 ' + (c.fail_pct > 0 ? '+' : '') + c.fail_pct.toFixed(2) + '%）';
        h += '<div style="font-size:10px;color:#7a3b00">' + (c.fail_reference ? '参考失效位 ' : '失效价 ')
          + '<b style="color:#b3261e">' + (Math.round(c.fail_px * 100) / 100).toFixed(2) + '</b>' + _fp
          + ' · ' + esc(c.fail_src || '') + '：' + esc(c.fail_note || '')
          + '<span style="color:#6b7078">（价位作废线，不构成止损建议）</span></div>';
      }
      /* v1.60.412：买卖点也按区间给——买点/卖点就是那个价位，跌破/升破即失效，所以下沿（或上沿）只能是它本身 */
      var _cb = (typeof ctCandBand === "function") ? ctCandBand(c) : null;
      if (_cb) {
        h += '<div style="font-size:10px;color:' + (_cb.side === "buy" ? "#0b6b38" : "#b3261e") + '">'
          + (_cb.side === "buy" ? '买区 ' : '卖区 ') + '<b>' + _cb.lo.toFixed(2) + '~' + _cb.hi.toFixed(2) + '</b>'
          + '<span style="color:#6b7078"> · ' + esc(_cb.why) + '</span></div>';
      }
      /* v1.60.374：吸收 Skill 的行动级与下一观察点，避免只有价位、没有下一步看什么 */
      if (c.action_label) {
        h += '<div style="font-size:10px;color:#6b7078">行动级：<b>' + esc(c.action_label) + '</b>'
          + (c.next_observation ? ' · ' + esc(c.next_observation) : '') + '</div>';
      }
      /* v1.60.239 第三类点的判据是原文第 18 课的「次级别离开 + 回试不破位」，不是背驰；
     旧版一律写「区间套：」，于是同一张卡上 三卖 判「确认」、下一行却写「低级别无背驰可依」，
     读起来像自相矛盾。这里按类型换标签，别把两套判据混成一句。 */
  var _pcLab = (String(c.type || '').indexOf('三买') >= 0 || String(c.type || '').indexOf('三卖') >= 0)
    ? '次级别背驰（第三类按第 18 课离开/回试判，不靠背驰）' : '区间套';
  h += '<div style="font-size:10px;color:#6b7078">' + _pcLab + '：' + esc(c.lower_confirm || "") + '</div>';
    /* v1.60.72：离开段性质（原文 L4430-4438）——三买/三卖是「段内直冲」还是「段里还嵌了一座次级别中枢」，
       旧版只在导出 JSON 里有，页面看不到，用户无法判断这条信号的成色。 */
    if (c.leave_kind) {
      h += '<div style="font-size:10px;color:#6b7078">离开段：'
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
      h += '<div style="font-size:10px;color:#6b7078">次级别走势：离开段 ' + esc(tt(lt)) + '（' + (lt.pivots || 0) + ' 个' + (lt.pivot_kind === "seg" ? '段中枢' : '笔中枢') + '，净位移 ' + (lt.net === null || lt.net === undefined ? '—' : lt.net) + '）' + esc(rng(lt)) + '</div>';
      if (rt && rt.pivots !== undefined) {
        h += '<div style="font-size:10px;color:#6b7078">次级别走势：回试段 ' + esc(tt(rt)) + '（' + (rt.pivots || 0) + ' 个' + (rt.pivot_kind === "seg" ? '段中枢' : '笔中枢') + '，净位移 ' + (rt.net === null || rt.net === undefined ? '—' : rt.net) + '）' + esc(rng(rt)) + '</div>';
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
        h += '<div style="font-size:10px;color:#6b7078">速度比：算不出来（幅度或长度为 0），力度只按面积与长度两个口径判</div>';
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
    h += '<div style="font-size:10px;color:#6b7078">背驰基准中枢：' + (d.div_pivots || []).length + ' 座（' + (d.pivot_mode === 'pen' ? '笔口径' : '段口径') + (d.pivot_fallback ? '·已回退' : '') + '）</div>';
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
    : (noBasis ? '#7a5c00' : (e.status === 'hold' ? '#1b5e20' : '#6b7078'));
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
    h += '<br><span style="color:#6b7078">原文的「马上退出」是给<b>已经在一、二类买点买入</b>的人准备的；'
      + '这一档连三买都没形成，所以只报结构、不给买卖结论</span>';
  }
  /* v1.60.87：把「会不会是级别扩展」结论显式给出来。此前只在 note 里留一句原文备注，
     用户无法判断引擎到底核对了没有。 */
  /* v1.60.87 起显示「会不会是级别扩展」；v1.60.92 把口径来源一起写出来：
     有次级别数据时 verdict 来自跨周期结构判定（verdict_source=struct），否则才是单周期跨度近似。 */
  if (e.extension_check && e.extension_check.checked && (!e.note || e.note.indexOf('级别扩展核对') < 0)) {
    const x = e.extension_check, st = e.extension_struct;
    const byStruct = x.verdict_source === 'struct';
    h += '<br><span style="color:' + (x.verdict === 'non_extension' ? '#6b7078' : '#7a5c00') + '">'
      + '级别扩展核对（' + (byStruct ? '次级别结构' : '单周期跨度近似') + '）：反弹 ' + x.retest_bars + ' 根 vs 中枢 ' + x.pivot_bars + ' 根 → '
      + (x.verdict === 'non_extension'
        ? '不属级别扩展（原文 L2511 区分法：反弹级别低于中枢级别）'
        : '可能是级别扩展（第 29 课 L2566），结论要打折') + '</span>';
    if (st && st.checked) {
      h += '<br><span style="color:' + (st.verdict === 'at_or_above_pivot_level' ? '#7a5c00' : '#6b7078') + '">'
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
  h += '<br><span style="color:#6b7078;font-size:11px">' + esc(e.rule) + '</span>';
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
    tone = '#6b7078';
  } else {
    why = '有 <b>' + nc + '</b> 个背驰候选，<b>均未达成立门槛</b>（' + np + ' 笔 / ' + nz + ' 个中枢）：'
      + '结构事实已记录在「背驰」一节，但不构成第 29 课的启动条件，因此不进入反弹回试判定——观察态，不是判不出。';
    tone = '#6b7078';
  }
  return '<div style="margin-top:10px;border-top:1px dashed #e0e0e0;padding-top:8px">'
    + '<div style="font-weight:700;color:#8e0000;font-size:13px">抄底第二步 · 反弹回试确认（第 29 课）'
    + '<span style="font-weight:400;color:#6b7078;font-size:11px"> · 未进入</span></div>'
    + '<div style="font-size:12px;line-height:1.9;color:' + tone + '">' + why + '</div></div>';
}

function reboundBlock(d){
  const r = d && d.rebound_retest;
  if (!r) return reboundAbsentBlock(d);
  const st = r.stage;
  const color = st >= 4 ? '#1b5e20' : (st >= 2 ? '#7a5c00' : '#b3261e');
  let h = '<div style="margin-top:10px;border-top:1px dashed #e0e0e0;padding-top:8px">';
  h += '<div style="font-weight:700;color:#8e0000;font-size:13px">抄底第二步 · 反弹回试确认（第 29 课）'
    + (r.preview ? '<span style="font-weight:400;color:#6b7078;font-size:11px"> · 非信号·结构预演</span>' : '') + '</div>';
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
    + '<span style="color:#6b7078;font-size:11px">（依据：' + esc(r.confirmed_by || "本级别笔（近似）") + '）</span>';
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
    h += '<br><span style="color:#6b7078">零例分支登记（' + r.zero_scan.length + ' 条）：'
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
  h += '<br><span style="color:#6b7078;font-size:11px">' + esc(r.approximation) + '</span>';
  h += '</div></div>';
  return h;
}

function dataBasisBlock(d){
  const b = d && d.data_basis;
  if (!b) return '';
  const bad = b.suspicious === true;
  const col = bad ? '#a1281c' : '#6b7078';
  const ohlcBad = !!(b.ohlc && b.ohlc.ok === false);
  let h = '<div style="margin-top:10px;padding:8px 10px;border-left:3px solid ' + col + ';background:#fafafa">';
  h += '<div style="font-size:12px;color:#333"><b>数据口径</b>：' + b.bars + ' 根 ' + esc(b.from) + ' ~ ' + esc(b.to)
    + '；相邻变动 &gt;2% 的 <b>' + b.gap_n + '</b> 处；接缝级疑点 <b>' + b.jump_n + '</b> 处</div>';
  if (b.ohlc) {
    h += '<div style="font-size:11px;color:' + (ohlcBad ? '#a1281c' : '#6b7078') + ';line-height:1.7">'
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
  const col = (w.coverage_pct !== null && w.coverage_pct < 50) ? '#7a5c00' : '#6b7078';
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
  const color = o.level === 'strong' ? '#b3261e' : (o.level === 'medium' ? '#8e0000' : (o.level === 'light' ? '#7a5c00' : '#6b7078'));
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
  h += '<br><span style="color:#6b7078">' + esc(o.note) + '</span></div></div>';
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
  const k = (a.kind === null || a.kind === undefined) ? ['#6b7078', '待定'] : KIND[a.kind];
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
      h += '<span style="color:#6b7078">（本级别一笔实际到 ' + a.rev_local.high + '/' + a.rev_local.low + ' @ ' + esc(String(a.rev_local.date || '—')) + '，级别不同、幅度差得远，仅供对照）</span>';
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
      h += '<span style="color:#6b7078">' + gateName + '：不适用 · ' + esc(g.note || '') + '</span><br>';
    }
  }
  if (a.action) h += '<span style="color:#1558b0">操作：' + esc(a.action) + '</span>';
  /* v1.60.122：kind=0 / kind=3 在真实扫描里 0 例，必须登记且标明是否构造得出 */
  if (a.zero_scan && a.zero_scan.length) {
    h += '<div style="font-size:11px;color:#6b7078;line-height:1.8">零例分支登记（' + a.zero_scan.length + ' 条）：'
      + a.zero_scan.map(function(z){ return esc(z.item) + '［' + esc(z.status) + ' · ' + esc(z.evidence) + '］'; }).join('；') + '</div>';
  }
  h += '</div></div>';
  if (a.zero_scan && a.zero_scan.length) {
    h += '<div style="font-size:11px;color:#6b7078;line-height:1.8">零例分支登记（' + a.zero_scan.length + ' 条）：'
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
  var st = (typeof bpStructRecent === "function") ? bpStructRecent(d, klines, Math.max(10, f.win || 10)) : null;
  var stTxt = st ? (esc(st.type) + (st.price ? " · " + Number(st.price).toFixed(2) : "") + " · " + st.age + "根前" +
    (/观察|候选/.test(st.type) ? "（未确认）" : "")) : "无近期结构买点";
  var ok = 0, checked = 0, rows = "";
  var nn = null;
  try { nn = niuniuCore(klines, (d && d.pens) || [], { window: Math.max(10, f.win || 10), pivots: (d && d.pivots) || [] }); } catch (e) {}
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
      ' <b style="color:' + (still ? "#137333" : "#8a5200") + '">' + (still ? "同口径仍在窗口内" : "本次重算未再命中") + '</b></div>';
  });
  var status = checked
    ? (ok === checked ? "同口径复核通过：" + ok + "/" + checked + " 个选股命中点在本次分析中仍成立。"
      : (ok ? "同口径复核：" + ok + "/" + checked + " 个命中点仍成立，其余已被新 K 线或结构重算推出窗口。"
            : "同口径复核：本次重算没有再命中选股页的点，选股页是扫描时快照，以本次分析为准。"))
    : "选股页没有带回具体命中点，只锁定周期与根数。";
  var ovlHit = (hits.some(function(h){ return h && h.overlap; }) ||
    (nn && nn.ok && nn.buy && nn.buy.overlap && nn.buy.overlap.hit));
  var ovlLine = ovlHit
    ? '<div class="op-line" style="font-size:11px;color:#137333">本次命中含<b>二买与三买重合</b>：原文唯一的买卖点重合情形（一买与二买、一买与三买不可能重合），对应 V 型反转、三者中力度最强，<b>按三买处理、仓位按三买</b>。</div>'
    : "";
  /* v1.60.623：这张卡也是「结论 + 一堆推导」，同样分简略/详细 */
  var _bkey = "bpf:" + ((meta && meta.code) ? String(meta.code) : "");
  return '<div class="card op-card ccx ccx-brief" id="bpFocusCard" data-ccx="1" data-ccxk="' + esc(_bkey) + '" style="border-left:3px solid #8e0000">' +
    '<h2>选股联动复核' + CORE_SEG_HTML() + '</h2>' +
    '<div class="op-kicker">' + esc(lv) + ' 单级别 · 与选股同口径</div>' +
    '<div class="op-line ccx-keep">选股按 <b>' + esc(lv) + '</b> 命中：' + (rows || '未记录命中点') + '</div>' + ovlLine +
    '<div class="op-line ccx-keep" style="font-size:11px;color:' + (st ? '#9a5b00' : '#8a6d3b') + '">结构初判：' + stTxt +
      '。公式命中不代表结构买点，操作结论以本页结构卡为准。</div>' +
    '<div class="op-route ccx-keep" style="margin-top:6px;color:' + (checked && ok === checked ? "#137333" : "#8a5200") + '">' +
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
      + '<div style="flex:0 0 34%;font-size:12px;color:#6b7078">' + esc(k) + '</div>'
      + '<div style="flex:1 1 auto;font-size:12px;color:#202124"><b>' + esc(v) + '</b>'
      + (note ? '<span style="display:block;color:#80868b;font-size:11px;margin-top:2px">' + esc(note) + '</span>' : '')
      + '</div></div>';
  };
  var h = '<h2>教材补遗 · 原文未定义口径</h2>';
  h += '<div style="font-size:11px;color:#6b7078;line-height:1.6;margin-bottom:6px">'
    + '来源：《缠论解析：缠中说禅技术理论图解》（江南小隐，中国宇航出版社 2012）、《阿娇版缠论108课》、《缠中说禅炒股108课·土匪图文注解版》、chanluns.com 缠论课程（第10-32课）与顶级实战栏目。'
    + '只补原文没给的口径，不替换原文判据；算不出来的条目只登记，不冒充结论。</div>';

  h += '<div style="font-size:12px;font-weight:700;margin:8px 0 2px;color:#8e0000">K线包含处理（S01/S02）</div>';
  h += row("包含方向", "向上 " + c.incl.up_n + " 次 · 向下 " + c.incl.down_n + " 次",
    "合并 " + c.incl.merged_n + " 次，原始 " + c.incl.bars_in + " 根 → 合并后 " + c.incl.bars_out + " 根，配平 " + (c.incl.balanced ? "通过" : "不通过"));
  h += row("取法", "向上包含取高高、低高；向下包含取低高、低低", c.incl.note);

  h += '<div style="font-size:12px;font-weight:700;margin:10px 0 2px;color:#8e0000">笔（S05-S11）</div>';
  var pc = c.pen_caliber || {};
  h += row("严格旧笔 / 新笔", "严格旧笔 " + (pc.old_n == null ? "算不出" : pc.old_n + " 笔") + " · 新笔 " + (pc.new_n == null ? "算不出" : pc.new_n + " 笔") + "（差 " + (pc.diff == null ? "-" : pc.diff) + "）", "当前主口径：" + (pc.current_rule || "—") + "；" + pc.new_rule + (pc.monotonic_note ? "；" + pc.monotonic_note : ""));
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
  h += row("段内力度衰减", si.checked_n ? (si.weaken_n || 0) + " / " + si.checked_n + " 段（本样本 " + (si.base_rate == null ? "-" : (si.base_rate * 100).toFixed(1) + "%") + "，中位比 " + si.ratio_med + "）" : "可比对段不足",
    (si.base_rate_ref && si.base_rate_ref.real ? "全库复算（" + si.base_rate_ref.measured_at + "，14 文件池 " + si.base_rate_ref.real.checked + " 段）：实盘 " + (si.base_rate_ref.real.rate * 100).toFixed(1) + "% 满足，随机重排零假面 " + (si.base_rate_ref.null.rate * 100).toFixed(1) + "%——零假面比实盘更易满足，等于恒真、无区分度（旧版写死 72.5% 已作废）。" : "")
      + "该字段 is_signal 恒 false：只当粗筛，不做信号；真正的段内背驰还要次级别中枢确认。" + (si.gate && si.gate.kind === "screen_only" ? "本股已触发粗筛闸（≥60%）。" : ""));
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
  h += '<div class="ccanon-head" onclick="canonLibToggle(this)" style="font-size:12px;color:#1558b0;cursor:pointer;padding:6px 0">'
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
        + '<div style="font-size:11px;color:#6b7078;line-height:1.6;margin-top:2px">原文：' + esc(e.o) + '。补全：' + esc(e.r) + '</div>'
        + '<div style="font-size:10px;color:#6b7078;margin-top:2px">来源：' + esc(e.s) + '</div>'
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
  var h = '<div style="background:#fffdf5;border-left:3px solid #8a5200;border-radius:6px;padding:8px 12px;margin-bottom:10px">';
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
  if (!mult) return '<div style="font-size:11px;color:#6b7078">四周期操作建议待结构数据</div>';
  var h = '<div id="rvMultBox" style="border-left:3px solid ' + UP_C + ';background:#fbf7f7;border-radius:6px;padding:8px 9px;margin:6px 0">';
  h += '<div style="font-size:11.5px;font-weight:700;color:#333;margin-bottom:1px">四周期操作建议 · 同级别同中枢口径</div>';
  h += '<div style="font-size:10px;color:#6b7078;line-height:1.6">中枢 ' + mult.ZD + '–' + mult.ZG + '（GG ' + mult.GG + ' / DD ' + mult.DD +
       '）· 现价 ' + (mult.price === null || mult.price === undefined ? '—'
         : '<b>' + mult.price.toFixed(2) + '</b><span style="color:#6b7078;font-size:9px">' + esc(mult.priceSrc || "最新收盘") + '</span>') +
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
         '<span style="color:#6b7078;font-size:10px"> ｜ ' + esc(it.cycle) + ' ｜ 仓位 ' + esc(it.size) + '</span>' +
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
  h += '<div style="font-size:9.5px;color:#6b7078;margin-top:5px">四档共用同一个中枢与同一级别数据，止损/目标随结构变化；不构成投资建议。</div>';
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
  if (srcTxt) h += '<span style="color:#6b7078;font-size:9.5px">（' + srcTxt + '）</span>';
  var e = (adv && adv.entry !== null && adv.entry !== undefined && adv.entry !== "" && isFinite(Number(adv.entry)) && Number(adv.entry) > 0)
    ? Number(adv.entry) : null;
  var gap = null;
  if (e !== null) {
    gap = (p - e) / e * 100;
    h += '<span style="color:' + (gap >= 0 ? "#b3261e" : "#137333") + '">（'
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
  if (!adv) return '<div class="ccx-keep" style="font-size:11px;color:#6b7078;line-height:1.7">该级别没有可用中枢（笔段不足以构成中枢），暂无结构点位。</div>';
  var a = adv;
  /* v1.60.623：卡内简略/详细。外层块本身必须 ccx-keep（它是卡片的直接子节点，否则简略态整块被清空），
     真正要收起来的是块内的明细行 —— 用 ccx-more 标，配合 .ccx.ccx-brief .ccx-more 规则。 */
  var h = '<div class="ccx-keep" style="margin:6px 0 2px;padding:7px 9px;background:#f3f6fb;border-left:3px solid #2f5d8a;border-radius:4px;font-size:11px;color:#1f2937;line-height:1.6">';
  h += '<div style="font-weight:700;color:#2f5d8a;margin-bottom:2px">' + (label || "操作建议") + ' · ' + esc(a.style) + '</div>';
  h += '<div class="ccx-more" style="color:#555">' + esc(a.posTxt) + '</div>';
  /* 口径标签由调用方给：分析页给「实时 / 最新收盘」，复盘/选股给「实时」 */
  h += '<div class="ccx-more" style="margin:1px 0 3px">' + rvPriceTagHtml(a, a.price, a.priceSrc || "最新收盘") + '</div>';
  h += '<div>买入：<b>' + esc(a.buy) + '</b></div>';
  h += '<div class="ccx-more">止损：<b style="color:#137333">' + a.stop.toFixed(2) + '</b>　止盈：<b style="color:#b3261e">' +
       a.tp1.toFixed(2) + '</b>' + (a.tp2 ? ' → <b style="color:#b3261e">' + a.tp2.toFixed(2) + '</b>' : '') + '</div>';
  h += '<div class="ccx-more">周期：<b>' + esc(a.cycle) + '</b>　仓位：<b' + (a.sizeCapped ? ' style="color:#8e0000"' : '') + '>' + esc(a.size) + '</b></div>';
  if (a.recCap !== null && a.recCap !== undefined) {
    if (a.sizeCapped) h += '<div class="ccx-more" style="color:#8e0000;font-weight:600;font-size:10.5px;margin-top:2px">结构上限压制：本档原给 ' +
      esc(a.sizeOrig) + '，递归链结构上限只有 ' + a.recCap + ' 成（' + (a.recCap === 0 ? '结构未确认，不给仓位' : '段级/笔级联立的上限') + '）</div>';
    else h += '<div class="ccx-more" style="color:#666;font-size:10px;margin-top:1px">结构上限 ' + a.recCap + ' 成，本档未超</div>';
  }
  if (a.holdCap && a.holdCap.hold) {
    h += '<div class="ccx-more" style="color:' + (a.holdCap.cap === 0 ? '#b00000' : '#1a56a0') + ';font-size:10.5px;font-weight:600;margin-top:2px">持仓中 · 成本 ' +
      (a.holdCap.cost === null ? '—' : a.holdCap.cost.toFixed(2)) + (a.holdCap.pnlPct === null ? '' : (' · 浮动 ' + (a.holdCap.pnlPct > 0 ? '+' : '') + a.holdCap.pnlPct.toFixed(2) + '%')) +
      ' · 动态上限 ' + a.holdCap.cap + ' 成（结构 ' + a.holdCap.structural + ' 成）</div>' +
      '<div class="ccx-more" style="color:#666;font-size:10px;line-height:1.55">' + esc((a.holdCap.why || []).join('；')) +
      ((a.holdCap.gate || []).length ? ('　闸门：' + esc(a.holdCap.gate.join('；'))) : '') + '</div>';
  }
  h += '<div style="color:#555;margin-top:2px">做法：' + esc(a.act) + '</div>';
  h += '<div class="ccx-more" style="color:#6b7078;font-size:10px;margin-top:2px">' + esc(a.box) + '</div>';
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

function caliberCardHtml(d, meta){
  var c = d && d.caliber;
  if (!c) return '';
  var _m = (d && d.meta) || {};
  var _ctxMeta = meta || {};
  var _lv = _ctxMeta.level || _m.level || "";
  var _small = (typeof AUTO_TRIPLE !== "undefined" && AUTO_TRIPLE[_lv]) ? (AUTO_TRIPLE[_lv].small || "") : "";
  var basis = ({ segment_proxy: '线段（次级别走势类型的近似）', pen_proxy: '笔（更低一级的近似）', lower_trend_type: '次级别走势类型（严格）' })[c.pivot_basis] || c.pivot_basis;
  var sa = c.strict_audit || {};
  var grade = (c.pivot_strict && c.segment_strict) ? '严格' : '近似';
  var gc = (grade === '严格') ? '#1b5e20' : '#8a5200';
  var h = '<div class="op-sec"><div class="op-sec-h">原文口径自检 · 线段 / 中枢 / 背驰</div>';
  h += '<div class="op-kv"><span>口径等级</span><b style="color:' + gc + '">' + grade + '</b></div>';
  var _pm = _m.pen_mode || '';
  if (_pm) {
    var _pmZh = _pm === 'strict' ? '严格旧笔（1 根独立 K）' : '新笔（至少 3 根 K）';
    h += '<div class="op-kv"><span>笔口径</span><b>' + esc(_pmZh) + '</b></div>';
    h += '<div class="op-flow"><div>' + esc(_m.pen_rule || '') + '；1/5 分钟默认严格旧笔，30 分钟及以上默认新笔。</div></div>';
    /* v1.60.384：规则写在文案里不算数，每笔实测一次再报「违规 0」 */
    var _pga = d.pen_gap_audit;
    if (_pga && _pga.pens_n) {
      var _pgc = _pga.violated ? '#b3261e' : '#1b5e20';
      h += '<div class="op-kv"><span>笔间隔实测</span><b style="color:' + _pgc + '">' +
        (_pga.violated ? '违规 ' + (_pga.fractal_shared_n + _pga.zero_independent_n + _pga.raw_lt3_n) + ' 笔' : '违规 0 笔') + '</b></div>';
      h += '<div class="op-flow"><div>' + _pga.pens_n + ' 笔逐条复算：分型共用合并 K ' + _pga.fractal_shared_n +
        ' · 分型之间零独立 K ' + _pga.zero_independent_n + ' · 原始 K 间隔不足 ' + _pga.raw_lt3_n +
        '（最小索引差 ' + (_pga.min_idx_diff === null ? '—' : _pga.min_idx_diff) + '）</div></div>';
    }
    var _sba = d.seg_break_audit;
    if (_sba && _sba.segments_n) {
      var _sc = (_sba.other_breach_n > 0 || _sba.no_term_label_n > 0) ? '#b3261e' : (_sba.t6_swallowed_n > 0 ? '#8a5200' : '#1b5e20');
      h += '<div class="op-kv"><span>线段破坏归属</span><b style="color:' + _sc + '">' +
        (_sba.t6_breach_n || 0) + ' / ' + _sba.segments_n + ' 段 · 无法解释 ' +
        (((_sba.other_breach_n || 0) + (_sba.no_term_label_n || 0))) + '</b></div>';
      h += '<div class="op-flow"><div>按 65 课「反向笔越过线段起点、且已满三笔」判破坏：出现破坏 ' +
        (_sba.t6_breach_n || 0) + ' 段，其中反向走势不足三笔、按「三笔成段」优先由段延伸覆盖 ' +
        (_sba.extension_override_n || 0) + ' 段，末段仍在走 ' + (_sba.open_ext_n || 0) + ' 段；' +
        '回撤越过前一同向笔起点（只算观察量，不是段破坏）' + (_sba.penpull_break_n || 0) + ' 段。</div></div>';
    }
    var _plv = d.pivot_level_label;
    if (_plv && (_plv.base_n + _plv.plus1_n) > 0) {
      var _plc2 = _plv.plus1_n > 0 ? '#8a5200' : '#1b5e20';
      h += '<div class="op-kv"><span>中枢级别</span><b style="color:' + _plc2 + '">本级别 ' + _plv.base_n +
        ' 座 · +1 级 ' + _plv.plus1_n + ' 座</b></div>';
      h += '<div class="op-flow"><div>按原文第 33 课（L2963-2967）：中枢延伸满 6 段、加构成中枢的 3 段共 9 段，' +
        '该中枢已转为更大级别中枢，本级别不再吞并它。标注为「+1 级」的中枢不能再当成本级别定方向、判回试。</div></div>';
    }
    var _psa = d.pivot_span_audit;
    if (_psa && _psa.pivots_n) {
      var _pc = _psa.extreme_n > 0 ? '#8a5200' : '#1b5e20';
      h += '<div class="op-kv"><span>中枢粒度体检</span><b style="color:' + _pc + '">' +
        _psa.pivots_n + ' 座 · 聚合箱 ' + (_psa.aggregated_n || 0) + ' 座 · 极端聚合 ' + (_psa.extreme_n || 0) + ' 座</b></div>';
      h += '<div class="op-flow"><div>段中枢天然是聚合箱，逐座数箱内笔中枢：1 座 ' + ((_psa.inner_buckets || {})['1'] || 0) +
        ' · 2 座 ' + ((_psa.inner_buckets || {})['2'] || 0) + ' · 3-5 座 ' + ((_psa.inner_buckets || {})['3-5'] || 0) +
        ' · 6 座以上 ' + ((_psa.inner_buckets || {})['6+'] || 0) + '；最大跨 ' + (_psa.max_pens || 0) +
        ' 笔、最多内嵌 ' + (_psa.max_inner || 0) + ' 座。聚合箱越厚，离开/回试被判在更早的中枢上，买卖点定位越会前移。</div></div>';
    }
    var _ld = d.locate_dual;
    if (_ld && _ld.with_sub_n) {
      var _lc2 = _ld.moved_n > 0 ? '#8a5200' : '#1b5e20';
      h += '<div class="op-kv"><span>双口径定位</span><b style="color:' + _lc2 + '">核对 ' + _ld.with_sub_n +
        ' 条 · 一致 ' + (_ld.same_n || 0) + ' 条 · 沿差>3% ' + _ld.moved_n + ' 条</b></div>';
      h += '<div class="op-flow"><div>主口径用段中枢的沿；子口径用同一座段中枢「箱内最后一小座笔中枢」的沿。' +
        '沿差>3% 说明聚合箱的上/下沿离最后一次小盘整有距离，按主沿判定的触发点会挪位；' +
        '这只是对照，不替换主口径结论。</div></div>';
    }
    var _pbs = d.pen_bsp_scan;
    if (_pbs && _pbs.pivots_n) {
      var _pbsOk = (_pbs.buy3_n + _pbs.sell3_n) > 0;
      h += '<div class="op-kv"><span>原文单位复核</span><b style="color:' + (_pbsOk ? '#1b5e20' : '#6b7078') + '">' +
        '三买 ' + _pbs.buy3_n + ' 次 · 三卖 ' + _pbs.sell3_n + ' 次</b></div>';
      h += '<div class="op-flow"><div>用笔中枢当次级别走势类型的近似（原文第 18 课单位），离开段允许是枢内最后一笔冲出沿，' +
        '事件日期锚在回抽极值日。最近一次：' + (_pbs.recent && _pbs.recent[0]
          ? esc(_pbs.recent[0].kind + ' ' + _pbs.recent[0].date + ' @' + _pbs.recent[0].price +
            '（中枢 ' + _pbs.recent[0].pivot + '，ZG ' + _pbs.recent[0].ZG + '）')
          : '无') + '。</div></div>';
      /* v1.60.391 失败样本回溯：旧版只记成功，命中率看着是 100% 却没法判断误报。 */
      if (_pbs.attempts_n) {
        var _lfc = (_pbs.later_fail_rate >= 40) ? '#8a5200' : '#1b5e20';
        h += '<div class="op-kv"><span>失败样本</span><b style="color:' + _lfc + '">尝试 ' + _pbs.attempts_n +
          ' · 失败 ' + _pbs.fail_n + ' · 再给一次 ' + (_pbs.retry_n || 0) + ' · 成立后失效 ' + _pbs.later_fail_n +
          ( _pbs.later_fail_rate == null ? '' : '（' + _pbs.later_fail_rate + '%）') + '</b></div>';
        h += '<div class="op-flow"><div>首次判成立的比例是 ' + (_pbs.hit_rate == null ? '—' : _pbs.hit_rate + '%') +
          '：这个数接近恒真——回抽一笔很少整段退回中枢，所以它只能说明结构没被破，不能当胜率。' +
          '真正有区分力的是「成立后 20 笔内又跌回沿内侧」的失效比例，越高说明这个三买只是短暂脱离、随后的回抽把价格又带回箱内。</div></div>';
      }
    }
  }
  /* v1.60.259 R7：中枢是用本级别线段还是次级别笔算出来的，直接决定级别是否被降级。
     此前只写「严格/近似」，用户看不出是「线段中枢」还是「笔中枢兜底」。 */
  if (c.level_basis) {
    var _lb = ({ 'seg(本级别)': '本级别线段', 'pen(次级别)': '次级别笔', 'pen_fallback(次级别口径)': '笔中枢兜底（段中枢不足）' })[c.level_basis] || c.level_basis;
    var _lc = c.level_downgraded ? '#8a5200' : '#1b5e20';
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
    /* v1.60.379：严格中枢对照是一键“另算”，只出差异，不把主口径切过去 */
    h += '<div class="op-flow" style="margin-top:4px"><button class="mini2" id="strictCompareBtn" type="button">严格中枢对照（另算一遍，不改主口径）</button></div>';
  } else {
    var _sfb = c.strict_audit_fallback;
    if (_sfb && _sfb.available) {
      var _sfc = (_sfb.same_box_rate != null && _sfb.same_box_rate >= 50) ? '#1b5e20' : '#8a5200';
      h += '<div class="op-kv"><span>严格中枢（降级）</span><b style="color:' + _sfc + '">笔中枢 ' + _sfb.pivots_n +
        ' 座 ↔ 段中枢 ' + _sfb.approx_n + ' 座 · 时间重合 ' + _sfb.matched_n + ' 座 · 区间重叠≥50% 仅 ' + _sfb.same_box_n + ' 座</b></div>';
      h += '<div class="op-flow"><div>没接次级别数据，这不是原文要的「次级别走势类型」口径，而是用本级别的笔当它的近似（明确降级）。判据按原文取重叠区间（笔箱∩段箱 / 笔箱∪段箱）：中位重叠 ' +
        (_sfb.ov_median == null ? '—' : _sfb.ov_median + '%') + '，笔箱宽度约为段箱的 ' +
        (_sfb.width_ratio_median == null ? '—' : _sfb.width_ratio_median + '%') + '。</div>' +
        '<div>价位关系：完全在段箱内 ' + _sfb.rel_inner_n + ' 座、交叠 ' + _sfb.rel_partial_n + ' 座、整箱高于段箱 ' +
        _sfb.rel_above_n + ' 座、低于段箱 ' + _sfb.rel_below_n + ' 座。段中枢是把箱内一串小中枢合并后的大箱，两者是同一段行情的两种密度；跨度太长时 ZD/ZG 会被早期价位拉走，不能拿它当现价的买卖点基准。</div></div>';
      if (_sfb.ext_matched_n) {
        h += '<div class="op-flow"><div>其中 ' + _sfb.ext_matched_n + ' 座段中枢已延伸至 ≥9 段（已升级为更大级别），有 ' +
          _sfb.ext_lag_n + ' 座与箱内笔中枢区间不重合——延伸越长，箱体越滞后。</div></div>';
      }
    } else {
      h += '<div class="op-flow"><div>严格中枢审计不可用：' + esc((sa && (sa.note || sa.reason)) || '未接次级别分析') + '。</div></div>';
    }
    if (_small) h += '<div class="op-flow" style="margin-top:4px"><button class="mini2" id="deepRecursionBtn" type="button">深度递归 · 补 ' + esc(_small) + ' 再算（多一次取数）</button></div>';
  }
  var _pra = c.pen_rule_audit;
  if (_pra && _pra.pens_n) {
    h += '<div class="op-kv"><span>笔三规范</span><b style="color:' + (_pra.rule3_bad_n ? '#c62828' : '#1b5e20') + '">' +
      esc(_pra.pens_n + " 笔 / 违规 " + _pra.rule3_bad_n + " 笔（" + (_pra.rule3_bad_pct == null ? "—" : _pra.rule3_bad_pct) + "%）") + '</b></div>';
    h += '<div class="op-flow">' +
      '<div>' + esc(_pra.rule3_rule || _pra.rule) + '。</div>' +
      (_pra.rule3_bad_n
        ? '<div>违规笔牵涉 ' + _pra.bad_pivots_n + ' 座笔中枢、' + _pra.bad_pivots_seg_n + ' 座段中枢' +
          (_pra.bad_last_box ? '；<b style="color:#c62828">最新主用箱里就有违规笔（' + esc((_pra.bad_last_box.bad_pen_dates || []).join("、")) + '）</b>' : '；最新主用箱未受影响') + '。</div>'
        : '<div>全部笔满足第三规范；若出现伪笔，会按原文并入相邻笔（本次合并 ' + (_pra.merged_by_rule3 || 0) + ' 处）。</div>') +
      (_pra.raw_bar_bad_n
        ? '<div>对照：拿端点处单根原始K线比高低会误报 ' + _pra.raw_bar_bad_n + ' 笔（' + _pra.raw_bar_bad_pct + '%）——那是取错K线，不是真违规。</div>'
        : '') +
      (_pra.bad_items && _pra.bad_items.length
        ? '<div>样例：' + esc(_pra.bad_items.slice(0, 3).map(x => x.start_date + "~" + x.end_date + "（顶高 " + x.top_high + " ≤ 底高 " + x.bot_high + "）").join("；")) + '。</div>'
        : '') +
      '</div>';
  }
  var _lpb = c.last_pen_breakout;
  if (_lpb && _lpb.available && _lpb.breakout) {
    h += '<div class="op-kv"><span>末笔突破</span><b style="color:#8a5200">该笔应作废</b></div>';
    h += '<div class="op-flow"><div>' + esc(_lpb.note) + '。原文「没有顶分型，没有顶」，末笔终点必须取极值。</div></div>';
  }
  var _sm = c.spec_matrix;
  if (_sm && _sm.rows) {
    h += '<div class="op-kv"><span>口径对照</span><b>缠论助手 2.2.0</b></div>';
    h += '<div class="op-flow">' +
      _sm.rows.map(function (r) {
        return '<div>' + esc(r.item) + '：本引擎 ' + esc(r.ours) + '；对方 ' + esc(r.theirs) +
          '（' + (r.same === 'same' ? '一致' : r.same === 'diff' ? '口径不同' : '近似') + '）</div>';
      }).join('') +
      '<div>' + esc(_sm.note) + '</div></div>';
  }

  var _pv = c.position_verdict || (d && d.position_verdict);
  if (_pv && _pv.available) {
    var _pvTone = { aligned: '#1b5e20', struct_only: '#8a5200', formula_only: '#8a5200',
      formula_retreated: '#c62828', struct_pending: '#8a5200', none: '#6b7280' };
    h += '<div class="op-kv"><span>当下结论</span><b style="color:' + (_pvTone[_pv.outcome] || '#374151') + '">' +
      esc(_pv.stage_label) + ' · ' + esc(_pv.outcome_label) + '</b></div>';
    h += '<div class="op-flow">' +
      '<div>结构一路：箱 ' + _pv.box_ZD + ' ~ ' + _pv.box_ZG + '（' + _pv.box_id + '），' +
      (_pv.struct_buy ? '已向上离开且次级别回抽走完未进中枢'
        : (_pv.struct_sell ? '已向下离开且次级别回抽走完未进中枢'
          : (_pv.struct_pending ? '已离开中枢，但回抽只 ' + (_pv.pullback_pens || 0) + ' 笔（次级别走势未走完），前提还谈不上成立'
            : '未同时满足『离开 + 走完的次级别回抽不进中枢』'))) + '。</div>' +
      (_pv.struct_pending ? '<div>原文第 29 课要的是「次级别走势」回抽，一个走势类型至少 3 笔；不足 3 笔只算回抽进行中，不能当三买/三卖前提。</div>' : '') +
      '<div>公式一路：同一座中枢的笔口径三买 ' + _pv.formula_buy_n + ' 次、三卖 ' + _pv.formula_sell_n + ' 次' +
      (_pv.formula_buy_failed_n + _pv.formula_sell_failed_n > 0 ? '（另有已失效 ' + (_pv.formula_buy_failed_n + _pv.formula_sell_failed_n) + ' 次已剔除）' : '') +
      '；两路不互相改判，分开看。</div>' +
      (_pv.outcome === 'struct_only' ? '<div>结构前提具备但公式没命中：这类标的在选股口径里会被漏掉，不等于结构不成立。</div>' : '') +
      (_pv.outcome === 'struct_pending' ? '<div>回抽没走完就没有可判的三买/三卖：不是信号没成立，而是判据还没到能用的时刻，别据此下单。</div>' : '') +
      (_pv.outcome === 'formula_retreated' ? '<div>公式信号曾成立，但现价已经回到中枢区间内 —— later_fail 的 20 笔窗口在长周期上还没走完，信号按已失效处理。</div>' : '') +
      (_pv.outcome === 'formula_only' ? '<div>公式命中但结构前提不成立，两边矛盾，按结构为准，公式需复核。</div>' : '') +
      (_pv.outcome === 'none' ? '<div>两路都没有：既没有『离开 + 回抽不进中枢』，也没有同箱三买/三卖。</div>' : '') +
      '</div>';
  }

  var _ss = c.struct_setup;
  if (_ss && _ss.available && _ss.setup) {
    var _s2 = _ss.setup;
    var _s2KindZh = { third_buy: '标准三买', third_sell: '标准三卖', third_buy_weak: '类三买', third_sell_weak: '类三卖', failed: '不成立' };
    var _s2Tone = _s2.ok ? (_s2.side === 'buy' ? '#1b5e20' : '#c62828') : (_s2.weak ? '#8a5200' : '#6b7280');
    h += '<div class="op-kv"><span>历史三买</span><b style="color:' + _s2Tone + '">最近一次：' +
      (_s2KindZh[_s2.kind] || _s2.kind) + '（箱后穿出 ' + _s2.breakout_n + ' 次）</b></div>';
    h += '<div class="op-flow">' +
      '<div>箱 ' + esc(_s2.box_start) + '~' + esc(_s2.box_end) + '，ZD ' + _s2.box_ZD + ' ~ ZG ' + _s2.box_ZG +
      (_s2.box_DD != null ? '（中枢最低 DD ' + _s2.box_DD + '、最高 GG ' + _s2.box_GG + '）' : '') + '；' +
      (_s2.side === 'buy' ? '向上离开到 ' + _s2.leave_extreme : '向下离开到 ' + _s2.leave_extreme) + '。</div>' +
      (_s2.kind === 'failed'
        ? '<div>回抽走了 ' + _s2.pullback_pens + ' 笔，破了中枢' + (_s2.side === 'buy' ? '最低点 DD' : '最高点 GG') + '，该箱不构成三买/三卖。</div>'
        : (_s2.weak
          ? '<div>回抽走了 ' + _s2.pullback_pens + ' 笔（次级别走势走完），' +
            (_s2.side === 'buy' ? '低点 ' + _s2.pullback_low + ' 进了中枢（≤ ZG ' + _s2.box_ZG + '）但没破 DD ' + _s2.box_DD
                               : '高点 ' + _s2.pullback_high + ' 进了中枢（≥ ZD ' + _s2.box_ZD + '）但没破 GG ' + _s2.box_GG) +
            '，按原文属' + _s2KindZh[_s2.kind] + '，强度弱于标准，不能等同。</div>'
          : '<div>回抽走了 ' + _s2.pullback_pens + ' 笔（次级别走势走完），' +
            (_s2.side === 'buy' ? '低点 ' + _s2.pullback_low + ' 仍在 ZG 之上 ' + _s2.gap_pct + '%' : '高点 ' + _s2.pullback_high + ' 仍在 ZD 之下 ' + _s2.gap_pct + '%') +
            '，确认日 ' + esc(String(_s2.confirm_date).slice(0, 10)) + '。</div>')) +
      (_s2.after && _s2.after.available
        ? '<div>三买之后（新中枢延伸上限 ' + (_s2.after.horizon || 9) + ' 段，已观察 ' + _s2.after.pens_window + ' 笔）：' + esc(_s2.after.label) +
          (_s2.after.verdict === 'consolidation'
            ? '；出掉参考位 ' + _s2.after.exit_price + '。' : '。') + '</div>'
        : '') +
      (_ss.setup_std
        ? '<div>最近一次标准' + (_ss.setup_std.side === 'buy' ? '三买' : '三卖') + '：箱 ' + esc(_ss.setup_std.box_start) + '~' + esc(_ss.setup_std.box_end) +
          '，回抽 ' + _ss.setup_std.pullback_pens + ' 笔，' +
          (_ss.setup_std.side === 'buy' ? '低点距 ZG ' + _ss.setup_std.gap_pct + '%' : '高点距 ZD ' + _ss.setup_std.gap_pct + '%') +
          '，确认日 ' + esc(String(_ss.setup_std.confirm_date).slice(0, 10)) + '。</div>'
        : '<div>往前 12 座以内没有标准三买/三卖（只有类三买/类三卖或都不成立）。</div>') +
      '<div>往前找了 ' + _ss.scanned_n + ' 座中枢：标准成立 ' + _ss.ok_n + '、类 ' + _ss.weak_n + '、破 DD/GG 失败 ' + _ss.failed_n +
      '、回抽未走完 ' + _ss.pending_n + '；其中箱后回箱再穿出（非第一次突破）' + _ss.repeat_box_n + ' 座。历史箱只作参照，不当当下结论。</div>' +
      '<div>原文第 29 课：三买/三卖只认第一次突破后的回抽；回抽进中枢但没破 DD/GG 只是类三买/类三卖，强度弱，不能当标准三买用。</div>' +
      '</div>';
  }

  var _ak = c.active_key;
  var _zya = c.bsp_zhongyin_audit;
  var _mia = c.mid_yin_action || null;
  if (_zya) {
    var _zyTone = _zya.conflict_n > 0 ? '#c62828' : (_zya.unverified_n > 0 ? '#8a5200' : '#1b5e20');
    h += '<div class="op-kv"><span>原文中阴门禁</span><b style="color:' + _zyTone + '">一/二类候选 ' +
      _zya.first2_n + ' 个 · 中阴合法 ' + _zya.legal_n + ' · 冲突 ' + _zya.conflict_n + ' · 前提未验证 ' + _zya.unverified_n + '</b></div>';
    h += '<div class="op-flow"><div>' + esc(_zya.note) + '</div>' +
      '<div>中阴状态 ' + esc(String(_zya.state)) + '；原文第 89 课：一、二类买点只在中阴阶段才有，走势类型确认后只剩三类买卖点。' +
      (_zya.state === 'undetermined'
        ? '单级别缺次级别走势类型时，中阴只能判「不可判定」，一/二类点也只好按未验证处理。'
        : '本级别已接次级别走势类型，中阴按原文可判：中阴内的一/二类点才算合法。') + '</div>' +
      (_mia ? '<div>' + esc(_mia) + '</div>' : '') + '</div>';
  }
  if (_ak && _ak.available && _ak.primary) {
    var _akPosZh = { above: '现价在其上方', below: '现价在其下方', inside: '现价在箱内' };
    var _akc = _ak.primary.pos === 'inside' ? '#1b5e20' : '#8a5200';
    var _akFresh = _ak.primary.bars_after === 0 ? '最新一根还在箱内'
      : ('箱结束后已过 ' + _ak.primary.bars_after + ' 根');
    h += '<div class="op-kv"><span>当下关键位</span><b style="color:' + _akc + '">最新笔箱 ' + _ak.primary.ZD + ' ~ ' + _ak.primary.ZG +
      '（宽 ' + _ak.primary.width_pct + '%）· ' + (_akPosZh[_ak.primary.pos] || _ak.primary.pos) +
      (_ak.primary.pos === 'inside' ? '' : ' · 距箱沿 ' + _ak.primary.dist_pct + '%') + '</b></div>';
    h += '<div class="op-flow">' +
      '<div>主用箱取「最新一座笔中枢」（原文论「当下」一律指最后一个中枢），不是离现价最近的那座。' +
      '箱体持续 ' + _ak.primary.bars_span + ' 根，' + _akFresh + '，箱内收盘占比 ' +
      (_ak.primary.filled_pct == null ? '—' : _ak.primary.filled_pct + '%') + '；现价 ' + _ak.last_close + '（' + String(_ak.last_date).slice(0, 10) + '）。</div>' +
      '<div>附近箱（按距现价远近取 3 座，只作参照）：' + _ak.picks.map(function (q) {
        return (q.is_last ? '★' : '') + q.ZD + '~' + q.ZG + '（' + (q.pos === 'inside' ? '箱内' : (q.pos === 'above' ? '上方 ' + q.dist_pct + '%' : '下方 ' + q.dist_pct + '%')) + '，' + String(q.end_date).slice(0, 10) + '）';
      }).join(' · ') + '。</div>' +
      (_ak.coverage ? '<div>注意：现价还落在一座更早的旧箱里（' + String(_ak.coverage.end_date).slice(0, 10) + '，距今已 ' + _ak.coverage.bars_after + ' 根，箱内占比 ' + (_ak.coverage.filled_pct == null ? '—' : _ak.coverage.filled_pct + '%') + '）。旧箱被重新落回不等于回到中枢，按原文属离开段后的回抽，不能当主用箱。</div>' : '') +
      (_ak.seg ? '<div>最后一座段中枢 ' + _ak.seg.ZD + ' ~ ' + _ak.seg.ZG + '（' + (_akPosZh[_ak.seg.pos] || _ak.seg.pos) + '，距箱沿 ' + _ak.seg.dist_pct + '%，已过 ' + _ak.seg.bars_after + ' 根），与笔箱判定' + (_ak.conflict ? '冲突' : '一致') + (_ak.conflict ? '；段箱跨度长、边界被历史价位拉开，遇冲突以笔箱为准。' : '，两套中枢可直接用笔箱边界。') + '</div>' : '') +
      '</div>';
  }

  var _ls = c.leave_state;
  if (_ls && _ls.available) {
    var _lsTone = { inside_box: '#1b5e20', leave_up_no_retest: '#8a5200', leave_up_retest: '#6b7280',
      leave_down_no_retest: '#8a5200', leave_down_retest: '#6b7280', leave_forming: '#6b7280',
      leave_up_pullback_forming: '#8a5200', leave_down_pullback_forming: '#8a5200',
      leave_up_weak_retest: '#8a5200', leave_down_weak_retest: '#8a5200',
      leave_up_repeat: '#6b7280', leave_down_repeat: '#6b7280' };
    var _lsTag = { inside_box: '中枢震荡', leave_up_no_retest: '上离开·未回抽', leave_up_retest: '上离开·回过中枢',
      leave_down_no_retest: '下离开·未回抽', leave_down_retest: '下离开·回过中枢', leave_forming: '刚离开·不可判',
      leave_up_pullback_forming: '上离开·回抽没走完', leave_down_pullback_forming: '下离开·回抽没走完',
      leave_up_weak_retest: '上离开·类三买（弱）', leave_down_weak_retest: '下离开·类三卖（弱）',
      leave_up_repeat: '上离开·非首次穿出', leave_down_repeat: '下离开·非首次穿出' };
    var _lsBody;
    if (_ls.verdict === 'leave_forming') {
      _lsBody = '<div>回抽一笔都还没走完，这时候判「回抽没进中枢」等于恒真——不做结论，等回抽走出来再判。</div>';
    } else if (/^leave_(up|down)_pullback_forming$/.test(_ls.verdict)) {
      _lsBody = '<div>回抽只走了 ' + _ls.pullback_pens + ' 笔（原文要求一个次级别走势类型至少 3 笔，还差 ' + Math.max(0, 3 - (_ls.pullback_pens || 0)) + ' 笔），这段回抽还没走完；' +
        (_ls.retest_bars > 0 ? '虽然已经碰到箱沿 ' + _ls.retest_bars + ' 根，' : '') +
        '但现在说「回抽未进中枢」仍是恒真，不套三买/三卖。</div>';
    } else if (/weak_retest$/.test(_ls.verdict)) {
      _lsBody = '<div>回抽走了 ' + _ls.pullback_pens + ' 笔并进了中枢，但没破中枢' + (_ls.side === 'up' ? '最低点 DD' : '最高点 GG') +
        '（触及 ' + _ls.retest_bars + ' 根、收盘进 ' + _ls.retest_closes + ' 根）。按原文这是类三' + (_ls.side === 'up' ? '买' : '卖') + '，强度弱于标准三' + (_ls.side === 'up' ? '买' : '卖') + '，不能当标准三' + (_ls.side === 'up' ? '买' : '卖') + '用。</div>';
    } else if (/_repeat$/.test(_ls.verdict)) {
      _lsBody = '<div>箱后一共穿出边界 ' + _ls.breakout_n + ' 次（中间回过箱），原文第 29 课只认第一次突破后的回抽；' +
        '这个中枢已被反复进出，属中枢延伸/扩展，当下的这次穿出不再产生三' + (_ls.side === 'up' ? '买' : '卖') + '。</div>';
    } else if (/_no_retest$/.test(_ls.verdict)) {
      _lsBody = '<div>回抽确实没进中枢（触及 ' + _ls.retest_bars + ' 根、收盘进 ' + _ls.retest_closes + ' 根），按原文这是三' + (_ls.side === 'up' ? '买' : '卖') + '的前提；前提具备不等于成立，还要次级别确认。</div>';
    } else if (/_retest$/.test(_ls.verdict)) {
      _lsBody = '<div>回抽进过中枢（触及 ' + _ls.retest_bars + ' 根、收盘进 ' + _ls.retest_closes + ' 根），按原文属中枢延伸/震荡，不能拿来当三' + (_ls.side === 'up' ? '买' : '卖') + '前提。</div>';
    } else {
      _lsBody = '<div>价格还在中枢区间里，属中枢震荡，没有离开段可判。</div>';
    }
    h += '<div class="op-kv"><span>离开段状态</span><b style="color:' + (_lsTone[_ls.verdict] || '#374151') + '">' +
      (_lsTag[_ls.verdict] || _ls.verdict) + ' · ' + _ls.verdict_label + '</b></div>';
    h += '<div class="op-flow">' +
      '<div>中枢 ' + _ls.box_ZD + ' ~ ' + _ls.box_ZG + '（结束于 ' + _ls.box_end_date + '），箱后已走 ' + _ls.bars_after + ' 根、' + _ls.pens_after + ' 笔；现价 ' + _ls.last_close +
      (_ls.side === 'inside' ? '，仍在箱内。' : '，离开段极值 ' + (_ls.leave_extreme == null ? '—' : _ls.leave_extreme) + '，最深回到箱沿外侧 ' + (Math.abs(_ls.back_max_pct == null ? 0 : _ls.back_max_pct)).toFixed(1) + '%。') + '</div>' +
      _lsBody +
      '</div>';
  }

  var _skl = c.seg_key_lag;
  if (_skl && _skl.available && _skl.latest) {
    var _posZh = { above: '现价在其上方', below: '现价在其下方', inside: '现价仍在区间内' }[_skl.latest.pos_now] || _skl.latest.pos_now;
    var _skc = _skl.latest.pos_now === 'inside' ? '#1b5e20' : '#8a5200';
    h += '<div class="op-kv"><span>段中枢关键位时效</span><b style="color:' + _skc + '">' + String(_skl.latest.start_date).slice(0, 10) + '~' + String(_skl.latest.end_date).slice(0, 10) +
      ' · ZG 距现价 ' + _skl.latest.zg_gap_pct + '% · ZD 距现价 ' + _skl.latest.zd_gap_pct + '% · ' + _posZh + '</b></div>';
    h += '<div class="op-flow"><div>最后一座段中枢之后已走 ' + _skl.latest.bars_since + ' 根，现价 ' + _skl.last_close + '（' + String(_skl.last_date).slice(0, 10) + '）。' +
      '历史 ' + _skl.pivots_n + ' 座段中枢距现价的偏离中位数 ' + _skl.median_abs_gap + '%（不含最后一座 ' + (_skl.median_abs_gap_prev == null ? '—' : _skl.median_abs_gap_prev + '%') + '）。</div>' +
      '<div>其中 ' + _skl.beyond5_n + ' 座现价已跑到区间外且距最近边超 5%，' + _skl.pos_flip_n + ' 座的位置在形成结束时与现在发生了翻转。段中枢 ZG/ZD 只在自身有效期间成立，离开之后旧关键位不再等于当下的压力/支撑，拿它当买卖点基准会系统性偏。</div></div>';
  }

  if (d && d.__strictCompare) {
    var x = d.__strictCompare;
    var _box = function(title, q, on){
      return '<div style="flex:1 1 150px;min-width:140px;background:' + (on ? '#eef7ee' : '#fff8e1') + ';border-left:3px solid ' + (on ? '#2e7d32' : '#8a5200') + ';border-radius:4px;padding:6px 8px;line-height:1.65">' +
        '<b>' + esc(title) + '</b><br>中枢 <b>' + (q && q.pivots != null ? q.pivots : '—') + '</b> 座 · 趋势 <b>' + esc((q && q.trend) || '—') + '</b><br>候选 <b>' + (q && q.cands != null ? q.cands : '—') + '</b> 个 · 单位 ' + esc((q && q.basis) || '—') + '</div>';
    };
    h += '<div class="op-flow" style="margin-top:6px;background:#f7f9fc;border:1px solid #e3e8ef;border-radius:6px;padding:8px">' +
      '<div style="font-weight:700;color:#1f2937;margin-bottom:4px">严格中枢对照 · 并排差异</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
        _box('主口径（当前页）', x.base, false) +
        _box(x.ok ? '严格口径（另算）' : ((x.strict && x.strict.audit_only) ? '严格口径（审计，未切）' : '严格口径（未形成）'), x.strict, !!(x.strict && x.strict.strict_on)) +
      '</div>';
    if (x.ok) {
      var dp = (x.strict.pivots || 0) - (x.base.pivots || 0);
      var dc = (x.strict.cands || 0) - (x.base.cands || 0);
      h += '<div style="color:#5d4037;margin-top:5px">差异：中枢 ' + (x.base.pivots != null ? x.base.pivots : '—') + ' → ' +
        (x.strict.pivots != null ? x.strict.pivots : '—') + '（' + (dp >= 0 ? '+' : '') + dp + '）；候选 ' +
        (x.base.cands != null ? x.base.cands : '—') + ' → ' + (x.strict.cands != null ? x.strict.cands : '—') +
        '（' + (dc >= 0 ? '+' : '') + dc + '）；趋势 ' + esc(x.base.trend || '—') + ' → ' + esc(x.strict.trend || '—') +
        (x.matched != null ? '；重合 ' + x.matched + ' 座、严格独有 ' + (x.strict_only || 0) + '、近似独有 ' + (x.approx_only || 0) : '') +
        '。</div>' +
        '<div style="color:#8a6d3b;font-size:10px;margin-top:2px">本次只做对照，主口径没有切换；要长期用严格口径，请到设置页勾选「严格中枢」。</div>';
    } else {
      h += '<div style="color:#8a5200;margin-top:5px">严格口径未切换：' + esc(x.reason || '严格中枢未形成') +
        '。本次只做对照，主口径没有切换，结论未变。</div>';
    }
    h += '</div>';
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

function skillContractHtml(d) {
  var sc = d && d.skill_contract;
  if (!sc) return '';
  var modeZh = { original_definition: '原文定义', segment_proxy: '线段代理（本级别近似）',
    swing_proxy: '摆动/笔代理', kline_proxy: 'K线代理', indicator_proxy: '指标代理' }[sc.definition_mode] || sc.definition_mode;
  var labelZh = { strict_chanlun: '严格原文', structure_proxy: '结构代理', signal_proxy: '信号代理',
    indicator_proxy: '指标代理', untradable_unclear: '结构不清·不可交易' }[sc.strict_label] || sc.strict_label;
  var gateZh = { pass: '通过', partial: '部分', fail: '缺失', na: '不适用' };
  var gateCn = { level_gate: '级别门', structure_gate: '结构门', type_gate: '类型门', comparison_gate: '比较门',
    buy_sell_gate: '买卖点门', trigger_gate: '触发门', risk_gate: '风险门', downgrade_gate: '降级门' };
  var gcol = function (v) { return v === 'pass' ? '#1b5e20' : (v === 'partial' ? '#8a5200' : (v === 'fail' ? '#b3261e' : '#6b7078')); };
  var h = '<div class="op-sec"><div class="op-sec-h">Skill 口径契约 · 原文 / 代理分层</div>';
  h += '<div class="op-kv"><span>定义口径</span><b>' + esc(modeZh) + '</b></div>';
  h += '<div class="op-kv"><span>严格标签</span><b style="color:' + (sc.strict_label === 'strict_chanlun' ? '#1b5e20' : '#8a5200') + '">' + esc(labelZh) + '</b></div>';
  h += '<div class="op-kv"><span>结构分</span><b>' + esc(String(sc.structure_completeness)) + ' / 100 · ' + esc(sc.structure_completeness_label || '') + '</b></div>';
  h += '<div class="op-kv"><span>交易级别</span><b>' + esc(sc.trade_level || '—') + (sc.confirm_level ? ' · 确认 ' + esc(sc.confirm_level) : ' · 确认级别未接') + '</b></div>';
  h += '<div class="op-flow"><div>近似损失：' + esc(sc.approximation_loss || '—') + '</div></div>';
  var gs = sc.gates || {};
  h += '<div class="op-flow"><div>八门自检：</div><div style="display:block;line-height:1.8">' + Object.keys(gateCn).map(function (k) {
    return '<span style="display:inline-block;white-space:nowrap;margin:0 7px 2px 0;color:' + gcol(gs[k]) + '">' + gateCn[k] + '·' + (gateZh[gs[k]] || gs[k]) + '</span>';
  }).join(' ') + '</div></div>';
  h += '<div class="op-flow"><div style="color:#6b7078;font-size:10px">' + esc(sc.gate_note || '') + '；字段口径来自 chanlun-trading-system，不改变本引擎判定。</div></div>';
  return h + '</div>';
}

function rvOpExtrasHtml(d, kl, ctx, adv){
  var plan = ctx.plan, cands = ctx.cands || [];
  var nn = null;
  try { nn = niuniuCore(kl, (d && d.pens) || [], { window: bpWindowFor(d), pivots: (d && d.pivots) || [] }); } catch (e) { nn = null; }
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
    if (db.board_note) h += '<div style="color:#8a5200">' + esc(db.board_note) + '</div>';
    /* v1.60.345 持有周期：按连板高度分档，越拿期望越低 */
    if (db.holdPlan) h += '<div style="display:block"><b>持有周期：</b>' + esc(db.holdPlan) + '</div>';
    if (db.hold_note) h += '<div style="display:block;font-size:11px;color:#6b7078">' + esc(db.hold_note) + '</div>';
    h += '</div>';
  } else {
    h += '<div class="op-kv"><span>游资</span><b>不适用</b></div>';
    h += '<div class="op-flow"><div>' + esc((db && db.hint) || "无短线数据，打板/低吸不参与。") + '</div></div>';
  }
  h += '</div>';

  h += niuniuCardHtml(nn);
  h += caliberCardHtml(d, { level: ctx.level, code: ctx.code });
  h += skillContractHtml(d);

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
  /* v1.60.421 卖侧镜像：二卖与三卖重合（原文唯一重合情形，力度最强，按三卖处理） */
  if (nn.sell && nn.sell.overlap && nn.sell.overlap.hit) {
    h += '<div class="op-kv"><span>卖点重合</span><b style="color:#0b6b38">二卖+三卖重合 · 重合不提档（实测 0/130 例）（' +
      nn.sell.overlap.age + ' 根前' + (isFinite(nn.sell.overlap.price) ? ' · ' + Number(nn.sell.overlap.price).toFixed(2) : '') + '）</b></div>';
  }
  /* v1.60.422 卖点族＝买点族的镜像（价格取反、高↔低互换），口径与买侧一一对称；
     旧手写通达信卖组只作对照，不参与结论，这里如实标注一句，避免用户以为卖点被“藏”了。 */
  h += '<div class="op-line" style="font-size:10px;color:#6b7078">卖点族口径：买点族镜像（原文「卖点与买点完全对称」，价格取反→高↔低互换）；' +
    '旧手写通达信卖组（三卖A–E/类二卖）索引差一位、实测几乎不出信号，仅作对照不进结论' +
    (nn.sell && nn.sell.legacyCount ? '（本轮对照命中 ' + (nn.sell.legacyCount.one + nn.sell.legacyCount.two + nn.sell.legacyCount.three + nn.sell.legacyCount.class2) + ' 处）' : '') +
    '</div>';
  /* v1.60.428 背驰性质（原文趋势背驰 / 盘整背驰）：底背给一买侧性质，顶背给一卖侧性质 */
  if (nn.macd.divKind || nn.macd.divKindTop) {
    var dk = nn.macd.divKind || {}, dkT = nn.macd.divKindTop || {};
    var kindCol = function (o) { return o.kind === 'trend' ? '#0b6b38' : (o.kind === 'consolidation' ? '#1a56a0' : '#6b7078'); };
    h += '<div class="op-kv"><span>背驰性质</span><b>底 <span style="color:' + kindCol(dk) + '">' + esc(dk.text || '未识别') + '</span>' +
      ' ｜ 顶 <span style="color:' + kindCol(dkT) + '">' + esc(dkT.text || '未识别') + '</span></b></div>';
    h += '<div class="op-line" style="font-size:10px;color:#6b7078">判据：从背驰点往前数「走完的中枢」——趋势背驰要求相邻中枢同向且不重叠（底背＝逐级下移、顶背＝逐级上移，至少 2 个）；只有 1 个中枢或相邻中枢重叠／方向不一致＝盘整背驰（震荡里背离，弱一档）；一个走完的中枢都没有＝笔内背驰（本级别中枢不足 2 座，无本级别支撑，只当短线提示；行上会写明上一级别有几座可复核）</div>';
    /* v1.60.450：级别门禁的证据摊开——本页到底有几座升级枢/次级别枢，判性质时有没有被跨级别截断 */
    var gateOne = function (o, tag) {
      var g = o && o.gate;
      if (!g) return tag + '：无中枢可数';
      return tag + '：已走完 ' + g.piv_all + ' 座（已确认 ' + g.piv_conf + ' = 本级 ' + g.base + ' ｜ 次级别 ' + g.sub + ' ｜ 升级 ' + g.upgraded + '）'
        + (g.lv_stop ? '，<b>因跨级别断链</b>' : '，未跨级别')
        + (g.sub > 0 ? '，其中 ' + g.sub + ' 座'
          + (g.sub_seg === g.sub ? '段级' : (g.sub_seg > 0 ? '段级 ' + g.sub_seg + ' 座 + 笔级 ' + (g.sub - g.sub_seg) + ' 座' : ''))
          + '次级别枢<b>不作同级别证据</b>' : '');
    };
    h += '<div class="op-line" style="font-size:10px;color:#8a4b08">级别门禁：' + gateOne(dk, '底链') + '；' + gateOne(dkT, '顶链')
      + '。升级枢（9 段延伸 / 递归合成）区间本来就宽，不拿它和本级枢比区间高低</div>';
    /* v1.60.440：性质是结论，链是证据。以前只有一句「前 8 个不重叠中枢」，用户没法知道是哪 8 个；
       这里把 divKindOf 实际用过的那几座逐座摊开（区间 · 级别 · 确认状态 · 起止日期），自己就能复算。 */
    var evChain = function (o) {
      var u = (o && o.used) || [];
      if (!u.length) return '';
      var lvTxt = function (v, cnt, seg) {
        var base = v <= -1 ? '次级别' : (v === 0 ? '本级' : '+' + v + ' 级');
        if (v <= -1 && cnt) base += '（' + cnt + (seg ? ' 段' : ' 笔') + '）';
        return base;
      };
      var show = u.slice(-4), more = u.length - show.length;
      var out = '';
      if (more > 0) out += '…另 ' + more + ' 座 → ';
      out += show.map(function (p) {
        return (isFinite(p.zd) && isFinite(p.zg) ? '[' + p.zd.toFixed(2) + ',' + p.zg.toFixed(2) + ']' : '[—]')
          + '（' + lvTxt(p.lv, p.cnt, p.seg) + '·' + (p.live ? '仍在延伸' : (p.conf ? '已确认' : '未确认')) + '）';
      }).join(' → ');
      return '共 ' + u.length + ' 座：' + out;
    };
    var evB = evChain(dk), evT = evChain(dkT);
    if (evB || evT) {
      h += '<div class="op-kv" style="align-items:flex-start"><span>判据用到的中枢</span><b style="font-weight:400;font-size:11px;line-height:1.7">'
        + (evB ? '底 ' + esc(evB) : '底 未识别') + '<br>' + (evT ? '顶 ' + esc(evT) : '顶 未识别') + '</b></div>';
      h += '<div class="op-line" style="font-size:10px;color:#6b7078">口径：只列真正进过证据链的中枢（未确认的末中枢已被排除）；趋势链按「逐级同向 + 不重叠 + 同级别」一路往前，盘整只用最后一座。级别标「次级别」的是 <b>3–8 笔的笔中枢</b>；段口径中枢由线段构成（最少 3 段），一律算本级、不标次级别。卡面括号里的「N 笔 / N 段」就是它的构成单位数。</div>';
    }
  }
  /* v1.60.437 中枢升级（上一级别中枢）：把区间与合成来源摆到卡上——v1.60.435/436 只在文案里报座数，
     用户看不到「哪些中枢合成了哪一段区间」，等于有判据没证据。 */
  if (nn.upper || nn.upper2 || nn.pivotsUsed !== undefined) {
    var u1 = nn.upper || [], u2 = nn.upper2 || [];
    /* v1.60.438：不再只报「最后一座」，逐座展开最近 3 座（区间 · 来源座数 · 来源级别 · 起止日期），
       并把「来源级别」摆出来——它是本轮判据的一部分（合成来源必须同级别，混级即不成中枢）。 */
    var uOne = function (z, lv) {
      var zd = Number(z.ZD), zg = Number(z.ZG);
      var dd = Number(z.DD), gg = Number(z.GG);
      var s = '[' + (isFinite(zd) ? zd.toFixed(2) : '—') + ',' + (isFinite(zg) ? zg.toFixed(2) : '—') + ']';
      if (lv >= 2 && isFinite(dd) && isFinite(gg)) s += '（波动 ' + dd.toFixed(2) + '~' + gg.toFixed(2) + '）';
      if (z.src_n) s += ' · 由 ' + z.src_n + ' 座合成';
      if (z.src_levels && z.src_levels.length) s += ' · 来源级别 ' + z.src_levels.join('/');
      if (z.start_date && z.end_date) s += ' · ' + String(z.start_date).slice(0, 10) + '~' + String(z.end_date).slice(0, 10);
      if (z.tail_live) s += ' · 仍在延伸未确认';
      return s;
    };
    var uList = function (list, lv, color) {
      var show = list.slice(-3), more = list.length - show.length;
      var out = '';
      show.forEach(function (z, ix) {
        out += '<div class="op-line" style="font-size:11px;color:' + color + '">' + (list.length > 3 ? '' : '') +
          '· ' + (lv >= 2 ? '+2' : '+1') + ' 级 第 ' + (list.length - show.length + ix + 1) + ' 座 ' + esc(uOne(z, lv)) + '</div>';
      });
      if (more > 0) out += '<div class="op-line" style="font-size:10px;color:#6b7078">另有 ' + more + ' 座更早的 +' + lv + ' 级中枢未列出</div>';
      return out;
    };
    var uTxt;
    if (u2.length) uTxt = '<b style="color:#8e0000">+2 级 ' + u2.length + ' 座</b>（波动区间合成） ｜ +1 级 ' + u1.length + ' 座';
    else if (u1.length) uTxt = '<b>+1 级 ' + u1.length + ' 座</b> ｜ +2 级 0 座（+1 级不足 3 座，合不上去）';
    else uTxt = '+1 级 0 座 ｜ +2 级 0 座（连续三座本级别中枢区间无重叠，构不出上一级别中枢）';
    h += '<div class="op-kv"><span>中枢升级</span><b>' + uTxt + '</b></div>';
    if (u2.length) h += uList(u2, 2, '#8e0000');
    if (u1.length) h += uList(u1, 1, '#333');
    h += '<div class="op-line" style="font-size:10px;color:#6b7078">口径：连续三座「同级别」中枢区间有重叠 → 合成一座上一级别中枢（第 33 课中枢延伸升级），区间取交集；<b>来源级别必须一致</b>（延伸已升级的 +1 级中枢不能当本级别用，混级即不成中枢）；+2 级再往上合成时必须用波动区间 [DD,GG]——一层合并后相邻 +1 级中枢的 [ZD,ZG] 必然互不重叠，用 [ZD,ZG] 递归会恒为 0。只做标注，不改笔/段划分，也不改买卖点与仓位。</div>';
  }
  h += '<div class="op-kv"><span>背驰(MACD)</span><b>底背 ' +
    (nn.macd.bottomDivAge < 9000 ? nn.macd.bottomDivAge + ' 根前' : '—') + ' ｜ 顶背 ' +
    (nn.macd.topDivAge < 9000 ? nn.macd.topDivAge + ' 根前' : '—') + '</b></div>';
  /* v1.60.424：口径说明——背驰落点＝该段极值 K 线（与一买/一卖 divAge 同源），
     旧的金叉/死叉计时只作对照，避免同一张卡上「一卖 6 根前」与「顶背 3 根前」打架。 */
  if (nn.macd.bottomDivAgeGold !== undefined && (nn.macd.bottomDivAgeGold !== nn.macd.bottomDivAge || nn.macd.topDivAgeGold !== nn.macd.topDivAge)) {
    h += '<div class="op-line" style="font-size:10px;color:#6b7078">背驰计时：按「该段极值 K 线」计（与一买/一卖同一根）；' +
      '若按金叉/死叉计，底背 ' + (nn.macd.bottomDivAgeGold < 9000 ? nn.macd.bottomDivAgeGold + ' 根前' : '—') +
      '、顶背 ' + (nn.macd.topDivAgeGold < 9000 ? nn.macd.topDivAgeGold + ' 根前' : '—') + '（仅对照）</div>';
  }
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
    /* v1.60.423：背驰落点口径写清，避免用户以为「底背 N 根前」是金叉那根 */
    '背驰落点记在<b>该段极值 K 线</b>上（底背=本段最低价那根、顶背=本段最高价那根），不是金叉/死叉那根；' +
    '不吸收任何未来函数（不用「回看前值」「引用未来周期」「跳到下一根」这类写法）；获利筹码按成交量加权近似，不是通达信逐笔筹码的原值。</div>';
  h += '</div>';
  return h;
}

/* v1.60.623：卡片内「简略 / 详细」开关（浮在 h2 右侧）。
   由 CORE.applyCards() 在渲染后同步高亮，不依赖生成时知道当前模式。 */
function CORE_SEG_HTML(){
  return '<span class="ccx-seg" style="float:right;margin:0 0 0 6px">' +
    '<i data-ccx-mode="brief" class="on">简略</i><i data-ccx-mode="full">详细</i></span>';
}

function rvOpConclusionCardHtml(d, kl, lvName, extra){  var ctx = rvCtxFromAnalysis(d, kl, lvName);
  if (!ctx) {
    return '<div class="card op-card" id="opConclusionCard"><h2>操作建议</h2>'
      + '<div class="op-kicker">操作结论</div>'
      + '<div class="op-stance" style="color:#6b7078">暂不生成</div>'
      + '<div class="op-line">该级别没有有效中枢（笔/段不足），点位不可执行；先看下方详细分析，等结构成形。</div>'
      + '<div class="op-jump"><a href="#detailAnalysis">查看详细分析 ↓</a></div></div>';
  }
  var adv = rvAdviseFromStruct(ctx.plan, ctx);
  if (!adv) return '<div class="card op-card" id="opConclusionCard"><h2>操作建议</h2><div class="op-stance" style="color:#6b7078">暂不生成</div></div>';
  var st = rvOpStance(adv, ctx);
  var plan = ctx.plan;
  var price = (ctx.price !== null && ctx.price !== undefined && isFinite(Number(ctx.price))) ? Number(ctx.price).toFixed(2) : "—";
  var tp = Number(adv.tp1).toFixed(2) + (adv.tp2 ? " → " + Number(adv.tp2).toFixed(2) : "");
  var trend = String((ctx.struct && (ctx.struct.effective_trend || ctx.struct.trend)) || "—");
  if (plan.pivotFallback === "seg_stale_pen" && isFinite(plan.boxZG)) {
    trend = trend.replace(/ZG\s*=\s*[\d.]+/g, "中枢上沿 " + Number(plan.boxZG).toFixed(4))
      + "（点位口径按最近笔中枢）";
  }
  /* v1.60.623：操作建议卡内部也分「简略 / 详细」。
     简略 = 结论词 + 一句 + 结构级别/证据 + 六宫格（照着就能下单的那几个数），
     详细 = 原来整张卡（均线自证 / 原文补全 / 路线 / T+0 / 公式共振 / 口径自检 一行不删）。
     做法与 622 一致：给要保留的块挂 .ccx-keep，靠一条 CSS 隐藏其余直接子节点，
     不包层、不搬节点，卡片内部父子关系与原来完全一致。 */
  var _ck = "op:" + ((d && d.meta && d.meta.code) ? String(d.meta.code) : "") + ":" + (lvName || "");
  var h = '<div class="card op-card ccx ccx-brief" id="opConclusionCard" data-ccx="1" data-ccxk="' + esc(_ck) + '">' +
    '<h2>操作建议' + (lvName ? '（' + esc(lvName) + '）' : '') + CORE_SEG_HTML() + '</h2>';
  h += '<div class="op-kicker">操作结论</div>';
  h += '<div class="op-stance ccx-keep" style="color:' + st.color + '">' + esc(st.key) + '</div>';
  h += '<div class="op-line ccx-keep">' + esc(st.line) + '</div>';
  /* v1.60.317 结构与证据：结构级别（周期≠级别）/ 证据等级 / 走势完成 / 数据跨度 */
  try {
    var _se = d.struct_evidence || {}, _sl = d.structure_level || {}, _td = d.trend_done || {}, _di = d.data_integrity || {};
    if (_se.grade || _sl.structural || _td.label) {
      h += '<div class="op-line ccx-keep" style="font-size:10.5px;color:#3c4043">结构级别 <b>' + esc(_sl.structural || '—') +
        '</b> ｜ 证据 <b>' + esc(_se.grade || '—') + '</b>：' + esc(_se.label || '—') +
        ' ｜ 走势' + esc(_td.label || '判不出') + '</div>';
      h += '<div class="op-line" style="font-size:9.5px;color:#8a6d3b">图表周期 ≠ 结构级别：' +
        esc((_sl.chart_period || (meta && meta.level) || '本图') + '只是观察窗口，级别由中枢递归自证') + '</div>';
      if (_se.grade === 'C' || _se.grade === 'D') {
        h += '<div class="op-line ccx-keep" style="font-size:10.5px;color:#8a5200">证据等级 ' + esc(_se.grade) + ' 的仓位限制：' + esc(_se.position_limit || '') + '</div>';
      }
    }
    var _zf = rvZeroPullOf(d, kl);
    if (_zf) {
      h += '<div class="op-line" style="font-size:10px;color:' + (_zf.usable ? '#3c4043' : '#8a5200') + '">级别适配（讲义 §6）：回抽度 <b>' +
        _zf.ratio + '</b>（' + esc(_zf.state) + '，最新中枢窗口 ' + _zf.bars + ' 根）' +
        (_zf.usable ? '' : '　本级越过零轴太多（>0.65），按讲义不适合用它分析，建议换相邻级别') + '</div>';
    }
    /* v1.60.321 均线系统（原文第11-15课）：飞吻/唇吻/湿吻 + 男上位/女上位 + 排列 */
    var _msy = d.ma_system || {};
    if (_msy.available && _msy.kiss) {
      var _kc = _msy.kiss === '飞吻' ? UP_C : (_msy.kiss === '唇吻' ? '#8a5200' : '#8a6d3b');
      h += '<div class="op-line" style="font-size:10px;color:' + _kc + '">均线系统：<b>' + esc(_msy.kiss) + '</b>（' +
        esc(_msy.ref && _msy.ref.gap_pct != null ? (Math.abs(_msy.ref.gap_pct)).toFixed(2) + '% ' + (_msy.ref.gap_pct <= 0 ? '已相交' : '未相交') : _msy.basis) +
        '）· ' + esc(_msy.arrange) + ' · ' + esc(_msy.pos_txt) + '</div>';
      h += '<div class="op-line" style="font-size:9.5px;color:#6b7078">' + esc(_msy.note) + '　' + esc(_msy.why || '') + '</div>';
      /* v1.60.322 均线自证：本标的逐根状态的吻后表现（只用当根收盘入场，不含未来数据） */
      var _mks = d.ma_kiss_stats || {};
      if (_mks.available && _mks.rows && _mks.rows.length) {
        h += '<div class="op-line" style="font-size:9.5px;color:#6b7078">均线自证（本标的逐根）：' +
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
        h += '<div class="op-line" style="font-size:9.5px;color:#6b7078">均线买卖（原著第二节）：' +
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
          h += '<div class="op-line" style="font-size:9.5px;color:#6b7078">原文补全（v1.60.326）：' + _s6.join(' ｜ ') +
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
          h += '<div class="op-line" style="font-size:9.5px;color:#6b7078">教材补全（v1.60.327/328）：' + _s7.join(' ｜ ') +
            (_rt7.basis ? '　<span style="color:#6d4c41">反转式口径=' + esc(_rt7.basis) + '</span>' : '') + '</div>';
        }
        if (_ps7.advice) {
          h += '<div class="op-line" style="font-size:9.5px;color:#6b7078">中枢状态策略（S30 · 图解 p.72）：' +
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
      h += '<div class="op-line" style="font-size:9.5px;color:#6b7078">数据：' + _di.rows + ' 根（' + esc((_di.first_date || '—') + ' → ' + (_di.last_date || '—')) +
        '），四价' + (_di.clean ? '自洽' : '异常 ' + _di.bad_rows + ' 根，结论不作数') + '</div>';
    }
  } catch (e) { console.warn('evidence line', e); }
  h += '<div class="op-grid ccx-keep">';
  h += '<div><span>方向 / 打法</span><b>' + esc(adv.style) + '</b></div>';
  h += '<div><span>现价</span><b>' + price + (ctx.priceSrc ? '<span style="display:inline;font-size:9px;color:#6b7078">（' + esc(ctx.priceSrc) + '）</span>' : '') + '</b></div>';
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
        _rTxt = '<span style="display:inline;font-size:9px;color:#8a5200">　R 不适用（止损距买价仅 ' + _risk.toFixed(2) + '%，风险过近）</span>';
      } else {
        _rTxt = '<span style="display:inline;font-size:9px;color:' + (_R >= 2.0 ? '#2e7d32' : '#8a5200') + '">　R ' +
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
  try { nnTop = niuniuCore(kl, (d && d.pens) || [], { window: bpWindowFor(d), pivots: (d && d.pivots) || [] }); } catch (e) { nnTop = null; }
  var nnLine = niuniuTopLine(nnTop);
  if (nnLine) h += '<div class="op-extra">' + esc(nnLine) + '</div>';
  h += rvOpExtrasHtml(d, kl, ctx, adv);
  /* v1.60.644：信号自证——简略态一行、详细态逐类明细，口径都在卡面写明 */
  h += execBtBriefHtml(d);
  h += execBtDetailHtml(d);
  h += '<div class="op-meta">结构：' + esc(trend) + ' ｜ 锚定：' + esc(plan.pivotSrc || plan.box || "本级别中枢") + '</div>';
  h += '<div class="op-jump"><a href="#detailAnalysis">详细推导见下方「详细分析」↓</a></div>';
  h += '</div>';
  return h;
}

/* v1.60.644 信号自证：把这套信号在本票历史上「真能挣多少」摆到卡面。
   口径：T+3 入场（分型确认后第一个可成交收盘）、扣 A 股双边 0.10%、与「本票任意日期入场」基准比。
   lag0 是笔极值点入场——那个价不可成交，只能当对照，不能当收益看（真实数据实测缩水一半以上）。 */
function execBtBriefHtml(d){
  var e = d && d.exec_bt;
  if (!e || !e.available) {
    if (e && e.reason === 'no_signal') {
      return '<div class="op-line ccx-keep" style="font-size:9.5px;color:#6b7078">信号自证：本票没有已完成的历史信号（n=0），不给胜率——样本为空不等于信号不准。</div>';
    }
    return '';
  }
  /* v1.60.645：先报「有效信号」（可比背驰），再报被剔除的噪声条数。
     全体平均会把有效样本和噪声混在一起（真实 40 只 206 条：可比命中 69.8%、不可比 46.9%）。 */
  var q = e.quality || null;
  /* v1.60.646：主口径改成 T+0（确认那根收盘进），把「拖三天进」作对照一起报。
     真实 40 只 157 条：lag0 净 3.83%/命中 89.2% → lag3 1.82%/71.3%，差的是入场时点不是信号。 */
  if (q && q.effective && (q.effective.lag0_h5 || q.effective.lag3_h5)) {
    var ef = q.effective.lag0_h5 || q.effective.lag3_h5, nz = q.noise && q.noise.lag3_h5;
    var efLag = q.effective.lag0_h5 ? 0 : 3;
    var e3 = q.effective.lag3_h5;
    var col2 = ef.exc_pct > 0 ? '#2e7d32' : '#8a5200';
    var t2 = (q.effective_n >= 10)
      ? '有效信号 ' + q.effective_n + ' 次 → 5 日净 <b style="color:' + col2 + '">' + Number(ef.net_pct).toFixed(2) + '%</b>' +
        '（超额 ' + (ef.exc_pct > 0 ? '+' : '') + Number(ef.exc_pct).toFixed(2) + '%、命中 ' + Number(ef.hit_pct).toFixed(1) + '%）'
      : '有效信号仅 ' + q.effective_n + ' 次（<10，不判）';
    var t3 = (efLag === 0 && e3 && e3.net_pct != null)
      ? '　拖三天进 → ' + Number(e3.net_pct).toFixed(2) + '%（命中 ' + Number(e3.hit_pct).toFixed(1) + '%）' : '';
    var t4 = nz ? '　已剔噪 ' + q.noise_n + ' 次（不可比，命中 ' + Number(nz.hit_pct).toFixed(1) + '%）' : '';
    /* v1.60.647：卖出端一句话——同一条信号「拿住」能到多少、要占用多少天。
       有效信号 <10 条不报：小样本的拿住档会算出 −1.2% 这种没有意义的值（工商银行 3 条就是这样）。 */
    var t5 = (q.exit && q.exit.trail && efLag === 0 && q.effective_n >= 10)
      ? '　拿住 → ' + Number(q.exit.trail.net_pct).toFixed(2) + '%（均持 ' + Math.round(Number(q.exit.trail.hold_days)) + ' 天）' : '';
    return '<div class="op-line ccx-keep" id="execBtBrief" style="font-size:9.5px;color:#3c4043">信号自证（' + (efLag === 0 ? 'T+0 确认那根收盘进' : 'T+3 入场') + ' · 扣费 0.10%）：' + t2 + t3 + t5 + t4 + '</div>';
  }
  var ds = (e.dirs || []).filter(function(x){ return x.main_h5 || x.lag0_h5 || x.lag3_h5; });
  if (!ds.length) return '';
  var big = ds.filter(function(x){ return x.n >= 10; });
  if (!big.length) {
    return '<div class="op-line ccx-keep" style="font-size:9.5px;color:#6b7078">信号自证：本票历史信号 ' + (e.signals_n || 0) +
      ' 条，分方向都不到 10 条（' + ds.map(function(x){ return x.dir + ' ' + x.n; }).join(' / ') +
      '），只披露不下判决。</div>';
  }
  var line = big.map(function(x){
    var c = x.main_h5 || x.lag0_h5 || x.lag3_h5;
    var col = c.exc_pct > 0 ? '#2e7d32' : '#8a5200';
    return x.dir + ' ' + x.n + ' 次 → 5 日净 <b style="color:' + col + '">' + Number(c.net_pct).toFixed(2) + '%</b>' +
      '（比随意入场 ' + (c.exc_pct > 0 ? '+' : '') + Number(c.exc_pct).toFixed(2) + '%）';
  }).join(' ｜ ');
  var small = ds.filter(function(x){ return x.n < 10; });
  var tail = small.length ? '　另：' + small.map(function(x){ return x.dir + ' ' + x.n + ' 次'; }).join(' / ') + '（<10，不判）' : '';
  return '<div class="op-line ccx-keep" id="execBtBrief" style="font-size:9.5px;color:#3c4043">信号自证（T+0 确认那根收盘进 · 扣费 0.10%）：' + line + tail + '</div>';
}

function execBtDetailHtml(d){
  var e = d && d.exec_bt;
  if (!e || !e.available) return '';
  var h = '';
  var rows = (e.groups || []).filter(function(g){ return !g.sample_short; }).slice(0, 6);
  if (!rows.length) {
    if ((e.groups || []).length) {
      h += '<div class="op-line" style="font-size:9px;color:#6b7078">信号自证明细：各类信号样本都 &lt;5 条，不列表（小样本胜率没有意义）。</div>';
    }
  } else {
  h += '<div class="op-line" id="execBtDetail" style="font-size:9px;color:#6b7078;line-height:1.65">信号自证明细（' + esc(e.rule || '') +
    '）：' + rows.map(function(g){
      var a = g['lag0_h5'] || {}, b = g['lag3_h5'] || {};
      var f1 = function(v){ return v == null ? '—' : Number(v).toFixed(1); };
      var f2 = function(v){ return v == null ? '—' : Number(v).toFixed(2); };
      return esc(g.kind) + '(n' + g.n + ') 当天进 ' + f2(a.net_pct) + '%' +
        ' → 拖三天进 ' + f2(b.net_pct) + '%' +
        (b.exc_pct == null ? '' : '（超额 ' + (b.exc_pct > 0 ? '+' : '') + f2(b.exc_pct) + '%）') +
        ' 命中 ' + f1(b.hit_pct) + '%';
    }).join(' ｜ ') + '</div>';
  }
  /* v1.60.645 质量分层：可比/不可比、强/中/弱 分开给，并给出「有效集」判决 */
  var q = e.quality;
  if (q && (q.buckets || []).length) {
    var f1b = function(v){ return v == null ? '—' : Number(v).toFixed(1); };
    var f2b = function(v){ return v == null ? '—' : Number(v).toFixed(2); };
    h += '<div class="op-line" style="font-size:9px;color:#3c4043;line-height:1.65;margin-top:3px">' +
      '<b>按信号质量分层</b>（' + esc(q.rule || '') + '）：' +
      q.buckets.map(function(b){
        var a = b['lag3_h5'] || {};
        var cc = b.key === '不可比' ? '#8a5200' : (a.exc_pct > 0 ? '#2e7d32' : '#8a5200');
        return esc(b.key) + '(n' + b.n + ') 净 <b style="color:' + cc + '">' + f2b(a.net_pct) + '%</b> 命中 ' + f1b(a.hit_pct) + '%';
      }).join(' ｜ ') + '</div>';
    h += '<div class="op-line" style="font-size:9px;color:' + (q.effective_n >= 10 ? '#2e7d32' : '#6b7078') +
      ';line-height:1.6">' + esc(q.effective_verdict || '') + '；' + esc(q.noise_note || '') + '</div>';
    if (q.basis) h += '<div class="op-line" style="font-size:9px;color:#6b7078">依据：' + esc(q.basis) + '</div>';
  }
  /* v1.60.646 入场时机：同一批有效信号只改「第几根 K 进」，收益衰减一目了然 */
  var en = q && q.entry;
  if (en && (en.curve || []).length) {
    var f2c = function(v){ return v == null ? '—' : Number(v).toFixed(2); };
    var f1c = function(v){ return v == null ? '—' : Number(v).toFixed(1); };
    h += '<div class="op-line" style="font-size:9px;color:#3c4043;line-height:1.65;margin-top:3px">' +
      '<b>入场时机</b>（' + esc(en.rule || '') + '）：' +
      en.curve.map(function(c){
        var cc = c.lag === 0 ? '#2e7d32' : (c.exc_pct > 0 ? '#3c4043' : '#8a5200');
        return 'T+' + c.lag + ' <b style="color:' + cc + '">' + f2c(c.net_pct) + '%</b>/命中' + f1c(c.hit_pct) + '%';
      }).join(' ｜ ') + '</div>';
    h += '<div class="op-line" style="font-size:9px;color:' + ((en.decay && en.decay.net > 0.3) ? '#b00000' : '#6b7078') +
      ';line-height:1.6">' + esc(en.verdict || '') + '</div>';
    if (en.basis) h += '<div class="op-line" style="font-size:9px;color:#6b7078">依据：' + esc(en.basis) + '</div>';
  }
  /* v1.60.647 该拿多久：入场已定 T+0，只换卖出规则。真实 40 只 143 条公共子集：
     持 1/3/5/10/20 日单笔 1.49/3.05/4.01/5.27/6.39%（日均反向），ATR 跟踪 3× 6.19%；
     结构止损 + R 目标位全部不如「什么都不做持 5 日」——这是被数据否掉的做法，必须写出来。 */
  var ex = q && q.exit;
  if (ex && (ex.holds || []).length) {
    var f2d = function(v){ return v == null ? '—' : Number(v).toFixed(2); };
    var f1d = function(v){ return v == null ? '—' : Number(v).toFixed(1); };
    h += '<div class="op-line" id="execBtExit" style="font-size:9px;color:#3c4043;line-height:1.65;margin-top:3px">' +
      '<b>该拿多久</b>（' + esc(ex.rule || '') + '）：' +
      ex.holds.map(function(x){
        var cc = x.d === 5 ? '#2e7d32' : (x.day_pct >= 0.7 ? '#3c4043' : '#8a5200');
        return '持' + x.d + '日 <b style="color:' + cc + '">' + f2d(x.net_pct) + '%</b>/命中' + f1d(x.hit_pct) + '%';
      }).join(' ｜ ') +
      (ex.trail ? ' ｜ 拿住 <b style="color:#0b5394">' + f2d(ex.trail.net_pct) + '%</b>/命中' + f1d(ex.trail.hit_pct) +
        '%/均持' + Math.round(Number(ex.trail.hold_days)) + '天' : '') +
      (ex.split ? ' ｜ 分批 <b style="color:#6a1b9a">' + f2d(ex.split.net_pct) + '%</b>/命中' + f1d(ex.split.hit_pct) +
        '%/均持' + Math.round(Number(ex.split.hold_days)) + '天' : '') + '</div>';
    h += '<div class="op-line" style="font-size:9px;color:' +
      ((ex.trail && ex.holds.filter(function(x){ return x.d === 5; })[0] && ex.trail.net_pct - ex.holds.filter(function(x){ return x.d === 5; })[0].net_pct > 1) ? '#0b5394' : '#6b7078') +
      ';line-height:1.6">' + esc(ex.verdict || '') + '</div>';
    if (ex.split) h += '<div class="op-line" style="font-size:9px;color:#6a1b9a;line-height:1.6">分批（半仓 5 日 + 半仓拿住）：单笔 <b>' +
      f2d(ex.split.net_pct) + '%</b>、日均 ' + f2d(ex.split.day_pct) + '%、均持 ' + Math.round(Number(ex.split.hold_days)) +
      ' 天——正好落在两档中间，是折中不是增强（147 条实测：两档加权而已，别当第三档本事）</div>';
    if (ex.basis) h += '<div class="op-line" style="font-size:9px;color:#6b7078">依据：' + esc(ex.basis) + '</div>';
  }
  if (e.note) h += '<div class="op-line" style="font-size:9px;color:#6b7078">' + esc(e.note) + '</div>';
  return h;
}

function rvRecChainHtml(rc){
  var h = '<h2>递归级别链 · 缠析口径</h2>';
  if (!rc || !rc.levels || !rc.levels.length) {
    return h + '<div style="font-size:11px;color:#6b7078">本级别段数不足 3 段，无法上推：递归链以「次级别走势」为单位，至少 3 段才成链。</div>';
  }
  h += '<div style="font-size:9.5px;color:#6b7078;line-height:1.6">' + esc(rc.method || '') + '</div>';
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
      '<span style="color:#6b7078;font-size:10px"> ｜ ' + esc(L.unit) + ' ' + L.unit_n + ' ｜ 中枢 ' + L.pivot_n + ' 座' +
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
    h += '<div style="font-size:9.5px;color:#6b7078;line-height:1.55">末段 ' + esc(L.last_unit_end || '—') +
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
  h += '<div style="font-size:9.5px;color:#6b7078;line-height:1.55;margin-top:5px">' + esc(rc.note || '') + '</div>';
  return h;
}

function rvAdviseSetHtml(d, kl, lvName, tag, headLabel){
  var ctx = rvCtxFromAnalysis(d, kl, lvName);
  var hd = headLabel || "操作建议";
  if (!ctx) return '<div class="card"><h2>' + hd + (tag ? '（' + esc(tag) + '）' : '') + '</h2>' +
                   '<div style="font-size:11px;color:#6b7078">该级别无有效中枢，无法生成操作建议。</div></div>';
  var adv = rvAdviseFromStruct(ctx.plan, ctx);
  var t0 = rvT0FromPlan(ctx, ctx.price);
  /* v1.60.623：复盘/选股页的这三张也是「分析结论·操作建议」，同样卡内简略/详细 */
  var _ck = 'adv:' + ((d && d.meta && d.meta.code) ? String(d.meta.code) : "") + ':' + (lvName || '');
  var h = '';
  h += '<div class="card ccx ccx-brief" data-ccx="1" data-ccxk="' + _ck + ':struct"><h2>' + hd + (tag ? '（' + esc(tag) + '）' : '') + ' · 缠论结构' + CORE_SEG_HTML() + '</h2>' + rvAdviseBlockHtml(adv, hd) + '</div>';
  /* v1.60.629 末根口径（引擎 last_bar_audit 双报）：告诉用户这条结论是否依赖最后一根未收盘K线 */
  h += rvLastBarHtml(d && d.last_bar_audit, lvName);
  h += '<div class="card">' + rvMultHtml(adv && adv.mult) + '</div>';
  h += '<div class="card">' + rvRecChainHtml(d && d.rec_chain) + '</div>';
  h += '<div class="card ccx ccx-brief" data-ccx="1" data-ccxk="' + _ck + ':t0"><h2>T+0 做T建议' + (lvName ? '（' + esc(lvName) + ' 级别中枢）' : '') + CORE_SEG_HTML() + '</h2>' +
       rvT0Html(t0, "", ctx.price, ctx.priceSrc) + '</div>';
  return h;
}

/* v1.60.629 末根口径卡：把「含末根 / 去末根」两套判定并排说清（引擎 last_bar_audit）。
   设计：依赖末根才用橙框提醒（结论可能改写），不依赖就灰字一行（让人知道这条稳）。
   价位（买区/止损/目标）在被改动的项里单独标出——实测 cut≤3 根时价位不动，动了才是大事。 */
function rvLastBarHtml(lba, lvName){
  if (!lba || lba.available !== true) return '';
  var lv = lvName ? '（' + esc(lvName) + '）' : '';
  var d0 = lba.last_bar_date ? String(lba.last_bar_date).slice(0, 10) : '';
  var d1 = lba.prev_bar_date ? String(lba.prev_bar_date).slice(0, 10) : '';
  var fmtV = function(v){
    if (v === null || v === undefined) return '—';
    if (Array.isArray(v)) return v.length ? v.map(fmtV).join('/') : '无';
    if (typeof v === 'number') return String(Math.round(v * 1000) / 1000);
    return String(v) || '无';
  };
  /* 内部状态码转人话（ok/breakout 是引擎字段值，不能直接甩给用户看） */
  var STATE_CN = { ok: '中性（未破中枢边界）', breakout: '已突破中枢', break: '已跌破中枢', inside: '中枢内',
    extend: '中枢延伸', leave_forming: '刚离开·不可判', inside_box: '中枢内震荡' };
  var cnV = function(field, v){
    if (field === '走势状态') {
      if (Array.isArray(v)) return v.map(function(x){ return STATE_CN[x] || x; }).join('/');
      return STATE_CN[v] || v;
    }
    if (field === '所处阶段') {
      if (Array.isArray(v)) return v.map(function(x){ return STATE_CN[x] || x; }).join('/');
      return STATE_CN[v] || v;
    }
    return fmtV(v);
  };
  if (lba.depends_on_last_bar === true) {
    var rows = (lba.diff || []).map(function(x){
      return '<div style="margin-top:3px"><b>' + esc(x.field) + '</b>：含末根 <span style="color:#8a4b00">' +
        esc(cnV(x.field, x.live)) + '</span> → 去掉末根 <span style="color:#0b6b38">' + esc(cnV(x.field, x.closed)) + '</span></div>';
    }).join('');
    return '<div class="card" style="border-left:3px solid #ef9a00">' +
      '<h2 style="font-size:12px;margin:0 0 4px">末根口径' + lv + ' · 这条结论依赖最后一根</h2>' +
      '<div style="font-size:11px;color:#6d4c00;line-height:1.6">最后一根 <b>' + esc(d0) + '</b> 若是未收盘的盘中K线，下列判定收盘后可能改写：</div>' +
      rows +
      '<div style="font-size:10px;color:#8a6a00;margin-top:5px">价位（买区/止损/目标）不受这一根影响；指令仍按上方买区与止损执行，不因末根改单。' +
      (d1 ? '（去末根 = 截到 ' + esc(d1) + ' 为止）' : '') + '</div></div>';
  }
  return '<div class="card" style="border-left:3px solid #dadce0"><div style="font-size:10px;color:#6b7078;line-height:1.6">' +
    '末根口径' + lv + '：把最后一根（' + esc(d0) + '）拿走重算，笔/段/中枢/买卖点/中枢边界全等 —— 这条结论不依赖末根未收盘K线。' +
    '</div></div>';
}

/* v1.60.630 各级末根口径：联立时每一级都有自己的「最后一根」，任何一级未收盘都会改写
   它自己那一级的判定（走势类型/阶段/候选），但不会改买区/止损/目标。
   目标：一句人话告诉用户「哪一级的结论不稳」，明细只列被改写的项名，不重复单级别的长篇。 */
function rvMultiLastBarHtml(list, tradeLv){
  if (!list || !list.length) return '';
  var av = [];
  for (var i = 0; i < list.length; i++) {
    var it = list[i] || {};
    if (it.lba && it.lba.available === true) av.push(it);
  }
  if (av.length < 2) return '';     /* 只有一级有数据时不重复单级别那张卡 */
  var dep = av.filter(function(x){ return x.lba.depends_on_last_bar === true; });
  var tag = av.map(function(x){
    var d = x.lba.depends_on_last_bar === true;
    var isT = tradeLv && x.lv === tradeLv;
    return esc(x.lv) + (d ? '<span style="color:#8a4b00;font-weight:700">依赖</span>'
                          : '<span style="color:#6b7078">不依赖</span>')
         + (isT ? '<span style="color:#6b7078">（交易级别）</span>' : '');
  }).join(' · ');
  var ds = av.map(function(x){ return String(x.lba.last_bar_date || '').slice(0, 10); });
  var sameDay = ds.every(function(d){ return d === ds[0]; });
  if (!dep.length) {
    return '<div style="font-size:10px;color:#6b7078;line-height:1.6;margin:-2px 0 8px 2px">' +
      '末根口径（各级）：' + tag + ' —— 各级把最后一根拿走重算，笔/段/中枢/买卖点全等，' +
      '本页联立结论不依赖任何一级的未收盘K线。</div>';
  }
  /* 交易级别的项名与前后值，上面那张单级别「末根口径」卡已经逐条列过，这里不重复；
     只补「别的级别」受影响的项，避免同一句话在页面上出现两遍。 */
  var others = dep.filter(function(x){ return !tradeLv || x.lv !== tradeLv; });
  var det = others.map(function(x){
    var fs = [];
    (x.lba.diff || []).forEach(function(d){ if (d && d.field && fs.indexOf(d.field) < 0) fs.push(d.field); });
    return esc(x.lv) + ' ' + (fs.length ? fs.join('、') : '判定');
  }).join('；');
  var tradeDep = dep.filter(function(x){ return tradeLv && x.lv === tradeLv; }).length > 0;
  var detLine = det
    ? '<div style="font-size:11px;color:#6d4c00;line-height:1.6">受影响判定：' + det + '</div>'
    : (tradeDep ? '<div style="font-size:11px;color:#6d4c00;line-height:1.6">受影响判定的前后值见上方「末根口径（' +
        esc(tradeLv) + '）」卡；其他级别不受这一根影响。</div>' : '');
  var dayLine = sameDay ? ('各级末根同日（' + esc(ds[0]) + '）')
    : ('注意各级末根不同日：' + av.map(function(x, k){ return esc(x.lv) + ' ' + esc(ds[k]); }).join(' / '));
  return '<div style="background:#fffaf0;border-left:3px solid #ef9a00;border-radius:6px;padding:8px 10px;margin:-2px 0 8px 2px">' +
    '<div style="font-size:11px;font-weight:700;color:#6d4c00;margin-bottom:3px">末根口径（各级）：' + tag + '</div>' +
    detLine +
    '<div style="font-size:10px;color:#8a6a00;line-height:1.6;margin-top:2px">买区/止损/目标不因末根改；' +
      dayLine + '。回踩确认类指令按收盘后重算的结论执行。</div></div>';
}

function rvT0Html(t0, code, price, priceSrc){
  if (!t0) return '<div style="margin-top:4px;font-size:10px;color:#6b7078">T+0 建议待结构数据（点重启结构计算后生成）</div>';
  /* 现价行：T+0 的买回区/卖出区都是相对现价说的话，不摆出现价看不出自己落在哪一段。
     中阴禁做T 的分支也要现价——正因为"不许动"，才更要看清现在离两侧区间多远。 */
  var tag = rvPriceTagHtml(null, price, priceSrc || "最新收盘");
  if (t0.ok === false) {
    return '<div class="ccx-keep" style="margin-top:5px;padding:6px 8px;background:#fff8e1;border-left:3px solid #ef9a00;border-radius:4px;font-size:11px;color:#6d4c00">' +
      '<span style="font-weight:700">T+0 · ' + esc(t0.mode) + '</span>' +
      (tag ? '<div style="margin-top:2px">' + tag + '</div>' : '') +
      '<div class="ccx-more" style="color:#7a5b00;margin-top:2px">' + esc(t0.reason) + '</div></div>';
  }
  var h = '<div class="ccx-keep" style="margin-top:5px;padding:6px 8px;background:#fff8e1;border-left:3px solid #ef9a00;border-radius:4px;font-size:11px;color:#4e3b00;line-height:1.55">';
  h += '<span style="font-weight:700;color:#8a5a00">T+0 · ' + esc(t0.mode) + '</span>';
  if (isFinite(t0.amp) && t0.amp > 0) h += ' <span class="ccx-more" style="color:#8a5a00;font-size:10px">近5日振幅 ' + t0.amp.toFixed(2) + '%</span>';
  if (tag) h += '<div style="margin-top:2px">' + tag + '</div>';
  h += '<div class="ccx-more" style="margin-top:2px">' + esc(t0.reason) + '</div>';
  if (t0.buyZone)  h += '<div>买回区：<b>' + esc(t0.buyZone) + '</b></div>';
  if (t0.sellZone) h += '<div>卖出区：<b>' + esc(t0.sellZone) + '</b></div>';
  if (t0.size)     h += '<div>仓位：<b>' + esc(t0.size) + '</b>　差价：<b>' + esc(t0.target || "1%~3%") + '</b></div>';
  h += '<div class="ccx-more" style="color:#8a6a00;font-size:10px;margin-top:2px">纪律：收盘前必须反向平掉保持底仓数量不变；一天不超过 1~2 次，失败 2 次当天停手</div>';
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
    h += '<div class="op-route" style="margin-top:8px;color:#6b7078">标的库尚未重建点位；先在详细分析里点「按缠论结构重建点位」。</div>';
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
    '<div><b>' + esc(nm || disp) + '</b>' + (nm && nm !== disp ? ' <span style="color:#6b7078">' + esc(disp) + '</span>' : '') +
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
    '<div style="font-size:10.5px;color:#6b7078;margin-top:3px">' + (r.bars || 0) + ' 根日线 · 末根 ' + esc(String(r.lastDate || "").slice(5)) +
    ((r.wf && r.wf.hits && r.wf.hits.length) ? ' · <span style="color:#137333;font-weight:600">命中 ' + r.wf.hits.length + ' 个</span>' : '') +
    (function(){
      /* v1.60.357：命中里有多少是「近 3 日内刚走完」，行尾一句话交代，避免当成当天信号 */
      var wl = (r.wf && r.wf.items ? r.wf.items : []).filter(function(x){ return x.pass && x.windowed; });
      if (!wl.length) return "";
      return ' · <span style="color:#5c7a63">其中近 3 日触发 ' + wl.length + ' 个（' +
        wl.map(function(x){ return esc(String(x.sigDate || "").slice(5)) + ' 完成'; }).join(' / ') + '）</span>';
    })() + '</div></div>';
}

/* v1.60.442：分榜筛选要按「背驰性质」筛，先给每行定一个可比较的类别。
   取买点命中（买卖同时的行按买点先看，与分榜段序一致）的 divKind.kind；
   没有买点再看卖点的 divKindTop；四类归并成 trend / cons / pen / other，
   other 包含「未识别」和压根没背驰标注的结构候选（两者在筛选上都不该混进趋势档）。 */
function bpRowKind(hits){
  var hs = hits || [], i, x, k;
  function norm(k0){ return k0 === 'consolidation' ? 'cons' : ((k0 === 'trend' || k0 === 'pen') ? k0 : 'other'); }
  for (i = 0; i < hs.length; i++) {
    x = hs[i];
    if (!x || x.sell) continue;
    if (x.divKind) return norm(x.divKind.kind);
  }
  for (i = 0; i < hs.length; i++) {
    x = hs[i];
    if (!x || !x.sell || !x.divKindTop) continue;
    return norm(x.divKindTop.kind);
  }
  return 'other';
}
function bpTailLv(h){
  /* v1.60.446：末笔标注分两档（na / new / hang）。age 是「含当根共几根」，age=1 即最后一根。 */
  if (!h || !h.tailLive) return "na";
  return (isFinite(h.age) && h.age <= 3) ? "new" : "hang";
}
function bpAgoTxt(a){
  /* 「N 根前」原先直接把 age 印出来，而 age=1 是最后一根 —— 等于把 0 根前说成 1 根前。
     v1.60.446 起按真实间隔写：1 → 今天，2 → 1 根前，… */
  if (!isFinite(a)) return "";
  if (a <= 1) return "今天";
  return (a - 1) + "根前";
}
function bpRowHtml(r, period, win, hidden){
  /* v1.60.441：选股行也要能看见证据。v1.60.440 把证据链放上了公式卡，但分榜里一行行只有
     「趋势背驰」这种结论徽标；这里补一行「判据证据」，只列末 2 座（行高有限），可复算再去复核页。 */
  var bpEvLine = function (hits) {
    var seen = {}, out = [];
    (hits || []).forEach(function (x) {
      /* v1.60.442：卖点行的性质挂在 divKindTop 上（底/顶是两套字段），原先只读 divKind，
         导致「按趋势筛出来的卖点行」自己看不到趋势徽标——两处统一按方向取字段。 */
      var dk = x.sell ? (x.divKindTop || x.divKind) : x.divKind;
      var u = (dk && dk.used) || [];
      if (!u.length) return;
      var side = x.sell ? '顶' : '底';
      var lvTxt = function (v) { return v <= -1 ? '次级别' : (v === 0 ? '本级' : '+' + v + '级'); };
      var show = u.slice(-2);
      var s = side + ' ' + u.length + ' 座：' + show.map(function (p) {
        return (isFinite(p.zd) && isFinite(p.zg) ? '[' + p.zd.toFixed(2) + ',' + p.zg.toFixed(2) + ']' : '[—]')
          + '(' + lvTxt(p.lv) + '·' + (p.conf ? '已确认' : '未确认') + ')';
      }).join(' → ');
      if (!seen[s]) { seen[s] = 1; out.push(s); }
    });
    return out;
  };
  var disp = r.displayCode || String(r.code || "").replace(/^(sh|sz|bj)/i, "");
  var hits = r.hits || [];
  var wfItems = (r.wf && r.wf.items) ? r.wf.items.filter(function(x){ return x.pass || x.near; }) : [];
  var wfB = wfItems.map(bpWfBadge).join("");
  var h = hits.map(function(x){
    var pats = (x.pats || []).slice(0, 2).join("/");
    /* v1.60.425：卖点命中用绿系标签（与买点红系区分），重合提示写清仓位档 */
    var st = x.sell
      ? 'background:#e8f5e9;color:#0b6b38;border:1px solid #b7dfba'
      : 'background:#fff1f0;color:#8e0000;border:1px solid #f3c2bd';
    var ovl = x.overlap
      ? (x.sell
        ? '<span style="display:inline-block;background:#e8f5e9;color:#137333;border:1px solid #b7dfba;' +
          'border-radius:4px;padding:1px 5px;margin:0 4px 3px 0;font-size:11px">二卖+三卖重合 · 重合不提档（实测 0/130 例）</span>'
        : '<span style="display:inline-block;background:#e8f5e9;color:#137333;border:1px solid #b7dfba;' +
          'border-radius:4px;padding:1px 5px;margin:0 4px 3px 0;font-size:11px">二买+三买重合 · 按三买仓位</span>')
      : '';
    /* v1.60.429：一买/类一买、一卖/类一卖命中时，行上直接标背驰性质（趋势=强、盘整=弱）
       v1.60.434：笔内背驰也给徽标（灰蓝），并把它「本级别中枢不足 / 上一级别可复核」的成因带在气泡里 */
    var dk = x.sell ? (x.divKindTop || x.divKind) : x.divKind, dkB = '';
    if (dk && (dk.kind === 'trend' || dk.kind === 'consolidation' || dk.kind === 'pen')) {
      var dkCol = dk.kind === 'trend' ? (x.sell ? '#0b6b38' : '#8e0000') : (dk.kind === 'pen' ? '#44546a' : '#7a5a00');
      var dkBg = dk.kind === 'trend' ? (x.sell ? '#e8f5e9' : '#fff1f0') : (dk.kind === 'pen' ? '#eef2f7' : '#fff8e1');
      dkB = '<span title="' + esc(dk.text || '') + '" style="display:inline-block;background:' + dkBg + ';color:' + dkCol + ';border:1px solid #eee;' +
        'border-radius:4px;padding:1px 5px;margin:0 4px 3px 0;font-size:10.5px">' + esc(dk.text || (dk.kind === 'trend' ? '趋势背驰' : (dk.kind === 'pen' ? '笔内背驰' : '盘整背驰'))) + '</span>';
      /* v1.60.435：笔内背驰＝本级别中枢不足 2 座。真实数据里这种票几乎都构不出上一级别中枢，
         所以出路不是等内部升级，而是直接去上一级周期看图（日线→周线、30分钟→日线）。 */
      if (dk.kind === 'pen' && r && r.code) {
        dkB += '<a href="javascript:;" onclick="bpUpperReview(\'' + esc(String(r.code)) + '\',\'' + esc(String(period || "日线")) + '\')" ' +
          'style="font-size:9.5px;color:#1a56a0;text-decoration:none;margin:0 4px 3px 0">↑ ' +
          (typeof bpUpperPeriodName === "function" ? bpUpperPeriodName(period) : '上一级') + '复核 ›</a>';
      }
    }
    /* v1.60.446：末笔再分两档。age 的语义是「含当根共几根」（age=1 就是最后一根），
       所以 1–3 根 = 刚形成（新生），≥4 根 = 信号挂在末笔终点却迟迟没被反向分型确认（悬挂）。
       两档的处置不同：新生是「随时会被改写」，悬挂是「这一段一直在拖」，不能混成一句。 */
    var tailLv = bpTailLv(x);
    var tailB = x.tailLive
      ? '<span title="' + (tailLv === "new"
            ? "末笔刚形成（≤3 根）：终点随时可能被后续 K 线改写（v444 实测 48% 样本改写 ≥4 次）"
            : "末笔悬挂：信号在末笔终点，但这笔已经走了 ≥4 根还没被反向分型确认，说明这一段一直在拖") + '" ' +
        'style="display:inline-block;background:' + (tailLv === "new" ? '#fff' : '#fdf3e7') +
        ';color:' + (tailLv === "new" ? '#6b7078' : '#8a4b08') + ';border:1px dashed ' +
        (tailLv === "new" ? '#bdc1c6' : '#e0b07a') + ';' +
        'border-radius:4px;padding:1px 5px;margin:0 4px 3px 0;font-size:10.5px">末笔未确认·' +
        (tailLv === "new" ? '新生' : '悬挂') + '</span>'
      : '';
    return '<span style="display:inline-block;' + st + ';' +
      'border-radius:4px;padding:1px 5px;margin:0 4px 3px 0;font-size:11px">' + esc(x.label) +
      ' · ' + esc(bpAgoTxt(x.age)) + (isFinite(x.price) ? ' · ' + x.price.toFixed(2) : '') +
      (pats ? ' · ' + esc(pats) : '') + '</span>' + ovl + dkB + tailB;
  }).join("");
  var buyScore = r.nn && r.nn.score && isFinite(r.nn.score.buy) ? r.nn.score.buy : null;
  var sellScore = r.nn && r.nn.score && isFinite(r.nn.score.sell) ? r.nn.score.sell : null;
  var hasSell = hits.some(function(x){ return x.sell; });
  var focus = { code: r.code, period: period || "日线", win: win || r.win || 10, bars: r.bars,
    hits: (r.hits || []).map(function(x){ return { key:x.key, label:x.label, age:x.age, price:x.price, date:x.date || "", pats:x.pats || [], divAge:x.divAge }; }) };
  var fenc = encodeURIComponent(JSON.stringify(focus));
  return '<div class="bp-row" data-k="' + bpRowKind(hits) + '" style="' + (hidden ? "display:none;" : "") +
    'border:1px solid #eee;border-radius:8px;padding:8px 9px;margin-bottom:6px;background:#fff">' +
    '<div>' + (r.name && r.name !== r.code
      ? '<b>' + esc(r.name) + '</b> <span style="color:#6b7078">' + esc(disp) + '</span>'
      : '<b>' + esc(disp) + '</b>') +
    (r.sector ? ' <span style="background:#eef4ff;color:#1a4b8c;border:1px solid #cfe0f7;' +
      'border-radius:4px;padding:0 4px;font-size:10px;margin-left:2px">板块 ' + esc(r.sector) + '</span>' : '<span style="color:#bdbdbd;font-size:10px;margin-left:2px">板块未取到</span>') +
      ' <span style="color:#333;margin-left:6px">' + (isFinite(r.price) ? r.price.toFixed(2) : "-") + '</span>' +
      ' <span style="color:#8e0000;cursor:pointer;margin-left:8px" data-bp-focus="' + esc(fenc) + '" ' +
        'onclick="bpOpenFromEl(this)">复核 ›</span></div>' +
    '<div style="margin-top:5px">' + h + wfB + '</div>' +
    (function () {
      var ev = bpEvLine(hits);
      var out = ev.length
        ? '<div style="font-size:10px;color:#6b7078;margin-top:3px;line-height:1.5">判据证据：' + esc(ev.slice(0, 2).join(' ｜ ')) + '</div>'
        : '';
      /* v1.60.445：末笔状态必须写清「本行信号是否落在末笔上」，而不是只给一枚灰标 */
      var t = r.tail;
      if (t) {
        var anyTail = (hits || []).some(function (x) { return x.tailLive; });
        var hangN = (hits || []).filter(function (x) { return bpTailLv(x) === "hang"; }).length;
        var newN = (hits || []).filter(function (x) { return bpTailLv(x) === "new"; }).length;
        var pp = isFinite(t.price) ? Number(t.price).toFixed(2) : "—";
        out += '<div style="font-size:10.5px;color:' + (anyTail ? '#8e0000' : '#6b7078') + ';margin-top:3px;line-height:1.55">'
          + (anyTail
            ? '<b>末笔未确认</b>：本行信号正落在最后一笔的终点（' + esc(t.date) + ' · ' + pp + '，' + t.barsSince +
              ' 根前，' + (t.dir === 'up' ? '向上' : '向下') + '笔仍在走）——这一笔还能被后续 K 线延续，终点价不是终局。'
              + (hangN && newN ? ' 其中 <b>' + newN + ' 条新生</b>（刚形成 ≤3 根）、<b>' + hangN + ' 条悬挂</b>（≥4 根一直未确认）。'
                : (hangN ? ' 属<b>悬挂</b>档：这一笔已经走了 ≥4 根还没被反向分型确认，说明这一段一直在拖，不是刚起步。'
                  : ' 属<b>新生</b>档：刚形成 ≤3 根，终点最容易被后面几根 K 线改写。'))
            : '末笔未确认（' + esc(t.date) + ' · ' + pp + '，' + t.barsSince + ' 根前）：本行信号不在末笔上，不受此影响。')
          + '</div>';
      }
      return out;
    })() +
    '<div style="font-size:11px;color:#666;margin-top:2px">' +
      (r.nn ? '公式：' + esc(r.nn.grade || "命中") + ' · 买分 ' + (buyScore == null ? "-" : buyScore) +
              (hasSell ? ' · 卖分 ' + (sellScore == null ? "-" : sellScore) : '')
            : '公式层不可用（' + esc(r.formulaReason || "样本不足") + '）· 本行仅战法命中') +
      ' · 末根 ' + esc(r.lastDate || "") +
      ' · 实到 ' + r.bars + ' 根' + (r.autoExtended ? '（自动回溯至 ' + (r.reqN || r.bars) + ' 根）' : '') + '</div>' +
    (function(){
      var st = r.struct;
      var stTxt = st
        ? (esc(st.type) + (st.price ? ' · ' + Number(st.price).toFixed(2) : '') + ' · ' + st.age + '根前')
        : (hasSell ? '无近期结构买点（本行是卖点命中）' : '无近期结构买点');
      var stColor = r.structSame ? '#137333' : (st ? '#9a5b00' : (hasSell ? '#0b6b38' : '#8a6d3b'));
      var stTail = r.structSame ? '与公式同向'
        : (st ? '与公式不同向，需点「复核›」看结构'
              : (hasSell ? '卖点行按卖侧中阴门禁看（下跌趋势中一卖/二卖只作回溯，参考文档 L78–89）'
                         : '公式初筛命中，需点「复核›」加次级别确认'));
      return '<div style="font-size:10.5px;color:' + stColor + ';margin-top:3px;line-height:1.55">' +
        '结构初判：' + stTxt + (st && /观察|候选/.test(st.type) ? '（未确认）' : '') +
        ' · ' + stTail + '</div>';
    })() + '</div>';
}

function rvPickSummaryHtml(ranked, picksBySector, withStocks, sectorList){
  var list = ranked || [];
  if (!list.length) {
    return '<div class="card op-card" id="pickConclusionCard"><h2>选股建议</h2>' +
      '<div class="op-kicker">选股结论</div><div class="op-stance" style="color:#6b7078">暂不生成</div>' +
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
  var stance = "观望", color = "#6b7078", line = "";
  if (!withStocks) {
    stance = "待扫描"; color = "#6b7078";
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
    stance = "等回踩"; color = "#8a5200";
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
  var bg = nm ? "#eef4ff" : "#f5f5f5", fg = nm ? "#1a4b8c" : "#6b7078";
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



/* v1.60.412 买卖点统一成区间口径。
   原文的买点就是那个「低点/上沿」，跌破即失效，所以买区下沿只能是它本身，不能拿中值糊；
   上沿给一条可执行的容忍带，并在卡上写明这是容忍带不是结构位。
   类三买（原文 L60：回抽跌进中枢但没破 DD）单列成 DD~ZD 这条窄带，强度弱于标准三买。 */
function ctCandBand(c){
  if (!c) return null;
  var t = String(c.type || "");
  var r2 = function(x){ return Number(x.toFixed(2)); };
  var px = (isFinite(c.price) && c.price > 0) ? Number(c.price) : null;
  var ZG = isFinite(c.anchor_zg) ? Number(c.anchor_zg) : null;
  var ZD = isFinite(c.anchor_zd) ? Number(c.anchor_zd) : null;
  var DD = isFinite(c.anchor_dd) ? Number(c.anchor_dd) : ZD;
  var GG = isFinite(c.anchor_gg) ? Number(c.anchor_gg) : ZG;
  var h = (ZG !== null && ZD !== null && ZG > ZD) ? (ZG - ZD) : null;
  if (/类三买/.test(t) && DD !== null && ZD !== null && ZD > DD) {
    /* v1.60.415：窄带宽度按「占背驰价的比例」量。真实样本里 cmb_long 4.32~11.22 宽 40%、
       cyb_long 1647~2475 宽 39%——DD 离 ZD 太远时这条带已经宽到没有操作意义，必须标明只作结构提示。 */
    var wK3 = (px && px > 0) ? ((ZD - DD) / px) : null;
    return { side: "buy", lo: r2(DD), hi: r2(ZD), wide: (wK3 !== null && wK3 > 0.2),
             why: "类三买（原文 L60）：回抽跌进中枢但没破 DD，可交易区间只有 DD~ZD 这条窄带，强度弱于标准三买"
                  + (wK3 !== null && wK3 > 0.2 ? ("；本条窄带宽 " + (wK3 * 100).toFixed(1) + "%，已宽到没有操作意义，只作结构提示") : "") };
  }
  if (/类三卖/.test(t) && GG !== null && ZG !== null && GG > ZG) {
    var wK3S = (px && px > 0) ? ((GG - ZG) / px) : null;
    return { side: "sell", lo: r2(ZG), hi: r2(GG), wide: (wK3S !== null && wK3S > 0.2),
             why: "类三卖：反抽升破中枢但没破 GG，卖区只有 ZG~GG 这条窄带，强度弱"
                  + (wK3S !== null && wK3S > 0.2 ? ("；本条窄带宽 " + (wK3S * 100).toFixed(1) + "%，已宽到没有操作意义，只作结构提示") : "") };
  }
  if (/三买/.test(t) && ZG !== null)
    return { side: "buy", lo: r2(ZG), hi: r2(h ? ZG + h * 0.5 : ZG * 1.015),
             why: "标准三买：下沿=中枢上沿 ZG（跌破即不成立），上沿=ZG+半个箱高" };
  if (/三卖/.test(t) && ZD !== null)
    return { side: "sell", lo: r2(h ? ZD - h * 0.5 : ZD * 0.985), hi: r2(ZD),
             why: "标准三卖：上沿=中枢下沿 ZD（升破即不成立），下沿=ZD-半个箱高" };
  /* v1.60.414 原文第 7 条①②：盘整背驰的买入/卖出区间按「背驰极值 ±2% 成交容忍」，
     它本来就是个点，不是结构区间；区间下沿/上沿不越中枢极值（不越就等于结构性失效）。 */
  if (/盘整背驰买点/.test(t) && px !== null)
    return { side: "buy", lo: r2(px), hi: r2(px * 1.02),
      why: "盘整背驰买点（原文第 7 条①）：向下离开中枢出现底背驰就可以介入；下沿=背驰低点、上沿=低点上方 2% 成交容忍（第 24 课：盘整背驰只按反弹做，不当反转）" };
  if (/盘整背驰卖点/.test(t) && px !== null)
    return { side: "sell", lo: r2(px * 0.98), hi: r2(px),
      why: "盘整背驰卖点（原文第 7 条②）：回拉顶背驰没超前一次向上离开的顶背驰高点就必须走；上沿=背驰高点、下沿=高点下方 2% 成交容忍" };
  if (/一买|二买/.test(t) && px !== null) {
    /* v1.60.416 二买三档（原文 L42-44 / L68-70）：
       原文说「一买与二买不可能重合」指的是同一个点、同一时刻（前后出现），不是「买区不许相交」；
       而「二买跌破一买」原文 L43 明确写「这是完全可以的」。所以旧版 v413 把下沿一律压到一买低点，
       会把「二买高于一买」的一般形态整段塞进一买区，这是取错，不是原文要求。 */
    var base = (/二买/.test(t) && isFinite(c.base_low) && c.base_low > 0) ? Number(c.base_low) : null;
    if (base !== null) {
      var oneHi = base * 1.02;                       /* 一买买区上沿 = 一买低点 +2% 容忍 */
      if (px <= base) {                              /* 最弱：二买跌破一买（原文允许） */
        return { side: "buy", lo: r2(px), hi: r2(px * 1.02), k2_case: "weak",
          why: "最弱二买（原文 L43）：二买 " + px + " 跌破一买 " + r2(base) + "，原文写「这是完全可以的」，一般对应盘整背驰；"
            + "买区就是二买低点上方 2% 容忍，与一买区相交是合法的，不是重合" };
      }
      if (px <= oneHi) {                             /* 落在一买成交容忍带内 -> 同一价位带 */
        return { side: "buy", lo: r2(px), hi: r2(px * 1.02), k2_case: "band",
          why: "二买 " + px + " 落在一买买区上沿 " + r2(oneHi) + " 以内（≤2% 成交容忍），按原文视为同一价位带，不另立区间；"
            + "沿用二买低点上方 2% 容忍" };
      }
      var lo2 = Math.max(oneHi, px);                 /* 一般形态：依次向上，两区不相交 */
      return { side: "buy", lo: r2(lo2), hi: r2(px * 1.02), k2_case: "normal",
        why: "二买（一般形态，原文 L44）：一二三买依次向上，下沿抬到一买买区上沿 " + r2(oneHi) + " 之上，不与一买区相交；"
          + "上沿=二买价上方 2% 成交容忍" };
    }
    return { side: "buy", lo: r2(px), hi: r2(px * 1.02),
             why: "一/二买：买点就是那个低点，跌破即失效；上沿=低点上方 2% 成交容忍，不是结构位" };
  }
  if (/一卖|二卖/.test(t) && px !== null) {
    /* v1.60.416 二卖三档（与二买完全对称，原文 L80-86 说卖点与买点方向相反、其余完全对应） */
    var baseH = (/二卖/.test(t) && isFinite(c.base_high) && c.base_high > 0) ? Number(c.base_high) : null;
    if (baseH !== null) {
      var oneLo = baseH * 0.98;                       /* 一卖卖区下沿 = 一卖高点 -2% 容忍 */
      if (px >= baseH) {                              /* 最弱：二卖升破一卖（原文允许） */
        return { side: "sell", lo: r2(px * 0.98), hi: r2(px), k2s_case: "weak",
          why: "最弱二卖（原文镜像 L43）：二卖 " + px + " 升破一卖 " + r2(baseH) + "，原文写「这是完全可以的」，一般对应盘整背驰；卖区就是二卖高点下方 2% 容忍" };
      }
      if (px >= oneLo) {                              /* 落在一卖成交容忍带内 -> 同一价位带 */
        return { side: "sell", lo: r2(px * 0.98), hi: r2(px), k2s_case: "band",
          why: "二卖 " + px + " 落在一卖卖区下沿 " + r2(oneLo) + " 以内（≤2% 成交容忍），按原文视为同一价位带，不另立区间" };
      }
      return { side: "sell", lo: r2(px * 0.98), hi: r2(Math.min(px, oneLo)), k2s_case: "normal",
        why: "二卖（一般形态，原文镜像 L44）：一二三卖依次向下，上沿压到一卖卖区下沿 " + r2(oneLo) + " 之下，不与一卖区相交；下沿=二卖价下方 2% 成交容忍" };
    }
    return { side: "sell", lo: r2(px * 0.98), hi: r2(px),
             why: "一/二卖：卖点就是那个高点，升破即失效；下沿=高点下方 2% 成交容忍，不是结构位" };
  }
  return null;
}

/* v1.60.455：口径对照重算。只在用户点击时跑一次，不预跑、不缓存——
   同一批 K 线换成另一种中枢口径，枢集合、对数、断链率、趋势占比都会变，
   这些数必须来自真跑一次 analyze，不能从当前卡片的数字推。 */
function altCaliberRun(k) {
  var st = window.__ALT_KL && window.__ALT_KL[k];
  var box = document.getElementById("altbox_" + k);
  if (!st || !box) { return; }
  var tgt = (typeof pivotMode === "function" && pivotMode() === "pen") ? "seg" : "pen";
  var nm = tgt === "pen" ? "笔" : "段";
  box.innerHTML = '<span style="color:#8e0000">按' + nm + '口径重算中…（长历史可能要几秒）</span>';
  setTimeout(function () {
    try {
      var now = function () { return (window.performance && window.performance.now) ? window.performance.now() : Date.now(); };
      var t0 = now();
      var a = analyze(st.kl, { code: st.code || "sh000001", level: st.lv || "日线", pivotMode: tgt });
      var dv = a.divergence_original || {};
      var pr = dv.pairs_total || ((dv.pairs || []).length), lf = dv.lf_n || 0, tr = dv.trend_n || 0;
      var ms = Math.round(now() - t0);
      var cp = +box.getAttribute("data-p") || 0, cl = +box.getAttribute("data-l") || 0, ct = +box.getAttribute("data-t") || 0;
      var pct = function (x, y) { return y ? Math.round(x / y * 1000) / 10 : 0; };
      box.innerHTML = '<div style="padding:4px 7px;border-left:3px solid #0b5cad;background:#f5f9ff">'
        + nm + '口径实测（' + ms + ' ms）：<b>' + pr + '</b> 对 · 断链 <b>' + lf + '</b>（' + pct(lf, pr) + '%）· 趋势 <b>' + tr + '</b>（' + pct(tr, pr) + '%）<br>'
        + '本页原口径：' + cp + ' 对 · 断链 ' + cl + '（' + pct(cl, cp) + '%）· 趋势 ' + ct + '（' + pct(ct, cp) + '%）</div>'
        + '<div style="color:#8e0000;margin-top:2px">笔口径断链少，是因为 3–8 笔的枢直接算本级（本级定得更细），不是判得更准；实测 89 份可比样本里断链更低 15 / 更高 2 / 基本一致 72，趋势占比升高 28 份。切换后所有数字都要按笔口径重读。</div>';
    } catch (e) {
      box.innerHTML = '<span style="color:#8e0000">重算失败：' + (e && e.message ? e.message : e) + '</span>';
    }
  }, 0);
}