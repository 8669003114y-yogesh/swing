/* ===== डॅशबोर्ड, वॉचलिस्ट, पोर्टफोलिओ (ट्रेलिंग SL, शिस्त, साप्ताहिक रिपोर्ट) ===== */

/* ---------- सहाय्यक ---------- */
function modal(html){
  let m=$('md');
  if(!m){m=document.createElement('div');m.id='md';m.className='md';m.onclick=e=>{if(e.target===m)modalClose()};document.body.appendChild(m)}
  m.innerHTML=`<div class="sheet" role="dialog">${html}</div>`;m.style.display='flex';
}
function modalClose(){const m=$('md');if(m)m.style.display='none'}
const inWatch=s=>(S.watch||[]).includes(s);
function toggleWatch(s){
  if(!S.watch)S.watch=[];
  const i=S.watch.indexOf(s);if(i>=0)S.watch.splice(i,1);else S.watch.push(s);
  save();toast(i>=0?s+' वॉचलिस्टमधून काढला':s+' वॉचलिस्टमध्ये ठेवला');
  if(TAB==='scan')renderList();else render();
}
function goSig(){resetF();F.sg=true;F.sort='score';go('scan')}
function copyWatch(){
  const t=(S.watch||[]).join('\n');
  if(navigator.clipboard)navigator.clipboard.writeText(t).then(()=>toast('यादी कॉपी झाली, GitHub मधल्या hunt.txt मध्ये पेस्ट कर'),()=>toast('कॉपी झालं नाही'));
  else toast('या ब्राउझरमध्ये कॉपी चालत नाही');
}

/* ---------- ट्रॅफिक लाईट ---------- */
function lightCard(){
  if(!MK)return '';
  const cls={g:'lg',y:'ly',r:'lr',n:'ln'}[MK.light];
  return `<div class="sec"><h2>आज ट्रेड घ्यावा का?</h2><span class="mut">${MK.pts}/${MK.tot} अटी पूर्ण</span></div><div class="p light ${cls}"><div class="bulb"></div><div><b style="font-size:16px">${esc(MK.txt)}</b><ul>${MK.items.map(i=>`<li>${i.ok?'✓':'✗'} ${esc(i.t)}</li>`).join('')}</ul>${S.settings.mktFilter?'':'<div class="mut">मार्केट फिल्टर बंद आहे (सेटिंग्ज).</div>'}</div></div>`;
}

/* ---------- बबल मॅप ---------- */
function bubbleMap(a){
  const W=360,Ht=300,pl=30,pb=22,pt=10,pr=8;
  const xs=v=>pl+(Math.max(-6,Math.min(6,v))+6)/12*(W-pl-pr);
  const ys=v=>pt+(10-Math.max(-15,Math.min(10,v)))/25*(Ht-pt-pb);
  const col=x=>x.sig?(x.sig.grade==='A'?'#22c58b':x.sig.grade==='B'?'#f5a524':'#8996b0'):'#4b5a78';
  const rank=x=>x.sig?(x.sig.grade==='A'?3:x.sig.grade==='B'?2:1):0;
  const pts=a.filter(x=>x.T.Q).sort((p,q)=>rank(p)-rank(q));
  let s=`<svg viewBox="0 0 ${W} ${Ht}" class="bub" role="img" aria-label="सगळ्या स्टॉक्सचा बबल मॅप">`;
  s+=`<line x1="${xs(0)}" x2="${xs(0)}" y1="${pt}" y2="${Ht-pb}" stroke="var(--line)"/><line x1="${pl}" x2="${W-pr}" y1="${ys(0)}" y2="${ys(0)}" stroke="var(--line)"/>`;
  s+=`<text x="${W-pr-2}" y="${pt+10}" text-anchor="end">ब्रेकआउट झोन</text><text x="${pl+2}" y="${Ht-pb-4}">कमजोर</text>`;
  s+=`<text x="${xs(0)}" y="${Ht-6}" text-anchor="middle">आजचा बदल % →</text><text x="${pl-4}" y="${ys(0)+3}" text-anchor="end">0</text><text x="${pl-4}" y="${ys(-10)+3}" text-anchor="end">-10</text>`;
  pts.forEach(x=>{
    const r=3+Math.min(6,(x.vr||1)*1.5);
    s+=`<circle cx="${xs(x.chg).toFixed(1)}" cy="${ys(x.T.Q.dist).toFixed(1)}" r="${r.toFixed(1)}" fill="${col(x)}" fill-opacity=".7" stroke="${col(x)}" data-s="${esc(x.sym)}" onclick="goStock(this.dataset.s)" style="cursor:pointer"><title>${esc(x.sym)} ${x.chg.toFixed(1)}%</title></circle>`;
  });
  return s+'</svg>';
}

