/* Chan-Theory 战法选股引擎  wf.js
   v1.60.279：内置 2 个战法（源自用户提供的《战法1 五步核心战法》《战法2 涨停板回调介入战法》书页）
   数据口径：日线 K 数组 [{date,open,high,low,close,volume}]，volume 单位 = 手。
   实测依据（2026-12-02 600493 凤竹纺织）：腾讯日线 volume 51868 手，同刻成交额 2442.6 万元，
   close(4.74) × volume(51868) × 100 = 2458.5 万元，误差 <1% —— 故成交额 ≈ close × volume × 100。
   缺数据的条件一律 ok:null（"未参与"），不用中性值冒充已判定。 */
var WF = (function () {
  var LIST = [
    {
      key: "w1", name: "五步核心战法", short: "五步",
      src: "战法1 · 五步核心战法",
      desc: "竞价涨停试盘 → 高开 1%~5% → 量比 1~5、成交额 100 万~6000 万、成交手数 3000~50000 → 图形剔除上涨遇阻与多方减缓 → 买入执行",
      steps: [
        { no: 1, name: "集合竞价涨停试盘", book: "9:15—9:20 摸涨停试盘，全部收藏", basis: "竞价" },
        { no: 2, name: "高开 1%~5%", book: "9:25 只保留高开 1%~5%", basis: "日线" },
        { no: 3, name: "机构特征精选", book: "量比 1~5、成交额 100 万~6000 万、手数 3000~50000", basis: "竞价" },
        { no: 4, name: "图形指标细筛", book: "剔除上涨遇阻、多方减缓", basis: "日线" },
        { no: 5, name: "买入执行", book: "开盘或回踩均价买入，次日不强即走", basis: "执行" }
      ]
    },
    {
      key: "w2", name: "涨停板回调介入", short: "涨停回调",
      src: "战法2 · 涨停板回调介入战法",
      desc: "低位横盘≥1 个月 → 无大量套牢盘/跟风盘 → 启动涨停 → 回调到涨幅一半左右（一板回涨停前、二板约 10%、三板约 30%）→ 缩量 → 止跌 K 线 → 放量阳线涨幅≥3% → 买入",
      steps: [
        { no: 1, name: "低位横盘≥1 月+相对低位", book: "涨停前横盘整理、相对低位", basis: "日线" },
        { no: 2, name: "无大量套牢盘", book: "不能有大量套牢盘", basis: "日线量化" },
        { no: 3, name: "无大量跟风盘", book: "不能有大量跟风盘", basis: "日线量化" },
        { no: 4, name: "涨停启动", book: "横盘低位启动涨停", basis: "日线" },
        { no: 5, name: "回调幅度", book: "回调到之前涨幅一半左右", basis: "日线" },
        { no: 6, name: "回调缩量", book: "下跌动能释放完毕", basis: "日线" },
        { no: 7, name: "出现止跌 K 线", book: "止跌 K 线（锤子/十字星/吞没）", basis: "日线" },
        { no: 8, name: "放量阳线≥3%", book: "止跌后放量阳线涨幅≥3% 才介入", basis: "日线" },
        { no: 9, name: "买入执行", book: "放量阳线当日/次日买入，破回调低点止损", basis: "执行" }
      ]
    }
    ,
    {
      key: "w3", name: "天衣无缝战法", short: "天衣无缝",
      src: "战法3 · 天衣无缝战法（书 P07—P08）",
      desc: "启动前底部横盘震荡 → 一字板/T 字板突破震荡区间（一字板需缩量，T 字板不能放巨量=前日 3 倍）→ 次日量不宜过大 → 次日高开 2%~5% → 买入",
      steps: [
        { no: 1, name: "底部横盘震荡", book: "启动前处于底部横盘震荡阶段", basis: "日线" },
        { no: 2, name: "一字/T 字板突破区间", book: "一字板或 T 字板突破震荡区间", basis: "日线" },
        { no: 3, name: "当日量能", book: "一字板成交量需萎缩；T 字板可略放大，不能是前日 3 倍以上巨量", basis: "日线" },
        { no: 4, name: "次日量不宜过大", book: "次日成交量不宜过大（巨量说明筹码不稳、有分歧）", basis: "日线" },
        { no: 5, name: "次日高开 2%~5%", book: "次日开盘高开 2%~5% 最理想", basis: "日线" },
        { no: 6, name: "买入执行", book: "次日高开区间内买入，跌破一字板最低价止损", basis: "执行" }
      ]
    },
    {
      key: "w4", name: "反包上影战法", short: "反包上影",
      src: "战法4 · 反包上影战法（书 P09—P12）",
      desc: "倒锤线（实体短、上影很长、下影没有或很短）→ 次日或随后几日重新拉起吞没上影线 → 均线多头排列 → 出现在底部或刚突破底部区间 → 买入",
      steps: [
        { no: 1, name: "倒锤线", book: "实体较短、上影线很长、下影线没有或很短", basis: "日线" },
        { no: 2, name: "反包上影线", book: "次日或随后几日股价重新拉起，吞没倒锤线的上影线", basis: "日线" },
        { no: 3, name: "均线多头排列", book: "均线呈现多头排列，拉升更容易", basis: "日线" },
        { no: 4, name: "底部/刚突破", book: "出现在底部或股价刚突破底部区间", basis: "日线" },
        { no: 5, name: "买入执行", book: "反包当日或次日买入，跌破倒锤线最低价止损", basis: "执行" }
      ]
    },
    {
      key: "w5", name: "双均线完整操盘体系", short: "双均线",
      src: "战法5 · 双均线完整操盘体系（书 P13）",
      desc: "5 日均线上穿 20 日均线加入自选 → 次日收盘高于金叉当天收盘 → 20 日线向上胜率高（走平一般、向下很低）→ 第三天介入 → 盈利 5%~10% 或跌破 5 日线出局",
      steps: [
        { no: 1, name: "5 日线上穿 20 日线", book: "5 日均线上穿 20 日均线，加入自选", basis: "日线" },
        { no: 2, name: "次日收盘高于金叉日", book: "次日收盘价要高于金叉当天 K 线收盘价", basis: "日线" },
        { no: 3, name: "20 日线方向", book: "20 日线向上胜率较高、走平一般、向下胜率很低", basis: "日线" },
        { no: 4, name: "第三天介入", book: "满足前两条后，选择第三天介入", basis: "执行" },
        { no: 5, name: "出局规则", book: "短线盈利 5%~10% 或股价跌破 5 日均线即出局", basis: "执行" }
      ]
    },
    {
      key: "w6", name: "成交明细识别庄家暗语", short: "盘口暗语",
      src: "战法6 · 成交明细识别庄家暗语（书 P15—P16）",
      desc: "111/222/555/666/777/888/999/168/248/5858/6868/123/456/789/808/158 等暗语表内置为查表；判定需逐笔成交明细，日线判不了，只做教材与人工对照，不产生命中",
      steps: [
        { no: 1, name: "逐笔成交明细", book: "暗语藏在成交明细里，需要逐笔（分时明细）数据", basis: "需 L2/明细" },
        { no: 2, name: "暗语查表", book: "111/222/555/666/777/888/999/168/248/5858/6868/123/456/789/808/158", basis: "查表" },
        { no: 3, name: "位置判读", book: "168 在低位是拉升前兆、在高位是烟幕弹；888 现多为主力出货", basis: "人工" },
        { no: 4, name: "买入执行", book: "需结合分时与位置人工判断，引擎不代判", basis: "执行" }
      ]
    },
    {
      key: "w7", name: "蛟龙出海涨停战法", short: "蛟龙出海",
      src: "战法7 · 蛟龙出海涨停战法（书 P17—P18）",
      desc: "下跌趋势或盘整后期 → 涨停前地量结构 + 实体很小的整理 K 线 → 5/10/30 日均线粘合或金叉后一根大阳穿过 3 条均线 → 收盘站上 3 条均线 → 均线系统上行/即将上行/平走 → 买入",
      steps: [
        { no: 1, name: "盘整后期/下跌后", book: "盘面出现下跌趋势或者处于盘整阶段的后期", basis: "日线" },
        { no: 2, name: "涨停前地量+小实体", book: "涨停前成交量出现地量结构，股价出现实体很小的整理 K 线", basis: "日线" },
        { no: 3, name: "大阳穿过 3 条均线", book: "5/10/30 日均线粘合或金叉，之后一根大阳线向上穿过 3 条均线", basis: "日线" },
        { no: 4, name: "收盘站上 3 条均线", book: "收盘价站于这 3 条均线的上方", basis: "日线" },
        { no: 5, name: "均线系统方向", book: "均线系统上行或即将上行，或者平走", basis: "日线" },
        { no: 6, name: "买入执行", book: "大阳当日/次日买入，跌破大阳线最低价止损", basis: "执行" }
      ]
    },
    {
      key: "w8", name: "一字形态涨停战法", short: "一字涨停",
      src: "战法8 · 一字形态涨停战法（书 P19—P20）",
      desc: "低价区域一字涨停（开=高=低=收、封住涨停）→ 长期下跌后充分蓄势整理 → 处于上涨初期（高位一字要防主力诱多出货）→ 次日不破一字板最低价持有",
      steps: [
        { no: 1, name: "一字涨停", book: "以涨停价开盘且全天封于涨停，收出一字涨停", basis: "日线" },
        { no: 2, name: "低价区域", book: "该战法主要以低价区域一字涨停为主", basis: "日线" },
        { no: 3, name: "前期充分蓄势", book: "经过长期下跌后在低位充分蓄势调整", basis: "日线" },
        { no: 4, name: "非高位", book: "高位出现该形态谨防主力诱多出货", basis: "日线" },
        { no: 5, name: "买入执行", book: "次日不破一字板最低价可持有，破位走", basis: "执行" }
      ]
    },
    {
      key: "w9", name: "飞雁开路战法", short: "飞雁开路",
      src: "战法9 · 飞雁开路战法（书 P21—P22）",
      desc: "涨停大阳线 + 均线多头排列 → 整理期间涨跌幅 ≤±3% → 整理期间成交量明显萎缩 → 再次涨停或大阳（≥5%）突破调整区间且量相对放大 → 买入",
      steps: [
        { no: 1, name: "涨停大阳+均线多头", book: "收出涨停大阳线，均线呈现多头排列", basis: "日线" },
        { no: 2, name: "整理期涨跌幅≤±3%", book: "整理期间 K 线虽有起伏，但收盘涨跌幅不大（±3% 之间）", basis: "日线" },
        { no: 3, name: "整理期缩量", book: "整理期间成交量明显萎缩（量大会增加分歧）", basis: "日线" },
        { no: 4, name: "再次突破放量", book: "再次涨停或大阳线突破调整区间时，成交量相对放大", basis: "日线" },
        { no: 5, name: "买入执行", book: "突破当日买入，跌回整理区间下沿止损", basis: "执行" }
      ]
    },
    {
      key: "w10", name: "竞价涨停选股器", short: "竞价选股",
      src: "战法10 · 竞价涨停选股器（书 P23—P24）",
      desc: "书页口径：9:25—9:30 集合竞价转连续竞价的 5 分钟里，用 i问财 搜「涨幅 3%~5%、量比 5 以上、流通股 10 亿股以下、外盘大于内盘」四条，加自选后按题材与形态优中选优，找出最具涨停基因的股票分仓买入。本战法只认书页 P23—P24 的六步（四条硬条件 + 优中选优 + 分仓）；书页没有的「图形指标细筛」「竞价流水线扩展口径」两条已在 v1.60.353 删除，竞价试盘/高开/机构特征归战法1 的流水线",
      steps: [
        { no: 1, name: "涨幅 3%~5%", book: "涨幅 3%~5%：低于 3% 说明当天多方竞价资金力量较弱，高于 5% 风险收益比不高", basis: "竞价" },
        { no: 2, name: "量比 5 以上", book: "量比在 5 以上：竞价成交量比过去放大 5 倍之多，表明此时有大资金流入", basis: "竞价" },
        { no: 3, name: "流通股 10 亿股以下", book: "流通股 10 亿股以下：盘子太大非常难以拉动，捉妖股不选市值太大的", basis: "竞价" },
        { no: 4, name: "外盘大于内盘", book: "外盘大于内盘：外盘代表主动涨价买入，说明买气旺盛、拉升力量明显", basis: "竞价" },
        { no: 5, name: "题材/形态优中选优", book: "把选出的股票加到自选，根据题材、形态优中选优，找出最具涨停基因的股票", basis: "人工" },
        { no: 6, name: "分仓买入", book: "找出最具涨停基因的股票分仓买入", basis: "执行" }
      ]
    },
    {
      key: "w11", name: "龙回头战法", short: "龙回头",
      src: "战法11 · 龙回头战法（书 P25—P26）",
      desc: "龙头股完成几个超短上涨阶段后高位遇阻回调 → 在重要支撑（前期放量波动位 / 缺口 / 均线附近）获得支撑 → 缩量小阴小阳带下影 → 向上反抽 → 及时止盈，别当新行情",
      steps: [
        { no: 1, name: "龙头股", book: "龙头股完成几个超短期上涨阶段（本引擎按 60 日内 ≥2 个涨停计）", basis: "日线" },
        { no: 2, name: "高位遇阻回调", book: "高位遇阻后回调（回落 15%~40%）", basis: "日线" },
        { no: 3, name: "重要支撑位", book: "前期放量波动位 / 前期缺口附近 / 均线附近", basis: "日线" },
        { no: 4, name: "缩量小阴小阳带下影", book: "均线附近收出缩量小阴或小阳且伴随下影线", basis: "日线" },
        { no: 5, name: "向上反抽", book: "获得支撑后股价再次强势回升（仅反抽，不是新行情）", basis: "日线" },
        { no: 6, name: "买入执行", book: "反抽及时止盈，别对后面走势抱太大期望", basis: "执行" }
      ]
    },
    {
      key: "w12", name: "CCI 月线翻倍战法", short: "CCI 翻倍",
      src: "战法12 · CCI 月线翻倍战法（书 P27—P28）",
      desc: "月线 CCI 自下而上从 -100 穿过 +100 → 上穿后在 0 轴上方有两次筑底 → 第二个底形成时切日线，日线突破 5 日均线介入",
      steps: [
        { no: 1, name: "月线 CCI 穿 +100", book: "选择月线级别，CCI 自下而上从 -100 穿过 +100", basis: "月线" },
        { no: 2, name: "0 轴上两次筑底", book: "上穿 +100 之后，有两次 0 轴以上的筑底", basis: "月线" },
        { no: 3, name: "日线突破 5 日线", book: "第二个底形成时切日线，日线突破 5 日均线为最好介入时机", basis: "日线" },
        { no: 4, name: "买入执行", book: "突破 5 日线介入，跌破再走", basis: "执行" }
      ]
    },
    {
      key: "w13", name: "主力521战法", short: "521",
      src: "战法13 · 主力521战法（书 P29—P30）",
      desc: "5 日均线上穿 21 日均线金叉（金叉当天放量且为倍量、收阳）→ 次日继续收阳且涨幅 >5% → 金叉当天是第一个入场点；第二入场点=回调 5 日均线后放量上涨；卖出：高开放量收巨阴（第一卖出点）或获利 20% 以上（第二卖出点）",
      steps: [
        { no: 1, name: "5/21 金叉", book: "5 日均线上穿 21 日均线形成金叉", basis: "日线" },
        { no: 2, name: "金叉当天倍量阳线", book: "金叉当天成交量放量且为倍量，K 线收阳", basis: "日线" },
        { no: 3, name: "次日收阳 >5%", book: "均线金叉第二天 K 线收阳，阳线幅度大于 5%", basis: "日线" },
        { no: 4, name: "第一入场点", book: "满足条件的金叉（5 日线上穿 21 日线、当天收倍量阳线）", basis: "执行" },
        { no: 5, name: "第二入场点", book: "回调至 5 日均线后放量上涨（加仓点）", basis: "日线" },
        { no: 6, name: "第一卖出点", book: "第一卖出点：高开放量收巨阴", basis: "持仓" },
        { no: 7, name: "第二卖出点", book: "第二卖出点：获利 20% 以上", basis: "持仓" }
      ]
    },
    {
      key: "w14", name: "换手捉妖", short: "换手",
      src: "战法14 · 换手捉妖（书 P31—P42）",
      desc: "换手板本质是资金接力+筹码交换：加速板接力（核心个股连板 >2、前一日放量、连续缩量只观察）／反包加速板（前一日放量分歧冲高回落，次日跳空高开拉板）／日线换手（单日开板放量震荡后次日再板、多日整理换手 ≤10 日最长为佳 ≤20 日后突破）／分时换手（震荡换手、板上换手，需分时数据）",
      steps: [
        { no: 1, name: "形态分支", book: "加速板接力 / 反包加速板 / 单日 K 线换手 / 多日 K 线换手 / 分时换手", basis: "日线" },
        { no: 2, name: "连板高度", book: "市场核心个股，连板数量大于 2", basis: "日线" },
        { no: 3, name: "量能结构", book: "接力原则为前一日放量；连续缩量的个股原则上以观察为主", basis: "日线" },
        { no: 4, name: "换手完成", book: "开板震荡/整理换手后再次涨停，开启新一段上涨", basis: "日线" },
        { no: 5, name: "分时换手（对照）", book: "震荡换手（盘中上下震荡后封板）、板上换手（涨停后反复开板到尾盘封板）", basis: "分时" },
        { no: 6, name: "买入执行", book: "确认换手完成后接力，破板/缩量走弱即走", basis: "执行" }
      ]
    }
    ,
    {
      key: "w15", name: "龙头剖析：把握情绪节奏", short: "情绪龙头",
      src: "战法15 · 龙头剖析：把握情绪节奏（书 P43—P57）",
      desc: "先把市场放进情绪周期九阶段（冰点→低位分歧→分歧转强→加速大阳线→一致高潮→高位分歧→分歧转弱→分歧加速→新冰点）；弱市里挑超跌人气核心（书例浙江建投自 41.44 元跌到 20 元附近），缩量寻底后首次爆量阳线、指数回暖共振，构成第一个试错买点（小仓位），次日加速涨停确认；指数走弱或跌回爆量阳线最低价无条件离场",
      steps: [
        { no: 1, name: "情绪阶段（九阶段）", book: "市场情绪按九阶段轮动：冰点→低位分歧→分歧转强→加速大阳线→看法一致（高潮）→高位分歧→分歧转弱→分歧加速→新的冰点；只在冰点之后、转强与加速段出手", basis: "指数" },
        { no: 2, name: "超跌人气核心", book: "市场极端弱势时最容易走强的是超跌反弹；案例浙江建投自最高 41.44 元跌到 20 元附近（约 -50%）", basis: "日线" },
        { no: 3, name: "缩量寻底", book: "主力拉升前先对股价打压，出现下跌寻底走势，同时伴随成交量缩量", basis: "日线" },
        { no: 4, name: "首次爆量阳线", book: "4 月 28 日该股首次爆量；分时上股价在分时均价线附近强势震荡", basis: "日线" },
        { no: 5, name: "指数共振", book: "4 月 28 日 13:58 指数回到 0 轴上方走出 V 型反转，同一时刻个股封上涨停——指数和情绪的共振", basis: "指数" },
        { no: 6, name: "第一个试错买点", book: "配合指数回暖走势，构成第一个试错买点（小仓位）", basis: "执行" },
        { no: 7, name: "加速确认", book: "4 月 29 日大盘大涨 2.41%、新的上涨周期到来，个股应走出加速涨停才符合预期", basis: "日线" },
        { no: 8, name: "离场", book: "指数再度走弱，或股价跌回爆量阳线的最低价，无条件离场", basis: "执行" }
      ]
    },
    {
      key: "w16", name: "蚂蚁上树（主力吸筹）", short: "蚂蚁上树",
      src: "战法16 · 蚂蚁上树之主力吸筹战法（书 P59—P61）",
      desc: "底部区域：主力先打压、下跌寻底并缩量 → 用 5 根连续小阳线收复失地（至少 5 根，中间不可夹阴线，量要小）→ 之后放量大阳线上攻并突破 10 日均线 → 买点：突破 10 日线后回调第一/第二根阴线轻仓试探，阳克阴可半仓/重仓 → 卖出：10 日线走软或量增升势凝重准备离场，有效跌穿 10 日线无条件离场",
      steps: [
        { no: 1, name: "底部区域", book: "该形态出现在股价的底部区域，暗含股价由弱转强的态势", basis: "日线" },
        { no: 2, name: "主力打压·下跌寻底", book: "在主力拉升之前会对股价先进行打压，出现下跌寻底走势", basis: "日线" },
        { no: 3, name: "打压段缩量", book: "打压、寻底的同时伴随着成交量缩量", basis: "日线" },
        { no: 4, name: "5 根连续小阳线", book: "吸筹完毕后主力用 5 根连续小阳线推高股价，中间不可夹杂阴线", basis: "日线" },
        { no: 5, name: "小阳线量小", book: "5 根小阳线对应的成交量比较小", basis: "日线" },
        { no: 6, name: "收复失地", book: "用 5 根连续小阳线收复打压丢失的失地", basis: "日线" },
        { no: 7, name: "放量大阳上攻", book: "5 根阳线之后会出现放量的大阳线，表示上攻开始", basis: "日线" },
        { no: 8, name: "突破 10 日均线", book: "蚂蚁上树出现当天，放量上攻成功突破 10 日均线", basis: "日线" },
        { no: 9, name: "买入时机", book: "突破 10 日线后密切关注回调的第一根或第二根阴线轻仓试探；形成「阳克阴」（一阳吃掉前几根阴线）可半仓或重仓出击", basis: "执行" },
        { no: 10, name: "卖出时机", book: "10 日均线走软或量增而升势凝重时准备离场；一旦股价有效跌穿 10 日均线必须无条件离场，没来得及走可等反弹", basis: "执行" }
      ]
    }

    ,
    {
      key: "w17", name: "擒龙捉妖战法", short: "擒龙捉妖",
      src: "战法17 · 擒龙捉妖战法（书 P63—P70）",
      desc: "领涨龙头启动价基本都在 10 元以下 → 先找市场热点板块（问财搜近一月涨幅最高的股票，明确资金进攻方向）→ 框定标的范围（涨幅排名前 20 / 股价低于 10 元）→ 以涨停板启动（涨停是多空最准确的攻击信号）→ 以涨停价站上 5 日均线 → 5/10/20 日均线多头排列 → 启动时必须放量",
      steps: [
        { no: 1, name: "启动价 10 元以下", book: "领涨龙头的启动价格基本都在 10 元以下", basis: "日线" },
        { no: 2, name: "热点板块（近一月涨幅最高）", book: "找到市场热点板块：问财搜「近一个月涨幅最高的股票」，明确资金进攻方向，便于精准选板块龙头妖股", basis: "人工" },
        { no: 3, name: "涨停板启动", book: "领涨龙头基本都以涨停板启动；涨停板是多空双方最准确的攻击信号，是所有黑马的摇篮", basis: "日线" },
        { no: 4, name: "以涨停价站上 5 日均线", book: "以涨停价格站上 5 日均线（涨停当天收盘在 5 日线上方，前一日还在 5 日线下方）", basis: "日线" },
        { no: 5, name: "5/10/20 多头排列", book: "5 日、10 日、20 日均线多头排列", basis: "日线" },
        { no: 6, name: "启动时放量", book: "启动时成交量一定要放量", basis: "日线" },
        { no: 7, name: "买入执行", book: "涨停启动且站上 5 日线、多头排列、放量 → 次日回踩 5 日线买，不追高开", basis: "执行" },
        { no: 8, name: "离场", book: "启动失败（跌回启动板开盘价下方）或 5 日线下穿 10 日线即走", basis: "执行" }
      ]
    },
    {
      key: "w18", name: "双指标妖股战法", short: "双指标",
      src: "战法18 · 双指标妖股战法（书 P71—P73）",
      desc: "MACD（指数平滑异同移动平均线）+ KDJ（参数由 9/3/3 改为 60/20/5，过滤无效波动）→ 问财五条件：MACD 大于 0、KDJ 金叉向上、股价在 20 日均线之上、股价小于 6 元、非 ST 非 *ST → 选出后叠加热门题材",
      steps: [
        { no: 1, name: "MACD 大于 0", book: "MACD 大于 0：DIF 在零轴上方，趋势偏多", basis: "日线" },
        { no: 2, name: "KDJ(60,20,5) 金叉向上", book: "KDJ 参数由 9、3、3 改为 60、20、5（可过滤掉一些无效波动），金叉向上", basis: "日线" },
        { no: 3, name: "股价在 20 日均线之上", book: "股价在 20 日均线之上", basis: "日线" },
        { no: 4, name: "股价小于 6 元", book: "股价小于 6 元", basis: "日线" },
        { no: 5, name: "非 ST / 非 *ST", book: "非 ST；非 *ST", basis: "日线" },
        { no: 6, name: "叠加热门题材", book: "选出股票之后，叠加近期的热门题材，成功率会更高", basis: "人工" },
        { no: 7, name: "买入执行", book: "五条件同时满足后买入，跌破 20 日线或 KDJ 死叉走", basis: "执行" }
      ]
    },
    {
      key: "w19", name: "SAR 抛物线主升浪", short: "SAR 主升",
      src: "战法19 · SAR：抛物线指标的主升浪（书 P75—P76）",
      desc: "SAR 抛物线的红绿圆点即攻守开关：绿圆转红圆（股价从 SAR 下方突破）为主力进场、可建仓；红圆转绿圆（跌破 SAR）为主力离场或洗盘、可暂时离场；上升或下降趋势里红圈/绿圈少于 5 个不构成单一买卖信号，必须配合其他指标",
      steps: [
        { no: 1, name: "参数口径（4,2,2,6）", book: "K 原始参数 4,2,2,20；K 升级参数 4,2,2,6", basis: "日线" },
        { no: 2, name: "圆点颜色（红/绿）", book: "红圆＝SAR 在 K 线下方（多头），绿圆＝SAR 在 K 线上方（空头）", basis: "日线" },
        { no: 3, name: "同色圆点 ≥5 个", book: "趋势中只出现 5 个以下红圈不构成单一买进信号；少于 5 个绿圈也不构成卖出信号", basis: "日线" },
        { no: 4, name: "突破 / 跌破 SAR 曲线", book: "股价从 SAR 下方突破 SAR 为买入信号；从上方跌破 SAR 为卖出信号", basis: "日线" },
        { no: 5, name: "建仓执行", book: "绿圆转红圆且红圈成立 → 可尝试建仓", basis: "执行" },
        { no: 6, name: "离场执行", book: "红圆转绿圆 → 主力离场或洗盘，可暂时离场（不会被套，也不会错过大趋势）", basis: "执行" }
      ]
    },
    {
      key: "w20", name: "可转债三步成妖", short: "可转债",
      src: "战法20 · 可转债三步成妖战法（书 P77—P79）",
      desc: "三个条件同时满足才是妖债：① 剩余规模 5 亿以内（规模小好拉）② 剩余年限大于 5.5 年（发行时间短，持股 5% 以上股东 6 个月内不能卖，主力拉升不会遇到大额抛售）③ 股东配售比例大于 60%（股东对后期上涨有强信心才会大比例配售）；最后结合大盘环境分仓",
      steps: [
        { no: 1, name: "剩余规模 5 亿以内", book: "发行规模小的可转债，发行规模 5 个亿以内（集思录实时数据 → 剩余规模）", basis: "转债" },
        { no: 2, name: "剩余年限 >5.5 年", book: "发行时间短：找剩余年限大于 5.5 年的转债", basis: "转债" },
        { no: 3, name: "股东配售比例 >60%", book: "股东配售比例大于 60%（要打开待发转债页看配售率）", basis: "转债" },
        { no: 4, name: "三条同时满足", book: "同时符合三个条件的可转债才是需要的妖债", basis: "转债" },
        { no: 5, name: "结合大盘分仓", book: "最后应结合当下大盘环境分仓操作", basis: "执行" }
      ]
    },
    {
      key: "w21", name: "量价反包战法", short: "量价反包",
      src: "战法21 · 量价反包战法（书 P81—P82）",
      desc: "前一日 K 线对应的 KDJ 中 J 值小于 20（超卖）→ 当日 K 线反包前一日、成交量同时反包昨日量 → 当日收涨停阳线为最佳、收盘价站上 5 日均线 → 用量价八大口诀进一步筛（缩量上攻主力锁仓 / 放量上攻趋势加强 / 放量滞涨抛盘增强 / 平量滞涨选择方向）→ 90% 筹码集中度小于 20%",
      steps: [
        { no: 1, name: "前一日 J 值 <20", book: "前一天 K 线所对应的 KDJ 指标中 J 值小于 20，是买入信号", basis: "日线" },
        { no: 2, name: "K 线反包", book: "当日 K 线要包住前一天 K 线形成反包", basis: "日线" },
        { no: 3, name: "成交量反包", book: "成交量同样要反包住昨日的成交量", basis: "日线" },
        { no: 4, name: "涨停阳线（最佳）", book: "当日收出涨停阳线为最佳", basis: "日线" },
        { no: 5, name: "收盘站上 5 日均线", book: "并且收盘价要站上 5 日均线", basis: "日线" },
        { no: 6, name: "量价八大口诀归类", book: "根据量价八大口诀进一步筛选：缩量上攻主力锁仓 / 放量上攻趋势加强 / 放量滞涨抛盘增强 / 平量滞涨选择方向；下跌侧 放量缓跌 M 盘增强 / 放量大跌主力逃跑 / 缩放缓跌抛盘减弱 / 缩量大跌没人敢接", basis: "日线" },
        { no: 7, name: "90%筹码集中度 <20%", book: "最后筛选 90% 筹码集中度小于 20% 的个股", basis: "日线" },
        { no: 8, name: "买入执行", book: "反包成立当日买入，跌破反包日最低价止损", basis: "执行" }
      ]
    },
    {
      key: "w22", name: "涨停三连阴低吸", short: "三连阴",
      src: "战法22 · 涨停三连阴低吸战法（书 P83—P84）",
      desc: "第一天是涨停板（要缓慢上攻，不能一字涨停）→ 涨停之后第二天需要高开（若第二天是小阳线，后面无论怎么走都不能操作）→ 之后三根阴线必须是小阴线，中间不能跌破涨停板的开盘价 → 三根阴线成交量呈阶梯状缩量 → 尾盘最后 5 分钟入场",
      steps: [
        { no: 1, name: "首板涨停（缓慢上攻）", book: "第一天是涨停板，涨停板要缓慢上攻，不能一字涨停", basis: "日线" },
        { no: 2, name: "次日高开", book: "涨停之后第二天需要高开", basis: "日线" },
        { no: 3, name: "次日不是小阳线", book: "如果第二天是小阳线，无论接下来是何种走势都不能操作", basis: "日线" },
        { no: 4, name: "三根小阴线", book: "涨停之后的三根阴线必须是小阴线", basis: "日线" },
        { no: 5, name: "不破首板开盘价", book: "中间不能跌破涨停板的开盘价", basis: "日线" },
        { no: 6, name: "阶梯状缩量", book: "三根阴线对应的成交量呈阶梯状缩量形态", basis: "日线" },
        { no: 7, name: "尾盘入场", book: "入场：尾盘最后 5 分钟入场", basis: "执行" },
        { no: 8, name: "离场", book: "次日不高开或跌破三阴最低价即走", basis: "执行" }
      ]
    }    ,
    {
      key: "w23", name: "双阳定乾坤", short: "双阳定乾坤",
      src: "战法23 · 双阳定乾坤战法（书 P85—P87）",
      desc: "涨停当天相对前一天是倍量涨停（启动信号）→ 涨停后洗盘阶段成交量逐步缩量（主力不卖，让套牢盘和短线资金自己交筹码）→ 洗盘完成后再次出现涨停板（主升启动信号）→ 双阳之间洗盘间隔 5 个交易日左右 → 第二个涨停板要高于第一个涨停板阳线实体位置（把近期被套资金全部解套，表现拉升决心）",
      steps: [
        { no: 1, name: "倍量涨停启动", book: "涨停当天，相对前一天成交量是倍量涨停。股票启动前一般横盘整理、成交量低迷，放倍量涨停为启动信号", basis: "日线" },
        { no: 2, name: "洗盘逐步缩量", book: "涨停后洗盘阶段，成交量要逐步缩量：主力在倍量那天介入后不想立即拉升，也不卖出，量就缩下来，让前期套牢盘和刚介入的短线资金自己交出筹码", basis: "日线" },
        { no: 3, name: "洗盘后再次涨停", book: "洗盘完成后再次出现涨停板。主力收集到足够筹码之后再次启动，股价进入主升浪，这个涨停板是启动主升的信号", basis: "日线" },
        { no: 4, name: "双阳间隔约 5 日", book: "双阳之间洗盘间隔 5 个交易日左右。洗盘时间太短主力收集不够筹码，太长容易丧失人气或导致趋势走坏", basis: "日线" },
        { no: 5, name: "第二板高于第一板实体", book: "第二个涨停板要高于第一个涨停板阳线实体位置。主力成本价就是第一个涨停位置的涨停价，后面的板一旦超过第一个板，近期被套资金全部解套", basis: "日线" },
        { no: 6, name: "主升启动信号", book: "第二个涨停板是启动主升的信号（题材与板块强度叠加，成功率更高）", basis: "对照" },
        { no: 7, name: "入场执行", book: "第二板当天入场：早盘封板打，尾盘确认封住的也跟", basis: "执行" },
        { no: 8, name: "离场执行", book: "跌破第二板最低价走；跌破第一板实体视为双阳结构破坏", basis: "执行" }
      ]
    },
    {
      key: "w24", name: "三连阴涨停", short: "三连阴涨停",
      src: "战法24 · 三连阴涨停战法（书 P88—P91）",
      desc: "涨停板不可以是一字板、T 字板（实体板才能吸引场外追涨资金帮主力一起拉）→ 涨停次日出现长上影线冲高回落（让短线资金获利出局、套牢盘减亏出局）→ 之后真实阴线连续缩量（不是主力砸盘，是散户自发、洗盘概率大）→ 此时大阳线反包缩量阴线为买入信号，且反包要放量",
      steps: [
        { no: 1, name: "涨停非一字 / 非 T 字", book: "涨停板不可以是一字板、T 字板。实体板的涨停可以在拉升过程中吸引场外资金关注，追涨短线资金帮主力一起拉", basis: "日线" },
        { no: 2, name: "次日见高价", book: "涨停次日见高价：出现长上影线冲高回落，让短线资金获利出局，积累人气，也让前期套牢盘减亏出局", basis: "日线" },
        { no: 3, name: "三根真实阴线", book: "真实阴线：说明不是主力大单砸跌停，而是散户自发行为，股价自由回落，为主力洗盘概率偏大", basis: "日线" },
        { no: 4, name: "连续缩量", book: "真实阴线，连续缩量", basis: "日线" },
        { no: 5, name: "大阳线反包", book: "此时大阳线反包缩量阴线为买入信号", basis: "日线" },
        { no: 6, name: "反包放量", book: "反包当天成交量放大（书页图：成交量放量）", basis: "日线" },
        { no: 7, name: "买入执行", book: "反包成立当天买入（尾盘确认收在阴线开盘价上方再进）", basis: "执行" },
        { no: 8, name: "离场执行", book: "跌破反包阳线最低价离场", basis: "执行" }
      ]
    },
    {
      key: "w25", name: "双指标妖股（标准参数）", short: "双指标②",
      src: "战法25 · 双指标妖股战法（书 P93—P95）",
      desc: "与战法18 同一形态（书里两章内容重复），差别在两处：本章不修改 KDJ 参数，直接用默认 9,3,3；且第 1、3 条写明 MACD 要「向上移动」、20 日均线要「持续向上」。五条：MACD 大于 0 且向上 / KDJ 金叉向上 / 股价在 20 日均线之上且 MA20 向上 / 股价小于 6 元 / 非 ST、非 *ST",
      steps: [
        { no: 1, name: "MACD 大于 0 且向上", book: "MACD 大于 0（图形上处于 0 线以上）并向上移动时，一般表示行情处于多头行情，可以买入开仓或多头持仓", basis: "日线" },
        { no: 2, name: "KDJ 金叉向上", book: "KDJ 金叉是 K 线从下向上与 D 线交叉、K 线上穿 D 线并形成有效的向上突破，为买入信号（本章用默认 9,3,3）", basis: "日线" },
        { no: 3, name: "股价在 MA20 之上", book: "20 日均线是行情辅助线，盘中期呈持续向上攻击状态时，价格突破辅助线意味着波段性中线行情开始向多", basis: "日线" },
        { no: 4, name: "MA20 持续向上", book: "20 日均线对价格运行力度与趋势角度进行推进，让趋势方向稳定（须向上）", basis: "日线" },
        { no: 5, name: "股价小于 6 元", book: "股价小于 6 元：主力选择拉升标的时往往选低价股", basis: "日线" },
        { no: 6, name: "非 ST / 非 *ST", book: "非 ST、非 *ST：ST 指财务状况或其他状况异常，存在退市风险", basis: "日线" },
        { no: 7, name: "叠加热门题材", book: "选出来之后叠加近期热门题材，成功率更高", basis: "对照" },
        { no: 8, name: "买入执行", book: "五条同时满足即可开仓（分仓，不一把梭）", basis: "执行" }
      ]
    },
    {
      key: "w26", name: "双阳单阴", short: "双阳单阴",
      src: "战法26 · 双阳单阴战法（书 P96—P99）",
      desc: "双阳必须满足四条：① 大阳线当天站上 60 日均线 ② 股价在前期震荡平台高点附近 ③ 双阳涨幅达到 5% 以上 ④ 单阴之后回踩之前最高点或回踩 60 日均线不破。备注：双阳的量是前一天成交量的两倍以上；单阴的量是前天阳线成交量的一半。介入点：单阴当日买入",
      steps: [
        { no: 1, name: "大阳线站上 60 日线", book: "大阳线当天股价必须站上 60 日均线：60 日线是股价重要的生命线，只有强势站上才有机会走出强势上涨形态", basis: "日线" },
        { no: 2, name: "前期平台高点附近", book: "股价在前期震荡平台高点附近：这里是大量套牢盘即将解套的位置，在此震荡能让散户轻松交出手里筹码", basis: "日线" },
        { no: 3, name: "双阳涨幅 ≥5%", book: "当日双阳涨幅要达到 5% 以上，说明主力做多意愿比较强烈，后市可期", basis: "日线" },
        { no: 4, name: "双阳量 ≥2 倍", book: "备注① 双阳：成交量是前一天成交量的两倍以上", basis: "日线" },
        { no: 5, name: "单阴量为前阳一半", book: "备注② 单阴：成交量是前天阳线成交量的一半", basis: "日线" },
        { no: 6, name: "回踩不破", book: "单阴之后回踩之前最高点或者回踩 60 日均线不破；跌破则不能视为主力洗盘", basis: "日线" },
        { no: 7, name: "单阴当日买入", book: "双阳遇单阴介入点：单阴当日买入 / 回踩前期震荡平台上沿 / 回踩 60 日均线", basis: "执行" },
        { no: 8, name: "离场执行", book: "跌破 60 日均线或前期平台高点离场（洗盘失败）", basis: "执行" }
      ]
    }

  ];
  function num(v) { return (typeof v === "number" && isFinite(v)) ? v : null; }
  function avg(a) { var s = 0, c = 0, i; for (i = 0; i < a.length; i++) { if (num(a[i]) != null) { s += a[i]; c++; } } return c ? s / c : null; }
  function avgVol(kl, end, n) {
    var a = [], i;
    for (i = Math.max(0, end - n + 1); i <= end; i++) if (kl[i]) a.push(kl[i].volume);
    return avg(a);
  }
  function wan(v) {
    if (num(v) == null) return "—";
    if (v >= 1e8) return (v / 1e8).toFixed(2) + "亿";
    if (v >= 1e4) return (v / 1e4).toFixed(1) + "万";
    return Math.round(v) + "";
  }
  /* 涨停幅度：创业板/科创板 20%，北交所 30%，其余 10% */
  function limitPct(code, name) {
    var c = String(code || "").replace(/^(sh|sz|bj)/i, "");
    if (/ST/i.test(String(name || ""))) return 5;
    if (/^(300|301|688|689)/.test(c)) return 20;
    if (/^(4|8)/.test(c)) return 30;
    return 10;
  }
  function isZtBar(b, prev, lim) {
    if (!b || !prev || !num(prev.close) || prev.close <= 0) return false;
    var chg = (b.close / prev.close - 1) * 100;
    return chg >= lim - 0.35 && b.close >= b.high - 0.011;
  }

  /* ============ 战法1：五步核心战法 ============
     书页原文（P01—P03）：
       ① 9:15—9:20 集合竞价涨停试盘 → 全部收藏
       ② 9:25 保留高开 1%~5%
       ③ 精选大概率为机构操作者：量比 1~5、成交额 100 万~6000 万、成交手数 3000~50000 手
       ④ 图形与指标细筛，剔除上涨遇阻、多方减缓

     口径裁定（2026-12-02 用 93 只小盘股真实日线实测）：
       ③ 的量比/成交额/手数是「9:15—9:25 竞价撮合」口径，不是全日口径。
       实测全日手数最小 14731 手、中位 144715 手，若拿书上的 3000~50000 手去卡全日量，
       93 只样本命中 0 只（阈值直接失真），故：
         · 硬条件（可否决）：高开 1%~5%、无上涨遇阻、无多方减缓 —— 日线可精确判定
         · 参考条件（计分、不否决）：量比 1~5、成交额、成交手数 —— 标 soft，界面注明"书为竞价口径"
         · 未参与：9:15—9:20 涨停试盘 —— App 无竞价分时，ok:null，绝不硬判 */
  /* 战法1 五步（按书本操作分解逐条内置）
     S1 9:15—9:20 集合竞价涨停试盘 —— 前置筛，App 无竞价分时，须在「竞价复核」录入；缺 → 未判定
     S2 9:25 高开 1%~5% —— 日线开盘价可精确判定
     S3 机构特征精选：量比 1~5、成交额 100 万~6000 万、手数 3000~50000 —— 书本为竞价口径，只认竞价数据
     S4 图形指标细筛：剔除上涨遇阻、多方减缓 —— 日线可判（放量滞涨并入「多方减缓」）
     S5 买入执行 —— 书上第 5 步属执行层，引擎只列步骤、不代判
     判定三级：任一步判否=miss；五步全判是=confirmed；有步骤未判定且无判否=candidate（候选，不算命中）。 */
  function evalW1(kl, opt) {
    var o = opt || {};
    var n = kl ? kl.length : 0;
    var steps = [], checks = [];
    if (n < 6) return { key: "w1", name: LIST[0].name, pass: false, state: "miss", near: false,
      score: 0, steps: steps, checks: checks, note: "日线不足 6 根" };
    var i = n - 1, b = kl[i], p = kl[i - 1];
    var gap = (b.open / p.close - 1) * 100;
    var chg = (b.close / p.close - 1) * 100;
    var v5 = avgVol(kl, i - 1, 5);
    var vr = (v5 && v5 > 0) ? b.volume / v5 : null;
    var amount = b.close * b.volume * 100;
    var body = Math.abs(b.close - b.open);
    var upper = b.high - Math.max(b.open, b.close);
    var au = o.auction || null;
    function st(no, name, book, ok, v, kind) {
      var s = { no: no, name: name, book: book, ok: ok, v: v, kind: kind || "filter" };
      steps.push(s); return s;
    }

    /* S1 竞价涨停试盘 */
    var ztTest = null;
    if (au) {
      if (au.zt === true || au.zt === 1 || au.zt === "1") ztTest = true;
      else if (au.zt === false || au.zt === 0 || au.zt === "0") ztTest = false;
    }
    st(1, "集合竞价涨停试盘", "9:15—9:20 摸涨停试盘，全部收藏", ztTest,
      ztTest === null ? "未录入竞价（App 无分时）→ 待复核" : (ztTest ? "竞价摸过涨停" : "竞价未摸涨停"));

    /* S2 高开 1%~5% */
    var gapOk = gap >= 1 && gap <= 5;
    st(2, "高开 1%~5%", "9:25 只保留高开 1%~5%", gapOk, "今开 " + gap.toFixed(2) + "%");

    /* S3 机构特征（竞价口径） */
    var aVr = (au && isFinite(au.vr) && +au.vr > 0) ? +au.vr : null;
    var aAmt = (au && isFinite(au.amt) && +au.amt > 0) ? +au.amt : null;     /* 万元 */
    var aHands = (au && isFinite(au.hands) && +au.hands > 0) ? +au.hands : null;
    var s3a = aVr == null ? null : (aVr >= 1 && aVr <= 5);
    var s3b = aAmt == null ? null : (aAmt >= 100 && aAmt <= 6000);
    var s3c = aHands == null ? null : (aHands >= 3000 && aHands <= 50000);
    var s3 = (s3a === false || s3b === false || s3c === false) ? false
      : ((s3a === true && s3b === true && s3c === true) ? true : null);
    st(3, "机构特征精选", "量比 1~5、成交额 100 万~6000 万、手数 3000~50000（竞价口径）", s3,
      "竞价 " + (aVr == null ? "量比未录入" : "量比 " + aVr) + " · " +
      (aAmt == null ? "额未录入" : "额 " + aAmt + " 万") + " · " +
      (aHands == null ? "手数未录入" : Math.round(aHands) + " 手") +
      " ｜ 日线参考（口径不同，不作判据）：量比 " + (vr == null ? "—" : vr.toFixed(2)) +
      " / 额 " + wan(amount) + "元 / " + Math.round(b.volume) + " 手");

    /* S4 图形指标细筛 */
    var hitTop = upper > Math.max(body, 0.01) * 1.5 && b.close < b.open;
    var slowVol = vr != null && vr < 0.8;
    var stall = vr != null && vr >= 2 && chg <= 1;
    var why = [];
    if (hitTop) why.push("上影 " + upper.toFixed(2) + " > 实体 1.5 倍且收阴（上涨遇阻）");
    if (slowVol) why.push("量比 " + vr.toFixed(2) + " < 0.8（多方减缓）");
    if (stall) why.push("量比 " + vr.toFixed(2) + " 放量但涨幅仅 " + chg.toFixed(2) + "%（放量滞涨）");
    st(4, "图形指标细筛", "剔除上涨遇阻、多方减缓", why.length === 0,
      why.length ? why.join("；") : "上影/量能正常");

    /* S5 执行层 */
    st(5, "买入执行", "书上第 5 步：开盘或回踩均价买入，次日不强即走", null,
      "执行层，引擎不代判", "exec");

    var filters = steps.filter(function (x) { return x.kind === "filter"; });
    var judged = filters.filter(function (x) { return x.ok !== null; });
    var bad = judged.filter(function (x) { return !x.ok; });
    var un = filters.filter(function (x) { return x.ok === null; });
    var state = bad.length ? "miss" : (un.length ? "candidate" : "confirmed");
    var okN = judged.filter(function (x) { return x.ok; }).length;
    checks = filters.map(function (x) {
      return { k: x.name, ok: x.ok, v: x.v, soft: false, step: x.no };
    });
    var note;
    if (state === "confirmed") note = "五步全过 · 高开 " + gap.toFixed(2) + "%";
    else if (state === "candidate") note = "待复核：第 " + un.map(function (x) { return x.no; }).join("/") +
      " 步未判定（缺竞价数据）";
    else note = "停在第 " + bad[0].no + " 步：" + bad[0].name;
    return {
      key: "w1", name: LIST[0].name, pass: state === "confirmed", state: state,
      near: state === "candidate", score: filters.length ? Math.round(okN / filters.length * 100) : 0,
      steps: steps, checks: checks, gap: gap, vr: vr, amount: amount, hands: b.volume,
      missingSteps: un.map(function (x) { return x.no; }), note: note
    };
  }

  function evalW2(kl, opt) {
    var o = opt || {}, code = o.code || "", name = o.name || "";
    var n = kl ? kl.length : 0;
    var checks = [];
    if (n < 70) return { key: "w2", name: LIST[1].name, pass: false, score: 0, checks: checks, note: "日线不足 70 根（需覆盖 60 日区间 + 回调段）" };
    var lim = limitPct(code, name), i;
    /* 1) 最近 25 日内找涨停日（含连板统计） */
    var zt = -1;
    for (i = n - 1; i >= Math.max(1, n - 26); i--) {
      if (isZtBar(kl[i], kl[i - 1], lim)) { zt = i; break; }
    }
    if (zt < 0) return { key: "w2", name: LIST[1].name, pass: false, score: 0, checks: checks, note: "近 25 日无涨停" };
    var boards = 1, j = zt - 1;
    while (j >= 1 && isZtBar(kl[j], kl[j - 1], lim)) { boards++; j--; }
    var base = kl[zt - 1].close;
    /* 2) 涨停前横盘 ≥ 1 个月（20 个交易日振幅） */
    var ws = Math.max(0, zt - 20), hi = -1e9, lo = 1e9;
    for (i = ws; i < zt; i++) { hi = Math.max(hi, kl[i].high); lo = Math.min(lo, kl[i].low); }
    var flat = lo > 0 ? (hi / lo - 1) * 100 : 999;
    checks.push({ k: "涨停前横盘≥1 月", ok: flat <= 25, v: "20 日振幅 " + flat.toFixed(1) + "%" });
    /* 3) 相对低位：涨停前收盘落在 60 日区间下 45% */
    var s60 = Math.max(0, zt - 60), h60 = -1e9, l60 = 1e9;
    for (i = s60; i < zt; i++) { h60 = Math.max(h60, kl[i].high); l60 = Math.min(l60, kl[i].low); }
    var band = h60 - l60;
    var pos = band > 0 ? (base - l60) / band : 0.5;
    checks.push({ k: "处于相对低位", ok: pos <= 0.45, v: "60 日分位 " + Math.round(pos * 100) + "%" });
    /* 4) 回调幅度：按板数取书上的口径
       注意：回调段必须从涨停日之后算起（zt+1），若把涨停日自身的最低价算进来，
       会出现「还没回调就报回涨停前附近」的假命中（2026-12-02 000568 实测踩到过）。 */
    if (zt >= n - 1) return { key: "w2", name: LIST[1].name, pass: false, score: 0, checks: checks, ztDate: kl[zt].date, boards: boards, note: "涨停后尚无回调段（末根即涨停日），未参与" };
    var H = -1e9, L = 1e9, lowIdx = zt + 1;
    for (i = zt + 1; i < n; i++) { H = Math.max(H, kl[i].high); if (kl[i].low < L) { L = kl[i].low; lowIdx = i; } }
    var drop = H > 0 ? (H - L) / H * 100 : 0;
    var pull = H > base ? (H - L) / (H - base) * 100 : 0;
    var need, pullOk;
    if (boards >= 3) { need = "约 30%"; pullOk = drop >= 20 && drop <= 40; }
    else if (boards === 2) { need = "约 10%"; pullOk = drop >= 5 && drop <= 16; }
    else { need = "回涨停前附近"; pullOk = base > 0 && Math.abs(L / base - 1) * 100 <= 5; }
    checks.push({ k: "回调" + need, ok: pullOk, v: "高点回落 " + drop.toFixed(1) + "%（回吐涨幅 " + pull.toFixed(0) + "%）" });
    /* 5) 缩量：回调段均量 ≤ 涨停日量的 0.8 */
    var vz = kl[zt].volume, vs = 0, c = 0;
    for (i = zt + 1; i < n - 1; i++) { vs += kl[i].volume; c++; }
    var vavg = c ? vs / c : null;
    var shrink = vavg != null && vz > 0 ? vavg <= vz * 0.8 : null;
    checks.push({ k: "回调缩量", ok: shrink, v: (shrink == null ? "回调段仅 " + c + " 根" : "回调均量 " + Math.round(vavg) + " 手 / 涨停日 " + Math.round(vz) + " 手") });
    /* 6) 止跌 K 线：回调低点之后最近几根出现下影 ≥ 实体 0.8 倍 */
    var stab = false, stabTxt = "低点后无长下影";
    for (i = Math.max(lowIdx, n - 5); i < n; i++) {
      var bb = kl[i], bd = Math.abs(bb.close - bb.open), lw = Math.min(bb.open, bb.close) - bb.low;
      if (lw >= Math.max(bd * 0.8, 0.01) && bb.close >= bb.low * 1.002) {
        stab = true; stabTxt = kl[i].date + " 下影 " + lw.toFixed(2); break;
      }
    }
    checks.push({ k: "出现止跌信号", ok: stab, v: stabTxt });
    /* 7) 放量阳线涨幅≥3%（末根） */
    var last = kl[n - 1], prev = kl[n - 2];
    var chg1 = prev.close > 0 ? (last.close / prev.close - 1) * 100 : 0;
    var v5 = avgVol(kl, n - 1, 5);
    var vok = v5 && v5 > 0 ? last.volume >= v5 * 1.2 : null;
    var launch = last.close > last.open && chg1 >= 3 && vok === true;
    checks.push({ k: "放量阳线≥3%", ok: launch, v: (last.close > last.open ? "涨 " : "跌 ") + chg1.toFixed(2) + "% · 量/5 日均 " + (v5 ? (last.volume / v5).toFixed(2) : "—") });
    var hard = checks.filter(function (c) { return c.ok !== null; });
    var okN = hard.filter(function (c) { return c.ok; }).length;
    var pass = okN === hard.length;
    return {
      key: "w2", name: LIST[1].name, pass: pass,
      score: hard.length ? Math.round(okN / hard.length * 100) : 0,
      checks: checks, ztDate: kl[zt].date, boards: boards, days: n - 1 - zt,
      drop: drop, pull: pull, near: !pass && okN >= hard.length - 2,
      note: (pass ? "命中" : "满足 " + okN + "/" + hard.length) + " · " + boards + " 板 · 涨停日 " + kl[zt].date
    };
  }

  /* 战法2 涨停板回调介入（按书本操作分解，九步顺序判定）
     S1 低位横盘≥1 月（20 日振幅≤25% + 60 日分位≤45%）
     S2 无大量套牢盘（人工确认：日线无筹码分布，只摊开上方套牢量占比，不硬判）
     S3 无大量跟风盘（量化：涨停前 5 日累计涨幅≤15% 且 5 日均量/20 日均量≤2.0）
     S4 涨停启动（近 25 日内有涨停，统计连板数）
     S5 回调幅度（单板回涨停前附近 ±5% / 二板约 10% / 三板约 30%）
     S6 回调缩量（回调段均量 ≤ 涨停日 0.8）
     S7 止跌 K 线（锤子线 / 十字星 / 看涨吞没 任一）
     S8 放量阳线涨幅≥3%
     S9 买入执行（执行层，不代判）
     顺序门控：某一步判否后，后续步骤记「上一步未过，未判定」，不拿后续条件凑分。 */
  function evalW2(kl, opt) {
    var o = opt || {}, code = o.code || "", name = o.name || "";
    var n = kl ? kl.length : 0;
    var steps = [], checks = [];
    if (n < 70) return { key: "w2", name: LIST[1].name, pass: false, state: "miss", near: false,
      score: 0, steps: steps, checks: checks, note: "日线不足 70 根（需覆盖 60 日区间 + 回调段）" };
    var lim = limitPct(code, name), i, j;
    var zt = -1;
    for (i = n - 1; i >= Math.max(1, n - 26); i--) {
      if (isZtBar(kl[i], kl[i - 1], lim)) { zt = i; break; }
    }
    var base = zt > 0 ? kl[zt - 1].close : kl[n - 1].close;
    function st(no, nm, book, ok, v, kind) {
      var s = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" };
      steps.push(s); return s;
    }

    /* S1 低位横盘 */
    var flat = null, pos = null;
    if (zt > 0) {
      var ws = Math.max(0, zt - 20), hi = -1e9, lo = 1e9;
      for (i = ws; i < zt; i++) { hi = Math.max(hi, kl[i].high); lo = Math.min(lo, kl[i].low); }
      flat = lo > 0 ? (hi / lo - 1) * 100 : null;
      var s60 = Math.max(0, zt - 60), h60 = -1e9, l60 = 1e9;
      for (i = s60; i < zt; i++) { h60 = Math.max(h60, kl[i].high); l60 = Math.min(l60, kl[i].low); }
      var band = h60 - l60;
      pos = band > 0 ? (base - l60) / band : null;
    }
    var s1 = (flat != null && pos != null) ? (flat <= 25 && pos <= 0.45) : null;
    st(1, "低位横盘≥1 月+相对低位", "涨停前横盘整理、处于相对低位", s1,
      flat == null ? "近 25 日无涨停，前置条件无从判" :
        "20 日振幅 " + flat.toFixed(1) + "% · 60 日分位 " + Math.round(pos * 100) + "%");

    /* S2 套牢盘 */
    var trap = null;
    if (zt > 0) {
      var vs = 0, above = 0, s0 = Math.max(0, zt - 60);
      for (i = s0; i < zt; i++) {
        var vv = kl[i].volume || 0;
        vs += vv;
        if (kl[i].close > base) above += vv;
      }
      trap = vs > 0 ? above / vs : null;
    }
    /* 套牢盘：日线 OHLCV 没有筹码分布，任何阈值都是拍脑袋（实测 35% 会把书上的标准形态全毙掉），
       故列为「人工确认」步骤：只把上方套牢量占比摊开给人看，不拿它硬判，也不冒充已判定。 */
    st(2, "无大量套牢盘（人工确认）", "涨停前不能有大量套牢盘", null,
      trap == null ? "近 25 日无涨停，无从测算" :
        "涨停前 60 日上方套牢量占比 " + Math.round(trap * 100) + "%（日线无筹码分布，需人工看图确认上方无密集套牢区）", "manual");

    /* S3 跟风盘 */
    var c5pre = null, vratio = null;
    if (zt > 5) {
      var pc = kl[Math.max(0, zt - 6)].close;
      c5pre = pc > 0 ? (kl[zt - 1].close / pc - 1) * 100 : null;
      var v5a = avgVol(kl, zt - 1, 5), v20 = avgVol(kl, zt - 1, 20);
      vratio = (v5a && v20 && v20 > 0) ? v5a / v20 : null;
    }
    var s3 = (c5pre != null && vratio != null) ? (c5pre <= 15 && vratio <= 2.0) : null;
    st(3, "无大量跟风盘", "涨停前 5 日涨幅≤15% 且量能未骤增（5/20 日均量≤2.0）", s3,
      c5pre == null ? "近 25 日无涨停，前置条件无从判" :
        "前 5 日涨 " + c5pre.toFixed(1) + "% · 量能比 " + vratio.toFixed(2));

    /* S4 涨停启动 */
    var boards = 1;
    if (zt > 0) {
      j = zt - 1;
      while (j >= 1 && isZtBar(kl[j], kl[j - 1], lim)) { boards++; j--; }
    }
    st(4, "涨停启动", "横盘低位启动涨停（统计连板数）", zt >= 0,
      zt >= 0 ? "涨停日 " + kl[zt].date + " · " + boards + " 板" : "近 25 日无涨停");

    /* S5 回调幅度 */
    var H = -1e9, L = 1e9, lowIdx = -1, drop = null, pull = null, need = "", s5 = null;
    if (zt >= n - 1) {
      st(5, "回调幅度", "启动后必须回调（单板回涨停前附近 / 二板约 10% / 三板约 30%）", false,
        "末根即涨停日，尚未回调"); 
    } else if (zt > 0) {
      for (i = zt + 1; i < n; i++) {
        H = Math.max(H, kl[i].high);
        if (kl[i].low < L) { L = kl[i].low; lowIdx = i; }
      }
      drop = H > 0 ? (H - L) / H * 100 : 0;
      pull = H > base ? (H - L) / (H - base) * 100 : 0;
      if (boards >= 3) { need = "约 30%"; s5 = drop >= 20 && drop <= 40; }
      else if (boards === 2) { need = "约 10%"; s5 = drop >= 5 && drop <= 16; }
      else { need = "回涨停前附近"; s5 = base > 0 && Math.abs(L / base - 1) * 100 <= 5; }
      st(5, "回调" + need, "回调幅度为之前涨幅的一半左右", s5,
        "高点回落 " + drop.toFixed(1) + "%（回吐涨幅 " + pull.toFixed(0) + "%）");
    } else {
      st(5, "回调幅度", "启动后必须回调", null, "无涨停日，未判定");
    }

    /* S6 缩量 */
    var shrink = null, vavg = null;
    if (zt > 0 && zt < n - 1) {
      var vz = kl[zt].volume, sv = 0, c = 0;
      for (i = zt + 1; i < n - 1; i++) { sv += kl[i].volume; c++; }
      vavg = c ? sv / c : null;
      shrink = (vavg != null && vz > 0) ? (vavg <= vz * 0.8) : null;
      st(6, "回调缩量", "回调段量能萎缩（≤涨停日 0.8）", shrink,
        shrink == null ? "回调段仅 " + c + " 根" : "回调均量 " + Math.round(vavg) + " 手 / 涨停日 " + Math.round(vz) + " 手");
    } else {
      st(6, "回调缩量", "回调段量能萎缩（≤涨停日 0.8）", null, "无回调段，未判定");
    }

    /* S7 止跌 K 线 */
    var stab = null, stabTxt = "低点后无锤子/十字星/看涨吞没";
    if (lowIdx > 0) {
      stab = false;
      for (i = Math.max(lowIdx, n - 5); i < n; i++) {
        var bb = kl[i], bd = Math.abs(bb.close - bb.open);
        var lw = Math.min(bb.open, bb.close) - bb.low;
        var uw = bb.high - Math.max(bb.open, bb.close);
        var rng = bb.high - bb.low;
        if (lw >= Math.max(bd * 0.8, 0.01) && bb.close >= bb.low * 1.002) {
          stab = true; stabTxt = "锤子线 " + kl[i].date; break;
        }
        if (rng > 0 && bd <= rng * 0.25 && uw > 0 && lw > 0) {
          stab = true; stabTxt = "十字星 " + kl[i].date; break;
        }
        if (i > 0 && bb.close > bb.open && kl[i - 1].close < kl[i - 1].open &&
            bb.close >= kl[i - 1].open && bb.open <= kl[i - 1].close) {
          stab = true; stabTxt = "看涨吞没 " + kl[i].date; break;
        }
      }
      st(7, "出现止跌 K 线", "锤子线 / 十字星 / 看涨吞没 任一", stab, stabTxt);
    } else {
      st(7, "出现止跌 K 线", "锤子线 / 十字星 / 看涨吞没 任一", null, "无回调低点，未判定");
    }

    /* S8 放量阳线≥3% */
    var last = kl[n - 1], prev = kl[n - 2];
    var chg1 = prev.close > 0 ? (last.close / prev.close - 1) * 100 : 0;
    var v5 = avgVol(kl, n - 1, 5);
    var vok = (v5 && v5 > 0) ? last.volume >= v5 * 1.2 : null;
    var launch = (last.close > last.open && chg1 >= 3 && vok === true);
    st(8, "放量阳线≥3%", "止跌后放量阳线涨幅≥3% 才介入", vok === null ? null : launch,
      (last.close > last.open ? "涨 " : "跌 ") + chg1.toFixed(2) + "% · 量/5 日均 " +
      (v5 ? (last.volume / v5).toFixed(2) : "—"));

    /* S9 执行层 */
    st(9, "买入执行", "书上：放量阳线当日/次日买入，跌破回调低点止损", null, "执行层，引擎不代判", "exec");

    /* 顺序门控：第一次判否之后，后续一律标未判定（不拿后面条件凑分） */
    var blocked = 0;
    steps.forEach(function (s) {
      if (s.kind !== "filter") return;
      if (!blocked && s.ok === false) blocked = s.no;
      else if (blocked && s.no > blocked) { s.ok = null; s.v = "第 " + blocked + " 步未过，未判定"; s.skip = true; }
    });

    var filters = steps.filter(function (x) { return x.kind === "filter"; });
    var judged = filters.filter(function (x) { return x.ok !== null; });
    var bad = judged.filter(function (x) { return !x.ok; });
    var un = filters.filter(function (x) { return x.ok === null; });
    var state = bad.length ? "miss" : (un.length ? "candidate" : "confirmed");
    var okN = judged.filter(function (x) { return x.ok; }).length;
    checks = filters.map(function (x) { return { k: x.name, ok: x.ok, v: x.v, soft: false, step: x.no }; });
    var note;
    if (state === "confirmed") note = "九步全过 · " + boards + " 板 · 涨停日 " + kl[zt].date;
    else if (state === "candidate") note = "待判定：第 " + un.map(function (x) { return x.no; }).join("/") + " 步";
    else note = "停在第 " + bad[0].no + " 步：" + bad[0].name;
    return {
      key: "w2", name: LIST[1].name, pass: state === "confirmed", state: state,
      near: state === "candidate", score: filters.length ? Math.round(okN / filters.length * 100) : 0,
      steps: steps, checks: checks, ztDate: zt >= 0 ? kl[zt].date : "", boards: boards,
      days: zt >= 0 ? (n - 1 - zt) : null, drop: drop, pull: pull,
      note: note
    };
  }

  /* ================= v1.60.282 战法库：更多战法 + 自定义战法 + 定时任务 =================
     设计口径（与 w1 / w2 一致）：
       · 只在日线判定，缺数据的条件一律 ok:null（"未判定"），不拿中性值冒充已判定；
       · 自定义战法由用户写「操作分解」，逐句解析成条件，认不出的句子原样退回界面，不静默丢弃；
       · 自定义条件全部判定通过才算命中，有任何一条缺数据 → 不算命中，note 写明缺什么。 */
  var CUSTOM = [], CUSTOM_READY = false;
  function storeGet(k, d) {
    try {
      if (typeof localStorage === "undefined") return d;
      var s = localStorage.getItem(k);
      return s ? JSON.parse(s) : d;
    } catch (e) { return d; }
  }
  function storeSet(k, v) {
    try { if (typeof localStorage !== "undefined") localStorage.setItem(k, JSON.stringify(v)); } catch (e) {}
  }
  /* v1.60.333 战法1 竞价复核：按股票代码存 9:15—9:25 竞价四项，扫描时喂给 evalW1。
     只存用户从行情软件抄来的真实竞价数据；没填就是 null（未判定），绝不按日线猜。 */
  var AU_KEY = "ct_wf_auction";
  function auCode(c) { return String(c || "").replace(/^(sh|sz|bj)/i, "").trim(); }
  function auctionAll() { var a = storeGet(AU_KEY, {}); return (a && typeof a === "object") ? a : {}; }
  function auctionGet(code) {
    var a = auctionAll(), k = auCode(code);
    return (k && a[k]) ? a[k] : null;
  }
  function auctionSet(code, obj) {
    var k = auCode(code);
    if (!k) return null;
    var a = auctionAll();
    if (!obj) { delete a[k]; storeSet(AU_KEY, a); return null; }
    var rec = {};
    if (obj.zt === true || obj.zt === "1" || obj.zt === 1) rec.zt = true;
    else if (obj.zt === false || obj.zt === "0" || obj.zt === 0) rec.zt = false;
    ["vr", "amt", "hands"].forEach(function (f) {
      var v = obj[f];
      if (v !== null && v !== undefined && String(v).trim() !== "" && isFinite(+v) && +v > 0) rec[f] = +v;
    });
    rec.ts = Date.now();
    a[k] = rec;
    storeSet(AU_KEY, a);
    return rec;
  }
  function loadCustom() {
    if (!CUSTOM_READY) { CUSTOM = storeGet("ct_wf_custom", []) || []; CUSTOM_READY = true; }
    return CUSTOM;
  }
  function saveCustom(list) {
    CUSTOM = (list || []).slice(0); CUSTOM_READY = true;
    storeSet("ct_wf_custom", CUSTOM);
    return CUSTOM;
  }
  function customByKey(k) {
    var a = loadCustom(), i;
    for (i = 0; i < a.length; i++) if (a[i] && a[i].key === k) return a[i];
    return null;
  }
  /* 战法库 = 内置 + 自定义，界面只认这一个列表 */
  function LIB() {
    var out = [], a = loadCustom(), i;
    for (i = 0; i < LIST.length; i++) {
      out.push({ key: LIST[i].key, name: LIST[i].name, short: LIST[i].short, src: LIST[i].src,
        desc: LIST[i].desc, builtin: true, conds: [], steps: LIST[i].steps || [] });
    }
    for (i = 0; i < a.length; i++) {
      out.push({ key: a[i].key, name: a[i].name || "自定义战法", short: a[i].name || "自定义",
        src: "自定义 · 自写操作分解", desc: a[i].text || "", text: a[i].text || "",
        builtin: false, seed: !!a[i].seed, conds: a[i].conds || [] });
    }
    return out;
  }

  /* ---------- 条件中文标签（解析结果要给人核对，不能只显示内部字段） ---------- */
  function rngTxt(c, unit) {
    if (c.min != null && c.max != null) return " " + c.min + "~" + c.max + unit;
    if (c.min != null) return " ≥" + c.min + unit;
    if (c.max != null) return " ≤" + c.max + unit;
    return "";
  }
  function condLabel(c) {
    var t = c.type;
    if (t === "open") return "高开" + rngTxt(c, "%");
    if (t === "chg") return "涨幅" + rngTxt(c, "%");
    if (t === "vr") return "量比" + rngTxt(c, "");
    if (t === "amount") return "成交额" + rngTxt(c, "万");
    if (t === "hands") return "成交手数" + rngTxt(c, "手");
    if (t === "price") return "股价" + rngTxt(c, "元");
    if (t === "maup") return "站上 " + c.n + " 日均线";
    if (t === "cross") return c.a + " 日线上穿 " + c.b + " 日线";
    if (t === "highn") return "创 " + c.n + " 日新高";
    if (t === "pullback") return "距 " + (c.n || 20) + " 日高点回撤 ≤" + c.max + "%";
    if (t === "shrink") return "缩量（末根量 ≤ 5 日均量 ×0.8）";
    if (t === "volup") return "放量（末根量 ≥ 5 日均量 ×" + (c.k || 1.2) + "）";
    if (t === "zt") return "近 " + (c.n || 25) + " 日内有涨停";
    if (t === "yang") return "收阳线（收盘 > 开盘）";
    if (t === "flat") return "横盘 " + c.n + " 日（区间振幅 ≤" + (c.max || 25) + "%）";
    if (t === "lowpos") return "处于 60 日相对低位（≤45% 分位）";
    if (t === "stab") return "出现止跌 K 线（长下影）";
    if (t === "board") {
      var nm = { above: "站上中枢上沿 ZG", hold: "回抽不破 ZG", b3: "三买（回踩不回中枢）",
        in: "中枢区间内", brk: "上破中枢上沿 ZG", up: "中枢依次抬高" };
      return nm[c.mode] || ("结构条件（" + c.mode + "）");
    }
    return c.raw || t;
  }

  /* ---------- 解析：中文操作分解 → 条件数组 ----------
     一行可命中多条（"高开 1%~5%、量比 1~5" 会拆成两条）；
     一句都没命中的行进入 unparsed，由界面原样显示。 */

  /* v1.60.636：弱条件门禁。
     「看板块情绪，不追高，等放量确认」这种叙述句里顺口带「放量」，旧实现会解析成硬条件
     「末根量 ≥ 5 日均量 ×1.2」，于是同步进来的一条随手笔记变成可扫描战法、直接参与选股。
     这类单词级触发（放量/缩量/阳线/低位/止跌/涨停）必须证明自己是一句「条件」而不是一句「话」：
     整行不含叙述词，且该词所在分句短（≤12 字）。判不了就进 unparsed 原文保留，绝不静默成条件。 */
  var WEAK_NARR = /看|等|待|若|如果|注意|留意|说明|情绪|感觉|确认|观察|不追|别追|高抛|低吸|试盘|减少|增加|担心|不错|可以|准备|关注/;
  function weakOK(ln, word) {
    if (WEAK_NARR.test(ln)) return false;
    var parts = String(ln).split(/[，,]/), t;
    for (t = 0; t < parts.length; t++) {
      if (parts[t].indexOf(word) >= 0 && parts[t].replace(/\s/g, "").length <= 12) return true;
    }
    return false;
  }

  /* v1.60.636：结构类战法 → 可扫描条件（board）。
     同步回来的战法大量是缠论语言：「回抽到中枢上沿 ZG 附近买入，不破 ZG 就持有」「三买：回踩不回到中枢」。
     以前这些一律进 unparsed，同步进来等于一条死战法（名字在库里、扫描器判不了）。
     这里把其中**可数值化**的几种翻成中枢几何条件，判据只用 ZG/ZD/GG/DD，
     跨级别描述（30分钟一买/区间套/次级别）一律不翻——日线数据判不了次级别，翻了就是假命中。 */
  var STRUCT_CROSS = /区间套|次级别|\d+\s*(分钟|分)\s*(一买|二买|三买|一卖|二卖|三卖|背驰|底背|顶背)|日线.*(?:分钟)/;
  function parseBoard(ln) {
    if (STRUCT_CROSS.test(ln)) return null;
    var tolM = ln.match(/(\d+(?:\.\d+)?)\s*%\s*(?:以内|之内|附近|幅度)/), tol = tolM ? Math.min(0.05, +tolM[1] / 100) : 0.005, m;
    /* 三买 / 第三类买点 */
    if (/三买|第三类买点|三类买点/.test(ln)) return { type: "board", mode: "b3", tol: tol, raw: ln };
    /* 中枢依次抬高 */
    if (/中枢[^，。]{0,4}(上移|抬高|依次抬高)/.test(ln)) return { type: "board", mode: "up", tol: tol, raw: ln };
    /* 回抽不破 ZG / 回踩不回中枢 */
    if (/(不破|不跌破|守住|不下破)[^，。]{0,6}(ZG|ZD|中枢上沿|中枢下沿|中枢上轨|中枢下轨|中枢)/.test(ln)
      || /(回抽|回踩|回抽确认)[^，。]{0,8}(不回中枢|不回到中枢|不破中枢)/.test(ln)) {
      return { type: "board", mode: "hold", tol: tol, raw: ln };
    }
    /* ZG 上方 / 中枢上沿之上（先认「位置」，再认「动作」：
       「股价站上中枢上沿 ZG 之上」是位置陈述，判 above；「放量突破中枢」才判 brk——brk 额外要求前收在下方） */
    if ((m = ln.match(/(ZG|中枢上沿|中枢上轨)[^，。]{0,4}(上方|之上|以上)/))) return { type: "board", mode: "above", tol: tol, raw: ln };
    /* 上破中枢 / 突破中枢（"二买突破中枢"这类要先拦掉，否则把买点当突破） */
    if (!/二买|一买/.test(ln) && /(突破|上破|站上|越过|放量突破)[^，。]{0,6}(中枢上沿|中枢上轨|ZG|中枢)/.test(ln)) {
      return { type: "board", mode: "brk", tol: tol, raw: ln };
    }
    /* 中枢内 / 中枢区间 */
    if (/中枢[^，。]{0,3}(内|区间内|里)/.test(ln)) return { type: "board", mode: "in", tol: tol, raw: ln };
    return null;
  }

  function parseText(text) {
    var src = String(text || "").replace(/\r/g, "");
    var lines = src.split(/[\n；;。]/).map(function (x) { return x.trim(); })
      .filter(function (x) { return x.length > 0; });
    var conds = [], un = [], seen = {};
    function add(c) {
      var sig = c.type + "|" + [c.min, c.max, c.n, c.a, c.b, c.k].join(",");
      if (seen[sig]) return;
      seen[sig] = 1;
      conds.push(c);
    }
    lines.forEach(function (ln) {
      var before = conds.length, m;
      /* 高开 */
      if ((m = ln.match(/高开[^\d\-]*(-?\d+(?:\.\d+)?)\s*%\s*[~～\-—至到]\s*(-?\d+(?:\.\d+)?)\s*%/))) {
        add({ type: "open", min: +m[1], max: +m[2], raw: ln });
      } else if ((m = ln.match(/高开[^\d\-]*(?:≥|>=|大于|超过|不低于)\s*(-?\d+(?:\.\d+)?)\s*%/))) {
        add({ type: "open", min: +m[1], max: null, raw: ln });
      } else if ((m = ln.match(/高开[^\d\-]*(?:≤|<=|小于|不高于)\s*(-?\d+(?:\.\d+)?)\s*%/))) {
        add({ type: "open", min: null, max: +m[1], raw: ln });
      }
      /* 涨幅 */
      if ((m = ln.match(/涨幅[^\d\-]*(-?\d+(?:\.\d+)?)\s*%\s*[~～\-—至到]\s*(-?\d+(?:\.\d+)?)\s*%/))) {
        add({ type: "chg", min: +m[1], max: +m[2], raw: ln });
      } else if ((m = ln.match(/涨幅[^\d\-]*(?:≥|>=|大于|超过|不低于)\s*(-?\d+(?:\.\d+)?)\s*%/))) {
        add({ type: "chg", min: +m[1], max: null, raw: ln });
      } else if ((m = ln.match(/涨幅[^\d\-]*(?:≤|<=|小于|不高于)\s*(-?\d+(?:\.\d+)?)\s*%/))) {
        add({ type: "chg", min: null, max: +m[1], raw: ln });
      }
      /* 量比 */
      if ((m = ln.match(/量比[^\d]*(\d+(?:\.\d+)?)\s*[~～\-—至到]\s*(\d+(?:\.\d+)?)/))) {
        add({ type: "vr", min: +m[1], max: +m[2], raw: ln });
      } else if ((m = ln.match(/量比[^\d]*(?:≥|>=|大于|不低于)\s*(\d+(?:\.\d+)?)/))) {
        add({ type: "vr", min: +m[1], max: null, raw: ln });
      }
      /* 成交额（万 / 亿） */
      if ((m = ln.match(/成交额[^\d]*(\d+(?:\.\d+)?)\s*万?\s*[~～\-—至到]\s*(\d+(?:\.\d+)?)\s*万/))) {
        add({ type: "amount", min: +m[1], max: +m[2], raw: ln });
      } else if ((m = ln.match(/成交额[^\d]*(?:≥|>=|大于|超过|不低于)\s*(\d+(?:\.\d+)?)\s*亿/))) {
        add({ type: "amount", min: +m[1] * 10000, max: null, raw: ln });
      } else if ((m = ln.match(/成交额[^\d]*(?:≤|<=|小于|不高于)\s*(\d+(?:\.\d+)?)\s*亿/))) {
        add({ type: "amount", min: null, max: +m[1] * 10000, raw: ln });
      } else if ((m = ln.match(/成交额[^\d]*(?:≥|>=|大于|超过|不低于)\s*(\d+(?:\.\d+)?)\s*万/))) {
        add({ type: "amount", min: +m[1], max: null, raw: ln });
      }
      /* 手数 */
      if ((m = ln.match(/手数[^\d]*(\d+)\s*[~～\-—至到]\s*(\d+)/))) {
        add({ type: "hands", min: +m[1], max: +m[2], raw: ln });
      } else if ((m = ln.match(/手数[^\d]*(?:≥|>=|大于|不低于)\s*(\d+)/))) {
        add({ type: "hands", min: +m[1], max: null, raw: ln });
      }
      /* 均线上穿 / 站上均线 */
      if ((m = ln.match(/(\d+)\s*日(?:均)?线\s*(?:上穿|金叉|穿过)\s*(\d+)\s*日(?:均)?线/))) {
        add({ type: "cross", a: +m[1], b: +m[2], raw: ln });
      }
      if ((m = ln.match(/站上\s*(\d+)\s*日(?:均)?线/)) || (m = ln.match(/在\s*(\d+)\s*日(?:均)?线(?:上|之上|上方)/))) {
        add({ type: "maup", n: +m[1], raw: ln });
      }
      /* 新高 / 突破平台 */
      if ((m = ln.match(/(?:创|突破)\s*(\d+)\s*(?:日|天)\s*(?:新高|高点|以来新高)/))) {
        add({ type: "highn", n: +m[1], raw: ln });
      } else if (/突破[^，。]{0,4}(?:平台|箱体|前高)|平台突破/.test(ln)) {
        add({ type: "highn", n: 60, raw: ln });
      }
      /* 回撤（只在有比较词时认，避免把"回调到涨幅一半"这类描述当成阈值） */
      if ((m = ln.match(/(?:回撤|回调)[^\d]{0,8}(?:≤|<=|不超过|小于)\s*(\d+(?:\.\d+)?)\s*%/))) {
        add({ type: "pullback", max: +m[1], n: 20, raw: ln });
      }
      /* 缩量 / 放量 / 阳线（v1.60.636 加门禁：见 weakOK） */
      if (/缩量/.test(ln) && weakOK(ln, "缩量")) add({ type: "shrink", raw: ln });
      if (/放量/.test(ln) && weakOK(ln, "放量")) add({ type: "volup", k: 1.2, raw: ln });
      if (/阳线/.test(ln) && weakOK(ln, "阳线")) add({ type: "yang", raw: ln });
      /* 涨停 */
      if ((m = ln.match(/近\s*(\d+)\s*(?:日|天)[^\d]{0,6}涨停/))) {
        add({ type: "zt", n: +m[1], raw: ln });
      } else if (/涨停/.test(ln) && !/涨停板回调|涨停试盘|涨停前|涨停日/.test(ln) && weakOK(ln, "涨停")) {
        add({ type: "zt", n: 25, raw: ln });
      }
      /* 横盘 */
      if ((m = ln.match(/横盘[^\d]{0,8}(\d+)\s*(个)?\s*(月|天|日)/))) {
        add({ type: "flat", n: /月/.test(m[3]) ? Math.max(20, +m[1] * 20) : +m[1], max: 25, raw: ln });
      }
      /* 低位 / 止跌 */
      if (/低位|相对低位/.test(ln) && weakOK(ln, "低位")) add({ type: "lowpos", raw: ln });
      if (/止跌/.test(ln) && weakOK(ln, "止跌")) add({ type: "stab", raw: ln });
      /* 结构类（v1.60.636）：中枢几何条件，翻不动就留在 unparsed */
      var bd = parseBoard(ln);
      if (bd) add(bd);
      /* 股价区间 */
      if ((m = ln.match(/(?:股价|价格|现价)[^\d]*(\d+(?:\.\d+)?)\s*[~～\-—至到]\s*(\d+(?:\.\d+)?)\s*元/))) {
        add({ type: "price", min: +m[1], max: +m[2], raw: ln });
      }
      if (conds.length === before) un.push(ln);
    });
    return { conds: conds, unparsed: un, ok: conds.length > 0 };
  }

  /* ---------- 判定 ---------- */
  /* 结构条件的结构来源：优先用调用方已经算好的 opt.struct（扫描器批量跑时不会重复算结构），
     没有才惰性调一次 analyze，并按 K 线数组引用缓存——同一只票的多个结构条件共用一次计算。
     缓存键必须是数组引用（WeakMap），不能用长度/日期：截断视角不同长度会撞车。 */
  var _ST_WM = (typeof WeakMap === "function") ? new WeakMap() : null;
  function structCache(kl, opt) {
    if (opt && opt.struct && opt.struct.pivots && opt.struct.pivots.length) return opt.struct;
    if (!_ST_WM || !kl || !kl.length) return null;
    var hit = _ST_WM.get(kl);
    if (hit !== undefined) return hit;
    var st = null;
    try {
      if (typeof analyze === "function") st = analyze(kl.slice(), { level: (opt && opt.level) || "日线", last_bar_audit: false });
    } catch (e) { st = null; }
    _ST_WM.set(kl, st);
    return st;
  }
  function evalCustom(wf, kl, opt) {
    var w = wf || {}, conds = w.conds || [];
    var key = w.key || "", name = w.name || "自定义战法";
    var n = kl ? kl.length : 0;
    var checks = [];
    if (n < 2) return { key: key, name: name, pass: false, score: 0, checks: checks, note: "无日线数据" };
    var last = kl[n - 1], prev = kl[n - 2];
    var v5 = avgVol(kl, n - 2, 5);
    var amtYuan = last.close * last.volume * 100;
    function push(k, ok, v) { checks.push({ k: k, ok: ok, v: v }); }
    function short(need) { return "日线不足（需 " + need + " 根，实到 " + n + " 根）"; }
    conds.forEach(function (c) {
      var k = condLabel(c), t = c.type, ok = null, v = "", i;
      if (t === "open") {
        var op = prev.close > 0 ? (last.open / prev.close - 1) * 100 : null;
        if (op == null) { push(k, null, "缺前收"); return; }
        ok = true;
        if (c.min != null && !(op >= c.min)) ok = false;
        if (c.max != null && !(op <= c.max)) ok = false;
        v = op.toFixed(2) + "%";
      } else if (t === "chg") {
        var chg = prev.close > 0 ? (last.close / prev.close - 1) * 100 : null;
        if (chg == null) { push(k, null, "缺前收"); return; }
        ok = true;
        if (c.min != null && !(chg >= c.min)) ok = false;
        if (c.max != null && !(chg <= c.max)) ok = false;
        v = chg.toFixed(2) + "%";
      } else if (t === "vr") {
        if (!v5 || v5 <= 0) { push(k, null, "5 日均量缺失"); return; }
        var vr = last.volume / v5;
        ok = true;
        if (c.min != null && !(vr >= c.min)) ok = false;
        if (c.max != null && !(vr <= c.max)) ok = false;
        v = vr.toFixed(2);
      } else if (t === "amount") {
        var aw = amtYuan / 1e4;
        ok = true;
        if (c.min != null && !(aw >= c.min)) ok = false;
        if (c.max != null && !(aw <= c.max)) ok = false;
        v = wan(amtYuan) + "元";
      } else if (t === "hands") {
        var hv = last.volume;
        ok = true;
        if (c.min != null && !(hv >= c.min)) ok = false;
        if (c.max != null && !(hv <= c.max)) ok = false;
        v = Math.round(hv) + " 手";
      } else if (t === "price") {
        var pv = last.close;
        ok = true;
        if (c.min != null && !(pv >= c.min)) ok = false;
        if (c.max != null && !(pv <= c.max)) ok = false;
        v = pv.toFixed(2) + " 元";
      } else if (t === "maup") {
        var need1 = c.n + 1;
        if (n < need1) { push(k, null, short(need1)); return; }
        var ma = avg(kl.slice(n - c.n).map(function (b) { return b.close; }));
        ok = ma != null && last.close >= ma;
        v = "收 " + last.close.toFixed(2) + " / MA" + c.n + " " + (ma == null ? "—" : ma.toFixed(2));
      } else if (t === "cross") {
        var need2 = c.b + 3;
        if (n < need2) { push(k, null, short(need2)); return; }
        function maAt(end, len) { return avg(kl.slice(end - len + 1, end + 1).map(function (b) { return b.close; })); }
        var a0 = maAt(n - 2, c.a), b0 = maAt(n - 2, c.b), a1 = maAt(n - 1, c.a), b1 = maAt(n - 1, c.b);
        if (a0 == null || b0 == null || a1 == null || b1 == null) { push(k, null, "均线数据不足"); return; }
        ok = a0 <= b0 && a1 > b1;
        v = "MA" + c.a + " " + a1.toFixed(2) + " / MA" + c.b + " " + b1.toFixed(2) +
          (ok ? " · 本根上穿" : (a1 > b1 ? " · 已在上方" : " · 未上穿"));
      } else if (t === "highn") {
        var need3 = c.n + 1;
        if (n < need3) { push(k, null, short(need3)); return; }
        var hi = -1e9;
        for (i = n - c.n - 1; i < n - 1; i++) hi = Math.max(hi, kl[i].high);
        ok = last.close > hi;
        v = "今收 " + last.close.toFixed(2) + " / 前 " + c.n + " 日高 " + (hi > -1e8 ? hi.toFixed(2) : "—");
      } else if (t === "pullback") {
        var nn = c.n || 20, need4 = nn + 1;
        if (n < need4) { push(k, null, short(need4)); return; }
        var hh = -1e9;
        for (i = n - nn - 1; i < n; i++) hh = Math.max(hh, kl[i].high);
        var dd = hh > 0 ? (hh - last.close) / hh * 100 : null;
        ok = dd != null && dd <= c.max;
        v = "回撤 " + (dd == null ? "—" : dd.toFixed(1) + "%") + "（高 " + (hh > -1e8 ? hh.toFixed(2) : "—") + "）";
      } else if (t === "shrink") {
        if (!v5 || v5 <= 0) { push(k, null, "5 日均量缺失"); return; }
        ok = last.volume <= v5 * 0.8;
        v = "量 " + Math.round(last.volume) + " / 5 日均 " + Math.round(v5);
      } else if (t === "volup") {
        if (!v5 || v5 <= 0) { push(k, null, "5 日均量缺失"); return; }
        ok = last.volume >= v5 * (c.k || 1.2);
        v = "量/5 日均 " + (last.volume / v5).toFixed(2);
      } else if (t === "zt") {
        var need5 = 30;
        if (n < need5) { push(k, null, short(need5)); return; }
        var lim = limitPct((opt && opt.code) || "", (opt && opt.name) || "");
        var win = Math.min(n - 1, c.n || 25), ztAt = "";
        for (i = n - 1; i >= Math.max(1, n - 1 - win); i--) {
          if (isZtBar(kl[i], kl[i - 1], lim)) { ztAt = kl[i].date; break; }
        }
        ok = !!ztAt;
        v = ztAt ? "涨停日 " + ztAt : "近 " + win + " 日无涨停";
      } else if (t === "yang") {
        ok = last.close > last.open;
        v = (ok ? "阳线 " : "阴线 ") + last.open.toFixed(2) + "→" + last.close.toFixed(2);
      } else if (t === "flat") {
        var need6 = c.n + 1;
        if (n < need6) { push(k, null, short(need6)); return; }
        var fh = -1e9, fl = 1e9;
        for (i = n - 1 - c.n; i < n - 1; i++) { fh = Math.max(fh, kl[i].high); fl = Math.min(fl, kl[i].low); }
        var amp = fl > 0 ? (fh / fl - 1) * 100 : null;
        ok = amp != null && amp <= (c.max || 25);
        v = c.n + " 日振幅 " + (amp == null ? "—" : amp.toFixed(1) + "%");
      } else if (t === "lowpos") {
        if (n < 61) { push(k, null, short(61)); return; }
        var lh = -1e9, ll = 1e9;
        for (i = n - 61; i < n; i++) { lh = Math.max(lh, kl[i].high); ll = Math.min(ll, kl[i].low); }
        var band = lh - ll, pos = band > 0 ? (last.close - ll) / band : 0.5;
        ok = pos <= 0.45;
        v = "60 日分位 " + Math.round(pos * 100) + "%";
      } else if (t === "stab") {
        if (n < 6) { push(k, null, short(6)); return; }
        var got = "", j;
        for (j = n - 1; j >= n - 5; j--) {
          var bb2 = kl[j], bd = Math.abs(bb2.close - bb2.open), lw = Math.min(bb2.open, bb2.close) - bb2.low;
          if (lw >= Math.max(bd * 0.8, 0.01) && bb2.close >= bb2.low * 1.002) { got = kl[j].date; break; }
        }
        ok = !!got;
        v = got ? "下影出现在 " + got : "近 5 根无长下影";
      } else if (t === "board") {
        /* 结构条件：判据只有中枢几何（ZG/ZD/GG/DD）。
           拿不到结构就记「未判定」而不是判否——unjudged 不该被当成 miss 混进命中率。 */
        var st = structCache(kl, opt), pv = st && st.pivots;
        if (!pv || !pv.length) { push(k, null, "无中枢（结构未成立）"); return; }
        var bx = pv[pv.length - 1];
        var ZG = +bx.ZG, ZD = +bx.ZD, GG = +bx.GG, DD = +bx.DD;
        if (!(ZG > 0) || !(ZD > 0)) { push(k, null, "中枢上下沿缺失"); return; }
        var tl = c.tol || 0.005, px2 = last.close, wN = Math.min(n, 5), lo2 = 1e9, hi2 = -1e9;
        for (i = n - wN; i < n; i++) { lo2 = Math.min(lo2, kl[i].low); hi2 = Math.max(hi2, kl[i].high); }
        if (c.mode === "above") {
          ok = px2 >= ZG * (1 - tl);
          v = "收 " + px2.toFixed(2) + " / ZG " + ZG.toFixed(2) + "（" + ((px2 / ZG - 1) * 100).toFixed(1) + "%）";
        } else if (c.mode === "hold" || c.mode === "b3") {
          /* 回抽不破 ZG：近 5 根最低价都没跌回中枢（≥ZG×(1-tol)），且这 5 根里确实在 ZG 之上活动过。 */
          var floorP = ZG * (1 - tl);
          if (c.mode === "hold") {
            ok = lo2 >= floorP && hi2 > ZG && px2 > floorP;
            v = "ZG " + ZG.toFixed(2) + " · 近 " + wN + " 根低 " + lo2.toFixed(2)
              + (ok ? " · 未跌回中枢" : (lo2 < floorP ? " · 已跌回中枢内（低 " + lo2.toFixed(2) + "）" : " · 未在 ZG 上方活动"));
          } else {
            /* 三买：向上离开中枢之后的第一次回抽——低点贴到 ZG 附近但不跌回中枢。
               只判「低点 > ZG」而不管「有没有离开过 / 有没有贴到上沿」，会退化成和「回抽不破 ZG」
               同一套逻辑：636 用 232 个真实截断视角统计时抓到两者命中明细逐条一致（37 vs 34 只是 ±0.5% 边界差），
               等于两个名字一个判据。这里补齐原文三买的两个前提：先有离开段、再有不回中枢的回抽。 */
            var left = false, k2;
            for (k2 = Math.max(0, n - 21); k2 < n - wN; k2++) if (kl[k2].high > ZG * 1.01) { left = true; break; }
            var touch = lo2 <= ZG * (1 + 0.03);
            ok = left && touch && lo2 > ZG && px2 > ZG;
            v = "ZG " + ZG.toFixed(2) + " · 近 " + wN + " 根低 " + lo2.toFixed(2)
              + (left ? "" : " · 前 20 根未向上离开中枢")
              + (touch ? "" : " · 回踩未贴到上沿（>ZG+3%）")
              + (ok ? " · 三买成立（离开后回抽不回中枢）" : "");
          }
        } else if (c.mode === "in") {
          ok = px2 <= ZG * (1 + tl) && px2 >= ZD * (1 - tl);
          v = "中枢 " + ZD.toFixed(2) + "~" + ZG.toFixed(2) + " / 收 " + px2.toFixed(2);
        } else if (c.mode === "brk") {
          ok = px2 > ZG && kl[n - 2].close <= ZG * (1 + tl);
          v = "前收 " + kl[n - 2].close.toFixed(2) + " → 收 " + px2.toFixed(2) + " / ZG " + ZG.toFixed(2);
        } else if (c.mode === "up") {
          if (pv.length < 2) { push(k, null, "只有 1 座中枢（需 2 座才能判上移）"); return; }
          var bx0 = pv[pv.length - 2];
          ok = (+bx.ZG > +bx0.ZG) && (+bx.DD > +bx0.DD);
          v = "前一中枢 " + (+bx0.ZD).toFixed(2) + "~" + (+bx0.ZG).toFixed(2) + " → 本中枢 "
            + ZD.toFixed(2) + "~" + ZG.toFixed(2);
        } else { push(k, null, "未知结构条件"); return; }
      }
      push(k, ok, v);
    });
    var hard = checks.filter(function (x) { return x.ok !== null; });
    var okN = hard.filter(function (x) { return x.ok; }).length;
    var unsure = checks.length - hard.length;
    var pass = checks.length > 0 && okN === checks.length;
    var note;
    if (!checks.length) note = "没有解析出可执行条件";
    else if (pass) note = "命中 · 全部 " + checks.length + " 项通过";
    else note = "通过 " + okN + "/" + checks.length + (unsure ? " · " + unsure + " 项未判定" : "");
    return { key: key, name: name, pass: pass, score: checks.length ? Math.round(okN / checks.length * 100) : 0,
      checks: checks, note: note, custom: true };
  }

  function customSchedKey(id) { return "wf_sched_" + id; }


  /* ================= v1.60.349 书本战法 3—12（按书页操作分解逐条内置） =================
     统一口径（与 w1/w2 一致）：
       · 只用日线；opt 可带实时快照 quote 与竞价流水线 pipe，没有就记 ok:null（未判定）；
       · 判否即 miss；有未判定步骤 → candidate（候选，不算命中）；
       · 执行层 / 需人工看图 / 需逐笔明细的步骤记 kind:exec|manual|note，不产生命中。 */
  function maAt(kl, end, n) {
    if (!kl || end < 0 || end >= kl.length || !(n > 0)) return null;
    var s = 0, c = 0, i;
    for (i = Math.max(0, end - n + 1); i <= end; i++) { if (num(kl[i].close) != null) { s += kl[i].close; c++; } }
    return c >= Math.max(2, Math.floor(n * 0.8)) ? s / c : null;
  }
  function bodyOf(b) { return Math.abs(b.close - b.open); }
  function upWick(b) { return b.high - Math.max(b.open, b.close); }
  function dnWick(b) { return Math.min(b.open, b.close) - b.low; }
  function rngOf(b) { return Math.max(0, b.high - b.low); }
  function ampWin(kl, end, n) {
    var s = Math.max(0, end - n + 1), hi = -1e9, lo = 1e9, i;
    if (end < 0) return null;
    for (i = s; i <= end && i < kl.length; i++) { hi = Math.max(hi, kl[i].high); lo = Math.min(lo, kl[i].low); }
    return (lo > 0 && hi > -1e8) ? (hi / lo - 1) * 100 : null;
  }
  function posWin(kl, end, n, px) {
    var s = Math.max(0, end - n + 1), hi = -1e9, lo = 1e9, i;
    if (end < 0) return null;
    for (i = s; i <= end && i < kl.length; i++) { hi = Math.max(hi, kl[i].high); lo = Math.min(lo, kl[i].low); }
    var band = hi - lo;
    if (!(band > 0) || !isFinite(px)) return null;
    return (px - lo) / band;
  }
  function monthAgg(kl) {
    var out = [], cur = null, i, b, m;
    for (i = 0; i < (kl || []).length; i++) {
      b = kl[i]; m = String(b.date || "").slice(0, 7);
      if (!cur || cur.m !== m) {
        cur = { m: m, date: b.date, open: b.open, high: b.high, low: b.low, close: b.close, volume: b.volume || 0 };
        out.push(cur);
      } else {
        cur.high = Math.max(cur.high, b.high); cur.low = Math.min(cur.low, b.low);
        cur.close = b.close; cur.volume += (b.volume || 0); cur.date = b.date;
      }
    }
    return out;
  }
  function cciAt(bars, end, n) {
    n = n || 14;
    if (!bars || end < n - 1) return null;
    var tp = [], i, s = 0, md = 0;
    for (i = end - n + 1; i <= end; i++) tp.push((bars[i].high + bars[i].low + bars[i].close) / 3);
    for (i = 0; i < tp.length; i++) s += tp[i];
    var sma = s / tp.length;
    for (i = 0; i < tp.length; i++) md += Math.abs(tp[i] - sma);
    md /= tp.length;
    if (!(md > 0)) return null;
    return (tp[tp.length - 1] - sma) / (0.015 * md);
  }
  /* 判定收口：filter 步骤判否=miss，有未判定=candidate，全过=confirmed */
  function wfFin(key, nm, steps, extra) {
    var o = extra || {};
    var filters = steps.filter(function (x) { return x.kind === "filter"; });
    var judged = filters.filter(function (x) { return x.ok !== null; });
    var bad = judged.filter(function (x) { return !x.ok; });
    var un = filters.filter(function (x) { return x.ok === null; });
    var state = bad.length ? "miss" : (un.length ? "candidate" : "confirmed");
    var okN = judged.filter(function (x) { return x.ok; }).length;
    var note;
    if (!filters.length) { state = "info"; note = o.infoNote || "仅教材，不含日线判据"; }
    else if (state === "confirmed") note = o.okNote || ("全部 " + filters.length + " 步通过");
    else if (state === "candidate") note = "待判定：第 " + un.map(function (x) { return x.no; }).join("/") + " 步" + (o.unWhy ? "（" + o.unWhy + "）" : "");
    else note = "停在第 " + bad[0].no + " 步：" + bad[0].name;
    var r = {
      key: key, name: nm, pass: state === "confirmed", state: state, near: state === "candidate",
      score: filters.length ? Math.round(okN / filters.length * 100) : 0,
      steps: steps,
      checks: filters.map(function (x) { return { k: x.name, ok: x.ok, v: x.v, soft: false, step: x.no }; }),
      missingSteps: un.map(function (x) { return x.no; }), note: note
    };
    if (o.extra) Object.assign(r, o.extra);
    return r;
  }
  function wfShort(key, nm, msg) {
    return { key: key, name: nm, pass: false, state: "miss", near: false, score: 0,
      steps: [], checks: [], note: msg };
  }
  /* 战法6 暗语表（书 P15—P16 原样收录，只做查表，不当判据） */
  var CODEWORDS = {
    "111": "主动卖盘或预示下跌/更低买点；主动买盘预示即将拉升",
    "222": "代表某一机构，暗示单方面行动",
    "555": "无论买卖盘都预示即将上涨：卖盘是吸筹、买盘是有人接盘",
    "666": "卖单=主力出货暗示；买单=让各大机构留住股票",
    "777": "主力要吃货、筹码不够，多家机构共同买入；7777 信号更强烈",
    "888": "原为发财，现多为主力出货（发货）",
    "999": "某机构现金或筹码用光，让合作机构接手；9999 更强烈",
    "168": "低位是拉升大前兆；高位是放出的烟幕弹",
    "248": "碰上的都是恶人",
    "5858": "主力很可能做成长线牛股，走出慢牛",
    "6868": "在高位出现是不好的征兆",
    "123": "连续数字，一般是个股需要启动的暗示",
    "456": "连续数字，一般是个股需要启动的暗示",
    "789": "连续数字，一般是个股需要启动的暗示",
    "808": "代表跌停，卖二/三/四挂重叠单，请关系仓协助拉抬护盘",
    "158": "主力正处于建仓初期或中期"
  };
  function codeWord(n) { return CODEWORDS[String(n)] || ""; }

  /* ---- 战法3 天衣无缝 ---- */
  function evalW3(kl, opt) {
    var o = opt || {}, n = kl ? kl.length : 0, steps = [];
    if (n < 70) return wfShort("w3", "天衣无缝战法", "日线不足 70 根（需覆盖底部横盘段）");
    var lim = limitPct(o.code, o.name), i, zt = -1, kind = "";
    function st(no, nm, book, ok, v, kind2) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind2 || "filter" }; steps.push(x); return x; }
    for (i = n - 1; i >= Math.max(1, n - 6); i--) {
      var b = kl[i], p = kl[i - 1];
      var chg = (b.close / p.close - 1) * 100;
      if (chg < lim - 0.35) continue;
      var oneWord = (b.high - b.low) <= 0.011;
      var tWord = Math.abs(b.close - b.high) <= 0.011 && (b.low < b.close - 0.011);
      zt = i; kind = oneWord ? "一字板" : (tWord ? "T 字板" : "普通涨停"); break;
    }
    var flat = zt > 0 ? ampWin(kl, zt - 1, 20) : null;
    var pos = zt > 0 ? posWin(kl, zt - 1, 60, kl[zt - 1].close) : null;
    var s1 = zt < 0 ? false : ((flat != null && pos != null) ? (flat <= 30 && pos <= 0.45) : null);
    st(1, "底部横盘震荡", "启动前处于底部横盘震荡阶段", s1,
      zt < 0 ? "近 6 日无一字/T 字涨停，前置条件无从判" :
        "涨停前 20 日振幅 " + flat.toFixed(1) + "% · 60 日分位 " + Math.round(pos * 100) + "%");
    var prevHi = -1e9;
    if (zt > 0) for (i = Math.max(0, zt - 20); i < zt; i++) prevHi = Math.max(prevHi, kl[i].high);
    var brk = zt < 0 ? false : (kind !== "普通涨停" && kl[zt].close > prevHi);
    st(2, "一字/T 字板突破区间", "一字板或 T 字板突破震荡区间", brk,
      zt < 0 ? "近 6 日无一字/T 字涨停" : kind + " · 收 " + kl[zt].close.toFixed(2) + " / 前 20 日高 " + (prevHi > -1e8 ? prevHi.toFixed(2) : "—") +
        (brk ? "" : "（未同时满足一字/T 字与突破前高）"));
    var volOk = null, volTxt = "无涨停日";
    if (zt > 0) {
      var vz = kl[zt].volume, vp = kl[zt - 1].volume;
      if (kind === "一字板") { volOk = vz <= vp; volTxt = "一字板量 " + Math.round(vz) + " / 前日 " + Math.round(vp) + (volOk ? "（缩量）" : "（未缩量）"); }
      else { volOk = vz <= vp * 3; volTxt = kind + "量 " + Math.round(vz) + " / 前日 " + Math.round(vp) + "（" + (vz / vp).toFixed(2) + " 倍，" + (volOk ? "未放巨量" : "超 3 倍巨量") + "）"; }
    }
    st(3, "当日量能", "一字板需缩量；T 字板可略放大但不能是前日 3 倍以上巨量", volOk, volTxt);
    var nv = null, nvTxt = "次日尚未走出";
    if (zt >= 0 && zt < n - 1) {
      var v2 = kl[zt + 1].volume;
      nv = v2 <= kl[zt].volume * 3;
      nvTxt = "次日量 " + Math.round(v2) + " / 涨停日 " + Math.round(kl[zt].volume) + "（" + (v2 / kl[zt].volume).toFixed(2) + " 倍）";
    }
    st(4, "次日量不宜过大", "次日成交量不宜过大（3 倍以上为巨量、说明分歧）", nv, nvTxt);
    var gap = null, gapTxt = "次日尚未走出";
    if (zt >= 0 && zt < n - 1) {
      gap = (kl[zt + 1].open / kl[zt].close - 1) * 100;
      gapTxt = "次日开盘 " + gap.toFixed(2) + "%（书：2%~5% 最理想）";
    }
    st(5, "次日高开 2%~5%", "次日开盘高开 2%~5% 最理想", gap == null ? null : (gap >= 2 && gap <= 5), gapTxt);
    st(6, "买入执行", "次日高开区间内买入，跌破一字板最低价止损", null, "执行层，引擎不代判", "exec");
    return wfFin("w3", "天衣无缝战法", steps, { extra: { ztDate: zt >= 0 ? kl[zt].date : "", kind: kind, gap: gap } });
  }

  /* ---- 战法4 反包上影 ---- */
  function evalW4(kl, opt) {
    var n = kl ? kl.length : 0, steps = [];
    if (n < 40) return wfShort("w4", "反包上影战法", "日线不足 40 根");
    var i, h = -1, best = null;
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    for (i = n - 1; i >= n - 6 && i >= 1; i--) {
      var b = kl[i], bd = bodyOf(b), rg = rngOf(b), uw = upWick(b), dw = dnWick(b);
      if (rg > 0 && bd <= rg * 0.35 && uw >= Math.max(bd * 2, rg * 0.5) && dw <= rg * 0.15) { h = i; best = { bd: bd, uw: uw, dw: dw, rg: rg }; break; }
    }
    st(1, "倒锤线", "实体较短、上影线很长、下影线没有或很短", h >= 0,
      h >= 0 ? kl[h].date + " 实体 " + best.bd.toFixed(2) + " / 上影 " + best.uw.toFixed(2) + " / 下影 " + best.dw.toFixed(2)
        : "近 6 根无倒锤线（实体≤区间 35%、上影≥实体 2 倍且≥区间 50%、下影≤区间 15%）");
    var covered = null, cTxt = "无倒锤线";
    if (h >= 0) {
      covered = false;
      for (i = h + 1; i < n; i++) { if (kl[i].close >= kl[h].high) { covered = true; cTxt = kl[i].date + " 收 " + kl[i].close.toFixed(2) + " ≥ 上影高点 " + kl[h].high.toFixed(2) + "（吞没）"; break; } }
      if (!covered) cTxt = "倒锤线后尚未有收盘吞没上影高点 " + kl[h].high.toFixed(2);
    }
    st(2, "反包上影线", "次日或随后几日重新拉起，吞没倒锤线上影", covered, cTxt);
    var m5 = maAt(kl, n - 1, 5), m10 = maAt(kl, n - 1, 10), m20 = maAt(kl, n - 1, 20);
    var bull = (m5 != null && m10 != null && m20 != null) ? (m5 > m10 && m10 > m20) : null;
    st(3, "均线多头排列", "均线呈现多头排列（本引擎取 5/10/20）", bull,
      (m5 == null || m10 == null || m20 == null) ? "均线数据不足" :
        "MA5 " + m5.toFixed(2) + " / MA10 " + m10.toFixed(2) + " / MA20 " + m20.toFixed(2));
    var bot = null, botTxt = "无倒锤线";
    if (h >= 0) {
      var pos = posWin(kl, h, 60, kl[h].close);
      var hi20 = -1e9;
      for (i = Math.max(0, h - 20); i < h; i++) hi20 = Math.max(hi20, kl[i].high);
      var brk = kl[n - 1].close > hi20;
      bot = (pos != null) ? (pos <= 0.5 || brk) : null;
      botTxt = "倒锤线 60 日分位 " + (pos == null ? "—" : Math.round(pos * 100) + "%") + (brk ? " · 已突破前 20 日高" : "");
    }
    st(4, "底部/刚突破底部区间", "出现在底部或股价刚突破底部区间", bot, botTxt);
    st(5, "买入执行", "反包当日或次日买入，跌破倒锤线最低价止损", null,
      h >= 0 ? "止损参考：倒锤线最低价 " + kl[h].low.toFixed(2) : "执行层，引擎不代判", "exec");
    return wfFin("w4", "反包上影战法", steps, { extra: { hammerDate: h >= 0 ? kl[h].date : "", hammerLow: h >= 0 ? kl[h].low : null } });
  }

  /* ---- 战法5 双均线完整操盘体系 ---- */
  function evalW5(kl, opt) {
    var n = kl ? kl.length : 0, steps = [];
    if (n < 40) return wfShort("w5", "双均线完整操盘体系", "日线不足 40 根");
    var i, cross = -1;
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    for (i = n - 1; i >= n - 5 && i >= 1; i--) {
      var a0 = maAt(kl, i - 1, 5), b0 = maAt(kl, i - 1, 20), a1 = maAt(kl, i, 5), b1 = maAt(kl, i, 20);
      if (a0 == null || b0 == null || a1 == null || b1 == null) continue;
      if (a0 <= b0 && a1 > b1) { cross = i; break; }
    }
    st(1, "5 日线上穿 20 日线", "5 日均线上穿 20 日均线，加入自选", cross >= 0,
      cross >= 0 ? kl[cross].date + " 金叉（MA5 " + maAt(kl, cross, 5).toFixed(2) + " > MA20 " + maAt(kl, cross, 20).toFixed(2) + "）" : "近 5 日无 5/20 金叉");
    var c2 = null, c2Txt = "无金叉";
    if (cross >= 0) {
      if (cross >= n - 1) c2Txt = "金叉即末根，次日未走出";
      else { c2 = kl[cross + 1].close > kl[cross].close; c2Txt = "次日收 " + kl[cross + 1].close.toFixed(2) + " / 金叉日收 " + kl[cross].close.toFixed(2) + (c2 ? "（高于）" : "（未高于）"); }
    }
    st(2, "次日收盘高于金叉日", "次日收盘价要高于金叉当天 K 线收盘价", c2, c2Txt);
    var m20 = maAt(kl, n - 1, 20), m20p = maAt(kl, n - 6, 20), slope = null;
    if (m20 != null && m20p != null && m20p > 0) slope = (m20 / m20p - 1) * 100;
    var dir = null, dirTxt = "MA20 数据不足";
    if (slope != null) {
      if (slope > 0.05) { dir = true; dirTxt = "20 日线向上（+" + slope.toFixed(2) + "%，书中胜率较高）"; }
      else if (slope >= -0.05) { dir = true; dirTxt = "20 日线走平（" + slope.toFixed(2) + "%，书中胜率一般）"; }
      else { dir = false; dirTxt = "20 日线向下（" + slope.toFixed(2) + "%，书中胜率很低）"; }
    }
    st(3, "20 日线方向", "向上胜率高、走平一般、向下很低", dir, dirTxt);
    var dayNo = cross >= 0 ? (n - 1 - cross + 1) : null;
    st(4, "第三天介入", "满足前两条后选择第三天介入", null,
      dayNo == null ? "无金叉" : "金叉后第 " + dayNo + " 个交易日" + (dayNo === 3 ? "（就是书上的第三天）" : ""), "exec");
    var last = kl[n - 1], m5 = maAt(kl, n - 1, 5);
    st(5, "出局规则", "短线盈利 5%~10% 或跌破 5 日均线即出局", null,
      "出局线：MA5 " + (m5 == null ? "—" : m5.toFixed(2)) + " · 目标 +5% " + (last.close * 1.05).toFixed(2) + " / +10% " + (last.close * 1.10).toFixed(2), "exec");
    return wfFin("w5", "双均线完整操盘体系", steps, { extra: { crossDate: cross >= 0 ? kl[cross].date : "", ma20Slope: slope } });
  }

  /* ---- 战法6 成交明细暗语（教材内置，日线不判） ---- */
  function evalW6(kl, opt) {
    var steps = [];
    function st(no, nm, book, v, kind) { var x = { no: no, name: nm, book: book, ok: null, v: v, kind: kind || "manual" }; steps.push(x); return x; }
    st(1, "逐笔成交明细", "暗语藏在成交明细里，需要逐笔（分时明细）数据", "日线 OHLCV 没有逐笔成交，本步在 App 内无法判定（不猜、不编）");
    st(2, "暗语查表", "111/222/555/666/777/888/999/168/248/5858/6868/123/456/789/808/158",
      "已内置 16 条暗语，可在下方查表；111=卖盘或下跌/买盘即拉升 · 777/7777=主力吃货 · 888=现多为出货 · 999=机构筹码用光换手 · 168=低位拉升前兆/高位烟幕弹 · 5858=慢牛 · 6868=高位不祥 · 123/456/789=启动暗示 · 808=跌停护盘 · 158=建仓初中期");
    st(3, "位置判读", "168 低位是前兆、高位是烟幕弹；888 高位多为主力出货", "需人工结合分时与位置判断");
    st(4, "买入执行", "需结合分时与位置人工判断，引擎不代判", "执行层", "exec");
    return { key: "w6", name: "成交明细识别庄家暗语", pass: false, state: "info", near: false, score: 0,
      steps: steps, checks: [], note: "教材 + 查表（需逐笔明细，日线无法判定）" };
  }

  /* ---- 战法7 蛟龙出海 ---- */
  function evalW7(kl, opt) {
    var o = opt || {}, n = kl ? kl.length : 0, steps = [];
    if (n < 70) return wfShort("w7", "蛟龙出海涨停战法", "日线不足 70 根");
    var lim = limitPct(o.code, o.name), i, zt = -1;
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    for (i = n - 1; i >= Math.max(1, n - 10); i--) { if (isZtBar(kl[i], kl[i - 1], lim)) { zt = i; break; } }
    var amp = zt > 0 ? ampWin(kl, zt - 1, 20) : null;
    var m20 = maAt(kl, n - 1, 20), m20p = maAt(kl, n - 6, 20);
    var down = (m20 != null && m20p != null) ? (m20 < m20p) : null;
    var s1 = zt < 0 ? false : ((amp != null) ? (amp <= 30 || down === true) : null);
    st(1, "盘整后期/下跌后", "下跌趋势或盘整阶段后期", s1,
      zt < 0 ? "近 10 日无涨停，前置条件无从判" : "涨停前 20 日振幅 " + amp.toFixed(1) + "%" + (down === true ? " · MA20 下行" : ""));
    var s2 = null, s2Txt = "无涨停日";
    if (zt > 1) {
      var v3 = 0, c = 0, v20 = avgVol(kl, zt - 1, 20), pb = kl[zt - 1];
      for (i = Math.max(0, zt - 3); i < zt; i++) { v3 += kl[i].volume; c++; }
      var v3a = c ? v3 / c : null;
      var tiny = rngOf(pb) > 0 ? (bodyOf(pb) / rngOf(pb) <= 0.4 && (rngOf(pb) / pb.close) * 100 <= 3.5) : false;
      s2 = (v3a != null && v20) ? (v3a <= v20 * 0.75 && tiny) : null;
      s2Txt = "涨停前 3 日均量 " + Math.round(v3a) + " / 20 日均 " + Math.round(v20) + "（" + (v20 ? (v3a / v20).toFixed(2) : "—") + " 倍）· 前一根" + (tiny ? "小实体整理" : "实体偏大");
    }
    st(2, "涨停前地量+小实体", "涨停前出现地量结构 + 实体很小的整理 K 线", s2, s2Txt);
    var s3 = null, s3Txt = "无涨停日";
    if (zt > 0) {
      var a5 = maAt(kl, zt, 5), a10 = maAt(kl, zt, 10), a30 = maAt(kl, zt, 30);
      var b5 = maAt(kl, zt - 1, 5), b10 = maAt(kl, zt - 1, 10), b30 = maAt(kl, zt - 1, 30);
      if (a5 != null && a10 != null && a30 != null && b5 != null && b10 != null && b30 != null) {
        var above = (kl[zt].close > a5) + (kl[zt].close > a10) + (kl[zt].close > a30);
        var below = (kl[zt - 1].close < b5) + (kl[zt - 1].close < b10) + (kl[zt - 1].close < b30);
        var mx = Math.max(a5, a10, a30), mn = Math.min(a5, a10, a30);
        var stick = mn > 0 ? (mx / mn - 1) * 100 : 999;
        s3 = above === 3 && below >= 2 && stick <= 6;
        s3Txt = "收盘站上 " + above + "/3 条 · 前一根在 " + below + "/3 条下方 · 三线粘合度 " + stick.toFixed(1) + "%";
      }
    }
    st(3, "大阳穿过 3 条均线", "5/10/30 均线粘合或金叉，一根大阳向上穿过 3 条均线", s3, s3Txt);
    var s4 = null, s4Txt = "无涨停日";
    if (zt > 0) {
      var c5 = maAt(kl, zt, 5), c10 = maAt(kl, zt, 10), c30 = maAt(kl, zt, 30);
      s4 = (c5 != null && c10 != null && c30 != null) ? (kl[zt].close > Math.max(c5, c10, c30)) : null;
      s4Txt = "涨停日收 " + kl[zt].close.toFixed(2) + " / MA5 " + (c5 == null ? "—" : c5.toFixed(2)) + " · MA10 " + (c10 == null ? "—" : c10.toFixed(2)) + " · MA30 " + (c30 == null ? "—" : c30.toFixed(2));
    }
    st(4, "收盘站上 3 条均线", "收盘价站于这 3 条均线上方", s4, s4Txt);
    var up = null, upTxt = "均线数据不足";
    if (m20 != null && m20p != null && m20p > 0) {
      var sl = (m20 / m20p - 1) * 100;
      up = sl >= -0.5;
      upTxt = "MA20 斜率 " + sl.toFixed(2) + "%" + (up ? "（上行/走平）" : "（下行）");
    }
    st(5, "均线系统方向", "上行或即将上行，或者平走", up, upTxt);
    st(6, "买入执行", "大阳当日/次日买入，跌破大阳线最低价止损", null,
      zt >= 0 ? "止损参考：大阳线最低价 " + kl[zt].low.toFixed(2) : "执行层，引擎不代判", "exec");
    return wfFin("w7", "蛟龙出海涨停战法", steps, { okNote: "蛟龙出海成立 · 涨停日 " + (zt >= 0 ? kl[zt].date : ""), extra: { ztDate: zt >= 0 ? kl[zt].date : "" } });
  }

  /* ---- 战法8 一字形态涨停 ---- */
  function evalW8(kl, opt) {
    var o = opt || {}, n = kl ? kl.length : 0, steps = [];
    if (n < 70) return wfShort("w8", "一字形态涨停战法", "日线不足 70 根");
    var lim = limitPct(o.code, o.name), i, zt = -1;
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    for (i = n - 1; i >= Math.max(1, n - 4); i--) {
      var b = kl[i], p = kl[i - 1];
      if ((b.close / p.close - 1) * 100 >= lim - 0.35 && (b.high - b.low) <= 0.011) { zt = i; break; }
    }
    st(1, "一字涨停", "涨停价开盘且全天封住，开=高=低=收", zt >= 0,
      zt >= 0 ? kl[zt].date + " 一字 " + kl[zt].close.toFixed(2) : "近 4 日无一字涨停");
    var pos = zt > 0 ? posWin(kl, zt, 60, kl[zt].close) : null;
    st(2, "低价区域", "以低价区域一字涨停为主", pos == null ? null : pos <= 0.35,
      pos == null ? "无一字涨停，未判定" : "60 日分位 " + Math.round(pos * 100) + "%");
    var amp = zt > 0 ? ampWin(kl, zt - 1, 20) : null;
    st(3, "前期充分蓄势", "长期下跌后在低位充分蓄势调整", amp == null ? null : amp <= 30,
      amp == null ? "无一字涨停，未判定" : "涨停前 20 日振幅 " + amp.toFixed(1) + "%");
    st(4, "非高位", "高位出现该形态谨防诱多出货", pos == null ? null : pos <= 0.7,
      pos == null ? "无一字涨停，未判定" : (pos <= 0.7 ? "未处高位" : "60 日分位 " + Math.round(pos * 100) + "%（高位，防诱多）"));
    st(5, "买入执行", "次日不破一字板最低价可持有，破位走", null,
      zt >= 0 ? "防守线：一字板最低价 " + kl[zt].low.toFixed(2) : "执行层，引擎不代判", "exec");
    return wfFin("w8", "一字形态涨停战法", steps, { extra: { ztDate: zt >= 0 ? kl[zt].date : "" } });
  }

  /* ---- 战法9 飞雁开路 ---- */
  function evalW9(kl, opt) {
    var o = opt || {}, n = kl ? kl.length : 0, steps = [];
    if (n < 70) return wfShort("w9", "飞雁开路战法", "日线不足 70 根");
    var lim = limitPct(o.code, o.name), i, zt = -1;
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    for (i = n - 2; i >= Math.max(1, n - 16); i--) { if (isZtBar(kl[i], kl[i - 1], lim)) { zt = i; break; } }
    var m5 = zt > 0 ? maAt(kl, zt, 5) : null, m10 = zt > 0 ? maAt(kl, zt, 10) : null, m20 = zt > 0 ? maAt(kl, zt, 20) : null;
    var bull = (m5 != null && m10 != null && m20 != null) ? (m5 > m10 && m10 > m20) : null;
    st(1, "涨停大阳+均线多头", "收出涨停大阳线，均线呈现多头排列", zt < 0 ? false : bull,
      zt < 0 ? "近 15 日无涨停" : "涨停日 " + kl[zt].date + (bull ? " · 均线多头" : " · 均线非多头"));
    var calm = null, cTxt = "无整理段";
    if (zt >= 0 && zt < n - 2) {
      /* v1.60.357：书页是「整理期间涨跌幅不大（±3% 上下）」。旧版一根超 3% 就整段否决，
         真实数据 21,616 个切片里「涨停 + 全部 ±3% 内」只有 181 次、与后面突破同日出现 0 次
         （洗盘常有一根 4%~5% 的诱空/回抽）。现改：允许 1 根超 ±3%，但任何一根超 ±5% 仍否决。 */
      var bad3 = 0, bad5 = 0, badTxt = "";
      for (i = zt + 1; i < n - 1; i++) {
        var ch = (kl[i].close / kl[i - 1].close - 1) * 100;
        if (Math.abs(ch) > 5) { bad5++; badTxt = kl[i].date + " 收涨跌 " + ch.toFixed(2) + "%（超 ±5%）"; break; }
        if (Math.abs(ch) > 3) { bad3++; if (!badTxt) badTxt = kl[i].date + " 收涨跌 " + ch.toFixed(2) + "%（超 ±3%）"; }
      }
      calm = (bad5 === 0 && bad3 <= 1);
      cTxt = bad5 ? badTxt : (calm
        ? ("整理 " + (n - 2 - zt) + " 根" + (bad3 ? "，其中 1 根超 ±3%（" + badTxt + "）仍在容忍内" : "，收盘涨跌幅都在 ±3% 内"))
        : (badTxt + "，且已有 " + bad3 + " 根超 ±3%"));
    }
    st(2, "整理期涨跌幅≤±3%", "整理期间收盘涨跌幅不大（±3% 之间；允许 1 根 ≤±5% 的回抽，超 ±5% 即否决）", calm, cTxt);
    var shrink = null, shTxt = "无整理段";
    if (zt >= 0 && zt < n - 1) {
      var sv = 0, c = 0;
      for (i = zt + 1; i < n; i++) { sv += kl[i].volume; c++; }
      var va = c ? sv / c : null;
      shrink = (va != null && kl[zt].volume > 0) ? (va <= kl[zt].volume * 0.75) : null;
      shTxt = "整理均量 " + Math.round(va) + " / 涨停日 " + Math.round(kl[zt].volume) + "（" + (kl[zt].volume ? (va / kl[zt].volume).toFixed(2) : "—") + " 倍）";
    }
    st(3, "整理期缩量", "整理期间成交量明显萎缩", shrink, shTxt);
    var last = kl[n - 1], prev = kl[n - 2];
    var chg1 = (last.close / prev.close - 1) * 100;
    var hiSeg = -1e9, vseg = 0, cseg = 0;
    if (zt >= 0) {
      for (i = zt + 1; i < n - 1; i++) { hiSeg = Math.max(hiSeg, kl[i].high); vseg += kl[i].volume; cseg++; }
    }
    var vsegA = cseg ? vseg / cseg : null;
    var brk2 = (zt >= 0 && hiSeg > -1e8) ? (last.close > hiSeg) : null;
    /* v1.60.356：书页是「再次涨停或大阳线」；实测全年 4,050 次窗口里 5% 门槛下该步 0 成立，
       4% 才算「大阳」的通行口径（涨停仍优先）。 */
    var strong = (last.close > last.open && chg1 >= 4) || isZtBar(last, prev, lim);
    var volUp = (vsegA && last.volume >= vsegA * 1.3);
    st(4, "再次突破放量", "再次涨停或大阳线突破调整区间，成交量相对放大", zt < 0 ? null : (brk2 && strong && volUp),
      zt < 0 ? "无涨停日，未判定" : "收 " + last.close.toFixed(2) + (brk2 ? " > 区间高 " + hiSeg.toFixed(2) : " ≤ 区间高 " + hiSeg.toFixed(2)) +
        " · 涨 " + chg1.toFixed(2) + "% · 量/整理均 " + (vsegA ? (last.volume / vsegA).toFixed(2) : "—"));
    st(5, "买入执行", "突破当日买入，跌回整理区间下沿止损", null, "执行层，引擎不代判", "exec");
    return wfFin("w9", "飞雁开路战法", steps, { okNote: "飞雁开路成立 · 突破日 " + last.date, extra: { ztDate: zt >= 0 ? kl[zt].date : "" } });
  }

  /* ---- 战法10 竞价涨停选股器（书页四项 + 用户流水线） ---- */
  /* ---- 战法10 竞价涨停选股器（书 P23—P24 原样口径） ----
     书页只给四条选股条件 + 两句操作：
       条件：涨幅 3%~5% / 量比 5 以上 / 流通股 10 亿股以下 / 外盘大于内盘（都是 9:25 竞价快照口径）
       操作：i问财 搜四条 → 加自选、按题材与形态优中选优 → 选出最具涨停基因的分仓买入
     时间窗：9:25—9:30 集合竞价向连续竞价转换的 5 分钟。
     用户扩展口径（非书页，只作对照与流水线用，不混进书页四条）：9:15—9:20 涨停试盘、9:25 高开 1%~5%、
       量比 1~5 / 额 100~6000 万 / 手数 3000~50000、图形细筛。 */
  function evalW10(kl, opt) {
    var o = opt || {}, q = o.quote || null, pp = o.pipe || null, n = kl ? kl.length : 0, steps = [];
    if (n < 30) return wfShort("w10", "竞价涨停选股器", "日线不足 30 根");
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    /* 书页第 1 条：涨幅 3%~5%（竞价现价对昨收） */
    var chg = (q && isFinite(q.pre) && q.pre > 0 && isFinite(q.price)) ? (q.price / q.pre - 1) * 100 : null;
    st(1, "涨幅 3%~5%", "涨幅 3%~5%：低于 3% 说明当天多方竞价资金力量较弱，高于 5% 风险收益比不高",
      chg == null ? null : (chg >= 3 && chg <= 5),
      chg == null ? "无竞价快照 → 未判定" : ("竞价涨幅 " + chg.toFixed(2) + "%" + (chg < 3 ? "（<3%，多方偏弱）" : chg > 5 ? "（>5%，上方空间不足）" : "")));
    /* 书页第 2 条：量比 5 以上 */
    var vr = (q && isFinite(q.vr) && q.vr > 0) ? q.vr : null;
    st(2, "量比 5 以上", "量比在 5 以上：竞价成交量比过去放大 5 倍之多，表明此时有大资金流入",
      vr == null ? null : vr >= 5,
      vr == null ? "无竞价快照 → 未判定" : ("量比 " + vr.toFixed(2) + (vr < 5 ? "（<5，未见大资金）" : "（≥5，有大资金流入）")));
    /* 书页第 3 条：流通股 10 亿股以下（书上是股数，不是市值 —— 用流通市值/现价折回亿股） */
    var fcap = (q && isFinite(q.floatCapYi) && q.floatCapYi > 0) ? q.floatCapYi : null;
    var px = (q && isFinite(q.price) && q.price > 0) ? q.price : null;
    var fsh = (fcap != null && px != null) ? fcap / px : null;
    st(3, "流通股 10 亿股以下", "流通股 10 亿股以下：盘子太大非常难以拉动，捉妖股不选市值太大的",
      fsh == null ? null : fsh <= 10,
      fsh == null ? "无流通市值/现价 → 未判定" : ("流通股约 " + fsh.toFixed(2) + " 亿股（流通市值 " + fcap.toFixed(0) + " 亿 ÷ " + px.toFixed(2) + "）" + (fsh > 10 ? "，盘子偏大" : "")));
    /* 书页第 4 条：外盘大于内盘 */
    var oi = (q && isFinite(q.outer) && isFinite(q.inner) && q.inner > 0) ? q.outer / q.inner : null;
    st(4, "外盘大于内盘", "外盘大于内盘：外盘代表主动涨价买入，说明买气旺盛、拉升力量明显",
      oi == null ? null : oi > 1,
      oi == null ? "无外盘/内盘 → 未判定" : ("外/内 " + oi.toFixed(2) + (oi > 1 ? "（买气旺）" : "（内盘更大）")));
    /* 扩展：图形与指标细筛（书页只写「按题材、形态优中选优」，这里落成可判的六条） */
    var last = kl[n - 1], prev = kl[n - 2];
    var body = bodyOf(last), upper = upWick(last), rg = rngOf(last);
    var v5 = avgVol(kl, n - 2, 5);
    var lvr = (v5 && v5 > 0) ? last.volume / v5 : null;
    var chgBar = prev.close > 0 ? (last.close / prev.close - 1) * 100 : null;
    var why = [];
    var hi60 = -1e9, j;
    for (j = Math.max(0, n - 60); j < n; j++) hi60 = Math.max(hi60, kl[j].high);
    var near = hi60 > 0 ? (hi60 / last.close - 1) * 100 : 99;
    if (near <= 3 && upper >= Math.max(body, 0.01) * 1.5 && last.close < last.open) why.push("贴 60 日高 " + near.toFixed(1) + "% 且长上影收阴（上涨遇阻）");
    if (lvr != null && chgBar != null && lvr >= 1.8 && chgBar < 1) why.push("放量滞涨（量 " + lvr.toFixed(2) + " 倍 5 日均量、涨 " + chgBar.toFixed(2) + "%）");
    for (j = Math.max(n - 3, 1); j < n; j++) {
      var b2 = kl[j], bd2 = Math.abs(b2.close - b2.open) || 1e-6, uw2 = b2.high - Math.max(b2.open, b2.close);
      if (uw2 >= bd2 * 2 && uw2 >= b2.high * 0.03 && b2.close < b2.open) { why.push(b2.date + " 上影 " + (uw2 / b2.high * 100).toFixed(1) + "% 且收阴（上方抛压）"); break; }
    }
    if (n >= 4 && +kl[n - 3].volume > +kl[n - 2].volume && +kl[n - 2].volume > +kl[n - 1].volume) why.push("量能三日递减（多方减缓）");
    if (n >= 4) {
      var c1 = (kl[n - 3].close / kl[n - 4].close - 1) * 100, c2 = (kl[n - 2].close / kl[n - 3].close - 1) * 100, c3 = (kl[n - 1].close / kl[n - 2].close - 1) * 100;
      if (c1 > c2 && c2 > c3 && c3 < 2) why.push("涨幅三日收窄至 " + c3.toFixed(2) + "%（多方减缓）");
    }
    var m5 = 0;
    for (j = n - 5; j < n; j++) m5 += +kl[j].close;
    m5 = m5 / 5;
    if (last.close < m5) why.push("收盘 " + last.close.toFixed(2) + " 跌破 5 日线 " + m5.toFixed(2));
    /* 书页操作第 1 步（选完之后的动作） */
    st(5, "题材/形态优中选优", "把选出的股票加到自选，根据题材、形态优中选优，找出最具涨停基因的股票", null,
      "人工作业：同一题材里挑最先启动、形态最干净的那只；引擎只把候选按题材归堆", "ref");
    st(6, "分仓买入", "找出最具涨停基因的股票分仓买入", null, "执行层，引擎不代判（书页：分仓，不一把梭）", "exec");
    /* 扩展口径（非书页）：9:15 试盘 / 9:25 高开 1%~5% / 机构特征三阈值 */
    var trial = pp && (pp.trial === true || pp.trial === false) ? pp.trial : null;
    var gap = (q && isFinite(q.pre) && q.pre > 0 && isFinite(q.open)) ? (q.open / q.pre - 1) * 100 : null;
    var amt = (q && isFinite(q.amtWan) && q.amtWan > 0) ? q.amtWan : null;
    var hands = (q && isFinite(q.volHands) && q.volHands > 0) ? q.volHands : null;
    var gOk = gap == null ? null : (gap >= 1 && gap <= 5);
    var vOk = vr == null ? null : (vr >= 1 && vr <= 5);
    var aOk = amt == null ? null : (amt >= 100 && amt <= 6000);
    var hOk = hands == null ? null : (hands >= 3000 && hands <= 50000);
    var pAll = (gOk === false || vOk === false || aOk === false || hOk === false) ? false
      : ((gOk === true && vOk === true && aOk === true && hOk === true) ? true : null);
    var bookOk = (chg != null && chg >= 3 && chg <= 5) && (vr != null && vr >= 5) && (fsh != null && fsh <= 10) && (oi != null && oi > 1);
    return wfFin("w10", "竞价涨停选股器", steps, {
      unWhy: "竞价快照未采集（9:25 才有），日线判不了竞价口径",
      extra: {
        gap: gap,
        pipe: { ok: pAll, gap: gap, vr: vr, amtWan: amt, volHands: hands, trial: trial,
          gapOk: gOk, vrOk: vOk, amtOk: aOk, handsOk: hOk },
        book: { chg: chg, vr: vr, floatSharesYi: fsh, floatCapYi: fcap, outerInner: oi, allOk: bookOk, shapeOk: why.length === 0 }
      }
    });
  }

  /* ---- 战法11 龙回头 ---- */
  function evalW11(kl, opt) {
    var o = opt || {}, n = kl ? kl.length : 0, steps = [];
    if (n < 70) return wfShort("w11", "龙回头战法", "日线不足 70 根");
    var lim = limitPct(o.code, o.name), i, ztN = 0, lastZt = -1;
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    for (i = Math.max(1, n - 60); i < n; i++) if (isZtBar(kl[i], kl[i - 1], lim)) { ztN++; lastZt = i; }
    st(1, "龙头股", "完成几个超短期上涨阶段（本引擎按 60 日内 ≥2 个涨停计）", ztN >= 2,
      "近 60 日涨停 " + ztN + " 个" + (lastZt >= 0 ? "（最近 " + kl[lastZt].date + "）" : ""));
    var hi = -1e9, hiIdx = -1;
    for (i = Math.max(0, n - 40); i < n; i++) if (kl[i].high > hi) { hi = kl[i].high; hiIdx = i; }
    var lo = 1e9, loIdx = -1;
    for (i = hiIdx + 1; i < n; i++) if (kl[i].low < lo) { lo = kl[i].low; loIdx = i; }
    var drop = (hi > 0 && lo > 0) ? (1 - lo / hi) * 100 : null;
    st(2, "高位遇阻回调", "高位遇阻后回调（回落 15%~40%）", drop == null ? null : (drop >= 15 && drop <= 40),
      drop == null ? "高点后无回调段" : "自 " + kl[hiIdx].date + " 高 " + hi.toFixed(2) + " 回落 " + drop.toFixed(1) + "%");
    var sup = null, supTxt = "无回调低点";
    if (loIdx > 0) {
      var m10 = maAt(kl, loIdx, 10);
      var nearMa = (m10 != null) ? Math.abs(lo / m10 - 1) * 100 <= 2.5 : false;
      var volHi = -1e9, volPx = null;
      for (i = Math.max(0, loIdx - 30); i < loIdx; i++) if (kl[i].volume > volHi) { volHi = kl[i].volume; volPx = kl[i].close; }
      var nearVol = (volPx != null) ? Math.abs(lo / volPx - 1) * 100 <= 5 : false;
      var gapNear = false;
      for (i = Math.max(1, loIdx - 10); i <= loIdx; i++) if (kl[i].low > kl[i - 1].high && Math.abs(lo / kl[i - 1].high - 1) * 100 <= 6) { gapNear = true; break; }
      sup = nearMa || nearVol || gapNear;
      supTxt = "低点 " + lo.toFixed(2) + (nearMa ? " · 贴 MA10 " + m10.toFixed(2) : "") + (nearVol ? " · 落在前期放量位 " + volPx.toFixed(2) : "") + (gapNear ? " · 缺口附近" : "") + (sup ? "" : "（未获得支撑）");
    }
    st(3, "重要支撑位", "前期放量波动位 / 缺口 / 均线附近", sup, supTxt);
    var shrinkSmall = null, ssTxt = "近 3 根无缩量小实体带下影";
    if (loIdx > 0) {
      for (i = n - 1; i >= Math.max(loIdx, n - 3); i--) {
        var b = kl[i], bd = bodyOf(b), dw = dnWick(b), rg = rngOf(b);
        var v5 = avgVol(kl, i - 1, 5);
        if (v5 && b.volume <= v5 * 0.85 && rg > 0 && bd <= rg * 0.4 && dw >= bd * 0.8 && dw > 0) { shrinkSmall = true; ssTxt = kl[i].date + " 缩量小实体、下影 " + dw.toFixed(2); break; }
      }
      if (shrinkSmall !== true) shrinkSmall = false;
    }
    st(4, "缩量小阴小阳带下影", "均线附近收出缩量小阴或小阳且伴随下影线", shrinkSmall, ssTxt);
    var last = kl[n - 1], m5 = maAt(kl, n - 1, 5), prevC = kl[n - 2].close;
    var rebound = (last.close > last.open) && (m5 != null ? last.close > m5 : true);
    st(5, "向上反抽", "获得支撑后股价再次强势回升（仅反抽）", rebound,
      "收 " + last.close.toFixed(2) + " / MA5 " + (m5 == null ? "—" : m5.toFixed(2)) + " · 涨 " + ((last.close / prevC - 1) * 100).toFixed(2) + "%");
    st(6, "买入执行", "反抽及时止盈，别对后面走势抱太大期望", null, "执行层：目标 +5%~8%，破 MA10 走", "exec");
    return wfFin("w11", "龙回头战法", steps, { extra: { peakDate: hiIdx >= 0 ? kl[hiIdx].date : "", drop: drop } });
  }

  /* ---- 战法12 CCI 月线翻倍 ---- */
  function evalW12(kl, opt) {
    var n = kl ? kl.length : 0, steps = [];
    /* v1.60.356：cciAt(...,14) 至少要 14 个月月线才有值，「先破 -100 再上穿、0 轴上方两次筑底」
       还要再往后走 2 个月以上 —— 用 260/300 根日线（≈11—14 个月）永远算不出，旧版等于静默恒 miss。
       实测：90 只 × 400 切片、480 根窗口下 36,000 次判定 0 命中，根因就是窗口太短。 */
    if (n < 380) return wfShort("w12", "CCI 月线翻倍战法",
      "日线不足 380 根（月线 CCI 要 14 个月才有值，再等 0 轴两次筑底至少要 24 个月；请把取数根数提到 500 根以上）");
    var mb = monthAgg(kl), m = mb.length;
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    var cci = [], i;
    for (i = 0; i < m; i++) cci.push(cciAt(mb, i, 14));
    var cross = -1;
    for (i = Math.max(14, m - 36); i < m; i++) {
      if (cci[i] == null || cci[i - 1] == null) continue;
      if (cci[i - 1] < 100 && cci[i] >= 100) {
        var hadLow = false, j;
        for (j = Math.max(14, i - 12); j < i; j++) if (cci[j] != null && cci[j] <= -100) { hadLow = true; break; }
        if (hadLow) { cross = i; break; }
      }
    }
    st(1, "月线 CCI 穿 +100", "CCI 自下而上从 -100 穿过 +100", cross >= 0,
      cross >= 0 ? mb[cross].m + " 上穿 +100（CCI " + cci[cross].toFixed(1) + "）" : "近 36 个月未见「先破 -100 再上穿 +100」");
    var two = null, twoTxt = "未见上穿，未判定";
    if (cross >= 0) {
      /* v1.60.356：书页是「CCI 上穿 +100 后回到 0 轴上方筑底两次、后底不低于前底」。
         旧版取 cci[k] > 0 的严格局部极小，且上穿后不足 2 个月直接判 false（等于把「还没走完」
         当成「不成立」）。现在：0 轴附近（≥ -5）算踩线不破；上穿后不满 2 个月记 null（待确认）。 */
      var lows = [], k, after = 0;
      for (k = cross + 1; k <= m - 1; k++) {
        if (cci[k] == null) continue;
        after++;
        if (k + 1 > m - 1 || cci[k - 1] == null) continue;
        if (cci[k] >= -5 && cci[k] < cci[k - 1] && cci[k] <= cci[k + 1]) lows.push({ i: k, v: cci[k] });
      }
      if (after < 2) { two = null; twoTxt = "上穿后仅 " + after + " 个月，0 轴筑底尚未走完（待确认）"; }
      else if (!lows.length) { two = false; twoTxt = "上穿后 " + after + " 个月里 CCI 未回到 0 轴上方筑底（跌破 0 轴）"; }
      else {
        two = lows.length >= 2 && lows[lows.length - 1].v >= lows[0].v * 0.95;
        twoTxt = "0 轴上筑底 " + lows.length + " 次" + (lows.length >= 2
          ? " · 后底 " + lows[lows.length - 1].v.toFixed(1) + (two ? " ≥ " : " < ") + "前底 " + lows[0].v.toFixed(1) + "×0.95"
          : "（至少要 2 次）");
      }
    }
    st(2, "0 轴上两次筑底", "上穿 +100 后有两次 0 轴以上的筑底", two, twoTxt);
    var last = kl[n - 1], m5 = maAt(kl, n - 1, 5), p5 = maAt(kl, n - 2, 5);
    var brk = null, brkTxt = "";
    if (m5 != null && p5 != null) {
      brk = false;
      for (var z = n - 1; z >= Math.max(1, n - 3); z--) {
        var z5 = maAt(kl, z, 5), zp = maAt(kl, z - 1, 5);
        if (z5 != null && zp != null && kl[z].close > z5 && kl[z - 1].close <= zp) { brk = true; brkTxt = " " + kl[z].date + " 上穿"; break; }
      }
      if (!brk) brkTxt = " 近 3 日未上穿";
    }
    st(3, "日线突破 5 日线", "第二个底形成时切日线，日线突破 5 日均线", brk,
      m5 == null ? "均线数据不足" : "收 " + last.close.toFixed(2) + " / MA5 " + m5.toFixed(2) + brkTxt);
    st(4, "买入执行", "突破 5 日线介入，跌破再走", null, "执行层，引擎不代判", "exec");
    return wfFin("w12", "CCI 月线翻倍战法", steps, { extra: { month: m, crossMonth: cross >= 0 ? mb[cross].m : "" } });
  }


  /* ---- 战法13 主力521战法（书 P29—P30） ----
     书上四条：5 日线上穿 21 日线金叉 → 金叉第二天收阳 → 阳线幅度 >5% → 金叉当天放量且为倍量。
     操作分解：第一入场点=满足条件的金叉当天；第二入场点=回调 5 日线后放量上涨；
               第一卖出点=高开放量收巨阴；第二卖出点=获利 20% 以上。
     口径：金叉窗口取近 6 个交易日（再早就不叫「入场点」）；「倍量」= 金叉日量 ≥ 前一日 2 倍。 */
  function evalW13(kl, opt) {
    var n = kl ? kl.length : 0, steps = [];
    if (n < 40) return wfShort("w13", "主力521战法", "日线不足 40 根（需 21 日均线）");
    function st(no, nm, book, ok, v, kind2) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind2 || "filter" }; steps.push(x); return x; }
    var i, cross = -1;
    for (i = n - 1; i >= Math.max(21, n - 3); i--) {
      var a5 = maAt(kl, i, 5), a21 = maAt(kl, i, 21), b5 = maAt(kl, i - 1, 5), b21 = maAt(kl, i - 1, 21);
      if (a5 == null || a21 == null || b5 == null || b21 == null) continue;
      if (a5 > a21 && b5 <= b21) { cross = i; break; }
    }
    var cm5 = cross >= 0 ? maAt(kl, cross, 5) : null, cm21 = cross >= 0 ? maAt(kl, cross, 21) : null;
    st(1, "5 日线上穿 21 日线", "5 日均线上穿 21 日均线形成金叉", cross >= 0,
      cross >= 0 ? (kl[cross].date + " 金叉（MA5 " + cm5.toFixed(3) + " > MA21 " + cm21.toFixed(3) + "）")
        : "近 3 个交易日无 5/21 金叉（书中入场点在金叉当日/次日，过期不追）");
    /* S2 金叉当天：倍量 + 收阳（书上：放量且为倍量） */
    var s2 = null, s2v = "无金叉，未判定";
    if (cross >= 0) {
      var cb = kl[cross], cv = cb.volume, pv = kl[cross - 1].volume;
      var shuang = (pv > 0) ? cv / pv : null;
      s2 = (shuang != null && shuang >= 2) && cb.close > cb.open;
      s2v = "金叉日 " + cb.date + " 量 " + (pv > 0 ? shuang.toFixed(2) + " 倍" : "—") +
        " · " + (cb.close > cb.open ? "收阳" : "收阴") + "（" + ((cb.close / cb.open - 1) * 100).toFixed(2) + "%）";
    }
    st(2, "金叉当天倍量阳线", "金叉当天成交量放量且为倍量，K 线收阳", s2, s2v);
    /* S3 次日：收阳且涨幅 >5% */
    var s3 = null, s3v = "无金叉，未判定";
    if (cross >= 0) {
      if (cross + 1 > n - 1) { s3 = null; s3v = "金叉日的次日 K 线还没出（等下一根）"; }
      else {
        var nb = kl[cross + 1], cchg = (nb.close / kl[cross].close - 1) * 100;
        s3 = nb.close > nb.open && cchg > 5;
        s3v = "次日 " + nb.date + " " + (nb.close > nb.open ? "收阳" : "收阴") + " · 涨幅 " + cchg.toFixed(2) + "%";
      }
    }
    st(3, "次日收阳且 >5%", "均线金叉第二天 K 线收阳，阳线幅度大于 5%", s3, s3v);
    /* S4 第二入场点：回调 5 日线后放量上涨（加仓参考，不参与硬判） */
    var s4 = null, s4v = "无金叉，未判定", i4;
    if (cross >= 0) {
      s4 = false;
      for (i4 = cross + 1; i4 < n; i4++) {
        var m5i = maAt(kl, i4, 5), v5i = avgVol(kl, i4 - 1, 5);
        if (m5i == null || !(v5i > 0)) continue;
        if (kl[i4].low <= m5i * 1.005 && kl[i4].close > kl[i4].open && kl[i4].volume >= v5i * 1.2) {
          s4 = true; s4v = kl[i4].date + " 回踩 MA5(" + m5i.toFixed(2) + ") 后放量收阳（量 " + (kl[i4].volume / v5i).toFixed(2) + " 倍 5 日均量）"; break;
        }
      }
      if (!s4) s4v = "金叉后未出现「回踩 5 日线 + 放量收阳」";
    }
    st(4, "第二入场点（回调 5 日线）", "回调至 5 日均线后放量上涨", s4, s4v, "ref");
    var sellTxt1 = "", sellTxt2 = "";
    if (cross >= 0) {
      var l2 = kl[n - 1], p2 = kl[n - 2], g2 = (l2.open / p2.close - 1) * 100, b2 = (l2.open - l2.close) / l2.open * 100;
      var v52 = avgVol(kl, n - 2, 5), ok1 = g2 >= 2 && l2.close < l2.open && b2 >= 2 && v52 > 0 && l2.volume >= v52 * 1.5;
      sellTxt1 = ok1 ? ("今日 " + l2.date + " 高开 " + g2.toFixed(2) + "%、收巨阴 " + b2.toFixed(2) + "%、量 " + (l2.volume / v52).toFixed(2) + " 倍 5 日均量 → 第一卖出点成立")
        : ("今日 " + l2.date + " 开 " + g2.toFixed(2) + "%、收盘 " + ((l2.close / p2.close - 1) * 100).toFixed(2) + "%、量 " + (v52 > 0 ? (l2.volume / v52).toFixed(2) : "—") + " 倍 5 日均量 → 未出现「高开放量巨阴」");
      var gn2 = (l2.close / kl[cross].close - 1) * 100;
      sellTxt2 = (gn2 >= 20 ? ("自金叉日 +" + gn2.toFixed(2) + "% ≥20% → 第二卖出点成立") : ("自金叉日 " + gn2.toFixed(2) + "%，未到 20%"));
    } else { sellTxt1 = "无金叉，未判定"; sellTxt2 = "无金叉，未判定"; }
    st(5, "第一卖出点", "第一卖出点：高开放量收巨阴", sellTxt1.indexOf("成立") >= 0 ? true : (cross >= 0 ? false : null), sellTxt1, "ref");
    st(6, "第二卖出点", "第二卖出点：获利 20% 以上", sellTxt2.indexOf("成立") >= 0 ? true : (cross >= 0 ? false : null), sellTxt2, "ref");
    st(7, "买入执行", "金叉当天入场，跌破 5 日线/21 日线走", null, "执行层，引擎不代判", "exec");
    var past = cross >= 0 ? (n - 1 - cross) : -1;
    return wfFin("w13", "主力521战法", steps, {
      okNote: cross >= 0 ? ("521 金叉成立 · " + kl[cross].date + " · 次日阳线 >5%" +
        (past > 1 ? " · 金叉已过 " + past + " 个交易日（书中入场点在金叉当日/次日）" : "")) : "",
      extra: { crossDate: cross >= 0 ? kl[cross].date : "", crossIdx: cross, crossPast: past }
    });
  }

  /* ---- 战法14 换手捉妖（书 P31—P42） ----
     书上可判的四类换手（第 5 类分时换手需分时数据，只作对照）：
      A 加速板接力：核心个股连板 >2；接力原则为前一日放量；连续缩量只观察
      B 反包加速板：前一日放量分歧冲高回落 → 次日跳空高开快速拉板
      C 单日 K 线换手：连续涨停后开板收放量震荡 K，次日再拉涨停（平量或缩量）
      D 多日 K 线换手：首轮拉升后整理换手（≤10 日为佳、最长 ≤20 日），之后向上突破 */
  function evalW14(kl, opt) {
    var o = opt || {}, n = kl ? kl.length : 0, steps = [];
    if (n < 70) return wfShort("w14", "换手捉妖", "日线不足 70 根（需覆盖连板与整理段）");
    var lim = limitPct(o.code, o.name), i, zt = [];
    for (i = 1; i < n; i++) if (isZtBar(kl[i], kl[i - 1], lim)) zt.push(i);
    if (!zt.length) return wfShort("w14", "换手捉妖", "近 70 个交易日无涨停（换手板先要有板）");
    function st(no, nm, book, ok, v, kind2) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind2 || "filter" }; steps.push(x); return x; }
    var last = zt[zt.length - 1], LB = kl[last], PB = kl[last - 1];
    /* 换手形态的入场点就在「换手完成后的那一板」或次日；过了就不追（否则一个板会连续多日被算命中） */
    if (n - 1 - last > 1) return wfShort("w14", "换手捉妖", "最近涨停 " + LB.date + " 已过 " + (n - 1 - last) + " 个交易日（换手完成后的板只做当日/次日，过期不追）");
    var boards = 1, j = last - 1;
    while (j >= 1 && isZtBar(kl[j], kl[j - 1], lim)) { boards++; j--; }
    var v5 = avgVol(kl, last - 1, 5);
    var shuang = (v5 > 0) ? LB.volume / v5 : null;

    /* --- B 反包加速板：前一日放量分歧冲高回落 → 次日跳空高开拉板 --- */
    var bUp = upWick(PB), bBody = bodyOf(PB), bVol5 = avgVol(kl, last - 3, 5);
    var bFade = PB.close < PB.high && (bUp >= Math.max(bBody * 1.2, PB.close * 0.02));
    var bVolUp = bVol5 > 0 && PB.volume >= bVol5 * 1.3;
    var bGap = LB.open > PB.close + 0.001 && (LB.open / PB.close - 1) * 100 >= 1;
    var isB = bFade && bVolUp && bGap;

    /* --- A 加速板接力：连板 >2 且涨停日放量（前一日放量），且非连续缩量 --- */
    var aVol = last > 0 && kl[last - 1].volume > 0 && LB.volume >= kl[last - 1].volume * 1.2;
    var shrink3 = last >= 3 && kl[last].volume < kl[last - 1].volume && kl[last - 1].volume < kl[last - 2].volume;
    var isA = boards >= 3 && aVol && !shrink3;

    /* --- C 单日 K 线换手：连板后开板放量震荡，次日再板（平量/缩量） --- */
    var isC = false, cIdx = -1, cTxt = "";
    for (i = last - 1; i >= Math.max(2, last - 12); i--) {
      var bl = 0, k2 = i - 1;
      while (k2 >= 1 && isZtBar(kl[k2], kl[k2 - 1], lim)) { bl++; k2--; }
      if (bl < 2) continue;
      if (isZtBar(kl[i], kl[i - 1], lim)) continue;
      var amp = kl[i].low > 0 ? (kl[i].high / kl[i].low - 1) * 100 : 0;
      var vv = kl[i - 1].volume > 0 ? kl[i].volume / kl[i - 1].volume : 0;
      if (amp >= 5 && vv >= 1.3 && isZtBar(kl[i + 1], kl[i], lim) && kl[i + 1].volume <= kl[i].volume * 1.05) {
        isC = true; cIdx = i;
        cTxt = " " + (bl + " 连板后 " + kl[i].date + " 开板放量震荡（振幅 " + amp.toFixed(1) + "%、量 " + vv.toFixed(2) + " 倍）→ 次日 " + kl[i + 1].date + " 再涨停（量 " + (kl[i + 1].volume / kl[i].volume).toFixed(2) + " 倍，平量/缩量）");
        break;
      }
    }

    /* --- D 多日 K 线换手：首轮拉升后整理换手（≤20 日），之后涨停突破 --- */
    var isD = false, dW = 0, dTxt = "";
    if (boards === 1) {
      for (var w = 3; w <= 20; w++) {
        var s0 = last - w;
        if (s0 < 31) break;
        var hi = -1e9, lo = 1e9, volSum = 0, ok = true;
        for (i = s0; i < last; i++) { hi = Math.max(hi, kl[i].high); lo = Math.min(lo, kl[i].low); volSum += kl[i].volume; }
        var amp2 = lo > 0 ? (hi / lo - 1) * 100 : 999;
        if (amp2 > 12) continue;
        var hadZt = false;
        for (i = s0 - 30; i < s0; i++) { if (i >= 1 && isZtBar(kl[i], kl[i - 1], lim)) { hadZt = true; break; } }
        if (!hadZt) continue;
        var avgR = volSum / w, avgBefore = avgVol(kl, s0 - 1, 20);
        if (avgR > 0 && LB.volume < avgR) ok = false;   /* 突破必须放量 */
        if (avgBefore > 0 && avgR > avgBefore * 1.05) ok = false;  /* 换手整理应当缩量，不是又一次放量上攻 */
        if (amp2 > 10) ok = false;
        if (!ok) continue;
        if (LB.close > hi - 0.001) { isD = true; dW = w; dTxt = " 首轮拉升后整理换手 " + w + " 个交易日（振幅 " + amp2.toFixed(1) + "%，书：≤10 日为佳、最长 ≤20 日）→ " + LB.date + " 涨停突破整理区间上沿 " + hi.toFixed(2); break; }
      }
    }

    var branch = isB ? "B 反包加速板" : (isA ? "A 加速板接力" : (isC ? "C 单日 K 线换手" : (isD ? "D 多日 K 线换手" : "")));
    st(1, "形态分支", "加速板接力 / 反包加速板 / 单日 K 线换手 / 多日 K 线换手 / 分时换手",
      branch ? true : false,
      branch ? ("识别为 " + branch) : ("未识别：最近涨停 " + LB.date + " 属 " + boards + " 连板，但不符合四类换手形态"));
    st(2, "连板高度", "市场核心个股，连板数量大于 2", boards >= 3, boards + " 连板" + (boards >= 3 ? "（>2 成立）" : "（书要求 >2）"), "ref");
    st(3, "量能结构", "接力原则为前一日放量；连续缩量的个股原则上以观察为主",
      isB ? (bVolUp && bGap) : (isA ? aVol : (isC || isD || !branch)),
      "当日量 " + (shuang == null ? "—" : shuang.toFixed(2) + " 倍 5 日均量") +
      (shrink3 ? " · 连续缩量（原则：只观察）" : "") +
      (isB ? " · 前一日放量分歧 " + (bVol5 > 0 ? (PB.volume / bVol5).toFixed(2) + " 倍" : "—") : ""));
    st(4, "换手完成", "开板震荡/整理换手后再次涨停，开启新一段上涨", branch ? true : false,
      branch === "B 反包加速板" ? ("次日跳空高开 +" + ((LB.open / PB.close - 1) * 100).toFixed(2) + "% 拉板")
        : (branch === "A 加速板接力" ? (boards + " 连板且涨停日放量")
          : (branch === "C 单日 K 线换手" ? cTxt : (branch === "D 多日 K 线换手" ? dTxt : "无换手完成结构"))));
    st(5, "分时换手（对照）", "震荡换手（盘中震荡后封板）、板上换手（涨停后反复开板到尾盘封板）", null,
      "需分时/逐笔数据，日线判不了，只作对照", "ref");
    st(6, "买入执行", "确认换手完成后接力，破板/缩量走弱即走", null, "执行层，引擎不代判", "exec");
    return wfFin("w14", "换手捉妖", steps, {
      okNote: branch ? ("换手完成 · " + branch + " · " + LB.date + " 涨停") : "",
      extra: { branch: branch, boards: boards }
    });
  }


  /* ---- 情绪周期九阶段（书 P43 情绪周期图 → 可复算的量价代理） ----
     冰点=5 日跌幅 ≥3% 且量能萎缩到前 20 日的 75% 以下；
     低位分歧=5 日跌幅 ≥2% 后当日收阳（资金试错）；
     分歧转强=连续两日收阳且站上 5 日线；
     加速=单日大阳 ≥2%；
     看法一致（高潮）=5 日累计 ≥6% 且贴 20 日高 ≤3%；
     高位分歧=贴 20 日高 ≤1.5% 且收阴/长上影；
     分歧转弱=今日跌破 5 日线（前一日仍在 5 日线上）；
     分歧加速=单日大阴 ≤-2.5%；
     新的冰点=5 日 ≤-4% 且跌破 20 日线。
     返回 {stage 1—9, name, chg1, chg5, ma5, ma20, ztN, dtN, upRatio}；stage=0 表示震荡、未入九阶段。 */
  function emotionOf(idxKl, breadth) {
    var n = idxKl ? idxKl.length : 0;
    if (n < 25) return null;
    var b = idxKl[n - 1], p = idxKl[n - 2], i;
    function maE(end, k) {
      var s = 0, c = 0;
      for (i = Math.max(0, end - k + 1); i <= end; i++) if (num(idxKl[i].close) != null) { s += idxKl[i].close; c++; }
      return c >= Math.max(2, Math.floor(k * 0.8)) ? s / c : null;
    }
    var m5 = maE(n - 1, 5), m20 = maE(n - 1, 20), pm5 = maE(n - 2, 5);
    var chg1 = (num(p.close) > 0) ? (b.close / p.close - 1) * 100 : null;
    var c5 = idxKl[n - 6] ? idxKl[n - 6].close : null;
    var chg5 = (c5 && c5 > 0) ? (b.close / c5 - 1) * 100 : null;
    var hi20 = -1e9, lo20 = 1e9;
    for (i = Math.max(0, n - 20); i < n; i++) { hi20 = Math.max(hi20, idxKl[i].high); lo20 = Math.min(lo20, idxKl[i].low); }
    var nearHi = hi20 > 0 ? (hi20 / b.close - 1) * 100 : 99;
    var body = Math.abs(b.close - b.open) || 1e-6, uw = b.high - Math.max(b.open, b.close);
    var up2 = p.close > idxKl[n - 3].close && p.close > p.open;
    var v5 = 0, v20 = 0, c5v = 0, c20v = 0;
    for (i = n - 5; i < n; i++) { v5 += +idxKl[i].volume; c5v++; }
    for (i = Math.max(0, n - 25); i < n - 5; i++) { v20 += +idxKl[i].volume; c20v++; }
    v5 = c5v ? v5 / c5v : 0; v20 = c20v ? v20 / c20v : 0;
    var vShrink = v20 > 0 ? v5 / v20 : null;
    var ztN = (breadth && isFinite(breadth.zt)) ? breadth.zt : null;
    var dtN = (breadth && isFinite(breadth.dt)) ? breadth.dt : null;
    var upRatio = (breadth && isFinite(breadth.up) && isFinite(breadth.down) && (breadth.up + breadth.down) > 0)
      ? breadth.up / (breadth.up + breadth.down) : null;
    var stage = 0, name = "震荡（未入九阶段）", tone = "neutral", why = "";
    function mark(s, nm, t, w) { stage = s; name = nm; tone = t; why = w || ""; }
    var lowBurst = (chg1 != null && chg1 >= 2 && b.close > b.open && chg5 != null && chg5 <= -2);
    if (lowBurst) {
      mark(2, "低位分歧（资金试错）", "cold", "5 日 " + chg5.toFixed(2) + "% 后的第一根大阳 +" + chg1.toFixed(2) + "%（下跌末端资金试错）");
    } else if (chg5 != null && chg5 <= -4 && m20 != null && b.close < m20) {
      mark(9, "新的冰点（情绪回落）", "fall", "5 日 " + chg5.toFixed(2) + "% 且跌破 20 日线");
    } else if (chg1 != null && chg1 <= -2.5 && b.close < b.open) {
      mark(8, "分歧加速（最美大阴）", "fall", "单日大阴 " + chg1.toFixed(2) + "%");
    } else if (m5 != null && pm5 != null && b.close < m5 && p.close >= pm5) {
      mark(7, "分歧转弱（强转弱）", "fall", "今日跌破 5 日线 " + m5.toFixed(2));
    } else if (nearHi <= 1.5 && (b.close < b.open || uw >= body * 1.5) && chg5 != null && chg5 >= 2) {
      mark(6, "高位分歧（风险初现）", "warn", "贴 20 日高 " + nearHi.toFixed(1) + "% 且收阴/长上影");
    } else if (chg5 != null && chg5 >= 6 && nearHi <= 3) {
      mark(5, "看法一致（高潮）", "hot", "5 日 +" + chg5.toFixed(2) + "% 且贴近 20 日高");
    } else if (chg1 != null && chg1 >= 2 && b.close > b.open) {
      mark(4, "加速（大阳线）", "hot", "单日大阳 +" + chg1.toFixed(2) + "%");
    } else if (up2 && m5 != null && b.close > m5) {
      mark(3, "分歧转强（弱转强）", "up", "连续两日收阳且站上 5 日线");
    } else if (chg5 != null && chg5 <= -3 && vShrink != null && vShrink <= 0.75) {
      mark(1, "一致（冰点）", "cold", "5 日 " + chg5.toFixed(2) + "%、量能缩到前 20 日的 " + (vShrink * 100).toFixed(0) + "%（成交低迷）");
    } else if (chg5 != null && chg5 <= -2 && b.close >= b.open) {
      mark(2, "低位分歧（资金试错）", "cold", "5 日 " + chg5.toFixed(2) + "% 后今日收阳");
    } else {
      mark(0, "震荡（未入九阶段）", "neutral", "既不冰点也未转强，按书只观察");
    }
    return { stage: stage, name: name, tone: tone, why: why, chg1: chg1, chg5: chg5,
      ma5: m5, ma20: m20, nearHi20: nearHi, ztN: ztN, dtN: dtN, upRatio: upRatio,
      vShrink: vShrink, date: b.date || "" };
  }

  /* ---- 战法15 龙头剖析：把握情绪节奏（书 P43—P57） ---- */
  function evalW15(kl, opt) {
    var o = opt || {}, n = kl ? kl.length : 0, steps = [];
    if (n < 130) return wfShort("w15", "龙头剖析：把握情绪节奏", "日线不足 130 根（要覆盖超跌段 + 缩量寻底段）");
    var lim = limitPct(o.code, o.name), i;
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    var em = (o.idxKl && o.idxKl.length >= 25) ? emotionOf(o.idxKl, o.breadth || null) : null;
    st(1, "情绪阶段（九阶段）", "市场情绪按九阶段轮动；只在冰点之后、转强与加速段出手",
      em ? (em.stage >= 2 && em.stage <= 4) : null,
      em ? ("第 " + em.stage + " 阶段 " + em.name + "（上证 " + (em.chg1 == null ? "—" : em.chg1.toFixed(2) + "%") +
        " / 5 日 " + (em.chg5 == null ? "—" : em.chg5.toFixed(2) + "%") + "；" + em.why + "）")
        : "无指数日线 → 未判定（这条只能按指数判）");
    /* 先找「首次爆量阳线」：第 3 步的缩量/位置都以它前一根为基准（启动前一根为基准），
       否则爆量当天把近 10 日均量抬高，书页案例永远判不出「缩量寻底」。 */
    var bz = -1;
    for (i = n - 1; i >= Math.max(1, n - 3); i--) {
      var b0 = kl[i], pv5 = avgVol(kl, i - 1, 5);
      var vv0 = pv5 > 0 ? b0.volume / pv5 : null;
      var cg0 = (b0.close / kl[i - 1].close - 1) * 100;
      if (vv0 != null && vv0 >= 1.8 && b0.close > b0.open && cg0 >= 3) { bz = i; break; }
    }
    var hi120 = -1e9, lo120 = 1e9;
    for (i = Math.max(0, n - 120); i < n; i++) { hi120 = Math.max(hi120, kl[i].high); lo120 = Math.min(lo120, kl[i].low); }
    var drop = hi120 > 0 ? (hi120 / kl[n - 1].close - 1) * 100 : null;
    st(2, "超跌人气核心", "市场极端弱势时最容易走强的是超跌反弹（书例浙江建投 -50%）",
      drop == null ? null : drop >= 30,
      drop == null ? "无区间高点" : ("距 120 日高 " + hi120.toFixed(2) + " 回落 " + drop.toFixed(1) + "%"));
    var ref = (bz >= 0 ? bz : n - 1);
    var v10 = 0, c10 = 0, v60 = 0, c60 = 0;
    for (i = Math.max(0, ref - 10); i < ref; i++) { v10 += +kl[i].volume; c10++; }
    for (i = Math.max(0, ref - 70); i < ref - 10; i++) { v60 += +kl[i].volume; c60++; }
    v10 = c10 ? v10 / c10 : 0; v60 = c60 ? v60 / c60 : 0;
    var shrink = v60 > 0 ? v10 / v60 : null;
    var hiP = -1e9, loP = 1e9;
    for (i = Math.max(0, ref - 120); i < ref; i++) { hiP = Math.max(hiP, kl[i].high); loP = Math.min(loP, kl[i].low); }
    var pos = (hiP > loP) ? (kl[ref - 1].close - loP) / (hiP - loP) : null;
    st(3, "缩量寻底", "主力拉升前先打压，出现下跌寻底走势，同时伴随成交量缩量",
      (shrink == null || pos == null) ? null : (shrink <= 0.9 && (pos <= 0.6 || drop >= 35)),
      "启动前 10 日均量 / 前 60 日均量 " + (shrink == null ? "—" : shrink.toFixed(2)) +
      " · 启动前 120 日区间位置 " + (pos == null ? "—" : (pos * 100).toFixed(0) + "%") +
      (bz >= 0 ? "（基准 " + kl[ref].date + " 前一根）" : "（无爆量，按最后一根）"));
    st(4, "首次爆量阳线", "4 月 28 日该股首次爆量，分时在均价线附近强势震荡",
      bz < 0 ? false : true,
      bz < 0 ? "近 3 日无「量 ≥1.8 倍 5 日均量 + 收阳 + 涨 ≥3%」的爆量阳线"
        : (kl[bz].date + " 量 " + (avgVol(kl, bz - 1, 5) > 0 ? (kl[bz].volume / avgVol(kl, bz - 1, 5)).toFixed(2) + " 倍" : "—") +
          " · 涨 " + ((kl[bz].close / kl[bz - 1].close - 1) * 100).toFixed(2) + "%"));
    var res = em ? ((em.chg1 != null && em.chg1 >= 0.5) || (em.chg5 != null && em.chg5 >= 1 && em.stage >= 3)) : null;
    st(5, "指数共振", "指数回到 0 轴上方 V 型反转、个股同时封板，就是指数和情绪的共振",
      res, em ? ("上证今日 " + (em.chg1 == null ? "—" : em.chg1.toFixed(2) + "%") + "、5 日 " +
        (em.chg5 == null ? "—" : em.chg5.toFixed(2) + "%") + (res ? "（指数回暖）" : "（指数未回暖）")) : "无指数日线 → 未判定");
    st(6, "第一个试错买点", "配合指数回暖走势，构成第一个试错买点（小仓位）", null,
      "执行层：指数回暖 + 个股爆量当天，小仓位试错，不重仓", "exec");
    var acc = null, accTxt = "5 根序列不足，未判定";
    if (bz >= 0) {
      if (bz >= n - 1) accTxt = "爆量当日，次日 K 线还没出（等加速确认）";
      else {
        var nb = kl[bz + 1], ncg = (nb.close / kl[bz].close - 1) * 100;
        acc = isZtBar(nb, kl[bz], lim) || (nb.close > nb.open && ncg >= 5);
        accTxt = "次日 " + nb.date + " " + (isZtBar(nb, kl[bz], lim) ? "涨停" : "涨 " + ncg.toFixed(2) + "%");
      }
    }
    st(7, "加速确认", "大盘大涨、新的上涨周期到来时，个股应走出加速涨停才符合预期", acc, accTxt, "ref");
    st(8, "离场", "指数再度走弱，或股价跌回爆量阳线最低价，无条件离场", null,
      "执行层：爆量阳线最低价 " + (bz >= 0 ? kl[bz].low.toFixed(2) : "—") + " 为铁底", "exec");
    var okN = steps.filter(function (x) { return x.kind === "filter" && x.ok === true; }).length;
    return wfFin("w15", "龙头剖析：把握情绪节奏", steps, {
      okNote: bz >= 0 ? ("情绪第 " + (em ? em.stage : "?") + " 阶段 · " + kl[bz].date + " 爆量，试错买点成立") : "",
      extra: { emotion: em, burstDate: bz >= 0 ? kl[bz].date : "", burstLow: bz >= 0 ? kl[bz].low : null }
    });
  }

  /* ---- 战法16 蚂蚁上树（书 P59—P61） ---- */
  function evalW16(kl, opt) {
    var o = opt || {}, n = kl ? kl.length : 0, steps = [];
    if (n < 90) return wfShort("w16", "蚂蚁上树（主力吸筹）", "日线不足 90 根（要覆盖打压段 + 5 根小阳 + 大阳）");
    var lim = limitPct(o.code, o.name), i;
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    var hi120 = -1e9, lo120 = 1e9;
    for (i = Math.max(0, n - 120); i < n; i++) { hi120 = Math.max(hi120, kl[i].high); lo120 = Math.min(lo120, kl[i].low); }
    var pos = (hi120 > lo120) ? (kl[n - 1].close - lo120) / (hi120 - lo120) : null;
    var drop = hi120 > 0 ? (hi120 / kl[n - 1].close - 1) * 100 : null;
    st(1, "底部区域", "该形态出现在股价的底部区域，暗含股价由弱转强的态势",
      pos == null ? null : (pos <= 0.45 || drop >= 25),
      "120 日区间位置 " + (pos == null ? "—" : (pos * 100).toFixed(0) + "%") + " · 距高点 " + (drop == null ? "—" : drop.toFixed(1) + "%"));
    var run = null, e;
    for (e = n - 1; e >= Math.max(6, n - 20); e--) {
      var c = 0, s0 = e;
      while (s0 - 1 >= 1) {
        var bb = kl[s0], rg = rngOf(bb) || 1e-6, bd = bodyOf(bb);
        var cg = (bb.close / kl[s0 - 1].close - 1) * 100;
        /* v1.60.356：旧口径「实体≤62% 振幅 且 涨幅≤3.5%」在 36,000 次实测里只认出 10 次，
           蚂蚁上树几乎永远凑不齐。书页只要求「连续小阳线、不收阴」，放宽到 实体≤75%、涨幅≤5%。 */
        if (bb.close > bb.open && bd <= rg * 0.75 && cg > 0 && cg <= 5) { c++; s0--; } else break;
      }
      if (c >= 5) { run = { s: s0 + 1, e: e, c: c }; break; }
    }
    var press = null;
    if (run) {
      /* 打压段取「小阳段之前 8 根里的最高收盘」到小阳前一根：书上的失地就是这一段 */
      var pe = run.s - 1, ps = Math.max(20, run.s - 8), pk = ps;
      for (i = ps; i <= pe; i++) if (kl[i].close > kl[pk].close) pk = i;
      ps = pk;
      var pv = 0, pc = 0, pv20 = 0, pc20 = 0;
      for (i = ps; i <= pe; i++) { pv += +kl[i].volume; pc++; }
      for (i = Math.max(0, ps - 20); i < ps; i++) { pv20 += +kl[i].volume; pc20++; }
      pv = pc ? pv / pc : 0; pv20 = pc20 ? pv20 / pc20 : 0;
      press = { ps: ps, pe: pe, startClose: kl[ps].close, endClose: kl[pe].close,
        drop: kl[ps].close > 0 ? (1 - kl[pe].close / kl[ps].close) * 100 : 0,
        shrink: pv20 > 0 ? pv / pv20 : null };
    }
    st(2, "主力打压·下跌寻底", "主力拉升前先对股价进行打压，出现下跌寻底走势",
      press ? press.drop >= 3 : false,
      press ? ("打压段 " + kl[press.ps].date + "→" + kl[press.pe].date + " 跌 " + press.drop.toFixed(1) + "%")
        : "近 12 根内未找到「5 根以上小阳」的前置打压段");
    st(3, "打压段缩量", "打压、寻底的同时伴随着成交量缩量",
      press ? (press.shrink != null && press.shrink <= 0.85) : null,
      press ? ("打压均量 / 前 20 日均量 " + (press.shrink == null ? "—" : press.shrink.toFixed(2))) : "无打压段");
    st(4, "5 根连续小阳线", "吸筹完毕后主力用 5 根连续小阳线推高股价，中间不可夹杂阴线",
      run ? true : false,
      run ? (kl[run.s].date + "—" + kl[run.e].date + " 连续 " + run.c + " 根小阳（收盘逐根抬高）") : "未找到连续 5 根小阳（中间有阴线、或单根涨幅超 5%/实体超振幅 75% 都不算）");
    var runVol = 0, base20 = null, runTxt = "无小阳段";
    if (run) {
      for (i = run.s; i <= run.e; i++) runVol += +kl[i].volume;
      runVol = runVol / run.c;
      base20 = avgVol(kl, run.s - 1, 20);
      runTxt = "小阳均量 / 前 20 日均量 " + (base20 > 0 ? (runVol / base20).toFixed(2) : "—");
    }
    st(5, "小阳线量小", "5 根小阳线对应的成交量比较小",
      (run && base20) ? (runVol <= base20 * 0.95) : null, runTxt);
    st(6, "收复失地", "用 5 根连续小阳线收复打压丢失的失地",
      (run && press) ? (kl[run.e].close >= press.startClose * 0.99) : null,
      (run && press) ? ("小阳收 " + kl[run.e].close.toFixed(2) + " / 打压起点 " + press.startClose.toFixed(2)) : "缺小阳段或打压段");
    var bi = run ? run.e + 1 : -1, big = null, bigTxt = "无小阳段";
    if (run) {
      /* 书：「5 根阳线之后会出现放量的大阳线」——不要求紧邻，后 1~3 根内出现即算 */
      var j2, found = -1;
      for (j2 = run.e + 1; j2 <= Math.min(n - 1, run.e + 3); j2++) {
        var bj = kl[j2], v5j = avgVol(kl, j2 - 1, 5);
        var vvj = v5j > 0 ? bj.volume / v5j : null;
        var cgj = (bj.close / kl[j2 - 1].close - 1) * 100;
        if (vvj != null && vvj >= 1.5 && (cgj >= 3.5 || isZtBar(bj, kl[j2 - 1], lim))) { found = j2; break; }
      }
      if (found >= 0) {
        bi = found;
        var bb2 = kl[bi], v5b = avgVol(kl, bi - 1, 5);
        var vv2 = v5b > 0 ? bb2.volume / v5b : null;
        var cg2 = (bb2.close / kl[bi - 1].close - 1) * 100;
        big = true;
        bigTxt = bb2.date + "（小阳段后第 " + (bi - run.e) + " 根）量 " +
          (vv2 == null ? "—" : vv2.toFixed(2) + " 倍 5 日均量") + " · 涨 " + cg2.toFixed(2) + "%";
      } else { bi = run.e + 1; bigTxt = "5 根小阳之后 3 根内还没有放量大阳（等上攻）"; }
    }
    st(7, "放量大阳上攻", "5 根阳线之后会出现放量的大阳线，表示上攻开始", big, bigTxt);
    var ma10b = (bi >= 1 && bi <= n - 1) ? maAt(kl, bi, 10) : null;
    var ma10s = (run) ? maAt(kl, run.s, 10) : null;
    /* 书上是「整棵蚂蚁上树放量上攻、成功突破 10 日线」：起点在 10 日线下方、大阳收在 10 日线上方 */
    st(8, "突破 10 日均线", "蚂蚁上树出现当天，放量上攻成功突破 10 日均线",
      (ma10b != null && ma10s != null) ? (kl[bi].close > ma10b && kl[run.s].close <= ma10s * 1.01) : null,
      ma10b == null ? "等大阳线" : ("大阳收 " + kl[bi].close.toFixed(2) + " / MA10 " + ma10b.toFixed(2)));
    if (bi >= 0 && bi <= n - 1 && (n - 1 - bi) > 3)
      return wfShort("w16", "蚂蚁上树（主力吸筹）", "「" + kl[bi].date + "」放量大阳已过 " + (n - 1 - bi) + " 个交易日（书：只做回调第一/二根阴线或阳克阴，过期不追）");
    var buyTxt = "等放量大阳", buyOk = null;
    if (bi >= 0 && bi <= n - 1) {
      if (n - 1 === bi) buyTxt = "大阳当天：等回调第一/第二根阴线轻仓试探；出现阳克阴再加到半仓/重仓";
      else {
        var neg = 0, cov = false;
        for (i = bi + 1; i < n; i++) {
          if (kl[i].close < kl[i].open) neg++;
          if (kl[i].close > kl[i].open && i > bi + 1 && kl[i].close > Math.max(kl[i - 1].open, kl[i - 1].close)) cov = true;
        }
        buyTxt = cov ? ("阳克阴成立（" + kl[n - 1].date + "）→ 半仓/重仓出击")
          : ("回调第 " + Math.max(1, neg) + " 根阴线 → 轻仓试探");
      }
    }
    st(9, "买入时机", "突破 10 日线后关注回调第一/第二根阴线轻仓；阳克阴可半仓/重仓", buyOk, buyTxt, "ref");
    st(10, "卖出时机", "10 日线走软或量增升势凝重准备离场；有效跌穿 10 日线无条件离场", null,
      "执行层：MA10 走软/放量滞涨减仓，收盘有效跌破 MA10 清仓", "exec");
    return wfFin("w16", "蚂蚁上树（主力吸筹）", steps, {
      okNote: (run && big) ? ("蚂蚁上树成立 · " + kl[run.s].date + "—" + kl[run.e].date + " 五连小阳 → " + kl[bi].date + " 放量大阳") : "",
      extra: { runStart: run ? kl[run.s].date : "", runEnd: run ? kl[run.e].date : "", runN: run ? run.c : 0,
        bigDate: (bi >= 1 && bi <= n - 1) ? kl[bi].date : "", ma10: ma10b }
    });
  }

  /* ================= v1.60.353 新增指标内核（战法18/19/21） ================= */
  /* EMA：与通达信同口径（首值取第一根收盘） */
  function emaArr(arr, n) {
    var k = 2 / (n + 1), out = [], i, prev = null, v;
    for (i = 0; i < arr.length; i++) {
      v = +arr[i];
      if (!isFinite(v)) { out.push(prev); continue; }
      prev = (prev == null) ? v : (v * k + prev * (1 - k));
      out.push(prev);
    }
    return out;
  }
  /* MACD(12,26,9)：返回最后一根的 DIF / DEA / 柱 */
  function macdAt(kl, end) {
    var cl = [], i;
    for (i = 0; i <= end; i++) cl.push(+kl[i].close);
    var e12 = emaArr(cl, 12), e26 = emaArr(cl, 26), dif = [], dea, j;
    for (j = 0; j < cl.length; j++) dif.push(e12[j] - e26[j]);
    dea = emaArr(dif, 9);
    var last = cl.length - 1;
    return { dif: dif[last], dea: dea[last], macd: 2 * (dif[last] - dea[last]) };
  }
  /* KDJ(N, M1, M2)：书页 9/3/3 与 60/20/5 两种参数共用 */
  function kdjSeries(kl, n, m1, m2) {
    var out = [], k = 50, d = 50, i, j, s, hi, lo, rsv;
    for (i = 0; i < kl.length; i++) {
      s = Math.max(0, i - n + 1); hi = -1e9; lo = 1e9;
      for (j = s; j <= i; j++) { if (kl[j].high > hi) hi = kl[j].high; if (kl[j].low < lo) lo = kl[j].low; }
      rsv = (hi > lo) ? (kl[i].close - lo) / (hi - lo) * 100 : 50;
      k = ((m1 - 1) * k + rsv) / m1;
      d = ((m2 - 1) * d + k) / m2;
      out.push({ k: k, d: d, j: 3 * k - 2 * d });
    }
    return out;
  }
  /* SAR（抛物线）：step 为步长（2% = 0.02），maxAf 为极值（20% = 0.20 / 6% = 0.06）
     返回每根的 {sar, trend}，trend=1 红圆（SAR 在 K 线下方）、-1 绿圆 */
  function sarSeries(kl, step, maxAf) {
    var out = [], i, n = kl.length;
    if (!n) return out;
    var trend = 1, af = step, ep = kl[0].high, sar = kl[0].low;
    out.push({ sar: sar, trend: trend });
    for (i = 1; i < n; i++) {
      var b = kl[i], p = kl[i - 1];
      sar = sar + af * (ep - sar);
      if (trend === 1) {
        if (b.low < sar) { trend = -1; sar = ep; af = step; ep = b.low; }
        else {
          if (b.high > ep) { ep = b.high; af = Math.min(maxAf, af + step); }
          if (sar > p.low) sar = p.low;
        }
      } else {
        if (b.high > sar) { trend = 1; sar = ep; af = step; ep = b.high; }
        else {
          if (b.low < ep) { ep = b.low; af = Math.min(maxAf, af + step); }
          if (sar < p.high) sar = p.high;
        }
      }
      out.push({ sar: sar, trend: trend });
    }
    return out;
  }
  /* 90% 筹码集中度估算：把每根成交量按当日最高/最低均匀铺到价格箱，
     取累计成交 5%~95% 的价格区间，集中度 =（P95-P5）/（P95+P5）×100（书页口径 <20%） */
  function chipConc(kl, end, win) {
    var s = Math.max(0, end - win + 1), lo = 1e9, hi = -1e9, i, j;
    for (i = s; i <= end; i++) { if (kl[i].low < lo) lo = kl[i].low; if (kl[i].high > hi) hi = kl[i].high; }
    if (!(hi > lo)) return null;
    var B = 48, bins = [], w = (hi - lo) / B;
    for (i = 0; i < B; i++) bins.push(0);
    for (i = s; i <= end; i++) {
      var b = kl[i], v = +b.volume, r = b.high - b.low;
      if (!isFinite(v) || v <= 0) continue;
      if (r <= 1e-9) { bins[Math.min(B - 1, Math.max(0, Math.floor((b.close - lo) / w)))] += v; continue; }
      var a0 = Math.floor((b.low - lo) / w), a1 = Math.floor((b.high - lo) / w);
      if (a1 < a0) a1 = a0;
      var cnt = a1 - a0 + 1;
      for (j = a0; j <= a1; j++) bins[Math.min(B - 1, Math.max(0, j))] += v / cnt;
    }
    var tot = 0;
    for (i = 0; i < B; i++) tot += bins[i];
    if (!(tot > 0)) return null;
    function q(p) {
      var need = tot * p, acc = 0, i2;
      for (i2 = 0; i2 < B; i2++) { acc += bins[i2]; if (acc >= need) return lo + (i2 + 0.5) * w; }
      return hi;
    }
    var p5 = q(0.05), p95 = q(0.95);
    if (!(p95 + p5 > 0)) return null;
    return { conc: (p95 - p5) / (p95 + p5) * 100, p5: p5, p95: p95 };
  }

  /* ---- 战法17 擒龙捉妖 ---- */
  function evalW17(kl, opt) {
    var o = opt || {}, n = kl ? kl.length : 0, steps = [];
    if (n < 70) return wfShort("w17", "擒龙捉妖战法", "日线不足 70 根（要覆盖启动板 + 5/10/20 日线）");
    var lim = limitPct(o.code, o.name), i, zt = -1;
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    for (i = n - 1; i >= Math.max(1, n - 25); i--) if (isZtBar(kl[i], kl[i - 1], lim)) { zt = i; break; }
    var startPx = zt >= 0 ? kl[zt].close : null;
    st(1, "启动价 10 元以下", "领涨龙头的启动价格基本都在 10 元以下",
      startPx == null ? false : startPx < 10,
      startPx == null ? "近 25 日无涨停，找不到启动板" : ("启动板 " + kl[zt].date + " 收 " + startPx.toFixed(2) + " 元" + (startPx >= 10 ? "（>10 元，不符合低价龙头特征）" : "")));
    st(2, "热点板块（近一月涨幅最高）", "问财搜「近一个月涨幅最高的股票」，明确资金进攻方向，便于下一步精准选出热点板块的龙头妖股",
      null, "板块月涨幅榜需问财/人工确认，App 无板块接口 → 只作方向参考，不参与命中", "ref");
    st(3, "涨停板启动", "领涨龙头基本都以涨停板启动；涨停板是多空双方最准确的攻击信号，是所有黑马的摇篮",
      zt >= 0 ? true : false,
      zt >= 0 ? ("启动板 " + kl[zt].date + " 涨停（" + ((kl[zt].close / kl[zt - 1].close - 1) * 100).toFixed(2) + "%）") : "近 25 日无涨停板，谈不上涨停启动");
    var m5z = zt >= 0 ? maAt(kl, zt, 5) : null, m5p = zt >= 1 ? maAt(kl, zt - 1, 5) : null;
    st(4, "以涨停价站上 5 日均线", "以涨停价格站上 5 日均线（涨停当天收在 5 日线上，前一日还在下方）",
      (m5z != null && m5p != null) ? (kl[zt].close > m5z && kl[zt - 1].close <= m5p) : null,
      m5z == null ? "无启动板" : ("涨停收 " + kl[zt].close.toFixed(2) + " / 当日 MA5 " + m5z.toFixed(2) + " / 前一日 " + kl[zt - 1].close.toFixed(2) + " 对 MA5 " + m5p.toFixed(2)));
    var m5 = maAt(kl, n - 1, 5), m10 = maAt(kl, n - 1, 10), m20 = maAt(kl, n - 1, 20), m5b = maAt(kl, n - 2, 5);
    st(5, "5/10/20 多头排列", "5 日、10 日、20 日均线多头排列",
      (m5 != null && m10 != null && m20 != null) ? (m5 > m10 && m10 > m20) : null,
      "MA5 " + (m5 == null ? "—" : m5.toFixed(2)) + " / MA10 " + (m10 == null ? "—" : m10.toFixed(2)) + " / MA20 " + (m20 == null ? "—" : m20.toFixed(2)));
    var vz = zt >= 0 ? avgVol(kl, zt - 1, 5) : null;
    var vv = (vz && vz > 0 && zt >= 0) ? kl[zt].volume / vz : null;
    st(6, "启动时放量", "启动时成交量一定要放量",
      vv == null ? null : (vv >= 1.5),
      vv == null ? "无启动板" : ("启动板量 " + vv.toFixed(2) + " 倍 5 日均量" + (vv < 1.5 ? "（未放量）" : "")));
    st(7, "买入执行", "涨停启动 + 站上 5 日线 + 多头排列 + 放量 → 次日回踩 5 日线买入，不追大幅高开", null,
      "执行层：回踩 5 日线附近低吸，跌破启动板开盘价止损", "exec");
    st(8, "离场", "启动失败或均线走坏即走", null,
      "执行层：跌回启动板开盘价下方、或 5 日线下穿 10 日线，无条件离场", "exec");
    return wfFin("w17", "擒龙捉妖战法", steps, {
      okNote: zt >= 0 ? ("擒龙捉妖成立 · 启动板 " + kl[zt].date + " 涨停启动价 " + kl[zt].close.toFixed(2) + " 元") : "",
      extra: { ztDate: zt >= 0 ? kl[zt].date : "", startPx: startPx, ma5: m5, ma10: m10, ma20: m20 }
    });
  }

  /* ---- 战法18 双指标妖股 ---- */
  function evalW18(kl, opt) {
    var o = opt || {}, n = kl ? kl.length : 0, steps = [];
    if (n < 80) return wfShort("w18", "双指标妖股战法", "日线不足 80 根（KDJ 60 日 + MACD 26 日要走出稳定值）");
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    var m = macdAt(kl, n - 1);
    st(1, "MACD 大于 0", "MACD 大于 0（DIF 在零轴上方，趋势偏多）",
      m.dif == null ? null : m.dif > 0,
      "DIF " + (m.dif == null ? "—" : m.dif.toFixed(3)) + " · DEA " + (m.dea == null ? "—" : m.dea.toFixed(3)) + " · 柱 " + (m.macd == null ? "—" : m.macd.toFixed(3)));
    var kd = kdjSeries(kl, 60, 20, 5);
    var lk = kd[n - 1], pk = kd[n - 2];
    var gold = (lk && pk) ? (lk.k > lk.d && pk.k <= pk.d && lk.k > pk.k) : null;
    st(2, "KDJ(60,20,5) 金叉向上", "KDJ 参数由 9、3、3 改为 60、20、5（可以过滤掉一些无效波动），金叉向上",
      gold, "K " + lk.k.toFixed(1) + " / D " + lk.d.toFixed(1) + " / J " + lk.j.toFixed(1) + (gold ? "（今日金叉向上）" : (lk.k > lk.d ? "（多头但今日未金叉）" : "（K 在 D 下方）")));
    var m20 = maAt(kl, n - 1, 20), c = kl[n - 1].close;
    st(3, "股价在 20 日均线之上", "股价在 20 日均线之上", m20 == null ? null : c > m20,
      "收盘 " + c.toFixed(2) + " / MA20 " + (m20 == null ? "—" : m20.toFixed(2)));
    st(4, "股价小于 6 元", "股价小于 6 元", c < 6, "收盘 " + c.toFixed(2) + " 元" + (c >= 6 ? "（超 6 元）" : ""));
    var nmS = String(o.name || "");
    st(5, "非 ST / 非 *ST", "非 ST；非 *ST", nmS ? !/ST/i.test(nmS) : null,
      nmS ? ("名称 " + nmS + (/ST/i.test(nmS) ? "（ST 股剔除）" : "")) : "无名称 → 未判定");
    st(6, "叠加热门题材", "选出股票之后，叠加近期的热门题材，成功率会更高", null,
      "人工叠加：同一批技术面候选里挑题材最热的，引擎不代判", "ref");
    st(7, "买入执行", "五条件同时满足后买入", null,
      "执行层：跌破 20 日线或 KDJ 死叉（K 下穿 D）即走", "exec");
    return wfFin("w18", "双指标妖股战法", steps, { extra: { dif: m.dif, dea: m.dea, macd: m.macd, k: lk.k, d: lk.d, j: lk.j } });
  }

  /* ---- 战法19 SAR 抛物线 ---- */
  function evalW19(kl, opt) {
    var n = kl ? kl.length : 0, steps = [];
    if (n < 60) return wfShort("w19", "SAR 抛物线主升浪", "日线不足 60 根（SAR 要走出稳定翻转节奏）");
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    var s = sarSeries(kl, 0.02, 0.06), last = s[n - 1], i, cnt = 0, flip = -1;
    for (i = n - 1; i >= 0 && s[i].trend === last.trend; i--) cnt++;
    for (i = n - 1; i >= 1; i--) if (s[i].trend !== s[i - 1].trend) { flip = i; break; }
    st(1, "参数口径（4,2,2,6）", "K 原始参数 4,2,2,20；K 升级参数 4,2,2,6", null,
      "本引擎用升级参数：周期 4 / 步长 2% / 极值 6%（书页：可过滤部分无效翻转）", "ref");
    st(2, "圆点颜色（红/绿）", "红圆＝SAR 在 K 线下方（多头）；绿圆＝SAR 在 K 线上方（空头）",
      last.trend === 1,
      "当前 " + (last.trend === 1 ? "红圆（MA 下方支撑，多头）" : "绿圆（上方压制，空头）") + " · SAR " + last.sar.toFixed(2));
    st(3, "同色圆点 ≥5 个", "趋势中只出现 5 个以下红圈不构成单一买进信号；少于 5 个绿圈也不构成卖出信号",
      cnt >= 5, "当前连续 " + cnt + " 个" + (last.trend === 1 ? "红圈" : "绿圈") + (cnt < 5 ? "（不足 5 个，须配合其他指标）" : ""));
    var flipOk = null, flipTxt = "60 根内无翻转";
    if (flip > 0) {
      var fUp = (last.trend === 1), fAge = n - 1 - flip;
      flipOk = fUp && fAge <= 5;
      flipTxt = kl[flip].date + " " + (fUp ? "绿转红：股价由 SAR 下方突破 SAR" : "红转绿：股价由 SAR 上方跌破 SAR") +
        "（收 " + kl[flip].close.toFixed(2) + " / SAR " + s[flip].sar.toFixed(2) + "）" +
        (fUp ? (fAge <= 5 ? "，距今 " + fAge + " 根 → 建仓窗口内" : "，距今 " + fAge + " 根 → 已走远，不是新买点") : "");
    }
    st(4, "突破 / 跌破 SAR 曲线", "股价从 SAR 下方突破 SAR 为买入信号；从上方跌破 SAR 为卖出信号", flipOk, flipTxt);
    st(5, "建仓执行", "绿圆转红圆、红圈成立 → 可尝试建仓", null,
      "执行层：翻红且红圈 ≥5 个才建仓，仓位按止损（SAR 值）反推进场量", "exec");
    st(6, "离场执行", "红圆转绿圆 → 主力离场或洗盘，可暂时离场", null,
      "执行层：翻绿当天离场；书页优势是不会被套，也不会错过大趋势", "exec");
    return wfFin("w19", "SAR 抛物线主升浪", steps, { extra: { trend: last.trend, sar: last.sar, run: cnt, flipDate: flip > 0 ? kl[flip].date : "" } });
  }

  /* ---- 战法20 可转债三步成妖（数据来自集思录录入，无接口 → 缺则未判定） ---- */
  function evalW20(kl, opt) {
    var o = opt || {}, cb = o.cb || null, steps = [];
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    var sc = (cb && isFinite(cb.scaleYi)) ? +cb.scaleYi : null;
    var yr = (cb && isFinite(cb.years)) ? +cb.years : null;
    var ap = (cb && isFinite(cb.allotPct)) ? +cb.allotPct : null;
    st(1, "剩余规模 5 亿以内", "发行规模小的可转债：发行规模 5 个亿以内（集思录实时数据→剩余规模）",
      sc == null ? null : sc <= 5, sc == null ? "未录入剩余规模 → 未判定" : ("剩余规模 " + sc.toFixed(2) + " 亿元" + (sc > 5 ? "（>5 亿，盘子偏大）" : "")));
    st(2, "剩余年限 >5.5 年", "发行时间短：找剩余年限大于 5.5 年的转债（持股 5% 以上股东 6 个月内不能卖，主力拉升不会遇到大额抛售）",
      yr == null ? null : yr > 5.5, yr == null ? "未录入剩余年限 → 未判定" : ("剩余年限 " + yr.toFixed(2) + " 年" + (yr <= 5.5 ? "（≤5.5 年）" : "")));
    st(3, "股东配售比例 >60%", "股东配售比例大于 60%：股东对转债后期上涨有强信心，才会加大配售比例",
      ap == null ? null : ap > 60, ap == null ? "未录入配售比例 → 未判定" : ("配售比例 " + ap.toFixed(1) + "%" + (ap <= 60 ? "（≤60%）" : "")));
    var all = (sc == null || yr == null || ap == null) ? null : (sc <= 5 && yr > 5.5 && ap > 60);
    st(4, "三条同时满足", "同时符合三个条件的可转债才是需要的妖债", all,
      all == null ? "三条未齐 → 未判定" : (all ? "三条全中：可列入妖债候选" : "未全中，不构成妖债"));
    st(5, "结合大盘分仓", "最后应结合当下大盘环境分仓操作", null,
      "执行层：先看情绪阶段（战法15），弱市只做小仓试错，强势才加仓", "exec");
    return wfFin("w20", "可转债三步成妖", steps, {
      unWhy: "可转债不在 A 股日线扫描池：剩余规模 / 剩余年限 / 股东配售率需在集思录录入后判定",
      extra: { cb: { scaleYi: sc, years: yr, allotPct: ap } }
    });
  }

  /* ---- 战法21 量价反包 ---- */
  function evalW21(kl, opt) {
    var o = opt || {}, n = kl ? kl.length : 0, steps = [];
    if (n < 40) return wfShort("w21", "量价反包战法", "日线不足 40 根（KDJ + 5 日线 + 筹码分布要铺开）");
    var lim = limitPct(o.code, o.name);
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    var kd = kdjSeries(kl, 9, 3, 3), b = kl[n - 1], p = kl[n - 2];
    var jPrev = kd[n - 2] ? kd[n - 2].j : null;
    st(1, "前一日 J 值 <20", "前一天 K 线所对应的 KDJ 指标中 J 值小于 20，是买入信号",
      jPrev == null ? null : jPrev < 20, jPrev == null ? "KDJ 未成形" : ("前一日 J " + jPrev.toFixed(1) + (jPrev < 20 ? "（超卖）" : "（未超卖）")));
    st(2, "K 线反包", "当日 K 线要包住前一天 K 线形成反包",
      b.close > p.high, "今收 " + b.close.toFixed(2) + " / 昨高 " + p.high.toFixed(2) + (b.close > p.high ? "（包住）" : "（未包住）"));
    st(3, "成交量反包", "成交量同样要反包住昨日的成交量",
      +b.volume > +p.volume, "今量 " + wan(b.volume) + " / 昨量 " + wan(p.volume));
    st(4, "涨停阳线（最佳）", "当日收出涨停阳线为最佳",
      (b.close > b.open && isZtBar(b, p, lim)), "涨 " + ((b.close / p.close - 1) * 100).toFixed(2) + "% · " + (isZtBar(b, p, lim) ? "涨停" : "非涨停") + "（书页：为最佳，不是硬条件）", "ref");
    var m5 = maAt(kl, n - 1, 5);
    st(5, "收盘站上 5 日均线", "并且收盘价要站上 5 日均线",
      m5 == null ? null : b.close > m5, "收盘 " + b.close.toFixed(2) + " / MA5 " + (m5 == null ? "—" : m5.toFixed(2)));
    var vr = 0, v5 = avgVol(kl, n - 2, 5);
    vr = (v5 && v5 > 0) ? b.volume / v5 : 0;
    var chg = (b.close / p.close - 1) * 100, mood = "";
    if (b.close > b.open) {
      if (vr < 1) mood = "缩量上攻 · 主力锁仓";
      else if (vr >= 1.8 && chg < 1) mood = "放量滞涨 · 抛盘增强";
      else if (vr >= 1.8) mood = "放量上攻 · 趋势加强";
      else mood = "平量滞涨 · 选择方向";
    } else {
      if (vr < 1 && chg > -3) mood = "缩放缓跌 · 抛盘减弱";
      else if (vr < 1) mood = "缩量大跌 · 没人敢接";
      else if (chg > -3) mood = "放量缓跌 · M 盘增强";
      else mood = "放量大跌 · 主力逃跑";
    }
    st(6, "量价八大口诀归类", "根据量价八大口诀进一步筛选股票", null,
      mood + "（量 " + vr.toFixed(2) + " 倍 5 日均量、涨 " + chg.toFixed(2) + "%）", "ref");
    var cc = chipConc(kl, n - 1, 120);
    st(7, "90%筹码集中度 <20%", "最后筛选 90% 筹码集中度小于 20% 的个股",
      cc ? cc.conc < 20 : null,
      cc ? ("90% 筹码集中度 " + cc.conc.toFixed(2) + "%（P5 " + cc.p5.toFixed(2) + " ~ P95 " + cc.p95.toFixed(2) + "，120 日成交量分布估算）" + (cc.conc >= 20 ? "（发散）" : "")) : "筹码分布算不出");
    st(8, "买入执行", "反包成立当日买入", null,
      "执行层：跌破反包日最低价止损；量价口诀为「抛盘增强」时不追", "exec");
    return wfFin("w21", "量价反包战法", steps, { extra: { jPrev: jPrev, mood: mood, conc: cc ? cc.conc : null } });
  }

  /* ---- 战法22 涨停三连阴低吸 ---- */
  function evalW22(kl, opt) {
    var o = opt || {}, n = kl ? kl.length : 0, steps = [];
    if (n < 20) return wfShort("w22", "涨停三连阴低吸", "日线不足 20 根（要覆盖首板 + 高开 + 三连阴）");
    var lim = limitPct(o.code, o.name), i, d0 = -1;
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    for (i = n - 1; i >= Math.max(1, n - 7); i--) if (isZtBar(kl[i], kl[i - 1], lim)) { d0 = i; break; }
    var oneWord = d0 >= 0 ? ((kl[d0].high - kl[d0].low) <= 0.011) : null;
    st(1, "首板涨停（缓慢上攻）", "第一天是涨停板，涨停板要缓慢上攻，不能一字涨停",
      d0 < 0 ? false : !oneWord,
      d0 < 0 ? "近 7 日无涨停板" : (kl[d0].date + " 涨停 " + ((kl[d0].close / kl[d0 - 1].close - 1) * 100).toFixed(2) + "%" + (oneWord ? "（一字板，不符合缓慢上攻）" : "（非一字，符合）")));
    var d1 = d0 >= 0 && d0 + 1 <= n - 1 ? kl[d0 + 1] : null;
    st(2, "次日高开", "涨停之后第二天需要高开",
      d1 ? d1.open > kl[d0].close : null,
      d1 ? (d1.date + " 开 " + d1.open.toFixed(2) + " / 前收 " + kl[d0].close.toFixed(2) + (d1.open > kl[d0].close ? "（高开）" : "（未高开）")) : "次日尚未走出");
    var d1SmallYang = null;
    if (d1) {
      var r1 = rngOf(d1) || 1e-6;
      d1SmallYang = (d1.close > d1.open && bodyOf(d1) <= r1 * 0.62);
    }
    st(3, "次日不是小阳线", "如果第二天是小阳线，无论接下来是何种走势都不能操作",
      d1SmallYang == null ? null : !d1SmallYang,
      d1SmallYang == null ? "次日尚未走出" : (d1SmallYang ? "次日是小阳线 → 直接放弃" : "次日不是小阳线"));
    var d2 = d0 >= 0 && d0 + 2 <= n - 1 ? kl[d0 + 2] : null;
    var d3 = d0 >= 0 && d0 + 3 <= n - 1 ? kl[d0 + 3] : null;
    var d4 = d0 >= 0 && d0 + 4 <= n - 1 ? kl[d0 + 4] : null;
    function isSmallYin(idx) {
      if (idx < 1 || idx > n - 1) return null;
      var b = kl[idx], rg = rngOf(b) || 1e-6, cg = (b.close / kl[idx - 1].close - 1) * 100;
      return b.close < b.open && bodyOf(b) <= rg * 0.62 && cg >= -4;
    }
    var three = (d2 && d3 && d4) ? (isSmallYin(d0 + 2) && isSmallYin(d0 + 3) && isSmallYin(d0 + 4)) : null;
    st(4, "三根小阴线", "涨停之后的三根阴线必须是小阴线（实体不超过振幅六成、跌幅不超过 4%）",
      three,
      (d2 && d3 && d4) ? ("三阴 " + d2.date + " / " + d3.date + " / " + d4.date + (three ? " 全部为小阴" : " 未全为小阴")) : "三阴尚未走完");
    var hold = (d2 && d3 && d4 && d0 >= 0) ? (Math.min(d2.low, d3.low, d4.low) > kl[d0].open) : null;
    st(5, "不破首板开盘价", "中间不能跌破涨停板的开盘价",
      hold, (d2 && d3 && d4 && d0 >= 0) ? ("三阴最低 " + Math.min(d2.low, d3.low, d4.low).toFixed(2) + " / 首板开盘 " + kl[d0].open.toFixed(2)) : "三阴尚未走完");
    var stair = (d2 && d3 && d4) ? (+d2.volume > +d3.volume && +d3.volume > +d4.volume) : null;
    st(6, "阶梯状缩量", "三根阴线对应的成交量呈阶梯状缩量形态",
      stair, (d2 && d3 && d4) ? ("三阴量 " + wan(d2.volume) + " → " + wan(d3.volume) + " → " + wan(d4.volume)) : "三阴尚未走完");
    st(7, "尾盘入场", "入场：尾盘最后 5 分钟入场", null,
      "执行层：三阴成立当天 14:55 前后（尾盘最后 5 分钟）低吸，不打提前量", "exec");
    st(8, "离场", "次日不强即走", null,
      "执行层：次日不高开、或跌破三阴最低价止损；反包上攻则持有到破 5 日线", "exec");
    return wfFin("w22", "涨停三连阴低吸", steps, {
      okNote: (d0 >= 0 && three) ? ("涨停三连阴成立 · 首板 " + kl[d0].date + " → 三阴 " + d4.date + " 尾盘低吸") : "",
      extra: { ztDate: d0 >= 0 ? kl[d0].date : "", yinEnd: d4 ? d4.date : "" }
    });
  }

  /* ---- 战法23 双阳定乾坤 ---- */
  function evalW23(kl, opt) {
    var o = opt || {}, n = kl ? kl.length : 0, steps = [];
    if (n < 40) return wfShort("w23", "双阳定乾坤", "日线不足 40 根（要覆盖首板 + 洗盘段 + 启动板）");
    var lim = limitPct(o.code, o.name), i, k;
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    var d2 = -1;
    for (i = n - 1; i >= Math.max(1, n - 6); i--) if (isZtBar(kl[i], kl[i - 1], lim)) { d2 = i; break; }
    var d1 = -1;
    if (d2 > 2) for (i = d2 - 2; i >= Math.max(1, d2 - 14); i--) if (isZtBar(kl[i], kl[i - 1], lim)) { d1 = i; break; }
    var vr1 = d1 > 0 ? (+kl[d1].volume / (+kl[d1 - 1].volume || 1)) : null;
    st(1, "倍量涨停启动", "涨停当天，相对前一天成交量是倍量涨停。股票启动前一般横盘整理、成交量低迷，放倍量涨停为启动信号",
      d1 < 0 ? false : (vr1 != null && vr1 >= 2),
      d1 < 0 ? "近 16 日未见第一根涨停板" : (kl[d1].date + " 首板，量 " + wan(kl[d1].volume) + " / 前一日 " + wan(kl[d1 - 1].volume) + " = " + (vr1 == null ? "—" : vr1.toFixed(2) + " 倍") + (vr1 != null && vr1 >= 2 ? "" : "（不足 2 倍）")));
    var wA = [], shrink = null, segTxt = "洗盘段尚未形成";
    var from = d1 >= 0 ? d1 + 1 : -1, to = d2 >= 0 ? d2 - 1 : -1;
    if (from > 0 && to >= from) {
      for (k = from; k <= to; k++) wA.push(+kl[k].volume);
      var up = 0, mx = 0;
      for (k = 1; k < wA.length; k++) if (wA[k] > wA[k - 1]) up++;
      for (k = 0; k < wA.length; k++) if (wA[k] > mx) mx = wA[k];
      /* 书页图是逐根缩量：允许一次反弹，末量要明显低于首根，且洗盘段任何一根都不得超过启动板量 */
      shrink = (up <= 1) && (wA[wA.length - 1] < wA[0] * 0.85) && (mx <= +kl[d1].volume);
      segTxt = "洗盘 " + wA.length + " 根量 " + wA.map(wan).join(" → ") + (shrink ? "（逐步缩量）" : "（未逐步缩量：有放量根）");
    } else if (from > 0 && to < from) {
      shrink = false; segTxt = "两板相邻，没有洗盘段";
    }
    st(2, "洗盘逐步缩量", "涨停后洗盘阶段，成交量要逐步缩量（主力不卖、让套牢盘与短线资金自己交筹码）", shrink, segTxt);
    st(3, "洗盘后再次涨停", "洗盘完成后再次出现涨停板（主力收集够筹码再次启动，这个板是主升启动信号）",
      d2 < 0 ? false : true,
      d2 < 0 ? "近 6 日未见第二根涨停板" : (kl[d2].date + " 第二板 " + ((kl[d2].close / kl[d2 - 1].close - 1) * 100).toFixed(2) + "%"));
    var gap = (d1 >= 0 && d2 >= 0) ? (d2 - d1 - 1) : null;
    st(4, "双阳间隔约 5 日", "双阳之间洗盘间隔 5 个交易日左右（太短吸不够筹码，太长人气散、趋势走坏）",
      gap == null ? false : (gap >= 3 && gap <= 7),
      gap == null ? "两板未齐" : ("间隔 " + gap + " 个交易日" + (gap >= 3 && gap <= 7 ? "（5 日左右）" : "（偏离 5 日：书页要求 5 个交易日左右）")));
    var higher = (d1 >= 0 && d2 >= 0) ? (kl[d2].close > Math.max(kl[d1].open, kl[d1].close)) : null;
    st(5, "第二板高于第一板实体", "第二个涨停板要高于第一个涨停板阳线实体位置（把近期被套资金全部解套，表现拉升决心）",
      higher, higher == null ? "两板未齐" : ("第二板收 " + kl[d2].close.toFixed(2) + " / 第一板实体上沿 " + Math.max(kl[d1].open, kl[d1].close).toFixed(2)));
    st(6, "主升启动信号", "第二个涨停板是启动主升的信号，叠加题材与板块强度成功率更高", null,
      "对照项：引擎只判形态，题材与板块看当日热点；同题材里挑最先起的那只", "ref");
    st(7, "入场执行", "第二板当天入场：早盘封板打，尾盘确认封住也跟", null,
      "执行层：09:35 扫早盘封板、14:55 扫尾盘封板；跌破第二板最低价走", "exec");
    st(8, "离场执行", "跌破第二个涨停板最低价离场；跌破第一板实体视为形态破坏", null,
      "执行层：先看第二板最低价，再看第一板实体上沿", "exec");
    return wfFin("w23", "双阳定乾坤", steps, {
      okNote: (d1 >= 0 && d2 >= 0 && shrink && higher) ? ("双阳定乾坤成立 · 首板 " + kl[d1].date + " → 启动板 " + kl[d2].date) : "",
      extra: { zt1: d1 >= 0 ? kl[d1].date : "", zt2: d2 >= 0 ? kl[d2].date : "", gap: gap }
    });
  }

  /* ---- 战法24 三连阴涨停 ---- */
  function evalW24(kl, opt) {
    var o = opt || {}, n = kl ? kl.length : 0, steps = [];
    if (n < 30) return wfShort("w24", "三连阴涨停", "日线不足 30 根（要覆盖涨停 + 三阴 + 反包）");
    var lim = limitPct(o.code, o.name), i;
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    var d0 = -1;
    for (i = n - 1; i >= Math.max(1, n - 8); i--) if (isZtBar(kl[i], kl[i - 1], lim)) { d0 = i; break; }
    var oneWord = null, tWord = null;
    if (d0 >= 0) {
      oneWord = (kl[d0].high - kl[d0].low) <= 0.011;
      tWord = (!oneWord) && (kl[d0].open >= kl[d0].high - 0.011) && (kl[d0].low <= kl[d0].high * 0.98);
    }
    st(1, "涨停非一字 / 非 T 字", "涨停板不可以是一字板、T 字板。实体板才能在拉升中吸引场外资金，追涨短线资金帮主力一起拉",
      d0 < 0 ? false : (!oneWord && !tWord),
      d0 < 0 ? "近 8 日无涨停板" : (kl[d0].date + " 涨停 开 " + kl[d0].open.toFixed(2) + " / 高 " + kl[d0].high.toFixed(2) + " / 低 " + kl[d0].low.toFixed(2) + (oneWord ? "（一字板）" : (tWord ? "（T 字板）" : "（实体板）"))));
    var d1 = (d0 >= 0 && d0 + 1 <= n - 1) ? kl[d0 + 1] : null;
    st(2, "次日见高价", "涨停次日见高价：长上影线冲高回落，让短线资金获利出局、前期套牢盘减亏出局",
      d1 ? (d1.high > kl[d0].high) : null,
      d1 ? (d1.date + " 高 " + d1.high.toFixed(2) + " / 涨停日高 " + kl[d0].high.toFixed(2) + (d1.high > kl[d0].high ? "（见了更高价）" : "（未破前高）")) : "次日尚未走出");
    var d2 = (d0 >= 0 && d0 + 2 <= n - 1) ? kl[d0 + 2] : null;
    var d3 = (d0 >= 0 && d0 + 3 <= n - 1) ? kl[d0 + 3] : null;
    var d4 = (d0 >= 0 && d0 + 4 <= n - 1) ? kl[d0 + 4] : null;
    /* 真实阴线 = 真阴（收 < 开），与「假阴线」（收 > 开但仍低于昨收）对立。
       v1.60.357：旧版要求「实体 ≥ 振幅 10%」，但书页 P90 的形态正是「长上影阴线」——
       上影越长实体占比越小，越是标准形态越被这条挡掉（真实数据 215 次够到第 3 步全被判假阴）。
       现改：只要收 < 开就算真阴，仅排除实体不足振幅 3% 的十字星。 */
    function realYin(b) {
      if (!b) return null;
      var rg = rngOf(b) || 1e-6;
      return b.close < b.open && bodyOf(b) >= rg * 0.03;
    }
    var three = (d1 && d2 && d3) ? (realYin(d1) && realYin(d2) && realYin(d3)) : null;
    st(3, "三根真实阴线", "真实阴线（收 < 开即算，长上影阴也算；只排除十字星）：不是主力大单砸跌停，而是散户自发行为、股价自由回落，主力洗盘概率偏大",
      three, (d1 && d2 && d3) ? ("三阴 " + d1.date + " / " + d2.date + " / " + d3.date + (three ? " 实体均为阴" : " 未全为真实阴线")) : "三阴尚未走完");
    var stair = (d1 && d2 && d3) ? (+d1.volume > +d2.volume && +d2.volume > +d3.volume) : null;
    st(4, "连续缩量", "真实阴线，连续缩量（缩量说明不是主力出货，是洗盘）",
      stair, (d1 && d2 && d3) ? ("三阴量 " + wan(d1.volume) + " → " + wan(d2.volume) + " → " + wan(d3.volume)) : "三阴尚未走完");
    var big = null;
    if (d4 && d3) {
      var rg4 = rngOf(d4) || 1e-6;
      big = d4.close > d4.open && d4.close > d3.open && bodyOf(d4) >= rg4 * 0.6 && ((d4.close / d3.close - 1) * 100) >= 3;
    }
    st(5, "大阳线反包", "此时大阳线反包缩量阴线为买入信号（收盘要盖过昨日阴线开盘价）",
      big, (d4 && d3) ? (d4.date + " 收 " + d4.close.toFixed(2) + " / 昨日阴线开 " + d3.open.toFixed(2) + (big ? "（反包成立）" : "（未反包）")) : "反包日尚未走出");
    var volUp = (d4 && d3) ? (+d4.volume > +d3.volume) : null;
    st(6, "反包放量", "反包当天成交量放大（书页图：成交量放量）",
      volUp, (d4 && d3) ? ("反包量 " + wan(d4.volume) + " / 前一日 " + wan(d3.volume)) : "反包日尚未走出");
    st(7, "买入执行", "大阳反包成立当天买入（尾盘确认收在阴线开盘价上方再进）", null,
      "执行层：14:55 尾盘确认；次日不涨反跌直接走", "exec");
    st(8, "离场执行", "跌破反包阳线最低价离场", null,
      "执行层：破反包阳线最低价清仓，不摊薄", "exec");
    return wfFin("w24", "三连阴涨停", steps, {
      okNote: (d0 >= 0 && big && volUp) ? ("三连阴涨停反包成立 · 涨停 " + kl[d0].date + " → 反包 " + d4.date) : "",
      extra: { ztDate: d0 >= 0 ? kl[d0].date : "", backDate: d4 ? d4.date : "" }
    });
  }

  /* ---- 战法25 双指标妖股（标准参数，书 P93—P95） ---- */
  function evalW25(kl, opt) {
    var o = opt || {}, n = kl ? kl.length : 0, steps = [];
    if (n < 70) return wfShort("w25", "双指标妖股（标准参数）", "日线不足 70 根（MACD 26 日 + MA20 要走出稳定值）");
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    var m = macdAt(kl, n - 1), mp = macdAt(kl, n - 2);
    var difUp = (m.dif != null && mp.dif != null) ? (m.dif > mp.dif) : null;
    st(1, "MACD 大于 0 且向上", "MACD 大于 0（0 线以上）并向上移动时，一般表示行情处于多头行情，可以买入开仓或多头持仓",
      m.dif == null ? null : (m.dif > 0 && difUp === true),
      "DIF " + (m.dif == null ? "—" : m.dif.toFixed(3)) + " · DEA " + (m.dea == null ? "—" : m.dea.toFixed(3)) + (difUp === false ? "（DIF 拐头向下）" : ""));
    var kd = kdjSeries(kl, 9, 3, 3);
    var lk = kd[n - 1], pk = kd[n - 2];
    var gold = (lk && pk) ? (lk.k > lk.d && pk.k <= pk.d && lk.k > pk.k) : null;
    st(2, "KDJ 金叉向上", "KDJ 金叉是 K 线从下向上与 D 线交叉、K 线上穿 D 线并形成有效向上突破（本章用默认 9,3,3）",
      gold, "K " + lk.k.toFixed(1) + " / D " + lk.d.toFixed(1) + " / J " + lk.j.toFixed(1) + (gold ? "（今日金叉向上）" : (lk.k > lk.d ? "（多头但今日未金叉）" : "（K 在 D 下方）")));
    var m20 = maAt(kl, n - 1, 20), c = kl[n - 1].close;
    st(3, "股价在 MA20 之上", "20 日均线是行情辅助线，价格突破辅助线意味着波段性中线行情开始向多",
      m20 == null ? null : c > m20, "收盘 " + c.toFixed(2) + " / MA20 " + (m20 == null ? "—" : m20.toFixed(2)));
    var m20p = maAt(kl, n - 2, 20);
    st(4, "MA20 持续向上攻击", "20 日均线为股价的行情辅助线，它对价格运行力度和趋势角度进行推进：须持续向上攻击，走平或拐头向下即不成立（书页 P94）",
      (m20 == null || m20p == null) ? null : m20 > m20p,
      (m20 == null || m20p == null) ? "MA20 数据不足" : ("MA20 " + m20.toFixed(2) + " / 前一日 " + m20p.toFixed(2) + (m20 > m20p ? "（向上）" : "（走平或向下）")));
    st(5, "股价小于 6 元", "股价小于 6 元：主力选择拉升标的时往往选低价股", c < 6,
      "收盘 " + c.toFixed(2) + " 元" + (c >= 6 ? "（超 6 元）" : ""));
    var nmS = String(o.name || "");
    st(6, "非 ST / 非 *ST", "非 ST、非 *ST：ST 指财务状况或其他状况异常，存在退市风险",
      nmS ? !/ST/i.test(nmS) : null, nmS ? ("名称 " + nmS + (/ST/i.test(nmS) ? "（ST 股剔除）" : "")) : "无名称数据 → 未判定");
    st(7, "叠加热门题材", "选出来之后叠加近期热门题材，成功率更高", null,
      "对照项：引擎只判形态，题材看当日热点", "ref");
    st(8, "买入执行", "五条同时满足即可开仓（分仓，不一把梭）", null,
      "执行层：站上 MA20 且 MA20 向上才开仓；跌破 MA20 走", "exec");
    return wfFin("w25", "双指标妖股（标准参数）", steps, { extra: { dif: m.dif, k: lk.k } });
  }

  /* ---- 战法26 双阳单阴 ---- */
  function evalW26(kl, opt) {
    var o = opt || {}, n = kl ? kl.length : 0, steps = [];
    if (n < 80) return wfShort("w26", "双阳单阴", "日线不足 80 根（要看前期震荡平台 + 60 日均线）");
    var i;
    function st(no, nm, book, ok, v, kind) { var x = { no: no, name: nm, book: book, ok: ok, v: v, kind: kind || "filter" }; steps.push(x); return x; }
    var d0 = kl[n - 4], d1 = kl[n - 3], d2 = kl[n - 2], d3 = kl[n - 1];
    var ma60 = maAt(kl, n - 2, 60), ma60now = maAt(kl, n - 1, 60);
    var hi = -1e9;
    for (i = Math.max(0, n - 66); i <= n - 7; i++) if (+kl[i].high > hi) hi = +kl[i].high;
    st(1, "大阳线站上 60 日线", "大阳线当天股价必须站上 60 日均线：60 日线是股价重要生命线，强势站上才有机会走出强势上涨形态",
      ma60 == null ? null : (+d2.close > ma60),
      ma60 == null ? "MA60 数据不足" : ("第二阳收 " + (+d2.close).toFixed(2) + " / MA60 " + ma60.toFixed(2)));
    var near = (hi > 0) ? ((+d2.close / hi - 1) * 100) : null;
    st(2, "前期平台高点附近", "股价在前期震荡平台高点附近：这里是大量套牢盘即将解套的位置，在此震荡能让散户轻松交出筹码",
      near == null ? null : (Math.abs(near) <= 5),
      near == null ? "看不出平台" : ("第二阳 " + (+d2.close).toFixed(2) + " / 平台高点 " + hi.toFixed(2) + "（" + (near >= 0 ? "+" : "") + near.toFixed(1) + "%）"));
    var twoYang = (+d1.close > +d1.open) && (+d2.close > +d2.open);
    var gain = (+d2.close / +d0.close - 1) * 100;
    st(3, "双阳涨幅 ≥5%", "当日双阳涨幅要达到 5% 以上，说明主力做多意愿比较强烈",
      twoYang ? (gain >= 5) : false,
      (twoYang ? "双阳 " + d1.date + " / " + d2.date + " 累计 " : "最近两根不是双阳，累计 ") + gain.toFixed(2) + "%");
    var vmax = Math.max(+d1.volume, +d2.volume), v0 = +d0.volume || 1;
    /* 书页备注①：双阳「成交量是前一天成交量的两倍以上」＝ 两根阳线各自相对其前一日都要 ≥2 倍（v1.60.355 收紧：原取两阳较大值，会放进「只有一根倍量」的形态） */
    var r1v = (+d1.volume / v0), r2v = (+d2.volume / (+d1.volume || 1)), rsv = ((+d1.volume + +d2.volume) / v0);
    /* 书页备注①：双阳成交量是前一天的两倍以上 —— 按「双阳合计」对前一日（启动前地量）比较；
       再加一道闸：第二阳不得缩到第一阳的一半以下，否则不算书页图里「双阳持续放量」 */
    st(4, "双阳量 ≥2 倍（合计）", "备注① 双阳：成交量是前一天成交量的两倍以上（双阳合计 ≥2 倍，且第二阳不缩半）",
      (rsv >= 2 && r2v >= 0.5),
      "阳1 " + wan(d1.volume) + " / 前日 " + wan(v0) + " = " + r1v.toFixed(2) + " 倍；阳2 " + wan(d2.volume) + " / 阳1 " + r2v.toFixed(2) +
      " 倍；双阳合计 " + rsv.toFixed(2) + " 倍" + ((rsv >= 2 && r2v >= 0.5) ? "" : (rsv < 2 ? "（合计不足 2 倍）" : "（第二阳缩过半）")));
    var yin = (+d3.close < +d3.open);
    var half = (vmax > 0) ? ((+d3.volume / +d2.volume) <= 0.5) : null;
    st(5, "单阴量为前阳一半", "备注② 单阴：成交量是前天阳线（第二根阳线）成交量的一半",
      yin ? half : false,
      yin ? ("单阴 " + d3.date + " 量 " + wan(d3.volume) + " / 前阳 " + wan(d2.volume) + " = " + ((+d3.volume / (+d2.volume || 1)) * 100).toFixed(0) + "%") : (d3.date + " 不是阴线（收 " + (+d3.close).toFixed(2) + " / 开 " + (+d3.open).toFixed(2) + "）"));
    var floor = (hi > 0 && ma60now != null) ? Math.min(hi, ma60now) : null;
    st(6, "回踩不破", "单阴之后回踩之前最高点或者回踩 60 日均线不破；跌破则不能视为主力洗盘",
      floor == null ? null : (+d3.low >= floor),
      floor == null ? "无法确定回踩位" : ("单阴最低 " + (+d3.low).toFixed(2) + " / 回踩位 " + floor.toFixed(2) + (hi > 0 && ma60now != null ? ("（平台高点 " + hi.toFixed(2) + " / MA60 " + ma60now.toFixed(2) + "）") : "")));
    st(7, "单阴当日买入", "双阳遇单阴介入点：单阴当日买入 / 回踩前期震荡平台上沿 / 回踩 60 日均线", null,
      "执行层：14:55 尾盘在单阴上买入，不再等次日", "exec");
    st(8, "离场执行", "跌破 60 日均线或前期平台高点离场（洗盘失败）", null,
      "执行层：破 MA60 或平台高点清仓", "exec");
    return wfFin("w26", "双阳单阴", steps, { extra: { plat: hi > 0 ? hi : null, ma60: ma60now } });
  }

  function byKey(k) {
    var i;
    for (i = 0; i < LIST.length; i++) if (LIST[i].key === k) return LIST[i];
    return null;
  }
  function evalAll(kl, keys, opt) {
    var picks = (keys && keys.length ? keys : []), items = [], i;
    for (i = 0; i < picks.length; i++) {
      if (picks[i] === "w1") items.push(evalW1(kl, opt));
      else if (picks[i] === "w2") items.push(evalW2(kl, opt));
      else if (picks[i] === "w3") items.push(evalW3(kl, opt));
      else if (picks[i] === "w4") items.push(evalW4(kl, opt));
      else if (picks[i] === "w5") items.push(evalW5(kl, opt));
      else if (picks[i] === "w6") items.push(evalW6(kl, opt));
      else if (picks[i] === "w7") items.push(evalW7(kl, opt));
      else if (picks[i] === "w8") items.push(evalW8(kl, opt));
      else if (picks[i] === "w9") items.push(evalW9(kl, opt));
      else if (picks[i] === "w10") items.push(evalW10(kl, opt));
      else if (picks[i] === "w11") items.push(evalW11(kl, opt));
      else if (picks[i] === "w12") items.push(evalW12(kl, opt));
      else if (picks[i] === "w13") items.push(evalW13(kl, opt));
      else if (picks[i] === "w14") items.push(evalW14(kl, opt));
      else if (picks[i] === "w15") items.push(evalW15(kl, opt));
      else if (picks[i] === "w16") items.push(evalW16(kl, opt));
      else if (picks[i] === "w17") items.push(evalW17(kl, opt));
      else if (picks[i] === "w18") items.push(evalW18(kl, opt));
      else if (picks[i] === "w19") items.push(evalW19(kl, opt));
      else if (picks[i] === "w20") items.push(evalW20(kl, opt));
      else if (picks[i] === "w21") items.push(evalW21(kl, opt));
      else if (picks[i] === "w22") items.push(evalW22(kl, opt));
      else if (picks[i] === "w23") items.push(evalW23(kl, opt));
      else if (picks[i] === "w24") items.push(evalW24(kl, opt));
      else if (picks[i] === "w25") items.push(evalW25(kl, opt));
      else if (picks[i] === "w26") items.push(evalW26(kl, opt));
      else if (String(picks[i]).indexOf("c_") === 0) {
        var cw = customByKey(picks[i]);
        if (cw) items.push(evalCustom(cw, kl, opt));
      }
    }
    var hits = items.filter(function (x) { return x.pass; }).map(function (x) { return x.key; });
    return { hits: hits, items: items, any: hits.length > 0 };
  }
  /* ---- v1.60.357 信号有效期窗口 ----
     26 个战法里大半是「多日形态」（涨停 → 洗盘 → 再涨停、五连小阳 → 大阳、三阴 → 反包……）。
     旧版只在「最后一根」上判，形态晚一天完成就再也看不见 —— 真实数据里 w9 / w16 / w24 / w23
     这类战法 confirmed 常年 0，用户以为是战法坏了。现在：最后一根不成立时，往前回退 1—3 根
     再判一次，命中则标 back（距今天数）与 sigDate（触发日），note 写「近 N 个交易日内触发」。
     口径边界：只回退 3 根（超过 3 根按「已过期、不追」处理，与书页「过期不追」一致）；
     回退只因「末根不成立」，不覆盖 confirmed 本身；short / info 态不回退（数据不足回退也没用）。 */
  var WIN_BACK = 3;
  function winWrap(fn) {
    return function (kl, opt) {
      var r = fn(kl, opt);
      if (!r || r.state === "confirmed" || r.state === "short" || r.state === "info") return r;
      if (!kl || kl.length < 80) return r;
      var b, sub, rr;
      for (b = 1; b <= WIN_BACK; b++) {
        sub = kl.slice(0, kl.length - b);
        if (sub.length < 70) break;
        rr = fn(sub, opt);
        if (rr && rr.state === "confirmed") {
          rr.back = b;
          rr.sigDate = sub[sub.length - 1].date;
          rr.windowed = true;
          /* 徽标已经写「近N日 · 触发 月-日」，note 保留战法原句，避免卡片上同一句话说两遍 */
          rr.note = rr.note || "";
          return rr;
        }
      }
      return r;
    };
  }
  var _W0 = { w1: evalW1, w2: evalW2, w3: evalW3, w4: evalW4, w5: evalW5, w6: evalW6,
    w7: evalW7, w8: evalW8, w9: evalW9, w10: evalW10, w11: evalW11, w12: evalW12,
    w13: evalW13, w14: evalW14, w15: evalW15, w16: evalW16, w17: evalW17, w18: evalW18,
    w19: evalW19, w20: evalW20, w21: evalW21, w22: evalW22, w23: evalW23, w24: evalW24,
    w25: evalW25, w26: evalW26 };
  evalW1 = winWrap(_W0.w1); evalW2 = winWrap(_W0.w2); evalW3 = winWrap(_W0.w3);
  evalW4 = winWrap(_W0.w4); evalW5 = winWrap(_W0.w5); evalW6 = winWrap(_W0.w6);
  evalW7 = winWrap(_W0.w7); evalW8 = winWrap(_W0.w8); evalW9 = winWrap(_W0.w9);
  evalW10 = winWrap(_W0.w10); evalW11 = winWrap(_W0.w11); evalW12 = winWrap(_W0.w12);
  evalW13 = winWrap(_W0.w13); evalW14 = winWrap(_W0.w14); evalW15 = winWrap(_W0.w15);
  evalW16 = winWrap(_W0.w16); evalW17 = winWrap(_W0.w17); evalW18 = winWrap(_W0.w18);
  evalW19 = winWrap(_W0.w19); evalW20 = winWrap(_W0.w20); evalW21 = winWrap(_W0.w21);
  evalW22 = winWrap(_W0.w22); evalW23 = winWrap(_W0.w23); evalW24 = winWrap(_W0.w24);
  evalW25 = winWrap(_W0.w25); evalW26 = winWrap(_W0.w26);

  var BOOK = { w1: evalW1, w2: evalW2, w3: evalW3, w4: evalW4, w5: evalW5, w6: evalW6,
    w7: evalW7, w8: evalW8, w9: evalW9, w10: evalW10, w11: evalW11, w12: evalW12,
    w13: evalW13, w14: evalW14, w15: evalW15, w16: evalW16,
    w17: evalW17,
    w18: evalW18,
    w19: evalW19,
    w20: evalW20,
    w21: evalW21,
    w22: evalW22,
    w23: evalW23,
    w24: evalW24,
    w25: evalW25,
    w26: evalW26 };
  /* v1.60.487 同侪基准检验登记表（规格 §14）：只用「留一法同侪等权」当基准，扣 0.3% 成本。
     没跑过检验的战法一律不登记——宁可缺，不用中性值冒充已检验。 */
  var PEER = {
    w1: {
      when: "v1.60.488", horizon: 20, n: 564, symbols: 10, bars: 50923,
      raw: 2.541, raw_t: 5.58, excess: 0.204, excess_t: 0.46,
      alpha: 0.17, alpha_t: 0.38, beta: 1.023, beta_t: 16.82, r2: 0.34,
      cluster_t: 0.31, boot_p: 0.615, boot_ci: [-0.659, 1.161], boot_blocks: 155,
      pivot_med: 93, pivot_n: 426, pivot_cover: 91.6,
      cross: "新浪 10 只（含中小盘）H20 超额 +0.35%（t=0.76）",
      small: { when: "v1.60.489", cap_lo: 27.7, cap_hi: 105.4, symbols: 10, bars: 30000,
               H3: { excess: -0.728, t: -3.45, alpha: -0.713, alpha_t: -2.8, beta: 0.898, neg: 8 },
               H5: { excess: -0.799, t: -2.93, alpha: -0.808, alpha_t: -2.83 },
               H10: { excess: -0.822, t: -1.86, alpha: -0.801, alpha_t: -2.07 },
               H20: { excess: -1.172, t: -2.13, alpha: -1.109, alpha_t: -2.14, p: 0.031, neg: 8 },
               verdict: "negative",
               text: "小市值 10 只（27.7–105.4 亿 / 30,000 根）四个持有期超额全为负：H3 −0.73%（聚类 t=−3.45）、H20 −1.17%（α −1.11%，t=−2.14，月块 p=0.031），8/10 标的为负" },
      mega: { when: "v1.60.490", cap_lo: 3457.2, cap_hi: 23847.5, symbols: 10, bars: 30000,
              H3: { excess: -0.153, t: -1.03, alpha: -0.139, alpha_t: -0.77, beta: 0.968 },
              H5: { excess: -0.250, t: -1.29, alpha: -0.236, alpha_t: -1.10 },
              H10: { excess: -0.119, t: -0.57, alpha: -0.111, alpha_t: -0.41 },
              H20: { excess: 0.180, t: 0.34, alpha: 0.191, alpha_t: 0.47, beta: 0.977, p: 0.697, neg: 7 },
              verdict: "none",
              text: "超大盘 10 只（3,457–23,848 亿 / 30,000 根）H20 超额 +0.18%（聚类 t=0.34、α +0.19%、t=0.47、β 0.977）—— 与中大盘同号，仍无 α" },
      micro: { when: "v1.60.490", cap_lo: 31.8, cap_hi: 44.2, symbols: 10, bars: 30000,
               H3: { excess: -0.633, t: -2.64, alpha: -0.592, alpha_t: -2.36, beta: 0.852 },
               H5: { excess: -1.025, t: -3.30, alpha: -0.917, alpha_t: -2.91 },
               H10: { excess: -1.045, t: -2.49, alpha: -0.867, alpha_t: -2.07 },
               H20: { excess: -1.960, t: -2.60, alpha: -1.676, alpha_t: -3.16, beta: 0.790, p: 0.001, neg: 8 },
               verdict: "negative",
               text: "微盘 10 只（31.8–44.2 亿 / 30,000 根）亏得最狠：H20 超额 −1.96%（聚类 t=−2.60、α −1.68%、t=−3.16、月块 p=0.001、CI 全负）、H5 −1.03%（t=−3.30），8/10 为负；β 只有 0.79" },
      gap: { when: "v1.60.491",
             buckets: [ { id: "g1_2", lo: 1, hi: 2, label: "1–2%" }, { id: "g2_3", lo: 2, hi: 3, label: "2–3%" }, { id: "g3_5", lo: 3, hi: 5, label: "3–5%" } ],
             layers: {
               mega:      { H20: [ { ex: 0.218, t: 0.26, a: 0.281, at: 0.56, p: 0.711 }, { ex: 0.414, t: 0.41, a: 0.437, at: 0.46, p: 0.663 }, { ex: -0.267, t: -0.32, a: -0.322, at: -0.34, p: 0.817 } ] },
               large_mid: { H20: [ { ex: 0.416, t: 0.48, a: 0.474, at: 0.80, p: 0.499 }, { ex: 1.015, t: 1.29, a: 0.905, at: 1.10, p: 0.170 }, { ex: -1.559, t: -2.63, a: -1.243, at: -1.50, p: 0.088 } ] },
               small:     { H20: [ { ex: -0.054, t: -0.11, a: -0.051, at: -0.10, p: 0.932 }, { ex: -2.193, t: -2.57, a: -2.222, at: -2.96, p: 0.005 }, { ex: -1.787, t: -2.96, a: -1.633, at: -2.14, p: 0.004 } ] },
               micro:     { H20: [ { ex: -1.220, t: -1.89, a: -1.003, at: -1.50, p: 0.038 }, { ex: -3.999, t: -2.63, a: -3.721, at: -3.61, p: 0.000 }, { ex: -1.669, t: -1.49, a: -1.270, at: -0.95, p: 0.194 } ] }
             },
             verdict: "banded",
             text: "高开分档：1–2% 在小市值/微盘几乎不亏（−0.05% / −1.22%），最毒的是 2–3%（小市值 −2.19%、微盘 −4.00%、t=−3.61）；大中盘反过来，只有 3–5% 才显著（−1.56%、t=−2.63）。超大盘三档全平" },
      grid: { when: "v1.60.492",
              holds: [3, 5, 10, 20],
              note: "格内 n<50 只报 n 与均值，不报显著性；t 为标的聚类 t",
              cell: {
                small: { g2_3: [ { h: 3, ex: -1.159, t: -2.29 }, { h: 5, ex: -2.027, t: -2.44 }, { h: 10, ex: -2.063, t: -2.57 }, { h: 20, ex: -2.193, t: -2.57 } ],
                         g1_2: [ { h: 3, ex: -0.732, t: -3.25 }, { h: 5, ex: -0.773, t: -3.57 }, { h: 10, ex: -0.404, t: -1.01 }, { h: 20, ex: -0.054, t: -0.11 } ] },
                micro: { g2_3: [ { h: 3, ex: -1.186, t: -2.63 }, { h: 5, ex: -1.339, t: -3.35 }, { h: 10, ex: -2.406, t: -3.08 }, { h: 20, ex: -3.999, t: -2.63 } ] },
                large_mid: { g3_5: [ { h: 3, ex: 0.149, t: 0.45 }, { h: 5, ex: -0.506, t: -1.43 }, { h: 10, ex: -1.112, t: -1.90 }, { h: 20, ex: -1.559, t: -2.63 } ] },
                mega: { flat: true, max_abs_t: 1.04, max_abs_mean: 0.462 }
              },
              sub23: { small: { lo: [-2.067, -2.01], hi: [-2.421, -1.96] }, micro: { lo: [-5.408, -3.41], hi: [-2.304, -1.10] } },
              verdict: "structural",
              text: "小票/微盘 2–3% 在 H3/5/10/20 四个持有期全负且 |t|≥2.2，微盘越长越亏（−1.19→−4.00%）；大中盘 3–5% 从 H10 起持续为负；超大盘 12 格一档没有。毒档与持有期无关，是结构性的" },      ladder: [
        { tag: "超大盘", cap_lo: 3457, cap_hi: 23847, h20: 0.180, h20_t: 0.34, alpha: 0.191, alpha_t: 0.47, beta: 0.977, verdict: "none" },
        { tag: "大中盘", cap_lo: 0, cap_hi: 0, h20: 0.203, h20_t: 0.31, alpha: 0.170, alpha_t: 0.38, beta: 1.023, verdict: "none" },
        { tag: "小市值", cap_lo: 27.7, cap_hi: 105.4, h20: -1.172, h20_t: -2.13, alpha: -1.109, alpha_t: -2.14, beta: 0.875, verdict: "negative" },
        { tag: "微盘", cap_lo: 31.8, cap_hi: 44.2, h20: -1.960, h20_t: -2.60, alpha: -1.676, alpha_t: -3.16, beta: 0.790, verdict: "negative" }
      ],
      liq: { when: "v1.60.493",
             weightings: { W0: "触发等权 w=n_s", W1: "标的等权 w=1", W2: "流动性加权 w=中位成交额/层内中位 clip 0.5-3" },
             conc: { mega_g2_3: 0.30, large_mid_g2_3: 0.18, small_g2_3: 0.07, micro_g2_3: 0.16 },
             robust_w1_h3: -1.97, robust: { micro_g2_3_H20: [-3.999, -2.63, -3.501, -2.89, -3.789, -2.45],
                       large_g3_5_H20: [-1.559, -2.63, -1.934, -2.87, -1.745, -2.70] },
             retracted: { large_g1_2_H20: [0.416, -0.041, -0.576], large_g2_3_H20: [1.015, 0.509, -0.052] },
             downgraded: { small_g2_3_W2_t: [-1.24, -1.90, -1.68, -1.85] },
             flips_W0_W1: 7,
             verdict: "weight_checked",
             text: "加权体检：微盘 2–3%（W0/W2 四期全过 2，W1 仅 H3 −1.97）与大中盘 3–5%（三口径全过 2）保留；小市值 2–3% 方向不变但 W2 下 t 掉到 −1.2~−1.9（降级为方向稳定）；大中盘 1–2%/2–3% 的正号在标的等权与流动性加权下消失（撤回）；48 格里 7 格在 W0/W1 间翻符号" },
      cap503: { when: "v1.60.503",
                cap_at_trigger: { rule: "历史流通市值 = 当前流通股本 × 当日收盘", band: "20-50亿",
                                  events: { g3_5: [589, 331, 258], g2_3: [558, 289, 269] },
                                  pass40: { g3_5: [3, 0], g2_3: [4, 0] },
                                  baseline_g3_5: { bull: [-0.697, -0.85], range: [-1.171, -1.62], bear: [-3.143, -2.00] },
                                  baseline_g2_3: { bull: [-2.753, -3.71], range: [0.056, 0.04], bear: [-0.982, -1.18] } },
                exit_pool: { scanned: 8000, cand: 246, pool: 215, span: ["2016", "2026"], bench: "sz399303",
                             events: { live: 577, dead: 2506 }, pass40: { live: 2, dead: 19 },
                             overall: { live: [-1.360, -3.19], dead: [-1.547, -5.62] },
                             g2_3: { pass40: [0, 1], overall: { live: [-1.251, -3.64], dead: [-0.926, -3.66] } } },
                text: "触发时市值把 3/40 筛成 0/40（43.8% 事件在带外）；退出交易 215 只同格 19/40、全样本 t=−5.62 → 负号不是幸存者造成的，降级结论反而加强，仓位仍不给" },
      pool39: { when: "v1.60.502", pool: { old: 20, add: 19, total: 39 }, events: { p20: 290, p39: 589 },
                universe: { codes: 4666, cand_micro: 1682, sampled: 44, kept: 19 },
                pass40: { p20: 25, p39: 3, new19: 0, sz399303_p39: 4, sh000852_p39: 1 },
                boot: { k: 300, mean: 0.46, median: 0, max: 13, ge20: 0 },
                baseline_p39: { bull: [-1.115, -1.22], range: [-1.246, -2.45], bear: [-2.674, -2.67] },
                g2_3_p39: { bull: [-2.523, -3.53], range: [-0.939, -1.55], bear: [-1.747, -2.87] },
                cross_p39: { A_by_B: 7, B_by_A: 0, bull: [-0.303, -0.30] },
                text: "20→39 只后 25/40 塌到 3/40；老 20 复现 25、新 19 是 0，300 次随机 20 只均值 0.46、上限 13 → 原结论是池子抽样特异性，证据降级为方向偏负、不可复现" },
      circ501: { when: "v1.60.501",
                 proxies: ["loo", "sz399303", "sh000852", "sh000905", "sh000001", "sh000300", "largemid"],
                 pass40: { loo: 25, sz399303: 16, sh000852: 8, sh000905: 5, sh000001: 4, sh000300: 2, largemid: 0 },
                 half: { A: 18, B: 23 }, selfnet: { loo: 24, halfB: 24, halfA: 19 },
                 cross: { A_by_B: 0, B_by_A: 0 },
                 agree: { sz399303: 0.8092, sh000852: 0.7662, sh000905: 0.7456 },
                 text: "代理越贴市值层越硬（同侪 25 → 国证2000 16 → 中证1000 8 → 中证500 5 → 沪深300 2），半池自净仍 24/40，交叉外推 0/40 属功效不足、不可判" },
      grid120: { when: "v1.60.500", proxies: ["loo", "sh000001", "sh000300"], thrs: [0.06, 0.08, 0.10, 0.12, 0.14],
                 lbs: [30, 40, 50, 60, 70, 80, 90, 100], min_n: 10, total: 120,
                 cells: {
                   micro_g3_5_H5: { loo: 25, sh: 4, hs300: 2, any: 27, all3: 0,
                                    holes: { lb30: 0, lb70: 0, thr14: "only 90-100" } },
                   others: { loo: 0, sh: 0, hs300: 0, all3: 0 }
                 },
                 text: "3 代理×5 阈值×8 窗口=120 格：三代理全过 0/40；层内等权 25/40、上证 4/40、沪深300 2/40；30 日窗口全破、±14% 仅 90–100 日过；对照组 5 格 120 格全 0，全部作废" },
      bench: { when: "v1.60.499", index: { sh000001: [3000, "2014-08-08", "2026-12-11"], sh000300: [3000, "2014-08-08", "2026-12-11"] },
               cells: {
                 micro_g3_5_H5: { loo: [-2.161, -2.10, -1.702, -2.75, -4.527, -3.01], loo_pass: true,
                                  sh: [-1.459, -1.35, -2.642, -3.61, -3.355, -2.13], sh_pass: false,
                                  hs300: [-1.147, -1.32, -2.516, -3.98, -3.441, -2.64], hs300_pass: false,
                                  agree: [283, 198, 0.700], sh_grid: "4/40",
                                  sh_pass_combos: ["t08_lb100", "t12_lb060", "t14_lb060", "t14_lb070"] },
                 others: { pass_sh: "0/40" }
               },
               text: "换成上证/沪深300 后该格三档仍全负（仅微盘代理判牛；上证牛市档 t 掉到 −1.35），两套代理标签一致率仅 70.0%，上证 40 口径只有 4/40 通过且集中长窗口宽阈值；性质降为方向跨市况、显著性看代理，仓位仍不给" },
      sens: { when: "v1.60.498", thrs: [0.08, 0.10, 0.12], lbs: [40, 60, 80], min_n: 10, combos: 9,
              cells: {
                micro_g3_5_H5: { pass: 8, fail: ["t12_lb40"], fail_bear: [-2.404, -1.96], worst_range: [-1.702, -2.75], best_bear: [-4.527, -3.01] },
                micro_g2_3_H5: { pass: 0, bull_positive: [[1.247, 0.65], [1.004, 0.53]] },
                micro_g3_5_H20: { pass: 0, bear_positive: [[0.172, 0.08], [0.699, 0.32]] },
                small_g3_5_H5: { pass: 0, bull_positive_n: 4 },
                small_g3_5_H20: { pass: 0 },
                large_mid_g3_5_H20: { pass: 0 }
              },
              text: "微盘 3–5% × 5 日在 ±8/10/12% × 40/60/80 日 9 种口径里 8 种通过（唯一失手 ±12%/40 日熊市 −2.404%，t=−1.96），其余 5 格 0/9；纪律不变，仓位仍不给" },
      reg: { when: "v1.60.497", thr: [0.10, -0.10], lookback: 60,
             cells: {
               micro_g3_5_H5: { bull: [-2.161, -2.10, 0.318], range: [-1.702, -2.75, 0.516], bear: [-4.527, -3.01, 0.166],
                                loo: { bull: [-2.353, -4.45], range: [-2.891, -4.83], bear: [-2.052, -3.66] }, verdict: "cross_regime" },
               micro_g2_3_H5: { bull: [-1.307, -1.62], range: [-0.592, -1.07], bear: [-1.475, -1.67], verdict: "none_significant" },
               micro_g3_5_H20: { range: [-2.603, -2.68], bull: [-1.788, -0.94], bear: [-1.009, -0.33], verdict: "range_only" },
               small_g3_5_H5: { bull: [0.246, 0.33], range: [-0.412, -0.43], bear: [-1.887, -2.47], verdict: "bear_only" },
               small_g3_5_H20: { bull: [-1.759, -1.27], range: [-1.064, -1.05], bear: [-3.061, -1.67], verdict: "none_significant" },
               large_mid_g3_5_H20: { bull: [-0.168, -0.05], range: [-0.820, -1.08], bear: [-2.436, -0.88], verdict: "none_significant" }
             },
             text: "微盘 3–5% × 5 日在牛/震荡/熊三档全负且全过 2（−2.161/−1.702/−4.527），剔任一市况仍 t≤−3.66，唯一跨市况一致；微盘 2–3% 三档全不显著，微盘 20 日只在震荡，小市值 5 日牛市翻正 +0.246%" },
      tw: { when: "v1.60.496", B: 2000, win: 24, span: ["2016-01", "2026-12"],
            cells: {
              micro_g3_5_H5: { base: [-2.35, -6.27], time: 0.99, dual: 0.92 },
              micro_g2_3_H5: { base: [-1.03, -3.27], time: 0.54, dual: 0.55, sym: 0.925 },
              micro_g1_2_H5: { base: [-0.86, -2.73], time: 0.60, dual: 0.56 },
              micro_g3_5_H20: { base: [-1.97, -2.53], time: 0.35, dual: 0.44 },
              micro_g2_3_H20: { base: [-1.99, -2.13], time: 0.38, dual: 0.51 },
              small_g3_5_H20: { base: [-1.71, -2.95], time: 0.48, dual: 0.53, sym: 0.84 },
              small_g2_3_H20: { base: [-1.32, -1.63], time: 0.13, dual: 0.30 },
              large_g3_5_H20: { base: [-1.28, -1.37], time: 0.14, dual: 0.34 }
            },
            verdict: "only_one_alive",
            text: "时间窗 + 标的双重抽样：只有微盘 3–5% × 5 日活着（99% / 92%）；微盘 2–3% × 5 日从 92.5% 掉到 54%，小市值 3–5% × 20 日从 84% 掉到 48%，20 日窗口全线作废" },
      boot: { when: "v1.60.495", B: 2000,
              rule: { structural: 0.8, stable: 0.5 },
              cells: {
                micro_g3_5_H5: { base: [-2.35, -6.27], n10: 0.98, n20: 1.00 },
                micro_g2_3_H5: { base: [-1.03, -3.27], n10: 0.65, n20: 0.92 },
                micro_g3_5_H20: { base: [-1.97, -2.53], n10: 0.45, n20: 0.70 },
                micro_g2_3_H20: { base: [-1.99, -2.13], n10: 0.58, n20: 0.59 },
                small_g3_5_H20: { base: [-1.71, -2.95], n10: 0.48, n20: 0.75, n25: 0.84 },
                small_g2_3_H20: { base: [-1.32, -1.63], n25: 0.36 },
                large_g3_5_H20: { base: [-1.28, -1.37], n10: 0.29, n15: 0.33 },
                mega_best: { base: [-0.54, -2.24], n20: 0.63 }
              },
              verdict: "boot_graded",
              text: "标的重抽样 2,000 次：微盘 3–5% H5 存活 98%/100%（唯一结构性），同档 H20 只有 45%→70%，微盘 2–3% H20 58%→59%；小市值 3–5% H20 从 48%(n10) 升到 84%(n25)。定档：≥80% 结构性、50–80% 方向稳定、<50% 样本运气" },
      pool: { when: "v1.60.494",
              pools: { old: [10, 10, 20, 10], new: [20, 17, 25, 20], added: 32, bars_per: 3000 },
              added_by_layer: { mega: 10, large_mid: 7, small: 5, micro: 10 },
              cells: {
                small_g2_3_H20: { old: [-2.193, -2.57], new: [-1.548, -1.88] },
                small_g3_5_H20: { old: [-1.787, -2.96], new: [-1.834, -3.37] },
                micro_g2_3_H20: { old: [-3.999, -2.63], new: [-2.228, -2.08], W3: [-0.938, -0.70] },
                micro_g3_5_H20: { old: [-1.669, -1.49], new: [-2.192, -2.98] },
                micro_g1_2_H20: { old: [-1.220, -1.89], new: [-1.276, -2.56], W1: [-1.359, -2.72], W2: [-1.226, -2.83], W3: [-1.519, -2.57] },
                large_g3_5_H20: { old: [-1.559, -2.63], new: [-1.217, -1.52] },
                micro_g3_5_H5: { new: [-2.119, -5.31, -6.27, -4.49, -6.33] }
              },
              all4: { old: 8, new: 11 },
              verdict: "pool_flip",
              text: "扩池到 20/17/25/20 只后「2–3% 最毒」不成立：小市值 2–3% 掉到 −1.548%（t=−1.88）、3–5% −1.834%（−3.37）；微盘 2–3% 掉到 −2.228%（−2.08）、3–5% 升到 −2.192%（−2.98）。毒档移回 3–5%，大中盘 3–5% 同时降级" },
      verdict: "none",
      text: "20 日超额 +0.20%（α=+0.17%、t=0.38；聚类 t=0.31；月块 bootstrap p=0.62、155 块）—— β=1.02、R²=0.34，追涨只是 20 天的市场暴露"
    }
  };
  function peerOf(k){ return PEER[k] || null; }
  return {
    LIST: LIST, byKey: byKey, evalAll: evalAll, evalW1: evalW1, evalW2: evalW2,
    evalW3: evalW3, evalW4: evalW4, evalW5: evalW5, evalW6: evalW6, evalW7: evalW7,
    evalW8: evalW8, evalW9: evalW9, evalW10: evalW10, evalW11: evalW11, evalW12: evalW12,
    evalW13: evalW13, evalW14: evalW14, evalW15: evalW15, evalW16: evalW16,
    evalW17: evalW17,
    evalW18: evalW18,
    evalW19: evalW19,
    evalW20: evalW20,
    evalW21: evalW21,
    evalW22: evalW22,
    evalW23: evalW23,
    evalW24: evalW24,
    evalW25: evalW25,
    evalW26: evalW26,
    PEER: PEER, peerOf: peerOf,
    emotionOf: emotionOf, emotion: emotionOf,
    evalBook: function (k, kl, opt) { return BOOK[k] ? BOOK[k](kl, opt) : null; },
    BOOK: BOOK, CODEWORDS: CODEWORDS, codeWord: codeWord, monthAgg: monthAgg, cciAt: cciAt,
    limitPct: limitPct, avgVol: avgVol, VERSION: "1.60.383", WIN_BACK: WIN_BACK,
    LIB: LIB, parseText: parseText, evalCustom: evalCustom, condLabel: condLabel,
    loadCustom: loadCustom, saveCustom: saveCustom, customByKey: customByKey,
    auctionGet: auctionGet, auctionSet: auctionSet, auctionAll: auctionAll
  };
})();
if (typeof module !== "undefined" && module.exports) module.exports = WF;



