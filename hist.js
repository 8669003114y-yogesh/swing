/* ===== इतिहास इंजिन: पॅटर्न DNA, बॅकटेस्ट, रिपोर्ट कार्ड, टाइम मशीन गेम ===== */
const TNAME={M:'1M',Q:'3M',H:'6M',Y:'1Y'};
let H={status:'idle',st:{},n:0,ev:null,agg:null,prog:0,scan:null,fails:0};

async function loadHist(){
  if(H.status==='loading'||H.status==='ok')return;
  H.status='loading';
  try{
    const r=await fetch('data/history.json?d='+today());
    if(!r.ok)throw new Error('http '+r.status);
    ingestHist(await r.json());
  }catch(e){H.status='fail';H.fails++}
}
function ingestHist(j){
  const dates=j.dates||[];H.st={};H.n=0;
  for(const [sym,s] of Object.entries(j.stocks||{})){
    const k=s.k||0,d=[],c=[],h=[],l=[],v=[];
    for(let i=0;i<s.c.length;i++){
      const cc=s.c[i],hh=s.h[i],ll=s.l[i],dd=dates[k+i];
      if(cc==null||hh==null||ll==null||!dd)continue;
      d.push(dd);c.push(cc);h.push(hh);l.push(ll);v.push(s.v?s.v[i]||0:0);
    }
    if(c.length>=160){H.st[sym]={d,c,h,l,v};H.n++}
  }
  H.status=H.n?'ok':'fail';
}
function ensureHist(){
  if(H.status==='ok'){scanHist();return}
  if(H.status==='loading'||H.fails>=2)return;
  loadHist().then(()=>{if(H.status==='ok')scanHist();else histDone()});
}
function histDone(){
  if(TAB==='dash')render();
  else if(TAB==='scan')renderList();
  else if(TAB==='tools'&&(TS==='rep'||TS==='game'))render();
}

