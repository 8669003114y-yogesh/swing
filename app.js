const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r2=v=>Math.round(v*100)/100;
const f2=v=>v==null||isNaN(v)?'-':Number(v).toLocaleString('en-IN',{minimumFractionDigits:2,maximumFractionDigits:2});
const inr=v=>(v<0?'-':'')+'₹'+Math.abs(Math.round(v)).toLocaleString('en-IN');
const KEY='nsp_v1';
const ICONS={
  dash:'<rect x="3" y="3" width="7" height="9" rx="1.8"/><rect x="14" y="3" width="7" height="5" rx="1.8"/><rect x="14" y="12" width="7" height="9" rx="1.8"/><rect x="3" y="16" width="7" height="5" rx="1.8"/>',
  scan:'<circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/>',
  tools:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  port:'<rect x="3" y="7" width="18" height="13" rx="2.5"/><path d="M9 7V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V7M3 13h18"/>',
  gear:'<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/>',
  refresh:'<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>',
  moon:'<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>'
};
const ic=n=>`<svg class="i" viewBox="0 0 24 24">${ICONS[n]}</svg>`;
const secDef={'बँक/फायनान्स':['AXISBANK','BAJFINANCE','BAJAJFINSV','HDFCBANK','HDFCLIFE','ICICIBANK','INDUSINDBK','JIOFIN','KOTAKBANK','SBILIFE','SBIN','SHRIRAMFIN'],'IT':['HCLTECH','INFY','TCS','TECHM','WIPRO'],'ऑटो':['BAJAJ-AUTO','EICHERMOT','M&M','MARUTI'],'फार्मा/हेल्थ':['APOLLOHOSP','CIPLA','DRREDDY','SUNPHARMA'],'FMCG':['HINDUNILVR','ITC','NESTLEIND','TATACONSUM'],'मेटल/मायनिंग':['COALINDIA','HINDALCO','JSWSTEEL','TATASTEEL'],'एनर्जी/पॉवर':['NTPC','ONGC','POWERGRID','RELIANCE'],'इन्फ्रा/कॅपिटल गुड्स':['ADANIENT','ADANIPORTS','BEL','LT','ULTRACEMCO','GRASIM'],'कन्झ्युमर':['ASIANPAINT','ETERNAL','TITAN','TRENT'],'टेलिकॉम':['BHARTIARTL']};
const SECT={};Object.entries(secDef).forEach(([k,a])=>a.forEach(s=>SECT[s]=k));
const IND={'Information Technology':'IT','Fast Moving Consumer Goods':'FMCG','Automobile and Auto Components':'Auto','Oil Gas & Consumable Fuels':'Oil & Gas','Financial Services':'Financials','Metals & Mining':'Metals','Capital Goods':'Cap Goods','Construction Materials':'Cement','Consumer Services':'Cons. Services','Consumer Durables':'Cons. Durables','Telecommunication':'Telecom','Media Entertainment & Publication':'Media'};
const DEF={capital:200000,riskPct:1,bodyPct:60,nearPct:2,volX:1.5,fresh:5,brokerage:0,dp:15.93,mktFilter:1};
const SETUPS=['1W हाय','1M हाय','3M हाय','6M हाय','1Y हाय','पिव्होट ब्रेकआउट','इतर'];
const TN={W:'1W',M:'1M',Q:'3M',H:'6M',Y:'1Y'};
const TSET={W:'1W हाय',M:'1M हाय',Q:'3M हाय',H:'6M हाय',Y:'1Y हाय'};

function load(){
  let j=null;
  try{j=JSON.parse(localStorage.getItem(KEY))}catch(e){}
  if(!j||typeof j!=='object')j={};
  j.candles=j.candles||{};
  j.symbols=j.symbols||[];
  j.trades=j.trades||[];
  j.settings=Object.assign({},DEF,j.settings||{});
  j.theme=j.theme||'dark';
  j.sigLog=j.sigLog||[];j.game=j.game||{p:0,w:0,sum:0};j.watch=j.watch||[];j.coachKey=j.coachKey||'';
  return j;
}
let S=load();
let AC=null;
/* रिमोट (GitHub वरून आलेला) डेटा: फक्त मेमरीत, localStorage मध्ये साठवत नाही */
let R={candles:{},meta:{},idx:{},dates:[],updated:null,status:'loading',events:{},idxDates:[]};
const getC=sym=>R.candles[sym]||S.candles[sym];
const UNI=()=>[...new Set([...Object.keys(R.candles),...S.symbols.filter(s=>S.candles[s])])];
function A(){if(!AC){AC=UNI().map(analyze).filter(Boolean);finishSignals(AC)}return AC}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){toast('स्टोरेज भरलं! सेटिंग्जमधून JSON बॅकअप घे')}}
function toast(m){const t=$('toast');if(!t)return;t.textContent=m;t.style.opacity=1;clearTimeout(toast.t);toast.t=setTimeout(()=>t.style.opacity=0,2600)}
function secOf(sym){const m=R.meta[sym];if(m&&m.i)return IND[m.i]||m.i;return SECT[sym]||'इतर'}

/* ---------- तारखा ---------- */
const D=s=>{const [y,m,d]=s.split('-').map(Number);return new Date(Date.UTC(y,m-1,d))};
const iso=d=>d.toISOString().slice(0,10);
const wk=s=>{const d=D(s);d.setUTCDate(d.getUTCDate()-((d.getUTCDay()+6)%7));return iso(d)};
const mo=s=>s.slice(0,7);
const today=()=>new Date(Date.now()+19800000).toISOString().slice(0,10);
function tdBetween(a,b){if(!a||!b||b<=a)return 0;const d=D(a),e=D(b);let n=0;while(d<e){d.setUTCDate(d.getUTCDate()+1);const w=d.getUTCDay();if(w!==0&&w!==6)n++}return n}
function addTD(a,n){const d=D(a);while(n>0){d.setUTCDate(d.getUTCDate()+1);const w=d.getUTCDay();if(w!==0&&w!==6)n--}return iso(d)}
function mktOpen(){const n=new Date(Date.now()+19800000),d=n.getUTCDay(),m=n.getUTCHours()*60+n.getUTCMinutes();return d>0&&d<6&&m>=555&&m<=930}
function updTxt(){
  if(!R.updated)return '';
  const t=Date.parse(R.updated),age=isNaN(t)?0:Math.round((Date.now()-t)/60000);
  return R.updated.slice(11,16)+(age>45&&mktOpen()?' (जुना)':'');
}

