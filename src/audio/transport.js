function clockText(value){
  const m=Math.max(0,Math.round(value));
  return [Math.floor(m/60000),Math.floor(m/1000)%60].map(x=>String(x).padStart(2,'0')).join(':')+'.'+String(m%1000).padStart(3,'0')
}
function audioOutput(ctx){
  if(ctx!==synth.ctx)return ctx.destination;
  if(!liveBus){liveBus=ctx.createGain();liveBus.connect(synth.ctx.destination)}
  return liveBus
}
function muteBus(){
  if(!liveBus)return;
  const old=liveBus,t=synth.ctx.currentTime;
  old.gain.setTargetAtTime(0,t,.003);setTimeout(()=>old.disconnect(),35);liveBus=null
}
function positionRoll(){
  const px=state.playheadTick*state.tickWidth;
  byId('rollLine').style.transform=byId('rulerNeedle').style.transform='translate3d('+px+'px,0,0)';
}
function followRoll(){if(!prefs.follow)return;
  const sc=byId('rollScrollArea'),x=state.playheadTick*state.tickWidth;
  if(sc.clientWidth>90&&(x<sc.scrollLeft||x>sc.scrollLeft+sc.clientWidth-82))sc.scrollLeft=Math.max(0,x-20)
}
function beginScrub(){
  resumeAfterScrub=state.isPlaying;
  if(state.isPlaying)pausePlayback()
}
function finishScrub(){
  if(resumeAfterScrub&&state.playheadTick<getTotalTicks())beginPlay();
  resumeAfterScrub=false
}
function seekMs(ms,reveal=false){
  if(!Number.isFinite(ms))return;
  const old=getRegionIndexAtTick(state.playheadTick);
  state.playheadTick=Math.min(getTotalTicks(),Math.max(0,Math.round(ms)/msPerTick()));
  if(state.isPlaying)resetClock();
  if(old!==getRegionIndexAtTick(state.playheadTick))drawKeysCanvas();
  updateTransportUI();updateSheetPlayhead(reveal);
  if(reveal)followRoll()
}
function stepMs(delta){seekMs(Math.round(state.playheadTick*msPerTick())+delta,true)}
function timePanel(){
  const now=Math.round(state.playheadTick*msPerTick());
  panel('Go to time','<p>Enter elapsed milliseconds from the start of this arrangement. The note grid stays unchanged.</p><form id="timeBox"><button type="button" class="btn" id="earlier">−1 ms</button><input aria-label="Elapsed milliseconds" id="msValue" type="number" min="0" step="1" required><button type="button" class="btn" id="later">+1 ms</button><button class="btn btn-primary">Go</button></form><div class="actions"><span id="timePreview"></span><small id="timeEnd"></small></div>');
  const input=byId('msValue');input.max=endMs();input.value=now;
  input.oninput=()=>{byId('timePreview').textContent=clockText(+input.value);};
  byId('timeEnd').textContent='of '+clockText(endMs())+' · '+endMs()+' ms';
  byId('earlier').onclick=()=>{input.stepDown();input.oninput()};
  byId('later').onclick=()=>{input.stepUp();input.oninput()};
  byId('timeBox').onsubmit=e=>{e.preventDefault();byId('studioDialog').close();seekMs(+input.value,true)};
  input.oninput();input.select()
}
function resetClock(){
 if(state.loopEnabled){const [a,b]=loopSpan();if(state.playheadTick<a||state.playheadTick>=b)state.playheadTick=a}
  panUntil=0;
  muteBus();
  originTime=synth.ctx.currentTime;originTick=queuedThrough=state.playheadTick;
  if(originTick<getTotalTicks())queueAudio(originTick,true)
}
function queueAudio(cursor,chase=false){
  const total=getTotalTicks(),rate=1000/msPerTick();
  if(cursor>queuedThrough+.1*rate){queuedThrough=cursor;chase=true}
  const end=state.loopEnabled?cursor+.085*rate:Math.min(total,cursor+.085*rate);
  const [a,b]=state.loopEnabled?loopSpan():[0,total],len=b-a;
  while(queuedThrough<end){
    const round=Math.floor((queuedThrough-a)/len+1e-10);
    const from=Math.max(a,queuedThrough-round*len),until=Math.min(end,b+round*len);
    if(until<=queuedThrough)break;
    scheduleNotesInRange(from,Math.min(b,until-round*len),originTime+(queuedThrough-originTick)/rate,chase||Math.abs(from-a)<1e-7);
    queuedThrough=until;chase=false
  }
}
      function isVoiceAudible(voice) {
        const anySolo = state.voices.some(v => v.solo);
        if (anySolo) return Boolean(voice.solo);
        return !voice.mute;
      }

      function togglePlayPause() {
if(counting){stopPlayback(false);return}
        if (state.isPlaying) {
          pausePlayback();
        } else {
          startPlayback();
        }
      }

      function startPlayback() {
        const ctx=synth.ensureContext();if(!ctx)return showToast('Audio unavailable');
        if(state.isPlaying||counting)return;
        if(countIn){
          const sec=60/state.bpm*beatTicks()/8,n=getTicksPerBar()/beatTicks();
          let i=0;
          function lead(){
            if(i>=n){counting=0;beginPlay();return}
            clickBeat(ctx,ctx.currentTime,i===0);byId('posReadout').textContent='Count '+(++i)+' / '+n;
            counting=setTimeout(lead,sec*1000);
          }
          lead();return;
        }
        beginPlay();
      }
      function beginPlay(){
        if (state.playheadTick >= getTotalTicks()) state.playheadTick = 0;
        state.isPlaying = true;
resetClock();
        updateTransportUI();
        playbackRaf = requestAnimationFrame(playbackStep);
      }

      function pausePlayback() {
state.isPlaying=false;muteBus();
        if (playbackRaf) cancelAnimationFrame(playbackRaf);
        playbackRaf = null;
        updateTransportUI();
        drawAllCanvases();
        updateSheetPlayhead();
      }

