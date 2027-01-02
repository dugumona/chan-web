/* v1.60.329 页面拆包：帮助指南（原 index.html 内 viewGuide，77KB）外置到本文件。
   解析到本脚本时 #viewGuide 已存在，同步注入，保证后续脚本绑定时元素已在；
   用模板字面量保存原样 HTML，便于包检/回归直接做文本断言。 */
window.__GUIDE_HTML = `

  <div class="sub-head"><button class="sub-back" data-back="more">← 返回更多</button><span class="more-note" style="margin:0">使用指南 · 低频参考</span></div>

  <div class="view-hero hero-guide">
    <div class="vh-badge"><b>帮</b><small>帮助</small></div>
    <div class="vh-copy">
      <div class="vh-kicker">打法 · 词典</div>
      <div class="vh-title">指南</div>
      <div class="vh-desc">第一次用先看 ⑲ 完整流程；结论看不懂再查 ⑱ 词典；3号怎么点看 ① 操作指南。</div>
      <div class="vh-steps"><span>⑲ 流程</span><span>⑱ 词典</span><span>① 3号用法</span></div>
    </div>
  </div>

  <div class="card">
    <h2 id="g0">读前白话：三分钟看懂这套东西在干什么</h2>
    <div style="font-size:12px;line-height:1.85;color:#333">

      <div style="background:#f1f6fe;border-left:3px solid #1558b0;border-radius:6px;padding:8px 10px;margin-bottom:12px;color:#1a56a0">
        这一节不带公式，全用大白话。<b>如果只想知道「这页在讲什么、我该看哪块」</b>，看这里就够；想核对定义再往后翻。
      </div>

      <div class="rule"><b>一根K线 ＝ 一天里多空打架留下的脚印</b><br>
        红的是收得比开得高（多方赢），绿的是收得比开得低（空方赢）。单看一根没意义，要看脚印连起来往哪个方向走。</div>

      <div class="rule"><b>分型 ＝ 打架打出一个转折</b><br>
        连着三根K线，中间那根最高、两边都低 → <b>顶分型</b>，往上顶不动了；中间那根最低、两边都高 → <b>底分型</b>，往下砸不动了。就爬山到山顶、踩水到水底那一下。</div>

      <div class="rule"><b>笔 ＝ 一次像样的上涨或下跌</b><br>
        从底分型连到顶分型（或反过来），中间不许掺别的转折。相当于「一口气能走完的一段路」。</div>

      <div class="rule"><b>线段 ＝ 几笔连成的一条坡</b><br>
        至少三笔，方向一致、有重叠。上坡就是上坡，中途喘两下不改方向。线段比笔更稳，不容易被一两根K线搞变形。</div>

      <div class="rule"><b>中枢 ＝ 多空谁也赢不了的那段价格带</b><br>
        最好记的比喻是<b>菜市场讨价还价</b>：买家卖家在一个区间里来回拉，上不去也下不来。这个区间的<b>上沿叫 ZG、下沿叫 ZD</b>，中枢就是「僵持区」。分析页里「中枢 N 个」指的就是这些僵持区。</div>

      <div class="rule"><b>走势类型 ＝ 僵持区在往上挪还是往下挪</b><br>
        中枢一个比一个高 → <b>上涨趋势</b>；一个比一个低 → <b>下跌趋势</b>；只有一个中枢横着磨 → <b>盘整</b>。这就是缠论对「趋势」的定义，比看均线实在。</div>

      <div class="rule"><b>背驰 ＝ 跑得比上次远，但喘得更凶</b><br>
        价格创了新高（新低），推动它的力气（MACD 面积）却比上一次小。就像人跑得更远、喘得更厉害 → 后继乏力。<b>背驰不等于马上反转</b>，它只说明「这一波快到头了」。</div>

      <div class="rule"><b>三类买卖点 ＝ 三种「力气耗尽」的位置</b><br>
        <b>一买</b>：跌到底、第一次力气明显不足。位置最低也最险，全靠背驰判。<br>
        <b>二买</b>：反弹后回踩，<b>不破前低</b>——比一买安全，因为前低已经被验证过一次。<br>
        <b>三买</b>：突破中枢上沿后回踩，<b>不跌回中枢里</b>——趋势确认了再上车。<br>
        卖点反过来：一卖、二卖、三卖。</div>

      <div class="rule"><b>级别 ＝ 同一套结构在放大镜下重复</b><br>
        5分钟、30分钟、日线、周线，看到的都是「分型 → 笔 → 线段 → 中枢」这一套，只是尺度不同。<br>
        <b>口诀：大级别定方向，小级别定位置。</b>日线在涨，才去 30 分钟找买点；日线在跌，30 分钟的买点多半是反弹陷阱。</div>

      <div class="rule"><b>那为什么还要学道氏、江恩、波浪？</b><br>
        缠论解决的是<b>结构在哪</b>（图上的位置）；<b>道氏</b>管趋势到底确认没确认，<b>江恩</b>提醒时间也会到点，<b>波浪</b>给一个「现在是第几浪」的节奏感。四家说法不同，指向常常一致——一致的地方才是概率高的地方。分别见 ⑫ ⑬ ⑭ 节，牛熊怎么划见 ⑮ 节。</div>
    </div>
  </div>

  <div class="card">
    <h2 id="guideIndex">指南目录（点一下就跳过去）</h2>
    <div style="font-size:12px;line-height:1.95;color:#333">
      <div><a href="#g0" style="color:#1558b0;text-decoration:none"><b>读前白话</b></a><span style="color:#666"> —— 不带公式的大白话总览，先看这节</span></div>
      <div><a href="#g1" style="color:#1558b0;text-decoration:none"><b>① 操作指南</b></a><span style="color:#666"> —— 六个页面各管什么，T+0 和 3号卡怎么用</span></div>
      <div><a href="#g2" style="color:#1558b0;text-decoration:none"><b>② 形态学</b></a><span style="color:#666"> —— K线怎么一步步算到中枢，纯几何</span></div>
      <div><a href="#g3" style="color:#1558b0;text-decoration:none"><b>③ 动力学</b></a><span style="color:#666"> —— 看力气够不够，靠 MACD 面积比背驰</span></div>
      <div><a href="#g4" style="color:#1558b0;text-decoration:none"><b>④ 买卖点与区间套</b></a><span style="color:#666"> —— 哪里进哪里出，怎么用小级别确认</span></div>
      <div><a href="#g5" style="color:#1558b0;text-decoration:none"><b>⑤ 同级别分解</b></a><span style="color:#666"> —— 把乱行情切成一段段处理</span></div>
      <div><a href="#g6" style="color:#1558b0;text-decoration:none"><b>⑥ 成交量</b></a><span style="color:#666"> —— 量和价要往同一个方向使劲</span></div>
      <div><a href="#g7" style="color:#1558b0;text-decoration:none"><b>⑦ 走势必完美</b></a><span style="color:#666"> —— 走势只有趋势和盘整两种</span></div>
      <div><a href="#g8" style="color:#1558b0;text-decoration:none"><b>⑧ 中枢震荡与背驰</b></a><span style="color:#666"> —— 横着怎么高抛低吸，背了怎么用</span></div>
      <div><a href="#g9" style="color:#1558b0;text-decoration:none"><b>⑨ 缺口</b></a><span style="color:#666"> —— 跳空的空档算强还是陷阱</span></div>
      <div><a href="#g10" style="color:#1558b0;text-decoration:none"><b>⑩ 公式速查</b></a><span style="color:#666"> —— 所有能算的数都抄这页</span></div>
      <div><a href="#g11" style="color:#1558b0;text-decoration:none"><b>⑪ T+0 日内回转</b></a><span style="color:#666"> —— 有底仓才做T，收盘数量必须还原</span></div>
      <div><a href="#g12" style="color:#1558b0;text-decoration:none"><b>⑫ 道氏理论</b></a><span style="color:#666"> —— 趋势确认了没有，不猜顶底</span></div>
      <div><a href="#g13" style="color:#1558b0;text-decoration:none"><b>⑬ 江恩理论</b></a><span style="color:#666"> —— 什么时候会转折，只留三条能用的</span></div>
      <div><a href="#g14" style="color:#1558b0;text-decoration:none"><b>⑭ 波浪理论</b></a><span style="color:#666"> —— 现在是主升还是最后一冲</span></div>
      <div><a href="#g15" style="color:#1558b0;text-decoration:none"><b>⑮ 牛熊划分</b></a><span style="color:#666"> —— 中枢一个个抬高才是牛</span></div>
      <div><a href="#g16" style="color:#1558b0;text-decoration:none"><b>⑯ 位置测算</b></a><span style="color:#666"> —— 填高低点，自动出八分法与斐波那契价位</span></div>
      <div><a href="#g17" style="color:#1558b0;text-decoration:none"><b>⑰ 级别自动配套</b></a><span style="color:#666"> —— 选日线＝周线定方向 + 30分钟定买卖点</span></div>
      <div><a href="#g18" style="color:#1558b0;text-decoration:none"><b>⑱ 结论怎么读</b></a><span style="color:#666"> —— 可试单、等回踩、观望、强共振……每个结论的人话解释</span></div>
      <div><a href="#g19" style="color:#1558b0;text-decoration:none"><b>⑲ 从选股到买卖点</b></a><span style="color:#666"> —— 一套完整的软件操作流程，照着点就行</span></div>
    </div>
  </div>

  <div class="card">
    <h2 id="g1">① 操作指南（每块怎么用）</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：底部只有六个页面：<b>分析 / 选股 / 持仓 / 复盘 / 台账 / 更多</b>。T+0 和 3号不是独立页面，它们是嵌在结果里的卡。<br><b>第一次用，直接看 ⑲ 从选股到买卖点</b>，那里有一套照着点的完整流程；看不懂结论名，翻 ⑱ 结论怎么读。</div>
    <div style="font-size:12px;line-height:1.85;color:#333">
      <div style="font-weight:700;color:#8e0000;margin-bottom:3px">分析</div>
      <div>直接输代码或名称（A股 601398 / 工商银行 / gsyh，港股 hk00700），点「拉取行情并分析」；离线样例入口已移除，分析统一走真实在线行情。<br>
      默认「自动配级别」会跑<b>大级别定方向 → 交易级别 → 小级别定买卖点</b>；结果页现在固定是：<b>3号结构解读第一张 → 选股联动复核（从选股进来时才有）→ 操作结论 → 详细分析</b>。想要自定义联立，切「级别联立」勾 2~8 个级别。</div>

      <div style="font-weight:700;color:#8e0000;margin:10px 0 3px">选股</div>
      <div>「刷新板块榜」看今天哪些方向热；「扫描并生成操作建议」支持全市场 / 热门板块 / 自定义代码，逐只算日线结构，给出买点徽标、公式结论、买入区间、止损、止盈、周期、仓位。每条候选下面有「加入持仓」，一点就带着现价跳到持仓页；点「分析 ›」会把选股同周期、同根数带回分析页做联动复核。</div>

      <div style="font-weight:700;color:#8e0000;margin:10px 0 3px">战法</div>
      <div>内置书上的 <b>14 个战法</b>（战法1 竞价选股 … 战法14 换手捉妖），每个都把书页的操作分解<b>逐步摊开</b>：硬判（✔/✘）是书上写死的、对照（—）只摆实测值、执行是你自己下单的动作。勾好战法、填池子、点扫描即可；战法1 / 10 / 14 含竞价与分时口径，要 9:25 后跑。第三张卡是<b>竞价流水线</b>：9:15 试盘池 → 9:25 高开保留 → 9:30 竞价精选，三段自动跑，也能手动补跑。表格化讲解见 ⑳ 战法指南。</div>

      <div style="font-weight:700;color:#8e0000;margin:10px 0 3px">持仓</div>
      <div>登记买入后点「拉现价刷新盈亏」，按现价算浮盈浮亏；点某条的「平仓」输卖出价结算，顶部会统计胜率。数据都存在本机。</div>

      <div style="font-weight:700;color:#8e0000;margin:10px 0 3px">复盘</div>
      <div>先点「联网刷新盘面数据」把上证收盘、昨日最低、成交额、黄金原油拉下来（结果自动保存，下次进来还在），再点「生成复盘与次日展望」。下面是情景推演、规则库、今日标的库。复盘结果页第一张是 3号「复盘副驾」，用「复盘 / 最近复盘 / 生成四段复盘」这套文案，不和分析页混用。<br>本轮起，热门板块候选股与下方标的库每只票都标了<b>所属板块</b>（来自板块榜成分或东财 f127，取不到写「板块未取到」），旁边多一个<b>「分析 ›」</b>：一点就把代码带回分析页、按同口径日线自动拉取并分析，不用手抄代码。</div>

      <div style="font-weight:700;color:#8e0000;margin:10px 0 3px">台账</div>
      <div>信号登记与状态追踪。登记一笔「触发价 / 止损 / 目标」，到点后手动标成立或失效，用来算这套判断的胜率。</div>

      <div style="font-weight:700;color:#8e0000;margin:10px 0 3px">更多</div>
      <div>日常不交易时再进来：<b>常用入口</b>（完整流程 / 结论词典 / 设置 / 关于与更新）、<b>指南固定目录</b>（9 步流程、6 类结论、18 节缠论知识、7 节战法指南）、<b>自主进化</b>（审计 + 模型复核 + 结果打分 + 进化包 / 回滚）都在这里。指南目录和正文已按当前八页导航（分析 / 选股 / 战法 / 股评 / 持仓 / 复盘 / 台账 / 更多）、3号卡和 T+0 卡更新，不再按旧版入口讲。</div>

      <div style="font-weight:700;color:#8e0000;margin:10px 0 3px">T+0 做T（卡，不是独立页）</div>
      <div>分析结果、选股候选、复盘标的下面都有 T+0 卡。读法固定：先看模式（正T / 反T / 禁做T / 观望），再看现价落在买回区还是卖出区，最后看仓位与差价目标。卡上只给结构层的区间与纪律，不给分时强弱——白线黄线那一步要自己在行情软件上看。没有底仓不做T，收盘持股数量必须还原。原理、底仓与仓位、时间窗口、常见错误见第 ⑪ 节。</div>

      <div style="font-weight:700;color:#8e0000;margin:10px 0 3px">3号结构解读（分析 / 复盘卡，不是独立页）</div>
      <div><b>它是什么</b>：只读的结构解释器，把引擎已经算出的结论、买卖点、中枢、背驰和点位翻成四段人话；不预测、不生成新数字、不改任何规则、不自动交易。<br>
      <b>结论锚定哪个级别</b>：3号结论锚你当前选的交易级别（30分钟页看 30分钟、日线页看日线、周线页看周线），最大级别只写方向；卡上还会列出“各级结论”，周/日/30分钟分别给结论，不再拿最大级别的买区套到所有周期。<br>
      <b>分析页怎么点</b>：没跑分析时，点结果区上方的红色「3号 结构解读」入口，App 会直接用当前代码拉行情并分析；代码为空会提示先填代码。分析完成后自动弹底部「结构解读」面板，已有结果时点入口直接弹面板。<br>
      <b>四段是什么</b>：结论 / 三条证据 / 最可能错在哪 / 下一步只做一件事；面板底部还有「引擎点位」和本机「最近解读」。点「重新生成四段解读」会重算本地版；「AI 深化」要先在“更多 → 复核配置”里配好模型和中转，未配置时自动保留本地版。<br>
      <b>复盘页怎么用</b>：同一套卡叫「3号复盘副驾」，文案是「复盘 / 最近复盘 / 生成四段复盘」，解释的是当日盘面与次日情景，不是个股结构。<br>
      <b>边界</b>：3号只解释引擎，不能拿它替代操作结论；所有买区、止损、目标、仓位仍以操作卡和引擎为准。</div>
    </div>
  </div>

  <div class="card">
    <h2 id="g2">② 缠论定义 · 形态学（几何部分）</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：从一根K线到中枢是怎么一步步算出来的，纯几何、不猜。看数字对不上时来这查定义。</div>
    <div style="font-size:12px;line-height:1.85;color:#333">

      <div style="background:#f1f6fe;border-left:3px solid #1558b0;border-radius:6px;padding:8px 10px;margin-bottom:12px;color:#1a56a0">
        形态学是缠论的根本：K线 → 分型 → 笔 → 线段 → 中枢 → 走势类型。应用里每一层的数字都是按这一节的定义算的，不是画上去的。
      </div>

      <div class="rule"><b>定义一 · K线包含关系</b><br>
        相邻两根K线，若其中一根的高低点全在另一根的范围之内，就构成包含关系。<br>
        <b>向上处理</b>：前一根已处理K线方向向上 → 取两根的最高点为高点、较高的低点为低点。<br>
        <b>向下处理</b>：方向向下 → 取两根的最低点为低点、较低的高点为高点。<br>
        处理后可能产生新的包含，必须<b>递归处理</b>直到不再包含。</div>

      <div class="fig">
        <svg viewBox="0 0 320 120" xmlns="http://www.w3.org/2000/svg">
          <rect x="10" y="20" width="22" height="60" fill="none" stroke="#6b7078" stroke-width="1.2"/>
          <line x1="21" y1="8" x2="21" y2="20" stroke="#6b7078" stroke-width="1.2"/>
          <line x1="21" y1="80" x2="21" y2="96" stroke="#6b7078" stroke-width="1.2"/>
          <rect x="50" y="34" width="22" height="34" fill="#ffe0e0" stroke="#c62828" stroke-width="1.2"/>
          <line x1="61" y1="20" x2="61" y2="34" stroke="#c62828" stroke-width="1.2"/>
          <line x1="61" y1="68" x2="61" y2="80" stroke="#c62828" stroke-width="1.2"/>
          <text x="14" y="112" font-size="10" fill="#666">第2根的高低点全在第1根范围内 → 构成包含关系，按方向合并</text>
          <path d="M130 55 L165 55" stroke="#1558b0" stroke-width="1.5" marker-end="url(#ar1)"/>
          <defs><marker id="ar1" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0 0 L8 4 L0 8 Z" fill="#1558b0"/></marker></defs>
          <text x="136" y="46" font-size="10" fill="#1558b0">向上处理</text>
          <rect x="180" y="20" width="22" height="60" fill="#e8f5e9" stroke="#2e7d32" stroke-width="1.4"/>
          <line x1="191" y1="8" x2="191" y2="20" stroke="#2e7d32" stroke-width="1.4"/>
          <line x1="191" y1="80" x2="191" y2="96" stroke="#2e7d32" stroke-width="1.4"/>
          <text x="312" y="40" font-size="10" fill="#2e7d32" text-anchor="end">合并后：高高</text>
          <text x="312" y="58" font-size="10" fill="#2e7d32" text-anchor="end">低点取较高者</text>
          <text x="312" y="76" font-size="10" fill="#2e7d32" text-anchor="end">（方向决定取哪组）</text>
        </svg>
        <div class="cap">图1 包含处理：向上时取"高高、较高的低"，向下时取"低低、较低的高"</div>
      </div>

      <div class="rule"><b>定义二 · 分型</b><br>
        <b>顶分型</b>：连续三根处理后的K线，中间那根的高点最高、低点也最高。<br>
        <b>底分型</b>：中间那根的低点最低、高点也最低。<br>
        分型是笔的端点，没有分型就没有笔。</div>

      <div class="fig">
        <svg viewBox="0 0 320 148" xmlns="http://www.w3.org/2000/svg">
          <text x="30" y="16" font-size="11" fill="#c62828">顶分型</text>
          <rect x="20" y="70" width="18" height="26" fill="none" stroke="#6b7078"/><line x1="29" y1="58" x2="29" y2="70" stroke="#6b7078"/><line x1="29" y1="96" x2="29" y2="104" stroke="#6b7078"/>
          <rect x="52" y="34" width="18" height="46" fill="#ffe0e0" stroke="#c62828" stroke-width="1.5"/><line x1="61" y1="20" x2="61" y2="34" stroke="#c62828" stroke-width="1.5"/><line x1="61" y1="80" x2="61" y2="90" stroke="#c62828" stroke-width="1.5"/>
          <rect x="84" y="66" width="18" height="30" fill="none" stroke="#6b7078"/><line x1="93" y1="54" x2="93" y2="66" stroke="#6b7078"/><line x1="93" y1="96" x2="93" y2="104" stroke="#6b7078"/>
          <line x1="52" y1="28" x2="70" y2="28" stroke="#c62828" stroke-dasharray="3 2"/>
          <line x1="52" y1="84" x2="70" y2="84" stroke="#c62828" stroke-dasharray="3 2"/>
          <text x="24" y="114" font-size="10" fill="#c62828">高点最高 · 低点也最高</text>

          <text x="180" y="16" font-size="11" fill="#137333">底分型</text>
          <rect x="180" y="40" width="18" height="26" fill="none" stroke="#6b7078"/><line x1="189" y1="28" x2="189" y2="40" stroke="#6b7078"/><line x1="189" y1="66" x2="189" y2="74" stroke="#6b7078"/>
          <rect x="212" y="62" width="18" height="46" fill="#e8f5e9" stroke="#2e7d32" stroke-width="1.5"/><line x1="221" y1="48" x2="221" y2="62" stroke="#2e7d32" stroke-width="1.5"/><line x1="221" y1="108" x2="221" y2="116" stroke="#2e7d32" stroke-width="1.5"/>
          <rect x="244" y="36" width="18" height="30" fill="none" stroke="#6b7078"/><line x1="253" y1="24" x2="253" y2="36" stroke="#6b7078"/><line x1="253" y1="66" x2="253" y2="74" stroke="#6b7078"/>
          <text x="180" y="130" font-size="10" fill="#2e7d32">低点最低 · 高点也最低</text>
        </svg>
        <div class="cap">图2 分型：顶分型是上转折，底分型是下转折，各由三根处理后的K线构成</div>
      </div>

      <div class="rule"><b>定义三 · 笔</b><br>
        相邻一个顶分型和一个底分型之间连接成一笔。<br>
        <b>基本要求</b>：顶底分型之间至少有 1 根独立K线（不属于两个分型本身）。<br>
        <b>严格标准</b>（原文）：顶分型第一根K线到底分型第一根K线之间至少间隔 5 根K线。<br>
        <b>本应用实际口径</b>：两个分型下标差 <b>≥ 3</b>（minGap=3）。理由：严格 5 根会让笔过少、中枢识别滞后；这是明确偏离原文的选择，写在指南里便于核对。<br>
        同方向出现多个分型时，取极值更大的那个（顶取更高、底取更低）。</div>

      <div class="fig">
        <svg viewBox="0 0 320 110" xmlns="http://www.w3.org/2000/svg">
          <polyline points="20,30 70,85 130,40 190,90 250,45 300,88" fill="none" stroke="#1558b0" stroke-width="2"/>
          <circle cx="20" cy="30" r="4" fill="#2e7d32"/>
          <circle cx="70" cy="85" r="4" fill="#c62828"/>
          <circle cx="130" cy="40" r="4" fill="#2e7d32"/>
          <circle cx="190" cy="90" r="4" fill="#c62828"/>
          <circle cx="250" cy="45" r="4" fill="#2e7d32"/>
          <text x="24" y="22" font-size="10" fill="#6b7078">顶</text>
          <text x="60" y="100" font-size="10" fill="#6b7078">底</text>
          <text x="134" y="32" font-size="10" fill="#6b7078">顶</text>
          <text x="180" y="105" font-size="10" fill="#6b7078">底</text>
          <text x="254" y="37" font-size="10" fill="#6b7078">顶</text>
          <text x="20" y="104" font-size="10" fill="#1558b0">顶底必须交替，一顶一底才成一笔</text>
        </svg>
        <div class="cap">图3 笔：顶底交替，中间必须有独立K线</div>
      </div>

      <div class="rule"><b>定义四 · 线段</b><br>
        <b>线段</b>：至少由三笔组成，且前三笔必须有重叠部分。<br>
        <b>特征序列</b>：向上线段的特征序列 = 所有向下笔；向下线段的特征序列 = 所有向上笔。<br>
        <b>线段破坏</b>：特征序列出现反方向分型，即线段被终结。<br>
        <span style="color:#6b7078">应用里用的是特征序列分型驱动（buildSegmentsFeatureTerminal），旧的三笔固定切法只作对照。</span></div>

      <div class="rule"><b>定义五 · 中枢（核心公式）</b><br>
        某级别走势中，<b>至少三个连续次级别走势类型的重叠部分</b>构成中枢。设构成中枢的各段高点为 H1…Hn、低点为 L1…Ln：<br>
        <b>ZG（中枢上沿）= min(H1…Hn)</b> —— 各段高点的最小值<br>
        <b>ZD（中枢下沿）= max(L1…Ln)</b> —— 各段低点的最大值<br>
        <b>GG（中枢最高）= max(H1…Hn)</b>，<b>DD（中枢最低）= min(L1…Ln)</b><br>
        要求 ZG &gt; ZD，否则不构成重叠，也就不是中枢。</div>

      <div class="fig">
        <svg viewBox="0 0 320 140" xmlns="http://www.w3.org/2000/svg">
          <polyline points="20,100 60,40 100,95 140,50 180,100 220,45 260,92 300,60" fill="none" stroke="#1558b0" stroke-width="1.8"/>
          <rect x="60" y="55" width="160" height="40" fill="#fff3e0" stroke="#b34700" stroke-width="1.2"/>
          <line x1="55" y1="55" x2="225" y2="55" stroke="#b34700" stroke-dasharray="4 2"/>
          <line x1="55" y1="95" x2="225" y2="95" stroke="#b34700" stroke-dasharray="4 2"/>
          <text x="316" y="59" font-size="10" fill="#b34700" text-anchor="end">ZG = min(各段高点)</text>
          <text x="316" y="99" font-size="10" fill="#b34700" text-anchor="end">ZD = max(各段低点)</text>
          <text x="314" y="34" font-size="10" fill="#666" text-anchor="end">GG（最高）</text>
          <text x="314" y="114" font-size="10" fill="#666" text-anchor="end">DD（最低）</text>
          <text x="20" y="130" font-size="10" fill="#6b7078">重叠区间 [ZD, ZG] 就是中枢，价格在里面对应盘整</text>
        </svg>
        <div class="cap">图4 中枢：三个连续次级别走势的重叠区；ZG 取各高最小值，ZD 取各低最大值</div>
      </div>

      <div class="rule"><b>定义六 · 走势类型</b><br>
        <b>盘整</b>：只有一个中枢。<br>
        <b>上涨趋势</b>：两个或以上依次升高的中枢（后面的中枢整体高于前面）。<br>
        <b>下跌趋势</b>：两个或以上依次降低的中枢。<br>
        <b>走势必完美</b>：任何级别的任何走势类型终要完成——这是所有推演的前提。</div>

      <div class="rule"><b>定义七 · 中枢的演化</b><br>
        <b>延伸</b>：价格在 [ZD, ZG] 内继续震荡，笔数可以一直延长下去；够 9 笔就是段中枢（见第 ⑧ 节）。<br>
        <b>新生</b>：离开中枢后不再回来，形成新的同级别中枢。<br>
        <b>升级</b>：延伸够 9 笔 = 3 个笔中枢合成 1 个段中枢，也就是本图级别中枢；27 笔才再上一级。<br>
        <b>扩张</b>：两个同级别中枢出现价格重叠区间。<br>
        <span style="color:#6b7078">应用里中枢的 count / upgraded / level_offset 三个字段就对应这三件事。</span></div>
    </div>
  </div>

  <div class="card">
    <h2 id="g3">③ 缠论定义 · 动力学（力度部分）</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：看「力气」够不够——同样创新高，用 MACD 面积比一比，力气小的那一次就是背驰。</div>
    <div style="font-size:12px;line-height:1.85;color:#333">

      <div class="rule"><b>概念一 · 背驰</b><br>
        <b>趋势背驰</b>：趋势中最后一个中枢之后的离开段，与前一个同方向离开段相比，力度明显减弱。<br>
        <b>盘整背驰</b>：盘整中离开中枢的段，与进入中枢的同方向段相比力度减弱。<br>
        背驰的三种判断方式：<b>形态背驰</b>（走势长度/角度）、<b>MACD 指标背驰</b>（柱面积与 DIF）、<b>均线相交面积背驰</b>。<br>
        <b>背驰是转折的必要条件，不是充分条件</b>——背驰之后可能只是盘整而非反转。</div>

      <div class="rule"><b>公式一 · MACD</b><br>
        DIF = EMA(收盘, 12) − EMA(收盘, 26)<br>
        DEA = EMA(DIF, 9)<br>
        HIST = 2 × (DIF − DEA)<br>
        应用里背驰比较用的是同向两段之间的 <b>MACD 柱面积</b>，落后段面积 / 前段面积 &lt; <b>0.70</b> 判为力度减弱（macdRatio=0.7）。</div>

      <div class="rule"><b>防狼术（仓位保护）</b><br>
        <b>DIF 与 DEA 同时在 0 轴以下时不做多</b>，只观望或做空。这是最简单也最有效的大方向过滤器，比任何复杂判据都先执行；只有 DIF 在轴下、DEA 仍在轴上属零轴分歧，不按防狼术封杀。</div>

      <div style="text-align:center;margin:10px 0">
        <svg viewBox="0 0 320 132" xmlns="http://www.w3.org/2000/svg" style="max-width:100%">
          <line x1="18" y1="34" x2="302" y2="34" stroke="#bbb"/>
          <text x="314" y="26" font-size="10" fill="#6b7078" text-anchor="end">DIF/DEA 双线上轴可做多</text>
          <polyline points="20,20 60,46 100,92 140,70 180,42 220,20 260,14 300,26" fill="none" stroke="#1558b0" stroke-width="2" stroke-linejoin="round"/>
          <circle cx="100" cy="92" r="4" fill="#c62828"/>
          <text x="60" y="112" font-size="10" fill="#c62828">双线在轴下不追</text>
          <text x="18" y="128" font-size="10" fill="#6b7078">DIF 与 DEA 同时 &lt; 0：防狼术不做多</text>
        </svg>
        <div class="cap">图5 防狼术：黄白线双线跌破 0 轴之后不参与做多</div>
      </div>
    </div>
  </div>

  <div class="card">
    <h2 id="g4">④ 缠论定理 · 买卖点与区间套</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：哪里进、哪里出，以及为什么要用小一级别去确认大级别的信号。</div>
    <div style="font-size:12px;line-height:1.85;color:#333">

      <div class="rule"><b>定理一 · 三类买卖点（判定条件）</b><br>
        <b>第一类买点（一买）</b>：下跌趋势中，最后一个中枢后的向下离开段出现<b>趋势背驰</b>，反转的最低点。<br>
        前提：此前必须是下跌趋势（<b>至少两个依次降低的中枢</b>）。<br><br>
        <b>第二类买点（二买）</b>：一买之后的第一个次级别回调，回调低点<b>不跌破一买最低点</b>，该低点即二买。<br>
        跌破一买 = 一买失败，要重新找。<br><br>
        <b>第三类买点（三买）</b>：价格向上突破中枢上沿 ZG 后回抽，<b>回抽最低点 &gt; ZG</b>（不重新回到中枢内），该回抽低点即三买。<br><br>
        <b>三类卖点完全对称</b>：一卖（上涨趋势末段顶背驰）、二卖（反弹不破一卖高点）、三卖（跌破 ZD 后反抽 &lt; ZD）。</div>

      <div style="text-align:center;margin:10px 0">
        <svg viewBox="0 0 340 150" xmlns="http://www.w3.org/2000/svg" style="max-width:100%">
          <polyline points="20,110 55,126 90,70 125,105 160,50 195,45 230,78 265,40 300,30" fill="none" stroke="#1558b0" stroke-width="1.8"/>
          <rect x="90" y="55" width="70" height="35" fill="#fff3e0" stroke="#b34700" stroke-dasharray="3 2"/>
          <text x="100" y="48" font-size="9" fill="#b34700">中枢</text>
          <circle cx="55" cy="126" r="5" fill="#c62828"/><text x="30" y="142" font-size="10" fill="#c62828">一买</text>
          <circle cx="125" cy="105" r="5" fill="#d81b60"/><text x="112" y="120" font-size="10" fill="#d81b60">二买</text>
          <circle cx="230" cy="78" r="5" fill="#7b1fa2"/><text x="216" y="94" font-size="10" fill="#7b1fa2">三买</text>
          <line x1="160" y1="55" x2="300" y2="55" stroke="#b34700" stroke-dasharray="4 2" opacity="0.6"/>
          <text x="316" y="66" font-size="9" fill="#b34700" text-anchor="end">回抽 &gt; ZG</text>
        </svg>
        <div class="cap">图6 三类买点：一买在下跌末段背驰处，二买是一买后的回调低点，三买是突破中枢后回抽不破 ZG</div>
      </div>

      <div class="rule"><b>定理二 · 区间套（逐级精确定位）</b><br>
        用大级别定方向，用小级别找精确点位：<br>
        日线出现一买 → 到 30 分钟找精确买点 → 到 5 分钟确认转折点 → 逐级缩小到 1 分钟。<br>
        <b>本应用的硬判据</b>：小级别背驰点的时间戳必须<b>落在上级别背驰的时间窗口内</b>；数据不覆盖该日期时直接标「时间未覆盖」，不拿别的时段的分钟数据冒充确认。</div>

      <div style="text-align:center;margin:10px 0">
        <svg viewBox="0 0 320 140" xmlns="http://www.w3.org/2000/svg" style="max-width:100%">
          <rect x="20" y="20" width="280" height="100" fill="none" stroke="#1558b0" stroke-width="1.5"/>
          <text x="26" y="36" font-size="10" fill="#1558b0">周线 / 日线：定方向</text>
          <rect x="60" y="45" width="200" height="60" fill="none" stroke="#d81b60" stroke-width="1.5"/>
          <text x="66" y="59" font-size="10" fill="#d81b60">30分钟：找买卖点</text>
          <rect x="110" y="68" width="100" height="30" fill="#fff3e0" stroke="#b34700" stroke-width="1.5"/>
          <text x="114" y="80" font-size="10" fill="#b34700">5分钟：精确定位</text>
          <circle cx="160" cy="90" r="4" fill="#c62828"/>
          <text x="168" y="94" font-size="9" fill="#c62828">背驰点</text>
          <text x="20" y="134" font-size="10" fill="#6b7078">级别越小，点越精确；但能覆盖的时间窗也越短</text>
        </svg>
        <div class="cap">图7 区间套：同一段走势逐级下钻，每一级的背驰点必须落在上一级的窗口内</div>
      </div>

      <div class="rule"><b>定理三 · 级别联立</b><br>
        <b>大级别定方向，小级别找买卖点。</b>禁止只看单一级别下结论——那等于把不同量级的东西混在一起比较。<br>
        大级别上涨 + 小级别回调 = 低吸机会；大级别下跌 + 小级别反弹 = 减仓机会，不是反转。</div>

      <div class="rule"><b>定理四 · 走势分解的多义性</b><br>
        同一段走势可以有多种分解方式，选择最有利于操作的那一种——<b>就低不就高、就复杂不就简单</b>。<br>
        不同分解下，关键价位（中枢上下沿、背驰位）应基本一致；若差得远，说明分解有错。</div>

      <div class="rule"><b>中阴阶段</b><br>
        走势类型转换的中间阶段（上涨转下跌、或下跌转上涨之间）：方向不明、震荡加剧。<br>
        策略：减少操作、停止做T、等方向明确。此时多空双向挨打。</div>

      <div style="margin-top:10px;padding:8px 10px;background:#fff8e1;border-radius:6px;font-size:11px;color:#8a6d00;line-height:1.7">
        以上是理论框架，不是收益承诺。结构算对了，方向依然可能错——结构只描述已走出来的走势，不决定明天。
      </div>
    </div>
  </div>

  <div class="card">
    <h2 id="g5">⑤ 同级别分解 · 定义与操作流程</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：把一段乱糟糟的行情切成一段段同样级别的走势，一段一段处理，别混着看。</div>
    <div style="font-size:12px;line-height:1.85;color:#333">

      <div class="rule"><b>定义</b><br>
        <b>同级别分解</b>：把已经走出来的走势，在<b>同一个固定级别</b>上拆成若干段首尾相连的走势类型，每一段内部自成一个完整的盘整或趋势（一个中枢算盘整，两个及以上同向中枢算趋势），段与段之间由"该级别走势类型终结"连接。<br>
        关键在"同一级别"四个字：拆出来的每一段必须是同级别的，不能把 5 分钟的一段和日线的一段混着拼。</div>

      <div class="rule"><b>与区间套的区别（最容易混的两个概念）</b><br>
        <b>区间套</b>＝<b>跨级别下钻</b>：大级别定窗口，小级别在窗口内找精确点，级别逐级变小。<br>
        <b>同级别分解</b>＝<b>同级内切段</b>：级别始终不变，只是把一条长走势切成一段一段。<br>
        应用里「逐级区间套确认」用的是前者；标的结构卡里的"当前段/第 N 段"用的是后者。</div>

      <div class="rule"><b>操作流程（六步）</b><br>
        <b>第一步 · 定级别</b>：先固定一个操作级别（例如 30 分钟），本次分析内不换。<br>
        <b>第二步 · 划段</b>：把这个级别的走势拆成已完成走势类型的序列，每段标一个方向（上涨/下跌/盘整）。<br>
        <b>第三步 · 判终结</b>：一段结束有两个信号——<b>本级别背驰</b>出现，或<b>本级别中枢被有效突破且不回</b>。两个都没出现，这段就没结束，不能提前切。<br>
        <b>第四步 · 接起点</b>：上一段的终点就是下一段的起点，同时是买卖点候选（一买/一卖就在段与段的分界处）。<br>
        <b>第五步 · 定操作</b>：当前段是上涨就持有/低吸，当前段是下跌就观望/减仓，当前段是盘整就只在中枢上下沿做波段。<br>
        <b>第六步 · 不跨级</b>：本级别还没终结时，即使小级别出现反向信号，也只能当成"段内波动"，不能据此判定段已结束。</div>

      <div style="margin-top:8px;padding:8px 10px;background:#fce8e6;border-radius:6px;font-size:11px;color:#8a1c1c;line-height:1.7">
        <b>最常见的错误：级别漂移。</b>一会儿看日线、一会儿看 5 分钟，看到哪个级别有利就拿哪个级别当依据——这等于同时用两把尺子量同一根线，结论必然自相矛盾。定好级别，就只看这一级，小级别只用来在窗口内精确定位。
      </div>

      <div style="text-align:center;margin:12px 0 4px">
        <svg viewBox="0 0 320 150" xmlns="http://www.w3.org/2000/svg" style="max-width:100%">
          <line x1="14" y1="18" x2="14" y2="132" stroke="#ddd"/>
          <polyline points="14,110 52,66 90,96 130,52 172,84 214,40 258,72 300,34" fill="none" stroke="#1558b0" stroke-width="1.8"/>
          <line x1="90" y1="20" x2="90" y2="136" stroke="#d81b60" stroke-dasharray="5 3"/>
          <line x1="172" y1="20" x2="172" y2="136" stroke="#d81b60" stroke-dasharray="5 3"/>
          <line x1="258" y1="20" x2="258" y2="136" stroke="#d81b60" stroke-dasharray="5 3"/>
          <text x="20" y="34" font-size="10" fill="#6b7078">段1</text>
          <text x="96" y="34" font-size="10" fill="#6b7078">段2</text>
          <text x="180" y="34" font-size="10" fill="#6b7078">段3</text>
          <text x="264" y="34" font-size="10" fill="#6b7078">段4</text>
          <text x="14" y="146" font-size="10" fill="#d81b60">虚线＝段分界：本级别背驰 或 中枢被有效突破</text>
        </svg>
        <div class="cap">图8 同级别分解：级别不变，只按"是否终结"把走势切段</div>
      </div>
    </div>
  </div>

  <div class="card">
    <h2 id="g6">⑥ 成交量与缠论的配合</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：量和价得往同一个方向使劲才可信；背离的量，等于有人在偷偷出货或进货。</div>
    <div style="font-size:12px;line-height:1.85;color:#333">

      <div style="background:#f1f6fe;border-left:3px solid #1558b0;border-radius:6px;padding:8px 10px;margin-bottom:12px;color:#1a56a0">
        缠论原文不以成交量为核心判据——结构（笔/中枢/背驰）才是主判据。成交量是<b>验证层</b>：它不能单独给出买卖点，但能大大提高结构信号的可靠度，也能提前否掉假信号。
      </div>

      <div class="rule"><b>一 · 三买必须放量</b><br>
        突破中枢上沿 ZG 的那一下如果缩量，多半是假突破，回抽很容易跌回中枢内（假三买）。<br>
        <b>用法</b>：三买成立且突破段量能明显大于中枢内均量 → 可顺势；三买成立但缩量 → 降为观察，等回抽确认。</div>

      <div class="rule"><b>二 · 一买常伴地量</b><br>
        下跌末段成交量缩到极致，代表卖压衰竭，是趋势可能结束的旁证。<br>
        <b>用法</b>：地量 + MACD 底背驰 + 至少两个依次降低的中枢 → 一买成立度高；三者缺一，只能算"疑似一买"，轻仓或不参与。</div>

      <div class="rule"><b>三 · 背驰段应缩量（量价背离）</b><br>
        后一段的成交额/成交量小于前一同向段，与 MACD 柱面积缩小同向，才是真背驰。<br>
        <b>反例</b>：后段价格新低但成交量放大 → 抛压还在增强，MACD 面积缩小也可能只是时间不够，不是背驰。</div>

      <div class="rule"><b>四 · 中枢震荡的量能含义</b><br>
        中枢内缩量震荡＝蓄势，后面突破概率大；中枢内放量滞涨（量大但价格不涨）＝有人在派发，要警惕向下破。<br>
        <b>用法</b>：中枢内只做上下沿波段，不追中间；放量滞涨那天不新开仓。</div>

      <div class="rule"><b>五 · 突破后回抽要缩量</b><br>
        有效突破＝放量突破 + <b>缩量回踩</b>；如果回抽也放量，说明多空分歧大，突破不稳。<br>
        <b>用法</b>：回抽缩量且不破 ZG → 三买可加；回抽放量跌回中枢 → 认假突破，止损。</div>

      <div class="rule"><b>与结构冲突时怎么办</b><br>
        结构给方向，量能给确认，<b>两者矛盾时以结构为主</b>，同时把仓位降一档。<br>
        例：结构显示三买成立但量能萎缩 → 可以买，但只买计划的 1/3~1/2，等回抽后再补。<br>
        反过来，量能很好但结构不成立（比如还在中枢里没突破）→ 不能因为"放量"就提前介入，那是猜突破。</div>

      <div class="rule" style="border-left-color:#2e7d32"><b>六 · 本应用已经接入了这一层（v1.50 起）</b><br>
        每个级别的结构卡上都有一行「量能」判定，用的是下面三个可复算的口径：<br>
        <span style="color:#6b7078">① 缩量/放量</span> = 末笔均量 ÷ 前一同向笔均量（＜0.85 缩量、＞1.15 放量）<br>
        <span style="color:#6b7078">② 突破量能</span> = 三买/三卖离开段均量 ÷ 中枢内均量（≥1.3 放量突破、＜1.0 缩量突破）<br>
        <span style="color:#6b7078">③ 中枢蓄势</span> = 近 5 根均量 ÷ 近 20 根均量（＜0.75 判定为缩量蓄势）<br>
        结论会直接落到结构卡和操作建议里：缩量突破的三买，操作建议会自动降仓并提示"等回抽放量确认"。</div>

      <div style="margin:12px 0 6px;font-weight:700;font-size:12.5px;color:#1a56a0">成交量与缠论配合 · 六步操作流程</div>
      <div style="font-size:11.5px;line-height:1.8;color:#333;background:#fafafa;border-radius:6px;padding:9px 11px">
        <b>第 1 步 · 先定结构，不看量</b>　按级别把中枢、走势类型、买卖点画出来。量能此时不参与判断，避免"看着量做单"先入为主。<br>
        <b>第 2 步 · 找出结构给的信号</b>　是一买（低背驰）还是三买（突破回抽）？信号类型决定后面查哪一条量能。<br>
        <b>第 3 步 · 按信号类型查对应量能</b>　一买查"是否地量"＋"背驰段是否缩量"；三买查"突破是否放量"＋"回抽是否缩量"。<br>
        <b>第 4 步 · 量能与结构同向 → 按原计划执行</b>　结构成立且量能配合，仓位按买卖点级别给足（一买轻、二买加、三买顺势）。<br>
        <b>第 5 步 · 量能与结构矛盾 → 以结构为主、仓位降一档</b>　结构成立但量能不符，只做计划的 1/3~1/2，等下一次量能补上再加。<br>
        <b>第 6 步 · 量能好但结构不成立 → 不动手</b>　放量但还没突破中枢，那是在猜突破；等它真突破、回抽不破 ZG 再进。<br>
        <b style="color:#c62828">禁止的用法</b>：拿"放量"当买点单独用。缠论的买点必须由结构定义，量只能做加减仓的修正系数。
      </div>

      <div style="margin-top:8px;padding:8px 10px;background:#fff8e1;border-radius:6px;font-size:11px;color:#8a6d00;line-height:1.7">
        提醒：量能判据是<b>验证层</b>，不改变笔/中枢的划分。它只在结构算出结果之后追加一句"这个信号有没有量配合"，结构本身仍只由 K 线几何决定。
      </div>
    </div>
  </div>

  <div class="card">
    <h2 id="g7">⑦ 走势必完美与走势分类</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：任何走势最后只会走成两种：趋势或盘整，没有第三种。所以「说不清」的时候就是盘整。</div>
    <div style="font-size:12px;line-height:1.85;color:#333">

      <div style="background:#f1f6fe;border-left:3px solid #1558b0;border-radius:6px;padding:8px 10px;margin-bottom:12px;color:#1a56a0">
        "走势必完美"是缠论的总纲：<b>任何级别的任何走势类型，最终一定要走完</b>。它不是预测涨跌，而是告诉你——现在这段是什么类型、走到哪一步了、还剩什么没走完。
      </div>

      <div class="rule"><b>定义 · 走势类型只有两种基本形式</b><br>
        <b>盘整</b>：只有一个中枢，价格在这个中枢内来回。<br>
        <b>趋势</b>：两个或以上中枢，且中枢依次抬高（上涨）或依次降低（下跌）。<br>
        没有第二个中枢，就不叫趋势，只能叫盘整。这条是判断"到底是趋势还是震荡"的唯一标准，比数波浪可靠。</div>

      <div class="rule"><b>定义 · 走势的级别是递归来的</b><br>
        本级别的"一笔"，在次级别上是一段走势；本级别的"一段"，在次级别上是完整的中枢结构。<br>
        所以<b>级别不是周期长短，而是递归层级</b>。日线的一笔 ≈ 30分钟的一段趋势，不是"日线比30分钟大"这么简单。<br>
        <b>操作含义</b>：在日线看到一笔结束，去 30 分钟找那一段的背驰点，才有精确入场位。</div>

      <div class="rule"><b>定义 · 走势段（段与段的连接）</b><br>
        一段走势结束的标志是<b>该级别走势类型终结</b>：趋势终结＝最后中枢之后出现背驰；盘整终结＝中枢被有效突破且不再回到中枢内。<br>
        终结之后接上的新一段，起点就是上一段的终点，两者首尾相连、不重叠不留缝。这就是同级别分解的基础。</div>

      <div class="rule"><b>操作流程 · 判断"这段走完没有"的四步</b><br>
        <b>第一步</b>　数中枢：这一段里有几个中枢？一个＝盘整，两个以上同向＝趋势。<br>
        <b>第二步</b>　看最后一段离开中枢的力度：与前一个同向离开段比，MACD 面积/柱高是否缩小。<br>
        <b>第三步</b>　力度减弱 + 出现该级别背驰 = 这一段接近走完，准备接反向段。<br>
        <b>第四步</b>　背驰不成立或还没背驰 = 这段没走完，不要逆势猜顶底。</div>

      <div class="rule"><b>常见误判</b><br>
        <b>① 把盘整当趋势</b>：只看到一个中枢就说"上涨趋势"，实际上随时会回中枢，做多容易被打。<br>
        <b>② 把趋势中的回调当反转</b>：趋势里第一个次级别回调不是反转，是中继；要等第二个中枢被破才算趋势坏了。<br>
        <b>③ 拿不同级别的"完美"混用</b>：日线的走势没走完，不代表 5 分钟不能先走完一段。级别必须锁定，混用就会得出"又要涨又要跌"的自相矛盾结论。</div>

      <div style="margin-top:8px;padding:8px 10px;background:#e8f5e9;border-radius:6px;font-size:11px;color:#2e7d32;line-height:1.7">
        一句话记法：<b>先数中枢定类型，再比力度定终点，级别锁定不串用</b>。结构卡上"走势类型/位置"两栏就是这条规则的输出。
      </div>
    </div>
  </div>

  <div class="card">
    <h2 id="g8">⑧ 中枢震荡与背驰的两种用法</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：横着磨的时候怎么在中枢上下沿高抛低吸；背了以后是等反转还是等确认。</div>
    <div style="font-size:12px;line-height:1.85;color:#333">

      <div style="background:#f1f6fe;border-left:3px solid #1558b0;border-radius:6px;padding:8px 10px;margin-bottom:12px;color:#1a56a0">
        中枢是缠论里唯一"有边界"的东西（ZD 下沿 / ZG 上沿）。有边界就能做区间，这是缠论最稳的用法——比追突破稳得多。
      </div>

      <div class="rule"><b>中枢震荡的六条操作规则</b><br>
        <b>1</b>　价格到 ZD 附近（不破）→ 低吸；到 ZG 附近（不过）→ 减仓。<br>
        <b>2</b>　中枢中间位置（ZD~ZG 的中间三分之一）不动手，那里既没支撑也没压力。<br>
        <b>3</b>　中枢内做波段只用小仓位（不超过总仓 1/3），因为方向没定。<br>
        <b>4</b>　<b>中枢延伸够 9 笔</b>：已经是段中枢（本图级别中枢），不再是笔中枢。操作口径从「次级别震荡」换成「本级中枢」；要到 +1 级得 27 笔。<br>
        <b>5</b>　中枢内放量滞涨（量大价不涨）＝派发，此时到 ZG 必须减，不要等突破。<br>
        <b>6</b>　跌破 ZD 且反抽回不到中枢内 → 中枢失效，此前所有"下沿支撑"的说法作废，立即止损。</div>

      <div style="background:#fff5f5;border-left:3px solid #e53935;border-radius:6px;padding:8px 10px;margin:10px 0;color:#8e0000;font-size:12px;line-height:1.8">
        <b>延伸够长，为什么只能「切级别」而不能「拆成两个中枢」</b><br>
        延伸期间只改波动区间 GG/DD，<b>不改中枢区间 ZG/ZD</b>。只要每一笔还碰得到 [ZD,ZG]，按原文中心定理一它就一直是同一个中枢——判断延伸看的是重叠，不是笔数。<br>
        级别按 3 倍递进数。先分清一件事：<b>本 App 的中枢是用「笔」构成的，所以它是「笔中枢」，级别比本图低一级</b>。原文第 63 课写的是「<b>有了线段，就可以定义1分钟的中枢</b>」——构成中枢的单位是线段（次级别走势类型），不是笔。<b>9 笔 = 3 个笔中枢 = 1 个段中枢 = 本图级别</b>，这才是升级。<br>
        硬拆出来的两个中枢，震荡区间必然互相重叠；按走势级别延续定理二（连续两个同级别中枢的波动区间重叠即构成更大级别中枢），拆完当场又合并回去。等于白拆，还凭空多出两个假中枢，后面的买点定位全部错位。<br>
        <b>正确做法</b>：认它是段中枢（本图级别中枢），按本级中枢对待，不再是「次级别震荡」。App 的「中枢级别」行会把这类中枢标红，并给出内部次级别递归——看到标红就别当笔中枢做波段了。<br><br>
        <b>再往上还有几级，按笔数数，不是按 9 的倍数除</b><br>
        笔中枢 → 段中枢 → 高一级：每上一级都要 <b>3 个下一级结构</b>重叠，所以档位是 <b>9 笔 = 本级、27 笔 = +1 级、81 笔 = +2 级</b>。<br>
        18 笔看着像「两个 9 笔」，但只有 2 个段中枢，凑不满 3 个，<b>够不上 +1 级</b>，只到本级。用 18÷9=2 去认成两级，等于把「每 9 笔一个刻度」当成了级别——那已经不是递归，是刻度尺。<br><br>
        <b>笔口径与线段口径并列显示</b><br>
        既然笔中枢比段中枢低一级，App 就同时给两个数：<b>按笔</b>和<b>按线段</b>（3 段线段 = 本级中枢，9 段线段 = +1 级，27 段 = +2 级）。<br>
        两者差一档时，<b>以线段那个低的为准</b>——宁可认成还没升级，多等它长；也不要拿高估的级别去做跨级别判断，那是把「本级别震荡」当成了「上级别中枢的下沿」，买卖点会整个错位。<br><br>
        <b>页面上怎么切换</b>：分析页「中枢级别」块顶上有三个按钮——<b>笔中枢 / 段中枢 / 都显示</b>，选完会记住，下次打开还是这个口径。切到段中枢时，图上中枢框也换成线段中枢（蓝/黄粗虚线）；笔中枢是绿/红细虚线。每个中枢行前面都有徽标（<span style="background:#fff3e0;color:#8a5200;padding:0 5px;border-radius:3px">笔中枢</span> / <span style="background:#e8f0fe;color:#1a56a0;padding:0 5px;border-radius:3px">段中枢</span>），一眼能看出这个中枢是哪一档。两套数量本来就不一样：601398 日线笔中枢 6 个、段中枢 4 个，段中枢更少是正常的。<br><br>
        <b>这一版的口径变了：买卖点按段中枢算</b><br>
        原文讲的一、二、三类买卖点，都是相对「<b>本级别中枢</b>」讲的。本级别中枢 = 线段构成（段中枢）。以前 App 拿笔中枢做买卖点，等于用次级别中枢冒充本级别中枢，信号会偏多、也更容易假。现在默认按<b>段中枢</b>算：601398 日线四个段中枢，三买候选从 4 个降到 3 个——少掉的那一个，正是笔中枢多给出来的。线段不足 3 段（数据太短）时自动回退笔中枢，并在中枢级别块上标红写明「主口径已回退」，那种情况下买卖点只能当次级别参考。<br>
        想对照可以随手切：中枢级别块上有<b>「计算口径」</b>两个按钮——<b>段中枢</b>（默认，原文口径）/ <b>笔中枢</b>（次级别，信号更多）。切换后买卖点、背驰、结构立刻按新口径重算，不用重新取数；选择记在本机，下次打开还是你选的那套。「显示口径」只管图上画哪一套框，和计算口径分开。</div>

      <div style="background:#f1f6fe;border-left:3px solid #1558b0;border-radius:6px;padding:8px 10px;margin:10px 0;color:#1a56a0;font-size:12px;line-height:1.8">
        <b>级别升一级，该切到哪个周期看</b><br>
        原文的级别链只有这几档：<b>1分钟 → 5分钟 → 30分钟 → 日 → 周 → 月 → 季 → 年</b>。<br>
        第 63 课：「有了线段，就可以定义1分钟的中枢……然后按照递归的方法，可以逐步定义 <b>5分钟、30分钟、日、周、月、季度、年</b> 的中枢和走势类型」；第 33 课列的也是「1分钟、5分钟、30分钟、日线、周线、月线、季线、年线」；第 102 课说得更直接：「一般来说，<b>1、5、30</b> 分钟三个级别的分解，就足以应付所有的走势，大资金可以考虑加上日级别」。<br>
        第 35 课那句「1、5、15、30、60分钟，日、周、月、季、年」是把能查到的周期一并列出来，它紧接着就自认这是「<b>不大严格的说法</b>」——那是周期清单，不是递归链。<br>
        <b>为什么 15 和 60 进不了链</b>：级别是「三个连续次级别走势类型的重叠」递归长出来的，每一级都得装得下足够多的 K 线才长得稳。15 分钟相对 5 分钟只放大 3 倍，60 分钟相对 30 分钟只放大 2 倍；A 股一天 4 小时，60 分钟图一天只有 4 根 K，三笔都摆不开，硬算出来的中枢一根长阳就推翻。所以 15/60/120 只是同一层里更细的显微镜倍数，不进链，只当细分图用。<br>
        结论：<b>1→5、5→30、30→日、日→周、周→月</b>，一档一档走，别跳也别插。看到「级别 +N · 切某周期看」，切过去以那边真实的重叠结构为准——中枢成没成立，不由周期承诺。</div>

      <div class="rule"><b>背驰的两种用法（很多资料混着讲，容易误用）</b><br>
        <b>趋势背驰</b>：出现在<b>两个以上中枢的趋势末端</b>，比较的是"最后中枢后的离开段 vs 前一个同向离开段"。它给的是一买/一卖，是反转信号，级别大、力度强。<br>
        <b>盘整背驰</b>：出现在<b>一个中枢的盘整里</b>，比较的是"离开中枢的段 vs 进入中枢的同向段"。它给的是中枢内的波段点，不是反转，只能做短差。<br>
        <b>最关键的区别</b>：盘整背驰不能当趋势背驰用。在盘整里出现"类背驰"就重仓抄底，是把波段点当成了反转点——这是假一买最常见的来源。</div>

      <div class="rule"><b>背驰的三种确认方式（按可靠度排序）</b><br>
        <b>① 形态背驰</b>：后段的价格幅度小于前段（新高/新低幅度收窄）。最直接，但最容易被假突破骗。<br>
        <b>② MACD 指标背驰</b>：后段对应的 MACD 柱面积/柱高小于前段。本应用用的是这个（面积比阈值）。<br>
        <b>③ 均线面积背驰</b>：后段价格与均线围成的面积小于前段，属辅助。<br>
        <b>用法</b>：三者中至少两条同向，才认背驰；只有一条成立时标"背驰候选"，别当结论。</div>

      <div class="rule"><b>类买卖点（不是标准买卖点，别混名）</b><br>
        在盘整里、用盘整背驰找到的高低点，叫<b>类一买/类一卖</b>；它的力度弱于标准买卖点，只能做中枢内的短差。<br>
        <b>操作</b>：类买点只做"到 ZG 就走"的波段，不当作趋势起点持有；类卖点同理，减完等回中枢再决定。</div>

      <div style="margin-top:8px;padding:8px 10px;background:#fff3e0;border-radius:6px;font-size:11px;color:#8a4b00;line-height:1.7">
        本应用的对应关系：结构卡"背驰"一栏出现「背驰候选」= 只有一条确认方式成立，属待确认；「力度观察」= 力度在减弱但还没到背驰阈值。两者都不等于买卖点，要配合位置（中枢上方/内/下方）一起看。
      </div>
    </div>
  </div>

  <div class="card">
    <h2 id="g9">⑨ 缺口与特殊情形</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：跳空留下的空档算不算强，要看它后面回不回补、补了守不守得住。</div>
    <div style="font-size:12px;line-height:1.85;color:#333">

      <div class="rule"><b>缺口算不算一笔</b><br>
        跳空缺口<b>不是独立的笔</b>，它只是相邻两根 K 线之间的价格空档。笔仍按顶底分型划分，缺口不改变笔的数量。<br>
        <b>但缺口有结构含义</b>：向上跳空且不回补，说明这一段力度强；回补了，说明力度不足，这段走势的"背驰"更容易成立。</div>

      <div class="rule"><b>缺口在中枢里的特殊处理</b><br>
        如果缺口横跨中枢上沿 ZG，那么这个中枢的边界要按<b>缺口前的实际成交区间</b>算，不能把缺口内的空白价格算进中枢。<br>
        <b>操作</b>：缺口上沿当压力、缺口下沿当支撑，比中枢边界更硬——因为那里是真的没成交过。</div>

      <div class="rule"><b>除权/停牌造成的假缺口</b><br>
        除权日、长期停牌复牌日会出现巨大跳空，那不是真实的多空力量，是数据断层。<br>
        <b>必须处理</b>：用不复权数据算结构时，除权缺口会让笔和中枢全部错位。遇到这类标的，要么换复权数据，要么把断层前后分成两段分别分析。</div>

      <div class="rule"><b>涨跌停与一字板</b><br>
        一字板当天 OHLC 几乎相同，包含处理后会被合并成一根，对笔的划分没有贡献。<br>
        <b>操作</b>：连续一字板期间不做结构判断（没有有效波动），等打开涨停、出现正常 K 线后再算。</div>

      <div class="rule"><b>数据不足时怎么办</b><br>
        根数太少（&lt;20 根）算不出稳定中枢，此时所有结论都只能标"样本不足"。<br>
        <b>本应用的处理</b>：结构卡会显示"最后一笔【未确认】"，且区间套表会标"时间未覆盖"——这两处出现时，不要据此下单。</div>
    </div>
  </div>

  <div class="card">
    <h2 id="g10">⑩ 公式速查表</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：所有能算出来的数都抄在这一页，核对数字用，不用背。</div>
    <div style="font-size:12px;line-height:1.8">
      <table style="width:100%;border-collapse:collapse;font-size:11px">
        <tr style="background:#fafafa;color:#666"><td style="padding:5px;width:38%">量</td><td>公式 / 判据</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">中枢上沿 ZG</td><td>min(构成中枢各段的高点)</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">中枢下沿 ZD</td><td>max(构成中枢各段的低点)</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">中枢最高 GG / 最低 DD</td><td>max(高点) / min(低点)</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">中枢成立条件</td><td>至少 3 段连续次级别走势重叠，且 ZG &gt; ZD</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">笔成立（本应用）</td><td>顶底分型下标差 ≥ 3（minGap=3）</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">DIF / DEA / HIST</td><td>EMA12−EMA26 / EMA9(DIF) / 2×(DIF−DEA)</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">背驰判据（本应用）</td><td>后段 MACD 柱面积 / 前段同向面积 &lt; 0.70</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">三买成立</td><td>突破 ZG 后回抽，回抽低点 &gt; ZG</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">二买成立</td><td>一买后回调，低点 &gt; 一买低点</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">三卖成立</td><td>跌破 ZD 后反抽，反抽高点 &lt; ZD</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">止损（中枢上方做多）</td><td>中枢下沿 ZD − 区间振幅 × 0.15</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">仓位分档</td><td>中枢上方 3~5 成 / 中枢内 2~3 成 / 下方 0~1 成</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">持股周期</td><td>中枢上方 3~8 周 / 中枢内 3~8 交易日 / 失效 2~5 交易日</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">防狼术</td><td>DIF 与 DEA 同时在 0 轴下不做多；跨轴混合只标注</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">T+0 · T 仓上限</td><td>≤ 总仓 50%；收盘前必须把持股数量还原（做T ≠ 加仓/减仓）</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">T+0 · 单次差价</td><td>1%~3%，下限须覆盖手续费 0.1%~0.15%；一天 ≤ 1~2 次，失败 2 次停手</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px">T+0 · 禁做条件</td><td>中阴阶段 / 中枢失效（只做反T）/ 涨跌停 / 单边趋势 / 重大事件前</td></tr>
      </table>
    </div>
  </div>

  <div class="card">
    <h2 id="g11">⑪ T+0 日内回转（底仓做T）</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：有底仓才谈得上做T，一天结束时持股数量必须还原——这是唯一判断标准。</div>
    <div style="font-size:12px;line-height:1.85;color:#333">

      <div style="background:#f1f6fe;border-left:3px solid #1558b0;border-radius:6px;padding:8px 10px;margin-bottom:12px;color:#1a56a0">
        A股是 <b>T+1</b>：当天买入的份额当天不能卖出。所谓「做T」，是在<b>已经持有底仓</b>的前提下，当天用「先买后卖」或「先卖后买」完成一次回转，把持股数量还原、把差价留下。<br>
        它不是真的 T+0，本质是<b>拿底仓做变相日内交易</b>；目的也不是频繁交易赚大钱，而是<b>摊薄持仓成本</b>。
      </div>

      <div class="rule"><b>两种基本模式：正T 与 反T</b><br>
        <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:4px">
          <tr style="background:#fafafa;color:#666"><td style="padding:5px;width:16%">模式</td><td style="padding:5px;width:42%">动作顺序</td><td>代价与风险</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>正T</b></td><td style="padding:5px">先在低位买入 → 冲高后卖出<b>同等数量</b>（卖的是底仓）</td><td style="padding:5px">买进后继续跌，当天必须把买的那部分亏着卖出，或被迫改成加仓（大忌）</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>反T</b></td><td style="padding:5px">先在冲高处卖出底仓一部分 → 回落后买回<b>同等数量</b></td><td style="padding:5px">卖飞后不回头，当天只能高位买回，差价变成亏损</td></tr>
        </table>
        两种模式都要求<b>结束时持股数量不变</b>。数量一变，就不是做T，是加仓或减仓——判断标准只有这一条。</div>

      <div class="rule"><b>缠论依据：短差程序（为什么做T要挂在级别上）</b><br>
        原文的<b>短差程序</b>：大级别买点介入后，<b>次级别第一类卖点</b>出现时先减一部分，之后<b>次级别第一类买点</b>出现时回补。这就是做T的理论底层，它天然要求两件事：<br>
        <b>1</b>　大级别定方向、次级别定位置。日线/30 分钟有买点支撑，才允许做正T；大级别没买点，只能做反T（降仓防跌），不能靠做T逆势加仓。<br>
        <b>2</b>　买卖点必须级别自洽。原文二买须由次级别一买构成，所以「低吸」应落在<b>次级别一买（背驰点）</b>，「高抛」应落在<b>次级别一卖（顶背驰点）</b>——不是随便一个相对低位。<br>
        <b>禁做T 的硬性情形</b>：走势类型转换的<b>中阴阶段</b>。多空齐杀、方向待定，此时做T两头挨打，缠论要求减少操作。</div>

      <div class="rule"><b>应用里 T+0 卡的五个判定分支（先看是哪个，再谈动作）</b><br>
        <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:4px">
          <tr style="background:#fafafa;color:#666"><td style="padding:5px;width:30%">卡上显示</td><td>触发条件与含义</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>禁做T（中阴阶段）</b></td><td style="padding:5px">结构处于中阴（走势类型转换期）。此时不给区间、不给仓位，直接停手。</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>只做反T（反弹减，不追买）</b></td><td style="padding:5px">最近中枢已被跌穿/涨破（失效）。结构不支持加仓，只能拿反弹减、回落买回。</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>正T（先买后卖）</b></td><td style="padding:5px">本级别有买点支撑且不属下跌趋势。买回区挂在 ZD~ZD+1%，卖出区挂在 ZG−1%~ZG。</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>反T（先卖后买，降仓防跌）</b></td><td style="padding:5px">走势下跌或出现本级别卖点。卖出区 ZG−1%~ZG 分批减，买回区 ZD 附近。</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>观望（结构未给方向）</b></td><td style="padding:5px">无明确买卖点。只在跌到 ZD 附近小仓接、涨到 ZG 附近才减，中间不动手。</td></tr>
        </table>
        卡上那行<b>现价</b>是查询当时的实时价（拿不到实时才回落最后一根收盘并标出）。买回区/卖出区都是<b>相对现价</b>说的话，先看自己在哪一段，再决定动不动。</div>

      <div class="rule"><b>底仓与仓位：三种滚动法</b><br>
        <b>半仓滚动</b>（最常用）：50% 底仓不动，T 仓 ≤30%，低买高卖循环。<br>
        <b>三成滚动</b>（风险最小，适合新手）：只拿 30% 来回滚，永远留七成不动。<br>
        <b>七成滚动</b>（适合本就重仓要降成本的人）：逢高先 T 出三成、逢低买回，尾盘再校准。<br>
        共同底线：<b>T 仓不超过总仓的一半</b>，且做T资金与底仓分开记账，不要滚着滚着把底仓也滚没了。</div>

      <div class="rule"><b>时间窗口与差价目标（应用里不给分时强弱，这几条要自己看）</b><br>
        <b>9:30–10:00</b>：波动最大，机会多也最容易错。当天第一个高低点常在这半小时内出现。<br>
        <b>10:00–11:30</b>：趋势逐渐明朗，适合顺势做一次。<br>
        <b>13:00–14:00</b>：午后方向选择，常有第二次机会。<br>
        <b>14:30 之后</b>：只做收尾，不新开 T 仓。<br>
        <b>差价目标</b>：单次 <b>1%~3%</b>，下限必须覆盖手续费（印花税+佣金+过户费约 0.1%~0.15%）。<b>不要刻意追 2% 以上</b>，越贪越容易 T 飞。<br>
        <b>单次用时</b>：一个买+卖的完整 T 通常在 10–15 分钟内完成，拖久了就是方向错了。</div>

      <div class="rule"><b>收盘前必须闭环（这条最容易破）</b><br>
        正T 买了没涨上去 → 收盘前<b>卖出原有底仓</b>，把数量还原。<br>
        反T 卖了没跌下来 → 收盘前<b>买回同等数量</b>，把数量还原。<br>
        做不到就认亏平掉，<b>不要把做T被动变成加仓或减仓</b>——这是做T第一大忌，也是"越做越亏"的主要来源。</div>

      <div class="rule"><b>不适合做T的情形</b><br>
        ① <b>涨停 / 跌停</b>：流动性差、空间小，容易买不进卖不出。<br>
        ② <b>单边大涨</b>：做反T容易卖飞；<b>单边大跌</b>：做正T容易套牢。<br>
        ③ <b>重大事件前</b>（财报、政策、股东大会）：不确定性太大。<br>
        ④ <b>振幅过小</b>（日内 &lt;2%）：扣完手续费没剩多少；<b>振幅过大</b>（&gt;8%）：方向易失控。<br>
        ⑤ <b>成交清淡</b>：盘口薄，滑点吃掉差价。</div>

      <div style="background:#fff5f5;border-left:3px solid #e53935;border-radius:6px;padding:8px 10px;margin:10px 0;color:#8e0000;font-size:12px;line-height:1.8">
        <b>港美股不一样，别套 A 股这套</b><br>
        港股、美股本身<b>就是 T+0</b>，可以当日买当日卖，不存在"用底仓做变相 T+0"这个前提。应用对港美股会把 T+0 卡标注为「本身 T+0，不需要底仓」，下方买卖区按<b>缠论短差（次级别一卖减、一买回补）+ 可直接当日平</b>理解，不受 A 股"底仓数量必须还原"的约束。<br>
        <b>注意</b>：能当日平 ≠ 应该当日平。港美股做日内同样要遵守"大级别有买点才做多、方向不明不做"的级别前提。</div>

      <div class="rule"><b>六个常见错误（对照自查）</b><br>
        <b>1</b>　<b>把做T做成加仓</b>：买了没卖，数量变多，成本看似降了其实仓位变重、风险变大。<br>
        <b>2</b>　<b>逆势做正T</b>：大级别下跌中抄底加仓，越T越套。<br>
        <b>3</b>　<b>中阴期硬做</b>：方向待定时来回挨打，手续费+滑点双重损耗。<br>
        <b>4</b>　<b>贪差价</b>：等 3% 以上，结果 T 飞，只能高位追回。<br>
        <b>5</b>　<b>一天做很多次</b>：超过 1–2 次后判断力明显下降，失败 2 次当天就该停手。<br>
        <b>6</b>　<b>用不熟的票做T</b>：不了解它的日内节奏（几点出高低点、跟不跟大盘），胜率会被自己的陌生感吃掉。</div>

      <div style="margin-top:8px;padding:8px 10px;background:#fff3e0;border-radius:6px;font-size:11px;color:#8a4b00;line-height:1.7">
        本应用的 T+0 卡只给<b>结构层的区间与纪律</b>（买回区/卖出区/仓位/差价目标），<b>不给分时强弱判断</b>——白线黄线、分时量能、盘口这些数据日线推不出来，卡上也不会编。分时那一步要自己在行情软件上看：白线持续在黄线上方＝当天强势，可做正T；白线跌破黄线并在下方运行＝当天弱势，只做反T或不做。
      </div>
    </div>
  </div>

  <div class="card">
    <h2 id="g12">⑫ 道氏理论（趋势这个词的祖宗）</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：只回答一件事：趋势到底确认了没有。不猜顶底，等它自己走出来。</div>
    <div style="font-size:12px;line-height:1.85;color:#333">

      <div style="background:#f1f6fe;border-left:3px solid #1558b0;border-radius:6px;padding:8px 10px;margin-bottom:12px;color:#1a56a0">
        一句话：<b>道氏理论只回答一个问题——趋势确认了没有。</b>它不猜顶、不猜底，只认「已经被走出来并互相验证过」的方向。缠论的走势类型其实在说同一件事，只是精度更高。
      </div>

      <div class="rule"><b>三条前提假设（白话版）</b><br>
        <b>1</b>　<b>价格消化一切</b>：所有消息、情绪、预期，最后都落在价格上，不用再去猜消息。<br>
        <b>2</b>　<b>趋势会延续，直到出现明确的反转信号</b>：没反转之前，别逆着做。<br>
        <b>3</b>　<b>历史会重演</b>：不是图形重复，是人性重复——贪婪和恐惧每次长得都差不多。</div>

      <div class="rule"><b>三种趋势：潮汐、波浪、涟漪</b><br>
        <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:4px">
          <tr style="background:#fafafa;color:#666"><td style="padding:5px;width:22%">名称</td><td style="padding:5px;width:20%">持续时间</td><td>通俗理解</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>主要趋势</b>（潮汐）</td><td style="padding:5px">几个月 ~ 几年</td><td style="padding:5px">真正决定你赚不赚钱的那个方向，也就是牛熊</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>次级趋势</b>（波浪）</td><td style="padding:5px">几周 ~ 几个月</td><td style="padding:5px">主要趋势中的回撤/反弹，通常回撤 1/3~1/2</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>短期波动</b>（涟漪）</td><td style="padding:5px">几天以内</td><td style="padding:5px">噪音。做T看它，做仓位别看它</td></tr>
        </table>
        实战含义：<b>次级趋势最容易骗人</b>。牛市里跌 30% 看着像熊市来了，其实只是次级趋势；熊市里反弹 30% 让人以为反转，其实只是次级趋势。</div>

      <div class="rule"><b>主要趋势的三个阶段（这就是牛熊分期的原型）</b><br>
        <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:4px">
          <tr style="background:#fafafa;color:#666"><td style="padding:5px;width:26%">阶段</td><td style="padding:5px;width:37%">盘面特征</td><td>谁在做什么</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>牛市·积累期</b></td><td style="padding:5px">跌不动了、成交清淡、利空满天飞但不再新低</td><td style="padding:5px">聪明钱悄悄买，散户在骂</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>牛市·公众参与期</b></td><td style="padding:5px">趋势明朗、放量上涨、回调浅</td><td style="padding:5px">机构加仓，财经媒体开始看多</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>牛市·过热期</b></td><td style="padding:5px">人人谈股票、鸡犬升天、垃圾股补涨</td><td style="padding:5px">散户大举进场，聪明钱在派发</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>熊市·派发期</b></td><td style="padding:5px">高位反复震荡、量能跟不上、新高越来越勉强</td><td style="padding:5px">聪明钱出货，散户在接</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>熊市·恐慌期</b></td><td style="padding:5px">放量急跌、跌停潮、坏消息连环爆</td><td style="padding:5px">夺门而出，不计成本</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>熊市·绝望期</b></td><td style="padding:5px">缩量阴跌、无人问津、好公司也跌</td><td style="padding:5px">割肉离场，底部在这里形成</td></tr>
        </table>
        <b>记住一句话：牛市在绝望中诞生、在怀疑中成长、在狂热中死亡；熊市反过来。</b></div>

      <div class="rule"><b>两条确认规则（道氏最有用的部分）</b><br>
        <b>1</b>　<b>指数互相验证</b>：主要趋势要由两个以上指数共同确认才算数。美股是工业指数 + 运输指数；A股可以看上证综指 + 深证成指/中证全指，港股看恒指 + 国企指数。<b>只有一个指数创新高，另一个没跟上 → 不确认。</b><br>
        <b>2</b>　<b>成交量验证</b>：主要趋势方向上的上涨要放量，回调要缩量。放量下跌是警报，缩量上涨是虚火。</div>

      <div class="rule"><b>怎么用（三条纪律）</b><br>
        ① <b>不预判顶底</b>，等确认。确认一定晚，但晚的代价远小于错的代价。<br>
        ② <b>次级趋势不逆主要趋势操作</b>：牛市里的回调是买点，熊市里的反弹是卖点。<br>
        ③ <b>趋势没被破坏前，不因为「涨太多了」而清仓</b>；破坏的定义是「高低点结构被反向打破」，不是涨幅。</div>

      <div style="background:#fff5f5;border-left:3px solid #e53935;border-radius:6px;padding:8px 10px;margin:10px 0;color:#8e0000;font-size:12px;line-height:1.8">
        <b>别把它当圣旨</b><br>
        ① <b>确认永远滞后</b>：等两个指数都确认，行情已经走掉一大段，卖在右侧、买在右侧都要付这段成本。<br>
        ② <b>A股指数相关性太高</b>，上证和深成指经常同涨同跌，「互相验证」的信息量打折。<br>
        ③ <b>不解决买什么、买多少</b>：它只管方向和阶段，具体标的是另一件事。</div>

      <div class="rule"><b>和应用的关系（哪些真的用上了）</b><br>
        <b>用了</b>：应用判定「上涨趋势 / 下跌趋势 / 盘整」，本质就是把道氏「高点低点是否依次抬高」机械化——中枢重心抬高＝主要趋势向上。<br>
        <b>没用</b>：应用<b>不做</b>指数互证，也不看成交量趋势（成交只作辅助展示）。所以页面给出的「趋势」是单标的结论，要自己拿大盘对照：<b>个股趋势向上 + 大盘趋势向下，仓位要打折。</b></div>
    </div>
  </div>

  <div class="card">
    <h2 id="g13">⑬ 江恩理论（讲「什么时候」，不讲「什么价」）</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：价格不是随时能动，得等时间到点。只留 50% 回撤、时间窗口、45 度线三条能用的。</div>
    <div style="font-size:12px;line-height:1.85;color:#333">

      <div style="background:#f1f6fe;border-left:3px solid #1558b0;border-radius:6px;padding:8px 10px;margin-bottom:12px;color:#1a56a0">
        一句话：<b>江恩认为价格不是随时都能动，得等时间到点。</b>所以他的工具分两半：一半量<b>时间</b>（周期、纪念日），一半量<b>价格</b>（八分法、角度线）。这一节只留实战能用的三条，神秘的那部分直接跳过。
      </div>

      <div class="rule"><b>核心一 · 时间周期（最容易用的一条）</b><br>
        一波涨跌从起点算，重要转折常落在这些<b>交易日</b>上：<b>30、45、60、90、120、144、180</b>；按<b>周</b>算则是 <b>7、49、90、144</b> 周。<br>
        <b>周年纪念日</b>：前一年同一个日期附近（前后几个交易日）常出现方向变化，因为大资金在那时做年度结算、比价。<br>
        <b>怎么用</b>：不要拿它预测具体哪天反转，而是<b>在这些窗口上多留个心</b>——到了时间窗口又正好出现背驰/顶底分型，那个信号的分量就比平时重。</div>

      <div class="rule"><b>核心二 · 价格八分法（最实用的支撑阻力算法）</b><br>
        把一波上涨（或下跌）的幅度分成八份，回撤位就在这些比例上：<br>
        <b>1/8 ＝ 12.5%　2/8 ＝ 25%　3/8 ＝ 37.5%　4/8 ＝ 50%　5/8 ＝ 62.5%　6/8 ＝ 75%　7/8 ＝ 87.5%</b><br>
        其中 <b>50% 最关键</b>——一半位置破了，这波涨幅等于白涨，多方信心会崩；<b>62.5% 与 37.5%</b> 是次强位置。<br>
        <b>算法</b>：涨了 A 到 B，回撤 50% 的位置 ＝ B −（B−A）×0.5。跌了同理反着算。<br>
        <b>不想手算</b>：第 ⑯ 节有测算卡，填低点/高点直接给出全部八分位与斐波那契位。<br>
        <b>怎么和在应用里用</b>：把日线最近一段上涨的高低点量出来算出这几个价位，再和中枢的 <b>ZG/ZD</b> 对照——<b>两个体系落在同一个价上，这个价位就硬</b>。</div>

      <div class="rule"><b>核心三 · 角度线（1×1 线，45 度线）</b><br>
        <b>1×1 线</b>：时间走一格、价格也走一格，45 度斜上去的那条线。它是江恩体系里的<b>多空分界</b>：<br>
        价格在 1×1 线<b>上方</b>运行 ＝ 强势；<b>跌破</b> 1×1 线 ＝ 强势结束；在<b>下方</b>运行 ＝ 弱势。<br>
        斜率的陡缓还有 1×2（更陡，强势加速）、2×1（更缓，弱势抵抗）。<br>
        画法需要一个起点（重要低点或高点）+ 一个价格单位，所以<b>同一段行情不同人画出来不一样</b>——这是它的软肋。</div>

      <div class="rule"><b>还有两个名字你会在书上看到（知道是什么就行）</b><br>
        <b>四方形 / 成方</b>：价格与时间「成方」——涨了 N 天又涨了 N 元（或 N 个点）时容易转折。听起来玄，实际就是「时间与幅度达到某个对称关系」时人要重新评估。<br>
        <b>轮中轮 / 六角形</b>：把价格和日期排在一个轮盘上找共振。这类工具<b>事后拟合空间极大</b>，不建议当交易依据。</div>

      <div style="background:#fff5f5;border-left:3px solid #e53935;border-radius:6px;padding:8px 10px;margin:10px 0;color:#8e0000;font-size:12px;line-height:1.8">
        <b>必须说清的争议</b><br>
        江恩原文里大量数字带神秘色彩（圣经数字、天文周期、占星），<b>可复现性差、解释空间大</b>，同一段行情能同时找出好几个「江恩转折点」。所以本应用<b>没有做江恩模块</b>，这一节只保留三条能落地、能验证的：<b>50% 回撤位、时间窗口、1×1 斜率</b>。其余当拓展阅读，别拿它下单。</div>
    </div>
  </div>

  <div class="card">
    <h2 id="g14">⑭ 波浪理论（给一个「现在是第几浪」的节奏感）</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：一涨五浪、一调三浪。别追求数得准，只要知道现在是主升还是最后一冲。</div>
    <div style="font-size:12px;line-height:1.85;color:#333">

      <div style="background:#f1f6fe;border-left:3px solid #1558b0;border-radius:6px;padding:8px 10px;margin-bottom:12px;color:#1a56a0">
        一句话：<b>一段趋势走五浪（三推两调），一段调整走三浪（A-B-C）。</b>它的价值不在精确数浪，而在于让你知道「现在这一涨是刚开始，还是最后一冲」。
      </div>

      <div class="rule"><b>推动五浪：一浪启动、二浪回踩、三浪主升、四浪休整、五浪最后一冲</b><br>
        用爬山打比方：<b>1 浪</b>是第一段上坡（多数人不信）；<b>2 浪</b>是坐下歇口气（回撤但没退回起点）；<b>3 浪</b>是真正的主升——最长、最猛、成交最大，也是散户最容易错过的一段；<b>4 浪</b>是半山腰平台（横着磨，磨得人怀疑人生）；<b>5 浪</b>是登顶前最后一段，往往量能缩、指标背离——<b>顶就在这，但最好看也最诱人</b>。</div>

      <div class="rule"><b>三条铁律（波浪理论的骨架，破一条就数错）</b><br>
        <b>1</b>　<b>2 浪不能跌破 1 浪的起点</b>：破了说明这不是 2 浪，整个数法推翻。<br>
        <b>2</b>　<b>3 浪不能是最短的一浪</b>：1、3、5 三里 3 浪必须最长（或至少不是最短）。<br>
        <b>3</b>　<b>4 浪一般不与 1 浪的顶重叠</b>：重叠了要么是别的浪形，要么是「楔形/终结形态」。<br>
        这三条是<b>事后校验器</b>：数完浪，先拿三条铁律自检一遍，破了就别硬数。</div>

      <div class="rule"><b>调整三浪：A-B-C 的三种常见形状</b><br>
        <b>锯齿形（5-3-5）</b>：A 跌得干脆、B 反弹弱、C 再创新低——最常见的下跌调整。<br>
        <b>平台形（3-3-5）</b>：A、B 都温和，B 甚至接近回到起点，C 才跌——横着磨完再跌。<br>
        <b>三角形（3-3-3-3-3）</b>：越收越窄，通常出现在 4 浪或 B 浪，收完就要选方向。<br>
        <b>交替原则</b>：2 浪和 4 浪的形状通常不一样——2 浪简单干脆，4 浪就复杂拖沓，反之亦然。这条能帮你判断「调整是不是快完了」。</div>

      <div class="rule"><b>常用比例（斐波那契，记 4 个数就够）</b><br>
        <b>2 浪</b> 常回撤 1 浪的 <b>50%~61.8%</b>；<b>4 浪</b> 常回撤 3 浪的 <b>38.2%</b>；<b>3 浪</b> 常是 1 浪的 <b>1.618 倍</b>；<b>5 浪</b> 常等于 1 浪，或 1 浪的 0.618/1.618 倍。<br>
        用法同样是<b>找共振</b>：比例位和中枢上下沿撞在一起，那个位置才值得重仓等。第 ⑯ 节的测算卡会把这几档和 3 浪延伸目标一起算出来。</div>

      <div style="background:#fff5f5;border-left:3px solid #e53935;border-radius:6px;padding:8px 10px;margin:10px 0;color:#8e0000;font-size:12px;line-height:1.8">
        <b>波浪理论最大的坑：怎么数都对</b><br>
        同一段行情，五个人能数出五种浪级：可以说这是 5 浪顶，也可以说这只是更大级别 3 浪里的第 1 小浪。<b>事后数总对、当时数总错</b>，这是它最被诟病的地方。所以：<br>
        ① 只用来判断<b>位置感</b>（大概在 3 浪还是 5 浪），不用来精确预测点位；<br>
        ② 数不清就先不数——<b>数不清的时候，说明这本来就是盘整</b>；<br>
        ③ 浪级必须说清是针对哪一段，否则讨论没有意义。<br>
        本应用<b>不做数浪</b>，下面给出的对照只是让你把两套语言对上。</div>

      <div class="rule"><b>波浪与缠论对照（同一个位置的两套说法）</b><br>
        <b>3 浪 ≈ 中枢不断抬高、不断上移的主升段</b>，对应缠论里「上涨趋势 + 中枢升级」；<br>
        <b>4 浪 ≈ 一个新的、更高级别的中枢在形成</b>（横着磨那一段）；<br>
        <b>5 浪 ≈ 末端背驰段</b>——macd 面积比不过前一波、创了新高却涨不动。这一步两套语言完全对得上。<br>
        实战结论：<b>「5 浪位置 + 背驰」是最危险也最诱人的组合，「3 浪起点 + 三买」是最值得上仓位的组合。</b></div>
    </div>
  </div>

  <div class="card">
    <h2 id="g15">⑮ 牛熊市怎么划分（不是感觉，是结构）</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：牛市＝中枢一个个抬高，熊市＝一个个往下掉。看结构，不看跌幅和年头。</div>
    <div style="font-size:12px;line-height:1.85;color:#333">

      <div style="background:#f1f6fe;border-left:3px solid #1558b0;border-radius:6px;padding:8px 10px;margin-bottom:12px;color:#1a56a0">
        一句话：<b>牛市 ＝ 中枢一个比一个高；熊市 ＝ 中枢一个比一个低；震荡市 ＝ 中枢在原地反复。</b>别用「涨了多少」「跌了多久」「大家都怎么说」来判断——那些都是结果，不是依据。
      </div>

      <div class="rule"><b>三档划分标准（对照着看，别只看一条）</b><br>
        <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:4px">
          <tr style="background:#fafafa;color:#666"><td style="padding:5px;width:16%">类型</td><td style="padding:5px;width:42%">结构特征</td><td>其他印证</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>牛市</b></td><td style="padding:5px">周线/日线中枢依次抬高；每个回调低点都高于前一个低点；前高被有效突破后能站稳</td><td style="padding:5px">回调缩量、上涨放量；媒体从冷漠转乐观</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>熊市</b></td><td style="padding:5px">中枢依次下移；反弹高点一个比一个低；前低被跌破后抽不回去</td><td style="padding:5px">反弹缩量、下跌放量；利空一个接一个</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>震荡市</b></td><td style="padding:5px">长期只有一个大中枢，或两个中枢来回重叠；高低点都没突破</td><td style="padding:5px">量能萎缩；涨了没人追、跌了有人接</td></tr>
        </table>
        <b>关键在「依次」两个字</b>：一个中枢抬高不算牛，要连续两三个依次抬高才算；同样，一个中枢破位也不算熊。</div>

      <div class="fig">
        <svg viewBox="0 0 320 138" xmlns="http://www.w3.org/2000/svg">
          <text x="18" y="14" font-size="10" fill="#2e7d32">牛市：中枢逐个抬高</text>
          <line x1="16" y1="122" x2="150" y2="122" stroke="#e0e0e0"/>
          <rect x="18" y="92" width="34" height="14" fill="#e8f5e9" stroke="#2e7d32" stroke-width="1"/>
          <rect x="60" y="68" width="34" height="14" fill="#e8f5e9" stroke="#2e7d32" stroke-width="1"/>
          <rect x="102" y="44" width="34" height="14" fill="#e8f5e9" stroke="#2e7d32" stroke-width="1"/>
          <polyline points="18,110 40,110 55,84 77,84 92,60 114,60 129,36 148,36" fill="none" stroke="#2e7d32" stroke-width="1.6"/>
          <text x="18" y="134" font-size="9" fill="#666">每个回调低点都比上一个高 → 可以拿</text>

          <text x="182" y="14" font-size="10" fill="#c62828">熊市：中枢逐个下移</text>
          <line x1="180" y1="122" x2="314" y2="122" stroke="#e0e0e0"/>
          <rect x="182" y="34" width="34" height="14" fill="#ffe0e0" stroke="#c62828" stroke-width="1"/>
          <rect x="224" y="58" width="34" height="14" fill="#ffe0e0" stroke="#c62828" stroke-width="1"/>
          <rect x="266" y="82" width="34" height="14" fill="#ffe0e0" stroke="#c62828" stroke-width="1"/>
          <polyline points="182,26 204,26 219,50 241,50 256,74 278,74 293,100 312,100" fill="none" stroke="#c62828" stroke-width="1.6"/>
          <text x="182" y="134" font-size="9" fill="#666">每个反弹高点都比上一个低 → 只减不加</text>
        </svg>
        <div class="cap">图 牛熊的结构定义：不看跌幅多大、跌了多久，只看中枢是不是「依次」抬高或下移</div>
      </div>

      <div class="rule"><b>六个阶段的通俗特征与对应操作</b><br>
        <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:4px">
          <tr style="background:#fafafa;color:#666"><td style="padding:5px;width:24%">阶段</td><td style="padding:5px;width:40%">你会看到什么</td><td>仓位怎么做</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>牛市一 · 积累期</b></td><td style="padding:5px">缩量阴跌到跌不动；坏消息不跌了；周线出现底背驰</td><td style="padding:5px">试探建底仓（2~3 成），只买不追</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>牛市二 · 主升期</b></td><td style="padding:5px">中枢抬高、回调变浅、量能温和放大</td><td style="padding:5px">加到 6~8 成，回调就是买点，可做正T</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>牛市三 · 狂热期</b></td><td style="padding:5px">垃圾股补涨、人人谈股票、5 浪+背驰反复出现</td><td style="padding:5px">只减不加，反T 为主，别用杠杆</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>熊市一 · 派发期</b></td><td style="padding:5px">高位横盘、新高勉强、量价背离</td><td style="padding:5px">降到 3 成以下，反弹就减</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>熊市二 · 恐慌期</b></td><td style="padding:5px">放量急跌、跌停潮、坏消息连环爆</td><td style="padding:5px">清到 1 成以内或空仓，不抄底</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>熊市三 · 绝望期</b></td><td style="padding:5px">缩量磨底、无人问津、好票也跌、周线底背驰</td><td style="padding:5px">分批接（每跌一档加一点），不一次打满</td></tr>
        </table>
        <b>这张表有前提：A股不适合满仓穿越熊市。</b>结构给的是概率，仓位决定你能不能活到概率兑现。</div>

      <div class="rule"><b>牛熊转换的三个确认信号（缺一不可，别抢跑）</b><br>
        <b>1</b>　<b>最后一个中枢被反向突破，且回抽不再回到中枢里</b>：牛转熊＝跌破最后一个中枢后反抽进不去；熊转牛＝突破最后一个中枢后回踩不下来。这一条最硬。<br>
        <b>2</b>　<b>大级别出现反向段</b>：月线/周线段的终结，不是日线一笔的事。日线级别的破位多数只是次级趋势。<br>
        <b>3</b>　<b>背驰后不再创新高/新低</b>：连续两次背驰都推不出新高，说明推动力真的没了。<br>
        <b>假信号识别</b>：熊市中的反弹通常<b>回撤前一段跌幅的 1/3~1/2 就停</b>，且越不过前高——这种反弹永远不是反转；牛市中的回调同理，破不了前低就别喊见顶。</div>

      <div class="rule"><b>三个常见误区（说人话版）</b><br>
        <b>1</b>　<b>用跌幅判断熊市</b>：跌 20% 就喊熊、跌 30% 就喊完蛋——牛市里的次级趋势也能跌 30%。要看结构，不是看百分比。<br>
        <b>2</b>　<b>用时间判断</b>：「跌了两年该到底了」——时间不构成理由，结构才构成理由。<br>
        <b>3</b>　<b>把政策底当市场底</b>：政策底、情绪底、市场底是三件事，通常按这个顺序出现，中间可能隔几个月。政策出来只说明有人在管，不说明跌完了。</div>

      <div class="rule"><b>在本应用里怎么自查（三步，都能点到）</b><br>
        <b>第 1 步</b>　切日线，把中枢口径切到「段」（页面那排按钮），看「中枢 N 个」里最近 2~3 个的 <b>ZG/ZD 是抬高还是降低</b>。<br>
        <b>第 2 步</b>　看最近一笔有没有<b>越过上一个中枢的 GG（最高）或 DD（最低）</b>并站稳；只碰到没站稳不算。<br>
        <b>第 3 步</b>　看背驰提示：<b>连续背驰不创新高 ＝ 牛末信号；连续背驰不创新低 ＝ 熊末信号</b>。<br>
        三步都指向同一个方向，才算结论；有两条打架，就当<b>震荡市</b>处理——震荡市的正确做法是半仓、在中枢上下沿高抛低吸，不是猜方向。<br>
        <b>注意</b>：应用只给结构，不给牛熊标签。牛熊是「结构 ＋ 指数互证 ＋ 量能 ＋ 阶段特征」的综合判断，页面只能提供前一项。想要完整判断，得自己把 ⑫ 节那两条确认规则一起用上。</div>
    </div>
  </div>

  <div class="card">
    <h2 id="g16">⑯ 位置测算（江恩八分 / 斐波那契 / 波浪目标）</h2>
    <div style="font-size:12px;line-height:1.85;color:#333">

      <div style="background:#f1f6fe;border-left:3px solid #1558b0;border-radius:6px;padding:8px 10px;margin-bottom:12px;color:#1a56a0">
        前面 ⑬ ⑭ 节讲了怎么算，这一节直接替你算。填一段行情的<b>低点、高点</b>（和可选的现价），一次给出<b>江恩八分回撤位、斐波那契回撤位、把这段当 1 浪的 3 浪延伸目标</b>，并告诉你现价落在哪一档。
      </div>

      <div style="background:#fafafa;border:1px solid #eee;border-radius:8px;padding:10px">
        <div style="font-size:11px;color:#666;margin-bottom:6px">低点 / 高点：取结构图上最近一段明显的上涨或下跌的起止价（前低、前高），别用单根K线的影线。</div>
        <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center">
          <input id="posLo" type="number" step="0.01" inputmode="decimal" placeholder="低点" style="width:22%;min-width:80px;padding:6px;font-size:13px;border:1px solid #ddd;border-radius:6px;background:#fff">
          <input id="posHi" type="number" step="0.01" inputmode="decimal" placeholder="高点" style="width:22%;min-width:80px;padding:6px;font-size:13px;border:1px solid #ddd;border-radius:6px;background:#fff">
          <input id="posPx" type="number" step="0.01" inputmode="decimal" placeholder="现价(可空)" style="width:24%;min-width:90px;padding:6px;font-size:13px;border:1px solid #ddd;border-radius:6px;background:#fff">
          <select id="posDir">
            <option value="up">先涨后回撤</option>
            <option value="down">先跌后反弹</option>
          </select>
          <button onclick="posCalcRun()" style="padding:6px 14px;font-size:13px;color:#fff;background:#8e0000;border:0;border-radius:6px">算一下</button>
        </div>
        <div id="posOut"></div>
      </div>

      <div class="rule" style="margin-top:10px"><b>怎么读结果</b><br>
        <b>1</b>　<b>★ 那两档</b>是最关键的位置：江恩 4/8（50%）和斐波那契 38.2% / 61.8%。回撤停在这几档之上，趋势还算健康。<br>
        <b>2</b>　<b>两套体系撞在同一价</b>（比如 50% 和 62.5% 差不远、又正好是中枢 ZG），这个位置才算硬——单个比例位单独看没有意义。<br>
        <b>3</b>　<b>3 浪延伸目标</b>是「这段当 1 浪、2 浪回撤位站稳之后」的参考，不是当天就能到的价，更不是让你挂单等它。<br>
        <b>4</b>　<b>先跌后反弹</b>时算出来的是阻力位，反弹到 50% 附近上不去，就是熊市里最典型的减仓点（见 ⑮ 节的假反弹识别）。</div>

      <div style="margin-top:8px;padding:8px 10px;background:#fff3e0;border-radius:6px;font-size:11px;color:#8a4b00;line-height:1.7">
        这是<b>位置参考</b>，不是预测。比例位只说「这里可能有人挂单」，会不会真停住要看结构（有没有背驰、是不是中枢上下沿）。本卡不做任何买卖建议。
      </div>
    </div>
  </div>

  <div class="card">
    <h2 id="g17">⑰ 级别自动配套（交易级别 / 定方向 / 精确买卖点）</h2>
    <div style="font-size:12px;line-height:1.85;color:#333">

      <div style="background:#f1f6fe;border-left:3px solid #1558b0;border-radius:6px;padding:8px 10px;margin-bottom:12px;color:#1a56a0">
        一句话：<b>你选的周期是「交易级别」，它不负责定方向，也不负责挑精确买卖点。</b>选日线＝日线交易，那方向要看周线、买卖点要看 30 分钟。这一节说明应用怎么自动补齐，以及为什么是这几级。
      </div>

      <div style="font-size:12px;color:#555;margin-bottom:10px">跑完以后，<b>详细分析顶部会常驻一行</b>「本次自动配级别：周线（定方向）→ 日线（交易级别）→ 30分钟（精确买卖点）」；如果中途降级或没授权，原因也写在同一行里，不用回翻行情面板。结果页最上面先是 3号结构解读，再是操作结论。</div>

      <div class="rule"><b>级别链是 8 级（这一版补齐季线、年线）</b><br>
        缠论原文的级别是一条固定链，<b>大体按 5 倍递进</b>：<b>1分钟 → 5分钟 → 30分钟 → 日线 → 周线 → 月线 → 季线 → 年线</b>。上一版只做到月线，季线和年线漏掉了；这一版补上——季线由 3 根月线合成、年线由 12 根月线合成，数据直接从月线源取，能回到 20 年以前（工商银行有 242 根月线，够 81 根季线、21 根年线）。<br>
        <b>要知道季线/年线的结构天然稀疏</b>：实测工商银行 21 根年线只画出 1 笔、81 根季线只画出 4 笔 1 个中枢——不是程序错，而是一年只有一根 K 线，20 年也翻不出几个大波段。季线、年线用来回答「这个大方向对不对」，不要指望它给精确买卖点；买卖点永远靠下面那一级。
      </div>

      <div class="rule"><b>配套表（缠论原文链，唯一口径）</b><br>
        <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:4px">
          <tr style="background:#fafafa;color:#666"><td style="padding:5px;width:18%">交易级别</td><td style="padding:5px;width:18%">定方向（大）</td><td style="padding:5px;width:20%">定精确买卖点（小）</td><td>说明</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>年线</b></td><td style="padding:5px">无</td><td style="padding:5px">季线</td><td style="padding:5px">已是最大周期，没有更大级别可定方向</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>季线</b></td><td style="padding:5px">年线</td><td style="padding:5px">月线</td><td style="padding:5px">一根季线＝三根月线，季线看年线大势</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>月线</b></td><td style="padding:5px">季线</td><td style="padding:5px">周线</td><td style="padding:5px">月线看季线大势，周线挑进场点</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>周线</b></td><td style="padding:5px">月线</td><td style="padding:5px">日线</td><td style="padding:5px">周线看月线大势，日线挑进场点</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>日线</b></td><td style="padding:5px">周线</td><td style="padding:5px">30分钟</td><td style="padding:5px">日线的小一级是 30 分钟，不是 60 分钟</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>30分钟</b></td><td style="padding:5px">日线</td><td style="padding:5px">5分钟</td><td style="padding:5px">30 分钟的上级是日线、下级是 5 分钟</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>5分钟</b></td><td style="padding:5px">30分钟</td><td style="padding:5px">1分钟</td><td style="padding:5px">5 分钟的上级是 30 分钟（1 分钟最易被限流）</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px"><b>1分钟</b></td><td style="padding:5px">5分钟</td><td style="padding:5px">无</td><td style="padding:5px">已是最小周期，没有更小级别挑买卖点</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px">60分钟</td><td style="padding:5px">日线</td><td style="padding:5px">30分钟</td><td style="padding:5px">补充周期，不在原文链上，夹在日线与 30 分钟之间</td></tr>
          <tr style="border-top:1px solid #eee"><td style="padding:5px">15分钟</td><td style="padding:5px">30分钟</td><td style="padding:5px">5分钟</td><td style="padding:5px">补充周期，不在原文链上，夹在 30 分钟与 5 分钟之间</td></tr>
        </table></div>

      <div class="rule"><b>为什么是 30 分钟，而不是 60 分钟？</b><br>
        级别链只有一条（缠论原文）：<b>1分钟 → 5分钟 → 30分钟 → 日线 → 周线 → 月线 → 季线 → 年线</b>，中间没有 60 分钟这一级，所以日线的「次级别」只能是 30 分钟。这也是 App 引擎（笔 / 段 / 中枢）一直用的口径。<br>
        60 分钟、15 分钟是行情软件为了方便看盘加的补充周期，不在原文链上。手动选了这两个周期时，自动配级别仍按「夹在哪两级之间」处理——60 分钟用日线定方向、30 分钟定买卖点；15 分钟用 30 分钟定方向、5 分钟定买卖点，提示行会标明「不在原文级别链上」。<br>
        <b>代价要说清</b>：夹位周期算出来的中枢级别，是用相邻两级口径反推的近似，不是原文口径——真按缠论做，就用上面那条链。</div>

      <div class="rule"><b>应用里怎么自动跑（默认开启）</b><br>
        <b>第 1 步</b>　在「周期」下拉里选交易级别（比如日线）。<br>
        <b>第 2 步</b>　下方「自动配级别」默认开着，会显示本次的三级：<b>周线定方向 · 日线交易 · 30分钟定精确买卖点</b>。<br>
        <b>第 3 步</b>　点「拉取行情并分析」，应用依次拉三个周期，然后走<b>级别联立同一条渲染链</b>（不是另做一套逻辑）：最上方的联立裁决说明方向，中间是交易级别的结构与中枢，最下方给出小级别的精确买卖点。<br>
        <b>关掉开关</b>就只算当前周期（老行为），选择会存在本机，下次进来还是这个设置。</div>

      <div class="rule"><b>拉取失败会自己往下降（重要）</b><br>
        三级不是每次都能拉到（分钟级按 IP 限流、港美股分钟级更不稳）。顺序是：<b>三级 → 两级（去掉最小级）→ 只算本级</b>。<br>
        提示行会写清降到了哪一级，例如「周线 200 根 · 日线 600 根（30分钟拉取失败，已降级）」。<b>降级后方向判断仍然有效，只是买卖点退回本级</b>——不会因为缺一个小级别就整页空白。<br>
        降级永远向「本级」收敛：1 分钟交易时若 1 分钟数据拿不到，不会退成只看 5 分钟，而是直接报错让你换周期。</div>

      <div class="rule"><b>授权与免费边界</b><br>
        <b>三级联立</b>需要 Pro 授权；未授权（试用结束）时自动配级别会<b>降为两级</b>——用大级别定方向 + 本级结构，页面会注明「三层联立需授权，已自动降为周线 → 日线」。两级联立是永久免费的。<br>
        要么补授权，要么把「自动配级别」关掉只算本级，两条路都不影响单级别结构分析。</div>

      <div style="background:#fff3e0;border-radius:6px;padding:8px 10px;margin-top:10px;font-size:11px;color:#8a4b00;line-height:1.7">
        <b>级别越小 ≠ 越准</b>：1 分钟、5 分钟噪音大、假信号多，只适合用来挑「今天几点进、几点出」，不适合用来判断「该不该买」。方向永远由大级别说话——大级别方向不对，小级别再漂亮的买点也只是反弹。这一条是缠论级别联立的本意，也是自动配级别的唯一理由。
      </div>
    </div>
  </div>

  <div class="card">
    <h2 id="g18">⑱ 结论怎么读（每个标签的人话解释）</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：这一节只回答一件事——页面上弹出这个词，我到底该做什么、不该做什么。结论是“动作建议”，不是“保证涨”。</div>

    <div class="dict-toc" id="g18toc" aria-label="结论词典固定目录">
      <a href="#g18a">① 操作结论</a>
      <a href="#g18b">② 公式共振</a>
      <a href="#g18c">③ 买卖点</a>
      <a href="#g18d">④ 选股命中</a>
      <a href="#g18e">⑤ T+0</a>
      <a href="#g18f">⑥ 模块边界</a>
    </div>

    <div class="rule" id="g18a"><b>① 分析页 · 操作结论（最优先看这一行）</b><br>
      <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:4px">
        <tr style="background:#fafafa;color:#666"><td style="padding:5px;width:24%">结论</td><td style="padding:5px">人话解释 / 该怎么做</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px"><b style="color:#137333">可试单</b></td><td style="padding:5px"><b>可以轻仓买入试单验证</b>：现价已经在买区附近（默认 ±3%），先用小仓位试，不是确认满仓。仓位按卡片给（常见 0–1 成）；跌破止损立刻走；试单阶段<b>不加仓、不摊平</b>。后续走出二买/三买、放量突破或回踩不破，才谈加仓。</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px"><b style="color:#1a56a0">等回踩</b></td><td style="padding:5px"><b>现在不追</b>：现价高于买区，或还在买区下方没止跌。挂好提醒，等回到买区附近且不破止损再进；没回来就放弃这一只。</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px"><b style="color:#6b7078">观望</b></td><td style="padding:5px"><b>暂不建仓</b>：结构没给做多条件，或现价没站上触发位。空仓也是仓位，不要为了“手痒”开单。</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px"><b style="color:#c62828">先离场</b></td><td style="padding:5px"><b>已经跌破止损</b>：先卖出，不补仓、不抄底。止损是纪律，不是预测。</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px"><b style="color:#b45309">只做反弹</b></td><td style="padding:5px"><b>不是趋势买点</b>：原中枢已失效或只有超短结构，只能在区间下沿做一次快进快出；跌破止损停手，到区间中位就走，不恋战、不重仓。</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px"><b style="color:#1a56a0">区间操作</b></td><td style="padding:5px"><b>箱体里高抛低吸</b>：下沿附近买、上沿附近卖；跌破下沿止损。不要在中间追。</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px"><b style="color:#1a56a0">按计划执行</b></td><td style="padding:5px">结构没命中上面几类，按卡片里的买区、止损、止盈、仓位原样执行，不自己改条件。</td></tr>
      </table>
      <span style="color:#666">颜色只是提示：红/深红偏买，绿偏卖，灰/橙偏观望；最终以文字结论和点位为准。</span>
    </div>

    <div class="rule" id="g18b"><b>② 公式共振 · 公式结论（分析页与选股页共用）</b><br>
      <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:4px">
        <tr style="background:#fafafa;color:#666"><td style="padding:5px;width:24%">公式结论</td><td style="padding:5px">说明</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px"><b style="color:#8e0000">强共振 · 买</b></td><td style="padding:5px">结构买点 + MACD 底背近（≤3 根）+ 主力吸货/做T加，三条里至少两条同向。是<b>最强一档</b>，但仍要等价格在买区、仍要设止损。</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px"><b style="color:#b45309">共振 · 买</b></td><td style="padding:5px">有结构买点，且底背或做T加至少一条成立。比“仅结构”多一层确认，可以按仓位试单。</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px"><b style="color:#6b7078">仅结构买点</b></td><td style="padding:5px"><b>只有形态，没有力度确认</b>：MACD 没底背、筹码没吸货。可以观察，不建议直接重仓；等底背/放量/二买再确认。</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px"><b style="color:#0b6b38">强共振 · 卖</b></td><td style="padding:5px">结构卖点 + 顶背近 + 做T减同向。持仓要减，不要在这里接。</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px"><b style="color:#0b6b38">卖点结构</b></td><td style="padding:5px">有卖点形态，但力度确认不完整。先减仓或观望，不追多。</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px"><b style="color:#8a5200">观察 · 底背/做T窗口</b></td><td style="padding:5px"><b>只是“快到位了”，不是买点</b>：底背或做T加出现，但结构买点还没成形。加入自选等确认，不提前接飞刀。</td></tr>
        <tr style="border-top:1px solid #eee"><td style="padding:5px"><b style="color:#6b7078">无共振</b></td><td style="padding:5px">公式派没有近期信号。按引擎主口径执行，或直接不做。</td></tr>
      </table>
      <span style="color:#666">“一买形态命中、但底背已过期”只算形态记忆，<b>不计入买点</b>；页面会写明底背已多少根前。</span>
    </div>

    <div class="rule" id="g18c"><b>③ 买卖点 · 一买 / 二买 / 三买 / 类二买</b><br>
      <b>一买</b>：下跌末端第一次力度衰竭，位置最低、最险，必须靠底背确认。<br>
      <b>二买</b>：一买后反弹再回踩，<b>不破前低</b>，比一买安全，是“试单转确认”的关键位置。<br>
      <b>三买</b>：突破中枢上沿后回踩，<b>不跌回中枢</b>，趋势确认后上车；追高不算三买。<br>
      <b>类二买</b>：形态像二买但级别/中枢位置不完全标准，作参考，不当标准二买重仓。<br>
      卖点一卖/二卖/三卖反过来。标签里的“<b>N 根前</b>”是距离最后一根 K 线的根数；“<b>盘1买9笔 / 一买五段下跌A</b>”是命中的公式形态，不是让你按形态名下单。
    </div>

    <div class="rule" id="g18d"><b>④ 选股页 · 命中与联动复核</b><br>
      <b>选股命中</b>：扫描那一刻，这只票在回看窗口内出现过该买点。它是<b>候选</b>，不是成交信号。<br>
      <b>同口径仍在窗口内</b>：点进分析后，用同样的周期和根数重算，这个点还在。可以继续看操作结论。<br>
      <b>本次重算未再命中</b>：新 K 线或结构重算把这个点推出去了。<b>选股页是扫描时快照，以分析页为准</b>，不要再按旧图买。<br>
      <b>扫描完成：N 只 · 命中 M · 无买点 X · 样本不足 S · 取数失败 F</b>：样本不足是新股或历史太短，App 已自动把 100→200→600 根回溯过一遍仍不足 4 笔，不是看空；取数失败才是接口/网络问题。两类票都不参与排序，也不冒充“没命中”。
    </div>

    <div class="rule" id="g18e"><b>⑤ T+0 结论（有底仓才看）</b><br>
      <b>正T</b>：先买后卖，低吸高抛，收盘数量还原。<b>反T</b>：先卖后买，冲高减、回落接。<br>
      <b>禁做T（中阴阶段）</b>：走势类型转换、方向待定，多空齐杀，做了容易两头挨打，直接不做。<br>
      <b>观望（结构未给方向）</b>：没有底仓优势或区间不够，今天不做T。<br>
      <b>硬规矩</b>：没有底仓不做T；收盘持股数量必须与早盘一致；T 的部分亏了也要按计划平，不把做T做成加仓。
    </div>

    <div class="rule" id="g18f"><b>⑥ 复盘 / 3号 / 持仓 / 台账 的结论边界</b><br>
      <b>复盘</b>：情景推演是“如果…就…”的计划，不是买卖点；次日按分析页的结构和点位执行。<br>
      <b>3号</b>：只把引擎结论翻成四段人话，不给新点位、不预测、不自动交易；分析页叫「结构解读」，复盘页叫「复盘副驾」，两套文案不混用。<br>
      <b>持仓</b>：浮盈浮亏按现价算，不等于已实现；只有平仓才结算胜率。<br>
      <b>台账</b>：登记的是“判断”，成立/失效要如实标；胜率是统计，不是保证下一笔。
    </div>

    <div class="toc-return">
      <a href="#g18toc">↑ 回词典目录</a>
      <a href="#g19">⑲ 完整流程</a>
      <button data-sub="guide" data-anchor="g19s0">从流程第 0 步开始</button>
      <button data-back="more">← 返回更多</button>
    </div>
  </div>

  <div class="card">
    <h2 id="g19">⑲ 从选股到买卖点：一套完整操作流程</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f8fa;border-left:3px solid #c9cdd4;padding:5px 8px;border-radius:4px;margin:6px 0 10px"><b>说人话</b>：不要一上来就满仓。顺序是<b>选股 → 读结果 → 点分析 → 联动复核 → 看操作结论 → 精确点位 → 小仓试单 → 记录 → 复盘</b>。每一步都能停，不符合就换下一只。</div>

    <div class="flow-toc" id="g19toc" aria-label="完整流程固定目录">
      <a href="#g19s0">0 设开关</a>
      <a href="#g19s1">1 选候选</a>
      <a href="#g19s2">2 读结果</a>
      <a href="#g19s3">3 点「分析」</a>
      <a href="#g19s4">4 看结论</a>
      <a href="#g19s5">5 多级别</a>
      <a href="#g19s6">6 仓位</a>
      <a href="#g19s7">7 记录</a>
      <a href="#g19s8">8 复盘</a>
    </div>

    <div class="rule" id="g19s0"><b>第 0 步 · 先把三个开关设对</b><br>
      <b>行情源</b>：选“在线行情”，A 股输 6 位代码或名称；港股加 hk（如 hk00700）。<br>
      <b>拉取根数</b>：<b>留空=自动</b>，日线会按 2400→1500→1023→600 补拉，不用手填。<br>
      <b>自动配级别</b>：日常选股阶段保持默认即可；从选股点“分析 ›”时应用会<b>自动暂停</b>，保证与分析同口径。要精确到 30 分钟，等候选通过后再手动打开。
    </div>

    <div class="rule" id="g19s1"><b>第 1 步 · 在「选股」页筛候选</b><br>
      <b>股票池</b>：先选“全市场 · 成交额”；只想看熟悉的方向，选“热门板块”；有明确代码，选“自定义代码”。<br>
      <b>扫描数量</b>：第一次填 <b>200</b> 试手；确认速度和结果后再改 <b>0</b> 扫全市场（约 5600 只，耗时长）。<br>
      <b>周期 / 回看窗口</b>：日线 + 10 根，适合找“最近两周内的一买/二买”。窗口越大，越容易翻到旧点，越要核对日期。<br>
      <b>买点勾选</b>：新手先只勾<b>一买 + 二买</b>；三买要等趋势确认，类二买只作参考。四类全勾会明显变多。<br>
      <b>每只根数</b>：自动（日线 600）即可。点了“搜索买点”后，若某只票不足 4 笔，App 会自动拉更长历史再算，不用手改。
    </div>

    <div class="rule" id="g19s2"><b>第 2 步 · 读选股结果，不要见红就买</b><br>
      每一行按四段读：<b>名称/代码/现价</b> → <b>买点徽标（一买 · N 根前 · 价格 · 形态）</b> → <b>公式结论 / 买分 / 末根 / 实到根数</b> → <b>“分析 ›”</b>。<br>
      <b>买分</b>是公式把结构、背驰、吸货、做T几个条件相加的分数（0–100），越高说明同向条件越多；<b>它不是胜率</b>，只用来排序，不能代替止损。<br>
      先按“最近买点”排序。优先看：<b>根数近（1–5 根前）</b>、<b>强共振/共振买</b>、<b>末根是最新交易日</b>。命中 30 只不代表 30 只都能买，通常只留 2–3 只重点看。
    </div>

    <div class="rule" id="g19s3"><b>第 3 步 · 点“分析 ›”，先看 3号，再看联动复核</b><br>
      应用会锁定<b>选股同周期、同根数</b>（日线 600 根），并暂停自动配级别。结果页顺序固定：<br>
      <b>第一张 · 3号结构解读</b>：四段自动生成，先把这次结构的结论、证据、反证和下一步说清楚；结论锚定这次锁定的选股周期，不拿更大级别的买区替代；它只解释，不替代下面的操作结论。<br>
      <b>第二张 · 选股联动复核</b>：看“同口径仍在窗口内 / 本次重算未再命中”。未再命中 → 这只放弃，不要用选股页的旧价格下单。<br>
      <b>第三张 · 操作建议</b>：再读第一行：<b>可试单 / 等回踩 / 观望 / 先离场 / 只做反弹</b>。
    </div>

    <div class="rule" id="g19s4"><b>第 4 步 · 用操作结论决定“做不做、怎么做”</b><br>
      <b>可试单</b>：现价在买区 ±3%，<b>轻仓买入试单验证</b>；按卡片仓位（常见 0–1 成），跌破止损立刻走，不加仓。<br>
      <b>等回踩</b>：不追，挂提醒等回踩买区；没回来就换票。<br>
      <b>观望</b>：不建仓；等站上触发位并回抽不破再说。<br>
      <b>先离场</b>：已跌破止损，卖出，不补。<br>
      <b>只做反弹</b>：只做区间下沿的快进快出，小仓、短周期，不按趋势单拿。<br>
      <b>3号只解释，不替你改结论</b>：四段写得再顺，也不能把“观望”读成“可试单”；执行仍以操作卡的点位与止损为准。<br>
      记住：<b>“可试单”只是允许你用很小仓位去验证，不是让你满仓相信。</b>
    </div>

    <div class="rule" id="g19s5"><b>第 5 步 · 要更精确的买卖点，再开多级别</b><br>
      候选通过日线联动复核后，回到分析页手动打开“自动配级别”，让它跑<b>周线（定方向）→ 日线（交易）→ 30分钟（精确买卖点）</b>。<br>
      只在这一种情况下用 30 分钟买点：<b>周线/日线方向不空，30 分钟出现一买/二买/三买</b>。大级别在跌，30 分钟再漂亮也只是反弹。<br>
      不想开多级别，就按日线的买区、止损、止盈执行；不要用 30 分钟的图去改日线的止损。
    </div>

    <div class="rule" id="g19s6"><b>第 6 步 · 仓位与下单</b><br>
      <b>仓位口径</b>：1 成 = 总资金 10%；0–1 成就是最多 10%，先拿其中一半去试。<br>
      <b>试单</b>：0–1 成，先拿计划仓位的三分之一到一半去验证，不一次打满。<br>
      <b>加仓</b>：只在二买/三买成立、或突破后回踩不破时加；亏损不加、跌破止损不加。<br>
      <b>止损</b>：用卡片给的价位，不用“再等等”；单笔亏损控制在总资金能承受的范围。<br>
      <b>止盈</b>：先看第一目标，到了减一部分；剩下的按结构持有，不因为一根阳线就全部卖飞。
    </div>

    <div class="rule" id="g19s7"><b>第 7 步 · 记录，不然胜率是假的</b><br>
      选股行的“计入持仓”会带现价跳到持仓页；实际成交后把成本改成真实成交价，数量按实际填。<br>
      没买但想跟踪的，去台账页登记“触发价 / 止损 / 目标”；到点后如实标成立或失效。<br>
      <b>不要只记赚钱的单子</b>；止损的单子也要记，否则胜率和复盘全是自欺。
    </div>

    <div class="rule" id="g19s8"><b>第 8 步 · 复盘与迭代</b><br>
      收盘后去复盘页刷新盘面、生成次日展望；再回看今天的候选：联动复核通过但没涨的，是买点失败还是大盘拖累？<br>
      每周统计一次：触发数、成立数、止损数、平均盈亏。连续几周都亏，先停手改流程，不要加钱。
    </div>

    <div style="background:#fff3e0;border-radius:6px;padding:9px 10px;margin-top:10px;font-size:11px;color:#8a4b00;line-height:1.75">
      <b>30 秒决策树</b><br>
      选股命中 → 点分析 → 联动复核“仍在窗口内”？<br>
      否 → 放弃。<br>
      是 → 操作结论是“可试单”？<br>
      是 → 现价在买区、止损明确 → 轻仓试单；否则等回踩。<br>
      否（观望/先离场/只做反弹）→ 不做趋势单，或只做小仓反弹。<br>
      <b>三条红线</b>：选股页不是成交信号；可试单不是满仓信号；任何单子都必须先有止损。
    </div>

    <div class="toc-return">
      <a href="#g19toc">↑ 回流程目录</a>
      <a href="#g18">⑱ 结论词典</a>
      <button data-sub="guide" data-anchor="g18a">查操作结论词典</button>
      <button data-back="more">← 返回更多</button>
    </div>

    <h2 id="g20">⑳ 书本战法 1—26 与竞价流水线：怎么用、怎么读</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f9fc;border-left:3px solid #1a4b8c;padding:5px 8px;border-radius:4px;margin:6px 0 10px">
      <b>说人话</b>：战法页不是「点一下就出票」的黑箱。书本战法把书上的<b>每一条条件</b>都摊开成步骤，<b>硬判（✔/✘）</b>是书上写死的、<b>对照（—）</b>是书上有但引擎判不了或只给你看的、<b>执行</b>是书上让你自己下单的动作。看清哪一步没过，比看总命中数重要。
    </div>

    <div class="flow-toc" id="g20toc" aria-label="战法指南固定目录">
      <a href="#g20s0">0 怎么进 · 三档判定</a>
      <a href="#g20s1">1 22 个战法总表</a>
      <a href="#g20s2">2 战法10 书页口径</a>
      <a href="#g20s3">3 分时段三节点</a>
      <a href="#g20s4">4 战法13 主力521</a>
      <a href="#g20s5">5 战法14 换手捉妖</a>
      <a href="#g20s6">6 常见误读</a>
    </div>

    <div class="rule" id="g20s0"><b>第 0 步 · 入口与三档判定</b><br>
      战法页 → 战法库：<b>书本战法默认全勾</b>（模板和自定义要自己勾）。点卡片标题展开，能看到这本书的<b>操作分解逐步原句</b>与口径标签（竞价 / 日线 / 人工 / 执行）。<br>
      <b>✔ 硬判</b>：条件可量化、能算，必须全过才算命中。<br>
      <b>— 对照</b>：书上写了，但需要盘口/人工/竞价快照，引擎只把实测值摆出来，不参与命中。<br>
      <b>执行</b>：买入、止盈、止损这类动作，引擎不代判。<br>
      <b>怎么跑</b>：勾好战法 → 填股票池与扫描数量 → 点「扫描战法」。竞价类战法（战法10、战法1）必须等 <b>9:25 之后</b>的快照才有意义，盘后跑只会显示「无竞价快照 → 未判定」，这是正确行为。
    </div>

    <div class="rule" id="g20s1"><b>第 1 步 · 26 个书本战法一览（书页 → 一句话）</b>
      <table style="width:100%;border-collapse:collapse;font-size:10.4px;margin-top:6px;line-height:1.5">
        <tr style="background:#f4f7fb;color:#33475b"><th style="text-align:left;padding:4px 5px;border:1px solid #e3e9f2">战法</th><th style="text-align:left;padding:4px 5px;border:1px solid #e3e9f2">书页</th><th style="text-align:left;padding:4px 5px;border:1px solid #e3e9f2">书上一句话</th></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>1 竞价选股</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P3—P4</td><td style="padding:4px 5px;border:1px solid #edf1f6">竞价涨幅 3%~5%、量比≥5、流通盘小、外盘大，抢涨停基因</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>2 涨停回调</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P5—P6</td><td style="padding:4px 5px;border:1px solid #edf1f6">涨停后回调不破关键位，缩量到位再启动</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>3 天衣无缝</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P7—P8</td><td style="padding:4px 5px;border:1px solid #edf1f6">涨停/大阳后横盘无缝衔接，次日高开 4% 介入</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>4 反包上影</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P9—P11</td><td style="padding:4px 5px;border:1px solid #edf1f6">上影线次日被反包，均线多头，底部横盘突破即启动</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>5 双均线</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P13</td><td style="padding:4px 5px;border:1px solid #edf1f6">双均线三档胜率，按档位定仓位</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>6 盘口暗语</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P15—P16</td><td style="padding:4px 5px;border:1px solid #edf1f6">111 / 6868 等挂单暗语，只读，需逐笔明细</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>7 蛟龙出海</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P17—P18</td><td style="padding:4px 5px;border:1px solid #edf1f6">长期横盘后一根放量大阳出水，i问财可筛</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>8 一字涨停</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P19—P20</td><td style="padding:4px 5px;border:1px solid #edf1f6">一字板形态，次日接力需看封单与换手</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>9 飞雁开路</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P21—P22</td><td style="padding:4px 5px;border:1px solid #edf1f6">涨停大阳 + 均线多头 → 整理缩量 → 再放量突破</td></tr>
        <tr style="background:#fffaf0"><td style="padding:4px 5px;border:1px solid #edf1f6"><b>10 竞价涨停选股器</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P23—P24</td><td style="padding:4px 5px;border:1px solid #edf1f6">9:25—9:30 用 i问财 搜四条，优中选优后分仓买入</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>11 龙回头</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P25—P26</td><td style="padding:4px 5px;border:1px solid #edf1f6">龙头高位回调至支撑，缩量小阴小阳带下影后反抽</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>12 CCI 月线翻倍</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P27—P28</td><td style="padding:4px 5px;border:1px solid #edf1f6">月线 CCI 由 -100 上穿 +100，翻倍行情起点</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>13 主力521</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P29—P30</td><td style="padding:4px 5px;border:1px solid #edf1f6">5/21 金叉倍量阳 → 次日 >5% → 两个入场点、两个卖出点</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>14 换手捉妖</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P31—P42</td><td style="padding:4px 5px;border:1px solid #edf1f6">加速板 / 反包加速板 / 单日 K 线换手 / 多日 K 线换手</td></tr>
        <tr style="background:#fff8f7"><td style="padding:4px 5px;border:1px solid #edf1f6"><b>15 龙头剖析</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P43—P57</td><td style="padding:4px 5px;border:1px solid #edf1f6">情绪周期九阶段定位 → 极端弱势里做超跌人气核心的试错买点 → 指数与情绪共振后加速</td></tr>
        <tr style="background:#f6fbf7"><td style="padding:4px 5px;border:1px solid #edf1f6"><b>16 蚂蚁上树</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P59—P61</td><td style="padding:4px 5px;border:1px solid #edf1f6">底部打压缩量 → 5 连小阳收复失地 → 放量大阳破 10 日线 → 回调第一/二根阴线轻仓、阳克阴加仓</td></tr>
        <tr style="background:#f7f9f4"><td style="padding:4px 5px;border:1px solid #edf1f6"><b>17 擒龙捉妖</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P63—P70</td><td style="padding:4px 5px;border:1px solid #edf1f6">启动价 10 元以下 + 涨停板启动 + 以涨停价站上 5 日线 + 5/10/20 多头排列 + 启动放量</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>18 双指标妖股</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P71—P73</td><td style="padding:4px 5px;border:1px solid #edf1f6">MACD&gt;0 + KDJ(60,20,5) 金叉 + 站上 20 日线 + 股价&lt;6 元 + 非 ST + 叠加热门题材</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>19 SAR 抛物线</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P75—P76</td><td style="padding:4px 5px;border:1px solid #edf1f6">参数 4,2,2,6；绿圆转红圆建仓、红转绿离场；红圈不足 5 个不构成单一买点</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>20 可转债三步成妖</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P77—P79</td><td style="padding:4px 5px;border:1px solid #edf1f6">剩余规模 ≤5 亿 + 剩余年限 &gt;5.5 年 + 股东配售率 &gt;60%，再结合大盘分仓</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>21 量价反包</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P81—P82</td><td style="padding:4px 5px;border:1px solid #edf1f6">前一日 J&lt;20 → K 线反包 + 量反包 → 涨停阳线最佳 + 站上 5 日线 → 量价八口诀 → 90% 筹码集中度&lt;20%</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>22 涨停三连阴低吸</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P83—P84</td><td style="padding:4px 5px;border:1px solid #edf1f6">首板缓慢上攻非一字 → 次日高开非小阳 → 三根小阴不破首板开盘价 + 阶梯缩量 → 尾盘最后 5 分钟入场</td></tr>
        <tr style="background:#f7f9f4"><td style="padding:4px 5px;border:1px solid #edf1f6"><b>23 双阳定乾坤</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P85—P87</td><td style="padding:4px 5px;border:1px solid #edf1f6">首板倍量涨停 → 洗盘段逐根缩量 → 二次涨停 → 间隔约 5 个交易日 → 第二板高于第一板实体</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>24 三连阴涨停</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P88—P91</td><td style="padding:4px 5px;border:1px solid #edf1f6">涨停非一字/T 字 → 次日见高价（长上影冲高回落）→ 三真阴连续缩量 → 大阳反包放大为买入信号</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6"><b>25 双指标妖股（标准参数）</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P93—P95</td><td style="padding:4px 5px;border:1px solid #edf1f6">同战法18，但 KDJ 不改参数（默认 9,3,3）；MACD&gt;0 并向上 + MA20 持续向上 + 股价&lt;6 元 + 非 ST + 热门题材</td></tr>
        <tr style="background:#f7f9f4"><td style="padding:4px 5px;border:1px solid #edf1f6"><b>26 双阳单阴</b></td><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap">P96—P99</td><td style="padding:4px 5px;border:1px solid #edf1f6">大阳站上 60 日线 + 股价在前期平台高点附近 + 双阳涨幅 ≥5% + 单阴回踩平台高点/MA60 不破 → 单阴当日买</td></tr>
      </table>
      <div style="font-size:10.3px;color:#8a6d3b;margin-top:5px;line-height:1.6">除战法 6（只读，需逐笔明细）与战法 20（可转债，需集思录三项数据手工录入）外，其余 24 个都能扫；战法 1、10、14 含竞价/分时口径，必须盘中 9:25 后跑；战法 15 的九阶段吃<b>上证日线</b>（App 自动取），战法 16、17、18、19、21、22、23、24、25、26 全走日线，盘后也能跑（23、24、26 讲究盘中执行，白天到点会自己扫）。</div>
    </div>

    <div class="rule" id="g20s2"><b>第 2 步 · 战法 10 到底怎么判（只认书页 P23—P24，非书页步骤已删除）</b><br>
      书 P23—P24 只给<b>四条选股条件 + 两句操作</b>，引擎现在<b>只按书页判六步</b>：四条硬条件 → 优中选优（人工）→ 分仓买入（执行）。<br><b>本轮已删除两条非书页步骤</b>：「图形指标细筛（扩展六条）」与「竞价流水线扩展口径」。前者属于战法 1 的书页口径（P3—P4「形态优中选优」），后者属于战法 1 的竞价流水线，都不该挂在战法 10 头上。竞价试盘/高开/机构特征三段仍在②′ 流水线里跑，只是不再计入战法 10 的命中判定。<br>
      <b>① 涨幅 3%~5%</b>（竞价现价对昨收）：低于 3% 说明当天多方竞价资金力量弱；高于 5% 上方空间不足、风险收益比差。<br>
      <b>② 量比 5 以上</b>：竞价量比过去放大 5 倍，说明有大资金流入。注意书上是 <b>≥5</b>，不是 1~5。<br>
      <b>③ 流通股 10 亿股以下</b>：书上是<b>股数</b>，不是市值。引擎用「流通市值 ÷ 现价」折回亿股再比，避免把低价大盘股和小盘高价股判反。<br>
      <b>④ 外盘大于内盘</b>：外盘是主动买、内盘是主动卖，外盘更大说明买气旺。<br>
      <b>⑤ 题材/形态优中选优（人工）</b>：把选出的股票加自选，同题材里挑最先启动、形态最干净的那只。<br>
      <b>⑥ 分仓买入（执行）</b>：书上明确「分仓」，不一把梭。<br>
      <b>两条口径会打架，谁说了算？</b> 看用途：<b>按书页复盘/学习 → 看书页四条</b>；<b>盘前自动跑流水线选票 → 看扩展口径</b>。两套都不满足但书页四条满足的票，会被标成「书页四条✔」单独提示，不会因为流水线没过就消失。
    </div>

    <div class="rule" id="g20s3"><b>第 3 步 · 分时段三节点（流水线自动跑，不用手点）</b><br>
      <b>09:15—09:20 试盘池（A 段）</b>：全市场涨幅榜前 300 补扫，摸过涨停价的票进池。这段是「谁想拉」，不是「谁能拉成」。<br>
      <b>09:25 高开保留（B 段）</b>：只留高开 1%~5% 的票。高开 &lt;1% 说明承接弱，&gt;5% 追高风险大。<br>
      <b>09:30 竞价精选（C 段）</b>：叠机构特征三阈值 + 图形六条细筛，出最终名单，推到持仓页提醒。<br>
      <b>手动补跑</b>：面板上 A / B / C 三个按钮可单独补跑；「全部」按顺序跑一遍。盘后跑 C 段必然 0 只（9:30 后成交额/手数是全日口径，会把所有票判成巨量），面板已写明，不是故障。<br>
      <b>关掉自动跑</b>：面板开关关掉后只保留手动补跑，适合你只想看某一天的回放。
    </div>

    <div class="rule" id="g20s4"><b>第 4 步 · 战法 13 主力 521：7 步与两个买点</b><br>
      <b>结构</b>：① 5 日线与 21 日线金叉 → ② 金叉当天是<b>倍量阳线</b>（量 ≥ 前 5 日均量 2 倍）→ ③ 次日收阳且涨幅 &gt;5% → ④ 第一入场点（次日盘中回踩不破金叉日实体上沿）→ ⑤ 第二入场点（回调到 MA5 附近缩量）→ ⑥ 第一卖出点（高开放量巨阴）→ ⑦ 第二卖出点（浮盈 20%）。<br>
      <b>扫描口径</b>：只看最近 3 根内是否出现金叉，避免翻出几个月前的旧信号。<br>
      <b>持仓页</b>：持仓行「周期：」下会多一行「战法13 卖出点：…」，直接告诉你现在该看哪个卖点。<br>
      <b>失效</b>：金叉当天不是倍量阳、或次日没收阳且涨 &gt;5%，这条就不成立，不要拿后面的走势倒推。
    </div>

    <div class="rule" id="g20s5"><b>第 5 步 · 战法 14 换手捉妖：四类分支怎么对上号</b><br>
      <b>A 加速板接力</b>：连板加速中，换手充分且筹码上移，接力买。<br>
      <b>B 反包加速板</b>：断板/炸板次日被反包，量能覆盖前日。<br>
      <b>C 单日 K 线换手</b>：一根 K 线内完成大换手（断板日换手明显放大）。<br>
      <b>D 多日 K 线换手</b>：3~5 日累计换手到位，筹码整体交换。<br>
      <b>分时换手</b>：震荡换手 / 板上换手属分时口径，引擎只作对照，需盘中看。<br>
      <b>过期不追</b>：最近涨停已过 &gt;1 日，引擎直接判过期，不给你追高。<br>
      <b>图形细筛</b>：C 段另叠六条（贴 60 日高长上影收阴、近 3 日抛压 K、量 ≥1.8 倍却不涨、量能三日递减、涨幅三日收窄、收盘破 5 日线），把「换手到位但已经走坏」的剔掉。
    </div>

    <div class="rule" id="g20s6"><b>第 6 步 · 常见误读（都是踩过的）</b><br>
      <b>① 把「对照」当「命中」</b>：对照项显示实测值，不代表条件过；命中只数硬判。<br>
      <b>② 盘后跑竞价战法</b>：9:30 后成交额、手数、量比都是全日口径，和 9:25 竞价完全两回事，结果必然难看。<br>
      <b>③ 拿流通市值当流通股</b>：10 亿市值和 10 亿股差着股价倍数，小盘高价股会被误杀。<br>
      <b>④ 量比 5 与量比 1~5 混用</b>：书上要 ≥5（大资金进场），流水线要 1~5（温和放量、不追高），两套逻辑相反，别混着解释。<br>
      <b>⑤ 命中 ≠ 买入</b>：战法只筛「有涨停基因」，买不买还要看大盘、题材、你的仓位。<br>
      <b>⑥ 用后面的走势倒推战法对错</b>：只能验证「当时条件是否成立」，不能拿结果反推口径。
    </div>

    <div class="toc-return">
      <a href="#g20toc">↑ 回战法目录</a>
      <a href="#g19">⑲ 完整流程</a>
      <button data-sub="guide" data-anchor="g18d">查选股命中词典</button>
      <button data-back="more">← 返回更多</button>
    </div>
  </div>

  <div class="gsec">
    <h2 id="g21">㉑ 战法15 情绪周期·龙头剖析 + 战法16 蚂蚁上树：书页怎么落到软件里</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f9fc;border-left:3px solid #1a4b8c;padding:5px 8px;border-radius:4px;margin:6px 0 10px">
      <b>说人话</b>：这两个战法书上全是<b>定性描述</b>（「情绪冰点」「五根小阳收复失地」）。软件不装作能读懂情绪，而是把每一句换成<b>能算的量价代理</b>，并把「什么时间该做什么」直接做成时刻表，到点自己跑。代理口径全部写在卡片和本节里，你可以据此判断它哪一步判偏了。
    </div>

    <div class="flow-toc" id="g21toc" aria-label="战法15/16 指南固定目录">
      <a href="#g21s0">0 入口与判定三档</a>
      <a href="#g21s1">1 情绪九阶段总表</a>
      <a href="#g21s2">2 龙头剖析四步（浙江建投）</a>
      <a href="#g21s3">3 蚂蚁上树十步</a>
      <a href="#g21s4">4 买点与卖点</a>
      <a href="#g21s5">5 时刻表与常见误读</a>
    </div>

    <div class="rule" id="g21s0"><b>第 0 步 · 在哪、怎么判</b><br>
      战法页 → ① 战法库，最后两条就是 <b>w15 龙头剖析：把握情绪节奏</b>（8 步）与 <b>w16 蚂蚁上树（主力吸筹）</b>（10 步）；默认已勾，直接「按战法选股」就跑。<br>
      战法页 → <b>②″ 情绪周期</b> 是 w15 的「大局观」面板：九阶段环 + 当前阶段 + 上证/深成 + 池内涨跌家数，不用扫也能看。<br>
      <b>✔ 硬判</b>：可量化（跌幅、量能比、连阳根数、是否破 10 日线）——必须全过才算命中。<br>
      <b>— 对照</b>：书上写了但只有定性（题材优劣、人气核心、盘中强弱）——只摆实测值，不参与命中。<br>
      <b>执行</b>：试错买点、分仓、铁底清仓这些下单动作，引擎给口令不代下单。<br>
      <b>未判定</b>：w15 第 1 步需要上证日线，没联网取到就记「未判定」，其余步骤照常判——不会因为缺指数就把票判死。
    </div>

    <div class="rule" id="g21s1"><b>第 1 步 · 情绪九阶段总表（书页 P44 → 引擎代理 → 该做什么）</b>
      <table style="width:100%;border-collapse:collapse;font-size:10.3px;margin-top:6px;line-height:1.45">
        <tr style="background:#f4f7fb;color:#33475b"><th style="text-align:left;padding:4px 5px;border:1px solid #e3e9f2">阶段</th><th style="text-align:left;padding:4px 5px;border:1px solid #e3e9f2">书上原话</th><th style="text-align:left;padding:4px 5px;border:1px solid #e3e9f2">引擎代理（上证日线）</th><th style="text-align:left;padding:4px 5px;border:1px solid #e3e9f2">该做什么</th></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap"><b>1 冰点</b></td><td style="padding:4px 5px;border:1px solid #edf1f6">成交低迷</td><td style="padding:4px 5px;border:1px solid #edf1f6">5 日 ≤ -3% 且量能缩到前 20 日的 75% 以下</td><td style="padding:4px 5px;border:1px solid #edf1f6">空仓观察</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap"><b>2 低位分歧</b></td><td style="padding:4px 5px;border:1px solid #edf1f6">资金试错</td><td style="padding:4px 5px;border:1px solid #edf1f6">5 日 ≤ -2% 之后当日收阳</td><td style="padding:4px 5px;border:1px solid #edf1f6">只做超跌人气核心，小仓</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap"><b>3 分歧转强</b></td><td style="padding:4px 5px;border:1px solid #edf1f6">多方胜出</td><td style="padding:4px 5px;border:1px solid #edf1f6">连续两日收阳且站上 5 日线</td><td style="padding:4px 5px;border:1px solid #edf1f6">第一个试错买点</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap"><b>4 加速</b></td><td style="padding:4px 5px;border:1px solid #edf1f6">大阳线，更多人看多</td><td style="padding:4px 5px;border:1px solid #edf1f6">当日 ≥ +2% 收阳</td><td style="padding:4px 5px;border:1px solid #edf1f6">持有，不加</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap"><b>5 一致（高潮）</b></td><td style="padding:4px 5px;border:1px solid #edf1f6">做多情绪高昂</td><td style="padding:4px 5px;border:1px solid #edf1f6">5 日 ≥ +6% 且贴 20 日高 ≤3%</td><td style="padding:4px 5px;border:1px solid #edf1f6">只减不加</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap"><b>6 高位分歧</b></td><td style="padding:4px 5px;border:1px solid #edf1f6">风险初现</td><td style="padding:4px 5px;border:1px solid #edf1f6">贴 20 日高 ≤1.5% 且收阴/长上影，5 日仍 ≥2%</td><td style="padding:4px 5px;border:1px solid #edf1f6">不开新仓</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap"><b>7 分歧转弱</b></td><td style="padding:4px 5px;border:1px solid #edf1f6">空方胜出</td><td style="padding:4px 5px;border:1px solid #edf1f6">今日跌破 5 日线、前一日还在线上</td><td style="padding:4px 5px;border:1px solid #edf1f6">先减，破铁底清</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap"><b>8 分歧加速</b></td><td style="padding:4px 5px;border:1px solid #edf1f6">争相卖出（最美大阴）</td><td style="padding:4px 5px;border:1px solid #edf1f6">当日 ≤ -2.5% 收阴</td><td style="padding:4px 5px;border:1px solid #edf1f6">空仓，不抢反弹</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6;white-space:nowrap"><b>9 新冰点</b></td><td style="padding:4px 5px;border:1px solid #edf1f6">情绪回落</td><td style="padding:4px 5px;border:1px solid #edf1f6">5 日 ≤ -4% 且跌破 20 日线</td><td style="padding:4px 5px;border:1px solid #edf1f6">回到第 1 阶段</td></tr>
      </table>
      <div style="font-size:10.3px;color:#8a6d3b;margin-top:5px;line-height:1.6">
        <b>判定顺序</b>：9 → 8 → 7 → 6 → 5 → 4 → 3 → 1 → 2，自上而下命中即止（同一根 K 线同时像几个阶段时，取更靠「下跌末端」的那个，避免把大阴判成加速）。<br>
        <b>书里的圆环</b>：上升段（红）低位分歧→分歧转强→加速→一致（高潮）；下跌段（绿）高位分歧→分歧转弱→分歧加速→一致（冰点）。软件里红/绿分色与书页一致，当前阶段加粗 + 「现在」标。
      </div>
    </div>

    <div class="rule" id="g21s2"><b>第 2 步 · 龙头剖析的四步（书页 P49—P57 的浙江建投 002761）</b><br>
      <b>① 选形态</b>：市场极端弱势里，最容易走强的是<b>超跌反弹</b>；选「超跌人气核心」，不是选抗跌白马。<br>
      <b>② 不进的时点（4/25—4/26）</b>：4/25 上证跌破 3000 点跌 5.13%，上涨 151 家 / 下跌 4623 家（跌停 683）；4/26 继续跌 1.44%，跌停 283 家。书上原话「<b>跌停几百只的弱市情况下，任何接力一旦加速，都极易引发兑现盘</b>」——这两天都不适合进场。<br>
      <b>③ 第一个试错买点（4/27—4/28）</b>：4/27 大盘反攻 +2.49%，个股配合指数回暖，构成<b>第一个试错买点（小仓位）</b>；4/28 首次爆量，分时在均价线附近强势震荡。<br>
      <b>④ 共振与加速（4/28—4/29）</b>：4/28 13:58 指数回到 0 轴上方走 V 型，同时个股封板 —— 这就是「<b>指数和情绪的共振</b>」；4/29 大盘 +2.41% 确立新周期，个股走出<b>加速涨停</b>才符合预期。<br>
      <b>软件怎么判</b>：第 2 步「120 日高回落 ≥30%」、第 3 步「近 10 日均量 / 前 60 日均量 ≤0.8 且 120 日区间位置 ≤45%」、第 4 步「近 3 日出现量 ≥1.8 倍 5 日均量的收阳且 ≥3%」= 首次爆量、第 5 步「上证当日 ≥0.5% 或 5 日 ≥1% 且阶段 ≥3」= 指数共振、第 6 步给试错口令、第 7 步看次日是否涨停/≥5% 加速。
    </div>

    <div class="rule" id="g21s3"><b>第 3 步 · 蚂蚁上树的十步（书页 P59—P61）</b>
      <table style="width:100%;border-collapse:collapse;font-size:10.3px;margin-top:6px;line-height:1.45">
        <tr style="background:#f4f7fb;color:#33475b"><th style="text-align:left;padding:4px 5px;border:1px solid #e3e9f2">步</th><th style="text-align:left;padding:4px 5px;border:1px solid #e3e9f2">书上要求</th><th style="text-align:left;padding:4px 5px;border:1px solid #e3e9f2">引擎怎么判</th></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6">1</td><td style="padding:4px 5px;border:1px solid #edf1f6">出现在股价底部区域</td><td style="padding:4px 5px;border:1px solid #edf1f6">120 日区间位置 ≤45%，或距 120 日高 ≥25%</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6">2</td><td style="padding:4px 5px;border:1px solid #edf1f6">主力先打压，下跌寻底</td><td style="padding:4px 5px;border:1px solid #edf1f6">小阳段前 8 根里的最高收盘 → 小阳前一根，跌幅 ≥3%</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6">3</td><td style="padding:4px 5px;border:1px solid #edf1f6">打压同时成交量缩量</td><td style="padding:4px 5px;border:1px solid #edf1f6">打压段均量 / 前 20 日均量 ≤0.85</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6">4</td><td style="padding:4px 5px;border:1px solid #edf1f6">5 根连续小阳线，中间不可夹杂阴线</td><td style="padding:4px 5px;border:1px solid #edf1f6">回扫末 12 根：实体 ≤ 振幅 62%、涨幅 0&lt;chg≤3.5%、收盘逐根抬高</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6">5</td><td style="padding:4px 5px;border:1px solid #edf1f6">5 根小阳对应的成交量比较小</td><td style="padding:4px 5px;border:1px solid #edf1f6">小阳均量 ≤ 前 20 日均量 ×0.95</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6">6</td><td style="padding:4px 5px;border:1px solid #edf1f6">收复失地</td><td style="padding:4px 5px;border:1px solid #edf1f6">第 5 根小阳收盘 ≥ 打压段起点收盘 ×0.99</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6">7</td><td style="padding:4px 5px;border:1px solid #edf1f6">5 根之后出现放量大阳，上攻开始</td><td style="padding:4px 5px;border:1px solid #edf1f6">量 ≥1.8 倍 5 日均量，且涨 ≥5% 或涨停</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6">8</td><td style="padding:4px 5px;border:1px solid #edf1f6">放量上攻成功突破 10 日均线</td><td style="padding:4px 5px;border:1px solid #edf1f6">小阳起点在 10 日线下方、大阳收在 10 日线上方</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6">9</td><td style="padding:4px 5px;border:1px solid #edf1f6">回调第一/二根阴线轻仓；阳克阴半仓或重仓</td><td style="padding:4px 5px;border:1px solid #edf1f6">执行层：给口令（第几根阴线 / 是否阳克阴），不代下单</td></tr>
        <tr><td style="padding:4px 5px;border:1px solid #edf1f6">10</td><td style="padding:4px 5px;border:1px solid #edf1f6">10 日线走软或量增升势凝重准备走；有效跌破无条件走</td><td style="padding:4px 5px;border:1px solid #edf1f6">执行层：减仓/清仓两条口令，附 MA10 实测值</td></tr>
      </table>
      <div style="font-size:10.3px;color:#8a6d3b;margin-top:5px;line-height:1.6"><b>过期不追</b>：放量大阳已过 &gt;3 个交易日，引擎直接判「过期不追」——书上的买点是「回调第一/二根阴线」，不是「看到蚂蚁上树就买」。</div>
    </div>

    <div class="rule" id="g21s4"><b>第 4 步 · 买点与卖点（书页 P61 原文口径）</b><br>
      <b>战法16 买入</b>：① 蚂蚁上树出现当天，放量上攻<b>成功突破 10 日均线</b>后，密切关注<b>回调的第一根或第二根阴线</b>，轻仓试探；② 股价形成「<b>阳克阴</b>」（一阳吃掉前几日几根阴线，或吃掉一根阴线），可<b>半仓或重仓</b>出击。<br>
      <b>战法16 卖出</b>：① 10 日均线有<b>走软迹象</b>，或<b>量增而升势凝重</b>时，随时准备离场；② 一旦股价<b>有效跌穿 10 日均线，无条件离场</b>；③ 没来得及离场，可以等反弹再走。<br>
      <b>战法15 买点</b>：只做「第一个试错买点」——指数回暖（阶段 ≥3）+ 个股首次爆量当天，小仓位；<b>不重仓</b>，因为这时还不能确认大盘反弹有持续性。<br>
      <b>战法15 卖点</b>：以<b>爆量阳线的最低价为铁底</b>；跌破铁底或情绪进入第 7/8 阶段就清，不在「分歧加速」里等反弹。<br>
      <b>仓位梯度（书页合起来看）</b>：试错（小仓）→ 确认（阳克阴 / 指数共振上板，半仓或重仓）→ 走软（减）→ 破线（清）。仓位只在这四档之间移动。
    </div>

    <div class="rule" id="g21s5"><b>第 5 步 · 时刻表（内置，不用手动点）与常见误读</b><br>
      <b>时刻表</b>（战法页 ③′）：09:15 A 试盘 → 09:25 B 高开 → 09:30 C 精选 → 09:35 早盘扫描（w3/w4/w7/w8/w9）→ 10:30 盘中（w13/w11）→ 14:30 尾盘（w2/w14）→ 14:55 尾盘最后 5 分钟（w22）→ 15:05 收盘复盘（w15/w16/w18/w19/w21 + 情绪阶段）→ 15:10 可转债速判（w20，手工录入）。竞价三段走②′ 流水线，五个扫描点是④ 里的<b>内置任务</b>（不能删、只能关），到点自动跑，结果进⑤ 战法提醒；15:10 一项不做全市场扫描，只在你录入三项可转债数据后速判。<br>
      <b>① 把九阶段当精确刻度</b>：书上是定性描述，代理只用「涨幅 + 均线 + 距高 + 量能」四类信息，同一天可能同时像两个阶段，引擎按固定顺序取一个——它是<b>定位工具</b>，不是预测器。<br>
      <b>② 用个股情绪代替大盘情绪</b>：九阶段的口径是<b>上证日线</b>，个股只提供「超跌人气核心」与量价。别拿个股涨停去推大盘阶段。<br>
      <b>③ 看到蚂蚁上树就买</b>：书上买点在「突破 10 日线之后的回调第一/二根阴线」，不在 5 连阳当天；大阳已过 3 天就过期。<br>
      <b>④ 5 连阳夹一根小阴也算</b>：书上写「中间不可夹杂阴线」，引擎严格按 5 根全阳判，夹阴即不成立。<br>
      <b>⑤ 把「池内涨跌家数」当全市场</b>：全市场涨跌家数没有稳定接口，面板上的涨跌/涨跌停只统计<b>当前扫描池</b>，卡片已标注口径。<br>
      <b>⑥ 情绪阶段替代仓位管理</b>：阶段只回答「现在该进攻还是防守」，仓位大小还要按你自己的风险和持仓来。
    </div>

    <div class="toc-return">
      <a href="#g21toc">↑ 回本节目录</a>
      <a href="#g20">⑳ 战法 1—16 总表</a>
      <button data-sub="wf" data-anchor="wfEmoRing">去情绪周期面板</button>
      <button data-back="more">← 返回更多</button>
    </div>
  </div>

  <div class="gsec">
    <h2 id="g22">㉒ 战法 17—22（书页 P63—P84）：六套妖股打法怎么落到软件里</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f9fc;border-left:3px solid #1a4b8c;padding:5px 8px;border-radius:4px;margin:6px 0 10px">
      <b>说人话</b>：这六个战法书上都写得像「看图说话」，但每条其实都能落成硬条件。引擎把每一条拆成一步，<b>✔ 硬判</b>能算、<b>— 对照</b>只摆值（板块、题材、量价口诀、参数口径）、<b>执行</b>是书上让你自己下单的动作。战法 20 是全市场里唯一<b>不扫日线</b>的——可转债的规模/年限/配售率不在 A 股行情里，必须你自己录。
    </div>

    <div class="flow-toc" id="g22toc" aria-label="战法17-22 指南固定目录">
      <a href="#g22s0">0 17 擒龙捉妖</a>
      <a href="#g22s1">1 18 双指标妖股</a>
      <a href="#g22s2">2 19 SAR 抛物线</a>
      <a href="#g22s3">3 20 可转债三步成妖</a>
      <a href="#g22s4">4 21 量价反包</a>
      <a href="#g22s5">5 22 涨停三连阴低吸 + 时刻表</a>
    </div>

    <div class="rule" id="g22s0"><b>第 0 步 · 战法 17 擒龙捉妖（P63—P70）：8 步</b><br>
      <b>书页五条</b>：启动价基本 10 元以下 → 基本以涨停板启动 → 以涨停价站上 5 日均线 → 5/10/20 均线多头排列 → 启动时一定要放量。<br>
      <b>引擎口径</b>：① 启动板（近 25 日内最近一根涨停）收盘价 &lt;10 元；② 热点板块（近一月涨幅榜）→ <b>对照</b>，App 无板块接口，只作方向提示、不参与命中；③ 涨停板启动（涨幅 ≥ 涨停幅度−0.35 且收在最高价附近）；④ 涨停当天收盘 &gt; MA5、<b>前一交易日收盘 ≤ MA5</b>（这才是「以涨停价站上」）；⑤ 最新一根 MA5&gt;MA10&gt;MA20；⑥ 启动板量 ≥ 前 5 日均量 1.5 倍。<br>
      <b>进与出</b>：书页让你「回踩 5 日线附近低吸，不追大幅高开」；跌回启动板开盘价下方、或 5 日线下穿 10 日线就走。<br>
      <b>真实数据核对</b>：广汇物流 600603（书页 P68 的 600603 案例）2022-01-14 收 4.07、2022-01-17 收 4.10、2022-04-08 收 4.29 三次 confirmed，均满足「低价 + 涨停启动 + 站上 5 日线 + 多头排列 + 放量」。九安医疗 2022 年那波（书页 P68 案例）第 1 步就卡死——启动价 60 元以上，书页自己写的是「10 元以下」，不硬凑。
    </div>

    <div class="rule" id="g22s1"><b>第 1 步 · 战法 18 双指标妖股（P71—P73）：7 步</b><br>
      <b>两个指标</b>：MACD 是均线构造原理的平滑异同移动平均线（对收盘价平滑后的趋向指标）；KDJ 用价格波动波幅反映强弱与超买超卖。<b>书页要求把 KDJ 参数从 9、3、3 改成 60、20、5</b>——目的是过滤掉一些无效波动。<br>
      <b>问财五条件 → 引擎硬判</b>：① MACD&gt;0（用 DIF 判，12/26/9）② KDJ(60,20,5) 当日金叉且 K 向上 ③ 收盘 &gt; MA20 ④ 收盘 &lt;6 元 ⑤ 名称不含 ST / *ST ⑥ 叠加热门题材 → <b>对照</b>（人工在同一批技术候选里挑最热的）。<br>
      <b>注意</b>：书页举的 9/3/3 是「改之前」，别拿 9/3/3 跑这个战法；引擎里 60/20/5 是独立算的，不动你其他地方的 KDJ。
    </div>

    <div class="rule" id="g22s2"><b>第 2 步 · 战法 19 SAR 抛物线主升浪（P75—P76）：6 步</b><br>
      <b>参数</b>：书页给两套——K 原始 4,2,2,20、K 升级 4,2,2,6。引擎用<b>升级版</b>（步长 2%、极值 6%），参数本身作为对照项显示，不参与命中。<br>
      <b>怎么判</b>：① 圆点颜色（红＝SAR 在 K 线下方，多头；绿＝上方，空头）② 同色圆点 ≥5 个，否则「只出现 5 个以下红圈不构成单一的买进信号」③ 突破/跌破 SAR：<b>绿转红发生在最近 5 根内</b>才算建仓窗口，翻转已经走了 20 根的不叫买点，只叫「持有中」。<br>
      <b>离场</b>：红转绿当天走。书页给的优势是「不会被套、不会错过大趋势」，代价是震荡市会来回打脸——所以第 ②③ 条要一起看。
    </div>

    <div class="rule" id="g22s3"><b>第 3 步 · 战法 20 可转债三步成妖（P77—P79）：5 步 · 手工录入</b><br>
      <b>三条硬条件</b>：① 发行/剩余规模 5 亿以内 ② 剩余年限 &gt;5.5 年（书页逻辑：持股 5% 以上股东配售 6 个月内不能卖，主力拉升不会遇到大额抛售）③ 股东配售率 &gt;60%（股东愿意大比例配售＝对后期上涨有信心）。三条同时满足才是「妖债」。<br>
      <b>为什么不能自动扫</b>：A 股日线里没有转债的规模、年限、配售率，集思录也没有公开接口。引擎的做法是<b>不造数</b>：三项没录入就全显示「未判定」，你按集思录实时数据栏填进去，它立刻给结论。<br>
      <b>最后一步</b>：书页写「结合当下大盘环境分仓操作」——所以它挂在 15:10 一项、和情绪阶段一起看，弱市只做小仓试错。
    </div>

    <div class="rule" id="g22s4"><b>第 4 步 · 战法 21 量价反包（P81—P82）：8 步</b><br>
      <b>书页三步</b>：前一日 K 线对应 KDJ 的 J 值 &lt;20（买入信号）→ 当日 K 线包住前一天形成反包、成交量也要反包住昨日量 → <b>当日收涨停阳线为最佳</b>，并且收盘站上 5 日均线。<br>
      <b>再加两道过滤</b>：量价八大口诀归类（缩量上攻主力锁仓 / 放量滞涨抛盘增强 / 放量上攻趋势加强 / 平量滞涨选择方向；下跌侧：放量缓跌 M 盘增强 / 放量大跌主力逃跑 / 缩放缓跌抛盘减弱 / 缩量大跌没人敢接）＋ 90% 筹码集中度 &lt;20%。<br>
      <b>筹码集中度怎么算</b>：没有真筹码分布接口，引擎把近 120 日每根成交量按当日最高/最低价均匀铺到价格箱，取累计成交 5%~95% 的价格区间，集中度 =（P95−P5）/（P95+P5）。这是<b>成交均价分布估算</b>，不是券商筹码峰；书页示例 15.95% 的量级能对上，但个股会有偏差。<br>
      <b>真实数据核对</b>：002761（浙江建投）2026 年 4—9 月共 63 次 confirmed 切片，典型 2026-04-28 收 8.12：前一日 J&lt;20 + 反包 + 量反包 + 站上 5 日线全部成立。
    </div>

    <div class="rule" id="g22s5"><b>第 5 步 · 战法 22 涨停三连阴低吸（P83—P84）：8 步 ＋ 落到时刻表</b><br>
      <b>书页四条</b>：第一天涨停板（<b>要缓慢上攻，不能一字涨停</b>）→ 涨停后第二天<b>高开</b> → 中间三根<b>小阴线</b>、不能跌破涨停板开盘价 → 三阴成交量呈<b>阶梯状缩量</b>。补一条否决：<b>第二天若是小阳线，无论后面怎么走都不操作</b>。<br>
      <b>引擎硬判</b>：首板非一字（当日 high−low &gt;0.011）→ 次日 open&gt;首板 close → 次日不是小阳（实体 ≤ 振幅 0.62 且收阳）→ D2/D3/D4 三根小阴（收&lt;开、实体 ≤ 振幅 0.62、跌幅 ≥ −4%）→ 三阴最低 &gt; 首板开盘价 → v2&gt;v3&gt;v4。<br>
      <b>入场时间</b>：书页明确「尾盘最后 5 分钟入场」——所以这条<b>不是盘后复盘战法</b>，它内置成 <b>14:55 定时任务 b1455</b>，到点自己扫，扫完进战法提醒；你只需要在 14:55 看结果、按执行层下单。<br>
      <b>真实数据核对</b>：000607 2022-09-02 首板涨停 +10.13%（非一字）、09-05 开 5.01 / 前收 5.00 高开、09-06/07/08 三根小阴（量 33.3 万 → 21.0 万 → 16.1 万手）且最低 4.72 &gt; 首板开盘 4.54，2022-09-08 收 4.75 confirmed → 尾盘低吸点成立。<br>
      <b>时刻表全貌（9 行 · v1.60.354 起含战法 23—26）</b>：09:15 A 试盘 / 09:25 B 高开 / 09:30 C 书页四条 / 09:35 早盘（w3·w4·w7·w8·w9·w17·<b>w23 二板早盘封</b>）/ 10:30 盘中（w13·w11）/ 14:30 尾盘（w2·w14）/ <b>14:55 尾盘最后 5 分钟（w22·w23·w24·w26）</b> / 15:05 收盘复盘（w15·w16·w18·w19·w21·<b>w25</b>）/ 15:10 可转债速判（w20 手工）。前三个节点走②′ 流水线，中间五个是④ 内置任务（不可删、只能关，老任务按 key 并集自动补进新战法），最后一个不做扫描。
    </div>
  </div>

  <div class="gsec">
    <h2 id="g23">㉓ 战法 23—26（书页 P85—P99）：两板结构、三阴反包、低价妖股、双阳单阴</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f9fc;border-left:3px solid #1a4b8c;padding:5px 8px;border-radius:4px;margin:6px 0 10px">
      <b>说人话</b>：这四套全是「主力洗盘 → 再启动」的同一件事的四种画法。书页写得像看图，其实每条都能落成硬条件：量、位置、时间三样互相卡死。引擎把每步都摊开给你看，哪步没过写清楚，不给你「疑似」两个字糊过去。
    </div>

    <div class="flow-toc" id="g23toc" aria-label="战法23-26 指南固定目录">
      <a href="#g23s0">0 23 双阳定乾坤</a>
      <a href="#g23s1">1 24 三连阴涨停</a>
      <a href="#g23s2">2 25 双指标妖股（标准）</a>
      <a href="#g23s3">3 26 双阳单阴</a>
    </div>

    <div class="rule" id="g23s0"><b>第 0 步 · 战法 23 双阳定乾坤（P85—P87）：8 步</b><br>
      <b>书页五条</b>：① 涨停当天相对前一天成交量是<b>倍量涨停</b> ② 涨停后洗盘阶段成交量<b>逐步缩量</b> ③ 洗盘完成后<b>再次出现涨停板</b> ④ 双阳之间洗盘<b>间隔 5 个交易日左右</b> ⑤ 第二个涨停板<b>要高于第一个涨停板阳线实体位置</b>。<br>
      <b>为什么第 ⑤ 条最关键</b>：主力的最高成本价就是第一个涨停板的涨停价，第二板一旦超过它，近期被套的资金全部解套，说明主力有决心也有实力再拉——这是「定乾坤」三个字的来源。<br>
      <b>引擎口径</b>：① 首板取近 16 日内最近一根涨停，量 ≥ 前一日 2 倍；② 洗盘段（两板之间）<b>最多允许一次反弹，末量要低于首根 15%，且任何一根都不得超过启动板量</b>（v1.60.354 收紧：初版只比首末量，中途一根巨量会被当成洗盘）；③ 近 6 日内出现第二根涨停；④ 间隔 gap = 两板之间的交易日数，落在 <b>3—7 天</b>（书页「5 个交易日左右」；v1.60.355 由 2—10 天收紧，间隔 8~10 天不再算）；⑤ 第二板收盘 &gt; 第一板实体上沿；⑥ 主升启动信号 → <b>对照</b>；⑦ 入场 09:35 早盘封板 / 14:55 尾盘封板；⑧ 离场：破第二板最低价、破第一板实体。<br>
      <b>真实数据核对</b>：000100（TCL 科技）2026-06-25 收 5.34、06-26 收 5.40、06-29 收 5.29 三次 confirmed（同一形态连续复算），八步逐条打印过：首板量 3.0 倍、洗盘 5 根逐根缩量、间隔 5 日、第二板收高于第一板实体。
    </div>

    <div class="rule" id="g23s1"><b>第 1 步 · 战法 24 三连阴涨停（P88—P91）：8 步</b><br>
      <b>书页四条</b>：① 涨停板<b>不可以是一字板、T 字板</b>（实体板才能在拉升中吸引场外资金）② <b>涨停次日见高价</b>（长上影冲高回落，让短线资金获利出局、前期套牢盘减亏出局）③ <b>真实阴线，连续缩量</b>（缩量说明不是主力大单砸，是散户自发、股价自由回落）④ <b>此时大阳线反包缩量阴线为买入信号</b>（图注：成交量放量）。<br>
      <b>「真实阴线」怎么算</b>：书上的对立面是<b>假阴线</b>（收盘高于开盘、但低于昨收）。所以真阴 = 收 &lt; 开；长上影阴<b>照样算真阴</b>，只排除十字星（实体不足振幅 10%）。v1.60.354 修的就是这条——初版要求实体占振幅一半，把书页图里那根长上影阴判成了假阴，真实数据 0 命中。<br>
      <b>引擎口径</b>：① 涨停非一字（high−low &gt;0.011）非 T 字（开盘即最高、最低离最高 &gt;2%）② 次日 high &gt; 涨停日 high ③ 三根真阴（涨停次日那根也算）④ 三阴量逐根递减 ⑤ 大阳反包：收阳、<b>收盘盖过前一阴开盘价</b>、实体 ≥60% 振幅、涨幅 ≥3% ⑥ 反包量 &gt; 前一日 ⑦ 14:55 尾盘确认入场 ⑧ 破反包阳线最低价离场。<br>
      <b>真实数据核对</b>：002176（江特电机）2026-04-02 收 10.47 反包成立 confirmed，随后 04-03 / 04-07 / 04-08 同形态连续复算；反例 002432 2026-03-17（收 53.02 未盖过 54.74）、2026-04-28（收 73.42 未盖过 79.66）都正确判「未反包」。90 只 × 350 切片 31,500 次里 confirmed 4 次，属严格口径下的稀有形态，不是没实现。
    </div>

    <div class="rule" id="g23s2"><b>第 2 步 · 战法 25 双指标妖股标准参数版（P93—P95）：8 步</b><br>
      <b>和战法 18 的关系</b>：书页这两章内容几乎重合，差别只有两处——本章<b>没有让你改 KDJ 参数</b>（默认 9,3,3），并且明确写「MACD 大于 0 <b>并向上移动</b>」「20 日均线<b>持续向上</b>」。所以引擎里两个战法并存：<b>18 用 60,20,5（改参版），25 用 9,3,3（默认版）</b>，卡片上参数写清楚，别混着看。<br>
      <b>引擎口径</b>：① DIF &gt;0 且比前一日上行 ② KDJ(9,3,3) 当日金叉向上 ③ 收盘 &gt; MA20 ④ MA20 比前一日高 ⑤ 收盘 &lt;6 元 ⑥ 名称非 ST/*ST ⑦ 叠加热门题材 → <b>对照</b> ⑧ 分仓买入（执行）。<br>
      <b>为什么高价股扫不到</b>：五条同时满足很稀有，尤其「&lt;6 元」这条把高价股整片筛掉——90 只高价股 × 350 切片 31,500 次复算 0 命中，是书页条件本身的结果，不是漏实现。换成新浪价格升序的 12 只低价股（包钢股份 / 民生银行 / 中国石化 / 中国联通 / 郑州煤电 / 山东钢铁 / 福建高速 / 日照港 / 上港集团 / 中原高速 / 华电国际 / 楚天高速）× 210 切片 2,520 次，confirmed 40 次：包钢股份 2026-01-23 收 2.58、民生银行 2026-03-10 收 3.94 与 07-22 收 3.54、中国石化 2026-09-09 收 5.61 与 2026-11-16 收 5.84、郑州煤电 2026-03-23 收 5.43。
    </div>

    <div class="rule" id="g23s3"><b>第 3 步 · 战法 26 双阳单阴（P96—P99）：8 步 ＋ 落到时刻表</b><br>
      <b>书页四条必须同时满足</b>：① 大阳线当天<b>必须站上 60 日均线</b> ② 股价在<b>前期震荡平台高点附近</b>（这里是套牢盘即将解套的位置，震荡让散户交筹码）③ 当日双阳<b>涨幅要达到 5% 以上</b>（主力做多意愿强）④ 单阴之后<b>回踩之前最高点或者回踩 60 日均线不破</b>（破了就不是洗盘）。<br>
      <b>书页备注两条量能</b>：① 双阳成交量是<b>前一天的两倍以上</b> ② 单阴成交量是<b>前天阳线成交量的一半</b>。<br>
      <b>介入点与离场</b>：单阴当日买入（书页原文），或回踩前期平台上沿 / 回踩 60 日均线；破 MA60 或破平台高点走。<br>
      <b>引擎口径</b>：以最新一根为单阴日倒推四根（d0 基准 / d1 第一阳 / d2 第二阳 / d3 单阴）：① d2 收盘 &gt; MA60 ② d2 收盘距「近 60 日剔除最近 6 日」的最高价 ±5% 以内 ③ 两根连续阳线且累计涨幅 ≥5% ④ <b>双阳合计量 ≥2 倍 d0 量，且第二阳 ≥ 第一阳一半</b>（书页备注①；v1.60.355 由「取两阳较大值」改为合计口径——按「两根各自倍量」试过，90 只 × 350 切片 0 命中，与书页配图不符） ⑤ d3 收阴且量 ≤ d2 量一半 ⑥ d3 最低价 ≥ min(平台高点, 当前 MA60) ⑦ 14:55 入场（内置任务 b1455）⑧ 破 MA60 / 平台高点离场。<br>
      <b>真实数据核对</b>：600603 2026-03-10 收 7.38、002761 2026-05-08 收 8.73、002432 2026-02-26 收 42.285 三处 confirmed。
    </div>

    <div class="toc-return">
      <a href="#g23toc">↑ 回本节目录</a>
      <a href="#g20">⑳ 战法 1—26 总表</a>
      <button data-sub="wf" data-anchor="wfPlanList">去战法时刻表</button>
      <button data-back="more">← 返回更多</button>
    </div>
  </div>

  <div class="gsec">
    <h2 id="g24">㉔ 界面操作：输入框 / 下拉框 / 按钮 / 搜索框 / 表格与筛选</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f9fc;border:1px solid #e6ecf3;border-radius:10px;padding:9px 10px;line-height:1.75">
      这一节只讲<b>怎么操作</b>，不讲判据。每个控件都按三句话写：<b>填什么 / 会怎样 / 填错的后果</b>；控件本身的视觉在 v1.60.355 已统一（高度 42、圆角 12、悬停加深边框、聚焦品牌红 + 光环、禁用置灰）。
    </div>
    <div class="flow-toc" id="g24toc" aria-label="界面操作指南固定目录">
      <a href="#g24s0">0 输入框</a>
      <a href="#g24s1">1 下拉框</a>
      <a href="#g24s2">2 按钮三档</a>
      <a href="#g24s3">3 搜索框</a>
      <a href="#g24s4">4 表格与筛选</a>
    </div>

    <div class="rule" id="g24s0"><b>第 0 步 · 输入框：代码 / 数字参数 / 时间</b><br>
      <b>代码框</b>（分析页「股票代码」、买点页「批量代码」）：填 6 位代码、中文名或简称都行，多个用英文逗号分隔——<b>601398</b>、<b>工商银行</b>、<b>gsyh</b>、<b>600519, 000001, 00700, AAPL</b>。会怎样：点「拉取行情并分析」后按顺序逐个取数，港股/美股自动换前缀；填错的后果：代码不存在会在结果区标「取数失败」，<b>不会</b>拿别的标的顶上。<br>
      <b>数字框</b>（K 线根数、扫描只数、窗口根数）：留空＝自动（按级别取默认，日线约 300 根）；填 0 在「只数」里表示全部。会怎样：直接决定计算量，只数越大越慢；填错的后果：超出上下限会被夹到边界（如 K 线 60—5000），不会静默截断。<br>
      <b>时间框</b>（流水线 A/B/C 三个时点）：点右侧小钟选时分，步长 1 分钟。会怎样：到点自动跑，错过窗口会在下一次 2 分钟补扫时补上；填错的后果：A/B/C 顺序颠倒会被「时间先后」校验拦下，任务不启用。<br>
      <b>三态怎么看</b>：鼠标移上去边框加深＝可编辑；点进去出现红色边框 + 淡红光环＝正在输入（这时的值才算数）；灰底＝禁用（未授权或前置条件没满足，此时填了也不生效）。
    </div>

    <div class="rule" id="g24s1"><b>第 1 步 · 下拉框：标的池 / 级别 / 扫描范围</b><br>
      <b>填什么</b>：只从已有选项里选，不能手打。常用四个——<b>标的池</b>（内置样例 / 在线涨幅榜 / 自选 / 持仓）、<b>级别</b>（日线 / 30 分钟 / 多级联立）、<b>扫描范围</b>（全市场 · 成交额前 N / 指定代码）、<b>周期</b>（日线 / 周线 / 60 分钟）。<br>
      <b>会怎样</b>：选中即生效，下一次点「开始扫描」「搜索买点」就按新值跑；下拉框右侧箭头是自绘的，悬停底色变浅、聚焦时箭头变红，表示焦点在这里。<br>
      <b>填错的后果</b>：选了「多级联立」但分析页只勾了一个级别，扫描页会提示「级别不足」，不会用单级别冒充联立；选「指定代码」却没填代码，会提示「代码为空」而不是扫全市场。
    </div>

    <div class="rule" id="g24s2"><b>第 2 步 · 按钮三档：主操作 / 次操作 / 中性工具</b><br>
      <b>主操作</b>（红实心，如「开始分析」「拉取行情并分析」「搜索买点」）：一屏只放一个主操作，点下去就真的跑，会有进度与耗时。<br>
      <b>次操作</b>（白底红字，如「计入持仓」「停止」「刷新板块榜」）：辅助动作，不会覆盖主结果；「停止」只中断当前这一轮，不清空已出的结果。<br>
      <b>中性工具</b>（蓝灰底，如「解析预览」「清空勾选」「只勾书本战法」）：只改状态不算数据。<br>
      <b>状态怎么读</b>：按下有 1px 下沉与轻微变暗；灰底＋禁点＝当前不可用（比如正在跑时再点「开始分析」）；键盘 Tab 到按钮会出现 2px 红框（聚焦环），说明回车会触发它，不会误触别的。
    </div>

    <div class="rule" id="g24s3"><b>第 3 步 · 搜索框：战法库关键词检索</b><br>
      <b>填什么</b>：战法库顶部胶囊搜索框，支持三种输入——中文关键词（<b>双阳</b>、<b>三连阴</b>、<b>妖股</b>、<b>可转债</b>、<b>量价</b>）、战法编号（<b>23</b> 或 <b>w23</b>）、拼音首字母（<b>sy</b>＝双阳、<b>sly</b>＝三连阴）。<br>
      <b>会怎样</b>：边打边筛，右端实时显示「命中 N / 全部」；点右侧 <b>×</b> 一键清空回到全部；回车收起键盘，不改变已勾选状态（勾选与搜索互不影响，筛掉的战法仍是勾着的）。<br>
      <b>填错的后果</b>：没有匹配时列表区给「没有匹配的战法：换个关键词，或点 × 看全部」，不会显示空白让人以为战法丢了。
    </div>

    <div class="rule" id="g24s4"><b>第 4 步 · 表格、筛选与吸顶</b><br>
      <b>勾选列</b>：勾＝这一轮参与，取消＝跳过；「只勾书本战法」「清空勾选」两个中性按钮只改勾选，不动搜索词。<br>
      <b>筛选</b>（记录表、结果表）：关键词框按标题/代码/结论模糊匹配，筛完再点表头排序，两者可叠加；筛选不改变底层记录，只是视图。<br>
      <b>吸顶</b>：目录条、表头滚动时吸在顶部，点一下回到目录；<b>导出</b>按钮导的是「当前筛选后的行」，不是全量——要全量先清空筛选。<br>
      <b>一个提醒</b>：任何按钮/筛选都不会自动下单，所有「执行层」都只给时间与价位提示，下单仍由你自己操作。
    </div>

    <div class="toc-return">
      <a href="#g24toc">↑ 回本节目录</a>
      <a href="#g20">⑳ 战法 1—26 总表</a>
      <a href="#g25">㉕ 战法实测分布</a>
      <button data-sub="more" data-anchor="moreGuideNav">去更多页目录</button>
      <button data-back="more">← 返回更多</button>
    </div>
  </div>

  <div class="gsec">
    <h2 id="g25">㉕ 战法实测分布：26 个战法在真实行情上到底出不出信号</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f9fc;border:1px solid #e6ecf3;border-radius:10px;padding:9px 10px;line-height:1.75">
      这一节回答一个具体问题：<b>这 26 个战法，在真实 A 股日线上到底多久出一次「成立」？</b>
      数据是 109 只真实标的的前复权日线（腾讯 fqkline 缓存，最早 2024 年起、最长 460 根），每只按 240 根滚动切片，
      共 <b>21,616 个切片</b>，每个切片对 26 个战法各判一次，合计 <b>562,016 次判定</b>（2026-12-07 执行，脚本 <b>tools/_v356_offline.js</b>，原始结果 <b>tools/_v356_offline.json</b>）。
      所有数字都可复算：同一份缓存、同一个 wf.js 版本跑出来是一样的。
    </div>
    <div class="flow-toc" id="g25toc" aria-label="战法实测分布固定目录">
      <a href="#g25s0">0 五种状态怎么读</a>
      <a href="#g25s1">1 命中排行</a>
      <a href="#g25s2">2 本轮修的三处</a>
      <a href="#g25s3">3 0 命中的三类原因</a>
      <a href="#g25s4">4 怎么用这份分布</a>
    </div>

    <div class="rule" id="g25s0"><b>第 0 步 · 五种状态怎么读</b><br>
      <b>confirmed（成立）</b>：所有「过滤类」步骤全部为真，且最后一个判定日是<b>当天</b>——这才是可执行信号。<br>
      <b>candidate（待复核）</b>：有步骤为 null（缺竞价快照、缺成交明细、缺手工录入、或条件尚未走完）。不是买点，是「数据不全，判不了」。<br>
      <b>miss（不成立）</b>：至少一步明确为假，链条断了。<br>
      <b>short（数据不足）</b>：日线根数不够算这个战法（如战法12 需 ≥380 根），会给「提到多少根」的具体提示。<br>
      <b>info（只给信息）</b>：如战法6 需要逐笔成交明细，日线只能给观察提示，不计成立。<br>
      <b>一句话</b>：<b>confirmed 才可执行；candidate 要回去补数据；miss 直接跳过</b>。
    </div>

    <div class="rule" id="g25s1"><b>第 1 步 · 命中排行（每战法 21,616 个切片）</b><br>
      <div style="font-size:11px;line-height:1.95;background:#fff;border:1px solid #eee6dd;border-radius:10px;padding:8px 10px;margin:6px 0">
      <b>高频（形态常见，信号稳定）</b>：战法19 SAR <b>1,111</b> · 战法21 量价八口诀 <b>677</b> · 战法5 双均线 <b>608</b> · 战法4 反包上影 <b>456</b><br>
      <b>中频（要等）</b>：战法14 换手捉妖 <b>50</b> · 战法17 擒龙捉妖 <b>31</b> · 战法7 蛟龙出海 <b>25</b> · 战法3 天衣无缝 <b>13</b> · 战法11 龙回头 <b>13</b><br>
      <b>低频（一年几次）</b>：战法26 双阳单阴 <b>9</b> · 战法2 涨停回调 <b>8</b> · 战法23 双阳定乾坤 <b>3</b> · 战法13 主力521 <b>2</b><br>
      <b>候选态（数据不全，不是没形态）</b>：战法24 首板反包 0 成立 / <b>443</b> 待复核 · 战法22 涨停缓慢上攻 0 / <b>325</b> · 战法15 情绪周期 0 / <b>406</b> · 战法25 双指标妖股 0 / <b>45</b> · 战法18 妖股 KDJ 0 / <b>13</b> · 战法16 蚂蚁上树 0 / <b>12</b> · 战法9 飞雁开路 0 / <b>6</b> · 战法1 五步核心 0 / <b>1,510</b><br>
      <b>全候选 / 全信息</b>：战法10 竞价涨停选股（缺 9:25 竞价快照）· 战法20 可转债（缺手工录入三项）· 战法6 情绪龙头（缺逐笔成交）<br>
      <b>0 命中</b>：战法8 一字板（109 只里就没出现过）· 战法12 CCI 月线（本版已修，见下一步）<br>
      </div>
      <b>怎么算的</b>：同一只股票每隔一根算一个切片，切片末尾当天判一次；<b>不重叠</b>的话样本会少一半，重叠是为了让低频形态也有足够样本。
    </div>

    <div class="rule" id="g25s2"><b>第 2 步 · 本轮修的三处（都是「结构性判不出」）</b><br>
      <b>① 战法12 CCI 月线翻倍</b>：旧版首行只要求 260 根日线，但 <b>月线 CCI 要 14 个月才有值</b>，「先破 -100 再上穿 +100、之后 0 轴上方两次筑底」还要再往后走 2 个月——260/300 根（约 11—14 个月）永远算不出，旧版等于<b>静默恒 miss</b>（480 根窗口、36,000 次判定 0 命中）。现改：不足 <b>380 根</b>直接标「数据不足」并提示<b>提到 500 根以上</b>；筑底由「严格局部极小且 CCI>0」改为 <b>0 轴附近（≥-5）踩线不破、后底 ≥ 前底 ×0.95</b>；上穿后不满 2 个月记「待确认」而不是判不成立；战法扫描选中它时取数自动 <b>320 → 520 根</b>。<br>
      <b>② 战法9 飞雁开路</b>：第 ④ 步「再次突破放量」原要求涨幅 ≥5%，4,050 次真实窗口里该步 <b>0 成立</b>；书页写的是「再次涨停或大阳线」，按 <b>4%</b> 落地后该步 <b>T0 → T28</b>。<br>
      <b>③ 战法16 蚂蚁上树</b>：「小阳」原口径「实体 ≤62% 振幅 且 涨幅 ≤3.5%」，36,000 次只认出 <b>10</b> 次；放宽到 <b>实体 ≤75%、涨幅 ≤5%</b>、回看窗 12 → 20 根后，五连小阳识别升到 <b>243</b> 次。<br>
      <b>没改的</b>：战法1（缺 9:15—9:25 竞价数据，两步恒「未判定」）、战法10 / 20（需外部快照与手工录入）保持候选态——这不是 bug，是数据边界；卡片会把缺哪一步写清楚。
    </div>

    <div class="rule" id="g25s3"><b>第 3 步 · 0 命中的三类原因（别当成战法坏了）</b><br>
      <b>一类 · 缺数据</b>：战法1 / 10 / 20 / 6 —— 需要竞价快照、集思录可转债三项、逐笔成交明细。这些数据 App 里没有（也不伪造），所以永远停在 candidate / info。要判就手工补：竞价页填 9:25 快照，可转债页填剩余规模 / 年限 / 配售率。<br>
      <b>二类 · 需要更长历史</b>：战法12 —— 已修，但 <b>取数要给到 500 根以上</b>，否则只是「数据不足」，不是「没形态」。<br>
      <b>三类 · 形态本身稀</b>：战法9（飞雁开路要「涨停 → 3 天 ±3% 缩量整理 → 再放量突破」一气呵成）、战法16（五连小阳 + 放量大阳 + 站上 10 日线）、战法24（涨停 + 长上影 + 三连真阴 + 大阳反包）、战法23（双阳间隔 3—7 天且第二板高于第一板实体）。109 只 × 21,616 切片里 0—6 次属正常；换成 5,000 只全市场扫描会多得多。<br>
      <b>读法</b>：看自己关注的那只票——它 0 次成立，往往是「这只票近期没这个形态」，不是「战法坏了」。想验证战法本身，去战法扫描页把股票池换成全市场。
    </div>

    <div class="rule" id="g25s4"><b>第 4 步 · 怎么用这份分布</b><br>
      <b>选战法</b>：想每天有票看 → 战法19 / 21 / 5 / 4（高频，信号多但要自己再筛）；想蹲大机会 → 战法9 / 16 / 23 / 24 / 26（低频，出现一次值得认真看）。<br>
      <b>别把 candidate 当买点</b>：candidate 只说明「有条件没判」，不等于「快了」。战法1 的 1,510 个候选里绝大多数永远补不上竞价数据——真要判，先把 9:25 快照填进去。<br>
      <b>复核口径</b>：想自己复算，跑 <b>node tools/_v356_offline.js 240 all</b>（离线，不联网，用缓存真实日线），结果写进 <b>tools/_v356_offline.json</b>；只跑几个战法：<b>node tools/_v356_offline.js 240 "w9,w16,w24"</b>。<br>
      <b>一个底线</b>：命中数是「形态出现次数」，不是胜率。要胜率得自己按出现日往后统计 5 / 10 / 20 日收益——App 不替你下这个结论。
    </div>

    <div class="toc-return">
      <a href="#g25toc">↑ 回本节目录</a>
      <a href="#g20">⑳ 战法 1—26 总表</a>
      <a href="#g26">㉖ 信号有效期窗口</a>
      <button data-sub="wf" data-anchor="wfLib">去战法库</button>
      <button data-back="more">← 返回更多</button>
    </div>
  </div>

  <div class="gsec">
    <h2 id="g26">㉖ 信号有效期窗口：为什么「晚一天走完」也要算成立</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f9fc;border:1px solid #e6ecf3;border-radius:10px;padding:9px 10px;line-height:1.75">
      上一节（㉕）摆出的问题是：26 个战法里有 10 个在真实行情上常年在 0 命中。把每个战法拆成逐步 T/F/N 之后，
      根因不是判据写错，而是<b>引擎只在「最后一根 K 线」判成立</b>——书上的形态大多是「几天连着走完」的，
      只要它在你打开软件的前一天走完，之后每天看到的都是「差最后一步」，永远判不出来。
      这一节讲清楚本版加的<b>有效期窗口</b>：判什么、给几天、怎么标、什么不算。
    </div>
    <div class="flow-toc" id="g26toc" aria-label="信号有效期窗口固定目录">
      <a href="#g26s0">0 问题：只在末根判，晚一天就漏</a>
      <a href="#g26s1">1 口径：回退 3 根，标 back / 触发日</a>
      <a href="#g26s2">2 真实数据：当天口径一格没动</a>
      <a href="#g26s3">3 怎么读「近N日」徽标</a>
      <a href="#g26s4">4 不认什么：过期、缺数据、短样本</a>
    </div>

    <div class="rule" id="g26s0"><b>第 0 步 · 问题：只在末根判，晚一天就漏</b><br>
      书上的战法讲的是<b>一段走势</b>，不是一个瞬间：战法16 蚂蚁上树是「5 连小阳 → 收复失地 → 放量大阳」，
      战法24 三连阴涨停是「涨停 → 长上影 → 三连阴 → 大阳反包」，战法23 双阳定乾坤是「倍量涨停 → 洗盘 → 二次涨停」。
      这些链条要走 4—8 根 K 线。<br>
      <b>旧版的行为</b>：只在「今天」这一根上问「链条是否全部成立」。链条最后一步如果是昨天走的，今天再问就是「反包日已过，未反包」——<b>永远判不出来</b>。<br>
      <b>实测后果</b>：109 只 × 21,616 个切片里，战法24 有 <b>447</b> 次走到中段（candidate），却 0 次 confirmed；战法9、战法16、战法23 同样是「差最后一步」堆成山。
      这不是战法不灵，是判定时机太苛刻。
    </div>

    <div class="rule" id="g26s1"><b>第 1 步 · 口径：回退 3 根，标 back / 触发日</b><br>
      <b>怎么判</b>：先按原口径在末根判一次。不成立时，把最后一根去掉再判（相当于「昨天收盘时的视角」），还不行再去两根、三根。
      任何一次成立就算<b>触发</b>，并记下：<b>back</b>＝距今天几根、<b>sigDate</b>＝真正完成的那一天。<br>
      <b>为什么是 3 根</b>：书页讲买点时反复强调「当天或次日介入」，第 3 根还在容忍内；到第 4 根，价格往往已经离开买区，再认就是「追高」——所以<b>超过 3 根按过期处理，不认</b>。<br>
      <b>落点</b>：包装器统一套在 <b>evalW1—evalW26</b> 外面（wf.js 里的 <b>winWrap</b>，常量 <b>WIN_BACK = 3</b>），所以战法扫描、定时任务、买点卡、战法库详情、自定义战法预览看到的都是同一套口径，不存在「这个页面算、那个页面不算」。<br>
      <b>性能</b>：一次判定最多多算 3 次，单只票扫描从「毫秒级」变成「几毫秒级」，界面上看不出来。
    </div>

    <div class="rule" id="g26s2"><b>第 2 步 · 真实数据：当天口径一格没动</b><br>
      同一份缓存（109 只真实前复权日线、每只 240 根滚动切片、21,616 个切片），跑 <b>tools/_v357_uniq.js</b>，把 confirmed 拆成「当天成立」与「近 3 日内完成」两列：<br>
      <div style="font-size:11px;line-height:1.95;background:#fff;border:1px solid #eee6dd;border-radius:10px;padding:8px 10px;margin:6px 0">
      <b>当天成立（与上一版完全一致，说明旧口径没被改坏）</b>：战法19 <b>1,111</b> · 战法21 <b>677</b> · 战法5 <b>608</b> · 战法4 <b>456</b> · 战法14 <b>50</b> · 战法17 <b>31</b> · 战法7 <b>25</b> · 战法3 <b>13</b> · 战法11 <b>13</b> · 战法26 <b>9</b> · 战法2 <b>8</b> · 战法23 <b>3</b> · 战法13 <b>2</b><br>
      <b>加窗口后合计</b>：战法19 <b>2,850</b>（其中近 3 日 1,739）· 战法21 <b>2,618</b>（1,941）· 战法5 <b>1,191</b>（583）· 战法4 <b>1,009</b>（553）· 战法14 <b>116</b>（66）· 战法17 <b>49</b>（18）· 战法26 <b>36</b>（27）· 战法2 <b>26</b>（18）· 战法3 <b>22</b>（9）· 战法13 <b>7</b>（5）· 战法23 <b>6</b>（3）· 战法9 <b>12</b>（9，上一版为 0）<br>
      <b>平均回退</b>：约 <b>2.0 根</b>——多数「漏掉」的形态是前一两根完成的，不是拖了很久。<br>
      <b>去重后的独立机会</b>（同一只票 5 个自然日内只算一次）：战法19 <b>642</b> · 战法21 <b>649</b> · 战法5 <b>214</b> · 战法4 <b>180</b> · 战法14 <b>26</b> · 战法26 <b>10</b> · 战法17 <b>6</b> · 战法2 <b>6</b>。<br>
      <b>怎么理解</b>：合计次数涨了 2—4 倍，是因为<b>同一个形态会在随后 3 天里被重复报到</b>；按机会去重后只比原来多 1.5—2 倍，这才是「本来存在、旧版看不见」的形态数量。
      </div>
      <b>另修两处口径</b>：战法9 整理段改「允许 1 根超 ±3%、任何一根超 ±5% 仍否决」（真实洗盘常有一根诱空回抽），confirmed 0 → 12；战法24「真实阴线」改「收 &lt; 开即算、只排除实体不足振幅 3% 的十字星」，因为书页 P90 的形态正是长上影阴线，旧口径「实体 ≥ 振幅 10%」把越标准的形态越判成假阴。
    </div>

    <div class="rule" id="g26s3"><b>第 3 步 · 怎么读「近N日」徽标</b><br>
      <b>徽标</b>：命中卡上是「战法19 · 近2日 · 触发 12-04」，意思是<b>形态在前天就走完了</b>，不是今天。<br>
      <b>行尾统计</b>：结果行下面会写「其中近 3 日触发 N 个（12-04 完成 / 12-03 完成）」，一眼看出这批命中里有多少是「补报」的。<br>
      <b>怎么用</b>：当天成立（无「近N日」）最干净，按书页买点执行；近 1 日的可看当天开盘是否还在买区；<b>近 2—3 日的先看价格离买点多远</b>——已经涨上去的就只当「形态已兑现」记录，不追。<br>
      <b>一个例子</b>：战法26 双阳单阴在 600585 上 2026-01-21 / 22 / 23 连续三天都报 confirmed，其中只有第一天是当天成立，另外两天是「近1日 / 近2日」——同一段形态，三天，一次机会。
    </div>

    <div class="rule" id="g26s4"><b>第 4 步 · 不认什么：过期、缺数据、短样本</b><br>
      <b>过期不追</b>：超过 3 根一律不认，哪怕形态再标准。想放宽，改 wf.js 的 <b>WIN_BACK</b> 后重新打包——但要知道自己在放宽「买点新鲜度」。<br>
      <b>缺数据不回退</b>：candidate（等竞价快照 / 手工录入 / 逐笔明细）和 short（日线不够长）不做窗口回退——回退也补不出数据，只会把「未判定」刷成假的「已成立」。<br>
      <b>短样本不回退</b>：去到最后不足 70 根就停，避免用半截数据判形态。<br>
      <b>战法24 / 16 仍是 0</b>：加窗口后这两条依然 0 confirmed（candidate 447 / 12）。逐步骤核对过——不是窗口不够，是 109 只 × 21,616 切片里没有一条完整链（战法24 要求「涨停 → 更高价 → 三根真阴 → 大阳反包」连续 5 天，战法16 要求 5 连小阳后紧跟放量大阳）。<b>不为凑数放宽</b>，全市场扫描时自然会出。
    </div>

    <div class="toc-return">
      <a href="#g26toc">↑ 回本节目录</a>
      <a href="#g25">㉕ 战法实测分布</a>
      <a href="#g27">㉗ 持仓巡检设置</a>
      <a href="#g28">㉘ 后台守护</a>
      <a href="#g28">㉘ 后台守护</a>
      <a href="#g20">⑳ 战法 1—26 总表</a>
      <button data-sub="wf" data-anchor="wfLib">去战法库</button>
      <button data-back="more">← 返回更多</button>
    </div>
  </div>

  <div class="gsec">
    <h2 id="g27">㉗ 持仓巡检设置怎么存：为什么关掉之后又变回开启</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f9fc;border:1px solid #e6ecf3;border-radius:10px;padding:9px 10px;line-height:1.75">
      持仓页的「自动巡检」有四组参数：开/关、间隔、只在周一到周五、只在交易时段。这一节讲清楚它们存在哪里、
      为什么旧版「选了关闭等于没关」、以及现在关掉之后到底还留了什么——不是为了解释，而是为了让你能自己验证。
    </div>
    <div class="flow-toc" id="g27toc" aria-label="持仓巡检设置固定目录">
      <a href="#g27s0">0 三条丢法</a>
      <a href="#g27s1">1 存在哪</a>
      <a href="#g27s2">2 关掉还留什么</a>
      <a href="#g27s3">3 三步验证</a>
      <a href="#g27s4">4 常见误读</a>
    </div>

    <div class="rule" id="g27s0"><b>第 0 步 · 三条丢法：为什么关了会回弹</b><br>
      <b>① 只认按钮</b>：旧版四个下拉改完不落盘，只有点「保存设置」才写。选「关闭」之后直接切到别的页、或者把 App 退掉，等于这次修改没发生，下次进来还是「开启」。<br>
      <b>② 关闭态抹行</b>：真正关掉之后，状态行被替换成一句「自动巡检已关闭」，原来那行「上次巡检 12-06 23:20 ｜ 下次 待下次触发」被清掉——看起来就是「整块被清空」。<br>
      <b>③ 没有原生副本</b>：设置写在 WebView 的 localStorage 里。进程被系统回收时，localStorage 的落盘时机不可靠，而这两个 key 当时又没进原生镜像名单，丢了就无处回读，只能回落默认值「开启 / 30 分钟」。<br>
      三条叠在一起，用户看到的现象就是「关了又开、参数像没保存」，但每一条单独看都不像是 bug。
    </div>

    <div class="rule" id="g27s1"><b>第 1 步 · 现在的存法：改完即存 + 原生副本</b><br>
      <b>改完即存</b>：四个下拉都绑了 change，任意一项一动就写盘并立刻按新配置重启定时器——关掉就停表，打开就按新间隔跑，不用再点按钮。<br>
      <b>按钮降级</b>：原「保存设置」改名「保存并应用」，作用是「按当前四项再确认一次」，不再是唯一的写入口。<br>
      <b>双份存储</b>：写的时候同时进 localStorage 和原生 SharedPreferences（<b>chan_hold_auto_v1</b> 存四组参数、<b>chan_hold_auto_last_v1</b> 存上次巡检时间），读取时 localStorage 空就从原生副本回读；启动时的同步也把这两个 key 纳进来了。<br>
      <b>为什么这么麻烦</b>：这不是过度设计——项目里早就踩过「退出后设置被清空」，同一个坑不该在巡检上再踩一遍。
    </div>

    <div class="rule" id="g27s2"><b>第 2 步 · 关闭后哪些东西还留着</b><br>
      <b>四组参数全留</b>：关闭只停定时器，间隔 / 星期 / 时段原样写回，重新选「开启」直接沿用，不用重配。<br>
      <b>上次巡检时间留</b>：状态行写「已停止定时巡检 ｜ 四组参数已保留，重新打开直接沿用 ｜ 上次巡检 12-06 23:20」，不会变成一句干巴巴的「已关闭」。<br>
      <b>历史结论留</b>：上一轮的巡检横幅（该走 N 笔 / 都没到卖出窗口）不会被清，它记录的是那一次的结果，与开关无关。<br>
      <b>只做视觉降级</b>：间隔、星期、时段三个框会标灰，但值还在、还能改——想先配好参数再开也顺手。
    </div>

    <div class="rule" id="g27s3"><b>第 3 步 · 三步验证设置真的生效</b><br>
      <b>① 切页</b>：把「自动巡检」选成关闭，什么都不点，切到分析页再回持仓——应仍是「关闭」，且状态行保留上次巡检时间。<br>
      <b>② 刷新</b>：下拉页面重新载入（或在 App 里退出重进）——应仍是「关闭」，间隔 / 星期 / 时段与刚才一致。<br>
      <b>③ 杀进程</b>：从后台清掉 App 再打开——这一步才真正考验原生副本。若回到「开启 / 30 分钟」，说明原生副本没写成，属于要报的 bug。<br>
      <b>④ 同一句话（v1.60.360）</b>：点「保存并应用」后状态行是<b>已保存：每 30 分钟（周一到周五）（仅交易时段 9:30-11:30 / 13:00-15:00） ｜ 上次巡检 12-07 09:51 ｜ 下次 今天 10:21（约 28 分钟后） ｜ 守护 系统闹钟守护</b>；<b>关掉 App 再打开必须还是这一整句</b>（倒计时数值会随时间变，四个字段一个都不许少）。以前只有保存时是这句、重开就缩成半句，属于同一个值的两种写法——现在只有 <b>holdAutoSavedLine()</b> 一个构造函数，保存 / 重开 / 后台唤醒 / 每 30 秒刷新全走它。<br>
      <b>命令级复现</b>（想自己跑）：<b>node tools/_v358_sel_test.js</b> 看保存与关闭的落盘；<b>node tools/_v360_stat_test.js</b> 专测「保存后 = 重开后」——17 组断言，其中 B 组比对保存后与 reload 后的整句是否逐字一致（只把「约 X 分钟后」归一），C 组清空 localStorage 只留原生副本再比对。
    </div>

    <div class="rule" id="g27s4"><b>第 4 步 · 常见误读：关掉不等于清零</b><br>
      <b>关掉 ≠ 清空历史</b>：开关只管「要不要按点自动跑」，与持仓记录、上一轮巡检结论、上次巡检时间都不相干。<br>
      <b>关掉 ≠ 不能手动巡检</b>：「立即巡检」按钮照常可用，只是不再按 30 分钟自己跑。<br>
      <b>关掉 ≠ 不再更新现价</b>：现价与浮动盈亏走的是「拉现价刷新盈亏」，与巡检定时器是两套东西。<br>
      <b>一个边界</b>：关掉之后不会再有后台唤醒，也不会补跑——想恢复按点巡检，把开关改回「开启」即可（参数都还在）。至于「开着的时候后台到底跑不跑、怎么跑」，见 ㉘。
    </div>

    <div class="toc-return">
      <a href="#g27toc">↑ 回本节目录</a>
      <a href="#g26">㉖ 信号有效期窗口</a>
      <a href="#g28">㉘ 后台守护</a>
      <button data-sub="trade" data-anchor="rvAutoOn">去持仓设置</button>
      <button data-back="more">← 返回更多</button>
    </div>
  </div>

  <div class="gsec">
    <h2 id="g28">㉘ 后台到底跑不跑：页面定时器 + 系统闹钟的两条腿</h2>
    <div style="font-size:11px;color:#6b7078;background:#f7f9fc;border:1px solid #e6ecf3;border-radius:10px;padding:9px 10px;line-height:1.75">
      「自动巡检开着，切到别的 App 或者锁屏，它还算数吗？」「战法定时任务关掉之后，我设的时刻还在吗？」这一节把「谁在跑、跑不了时怎么办、
      任务为什么会一直在、以及哪些情况下它确实不会跑」讲清楚；<b>5 个内置战法扫描点、自建战法任务、竞价流水线、盘前/收盘提醒、持仓巡检走的是同一套规则</b>。结论先给：<b>进程还活着就真跑，
      进程被系统回收就发通知让你点一下补跑</b>——不假装执行，也不假装没这回事。
    </div>
    <div class="flow-toc" id="g28toc" aria-label="后台守护固定目录">
      <a href="#g28s0">0 为什么后台会停</a>
      <a href="#g28s1">1 现在两条腿</a>
      <a href="#g28s2">2 任务为什么一直在</a>
      <a href="#g28s3">3 真机怎么验证</a>
      <a href="#g28s4">4 边界与误读</a>
      <a href="#g28s5">5 战法任务也是同一套</a>
    </div>

    <div class="rule" id="g28s0"><b>第 0 步 · 为什么旧版一到后台就停</b><br>
      <b>不是定时器写错了</b>：旧版就是页面里的 <b>setInterval</b> 每 30 秒看一次「到点没有」，前台分秒不差。问题出在它只能活在前台。<br>
      <b>Chromium 节流</b>：App 一退到后台，WebView 的页面定时器会被降频到分钟级；屏幕一锁，基本就不走了。<br>
      <b>Doze 与回收</b>：进 Doze 后整机限制后台 CPU 唤醒；内存紧张时进程直接被回收，页面连同定时器一起消失。<br>
      所以「开着自动巡检、后台一晚上一次没跑」不是配置没存住，是<b>没有任何东西负责把它叫醒</b>。
    </div>

    <div class="rule" id="g28s1"><b>第 1 步 · 现在两条腿：前台定时器 + 系统闹钟</b><br>
      <b>前台这条腿</b>：页面里的 30 秒巡检照旧，到点即跑，响应最快（间隔精度就是配置的分钟数）。<br>
      <b>后台这条腿</b>：保存配置时同时向系统登记一个闹钟（<b>AlarmManager.setAndAllowWhileIdle</b>，链式重排），到「上一次 + 间隔」的时刻唤醒 App。<br>
      <b>唤醒后分两种</b>：进程还活着（只是切后台 / 锁屏）→ 直接让页面跑一轮，<b>这是真执行</b>，不依赖页面定时器；进程已被回收（WebView 不在了）→ 发一条「持仓巡检到点」通知，点开立即补跑。<br>
      <b>不重复跑</b>：闹钟与页面定时器会撞车，页面里做了 45 秒去重；原生侧拿「上次巡检」与「上次唤醒」取较大值来排下一次，避免同一分钟被叫两遍。<br>
      <b>为什么不用常驻服务</b>：常驻前台服务要挂通知、吃电、还要额外的通知权限与保活对抗，对一个「每 30 分钟跑一次」的巡检不划算；系统闹钟在功耗和可靠性上更合适，代价是可能差几分钟（见第 4 步）。
    </div>

    <div class="rule" id="g28s2"><b>第 2 步 · 保存过的任务为什么一直在</b><br>
      <b>三处落盘</b>：四组参数进 localStorage + 原生 SharedPreferences（<b>chan_hold_auto_v1</b>／<b>chan_hold_auto_last_v1</b>），闹钟配置单独一份（<b>ct_hold</b>：开/关、间隔、星期、时段、上次巡检、上次唤醒）。<br>
      <b>四个时机重排</b>：① 任意一项改完；② 每跑完一轮；③ 每次启动 App；④ 开机（BOOT_COMPLETED）与覆盖安装（MY_PACKAGE_REPLACED）。所以「重启之后任务没了」这条不再成立。<br>
      <b>任务条常驻</b>：巡检卡上多了一行固定的任务条——<b>● 任务生效中 · 每 30 分钟 · 周一到周五 · 交易时段 ｜ 下次 12-07 14:30（约 12 分钟后） ｜ 守护 系统闹钟</b>。它由配置算出来，不依赖「刚好跑过一轮」，所以永远是确定的下一次，不会变成「待下次触发」。<br>
      <b>只有两种改动会替换它</b>：重新设置（改参数即存即重排）或选「关闭」（撤掉闹钟，参数保留）。
    </div>

    <div class="rule" id="g28s3"><b>第 3 步 · 真机怎么验证后台真的在跑</b><br>
      <b>① 设短间隔</b>：把间隔改成 5 分钟、星期/时段都选「否（全天）」，点「立即巡检」让「上次巡检」有值，记下时间。<br>
      <b>② 退后台锁屏</b>：按 Home 键切走、锁屏，等 6~7 分钟。进程没被回收的话，回来会看到「上次巡检」时间已经推进，原因写「后台唤醒」。<br>
      <b>③ 看通知</b>：如果这期间进程被回收，通知栏应出现「持仓巡检到点」，点开即补跑一轮（原因写「补跑」）。<br>
      <b>④ 看闹钟在不在</b>（会用 adb 的话）：<b>adb shell dumpsys alarm | findstr chantheory</b>，应能看到 HoldTickReceiver 与下一次触发时间；改配置或关闭后再看一次，条数/时间应随之变化或消失。<br>
      <b>页面侧回归</b>：<b>node tools/_v359_bg_test.js</b>，输出 tools/_v359_bg.json —— 里面有后台唤醒去重、过点才跑、任务条文案三组断言。
    </div>

    <div class="rule" id="g28s4"><b>第 4 步 · 边界与常见误读</b><br>
      <b>会差几分钟</b>：系统闹钟是非精确的（省电换来的），实际触发可能比设定晚几分钟；页面在前台时不受此影响。<br>
      <b>「强行停止」会撤闹钟</b>：设置里点过「强行停止」、或用清理类工具冻结过 App，系统会拦掉已登记的闹钟；下次手动打开 App 会自动重排——这不是配置丢了。<br>
      <b>省电策略</b>：部分机型（尤其国产 ROM）需要在「电池 → 后台运行/自启动」里允许本应用，否则闹钟会被系统压掉；这属于系统设置，App 无法绕过。<br>
      <b>通知权限被拒</b>：进程被回收时就没有兜底提醒了，但闹钟本身仍在，下次打开 App 会按「已过点」立即补跑一次。<br>
      <b>不是实时行情</b>：巡检只回答「按你设的周期，这笔该不该走」，用的是拉取时刻的价格；它不是分时盯盘，也不保证恰好在整点成交价上。
    </div>

    <div class="rule" id="g28s5"><b>第 5 步 · 战法任务 / 流水线 / 提醒 也是同一套（v1.60.359）</b><br>
      <b>同一套落盘</b>：战法任务（<b>ct_wf_sched</b>）、战法提醒（<b>ct_wf_alerts</b>）、竞价流水线配置与三段结果（<b>ct_wf_pipe_cfg</b>／<b>ct_wf_w10_run</b>／<b>ct_wf_w10_pool</b>／<b>ct_wf_w10_keep</b>／<b>ct_wf_w10_pick</b>）全部从裸 localStorage 改成「localStorage + 原生 SharedPreferences」双写，并挂进 <b>__nvSyncAll</b>。进程被回收后打开，先从原生副本读回，再回填本地——<b>不会重新播种成内置默认</b>。<br>
      <b>同一套闹钟</b>：新增 <b>WfTickReceiver</b>，页面把「所有启用任务里最早的下次时刻」算成绝对毫秒交给系统（AlarmManager.setAndAllowWhileIdle，链式重排）。到点：进程活着 → 直接让页面跑一轮（真执行）；进程被回收 → 发「战法定时任务到点」通知，点开补跑。开机与覆盖安装按已存时刻自动重排。持仓巡检继续走 HoldTickReceiver，两条闹钟互不踩。<br>
      <b>同一套显示</b>：战法页定时任务区顶部常驻一条「● 任务生效中 · 5 个 ｜ 下次 今天 10:30（约 1 小时 24 分后） ｜ 守护 系统闹钟」；每张任务卡写「下次 … 」与「守护 …」；关掉只写「已停止 · 不再排 ｜ 参数已保留，启用即沿用」，<b>任务不删、时刻不清</b>；全部关掉时写「任务全部停止 · N 个参数保留」并撤掉闹钟。<br>
      <b>改时刻</b>：每张卡新增「改时刻」（HH:MM）。改完立即落盘并重排闹钟，星期、战法、开关全部保留；如果改到一个<b>今天已经过去</b>的时刻，<b>不会</b>把今天当成漏跑立刻扫一遍，而是从下一个符合的日期开始（后台记 <b>skipToday</b>）。<br>
      <b>种子只补缺</b>：内置 5 个任务在每次启动时会做一次「按 key 补新战法」的合并，但<b>只要你在卡上改过时刻，这条就被标记 atCustom，种子不再覆盖它</b>；删掉的任务不会自己长回来，关掉的任务也不会自己打开。<br>
      <b>盘前/收盘提醒</b>：进来就显示已存时刻与开关（「盘前提醒 08:30（开）／收盘复盘 15:30（关 · 时刻保留）」），不再只写一句「已检测到系统提醒能力」。<br>
      <b>同口径对账（可复跑）</b>：<b>node tools/_v359_bg_test.js</b> 出 10 组交互断言；<b>python tools/_v359_cross.py</b> 用逐分钟独立实现复算 5 个任务未来 10 次触发（50 个时间戳，0 处不一致）；<b>node tools/_v359_hold_cases.js</b> + <b>javac/java _v359_sched_test</b> 用 9,600 组样本把原生 HoldSchedule 与页面 holdAutoDue / holdAutoNextAt 逐条对齐（diff=0）。<br>
      <b>仍然成立的边界</b>：闹钟非精确，可能晚几分钟；「强行停止」会撤闹钟，下次打开自动重排；国产 ROM 需允许自启动/后台；通知权限被拒时，被回收的那一次没有兜底提醒，打开后按「已过点」补跑一次——这三条与持仓巡检完全一样，不再分两套说法。
    </div>

    <div class="toc-return">
      <a href="#g28toc">↑ 回本节目录</a>
      <a href="#g27">㉗ 巡检设置怎么存</a>
      <a href="#g29">㉙ 精度清单怎么读</a>
      <button data-sub="wf" data-anchor="wfTaskBar">去战法任务条</button>
      <button data-sub="trade" data-anchor="rvAutoTask">去持仓任务条</button>
      <button data-back="more">← 返回更多</button>
    </div>
  </div>

  <div class="card">
    <h2 id="g29">㉙ 精度清单 10 项怎么读（诊断卡里那串 c1–c10）</h2>
    <div class="flow-toc" id="g29toc" aria-label="精度清单固定目录">
      <a href="#g29s0">0 它是什么：自查，不是结论</a>
      <a href="#g29s1">1 十项各查什么</a>
      <a href="#g29s2">2 三种颜色：绿 / 红 / 灰</a>
      <a href="#g29s3">3 真实数据碰出来的三处红</a>
      <a href="#g29s4">4 红了怎么用：结构层与交易层</a>
      <a href="#g29s5">5 想自己复算</a>
    </div>

    <div class="rule" id="g29s0"><b>第 0 步 · 它是引擎对自己的体检，不是新结论</b><br>
      每次分析跑完，引擎会回头把刚数出来的东西再验一遍：K 线合并有没有递归到底、分型够不够三个条件、笔的两端隔了几根、线段前三笔重不重叠、中枢上下沿有没有倒挂、背驰前后段是不是同一对、买卖点字段齐不齐、止损和目标位站不站得住。
      <b>这十项不改任何结论</b>，它只回答一句话：<b>这次的结构数字，你敢照抄多少</b>。全绿＝按正常仓位看；报红＝先看红在哪一层，再决定信几分。</div>

    <div class="rule" id="g29s1"><b>第 1 步 · 十项各查什么</b><br>
      <table style="width:100%;border-collapse:collapse;font-size:11.5px">
        <tr><th style="text-align:left;padding:4px 6px;background:#faf8f5">项</th><th style="text-align:left;padding:4px 6px;background:#faf8f5">查什么</th><th style="text-align:left;padding:4px 6px;background:#faf8f5">红了意味着</th></tr>
        <tr><td style="padding:4px 6px"><b>c1</b></td><td style="padding:4px 6px">包含处理递归到底</td><td style="padding:4px 6px">K 线还没合并干净，后面全跟着歪</td></tr>
        <tr><td style="padding:4px 6px"><b>c2</b></td><td style="padding:4px 6px">分型三根的高低条件</td><td style="padding:4px 6px">转折点认错了，笔就接错</td></tr>
        <tr><td style="padding:4px 6px"><b>c3</b></td><td style="padding:4px 6px">笔两端至少隔 1 根独立 K 线</td><td style="padding:4px 6px">出了「两头贴在一起」的假笔</td></tr>
        <tr><td style="padding:4px 6px"><b>c4</b></td><td style="padding:4px 6px">线段前三笔有重叠</td><td style="padding:4px 6px">线段切得太碎，中枢位置会漂</td></tr>
        <tr><td style="padding:4px 6px"><b>c5</b></td><td style="padding:4px 6px">中枢 ZD ＜ ZG 且 DD≤ZD≤ZG≤GG</td><td style="padding:4px 6px">中枢上下沿倒挂，买卖区会翻</td></tr>
        <tr><td style="padding:4px 6px"><b>c6</b></td><td style="padding:4px 6px">背驰比较的是同一对、且 c 段是离开段</td><td style="padding:4px 6px">拿错段落比力气，背驰是假的</td></tr>
        <tr><td style="padding:4px 6px"><b>c7</b></td><td style="padding:4px 6px">背驰面积比算得出来</td><td style="padding:4px 6px">只有定性「看着像」，没有量</td></tr>
        <tr><td style="padding:4px 6px"><b>c8</b></td><td style="padding:4px 6px">买卖点字段齐（类型/方向/锚点或观察说明）</td><td style="padding:4px 6px">有价没锚，止损和目标都没法复算</td></tr>
        <tr><td style="padding:4px 6px"><b>c9</b></td><td style="padding:4px 6px">活买点看锚定中枢<b>下沿 ZD</b>；活卖点看<b>上沿 ZG</b></td><td style="padding:4px 6px">信号没有失效线＝只会喊、不会认错</td></tr>
        <tr><td style="padding:4px 6px"><b>c10</b></td><td style="padding:4px 6px">买要 ZG ＞ 触发价；卖要 ZD ＜ 触发价</td><td style="padding:4px 6px">目标位方向错了，R 值也是假的</td></tr>
      </table>
      注：三买、三卖不参与 c10——触发时价格本来就已经在中枢外面，再用「目标越过中枢另一端」判它必然误报。</div>

    <div class="rule" id="g29s2"><b>第 2 步 · 三种状态，别把灰色当绿色</b><br>
      <b>绿（通过）</b>：这一项有样本、且没硬伤。<b>红（不通过）</b>：这一项查到了硬伤，右侧会写「N 条…」到底几条。<b>灰（n/a）</b>：这一项<b>没样本可查</b>，例如本周期只有 0 条活信号，c9/c10 就没东西可验。<br>
      <b>灰不等于没问题</b>，它只表示「这项这次没测到你」。所以诊断卡里那句「0 条活信号」要和「全部通过」分开看。</div>

    <div class="rule" id="g29s3"><b>第 3 步 · 真实数据碰出来的三处红（都有代码级复算）</b><br>
      <b>① 二卖一直没有锚点（c8 红）。</b>用腾讯前复权日线跑 14 只（沪/深/创/科/指数/ETF），工商银行、上证指数、沪深 300ETF 各报 1 条「有价但无锚点」。查下去是同一个原因：二类<b>买</b>点在 v1.60.316 就补了中枢锚，二类<b>卖</b>点漏了镜像，「anchor_zg」「anchor_zd」两个字段都是空。补上「升破 ZG 结构失效、目标看 ZD」之后，14 只全部 0 失败。<br>
      <b>② 卖点从来没有止损检查（c9 只查多头）。</b>原来 c9 的筛选条件是方向为「多」，等于空头信号可以不带失效线就上卡。现在双向：买看 ZD、卖看 ZG。改完在真实数据上仍有 3 条活卖点（工行 / 上证指数 / 沪深 300ETF 的二卖），明细写「买 0 / 卖 1」，说明空头这一侧真的被算进去了。<br>
      <b>③ 目标位也只查买（c10）。</b>镜像补成「卖看 ZD＜触发价」，同 3 条全部通过：工行二卖触发 7.139、锚定中枢 5.974–6.514（目标看下沿）、上证 3286.65 对 3216.99、沪深 300ETF 4.731 对 4.41。</div>

    <div class="rule" id="g29s4"><b>第 4 步 · 红了怎么用：前七项看结构，后三项看交易</b><br>
      <b>c1–c7 是结构层</b>：K 线、分型、笔、线段、中枢、背驰这一路。这几项只要红，<b>结构图本身就别当依据</b>，先换数据源或换周期重跑。<br>
      <b>c8–c10 是交易层</b>：字段、止损、目标。红了仍可以看结构（趋势方向、中枢位置），但<b>别照抄仓位和止损价</b>——一张没有失效线的卡，等于把「什么时候认错」交给你自己猜。<br>
      还有一个常被误读的点：c9/c10 只数<b>活信号</b>（没过期、没被本级别确认推翻的）。历史卡片不进统计，所以「0 条」不代表这只票从来没信号。</div>

    <div class="rule" id="g29s5"><b>第 5 步 · 想自己复算</b><br>
      仓库里 <b>node tools/_v643_precision.js</b> 会拉 14 只真实日线（640–1200 根）跑一遍清单，末行打印「失败项汇总」；<b>node tools/_v643_c910.js</b> 专门看 c9/c10 的双向明细（每个标的打印「买几条 / 卖几条」）。
      两份都不依赖手填数字，换股票池改脚本顶部数组即可。</div>

    <div class="toc-return">
      <a href="#g29toc">↑ 回本节目录</a>
      <a href="#g28">㉘ 后台守护</a>
      <button data-back="more">← 返回更多</button>
    </div>

    <h2 id="g30">㉚ 胜率怎么看：笔极值点 vs 可执行入场</h2>
    <div class="flow-toc" id="g30toc" aria-label="信号自证固定目录">
      <a href="#g30s0">0 为什么单开这一节</a>
      <a href="#g30s1">1 两种入场口径差在哪</a>
      <a href="#g30s2">2 真实数据：缩水多少</a>
      <a href="#g30s3">3 卡面那行「信号自证」怎么读</a>
      <a href="#g30s4">4 卖出比买入准，不是巧合</a>
      <a href="#g30s5">5 想自己复算</a>
    </div>

    <div class="rule" id="g30s0"><b>第 0 步 · 一个数字越漂亮，越要先问它怎么算的</b><br>
      背驰点、一卖、二买这些信号，画在图上都落在<b>某一笔的极值那一天</b>——最高点或最低点。
      如果统计胜率时直接拿<b>那一天的收盘价</b>当入场价，等于假设你能在局部最高点卖出、最低点买入。
      这个假设在图上成立，在账户里永远不成立：极值当天你根本不知道自己站在极值上，要等后面走出反向分型才认得出。
      所以「极值点入场」算出来的高胜率，是<b>事后</b>口径；能落地的只有「确认之后再进场」。</div>

    <div class="rule" id="g30s1"><b>第 1 步 · 两种口径差在哪，差几根 K 线</b><br>
      <b>极值点（lag0）</b>：入场价＝笔极值当根收盘。这是所有历史统计最容易走的那条路，也是虚高来源。<br>
      <b>可执行（lag3）</b>：入场价＝极值日往后第 3 根收盘。为什么是 3？顶/底分型至少要 3 根 K 线才成立（中间那根最高或最低，左右各一根低于或高于它），第 3 根收盘时你才「看得见」这个顶，也是最早能下单的时点。<br>
      两档都扣同一笔成本：A 股双边约 <b>0.10%</b>（佣金万 2.5 两边 + 印花税千 1 卖出 + 过户费），所以卡面写的是「净」，不是毛。</div>

    <div class="rule" id="g30s2"><b>第 2 步 · 真实数据：30 只标的、283 条信号，缩水多少</b><br>
      用腾讯前复权日线（每只 640–1200 根）跑 30 只（沪/深/创/科/指数/ETF，含工行、茅台、宁德、比亚迪、招行、赛力斯、东财、恒生ETF 等），
      把每条信号按「极值点入场」和「延后 3 根入场」各算一遍，都与「本标的任意日期入场」的同期基准相减，得到净超额：
      <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:4px">
        <tr><th style="text-align:left;padding:3px 5px;background:#faf8f5">信号</th><th style="padding:3px 5px;background:#faf8f5">n</th><th style="padding:3px 5px;background:#faf8f5">极值点 5 日</th><th style="padding:3px 5px;background:#faf8f5">延后 3 根 5 日</th><th style="padding:3px 5px;background:#faf8f5">延后 10 根 5 日</th></tr>
        <tr><td style="padding:3px 5px">顶背驰 → 空</td><td style="padding:3px 5px">63</td><td style="padding:3px 5px">+5.20%</td><td style="padding:3px 5px">+1.27%</td><td style="padding:3px 5px">+1.91%</td></tr>
        <tr><td style="padding:3px 5px">底背驰 → 多</td><td style="padding:3px 5px">67</td><td style="padding:3px 5px">+3.86%</td><td style="padding:3px 5px">+1.68%</td><td style="padding:3px 5px">−0.67%</td></tr>
        <tr><td style="padding:3px 5px">一卖 → 空</td><td style="padding:3px 5px">70</td><td style="padding:3px 5px">+3.47%</td><td style="padding:3px 5px">+1.55%</td><td style="padding:3px 5px">+0.58%</td></tr>
        <tr><td style="padding:3px 5px">二卖 → 空</td><td style="padding:3px 5px">44</td><td style="padding:3px 5px">+4.24%</td><td style="padding:3px 5px">+1.38%</td><td style="padding:3px 5px">+0.21%</td></tr>
        <tr><td style="padding:3px 5px">三买 → 多</td><td style="padding:3px 5px">19</td><td style="padding:3px 5px">+4.13%</td><td style="padding:3px 5px">+1.39%</td><td style="padding:3px 5px">−1.13%</td></tr>
        <tr><td style="padding:3px 5px">三卖 → 空</td><td style="padding:3px 5px">16</td><td style="padding:3px 5px">+3.55%</td><td style="padding:3px 5px">+2.31%</td><td style="padding:3px 5px">+2.02%</td></tr>
      </table>
      同一时段「随便哪天买、拿 5 日」的基准是 +0.25%，全部已扣 0.10% 成本。<br>
      <b>一句话结论</b>：极值点口径普遍比可执行口径高 <b>2–4 倍</b>。顶背驰 5.20%→1.27% 缩到四分之一；底背驰、三买延后 10 根直接转负。
      所以以后看到任何「胜率 90%」的说法，先问一句：入场价是极值点还是确认点。</div>

    <div class="rule" id="g30s3"><b>第 3 步 · 卡面那行「信号自证」怎么读</b><br>
      操作建议卡里有一行，例如招行（600036）日线会写：<br>
      <span style="color:#6b7078">信号自证（T+3 入场 · 扣费 0.10%）：空 14 次 → 5 日净 0.62%（比随意入场 +0.84%）　另：多 3 次（&lt;10，不判）</span><br>
      拆开看是四件事：<b>哪个方向</b>（空/多）、<b>历史上出现几次</b>（14 次，只数已完成的，进行中的不算）、<b>按可执行口径拿 5 日的净收益</b>（0.62%，已扣费）、<b>同期随便哪天入场的基准之上多赚多少</b>（+0.84%）。<br>
      两条硬规矩：<b>样本不到 10 条不下判决</b>（写「不判」），<b>基准之上不多赚就当没信号</b>。切到「详细」会列出每一类信号（顶背驰/一卖/二卖…）的极值点与可执行两档，直接看缩水多少。</div>

    <div class="rule" id="g30s4"><b>第 4 步 · 卖出比买入准，这不是巧合</b><br>
      同一批真实数据里，空方向延后 3 根仍有正超额（一卖 +1.55%、三卖 +2.31%、顶背驰 +1.27%），而多方向延后一阵就归零甚至转负（底背驰 10 根 −0.67%、三买 5 根 −1.87%）。<br>
      原因有两个，都不神秘：<b>①</b> 下跌通常比上涨快，确认之后剩下的空间还在，而上涨要慢慢磨；<b>②</b> 顶背驰的失效线是明确的（升破前中枢上沿 ZG 就错），多头信号「跌回中枢就错」的容错空间反而被震荡反复触发。<br>
      所以卡面给的仓位建议里，空方向的证据权重可以按原档执行；多方向看到「延后转负」就当<b>观察信号</b>，别当建仓理由。<b>这不是让你做空</b>——A 股个股做空不现实，它说的是「多头信号别重仓，空信号用来减仓/止盈更靠谱」。</div>

    <div class="rule" id="g30s5"><b>第 5 步 · 想自己复算</b><br>
      仓库里 <b>node tools/_v644_bt2.js</b> 会拉 30 只真实日线，按 0/3/5/10 根四档延后 + 持有 5/10/20 根全排一遍，直接打印「命中% / 毛 / 净 / 净超额」四联表；<b>node tools/_v644_engine.js</b> 核对每只票卡面上那行自证数字与引擎字段是否一致（29 只全绿）。
      两个脚本都不用手填价格，换股票池改顶部数组即可。数据源方面：2026-12-26 实测腾讯 web.ifzq.gtimg.cn 会被 WAF 拦成 501，脚本里已内置镜像域 proxy.finance.qq.com，App 内也做了同样的自动切换。</div>

    <div class="toc-return">
      <a href="#g30toc">↑ 回本节目录</a>
      <a href="#g31">㉛ 哪些信号算数</a>
      <a href="#g29">㉙ 精度清单</a>
      <button data-back="more">← 返回更多</button>
    </div>

    <h2 id="g31">㉛ 哪些信号算数：可比性闸门</h2>
    <div class="flow-toc" id="g31toc" aria-label="可比性闸门固定目录">
      <a href="#g31s0">0 为什么还要再分一层</a>
      <a href="#g31s1">1 什么叫「不可比」</a>
      <a href="#g31s2">2 真实数据：放行和剔除各多少</a>
      <a href="#g31s3">3 卡面那行「有效信号」怎么读</a>
      <a href="#g31s4">4 二买三买为什么照样放行</a>
      <a href="#g31s5">5 想自己复算</a>
    </div>

    <div class="rule" id="g31s0"><b>第 0 步 · 上一节解决了「什么时候买」，这一节解决「哪些信号值得算」</b><br>
      ㉚ 把入场价从极值点改成确认后第 3 根，胜率从虚高的 80%+ 落到 65% 上下。但落到 65% 以后还有问题：
      同一批真实数据里，<b>全样本命中 65.5%、超额 +1.49%</b>——不高不低，看起来「这套信号勉强有点用」。
      把它按「背驰的力度比较成不成立」拆成两半，才发现一个更硬的事实：
      <b>一半信号命中 71%，另一半命中 47%</b>，混在一起平均，等于把有效样本和噪声中和掉了。</div>

    <div class="rule" id="g31s1"><b>第 1 步 · 什么叫「不可比」</b><br>
      背驰的定义是「这一段跌/涨的力度<b>小于</b>上一段」。力度靠 MACD 面积比、DIF 交叉来量化，所以要比较就必须<b>比较得上</b>。三种情况比较不上，引擎把它们的 scope 标成「不可比」：<br>
      <b>①</b> 上一段 DIF 根本没交叉（面积近似 0）——分母是零，「面积比」没有意义；<br>
      <b>②</b> 中间隔了级别不等的走势，两段不在同一把尺子上；<br>
      <b>③</b> 只有次级别盘整背驰、本级别没有对应结构。卡面上会写成「盘整背驰（不可比）」「次级别盘整背驰（不可比）」。<br>
      这类信号在图上照样会画出标记，看上去和真背驰一模一样，但「力度更小」这个前提不成立，等于<b>没有证据就下了结论</b>。
      实测（40 只 206 条）它可执行净只有 <b>+0.40%</b>、超额 <b>+0.33%</b>、命中 <b>46.9%</b>——扣完费跟抛硬币没区别。</div>

    <div class="rule" id="g31s2"><b>第 2 步 · 真实数据：放行和剔除各多少</b><br>
      两组互相独立的样本（都走腾讯前复权日线、T+3 入场、扣双边 0.10%、持 5 日、与同标的任意日期入场比）：
      <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:4px">
        <tr><th style="text-align:left;padding:3px 5px;background:#faf8f5">样本</th><th style="padding:3px 5px;background:#faf8f5">n</th><th style="padding:3px 5px;background:#faf8f5">可执行净</th><th style="padding:3px 5px;background:#faf8f5">超额</th><th style="padding:3px 5px;background:#faf8f5">命中</th></tr>
        <tr><td style="padding:3px 5px">40 只 · 全样本</td><td style="padding:3px 5px">206</td><td style="padding:3px 5px">+1.48%</td><td style="padding:3px 5px">+1.49%</td><td style="padding:3px 5px">65.5%</td></tr>
        <tr><td style="padding:3px 5px"><b>40 只 · 闸门放行</b></td><td style="padding:3px 5px"><b>157</b></td><td style="padding:3px 5px"><b>+1.82%</b></td><td style="padding:3px 5px"><b>+1.86%</b></td><td style="padding:3px 5px"><b>71.3%</b></td></tr>
        <tr><td style="padding:3px 5px">40 只 · 闸门剔除</td><td style="padding:3px 5px">49</td><td style="padding:3px 5px">+0.40%</td><td style="padding:3px 5px">+0.33%</td><td style="padding:3px 5px">46.9%</td></tr>
        <tr><td style="padding:3px 5px">24 只 · 闸门放行</td><td style="padding:3px 5px">205</td><td style="padding:3px 5px">+1.83%</td><td style="padding:3px 5px">+1.88%</td><td style="padding:3px 5px">72.1%</td></tr>
        <tr><td style="padding:3px 5px">24 只 · 闸门剔除</td><td style="padding:3px 5px">36</td><td style="padding:3px 5px">+0.45%</td><td style="padding:3px 5px">0.00%</td><td style="padding:3px 5px">47.2%</td></tr>
      </table>
      两组样本股票池不同、时间窗不同，结论却一致：<b>放行集命中 71–72%，剔除集命中 47%，差 24–25 个百分点</b>。
      换句话说，闸门不是「让数字好看」，是把本来就赚不到钱的那 24% 信号明确标出来——你可以选择不做。
      顺带一个反直觉的副产：<b>放量（量比 ≥1.5）的背驰反而更差</b>（净 1.12% vs 缩量 1.58%），背驰之后还在放量，说明那一侧还有人在接，反转不干净。<br>
      <b>还必须交代一句不好听的：这个差异是「有条件」的。</b>把 206 条按信号日期取中位（2026-03-04）切成前后两半再看：
      前半放行 77 条命中 67.5%、剔除 29 条命中 69.0%——<b>两半几乎看不出区别，闸门在前半段基本没用</b>；
      后半放行 80 条命中 75.0%、剔除 20 条命中 15.0%——<b>差异全部来自这里</b>。
      所以它属于「近期样本上成立、旧样本上不成立」的规则，不是永久定律；发现后半段失效时要立刻降权，别拿它当铁律。</div>

    <div class="rule" id="g31s3"><b>第 3 步 · 卡面那行「有效信号」怎么读</b><br>
      操作建议卡「信号自证」那一行改成了先报有效集。平安银行（000001）日线，2026-12-26 实测原文：<br>
      <span style="color:#6b7078">信号自证（T+3 入场 · 扣费 0.10%）：有效信号 15 次 → 5 日净 1.62%（超额 +1.90%、命中 86.7%）　已剔噪 2 次（不可比，命中 100.0%）</span><br>
      四段意思：<b>有效信号几次</b>（15 次 = 可比背驰 + 二买三买这类结构点）、<b>净赚多少</b>（1.62%，已扣费）、<b>比随便哪天入场多赚多少</b>（+1.90%）、<b>剔掉几条噪声</b>（2 条不可比）。<br>
      切到「详细」多两块：<b>按信号质量分层</b>（可比·强 / 可比·中 / 可比·弱 / 结构类 / 不可比，各给 n、净、命中），以及一句<b>判决</b>。判断有三道闸，缺一不可：<br>
      <b>①</b> 有效信号不到 10 条 → 只写「只披露不判决」；<b>②</b> 超额 ≤0 → 「只观察」；<b>③</b> 命中不到 50% → 「只能半仓以内」（超额靠少数几笔大赚撑出来的，不能当满仓依据）。<br>
      真出现过这种票：上证指数（000001）某次日线有效信号 13 条、超额 +1.58%，但命中只有 38.5%，卡面就写「只能半仓以内」，不会写「可用」。</div>

    <div class="rule" id="g31s4"><b>第 4 步 · 二买三买为什么照样放行</b><br>
      闸门只管「背驰」这一类信号，因为只有它需要「力度比较得上」。二买、三买、类二买这些是<b>结构点</b>：判断依据是「回踩不破前低」「离开中枢后回抽不进中枢」，不依赖 MACD 面积，所以没有「可比不可比」这回事，一律放行。<br>
      实测支持这个处理：40 只样本里结构类 28 条，可执行净 <b>+2.28%</b>、超额 <b>+2.13%</b>、命中 <b>78.6%</b>——比可比背驰（1.80% / 69.8%）还略好，没有理由把它一起剔掉。<br>
      所以卡面「有效信号」= 可比背驰 + 结构点，被剔的只有一类：<b>面积不可比的背驰</b>。</div>

    <div class="rule" id="g31s5"><b>第 5 步 · 想自己复算</b><br>
      <b>node tools/_v645_strata.js</b> 拉 40 只真实日线，按方向 / 类别 / 级别 / 强度档 / 可比性 / 中枢位置 / 量比 / 面积比 八个维度分层打印，最后单独出「闸门放行 vs 闸门剔除」两行；<br>
      <b>node tools/_v645_engine.js</b> 拉 24 只，逐票核对卡面数字与引擎字段是否一致（含「档位合计 = signals_n」守恒、「净额 = 毛 − 0.10%」可复算、「命中 &lt;50 不许写可用」），末行打印「通过 24 / 失败 0」。<br>
      两份都不用手填价格，换股票池改脚本顶部数组即可。</div>

    <div class="toc-return">
      <a href="#g31toc">↑ 回本节目录</a>
      <a href="#g30">㉚ 胜率怎么看</a>
      <a href="#g32">㉜ 进场时点</a>
      <button data-back="more">← 返回更多</button>
    </div>

    <h2 id="g32">㉜ 同一条信号，晚进三天少赚多少</h2>
    <div class="flow-toc" id="g32toc" aria-label="入场时机固定目录">
      <a href="#g32s0">0 信号筛完还剩一个问题</a>
      <a href="#g32s1">1 真实数据：七档入场曲线</a>
      <a href="#g32s2">2 四道检验：这不是被少数样本抬起来的</a>
      <a href="#g32s3">3 卡面那块「入场时机」怎么读</a>
      <a href="#g32s4">4 等回踩到底该不该做</a>
      <a href="#g32s5">5 想自己复算</a>
    </div>

    <div class="rule" id="g32s0"><b>第 0 步 · 信号筛完还剩一个问题</b><br>
      ㉛ 把噪声信号剔出去了，有效集命中到了 72%。但 72% 是「确认后第 3 根 K 才进」算出来的——
      为什么是第 3 根？因为 ㉚ 当年怕「确认那一刻已经追不上」，故意等了三天避追高。<b>没人验过「等三天」到底值不值。</b><br>
      这一节就把这件事翻过来验：<b>同一批信号、同一个卖点，只改「第几根 K 进」</b>，看差多少。</div>

    <div class="rule" id="g32s1"><b>第 1 步 · 真实数据：七档入场曲线</b><br>
      40 只沪/深/创/科/指数/ETF，真实前复权日线，157 条<b>有效信号</b>（已过 ㉛ 闸门），持有 5 日、扣双边 0.10%、与「同票任意日期入场」比：
      <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:4px">
        <tr><th style="text-align:left;padding:3px 5px;background:#faf8f5">入场</th><th style="padding:3px 5px;background:#faf8f5">n</th><th style="padding:3px 5px;background:#faf8f5">5 日净</th><th style="padding:3px 5px;background:#faf8f5">超额</th><th style="padding:3px 5px;background:#faf8f5">命中</th></tr>
        <tr><td style="padding:3px 5px"><b>T+0 确认那根收盘</b></td><td style="padding:3px 5px">157</td><td style="padding:3px 5px"><b>+3.83%</b></td><td style="padding:3px 5px"><b>+3.88%</b></td><td style="padding:3px 5px"><b>89.2%</b></td></tr>
        <tr><td style="padding:3px 5px">T+1</td><td style="padding:3px 5px">157</td><td style="padding:3px 5px">+2.74%</td><td style="padding:3px 5px">+2.78%</td><td style="padding:3px 5px">76.4%</td></tr>
        <tr><td style="padding:3px 5px">T+2</td><td style="padding:3px 5px">157</td><td style="padding:3px 5px">+2.23%</td><td style="padding:3px 5px">+2.28%</td><td style="padding:3px 5px">73.9%</td></tr>
        <tr><td style="padding:3px 5px">T+3（旧口径）</td><td style="padding:3px 5px">157</td><td style="padding:3px 5px">+1.82%</td><td style="padding:3px 5px">+1.86%</td><td style="padding:3px 5px">71.3%</td></tr>
        <tr><td style="padding:3px 5px">T+4</td><td style="padding:3px 5px">153</td><td style="padding:3px 5px">+1.55%</td><td style="padding:3px 5px">+1.61%</td><td style="padding:3px 5px">61.4%</td></tr>
        <tr><td style="padding:3px 5px">T+5</td><td style="padding:3px 5px">151</td><td style="padding:3px 5px">+1.14%</td><td style="padding:3px 5px">+1.19%</td><td style="padding:3px 5px">61.6%</td></tr>
        <tr><td style="padding:3px 5px">T+6</td><td style="padding:3px 5px">151</td><td style="padding:3px 5px">+0.90%</td><td style="padding:3px 5px">+0.95%</td><td style="padding:3px 5px">57.6%</td></tr>
      </table>
      单调往下掉，一天掉 0.5–1.1 个点，命中一天掉 4–13 个点。<b>「等三天避追高」这个直觉是错的</b>——它同时削掉了一半收益和 18 个点的命中。<br>
      另一个数：<b>次日开盘进</b>净 +3.83%、命中 86.0%，与 T+0 收盘进几乎一样（开盘与收盘价差被 5 日持有摊平）。所以只要在<b>确认后的第一次交易</b>进场就行，不必死等某个价。</div>

    <div class="rule" id="g32s2"><b>第 2 步 · 四道检验：这不是被少数样本抬起来的</b><br>
      一个「早进更好」的结论最容易被三种东西骗：极端值、少数票、滑点。逐条验（<b>node tools/_v646_robust.js</b>）：<br>
      <b>① 中位数与截尾</b>：均值 +3.83%，中位数 <b>+3.32%</b>，去掉头尾 1% 后 +3.79%——不是靠几笔暴赚。<br>
      <b>② 按票等权</b>：先每票平均再平均，T+0 <b>+4.03%</b> vs T+3 +1.82%，与按信号加权同向。<br>
      <b>③ 逐票胜负</b>：40 只里 T+0 胜 <b>33</b>、负 <b>5</b>、平 1，胜率 <b>84.6%</b>——是普遍现象，不是个别票。<br>
      <b>④ 滑点</b>：加 0.2% 滑点剩 3.63%（命中 87%）、加 0.5% 剩 <b>3.33%</b>（命中 84%），仍远高于 T+3。<br>
      前 5 条信号只贡献了全部净额的 <b>12.8%</b>，最差一条 −4.39%，没有「一笔撑全场」。<br>
      <b>还必须交代反例</b>：24 票逐票核对里，海康威视（14 条）T+3 反而比 T+0 多 0.41 个点。所以这是<b>全局规律、不是每只票都成立的定律</b>；卡面遇到这种票会直接写「反例：本票拖三天进反而多 0.41 个点」，不藏。</div>

    <div class="rule" id="g32s3"><b>第 3 步 · 卡面那块「入场时机」怎么读</b><br>
      「信号自证」那行改成 T+0 主口径，并把旧口径当对照一起报。平安银行（000001）日线实测原文：<br>
      <span style="color:#6b7078">信号自证（T+0 确认那根收盘进 · 扣费 0.10%）：有效信号 21 次 → 5 日净 2.05%（超额 +2.12%、命中 90.5%）　拖三天进 → 1.13%（命中 71.4%）　已剔噪 4 次（不可比，命中 100.0%）</span><br>
      四段：<b>当天进赚多少</b>、<b>拖到三天只剩多少</b>、<b>剔掉几条噪声</b>、以及方向。<br>
      切「详细」多出一块<b>入场时机</b>：T+0 / T+1 / T+2 / T+3 / T+5 五档「净额/命中」并列，加一句判决（「拖 3 天进少赚 X 个点、命中少 Y 个点——别等回踩，确认就走」），再加一行依据（40 只 157 条 + 四道检验的数字）。<br>
      <b>T+0 是不是「未来函数」？</b>不是。分型/背驰都要等那根 K 走完才确认，而 A 股 14:57–15:00 有<b>收盘集合竞价</b>，可以在收盘价附近成交——赚的是「确认完立刻动手」，不是「提前知道收盘价」。实盘还要再扣滑点，㉛ 那张表里 0.5% 滑点后仍有 3.33%。</div>

    <div class="rule" id="g32s4"><b>第 4 步 · 等回踩到底该不该做</b><br>
      顺手验了一个很流行的说法：「别追，等回踩 1% 再进」。做法：信号后 5 根内若最低价触及信号收盘价的 −1%，就在触及那根收盘进；没触及就<b>放弃这次</b>。<br>
      结果：触发的 135 条净 +3.76%、命中 85.9%——看着跟 T+0 差不多，但<b>有 22 条根本没触发</b>，这 22 次机会直接飞了。把这 22 次按「收益 0」算进去，整体期望只剩 <b>3.23%</b>，低于 T+0 的 3.83%。<br>
      结论：<b>回踩不是提高收益的手段，是「现价已经高于买区」时控制成本的纪律</b>。信号刚确认、价格还在买区内时等回踩，等于用「八成仓位」换「一点点更低的成本」，不划算。这就是卡面在买区内直接写「可分分批进」、只在价格高于买区时才写「等回抽」的原因。</div>

    <div class="rule" id="g32s5"><b>第 5 步 · 想自己复算</b><br>
      <b>node tools/_v646_entry.js</b>：40 只真实日线，一次跑完四组实验——七档延迟入场、次日开盘进、回踩 1% 才进、按信号当根涨幅分四档，控制台直接打表；<br>
      <b>node tools/_v646_robust.js</b>：中位数 / 截尾均值 / 按票等权 / 滑点 0.2% 与 0.5% / 逐票胜负 / 前 5 条贡献占比，专门用来推翻上一步的结论；<br>
      <b>node tools/_v646_engine.js</b>：24 只逐票断言（Q11–Q21：主口径必须是 T+0、曲线 lag 递增、decay 与曲线自洽、反例必须披露、卡面必须同时出现「T+0」与「拖三天进」），末行「通过 24 / 失败 0」。<br>
      三个脚本都不用手填价格，换股票池改顶部数组即可。</div>

    <div class="toc-return">
      <a href="#g32toc">↑ 回本节目录</a>
      <a href="#g31">㉛ 哪些信号算数</a>
      <a href="#g30">㉚ 胜率怎么看</a>
      <a href="#g35">㉟ 脑体与账本</a>
      <a href="#g33">㉝ 该拿多久</a>
      <button data-back="more">← 返回更多</button>
    </div>

    <h2 id="g33">㉝ 进完之后：拿几天、要不要止损</h2>
    <div class="flow-toc" id="g33toc" aria-label="卖出规则固定目录">
      <a href="#g33s0">0 入场定了，还剩「什么时候卖」</a>
      <a href="#g33s1">1 真实数据：十六种卖法横评</a>
      <a href="#g33s2">2 三道检验：拿住真的更好吗</a>
      <a href="#g33s3">3 被数据否掉的做法：固定止损 + R 目标</a>
      <a href="#g33s4">4 卡面「该拿多久」怎么读</a>
      <a href="#g33s5">5 想自己复算</a>
    </div>

    <div class="rule" id="g33s0"><b>第 0 步 · 入场定了，还剩「什么时候卖」</b><br>
      ㉜ 把入场从「等三天」改成「确认就走」，命中从 71.3% 抬到 89.2%。但那个 89.2% 是<b>「持有 5 日」量出来的</b>——
      5 日这个数字跟当年的「第 3 根 K」一样，是顺手定的，从没验过。<b>89% 的意思只是「5 日内是赚的」，不是「吃到了这波」。</b><br>
      这一节固定入场（T+0），只换<b>怎么卖</b>：拿 1/2/3/5/10/20 天、结构止损配 R 倍目标、ATR 止损、跟踪止损、时间止损。</div>

    <div class="rule" id="g33s1"><b>第 1 步 · 真实数据：十六种卖法横评</b><br>
      40 只同一个股票池、真实前复权日线。这轮多一步：<b>先把样本对齐</b>——十六种卖法都要有结果的信号才进比较，
      得到 <b>143 条公共子集</b>（若各比各的，持 20 日只剩 147 条、持 5 日 158 条，比的根本不是同一批）。扣双边 0.10%：
      <table style="width:100%;border-collapse:collapse;font-size:11px;margin-top:4px">
        <tr><th style="text-align:left;padding:3px 5px;background:#faf8f5">卖法</th><th style="padding:3px 5px;background:#faf8f5">单笔净</th><th style="padding:3px 5px;background:#faf8f5">日均</th><th style="padding:3px 5px;background:#faf8f5">命中</th><th style="padding:3px 5px;background:#faf8f5">均持</th><th style="padding:3px 5px;background:#faf8f5">最差</th></tr>
        <tr><td style="padding:3px 5px">持 1 日</td><td style="padding:3px 5px">+1.49%</td><td style="padding:3px 5px"><b>+1.49%</b></td><td style="padding:3px 5px">74.8%</td><td style="padding:3px 5px">1.0</td><td style="padding:3px 5px">−5.23%</td></tr>
        <tr><td style="padding:3px 5px">持 3 日</td><td style="padding:3px 5px">+3.05%</td><td style="padding:3px 5px">+1.02%</td><td style="padding:3px 5px">87.4%</td><td style="padding:3px 5px">3.0</td><td style="padding:3px 5px">−5.15%</td></tr>
        <tr><td style="padding:3px 5px"><b>持 5 日（现状）</b></td><td style="padding:3px 5px"><b>+4.01%</b></td><td style="padding:3px 5px">+0.80%</td><td style="padding:3px 5px"><b>91.6%</b></td><td style="padding:3px 5px">5.0</td><td style="padding:3px 5px"><b>−4.39%</b></td></tr>
        <tr><td style="padding:3px 5px">持 10 日</td><td style="padding:3px 5px">+5.27%</td><td style="padding:3px 5px">+0.53%</td><td style="padding:3px 5px">86.7%</td><td style="padding:3px 5px">10.0</td><td style="padding:3px 5px">−15.05%</td></tr>
        <tr><td style="padding:3px 5px">持 20 日</td><td style="padding:3px 5px">+6.39%</td><td style="padding:3px 5px">+0.32%</td><td style="padding:3px 5px">81.1%</td><td style="padding:3px 5px">20.0</td><td style="padding:3px 5px">−15.30%</td></tr>
        <tr><td style="padding:3px 5px">结构止损 + 1R</td><td style="padding:3px 5px">+1.58%</td><td style="padding:3px 5px">+0.51%</td><td style="padding:3px 5px">93.0%</td><td style="padding:3px 5px">3.1</td><td style="padding:3px 5px">−9.02%</td></tr>
        <tr><td style="padding:3px 5px">结构止损 + 2R</td><td style="padding:3px 5px">+2.55%</td><td style="padding:3px 5px">+0.44%</td><td style="padding:3px 5px">85.3%</td><td style="padding:3px 5px">5.8</td><td style="padding:3px 5px">−9.02%</td></tr>
        <tr><td style="padding:3px 5px">结构止损 + 3R</td><td style="padding:3px 5px">+3.28%</td><td style="padding:3px 5px">+0.43%</td><td style="padding:3px 5px">83.9%</td><td style="padding:3px 5px">7.6</td><td style="padding:3px 5px">−9.02%</td></tr>
        <tr><td style="padding:3px 5px">ATR2 止损 + 2R</td><td style="padding:3px 5px">+5.87%</td><td style="padding:3px 5px">+0.39%</td><td style="padding:3px 5px">81.8%</td><td style="padding:3px 5px">15.0</td><td style="padding:3px 5px">−8.81%</td></tr>
        <tr><td style="padding:3px 5px">跟踪止损 8%</td><td style="padding:3px 5px">+5.66%</td><td style="padding:3px 5px">+0.31%</td><td style="padding:3px 5px">77.6%</td><td style="padding:3px 5px">18.2</td><td style="padding:3px 5px">−10.70%</td></tr>
        <tr><td style="padding:3px 5px"><b>ATR 跟踪 3×（拿住）</b></td><td style="padding:3px 5px"><b>+6.19%</b></td><td style="padding:3px 5px">+0.33%</td><td style="padding:3px 5px">79.7%</td><td style="padding:3px 5px">18.9</td><td style="padding:3px 5px">−15.05%</td></tr>
      </table>
      两个方向都对，但互斥：<b>单笔收益随时长涨</b>（1.49% → 6.39%），<b>日均收益随时长掉</b>（1.49% → 0.32%）。
      「持 5 日」正好卡在<b>命中最高（91.6%）</b>、单笔还不算差、最差亏得最少（−4.39%）的位置——它不是最优解，是最稳的那格。<br>
      <b>ATR 跟踪 3×</b> 是另一个极端：单笔 6.19% 最高，但要压 18.9 天，最差能到 −15%。</div>

    <div class="rule" id="g33s2"><b>第 2 步 · 三道检验：拿住真的更好吗</b><br>
      <b>① 逐票</b>：把「拿住 vs 持 5 日」放到每只票里单独比（票内均值），39 只有样本的票里拿住赢 <b>29</b> 只、输 <b>10</b> 只。
      按票等权：拿住 <b>5.85%</b> vs 持 5 日 4.17%——不是靠两只大票抬起来的。<br>
      <b>② 前后半</b>：以 2026-03-02 切，前半 6.33% vs 4.25%、后半 6.04% vs 3.77%，两段同向，不是只在某段行情成立。<br>
      <b>③ 滑点与集中度</b>：再扣 0.5% 滑点，拿住 5.69% vs 持 5 日 3.51%；前 5 笔占累计收益 20.9%（持 5 日是 13.4%）——
      略更依赖大单，但没到「一笔定生死」。<br>
      所以「该不该拿住」要看<b>这只票自己</b>：卡面会算本票的「拿住」和「持 5 日」，差 1 个点以上才建议拿住，差在 ±1 以内就按 5 日走（省下十几天占用）。</div>

    <div class="rule" id="g33s3"><b>第 3 步 · 被数据否掉的做法：固定止损 + R 目标</b><br>
      最像「提高精度」的做法是加止损和止盈：跌破结构低点就走、到 2R 就落袋。实测反过来——<br>
      <b>结构止损 + 1R</b> 命中 <b>93.0%</b>（本表最高！）、有 93% 的信号摸到了 1R 目标，但单笔只有 <b>+1.58%</b>、最差 <b>−9.02%</b>。
      这就是典型的「赢很多次小的、输一次大的」：目标位把利润截断在 1R，止损却按结构位完整兑现。<br>
      <b>2R / 3R</b> 好一点（2.55% / 3.28%），但仍不如「什么都不做、持 5 日」的 4.01%；<b>ATR2 止损</b>能把单笔做到 5.87%，代价是日均只有 0.39%（最慢）。<br>
      结论一句话：<b>在这套信号上，固定止损与 R 倍目标位是负贡献</b>。它们能做的是「把回撤限制在 −9% 而不是 −15%」——
      这是<b>风控价值，不是精度价值</b>。所以软件里止损位仍然给（算仓位、防黑天鹅），但<b>不拿它当胜率或期望的依据</b>。</div>

    <div class="rule" id="g33s4"><b>第 4 步 · 卡面「该拿多久」怎么读</b><br>
      「信号自证」那行末尾多一句「拿住 → X%（均持 Y 天）」；切「详细」多出一块<b>该拿多久</b>：六档时长「净额/命中」+ 拿住档，再加一句判决。<br>
      平安银行（000001）日线实测原文：<br>
      <span style="color:#6b7078" id="g33sample">信号自证（T+0 确认那根收盘进 · 扣费 0.10%）：有效信号 21 次 → 5 日净 3.02%（超额 +2.95%、命中 100.0%）　拖三天进 → 1.88%（命中 100.0%）　拿住 → 3.15%（均持 18 天）　已剔噪 4 次（不可比，命中 100.0%）</span><br>
      切「详细」后「该拿多久」那块：<br>
      <span style="color:#6b7078">持1日 1.24%/命中95.2% ｜ 持2日 1.58%/95.2% ｜ 持3日 1.57%/85.7% ｜ 持5日 3.02%/100.0% ｜ 持10日 4.06%/100.0% ｜ 持20日 3.55%/75.0% ｜ 拿住 3.15%/66.7%/均持18天</span><br>
      判决：<b>「两档接近（拿住 3.15% vs 5 日 3.02%），按 5 日兑现，省下 13.4 天占用」</b>——这只票两条路几乎一样，那就选占资金少的那条。<br>
      注意它自己也<b>不是单调</b>的（持 20 日 3.55% 反而低于持 10 日 4.06%）。单票二三十条样本会乱跳，所以卡面只在<b>该票样本 ≥10 条</b>时才下判决；
      全局单调性靠第 1 步那张 143 条的公共子集验，不靠单票。
      三种判决：<b>本票适合拿住</b>（拿住比 5 日多 1 个点以上，写明多几个点、均持多少天）、
      <b>两档接近</b>（差在 ±1 内，按 5 日兑现、省下占用）、<b>拿住反而回吐</b>（拿住更差，到 5 日就走）。<br>
      注意「拿住」不是无限拿：它是 <b>ATR(14) × 3 的跟踪止损</b>，价格从持仓最高点回落超过 3 倍日均波幅就出，最长 20 日。</div>

    <div class="rule" id="g33s5"><b>第 5 步 · 想自己复算</b><br>
      <b>node tools/_v647_exit.js</b>：40 只真实日线，一次跑完十六种卖法（时长 6 档 / 结构止损 4 档 / ATR 止损 2 档 / 跟踪止损 3 档 / 时间止损 1 档），
      并给出公共子集对齐、逐票胜负、前后半、滑点、前 5 笔集中度，控制台直接打表；<br>
      <b>node tools/_v647_engine.js</b>：逐票断言（卖出曲线必须单调、日均必须反向、拿住档必须有均持天数、判决三态必须自洽、卡面必须同时出现「持 5 日」与「拿住」），末行「通过 N / 失败 0」。<br>
      两个脚本都不用手填价格，换股票池改顶部数组即可。</div>

    <div class="toc-return">
      <a href="#g33toc">↑ 回本节目录</a>
      <a href="#g32">㉜ 进场时点</a>
      <a href="#g31">㉛ 哪些信号算数</a>
      <a href="#g34">㉞ 分批与资金</a>
      <button data-back="more">← 返回更多</button>
    </div>

    <h2 id="g34">㉞ 分批能不能两头占？资金到底装得下几只</h2>
    <div class="flow-toc" id="g34toc" aria-label="分批与资金固定目录">
      <a href="#g34s0">0 上一节留下的两个问号</a>
      <a href="#g34s1">1 分批实测：折中，不是增强</a>
      <a href="#g34s2">2 资金层：最多同时持几只</a>
      <a href="#g34s3">3 逐年：收益集中在哪一段行情</a>
      <a href="#g34s4">4 这批数字怎么用、不能用在哪</a>
      <a href="#g34s5">5 想自己复算</a>
    </div>

    <div class="rule" id="g34s0"><b>第 0 步 · 上一节留下的两个问号</b><br>
      ㉝ 把「什么时候卖」验完了：持 5 日 4.01%（命中最高、最差亏最少）、ATR 跟踪 3× 拿住 6.21%（单笔最高、占用半个月）。
      但马上会冒出两个问题，这一节就是用真实数据回答它们：<br>
      <b>①「那半仓 5 日、半仓拿住不就行了？」</b>——分批到底是不是白赚的折中？<br>
      <b>②「这些票一起做，资金装得下吗？」</b>——单笔期望再高，同一时间只能拿一只，年化也就那样；
      反过来同时开十几只，回撤就上来了。到底该留几个仓位？</div>

    <div class="rule" id="g34s1"><b>第 1 步 · 分批实测：折中，不是增强</b><br>
      同样 40 只、同样 T+0 入场、扣双边 0.10%，公共子集 <b>147 条</b>（每一档都有样本才进表）：<br>
      <span style="color:#6b7078">持 5 日（单档对照）　单笔 4.02%　日均 0.80%　命中 91.8%　最差 −4.39%<br>
      拿住 ATR3×（单档对照）　单笔 6.21%　日均 0.30%　命中 79.6%　最差 −15.05%<br>
      <b>半仓 5 日 + 半仓拿住　单笔 5.12%　日均 0.41%　命中 86.4%　最差 −7.91%</b><br>
      1/3 持 5 日 + 2/3 拿住　单笔 5.48%　日均 0.37%　命中 84.4%　最差 −10.29%<br>
      2/3 持 5 日 + 1/3 拿住　单笔 4.75%　日均 0.48%　命中 89.1%　最差 −5.53%<br>
      半仓 5 日 + 半仓 20 日　单笔 5.21%　日均 0.42%　命中 87.8%　最差 −6.67%<br>
      半仓 3 日 + 半仓 10 日　单笔 4.14%　日均 0.64%　命中 88.4%　最差 −10.00%</span><br>
      看出来了没有：<b>半仓那行的每个数字都正好落在两档中间</b>（单笔 5.12 在 4.02 与 6.21 之间，最差 −7.91 在 −4.39 与 −15.05 之间）。
      这不是巧合——分批的收益就是两档的加权平均，它<b>不创造额外期望</b>，只是把「赚多少」和「占多久、扛多大回撤」这两件事按比例摊开。<br>
      所以别把分批当第三档本事：<b>你要么接受短持有（赚少、周转快、回撤小），要么接受长持有（赚多、占久、回撤大）</b>，分批只是把选择变成滑杆。
      真正有信息量的是下一节。</div>

    <div class="rule" id="g34s2"><b>第 2 步 · 资金层：最多同时持几只</b><br>
      把 40 只的 <b>162 条信号按日期排开</b>（活跃区间 4.15 年、<b>39.1 条/年</b>），做日级等权资金曲线：
      同时最多持 K 只、每笔仓位 1/K，持满 5 日平仓，浮盈按收盘 mark。K 小＝集中但接不住信号，K 大＝不漏但摊薄。<br>
      <span style="color:#6b7078">持 5 日：K=1 成交 63/放弃 99　总 241%　年化 33.8%　回撤 7.2%　Calmar 4.69　占用 30.6%<br>
      K=2　成交 102/放弃 60　年化 28.3%　回撤 8.6%　Calmar 3.31<br>
      K=3　成交 124/放弃 38　年化 24.9%　回撤 9.2%　Calmar 2.72<br>
      <b>K=5　成交 146/放弃 16　年化 18.7%　回撤 5.8%　Calmar 3.24　占用 35.8%</b><br>
      K=10　成交 162/放弃 0　年化 11.8%　回撤 3.6%　Calmar 3.26<br><br>
      同口径换「拿住」（ATR 跟踪 3×）：K=1 年化 23.3% 但<b>回撤 19.4%</b>、占用 52.5% 时间，Calmar 只有 1.20<br>
      K=3　年化 21.4%　回撤 14.3%　Calmar 1.49　占用 60.5%<br>
      K=5　年化 18.8%　回撤 10.8%　Calmar 1.74　占用 62.0%<br>
      K=10　年化 14.1%　回撤 7.1%　Calmar 1.99　占用 62.1%</span><br>
      两个结论，都很硬：<br>
      <b>① 拿住在资金层被否。</b>㉝ 里它单笔最高（6.21% vs 4.02%），但一放到「资金能赚多少、要扛多少回撤」的口径上全输：
      占用时间翻倍（62% vs 36%）、回撤翻两三倍（19.4% vs 7.2%），Calmar 1.2–2.0 对 3.2–4.7。
      原因很简单——拿住把资金锁在仓位里等回撤信号，而那段时间它只是「在原地扛波动」。<b>单笔口径赢，不等于资金口径赢。</b><br>
      <b>② K=5 是「不漏信号 + 回撤可控」的拐点。</b>K=5 接住 146/162（90%）的信号，年化 18.7%、回撤 5.8%；
      再往大（K=10）不漏了但年化掉到 11.8%；再往小（K=1）Calmar 数字最好看，可它<b>放弃了 61% 的信号</b>——
      而且放弃哪 61% 不是「挑出来的」，是按日期<b>先到先得</b>，等于运气。别把那个 4.69 当「精选能力」。<br>
      实用口径：<b>单票仓位上限约 20%（K=5）、同时最多 5 只</b>；资金少就 K=3（仓位 33%、放弃 23% 信号），别硬上 K=1。</div>

    <div class="rule" id="g34s3"><b>第 3 步 · 逐年：收益集中在哪一段行情</b><br>
      把同一条资金曲线按年切开（年末净值/上年末净值 −1）：<br>
      <span style="color:#6b7078">持 5 日 K=1：2022 +7.7%　2023 +8.6%　2024 +26.9%　2025 +50.4%　2026 +52.7%<br>
      持 5 日 K=5：2022 +1.5%　2023 +2.2%　2024 +14.8%　2025 +26.5%　2026 +36.9%<br>
      拿住 K=1：2022 +4.1%　2023 +9.4%　2024 +20.2%　2025 +53.6%　2026 +14.9%</span><br>
      <b>这是本报告最该记住的一张表</b>：2022、2023 两年只有个位数，2024 起才抬起来；真正贡献大头的 2025–2026 是牛市段。
      也就是说上面那些「年化 30%」是<b>样本内、且吃了行情 beta</b> 的数字，不是可持续的 alpha 宣告。<br>
      反面证据也在这张表里：<b>拿住 2026 只有 14.9%（持 5 日是 52.7%）</b>——同样一段行情，拿住反而没跟上，因为跟踪止损在震荡里被反复打出来。
      「拿住更适合大波段」这句话，至少要在 2026 这种走势上打问号。</div>

    <div class="rule" id="g34s4"><b>第 4 步 · 这批数字怎么用、不能用在哪</b><br>
      <b>能用</b>：① 卡面「该拿多久」块后面那行「分批」——它是本票的真实加权值，用来判断「我这只票适合摊开还是干脆一档」；
      ② 仓位纪律——单票不超过 20%、同时不超过 5 只，这条来自资金曲线而不是感觉；
      ③ 别再加止损止盈来提高胜率（㉝ 已证否），也别以为「拿住一定更好」（资金层与 2026 年都不支持）。<br>
      <b>不能用</b>：① 把年化 30% 贴在软件上宣传——那是样本内、含 beta、且信号高度集中在 2025–2026 的数字；
      ② 拿 K=1 的 Calmar 4.69 说「越集中越好」——它放弃了 61% 的信号，且放弃哪 61% 是运气；
      ③ 把「分批」当成能提高期望的第三档——它就是加权，数学上不可能超过两档里的最高者。<br>
      一句话：<b>分批让你在「赚多少」和「占多久」之间选位置，不改变这条路本身有多宽。</b></div>

    <div class="rule" id="g34s5"><b>第 5 步 · 想自己复算</b><br>
      <b>node tools/_v648_split.js</b>：一次跑完分批 7 档 + 资金层 K=1/2/3/5/10/不限 ×（持 5 日 / 拿住），
      附带 Calmar、占用率、逐年收益，控制台直接打表；<br>
      <b>node tools/_v648_engine.js</b>：逐票断言（分批必须落在两档之间、日均必须与持有天数反向、K 越大成交越多且年化越低、卡面必须出现「分批」行），末行「通过 N / 失败 0」。<br>
      两个脚本都不用填价格，换股票池改顶部数组即可。</div>

    <h2 id="g35">㉟ 脑体搬进手机：只装已验证的结论</h2>
    <div class="flow-toc" id="g35toc" aria-label="脑体与账本固定目录">
      <a href="#g35s0">0 为什么把账本搬进手机</a>
      <a href="#g35s1">1 端内只装 verified：562 条 pending 不进</a>
      <a href="#g35s2">2 四条线各自的硬约束</a>
      <a href="#g35s3">3 8 项自检怎么读</a>
      <a href="#g35s4">4 与桌面脑体的关系</a>
      <a href="#g35s5">5 想自己验一遍</a>
    </div>

    <div class="rule" id="g35s0"><b>第 0 步 · 为什么要把「账本」搬进手机</b><br>
      这套软件到现在改了 48 个版本、跑了 800 多条结论，但它们的家不在 App 里，在桌面的一个文件夹（未来智脑）。
      手机上的「进化中心」只存 <b>120 条</b>审计记录，而且<b>清一次缓存就没了</b>——这是本轮要解决的事。<br>
      搬的时候想清楚了一件事：脑体本身<b>不含判断力</b>（它自己的注释就写着「只做确定性的事，不做判断」），
      判断一直是外部在做。所以端内要搬的不是「会思考的 AI」，而是三件确定的东西：<b>结论库、账本、体检</b>。</div>

    <div class="rule" id="g35s1"><b>第 1 步 · 端内只装 verified：598 条 pending 一条都不进</b><br>
      桌面脑体现有 <b>817 条</b>知识：verified 253、pending 562、refuted 1、retired 1。
      镜像包 <b>brain-kb.js</b> 里<b>只放那 253 条</b>，且是只读镜像——App 只读不写，改它要重打包——因为脑体第一条铁律是「没有外部验证的自我推断只能进 pending，不得当事实使用」，
      把 pending 塞进手机就等于把猜测当结论发给用户。<br>
      错误模式反过来：<b>open 306 条里带最近 150 条</b>（fixed 的 75 条已经闭环，端内不再提示）。镜像文件 180 KB，
      比内置样本（403 KB）还小。<br>
      一个具体例子：本轮 648 那句「半仓 5 日+半仓拿住 5.12%，正好落在 4.02% 与 6.21% 之间」有 147 条真实样本，
      所以它是 verified 能进手机；而 649 轮现场沉淀的「平安银行：上涨，样本 640 根」只有 n=1，它进端内只能是 <b>pending</b>，
      界面上标灰、到期要回访，不能当结论引用。</div>

    <div class="rule" id="g35s2"><b>第 2 步 · 端内账本四条线，每条都带硬约束</b><br>
      <b>知识 k</b>：claim 必填、source 必填且<b>禁词拒收</b>（写「经验表明」「我觉得」「大概」直接报错，因为那不叫来源）；
      n&lt;3 强制 pending。<br>
      <b>错误 e</b>：现象/根因/触发条件/对策<b>四件套缺一不可</b>——只写「这次挂了」不算错误模式，下次还会犯。<br>
      <b>变更 l</b>：必须写回滚方法且不少于 10 字，否则拒收。<b>台账 g</b>：必须写任务与结论，可带证据与样本数。<br>
      上限也写死了：知识 300、错误 200、变更 120、台账 120、总体积 400 KB。超了就提示先导出再清，不会悄悄覆盖旧记录。</div>

    <div class="rule" id="g35s3"><b>第 3 步 · 8 项自检：把桌面 brain.py check 的可执行版搬进来</b><br>
      点「跑自检 8 项」，逐项给绿勾或红叉：<br>
      <span style="color:#6b7078">① STORE 账本结构可解析（k/e/l/g 四段齐）<br>
      ② SOURCE 来源真实（非空、无禁词）<br>
      ③ SAMPLE 样本&lt;3 必须 pending<br>
      ④ ROLLBACK 变更均带回滚<br>
      ⑤ ERRORFIX 错误均有对策<br>
      ⑥ DUE 无超期未验证知识<br>
      ⑦ MIRROR 内置镜像每条都有结论与来源（防打包错版本）<br>
      ⑧ CAP 条目与体积在限内</span><br>
      这 8 项全是规则判定，不调用模型、不花 token，所以可以随时点。<b>红叉不是建议，是必须修</b>：
      比如 ③ 亮了，说明你把一条 n=1 的观察直接标成了 verified，那条结论就不该出现在任何判断里。</div>

    <div class="rule" id="g35s4"><b>第 4 步 · 它和桌面脑体的关系：一条单向管</b><br>
      端内<b>只采集、只自检、只导出</b>；裁决在桌面——因为证伪需要跑回测，40 只 × 162 条信号这种事手机扛不住，
      而「跑出结论就自动采纳」正是上一轮验证过的坑：拿住单笔 6.21% 比持 5 日 4.02% 高，若按单笔自动采纳就会放宽止损，
      而资金口径下它的回撤是 19.4% 对 7.2%、Calmar 1.20 对 4.69，明确被否。<br>
      所以规矩是：<b>App 里点「导出账本」得到 JSONL → 桌面复核与回测 → 通过后压成新版镜像 → 随 APK 发回来</b>。
      端内永远不改引擎参数、不自动采纳，规则变更仍要 n≥20、单次 ±20%、人工点采纳。</div>

    <div class="rule" id="g35s5"><b>第 5 步 · 想自己验一遍</b><br>
      <b>node tools/_v649_brain.js</b>：拿桌面真实 state 与真实行情验 8 项——镜像条数与 verified 一致、
      每条有来源且无禁词、n&lt;3 全为 pending、回滚与对策零缺失、搜索「分批」必须命中 648 那条、
      导出→清空→导入往返一致；末行「通过 N / 失败 0」。<br>
      <b>node tools/_v649_g35nav.js</b>：验本节 6 个锚、目录 6 项、15 个关键数字、更多页入口与页面无异常。<br>
      两个脚本都不用手填，改顶部标的数组就能换数据集。</div>

  <h2 id="g36">㊱ 到期回访：让 pending 自己走到能盖章</h2>
  <div class="flow-toc" id="g36toc" aria-label="到期回访固定目录">
    <a href="#g36s0">0 为什么沉淀完还要回访</a>
    <a href="#g36s1">1 快照存了什么（四件确定的事）</a>
    <a href="#g36s2">2 回访怎么判：三种结构三套判据</a>
    <a href="#g36s3">3 n 是怎么从 1 涨到 3 的</a>
    <a href="#g36s4">4 一道新闸门 REVISIT</a>
    <a href="#g36s5">5 想自己验一遍</a>
  </div>

  <div class="rule" id="g36s0"><b>第 0 步 · 为什么沉淀完还要回访</b><br>
    ㉟ 干完以后有个新问题：端内能沉淀，可沉淀出来的东西<b>永远是 n=1 的 pending</b>，到期怎么办？
    上一版只有一句「到期需 verify 或 retired」，没说<b>凭什么</b> verify——靠人拍脑袋点头，那就又变成自我加冕。<br>
    这一版把它做成一件机械事：沉淀时存快照，到期用<b>当时之后的真实日线</b>去比，命中才算一个样本。
    一个具体例子：2026-08-27 截断在 560 根时，引擎给「盘整向上突破（上破 10.81）」，末收盘 11.34；
    到 2026-10-30 这 40 根真实日线里，末收盘 11.64 站上 10.81，这次回访记为命中。</div>

  <div class="rule" id="g36s1"><b>第 1 步 · 快照存了什么：四件确定的事</b><br>
    <b>标的代码</b>（sz000001 这种，能直接拉行情）、<b>末根日期与末收盘</b>（回访从这里往后算，不多也不少）、
    <b>中枢上下沿 zd/zg</b>（取自引擎的 osc_monitor）、<b>结构态与突破方向</b>（trend_state 与 breakout_dir）。<br>
    全是引擎在真实 K 线上算出来的，<b>一个数字都不手填</b>。快照缺日期或收盘就置空——宁可回访不了，也不留半条假证据。
    旧条目（㉟ 那批没有快照的）在回访区会明确标「无快照，不可回访」，不给按钮。</div>

  <div class="rule" id="g36s2"><b>第 2 步 · 回访怎么判：三种结构三套判据</b><br>
    <b>向上突破</b>：窗口末收盘 &gt; 中枢上沿 → 命中（站上去了才算突破兑现）。<br>
    <b>向下突破</b>：窗口末收盘 &lt; 中枢下沿 → 命中。<br>
    <b>盘整</b>：窗口内收盘落在 [下沿, 上沿] 的比例 ≥ 60% → 命中（中枢还在，就是延续）。<br>
    三条都用<b>同一份真实日线</b>算，判定理由会连同日期区间（如 2026-08-28 → 2026-10-30、40 根）一起写进账本，
    所以任何人拿同样数据都能复算一遍——这就是「回访」和「口头说兑现了」的区别。</div>

  <div class="rule" id="g36s3"><b>第 3 步 · n 是怎么从 1 涨到 3 的</b><br>
    n = 1（首发沉淀）+ 有效回访次数。<b>没计数的情况一种都不能算</b>：快照之后还没有新 K 线、快照缺上下沿、判定结果不成立。
    命中率 = 命中回访 / 总回访。<br>
    建议只在两个条件下出现：<b>n≥3 且每次回访都命中 → 建议 verified</b>；<b>回访≥2 次且一次都没命中 → 建议 refuted</b>。
    其余一律 pending，到期日顺延 14 天。<b>建议只是建议</b>：点「采纳」仍然是人来做，端内不会自己给自己盖章。
    反例摆在这儿：如果改成「回访一次命中就 verified」，那 648 那条 n=147 的结论和一条 n=1 的观察就会平起平坐，
    铁律当场失效。</div>

  <div class="rule" id="g36s4"><b>第 4 步 · 一道新闸门 REVISIT</b><br>
    自检从 8 项变 9 项，第 9 项专门盯回访证据：每条 revisits 必须有<b>真实日期区间（from/to）、根数、比例、命中标记</b>，
    缺一项就是违例。为什么要它：手敲一行 <b>{hit:true}</b> 太容易了，而少了日期区间的回访<b>没法复算</b>，
    等于换了个说法自证。实测把一条伪造回访塞进账本，REVISIT 立刻变红并报「违例 1 条 / 回访 3 次」。<br>
    另外这一版顺手修了 ㉟ 留下的一个隐性缺陷：导出 JSONL 以前只带 id/ts，<b>claim 和 source 根本没导出</b>，
    导回来会被判跳过。现在按白名单带全字段（含 snapshot 与 revisits），往返逐字相同。</div>

  <div class="rule" id="g36s5"><b>第 5 步 · 想自己验一遍</b><br>
    <b>node tools/_v650_due.js</b>：拿平安银行 640 根真实日线，截断到第 560 根做「两个月前的历史截面」沉淀，
    再用第 600 根与全量分别回访；断言快照四件齐、无新 K 线不计数、n 走到 3、全命中才建议 verified、
    导出导入往返逐字相同、自检 9 项全绿、伪造回访必红；末行「通过 18 / 失败 0」。<br>
    <b>node tools/_v650_kb.py</b>：重生成镜像并打出与上一版的差异（新增/移除/变更各多少、新增了哪些 id），
    面板上那行「本版镜像 vs 1.60.649：新增 2 · 移除 2 · 变更 0」就是它算的。</div>


  <h2 id="g37">㊲ 欠账要分类才还得动：566 条 pending 拆成四类</h2>
  <div class="flow-toc" id="g37toc" aria-label="欠账分类固定目录">
    <a href="#g37s0">0 为什么 521 条欠账一直还不动</a>
    <a href="#g37s1">1 四类口径与各自的还账手段</a>
    <a href="#g37s2">2 审计器怎么跑</a>
    <a href="#g37s3">3 真实数字：566 拆开是什么样</a>
    <a href="#g37s4">4 端内启动自动回访（用户无感）</a>
    <a href="#g37s5">5 想自己验一遍</a>
  </div>

  <div class="rule" id="g37s0"><b>第 0 步 · 为什么 521 条欠账一直还不动</b><br>
    ㊱ 把回访做通了，可桌面脑体每次启动还在喊「停滞待验证 521 条」。数字一直不动，不是懒，
    是<b>池子里混着两类完全不同的东西</b>：<br>
    · 一类是「平安银行 000001 上破 10.81」这种<b>预测</b>——对错能靠真实日线判；<br>
    · 另一类是「走势必完美」「线段终结三条件」这种<b>理论</b>——行情再怎么走都判不出对错，只能靠原文与复现。<br>
    混在一起统计，理论条目永远「停滞」，真正该回访的预测被埋到看不见的地方。
    一个具体例子：566 条里带 6 位股票代码的只有 <b>16 条</b>，剩下 550 条拿去跑回访，一条都判不了。</div>

  <div class="rule" id="g37s1"><b>第 1 步 · 四类口径与各自的还账手段</b><br>
    <b>doctrine（理论）</b>：缠论定理/定义/原文结论。还账手段 = 找原文出处 + 用引擎复现，<b>不跑行情</b>。<br>
    <b>engineering（工程）</b>：接口/打包/时间戳/字段这类。还账手段 = 跑一遍测试拿退出码，<b>不靠嘴</b>。<br>
    <b>forecast（预测）</b>：带标的与方向的判断。还账手段 = ㊱ 的到期回访，<b>只认真实日线</b>。<br>
    <b>other（未分类）</b>：上面三条都不像。这类最该先处理——<b>说不清是哪一类，说明结论本身没写清</b>，
    补口径（带上标的/带上可复现步骤）比硬凑一个状态更值。<br>
    分类只是<b>分流</b>，不改任何条目的 status：该 pending 的还是 pending，欠账不会因为改了标签就消失。</div>

  <div class="rule" id="g37s2"><b>第 2 步 · 审计器怎么跑</b><br>
    <b>python tools/_v651_audit.py</b>：只读 knowledge.jsonl，按「有没有 6 位代码 / 预测词 / 理论词 / 工程词」打分归类，
    结果写 state/knowledge-audit.json（<b>不动原文件</b>）。<br>
    镜像生成时把这个文件里的四类计数塞进 trunc.audit，端内面板直接显示，不联网也算得出来。
    想看单条明细：<b>state/knowledge-audit.json</b> 里的 items 段，每行带 id / kind / n / age_days / 前 70 字 claim。</div>

  <div class="rule" id="g37s3"><b>第 3 步 · 真实数字：566 拆开是什么样</b><br>
    实测（2026-12-27，821 条知识、566 条 pending）：<b>理论 266 · 工程 40 · 预测 26 · 未分类 234</b>；
    预测里带标的的 <b>16 条</b>，可以直接走行情回访；<b>超过 180 天还挂着的：0 条</b>。<br>
    这个 0 很关键：说明欠账不是「积压太久」，而是「<b>从没分类</b>」。<br>
    顺手做了一次真复算（不是读 claim 盖章）：601398 日线 600 根，末根分别截到 600 / 599 / 598 / 590 根
    （末收 8.96 / 8.83 / 8.81 / 8.93），引擎给的中枢 <b>zd=5.97、zg=6.51</b> 四档完全一致，
    rebound_retest 的 stop=6.51、target=4.68 也四档一致；变的是状态类计数（sakata.buy_n 在 590 档 0→1、
    canon_supp.buy3_pull.buy_n 在 598 档 0→1）。<b>价位不漂、状态会动</b>——这条被测出来的事实，
    正是「末根未完成 K 线只改状态不改执行价位」那条结论的实证。</div>

  <div class="rule" id="g37s4"><b>第 4 步 · 端内启动自动回访（用户无感）</b><br>
    不用手点了：App 起来 0.9 秒后，若账本里有<b>已到期且有快照</b>的 pending，端内自己拉真实日线跑回访，
    <b>串行、最多 3 条</b>（避免一次打太多请求被限流）。取数失败、没新 K 线、离线，一律<b>安静跳过</b>，
    不弹窗、不打断分析。<br>
    跑完在面板上留一行字：「启动自动回访：试 1 条 · 计数 1 · 命中 1」。实测就是这样：
    埋一条 2026-12-26 到期的平安银行快照，重载页面后自动回访，证据写成 2026-09-28 → 2026-12-25（60 根），
    n 从 1 涨到 2，到期日顺延到 2027-01-10。<br>
    边界照旧：<b>自动回访只加样本，不会自动盖章</b>，verified 仍然要人在账本明细里点采纳。</div>

  <div class="rule" id="g37s5"><b>第 5 步 · 想自己验一遍</b><br>
    <b>python tools/_v651_audit.py</b>：输出四类分布、16 条带标的预测、超 180 天条目数（本版实测 0）。<br>
    <b>node tools/_v651_shot.js</b>：真浏览器跑 13 项——卡片是镜像 v651、四类数字都在（266/40/26/234）、
    面板有「拆开看」行、埋到期快照后重载触发自动回访并计数命中、证据带 2026-09-28 → 2026-12-25 与 60 根、
    到期日顺延、自检仍 9/9、无 pageerror；末行「全部通过 13/13」。<br>
    <b>node tools/_v651_probe.js</b>：抓 601398 真实日线，四档截断对比 zd/zg/stop/target 与状态计数，看价位到底漂不漂。</div>


  <h2 id="g38">㊳ 分类器也会错：other 234 其实是外部通识 195</h2>
  <div class="flow-toc" id="g38toc" aria-label="分类修正固定目录">
    <a href="#g38s0">0 上一轮的结论被这一轮推翻</a>
    <a href="#g38s1">1 第五类 external 与兜底规则</a>
    <a href="#g38s2">2 数字对比：other 从 234 到 33</a>
    <a href="#g38s3">3 补上闭环最后一环：人工采纳按钮</a>
    <a href="#g38s4">4 证伪即降权：标灰、搜索不再当结论</a>
    <a href="#g38s5">5 想自己验一遍</a>
  </div>

  <div class="rule" id="g38s0"><b>第 0 步 · 上一轮的结论被这一轮推翻</b><br>
    ㊲ 里把 234 条写成「other，需补口径」，还加了一句「说不清是哪一类，说明结论本身没写清」。
    <b>这句话是错的</b>：翻开明细，那 234 条是「民法典第188条」「凯利公式退化」「EUV 光刻 13.5nm」「pptx 段落合并」
    「伯克森悖论」——条目写得清清楚楚，是<b>分类器的词表里没有第五类</b>。<br>
    结论要按证据改，不按面子改：652 补一个 external 类 + 一条兜底规则，other 从 234 掉到 33，
    external 从 0 涨到 195。旧结论降权保留（不删除），这就是贝叶斯更新该有的样子。</div>

  <div class="rule" id="g38s1"><b>第 1 步 · 第五类 external 与兜底规则</b><br>
    <b>external（外部通识）</b>：法规条文、定律公式、论文实证、行业读数、解析规范。还账手段 = 找权威出处核对
    （官方披露 / 论文 / 标准原文），<b>既不跑行情也不跑测试</b>。<br>
    <b>兜底规则</b>：本脑体只跑三类活（缠论结构、工程实现、行情预测）。所以一条条目既没有缠论专属词、
    也没有工程词、也没有预测词时，它<b>天然就是外部知识</b>——不用再靠词表穷举。<br>
    另外把 doctrine 收紧了：以前「定理/定义」这种泛词就算缠论理论，现在必须是<b>中枢 / 线段 / 分型 / 背驰 /
    三类买卖点 / 区间套</b>这类专属词，否则交给 external。宁可少归一类，不要归错一类。</div>

  <div class="rule" id="g38s2"><b>第 2 步 · 数字对比：other 从 234 到 33</b><br>
    同一份 knowledge.jsonl（823 条知识、568 条 pending），两版分类器跑出来的差别：<br>
    <b>651：</b>理论 266 · 工程 40 · 预测 26 · <b>未分类 234</b>（external 根本没这一类）<br>
    <b>652：</b>理论 259 · 工程 56 · 预测 25（带标的 15）· <b>外部通识 195</b> · <b>未分类 33</b><br>
    剩下 33 条才是真正「机器判不了、得人看」的（多为混合型：缠论域里带实测数字的止损口径对照）。
    端内面板第五行直接显示 external，点开就能看到口径版本是 audit-v2。</div>

  <div class="rule" id="g38s3"><b>第 3 步 · 补上闭环最后一环：人工采纳按钮</b><br>
    ㊱ 做到「回访能算出建议 verified」，可端内<b>没有地方点采纳</b>——闭环断在最后一环。
    652 在账本明细里给每条 pending 加了三个按钮：<b>采纳为已验证 / 标记已证伪 / 退役</b>。<br>
    铁律没松：n=1 点「采纳为已验证」，会被 n&lt;3 拦下并弹出「没改成：n=1 &lt; 3，不能直接 verified（先补样本）」。
    这行字是<b>真的被测出来的</b>（浏览器实测点按钮 → confirm → alert → 状态仍是 pending），不是写在文档里的承诺。<br>
    顺序固定：先沉淀（n=1）→ 到期回访 2 次（n=3、命中率 100%）→ 才点采纳。</div>

  <div class="rule" id="g38s4"><b>第 4 步 · 证伪即降权：标灰、搜索不再当结论</b><br>
    点「标记已证伪」后，条目底色变灰、行首加红字<b>「已证伪 · 勿引用」</b>，
    在检索结果里也一样标灰；面板统计行同时出现「已证伪 N 条」。<br>
    为什么不用删：删掉等于把「这条曾经错过」也一起删了，下次还会犯同一个错。
    留着标灰，是让每一次检索都<strong>看见边界</strong>。是否彻底移出，交给导出到桌面脑体后的人工决定。</div>

  <div class="rule" id="g38s5"><b>第 5 步 · 想自己验一遍</b><br>
    <b>python tools/_v652_audit.py</b>：输出五类分布、other 明细前 6 条、预测带标的 15 / 无标的 10、超 180 天 0。<br>
    <b>node tools/_v652_shot.js</b>：真浏览器跑 14 项——卡片是镜像 v652、external 进镜像且 other&lt;100、
    面板有「外部通识」、口径版本 audit-v2、pending 出现 3 个采纳按钮、n=1 采纳被拒且状态不变、
    点证伪后标灰且统计出现计数、检索里也标灰、自检仍 9/9、无 pageerror；末行「全部通过 14/14」。</div>

  <div class="toc-return">
    <a href="#g36toc">↑ 本节目录</a>
    <a href="#g35">㉟ 脑体搬进手机</a>
    <a href="#g34">㉞ 分批与资金</a>
    <button data-back="more">← 返回更多</button>
  </div>
    <div class="toc-return">
      <a href="#g34toc">↑ 回本节目录</a>
      <a href="#g33">㉝ 该拿多久</a>
      <a href="#g32">㉜ 进场时点</a>
      <button data-back="more">← 返回更多</button>
    </div>
  </div>


<h2 id="g39">㊴ 一买的赔率由「背驰日量能」决定：4.8 万根真实日线给出的四档</h2>
<div class="flow-toc" id="g39toc" aria-label="量能档固定目录">
  <a href="#g39s0">第 0 步 结论先给</a>
  <a href="#g39s1">第 1 步 怎么算量能档</a>
  <a href="#g39s2">第 2 步 四档真实数字</a>
  <a href="#g39s3">第 3 步 为什么平量最差</a>
  <a href="#g39s4">第 4 步 级别决定持有期（grade）</a>
  <a href="#g39s5">第 5 步 怎么用与边界</a>
</div>

<div id="g39s0" class="flow-h">第 0 步 结论先给</div>
<p>同样的「一买候选」，背驰当天有没有量，决定它后面能不能赚。全样本 60 段 / <b>4.80 万根</b>真实日线（30 票 ×
两段窗口 2021-06~2024-09 与 2024-07~2026-12）里，一买按背驰日量比分四档，20 根持有的方向命中率是
<b>无量 83% ／ 温和 75% ／ 巨量 100% ／ 平量只有 55%</b>。所以引擎不再只说「这里是一买」，而是把<b>这一档历史上值多少</b>
直接写在卡片上，并把建议持有期跟着档位走。</p>

<div id="g39s1" class="flow-h">第 1 步 量能档怎么算（可自己复算）</div>
<p><b>量比 = 背驰终点那根 K 线的成交量 ÷ 它前面 20 根（不含当日）的平均成交量</b>。四档边界：
&lt;0.8 无量、0.8–1.2 平量、1.2–2 温和、≥2 巨量。举个真数：平安银行 2024-09-12 的一买，当日量 100 手、
前 20 日均量 180 手 → 0.5561 → 无量档；2024-08-15 那个一买量比 1.0009 → 平量档。</p>

<div id="g39s2" class="flow-h">第 2 步 四档的真实数字（not 拍的）</div>
<p>一买，持有 N 根的方向命中率 / 平均收益（%）：</p>
<p>· <b>无量 &lt;0.8</b>（n=19）：10 根 <b>100 / +9.0</b>、20 根 83 / +13.9、60 根 44 / +11.4<br>
· <b>平量 0.8–1.2</b>（n=57）：10 根 75 / +5.3、20 根 <b>55 / +4.7</b>、60 根 53 / +6.3<br>
· <b>温和 1.2–2</b>（n=42）：10 根 80 / +7.0、20 根 <b>75 / +7.9</b>、60 根 61 / +9.5<br>
· <b>巨量 ≥2</b>（n=7）：10 根 86 / +6.8、20 根 <b>100 / +19.6</b>、60 根 67 / +20.4</p>
<p>一卖侧同向：无量 86 / +4.4、平量 76 / +4.2、温和 74 / +4.3、巨量 100 / +9.1（均为 20 根）。
两侧都指向同一件事——<b>平量档是洼地</b>。</p>

<div id="g39s3" class="flow-h">第 3 步 为什么平量最差（这一档最该被看见）</div>
<p>第一类买卖点赌的是「动能衰竭后的转折」。真衰竭要么缩量（没人再接，无量档）、要么放量（有人抢筹，巨量档）；
量比停在 1 附近说明多空谁也没松手——结构上像个背驰，性质上是<b>僵持</b>，所以后面 20 根只有 55% 命中。</p>
<p>交叉验证：在熊市段（2021-06~2024-09）把平量剔掉，一买命中从 <b>67.3% 抬到 79.2%</b>；在另一段市场状态
（2024-07~2026-12）从 <b>76.5% 抬到 83.3%</b>。两段独立样本同向，才敢写进引擎；如果只有一段有效，那就是过拟合，不能上。</p>

<div id="g39s4" class="flow-h">第 4 步 级别决定持有期：grade=single 与 double 不是「更强/更弱」</div>
<p>原文把双中枢的趋势背驰（grade=double）当更高等级的一买。真实数据里它在 20 根上很难看（50%），但拉到 60 根，
平均收益反而最高：</p>
<p>· single（n=104）：5 根 92 / +5.2、20 根 72 / +8.8、60 根 58 / +8.8<br>
· double（n=21）：5 根 76 / +4.5、20 根 <b>50 / +4.7</b>、60 根 44 / <b>+10.3</b></p>
<p>读法：double 是<b>低命中、高赔率、需要更久</b>，不是更准。所以「一买」两个字后面必须跟一句持有期，
否则同一个词在不同级别上是两件事。</p>

<div id="g39s5" class="flow-h">第 5 步 怎么用，以及这套数字的边界</div>
<p>用法：<b>无量</b>→短线，10 根内见效就走；<b>平量</b>→要么等放量确认再加，要么只做 5 根，别当反转；<b>温和</b>→标准 20 根；
<b>巨量</b>→可把目标位放大，但样本只有 7 例，不能当定律。</p>
<p>边界（必须知道）：① 这是<b>日线 20–60 根</b>的口径，分钟级没有验证过，不要套；② 只覆盖<b>第一类买卖点</b>，
二买三买另有自己的量能口径（三买看回抽缩量，在候选卡上单列）；③ 量能档只<b>披露</b>，不改结构准入——
一买的成立与否仍由原文的背驰+位置判，量能只回答「值多少、拿多久」；④ 四档边界是本引擎设定（参数层），
原文没有给量比阈值。</p>

<div class="toc-return">
  <a href="#g38toc">↑ 回本节目录</a>
  <a href="#g38">㊳ 分类修正与采纳</a>
  <a href="#g37">㊲ 欠账分类</a>
  <button data-back="more">← 返回更多</button>
</div>

<h2 id="g40">㊵ 上一版的数字被自己的扩容推翻了：100 票 / 15.98 万根日线复查</h2>
<div class="flow-toc" id="g40toc" aria-label="扩容复查固定目录">
  <a href="#g40s0">第 0 步 为什么要复查</a>
  <a href="#g40s1">第 1 步 哪些活了</a>
  <a href="#g40s2">第 2 步 哪些死了</a>
  <a href="#g40s3">第 3 步 持有期被改了</a>
  <a href="#g40s4">第 4 步 现在卡上多了什么</a>
  <a href="#g40s5">第 5 步 这套结论的边界</a>
</div>

<div id="g40s0" class="flow-h">第 0 步 为什么要复查（上一版哪里心虚）</div>
<p>㊴ 的四档来自 30 票 / 60 段 / <b>4.80 万根</b>日线，其中<b>无量档只有 19 个点、巨量档只有 7 个点</b>。
19 和 7 这种样本，换个市场、换批股票就可能全变。所以这一版不改结论，先把样本放大到
<b>100 票 × 2 段 = 200 段 / 15.98 万根日线 / 656 个第一类买卖点</b>（一买 299 / 一卖 357），再问一遍：
㊴ 那四条还站得住吗？</p>
<p>用的是同一套判据：<b>Wilson 95% 置信区间</b>。新样本落在旧区间内、且方向相同 → 判「复现」；
同向但区间不重叠 → 判「幅度写错了」；反向 → 判「伪结论，必须改文案」。</p>

<div id="g40s1" class="flow-h">第 1 步 哪些活了（三档复现）</div>
<p>一买 20 根持有：</p>
<p>· <b>无量 &lt;0.8</b>：㊴ 写 83%（n=19） → 扩容 <b>81.4%（n=70）</b>，区间重叠 → <b>复现</b><br>
· <b>温和 1.2–2</b>：㊴ 写 75%（n=42） → 扩容 <b>77.4%（n=93）</b> → <b>复现</b><br>
· <b>巨量 ≥2</b>：㊴ 写 100%（n=7） → 扩容 <b>95.0%（n=20）</b> → <b>复现</b>（100% 是 7 个点的运气）</p>
<p>还有一条更强的：<b>㊴ 说的「平量档是四档最低」仍然成立</b>——扩容后四档排序是
平量 69.5% &lt; 温和 77.4% &lt; 无量 81.4% &lt; 巨量 95.0%，平量还是垫底，四个板块（沪 / 深 / 创业 / 科创）
分别单独看也是同向。</p>

<div id="g40s2" class="flow-h">第 2 步 哪些死了（一条被打回，一条被上修）</div>
<p><b>① 平量档写 55%，低估了 14.5 个百分点。</b>扩容后是 <b>69.5%（n=95）</b>。55% 和 70% 是两个完全不同的决策：
55% 会让人觉得「这档别做」，70% 只说明「它是四档里最低，但整体仍偏正」。所以卡片文案从
「全部档里最差，要么等放量确认」改成<b>「四档里最低的一档，但不是不能做」</b>，并把「从 55% 上修」写在括号里留痕。</p>
<p><b>② 一卖侧「平量最差」被推翻。</b>㊴ 写一卖 平量 76% / 温和 74% / 无量 86% / 巨量 100%；
扩容后一卖是 <b>温和 74.5% &lt; 无量 79.2% &lt; 平量 83.1% &lt; 巨量 90.2%</b>——
<b>平量（n=118）反而不是最差，温和才是</b>。所以一卖侧不再做档位排序，只保留
「<b>巨量偏强（90%）、温和偏弱（75%）</b>」这个方向暗示，并在卡上明说「排序不成立，不当强弱依据」。</p>

<div id="g40s3" class="flow-h">第 3 步 持有期被改了（这一条最影响操作）</div>
<p>㊴ 给的建议持有期是 无量 10 根 / 平量 5 根 / 温和 20 根 / 巨量 20 根。扩容后按 5 / 10 / 20 / 40 / 60 根重算：</p>
<p>· 一买 <b>无量</b>（n=61）：5 根 <b>97% / +6.5%</b>、10 根 93 / +7.3、20 根 81 / +9.1、40 根 67 / +7.4 → <b>兑现点在 5 根</b><br>
· 一买 <b>平量</b>（n=74）：5 根 89 / +4.6、20 根 70 / +6.4、<b>60 根 57 / +4.4</b> → <b>5 根走，长期是坟场</b><br>
· 一买 <b>温和</b>（n=76）：10 根 93 / +9.7、20 根 82 / +11.0、60 根 64 / +11.7 → <b>10 根兑现、40 根拿主升</b><br>
· 一买 <b>巨量</b>（n=18）：10 根 94 / +9.6、<b>20 根 94 / +11.8</b>、40 根 78 / +8.7 → <b>20 根是甜点</b></p>
<p>读法：<b>短持有期的命中率天然更高</b>（5 天内反弹很正常），所以不能只看命中；把「兑现点」和「目标持有」分开写，
才有意义。卡片现在是两个数字：<b>「N 根内兑现」+「建议持有 M 根」</b>。</p>

<div id="g40s4" class="flow-h">第 4 步 现在卡上多了什么</div>
<p>「背驰量能」这一行现在是：<b>档位 + 量比 + 同档样本 n + N 根内兑现 + 建议持有 M 根</b>。
其中 <b>n &lt; 30 会标「薄样本」</b>——这是这一版加的自检：n 小的档位（比如初期巨量档只有 7 个点）
不应该和 n=95 的档位用同一种语气说话。</p>
<p>真例：平安银行 2024-09-12 的一买量比 0.5561 → 无量档，卡片显示「同档样本 n=70 · 5 根内兑现 · 建议持有 10 根」。<br>
另一个：2024-08-15 的一买量比 1.0009 → 平量档，显示「n=95 · 5 根内兑现 · 建议持有 5 根」，提示是
「四档里最低的一档，但不是不能做」。</p>

<div id="g40s5" class="flow-h">第 5 步 这套结论的边界</div>
<p>① 全部是<b>日线</b>口径，分钟级仍未验证（下一轮要做）；② 一卖侧只有方向暗示、没有排序，
别当成「卖点强弱表」用；③ 四档阈值（0.8 / 1.2 / 2.0）仍是本引擎设定，原文没给；④ 量能只回答
「值多少、拿多久」，<b>不改一买成不成立</b>；⑤ 扩容只加样本、没改判据——如果哪天换了判据，
这一版的数字也要重算，不能直接沿用。</p>

<div class="toc-return">
  <a href="#g40toc">↑ 回本节目录</a>
  <a href="#g39">㊴ 量能四档</a>
  <a href="#g38">㊳ 分类修正与采纳</a>
  <button data-back="more">← 返回更多</button>
</div>

<h2 id="g41">㊶ 同一套量能档，日线和 30 分钟是两回事</h2>
<div class="flow-toc" id="g41toc" aria-label="级别分流固定目录">
  <a href="#g41s0">第 0 步 为什么必须分开</a>
  <a href="#g41s1">第 1 步 分钟级实测数字</a>
  <a href="#g41s2">第 2 步 哪条结论反了</a>
  <a href="#g41s3">第 3 步 分钟级持有期</a>
  <a href="#g41s4">第 4 步 卡上怎么分</a>
  <a href="#g41s5">第 5 步 边界</a>
</div>

<div id="g41s0" class="flow-h">第 0 步 为什么必须分开（单位就不同）</div>
<p>㊴ 和 ㊵ 的数字全是<b>日线</b>：20 根 = 20 个交易日。换到 30 分钟级别，<b>20 根 = 10 小时 ≈ 2.5 个交易日</b>。
同一句「20 根命中 70%」，在日线上是「一个月」，在 30 分钟上是「两天半」——这不是同一个结论，必须分开测。</p>
<p>本轮把同一批 100 只票的 30 分钟 K 线（每只 800 根 ≈ 100 个交易日）跑了一遍引擎，
得到 <b>313 个第一类买卖点</b>（一买 214 / 一卖 99），按同一套四档统计。</p>

<div id="g41s1" class="flow-h">第 1 步 分钟级实测数字（一买，20 根 = 2.5 个交易日）</div>
<p>· <b>无量 &lt;0.8</b>（n=64）：命中 <b>67.2%</b>、平均 +1.6%<br>
· <b>平量 0.8–1.2</b>（n=47）：命中 <b>72.3%</b>、平均 +4.6%<br>
· <b>温和 1.2–2</b>（n=65）：命中 <b>80.0%</b>、平均 +3.9%<br>
· <b>巨量 ≥2</b>（n=38）：命中 <b>84.2%</b>、平均 +2.5%</p>
<p>一卖（20 根）：无量 85.2%（n=27）、平量 90.0%（n=20）、温和 78.1%（n=32）、巨量 80.0%（n=20）。</p>

<div id="g41s2" class="flow-h">第 2 步 哪条结论反了（这是本轮最重要的发现）</div>
<p><b>① 日线的「平量最差」在分钟级不成立。</b>日线里平量是四档最低（69.5%），30 分钟里平量 72.3% 排第二，
最低的是<b>无量 67.2%</b>。所以分钟级卡片不能再写「平量是洼地」。</p>
<p><b>② 日线的「巨量最强」在短持有期反了。</b>30 分钟 5 根（0.6 个交易日）时，各档命中是
无量 96.9%、平量 95.7%、温和 87.7%、<b>巨量只有 68.4%</b>——巨量在几小时内追进去反而最差；
要到 20 根（2.5 天）巨量才回到 84.2%。日线巨量在 5 根是 94%。</p>
<p><b>③ 唯一跨级别稳定的</b>是「温和档偏稳、不垫底」，以及「所有档在超短持有期命中率都虚高」
（5 根普遍 ≥88%，那只是「几小时内容易反弹」，不是结构胜率）。</p>

<div id="g41s3" class="flow-h">第 3 步 分钟级持有期（按 30 分钟根算）</div>
<p>· 无量：5 根 97%/+2.1、10 根 92/+2.4、20 根 67/+1.6、40 根 72/+3.3 → <b>只做超短，10 根以内</b><br>
· 平量：5 根 96/+2.5、10 根 96/+4.1、20 根 72/+4.5、<b>40 根 85/+5.6</b> → <b>40 根是甜点（和日线正相反）</b><br>
· 温和：5 根 88/+2.2、20 根 80/+3.9、40 根 75/+3.6 → <b>20 根内见结果</b><br>
· 巨量：5 根 68/+1.3、10 根 87/+2.4、<b>20 根 84/+2.5</b> → <b>要等，别追第一根</b></p>

<div id="g41s4" class="flow-h">第 4 步 卡上怎么分（用户能看见的差别）</div>
<p>「背驰量能」这一行现在多了 <b>口径</b> 字段：日线显示「口径 日线 × 1 根」，30 分钟显示
「口径 30分钟 × 1 根」；同档样本 n、兑现点、建议持有都跟着级别走，数字不是同一套。</p>
<p>真例：同一只票在日线上「平量 · 5 根内兑现 · 建议持有 5 根（60 根是坟场）」；
在 30 分钟上「平量 · 10 根内兑现 · 建议持有 40 根（40 根 85%/+5.6%）」——<b>同一个档位，持有期推荐完全相反</b>。
这就是为什么卡上必须把级别写在数字旁边。</p>

<div id="g41s5" class="flow-h">第 5 步 边界（别当成已知）</div>
<p>① 30 分钟只取到 800 根（约 100 个交易日），样本窗口短，结论强度弱于日线；
② 60 分钟已在 <b>㊷</b> 单独测过（另立一套数字，与 30 分钟也不同）；<b>15 分钟 / 5 分钟仍没有测</b>，
卡上会显式标「未实测，沿用 30 分钟」，不冒充实测；
③ 四档阈值（0.8 / 1.2 / 2.0）仍是同一套，但阈值本身没有按级别优化过；
④ 分钟级只影响「值多少、拿多久」，不改一买成不成立（与 ㊴ 同一条边界）。</p>

<div class="toc-return">
  <a href="#g41toc">↑ 回本节目录</a>
  <a href="#g42">㊷ 60 分钟这一级</a>
  <a href="#g40">㊵ 扩容反证</a>
  <a href="#g39">㊴ 量能四档</a>
  <button data-back="more">← 返回更多</button>
</div>

<h2 id="g42">㊷ 60 分钟这一级：日线的「平量洼地」没有回来，回来的是「无量」</h2>
<div class="flow-toc" id="g42toc" aria-label="60分钟级别固定目录">
  <a href="#g42s0">第 0 步 为什么补这一级</a>
  <a href="#g42s1">第 1 步 三级同表</a>
  <a href="#g42s2">第 2 步 哪条回归、哪条没回归</a>
  <a href="#g42s3">第 3 步 60 分钟持有期</a>
  <a href="#g42s4">第 4 步 卡上三级怎么分</a>
  <a href="#g42s5">第 5 步 边界</a>
</div>

<div id="g42s0" class="flow-h">第 0 步 为什么补这一级（㊶ 留的唯一缺口）</div>
<p>㊶ 把 30 分钟测出来之后，第 5 步写着「60 / 15 / 5 分钟没有测」。这一轮补的是 <b>60 分钟</b>：
它的 <b>20 根 = 5 个交易日</b>，正好夹在日线（20 个交易日）和 30 分钟（2.5 个交易日）中间，
是判断「级别越高是否越像日线」的唯一一块拼图。</p>
<p>取数：同一批 100 只票的 60 分钟 K 线，每只 800 根，合计 <b>80,000 根 ≈ 200 个交易日</b>
（窗口是 30 分钟的两倍），跑出 <b>213 个第一类买卖点</b>（一买 160 / 一卖 53）。</p>

<div id="g42s1" class="flow-h">第 1 步 三级同表（一买 20 根，命中率）</div>
<p>· <b>无量 &lt;0.8</b>：日线 81.4%（n=70）→ <b>60 分钟 82.6%（n=46）</b> → 30 分钟 67.2%（n=64）<br>
· <b>平量 0.8–1.2</b>：日线 69.5%（n=95）→ <b>60 分钟 84.6%（n=39）</b> → 30 分钟 72.3%（n=47）<br>
· <b>温和 1.2–2</b>：日线 77.4%（n=93）→ <b>60 分钟 78.2%（n=55）</b> → 30 分钟 80.0%（n=65）<br>
· <b>巨量 ≥2</b>：日线 95.0%（n=20）→ <b>60 分钟 95.0%（n=20）</b> → 30 分钟 84.2%（n=38）</p>

<div id="g42s2" class="flow-h">第 2 步 哪条回归、哪条没回归（这是本轮最重要的发现）</div>
<p><b>① 「平量洼地」没有回归，它是日线独有现象。</b>上一版的预期是「级别越接近日线，平量洼地越会回来」，
数据把预期否掉了：60 分钟平量 <b>84.6%</b>，在四档里排第二高；60 分钟最低的是<b>温和 78.2%</b>。
所以「平量最差」这句话只能在日线语境里说，日线 69.5% 的洼地在 30 分钟、60 分钟都不复现。</p>
<p><b>② 真正回归的是「无量」。</b>日线 81.4% → 60 分钟 <b>82.6%</b>（几乎一致）→ 30 分钟 67.2%（掉队）。
也就是说「无量在日线是稳档、在 30 分钟是洼地」这件事，分界线就在 60 分钟：
<b>60 分钟及以上跟日线走，30 分钟及以下另算</b>。</p>
<p><b>③ 「巨量最强」在 20 根尺度三级都成立</b>（95.0 / 95.0 / 84.2），这是三个级别里唯一完全一致的一条。
但「巨量别追第一根」是<b>分钟级共性</b>：60 分钟 5 根只有 75.0%（四档最低）、30 分钟 5 根 68.4%（四档最低），
而日线 5 根巨量是 94%（四档最高）——同一档位在短持有期上完全反向。</p>
<p><b>④ 排序相关性只有中等。</b>日线 vs 60 分钟、60 分钟 vs 30 分钟的档位排序 Spearman 都是 <b>0.4</b>，
不足以用一套排序通吃三个级别，所以引擎里必须是三张表，而不是一张表加个缩放系数。</p>

<div id="g42s3" class="flow-h">第 3 步 60 分钟持有期（按 60 分钟根算，20 根 = 5 个交易日）</div>
<p>· 无量：5 根 89%/+3.1、<b>10 根 91%/+3.3</b>、20 根 83/+3.0、40 根 76/+3.9、60 根 63/+3.2 → <b>10 根出手，60 根必须走</b><br>
· 平量：<b>5 根 97%/+3.7</b>、10 根 95/+5.0、20 根 85/+4.9、40 根 79/+6.5、60 根 79/+6.4 → <b>10 根最稳，要幅度去 40 根</b><br>
· 温和：<b>5 根 91%/+2.9</b>、10 根 84、20 根 78、40 根 76、60 根 71 → <b>越拿越差，5 根内走</b><br>
· 巨量：5 根 75%(最差)、10 根 85、<b>20 根 95%/+4.6</b>、40 根 70、60 根 75 → <b>等 20 根，别追第一根</b></p>
<p>又一条和日线相反的地方：<b>日线平量在 60 根是「坟场」，60 分钟平量 60 根是 79.5%/+6.4（幅度四档最好）</b>。
同一个档位、同一句「拿多久」，在两个级别上是相反的答案。</p>

<div id="g42s4" class="flow-h">第 4 步 卡上三级怎么分（用户能看见的差别）</div>
<p>「背驰量能」这一行的口径字段现在有三种写法：<b>日线 × 1 根</b>（数字来自 654 扩容）、
<b>60分钟 × 1 根</b>（数字来自本轮 657 实测）、<b>30分钟 × 1 根</b>（数字来自 655）；
15 / 5 分钟写 <b>「15分钟 × 1 根（未实测，沿用30分钟）」</b>，来源行同时写「未实测，只作量比参考」——
宁可标未验证，也不把 30 分钟的数字冒充成 15 分钟的实测。</p>
<p>真例：同一档「温和」，在 60 分钟上是「20 根 78.2%（n=55）· 建议持有 5 根」，
在日线上是「20 根 77.4%（n=93）· 建议持有 20 根」——<b>命中率几乎一样，持有期差 4 倍</b>。
这就是为什么口径必须写在数字旁边，而不是藏在文档里。</p>

<div id="g42s5" class="flow-h">第 5 步 边界（别当成已知）</div>
<p>① 60 分钟窗口 800 根 / 约 200 个交易日，是三级分钟里最长的，但仍短于日线，结论强度介于两者之间；
② 一卖侧 n=7–19，极薄，只能当量比参考，不能当强弱依据；
③ <b>15 分钟 / 5 分钟仍未测</b>，卡上已显式标「未实测」，不可外推；
④ 三级的同档样本 n 各不相同（46/39/55/20 vs 64/47/65/38 vs 70/95/93/20），数字不可互推；
⑤ 阈值仍是 0.8 / 1.2 / 2.0，没有按级别重调；本轮只回答「同一套阈值下各级别的差别」。</p>

<div class="toc-return">
  <a href="#g42toc">↑ 回本节目录</a>
  <a href="#g41">㊶ 30 分钟分流</a>
  <a href="#g40">㊵ 扩容反证</a>
  <a href="#g39">㊴ 量能四档</a>
  <button data-back="more">← 返回更多</button>
</div>

<h2 id="g43">㊸ 15 / 5 分钟实测完：发现「点数不等于独立样本」，于是回头把前三级也验了一遍</h2>
<div class="flow-toc" id="g43toc" aria-label="五级量能档与可靠度固定目录">
  <a href="#g43s0">第 0 步 这一轮真正改了什么</a>
  <a href="#g43s1">第 1 步 15 / 5 分钟实测数据</a>
  <a href="#g43s2">第 2 步 点数不等于独立样本</a>
  <a href="#g43s3">第 3 步 5000 次抽样的排序分布</a>
  <a href="#g43s4">第 4 步 卡面现在怎么写</a>
  <a href="#g43s5">第 5 步 边界与没做的</a>
</div>

<div id="g43s0" class="flow-h">第 0 步 这一轮真正改了什么（不是「再加两个数字」）</div>
<p>㊷ 第 5 步还留着「15 分钟 / 5 分钟仍未测」。这一轮把这两级测了，但产出的价值不在「又多了两张表」，而在三件事：</p>
<p>① 实测之后发现 <b>15 / 5 分钟不该落数字表</b>——它们的四档命中率挤在一起，最低档在抽样里乱跑；
② 顺手发现了一个更基础的问题：<b>我们一直把「点数」当样本量读，其实真正的样本量是「票数」</b>；
③ 于是拿同一把尺子回头验了 654 日线、657 60 分钟、655 30 分钟的老结论，<b>其中 60 分钟那句「最低是温和」被打上了 70% 的可靠度标签，30 分钟的「巨量最强」被降级成「并列偏强」</b>。</p>
<p>换句话说：这一轮让软件<b>少说了几句没把握的话</b>，而不是多说了两句。</p>

<div id="g43s1" class="flow-h">第 1 步 15 / 5 分钟实测数据（真行情，100 只票）</div>
<p>· <b>15 分钟</b>：每只 800 根（每日 16 根，800 根 ≈ <b>50 个交易日</b>），合计 80,000 根，跑出 <b>208 个第一类买卖点</b>（一买 133 / 一卖 75）。<br>
· <b>5 分钟</b>：每只 800 根（每日 48 根，800 根 ≈ <b>17 个交易日</b>），合计 80,000 根，跑出 <b>126 个点</b>（一买 67 / 一卖 59）。<br>
· 窗口硬上限：<span class="hl">n=800 是上限，n≥1200 会退化成 320 根</span>——所以 5 分钟<b>最多只能看 17 个交易日</b>，这是接口给的，不是我们偷懒。</p>
<p>一买 20 根（15 分钟 = 1.25 个交易日 / 5 分钟 = 0.42 个交易日）：<br>
· 15 分钟：无量 82.2%(n=45)、平量 79.4%(n=34)、温和 81.2%(n=32)、巨量 86.4%(n=22)<br>
· 5 分钟：无量 92.9%(n=14)、平量 100%(n=17)、温和 78.3%(n=23)、巨量 92.3%(n=13)</p>
<p>看到这里容易得出「15 分钟跟日线同序（平量最低、巨量最强）」——<b>先别下这个结论</b>，下一步会把它拆掉。</p>

<div id="g43s2" class="flow-h">第 2 步 点数不等于独立样本（本轮最该记住的一条）</div>
<p>15 分钟的 133 个一买点，<b>只来自 25 只票</b>：一票平均 5.3 个点，最多的 sz600188 一只票贡献 13 个点。
同一只票相邻的点<b>共享大段 K 线</b>，它们不是 133 次独立试验，而是「25 只票各表态几次」。
所以「n=133」只能当<b>回测条数</b>读，不能当<b>置信度</b>读。</p>
<p>把这把尺子套回老结论，各级别的独立样本上限是：<br>
· 日线 278 点 / <b>52 票</b>（一票 5.3 点，最多 16 点）<br>
· 60 分钟 160 点 / <b>39 票</b><br>
· 30 分钟 214 点 / <b>41 票</b><br>
· 15 分钟 133 点 / <b>25 票</b><br>
· 5 分钟 67 点 / <b>15 票</b></p>
<p>还查出一个更细的差别：<b>点级口径和票级口径排出来的顺序不一样</b>。
日线点级是「平量 69.5 &lt; 温和 77.4 &lt; 无量 81.4」，换成票级（先算每票命中率再对票等权）就变成「平量 71.0 &lt; 无量 82.7 &lt; 温和 82.9」——
温和从第三挪到第二。60 分钟同理：点级「温和 &lt; 无量 &lt; 平量」，票级「温和 &lt; 平量 &lt; 无量」。
<b>只有 30 分钟两级口径完全一致。</b></p>

<div id="g43s3" class="flow-h">第 3 步 5000 次抽样的排序分布（这才是可靠度）</div>
<p>做法：每个级别随机抽 60% 的票重算四档 20 根命中率，重复 <b>5000 次</b>，看「哪一档成为最低档」出现多频繁。
基准是 25%（四档平均分）。</p>
<p>· <b>日线</b>：平量 lowest <b>95.5%</b> / 温和 3.7% / 无量 0.7% / 巨量 0% → 巨量最强 <b>99.4%</b>（<span class="hl">这是唯一可以当定论说的一条</span>）<br>
· <b>60 分钟</b>：温和 70.3% / 无量 18.4% / 平量 11.3% / 巨量 0% → 巨量最强 93.0%<br>
· <b>30 分钟</b>：无量 74.0% / 平量 25.9% / 温和 0.1% / 巨量 0% → 巨量最强只有 77.5%<br>
· <b>15 分钟</b>：平量 43.2% / 无量 25.5% / 温和 23.8% / 巨量 7.5% → <b>接近随机，不能落表</b><br>
· <b>5 分钟</b>：温和 89.6% / 巨量 7.7% / 无量 2.7% / 平量 0% → 数字虽稳，但只有 15 只独立票</p>
<p>还有一条专门的检验：「巨量比其余最高者高出 &gt;10pp」的概率 =
日线 <b>68.6%</b> / 60 分钟 <b>40.4%</b> / 30 分钟 <b>13.7%</b> / 15 分钟 8.3% / 5 分钟 0%。
意思是：<b>30 分钟起，「巨量最优」只能算跟温和并列，不能再写成显著最强</b>。</p>
<p>举一个能看出差别的例子：同一档「温和」，在 15 分钟这一级，它成为最低档的概率只有 <b>23.8%</b>，
比随机基准 25% 还低；而在日线这一级，「平量」成为最低档的概率是 <b>95.5%</b>。
前者是噪声，后者才是规律——这就是为什么卡上只有日线那一条给了「可靠度 95.5%」。</p>
<p>5 分钟为什么还是不给百分比：它的「温和最差」在抽样里 89.6% 出现，<b>不是偶然</b>；
但支持它的全部证据是 15 只票、17 个交易日、20 根只有约 100 分钟的日内波动。
<b>统计上稳 ≠ 证据够用</b>，所以 5 分钟只给量比，不给结论。</p>

<div id="g43s4" class="flow-h">第 4 步 卡面现在怎么写（用户能看见的差别）</div>
<p><b>四级以上的写法</b>：在「建议持有 N 根」下面多一行紫色小字「<b>可靠度 95.5%：5000 次抽 60% 票池，95.5% 都是平量最低</b>」。
真例（sz002001 日线，一买候选 26）：<br>
<span class="hl">背驰量能：平量（量比 0.8265）· 口径 日线 × 1 根 · 同档 n=118 · 10 根内兑现 · 建议持有 10 根<br>
可靠度 95.5%：5000 次抽 60% 票池，95.5% 都是平量最低</span></p>
<p><b>60 分钟的写法</b>：温和档会写「<b>可靠度 70.3%：5000 次抽样里 70.3% 是温和最低，另 29.7% 换成无量或平量——偏低但不硬</b>」。
不再是「唯一的最低档」这种硬话。</p>
<p><b>30 分钟的写法</b>：巨量档写「可靠度 77.5%」，并且正文改成「与温和只差 4pp，只算并列偏强」。</p>
<p><b>15 / 5 分钟的写法（重点）</b>：这两级<b>不显示「同档 n」、不显示「建议持有 N 根」</b>，
口径字段直接写「<b>15分钟 × 1 根（实测无区分力）</b>」，并多一行紫字
「<b>实测结论：这一级四档分不开，只给量比，不给命中率</b>」，提示语是
「15 分钟这一档实测没有区分力，别拿它当出手理由；要看结构请切到 30 分钟或日线」。</p>

<div id="g43s4b" class="flow-h">第 4 步补 一卖侧也一起看了</div>
<p>15 分钟一卖（n=15/13/23/24）：无量 100%、平量 92.3%、温和 78.3%、巨量 75.0%——<b>与一买完全反向</b>，
和日线「一卖侧排序不成立」是同一件事的两个表现，样本更薄，不当依据。
5 分钟一卖（n=16/16/13/14）：无量 87.5、平量 68.8、温和 92.3、巨量 85.7，同样不落表。</p>

<div id="g43s5" class="flow-h">第 5 步 边界与没做的</div>
<p>① 15 分钟 25 只独立票、5 分钟 15 只独立票，都偏薄；5 分钟窗口只有 17 个交易日，无法延长（接口硬上限），
「样本会随上市公司家数增加而变厚」这件事在 5 分钟上基本不成立；<br>
② 四档阈值 0.8 / 1.2 / 2.0 在本轮<b>没有</b>按级别重调——本轮只回答「同一套阈值下各级别的差别」；
<b>659 已经把这件事做完了</b>：按 0.1 宽细带重新体检后，日线的巨量线从 2.0 降到 1.5（详见 <a href="#g44">㊹</a>）；<br>
③ 一卖侧各级别 n=7–61，全部偏薄，只当量比参考；<br>
④ 「点数 ≠ 独立样本」这条只用来给结论打可靠度标签，<b>没有改回测口径本身</b>（点数仍用于命中率计算）；<br>
⑤ 15 / 5 分钟「不落表」是<b>当前的结论</b>，不是永久结论：换成更长的分钟窗口（如 15 分钟取 200 个交易日）后应重测。</p>

<div class="toc-return">
  <a href="#g43toc">↑ 回本节目录</a>
  <a href="#g42">㊷ 60 分钟分流</a>
  <a href="#g41">㊶ 30 分钟分流</a>
  <button data-back="more">← 返回更多</button>
</div>

<h2 id="g44">㊹ 四档切点按级别标定：日线真正的水位线是 1.5 倍量，不是 2 倍</h2>
<div class="flow-toc" id="g44toc" aria-label="四档切点标定固定目录">
  <a href="#g44s0">第 0 步 这一轮改的是「尺子」本身</a>
  <a href="#g44s1">第 1 步 0.1 宽细带体检</a>
  <a href="#g44s2">第 2 步 1.5 倍线：四道检验</a>
  <a href="#g44s3">第 3 步 为什么分钟级不跟着降</a>
  <a href="#g44s4">第 4 步 卡面改了什么 · 顺手修一个串口径</a>
  <a href="#g44s5">第 5 步 边界与没做的</a>
</div>

<div id="g44s0" class="flow-h">第 0 步 这一轮改的是「尺子」本身，不是又加一张表</div>
<p>㊸ 的边界里留了一句话：「四档阈值 0.8 / 1.2 / 2.0 没有按级别重调」。这一轮就是去补它，
但结论和预想的都不一样——<b>问题不在「该不该给每个级别配一套尺子」，而在于这把尺子本身的第三条线（2.0）画错了位置。</b></p>
<p>怎么发现的：想把日线的巨量线从 2.0 往下挪一挪看能不能多收样本，一算就发现
「量比 ≥1.2 的命中率」从 <b>81%（n=113）跳到 95%（n=61）</b>。一个区间里命中率自己跳了 14 个百分点，
说明这个区间内部<b>不是同一批东西</b>——现行四档把两段不同性质的样本（1.2~1.5 和 1.5~2.0）硬塞进了同一个「温和」档，
算出来的 77.4% 是两段的平均，既不能代表上面那段，也不能代表下面那段。</p>
<p>所以这一轮的实质是：<b>先把尺子的刻度重新量一遍，再决定要不要给不同级别配不同的尺子。</b></p>

<div id="g44s1" class="flow-h">第 1 步 0.1 宽细带体检：命中率在 1.5 处断层</div>
<p>做法：把日线 278 个一买按量比切成 0.1 宽的小带，逐带看「20 根内兑现」的比例。真实数据（100 票 / 200 段 / 15.98 万根日线，重采后与 654 的老数字逐档对齐，无量 81.4%(n=70)、平量 69.5%(n=95) 完全复现）：</p>
<table><thead><tr><th>量比带</th><th>0.8</th><th>0.9</th><th>1.0</th><th>1.1</th><th>1.2</th><th>1.3</th><th>1.5</th><th>1.6</th><th>1.7</th><th>1.8</th></tr></thead>
<tbody><tr><td>命中</td><td>73%</td><td>68%</td><td>67%</td><td>71%</td><td>73%</td><td>60%</td><td><b>92%</b></td><td><b>100%</b></td><td>88%</td><td><b>100%</b></td></tr>
<tr><td>n</td><td>26</td><td>31</td><td>24</td><td>14</td><td>30</td><td>15</td><td>12</td><td>9</td><td>8</td><td>8</td></tr></tbody></table>
<p>两段合起来看：</p>
<table><thead><tr><th>分段</th><th>n</th><th>20 根命中</th><th>读法</th></tr></thead>
<tbody>
<tr><td>平量 0.8~1.2</td><td>95</td><td>69.5%</td><td>偏低</td></tr>
<tr><td><b>洼地 1.2~1.5</b></td><td><b>52</b></td><td><b>63.5%</b></td><td>比平量还低，是全表最差</td></tr>
<tr><td>原「温和」1.5~2.0</td><td>41</td><td><b>95.1%</b></td><td>和巨量一样好</td></tr>
</tbody></table>
<p>于是旧「温和 77.4%(n=93)」被拆穿了：它是 <b>63.5% 与 95.1% 的平均</b>。
一个档里同时装着「最差的一段」和「最好的一段」，卡片上怎么说都是错的。</p>

<div id="g44s2" class="flow-h">第 2 步 1.5 倍线：四道检验，一道比一道严</div>
<p>① <b>单切点扫描</b>：日线最优 t=1.52，低量区 71.7%(n=219) vs 高量区 96.6%(n=59)，差 24.9pp。
再按「命中率不低于最优值 −1pp 的最小 c」标定，得 c=1.55（n=57、96.5%）。<br>
② <b>5000 次抽 60% 票池</b>：c* 中位 <b>1.55</b>，25%~75% 区间 <b>1.50~1.55</b>，落在 1.4~1.7 的比例 <b>99.7%</b>——切点位置几乎不随样本变。<br>
③ <b>直接问「1.5 两边差多少」</b>：一买 ≥1.5 是 95.1%(n=61)、&lt;1.5 是 68%，差 &gt;0 的比例 <b>100.0%</b>，中位 <b>+23.2pp</b>（25%~75% +20.9~+25.5）。<br>
④ <b>分板块与分段（用来打自己）</b>：沪主板 洼地 64% vs 平量 80%（成立）、深主板 55% vs 67%（成立）、创业板 85% vs 67%（<b>不成立</b>，n=13 太薄）；
熊市段 61.9% vs 69.9%（成立）、近期段 70.0% vs 68.2%（<b>不成立</b>，n=10 太薄）。票级奇偶分半：A 半 64% vs 68%、B 半 63% vs 71%，两半都成立。</p>
<p><b>所以能挂牌的是「≥1.5 倍量是一道真分水岭」（证据 100% 复现），而不是「1.2~1.5 是全市场最差档」（板块与分段都有一半不成立）。</b>
这两个断言的强度不一样，卡片文案必须跟着分开写。</p>
<p>重切的净效果（一买 20 根）：巨量档 n 从 <b>20 扩到 61</b>、命中 95.0% → <b>95.1%</b>；四档极差 25.5 → <b>31.6pp</b>。
样本变成原来三倍而命中不掉，这是这一轮唯一能算作「精度提升」的地方。</p>

<div id="g44s3" class="flow-h">第 3 步 为什么分钟级不跟着降到 1.5</div>
<p>同一套「只动第三条线」的方法跑分钟级，答案是否定的：</p>
<table><thead><tr><th>级别</th><th>c=1.5 时巨量档</th><th>c=2.0 时巨量档</th><th>5000 次抽样 c* 中位</th><th>结论</th></tr></thead>
<tbody>
<tr><td>60 分钟</td><td>n=49，82%</td><td>n=28，92.9%</td><td>1.40（区间 1.20~1.55）</td><td>降到 1.5 反而变差，<b>保持 2.0</b></td></tr>
<tr><td>30 分钟</td><td>n=75，84%</td><td>n=38，84.2%</td><td>1.50（区间 1.45~1.60）</td><td>曲线从 1.2 到 2.2 全在 80~84% 平着走，2.0 恰好最好</td></tr>
</tbody></table>
<p>机制上说得通：<b>日线的 1.2~1.5 是「放了量但不够」，而分钟级的量能本来就噪声大</b>，1.5 这条线在分钟级切不出断层。
所以最终形态是「<b>分级尺子</b>」：日线 0.8 / 1.2 / <b>1.5</b>，60 / 30 / 15 / 5 分钟仍是 0.8 / 1.2 / 2.0。
代码里就一行 <code>const _c3 = _isMin ? 2.0 : 1.5;</code>——不是给每个级别各配一套，而是「只有日线那一级有断层」。</p>

<div id="g44s4" class="flow-h">第 4 步 卡面改了什么 · 顺手修一个串口径的错</div>
<p>① 日线「温和」档的数字从 77.4%(n=93) 换成 <b>63.5%(n=52)</b>，文案改为「1.2~1.5 是日线的洼地：5/10 根还有 90%，20 根直接掉到 63%，四档里衰减最快」，
持有建议从 20 根缩到 <b>5 根</b>——因为它 20 根后崩得最快。<br>
② 日线「巨量」档 n 从 20 换成 <b>61</b>，文案写成「n=61；659 把线从 2.0 降到 1.5，样本从 20 扩到 61，命中仍是 95%」。<br>
③ 日线「平量」档不再自称「四档最低」，改成「四档里偏低但不是唯一最弱——5000 次抽样 68.6% 它最低、30.2% 换成 1.2~1.5 那档」。<br>
④ <b>顺手修的错</b>：以前一卖点也会显示「可靠度 68.6%」/「可靠度 98.8%」，那是<b>一买口径</b>的抽样概率，一卖借用就是串口径。
一卖侧日线四档是 79.2 / 83.1 / 77.0 / 80.6（极差 6.1pp），本来就没有区分力。现在一卖只显示一行灰字：
「一卖侧不按量能分强弱：日线四档 77~83%、极差 6.1pp（买侧 31.6pp），档位只披露、不当依据」。
发现方式很土：拿 sz002001 跑一卖，看到「量比 1.6957 → 巨量 · 可靠度 98.8%」——一卖哪来的 98.8%。</p>

<div id="g44s5" class="flow-h">第 5 步 边界与没做的</div>
<p>① <b>「哪一档最弱」在新切点下反而变模糊了</b>：5000 次抽 60% 票池，平量 68.6% 会最低、温和 30.2% 会最低，两者轮流。
旧口径吹的「平量最弱 95.5%」是 1.2~2.0 混档算出来的假象，本轮作废，卡面不再指定唯一最弱档。<b>这是一次降级，不是升级，得写在这儿。</b><br>
② <b>sep 指标（巨量比其余最高者高出 &gt;10pp 的概率）本轮判定口径有缺陷</b>：全样本巨量 95.1% 比无量 81.4% 高 13.7pp，
但按票重抽时四档会<b>同步上下波动</b>（同票的点共享 K 线），档间差被压缩，抽样中位只剩 3.8pp、&gt;10pp 的概率 0%。
所以这个指标不能拿来判「是不是显著最强」，只能看「成为最高档的频率」（巨量 <b>98.8%</b>）。㊸ 里用它得出的「30 分钟巨量只是并列」也应重新理解。<br>
③ 一卖侧新切点下 n=24/118/74/124、20 根 79/83/77/81，仍全部偏薄，只当量比参考。<br>
④ 0.8 / 1.2 两条线<b>没有动</b>：动它们会把「无量 81.4%」与「平量 69.5%」的语义推翻，而这两档的断层远没有 1.5 那么干净（细带上 0.8~1.2 是 73/68/67/71 的锯齿）。<br>
⑤ 创业板（n=13）与近期段（n=10）都不支持这个洼地——<b>这条结论在大票、老窗口上更成立</b>，小盘与新窗口要等样本变厚再验。</p>

<div class="toc-return">
  <a href="#g44toc">↑ 回本节目录</a>
  <a href="#g43">㊸ 15/5 分钟实测</a>
  <button data-back="more">← 返回更多</button>
</div>

<h2 id="g45">㊺ 洼地能不能「等放量」救回来：能，但它只给你 2 根时间</h2>
<div class="flow-toc" id="g45toc" aria-label="洼地等放量固定目录">
  <a href="#g45s0">第 0 步 这一轮验的是一句安慰话</a>
  <a href="#g45s1">第 1 步 数据怎么来的</a>
  <a href="#g45s2">第 2 步 四个窗口，两个正两个反</a>
  <a href="#g45s3">第 3 步 为什么越晚放量越差</a>
  <a href="#g45s4">第 4 步 卡面改了什么</a>
  <a href="#g45s5">第 5 步 边界与没做的</a>
</div>

<div id="g45s0" class="flow-h">第 0 步 这一轮验的是一句安慰话</div>
<p>㊹ 的结论是「日线 1.2~1.5 倍量是洼地，20 根只有 63.5%」。这种结论最容易长出两句安慰话：
「那就等它放量再做」和「大部分时候都会放量的」。<b>这两句都没被验证过，而它们会直接影响你怎么下手</b>，
所以这一轮把它们拆成可证伪的问题：<br>
　① 点出现之后<b>真的放量</b>的那些，命中率是不是明显更高？<br>
　② 如果是，要等几根才看？等 1 根、2 根、5 根、10 根，结论一样吗？<br>
　③ 这个效应是洼地独有的，还是所有档都有？如果所有档都有，它就只是个「普遍规律」，不该只写在洼地上。</p>

<div id="g45s1" class="flow-h">第 1 步 数据怎么来的：同一批点，加八个字段</div>
<p>票池、两段窗口、点集与 ㊹ <b>完全同源</b>（100 票 × 熊市/近期两段 = 200 段 / 15.98 万根日线 / 299 个一买），
所以可以直接跟 ㊹ 的四档表对照，不存在「换了样本所以数字不一样」的问题。<br>
新增的字段是「点后 k 根内，单根成交量 ÷ 点前 20 根均量」的最大值，k 取 1 / 2 / 5 / 10，记作 vmax1 / vmax2 / vmax5 / vmax10。
阈值仍用 1.5——就是 ㊹ 标定出来的那条水位线，没有为这轮单独凑一个数。<br>
<b>口径上必须分清两类信息</b>：vmax1 / vmax2 是盘中就看得见的，可以当决策依据；
vmax5 / vmax10 是事后才知道的，只能用来自检「当时要是等了会怎样」，<b>拿它当信号就是偷看未来</b>。
第 2 步的结果正好说明这个区分不是形式主义。</p>

<div id="g45s2" class="flow-h">第 2 步 四个窗口，两个正、两个反</div>
<p>只看洼地（1.2~1.5）内部，n=52（有 20 根收益的）：</p>
<table class="flow-tb">
  <tr><th>看的窗口</th><th>放到 ≥1.5 的组</th><th>没放量的组</th><th>差</th></tr>
  <tr><td>点后第 1 根（vmax1）</td><td>90.9%（n=11）</td><td>56.1%（n=41）</td><td>+34.8pp</td></tr>
  <tr><td>点后 2 根（vmax2）</td><td><b>83.3%（n=18）均 +12.8%</b></td><td><b>52.9%（n=34）均 +3.7%</b></td><td><b>+30.4pp</b></td></tr>
  <tr><td>点后 5 根（vmax5）</td><td>59.4%（n=32）</td><td>70.0%（n=20）</td><td>−10.6pp</td></tr>
  <tr><td>点后 10 根（vmax10）</td><td>60.5%（n=38）</td><td>71.4%（n=14）</td><td>−10.9pp</td></tr>
</table>
<p>前两个窗口是漂亮的，后两个<b>直接反过来</b>。这不是噪声——如果「放量」是好事，那 5 根 / 10 根内放过量的组本该更好，
实测却更差。<b>唯一自洽的解释是：有效的是「立刻承接」，不是「迟早会放量」。</b><br>
稳健性也做了：拿 30 只有洼地点的票、5000 次抽 60% 票池重算，vmax2 组减没放量组的差，
中位 <b>+30.0pp</b>（25~75% 为 +22.9 ~ +37.4），差为正的比例 <b>99.9%</b>。不是一两只票撑起来的。<br>
<b>跨档对照（这决定了它该写在哪）</b>：同一个 vmax2≥1.5，
无量档 100%（n=18）vs 75%（n=52）、平量 72.7%（n=22）vs 68.5%（n=73）、巨量 97.4%（n=38）vs 91.3%（n=23）。
也就是说它是<b>所有档都有的普遍因子</b>，但增益差别很大：平量只有 +4.2pp、巨量 +6.1pp，
<b>洼地是 +30.4pp</b>。所以它值得写在洼地上，别写成「所有一买都要等放量」那种大而空的话。</p>

<div id="g45s3" class="flow-h">第 3 步 为什么越晚放量越差：拿一个真实点讲</div>
<p>sh601318 在 2022-10-31 的一类买点，量比 1.2977，落在洼地。点出来之后的前 2 根没有出现 ≥1.5 的单根量比，
它属于「没放量」那 34 个里的一个——按实测，这一组的 20 根兑现率是 52.9%，等于<b>一次抛硬币</b>。<br>
反过来看那 18 个「2 根内就放量」的点：它们的共同点是<b>在背驰之后立刻有资金接</b>，说明背驰是真的、
卖压确实衰竭了。而拖到第 5 根、第 10 根才放量的，前面几根已经在跌或者横着，
这时候的放量更可能是<b>下跌中继里的换手</b>，不是承接——所以它反而不如「一直没放量但也没继续跌」。<br>
这也解释了为什么不能把窗口放宽到「10 根内放过量就算数」：把中继换手算进承接，等于把噪声当信号。</p>

<div id="g45s4" class="flow-h">第 4 步 卡面改了什么：一条可执行的观察规则，不是一句「别做」</div>
<p>① 洼地档的提示从「要么 5 根内兑现，要么等它放到 1.5 倍以上再上」改成只<b>指路</b>：
<b>「别急着做——先看后面 2 根放不放量」</b>，数字全部下放到卡面单独一行绿字
（只在<b>日线 + 一买 + 温和档</b>出现）：
「洼地也能救：点后 2 根内出现单根量比 ≥1.5 → 20 根兑现 83.3%（n=18），没出现只剩 52.9%（n=34）。必须「立刻」，拖到 5/10 根才放量反而更差。」<br>
为什么提示语不写数字：第一版把同一句话说了三遍（提示语一遍、持有提示追加一遍、绿字再一遍），
430px 宽的卡面上像复读；现在<b>提示语只负责"叫你去看"，数字只留在绿字一处</b>——
详细版的对照表、阈值扫描、并档检查全在本节，卡面只给一句能照着做的。<br>
② <b>阈值不能往高抬</b>：把 vmax2 的阈值从 1.2 一路扫到 2.5，两组差是
1.0→+14.7pp、1.2→+18.1pp、1.4→+12.6pp、<b>1.5→+13.0pp</b>、1.6→+10.9pp、1.8→−0.7pp、2.0→−2.2pp、2.5→−14.8pp。
1.8 以上就归零甚至转负，所以这里刻意沿用 1.5，而不去选那个看起来最漂亮的 1.2（那是拟合）。<br>
③ 顺带把 ㊹ 留下的「1.5~2.0 要不要并入 ≥2.0」这个问题答了：两段在 5/10/20/40/60 根上的命中是
[95.3, 90.2, 95.1, 73.0, 76.5] 与 [95.2, 90.5, 95.0, 73.7, 77.8]，<b>五个持有期最大差只有 1.3pp</b>，
说明它们本来就是同一档——「巨量 ≥1.5」这个写法是对的，不需要再拆。</p>

<div id="g45s5" class="flow-h">第 5 步 边界与没做的</div>
<p>① 这条规则<b>只挂在日线一买</b>。60 分钟 / 30 分钟 / 15 / 5 分钟与一卖侧都没有做同口径拆分（样本不够），
挂上去就是拿错口径冒充实测，所以没挂。<br>
② 洼地本体的样本只有 <b>n=52</b>，拆成 18 / 34 两组后更薄。18 个点的 83.3% 与 34 个点的 52.9%，
差距大到 99.9% 的抽样里都为正，但绝对精度还得等下一批样本变厚——<b>别把它当 83% 的保证，当「方向对了」看</b>。<br>
③ 只验了「量能放大」这一种承接证据。价格层面的承接（比如点后 2 根不破背驰低点）没测，
理论上该同源，但这轮没做，不写进结论。<br>
④ 「vmax2 是盘中可见的」有个细节：第 2 根要收盘才算完，盘中只能看当根的量能折算。
所以真实可用的判断时点是<b>第 2 根尾盘</b>，不是点当天。<br>
⑤ 一卖侧仍然没有可用的量能区分（㊹ 的 6.1pp 极差）——本轮没有去救它，下一个问题应该是「一卖该换什么指标」，
而不是继续在量能上找。</p>

<div class="toc-return">
  <a href="#g45toc">↑ 回本节目录</a>
  <a href="#g44">㊹ 四档切点标定</a>
  <button data-back="more">← 返回更多</button>
</div>

<h2 id="g46">㊻ 一卖侧该换什么指标：量比换成「点后 2 根顺势 + 无承接」</h2>
<div class="tip" style="border-left:4px solid #8a6d00;background:#fffaf0;padding:8px 10px;margin:8px 0"><b>本节数字已被 §52 扩样修正</b>：这一节写的是 661 建档时 <b>340 个点</b>的实测（双确认 97.9%（n=48）、只顺势 91.1%（n=123）、无确认 74.7%（n=217））。668 用 <b>2197 个点 / 376 只票</b>重算后，真值是 <b>88.1%（n=335）/ 87.5%（n=566）/ 76.7%（n=1199）</b>，且「双确认」与「只顺势」只差 0.6pp，现已合并为「有确认 87.7%（n=901）」对「无确认 76.7%（n=1199）」，差 <b>11.0pp</b>、越拖越开到 60 根的 11.7pp。看数字请以 <a href="#g52">§52</a> 为准；本节保留原样是留一份「小样本能把命中率抬多高」的记录。</div>
<div class="flow-toc" id="g46toc" aria-label="一卖侧换指标固定目录">
  <a href="#g46s0">第 0 步 一句话：一卖不看量比，看「2 根有没有顺势」</a>
  <a href="#g46s1">第 1 步 为什么非换不可</a>
  <a href="#g46s2">第 2 步 七个候选指标，只留一个半</a>
  <a href="#g46s3">第 3 步 加一层「没承接」，从 91% 到 98%</a>
  <a href="#g46s4">第 4 步 卡面三档与颜色</a>
  <a href="#g46s5">第 5 步 边界与没做的</a>
</div>

<div id="g46s0" class="flow-h">第 0 步 一句话：一卖不看量比，看「2 根有没有顺势」</div>
<p>结论：<b>一卖侧该换的指标是「点后 2 根有没有继续跌」，不是量比。</b>
拿 340 个真实一卖点算，点后第 2 根收盘相对卖点已经跌掉 3% 以上的那 123 个，20 根内继续跌的比例是
<b>91.1%</b>；没跌出来的 217 个只有 <b>74.7%</b>。差 16.4pp，比 659/660 在量比上能榨出的 6.1~10.5pp 大一截。
再加一条「第 2 根收在当日下 15% 位」（说明连一点承接都没有），48 个点里 <b>97.9%</b> 继续跌。</p>
<p>为什么这个方向合理：一卖的原文依据是「趋势背驰后转折」。背驰只是说「推力衰减」，转折有没有真的发生，
<b>点后 2 根的价格就是第一次客观检验</b>——它跌不下去，说明有资金在接，背驰可能只是「还没走完」。
量比测的是「那时的换手大不大」，跟转折成不成立不是一回事，所以它在一卖侧注定弱。</p>

<div id="g46s1" class="flow-h">第 1 步 为什么非换不可</div>
<p>① <b>一卖的基座本来就高</b>：340 个一卖点，点后 20 根下跌的有 <b>80.6%</b>。也就是说「随便标个一卖」已经有八成对，
任何指标最多只能往上抬 19.4pp——这解释了为什么量比在这里只能挤出 6.1pp：不是量比没用，是天花板低。<br>
② <b>量比的方向还可能反</b>：按均值量能分两半，低半 77.2%、高半 84.0%（差 6.8pp）；按阈值 1.4 切是
88.9%（n=72）对 78.4%（n=268），差 10.5pp。方向是「放量更像卖对了」，但样本一薄就漂。<br>
③ <b>换指标的门槛定好了</b>：新指标必须在「组内 n≥40、组外 n≥60」下显著，再过 5000 次抽票检验。
不是为了换个新说法，是为了换出能站住的数字。</p>

<div id="g46s2" class="flow-h">第 2 步 七个候选指标，只留一个半</div>
<p>全部只用「点后 2 根内就能看见」的东西（点前的 mPre10 / dh20 也是当天可见）。逐个扫阈值，取满足样本量的最优：</p>
<table class="flow-tab">
<tr><th>指标</th><th>含义</th><th>最优阈</th><th>组内</th><th>组外</th><th>差</th></tr>
<tr><td>r2</td><td>点后 2 根收益（已乘方向，正=继续跌）</td><td>≥ +3%</td><td><b>91.1%</b>（n=123）</td><td>74.7%（n=217）</td><td><b>+16.4pp</b></td></tr>
<tr><td>wick2</td><td>第 2 根下影线占振幅比（有承接=多头在扛）</td><td>≤ 0.10</td><td>88.9%（n=72）</td><td>78.4%（n=268）</td><td>+10.5pp</td></tr>
<tr><td>vavg2</td><td>点后 2 根均量比（对照，659 的量比）</td><td>≥ 1.4</td><td>88.9%（n=72）</td><td>78.4%（n=268）</td><td>+10.5pp</td></tr>
<tr><td>clv2</td><td>第 2 根收盘位置 (c−l)/(h−l)</td><td>≤ 0.15</td><td>87.0%（n=77）</td><td>78.7%（n=263）</td><td>+8.3pp</td></tr>
<tr><td>mP2</td><td>点后 2 根 MACD 柱和（红为正）</td><td>≥ +0.5</td><td>84.5%（n=148）</td><td>77.6%（n=192）</td><td>+6.9pp</td></tr>
<tr><td>mPre10</td><td>点前 10 根 MACD 柱和</td><td>≥ +2.0</td><td>84.5%（n=103）</td><td>78.9%（n=237）</td><td>+5.6pp</td></tr>
<tr><td>dh20</td><td>点距前 20 根最高价（正=没创新高）</td><td>≥ 5%</td><td>82.6%（n=46）</td><td>80.3%（n=294）</td><td>+2.3pp</td></tr>
</table>
<p>两条要说的：<br>
① <b>r2 是唯一进两位数的单指标</b>，而且样本厚（123/217），不是靠切小样本切出来的。<br>
② <b>MACD 柱两个口径都不行</b>（6.9pp / 5.6pp）。直觉上「背驰时红柱缩短」该有用，实测没用——
因为红柱缩短是<b>背驰的定义</b>本身就包含的，不是额外信息；它区分不了「背驰后真转折」和「背驰后横向磨」。<br>
③ dh20 只有 2.3pp，说明「卖点是不是创新高」几乎不含信息——这一条反直觉，但 46 个 vs 294 个的对比太清楚，认了。</p>

<div id="g46s3" class="flow-h">第 3 步 加一层「没承接」，从 91% 到 98%</div>
<p>把 r2 与另一个指标组合（都用各自最优阈），按组合增益排：</p>
<table class="flow-tab">
<tr><th>组合</th><th>组内命中</th><th>组外</th><th>差</th><th>取舍</th></tr>
<tr><td>r2≥3% 且 wick2≤0.10</td><td>100.0%（n=40）</td><td>78.0%（n=300）</td><td>+22.0pp</td><td>数字漂亮，但 40 个点全对更像运气，不写进卡面</td></tr>
<tr><td><b>r2≥3% 且 clv2≤0.15</b></td><td><b>97.9%（n=48）</b></td><td>77.7%（n=292）</td><td><b>+20.2pp</b></td><td><b>采纳：样本多 8 个，且 97.9 比 100 更像真实世界</b></td></tr>
<tr><td>r2≥3% 且 vavg2≥1.4</td><td>97.6%（n=41）</td><td>78.3%（n=299）</td><td>+19.3pp</td><td>量比做辅证也行，但它在 ㊹ 已被判弱，不叠</td></tr>
<tr><td>r2≥3% 且 mP2≥0.5</td><td>93.3%（n=60）</td><td>77.9%（n=280）</td><td>+15.5pp</td><td>样本最厚，但增益不如 clv2</td></tr>
</table>
<p><b>为什么 100% 反而不选</b>：40 个点全对，在 80.6% 的基座上意味着「这 40 个恰好都是顺畅下跌段」。
把它写在卡面上，用户会当成「必赚」，下一次遇到例外就整个规则失信。97.9%（n=48）同样强，但留了 1 个反例的余地，
更像 r2 与承接共同起作用的证据，而不是一次抽样运气。</p>
<p>稳健性（30 只以上有卖点的票，5000 次随机抽 60% 票池）：<b>r2+clv2 差中位 +20.2pp（18.2~22.3），为正 100%</b>；
r2+wick2 +22.0pp（20.7~23.3）同样 100%。所以这个 +20pp 不是某几只票拉出来的。</p>
<p>落到软件里的三档（只在<b>日线 + 一卖</b>出现）：</p>
<table class="flow-tab">
<tr><th>档</th><th>条件</th><th>命中</th><th>卡面颜色</th></tr>
<tr><td>双确认</td><td>r2 ≤ −3% 且 clv2 ≤ 0.15</td><td>97.9%（n=48）</td><td>蓝紫 #1f4e9c</td></tr>
<tr><td>只顺势</td><td>r2 ≤ −3%，但收盘没塌到地板</td><td>91.1%（n=123）</td><td>琥珀 #8a6d00</td></tr>
<tr><td>无确认</td><td>r2 没跌出 3%（或还在反弹）</td><td>74.7%（n=217）</td><td>灰 #6b7078</td></tr>
</table>

<div id="g46s4" class="flow-h">第 4 步 卡面三档与颜色</div>
<p>① 卡面在一卖候选下方给一行：<b>「双确认」/「只顺势」/「无确认」+ 一句人话 + 命中率与样本数</b>。
颜色不是装饰：蓝紫=可以当依据、琥珀=方向对但缺一环、灰=别当已经卖对。<br>
② 三个档对应的原话（卡面上就是这三句，不再加形容词）：<br>
· 双确认：「一卖确认到位：点后 2 根又跌 3% 且第 2 根收在当日下 15% 位（没承接）→ 20 根兑现 97.9%（n=48）」<br>
· 只顺势：「只顺势、没确认承接：点后 2 根跌了 3% 以上，但收盘没塌到地板 → 91.1%（n=123）」<br>
· 无确认：「没确认：点后 2 根没跌出 3%（或还在反弹）→ 只有 74.7%（n=217），别当已经卖对」<br>
③ 举真例（sh601318）：<b>2024-05-20</b> 的一卖，r2 = −4.00%、clv2 = 0.032 → 双确认；
同一只 <b>2024-08-30</b> 的一卖，r2 = −2.18%、clv2 = 0.160 → 判「无确认」——
差 0.010 就跨档，这正是「阈值是硬的、卡面必须把数字亮出来」的理由。<br>
④ 量能档仍然显示（只是不给可靠度）：一卖的量比数字继续披露，因为它是「当时换手有多大」的事实，
但它不再承担「可靠不可靠」的判断——可靠性现在由 sell_confirm 承担。</p>

<div id="g46s5" class="flow-h">第 5 步 边界与没做的</div>
<p>① 只挂<b>日线 + 一卖</b>。60/30/15/5 分钟与一买侧都没做同口径拆分，挂上去就是拿错口径冒充实测。<br>
② <b>一买侧不能反着用</b>。同两个字段在一买测试里是反向的：wick2 差 −4.5pp、clv2 差 −22.1pp（越低越差）。
所以「下影线短」在一卖是「没承接」，在一买是「没有买盘」——方向相反，绝不能互相套。
一买侧另有自己的规则（㊺ 的「先看 2 根放量」，+30.4pp）。<br>
③ <b>r2 在两侧都有效</b>（一买同阈 91.4% vs 64.7%，+26.7pp），说明「点后 2 根顺势」是<b>通用因子</b>，
不是卖侧玄学；但一买侧已经用「量能确认」拿到 30.4pp，两条规则不叠加使用，避免双重要求把样本筛空。<br>
④ 双确认档 n=48 仍薄，97.9% 别当保证；下一批样本变厚要重新标定，尤其 clv2 的 0.15 这个切点
（0.15 是按「组内 n≥40」挑的，不是最优拟合点）。<br>
⑤ 没测的：<b>分钟级一卖</b>（无同口径样本）、<b>点后第 1 根就确认</b>（那时第 2 根还没收，等于偷看）、
<b>承接的价格证据</b>（比如「第 2 根不破卖点」）——这条理论上更接近原文，下一轮该测这个。</p>

<div class="toc-return">
  <a href="#g46toc">↑ 回本节目录</a>
  <a href="#g45">㊺ 洼地先看 2 根</a>
  <button data-back="more">← 返回更多</button>
</div>

<h2 id="g47">㊼ 一卖侧的「承接」长什么样：五个价格字段测完，只有一个能用</h2>
<div class="tip" style="border-left:4px solid #8a6d00;background:#fffaf0;padding:8px 10px;margin:8px 0"><b>本节数字已被 §52 扩样修正</b>：这一节写的是 661 建档时 <b>340 个点</b>的实测（双确认 97.9%（n=48）、只顺势 91.1%（n=123）、无确认 74.7%（n=217））。668 用 <b>2197 个点 / 376 只票</b>重算后，真值是 <b>88.1%（n=335）/ 87.5%（n=566）/ 76.7%（n=1199）</b>，且「双确认」与「只顺势」只差 0.6pp，现已合并为「有确认 87.7%（n=901）」对「无确认 76.7%（n=1199）」，差 <b>11.0pp</b>、越拖越开到 60 根的 11.7pp。看数字请以 <a href="#g52">§52</a> 为准；本节保留原样是留一份「小样本能把命中率抬多高」的记录。</div>
<div class="flow-toc" id="g47toc" aria-label="一卖承接价格证据固定目录">
  <a href="#g47s0">第 0 步 一句话：价格承接全输了，「贴低点磨」反而是卖错信号</a>
  <a href="#g47s1">第 1 步 五个跨根字段怎么定义的</a>
  <a href="#g47s2">第 2 步 单指标：第 2 根是大阴线最强，但仍打不过「顺势」</a>
  <a href="#g47s3">第 3 步 组合：全部低于 ㊻ 的 97.9%</a>
  <a href="#g47s4">第 4 步 唯一增量：回踩贴着低点磨 → 卖错嫌疑</a>
  <a href="#g47s5">第 5 步 怎么用，以及三条别踩的坑</a>
</div>
<div style="border-left:4px solid #b3261e;background:#fff5f5;padding:8px 10px;margin:8px 0;font-size:12px;color:#5c1f1a"><b>本节数字已被 ㊿ 扩样修正，请以 ㊿ 为准</b><br>本页写的 <b>20 根 63.1%（n=65）</b> 是 65 个点的小样本。同一口径扩样到 637 只票后，同一档是 <b>20 根 73.8%（n=294 / 169 只票）</b>，比「没磨」的 77.2% 只差 −3.5pp，不是断崖、是缓慢衰减；5 根 84.3%、10 根 79.2% 也随之更新。卡面文案已改。本节其余结论（时间成本 vs 方向反转、短窗差值在噪声里、一卖五字段只有一个有区分力）不受影响。<a href="#g50" style="color:#b3261e">→ 去看 ㊿ 扩样复核</a></div>

<div id="g47s0" class="flow-h">第 0 步 一句话：价格承接全输了，「贴低点磨」反而是卖错信号</div>
<p>结论：<b>「价格层面有没有承接」这五个字段全部测过了，没有一个能替代 ㊻ 的 clv2</b>——
最好的组合也只有 93.8%（+15.3pp），低于 r2+clv2 的 97.9%（+20.2pp）。
但这一轮捞到一条新的、独立的东西：<b>一卖点后 2 根「回踩到卖点最低价上方 1% 以内」</b>（术语里叫贴低点磨），
340 个点里 75 个，只有 <b>68.0%</b> 兑现，其余 265 个是 <b>84.2%</b>，差 −16.2pp，5000 次抽 60% 票池里 99.4% 为负。</p>
<p>为什么这条反直觉却成立：卖点成立的前提是「空头还能往下推」。点后 2 根价格回来贴着卖点最低价磨、
又不跌破——说明<b>卖方推不动、买方在承接</b>，这一带就是买盘的地板。反过来，明显没回踩（离低点 4% 以上）
或者干脆跌破了低点，都还站在卖方一边，命中率都在 82~86%。</p>
<p>卡面上它不叫「更强」，叫 <b>「卖错嫌疑」</b>，颜色是暗红 #8c2b2b——这是一条<b>负面提示</b>，
告诉用户「这一档里最差的一半，别当已经卖对」，不是新的买入/卖出依据。</p>

<div id="g47s1" class="flow-h">第 1 步 五个跨根字段怎么定义的</div>
<p>㊻ 用的 r2 / clv2 / wick2 都是<b>第 2 根自身</b>的口径。这一轮换成<b>跨 2 根的价格结构</b>（点当根 + 点后 2 根），
因为「承接」本质上是「价格有没有被压回卖点那一带」，只看第 2 根一根看不出来：</p>
<table class="flow-tab">
<tr><th>字段</th><th>含义</th><th>正数表示</th></tr>
<tr><td><b>hold2</b></td><td>1 − min(点后 1~2 根最低价) / 点当根最低价</td><td>没跌破卖点最低价（离得越远越大）</td></tr>
<tr><td>hi2</td><td>max(点后 1~2 根最高价) / 点当根最高价 − 1</td><td>冲过卖点最高价</td></tr>
<tr><td>cBelow2</td><td>第 2 根收盘是否仍在卖点收盘下方（1/0）</td><td>还在下方</td></tr>
<tr><td>mid2</td><td>(第 2 根收盘 − 点当根最低) / (点当根最高 − 点当根最低)</td><td>收盘落在点区间偏上</td></tr>
<tr><td>body2</td><td>第 2 根实体方向（收盘 − 开盘）/ 振幅</td><td>阳线；负数=−阴线实体占比</td></tr>
</table>
<p>口径与 659~661 完全同源：100 票、两段窗口（熊市 2021-06~2024-09 / 近期 2024-07~2026-12）、
一卖 356 个里 340 个可见点后 2 根，一买 299 个里 278 个。所以这一轮的对比是<b>同底数</b>的，不是换了一批票。</p>

<div id="g47s2" class="flow-h">第 2 步 单指标：第 2 根是大阴线最强，但仍打不过「顺势」</div>
<p>单指标按「组内 n≥40 且组外 n≥60」扫阈值，取各自最优：</p>
<table class="flow-tab">
<tr><th>指标</th><th>最优阈</th><th>组内</th><th>组外</th><th>差</th></tr>
<tr><td><b>body2</b></td><td>≤ −0.6（实体 60% 以上的阴线）</td><td><b>89.2%</b>（n=83）</td><td>77.8%（n=257）</td><td><b>+11.3pp</b></td></tr>
<tr><td>hi2</td><td>≤ −1（没冲过卖点高点）</td><td>83.6%（n=210）</td><td>77.8%（n=130）</td><td>+5.8pp</td></tr>
<tr><td>mid2</td><td>≤ 0.05（收在点区间地板）</td><td>84.2%（n=158）</td><td>79.2%（n=182）</td><td>+5.0pp</td></tr>
<tr><td>hold2</td><td>≤ 0（跌破卖点最低价）</td><td>82.4%（n=51）</td><td>80.3%（n=289）</td><td>+3.6pp</td></tr>
<tr><td>cBelow2</td><td>= 1</td><td>80.6%（n=312）</td><td>—（n=28，样本门拒）</td><td>无区分力</td></tr>
</table>
<p>三条要说的：<br>
① <b>body2 是唯一进两位数的</b>：第 2 根是根实心阴线（实体占振幅 60% 以上）→ 89.2%，比 clv2 单用的 87.0% 还强一点。
说明「整根没有一次回拉」比「收盘贴地板」更能刻画「没承接」——但两者高度重叠，组合起来反而没有额外增益（见第 3 步）。<br>
② <b>cBelow2 几乎恒真</b>：340 个点里 312 个（91.6%）第 2 根收盘还在卖点下方。这是最符合直觉的判断
（「还在下面」），实测<b>完全没有区分力</b>——好样本门都过不了。以后别拿「还没站回去」当依据。<br>
③ <b>hold2 的方向是反的</b>：跌破低点（≤0）只有 82.4%，而完全没回踩的反而更高。单看差 3.6pp 不算显著，
但按区间拆开就露出真相了（见第 4 步）。</p>

<div id="g47s3" class="flow-h">第 3 步 组合：全部低于 ㊻ 的 97.9%</div>
<p>都以 r2 ≥ 3%（㊻ 的顺势条件）打底，再叠一个价格字段：</p>
<table class="flow-tab">
<tr><th>组合</th><th>组内</th><th>组外</th><th>差</th><th>结论</th></tr>
<tr><td><b>参照：r2+clv2≤0.15（㊻）</b></td><td><b>97.9%（n=48）</b></td><td>77.7%（n=292）</td><td><b>+20.2pp</b></td><td><b>保持不动</b></td></tr>
<tr><td>r2 + body2≤−0.6</td><td>93.8%（n=48）</td><td>78.4%（n=292）</td><td>+15.3pp</td><td>−4.9pp，不如 clv2</td></tr>
<tr><td>r2 + mid2≤0.05</td><td>90.7%（n=108）</td><td>75.9%（n=232）</td><td>+14.9pp</td><td>−5.3pp，样本最厚</td></tr>
<tr><td>r2 + hi2≤−1</td><td>91.2%（n=91）</td><td>76.7%（n=249）</td><td>+14.5pp</td><td>−5.7pp</td></tr>
</table>
<p>稳健性（59 只有效票，5000 次抽 60%）：r2+body2 中位 +15.3pp、r2+mid2 +14.9pp、r2+hi2 +14.4pp，三个都是 100% 为正。
所以它们不是假的，只是<b>都比 clv2 弱</b>——替换没有收益，㊻ 的三档一个字都不改。</p>
<p>顺手把 clv2 的切点重扫了一遍（㊻ 只扫到 0.10/0.15/0.20/0.30，这轮补 0.08/0.12）：</p>
<table class="flow-tab">
<tr><th>clv2 切点</th><th>命中</th><th>n</th><th>说明</th></tr>
<tr><td>≤ 0.08</td><td>100.0%</td><td>31</td><td>样本偏薄，且 100% 不当卡面数字（㊻ 同一条原则）</td></tr>
<tr><td>≤ 0.10</td><td>100.0%</td><td>36</td><td>同上；但证明「越贴地板越准」是单调的，不是切点巧合</td></tr>
<tr><td>≤ 0.12</td><td>97.6%</td><td>42</td><td>比 0.15 略低</td></tr>
<tr><td><b>≤ 0.15</b></td><td><b>97.9%</b></td><td><b>48</b></td><td><b>保持 ㊻ 的选择：样本更厚、留反例余地</b></td></tr>
<tr><td>≤ 0.20</td><td>95.0%</td><td>60</td><td>放松就掉</td></tr>
</table>

<div id="g47s4" class="flow-h">第 4 步 唯一增量：回踩贴着低点磨 → 卖错嫌疑</div>
<p>把 hold2 按互斥区间拆开，方向一下就清楚了（一卖 340 个，基线 80.6%）：</p>
<table class="flow-tab">
<tr><th>hold2 区间</th><th>含义</th><th>命中</th><th>n</th><th>相对基线</th></tr>
<tr><td>&lt; 0</td><td>跌破卖点最低价</td><td>82.4%</td><td>51</td><td>+1.8pp</td></tr>
<tr><td><b>0 ~ 0.5%</b></td><td>回踩几乎贴到低点、没破</td><td><b>69.4%</b></td><td>36</td><td><b>−11.1pp</b></td></tr>
<tr><td><b>0.5 ~ 1%</b></td><td>同上，稍高一点</td><td><b>66.7%</b></td><td>39</td><td><b>−13.9pp</b></td></tr>
<tr><td>1 ~ 2%</td><td>没回踩到那一带</td><td>83.5%</td><td>79</td><td>+3.0pp</td></tr>
<tr><td>2 ~ 4%</td><td>离得更远</td><td>84.4%</td><td>77</td><td>+3.8pp</td></tr>
<tr><td>≥ 4%</td><td>根本没回来</td><td>86.2%</td><td>58</td><td>+5.6pp</td></tr>
</table>
<p>除了「跌破低点」这一格，其余<b>完全单调</b>：离卖点最低价越近越容易卖错，越远越顺。
把 0~1% 合成一条：<b>68.0%（n=75）对 84.2%（n=265），−16.2pp</b>，5000 次抽 60% 票池 99.4% 为负。</p>
<p>它放进 ㊻ 的档里更锋利——因为 <b>r2 跌了 3% 的点几乎不会贴低点磨</b>（123 个顺势点里只有 10 个，
占 8.1%，且这 10 个全对），两个信号天然互斥，不会重复计数：</p>
<table class="flow-tab">
<tr><th>档（㊻）</th><th>全档</th><th>其中贴低点磨（hold2 0~1%）</th><th>其余</th></tr>
<tr><td>双确认</td><td>97.9%（n=48）</td><td>4 个，100%（0 失败）</td><td>44 个，97.7%</td></tr>
<tr><td>只顺势</td><td>86.7%（n=75）</td><td>6 个，100%（0 失败）</td><td>69 个，85.5%</td></tr>
<tr><td><b>无确认</b></td><td>74.7%（n=217）</td><td><b>63.1%（n=65）</b></td><td>79.6%（n=152）</td></tr>
</table>
<p>关键在最后一行：<b>「无确认」这一档 217 个点里，贴低点磨的 65 个只剩 63.1%，另外 152 个是 79.6%，差 −16.5pp</b>，
5000 次抽 60% 票（只在这 217 个里抽）98.4% 为负。也就是说「无确认」其实是<b>两拨完全不同的人</b>：
一拨还在反弹（回踩贴着低点磨，空头推不动，过半卖错），一拨已经横着走/继续跌（八成还能兑现）。
卡面以前把这两拨混在一句「74.7%」里，现在拆开了。</p>

<div id="g47s5" class="flow-h">第 5 步 怎么用，以及三条别踩的坑</div>
<p>① <b>卡面只加一处</b>：日线一卖、判为「无确认」、且 hold2 落在 0~1% 时，
档名从「无确认」改成 <b>「卖错嫌疑」</b>，颜色从灰 #6b7078 换成暗红 #8c2b2b，原话是：
「没确认、而且回踩贴着卖点低点磨（2 根最低价在点低点上方 1% 内）→ 这一档只剩 63.1%（n=65），
同为无确认的另 152 个是 79.6%。空头推不动就是卖错，别拿它当已卖对」。
双确认/只顺势两档不动——那两档里贴低点磨只有 4~6 个点，样本太薄，挂上去就是拿 4 个点讲故事。</p>
<p>② <b>不能反套到一买</b>：同一条「贴低点磨」在一买侧只有 2 个点（100%），n 太小，
而且结构上对称的那条应该是「反弹贴着高点磨」——那要另一轮单独测，这轮没做，所以一买侧不挂任何新字段。</p>
<p>③ <b>hold2 与 mid2 是同一个因子</b>：spearman ρ(hold2, mid2) = −0.792，ρ(mid2, r2) = −0.642、
ρ(mid2, clv2) = +0.470。所以「第 2 根收在点区间地板」和「回踩到最低价附近」本质是一件事的两种写法，
不要当成两个独立证据叠加——这也是第 3 步里 mid2 组合没能超过 clv2 的原因。</p>
<p>④ <b>下一批样本要重新标定这条 1% 的边</b>：现在切在 1.0，是照 0~0.5% 与 0.5~1% 两格都同样差（69.4%/66.7%）挑的，
不是拟合出来的最优点；n=75 也还薄。样本变厚后如果 1% 附近出现断层，就把边挪过去。</p>

<div class="toc-return">
  <a href="#g47toc">↑ 回本节目录</a>
  <a href="#g46">㊻ 一卖换指标</a>
  <button data-back="more">← 返回更多</button>
</div>

<h2 id="g48">㊽ 「贴低点磨」的杀伤是拖出来的：5 根内照跌、20 根才崩</h2>
<div class="flow-toc" id="g48toc" aria-label="磨点时间成本固定目录">
  <a href="#g48s0">第 0 步 一句话：磨点不是马上卖错，是拖久了才卖错</a>
  <a href="#g48s1">第 1 步 三张窗口的表：5 / 10 / 20 根</a>
  <a href="#g48s2">第 2 步 诚实地说：短窗的差在噪声里</a>
  <a href="#g48s3">第 3 步 分型：错大多发生在 10 根之后，立刻反的只有 4 个</a>
  <a href="#g48s4">第 4 步 顺手回答 ㊼ 留的问题：body2 与 clv2 差在同一根 K 线上</a>
  <a href="#g48s5">第 5 步 怎么用，以及三条别踩的坑</a>
</div>
<div style="border-left:4px solid #b3261e;background:#fff5f5;padding:8px 10px;margin:8px 0;font-size:12px;color:#5c1f1a"><b>本节数字已被 ㊿ 扩样修正，请以 ㊿ 为准</b><br>本页写的 <b>20 根 63.1%（n=65）</b> 是 65 个点的小样本。同一口径扩样到 637 只票后，同一档是 <b>20 根 73.8%（n=294 / 169 只票）</b>，比「没磨」的 77.2% 只差 −3.5pp，不是断崖、是缓慢衰减；5 根 84.3%、10 根 79.2% 也随之更新。卡面文案已改。本节其余结论（时间成本 vs 方向反转、短窗差值在噪声里、一卖五字段只有一个有区分力）不受影响。<a href="#g50" style="color:#b3261e">→ 去看 ㊿ 扩样复核</a></div>

<div id="g48s0" class="flow-h">第 0 步 一句话：磨点不是马上卖错，是拖久了才卖错</div>
<p>㊼ 把「回踩贴着卖点低点磨」=「卖错嫌疑」挂上了卡面，数字是 20 根口径的 63.1%。这一轮把<b>同一个窗口拆成 5 根 / 10 根 / 20 根 / 40 根</b>分别数，
结果完全改变了对这条信号的理解：<b>磨点在 5 根内 87.7%、10 根内 80.0%，跟「没磨」的 91.4% / 84.2% 差得不多；到 20 根才掉到 63.1%</b>。
所以它不是「方向立刻反」的信号，而是<b>时间成本</b>信号——空头推不动，但也没立刻塌，持久的每一天都在还利息。</p>
<p>这直接改了卡面文案：原来只写「20 根 63.1%」，等于把一条时间规律说成了方向规律；现在写清「5 根 87.7% / 10 根 80.0% / 20 根 63.1%——10 根内大多照跌」，
用户才知道该在哪里下决心。</p>

<div id="g48s1" class="flow-h">第 1 步 三张窗口的表：5 / 10 / 20 根</div>
<p>口径不变：100 票、两段窗口、一卖 340 个可用点，基线 80.6%。「磨」= 无确认档（r2 没跌出 3%）且 hold2 落在 0~1%，共 65 个点；对照是同样无确认的另外 152 个。</p>
<table class="flow-tab">
<tr><th>窗口</th><th>磨（n=65）</th><th>没磨（n=152）</th><th>差</th><th>5000 次抽 60% 票，为负的比例</th></tr>
<tr><td>5 根（1 周）</td><td>87.7%</td><td>91.4%</td><td>−3.8pp</td><td>83.2%（中位 −3.9pp，区间 −11.1~+4.1）</td></tr>
<tr><td>10 根（2 周）</td><td>80.0%</td><td>84.2%</td><td>−4.2pp</td><td>80.5%（中位 −4.2pp，区间 −13.3~+5.5）</td></tr>
<tr><td><b>20 根（1 个月）</b></td><td><b>63.1%</b></td><td><b>79.6%</b></td><td><b>−16.5pp</b></td><td><b>99.8%</b>（中位 −16.5pp，区间 −27.5~−5.7）</td></tr>
<tr><td>40 根（2 个月）</td><td>61.7%（n=60）</td><td>74.8%（n=143）</td><td>−13.2pp</td><td>—（40 根样本开始缺）</td></tr>
</table>
<p>四个窗口连起来是一条<b>单调放大的曲线</b>：−3.8 → −4.2 → −16.5 → −13.2pp。
20 根是拐点，40 根不再恶化（说明错在 20 根前后就已经定下来了，不是越拖越坏）。</p>

<div id="g48s2" class="flow-h">第 2 步 诚实地说：短窗的差在噪声里</div>
<p>5 根与 10 根的 −3.8pp / −4.2pp，Wilson 95% 区间是重叠的（磨 77.5~93.6 对没磨 85.9~94.9；磨 68.7~87.9 对 77.6~89.2），
bootstrap 也有 16~20% 的抽样是「磨反而更好」。<b>所以短窗不能说「磨一定更差」</b>。</p>
<p>能说的是两件：<br>
① 短窗的差<b>方向一致、幅度很小</b>，属于「略差但不该据此操作」的结合；<br>
② 20 根那一格的 −16.5pp 有 99.8% 的抽样为负、区间整段在 0 以下——这一格才是真信号。</p>
<p>卡面因此把「5 根 87.7% / 10 根 80.0%」写成过程、把「20 根 63.1%」写成结论，而不是把四个数字平铺成一个「越拖越差」的强断言。
<b>没有显著性的差别不要写成显著</b>——这是这一轮最该记住的一条。</p>

<div id="g48s3" class="flow-h">第 3 步 分型：错大多发生在 10 根之后，立刻反的只有 4 个</div>
<p>把 65 个磨点按三个窗口的对错组合分型（对 = 20 根内继续跌 = 卖对）：</p>
<table class="flow-tab">
<tr><th>5 根 / 10 根 / 20 根</th><th>n</th><th>怎么读</th></tr>
<tr><td>对 / 对 / 对（三窗全对）</td><td><b>35</b></td><td>过半（53.8%）的磨点其实是好卖点，磨只是「磨」</td></tr>
<tr><td>对 / 对 / 错（<b>时间成本典型</b>）</td><td><b>13</b></td><td>前两周照跌，第 3~4 周翻涨——这就是「拖出来的错」，占全部 24 个错的 54%</td></tr>
<tr><td>对 / 错 / 错</td><td>6</td><td>第 2 周就开始松动，第 3 周确认错</td></tr>
<tr><td>对 / 错 / 对</td><td>3</td><td>中间一周反弹、又跌回去（噪声）</td></tr>
<tr><td>错 / 错 / 错（<b>短窗双错</b>）</td><td><b>3</b></td><td>从第 1 周就反，一直没回来</td></tr>
<tr><td>错 / 对 / 对</td><td>2</td><td>第 1 周反弹、随后照跌（噪声）</td></tr>
<tr><td>错 / 对 / 错</td><td>2</td><td>同上，第 3 周才反</td></tr>
<tr><td>错 / 错 / 对</td><td>1</td><td>前两周反弹、20 根又跌回去</td></tr>
</table>
<p>合并成三句：<b>三窗全对 35 个（53.8%）、时间成本型（前两周对、20 根错）13 个（20.0%）、5 根与 10 根同时错只有 4 个（6.2%）</b>。
所以「立刻反」确实很少，24 个错里 13 个是拖到第 3~4 周才翻——这条信号的主问题是时间，不是方向。
但也<b>不是零</b>：那 4 个点（sh601857 2023-08-28、sz000538 2026-07-21、sz300628 2026-11-20、sh688012 2025-08-25）
从第 1 周就站在买方，说明「贴着低点磨」偶尔确实直接就是买盘地板，别把它读成「必胜的卖错」。</p>

<div id="g48s4" class="flow-h">第 4 步 顺手回答 ㊼ 留的问题：body2 与 clv2 差在同一根 K 线上</div>
<p>㊼ 结尾的问题是：body2 单用 89.2% 比 clv2 单用 87.0% 强，但两者叠加没有增益，是不是抓的不是同一根 K 线？
答案是<b>就是同一根，而且是同一个因子的两种写法</b>：</p>
<table class="flow-tab">
<tr><th>关系</th><th>秩相关</th><th>含义</th></tr>
<tr><td>ρ(body2, clv2)</td><td><b>+0.774</b></td><td>实体越实（越负）⇔ 收盘越贴地板（越小），高度共线</td></tr>
<tr><td>ρ(body2, r2)</td><td>−0.456</td><td>第 2 根跌得越多，实体越可能是阴线</td></tr>
<tr><td>ρ(clv2, r2)</td><td>−0.444</td><td>同上，几乎一致的强度</td></tr>
<tr><td>ρ(body2, 20 根兑现)</td><td>−0.073</td><td>各自对结果的直接相关都很弱（都是靠 r2 才有用）</td></tr>
<tr><td>ρ(clv2, 20 根兑现)</td><td>−0.076</td><td>同上</td></tr>
</table>
<p>2×2 交叉也一样平：clv2 贴地板 77 个、body2 实心阴 83 个，<b>交集只有 44 个</b>（占 clv2 的 57.1%、占 body2 的 53.0%），
四格命中率分别是 90.9%（贴&阴，n=44）/ 81.8%（贴&非阴，n=33）/ 87.2%（不贴&阴，n=39）/ 77.2%（不贴&非阴，n=224）。
差距全在 4~9pp 这一档，没有一个格能撑起新档位。所以 ㊼ 的「不替换」结论是对的，这一轮补上了<b>为什么</b>：它们是同一根 K 线的两面。</p>
<p>另外一条只写进指南、不上卡面：<b>双确认（r2≥3% 且 clv2≤0.15）里再要求 body2≤−0.6，29 个点 100% 兑现</b>（Wilson 下限 88.3%）。
不上卡面的理由是 ㊻ 定下的规矩：100% 一定是抽样运气，而且 29 个点太薄。48 个双确认点里唯一的反例是
SZ002812 2026-03-30（body2=−0.49 差一点没到实心、clv2=0.1028 贴地板、下影 10.3%、20 根 −0.06% 基本持平），
恰好落在「clv2 过、body2 不过」那一格——反过来印证了上面「收盘贴地板 ≠ 整天没被拉」这个差别确实存在，只是幅度太小，撑不起一档。</p>

<div id="g48s5" class="flow-h">第 5 步 怎么用，以及三条别踩的坑</div>
<p>① <b>磨点要卡短窗，别按「20 根」的耐心去拿</b>：5 根内 87.7%、10 根内 80.0% 说明它短期还站在卖方这边；
真正的风险从第 3 周开始，所以磨点的合理持有窗口是 10 根，超过就要按「卖错嫌疑」处理，而不是继续等它跌。
<br>② <b>不要拿短窗数字去反驳 ㊼</b>：5 根那格 −3.8pp 在噪声里（bootstrap 只有 83.2% 为负、区间跨过 0），
用它说「磨其实没那么差」和用它说「磨很确定」一样错。要引用就引 20 根那一格。
<br>③ <b>别再在 body2 / clv2 之间找新因子</b>：ρ=+0.774 已经把这条路封了。下一步要换维度（量能、级别、结构），
不是继续在「第 2 根这一根 K 线」上做排列组合。
<br>④ <b>一买侧仍然没有对称判据</b>：「反弹贴着高点磨」要单独一轮采（一卖侧贴低点磨只有 65 个点、一买侧同字段只 2 个），
这一轮没做，卡面一买侧不挂任何时间窗数字。</p>

<div class="toc-return">
  <a href="#g48toc">↑ 本节目录</a>
  <a href="#g47">㊼ 承接价格证据</a>
  <button data-back="more">← 返回更多</button>
</div>

<h2 id="g49">㊾ 一买侧的「贴高点磨」为什么不上卡面：它是 r2 的影子，真致命的是跌破买点高点</h2>
<div class="flow-toc" id="g49toc" aria-label="一买侧对称判据固定目录">
<a href="#g49s0">第 0 步 一句话：磨不挂卡面，破高点才值得看</a>
<a href="#g49s1">第 1 步 三段表：破高点 / 贴磨 / 冲出去</a>
<a href="#g49s2">第 2 步 为什么磨是 r2 的影子（列联 92%）</a>
<a href="#g49s3">第 3 步 按票重抽：把点数当样本量会骗自己</a>
<a href="#g49s4">第 4 步 方向非对称：卖侧破低点无害，买侧破高点致命</a>
<a href="#g49s5">第 5 步 怎么用，以及三条别踩的坑</a>
</div>

<div id="g49s0" class="flow-h">第 0 步 一句话：磨不挂卡面，破高点才值得看</div>
<p>㊽ 结尾留了一条：「一买侧仍然没有对称判据」。这一轮就用同一份采集（297 个可用一买点）把它测完了，结论是
<b>不能镜像套用</b>：一买点后 2 根「贴着买点高点磨」（最高价落在买点高点上方 1% 内、但没冲出去）单看确实更差，
可是<b>一控住 r2（点后 2 根涨没涨 3%）就只剩 −4.1pp、区间还跨过 0</b>——它不是新因子。
反过来捞到一条真的、且方向明确的：<b>点后 2 根最高价跌破买点高点</b>（hi2&lt;0），20 根只有 <b>56.0%（n=25）</b>，
冲出去的是 81.5%（n=211），差 −25.5pp、按票重抽 5000 次 99.9% 为负。但只有 25 个点 / 17 只票，<b>本轮不上卡面</b>，先记在指南里。</p>

<div id="g49s1" class="flow-h">第 1 步 三段表：破高点 / 贴磨 / 冲出去</div>
<p>口径必须钉死。前几版把 hi2 为负的点混进「磨」里，出现过 70 / 65 / 45 三套互相打架的数字，原因是
hi2&lt;0 根本不是「磨」——那是买点已经被打破。三段定义与实测（297 个可用点，一日线、100 票两段窗口）：</p>
<table class="flow-tab">
<tr><th>段</th><th>定义</th><th>点 / 票</th><th>5 根</th><th>10 根</th><th>20 根</th><th>40 根</th></tr>
<tr><td>破高点</td><td>hi2 &lt; 0，第 2 根后最高价跌回买点高点之下</td><td>25 / 17</td><td>80.0%</td><td>88.0%</td><td><b>56.0%</b></td><td>54.2%</td></tr>
<tr><td>贴磨</td><td>0 ≤ hi2 &lt; 1%，贴着高点但没冲出去</td><td>45 / 26</td><td>86.7%</td><td>79.1%</td><td>66.7%</td><td>61.1%</td></tr>
<tr><td>冲出去</td><td>hi2 ≥ 1%，真的把买点高点冲过去了</td><td>227 / 51</td><td>96.0%</td><td>91.2%</td><td><b>81.5%</b></td><td>68.6%</td></tr>
</table>
<p>读法：买侧的好消息是「冲出去」，冲出去这一档 20 根 81.5% 是一买的基础胜率。两侧都不好的是破高点（56.0%），
贴磨居中（66.7%）。但 40 根要单独看——一买<b>全样本本身</b>从 20 根到 40 根就衰减 −10.9pp（77.0% → 66.1%），
所以 40 根那一列的绝对值低是常态，不能拿它当「磨点更差」的证据。</p>

<div id="g49s2" class="flow-h">第 2 步 为什么磨是 r2 的影子（列联 92%）</div>
<p>把「空间上有没有冲出去」和「价格上有没有涨够」交叉一下，一眼就能看出问题：</p>
<table class="flow-tab">
<tr><th>段</th><th>共多少点</th><th>其中 r2 ≥ 3%（真涨了）</th><th>占比</th></tr>
<tr><td>破高点</td><td>25</td><td>2</td><td>8%</td></tr>
<tr><td>贴磨</td><td>45</td><td>3</td><td>7%</td></tr>
<tr><td>冲出去</td><td>227</td><td>131</td><td>58%</td></tr>
</table>
<p><b>92~93% 的「没冲出去」的点，本来 r2 也没涨够 3%</b>。所以在买侧，「磨」这个空间判据几乎等于「没涨」的价格判据，
不是独立信息。控制 r2 之后（只看 r2&lt;3% 的点，20 根）：</p>
<table class="flow-tab">
<tr><th>段</th><th>r2 ≥ 3%（到位）</th><th>r2 &lt; 3%（没到位）</th></tr>
<tr><td>破高点</td><td>100.0%（n=2，太薄）</td><td>52.2%（n=23）</td></tr>
<tr><td>贴磨</td><td>100.0%（n=3，太薄）</td><td>64.1%（n=39）</td></tr>
<tr><td>冲出去</td><td>91.1%（n=123）</td><td>68.2%（n=88）</td></tr>
</table>
<p>磨（64.1%）与「冲出去但没涨够」（68.2%）<b>只差 4.1pp</b>，Wilson 区间重合，这就是「磨是 r2 的影子」的量化版本。
根子在相关强度上：<b>买侧 ρ(hi2, r2) = 0.778，卖侧 ρ(hold2, r2) = 0.582</b>。卖侧的磨与 r2 只有中等相关，
所以在 ㊽ 里控住 r2 之后它还剩下 −16.5pp；买侧相关太强，控住就归零。</p>

<div id="g49s3" class="flow-h">第 3 步 按票重抽：把点数当样本量会骗自己</div>
<p>这一轮最该记住的一条。买侧磨只有 <b>45 个点、来自 26 只票</b>（每票 1.7 个点），而「冲出去」是 227 个点 / 51 只票。
同票的多个点共享大段 K 线，按「点」重抽会把独立样本数量虚高一倍以上。两种抽法的差别：</p>
<table class="flow-tab">
<tr><th>口径</th><th>5 根</th><th>10 根</th><th>20 根</th></tr>
<tr><td>全样本，按点重抽</td><td>−11.7pp</td><td>−8.9pp</td><td>−18.8pp</td></tr>
<tr><td>全样本，<b>按票重抽</b></td><td>−9.3pp（99.1% 为负，区间 +1.3~+16.6）</td><td>−12.1pp（99.6% 为负）</td><td>−14.8pp（97.5% 为负，区间 +0.0~+28.0）</td></tr>
<tr><td>无确认档内（控 r2），<b>按票重抽</b></td><td>−7.0pp（<b>区间 −1.7~+15.1 跨 0</b>）</td><td>−5.1pp（<b>跨 0</b>）</td><td>−4.1pp（<b>区间 −13.5~+22.1 跨 0</b>）</td></tr>
</table>
<p>也就是说：不控 r2 时全样本看着「显著更差」，一旦控住 r2，三个窗口的区间<b>全部跨 0</b>。
所以买侧磨<b>不能</b>写成「买错嫌疑」。这一层如果偷懒跳过，就会照抄卖侧的做法把一个假信号挂上卡面。</p>

<div id="g49s4" class="flow-h">第 4 步 方向非对称：卖侧破低点无害，买侧破高点致命</div>
<p>把卖侧按同样三段重数一遍（340 个可用一卖点），出现一个非常干净的非对称：</p>
<table class="flow-tab">
<tr><th>方向</th><th>越过买卖点那一侧</th><th>贴着磨</th><th>远离 / 冲出去</th><th>越界段与正常段的差</th></tr>
<tr><td>一卖（跌破低点 / 远离低点）</td><td>破低点 82.4%（53 点 / 32 票）</td><td>贴磨 68.0%（78 / 35）</td><td>远离 84.6%（220 / 56）</td><td><b>只差 2.2pp</b></td></tr>
<tr><td>一买（跌破高点 / 冲出高点）</td><td>破高点 56.0%（25 / 17）</td><td>贴磨 66.7%（45 / 26）</td><td>冲出 81.5%（227 / 51）</td><td><b>差 25.5pp</b></td></tr>
</table>
<p>机制上讲得通：一卖点成立要求空头继续推，价格<b>跌破</b>卖点低点就是空头在推——卖点成立，所以 82.4% 不掉队；
而一买点成立要求多头能反攻，价格<b>跌回</b>买点高点之下就是多头连前高都收不回——买点被否定，所以只剩 56.0%。
<b>同一个「越界」动作，在两个方向上一个是好消息、一个是坏消息</b>，这就是不能镜像套用的实证依据。</p>

<div id="g49s5" class="flow-h">第 5 步 怎么用，以及三条别踩的坑</div>
<p>① <b>卡面一买侧仍然不挂时间窗数字</b>：磨被否证（控 r2 后跨 0），破高点样本太薄（17 只票、10 根那格 −3.2pp 还跨 0、
不单调）。宁可不上，也不上一条会误导的信号。等样本够了（目标 ≥40 只独立票）再谈挂卡面。
<br>② <b>别把「越界」当成通用规则</b>：卖侧跌破低点无害、买侧跌破高点致命，写代码时不能用一个函数两处套。
反过来也提醒：<b>看到「某侧有效」先问一句「另一侧同向还是反向」</b>，这一轮两次都是反向。
<br>③ <b>按票重抽是默认动作，不是可选项</b>：45 个点 26 只票这类结构，按点抽必然偏乐观。凡是点数与票数比值超过 2 的组，
必须补一次按票重抽，否则不许下结论。</p>

<div class="toc-return">
  <a href="#g49toc">↑ 本节目录</a>
  <a href="#g48">㊽ 磨点时间成本</a>
  <button data-back="more">← 返回更多</button>
</div>

<h2 id="g50">㊿ 扩样复核：㊾ 的「跌破买点高点致命」被推翻了，买侧唯一站得住的是 r2</h2>
<div class="flow-toc" id="g50toc" aria-label="扩样复核固定目录">
<a href="#g50s0">第 0 步 一句话：一条被推翻、一条被扶正</a>
<a href="#g50s1">第 1 步 先把样本从 100 只票扩到 637 只</a>
<a href="#g50s2">第 2 步 破高点：−25.5pp → −7.1pp，控 r2 后归零</a>
<a href="#g50s3">第 3 步 r2 才是真判据（四窗 / 分板块 / 阈值扫描 / 按票重抽 100%）</a>
<a href="#g50s4">第 4 步 卖侧 63.1% 也错了：扩样后 73.8%</a>
<a href="#g50s5">第 5 步 怎么用，以及这一轮踩到的四个统计坑</a>
</div>

<div id="g50s0" class="flow-h">第 0 步 一句话：一条被推翻、一条被扶正</div>
<p>㊾ 结尾写的是「等样本够了（目标 ≥40 只独立票）再谈挂卡面」。这一轮把票池从 100 只扩到 <b>637 只</b>，
破高点那一段从 <b>17 只票涨到 134 只</b>，结果两条结论一正一反：</p>
<p>① <b>被推翻</b>：㊾ 说「跌破买点高点 56.0%、差 −25.5pp，很致命」。扩到 134 只票以后只有 <b>73.0% 对 80.1%（−7.1pp）</b>，
按票重抽区间还跨 0；再<b>控住 r2</b>，破高点 88.9% 对冲出 88.5%——<b>完全归零</b>。那个 −25.5pp 是 17 只票的小样本假象。
<br>② <b>被扶正</b>：㊾／㊽ 里一直被当成「影子」的 r2（点后 2 根收盘涨没涨 3%），扩样后是全表唯一<b>跨两侧方向、四个窗口、
五个板块、两段行情都稳定</b>的判据：买侧 20 根 <b>88.3% 对 68.4%（+19.9pp）</b>，按票重抽 5000 次 <b>100% 同向</b>。
<br>③ 顺带纠正 ㊽ 的一个数：<b>卖侧磨的 20 根不是 63.1%，是 73.8%</b>（294 个点、169 只票）。不是断崖，是缓慢衰减。</p>

<div id="g50s1" class="flow-h">第 1 步 先把样本从 100 只票扩到 637 只</div>
<p>口径一个字都没改，只换样本：仍是日线、仍用同源两段窗口（<b>2021-06-01~2024-09-30</b> 熊市段、<b>2024-07-01~2026-12-31</b> 近期段）、
仍用引擎自己的 <b>analyze()</b> 出笔与买卖点，仍取「点后 2 根」的 hi2 / hold2 / clv2 / body2 / r2 与 5·10·20·40 根兑现。
票池按板块分层扩（沪主板 122、沪科创/次层 128、深主板 180、创业板/中小 120，加原 100 只去重后 <b>637 只</b>）：</p>
<table class="flow-tab">
<tr><th>样本</th><th>票数</th><th>段数</th><th>一买点 / 票</th><th>一卖点 / 票</th><th>可用点</th></tr>
<tr><td>㊾ 原有</td><td>100</td><td>200</td><td>297 / 100</td><td>340 / 100</td><td>两侧各约 300</td></tr>
<tr><td><b>本轮扩样</b></td><td><b>637</b></td><td><b>1274</b></td><td><b>2231 / 332</b></td><td><b>2222 / 381</b></td><td>破高点 209 / 134 票</td></tr>
</table>
<p>注意一买点平均每票 <b>6.72 个</b>、最多一票 23 个——这就是后面必须按票重抽的原因：点数看着上千，独立票只有 332 只。</p>

<div id="g50s2" class="flow-h">第 2 步 破高点：−25.5pp → −7.1pp，控 r2 后归零</div>
<p>同一套三段定义（hi2&lt;0 破高点 / 0≤hi2&lt;1% 贴磨 / hi2≥1% 冲出），扩样后的三窗表：</p>
<table class="flow-tab">
<tr><th>段</th><th>点 / 票</th><th>5 根</th><th>10 根</th><th>20 根</th><th>40 根</th></tr>
<tr><td>破高点</td><td>209 / 134</td><td>87.1%</td><td>81.9%</td><td><b>73.0%</b></td><td>60.8%</td></tr>
<tr><td>贴磨</td><td>369 / 199</td><td>85.9%</td><td>73.8%</td><td>66.0%</td><td>63.0%</td></tr>
<tr><td>冲出</td><td>1653 / 328</td><td>96.0%</td><td>86.4%</td><td><b>80.1%</b></td><td>71.3%</td></tr>
</table>
<p>破高点与冲出的差从 −25.5pp 缩到 <b>−7.1pp</b>（按票重抽只有 0.2% 为负、区间 +2.1~+12.5 跨 0）。拆开看更清楚：</p>
<table class="flow-tab">
<tr><th>子样本</th><th>20 根：破高点 vs 冲出</th><th>差</th><th>按票重抽</th></tr>
<tr><td>㊾ 原 100 票</td><td>56.0% vs 81.5%</td><td><b>−25.7pp</b></td><td>99.9% 为负（当时只有 17 只票）</td></tr>
<tr><td>本轮新增 117 票</td><td>—</td><td><b>−4.5pp</b></td><td>只有 5.9% 为负、区间 −1.3~+10.0 <b>跨 0</b></td></tr>
<tr><td>分段：熊市段 / 近期段</td><td>—</td><td>−9.9pp / −1.1pp</td><td>近期段基本没有</td></tr>
<tr><td>板块：沪主板 / 深主板</td><td>—</td><td>−6.5pp / −6.9pp</td><td>两个方向一致但不强</td></tr>
</table>
<p>决定性的一步是控 r2：只看 r2 ≥ 3% 的点，破高点 <b>88.9%</b>、冲出 <b>88.5%</b>；只看 r2 &lt; 3%，破高点 <b>69.5%</b>、冲出 <b>69.8%</b>。
<b>两格里破高点与冲出几乎一样</b>——空间上「有没有跌破高点」在控住「涨没涨够」之后什么都不剩，它同样是 r2 的影子。
（一票一点那版还能看到 −14.7 / −20.1pp，但那是同一票多点被重复计权的抽样口径差异，不是信号。）</p>

<div id="g50s3" class="flow-h">第 3 步 r2 才是真判据（四窗 / 分板块 / 阈值扫描 / 按票重抽 100%）</div>
<p>买侧按 r2 ≥ 3% / &lt; 3% 切一刀，2231 个点：</p>
<table class="flow-tab">
<tr><th>口径</th><th>r2 ≥ 3%（到位）</th><th>r2 &lt; 3%（没到位）</th><th>差</th></tr>
<tr><td>点 / 票</td><td>957 / 295</td><td>1163 / 309</td><td>—</td></tr>
<tr><td>5 根</td><td>98.5%</td><td>89.7%</td><td>+8.8pp</td></tr>
<tr><td>10 根</td><td>92.5%</td><td>77.3%</td><td>+15.2pp</td></tr>
<tr><td>20 根</td><td><b>88.3%</b></td><td><b>68.4%</b></td><td><b>+19.9pp</b></td></tr>
<tr><td>40 根</td><td>75.4%</td><td>63.5%</td><td>+11.9pp</td></tr>
</table>
<p>四道检验挨个过：</p>
<p>① <b>按票重抽</b>：5000 次重抽独立票，<b>100% 为负</b>（即每一次重抽里「到位都比没到位好」），区间 −22.9~−17.1；
一票一点的版本 +16.0pp、同样 100% 为负。Wilson 区间 (86.0, 90.2) 与 (65.7, 71.0) <b>不重叠</b>。
<br>② <b>阈值扫描</b>：把切点从 1% 挪到 6%，20 根差值稳定在 <b>+18~+21pp</b>——不是踩在 3% 这个点上才成立。
<br>③ <b>分板块分段</b>：熊市段 +22.9、近期段 +11.3、沪主板 +17.1、深主板 +21.4、创业板 +43.9（创业板 28 点 / 41 票，样本小、只作参考）。<b>全为正，没有一处反向</b>。
<br>④ <b>卖侧同口径</b>：一卖侧 r2 ≥ 3% 对 &lt; 3% 也是 <b>+11.4pp</b>、100% 为负。<b>两侧同向</b>——这是它与「破高点 / 贴磨」最大的区别，后两者换个方向就翻脸。</p>
<p>相关性也解释得通：买侧 ρ(hi2, r2) 皮尔逊 <b>0.859</b>、斯皮尔曼 0.745；卖侧 ρ(hold2, r2) 0.716 / 0.618。
空间判据与价格判据相关这么高，控住价格判据就必然什么都不剩——这不是巧合，是同一件事的两种写法。</p>

<div id="g50s4" class="flow-h">第 4 步 卖侧 63.1% 也错了：扩样后 73.8%</div>
<p>㊽ 卡面上写的「20 根只剩 63.1%（n=65）」用的是 65 个点。同一口径扩样后：</p>
<table class="flow-tab">
<tr><th>样本</th><th>点 / 票</th><th>5 根</th><th>10 根</th><th>20 根</th><th>40 根</th></tr>
<tr><td>㊽ 上线值（65 点）</td><td>65 / —</td><td>87.7%</td><td>80.0%</td><td><b>63.1%</b></td><td>61.7%</td></tr>
<tr><td>扩样：磨 ∩ 无确认 ∩ clv2&lt;0.85</td><td><b>294 / 169</b></td><td><b>84.3%</b></td><td><b>78.7%</b></td><td><b>72.7%</b></td><td>—</td></tr>
<tr><td>扩样：磨 ∩ 无确认（不限 clv2）</td><td>319 / 174</td><td>84.3%</td><td>79.2%</td><td><b>73.8%</b></td><td>66.8%</td></tr>
<tr><td>扩样：磨 全样本</td><td>377 / 197</td><td>86.5%</td><td>81.8%</td><td>74.9%</td><td>—</td></tr>
</table>
<p>所以 20 根的衰减是 <b>−7.7pp~−10.5pp</b>，不是 ㊽ 里那个 −16.5pp 的断崖。真正还站得住的只剩短窗：
<b>无确认档内 5 根，磨 84.7% 对远离 91.5%（−6.8pp、按票重抽 100% 为负）</b>；到 20 根，磨 73.8% 对远离 77.3%，只差 −3.5pp；
一票一点更只剩 <b>−1.3pp</b>（磨 75.4% 对远离 76.7%）。卖侧「破低点」同样塌掉：扩样后 78.9% 对远离 83.2%，只 −4.3pp。</p>
<p>卡面因此改成：<b>照挂（短窗那点信息是真的），但数字换成 84.3 / 79.2 / 73.8，并把「时间成本」收窄成「5~10 根还有区分力、20 根基本靠 r2」</b>。
一买侧则首次挂上确认字段：<b>「两根确认 88.3% / 两根没跟上 68.4%」</b>，措辞刻意写成「买点还没被验证、别急着加仓」，不是「买错了」。</p>

<div id="g50s5" class="flow-h">第 5 步 怎么用，以及这一轮踩到的四个统计坑</div>
<p>① <b>用 r2 当第一道筛，空间判据当注释</b>：一买出来先看 2 根有没有涨够 3%，够了再谈结构；没够就只记观察，别加仓。
一卖同理（2 根跌够 3%）。卡面上「两根确认 / 两根没跟上」就是这一层。
<br>② <b>17 只票的 −25.5pp 不要再用</b>：它已经被 134 只票的 −7.1pp 与「控 r2 归零」取代。凡是被引用的结论，先看它挂了几只独立票。
<br>③ <b>63.1% 这类「断崖」数字要先扩样再上卡面</b>：65 个点能算出 63.1%，294 个点只有 73.8%。相差 10pp 的不是市场，是样本。
<br>④ <b>四个坑，按顺序自查</b>：<b>(a)</b> 点数不等于样本量——一票多点必须按票重抽；<b>(b)</b> 两个判据相关系数 0.8 以上时，
控住一个另一个必然归零，别当两个因子；<b>(c)</b> 只在一侧成立的结论要立刻去另一侧复核，本轮两次都是反向；
<b>(d)</b> 换个窗口就翻脸的结论（如「贴磨 20 根 −16.5pp」）不要写进卡面文案。</p>

<div class="toc-return">
  <a href="#g50toc">↑ 本节目录</a>
  <a href="#g49">㊾ 一买侧贴高点磨</a>
  <button data-back="more">← 返回更多</button>
</div>
<h2 id="g51">51 一买成色：「背驰太猛」「跌得太急」这两条把一买分成两档</h2>
<div class="flow-toc" id="g51toc" aria-label="一买成色固定目录">
<a href="#g51s0">第 0 步 一句话：不是所有一买都一样好，差在「跌得够不够久」和「背驰是不是猛过头」</a>
<a href="#g51s1">第 1 步 为什么要在「两根确认」之外再加一条</a>
<a href="#g51s2">第 2 步 955 个真实一买点量出来的两条</a>
<a href="#g51s3">第 3 步 四角梯度：91.6 / 84.2 / 75.9 / 64.3，跨度 27.3pp</a>
<a href="#g51s4">第 4 步 三个具体例子（含一个反例）</a>
<a href="#g51s5">第 5 步 怎么用，以及这一轮踩到的三个坑</a>
</div>

<div id="g51s0" class="flow-h">第 0 步 一句话：不是所有一买都一样好</div>
<p>以前一买只有一道判据：出来以后 2 根有没有涨够 3%（「两根确认 / 两根没跟上」）。这一轮补了<b>第二道、方向完全不同的判据</b>——
看这个一买<b>是怎么跌下来的</b>：跌的时间够不够长、背驰是不是猛到不合理。两件事都只看<b>点之前</b>已经发生的东西，不用未来数据。</p>
<p><b>实测结论</b>：955 个真实一买点、138 只票（两段日线窗口 2021-06~2024-09 与 2024-07~2026-12）。
两条都不触叫<b>干净</b>，20 根后正收益 <b>82.4%</b>；触任意一条叫<b>有瑕</b>，只有 <b>72.8%</b>，差 <b>9.6pp</b>。
和「两根确认」叠起来看，四个角从 <b>91.6%</b> 一路排到 <b>64.3%</b>。</p>

<div id="g51s1" class="flow-h">第 1 步 为什么要在「两根确认」之外再加一条</div>
<p>「两根确认」有个天生的毛病：<b>它是点之后才成立的</b>。一买当天你并不知道后面两根会不会涨，等到知道时，最好的位置已经过去了。
所以真正能<b>当场判断</b>的只有两类信息：<b>价格位置</b>、<b>结构形状</b>。价格位置这一类（贴高点、破高点、影线、收盘位置）在 662~665 已经被逐条否证干净了，
只剩 r2 —— 而 r2 又必须等两天。<b>结构形状这一类，此前一直没测过。</b></p>
<p>结构这一类的三个候选，都是缠论原文里有话的：<b>①</b> 背驰的强度（c 段 MACD 面积相对 b 段还剩多少）；
<b>②</b> 下跌笔够不够长（原文第一类买点由<b>趋势</b>背驰构成，趋势得有足够的时间）；<b>③</b> 一买价有没有真跌到中枢下方。</p>

<div id="g51s2" class="flow-h">第 2 步 955 个真实一买点量出来的两条（第三条被删了）</div>
<p><b>保留的两条</b>（都是「越界越差」的单向判据）：</p>
<table style="width:100%;border-collapse:collapse;font-size:11px;margin:4px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px;width:20%">判据</td><td style="padding:5px;width:26%">怎么算</td><td style="padding:5px;width:18%">样本</td><td style="padding:5px">20 根后正收益</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px"><b>背驰过猛</b></td><td style="padding:5px">c 段 MACD 面积 &lt; b 段的 <b>30%</b></td><td style="padding:5px">335 点 / 120 票</td><td style="padding:5px"><b>73.4%</b>（单独出现时 73.8%，n=302）</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px"><b>跌得太急</b></td><td style="padding:5px">下跌笔不足 <b>5 根</b> K 线</td><td style="padding:5px">43 点 / 40 票</td><td style="padding:5px"><b>65.1%</b></td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px"><b>两条都不触</b></td><td style="padding:5px">= 干净</td><td style="padding:5px">546 点 / 130 票</td><td style="padding:5px"><b>82.4%</b>（票级 84.0%）</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px"><b>触任意一条</b></td><td style="padding:5px">= 有瑕</td><td style="padding:5px">345 点 / 121 票</td><td style="padding:5px">72.8%（票级 75.5%）</td></tr>
</table>
<p><b>「背驰过猛」为什么反而差</b>：直觉上背驰越猛越像底，实测相反。c 段面积不到 b 段三成，多数不是「跌到位了」，
而是 <b>b 段本身就没跌多少、比较基太虚</b>，或者是恐慌一刀切下去的急跌——这种结构 20 根后仍有 27% 的概率收在下面。
反过来 c 段还剩 50%~100% 的时候最好（82~85%），这一档才是「跌得久、力气用尽」的形态。</p>
<p><b>「跌得太急」为什么差</b>：原文第一类买点要<b>趋势</b>背驰，趋势是时间堆出来的。下跌笔只有 4 根 K 线就构成背驰，
这已经是「一段」而不是「一个趋势」，反弹常常只是插针。<b>顺手挖出的一个坑</b>：引擎里笔的 <b>start_idx/end_idx</b> 是<b>包含处理后</b>的索引，
同一点会比你数图上的 K 线少 5~9 根（sh600588 2024-07-16：31 vs 40），所以卡面这一栏改成用<b>原始 K 线根数</b>重算，否则会把「跌够 5 根」误判成「跌得太急」。</p>
<p><b>被删掉的第三条「没破中枢」</b>：原本想把「一买价还在最近中枢下沿之上」也当瑕疵。实测只触发 24 点、集中在 7 只票，
而且引擎里一买的比较对象是<b>段中枢</b>，段中枢的 ZD 常常在价格上方很远（zdGap 中位数 −31.5%），这一条几乎永远为负。
样本撑不住，就不上卡面——<b>宁可少一条，也不上一条自己都不知道准不准的判据。</b></p>

<div id="g51s3" class="flow-h">第 3 步 四角梯度：91.6 / 84.2 / 75.9 / 64.3，跨度 27.3pp</div>
<p>把「两根确认 / 两根没跟上」和「干净 / 有瑕」交叉，四个角每一个都有几百个点撑着：</p>
<table style="width:100%;border-collapse:collapse;font-size:11px;margin:4px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">组合</td><td style="padding:5px;width:20%">样本</td><td style="padding:5px;width:16%">20 根后</td><td style="padding:5px">怎么用</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px"><b style="color:#0b6b38">两根确认 + 成色干净</b></td><td style="padding:5px">227 点 / 102 票</td><td style="padding:5px"><b>91.6%</b></td><td style="padding:5px">本软件目前最强的一买档，可以按仓位做，仍须次级别确认</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">两根确认 + 成色有瑕</td><td style="padding:5px">146 点 / 85 票</td><td style="padding:5px">84.2%</td><td style="padding:5px">还是强，但比干净档低 7.4pp；别追高，等回踩</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">两根没跟上 + 成色干净</td><td style="padding:5px">319 点 / 115 票</td><td style="padding:5px">75.9%</td><td style="padding:5px">结构没坏，只是买点还没被验证；小仓试、不加仓</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px"><b style="color:#8a6d00">两根没跟上 + 成色有瑕</b></td><td style="padding:5px">199 点 / 95 票</td><td style="padding:5px"><b>64.3%</b></td><td style="padding:5px">两条都差，这里只剩 6 成概率，别当一买用，当反弹看</td></tr>
</table>
<p><b>分段也一致</b>：熊市窗口干净 81.6% 对有瑕 73.3%（差 8.3pp），近期窗口 84.7% 对 71.9%（差 12.8pp）。两个市场状态同向，不是某一段的运气。</p>

<div id="g51s4" class="flow-h">第 4 步 三个具体例子（含一个反例）</div>
<p>① <b>最强档</b>：<b>招商银行 sh600036，2022-10-31 @18.57</b>——面积比 0.92（c 段还剩九成）、下跌笔 27 根、相对中枢下沿 −52%。
点后 2 根涨 8.4%（两根确认），20 根后 <b>+26.9%</b>。这就是「跌得久 + 背驰刚好到位」的标准形态。</p>
<p>② <b>干净但没被验证</b>：<b>兴业银行 sh601166，2024-04-08 @12.14</b>——面积比 0.75、下跌笔 6 根。点后 2 根只涨 1.95%（两根没跟上），
20 根后仍有 <b>+11.2%</b>。这一档的意思是「买点没被否定，只是还没被确认」，可以小仓试，但别当确认信号。</p>
<p>③ <b>反例（背驰过猛）</b>：<b>药明康德 sh603259，2024-05-27 @36.76</b>——c 段面积只有 b 段的 <b>3.3%</b>，跌得又急又深。
点后 2 根没跟上，20 根后 <b>−5.1%</b>。这就是「背驰猛到不合理」的典型：不是底，是还在跌。
同一类里也有涨的（sh600809 2023-08-14 面积比 8.1%、20 根 +15.8%），所以它是<b>概率下调</b>，不是「一定跌」。</p>

<div id="g51s5" class="flow-h">第 5 步 怎么用，以及这一轮踩到的三个坑</div>
<p>① <b>看的顺序</b>：先看「两根确认 / 没跟上」（点后两天，最硬），再看「成色干净 / 有瑕」（点前就能算，用来决定<b>仓位大小</b>）。
两个都好的按正常仓位，一个差的减半，两个都差的只当反弹看。<b>不要反过来</b>：成色再好，两根没跟上也不该满仓。</p>
<p>② <b>不做过滤</b>：既然有瑕只 72.8%，那干脆不显示行不行？不行——过滤掉有瑕要丢掉 <b>39.2%</b> 的一买点，全样本命中率只从 78.7% 抬到 82.4%（+3.7pp）。
用四成信号换三个点，等于让软件在四成时间里「看不见一买」。<b>披露比过滤有用</b>：知道这一条是「有瑕」，你自己会少上仓位。</p>
<p>③ <b>三个坑</b>：<b>(a)</b> 口径必须和引擎同一份——上一版采集脚本自己算面积比（取同笔最大对）和中枢（取笔中枢），
和引擎实际用的（pairs 第一对 + 段中枢）不是一回事，同一点 area 0.479 对 0.147、zdGap −33.4% 对 −46.3%，档位会翻。
<b>凡是要写进卡面的数字，必须直接从引擎字段读出来重算统计。</b>
<b>(b)</b> 笔的索引是包含处理后的，跨度和图上 K 线根数不是一回事，涉及「够不够 N 根」的判据一律换成原始 K 线根数。
<b>(c)</b> 阈值要扫一遍再定：本轮 area 卡 0.2/0.3/0.4、barr 卡 4/5/6、zd 卡 0/2/5 全扫，0.3 与 5 是差最大的组合，不是拍出来的。</p>

<div class="toc-return">
  <a href="#g51toc">↑ 本节目录</a>
  <a href="#g50">㊿ 扩样复核</a>
  <button data-back="more">← 返回更多</button>
</div>

<h2 id="g52">52 一卖的确认档：有确认 87.7% 对无确认 76.7%，扩样 3.5 倍后旧数字被修正</h2>
<div class="flow-toc" id="g52toc" aria-label="一卖确认档固定目录">
  <a href="#g52s1">第 1 步 一句话</a>
  <a href="#g52s2">第 2 步 卖侧不能照搬买侧的成色</a>
  <a href="#g52s3">第 3 步 旧数字错了多少</a>
  <a href="#g52s4">第 4 步 越拖越开，不是 20 根才成立</a>
  <a href="#g52s5">第 5 步 四个例子</a>
  <a href="#g52s6">第 6 步 怎么用与两个坑</a>
</div>

<div id="g52s1" class="flow-h">第 1 步 一句话</div>
<p>一卖点出来以后看两件事：<b>点后 2 根有没有顺着跌</b>（这就是「确认」），以及<b>卖点自己长得干不干净</b>（结构成色）。
    扩样到 <b>376 只票 / 2197 个一卖点</b> 之后，真正的分水岭只有一个：<b>有确认 87.7% 对无确认 76.7%，差 11.0pp</b>；
    而「成色」这条在卖侧<b>不成立</b>（只差 3.4pp），所以卖侧只按确认档分，不假装有第二条。</p>

<div id="g52s2" class="flow-h">第 2 步 卖侧不能照搬买侧的成色</div>
<p>667 给一买做了「背驰过猛 / 跌得太急」两条结构判据，差 9.6pp，很好用。直觉上把它镜像到一卖（上涨笔太短 = 涨得太急、面积比太小 = 背驰过猛）应该也行。<b>实测不行</b>：</p>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">卖侧对称判据</td><td style="padding:5px">样本</td><td style="padding:5px">20 根后跌</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">干净（面积比 ≥0.3 且上涨笔 ≥5）</td><td style="padding:5px">1370 点</td><td style="padding:5px">82.6%</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">有瑕（任一触发）</td><td style="padding:5px">730 点</td><td style="padding:5px">79.2%</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px"><b>差</b></td><td style="padding:5px">—</td><td style="padding:5px"><b>3.4pp</b></td></tr>
</table>
<p>只差 3.4pp，过滤掉有瑕（35% 的点）只换 <b>+1.2pp</b>。更麻烦的是它<b>非单调</b>：面积比 0.5~0.6 档只有 77.0%，可 0.6~0.8 档又回到 85.7%；上涨笔 10~15 根 79.3%，15~20 根又 85.9%。
    所以 <b>「卖点的结构成色」这条只能当审计字段，不进卡面、不进指南数字</b>——宁可少一条，也不上一条自己都不知道准不准的。</p>

<div id="g52s3" class="flow-h">第 3 步 旧数字错了多少</div>
<p>661 建这一档时样本只有 340 个点，其中「双确认」只有 <b>48 个</b>。扩样到 2197 点后，三个数字全被修正，而且<b>都是高估</b>：</p>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">档位</td><td style="padding:5px">661 旧值</td><td style="padding:5px">668 扩样真值</td><td style="padding:5px">差</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">双确认</td><td style="padding:5px">97.9%（n=48）</td><td style="padding:5px"><b>88.1%（n=335）</b></td><td style="padding:5px">−9.8pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">只顺势</td><td style="padding:5px">91.1%（n=123）</td><td style="padding:5px"><b>87.5%（n=566）</b></td><td style="padding:5px">−3.6pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">无确认</td><td style="padding:5px">74.7%（n=217）</td><td style="padding:5px"><b>76.7%（n=1199）</b></td><td style="padding:5px">+2.0pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">双确认 + 只顺势（合并）</td><td style="padding:5px">—</td><td style="padding:5px"><b>87.7%（n=901）</b></td><td style="padding:5px">票级 96.5%</td></tr>
</table>
<p>「双确认 97.9%」那个数字曾让人觉得「确认到位就几乎必跌」，实际上<b>大约每 9 次错 1 次</b>，不是 50 次错 1 次。这次把它改成 88.1%，
    并把「双确认」与「只顺势」合并成「有确认 87.7%」——两者只差 0.6pp（88.1 对 87.5），分开写在卡面上会让人误以为差很多。</p>

<div id="g52s4" class="flow-h">第 4 步 越拖越开，不是 20 根才成立</div>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">窗口</td><td style="padding:5px">有确认</td><td style="padding:5px">无确认</td><td style="padding:5px">差</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">5 根</td><td style="padding:5px">98.3%</td><td style="padding:5px">88.8%</td><td style="padding:5px">9.5pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">10 根</td><td style="padding:5px">93.1%</td><td style="padding:5px">82.6%</td><td style="padding:5px">10.5pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px"><b>20 根</b></td><td style="padding:5px"><b>87.7%</b></td><td style="padding:5px"><b>76.7%</b></td><td style="padding:5px"><b>11.0pp</b></td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">40 根</td><td style="padding:5px">84.0%</td><td style="padding:5px">73.0%</td><td style="padding:5px">11.0pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">60 根</td><td style="padding:5px">82.0%</td><td style="padding:5px">70.3%</td><td style="padding:5px">11.7pp</td></tr>
</table>
<p>这是它和一买成色最大的区别：一买成色的差在 20 根最大（9.6pp），到 40/60 根收敛到 4.8/2.9pp；<b>一卖确认档的差从头到尾都在，而且越拖越开</b>。
    分段也同向：熊市 87.0% 对 74.3%（12.7pp）、近期 88.0% 对 78.2%（9.8pp）。稳健性检查：剔除 5 个复权跳变极端点（占 0.2%）后是 87.6% 对 76.7%（10.9pp），几乎不变。</p>

<div id="g52s5" class="flow-h">第 5 步 四个例子</div>
<p>① <b>有确认 + 干净（最强档）</b>：<b>sh600588，2026-01-14 @19.01</b>——点后 2 根跌够 3% 且第 2 根收在当日低位（双确认），面积比 0.961、上涨笔 19 根。
    20 根后 <b>跌 29.8%</b>，60 根后跌 53.6%。这是「确认到位 + 结构没毛病」的标准卖点。</p>
<p>② <b>无确认但照样跌（降档不等于否定）</b>：<b>sh601611，2026-05-11 @14.10</b>——无确认（点后 2 根没跌出 3%），面积比 0.815、上涨笔 6 根。
    20 根后仍跌 <b>29.6%</b>。无确认的意思是「这次不硬」，不是「这次一定错」——24% 的无确认点最后是涨的，反过来 76.7% 还是跌的。</p>
<p>③ <b>卖错的典型（无确认 + 之后的反弹）</b>：<b>sh688012，2026-04-15 @224.37</b>——无确认、结构还是干净的（面积比 0.479、上涨笔 7 根）。
    20 根后 <b>涨 27.0%</b>，60 根后涨 47.0%。这就是「空头没接力、结构再干净也没用」的样子。</p>
<p>④ <b>反例：双确认也照样涨</b>：<b>sz002119，2026-05-27 @26.75</b>——双确认（点后 2 根跌 3% 以上且收在低位）、面积比 1.081、上涨笔 17 根，一切看着都对，
    结果 20 根后 <b>涨 23.5%</b>。这正是「88.1% 不是 97.9%」的现实版：<b>确认是提高概率，不是保证</b>。</p>

<div id="g52s6" class="flow-h">第 6 步 怎么用与两个坑</div>
<p>① <b>怎么用</b>：一卖出现后先看确认档——<b>有确认</b>按计划卖、可分批；<b>无确认</b>只减一半、留观察仓（因为 76.7% 也还是跌的，但错的那 24% 会让你踏空），
    别把「无确认」当「不能卖」，也别把它当「已卖对」。卖侧<b>没有</b>第二条结构判据可用，不要再拿面积比去凑。</p>
<p>② <b>坑 (a)</b>：小样本会把档位数字抬高。661 的「双确认 97.9%」只有 48 个点，扩到 335 个点就掉到 88.1%。任何 <b>n&lt;100</b> 的命中率都只该进指南，不该印在卡面当承诺。</p>
<p>③ <b>坑 (b)</b>：镜像不是免费的。买侧成立的两条判据（背驰过猛、跌得太急）在卖侧只值 3.4pp，而且非单调；
    <b>一条判据在 A 侧成立，不构成它在 B 侧成立的证据</b>——必须重新采样本、重新扫阈值，否则就是拿买侧的经验去卖侧造假。</p>

<div class="toc-return">
  <a href="#g52toc">↑ 本节目录</a>
  <a href="#g51">51 一买成色</a>
  <button data-back="more">← 返回更多</button>
</div>

<h2 id="g53">53 精度还能不能往上抬：卖侧新增「量能」判据（+5.3pp），买侧「跌得狠」判否证</h2>
<div class="flow-toc" id="g53toc" aria-label="精度还能不能抬固定目录">
  <a href="#g53s1">第 1 步 一句话</a>
  <a href="#g53s2">第 2 步 卖侧量能：分档、五窗、票级</a>
  <a href="#g53s3">第 3 步 它不是「有确认」的影子</a>
  <a href="#g53s4">第 4 步 稳健性：哪年失效、哪个板块同向</a>
  <a href="#g53s5">第 5 步 买侧「跌得狠」为什么判否证</a>
  <a href="#g53s6">第 6 步 四个例子与三个坑</a>
</div>

<div id="g53s1" class="flow-h">第 1 步 一句话</div>
<p>669 用 <b>376 票 / 2197 个一卖点</b> + <b>332 票 / 2219 个一买点</b>，把「点当时就能看见」的三类量都测了一遍（周线方向、量能、点前 20 日动能）。
    结论只有一条站住：<b>卖点当天放量的一卖更可能真的跌下来 —— 放量 83.1% 对缩量 77.8%，差 5.3pp，票级差 8.5pp</b>；
    买侧同类的「跌得狠」看似更猛（20 根 6.5pp、60 根 9.8pp），但<b>分年两年反向、沪主板几乎为零</b>，判否证、不上卡面。
    所以「精度还能不能提高」的答案是：<b>卖侧能（+5.3pp，且越拖越开），买侧这一轮没能。</b></p>

<div id="g53s2" class="flow-h">第 2 步 卖侧量能：分档、五窗、票级</div>
<p>量能定义很直白：<b>点当日成交额 ÷ 前 20 日成交额均值</b>。≥1.2 叫放量，&lt;1.2 叫缩量。只用点当日及之前的数据，不含未来。</p>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">当日量能 / 前 20 日均</td><td style="padding:5px">样本</td><td style="padding:5px">20 根后跌</td><td style="padding:5px">票级</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">&lt;0.6（地量）</td><td style="padding:5px">28 点</td><td style="padding:5px">67.9%</td><td style="padding:5px">65.4%</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">0.8~1.2（平量）</td><td style="padding:5px">521 点</td><td style="padding:5px">77~79%</td><td style="padding:5px">~80%</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">1.2~2.0（放量）</td><td style="padding:5px">806 点</td><td style="padding:5px">80.9%</td><td style="padding:5px">~88%</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px"><b>&gt;3.0（巨量）</b></td><td style="padding:5px">271 点</td><td style="padding:5px"><b>89.7%</b></td><td style="padding:5px"><b>93.5%</b></td></tr>
</table>
<p>两头差异很大（67.9% → 89.7%，跨度 21.8pp），但中段有锯齿（0.8~1.2 反而偏低），所以<b>只切一刀 1.2</b>，不搞多档分级。</p>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">窗口</td><td style="padding:5px">放量</td><td style="padding:5px">缩量</td><td style="padding:5px">差</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">5 根</td><td style="padding:5px">93.1%</td><td style="padding:5px">92.2%</td><td style="padding:5px">+0.9pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">10 根</td><td style="padding:5px">88.1%</td><td style="padding:5px">85.1%</td><td style="padding:5px">+3.0pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px"><b>20 根</b></td><td style="padding:5px"><b>83.1%</b></td><td style="padding:5px"><b>77.8%</b></td><td style="padding:5px"><b>+5.3pp</b></td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">40 根</td><td style="padding:5px">79.7%</td><td style="padding:5px">73.3%</td><td style="padding:5px">+6.4pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">60 根</td><td style="padding:5px">77.7%</td><td style="padding:5px">69.7%</td><td style="padding:5px">+8.0pp</td></tr>
</table>
<p>和前两节的判据一样，这是<b>中期信号</b>：5 根几乎没差（0.9pp），到 60 根才 8.0pp。换句话说，放量告诉你「这波空头有量在推」，
    不是「明天就跌」。缩量不等于安全，只是「推不动的概率更高」。</p>

<div id="g53s3" class="flow-h">第 3 步 它不是「有确认」的影子</div>
<p>新增判据最容易犯的错，是把一条已经存在的判据换个名字。所以必须在<b>确认档内部</b>再看一次量能的差：</p>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">确认档</td><td style="padding:5px">放量</td><td style="padding:5px">缩量</td><td style="padding:5px">差</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">双确认</td><td style="padding:5px">89.3%（n=261）</td><td style="padding:5px">83.6%（n=73）</td><td style="padding:5px">+5.7pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">只顺势</td><td style="padding:5px">88.4%（n=422）</td><td style="padding:5px">84.4%（n=141）</td><td style="padding:5px">+4.0pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">无确认</td><td style="padding:5px">77.9%（n=737）</td><td style="padding:5px">74.8%（n=461）</td><td style="padding:5px">+3.1pp</td></tr>
</table>
<p>三档内部量能都还在加分（3.1~5.7pp），说明它<b>和确认档正交</b>，是真正独立的一条。
    （对比 662 的五个价格字段：那五个控住 r2 后基本归零，是 r2 的影子——同样的检验方法，结论相反。）</p>
<p>还要排掉「大盘环境的代理」：放量点在「点后大盘 &lt;−3% / −3~3% / &gt;3%」这三段的占比是 68.7% / 68.1% / 65.5%，几乎持平，
    说明放量不是「大盘正在跌」的同义词。</p>

<div id="g53s4" class="flow-h">第 4 步 稳健性：哪年失效、哪个板块同向</div>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">年份</td><td style="padding:5px">放量</td><td style="padding:5px">缩量</td><td style="padding:5px">差</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">2022</td><td style="padding:5px">83.3%（n=60）</td><td style="padding:5px">85.3%（n=34）</td><td style="padding:5px"><b>−2.0pp（失效）</b></td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">2023</td><td style="padding:5px">83.7%（n=233）</td><td style="padding:5px">78.7%（n=89）</td><td style="padding:5px">+5.0pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">2024</td><td style="padding:5px">81.2%（n=208）</td><td style="padding:5px">74.4%（n=164）</td><td style="padding:5px">+6.8pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">2025</td><td style="padding:5px">77.2%（n=355）</td><td style="padding:5px">76.8%（n=138）</td><td style="padding:5px"><b>+0.4pp（失效）</b></td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">2026</td><td style="padding:5px">87.1%（n=560）</td><td style="padding:5px">79.0%（n=248）</td><td style="padding:5px">+8.1pp</td></tr>
</table>
<p>板块：<b>沪主板 +5.0pp、深主板 +5.0pp</b>（两个大样本板块完全同向）；创业板 +22.2pp（只有 27 点）、科创板 −26.7pp（只有 15 点）样本太薄，不算证据。
    口径上还必须先剔脏点：前复权偶发负价（如 sh600066 2022-04-27 算出 @−0.1）和跳变（|20 根收益| &gt;60%）——卖侧剔了 5 个（0.2%），
    剔前剔后 83.2/77.8 与 83.1/77.8，结论不变；买侧剔了 12 个（含 1 个负价）。</p>
<p><b>结论口径</b>：5 年里 3 年正向 2 年失效 ⇒ 只能当「大概率倾向」，<b>不能当硬门槛</b>；也<b>不做过滤</b>——只留放量要丢 33.2% 的点，
    整体只从 81.4% 抬到 83.1%（+1.7pp），密度损失不值得。</p>

<div id="g53s5" class="flow-h">第 5 步 买侧「跌得狠」为什么判否证</div>
<p>买侧的新候选因子是「<b>点前 20 日跌幅 ≤ −15%</b>」——原文讲一买是趋势末端，直觉上跌得越狠越该买。数字看着很好：</p>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">窗口</td><td style="padding:5px">跌狠（≤−15%）</td><td style="padding:5px">平</td><td style="padding:5px">差</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">5 根</td><td style="padding:5px">96.9%</td><td style="padding:5px">92.9%</td><td style="padding:5px">+4.0pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">10 根</td><td style="padding:5px">84.2%</td><td style="padding:5px">83.9%</td><td style="padding:5px">+0.3pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px"><b>20 根</b></td><td style="padding:5px"><b>82.6%</b></td><td style="padding:5px"><b>76.1%</b></td><td style="padding:5px"><b>+6.5pp</b></td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">60 根</td><td style="padding:5px">72.8%</td><td style="padding:5px">63.0%</td><td style="padding:5px">+9.8pp</td></tr>
</table>
<p>但一拆就散：<b>2023 −1.0pp、2025 −3.0pp</b>，2024 +10.1pp 一年独撑；板块上<b>沪主板只有 +0.6pp</b>（n=118 对 727，是最大样本），
    深主板 +10.2、创业板 +20.3 才有效。更要紧的是它在确认档里<b>方向相反</b>：</p>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">买侧确认档</td><td style="padding:5px">跌狠</td><td style="padding:5px">平</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">两根确认</td><td style="padding:5px">90.5%（n=252）</td><td style="padding:5px">87.8%（n=640）</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">两根没跟上</td><td style="padding:5px"><b>64.5%（n=110）</b></td><td style="padding:5px"><b>69.1%（n=1047）</b></td></tr>
</table>
<p>「两根没跟上」这一档里，跌得狠反而更差 4.6pp。也就是说：跌狠只在「已经确认反攻」时加分，在「还没确认」时是减分项。
    一条判据在子群里反向、在最大板块为零、在两年里失效 —— <b>判否证，只进指南、不上卡面、不改 667 的成色口径</b>。</p>

<div id="g53s6" class="flow-h">第 6 步 四个例子与三个坑</div>
<p>① <b>放量 + 无确认 + 卖对（最强组合的实际样子）</b>：<b>sz002158，2026-07-01 @40.79</b>——当日量能 2.19 倍（巨量），
    确认档是<b>无确认</b>（点后 2 根没跌出 3%），按旧口径这是「只减一半」的情形；但 5 根就跌 9.1%、<b>20 根跌 41.2%</b>、60 根跌 28.8%。放量这条把它从「将信将疑」变成「可以当真」。</p>
<p>② <b>放量也可能卖错（不是保证）</b>：<b>sz002082，2026-03-10 @19.79</b>——量能 2.38 倍（巨量）、只顺势档，一切看着都对，
    结果 20 根后<b>涨 43.8%</b>。83.1% 的意思是每 6 次错 1 次，不是不会错。</p>
<p>③ <b>缩量也能卖对（所以不能过滤）</b>：<b>sz000938，2026-09-22 @34.47</b>——量能 0.78 倍（缩量）、无确认档，按量能这条应该打问号，
    但 20 根后跌了 <b>34.1%</b>、60 根跌 45.4%。这就是「只留放量会丢 33.2% 的点」的真实代价：丢的不全是错的。</p>
<p>④ <b>买侧跌狠的失效实例</b>：<b>sz000004，2026-03-09 @5.07</b>——点前 20 日跌超 20%（跌狠）、两根确认、成色干净，条件全齐，
    20 根后却<b>再跌 26.8%</b>。买侧这条在近期段就是这样一点点散掉的（近期段整体只 +1.7pp）。</p>
<p>⑤ <b>坑 (a)：脏点会把结论吹大</b>。挑例子时撞到 sh600066 2022-04-27 价格为 <b>−0.1</b>（前复权把老价格压成负数）、20 根收益 <b>+455%</b>；
     sz000004 2026-04-13 一根 <b>−86.9%</b>。这类点必须剔：本节的 83.1% / 82.6% 全是剔完 5 个（卖侧）与 12 个（买侧）之后的数字。
     <b>先清洗、再算命中率</b>，否则一个 455% 的点能顶掉好几个反例。</p>
<p>⑥ <b>坑 (b)：负结果也要留档</b>。买侧「跌得狠」这轮没站住，但它的 60 根 9.8pp 很漂亮，很容易被拿去做宣传。
    把它写进指南而不是直接扔掉，是为了下次有人再提这条时，能立刻看到它在哪些子群里反向。</p>
<p>⑦ <b>坑 (c)：判据要问「它是不是已有判据的影子」</b>。量能在三档确认档内部都还加分（3.1~5.7pp）才算独立；
    买侧跌狠在「两根没跟上」里反向，说明它和确认档交互不干净。这一步不做，就会把影子当新发现。</p>

<div class="toc-return">
  <a href="#g53toc">↑ 本节目录</a>
  <a href="#g52">52 一卖确认档</a>
  <button data-back="more">← 返回更多</button>
</div>

<h2 id="g54">54 买侧的第二个判据终于找到了：不是「跌了多少」，是「比这 60 天的平均成本便宜多少」</h2>
<div class="flow-toc" id="g54toc" aria-label="买侧成本区固定目录">
  <a href="#g54s1">第 1 步 一句话</a>
  <a href="#g54s2">第 2 步 换个问法：从「跌幅」到「相对成本」</a>
  <a href="#g54s3">第 3 步 分档、五窗、票级</a>
  <a href="#g54s4">第 4 步 它只是「第二层」：确认档内才加分</a>
  <a href="#g54s5">第 5 步 稳健性与过滤代价</a>
  <a href="#g54s6">第 6 步 六个例子与两个坑</a>
</div>

<div id="g54s1" class="flow-h">第 1 步 一句话</div>
<p>669 试了四个「点当时可见」的买侧因子（跌狠 / 量能 / 周线方向 / 点前动能），<b>全否证</b>。670 换了一个问法：
    不问「最近 20 天跌了多少」，问「<b>相对于这 60 天里买进的人的平均成本，现在便宜到什么程度</b>」。
    这条站住了：<b>点价比前 60 日成交均价（VWAP）低 15% 以上 = 深套区，20 根后涨的概率 84.3%，其余位置只有 74.9%，差 9.4pp</b>。
    但它有个硬限定：<b>只在「两根确认」里加分（92.3% 对 86.2%），在「两根没跟上」里一分不加</b> —— 所以它是买侧的<b>第二层</b>，不是新门槛。</p>

<div id="g54s2" class="flow-h">第 2 步 换个问法：从「跌幅」到「相对成本」</div>
<p>为什么「跌了多少」不行、「便宜多少」行？因为 20 日跌幅会被一次反弹抹平：一只票急跌 20% 再反弹 8%，跌狠这个标签还在，
    但已经没有「深度套牢」的结构了。而 VWAP 是 60 天里所有买家的<span style="font-style:italic">平均持仓成本</span>，
    点价在它下方 15%，意味着<b>这 60 天进场的人整体在亏损</b>——这才是原文讲的「趋势末端、割肉盘出清」的位置。</p>
<p>算法很直白（只用点当日之前的数据）：</p>
<pre style="background:#f7f7f7;padding:8px;font-size:12px;overflow:auto">VWAP60 = Σ(收盘 × 成交量) / Σ(成交量)   取点前 60 个交易日
gap    = 点收盘 / VWAP60 − 1           （负 = 买在成本下方）
门槛   gap ≤ −15%  → 深套区</pre>
<p>它和 669 的「跌狠」(n20) 相关性很高（ρ = 0.859），所以做了四格检验：<b>深套 × 不跌狠 82.4%（n=188）对 不深套 × 不跌狠 75.1%（n=1471）</b>
    —— 控住跌幅后仍有 +7.3pp，说明它测的是另一件事。</p>

<div id="g54s3" class="flow-h">第 3 步 分档、五窗、票级</div>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">点价 / VWAP60 − 1</td><td style="padding:5px">样本</td><td style="padding:5px">20 根后涨</td><td style="padding:5px">票级</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px"><b>≤ −20%（深套）</b></td><td style="padding:5px">205 点</td><td style="padding:5px"><b>86.3%</b></td><td style="padding:5px">94.3%</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">−20~−10%</td><td style="padding:5px">794 点</td><td style="padding:5px">80.5%</td><td style="padding:5px">93.6%</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">−10~0%</td><td style="padding:5px">933 点</td><td style="padding:5px">73.0%</td><td style="padding:5px">87.4%</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">0~10%（已在成本上）</td><td style="padding:5px">102 点</td><td style="padding:5px">71.6%</td><td style="padding:5px">72.4%</td></tr>
</table>
<p>单调、跨度 14.7pp（基线 77.1%）。切一刀 −15%：</p>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">窗口</td><td style="padding:5px">深套 ≤−15%</td><td style="padding:5px">其余</td><td style="padding:5px">差</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">5 根</td><td style="padding:5px">96.6%</td><td style="padding:5px">92.7%</td><td style="padding:5px">+3.9pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">10 根</td><td style="padding:5px">86.7%</td><td style="padding:5px">83.0%</td><td style="padding:5px">+3.7pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px"><b>20 根</b></td><td style="padding:5px"><b>84.3%（n=464 / 229 票）</b></td><td style="padding:5px"><b>74.9%（n=1542 / 316 票）</b></td><td style="padding:5px"><b>+9.4pp</b></td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">40 根</td><td style="padding:5px">74.8%</td><td style="padding:5px">66.5%</td><td style="padding:5px">+8.3pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">60 根</td><td style="padding:5px">75.1%</td><td style="padding:5px">61.5%</td><td style="padding:5px">+13.6pp</td></tr>
</table>
<p>又是<b>中期信号</b>：5 根只差 3.9pp，20 根起跳。票级更能说明性质：<b>20 根 95.1% 对 92.6%（只 +2.5pp，按票重抽 5000 次 95% 区间 −1.6~+6.4，跨 0）；
    60 根 84.9% 对 68.2%（+16.7pp，P(&gt;0)=100%）</b>。也就是说——<b>深套真正兑现的是「三个月」，不是「一个月」</b>。</p>

<div id="g54s4" class="flow-h">第 4 步 它只是「第二层」：确认档内才加分</div>
<p>这是本节最重要的一张表。把确认档当成第一层，深套当成第二层，看它在两层里各值多少：</p>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">第一层（确认档）</td><td style="padding:5px">深套</td><td style="padding:5px">未深套</td><td style="padding:5px">差</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px"><b>两根确认</b></td><td style="padding:5px"><b>92.3%（n=311）</b></td><td style="padding:5px">86.2%（n=557）</td><td style="padding:5px"><b>+6.1pp</b></td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">两根没跟上</td><td style="padding:5px">68.0%（n=153）</td><td style="padding:5px">68.5%（n=985）</td><td style="padding:5px"><b>−0.5pp（无增量）</b></td></tr>
</table>
<p>两档 Wilson 95% 区间：深套 [89.1, 94.9] 对 未深套 [83.1, 88.9]，<b>不重叠</b>，所以 +6.1pp 是真的；
    但「没跟上」里一分不加，所以<b>不能把深套当成独立的门槛</b>。</p>
<p>为什么必须这么写？因为有一个<b>内生性</b>：深套点里 <b>65.0%</b> 本来就是「两根确认」（494 个深套点里 321 个），
    而未深套点只有 <b>35.5%</b>（1678 个里 595 个）。原因不难理解——跌得深的票弹性大，2 根涨 3% 更容易满足。
    如果只报「深套 84.3% 对 74.9%」，就把确认档的功劳算到深套头上去了。</p>
<p>组合起来看，买侧现在的最强一格是：<b>两根确认 × 深套 = 92.3%（n=311 / 193 票）</b>；
    最弱一格是 <b>两根没跟上 × 深套 = 68.0%（n=153 / 123 票）</b>——同样是深套，差了 24.3pp。这就是「第一层决定方向、第二层决定力度」。</p>

<div id="g54s5" class="flow-h">第 5 步 稳健性与过滤代价</div>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">分组</td><td style="padding:5px">深套</td><td style="padding:5px">其余</td><td style="padding:5px">差</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">深主板（最大样本）</td><td style="padding:5px">85.1%（n=281）</td><td style="padding:5px">72.9%（n=811）</td><td style="padding:5px">+12.2pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">沪主板</td><td style="padding:5px">84.1%（n=151）</td><td style="padding:5px">77.7%（n=678）</td><td style="padding:5px">+6.4pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">创业板</td><td style="padding:5px">79.2%（n=24）</td><td style="padding:5px">69.8%（n=43）</td><td style="padding:5px">+9.4pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">科创板</td><td style="padding:5px">75.0%（n=8）</td><td style="padding:5px">70.0%（n=10）</td><td style="padding:5px">+5.0pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">熊市段</td><td style="padding:5px">85.5%（n=372）</td><td style="padding:5px">75.3%（n=1124）</td><td style="padding:5px">+10.2pp</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">近期段</td><td style="padding:5px">79.3%（n=92）</td><td style="padding:5px">73.9%（n=418）</td><td style="padding:5px">+5.4pp</td></tr>
</table>
<p><b>四个板块全为正</b>（含沪主板 +6.4，这点比 669 的「跌狠」好——那条在沪主板只有 +0.6）；
    两个时段也都为正（近期 +5.4，而跌狠在近期只 +1.7）。分年：2022 +10.1 / 2023 +10.7 / 2024 +9.0 / 2026 +8.9（2025 只有 9 个深套点，不算证据）。</p>
<p>阈值敏感度（20 根差）：−10 → +8.5、−12 → +8.3、−15 → +9.4、−18 → +10.0、−20 → +9.8。<b>稳定在 8~10pp</b>，
    取 −15 是为了样本量（464 点）与强度的平衡；取 −25 能到 +14.6，但只剩 79 点。</p>
<p><b>过滤代价</b>：只留深套只保留 23.1% 的点（丢 76.9%），命中率 77.1 → 84.3（+7.2pp）。丢这么多只换 7 个点，
    <b>不划算，所以不过滤</b>，只在卡面显示「深套 / 未深套 + 本档命中率」。</p>

<div id="g54s6" class="flow-h">第 6 步 六个例子与两个坑</div>
<p>① <b>深套买对（最强一格的实际样子）</b>：<b>sz002075，2024-02-06 @2.67</b>——点价比 60 日 VWAP 低 <b>19.6%</b>（深套）、
    两根确认、成色干净，5 根 +8.1%、<b>20 根 +54.4%</b>、60 根 +38.9%。这就是「92.3% 那一格」里的一票。</p>
<p>② <b>深套也可能买错</b>：<b>sz000656，2026-11-18 @0.81</b>——深套 20.0%、两根确认、成色也干净，
    结果 20 根后<b>再跌 32.3%</b>。92.3% 意味着大约每 13 次错 1 次。</p>
<p>③ <b>深套 + 没确认 = 白搭</b>：<b>sz002118，2023-04-21 @1.45</b>——深套 27.0%、但<b>两根没跟上</b>，
    20 根后<b>跌 49.7%</b>。这正是第 4 步那张表里「没跟上 × 深套 68.0%」的活样本。</p>
<p>④ <b>不深套也能买对（所以它不加分 ≠ 不能买）</b>：<b>sh600383，2024-08-28 @3.11</b>——只在 VWAP 下方 10.0%（未深套）、
    两根确认、成色有瑕，20 根却涨了 <b>57.8%</b>。深套只是「概率更高」，不是「不是深套就别买」。</p>
<p>⑤ <b>四个板块都验过</b>：深主板 +12.2、沪主板 +6.4、创业板 +9.4、科创板 +5.0（后两个只有 24 / 8 个深套点，只作旁证）。</p>
<p>⑥ <b>坑 (a)：重复点会把频次吹大</b>。挑例子时发现 <b>sz002118 2023-04-21</b> 出现两次——采集里同一票同日有重复行。
    处理：按「票 + 日期」去重（2207 → <b>2172</b> 点），重算后主结论不变（+9.4pp 与 +9.7pp 只差 0.3pp），但样本数必须用去重后的。</p>
<p>⑦ <b>坑 (b)：不要把「第二层」当「第一层」</b>。如果只报「深套 84.3% 对 74.9%」，会让人以为找到一个和确认档同级的新门槛；
    实际它在没确认时<b>一点不加</b>，而且深套点 65% 本来就是确认点。<b>先问「这条在已有判据内部还活着吗」，再问「它值多少」</b>——
    这是 669 学到、670 用上的一条规矩。</p>

<div class="toc-return">
  <a href="#g54toc">↑ 本节目录</a>
  <a href="#g53">53 一卖量能</a>
  <button data-back="more">← 返回更多</button>
</div>

<h2 id="g55">55 买侧精度再抬一档：把「涨够 3%」拆成三档，强度本身就是信息</h2>
<div class="flow-toc" id="g55toc" aria-label="买侧反攻强度固定目录">
  <a href="#g55s1">第 1 步 一句话</a>
  <a href="#g55s2">第 2 步 为什么不找新因子，而是拆旧判据</a>
  <a href="#g55s3">第 3 步 四档全景（点级 + 票级 + 均值收益）</a>
  <a href="#g55s4">第 4 步 稳健性：这是买侧第一条两条窗口都 100% 的判据</a>
  <a href="#g55s5">第 5 步 成本区与成色在高档里失效</a>
  <a href="#g55s6">第 6 步 六个例子 + 三个被否证的候选因子</a>
</div>

<div id="g55s1" class="flow-h">第 1 步 一句话</div>
<p>前三轮（669/670）一直在找「新因子」，这轮反过来——<b>把原来「点后 2 根涨够 3%」这一刀切成三档</b>：
    <b>3~6% = 确认、6~10% = 强确认、>10% = 强反攻</b>。结果买侧的 20 根命中率从「一刀切 88.4%」变成
    <b>85.1 / 90.5 / 95.4</b>，60 根从 72.8% 变成 <b>65.2 / 77.9 / 88.0</b>，
    均值收益同步从 <b>+8.1% / +13.1% / +18.4%</b> 抬到 <b>+6.6% / +13.7% / +21.6%</b>。
    <b>这是买侧至今第一条两个窗口 bootstrap 都 P(&gt;0)=100% 的判据。</b></p>

<div id="g55s2" class="flow-h">第 2 步 为什么不找新因子，而是拆旧判据</div>
<p>670 的教训写得很清楚：新判据必须回答「在已有判据内部还活着吗」。成本区（vwap60）只在确认档内 +6.1pp、
    没跟上时 −0.5pp，所以只能当第二层。<b>而「反攻有多猛」这件事，恰恰是确认档自己没被用掉的信息</b>：
    原来只有「涨够 3% / 没涨够」两态，3% 与 30% 被当成同一件事。</p>
<p>更关键的是：这轮的四个「新因子」候选（第 2 根放量、收在区间位置、距 2 根最高、第一根涨幅）
    全部是 r2 的影子（ρ 0.48~0.66），控住 r2 后就散了。<b>既然真实信息就在 r2 的强度里，就该把它读出来</b>，
    而不是再造一个相关的因子。这就是「精度的提升不一定来自新指标，也可以来自把已有指标用尽」。</p>
<pre style="background:#f7f7f7;padding:8px;font-size:12px;overflow:auto">r2 = 点后第 2 根收盘 / 买点收盘 − 1      （和原来一样的量，只是不再一刀切）
  r2 &lt;  3%           → 没跟上      20 根 68.5%（n=1135 / 307 票）  60 根 58.1%
  3% &lt;= r2 &lt; 6%      → 确认       20 根 85.1%（n=484 / 243 票）   60 根 65.2%
  6% &lt;= r2 &lt; 10%     → 强确认     20 根 90.5%（n=231 / 163 票）   60 根 77.9%
  r2 &gt;= 10%          → 强反攻    20 根 95.4%（n=153 / 123 票）   60 根 88.0%</pre>

<div id="g55s3" class="flow-h">第 3 步 四档全景（点级 + 票级 + 均值收益）</div>
<p>样本：332 票 / 2219 点，按「票 + 日期」去重并剔除 |20 根收益| &gt; 60% 的前复权脏点后 <b>2172 点</b>，
    其中确认档 <b>916 点 / 294 票</b>。</p>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">档</td><td style="padding:5px">20 根（点）</td><td style="padding:5px">60 根（点）</td><td style="padding:5px">票级 20 / 60</td><td style="padding:5px">均值 20 / 60</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">没跟上 &lt;3%</td><td style="padding:5px">68.5%（1135）</td><td style="padding:5px">58.1%（928）</td><td style="padding:5px">70.0 / 52.0</td><td style="padding:5px">—</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">确认 3~6%</td><td style="padding:5px">85.1%（484）</td><td style="padding:5px">65.2%（397）</td><td style="padding:5px">86.7 / 60.0</td><td style="padding:5px">+8.06% / +6.58%</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">强确认 6~10%</td><td style="padding:5px">90.5%（231）</td><td style="padding:5px">77.9%（195）</td><td style="padding:5px">90.5 / 77.1</td><td style="padding:5px">+13.11% / +13.74%</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px"><b>强反攻 ≥10%</b></td><td style="padding:5px"><b>95.4%（153）</b></td><td style="padding:5px"><b>88.0%（133）</b></td><td style="padding:5px"><b>94.3 / 86.6</b></td><td style="padding:5px"><b>+18.36% / +21.60%</b></td></tr>
</table>
<p><b>20 根跨度 26.9pp、60 根跨度 29.9pp</b>，而且四档的<b>均值收益同步单调</b>（+8.1 → +13.1 → +18.4，
    60 根 +6.6 → +13.7 → +21.6）。这排除了「靠把更多点算成命中来凑高命中率」的可能——
    高命中档的收益也更高，说明它挑的是真正强的反攻。</p>
<p>五窗（三档各自）：</p>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">档</td><td style="padding:5px">5 根</td><td style="padding:5px">10 根</td><td style="padding:5px">20 根</td><td style="padding:5px">40 根</td><td style="padding:5px">60 根</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">确认</td><td style="padding:5px">98.6</td><td style="padding:5px">91.2</td><td style="padding:5px">85.1</td><td style="padding:5px">67.8</td><td style="padding:5px">65.2</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">强确认</td><td style="padding:5px">99.6</td><td style="padding:5px">93.6</td><td style="padding:5px">90.5</td><td style="padding:5px">81.3</td><td style="padding:5px">77.9</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">强反攻</td><td style="padding:5px">98.7</td><td style="padding:5px">94.8</td><td style="padding:5px">95.4</td><td style="padding:5px">90.1</td><td style="padding:5px">88.0</td></tr>
</table>
<p>注意强反攻档 <b>20 根反而比 10 根高（95.4 对 94.8）</b>——不是笔误：这一档的反攻太猛，10 根内先冲高再回抽，
    20 根时又站回去。这也是「别用 5 根论好坏」的又一例。</p>

<div id="g55s4" class="flow-h">第 4 步 稳健性：这是买侧第一条两条窗口都 100% 的判据</div>
<p>按票重抽 5000 次（强反攻 vs 确认）：</p>
<ul>
<li>20 根：中位 <b>+10.24pp</b>，95% 区间 <b>[+5.24, +14.90]</b>，P(&gt;0) = <b>100%</b></li>
<li>60 根：中位 <b>+22.80pp</b>，95% 区间 <b>[+15.27, +29.86]</b>，P(&gt;0) = <b>100%</b></li>
</ul>
<p>对比一下：670 的成本区 20 根 P 只有 88%（区间跨 0），669 的卖侧量能是 20 根 +5.3pp。
    <b>反攻强度是买侧第一个「20 根就站得住」的判据</b>，而且 60 根更强。</p>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">分组</td><td style="padding:5px">强反攻</td><td style="padding:5px">确认</td><td style="padding:5px">Δ20 / Δ60</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">熊市段</td><td style="padding:5px">96.9%（132）</td><td style="padding:5px">87.5%（415）</td><td style="padding:5px">+9.4 / +21.6</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">近期段</td><td style="padding:5px">87.0%（24）</td><td style="padding:5px">75.8%（101）</td><td style="padding:5px">+11.2 / +25.9</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">沪主板</td><td style="padding:5px">96.2%（53）</td><td style="padding:5px">87.3%（214）</td><td style="padding:5px">+8.8 / +15.1</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">深主板</td><td style="padding:5px">94.8%（98）</td><td style="padding:5px">83.5%（282）</td><td style="padding:5px">+11.3 / +28.4</td></tr>
</table>
<p>分年：2023 +4.9 / 2024 +11.9 / 2026 +14.2（20 根）；<b>2022 −0.6 但只有 12 个点</b>，不构成反例。
    四个分组、三个年份、两个时段全部同向，且 60 根全部放大。</p>

<div id="g55s5" class="flow-h">第 5 步 成本区与成色在高档里失效</div>
<p>这条最有意思：670 的成本区、667 的成色，<b>都只在弱档里加分</b>。</p>
<table style="width:100%;border-collapse:collapse;font-size:13px;margin:8px 0">
<tr style="background:#fafafa;color:#666"><td style="padding:5px">档</td><td style="padding:5px">深套</td><td style="padding:5px">未深套</td><td style="padding:5px">干净</td><td style="padding:5px">有瑕</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">确认 3~6%</td><td style="padding:5px">89.2（125）</td><td style="padding:5px">83.8（391）</td><td style="padding:5px">88.1（301）</td><td style="padding:5px">80.9（215）</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">强确认 6~10%</td><td style="padding:5px">93.0（89）</td><td style="padding:5px">89.0（155）</td><td style="padding:5px">89.2（154）</td><td style="padding:5px">92.8（90）</td></tr>
<tr style="border-top:1px solid #eee"><td style="padding:5px">强反攻 ≥10%</td><td style="padding:5px">95.2（107）</td><td style="padding:5px">95.8（49）</td><td style="padding:5px">95.0（103）</td><td style="padding:5px">96.2（53）</td></tr>
</table>
<p>读法：<b>确认档里深套 +5.4pp、干净 +7.2pp；到强反攻档，深套 −0.6pp（95.2 对 95.8）、成色 −1.2pp（96.2 对 95.0）——全部归零</b>。
    这符合直觉：反攻已经猛到 10% 以上时，「买得便宜」和「结构干净」都已经被反攻本身覆盖掉了。
    所以卡面的显示顺序就是 <b>反攻强度 → 成本区 → 成色</b>，越靠前越硬。</p>

<div id="g55s6" class="flow-h">第 6 步 六个例子 + 三个被否证的候选因子</div>
<p>① <b>强反攻买对</b>：<b>sz002895，2024-02-05 @8.85</b>——2 根涨 <b>26.37%</b>（≥10%）、成本区深套 32.5%、成色干净，
    5 根 <b>+30.98%</b>、20 根 <b>+47.59%</b>、60 根 <b>+93.25%</b>。这就是 95.4% 那一档的样子。</p>
<p>② <b>强反攻也会错</b>：<b>sz000656，2026-11-18 @0.81</b>——2 根涨 11.83%、深套 20.0%、成色干净，
    20 根后 <b>−32.26%</b>。95.4% 意味着大约每 21 次错 1 次；<b>强反攻不等于不会亏</b>。</p>
<p>③ <b>强确认的中间态</b>：<b>sz000793，2024-06-04 @0.67</b>——2 根涨 7.32%（6~10%）、深套 36.4%、但有瑕（背驰过猛），
    20 根仍 <b>+52.44%</b>。这一档 90.5%，是「够格加仓但仍要看次级别」的位置。</p>
<p>④ <b>确认档买错（最容易骗人的一格）</b>：<b>sz000877，2024-05-15 @6.17</b>——2 根涨 4.33%（刚过 3% 线）、干净，
    20 根 <b>−15.25%</b>、60 根 <b>−13.80%</b>。<b>「刚好 3%」是最弱的一档，85.1% 里有 15% 是这种。</b></p>
<p>⑤ <b>确认档买对</b>：<b>sz002075，2024-02-06 @2.67</b>——2 根涨 4.05%、深套 19.6%、干净 → 20 根 <b>+54.39%</b>。
    同样是「确认」，4% 与 26% 的实际结果差得很远，这正是分档的意义。</p>
<p>⑥ <b>没跟上也可能大涨（反例，别读成「没确认就别买」）</b>：<b>sh601162，2024-08-27 @2.28</b>——2 根只涨 1.30%，
    20 根却 <b>+57.14%</b>。68.5% 意味着三个里有一个会涨，所以它是「别急着加仓」，不是「必须空仓」。</p>
<p><b>三个被这轮否证的候选因子</b>（都是 r2 的影子，控住 r2 后失效，只进指南不上卡面）：</p>
<ul>
<li><b>第 2 根放量 vol2r</b>（第 2 根量 / 前 20 日均量 ≥1.8）：确认档内看是 +5.8pp，但拆开看——
    3~6% 档里 <b>反向 −4.1pp</b>（81.4 对 85.5）、≥6% 档 60 根 <b>−1.0pp</b>。ρ(vol2r, r2)=0.482，是强反攻的影子。</li>
<li><b>收在区间位置 c2pos</b>（收盘在「点+2 根」高低区间的位置）：>80 档 88.5% 对 60~80 档 87.7%，几乎无差。</li>
<li><b>距 2 根最高 c2hi</b>：各档 86~89%，无单调；<b>第一根涨幅 r1</b> ρ=0.661、<b>第二根续涨 r2v</b> ρ=0.625，
    都在 r2 内部被吸收。</li>
</ul>
<p><b>一个操作口径的坑</b>：分档必须在「点后第 2 根收盘」那一刻做决定，也就是说<b>看到强反攻时已经晚了 2 根</b>。
    所以卡面写的是「确认档 + 强度」，不是「预测强度」——<b>强度是解释力，不是提前量</b>。</p>

<div class="toc-return">
  <a href="#g55toc">↑ 本节目录</a>
  <a href="#g54">54 买侧成本区</a>
  <button data-back="more">← 返回更多</button>
</div>

<h2 id="g56">56 卖侧也照拆：把「跌够 3%」拆成三档，跌得越狠越确认——但有个卖不出去的坑</h2>
<div class="flow-toc" id="g56toc" aria-label="卖侧破位强度固定目录">
  <a href="#g56s1">第 1 步 一句话</a>
  <a href="#g56s2">第 2 步 为什么这次能拆（664 的磨为什么不能）</a>
  <a href="#g56s3">第 3 步 四档全景（点级 + 票级 + 均值收益）</a>
  <a href="#g56s4">第 4 步 稳健性：买侧三档的镜子，但只有一档两条窗口都站住</a>
  <a href="#g56s5">第 5 步 卖侧独有的坑：近一半是跌停板，卖不掉</a>
  <a href="#g56s6">第 6 步 六个例子 + 一个被否证的候选</a>
</div>

<div id="g56s1" class="flow-h">第 1 步 一句话</div>
<p>55 节把买侧「涨够 3%」拆成三档，这节把它<b>照搬到卖侧</b>：921 个有确认的一卖点按「点后 2 根跌幅」
  拆成 <b>3~6% = 确认、6~10% = 强确认、&gt;10% = 强破位</b>。结果：
  <b>20 根 84.4 / 91.2 / 95.0</b>（跨度 10.6pp）、<b>60 根 76.9 / 87.3 / 94.3</b>（跨度 15.8pp）、
  均值收益 <b>+9.2% / +15.1% / +22.9%</b>（20 根）与 <b>+13.4% / +21.7% / +28.4%</b>（60 根）。
  切点直接沿用买侧的 6% / 10%，不做另一套参数——<b>两侧用同一套语言，用户不用记两遍</b>。</p>

<div id="g56s2" class="flow-h">第 2 步 为什么这次能拆（664 的磨为什么不能）</div>
<p>664 试过卖侧的「回踩贴磨」（点后 2 根最低价贴在卖点低点上方 1% 内），结论是不挂卡面：
  磨点里 93% 本来 r2 就没跌够 3%，控住 r2 后 64.1% 对 68.2% 只差 4.1pp，按票重抽区间跨 0。
  ρ(hold2, r2)=0.582 —— 它是 r2 的影子。</p>
<p>这轮的做法反过来：<b>不找影子，直接把 r2 本体拆开</b>。而且卖侧有一个买侧没有的便利：
  「跌幅」本身就是空头强弱的直接读数，不需要另找代理变量。<b>实测也证明它比买侧更干净</b>——
  买侧三档跨度 26.9pp 是含「没跟上档」的（68.5 → 95.4），只比确认档内三档是 85.1 → 95.4（10.3pp）；
  卖侧确认档内三档 84.4 → 95.0 是 10.6pp，<b>两侧在「确认之后的强度」这一层几乎同量级</b>。</p>

<div id="g56s3" class="flow-h">第 3 步 四档全景（点级 + 票级 + 均值收益）</div>
<table>
<tr><th>档</th><th>点后 2 根跌幅</th><th>点数 / 票</th><th>5 根</th><th>10 根</th><th>20 根</th><th>40 根</th><th>60 根</th><th>20 根均值</th><th>60 根均值</th></tr>
<tr><td><b>确认</b></td><td>3~6%</td><td>548 / 257</td><td>97.3%</td><td>90.8%</td><td><b>84.4%</b>（n=531）</td><td>78.9%</td><td>76.9%（n=490）</td><td>+9.17%</td><td>+13.36%</td></tr>
<tr><td><b>强确认</b></td><td>6~10%</td><td>266 / 179</td><td>99.6%</td><td>96.6%</td><td><b>91.2%</b>（n=261）</td><td>90.1%</td><td>87.3%（n=237）</td><td>+15.06%</td><td>+21.68%</td></tr>
<tr><td><b>强破位</b></td><td>&gt;10%</td><td>106 / 82</td><td>100.0%</td><td>96.2%</td><td><b>95.0%</b>（n=100）</td><td>95.7%</td><td>94.3%（n=88）</td><td>+22.90%</td><td>+28.44%</td></tr>
<tr><td>无确认（对照）</td><td>&lt;3%</td><td>1263 / 334</td><td>88.9%</td><td>82.6%</td><td>76.6%</td><td>72.9%</td><td>70.2%</td><td>—</td><td>—</td></tr>
</table>
<p>三件事值得单独说：</p>
<ul>
<li><b>五窗全程同向，越拖越开</b>：5 根只差 97.3 → 100.0（2.7pp，这时都还在跌），
    20 根差 10.6pp，60 根差 17.4pp。<b>档位越高，中期越准 —— 不是短期的噪音</b>。</li>
<li><b>均值收益同步单调</b>（+9.17 → +15.06 → +22.90），说明不是「靠更多命中凑出来的」，
    每一档的「跌多少」也在加深。</li>
<li><b>强破位档 40 根 95.7% 比 20 根 95.0% 还高</b>——这是卖侧特有的「越跌越不回头」；
    买侧对应位置也有类似现象（强反攻 10 根 93.6 对 20 根 95.4 不是单调）。<b>别把 40 根当噪音，它是延迟兑现</b>。</li>
</ul>

<div id="g56s4" class="flow-h">第 4 步 稳健性：买侧三档的镜子，但只有一档两条窗口都站住</div>
<p>票级 bootstrap（5000 次，按票重抽，不是按点，避免同一只票重复计权）：</p>
<ul>
<li><b>强破位 vs 确认</b>：20 根中位 <b>+8.76pp</b>，95% [3.14, 13.99]，<b>P(&gt;0)=99.8%</b>；
    60 根中位 <b>+15.75pp</b>，95% [9.23, 21.91]，<b>P(&gt;0)=100%</b>。</li>
<li><b>强确认 vs 确认</b>：20 根 +4.91pp，95% [<b>−0.15</b>, 10.09]，P(&gt;0)=97.0% —— <b>区间跨 0</b>；
    60 根 +9.22pp，95% [2.84, 15.57]，P(&gt;0)=99.8%。</li>
</ul>
<p><b>所以卡面上「强确认」这一档只是「比确认高 6.8pp」的描述，不该当独立门槛用</b>；
真正能加仓/加速的是<b>强破位</b>这一档（两条窗口都站住）。这一点和买侧不同 ——
买侧 B 档（强确认）两条窗口也都是 100%，卖侧 B 档不成立，<b>不能因为镜像对称就假定它成立</b>。</p>
<p>分组稳健（20 根，强破位 vs 确认）：</p>
<ul>
<li>板块：沪 <b>+12.9pp</b>（95.2 对 82.4）、深 <b>+9.2pp</b>（95.0 对 85.8）、
    创业板 +16.7pp（但只有 6 个点）、科创板 0（3 对 4 个点）——<b>小样本格子只作记录</b>。</li>
<li>分段：熊市 <b>+16.0pp</b>（97.5 对 81.5）、近期 <b>+8.7pp</b>（93.4 对 84.7）。</li>
<li>分年：2022 +10.5 / 2023 +7.6 / 2024 +20.7 / 2025 +16.7 / <b>2026 +7.2</b> —— <b>五年全正</b>，
    这是卖侧判据里少见的（669 的卖侧量能在 2022/2025 会失效）。</li>
<li>切点敏感：把第二刀从 10% 挪到 8% 或 12%，C 档 20 根是 94.1% / 94.7% / 93.6%（按采集口径算），
    第一刀从 3% 挪到 4% 时 A 档从 83.7 升到 87.4、差幅从 11.0 掉到 6.7 —— <b>3% 这一刀不能松</b>。</li>
</ul>

<div id="g56s5" class="flow-h">第 5 步 卖侧独有的坑：近一半是跌停板，卖不掉</div>
<p>这是买侧完全没有的问题，也是这节最该记住的一条。<b>强破位档 106 个点里有 51 个（48.1%，41 只票）
  第 1 根单日跌幅就 ≥ 9.8%</b>，接近一字跌停或秒板，<b>实际上根本卖不出去</b>。</p>
<table>
<tr><th>强破位档拆开看</th><th>点数</th><th>20 根</th><th>60 根</th><th>均值（20 根）</th></tr>
<tr><td>全部</td><td>106</td><td>95.0%（n=100）</td><td>94.3%（n=88）</td><td>+22.90%</td></tr>
<tr><td>可成交（第 1 根 &lt; 9.8%）</td><td>55</td><td><b>94.1%</b>（n=51，51 票）</td><td><b>97.7%</b>（n=44）</td><td>+19.83%</td></tr>
<tr><td>第 1 根已近跌停</td><td>51</td><td>95.9%（n=49）</td><td>90.9%（n=44）</td><td>—</td></tr>
</table>
<p>怎么读这三行：</p>
<ul>
<li><b>结论不是靠「卖在跌停板上」撑着的</b>：剔掉卖不掉的那 51 个，剩下的可成交部分 20 根仍 94.1%，
    60 根反而升到 <b>97.7%</b>（越拖越准）。所以这条判据在「能成交」的子集里更硬。</li>
<li><b>两类点的时间形状不同</b>：跌停那批 20 根 95.9% 但 60 根掉到 90.9%（后来反弹回来）；
    可成交那批 20 根 94.1% 一路升到 60 根 97.7%（越跌越深）。<b>看到 60 根的数字别混着读</b>。</li>
<li><b>这个坑只跟 C 档绑</b>：A 档（3~6%）只有 1/548 = 0.2%、B 档 11/266 = 4.1% 是这种情况。</li>
<li><b>卡面处理</b>：命中这类点时，卡面追加「第 1 根已近跌停，实际卖不出（该档 48.1% 如此）」，
    引擎里对应字段 <b>limitRisk</b>（判断条件就是第 1 根跌幅 ≥ 9.8%）。</li>
</ul>
<p>另外，<b>成色（lv）在卖侧高档同样失效</b>：确认档 86.5（clean）对 79.2（bad）差 7.3pp，
  强确认档 91.6 对 91.2 差 0.4pp、强破位档 95.0 对 93.3 差 1.7pp。
  这和买侧 671 的结论一模一样（成本区/成色只在弱档有边际），<b>高档位把别的因子都吃掉了</b>。</p>

<div id="g56s6" class="flow-h">第 6 步 六个例子 + 一个被否证的候选</div>
<p>全部是真实一卖点（两段日线窗口、376 只票、921 个有确认点里的原样数字；收益为正 = 后面跌了）：</p>
<ol>
<li><b>sz002116 2024-01-31，跌 20.26% → 强破位</b>：第 1 根就跌 11.90%（一字板附近），
    5 根 +52.21%、10 根 +28.15%、20 根 +28.31%、60 根 +19.12%。
    <b>这就是「卖不掉」的典型</b>：判据成立，但成交不了。</li>
<li><b>sz002096 2026-06-05，跌 19.06% → 强破位</b>：第 1 根 11.41%，
    20 根 +35.65%、60 根 +22.40%，成色 clean、双确认。<b>极端但真实的一卖</b>。</li>
<li><b>sh601600 2026-01-29，跌 19.50% → 强破位</b>：成色 bad（结构有脏点）却 60 根 +32.64%。
    <b>说明成色在 C 档不重要</b>——跌得够狠时结构脏不脏都能兑现。</li>
<li><b>sz000651 2025-08-27，跌 6.27% → 强确认</b>：第 1 根只跌 0.02%（几乎平），
    20 根 +14.22%、60 根 +13.18%。<b>B 档的正例，但它只在 60 根上统计站得住</b>。</li>
<li><b>sz000960 2025-12-22，跌 3.28% → 确认档，反着涨</b>：5 根 +3.66% 但 10 根 −11.93%、
    20 根 <b>−30.95%</b>、60 根 −9.11%。<b>A 档最常见的失败形状：先小跌 3 天，然后反手拉 30%</b>。</li>
<li><b>sz002056 2026-07-03，跌 5.74% → 确认档，跌得很深</b>：20 根 +58.51%、60 根 +70.27%。
    <b>A 档的上限很高，只是平均只有 84.4%</b>——档位是概率，不是每笔都准。</li>
</ol>
<p><b>被否证的候选：第 2 根放量 vol2r</b>（第 2 根量 / 前 20 日均量 ≥1.8）。
  整体看它像有效：确认档内 20 根 94.7%（n=57）对 82.3%（n=446），差 12.4pp。
  但按档拆开就散：<b>A 档 60 根 −1.6pp、B 档 60 根 +1.2pp、C 档 60 根 +0.6pp</b> ——
  <b>只有两周的信息，中期归零</b>，和 671 买侧 vol2r 的结论一致。ρ(vol2r, r2)=0.371，仍是跌幅的影子。</p>
<p><b>一个操作口径的坑</b>：三档同样要等「点后第 2 根收盘」才算出来，
  所以<b>看到强破位时已经跌了两天</b>。它的用法不是「这里还能卖」，而是
  <b>「别在这儿抄底」</b>——强破位档后面 20 根有 95% 继续跌、均值 −22.9%。</p>

<div class="toc-return">
  <a href="#g56toc">↑ 本节目录</a>
  <a href="#g55">55 买侧反攻强度</a>
  <button data-back="more">← 返回更多</button>
</div>
<h2 id="g57">57 两个「看不见」的修正：一卖候选为什么这么少，以及「最近一卖」到底是几天前</h2>
<div class="flow-toc" id="g57toc" aria-label="候选可见性固定目录">
  <a href="#g57s1">第 1 步 现象：卡面几乎看不到一卖候选</a>
  <a href="#g57s2">第 2 步 根因：主链路只吃一个背驰配对</a>
  <a href="#g57s3">第 3 步 补扫试过，被质量关否掉（只留审计）</a>
  <a href="#g57s4">第 4 步 真正的修法：给「最近一卖」加上新鲜度</a>
  <a href="#g57s5">第 5 步 卡面三个分支怎么读 + 三个真例子</a>
  <a href="#g57s6">第 6 步 复核、口径与两个坑</a>
</div>

<div id="g57s1" class="flow-h">第 1 步 现象：卡面几乎看不到一卖候选</div>
<p>668、669、672 三轮把卖侧的「确认档 / 量能档 / 破位强度」都做出来了，但它们都挂在<b>候选卡</b>上。
  问题是候选卡里几乎不出现一卖——实测（2024-07~2026-12 日线，800 根/票）：</p>
<table>
  <tr><th>样本</th><th>工程候选里有一卖的票</th><th>当前还活着的一卖候选</th><th>同期原文口径一卖点</th></tr>
  <tr><td>60 票</td><td>4 票（<b>6.7%</b>）</td><td>1 票（1.7%）</td><td>217 个</td></tr>
  <tr><td>200 票</td><td>19 票（<b>9.5%</b>，20 个候选）</td><td>—</td><td>815 个（161 票）</td></tr>
</table>
<p>也就是说：<b>九成以上的看盘日，卡面上根本没有卖侧候选</b>，靠的是卡顶那段「原文口径最近一卖」的披露文字兜底。
  这不是某个判据写错，是<b>识别层的结构问题</b>：能派生候选的背驰配对只有一个。</p>

<div id="g57s2" class="flow-h">第 2 步 根因：主链路只吃一个背驰配对</div>
<p>引擎里 <code>findDivergence</code> 返回的是<b>第一个命中</b>（按 c 段从新到旧扫描，即结构上最近的那一个配对），
  <code>buySellCandidates</code> 只吃这一个 div。于是一卖要同时满足四道门才可能出现在卡上：</p>
<ol>
  <li>这个配对必须是<b>趋势背驰</b>（盘整背驰只产二类点）；</li>
  <li>方向必须是<b>顶背驰</b>（<code>div.dir === "up"</code>）——主配对是底背驰的那天，卖侧候选必然是 0；</li>
  <li>背驰极值必须<b>在中枢 ZG 上方</b>（原文顶背驰要在中枢上方才算离开）；</li>
  <li>结构不能已是下跌趋势、且 DIF 要在 0 轴之上（否则降级成「类一卖」）。</li>
</ol>
<p>四道门本身都来自原文，没有一条是引擎自加的——但「只看一个配对」不是原文的要求，是实现上的取舍。
  日历上前后还有别的合格配对，它们的一类点只进了原文口径点集（<code>buy_sell_raw.points</code>），没进候选集。</p>

<div id="g57s3" class="flow-h">第 3 步 补扫试过，被质量关否掉（只留审计）</div>
<p>先按最直接的想法修：对「最近 24 笔内、力度已衰减且同侧」的其余配对，逐个跑<b>完全相同</b>的工程门槛（最多 3 个配对），
  命中的候选去重后并入。结果与质量关（200 票真行情）：</p>
<table>
  <tr><th>口径</th><th>一卖候选数</th><th>10 根</th><th>20 根</th><th>60 根</th><th>均值 20/60</th></tr>
  <tr><td>主链路（原样）</td><td>9</td><td>87.5%（n=8）</td><td><b>85.7%</b>（n=7）</td><td><b>100%</b>（n=5）</td><td>+6.0 / +11.6</td></tr>
  <tr><td>补扫派生</td><td>11</td><td>70.0%（n=10）</td><td><b>77.8%</b>（n=9）</td><td><b>77.8%</b>（n=9）</td><td>+4.4 / +3.3</td></tr>
</table>
<p>60 票上的可见性只从 4 票涨到 6 票（6.7%→10.0%），<b>换来的却是更弱的候选</b>。
  样本都很小（n=5~9），不能据此定强弱，但足够判定一件事：<b>不该把它当同级候选塞进卡面</b>。
  所以最终只保留审计字段 <code>caliber.hist_scan</code>（补扫了几个配对、命中几条、命中清单前 8 条），
  卡面一条不加——<b>加进去等于拿噪声换曝光</b>。</p>

<div id="g57s4" class="flow-h">第 4 步 真正的修法：给「最近一卖」加上新鲜度</div>
<p>既然候选集补不出来，就要让兜底的披露块说实话。它此前只写「原文口径最近一卖 2024-04-18」，
  用户无法判断那是<b>前两天</b>还是<b>两年前</b>。现在引擎给每个原文口径点挂两个事实字段：
  <code>age_bars</code>（距最新一根 K 线多少根）、<code>age_days</code>（多少个自然日）。</p>
<p>为什么这个字段重要——200 票 161 只「有最近一卖点」的票，按「该票最近一卖点距今天数」统计：</p>
<table>
  <tr><th>距最新</th><th>票数</th><th>占比</th><th>含义</th></tr>
  <tr><td>≤3 根</td><td>6</td><td>3.7%</td><td>才刚出现，20 根兑现窗口刚开头</td></tr>
  <tr><td>≤20 根</td><td>43</td><td>26.7%</td><td>窗口内，还有剩余观察期</td></tr>
  <tr><td>&gt;60 根</td><td><b>88</b></td><td><b>54.7%</b></td><td><b>三个月以前，只能复盘</b></td></tr>
  <tr><td>中位数</td><td>—</td><td>68 根</td><td>一半以上的票，那个「最近一卖」是三个月前的</td></tr>
</table>

<div id="g57s5" class="flow-h">第 5 步 卡面三个分支怎么读 + 三个真例子</div>
<p>披露块现在多一行「距今 N 根（M 个自然日）—— …」，按 age_bars 分三支：</p>
<ol>
  <li><b>≤3 根</b>：「仍在 20 根兑现窗口开头，可当现在的观察点」。
    例：<b>sh603259 2026-12-24</b>，age=2 根，无确认档 —— 刚跌两天，20 根的验证窗口基本没走。</li>
  <li><b>4~20 根</b>：「20 根兑现窗口已走过 N 根、只剩 M 根」。
    例：<b>sh601857 2026-12-23</b>，age=3 根；<b>sh601088 2026-12-21</b>，age=5 根，5 根 −3.15%。</li>
  <li><b>&gt;20 根</b>：「窗口早已走完，只作结构复盘，不能当现在的卖点」。
    例：<b>sh600188 2024-04-18</b>，age=654 根（约两年前），双确认 + 强确认档、20 根 +2.24%、60 根 +17.72% ——
    <b>数字是对的，但它是两年前的一卖，今天看盘不能用它做决定</b>。</li>
</ol>
<p>一句话：<b>新鲜度不改变任何命中率，它只阻止你把历史结论当当下信号用</b>。</p>

<div id="g57s6" class="flow-h">第 6 步 复核、口径与两个坑</div>
<p><b>顺带复核（独立样本，不是新判据）</b>：200 票 / 770 个带确认档的一卖点，
  有确认 20 根 <b>87.3%</b>（n=314）、无确认 <b>78.3%</b>（n=456），差 <b>9.0pp</b>；
  668 用 376 票算的是 87.7% 对 76.7%、差 11.0pp —— 同一方向、同一量级，口径没漂。</p>
<p><b>坑 1：新鲜点的命中率测不出来。</b>距最新 ≤20 根的 45 个点，20 根后续本来就不存在（r20 全空）。
  拿它们算「新鲜是不是更准」，等于用没有兑现窗口的点去证明兑现——这是这批数据上<b>不可测</b>的问题，别硬算。</p>
<p><b>坑 2：补扫的候选不能混进「当下活信号」。</b>卡顶那句「当下活信号 N 条」只统计工程候选；
  如果补扫结果并进 cands，这个计数就会把「半个月前的一个配对派生的历史点」算成当下，语义直接崩。
  这也是把补扫限定在审计字段的另一个理由。</p>

<div class="toc-return">
  <a href="#g57toc">↑ 本节目录</a>
  <a href="#g56">56 卖侧破位强度</a>
  <button data-back="more">← 返回更多</button>
</div>


<h2 id="g58">58 「两根确认 88.3%」量的是哪一天的价格？——追买损耗与周线水位</h2>
<p style="color:#b3261e"><b>本节的周线水位三档已被 §59 撤回</b>（851 票 / 8.6 年复核三档 72.5 / 73.1 / 73.2% 无差）；追买损耗的方向成立、数字被修正为 15.3pp。</p>
<div id="g58toc" class="toc">
<a href="#g58s1">第 1 步 一句话结论</a>
<a href="#g58s2">第 2 步 两种入场时点，同一批点</a>
<a href="#g58s3">第 3 步 三个真例子</a>
<a href="#g58s4">第 4 步 「摸到过」与「到期」是全池的普遍现象</a>
<a href="#g58s5">第 5 步 一买周线水位三档</a>
<a href="#g58s6">第 6 步 复核与两个坑</a>
</div>

<div id="g58s1" class="flow-h">第 1 步 一句话结论</div>
<p>665 那条「一买后 2 根涨够 3% → 20 根兑现 88.3%」，量的是<b>从点当日收盘买入</b>、并且<b>事后按 r2 分组</b>的统计。
它回答的是「涨起来之后回头看，这批点后来怎么样」，<b>不是你今天能不能赚到</b>。</p>
<p>把入场点挪到你真正能下单的那一天——也就是确认发生的那根收盘——同一批点立刻反号：
<b>确认组 20 根只剩 47.2%（均值 −0.28%），没确认的反而 67.6%（均值 +2.91%），差 20.4pp</b>。
差的那 30.8pp 就叫<b>追买损耗</b>：那两根里已经涨掉的 3%，就是你付出去的入场成本。</p>

<div id="g58s2" class="flow-h">第 2 步 两种入场时点，同一批点（536 票 / 一买 394 点）</div>
<table>
<tr><th>一买分组</th><th>点当日买入 20 根</th><th>均值</th><th>确认当日买入 20 根</th><th>均值</th><th>追买损耗</th></tr>
<tr><td>两根确认（n=130 / 68 票）</td><td>78.0%</td><td>+5.47%</td><td><b>47.2%</b></td><td><b>−0.28%</b></td><td><b>−30.8pp / −5.75pp</b></td></tr>
<tr><td>两根没跟上（n=264 / 84 票）</td><td>72.7%</td><td>+3.68%</td><td>67.6%</td><td>+2.91%</td><td>−5.1pp / −0.77pp</td></tr>
<tr><td>一买全部（n=348）</td><td>74.5%</td><td>+4.30%</td><td>60.3%</td><td>+1.78%</td><td>−14.2pp / −2.52pp</td></tr>
</table>
<p>三行是同一批点、同一个 20 根窗口，唯一差别是<b>你在哪一天下单</b>。
确认组之所以在左边那列好看，是因为它被允许「买在还没涨的时候」——那是事后才有的信息。</p>

<div id="g58s3" class="flow-h">第 3 步 三个真例子</div>
<ol>
<li><b>sz000887 2026-11-26</b>（一买，两根确认）：从点当日买 20 根 <b>+19.68%</b>，
但确认这根才买是 <b>−2.78%</b>，损耗 <b>−22.46pp</b>。同一根 K 线，两种读法一个赚两成一个亏三个点。</li>
<li><b>sz000488 2026-11-25</b>（一买，两根确认）：点当日 <b>+9.46%</b> → 确认当日 <b>−12.10%</b>，
损耗 <b>−21.56pp</b>。这是「确认完就掉头」的典型：反攻是真的，但你追的那一下是顶。</li>
<li><b>sz002045 2026-11-23</b>（一买，<b>两根没跟上</b>）：20 根 <b>+37.93%</b> ——
没确认不代表不能涨，它只代表「还没涨」，你的成本没被垫高。</li>
</ol>

<div id="g58s4" class="flow-h">第 4 步 「摸到过」与「到期」是全池的普遍现象</div>
<p>卡面所有「20 根 %」都是<b>持有 20 根到期、收盘价计</b>；「摸到 +3%」是<b>期间最高价曾达到</b>。两者在全池（536 票 / 2324 点）差得很远：</p>
<table>
<tr><th>类型</th><th>有效点 / 出现票</th><th>到期兑现</th><th>摸到 +3%</th><th>摸到 +5%</th><th>到期均值</th></tr>
<tr><td>一买</td><td>348 / 93</td><td>60.3%</td><td>79.3%</td><td>64.9%</td><td>+1.78%</td></tr>
<tr><td>二买</td><td>154 / 84</td><td>54.5%</td><td>83.1%</td><td>64.9%</td><td>+0.98%</td></tr>
<tr><td>三买</td><td>248 / 239</td><td><b>70.6%</b></td><td>94.0%</td><td>83.1%</td><td><b>+5.51%</b></td></tr>
<tr><td>一卖</td><td>791 / 210</td><td>71.2%</td><td>92.8%</td><td>79.9%</td><td>−4.64%</td></tr>
<tr><td>二卖</td><td>489 / 204</td><td>63.8%</td><td>90.4%</td><td>75.9%</td><td>−2.75%</td></tr>
<tr><td>三卖</td><td>116 / 123</td><td>68.1%</td><td>91.4%</td><td>67.2%</td><td>−2.52%</td></tr>
</table>
<p>读法：一买「摸到 79.3% / 到期 60.3%」——中间这 <b>19pp</b> 就是「看得到、吃不到」。
要吃这一口，必须在摸高时止盈；如果死等 20 根到期，你能拿到的只有 60.3%。
三买是唯一「摸到 94% / 到期 70.6% / 均值 +5.51%」三项都最好的类型，这也是它一直排在买侧第一格的实测依据。</p>

<div id="g58s5" class="flow-h">第 5 步 一买周线水位三档（新增）</div>
<p>新挂一个只看点之前信息的字段：<b>周线 DIF / 现价（%）</b>。周线由日线按周一为界合成、MACD 12/26/9，取「点日期之前最后一根已收盘周」，不引入未来数据。</p>
<table>
<tr><th>水位</th><th>区间</th><th>点 / 票</th><th>20 根</th><th>60 根</th></tr>
<tr><td>周线深水</td><td>≤ −2%</td><td>268 / 87</td><td><b>63.1%</b></td><td>49.4%</td></tr>
<tr><td>周线中水</td><td>−2% ~ −0.8%</td><td>46 / 33</td><td>56.5%</td><td>48.1%</td></tr>
<tr><td>周线近翻正</td><td>&gt; −0.8%</td><td>34 / 21</td><td><b>44.1%</b></td><td>46.9%</td></tr>
</table>
<p>单调、跨度 19pp：<b>周线跌得越透，一买越靠得住；周线已经快翻正时出现的一买，多半是反弹末端</b>。
两个真例子：<b>sz002101 2026-11-26</b>（周线 −7.76% 深水）20 根 <b>+42.17%</b>；
<b>sz000423 2026-05-25</b>（周线 +1.18% 近翻正）20 根 <b>−11.48%</b> —— 同一套结构，水位不同，结果反着走。</p>

<div id="g58s6" class="flow-h">第 6 步 复核与两个坑</div>
<p><b>复核（独立扩样）</b>：400 票 / 1884 点时确认组 47.2% 对没跟上 68.8%；扩到 536 票 / 2324 点后是 47.2% 对 67.6%，
方向与量级都没漂。周线三档在 400 票时是 63.1 / 60.0 / 38.1，扩样后 63.1 / 56.5 / 44.1（中水与近翻正各挪了几个点，单调不变）。</p>
<p><b>坑 1：两个口径不能混着引用。</b>本轮同池同口径下，点当日买入只复原到 78.0%，与 665 写的 88.3% 差 10pp ——
差在样本池（665 是 2231 点 / 332 票两段）与「到位」的精确定义。要么都用 88.3（点当日 + 事后分组），要么都用 47.2（确认当日买入），
<b>把 88.3 写在确认组旁边、再拿 47.2 去解释，就会得出相反结论</b>。</p>
<p><b>坑 2：周线水位只在 20 根有效，且「周线多头」不是因子。</b>60 根三档是 49.4 / 48.1 / 46.9，几乎无差。
更要紧的是：三买 210/224 全落在周线 DIF&gt;0、一买 196/210 全落在 DIF&lt;0，
所以「周线 DIF&gt;0 的买点更好（+4.5pp / 60 根 +14pp）」其实是<b>三买 vs 一买 的类型影子</b>，不是独立判据；
卖侧更彻底反向（一卖周线空头 73.3% 对多头 71.9%，+1.4pp，等于没有）。这条已经否证，不要当门槛用。</p>

<div class="toc-return">
<a href="#g58toc">↑ 本节目录</a>
<a href="#g57">57 一卖候选与新鲜度</a>
<button data-back="more">← 返回更多</button>
</div>

<h2 id="g59">59 确认组为什么会先被打止损？——851 票 8.6 年复核与「等回踩」执行规则</h2>
<div id="g59toc" class="toc">
<a href="#g59s1">第 1 步 一句话结论</a>
<a href="#g59s2">第 2 步 样本是怎么翻到三倍的（以及一个必须验证的坑）</a>
<a href="#g59s3">第 3 步 追买损耗复核</a>
<a href="#g59s4">第 4 步 真问题在波动，不在命中率</a>
<a href="#g59s5">第 5 步 等回踩：只给确认组</a>
<a href="#g59s6">第 6 步 撤回一条旧结论 + 一条不能上图的新发现</a>
</div>

<div id="g59s1" class="flow-h">第 1 步 一句话结论</div>
<p><b>「两根确认」组的问题不是「确认后买不涨」，是「确认后买会先跌给你看」。</b>
851 只票、8.6 年、13788 个原文买卖点复核下来：确认组 20 根到期仍有 <b>74.3%</b>（均值 +10.41%），
但期间最低价平均 <b>−6.32%</b> —— 你要按 <b>+5% 止盈 / −3% 止损</b> 去做，<b>69.4% 的点先被打止损</b>，
只有 29.8% 先摸到 +5%，R 期望 <b>−0.59%</b>，是负的。</p>
<p>解法不是「不买」，是「<b>别在确认这根追</b>」：等回踩 1% 再买（3 根内 64.7% 的点能等到），
胜率 48.3%、R 从 −0.59% 修到 <b>+0.90%</b>；等回踩 3%（只有 28.3% 等得到）R 能到 +1.51%。
而「两根没跟上」组正好相反：<b>直接买 R +2.35%，等回踩反而降到 +1.68%</b>，别等。</p>

<div id="g59s2" class="flow-h">第 2 步 样本是怎么翻到三倍的（以及一个必须验证的坑）</div>
<p>腾讯日线接口单次最多给 640 根，过去几年的结论都建在「最近 2.6 年」上。本轮用
<b>按 end 分段取 640 根 → 按日期并集拼接</b> 拿到 2018-05 ~ 2026-12 共 <b>2091 根</b>（8.6 年），
票池也从 536 扩到 <b>900 只</b>（按成交额排序，全市场 5172 只在交易的票里选）。</p>
<p><b>这里有个坑：前复权（qfq）不能分段拼。</b>qfq 的价格基准会随新的分红送股变化，
不同 end 段拿到的 qfq 价格基准不一样，拼起来就在除权票上跳价 ——
第一版数据里 sh600256 出现「点收 0.02、确认收 0.15、到期 +900%」这种明显不可能的记录。
换成<b>后复权（hfq，基准固定在上市首日）</b>后，各段重叠日 <b>0 处差异</b>（实测 sh600256 / sz300300 / sh600843 全部 0.000）。</p>
<p>还要证明换复权方式不会改变结构判定：同一票、同一段 640 根，分别用 qfq 与 hfq 跑引擎，
<b>买卖点数量与日期完全一致</b>（sh600256 5/5、sh600000 6/6、sz300300 3/3、sz002045 7/7、sh601398 1/1）——
因为两种复权只差一个常数因子，分型、笔、中枢、背驰都不受影响。</p>

<div id="g59s3" class="flow-h">第 3 步 追买损耗复核（674 的结论被修正，方向没变）</div>
<p>674 用 536 票 / 2.6 年得出「确认组到期只剩 47.2%」。851 票 / 8.6 年复核，<b>到期命中回到 74.3%</b>，
所以「确认后买不涨」这个说法要撤回 —— 短样本赶上了 2025 年末那波回撤。</p>
<table class="tbl">
<tr><th>一买分组</th><th>点当日买 20 根</th><th>确认当日买 20 根</th><th>追买损耗</th><th>期间最低均值</th><th>样本</th></tr>
<tr><td>两根确认</td><td>89.6%（+16.76%）</td><td><b>74.3%（+10.41%）</b></td><td><b>15.3pp / 6.36pp</b></td><td><b>−6.32%</b></td><td>1101 点 / 295 票</td></tr>
<tr><td>两根没跟上</td><td>73.8%（+7.22%）</td><td>71.5%（+6.82%）</td><td>2.3pp / 0.40pp</td><td>−4.29%</td><td>1307 点 / 298 票</td></tr>
<tr><td>一买全部</td><td>81.0%（+11.58%）</td><td>72.8%（+8.46%）</td><td>8.2pp / 3.12pp</td><td>—</td><td>2408 点 / 340 票</td></tr>
</table>
<p>读法：确认组的「点当日买」89.6% 几乎就是 665 写的 88.3% —— 那个数字没说错，它量的是<b>点那一天</b>的价格；
把入场挪到你能下单的确认日，损耗 15.3pp 是真的，但还没到「不能买」的程度。</p>

<div id="g59s4" class="flow-h">第 4 步 真问题在波动，不在命中率</div>
<p>同一批 1101 个确认点，换成 <b>「20 根内先到 +5% 还是先到 −3%」</b> 的口径（同根两者都触发算止损，保守）：</p>
<table class="tbl">
<tr><th>入场方式</th><th>先到 +5%</th><th>先到 −3%</th><th>R 期望</th></tr>
<tr><td>确认当日直接买</td><td>29.8%</td><td><b>69.4%</b></td><td><b>−0.59%</b></td></tr>
<tr><td>等回踩 1%（3 根内，64.7% 等到）</td><td>48.3%</td><td>50.7%</td><td>+0.90%</td></tr>
<tr><td>等回踩 2%（43.1% 等到）</td><td>52.2%</td><td>47.6%</td><td>+1.18%</td></tr>
<tr><td>等回踩 3%（28.3% 等到）</td><td><b>56.4%</b></td><td>43.6%</td><td><b>+1.51%</b></td></tr>
</table>
<p>止损放宽到 +8%/−5%（更贴合 A 股日内波动）后结论更明显：直接买 R +1.58%，回踩 1% → +3.10%，
回踩 2% → +3.35%，回踩 3% → +3.92%。<b>无论止损设多紧，等回踩都更好</b>，说明这不是参数凑出来的。</p>
<p><b>真例子（sh600843 2024-01-23）</b>：点收 13.95，确认收 15.52（已经贵了 11%）。
确认当日买进，20 根内最低跌到 −35.63%（2024 年初小盘股流动性危机），−3% 止损早就被打掉；
而第 3 根出现回踩、收在 14.69，从那里买进去反而先摸到了 +5%。
同一段行情、同一个点，差别只在「你哪一根买」。</p>
<p>对照 <b>sz300300 2024-01-23</b>（确认收 23.63、期间最低 −35.51%、第 3 根回踩到 22.78 买入后止盈）、
<b>sz002918 2024-01-23</b>（确认收 36.38、最低 −25.23%、第 2 根回踩 35.36 后止盈）——
三个都是同一天、同一类流动性冲击，直接追全部被打止损，等 1~3 根回踩全部改成先止盈。</p>

<div id="g59s5" class="flow-h">第 5 步 等回踩：只给确认组，别给没跟上组</div>
<table class="tbl">
<tr><th>分组</th><th>直接买 R</th><th>回踩 1%</th><th>回踩 2%</th><th>回踩 3%</th></tr>
<tr><td>两根确认</td><td>−0.59%</td><td>+0.90%（等到 64.7%）</td><td>+1.18%（43.1%）</td><td>+1.51%（28.3%）</td></tr>
<tr><td>两根没跟上</td><td><b>+2.35%</b></td><td>+1.68%（47.1%）</td><td>+2.32%（19.1%）</td><td>+2.27%（7.0%）</td></tr>
</table>
<p>「没跟上」组直接买就是最好的选择：它没被抬高入场价，<b>等回踩只会把 62.8% 的胜率摊薄</b>。
所以卡面上这条提示<b>只挂在确认组</b>，不会在没跟上组误导你去等。</p>
<p>对照 <b>sh603122 2025-10-13</b>（没跟上组，确认收 6.92，20 根内最低只有 −1.73%、到期 +197.83%）——
这种票如果你非要等回踩 1%，很可能根本等不到，行情直接走了。</p>

<div id="g59s6" class="flow-h">第 6 步 撤回一条旧结论 + 一条不能上图的新发现</div>
<p><b>撤回：一买周线水位三档（674 的 §58 第 5 步）。</b>851 票 / 8.6 年复核，
点级 <b>72.5 / 73.1 / 73.2%</b>（深水 / 中水 / 近翻正），票级 <b>76.4 / 72.7 / 76.0%</b> ——
跨度只有 0.7pp、且不单调，674 那条「63.1 → 56.5 → 44.1 单调下降」是 640 根短样本 + 2025 年末回撤叠加出来的。
现在卡面上这一行只保留「大级别位置」的说明，不再当预测档用。</p>
<p>为什么会被骗：674 的样本只覆盖 2024-05 ~ 2026-12，正好把「周线已翻正 → 反弹末端」这类点集中在同一段行情里；
样本拉长到 8.6 年、跨越 2018 熊市 / 2020 结构牛 / 2022 熊市 / 2024 流动性冲击之后，三档就没差了。
<b>这是本轮最重要的教训：任何「单调递减」的档位，都要先问一句「我的样本跨了几个市场周期」。</b></p>
<p><b>新发现（暂不上图）：大盘 20 日跌幅是比周线强得多的择时因子。</b>
一买在「上证指数 20 日跌超 5%」时：点级 <b>84.1%</b>、票级 <b>87.2%</b>（294 票，均值 +11.28%）；
指数 20 日涨超 5% 时只有 <b>63.1% / 62.6%</b>，跨度 24.6pp。而且逐年稳定：
2022 年 91.3% 对 65.3%（+26.0pp）、2023 年 84.9% 对 67.6%（+17.3pp）、2024 年 88.7% 对 75.4%（+13.3pp）、
2026 年 66.7% 对 51.4%（+15.3pp），只有 2025 年差距小（88.4% 对 79.3%）。
控制个股自身跌幅后仍然单调（个股跌超 15% 内：指跌超 5% 89.4% vs 指跌 0~5% 73.2%），
不是「个股超跌」的马甲。</p>
<p>真例子：<b>sz300085 2024-09-18</b>（上证 20 日 −6.10%）一买到期 <b>+232.88%</b>；
<b>sh688048 2024-09-18</b>（同日）到期 +100.06%。</p>
<p><b>为什么暂不上卡面</b>：引擎只拉个股 K 线，没有指数数据源，硬塞会变成「静态写死的建议」。
本轮把它写进这里当择时指南：<b>大盘 20 日跌超 5% 的时候，一买值得看；大盘 20 日已经涨超 5% 的时候，
一买要先怀疑（63.1% 只比抛硬币好一点）。</b></p>

<div class="toc-return">
<a href="#g59toc">↑ 本节目录</a>
<a href="#g58">58 追买损耗与周线水位（含本轮撤回说明）</a>
<button data-back="more">← 返回更多</button>
</div>

<h2 id="g60">60 大盘择时：上证 20 日跌幅比周线水位强得多——但只能作提示</h2>
<div id="g60toc" class="toc">
<a href="#g60s1">第 1 步 一句话</a>
<a href="#g60s2">第 2 步 四档数据（851 票 / 8.6 年）</a>
<a href="#g60s3">第 3 步 为什么这次可信</a>
<a href="#g60s4">第 4 步 为什么只提示、不上概率</a>
</div>

<div id="g60s1" class="flow-h">第 1 步 一句话</div>
<p><b>一买在大盘跌得狠的时候更值钱，在大盘已经涨上去的时候几乎只有抛硬币的水平。</b>
上证指数点前 20 日跌超 5%，一买 20 根到期 <b>84.1%</b>（点级）/ <b>87.2%</b>（票级）；
指数 20 日涨超 5%，只剩 <b>63.1% / 62.6%</b> —— 跨度 <b>24.6pp</b>，是全软件最大的单因子跨度。</p>

<div id="g60s2" class="flow-h">第 2 步 四档数据（851 票 / 8.6 年）</div>
<table class="tbl">
<tr><th>上证 20 日涨幅</th><th>点级</th><th>票级</th><th>均值</th></tr>
<tr><td>&lt; −5%（大盘超跌）</td><td><b>84.1%</b>（n=709）</td><td><b>87.2%</b>（294 票）</td><td>+11.28%</td></tr>
<tr><td>−5% ~ 0（大盘偏冷）</td><td>69.2%（n=1084）</td><td>71.1%（292 票）</td><td>+8.08%</td></tr>
<tr><td>0 ~ +5%（大盘偏暖）</td><td>67.0%（n=466）</td><td>69.7%（195 票）</td><td>+5.44%</td></tr>
<tr><td>&gt; +5%（大盘过热）</td><td>63.1%（n=149）</td><td>62.6%（115 票）</td><td>+7.29%</td></tr>
</table>
<p>票级去重（一只票多点只算一次）后梯度更大，说明不是「某几只票在同一段行情里刷点刷出来的」。</p>

<div id="g60s3" class="flow-h">第 3 步 为什么这次可信</div>
<p>674 的周线水位三档被 §59 撤回，教训是「短样本里的单调最会骗人」。这条因子过了三道检验：</p>
<p><b>① 逐年同向</b>：2022 年 91.3% 对 65.3%（+26.0pp）、2023 年 84.9% 对 67.6%（+17.3pp）、
2024 年 88.7% 对 75.4%（+13.3pp）、2026 年 66.7% 对 51.4%（+15.3pp）；只有 2025 年差距小（88.4% 对 79.3%，+9.1pp）。
8 个年份里没有一年反向。</p>
<p><b>② 控制个股自身跌幅后仍单调</b>（排除「大盘跌 = 个股也跌」的同义反复）：</p>
<table class="tbl">
<tr><th>个股 20 日涨幅</th><th>指数 &lt; −5%</th><th>指数 −5~0%</th><th>指数 0~+5%</th></tr>
<tr><td>&lt; −15%</td><td><b>89.4%</b>（n=264）</td><td>71.7%（n=272）</td><td>73.2%（n=41）</td></tr>
<tr><td>−15~−8%</td><td>82.5%（n=251）</td><td>64.3%（n=308）</td><td>70.9%（n=86）</td></tr>
<tr><td>−8~0%</td><td>81.6%（n=163）</td><td>72.1%（n=398）</td><td>63.1%（n=176）</td></tr>
</table>
<p>反过来看也一样：指数超跌那一档里，个股跌得越狠越好（89.4 / 82.5 / 81.6 / 64.5），
说明两个因子各自有增量，不是同一个东西换了个名字。</p>
<p><b>③ 指数 MA60 位置同向</b>：个股跌超 15% 的列里，指数低于 MA60 达 3% 时 87.7%，不低时 58.2%。</p>
<p><b>真例子</b>：<b>sz300085 2024-09-18</b>（上证 20 日 −6.10%）一买到期 <b>+232.88%</b>；
<b>sz300253 2025-01-13</b>（−6.81%）到期 +89.86%。
<b>反例</b>：<b>sz301141 2026-06-08</b>（−6.29%）到期 <b>−22.37%</b> —— 因子抬高的是概率，不是保证。</p>

<div id="g60s4" class="flow-h">第 4 步 为什么只提示、不上概率</div>
<p>卡面这一行写的是「大盘择时」，并且明确标了 <b>只作择时参考，不改本点概率</b>。三个原因：</p>
<p><b>① 指数不在结构里</b>：引擎判买卖点只看个股的笔、段、中枢、背驰。把这个数字乘进概率，等于把「大盘状态」
混进一个原本只描述个股结构的数，用户没法反推它从哪来。</p>
<p><b>② 数据是外挂的</b>：指数序列由 app.js 单独预热（上证日线，两段 640 根拼约 6 年，缓存 6 小时），
写进 <code>window.__MKT</code>；<b>拉不到就什么都不挂</b> —— 卡面不出现这一行，绝不拿空值凑一档概率。
点日期早于指数序列起点时同样不挂（普通 HTML 页面首次加载、缓存过期又断网时会看到这种情况）。</p>
<p><b>③ 它回答的是「现在该不该看一买」，不是「这个一买有多好」</b>：
大盘超跌时（84.1%）值得多看几个一买候选；大盘过热时（63.1%）看到一买要先怀疑，别把反弹当反转。
真要下手，仍然按 §59 的入场纪律走：确认组别追、等回踩 1~3 根。</p>

<div class="toc-return">
<a href="#g60toc">↑ 本节目录</a>
<a href="#g59">59 确认组为什么会先被打止损</a>
<button data-back="more">← 返回更多</button>
</div>

<h3 id="g61">61 别人发来的缠论公式，怎么判断能不能用</h3>
<div id="g61toc" class="toc">
<b>本节目录</b>
<a href="#g61s1">61.1 先看坏消息：一份 2.5 万字的「自动画笔 + 画中枢 + 标买卖点」公式</a>
<a href="#g61s2">61.2 六条闸（前三条是硬闸，过不了就别用）</a>
<a href="#g61s3">61.3 真数据怎么打脸：三个买点全部跑不赢随机买</a>
<a href="#g61s4">61.4 最后怎么处理这份公式：吸收什么、不吸收什么</a>
<a href="#g61s5">61.5 软件里在哪看：战法页 ③ 外部战法体检</a>
</div>

<h4 id="g61s1">61.1 先看坏消息：一份 2.5 万字的「自动画笔 + 画中枢 + 标买卖点」公式</h4>
<p>2026-12-29 收到一份通达信公式（25,008 字符，变量 <code>X_1</code>~<code>X_199</code> 加一堆中文输出名，
声称「缠论自动画线、自动画中枢、自动标买卖点」）。它<b>确实在画这些东西</b>：分型、笔、中枢箱体、
一买二买三买全都画出来了，图上看着很像那么回事。</p>
<p>但「画出来了」和「画对了」是两件事。逐条对照原文之后，结论是：
它画的分型、笔、中枢<b>方向对</b>，买卖点<b>完全不成立</b>——而且它的买卖点用一个会「反悔」的函数算的，
今天看到的「一买」，明天新 K 线一到就可能消失。</p>
<p>这一节把整个判断过程固定成六条闸。以后别人再发公式、战法、指标，照这六条查一遍就知道能不能用；
战法页的 ③ 已经把前三条编进程序，外部战法自动同步进来时会先过一遍闸。</p>

<h4 id="g61s2">61.2 六条闸（前三条是硬闸，过不了就别用）</h4>
<p><b>闸一：有没有未来函数。</b>名单固定这九个：
<code>ZIG / PEAK / PEAKBARS / TROUGH / TROUGHBARS / BACKSET / REFX / BARSNEXT / FILTERX</code>。
它们的共同点是「要用到后面才发生的 K 线」。最典型的是 <code>ZIG(3,10)</code>：按 10% 转折画折线，
只要后面反向走够 10%，它就把<b>前一个拐点挪位置</b>。后果是：你昨天截图上的「一买」，
今天打开可能已经跑到另一根 K 线上去了。用这种函数做回测，胜率想多高就能多高，因为它偷看了未来。</p>
<p><b>这份公式怎么踩的</b>：它的三类买卖点全部建立在
<code>PL5:=ZIG(3,5)</code>、<code>PL10:=ZIG(3,10)</code>、<code>PL20:=ZIG(3,20)</code> 上，
另外还有 <code>VAR13~VAR18</code> 用 <code>ZIG(3,22/51/72)</code>。换言之：整张图的买卖点都是「折线折了几次」。</p>
<p><b>闸二：买卖点是不是数拐点。</b>原文的三个买点有明确定义：
一买 = 下跌趋势的<b>最后一个中枢之后出现背驰</b>；二买 = 一买之后第一次回调<b>不破前低</b>；
三买 = 价格离开中枢后<b>回抽不再回到中枢里（不破 ZG）</b>。它们靠的是「中枢位置 + 背驰」，
不是「第几次转折」。这份公式的写法是：</p>
<ul>
<li>「一买」＝ 20% 底与 10% 底在<b>同一根 K</b> 同时拐头（<code>EN3 AND ZTJZ10=1</code>）</li>
<li>「二买」＝ 上行段里第 <b>2</b> 次 10% 向上拐（<code>EN2 AND PL20&gt;REF(PL20,1) AND ZTJZ10=2</code>）</li>
<li>「三买」＝ 第 <b>3</b> 次 5% 向上拐（<code>EN1 AND PL10&gt;REF(PL10,1) AND ZTJZ5=3</code>）</li>
</ul>
<p>这三个条件跟「最后一个中枢」「背驰」「不破前低」「不破 ZG」一条都对不上。它是折线语法，不是缠论语法。</p>
<p><b>闸三：有没有背驰与中枢判据。</b>这份公式通篇没有一个 <code>MACD</code>、没有一个面积比、
没有一句背驰判断（它算了一个 <code>VAR19:=EMA(C,2)-EMA(C,150)</code>，算完就扔在那儿没参与任何标记）；
二买三买也没有用中枢上下沿（ZG/ZD）定义。硬闸一过、二过、三过不了，这份公式就只能当参考线看。</p>
<p><b>闸四：中枢定界写的是哪一种。</b>原文第 20 课给了三段定界；这份公式用的是化简式：
<code>ZG = min(前两段高点)</code>、<code>ZD = max(前两段低点)</code>。本引擎在 v1.60.62 用真实日线比过两种写法：
按化简式，<code>600733</code> 的日线会碎成 <b>22 座中枢</b>（区间被放大，本该一段的走势被切成很多段），
所以引擎坚持用三段一般式 <code>[max(三段低), min(三段高)]</code>。这一条不是错，是「口径不同、后果更糙」。</p>
<p><b>闸五：笔有没有满足三规范。</b>笔至少 5 根 K、笔内不含包含关系、端点必须取区间极值。
这份公式用 <code>LLV/HHV</code> 取端点，近似成立；但它的包含处理只判「高低同向创新」，
没有做严格方向合并（向上取高高、向下取低低）。遇到连续包含，笔端点会被画到错误的那根 K 上——
图上看不出来，用它数中枢就会数错。本引擎这部分是硬校验（<code>enforcePenRule3</code>），不通过直接改端点。</p>
<p><b>闸六：能不能对历史信号复现。</b>前面五条是看代码，第六条只能靠真数据：
把信号在历史上某一天标出来，往后跑 20 根看结果。这条不做，前五条过了也只是「看起来对」。下面就是这一步的结果。</p>

<h4 id="g61s3">61.3 真数据怎么打脸：三个买点全部跑不赢随机买</h4>
<p>口径：120 只票 × 640 根<b>前复权日线</b>（2022-01 ~ 2026-12，腾讯行情），
把 <code>ZIG</code> 实现成「反向走 pct% 才确认转折、<b>确认当根就出信号</b>」的无未来版
（这样对它最公平：不让它偷看未来，也不额外扣它分），复刻它的三类买卖点，统一测 <b>20 根到期收盘收益</b>。</p>
<table>
<tr><th>口径</th><th>样本数</th><th>20 根胜率</th><th>平均收益</th></tr>
<tr><td>随机买（每 5 根取一点）</td><td>14,160</td><td>53.7%</td><td>+4.35%</td></tr>
<tr><td>本引擎一买（原文口径：中枢 + 背驰）</td><td>13</td><td><b>69.2%</b></td><td><b>+17.55%</b></td></tr>
<tr><td>这份公式「一买」（20% 底 + 10% 底同步）</td><td>45</td><td>44.4%</td><td>+1.64%</td></tr>
<tr><td>这份公式「二买」（10% 第 2 次拐）</td><td>425</td><td>45.2%</td><td>+1.24%</td></tr>
<tr><td>这份公式「三买」（5% 第 3 次拐）</td><td>538</td><td>48.3%</td><td>+4.48%</td></tr>
</table>
<p>读法：<b>先看随机买那行</b>（53.7%）——这是「什么都不懂、闭眼买」的水平。
这份公式的三个买点分别是 44.4% / 45.2% / 48.3%，<b>三个都在随机买之下</b>，平均收益也比随机买低。
也就是说：按它的标记下手，比不看标记乱买还差一点。</p>
<p>顺便看本引擎自己的一买：69.2%（+17.55%），比随机买高 15.5 个百分点——样本只有 13 个，
不能当稳定结论（原因见 §57：真一买本来就少），但方向上至少是站住的。
这类「少而准」的点不能靠扩大标记数量来放大，一放大就掉到 50% 附近，这也是这份公式掉下来的原因。</p>

<h4 id="g61s4">61.4 最后怎么处理这份公式：吸收什么、不吸收什么</h4>
<p><b>符合原文、但引擎早已有的（不重复造）：</b></p>
<ul>
<li>包含处理的方向：向上取高高、向下取低低 —— 引擎 <code>mergeInclusionWithMap</code> 已实现</li>
<li>分型：顶分型/底分型 + 高低同向创新 —— 引擎 <code>findFeatureFractal</code> 已实现</li>
<li>笔端点取区间极值 —— 引擎笔构造已实现，且带三规范硬校验</li>
<li>中枢三段定界 —— 引擎 <code>buildPivotsSeg</code> 已实现，且比这份公式的化简式更严（见闸四）</li>
</ul>
<p><b>不符合原文、不进引擎的：</b>ZIG 数拐点的三类买卖点、没有背驰判据、二买三买不含中枢定义。
这几条搬进引擎只会把现有的一买（69.2%）稀释成 45% 左右。</p>
<p><b>吸收的正确部分：</b>把「怎么一眼看出这类公式不能用」做成程序——即下面这六条闸的前三条，
写成 <code>auditFormulaText()</code>，挂在外部战法自动同步的入库口。这样别人再发类似公式过来，
不用每次人肉读 2.5 万字：程序先判「不可用」，并在战法页如实标出来。</p>

<h4 id="g61s5">61.5 软件里在哪看：战法页 ③ 外部战法体检</h4>
<p>位置：<b>战法页 → 「①b 战法与记录 · 别人的每天自动到」→ ③ 外部战法体检</b>（高级授权可见）。</p>
<p>每条外部战法显示三种结论之一：</p>
<ul>
<li><b>［不可用］</b>红字：命中未来函数（并列出是哪一个），或买卖点靠数拐点。只作笔记，
<b>不进扫描器、不参与胜率统计</b>——绝不让它污染你的战法命中分布与真实胜率。</li>
<li><b>［谨慎］</b>黄字：没有未来函数，但缺背驰或缺中枢判据。想用就自己补齐判据，再用真实行情单独验。</li>
<li><b>［过闸］</b>绿字：无未来函数且有中枢/背驰判据 ——<b>但闸门只查「可不可信」，不担保赚钱</b>，胜率仍要自己验。</li>
</ul>
<p>体检只读文本、不改任何既有判据，也不改动本地自定义战法的解析口径。
换句话说：它只是在你收东西的时候多站一道岗。</p>
<p><b>一句话</b>：公式能画出来 ≠ 公式能用。三条硬闸（没有未来函数、买卖点来自背驰+中枢、有中枢定义）
过不了，画得再漂亮也只能当参考线。</p>

<div class="toc-return">
<a href="#g61toc">↑ 本节目录</a>
<a href="#g60">60 大盘择时</a>
<button data-back="more">← 返回更多</button>
</div>

<h3 id="g62">62 复盘页的「明日观察清单」：把判断写成能判对错的命题</h3>
<div id="g62toc" class="toc">
<b>本节目录</b>
<a href="#g62s1">62.1 一份好复盘好在哪：五件事，缺一件就只是流水账</a>
<a href="#g62s2">62.2 只吸收方法，数字全部用我们自己的真实行情重算</a>
<a href="#g62s3">62.3 真数据表：三个「今日状态」× 四个可判定事件</a>
<a href="#g62s4">62.4 软件里在哪看：复盘页 ④，四条命题 + 次日自动结算</a>
<a href="#g62s5">62.5 一个具体例子：12-25 建单，12-28 结算</a>
</div>

<h4 id="g62s1">62.1 一份好复盘好在哪：五件事，缺一件就只是流水账</h4>
<p>2026-12-29 收到一份别人做的大盘复盘（手机长截图，约 1.4 万像素高，七节：指数 / 情绪 / 板块 /
机构多空单 / 基差 / 龙虎榜资金 / 明日观察清单）。这份东西值得看的地方不在结论对不对，而在<b>它怎么说话</b>：</p>
<ul>
<li><b>一、结论先行，而且明说「不是什么」。</b>开头一句「整体判断：缩量磨底、弱势整理，<b>不是启动</b>」。
只说是「磨底」容易被人读成「要涨了」，加一句「不是启动」才把话堵死。</li>
<li><b>二、先交代口径，再给数字。</b>原文：「先交代口径。今天当月 IF2701/IC2701 的持仓继续缩，
机构仓位已基本搬到季月 2703，<b>所以看 2703 的前 20 才有意义</b>」；还专门提醒「会员席位是期货公司代客汇总，
<b>不等于</b>机构自营方向；套保盘不能读成看空」。没有这句，后面那张净空 4.45 万手的表就会被人当利空直接用。</li>
<li><b>三、主动点破最容易读错的地方（反事实解读）。</b>「今天是双向减仓，空头减得更多……
<b>这是空头在下跌中获利平仓，不是多头在建仓，别读成转多信号</b>」。</li>
<li><b>四、分清「一致项」和「唯一例外」。</b>「四个品种全部空头占优，合计净空 4.45 万手」是硬的一致项；
「<b>IC 是唯一净空扩大的</b>」单独拎出来——例外比一致更能说明结构在往哪偏。</li>
<li><b>五、末尾给带数值的观察清单（可证伪）。</b>「跌破 3545 且量能不放，下探 3500 一带的概率上升；
站回 3562 以上才算把短期均线修回来」「若继续缩到 1.1 万亿以下，任何反弹都是无效反弹；
若回到 1.25 万亿以上并伴随涨停数回升，才有『地量见地价』的讨论资格」。当天收盘 3553.67、最低 3545.27、
两市 11,346 亿——这些阈值第二天全部可以打勾或打叉。</li>
</ul>
<p>前四件事是写法，好抄；第五件事是<b>能力</b>：它要求你每天给出一组能被明天判对错的命题。
所以我们只把第五件做成了程序，前四件做成这套程序的话术。</p>

<h4 id="g62s2">62.2 只吸收方法，数字全部用我们自己的真实行情重算</h4>
<p>它给的那些数字（11,346 亿、跌停 60 家、净空 4.45 万手、基差 -63.8 点）只能说明那一天，
抄进软件里第二天就过期，而且没法验证。所以本轮一个数字都没搬，全部用真实指数日线重算：</p>
<ul>
<li><b>数据</b>：上证 <code>sh000001</code> + 深证 <code>sz399001</code> 日线，腾讯日线接口，
成交额取原始第 8 列（万元），样本 <b>2018-05-30 ~ 2026-12-25，共 2083 个交易日</b>（
<code>tools/_v678_stat.py</code>、<code>_v678_stat2.py</code>）。</li>
<li><b>口径校验</b>：2026-12-28 这根算出来两市 <b>11,346.1 亿</b>、收 3553.67、最低 3545.27，
与那张截图里的「成交 11,346 亿、收 3553.67、今天低点 3545.27」<b>逐个对上</b>——先证明数据是同一份，
再谈结论。</li>
<li><b>四个可判定事件</b>（都能在次日收盘后一条 SQL 式比较判掉）：
E1 明日成交额 &lt; 今日；E2 明日收盘 &gt; 今日收盘；E3 明日最低 &lt; 今日最低；E4 明日收盘 &lt; 明日 5 日线。</li>
<li><b>三个「今日状态」</b>：量能处近 250 日的分位档（≤10% / ≤20% / 20~80% / ≥80%）、
5 日线位置（上方 / 刚跌破第 1 日 / 连续 2 日在下方）、是否跌破前一日最低。</li>
</ul>
<p>三个状态维度交叉会切出几十个小格子、每个格子样本只剩几十条，统计上没法用。
所以按<b>主效应</b>分三张表，每张表每格都给 n；<b>n &lt; 30 一律不给概率</b>，卡面写「样本不足」，绝不拿 5 条样本编一个百分比。</p>

<h4 id="g62s3">62.3 真数据表：三个「今日状态」× 四个可判定事件</h4>
<p><b>表一 · 按量能分位</b>（事件列都是「次日发生的概率」）</p>
<table class="flow-tab">
<tr><th>今日量能</th><th>n</th><th>E1 明日更缩量</th><th>E2 明日收阳</th><th>E3 明日破今日低</th><th>E4 明日仍压 5 日线下</th></tr>
<tr><td>≤ 近 250 日 10% 分位（地量）</td><td>270</td><td>41.9%</td><td><b>46.7%</b></td><td><b>66.7%</b></td><td><b>66.7%</b></td></tr>
<tr><td>≤ 近 250 日 20% 分位</td><td>414</td><td>45.7%</td><td>47.1%</td><td>60.6%</td><td>64.5%</td></tr>
<tr><td>20% ~ 80% 区间</td><td>1128</td><td>53.4%</td><td>52.8%</td><td>48.8%</td><td>46.9%</td></tr>
<tr><td>≥ 近 250 日 80% 分位（放量）</td><td>541</td><td>56.2%</td><td>52.1%</td><td>45.1%</td><td>38.1%</td></tr>
</table>
<p><b>表二 · 按 5 日线位置</b></p>
<table class="flow-tab">
<tr><th>今日位置</th><th>n</th><th>E1</th><th>E2</th><th>E3</th><th>E4</th></tr>
<tr><td>收在 5 日线上方</td><td>1081</td><td>50.0%</td><td>50.6%</td><td>39.5%</td><td>24.8%</td></tr>
<tr><td><b>刚跌破第 1 日</b></td><td>268</td><td>64.9%</td><td>48.9%</td><td><b>73.1%</b></td><td><b>75.0%</b></td></tr>
<tr><td>连续 2 日在下方</td><td>734</td><td>51.9%</td><td>53.8%</td><td>57.6%</td><td>72.6%</td></tr>
</table>
<p><b>表三 · 按是否跌破前一日最低</b></p>
<table class="flow-tab">
<tr><th>今日</th><th>n</th><th>E1</th><th>E2</th><th>E3</th><th>E4</th></tr>
<tr><td>跌破前一日最低</td><td>514</td><td>65.2%</td><td><b>55.3%</b></td><td>71.0%</td><td><b>82.3%</b></td></tr>
<tr><td>未跌破</td><td>1569</td><td>48.4%</td><td>50.3%</td><td>43.4%</td><td>36.9%</td></tr>
</table>
<p>四条拿真数据换来的、和常见说法相反的结论：</p>
<ul>
<li><b>「地量见地价」在我们这个样本里不成立。</b>量能掉到近 250 日最低 10% 分位后，5 日累计收益均值
<b>-0.158%</b>（n=266），而全样本是 <b>+0.060%</b>；次日收阳只有 46.7%，比全样本 51.5% 还低。
地量之后更容易的是<b>继续破低</b>（66.7%）和<b>继续压在 5 日线下</b>（66.7%）。</li>
<li><b>跌破 5 日线最危险的是第 1 天，不是越跌越危险。</b>破位第 1 日次日再破今日低 73.1%；
到连续第 2 日反而降到 57.6%——跌势开始钝化，但「仍压在 5 日线下」还有 72.6%。</li>
<li><b>破位不等于继续跌。</b>跌破前一日最低之后，次日收阳 55.3%，<b>高于</b>没破位的 50.3%。
所以「破位了赶紧砍」在指数层面不成立（个股不一样，别混）。</li>
<li><b>缩量的阳线不算强。</b>收阳但量能环比缩 10% 以上的日子（n=180），次日收阳 52.8% 但均值 -0.052%，
5 日胜率只有 50.0%——涨了，但没量托着。</li>
</ul>

<h4 id="g62s4">62.4 软件里在哪看：复盘页 ④，四条命题 + 次日自动结算</h4>
<p>位置：<b>复盘页 → 点「生成复盘」→ ④ 明日观察清单（可判定）</b>。生成时会先把指数日线拉下来算今日状态，再出四张卡：</p>
<ul>
<li><b>定调一句 + 若干句「不是什么」</b>。例如今天（2026-12-28）输出的是「弱势整理，跌势在钝化但还没修复」，
后面跟三句否定，每句都挂真实概率：不是「地量见地价」（同类地量 270 次次日收阳仅 46.7%）、
不是「马上就反弹」（72.6% 仍压在 5 日线下）、也不是「破位就一定继续跌」（破位样本次日收阳 55.3%）。</li>
<li><b>四条可判定命题</b>，每条只有「指标 + 阈值 + 判据」：明日两市成交额是否更小 / 明日收盘能否站上今日收盘 /
明日最低是否跌破今日最低 / 明日收盘是否仍在 5 日线下。每条旁边标着<b>同类历史命中率与样本量</b>，
命中率只是「同类状态下过去发生的频率」，不是对明天的预测。</li>
<li><b>次日自动结算</b>。下一个交易日收盘后再打开这一页，程序把昨日那四条逐条判命中/未中，
并累计到本机台账（<code>chan_rv_fc_v1</code> / <code>chan_rv_fc_stat_v1</code>，只在本机，不上传）。</li>
<li><b>口径守卫</b>。量能优先取「两市合计」（上证 + 深证）；深证取不到时降级「上证单市」，并把口径写在卡面。
如果建单时是两市、结算时只拿到单市，<b>这一条直接不判</b>并注明原因——宁可空着，也不拿两个口径硬比。</li>
<li><b>数据不凑</b>。指数日线取不到（腾讯 → 新浪 → 东财三路都空）时，这一块直接写「取不到，这次生成不了」，
不拿假数据生成一张看起来正常的清单。</li>
</ul>

<h4 id="g62s5">62.5 一个具体例子：12-25 建单，12-28 结算</h4>
<p>用真实日线走一遍。2026-12-25 收盘时程序算出的状态：收 <b>3557.74</b>、最低 <b>3555.59</b>、
两市 <b>12,265 亿</b>、5 日线 <b>3589.48</b>、量能处近 250 日 <b>0.8%</b> 分位、已破前一日最低、
连续 2 日在 5 日线下。于是当天生成的四条命题是：</p>
<ul>
<li>E1 明日两市成交额会不会比今日更小（今日 12,265 亿）——同类 41.9%（地量档，n=270）</li>
<li>E2 明日收盘能不能站上今日收盘 3557.74 ——同类 55.3%（今日破前一日最低，n=514）</li>
<li>E3 明日最低会不会跌破今日最低 3555.59 ——同类 57.6%（连续 2 日在 5 日线下，n=734）</li>
<li>E4 明日收盘会不会仍在 5 日线（今 3589.48）下方——同类 82.3%（n=514）</li>
</ul>
<p>下一交易日 2026-12-28 的真实结果是：收 <b>3553.67</b>、最低 <b>3545.27</b>、两市 <b>11,346 亿</b>、
5 日线 <b>3575.36</b>。逐条判：</p>
<table class="flow-tab">
<tr><th>命题</th><th>阈值</th><th>12-28 实际</th><th>判定</th></tr>
<tr><td>E1 量能更小</td><td>&lt; 12,265 亿</td><td>11,346 亿</td><td><b>命中</b></td></tr>
<tr><td>E2 站上今日收盘</td><td>&gt; 3557.74</td><td>3,553.67</td><td>未中</td></tr>
<tr><td>E3 跌破今日最低</td><td>&lt; 3,555.59</td><td>3,545.27</td><td><b>命中</b></td></tr>
<tr><td>E4 仍在 5 日线下</td><td>&lt; 3,575.36</td><td>3,553.67</td><td><b>命中</b></td></tr>
</table>
<p>四条判中三条。这就是这套东西的用法：不是为了「预测明天涨跌」（那做不到），
而是<b>让每天说的话第二天必须接受检验</b>，日积月累你才知道自己哪一类判断靠得住、哪一类应该闭嘴。
本机累计命中率就在复盘页 ④ 的最后一行。</p>
<p><b>一句话</b>：复盘的价值不在写得多长，而在每一句都能被明天判对错。这张截图最值钱的是最后那节观察清单，
前六节都是它的论据。</p>

<div class="toc-return">
<a href="#g62toc">↑ 本节目录</a>
<a href="#g61">61 别人发来的缠论公式，怎么判断能不能用</a>
<button data-back="more">← 返回更多</button>
</div>

<h3 id="g63">63 盘面结构三件：情绪 / 资金 / 期指基差</h3>
<div id="g63toc" class="toc">
<b>本节目录</b>
<a href="#g63s1">63.1 先划边界：只做拿得到真数据的三块，做不通的直接写「不做」</a>
<a href="#g63s2">63.2 三张真数据表（121 日 / 15 日 / 111 日）</a>
<a href="#g63s3">63.3 四个和常识相反的结论</a>
<a href="#g63s4">63.4 软件里在哪看：复盘页 ⑤，三条命题 + 次日结算</a>
<a href="#g63s5">63.5 一个具体例子：12-28 建单，12-29 用真数据判</a>
<a href="#g63s6">63.6 口径守卫：这一块最容易出错的地方（都是本轮真踩过的）</a>
<a href="#g63s7">63.7 资金为什么最后变成「量能」：浏览器跨域的真实边界</a>
<a href="#g63s8">63.8 现货历史被限流时，怎么还兜得住「今日基差」</a>
<a href="#g63s9">63.9 线上五次实拍踩出的五种失败模式（症状 → 真因 → 修法）</a>
</div>

<h4 id="g63s1">63.1 先划边界：只做拿得到真数据的三块，做不通的直接写「不做」</h4>
<p>上一节（§62）只做了指数自己的价量四事件。但一份像样的大盘复盘还有三块结构数据：
<b>今天多少家涨停（情绪）、主力资金净流入多少（资金）、股指期货贴水多少（基差）</b>。
这三块的好处是<b>都有公开接口、都能在次日收盘后自动判对错</b>，所以值得做进程序。</p>
<p>坏处是接口非常容易失效。本轮先把每条路都真跑了一遍，能用才写代码：</p>
<ul>
<li><b>能用</b>：东财涨停池 <code>getTopicZTPool</code>（支持 JSONP，浏览器直接取）；东财上证资金流
<code>fflow/kline/get</code>（返回 121 个交易日、每日 6 列）；新浪期指日线 <code>InnerFuturesNewService.getDailyKLine</code>
（季月 2703 各 111 根、当月 2701 各 26 根）；新浪指数日线 <code>CN_MarketDataService.getKLineData</code>
（且收盘后就含当日那根，腾讯 <code>newfqkline</code> 收盘后一段时间仍只到昨天）。</li>
<li><b>做不通，所以不做</b>：全市场快照 <code>clist/get</code>（三个备用主机全部 RemoteDisconnected）；
跌停池 <code>getTopicDTPool</code> 与炸板池 <code>getTopicZBPool</code>（<code>data</code> 恒为 null）；
资金流 <code>fflow/daykline/get</code>（持续断连）；中金所日行情 CSV（三个路径都返回 HTML，所以
<b>「前 20 会员净空 4.45 万手」这一块不做</b>）；同花顺 <code>funds</code>（401）。</li>
</ul>
<p>这里有条原则值得写进指南：<b>接口不通的那一块，宁可在卡面上写「取不到」，也不要拿相近的数字顶上。</b>
比如「封板率 73%」需要炸板池，炸板池拿不到——我们就不做封板率，只做<b>涨停股里曾炸板的占比</b>
（同一个池子里自带的 <code>zbc</code> 字段能算），并在卡面上把这个差别写明。</p>

<h4 id="g63s2">63.2 三张真数据表（121 日 / 15 日 / 111 日）</h4>
<p>口径先说清楚：资金与基差都是<b>上证</b>口径（<code>1.000001</code>）；涨停池是<b>东财这一家</b>的口径，
与别人复盘的「涨停家数」可能差 ST / 新股 / 北交所，所以卡面必须标出来。</p>
<p><b>表一 · 主力净额之后会怎样</b>（东财上证资金流，2026-07-06 ~ 2026-12-29，n=120 个次日样本）</p>
<table class="flow-tab">
<tr><th>今日主力状态</th><th>n</th><th>次日主力更流入</th><th>次日上证收阳</th></tr>
<tr><td>全样本</td><td>120</td><td><b>45.0%</b></td><td>—</td></tr>
<tr><td>今日净流出（任意额度）</td><td>85</td><td>—</td><td>52.9%</td></tr>
<tr><td>今日净流出 ≥ 100 亿</td><td>59</td><td>—</td><td><b>57.6%</b></td></tr>
<tr><td>今日大幅净流入</td><td>18</td><td>—</td><td>55.6%</td></tr>
</table>
<p><b>表二 · 涨停家数之后会怎样</b>（东财涨停池，只能回溯 15 个交易日：2026-12-09 ~ 12-29）</p>
<table class="flow-tab">
<tr><th>指标</th><th>12-28</th><th>12-29</th></tr>
<tr><td>涨停家数 tc</td><td>44</td><td><b>60</b>（近 15 日分位 95%）</td></tr>
<tr><td>最高连板</td><td>3</td><td><b>4</b></td></tr>
<tr><td>涨停股中曾炸板占比</td><td>34.1%（15/44）</td><td><b>50.0%</b></td></tr>
<tr><td>行业首位</td><td>通用设备 4</td><td>汽车零部 7 / 软件开发 7</td></tr>
<tr><td>次日涨停更多（命题）</td><td colspan="2">50.0%，n=14 —— <b>样本不足，卡面不给概率</b></td></tr>
</table>
<p><b>表三 · 季月四品种等权贴水</b>（IF/IC/IH/IM 2703 期货收盘 − 对应现货收盘，2026-07-20 ~ 12-29，n=111）</p>
<table class="flow-tab">
<tr><th>合约（12-28 收盘对账）</th><th>期货</th><th>现货</th><th>基差</th><th>贴水率</th></tr>
<tr><td>IF2703（沪深300）</td><td>3836.2</td><td>3899.96</td><td><b>-63.8</b></td><td>-1.63%</td></tr>
<tr><td>IC2703（中证500）</td><td>6184.4</td><td>6311.96</td><td>-127.6</td><td>-2.02%</td></tr>
<tr><td>IH2703（上证50）</td><td>2703.8</td><td>2748.94</td><td><b>-45.1</b></td><td>-1.64%</td></tr>
<tr><td>IM2703（中证1000）</td><td>5770.6</td><td>5897.71</td><td><b>-127.1</b></td><td>-2.16%</td></tr>
<tr><td>IF2701（当月）</td><td>3883.4</td><td>3899.96</td><td><b>-16.6</b></td><td>-0.42%</td></tr>
</table>
<p>上面四行加粗的数字和那份人工复盘<b>逐位对上</b>，说明数据是同一份、算法是同一套。
唯一不同的是 IC2703：我们 <b>-127.6（-2.02%）</b>，人工写 <b>-131.6</b>——差在取价时点（对方像是盘中快照，
我们统一取收盘）。这种差别<b>不调和，只在代码注释里声明</b>，因为混两个口径比差 4 个点更危险。</p>
<p>季月等权贴水 111 日的区间是 <b>-5.40% ~ -1.65%</b>：12-29 的 -1.65% 正好是<b>区间最浅的那一端</b>，
所以卡面上「深度分位」写的是 <b>100%</b>——含义是「近 111 日里 100% 的交易日都比今天更深」，
即<b>今天是对冲最退的一天</b>。</p>

<h4 id="g63s3">63.3 四个和常识相反的结论</h4>
<ul>
<li><b>「主力流出就必跌」不成立，而且流出得越狠，次日反而越容易收阳。</b>今日净流出后次日收阳 52.9%（n=85），
净流出 ≥ 100 亿时升到 <b>57.6%</b>（n=59）；反而大幅净流入之后次日收阳只有 55.6%（n=18）。
<b>资金流是结果，不是原因</b>——大跌那天主力必然流出，把「流出」当卖出信号用，等于在跌完之后才卖。</li>
<li><b>「贴水变浅 = 机构看多」是误读。</b>贴水只反映对冲与套保成本（谁在买期货空单），
会员席位是代客汇总，不等于机构自营方向。今天的 100% 分位只说明<b>跨季对冲在退</b>，
它既不是买点也不是卖点，所以卡面上这句话被写成「口径提醒」，不给概率。</li>
<li><b>「涨停多就有主线」在这 15 天里没有证据。</b>次日涨停家数更多的概率 50.0%，n=14——
纯随机水平，而且样本量远不够。所以这一条在卡面上写「样本不足」，<b>连百分比都不印</b>。</li>
<li><b>贴水最陡的时候不是最危险的时候。</b>季月贴水落在历史最深 20%（≤ -4.80%）之后，次日上证均值
<b>-0.043%</b>、收阳 56.5%（23 次）——几乎是平的。这条 n 也不到 30，只作观察，不进概率。</li>
</ul>

<h4 id="g63s4">63.4 软件里在哪看：复盘页 ⑤，三条命题 + 次日结算</h4>
<p>位置：<b>复盘页 → 生成复盘 → ⑤ 盘面结构（真数据：情绪 / 资金 / 期指基差）</b>。
一次点「联网刷新盘面数据」会打 9+1 个请求：1 条上证指数日线、4 条现货指数（沪深300 / 中证500 / 中证1000 / 上证50）、
5 条期指日线（IF/IC/IH/IM 2703 + IF2701）、1 条资金流，外加补最近 9 日的涨停池（池只能回溯 15 日，
所以取到就<b>按日永久缓存在本机</b>，用得越久样本越长，上限 120 天）。</p>
<ul>
<li><b>定调一句 + 若干句「不是什么」</b>，每句都挂真实概率或口径说明。今天（2026-12-29）输出的是
「贴水已回到历史最浅一档、涨停家数又在高分位——对冲在退、情绪偏热，这种组合最容易一根放量冲高后回落」，
后面跟三句否定：不是「主力流出就必跌」（同类 85 次，次日收阳 52.9%）、
不是「贴水变浅=机构看多」（这一条是口径提醒，不是概率）、
不是「涨停多就有主线」（14 个次日样本，样本不足不给概率）。</li>
<li><b>三条可判定命题</b>：F5 明日主力净额会不会比今日更流入（今日 -7.1 亿，同类 45.0%，n=120）；
F6 明日涨停家数会不会多于今日（今日 60 家，样本不足 n=14）；F7 明日季月平均贴水会不会比今日更深
（今日 -1.65%，同类 46.4%，n=110）。</li>
<li><b>次日自动结算</b>：下一个交易日收盘后打开这一页，程序把昨天那三条逐条判命中/未中，
累计写本机台账（<code>chan_rv_mk_v1</code> / <code>chan_rv_mk_stat_v1</code>，只在本机，不上传）。</li>
<li><b>单飞 + 60 秒缓存</b>：连点刷新不会打十次网络，同一个 60 秒窗口内复用上一次结果。</li>
<li><b>取不到就不出数</b>：三块都拿不到时卡面只写一句「这三块要靠外网接口，取不到就不出数——不拿旧数字凑」，
不生成一张看起来正常的清单。</li>
</ul>

<h4 id="g63s5">63.5 一个具体例子：12-28 建单，12-29 用真数据判</h4>
<p>2026-12-28 收盘时程序算出的状态：上证收 <b>3553.67</b>、主力净额 <b>-46.88 亿</b>、涨停 <b>44</b> 家、
最高 3 板、季月等权贴水 <b>-1.86%</b>（IF -63.8 / IC -127.6 / IH -45.1 / IM -127.1）。
当天生成的三条命题与阈值：</p>
<ul>
<li>F5 明日主力净额会不会 &gt; -46.88 亿 ——同类 45.0%（n=120）</li>
<li>F6 明日涨停家数会不会 &gt; 44 家 ——样本不足（n=14）</li>
<li>F7 明日季月等权贴水会不会深于 -1.86% ——同类 46.4%（n=110）</li>
</ul>
<p>2026-12-29 的真实结果：主力 <b>-7.12 亿</b>（近 121 日分位 69%）、涨停 <b>60</b> 家（近 15 日分位 95%）、
最高 4 板、季月等权贴水 <b>-1.65%</b>（比昨天<b>更浅</b>）。逐条判：</p>
<table class="flow-tab">
<tr><th>命题</th><th>阈值</th><th>12-29 实际</th><th>判定</th></tr>
<tr><td>F5 资金更流入</td><td>&gt; -46.88 亿</td><td>-7.12 亿</td><td><b>命中</b></td></tr>
<tr><td>F6 涨停更多</td><td>&gt; 44 家</td><td>60 家</td><td><b>命中</b></td></tr>
<tr><td>F7 贴水更深</td><td>&lt; -1.86%</td><td>-1.65%</td><td>未中</td></tr>
</table>
<p>三条判中两条，本机台账随即变成「资金 1/1 · 情绪 1/1 · 基差 0/1」。注意 F7 <b>未中恰恰是有信息量的</b>：
昨天已经是最浅一档，今天还能更浅——说明这轮对冲退出还没结束，这比「猜涨猜跌」有用。</p>

<h4 id="g63s6">63.6 口径守卫：这一块最容易出错的地方（都是本轮真踩过的）</h4>
<ul>
<li><b>涨停池只能回溯 15 个交易日。</b>再往前拉 <code>tc</code> 恒为 0，最初有 42 天全静默失败。
所以程序只在 15 日窗口内补历史，其余靠本机按日缓存慢慢积累——这也是 F6 样本只有 14 而 F5/F7 有 100+ 的原因。</li>
<li><b>收盘后不同数据源给的「今天」不一样。</b>腾讯日线在收盘后一段时间仍只到昨天，新浪已经含今天那根。
所以指数改「新浪优先、腾讯兜底」，否则「今日基差」会被算成昨天，三步结算全错。</li>
<li><b><code>isFinite(null) === true</code> 是这一轮最阴的坑。</b>概率为 null（样本不足）时，卡面印出「null%」；
更糟的是深度分位为 null 时会被当成「最陡」而触发「贴水最陡档」的定调。修法是一个显式判空助手
<code>rvMkHas(v){ return v !== null &amp;&amp; v !== undefined &amp;&amp; isFinite(v); }</code>，
所有可能为 null 的量都走它。</li>
<li><b>Python 里 <code>%</code> 格式化和 URL 里的 <code>%20</code> 会打架。</b>用 <code>'...symbol=%s' % sym</code>
遇到 <code>var%20__mkSn=</code> 就抛 <code>unsupported format character '_'</code>，脚本静默中断、
夹具只抓一半。地址一律改成字符串拼接。</li>
<li><b>两个口径不能硬比。</b>建单时是收盘价、结算时只拿到盘中价，这一条就<b>不判</b>并注明原因；
IC2703 差 4 个点也照此处理——写在注释里，不写进数字里。</li>
</ul>
<p><b>一句话</b>：情绪、资金、基差三块都不预测方向，它们只回答「今天这个状态，历史上同类之后发生过什么、多少次」。
把这些写成第二天必须判对错的命题，日子久了才知道哪一块真的有用。</p>

<h4 id="g63s7">63.7 资金为什么最后变成「量能」：浏览器跨域的真实边界</h4>
<p>63.1 里写着「东财上证资金流 <code>fflow/kline/get</code> 能用」——这句只在 <b>Python</b> 里成立。同一个地址放进浏览器，
<b>两条路都死</b>：

<ul>
<li><b>普通 fetch</b>：push2his 不返回 <code>Access-Control-Allow-Origin</code>，控制台一行 <code>Failed to fetch</code>，读不到一个字节。</li>
<li><b>脚本标签（JSONP）</b>：这条接口<b>不认 <code>cb</code></b>。加了 <code>&amp;cb=__mkEm1</code> 它照样吐纯 JSON，
浏览器把它当 JS 执行 → 顶层就是个对象字面量 → 语法错误，变元永远是 undefined，最后只能等 15 秒超时。</li>
</ul>

<p>顺带把其它通道也试了一遍，全部不通：新浪 <code>MoneyFlow.ssi_ssfx_flzjtj</code> 返回 <code>null</code>、
<code>quotes.sina.cn</code> 的 <code>MoneyFlow.*</code> 回 <code>Service not valid</code>、东财数据中心
<code>datacenter-web</code> 没有大盘资金这个报表（<code>报表配置不存在</code>）、同花顺 <code>d.10jqka.com.cn</code> 403。

<p>于是改口径：<b>F5 用上证日线的成交量（新浪 <code>volume</code> 字段），全部在本机自己算，一个预置数字都不用。</b>
算三样东西：240 日分位、5 日 / 20 日均量与量比、以及「次日成交量比今天更高」的历史频率。
12-29 的真值：今日 <b>401.0 亿</b>（新浪原值 40,097,869,800 ÷ 1e8）、<b>近 240 日分位 3%</b>、
5 日均 388.7 亿、20 日均 440.0 亿、量比 1.03、<b>次日更放量 44.8%（n=239）</b>。</p>

<p>这条改口径还顺手挖出一个反常识结论（都在真数据上算，不是拍脑袋）：</p>
<ul>
<li><b>缩量不等于要涨。</b>近 240 日在「今日低于 5 日均」的 136 次里，次日量能更高的只有 <b>51.5%</b>——几乎就是抛硬币。</li>
<li><b>缩量更常延续。</b>全样本 239 个次日的「更放量」频率只有 <b>44.8%</b>，也就是<b>多数时候量能是接着缩的</b>。</li>
<li><b>极端档样本极少，不给概率。</b>「今日高于 5 日均 ×1.2」只有 4 次、「分位 ≥80%」只有 3 次（次日更放量 33.3%），
n 这么小就只能当观察，卡片上不印百分比。</li>
</ul>

<p>卡面怎么让人看到这不是糊弄：口径行里明写「『资金』用上证日线成交量（新浪 volume 原值 / 1e8 亿）；
主力净额的 push2his 接口在浏览器里被 CORS 挡死，取不到就降级成量能，<b>绝不拿构造数顶位</b>」。
如果哪天有环境能取到 fflow（比如离线 Python 侧），代码里 <code>rvMkParseFlow</code> 与 <code>F5b 主力</code> 这条命题
还在，取到就多出一行、多一条命题，取不到就自动少一行——<b>同一个界面，两种真实状态，都不撒谎</b>。</p>

<h4 id="g63s8">63.8 现货历史被限流时，怎么还兜得住「今日基差」</h4>
<p>基差 = 期货收盘 − 现货指数收盘，四个品种要四份现货历史。问题出在<b>自家页面和它自己抢带宽</b>：
复盘页背后还有分析页在 <code>quotes.sina.cn</code> 上拉几十根个股日线，我们再连发 4 条指数请求，
新浪直接把我们这几条掐了——症状很迷惑：脚本标签 <b>HTTP 200</b>，但注入的变元没被赋值，也就是「JSONP 无数据」。</p>

<p>三层修法，缺一层都还会缺块：</p>
<ul>
<li><b>串行 + 间隔</b>：9 条请求一条一条发，每条之间停 <b>320ms</b>。单条本来只要 60ms，1 秒多的总代价换来不丢链。</li>
<li><b>失败重试一次</b>：任意一条解析为空，等 <b>1.4 秒</b>再试一次；仍空就记 <code>ok:false</code>，并且<b>收尾兜底</b>把空洞显式填成
<code>ok:false</code>——绝不允许 <code>undefined</code> 悄悄被当成「数据齐了」（这就是「三条齐两条」的根源）。</li>
<li><b>快照兜底</b>：现货历史实在拿不到，就用腾讯快照 <code>qt.gtimg.cn/q=sh000300,sh000905,sh000852,sh000016</code>
（一条请求四个指数、<code>ACAO=*</code>）只取今天这一根，<b>今日基差照出、F7 命题照判，但分位不出</b>，
卡面写「现货历史这次被新浪限流，只有今天这一根快照点：分位与『比今天更深的比例』不出（1 根不硬算）」。</li>
</ul>

<p>快照与历史必须互相对得上，否则兜底就成了另一个口径错误。用 12-29 对账：快照 沪深300 <b>3912.01</b>、
中证500 6316.01、中证1000 5933.72、上证50 2756.52；新浪日线 12-29 收盘 <b>3912.007</b>——差 0.003，同一天同一价。
于是 12-29 的基差（收盘口径）就是：季月 IF2703 <b>-56.0（-1.43%）</b>、IC2703 -123.6（-1.96%）、
IH2703 -38.5（-1.40%）、IM2703 -108.1（-1.82%）、当月 IF2701 -11.2（-0.29%）。</p>

<h4 id="g63s9">63.9 线上五次实拍踩出的五种失败模式（症状 → 真因 → 修法）</h4>
<p>这一块最有价值的不是代码，而是<b>「本地全绿、线上缺块」</b>这个类问题。它的规律很稳定：所有毛病都只在浏览器里出现，
而 <code>node</code> 里跑单元测试永远是绿的。所以每轮必须真的打开线上页面实拍，光跑测试不算验收。</p>
<ul>
<li><b>症状：情绪有、基差没有。</b>真因：对 JSONP 形态的地址先发了一次普通 fetch，被 CORS 打死还要白耗两次重试。
修法：URL 里带 <code>jsonp</code> 或东财 <code>cb=</code> 的，<b>直接建脚本标签</b>。</li>
<li><b>症状：三条齐两条，缺的那条位置随机。</b>真因：10 条请求并发 3 条时浏览器丢链，回调压根没回来，数组里留了空洞。
修法：<b>串行 + 空洞兜底</b>（补一次，仍空就 <code>ok:false</code>）。</li>
<li><b>症状：基差整个缺，但单独测那一条又通。</b>真因：新浪按来源限流，页面自己的几十条日线把配额吃掉了。
修法：<b>320ms 间隔</b> + 腾讯快照兜底今日基差。</li>
<li><b>症状：F5 一直「待明日判定」，永远不结算。</b>真因：老台账里那条 <code>flow_gt</code> 需要 fflow，而浏览器永远拿不到。
修法：取不到就把该条标 <code>skip</code>「本环境取不到，不判」并放过，<b>不让 settled 被单条卡死</b>。</li>
<li><b>症状：标了 skip 但刷新后又是老样子。</b>真因：<code>rvMkSettle</code> 只在「命中数变了」时才落盘。
修法：加 <code>dirty</code> 计数，skip / settled 变化也要写回本机台账。</li>
</ul>
<p>对应的验收也不是读代码，而是把真实响应当夹具逐项复算：涨停池 12-28 tc=44 / 12-29 tc=60、
基差 IF2703 12-28 -63.8、季月等权 12-28 -1.86% → 12-29 -1.65%、量能 401.0 亿分位 3%、
快照 3912.01 = 日线 3912.007，一共 <b>96 项</b>（A 解析 / B 对账 / C 分位 / D 状态与命题 / E 定调 / F 次日结算 /
G 卡面 / H 挂载 / I 快照兜底）全绿才算过。</p>

<div class="toc-return">
<a href="#g63toc">↑ 本节目录</a>
<a href="#g62">62 复盘页的「明日观察清单」：把判断写成能判对错的命题</a>
<button data-back="more">← 返回更多</button>
</div>

<h3 id="g64">64 一买「深跌层」：用两个互不重叠的票池，验一条只在确认档里成立的加分项</h3>
<div id="g64toc" class="toc">
<a href="#g64s1">64.1 为什么要再验一次：旧结论只在一个票池里成立过</a>
<a href="#g64s2">64.2 样本外怎么来的（票池、年份、数据口径）</a>
<a href="#g64s3">64.3 真数据：深跌 94.7% 对非深跌 88.6%</a>
<a href="#g64s4">64.4 为什么门槛取 −20%（而不是 −10 或 −30）</a>
<a href="#g64s5">64.5 四个具体例子（两条赚、两条亏）</a>
<a href="#g64s6">64.6 顺带查出来的坏消息：卖侧常量在样本外偏乐观</a>
<a href="#g64s7">64.7 落地口径与验收</a>
</div>

<h4 id="g64s1">64.1 为什么要再验一次：旧结论只在一个票池里成立过</h4>
<p>买侧的「两根确认」（点后 2 根收盘涨够 3%）之前是在 <b>851 只票</b>上量出来的：
确认 88.3%、没跟上 68.4%。但这 851 只票是按成交额取的前 900 名——<b>大盘股偏多</b>。
一个规律如果只在大盘股成立，就只能当「大盘股专用」，不能写到卡面上当通识。
所以这一步不是改参数，而是<b>换一个从没参与过拟合的票池重算一遍</b>：成立就留下并标口径，不成立就撤。</p>

<h4 id="g64s2">64.2 样本外怎么来的（票池、年份、数据口径）</h4>
<ul>
<li><b>票池</b>：把成交额排序放宽到 2975 只，去掉原 900 只，剩下 <b>2075 只</b>里取前 400 只做采集（成功 387 只）。
两池<b>票不重叠</b>——这一点很关键，重叠就变成自己验自己。</li>
<li><b>年份</b>：2018-05 ~ 2026-12，四段后复权（hfq）拼接，段间重叠日已验证 0 差异。</li>
<li><b>产出</b>：387 票 / 6517 个点（一买 1204、一卖 2116），每点带点后 26 根序列，20 根口径按点当日收盘算到第 20 根。</li>
<li><b>顺手修掉一个测量错误</b>：采集器原来读 <code>buy_grade.lv</code> 和 <code>buy_cost.pct</code>，而引擎实际挂的是
<code>buy_grade.g</code> 与 <code>buy_cost.gap</code>——第一次跑出来的「三档全空」不是引擎没挂，是采集器读错了字段。
这类错误会让「样本外复核」直接失效，所以采集器也要纳入验收。</li>
</ul>

<h4 id="g64s3">64.3 真数据：深跌 94.7% 对非深跌 88.6%</h4>
<p>把「点前 20 根收盘跌幅」在「两根确认」组内分桶，两个池方向完全一致，而且<b>单调</b>：</p>
<table class="tbl">
<tr><th>点前 20 日</th><th>在样本（851 票）</th><th>样本外（387 票）</th><th>合并</th></tr>
<tr><td>跌 &gt; 20%</td><td>93.9%（n=231 / 150 票）</td><td><b>96.4%</b>（n=111 / 69 票）</td><td><b>94.7%</b>（n=342 / 219 票）</td></tr>
<tr><td>跌 10~20%</td><td>89.8%（n=393）</td><td>90.0%（n=180）</td><td>—</td></tr>
<tr><td>跌 0~10%</td><td>88.5%（n=340）</td><td>88.5%（n=182）</td><td>—</td></tr>
<tr><td>涨 0~10%</td><td>85.9%（n=99）</td><td>86.0%（n=50）</td><td>—</td></tr>
<tr><td>涨 &gt; 10%</td><td>78.9%（n=38）</td><td>95.2%（n=21，样本太小）</td><td>—</td></tr>
<tr><td>确认档基线</td><td>89.6%（n=1101 / 295 票）</td><td>90.6%（n=544 / 143 票）</td><td>89.9%（n=1645 / 438 票）</td></tr>
<tr><td>非深跌</td><td>88.4%（n=870）</td><td>89.1%（n=433）</td><td>88.6%（n=1303 / 402 票）</td></tr>
</table>
<p>两张表最该看的是<b>差值的一致性</b>：对「确认档基线」在样本 +4.4pp、样本外 +5.8pp；对「非深跌」在样本 +5.5pp、样本外 +7.3pp，合并 <b>+6.1pp</b>（94.7% 对 88.6%）——两组对照给出的差值同号、量级一致，这才是「不是巧合」的依据。
单个票池能凑出 5pp 的巧合很多，两个不重叠的池同时给出同号的 4~6pp，才算「这条信息是真的」。
再叠一层成本区：<b>深跌 + 深套 = 97.1%</b>（n=103 / 67 票，样本外）。</p>

<h4 id="g64s4">64.4 为什么门槛取 −20%（而不是 −10 或 −30）</h4>
<ul>
<li><b>−10 太松</b>：跌 10~20% 那档 89.8 / 90.0，几乎等于确认档基线，没有信息量，放进卡面等于给 89% 的东西贴金。</li>
<li><b>−30 太紧</b>：在样本阈值 −30% 反而掉到 90.3%（n=72）、均值虽高但概率下来了——跌太深时「反弹」与「继续崩」都在，样本也少。</li>
<li><b>−20 是拐点</b>：在样本 93.9%、−25% 93.8%、−30% 90.3%，只有 −20 这一档同时满足「样本够（231 / 111）、概率稳（93.9 / 96.4）、均值不虚」。</li>
<li><b>务实理由</b>：成本区要前 60 根 VWAP（<code>_pIdx &gt;= 61</code>），深跌层只要 20 根。新票、短历史票拿不到成本区时，这层还能用。</li>
</ul>

<h4 id="g64s5">64.5 四个具体例子（两条赚、两条亏）</h4>
<p>样本外 111 个深跌点里只亏了 4 个（3.6%）。列四条，赚的两条不是「买在最低」，亏的两条也不是「跌得不够」——
差别在<b>跌完之后有没有立刻站起来</b>：</p>
<ul>
<li><b>赚</b> sz300836 2024-04-16：点前 20 日跌 36.20%，收盘 22.07，成本区同时深套（−26.69%）→ 20 根 <b>+159.99%</b>。</li>
<li><b>赚</b> sh600733 2024-02-06：点前 20 日跌 28.96%，收盘 42.66（成本区 −36.39%）→ 20 根 <b>+95.69%</b>。</li>
<li><b>亏</b> sz002624 2022-01-27：点前 20 日跌 29.65%，收盘 42.06 → 20 根 <b>−1.14%</b>，跌透了但没反攻。</li>
<li><b>亏</b> sh603666 2024-04-22：点前 20 日跌 22.43%，收盘 60.71（成本区只有 −13.79%，没进深套）→ 20 根 <b>−10.94%</b>。</li>
</ul>
<p>这两条亏的正好说明「深跌层不是门槛」：它只负责<b>在确认之后加一层概率</b>，没确认的点不挂它（挂上去就是把 73% 说成 95%）。</p>

<h4 id="g64s6">64.6 顺带查出来的坏消息：卖侧常量在样本外偏乐观</h4>
<p>同一次样本外复核里，买侧常量偏保守、卖侧常量偏乐观，方向刚好相反：</p>
<table class="tbl">
<tr><th>卖侧档位</th><th>卡面常量（在样本）</th><th>样本外实测</th><th>差</th></tr>
<tr><td>确认</td><td>84.4%</td><td>82.9%（n=601）</td><td>−1.5pp</td></tr>
<tr><td>强确认</td><td>91.2%</td><td><b>86.1%</b>（n=273）</td><td><b>−5.1pp</b></td></tr>
<tr><td>强破位</td><td>95.0%</td><td>91.3%（n=127）</td><td>−3.7pp</td></tr>
</table>
<p>这不是「引擎变差了」，是<b>卖侧三档在小盘股上没那么锋利</b>。所以卡面卖侧三档现在保留原数字（它们是真的在样本值），
但这一节把差值写出来：<b>看卖侧强确认/强破位时，心里要按 −5pp / −4pp 打个折</b>。
真要改口径，得先决定「卡面印哪个池的值」——这属于口径决策，不是参数微调，留到下一轮单独做。</p>
<p><b>下一轮已经做了，而且结论和这一节的猜法相反</b>：把两池合起来重算才看清——<b>不是样本外偏乐观，是常量本身偏高</b>，
两个池都低于卡面印的值。详见 <a href="#g65">§65</a>。本节的 −1.5 / −5.1 / −3.7pp 是「卡面 vs 样本外」的差，
和「在样本 vs 样本外」的差（+2.2 / −2.6 / +1.7pp）不是一回事，别混用。</p>

<h4 id="g64s7">64.7 落地口径与验收</h4>
<ul>
<li><b>挂载条件</b>：日线、<code>isBuy1</code>、<code>buy_confirm.ok === true</code>、<code>_pIdx &gt;= 20</code>。未确认不挂。</li>
<li><b>字段</b>：<code>pt.buy_deep = { drop, cut: -20, level: 深跌/非深跌, p, n, pAll, nAll, txt }</code>，深跌且同时深套时补 <code>pCombo / nCombo</code>（97.1% / n=103）。</li>
<li><b>卡面</b>：分析页长卡与候选行各一行，写「点前 20 根跌 24.3%（阈值 −20%）→ 本档 94.7%（n=342）」。</li>
<li><b>验收</b>：①6 个真实点位逐点对账（引擎算出的 drop 必须等于采集器 pre20，容差 0.02）；②两个池的 p/n 独立重算；
③挂载条件反例（未确认点挂上即为失败）；④卡面文案与配置一致性。</li>
<li><b>验收补一条（681b 真实用例暴露）</b>：20 只深跌票逐只跑真数据，<b>最新一笔是一买确认的数量是 0 只</b>——
深跌层只挂「当前最新一笔」，所以这条卡面在真实看盘里几乎看不见。补一行「历史最近一次一买深跌层」，
用<b>虚线左边框</b>和「不是当前点」四个字和当前点那把刀区分开，避免把历史加分误读成今天的入场信号。
对应修的是作用域：这行必须写在与 <code>_p</code> 同一个 IIFE 里（写成链外的 <code>+ (function(){…})()</code>
会抛 <code>_p is not defined</code>，630/631 两套会当场变红——这次就是这样被抓到的）。</li>
</ul>

<div class="toc-return">
<a href="#g64toc">↑ 本节目录</a>
<a href="#g63">63 盘面结构三件：情绪 / 资金 / 期指基差</a>
<button data-back="more">← 返回更多</button>
</div>


<h3 id="g65">65 卖侧三档到底该印哪个池：两池合并 + 板块/窗口/分年三重稳健性</h3>
<div id="g65toc" class="toc">
<a href="#g65s1">65.1 要拍的不是参数，是「印哪个池的值」</a>
<a href="#g65s2">65.2 口径与数据（745 票 / 20305 个点 / 字段 ri20）</a>
<a href="#g65s3">65.3 真数据：三档与承接档的两池对照</a>
<a href="#g65s4">65.4 结论翻了：不是样本外偏乐观，是常量整体偏高</a>
<a href="#g65s5">65.5 三重稳健性：板块 / 窗口 / 分年，排除「小盘股效应」和「某一年凑的」</a>
<a href="#g65s6">65.6 落地：改了什么、卡面怎么读、还有什么没验（r20 差 12.4pp）</a>
</div>

<h4 id="g65s1">65.1 要拍的不是参数，是「印哪个池的值」</h4>
<p>§64.6 留下的问题很具体：卡面印 <b>84.4 / 91.2 / 95.0</b>，样本外实测 <b>82.9 / 86.1 / 91.3</b>，
当时按「样本外偏乐观 −1.5 / −5.1 / −3.7pp」记的账。可这个账有一处<b>算法错误</b>：
84.4 / 91.2 / 95.0 是 672 那批 <b>322 票 / 921 点</b>的单池产物，不是「在样本（851 票）」的实测值。
拿「小池常量」去减「另一个池的实测」，减出来的差值不叫样本外衰减，叫<b>两个不同样本之间的差</b>。</p>
<p>正确做法只有一条：<b>同一份数据、同一套字段、同一个口径，把两个池各自重算一遍，再看池间差</b>。
池间差小 ⇒ 常量可信、按合并值印；池间差大且同号 ⇒ 真衰减；池间差大但来回摆 ⇒ 池间噪声，按合并值印并写清噪声幅度。
本节就是这个重算，再加上三重稳健性（板块 / 窗口 / 分年）——因为「两个池不一致」最常见的两种解释是
「小盘股效应」和「某一年的行情凑出来的」，这两条必须被数据排除，才能改卡面。</p>

<h4 id="g65s2">65.2 口径与数据（745 票 / 20305 个点 / 字段 ri20）</h4>
<ul>
<li><b>在样本</b>：851 票 / 13788 点（<code>tools\_v675_data.json</code>，2018-05 ~ 2026-12，后复权日线，成交额前 900 名口径）。</li>
<li><b>样本外</b>：387 票 / 6517 点（<code>tools\_v681_data.json</code>，从 2975 只里剔掉原 900 只后取前 400 只，<b>票不重叠</b>）。</li>
<li><b>合并</b>：745 票 / 20305 点（有重叠只在代码层面，两个文件的票集零交集）。</li>
<li><b>判对定义</b>：一卖点当日收盘买不到的假设下，<b>到第 20 根收盘是跌</b>就算判对（<code>ri20 &lt; 0</code>）；
60 根用 <code>ri60</code>。收益均值为<b>跌幅绝对值</b>（卡面写「均值 +8.14%」是「平均跌 8.14%」）。</li>
<li><b>档位字段</b>：引擎 <code>pt.sell_grade.lv</code>（确认 / 强确认 / 强破位，切点 3% / 6% / 10%）；
承接档 <code>pt.sell_confirm.level</code>（双确认 / 只顺势 / 无确认）。</li>
</ul>

<h4 id="g65s3">65.3 真数据：三档与承接档的两池对照</h4>
<table class="tbl">
<tr><th>档位</th><th>在样本（851 票）</th><th>样本外（387 票）</th><th>池间差</th><th>合并（745 票）</th></tr>
<tr><td>确认 3~6%</td><td>80.6%（n=1286 / 409 票）</td><td>82.9%（n=601 / 182 票）</td><td>+2.2pp</td><td><b>81.3%</b>（n=1887 / 591 票）</td></tr>
<tr><td>强确认 6~10%</td><td>88.6%（n=660 / 327 票）</td><td>86.1%（n=273 / 142 票）</td><td>−2.6pp</td><td><b>87.9%</b>（n=933 / 469 票）</td></tr>
<tr><td>强破位 &gt;10%</td><td>89.7%（n=358 / 232 票）</td><td>91.3%（n=127 / 87 票）</td><td>+1.7pp</td><td><b>90.1%</b>（n=485 / 319 票）</td></tr>
<tr><td>60 根：确认 / 强确认 / 强破位</td><td colspan="3">合并池 74.6% / 79.2% / 85.1%（n=1841 / 899 / 435）</td><td>—</td></tr>
<tr><td>承接：有确认（双确认+只顺势）</td><td>84.3%（n=2304）</td><td>84.8%（n=1001）</td><td>+0.5pp</td><td><b>84.5%</b>（n=3305 / 694 票）</td></tr>
<tr><td>承接：双确认</td><td>86.1%（n=897）</td><td>85.9%（n=369）</td><td>−0.2pp</td><td><b>86.0%</b>（n=1266 / 533 票）</td></tr>
<tr><td>承接：只顺势</td><td>83.2%（n=1407）</td><td>84.2%（n=632）</td><td>+1.0pp</td><td><b>83.5%</b>（n=2039 / 631 票）</td></tr>
<tr><td>承接：无确认</td><td>74.1%（n=2153）</td><td>72.2%（n=1115）</td><td>−1.9pp</td><td><b>73.4%</b>（n=3268 / 637 票）</td></tr>
<tr><td>全部一卖候选</td><td colspan="3">合并池 79.0%（n=6573 / 745 票）</td><td>—</td></tr>
</table>
<p>读法：<b>池间差全部在 ±2.6pp 以内，而且符号来回摆</b>（确认、强破位两池里样本外更高，强确认在样本更高）。
这不是衰减的形状——真衰减在两个池上应该同号、且样本外一致更低。承接档更干净：差 −0.2 / +1.0 / −1.9pp，
档间差从 668 的 11.0pp <b>原样复现成 11.1pp</b>。</p>
<p>同时能看出<b>绝对水平整体下移</b>：三档比卡面常量低 <b>3.1 / 3.3 / 4.9pp</b>，承接三档低 2.1 / 3.3 / 3.3pp。
这就是本节要修的账——不是「样本外打几折」，是「卡面印高了」。</p>

<h4 id="g65s4">65.4 结论翻了：不是样本外偏乐观，是常量整体偏高</h4>
<ul>
<li><b>为什么旧常量偏高</b>：672 那批是 322 票 / 921 点，按当时的抽样口径抽的；池子扩到 2.3 倍（745 票）后，
三档都下移。三档<b>单调性保留</b>（81.3 → 87.9 → 90.1），只是<b>跨度从 10.6pp 收窄到 8.8pp</b>——
大样本里「破位更狠 ⇒ 更容易跌」的方向还在，但没有小样本看起来那么陡。</li>
<li><b>单调性这次更硬</b>：合并池按票重抽 5000 次，强破位−确认 20 根 <b>+8.76pp</b>，95% 区间 [5.45, 12.01]，<b>P=100%</b>；
强确认−确认 <b>+5.98pp</b> [3.09, 8.94]，<b>P=100%</b>（672 时 B 档 20 根只有 P=97.0%、区间还跨 0）。60 根：
强破位−确认 +10.42pp [6.20, 14.51]、强确认−确认 +3.67pp [0.20, 7.22]（P=98.2%）。</li>
<li><b>卡面因此改印合并值</b>：<b>81.3 / 87.9 / 90.1</b>（20 根）、<b>74.6 / 79.2 / 85.1</b>（60 根），
并把两池各自的值一并写进引擎字段（<code>pIn / nIn / pOos / nOos</code>），卡面注明「两池合并 745 票」。</li>
<li><b>承接档同样改印</b>：有确认 <b>84.5%</b> 对无确认 <b>73.4%</b>，差 11.1pp。这条挡门用的是「level 二值」，
改的只是印出来的概率，判据本身没动——<b>门槛不变、概率按真值印</b>，这是本项目一贯的做法。</li>
</ul>

<h4 id="g65s5">65.5 三重稳健性：板块 / 窗口 / 分年，排除「小盘股效应」和「某一年凑的」</h4>
<p><b>① 板块（确认档，池间差）</b>：沪主板 −1.6pp（82.0 → 80.5）、深主板 +3.6pp（81.1 → 84.6）、
创业 300 <b>+10.1pp</b>（77.1 → 87.2）、科创 688 −4.6pp（83.3 → 78.7）。强确认：沪 −3.5 / 深 −0.3 / 创 −1.4 / 科 <b>−8.7pp</b>；
强破位：沪 +1.0 / 深 +5.5 / 创 −0.2 / 科 −1.1。四个板块、三个档位，<b>符号不统一</b>——
如果是「小盘股上没那么准」，创业 300 应该一致更低，实际它两池差最大那次是<b>样本外更高 10.1pp</b>。
所以判定：<b>不是板块容量效应，是池间抽样噪声</b>。</p>
<p><b>② 窗口</b>（合并池，确认 / 强确认 / 强破位）：<code>ri20</code> 81.3 / 87.9 / 90.1、<code>ri60</code> 74.6 / 79.2 / 85.1；
换开盘起算 <code>r20</code> 只有 68.9 / 69.8 / 62.3、<code>r60</code> 68.2 / 69.7 / 67.7，<b>三档的差值在 r 口径下基本消失</b>。
这条不是「稳健」的反例，而是<b>口径边界的说明</b>：卡面一直按「点当日收盘」算（<code>ri</code>），
如果用户是「开盘就卖」，兑现率要按 68~70% 读，不能拿 81.3% 当开盘价兑现率。已写进 §65.6。</p>
<p><b>③ 分年</b>（合并池，确认 / 强确认）：2019 85.7/—（n=14，不采信）、2020 77.1/86.6、2021 <b>75.2</b>/87.1、
2022 85.2/94.7、2023 87.8/94.4、2024 84.0/81.8、2025 <b>76.0</b>/83.9、2026 84.3/88.4。
八年里确认档最低 75.2%（2021）、最高 87.8%（2023），<b>没有哪一年掉到 70% 以下</b>，
也没有哪一年单独撑起 81.3% 这个均值（2026 的点最多、是 84.3%，离均值只差 3pp）。
⇒ 合并值不是某一年行情凑的；但 2021 与 2025 是两个低谷年，卡面上「低谷年要再按 −5pp 读」这句保留。</p>

<h4 id="g65s6">65.6 落地：改了什么、卡面怎么读、还有什么没验（r20 差 12.4pp）</h4>
<ul>
<li><b>引擎常量</b>（<code>_EN_GRADE_SELL</code>）：A/B/C 的 <code>p20/p60/s20/s60/m20/m60/n20/n60/syms</code> 全部换成合并值，
新增 <code>pIn/nIn/pOos/nOos</code> 三档各一份；<code>base</code> 换 79.0%（n=6573 / 745 票）；<code>symsTotal</code> 745。
<code>cuts</code> 只留实测过的两个窗口 <code>[20, 81.3, 87.9, 90.1]</code>、<code>[60, 74.6, 79.2, 85.1]</code>——
5 / 10 / 40 根本轮数据没采，<b>不编造</b>，旧值已随 672 注释留在历史段里。</li>
<li><b>承接档常量</b>（<code>_EN_SELL</code>）：<code>pBoth 88.1 → 86.0</code>（n 1266）、<code>pR2 87.5 → 83.5</code>（n 2039）、
<code>pNone 76.7 → 73.4</code>（n 3268）、<code>pConf 87.7 → 84.5</code>（n 3305）、<code>base 80.6 → 79.0</code>。
三个 <code>txt</code> 句子里的数字同步改，写法保留「旧值 + 新值 + 为什么改」三件套。</li>
<li><b>卡面怎么读</b>：一卖破位强度那行现在印「三档 81.3 / 87.9 / 90.1（20 根）单调、60 根 74.6 / 79.2 / 85.1（跨度 10.5pp），
票级 bootstrap（745 票）强破位−确认 +8.76pp [5.45, 12.01] P=100%」；确认档那行印「有确认 84.5% 对无确认 73.4%，差 11.1pp，
60 根 77.4 / 68.0」。<b>两池各自的值不印在卡面</b>，只写在引擎字段与本节表格里——卡面塞两池会把一行字撑成五行。</li>
<li><b>跌停约束限定口径</b>：「强破位档 48.1% 是单日近跌停、可成交部分 20 根 94.1%（n=51）」这组数字仍是 672 的 322 票样本，
本轮数据没采「点后第 1 根」字段，<b>未重算</b>，卡面已加「672 的 322 票样本口径，本轮未重算」限定词。</li>
<li><b>口径风险（必须记）</b>：<code>ri20</code> 与 <code>r20</code> 相差 12.4pp（确认档 81.3 对 68.9）。差这么大的原因不是引擎，
而是「卖点当天开盘价」在真实下单里<b>买不到、卖得掉</b>——用开盘价当卖价会把「当天已经跌掉的那一截」算进收益，
等于给策略送了一段免费收益。<b>本项目所有卖侧数字都按 ri 印，卡面不要和 r 口径混着比。</b></li>
<li><b>未验清、留给下一轮</b>：① 5 / 10 / 40 根三个窗口的卖侧档位（数据未采 <code>ri5/ri10/ri40</code>，需扩采集器字段）；
② 承接档「贴磨」那句 73.8%（n=294）仍是 665 口径，本轮无 <code>hold2</code> 字段、未重算；
③ 强破位档的跌停不可卖占比（48.1%）需按新池重测；④ <code>r20</code> 口径要不要单列一套卡面数字（倾向不列，只写风险提示）。</li>
</ul>

<div class="toc-return">
<a href="#g65toc">↑ 本节目录</a>
<a href="#g64">64 一买「深跌层」：两个互不重叠票池验一条加分项</a>
<button data-back="more">← 返回更多</button>
</div>

<h3 id="g66">66 卖点后 20 根到底怎么走：5 根数字是判据自带的，独立证据从 10 根才开始</h3>
<div id="g66toc" class="toc">
<a href="#g66s1">66.1 一句话</a>
<a href="#g66s2">66.2 四窗真数据（745 票 / 20305 点）</a>
<a href="#g66s3">66.3 为什么 5 根几乎没差：切档用的就是同一段跌幅</a>
<a href="#g66s4">66.4 两池在 5/10 根照样摆：再证池间噪声</a>
<a href="#g66s5">66.5 20 根路径：等回抽再卖，等于等不到</a>
<a href="#g66s6">66.6 卡面怎么读 + 两个坑</a>
<a href="#g66s7">66.7 40 根补上了：两池重采 + 单池高估修正</a>
<a href="#g66s8">66.8 卖点后怎么走：双达标窗口峰值在 10 根</a>
<a href="#g66s9">66.9 先看首根：卖点后第 1 根收盘涨跌决定窗口</a>
<a href="#g66s10">66.10 第二根确认：首根跌了之后，第 2 根还得再跌</a>
<a href="#g66s11">66.11 适用范围：这条筛子能用到哪</a><a href="#g66s12">66.12 更正：+4.8pp 是聚合骗人</a><a href="#g66s13">66.13 第二道筛子：离 20 日低点多远</a><a href="#g66s14">66.14 首根就涨那一档与极弱势双确认</a><a href="#g66s15">66.15 回头扫 66.11：一条升级、三条改口</a><a href="#g66s16">66.16 扩样到 4015 点：t20 管的是「不反弹」</a><a href="#g66s17">66.17 t20 接进信号：分档切点，B 档别拿 2.13 砍</a><a href="#g66s18">66.18 量能接进信号：只有 E 档认这把尺子</a><a href="#g66s19">66.19 口径纠错：那个 t20 不是这个 t20</a><a href="#g66s20">66.20 扩样验证：规则能搬到全部一卖点上吗</a>
</div>

<h4 id="g66s1">66.1 一句话</h4>
<p>卖点准不准，只认<b>跨过判据那两根之后</b>的窗口。<code>5 根 97.5 / 98.9 / 99.0</code> 看着漂亮，但它是切档判据自己造的，
不是独立证据；真正能看的是 <code>10 根 89.3 / 94.2 / 96.1</code>、<code>20 根 81.3 / 87.9 / 90.1</code>、<code>60 根 74.6 / 79.2 / 85.1</code>。
第二件事：卖点出来后想「等个小回抽再走」，在 745 票里只有 <b>2.8%</b> 的机会（强档 0%）。</p>

<h4 id="g66s2">66.2 四窗真数据（745 票 / 20305 点）</h4>
<p>数据同上节：在样本 851 票 / 13788 点 + 样本外 387 票 / 6517 点，票零重叠。5 / 10 根是用采集时就存下来的
<code>seq</code>（点后 26 根复权收盘/最高/最低）逐根还原的，还原口径先拿存量 <code>ri20</code> 自校验：
20305 个点<b>全部一致</b>（偏差 0），所以 5 / 10 根和 20 / 60 根是同一套价格、同一个起点。</p>
<table border="1" cellpadding="4" cellspacing="0">
<tr><th>档位</th><th>5 根</th><th>10 根</th><th>20 根</th><th>60 根</th></tr>
<tr><td>确认（n=1887）</td><td>97.5%</td><td>89.3%</td><td>81.3%</td><td>74.6%（n=1841）</td></tr>
<tr><td>强确认（n=933）</td><td>98.9%</td><td>94.2%</td><td>87.9%</td><td>79.2%（n=899）</td></tr>
<tr><td>强破位（n=485）</td><td>99.0%</td><td>96.1%</td><td>90.1%</td><td>85.1%（n=435）</td></tr>
<tr><td><b>三档跨度</b></td><td><b>1.5pp</b></td><td><b>6.8pp</b></td><td><b>8.8pp</b></td><td><b>10.5pp</b></td></tr>
<tr><td>有确认（n=3305）</td><td>98.1%</td><td>91.7%</td><td>84.5%</td><td>77.4%</td></tr>
<tr><td>无确认（n=3268）</td><td>90.6%</td><td>82.1%</td><td>73.4%</td><td>68.0%</td></tr>
<tr><td><b>承接两档差</b></td><td><b>7.5pp</b></td><td><b>9.6pp</b></td><td><b>11.1pp</b></td><td><b>9.4pp</b></td></tr>
</table>
<p>读法：<b>三档在 5 根几乎同分（1.5pp），承接在 5 根就分开 7.5pp</b>。也就是说「破位有多猛」这条要在 10 根后才有话语权，
而「上方有没有承接」这条，第 5 根就能替你判生死。两个判据别混用：一个是强度、一个是位置。</p>

<h4 id="g66s3">66.3 为什么 5 根几乎没差：切档用的就是同一段跌幅</h4>
<p>档位切点是「点后<b>第 2 根</b>相对卖点收盘跌 3% / 6% / 10%」。三个档在那一刻就已经被按在同一段跌幅上，
到第 5 根当然都在跌——这是在给判据自己打分。反证很好找：5 根跌了、10 根又涨回来的点不少。</p>
<ul>
<li><code>sz300502 2024-03-05</code>（确认档）：5 根 <b>−2.21%</b>、10 根 <b>+12.11%</b>——5 根看着「准」，10 根全错。</li>
<li><code>sh688256 2026-11-13</code>（强确认档）：5 根 <b>−6.01%</b>、10 根 <b>+14.30%</b>——强档也会在 5 根后翻。</li>
<li><code>sh603232 2020-11-10</code>（确认档）：5 根 −4.32% → 10 根 +7.51%；<code>sz300394 2026-05-15</code>（强确认）−6.82% → +13.70%。</li>
</ul>
<p>所以卡面上 5 根的数字保留，但必须带着「与切档同源」这句一起读；只看 5 根会系统性高估。</p>

<h4 id="g66s4">66.4 两池在 5/10 根照样摆：再证池间噪声</h4>
<p>上节（682）的判断是「池间差是噪声、不是衰减」。这一轮把 5 / 10 根也拆开算，看是否同结论：</p>
<table border="1" cellpadding="4" cellspacing="0">
<tr><th>档位</th><th>5 根 在样本 / 样本外（差）</th><th>10 根 在样本 / 样本外（差）</th></tr>
<tr><td>确认</td><td>97.7 / 97.2（−0.5pp）</td><td>88.9 / 90.2（+1.3pp）</td></tr>
<tr><td>强确认</td><td>99.1 / 98.5（−0.6pp）</td><td>94.2 / 94.1（−0.1pp）</td></tr>
<tr><td>强破位</td><td>99.2 / 98.4（−0.7pp）</td><td>95.8 / 96.9（+1.0pp）</td></tr>
</table>
<p>六个数字里符号照样来回摆、幅度全在 ±1.3pp 内——和 20/60 根的 +2.2 / −2.6 / +1.7pp 一个量级。
如果真是「样本外更差」，五个窗口应该同向；现在是五个窗口符号乱跳，<b>池间噪声</b>这条结论再得一分。</p>

<h4 id="g66s5">66.5 20 根路径：等回抽再卖，等于等不到</h4>
<p>把点后 20 根的最高/最低单独拿出来看（同一批点，从第 2 根起算 20 根）：</p>
<table border="1" cellpadding="4" cellspacing="0">
<tr><th>档位</th><th>20 根内最低点中位</th><th>20 根内最高点中位</th><th>最低 ≤−8%</th><th>反弹 ≥+2%</th><th><b>先涨 2% 再破 −5%</b></th></tr>
<tr><td>确认（n=1887）</td><td>−14.83%</td><td>+0.57%</td><td>90.9%</td><td>38.3%</td><td><b>2.8%</b></td></tr>
<tr><td>强确认（n=933）</td><td>−19.09%</td><td>−1.18%</td><td>99.7%</td><td>28.4%</td><td><b>0.0%</b></td></tr>
<tr><td>强破位（n=485）</td><td>−24.32%</td><td>−3.45%</td><td>100.0%</td><td>22.9%</td><td><b>0.0%</b></td></tr>
</table>
<p>「反弹 ≥+2%」有三成多，听着像有回抽机会；但把<b>顺序</b>加上就没了：先给 +2% 再跌破 −5% 只有 2.8%，
强档一个都没有。也就是说那 38.3% 里的 +2%，绝大多数是「先跌到 −10% 再弹回来」的反抽，不是平价离场点。
首次触及 −8% 的根数中位：确认 3 根、强档 1 根——强档第 1 根就在 −8% 附近。</p>
<ul>
<li><code>sz002368 2021-12-15</code>（确认档）：20 根最低 −11.7%、最高 +4.4%，第 2 根才给 +2%、第 7 根跌破 −5%
——这是「先涨后跌」极少见的一类，也是唯一值得挂单等的形状（后面还是跌了 11.7%）。</li>
<li><code>sz300308 2020-07-14</code>（强破位档）：第 1 根就到 −8%，20 根内最高只有 −4.7%——一秒钟都没给回抽。</li>
</ul>
<p>结论落到纪律上：卖点当天/次日执行，别挂「等回抽 +2% 再卖」的单；真要挂，就挂 −3% 止损线而不是等反弹。</p>

<h4 id="g66s6">66.6 卡面怎么读 + 两个坑</h4>
<ul>
<li><b>坑一：≤−3% 那一档不写</b>。判定档位要求「2 根内跌 ≥3%」，所以「20 根内最低 ≤−3%」恒等于 100%——
写上去等于自证，本轮刻意只披露 −8% 那一档（90.9 / 99.7 / 100.0），它跨过了判据用的那两根。</li>
<li><b>坑二：40 根（v1.60.685 已补齐并修口径，见 66.7）</b>。683 时 <code>seq</code> 只存 26 根、反算不到第 40 根，
所以当时 <code>cuts</code> 只有 5 / 10 / 20 / 60 四行。684 把采集器改成存 46 根并重采第三池，40 根才补上——
<b>不是插值、是重采</b>。685 又把 683 的两池按同口径重采，发现第三池单池把 40 根抬高了 1.7~3.9pp，
所以卡面改印两池值。这条坑要记两层：<b>缺数据就重采，别估；只有一个池的结论别当定论。</b></li>
<li><b>卡面顺序</b>：先看承接档（5 根就分出 7.5pp），再看破位强度（10 根起才分层），最后才看三档的 20/60 根兑现率。</li>
<li><b>不复盘 5 根</b>：自动复盘统计卖点命中时，窗口默认用 20 根；要用 5 根必须在结论里标注「与切档同源」。</li>
</ul>
<h4 id="g66s7">66.7 40 根补上了：两池重采 + 单池高估修正</h4>
<p>683 说「40 根缺数据、不编造」，684 把采集器 <code>seq</code> 从 26 根扩到 46 根，重采了<b>第三池</b>（380 票）给出
78.7 / 84.7 / 91.2。685 做的是把这套口径<b>放大 4.7 倍</b>：把 683 用过的两池（<code>_v675_syms.json</code> 900 票 +
<code>_v681_syms.json</code> 前 387 票）按同样的 46 根 seq 全量重采，
得 <b>851 + 374 = 1225 票 / 19704 个点 / 6338 个一卖点（734 票）</b>，跳过 62 票（上市不足、停牌）。
采集器改造前后同段 60 票对照 <b>809 个点逐点零差异</b>（r40 / close0 / r20 全等），确认没有换口径。</p>
<table>
<tr><th>档位</th><th>5 根</th><th>10 根</th><th>20 根</th><th>40 根</th><th>60 根</th></tr>
<tr><td>确认（n=1830）</td><td>97.5%</td><td>89.2%</td><td>81.3%</td><td><b>77.0%</b></td><td>74.6%</td></tr>
<tr><td>强确认（n=898）</td><td>99.0%</td><td>94.3%</td><td>88.2%</td><td><b>81.5%</b></td><td>79.2%</td></tr>
<tr><td>强破位（n=434）</td><td>98.8%</td><td>95.9%</td><td>91.0%</td><td><b>87.3%</b></td><td>85.1%</td></tr>
<tr><td>三档跨度</td><td>1.3pp</td><td>6.7pp</td><td>9.7pp</td><td><b>10.3pp</b></td><td>10.5pp</td></tr>
<tr><td>有确认 / 无确认</td><td>98.1 / 90.6</td><td>91.6 / 82.1</td><td>84.6 / 73.3</td><td><b>79.7 / 70.2</b></td><td>—</td></tr>
<tr><td>承接两档差</td><td>7.5pp</td><td>9.5pp</td><td><b>11.3pp</b></td><td>9.5pp</td><td>—</td></tr>
</table>
<p><b>读法一（本轮的修正）：跨度到 20 根就基本饱和，40 根只再开 0.6pp。</b>
跨度 1.3 → 6.7 → 9.7 → <b>10.3</b> → 10.5pp，20 根以后是平台不是陡坡。
684 用第三池单池算出「40 根跨度 12.5pp、比 20 根明显更开」，放大样本后这个结论<b>站不住</b>——
真正稳的是「10 根才有分层（1.3 → 6.7）」，而不是「越拖越开」。</p>
<p><b>读法二：承接的峰值在 20 根。</b>承接两档差 7.5 → 9.5 → <b>11.3</b> → 9.5pp，40 根比 20 根收窄 1.8pp。
「上方有没有承接」决定的是<b>前 20 根</b>会不会立刻塌；拖到 40 根，说话的更多是破位强度。这条与单池结论方向一致，只是峰值位置确认在 20 根。</p>
<p><b>读法三：单池值系统性偏高，已降级为备注。</b>同档对照（单池 → 两池）：确认 78.7 → <b>77.0</b>（+1.7）、
强确认 84.7 → <b>81.5</b>（+3.2）、强破位 91.2 → <b>87.3</b>（+3.9）、承接 82.0 → <b>79.7</b>、73.8 → <b>70.2</b>、
全部一卖 77.8 → <b>74.9</b>。五个数全偏高，说明第三池那 380 票抽到了偏强的一段，
样本量只有两池的 1/4.5。<b>卡面从此只印两池值</b>，单池值只在文档留痕。</p>
<p><b>读法四：683 的 15 个卡面常量在两池重采上完全复现。</b>确认 97.5 / 89.3 / 81.3 → 97.5 / 89.2 / 81.3；
强确认 98.9 / 94.2 / 87.9 → 99.0 / 94.3 / 88.2；强破位 99.0 / 96.1 / 90.1 → 98.8 / 95.9 / 91.0；
承接有确认 98.1 / 91.7 / 84.5 → 98.1 / 91.6 / 84.6；无确认 90.6 / 82.1 / 73.4 → 90.6 / 82.1 / 73.3。
<b>平均 +0.06pp、最大 |0.9pp|、符号 8 正 7 负</b>——数据源同批但重采了，结果仍逐格吻合，
说明这套「点后第 n 根收盘」的统计口径本身是稳的，稳到可以拿来判「某个池是否异常」。</p>
<p><b>顺带一个可用性结论：根数决定信号可得率。</b>同批 12 只票实测，401 根时有买卖点的只 <b>42%</b>、
641 根 <b>75%</b>（平均 6.2 个点）。所以证据卡在「零候选 + 本级别不足 800 根」时会直接提示先拉够根数，
别把「窗口断在中枢中途」读成「这票没机会」。</p>
<p><b>舍入备注</b>：表内数字都是「整数计数 ÷ 分母」四舍五入一位。强破位 40 根是 379/434 = 87.327%，
强破位 20 根是 395/434 = 91.014%；自己复算差 0.1 属于舍入，不是算错。</p>
<p>两池里点数 ≥25 且有双窗的票共 <b>35 只</b>，按 20 根 → 40 根形态分三类，各举真例（都是实数，没挑好看的说）：</p>
<ul>
<li><b>真例一（越拖越深，4 只）</b>：<code>sz002384</code> 39 个一卖点，20 根 27 个为负（69%、中位 −7.1%），
40 根 <b>29</b> 个为负（74%、中位 <b>−10.8%</b>）——负的比例略升、幅度更深，这是强破位点最典型的样子。</li>
<li><b>真例二（被反弹救回，10 只，最多的一类）</b>：<code>sz002028</code> 30 个一卖点，20 根 22 个为负（73%、中位 −3.3%），
40 根只剩 <b>15</b> 个为负（50%、中位 <b>−0.9%</b>）——反弹把近一半救回来了。
所以「20 根判对」不等于「40 根还成立」，持仓周期要和窗口对齐，别用 20 根的兑现率给 40 根的仓位找理由。</li>
<li><b>真例三（两窗同结论，7 只）</b>：<code>sz300054</code> 30 个一卖点，20 根 21 个为负（70%、中位 −5.2%）、
40 根 21 个为负（70%、中位 <b>−4.9%</b>）——兑现后不大反弹，属于「卖对了就一直跌」的类型。</li>
</ul>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g65">65 卖侧三档该印哪个池</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s8">66.8 卖点后「怎么走」：双达标窗口的峰值在 10 根，不在 40 根</h4>
<p>685 定的是「卖点后第 n 根收盘在卖点之下的概率」（兑现率），它越拖越高，到 40 根 74.9%、60 根 72.5%。
但真实持有体验不是只看「收盘在不在下面」——如果中途反弹回卖点上方 5%，多数人已经拿不住。
686 用同一批两池数据（<b>6338 个一卖点 / 734 票</b>，<code>seq</code> 46 根带 high/low 逐根还原）算第二个口径：
<b>双达标＝窗口内最低 ≤ −5% 且最高 &lt; +3%</b>（跌到位、也没反弹回难受位）。</p>
<table>
<tr><th>窗口</th><th>5 根</th><th>10 根</th><th>20 根</th><th>40 根</th><th>60 根</th></tr>
<tr><td>双达标（全部一卖）</td><td>68.0%</td><td><b>70.4%</b></td><td>61.6%</td><td>51.2%</td><td>48.6%</td></tr>
<tr><td>反弹过 +3%</td><td>9.5%</td><td>19.7%</td><td>34.5%</td><td>47.8%</td><td>50.6%</td></tr>
<tr><td>反弹过 +5%</td><td>3.4%</td><td>11.1%</td><td>24.9%</td><td>38.7%</td><td>41.8%</td></tr>
<tr><td>跌 ≥5%（只看有没有到位）</td><td>73.9%</td><td>86.4%</td><td>91.3%</td><td>93.9%</td><td>94.5%</td></tr>
<tr><td>兑现率（685，对照）</td><td>94.4%</td><td>86.8%</td><td>78.9%</td><td>74.9%</td><td>72.5%</td></tr>
</table>
<p><b>读法一：两个口径方向相反，这才是关键。</b>兑现率随窗口单调上升（走进来的「曾经跌过」越来越多），
双达标反而从 10 根开始下降——因为反弹把「跌到位」的收益吃掉了。所以「40 根兑现率 74.9%」不能当持有理由；
同一个 40 根，双达标只有 <b>51.2%</b>，接近一半的点会先跌后弹。</p>
<table>
<tr><th>档位</th><th>5 根</th><th>10 根</th><th>20 根</th><th>40 根</th><th>60 根</th></tr>
<tr><td>确认（n=1830）</td><td>91.1%</td><td>84.0%</td><td>68.7%</td><td>56.1%</td><td>53.3%</td></tr>
<tr><td>强确认（n=898）</td><td>97.9%</td><td>90.8%</td><td>76.7%</td><td>63.4%</td><td>60.5%</td></tr>
<tr><td>强破位（n=434）</td><td>98.6%</td><td>92.4%</td><td>83.4%</td><td>69.8%</td><td>65.9%</td></tr>
<tr><td>有确认（n=3162 / 681 票）</td><td><b>94.1%</b></td><td>87.1%</td><td>73.0%</td><td>60.1%</td><td>57.1%</td></tr>
<tr><td>无确认（n=3176 / 626 票）</td><td>42.0%</td><td><b>53.8%</b></td><td>50.3%</td><td>42.3%</td><td>40.3%</td></tr>
</table>
<p><b>读法二：有确认档 5 根 94.1% 是全表最高格</b>（2974/3162），意思是「卖点带承接确认」时，
后 5 根内跌 ≥5% 且没反弹过 +3% 的比例 94.1%。这类点<b>不该等 20 根</b>：20 根只剩 73.0%，40 根 60.1%。</p>
<p><b>读法三：无确认档 5 根只有 42.0%</b>（1334/3176），它的峰值在 10 根 53.8%（1709/3176），
40 根又回到 42.3%。也就是说无确认一卖本质是「弱信号 + 弱执行」：拿它的 40 根 88.0% 兑现率说服自己继续持有，
是拿错指标。顺便，无确认档 40 根反弹过 +3% 的比例是 <b>55.5%</b>——一半以上会先跌后弹。</p>
<p><b>读法四：反弹率随窗口近线性上升，这就是「拖」的代价。</b>反弹过 +3%：9.5 → 19.7 → 34.5 → 47.8 → 50.6%，
40 根近一半、60 根过半。它不是「偶发噪声」，是可预测的单调趋势。
另一个口径印证同一件事：<b>「窗口内没有一根收盘回到卖点上方」</b>的比例 81.4 / 69.8 / 56.1 / <b>44.8</b> / 42.5%——
到 40 根，一半以上的点已经在中途把收盘送回卖点之上。</p>
<p><b>读法五：档位差的是「5 根内会不会塌」，不是「走得多快」。</b>「5 根内已经跌到 −5%」的比例：
全部 73.9%、<b>有确认 96.9%</b>、<b>无确认只有 51.0%</b>；5 根内最低收盘的中位数也印证——有确认 −10.9%、无确认 −5.1%。
所以无确认档 5 根双达标只有 42.0%，主因不是反弹吃掉，而是<b>一半的点前 5 根根本没跌到位</b>。
这条把「无确认拖到 10 根」从经验说法变成了机制：不是它慢，是它常常还没开始。</p>
<p>三只真例（实数，没挑好看的说）：</p>
<ul>
<li><b>例一（5 根就到位，全程没回卖点）</b>：<code>sz002212</code> 2020-07-13 强确认 / 只顺势，卖点收盘 90.74。
5 根最低 −16.6%、最高 −1.5%；10 根 −22.5% / −1.5%；20 根 −22.9% / −1.5%——这种点等 20 根是白等，5 根已经走完。</li>
<li><b>例二（5 根没到位、先反弹 4%，10 根才崩）</b>：<code>sz002708</code> 2026-05-19 无确认，卖点收盘 48.91。
5 根最低只 −3.8%、最高 <b>+4.0%</b>；10 根 −15.4%；20 根 −16.8%。
这种点 5 根内走是「平走」，第 10 根才给肉——所以无确认档的最优窗口是 10 根，不是 5 根。</li>
<li><b>例三（跌到位又被反弹吃掉）</b>：<code>sz002439</code> 2020-04-07 无确认，卖点收盘 311.32。
5 根 −8.6% / +0.9%；10 根 −8.6% / +2.3%；20 根最低还是 −8.6%，但最高到了 <b>+9.3%</b>——
跌是跌了，可 20 根内弹回卖点上方 9%，这就是双达标判「不达标」的样子。</li>
</ul>
<p><b>怎么用（卡面顺序）</b>：先看 5 根双达标判「能不能立刻走」，再看 10 根判「最迟何时走」；
40 / 60 根只用于复盘与「卖错」归因，不用来等。有确认档 5 根内走，无确认档别拖过 10 根。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s7">66.7 40 根补上了</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s9">66.9 先看首根：卖点后第 1 根收盘涨跌决定窗口</h4>
<p>686 说「双达标峰值在 10 根」，那是全样本平均。把 6338 个一卖点按<b>卖点后第 1 根收盘涨跌</b>切开，会发现
这条曲线其实是<b>一条单调的斜线</b>——首根跌得越狠，10 根内越干净；首根还在涨，10 根只剩两成。</p>
<p>先说一件必须讲清的事：<b>档位和首根跌幅是同一件事</b>。6338 点里，有确认（n=3162）与「首根收盘 ≤−3%」<b>完全重合</b>（集合相等，误差 0），
无确认（n=3176）就是「首根 >−3%」。所以 687 不是又一个新维度，而是把<b>无确认档内部再切三刀</b>、
把 686 那个 53.8% 的平均值拆成四段真值。</p>
<table>
<tr><th>无确认内按首根收盘</th><th>n</th><th>5 根双达标</th><th>10 根双达标</th><th>10 根反弹过 +3%</th><th>40 根跌≥5%</th><th>40 根最低中位</th></tr>
<tr><td>首根 ≤−1%</td><td>1775</td><td>54.9%</td><td><b>66.1%</b></td><td>18.1%</td><td>91.6%</td><td>−13.71%</td></tr>
<tr><td>首根 −1~0</td><td>759</td><td>31.1%</td><td>46.1%</td><td>24.4%</td><td>79.1%</td><td>−11.05%</td></tr>
<tr><td>首根 0~+1</td><td>337</td><td>27.0%</td><td>40.7%</td><td>36.2%</td><td>84.6%</td><td>−11.74%</td></tr>
<tr><td>首根 +1~+3</td><td>234</td><td>14.1%</td><td><b>20.9%</b></td><td><b>70.9%</b></td><td>91.9%</td><td>−16.99%</td></tr>
<tr><td>首根 &gt;+3</td><td>71</td><td>0%</td><td>0%</td><td>100%</td><td>97.2%</td><td>−21.07%</td></tr>
</table>
<p><b>读法一：这是一条斜线，不是二值开关。</b>10 根双达标：66.1 → 46.1 → 40.7 → 20.9，四档每档都在掉；
对应的反弹率 18.1 → 24.4 → 36.2 → 70.9，几乎翻倍再翻倍。<b>首根涨过 +1%，反弹概率就过半</b>。</p>
<p><b>单池复核</b>（防「合并池造出来的斜线」）：池A（851 票 2125 点）10 根 66.8 / 47.5 / 39.0 / 20.5，反弹 19.5 / 24.4 / 38.1 / 71.8；
池B（374 票 1051 点）10 根 64.5 / 43.7 / 43.7 / 21.8，反弹 15.2 / 24.3 / 32.8 / 69.2。两池各自都单调不增，反弹率两池都是单调递增。</p>
<p><b>读法二：「首根 &gt;+3 全 0」是定义性归零，不能当「更差」的证据。</b>双达标要求窗口最高 &lt; +3%，首根最高已过 +3%，
按定义就不可能合格（所以 100% 反弹）。它的真实表现反而最惨烈：40 根最低中位 −21.1%、97.2% 跌过 5%——
<b>跌得最狠的那批，恰恰是路径最脏的那批</b>。</p>
<p><b>读法三：收涨不等于「信号失效」，只是「不能等」。</b>首根 +1~+3 那档 40 根 91.9% 跌过 5%、最低中位 −17.0%，
兑现率（收盘在卖点之下）r40&lt;0 占 75.2%——跌是照跌，甚至更狠；不干净的是一路上的反弹（82.1% 过 +3%、最高中位 +5.41%）。
所以正确动作不是「忽略这个卖点」，而是<b>「别给它 10 根的耐心」</b>。</p>
<p><b>读法四：把 686 的 53.8% 拆开看。</b>无确认 10 根 53.8% 是这四档的加权平均；
如果手里这一笔首根已经收涨，你面对的其实是 40.7%（0~+1）或 20.9%（+1~+3），不是 53.8%。</p>
<p>五只真例（每个桶各一只「典型」样本，取该桶 20 根中位路径最近的）：</p>
<ul>
<li><b>首根 ≤−1%</b>：<code>sz000533</code> 2023-02-16（卖点收盘 10.04，首根 −2.09%）。5 根 −3.7% / −0.6%；10 根 −4.2% / +1.0%；20 根 −10.6% / +1.0%——慢跌型，10 根还没到 −5%，20 根才塌。</li>
<li><b>首根 −1~0</b>：<code>sh600039</code> 2022-11-22（88.37，首根 −0.86%）。5 根 −1.6% / +2.3%；10 根 −3.2% / +2.3%；20 根 −8.6% / +2.3%——首根小跌，路径已经开始不干净（+2.3% 贴着上限）。</li>
<li><b>首根 0~+1</b>：<code>sh688617</code> 2025-04-23（628.54，首根 +0.58%）。5 根 −3.4% / <b>+3.6%</b>——第 5 根内就反弹越线，双达标已判死；10 根 −7.7% / +3.6% 只是跌得更多，路径照样脏。</li>
<li><b>首根 +1~+3</b>：<code>sz300677</code> 2021-08-02（359.50，首根 +2.89%）。5 根 −7.7% / +4.7%；20 根 −12.6% / +4.7%——跌 7.7% 却一路弹在 +4.7%，是「跌到位但拿不住」的标准样子。</li>
<li><b>首根 &gt;+3</b>：<code>sz002903</code> 2026-03-11（45.27，首根 +6.23%）。5 根 −6.5% / +7.2%；20 根 −13.9% / +7.2%——20 根既跌 13.9% 又弹 7.2%，两个方向都不含糊。</li>
</ul>
<p><b>怎么用（顺序）</b>：拿到一卖，先看<b>卖点后第 1 根收盘</b>（这根一出来就能算，不用等 10 根）：
≤−1% 按 10 根执行；−1~0 压到 10 根上限并准备提前走；0~+1 只给 5 根；+1 以上直接当「不等型」处理——
减仓不要等回抽，因为回抽概率 70.9%。有确认档等价于「首根 ≤−3%」，按 686 的 5 根 94.1% 执行即可。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s8">66.8 双达标峰值 10 根</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s10">66.10 第二根确认：首根跌了之后，第 2 根还得再跌</h4>
<p>687 说「首根 ≤−1% 时 10 根双达标 66.1%」。但这一档 1775 个点里，第 2 根有的继续跌、有的横住、有的直接弹回去。
把首根 ≤−1% 的 1775 点按<b>第 2 根相对首根</b>的走法切成三态，66.1% 立刻分成三块：</p>
<table>
<tr><th>第 2 根相对第 1 根</th><th>n</th><th>5 根双达标</th><th>10 根双达标</th><th>40 根双达标</th><th>失败·弹过 +3%</th><th>失败·没跌到 −5%</th></tr>
<tr><td>续跌 ≥1pp</td><td>808</td><td><b>78.5%</b></td><td><b>78.7%</b></td><td>57.5%</td><td>15.2%</td><td>7.5%</td></tr>
<tr><td>平 ±1pp</td><td>758</td><td>36.7%</td><td>56.1%</td><td>49.5%</td><td>17.2%</td><td><b>33.4%</b></td></tr>
<tr><td>反弹 ≥1pp</td><td>209</td><td>29.7%</td><td>53.6%</td><td>39.7%</td><td><b>33.0%</b></td><td>21.5%</td></tr>
</table>
<p><b>读法一：续跌档 5 根 78.5% ≈ 10 根 78.7%。</b>这一档<b>第 5 根内就已经到位</b>，再往后等没有增量。
所以「首根跌 + 第 2 根继续跌」的一笔，等到第 5 根就可以执行，不必按 10 根的表走。</p>
<p><b>读法二：这条筛子真正筛的是「磨」，不是「跌深」。</b>「平」档 33.4% 的失败全部卡在「10 根没跌到 −5%」——
横住不动的一卖，最常见的结局不是反弹，而是<b>慢慢磨</b>。续跌档同一项只有 7.5%。
这与 665 那条「末档磨占 73.8%」是同一现象的正面表述：<b>磨是可以提前识别的</b>。</p>
<p><b>读法三：反弹档的失败不是「不跌」，是「弹脏」。</b>反弹 ≥1pp 那 209 点，20 根最低中位 −11.29%（跌得一点不少），
但 33.0% 在 10 根内弹过 +3%，把双达标判死。所以这一档要防的不是跌幅，是<b>回抽</b>——减仓别等回抽。</p>
<p><b>读法四：为什么不做「第 2 / 第 3 根累积」的档？</b>试过了，数字看着更猛、结论不能用：
按累积涨跌（≤−1 / −1~0 / 0~+1 / &gt;+1）切，第 2 根是 62.6 / 35.2 / 40.0 / 14.0，第 3 根是 60.4 / 31.2 / 27.2 / 12.3，
极差 48.6 / 48.2pp 比首根的 45.2pp 还大，但<b>非单调</b>——−1~0 档反而低于 0~+1 档。
非单调的分档在盘面上没法用（你不知道该按哪一档执行），所以只保留<b>形态档</b>（续跌 / 平 / 反弹），不做累积档。</p>
<p><b>单池复核</b>：续跌档池A 79.5%（572）、池B 76.7%（236）；反弹档池A 51.5%（134）、池B 57.3%（75）。两池同向，非合并池假象。</p>
<p>三只真例（续跌两只、反弹一只）：</p>
<ul>
<li><b>续跌（对）</b>：<code>sh601128</code> 2020-07-07（9.06，首根 −1.10%、第 2 根 <b>−5.19%</b>）。5 根 −6.3% / +0.7%；10 根 −8.4% / +0.7%——两根就把窗口打开，第 5 根已到位。</li>
<li><b>续跌（对）</b>：<code>sh601179</code> 2020-10-13（5.53，首根 −1.63%、第 2 根 −3.07%）。5 根 −4.7% / +0.9%；10 根 −7.2% / +0.9%——跌幅不算极端，但一路干净。</li>
<li><b>反弹（脏）</b>：<code>sh603728</code> 2025-09-25（109.30，首根 −2.22%、第 2 根 <b>+1.15%</b>）。5 根 −7.0% / +3.2%；10 根 −19.8% / +3.2%——跌了 19.8%，但最高弹过 +3.2%，双达标照样不成立。</li>
</ul>
<p><b>怎么用（接在 66.9 之后）</b>：首根 ≤−1% 时别急着定窗口，等第 2 根收盘：续跌 ≥1pp → 按 5 根执行（78.5% 已到位）；
平 ±1pp → 先当「磨」处理，压到 5 根且准备分批；反弹 ≥1pp → 当「不等型」，减仓不等回抽（该档 33.0% 会弹过 +3%）。</p>

<h4 id="g66s11">66.11 这条筛子能用到哪：适用范围实测</h4>
<p>66.10 的三态只在「首根 ≤−1%」那 1775 点里验证过。这一节把同一条筛子换四个池子跑，看它到底能推到哪。</p>
<table>
<tr><th>池子</th><th>n</th><th>基准</th><th>续跌</th><th>平</th><th>反弹</th><th>判定</th></tr>
<tr><td>首根 ≤−1%（66.10）</td><td>1775</td><td>66.1%</td><td><b>78.7%</b></td><td>56.1%</td><td>53.6%</td><td>强因子，+12.6pp</td></tr>
<tr><td>首根 &gt;−1%</td><td>1401</td><td>38.3%</td><td>43.0%</td><td>35.3%</td><td><b>14.9%</b></td><td>弱因子，+4.8pp</td></tr>
<tr><td>全体无确认一卖</td><td>3176</td><td>53.8%</td><td>61.2%</td><td>47.6%</td><td>41.6%</td><td>可当粗筛，极差 19.6pp</td></tr>
<tr><td>全部一卖（含确认）</td><td>6338</td><td>70.4%</td><td>74.6%</td><td>65.6%</td><td><b>68.3%</b></td><td><b>非单调，禁用</b></td></tr>
</table>
<p><b>读法一：它是「首根已跌」时的强化因子，不是通用因子。</b>首根 ≤−1% 时，续跌把 66.1% 抬到 78.7%（+12.6pp）；首根没跌时，续跌只把 38.3% 抬到 43.0%（+4.8pp）。同一套阈值，效力差三倍。</p>
<p><b>读法二：真正跨池可用的不是「续跌」，是「首根没跌 + 第 2 根还弹」这个否定档。</b>94 个点里 10 根双达标只有 <b>14.9%</b>，而会弹过 +3% 的占 <b>63.8%</b>——也就是三只里两只直接弹穿。这不是「跌少」，是「根本不会跌」。用法很直接：<b>别在弹上加弹</b>，首根没跌就别拿第 2 根反弹当卖点成立。</p>
<p><b>读法三：混进「有确认」样本就失效，禁止套用。</b>全部一卖 6338 点：续跌 74.6 / 平 65.6 / 反弹 <b>68.3</b>——反弹档反而高于平档，非单调。原因不难猜：有确认的一卖本身就是「首根 ≤−3%」的重跌样本，第 2 根弹一下往往只是超跌反抽，后面照跌。所以这条筛子的适用边界是<b>「首根 ≤−1% 至 −3% 之间」</b>，不能上到全量池。</p>
<p><b>读法四：反弹档内再按第 3 根切，样本不够，只登记不采用。</b>688 的反弹档 209 点里，第 3 根续跌 132（56.8%）、平 66（47.0%）、再反弹 11（54.5%）。方向合理（第 3 根续跌略好），但最小桶只有 11 个点，结论不可用，标记待验。</p>
<p><b>怎么用</b>：只在首根落在 −1% ~ −3% 之间时才用 66.10 的三态；首根没跌（&gt;−1%）时，反过来把「第 2 根反弹 ≥1pp」当<b>排除信号</b>（该档 63.8% 会弹过 +3%）；首根 ≤−3%（有确认）时不用这条，直接按 686 的 94.1% 走。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s10">66.10 第二根确认</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s12">66.12 更正：66.11 说的「+4.8pp」是聚合骗人</h4>
<p>66.11 给的结论是「首根没跌时第 2 根形态只是弱因子（+4.8pp）」。这句话没错，但它<b>回答的不是你想问的问题</b>——它算的是把「首根 −1~0」「0~+1」「&gt;+1」三档<b>合并成一堆</b>之后的平均值。把三档拆开、各算续跌档相对<b>本档自己的基准</b>，结论完全不同：</p>
<table>
<tr><th>首根档</th><th>n</th><th>本档基准</th><th>续跌档</th><th>提升</th><th>池A 提升</th><th>池B 提升</th><th>反弹档</th></tr>
<tr><td>−3~−1</td><td>1775</td><td>66.08%</td><td><b>78.71%</b></td><td><b>+12.63pp</b></td><td>+12.74</td><td>+12.18</td><td>53.59%</td></tr>
<tr><td>−1~0</td><td>759</td><td>46.11%</td><td><b>57.50%</b></td><td><b>+11.39pp</b></td><td>+11.50</td><td>+11.30</td><td>24.07%（n=54）</td></tr>
<tr><td>0~+1</td><td>337</td><td>40.65%</td><td>47.21%</td><td>+6.55pp</td><td>+6.25</td><td>+7.01</td><td>4.55%（n=22）</td></tr>
<tr><td>&gt;+1</td><td>305</td><td>16.07%</td><td>16.37%</td><td>+0.31pp</td><td>+1.37</td><td><b>−1.75</b></td><td>0.00%</td></tr>
</table>
<p><b>为什么合并会骗人。</b>把后三档合起来算，基准 38.26%、续跌 43.04%，得 +4.781pp，和 66.11 写的一模一样。问题在于这三档的基准差得远（46.1 / 40.7 / 16.1），而效力最差的「&gt;+1」档有 305 点、占了合并档的 22%，把平均值拖平。这就是统计上的<b>辛普森悖论</b>：每一档单独看都有 11% 以上的提升，合并成一个数就只剩 4.8%。</p>
<p><b>读法一：C 档（−1~0）和 B 档效力几乎一样。</b>+11.39 对 +12.63，两池也都是 +11.5/+11.3 对 +12.7/+12.2，四舍五入后是同一个量级。所以 66.11 说「只在首根 ≤−1% 才是强因子」这句话是错的——错在它用合并值代替了 C 档的真值。</p>
<p><b>读法二：真正失效的只有「首根 &gt;+1」。</b>这一档基准只有 16.07%（本来就不会跌），续跌档 16.37%、提升 +0.31pp，而且池A +1.37 / 池B −1.75 <b>两池反向</b>——这正是「信号不存在」的典型形状，不是「信号弱」。反过来说：首根已经在涨超过 1% 时，别再用第 2 根去判，它连方向都不给。</p>
<p><b>读法三：D 档（0~+1）是中间态，别当强因子用。</b>+6.55pp（两池 +6.25/+7.01，同向但不强）。这档可以用，但要按「打折的强因子」对待，不能拿 B/C 档的 78.7% 去套。</p>
<p><b>读法四：C/D 档的反弹格更毒。</b>C 档反弹 24.07%（n=54）、D 档反弹 4.55%（n=22）——都比本档基准低 22pp 和 36pp。样本小，只当方向证据：<b>首根微跌 + 第 2 根反弹，比首根大跌 + 第 2 根反弹更该放弃</b>。这和 66.11 的「别在弹上加弹」是同一件事的两个强度。</p>
<p><b>怎么用（覆盖 66.11 的边界）</b>：适用边界从「−3~−1」扩到 <b>−3%~+1%</b>。落在这区间：续跌档按本档数字执行（B 78.7 / C 57.5 / D 47.2），不要跨档套数；反弹档一律当排除信号。首根 &gt;+1%：整条筛子作废，按「本来就不会跌」处理，别再看第 2 根。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s11">66.11 适用范围</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s13">66.13 第二道筛子：离 20 日低点多远（t20）</h4>
<p>66.10~66.12 都只在说「首根怎么跌、第 2 根怎么走」。这一节加一个<b>跟这两件事几乎无关</b>的维度：<b>t20 = 点当日收盘价相对 20 日最低价的涨幅</b>。它小，说明这个一卖点刚从底部起来；它大，说明已经离低点涨了一截。</p>
<p>为什么值得单独拿出来：t20 与「首根幅度」的 Spearman ρ 只有 <b>−0.105</b>（几乎无关），与「20 日涨幅 r20」ρ = 0.551（同族但不重合）。也就是说它不是 66.10 的重述，可以<b>叠在上面用</b>。</p>
<p>切点取全池（3176 点）三分位：<b>2.13 / 5.12</b>，分「低（≤2.13）」「中」「高（&gt;5.12）」。四档各算一遍：</p>
<table>
<tr><th>首根档</th><th>本档基准</th><th>t20 低</th><th>t20 中</th><th>t20 高</th></tr>
<tr><td>−3~−1</td><td>66.08%</td><td><b>80.12%</b>（n=513）</td><td><b>81.29%</b>（n=668）</td><td><b>36.87%</b>（n=594）</td></tr>
<tr><td>−1~0</td><td>46.11%</td><td><b>64.24%</b>（n=288）</td><td>43.50%（n=223）</td><td>27.42%（n=248）</td></tr>
<tr><td>0~+1</td><td>40.65%</td><td><b>65.47%</b>（n=139）</td><td>23.75%（n=80）</td><td>22.88%（n=118）</td></tr>
<tr><td>&gt;+1</td><td>16.07%</td><td>32.50%（n=120）</td><td>3.49%（n=86）</td><td>7.07%（n=99）</td></tr>
</table>
<p>再把 66.10 的「第 2 根续跌」叠上去，取 t20 低 / 中：</p>
<table>
<tr><th>组合</th><th>n</th><th>10 根双达标</th><th>池A / 池B</th><th>相对续跌档</th></tr>
<tr><td>−3~−1 续跌 + t20 低</td><td>288</td><td><b>91.32%</b></td><td>93.14 / 86.90</td><td>+12.61pp</td></tr>
<tr><td>−3~−1 续跌 + t20 中</td><td>284</td><td><b>92.25%</b></td><td>93.24 / 89.61</td><td>+13.54pp</td></tr>
<tr><td>−3~−1 续跌 + t20 高</td><td>236</td><td>47.03%</td><td>44.72 / 52.00</td><td>−31.68pp</td></tr>
<tr><td>−1~0 续跌 + t20 低</td><td>135</td><td><b>82.22%</b></td><td>84.44 / 77.78</td><td>+24.72pp</td></tr>
<tr><td>−1~0 续跌 + t20 高</td><td>128</td><td>34.38%</td><td>35.37 / 32.61</td><td>−23.12pp</td></tr>
</table>
<p><b>读法一：t20 低或中时，四档全部提升，且提升幅度随首根档变浅而变大。</b>B 档 +14pp、C 档 +18pp、D 档 +25pp、E 档 +16pp。这一档因子不是「只在强档里锦上添花」，它在弱档里救命——D 档（0~+1）本来 40.65%，t20 低的时候是 65.47%。</p>
<p><b>读法二：t20 高是这整套筛子里最硬的排除。</b>B 档 66.08 → 36.87（−29.2pp），是四档里跌得最狠的；C 掉到 27.42、D 22.88、E 7.07。含义很直白：<b>已经离 20 日低点涨过 5% 以上的一卖点，后面连「再跌到 −5%」的幅度都不够</b>，10 根内既跌不到 −5%、也不会一直在 +3% 以下——两头不满足，双达标自然崩。这一档不要「打折使用」，直接按 30% 以下对待。</p>
<p><b>读法三：叠起来是本条链目前最高的一格。</b>−3~−1 且第 2 根续跌且 t20 ≤2.13 → <b>91.32%（n=288）</b>；t20 中 → 92.25%（n=284）。两池分别 93.14/86.90 与 93.24/89.61，同向、间距 6~7pp。C 档同样管用：57.50 → 82.22（n=135）。</p>
<p><b>读法四：这不是切点挑出来的。</b>把 B 档续跌的 t20 门槛从 1.0 一路挪到 5.12，命中率是 95.9 / 90.3 / 91.3 / 93.0 / 93.7 / 93.5 / 91.8——<b>整整 6 个门槛都落在 90~96%</b>，不存在「只有 2.13 才好」的尖峰。换同族的 ri20 口径复做，B 档 91.6 / 91.8 / 62.8、C 档 78.7 / 72.9 / 43.0，方向完全一致。</p>
<p><b>年份稳定性（如实说）</b>：B 档续跌 + t20 低，2020~2026 依次 95.8 / 97.1 / 94.1 / 89.6 / <b>76.9</b> / 88.5 / 94.9（2024 最弱，n=26）；C 档 100.0 / 95.0 / 90.0 / 93.3 / 73.7 / <b>65.4</b> / 79.4（2025 最弱，n=26）。整体仍在基准之上，但 2024~2025 有衰减，不能当成恒定 90%。</p>
<p><b>怎么用</b>：先按 66.12 定首根档（−3~+1 有效），再看第 2 根（续跌/平/反弹），最后看 t20——<b>t20 ≤2.13 或中档 → 按上表提升值用；t20 &gt;5.12 → 一律按 30% 以下对待，不再引用 66.10 的高值</b>。三段都满足（首根 ≤−1、第 2 根续跌、t20 低）才是这条链最强的形态，命中的是 91%~92% 那一格。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s12">66.12 聚合骗人</a>
<button data-back="more">← 返回更多</button>
</div>
<h4 id="g66s14">66.14 首根就涨那一档怎么判 + 极弱势双确认</h4>
<p>66.10~66.13 的结论对「首根就涨（&gt;+1%）」这一档一直不好使——它本来只有 <b>16.07%（n=305）</b>，是全表最弱的一档，690 已经证明用「首根档」判它是失效的（两池反向）。这一节给它单独定一把尺，并顺手挖出一条目前最硬的正向组合。</p>

<p><b>一、E 档唯一的刻度是 t20 极低。</b>把 t20 上限从 0.5 一路挪到 5.12：</p>
<table>
<tr><th>t20 上限</th><th>样本 n</th><th>10 根双达标</th><th>相对本档基准 16.07%</th></tr>
<tr><td>&lt;0.5</td><td>24</td><td>50.00%</td><td>+33.9pp</td></tr>
<tr><td>&lt;1.0</td><td>52</td><td>46.15%</td><td>+30.1pp</td></tr>
<tr><td><b>&lt;1.368</b>（下四分位）</td><td><b>76</b></td><td><b>44.74%</b></td><td><b>+28.7pp</b></td></tr>
<tr><td>&lt;1.8</td><td>104</td><td>36.54%</td><td>+20.5pp</td></tr>
<tr><td>&lt;2.13（全池三分位）</td><td>120</td><td>32.50%</td><td>+16.4pp</td></tr>
<tr><td>&lt;2.635</td><td>152</td><td>26.32%</td><td>+10.3pp</td></tr>
<tr><td>&lt;3.5</td><td>172</td><td>23.26%</td><td>+7.2pp</td></tr>
<tr><td>&lt;5.12</td><td>206</td><td>20.39%</td><td>+4.3pp</td></tr>
</table>
<p>八个门槛<b>单调下降、个个高于 16.07%</b>，不是靠某一个切点挑出来的。两池同向（池A 46.67 / n=45，池B 41.94 / n=31），分年也不翻转：2020 28.6(7) / 2021 36.4(11) / 2022 69.2(13) / 2023 36.4(11) / 2024 50.0(8) / 2025 40.0(10) / 2026 43.8(16)。</p>

<p><b>二、E 档别再叠第 2 根——它在这里没有信息量。</b>同一批 305 个点按第 2 根形态分：续跌 <b>16.37%（n=226）</b>、平 19.67%（n=61）、反弹 0.0%（n=18），三者分不开。而 t20 低的 76 个点里，续跌 42.86%（n=63）和不续跌 53.85%（n=13）也差不多。反过来在 −3~−1 那一档，第 2 根是决定性的（66.10）。<b>所以「第 2 根筛子」是分档适用的，不是全局规则。</b></p>

<p><b>三、极弱势双确认：t20 低 + r20 低 = 127 点全部兑现。</b>在「首根 −3~−1 且第 2 根续跌」这 808 个点上，再要求 <b>t20 &lt;2.13 且 r20 &lt;−9.67</b>：</p>
<table>
<tr><th>条件</th><th>样本 n</th><th>10 根双达标</th><th>相对续跌档 78.71%</th></tr>
<tr><td>仅 t20 &lt;2.13</td><td>288</td><td>91.32%</td><td>+12.6pp</td></tr>
<tr><td>仅 r20 &lt;−9.67</td><td>270</td><td>91.11%</td><td>+12.4pp</td></tr>
<tr><td><b>t20 &lt;2.13 且 r20 &lt;−9.67</b></td><td><b>127</b></td><td><b>100.00%</b></td><td><b>+21.3pp</b></td></tr>
<tr><td>两者之一满足</td><td>431</td><td>88.63%</td><td>+9.9pp</td></tr>
</table>
<p>池A 93 点 100%、池B 34 点 100%，2019~2026 八年每年 100%。而且这不是阈值精挑：把 t20 上限取 1.0 / 1.5 / 2.13 / 3.0 / 4.0、r20 上限取 −15 / −12 / −9.67 / −7 / −5，<b>15 个格子全部 ≥98.1%</b>，最宽一格（t20 &lt;4.0 且 r20 &lt;−9.67）是 <b>219 点 100%</b>。反向也硬：t20 ≥5.12 掉到 47.0%（n=236）、r20 ≥−1.83 掉到 59.4%（n=271）、两者都高 49.7%（n=177）。</p>

<p><b>读法一：100% 不要当成必胜。</b>t20 和 r20 都是「位置」量，两者同时满足等于说「这个点本身就处在极弱势区」——它描述的是状态，不是因果预测。样本内 127 点全中，实盘按 <b>≥95%</b> 对待，仓位仍要按常规风控走。</p>
<p><b>读法二：r20 替代不了 t20。</b>B 续跌档 r20 三档是 91.08（269）/ 85.50（269）/ 59.63（270），对应 t20 是 92.19 / <b>93.68</b> / <b>50.37</b>——中档差 8.2pp、高档 t20 更锋利。C 档低档也更弱（77.50 对 82.50）、高档相近（35.00 对 34.17），但中档略反（60.00 对 55.83）——所以 r20 更不能替代 t20。所以<b>主口径仍是 t20，r20 只用来做交叉确认</b>（也就是上面那个双确认组合）。</p>
<p><b>读法三：E 档用「有戏/没戏」而不是精确概率。</b>n=76 的 44.74% 波动会很大，把它当成「t20 &lt;1.37 才值得看一眼，否则这档基本放弃」的门槛，别当成 45% 的精确胜率。</p>
<p><b>读法四：分档适用要写进脑子。</b>同一套「续跌 → 有效」的结论，在 −3~−1 成立（+12.6pp）、在 −1~0 成立（+24.7pp）、在 E 档完全不成立（16.37 vs 19.67 vs 0.0）。<b>任何筛子都要先问「它在哪一档成立」，再问「它有多强」。</b></p>

<p><b>怎么用</b>：先按 66.12 定首根档；若落在 −3~+1，按 66.10~66.13 走（第 2 根 → t20）；若落在 &gt;+1，别叠第 2 根，只看 <b>t20 &lt;1.37 → 有戏（约 45%），否则放弃</b>。想再收紧，就加 r20 &lt;−9.67 做双确认（样本内 100%，实盘按 ≥95%）。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s13">66.13 第二道筛子</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s15">66.15 回头扫 66.11：一条升级、三条改口</h4>
<p>66.11 是 689 轮定的「适用范围」，其中三条结论当时是合在一起算的。按 66.12 立下的「逐档拆开、不许合并」重算一遍，一条要升级、三条要改口。这一节全是修正，<b>请以本节为准覆盖 66.11</b>。</p>

<p><b>一、升级：极弱势双确认不必绑「第 2 根续跌」，但必须卡「首根 ≤+1%」。</b>66.14 那 127 点是绑在「B 续跌」808 点上的，实测这是窄化用法。同一组切点（t20 &lt;2.13 且 r20 &lt;−9.67）直接套四个首根档：</p>
<table>
<tr><th>首根档</th><th>本档样本</th><th>双确认 n</th><th>10 根双达标</th><th>结论</th></tr>
<tr><td>−3~−1（B）</td><td>1775</td><td>168</td><td><b>99.40%</b></td><td>可用（池A 100/118、池B 98.0/50）</td></tr>
<tr><td>−1~0（C）</td><td>759</td><td>82</td><td><b>100.00%</b></td><td>可用（两池各 100）</td></tr>
<tr><td>0~+1（D）</td><td>337</td><td>51</td><td><b>96.08%</b></td><td>可用（池A 93.6/31、池B 100/20）</td></tr>
<tr><td>&gt;+1（E）</td><td>305</td><td>76</td><td style="color:#e5484d"><b>38.16%</b></td><td><b>禁用</b>（池A 36.7、池B 40.7）</td></tr>
<tr><td colspan="2"><b>B+C+D 合并</b></td><td><b>301</b></td><td><b>99.00%</b></td><td>池A 99.03/206、池B 98.95/95</td></tr>
</table>
<p>301 点分年 2019~2026 是 100 / 100 / 100 / 100 / <b>93.94</b> / <b>96.55</b> / 100 / 100（只有 2023、2024 两年不满 100）。覆盖从 127 点扩到 301 点（2.4 倍），精度只从 100% 降到 99.00%。<b>而且第 2 根真的不是门槛</b>：B 档里续跌的 127 点 100%，<b>非续跌的 41 点也有 97.56%</b>——差 2.4pp 是 41 点样本的噪声。</p>
<p>唯一硬门槛是<b>首根 ≤+1%</b>。E 档同一条筛子只剩 38.16%，原因是那 305 个点本身还在涨，「离 20 日低点近」这种位置描述对已经不跌的点不成立。</p>

<p><b>二、改口：66.11 说「首根没跌 + 第 2 根还弹 ≥1pp 的 94 点是硬排除」——方向对，但它是标签，不是过滤器。</b></p>
<table>
<tr><th>档</th><th>被标中 n</th><th>10 根双达标</th><th>10 根内弹过 +3%</th><th>拿它过滤本档能抬</th></tr>
<tr><td>−1~0（C）</td><td>54</td><td>24.07%</td><td>40.74%</td><td>+1.69pp</td></tr>
<tr><td>0~+1（D）</td><td>22</td><td style="color:#e5484d"><b>4.55%</b></td><td>90.91%</td><td>+2.52pp</td></tr>
<tr><td>&gt;+1（E）</td><td>18</td><td style="color:#e5484d"><b>0.00%</b></td><td>100.00%</td><td>+1.00pp</td></tr>
<tr><td colspan="2"><b>合计 94 点</b></td><td><b>14.89%</b></td><td><b>63.83%</b></td><td>B 档 +1.67pp</td></tr>
</table>
<p>三档都成立（D 档 4.55%、九成会弹过 +3%，筹码最脏），所以方向没错。但拿它去筛全池，各档基准只抬 +1.0~+2.5pp——因为被剔的只占 5.9%~11.8%。<b>正确用法是「标中即降权」</b>：被标中的点按「10 根持有期望 ≈15%」处理，而不是「筛掉后再看全池」。别拿它当「过滤器能提升多少」的证据。</p>

<p><b>三、改口：66.11 说「全体无确认 3176 点极差 19.6pp，可当通用粗筛」——这个合并值必须废。</b></p>
<table>
<tr><th>口径</th><th>续跌</th><th>平</th><th>反弹</th><th>极差</th></tr>
<tr><td>B（1775，基准 66.08）</td><td>78.71</td><td>56.07</td><td>53.59</td><td>25.12pp</td></tr>
<tr><td>C（759，基准 46.11）</td><td>57.50</td><td>37.68</td><td>24.07</td><td>33.43pp</td></tr>
<tr><td>D（337，基准 40.65）</td><td>47.21</td><td>36.44</td><td>4.55</td><td><b>42.66pp</b></td></tr>
<tr><td>E（305，基准 16.07）</td><td>16.37</td><td>19.67</td><td>0.00</td><td>19.67pp</td></tr>
<tr><td><b>全池合并（3176）</b></td><td>61.16</td><td>47.58</td><td>41.58</td><td style="color:#e5484d"><b>19.58pp</b></td></tr>
</table>
<p>合并后的极差 <b>19.58pp 比最小的档内极差（E 档 19.67pp）还低</b>，而 B 与 E 的基准差是 50.01pp——早就越过 66.12 定的「基准差 &gt;15pp 禁合并」。所以 19.6pp 不是「通用粗筛还算能用」，而是把 D 档真实的 42.66pp 压成了 19.58pp。<b>新规则（合并守卫的第二入口）：合并极差 ≤ 最小档内极差时，合并值系统性低估，禁用。</b>正确口径是四档各用各的：25.1 / 33.4 / 42.7 / 19.7，不许报全池合并值。</p>

<p><b>四、改口：t20 不用改成「年度自适应」——衰减是真的，但不在阈值上。</b>66.13 留了个担心：t20 在 2024~2025 掉到 76.9% / 88.5%。两种解释：①那两年股价离低点天然更远，2.13 从「极低」变成了「中等」，阈值错配；②就是这两年弱。</p>
<table>
<tr><th>年份</th><th>本池 n</th><th>t20 下二分位 p17</th><th>t20 中位</th><th>固定 2.13 精度</th><th>改成当年 p17</th><th>差</th></tr>
<tr><td>2020</td><td>257</td><td>1.52</td><td>3.65</td><td>82.67%</td><td>79.07%</td><td>−3.60</td></tr>
<tr><td>2021</td><td>415</td><td>1.60</td><td>3.62</td><td>83.48%</td><td>81.94%</td><td>−1.54</td></tr>
<tr><td>2022</td><td>381</td><td>1.28</td><td>2.99</td><td>85.60%</td><td>84.62%</td><td>−0.98</td></tr>
<tr><td>2023</td><td>387</td><td>1.22</td><td>2.91</td><td>66.44%</td><td>62.12%</td><td>−4.32</td></tr>
<tr><td>2024</td><td>347</td><td>1.27</td><td>3.05</td><td>63.03%</td><td>63.79%</td><td>+0.76</td></tr>
<tr><td>2025</td><td>734</td><td>1.28</td><td>3.67</td><td>53.81%</td><td>49.21%</td><td>−4.60</td></tr>
<tr><td>2026</td><td>617</td><td>1.27</td><td>2.97</td><td>67.10%</td><td>66.67%</td><td>−0.43</td></tr>
</table>
<p>t20 的年度分布几乎没动：p17 逐年 1.22~1.60、中位 2.91~3.67（全池 p17 1.30 / 中位 3.21），<b>假说①被否证</b>。换成「t20 &lt; 当年 p17」的自适应切点，8 年里 7 年更差、平均 <b>−3.21pp</b>（只有 2024 是 +0.76）⇒ <b>固定切点 2.13 / 5.12 保留，不要做自适应。</b></p>
<p>真正的衰减在「增量」上。B 续跌档里 t20 低档相对<b>本档基准</b>的提升量：2020 +16.88 / 2021 <b>+24.18</b> / 2022 +12.12 / 2023 +5.91 / 2024 +9.39 / 2025 +10.08 / 2026 +10.91——2021 见顶后掉进 6~11pp 区间并稳定下来。<b>2024 那个 76.92% 看着最差，其实是那一年 B 续跌档本档基准只有 67.53%（八年最低），相对仍有 +9.39pp。</b>把 2024+2025 合成 244 点：基准 75.00% → t20 &lt;2.13 的 87 点 85.06%（+10.06pp），那两年仍能用。</p>

<p><b>读法一：看「相对本档抬多少」，别看绝对命中率跨年比。</b>同一套筛子在不同年份的绝对精度会跟着大盘走（2024 全档都弱），拿绝对数比会误判成「筛子失效」。</p>
<p><b>读法二：合并前先问「最小档内极差是多少」。</b>如果合并后的极差比它的小，合并就已经在骗你了，不管方向有没有反转。</p>
<p><b>读法三：筛子和标签是两件事。</b>筛子看「剔掉后全池能抬多少」，标签看「被标中那批本身有多差」。66.11 那条 94 点显然是标签（被标中只有 14.9%），不是筛子（全池只抬 1.7pp）。</p>

<p><b>怎么用</b>：判断顺序改成——① 先定首根档（66.12）；② <b>首根 ≤+1% 且 t20 &lt;2.13 且 r20 &lt;−9.67 → 直接进「极弱势」B+C+D 301 点 99.00%（实盘按 ≥95%）</b>，不用再验第 2 根；③ 首根 &gt;+1% 走 66.14 的 t20 &lt;1.37（约 45%），<b>不要</b>把双确认套到这一档（只剩 38.2%）；④ 若被「首根没跌 + 第 2 根还弹」标中，按 10 根期望 15% 降权，不要指望筛掉它能提升整体。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s14">66.14 首根就涨与双确认</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s16">66.16 扩样到 4015 点：t20 管的不是「跌得深」，是「跌下去不弹回来」</h4>
<p>66.13~66.15 一路都在用「双达标」量 t20 的本事——窗口内最低 ≤−5% 且最高 &lt;+3%。但这个尺子有个毛病：<b>它把「有没有跌」和「跌完有没有弹」捆成一个数</b>。于是所有讨论都停在「命中率几成」，看不出 t20 到底在哪一侧起作用。这一节换一把尺子，把它拆开。</p>

<p><b>一、换口径：每点只问一件事——卖点后 N 根内，最高价有没有超过卖点收盘 +3%。</b>没有就算「不反弹」。这个定义里<b>不含任何 −5% 前置条件</b>，跟双达标不共享分母，所以它的结论不会被 66.11 的循环论证质疑。</p>
<table>
<tr><th>集合（10 根窗口）</th><th>n</th><th>不反弹率</th><th>弹过 +3%</th></tr>
<tr><td>全池</td><td>4015</td><td>72.08%</td><td>27.92%</td></tr>
<tr><td>t20 &lt; 2.13</td><td>1345</td><td><b>93.98%</b></td><td>6.02%</td></tr>
<tr><td>t20 ≥ 2.13</td><td>2670</td><td>61.05%</td><td>38.95%</td></tr>
<tr><td>B 档 ∩ t20&lt;2.13</td><td>657</td><td><b>100.00%</b></td><td>0.00%</td></tr>
<tr><td>C 档 ∩ t20&lt;2.13</td><td>366</td><td><b>100.00%</b></td><td>0.00%</td></tr>
<tr><td>D 档 ∩ t20&lt;2.13</td><td>181</td><td><b>100.00%</b></td><td>0.00%</td></tr>
<tr><td>E 档 ∩ t20&lt;2.13</td><td>141</td><td>42.55%</td><td>57.45%</td></tr>
</table>
<p>B、C、D 三档 t20 &lt;2.13 的 <b>1204 个点，在 5 / 10 / 15 / 20 根四个窗口下全部 0 例外</b>：卖点之后一个月内，没有一个点把价格送回卖点上方 3%。E 档只有 42.55%——这就是 66.14 说「E 档 t20 不适用」的机制：那一档的点本身还在涨，「离 20 日低点近」这种位置描述对已经不跌的点没有意义。</p>

<p><b>二、这个 100% 不是抽分母抽出来的。</b>反过来问一句：全池有多少点「跌够了 −5%」，其中又有多少会弹过 +3%？</p>
<table>
<tr><th>集合</th><th>全部</th><th>跌够 −5%</th><th>其中弹过 +3%</th><th>真失败率</th></tr>
<tr><td>全池</td><td>4015</td><td>3020</td><td>826</td><td style="color:#e5484d"><b>27.35%</b></td></tr>
<tr><td>B 档</td><td>2275</td><td>1826</td><td>329</td><td>18.02%</td></tr>
<tr><td>C 档</td><td>956</td><td>611</td><td>149</td><td>24.39%</td></tr>
<tr><td>D 档</td><td>416</td><td>280</td><td>106</td><td>37.86%</td></tr>
<tr><td>E 档</td><td>368</td><td>303</td><td>242</td><td style="color:#e5484d"><b>79.87%</b></td></tr>
<tr><td>双确认 B+C+D</td><td>390</td><td>386</td><td><b>0</b></td><td><b>0.00%</b></td></tr>
<tr><td>双确认 E</td><td>91</td><td>88</td><td>52</td><td>59.09%</td></tr>
</table>
<p>全池那些「跌够了」的点里，<b>还有 826 个（27.35%）会在 10 根内弹过 +3%</b>；而双确认挑出的 BCD 386 个跌够点，弹过的是 <b>0 个</b>。所以双确认不是把不合格点从分母里剔掉，而是真的把「会反弹」的那一批选走了。用一句话记住这两侧：<b>「会不会跌」控不住，「跌完会不会弹」控得住。</b></p>
<p>还顺手得到一条稳健性证据：换个口径之后 t20 的窗口区分度反而<b>变大</b>——10 根 +32.93pp、20 根 +54.01pp、30 根 +53.63pp、40 根 +50.05pp。如果是短窗噪声，差异该随窗口摊薄；实际是 20 根之后稳定在 50pp 上方。</p>
<p>对照 r20：单独用 r20 &lt;−9.67 筛，10 根不反弹只有 72.43%（n=1081）、20 根 71.05%，比 t20 单筛低 21pp 以上。这就是 692 说「r20 不能替代 t20」的量化差——两者管的不是同一件事，叠起来才把 BCD 推到 0 反弹。</p>

<p><b>三、20 根是有效期，30 根起开始掉。</b>还是那 1204 个点：</p>
<table>
<tr><th>窗口</th><th>5 根</th><th>10 根</th><th>15 根</th><th>20 根</th><th>30 根</th><th>40 根</th></tr>
<tr><td>不反弹率</td><td>100.00%</td><td>100.00%</td><td>100.00%</td><td>100.00%</td><td>91.20%</td><td>83.89%</td></tr>
<tr><td>弹过 +3% 的点</td><td>0</td><td>0</td><td>0</td><td>0</td><td>106</td><td>194</td></tr>
</table>
<p>具体例子：30 根那档最早破功的是 sz002261 2023-08-02（+5.96%）、sz000988 2020-08-31（+6.00%）、sh603728 2022-11-07（+9.13%）；40 根里弹得最狠的是 sz000893 2021-10-18（+21.02%）、sh600868 2020-01-07（+15.97%）。<b>所以「不反弹」这句话只能说到 20 根（约一个月交易日）</b>；一个月之后怎么走，t20 不负责。</p>

<p><b>四、扩样复核：旧结论全部守住。</b>这一轮把 6 个真实行情池按（股票, 日期）去重合并，一卖无确认点从 3176 扩到 <b>4015</b>（+26.4%，净增 839 点）。v674 那一池的 344 点整批排除——它是轻量池，没有 close0 也没有 seq，算不出双达标；能算的才进池。</p>
<table>
<tr><th>结论</th><th>693 旧值</th><th>694 复核（4015 点）</th><th>判定</th></tr>
<tr><td>四档基准 B/C/D/E</td><td>66.08 / 46.11 / 40.65 / 16.07</td><td>65.80 / 47.59 / 42.55 / 15.76</td><td>稳住，B−E 差 50.04pp</td></tr>
<tr><td>双确认 B+C+D</td><td>301 点 99.00%</td><td><b>390 点 98.72%</b></td><td>覆盖 +29.6%，只掉 0.28pp</td></tr>
<tr><td>双确认 E 档</td><td>76 点 38.16%</td><td>91 点 37.36%</td><td>仍失效</td></tr>
<tr><td>E 档 t20&lt;1.368</td><td>76 点 44.74%</td><td>89 点 44.94%</td><td>刻度不动</td></tr>
<tr><td>up 标签</td><td>94 点 14.89%</td><td>115 点 17.39%</td><td>过滤增益仍 1.0~2.0pp</td></tr>
<tr><td>t20 高档四档全崩</td><td>36.87 / 27.42 / 22.88 / 7.07</td><td>37.68 / 29.21 / 25.93 / 7.38</td><td>不变</td></tr>
</table>
<p>双确认那 5 条没中的点，特征高度一致：<b>全部「跌不到位」</b>——10 根最低只到 −3.66 / −4.07 / −4.32 / −4.20 / −4.88，一条都没摸到 −5；<b>没有一条是「跌够了却又弹过 +3%」</b>。换句话说，66.15 那个 98.72% 的分母混进了 5 个「本来就不会达标」的点，把定义域收干净就是 386/386。</p>

<p><b>五、t20 取消「中档」，改两档。</b>691 把 t20 切成三档（&lt;2.13 / 2.13~5.12 / ≥5.12）。扩样后逐档看中档到底有没有独立价值：</p>
<table>
<tr><th>档</th><th>本档基准</th><th>t20&lt;2.13</th><th>2.13~5.12</th><th>≥5.12</th><th>中档相对本档</th></tr>
<tr><td>B</td><td>65.80%</td><td>79.15%</td><td>80.44%</td><td>37.68%</td><td style="color:#1a7f37">+14.64pp 独立有效</td></tr>
<tr><td>C</td><td>47.59%</td><td>64.48%</td><td>46.18%</td><td>29.21%</td><td>−1.41pp 噪声</td></tr>
<tr><td>D</td><td>42.55%</td><td>66.30%</td><td>22.00%</td><td>25.93%</td><td style="color:#e5484d">−20.55pp 反向</td></tr>
<tr><td>E</td><td>15.76%</td><td>32.62%</td><td>2.86%</td><td>7.38%</td><td style="color:#e5484d">−12.90pp 反向</td></tr>
</table>
<p>中档只在 B 档真有效，另外三档一个是噪声、两个反向。合并成「≥2.13」之后全池 47.38%（n=2670，比基准 −7.09pp），<b>四档全部不优于本档基准</b>。所以不必再分中/高：<b>t20 &lt; 2.13 留作筛子，≥2.13 一律降权</b>——少一个档，少一次误读。</p>

<p><b>六、顺手修一条自己立的规则。</b>66.15 定了「合并守卫的第二入口」：合并极差 ≤ 最小档内极差 ⇒ 合并值禁用。当时是 19.58 对 19.67，<b>只差 0.09pp 才勉强卡住</b>。扩样后：合并 21.10、最小档内 16.97，<b>这条入口不触发了</b>。</p>
<p>结论不是「合并可以用了」，而是<b>这条第二入口对样本敏感，只能当辅助提示</b>。真正稳的是 66.12 那条主判据「基准差 &gt;15pp」——本轮 B 与 E 差 50.04pp，照样明确触发，合并值照旧禁用。<b>写规则时要把「对数据敏感的判断」主动降级成提示，别让一个 0.09pp 的巧合当护栏。</b></p>

<p><b>读法一：看 t20 要看「不反弹」，不是看「命中率」。</b>命中率是「跌 + 不弹」两件事的乘积，看不出筛子在哪一侧用力；拆成不反弹率，力度一眼可见（72.1% → 94.0%，BCD 档 100%）。</p>
<p><b>读法二：100% 必须配一句期限。</b>那 1204 点的 100% 只在 20 根以内成立，30 根 91.2%、40 根 83.9%。写「100% 不反弹」而不写窗口，就是把一个月的事说成一辈子的事。</p>
<p><b>读法三：别把定义放宽当精度提升。</b>同一批点把双达标下沿从 −5 放到 −4.5 / −4 / −3.5，全池会从 54.47% 一路涨到 57.41 / 61.12 / 64.78%。那不是变准，是门槛变低。这条写在这里，是为了以后没人拿「−3.5 能到 64.8%」当成果汇报。</p>

<p><b>怎么用</b>：① 卖点出现后先算 t20；② <b>t20 &lt;2.13 且首根 ≤+1%（B/C/D 三档）→ 未来 20 根按「不弹回 +3% 上方」处理</b>，这是 1204 点零例外的实测，不必再纠结第 2 根；③ t20 ≥2.13 → 不再细分中高，直接降权；④ 首根 &gt;+1%（E 档）→ t20 无效（42.55%），走 66.14 的 t20 &lt;1.37 那条，且要知道即使那样也只有约 45%；⑤ 超过 20 根的部分不在本条保证范围内。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s15">66.15 回头扫 66.11</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s17">66.17 t20 接进信号：分档切点，B 档别拿 2.13 砍　<span style="color:#b71c1c;font-size:13px">（本节全部数字已作废，原因与替代口径见 66.19）</span></h4>
<p><b style="color:#b71c1c">先读这句：</b>本节用的 t20 来自池数据字段，697 轮查实那是「点后 20 根最高涨幅」（前视，r=0.976），不是「离 20 日低点涨幅」。所以下面的 5.12 / 2.13 / 75.05% / 92.18% 一律不再引用，只作历史留档；可执行的切点与数字在 <b>66.19</b>（tb ≥12 / E &lt;8，62.56%，n=2313）。</p>
<p>66.13 把 t20 引进来，66.16 证明了它管的是「跌下去不弹回来」。但这两节都只把 t20 留在<b>统计表</b>里 —— 引擎运行时一个 t20 字段都没算过。而 66.16 末尾给出的用法「t20 ≥2.13 一律降权」，在扩样后其实<b>砍错了一档</b>。</p>
<p>这一节做三件事：把 B 档那刀拆开看、按档重设切点、把 t20 真正接进信号。</p>

<p><b>一、694 那一刀在 B 档砍错了。</b>把 691 划出的「中档 2.13~5.12」在 B 档里单独拎出来：</p>
<table>
<tr><th>B 档区间</th><th>n</th><th>命中率（10 根）</th><th>相对本档基准</th></tr>
<tr><td>t20 &lt; 2.13</td><td>657</td><td>80.97%</td><td>+15.17pp</td></tr>
<tr><td><b>t20 2.13~5.12</b></td><td><b>859</b></td><td><b>81.84%</b></td><td><b>+16.04pp</b></td></tr>
<tr><td>t20 &lt; 5.12 合并</td><td>1516</td><td>81.46%</td><td>+15.66pp</td></tr>
<tr><td>t20 ≥ 5.12</td><td>759</td><td><b>34.52%</b></td><td>−31.28pp</td></tr>
<tr><td>B 档全体</td><td>2275</td><td>65.80%</td><td>—</td></tr>
</table>
<p>中档 81.84% <b>比低档还高 0.87pp</b>，真正崩的只有 ≥5.12 那 759 点（34.52%）。<b>按 694 的「≥2.13 一律降权」执行，等于把 B 档 2275 点里 37.8% 的好点一起降权。</b>这是 694 结论里唯一的实质错误，也是本轮最大的收获。</p>

<p><b>二、按档给切点，不要一刀切。</b>每档都扫一遍「只保留 t20 低于切点」的点：</p>
<table>
<tr><th>档</th><th>&lt;1.0</th><th>&lt;1.368</th><th>&lt;2.13</th><th>&lt;3.0</th><th>&lt;4.0</th><th>&lt;5.12</th></tr>
<tr><td>B</td><td>86.43(140)</td><td>82.08(307)</td><td>80.97(657)</td><td>83.14(1032)</td><td>83.13(1310)</td><td><b>81.46(1516)</b></td></tr>
<tr><td>C</td><td>60.67(150)</td><td>65.20(227)</td><td><b>67.76(366)</b></td><td>68.00(475)</td><td>64.48(580)</td><td>59.13(641)</td></tr>
<tr><td>D</td><td>57.47(87)</td><td>65.32(124)</td><td><b>67.96(181)</b></td><td>60.63(221)</td><td>55.43(258)</td><td>51.60(281)</td></tr>
<tr><td>E</td><td><b>49.15(59)</b></td><td>47.19(89)</td><td>34.04(141)</td><td>25.13(195)</td><td>23.11(225)</td><td>21.14(246)</td></tr>
</table>
<p>所以切点是：<b>B 用 5.12、C 用 2.13（或 3.0，只多 0.24pp 却多留 109 点）、D 用 2.13、E 用 1.368（切到 1.0 能到 49.15% 但只剩 59 点，样本太薄）。</b>B 档 &lt;3.0 与 &lt;4.0 甚至到 83.1%，但 &lt;5.12 已经把 66.6% 样本吃进来，再收紧只是把门槛抬高，不是变准。</p>

<p><b>三、合并后的净效果。</b>命中 = 10 根内「跌够 −5% 且没弹过 +3%」，4015 点：</p>
<table>
<tr><th>规则</th><th>命中率</th><th>n</th><th>覆盖</th><th>vs 全池</th></tr>
<tr><td>不过滤（全池）</td><td>54.65%</td><td>4015</td><td>100%</td><td>—</td></tr>
<tr><td>694 两档（全档 &lt;2.13）</td><td>70.71%</td><td>1345</td><td>33.5%</td><td>+16.06pp</td></tr>
<tr><td><b>695 分档（B&lt;5.12，C/D/E&lt;2.13）</b></td><td><b>75.05%</b></td><td><b>2204</b></td><td><b>54.9%</b></td><td><b>+20.40pp</b></td></tr>
<tr><td>只有双确认（不管 t20）</td><td>78.29%</td><td>1018</td><td>25.4%</td><td>+23.64pp</td></tr>
<tr><td>694 两档 + 双确认</td><td>91.81%</td><td>354</td><td>8.8%</td><td>+37.16pp</td></tr>
<tr><td><b>695 分档 + 双确认</b></td><td><b>92.18%</b></td><td><b>716</b></td><td><b>17.8%</b></td><td><b>+37.53pp</b></td></tr>
</table>
<p><b>分档比一刀切：命中高 4.34pp，覆盖还多 21.4pp。叠上双确认后，命中几乎一样（92.18 vs 91.81），但可用点数从 354 直接翻到 716。</b>这不是「更准」，是「同样准，但多抓了一倍」。</p>

<p><b>四、t20 现在真的接进信号了。</b>此前四轮，t20 只在统计子树里躺着，运行时一个字段都没算。现在每个一卖点都会现算：</p>
<p><code>t20 = 卖点当根收盘 ÷ 20 日最低价 − 1（20 日含当根，即 _pIdx−19 ~ _pIdx）</code></p>
<p>然后按「点后第 1 根」的收益分出档位（B：−3~−1、C：−1~0、D：0~1、E：&gt;1），给本档切点，输出四项：<b>t20 数值 / 档位 / 该档切点 / 过没过</b>，外加一句人话——过了就说「离 20 日低点近，本档历史命中 81.46%」，没过就说「20 日内已离低点涨出 5.12% 以上，历史命中只剩 34.52%，降权」。B 档拿 2.13 去砍会错杀，这句提醒直接写在信号文案里，不指望人记住。</p>
<p>一个具体例子：某只票一卖点当根收盘 12.40，20 日最低 11.75 → t20 = 5.53%；点后第 1 根收在 12.32（−0.65%）→ C 档，切点 2.13 → 5.53 &gt; 2.13，<b>不过</b>，历史命中 26.35%（本档基准 48.33%）→ 降权。同一只票若当天收盘是 11.90，t20 = 1.28% &lt; 2.13 → <b>过</b>，历史命中 67.76%。<b>同样一个卖点，位置差 4 个点，结论从「可以做」变成「降权」。</b></p>

<p><b>五、9 根与 10 根口径终于合并了。</b>以前「双达标」用 j=n−2（实为 9 根），66.16 的「不反弹」用 j=n−1（真 10 根），两套窗口同时活着。把双达标也换真 10 根重算：</p>
<table>
<tr><th>档</th><th>9 根（旧）</th><th>10 根（新）</th><th>差</th></tr>
<tr><td>B</td><td>65.80%</td><td>65.80%</td><td>±0.00pp</td></tr>
<tr><td>C</td><td>47.59%</td><td>48.33%</td><td>+0.74pp</td></tr>
<tr><td>D</td><td>42.55%</td><td>41.83%</td><td>−0.72pp</td></tr>
<tr><td>E</td><td>15.76%</td><td>16.58%</td><td>+0.82pp</td></tr>
<tr><td>全池</td><td>54.47%</td><td>54.65%</td><td>+0.18pp</td></tr>
</table>
<p><b>差都在 ±0.82pp 内，旧结论一条都不翻</b>，但从此只认 10 根一个口径，不再出现「同一句话里两组窗口」。</p>

<p><b>六、分年：8 年 8 年都比 694 高。</b></p>
<table>
<tr><th>年</th><th>全池</th><th>695 分档</th><th>694 两档</th><th>695−694</th></tr>
<tr><td>2019</td><td>55.81%</td><td>75.00%</td><td>70.59%</td><td>+4.41</td></tr>
<tr><td>2020</td><td>61.13%</td><td>84.76%</td><td>82.76%</td><td>+2.00</td></tr>
<tr><td>2021</td><td>61.52%</td><td>86.50%</td><td>83.55%</td><td>+2.95</td></tr>
<tr><td>2022</td><td>63.17%</td><td>86.69%</td><td>83.73%</td><td>+2.96</td></tr>
<tr><td>2023</td><td>55.10%</td><td>71.04%</td><td>67.40%</td><td>+3.64</td></tr>
<tr><td>2024</td><td>50.23%</td><td>70.80%</td><td>68.79%</td><td>+2.01</td></tr>
<tr><td>2025</td><td>45.72%</td><td>63.04%</td><td>57.68%</td><td>+5.36</td></tr>
<tr><td>2026</td><td>54.52%</td><td>74.43%</td><td>69.16%</td><td>+5.27</td></tr>
</table>
<p>最弱的仍是 2025（695 也只有 63.04%），但那一年全池基准本来就只有 45.72% —— 相对全池仍是 +17.3pp。</p>

<p><b>读法一：切点要跟着档位走，不能一个数走天下。</b>t20 是「离低点多远」，而「多远算远」在不同首根档里完全不同：B 档要到 5.12 才开始崩，C/D 档 2.13 就崩了。用一个数会同时犯两种错——B 档错杀、C/D 档漏杀。</p>
<p><b>读法二：「同样准但抓得更多」比「更准」值钱。</b>695 分档 + 双确认的 92.18% 只比 694 的 91.81% 高 0.37pp，看着没进步；但可用点数从 354 翻到 716。<b>筛子的价值 = 命中率 × 保留量，只看前者会把筛子越调越窄，最后只剩几十个点。</b></p>
<p><b>读法三：机制证明了不等于用上了。</b>66.13~66.16 三轮把 t20 的机制挖得很透，但运行时一次都没算过 —— 统计表再漂亮，信号里没有就是零。<b>以后每条新结论都要问一句「引擎里哪个字段用了它」，答不上来就还没落地。</b></p>

<p><b>怎么用</b>：① 一卖点出来后先看首根定档（B/C/D/E）；② 按本档切点看 t20 过没过（B 5.12，C/D 2.13，E 1.368）；③ 过了照用，没过降权，别自己改切点；④ 要和双确认叠加才好用 —— 分档单独 75.05%，叠上双确认 92.18%；⑤ 2025 这类弱年整体下移，看相对本档基准，不要拿绝对命中率跨年比。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s16">66.16 扩样到 4015 点</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s18">66.18 量能接进信号：只有 E 档认这把尺子</h4>
<p>前面 66.13~66.17 全是价格维度（跌没跌、跌得深不深、离低点远不远）。这一节补上<b>量</b>：一卖出现的那天，成交量和最近 60 根比，是放天量还是缩量。</p>
<p>为什么现在才做：池子里的 <code>seq</code> 只存了 <code>[收盘, 最高, 最低]</code>，<b>一个量字段都没有</b>，前面 10 轮的 18 个候选因子全在价格维度里打转，E 档的极差一直没超过 20pp。本轮把 802 票日线（带 volume）全部重采一遍，33 MB、4015 点里 <b>3989 点</b>可算（缺 26 点，全是 2019~2020 日线不足）。</p>

<p><b>一、两个量能口径（都只看卖点当根及之前，不看未来）。</b></p>
<table>
<tr><th>字段</th><th>算法</th><th>含义</th></tr>
<tr><td><code>vpct</code></td><td>当根量在「最近 60 根（含当根）」里的百分位</td><td>98% = 近三个月第二大的量</td></tr>
<tr><td><code>vr20</code></td><td>当根量 ÷ 前 20 根均量</td><td>2.0 = 两倍于近期均量</td></tr>
</table>
<p>两者相关 <b>r = 0.605</b> —— 同向但不是同一件事：一个讲「在历史里排第几」，一个讲「比近期平均大几倍」。</p>

<p><b>二、这把尺子只在 E 档有用，别的地方几乎无效。</b></p>
<table>
<tr><th>档位</th><th>缩量（vpct&lt;90）</th><th>天量（vpct≥90）</th><th>差</th><th>能不能用</th></tr>
<tr><td>B（首根 −3~−1%）</td><td>65.98%（n=1464）</td><td>65.33%（n=799）</td><td>+0.65pp</td><td>不能</td></tr>
<tr><td>C（−1~0%）</td><td>48.75%（n=638）</td><td>47.57%（n=309）</td><td>+1.17pp</td><td>不能</td></tr>
<tr><td>D（0~+1%）</td><td>46.79%（n=265）</td><td>34.01%（n=147）</td><td>+12.78pp</td><td>看着能，实际不能（见下）</td></tr>
<tr><td><b>E（&gt;+1%）</b></td><td><b>23.16%（n=177）</b></td><td><b>10.53%（n=190）</b></td><td><b>+12.64pp</b></td><td><b>能用</b></td></tr>
</table>
<p>D 档那个 12.78pp 是<b>假增量</b>：叠上 66.17 的 t20 分档之后，D 档天量点被砍掉的 53 个命中 67.92%，留下的 67.97% —— 一模一样。<b>砍了等于白杀样本，只让覆盖变小。</b>所以这条规则只允许对 E 档生效，B/C/D 只显示不判定。</p>

<p><b>三、E 档的切点：vpct ≥90 算天量。</b></p>
<table>
<tr><th>E 档</th><th>n</th><th>10 根命中</th><th>相对 E 档基准 16.62%</th></tr>
<tr><td>vpct &lt; 50%</td><td>48</td><td>27.08%</td><td>+10.46pp</td></tr>
<tr><td>vpct &lt; 70%</td><td>84</td><td>25.00%</td><td>+8.38pp</td></tr>
<tr><td>vpct &lt; 80%</td><td>117</td><td>23.93%</td><td>+7.31pp</td></tr>
<tr><td>vpct &lt; 90%</td><td>177</td><td>23.16%</td><td>+6.54pp</td></tr>
<tr><td>vpct ≥ 90%</td><td>190</td><td><b>10.53%</b></td><td>−6.09pp</td></tr>
<tr><td>vpct ≥ 98%</td><td>97</td><td><b>8.25%</b></td><td>−8.37pp</td></tr>
</table>
<p>单调、没有拐点：越缩量越像真卖点，越天量越像启动。切 90 是因为它在样本量（177 / 190）和区分度上都最平衡，切 98 只剩 97 个点、命中虽更低但覆盖太少。</p>

<p><b>四、和 t20 正交，能叠。</b>E 档里先把 t20 低档（&lt;1.368）挑出来，本来 47.73%（n=88）：</p>
<table>
<tr><th>再叠量能</th><th>n</th><th>10 根命中</th><th>相对 47.73%</th></tr>
<tr><td>vpct &lt; 80%</td><td>34</td><td><b>61.76%</b></td><td>+14.04pp</td></tr>
<tr><td>vpct &lt; 90%</td><td>48</td><td>60.42%</td><td>+12.69pp</td></tr>
<tr><td>vpct ≥ 90%</td><td>40</td><td><b>32.50%</b></td><td>−15.23pp</td></tr>
</table>
<p>另一个正面标记：<b>E 档强缩量（vr20 &lt; 1.0）</b>命中 40.00%（n=45），其余 13.35%（n=322）；再叠 t20 低档后 <b>58.33%（n=24）</b>。</p>

<p><b>五、三个真实例子（都是 2026 年的点，可自己复核）。</b></p>
<table>
<tr><th>代码 / 日期</th><th>vpct</th><th>vr20</th><th>首根</th><th>10 根最低 / 最高</th><th>结果</th></tr>
<tr><td>sz301230 2026-10-19</td><td>100.0%</td><td>2.23</td><td>+6.47%</td><td>−17.95% / <b>+14.65%</b></td><td><b>未命中</b>（跌得够深，但随后弹回去了）</td></tr>
<tr><td>sz000933 2026-10-12</td><td>18.3%</td><td>0.85</td><td>+1.09%</td><td>−6.65% / +2.82%</td><td><b>命中</b>（跌够 −5%，且始终没弹过 +3%）</td></tr>
<tr><td>sh600060 2026-11-04</td><td>88.3%</td><td>1.58</td><td>+1.35%</td><td>−6.69% / <b>+5.46%</b></td><td>未命中（差一步到 90%，刚好落在天量边界外）</td></tr>
</table>
<p>第一个例子里，卖点后确实跌了 17.95%，但中途最高冲到 +14.65% —— <b>「跌得深」和「是顶」不是一回事</b>，这正是 66.16 讲的「不反弹」口径在管的事。天量那天进去的多头还没走完，所以它跌之后还会弹。</p>

<p><b>六、叠加净效果与分年。</b></p>
<table>
<tr><th>规则</th><th>命中</th><th>n</th><th>覆盖</th></tr>
<tr><td>695 分档（B&lt;5.12，C/D/E&lt;2.13）</td><td>75.05%</td><td>2204</td><td>54.9%</td></tr>
<tr><td><b>696 分档 + E 档量能</b></td><td><b>76.72%</b></td><td>2135</td><td>53.2%</td></tr>
<tr><td>696 分档 + 量能 + 双确认</td><td>92.18%</td><td>716</td><td>17.8%</td></tr>
</table>
<p>砍掉的是 69 个 E 档天量点（这批只有 23.19%），命中 +1.67pp、覆盖只少 1.7pp。和双确认叠加后<b>一点没变</b>（仍 92.18/716）—— 因为双确认要求首根跌 1% 以上，压根不落在 E 档。</p>
<p><b style="color:#b71c1c">本节表格里的 75.05% / 76.72% / 92.18% 已作废（697 轮查实 t20 是前视字段）。</b>量能本身的四档差（这张表上半部分）不受影响；修正后的叠加口径见 <b>66.19 第六小节</b>：E 档 tb&lt;8 且非天量 44.00%（n=25），同位置放天量 0.00%（n=13）。</p>
<table>
<tr><th>年份</th><th>695</th><th>696</th><th>差</th></tr>
<tr><td>2019</td><td>75.00%</td><td>75.00%</td><td>+0.00（该年 24 点无 E 档天量）</td></tr>
<tr><td>2020</td><td>84.76%</td><td>88.89%</td><td>+4.13</td></tr>
<tr><td>2021</td><td>86.50%</td><td>88.35%</td><td>+1.85</td></tr>
<tr><td>2022</td><td>86.69%</td><td>89.18%</td><td>+2.49</td></tr>
<tr><td>2023</td><td>71.04%</td><td>72.92%</td><td>+1.88</td></tr>
<tr><td>2024</td><td>70.80%</td><td>71.62%</td><td>+0.82</td></tr>
<tr><td>2025</td><td>63.04%</td><td>64.27%</td><td>+1.23</td></tr>
<tr><td>2026</td><td>74.43%</td><td>75.69%</td><td>+1.26</td></tr>
</table>

<p><b>读法一：量能是档位内的尺子，不是全局阈值。</b>同一把尺子，B 档 +0.65pp、C 档 +1.17pp，等于没用。只在 E 档有 12.64pp。66.16 的教训（拿聚合差升级成全局规则）在这里第二次被验证：<b>一个因子在哪里有效，必须逐档看，不能看总账。</b></p>
<p><b>读法二：先问「这条会不会白杀样本」。</b>D 档看着有 12.78pp，但叠上 t20 后砍掉的和留下的命中一样（67.92% / 67.97%）—— 这就是白杀。筛子的成本是覆盖，收益是命中，收益为零时任何覆盖损失都是纯亏。</p>
<p><b>读法三：数据缺口要说清，不要拿缺的部分当结论。</b>本轮 4015 点里只有 3989 能算量能，缺的 26 点全在 2019~2020（日线不足 60 根）。这条已写在字段里，不藏。</p>

<p><b>怎么用</b>：① 一卖点出来后先定档（B/C/D/E），量能字段 <code>pt.sell_vol</code> 每点都会给；② <b>只有 E 档要当回事</b>：vpct ≥90% 或 vr20 ≥2.0 → 降权（历史只剩 10.53%）；vr20 &lt;1.0 → 加分（40.00%，叠 t20 后 58.33%）；③ B/C/D 档的量能只当参考，不参与判定；④ E 档要配合 t20 一起看：t20 低 + 缩量是最强组合（61.76%），t20 低 + 天量直接掉到 32.50%；⑤ 量能算不出来（窗口不足或停牌无量）时不要硬判，字段会说「不参与判断」。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s17">66.17 t20 接进信号</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s19">66.19 口径纠错：前几轮那个「t20」根本不是这个 t20</h4>
<p>这一节不是新因子，是<b>承认错误并改正</b>。66.13~66.18 一共 10 轮，所有「离 20 日低点涨幅叫 t20」的切点和命中数字，都来自池数据里一个叫 <code>t20</code> 的字段。本轮第一次去核它的定义，结果它<b>不是一个东西</b>。</p>

<p><b>一、怎么查的：把候选定义逐个代进去算相关。</b>不看字段名、不看文档，只拿 4015 个点把几种可能的定义都算一遍，看哪一个和池字段对得上。</p>
<table>
<tr><th>候选定义（都用点后数据反推）</th><th>完全一致</th><th>平均绝对差</th><th>与池 t20 相关 r</th></tr>
<tr><td><b>点后 20 根内的最高涨幅</b></td><td>65 / 4015</td><td><b>1.82</b></td><td><b>0.976</b></td></tr>
<tr><td>点后 20 根内的最低跌幅</td><td>11 / 4015</td><td>10.62</td><td>0.185</td></tr>
<tr><td>点后第几根见最低</td><td>5 / 4015</td><td>11.56</td><td>−0.411</td></tr>
<tr><td>点后 10 根内的最低跌幅</td><td>0 / 4015</td><td>15.50</td><td>0.098</td></tr>
</table>
<p>答案没有余地：池 t20 = <b>卖点之后 20 根里的最高反弹幅度</b>。相关 0.976、平均只差 1.82pp（差在窗口取价上）。我们前面十轮一直把它当「当根收盘离 20 日低点多远」在用，<b>名字一样，东西完全不同</b>。</p>

<p><b>二、两个后果，第二个更致命。</b></p>
<p>第一个是<b>前视</b>：它用到了卖点之后 20 根的数据。实盘在报出卖点的那一刻，这个数根本还不存在，所以基于它拟合的切点没法上线执行。</p>
<p>第二个是<b>同义反复</b>：66.16 定的命中条件之一是「10 根内最高价涨幅 &lt; +3%」。如果 t20 本身就等于「点后最高涨幅」，那么 t20 ≥ 5.12 的点，定义上就几乎不可能命中。<b>「t20 越高、命中越低」于是变成一条恒等式，而不是一个发现。</b>694 那套「t20 ≥5.12 命中只剩 34.52%、四档全崩」，讲的就是这条恒等式。</p>
<p>顺带解释一个一直想不通的现象：695 里 B 档中档（2.13~5.12）命中 81.84%，比低档 80.97% 还高——现在看，那是因为「点后最高只涨了 2~5%」正好卡在 +3% 门槛附近，样本被门槛切出来的形状，不是市场规律。</p>

<p><b>三、换成无前视口径重扫，方向整片反过来。</b>tb = 当根收盘 ÷ 20 日最低价（含当根）− 1，只用当根及之前的数据，实盘能算。4015 点结果：</p>
<table>
<tr><th>档位（点后第 1 根）</th><th>tb ≥ 12</th><th>tb &lt; 12</th><th>本档基准</th><th>哪一边好</th></tr>
<tr><td>B（−3~−1%）</td><td><b>68.29%（n=1476）</b></td><td>60.91%（n=788）</td><td>65.72%</td><td>高的好</td></tr>
<tr><td>C（−1~0%）</td><td><b>56.19%（n=557）</b></td><td>37.18%（n=390）</td><td>48.36%</td><td>高的好，差 19pp</td></tr>
<tr><td>D（0~+1%）</td><td><b>45.10%（n=255）</b></td><td>37.34%（n=158）</td><td>42.13%</td><td>高的好</td></tr>
<tr><td><b>E（&gt;+1%）</b></td><td>15.15%（n=330）</td><td><b>28.95%（n=38）</b></td><td>16.58%</td><td><b>反过来：低的好</b></td></tr>
</table>
<p>和 695 宣称「越靠近低点越好」正好相反。这不是样本换了，是<b>尺子换了</b>。同一批 4015 点，用前视字段得到「低的好」，用无前视字段得到「高的好」。</p>

<p><b>四、为什么高 tb 反而靠得住。</b>tb 低（比如 3%）= 才刚离开 20 日低点就报卖，那是下跌途中的一个小反抽，空头还没走完，卖早了；tb 高（12% 以上）= 已经反弹了一大段才报卖，一卖打在反弹末端，跌回去的概率自然大。E 档例外是因为 E 本身就是「点后首根还在涨」，此时 tb 又很高，说明是强势延续，再报卖多半还涨——所以 E 档要<b>低</b> tb 才可信。</p>

<p><b>五、新定稿与净效果（这是现在唯一能引用的数字）。</b>规则：B/C/D 档 <b>tb ≥12 通过</b>，E 档 <b>tb &lt;8 通过</b>，A 档（全池只有 23 点）不判。</p>
<table>
<tr><th>规则</th><th>命中</th><th>n</th><th>覆盖</th></tr>
<tr><td>不筛（全池）</td><td>54.65%</td><td>4015</td><td>100%</td></tr>
<tr><td><b>697 定稿（tb 12 / 8）</b></td><td><b>62.56%</b></td><td><b>2313</b></td><td><b>57.6%</b></td></tr>
<tr><td>被砍掉的</td><td>43.89%</td><td>1702</td><td>—</td></tr>
</table>
<p>比 695 宣称的 75.05%、696 宣称的 76.72% 低了 13~14pp。<b>低是因为那个数字本来就不成立</b>，62.56% 才是这套规则在真实可执行条件下能达到的水平。</p>
<p>切点敏感度（B/C/D 的 12 换成别的值）：8 → 60.76%（n=3020）、10 → 61.78%、<b>12 → 62.56%</b>、14 → 62.79%（n=1994）、16 → 62.60%、20 → 60.02%（n=1133）。12~16 是一段平台，取 12 是为了覆盖多 300 多点。</p>
<table>
<tr><th>年份</th><th>全池</th><th>697 保留</th><th>差</th></tr>
<tr><td>2019</td><td>55.81%</td><td>69.57%</td><td>+13.76（n=23，样本小）</td></tr>
<tr><td>2020</td><td>61.13%</td><td>65.07%</td><td>+3.94</td></tr>
<tr><td>2021</td><td>61.52%</td><td>65.57%</td><td>+4.05</td></tr>
<tr><td>2022</td><td>63.17%</td><td>68.18%</td><td>+5.01</td></tr>
<tr><td>2023</td><td>55.10%</td><td>62.78%</td><td>+7.68</td></tr>
<tr><td>2024</td><td>50.23%</td><td>54.83%</td><td>+4.60</td></tr>
<tr><td>2025</td><td>45.72%</td><td>57.33%</td><td>+11.61</td></tr>
<tr><td>2026</td><td>54.52%</td><td>64.35%</td><td>+9.83</td></tr>
</table>
<p><b>八年八年全正</b>，最弱 2020（+3.94），最强 2025（+11.61）。</p>

<p><b>六、量能在新口径下更硬，而且不再靠任何前视字段。</b>66.18 的量能（vpct / vr20 用日线现算）本身没受这次纠错影响，但它当时「和 t20 正交」那一行用的是池字段，作废。用 tb 重做：</p>
<table>
<tr><th>E 档</th><th>天量（vpct≥90 或 vr20≥2.0）</th><th>非天量</th></tr>
<tr><td>tb &lt; 8</td><td><b>0.00%（n=13）</b></td><td><b>44.00%（n=25）</b></td></tr>
<tr><td>tb ≥ 8</td><td>11.17%（n=188）</td><td>20.57%（n=141）</td></tr>
</table>
<p>「还没离开低点就报卖 + 当天缩量」= 44.00%，而「同样位置但放天量」= 0.00%（13 个点全灭，样本太小不能当结论，但方向和 66.18 完全一致）。</p>

<p><b>七、六个真实例子（标的 / 日期 / tb / 档 / 结果）。</b></p>
<table>
<tr><th>标的 / 日期</th><th>tb</th><th>档</th><th>10 根最低 / 最高</th><th>697 判定</th><th>结果</th></tr>
<tr><td>sz300502 2024-06-18</td><td>38.63%</td><td>B</td><td>够深 / 未弹过 3%</td><td><b>通过</b></td><td><b>命中</b></td></tr>
<tr><td>sz300308 2026-03-03</td><td>9.52%</td><td>B</td><td>没跌够</td><td>降权</td><td>未命中 ✓</td></tr>
<tr><td>sz300017 2026-05-15</td><td>20.54%</td><td>C</td><td>够深 / 未弹过 3%</td><td><b>通过</b></td><td><b>命中</b></td></tr>
<tr><td>sz000888 2026-01-20</td><td>8.02%</td><td>C</td><td>没跌够</td><td>降权</td><td>未命中 ✓</td></tr>
<tr><td>sz002104 2023-04-10</td><td>6.30%</td><td>E</td><td>够深 / 未弹过 3%</td><td><b>通过</b></td><td><b>命中</b></td></tr>
<tr><td>sz300308 2020-05-07</td><td>19.88%</td><td>E</td><td>后面还在涨</td><td>降权</td><td>未命中 ✓</td></tr>
</table>
<p>六条全对。注意第一行和最后一行：同样是 sz300308，2020 年那个 tb 19.88%（高位报卖、E 档）后面还在涨，2024 年那个 tb 38.63%（B 档）却跌得干净——<b>档位不只看 tb，tb 也不能脱离档位用</b>。</p>

<p><b>读法一：拿到任何字段，先做「定义反解」再统计。</b>把候选定义逐个代进去算相关，r 最高且平均差最小才算对上。对不上，说明自己在算另一个量。这一步只要十分钟，能省掉十轮白工。</p>
<p><b>读法二：前视量会伪装成强因子。</b>相关 0.976、单调、八年同向、样本 4000 点——所有「好因子」的体检指标它全过。唯一能识破的办法就是问一句：<b>这个数在报警那一刻存在吗？</b></p>
<p><b>读法三：和命中条件同义反复的因子，越强越可疑。</b>如果一个「发现」可以被命中条件的措辞直接推出来，那它不是发现。t20 越高命中越低，就是「最高涨得多 ⇒ 最高不可能 &lt;+3%」。</p>

<p><b>怎么用</b>：① 一卖点出来后，字段 <code>pt.sell_t20</code> 给的 <code>v</code> 就是 <b>tb</b>（无前视），<code>txt</code> 会直接写出切点与结论；② B/C/D 档：tb &lt;12 → 降权；③ E 档：tb ≥8 → 降权，tb &lt;8 且当天缩量 → 加分；④ 不要再引用 695 的 75.05%、92.18% 和 696 的 76.72%——那些数字已标作废，新口径是 <b>62.56%（n=2313）</b>；⑤ A 档（首根已跌超 3%）不设切点照用；<span style="color:#b71c1c">66.20 更正：这句话当时写的「全池只有 23 点」是「无确认」子集里的 23 点，全部一卖里 A 档有 3998 点、占 57.7%</span>。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s18">66.18 量能接进信号</a>
<a href="#g66s20">66.20 扩样验证：规则能搬到全部一卖点上吗</a>
<a href="#g66s21">66.21 口径审计：10 根窗口站得住吗？A 档内部还能再分吗</a>
<a href="#g66s22">66.22 字段白名单：哪些能当因子、哪些是点后量</a>
<a href="#g66s23">66.23 卖点后该等到什么时候卖：持有曲线</a>
<a href="#g66s24">66.24 最早能卖的那一刻：次一交易日开盘</a>
<a href="#g66s25">66.25 止损也不行：三条「再等等」全部否证</a>
<a href="#g66s26">66.26 等一根确认再卖，等于晚一天认输</a>
<a href="#g66s27">66.27 卖点值不值得急卖：二卖三卖也终于有了位置分档</a>
<a href="#g66s28">66.28 复核：位置分档在样本外还成立吗——顺手多切出一档「极强」</a>
<a href="#g66s29">66.29 你的卖点有 72% 会被引擎自己改写——13 年长历史把「临时点」量出来了</a>
<a href="#g66s30">66.30 存活率不是常数——随可见历史从 16.6% 升到 32.6%</a>
<a href="#g66s31">66.31 40 根回看能判点，但不能推迟卖出</a>
<a href="#g66s32">66.32 回看根数扫到 6 档：20 才是拐点</a>
<a href="#g66s33">66.33 过了 10 根还在的 68.2% 还能再切四段</a>
<a href="#g66s34">66.34 换一批没见过的票：四段降三段，路径判据只活到 11 根</a>
<a href="#g66s35">66.35 给倍数加区间：只有反抽段站得住，12 根后都不显著</a>
<a href="#g66s36">66.36 样本翻到 1450 点：区间收窄了，显著窗口 11 根被证实</a>
<a href="#g66s37">66.37 样本翻到 2699 点：三段区间全部不跨 1，三卖值多少也有了数</a>
<a href="#g66s38">66.38 253 只票采完了：加样本的收益到顶，反抽段三卖第一次给加成</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s20">66.20 扩样验证：规则能搬到全部一卖点上吗</h4>
<p>66.19 的 62.56% 有一个隐藏前提：它只算<b>「无确认」</b>那一档（4015 点）。而引擎报一卖的时候，并不区分有没有确认。所以这一节要回答一个很实际的问题——<b>那套切点搬到全部一卖点上还成不成立？</b></p>

<p><b>一、先把样本补够。</b>一卖类一共涉及 943 只票，其中 141 只之前没采日线（多数属于一买、二卖等类型，顺带漏掉了）。本轮补齐 141/141，日线起点仍前推 170 天以保证 20 日窗口可算。按「标的+日期+确认档」去重后，一卖类共 <b>8013 点</b>，其中 tb 算得出 <b>6931 点（86.5%）</b>。</p>

<p><b>二、第一个发现，也是这轮最该记住的：所谓「确认」不是独立信息，它只是档位的影子。</b>把两个标签交叉一算，零例外：</p>
<table>
<tr><th>档位（点后第 1 根）</th><th>无确认</th><th>只顺势</th><th>双确认</th><th>合计</th></tr>
<tr><td>A（跌 ≥3%）</td><td>0 点</td><td><b>86.35%（n=2461）</b></td><td><b>85.43%（n=1537）</b></td><td>85.99%（n=3998）</td></tr>
<tr><td>B（−3~−1%）</td><td>65.80%（n=2275）</td><td>0 点</td><td>0 点</td><td>65.80%（n=2275）</td></tr>
<tr><td>C（−1~0%）</td><td>48.33%（n=956）</td><td>0 点</td><td>0 点</td><td>48.33%（n=956）</td></tr>
<tr><td>D（0~+1%）</td><td>41.83%（n=416）</td><td>0 点</td><td>0 点</td><td>41.83%（n=416）</td></tr>
<tr><td>E（&gt;+1%）</td><td>16.58%（n=368）</td><td>0 点</td><td>0 点</td><td>16.58%（n=368）</td></tr>
</table>
<p>为什么必然如此：A 档的判据是「点后首根收盘跌 ≥3%」，而「确认」的判据是「点后 2 根内最低跌 ≥3%」。首根已经跌了 3%，2 根内当然跌够 3%，所以落进 A 档的点必然带确认；反过来首根没跌 3% 的，实测也没有一个靠第 2 根凑到 3%。</p>
<p>直接的后果要写清楚：<b>66.10 立的「有确认 84.5% 对无确认 73.4%，有确认是加分项」——它只是「A 档 86.0% 对 B~E 档 54.65%」换了个说法。</b>不是两个因子，是一个。以后不许再把「有没有确认」和档位叠起来加分，那是同一件事数了两遍。</p>

<p><b>三、规则搬过去，成立，而且八年八年全正。</b>切点一个不改（B/C/D ≥12、E &lt;8、A 档不判）：</p>
<table>
<tr><th>子集</th><th>不筛</th><th>697 规则</th><th>差</th></tr>
<tr><td>无确认（规则唯一碰得到的档）</td><td>54.63%（n=3992）</td><td><b>62.56%（n=2313）</b></td><td>+7.93</td></tr>
<tr><td>只顺势</td><td>86.41%（n=1862）</td><td>86.41%（n=1862）</td><td>0（全在 A 档，A 档不判）</td></tr>
<tr><td>双确认</td><td>85.52%（n=1077）</td><td>85.52%（n=1077）</td><td>0（同上）</td></tr>
<tr><td><b>全部一卖</b></td><td><b>67.97%（n=6931）</b></td><td><b>75.72%（n=5252）</b></td><td><b>+7.75</b></td></tr>
</table>
<p>这张表有一处值得停下来看：<b>规则的全部作用都集中在「无确认」那 3992 点里，另外两档一点没动</b>。原因是上一节查出来的那件事——A 档 ⇔ 有确认，而 A 档我们决定不判，所以只顺势、双确认这两档根本不在规则的射程内。规则的 +7.75pp 就是「无确认」那 +7.93pp 稀释后的结果。</p>
<p>被砍掉的 1679 点只有 43.72%——砍的是低命中样本，不是白杀。分年：2019 62.86→72.41、2020 71.04→75.54、2021 71.63→75.21、2022 74.01→79.09、2023 66.36→75.00、2024 67.14→73.66、2025 62.47→74.50、2026 67.95→76.85，<b>八年八年全正</b>。</p>

<p><b>四、顺带否掉一个长期假设：双确认并不比只顺势更靠得住。</b>只顺势 86.41%（n=1862）对双确认 85.52%（n=1077），只差 0.89pp；分年八年在 −2.86 ~ +7.95pp 之间来回摆，没有一致方向。<b>关键在于这两档都在 A 档</b>，而 A 档本身命中就高——「双确认更靠得住」这个印象，其实是把 A 档的作用记到了「双确认」头上。</p>

<p><b>五、唯一被否证的改进：A 档不能设切点。</b>A 档看着很香，tb 越低越好：</p>
<table>
<tr><th>A 档</th><th>tb &lt; 8</th><th>tb &lt; 12</th><th>tb &lt; 16</th><th>对照（&gt;= 该值）</th></tr>
<tr><td>命中</td><td><b>92.09%（n=177）</b></td><td><b>90.65%（n=460）</b></td><td>87.93%（n=820）</td><td>85.70 / 85.24 / 85.37%</td></tr>
</table>
<p>但两条硬伤。一是<b>分年不稳</b>：tb&lt;16 通过的点，2020 只有 79.03%（本档 86.06%，反向 −7.03pp）、2025 84.08%（对 87.19%，反向 −3.11pp），方向在年际反复。二是<b>净效果是负的</b>：把「A 档 tb&lt;16」并进规则，全池从 <b>75.72%（n=5252）掉到 69.20%（n=3133）</b>，少了 6.52pp——因为 A 档自己就有 85.99%，拿任何切点去筛它，砍掉的那半都是八十几命中的好点。</p>
<p>真实例子（三个 A 档点）：</p>
<table>
<tr><th>标的 / 日期</th><th>tb</th><th>697/698 判定</th><th>结果</th></tr>
<tr><td>sz300308 2020-03-20</td><td>8.37%</td><td>不判、照用</td><td><b>命中</b>（10 根内跌够 −5%）</td></tr>
<tr><td>sz300502 2024-08-01</td><td>10.94%</td><td>不判、照用</td><td><b>命中</b></td></tr>
<tr><td>sz300017 2026-08-17</td><td>47.59%</td><td>若按「A 档 tb&lt;16」会被砍</td><td><b>命中</b> ← 这就是误杀</td></tr>
</table>
<p>这里正好能看到「子集涨、整体跌」的典型样子：如果给 A 档套上 tb&lt;16，只顺势会从 86.41% 涨到 <b>89.92%（n=486）</b>、双确认从 85.52% 变成 85.03%（n=334）——单看这两行像是好消息；但同一套规则下全池从 75.72% 掉到 69.20%。<b>判断一条规则，必须看它砍掉的那批命中多少，不能只看留下来的那批涨了多少。</b></p>
<p><b>结论：A 档维持不判，照用不降权。</b>顺便更正 66.19 里那句话——「A 档全池只有 23 点」说的是「无确认」子集里的 23 点；在全部一卖点里，A 档有 <b>3998 点、占 57.7%</b>，是最大的一档，绝不是一个可以忽略的小尾巴。</p>

<p><b>六、方法论上的坑：切点不能用「留下那批的命中率」去优化。</b>本轮想用按票 LOO 验证切点是否过拟合（943 折，每折留出一只票的全部点，训练集 = 全量减去该票，1715 个切点组合里挑最优）。结果每一折都选到网格的<b>边界</b> B=20 / C=20 / D=20 / E=4，留出集命中 79.03%（n=4048），看着漂亮——但那是假的。</p>
<p>原因很直白：A 档占 57.7% 且我们决定不判它，于是 B/C/D 砍得越狠，留下的那批就越接近 A 档的 86%。<b>「命中率最大化」这个目标函数在这里不可识别，它永远偏好砍到底。</b>正确的做法只有一条：看<b>档内切点两边的命中差</b>（区分度），在两边样本都够的前提下取差最大的位置。</p>
<table>
<tr><th>切点</th><th>B 档两边差</th><th>C 档两边差</th><th>D 档两边差</th></tr>
<tr><td>8</td><td>7.50</td><td><b>21.66</b></td><td>9.00</td></tr>
<tr><td>10</td><td><b>7.54</b></td><td>20.81</td><td><b>10.05</b></td></tr>
<tr><td><b>12（现用）</b></td><td><b>7.38</b></td><td>19.01</td><td>7.76</td></tr>
<tr><td>14</td><td>6.74</td><td>16.66</td><td>4.85</td></tr>
<tr><td>16</td><td>5.59</td><td>14.32</td><td>0.62</td></tr>
<tr><td>20</td><td>1.12</td><td>6.31</td><td>—</td></tr>
</table>
<p>三档的峰值全部落在 8~12 这一段，<b>现用的 12 就在平台上</b>。逐档微调确实能让自评好看：B14/C16/D12/E8 → 76.82%（n=4884）、B16/C20/D12/E6 → 77.63%（n=4546）。但每档增量只有 0.4~0.5pp，而 n≈500 时二项分布的标准误约 <b>2.3pp</b>——全部落在抽样误差里；更关键的是 C 和 D 抬到 20 时，档内区分度从 19.01 / 7.76 掉到 6.31 / 更低，那是<b>靠砍量换来的数字，不是真提升</b>。<b>所以切点锁死在 12 / 8，本轮不动。</b></p>

<p><b>读法一：判断「还能不能提高」，要连问三句</b>——有样本外吗？改进超过抽样误差了吗？砍掉的这批是高命中还是低命中？三问有一问过不去，就老实写「已到平台」，不要硬凑一个更好看的数字。</p>
<p><b>读法二：一个标签和另一个标签交叉表零例外，说明它们是同一件事。</b>遇到「A 加分、B 也加分」的叠加，先做交叉表；完美重合的，只能算一次。</p>
<p><b>读法三：目标函数错了，验证做得再严也会得出错的结论。</b>LOO、分年、显著性都齐了，可目标函数本身偏好砍量，943 折也只会一致地把你推向边界。</p>

<p><b>怎么用</b>：① 一卖点出来后先看 <code>pt.sell_t20.tier</code>；② <b>A 档（首根已跌 ≥3%）直接照用、不降权</b>，不用再问 tb；③ B/C/D 档 tb &lt;12 降权；④ E 档 tb ≥8 降权，tb &lt;8 且缩量加分；⑤ 「有没有确认」只看不叠加；⑥ 现行可引用的数字：全部一卖 <b>75.72%（n=5252，覆盖 75.8%）</b>、无确认 <b>62.56%（n=2313）</b>。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s19">66.19 口径纠错</a>
<a href="#g66s21">66.21 口径审计与 A 档深度</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s21">66.21 口径审计：10 根窗口站得住吗？A 档内部还能再分吗</h4>
<p>66.20 把规则搬到了全部一卖点上，但它用的标签一直是同一套：<b>「10 根内跌够 −5%，且这 10 根里没弹过 +3%」</b>。这一节做两件事——先把这套口径本身审一遍（换窗口、换阈值，结论会不会翻），再去 698 否掉 tb 切点之后唯一没试过的地方：<b>A 档内部</b>。</p>

<p><b>一、兑现窗口：峰值在 8 根，不在 10 根。</b>阈值固定 −5% / +3%，把窗口从 3 根扫到 30 根（全池 8013 点）：</p>
<table>
<tr><th>窗口（根）</th><th>全部一卖</th><th>A 档</th><th>B 档</th><th>C 档</th><th>D 档</th><th>E 档</th></tr>
<tr><td>3</td><td>63.11%</td><td>93.10%</td><td>44.92%</td><td>21.55%</td><td>18.27%</td><td>8.42%</td></tr>
<tr><td>5</td><td>70.05%</td><td><b>93.52%</b></td><td>59.30%</td><td>35.98%</td><td>32.21%</td><td>12.77%</td></tr>
<tr><td>8</td><td><b>71.50%</b></td><td>89.14%</td><td><b>66.07%</b></td><td>45.50%</td><td>40.87%</td><td>15.49%</td></tr>
<tr><td>10（现行）</td><td>70.29%</td><td>85.99%</td><td>65.80%</td><td>48.33%</td><td><b>41.83%</b></td><td>16.58%</td></tr>
<tr><td>12</td><td>68.26%</td><td>82.37%</td><td>65.45%</td><td>47.49%</td><td>41.35%</td><td><b>16.85%</b></td></tr>
<tr><td>15</td><td>65.12%</td><td>77.31%</td><td>63.78%</td><td>47.49%</td><td>40.14%</td><td>14.95%</td></tr>
<tr><td>20</td><td>61.24%</td><td>71.94%</td><td>61.19%</td><td>44.67%</td><td>38.70%</td><td>13.86%</td></tr>
<tr><td>30</td><td>55.35%</td><td>64.78%</td><td>55.56%</td><td>40.17%</td><td>35.10%</td><td>13.86%</td></tr>
</table>
<p><b>怎么读</b>：全池峰值在 8 根（71.50%），10 根只低 1.21pp；但分档的峰值各不相同——A 档 5 根最高（93.52%）、B 档 8 根、E 档 12 根。10 根以后掉得快，是因为「没弹过 +3%」这条约束越拖越容易被破（A 档 10 根 85.99% → 30 根 64.78%，掉 21.21pp）。<b>实操含义：一卖报出后 5~8 根就是主要兑现段，盯着 5~8 根做，别死等 10 根。</b></p>

<p><b>二、阈值：A 档结论最稳，B/C/D 的数字高度依赖 −5%。</b>窗口固定 10 根，把「跌够」从 −3% 收紧到 −8%：</p>
<table>
<tr><th>跌够</th><th>A 档</th><th>B 档</th><th>C 档</th><th>D 档</th><th>E 档</th></tr>
<tr><td>−3%</td><td>86.57%</td><td>77.80%</td><td>63.91%</td><td>54.57%</td><td>19.02%</td></tr>
<tr><td>−4%</td><td>86.47%</td><td>72.09%</td><td>55.75%</td><td>47.60%</td><td>17.39%</td></tr>
<tr><td>−5%（现行）</td><td>85.99%</td><td>65.80%</td><td>48.33%</td><td>41.83%</td><td>16.58%</td></tr>
<tr><td>−6%</td><td>84.52%</td><td>58.07%</td><td>41.84%</td><td>35.34%</td><td>15.49%</td></tr>
<tr><td>−8%</td><td>79.36%</td><td>44.00%</td><td>31.07%</td><td>26.20%</td><td>11.68%</td></tr>
</table>
<p><b>怎么读</b>：从 −3% 到 −8%，A 档只掉 7.21pp（86.57→79.36），B 档掉 33.80pp（77.80→44.00），C 掉 32.84pp、D 掉 28.37pp。<b>A 档的命中结论对阈值几乎免疫，因为它「已经跌过了」；B/C/D 说到底是「还没跌」，命中全靠 −5% 这个口径撑着。</b>所以以后引用「B 档 65.80%」这类数字，必须把「10 根 / 跌够 −5% / 没弹过 +3%」三条一起写出来，否则换个阈值就是另一个数。</p>

<p><b>三、A 档内部按「首根跌幅深度」再分三档——这是本轮的真增量。</b>698 否掉了 A 档的 tb 切点，但 A 档判据本身（首根跌 ≥3%）只用了「跌没跌够 3%」这一个信息，深浅没分：</p>
<table>
<tr><th>深度子档</th><th>首根跌幅</th><th>命中（10 根 / −5% / 不弹 3%）</th><th>样本</th><th>对 A 档基准 85.99%</th></tr>
<tr><td>浅</td><td>3~5%</td><td>82.65%</td><td>1712</td><td>−3.34pp</td></tr>
<tr><td>中</td><td>5~7%</td><td>86.44%</td><td>981</td><td>+0.45pp</td></tr>
<tr><td><b>深</b></td><td><b>7% 以上</b></td><td><b>90.04%</b></td><td>1305</td><td><b>+4.05pp</b></td></tr>
</table>
<p><b>深−浅 = +7.39pp，SE 1.23pp，z=5.98（显著）。</b>稳健性做了三层：分年 <b>7/7 年深 &gt; 浅</b>（2020 +9.8、2021 +10.0、2022 +9.6、2023 +5.2、2024 +0.9、2025 +11.6、2026 +6.3）；按票留一（876 折，训练集=全量减该票）<b>次序翻转 0 折、最差 gap 仍 +7.19pp</b>；逐年训练预测留出年，2020/2022/2026 三档全落在 ±4pp 内。</p>
<p><b>但仍然不能砍。</b>只砍最浅的 1pp 桶（3~4%，955 点）→ 全池 70.29% 掉到 <b>68.89%</b>（n=7058）；砍到 5%（3~5%，即上面那个「浅」档 1712 点）→ 66.93%（n=6301）；只留「A 档深跌 + 全部非 A」→ 63.33%（n=5320）。原因和 696/698 一样：<b>浅档 82.65% 仍远高于全池 70.29%，砍它必然把全池拉低</b>——这是 696 铁律第三次坐到同一个坑里。</p>

<p><b>怎么用</b>：① A 档出来后看次日实际跌了多少（引擎已在 <code>pt.sell_t20.depth</code> 给「浅/中/深」）；② <b>深档（≥7%）优先、可按最大仓位</b>，中档正常仓位，<b>浅档（3~5%）仓位减半但不放弃</b>；③ 兑现窗口盯 5~8 根；④ 引用 B/C/D 的命中率时必须带口径三件套；⑤ 本轮不动任何切点、不砍任何点。</p>

<p><b>读法</b>：<b>档内区分度能做排序，不等于能做砍点。</b>判断一条切点能不能砍，要拿「被砍那批的绝对命中」去比「全池基准」，不是比「档内基准」——浅档比 A 档低 3.34pp 看着该砍，可它比全池高 12.36pp。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s20">66.20 扩样验证</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s22">66.22 字段白名单：哪些能当因子、哪些是点后量？A 档到三档是不是到底了</h4>
<p>699 收尾时把「A 档深档内部再分」写成了下一步。真动手时先撞上了一个更要紧的问题：<b>池里一半以上的字段是「点后」量</b>——它们不是点前结构，而是点之后走出来的数据。拿这种字段做因子，算出来的「显著性」是假的。</p>

<p><b>一、差点又栽一次：r20 的 z=−13.52 是定义造成的。</b>A 档（3998 点）内按 r20 分三分位，结果好得离谱：</p>
<table>
<tr><th>r20 分组</th><th>命中（10 根 / −5% / 不弹 3%）</th><th>样本</th></tr>
<tr><td>低 1/3</td><td>92.49%</td><td>1332</td></tr>
<tr><td>高 1/3</td><td>72.62%</td><td>1333</td></tr>
</table>
<p>差 <b>20pp、z=−13.52</b>，分年 <b>7/7</b> 同向，按票 5 折 / 10 折 <b>全同向</b>，砍掉「A 档 r20 前 10%」（399 点、命中仅 53.25%）还能把全池从 70.29% 抬到 <b>71.18%</b>——按 696 铁律的判据（被砍批绝对命中去比全池基准），这一刀居然是合规的。三项稳健性全过，看起来是「本轮最大增量」。</p>
<p>然后把生成脚本翻出来看（<code>tools/_v685_collect.js</code> 142~146 行）：<code>base = i + 2</code>、<code>b0 = kl[base].close</code>、<code>r20 = kl[base+20].close / b0 − 1</code>。也就是说 <b>r20 是「点后第 2 根起算、往后 20 根」的涨幅</b>，<code>ri20 = kl[i+20].close / kl[i].close − 1</code> 也是点后 20 根。</p>
<p>它和命中条件「10 根内<b>没弹过 +3%</b>」是同义反复：点后 20 根涨得多 → 必然弹过 +3% → 必然不命中。<b>z=−13.52 不是预测力，是定义。</b>同样的坑 697 已经踩过（t20 = 点后 20 根最高涨幅，与点后最高涨幅相关 r=0.976），这是第二次，所以这轮把白名单写死在引擎里。</p>

<p><b>二、白名单：能当因子的只有这几个。</b></p>
<table>
<tr><th>字段</th><th>生成脚本里怎么算的</th><th>能不能用</th></tr>
<tr><td>c1</td><td>点后第 1 根收盘相对点当根</td><td><b>能，属「档位」不属「因子」</b>（有 1 天延迟，A~E 档就是按它分的）</td></tr>
<tr><td>pre20 / pre60</td><td>点当根收盘 / 20（60）根前收盘 − 1</td><td><b>能</b>，真正点前的涨幅</td></tr>
<tr><td>wDifPct / wHistPct / wPos / wDifUp / wHistD</td><td>点前那一周的周线量</td><td><b>能</b>（本档结论都很弱，见下）</td></tr>
<tr><td>r20 / r40 / r60</td><td>点后第 2 根起算 20 / 40 / 60 根涨幅</td><td><b>不能，前视</b></td></tr>
<tr><td>ri20 / ri40 / ri60</td><td>点后 20 / 40 / 60 根相对点当根</td><td><b>不能，前视</b></td></tr>
<tr><td>t20 / d20 / t40 / d40 / t60 / d60</td><td>点后区间的最高 / 最低</td><td><b>不能，前视</b>（697 已作废这批数字）</td></tr>
<tr><td>seq</td><td>点后每根 [收, 高, 低]</td><td><b>只能当标签</b>，绝不能当决策输入</td></tr>
</table>
<p>顺带更正：683 承接档那批「ri20 同族口径稳健性 91.6 / 91.8 / 62.8」也是点后量算的，只能当描述，不能当证明。</p>

<p><b>三、唯一真非前视的 pre20，只值 4.19pp，而且不稳。</b>A 档内按 pre20（点前 20 日涨幅）分十档：</p>
<table>
<tr><th>十分位</th><th>pre20 区间</th><th>命中</th><th>样本</th></tr>
<tr><td>D1</td><td>−44.1 ~ −4.3%</td><td>87.22%</td><td>399</td></tr>
<tr><td>D2</td><td>−4.3 ~ 1.2%</td><td>89.00%</td><td>400</td></tr>
<tr><td>D3</td><td>1.2 ~ 5.7%</td><td><b>89.75%</b></td><td>400</td></tr>
<tr><td>D4</td><td>5.7 ~ 8.9%</td><td>86.00%</td><td>400</td></tr>
<tr><td>D5</td><td>8.9 ~ 12.4%</td><td>85.50%</td><td>400</td></tr>
<tr><td>D6</td><td>12.4 ~ 15.9%</td><td>86.72%</td><td>399</td></tr>
<tr><td>D7</td><td>15.9 ~ 20.3%</td><td>86.00%</td><td>400</td></tr>
<tr><td>D8</td><td>20.3 ~ 26.0%</td><td>82.50%</td><td>400</td></tr>
<tr><td>D9</td><td>26.0 ~ 35.4%</td><td>85.75%</td><td>400</td></tr>
<tr><td>D10</td><td>35.4 ~ 155.2%</td><td><b>81.50%</b></td><td>400</td></tr>
</table>
<p>三分位看：低 1/3（≤6.8%）88.06%（n=1332）/ 高 1/3（≥18.54%）83.87%（n=1333），差 <b>4.19pp、SE 1.35、z=3.12</b>（本轮一共试了 11 个因子，Bonferroni 门槛 z≈2.84，它刚过线）。但十分位<b>不单调</b>（87.22 → 89.75 → 81.50 中间上下摆），分年 <b>5/7</b>（2020 −11.06、2025 −4.41 反向），留一年同样 5/7，按票 5 折有一折 −1.36、10 折有两折为负；砍「pre20 前 10%」（≥35.38%，400 点、命中 81.50%）反而把全池从 70.29% 压到 <b>69.70%</b>——因为它高于全池基准，砍它就是丢好样本。</p>
<p><b>结论：pre20 只标强弱，不进判定、不设切点、不砍点。</b>引擎里已给 <code>pt.sell_t20.pre20</code> 与 <code>pre20Band</code>（低 / 中 / 高），文案明写「仅参考」。</p>

<p><b>四、699 留下的「深档内部再分」，到此为止。</b>深档 1305 点按首根跌幅再分三档：</p>
<table>
<tr><th>深档子档</th><th>首根跌幅</th><th>命中</th><th>样本</th></tr>
<tr><td>D1</td><td>−7 ~ −10%</td><td>88.90%</td><td>739</td></tr>
<tr><td>D2</td><td>−10 ~ −15%</td><td><b>92.77%</b></td><td>429</td></tr>
<tr><td>D3</td><td>≤ −15%</td><td>87.59%</td><td>137</td></tr>
</table>
<p>不是单调的：最深那 137 点反而回落到 87.59%，D3 − D1 = <b>−1.31pp（z=−0.45）</b>。D2 的 92.77% 值得记，但它夹在中间、两头都低，说明「越深越好」只在 7~15% 区间成立，超过 15% 就失效（样本也只有 137 点）。<b>结论：深档内部不再分档，A 档到「浅 / 中 / 深」三档为止。</b></p>

<p><b>怎么用</b>：① A 档出来后看两件事——次日跌幅深度（浅 82.65 / 中 86.44 / 深 90.04，<b>这个能用来配仓</b>）+ 点前 20 日涨幅（≤6.8% 88.06 / ≥18.5% 83.87，<b>这个只能当参考</b>）；② 引用任何命中率之前先问一句「这个字段是点前还是点后」；③ 看到某个因子 z 特别大又能全同向，先怀疑它是定义的一部分；④ 本轮不动切点、不砍点、不复分档。</p>

<p><b>读法</b>：<b>「显著性」不是证据，「字段是怎么算出来的」才是。</b>一个因子能做到 z=−13、分年全同向、按票折全同向、砍尾还抬全池——三项稳健性都过，却一点都不预测未来，因为它就是标签本身换了个写法。宽样本上的假信号，比小样本上的假信号更危险：它长得跟真的一样。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s21">66.21 口径审计与 A 档深度</a>
<a href="#g66s23">66.23 卖点后该等到什么时候卖</a>
<button data-back="more">← 返回更多</button>
</div>
<h4 id="g66s23">66.23 卖点报出之后，该等到什么时候卖？——持有曲线把「拿得越久越赚」推翻了</h4>
<p>66.1 到 66.22 一直在问同一件事：<b>这个卖点准不准</b>（命中率）。从来没问过另一件更实际的事——<b>报出来之后，什么时候卖最划算</b>。这一节换口径：不看命中率，看<b>成交价</b>。</p>

<p><b>一、口径先讲清楚。</b>池子还是全部一卖 <b>8013 点 / 943 票</b>。基准是卖点当根收盘价。池里的 <code>seq</code> 从点后第 2 根开始（采数脚本 <code>base = i + 2</code>），所以下面的 <b>k=1 就是「报出后的下一个交易日收盘卖」</b>。收益写成分数：成交价 / 基准 − 1，负数表示「卖得比卖点当根便宜多少」——<b>这是卖出的滑出，不是亏损</b>。</p>

<p><b>二、持有曲线：越等越低，没有回头。</b></p>
<table>
<tr><th>卖在</th><th>成交价相对卖点当根</th><th>中位</th><th>P5（最差 5%）</th><th>成交价还高于基准的占比</th></tr>
<tr><td>次日（k=1）</td><td><b>−3.76%</b></td><td>−2.99%</td><td>−11.34%</td><td>9.78%</td></tr>
<tr><td>第 3 根</td><td>−4.91%</td><td>−4.04%</td><td>−13.31%</td><td>7.04%</td></tr>
<tr><td>第 4 根</td><td>−5.78%</td><td>−4.87%</td><td>−14.99%</td><td>5.24%</td></tr>
<tr><td>第 6 根（k=5）</td><td>−6.72%</td><td>−5.72%</td><td>−17.35%</td><td>6.85%</td></tr>
<tr><td>第 9 根（k=8）</td><td>−7.07%</td><td>−6.42%</td><td>−19.80%</td><td>11.48%</td></tr>
<tr><td>第 11 根（k=10）</td><td>−7.30%</td><td>−6.76%</td><td>−21.63%</td><td>13.68%</td></tr>
<tr><td>第 16 根（k=15）</td><td>−7.47%</td><td>−7.31%</td><td>−24.85%</td><td>18.93%</td></tr>
<tr><td>第 21 根（k=20）</td><td>−7.60%</td><td>−7.80%</td><td>−27.16%</td><td>20.99%</td></tr>
<tr><td>第 25 根（k=24）</td><td>−7.56%</td><td>−8.17%</td><td>−27.88%</td><td>22.68%</td></tr>
</table>
<p>曲线基本单调往下走：<b>次日 −3.76% → 第 6 根 −6.72% → 第 11 根 −7.30% → 第 25 根 −7.56%</b>，10 根之后走平。<b>「次日全卖」比「等满 10 根」好 3.54pp</b>；比「等到第 21 根」好 3.84pp。右侧那列也说明一件事：「等到价格又高于卖点当根」的机会，次日只有 9.78%，等到第 25 根才 22.68%——<b>悔价的空间不是越来越大，而是兑现得越来越晚</b>。</p>

<p><b>三、稳健性：这条差不是某几年、某几只票撑起来的。</b></p>
<table>
<tr><th>年份</th><th>次日全卖</th><th>等满 10 根</th><th>差</th><th>样本</th></tr>
<tr><td>2019</td><td>−2.46%</td><td>−4.09%</td><td>+1.63</td><td>61</td></tr>
<tr><td>2020</td><td>−3.59%</td><td>−6.84%</td><td>+3.25</td><td>592</td></tr>
<tr><td>2021</td><td>−3.79%</td><td>−7.15%</td><td>+3.37</td><td>1091</td></tr>
<tr><td>2022</td><td>−3.41%</td><td>−8.14%</td><td><b>+4.73</b></td><td>970</td></tr>
<tr><td>2023</td><td>−2.97%</td><td>−5.87%</td><td>+2.90</td><td>821</td></tr>
<tr><td>2024</td><td>−3.90%</td><td>−6.41%</td><td>+2.51</td><td>835</td></tr>
<tr><td>2025</td><td>−3.33%</td><td>−5.65%</td><td>+2.32</td><td>1637</td></tr>
<tr><td>2026</td><td>−4.63%</td><td>−9.51%</td><td><b>+4.89</b></td><td>2006</td></tr>
</table>
<p><b>8/8 年全为正</b>；按票做 20 折交叉，<b>0 折为负</b>（最低 +1.18、最高 +7.90、均值 +2.92）。前面几轮找因子，能同时过「分年全同向 + 按票零负折」的只有 700 的 pre20，而它只值 4.19pp、还十分位不单调；这一条值 3.54pp，且不需要任何新数据——只是把「什么时候卖」从默认改成显式。</p>

<p><b>四、分批在这一批点上没有价值。</b></p>
<table>
<tr><th>卖法</th><th>均值</th><th>P5</th><th>P1</th></tr>
<tr><td>次日全卖（k=1）</td><td><b>−3.76%</b></td><td><b>−11.34%</b></td><td><b>−16.94%</b></td></tr>
<tr><td>次日一半 + 第 3 根一半</td><td>−4.77%</td><td>−12.46%</td><td>−17.62%</td></tr>
<tr><td>次日一半 + 第 5 根一半</td><td>−5.24%</td><td>−13.69%</td><td>−19.12%</td></tr>
<tr><td>次日一半 + 第 10 根一半</td><td>−5.53%</td><td>−14.83%</td><td>−20.95%</td></tr>
<tr><td>全卖在第 6 根（k=5）</td><td>−6.72%</td><td>−17.35%</td><td>−24.77%</td></tr>
<tr><td>全卖在第 11 根（k=10）</td><td>−7.30%</td><td>−21.63%</td><td>−30.20%</td></tr>
</table>
<p>任何分批都落在「次日全卖」和「全等」之间，而且<b>20 折全部为负</b>（半次日+半第5：最小 −2.22、最大 −1.02、均值 −1.34，0/20 正折；半次日+半第10：−3.95 ~ −0.59、均值 −1.46，0/20 正折），分年也是 8/8 为负。<b>「分批止盈能降低风险」在这批一卖点上不成立——它把一半仓位拖到了更便宜的价位</b>，P5 和 P1 也一起变差。</p>

<p><b>五、分档位：A 档更该早卖。</b></p>
<table>
<tr><th>档位</th><th>次日</th><th>第 6 根</th><th>第 11 根</th></tr>
<tr><td>A（首根已跌 ≥3%，3998 点）</td><td><b>−6.56%</b></td><td>−9.28%</td><td>−9.89%</td></tr>
<tr><td>非 A（4015 点）</td><td><b>−0.98%</b></td><td>−4.17%</td><td>−4.73%</td></tr>
</table>
<p>A 档次日就已经让掉 6.56%（它报出时正在急跌），等到第 11 根再多让 3.33pp；非 A 档次日只让 0.98%，等到第 11 根要多让 3.75pp。<b>两个档位「等下去」的代价差不多，但绝对价位差 6.7 倍</b>——这也解释了为什么 A 档该配足仓位、非 A 档本来就该轻。</p>

<p><b>六、一条诚实的补充：为什么不给「等反弹再卖」。</b>把命中组（10 根内真跌够 −5% 且没弹过 +3%，5632 点）与假信号组（2381 点）分开：<b>命中组次日 −4.63%、等 10 根 −10.19%（等下去多亏 5.55pp）；假信号组次日 −1.70%、等 10 根 −0.48%（等下去反而回本 1.2pp）</b>。所以「等」在假信号上是赚的、在真信号上是亏的——问题是你事前不知道是哪一类。按全池 70% 是命中来算，等下去的期望是亏的（−3.54pp）。<b>除非你有独立证据判断这是假信号，否则不要等。</b></p>

<p><b>怎么用</b>：① 一卖报出后，<b>下一个交易日收盘就卖</b>，卡面 <code>pt.sell_hold.txt</code> 会按档位给出具体数字；② 不要设「等反弹到某价再卖」的条件单，那种情况次日只有 9.78%；③ 不要分批，本批点上分批平均更差，20 折全负；④ 这只是均值口径，个体差异很大（次日全卖的 P1 已经是 −16.94%），仓位管理仍要独立做；⑤ A 档更要快。</p>

<p><b>读法</b>：<b>前面 22 节在优化「判得准不准」，这一节在优化「卖得早不早」，后者不用一行判定逻辑、值 3.54pp。</b>命中率从 70.29% 往上抠 0.5pp，要一整轮、要过前视审计、还未必站得住；而「次日卖还是等 10 根」这一个选择就是 3.54pp，8/8 年、20 折零负折。当找因子的边际收益掉到 1pp 以下时，就该换个问法——不是问「还能不能更准」，是问「准了之后怎么把钱拿到手」。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s22">66.22 字段白名单</a>
<a href="#g66s24">66.24 最早能卖的那一刻：次一交易日开盘</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s24">66.24 卖点报出之后，最早能卖的那一刻是次一交易日开盘——等收盘就已经多付了 1.05pp</h4>
<p>66.23 把「什么时候卖」从 10 根压到 1 根（次日全卖比等 10 根好 3.54pp）。但那 1 根用的是<b>次日收盘价</b>——收盘并不是最早能成交的时点。引擎报出一卖，是在当根收盘之后；实盘最早能下手的是<b>次一交易日的集合竞价</b>。这一节把「开盘价」补回来，比较「开盘走」和「等收盘」。</p>

<p><b>一、为什么之前算不出来。</b>685 轮采集日线时只把 close / high / low 存进 seq，<b>开盘价 open 被丢掉了</b>，所以 701 的基准只能是「次日收盘」。本轮按「标的+日期」重新采了 932 只票的 hfq 日线，把 close0 那根之后第 2 根的开盘价对齐回来，得到 <b>8002 点</b>（11 票取不到、7 点 close 口径偏差超 2% 已剔除）。校验点：重算的「次日收盘」均值 −3.762%，与 701 的 −3.761% 完全对上。</p>

<p><b>二、结论：早点走，多拿 1.05pp。</b></p>
<table>
<tr><th>卖法（同一批 8002 点，成交价相对卖点当根收盘）</th><th>均值</th><th>中位</th><th>P5</th><th>P10</th><th>高于基准占比</th></tr>
<tr><td><b>次一交易日开盘就走</b></td><td><b>−2.71%</b></td><td>−2.05%</td><td>−8.86%</td><td>−6.67%</td><td>13.95%</td></tr>
<tr><td>次日收盘卖（66.23 的规则）</td><td>−3.76%</td><td>−2.99%</td><td>−11.34%</td><td>−8.75%</td><td>9.79%</td></tr>
<tr><td>第 6 根收盘卖</td><td>−6.72%</td><td>—</td><td>−17.35%</td><td>—</td><td>—</td></tr>
<tr><td>第 11 根收盘卖</td><td>−7.30%</td><td>—</td><td>−21.63%</td><td>—</td><td>—</td></tr>
</table>
<p>逐点比较：<b>67.77% 的点开盘更好</b>、30.75% 收盘更好、1.47% 相同；差值的均值 +1.05pp、中位 +0.83pp、P5 −2.69pp、P95 +5.50pp。也就是说这不是「少数极端值拉起来的」，是<b>多数点上小幅占便宜</b>。</p>

<p><b>三、稳健性：三种切法全部同向。</b></p>
<table>
<tr><th>年份</th><th>开盘走</th><th>收盘卖</th><th>差</th><th>样本</th></tr>
<tr><td>2019</td><td>−1.52%</td><td>−2.46%</td><td>+0.94</td><td>61</td></tr>
<tr><td>2020</td><td>−2.34%</td><td>−3.59%</td><td><b>+1.26</b></td><td>592</td></tr>
<tr><td>2021</td><td>−2.55%</td><td>−3.79%</td><td><b>+1.24</b></td><td>1091</td></tr>
<tr><td>2022</td><td>−2.41%</td><td>−3.41%</td><td>+1.00</td><td>970</td></tr>
<tr><td>2023</td><td>−2.10%</td><td>−2.97%</td><td>+0.87</td><td>821</td></tr>
<tr><td>2024</td><td>−3.04%</td><td>−3.92%</td><td>+0.88</td><td>824</td></tr>
<tr><td>2025</td><td>−2.51%</td><td>−3.33%</td><td>+0.82</td><td>1637</td></tr>
<tr><td>2026</td><td>−3.36%</td><td>−4.63%</td><td><b>+1.26</b></td><td>2006</td></tr>
</table>
<p><b>8/8 年全为正</b>；按票 20 折 <b>0/20 为负</b>（最低 +0.76、最高 +1.17、均值 +1.01）；8 年留一年，<b>8/8 全正</b>（+0.98 ~ +1.11）。三种独立切法同向，这是结构性成本，不是噪声。</p>

<p><b>四、跳空的代价分层：早走只在「已经在跌」时占便宜。</b></p>
<table>
<tr><th>次日收盘落在哪一档（点后信息，只用于解释）</th><th>开盘 − 收盘</th><th>样本</th></tr>
<tr><td>≤ −9%</td><td><b>+4.12 pp</b></td><td>758</td></tr>
<tr><td>−9% ~ −6%</td><td>+2.46 pp</td><td>952</td></tr>
<tr><td>−6% ~ −3%</td><td>+1.32 pp</td><td>2285</td></tr>
<tr><td>−3% ~ 0%</td><td>+0.30 pp</td><td>3224</td></tr>
<tr><td>0% ~ +3%</td><td>−1.04 pp</td><td>695</td></tr>
<tr><td>&gt; +3%</td><td>−3.48 pp</td><td>88</td></tr>
</table>
<p>规律很干净：<b>当天越跌，早走越值；当天反包，早走反而吃亏。</b>但「当天反包」只有 9.79%（783 点），而且<b>要等收盘才知道</b>——事前无法利用。按全池 70% 命中、9.8% 反包算期望，早走仍然占优。分档也一样：<b>「次日已跌破 3%」这一组（3995 点）开盘 −4.43% vs 收盘 −6.56%，差 +2.12pp；「次日没跌破 3%」这一组（4007 点）−0.99% vs −0.98%，差 −0.01pp</b>（注意：这里的「分组」用的是<b>次日收盘</b>，属点后才知道的事后分组，只能用来解释分层，不能拿去当运行时的档位判断；点前可用的真实档位见 66.25 第五节，那里把 A 档改成了引擎自己的 sc / sg）。非 A 档早走不吃亏也不占便宜，A 档早走是多拿 2 个点。</p>

<p><b>五、卖得掉吗。</b>这是最容易出错的地方：<b>次一交易日一字跌停、集合竞价成交不了</b>的点只有 <b>3 个（0.04%）</b>；另有 <b>190 点（2.37%）开盘就到跌停价</b>，保守地按当天收盘价计（这批收盘 −12.86%），全池变成 <b>−2.72%</b>，比收盘卖的 −3.76% 仍好 <b>1.04pp</b>。分板：主板 +0.91pp（5793 点）、创业/科创 +1.43pp（2209 点）——20% 板跳空更狠，早走更值。</p>

<p><b>怎么用</b>：① 一卖报出后，<b>次一交易日开盘（集合竞价）挂单卖出</b>，卡面 <code>pt.sell_hold.txt</code> 已按档位给出「开盘 −2.71% / A 档 −4.43% / 非 A −0.99%」；② 别再想「看一眼当天走势再决定」——那 1.05pp 就是这一眼的价钱；③ 遇到开盘直接跌停（很少，0.04%）才算例外，其余情况按开盘走；④ 分档使用时 A 档尤其要快，非 A 档早走与收盘持平，不必纠结。</p>

<p><b>读法</b>：<b>66.23 找到「越早越好」，这一节找到「最早是何时」。</b>两轮加起来，从「等 10 根」到「次一交易日开盘」，同一批点上的成交价从 −7.30% 抬到 −2.71%，差 <b>4.59pp</b>——全部来自执行时点，没有一行判定逻辑改动。这也把「引擎精度」这件事拆清楚了：<b>信号准不准（70.29%）是一层，钱拿不拿得到（4.59pp）是另一层</b>，后者过去几轮一直被当成细节忽略。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s23">66.23 卖点后该等到什么时候卖</a>
<a href="#g66s25">66.25 止损也不行：三条「再等等」全部否证</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s25">66.25 止损也不行——卖点报出后，任何「再等等」都有代价</h4>
<p>66.24 说「次一交易日开盘就走」。最常见的反驳是：<b>万一开盘杀得太狠，等它弹一下再卖不是更好？</b>或者：<b>那我设个 −5% 止损，跌多了就走，涨回来就多赚。</b>这一节把这两条都放到真实路径上算，用的还是同一批点。</p>

<p><b>一、数据换了。</b>685 轮的 seq 只有 close / high / low，<b>算不出「跳空直接穿止损」这种情形</b>（会误以为止损总能按止损价成交，实际跳空低开时只能按开盘价成交）。本轮重新采了 <b>943 只票</b>的 hfq 日线，给每个点补齐<b>点后 16 根的完整 OHLC</b>，得到 <b>7995 点</b>（票缺失 11、close 口径偏差 7 点剔除）。同一批点上：<b>开盘全卖 −2.71%、收盘卖 −3.76%、硬拿 5 根 −6.72%、硬拿 10 根 −7.31%</b>——和 702 / 701 的数字对得上。</p>

<p><b>二、止损做穷举：80 组参数，一组都没赢。</b>止损位按「卖点当根收盘 × (1 − x%)」设，点后第 2 根起逐根判：当天开盘已低于止损价就按<b>开盘价</b>成交（跳空穿止损），否则盘中最低价触及止损价就按<b>止损价</b>成交，直到第 K 根收盘都没触发才收盘卖。</p>
<table>
<tr><th>止损幅度</th><th>持有上限 3 根</th><th>持有上限 5 根</th><th>持有上限 10 根</th><th>持有上限 15 根</th></tr>
<tr><td>−1%</td><td>−3.07%</td><td>−3.08%</td><td>−3.09%</td><td>−3.09%</td></tr>
<tr><td>−2%</td><td>−3.38%</td><td>−3.44%</td><td>−3.46%</td><td>−3.46%</td></tr>
<tr><td>−3%</td><td>−3.76%</td><td>−3.89%</td><td>−3.93%</td><td>−3.92%</td></tr>
<tr><td>−5%</td><td>−4.46%</td><td>−4.77%</td><td><b>−4.90%</b></td><td>−4.87%</td></tr>
<tr><td>−7%</td><td>−4.98%</td><td>−5.48%</td><td>−5.70%</td><td>−5.69%</td></tr>
<tr><td>−10%</td><td>−5.47%</td><td>−6.21%</td><td>−6.62%</td><td>−6.65%</td></tr>
<tr><td>−15%</td><td>−5.75%</td><td>−6.63%</td><td>−7.21%</td><td>−7.29%</td></tr>
<tr><td colspan="5"><b>对照：开盘就卖 −2.71%</b>（这 80 格里没有一格比它好）</td></tr>
</table>
<p>最好的那一格是<b>止损 −1% + 3 根内出清 = −3.07%</b>，仍比开盘卖贵 <b>0.36pp</b>；常用的 −5% 是 −4.90%，贵 <b>2.19pp</b>；止损越宽越差（−15% 直接掉到 −7.21%，接近「硬拿 10 根」）。<b>止损位相对次日开盘价设更差</b>：−2% = −4.50%、−5% = −6.23%（比相对卖点当根差 1.3~1.8pp），因为开盘已经跳空了一段，等于把止损位又往下挪了一截。</p>

<p><b>三、加止盈也救不回来。</b></p>
<table>
<tr><th>组合</th><th>均值</th><th>止损出局</th><th>止盈出局</th><th>相对开盘卖</th></tr>
<tr><td>止损 −5% / 止盈 +3%</td><td>−4.46%</td><td>81.43%</td><td>9.64%</td><td>−1.75 pp</td></tr>
<tr><td>止损 −5% / 止盈 +5%</td><td>−4.72%</td><td>85.17%</td><td>4.29%</td><td>−2.01 pp</td></tr>
<tr><td>止损 −7% / 止盈 +5%</td><td>−5.53%</td><td>73.16%</td><td>6.70%</td><td>−2.82 pp</td></tr>
<tr><td>止损 −10% / 止盈 +5%</td><td>−6.42%</td><td>54.75%</td><td>9.12%</td><td>−3.72 pp</td></tr>
</table>
<p>五组组合全负。止盈把「少亏」的可能吃掉了：只有 4%~10% 的仓位能摸到止盈线，剩下的都被止损带走。</p>

<p><b>四、为什么止损必然更差——看成交价落在哪。</b></p>
<table>
<tr><th>成交价落在</th><th>开盘就卖</th><th>止损 −5%</th><th>硬拿 10 根</th></tr>
<tr><td>&lt; −15%</td><td>0.5%</td><td>0.5%</td><td>15.7%</td></tr>
<tr><td>−15% ~ −10%</td><td>3.1%</td><td>3.2%</td><td>18.0%</td></tr>
<tr><td><b>−10% ~ −5%</b></td><td>14.8%</td><td><b>75.4%</b></td><td>26.5%</td></tr>
<tr><td>−5% ~ −2%</td><td>32.6%</td><td>12.3%</td><td>17.5%</td></tr>
<tr><td>−2% ~ 0%</td><td>35.1%</td><td>4.0%</td><td>8.6%</td></tr>
<tr><td>0% ~ +2%</td><td>11.7%</td><td>1.9%</td><td>4.4%</td></tr>
<tr><td>&gt; +2%</td><td>2.3%</td><td>2.8%</td><td>9.2%</td></tr>
</table>
<p>这张表就是答案：<b>开盘卖有 79.4% 的仓位落在「−5% ~ +2%」，止损 −5% 有 75.4% 的仓位落在「−10% ~ −5%」</b>——它只在跌进去的那一段成交，等于把本来 −2.71% 能走的仓，改成了 −5% 到 −10% 出。触发率 87.25%、平均 3.47 根才出去，时间也搭进去了。止损不是「保护」，是<b>在更差的价位上排队</b>。</p>

<p><b>五、顺手把 702 的档位口径改成「点前可用」。</b>702 那张「A 档 / 非 A 档」用的分组是<b>次日收盘跌超 3%</b>——那是点后才知道的事，只能解释分层，不能当运行时判断。换成引擎自己点前就能算出来的字段：</p>
<table>
<tr><th>点前档位</th><th>样本</th><th>次日开盘卖</th><th>次日收盘卖</th><th>开盘 − 收盘</th></tr>
<tr><td>sc = 无确认</td><td>4003</td><td>−0.99%</td><td>−0.98%</td><td><b>−0.01 pp（等于没差）</b></td></tr>
<tr><td>sc = 只顺势</td><td>2459</td><td>−4.86%</td><td>−5.93%</td><td>+1.06 pp</td></tr>
<tr><td>sc = 双确认</td><td>1533</td><td>−3.74%</td><td>−7.57%</td><td><b>+3.83 pp</b></td></tr>
<tr><td>sg = 确认</td><td>2282</td><td>−3.00%</td><td>−4.32%</td><td>+1.32 pp</td></tr>
<tr><td>sg = 强确认</td><td>1144</td><td>−5.06%</td><td>−7.66%</td><td>+2.60 pp</td></tr>
<tr><td>sg = 强破位</td><td>566</td><td>−8.95%</td><td>−13.36%</td><td><b>+4.41 pp</b></td></tr>
</table>
<p>结论比 702 更干净：<b>确认档才值得抢开盘</b>（双确认 +3.83、强破位 +4.41），<b>无确认档早走晚走一个样</b>（差 0.01pp，而且这一档的最优出场其实是收盘卖 −0.976% vs 开盘 −0.987%，差别小到没有意义）。702 那两组数字（−4.43 / −6.56 与 −0.99 / −0.98）与「有确认 / 无确认」几乎完全重合，说明当时的分组其实替身了档位——但口径仍是前视的，这轮换成点前字段后结论不变，才敢写进卡面。</p>

<p><b>六、天花板在哪。</b>点后前 10 根如果每次都卖在日内最高价，均值是 <b>+1.12%</b>；卖在最低价是 −12.24%，两者区间宽 <b>13.36pp</b>。开盘卖 −2.71% 距那个「事后完美卖点」还有 3.83pp，但那需要事后知道最高点在哪——<b>事前能拿到的只有开盘这一格</b>。前 1 / 3 / 5 根的上限分别是 −1.11 / −0.61 / −0.25%，也就是说<b>就算把日内择时做到完美，也只有 1.6pp 的余量，而它不可事前获得</b>。</p>
<p>稳健性：按票 20 折，<b>止损 −5% 相对开盘卖 0/20 为正</b>（−2.45 ~ −2.00，均值 −2.19）；分年 <b>0/8 为正</b>（−1.73 ~ −2.62）。方向和量级都稳定，不是某一年的偶然。</p>

<p><b>怎么用</b>：① 一卖报出，<b>次一交易日开盘就卖</b>，不设止损、不挂限价、不等反弹；② 想用档位决定「要不要抢开盘」——<b>确认档（sc 双确认 / sg 强确认·强破位）抢，无确认档随便</b>，因为那一档开盘与收盘只差 0.01pp；③ 止损唯一的合理用途不在卖点这一侧（卖点后本来就是下跌），而是<b>买入持仓的保护</b>，两件事别混。</p>

<p><b>读法</b>：<b>702 回答「最早能卖在哪一刻」，这一节回答「要不要为更好的价格再等一等」——答案是不要。</b>三条「再等等」的路现在都堵死了：挂限价等回升（k≥3 全部更差）、等次日收盘（贵 1.05pp）、设止损（80 组全负）。合起来看，从 701 的「等 10 根 −7.31%」到 702 的「开盘 −2.71%」，这 4.59pp 已经吃满；再往后能挖的不在执行时点，而在<b>信号分档</b>——无确认档 4003 个点（占一半）几乎没有超额，把它们剔出去，剩下的样本均值会明显改善。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s24">66.24 最早能卖的那一刻：次一交易日开盘</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s26">66.26 等一根确认再卖，等于晚一天认输</h4>
<p>66.25 把「再等等」的三条路都堵死了，只剩最后一条听起来最合理：<b>无确认档本来就是弱信号，那我等一根 K 线、等它真跌破了再卖，不就更稳？</b>这一节用一套新引擎、换一批票重算来回答。中途还撞出一件比结论本身更要紧的事：「无确认档到底值多少」居然跟着统计口径走，<b>两个口径差 13 倍</b>（第三节），这一条比「等确认不行」值得记很久。</p>

<p><b>一、这次不借旧池。</b>直接在引擎上重算 <b>605 只票</b>的 800 根 hfq 日线，取 <b>2313 个卖点</b>（422 票；一卖 1298 / 二卖 816 / 三卖 199），每个点回溯点后 21 根完整 OHLC。全池基准：</p>
<table>
<tr><th>出场时点</th><th>相对卖点当根收盘</th><th>说明</th></tr>
<tr><td><b>次日开盘卖</b></td><td><b>−0.69%</b></td><td>全场最优</td></tr>
<tr><td>次日收盘卖</td><td>−2.18%</td><td>晚半天再付 1.49pp</td></tr>
<tr><td>拿 3 根</td><td>−4.63%</td><td></td></tr>
<tr><td>拿 5 根</td><td>−6.04%</td><td></td></tr>
<tr><td>拿 10 根</td><td>−7.16%</td><td></td></tr>
<tr><td>拿 20 根</td><td>−7.93%</td><td>终点更差，跌幅不走完</td></tr>
<tr><td colspan="3">10 根内最低价均值 <b>−11.06%</b>；10 根内跌破 3% 的点占 <b>93.5%</b></td></tr>
</table>
<p>关键点：702 / 703 的结论在<b>独立样本、独立重算</b>上再成立一次——越早越好，而且早很多。这一句不是「再确认一遍旧数字」，是「换一套口径还站得住」。</p>

<p><b>二、档位不改变策略，只改变幅度。</b></p>
<table>
<tr><th>点前档位（sell_confirm.level）</th><th>n</th><th>次日开盘卖</th><th>次日收盘卖</th><th>拿 10 根</th><th>早卖优势</th><th>10 根内跌破 3%</th></tr>
<tr><td>无确认</td><td>655</td><td>−0.33%</td><td>−0.75%</td><td>−5.15%</td><td><b>4.82pp</b></td><td>90.2%</td></tr>
<tr><td>只顺势</td><td>390</td><td>−1.47%</td><td>−4.46%</td><td>−10.55%</td><td><b>9.09pp</b></td><td>100%</td></tr>
<tr><td>双确认</td><td>253</td><td>−1.31%</td><td>−3.56%</td><td>−11.83%</td><td><b>10.52pp</b></td><td>100%</td></tr>
</table>
<p><b>三档的最优出场全都是「次日开盘」</b>。档位决定的是「卖得多紧急、能省多少」，不是「要不要卖」：无确认档省得少（而且口径不同差别很大，见第三节），但它照样该卖。</p>

<p><b>三、这一节最要紧的一处自我纠正：同一个档位，两个口径差 13 倍。</b>先按「卖点的基准不是 0」重算一遍（这是 703 那条口径没有做对的地方）：全量口径下无确认档拿 10 根是 −5.15%、10 根内最低价 −8.64%、90.2% 的点真跌破 3%，逐点看 <b>85.3% 的点早卖优于拿 10 根</b>，中位数省 4.06pp —— 看着像「无确认档也值 4.82pp」。</p>

<p>但这个口径有毛病：它把<b>历史上所有点</b>都收进来，包括那些「后来才走完跌幅」的老点。<b>实盘面对的从来不是老点，是刚报出的点。</b>于是再采一批只收「截断点前 6 根内刚报出」的点（834 点 / 275 票，每个点都是当时可见的）：</p>
<table>
<tr><th>口径</th><th>无确认</th><th>只顺势</th><th>双确认</th><th>全池</th></tr>
<tr><td>历史点全收（2313 点 / 422 票）</td><td><b>4.82pp</b></td><td>9.09pp</td><td>10.52pp</td><td>−0.69% 开盘</td></tr>
<tr><td>只收刚报出的点（834 点 / 275 票）</td><td><b>0.35pp</b></td><td>7.89pp</td><td>7.74pp</td><td>−0.48% 开盘</td></tr>
<tr><td colspan="5">无确认档 175 点：开盘 −0.17%、拿 10 根 −0.52%</td></tr>
</table>
<p><b>确认档几乎不动（9.09→7.89、10.52→7.74），无确认档从 4.82pp 掉到 0.35pp</b>。所以那 4.82pp 主要是口径造成的，不是信号能挣的钱。703 写「无确认档几乎没有超额」——在<b>新鲜点口径</b>下它是<b>对的</b>；错的是 703 用 0 当基准去描述它。两头都要说清楚：无确认档<b>方向仍然对</b>（开盘 −0.17%、拿 10 根 −0.52%，10 根内照样 90% 跌破 3%），照卖不吃亏，但它换不来钱，别为它设条件单、也别把它从统计里剔掉当「假信号」。</p>

<p>顺带说明：这一条不是「口径可以随便挑」。挑口径的标准只有一个——<b>实盘能不能拿到</b>。老点里「后来才走完的跌幅」在当时不知道，所以那个 4.82pp 不是可执行的数字；新鲜点口径才是。反过来，「等确认更差」这条在两套口径上一致（下一段），所以它才是能写进卡面的结论。</p>

<p><b>四、等一根确认再卖：三档全差。</b>「等确认」的写法是：第 1 根收盘跌破 th 才在次 2 开盘卖，没跌破就当日收盘卖。</p>
<table>
<tr><th>策略</th><th>全池均值</th><th>对开盘卖</th></tr>
<tr><td><b>次日开盘卖</b></td><td><b>−0.69%</b></td><td>—</td></tr>
<tr><td>次日收盘卖</td><td>−2.18%</td><td>−1.49pp</td></tr>
<tr><td>第 1 根跌破 1% → 次 2 开盘卖／否则当日收盘卖</td><td>−2.39%</td><td>−1.70pp</td></tr>
<tr><td>第 1 根跌破 2% → 次 2 开盘卖／否则当日收盘卖</td><td>−2.36%</td><td>−1.67pp</td></tr>
<tr><td>第 1 根跌破 3% → 次 2 开盘卖／否则当日收盘卖</td><td>−2.34%</td><td>−1.65pp</td></tr>
<tr><td>第 1 根未跌破 1% → 干脆不卖，持到 10 根</td><td>−3.91%</td><td>−3.22pp</td></tr>
<tr><td>第 1 根未跌破 1% → 持到 5 根收盘</td><td>−3.84%</td><td>−3.15pp</td></tr>
</table>
<p>分档看结论一样，三档最优策略都是开盘卖：无确认 <b>−0.33%</b>（等确认 −0.74%）、只顺势 <b>−1.47%</b>（等确认 −4.88%）、双确认 <b>−1.31%</b>（等确认 −4.17%，阈值取跌破 2%）。</p>

<p><b>五、为什么：确认到来的那一刻，价格已经在更低处。</b></p>
<table>
<tr><th>档位</th><th>第 1 根跌破 1% 的比例</th><th>这批的次日开盘价</th><th>这批的次 2 开盘价</th><th>晚一天再付</th></tr>
<tr><td>无确认</td><td>42.1%</td><td>−0.57%</td><td>−2.30%</td><td><b>1.72pp</b></td></tr>
<tr><td>只顺势</td><td>91.5%</td><td>−1.60%</td><td>−5.41%</td><td><b>3.81pp</b></td></tr>
<tr><td>双确认</td><td>83.8%</td><td>−1.46%</td><td>−5.06%</td><td><b>3.60pp</b></td></tr>
</table>
<p>「确认」不是免费的信息：<b>确认本身就是下跌已经发生的结果</b>，等它出现再卖，等于用更低的价买这个确认。另一头也堵着：没出现确认的那批（无确认档 379 个点，当日收盘还涨 0.37%）看着像假信号，但拿 10 根仍是 −4.35%，所以「没确认就先不卖」也是亏的。<b>两头都是坑，中间只有开盘那一下。</b></p>

<p><b>六、无确认档还能再细分，但细分出来的是「卖得值多少」，不是「卖不卖」。</b>t20（点前 20 日涨幅）在无确认档里仍有单调性：</p>
<table>
<tr><th>t20 档</th><th>n</th><th>次日开盘卖</th><th>拿 10 根</th><th>早卖优势</th></tr>
<tr><td>A</td><td>57</td><td>−1.07%</td><td>−7.54%</td><td>6.46pp</td></tr>
<tr><td>B</td><td>219</td><td>−0.44%</td><td>−5.92%</td><td>5.48pp</td></tr>
<tr><td>C</td><td>212</td><td>−0.13%</td><td>−3.83%</td><td>3.70pp</td></tr>
<tr><td>D</td><td>96</td><td>−0.20%</td><td>−4.30%</td><td>4.10pp</td></tr>
<tr><td>E</td><td>71</td><td>−0.14%</td><td>−5.95%</td><td>5.81pp</td></tr>
<tr><th colspan="5">再叠上「磨」（点后 2 根贴着卖点低点磨），最弱的角落露出来了</th></tr>
<tr><td>C/D 且 磨</td><td>104</td><td>−0.08%</td><td>−2.58%</td><td><b>2.51pp</b></td></tr>
<tr><td>其余无确认</td><td>551</td><td>−0.38%</td><td>−5.64%</td><td><b>5.26pp</b></td></tr>
</table>
<p>C/D + 磨这一格只有 104 点（占无确认档 16%），卖出价值 2.51pp、约为其余一半。<b>它不是「别卖」，是「卖这一步只值 2.5pp，别为它付折腾成本」</b>。</p>

<p><b>七、稳健性。</b>按票 20 折，三档的早卖优势 <b>20/20 折全为正</b>（无确认均 4.82 / 只顺势 9.09 / 双确认 10.52pp）。分年同向：2025 年无确认 3.44pp、只顺势 7.89、双确认 7.44；2026 年 5.77 / 9.73 / 12.12。点型分离：一卖早卖优势 7.22pp、二卖 5.68、三卖 4.89——越强的点省得越多。</p>

<p><b>怎么用</b>：① 不管点上属于哪一档，能在次一交易日集合竞价卖掉的，就卖——三档最优出场都是开盘；② 别设「等确认条件单」，等第 1 根跌破 1% / 2% / 3% 再卖，代价分别是 1.70 / 1.67 / 1.65pp，因为确认出现时价格已在更低处；③ 无确认档照卖但不指望它挣钱（新鲜点口径只有 0.35pp；历史点全收才有 4.82pp）；若「t20 落在 C/D 档、且点后贴着低点磨」，这一步在全量口径里也只值 2.51pp，更别为此加成本；④ 不要把无确认档从统计里剔掉——它占一卖点的 655/1298，剔掉只会美化胜率表。</p>

<p><b>读法</b>：<b>701 找「越早越好」，702 找「最早是哪一刻」，703 把「再等等」堵到只剩「等确认」，这一节把最后一条也堵了——顺带发现「同一个档位两个口径差 13 倍」，这是这一节真正的增量：结论要看实盘能不能拿到。</b>四轮下来出场时点这条线是真到底了：从「等 10 根 −7.31%」压到「开盘 −0.69%」，任何一次「等一下」都要多付 1.5~4pp。还留着的空间不在时点，在<b>能不能少报几个假点</b>——而少报只能改信号本身（结构 / 级别 / 量能），一改就要重验前面所有口径，代价远大于这一节能挣的。</p>

<div class="toc-return">
<h4 id="g66s27">66.27 卖点值不值得急卖：二卖三卖也终于有了位置分档</h4>
<p>66.23~66.26 四节把「什么时候卖」做完了：<b>次一交易日开盘就卖</b>，不等收盘、不等反弹、不设止损、不等确认。但那四节回答的都是「<b>报了之后怎么走</b>」，没回答「<b>这条点值不值得急</b>」。这一节补的正是这个缺口，而且顺手挖出一个更老的洞：<b>卖点里 73% 从来没有过任何点前分层字段。</b></p>

<p><b>一、为什么二卖三卖一直没有分档字段。</b>引擎点循环开头有一行 <code>if (!isBuy1 &amp;&amp; !isSell1) continue;</code> —— 一买一卖之外的二买二卖三买三卖<b>直接跳过整段</b>。所以 661 的确认档、669 的量能、697 的 t20 那三块，全只在「日线 + 一卖」上有值。实测样本里：一卖 566 点中有字段 305 点，<b>二卖 622 点 + 三卖 82 点，一个字段都没有</b>。此前所有「卖点分层」的结论，其实只覆盖了 27% 的卖点。</p>

<p><b>二、两个纯点前量。</b>这一节只用两个量，都不看任何点后 K 线：</p>
<table>
<tr><th>量</th><th>算法</th><th>读法</th></tr>
<tr><td><b>tb</b></td><td>当根收盘 ÷ 点前 20 根（含当根）最低价 − 1</td><td>卖点离最近的底部有多远，也就是「已经涨了多少」</td></tr>
<tr><td><b>atr20</b></td><td>点前 20 根真实波幅（TrueRange）均值 ÷ 当根收盘</td><td>这只票自己的日均波动有多大</td></tr>
</table>
<p>样本：<b>905 只票 / 1270 个卖点 / 414 票有结果</b>，前缀因果口径（cut = 320…len−22、步长 15 滚动重算，每个 cut 只收末尾 6 根内刚报出的点，按类型 + 笔 + 日期去重），所以每个点都是「当时就能看见」的。</p>

<p><b>三、三档结果。</b>判据用真实分位定（atr20 上四分位 2.50 / 下四分位 3.65，tb 下四分位 7.09）：</p>
<table>
<tr><th>档</th><th>判据</th><th>n</th><th>占比</th><th>10 根内<br>跌 3%</th><th>10 根内<br>跌 5%</th><th>10 根后<br>均值</th></tr>
<tr><td><b>弱</b></td><td>atr≤2.50<br>且 tb≤7.09</td><td>195</td><td>15.4%</td><td><b>47.7%</b></td><td>26.7%</td><td><b>−0.86%</b></td></tr>
<tr><td><b>中</b></td><td>其余</td><td>439</td><td>34.6%</td><td>82.7%</td><td>61.7%</td><td>−0.99%</td></tr>
<tr><td><b>强</b></td><td>atr&gt;3.65</td><td>636</td><td>50.1%</td><td><b>93.7%</b></td><td>84.0%</td><td><b>−5.52%</b></td></tr>
<tr><td>全池基准</td><td>—</td><td>1270</td><td>100%</td><td>82.8%</td><td>67.5%</td><td>−3.24%</td></tr>
</table>
<p>先看清一件事：<b>「跌破 3%」和「跌出空间」不是一回事。</b>中档虽然 82.7% 会在 10 根内摸到 −3% 以下，但 10 根后均值只有 −0.99% —— 那是<b>盘中破位又拉回</b>，方向对、空间不够。真正有实质跌幅的只有「强」这一档（−5.52%）。</p>

<p><b>四、三类卖点同向，这是它最有用的地方。</b></p>
<table>
<tr><th>类型</th><th>弱 n/跌3</th><th>中 n/跌3</th><th>强 n/跌3</th></tr>
<tr><td>一卖</td><td>57 / 42.1%</td><td>219 / 85.8%</td><td>290 / 95.2%</td></tr>
<tr><td>二卖</td><td>111 / 57.7%</td><td>189 / 79.4%</td><td>322 / 93.2%</td></tr>
<tr><td>三卖</td><td>27 / <b>18.5%</b></td><td>31 / 80.6%</td><td>24 / 83.3%</td></tr>
</table>
<p>三卖 + 弱（27 点）只有 <b>18.5%</b> 会跌 3%，10 根后均值 <b>+0.09%</b>（正的）—— 这一类基本不必当卖点看。</p>

<p><b>五、一处必须自白的混杂。</b>如果只看 tb，它「看起来」极漂亮，八桶单调：</p>
<table>
<tr><th>tb</th><th>≤3</th><th>3~5</th><th>5~8</th><th>8~12</th><th>12~17</th><th>17~25</th><th>25~35</th><th>&gt;35</th></tr>
<tr><td>跌 3%</td><td>43.5%</td><td>58.5%</td><td>75.7%</td><td>83.5%</td><td>88.6%</td><td>93.6%</td><td>93.8%</td><td><b>98.0%</b></td></tr>
<tr><td>n</td><td>46</td><td>118</td><td>226</td><td>248</td><td>220</td><td>202</td><td>112</td><td>98</td></tr>
</table>
<p>但同样本按 <b>tb ÷ atr20</b> 归一化再切五分位，是 <b>81.6 / 78.0 / 79.9 / 83.5 / 91.3</b> —— <b>单调性基本消失</b>。原因是<b>低波幅票的 tb 天然就小</b>（20 日区间本来就窄），而低波幅票 10 根内跌 3% 本来就难。按波幅分层后看得更清楚（层内是 tb 三档）：</p>
<table>
<tr><th>波幅层</th><th>tb ≤ 8</th><th>8 &lt; tb ≤ 20</th><th>tb &gt; 20</th></tr>
<tr><td>低（atr20 ≤ 2.50）</td><td>55%（262）</td><td>77%（155）</td><td>样本仅 7 个</td></tr>
<tr><td>中（2.50~3.65）</td><td><b>89%（84）</b></td><td>86%（247）</td><td>93%（92）</td></tr>
<tr><td>高（&gt;3.65）</td><td>91%（44）</td><td>96%（161）</td><td>97%（218）</td></tr>
</table>
<p>中波幅层里 tb ≤ 8 反而 89%、比 8~20 的 86% 还高 —— <b>所以「tb 越小越该卖」是错的，落地必须是二维（波幅 × 位置）</b>。这一条比三档数字本身更值钱：它说明<b>位置和波幅拆开看，单看任何一个都会得到反的结论</b>。</p>

<p><b>六、稳健性。</b>分年：2025 弱 41.5% / 强 88.7%（差 <b>+47.2pp</b>）、2026 弱 54.5% / 强 95.3%（差 <b>+40.7pp</b>）。按票 20 折（每折独立算「强 − 弱」的跌破 3% 差）：<b>20/20 为正</b>，最小 +10.6pp，最大 +94.3pp。三类卖点方向各自一致（见第四节）。</p>

<p><b>七、怎么用。</b></p>
<p>① <b>强档（atr20 &gt; 3.65）照旧执行</b>：次一交易日开盘卖出，不看位置、不等反弹。这类点 93.7% 会跌 3%，10 根后均值 −5.52%，是唯一有实质跌幅的一档。<br>
② <b>弱档（低波幅 + 贴底）不必急</b>：47.7% 根本跌不到 3%，10 根后均值只有 −0.86%。方向仍偏空，但卖在开盘是「用 0.9% 的空间换一次操作」，可以等更明确的结构再动。<br>
③ <b>中档只当方向、别当空间</b>：82.7% 会破 3% 但 10 根后拉回 −0.99%，是「破位即回头」的形态，别为它设目标位。<br>
④ <b>三卖 + 弱基本可以忽略</b>：27 点里只有 18.5% 跌 3%，10 根后均值 +0.09%，是全部组合里唯一正期望的（对卖方而言等于白折腾）。</p>

<p><b>读法（局限）</b>：① 强 / 弱两档的判据是<b>这一批样本的上四分位与下四分位</b>，是分位切点不是理论阈值，样本扩大会小幅移动（704 的教训之一是拿一次性拟合值当常量）。② atr20 用的是<b>点前 20 根</b>，遇上长期停牌或连续一字板会低估，改口径前先看 K 线是否连续。③ 这一节只回答「值不值得急」，<b>不回答「该不该报」</b>：弱档不是假信号，它 47.7% 仍会跌 3%。④ 全部数字来自日线；分钟级没做过同口径拆分，引擎在分钟级不挂这个字段（避免串口径）。</p>
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s26">66.26 等一根确认再卖，等于晚一天认输</a>
<button data-back="more">← 返回更多</button>
</div>
<h4 id="g66s28">66.28 复核：位置分档在样本外还成立吗——顺手多切出一档「极强」</h4>
<p>66.27 的三档判据（atr20 ≤ 2.50 且 tb ≤ 7.09 / atr20 &gt; 3.65）是用<b>本池分位</b>定的，20 折 20/20 也是<b>池内</b>折。分位切点最怕的就是过拟合：换一批票就散。这一节拿一批<b>完全不重叠的新票</b>硬套旧切点，只在确认站得住之后再动阈值。</p>

<p><b>一、样本外池怎么来的。</b>同一采集器、同一前缀因果口径（cut = 320…len−22 滚动重算，每个 cut 只收末尾 6 根内刚报出的点），只把票池换到候选表下标 1400 之后——705 用到的最大下标是 1283，两池<b>零重叠</b>。结果 <b>1155 个点 / 371 票</b>（一卖 547 / 二卖 553 / 三卖 55），日期 2024-12-31 ~ 2026-11-18，与 705 完全同期。</p>

<p><b>二、硬套旧切点，三档还是单调的。</b></p>
<table>
<tr><th>档</th><th>705 池（1270 点）</th><th>706 池（1155 点，样本外）</th><th>合池（2425 点）</th></tr>
<tr><td><b>弱</b> atr≤2.50 且 tb≤7.09</td><td>47.7%（195）</td><td>53.6%（112）</td><td>49.8%（307）</td></tr>
<tr><td><b>中</b> 其余</td><td>82.7%（439）</td><td>82.7%（428）</td><td>82.7%（867）</td></tr>
<tr><td><b>强</b> atr&gt;3.65</td><td>93.7%（636）</td><td>95.0%（615）</td><td>94.3%（1251）</td></tr>
<tr><td>全池</td><td>82.8%</td><td>86.4%</td><td>84.5%</td></tr>
<tr><td>强 − 弱</td><td>+46.0pp</td><td><b>+41.4pp</b></td><td>+44.5pp</td></tr>
</table>
<p>按票 20 折：合池 <b>20/20 为正值</b>（最小 +14.2pp、最大 +66.6pp）；但 706 单独池只有 <b>13/15</b>，最差一折 −5.9pp。这一句必须记住：<b>整体迁移成立，单池折内不是每次都成立。</b></p>

<p><b>三、一次被自己否掉的修法：把波幅改成「相对自己」反而更差。</b>我先猜的是「atr20 绝对值受股价与市场波动影响、跨票不可比」，于是做了 atr_rel = 该点 atr20 ÷ 该票点前 120 根内滚动 atr20 的中位数（1.0 = 与它自己近半年一样）。结果：</p>
<table>
<tr><th>判据</th><th>弱档跌破3</th><th>中档跌破3</th><th>强档跌破3</th><th>强 − 弱</th></tr>
<tr><td>绝对 atr（现用）</td><td>49.8%</td><td>82.7%</td><td>94.3%</td><td>+44.5pp</td></tr>
<tr><td>相对 atr_rel（被否）</td><td>59.3%</td><td>86.7%</td><td><b>87.8%</b></td><td>+28.5pp</td></tr>
</table>
<p>相对化把「<b>本来波动就大的票更容易跌</b>」这条真实信息一起扔掉了：强档从 94.3% 掉到 87.8%。两池的 atr_rel 分布几乎一样（下四分位 0.838 / 0.841），说明真正的差异来自「哪些票」而不是「票内的相对位置」——<b>绝对阈值不是缺陷，是特征。</b></p>

<p><b>四、量能救不了弱档，但能量出空间。</b>在弱档里按 vr20（当根量 ÷ 前 20 根量均）三分：缩量 50.5% / 平量 46.1% / 放量 52.9% —— 没有单调，甚至是 U 形。分池复核方向还相反：705 池缩量 42.4% 优于放量 57.8%，706 池缩量 60.5% 劣于放量 48.6%。<b>所以量能不能当「会不会跌」的筛子。</b>但它在中档与强档里是稳定的「幅度」维度：</p>
<table>
<tr><th>档内</th><th>缩量一半</th><th>放量一半</th><th>差</th></tr>
<tr><td>中档</td><td>79.7%（434）</td><td>85.7%（433）</td><td>+6.0pp</td></tr>
<tr><td>强档</td><td>92.3%（626）</td><td>96.3%（625）</td><td>+4.0pp</td></tr>
</table>
<p>读法：量能告诉你「这一刀砍下去空间有多大」，不告诉你「该不该砍」。</p>

<p><b>五、顺手多切出一档：极强（atr &gt; 5.00）。</b>强档内部其实还有一层，5.00 正好是本池的 <b>上四分位</b>：</p>
<table>
<tr><th>档</th><th>判据</th><th>n</th><th>占比</th><th>跌破3%</th><th>跌破5%</th><th>10 根后均值</th></tr>
<tr><td>弱</td><td>atr≤2.50 且 tb≤7.09</td><td>307</td><td>12.7%</td><td>49.8%</td><td>28.3%</td><td>−0.75%</td></tr>
<tr><td>中</td><td>其余</td><td>867</td><td>35.8%</td><td>82.7%</td><td>61.0%</td><td>−1.13%</td></tr>
<tr><td>强</td><td>3.65 &lt; atr ≤ 5.00</td><td>646</td><td>26.6%</td><td>92.3%</td><td>79.6%</td><td>−3.75%</td></tr>
<tr><td><b>极强</b></td><td>atr &gt; 5.00</td><td>605</td><td>24.9%</td><td><b>96.5%</b></td><td><b>90.2%</b></td><td><b>−7.04%</b></td></tr>
<tr><td>全池基准</td><td>—</td><td>2425</td><td>100%</td><td>84.5%</td><td>69.1%</td><td>−3.25%</td></tr>
</table>
<p>两池各自：705 池 96.2% / −6.84%，706 池 <b>96.9%</b> / −7.22% —— 样本外几乎原样复现。分年 2025 96.6%、2026 96.5%（两年一致）。阈值敏感性是平的：4.50 / 5.00 / 5.50 / 6.00 都是 96.4~96.6%，到 6.50 才降到 95.3%。</p>
<p><b>但极强档的价值不在命中率。</b>它比强档只高 4 个点（96.5% vs 92.3%），真正的差别在<b>空间</b>：10 根后均值 −7.04%（强档 −3.75%，几乎翻倍）。20 折：极强 vs 弱 合池 20/20（最差 +22.5pp）；极强 vs 中 19/20（706 池 20/20）。所以这一档的正确读法是「<b>这一格不必等、也不用挑价位</b>」，不是「它更容易跌」。</p>

<p><b>六、四档怎么用。</b></p>
<p>① <b>极强（atr &gt; 5.00）</b>：次一交易日开盘卖出，不等反弹、不挑价位。96.5% 跌 3%、90.2% 跌 5%、10 根后 −7.04%。<br>
② <b>强（3.65 &lt; atr ≤ 5.00）</b>：同样开盘卖，但别指望大空间（−3.75%）。<br>
③ <b>中</b>：82.7% 会破 3% 却只留 −1.13%，方向对、空间不够，别设目标位。<br>
④ <b>弱</b>：49.8% 根本不跌 3%，10 根后 −0.75%，可以缓一手看结构；但它<b>不是买点</b>。</p>

<p><b>读法（局限）</b>：① 极强档是「强档再切一刀」，不是新因子；它和强档的命中率只差 4 个点，别把它当独立信号。② 706 池 2026 年弱档跌破3 升到 71.4%（原弱档，n=42），加 vr20≤100 后回到 51.7%（n=58）—— <b>弱档的「不必急」在个别年份会失效</b>，这一档只能缓、不能承诺。③ 706 单池 20 折 13/15、最差 −5.9pp，池内不稳定这件事没有解决。④ 切点仍是分位切点，本次只证明「可以迁移」，没证明「不会随样本再动」。⑤ 全部数字来自日线，分钟级不挂该字段。</p>
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s27">66.27 卖点值不值得急卖：二卖三卖也终于有了位置分档</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s29">66.29 你的卖点有 72% 会被引擎自己改写——13 年长历史把「临时点」量出来了</h4>
<p>66.28 做完样本外复核，还剩一个更根本的疑问没碰：<b>这些点本身稳不稳？</b>此前 700 多轮的样本都来自接口单次给的 800 根日线，也就是<b>最近三年</b>。这一节先把数据底座换成 13 年，再回答一个以前没人问过的问题——<b>引擎此刻报出的这个卖点，过几十根之后还会在吗？</b></p>

<p><b>一、换数据底座：从 3 年到 13 年。</b>行情接口单次上限 800 根，但带上日期区间就能往前分段取（<code>param=代码,day,起始日,结束日,800,hfq</code>）。拼 6 段（2015-01~2026-12，每段 ≤ 800 根不会截断），去重后得到<b>约 3228 根日线</b>，跨度 2014-03 ~ 2026-11。同一台机器上，一只票拉 6 段只要 1.4 秒，成本可以忽略，但覆盖的时段从 3 年变成 12.7 年。</p>

<p><b>二、怎么量「改写」。</b>给每个采样点记一个存活标记 <code>alive</code>：拿<b>全量 3228 根</b>再跑一次 analyze，看同一个 <code>类型 + 日期</code> 的卖点还在不在。</p>
<ul>
<li>还在 → 这个点站住了，后续的结构延伸没有推翻它；</li>
<li>不在了 → 它是<b>临时点</b>：后面的笔/中枢延伸把趋势背驰重算掉了，等于引擎自己把自己刚说过的话收回去。</li>
</ul>
<p>采样口径与 66.27 / 66.28 完全一致（前缀因果：cut 从 400 起、步长 40 滚动重算，每个 cut 只收末尾 6 根内刚报出的点，按类型 + 笔 + 日期去重）。共 <b>503 点 / 132 票</b>。</p>

<p><b>三、结果：只有 27.6% 站得住，而两类的兑现完全不是一回事。</b></p>
<table>
<tr><th>类别</th><th>n</th><th>票</th><th>10 根内跌 3%</th><th>10 根内跌 5%</th><th>10 根后均值</th></tr>
<tr><td><b>站住</b>（alive）</td><td>139</td><td>79</td><td class="n">89.9%</td><td>74.1%</td><td><b>−6.02%</b></td></tr>
<tr><td><b>改写</b>（临时点）</td><td>364</td><td>117</td><td>66.5%</td><td>44.5%</td><td><b>+0.55%</b></td></tr>
<tr><td>全池</td><td>503</td><td>132</td><td>73.0%</td><td>52.7%</td><td>−1.26%</td></tr>
</table>
<p>跌 3% 差 <b>23.4pp</b>、跌 5% 差 <b>29.6pp</b>、10 根后差 <b>6.6pp</b>。最刺眼的是最后那个数字：<b>临时点 10 根后平均 +0.55%，几乎不跌、甚至小涨</b>——这类点根本不值得为它动手。</p>

<p><b>四、稳健性：不是某一年的运气。</b>按票 20 折，<b>18/19 折「站住的 > 改写的」</b>，最差一折差 +0.0pp（打平，没有反向）。逐年看 2015~2026 <b>十二个年份一个不例外</b>：</p>
<table>
<tr><th>年份</th><th>n</th><th>存活率</th><th>跌3%（站住 / 改写）</th><th>10 根后（站住 / 改写）</th></tr>
<tr><td>2015</td><td>21</td><td>14.3%</td><td>100.0% / 94.4%</td><td>−16.63% / +0.93%</td></tr>
<tr><td>2016</td><td>42</td><td>21.4%</td><td>77.8% / 69.7%</td><td>−4.10% / +0.69%</td></tr>
<tr><td>2017</td><td>50</td><td>26.0%</td><td>61.5% / 56.8%</td><td>−4.21% / −0.22%</td></tr>
<tr><td>2018</td><td>40</td><td>25.0%</td><td>100.0% / 53.3%</td><td>−3.70% / +2.50%</td></tr>
<tr><td>2019</td><td>34</td><td>14.7%</td><td>80.0% / 48.3%</td><td>−2.75% / +1.71%</td></tr>
<tr><td>2020</td><td>39</td><td>12.8%</td><td>100.0% / 73.5%</td><td>−7.92% / −0.01%</td></tr>
<tr><td>2021</td><td>44</td><td>25.0%</td><td>100.0% / 90.9%</td><td>−6.33% / −1.18%</td></tr>
<tr><td>2022</td><td>39</td><td>28.2%</td><td>100.0% / 75.0%</td><td>−6.45% / +0.01%</td></tr>
<tr><td>2023</td><td>27</td><td>44.4%</td><td>83.3% / 73.3%</td><td>−4.64% / +0.59%</td></tr>
<tr><td>2024</td><td>52</td><td>32.7%</td><td>100.0% / 68.6%</td><td>−6.76% / +1.08%</td></tr>
<tr><td>2025</td><td>51</td><td>27.5%</td><td>71.4% / 67.6%</td><td>−3.95% / −0.65%</td></tr>
<tr><td>2026</td><td>60</td><td>46.7%</td><td>100.0% / 40.6%</td><td>−8.32% / +1.38%</td></tr>
</table>
<p>三类型同向：一卖 站住 89.7% / 79.3% / −6.93% 对 改写 75.0% / 50.6% / +0.45%；二卖 88.2% / 74.5% / −5.93% 对 61.4% / 43.1% / +0.28%；三卖 93.3% / 63.3% / −4.40% 对 48.7% / 23.1% / <b>+2.06%</b>——三卖的临时点是最不该动手的一类。</p>

<p><b>五、它改写了 66.28 的「极强档 −7.04%」。</b>把四档再与存活交叉：</p>
<table>
<tr><th>档</th><th>存活率</th><th>站住：跌 5% / 10 根后</th><th>改写：跌 5% / 10 根后</th></tr>
<tr><td>弱（atr ≤ 2.50 且 tb ≤ 7.09）</td><td>26.9%</td><td>24.0% / −2.62%</td><td>11.8% / −0.57%</td></tr>
<tr><td>中</td><td>23.5%</td><td>73.1% / −5.20%</td><td>39.1% / +0.76%</td></tr>
<tr><td>强（3.65 &lt; atr ≤ 5.00）</td><td>33.6%</td><td>92.5% / −7.33%</td><td>64.6% / +0.03%</td></tr>
<tr><td><b>极强（atr &gt; 5.00）</b></td><td>31.4%</td><td><b>100% / −9.42%</b></td><td>77.1% / <b>+2.27%</b></td></tr>
</table>
<p>同一批极强点，站住的跌 5% <b>100%</b>、10 根后 <b>−9.42%</b>；被改写的跌 5% 只有 77.1%，10 根后<b>反而 +2.27%</b>。66.28 那个 −7.04% 是「72% 临时点混进平均」之后的数字，真实空间比它深 2.4pp。另外注意存活率本身不平均：<b>强档 33.6%、极强档 31.4%，都高于中档 23.5%</b>——波幅大的票，点更容易站住，这也是 66.28 里极强档命中率高的另一半原因（不只是「跌得狠」，是「更不容易被改写」）。</p>

<p><b>六、顺手查清 66.27 那条「周线跑不通」的真相。</b>当初的探针是把 800 根日线聚成 170 根周线再跑，得到 0 个卖点，于是记成「多级别共振未打通」。这一节换了两条路：</p>
<ul>
<li><b>原生周线</b>：<code>param=代码,week,,,480,hfq</code>，返回的键名是 <code>hfqweek</code>（不是 <code>hfqday</code>，此前取数组失败也是这个原因），能拿到 <b>480 根 / 9.4 年</b>；</li>
<li><b>分段拼日线</b>：3228 根日线聚成周线也够。</li>
</ul>
<p>两条路的周线结构都够用了：原生 480 根上是 <b>笔 28~37、段 3~6、中枢 3~5</b>（此前 170 根只有笔 4~14、段 1~3、中枢 1~2），但<b>一卖仍然是 0 个</b>。根因不在数据量，在一卖的定义：它要求<b>趋势背驰</b>，而周线级别的趋势要跨好几年才出现一次。结论要改口径：<b>多级别共振天然稀疏，别把它当筛子用</b>——这条负债到此结清，不再指望「日线一卖 + 周线一卖同时报」。</p>

<p><b>七、怎么用（含具体例子）。</b>存活是<b>事后标签</b>，点在报出的那一刻没人知道它会不会站住，所以它不能当筛选器，只能当两条可执行的做法：</p>
<ul>
<li><b>① 报点后 40 根内回看一次。</b>点还在 → 属于「站住」那一类（10 根后 −6.02%，跌 5% 74.1%）；点不在了 → 临时点（+0.55%），别再按当初的档位读它的空间。</li>
<li><b>② 记录时给点打上档位的存活折扣。</b>卡面的 <code>sell_pos.keep</code> 直接写着这一格的存活率，例如「极强档 31.4% 站得住」——读到 −9.42% 的空间时，心里要清楚它对应的是那 31.4%，不是全部。</li>
</ul>
<p>举个例子：某只票 2024-05-20 报一卖，atr20 5.8（极强档）。当天按口径应当次日开盘卖。40 根后回看：这个点在，属于站住的一类，10 根后均值 −9.42% 可以参考；如果 40 根后点已经消失，它就是临时点，那一档的 <b>+2.27%</b> 才是它的真实结局——不是「极强档失灵」，而是「这一格本来就只有三成点是真的」。</p>

<p><b>读法（局限）</b>：① 存活是事后标签，<b>不是点前因子</b>，本轮也试过用笔幅 / 笔跨根数 / 中枢数 / 段数 / 距中枢上沿 / 距末根距离去做点前代理，<b>没有一条单调</b>（存活率在 12%~36% 之间来回，不随特征递增），所以落地的是「档位存活率 + 回看规则」，不是新判据。② 「全量数据」本身还在演化，今天站住的点明天仍可能被改写，存活只是「活得够久」的代理。③ 503 点 / 132 票只来自一个票池（候选表下标 0 起），跨池存活率可能漂移。④ 全部数字来自日线，分钟级不挂该字段。⑤ 它不构成任何买卖信号，只回答「这个点的可信度有多高」。</p>

<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s28">66.28 复核：位置分档在样本外还成立吗——顺手多切出一档「极强」</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s30">66.30 存活率不是常数——它随「你能看到多少根历史」从 16.6% 升到 32.6%</h4>
<p>66.29 给出的 27.6% 只有<b>一个池子、503 个点</b>。单池数字最大的风险是：换一批票就变。这一节做的第一件事就是去<b>零重叠的第二池</b>上把同一个问题再算一遍，结果 <b>16.2%</b>——比 27.6% 低了 11.4 个百分点。如果到这就下结论「口径不可迁移」，那就错了；真正的原因在第三节：<b>不是池子不同，是采点那一刻能看到的根数不同</b>。</p>

<p><b>一、第二池怎么来的。</b>用 706 那批点（候选表下标 1400 之后，与 707 池零重叠）：<b>1106 个点 / 315 票</b>，一卖 230 / 二卖 204 / 三卖 69 之外还有 706 自己的构成。同口径 alive：对每票拼 6 段 13 年长历史（平均 2662 根），跑一次全量 analyze，看同一个「类型 + 日期」的卖点还在不在。9 票因上市不满 900 根被跳过。</p>

<table>
<tr><th>池</th><th>点 / 票</th><th>采点时的可见根数</th><th>存活率</th><th>站住 10 根后</th><th>改写 10 根后</th></tr>
<tr><td>707 池</td><td>503 / 132</td><td>cut 400 ~ 3228 滚动</td><td>27.6%</td><td>−6.02%</td><td>+0.55%</td></tr>
<tr><td><b>706 池（第二池）</b></td><td><b>1106 / 315</b></td><td>cut 320 ~ 778（800 根窗口）</td><td><b>16.2%</b></td><td><b>−10.07%</b></td><td>−1.94%</td></tr>
</table>

<p>两类兑现的<b>方向完全一致</b>（站住都明显跌得更多），而且第二池的差距更大：<b>8.1pp</b>（707 池 6.6pp）。这说明「站住/改写」这个切分本身是稳的，不稳的是那个<b>总体存活率</b>。</p>

<p><b>二、差 11.4pp 从哪来：按「采点当时的可见根数」分桶。</b>右列是第二池，左列是 707 池，同一把尺子：</p>

<table>
<tr><th>采点时的可见根数</th><th>707 池 n / 存活</th><th>706 池 n / 存活</th></tr>
<tr><td>300 ~ 500 根</td><td>9 / 11.1%</td><td>155 / <b>8.4%</b></td></tr>
<tr><td>500 ~ 700 根</td><td>59 / 20.3%</td><td>664 / <b>16.0%</b></td></tr>
<tr><td>700 ~ 900 根</td><td>34 / 26.5%</td><td>287 / <b>20.9%</b></td></tr>
<tr><td>900 ~ 1200 根</td><td>67 / 26.9%</td><td>—</td></tr>
<tr><td>1200 ~ 1600 根</td><td>70 / 18.6%</td><td>—</td></tr>
<tr><td>1600 ~ 2000 根</td><td>77 / 28.6%</td><td>—</td></tr>
<tr><td>2000 ~ 2600 根</td><td>80 / 33.8%</td><td>—</td></tr>
<tr><td>2600 ~ 3400 根</td><td>107 / <b>34.6%</b></td><td>—</td></tr>
</table>

<p>读法：<b>两池在重叠的三个桶上，每桶只差 2~6 个点</b>（11.1 vs 8.4、20.3 vs 16.0、26.5 vs 20.9），趋势完全同向；而 706 池的点<b>全部落在最低三桶</b>（cut 上限就是 800 根窗口），707 池的点摊到 3228 根。<b>池子一样，窗口不一样，平均下来就差 11.4pp。</b></p>

<p><b>三、合并 1609 点，按窗口长度分三档（这才是能用的表）。</b></p>

<table>
<tr><th>可见根数</th><th>n</th><th>存活率</th><th>站住：跌3% / 跌5% / 10根后</th><th>改写：跌3% / 跌5% / 10根后</th></tr>
<tr><td><b>短（&lt;900 根）</b></td><td><b>1208</b></td><td><b>16.6%</b></td><td>96.5% / 90.0% / <b>−9.67%</b></td><td>83.6% / 66.5% / −1.76%</td></tr>
<tr><td><b>中（900 ~ 1600 根）</b></td><td><b>137</b></td><td><b>22.6%</b></td><td>87.1% / 71.0% / −4.87%</td><td>56.6% / 31.1% / +1.36%</td></tr>
<tr><td><b>长（&gt;=1600 根）</b></td><td><b>264</b></td><td><b>32.6%</b></td><td>93.0% / 75.6% / <b>−6.34%</b></td><td>68.0% / 43.3% / +0.16%</td></tr>
</table>

<p>存活率随可见长度<b>单调上升：16.6% → 22.6% → 32.6%</b>；七桶对存活率的 Pearson r = <b>+0.785</b>。这不是「越长的历史越容易站住」这种玄学，机制很直白：<b>趋势背驰需要一段完整的趋势，窗口短了就更容易把「一段回抽」错认成趋势结束</b>，于是报出一个点；等数据长出来，那段回抽被证明只是趋势中途，点就被重算掉了。</p>

<p><b>四、四档在合并池上重排。</b>切点仍是 706 的（弱 atr&lt;=2.50 且 tb&lt;=7.09 / 中 / 强 atr&gt;3.65 / 极强 atr&gt;5.00）：</p>

<table>
<tr><th>档</th><th>n</th><th>存活率</th><th>站住 10 根后</th><th>改写 10 根后</th><th>站住 − 改写</th></tr>
<tr><td>弱</td><td>202</td><td>16.8%</td><td>−2.71%</td><td>−0.45%</td><td>2.3pp</td></tr>
<tr><td>中</td><td>632</td><td>15.7%</td><td>−5.30%</td><td>−0.27%</td><td>5.0pp</td></tr>
<tr><td>强</td><td>405</td><td>23.5%</td><td>−8.23%</td><td>−1.21%</td><td>7.0pp</td></tr>
<tr><td>极强</td><td>370</td><td><b>24.3%</b></td><td><b>−13.78%</b></td><td>−3.60%</td><td><b>10.2pp</b></td></tr>
<tr><td>全池</td><td>1609</td><td>19.8%</td><td>−8.30%</td><td>−1.24%</td><td>7.1pp</td></tr>
</table>

<p>四档存活率仍然<b>单调</b>（强/极强 &gt; 中/弱），与 66.29「波幅大的票点更容易站住」一致；差别是整体下移了，因为合并池里短窗口的点占多数（1208/1609）。</p>

<p><b>五、一个反直觉的格子：极强 × 短窗口。</b>把四档与窗口长度交叉，短窗口那一列：</p>

<table>
<tr><th>档 × 窗口</th><th>n</th><th>存活率</th><th>站住 10 根后</th><th>改写 10 根后</th></tr>
<tr><td>弱 × 短</td><td>118</td><td>10.2%</td><td>−2.68%</td><td>−0.46%</td></tr>
<tr><td>中 × 短</td><td>445</td><td>12.8%</td><td>−4.97%</td><td>−0.66%</td></tr>
<tr><td>强 × 短</td><td>314</td><td>19.1%</td><td>−8.89%</td><td>−1.57%</td></tr>
<tr><td><b>极强 × 短</b></td><td><b>331</b></td><td>21.8%</td><td><b>−15.20%</b></td><td>−4.14%</td></tr>
<tr><td>极强 × 长</td><td>28</td><td><b>46.4%</b></td><td>−8.37%</td><td>+3.77%</td></tr>
</table>

<p>短窗口的极强点<b>存活率不高（21.8%）、但一旦站住，空间是所有组合里最大的（−15.20%）</b>；长窗口的极强点存活率最高（46.4%），可空间只有 −8.37%。这两行合起来说明一件事：<b>短窗口不是一无是处，它是「赌对的赔率最高、赌错的白干一场」</b>。所以正确的用法不是「别用短窗口」，而是「短窗口的点必做 40 根回看，站住了再给它空间」。</p>

<p><b>六、怎么用（含具体例子）。</b>卡面 <code>sell_pos</code> 现在同时给两个数：<code>keep</code>（这一格在长历史池里的存活率）与 <code>keepByBars</code>（按你手上窗口长度修正后的存活率）。</p>
<ul>
<li><b>① 先看你的窗口属于哪一档。</b>App 默认 800 根 → <b>短档 16.6%</b>；把 K 线长度拉到 1600 根以上 → 长档 32.6%。同一个点的可信度，差一倍。</li>
<li><b>② 短窗口的点，只按「赔率」用它、不按「概率」信它。</b>极强 × 短 有 21.8% 站住，但站住就是 −15.20%。做法：照 66.28 的「次一交易日开盘卖」执行，别加仓、别扛单，报点后 40 根回看确认它站住了，才把这个空间当真。</li>
<li><b>③ 别拿 27.6% 去乘短窗口的点。</b>这是 66.29 里唯一需要修正的读法：27.6% 是「长历史滚动采点」的混合平均，默认 800 根的场景对应 16.6%。</li>
</ul>
<p>举个具体例子：某只票在 App 里只加载 800 根日线，报出一个一卖，atr20 = 5.8（极强档）。按 66.28 应当次一交易日开盘卖。此时它的真实存活率不是 27.6%、也不是 31.4%（707 单池极强档），而是<b>21.8%</b>（极强 × 短合并池）—— 五次里有四次这个点过一阵会消失。但若 40 根后它还在，10 根后的空间参考值是 <b>−15.20%</b>，比长窗口那一格的 −8.37% 深了近一倍。</p>
<p>反过来，同一只票如果你把窗口拉到 2000 根再报一卖，存活率升到 32.6%（长档），此时「站住」的概率是短窗口的两倍，但单点空间反而收窄 —— <b>窗口越长，点越少、越稳、越不肥</b>。</p>

<p><b>读法（局限）</b>：① 三档切点 900 / 1600 根是按样本分布的整数切，不是理论值；1200~1600 桶只有 18.6%，比 900~1200 的 26.9% 低，说明<b>不是严格单调</b>，但 r=+0.785 的趋势成立。② 第二池 9 票因上市不足 900 根被跳过，次新股的实际存活率可能更低。③ 「可见根数」在实盘里不等于「用户划了多长」，App 取多少根还受接口上限影响（单次 800 根，分段可更长）。④ 存活仍是事后标签，不能当点前筛选器；这一节只是把「事后标签怎么读」修准。⑤ 全部数字来自日线，分钟级不挂该字段。</p>
<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s29">66.29 你的卖点有 72% 会被引擎自己改写</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s31">66.31 「报点后 40 根回看」能判点（一致率 91.1%），但不能改卖出时点——等它自证清白要吐掉 6.15 个百分点</h4>
<p>66.29 和 66.30 里反复出现一句话：<b>「报点后 40 根回看，点不在了就是临时点」</b>。但我们一直没验证这条规则本身：它到底准不准？能不能拿它来决定「先别卖，等确认了再说」？这一节把这句话做成一个严格定义、能在实盘当场算出来的判据，然后分别检验这两件事。</p>

<p><b>一、判据定义（前向无泄漏）。</b>给每个卖点算一个 <code>conf40</code>：<b>把 K 线截到「点后第 40 根」（含点当日共 41 根）重算一次 analyze，同一个「类型 + 日期」的卖点还在不在。</b>注意它和 66.29 的 <code>alive</code> 不是一回事：<code>alive</code> 要用 13 年全量数据重算，实盘里永远拿不到；<code>conf40</code> 只用到「点后第 40 根收盘」为止的数据，<b>在那一刻就能算出来</b>，是真正的可用判据。</p>
<p>样本：两池合并 1658 点（706 池 1155 + 707 池 503，零重叠），去掉数据不足 40 根的，得 <b>1525 个可判点 / 476 票</b>，全部跑在 6 段拼接的 13 年日线上。这 1525 点的<b>事后存活基线是 19.5%</b>（298 个站住）。</p>

<p><b>二、它判点准不准：准，而且不用偷看未来。</b></p>
<table>
<tr><th>conf40</th><th>最终站住（alive=1）</th><th>最终被改写（alive=0）</th><th>小计</th></tr>
<tr><td><b>通过（=1，40 根时点还在）</b></td><td><b>285</b></td><td>123</td><td>408（26.8%）</td></tr>
<tr><td><b>撤销（=0，40 根时点已经没了）</b></td><td>13</td><td><b>1104</b></td><td>1117（73.2%）</td></tr>
</table>
<p>三个数：<b>precision 69.9%</b>（40 根时还在的点，最终真站住的比例，基线只有 19.5%，提了 3.6 倍）、<b>recall 95.6%</b>（最终站住的点里，95.6% 在 40 根时就已经还在）、<b>一致率 91.1%</b>。也就是说，<b>只要看 40 根，就能把「这个点会不会被引擎自己收回」判对九成</b>。</p>

<p>但这条判据的<b>质量依赖窗口长度</b>，和 66.30 完全同一个机制：</p>
<table>
<tr><th>可见根数</th><th>n</th><th>conf40 通过率</th><th>通过的点里真站住</th><th>recall</th></tr>
<tr><td><b>短（&lt;900 根）</b></td><td>145</td><td>46.2%</td><td><b>47.8%</b></td><td>97.0%</td></tr>
<tr><td>中（900 ~ 1600 根）</td><td>356</td><td>30.1%</td><td>70.1%</td><td>97.4%</td></tr>
<tr><td><b>长（&gt;=1600 根）</b></td><td>1024</td><td>22.9%</td><td><b>76.1%</b></td><td>94.7%</td></tr>
</table>
<p>短窗口里 conf40 的通过率高达 46.2%，可<b>通过的点只有 47.8% 真站住——几乎就是抛硬币</b>。原因是同一个：历史太短，引擎在 40 根后重算时自己也还在改主意，<b>连引擎的自检都不稳</b>。所以 66.30 那句「短窗口的点只按赔率用、不按概率信」在这里得到第二份证据。</p>

<p><b>三、价格侧的两条硬边界（可以直接当规则用）。</b>把 <code>conf40</code> 与「40 根内的最高涨幅 high40」交叉：</p>
<table>
<tr><th>conf40</th><th>40 根内最高涨幅</th><th>n</th><th>最终存活率</th></tr>
<tr><td>通过 =1</td><td>&lt;= 8%</td><td>229</td><td><b>72.9%</b></td></tr>
<tr><td>通过 =1</td><td>8% ~ 15%</td><td>53</td><td>71.7%</td></tr>
<tr><td>通过 =1</td><td>&gt;= 15%</td><td>72</td><td>61.1%</td></tr>
<tr><td>撤销 =0</td><td>&lt;= 8%</td><td>441</td><td>2.3%</td></tr>
<tr><td>撤销 =0</td><td>8% ~ 15%</td><td>234</td><td>0.9%</td></tr>
<tr><td><b>撤销 =0</b></td><td><b>&gt;= 15%</b></td><td><b>392</b></td><td><b>0.0%（0 个）</b></td></tr>
</table>
<ul>
<li><b>硬边界一（否证点）：</b><b>conf40=0 且 40 根内最高涨幅 ≥15% → 392 个点里，最终站住的 0 个。</b>这不是「很低」，是<b>一个都没有</b>，且跨 13 个年份（2014~2026 逐年都是 0）、两个池（池 A 95 个 / 池 B 297 个）、三档窗口（27 / 115 / 250）、四档位置（弱 58 / 中 131 / 强 106 / 极强 97）<b>全为 0</b>。在这一格上可以直接说：这个点百分之百会被改写。</li>
<li><b>硬边界二（正证点）：</b><b>conf40=1 且 40 根内最高涨幅 ≤5% → 244 个点里 176 个站住 = 72.1%</b>（2015~2026 逐年 38%~95%，除 2020 年 14%（7 个点）外都在 50% 以上）。</li>
<li>单独看 high40 也有单调性：报点后 40 根内最高只涨 ≤5% 的点存活 30.6%，涨过 15% 的只有 10.0%，涨过 25% 的 10.0%、且之后 40 根收盘 <b>−3.56%</b>（反弹过头反而更弱）。</li>
</ul>

<p><b>四、但它不能用来推迟卖出——这是本轮最重要的否证。</b>卖点的收益是「卖得越低越好」。两种做法的卖价差：</p>
<table>
<tr><th>组</th><th>n</th><th>次一交易日开盘卖（o1）</th><th>等 40 根后卖（close40）</th><th>等 40 根的代价</th></tr>
<tr><td>全池</td><td>1525</td><td>−0.64%</td><td>−2.14%</td><td><b>−1.50pp</b></td></tr>
<tr><td><b>conf40 = 1（确认通过）</b></td><td>408</td><td>−0.81%</td><td><b>−6.96%</b></td><td><b>−6.15pp</b></td></tr>
<tr><td>conf40 = 0（确认撤销）</td><td>1117</td><td>−0.58%</td><td>−0.38%</td><td>+0.20pp</td></tr>
</table>
<p>读法很反直觉，但数据就这么摆着：<b>真会站住的点，在报出之后的 40 根里价格就已经跌了 6.96%</b>；而会改写掉的点只跌 −0.38%、40 根内最高还能反弹 +16.95%。<b>「确认」这件事本身就是「看着它跌完 7%」</b>——等它自证清白，等于把这段跌幅原路还回去。所以 66.29 那句「报点后 40 根回看」的正确用法是<b>盖章，不是等待</b>。</p>

<p><b>五、怎么用（含具体例子）。</b></p>
<ul>
<li><b>① 卖出照旧，时点不变。</b>仍然按 66.28：卖点当根次日开盘卖。不要把「等 40 根确认」写进卖出流程，那是 −6.15pp 的负收益动作。</li>
<li><b>② 40 根后用 conf40 给点盖章。</b>在 App 里把 K 线拉回到那个点，看它到今天有没有走过 40 根；走过就重算一次，点还在 = 真点，不在了 = 临时点。这一步只影响「这个点值不值得记进复盘账本」，不影响已经执行的卖单。</li>
<li><b>③ 反过来用更值钱：看到「40 根内涨超 15% 且点已撤销」，直接把这个点判死。</b>392 个样本一个没站住，等于免费拿到一个「假点」过滤器——尤其适合事后回头核对：当时没卖、后来发现它反弹超 15%，那就不是「卖早了」，而是那个点本来就是假的。</li>
<li><b>④ 短窗口别用这条规则。</b>800 根窗口里 conf40 的判别力只有 47.8%，等于硬币。要么把窗口拉到 1600 根以上再用，要么只把它当「参考」不当「判据」。</li>
</ul>
<p>举个具体例子：某票 1000 根日线报出一卖，atr20 = 4.2（强档）。按 66.28，次一交易日开盘卖，卖价相对点当日收盘只有 −0.8%（几乎平价）。如果改成「等 40 根确认再卖」：这 40 根里它跌到了 −6.9%，此时点还在（conf40=1，判点准），但你已经少卖了 6.1 个点 —— <b>判得再准，也补不回这 6.1 个点</b>。</p>
<p>反过来：同一票报点后 40 根里最高涨了 18%、且那个点已经不在引擎结果里了（conf40=0）。按第三节的硬边界一，这个点 392 个同类样本里站住 0 个 —— <b>它不是「卖早了」，它本来就不该被当成卖点</b>。这个反查比「等确认」有用得多。</p>

<p><b>读法（局限）</b>：① conf40 依赖引擎自身在 40 根处的重算结果，等于「用同一个模型的自我一致性」做判据——它能判「这个点会不会被自己收回」，不能判「这个卖点对不对」（那是 66.28 的兑现口径在管）。② 40 根是经验值，来自 707/708 的口径，没有对 20 / 30 / 60 根做扫描；换根数结论可能变。③ 1525 点里 133 点因不足 40 根不可判，集中在 2026 年新点。④ 全部是日线；分钟级不挂该字段。⑤ 硬边界一（392 点全 0）是「在这批样本上」的断言，样本量够但仍是历史归纳，不能保证未来一定不出现反例。</p>
<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s30">66.30 存活率不是常数——随可见历史从 16.6% 升到 32.6%</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s32">66.32 回看根数扫到 6 档：40 是经验值，20 才是拐点——每个卖点从此自带「它会不会被自己收回」的概率</h4>
<p>66.31 把「报点后 40 根回看」做成了可前向计算的判据 <code>conf40</code>，但它留了一句自查：<b>「40 根是经验值，没有对 10 / 20 / 30 / 60 / 80 根做过扫描」</b>。这一节把这句话补掉，并把结论反过来用：既然回看根数能判点，那么<b>「这个点已经活了多少根」本身就该换成概率，直接写在点旁边</b>。判据从「一条规则」变成「一条曲线」。</p>

<p><b>一、样本先扩 3 倍。</b>66.31 用的是两池 1658 点 / 476 票。这一轮把历史上所有采过的池合并去重（704 / 704c / 705 / 706 / 707，按「代码 + 日期 + 类型」去重），得 <b>4841 个卖点 / 985 票</b>，每票拼 6 段共 13 年长历史日线（2014-03 ~ 2026-12，923 ~ 3228 根）。去掉数据不足的，<b>六档齐备的 4223 点 / 917 票</b>，事后存活基线 <b>26.4%</b>。</p>
<p>对每个点跑 <code>N = 10 / 20 / 30 / 40 / 60 / 80</code>：把 K 线截到「点后第 N 根」重算一次 analyze，看同一个「类型 + 日期」的卖点还在不在（<code>confN</code>），最终用 13 年全量重算一次看它站没站住（<code>alive</code>，事后标签）。同时记价格路径：点后 1~N 根的最低 / 最高 / 第 N 根收盘相对点当日收盘的百分比，用来算「等 N 根再卖」的代价。</p>

<p><b>二、主表：判点精度随根数上升，但上升得很快就不升了。</b></p>
<table>
<tr><th>回看根数 N</th><th>通过率</th><th>通过的点里最终站住（precision）</th><th>recall</th><th>一致率</th><th>等 N 根再卖的代价</th></tr>
<tr><td><b>10</b></td><td>27.6%</td><td><b>68.2%</b></td><td>71.4%</td><td>83.7%</td><td><b>−4.74pp</b></td></tr>
<tr><td><b>20</b></td><td>26.0%</td><td><b>75.7%</b></td><td>74.8%</td><td>87.0%</td><td>−6.01pp</td></tr>
<tr><td>30</td><td>26.1%</td><td>78.1%</td><td>77.4%</td><td>88.3%</td><td>−5.78pp</td></tr>
<tr><td>40</td><td>26.2%</td><td>79.3%</td><td>79.0%</td><td>89.0%</td><td>−6.51pp</td></tr>
<tr><td>60</td><td>26.5%</td><td>82.0%</td><td>82.5%</td><td>90.6%</td><td>−7.21pp</td></tr>
<tr><td><b>80</b></td><td>27.1%</td><td><b>84.0%</b></td><td>86.3%</td><td>92.0%</td><td><b>−8.02pp</b></td></tr>
</table>
<p>读法：不设回看（等于「刚报出」）时，一个点最终站住的概率就是基线 <b>26.4%</b>；只要走过 <b>10 根还在，就跳到 68.2%（2.59 倍）</b>；走过 20 根 75.7%；走到 80 根才 84.0%。<b>判别力的大头在头 10 根就兑现了。</b></p>

<p><b>三、拐点在 20 根，不在 40 根。</b>把上面的曲线逐档求边际：</p>
<table>
<tr><th>区间</th><th>precision 增量</th><th>延迟成本增量</th><th>每多等 1 根换到的精度</th></tr>
<tr><td>10 → 20</td><td><b>+7.5pp</b></td><td>−1.27pp</td><td><b>5.92 pp</b></td></tr>
<tr><td>20 → 30</td><td>+2.4pp</td><td>≈0（−5.78 比 −6.01 还高一点）</td><td>10.55 pp（噪声）</td></tr>
<tr><td>30 → 40</td><td><b>+1.2pp</b></td><td>−0.73pp</td><td>1.65 pp</td></tr>
<tr><td>40 → 60</td><td>+2.7pp</td><td>−0.70pp</td><td>3.85 pp</td></tr>
<tr><td>60 → 80</td><td>+2.0pp</td><td>−0.81pp</td><td>2.41 pp</td></tr>
</table>
<p><b>10→20 是整个曲线唯一的一跳（+7.5pp），之后 20 根只换 1.2~2.7pp。</b>40 相对 20 只多 <b>3.6pp</b>，却要多等 20 根 —— 它不配当切点，20 才是。而且这不是某一池的偶然：四个池各自都在 10→20 拿最大增量（<b>704 +3.0 / 705 +9.0 / 706 +12.4 / 707 +8.4</b>），连方向最弱的 707 池也一样。</p>
<p>逐年看也同样单调（N=40 时通过点的站住率）：2016 年 41%、2017 年 57%、2018 年 67%、2021 年 50%、2024 年 74%、2025 年 74%、<b>2026 年 92%</b>。近两年（2025 起，3709 点）整体比全样本更准一档：<b>N=10 74.2% / N=20 81.3% / N=40 84.5% / N=80 88.4%</b>（基线 26.3%）——实盘当下的点，该读这一列，不是全样本那一列。</p>

<p><b>四、类型必须分层：三卖候选硬得多。</b></p>
<table>
<tr><th>类型</th><th>n</th><th>基线</th><th>N=10</th><th>N=20</th><th>N=40</th><th>N=80</th></tr>
<tr><td>一卖候选</td><td>2190</td><td>26.8%</td><td>68.0%</td><td>74.9%</td><td>77.8%</td><td>82.1%</td></tr>
<tr><td>二卖候选</td><td>1737</td><td>25.4%</td><td>66.3%</td><td>74.5%</td><td>78.9%</td><td>84.3%</td></tr>
<tr><td><b>三卖候选</b></td><td>296</td><td>28.7%</td><td><b>82.9%</b></td><td><b>90.3%</b></td><td><b>93.3%</b></td><td><b>96.2%</b></td></tr>
</table>
<p>三卖候选在同根数上比一卖高 <b>12~15 个百分点</b>：它要求「跌破中枢后反抽不重回」，条件比趋势背驰硬，报出来就不容易被后续结构改写。所以引擎里给三卖掉单独一张表，不能和一卖、二卖共用。</p>

<p><b>五、但池口径才是最大的干扰项 —— 这张表不能跨池照搬。</b></p>
<table>
<tr><th>池</th><th>n</th><th>票</th><th>基线</th><th>N=10</th><th>N=20</th><th>N=40</th><th>N=80</th></tr>
<tr><td>704 池</td><td>2421</td><td>414</td><td>32.3%</td><td>82.4%</td><td>85.4%</td><td>86.4%</td><td>89.4%</td></tr>
<tr><td>705 池</td><td>369</td><td>126</td><td>18.2%</td><td>63.6%</td><td>72.6%</td><td>79.4%</td><td>89.2%</td></tr>
<tr><td>706 池</td><td>969</td><td>339</td><td>15.9%</td><td>62.9%</td><td>75.3%</td><td>81.6%</td><td>85.1%</td></tr>
<tr><td>707 池</td><td>464</td><td>125</td><td>23.9%</td><td>41.6%</td><td>50.0%</td><td><b>54.2%</b></td><td>60.0%</td></tr>
</table>
<p>同一个 N=40，<b>704 池 86.4%，707 池只有 54.2%</b>——差 32 个百分点。这跟 66.30 的结论是一条线：<b>存活率是「采点口径 + 可见历史」的属性，不是市场的常数</b>。所以卡面上每个概率都必须带「同口径」字样，并且只用本池基线做分母；读者拿它做跨票比较时要知道这不是绝对概率。</p>

<p><b>六、否决侧前移到 10 根：早 30 根就能判死一个假点。</b></p>
<table>
<tr><th>N</th><th>「点已撤销 且 回看窗内最高涨幅≥15%」</th><th>其中最终站住</th></tr>
<tr><td><b>10</b></td><td><b>216 点</b></td><td><b>1.4%（3 个）</b></td></tr>
<tr><td>20</td><td>539 点</td><td>2.4%</td></tr>
<tr><td>40</td><td>912 点</td><td>2.5%</td></tr>
<tr><td>80</td><td>1288 点</td><td>2.6%</td></tr>
</table>
<p>66.31 的硬边界一（40 根时 392 点存活 0 个）在更短的窗口上同样成立：<b>10 根时就有 216 个点落到「已撤销 + 反弹过 15%」这一格，存活 3 个 = 1.4%</b>。也就是说，<b>不用等 40 根，10 根就能把一个假点判死</b>，覆盖面还正好是「刚报出就反弹」的那批。强侧（点仍在 且 最高涨幅≤5%）N=10 是 1006 点 71.8%、N=40 是 698 点 80.9% —— 越严的筛子越准，但覆盖面越小。</p>

<p><b>七、六档的延迟成本全为负 —— 709 那条否证被扩成一条面。</b></p>
<table>
<tr><th>N</th><th>10</th><th>20</th><th>30</th><th>40</th><th>60</th><th>80</th></tr>
<tr><td>通过的点「等 N 根收盘卖」比「次一交易日开盘卖」</td><td><b>−4.74pp</b></td><td>−6.01pp</td><td>−5.78pp</td><td>−6.51pp</td><td>−7.21pp</td><td>−8.02pp</td></tr>
</table>
<p>66.31 只证了 40 根那一档（−6.15pp）。现在六档全亏，<b>最省的一档（10 根）也要吐 4.74 个百分点</b>，而它换来的只是「从 26.4% 判到 68.2%」这条信息。结论不变而且更硬：<b>回看是盖章器，任何根数都不是执行器。</b></p>

<p><b>八、落地：引擎里多了一个函数和三个字段。</b></p>
<ul>
<li><b><code>aliveProb(k, type)</code></b>：输入「点报出来之后走过多少根」和类型，输出站住概率。分段：<code>k&lt;10 → 26.4</code>，<code>≥10 → 67.2</code>（三卖 82.9），<code>≥20 → 74.7</code>（90.3），<code>≥30 → 77.2</code>（91.0），<code>≥40 → 78.3</code>（93.3），<code>≥60 → 81.0</code>（95.9），<code>≥80 → 83.1</code>（96.2）。</li>
<li><b><code>aliveLabel(k)</code></b>：<code>待定 / 初步确认 / 确认 / 长确认</code>（&lt;10 / 10~39 / 20~39 分界按 20、40 两档）。</li>
<li><b>每个卖点的 <code>sell_pos</code> 上多三个字段</b>：<code>rk</code>（已回看几根）、<code>rp</code>（站住概率）、<code>rlab</code>（档名），外加一句 <code>rtxt</code> 供卡面直接读。</li>
<li><b>思路不新增判据</b>：<code>rk</code> 就是 66.26 的新鲜度（<code>age_bars</code>）反过来读，不改笔、段、中枢、买卖点任何一个既有点位；卖出时点仍按 66.28（次一交易日开盘）。</li>
</ul>

<p><b>九、两个具体算例（怎么读这张表）。</b></p>
<ul>
<li><b>例一（新点）：</b>某票 1200 根日线在 2026-11-20 报出一卖，今天 2026-11-27，只走了 <b>5 根</b>。读法：<code>k=5 &lt; 10</code> → <b>待定，26.4%</b>（基线）。它的意思是「同样口径下，这种刚报出来的点四分之三最后都会被引擎自己收回」。所以<b>它不能当铁信号</b>，卖出照做（66.28），但复盘里不要把它记成「一个成功的一卖」。</li>
<li><b>例二（老点）：</b>同一票的另一个一卖报在 2026-09-10，到 2026-11-27 已走过 <b>52 根</b>。读法：<code>≥40</code> → <b>长确认，78.3%</b>；若它是三卖候选，则是 <b>93.3%</b>。这才是可以放心写进复盘账本、拿来统计胜率的点。</li>
<li><b>例三（否决）：</b>某票一卖报出后 12 根内反弹了 18%，且这个点已经不在今天的引擎结果里。读法：落在「已撤销 + 反弹≥15%」格，<b>216 个同类样本只活下来 3 个</b>。结论：这不是「我当时卖早了」，而是<b>那个点本来就是临时点</b>。</li>
</ul>

<p><b>读法（局限）</b>：① 全部概率都是「这个点会不会被<b>同一个引擎</b>在拿到更长数据后收回」，不是「这个卖点会不会赚钱」——后者归 66.28 的兑现口径。② 概率随池口径漂移极大（704 池 86.4% vs 707 池 54.2%），所以它是<b>同口径参照</b>，不是绝对概率，跨票比较要谨慎。③ 40 根以上仍是稀疏区：60 / 80 档的样本里混着「点报得很早、后来根本没被碰」的老点，越高档越接近「它已经安全了」这种同义反复，边际信息递减。④ 一条前置假设被实测过：点掉出结果后还会回来的只有 <b>4.6%</b>（196 / 4223），95.4% 一旦丢掉就不再回来——所以「现在还在 = 活到今天」这个读法成立但不绝对。⑤ 全部是日线，分钟级不挂该字段；<code>k</code> 依赖 App 实际加载的根数，同一票取 800 根和取 2000 根时 <code>rk</code> 相同（<code>rk</code> 是「点距最新一根」），但 <code>alive</code> 口径会变（见 66.30）。</p>
<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s31">66.31 40 根回看能判点，但不能推迟卖出</a>
<button data-back="more">← 返回更多</button>
</div>

<h4 id="g66s33">66.33 「过了 10 根还在」的 68.2% 还能再切一刀：点后前 10 根收盘路径，四段 77.0 / 73.9 / 59.8 / 37.2</h4>
<p>66.32 给出了一个拐点：点报出后走过 10 根还在，站住概率就从基线 26.4% 跳到 68.2%。但 68.2% 是一个<b>平均</b>——里面有稳稳站住的，也有"白过了 10 根"的。这一节就用<b>点后前 10 根的收盘路径</b>把它切开，看能不能在同一个决策窗口里再分出高低。</p>

<p><b>一、切法：net10 = 点后第 10 根收盘 / 点当日收盘 − 1。</b>它只用点后 1~10 根的数据，第 10 根收盘那一刻就能算出来，实盘当场可用。<b>样本是 66.32 那批 4223 点 / 917 票里「N=10 仍通过」的 1165 点</b>（这一批整体 68.2%）。四段按 net10 切：跌超6%（&lt;−6%）/ 小跌2~6%（−6%~−2%）/ 基本平（−2%~+2%）/ 反抽&gt;2%（≥+2%）。</p>

<table>
<tr><th>net10 段</th><th>区间</th><th>点数</th><th>最终站住</th><th>相对全样本基线 26.4% 的倍数</th></tr>
<tr><td><b>A 跌超6%</b></td><td>&lt; −6%</td><td>495</td><td><b>77.0%</b></td><td>2.92×</td></tr>
<tr><td>B 小跌2~6%</td><td>−6% ~ −2%</td><td>326</td><td>73.9%</td><td>2.80×</td></tr>
<tr><td>C 基本平</td><td>−2% ~ +2%</td><td>199</td><td><b>59.8%</b></td><td>2.27×</td></tr>
<tr><td><b>D 反抽&gt;2%</b></td><td>≥ +2%</td><td>145</td><td><b>37.2%</b></td><td>1.41×</td></tr>
</table>
<p><b>四段单调，跨度 39.8 个百分点。</b>读法很直白：<b>点报出来之后价格真往下走了，这个点才算数；价格反而翘上去的，这个点八成要被收回。</b>D 段那 145 点即便"过了 10 根还在"，也只有 37.2% 站住——比不设回看的 26.4% 只好 10.8 个百分点，等于这 10 根几乎白等。</p>

<p><b>二、先过拟合检验：按票 50/50 拆成两半，看单调性还在不在。</b></p>
<table>
<tr><th>子集</th><th>点数</th><th>整体</th><th>A</th><th>B</th><th>C</th><th>D</th></tr>
<tr><td>train（代码末位偶数）</td><td>578</td><td>67.6%</td><td><b>76.8%</b></td><td>76.0%</td><td>60.2%</td><td><b>29.9%</b></td></tr>
<tr><td>test（代码末位奇数）</td><td>587</td><td>68.8%</td><td><b>77.1%</b></td><td>71.6%</td><td>59.4%</td><td><b>45.6%</b></td></tr>
<tr><td>近两年（点日期 ≥2025-01-01）</td><td>903</td><td>74.2%</td><td><b>83.1%</b></td><td>77.9%</td><td>64.1%</td><td><b>46.7%</b></td></tr>
</table>
<p>两半各自都单调，A 段在两半都是 77% 上下、C 段都在 60% 上下——<b>不是一小撮票撑起来的</b>。唯一的松动在 D 段：train 29.9% / test 45.6%，方向一致但幅度波动大（145 点拆成 77 / 68，样本不够厚）。近两年整体都更准，四段同步上移。</p>

<p><b>三、但它只活在前 10 根：换窗口就衰减。</b></p>
<table>
<tr><th>同一批判据换成</th><th>A</th><th>B</th><th>C</th><th>D</th><th>跨度</th></tr>
<tr><td>rk=10 + net10（本节的表）</td><td><b>77.0%</b></td><td>73.9%</td><td>59.8%</td><td><b>37.2%</b></td><td>39.8pp</td></tr>
<tr><td>rk=20 + net20（1100 点，整体 75.7%）</td><td>78.6%</td><td>77.1%</td><td>72.1%</td><td>69.0%</td><td><b>9.6pp</b></td></tr>
<tr><td>rk=40 时回看同一批四段</td><td>80.2%</td><td>79.5%</td><td>77.6%</td><td><b>66.7%</b></td><td>13.5pp</td></tr>
</table>
<p>结论很清楚：<b>路径里的信息会被"回看根数"吸收。</b>等 20 根，四段的差距只剩 9.6pp（C、D 段都被"多活 10 根"这件事抬上来了）；等 40 根，只有 D 段还剩下否决力（66.7% vs 整体 79.3%，差 12.6pp）。所以这张表<b>只在 10 根这个决策窗口里读</b>，不要拿它解释 40 根以后的点。</p>

<p><b>四、最有价值的一格是否决侧：它能把假点再砍掉四分之一。</b></p>
<table>
<tr><th>规则</th><th>点数</th><th>占通过点</th><th>站住率</th><th>说明</th></tr>
<tr><td>rk≥10（对照，不叠路径）</td><td>1165</td><td>100%</td><td>68.2%</td><td>假点 369 个</td></tr>
<tr><td><b>rk≥10 且 net10 ≥ +2%</b></td><td>145</td><td>12.4%</td><td><b>37.2%</b></td><td>其中假点 91 个 = <b>通过点里 24.6% 的假点</b></td></tr>
<tr><td>rk≥10 且 net10 ≥ +2% 且 hi10 ≥ 12%</td><td>53</td><td>4.5%</td><td><b>26.4%</b></td><td>几乎等于不设回看的基线——这 10 根完全白过</td></tr>
<tr><td>rk≥10 且 net10 &lt; −6%</td><td>495</td><td>42.5%</td><td><b>77.0%</b></td><td>强侧：比通过点整体高 8.8pp</td></tr>
</table>
<p>对照 66.32 那条否决规则（点已撤销 + 回看窗内最高涨幅≥15% → 216 点 1.4%）：那条判的是"<b>点已经不在了</b>"，这条判的是"<b>点还在、但价格反着走</b>"。两条不重叠，可以一起用：前者过滤已撤销的，后者过滤还在但没意义的。</p>

<p><b>五、一条否证：最高涨幅类变量不能当判据。</b></p>
<table>
<tr><th>分档变量</th><th>第 1 档</th><th>2</th><th>3</th><th>4</th><th>5</th><th>6</th><th>7</th><th>单调？</th></tr>
<tr><td>hi10（10 根内最高涨幅）</td><td>74.1%</td><td>72.7%</td><td>56.1%</td><td>50.0%</td><td><b>65.7%</b></td><td>31.7%</td><td>20.0%</td><td><b>否</b>（8~12% 档反常回抬）</td></tr>
<tr><td>hi20（20 根内最高涨幅）</td><td>78.0%</td><td>80.7%</td><td>65.5%</td><td>67.1%</td><td>76.4%</td><td>69.6%</td><td>70.6%</td><td><b>否</b>（来回跳 3 次）</td></tr>
<tr><td>lo10（10 根内最低跌幅）</td><td>78.2%</td><td>72.0%</td><td>68.5%</td><td>61.9%</td><td>52.1%</td><td>—</td><td>—</td><td>是</td></tr>
<tr><td><b>net10（第 10 根收盘）</b></td><td><b>77.0%</b></td><td>73.9%</td><td>59.8%</td><td>37.2%</td><td>—</td><td>—</td><td>—</td><td><b>是</b></td></tr>
</table>
<p>hi10 在 8~12% 档从 50.0% 反常回抬到 65.7%，hi20 来回跳三次——<b>幅度类变量换档就散</b>，和 66.28 的 atr_rel、66.30 的六个点前代理是同一条线。<b>lo10 倒是单调，但它和 net10 高度重叠</b>：在 net10 的 A 段内部，lo10&lt;−8% 是 77%、lo10 在 −8~−3% 是 71%，差 6pp；而 net10 自己在四段之间差 40pp。<b>信息量不叠加，所以只留 net10。</b></p>

<p><b>六、分母不同，两个数字只能并列读。</b><code>rp</code>（66.32 的根数概率）分母是全部 4223 点，基线 26.4%；<code>pp</code>（本节的路径概率）分母是其中"已经过了 10 根还在"的 1165 点，整体 68.2%。<b>两个百分比不能相加、不能平均</b>——把 78.3% 和 77.0% 混着说会让人以为"两个条件各加一次"。正确读法：先看 <code>rk</code> 给了多大概率，再看同一个点的 <code>pb</code> 属于哪一段。</p>

<p><b>七、顺手清掉两笔老欠账。</b></p>
<p>① <b>"60/80 高档是同义反复"这个担忧被量化否掉了。</b>66.32 里担心高档样本混着"点后没几根就到历史末端"的点。实测：不可判（<code>cn=−1</code>）的点本来就被排除，N=60 通过点里剩余可见根数不足 N+5 的有 <b>0 个</b>，N=80 只有 <b>22 个（1.9%，且 alive 全为 100%）</b>——确实是偏置样本，但只占 1.9%，去掉之后 N=80 精度从 84.0% 只降到 83.7%。<b>高档的可信度不是靠同义反复撑起来的。</b></p>
<p>② <b>池口径按基线归一化（lift = precision ÷ 该池基线）后，漂移只被解释掉一部分。</b>N=10 时 704 池 2.55×、707 池 1.74×；N=40 时 704 2.68×、707 2.27×。707 池即便折算自己的基线，仍然明显更弱（N=10 差 0.81 个倍数）——<b>说明池间差异不全由基线高低造成，还有采点口径本身的原因</b>。所以"同口径对照"这句话必须保留。</p>

<p><b>八、落地：引擎里多三个函数、四个字段。</b></p>
<p>① <code>pathBand(net)</code> 返回 A/B/C/D，边界左闭右开（−6 归 B、−2 归 C、+2 归 D）；<code>pathName(net)</code> 给中文段名；<code>pathProb(net)</code> 给 77.0 / 73.9 / 59.8 / 37.2。② 每个卖点的 <code>sell_pos</code> 上多 <code>pn</code>（net10 原值，百分比）、<code>pb</code>（段号）、<code>pbn</code>（段名）、<code>pp</code>（段概率），外加一句可读的 <code>ptxt</code>。③ 不足 10 根的点算不出 net10，四个字段全为 <code>null</code>，<b>不硬填</b>。④ 不改任何既有判据、不改卖出时点：卖出仍按 66.28 的次一交易日开盘。</p>

<p><b>九、两个具体算例。</b></p>
<p>例一（C 段）：某票一卖报在 2026-10-09，点当日收盘 12.40；到今天已走过 13 根，第 10 根（2026-10-23）收盘 12.27。net10 = −1.0% → 落在"基本平"。引擎给：<code>rk=13 / rp=67.2%（初步确认）</code>，<code>pp=59.8%</code>。两条合起来读：<b>这个点过了 10 根还在，但价格基本没往下走，比"过了 10 根"的平均水平（68.2%）还低 8.4 个百分点</b>，复盘里可以记，但不要拿它当强势样本统计胜率。</p>
<p>例二（D 段，否决用）：某票二卖报出后 10 根内收盘反而涨了 3.8%（net10 = +3.8%），点还在。引擎给 <code>pp=37.2%</code>。这 145 个同类点只有 54 个最终站住；如果同时 10 根内最高涨幅还超过 12%，53 个同类点只剩 14 个站住（26.4%）。<b>结论不是"卖早了"，而是"这 10 根等于白等"</b>——按 66.28 该卖就卖，别因为"点还在"就加仓或放宽止损。</p>

<p><b>十、局限（必须一起读）。</b></p>
<p>① 分母是"已经过了 10 根还在"的 1165 点，不是全样本；<code>pp</code> 不能当无条件概率用。② 只在 10 根窗口有效：20 根时四段压到 9.6pp、40 根时只剩 D 段有否决力，<b>不能用它解释更晚的点</b>。③ D 段样本薄（145 点，train 29.9% / test 45.6% 波动大），77.0% 与 37.2% 两头稳、中间段（B、C）最容易被新样本推翻。④ 全是日线，分钟级不挂该字段。⑤ 概率仍然只回答"这个点会不会被同一个引擎在拿到更长数据后收回"，<b>不回答"卖这个点赚不赚钱"</b>——后者归 66.28。</p>
<div class="toc-return">
<a href="#g66toc">↑ 本节目录</a>
<a href="#g66s32">66.32 回看根数扫到 6 档：20 才是拐点</a>
<button data-back="more">← 返回更多</button>
</div>

<h2 id="g66s34">66.34 换一批没见过的票：四段里只有「反抽段差」是真的，A/B 细分是噪声——三段 54.2 / 41.2 / 35.4，路径判据只活到 11 根</h2>

<p>66.33 的四段（77.0 / 73.9 / 59.8 / 37.2）是在<b>同一批 4223 点</b>上做出来的，票级 50/50 只是把同一批票切两半，<b>不算外样</b>。这一节换一批这个结构从没见过的票重跑一遍，同时把 705/710 只做过的「六个粗档」换成<b>逐根扫 rk=10..20</b>。</p>

<p>结论先说：<b>四段里只有「反抽&gt;2% 差」站得住；A/B 的高低在外样上翻过来了，是噪声；三段（跌 / 平 / 涨）方向复现但幅度缩水一半；路径判据只在 10~11 根有效，过了 11 根会反号。</b></p>

<h3>一、样本：666 点 / 89 票，与五池零重叠</h3>

<p>票池从 <code>syms704b.json</code> 4200 只里去掉 704/704c/705/706/707 用过的 985 只，剩下 3215 只里抽。采集规则与 704~706 同源（800 根日线发现、cut 前 5 根内最新卖点、按 pen 去重），另一臂换成 13 年长历史发现（窗口 20 根）做旁证。</p>

<table>
<tr><th>臂</th><th>怎么发现</th><th>点 / 票</th><th>rk=10 通过率</th><th>通过里站住</th><th>全样本基线</th></tr>
<tr><td>A1（主）</td><td>13 年长历史，点后 ≤19 根内发现</td><td><b>666 / 89</b></td><td>82.9%</td><td>49.3%</td><td>41.3%</td></tr>
<tr><td>A2（旁证）</td><td>800 根日线，点后 ≤4 根内发现（同 704~706）</td><td>217 / 86</td><td>19.8%</td><td>79.1%</td><td>16.8%</td></tr>
</table>

<p>两臂的绝对水平差得远（49.3% vs 79.1%），这不是算错，是<b>「点多新」决定的</b>：A2 的点刚报出来（gap≤4），未来完全没走；A1 的点已经走了十几根，能被判的范围更大。这也是为什么后面要换成<b>倍数</b>看。</p>

<h3>二、四段原样套上：A/B 翻转</h3>

<table>
<tr><th>段</th><th>区间</th><th>711 内样（1165 点）</th><th>712 外样（666 点）</th><th>方向</th></tr>
<tr><td>A 跌超6%</td><td>&lt; −6%</td><td><b>77.0%</b>（495）</td><td><b>50.2%</b>（243）</td><td>掉 26.8pp</td></tr>
<tr><td>B 小跌2~6%</td><td>−6% ~ −2%</td><td>73.9%（326）</td><td><b>61.5%</b>（130）</td><td>掉 12.4pp</td></tr>
<tr><td>C 基本平</td><td>−2% ~ +2%</td><td>59.8%（199）</td><td>41.2%（114）</td><td>掉 18.6pp</td></tr>
<tr><td>D 反抽&gt;2%</td><td>≥ +2%</td><td><b>37.2%</b>（145）</td><td><b>35.4%</b>（65）</td><td>基本不变</td></tr>
</table>

<p>读法：<b>711 里 A 只比 B 高 3.1 个百分点</b>（495 点 vs 326 点），这个差本来就撑不住；外样直接翻成 <b>B 比 A 高 11.3 个百分点</b>。两轮方向相反 = A/B 这刀切在噪声上，<b>不能再拿「跌超6% 最稳」去加仓</b>。</p>

<p>但 D 段两头一致（37.2 / 35.4），C 段两次都居中——<b>「反抽段差、平段中性、跌段偏强」这层是真的</b>。</p>

<h3>三、降成三段：外样单调，倍数两臂一致</h3>

<table>
<tr><th>三段</th><th>外样站住率</th><th>点 / 占通过</th><th>外样倍数</th><th>711 倍数</th><th>加权倍数</th></tr>
<tr><td><b>跌超2%</b>（&lt; −2%）</td><td><b>54.2%</b></td><td>373 / 67.6%</td><td>1.100</td><td>1.111</td><td><b>1.11</b></td></tr>
<tr><td>基本平（−2% ~ +2%）</td><td>41.2%</td><td>114 / 20.7%</td><td>0.836</td><td>0.877</td><td><b>0.86</b></td></tr>
<tr><td><b>反抽&gt;2%</b>（≥ +2%）</td><td><b>35.4%</b></td><td>65 / 11.8%</td><td>0.718</td><td>0.545</td><td><b>0.60</b></td></tr>
</table>

<p>三段在外样上严格单调，跨度 18.8pp。关键是<b>倍数（站住率 ÷ 同批通过点站住率）比绝对值好搬</b>：它把两个池子基线差（26.4% vs 41.3%）约掉了，两臂的跌段倍数几乎一样（1.111 / 1.100）。</p>

<p>所以引擎里存的是倍数：<code>pathLift3</code> = <b>1.11 / 0.86 / 0.60</b>，某一刻的路径后验写成 <code>pp = rp(k) × 倍数</code>。</p>

<h3>四、逐根扫 rk=10..20：15 根已拿到大部分</h3>

<table>
<tr><th>rk</th><th>10</th><th>11</th><th>12</th><th>13</th><th>14</th><th>15</th><th>16</th><th>17</th><th>18</th><th>19</th><th>20</th></tr>
<tr><td>通过率</td><td>82.9</td><td>82.3</td><td>80.6</td><td>79.4</td><td>78.4</td><td>77.6</td><td>77.2</td><td>76.7</td><td>76.6</td><td>76.1</td><td>75.7</td></tr>
<tr><td>通过里站住</td><td>49.3</td><td>49.8</td><td>50.8</td><td>51.6</td><td>52.5</td><td><b>53.0</b></td><td>53.5</td><td>53.8</td><td>53.9</td><td>54.2</td><td><b>54.6</b></td></tr>
<tr><td>边际</td><td>—</td><td>+0.5</td><td>+1.0</td><td>+0.8</td><td>+0.9</td><td>+0.5</td><td>+0.5</td><td>+0.3</td><td>+0.1</td><td>+0.3</td><td>+0.3</td></tr>
</table>

<p><b>10→15 拿 +3.7pp，15→20 只拿 +1.6pp</b>；而且边际在 16 根之后掉到 +0.1~+0.3。66.32 说「20 才是拐点」偏乐观，<b>15 根已经拿到大部分</b>。配 66.31 的延迟成本（等 10 根就 −4.74pp），多等 5 根换 3.7pp 精度<b>仍是负期望</b>——这条曲线只用来判「这个点有多硬」，不用来推迟卖。</p>

<h3>五、窗口只有 10~11 根：12 根起反号</h3>

<table>
<tr><th>rk</th><th>跌段倍数</th><th>平段倍数</th><th>涨段倍数</th></tr>
<tr><td><b>10</b></td><td><b>1.10</b></td><td>0.84</td><td><b>0.72</b></td></tr>
<tr><td>12</td><td>0.99</td><td>0.83</td><td>0.89</td></tr>
<tr><td>15</td><td>0.95</td><td>0.85</td><td><b>1.08</b></td></tr>
<tr><td>20</td><td>0.93</td><td>0.88</td><td><b>1.13</b></td></tr>
</table>

<p>这是本轮最反直觉的一张表：<b>「跌段强、反抽段弱」这个规律在 10 根时成立，过了 11 根就掉头</b>。到 15 根，反抽段倍数升到 1.08——那些「反抽之后还活着」的点，反而成了最强的。所以不能把 10 根的概率贴到 20 根的点上，<code>pp</code> 必须跟着 <code>rk</code> 走。</p>

<p>落地就一句话：<b><code>rk</code> 不在 10~11 时，<code>pp</code> 给 <code>null</code></b>，并写明「路径判据只活到 11 根」。宁可空着，也不给一个会反号的数。</p>

<h3>六、否决格还在，力度减半</h3>

<table>
<tr><th>规则</th><th>711 内样</th><th>712 外样</th></tr>
<tr><td>通过点（rk≥10）</td><td>1165 点，68.2%</td><td>552 点，49.3%</td></tr>
<tr><td><code>net10 ≥ +2%</code></td><td>145 点（12.4%），<b>37.2%</b>（−31.0pp）</td><td>65 点（11.8%），<b>35.4%</b>（−13.9pp）</td></tr>
</table>

<p>「反抽了还活着 = 这 10 根白等」这个方向两轮都成立，但<b>外样只砍 13.9pp，不是 31pp</b>。用法不变（按 66.28 该卖就卖，别因为点还在就加仓），但<b>别把它当强否决算仓位</b>。</p>

<h3>七、两个具体算例</h3>

<p><b>例一（窗口内）</b>：某票一卖报出后走过 <b>11 根</b>，点还在，点当日收盘 10.00、第 10 根收盘 9.42（<code>net10 = −5.8%</code>）→ 跌段。引擎给 <code>rk=11 / rp=67.2</code>、<code>pl=1.11</code>、<code>pp = 67.2 × 1.11 = 74.6%</code>。读法：<b>同口径站住 67.2%，按路径抬到 74.6%</b>，可以当「偏硬」的样本记，但别拿 74.6 去和全样本 26.4% 比。</p>

<p><b>例二（窗口外）</b>：某票二卖报出后走过 <b>23 根</b>，前 10 根收盘反抽 +3.8%（<code>net10 = +3.8%</code>）→ 涨段。引擎给 <code>pl=0.60</code>、<b><code>pp = null</code></b>，<code>ptxt</code> 直接写「已过 23 根：路径判据只活到 11 根…只存档不当判据」。读法：<b>这时候再拿 10 根的反抽去判，是会反号的（15 根时涨段倍数已 1.08）</b>，所以引擎拒绝给数。</p>

<h3>八、落地字段</h3>

<table>
<tr><th>字段</th><th>含义</th></tr>
<tr><td><code>pathBand3(net)</code> / <code>pathName3</code></td><td>三段：DN（&lt;−2%）/ FL（−2%~+2%）/ UP（≥+2%）</td></tr>
<tr><td><code>pathLift3(net)</code></td><td>倍数 1.11 / 0.86 / 0.60（两臂加权）</td></tr>
<tr><td><code>pathWin(k)</code></td><td>0 = 不足 10 根；1 = 10~11 根有效；2 = 已过 11 根失效</td></tr>
<tr><td><code>pathFinal(net, rp, k)</code></td><td><code>pp = rp × 倍数</code>，窗口外返回 <code>null</code></td></tr>
<tr><td><code>sell_pos.pb3 / pbn3 / pl / pwn / pp / pp4 / rp2</code></td><td>三段代码 / 段名 / 倍数 / 窗口状态 / 当前后验 / 66.33 的四段静态值（保留对照）/ 当时的 rp</td></tr>
<tr><td><code>sell_pos.path.prob3 / arm1 / arm2 / rkSweep / decay / validWin / oos</code></td><td>三段倍数、两臂原始数字、逐根扫描表、反号表、有效窗口、外样结论串</td></tr>
</table>

<p>不改任何既有判据、不改卖出时点（仍是 66.28 的次一交易日开盘）。66.33 的 <code>pathBand/pathProb</code> 四段<b>保留不改</b>，只作为对照，卡面已注明「A/B 细分已在外样翻转」。</p>

<h3>九、局限（必须一起读）</h3>

<p>① 外样 89 票 / 666 点，比 711 的 917 票小一个量级；<b>跌段 1.11 这个倍数只能当方向用</b>，别当精确概率。② 两臂绝对水平差得远（49.3% vs 79.1%），说明「点多新」比「路径怎么走」更决定站住率，本节的倍数法就是为了绕开这一点，绕不开的是<b>它仍依赖当批池子的基线</b>。③ A2 臂每格不足 30 点，只作旁证，不能单独下结论。④ 12~20 根的反号结论来自外样 666 点，样本还算厚，但只覆盖日线。⑤ 三段版回答的仍是「这个点会不会被同一个引擎收回」，<b>不回答赚不赚钱</b>（后者归 66.28）。</p>

<h3>十、下一轮该做</h3>

<p>① 把 12~20 根的反号单独扩样确认（现在只有一个 666 点池）；② A2 臂补到 400 点以上，看能否独立复现跌段 1.10；③ <code>back</code>（4.6% 撤销后会回来）仍未接判据，与 <code>pp</code> 的联合否决未测；④ 15 根这个「精度已够、成本还低」的位置要不要进卡面，需要配延迟成本再算一遍。</p>

<div class="toc-return">
<a href="#g66s33">66.33 「过了 10 根还在」的 68.2% 还能再切一刀：点后前 10 根收盘路径，四段 77.0 / 73.9 / 59.8 / 37.2</a>
<button data-back="more">← 返回更多</button>
</div>

<h2 id="g66s35">66.35 给倍数加区间：只有「反抽段更危险」站得住，12 根后两边都不显著</h2>
<p>66.34 把四段降成三段，给了 <b>1.11 / 0.86 / 0.60</b> 三个倍数。这一节不换数字，只回答一个更要紧的问题：<b>这三个倍数到底能不能当结论说出口</b>。做法是把 712 两臂的 1166 个点（<code>rk=10</code> 通过 644 点，基线 53.3%）拿来做 2000 次 bootstrap 重抽，给每个倍数配 95% 区间。</p>
<p>结论先放这里：<b>三个倍数里只有「反抽段更危险」能宣称（0.73，区间 0.53~0.95，上界 &lt; 1）</b>；跌段 1.09 的区间是 <b>0.97~1.21，跨 1</b>，平段 0.86 的区间 <b>0.69~1.03，也跨 1</b> —— 这两格只能说「点估计偏高/偏低」。顺着这个口径逐根看，反抽段倍数 <b>0.89(12 根) → 1.00(13 根)</b>，12 根之后两边都不显著：不是「反着有用」，而是<b>没区分力了</b>。</p>

<h4>一、为什么这轮不改数值：Brier 实测差不出东西</h4>
<table>
<tr><th>方案</th><th>倍数（跌/平/涨）</th><th>Brier</th><th>LogLoss</th></tr>
<tr><td>712 冻结（现行）</td><td>1.11 / 0.86 / 0.60</td><td>0.24469</td><td>0.68258</td></tr>
<tr><td>本轮点估计</td><td>1.09 / 0.86 / 0.73</td><td><b>0.24405</b></td><td>0.68118</td></tr>
<tr><td>按区间收缩 50/50/85%</td><td>1.045 / 0.93 / 0.77</td><td>0.24470</td><td>0.68250</td></tr>
<tr><td>不用路径（全 1.0）</td><td>1.00 / 1.00 / 1.00</td><td><b>0.24894</b></td><td>0.69102</td></tr>
</table>
<p>「收缩 − 冻结」的 Brier 差是 <b>+0.00005</b>，bootstrap 95% 区间 <b>[−0.0034, +0.0035]</b>，跨 0 —— <b>改数字没有任何统计依据</b>。但「路径 vs 不用路径」的差是 <b>0.00425</b>（0.24469 对 0.24894），说明<b>这条判据整体是有用的，只是不能细到三格都当实值念</b>。所以本轮的处理是：<b>数值一个字不动，只把区间和显著性挂出来。</b></p>

<h4>二、区间表（rk=10，644 点，基线 53.3%）</h4>
<table>
<tr><th>段</th><th>倍数（点估计）</th><th>95% 区间</th><th>样本</th><th>能不能宣称</th></tr>
<tr><td>跌超2%（DN）</td><td>1.09×</td><td>0.97 ~ 1.21</td><td>437</td><td><b>不能</b>：跨 1</td></tr>
<tr><td>基本平（FL）</td><td>0.86×</td><td>0.69 ~ 1.03</td><td>135</td><td><b>不能</b>：跨 1</td></tr>
<tr><td>反抽&gt;2%（UP）</td><td>0.73×</td><td>0.53 ~ 0.95</td><td>72</td><td><b>能</b>：上界 &lt; 1</td></tr>
</table>
<p>判读规则一句话：<b>区间下界 &gt; 1 才叫「这段更安全」，区间上界 &lt; 1 才叫「这段更危险」，跨 1 一律当无区分力</b>。按这条线，66.33/66.34 里「跌段更安全」的说法降级成「点估计偏高」，卡面改为同时写点估计与区间。</p>

<h4>三、逐根看：反抽段 12 根 0.89 → 13 根 1.00</h4>
<table>
<tr><th>rk</th><th>10</th><th>11</th><th>12</th><th>13</th><th>14</th><th>15</th><th>16</th><th>17</th><th>18</th><th>19</th><th>20</th></tr>
<tr><td>跌段倍数</td><td>1.09</td><td>1.07</td><td>1.06</td><td>1.04</td><td>1.04</td><td>1.03</td><td>1.02</td><td>1.02</td><td>1.02</td><td>1.02</td><td>1.02</td></tr>
<tr><td>平段倍数</td><td>0.86</td><td>0.87</td><td>0.86</td><td>0.86</td><td>0.86</td><td>0.88</td><td>0.90</td><td>0.90</td><td>0.90</td><td>0.90</td><td>0.90</td></tr>
<tr><td>反抽倍数</td><td><b>0.73</b></td><td>0.80</td><td>0.89</td><td><b>1.00</b></td><td>1.02</td><td>1.06</td><td>1.07</td><td>1.11</td><td>1.11</td><td>1.10</td><td>1.10</td></tr>
</table>
<p>反抽段倍数<b>首次 ≥ 1.00 出现在 rk=13</b>，而且 13 根之后每一格的区间都跨 1。<b>换句话说 712 说的「过了 11 根反号」要改口：12 根之后不是反号有用，而是这条判据已经没有区分力。</b>这正是 <code>pathWin</code> 把 12 根及以后一律判失效的依据。</p>

<h4>四、零延迟候选一：次日开盘缺口（o1）被否证</h4>
<p>这是唯一一个「入场那一刻就知道」的量：点当日收盘 → 次一交易日开盘的涨跌幅。如果它有区分力，就不必等 10 根。1167 点实测：</p>
<table>
<tr><th>o1 区间</th><th>&lt;−3%</th><th>−3~−1.5%</th><th>−1.5~−0.5%</th><th>−0.5~+0.5%</th><th>+0.5~+1.5%</th><th>+1.5~+3%</th></tr>
<tr><td>点数</td><td>69</td><td>134</td><td>297</td><td>559</td><td>86</td><td>21</td></tr>
<tr><td>站住率</td><td>26.1%</td><td>30.6%</td><td>27.6%</td><td>31.8%</td><td>37.2%</td><td>33.3%</td></tr>
<tr><td>倍数</td><td>0.82×</td><td>0.96×</td><td>0.87×</td><td>1.00×</td><td>1.17×</td><td>1.05×</td></tr>
</table>
<p>倍数来回跳（0.82 → 0.96 → 0.87 → 1.00 → 1.17 → 1.05），<b>|z| 最大只有 1.3</b>，没有任何一箱显著。<b>结论：o1 不能当判据，10 根的等待省不掉</b> —— 信息只存在于「点之后的路径」里，不在入场瞬间。</p>

<h4>五、零延迟候选二：按卖点类型三分，被主样本否掉</h4>
<table>
<tr><th>样本</th><th>一卖候选</th><th>二卖候选</th><th>三卖候选</th></tr>
<tr><td>主样本 4223 点（k≥10 通过 1165 点）</td><td>68.0%（587）</td><td>66.3%（502）</td><td><b>82.9%</b>（76）</td></tr>
<tr><td>712 外样（rk=10 通过 644 点）</td><td>43.7%（293）</td><td>55.1%（265）</td><td><b>80.2%</b>（86）</td></tr>
</table>
<p>712 外样里「一卖 43.7% &lt; 二卖 55.1%」看着像新维度，但回到 4223 点的主样本上：<b>一卖 68.0% 对二卖 66.3%，只差 1.7pp</b>。所以<b>一卖/二卖不能拆开</b>，那个差是池子效应。反过来，三卖在主样本 82.9%、外样 80.2%，<b>两批一致</b> —— 这正好是 710 就写进 <code>aliveProb</code> 的三卖档，本轮第一次用外样把它验了一遍，<b>保持不动</b>。</p>

<h4>六、算例（两个，带数）</h4>
<p>① 某卖点 rk=10、rp=67.2%、net10=−4.8%（跌段）：倍数 1.09，区间 [0.97, 1.21] → 后验 <b>73.2%</b>，区间 <b>65.2~81.3%</b>，卡面写「跌段 73.2%（65.2~81.3），区间跨 1，只能说点估计偏高」——不再写「更安全」。</p>
<p>② 同一支票 rk=13、rp=74.7%、net10=+3.2%（反抽段）：<code>pathWin(13)=2</code> → <b>pp 与区间一律 null</b>，卡面写「已过 11 根，反抽段倍数 13 根已回到 1.00，判据失效，不再给数」。</p>

<h4>七、落地字段</h4>
<table>
<tr><th>字段</th><th>含义</th></tr>
<tr><td><code>pathCI(net)</code></td><td>三段倍数 95% 区间：DN [0.97,1.21] / FL [0.69,1.03] / UP [0.53,0.95]</td></tr>
<tr><td><code>pathSig(net)</code></td><td>1 = 区间不跨 1（可宣称）；0 = 跨 1</td></tr>
<tr><td><code>pathFinalCI(net, rp, k)</code></td><td>区间后验 [rp×lo, rp×hi]，只在 10~11 根给，窗口外 null</td></tr>
<tr><td><code>sell_pos.pci / psig</code></td><td>该点的区间上下沿与显著性标记</td></tr>
<tr><td><code>sell_pos.path.ci10 / liftSeq / o1 / type3 / brier / api713</code></td><td>区间表、逐根倍数、o1 否证、类型否证、Brier 对比、接口退化事实</td></tr>
</table>

<h4>八、局限（必须一起读）</h4>
<p>① 1166 点里 437 点落在跌段、135 平、72 反抽，反抽格只有 72 点，区间宽是必然的；要收窄得再过一年样本。 ② bootstrap 假设点之间独立，但同一票的多个点不独立（一票最多 8 点），真实区间<strong>比这里更宽</strong>，所以「不能宣称」的判断只会更保守、不会更激进。 ③ Brier 是在同一批点上比的，样本内，绝对值不能跨轮比较，只能看「冻结 vs 收缩 vs 不用」的差。 ④ 本轮三个否证都是「无区分力」结论，否证不代表反向有用（o1 高箱 1.17 也可能只是噪声）。 ⑤ 接口退化（见下）让第三批长历史外样采不出来，本节所有区间仍基于 712 那两批 1166 点。</p>

<h4>九、本轮的一条工程事实：长历史外样没法再采了</h4>
<p>腾讯 <code>ifzq</code> 的日线接口现在<b>忽略起止日期、一律只返回最后约 800 根</b>；退市/更名票直接返回空数组。实测 8 只新票全是 0 根，而 <code>kcache</code> 里 1606 只票只有 <b>364 只</b>没被前几轮用过。这意味着 704~707 那种「13 年长历史发现 + 截断评估」的外样扩容<b>已经不可再生产</b>，后续只能走「800 根自洽臂」（点密度 1~2 个/票），本节已按这条路线重写了采集脚本。</p>

<h4>十、下一轮该做</h4>
<p>① 800 根自洽臂攒到 400 点以上，重测反抽段 0.73 的区间能否收窄到不跨 1 以下。 ② 把「区间 + 显著性」接进卡面排序（同 pp 时优先显著的段）。 ③ 三卖档的 82.9% 是唯一被外样验证过的类型结论，可试着在它内部再分层（三卖 × 段）。 ④ <code>back</code>（4.6% 撤销后回补）与 pp 的联合否决仍未做。</p>

<div class="toc-return"><a href="#g66s34">66.34 换一批没见过的票：四段降三段，路径判据只活到 11 根</a>
<button data-back="more">← 返回更多</button>
</div>

<h2 id="g66s36">66.36 样本翻到 1450 点：区间收窄了，结论没变——但「显著窗口 11 根」第一次被证实</h2>
<p>66.35 用 1166 个点给出三段区间，只有反抽段站得住。这一节把外样池扩到上限（712 两臂 + 713 的 13 年臂 + 713 的 800 根自洽臂），<b>原始 1476 点、去重 26 条后 1450 点 / 320 票</b>，rk=10 通过 869 点，基线 53.5%，然后问一个问题：<b>区间能不能收窄到让「跌段更安全」也变得可说</b>。</p>
<p>答案是不能，但换来两件更有用的东西：<b>反抽段的区间上界从 0.95 压到 0.88，「更危险」从勉强跨线变成坐实</b>；<b>「显著窗口 = 10~11 根」第一次由区间直接算出，与 712 靠倍数反号猜出来的 <code>validWin = 11</code> 完全吻合</b>。</p>

<h4>一、区间重算（1450 点 / 869 通过点 / 基线 53.5%）</h4>
<table>
<tr><th>段</th><th>点数</th><th>站住率</th><th>倍数</th><th>95% 区间（714）</th><th>95% 区间（713，1166 点）</th><th>判定</th></tr>
<tr><td>跌超2%</td><td>591</td><td>58.5%</td><td>1.09×</td><td><b>0.99 ~ 1.20</b></td><td>0.97 ~ 1.21</td><td>仍跨 1（下界抬到 0.99）</td></tr>
<tr><td>基本平</td><td>174</td><td>46.0%</td><td>0.86×</td><td><b>0.71 ~ 1.01</b></td><td>0.69 ~ 1.03</td><td>仍跨 1</td></tr>
<tr><td>反抽&gt;2%</td><td>104</td><td>37.5%</td><td><b>0.70×</b></td><td><b>0.52 ~ 0.88</b></td><td>0.53 ~ 0.95</td><td><b>上界从 0.95 压到 0.88</b></td></tr>
</table>
<p>跌段点数从 437 涨到 591、区间宽度只从 0.24 收到 0.21，下界还差 0.01 才过 1 —— <b>说明「跌段更安全」这件事本来就不成立，不是样本不够</b>。反抽段相反：点数 72→104，上界一口气压了 7pp，<b>方向是真的，补样本只会让它更明显</b>。</p>

<h4>二、显著窗口：由区间直接算，正好 11 根</h4>
<table>
<tr><th>rk</th><th>通过点</th><th>精度</th><th>反抽段倍数</th><th>反抽段 95% 区间</th><th>是否显著</th></tr>
<tr><td>10</td><td>869</td><td>53.5%</td><td><b>0.70</b></td><td><b>0.52 ~ 0.88</b></td><td><b>是</b></td></tr>
<tr><td>11</td><td>855</td><td>54.5%</td><td>0.76</td><td><b>0.58 ~ 0.95</b></td><td><b>是</b></td></tr>
<tr><td>12</td><td>836</td><td>55.7%</td><td>0.85</td><td>0.66 ~ 1.08</td><td>否（跨 1）</td></tr>
<tr><td>13</td><td>829</td><td>56.3%</td><td>0.92</td><td>0.73 ~ 1.14</td><td>否</td></tr>
<tr><td>15</td><td>814</td><td>57.6%</td><td>0.96</td><td>0.77 ~ 1.18</td><td>否</td></tr>
<tr><td>17</td><td>802</td><td>58.6%</td><td>1.00</td><td>0.81 ~ 1.20</td><td>否</td></tr>
<tr><td>20</td><td>789</td><td>59.6%</td><td>0.99</td><td>0.80 ~ 1.20</td><td>否</td></tr>
</table>
<p>两点必须一起读：① <b>显著窗口就是 10~11 根</b>，第 12 根起区间跨 1 —— 这与 712 用「倍数反号」定出来的 <code>pathWin</code> 上限完全一致，<b>两条独立证据指向同一个窗口</b>，这个参数可以放心用了。② 反抽段倍数回到 1.00 的位置从 13 根推迟到 <b>17 根</b>，但<b>「不显著」的门槛没变</b>：判据失效看的是区间，不是倍数是否等于 1。</p>

<h4>三、两个本来想上线的功能，都被实测否证</h4>
<p><b>① 按区间下界排序。</b>想法是「同 pp 时优先显著的段」。但 <code>pp</code> 与 <code>pp_lo</code> 都是段的单调函数，<b>排序完全一样</b>：</p>
<table>
<tr><th>排序依据</th><th>AUC</th><th>top 10% 精度</th><th>top 20%</th><th>top 30%</th></tr>
<tr><td>点估计 pp</td><td>0.5729</td><td>53.5%</td><td>53.8%</td><td>53.5%</td></tr>
<tr><td>区间下界 pp_lo</td><td>0.5729</td><td>53.5%</td><td>53.8%</td><td>53.5%</td></tr>
<tr><td>基线（全部通过点）</td><td>—</td><td colspan="3">53.5%</td></tr>
</table>
<p>top 10% 精度就等于基线 —— 原因是<b>一段占了 68% 的点（跌段 591 / 869）</b>，段内没有任何可排序的量，排来排去只在三段之间挪。<b>结论：不新增排序功能</b>，卡面继续按 pp 排。</p>
<p><b>② 类型 × 段交叉。</b>池内看着有 28pp 差，回到主样本立刻归零：</p>
<table>
<tr><th>段</th><th>一卖</th><th>二卖</th><th>三卖</th><th>最大 |z|（对二卖）</th></tr>
<tr><td>跌超2%</td><td>32.8%（1441）</td><td>33.2%（976）</td><td>37.4%（155）</td><td>1.03</td></tr>
<tr><td>基本平</td><td><b>21.2%</b>（391）</td><td><b>21.2%</b>（391）</td><td>22.9%（83）</td><td><b>0.00</b></td></tr>
<tr><td>反抽&gt;2%</td><td>8.7%（358）</td><td>9.2%（370）</td><td>13.8%（58）</td><td>1.10</td></tr>
</table>
<p>池内「一卖·平段 28.4%（74）对二卖·平段 56.3%（71）」看着像 28pp 的真差别，<b>主样本 391 对 391 是 21.2% 对 21.2%，z = 0.00</b>。又一次「单批外样看着有、主样本归零」，<b>所以不做 type×band 档</b>。</p>

<h4>四、Brier：数值还是不该动</h4>
<table>
<tr><th>方案</th><th>Brier（869 点）</th><th>对比</th></tr>
<tr><td>712 冻结（1.11 / 0.86 / 0.60）</td><td>0.26622</td><td>—</td></tr>
<tr><td>714 点估计（1.09 / 0.86 / 0.70）</td><td><b>0.26485</b></td><td>差 0.00137，bootstrap 区间 [−0.0004, +0.0030] 跨 0</td></tr>
<tr><td>收缩一半</td><td>0.26538</td><td>居中</td></tr>
<tr><td>不用路径（全 1.0）</td><td>0.27035</td><td>差 0.00387（判据有效）</td></tr>
</table>
<p>点估计略好，但区间跨 0，<b>与 66.35 的结论一致：数值不动，只把区间换成更窄的一版</b>。</p>

<h4>五、落地字段（只加不改旧口径）</h4>
<table>
<tr><th>字段</th><th>内容</th></tr>
<tr><td><code>pathCI</code></td><td>换成 1450 点口径：DN 0.99~1.20 / FL 0.71~1.01 / UP 0.52~0.88</td></tr>
<tr><td><code>ci714</code></td><td>1450 点 / 320 票 / 869 通过 / 基线 53.5 + 三段 [lo,hi,lift,n,y,sig] + 713 的旧值（prev）</td></tr>
<tr><td><code>liftSeq714</code></td><td>11 根逐根倍数，<code>cross: 17</code>，并记 <code>crossPrev: 13</code></td></tr>
<tr><td><code>sigWin</code></td><td>显著窗口 NS [10, 11] 与两格的区间</td></tr>
<tr><td><code>rank</code></td><td>AUC 0.5729 / 0.5729、top10~30 精度、基线 —— 否证记录</td></tr>
<tr><td><code>typeBand</code></td><td>主样本 4223 点三段 × 三类型的完整表 + zMax 1.10 + 池内反例</td></tr>
<tr><td><code>brier2</code></td><td>869 点四方案 + 差值区间</td></tr>
</table>
<p><b>66.35 的 <code>ci10</code> 与 <code>liftSeq.cross = 13</code> 原样保留</b>（历史口径与回归基准），新数字全部落在 714 的新字段里，两套口径可随时对照。</p>

<h4>六、局限</h4>
<p>① 1450 点里 320 票，同票多点不独立，真实区间仍比这里宽。② 713 的 13 年臂只有 19 票、800 根自洽臂 43 票，两臂的「点多新」不同，加权后基线 53.5% 是混合值。③ 跌段下界 0.99 距离 1 只差 0.01，<b>下一批样本可能一轮就跨过去或彻底掉下去，别把这个 0.99 当趋势</b>。④ 显著窗口只在日线验证过，15/5 分钟级别仍无样本。⑤ 池已到接口上限，再扩只能换数据源。</p>

<h4>七、下一轮该做</h4>
<p>① 把「显著窗口 11 根」接进 <code>aliveLabel</code> 的文案（现在只说窗口，不说显著性）。② 跌段下界 0.99 用 800 根自洽臂单独补 300 点，看能否定论。③ 三卖档 82.9% 与三卖·跌段 84.8% 是否同一个效应，需要三卖样本再加 100 点。④ <code>back</code>（撤销后回补）与 pp 的联合否决仍未做。</p>

<div class="toc-return"><a href="#g66s35">66.35 给倍数加区间：只有反抽段站得住，12 根后都不显著</a>
<button data-back="more">← 返回更多</button>
</div>

<h2 id="g66s37">66.37 样本翻到 2699 点：三段区间<em>全部</em>不跨 1，「三卖值多少」也第一次有了数</h2>
<p>66.36 收尾时留了句话：跌段区间下界卡在 0.99，<b>差 0.01 没定论</b>。这一节把它定下来，顺便补上 66.36 自己没查的一个漏洞——<b>同一只票出了好几个点，这些点算不算互相独立的证据</b>。</p>

<p><b>一、样本是从哪变出来的。</b>66.36 说「池已到接口上限」，这话只对联网采集成立。缓存目录里有 1651 只真 13 年长历史（2013 年到 2026 年 12 月 31 日，约 3000 根），和已经用过的 1305 只票取差集，还剩 <b>253 只从没进过任何池</b>，其中 136 只满足「缓存 ≥ 1800 根且末根 ≥ 2026-12-01」，跑出 <b>1249 个新点</b>。加上原有外样池，原始 2948 点、按（票，日期）去重后 <b>2699 点 / 461 票</b>，rk=10 通过 <b>1870 点 / 332 票</b>，基线 53.2%。</p>
<p>采集这一段有两个坑值得记下来，因为下次还会踩：<b>① 后台跑的 node 会被反复回收</b>，加 setsid 也没用，进程存在时间永远只有 30~80 秒，于是写盘用流（createWriteStream）就一路丢数，进度几乎不前进；改成<b>前台分批</b>（每批 36 票、单批 295 秒超时）加逐行 appendFileSync 才稳定推进。<b>② 每点 17 次截断重算太贵</b>（单票 25~55 秒），实际只需要「第 10 根还活不活、第 11 根还活不活、点后前 10 根收盘路径」三个量，压缩成一条快臂后单票约 130 次 analyze，是原来的 1/18。</p>

<p><b>二、三段区间，这一轮全部不跨 1。</b></p>
<table>
<tr><th>段（点后前 10 根收盘）</th><th>714 的区间</th><th>715 的区间（点级 / 票级）</th><th>判定</th></tr>
<tr><td>跌超 2%（1272 点，1.096×）</td><td>0.99 ~ 1.20</td><td><b>1.03 ~ 1.17</b> / 1.07 ~ 1.13</td><td><b>下界过 1，可宣称更安全</b></td></tr>
<tr><td>基本平（378 点，0.860×）</td><td>0.71 ~ 1.01</td><td>0.76 ~ 0.96 / 0.78 ~ 0.95</td><td>不含 1</td></tr>
<tr><td>反抽 &gt;2%（220 点，0.683×）</td><td>0.52 ~ 0.88</td><td><b>0.56 ~ 0.81</b> / 0.57 ~ 0.80</td><td>不含 1，且更窄</td></tr>
</table>
<p>把点数从 1450 翻到 2699，跌段下界就从 0.99 抬到 1.03——<b>说明 714 差的那 0.01 缺的是样本，不是结论不成立</b>。反抽段同步从 104 点涨到 220 点，区间还从 0.36 宽收到 0.25 宽，方向一致。rk=11 复算同样三段全显著（通过 1835 点、精度 54.4%，跌段 1.08 [1.01,1.15]、反抽 0.76 [0.63,0.90]），<b>显著窗口仍然只有 10~11 根</b>，712 定的那个 11 根没有被推翻。</p>

<p><b>三、怕结论是「合并」出来的，就只用新票单算一遍。</b>只用那 136 只全新票（1001 点，基线 52.9%）：跌段 <b>1.098×</b>（681 点，[1.01,1.20]，下界也过 1）、平段 0.861（204 点，[0.72,1.00]）、反抽段 0.668（116 点，[0.50,0.84]）。<b>数字和老池几乎重合</b>，不是靠老样本撑出来的。</p>

<p><b>四、同票多点到底独不独立。</b>一开始担心「一只票出 5 个点，等于 1 只票投了 5 票」。做法是把整票整票地重抽（票级聚类 bootstrap）：跌段点级区间宽 0.196，<b>票级反而只有 0.083</b>。看起来反了，原因很清楚——<b>整票重抽时分子分母一起动，把「票与票之间的基线差异」约掉了</b>，而段效应本来就是票内效应。为了把这一点钉死，又做了<b>票内配对差分</b>（只用同一只票上同时存在两段的点，先算票内差再汇总）：跌−反抽 <b>+19.1pp</b>（110 票，[10.3,27.2]）、跌−平 +10.1pp（144 票，[2.7,17.3]）、平−反抽 +10.6pp（83 票，[0.6,21.4]）——<b>三个差全部显著</b>。结论：段效应成立，而且不依赖跨票比较。</p>

<p><b>五、「三卖」在段里到底值多少钱。</b>这一格以前只有主样本的 82.9% 一个总数（76 点），外样池里从没单独算过。池外 336 点 / 218 票结果如下：</p>
<table>
<tr><th>段</th><th>三卖站住率</th><th>同段非三卖</th><th>z</th><th>倍数</th><th>怎么用</th></tr>
<tr><td>跌超 2%</td><td><b>85.5%</b>（221 点）</td><td>52.6%（1051 点）</td><td>9.02</td><td><b>1.63</b></td><td>真加成，可直接乘</td></tr>
<tr><td>基本平</td><td><b>68.2%</b>（66 点）</td><td>41.0%（312 点）</td><td>4.02</td><td><b>1.66</b></td><td>真加成，可直接乘</td></tr>
<tr><td>反抽 &gt;2%</td><td>42.9%（49 点）</td><td>34.5%（171 点）</td><td>1.07</td><td><b>1.00</b></td><td><b>不给加成</b>：只高 8.4pp，不显著</td></tr>
</table>
<p>九格的票级 95% 区间：跌·非三卖 [47.7,58.2]、跌·三卖 [80.9,90.4]、平·非三卖 [32.1,46.5]、平·三卖 [59.3,81.4]、反抽·非三卖 [25.5,43.2]、反抽·三卖 [29.3,57.3]——<b>最后两格区间大面积重叠，这就是「反抽段不给三卖加成」的直观理由</b>。而绝对值对照主样本（4223 点，基线 68.2%）：三卖跌段 89.8%（49 点）、平段 72.2%（18 点）、反抽 66.7%（9 点），合计 82.9%——<b>绝对水平和这轮几乎一样，不稳的是「倍数」，因为倍数要除以池自己的基线</b>。</p>

<p><b>六、把三个后验写法放在同一批 1870 点上比 Brier，这一轮第一次真正下降。</b></p>
<table>
<tr><th>写法</th><th>Brier（越低越准）</th><th>对比现役</th></tr>
<tr><td>现役：存活档 × 段倍数</td><td>0.26266</td><td>—</td></tr>
<tr><td>池基线 53.2% × 段倍数</td><td>0.24299</td><td>好很多</td></tr>
<tr><td>再乘三卖倍数</td><td>0.23453</td><td>再好一点</td></tr>
<tr><td><b>九格实测率（本轮采用）</b></td><td><b>0.22986</b></td><td><b>票级 bootstrap −0.02814，区间 [−0.03969,−0.01691] 显著更准</b></td></tr>
<tr><td>九格留一票（防过拟合）</td><td>0.23206</td><td>仍然最好</td></tr>
<tr><td>三卖单常数 1.63</td><td>0.23446</td><td>比九格差</td></tr>
</table>
<p>只用 136 只新票验：0.26277 → <b>0.23269</b>（−0.03008）。<b>为什么九格赢：逐层相乘是错的。</b>rp × 段倍数 × 三卖倍数 × 跨池校准 0.7802 在「跌段·三卖」这一格算出 <b>94.9%</b>，实测是 <b>85.5%</b>——相差 9 个多百分点，而这一格恰好是最容易被当成「高确定性」去加重仓的那一格。九格直接把「段」和「是否三卖」放进同一张表量，不再靠两个倍数相乘。顺带查出<b>现役存活档 67.2/82.9 为什么偏高</b>：它们是按主样本基线 68.2% 估的，搬到基线 53.2% 的池上就系统性高估，校准倍率 = 53.21/68.2 = <b>0.7802</b>（这个数不是普适常数，池基线一换就得跟着换）。</p>

<p><b>七、顺手修掉一个 714 根本没发现的可用性缺陷。</b>路径判据（66.34 起）只活在报点后第 10~11 根。可 <code>k</code> 是按「点距今多少根」算的，13 年数据里绝大多数点都是几百根——<b>复验样本 197 个可算卖点，落在窗口内的有 0 个</b>。也就是说 pp、区间、九格后验这三样，在真实界面上几乎永远看不到，很多人以为「没有结论」其实是「窗口早就过了」。改法：<b>k ≥ 12 时不再假装还能预测</b>，换成事实口径——这 10 根已经走完了，给该 net10 段的实测站住率（跌超6% <b>77.0%</b>、跌 2~6% 73.9%、基本平 59.8%、反抽 37.2%，711 四段、同 4223 点主样本），并在文案里写明「回顾口径：不是在预测」。改完 <b>197 个点从 0 个有结论变成 197 个都有结论</b>，两条红线没破：窗口内才给概率、窗口外绝不给概率。</p>

<p><b>八、举个数（口径演示，不是某只票的业绩）。</b>假设一个跌段三卖点：点后前 10 根收盘 −7.2%，落在「跌超 6%」档（段倍数 1.096、三卖 1.63）。放在第 10 根那一天看，九格给 <b>85.5%</b>；同一个点如果前 10 根收盘是 +3.4%，它就属于反抽段，九格只给 <b>42.9%</b>，而且<b>三卖在这里一分钱都不加</b>（42.9% 对 34.5%，z=1.07）。两张卡片的差别不在「是不是三卖」，而在「这 10 根是跌下来的还是抽上去的」——这也是这一轮最实用的一条：<b>先看段，再看三卖</b>。</p>

<p><b>九、局限。</b>① 反抽段·三卖只有 49 点，判定为「不显著」是对的，但要反过来宣称「反抽段三卖没用」还需再补 100 点以上。② 三段区间都是在「点后前 10 根收盘」这一个量上做的条件，盘中路径没进模型。③ 九格率是 rk=10 的快照，k 变了只按存活曲线缩放，是个近似。④ 253 只可用票里还有 112 只没采，补完能到 3000 点以上。</p>

<p><b>十、下一轮。</b>① 把剩下的 112 只票采完，看跌段下界还能不能再往上抬。② 反抽段·三卖补到 150 点确认「零加成」。③ 把九格率接进复盘账本的自动打标（现在只有段倍数进去）。④ <code>veto</code> 规则仍未接进端内账本。</p>

<div class="toc-return"><a href="#g66s36">66.36 样本翻到 1450 点：区间收窄了，显著窗口 11 根被证实</a>
<button data-back="more">← 返回更多</button>
</div>

<h2 id="g66s38">66.38 253 只票采完了：<em>加样本的收益到顶</em>，反抽段三卖第一次给加成</h2>
<p>66.37 收尾留了一句：「剩下 112 只票采完，看跌段下界还能不能再往上抬」。这一节回答它——<b>抬不动了</b>。同时也报一个方向真的变了的格子：<b>反抽段·三卖从 1.00 抬到 1.50</b>。</p>

<p><b>一、样本是怎么采完的。</b>66.37 已经把 kcache 里 1651 只 13 年长历史同用过的票取过差集，剩 253 只候选、采了 141 只。这轮把剩下 112 只按同一条快臂（每点只算「第 10 根活没活、第 11 根活没活、点后前 10 根收盘路径」）<b>前台分 4 批跑完</b>（36 / 40 / 40 / 32 票，每批 188~255 秒、单批 290 秒超时），<b>253 只一只不剩</b>。原始点 3807 个，按（票，日期）去重掉 246 个，池从 2699 点 / 461 票涨到 <b>3561 点 / 558 票</b>，rk=10 通过 <b>2578 点 / 429 票</b>，基线 <b>52.75%</b>。注意基线本身在动（53.2% → 52.75%）：<b>池越大，通过 rk=10 的比例越接近真实分布</b>，这也意味着任何乘在池基线上的倍数都得跟着改。</p>

<p><b>二、三段区间：还是全部不跨 1，但跌段下界一步没走。</b></p>
<table>
<tr><th>段（点后前 10 根收盘）</th><th>714</th><th>715</th><th>716（点级 / 票级）</th><th>这轮变化</th></tr>
<tr><td>跌超 2%（1772 点，1.088×）</td><td>0.99 ~ 1.20</td><td>1.03 ~ 1.17</td><td><b>1.03 ~ 1.15</b> / 1.06 ~ 1.11</td><td><b>下界原地：1.03 → 1.03</b></td></tr>
<tr><td>基本平（516 点，0.889×）</td><td>0.71 ~ 1.01</td><td>0.76 ~ 0.96</td><td>0.80 ~ 0.98 / 0.81 ~ 0.96</td><td>上界回到 1 附近</td></tr>
<tr><td>反抽 &gt;2%（290 点，0.660×）</td><td>0.52 ~ 0.88</td><td>0.56 ~ 0.81</td><td><b>0.55 ~ 0.77</b> / 0.56 ~ 0.76</td><td>上界再压 4pp，最紧的一次</td></tr>
</table>
<p>715 说「点数翻一倍跌段下界就过线，当时缺的是样本不是结论」。这轮点数从 2699 涨到 3561（+32%），<b>下界一动不动</b>，上界反而从 1.17 收到 1.15。<b>两件事同时成立：715 那次抬升是真的，但它是一次性的；再往上加同样的票已经不再收窄区间</b>。这正是「样本收益递减」的样子——所以下一轮不该再去加票。rk=11 复算：通过 2537 点、精度 53.8%，跌段 1.07 [1.02,1.13]、反抽 0.73 [0.62,0.84]，<b>显著窗口仍是 10~11 根</b>，712 定下的 11 根第三次没被推翻。</p>

<p><b>三、怕结论是合并出来的，就只用新票单算。</b>只用这轮新采的 233 票（1709 点，基线 52.4%）：跌段 <b>1.085×</b>（1181 点，[1.01,1.16]）、平段 0.904（342 点，[0.80,1.01]）、反抽 0.636（186 点，[0.51,0.77]）——<b>和老池同一结论</b>。</p>

<p><b>四、最狠的一条独立性检验：每票只留 1 个点。</b>66.37 用票级聚类和票内配对处理过「同票多点」，但还有一种担心：<b>一只票出 37 个点，会不会把区间硬撑窄了</b>（池平均 6.0 点/票，最多 37 点）。做法是设上限重新抽样，每票最多取 1 / 2 / 3 个点，各重抽 200 次：</p>
<table>
<tr><th>每票点数上限</th><th>池大小 / 基线</th><th>跌段</th><th>平段</th><th>反抽段</th></tr>
<tr><td>最多 1 点</td><td>429 点 / 59.82%</td><td><b>1.094</b> [1.052,1.148]</td><td>0.866 [0.737,0.990]</td><td>0.600 [0.417,0.785]</td></tr>
<tr><td>最多 2 点</td><td>749 点 / 57.83%</td><td>1.084 [1.056,1.117]</td><td>0.901 [0.816,0.982]</td><td>0.631 [0.529,0.756]</td></tr>
<tr><td>最多 3 点</td><td>1008 点 / 55.84%</td><td>1.084 [1.057,1.107]</td><td>0.909 [0.845,0.989]</td><td>0.634 [0.530,0.723]</td></tr>
</table>
<p>最狠的 1 点制把样本砍到 429 点、基线抬到 59.82%，<b>三段方向一个没变、区间也都不跨 1</b>。所以「区间不跨 1」不是靠同票多点撑出来的。</p>

<p><b>五、自我纠错：上一轮那条「平 − 反抽」的差，这轮不显著了。</b>票内配对差分（只用同一只票上同时存在两段的点，先算票内差再汇总）这轮：跌−反抽 <b>+18.6pp</b>（152 票，[11.0,26.0]）、跌−平 <b>+9.5pp</b>（205 票，[3.6,15.4]）仍显著；<b>平−反抽 +9.1pp（114 票），区间 [−0.6,19.1] 跨 0</b>——715 那一版是 +10.6pp、[0.6,21.4] 显著。<b>这条差本来就在边界上，多 100 多只票就掉出来了</b>，卡面和本节都不再把它写成结论。</p>

<p><b>六、「三卖」在段里值多少钱：九格整体下移，只有反抽段·三卖抬了。</b>三卖池 459 点 / 296 票：</p>
<table>
<tr><th>段</th><th>三卖站住率</th><th>同段非三卖</th><th>倍数（715 → 716）</th><th>z</th><th>票级 95% 区间</th></tr>
<tr><td>跌超 2%</td><td><b>84.8%</b>（297 点）</td><td>51.9%（1475 点）</td><td>1.63 → <b>1.64</b></td><td>10.49</td><td>[1.49, 1.80]</td></tr>
<tr><td>基本平</td><td><b>70.4%</b>（98 点）</td><td>41.4%（418 点）</td><td>1.66 → <b>1.70</b></td><td>5.18</td><td>[1.40, 2.07]</td></tr>
<tr><td>反抽 &gt;2%</td><td><b>46.9%</b>（64 点）</td><td>31.4%（226 点）</td><td>1.00 → <b>1.50</b></td><td>2.29</td><td>[1.06, 2.09]</td></tr>
</table>
<p>反抽段是这轮<b>唯一方向变了</b>的一格：42.9% → 46.9%，z 从 1.07 到 2.29，<b>点级第一次显著</b>，票级聚类区间 [1.06,2.09] 下界也过了 1。但有三个保留必须写在明处：<b>① 票内配对只有 19 票</b>，+20.9pp、区间 [−3.9,+46.5] 跨 0；<b>② UP_S 的票级区间 [35.1,60.4] 和 UP_N 的 [22.8,36.6] 仍然重叠</b>；③ 这一格只有 64 个点，是九格里最薄的一格。所以口径是「给 1.50 的加成，但标成九格里可信度最低的一格」，不是「反抽段三卖可以做多」。</p>

<p><b>七、九格 + 六种写法比 Brier。</b>九格（rk=10、2578 点）：跌段 非三卖 51.9 [47.0,56.1] / 三卖 84.8 [81.1,89.6]、平段 41.4 [33.0,45.6] / 70.4 [64.4,82.2]、反抽 31.4 [22.8,36.6] / 46.9 [35.1,60.4]。</p>
<table>
<tr><th>写法</th><th>Brier（越低越准）</th><th>票级 bootstrap 相对现役</th></tr>
<tr><td>A 现役：存活档 × 段倍数</td><td>0.24371</td><td>—</td></tr>
<tr><td>B 纯点估计（池基线 × 段倍数）</td><td>0.24356</td><td>几乎相同（无差别）</td></tr>
<tr><td>C 再乘三卖倍数</td><td>0.23332</td><td>−0.01047 显著</td></tr>
<tr><td>D 反抽段三卖仍按 1.00</td><td>0.23356</td><td>−0.01012 显著</td></tr>
<tr><td><b>E 九格实测率（本轮采用）</b></td><td><b>0.22997</b></td><td><b>−0.01374，区间 [−0.01897,−0.00888] 显著更准</b></td></tr>
<tr><td>F 三卖单常数 1.35</td><td>0.23326</td><td>−0.01046 显著</td></tr>
<tr><td>E 的留一票版本（防过拟合）</td><td>0.23158</td><td>仍然最好</td></tr>
</table>
<p>D 和 E 的差别只有 0.0036，<b>说明「反抽段给 1.50」对整体后验的贡献很小</b>——这跟「这一格最薄」是一致的，两个数互相印证。同时算出现役口径的偏差表：跌段·三卖 <b>−10.6pp</b>、平段·三卖 −4.9pp、跌段·非三卖 −6.7pp、平段·非三卖 −4.0pp、反抽段·非三卖 −0.2pp，<b>而反抽段·三卖 +7.6pp 是唯一被低估的一格</b>——把 1.00 改成 1.50 的依据就是这张表，不是拍脑袋。</p>

<p><b>八、校准倍率要改，而且不该乘两次。</b>池基线 52.75 / 主样本 68.2 = <b>0.7735</b>（715 是 0.7802）。但九格率本身就是在 52.75% 的池上实测的，<b>再乘一次校准等于把同一件事做两遍</b>——715 就是这样在「跌段·三卖」上算出 94.9%、而实测是 85.5%。所以 pp5 只走「九格率 × 回看根数曲线」，0.7735 只留作「想把池上的数换算回主样本口径」时的对照。</p>

<p><b>九、举个数（口径演示，不是某只票的业绩）。</b>一个反抽段三卖点：点后前 10 根收盘 +3.4%，落在反抽段。第 10 根那天看，九格给 <b>46.9%</b>（同段非三卖 31.4%），倍数 1.50；同一个点如果前 10 根收盘是 −7.2%，它就是跌段三卖，九格给 <b>84.8%</b>。<b>同一个「三卖」标签，段不同，结论差 38pp</b>——这比「是不是三卖」重要得多。而如果这个点已经走完 40 根（k=40），那它早出了 10~11 根窗口，界面改报<b>回顾口径</b>（这 10 根走完的实测站住率），不再给预测值。</p>

<p><b>十、局限与下一轮。</b>局限：① 反抽段·三卖 64 点、票内配对 19 票，给了加成但标为最弱格，要把它当结论还需再补 100 点以上，而<b>缓存里已经没有票可补了</b>。② 253 只票全部采完，<b>加样本这条路走到头：接口只给 800 根、退市票空、缓存 1651 只已用尽</b>，再要样本只能换数据源。③ 三段与九格都是「点后前 10 根收盘」这一个量上的条件，盘中路径没进模型。④ 九格率是 rk=10 的快照，k 变了只按存活曲线缩放。下一轮方向（不再加票）：① 换问题——把 veto 规则接进端内复盘账本自动打标；② 补 conf40 × keepByBars 二维表与 recheck.lift；③ 复查 cands 几乎不产一卖出这件事；④ 把 15/5 分钟级别落表（现在只有日线）。</p>

<div class="toc-return"><a href="#g66s37">66.37 样本翻到 2699 点：三段区间全部不跨 1，三卖值多少也有了数</a>
<button data-back="more">← 返回更多</button>
</div>










`;
(function () {
  var host = document.getElementById("viewGuide");
  if (host) host.innerHTML = window.__GUIDE_HTML;
})();
