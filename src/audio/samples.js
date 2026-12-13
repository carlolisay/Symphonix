function beatTicks(){return state.timeSig==='6/8'?12:8}
function clickBeat(ctx,t,accent){
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.frequency.value=accent?1450:940;
  g.gain.setValueAtTime(accent?.22:.14,t);g.gain.exponentialRampToValueAtTime(.0001,t+.055);
  o.connect(g).connect(audioOutput(ctx));o.start(t);o.stop(t+.06)
}
const buffers=new WeakMap();
function playSample(ctx,s,midi,t,d,vol){
  let buf=buffers.get(s);
  if(!buf){
    const bytes=Uint8Array.from(atob(s.pcm),c=>c.charCodeAt(0)),pcm=new Int16Array(bytes.buffer);
    buf=ctx.createBuffer(1,pcm.length,16000);
    buf.copyToChannel(Float32Array.from(pcm,x=>x/32768),0);buffers.set(s,buf)
  }
  const source=ctx.createBufferSource(),gain=ctx.createGain();
  source.buffer=buf;source.playbackRate.value=2**((midi-s.root)/12);
  source.loop=true;source.loopStart=buf.duration*.28;source.loopEnd=buf.duration*.83;
  gain.gain.setValueAtTime(0,t);gain.gain.linearRampToValueAtTime(.32*vol,t+Math.min(.035,d/2));
  gain.gain.setValueAtTime(.32*vol,t+d);gain.gain.linearRampToValueAtTime(0,t+d+.09);
  source.connect(gain).connect(audioOutput(ctx));source.start(t);source.stop(t+d+.1)
}
function samplePanel(){
  const v=state.voices.find(x=>x.id===state.activeVoiceId);
  if(!v)return;
  panel('Sampled voice · '+v.name,'<p>Load a clean recording of one sustained vowel. Trim silence first. Choose the pitch you sang so other notes play in tune. The first four seconds are saved in the project and used in WAV exports.</p><label>Recorded pitch <select id="rootPitch"></select></label><p><input type="file" id="recording" accept="audio/*"></p><p id="audioMsg"></p><div class="actions"></div>');
  for(let j=21;j<=108;j++)byId('rootPitch').add(new Option(midiToName(j),j,false,j===(v.sample?.root||60)));
  const area=byId('dialogBody').querySelector('.actions');
  if(v.sample){
    byId('audioMsg').textContent='Current recording · '+v.sample.name;
    action(area,'Preview',()=>synth.previewNote({...v,inst:'sample'},v.sample.root,16));
    action(area,'Remove recording',()=>{pushUndo();delete v.sample;v.inst='vocal_aah';commit();samplePanel()});
  }
  action(area,'Use recording',async()=>{
    const f=byId('recording').files[0],msg=byId('audioMsg'),root=+byId('rootPitch').value;
    if(!f){msg.textContent='Select an audio file first.';return}
    try{
      const ctx=synth.ensureContext(),audio=await ctx.decodeAudioData(await f.arrayBuffer());
      const size=Math.floor(Math.min(audio.duration,4)*16000);
      if(size<1600)throw Error();
      const off=new OfflineAudioContext(1,size,16000),src=off.createBufferSource();
      src.buffer=audio;src.connect(off.destination);src.start();
      const arr=(await off.startRendering()).getChannelData(0);
      let max=0;for(const x of arr)max=Math.max(max,Math.abs(x));if(max<.001)throw Error();
      const bytes=new Uint8Array(Int16Array.from(arr,x=>x/max*30000).buffer);
      let str='';for(const b of bytes)str+=String.fromCharCode(b);
      if(!state.voices.includes(v)||!msg.isConnected)return;
      pushUndo();v.sample={name:f.name,root,pcm:btoa(str)};v.inst='sample';
      commit();samplePanel();synth.previewNote(v,root,12);
    }catch{msg.textContent='Could not decode the recording. Try a non-silent WAV file of at least 0.1 seconds.'}
  })
}
