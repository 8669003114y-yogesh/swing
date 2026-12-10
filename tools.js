/* ===== टूल्स: प्लॅनर चेकलिस्ट, सिम्युलेटर, सेटिंग्जमधले अतिरिक्त भाग ===== */
const TSL=[['plan','प्लॅनर'],['piv','पिव्होट'],['rep','रिपोर्ट कार्ड'],['sim','सिम्युलेटर'],['game','टाइम मशीन'],['coach','कोच']];
function vTools(){
  return `<div class="chips sc" style="margin-bottom:12px">${TSL.map(t=>`<span class="chip ${TS===t[0]?'on':''}" onclick="TS='${t[0]}';render()">${t[1]}</span>`).join('')}</div>`+({plan:vPlan,piv:vPiv,rep:vRep,sim:vSim,game:vGame,coach:vCoach})[TS]();
}
function toolsAfter(){
  if(TS==='plan')calcPlan();
  else if(TS==='piv')pvOut();
  else if(TS==='rep'||TS==='game')ensureHist();
  else if(TS==='sim')simShow();
  else if(TS==='coach')coachScroll();
}

/* ---------- ट्रेडआधी शिस्त ---------- */
let PLC=[false,false,false,false];
const CHK=['SL ठरवला आहे आणि तो पाळणार','रिस्क % ठरलेल्या मर्यादेत आहे','मार्केट लाईट लाल नाही','रिझल्ट / बातमी तपासली'];
function planGuard(){
  const w=[];
  if(cooldown())w.push('सलग 2 तोटे झाले आहेत. आज नवा ट्रेड घेऊ नकोस, आधी जर्नल बघ.');
  const sec=PL.sym?secOf(PL.sym):'';
  const open=S.trades.filter(t=>t.status==='open');
  const same=open.filter(t=>secOf(t.sym)===sec).length;
  if(sec&&same>=2)w.push(`या सेक्टरचे (${sec}) ${same} ट्रेड आधीच ओपन आहेत. एकाच सेक्टरवर जास्त भार नको.`);
  if(open.length>=5)w.push('आधीच '+open.length+' ट्रेड ओपन आहेत.');
  if(MK&&MK.light==='r'&&S.settings.mktFilter)w.push('मार्केट लाईट लाल आहे: नवे ट्रेड टाळणं चांगलं.');
  const ev=R.events&&R.events[PL.sym];
  if(ev){const dd=Math.round((D(ev)-D(today()))/864e5);if(dd>=0&&dd<=Math.max(14,(+PL.days)*2))w.push('रिझल्ट '+ev+' ('+dd+' दिवसांत). होल्डमध्ये धोका!')}
  const x=PL.sym?A().find(a=>a.sym===PL.sym):null;
  if(x&&x.sig&&x.sig.grade==='C')w.push('या सिग्नलचा ग्रेड C आहे.');
  return w.map(t=>`<div class="warn">⚠ ${esc(t)}</div>`).join('')+'<div class="lbl">ट्रेडआधी चेकलिस्ट</div>'+CHK.map((t,i)=>`<label class="ck"><input type="checkbox" ${PLC[i]?'checked':''} onchange="PLC[${i}]=this.checked"> ${t}</label>`).join('');
}
function planOK(){
  if(PLC.every(Boolean))return true;
  return confirm('चेकलिस्ट अपूर्ण आहे. तरीही ट्रेड टाकायचा?');
}