/* ---------- सेक्टर नक्कल: लीडर ब्रेकआउट, मागे राहिलेले ---------- */
function sympathy(a){
  const g={};a.forEach(x=>(g[x.sector]=g[x.sector]||[]).push(x));
  const out=[];
  Object.entries(g).forEach(([sec,arr])=>{
    if(arr.length<4)return;
    const lead=arr.filter(x=>x.strength>=2||(x.sig&&x.sig.grade!=='C'));
    if(!lead.length)return;
    const lag=arr.filter(x=>x.strength===0&&x.ma50!=null&&x.last.c>x.ma50&&x.T.Q&&x.T.Q.dist>=-7).sort((p,q)=>q.T.Q.dist-p.T.Q.dist).slice(0,3);
    if(lag.length)out.push({sec,lead,lag});
  });
  return out.sort((p,q)=>q.lead.length-p.lead.length).slice(0,3);
}

/* ---------- पिव्होटच्या जवळचे स्टॉक्स ---------- */
function pivNear(a){
  const out=[];
  a.forEach(x=>{
    if(!x.piv)return;
    if(!(x.sig||x.strength>=1||Object.keys(TN).some(k=>x.T[k]&&x.T[k].st==='near')))return;
    let best=null;
    Object.entries(x.piv).forEach(([k,v])=>{const d=(v/x.last.c-1)*100;if(!best||Math.abs(d)<Math.abs(best.d))best={k,v,d}});
    if(best&&Math.abs(best.d)<=1.2)out.push({x,b:best});
  });
  return out.sort((p,q)=>Math.abs(p.b.d)-Math.abs(q.b.d)).slice(0,6);
}

