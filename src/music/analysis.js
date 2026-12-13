function pitchNum(s){
  const m=/^([A-G])([#b]?)(\d)$/.exec(s);
  return m?(+m[3]+1)*12+'C D EF G A B'.indexOf(m[1])+(m[2]==='#'?1:m[2]==='b'?-1:0):NaN
}
function outOfRange(n,v){
  if(!v||v.inst==='beatbox')return false;
  const [lo,hi]=v.range.split(/[–-]/).map(pitchNum);
  return n.midi<lo||n.midi>hi
}
function warningTag(v){
  const count=state.notes.filter(n=>n.voiceId===v.id&&outOfRange(n,v)).length;
  return count?' <strong style="color:#ffda73">⚠ '+count+'</strong>':''
}
function updateAnalysis(){
  const count=state.notes.filter(n=>outOfRange(n,state.voices.find(v=>v.id===n.voiceId))).length;
  byId('rangePill').classList.toggle('warn',!!count);byId('rangePill').textContent=count?count+' out of range':'Range ✓';
  updateChord()
}
const patterns={'':'0,4,7',m:'0,3,7',dim:'0,3,6',aug:'0,4,8',sus2:'0,2,7',sus4:'0,5,7','7':'0,4,7,10',maj7:'0,4,7,11',m7:'0,3,7,10',m7b5:'0,3,6,10',dim7:'0,3,6,9','6':'0,4,7,9',m6:'0,3,7,9',add9:'0,2,4,7','9':'0,2,4,7,10'};
function sounding(t){
  return state.notes.filter(n=>n.start<=t&&n.start+n.duration>t&&state.voices.some(v=>v.id===n.voiceId&&v.inst!=='beatbox')).sort((a,b)=>a.midi-b.midi)
}
function chord(notes,t){
  const names=getKeyDef(getRegionAtTick(t)?.key).useFlats?FLAT_NAMES:SHARP_NAMES;
  const pcs=[...new Set(notes.map(n=>n.midi%12))];
  if(pcs.length<3)return pcs.map(p=>names[p]).join(' + ')||'—';
  for(const root of pcs){
    const intervals=pcs.map(p=>(12+p-root)%12).sort((a,b)=>a-b).join(',');
    const quality=Object.keys(patterns).find(k=>patterns[k]===intervals);
    if(quality!==undefined)return names[root]+quality+(root===pcs[0]?'':'/'+names[pcs[0]])
  }
  return pcs.map(p=>names[p]).join(' · ')
}
function updateChord(){
  const el=byId('liveChord');if(el)el.textContent=chord(sounding(state.playheadTick),state.playheadTick)
}
function jump(t,n){
  byId('studioDialog').close();stopPlayback(false);state.playheadTick=t;
  state.selectedIds.clear();
  if(n){state.activeVoiceId=n.voiceId;state.selectedIds.add(n.id)}
  if(state.viewMode==='sheet')setViewMode('split');
  const sc=byId('rollScrollArea');sc.scrollLeft=Math.max(0,t*state.tickWidth-80);
  if(n)sc.scrollTop=Math.max(0,(MAX_MIDI-n.midi)*state.rowHeight-sc.clientHeight/2);
  commit()
}
function rangeReport(){
  const body=panel('Vocal ranges','<p>Yellow edges mark notes outside the suggested range. Adjust each part for your own singers. Select a note to locate it.</p>');
  for(const v of state.voices.filter(v=>v.inst!=='beatbox')){
    const bad=state.notes.filter(n=>n.voiceId===v.id&&outOfRange(n,v)).sort((a,b)=>a.start-b.start);
    const row=document.createElement('div');row.className='srow';
    row.innerHTML='<span>'+escapeHtml(v.name)+'<small>'+bad.length+' outside range</small></span>';
    const controls=v.range.split(/[–-]/).slice(0,2).map((p,i)=>{
      const sel=document.createElement('select');sel.setAttribute('aria-label',i?'Highest note':'Lowest note');
      for(let j=21;j<=108;j++)sel.add(new Option(midiToName(j),j,false,j===pitchNum(p)));
      row.append(sel);return sel
    });
    action(row,'Apply',()=>{
      if(controls.length!==2||+controls[0].value>+controls[1].value)return alert('Choose a valid low and high note.');
      pushUndo();v.range=controls.map(s=>midiToName(+s.value)).join('–');commit();rangeReport()
    });body.append(row);
    for(const n of bad)action(body,formatTickPosition(n.start)+' · '+midiToName(n.midi),()=>jump(n.start,n))
  }
}
function harmony(){
  const body=panel('Harmony & chords','<p>Includes all pitched parts, even muted ones. Chord names use the sounding pitches and show inversions. Flags are listening suggestions. Voice order follows the template, high to low.</p>');
  const singers=state.voices.filter(v=>v.inst.startsWith('vocal_')||v.inst==='sample');
  const times=[...new Set(state.notes.flatMap(n=>[n.start,n.start+n.duration]))].sort((a,b)=>a-b);
  let prior=[],count=0;
  for(const t of times){
    const notes=sounding(t),parts=singers.map(v=>notes.find(n=>n.voiceId===v.id)?.midi),flags=[];
    if(!notes.length){prior=[];continue}
    for(let i=0;i<parts.length;i++)for(let j=i+1;j<parts.length;j++){
      const a=parts[i],b=parts[j],u=prior[i],v=prior[j],pair=singers[i].short+' / '+singers[j].short;
      if(a==null||b==null)continue;
      if(a<b)flags.push('Crossing · '+pair);
      if(j===i+1&&j<parts.length-1&&a-b>12)flags.push('Wide spacing · '+pair);
      const dist=Math.abs(a-b)%12;
      if((a-u)*(b-v)>0&&Math.abs(u-v)%12===dist&&(dist===0||dist===7))flags.push((dist?'Parallel fifths':'Parallel octaves or unisons')+' · '+pair)
    }
    prior=parts;
    const row=document.createElement('div');row.className='srow';
    action(row,formatTickPosition(t),()=>jump(t,notes[0]));
    const span=document.createElement('span');
    span.innerHTML='<b>'+chord(notes,t)+'</b> &nbsp; '+notes.map(n=>midiToName(n.midi)).join('  ')+'<small style="color:#ffbf83">'+flags.map(escapeHtml).join('<br>')+'</small>';
    row.append(span);body.append(row);count++;
  }
  if(!count)body.append('Draw or import notes to see the chord timeline.')
}