/* ---------- गणित ---------- */
function pivots(H,L,C){const P=(H+L+C)/3;return{P,R1:2*P-L,S1:2*P-H,R2:P+(H-L),S2:P-(H-L),R3:2*P+(H-2*L),S3:2*P-(2*H-L),R4:3*P+(H-3*L),S4:3*P-(3*H-L),R5:4*P+(H-4*L)}}
function prevGroup(c,keyFn){
  const n=c.length,lk=keyFn(c[n-1].d);let i=n-1;
  while(i>=0&&keyFn(c[i].d)===lk)i--;
  if(i<0)return null;
  const pk=keyFn(c[i].d),g=[];
  while(i>=0&&keyFn(c[i].d)===pk){g.unshift(c[i]);i--}
  return g;
}
function tier(level,last,near){
  if(level==null||!isFinite(level))return null;
  let st='no';
  if(last.c>level)st='close';else if(last.h>level)st='wick';else if(last.c>=level*(1-near/100))st='near';
  return{level,st,dist:(last.c/level-1)*100};
}
function winHigh(c,N,K){
  const end=c.length-K,start=Math.max(0,end-N);
  if(end-start<N*0.8)return null;
  let m=-Infinity;for(let i=start;i<end;i++)m=Math.max(m,c[i].h);
  return m;
}
function analyze(sym){
  const raw=getC(sym);
  if(!raw||raw.length<25)return null;
  const c=raw.map(a=>({d:a[0],o:a[1],h:a[2],l:a[3],c:a[4],v:a[5]||0}));
  const n=c.length,last=c[n-1],prev=c[n-2],st=S.settings;
  const pw=prevGroup(c,wk),pm=prevGroup(c,mo);
  const mx=g=>g?Math.max(...g.map(x=>x.h)):null;
  const T={W:tier(mx(pw),last,st.nearPct),M:tier(mx(pm),last,st.nearPct)};
  [['Q',63],['H',126],['Y',250]].forEach(([k,N])=>{T[k]=tier(winHigh(c,N,st.fresh),last,st.nearPct)});
  let vr=null;
  if(n>21){const a=c.slice(n-21,n-1).reduce((s,x)=>s+x.v,0)/20;if(a>0&&last.v>0)vr=last.v/a}
  const ma=k=>n>=k?c.slice(n-k).reduce((s,x)=>s+x.c,0)/k:null;
  const strong=(o,h,l,cl)=>h>l&&cl>o&&(cl-o)/(h-l)*100>=st.bodyPct;
  const lw=c.filter(x=>wk(x.d)===wk(last.d));
  const W={o:lw[0].o,h:Math.max(...lw.map(x=>x.h)),l:Math.min(...lw.map(x=>x.l)),c:last.c};
  let piv=null,pmHLC=null,above=null,below=null;
  if(pm){
    const H=Math.max(...pm.map(x=>x.h)),L=Math.min(...pm.map(x=>x.l)),C=pm[pm.length-1].c;
    pmHLC={H,L,C};piv=pivots(H,L,C);
    const lv=Object.entries(piv).sort((a,b)=>a[1]-b[1]);
    for(const e of lv){if(e[1]<=last.c)below=e}
    above=lv.find(e=>e[1]>last.c)||null;
  }
  const strength=['W','M','Q','H','Y'].filter(k=>T[k]&&T[k].st==='close').length;
  const o={sym,last,chg:(last.c/prev.c-1)*100,T,vr,ma20:ma(20),ma50:ma(50),strongDay:strong(last.o,last.h,last.l,last.c),strongWeek:strong(W.o,W.h,W.l,W.c),wk:W,piv,pmHLC,above,below,strength,candles:c,sector:secOf(sym),quiet:quietRatio(c),rs:rsOf(c)};
  o.sig=signalOf(o);return o;
}
function charges(buy,sell,qty){
  const st=S.settings,bv=buy*qty,sv=sell*qty;
  const brk=(st.brokerage||0)*2,stt=(bv+sv)*0.001,txn=(bv+sv)*0.0000297,sebi=(bv+sv)*0.000001,stamp=bv*0.00015;
  const gst=0.18*(brk+txn+sebi);
  return brk+stt+txn+sebi+stamp+gst+(st.dp||0);
}