/* ---------- डॅशबोर्ड ---------- */
function vDash(){
  const a=A();
  if(!a.length){
    if(R.status==='loading')return `<div class="empty"><b>डेटा लोड होत आहे…</b>काही सेकंद थांब.</div>`;
    return `<div class="p empty"><b>भाव डेटा अजून जोडलेला नाही</b>ॲप GitHub Pages वर चालू केलं की सगळ्या Nifty स्टॉक्सचे भाव आपोआप येतील (README_SETUP.txt बघ). तोपर्यंत सेटिंग्जमध्ये CSV टाकून वापरता येतं.<button class="btn" onclick="loadRemote(false)">पुन्हा प्रयत्न कर</button></div>`;
  }
  const n=a.length,nf=a.reduce((m,x)=>x.last.d>m?x.last.d:m,'');
  const ix=idxInfo('NIFTY'),bn=idxInfo('BANKNIFTY'),vx=idxInfo('VIX');
  let h='';
  h+=`<div class="hero"><div class="mut">${ix?ix.n:'बाजार'} · भाव ${esc(nf)}${R.updated?' · अपडेट '+esc(updTxt()):''}</div>`;
  if(ix){
    h+=`<div class="big num">${f2(ix.c)}</div><div class="sub">${chp(ix.chg)}<span class="mut">मागच्या क्लोजपासून</span></div><div style="margin:10px 0 4px">${spark(ix.pts.slice(-60),300,64,true)}</div>`;
    h+=`<div class="g3" style="margin-top:8px"><div class="mini"><span class="mut">${bn?bn.n:'Bank Nifty'}</span><b class="num">${bn?f2(bn.c):'-'}</b>${bn?chp(bn.chg):''}</div><div class="mini"><span class="mut">${vx?vx.n:'India VIX'}</span><b class="num">${vx?f2(vx.c):'-'}</b>${vx?`<span class="mut">${vx.chg>=0?'▲':'▼'} ${Math.abs(vx.chg).toFixed(2)}%</span>`:''}</div><div class="mini"><span class="mut">स्टॉक्स ट्रॅक</span><b class="num">${n}</b><span class="mut">Nifty यादी</span></div></div>`;
  }else h+=`<div class="big num">${n} स्टॉक्स</div>`;
  h+='</div>';
  if(cooldown())h+=`<div class="warn">⚠ सलग 2 तोटे झाले आहेत. आज नवा ट्रेड घेऊ नकोस, आधी जर्नल बघ आणि शांत हो.</div>`;
  if(+today().slice(8,10)<=3)h+=`<div class="warn" style="color:var(--acc2);border-color:var(--acc2);background:rgba(106,168,255,.1)">📅 नवा महिना सुरू झाला: मंथली पिव्होट लेव्हल्स आपोआप नव्या महिन्याचे झाले आहेत.</div>`;
  h+=lightCard();
  /* ब्रेकआउट रडार */
  const cnt={};Object.keys(TN).forEach(k=>cnt[k]=a.filter(x=>x.T[k]&&x.T[k].st==='close').length);
  const mxc=Math.max(1,...Object.values(cnt));
  const brk=a.filter(x=>x.strength>=1),strong=a.filter(x=>x.strength>=3);
  h+=`<div class="sec"><h2>ब्रेकआउट रडार</h2><span class="mut">${brk.length} स्टॉक्स हाय तोडत आहेत · ${strong.length} स्ट्राँग</span></div><div class="p"><div class="radar">`+Object.keys(TN).map(k=>`<div class="rcol" onclick="goTier('${k}')"><div class="rbar"><i style="height:${Math.max(4,cnt[k]/mxc*100)}%"></i></div><b class="num">${cnt[k]}</b><span>${TN[k]} हाय</span></div>`).join('')+`</div></div>`;
  /* आजचे सिग्नल्स */
  const top=a.filter(x=>x.sig).sort((p,q)=>q.sig.score-p.sig.score||(q.vr||0)-(p.vr||0)).slice(0,5);
  h+=`<div class="sec"><h2>आजचे सिग्नल्स</h2><span><button class="sm" style="margin:0 6px 0 0" onclick="speakBrief()">🔊 ऐका</button><span class="y" style="cursor:pointer" onclick="goSig()">सगळे बघा</span></span></div><div class="p" style="padding:4px 14px">`+(top.length?top.map(sigCard).join(''):'<div class="empty">आज कोणताही स्टॉक हाय तोडत नाही.</div>')+'</div>';
  /* बबल मॅप */
  h+=`<div class="sec"><h2>मार्केट बबल मॅप</h2><span class="mut">बुडबुडा दाब</span></div><div class="p">${bubbleMap(a)}<div class="mut" style="margin-top:6px">उभा अक्ष: 3M हायपासूनचं अंतर · आकार: व्हॉल्यूम · हिरवा = A, केशरी = B, राखाडी = इतर</div></div>`;
  /* सेक्टर नक्कल */
  const sy=sympathy(a);
  if(sy.length)h+=`<div class="sec"><h2>सेक्टर नक्कल: पुढचे उमेदवार</h2><span class="mut">लीडर पळाला, हे मागे</span></div>`+sy.map(s=>`<div class="p"><b>${esc(s.sec)}</b><div class="mut">लीडर: ${s.lead.slice(0,4).map(x=>esc(x.sym)).join(', ')}</div>${s.lag.map(x=>`<div class="li" data-s="${esc(x.sym)}" onclick="goStock(this.dataset.s)" style="padding:8px 0"><div class="l sym" style="font-size:13px">${esc(x.sym)}</div><span class="mut">3M हायला ${Math.abs(x.T.Q.dist).toFixed(1)}% बाकी</span>${chp(x.chg)}</div>`).join('')}</div>`).join('');
  /* पिव्होटच्या जवळ */
  const pn=pivNear(a);
  if(pn.length)h+=`<div class="sec"><h2>मंथली पिव्होटच्या जवळ</h2><span class="mut">लेव्हलच्या 1.2% आत</span></div><div class="p" style="padding:4px 14px">${pn.map(o=>`<div class="li" data-s="${esc(o.x.sym)}" onclick="goStock(this.dataset.s)"><div class="l"><div class="sym">${esc(o.x.sym)}</div><div class="nm">${o.b.k} ${f2(o.b.v)}</div></div><div class="rr"><div class="num px">${f2(o.x.last.c)}</div><span class="mut">${o.b.d>=0?'लेव्हल '+o.b.d.toFixed(1)+'% वर':'लेव्हलच्या '+Math.abs(o.b.d).toFixed(1)+'% वर क्लोज'}</span></div></div>`).join('')}</div>`;
  /* माझी वॉचलिस्ट */
  const wl=(S.watch||[]).map(s=>a.find(x=>x.sym===s)).filter(Boolean);
  if(wl.length){
    h+=`<div class="sec"><h2>माझी वॉचलिस्ट</h2><span class="y" style="cursor:pointer" onclick="copyWatch()">यादी कॉपी</span></div><div class="p" style="padding:4px 14px">${wl.map(x=>{
      let nx=null;Object.keys(TN).forEach(k=>{const t=x.T[k];if(t&&t.st!=='close'&&t.level>x.last.c&&(!nx||t.level<nx.level))nx={k,level:t.level}});
      const d=nx?(nx.level/x.last.c-1)*100:null;
      const st=x.sig?`<span class="gr g${x.sig.grade}" style="margin:0 0 0 6px">${x.sig.grade}</span>`:'';
      return `<div class="li" data-s="${esc(x.sym)}" onclick="goStock(this.dataset.s)"><div class="l"><div class="sym">${esc(x.sym)}${st}</div><div class="nm">${nx?TN[nx.k]+' हायला '+d.toFixed(1)+'% बाकी'+(d<=0.5?' 👀 दारात':''):x.sig?'ब्रेकआउट झाला':'हाय दूर'}</div></div><div class="rr"><div class="num px">${f2(x.last.c)}</div>${chp(x.chg)}</div></div>`}).join('')}</div>`;
  }
  /* ब्रेडथ */
  const adv=a.filter(x=>x.chg>0).length,dec=a.filter(x=>x.chg<0).length,flat=n-adv-dec;
  const pct=(f,d)=>{const z=a.filter(d);return z.length?Math.round(z.filter(f).length/z.length*100):0};
  const p20=pct(x=>x.last.c>x.ma20,x=>x.ma20!=null),p50=pct(x=>x.last.c>x.ma50,x=>x.ma50!=null),pY=pct(x=>x.T.Y.st!=='no',x=>x.T.Y);
  h+=`<div class="sec"><h2>मार्केट ब्रेडथ</h2><span class="mut">${n} स्टॉक्स</span></div><div class="p"><div class="top"><span><b class="up num">${adv}</b> वाढले</span><span><b class="dn num">${dec}</b> घटले${flat?` · <span class="mut">${flat} स्थिर</span>`:''}</span></div><div class="sbar" style="margin-top:8px"><i style="flex:${adv||0.01};background:var(--up)"></i><i style="flex:${flat||0.01};background:var(--dim)"></i><i style="flex:${dec||0.01};background:var(--dn)"></i></div>`;
  [['MA20 च्या वर',p20],['MA50 च्या वर',p50],['52 आठवड्यांच्या हायजवळ किंवा वर',pY]].forEach(m=>{h+=`<div class="meter"><span>${m[0]}</span><b class="num">${m[1]}%</b><div class="tr"><i style="width:${m[1]}%"></i></div></div>`});
  h+='</div>';
  /* सेक्टर हीट */
  const sg={};a.forEach(x=>{(sg[x.sector]=sg[x.sector]||{s:0,n:0,b:0});sg[x.sector].s+=x.chg;sg[x.sector].n++;if(x.strength>=1)sg[x.sector].b++});
  const secs=Object.entries(sg).map(([k,v])=>({k,avg:v.s/v.n,n:v.n,b:v.b})).sort((p,q)=>q.avg-p.avg);
  h+=`<div class="sec"><h2>सेक्टर हीटमॅप</h2><span class="mut">सरासरी आजचा बदल</span></div><div class="heat">`+secs.map(t=>{
    const al=Math.min(.5,Math.abs(t.avg)/3*.5)+.06,bg=t.avg>=0?`rgba(34,197,139,${al.toFixed(2)})`:`rgba(240,88,107,${al.toFixed(2)})`;
    return `<div class="tile" style="background:${bg}" data-s="${esc(t.k)}" onclick="goSec(this.dataset.s)"><b>${esc(t.k)}</b><div class="v num">${t.avg>=0?'▲':'▼'} ${Math.abs(t.avg).toFixed(2)}%</div><span class="mut" style="color:inherit;opacity:.75">${t.n} स्टॉक्स · ${t.b} ब्रेकआउट</span></div>`;
  }).join('')+'</div>';
  /* गेनर्स/लूजर्स */
  const gs=a.slice().sort((p,q)=>q.chg-p.chg).slice(0,5),ls=a.slice().sort((p,q)=>p.chg-q.chg).slice(0,5);
  const sm=x=>`<div class="li" data-s="${esc(x.sym)}" onclick="goStock(this.dataset.s)" style="padding:8px 0"><div class="l sym" style="font-size:13px">${esc(x.sym)}</div>${chp(x.chg)}</div>`;
  h+=`<div class="sec"><h2>टॉप गेनर्स आणि लूजर्स</h2></div><div class="g2"><div class="p" style="padding:6px 12px">${gs.map(sm).join('')}</div><div class="p" style="padding:6px 12px">${ls.map(sm).join('')}</div></div>`;
  /* हाय जवळ */
  const nearBest=x=>Math.max(...Object.keys(TN).filter(k=>x.T[k]&&x.T[k].st==='near').map(k=>x.T[k].dist));
  const nr=a.filter(x=>x.strength===0&&Object.keys(TN).some(k=>x.T[k]&&x.T[k].st==='near')).sort((p,q)=>nearBest(q)-nearBest(p)).slice(0,5);
  if(nr.length)h+=`<div class="sec"><h2>हायच्या जवळ, उद्याचा वॉचलिस्ट</h2><span class="mut">ब्रेकआउट आधी</span></div><div class="p" style="padding:4px 14px">${nr.map(miniRow).join('')}</div>`;
  /* पोर्टफोलिओ */
  const open=S.trades.filter(t=>t.status==='open');
  if(open.length){
    let inv=0,val=0,due=0,tr_=0;
    open.forEach(t=>{const c=curP(t);inv+=t.entry*t.qty;val+=c*t.qty;if(t.plan-tdBetween(t.date,today())<=0)due++;if(trailSug(t))tr_++});
    const pnl=val-inv;
    h+=`<div class="sec"><h2>माझा पोर्टफोलिओ</h2><span class="y" style="cursor:pointer" onclick="PS='open';go('port')">उघड</span></div><div class="p"><div class="top"><span>${open.length} ओपन ट्रेड्स</span><b class="num ${pnl>=0?'up':'dn'}">${inr(pnl)} (${(pnl/inv*100).toFixed(1)}%)</b></div>${due?`<div class="y" style="margin-top:6px;font-weight:600">⏰ ${due} ट्रेडची एक्झिटची वेळ झाली</div>`:''}${tr_?`<div class="up" style="margin-top:4px;font-weight:600">🔒 ${tr_} ट्रेडचा SL वर सरकवता येईल</div>`:''}</div>`;
  }
  return h;
}

