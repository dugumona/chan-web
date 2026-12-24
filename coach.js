/* v1.60.215 3号复盘副驾：只读、四段、数字只来自引擎
   设计边界：
   1) 不新增主导航；只在分析结果和复盘页各挂一个入口。
   2) 点位、方向、仓位一律取现有引擎/操作卡；3号只解释，不生成数字、不改规则。
   3) 本地规则版永远可用；配置了中转时才可点“AI 深化”，AI 文案必须用占位符，发现未授权数字就丢弃。
   4) 每次生成存本机一条，最多 80 条；不自动上云。 */
var COACH = (function(){
  var K_LOG = "ct_coach_log_v1";
  var K_CFG = "ct_evo_cfg_v1";
  var MAX_REC = 80;
  var analysisCtx = null;
  var reviewCtx = null;
  var lastAnalysisRec = null;
  var lastReviewRec = null;

  function $(id){ return document.getElementById(id); }
  function e(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
  function nvget(k){ try { return (typeof nvGet==="function") ? nvGet(k) : localStorage.getItem(k); } catch(err){ return null; } }
  function nvset(k,v){ try { if (typeof nvSet==="function") nvSet(k,v); else localStorage.setItem(k,v); } catch(err){} }
  function read(k,d){ try { var s=nvget(k); return s ? JSON.parse(s) : d; } catch(err){ return d; } }
  function save(k,v){ nvset(k, JSON.stringify(v)); }
  function cfg(){
    var c=read(K_CFG,{});
    return { url:c.url||"", model:c.model||"gpt-4o-mini", token:c.token||"" };
  }
  function hasCfg(){ return !!cfg().url; }
  function r2(x){ var n=Number(x); return isFinite(n) ? Math.round(n*100)/100 : null; }
  function fixed(x,fb){ var n=r2(x); return n===null ? (fb||"—") : n.toFixed(2); }
  function day(){
    var d=new Date();
    return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2);
  }
  function stamp(){
    var d=new Date();
    return day()+" "+("0"+d.getHours()).slice(-2)+":"+("0"+d.getMinutes()).slice(-2);
  }
  function clip(s,n){ s=String(s==null?"":s); return s.length>(n||60) ? s.slice(0,n||60)+"…" : s; }

  /* ---------- 本机记录 ---------- */
  function log(){ var a=read(K_LOG,[]); return Array.isArray(a)?a:[]; }
  function persist(a){ if(a.length>MAX_REC) a=a.slice(0,MAX_REC); save(K_LOG,a); }
  function upsert(rec){
    var a=log(), hit=-1;
    for(var i=0;i<a.length;i++) if(a[i].id===rec.id){ hit=i; break; }
    if(hit>=0) a[hit]=rec; else a.unshift(rec);
    persist(a);
  }
  function history(kind,n){
    return log().filter(function(x){ return x.kind===kind; }).slice(0,n||2);
  }
  function weekly(){
    var cut=Date.now()-7*24*3600*1000, all=log(), a=all.filter(function(x){
      var t=Date.parse(x.ts||""); return isFinite(t) && t>=cut;
    });
    return { total:all.length, recent:a.length, analysis:a.filter(function(x){return x.kind==="analysis";}).length,
             review:a.filter(function(x){return x.kind==="review";}).length };
  }

  /* ---------- 占位符：AI 只写文字，不写数字 ---------- */
  function fill(t,nums){
    return String(t==null?"":t).replace(/\{([a-z0-9_]+)\}/gi,function(m,k){
      return Object.prototype.hasOwnProperty.call(nums,k) ? String(nums[k]) : m;
    });
  }
  function placeholders(t){
    var out=[], re=/\{([a-z0-9_]+)\}/gi, m;
    while((m=re.exec(String(t||"")))!==null) out.push(m[1]);
    return out;
  }
  function hasRawDigits(t){
    var s=String(t||"");
    s=s.replace(/\{[a-z0-9_]+\}/gi,"");       // 占位符本身不含数字
    s=s.replace(/T\+0/g,"");                  // 允许 T+0 这个固定术语
    s=s.replace(/30分钟|60分钟|15分钟|5分钟|1分钟/g,""); // 级别名允许
    return /[0-9]/.test(s);
  }
  function numPack(n){
    var o={};
    Object.keys(n||{}).forEach(function(k){ o[k]=n[k]==null?"—":String(n[k]); });
    return o;
  }

  /* ---------- 本地四段 ---------- */
  function stanceColor(k){
    return k==="可试单"?"#137333":(k==="先离场"?"#c62828":(k==="只做反弹"?"#b45309":(k==="等回踩"||k==="区间操作"?"#1a56a0":"#5f6368")));
  }
  function posText(price,zd,zg){
    if(!isFinite(price)||!isFinite(zd)||!isFinite(zg)) return "中枢位置待定";
    if(price>zg) return "在中枢上方";
    if(price<zd) return "在中枢下方";
    return "在中枢内";
  }
  /* v1.60.224：行动级与类型名解耦。只有引擎给出 tradeable 才算可交易；
     观察态、no_lower、data_gap、downgraded_* 都不得被话术升格。 */
  function candidateTradable(c){
    if(!c) return false;
    if(String(c.type||"").indexOf("观察")>=0) return false;
    return String(c.actionability||"")==="tradeable";
  }
  function candidateStateText(c){
    var a=String((c&&c.actionability)||""), o=String((c&&c.bsp_state_original)||"");
    if(a==="tradeable") return "次级别确认";
    if(a==="no_lower"||o==="unverified_no_lower") return "未接次级别，未确认";
    if(a==="data_gap"||o==="unverified_uncovered") return "次级别数据未覆盖";
    if(a==="downgraded_opposed"||o==="invalidated_lower"||o==="invalidated") return "次级别有反证/已失效";
    if(a==="downgraded_nodiv"||o==="failed_lower") return "次级别无同向背驰";
    if(a==="downgraded_time") return "次级别时间错位";
    if(a==="pending_confirmation"||o.indexOf("pending")===0) return "次级别待确认";
    return "未确认";
  }
  function latestCand(arr){
    var best=null;
    (arr||[]).forEach(function(c){
      if(!best) { best=c; return; }
      var cd=String(c.date||""), bd=String(best.date||"");
      if(cd>bd || (cd===bd && (Number(c.pen_idx)||0)>(Number(best.pen_idx)||0))) best=c;
    });
    return best;
  }
  function candidateLineFor(cands){
    var arr=cands||[];
    var buy=arr.filter(function(c){ return c.dir==="多" && candidateTradable(c); });
    var sell=arr.filter(function(c){ return c.dir==="空" && candidateTradable(c); });
    var last=buy.length?latestCand(buy):(sell.length?latestCand(sell):latestCand(arr));
    if(buy.length){
      return "最近有可交易买点："+(last.type||"买点")+(last.date?"（"+last.date+"）":"")+"；但它只说明结构点成立过，现价是否还在可执行区，要看上面的买区。";
    }
    if(sell.length){
      return "最近有可交易卖点："+(last.type||"卖点")+"；本级别没有买点支撑，别把反弹当反转。";
    }
    if(last){
      if(String(last.type||"").indexOf("观察")>=0){
        return "最近只有观察态："+(last.type||"观察")+"；观察不等于触发，不能当买卖点用。";
      }
      return "最近只有候选："+(last.type||"候选")+"（"+candidateStateText(last)+"）；未过确认，不能当买卖点用。";
    }
    return "当前没有买卖点候选；结论只能由中枢位置和背驰给，不能硬编一个买点。";
  }
  function ruleText(f){
    var map={
      DATA_BARS:"K 线不足，笔和中枢可能只是样本噪声",
      DATA_PENS:"笔太少，结构还没成形",
      PEN_ALT:"笔没有交替，端点可能连错",
      PIVOT_BOX:"中枢区间异常，点位不可信",
      BSP_DIR:"买卖点方向和结构矛盾",
      PLAN_STOP:"有入场点却没有止损，风险不可控",
      PLAN_TP:"有入场点却没有目标，盈亏比算不出",
      PLAN_ORDER:"止损、入场、目标的顺序错了",
      PLAN_RISK:"止损距离太远，仓位稍大就超风险",
      PLAN_RR:"盈亏比小于一，期望值为负"
    };
    return map[f&&f.rule_id]||"";
  }
  function findingRisk(rec,plan){
    var fs=(rec&&rec.findings)||[];
    var hi=fs.filter(function(x){return x.severity==="high";})[0] ||
           fs.filter(function(x){return x.severity==="medium";})[0];
    if(hi && ruleText(hi)) return "最可能错在“"+ruleText(hi)+"”。这是本地确定性检查，不是模型猜的。";
    if(plan&&plan.stale){
      if(plan.pos==="above") return "最可能错在把“离上沿太远”当成“马上会跌回来”：现价在中枢上方且远离，买区只是回踩位，不回抽就不做，别追高。";
      return "最可能错在把失效中枢当现役：现价离买区已经太远，点位只能当历史参考，不能当今天必须执行的价。";
    }
    if(!plan||!isFinite(plan.boxZG)) return "最可能错在结构还没成形就下结论：没有有效中枢时，任何点位都只是临时估算。";
    return "";
  }
  function auditRec(d,kl,meta){
    try {
      var rep=SUBAGENT.build(d,kl,meta);
      var dec=EVO._tests.makeDecision(rep,d,kl,meta);
      var checks=EVO._tests.localChecks(rep,d,dec);
      return { findings:checks.findings, local_verdict:checks.verdict };
    } catch(err){ return null; }
  }
  function analysisDraft(o){
    var d=o.d, kl=o.kl, meta=o.meta||{};
    var ctx=rvCtxFromAnalysis(d,kl,meta.level||"");
    if(!ctx) {
      return { ok:false, conclusion:"这次没有有效中枢，生成不了可执行的四段。先看下方详细分析，等笔/段成形再解读。",
               evidence:["结构数据不足，不能硬编一个结论。","点位、方向、仓位都应留空。","先补齐至少一段可确认的笔/段，再谈方向和点位。"],
               risk:"最可能错在把数据不足当成“没有机会”：其实是还不能判。",
               next:"只做一件事：先补数据或换更长历史，等中枢成形再回来。", nums:{}, stance:"数据不足" };
    }
    var adv=rvAdviseFromStruct(ctx.plan,ctx);
    var st=rvOpStance(adv,ctx);
    var plan=ctx.plan;
    var rec=auditRec(d,kl,meta);
    var price=r2(ctx.price), zd=r2(plan.boxZD), zg=r2(plan.boxZG), dd=r2(plan.boxDD), gg=r2(plan.boxGG);
    var nums={ price:fixed(ctx.price), entry:fixed(adv&&adv.entry), stop:fixed(adv&&adv.stop),
      tp1:fixed(adv&&adv.tp1), tp2:adv&&adv.tp2?fixed(adv.tp2):"—",
      zd:fixed(plan.boxZD), zg:fixed(plan.boxZG), dd:fixed(plan.boxDD), gg:fixed(plan.boxGG),
      size:adv&&adv.size?adv.size:"—", cycle:adv&&adv.cycle?adv.cycle:"—", level:meta.level||"—" };
    if(o.levels&&o.levels.length) nums.levels=String(o.levels.length);
    var key=st.key||"按计划执行";
    var concl,next;
    if(key==="可试单"){
      concl="这次结论是“可试单”，不是“马上满仓”：现价 {price} 已在买区，先按 {size} 分批，跌破 {stop} 就认错。";
      next="只做一件事：按 {size} 分批试单，成交后立刻把止损放到 {stop}；没成交不追。";
    } else if(key==="等回踩"){
      concl="这次结论是“等回踩”：结构没坏，但现价还不在舒服的买区，追进去容易买在回抽前。";
      next="只做一件事：等回到 {entry} 附近并出现止跌，再考虑试单；不到就不做。";
    } else if(key==="观望"){
      concl="这次结论是“观望”：不是看空，而是现在没有可执行的点位；先让结构自己走。";
      next="只做一件事：把 {entry} 和 {stop} 记进自选提醒，价格没到就不动手。";
    } else if(key==="先离场"){
      concl="这次结论是“先离场”：现价已经跌破 {stop}，再谈补仓或抄底都是把错误放大。";
      next="只做一件事：先处理已有仓位，跌破 {stop} 不补；等新中枢成形再谈下一次。";
    } else if(key==="只做反弹"){
      concl="这次结论是“只做反弹”：中枢已失效，波段仓位归零；反弹只按短差做，不按趋势拿。";
      next="只做一件事：只在 {entry} 附近试反弹，到区间中位就走，跌破 {stop} 停手。";
    } else if(key==="区间操作"){
      concl="这次结论是“区间操作”：上沿卖、下沿买，中间不动；把趋势单的思路收起来。";
      next="只做一件事：下沿 {entry} 附近买、上沿 {tp1} 附近卖；跌破 {stop} 离场。";
    } else {
      concl="这次结论是“按计划执行”：结构给了条件，接下来只核对价格有没有走到条件上。";
      next="只做一件事：按上方操作卡执行，先设止损 {stop}，再谈目标 {tp1}。";
    }
    /* v1.60.224：可交易只能由 actionability=tradeable 决定，不能只看类型名。
       原文三类买卖点都要求次级别确认；no_lower / data_gap / downgraded_* 只是候选或证据缺口，
       把它们写成“可交易”正是 e-20261124-009（一买候选被直接当买点读）的复发。 */
    var cands=ctx.cands||[];
    var candLine=candidateLineFor(cands);
    var trend=String((ctx.struct&&(ctx.struct.effective_trend||ctx.struct.trend))||"结构未定")
      .replace(/上破\s*ZG=\d+(?:\.\d+)?/g,"上破中枢上沿").replace(/跌破\s*ZD=\d+(?:\.\d+)?/g,"跌破中枢下沿")
      .replace(/ZG=\d+(?:\.\d+)?/g,"中枢上沿").replace(/ZD=\d+(?:\.\d+)?/g,"中枢下沿")
      .replace(/\d+(?:\.\d+)?/g,"…");
    var div="";
    try {
      var dv=d.divergence;
      if(dv&&dv.weakened) div="本级别最近有"+(String(dv.dir)==="up"?"顶背驰":"底背驰")+"，力度已衰减";
      else div="本级别没有确认背驰，别把中枢震荡当趋势";
    } catch(err){ div="背驰状态未读到"; }
    var risk=findingRisk(rec,plan);
    if(!risk){
      if(key==="可试单"||key==="等回踩"||key==="按计划执行"){
        risk="最可能错在把“结构成立”当成“现在必须做”：结构只给条件，成交和止损才决定这笔交易的对错。";
      } else if(key==="观望"){
        risk="最可能错在闲不住：没有买点的时候硬找买点，通常会把中枢震荡做成追涨杀跌。";
      } else {
        risk="最可能错在把短差当趋势：反弹或区间操作只赚差价，不拿成中线仓。";
      }
    }
    if(o.levels&&o.levels.length>1){
      risk += " 本次是 {levels} 级联立，最大级别只定方向；小级别给的点位若和大级别相反，宁可不做。";
    }
    return { ok:true, kind:"analysis", conclusion:concl,
      evidence:[
        "锚定中枢 {zd}~{zg}，现价 {price} "+posText(price,zd,zg)+"；买区、止损、目标都由这座中枢算出，不是模型猜的。",
        candLine,
        "结构是“"+trend+"”；"+div+"。"
      ],
      risk:risk, next:next, nums:nums, stance:key, color:stanceColor(key),
      code:(meta.code||""), name:(meta.stock||meta.code||"标的"), level:meta.level||"" };
  }
  function reviewDraft(x){
    if(!x||!x.best||!x.inp){
      return { ok:false, conclusion:"还没有今日复盘数据。先点上方“生成复盘与次日展望”，再让 3 号复盘。",
               evidence:["没有盘面输入，就不能编情景。","先填上证收盘、风控线、成交额、涨停家数。","输入不真实，后面的概率和方向排序都会失真。"],
               risk:"最可能错在跳过输入直接要结论：输入不真实，后面的概率全是假的。",
               next:"只做一件事：先补盘面输入并生成复盘。", nums:{}, stance:"待生成" };
    }
    var best=x.best, inp=x.inp, rows=x.rows||[], top=rows[0]||{}, second=rows[1]||{};
    var bestName=String(best.name||"基准").replace(/（基准）/g,"").trim()||"基准";
    var nums={ best:bestName, pct:best.pct, pos:x.pos||"—", low:fixed(inp.low),
      idx:fixed(inp.idx), amt:fixed(inp.amt), zt:inp.zt==null?"—":String(inp.zt),
      top:top.dir||"—", topScore:top.score==null?"—":String(top.score),
      second:second.dir||"—", secondScore:second.score==null?"—":String(second.score),
      amtGate:"1.8" };
    var concl="今日基准是“{best}”（{pct}%），建议 {pos}；先按 {low} 风控线决定做不做，不按涨跌猜。";
    var ev1="基准情景“{best}”概率 {pct}%，是规则算出的最高路径；概率高只代表赔率，不代表明天一定这样走。";
    var ev2="方向排序第一是“{top}”（{topScore}分），第二是“{second}”（{secondScore}分）；只做有涨停池和量能配合的那一个。";
    var ev3="成交额 {amt} 万亿、涨停 {zt} 家、上证 {idx}；量能不足时，修复情景要降级。";
    var risk=(best.key==="B")
      ? "最可能错在把防守情景当成可以抄底：基准已经是 B，仓位 {pos}；失守 {low} 就不再谈进攻。"
      : "最可能错在把情景推演当明日预测：只要上证失守 {low}，基准情景立即作废。";
    if((x.watch||[]).length===0) risk += " 今日没有方向进入优先清单，少做比硬找方向强。";
    return { ok:true, kind:"review", conclusion:concl, evidence:[ev1,ev2,ev3], risk:risk,
      next:"只做一件事：开盘先核对 {low} 是否失守、成交额有没有过 {amtGate} 万亿；两项不满足就按防守仓，不追方向。",
      nums:nums, stance:"盘面复盘", color:"#8e1414", code:"", name:"今日盘面", level:"复盘" };
  }

  /* ---------- 渲染 ---------- */
  function outputHtml(rec, kind){
    if(!rec) return "";
    var nums=rec.nums||{};
    var ev=(rec.evidence||[]).slice(0,3).map(function(t){ return '<li>'+e(fill(t,nums))+'</li>'; }).join("");
    var h='<div class="coach-verdict ccx-keep" style="border-left-color:'+(rec.color||"#8e1414")+'">'+
      '<div class="coach-label">结论</div><div class="coach-vtext">'+e(fill(rec.conclusion,nums))+'</div></div>'+
      '<div class="coach-sec"><div class="coach-label">三条证据</div><ol class="coach-ev">'+ev+'</ol></div>'+
      '<div class="coach-sec"><div class="coach-label">最可能错在哪</div><div class="coach-risk">'+e(fill(rec.risk,nums))+'</div></div>'+
      '<div class="coach-sec ccx-keep"><div class="coach-label">下一步只做一件事</div><div class="coach-next">'+e(fill(rec.next,nums))+'</div></div>';
    if(kind==="analysis" && rec.nums && rec.nums.price){
      h+='<div class="coach-nums ccx-keep">引擎点位：现价 <b>'+e(nums.price)+'</b> ｜ 买区 <b>'+e(nums.entry)+'</b> ｜ 止损 <b>'+e(nums.stop)+'</b> ｜ 目标 <b>'+e(nums.tp1)+(nums.tp2!=="—"?" → "+e(nums.tp2):"")+'</b></div>';
    }
    if(kind==="review" && rec.nums && rec.nums.low){
      h+='<div class="coach-nums ccx-keep">盘面锚点：上证 <b>'+e(nums.idx)+'</b> ｜ 风控线 <b>'+e(nums.low)+'</b> ｜ 成交额 <b>'+e(nums.amt)+'</b> 万亿 ｜ 涨停 <b>'+e(nums.zt)+'</b> 家</div>';
    }
    h+='<div class="coach-source">'+(rec.source==="llm"?"3号 · 模型解释（数字校验通过）":"本地规则版 · 数字全部来自引擎")+
      (rec.ts?' · '+e(String(rec.ts).slice(5,16).replace("T"," ")):'')+'</div>';
    return h;
  }
  function historyHtml(kind){
    var a=history(kind,3);
    if(!a.length) return "";
    var label=kind==="analysis"?"最近解读":"最近复盘";
    return '<div class="coach-history"><div class="coach-label">'+label+'</div>'+a.map(function(r){
      return '<div class="coach-hrow"><span>'+e(String(r.ts||"").slice(5,10))+'</span><b>'+e(r.name||r.code||"标的")+'</b>'+
        '<span class="coach-hcut">'+e(clip(fill(r.conclusion,r.nums),54))+'</span></div>';
    }).join("")+'</div>';
  }
  function weeklyHtml(){
    var w=weekly();
    if(!w.total) return '<div class="coach-week">本机还没有复盘记录。每次生成会自动存一条，只存本机。</div>';
    return '<div class="coach-week">本机已存 '+w.total+' 次；近 7 天 '+w.recent+' 次（分析 '+w.analysis+' / 盘面 '+w.review+'）。记录只在本机，不上云。</div>';
  }

  function analysisCard(d,kl,meta){
    analysisCtx={ kind:"analysis", d:d, kl:kl, meta:meta||{} };
    lastAnalysisRec=null;
    var ctx=null; try { ctx=rvCtxFromAnalysis(d,kl,(meta&&meta.level)||""); } catch(err){}
    var st=null; try { if(ctx){ var adv=rvAdviseFromStruct(ctx.plan,ctx); st=rvOpStance(adv,ctx); } } catch(err){}
    var lvName=e((meta&&meta.level)||"本级别");
    var preview=ctx&&st ? ('单级别（'+lvName+'）当前引擎结论：<b>'+e(st.key)+'</b>；四段解读已自动生成，下面可重新生成或让 AI 深化。') :
      '这次结构数据不足，仍可生成一段“为什么不能下结论”的结构解读。';
    return '<div class="card coach-card" id="coachAnalysisCard">'+
      '<h2>3号结构解读 <small>单级别 · 只读</small></h2>'+
      '<div class="coach-kicker">结构结论 / 三条证据 / 反证 / 下一步</div>'+
      '<div class="coach-preview">'+preview+'</div>'+
      '<div id="coachAnalysisOut" class="coach-out"></div>'+
      '<div class="coach-actions">'+
        '<button class="mini-btn" onclick="COACH.runAnalysis()">重新生成四段解读</button>'+
        '<button class="mini-btn ghost" onclick="COACH.aiAnalysis()">AI 深化'+(hasCfg()?'':'（需配置）')+'</button>'+
      '</div>'+
      '<div class="coach-meta">点位、方向、仓位全部取上方引擎；3号只做结构解读，不生成数字。AI 深化不可用时自动保留本地版。</div>'+
      '<div id="coachAnalysisHistory">'+historyHtml("analysis")+'</div>'+
      '</div>';
  }
  function multiCard(items, meta){
    var first=items&&items[0];
    var trade=(meta&&meta.trade)||"";
    var focus=first;
    if(trade&&items){ for(var i=0;i<items.length;i++){ if(items[i]&&items[i].lv===trade){ focus=items[i]; break; } } }
    /* v1.60.220：四段解读锚定交易级别，最大级别只定方向。
       旧版固定 first（最大级别），30分钟页会拿周线的中枢和买区来解读，看起来像结论被对调。 */
    analysisCtx={ kind:"multi", d:focus&&focus.res, kl:focus&&focus.kl,
      meta:{ stock:(meta&&meta.stock)||"", code:(meta&&meta.code)||"", level:focus?focus.lv:"" },
      levels:(items||[]).map(function(x){ return x.lv; }), items:items };
    lastAnalysisRec=null;
    var ctx=null; try { if(focus) ctx=rvCtxFromAnalysis(focus.res,focus.kl,focus.lv); } catch(err){}
    var st=null; try { if(ctx){ var adv=rvAdviseFromStruct(ctx.plan,ctx); st=rvOpStance(adv,ctx); } } catch(err){}
    var preview=ctx&&st ? ('多级别联立：交易级别 <b>'+e(focus.lv)+'</b> 当前结论 <b>'+e(st.key)+'</b>；最大级别 <b>'+e(first.lv)+'</b> 只定方向；四段已按交易级别生成。') :
      '多级别数据不足，仍可生成一段“为什么不能下结论”的结构解读。';
    /* 各级结论并排给出来，用户能直接核对周/日/30分钟不是同一张卡复读。
       v1.60.224：最大级别只定方向，不再给独立买区；否则月线“等回踩·买 7.68–7.86”
       会被读成一个可执行入场点，与“大级别找方向、小级别找买卖点”的原文口径冲突。 */
    var maxLv=(items&&items[0]&&items[0].lv)||"";
    var per=[];
    (items||[]).forEach(function(x){
      try{
        var c=rvCtxFromAnalysis(x.res,x.kl,x.lv), a=c?rvAdviseFromStruct(c.plan,c):null, s=a?rvOpStance(a,c):null;
        if(s){
          if(x.lv===maxLv && x.lv!==trade){
            per.push(e(x.lv)+' '+e(s.key)+' · 只定方向 · 不设独立买区');
            return;
          }
          var band=String((a&&a.buy)||"").split("（")[0];
          per.push(e(x.lv)+' '+e(s.key)+(band&&/^\d/.test(band)?' · 买 '+e(band):''));
        }
      }catch(err){}
    });
    if(per.length>1) preview += '<br><span style="font-size:11px;color:#5f6368">各级结论：'+per.join(' · ')+'</span>';
    try {
      var audit = (typeof rvLevelAuditText === "function") ? rvLevelAuditText(items) : "";
      if(audit) preview += '<br><span style="font-size:11px;color:#8e0000">级别校验：'+audit+'</span>';
    } catch(err) {}
    /* v1.60.623：3号结构解读也是「分析结论」，同样分简略/详细。
       简略 = 多级别结论 + 各级结论/级别校验 + 结论 + 下一步 + 引擎点位；
       详细 = 三条证据、最可能错在哪、按钮、最近解读全在。 */
    var _ck = "coach:ana:" + ((meta && meta.code) ? String(meta.code) : "");
    return '<div class="card coach-card ccx ccx-brief" id="coachAnalysisCard" data-ccx="1" data-ccxk="'+e(_ck)+'">'+
      '<h2>3号结构解读 <small>多级别 · 只读</small>'+((typeof CORE_SEG_HTML==="function")?CORE_SEG_HTML():"")+'</h2>'+
      '<div class="coach-kicker">多级别结论 / 三条证据 / 反证 / 下一步</div>'+
      '<div class="coach-preview ccx-keep">'+preview+'</div>'+
      '<div id="coachAnalysisOut" class="coach-out"></div>'+
      '<div class="coach-actions">'+
        '<button class="mini-btn" onclick="COACH.runAnalysis()">重新生成四段解读</button>'+
        '<button class="mini-btn ghost" onclick="COACH.aiAnalysis()">AI 深化'+(hasCfg()?'':'（需配置）')+'</button>'+
      '</div>'+
      '<div class="coach-meta">联立只解释交易级别的结论，最大级别只定方向；点位仍全部取引擎，不改变任何级别判据。</div>'+
      '<div id="coachAnalysisHistory">'+historyHtml("analysis")+'</div>'+
      '</div>';
  }

  function reviewCard(){
    var x=reviewCtx;
    var bn=x&&x.best?String(x.best.name||"基准").replace(/（基准）/g,"").trim()||"基准":"";
    var preview=x&&x.best ? ('已读取今日盘面：基准 <b>'+e(bn)+' '+x.best.pct+'%</b> ｜ 建议 <b>'+e(x.pos)+'</b> ｜ 风控线 <b>'+fixed(x.inp.low)+'</b>。点下面生成四段。') :
      '先点上方“生成复盘与次日展望”，再让 3 号把情景、方向和风控线翻成四段。';
    return '<div class="card coach-card ccx ccx-brief" id="coachReviewCard" data-ccx="1" data-ccxk="coach:rev">'+
      '<h2>3号复盘副驾 <small>盘面 · 只读</small>'+((typeof CORE_SEG_HTML==="function")?CORE_SEG_HTML():"")+'</h2>'+
      '<div class="coach-kicker">盘面结论 / 三条证据 / 反证 / 下一步</div>'+
      '<div class="coach-preview ccx-keep">'+preview+'</div>'+
      '<div id="coachReviewOut" class="coach-out"></div>'+
      '<div class="coach-actions">'+
        '<button class="mini-btn" onclick="COACH.runReview()">生成四段复盘</button>'+
        '<button class="mini-btn ghost" onclick="COACH.aiReview()">AI 深化'+(hasCfg()?'':'（需配置）')+'</button>'+
      '</div>'+
      '<div id="coachReviewWeekly">'+weeklyHtml()+'</div>'+'<div id="coachReviewHistory">'+historyHtml("review")+'</div>'+
      '<div class="coach-meta">情景概率、方向分数、风控线全部取上方复盘；3号不预测涨跌，也不改仓位规则。</div>'+
      '</div>';
  }
  function mountReview(){
    var host=$("coachReviewHost");
    if(!host) return;
    host.innerHTML=reviewCard();
    if(lastReviewRec) $("coachReviewOut").innerHTML=outputHtml(lastReviewRec,"review");
  }
  function onReviewRendered(){
    reviewCtx=window.RV_LAST_SC||null;
    lastReviewRec=null;
    mountReview();
  }

  /* ---------- 生成 ---------- */
  function setOut(id,html,color){
    var el=$(id); if(!el) return;
    el.innerHTML=html;
    if(color) el.style.color=color;
  }
  function store(draft, source, extra){
    var rec=Object.assign({},draft,{
      id:(draft.kind||"coach")+"-"+Date.now()+"-"+Math.floor(Math.random()*90+10),
      ts:new Date().toISOString(), source:source||"local"
    });
    if(extra) Object.assign(rec,extra);
    upsert(rec);
    return rec;
  }
  function runAnalysis(){
    if(!analysisCtx) return;
    var draft=analysisDraft(analysisCtx);
    lastAnalysisRec=store(draft,"local");
    setOut("coachAnalysisOut",outputHtml(lastAnalysisRec,"analysis"));
    var hist=$("coachAnalysisHistory");
    if(hist) hist.innerHTML=historyHtml("analysis");
    var st=$("coachEntryState");
    if(st) st.textContent="已生成 · 点击打开";
    var sh=$("coachSheetOut");
    if(sh) sh.innerHTML=outputHtml(lastAnalysisRec,"analysis");
  }
  /* v1.60.218：3号入口点下去必须出东西。没结果就直接拉行情并分析；有结果就弹出结构解读面板。 */
  function openSheet(){
    var mask=$("coachSheet");
    if(!mask) return false;
    if(!lastAnalysisRec && analysisCtx) runAnalysis();
    var out=$("coachSheetOut");
    if(out) out.innerHTML=lastAnalysisRec
      ? outputHtml(lastAnalysisRec,"analysis")
      : '<div class="coach-preview">还没有结构数据。先在上方拉取行情并分析。</div>';
    var k=$("coachSheetKicker");
    if(k) k.textContent=(analysisCtx&&analysisCtx.kind==="multi")
      ? "多级别结论 / 三条证据 / 反证 / 下一步"
      : "结构结论 / 三条证据 / 反证 / 下一步";
    mask.classList.add("show");
    mask.setAttribute("aria-hidden","false");
    return true;
  }
  /* v1.60.512：关闭也走一遍退场（遮罩淡出 + 抽屉下滑 160ms），不再瞬间消失 */
  function closeSheet(){
    var mask=$("coachSheet");
    if(!mask) return false;
    if(mask.className.indexOf("closing") >= 0) return true;
    mask.classList.add("closing");
    mask.setAttribute("aria-hidden","true");
    setTimeout(function(){
      mask.classList.remove("show");
      mask.classList.remove("closing");
    }, 170);
    return true;
  }
  function openAnalysis(){
    var c=$("coachAnalysisCard");
    if(c){
      if(!lastAnalysisRec) autoAnalysis();
      openSheet();
      var st=$("coachEntryState"); if(st) st.textContent="已生成 · 点击打开";
      return true;
    }
    var code=$("codeInput");
    if(!code || !String(code.value||"").trim()){
      if(code){
        try { code.focus(); code.scrollIntoView({ block:"center" }); } catch(e) {}
      }
      var st0=$("coachEntryState"); if(st0) st0.textContent="先填股票代码，再点3号";
      return false;
    }
    var st1=$("coachEntryState"); if(st1) st1.textContent="正在拉取行情并分析…";
    window.__coachPendingOpen=true;
    var b=$("fetchBtn");
    if(b) b.click();
    /* 拉取失败或超时不能一直写“正在”：12 秒还没结果就给出下一步提示 */
    setTimeout(function(){
      if(!$("coachAnalysisCard")){
        var st2=$("coachEntryState"); if(st2) st2.textContent="没拉到结果：检查代码/网络后再点";
        window.__coachPendingOpen=false;
      }
    }, 12000);
    return true;
  }
  /* v1.60.216：分析完成后自动生成本地四段；只写本机、不花 token，用户不用再找按钮 */
  function autoAnalysis(){
    if(!analysisCtx||lastAnalysisRec) return false;
    runAnalysis();
    return true;
  }
  function runReview(){
    if(!reviewCtx){
      reviewCtx=window.RV_LAST_SC||null;
      if(!reviewCtx){ setOut("coachReviewOut",'<div class="coach-warn">还没有今日复盘数据。先点上方“生成复盘与次日展望”。</div>'); return; }
    }
    var draft=reviewDraft(reviewCtx);
    lastReviewRec=store(draft,"local");
    setOut("coachReviewOut",outputHtml(lastReviewRec,"review"));
    var wh=$("coachReviewWeekly"); if(wh) wh.innerHTML=weeklyHtml();
    var hist=$("coachReviewHistory");
    if(hist) hist.innerHTML=historyHtml("review");
  }

  /* ---------- AI 深化：只改文字，数字必须来自占位符 ---------- */
  function promptFor(rec){
    function noDig(s){
      return String(s==null?"":s).replace(/\{[a-zA-Z0-9_]+\}|T\+0|\b(?:1|5|15|30|60)分钟\b|\d+(?:\.\d+)?/g,
        function(m){ return (m.charAt(0)==="{"||m==="T+0"||m.indexOf("分钟")>=0) ? m : "〔数〕"; });
    }
    var base={conclusion:noDig(rec.conclusion),evidence:(rec.evidence||[]).map(noDig),risk:noDig(rec.risk),next:noDig(rec.next)};
    var isAnalysis=rec.kind==="analysis";
    var sys="你是“"+(isAnalysis?"3号结构解读":"3号复盘副驾")+"”。只做四段"+(isAnalysis?"结构解读":"盘面复盘")+"，不预测涨跌，不给买卖指令，不生成任何点位，不修改规则。\n"+
      "输入里的数字已经由 App 引擎算好。你写的正文只能用占位符引用数字，禁止出现阿拉伯数字、百分号、价格。\n"+
      "允许的占位符："+Object.keys(rec.nums||{}).map(function(k){return "{"+k+"}";}).join(" ")+"。\n"+
      "把结论写成条件句；证据必须正好三条；反证要说清最可能错在哪；下一步只能给一个动作。\n"+
      "只输出 JSON，不要 Markdown：{\"conclusion\":\"...\",\"evidence\":[\"...\",\"...\",\"...\"],\"risk\":\"...\",\"next\":\"...\"}";
    var user="四段草稿（已经是本地规则版）：\n"+JSON.stringify(base)+
      "\n引擎数字（仅供你用占位符引用，不要直接写）：\n"+JSON.stringify(rec.nums||{})+
      "\n请改写成更清楚的中文，只输出 JSON。";
    return {system:sys,user:user};
  }
  function parseLoose(s){
    s=String(s==null?"":s).trim();
    var m=s.match(/```(?:json)?\s*([\s\S]*?)```/i); if(m) s=m[1].trim();
    var i=s.indexOf("{"), j=s.lastIndexOf("}");
    if(i>=0&&j>i) s=s.slice(i,j+1);
    try { return JSON.parse(s); } catch(err){ return null; }
  }
  function callLLM(system,user,cb){
    var c=cfg();
    if(!c.url){ cb({err:"未配置中转地址"}); return; }
    var body={model:c.model||"gpt-4o-mini",messages:[{role:"system",content:system},{role:"user",content:user}],
              temperature:0,max_tokens:800};
    var headers={"Content-Type":"application/json"};
    if(c.token) headers.Authorization="Bearer "+c.token;
    function done(res){
      if(!res||!res.status){ cb({err:(res&&res.err)||"网络失败"}); return; }
      if(res.status<200||res.status>=300){ cb({err:"HTTP "+res.status+" "+(res.body||"").slice(0,120)}); return; }
      cb({body:res.body||""});
    }
    try {
      if(typeof NATIVE!=="undefined"&&NATIVE&&NATIVE.canPostJson&&NATIVE.canPostJson()){
        var name="__coachCb"+Date.now()+Math.floor(Math.random()*90);
        window[name]=function(s){ var r=null; try{r=JSON.parse(s);}catch(err){r={status:0,err:String(err)};} done(r); };
        NATIVE.postJson(c.url,JSON.stringify(headers),JSON.stringify(body),name);
      } else if(typeof fetch==="function"){
        fetch(c.url,{method:"POST",headers:headers,body:JSON.stringify(body)}).then(function(r){
          return r.text().then(function(t){done({status:r.status,body:t});});
        }).catch(function(err){done({status:0,err:String(err)});});
      } else done({status:0,err:"当前环境不支持网络请求"});
    } catch(err){ done({status:0,err:String(err)}); }
  }
  function normalizeAI(obj, rec){
    if(obj&&obj.choices&&obj.choices[0]&&obj.choices[0].message) obj=parseLoose(obj.choices[0].message.content);
    if(!obj||typeof obj!=="object") return {err:"模型返回不是 JSON"};
    var fields=["conclusion","risk","next"];
    for(var i=0;i<fields.length;i++) if(typeof obj[fields[i]]!=="string"||!obj[fields[i]].trim()) return {err:"缺字段 "+fields[i]};
    if(!Array.isArray(obj.evidence)) return {err:"evidence 不是数组"};
    var ev=obj.evidence.slice(0,3).map(function(x){return String(x||"").trim();}).filter(Boolean);
    if(ev.length!==3) return {err:"evidence 必须正好三条"};
    var all=[obj.conclusion,obj.risk,obj.next].concat(ev).join("\n");
    if(hasRawDigits(all)) return {err:"AI 文案出现未授权数字，已丢弃"};
    var allowed=Object.keys(rec.nums||{});
    var bad=placeholders(all).filter(function(k){return allowed.indexOf(k)<0;});
    if(bad.length) return {err:"AI 文案出现未知占位符 "+bad.join(",")};
    return {ok:true,conclusion:obj.conclusion,evidence:ev,risk:obj.risk,next:obj.next};
  }
  function aiRewrite(kind, outId, currentRec, setRec){
    if(!hasCfg()){
      setOut(outId,'<div class="coach-warn">未配置中转地址。本地四段仍可用；要 AI 深化，去“更多 → 自主进化”填中转地址和模型。</div>');
      return;
    }
    if(!currentRec) return;
    var pr=promptFor(currentRec);
    setOut(outId, outputHtml(currentRec,kind)+'<div class="coach-loading">3号深化中…</div>');
    callLLM(pr.system,pr.user,function(r){
      if(r.err){ setOut(outId,outputHtml(currentRec,kind)+'<div class="coach-warn">AI 深化失败：'+e(r.err)+'。已保留本地版。</div>'); return; }
      var obj=parseLoose(r.body);
      var n=normalizeAI(obj,currentRec);
      if(n.err){ setOut(outId,outputHtml(currentRec,kind)+'<div class="coach-warn">'+e(n.err)+'；已保留本地版。</div>'); return; }
      var rec=Object.assign({},currentRec,{
        conclusion:n.conclusion,evidence:n.evidence,risk:n.risk,next:n.next,
        source:"llm",model:cfg().model,ts:new Date().toISOString()
      });
      upsert(rec); setRec(rec);
      setOut(outId,outputHtml(rec,kind));
    });
  }

  function aiAnalysis(){
    if(!lastAnalysisRec){
      var f=analysisDraft(analysisCtx||{});
      if(!f) return;
      lastAnalysisRec=store(f,"local");
      setOut("coachAnalysisOut",outputHtml(lastAnalysisRec,"analysis"));
    }
    aiRewrite("analysis","coachAnalysisOut",lastAnalysisRec,function(r){ lastAnalysisRec=r; });
  }
  function aiReview(){
    if(!lastReviewRec){
      if(!reviewCtx) reviewCtx=window.RV_LAST_SC||null;
      if(!reviewCtx){ setOut("coachReviewOut",'<div class="coach-warn">先生成今日复盘。</div>'); return; }
      var f=reviewDraft(reviewCtx);
      lastReviewRec=store(f,"local");
      setOut("coachReviewOut",outputHtml(lastReviewRec,"review"));
    }
    aiRewrite("review","coachReviewOut",lastReviewRec,function(r){ lastReviewRec=r; });
  }

  function init(){
    try {
      if(window.RV_LAST_SC) reviewCtx=window.RV_LAST_SC;
      mountReview();
    } catch(err){ console.error("COACH init",err); }
  }

  return { init:init, analysisCard:analysisCard, multiCard:multiCard, onReviewRendered:onReviewRendered,
           runAnalysis:runAnalysis, autoAnalysis:autoAnalysis, openAnalysis:openAnalysis, runReview:runReview, aiAnalysis:aiAnalysis, aiReview:aiReview,
           openSheet:openSheet, closeSheet:closeSheet,
           history:history, weekly:weekly,
           _tests:{ analysisDraft:analysisDraft, reviewDraft:reviewDraft, outputHtml:outputHtml,
                    normalizeAI:normalizeAI, hasRawDigits:hasRawDigits, promptFor:promptFor,
                    fill:fill, log:log, clearLog:function(){ save(K_LOG,[]); },
                    candidateTradable:candidateTradable, candidateLineFor:candidateLineFor,
                    candidateStateText:candidateStateText } };
})();