/* ---------- डेटा लोड ---------- */
function ingest(j){
  const dates=j.dates||[],cand={},meta={};
  for(const [sym,s] of Object.entries(j.stocks||{})){
    const k=s.k||0,rows=[];
    for(let i=0;i<s.c.length;i++){
      const c=s.c[i],h=s.h[i],l=s.l[i],d=dates[k+i];
      if(c==null||h==null||l==null||!d)continue;
      rows.push([d,s.o[i]==null?c:s.o[i],h,l,c,s.v[i]||0]);
    }
    if(rows.length>=25){cand[sym]=rows;meta[sym]={n:s.n||'',i:s.i||''}}
  }
  R.candles=cand;R.meta=meta;R.idx=j.idx||{};R.dates=dates;R.updated=j.updated||null;R.status='ok';R.idxDates=dates.slice(-90);AC=null;
}
let LOADING=false;
async function loadRemote(manual){
  if(LOADING)return;LOADING=true;
  const b=$('rf');if(b)b.classList.add('spin');
  if(manual===false&&R.status!=='ok'){R.status='loading'}
  try{
    const r=await fetch('data/prices.json?t='+Date.now(),{cache:'no-store'});
    if(!r.ok)throw new Error('http '+r.status);
    ingest(await r.json());
    try{const e=await fetch('data/events.json?t='+Date.now(),{cache:'no-store'});if(e.ok){R.events=await e.json();AC=null}}catch(_){}
    if(manual===false)toast('डेटा अपडेट झाला · '+updTxt());
  }catch(e){
    R.status=Object.keys(R.candles).length?'stale':'fail';
    if(manual===false)toast('डेटा आणता आला नाही');
  }
  LOADING=false;
  if(b)b.classList.remove('spin');
  const ae=document.activeElement;
  if(manual===false||!(ae&&/INPUT|TEXTAREA|SELECT/.test(ae.tagName)&&TAB!=='dash'))render();
}
function parseCSV(txt){
  const lines=txt.trim().split(/\r?\n/);if(lines.length<2)return[];
  const sep=lines[0].includes(';')?';':(lines[0].includes('\t')?'\t':',');
  const h=lines[0].split(sep).map(x=>x.trim().toLowerCase().replace(/"/g,''));
  const ix=names=>h.findIndex(x=>names.includes(x));
  const id=ix(['date','time','datetime','timestamp']),io=ix(['open','o']),ih=ix(['high','h']),il=ix(['low','l']),ic2=ix(['close','c','close price']),iv=ix(['volume','vol','v']);
  if(id<0||ih<0||il<0||ic2<0)return[];
  const num=x=>parseFloat(String(x).replace(/[",]/g,''));
  const out=[];
  for(let i=1;i<lines.length;i++){
    const p=lines[i].split(sep);const d=pd(p[id]);if(!d)continue;
    const hi=num(p[ih]),lo=num(p[il]),cl=num(p[ic2]);const op=io>=0?num(p[io]):cl;const v=iv>=0?num(p[iv]):0;
    if([hi,lo,cl,op].some(isNaN))continue;
    out.push([d,op,hi,lo,cl,isNaN(v)?0:v]);
  }
  return out;
}
function pd(s){
  s=String(s).trim().replace(/"/g,'');
  if(/^\d{9,13}$/.test(s)){const t=s.length>=12?+s:+s*1000;return new Date(t+19800000).toISOString().slice(0,10)}
  let m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return m[1]+'-'+m[2]+'-'+m[3];
  m=s.match(/^(\d{1,2})[-\/](\d{1,2})[-\/](\d{4})/);if(m)return m[3]+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0');
  const t=Date.parse(s);return isNaN(t)?null:new Date(t+19800000).toISOString().slice(0,10);
}
function addCandles(sym,rows){
  const m={};(S.candles[sym]||[]).forEach(r=>m[r[0]]=r);rows.forEach(r=>m[r[0]]=r);
  S.candles[sym]=Object.values(m).sort((a,b)=>a[0]<b[0]?-1:1).slice(-600);
  if(!S.symbols.includes(sym))S.symbols.push(sym);
  AC=null;
}
function loadFiles(inp){
  const fs=[...inp.files];let n=0;
  Promise.all(fs.map(f=>f.text().then(t=>{
    const sym=f.name.replace(/\.(csv|txt)$/i,'').replace(/\.NS$/i,'').toUpperCase().trim();
    const r=parseCSV(t);if(r.length){addCandles(sym,r);n++}
  }))).then(()=>{save();toast(n+' फाईल्स लोड झाल्या');render()});
}
function loadPaste(){
  const sym=$('ps_sym').value.toUpperCase().replace(/\.NS$/i,'').trim(),r=parseCSV($('ps_txt').value);
  if(!sym||!r.length){toast('स्टॉकचं नाव आणि बरोबर CSV टाक');return}
  addCandles(sym,r);save();toast(sym+': '+r.length+' दिवस लोड');render();
}
function rmSym(s){if(!confirm(s+' चा CSV डेटा काढून टाकायचा?'))return;S.symbols=S.symbols.filter(x=>x!==s);delete S.candles[s];AC=null;save();render()}
function setS(k,v){S.settings[k]=+v;AC=null;save()}
function exportJ(){
  const b=new Blob([JSON.stringify(S)],{type:'application/json'});
  const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='NiftySwingPro_data_'+today()+'.json';a.click();
}
function importJ(inp){
  const f=inp.files[0];if(!f)return;
  f.text().then(t=>{
    try{const j=JSON.parse(t);if(!j.candles&&!j.trades)throw 0;if(!confirm('सध्याचा डेटा बदलून हा बॅकअप लोड करायचा?'))return;
      localStorage.setItem(KEY,JSON.stringify(j));S=load();AC=null;save();render();toast('बॅकअप लोड झाला')}
    catch(e){toast('ही फाईल बरोबर नाही')}
  });
}
function clearAll(){if(confirm('तुझे ट्रेड्स आणि CSV डेटा पुसायचे? आधी JSON बॅकअप घे!')){S=load();S.candles={};S.trades=[];S.symbols=[];AC=null;save();render()}}

/* ---------- चार्ट ---------- */
function spark(v,w,h,area){
  v=v.filter(x=>x!=null);if(v.length<2)return '';
  const lo=Math.min(...v),hi=Math.max(...v),rg=(hi-lo)||1,up=v[v.length-1]>=v[0];
  const col=up?'var(--up)':'var(--dn)';
  const d=v.map((x,i)=>(i?'L':'M')+((i/(v.length-1))*w).toFixed(1)+' '+(h-2-((x-lo)/rg)*(h-4)).toFixed(1)).join('');
  let s=`<svg viewBox="0 0 ${w} ${h}" width="${area?'100%':w}" height="${h}" preserveAspectRatio="none" style="display:block" aria-hidden="true">`;
  if(area)s+=`<path d="${d}L${w} ${h}L0 ${h}Z" fill="${col}" opacity=".13"/>`;
  return s+`<path d="${d}" fill="none" stroke="${col}" stroke-width="${area?2:1.6}" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
}
function chartSVG(cs,levels){
  const W=360,H=260,pr=46,pt=8,pb=8,n=cs.length;
  let lo=Math.min(...cs.map(x=>x.l)),hi=Math.max(...cs.map(x=>x.h));
  const pad=(hi-lo)*.08;lo-=pad;hi+=pad;
  const y=v=>pt+(hi-v)/(hi-lo)*(H-pt-pb),bw=(W-pr)/n;
  let s=`<svg viewBox="0 0 ${W} ${H}" class="chart" role="img" aria-label="कॅन्डल चार्ट आणि पिव्होट लेव्हल्स">`;
  levels.forEach(([k,v])=>{
    if(v<lo||v>hi)return;
    const col=k[0]==='R'?'#f59e0b':k[0]==='S'?'#38bdf8':'#facc15';
    s+=`<line x1="0" x2="${W-pr}" y1="${y(v).toFixed(1)}" y2="${y(v).toFixed(1)}" stroke="${col}" stroke-width="1" ${k==='P'?'':'stroke-dasharray="4 3"'}/><text x="${W-pr+3}" y="${(y(v)+3).toFixed(1)}" font-size="9" fill="${col}">${k} ${Math.round(v)}</text>`;
  });
  cs.forEach((x,i)=>{
    const cx=i*bw+bw/2,up=x.c>=x.o,col=up?'#22c58b':'#f0586b';
    const t=y(Math.max(x.o,x.c)),b=y(Math.min(x.o,x.c));
    s+=`<line x1="${cx.toFixed(1)}" x2="${cx.toFixed(1)}" y1="${y(x.h).toFixed(1)}" y2="${y(x.l).toFixed(1)}" stroke="${col}"/><rect x="${(cx-bw*.35).toFixed(1)}" y="${t.toFixed(1)}" width="${(bw*.7).toFixed(1)}" height="${Math.max(1,b-t).toFixed(1)}" fill="${col}"/>`;
  });
  return s+'</svg>';
}

/* ---------- UI स्थिती ---------- */
const TABS=[['dash','dash','डॅशबोर्ड'],['scan','scan','स्कॅनर'],['tools','tools','टूल्स'],['port','port','पोर्टफोलिओ'],['data','gear','सेटिंग्ज']];
let TAB='dash',OPEN=null,PS='open',TS='plan',FP=false,LIM=50;
const F={tiers:[],sg:false,rs:false,all:false,near:false,vol:false,m20:false,m50:false,sd:false,sw:false,pv:false,sec:'',sort:'str',q:''};
let PV={sym:'',h:'',l:'',c:''};
let PL={sym:'',entry:'',sl:'',tgt:'',days:5,setup:'इतर',reason:''};
let PLR=null;
function resetF(){Object.assign(F,{tiers:[],sg:false,rs:false,all:false,near:false,vol:false,m20:false,m50:false,sd:false,sw:false,pv:false,sec:'',sort:'str',q:''});LIM=50;OPEN=null}
function go(t){TAB=t;render();window.scrollTo(0,0)}
function render(){
  document.body.classList.toggle('light',S.theme==='light');
  const o=mktOpen();
  $('mk').innerHTML=`<i class="dot ${o?'on':''}"></i>${o?'मार्केट चालू':'मार्केट बंद'}`;
  $('rf').innerHTML=ic('refresh');$('th').innerHTML=ic('moon');
  $('nav').innerHTML=TABS.map(t=>`<button class="${TAB===t[0]?'on':''}" onclick="go('${t[0]}')">${ic(t[1])}${t[2]}</button>`).join('');
  $('app').innerHTML=({dash:vDash,scan:vScan,tools:vTools,port:vPort,data:vData})[TAB]();
  if(TAB==='scan')renderList();
  if(TAB==='tools')toolsAfter();
}
function chp(chg){const u=chg>0.004,d=chg<-0.004;return `<span class="cp ${u?'up':d?'dn':'nt'}">${u?'▲':d?'▼':'●'} ${Math.abs(chg).toFixed(2)}%</span>`}

/* ---------- डॅशबोर्ड ---------- */
function idxInfo(k){
  const x=R.idx&&R.idx[k];if(!x||!x.c)return null;
  const v=x.c.filter(a=>a!=null);if(v.length<2)return null;
  return{n:x.n,c:v[v.length-1],chg:(v[v.length-1]/v[v.length-2]-1)*100,pts:v};
}
function goTier(k){resetF();F.tiers=[k];go('scan')}
function goSec(s){resetF();F.sec=s;go('scan')}
function goStock(s){resetF();F.q=s;OPEN=s;go('scan')}
function goAll(){resetF();F.sort='str';go('scan')}
function miniRow(x){
  const nm=(R.meta[x.sym]&&R.meta[x.sym].n)||x.sector;
  return `<div class="li" data-s="${esc(x.sym)}" onclick="goStock(this.dataset.s)"><div class="l"><div class="sym">${esc(x.sym)}</div><div class="nm">${esc(nm)}</div></div><div class="sp">${spark(x.candles.slice(-30).map(c=>c.c),64,26)}</div><div class="rr"><div class="num px">${f2(x.last.c)}</div>${chp(x.chg)}</div></div>`;
}

/* ---------- स्कॅनर ---------- */
function ft(k){const i=F.tiers.indexOf(k);if(i>=0)F.tiers.splice(i,1);else F.tiers.push(k);LIM=50;render()}
function fl(k){F[k]=!F[k];LIM=50;render()}
function vScan(){
  const a=A(),lastD=a.reduce((m,x)=>x.last.d>m?x.last.d:m,'');
  const secs=[...new Set(a.map(x=>x.sector))].sort();
  const chip=(on,fn,t)=>`<span class="chip ${on?'on':''}" onclick="${fn}">${t}</span>`;
  const sel=(v,t)=>`<option value="${v}" ${F.sort===v?'selected':''}>${t}</option>`;
  const nAct=['sg','rs','all','near','vol','m20','m50','sd','sw','pv'].filter(k=>F[k]).length+(F.sec?1:0);
  let h=`<div class="top" style="margin-bottom:10px"><div><div style="font-size:20px;font-weight:700;letter-spacing:-.02em">स्कॅनर</div><div class="mut">${a.length} स्टॉक्स${lastD?' · भाव '+lastD:''}${R.updated?' · अपडेट '+esc(updTxt()):''}</div></div></div>`;
  if(!a.length)h+=`<div class="p empty"><b>भाव डेटा नाही</b>डॅशबोर्डवर सूचना बघ किंवा सेटिंग्जमध्ये CSV टाक.</div>`;
  h+=`<div class="chips sc">${Object.keys(TN).map(k=>chip(F.tiers.includes(k),`ft('${k}')`,TN[k]+' हाय')).join('')}${chip(F.near,"fl('near')",'हाय जवळ')}${chip(FP||nAct>0,"FP=!FP;render()",'फिल्टर'+(nAct?' ('+nAct+')':''))}</div>`;
  if(FP){
    h+=`<div class="p" style="margin-top:6px"><div class="chips">${chip(F.sg,"fl('sg')",'फक्त A/B सिग्नल')}${chip(F.rs,"fl('rs')",'Nifty पेक्षा वरचढ (RS)')}${chip(F.all,"fl('all')",'निवडलेले सगळे एकत्र')}${chip(F.vol,"fl('vol')",'व्हॉल्यूम '+S.settings.volX+'x+')}${chip(F.m20,"fl('m20')",'MA20 वर')}${chip(F.m50,"fl('m50')",'MA50 वर')}${chip(F.sd,"fl('sd')",'आजची स्ट्राँग ग्रीन')}${chip(F.sw,"fl('sw')",'वीकली स्ट्राँग ग्रीन')}${chip(F.pv,"fl('pv')",'क्लोज मंथली R1 वर')}</div>
<div class="grid2"><select onchange="F.sec=this.value;LIM=50;render()"><option value="">सगळे सेक्टर</option>${secs.map(s=>`<option ${F.sec===s?'selected':''}>${esc(s)}</option>`).join('')}</select><select onchange="F.sort=this.value;renderList()">${sel('score','सिग्नल स्कोर')}${sel('str','स्ट्रेंथ')}${sel('vol','व्हॉल्यूम')}${sel('chg','आजचा %')}${sel('sym','नाव')}</select></div><span class="chip" onclick="resetF();render()">सगळे फिल्टर काढा</span></div>`;
  }
  h+=`<input style="margin:8px 0 6px" placeholder="स्टॉक शोध…" value="${esc(F.q)}" oninput="F.q=this.value;LIM=50;renderList()"><div class="mut" style="margin-bottom:10px">✓ क्लोज ब्रेकआउट · ~ फक्त विक (कमजोर) · ↗ हाय जवळ</div><div id="list"></div>`;
  return h;
}
function filt(){
  const st=S.settings,ts=F.tiers.length?F.tiers:Object.keys(TN),want=F.near?'near':'close';
  const r=A().filter(x=>{
    if(F.sec&&x.sector!==F.sec)return false;
    if(F.q&&!(x.sym.toLowerCase().includes(F.q.toLowerCase())||((R.meta[x.sym]||{}).n||'').toLowerCase().includes(F.q.toLowerCase())))return false;
    if(F.tiers.length||F.near){
      const ok=t=>x.T[t]&&x.T[t].st===want;
      if(!((F.all&&F.tiers.length)?ts.every(ok):ts.some(ok)))return false;
    }
    if(F.sg&&!(x.sig&&x.sig.grade!=='C'))return false;
    if(F.rs&&!(x.rs!=null&&x.rs>=5))return false;
    if(F.vol&&!(x.vr!=null&&x.vr>=st.volX))return false;
    if(F.m20&&!(x.ma20!=null&&x.last.c>x.ma20))return false;
    if(F.m50&&!(x.ma50!=null&&x.last.c>x.ma50))return false;
    if(F.sd&&!x.strongDay)return false;
    if(F.sw&&!x.strongWeek)return false;
    if(F.pv&&!(x.piv&&x.last.c>x.piv.R1))return false;
    return true;
  });
  const so={str:(a,b)=>b.strength-a.strength||(b.vr||0)-(a.vr||0),vol:(a,b)=>(b.vr||0)-(a.vr||0),chg:(a,b)=>b.chg-a.chg,score:(a,b)=>(b.sig?b.sig.score:-1)-(a.sig?a.sig.score:-1),sym:(a,b)=>a.sym<b.sym?-1:1};
  return r.sort(so[F.sort]||so.str);
}
function renderList(){
  const el=$('list');if(!el)return;
  const r=filt();
  const cnt={};r.filter(x=>x.strength>0).forEach(x=>cnt[x.sector]=(cnt[x.sector]||0)+1);
  let h=`<div class="mut" style="margin:0 2px 8px"><b style="color:var(--tx)">${r.length}</b> स्टॉक्स`+(Object.keys(cnt).length?' · ब्रेकआउट: '+Object.entries(cnt).sort((a,b)=>b[1]-a[1]).slice(0,4).map(e=>esc(e[0])+' '+e[1]).join(', '):'')+'</div>';
  h+=r.slice(0,LIM).map(rowHTML).join('');
  if(r.length>LIM)h+=`<button class="btn sec2" onclick="LIM+=50;renderList()">आणखी दाखव (${r.length-LIM} बाकी)</button>`;
  if(!r.length)h+='<div class="p empty">या फिल्टरला कोणताही स्टॉक जुळला नाही.</div>';
  el.innerHTML=h;
}
function rowHTML(x){
  const tc=k=>{const t=x.T[k];if(!t)return `<span class="tg" style="opacity:.4">${TN[k]}</span>`;return `<span class="tg ${t.st}">${TN[k]}${t.st==='close'?' ✓':t.st==='wick'?' ~':t.st==='near'?' ↗':''}</span>`};
  const info=[];
  if(x.vr!=null)info.push('व्हॉल्यूम '+x.vr.toFixed(1)+'x');
  if(x.ma20!=null)info.push('MA20 '+(x.last.c>x.ma20?'✓':'✗'));
  if(x.ma50!=null)info.push('MA50 '+(x.last.c>x.ma50?'✓':'✗'));
  if(x.below)info.push('क्लोज '+x.below[0]+' वर');
  if(x.rs!=null&&Math.abs(x.rs)>=3)info.push('Nifty पेक्षा '+(x.rs>0?'+':'')+x.rs.toFixed(0)+'%');
  const nm=(R.meta[x.sym]&&R.meta[x.sym].n)||x.sector;
  const cls=x.strength>=3?'s3':x.strength>=1?'s1':'';
  let h=`<div class="rw ${cls}" data-s="${esc(x.sym)}" onclick="tog(this.dataset.s)"><div class="rt"><div class="rl"><div class="sym">${esc(x.sym)}${x.sig?`<span class="gr g${x.sig.grade}">${x.sig.grade}</span>`:''}${x.strength>=3?'<span class="bdg up">स्ट्राँग</span>':''}</div><div class="nm">${esc(nm)}</div></div><div class="sp">${spark(x.candles.slice(-30).map(c=>c.c),64,28)}</div><div class="rr"><div class="num px">${f2(x.last.c)}</div>${chp(x.chg)}</div></div><div>${['W','M','Q','H','Y'].map(tc).join('')}</div><div class="mut" style="margin-top:5px">${info.join(' · ')}${x.strongDay?' · 🟢 स्ट्राँग ग्रीन':''}${x.strongWeek?' · 🟢 वीकली स्ट्राँग':''}</div>`;
  if(OPEN===x.sym)h+=detail(x);
  return h+'</div>';
}
function detail(x){
  const lab={close:'✓ क्लोज वर',wick:'~ फक्त विक',near:'↗ जवळ',no:'खाली'};
  const rows=Object.keys(TN).map(k=>{const t=x.T[k];return `<tr><td>${TN[k]} हाय</td><td class="num">${t?f2(t.level):'डेटा कमी'}</td><td>${t?lab[t.st]:''}</td><td class="num">${t?(t.dist>=0?'+':'')+t.dist.toFixed(1)+'%':''}</td></tr>`}).join('');
  let h=`<div onclick="event.stopPropagation()" style="margin-top:10px">`;
  if(x.sig)h+=sigDetail(x);
  if(x.piv)h+=chartSVG(x.candles.slice(-60),Object.entries(x.piv).sort((a,b)=>b[1]-a[1]));
  h+=`<table style="margin-top:8px">${rows}</table>`;
  if(x.piv)h+=`<div class="mut" style="margin-top:6px">मंथली पिव्होट: P ${f2(x.piv.P)} · R1 ${f2(x.piv.R1)} · R2 ${f2(x.piv.R2)} · S1 ${f2(x.piv.S1)}${x.below?`<br>क्लोज <b>${x.below[0]}</b> वर${x.above?`, पुढचं टार्गेट <b>${x.above[0]}</b> (${f2(x.above[1])})`:''}`:''}</div>`;
  h+=`<div class="mut">आजची कॅन्डल: O ${f2(x.last.o)} H ${f2(x.last.h)} L ${f2(x.last.l)} C ${f2(x.last.c)}</div>`;
  h+=`<button class="sm" data-s="${esc(x.sym)}" onclick="toPlan(this.dataset.s)">ट्रेड प्लॅन करा</button><button class="sm" data-s="${esc(x.sym)}" onclick="toPiv(this.dataset.s)">पिव्होट टूल</button><button class="sm" data-s="${esc(x.sym)}" onclick="toggleWatch(this.dataset.s)">${inWatch(x.sym)?'वॉचलिस्टमधून काढ':'वॉचलिस्टमध्ये ठेव'}</button></div>`;
  return h;
}
function tog(s){OPEN=OPEN===s?null:s;renderList()}
function toPlan(sym){
  const x=A().find(a=>a.sym===sym);if(!x)return;
  PL.sym=sym;PL.entry=r2(x.last.c);PL.sl=r2(x.sig?x.sig.sl:x.last.l);PL.tgt=x.sig?r2(x.sig.tgt):(x.above?r2(x.above[1]):'');
  const k=['Y','H','Q','M','W'].find(k=>x.T[k]&&x.T[k].st==='close');
  PL.setup=k?TSET[k]:'इतर';PL.reason='';TS='plan';go('tools');
}
function toPiv(sym){pvSel(sym,true);TS='piv';go('tools')}

/* ---------- टूल्स: प्लॅनर + पिव्होट ---------- */
function pvSel(sym,silent){
  PV.sym=sym;const x=sym?A().find(a=>a.sym===sym):null;
  if(x&&x.pmHLC){PV.h=r2(x.pmHLC.H);PV.l=r2(x.pmHLC.L);PV.c=r2(x.pmHLC.C)}
  if(!silent)render();
}
function pvIn(k,v){PV[k]=v;pvOut()}
function vPiv(){
  const syms=A().map(x=>x.sym).sort();
  return `<div class="p"><div class="lbl" style="margin-top:0">स्टॉक निवड (किंवा खाली स्वतः H/L/C टाक)</div><select onchange="pvSel(this.value)"><option value="">— मॅन्युअल —</option>${syms.map(s=>`<option ${PV.sym===s?'selected':''}>${esc(s)}</option>`).join('')}</select><div class="lbl">मागच्या महिन्याचा (मंथली)</div><div class="grid3"><label>High<input type="number" step="any" inputmode="decimal" value="${PV.h}" oninput="pvIn('h',this.value)"></label><label>Low<input type="number" step="any" inputmode="decimal" value="${PV.l}" oninput="pvIn('l',this.value)"></label><label>Close<input type="number" step="any" inputmode="decimal" value="${PV.c}" oninput="pvIn('c',this.value)"></label></div><div class="mut">Traditional पिव्होट (TradingView सारखे): P, R1–R5, S1–S4</div></div><div id="pvout"></div>`;
}
function pvOut(){
  const el=$('pvout');if(!el)return;
  const H=+PV.h,L=+PV.l,C=+PV.c;
  if(!(H>0&&L>0&&C>0&&H>=L)){el.innerHTML='<div class="p mut">H, L, C टाक.</div>';return}
  const p=pivots(H,L,C),lv=Object.entries(p).sort((a,b)=>b[1]-a[1]);
  const x=PV.sym?A().find(a=>a.sym===PV.sym):null,cur=x?x.last.c:null;
  let h='';
  if(x)h+=`<div class="p">${chartSVG(x.candles.slice(-80),lv)}<div class="mut" style="margin-top:6px">पिवळी = P · केशरी = R · निळी = S · शेवटचा भाव ${f2(cur)}</div></div>`;
  h+=`<div class="p"><table><tr><th>लेव्हल</th><th>किंमत</th>${cur!=null?'<th>भावापासून</th>':''}</tr>`;
  lv.forEach((e,i)=>{
    const hl=cur!=null&&e[1]<=cur&&(i===0||lv[i-1][1]>cur);
    h+=`<tr class="${hl?'hl':''}"><td>${e[0]}${hl?' ◀ भाव इथे':''}</td><td class="num">${f2(e[1])}</td>${cur!=null?`<td class="num ${e[1]>cur?'g':'r'}">${((e[1]/cur-1)*100).toFixed(1)}%</td>`:''}</tr>`;
  });
  h+='</table>';
  if(x&&x.below)h+=`<div style="margin-top:8px">क्लोज <b>${x.below[0]}</b> च्या वर${x.above?`, पुढचं टार्गेट <b>${x.above[0]}</b> (${f2(x.above[1])})`:''}.</div>`;
  el.innerHTML=h+'</div>';
}
function pl(k,v){PL[k]=v;calcPlan()}
function ps(k,v){setS(k,v);calcPlan()}
function vPlan(){
  const st=S.settings;
  return `<div class="p"><div class="lbl" style="margin-top:0">स्टॉक</div><input list="dl" value="${esc(PL.sym)}" oninput="pl('sym',this.value.toUpperCase())"><datalist id="dl">${UNI().map(s=>`<option value="${esc(s)}">`).join('')}</datalist>
<div class="grid3"><label>एंट्री<input type="number" step="any" inputmode="decimal" value="${PL.entry}" oninput="pl('entry',this.value)"></label><label>स्टॉपलॉस<input type="number" step="any" inputmode="decimal" value="${PL.sl}" oninput="pl('sl',this.value)"></label><label>टार्गेट<input type="number" step="any" inputmode="decimal" value="${PL.tgt}" oninput="pl('tgt',this.value)"></label></div>
<div class="grid3"><label>भांडवल ₹<input type="number" inputmode="decimal" value="${st.capital}" oninput="ps('capital',this.value)"></label><label>रिस्क %<input type="number" step="any" inputmode="decimal" value="${st.riskPct}" oninput="ps('riskPct',this.value)"></label><label>होल्ड दिवस<select onchange="pl('days',+this.value)"><option value="5" ${PL.days==5?'selected':''}>5</option><option value="10" ${PL.days==10?'selected':''}>10</option></select></label></div>
<div class="grid2"><label>सेटअप<select onchange="pl('setup',this.value)">${SETUPS.map(s=>`<option ${PL.setup===s?'selected':''}>${s}</option>`).join('')}</select></label><label>एंट्रीचं कारण<input value="${esc(PL.reason)}" oninput="PL.reason=this.value"></label></div></div><div id="plout"></div>`;
}
function calcPlan(){
  const el=$('plout');if(!el)return;
  const e=+PL.entry,s=+PL.sl,t=+PL.tgt,st=S.settings;PLR=null;
  if(!(e>0&&s>0)){el.innerHTML='<div class="p mut">एंट्री आणि स्टॉपलॉस टाक.</div>';return}
  if(s>=e){el.innerHTML='<div class="p bad">स्टॉपलॉस एंट्रीपेक्षा कमी हवा (हे फक्त BUY साठी आहे).</div>';return}
  const rps=e-s;let q=Math.floor(st.capital*st.riskPct/100/rps);const qc=Math.floor(st.capital/e),capped=q>qc;q=Math.min(q,qc);
  if(q<1){el.innerHTML='<div class="p bad">भांडवल किंवा रिस्क कमी पडतंय, 1 शेअरही येत नाही.</div>';return}
  const inv=q*e,maxL=q*rps,hasT=t>e,prof=hasT?q*(t-e):0,rr=hasT?(t-e)/rps:null;
  const netT=hasT?prof-charges(e,t,q):null,netS=-maxL-charges(e,s,q),be=e+charges(e,e,q)/q,exit=addTD(today(),+PL.days);
  PLR={sym:PL.sym,entry:e,sl:s,tgt:hasT?t:null,qty:q};
  let h=`<div class="p"><table>
<tr><td>शेअर्स (क्वांटिटी)</td><td class="num"><b>${q}</b>${capped?' <span class="mut">(भांडवलाने मर्यादित)</span>':''}</td></tr>
<tr><td>गुंतवणूक</td><td class="num">${inr(inv)}</td></tr>
<tr><td>रिस्क प्रति शेअर</td><td class="num">₹${f2(rps)} (${(rps/e*100).toFixed(1)}%)</td></tr>
<tr><td>कमाल तोटा (SL हिट)</td><td class="r num">${inr(-maxL)} → चार्जेस धरून ${inr(netS)}</td></tr>
${hasT?`<tr><td>टार्गेटवर नफा</td><td class="g num">${inr(prof)} → चार्जेस धरून ${inr(netT)}</td></tr><tr><td>रिस्क:रिवॉर्ड</td><td><b class="num ${rr>=2?'g':'y'}">1 : ${rr.toFixed(2)}</b></td></tr>`:'<tr><td>टार्गेट</td><td class="mut">टार्गेट टाक (एंट्रीपेक्षा जास्त)</td></tr>'}
<tr><td>ब्रेकइव्हन भाव</td><td class="num">₹${f2(be)}</td></tr>
<tr><td>${PL.days} दिवसांचा एक्झिट</td><td><b>${exit}</b></td></tr></table>`;
  if(rr!=null&&rr<2)h+=`<div class="y" style="margin-top:6px">⚠️ रिस्क:रिवॉर्ड 2 पेक्षा कमी आहे. टार्गेट/SL पुन्हा बघ.</div>`;
  h+=`<div class="mut" style="margin-top:6px">चार्जेस अंदाजे आहेत (डिलिव्हरी, STT 0.1% दोन्ही बाजूला). ब्रोकरेज सेटिंग्जमध्ये बदलता येते.</div>${planGuard()}<button class="btn" onclick="addPlanTrade()">पोर्टफोलिओमध्ये टाक</button></div>`;
  el.innerHTML=h;
}
function addPlanTrade(){
  if(!PLR)return;
  if(!PL.sym){toast('स्टॉकचं नाव टाक');return}
  if(!planOK())return;
  S.trades.push({id:Date.now(),sym:PL.sym,entry:PLR.entry,qty:PLR.qty,sl:PLR.sl,tgt:PLR.tgt,date:today(),plan:+PL.days,setup:PL.setup,reason:PL.reason,status:'open',sl0:PLR.sl});
  PLC=[false,false,false,false];save();toast('ट्रेड पोर्टफोलिओमध्ये टाकला');PS='open';go('port');
}

/* ---------- पोर्टफोलिओ + जर्नल ---------- */
function curP(t){
  const c=getC(t.sym),lc=c&&c.length?c[c.length-1]:null;
  if(t.cur&&t.curD&&(!lc||t.curD>=lc[0]))return t.cur;
  return lc?lc[4]:(t.cur||t.entry);
}
const tr=id=>S.trades.find(t=>t.id==id);
function jstats(cl){
  const n=cl.length;if(!n)return null;
  const w=cl.filter(t=>t.net>0),l=cl.filter(t=>t.net<=0),sum=a=>a.reduce((s,t)=>s+t.net,0);
  const gp=sum(w),gl=Math.abs(sum(l)),by={};
  cl.forEach(t=>{const k=t.setup||'इतर';by[k]=by[k]||{n:0,w:0,net:0};by[k].n++;if(t.net>0)by[k].w++;by[k].net+=t.net});
  return{n,wins:w.length,wr:w.length/n*100,avgW:w.length?gp/w.length:0,avgL:l.length?-gl/l.length:0,pf:gl?gp/gl:(gp?Infinity:0),net:gp-gl,hold:cl.reduce((s,t)=>s+tdBetween(t.date,t.exitDate),0)/n,by};
}
function setPrice(id){const t=tr(id);if(!t)return;const v=parseFloat(prompt(t.sym+' चा आत्ताचा भाव?',curP(t)));if(v>0){t.cur=v;t.curD=today();save();render()}}
function setSL(id){const t=tr(id);if(!t)return;const v=parseFloat(prompt(t.sym+' चा नवा स्टॉपलॉस?',t.sl));if(v>0){t.sl=v;save();render()}}
function delTrade(id){if(confirm('हा ट्रेड डिलीट करायचा?')){S.trades=S.trades.filter(t=>t.id!=id);save();render()}}

/* ---------- सेटिंग्ज ---------- */
function vData(){
  const st=S.settings,nR=Object.keys(R.candles).length;
  const txt={ok:'चालू ✓',loading:'लोड होत आहे…',fail:'डेटा फाईल सापडली नाही',stale:'जुना डेटा (नेट/सर्व्हर अडचण)'}[R.status];
  const fld=(k,l)=>`<label>${l}<input type="number" step="any" inputmode="decimal" value="${st[k]}" onchange="setS('${k}',this.value)"></label>`;
  return `<div style="font-size:20px;font-weight:700;letter-spacing:-.02em;margin-bottom:10px">सेटिंग्ज</div>
<div class="p"><b>लाईव्ह भाव डेटा</b><table style="margin-top:6px"><tr><td>स्थिती</td><td><b>${txt}</b></td></tr><tr><td>स्टॉक्स</td><td class="num">${nR}</td></tr><tr><td>शेवटचा अपडेट</td><td class="num">${R.updated?esc(R.updated.replace('T',' ').slice(0,16)):'-'}</td></tr></table><div class="mut" style="margin-top:6px">GitHub वर दर 15 मिनिटांनी मार्केट वेळेत आपोआप अपडेट होतो. ॲप दर 5 मिनिटांनी नवा डेटा तपासतो.</div><button class="btn" onclick="loadRemote(false)">आत्ता रिफ्रेश कर</button>${R.status==='fail'?'<div class="mut" style="margin-top:8px">फाईल सापडली नाही. ॲप GitHub Pages वरून उघडला आहे का आणि Actions चालला आहे का ते बघ (README_SETUP.txt).</div>':''}</div>
<div class="p"><b>स्वतःचा स्टॉक (CSV)</b><div class="mut">यादीत नसलेला स्टॉक हवा असेल तर. फाईलचं नाव स्टॉकचं नाव ठेव (उदा. PARAS.csv). Date, Open, High, Low, Close, Volume असलेली Yahoo/TradingView CSV चालते.</div><input type="file" accept=".csv,.txt" multiple onchange="loadFiles(this)" style="margin-top:8px">
<div class="lbl">किंवा पेस्ट कर</div><input id="ps_sym" placeholder="स्टॉकचं नाव (उदा. PARAS)"><textarea id="ps_txt" rows="3" placeholder="Date,Open,High,Low,Close,Volume ..." style="margin-top:6px"></textarea><button class="btn sec2" onclick="loadPaste()">पेस्ट केलेला डेटा लोड कर</button>${S.symbols.length?`<div class="lbl">तुझे CSV स्टॉक्स (काढायला दाब)</div><div class="chips">${S.symbols.map(s=>`<span class="chip on" data-s="${esc(s)}" onclick="rmSym(this.dataset.s)">${esc(s)} ✕</span>`).join('')}</div>`:''}<div class="mut" style="margin-top:8px">कायमचा स्वतःचा स्टॉक जोडायचा असेल तर GitHub मधल्या extra_symbols.txt मध्ये त्याचं नाव टाक.</div></div>
<div class="p"><b>सेटिंग्ज</b><div class="grid2">${fld('capital','भांडवल ₹')}${fld('riskPct','रिस्क % प्रति ट्रेड')}${fld('bodyPct','स्ट्राँग कॅन्डल बॉडी %')}${fld('nearPct','"हाय जवळ" किती % आत')}${fld('volX','व्हॉल्यूम किती पट')}${fld('fresh','3M/6M/1Y: ताजा ब्रेकआउट (दिवस)')}${fld('brokerage','ब्रोकरेज ₹ प्रति ऑर्डर')}${fld('dp','DP चार्ज ₹ (विक्रीवर)')}${fld('mktFilter','मार्केट फिल्टर (1 चालू, 0 बंद)')}</div></div>
<div class="p"><b>बॅकअप</b><div class="mut">तुझे ट्रेड्स आणि जर्नल फक्त या फोनच्या ब्राउझरमध्ये साठतात. वेळोवेळी JSON बॅकअप घे.</div><button class="btn" onclick="exportJ()">JSON बॅकअप डाउनलोड</button><label style="margin-top:10px">बॅकअप परत लोड कर<input type="file" accept=".json" onchange="importJ(this)"></label><button class="btn red" onclick="clearAll()">माझे ट्रेड्स आणि CSV पुसा</button></div>
${vDataExtra()}<div class="mut" style="text-align:center;padding:6px">फक्त अभ्यास/नोंदीसाठी. हा गुंतवणूक सल्ला नाही. Yahoo चा डेटा थोडा उशिरा असू शकतो.</div>`;
}

