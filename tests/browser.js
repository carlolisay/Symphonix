async function runBrowserSuite(){
const r=[],ok=(x,l)=>r.push((x?'PASS ':'FAIL ')+l),hit=(id)=>byId(id).click(),tab=t=>[...byId('tabGroup').children].find(b=>b.textContent===t).click();
try{
 document.querySelector('[data-start-template="SATB"]').click();ok(projectId&&state.voices.length===5,'SATB');
 for(const b of byId('tabGroup').children){b.click();ok(byId('commands').children.length,b.textContent)}
 state.bars=2;state.notes=state.voices.map((v,i)=>({id:genId(),voiceId:v.id,midi:[72,67,64,48,36][i],start:0,duration:8,lyric:''}));
 commit();ok(byId('liveChord').textContent==='C','C chord');
 const summary=()=>JSON.stringify(state.notes.map(n=>[n.voiceId,n.midi,n.start,n.duration].join(':')).sort());
 const orig=summary();let output;downloadTextFile=(name,file)=>output=file;
 exportAbcFile();parseAbcNotation(output);ok(orig===summary(),'ABC voices '+summary());
 hit('btnUndo');ok(state.bars===2,'undo');hit('btnRedo');hit('btnUndo');
 const add=(midi,start,duration)=>state.notes.push({id:genId(),voiceId:'soprano',midi,start,duration,lyric:'word'});
 add(76,0,4);add(79,4,12);add(80,28,12);add(95,48,2.5);commit();
 const full=summary();exportMusicXmlFile();ok(output.includes('<chord/>')&&output.includes('<backup>'),'chord/backup');parseMusicXml(output);ok(full===summary(),'XML '+summary());
 exportMidiFile();ok(output[0]===77,'MIDI header');parseMidiBinary(output.buffer);ok(full===summary(),'MIDI '+summary());
 hit('liveChord');ok(byId('studioDialog').open,'analysis');hit('dismiss');hit('rangePill');ok(byId('rangePill').classList.contains('warn'),'ranges');hit('dismiss');
 state.bpm=120;state.snap=8;setViewMode('split');commit();
setPlayheadFromGridX(state.tickWidth*1.976);
ok(byId('posReadout').textContent==='00:00.124'&&state.snap===8,'independent grid seek '+byId('posReadout').textContent);
stepMs(1);ok(state.playheadTick===2,'1ms step');
hit('posReadout');byId('msValue').value='1234';byId('timeBox').requestSubmit();ok(byId('posReadout').textContent==='00:01.234','exact time');
state.regions=[{id:'x',startTick:0,endTick:32,key:'C_maj'},{id:'y',startTick:32,endTick:64,key:'D_maj'}];
commit();ok(!byId('sheetMetaDisplay').textContent.includes('Reg')&&!byId('regionKeyBadge').textContent.includes('Reg'),'no region labels');
seekMs(3000);const line=byId('sheetPlayheadLine'),bar=sheetBars[1];
ok(Math.abs(+line.getAttribute('x1')-(bar.x+bar.right)/2)<.01,'sheet alignment');
const svg=byId('choralScoreSvg'),pt=new DOMPoint(bar.x+(bar.right-bar.x)*.25,bar.top+40).matrixTransform(svg.getScreenCTM());
svg.setPointerCapture=()=>{};svg.onpointerdown({pointerId:1,clientX:pt.x,clientY:pt.y,target:svg,button:0});svg.onpointerup({pointerId:1});ok(byId('posReadout').textContent==='00:02.500','sheet pointer '+byId('posReadout').textContent);
state.bpm=104;commit();
const prev=safeGetStorage(STORAGE_KEY);let dt=new DataTransfer();dt.items.add(new File(['{}'],'bad.json'));jsonFileInput.files=dt.files;jsonFileInput.dispatchEvent(new Event('change'));
 await new Promise(resolve=>setTimeout(resolve,200));ok(prev===safeGetStorage(STORAGE_KEY),'bad JSON protected');
 byId('bpmInput').value=132;byId('bpmInput').dispatchEvent(new Event('change'));undo();ok(state.bpm===104,'BPM undo');redo();ok(state.bpm===132,'BPM redo');
 backup();const first=projectId;startEmptyProject('QUARTET','New');projects();ok(document.querySelectorAll('#dialogBody .srow').length>=2,'projects');hit('dismiss');
 ok(openScore(safeGetStorage(archivePrefix+first+'.bak'))&&summary()===full,'restore');
 state.bars=12;preparePrint();ok(byId('printPages').querySelectorAll('svg').length===6,'print');
 samplePanel();ok(byId('rootPitch').options.length===88,'sample panel');hit('dismiss');
 const off=new OfflineAudioContext(1,32000,16000);let pcm='';for(let i=0;i<16000;i++)pcm+=String.fromCharCode(0,Math.round(100+80*Math.sin(i*.11)));
 synth.triggerNote(off,null,{inst:'sample',sample:{root:60,pcm:btoa(pcm)},volume:.9},60,0,1);clickBeat(off,1.2,true);
 const out=(await off.startRendering()).getChannelData(0);ok(out[100]!==0&&out.slice(19201,19500).some(x=>x!==0),'sample + click audio');
 tab('Playback');[...byId('commands').children].find(b=>b.textContent==='Count-in · 1 bar').click();startPlayback();ok(counting&&!state.isPlaying,'count-in');stopPlayback();ok(!counting,'cancel count-in');countIn=false;
seekMs(1234);beginPlay();cancelAnimationFrame(playbackRaf);originTime=synth.ctx.currentTime-.351;playbackStep();cancelAnimationFrame(playbackRaf);
ok(Math.abs(state.playheadTick*msPerTick()-1585)<15,'audio elapsed ms '+byId('posReadout').textContent);
beginScrub();seekMs(283);finishScrub();ok(state.isPlaying&&Math.abs(originTick*msPerTick()-283)<.01,'resume at seek');
stopPlayback();ok(!state.isPlaying&&state.playheadTick===0,'stop');
state.bpm=120;commit();seekMs(2000);const sx=+byId('sheetPlayheadLine').getAttribute('x1');stepMs(-1);ok(Math.abs(sx-Number(byId('sheetPlayheadLine').getAttribute('x1')))<1,'continuous bar boundary');

startEmptyProject('SATB','Tile tests');
const equal=(a,b)=>Math.abs(a-b)<.000001;
for(const bpm of [60,104,120,200]){
  state.bpm=bpm;
  const scale=msPerTick(),snapAt=(x,alt=false)=>magnet(x,[0],new Set(),0,128,alt);
  ok(equal(snapAt(8+10/scale).tick,8)&&equal(snapAt(8-10/scale).tick,8),'10ms inclusive '+bpm);
  ok(!snapAt(8+10.1/scale).label&&!snapAt(8-11/scale).label,'outside threshold '+bpm);
  ok(!snapAt(8+2/scale,true).label,'bypass '+bpm)
}
state.bpm=120;state.snap=4;setViewMode('roll');state.tickWidth=32;commit();
const grid=byId('gridCanvas');grid.setPointerCapture=grid.releasePointerCapture=()=>{};
function send(type,t,m=65,altKey=false){
 const rect=grid.getBoundingClientRect();grid.dispatchEvent(new PointerEvent('pointer'+type,{clientX:rect.left+t*state.tickWidth,clientY:rect.top+(MAX_MIDI-m+.5)*state.rowHeight,pointerId:5,button:0,altKey}))
}
send('down',8.04);send('move',12.04);send('up',12.04);
let n=state.notes[0];ok(equal(n.start,8)&&equal(n.duration,4),'draw aligns');
send('down',10);send('move',10.32);send('up',10.32);
ok(equal(n.start,8.32)&&equal(n.duration,4),'move off grid '+n.start);
send('down',12.32);send('move',12.032);send('up',12.032);
ok(equal(n.start+n.duration,12),'resize right');
send('down',8.32);send('move',7.968);send('up',7.968);
ok(equal(n.start,8)&&equal(n.duration,4),'resize left');
send('down',10);send('move',10.32);send('up',10.32);
send('down',12.352,68);send('up',12.352,68);
const other=state.notes[1];ok(equal(other.start,12.32),'align to note end');
hit('selectionBadge');byId('tileStart').value=771;byId('tileLength').value=166;byId('tileForm').requestSubmit();
ok(equal(other.start*62.5,771)&&equal(other.duration*62.5,166),'type timing');
window.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowRight'}));ok(equal(other.start*62.5,772),'1ms tile nudge');
state.selectedIds.add(n.id);const sep=other.start-n.start;
send('down',10.32);send('move',10.656);send('up',10.656);
ok(equal(other.start-n.start,sep),'multi move preserves spacing');
const raw=snapshot();ok(openScore(raw)&&equal(other.start,state.notes[1].start),'save precision');
state.snap=0;ok(!magnet(8.03,[0],new Set(),0,128,false).label,'free mode');
startEmptyProject('SATB','Rests');
state.bars=8;state.tickWidth=24;state.bpm=120;state.timeSig='4/4';commit();
const rests=(staff,bar)=>Array.from(document.querySelectorAll('#choralScoreSvg .score-rest[data-staff="'+staff+'"][data-bar="'+bar+'"]')).map(g=>[+g.dataset.offset,+g.dataset.duration]);
ok(document.querySelectorAll('#choralScoreSvg .score-rest').length===16,'whole measure rests');
const tile=(start,duration,midi=65,voiceId='soprano')=>({id:genId(),start,duration,midi,voiceId,lyric:''});
state.notes=[tile(8,4),tile(10,6,67,'alto'),tile(24,16),tile(0,32,48,'bass')];commit();
ok(JSON.stringify(rests('treble',1))==='[[0,8],[16,8]]','merged rests '+JSON.stringify(rests('treble',1)));
ok(!rests('bass',1).length,'bass continuous');
ok(JSON.stringify(rests('treble',2))==='[[8,8],[16,16]]','barline '+JSON.stringify(rests('treble',2)));
state.sheetVoiceFilter='soprano';renderLiveSheetMusic();ok(JSON.stringify(rests('treble',1))==='[[0,8],[12,4],[16,8]]','part rests');
preparePrint();ok(byId('printPages').querySelector('.score-rest'),'print rests');
state.timeSig='6/8';state.notes=[tile(0,12)];commit();ok(JSON.stringify(rests('treble',1))==='[[12,12]]','compound meter');
state.timeSig='4/4';state.notes=[tile(0,7.98),tile(8,24)];commit();ok(!rests('treble',1).length,'tiny gap');
const keyEvt=(key,shiftKey=false)=>window.dispatchEvent(new KeyboardEvent('keydown',{key,shiftKey,bubbles:true,cancelable:true}));
const sc=byId('rollScrollArea');setViewMode('roll');sc.scrollLeft=100;sc.scrollTop=100;document.activeElement.blur();const before=snapshot();
keyEvt('ArrowRight');ok(sc.scrollLeft>100,'right pan');keyEvt('ArrowLeft');ok(sc.scrollLeft===100,'left pan');
keyEvt('ArrowUp');ok(sc.scrollTop<100,'up pan');keyEvt('ArrowDown');ok(sc.scrollTop===100,'down pan');ok(before===snapshot(),'no mutation');
state.selectedIds.add(state.notes[0].id);keyEvt('ArrowUp');keyEvt('ArrowRight');ok(state.notes[0].midi===66&&equal(state.notes[0].start*msPerTick(),1),'edit selected');
keyEvt('Escape');keyEvt('ArrowRight',true);ok(sc.scrollLeft>200,'escape then pan');
const oldScroll=sc.scrollLeft;byId('songTitleInput').focus();keyEvt('ArrowLeft');ok(sc.scrollLeft===oldScroll,'typing safe');document.activeElement.blur();
setViewMode('sheet');const ss=byId('sheetScrollWrap');ss.scrollTop=0;keyEvt('ArrowDown');ok(ss.scrollTop>0,'sheet pan');

startEmptyProject('QUARTET','Separated');
const v0=state.voices[0],vp=state.voices.find(v=>v.inst==='piano');
state.notes=[tile(0,8,65,v0.id),tile(8,8,52,vp.id)];commit();
const inSheet=i=>!!document.querySelector('#choralScoreSvg [data-note-id="'+state.notes[i].id+'"]');
ok(state.sheetKind==='full'&&inSheet(0)&&inSheet(1),'stacked default');
const rowsFor=()=>[...byId('choralScoreSvg').querySelectorAll('.score-system[data-system="0"] .score-row')];
ok(rowsFor()[0].dataset.kind==='vocals'&&rowsFor()[1].dataset.kind==='instruments','order');
state.notes[1].start=0;commit();
const heads=rowsFor().map(row=>row.querySelector('ellipse'));
ok(heads[0].getAttribute('cx')===heads[1].getAttribute('cx')&&+heads[1].getAttribute('cy')>+heads[0].getAttribute('cy'),'vertical alignment');
ok(sheetBars[0].bottom-sheetBars[0].top>330,'shared playhead');
preparePrint();ok(byId('printPages').querySelectorAll('.score-row').length===4,'stacked print rows');
hit('showVocals');ok(inSheet(0)&&!inSheet(1)&&byId('sheetVoiceFilter').options.length===5,'vocals only');
hit('showInstruments');ok(!inSheet(0)&&inSheet(1)&&byId('sheetVoiceFilter').options.length===2,'piano only');
ok(state.activeVoiceId===vp.id,'instrument editing');hit('btnExportXmlScore');ok(output.includes('<part-name>Piano')&&!output.includes('Tenor'),'instrument XML');
hit('btnExportAbcScore');ok(output.includes('name="Piano"')&&!output.includes('Tenor'),'instrument ABC');
preparePrint();ok(byId('printPages').textContent.includes('Instruments')&&!byId('printPages').textContent.includes('Tenor'),'instrument print');
hit('showVocals');hit('btnExportXmlScore');ok(output.includes('Tenor')&&!output.includes('Piano'),'vocal XML');
byId('sheetVoiceFilter').value=v0.id;byId('sheetVoiceFilter').dispatchEvent(new Event('change'));
hit('showInstruments');hit('showVocals');ok(byId('sheetVoiceFilter').value===v0.id,'independent filters');
hit('showInstruments');hit('addInstrument');byId('dialogBody').querySelectorAll('button')[1].click();
ok(state.voices.at(-1).inst==='acoustic_guitar'&&byId('sheetVoiceFilter').options.length===3,'add guitar');
const select=document.querySelector('.ch-inst-select');select.value='electric_guitar';select.dispatchEvent(new Event('change'));
ok(inSheet(0)&&inSheet(1)&&state.sheetKind==='instruments','switch track to guitar');
hit('showVocals');ok(!inSheet(0)&&!inSheet(1),'no instrument in vocals');
hit('showFull');ok(rowsFor().length===4,'three instruments under vocals');
hit('addInstrument');byId('dialogBody').querySelectorAll('button')[0].click();
ok(state.sheetKind==='full'&&rowsFor().length===5,'add keeps stacked');
preparePrint();ok(byId('printPages').querySelectorAll('.score-row').length===10,'multi instrument print');
startEmptyProject('SATB','No instruments');hit('showInstruments');ok(!byId('emptyScore').hidden&&byId('btnPrintScore').disabled,'empty sheet');
state.snap=4;state.bpm=120;state.notes=[tile(6,2.5)];const at=ms=>magnet(8.5+ms/msPerTick(),[0],new Set(),0,128,false);
ok(equal(at(10).tick,8.5)&&!at(10.1).label,'note edge 10ms');

await flushVault()
ok(!!vault&&!storageIssue,'durable storage')
ok((await vault.entries()).some(([k,v])=>k===archivePrefix+projectId),'persisted score')
state.voices[0].sample={name:'voice',root:60,pcm:btoa('a'.repeat(6400))}
const packaged=await projectBlob('symph'),old=snapshot()
startEmptyProject('EMPTY','Import')
await importPackage(new File([packaged],'Song.symph'))
ok(snapshot()===old,'symph round trip')
const copyBytes=new Uint8Array(await packaged.arrayBuffer());copyBytes[46]^=255
let refused=false;try{await importPackage(new File([copyBytes],'Bad.symph'))}catch{refused=true}
ok(refused&&snapshot()===old,'corrupt package rejected')
ok((await unpack(await projectBlob('symphtpl')))['project.json'].notes.length===0,'template empty')
const count=state.voices.length
await importPackage(new File([await projectBlob('symphlib')],'voice.symphlib'))
ok(state.voices.length===count+1,'sample library')
ok((await unpack(await projectBlob('symphbak')))['manifest.json'].kind==='symphbak','portable backup')
ok(newer('v1.0.1','1.0.0')&&!newer('v1.0.0-beta.3','1.0.0')&&newer('v1.2.0','1.1.9'),'version comparison')
const net=window.fetch,oldRepo=BUILD.repo
try {
  BUILD.repo='demo/Symphonix'
  window.fetch=async()=>new Response(JSON.stringify([{draft:false,prerelease:false,tag_name:'v999.0.0',body:'Example release',assets:[]}]))
  await checkRelease(true)
  ok(byId('studioDialog').open&&byId('dialogTitle').textContent.includes('999.0.0'),'update offered')
  hit('dismiss')
  window.fetch=async()=>{throw Error('Offline')}
  await checkRelease(false)
  ok(!byId('studioDialog').open&&state.voices.length>0,'offline check does not block')
}finally{BUILD.repo=oldRepo;window.fetch=net}
const automatic=state.title
state.title='Backup A';backup();state.title='Backup B';backup()
ok(JSON.parse(safeGetStorage(archivePrefix+projectId+'.bak2')).title==='Backup A','backup rotation')
state.title=automatic
preferences();ok(byId('dialogBody').querySelectorAll('select').length>=7,'preferences');hit('dismiss')
startEmptyProject('QUARTET','Rehearsal controls')
document.activeElement?.blur()
for(let i=1;i<=7;i++){
  window.dispatchEvent(new KeyboardEvent('keydown',{key:String(i)}))
  ok(state.defaultDuration===32/2**(i-1),'duration key '+i)
}
ok(byId('loopGripA').hidden&&byId('loopLineB').hidden,'loop hidden initially')
hit('btnLoop')
ok(!byId('loopGripA').hidden&&!byId('loopLineB').hidden,'loop markers visible')
changeEdge('A',8);changeEdge('B',16)
ok(wrapTime(16)===8&&wrapTime(41)===9,'wrap into A–B range')
const savedLoop=validateScore(snapshot())
ok(savedLoop.loopEnabled&&savedLoop.loopA===8&&savedLoop.loopB===16,'loop saved')
hit('btnLoop')
ok(byId('loopGripA').hidden&&byId('loopLineB').hidden&&wrapTime(21)===21,'loop disabled')
const staff=document.createElement('canvas')
staff.width=600;staff.height=150
const pen=staff.getContext('2d')
for(let i=0;i<5;i++)pen.fillRect(15,40+i*12,570,1)
for(let i=0;i<4;i++){
 pen.beginPath();pen.ellipse(100+i*90,40+i*6,7,5.6,0,0,2*Math.PI);pen.fill()
}
const detected=readStaves(pen)
ok(detected.length===1&&detected[0].heads.length===4,'PDF staff detector')
await flushVault()
}catch(e){r.push(e.stack)}
document.body.innerHTML='';document.body.textContent=JSON.stringify(r);document.body.dataset.finished='yes'
}
window.addEventListener("studio-ready",()=>setTimeout(runBrowserSuite,900))
