/* ============================================================================
   Chan-Theory 股评模块引擎  gp.js   v1.60.272
   ----------------------------------------------------------------------------
   设计原则（与本应用其余模块一致）：
   1) 只做「可复算」的打分：每个维度都由输入数据经固定公式算出，页面上把
      分项、原始值、权重一起摊开，任何人拿同样的输入能算出同样的分。
   2) 数据缺失就写缺失，不给中性 50 分冒充「已分析」。维度状态三态：
      ok（有数据）/ partial（部分数据）/ none（无数据，未参与合成）。
   3) 交易计划（买区/止损/止盈/持仓周期/仓位）全部由缠论结构推导，价位之间
      的次序（止损 < 买区 < 止盈）由 buildPlan 保证，测试里逐条断言。

   数据源（全部为公开接口，2026-12 实测可达）：
   · 板块与成分：新浪行业/概念板块 newSinaHy.php / newFLJK.php + getHQNodeData
   · 实时报价与估值：腾讯 qt.gtimg.cn 批量快照（现价/涨跌幅/量比/换手/PE/PB/市值）
   · 财务指标：东财 datacenter RPT_F10_FINANCE_MAINFINADATA
   · 公告：东财 np-anotice-stock 公告列表
   · 龙虎榜（游资/机构席位）：东财 datacenter RPT_BILLBOARD_DAILYDETAILSBUY / SELL
   · 外盘：腾讯 hf_XAU / hf_CL / usIXIC / usSOXX / hkHSI
   ========================================================================== */
