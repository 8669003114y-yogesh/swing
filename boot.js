/* ===== सुरुवात ===== */
render();
loadRemote(true).then(()=>setTimeout(ensureHist,2500));
setInterval(()=>{if(!document.hidden)loadRemote(true)},300000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&R.updated&&Date.now()-Date.parse(R.updated)>300000)loadRemote(true)});
if(typeof navigator!=='undefined'&&'serviceWorker' in navigator&&/^https?:/.test(location.protocol))navigator.serviceWorker.register('sw.js').catch(()=>{});
