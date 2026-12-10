/* ===== सिग्नल इंजिन: शांतता, RS, मार्केट ट्रॅफिक लाईट, ग्रेड, रिपोर्ट नोंद ===== */

/* ब्रेकआउटच्या आधीचे 10 दिवस आणि त्याआधीचे 50 दिवस: रेंज किती आक्रसली (कमी = शांत) */
function quietRatio(c){
  const n=c.length;if(n<65)return null;
  const rg=i=>(c[i].h-c[i].l)/c[i].c;
  let a=0,b=0;
  for(let i=n-11;i<=n-2;i++)a+=rg(i);
  for(let i=n-61;i<=n-12;i++)b+=rg(i);
  a/=10;b/=50;
  return b>0?a/b:null;
}
/* तारखेला Nifty चा क्लोज (किंवा त्याआधीचा) */
function niftyOn(d){
  const ds=R.idxDates,cl=R.idx&&R.idx.NIFTY&&R.idx.NIFTY.c;
  if(!ds||!cl)return null;
  let v=null;
  for(let i=0;i<ds.length&&i<cl.length;i++){if(ds[i]>d)break;if(cl[i]!=null)v=cl[i]}
  return v;
}
/* 60 दिवसांत स्टॉक Nifty पेक्षा किती % जास्त/कमी (relative strength) */
function rsOf(c){
  const n=c.length;if(n<62)return null;
  const a0=niftyOn(c[n-61].d),a1=niftyOn(c[n-1].d);
  if(!a0||!a1)return null;
  return (c[n-1].c/c[n-61].c-a1/a0)*100;
}

function signalOf(x){
  const st=S.settings,T=x.T,last=x.last,PT={W:1,M:2,Q:2,H:2,Y:3};
  let sc=0;const why=[],warn=[];let brk=null;
  ['W','M','Q','H','Y'].forEach(k=>{const t=T[k];if(t&&t.st==='close'){sc+=PT[k];why.push(TN[k]+' हाय');if(!brk||t.level>brk.level)brk={k,level:t.level}}});
  if(!brk)return null;
  if(x.vr!=null&&x.vr>=st.volX){sc+=2;why.push('व्हॉल्यूम '+x.vr.toFixed(1)+'x')}else if(x.vr!=null&&x.vr<1)warn.push('व्हॉल्यूम कमी');
  if(x.ma20!=null&&last.c>x.ma20)sc+=1;
  if(x.ma50!=null&&last.c>x.ma50){sc+=1;why.push('MA50 वर')}else if(x.ma50!=null)warn.push('MA50 खाली');
  if(x.strongDay){sc+=1;why.push('स्ट्राँग ग्रीन कॅन्डल')}
  if(x.strongWeek){sc+=1;why.push('वीकली स्ट्राँग')}
  if(x.piv&&last.c>x.piv.R1){sc+=1;why.push('मंथली R1 वर')}
  if(x.quiet!=null&&x.quiet<0.75){sc+=2;why.push('शांतता नंतर स्फोट')}
  if(x.rs!=null){if(x.rs>=5){sc+=1;why.push('Nifty पेक्षा +'+x.rs.toFixed(0)+'%')}else if(x.rs<=-5)warn.push('Nifty पेक्षा मागे')}
  const ext=(last.c/brk.level-1)*100;
  if(ext>6){sc-=2;warn.push('हायपासून '+ext.toFixed(0)+'% वर, उशीर झाला असेल')}
  let sl=Math.min(last.l,brk.level)*0.995;
  if((last.c-sl)/last.c>0.08)sl=last.c*0.92;
  const risk=last.c-sl;
  const lv=x.piv?Object.values(x.piv).filter(v=>v>last.c*1.01).sort((a,b)=>a-b):[];
  if(lv.length&&lv[0]<last.c+risk)warn.push('जवळच रेझिस्टन्स ('+f2(lv[0])+')');
  const tgt=lv.find(v=>(v-last.c)/risk>=2)||last.c+2*risk;
  const rr=(tgt-last.c)/risk;
  return{score:sc,grade:sc>=13?'A':sc>=9?'B':'C',entry:last.c,sl,tgt,rr,risk,qty:0,mult:0,why,warn,brk:brk.k};
}

/* ---------- मार्केट ट्रॅफिक लाईट ---------- */
let MK=null;
function marketState(a){
  const ix=(R.idx&&R.idx.NIFTY&&R.idx.NIFTY.c?R.idx.NIFTY.c:[]).filter(v=>v!=null);
  const vx=(R.idx&&R.idx.VIX&&R.idx.VIX.c?R.idx.VIX.c:[]).filter(v=>v!=null);
  const items=[];let pts=0;
  const add=(ok,t)=>{if(ok)pts++;items.push({ok,t})};
  const ma=(v,k)=>v.slice(-k).reduce((s,q)=>s+q,0)/k;
  if(ix.length>=20){const m=ma(ix,20),up=ix[ix.length-1]>m;add(up,'Nifty MA20 च्या '+(up?'वर':'खाली'))}
  if(ix.length>=50){const m=ma(ix,50),up=ix[ix.length-1]>m;add(up,'Nifty MA50 च्या '+(up?'वर':'खाली'))}
  const withMa=a.filter(x=>x.ma50!=null);
  if(withMa.length){const p=Math.round(withMa.filter(x=>x.last.c>x.ma50).length/withMa.length*100);add(p>=50,'MA50 च्या वर '+p+'% स्टॉक्स')}
  if(vx.length){const v=vx[vx.length-1],v5=vx.length>5?vx[vx.length-6]:v,calm=v<18,fall=v<=v5;add(calm||fall,'VIX '+v.toFixed(1)+(calm?' (शांत)':fall?' (उतरतोय)':' (वाढतोय)'))}
  const tot=items.length;
  if(!tot)return{light:'n',mult:1,items,pts:0,tot:0,txt:'डेटा कमी'};
  const r=pts/tot,light=r>=0.75?'g':r>=0.5?'y':'r';
  const txt={g:'हिरवा: पूर्ण साइज चालेल',y:'पिवळा: अर्धी क्वांटिटी घे, फक्त चांगले सिग्नल',r:'लाल: नवे ट्रेड टाळ'}[light];
  return{light,mult:light==='g'?1:light==='y'?0.5:0,items,pts,tot,txt};
}

