const lengths=['Whole','Half','Quarter','Eighth','16th','32nd','64th'];
function chooseLength(i){
  state.defaultDuration=32/2**i;setTool('draw');syncLength();
  showToast(lengths[i]+' note · draw a tile');
}
function syncLength(){
 const el=byId('drawLength'),i=Math.log2(32/state.defaultDuration);
 if(el)el.value=Number.isInteger(i)&&i>=0&&i<7?String(i):'custom';
}
function loopSpan(){
 const total=getTotalTicks();
 const a=Math.min(total-1,Math.max(0,Number.isFinite(state.loopA)?state.loopA:0));
 const b=Math.max(a+1,Math.min(total,Number.isFinite(state.loopB)?state.loopB:total));
 return [a,b]
}
function wrapTime(t){
 if(!state.loopEnabled)return t;
 const [a,b]=loopSpan();return t<a?a:a+(t-a)%(b-a)
}
function paintLoop(){
 const on=state.loopEnabled===true;
 byId('btnLoop').setAttribute('aria-pressed',on);
 byId('btnLoop').classList.toggle('btn-active-orange',on);
 const [a,b]=loopSpan();
 const hint=byId('loopInfo');hint.hidden=!on;hint.style.display=on?'':'none';
 if(on)hint.textContent='A '+clockText(a*msPerTick())+'   B '+clockText(b*msPerTick());
 for(const [id,t] of [['A',a],['B',b]]){
  const x=68+t*state.tickWidth;
  for(const prefix of ['loopLine','loopGrip']){
    const el=byId(prefix+id);el.hidden=!on;el.style.left=(x-(prefix==='loopLine'?1:0))+'px'
  }
  const g=byId('loopGrip'+id);
  g.title=(id==='A'?'Loop start':'Loop end')+' · '+clockText(t*msPerTick())+' · Drag or use arrow keys';
  g.setAttribute('aria-valuenow',t);g.setAttribute('aria-valuemax',getTotalTicks());
 }
 const band=byId('loopBand');band.hidden=!on;band.style.left=(68+a*state.tickWidth)+'px';band.style.width=(b-a)*state.tickWidth+'px';
 paintSheetLoop()
}
function paintSheetLoop(){
 const line=byId('sheetPlayheadLine');if(!line||!sheetBars.length)return;
 loopSpan().forEach((t,j)=>{
 let mark=byId('sheetLoop'+j);
 if(!mark){mark=line.cloneNode(false);mark.id='sheetLoop'+j;mark.setAttribute('stroke',j?'#ec4899':'#0891b2');mark.style.pointerEvents='none';line.before(mark)}
 const k=t/getTicksPerBar(),i=Math.max(0,Math.min(sheetBars.length-1,j?Math.ceil(k)-1:Math.floor(k))),bar=sheetBars[i];
 mark.style.display=state.loopEnabled&&bar?'':'none';if(!bar)return;
 const x=bar.x+(bar.to-bar.x)*(k-i);
 for(const n of [1,2]){mark.setAttribute('x'+n,x);mark.setAttribute('y'+n,n===1?bar.top:bar.bottom)}
 })
}
function changeEdge(id,t){
 const [a,b]=loopSpan();
 if(id==='A')state.loopA=Math.max(0,Math.min(b-1,t));
 else state.loopB=Math.min(getTotalTicks(),Math.max(a+1,t));
 paintLoop()
}
function loopPanel(){
 const [a,b]=loopSpan(),ms=msPerTick();
 panel('Loop range','<p>Drag A and B in the ruler or enter times in seconds. Hold Alt while dragging for finer timing.</p><form id="abForm"><label>Start A <input type="number" step="any" min="0" required id="abStart"></label> <label>End B <input type="number" step="any" min="0" required id="abEnd"></label><p id="abError"></p><button type="button" class="btn" id="abFull">Full score</button> <button class="btn btn-primary">Apply loop</button></form>');
 const x=byId('abStart'),y=byId('abEnd');x.value=(a*ms/1000).toFixed(4);y.value=(b*ms/1000).toFixed(4);
 byId('abFull').onclick=()=>{x.value=0;y.value=getTotalTicks()*ms/1000};
 byId('abForm').onsubmit=e=>{
 e.preventDefault();const l=+x.value*1000/ms,r=+y.value*1000/ms;
 if(r-l<.998||r>getTotalTicks()+.002){byId('abError').textContent='Choose at least one 32nd note within the score.';return}
 state.loopFull=true;state.loopA=l;state.loopB=Math.abs(r-getTotalTicks())<.002?null:r;state.loopEnabled=true;byId('studioDialog').close();loopChanged()
 }
}
function loopChanged(){
 if(state.loopEnabled){const [a,b]=loopSpan();if(state.playheadTick<a||state.playheadTick>=b)state.playheadTick=a}
 if(state.isPlaying)resetClock();paintLoop();updateTransportUI();updateSheetPlayhead();saveProjectToStorage();
 for(const b of byId('commands').children)if(b.textContent==='Loop')b.setAttribute('aria-pressed',state.loopEnabled)
}
function initMarkers(){
 byId('loopInfo').onclick=loopPanel;
 const menu=byId('drawLength');
 lengths.forEach((l,i)=>menu.add(new Option((i+1)+' · '+l,i)));menu.onchange=()=>{chooseLength(+menu.value);menu.blur()};syncLength();
 for(const id of ['A','B']){
  const el=byId('loopGrip'+id),sc=byId('rollScrollArea');let offset=0,pointer=null;
  el.onpointerdown=e=>{if(e.button!==0)return;e.preventDefault();e.stopPropagation();pointer=e.pointerId;offset=e.clientX-byId('gridCanvas').getBoundingClientRect().left-loopSpan()[id==='A'?0:1]*state.tickWidth;el.setPointerCapture(pointer);beginScrub()};
  el.onpointermove=e=>{
   if(pointer!==e.pointerId)return;
   const box=sc.getBoundingClientRect();
   if(e.clientX>box.right-22)sc.scrollLeft+=14;else if(e.clientX<box.left+85)sc.scrollLeft-=14;
   const t=(e.clientX-offset-byId('gridCanvas').getBoundingClientRect().left)/state.tickWidth;
   const step=e.altKey?.01:(state.snap||.125);
   changeEdge(id,Math.round(t/step)*step)
  };
  el.onlostpointercapture=el.onpointercancel=el.onpointerup=e=>{if(pointer!==e.pointerId)return;pointer=null;loopChanged();finishScrub()};
  el.onkeydown=e=>{if(!['ArrowLeft','ArrowRight'].includes(e.key))return;e.preventDefault();e.stopPropagation();changeEdge(id,loopSpan()[id==='A'?0:1]+(e.key==='ArrowRight'?1:-1)*(state.snap||1));loopChanged()}
 }
}