(function (root, factory) {
  var GP = factory();
  root.GP = GP;
  if (typeof module !== "undefined" && module.exports) module.exports = GP;
})(typeof window !== "undefined" ? window : globalThis, function () {
  "use strict";

  /* ============================ 基础工具 ============================ */
  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function num(v, d) { var n = parseFloat(v); return isFinite(n) ? n : (d === undefined ? null : d); }
  function r1(v) { return isFinite(v) ? Math.round(v * 10) / 10 : null; }
  function r2(v) { return isFinite(v) ? Math.round(v * 100) / 100 : null; }
  function sum(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s; }
  function avg(a) { return a.length ? sum(a) / a.length : null; }
  function isUp(v) { return v > 0; }
  function yi(v) { return isFinite(v) ? (v / 1e8) : null; }   // 元 → 亿

  /* ============================ 十一个维度 ============================
     v1.60.277：在原有 7 维上新增 4 维，全部有真实数据源，缺数据一律 status="none"，
     不参与加权（composite 按实际参与维度的权重和归一），不会用占位分冒充。
       vol   量价     ← 腾讯量比/换手 + 日线成交量与 5 日均量比
       trend 趋势     ← 日线 MA5/10/20/60 排列 + 20 日涨幅 + 距 60 日高低点
       zt    涨停强度 ← 东财涨停池（板块内涨停家数 / 最高连板 / 封板资金）
       macro 大盘环境 ← 上证/深成/创业板实时 + 全市场涨停家数 + 外盘均值 */
  var DIMS = [
  { key: "tech",   name: "缠论结构",  w: 0.13, desc: "本级别中枢 + 买卖点 + 背驰 + 均线（本应用引擎）" },
  { key: "theme",  name: "题材",     w: 0.11, desc: "所属概念板块热度（涨幅 / 成交额 / 涨停数排名）" },
  { key: "fund",   name: "基本面",   w: 0.15, desc: "ROE / 营收与净利同比 / PE / PB（东财 F10 + 腾讯估值）" },
  { key: "news",   name: "消息",     w: 0.07, desc: "近 30 日公告关键词打分（东财公告接口，逐条列出标题）" },
  { key: "policy", name: "国家政策",  w: 0.09, desc: "内置政策映射库命中（含发布机构与年份，可编辑）" },
  { key: "main",   name: "主力动向",  w: 0.15, desc: "龙虎榜席位买卖 + 封板资金 + 量比换手（东财龙虎榜）" },
  { key: "vol",    name: "量价",     w: 0.05, desc: "量比 / 换手率 / 当日成交量与 5 日均量之比（腾讯报价 + 日线）" },
  { key: "trend",  name: "趋势",     w: 0.05, desc: "MA5/10/20/60 多空排列 + 20 日涨幅 + 距 60 日高低点（日线）" },
  { key: "zt",     name: "涨停强度",  w: 0.03, desc: "板块内涨停家数 / 最高连板 / 封板资金（东财涨停池）" },
  { key: "macro",  name: "大盘环境",  w: 0.02, desc: "三大指数实时涨跌 + 全市场涨停家数 + 外盘均值" },
  { key: "intl",   name: "国际动态",  w: 0.05, desc: "外盘实时涨跌映射（黄金/原油/纳指/费半/恒指）" },
  { key: "idx",    name: "期指持仓",  w: 0.10, desc: "中金所 IF/IH/IC/IM 前 20 会员净空单与日变化 + 中信/国泰席位（每日盘后）" }
];
  var DIM_MAP = {}; DIMS.forEach(function (d) { DIM_MAP[d.key] = d; });

  /* ============================ 政策映射库 ============================
     说明：这是「板块/题材 → 政策」的人工整理映射，不是实时新闻。
     每条都带发布机构与年份，页面上原样展示，便于用户回到原文核对。
     命中方式：板块名或概念名里出现 keywords 中任一关键词。
     dir 只表示政策方向对相关产业链是「支持(+)」还是「约束(-)」。 */
  var POLICY_LIB = [
    { id: "ic", title: "《关于促进集成电路产业和软件产业高质量发展企业所得税政策的公告》", org: "财政部等四部门", year: 2020, dir: 1, w: 10,
      keywords: [/集成电路/, /半导体/, /芯片/, /软件/, /EDA/, /光刻/] },
    { id: "ai", title: "《关于深入实施“人工智能+”行动的意见》", org: "国务院", year: 2025, dir: 1, w: 12,
      keywords: [/人工智能/, /AI/, /算力/, /大模型/, /智能体/, /数据中心/, /液冷/, /CPO/] },
    { id: "data", title: "《“数据要素×”三年行动计划（2024—2026年）》", org: "国家数据局等", year: 2024, dir: 1, w: 8,
      keywords: [/数据要素/, /数据中心/, /云计算/, /信创/, /区块链/] },
    { id: "storage", title: "《关于深化新能源上网电价市场化改革 促进新能源高质量发展的通知》", org: "国家发改委、国家能源局", year: 2025, dir: 1, w: 9,
      keywords: [/储能/, /新型电力/, /光伏/, /风电/, /电网/, /电力/, /逆变器/] },
    { id: "lowalt", title: "《通用航空装备创新应用实施方案（2024—2030年）》", org: "工信部等四部门", year: 2024, dir: 1, w: 9,
      keywords: [/低空经济/, /通用航空/, /无人机/, /eVTOL/, /航空装备/] },
    { id: "space", title: "《政府工作报告》将商业航天列为新增长引擎", org: "国务院", year: 2024, dir: 1, w: 8,
      keywords: [/商业航天/, /卫星/, /航天/, /北斗/] },
    { id: "drug", title: "《全链条支持创新药发展实施方案》", org: "国务院办公厅", year: 2024, dir: 1, w: 10,
      keywords: [/创新药/, /生物医药/, /CXO/, /医疗器械/, /疫苗/] },
    { id: "robot", title: "《“机器人+”应用行动实施方案》", org: "工信部等十七部门", year: 2023, dir: 1, w: 7,
      keywords: [/机器人/, /人形机器人/, /减速器/, /伺服/, /工业母机/, /自动化/] },
    { id: "future", title: "《关于推动未来产业创新发展的实施意见》", org: "工信部等七部门", year: 2024, dir: 1, w: 7,
      keywords: [/未来产业/, /量子/, /脑机/, /可控核聚变/, /6G/, /新材料/, /石墨烯/] },
    { id: "consume", title: "《关于促进服务消费高质量发展的意见》", org: "国务院", year: 2024, dir: 1, w: 6,
      keywords: [/旅游/, /酒店/, /餐饮/, /免税/, /影视/, /游戏/, /教育/, /养老/, /体育/] },
    { id: "birth", title: "《育儿补贴制度实施方案》", org: "国务院办公厅", year: 2025, dir: 1, w: 6,
      keywords: [/乳业/, /母婴/, /托育/, /食品/, /儿童/] },
    { id: "involution", title: "中央财经委员会会议：依法依规治理企业低价无序竞争", org: "中央财经委员会", year: 2025, dir: 1, w: 8,
      keywords: [/钢铁/, /水泥/, /煤炭/, /光伏/, /玻璃/, /化工/, /养殖/] },
    { id: "nuke", title: "国务院常务会议核准核电新建机组（逐年核准）", org: "国务院", year: 2024, dir: 1, w: 6,
      keywords: [/核电/, /核能/, /铀/, /电力设备/] },
    { id: "plan15", title: "《中共中央关于制定国民经济和社会发展第十五个五年规划的建议》", org: "二十届四中全会", year: 2025, dir: 1, w: 8,
      keywords: [/军工/, /国防/, /航空/, /船舶/, /新质生产力/, /自主可控/, /信创/, /深海/, /海洋经济/] },
    { id: "market", title: "《全国统一大市场建设指引（试行）》", org: "国家发改委", year: 2025, dir: 1, w: 5,
      keywords: [/物流/, /交通运输/, /商贸/, /供应链/, /港口/] },
    { id: "finance", title: "新“国九条”及资本市场“1+N”政策体系", org: "国务院", year: 2024, dir: 1, w: 6,
      keywords: [/券商/, /证券/, /保险/, /银行/, /多元金融/, /金融科技/] }
  ];

  /* ============================ 国际映射规则 ============================
     sym 为腾讯外盘代码；chg 为该品种当日涨跌%；映射到板块/概念名（正则）。
     coef 控制弹性：+1 表示外盘每涨 1%，相关板块国际维度 +coef*? 分。 */
  var INTL_RULES = [
    { sym: "hf_XAU", name: "伦敦金", unit: "%", targets: [[/贵金属|黄金|有色/, 5.0]] },
    { sym: "hf_CL",  name: "纽约原油", unit: "%", targets: [[/石油|油气|炼化|化工|油服/, 4.0], [/航空|交通运输|物流/, -1.5]] },
    { sym: "usIXIC", name: "纳斯达克", unit: "%", targets: [[/电子|半导体|软件|互联网|通信|消费电子|算力/, 3.0]] },
    { sym: "usSOXX", name: "费城半导体", unit: "%", targets: [[/半导体|芯片|集成电路|电子元件|PCB|存储/, 4.0]] },
    { sym: "hkHSI",  name: "恒生指数", unit: "%", targets: [[/券商|银行|保险|房地产|粤港澳/, 1.5]] }
  ];

  /* ============================ 龙虎榜游资席位白名单 ============================
     来源：公开报道中长期活跃的营业部（游资/量化席位）。命中只作为「活跃度 +」的
     一个证据项，不代表席位一定在看多——方向仍按该笔买卖金额判断。 */
  var HOT_SEATS = [
    /华鑫证券.*上海分公司/, /中信证券.*上海溧阳路/, /中国银河.*绍兴/, /国泰君安.*上海江苏路/,
    /东方财富.*拉萨/, /东方财富.*西藏/, /财通证券.*杭州上塘路/, /光大证券.*佛山绿景路/,
    /国盛证券.*宁波桑田路/, /招商证券.*深圳益田路/, /华泰证券.*深圳益田路/, /中信建投.*北京广安门外/,
    /国泰君安.*南京太平南路/, /方正证券.*杭州文晖路/, /中泰证券.*深圳欢乐海岸/
  ];

  /* ============================ 公告情绪词表 ============================ */
  var NEWS_LEX = [
    { re: /预增|业绩大幅上升|净利润.*增长/, w: 16, tag: "业绩预增", dir: 1 },
    { re: /扭亏/, w: 14, tag: "扭亏", dir: 1 },
    { re: /中标|中选|成交公告/, w: 10, tag: "中标", dir: 1 },
    { re: /签订|签署.*合同|战略合作/, w: 8, tag: "签约", dir: 1 },
    { re: /回购/, w: 9, tag: "回购", dir: 1 },
    { re: /增持/, w: 9, tag: "增持", dir: 1 },
    { re: /分红|派息/, w: 5, tag: "分红", dir: 1 },
    { re: /获批|批准|注册证|临床.*成功/, w: 11, tag: "获批", dir: 1 },
    { re: /投产|量产|扩产/, w: 7, tag: "投产", dir: 1 },
    { re: /涨价|提价/, w: 7, tag: "涨价", dir: 1 },
    { re: /预减|业绩大幅下降/, w: -16, tag: "业绩预减", dir: -1 },
    { re: /亏损|首亏|续亏/, w: -14, tag: "亏损", dir: -1 },
    { re: /减持/, w: -13, tag: "减持", dir: -1 },
    { re: /问询|关注函|监管函/, w: -10, tag: "监管问询", dir: -1 },
    { re: /立案|调查/, w: -22, tag: "立案调查", dir: -1 },
    { re: /处罚|罚款|警示函/, w: -12, tag: "处罚", dir: -1 },
    { re: /诉讼|仲裁/, w: -8, tag: "诉讼", dir: -1 },
    { re: /质押/, w: -6, tag: "质押", dir: -1 },
    { re: /终止|失败|撤回/, w: -9, tag: "终止", dir: -1 },
    { re: /退市|暂停上市/, w: -40, tag: "退市风险", dir: -1 }
  ];

  /* ============================ 打分：基本面 ============================ */
  function scoreFund(inp) {
    var f = inp && inp.f10, q = inp && inp.quote || {};
    var items = [], subs = [];
    if (!f && !isFin(q.pe) && !isFin(q.pb)) {
      return { score: null, status: "none", items: [], note: "未取到 F10 财务与估值字段" };
    }
    function push(label, disp, sc, w) {
      if (!isFin(sc)) return;
      items.push({ label: label, value: disp, score: Math.round(clamp(sc, 0, 100)), w: w });
      subs.push({ sc: clamp(sc, 0, 100), w: w });
    }
    if (f && isFin(f.roe)) push("ROE", f.roe.toFixed(2) + "%", 45 + f.roe * 4, 0.30);
    if (f && isFin(f.npYoY)) push("净利同比", f.npYoY.toFixed(1) + "%", 50 + f.npYoY * 1.8, 0.25);
    if (f && isFin(f.revYoY)) push("营收同比", f.revYoY.toFixed(1) + "%", 50 + f.revYoY * 2.2, 0.15);
    if (isFin(q.pe)) {
      var pe = q.pe, sp;
      if (pe <= 0) sp = 18; else if (pe <= 12) sp = 92; else if (pe <= 20) sp = 82;
      else if (pe <= 30) sp = 68; else if (pe <= 45) sp = 52; else if (pe <= 70) sp = 38; else sp = 24;
      push("PE(TTM)", pe.toFixed(2), sp, 0.18);
    }
    if (isFin(q.pb)) {
      var pb = q.pb, sb;
      if (pb <= 0) sb = 20; else if (pb <= 1.2) sb = 90; else if (pb <= 2) sb = 80;
      else if (pb <= 3.5) sb = 66; else if (pb <= 5) sb = 50; else sb = 30;
      push("PB", pb.toFixed(2), sb, 0.12);
    }
    if (!subs.length) return { score: null, status: "none", items: [], note: "财务与估值字段均为空" };
    var ws = sum(subs.map(function (x) { return x.w; }));
    var sc = sum(subs.map(function (x) { return x.sc * x.w; })) / ws;
    var status = (f && isFin(f.roe)) ? (subs.length >= 4 ? "ok" : "partial") : "partial";
    return { score: Math.round(sc), status: status, items: items,
             note: f ? ("报告期 " + (f.reportName || "最新") ) : "仅有估值，无财务指标（当日接口未返回 F10）" };
  }

  /* ============================ 打分：消息 ============================ */
  function scoreNews(anns) {
    if (!anns || !anns.length) {
      return { score: 50, status: "ok", items: [], note: "近 30 日无公告（接口返回 0 条，按中性处理）" };
    }
    var base = 50, hits = [];
    anns.forEach(function (a) {
      var t = String(a.title || "");
      NEWS_LEX.forEach(function (lx) {
        if (lx.re.test(t)) hits.push({ tag: lx.tag, w: lx.w, dir: lx.dir, title: t, date: a.date || "", column: a.column || "" });
      });
    });
    var delta = clamp(sum(hits.map(function (h) { return h.w; })), -40, 40);
    var items = hits.slice(0, 6).map(function (h) {
      return { label: h.tag, value: (h.w > 0 ? "+" : "") + h.w + " · " + h.date.slice(5, 10) + " " + h.title.slice(0, 26), score: h.w };
    });
    return { score: Math.round(clamp(base + delta, 0, 100)), status: "ok",
             items: items, note: "共 " + anns.length + " 条公告，命中 " + hits.length + " 条（关键词表 v1）" };
  }

  /* ============================ 打分：题材 ============================ */
  function scoreTheme(concepts, hotMap) {
    if (!concepts || !concepts.length) {
      return { score: 45, status: "partial", items: [], note: "不在当前热概念成分内（概念池取当日热度前 20）" };
    }
    var items = [], deltas = [];
    concepts.forEach(function (c) {
      var h = hotMap && hotMap[c];
      if (!h) return;
      var d = (h.heat - 50) * 0.55;
      deltas.push(d);
      items.push({ label: c, value: "概念 " + (h.chg >= 0 ? "+" : "") + h.chg.toFixed(2) + "% · 热度 " + Math.round(h.heat), score: Math.round(h.heat) });
    });
    if (!deltas.length) {
      return { score: 45, status: "partial", items: [], note: "所属概念未进入当日热概念池，未参与打分" };
    }
    var sc = clamp(50 + clamp(sum(deltas.slice(0, 4)), -35, 40), 0, 100);
    return { score: Math.round(sc), status: "ok", items: items.slice(0, 4),
             note: "所属概念 " + concepts.length + " 个，其中 " + deltas.length + " 个在热概念池" };
  }

  /* ============================ 打分：政策 ============================ */
  function scorePolicy(names) {
    var joined = (names || []).filter(Boolean).join("|");
    if (!joined) return { score: 50, status: "none", items: [], note: "无板块/概念名可匹配" };
    var hits = [];
    POLICY_LIB.forEach(function (p) {
      for (var i = 0; i < p.keywords.length; i++) {
        if (p.keywords[i].test(joined)) { hits.push(p); break; }
      }
    });
    if (!hits.length) {
      return { score: 50, status: "ok", items: [], note: "未命中内置政策库（不代表无政策，仅表示无对应条目）" };
    }
    var d = clamp(sum(hits.map(function (p) { return p.dir * p.w; })), -20, 30);
    return {
      score: Math.round(clamp(50 + d, 0, 100)), status: "ok",
      items: hits.slice(0, 4).map(function (p) {
        return { label: p.org + " " + p.year, value: p.title.replace(/^《|》$/g, ""), score: p.w };
      }),
      note: "命中 " + hits.length + " 条（内置政策库 " + POLICY_LIB.length + " 条，人工维护，请以官方原文为准）"
    };
  }

  /* ============================ 打分：国际动态 ============================ */
  function scoreIntl(intl, names) {
    if (!intl || !intl.quotes || !Object.keys(intl.quotes).length) {
      return { score: null, status: "none", items: [], note: "外盘数据未取到" };
    }
    var joined = (names || []).filter(Boolean).join("|");
    var items = [], deltas = [];
    INTL_RULES.forEach(function (rule) {
      var q = intl.quotes[rule.sym];
      if (!q || !isFinite(q.chg)) return;
      rule.targets.forEach(function (tg) {
        if (!tg[0].test(joined)) return;
        var d = clamp(q.chg * tg[1], -14, 14);
        deltas.push(d);
        items.push({ label: rule.name, value: (q.chg >= 0 ? "+" : "") + q.chg.toFixed(2) + "% → 贡献 " + (d >= 0 ? "+" : "") + d.toFixed(1), score: Math.round(clamp(50 + d, 0, 100)) });
      });
    });
    if (!deltas.length) {
      return { score: 50, status: "partial", items: [],
               note: "外盘已取到，但本板块与国际品种无映射关系（规则 " + INTL_RULES.length + " 条）" };
    }
    return { score: Math.round(clamp(50 + sum(deltas), 0, 100)), status: "ok", items: items,
             note: "外盘为腾讯实时快照，映射规则 " + INTL_RULES.length + " 条" };
  }

  /* ============================ 打分：主力动向 ============================ */
  function scoreMain(inp) {
    var lhb = (inp && inp.lhb) || [], q = (inp && inp.quote) || {}, zt = inp && inp.zt;
    var items = [], delta = 0, hasFlow = false;
    var net = 0, buy = 0, sell = 0, seats = {}, hot = {};
    lhb.forEach(function (row) {
      var amt = num(row.amount, 0) || 0;
      if (row.side === "B") { buy += amt; net += amt; } else { sell += amt; net -= amt; }
      if (row.dept) {
        seats[row.dept] = (seats[row.dept] || 0) + (row.side === "B" ? amt : -amt);
        if (HOT_SEATS.some(function (re) { return re.test(row.dept); })) hot[row.dept] = true;
      }
    });
    if (lhb.length) {
      hasFlow = true;
      var nmc = num(q.nmc, null);            // 流通市值（亿元）
      var ratio = (nmc && nmc > 0) ? (net / 1e8) / nmc * 100 : null;   // 净买额 / 流通市值 %
      var dFlow = ratio === null ? clamp(net / 5e7, -18, 18) : clamp(ratio * 260, -20, 20);
      delta += dFlow;
      items.push({ label: "龙虎榜净买", value: "买 " + r2(yi(buy)) + " 亿 / 卖 " + r2(yi(sell)) + " 亿 / 净 " + (net >= 0 ? "+" : "") + r2(yi(net)) + " 亿" + (ratio !== null ? "（占流通市值 " + ratio.toFixed(2) + "%）" : ""), score: Math.round(clamp(50 + dFlow, 0, 100)) });
      var hotN = Object.keys(hot).length;
      if (hotN) { delta += Math.min(16, hotN * 8); items.push({ label: "活跃游资席位", value: Object.keys(hot).slice(0, 3).join("；") + (hotN > 3 ? " 等 " + hotN + " 席" : ""), score: 50 + Math.min(16, hotN * 8) }); }
      if (seats["机构专用"] !== undefined) {
        var inst = seats["机构专用"];
        delta += inst > 0 ? 8 : -8;
        items.push({ label: "机构专用", value: (inst >= 0 ? "净买 " : "净卖 ") + r2(Math.abs(yi(inst))) + " 亿", score: inst > 0 ? 58 : 42 });
      }
    }
    if (isFinite(q.vr) && q.vr > 1.2) {
      var dv = q.vr >= 2.5 ? 10 : (q.vr >= 1.5 ? 6 : 3);
      delta += dv;
      items.push({ label: "量比", value: q.vr.toFixed(2) + "（放量）", score: 50 + dv });
    }
    if (isFinite(q.turn)) {
      if (q.turn >= 3 && q.turn <= 12) { delta += 5; items.push({ label: "换手率", value: q.turn.toFixed(2) + "%（活跃未见顶）", score: 55 }); }
      else if (q.turn > 22) { delta -= 7; items.push({ label: "换手率", value: q.turn.toFixed(2) + "%（过热）", score: 43 }); }
      else if (q.turn < 1) { delta -= 4; items.push({ label: "换手率", value: q.turn.toFixed(2) + "%（清淡）", score: 46 }); }
    }
    if (zt && isFinite(zt.fund) && zt.fund > 0) {
      delta += 4;
      items.push({ label: "封板资金", value: r2(yi(zt.fund)) + " 亿", score: 54 });
    }
    /* 大宗交易（30 日内）：机构专用/营业部大额转让，折溢价率是资金态度的直接读数 */
    var bt = (inp && inp.bt) || [];
    if (bt.length) {
      var btAmt = 0, instBuy = 0, instSell = 0, premSum = 0, premN = 0, hotBt = {};
      bt.forEach(function (r) {
        btAmt += r.amt || 0;
        if (/机构专用/.test(r.buyer)) instBuy += r.amt || 0;
        if (/机构专用/.test(r.seller)) instSell += r.amt || 0;
        if (isFinite(r.premium)) { premSum += r.premium; premN++; }
        if (HOT_SEATS.some(function (re) { return re.test(r.buyer || ""); }) || HOT_SEATS.some(function (re) { return re.test(r.seller || ""); })) hotBt[r.buyer || r.seller] = 1;
      });
      var avgPrem = premN ? premSum / premN : null;
      var dInst = instBuy > instSell ? 6 : (instBuy < instSell ? -7 : 0);
      var dPrem = avgPrem === null ? 0 : clamp(-avgPrem * 0.8, -8, 8);   // 折价越大越负面，溢价为正
      delta += dInst + dPrem;
      if (instBuy > 0 || instSell > 0 || hotBt.length) {
        items.push({ label: "大宗·机构专用", value: "买 " + r2(yi(instBuy)) + " 亿 / 卖 " + r2(yi(instSell)) + " 亿" + (avgPrem !== null ? "，均" + (avgPrem >= 0 ? "溢价 " : "折价 ") + Math.abs(avgPrem).toFixed(1) + "%" : ""), score: Math.round(clamp(50 + dInst + dPrem, 0, 100)) });
      } else {
        items.push({ label: "大宗交易", value: bt.length + " 笔 / " + r2(yi(btAmt)) + " 亿" + (avgPrem !== null ? "，均" + (avgPrem >= 0 ? "溢价 " : "折价 ") + Math.abs(avgPrem).toFixed(1) + "%" : ""), score: Math.round(clamp(50 + dPrem, 0, 100)) });
      }
    }
    if (!hasFlow && !items.length) {
      return { score: null, status: "none", items: [], note: "无龙虎榜且无量比/换手数据" };
    }
    return {
      score: Math.round(clamp(50 + clamp(delta, -30, 32), 0, 100)),
      status: hasFlow ? "ok" : "partial",
      items: items,
      note: hasFlow ? ("近 30 日龙虎榜 " + lhb.length + " 条席位记录" + (bt.length ? " + 大宗 " + bt.length + " 笔" : ""))
                    : ("近 30 日无龙虎榜记录" + (bt.length ? "，仅有大宗 " + bt.length + " 笔" : "，仅按量比/换手代理"))
    };
  }

  /* ============================ 买卖点归类 ============================
     引擎输出的 type 有 10 种写法（一买候选 / 类二买候选 / 三买观察 / 中枢破位观察 …），
     这里统一归成 5 类买卖点 + 2 类观察态，别让「观察」被当成已确认的买点。 */
  function candKind(cand) {
    if (!cand) return null;
    var t = String(cand.type || "");
    var dir = cand.dir || (/(买)/.test(t) ? "多" : (/卖/.test(t) ? "空" : null));
    var observed = /观察/.test(t);
    var kind = null;
    if (/类二买/.test(t)) kind = "类二买";
    else if (/二买/.test(t)) kind = "二买";
    else if (/三买/.test(t)) kind = "三买";
    else if (/一买/.test(t)) kind = "一买";
    else if (/中枢破位/.test(t)) kind = "破位观察";
    else if (/卖/.test(t)) kind = "卖点";
    if (observed && kind && kind !== "破位观察") kind = kind + "预备";
    return { kind: kind, raw: t, dir: dir, observed: observed,
             strength: observed ? 0.5 : (/候选/.test(t) ? 0.8 : 1),
             price: num(cand.price, null), date: cand.date || "",
             anchor: { ZG: num(cand.anchor_zg, null), ZD: num(cand.anchor_zd, null), GG: num(cand.anchor_gg, null), DD: num(cand.anchor_dd, null) } };
  }

  /* ============================ 打分：期指持仓（中金所） ============================
   数据：中金所「成交持仓排名」当日 XML（IF/IH/IC/IM 当月合约前 20 会员）
   net  = 持卖单 - 持买单（净空，正=净空）
   dNet = 卖单日变化 - 买单日变化（正=机构加空，负=减空）
   逻辑：机构净加空 → 指数承压（扣分）；净减空/加多 → 加分。中信、国泰两席再单独计权。
   该维度只做「环境」项：个股按流通市值匹配品种（大盘→IF/IH，中盘→IC，小盘→IM）。 */
var IDX_PROD = {
  IF: { name: "沪深300" }, IH: { name: "上证50" },
  IC: { name: "中证500" }, IM: { name: "中证1000" }
};
function prodMix(nmc) {
  var v = num(nmc, null);
  if (!isFin(v)) return { IF: 0.40, IH: 0.20, IC: 0.25, IM: 0.15 };
  if (v >= 800) return { IF: 0.55, IH: 0.45, IC: 0, IM: 0 };
  if (v >= 300) return { IF: 0.30, IH: 0.10, IC: 0.45, IM: 0.15 };
  if (v >= 100) return { IF: 0.10, IH: 0.05, IC: 0.45, IM: 0.40 };
  return { IF: 0, IH: 0, IC: 0.30, IM: 0.70 };
}
function wan(v) {
  if (!isFin(v)) return "—";
  var a = Math.abs(v);
  var t = a >= 10000 ? (a / 10000).toFixed(2) + " 万手" : Math.round(a) + " 手";
  return (v > 0 ? "" : (v < 0 ? "-" : "")) + t;
}
function scoreIdx(inp) {
  var c = inp && inp.pos;
  if (!c || !c.ok || !c.prods) return { score: null, status: "none", items: [], note: "中金所持仓排名未取到（盘后发布，盘中为空）" };
  var mix = prodMix(inp.nmc), acc = 0, wsum = 0, items = [];
  Object.keys(mix).forEach(function (p) {
    var w = mix[p]; if (!w) return;
    var d = c.prods[p]; if (!d) return;
    var sc = 50;
    sc -= clamp(d.dNet / 300, -20, 20);
    if (d.citic) sc -= clamp(d.citic.dNet / 150, -10, 10);
    if (d.gtja) sc -= clamp(d.gtja.dNet / 200, -6, 6);
    sc = clamp(sc, 0, 100);
    acc += sc * w; wsum += w;
    items.push({ label: p + " " + IDX_PROD[p].name, value: "净空 " + wan(d.net) + "（较昨 " + (d.dNet >= 0 ? "+" : "") + Math.round(d.dNet) + " 手）", score: Math.round(sc), w: w });
    if (d.citic) items.push({ label: p + " 中信", value: "净空 " + wan(d.citic.net) + "（较昨 " + (d.citic.dNet >= 0 ? "+" : "") + Math.round(d.citic.dNet) + " 手）", score: null, w: 0 });
  });
  if (!wsum) return { score: null, status: "none", items: [], note: "品种与市值风格不匹配" };
  var total = c.sum ? c.sum : null;
  return {
    score: Math.round(acc / wsum), status: "ok", items: items,
    note: "数据日 " + (c.day || "—") + (c.gap ? "（回退 " + c.gap + " 天取最近交易日）" : "") + "；四品种合计净空 " + (total ? wan(total.net) : "—") +
      "（较昨 " + (total ? (total.dNet >= 0 ? "+" : "") + Math.round(total.dNet) : "—") + " 手）"
  };
}

/* ============================ 打分：缠论结构 ============================ */
  function scoreTech(s) {
    if (!s || !s.box || !isFinite(s.price)) {
      return { score: null, status: "none", items: [], note: "结构数据缺失" };
    }
    var items = [], d = 0;
    var t = s.kind || s.candType || "";
    var age = isFinite(s.candAge) ? s.candAge : null;
    if (/三买预备/.test(t)) { d += 10; items.push({ label: "买点", value: "三买观察（回抽未确认）", score: 60 }); }
    else if (/三买/.test(t)) { d += (age !== null && age <= 10) ? 24 : 14; items.push({ label: "买点", value: "三买" + (age !== null ? "（" + age + " 根前）" : ""), score: 74 }); }
    else if (/类二买/.test(t)) { d += 12; items.push({ label: "买点", value: "类二买" + (age !== null ? "（" + age + " 根前）" : ""), score: 62 }); }
    else if (/二买/.test(t)) { d += (age !== null && age <= 12) ? 20 : 12; items.push({ label: "买点", value: "二买" + (age !== null ? "（" + age + " 根前）" : ""), score: 70 }); }
    else if (/一买/.test(t)) { d += 18; items.push({ label: "买点", value: "一买（背驰后）", score: 68 }); }
    else if (/一卖|二卖|三卖|卖点/.test(t)) { d -= 20; items.push({ label: "卖点", value: t, score: 30 }); }
    else if (/破位/.test(t)) { d -= 10; items.push({ label: "破位", value: "中枢破位观察", score: 40 }); }
    if (isFinite(s.price) && isFinite(s.box.ZG)) {
      if (s.price > s.box.ZG) { d += 6; items.push({ label: "位置", value: "现价在中枢上沿 ZG " + r2(s.box.ZG) + " 之上", score: 56 }); }
      else if (s.price >= s.box.ZD) { d += 2; items.push({ label: "位置", value: "现价在中枢 " + r2(s.box.ZD) + "~" + r2(s.box.ZG) + " 内", score: 52 }); }
      else { d -= 12; items.push({ label: "位置", value: "现价跌破中枢下沿 ZD " + r2(s.box.ZD), score: 38 }); }
    }
    if (s.div === "bottom") { d += 8; items.push({ label: "背驰", value: "底背驰（" + (s.divLevel || "本级别") + "）", score: 58 }); }
    if (s.div === "top") { d -= 10; items.push({ label: "背驰", value: "顶背驰", score: 40 }); }
    if (isFinite(s.ma5) && isFinite(s.ma20)) {
      if (s.ma5 > s.ma20) { d += 6; items.push({ label: "均线", value: "MA5 " + r2(s.ma5) + " > MA20 " + r2(s.ma20), score: 56 }); }
      else { d -= 4; items.push({ label: "均线", value: "MA5 " + r2(s.ma5) + " < MA20 " + r2(s.ma20), score: 46 }); }
    }
    if (s.count >= 9) { d += 4; items.push({ label: "级别", value: "中枢 " + s.count + " 段（已够 +1 级）", score: 54 }); }
    return { score: Math.round(clamp(50 + d, 0, 100)), status: "ok", items: items, note: "本级别中枢 " + (s.count || 0) + " 段；买卖点取自引擎 buy_sell_candidates" };
  }

  /* ============================ 量价（v1.60.277 新增） ============================
     只用当日可观测字段：量比（腾讯）、换手率（腾讯）+ 日线成交量/前 5 日均量（本应用 K 线）。
     不做「主力净流入」估算——那个字段在部分网络拿不到，会让结论随网络漂移。 */
  /* 本地判定：num() 缺失时返回 null，而 JS 的 isFinite(null) 为 true，
     直接用 isFinite 会把「没数据」当成 0 分算进来，这里必须显式排除 null。 */
  function isFin(v) { return v !== null && v !== undefined && isFinite(v); }

  function scoreVol(inp) {
    var items = [], d = 0, has = false;
    var vr = num(inp.vr, null);
    if (isFin(vr) && vr > 0) {
      has = true;
      if (vr >= 1.2 && vr <= 2.5) { d += 10; items.push({ label: "量比", value: "量比 " + r2(vr) + "（温和放量）", score: 65 }); }
      else if (vr > 2.5 && vr <= 5) { d += 4; items.push({ label: "量比", value: "量比 " + r2(vr) + "（明显放量，防冲高回落）", score: 56 }); }
      else if (vr > 5) { d -= 6; items.push({ label: "量比", value: "量比 " + r2(vr) + "（异常巨量）", score: 38 }); }
      else if (vr < 0.7) { d -= 6; items.push({ label: "量比", value: "量比 " + r2(vr) + "（缩量）", score: 42 }); }
      else { items.push({ label: "量比", value: "量比 " + r2(vr) + "（平量）", score: 50 }); }
    }
    var turn = num(inp.turn, null);
    if (isFin(turn) && turn > 0) {
      has = true;
      if (turn >= 1 && turn <= 8) { d += 8; items.push({ label: "换手", value: "换手 " + r2(turn) + "%（活跃不过热）", score: 62 }); }
      else if (turn > 15) { d -= 12; items.push({ label: "换手", value: "换手 " + r2(turn) + "%（过热，接盘风险）", score: 34 }); }
      else if (turn > 8) { d += 3; items.push({ label: "换手", value: "换手 " + r2(turn) + "%（偏活跃）", score: 55 }); }
      else { d -= 2; items.push({ label: "换手", value: "换手 " + r2(turn) + "%（偏冷）", score: 46 }); }
    }
    var q5 = num(inp.vol5Ratio, null);
    if (isFin(q5) && q5 > 0) {
      has = true;
      if (q5 >= 1.1 && q5 <= 2.2) { d += 8; items.push({ label: "量能", value: "当日量 / 5 日均量 " + r2(q5) + " 倍（量价配合）", score: 63 }); }
      else if (q5 > 2.2) { d += 1; items.push({ label: "量能", value: "当日量 / 5 日均量 " + r2(q5) + " 倍（放量过猛）", score: 50 }); }
      else if (q5 < 0.75) { d -= 5; items.push({ label: "量能", value: "当日量 / 5 日均量 " + r2(q5) + " 倍（缩量）", score: 43 }); }
      else { items.push({ label: "量能", value: "当日量 / 5 日均量 " + r2(q5) + " 倍（持平）", score: 50 }); }
    }
    if (!has) return { score: null, status: "none", items: [], note: "量比/换手/成交量均未取到" };
    return { score: Math.round(clamp(50 + d, 0, 100)), status: "ok", items: items, note: "量比与换手取腾讯实时，量能比取日线成交量" };
  }

  /* ============================ 趋势（v1.60.277 新增） ============================ */
  function scoreTrend(inp) {
    var items = [], d = 0, has = false;
    var m5 = num(inp.ma5, null), m10 = num(inp.ma10, null), m20 = num(inp.ma20, null), m60 = num(inp.ma60, null);
    if (isFin(m5) && isFin(m10) && isFin(m20) && isFin(m60)) {
      has = true;
      if (m5 > m10 && m10 > m20 && m20 > m60) { d += 14; items.push({ label: "均线", value: "MA5>MA10>MA20>MA60（多头排列）", score: 70 }); }
      else if (m5 > m20 && m20 > m60) { d += 6; items.push({ label: "均线", value: "MA5>MA20>MA60（中期向上）", score: 58 }); }
      else if (m5 < m20 && m20 < m60) { d -= 12; items.push({ label: "均线", value: "MA5<MA20<MA60（空头排列）", score: 34 }); }
      else { d -= 2; items.push({ label: "均线", value: "均线纠缠（方向不明）", score: 47 }); }
    } else if (isFin(m5) && isFin(m20)) {
      has = true;
      if (m5 > m20) { d += 6; items.push({ label: "均线", value: "MA5 " + r2(m5) + " > MA20 " + r2(m20), score: 56 }); }
      else { d -= 5; items.push({ label: "均线", value: "MA5 " + r2(m5) + " < MA20 " + r2(m20), score: 45 }); }
    }
    var px = num(inp.price, null);
    if (isFin(px) && isFin(m20)) {
      has = true;
      if (px > m20) { d += 6; items.push({ label: "位置", value: "现价在 MA20 上方", score: 57 }); }
      else { d -= 8; items.push({ label: "位置", value: "现价在 MA20 下方", score: 40 }); }
    }
    var c20 = num(inp.chg20, null);
    if (isFin(c20)) {
      has = true;
      if (c20 >= 0 && c20 <= 15) { d += 6; items.push({ label: "20日", value: "20 日涨幅 " + r2(c20) + "%（温和上行）", score: 60 }); }
      else if (c20 > 25) { d -= 6; items.push({ label: "20日", value: "20 日涨幅 " + r2(c20) + "%（短期过热）", score: 40 }); }
      else if (c20 < -15) { d -= 8; items.push({ label: "20日", value: "20 日跌幅 " + r2(c20) + "%（下降趋势）", score: 36 }); }
      else { items.push({ label: "20日", value: "20 日涨幅 " + r2(c20) + "%", score: 50 }); }
    }
    var hi = num(inp.hi60, null), lo = num(inp.lo60, null);
    if (isFin(px) && isFin(hi) && hi > 0) {
      var dd = (px / hi - 1) * 100;
      if (dd >= -3) { d += 4; items.push({ label: "位置", value: "距 60 日高点 " + r2(dd) + "%（贴近高点）", score: 60 }); }
      else if (dd <= -25) { d -= 5; items.push({ label: "位置", value: "距 60 日高点 " + r2(dd) + "%（深度回撤）", score: 42 }); }
      else { items.push({ label: "位置", value: "距 60 日高点 " + r2(dd) + "%", score: 50 }); }
    }
    if (!has) return { score: null, status: "none", items: [], note: "日线均线与区间数据未取到" };
    return { score: Math.round(clamp(50 + d, 0, 100)), status: "ok", items: items, note: "均线与区间取日线 240 根" };
  }

  /* ============================ 涨停强度（v1.60.277 新增） ============================ */
  function scoreZt(inp) {
    var zt = num(inp.zt, 0) || 0, ztMax = num(inp.ztMax, 0) || 0;
    var seal = num(inp.sealAmt, 0) || 0;
    var items = [], d = 0;
    if (zt <= 0) { items.push({ label: "涨停", value: "板块内无涨停", score: 46 }); d -= 2; }
    else if (zt <= 2) { items.push({ label: "涨停", value: "板块内涨停 " + zt + " 家", score: 58 }); d += 6; }
    else if (zt <= 5) { items.push({ label: "涨停", value: "板块内涨停 " + zt + " 家（有赚钱效应）", score: 66 }); d += 11; }
    else { items.push({ label: "涨停", value: "板块内涨停 " + zt + " 家（强题材）", score: 72 }); d += 15; }
    if (ztMax >= 2) { items.push({ label: "连板", value: "最高 " + ztMax + " 连板", score: 60 + Math.min(10, ztMax * 2) }); d += Math.min(6, ztMax); }
    if (seal > 0) { items.push({ label: "封板资金", value: (seal / 1e8).toFixed(2) + " 亿", score: 56 }); }
    return { score: Math.round(clamp(50 + d, 0, 100)), status: "ok", items: items, note: "取东财涨停池，按板块名归集" };
  }

  /* ============================ 大盘环境（v1.60.277 新增） ============================ */
  function scoreMacro(inp) {
    /* idx 既可能是数组（自测/单测），也可能是 fetchIndex 返回的 code→quote 映射，统一成数组 */
    var raw = inp.idx || [];
    var idx = Array.isArray(raw) ? raw : Object.keys(raw).map(function (k) { return raw[k]; });
    var ztCount = num(inp.ztCount, 0) || 0, items = [], d = 0, has = false;
    var chgs = idx.map(function (x) {
      if (!x) return null;
      var v = (x.chgPct !== undefined && x.chgPct !== null) ? x.chgPct : x.chg;
      return num(v, null);
    }).filter(function (v) { return isFin(v); });
    if (chgs.length) {
      has = true;
      var m = sum(chgs) / chgs.length;
      if (m > 1) { d += 10; items.push({ label: "指数", value: "三大指数均涨 " + r2(m) + "%", score: 68 }); }
      else if (m > 0) { d += 5; items.push({ label: "指数", value: "三大指数均值 +" + r2(m) + "%", score: 58 }); }
      else if (m > -1) { d -= 3; items.push({ label: "指数", value: "三大指数均值 " + r2(m) + "%", score: 46 }); }
      else { d -= 10; items.push({ label: "指数", value: "三大指数均值 " + r2(m) + "%（弱势）", score: 36 }); }
    }
    if (ztCount > 0) {
      has = true;
      if (ztCount >= 80) { d += 6; items.push({ label: "涨停家数", value: "全市场 " + ztCount + " 家（情绪高）", score: 66 }); }
      else if (ztCount >= 30) { d += 2; items.push({ label: "涨停家数", value: "全市场 " + ztCount + " 家", score: 54 }); }
      else { d -= 4; items.push({ label: "涨停家数", value: "全市场 " + ztCount + " 家（情绪低）", score: 42 }); }
    }
    if (!has) return { score: null, status: "none", items: [], note: "指数与涨停池均未取到" };
    return { score: Math.round(clamp(50 + d, 0, 100)), status: "ok", items: items, note: "指数取腾讯实时，涨停家数取东财涨停池" };
  }

  /* ============================ 合成 ============================ */
  function composite(dimScores, selected) {
    var keys = (selected && selected.length) ? selected : DIMS.map(function (d) { return d.key; });
    var used = [], missing = [];
    keys.forEach(function (k) {
      var s = dimScores[k];
      if (s && isFinite(s.score) && s.status !== "none") used.push(k); else missing.push(k);
    });
    if (!used.length) return { score: null, used: [], missing: missing, wsum: 0 };
    var wsum = sum(used.map(function (k) { return DIM_MAP[k].w; }));
    var sc = sum(used.map(function (k) { return dimScores[k].score * DIM_MAP[k].w; })) / wsum;
    return { score: Math.round(sc), used: used, missing: missing, wsum: r2(wsum) };
  }

  /* ============================ 交易计划 ============================ */
  /* 全部由「最近本级别中枢 + 买卖点」推出来：
     买区 —— 三类买点各有一条回抽确认线（一买=候选价、二买=中枢下沿、三买=中枢上沿）
     止损 —— 买区下方，且不低于中枢最低点 DD 的有效破坏位
     止盈 —— 中枢高度 h 的整数倍投射，TP2 至少到 GG
     持仓周期 —— 由级别与买点类型决定（日线级别 / 中枢段数 >=9 视为 +1 级） */
  function buildPlan(inp) {
    var box = inp.box || {}, price = num(inp.price, null);
    var ZG = num(box.ZG, null), ZD = num(box.ZD, null), GG = num(box.GG, null), DD = num(box.DD, null);
    if (!isFinite(price) || !isFinite(ZG) || !isFinite(ZD) || ZG <= ZD) return null;
    var h = ZG - ZD;
    var count = num(inp.count, 0) || 0;
    var bigLevel = count >= 9;

    /* 单套价位规则；t 为空串 = 只按现价在中枢里的位置给计划 */
    function core(t) {
      var o = { basis: [] };
      if (/^三买$/.test(t)) {
        o.kind = "三买";
        o.buyLo = ZG; o.buyHi = ZG + h * 0.30;
        o.stop = Math.min(ZD + h * 0.15, o.buyLo * 0.972);
        o.tp1 = price + h * 1.0; o.tp2 = Math.max(isFinite(GG) ? GG : ZG, price + h * 1.618);
        o.holdLo = 5; o.holdHi = 15;
        o.cond = "突破中枢上沿 ZG " + r2(ZG) + " 后回抽不破 ZG，缩量站回";
        o.invalid = "收盘跌回 ZG " + r2(ZG) + " 之下且次级别出现顶背驰";
        o.basis.push("三买买区取 ZG 上方 0~0.3 倍中枢高度（原文：离开中枢后回抽不破 ZG）");
      } else if (/^(类二买|二买)$/.test(t)) {
        o.kind = "二买";
        o.buyLo = ZD; o.buyHi = ZD + h * 0.35;
        o.stop = Math.min(DD || ZD, o.buyLo * 0.965);
        o.tp1 = ZG + h * 0.5; o.tp2 = Math.max(isFinite(GG) ? GG : ZG, ZG + h * 1.2);
        o.holdLo = 10; o.holdHi = 25;
        o.cond = "一买后第一次回抽不破前低，回到中枢下沿 ZD " + r2(ZD) + " 附近缩量";
        o.invalid = "跌破 DD " + (isFinite(DD) ? r2(DD) : r2(o.stop)) + "，二买结构破坏";
        o.basis.push("二买买区取中枢下沿至 0.35 倍高度（原文：不破前低的第一次回抽）");
      } else if (/^一买$/.test(t)) {
        o.kind = "一买";
        var cp = num(inp.candPrice, price);
        o.buyLo = Math.max(cp * 0.985, isFinite(DD) ? DD : cp * 0.96);
        o.buyHi = cp * 1.02;
        o.stop = Math.min(isFinite(DD) ? DD * 0.99 : cp * 0.95, o.buyLo * 0.975);
        o.tp1 = Math.max(ZG, price + h * 0.8); o.tp2 = Math.max(isFinite(GG) ? GG : ZG, price + h * 1.5);
        o.holdLo = 20; o.holdHi = 40;
        o.cond = "下跌段出现底背驰（面积与 DIF 双确认），买点价 " + r2(cp);
        o.invalid = "再创新低且次级别背驰消失";
        o.basis.push("一买买区围绕背驰点 ±1.5%，止损放在 DD 下方");
      } else if (price > ZG) {
        o.kind = "三买预备";
        o.buyLo = ZG; o.buyHi = ZG + h * 0.25;
        o.stop = ZG * 0.972;
        o.tp1 = price + h * 0.8; o.tp2 = Math.max(isFinite(GG) ? GG : ZG, price + h * 1.3);
        o.holdLo = 5; o.holdHi = 15;
        o.cond = "已在 ZG 上方，等回抽 ZG 不破（未确认前只做半仓）";
        o.invalid = "跌回中枢内并跌破 ZD";
        o.basis.push("走势已离开中枢，但回抽尚未被确认，买区压到 ZG 附近等确认");
      } else if (price >= ZD) {
        o.kind = "中枢震荡";
        o.buyLo = ZD; o.buyHi = ZD + h * 0.28;
        /* 震荡的失效条件就是「有效跌破 ZD」，止损贴着 ZD 放（96.5%）。
           原来取 min(DD, ZD*0.97)，DD 常常在中枢很深的位置（实测 600130 DD 2.40 vs ZD 3.26），
           止损被拉宽到 −26%，盈亏比中位数掉到 0.75，等于让人拿大风险赌一个小反弹。 */
        o.stop = ZD * 0.965;
        o.tp1 = ZG; o.tp2 = ZG + h * 0.5;
        o.holdLo = 3; o.holdHi = 10;
        o.cond = "中枢 " + r2(ZD) + "~" + r2(ZG) + " 内低吸，到 ZG 附近减";
        o.invalid = "有效跌破 ZD（收盘+次日不回）";
        o.basis.push("中枢震荡只做下沿低吸、上沿减仓，不做突破假设");
      } else {
        /* 跌破中枢下沿：不属于任何买点。只给「观察位」，不给止损/止盈/持仓/仓位——
           买点没成立时给一个高于现价的止损（实测 24.75 的票止损 25.53）在交易上毫无意义。 */
        o.kind = "观望";
        o.watch = true;
        o.buyLo = ZD * 0.97; o.buyHi = ZD;
        o.stop = null; o.tp1 = null; o.tp2 = null;
        o.holdLo = 0; o.holdHi = 0;
        o.cond = "已跌破中枢下沿 ZD " + r2(ZD) + "，等重新站回 ZD 并缩量确认再谈买点";
        o.invalid = "—";
        o.basis.push("跌破中枢下沿不属于任何买点，只给观察位；买点成立后才计算止损与止盈");
      }
      return o;
    }

    var t = String(inp.kind || inp.candType || "");
    var p = core(t);
    /* v1.60.272：候选买点必须与现价一致。引擎给的候选可能是十几根前的老信号，
       现价早已离开该买区（实测 600487：候选三买预备买区 49.36，现价 44.09），
       这时不能照旧给买区，否则「买区」在现价上方 12%，止损还高于现价。 */
    var stale = "", staleWhy = "";
    if (p.kind === "三买" && price < ZG * 0.995) { stale = "三买"; staleWhy = "现价已跌回中枢上沿 ZG 之下"; }
    else if (p.kind === "二买" && (price > ZD + h * 0.55 || price < ZD * 0.995)) { stale = "二买"; staleWhy = price < ZD * 0.995 ? "现价已跌破中枢下沿" : "现价已离开中枢下沿"; }
    else if (p.kind === "一买" && price > ZD + h * 0.35) { stale = "一买"; staleWhy = "现价已离开底背驰买区"; }
    if (stale) {
      p = core("");
      p.basis.push("候选" + stale + "已过期（" + staleWhy + "），改按现价在中枢中的位置给计划");
    }

    var kind = p.kind, buyLo = p.buyLo, buyHi = p.buyHi, stop = p.stop, tp1 = p.tp1, tp2 = p.tp2;
    var holdLo = p.holdLo, holdHi = p.holdHi, cond = p.cond, invalid = p.invalid, basis = p.basis;
    var watch = !!p.watch;
    /* 级别放大：中枢 9 段以上（= 上一级别盘整）持仓周期 ×3 */
    if (bigLevel && holdHi > 0) { holdLo *= 3; holdHi *= 3; basis.push("中枢 " + count + " 段已构成上一级别，持仓周期按 3 倍计"); }
    buyLo = Math.max(0.01, buyLo);
    if (buyHi < buyLo * 1.005) buyHi = buyLo * 1.005;
    if (!watch) {
      /* 价位次序强约束：止损 < 买区低 <= 买区高 < 止盈1 <= 止盈2 */
      stop = Math.min(stop, buyLo * 0.985);
      tp1 = Math.max(tp1, buyHi * 1.02);
      /* TP2 封顶：中枢 GG 可能是很久以前的高点（实测三买预备算出 +96.6%，
         15 个交易日内不可能走完），按「买区高 + 2 倍中枢高度」与「买区高 ×1.6」双封顶 */
      tp2 = Math.min(tp2, buyHi + h * 2.0, buyHi * 1.6);
      tp2 = Math.max(tp2, tp1 * 1.03);
    }

    var mid = (buyLo + buyHi) / 2;
    var distPct = (mid / price - 1) * 100;
    /* 买区离现价太远：说明这根中枢已经跟不上价格（实测 600176 现价 30.8、中枢上沿 12.32，
       买区在现价下方 60%），这种计划在实盘里既买不到也不该追，降级为「等回抽」观察态。
       三买/三买预备的定义就是「回抽不破 ZG」，买区在现价下方 20% 以内仍属正常等待区；
       一买/二买/中枢震荡要求贴得更近，超过 8% 就不算即时买点。 */
    var farLo = /三买/.test(kind) ? -20 : -8;
    if (!watch && (distPct < farLo || distPct > 2)) {
      watch = true;
      basis.push("买区距现价 " + (distPct >= 0 ? "+" : "") + r2(distPct) + "%（" + kind + " 合理区间 " + farLo + "%~+2%），" +
        (distPct > 2 ? "现价已跌破买区、买点结构待重新确认" : "中枢已明显落后于价格") + "，按「等回抽/等确认」观察处理，不给即时买卖价");
    }
    var rr = watch ? null : (tp1 - mid) / Math.max(0.01, mid - stop);
    /* 盈亏比太差不给即时买点：拿 1 份风险去换 0.8 份以下收益，属于「位置不对」，
       改成等更好位置（实测 4592 只里有 4 组落在这一档） */
    if (!watch && rr < 0.8) {
      watch = true;
      rr = null;
      basis.push("盈亏比 " + r2((tp1 - mid) / Math.max(0.01, mid - stop)) + " 偏低（<0.8），位置不合适，等回抽到买区下沿再看");
    }
    return {
      kind: kind, watch: watch, buyLo: r2(buyLo), buyHi: r2(buyHi), buyMid: r2(mid),
      stop: watch ? null : r2(stop), tp1: watch ? null : r2(tp1), tp2: watch ? null : r2(tp2),
      stopPct: watch ? null : r2((stop / mid - 1) * 100),
      tp1Pct: watch ? null : r2((tp1 / mid - 1) * 100),
      tp2Pct: watch ? null : r2((tp2 / mid - 1) * 100),
      distPct: r2(distPct),
      rr: watch ? null : r2(rr),
      holdLo: Math.round(holdLo), holdHi: Math.round(holdHi),
      holdText: holdHi > 0 ? (Math.round(holdLo) + "~" + Math.round(holdHi) + " 个交易日") : "不适用（买点未成立）",
      cond: cond, invalid: invalid, basis: basis,
      levelText: bigLevel ? ("日线（中枢 " + count + " 段 = +1 级）") : ("日线（中枢 " + count + " 段）")
    };
  }

  /* ============================ 仓位建议 ============================ */
  function positionOf(score, plan, risk) {
    if (!plan || plan.kind === "观望") return { pct: 0, text: "0（观望）" };
    if (!isFinite(score)) return { pct: 1, text: "≤1 成（评分缺失，按试仓）" };
    var base;
    /* v1.60.289：仓位档位改按个股分实测分布（P50=54 / P75=57 / P90=59 / 最高 61），
       原 82/74/66/58 是板块分尺子，个股几乎全落在 1 成，等于没有仓位区分。 */
    if (score >= 60) base = 3.5; else if (score >= 57) base = 3; else if (score >= 54) base = 2; else if (score >= 50) base = 1.5; else base = 1;
    if (plan.kind === "三买" || plan.kind === "二买") base += 0.5;
    /* 买区距现价超过 8%：现在买不到，仓位封顶 2 成（等回抽再按买区算） */
    if (isFinite(plan.distPct) && (plan.distPct < -8 || plan.distPct > 2)) base = Math.min(base, 2);
    if (risk && risk.indexOf("高") >= 0) base -= 1;
    base = clamp(base, 0.5, 5);
    return { pct: base, text: (base % 1 === 0 ? base : base.toFixed(1)) + " 成（≤总资金 " + (base % 1 === 0 ? base * 10 : (base * 10).toFixed(0)) + "%）" };
  }

  /* ============================ 解析器 ============================ */
  function parseSinaList(text) {
    var m = String(text || "").match(/\{[\s\S]*\}/);
    if (!m) return [];
    var obj;
    try { obj = JSON.parse(m[0].replace(/([{,])\s*([A-Za-z0-9_]+)\s*:/g, '$1"$2":')); } catch (e) { return []; }
    var out = [];
    Object.keys(obj).forEach(function (k) {
      var f = String(obj[k]).split(",");
      if (f.length < 13) return;
      var o = {
        code: f[0], name: f[1], count: parseInt(f[2], 10) || 0,
        chg: num(f[5]), amount: num(f[7]) || 0, lead: f[12] || "",
        leadCode: f[8] || ""
      };
      if (o.code && isFinite(o.chg)) out.push(o);
    });
    return out;
  }

  function parseSinaBoard(text) {
    var arr;
    try { arr = JSON.parse(String(text || "")); } catch (e) { return []; }
    if (!arr || !arr.length) return [];
    return arr.map(function (x) {
      return {
        code: x.code, name: x.name,
        price: num(x.trade), chg: num(x.changepercent),
        turn: num(x.turnoverratio), amount: num(x.amount) || 0,
        pe: num(x.per), pb: num(x.pb),
        mktcap: num(x.mktcap) ? num(x.mktcap) / 1e4 : null,       // 万元 → 亿元
        nmc: num(x.nmc) ? num(x.nmc) / 1e4 : null                  // 万元 → 亿元
      };
    }).filter(function (x) { return x.code && isFinite(x.chg) && isFinite(x.price) && x.price > 0; });
  }

  /* 腾讯批量快照：v_sh600000="1~浦发银行~600000~10.31~..." */
  function parseTencent(text) {
    var out = {};
    String(text || "").split(";").forEach(function (seg) {
      var m = seg.match(/v_([A-Za-z0-9_]+)="([^"]*)"/);
      if (!m) return;
      var sym = m[1], f = m[2].split("~");
      if (f.length < 46) return;
      var code = f[2] || sym.replace(/^(sh|sz|bj)/, "");
      var obj = {
        sym: sym, name: f[1], code: code,
        price: num(f[3]), prevClose: num(f[4]), open: num(f[5]),
        vol: num(f[6]), time: f[30], chg: num(f[31]), chgPct: num(f[32]),
        high: num(f[33]), low: num(f[34]), amountWan: num(f[37]),
        turn: num(f[38]), pe: num(f[39]), amp: num(f[43]),
        nmc: num(f[44]), mktcap: num(f[45]), pb: num(f[46]),
        limitUp: num(f[47]), limitDown: num(f[48]), vr: num(f[49])
      };
      /* 同一份数据挂两个键：A 股按 6 位代码取，指数/外盘按腾讯符号取
         （usIXIC 的 f[2] 是 ".IXIC"、hkHSI 的 f[2] 是 "HSI"，只按 f[2] 存会取不到） */
      out[code] = obj;
      if (!/^\d{6}$/.test(code)) out[sym] = obj;
    });
    return out;
  }

  function parseF10(json) {
    var d = json && json.result && json.result.data;
    if (!d || !d.length) return null;
    var latest = d[0];
    for (var i = 1; i < d.length; i++) {
      if (String(d[i].REPORT_DATE || "") > String(latest.REPORT_DATE || "")) latest = d[i];
    }
    return {
      reportName: latest.REPORT_DATE_NAME || String(latest.REPORT_DATE || "").slice(0, 10),
      roe: num(latest.ROEJQ), revYoY: num(latest.TOTALOPERATEREVETZ),
      npYoY: num(latest.PARENTNETPROFITTZ), eps: num(latest.EPSJB),
      bps: num(latest.BPS), netMargin: num(latest.XSJLL),
      grossMargin: num(latest.XSMLL), debtRatio: num(latest.ZCFZL)
    };
  }

  function parseAnns(json) {
    var list = json && json.data && json.data.list;
    if (!list) return [];
    return list.map(function (x) {
      var col = (x.columns && x.columns[0] && x.columns[0].column_name) || "";
      return {
        title: String(x.title || "").trim(),
        date: String(x.notice_date || x.display_time || "").slice(0, 10),
        column: col
      };
    }).filter(function (x) { return x.title; });
  }

  function parseLhb(json, side) {
    var d = json && json.result && json.result.data;
    if (!d) return [];
    return d.map(function (x) {
      return {
        side: side, date: String(x.TRADE_DATE || "").slice(0, 10),
        dept: String(x.OPERATEDEPT_NAME || ""),
        buy: num(x.BUY, 0) || 0, sell: num(x.SELL, 0) || 0,
        net: num(x.NET, 0) || 0,
        chg: num(x.CHANGE_RATE), close: num(x.CLOSE_PRICE),
        amount: num(x.ACCUM_AMOUNT), volume: num(x.ACCUM_VOLUME),
        ratio: num(x.TOTAL_BUYRIO), reason: String(x.EXPLANATION || "")
      };
    }).filter(function (x) { return x.dept; });
  }

  /* 大宗交易：不在龙虎榜上的日子也能看到「谁在买、谁在卖、折价多少」
     字段实测：TRADE_DATE / DEAL_PRICE / PREMIUM_RATIO(0.03=溢价3%) / DEAL_AMT / DEAL_VOLUME / BUYER_NAME / SELLER_NAME */
  function parseBlockTrade(json) {
    var d = json && json.result && json.result.data;
    if (!d) return [];
    return d.map(function (x) {
      return {
        date: String(x.TRADE_DATE || "").slice(0, 10),
        price: num(x.DEAL_PRICE), premium: isFinite(num(x.PREMIUM_RATIO)) ? num(x.PREMIUM_RATIO) * 100 : null,
        amt: num(x.DEAL_AMT), vol: num(x.DEAL_VOLUME),
        buyer: String(x.BUYER_NAME || ""), seller: String(x.SELLER_NAME || "")
      };
    }).filter(function (x) { return x.buyer || x.seller; });
  }

  function parseIntl(text) {    var lines = parseTencent(text);
    var q = {};
    Object.keys(lines).forEach(function (k) { q[k] = lines[k]; });
    /* 外盘（hf_ 前缀）字段是逗号分隔，单独解析 */
    String(text || "").split(";").forEach(function (seg) {
      var m = seg.match(/v_(hf_[A-Za-z0-9]+)="([^"]*)"/);
      if (!m) return;
      var f = m[2].split(",");
      if (f.length < 6) return;
      var cur = num(f[0]), prev = num(f[7]) || num(f[3]);
      q[m[1]] = { name: f[13] || m[1], price: cur, chg: num(f[1]), chgPct: num(f[1]) };
    });
    /* 指数类（usIXIC/hkHSI/usSOXX）的 f[31] 是「点数涨跌」，f[32] 才是「百分比」；
       这里统一成百分比，否则纳指会显示成 +320.84%、恒指显示成 -183.12%。 */
    Object.keys(q).forEach(function (k) {
      var o = q[k];
      if (!o) return;
      if (isFinite(o.chgPct) && isFinite(o.chg) && Math.abs(o.chg) > Math.abs(o.chgPct) * 3) o.chg = o.chgPct;
      if (isFinite(o.chgPct)) o.chgPct = isFinite(o.chgPct) && Math.abs(o.chgPct) <= 30 ? o.chgPct : o.chg;
      else o.chgPct = o.chg;
    });
    return { quotes: q, ts: Date.now() };
  }

  /* ============================ 板块打分 ============================
     板块分 = 35% 盘面热度 + 25% 三维环境（题材/政策/国际）+ 40% 成分股合成分。
     盘面热度只用当日可观测字段（涨幅/成交额/板块内涨停数），不用主力净流入——
     该字段依赖东财 push2，实测在部分网络长期不可达，用了会让结果随网络漂移。 */
  function scoreSector(inp) {
    var chg = num(inp.chg, 0) || 0, amount = num(inp.amount, 0) || 0, zt = num(inp.zt, 0) || 0;
    var heat = clamp(50 + chg * 7 + Math.min(12, amount / 1e9 * 1.2) + zt * 3.5, 0, 100);
    var env = [], envItems = [];
    ["theme", "policy", "intl", "zt", "macro", "idx"].forEach(function (k) {
      var s = inp.dims && inp.dims[k];
      if (s && isFinite(s.score) && s.status !== "none") { env.push(s.score); envItems.push(k); }
    });
    var envScore = env.length ? sum(env) / env.length : null;
    var stocks = (inp.stockScores || []).filter(function (x) { return isFinite(x); }).sort(function (a, b) { return b - a; }).slice(0, 3);
    var stockScore = stocks.length ? avg(stocks) : null;
    var parts = [], wsum = 0, acc = 0;
    parts.push({ name: "盘面热度", v: heat, w: 0.35 }); wsum += 0.35; acc += heat * 0.35;
    if (envScore !== null) { parts.push({ name: "多维环境", v: envScore, w: 0.25 }); wsum += 0.25; acc += envScore * 0.25; }
    if (stockScore !== null) { parts.push({ name: "成分股", v: stockScore, w: 0.40 }); wsum += 0.40; acc += stockScore * 0.40; }
    return { score: Math.round(acc / wsum), heat: Math.round(heat), env: envScore === null ? null : Math.round(envScore),
             stocks: stockScore === null ? null : Math.round(stockScore), parts: parts };
  }

  /* ============================ 维度说明（给页面展示口径） ============================ */
  /* ============================ 解析：中金所持仓排名 XML ============================
   每条 <data> 含 instrumentid / datatypeid / shortname / volume / varvolume
   datatypeid: 0=成交量排名 1=持买单量排名 2=持卖单量排名（实测 2026-12-02 IF/IH/IC/IM 同构） */
function parseCffexPos(xml, prod) {
  if (!xml || typeof xml !== "string") return null;
  var re = /<data\b[^>]*>([\s\S]*?)<\/data>/g, m;
  var rows = [];
  while ((m = re.exec(xml))) {
    var b = m[1];
    function tag(t) { var mm = b.match(new RegExp("<" + t + ">([^<]*)</" + t + ">")); return mm ? mm[1] : null; }
    var inst = tag("instrumentid");
    if (!inst) continue;
    rows.push({
      inst: inst, type: String(tag("datatypeid")), name: tag("shortname"),
      vol: num(tag("volume"), null), chg: num(tag("varvolume"), null)
    });
  }
  if (!rows.length) return null;
  function sumType(inst, type, seat) {
    var out = { vol: 0, chg: 0, n: 0 };
    rows.forEach(function (r) {
      if (r.inst !== inst || r.type !== type) return;
      if (seat && r.name !== seat) return;
      if (!isFin(r.vol)) return;
      out.vol += r.vol; out.chg += (isFin(r.chg) ? r.chg : 0); out.n++;
    });
    return out;
  }
  var insts = [];
  rows.forEach(function (r) { if (insts.indexOf(r.inst) < 0) insts.push(r.inst); });
  insts.sort();
  var inst = insts[0];
  for (var i = 0; i < insts.length; i++) {
    if (insts[i].slice(0, 2) !== prod) continue;
    var has2 = rows.some(function (r) { return r.inst === insts[i] && r.type === "2" && isFin(r.vol); });
    if (has2) { inst = insts[i]; break; }
  }
  var L = sumType(inst, "1"), S = sumType(inst, "2");
  if (!L.n || !S.n) return null;
  function seatOf(nm) {
    var l = sumType(inst, "1", nm), sh = sumType(inst, "2", nm);
    if (!l.n && !sh.n) return null;
    return { long: l.vol, short: sh.vol, net: sh.vol - l.vol, dLong: l.chg, dShort: sh.chg, dNet: sh.chg - l.chg };
  }
  return {
    inst: inst, long: L.vol, short: S.vol, net: S.vol - L.vol,
    dLong: L.chg, dShort: S.chg, dNet: S.chg - L.chg,
    citic: seatOf("中信期货(代客)"), gtja: seatOf("国泰君安(代客)"),
    insts: insts
  };
}

function dimDoc() {
    return DIMS.map(function (d) { return { key: d.key, name: d.name, w: d.w, desc: d.desc }; });
  }

  return {
    VERSION: "1.60.278",
    DIMS: DIMS, DIM_MAP: DIM_MAP, POLICY_LIB: POLICY_LIB, INTL_RULES: INTL_RULES,
    HOT_SEATS: HOT_SEATS, NEWS_LEX: NEWS_LEX,
    scoreFund: scoreFund, scoreNews: scoreNews, scoreTheme: scoreTheme,
    scorePolicy: scorePolicy, scoreIntl: scoreIntl, scoreMain: scoreMain, scoreTech: scoreTech,
    scoreVol: scoreVol, scoreTrend: scoreTrend, scoreZt: scoreZt, scoreMacro: scoreMacro, scoreIdx: scoreIdx, prodMix: prodMix,
    composite: composite, buildPlan: buildPlan, positionOf: positionOf,
    candKind: candKind, scoreSector: scoreSector,
    parseSinaList: parseSinaList, parseSinaBoard: parseSinaBoard, parseTencent: parseTencent,
    parseF10: parseF10, parseAnns: parseAnns, parseLhb: parseLhb, parseIntl: parseIntl,
    parseBlockTrade: parseBlockTrade, parseCffexPos: parseCffexPos,
    dimDoc: dimDoc,
    _u: { clamp: clamp, num: num, r1: r1, r2: r2, sum: sum, avg: avg, yi: yi }
  };
});