/* ग्रेड आणि मार्केटनुसार क्वांटिटी, रिझल्ट इशारा, रिपोर्टसाठी नोंद */
function finishSignals(a){
  MK=marketState(a);
  const st=S.settings,mm=st.mktFilter?MK.mult:1;
  a.forEach(x=>{
    const g=x.sig;if(!g)return;
    const gm=g.grade==='A'?1:g.grade==='B'?0.5:0;
    g.mult=gm*mm;
    let q=Math.floor(st.capital*st.riskPct/100*g.mult/g.risk);
    g.qty=Math.max(0,Math.min(q,Math.floor(st.capital/g.entry)));
    const ev=R.events&&R.events[x.sym];
    if(ev){
      const dd=Math.round((D(ev)-D(today()))/864e5);
      if(dd>=0&&dd<=14){g.warn.push('रिझल्ट '+dd+' दिवसांत ('+ev+')');g.result=ev}
    }
  });
  logSignals(a);
}

/* ---------- सिग्नलची नोंद आणि निकाल (रिपोर्ट कार्ड) ---------- */
function logSignals(a){
  if(!S.sigLog)S.sigLog=[];
  const have=new Set(S.sigLog.map(e=>e.sym+e.d));let add=0;
  a.forEach(x=>{
    const g=x.sig;if(!g||g.grade==='C')return;
    if(x.last.d===today()&&mktOpen())return;
    const k=x.sym+x.last.d;if(have.has(k))return;
    S.sigLog.push({d:x.last.d,sym:x.sym,g:g.grade,e:r2(g.entry),sl:r2(g.sl),t:r2(g.tgt)});add++;
  });
  if(add){if(S.sigLog.length>800)S.sigLog=S.sigLog.slice(-800);save()}
}
function evalSig(e){
  const c=getC(e.sym);if(!c)return null;
  const i=c.findIndex(r=>r[0]===e.d);if(i<0)return null;
  for(let j=1;j<=10;j++){
    const r=c[i+j];if(!r)return{res:'open',day:j-1};
    if(r[3]<=e.sl)return{res:'S',day:j};
    if(r[2]>=e.t)return{res:'T',day:j};
  }
  const r=c[i+10];return{res:'N',day:10,ret:(r[4]/e.e-1)*100};
}

/* ---------- सिग्नल कार्ड ---------- */
function sigQtyTxt(g){
  if(g.qty>0)return g.qty+' शेअर्स';
  if(g.grade==='C')return 'C ग्रेड: ट्रेड नको';
  if(MK&&MK.light==='r'&&S.settings.mktFilter)return 'मार्केट लाल: नवा ट्रेड नको';
  return 'क्वांटिटी 0 (भांडवल/रिस्क कमी)';
}
function sigLv(g){return `<div class="lv"><div><span>एंट्री</span><b class="num">${f2(g.entry)}</b></div><div><span>SL</span><b class="num dn">${f2(g.sl)}</b></div><div><span>टार्गेट</span><b class="num up">${f2(g.tgt)}</b></div><div><span>R:R</span><b class="num">1:${g.rr.toFixed(1)}</b></div></div>`}
function sigCard(x){
  const g=x.sig,nm=(R.meta[x.sym]&&R.meta[x.sym].n)||x.sector;
  return `<div class="sg" data-s="${esc(x.sym)}" onclick="goStock(this.dataset.s)"><div class="top"><div><span class="sym">${esc(x.sym)}</span><span class="gr g${g.grade}">${g.grade}</span><div class="nm">${esc(nm)}</div></div><div class="rr"><div class="num px">${f2(x.last.c)}</div>${chp(x.chg)}</div></div>${sigLv(g)}<div class="mut">${esc(sigQtyTxt(g))} · ${esc(g.why.join(' · '))}${g.warn.length?'<br><span class="y">⚠ '+esc(g.warn.join(' · '))+'</span>':''}</div>${dnaLine(x)}</div>`;
}
function sigDetail(x){
  const g=x.sig;
  let h=sigLv(g)+`<div class="mut">${esc(sigQtyTxt(g))} · ग्रेड ${g.grade} (स्कोअर ${g.score})${x.rs!=null?' · Nifty पेक्षा '+(x.rs>=0?'+':'')+x.rs.toFixed(1)+'%':''}${x.quiet!=null?' · शांतता '+x.quiet.toFixed(2):''}</div>`;
  if(g.warn.length)h+=`<div class="y">⚠ ${esc(g.warn.join(' · '))}</div>`;
  h+=dnaBox(x);
  h+=`<div><button class="sm" data-s="${esc(x.sym)}" onclick="shareSig(this.dataset.s)">WhatsApp शेअर</button></div>`;
  return h;
}

/* ---------- शिस्त: सलग तोटे ---------- */
function cooldown(){
  const cl=S.trades.filter(t=>t.status==='closed'&&t.exitDate).sort((a,b)=>a.exitDate<b.exitDate?1:a.exitDate>b.exitDate?-1:b.id-a.id);
  if(cl.length<2)return false;
  return cl[0].net<0&&cl[1].net<0&&tdBetween(cl[0].exitDate,today())<=1;
}
