      const byId = id => document.getElementById(id);
      const fields = 'title arrangementType bpm timeSig bars songKey regions ensembleType activeVoiceId voices notes loopA loopB loopEnabled loopFull'.split(' ');
      const snapshot = () => JSON.stringify(Object.fromEntries(fields.map(k=>[k,state[k]])));
      const archivePrefix=STORAGE_KEY+'.project.';
      let projectId='', lastBackup=0, lastAuto='', storageIssue=false;
      function pushUndo(){
        const raw=snapshot();
        if(state.undoStack.at(-1)!==raw)state.undoStack.push(raw);
        if(state.undoStack.length>60)state.undoStack.shift();
        state.redoStack.length=0;
      }
      function travel(from,to,label){
        if(!from.length)return showToast('Nothing to '+label.toLowerCase());
        to.push(snapshot());
        applyScore(JSON.parse(from.pop()),false);
        saveProjectToStorage();showToast(label);
      }
      function undo(){travel(state.undoStack,state.redoStack,'Undo')}
      function redo(){travel(state.redoStack,state.undoStack,'Redo')}
      function validateScore(raw){
        const d=JSON.parse(raw),ids=new Set(),notes=new Set();
        const validId=id=>typeof id==='string'&&/^[\w.-]+$/.test(id);
        if(!d||typeof d.title!=='string'||!Array.isArray(d.voices)||!d.voices.length||!Array.isArray(d.notes)||
          !Number.isInteger(d.bars)||d.bars<1||d.bars>64||!['4/4','3/4','6/8','2/4'].includes(d.timeSig)||
          !Number.isFinite(d.bpm)||d.bpm<40||d.bpm>240||!Object.hasOwn(SONG_KEYS,d.songKey))throw Error('Invalid score');
        for(const v of d.voices){
          if(!validId(v.id)||ids.has(v.id)||typeof v.name!=='string'||typeof v.range!=='string'||typeof v.short!=='string'||
          !/^#[\da-f]{6}$/i.test(v.color)||typeof v.inst!=='string'||!Number.isFinite(v.volume)||v.volume<0||v.volume>1)throw Error('Invalid voice');
          if(v.sample&&(!Number.isInteger(v.sample.root)||v.sample.root<21||v.sample.root>108||typeof v.sample.pcm!=='string'||v.sample.pcm.length>200000||atob(v.sample.pcm).length<3200||atob(v.sample.pcm).length%2))throw Error('Invalid sample');
          ids.add(v.id);
        }
        for(const n of d.notes){
          if(!ids.has(n.voiceId)||!validId(n.id)||notes.has(n.id)||!Number.isInteger(n.midi)||n.midi<21||n.midi>108||
          !Number.isFinite(n.start)||n.start<0||n.start>2048||!Number.isFinite(n.duration)||n.duration<=0||n.duration>2048)throw Error('Invalid note');
          notes.add(n.id);
        }
        if(d.regions!=null&&(!Array.isArray(d.regions)||d.regions.some(r=>!r||!Object.hasOwn(SONG_KEYS,r.key)||!Number.isFinite(r.startTick??r.startBar)||!Number.isFinite(r.endTick??r.endBar))))throw Error('Invalid regions');
        if(!ids.has(d.activeVoiceId))d.activeVoiceId=d.voices[0].id;
        d.arrangementType=typeof d.arrangementType==='string'?d.arrangementType:'';
        d.ensembleType=d.ensembleType||'SATB';
        d.loopEnabled=d.loopEnabled===true;d.loopA=Number.isFinite(d.loopA)?d.loopA:0;d.loopB=Number.isFinite(d.loopB)?d.loopB:null;return d;
      }
      function applyScore(d,reset=true){
        stopPlayback(reset);
        fields.forEach(k=>state[k]=d[k]);
        state.selectedIds.clear();state.playheadTick=Math.min(state.playheadTick,getTotalTicks());
if(reset){resetSheets();byId("pdfReference").hidden=true}
        if(reset){state.undoStack.length=state.redoStack.length=0;state.clipboard=[]}
        normalizeRegions();syncControlsFromState();refreshAllViews();
      }
function writeLocal(k,s){return vaultPut(k,s)}



      function saveProjectToStorage(){
        if(!projectId)return;
        const raw=snapshot(),now=Date.now(),key=archivePrefix+projectId;
        storageIssue=false;
if(lastAuto&&lastAuto!==raw&&now-lastBackup>prefs.interval*1000){rotateBackup(key,lastAuto);lastBackup=now}


        writeLocal(key,raw);writeLocal(key+'.date',String(now));
        writeLocal(STORAGE_KEY,raw);writeLocal(STORAGE_KEY+'.id',projectId);
        lastAuto=raw;
byId('saveStatus').textContent=storageIssue?'Export a copy':'Saving…';
        byId('saveStatus').style.color=storageIssue?'#ffb275':'';
        updateAnalysis();
      }
      function openScore(raw,id=genId()){
        let d;
        try{d=validateScore(raw)}catch{return false}
        if(!projectId&&safeGetStorage(STORAGE_KEY)&&!safeGetStorage(STORAGE_KEY+'.id'))writeLocal(archivePrefix+genId(),safeGetStorage(STORAGE_KEY));
        projectId=id;lastAuto='';lastBackup=0;
        applyScore(d);saveProjectToStorage();
        byId('projectChooserScreen').classList.add('hidden');
        return true;
      }
      function loadProjectFromStorage(){
        const ok=openScore(safeGetStorage(STORAGE_KEY),safeGetStorage(STORAGE_KEY+'.id')||genId());
        if(!ok)showToast('Unable to resume. Try Projects.');
        return ok;
      }

      function startEmptyProject(templateType, customTitle) {byId("pdfReference").hidden=true;

        if(!projectId&&safeGetStorage(STORAGE_KEY)&&!safeGetStorage(STORAGE_KEY+'.id'))writeLocal(archivePrefix+genId(),safeGetStorage(STORAGE_KEY));
        projectId=genId();lastAuto='';lastBackup=0;resetSheets();
        stopPlayback(true);
        state.title = (customTitle || '').trim() || 'Untitled Arrangement';
        state.ensembleType = templateType;
        state.arrangementType = templateType === 'SATB'
          ? 'SATB Acapella Arrangement'
          : (templateType === 'QUARTET' ? 'TLBB Barbershop Quartet' : '');
        state.loopEnabled=false;state.loopA=0;state.loopB=null;state.loopFull=false;state.bpm = 104;
        state.timeSig = '4/4';
        state.bars = 4;
        state.songKey = 'C_maj';
        state.regions = [{ id: 'reg_1', startTick: 0, endTick: getTotalTicks(), key: 'C_maj' }];
        state.voices = createEnsembleVoices(templateType);
        state.activeVoiceId = state.voices[0].id;
        state.notes = [];
        state.selectedIds.clear();
        state.undoStack.length = 0;
        state.redoStack.length = 0;
        state.playheadTick = 0;

        syncControlsFromState();
        refreshAllViews();
        saveProjectToStorage();

        const chooser = document.getElementById('projectChooserScreen');
        if (chooser) chooser.classList.add('hidden');
        const label = templateType === 'SATB' ? 'SATB' : (templateType === 'QUARTET' ? 'TLBB' : 'Empty');
        showToast('Opened ' + label + ' Project');
      }

      function runStartupSequence() {
        const loadingEl = document.getElementById('loadingScreen');
        const fillEl = document.getElementById('loadingBarFill');
        const statusEl = document.getElementById('loadingStatusText');
        const chooserEl = document.getElementById('projectChooserScreen');
        const resumeBtn = document.getElementById('btnResumeSaved');
        const chooserTitle = document.getElementById('chooserSongTitle');

        const hasSaved = Boolean(safeGetStorage(STORAGE_KEY));
        if (resumeBtn) resumeBtn.style.display = hasSaved ? 'inline-flex' : 'none';
        if (chooserTitle) chooserTitle.value = 'Untitled Arrangement';

        const steps = [
          { pct: 32, text: 'Loading 88-key 32nd-note piano roll...' },
          { pct: 68, text: 'Preparing vocal formant & instrument synths...' },
          { pct: 100, text: 'Ready!' }
        ];
        let idx = 0;
        const timer = setInterval(() => {
          if (idx < steps.length) {
            if (fillEl) fillEl.style.width = steps[idx].pct + '%';
            if (statusEl) statusEl.textContent = steps[idx].text;
            idx++;
          } else {
            clearInterval(timer);
            if (loadingEl) loadingEl.classList.add('hidden');
            if (chooserEl) chooserEl.classList.remove('hidden');
          }
        }, 200);
      }
