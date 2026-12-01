// 勞保職災計算系統：計算核心（115.12.01，v1）
// 依據：《職災保險與保護實務》（災保法，p.79 平均工資／原領工資、p.112 災保法第 36 條、p.176 傷病給付、p.219–224 失能、p.281–284 死亡、p.344–346 勞基法抵充）
//       《勞保實務教戰100%》第 8 版（勞保普通事故：生育 p.175、傷病 p.184、失能 p.220、老年 p.315–324、死亡 p.348）
// 金額、投保薪資上下限、費率等「數字可能過時」，以勞保局最新公告為準。本檔只算數字，不碰畫面。
(function(root){
  var LABDAY={1:1200,2:1000,3:840,4:740,5:640,6:540,7:440,8:360,9:280,10:220,11:160,12:100,13:60,14:40,15:30};
  var OCCDAY={1:1800,2:1500,3:1260,4:1110,5:960,6:810,7:660,8:540,9:420,10:330,11:240,12:150,13:90,14:60,15:45};
  function num(v){ if(v==null||v==='') return 0; var x=parseFloat(String(v).replace(/[,，\s元]/g,'')); return isNaN(x)?0:x; }
  function fmt(n){ return Math.round(n||0).toLocaleString('en-US'); }
  function r1(x){ return Math.round(x*10+1e-9)/10; }                 // 勞保局：平均日投保薪資取到小數第 1 位
  function day(w){ return r1(num(w)/30); }
  function H(n, first){ var s=0, st= first==='first1'?1:0; for(var k=st;k<n+st;k++) s+=1/(1+0.05*k); return s; }
  function Hf(y, first){ if(!(y>0)) return 0; var n=Math.floor(y), f=y-n, a=H(n,first), v= f>0 ? a+f*(H(n+1,first)-a) : a; return Math.floor(v*1e8+1e-6)/1e8; }   // 法院判決多算到小數第 8 位（車禍版為第 4 位）
  function pdate(s){ if(!s) return null; var m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s); return m? new Date(+m[1],+m[2]-1,+m[3]) : null; }
  function iso(d){ var z=function(n){ return ('0'+n).slice(-2); }; return d.getFullYear()+'-'+z(d.getMonth()+1)+'-'+z(d.getDate()); }
  function addY(s,y,dd){ var d=pdate(s); if(!d) return ''; var x=new Date(d.getFullYear()+y, d.getMonth(), d.getDate()+(dd||0)); return iso(x); }
  function addD(s,n){ var d=pdate(s); if(!d) return ''; d.setDate(d.getDate()+n); return iso(d); }
  function ageAt(birth, at){ var b=pdate(birth), a=pdate(at); if(!b||!a) return 0; var y=a.getFullYear()-b.getFullYear(); var m=a.getMonth()-b.getMonth(), d=a.getDate()-b.getDate(); var full=y-((m<0||(m===0&&d<0))?1:0);
    var last=new Date(b.getFullYear()+full,b.getMonth(),b.getDate()), next=new Date(b.getFullYear()+full+1,b.getMonth(),b.getDate()); return full+(a-last)/(next-last); }
  function yearsBetween(a,b){ var x=pdate(a), y=pdate(b); if(!x||!y||y<=x) return 0; var full=y.getFullYear()-x.getFullYear(); var t=new Date(x.getFullYear()+full,x.getMonth(),x.getDate()); if(t>y){ full--; t=new Date(x.getFullYear()+full,x.getMonth(),x.getDate()); } return full+Math.round((y-t)/864e5)/365; }
  // 勞保年資：「年」或「年＋月」都接受
  function yrs(w){ return num(w.gYears) + num(w.gMonths)/12; }
  // 老年年金法定請領年齡（依出生年，民國）
  function legalAge(birth){ var b=pdate(birth); if(!b) return 65; var roc=b.getFullYear()-1911; return roc<=46?60: roc>=51?65 : 60+(roc-46); }
  function oldAnnuity(W, y, claimAge, legal){ var f1=W*y*0.00775+3000, f2=W*y*0.0155, adj=0, dif=claimAge-legal;
    if(dif<0) adj=Math.max(-5,dif)*0.04; else if(dif>0) adj=Math.min(5,dif)*0.04;
    var use1=f1>=f2, base=use1?f1:f2; return {f1:Math.round(f1), f2:Math.round(f2), use:use1?'第一式':'第二式', base:Math.round(base), adj:adj, monthly:Math.round(Math.round(base)*(1+adj))}; }
  // 失能／死亡年金眷屬加計
  function addPct(n, per, cap){ return Math.min(cap, Math.max(0, n)*per); }

  // 職業傷病審查準則第 17 條：通勤途中有下列情形之一，不得視為職業傷害（只能以勞保普通事故申請）
  var VIOL=[['priv','從事日常生活所必需以外的私人行為'],['nolic','未領有駕駛車種之駕駛執照駕車'],['susp','受吊扣期間、吊銷或註銷駕駛執照處分駕車'],['red','經有燈光號誌管制之交岔路口違規闖紅燈'],['rail','闖越鐵路平交道'],['dui','酒精濃度超過規定標準、吸食毒品、迷幻藥或管制藥品駕駛車輛'],['shoulder','未依規定使用高速公路或快速公路路肩'],['race','駕駛車輛在道路上競駛、競技、蛇行或以其他危險方式駕駛車輛'],['wrong','駕駛車輛不按遵行之方向行駛']];
  function violated(w){ return w.kind!=='gen' && w.occType==='commute' && !!w.viol && VIOL.some(function(v){ return w.viol[v[0]]==='1'; }); }
  function compute(w, ctx){ w=w||{}; ctx=ctx||{}; var R={notes:[], ins:{items:[], ann:[], cmp:null, title:''}, emp:{items:[], offsets:[], total:0, offTotal:0, net:0, excess:0, na:''}, civ:{items:[], gross:0, fault:0, afterFault:0, ded:[], net:0}, flags:{}};
    var occ = w.kind!=='gen', death = w.event==='death', ins=R.ins;
    var add=function(arr,key,label,amt,formula,extra){ amt=Math.round(amt||0); if(!(amt>0) && !(extra&&extra.zero)) return null; var o=Object.assign({key:key,label:label,amt:amt,formula:formula||''}, extra||{}); arr.push(o); return o; };
    var disLv=parseInt(w.disLevel)||0;
    // ================= A. 社會保險 =================
    if(occ){
      ins.title='職災保險給付（勞工職業災害保險及保護法）';
      var Wi=num(w.insWage), dW=day(Wi);
      if(!(Wi>0)) R.notes.push('請在「基本資料」填職災保險平均月投保薪資（事故當月起前 6 個月平均），才能試算保險給付與勞基法差額。');
      if(w.insured==='no') R.notes.push('雇主未依規定加保：勞工仍可向勞保局請領職災保險給付，勞保局發給後再向雇主追繳（災保法第 36 條第 1 項）。雇主繳納後，才能用保險給付抵充勞基法補償（同條第 2 項）。');
      // 傷病給付：不能工作第 4 日起；前 2 個月（60 日）100%，第 3 個月起 70%；最長 2 年
      var sd=Math.max(0, num(w.sickDays)-3), sdc=Math.min(sd,730), d1=Math.min(sdc,60), d2=Math.max(0,sdc-60);
      if(!death || num(w.sickDays)>0){ var amtS=Math.round(dW*d1 + dW*0.7*d2);
        var s1=add(ins.items,'oSick','傷病給付', amtS, sdc? '平均日投保薪資 '+dW+' 元 × '+d1+' 日'+(d2?' ＋ '+dW+' × 70% × '+d2+' 日':'')+'（不能工作 '+num(w.sickDays)+' 日，第 4 日起算'+(sd>730?'；最長 2 年，已截至 730 日':'')+'）' : '');
        R.oSick=amtS; }
      if(!death && disLv){ var od=OCCDAY[disLv], lump=Math.round(dW*od);
        var an=w.disAnn||'', apct= an==='full'?0.7: an==='severe'?0.5: an==='partial'?0.2:0;
        if(apct){ var base=Math.round(Wi*apct), plus=Math.round(base*addPct(num(w.depN),0.1,0.2));
          ins.ann.push({key:'oDisAnn', label:'失能年金（'+{full:'完全失能',severe:'嚴重失能',partial:'部分失能'}[an]+'）', monthly:base+plus, formula:fmt(Wi)+' × '+(apct*100)+'%'+(plus?' ＋ 眷屬加計 '+Math.round(addPct(num(w.depN),0.1,0.2)*100)+'%（'+fmt(plus)+'）':''), note:'按月領取；與失能一次金擇一（災保法第 43 條）'});
          ins.cmp={lump:lump, monthly:base+plus, breakEven: (base+plus)>0? Math.ceil(lump/(base+plus)) : 0}; }
        var dl=add(ins.items,'oDis', apct?'失能一次金（與年金擇一，試算總表以一次金列計）':'失能一次金', lump, '平均日投保薪資 '+dW+' 元 × 第 '+disLv+' 等級 '+od+' 日');
        R.oDis=lump; }
      if(death){ var hasS=w.survN==null||w.survN===''? true : num(w.survN)>0;
        add(ins.items,'oFun','喪葬津貼', Wi*(hasS?5:10), fmt(Wi)+' × '+(hasS?5:10)+' 個月'+(hasS?'':'（無遺屬）'));
        if(hasS){ var opt=w.survOpt||'ann';
          if(opt==='ann'){ var b2=Math.round(Wi*0.5), p2=Math.round(b2*addPct(num(w.survN)-1,0.1,0.2)); ins.ann.push({key:'oSurvAnn', label:'遺屬年金', monthly:b2+p2, formula:fmt(Wi)+' × 50%'+(p2?' ＋ 同一順序每多 1 人加 10%（'+fmt(p2)+'）':''), note:'按月領取'}); R.oSurvAnn=b2+p2; }
          else add(ins.items,'oSurvLump', opt==='allow'?'遺屬津貼（98 年前有勞保年資者可選）':'遺屬一次金（遺屬不符年金資格）', Wi*40, fmt(Wi)+' × 40 個月'); }
        R.oDeath=ins.items.filter(function(x){ return /^oFun|^oSurv/.test(x.key); }).reduce(function(a,x){ return a+x.amt; },0); }
    } else {
      ins.title='勞保給付（勞工保險條例，普通事故）';
      var W6=num(w.gWage6), W60=num(w.gWage60)||W6, d6=day(W6), Y=yrs(w), legal=legalAge(w.birth), sel=w.gSel||{};
      if(!(W6>0)) R.notes.push('請在「基本資料」填勞保平均月投保薪資（6 個月平均；年金另填最高 60 個月平均）。');
      if(sel.sick){ var hd=Math.max(0,num(w.hospDays)-3), cap=Y>=1?365:180, hdc=Math.min(hd,cap); add(ins.items,'gSick','普通傷病給付（住院）', d6*0.5*hdc, '平均日投保薪資 '+d6+' 元 × 50% × '+hdc+' 日（住院第 4 日起；年資'+(Y>=1?'滿':'未滿')+' 1 年最長 '+cap+' 日）'); }
      if(sel.dis && disLv){ var ld=LABDAY[disLv], lp=Math.round(d6*ld); add(ins.items,'gDis','失能一次金', lp, '平均日投保薪資 '+d6+' 元 × 第 '+disLv+' 等級 '+ld+' 日'); R.gDis=lp;
        if(w.gNoWork==='1'){ var ga=Math.max(4000, Math.round(W60*Y*0.0155)), gp=Math.round(ga*addPct(num(w.depN),0.25,0.5)); ins.ann.push({key:'gDisAnn', label:'失能年金（終身無工作能力）', monthly:ga+gp, formula:fmt(W60)+' × '+(Math.round(Y*100)/100)+' 年 × 1.55%（最低 4,000）'+(gp?' ＋ 眷屬加計 '+Math.round(addPct(num(w.depN),0.25,0.5)*100)+'%':''), note:'98 年前有年資者可選一次金；年金與老年年金不得併領'}); R.gDisAnn=ga+gp; } }
      if(sel.old){ var ca=num(w.claimAge)||legal, oa=oldAnnuity(W60,Y,ca,legal);
        ins.ann.push({key:'gOld', label:'老年年金（'+ca+' 歲請領，法定 '+legal+' 歲）', monthly:Y>=15?oa.monthly:0, formula: Y>=15? '採'+oa.use+'：第一式 '+fmt(W60)+'×'+(Math.round(Y*100)/100)+'×0.775%＋3,000＝'+fmt(oa.f1)+'；第二式 ×1.55%＝'+fmt(oa.f2)+(oa.adj? '；'+(oa.adj<0?'提前減給 ':'延後增給 ')+Math.round(Math.abs(oa.adj)*100)+'%':'') : '年資未滿 15 年，不能請領老年年金，只能請領老年一次金', note:''});
        R.old=oa; R.legal=legal;
        if(Y<15) add(ins.items,'gOldLump','老年一次金（年資未滿 15 年）', W60*Y, fmt(W60)+' × '+(Math.round(Y*100)/100)+' 個月');
        if(w.pre98==='1'){ var mo=Math.min(45, Math.min(Y,15)+Math.max(0,Y-15)*2); R.oldOnce={months:mo, amt:Math.round((num(w.gWage3)||W60)*mo)}; } }
      if(sel.death){ var hasS2=w.survN==null||w.survN===''? true : num(w.survN)>0;
        add(ins.items,'gFun','喪葬津貼', W6*(hasS2?5:10), fmt(W6)+' × '+(hasS2?5:10)+' 個月'+(hasS2?'':'（無遺屬）'));
        if(hasS2){ var sa=Math.max(3000, Math.round(W60*Y*0.0155)), sp=Math.round(sa*addPct(num(w.survN)-1,0.25,0.5));
          if(w.survOpt==='allow' && w.pre98==='1'){ var m2= Y<1?10: Y<2?20:30; add(ins.items,'gSurvAllow','遺屬津貼（98 年前有年資者可選）', W6*m2, fmt(W6)+' × '+m2+' 個月（年資 '+(Math.round(Y*100)/100)+' 年）'); }
          else ins.ann.push({key:'gSurvAnn', label:'遺屬年金', monthly:sa+sp, formula:fmt(W60)+' × '+(Math.round(Y*100)/100)+' 年 × 1.55%（最低 3,000）'+(sp?' ＋ 每多 1 人加 25%（'+fmt(sp)+'）':''), note:'已領失能年金或老年年金者死亡，依原年金的半數發給'}); } }
      if(sel.birth){ var nb=Math.max(1,num(w.birthN)||1); add(ins.items,'gBirth','生育給付', d6*60*nb, '平均日投保薪資 '+d6+' 元 × 60 日'+(nb>1?' × '+nb+'（多胞胎）':'')); }
    }
    if(violated(w)){ ins.items=[]; ins.ann=[]; ins.cmp=null; R.oSick=0; ins.title='職災保險給付（不得視為職業傷害，不給付）'; R.flags.viol=true;
      R.notes.push('通勤途中有職業傷病審查準則第 17 條的情形（例：闖紅燈、無照、酒駕），不得視為職業傷害：沒有職災保險給付，也沒有雇主的勞基法補償。請在「基本資料」按「改為勞保普通事故」，改算勞保普通事故給付（普通傷病給付限住院）。'); }
    ins.total=ins.items.reduce(function(a,x){ return a+x.amt; },0);
    // ================= B. 雇主補償（勞基法第 59 條）=================
    var E=R.emp, emp=E.items;
    if(!occ) E.na='普通事故不是職業災害，雇主沒有勞基法第 59 條的補償責任。';
    else if(R.flags.viol) E.na='通勤途中有審查準則第 17 條的情形，不得視為職業傷害，雇主沒有勞基法第 59 條的補償責任。';
    else if(w.laborStd==='0') E.na='不適用勞基法的工作者沒有第 59 條補償；雇主若已給與賠償或補償，於勞工請領職災保險給付後，可主張抵充並請求返還（災保法第 90 條第 2 項）。';
    else {
      var aw=num(w.avgWage), ow=num(w.origWage)||aw, Wi2=num(w.insWage), diffOK = w.insured!=='no';
      if(w.occType==='commute') R.notes.push('通勤職災：雇主負勞基法第 59 條補償（本系統預設）；原則上沒有對雇主的民法侵權賠償，對肇事者的求償請用車禍賠償計算系統另外計算。');
      add(emp,'eMed','醫療補償（必要醫療費用）', num(w.medPaid), '依收據；職保醫療給付已支付的部分不重複請求', {sec:1});
      var wm=num(w.wageMonths), wd=num(w.wageDays);
      add(emp,'eWage','原領工資補償', ow*wm + ow/30*wd, fmt(ow)+' 元'+(wm?' × '+wm+' 個月':'')+(wd?(wm?' ＋ ':' ÷ 30 × ')+(wm?fmt(ow)+' ÷ 30 × ':'')+wd+' 日':''), {sec:2});
      if(w.term40==='1') add(emp,'eTerm','醫療期間屆滿 2 年未癒：一次給付 40 個月平均工資（終結補償）', aw*40, fmt(aw)+' × 40 個月', {sec:2});
      if((disLv&&!death || death) && !(aw>0)) R.notes.push('請在「基本資料」填平均工資，才能算勞基法失能、死亡補償。');
      if(!death && disLv && aw>0){ var od2=OCCDAY[disLv];
        if(diffOK){ var gap=Math.max(0,aw-Wi2); add(emp,'eDis','失能補償差額', gap/30*od2, '（平均工資 '+fmt(aw)+' − 職保投保薪資 '+fmt(Wi2)+'）÷ 30 × 第 '+disLv+' 等級 '+od2+' 日（災保法第 90 條第 3 項）', {sec:3, zero:true});
          if(!(gap>0)) R.notes.push('平均工資未高於職保投保薪資：失能補償由職災保險給付全額抵充，雇主不必再補差額。'); }
        else add(emp,'eDis','失能補償（雇主未加保，全額）', aw/30*od2, fmt(aw)+' ÷ 30 × 第 '+disLv+' 等級 '+od2+' 日', {sec:3}); }
      if(death && aw>0){ if(diffOK){ var gap2=Math.max(0,aw-Wi2); add(emp,'eFun','喪葬費差額', gap2*5, '（'+fmt(aw)+' − '+fmt(Wi2)+'）× 5 個月', {sec:4, zero:true}); add(emp,'eDeath','死亡補償差額', gap2*40, '（'+fmt(aw)+' − '+fmt(Wi2)+'）× 40 個月（災保法第 90 條第 3 項）', {sec:4, zero:true}); }
        else { add(emp,'eFun','喪葬費（雇主未加保）', aw*5, fmt(aw)+' × 5 個月', {sec:4}); add(emp,'eDeath','死亡補償（雇主未加保）', aw*40, fmt(aw)+' × 40 個月', {sec:4}); } }
      E.total=emp.reduce(function(a,x){ return a+x.amt; },0);
      // 抵充（勞基法第 59 條但書）：已領的保險給付、雇主已付金額
      var rows=(w.offRows||[]).filter(function(x){ return num(x.amt)>0; });
      rows.forEach(function(x){ E.offsets.push({label:(x.src||'已受領')+(x.note?'（'+x.note+'）':''), amt:Math.round(num(x.amt)), date:x.date||''}); });
      if(w.offAuto!=='0' && diffOK && R.oSick>0 && !rows.some(function(x){ return /傷病/.test(x.src||''); })) E.offsets.push({label:'職災保險傷病給付（試算值，自動帶入）', amt:R.oSick, auto:true});
      E.offTotal=E.offsets.reduce(function(a,x){ return a+x.amt; },0);
      E.net=Math.max(0,E.total-E.offTotal); E.excess=Math.max(0,E.offTotal-E.total);
    }
    // ================= C. 民事賠償（侵權行為，比照車禍）=================
    var C=R.civ, cv=w.civ||{}, ci=C.items;
    if(death){ add(ci,'cMed','醫療費用', num(cv.med)); add(ci,'cFun','殯葬費', num(cv.funeral)); add(ci,'cSup','扶養費', num(cv.support), cv.supNote||''); add(ci,'cFam','遺屬精神慰撫金', num(cv.famSol)); add(ci,'cOth','其他費用', num(cv.other), cv.otherNote||''); }
    else {
      add(ci,'cMed','醫療費用', num(cv.med)); add(ci,'cSupl','醫療用品、耗材', num(cv.supplies)); add(ci,'cTraf','交通費用', num(cv.traffic)); add(ci,'cCare','看護費', num(cv.care), cv.careNote||'');
      add(ci,'cWage','不能工作損失', num(cv.lostWage), cv.lostNote||'');
      var ratio=0, rs='';
      if(cv.lwcMethod==='pct'){ ratio=num(cv.lwcPct)/100; rs='減損 '+num(cv.lwcPct)+'%'+(cv.lwcBasis?'（'+cv.lwcBasis+'）':''); }
      else if(cv.lwcMethod==='level'){ var lv=parseInt(cv.lwcLevel)||disLv; if(lv){ ratio=LABDAY[lv]/1200; rs='勞保第 '+lv+' 等級 '+LABDAY[lv]+' 日 ÷ 1,200 日＝'+(ratio*100).toFixed(2)+'%'; } }
      var mon=num(cv.lwcMonthly)||num(w.avgWage), yr=num(cv.lwcYears);
      if(!(yr>0) && w.birth){ var from=cv.lwcFrom||w.accDate, endA=num(cv.lwcEnd)||65; var b=pdate(w.birth); if(b && from){ var endD=iso(new Date(b.getFullYear()+endA,b.getMonth(),b.getDate())); yr=yearsBetween(from,endD); C.lwcEndDate=endD; } }
      if(ratio>0 && mon>0 && yr>0){ var hf=Hf(yr,cv.hoff), yearly=Math.round(mon*12*ratio), full=Math.round(yearly*hf), ask=num(cv.lwcAsk);
        add(ci,'cLwc','勞動能力減損', ask>0&&ask<full?ask:full, fmt(mon)+' × 12 × '+(ratio*100).toFixed(2)+'%＝每年 '+fmt(yearly)+' 元 × 霍夫曼 '+hf.toFixed(8)+'（'+(Math.round(yr*10000)/10000)+' 年）＝'+fmt(full)+' 元'+(ask>0&&ask<full?'；請求 '+fmt(ask)+' 元（不逾聲明）':'')+'；'+rs);
        C.lwcInfo={yearly:yearly, h:hf, years:yr, full:full}; }
      add(ci,'cSol','精神慰撫金', num(cv.solatium)); add(ci,'cOth','其他費用', num(cv.other), cv.otherNote||''); }
    if(w.kind!=='gen' && w.occType==='commute' && cv.empTort!=='1'){ ci.length=0; C.na='通勤事故原則上只有勞基法補償，沒有對雇主的民法侵權賠償（例外情形可在「民事賠償」打開）。'; }
    C.gross=ci.reduce(function(a,x){ return a+x.amt; },0);
    var fp=Math.min(100,Math.max(0,num(cv.fault))); C.fault=fp; C.afterFault=Math.round(C.gross*(1-fp/100));
    if(E.excess>0 && cv.art60!=='0') C.ded.push({label:'勞基法第 60 條：雇主補償溢抵部分', amt:E.excess});
    (cv.dedRows||[]).forEach(function(x){ if(num(x.amt)>0) C.ded.push({label:x.label||'其他應扣除金額', amt:Math.round(num(x.amt))}); });
    C.dedTotal=C.ded.reduce(function(a,x){ return a+x.amt; },0); C.net=Math.max(0,C.afterFault-C.dedTotal);
    // ================= 總表 =================
    R.sum={ins:ins.total, ann:ins.ann, emp:E.net||0, civ:C.net, claim:(E.net||0)+C.net};
    return R; }

  // 勞保年金：A／B 兩個請領年齡的累計比較（與「勞保老年年金試算表」同規則；法定年齡依出生年）
  function oldCompare(w, ageA, ageB, toAge){ var W=num(w.gWage60)||num(w.gWage6), Y=yrs(w), L=legalAge(w.birth), extra=num(w.moreYears);
    var A=oldAnnuity(W, Y+(ageA>L?0:0), ageA, L), B=oldAnnuity(W, Y+Math.max(0,Math.min(extra, ageB-ageA)), ageB, L), T=toAge||85;
    var cum=function(o,a,t){ return t<=a?0:Math.round(o.monthly*12*(t-a)); }, cross= B.monthly>A.monthly ? (B.monthly*ageB - A.monthly*ageA)/(B.monthly-A.monthly) : null;
    var rows=[]; for(var t=Math.min(ageA,ageB)+5; t<=T; t+=5) rows.push({age:t, a:cum(A,ageA,t), b:cum(B,ageB,t)});
    return {legal:L, A:Object.assign({age:ageA},A), B:Object.assign({age:ageB},B), cross:cross, rows:rows, to:T}; }
  // 失能先領或等老年（勞保普通事故）：三個方案的累計比較（推論性質的試算）
  function disVsOld(w, toAge){ var W6=num(w.gWage6), W60=num(w.gWage60)||W6, Y=yrs(w), L=legalAge(w.birth), lv=parseInt(w.disLevel)||0, T=toAge||85, now=w.birth&&w.disDate? ageAt(w.birth,w.disDate) : (num(w.nowAge)||0);
    if(!lv || !(W6>0) || !(now>0)) return null;
    var lump=Math.round(day(W6)*LABDAY[lv]), noWork=w.gNoWork==='1', more= noWork?0:num(w.moreYears);
    var old=oldAnnuity(W60, Y+more, Math.max(L, now), L), oldOnly=oldAnnuity(W60, Y+more, Math.max(L,now), L);
    var dAnn= noWork? Math.max(4000, Math.round(W60*Y*0.0155))*(1+addPct(num(w.depN),0.25,0.5)) : 0;
    var at=function(t){ var s1= lump + (Y+more>=15 && t>Math.max(L,now)? old.monthly*12*(t-Math.max(L,now)) : 0);
      var s2= noWork? Math.round(dAnn*12*Math.max(0,t-now)) : null;
      var s3= Y+more>=15 && t>Math.max(L,now)? oldOnly.monthly*12*(t-Math.max(L,now)) : 0; return {age:t, s1:Math.round(s1), s2:s2, s3:Math.round(s3)}; };
    var rows=[]; for(var t=Math.ceil(now/5)*5; t<=T; t+=5) if(t>now) rows.push(at(t));
    return {now:now, legal:L, lump:lump, oldMonthly:old.monthly, disAnn:Math.round(dAnn), rows:rows, noWork:noWork, more:more}; }

  // 期限：保險給付 5 年、勞基法補償 2 年、民法 2 年／10 年
  function deadlines(w){ var D=[], a=w.accDate, dd=w.deathDate, dis=w.disDate, know=w.knowDate||a;
    var put=function(k,l,base,y,basis,law){ if(!base) return; D.push({key:k, label:l, base:base, due:addY(base,y,-1), basis:basis, law:law}); };
    if(w.kind!=='gen'){ put('iSick','職災保險傷病給付（每一日分別起算）', a, 5, '事故日（最早的一日）', '災保法第 37 條：自得請領之日起 5 年');
      put('iDis','職災保險失能給付', dis, 5, '診斷永久失能日', '災保法第 37 條'); put('iDeath','職災保險死亡給付', dd, 5, '死亡日', '災保法第 37 條');
      if(w.laborStd!=='0'){ put('eComp','勞基法職災補償（醫療、工資）', a, 2, '得受領之日（以事故日估算，最早）', '勞基法第 61 條第 1 項：2 年'); put('eDis','勞基法失能補償', dis, 2, '診斷永久失能日', '勞基法第 61 條'); put('eDeath','勞基法死亡補償', dd, 2, '死亡日', '勞基法第 61 條'); } }
    else { put('gDis','勞保失能給付', dis, 5, '診斷永久失能日', '勞工保險條例第 30 條：5 年'); put('gDeath','勞保死亡給付', dd, 5, '死亡日', '勞工保險條例第 30 條'); }
    put('civ2','民法侵權：知有損害及賠償義務人起 2 年', know, 2, '知悉日（未填以事故日估算）', '民法第 197 條第 1 項'); put('civ10','民法侵權：自侵權行為時起 10 年', a, 10, '事故日', '民法第 197 條第 1 項');
    return D; }

  root.WK={version:'1.00', LABDAY:LABDAY, OCCDAY:OCCDAY, num:num, fmt:fmt, day:day, H:H, Hf:Hf, legalAge:legalAge, oldAnnuity:oldAnnuity, ageAt:ageAt, yearsBetween:yearsBetween, addY:addY, addD:addD,
    compute:compute, VIOL:VIOL, violated:violated, oldCompare:oldCompare, disVsOld:disVsOld, deadlines:deadlines};
})(typeof window!=='undefined'?window:globalThis);
