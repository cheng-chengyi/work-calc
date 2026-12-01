// 關節失能判定共用模組 joint-rules.js（115.12.01）
// 規則與 PWA「關節失能分析模型」（https://cheng-chengyi.github.io/joint-disability/）、
// skill「joint-disability-analyzer」（references/joint-rules.md、grade-combination.md）同源；三處要一起改。
// 用途：車禍賠償計算系統（各版本，勞動能力減損用）、勞保職災計算系統（職保／勞保失能給付、勞基法失能補償）。
// 本模組只做判定，不碰畫面；概略推估，正式等級以勞保局、保險公司或法院核定為準。
(function(root){
  // 健全角度：c＝商業／強制險（意外險失能給付標準），l＝勞保（＝職保、農保）代表值
  var STD={肩:{c:240,l:228},肘:{c:145,l:147},腕:{c:150,l:125},髖:{c:135,l:160},膝:{c:140,l:140},踝:{c:65,l:85}};
  var STDLR={肩:'225～230',肘:'145～150',腕:'120～130',髖:'155～165',膝:'135～145',踝:'80～90'};
  var J=['肩','肘','腕','髖','膝','踝'], LIMB={肩:'U',肘:'U',腕:'U',髖:'D',膝:'D',踝:'D'};
  var FG2={拇指:{a:{lbl:'指節間關節',std:105},b:{lbl:'掌指關節',std:70}},
           食指:{a:{lbl:'近位指節間關節',std:107},b:{lbl:'中手指節關節',std:100}},
           中指:{a:{lbl:'近位指節間關節',std:115},b:{lbl:'中手指節關節',std:100}},
           無名指:{a:{lbl:'近位指節間關節',std:120},b:{lbl:'中手指節關節',std:105}},
           小指:{a:{lbl:'近位指節間關節',std:102},b:{lbl:'中手指節關節',std:105}}};
  var FN=['拇指','食指','中指','無名指','小指'];
  var FT={第一趾:105,第二趾:40,第三趾:40,第四趾:40,第五趾:40}, TOE=['第一趾','第二趾','第三趾','第四趾','第五趾'];
  var LIMB1={
   U:{'喪失機能':{1:{lvl:9,item:'11-28'},2:{lvl:7,item:'11-27'},3:{lvl:6,item:'11-26'}},
      '顯著運動失能':{1:{lvl:11,item:'11-34'},2:{lvl:8,item:'11-33'},3:{lvl:7,item:'11-32'}},
      '運動失能':{1:{lvl:13,item:'11-40'},2:{lvl:11,item:'11-39'},3:{lvl:9,item:'11-38'}}},
   D:{'喪失機能':{1:{lvl:9,item:'12-23'},2:{lvl:7,item:'12-22'},3:{lvl:6,item:'12-21'}},
      '顯著運動失能':{1:{lvl:11,item:'12-29'},2:{lvl:8,item:'12-28'},3:{lvl:7,item:'12-27'}},
      '運動失能':{1:{lvl:13,item:'12-35'},2:{lvl:11,item:'12-34'},3:{lvl:9,item:'12-33'}}}};
  var LIMB2={
   U:{'喪失機能':{1:{lvl:6,item:'11-25'},2:{lvl:3,item:'11-24'},3:{lvl:2,item:'11-23'}},
      '顯著運動失能':{1:{lvl:7,item:'11-31'},2:{lvl:5,item:'11-30'},3:{lvl:4,item:'11-29'}},
      '運動失能':{1:{lvl:11,item:'11-37'},2:{lvl:9,item:'11-36'},3:{lvl:6,item:'11-35'}}},
   D:{'喪失機能':{1:{lvl:6,item:'12-20'},2:{lvl:3,item:'12-19'},3:{lvl:2,item:'12-18'}},
      '顯著運動失能':{1:{lvl:7,item:'12-26'},2:{lvl:5,item:'12-25'},3:{lvl:4,item:'12-24'}},
      '運動失能':{1:{lvl:11,item:'12-32'},2:{lvl:9,item:'12-31'},3:{lvl:6,item:'12-30'}}}};
  // 公版傷害險（意外險失能給付標準，附註 9-5）：一肢 BIZ1、兩肢 BIZ2；null＝該情形無對應給付項次
  var BIZ1={
   U:{'喪失機能':{1:{lvl:8,pct:30,item:'8-3-6'},2:{lvl:7,pct:40,item:'8-3-5'},3:{lvl:6,pct:50,item:'8-3-4'}},
      '顯著運動失能':{1:null,2:{lvl:8,pct:30,item:'8-3-11'},3:{lvl:7,pct:40,item:'8-3-10'}},
      '運動失能':{1:null,2:null,3:{lvl:9,pct:20,item:'8-3-13'}}},
   D:{'喪失機能':{1:{lvl:8,pct:30,item:'9-4-6'},2:{lvl:7,pct:40,item:'9-4-5'},3:{lvl:6,pct:50,item:'9-4-4'}},
      '顯著運動失能':{1:null,2:{lvl:8,pct:30,item:'9-4-11'},3:{lvl:7,pct:40,item:'9-4-10'}},
      '運動失能':{1:null,2:null,3:{lvl:9,pct:20,item:'9-4-13'}}}};
  var BIZ2={
   U:{'喪失機能':{1:{lvl:6,pct:50,item:'8-3-3'},2:null,3:null},
      '顯著運動失能':{1:{lvl:7,pct:40,item:'8-3-9'},2:{lvl:5,pct:60,item:'8-3-8'},3:{lvl:4,pct:70,item:'8-3-7'}},
      '運動失能':{1:null,2:null,3:{lvl:6,pct:50,item:'8-3-12'}}},
   D:{'喪失機能':{1:{lvl:6,pct:50,item:'9-4-3'},2:{lvl:3,pct:80,item:'9-4-2'},3:{lvl:2,pct:90,item:'9-4-1'}},
      '顯著運動失能':{1:{lvl:7,pct:40,item:'9-4-9'},2:{lvl:5,pct:60,item:'9-4-8'},3:{lvl:4,pct:70,item:'9-4-7'}},
      '運動失能':{1:null,2:null,3:{lvl:6,pct:50,item:'9-4-12'}}}};
  var CMP_NEW={1:300,2:250,3:210,4:185,5:160,6:135,7:110,8:90,9:70,10:55,11:40,12:25,13:15,14:10,15:8};   // 強制險新制（萬元；事故日 115.07.01 起）
  var CMP_OLD={1:200,2:167,3:140,4:123,5:107,6:90,7:73,8:60,9:47,10:37,11:27,12:17,13:11,14:6,15:5};        // 強制險舊制（萬元；事故日 115.06.30 以前）
  function cmpTable(acc){ return acc && acc<'2026-07-01' ? {t:CMP_OLD, old:true} : {t:CMP_NEW, old:false}; }
  function bizHandFn(set){ var hT=set.indexOf('拇指')>=0, hI=set.indexOf('食指')>=0, k=set.length;
    if(k>=5) return {lvl:8,pct:30,item:'8-4-3'};
    if(hT&&hI){ if(k===4) return {lvl:8,pct:30,item:'8-4-4'}; if(k===3) return {lvl:9,pct:20,item:'8-4-6'}; if(k===2) return {lvl:11,pct:5,item:'8-4-5'}; }
    if((hT||hI)&&k>=3) return {lvl:10,pct:10,item:'8-4-7'}; return null; }
  function bizFootFn(set){ return set.length>=5? {lvl:9,pct:20,item:'9-5-2'} : null; }
  var STDC_DIR={肩:'前舉 180°＋後舉 60°',肘:'屈曲 145°＋伸展 0°',腕:'掌屈 80°＋背屈 70°',髖:'屈曲 125°＋伸展 10°',膝:'屈曲 140°＋伸展 0°',踝:'蹠屈 45°＋背屈 20°'};
  var CW={1:'一',2:'二',3:'三'};
  var LABDAY={1:1200,2:1000,3:840,4:740,5:640,6:540,7:440,8:360,9:280,10:220,11:160,12:100,13:60,14:40,15:30};   // 勞保普通事故
  var OCCDAY={1:1800,2:1500,3:1260,4:1110,5:960,6:810,7:660,8:540,9:420,10:330,11:240,12:150,13:90,14:60,15:45}; // 職災保險（災保法）

  // r＝患側角度 ÷ 健全角度
  function grade(r){ if(r==null||isNaN(r)) return null; if(r<=0.10) return '喪失機能'; if(r<=0.5) return '顯著運動失能'; if(r<=2/3) return '運動失能'; return ''; }
  function n(v){ if(v===''||v==null) return null; var x=parseFloat(String(v).replace(/[,，]/g,'')); return isNaN(x)?null:x; }
  function aggLimb(sevMap){ var units=[];
    [['U','上肢'],['D','下肢']].forEach(function(rg){ var region=rg[0], zh=rg[1], Lm=sevMap[region+'_L']||{}, Rm=sevMap[region+'_R']||{}, sevs={};
      Object.keys(Lm).forEach(function(s){ sevs[s]=1; }); Object.keys(Rm).forEach(function(s){ sevs[s]=1; });
      Object.keys(sevs).forEach(function(sev){ var nL=Lm[sev]||0, nR=Rm[sev]||0, m=Math.min(nL,nR);
        if(m>0) units.push({region:region,zh:zh,kind:'pair',sev:sev,cnt:m});
        if(nL>m) units.push({region:region,zh:zh,kind:'L',sev:sev,cnt:nL-m});
        if(nR>m) units.push({region:region,zh:zh,kind:'R',sev:sev,cnt:nR-m}); }); });
    return units; }
  function limbLabel(u){ if(u.kind==='pair') return '兩'+u.zh+(u.cnt===3?'三大關節均':'各'+CW[u.cnt]+'大關節')+u.sev;
    return (u.kind==='L'?'左':'右')+u.zh+(u.cnt===3?'三大關節均':CW[u.cnt]+'大關節')+u.sev; }
  function handFn(set){ var hT=set.indexOf('拇指')>=0, hI=set.indexOf('食指')>=0, k=set.length;
    if(k>=5) return {lvl:8,item:'11-47'};
    if(hT&&hI){ if(k===4) return {lvl:8,item:'11-52'}; if(k===3) return {lvl:9,item:'11-53'}; if(k===2) return {lvl:9,item:'11-54'}; }
    if(hT||hI){ if(k>=3) return {lvl:9,item:'11-55'}; if(k===2) return hT?{lvl:10,item:'11-56'}:{lvl:11,item:'11-57'}; return hT?{lvl:11,item:'11-48'}:{lvl:12,item:'11-49'}; }
    if(k>=3) return {lvl:11,item:'11-58'}; if(k===2) return {lvl:12,item:'11-59'};
    return set[0]==='小指'?{lvl:15,item:'11-51'}:{lvl:13,item:'11-50'}; }
  function footFn(set){ var h1=set.indexOf('第一趾')>=0, k=set.length;
    if(k>=5) return {lvl:10,item:'12-41'}; if(h1&&k>=2) return {lvl:11,item:'12-44'}; if(!h1&&k>=4) return {lvl:12,item:'12-42'};
    if(k===1&&h1) return {lvl:12,item:'12-42'}; if(set.indexOf('第二趾')>=0) return {lvl:14,item:'12-43'}; return null; }
  function sevMapOf(jo, key){ var sev={}, per=[]; J.forEach(function(j){ var o=jo[j]||{}; ['L','R'].forEach(function(s){ var v=n(o[s]); if(v==null) return; var g=grade(v/STD[j][key]);
      per.push({part:j+'關節', side:s, deg:v, std:STD[j][key], ratio:v/STD[j][key], sev:g||'不構成失能'}); if(g){ var k=LIMB[j]+'_'+s; sev[k]=sev[k]||{}; sev[k][g]=(sev[k][g]||0)+1; } }); }); return {sev:sev, per:per}; }
  function digitSets(inp){ var fi=inp.fingers||{}, to=inp.toes||{}, f={L:[],R:[]}, t={L:[],R:[]};
    FN.forEach(function(x){ var o=fi[x]||{}; ['L','R'].forEach(function(s){ var y=o[s]||{}, loss=false; ['a','b'].forEach(function(k){ var v=n(y[k]); if(v!=null && v/FG2[x][k].std<=0.5) loss=true; }); if(loss) f[s].push(x); }); });
    TOE.forEach(function(x){ var o=to[x]||{}; ['L','R'].forEach(function(s){ var v=n(o[s]); if(v!=null && v/FT[x]<=0.5) t[s].push(x); }); }); return {f:f, t:t}; }
  // 強制險判定（與「關節失能分析模型」同源）：健全角度用意外險標準（c 值），項次表與勞保同表；合併升等同勞保（強制險給付標準第 4 條），升等後金額與各項合計取低
  function evaluateCmp(inp, acc, digits){ inp=inp||{}; var M=sevMapOf(inp.joints||{},'c'), items=[];
    aggLimb(M.sev).forEach(function(u){ var t=(u.kind==='pair'?LIMB2:LIMB1)[u.region][u.sev], it=t?t[u.cnt]:null; if(it) items.push({label:limbLabel(u), lvl:it.lvl, item:it.item}); });
    if(digits){ var D=digitSets(inp), eq=function(a,b){ return a.length===b.length && a.every(function(x){ return b.indexOf(x)>=0; }); };
      if(D.f.L.length===5 && D.f.R.length===5) items.push({label:'雙手十指喪失機能', lvl:5, item:'11-45'});
      else if(eq(D.f.L,['拇指']) && eq(D.f.R,['拇指'])) items.push({label:'雙手拇指喪失機能', lvl:8, item:'11-46'});
      else [['L','左'],['R','右']].forEach(function(p){ var st=D.f[p[0]]; if(st.length){ var it=handFn(st); items.push({label:p[1]+'手'+st.join('、')+'喪失機能', lvl:it.lvl, item:it.item}); } });
      if(D.t.L.length===5 && D.t.R.length===5) items.push({label:'雙足十趾喪失機能', lvl:8, item:'12-40'});
      else [['L','左'],['R','右']].forEach(function(p){ var st=D.t[p[0]]; if(st.length){ var it=footFn(st); if(it) items.push({label:p[1]+'足'+st.join('、')+'喪失機能', lvl:it.lvl, item:it.item}); } }); }
    var T=cmpTable(acc), lv=items.map(function(x){ return x.lvl; }), mu=mergeUp(lv), amt=0, sum=lv.reduce(function(a,l){ return a+T.t[l]; },0);
    if(mu) amt= mu.up>0 ? Math.min(T.t[mu.lvl], sum) : T.t[mu.hi];
    return {per:M.per, items:items, merge:mu, wan:amt, sum:sum, capped:!!(mu&&mu.up>0&&T.t[mu.lvl]>sum), old:T.old}; }
  // 公版傷害險判定（只看肩肘腕髖膝踝）：同一肢（同一給付組）取比例最高者，不同部位相加，上限 100%；沒有合併升等
  function evaluateBiz(inp, digits){ inp=inp||{}; var jo=inp.joints||{}, per=[], sev={}, items=[];
    J.forEach(function(j){ var o=jo[j]||{}; ['L','R'].forEach(function(s){ var v=n(o[s]); if(v==null) return; var g=grade(v/STD[j].c);
      per.push({part:j+'關節', side:s, deg:v, std:STD[j].c, ratio:v/STD[j].c, sev:g||'不構成失能'}); if(g){ var key=LIMB[j]+'_'+s; sev[key]=sev[key]||{}; sev[key][g]=(sev[key][g]||0)+1; } }); });
    aggLimb(sev).forEach(function(u){ var t=(u.kind==='pair'?BIZ2:BIZ1)[u.region][u.sev], it=t?t[u.cnt]:null; items.push({label:limbLabel(u), group:(u.kind==='pair'?'雙':u.kind==='L'?'左':'右')+u.zh, lvl:it?it.lvl:0, pct:it?it.pct:0, item:it?it.item:''}); });
    if(digits){ var D=digitSets(inp), eq=function(a,b){ return a.length===b.length && a.every(function(x){ return b.indexOf(x)>=0; }); };
      if(D.f.L.length===5 && D.f.R.length===5) items.push({label:'雙手十指喪失機能', group:'雙手', lvl:5, pct:60, item:'8-4-1'});
      else if(eq(D.f.L,['拇指']) && eq(D.f.R,['拇指'])) items.push({label:'雙手拇指喪失機能', group:'雙手', lvl:8, pct:30, item:'8-4-2'});
      else [['L','左'],['R','右']].forEach(function(p){ var st=D.f[p[0]]; if(st.length){ var it=bizHandFn(st); items.push({label:p[1]+'手'+st.join('、')+'喪失機能', group:p[0]+'手', lvl:it?it.lvl:0, pct:it?it.pct:0, item:it?it.item:''}); } });
      if(D.t.L.length===5 && D.t.R.length===5) items.push({label:'雙足十趾喪失機能', group:'雙足', lvl:7, pct:40, item:'9-5-1'});
      else [['L','左'],['R','右']].forEach(function(p){ var st=D.t[p[0]]; if(st.length){ var it=bizFootFn(st); if(it) items.push({label:p[1]+'足'+st.join('、')+'喪失機能', group:p[0]+'足', lvl:it.lvl, pct:it.pct, item:it.item}); } }); }
    var g={}; items.forEach(function(x){ if(x.pct>0 && (!g[x.group] || x.pct>g[x.group].pct)) g[x.group]=x; });
    var total=Math.min(100, Object.keys(g).reduce(function(a,k){ return a+g[k].pct; },0));
    return {per:per, items:items, used:Object.keys(g).map(function(k){ return g[k]; }), pct:total}; }
  // 合併升等（勞保失能給付標準第 6 條＝強制險給付標準第 4 條）：看「同一區間內是否湊滿二項」
  function mergeUp(lv){ lv=(lv||[]).filter(function(x){ return x>=1&&x<=15; }); if(!lv.length) return null; var hi=Math.min.apply(null,lv);
    if(lv.length<2) return {lvl:hi,up:0,hi:hi,clause:''};
    var c=function(t){ return lv.filter(function(x){ return x<=t; }).length; }, up=c(5)>=2?3:c(8)>=2?2:c(14)>=2?1:0;
    return {lvl:Math.max(1,hi-up), up:up, hi:hi, clause: up===3?'第五款（第五至第一等級有二項以上，升三級）':up===2?'第四款（第八至第一等級有二項以上，升二級）':up===1?'第三款（第十四至第一等級有二項以上，升一級）':'各區間都不滿二項，不升等'}; }
  // 給付日數：未升等按最高單項；有升等取「升等後日數」與「各項日數合計」孰低（合計額上限）
  function mergeDays(lv, table){ var mu=mergeUp(lv); if(!mu) return null; var T=table||LABDAY, sum=lv.reduce(function(a,l){ return a+(T[l]||0); },0);
    var d= mu.up>0 ? Math.min(T[mu.lvl], sum) : T[mu.hi]; return {lvl:mu.lvl, up:mu.up, hi:mu.hi, clause:mu.clause, days:d, capped: mu.up>0 && T[mu.lvl]>sum, sum:sum}; }

  // 輸入：{joints:{肩:{L:度,R:度},…}, fingers:{拇指:{L:{a,b},R:{a,b}},…}, toes:{第一趾:{L,R},…}}
  // 輸出：勞保（＝職保）角度的判定：每一關節程度、失能項目清單、合併結果
  function evaluate(inp){ inp=inp||{}; var jo=inp.joints||{}, fi=inp.fingers||{}, to=inp.toes||{}, per=[], items=[], sev={};
    J.forEach(function(j){ var o=jo[j]||{}; ['L','R'].forEach(function(s){ var v=n(o[s]); if(v==null) return; var g=grade(v/STD[j].l);
      per.push({part:j+'關節', side:s, deg:v, std:STD[j].l, ratio:v/STD[j].l, sev:g||'不構成失能'});
      if(g){ var key=LIMB[j]+'_'+s; sev[key]=sev[key]||{}; sev[key][g]=(sev[key][g]||0)+1; } }); });
    aggLimb(sev).forEach(function(u){ var t=(u.kind==='pair'?LIMB2:LIMB1)[u.region][u.sev], it=t?t[u.cnt]:null; if(it) items.push({label:limbLabel(u), lvl:it.lvl, item:it.item}); });
    var fset={L:[],R:[]};
    FN.forEach(function(f){ var o=fi[f]||{}; ['L','R'].forEach(function(s){ var x=o[s]||{}, any=false, loss=false;
      ['a','b'].forEach(function(k){ var v=n(x[k]); if(v==null) return; any=true; if(v/FG2[f][k].std<=0.5) loss=true; });
      if(any) per.push({part:f, side:s, sev:loss?'喪失機能':'不構成失能'}); if(loss) fset[s].push(f); }); });
    var eq=function(a,b){ return a.length===b.length && a.every(function(x){ return b.indexOf(x)>=0; }); };
    if(fset.L.length===5 && fset.R.length===5) items.push({label:'雙手十指喪失機能', lvl:5, item:'11-45'});
    else if(eq(fset.L,['拇指']) && eq(fset.R,['拇指'])) items.push({label:'雙手拇指喪失機能', lvl:8, item:'11-46'});
    else [['L','左'],['R','右']].forEach(function(p){ var set=fset[p[0]]; if(!set.length) return; var it=handFn(set); items.push({label:p[1]+'手'+set.join('、')+'喪失機能', lvl:it.lvl, item:it.item}); });
    var tset={L:[],R:[]};
    TOE.forEach(function(t){ var o=to[t]||{}; ['L','R'].forEach(function(s){ var v=n(o[s]); if(v==null) return; var loss=v/FT[t]<=0.5; per.push({part:t, side:s, deg:v, std:FT[t], sev:loss?'喪失機能':'不構成失能'}); if(loss) tset[s].push(t); }); });
    if(tset.L.length===5 && tset.R.length===5) items.push({label:'雙足十趾喪失機能', lvl:8, item:'12-40'});
    else [['L','左'],['R','右']].forEach(function(p){ var set=tset[p[0]]; if(!set.length) return; var it=footFn(set); if(it) items.push({label:p[1]+'足'+set.join('、')+'喪失機能', lvl:it.lvl, item:it.item}); else items.push({label:p[1]+'足'+set.join('、')+'喪失機能（無單趾項次，不給付）', lvl:0, item:''}); });
    var lv=items.filter(function(x){ return x.lvl>0; }).map(function(x){ return x.lvl; });
    return {per:per, items:items, merge: lv.length? mergeDays(lv, LABDAY) : null}; }

  // ---- 畫面輔助（車禍版、職災版共用；只產生 HTML，事件由各系統綁定：輸入框 data-jt、帶入鈕 data-jtuse）----
  function esc(s){ return String(s==null?'':s).replace(/[&<>"']/g,function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
  function formHtml(J, std){ J=J||{joints:{},fingers:{},toes:{}}; var BZ=std==='biz', JR=root.JointRules, v=function(a){ var x=J; a.forEach(function(k){ x=x&&x[k]; }); return x==null?'':x; };
    var inp=function(a,w){ return '<input inputmode="decimal" data-jt="'+a.join('.')+'" value="'+esc(v(a))+'" style="width:'+(w||64)+'px" aria-label="'+a.join(' ')+'">'; };
    var h='<div class="jtWrap"><p class="muted" style="margin:0 0 6px">填<b>患側主動活動角度</b>（度）。'+(BZ?'判定用<b>公版傷害險</b>健全角度（意外險失能給付標準，附註 9-5），只判定肩、肘、腕、髖、膝、踝。':'判定用勞保（＝職保）健全角度，規則與「關節失能分析模型」同源。')+'</p>';
    h+='<table class="wkt jt"><thead><tr><th>關節</th><th>左</th><th>右</th><th>'+(BZ?'傷害險正常活動角度':'勞保健全角度')+'</th></tr></thead><tbody>'+JR.JOINTS.map(function(j){ return '<tr><td>'+j+'關節</td><td>'+inp(['joints',j,'L'])+'</td><td>'+inp(['joints',j,'R'])+'</td><td class="muted">'+(BZ? STD[j].c+'°<div style="font-size:.85em">'+STDC_DIR[j]+'</div>' : JR.STDLR[j]+'°')+'</td></tr>'; }).join('')+'</tbody></table>';
    if(BZ) return h+'<div class="jtOut" aria-live="polite"></div></div>';
    h+='<details style="margin-top:6px"><summary>手指（每指兩個關節，任一喪失 ½ 以上＝該指喪失機能）</summary><table class="wkt jt"><thead><tr><th>手指</th><th>左（IP／PIP、MCP）</th><th>右（IP／PIP、MCP）</th></tr></thead><tbody>'+JR.FINGERS.map(function(f){ return '<tr><td>'+f+'</td><td>'+inp(['fingers',f,'L','a'],52)+' '+inp(['fingers',f,'L','b'],52)+'</td><td>'+inp(['fingers',f,'R','a'],52)+' '+inp(['fingers',f,'R','b'],52)+'</td></tr>'; }).join('')+'</tbody></table></details>';
    h+='<details style="margin-top:6px"><summary>足趾（趾關節，任一喪失 ½ 以上＝該趾喪失機能）</summary><table class="wkt jt"><thead><tr><th>足趾</th><th>左</th><th>右</th></tr></thead><tbody>'+JR.TOES.map(function(t){ return '<tr><td>'+t+'</td><td>'+inp(['toes',t,'L'])+'</td><td>'+inp(['toes',t,'R'])+'</td></tr>'; }).join('')+'</tbody></table></details>';
    h+='<div class="field" style="margin-top:8px"><label>其他（非關節）失能項目等級，用逗號分隔（合併升等用）</label><input data-jt="other" value="'+esc(J.other||'')+'" placeholder="例：9,7"></div><div class="jtOut" aria-live="polite"></div></div>';
    return h; }
  function evalAll(J){ var JR=root.JointRules, r=JR.evaluate(J||{}), other=String((J&&J.other)||'').split(/[,，、\s]+/).map(function(x){ return parseInt(x,10); }).filter(function(x){ return x>=1&&x<=15; });
    var lv=r.items.filter(function(x){ return x.lvl>0; }).map(function(x){ return x.lvl; }).concat(other); r.all=lv.length? JR.mergeDays(lv, JR.LABDAY) : null; r.other=other; return r; }
  function resultHtml(r, unit){ var JR=root.JointRules; if(!r.per.length && !r.other.length) return '<p class="muted" style="margin:6px 0 0">還沒有填角度。</p>';
    var h='<ul style="margin:6px 0;padding-left:20px">'+r.per.filter(function(p){ return p.sev!=='不構成失能'; }).map(function(p){ return '<li>'+esc((p.side==='L'?'左':'右')+p.part)+(p.deg!=null?' '+p.deg+'°／'+p.std+'°':'')+'：'+esc(p.sev)+'</li>'; }).join('')+'</ul>';
    h+= r.items.length? '<p style="margin:4px 0"><b>失能項目</b>：'+r.items.map(function(x){ return esc(x.label)+(x.lvl?'（第 '+x.lvl+' 等級，第 '+x.item+' 項）':''); }).join('；')+(r.other.length?'；其他 '+r.other.map(function(x){ return '第 '+x+' 等級'; }).join('、'):'')+'</p>' : (r.other.length?'<p style="margin:4px 0">其他：'+r.other.map(function(x){ return '第 '+x+' 等級'; }).join('、')+'</p>':'<p class="muted">各關節都不構成失能。</p>');
    if(r.all){ var m=r.all; h+='<p style="margin:4px 0" class="jtRes">結果：<b>第 '+m.lvl+' 等級</b>'+(m.up?'（最高第 '+m.hi+' 等級，'+esc(m.clause)+(m.capped?'；升等後日數高於各項合計，按合計 '+m.days+' 日':'')+'）':'')+'　勞保 '+(m.capped?m.days:JR.LABDAY[m.lvl])+' 日／職保 '+JR.OCCDAY[m.lvl]+' 日 <button type="button" class="btn sec" data-jtuse="'+m.lvl+'" style="min-height:32px;padding:2px 12px;margin-left:6px">帶入第 '+m.lvl+' 等級'+(unit||'')+'</button></p>'; }
    return h+'<p class="hint">三大關節須治療滿 1 年（手術後 1 年）症狀固定才能認定；截肢等缺損於當下即固定。本判定為概略推估，正式等級以勞保局核定為準。</p>'; }

  // ---- 從診斷書讀取角度（115.12.01）：甲＝貼上文字在本機比對；乙＝VIP 用 AI 讀檔（回傳同樣的 items）----
  // 只抓「同一關節、同一側、主動」的各方向角度再加總；方向不齊、左右或主被動不明、同方向有兩個值，都不預填，列為需人工判斷。
  // 加總方式（讀取規則，非給付標準原文）：肩、髖＝屈曲＋伸展；肘、膝＝屈曲（伸展寫負值、即伸不直時扣除）；腕＝背屈＋掌屈；踝＝背屈＋蹠屈。外展、內收、旋轉不計入。
  var MOT=[['掌屈',/掌屈|palmar\s*flex(?:ion)?|volar\s*flex(?:ion)?/i],['蹠屈',/蹠屈|plantar\s*flex(?:ion)?|plantarflex(?:ion)?/i],['背屈',/背屈|dorsi\s*flex(?:ion)?|dorsiflex(?:ion)?/i],
    ['屈曲',/屈曲|彎曲|前舉|flexion|\bflex\b/i],['伸展',/伸展|伸直|後舉|extension|\bext\b/i],['外展',/外展|abduction/i],['內收',/內收|adduction/i],['旋轉',/外旋|內旋|旋前|旋後|rotation|pronation|supination/i]];
  var JNT=[['肩',/肩|shoulder/i],['肘',/肘|elbow/i],['腕',/腕|wrist/i],['髖',/髖|hip\b/i],['膝',/膝|knee/i],['踝',/踝|ankle/i]];
  function norm(t){ return String(t||'').replace(/[０-９]/g,function(c){ return String.fromCharCode(c.charCodeAt(0)-0xFEE0); }).replace(/[－—–～~]/g,'-').replace(/(\d)\s*(?:至|到)\s*(\d)/g,'$1-$2').replace(/[º˚]/g,'°'); }
  function sideOf(t){ var L=/左|left|\(L\)|\bLt\b|\bL\b/i.test(t), R=/右|right|\(R\)|\bRt\b|\bR\b/i.test(t), B=/雙側|兩側|雙|both|bilateral/i.test(t); return B||(L&&R)?'B':L?'L':R?'R':''; }
  function actOf(t){ var P=/被動|passive|PROM/i.test(t), A=/主動|active|AROM/i.test(t); return A&&!P?'A':P&&!A?'P':A&&P?'AP':''; }
  function numAfter(t){ var m=/(-?\d+(?:\.\d+)?)\s*(?:°|度|deg(?:rees?)?)?\s*(?:-\s*(-?\d+(?:\.\d+)?)\s*(?:°|度|deg(?:rees?)?)?)?/i.exec(t); if(!m) return null;
    var a=parseFloat(m[1]), b=m[2]!=null?parseFloat(m[2]):null; return b!=null? {deg:Math.abs(b-a), range:true, raw:m[0].trim()} : {deg:a, range:false, raw:m[0].trim()}; }
  function extractRom(text){ var items=[], notes=[], T=norm(text);
    if(/指|趾|finger|toe|thumb|MCP|PIP|DIP/i.test(T)) notes.push('文字裡有手指或足趾的角度，請在下方「手指」「足趾」自行填寫。');
    T.split(/[。；;\n\r]+/).forEach(function(sen){ if(!sen.trim()) return; var cj='', cs='', ca='';
      sen.split(/[，,、]/).forEach(function(cl){ var t=cl.trim(); if(!t) return;
        JNT.forEach(function(j){ if(j[1].test(t)) cj=j[0]; }); var sd=sideOf(t); if(sd) cs=sd; var ac=actOf(t); if(ac) ca=ac;
        if(!cj) return; var hits=[];
        MOT.forEach(function(m){ var re=new RegExp(m[1].source,'ig'), x; while((x=re.exec(t))){ if(m[0]==='屈曲' && /掌|蹠|背/.test(t.charAt(x.index-1))) continue; hits.push({motion:m[0], at:x.index, end:x.index+x[0].length}); } });
        hits.sort(function(a,b){ return a.at-b.at; });
        hits=hits.filter(function(h,i){ return !hits.some(function(o,k){ return k!==i && o.at<=h.at && o.end>=h.end && (o.end-o.at)>(h.end-h.at); }); });
        if(!hits.length){ if(/\d\s*(?:°|度|-\s*\d)/.test(t)){ var n0=numAfter(t.replace(/^[^\d-]*/,'')); if(n0) items.push({joint:cj, side:cs, motion:'未註明', deg:n0.deg, range:n0.range, active:ca, src:sen.trim().slice(0,80)}); } return; }
        hits.forEach(function(hh,i){ var seg=t.slice(hh.end, i+1<hits.length? hits[i+1].at : t.length), n=numAfter(seg); if(!n) return;
          items.push({joint:cj, side:cs, motion:hh.motion, deg:n.deg, range:n.range, active:ca, src:sen.trim().slice(0,80)}); }); }); });
    return {items:items, notes:notes}; }
  var NEED={肩:[['屈曲'],['伸展']], 髖:[['屈曲'],['伸展']], 肘:[['屈曲']], 膝:[['屈曲']], 腕:[['背屈','伸展'],['掌屈','屈曲']], 踝:[['背屈'],['蹠屈']]};
  function aggregate(items){ var g={}, rows=[];
    (items||[]).forEach(function(x){ var j=x.joint; if(!NEED[j]) return; var sides= x.side==='B'?['L','R']: x.side==='L'||x.side==='R'?[x.side]:['?'];
      sides.forEach(function(sd){ var k=j+'_'+sd; (g[k]=g[k]||{joint:j, side:sd, list:[]}).list.push(x); }); });
    Object.keys(g).forEach(function(k){ var o=g[k], why='', parts=[], total=0, act=o.list.filter(function(x){ return x.active!=='P' && x.active!=='AP'; });
      var srcs=o.list.map(function(x){ return x.src; }).filter(function(v,i,a){ return a.indexOf(v)===i; });
      if(o.side==='?') why='沒寫左右';
      else if(!act.length) why='只有被動角度，或主動、被動寫在一起';
      else { var used={};
        NEED[o.joint].forEach(function(alts){ if(why) return; var c=act.filter(function(x){ return alts.indexOf(x.motion)>=0 || (x.motion==='未註明' && (o.joint==='肘'||o.joint==='膝') && alts[0]==='屈曲'); });
          var ds=c.map(function(x){ return x.deg; }).filter(function(v,i,a){ return a.indexOf(v)===i; });
          if(!c.length) why='缺「'+alts[0]+'」角度'; else if(ds.length>1) why='「'+alts[0]+'」有兩個不同角度（'+ds.join('、')+'）'; else { parts.push({motion:c[0].motion==='未註明'?'屈曲（未註明方向）':c[0].motion, deg:c[0].deg}); total+=c[0].deg; used[c[0].motion]=c[0]; } });
        if(!why && (o.joint==='肘'||o.joint==='膝')){ var f=used['屈曲']||used['未註明'], e=act.filter(function(x){ return x.motion==='伸展' && !x.range && x.deg<0; })[0]; if(f && e){ total+=e.deg; parts.push({motion:'伸展（不足）', deg:e.deg}); } }
        if(!why && (o.joint==='肩'||o.joint==='髖')){ parts.forEach(function(p){ if(p.deg<0){ total-=p.deg; p.deg=0; } }); } }
      rows.push({key:'joints.'+o.joint+'.'+o.side, joint:o.joint, side:o.side, total:why?null:Math.round(total*10)/10, parts:parts, ok:!why, why:why, src:srcs}); });
    rows.sort(function(a,b){ return J.indexOf(a.joint)-J.indexOf(b.joint) || a.side.localeCompare(b.side); });
    return rows; }
  function bizHtml(b, cmp){ var hd=cmp?'<h4 style="margin:12px 0 4px">公版傷害險對照（意外險失能給付標準，附註 9-5）</h4>':'';
    if(!b.per.length) return cmp?'':'<p class="muted" style="margin:6px 0 0">還沒有填角度。</p>';
    var h=hd+'<ul style="margin:6px 0;padding-left:20px">'+b.per.filter(function(p){ return p.sev!=='不構成失能'; }).map(function(p){ return '<li>'+esc((p.side==='L'?'左':'右')+p.part)+' '+p.deg+'°／'+p.std+'°：'+esc(p.sev)+'</li>'; }).join('')+'</ul>';
    h+= b.items.length? '<p style="margin:4px 0"><b>失能項目</b>：'+b.items.map(function(x){ return esc(x.label)+(x.pct?'（第 '+x.lvl+' 級，'+x.pct+'%，第 '+x.item+' 項）':'（無對應給付項次）'); }).join('；')+'</p><p style="margin:4px 0" class="jtRes">合計給付比例：<b>'+b.pct+'%</b>'+(b.used.length>1?'（不同部位相加，上限 100%）':'')+'</p>' : '<p class="muted">各關節都不構成失能。</p>';
    return h+'<p class="hint">傷害險失能等級與給付比例，僅供商業保險理賠參考；勞動能力減損請以醫院鑑定或勞保失能等級為準。同一手、同一足只給付較嚴重項目，沒有合併升等。</p>'; }
  function cmpHtml(c, useBtn){ if(!c.per.length && !c.items.length) return '';
    var T=cmpTable(c.old?'2000-01-01':''), h='<h4 style="margin:12px 0 4px">強制險（強制汽車責任保險給付標準）</h4>';
    h+= c.items.length? '<p style="margin:4px 0"><b>失能項目</b>：'+c.items.map(function(x){ return esc(x.label)+'（第 '+x.lvl+' 級，第 '+x.item+' 項，'+T.t[x.lvl]+' 萬元）'; }).join('；')+'</p>' : '<p class="muted">各關節都不構成強制險失能。</p>';
    if(c.merge){ var m=c.merge; h+='<p style="margin:4px 0" class="jtRes">結果：'+(m.up?'最高第 '+m.hi+' 級，'+esc(m.clause)+' → ':'')+'<b>第 '+m.lvl+' 級</b>　給付 <b>'+c.wan+' 萬元</b>'+(c.capped?'（升等後 '+T.t[m.lvl]+' 萬元高於各項合計 '+c.sum+' 萬元，按合計）':'')+(c.old?'（事故日在 115.07.01 前，按舊制金額）':'（新制金額）')+
      (useBtn?' <button type="button" class="btn sec" data-jtcmp="'+m.lvl+'" style="min-height:32px;padding:2px 12px;margin-left:6px">帶入強制險失能第 '+m.lvl+' 級</button>':'')+'</p>'; }
    return h; }
  var DOC_NOTE='從診斷書讀取，可能有誤，請核對原文';
  function readHtml(J,opts){ var R=J.docRead||null, h='<details class="jtDocBox"'+(R||J.docOpen?' open':'')+' style="margin:0 0 10px;border:1px dashed #b89856;border-radius:10px;padding:8px 12px;background:#faf8f3"><summary style="cursor:pointer;font-weight:700">從診斷書讀取角度（選用）</summary>';
    h+='<p class="muted" style="margin:6px 0">把診斷書或病歷中關節活動度的文字貼在下面，按「讀取」。只會在這台裝置比對，不上傳。拍照的診斷書可以先用手機「複製文字」再貼上。</p>';
    h+='<textarea data-jtsrc="1" rows="4" style="width:100%" placeholder="例：右膝關節活動度：屈曲 0-90 度，伸展 -10 度（主動）">'+esc(J.docText||'')+'</textarea><div class="row" style="margin-top:6px;gap:8px;flex-wrap:wrap"><button type="button" class="btn sec" data-jtread="1">讀取</button>';
    if(opts && opts.ai) h+='<label class="btn sec" style="margin:0">AI 讀取診斷書檔案（VIP）<input type="file" data-jtai="1" accept="application/pdf,image/*" multiple class="hidden"></label>';
    h+='<span class="muted jtReadMsg" role="status"></span></div>';
    if(R){ h+='<p style="margin:8px 0 4px;color:#8a4b14;font-weight:700">⚠ '+DOC_NOTE+'</p><div style="overflow-x:auto"><table class="wkt"><thead><tr><th>關節</th><th>判讀（各方向加總）</th><th>原文片段</th><th>處理</th></tr></thead><tbody>'+
        R.rows.map(function(r){ return '<tr><td>'+(r.side==='L'?'左':r.side==='R'?'右':'左右不明')+r.joint+'</td><td>'+(r.ok? r.parts.map(function(p){ return p.motion+' '+p.deg+'°'; }).join('＋')+'＝<b>'+r.total+'°</b>' : '—')+'</td><td class="muted">'+r.src.map(esc).join('<br>')+'</td><td>'+(r.ok?'已預填':'<span style="color:#b35c00">需人工判斷：'+esc(r.why)+'</span>')+'</td></tr>'; }).join('')+'</tbody></table></div>'+
        (R.notes&&R.notes.length?'<p class="hint">'+R.notes.map(esc).join('<br>')+'</p>':'')+(R.rows.length?'':'<p class="muted">沒有讀到關節活動角度。</p>')+
        '<p class="hint">加總方式（同附註 9-5 的方向）：肩＝前舉（屈曲）＋後舉（伸展）；髖＝屈曲＋伸展；肘、膝＝屈曲（伸不直時扣除）；腕＝掌屈＋背屈；踝＝蹠屈＋背屈；外展、內收、旋轉不計入。'+(R.by==='ai'?'這次由 AI 讀取檔案。':'')+'</p>'; }
    return h+'</details>'; }
  function mount(box, J, opts){ opts=opts||{}; var JR=root.JointRules;
    var docOn=function(){ return !!(J.docKeys && J.docKeys.length); };
    var STDM=opts.std==='biz'?'biz':'lab'; var draw=function(){ var w=document.createElement('div'); w.innerHTML=formHtml(J, STDM); var wrap=w.firstChild; wrap.insertAdjacentHTML('afterbegin', readHtml(J,opts));
      (J.docKeys||[]).forEach(function(k){ var el=wrap.querySelector('[data-jt="'+k+'"]'); if(el){ el.classList.add('jtDoc'); el.title=DOC_NOTE; el.style.background='#fff4d6'; el.style.borderColor='#d9a441'; } });
      if(docOn()) wrap.querySelector('.jtOut').insertAdjacentHTML('beforebegin','<label class="chk" style="margin:8px 0;display:flex;gap:8px;align-items:flex-start;font-weight:700;color:#8a4b14"><input type="checkbox" data-jtchk="1"'+(J.checked?' checked':'')+' style="width:auto;margin:3px 0 0"> <span>已核對角度（黃色格子是'+DOC_NOTE+'；'+(STDM==='biz'?'勾選後才顯示判定結果':'勾選後才能帶入等級')+'）</span></label>');
      box.innerHTML=''; box.appendChild(wrap); bindAll(); out(); };
    var out=function(){ var o=box.querySelector('.jtOut'); if(!o) return; var CM=opts.cmp!==false, cu=typeof opts.onUseCmp==='function';
      if(STDM==='biz'){ o.innerHTML= docOn()&&!J.checked ? '<p class="muted" style="margin:6px 0 0">請先核對黃色格子的角度，勾選「已核對角度」後顯示判定結果。</p>' : (CM?cmpHtml(evaluateCmp(J,opts.accDate,false),cu):'')+'<h4 style="margin:12px 0 4px">公版傷害險（意外險失能給付標準，附註 9-5）</h4>'+bizHtml(evaluateBiz(J,false),false).replace(/^<h4[^>]*>.*?<\/h4>/,''); }
      else o.innerHTML='<h4 style="margin:4px 0">勞保（＝職保）</h4>'+resultHtml(evalAll(J), opts.unit||'')+(CM?cmpHtml(evaluateCmp(J,opts.accDate,true),cu):'')+(opts.bizCmp? bizHtml(evaluateBiz(J,true),true) : '');
      if(docOn() && !J.checked) Array.prototype.forEach.call(o.querySelectorAll('[data-jtcmp]'),function(b){ b.disabled=true; b.title='請先勾選「已核對角度」'; });
      if(STDM==='biz') return;
      if(docOn() && !J.checked) Array.prototype.forEach.call(o.querySelectorAll('[data-jtuse]'),function(b){ b.disabled=true; b.title='請先勾選「已核對角度」'; b.insertAdjacentHTML('afterend','<span class="muted" style="margin-left:6px">請先勾選「已核對角度」</span>'); }); };
    var save=function(){ if(opts.onChange) opts.onChange(J); };
    var apply=function(rows, by, notes){ J.docRead={rows:rows, by:by, notes:notes||[]}; J.docKeys=J.docKeys||[]; J.checked=false; J.joints=J.joints||{};
      rows.forEach(function(r){ if(!r.ok) return; var a=r.key.split('.'); J.joints[a[1]]=J.joints[a[1]]||{}; J.joints[a[1]][a[2]]=String(r.total); if(J.docKeys.indexOf(r.key)<0) J.docKeys.push(r.key); });
      save(); draw(); var m=box.querySelector('.jtReadMsg'); if(m) m.textContent='讀到 '+rows.length+' 個關節（預填 '+rows.filter(function(r){ return r.ok; }).length+' 個），請核對原文。'; };
    var bindAll=function(){
      Array.prototype.forEach.call(box.querySelectorAll('[data-jt]'),function(el){ el.addEventListener('input',function(){ var p=el.dataset.jt; if(p==='other') J.other=el.value; else { var a=p.split('.'), o=J; for(var i=0;i<a.length-1;i++){ o[a[i]]=o[a[i]]||{}; o=o[a[i]]; } o[a[a.length-1]]=el.value; } save(); out(); }); });
      var ta=box.querySelector('[data-jtsrc]'); if(ta) ta.addEventListener('input',function(){ J.docText=ta.value; save(); });
      var dd=box.querySelector('.jtDocBox'); if(dd) dd.addEventListener('toggle',function(){ J.docOpen=dd.open; });
      var rb=box.querySelector('[data-jtread]'); if(rb) rb.onclick=function(){ var x=extractRom(J.docText||''); apply(aggregate(x.items),'text',x.notes); };
      var fi=box.querySelector('[data-jtai]'); if(fi) fi.onchange=function(){ var fs=Array.prototype.slice.call(fi.files||[]); if(!fs.length) return; var m=box.querySelector('.jtReadMsg'); if(m) m.textContent='AI 讀取中…';
        opts.ai(fs).then(function(items){ apply(aggregate(items||[]),'ai',[]); }).catch(function(e){ if(m) m.textContent='AI 讀取失敗：'+(e.message||e); }); };
      var ck=box.querySelector('[data-jtchk]'); if(ck) ck.onchange=function(){ J.checked=ck.checked; save(); out(); };
      box.onclick=function(e){ var bc=e.target.closest&&e.target.closest('[data-jtcmp]'); if(bc){ if(bc.disabled||(docOn()&&!J.checked)) return; if(opts.onUseCmp) opts.onUseCmp(parseInt(bc.dataset.jtcmp,10)); return; } var b=e.target.closest&&e.target.closest('[data-jtuse]'); if(!b||b.disabled) return; if(docOn() && !J.checked){ return; } if(opts.onUse) opts.onUse(parseInt(b.dataset.jtuse,10)); }; };
    draw(); }
  root.JointRules={version:'115.12.01', STD:STD, STDLR:STDLR, JOINTS:J, LIMB:LIMB, FG2:FG2, FINGERS:FN, FT:FT, TOES:TOE, LABDAY:LABDAY, OCCDAY:OCCDAY,
    grade:grade, mergeUp:mergeUp, mergeDays:mergeDays, evaluate:evaluate, handFn:handFn, footFn:footFn, formHtml:formHtml, evalAll:evalAll, evaluateBiz:evaluateBiz, bizHtml:bizHtml, evaluateCmp:evaluateCmp, cmpHtml:cmpHtml, CMP_NEW:CMP_NEW, CMP_OLD:CMP_OLD, cmpTable:cmpTable, STDC_DIR:STDC_DIR, resultHtml:resultHtml, extractRom:extractRom, aggregate:aggregate, mount:mount, DOC_NOTE:DOC_NOTE};
})(typeof window!=='undefined'?window:globalThis);