/* एक ट्रेड: एंट्री = क्लोज, SL = कॅन्डल Low / ब्रेकआउट लेव्हल खाली (कमाल 8%), टार्गेट = 2R, 10 दिवस */
function simTrade(c,h,l,i,lvl){
  const entry=c[i];
  let sl=Math.min(l[i],lvl==null?Infinity:lvl)*0.995;
  if((entry-sl)/entry>0.08)sl=entry*0.92;
  const risk=entry-sl,tgt=entry+2*risk;
  let res='N',day=10,R_=null;
  const last=Math.min(i+10,c.length-1);
  for(let j=i+1;j<=last;j++){
    if(l[j]<=sl){res='S';day=j-i;R_=-1;break}
    if(h[j]>=tgt){res='T';day=j-i;R_=2;break}
  }
  if(res==='N')R_=(c[last]-entry)/risk;
  return{res,day,R:R_,r5:(c[Math.min(i+5,c.length-1)]/entry-1)*100,r10:(c[last]/entry-1)*100,sl,tgt,entry,risk,end:last};
}
function scanStock(sym,s,out){
  const n=s.c.length,c=s.c,h=s.h,l=s.l,v=s.v;
  const WIN={Y:250,H:126,Q:63,M:21};
  let lastEv=-99;
  for(let i=130;i<n-10;i++){
    if(i-lastEv<6)continue;
    let tier=null,lvl=0;
    for(const k of ['Y','H','Q','M']){
      const N=WIN[k],end=i+1-5,start=Math.max(0,end-N);
      if(end-start<N*0.8)continue;
      let m=-Infinity;for(let j=start;j<end;j++)if(h[j]>m)m=h[j];
      if(c[i]>m){tier=k;lvl=m;break}
    }
    if(!tier)continue;
    let va=0;for(let j=i-20;j<i;j++)va+=v[j];va/=20;
    const vh=va>0&&v[i]/va>=1.5?1:0;
    let ma=0;for(let j=i-49;j<=i;j++)ma+=c[j];ma/=50;
    const r=simTrade(c,h,l,i,lvl);
    out.push({s:sym,i,d:s.d[i],t:tier,vh,ma:c[i]>ma?1:0,res:r.res,day:r.day,R:r.R,r5:r.r5,r10:r.r10});
    lastEv=i;
  }
}
function scanHist(){
  if(H.status!=='ok')return Promise.resolve([]);
  if(H.scan)return H.scan;
  H.scan=new Promise(resolve=>{
    const syms=Object.keys(H.st),ev=[];let i=0;
    const step=()=>{
      const t0=Date.now();
      while(i<syms.length&&Date.now()-t0<25){scanStock(syms[i],H.st[syms[i]],ev);i++}
      H.prog=Math.round(i/Math.max(1,syms.length)*100);
      if(i<syms.length)setTimeout(step,0);
      else{H.ev=ev;H.agg=buildAgg(ev);resolve(ev);histDone()}
    };
    step();
  });
  return H.scan;
}
function aggOf(l){
  const n=l.length;if(!n)return null;
  const sum=f=>l.reduce((s,e)=>s+f(e),0);
  return{n,T:sum(e=>e.res==='T')/n*100,S:sum(e=>e.res==='S')/n*100,N:sum(e=>e.res==='N')/n*100,R:sum(e=>e.R)/n,r5:sum(e=>e.r5)/n,r10:sum(e=>e.r10)/n,w5:sum(e=>e.r5>0)/n*100,w10:sum(e=>e.r10>0)/n*100};
}
function buildAgg(ev){
  const g={};const put=(k,e)=>(g[k]=g[k]||[]).push(e);
  ev.forEach(e=>{put('all',e);put(e.t,e);put(e.t+'|'+e.vh,e);put(e.t+'|'+e.vh+'|'+e.ma,e)});
  const out={};for(const k in g)out[k]=aggOf(g[k]);return out;
}
function bucketLbl(k){
  const p=k.split('|');
  let s=p[0]==='all'?'सगळे ब्रेकआउट':TNAME[p[0]]+' हाय ब्रेकआउट';
  if(p.length>1)s+=p[1]==='1'?', व्हॉल्यूम 1.5x+':', सामान्य व्हॉल्यूम';
  if(p.length>2)s+=p[2]==='1'?', MA50 वर':', MA50 खाली';
  return s;
}
function dnaFor(x){
  if(!H.agg||!x.sig)return null;
  const t=({W:'M',M:'M',Q:'Q',H:'H',Y:'Y'})[x.sig.brk]||'M';
  const vh=x.vr!=null&&x.vr>=1.5?1:0,ma=x.ma50!=null&&x.last.c>x.ma50?1:0;
  for(const k of [t+'|'+vh+'|'+ma,t+'|'+vh,t,'all']){
    const a=H.agg[k];if(a&&a.n>=20)return{a,k};
  }
  return H.agg.all?{a:H.agg.all,k:'all'}:null;
}
const sg1=v=>(v>=0?'+':'')+v.toFixed(1)+'%';
function dnaLine(x){
  if(!x.sig)return '';
  if(H.status==='loading')return '<div class="dna">📊 इतिहास लोड होत आहे…</div>';
  const d=dnaFor(x);if(!d)return '';
  const a=d.a;
  return `<div class="dna">📊 इतिहासात असे ${a.n} सेटअप: 10 दिवसांत सरासरी <b class="${a.r10>=0?'g':'r'}">${sg1(a.r10)}</b> · टार्गेट (2R) ${a.T.toFixed(0)}% · SL ${a.S.toFixed(0)}%</div>`;
}
function dnaBox(x){
  if(!x.sig)return '';
  const d=dnaFor(x);
  if(!d)return `<div class="dna">${H.status==='fail'?'📊 इतिहास डेटा सापडला नाही':'📊 इतिहास लोड होत आहे… थोड्या वेळाने पुन्हा उघड.'}</div>`;
  const a=d.a,mine=(H.ev||[]).filter(e=>e.s===x.sym),m=aggOf(mine);
  const better=a.w10>a.w5+3?'10 दिवस होल्ड चांगला':a.w5>a.w10+3?'5 दिवस होल्ड चांगला':'दोन्ही जवळपास सारखे';
  return `<div class="p" style="margin:8px 0 0;background:var(--s2)"><b>📊 पॅटर्न DNA</b><div class="mut">${esc(bucketLbl(d.k))} · मागच्या 2 वर्षांत Nifty 500 मध्ये ${a.n} वेळा</div>
<div class="kpi"><div><span>टार्गेट (2R) आधी</span><b class="up">${a.T.toFixed(0)}%</b></div><div><span>SL आधी</span><b class="dn">${a.S.toFixed(0)}%</b></div><div><span>सरासरी R</span><b>${a.R>=0?'+':''}${a.R.toFixed(2)}</b></div></div>
<table><tr><td>5 दिवसांनी सरासरी</td><td class="num">${sg1(a.r5)} · ${a.w5.toFixed(0)}% नफ्यात</td></tr><tr><td>10 दिवसांनी सरासरी</td><td class="num">${sg1(a.r10)} · ${a.w10.toFixed(0)}% नफ्यात</td></tr></table>
<div style="margin-top:4px">निष्कर्ष: <b>${better}</b></div>${m&&m.n>=2?`<div class="mut" style="margin-top:4px">या स्टॉकवर आधी ${m.n} वेळा: टार्गेट ${m.T.toFixed(0)}% · SL ${m.S.toFixed(0)}% · 10 दिवसांत सरासरी ${sg1(m.r10)}</div>`:''}
<div class="mut" style="margin-top:4px">हा इतिहास आहे, पुढच्या नफ्याची हमी नाही.</div></div>`;
}

