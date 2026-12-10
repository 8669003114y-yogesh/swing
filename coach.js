/* ===== मराठी आवाज, आवाजात लिहिणं, WhatsApp शेअर कार्ड, AI कोच ===== */

/* ---------- आवाज ---------- */
function speakBrief(){
  if(typeof window==='undefined'||!('speechSynthesis' in window)){toast('हा ब्राउझर आवाजाला सपोर्ट करत नाही');return}
  const ss=window.speechSynthesis;
  if(ss.speaking){ss.cancel();return}
  const a=A(),sg=a.filter(x=>x.sig&&x.sig.grade!=='C').sort((p,q)=>q.sig.score-p.sig.score).slice(0,3);
  const lt={g:'हिरवा',y:'पिवळा',r:'लाल',n:'अनिश्चित'}[MK?MK.light:'n'];
  let t=`नमस्कार. आजचा मार्केट लाईट ${lt} आहे. `;
  if(MK&&MK.light==='r')t+='नवे ट्रेड टाळा. ';
  if(!sg.length)t+='आज चांगला सिग्नल नाही.';
  else{
    t+=`आज ${sg.length} चांगले सिग्नल आहेत. `;
    sg.forEach((x,i)=>{const g=x.sig;t+=`${i+1}. ${x.sym}, ग्रेड ${g.grade}. एंट्री ${Math.round(g.entry)}, स्टॉपलॉस ${Math.round(g.sl)}, टार्गेट ${Math.round(g.tgt)}. `});
  }
  const open=S.trades.filter(q=>q.status==='open');
  if(open.length)t+=`तुझे ${open.length} ट्रेड ओपन आहेत.`;
  t+=' हा फक्त अभ्यासासाठी आहे, गुंतवणूक सल्ला नाही.';
  const u=new SpeechSynthesisUtterance(t);
  u.lang='mr-IN';
  const vs=ss.getVoices?ss.getVoices():[];
  const v=vs.find(q=>/^mr/i.test(q.lang))||vs.find(q=>/^hi/i.test(q.lang));
  if(v){u.voice=v;u.lang=v.lang}
  u.rate=0.95;
  ss.cancel();ss.speak(u);toast('ऐका… (पुन्हा दाबलं तर थांबेल)');
}
function dictate(id){
  const SR=typeof window!=='undefined'&&(window.SpeechRecognition||window.webkitSpeechRecognition);
  if(!SR){toast('या ब्राउझरमध्ये आवाजातून लिहिणं चालत नाही');return}
  const r=new SR();r.lang='mr-IN';r.interimResults=false;
  r.onresult=e=>{const t=e.results[0][0].transcript,el=$(id);if(el)el.value=(el.value?el.value+' ':'')+t};
  r.onerror=()=>toast('ऐकू आलं नाही, पुन्हा प्रयत्न कर');
  r.start();toast('बोल…');
}