function stopPlayback(resetToZero=true){clearTimeout(counting);counting=0;
state.isPlaying=false;resumeAfterScrub=false;muteBus();
        if (playbackRaf) cancelAnimationFrame(playbackRaf);
        playbackRaf = null;
        if (resetToZero) state.playheadTick = 0;
        updateTransportUI();
        drawAllCanvases();
        updateSheetPlayhead();
      }

      function rewindPlayback(toStart = false) {
        const tpb = getTicksPerBar();
        if (toStart || state.playheadTick <= 0) {
          state.playheadTick = 0;
        } else {
          const currentBarStart = Math.floor(state.playheadTick / tpb) * tpb;
          state.playheadTick = (state.playheadTick - currentBarStart) > 1
            ? currentBarStart
            : Math.max(0, currentBarStart - tpb);
        }
if(state.isPlaying)resetClock();updateTransportUI();
        drawAllCanvases();
        updateSheetPlayhead();
      }

function playbackStep(){
  if(!state.isPlaying)return;
  const cursor=originTick+Math.max(0,synth.ctx.currentTime-originTime)*1000/msPerTick(),total=getTotalTicks();
  if(cursor>=total&&!state.loopEnabled){stopPlayback();return}
  const old=getRegionIndexAtTick(state.playheadTick);
  state.playheadTick=wrapTime(cursor);
  queueAudio(cursor);
  if(old!==getRegionIndexAtTick(state.playheadTick))drawKeysCanvas();
  updateTransportUI();if(performance.now()>=panUntil){followRoll();updateSheetPlayhead(true)}else updateSheetPlayhead();
  playbackRaf=requestAnimationFrame(playbackStep)
}
function scheduleNotesInRange(fromTick,toTick,now,chase){

        const ctx = synth.ctx;
        if (!ctx) return;
        const secPerTick = (60 / state.bpm) / 8;

        if(metro){
          const step=beatTicks();
          for(let t=Math.ceil(fromTick/step)*step;t<Math.min(toTick,getTotalTicks());t+=step)clickBeat(ctx,now+(t-fromTick)*secPerTick,t%getTicksPerBar()===0)
        }
        for (let i = 0; i < state.notes.length; i++) {
          const n = state.notes[i];
if((n.start>=fromTick&&n.start<toTick)||(chase&&n.start<fromTick&&n.start+n.duration>fromTick)){
            const v = state.voices.find(x => x.id === n.voiceId);
            if (!v || !isVoiceAudible(v)) continue;
            const offsetSec = Math.max(0, (n.start - fromTick) * secPerTick);
if(n.start<fromTick&&v.inst==='beatbox')continue;
            const duration=Math.min(state.loopEnabled?loopSpan()[1]:getTotalTicks(),n.start+n.duration)-Math.max(fromTick,n.start);
            if(duration>0)synth.triggerNote(ctx,synth.noiseBuffer,v,n.midi,Math.max(ctx.currentTime,now+offsetSec),duration*secPerTick);
          }
        }
      }

      function updateTransportUI() {
        const btn = document.getElementById('btnPlayPause');
        if (btn) {
          btn.classList.toggle('playing', state.isPlaying);
          btn.innerHTML = state.isPlaying
            ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"></rect><rect x="14" y="4" width="4" height="16" rx="1"></rect></svg>'
            : '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="6 4 20 12 6 20 6 4"></polygon></svg>';
        }
        const loopBtn = document.getElementById('btnLoop');
        if (loopBtn) {
          loopBtn.classList.toggle('btn-active-orange', state.loopEnabled);
        }
        const readout=byId('posReadout');
        readout.textContent=clockText(state.playheadTick*msPerTick());
        readout.title='Go to time · '+formatTickPosition(state.playheadTick)+' · '+Math.round(state.playheadTick*msPerTick())+' ms';
        positionRoll();

        syncActiveRegionKeyUI();
updateChord();
      }

      let lastActiveRegionKey = 'C_maj';