/* ---------- रिपोर्ट कार्ड ---------- */
function vRep(){
  let h='';
  const log=(S.sigLog||[]).map(e=>({e,r:evalSig(e)})).filter(o=>o.r);
  const done=log.filter(o=>o.r.res!=='open');
  h+=`<div class="p"><b>ॲपच्या सिग्नल्सचा खरा निकाल</b><div class="mut">ॲप रोज A/B सिग्नल्स नोंदवतं आणि 10 दिवसांनी तपासतं की टार्गेट (2R) आधी लागलं की SL.</div>`;
  if(!log.length)h+=`<div class="empty" style="padding:14px">अजून नोंद नाही. मार्केट बंद झाल्यावर ॲप उघडलं की आजचे सिग्नल्स नोंदवले जातात.</div>`;
  else{
    const rows=['A','B'].map(g=>{
      const l=log.filter(o=>o.e.g===g),d=l.filter(o=>o.r.res!=='open'),t=d.filter(o=>o.r.res==='T').length,s=d.filter(o=>o.r.res==='S').length;
      return `<tr><td><span class="gr g${g}" style="margin:0">${g}</span></td><td class="num">${l.length}</td><td class="num">${d.length}</td><td class="num g">${d.length?Math.round(t/d.length*100):0}%</td><td class="num r">${d.length?Math.round(s/d.length*100):0}%</td></tr>`;
    }).join('');
    h+=`<table style="margin-top:8px"><tr><th>ग्रेड</th><th>सिग्नल</th><th>निकाल आला</th><th>टार्गेट</th><th>SL</th></tr>${rows}</table>`;
    h+=log.slice(-8).reverse().map(o=>{
      const r=o.r,ic=r.res==='T'?'🎯':r.res==='S'?'🛑':r.res==='N'?'⏱':'⏳';
      const tx=r.res==='T'?'टार्गेट '+r.day+' दिवसांत':r.res==='S'?'SL '+r.day+' दिवसांत':r.res==='N'?'10 दिवसांत '+sg1(r.ret):'चालू (दिवस '+r.day+')';
      return `<div class="top" style="padding:5px 0;border-top:1px solid var(--line)"><span>${ic} <b>${esc(o.e.sym)}</b> <span class="mut">${o.e.d} · ${o.e.g}</span></span><span class="mut">${tx}</span></div>`;
    }).join('');
    if(done.length<10)h+=`<div class="mut" style="margin-top:6px">अजून ${done.length} निकाल आले आहेत. 10+ झाल्यावर आकडे जास्त विश्वासार्ह होतील.</div>`;
  }
  h+='</div>';
  h+=`<div class="p"><b>बॅकटेस्ट: मागची 2 वर्षं</b>`;
  if(H.status==='loading')h+='<div class="mut">इतिहास डेटा लोड होत आहे…</div>';
  else if(H.status==='fail')h+=`<div class="mut">इतिहास डेटा (history.json) सापडला नाही. GitHub वर ॲप चालू झाल्यावर हा भाग काम करेल.</div><button class="btn sec2" onclick="H.fails=0;H.status='idle';ensureHist();render()">पुन्हा प्रयत्न कर</button>`;
  else if(!H.agg)h+=`<div class="mut">विश्लेषण चालू आहे… ${H.prog}%</div>`;
  else{
    h+=`<div class="mut">Nifty 500 मधले सगळे ताजे हाय ब्रेकआउट: एंट्री क्लोजवर, SL कॅन्डल Low खाली, टार्गेट 2R, 10 दिवस होल्ड.</div><table style="margin-top:6px"><tr><th>सेटअप</th><th>संख्या</th><th>टार्गेट</th><th>SL</th><th>5 दिवस</th><th>10 दिवस</th></tr>`;
    ['M','Q','H','Y','all'].forEach(k=>{const a=H.agg[k];if(!a)return;h+=`<tr><td>${k==='all'?'सगळे':TNAME[k]+' हाय'}</td><td class="num">${a.n}</td><td class="num g">${a.T.toFixed(0)}%</td><td class="num r">${a.S.toFixed(0)}%</td><td class="num ${a.r5>=0?'g':'r'}">${sg1(a.r5)}</td><td class="num ${a.r10>=0?'g':'r'}">${sg1(a.r10)}</td></tr>`});
    h+='</table>';
    const a=H.agg.all;
    if(a)h+=`<div style="margin-top:8px"><b>5 की 10 दिवस?</b> ${a.w10>a.w5+3?'10 दिवस होल्डमध्ये जास्त ट्रेड नफ्यात ('+a.w10.toFixed(0)+'% विरुद्ध '+a.w5.toFixed(0)+'%).':a.w5>a.w10+3?'5 दिवस होल्डमध्ये जास्त ट्रेड नफ्यात ('+a.w5.toFixed(0)+'% विरुद्ध '+a.w10.toFixed(0)+'%).':'दोन्हींचा नफ्याचा दर जवळपास सारखा आहे ('+a.w5.toFixed(0)+'% आणि '+a.w10.toFixed(0)+'%).'}</div>`;
    const v1=H.agg['Q|1'],v0=H.agg['Q|0'];
    if(v1&&v0)h+=`<div class="mut" style="margin-top:4px">व्हॉल्यूमचा फरक (3M हाय): व्हॉल्यूमसह 10 दिवसांत ${sg1(v1.r10)}, व्हॉल्यूम शिवाय ${sg1(v0.r10)}.</div>`;
    h+=`<div class="mut" style="margin-top:6px">हा इतिहास आहे. चार्जेस आणि स्लिपेज धरलेले नाहीत.</div>`;
  }
  return h+'</div>';
}