/* ---------- पोर्टफोलिओ ---------- */
function trailSug(t){
  const c=getC(t.sym);if(!c||!c.length)return null;
  const cur=curP(t),r0=t.entry-(t.sl0||t.sl);if(!(r0>0))return null;
  const Rm=(cur-t.entry)/r0;
  let sug=null,why='';
  if(Rm>=2){sug=t.entry+r0;why='+2R झाला: नफा लॉक (+1R वर SL)'}
  else if(Rm>=1){sug=t.entry*1.001;why='+1R झाला: SL एंट्रीवर (तोटा नाही)'}
  if(Rm>=1&&c.length>=4){const low3=Math.min(...c.slice(-3).map(r=>r[3]))*0.998;if(low3>(sug||0)&&low3<cur){sug=low3;why='मागच्या 3 दिवसांच्या Low खाली SL'}}
  if(sug&&sug>t.sl+0.01&&sug<cur)return{v:sug,why,R:Rm};
  return null;
}
function applyTrail(id){const t=tr(id);if(!t)return;const s=trailSug(t);if(!s)return;t.sl=r2(s.v);save();toast('SL वर सरकवला: '+f2(t.sl));render()}
function weekReport(cl){
  const wk7=cl.filter(t=>t.exitDate&&(D(today())-D(t.exitDate))/864e5<=7);
  if(!wk7.length)return `<div class="p"><b>आठवड्याचा रिपोर्ट</b><div class="mut">या आठवड्यात बंद झालेला ट्रेड नाही.</div></div>`;
  const net=wk7.reduce((s,t)=>s+t.net,0),w=wk7.filter(t=>t.net>0),l=wk7.filter(t=>t.net<=0);
  const aw=w.length?w.reduce((s,t)=>s+t.net,0)/w.length:0,al=l.length?l.reduce((s,t)=>s+t.net,0)/l.length:0;
  const late=wk7.filter(t=>tdBetween(t.date,t.exitDate)>(t.plan||10)+1);
  const over=wk7.filter(t=>t.net<0&&t.sl0&&Math.abs(t.net)>(t.entry-t.sl0)*t.qty*1.5);
  let mistake='शिस्त चांगली दिसते. 👍';
  if(over.length)mistake=`SL पाळला नाही: ${over.length} ट्रेडमध्ये तोटा ठरलेल्या रिस्कपेक्षा जास्त झाला (${over.map(t=>esc(t.sym)).join(', ')}).`;
  else if(late.length)mistake=`एक्झिटला उशीर: ${late.length} ट्रेड ठरलेल्या दिवसांनंतरही धरून ठेवले (${late.map(t=>esc(t.sym)).join(', ')}).`;
  else if(al&&aw&&Math.abs(al)>aw)mistake='सरासरी तोटा सरासरी नफ्यापेक्षा मोठा आहे. SL जवळ आणि टार्गेट लांब ठेव.';
  const notes=wk7.filter(t=>t.mistake).map(t=>`${esc(t.sym)}: ${esc(t.mistake)}`);
  return `<div class="p"><b>आठवड्याचा रिपोर्ट</b><div class="kpi"><div><span>ट्रेड</span><b>${wk7.length}</b></div><div><span>विन</span><b class="up">${w.length}</b></div><div><span>नेट</span><b class="${net>=0?'up':'dn'}">${inr(net)}</b></div></div><div>सगळ्यात मोठी चूक: <b>${mistake}</b></div>${notes.length?`<div class="mut" style="margin-top:6px">तुझ्या नोंदी: ${notes.join(' · ')}</div>`:''}</div>`;
}
function vPort(){
  const open=S.trades.filter(t=>t.status==='open'),cl=S.trades.filter(t=>t.status==='closed');
  let h=`<div class="seg"><span class="${PS==='open'?'on':''}" onclick="PS='open';render()">ओपन (${open.length})</span><span class="${PS==='jr'?'on':''}" onclick="PS='jr';render()">जर्नल (${cl.length})</span></div>`;
  if(PS==='open'){
    if(!open.length)return h+'<div class="p empty"><b>ओपन ट्रेड नाही</b>स्कॅनरमधून स्टॉक निवडून "ट्रेड प्लॅन करा" दाब.</div>';
    let inv=0,val=0,risk=0;const sec={};
    open.forEach(t=>{const c=curP(t);inv+=t.entry*t.qty;val+=c*t.qty;risk+=Math.max(0,t.entry-t.sl)*t.qty;const s=secOf(t.sym);sec[s]=(sec[s]||0)+1});
    const pnl=val-inv,heat=risk/S.settings.capital*100,mxs=Math.max(...Object.values(sec));
    h+=`<div class="p"><div class="mut">एकूण ओपन नफा/तोटा</div><div class="top"><b class="num ${pnl>=0?'up':'dn'}" style="font-size:26px;letter-spacing:-.03em">${inr(pnl)}</b>${chp(pnl/inv*100)}</div><div class="mut">गुंतवणूक ${inr(inv)} · सगळे SL हिट झाले तर कमाल तोटा ${inr(-risk)} (भांडवलाचा ${heat.toFixed(1)}%)</div>${open.length>=5?'<div class="warn">⚠ 5+ ओपन ट्रेड आहेत. नवे घेताना काळजी घे.</div>':''}${mxs>=3?'<div class="warn">⚠ एकाच सेक्टरचे 3+ ट्रेड आहेत.</div>':''}</div>`;
    h+=open.map(t=>{
      const c=curP(t),p=(c-t.entry)*t.qty,held=tdBetween(t.date,today()),left=t.plan-held;
      let b='';
      if(c<=t.sl)b+='<span class="bdg r">🛑 SL</span>';
      if(t.tgt&&c>=t.tgt)b+='<span class="bdg g">🎯 टार्गेट</span>';
      if(left<=0)b+='<span class="bdg y">⏰ एक्झिट वेळ</span>';
      const ts=trailSug(t),ev=R.events&&R.events[t.sym];
      const evd=ev?Math.round((D(ev)-D(today()))/864e5):null;
      return `<div class="row"><div class="top"><span class="sym">${esc(t.sym)}${b}</span><b class="num ${p>=0?'up':'dn'}">${inr(p)} (${((c/t.entry-1)*100).toFixed(1)}%)</b></div>
<div class="mut">एंट्री ${f2(t.entry)} × ${t.qty} · आत्ताचा भाव ${f2(c)}</div><div class="mut">SL ${f2(t.sl)} · टार्गेट ${t.tgt?f2(t.tgt):'-'} · ${esc(t.setup||'')}</div>
<div style="margin-top:4px">दिवस ${held}/${t.plan} · ${left>0?'आणखी '+left+' दिवस (एक्झिट '+addTD(t.date,t.plan)+')':'<b class="y">एक्झिटची वेळ झाली</b>'}</div>
${ts?`<div class="up" style="margin-top:4px">🔒 SL ${f2(ts.v)} वर सरकव: ${esc(ts.why)} <button class="sm" data-id="${t.id}" onclick="applyTrail(this.dataset.id)">लागू करा</button></div>`:''}
${evd!=null&&evd>=0&&evd<=Math.max(14,t.plan*2)?`<div class="y" style="margin-top:4px">📅 रिझल्ट ${ev} (${evd} दिवसांत). होल्डमध्ये धोका!</div>`:''}
<div><button class="sm" data-id="${t.id}" onclick="setPrice(this.dataset.id)">भाव बदला</button><button class="sm" data-id="${t.id}" onclick="setSL(this.dataset.id)">SL बदला</button><button class="sm" data-id="${t.id}" onclick="closeTrade(this.dataset.id)">बंद करा</button><button class="sm" data-id="${t.id}" onclick="delTrade(this.dataset.id)">डिलीट</button></div></div>`;
    }).join('');
    return h;
  }
  h+=weekReport(cl);
  const js=jstats(cl);
  if(!js)return h+'<div class="p empty"><b>अजून बंद ट्रेड नाही</b>ट्रेड बंद केल्यावर इथे जर्नल आणि आकडेवारी दिसेल.</div>';
  h+=`<div class="p"><table><tr><td>एकूण ट्रेड्स</td><td class="num">${js.n}</td></tr><tr><td>विन रेट</td><td class="num"><b>${js.wr.toFixed(0)}%</b> (${js.wins}/${js.n})</td></tr><tr><td>सरासरी नफा / तोटा</td><td class="num"><span class="g">${inr(js.avgW)}</span> / <span class="r">${inr(js.avgL)}</span></td></tr><tr><td>Profit factor</td><td class="num">${js.pf===Infinity?'∞':js.pf.toFixed(2)}</td></tr><tr><td>सरासरी होल्ड</td><td class="num">${js.hold.toFixed(1)} दिवस</td></tr><tr><td>एकूण नेट (चार्जेस नंतर)</td><td class="num"><b class="${js.net>=0?'g':'r'}">${inr(js.net)}</b></td></tr></table>
<div class="lbl">सेटअपनुसार</div><table>${Object.entries(js.by).map(([k,v])=>`<tr><td>${esc(k)}</td><td>${v.n} ट्रेड</td><td>${(v.w/v.n*100).toFixed(0)}% विन</td><td class="num ${v.net>=0?'g':'r'}">${inr(v.net)}</td></tr>`).join('')}</table></div>`;
  h+=cl.slice().reverse().map(t=>`<div class="row"><div class="top"><span class="sym">${esc(t.sym)}</span><b class="num ${t.net>=0?'up':'dn'}">${inr(t.net)} (${t.pct.toFixed(1)}%)</b></div><div class="mut">${t.date} → ${t.exitDate} · ${f2(t.entry)} → ${f2(t.exit)} × ${t.qty} · ${esc(t.setup||'')}</div>${t.reason?`<div class="mut">कारण: ${esc(t.reason)}</div>`:''}${t.mistake?`<div>📝 ${esc(t.mistake)}</div>`:''}</div>`).join('');
  return h;
}
function closeTrade(id){
  const t=tr(id);if(!t)return;
  modal(`<b style="font-size:16px">${esc(t.sym)} बंद करा</b><label style="margin-top:10px">एक्झिट भाव<input id="cx" type="number" step="any" inputmode="decimal" value="${r2(curP(t))}"></label><label style="margin-top:8px">चूक / शिकवण (बोलूनही सांगता येतं)<textarea id="cn" rows="3" placeholder="उदा. SL हलवला, घाई केली…"></textarea></label><div class="grid2"><button class="btn sec2" onclick="dictate('cn')">🎤 मराठीत बोल</button><button class="btn sec2" onclick="modalClose()">रद्द</button></div><button class="btn" data-id="${t.id}" onclick="doClose(this.dataset.id)">ट्रेड बंद करा</button>`);
}
function doClose(id){
  const t=tr(id);if(!t)return;
  const ex=parseFloat($('cx').value);if(!(ex>0)){toast('एक्झिट भाव बरोबर टाक');return}
  const note=($('cn').value||'').trim();
  t.status='closed';t.exit=ex;t.exitDate=today();t.mistake=note;
  t.net=(ex-t.entry)*t.qty-charges(t.entry,ex,t.qty);t.pct=(ex/t.entry-1)*100;
  save();modalClose();toast('ट्रेड बंद: '+inr(t.net));render();
}
