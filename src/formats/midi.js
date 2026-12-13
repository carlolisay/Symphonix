function exportMidiFile(){
  const chars=s=>Array.from(new TextEncoder().encode(s)),u16=n=>[n>>8,n&255],u32=n=>[...u16(n>>>16),...u16(n)];
  function vlq(n){let out=[n&127];while(n>>>=7)out.unshift(128|(n&127));return out}
  const file=[...chars('MThd'),...u32(6),0,1,...u16(state.voices.length),...u16(480)];
  state.voices.forEach((v,i)=>{
    const channel=v.inst==='beatbox'?9:(i%15>=9?i%15+1:i%15);
    const name=chars(v.name),us=Math.round(60000000/state.bpm),[num,den]=state.timeSig.split('/').map(Number);
    const track=[0,255,3,...vlq(name.length),...name];
    if(i===0)track.push(0,255,81,3,us>>16,(us>>8)&255,us&255,0,255,88,4,num,Math.log2(den),den===8?36:24,8,0,255,89,2,getKeyDef().fifths&255,+(getKeyDef().mode==='min'));
    track.push(0,192|channel,({piano:0,acoustic_guitar:24,electric_guitar:27,beatbox:0,vocal_ooh:53})[v.inst]??52,0,176|channel,7,Math.round(v.volume*127));
    const events=[];
    for(const n of state.notes.filter(n=>n.voiceId===v.id)){
      const t=Math.round(n.start*60);
      events.push([t,1,n.midi],[Math.max(t+1,Math.round((n.start+n.duration)*60)),0,n.midi])
    }
    let last=0;
    events.sort((a,b)=>a[0]-b[0]||a[1]-b[1]).forEach(([t,on,m])=>{
      track.push(...vlq(t-last),(on?144:128)|channel,m,on?92:0);last=t;
    });
    track.push(...vlq(Math.max(0,getTotalTicks()*60-last)),255,47,0);
    file.push(...chars('MTrk'),...u32(track.length));for(const b of track)file.push(b)
  });
  downloadTextFile((state.title||'Score')+'.mid',new Uint8Array(file),'audio/midi');showToast('MIDI exported')
}