/* ---------- टाइम मशीन गेम ---------- */
let G=null;
function gCandles(st,from,to){
  const out=[];
  for(let j=Math.max(1,from);j<=to&&j<st.c.length;j++)out.push({d:st.d[j],o:st.c[j-1],h:st.h[j],l:st.l[j],c:st.c[j]});
  return out;
}
function gameNew(){
  const syms=Object.keys(H.st);if(!syms.length)return;
  let s,i;
  if(H.ev&&H.ev.length&&Math.random()<0.6){const e=H.ev[Math.floor(Math.random()*H.ev.length)];s=e.s;i=e.i}
  else{s=syms[Math.floor(Math.random()*syms.length)];const n=H.st[s].c.length;i=130+Math.floor(Math.random()*(n-141))}
  const st=H.st[s];
  let va=0;for(let j=i-20;j<i;j++)va+=st.v[j];va/=20;
  let ma=0;for(let j=i-49;j<=i;j++)ma+=st.c[j];ma/=50;
  let m=-Infinity;for(let j=i-67;j<i-4;j++)if(st.h[j]>m)m=st.h[j];
  G={s,i,ph:'ask',vr:va>0?st.v[i]/va:null,above:st.c[i]>ma,d3:(st.c[i]/m-1)*100,ret20:(st.c[i]/st.c[i-20]-1)*100};
}
function gameChoice(buy){
  if(!G||G.ph!=='ask')return;
  const st=H.st[G.s],r=simTrade(st.c,st.h,st.l,G.i,null);
  G.r=r;G.buy=buy;G.ph='rev';
  const good=buy?r.R>0:r.R<=0;
  S.game=S.game||{p:0,w:0,sum:0};S.game.p++;if(good)S.game.w++;if(buy)S.game.sum+=r.R;
  G.good=good;save();render();
}
function gameNext(){G=null;gameNew();render()}
function vGame(){
  if(H.status==='loading')return '<div class="p empty"><b>इतिहास लोड होत आहे…</b></div>';
  if(H.status!=='ok')return `<div class="p empty"><b>इतिहास डेटा नाही</b>GitHub वर ॲप चालू झाल्यावर हा गेम चालेल.<button class="btn sec2" onclick="H.fails=0;H.status='idle';ensureHist();render()">पुन्हा प्रयत्न कर</button></div>`;
  if(!H.ev)return `<div class="p empty"><b>तयारी चालू आहे… ${H.prog}%</b></div>`;
  if(!G)gameNew();
  if(!G)return '<div class="p empty">डेटा कमी आहे.</div>';
  const st=H.st[G.s],gm=S.game||{p:0,w:0,sum:0};
  let h=`<div class="p"><b>टाइम मशीन</b><div class="mut">एखाद्या जुन्या दिवशी स्टॉकचं नाव लपवून चार्ज दाखवतो. तू ठरव: खरेदी की सोडून द्या? SL कॅन्डल Low खाली, टार्गेट 2R, 10 दिवस. तुझा स्कोअर: ${gm.w}/${gm.p} बरोबर${gm.p?' ('+Math.round(gm.w/gm.p*100)+'%)':''}</div></div>`;
  if(G.ph==='ask'){
    h+=`<div class="p">${chartSVG(gCandles(st,G.i-59,G.i),[])}<div class="chips" style="margin-top:8px"><span class="chip">व्हॉल्यूम ${G.vr!=null?G.vr.toFixed(1)+'x':'-'}</span><span class="chip">MA50 ${G.above?'वर':'खाली'}</span><span class="chip">3M हायपासून ${sg1(G.d3)}</span><span class="chip">20 दिवसांत ${sg1(G.ret20)}</span></div><div class="grid2"><button class="btn" onclick="gameChoice(true)">खरेदी करा</button><button class="btn sec2" onclick="gameChoice(false)">सोडून द्या</button></div></div>`;
  }else{
    const r=G.r,lv=[['SL',r.sl],['T',r.tgt],['E',r.entry]];
    const txt=r.res==='T'?`टार्गेट ${r.day} दिवसांत लागलं (+2R)`:r.res==='S'?`SL ${r.day} दिवसांत लागला (-1R)`:`10 दिवसांत ना टार्गेट ना SL, क्लोज ${sg1(r.r10)} (${r.R>=0?'+':''}${r.R.toFixed(1)}R)`;
    h+=`<div class="p"><div class="top"><b>${esc(G.s)}</b><span class="mut">${st.d[G.i]}</span></div>${chartSVG(gCandles(st,G.i-59,G.i+10),lv)}<div class="mut" style="margin-top:4px">निळी रेषा = SL, पिवळ्या = एंट्री/टार्गेट. शेवटचे 10 दिवस आत्ता उघड झाले.</div>
<div style="margin-top:8px;font-size:15px"><b>${G.good?'✅ बरोबर निर्णय':'❌ चुकला'}</b></div><div>${G.buy?'तू खरेदी केलीस. ':'तू सोडून दिलं. '}निकाल: ${txt}</div><button class="btn" onclick="gameNext()">पुढचा</button></div>`;
  }
  return h;
}
