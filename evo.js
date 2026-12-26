/* v1.60.210 自主进化：审计包 + 结构化 LLM 复核 + 结果打分 + 规则候选
   设计边界：模型只审逻辑自洽，不预测、不改代码；规则变更必须 n>=20 且人工确认。 */
var EVO = (function(){
  var K_LOG   = "ct_evo_log_v1";
  var K_CFG   = "ct_evo_cfg_v1";
  var K_RULES = "ct_evo_rules_v1";
  var PROMPT_VERSION = "audit-v1";
  var MAX_REC = 120;
  var busy = {};
  var seq = 0;

  function nvget(k){ try { return (typeof nvGet === "function") ? nvGet(k) : localStorage.getItem(k); } catch(e){ return null; } }
  function nvset(k,v){ try { if (typeof nvSet === "function") nvSet(k,v); else localStorage.setItem(k,v); } catch(e){} }
  function read(k,d){ try { var s=nvget(k); return s ? JSON.parse(s) : d; } catch(e){ return d; } }
  function save(k,v){ nvset(k, JSON.stringify(v)); }
  function e(s){ return String(s==null?"":s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;"); }
  function num(x){ return (typeof x==="number" && isFinite(x)) ? x : null; }
  function r2(x){ return num(x)===null ? null : Math.round(x*100)/100; }
  function iso(){ return new Date().toISOString(); }
  function day(){ var d=new Date(); return d.getFullYear()+"-"+("0"+(d.getMonth()+1)).slice(-2)+"-"+("0"+d.getDate()).slice(-2); }
  function cfg(){
    var c=read(K_CFG,{});
    return { url:c.url||"", model:c.model||"gpt-4o-mini", token:c.token||"",
             auto:c.auto!==false, horizon:Math.max(5,Math.min(60,parseInt(c.horizon||20,10))) };
  }
  function saveCfg(c){ save(K_CFG,{url:c.url||"",model:c.model||"gpt-4o-mini",token:c.token||"",auto:c.auto!==false,horizon:c.horizon||20}); }
  function rules(){
    var r=read(K_RULES,null);
    if (!r || !r.version) return {version:"r0",patches:[],applied_at:null,sample_n:0};
    return r;
  }
  function list(){ var a=read(K_LOG,[]); return Array.isArray(a) ? a : []; }
  function persist(a){ if (a.length>MAX_REC) a=a.slice(0,MAX_REC); save(K_LOG,a); }
  function find(id){ var a=list(); for (var i=0;i<a.length;i++) if (a[i].id===id) return a[i]; return null; }
  function replace(rec){
    var a=list(); for (var i=0;i<a.length;i++) if (a[i].id===rec.id){ a[i]=rec; persist(a); return; }
    a.unshift(rec); persist(a);
  }

  /* ---------- 确定性检查：先于模型，不花 token ---------- */
  function localChecks(rep, d, dec){
    var out=[];
    function add(rule,sev,msg,ev,sug){ out.push({rule_id:rule,severity:sev,evidence:msg,suggestion:sug||""}); }
    var bars=rep.bars||[], pens=(d&&d.pens)||[], segs=(d&&d.segments)||[], piv=(d&&d.pivots)||[], cands=(d&&d.buy_sell_candidates)||[];
    if (bars.length<30) add("DATA_BARS", "high", "K线仅 "+bars.length+" 根，低于 30 根门槛", "无法形成可靠笔/中枢", "减少回看根数或换更长历史");
    if (pens.length<4) add("DATA_PENS", "high", "笔仅 "+pens.length+" 笔，低于 4 笔门槛", "结构无法成立", "向更长历史回溯");
    var badOhlc=0, dup=0, disorder=0;
    for (var i=0;i<bars.length;i++){
      var b=bars[i];
      if (!b || !(b[2]>=b[3]) || b[4]>b[2] || b[4]<b[3] || b[1]>b[2] || b[1]<b[3]) badOhlc++;
    }
    for (var j=1;j<bars.length;j++){
      if (bars[j][0]===bars[j-1][0]) dup++;
      if (String(bars[j][0])<String(bars[j-1][0])) disorder++;
    }
    if (badOhlc) add("DATA_OHLC", "high", "四价不自洽 "+badOhlc+" 根（high/low 与 open/close 矛盾）", "笔端点会被连错", "拒绝该数据源结果");
    if (dup) add("DATA_DUP", "medium", "重复日期 "+dup+" 个", "同一天被当成两根", "按日期去重后再算");
    if (disorder) add("DATA_ORDER", "high", "日期逆序 "+disorder+" 处", "结构时序错乱", "按日期升序重排");
    var lc=num(rep.engine&&rep.engine.last_close), last=bars.length?num(bars[bars.length-1][4]):null;
    if (lc!==null && last!==null && Math.abs(lc-last)/Math.max(0.01,Math.abs(last))>0.005)
      add("DATA_LAST", "medium", "报告收盘 "+lc+" 与末根收盘 "+last+" 不一致", "决策卡可能用了别的价格", "统一取末根收盘");

    var altBad=0;
    for (var k=1;k<pens.length;k++) if (pens[k].dir===pens[k-1].dir) altBad++;
    if (altBad) add("PEN_ALT", "high", "相邻同向笔 "+altBad+" 处", "笔未交替", "检查分型/包含处理");
    var epBad=0;
    for (var m=0;m<pens.length;m++){
      var p=pens[m];
      if (p.start_idx>p.end_idx || p.end_idx>=bars.length) epBad++;
      if (p.dir==="up" && !(p.end_price>=p.start_price)) epBad++;
      if (p.dir==="down" && !(p.end_price<=p.start_price)) epBad++;
    }
    if (epBad) add("PEN_ENDPOINT", "high", "笔端点异常 "+epBad+" 处（索引越界或方向与价格相反）", "笔划错", "回到原始K线核对");
    var segBad=0;
    for (var s=0;s<segs.length;s++){
      var g=segs[s];
      if (g.start_pen>=g.end_pen || g.end_pen>=pens.length) segBad++;
      if (s && segs[s-1].dir===g.dir) segBad++;
    }
    if (segBad) add("SEG_RANGE", "medium", "线段引用/方向异常 "+segBad+" 处", "段划分不自洽", "核对特征序列");
    var pivBad=0;
    for (var z=0;z<piv.length;z++){
      var q=piv[z];
      if (!(q.ZD<=q.ZG) || !isFinite(q.ZD) || !isFinite(q.ZG) || (q.count||0)<3) pivBad++;
    }
    if (pivBad) add("PIVOT_BOX", "high", "中枢区间异常 "+pivBad+" 座（ZD>ZG 或不足 3 单位）", "中枢不成立", "重建中枢");
    if (d && d.pivot_fallback===true) add("PIVOT_FALLBACK", "info", "段中枢为空，已回退笔中枢", "级别可能低一档", "接入次级别数据复核");

    var dirBad=0;
    for (var c=0;c<cands.length;c++){
      var x=cands[c], t=String(x.type||"");
      if (t.indexOf("买")>=0 && x.dir!=="多") dirBad++;
      if (t.indexOf("卖")>=0 && x.dir!=="空") dirBad++;
    }
    if (dirBad) add("BSP_DIR", "high", "买卖点类型与方向矛盾 "+dirBad+" 个", "买点标成空/卖点标成多", "按类型与结构重判");

    if (dec && num(dec.entry)!==null){
      var en=num(dec.entry), st=num(dec.stop), tp=num(dec.tp1);
      if (st===null) add("PLAN_STOP", "high", "有入场点但没有止损", "风险不可控", "补止损或降级观察");
      if (tp===null) add("PLAN_TP", "medium", "有入场点但没有第一目标", "无法算盈亏比", "补目标或标观察");
      if (st!==null && tp!==null){
        if (dirOf(dec)==="多" && !(st<en && tp>en)) add("PLAN_ORDER", "high", "多头计划未满足 止损<买入<目标", "点位顺序错", "重算计划");
        if (dirOf(dec)==="空" && !(st>en && tp<en)) add("PLAN_ORDER", "high", "空头计划未满足 目标<卖出<止损", "点位顺序错", "重算计划");
        var risk=Math.abs(en-st)/Math.max(0.01,en)*100;
        var reward=Math.abs(tp-en)/Math.max(0.01,en)*100;
        if (risk>12) add("PLAN_RISK", "medium", "单笔止损距离 "+risk.toFixed(1)+"% 超过 12%", "仓位稍大就超风险", "缩仓位或等更近买点");
        if (reward>0 && reward/risk<1) add("PLAN_RR", "medium", "盈亏比 "+(reward/risk).toFixed(2)+" < 1", "期望值为负", "等更好位置或放弃");
      }
    } else if (dec && String(dec.stance||"").indexOf("观望")>=0){
      add("PLAN_NONE", "info", "当前结论为观望，无入场点", "不是错误，但不应有买入动作", "只跟踪不建仓");
    }
    var high=out.filter(function(x){return x.severity==="high";}).length;
    var med=out.filter(function(x){return x.severity==="medium";}).length;
    return {findings:out, verdict: high?"fail":(med?"suspect":"pass")};
  }

  function dirOf(dec){
    if (!dec) return "多";
    if (dec.dir==="空" || dec.dir==="多") return dec.dir;
    var s=String(dec.stance||"")+String(dec.action||"");
    return /做空|卖出|离场/.test(s) ? "空" : "多";
  }

  /* ---------- 审计包：只带分析时点数据，不带未来 ---------- */
  function makePacket(rep,d,dec,checks,id){
    var eng=rep.engine||{};
    var bars=rep.bars||[];
    return {
      protocol:"CHAN_AUDIT_V1",
      id:id,
      generated_at:iso(),
      app:rep.app,
      stock:rep.stock,
      data:{bar_count:bars.length, first:bars.length?bars[0][0]:null, last:bars.length?bars[bars.length-1][0]:null,
            last_close:r2(eng.last_close), fingerprint:rep.fingerprint, bars_recent:bars.slice(-60)},
      engine:{counts:eng.counts, pivot_mode:eng.pivot_mode, pivot_fallback:eng.pivot_fallback,
              pivot_note:eng.pivot_note, structure:eng.structure, divergence_recent:eng.divergence_recent,
              candidates:(eng.candidates||[]).slice(-6), third_buy_watch:eng.third_buy_watch, pivot_dual:eng.pivot_dual},
      evidence:{pens:(eng.pens||[]).slice(-12), segments:(eng.segments||[]).slice(-6), pivots:(eng.pivots||[]).slice(-3)},
      decision:dec,
      machine_checks:checks.findings,
      rulebook:{version:rules().version, patches:(rules().patches||[]).slice(-3)}
    };
  }

  function makeDecision(rep,d,kl,meta){
    try {
      var ctx=(typeof rvCtxFromAnalysis==="function") ? rvCtxFromAnalysis(d,kl,(meta&&meta.level)||rep.stock.level) : null;
      var a=ctx ? rvAdviseFromStruct(ctx.plan,ctx) : null;
      if (!a) return null;
      var dir=dirOf(a);
      return { stance:a.style||"", dir:dir, position:a.posTxt||"", action:a.act||"",
               entry:r2(a.entry), stop:r2(a.stop), tp1:r2(a.tp1), tp2:r2(a.tp2),
               size:a.size||"", cycle:a.cycle||"", box:a.box||"", price:r2(a.price), price_src:a.priceSrc||null };
    } catch(e){ return null; }
  }

  function ingest(rep,d,kl,meta){
    var a=list(), rv=rules().version+"|"+JSON.stringify(currentRules());
    for (var i=0;i<a.length;i++) if (a[i].fingerprint===rep.fingerprint && a[i].rules_key===rv) return a[i];
    var id="E"+Date.now()+"-"+Math.floor(Math.random()*90+10);
    var dec=makeDecision(rep,d,kl,meta);
    var checks=localChecks(rep,d,dec);
    var rec={id:id,ts:iso(),code:(rep.stock&&rep.stock.code)||"",name:(rep.stock&&rep.stock.name)||"",
             level:(rep.stock&&rep.stock.level)||"",fingerprint:rep.fingerprint,rule_version:rules().version,rules_key:rv,
             local_verdict:checks.verdict,findings:checks.findings,review:null,outcome:null,
             packet:makePacket(rep,d,dec,checks,id)};
    a.unshift(rec); persist(a);
    var c=cfg();
    if (c.auto && c.url) setTimeout(function(){ review(id,true); }, 120);
    return rec;
  }

  /* ---------- LLM 调用：适配器在中转服务，令牌不进代码 ---------- */
  function promptFor(packet){
    var sys="你是缠论结构审计员。只审“本次分析是否自洽”，不预测涨跌、不给投资建议、不改代码。\n"+
      "输入是 App 在分析时点生成的 CHAN_AUDIT_V1，已剔除未来数据。\n"+
      "检查：(1) 数据完整性 (2) 笔/段/中枢是否满足原文关系 (3) 买卖点与方向/位置是否一致 "+
      "(4) 操作结论与结构是否矛盾 (5) 止损/目标/仓位是否合规 (6) 证据是否足够。\n"+
      "machine_checks 是本地确定性检查，可复核但不要盲从；你发现新问题必须给 rule_id 与证据。\n"+
      "只输出 JSON，不要 Markdown：{\"verdict\":\"pass|suspect|fail\",\"confidence\":0-1,"+
      "\"summary\":\"一句话\",\"findings\":[{\"rule_id\":\"...\",\"severity\":\"high|medium|info\","+
      "\"evidence\":\"...\",\"suggestion\":\"...\"}],\"needs_human\":true|false}";
    var user="审计包：\n"+JSON.stringify(packet)+"\n\n请独立复核，只输出 JSON。";
    return {system:sys,user:user};
  }
  function parseLoose(s){
    s=String(s==null?"":s).trim();
    var m=s.match(/```(?:json)?\s*([\s\S]*?)```/i); if (m) s=m[1].trim();
    var i=s.indexOf("{"), j=s.lastIndexOf("}");
    if (i>=0 && j>i) s=s.slice(i,j+1);
    try { return JSON.parse(s); } catch(e){ return null; }
  }
  function normalizeReview(raw, model){
    var obj=raw;
    if (typeof raw==="string") obj=parseLoose(raw);
    if (obj && obj.choices && obj.choices[0] && obj.choices[0].message) obj=parseLoose(obj.choices[0].message.content);
    if (obj && obj.review) obj=obj.review;
    if (obj && obj.output_text) obj=parseLoose(obj.output_text);
    if (!obj || typeof obj!=="object") return {verdict:"unparsed",confidence:0,summary:String(raw||"").slice(0,240),findings:[],needs_human:true,model:model};
    var v=String(obj.verdict||"").toLowerCase();
    if (v!=="pass" && v!=="suspect" && v!=="fail") v="suspect";
    var fs=[];
    (Array.isArray(obj.findings)?obj.findings:[]).slice(0,8).forEach(function(x){
      if (!x) return;
      var sev=String(x.severity||"info").toLowerCase();
      if (sev!=="high" && sev!=="medium" && sev!=="info") sev="info";
      fs.push({rule_id:String(x.rule_id||"LLM_UNSPECIFIED").slice(0,48),severity:sev,
               evidence:String(x.evidence||"").slice(0,300),suggestion:String(x.suggestion||"").slice(0,240)});
    });
    var conf=Number(obj.confidence); if (!isFinite(conf)) conf=0;
    return {verdict:v,confidence:Math.max(0,Math.min(1,conf)),summary:String(obj.summary||"").slice(0,400),
            findings:fs,needs_human:obj.needs_human!==false,model:model||""};
  }

  function callLLM(system,user,cb){
    var c=cfg();
    if (!c.url) { cb({err:"未配置复核地址"}); return; }
    var body={model:c.model||"gpt-4o-mini",messages:[{role:"system",content:system},{role:"user",content:user}],
              temperature:0,max_tokens:1000};
    var headers={"Content-Type":"application/json"};
    if (c.token) headers.Authorization="Bearer "+c.token;
    function done(res){
      if (!res || !res.status){ cb({err:(res&&res.err)||"网络失败"}); return; }
      if (res.status<200 || res.status>=300){ cb({err:"HTTP "+res.status+" "+(res.body||"").slice(0,160)}); return; }
      cb({body:res.body||""});
    }
    try {
      if (NATIVE && NATIVE.canPostJson && NATIVE.canPostJson()){
        var name="__evoCb"+((++seq));
        window[name]=function(s){
          var r=null; try { r=JSON.parse(s); } catch(e){ r={status:0,err:String(e)}; }
          done(r);
        };
        NATIVE.postJson(c.url, JSON.stringify(headers), JSON.stringify(body), name);
      } else if (typeof fetch==="function"){
        fetch(c.url,{method:"POST",headers:headers,body:JSON.stringify(body)}).then(function(r){
          return r.text().then(function(t){ done({status:r.status,body:t}); });
        }).catch(function(err){ done({status:0,err:String(err)}); });
      } else done({status:0,err:"当前环境不支持网络请求"});
    } catch(err){ done({status:0,err:String(err)}); }
  }

  function paint(id){
    var rec=find(id); if (!rec) return;
    var box=document.getElementById("evoReview-"+id);
    if (box) box.innerHTML=reviewHtml(rec);
  }

  function review(id, auto){
    if (!auto && typeof licNeed === "function" && !licNeed("evo_center")) return;
    var rec=find(id); if (!rec) return;
    if (busy[id]) return;
    var c=cfg();
    if (!c.url){
      if (!auto){
        copyPrompt(id);
        setHint("未配置中转地址：已复制「审计包 + 复核指令」，粘贴给任意大模型即可；把返回 JSON 贴到「更多 · 自主进化」的导入框。");
      }
      return;
    }
    busy[id]=1; paint(id);
    var pr=promptFor(rec.packet);
    callLLM(pr.system, pr.user, function(r){
      delete busy[id];
      if (r.err){
        rec.review={verdict:"error",confidence:0,summary:"复核失败："+r.err,findings:[],needs_human:true,model:c.model,at:iso(),prompt_version:PROMPT_VERSION};
      } else {
        var n=normalizeReview(r.body, c.model);
        n.at=iso(); n.prompt_version=PROMPT_VERSION;
        rec.review=n;
      }
      replace(rec); paint(id); renderMore();
    });
  }

  function reviewHtml(rec){
    if (busy[rec.id]) return '<div style="color:#8e0000">大模型复核中…</div>';
    var r=rec.review;
    if (!r){
      var c=cfg();
      return '<div style="color:#6b7078">'+(c.url?'待复核：点「复核这次分析」调用中转服务。':'未配置中转地址；点「复核这次分析」会复制审计包和指令，可粘贴给任意大模型。')+'</div>';
    }
    if (r.verdict==="error") return '<div style="color:#c62828">'+e(r.summary)+'</div>';
    var col=r.verdict==="pass"?"#137333":(r.verdict==="fail"?"#c62828":"#8a5200");
    var label=r.verdict==="pass"?"通过":(r.verdict==="fail"?"不通过":(r.verdict==="unparsed"?"未解析":"存疑"));
    var h='<div style="color:'+col+';font-weight:600;margin-top:4px">模型复核 · '+label+
      ' ｜ 置信 '+(r.confidence*100).toFixed(0)+'%'+(r.model?' ｜ '+e(r.model):'')+'</div>';
    if (r.summary) h+='<div style="font-size:11px;color:#444;line-height:1.6;margin-top:3px">'+e(r.summary)+'</div>';
    if (r.findings && r.findings.length){
      h+='<div style="margin-top:4px">';
      r.findings.slice(0,5).forEach(function(x){
        var sc=x.severity==="high"?"#c62828":(x.severity==="medium"?"#8a5200":"#6b7078");
        h+='<div style="font-size:11px;line-height:1.55;border-top:1px dashed #eee;padding-top:3px">'+
          '<b style="color:'+sc+'">['+e(x.severity)+'] '+e(x.rule_id)+'</b> '+e(x.evidence)+
          (x.suggestion?' <span style="color:#666">→ '+e(x.suggestion)+'</span>':'')+'</div>';
      });
      h+='</div>';
    }
    if (r.verdict==="unparsed") h+='<div style="font-size:10px;color:#999;margin-top:3px">原始返回：'+e(r.summary)+'</div>';
    return h;
  }

  function analysisCard(rep,d,kl,meta){
    var rec=ingest(rep,d,kl,meta);
    var lv=rec.local_verdict, col=lv==="pass"?"#137333":(lv==="fail"?"#c62828":"#8a5200");
    var label=lv==="pass"?"本地检查通过":(lv==="fail"?"本地检查发现高优先级问题":"本地检查存疑");
    var highs=rec.findings.filter(function(x){return x.severity==="high";});
    var h='<div class="card" id="evoCard-'+rec.id+'" style="border-left:3px solid #8e0000">'+
      '<h2>自主进化 · 本次审计 <span style="font-size:10px;color:#999;font-weight:400">'+e(rules().version)+'</span></h2>'+
      '<div style="font-size:11px;color:#6b7078;line-height:1.7">'+
      '审计记录 <b style="font-family:monospace">#'+e(rec.fingerprint||rec.id)+'</b> · '+e(rec.rule_version||rules().version)+' ｜ 本地检查 <b style="color:'+col+'">'+e(label)+'</b>'+
      '（'+rec.findings.length+' 条，其中高优先级 '+highs.length+'）<br>'+
      '确定性检查先跑：K线完整性、笔交替/端点、段引用、中枢 ZD/ZG、买卖点方向、止损/目标顺序；模型只审自洽，不预测涨跌。</div>';
    if (rec.findings.length){
      h+='<div style="font-size:11px;margin-top:4px">';
      rec.findings.slice(0,4).forEach(function(x){
        var sc=x.severity==="high"?"#c62828":(x.severity==="medium"?"#8a5200":"#6b7078");
        h+='<div style="line-height:1.5"><b style="color:'+sc+'">['+e(x.severity)+'] '+e(x.rule_id)+'</b> '+e(x.evidence)+'</div>';
      });
      h+='</div>';
    }
    h+='<div id="evoReview-'+rec.id+'" style="font-size:12px;margin-top:5px">'+reviewHtml(rec)+'</div>'+
      '<div style="margin-top:7px">'+
      '<span class="sbtn" onclick="EVO.review(\''+rec.id+'\')">复核这次分析</span>'+
      '<span class="sbtn" onclick="EVO.copyPacket(\''+rec.id+'\')">复制审计包</span>'+
      '<span class="sbtn" onclick="EVO.copyPrompt(\''+rec.id+'\')">复制复核指令</span>'+
      '</div></div>';
    return h;
  }

  /* ---------- 结果打分：到期后用真实后续 K 线，模型不参与 ---------- */
  function scoreOne(rec, cb){
    if (!rec.code) return cb({err:"缺代码"});
    var dec=rec.decision||rec.packet&&rec.packet.decision||null;
    if (!dec || num(dec.entry)===null) return cb({err:"无入场点，不参与胜负统计"});
    var horizon=cfg().horizon;
    fetchKlinePromise(klineUrl(rec.code,240,320)).then(function(text){
      try {
        var kl=loadKlines(parseKline(text,rec.code,240));
        var d0=String(rec.ts||"").slice(0,10), start=-1;
        for (var i=0;i<kl.length;i++) if (String(kl[i].date).slice(0,10)<=d0) start=i;
        if (start<0) return cb({skip:"行情未覆盖审计日"});
        if (kl.length-1-start<horizon) return cb({skip:"还要 "+(horizon-(kl.length-1-start))+" 根日线才到期"});
        var dir=dirOf(dec), en=num(dec.entry), st=num(dec.stop), tp=num(dec.tp1), res=null;
        var end=Math.min(start+1+horizon,kl.length);
        for (var j=start+1;j<end;j++){
          var b=kl[j];
          if (dir==="多"){
            if (st!==null && b.low<=st){ res={status:"lose",date:b.date,price:st,how:"触及止损"}; break; }
            if (tp!==null && b.high>=tp){ res={status:"win",date:b.date,price:tp,how:"触及第一目标"}; break; }
          } else {
            if (st!==null && b.high>=st){ res={status:"lose",date:b.date,price:st,how:"触及止损"}; break; }
            if (tp!==null && b.low<=tp){ res={status:"win",date:b.date,price:tp,how:"触及第一目标"}; break; }
          }
        }
        if (!res){
          var last=kl[end-1];
          var good=dir==="多"?(last.close>en):(last.close<en);
          res={status:good?"win":"lose",date:last.date,price:last.close,how:"持有 "+horizon+" 根按收盘"};
        }
        var pnl=+(((dir==="多"?(res.price-en):(en-res.price))/Math.max(0.01,en))*100).toFixed(2);
        cb({res:{status:res.status,date:res.date,price:res.price,how:res.how,pnl:pnl,horizon:horizon,dir:dir}});
      } catch(err){ cb({err:String((err&&err.message)||err)}); }
    }).catch(function(err){ cb({err:String((err&&err.message)||err)}); });
  }

  function verify(){
    var a=list(), pend=a.filter(function(x){ return !x.outcome && x.packet && x.packet.decision && x.packet.decision.entry; }).slice(-8);
    if (!pend.length){ setHint("没有待验证的审计（要么是观望结论，要么已验完）。"); return; }
    var i=0,w=0,lo=0;
    setHint("验证中 0/"+pend.length+"…");
    function step(){
      if (i>=pend.length){
        setHint("验证完成：胜 "+w+" ／ 负 "+lo+" ／ 跳过 "+(pend.length-w-lo)+"。");
        renderMore(); return;
      }
      var rec=pend[i];
      setHint("验证中 "+(i+1)+"/"+pend.length+"："+rec.name+"（日线 "+cfg().horizon+" 根）…");
      scoreOne(rec,function(o){
        if (o.res){ rec.outcome={status:o.res.status,date:o.res.date,price:o.res.price,how:o.res.how,pnl:o.res.pnl,horizon:o.res.horizon,dir:o.res.dir}; if(o.res.status==="win")w++;else lo++; replace(rec); paint(rec.id); }
        else if (o.skip){ rec.outcome_note=o.skip; replace(rec); }
        i++; setTimeout(step,180);
      });
    }
    step();
  }

  /* ---------- 统计 / 进化建议 ---------- */
  function metrics(){
    var a=list(), reviewed=0,lf=0,rf=0,scored=0,wins=0,losses=0,pending=0;
    var issue={};
    a.forEach(function(r){
      if (r.local_verdict==="fail") lf++;
      if (r.review && r.review.verdict!=="error" && r.review.verdict!=="unparsed"){
        reviewed++;
        if (r.review.verdict==="fail") rf++;
        (r.review.findings||[]).forEach(function(x){ if (x.severity==="high"||x.severity==="medium") issue[x.rule_id]=(issue[x.rule_id]||0)+1; });
      }
      (r.findings||[]).forEach(function(x){ if (x.severity==="high") issue[x.rule_id]=(issue[x.rule_id]||0)+1; });
      if (r.outcome){ if (r.outcome.status==="win")wins++; else losses++; scored++; }
      else if (r.packet && r.packet.decision && r.packet.decision.entry) pending++;
    });
    var top=Object.keys(issue).sort(function(a,b){return issue[b]-issue[a];}).slice(0,4).map(function(k){return {rule_id:k,n:issue[k]};});
    return {total:a.length,reviewed:reviewed,local_fail:lf,review_fail:rf,scored:scored,wins:wins,losses:losses,
            pending_outcome:pending,win_rate:scored?Math.round(wins/scored*100):null,top_issues:top,rule_version:rules().version,sample_n:scored};
  }

  function setHint(msg){ var el=document.getElementById("evoHint"); if (el) el.innerHTML=msg; }
  function ruleVer(){ var el=document.getElementById("evoRuleVer"); if (el) el.textContent=rules().version; }

  /* v1.60.210 模型下拉：选中预设模型 -> 自动填默认端点；自定义/中转只改模型名，不动地址。 */
  function syncModelCustom(){
    var sel=document.getElementById("evoModelSel");
    var wrap=document.getElementById("evoModelCustom");
    if (wrap) wrap.style.display = (sel && sel.value==="__custom") ? "block" : "none";
  }
  function syncModelSelect(modelValue){
    var sel=document.getElementById("evoModelSel"); if (!sel) return;
    var raw=read(K_CFG,{});
    var m=String(typeof modelValue==="string" ? modelValue : (raw.model||"gpt-4o-mini")).trim() || "gpt-4o-mini";
    var found=false;
    for (var i=0;i<sel.options.length;i++){
      if (m && sel.options[i].value===m){ found=true; break; }
    }
    sel.value = found ? m : "__custom";
    syncModelCustom();
  }
  function onModelSelect(){
    var sel=document.getElementById("evoModelSel");
    var mo=document.getElementById("evoModel");
    var u=document.getElementById("evoUrl");
    if (!sel) return;
    var v=String(sel.value||"");
    if (v==="__custom"){
      syncModelCustom();
      if (mo) mo.focus();
      setHint("自定义 / 中转专用：地址保持不变，手填模型名即可。");
      return;
    }
    if (!v) return;
    syncModelCustom();
    var opt=sel.options[sel.selectedIndex];
    var url=opt ? (opt.getAttribute("data-url")||"") : "";
    if (mo){ mo.value=v; mo.removeAttribute("data-focus"); }
    if (u && url){
      u.value=url; u.removeAttribute("data-focus");
      setHint("已按 <b>"+e(v)+"</b> 填入默认端点；如走中转，请把地址改回你的中转地址。");
    }
  }

  function renderMore(){
    var m=metrics(), sm=document.getElementById("evoSummary");
    if (sm){
      sm.innerHTML='审计 <b>'+m.total+'</b> · 复核 <b>'+m.reviewed+'</b> · 本地高危 <b style="color:'+(m.local_fail?'#c62828':'#137333')+'">'+m.local_fail+'</b>'+
        '<br>已验证 <b>'+m.scored+'</b>（胜 '+m.wins+' / 负 '+m.losses+'）'+
        (m.scored>=5?' · 命中率 <b>'+m.win_rate+'%</b>':' · 命中率 n&lt;5')+
        '<br><span style="color:#666;font-size:10px">规则 '+e(m.rule_version)+' · 待结果 ' + m.pending_outcome + ' 条</span><br>'+
        '<span style="color:#666;font-size:10px">'+(m.scored<20?'离调参门槛还差 '+(20-m.scored)+' 条已验证样本':'样本 ≥20，可生成候选规则（仍需人工确认）')+'</span>';
      if (m.top_issues.length){
        sm.innerHTML+='<div style="font-size:10px;color:#8e0000;margin-top:4px">高频问题：'+
          m.top_issues.map(function(x){return e(x.rule_id)+' ×'+x.n;}).join(' · ')+'</div>';
      }
    }
    ruleVer();
    var lst=document.getElementById("evoRecent");
    if (lst){
      var a=list().slice(0,5);
      if (!a.length) lst.innerHTML='<span style="color:#999">暂无审计。先回「分析」跑一次，审计包会自动入库。</span>';
      else lst.innerHTML=a.map(function(r){
        var v=r.review&&r.review.verdict&&r.review.verdict!=="error"?r.review.verdict:r.local_verdict;
        var col=v==="pass"?"#137333":(v==="fail"?"#c62828":"#8a5200");
        var out=r.outcome?(r.outcome.status==="win"?" · 胜":" · 负"):"";
        return '<div style="border-top:1px dashed #eee;padding:3px 0;font-size:11px">'+
          '<b>'+e(r.name||r.code)+'</b> '+e(r.level)+' · '+e(r.rule_version||"r0")+' · <span style="color:'+col+'">'+e(v)+'</span>'+out+
          ' <span style="color:#6b7078">'+e(String(r.ts).slice(0,16).replace("T"," "))+'</span></div>';
      }).join("");
    }
    var f=document.getElementById("evoUrl"); if (f && !f.getAttribute("data-focus")) f.value=cfg().url;
    var mo=document.getElementById("evoModel"); if (mo && !mo.getAttribute("data-focus")) mo.value=cfg().model;
    syncModelSelect();
    if (f && !f.value && !read(K_CFG,null)){
      var sel0=document.getElementById("evoModelSel");
      var opt0=sel0 && sel0.selectedIndex>=0 ? sel0.options[sel0.selectedIndex] : null;
      var u0=opt0 ? (opt0.getAttribute("data-url")||"") : "";
      if (u0) f.value=u0;
    }
    var tk=document.getElementById("evoToken"); if (tk && !tk.getAttribute("data-focus")) tk.value=cfg().token;
    var chip=document.getElementById("evoAutoChip"); if (chip) chip.classList.toggle("on", cfg().auto);
    var rl=document.getElementById("evoReviewLast"); if (rl) rl.disabled=!(m.total>0);
    var vf=document.getElementById("evoVerify"); if (vf) vf.disabled=!(m.pending_outcome>0);
    var rb=document.getElementById("evoRollback"); if (rb) rb.disabled=!((rules().history||[]).length>0);
    var cs=document.getElementById("evoCfgState"); if (cs){ var c0=cfg(); cs.textContent=c0.url?("已配置 · 自动复核"+(c0.auto?"开":"关")):"未配置 · 仅本地审计"; }
    if (window.__evoProposal) paintProposal(window.__evoProposal);
  }

  function copyText(txt){
    var ok=false;
    try { var ta=document.createElement("textarea"); ta.value=txt; ta.style.position="fixed"; ta.style.left="-9999px";
      document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0,txt.length); ok=document.execCommand("copy"); document.body.removeChild(ta);
    } catch(e){ ok=false; }
    if (!ok && navigator.clipboard && navigator.clipboard.writeText){ try{ navigator.clipboard.writeText(txt); ok=true; }catch(e2){} }
    return ok;
  }
  function copyPacket(id){
    var r=find(id); if (!r) return;
    var t=JSON.stringify(r.packet,null,1);
    setHint(copyText(t)?"已复制审计包（"+Math.round(t.length/1024)+" KB）。":"复制失败，请用「更多 · 导出进化包」。");
  }
  function copyPrompt(id){
    var r=find(id); if (!r) return;
    var pr=promptFor(r.packet), t=pr.system+"\n\n"+pr.user;
    setHint(copyText(t)?"已复制复核指令（"+Math.round(t.length/1024)+" KB），粘贴给大模型即可。":"复制失败。");
  }

  /* ---------- 候选规则：只允许 4 个工程阈值，±20%，n>=20，人工点采纳 ---------- */
  var ALLOWED={
    macd_area_ratio:{min:0.3,max:1.2,stepPct:0.2,label:"MACD 面积比"},
    slow_ratio:{min:0.3,max:1.2,stepPct:0.2,label:"变慢比"},
    reenter_closes:{min:1,max:10,stepPct:0.2,integer:true,label:"回抽确认根数"},
    pivot_strict:{min:0,max:1,stepPct:0,boolean:true,label:"严格中枢"}
  };
  function currentRules(){
    return {macd_area_ratio:(window.__chanCfg&&window.__chanCfg.macd_area_ratio)||0.7,
            slow_ratio:(window.__chanCfg&&window.__chanCfg.slow_ratio)||0.8,
            reenter_closes:(window.__chanCfg&&window.__chanCfg.reenter_closes)||3,
            pivot_strict:!!(window.__CHAN_PIVOT_STRICT)};
  }
  function validatePatch(arr){
    var out=[], rej=[], cur=currentRules();
    (Array.isArray(arr)?arr:[]).slice(0,6).forEach(function(x){
      if (!x || !ALLOWED[x.key]) { rej.push({key:x&&x.key,why:"不允许的键"}); return; }
      var a=ALLOWED[x.key], old=Number(cur[x.key]), nv=Number(x.new_value!==undefined?x.new_value:x.new);
      if (!isFinite(nv)) { rej.push({key:x.key,why:"非数字"}); return; }
      if (a.boolean){ nv=!!nv; }
      else {
        if (nv<a.min || nv>a.max){ rej.push({key:x.key,why:"超出范围 "+a.min+"~"+a.max}); return; }
        var step=Math.abs(old)*a.stepPct;
        if (Math.abs(nv-old)>step+1e-9){ rej.push({key:x.key,why:"单次超过 ±20%（"+old+"→"+nv+"）"}); return; }
        if (a.integer) nv=Math.round(nv);
        if (nv===old){ rej.push({key:x.key,why:"无变化"}); return; }
      }
      out.push({key:x.key,old_value:old,new_value:nv,reason:String(x.reason||"").slice(0,200)});
    });
    return {patch:out,rejected:rej};
  }
  function proposalHtml(p){
    if (!p) return "";
    var h='<div style="border:1px solid #eee;border-radius:10px;padding:8px;margin-top:8px;font-size:11px;line-height:1.65">';
    if (p.status==="collect"){
      h+='<b style="color:#8a5200">先积累样本，不调参</b><br>'+e(p.diagnosis||"")+
        '<br><span style="color:#666">已验证 '+ (p.sample_n||0) +'/20；规则保持不变。</span>';
    } else if (p.status==="error"){
      h+='<b style="color:#c62828">生成失败</b><br>'+e(p.diagnosis||"");
    } else {
      h+='<b style="color:#8e0000">候选规则 '+e(p.rule_version||"")+'</b> ｜ 样本 '+ (p.sample_n||0) +
        ' ｜ 命中率 '+(p.win_rate==null?"—":p.win_rate+"%")+'<br>'+e(p.diagnosis||"");
      if (p.patch && p.patch.length){
        h+='<div style="margin-top:4px">'+p.patch.map(function(x){
          return '<div>· '+e(ALLOWED[x.key]?ALLOWED[x.key].label:x.key)+'：<b>'+e(x.old_value)+' → '+e(x.new_value)+'</b> '+
            '<span style="color:#666">'+e(x.reason||"")+'</span></div>';
        }).join("")+'</div>';
        h+='<div style="margin-top:5px"><span class="sbtn" onclick="EVO.applyProposal()">采纳并写入规则</span>'+
           '<span class="sbtn" onclick="EVO.clearProposal()">放弃</span></div>';
      }
      if (p.rejected && p.rejected.length){
        h+='<div style="color:#8a5200;margin-top:4px">拦截：'+p.rejected.map(function(x){return e(x.key)+"（"+e(x.why)+"）";}).join("；")+'</div>';
      }
    }
    h+='</div>';
    return h;
  }
  function paintProposal(p){
    var el=document.getElementById("evoProposal"); if (!el) return;
    el.innerHTML=proposalHtml(p);
  }
  function localProposal(){
    var m=metrics();
    if (m.scored<20) return {status:"collect",sample_n:m.scored,win_rate:m.win_rate,rule_version:rules().version,
      diagnosis:"已验证 "+m.scored+" 条，未到 20 条门槛。继续积累审计与结果，暂不调参。"};
    return {status:"ready",sample_n:m.scored,win_rate:m.win_rate,rule_version:rules().version,
      diagnosis:"样本已够。点「生成进化建议」让模型基于统计给候选；无中转时复制进化包给外部模型。",patch:[],rejected:[]};
  }
  function generateProposal(){
    var m=metrics();
    if (m.scored<20){ window.__evoProposal=localProposal(); paintProposal(window.__evoProposal); setHint("样本不足，先积累。"); return; }
    var c=cfg();
    if (!c.url){ window.__evoProposal=localProposal(); paintProposal(window.__evoProposal); setHint("样本够，但未配置中转。复制进化包给外部模型，再把规则 JSON 粘回。" ); return; }
    var sys="你是量化规则审计员。只基于给定统计提出参数候选，不预测行情，不改代码。允许的键只有 macd_area_ratio / slow_ratio / reenter_closes / pivot_strict；单次变化不得超过 old 的 ±20%，不得超过范围；样本 n<20 时只能 collect。只输出 JSON：{\"status\":\"propose|collect\",\"diagnosis\":\"...\",\"rules_patch\":[{\"key\":\"...\",\"new_value\":...,\"reason\":\"...\"}]}";
    var user="统计：\n"+JSON.stringify(m)+"\n当前规则：\n"+JSON.stringify(currentRules())+"\n历史补丁：\n"+JSON.stringify(rules());
    setHint("生成进化建议中…");
    callLLM(sys,user,function(r){
      if (r.err){ window.__evoProposal={status:"error",diagnosis:r.err}; paintProposal(window.__evoProposal); setHint("生成失败："+r.err); return; }
      var obj=parseLoose(r.body);
      if (obj && obj.choices && obj.choices[0] && obj.choices[0].message) obj=parseLoose(obj.choices[0].message.content);
      if (!obj){ window.__evoProposal={status:"error",diagnosis:"模型返回不是 JSON"}; paintProposal(window.__evoProposal); return; }
      var st=obj.status==="propose"?"ready":"collect";
      var v=validatePatch(obj.rules_patch||[]);
      window.__evoProposal={status:st,diagnosis:String(obj.diagnosis||"").slice(0,400),sample_n:m.scored,win_rate:m.win_rate,
        rule_version:rules().version,patch:v.patch,rejected:v.rejected};
      paintProposal(window.__evoProposal);
      setHint(v.patch.length?"候选规则已生成；确认后才写入。":"模型没有给出可采纳的补丁。");
    });
  }
  function applyRuleValues(next){
    try { localStorage.setItem("chantheory_chan_cfg_v1",JSON.stringify(next)); } catch(e){}
    window.__chanCfg=next;
    window.__CHAN_CFG={macd_area_ratio:next.macd_area_ratio,slow_ratio:next.slow_ratio,reenter_closes:next.reenter_closes};
    window.__CHAN_PIVOT_STRICT=!!next.pivot_strict;
    if (document.getElementById("cfgMacd")) document.getElementById("cfgMacd").value=next.macd_area_ratio;
    if (document.getElementById("cfgSlow")) document.getElementById("cfgSlow").value=next.slow_ratio;
    if (document.getElementById("cfgReenter")) document.getElementById("cfgReenter").value=next.reenter_closes;
  }
  function applyProposal(){
    var p=window.__evoProposal; if (!p || !p.patch || !p.patch.length) return;
    if (p.sample_n<20){ setHint("样本不足 20，禁止应用。"); return; }
    var v=validatePatch(p.patch.map(function(x){return {key:x.key,new_value:x.new_value,reason:x.reason};}));
    if (!v.patch.length){ setHint("补丁复核未通过，未写入。"); return; }
    var cur=currentRules(), next=Object.assign({},cur);
    v.patch.forEach(function(x){ next[x.key]=x.new_value; });
    applyRuleValues(next);
    var r=rules(), n=(parseInt(String(r.version).replace(/[^0-9]/g,""),10)||0)+1;
    var hist=(Array.isArray(r.history)?r.history:[]).concat([{version:r.version||"r0",patches:r.patches||[],
      applied_at:r.applied_at||null,sample_n:r.sample_n||0,win_rate:(r.win_rate==null?null:r.win_rate),values:cur}]).slice(-6);
    var nr={version:"r"+n,applied_at:iso(),sample_n:p.sample_n,win_rate:p.win_rate,patches:v.patch,history:hist};
    save(K_RULES,nr);
    window.__evoProposal={status:"ready",diagnosis:"已应用 "+nr.version+"；下一次分析生效。可点「回滚上一版规则」。",sample_n:p.sample_n,win_rate:p.win_rate,rule_version:nr.version,patch:[],rejected:[]};
    paintProposal(window.__evoProposal); ruleVer(); renderMore();
    setHint("已写入规则 "+nr.version+"；可回滚上一版。");
  }
  function rollbackRule(){
    var r=rules(), h=(Array.isArray(r.history)?r.history:[]);
    if (!h.length){ setHint("没有可回滚的上一版规则。"); return; }
    var prev=h[h.length-1];
    if (prev.values && typeof prev.values==="object"){
      applyRuleValues({macd_area_ratio:prev.values.macd_area_ratio,slow_ratio:prev.values.slow_ratio,
        reenter_closes:prev.values.reenter_closes,pivot_strict:!!prev.values.pivot_strict});
    }
    var nr={version:prev.version||"r0",applied_at:prev.applied_at||null,sample_n:prev.sample_n||0,
      win_rate:(prev.win_rate==null?null:prev.win_rate),patches:prev.patches||[],history:h.slice(0,-1)};
    save(K_RULES,nr); ruleVer(); renderMore();
    setHint("已回滚到规则 "+nr.version+"；下一次分析生效。");
  }
  function clearProposal(){ window.__evoProposal=null; paintProposal(null); }

  /* ---------- 导出 / 导入 ---------- */
  function saveText(name,txt){
    if (!NATIVE || !NATIVE.canSaveFile || !NATIVE.canSaveFile()){
      setHint("当前环境不能直接写文件，已复制到剪贴板。"); copyText(txt); return;
    }
    try {
      if (NATIVE.platform==="android"){
        var r=JSON.parse(NATIVE.saveTextFile(name,txt));
        if (r && r.ok) setHint("已保存："+e(r.path||name));
        else if (r && r.needPerm){ NATIVE.requestStorage(); setHint("需要存储权限：已弹窗，请允许后再点一次。"); }
        else setHint("保存失败："+e((r&&r.err)||"未知"));
      } else {
        window.__onSaveText=function(j){ var x=null; try{x=JSON.parse(j);}catch(e){x={ok:false,err:j};} setHint(x&&x.ok?"已保存":"保存失败："+e((x&&x.err)||"")); };
        NATIVE.saveTextFile(name,txt);
      }
    } catch(err){ setHint("保存异常："+e(err)); }
  }
  function exportPackage(){
    var pkg={protocol:"CHAN_EVOLUTION_PACKAGE_V1",generated_at:iso(),app:{version:(typeof APP_VERSION!=="undefined"?APP_VERSION:""),vc:(typeof APP_VC!=="undefined"?APP_VC:"")},
      metrics:metrics(),rulebook:rules(),audits:list().map(function(r){return {id:r.id,ts:r.ts,code:r.code,name:r.name,level:r.level,
        fingerprint:r.fingerprint,rule_version:r.rule_version,local_verdict:r.local_verdict,findings:r.findings,review:r.review,outcome:r.outcome,packet:r.packet};})};
    var txt=JSON.stringify(pkg,null,1), nm="chan-evolution-"+day()+"-"+pkg.audits.length+".json";
    saveText(nm,txt);
    setHint("进化包："+Math.round(txt.length/1024)+" KB / "+pkg.audits.length+" 条。");
  }
  function importReview(){
    var ta=document.getElementById("evoPaste"); if (!ta) return;
    var txt=String(ta.value||"").trim(); if (!txt){ setHint("先粘贴复核 JSON。"); return; }
    var a=list(); if (!a.length){ setHint("没有审计记录，先跑一次分析。"); return; }
    var rec=a[0];
    var obj=parseLoose(txt);
    if (!obj){ setHint("不是合法 JSON。"); return; }
    var n=normalizeReview(obj,"manual-paste"); n.at=iso(); n.prompt_version=PROMPT_VERSION+"-paste";
    rec.review=n; replace(rec); paint(rec.id); renderMore(); ta.value="";
    setHint("已导入复核："+n.verdict+" / "+n.findings.length+" 条。");
  }

  /* v1.60.362 测试连接：按当前填写的地址/模型/Key 发一条最小消息（8 token）探活。
     目的不是证明「能生成好答案」，而是把「地址 / Key / 模型 ID」三件事分开验证：
     401/403 = Key 问题；404 / 模型不存在 = 模型 ID 或接入点问题；429 = 限流；超时 = 网络或地址不通。 */
  function testOut(msg, color){
    var el=document.getElementById("evoTestOut"); if (!el) return;
    el.innerHTML=String(msg).replace(/\n/g,"<br>"); el.style.color=color||"#6b7078"; el.style.whiteSpace="pre-wrap";
  }
  function errClass(status){
    if (status===401||status===403) return "Key 无效或无该模型权限（去控制台确认 ARK_API_KEY / 令牌，注意不要带 Bearer 前缀重复）";
    if (status===404) return "地址或模型 ID 不对：模型未开通、ID 拼错，或用了接入点 ID 却没在「自定义」里填";
    if (status===429) return "触发限流，等一会儿再试，或换 lite / 降低自动复核频率";
    if (status===400) return "请求被拒（多为模型 ID 不存在或参数不被支持）";
    if (status>=500) return "服务端错误，稍后重试或换模型";
    return "非预期状态码";
  }
  function testConn(){
    var url=((document.getElementById("evoUrl")||{}).value||"").trim();
    var model=((document.getElementById("evoModel")||{}).value||"").trim();
    var token=((document.getElementById("evoToken")||{}).value||"").trim();
    if (!url){ testOut("先填中转地址（方舟：https://ark.cn-beijing.volces.com/api/v3/chat/completions）。","#8a5200"); return; }
    if (!/^https:\/\//i.test(url)){ testOut("地址必须是 https://（Android 默认禁止明文 http）。","#8a5200"); return; }
    if (!model){ testOut("先选或填模型名。","#8a5200"); return; }
    if (!token){ testOut("先填 API Key / 令牌，否则一定 401。","#8a5200"); return; }
    var btn=document.getElementById("evoTestBtn"); if (btn) btn.disabled=true;
    testOut("正在连 "+model+" …（8 token 探活，会产生极少量费用）","#1a56a0");
    var t0=Date.now(), ctl=(typeof AbortController!=="undefined")?new AbortController():null, timer=null;
    if (ctl) timer=setTimeout(function(){ try{ ctl.abort(); }catch(x){} },12000);
    fetch(url,{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+token},
      body:JSON.stringify({model:model,messages:[{role:"user",content:"ping"}],max_tokens:8,stream:false}),
      signal:ctl?ctl.signal:undefined})
    .then(function(r){
      if (timer) clearTimeout(timer);
      var ms=Date.now()-t0;
      return r.text().then(function(txt){
        if (r.ok){
          var say="";
          try{ var o=JSON.parse(txt); var ch=o.choices&&o.choices[0]; say=(ch&&(ch.message&&ch.message.content||ch.text))||""; }catch(x){}
          say=String(say||"").replace(/\s+/g," ").slice(0,80);
          testOut("✔ 连接成功 · HTTP "+r.status+" · "+ms+"ms · 模型回："+(say||"（空回复，但鉴权与路由已通过）")+"\n地址 / Key / 模型三件事都通，可以点「保存复核配置」了。","#137333");
        } else {
          var body=String(txt||"").replace(/\s+/g," ").slice(0,220);
          testOut("✘ 失败 · HTTP "+r.status+" · "+ms+"ms\n原因："+errClass(r.status)+"\n原文："+body,"#c62828");
        }
        if (btn) btn.disabled=false;
      });
    })
    .catch(function(err){
      if (timer) clearTimeout(timer);
      if (btn) btn.disabled=false;
      var m=String(err&&err.message||err);
      if (/abort|Abort/i.test(m)) testOut("✘ 超时（12 秒无响应）：地址不通、被墙，或被中转服务挂起。","#c62828");
      else testOut("✘ 网络层失败："+m+"\n常见原因：地址拼错、证书问题、WebView 未允许跨域（本 App 已开 universal access）。","#c62828");
    });
  }


  function bind(){
    var chip=document.getElementById("evoAutoChip");
    if (chip) chip.onclick=function(){ this.classList.toggle("on"); var c=cfg(); c.auto=this.classList.contains("on"); saveCfg(c); setHint("自动复核已"+(c.auto?"开启":"关闭")+"。"); };
    ["evoUrl","evoModel","evoToken"].forEach(function(k){
      var el=document.getElementById(k); if (el){ el.onfocus=function(){this.setAttribute("data-focus","1");}; el.onblur=function(){this.removeAttribute("data-focus");}; }
    });
    var ms=document.getElementById("evoModelSel"); if (ms) ms.onchange=onModelSelect;
    var mo=document.getElementById("evoModel"); if (mo) mo.onchange=function(){ syncModelSelect(this.value); };
    var b=document.getElementById("evoBind"); if (b) b.onclick=function(){
      var c=cfg(); c.url=(document.getElementById("evoUrl").value||"").trim(); c.model=(document.getElementById("evoModel").value||"").trim()||"gpt-4o-mini";
      c.token=(document.getElementById("evoToken").value||"").trim(); c.auto=document.getElementById("evoAutoChip").classList.contains("on");
      if (c.url && !/^https:\/\//i.test(c.url)){ setHint("中转地址必须用 https://；Android 默认禁止明文 http。Key 只存本机，能用中转就不要直填厂商 Key。"); return; }
      saveCfg(c); setHint(c.url?"已保存。下一次分析会自动复核。":"已保存（未填地址，仅本地审计）。");
      var box=document.getElementById("evoCfgBox"); if (box && c.url) box.open=false;
      renderMore();
    };
    /* v1.60.273：进化中心是授权版功能（免费只读摘要）；入口统一拦在这里，不散落到各按钮 */
    function evoGate(){ return (typeof licNeed === "function") ? licNeed("evo_center") : true; }
    var rl=document.getElementById("evoReviewLast"); if (rl) rl.onclick=function(){ if(!evoGate()) return; var a=list(); if (!a.length) return setHint("没有审计记录。"); review(a[0].id,false); };
    var v=document.getElementById("evoVerify"); if (v) v.onclick=function(){ if(!evoGate()) return; verify(); };
    var ex=document.getElementById("evoExport"); if (ex) ex.onclick=function(){ if(!evoGate()) return; exportPackage(); };
    var gp=document.getElementById("evoProposalBtn"); if (gp) gp.onclick=function(){ if(!evoGate()) return; generateProposal(); };
    var rb=document.getElementById("evoRollback"); if (rb) rb.onclick=function(){ if(!evoGate()) return; rollbackRule(); };
    var tb=document.getElementById("evoTestBtn"); if (tb) tb.onclick=testConn;
    var ip=document.getElementById("evoPasteBtn"); if (ip) ip.onclick=importReview;
  }

  function init(){
    bind();
    var box=document.getElementById("evoCfgBox"); if (box && !cfg().url) box.open=true;
    renderMore();
    window.__evoProposal=window.__evoProposal||null;
  }

  return {init:init, ingest:ingest, analysisCard:analysisCard, review:review, copyPacket:copyPacket, copyPrompt:copyPrompt,
          verify:verify, exportPackage:exportPackage, renderMore:renderMore, generateProposal:generateProposal,
          applyProposal:applyProposal, clearProposal:clearProposal, rollbackRule:rollbackRule, metrics:metrics, rules:rules,
          testConn:testConn,
          _tests:{localChecks:localChecks, makeDecision:makeDecision, normalizeReview:normalizeReview, validatePatch:validatePatch,
                  currentRules:currentRules, promptFor:promptFor, parseLoose:parseLoose}};
})();
