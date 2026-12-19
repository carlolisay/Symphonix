function guide(){
  panel('Using Symphonix Studio','<h3>Studio tools</h3><p>Press 1–7 to draw whole through 64th notes. Press L to loop the current bar, then drag A and B on the ruler. Playback → Loop range accepts exact times. File → Import PDF scans printed sheet music locally. Check pitches, staves and rhythm before creating a new score. Keep as reference pins the current page until closed.</p><h3>Write a part</h3><p>Choose a singer on the left. Press B and drag across the grid to draw. Press V to select notes. Click a note in Sheet Music to edit lyrics. Space starts or pauses playback.</p><h3>Navigate</h3><p>Press Esc to clear selected tiles, then use the arrows to pan. Hold Shift to move faster. With tiles selected, left and right adjust timing and up and down change pitch.</p><h3>Separate scores</h3><p>Full score places each instrument directly below the vocals in every system. Choose Vocals or Instruments to isolate parts. Use Arrange to add an instrument. Piano and guitar parts appear on Instruments. Recorded and synthesized voices appear on Vocals. Beatbox remains available in playback. Sheet exports include only the displayed parts. File exports include the full project.</p><h3>Automatic rests</h3><p>The score fills silent gaps on each staff. Choose a single voice to see its rests. Empty measures use one whole rest regardless of meter. Displayed rests are rounded to 64th notes. The original tile timing stays intact.</p><h3>Rehearse</h3><p>In Playback, enable the metronome or a one-bar count-in. In 6/8 you hear two dotted-quarter pulses. The click is excluded from WAV exports. Use Sampled voice to load a recording for the selected track.</p><h3>Review the arrangement</h3><p>Analyze shows the chord timeline, parallel motion, crossings and range warnings. Select a position to jump to the notes. +1 and −1 transpose selected notes, or the active part when nothing is selected.</p><h3>Keep a copy</h3><p>Local autosave is tied to this browser and file location. Projects keeps a rolling backup, refreshed when editing after a minute. Use Save copy for a permanent alternate take. Export JSON to keep all settings and samples.</p><h3>Share</h3><p>Print / PDF prints the current sheet voice filter. Choose Save as PDF in your print dialog. MIDI uses standard instrument sounds. Use MusicXML for overlapping notes. ABC works best with one melodic line per voice. Imports map parts in order to existing channels. Scores are limited to 64 bars.</p>')
}
function setupRibbon(){
  const icons={
    plus:'M12 4v16M4 12h16',folder:'M2 19V5h7l3 3h10v11z',save:'M4 3h13l4 4v14H4zM8 3v6h8V3M8 21v-7h9v7',
    up:'M12 17V3m-6 6 6-6 6 6M4 16v5h16v-5',down:'M12 3v14m-6-6 6 6 6-6M4 16v5h16v-5',
    print:'M6 8V3h12v5M6 17H2V8h20v9h-4M6 14h12v7H6z',
    undo:'M4 10h11a6 6 0 0 1 0 12h-4M9 5l-5 5 5 5',redo:'M20 10H9a6 6 0 0 0 0 12h4M15 5l5 5-5 5',
    copy:'M8 8h12v13H8zM4 16V4h12',grid:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18M15 3v18',
    music:'M9 17V6l11-3v11M9 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 14a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    wave:'M2 12h3l3-8 4 16 4-13 3 5h3',play:'M6 3v18l14-9z',stop:'M5 5h14v14H5z',minus:'M4 12h16',
    metro:'M9 3h6l5 18H4zM12 17l9-13M7 16h10',info:'M12 11v6M12 6v1M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0',
    cut:'M4 4l16 16M4 20 20 4',list:'M4 5h16M4 12h16M4 19h16'
  };
  const cmd=(label,icon,fn,check)=>({label,icon,fn:typeof fn==='string'?()=>byId(fn).click():fn,check});
  const tabs={
File:[cmd('New','plus','btnOpenChooser'),cmd('Open','folder',openFile),cmd('Import PDF','up',choosePDF),cmd('Save .symph','save',()=>savePackage('symph')),cmd('Projects','list',projects),cmd('Save copy','copy',saveCopy),cmd('Backup','save',backup),0,cmd('Import','up','btnOpenImport'),cmd('Export','down','btnOpenExport'),cmd('Print / PDF','print',printScore),cmd('Preferences','grid',preferences)],
    Edit:[cmd('Undo','undo',undo),cmd('Redo','redo',redo),0,cmd('Select all','grid','btnSelectAll'),cmd('Cut','cut',cutSelectedNotes),cmd('Copy','copy',copySelectedNotes),cmd('Paste','down',pasteClipboardNotes),cmd('Duplicate','copy',duplicateSelectedNotes),cmd('Delete','minus',deleteSelectedNotes)],
    View:[cmd('Piano roll','grid',()=>setViewMode('roll')),cmd('Split view','list',()=>setViewMode('split')),cmd('Sheet music','music',()=>setViewMode('sheet')),0,cmd('Fit','grid','btnZoomFit'),cmd('Zoom in','plus','btnZoomXIn'),cmd('Zoom out','minus','btnZoomXOut'),cmd('Channels','list','btnToggleSideCh'),cmd('Ghost notes','copy','btnGhost',()=>state.ghostEnabled)],
    Arrange:[cmd('Add voice','plus','btnAddVoice'),cmd('Add instrument','music',addInstrumentPanel),cmd('Add bar','plus','btnBarInc'),cmd('Remove bar','minus','btnBarDec'),cmd('Split region','cut','btnSplitBar'),0,...[-12,-1,1,12].map(n=>cmd((n>0?'+':'')+n+' st',n>0?'up':'down',()=>transposeNotes(n))),cmd('Vocal ranges','wave',rangeReport)],
    Playback:[cmd('Play / pause','play','btnPlayPause'),cmd('Stop','stop','btnStop'),cmd('Loop','redo','btnLoop',()=>state.loopEnabled),cmd('Loop range','list',loopPanel),0,cmd('Metronome','metro',()=>metro=!metro,()=>metro),cmd('Count-in · 1 bar','music',()=>countIn=!countIn,()=>countIn),0,cmd('Sampled voice','wave',samplePanel),cmd('Render WAV','down','btnExportWav')],
    Analyze:[cmd('Harmony & chords','music',harmony),cmd('Vocal ranges','wave',rangeReport)],
Library:[cmd('Save template','save',()=>savePackage('symphtpl')),cmd('Save backup','down',()=>savePackage('symphbak')),cmd('Save sounds','music',()=>savePackage('symphlib')),cmd('Open file','folder',openFile),cmd('Samples','wave',samplePanel)],
Help:[cmd('Studio guide','info',guide),cmd('Keyboard shortcuts','grid','btnOpenKeys'),cmd('Preferences','list',preferences),cmd('Check for updates','down',()=>checkRelease(true)),cmd('Release history','list',releaseHistory)],
  };
  const group=byId('tabGroup'),area=byId('commands');
  function drawTab(name){
    area.hidden=false;byId('fold').textContent='⌃';area.replaceChildren();
    for(const b of group.children)b.setAttribute('aria-pressed',(b.dataset.origin||b.textContent)===name);
    for(const c of tabs[name]){
      if(!c){area.append(document.createElement('i'));continue}
      const b=action(area,c.label,()=>{c.fn();if(c.check)b.setAttribute('aria-pressed',c.check())});
      b.className='';if(c.check)b.setAttribute('aria-pressed',c.check());
      b.insertAdjacentHTML('afterbegin','<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[c.icon]+'"/></svg>')
    }
    area.scrollLeft=0;requestAnimationFrame(resizeRollCanvases)
  }
  byId('ribbon').querySelector('.tabs').prepend(byId('studioBrand'));
  group.replaceChildren();Object.keys(tabs).forEach(name=>action(group,name,()=>drawTab(name)).className='');
  drawTab('File');
  byId('fold').onclick=()=>{area.hidden=!area.hidden;byId('fold').textContent=area.hidden?'⌄':'⌃';resizeRollCanvases()};
  byId('liveChord').onclick=harmony;byId('rangePill').onclick=rangeReport;
  byId('saveStatus').onclick=byId('startProjects').onclick=projects;
byId('startJSON').textContent='Open file';byId('startJSON').onclick=openFile;
  byId('dismiss').onclick=()=>byId('studioDialog').close();
  byId('exportMidi').onclick=exportMidiFile;byId('exportPrint').onclick=printScore;
  window.addEventListener('beforeprint',preparePrint);
  window.addEventListener('afterprint',()=>byId('printPages').replaceChildren());
  window.addEventListener('keydown',e=>{
    if((e.ctrlKey||e.metaKey)&&projectId&&!byId('studioDialog').open){
if(e.key.toLowerCase()==='s'){e.preventDefault();savePackage('symph')}
if(e.key.toLowerCase()==='o'){e.preventDefault();openFile()}

    }
  })
}

function abcKeyName(kd){return kd.label.split(' ')[0]+(kd.mode==='min'?'m':'')}
function partAt(voices,i,name){
  while(voices.length<=i){
    const v=createEnsembleVoices('EMPTY')[0];v.id=genId();v.short='V'+(voices.length+1);v.name=name||'Voice '+(voices.length+1);v.color=['#f43f5e','#f59e0b','#10b981','#3b82f6'][voices.length%4];voices.push(v)
  }
  return voices[i]
}
