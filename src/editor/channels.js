      const instrumentNames={piano:'Grand Piano',acoustic_guitar:'Acoustic Guitar',electric_guitar:'Electric Guitar'};
const partFilters={full:'ALL',vocals:'ALL',instruments:'ALL'};
      function kindOf(v){return v.inst==='sample'||v.inst.startsWith('vocal_')||v.inst==='beatbox'?'vocals':'instruments'}
function sheetTracks(){
  const parts=state.voices.filter(v=>v.inst!=='beatbox');
  return state.sheetKind==='full'?[...parts.filter(v=>kindOf(v)==='vocals'),...parts.filter(v=>kindOf(v)==='instruments')]:parts.filter(v=>kindOf(v)===state.sheetKind)
}
      function selectedParts(){return sheetTracks().filter(v=>state.sheetVoiceFilter==='ALL'||v.id===state.sheetVoiceFilter)}
      function resetSheets(){
state.sheetKind='full';state.sheetVoiceFilter=partFilters.full=partFilters.vocals=partFilters.instruments='ALL';
      }
      function syncSheetMenu(){
        const inst=state.sheetKind==='instruments',tracks=sheetTracks(),sel=byId('sheetVoiceFilter');
const full=state.sheetKind==='full';
        byId('showFull').setAttribute('aria-pressed',full);
        byId('showVocals').setAttribute('aria-pressed',!inst&&!full);
        byId('showInstruments').setAttribute('aria-pressed',inst);
        byId('arrangementTypeSelect').hidden=inst;
byId('addInstrument').hidden=!inst&&!full;
        sel.hidden=full; if(full)state.sheetVoiceFilter='ALL';
        if(!tracks.some(v=>v.id===state.sheetVoiceFilter))state.sheetVoiceFilter='ALL';
        partFilters[state.sheetKind]=state.sheetVoiceFilter;
sel.replaceChildren(new Option(full?'All parts':inst?'All instruments':'All vocals','ALL'));
        tracks.forEach(v=>sel.add(new Option(v.name+' ('+v.short+')',v.id)));
        sel.value=state.sheetVoiceFilter;sel.disabled=!tracks.length;
        const empty=byId('emptyScore');
        empty.hidden=!!tracks.length;
        empty.textContent=tracks.length?'':inst?'Use + Instrument to add a piano or guitar part.':'Use + Voice to add a vocal part.';
        for(const id of ['btnExportXmlScore','btnExportAbcScore','btnPrintScore'])byId(id).disabled=!tracks.length;
      }
      function switchSheet(kind){
        partFilters[state.sheetKind]=state.sheetVoiceFilter;
        state.sheetKind=kind;state.sheetVoiceFilter=partFilters[kind];
        syncSheetMenu();
        const parts=selectedParts();
        if(parts.length&&!parts.some(v=>v.id===state.activeVoiceId)){
          state.activeVoiceId=parts[0].id;state.selectedIds.clear();
          renderSideChannels();updateActiveVoiceBadge();updateSelectionBadge();drawAllCanvases();
        }
        renderLiveSheetMusic();
      }
      function addInstrumentPanel(){
        const body=panel('Add an instrument','<p>Choose a sound for your new part. You can rename it and change its sound in Channels.</p><div class="actions"></div>');
        for(const [inst,name] of Object.entries(instrumentNames)){
          action(body.querySelector('.actions'),name,()=>{
            const count=state.voices.filter(v=>v.inst===inst).length;
            const v={id:genId(),name:name+(count?' '+(count+1):''),short:({piano:'PNO',acoustic_guitar:'ACG',electric_guitar:'ELG'})[inst],inst,range:'A0–C8',volume:.75,mute:false,solo:false,color:['#0284c7','#0f9488','#8b5cf6'][sheetTracks().length%3]};
            pushUndo();state.voices.push(v);state.activeVoiceId=v.id;state.selectedIds.clear();
state.sheetKind=state.sheetKind==='instruments'?'instruments':'full';state.sheetVoiceFilter='ALL';
            byId('studioDialog').close();commit();

            showToast(v.name+' added to Instruments')
          })
        }
      }
      function renderSideChannels() {
        const list = document.getElementById('sideChannelList');

        if (!list) return;

        list.innerHTML = '';
        syncSheetMenu();











        state.voices.forEach((voice, idx) => {
          const count = state.notes.filter(n => n.voiceId === voice.id).length;
          const card = document.createElement('div');
          card.className = 'side-ch-card' + (voice.id === state.activeVoiceId ? ' active' : '');
          card.style.borderLeftColor = voice.color;

          card.innerHTML = `
            <div class="ch-top-row">
              <span class="ch-role-badge" style="background:${voice.color};">${escapeHtml(voice.short)}</span>
              <div class="ch-name-col">
                <div class="ch-name-line">
                  <span class="ch-full-name" title="Double-click to rename">${escapeHtml(voice.name)}</span>
                  <button type="button" class="ch-rename-btn" title="Rename Voice">✎</button>
                </div>
                <div class="ch-sub-meta">${escapeHtml(voice.range)} • ${count} note${count === 1 ? '' : 's'}${warningTag(voice)}</div>
              </div>
              <div class="ch-ms-row">
                <button type="button" class="ms-mini ${voice.mute ? 'mute-on' : ''}" data-act="mute" title="Mute (M)">M</button>
                <button type="button" class="ms-mini ${voice.solo ? 'solo-on' : ''}" data-act="solo" title="Solo (S)">S</button>
              </div>
            </div>
            <div class="ch-count-pill">${count}</div>
            <div class="ch-medium-controls">
              <select class="ch-inst-select" title="Voice Formant / Instrument">
                <option value="vocal_aah" ${voice.inst === 'vocal_aah' ? 'selected' : ''}>Vocal Aah</option>
                <option value="vocal_ooh" ${voice.inst === 'vocal_ooh' ? 'selected' : ''}>Vocal Ooh</option>
                <option value="vocal_mmm" ${voice.inst === 'vocal_mmm' ? 'selected' : ''}>Vocal Mmm</option>
                <option value="vocal_doo" ${voice.inst === 'vocal_doo' ? 'selected' : ''}>Vocal Doo</option>
                <option value="piano" ${voice.inst === 'piano' ? 'selected' : ''}>Grand Piano</option>
                <option value="acoustic_guitar" ${voice.inst === 'acoustic_guitar' ? 'selected' : ''}>Acoustic Guitar</option>
                <option value="electric_guitar" ${voice.inst === 'electric_guitar' ? 'selected' : ''}>Electric Guitar</option>
                <option value="beatbox" ${voice.inst === 'beatbox' ? 'selected' : ''}>Vocal Beatbox</option>
${voice.sample?'<option value="sample" '+(voice.inst==='sample'?'selected':'')+'>Recorded voice</option>':''}
              </select>
            </div>
            <div class="ch-full-controls">
              <div class="ch-vol-row">
                <span>Vol</span>
                <input type="range" min="0" max="100" value="${Math.round((voice.volume != null ? voice.volume : 0.85) * 100)}" />
                ${state.voices.length > 1 ? '<button type="button" class="ms-mini" data-act="remove" title="Delete Voice">✕</button>' : ''}
              </div>
              <div class="ch-mini-canvas-wrap"><canvas width="180" height="24"></canvas></div>
            </div>
          `;

          card.addEventListener('click', (e) => {
            if (e.target.closest('button') || e.target.closest('select') || e.target.closest('input')) return;
            state.activeVoiceId = voice.id;
            if(voice.inst!=='beatbox'){
if(state.sheetKind!=='full')state.sheetKind=kindOf(voice);
              state.sheetVoiceFilter=partFilters[state.sheetKind]==='ALL'?'ALL':voice.id;
              renderLiveSheetMusic();
            }
            state.selectedIds.clear();updateSelectionBadge();
            renderSideChannels();
            updateActiveVoiceBadge();
            drawAllCanvases();
          });

          const nameSpan = card.querySelector('.ch-full-name');
          const renameBtn = card.querySelector('.ch-rename-btn');
          const startInlineRename = (e) => {
            e.stopPropagation();
            const nameLine = card.querySelector('.ch-name-line');
            if (!nameLine) return;
            const inp = document.createElement('input');
            inp.type = 'text';
            inp.className = 'ch-rename-input';
            inp.value = voice.name;
            nameLine.innerHTML = '';
            nameLine.appendChild(inp);
            inp.focus();
            inp.select();

            const commitRename = () => {
              const cleaned = inp.value.trim();
              if (cleaned) {
pushUndo();                 voice.name = cleaned;
                voice.short = cleaned.replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase() || ('V' + (idx + 1));
                saveProjectToStorage();
              }
              renderSideChannels();
              updateActiveVoiceBadge();
              renderLiveSheetMusic();
            };
            inp.addEventListener('blur', commitRename);
            inp.addEventListener('keydown', (ke) => {
              if (ke.key === 'Enter') { ke.preventDefault(); inp.blur(); }
              if (ke.key === 'Escape') { ke.preventDefault(); renderSideChannels(); }
            });
          };
          if (nameSpan) nameSpan.addEventListener('dblclick', startInlineRename);
          if (renameBtn) renameBtn.addEventListener('click', startInlineRename);

          card.querySelector('[data-act="mute"]').addEventListener('click', (e) => {
            e.stopPropagation();
pushUndo();             voice.mute = !voice.mute;
            renderSideChannels();
            saveProjectToStorage();
          });

          card.querySelector('[data-act="solo"]').addEventListener('click', (e) => {
            e.stopPropagation();
pushUndo();             voice.solo = !voice.solo;
            renderSideChannels();
            saveProjectToStorage();
          });

          const instSel = card.querySelector('.ch-inst-select');
          if (instSel) {
            instSel.addEventListener('change', (e) => {
pushUndo();               voice.inst = e.target.value;
if(voice.inst==='beatbox'){if(voice.range!=='Perc')voice.prevRange=voice.range;voice.range='Perc'}else if(voice.range==='Perc')voice.range=voice.prevRange||'A0–C8';
if(state.sheetKind!=='full')state.sheetKind=kindOf(voice);state.sheetVoiceFilter='ALL';
              commit();


            });
          }

          const volSlider = card.querySelector('input[type="range"]');
          if (volSlider) {
            volSlider.addEventListener('input', (e) => {
if(!volSlider.dataset.editing){pushUndo();volSlider.dataset.editing='1';volSlider.onchange=()=>delete volSlider.dataset.editing}
              voice.volume = Number(e.target.value) / 100;
              saveProjectToStorage();
            });
          }

          const rmBtn = card.querySelector('[data-act="remove"]');
          if (rmBtn) {
            rmBtn.addEventListener('click', (e) => {
              e.stopPropagation();
              if (state.voices.length <= 1) return;
              pushUndo();
              state.voices = state.voices.filter(v => v.id !== voice.id);
              state.notes = state.notes.filter(n => n.voiceId !== voice.id);
              if (state.activeVoiceId === voice.id) state.activeVoiceId = state.voices[0].id;
              refreshAllViews();
              saveProjectToStorage();
            });
          }

          const miniCanvas = card.querySelector('canvas');
          if (miniCanvas) drawMiniPreview(miniCanvas, voice);

          list.appendChild(card);
        });

        updateActiveVoiceBadge();
      }

      function drawMiniPreview(canvas, voice) {
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        const w = canvas.width;
        const h = canvas.height;
        ctx.clearRect(0, 0, w, h);
        const total = getTotalTicks();
        const vNotes = state.notes.filter(n => n.voiceId === voice.id);
        ctx.fillStyle = voice.color;
        vNotes.forEach(n => {
          const x = (n.start / total) * w;
          const nw = Math.max(2, (n.duration / total) * w);
          const normY = 1 - ((n.midi - MIN_MIDI) / Math.max(1, MAX_MIDI - MIN_MIDI));
          const y = Math.max(2, Math.min(h - 4, normY * (h - 4)));
          ctx.fillRect(x, y, nw, 2.5);
        });
      }

      function updateActiveVoiceBadge() {
        const badge = document.getElementById('activeVoiceBadge');
        const v = state.voices.find(x => x.id === state.activeVoiceId) || state.voices[0];
        if (badge && v) {
          badge.textContent = v.short + ' • ' + v.name;
          badge.style.color = v.color;
          badge.style.borderColor = v.color;
        }
      }

      function applySidePanelWidth(px) {
        const panel = document.getElementById('sideChannelsPanel');
        if (!panel) return;
        const clamped = Math.max(64, Math.min(340, Math.round(px)));
        state.sidePanelWidth = clamped;
        panel.style.width = clamped + 'px';
        panel.classList.remove('density-compact', 'density-medium', 'density-full');
        if (clamped < 125) {
          panel.classList.add('density-compact');
        } else if (clamped < 245) {
          panel.classList.add('density-medium');
        } else {
          panel.classList.add('density-full');
        }
        const toggleBtn = document.getElementById('btnToggleSideCh');
        if (toggleBtn) toggleBtn.textContent = clamped < 125 ? '»' : '«';
      }