/* ---------- WhatsApp शेअर कार्ड ---------- */
function wrapText(c,txt,x,y,maxW,lh){
  const words=txt.split(' ');let line='';
  words.forEach(w=>{const t=line?line+' '+w:w;if(c.measureText(t).width>maxW&&line){c.fillText(line,x,y);line=w;y+=lh}else line=t});
  if(line){c.fillText(line,x,y);y+=lh}
  return y;
}
async function shareSig(sym){
  const x=A().find(a=>a.sym===sym);if(!x||!x.sig)return;
  const g=x.sig,cv=document.createElement('canvas');cv.width=1080;cv.height=1350;
  const c=cv.getContext('2d');if(!c){toast('इमेज बनवता आली नाही');return}
  const light=S.theme==='light';
  const bg=light?'#eef1f6':'#0b111d',card=light?'#ffffff':'#18233a',tx=light?'#101827':'#eaf0fa',mu=light?'#5a6780':'#8996b0';
  c.fillStyle=bg;c.fillRect(0,0,1080,1350);
  c.fillStyle='#f5a524';c.fillRect(0,0,1080,14);
  const F_='system-ui,"Noto Sans Devanagari",sans-serif';
  c.fillStyle=mu;c.font='600 34px '+F_;c.fillText('Nifty Swing · आजचा सिग्नल · '+x.last.d,60,90);
  c.fillStyle=tx;c.font='800 120px '+F_;c.fillText(sym,60,230);
  const gc=g.grade==='A'?'#22c58b':g.grade==='B'?'#f5a524':'#8996b0';
  c.fillStyle=gc;c.beginPath();c.roundRect?c.roundRect(60+c.measureText(sym).width+30,140,110,110,24):c.rect(60+c.measureText(sym).width+30,140,110,110);c.fill();
  c.fillStyle='#06150f';c.font='800 80px '+F_;c.textAlign='center';c.fillText(g.grade,60+c.measureText(sym).width+30+55,222);c.textAlign='left';
  c.fillStyle=mu;c.font='500 36px '+F_;c.fillText(((R.meta[sym]&&R.meta[sym].n)||x.sector).slice(0,38),60,290);
  /* स्पार्कलाइन */
  const cl=x.candles.slice(-40).map(k=>k.c),lo=Math.min(...cl),hi=Math.max(...cl);
  c.strokeStyle='#22c58b';c.lineWidth=6;c.beginPath();
  cl.forEach((v,i)=>{const px=60+i/(cl.length-1)*960,py=470-(v-lo)/((hi-lo)||1)*120;i?c.lineTo(px,py):c.moveTo(px,py)});c.stroke();
  const boxes=[['एंट्री',f2(g.entry),tx],['SL',f2(g.sl),'#f0586b'],['टार्गेट',f2(g.tgt),'#22c58b'],['R:R','1:'+g.rr.toFixed(1),tx]];
  boxes.forEach((b,i)=>{
    const bx=60+i*240;c.fillStyle=card;c.fillRect(bx,540,225,150);
    c.fillStyle=mu;c.font='500 30px '+F_;c.fillText(b[0],bx+20,590);
    c.fillStyle=b[2];c.font='700 40px '+F_;c.fillText(b[1],bx+20,654);
  });
  c.fillStyle=tx;c.font='600 38px '+F_;c.fillText(sigQtyTxt(g)+' · स्कोअर '+g.score,60,770);
  c.fillStyle=mu;c.font='500 34px '+F_;
  let y=wrapText(c,'कारण: '+g.why.join(' · '),60,840,960,48);
  if(g.warn.length){c.fillStyle='#f5a524';y=wrapText(c,'⚠ '+g.warn.join(' · '),60,y+10,960,48)}
  const d=typeof dnaFor==='function'?dnaFor(x):null;
  if(d){c.fillStyle=mu;wrapText(c,`📊 इतिहासात ${d.a.n} सेटअप: 10 दिवसांत सरासरी ${sg1(d.a.r10)}, टार्गेट ${d.a.T.toFixed(0)}%, SL ${d.a.S.toFixed(0)}%`,60,y+20,960,46)}
  c.fillStyle=mu;c.font='500 28px '+F_;c.fillText('फक्त अभ्यासासाठी, गुंतवणूक सल्ला नाही.',60,1290);
  const text=`${sym} (ग्रेड ${g.grade}) एंट्री ${f2(g.entry)}, SL ${f2(g.sl)}, टार्गेट ${f2(g.tgt)}, R:R 1:${g.rr.toFixed(1)}. फक्त अभ्यासासाठी.`;
  cv.toBlob(async blob=>{
    if(!blob){toast('इमेज बनवता आली नाही');return}
    const file=new File([blob],'signal_'+sym+'.png',{type:'image/png'});
    try{
      if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],text});return}
    }catch(e){if(e&&e.name==='AbortError')return}
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='signal_'+sym+'.png';a.click();
    toast('इमेज डाउनलोड झाली, WhatsApp मध्ये पाठव');
  },'image/png');
}