/* ---------- "सलग तोटे आले तर?" सिम्युलेटर ---------- */
let SM={wr:45,rr:2,risk:1,n:100,runs:2000},SMR=null;
function smIn(k,v){SM[k]=+v}
function smFromJournal(){
  const cl=S.trades.filter(t=>t.status==='closed');
  const js=jstats(cl);
  if(!js||js.n<10){toast('जर्नलमध्ये 10+ बंद ट्रेड हवेत');return}
  SM.wr=Math.round(js.wr);
  if(js.avgL<0&&js.avgW>0)SM.rr=Math.round(js.avgW/Math.abs(js.avgL)*10)/10;
  render();toast('जर्नलवरून भरलं');
}
function smFromHist(){
  if(!H.agg||!H.agg.all){toast('इतिहास अजून तयार नाही');return}
  const a=H.agg.all;SM.wr=Math.round(a.T);SM.rr=2;
  render();toast('इतिहासावरून भरलं (टार्गेट 2R चा दर)');
}
function simRun(){
  const p=SM.wr/100,rr=SM.rr,rk=SM.risk/100,N=Math.max(5,Math.round(SM.n)),M=Math.max(200,Math.round(SM.runs));
  const fin=[],dds=[],streaks=[],paths=[];
  for(let m=0;m<M;m++){
    let eq=100,pk=100,dd=0,run=0,mx=0;const path=m<30?[100]:null;
    for(let i=0;i<N;i++){
      if(Math.random()<p){eq*=1+rk*rr;run=0}else{eq*=1-rk;run++;if(run>mx)mx=run}
      if(eq>pk)pk=eq;
      const d=(pk-eq)/pk;if(d>dd)dd=d;
      if(path)path.push(eq);
    }
    fin.push(eq);dds.push(dd*100);streaks.push(mx);if(path)paths.push(path);
  }
  const pct=(a,q)=>{const b=a.slice().sort((x,y)=>x-y);return b[Math.min(b.length-1,Math.floor(q*b.length))]};
  SMR={fin:[pct(fin,.1),pct(fin,.5),pct(fin,.9)],dd:[pct(dds,.5),pct(dds,.9)],s5:streaks.filter(s=>s>=5).length/M*100,s7:streaks.filter(s=>s>=7).length/M*100,loss:fin.filter(v=>v<100).length/M*100,paths,N,M,exp:(p*rr-(1-p))};
  simShow();
}
function simShow(){
  const el=$('simout');if(!el)return;
  if(!SMR){el.innerHTML='';return}
  const r=SMR,all=r.paths.flat(),lo=Math.min(...all),hi=Math.max(...all),W=360,Ht=200;
  const x=i=>(i/r.N)*(W-8)+4,y=v=>Ht-8-(v-lo)/((hi-lo)||1)*(Ht-16);
  let s=`<svg viewBox="0 0 ${W} ${Ht}" class="chart" role="img" aria-label="30 नमुना प्रवास">`;
  s+=`<line x1="0" x2="${W}" y1="${y(100).toFixed(1)}" y2="${y(100).toFixed(1)}" stroke="var(--line)" stroke-dasharray="4 3"/>`;
  r.paths.forEach(p=>{s+=`<path d="${p.map((v,i)=>(i?'L':'M')+x(i).toFixed(1)+' '+y(v).toFixed(1)).join('')}" fill="none" stroke="${p[p.length-1]>=100?'var(--up)':'var(--dn)'}" stroke-opacity=".35" stroke-width="1"/>`});
  s+='</svg>';
  el.innerHTML=`<div class="p">${s}<div class="mut" style="margin:4px 0 8px">पैसे 100 वरून सुरू. 30 नमुना प्रवास (हिरवे = नफ्यात, लाल = तोट्यात)</div>
<div class="kpi"><div><span>खराब (10%)</span><b class="dn">${r.fin[0].toFixed(0)}</b></div><div><span>मध्यम</span><b>${r.fin[1].toFixed(0)}</b></div><div><span>चांगला (90%)</span><b class="up">${r.fin[2].toFixed(0)}</b></div></div>
<table><tr><td>सामान्यतः सगळ्यात मोठी घसरण</td><td class="num">${r.dd[0].toFixed(0)}%</td></tr><tr><td>वाईट काळात (10% वेळा) घसरण</td><td class="num r">${r.dd[1].toFixed(0)}%</td></tr><tr><td>सलग 5+ तोट्यांची शक्यता</td><td class="num">${r.s5.toFixed(0)}%</td></tr><tr><td>सलग 7+ तोट्यांची शक्यता</td><td class="num">${r.s7.toFixed(0)}%</td></tr><tr><td>${r.N} ट्रेडनंतर तोट्यात राहण्याची शक्यता</td><td class="num">${r.loss.toFixed(0)}%</td></tr><tr><td>प्रति ट्रेड अपेक्षित R</td><td class="num ${r.exp>=0?'g':'r'}">${r.exp>=0?'+':''}${r.exp.toFixed(2)}R</td></tr></table>${r.exp<=0?'<div class="warn">⚠ या आकड्यांवर नियम तोट्याचे आहेत (अपेक्षित R शून्य किंवा कमी).</div>':''}<div class="mut" style="margin-top:6px">${r.M} वेळा खेळून काढलेलं. रिस्क % कमी केली की घसरणही कमी होते.</div></div>`;
}
function vSim(){
  const f=(k,l,st)=>`<label>${l}<input type="number" step="${st||'any'}" inputmode="decimal" value="${SM[k]}" onchange="smIn('${k}',this.value)"></label>`;
  return `<div class="p"><b>"सलग तोटे आले तर?" सिम्युलेटर</b><div class="mut">तुझा विन रेट आणि रिवॉर्ड टाक. ॲप 2000 वेळा तुझं ट्रेडिंग खेळून बघतं आणि सांगतं किती घसरण होऊ शकते.</div><div class="grid2">${f('wr','विन रेट %')}${f('rr','सरासरी रिवॉर्ड (R)',0.1)}${f('risk','रिस्क % प्रति ट्रेड',0.1)}${f('n','ट्रेड्सची संख्या')}</div><div class="grid2"><button class="btn sec2" onclick="smFromJournal()">जर्नलवरून भर</button><button class="btn sec2" onclick="smFromHist()">इतिहासावरून भर</button></div><button class="btn" onclick="simRun()">चालव</button></div><div id="simout"></div>`;
}

/* ---------- सेटिंग्जमधले अतिरिक्त भाग ---------- */
function vDataExtra(){
  return `<div class="p"><b>मराठी कोच (AI)</b><div class="mut">कोच वापरायला Claude API की लागते. ती फक्त या फोनमध्ये साठते आणि प्रत्येक प्रश्नाला थोडे पैसे लागतात. नसेल तर कोच सोडून बाकी सगळं चालतं.</div><label style="margin-top:8px">API की<input type="password" value="${esc(S.coachKey||'')}" placeholder="sk-ant-..." onchange="S.coachKey=this.value.trim();save();toast('की साठवली')"></label></div>
<div class="p"><b>सिग्नल रिपोर्ट आणि वॉचलिस्ट</b><div class="mut">नोंदवलेले सिग्नल्स: ${(S.sigLog||[]).length} · वॉचलिस्ट: ${(S.watch||[]).length} स्टॉक्स · टाइम मशीन स्कोअर: ${(S.game||{w:0}).w}/${(S.game||{p:0}).p}</div></div>
<div class="p"><b>टेलिग्राम अलर्ट (GitHub वर)</b><div class="mut">नवा A ग्रेड सिग्नल आला किंवा वॉचलिस्टमधला स्टॉक हायच्या दारात आला की फोनवर टेलिग्राम मेसेज येतो. सेटअप README_SETUP.txt मध्ये आहे. वॉचलिस्टमधली यादी डॅशबोर्डवरून "यादी कॉपी" करून GitHub मधल्या hunt.txt मध्ये टाक.</div></div>`;
}