/* ---------- AI कोच ---------- */
let CH=[],COACHING=false;
const COACH_Q=['आज कोणता सेक्टर मजबूत आहे?','आज सगळ्यात चांगला सिग्नल कोणता आणि का?','माझ्या ट्रेडिंगमध्ये कोणत्या चुका आहेत?','आज नवा ट्रेड घ्यावा का?'];
function coachCtx(){
  const a=A(),cl=S.trades.filter(t=>t.status==='closed'),js=jstats(cl);
  const sec={};a.forEach(x=>{(sec[x.sector]=sec[x.sector]||{s:0,n:0,b:0});sec[x.sector].s+=x.chg;sec[x.sector].n++;if(x.strength>=1)sec[x.sector].b++});
  return JSON.stringify({
    तारीख:today(),
    मार्केट_लाईट:MK?{रंग:MK.light,अटी:MK.items.map(i=>(i.ok?'✓ ':'✗ ')+i.t)}:null,
    सिग्नल्स:a.filter(x=>x.sig).sort((p,q)=>q.sig.score-p.sig.score).slice(0,8).map(x=>({स्टॉक:x.sym,ग्रेड:x.sig.grade,स्कोअर:x.sig.score,एंट्री:r2(x.sig.entry),SL:r2(x.sig.sl),टार्गेट:r2(x.sig.tgt),RR:r2(x.sig.rr),कारणे:x.sig.why,इशारे:x.sig.warn})),
    सेक्टर:Object.entries(sec).map(([k,v])=>({सेक्टर:k,सरासरी_बदल:r2(v.s/v.n),ब्रेकआउट:v.b})).sort((p,q)=>q.सरासरी_बदल-p.सरासरी_बदल).slice(0,8),
    ओपन_ट्रेड:S.trades.filter(t=>t.status==='open').map(t=>({स्टॉक:t.sym,एंट्री:t.entry,SL:t.sl,टार्गेट:t.tgt,भाव:r2(curP(t))})),
    जर्नल:js?{ट्रेड:js.n,विन_रेट:Math.round(js.wr),नेट:Math.round(js.net),चुका:cl.filter(t=>t.mistake).slice(-8).map(t=>t.sym+': '+t.mistake)}:null,
    भांडवल:S.settings.capital,रिस्क_टक्का:S.settings.riskPct
  });
}
function coachScroll(){window.scrollTo(0,document.body.scrollHeight)}
function vCoach(){
  let h=`<div class="p"><b>मराठी ट्रेडिंग कोच (AI)</b><div class="mut">तुझ्या ॲपमधला डेटा (सिग्नल्स, मार्केट लाईट, ट्रेड्स, जर्नल) वाचून मराठीत उत्तर देतो. फक्त शिकण्यासाठी, गुंतवणूक सल्ला नाही.</div></div>`;
  if(!S.coachKey)return h+`<div class="p"><div>कोच वापरायला Claude API की लागते. ती सेटिंग्जमध्ये टाक. ती फक्त तुझ्या फोनमध्ये साठते आणि प्रत्येक प्रश्नाला थोडे पैसे लागतात.</div><button class="btn" onclick="go('data')">सेटिंग्जमध्ये जा</button></div>`;
  h+=`<div class="chat">${CH.map(m=>`<div class="msg ${m.r==='user'?'u':'a'}">${esc(m.c).replace(/\n/g,'<br>')}</div>`).join('')}${COACHING?'<div class="msg a">विचार करतोय…</div>':''}</div>`;
  if(!CH.length)h+=`<div class="chips">${COACH_Q.map((q,i)=>`<span class="chip" onclick="askCoach(COACH_Q[${i}])">${q}</span>`).join('')}</div>`;
  h+=`<div class="grid2" style="grid-template-columns:1fr auto"><input id="cq" placeholder="मराठीत प्रश्न विचार…" onkeydown="if(event.key==='Enter')askCoach($('cq').value)"><button class="sm" style="margin:0" onclick="dictate('cq')">🎤</button></div><button class="btn" ${COACHING?'disabled':''} onclick="askCoach($('cq').value)">विचार</button>`;
  return h;
}
async function askCoach(q){
  q=(q||'').trim();if(!q||COACHING||!S.coachKey)return;
  CH.push({r:'user',c:q});COACHING=true;render();
  try{
    const res=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':S.coachKey,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({
      model:'claude-haiku-5-5',max_tokens:700,
      system:'तू मराठीत बोलणारा स्विंग ट्रेडिंग शिकवणारा कोच आहेस. वापरकर्ता 5-10 दिवसांच्या होल्डचे Nifty स्टॉक्स ट्रेड करतो. फक्त खाली दिलेला ॲप डेटा वापर, आकडे स्वतः बनवू नकोस. नफ्याची हमी देऊ नकोस, रिस्क आणि SL ची आठवण करून दे. उत्तर सोपं, छोटं (जास्तीत जास्त 8-10 ओळी) आणि मराठीत दे. हा गुंतवणूक सल्ला नाही हे गरज असेल तेव्हा सांग.\nॲप डेटा: '+coachCtx(),
      messages:CH.map(m=>({role:m.r,content:m.c}))
    })});
    const j=await res.json();
    if(!res.ok)throw new Error((j&&j.error&&j.error.message)||('त्रुटी '+res.status));
    CH.push({r:'assistant',c:(j.content&&j.content[0]&&j.content[0].text)||'उत्तर मिळालं नाही.'});
  }catch(e){
    CH.pop();
    toast('कोच: '+(/401|authentication|invalid x-api-key/i.test(e.message)?'API की चुकीची आहे':e.message));
  }
  COACHING=false;if(TAB==='tools'&&TS==='coach'){render();coachScroll()}
}
