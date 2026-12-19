      function bindUiEvents() {
        const on = (id, ev, fn) => {
          const el = document.getElementById(id);
          if (el) el.addEventListener(ev, fn);
        };

        document.querySelectorAll('[data-start-template]').forEach(card => {
          card.addEventListener('click', () => {
            const tpl = card.getAttribute('data-start-template');
            const titleVal = document.getElementById('chooserSongTitle')?.value || 'Untitled Arrangement';
            startEmptyProject(tpl, titleVal);
          });
        });

        on('btnResumeSaved', 'click', () => {
          if (loadProjectFromStorage()) {
            syncControlsFromState();
            refreshAllViews();
            const chooser = document.getElementById('projectChooserScreen');
            if (chooser) chooser.classList.add('hidden');
            showToast('Resumed last saved session');
          }
        });

        on('btnOpenChooser', 'click', () => {
          const chooserTitle = document.getElementById('chooserSongTitle');
          if (chooserTitle) chooserTitle.value = state.title || 'Untitled Arrangement';
          const resumeBtn = document.getElementById('btnResumeSaved');
          if (resumeBtn) resumeBtn.style.display = safeGetStorage(STORAGE_KEY) ? 'inline-flex' : 'none';
          const chooser = document.getElementById('projectChooserScreen');
          if (chooser) chooser.classList.remove('hidden');
        });

        on('songTitleInput', 'input', (e) => {
if(!e.target.dataset.editing){pushUndo();e.target.dataset.editing='1';e.target.onchange=()=>delete e.target.dataset.editing}
          state.title = e.target.value;
          renderLiveSheetMusic();
          saveProjectToStorage();
        });

        on('bpmInput', 'change', (e) => {
pushUndo();           state.bpm = Math.max(40, Math.min(240, Number(e.target.value) || 104));
          e.target.value = state.bpm;
if(state.isPlaying)resetClock();updateTransportUI();drawRulerCanvas();renderLiveSheetMusic();
          saveProjectToStorage();
        });

        on('timeSigSelect', 'change', (e) => {
          pushUndo();
          state.timeSig = e.target.value;
          normalizeRegions();
          syncControlsFromState();
          refreshAllViews();
          saveProjectToStorage();
        });

        on('btnBarDec', 'click', () => {
          if (state.bars <= 1) return;
          pushUndo();
          state.bars -= 1;
          normalizeRegions();
          const maxT = getTotalTicks();
          state.notes = state.notes.filter(n => n.start < maxT);
          syncControlsFromState();
          refreshAllViews();
          saveProjectToStorage();
        });

        on('btnBarInc', 'click', () => {
          if (state.bars >= 64) return;
          pushUndo();
          state.bars += 1;
          normalizeRegions();
          syncControlsFromState();
          refreshAllViews();
          saveProjectToStorage();
        });

        on('btnSplitBar', 'click', splitAtPlayhead);

        on('songKeySelect', 'focus', () => {
          const reg = getRegionAtTick(state.playheadTick);
          lastActiveRegionKey = reg ? reg.key : state.songKey;
        });
        on('songKeySelect', 'change', (e) => {
          const regIdx = getRegionIndexAtTick(state.playheadTick);
          const reg = state.regions[regIdx];
          if (!reg) return;
pushUndo();reg.transposeFrom=reg.key;
          reg.key = e.target.value;
          if (regIdx === 0) state.songKey = e.target.value;
          lastActiveRegionKey = e.target.value;
          syncControlsFromState();
          drawAllCanvases();
          renderLiveSheetMusic();
          saveProjectToStorage();
const prefix='Key set to ';
          showToast(prefix + getKeyDef(reg.key).label);
        });

        on('btnTransposeToKey', 'click', () => {
          const regIdx = getRegionIndexAtTick(state.playheadTick);
          const reg = state.regions[regIdx];
          if (!reg) return;
const oldKd=getKeyDef(reg.transposeFrom||lastActiveRegionKey);
          const newKd = getKeyDef(reg.key);
          let diff = newKd.tonic - oldKd.tonic;
          if (diff > 6) diff -= 12;
          if (diff < -6) diff += 12;
          if (diff === 0) {
            showToast('Select a new Key first to transpose this region');
            return;
          }
          pushUndo();
          let movedCount = 0;
          state.notes.forEach(n => {
            if (n.start < reg.startTick - 0.001 || n.start >= reg.endTick - 0.001) return;
            const v = state.voices.find(vx => vx.id === n.voiceId);
            if (v && v.inst === 'beatbox') return;
            n.midi = Math.max(MIN_MIDI, Math.min(MAX_MIDI, n.midi + diff));
            movedCount++;
          });
lastActiveRegionKey=reg.key;delete reg.transposeFrom;
          refreshAllViews();
          saveProjectToStorage();
const scope=movedCount+' notes';
          showToast('Transposed ' + scope + ' ' + (diff > 0 ? '+' : '') + diff + ' st to ' + newKd.label);
        });

        on('btnRewind', 'click', (e) => rewindPlayback(e.shiftKey));
        on('btnPlayPause', 'click', togglePlayPause);
        on('btnStop', 'click', () => stopPlayback(true));
        on('btnLoop', 'click', () => {
          state.loopEnabled = !state.loopEnabled;
          if(state.loopEnabled&&state.loopB==null&&state.loopA===0&&!state.loopFull){const a=Math.min(getTotalTicks()-1,Math.floor(state.playheadTick/getTicksPerBar())*getTicksPerBar());state.loopA=a;state.loopB=Math.min(getTotalTicks(),a+getTicksPerBar())}loopChanged();
          updateTransportUI();
        });

        document.querySelectorAll('.view-tab').forEach(btn => {
          btn.addEventListener('click', () => setViewMode(btn.getAttribute('data-view')));
        });

        document.querySelectorAll('.tool-btn').forEach(btn => {
          btn.addEventListener('click', () => setTool(btn.getAttribute('data-tool')));
        });

byId('selectionBadge').onclick=tilePanel;
        on('snapSelect','change',e=>{
          state.snap=Number(e.target.value);
          byId('magnetLabel').textContent=state.snap?'±'+magnetMs+' ms':'Off';
        });

        on('btnDurDec', 'click', () => adjustDuration(-1));
        on('btnDurInc', 'click', () => adjustDuration(1));
        on('btnOctDown', 'click', () => transposeNotes(-12, true));
        on('btnSemiDown', 'click', () => transposeNotes(-1, true));
        on('btnSemiUp', 'click', () => transposeNotes(1, true));
        on('btnOctUp', 'click', () => transposeNotes(12, true));

        on('btnGhost', 'click', () => {
          state.ghostEnabled = !state.ghostEnabled;
          document.getElementById('btnGhost')?.classList.toggle('btn-active-indigo', state.ghostEnabled);
          drawAllCanvases();
        });

        on('btnUndo', 'click', undo);
        on('btnRedo', 'click', redo);

        on('btnSelectAll', 'click', () => {
          state.selectedIds.clear();
          state.notes.filter(n => n.voiceId === state.activeVoiceId).forEach(n => state.selectedIds.add(n.id));
          updateSelectionBadge();
          drawAllCanvases();
        });

        on('btnZoomXOut', 'click', () => setZoomX(state.tickWidth * 0.85));
        on('btnZoomXIn', 'click', () => setZoomX(state.tickWidth * 1.18));
        on('btnZoomYOut', 'click', () => setZoomY(state.rowHeight - 2));
        on('btnZoomYIn', 'click', () => setZoomY(state.rowHeight + 2));
        on('btnZoomFit', 'click', fitZoomToViewport);

        on('btnAddVoice', 'click', () => {
          pushUndo();
          const idx = state.voices.length + 1;
          const palette = ['#ec4899', '#14b8a6', '#eab308', '#8b5cf6', '#06b6d4', '#f97316'];
          const v = {
            id: 'voice_' + Date.now(),
            short: 'V' + idx,
            name: 'Voice ' + idx,
            range: 'A0–C8',
            color: palette[(idx - 1) % palette.length],
            inst: 'vocal_aah',
            volume: 0.85,
            mute: false,
            solo: false
          };
          state.voices.push(v);
          state.activeVoiceId = v.id;
state.selectedIds.clear();if(state.sheetKind!=='full')state.sheetKind='vocals';state.sheetVoiceFilter='ALL';refreshAllViews();
          saveProjectToStorage();
        });

        on('btnToggleSideCh', 'click', () => {
          applySidePanelWidth(state.sidePanelWidth < 125 ? 205 : 74);
          resizeRollCanvases();
        });

        const vResizer = document.getElementById('vertResizer');
        if (vResizer) {
          vResizer.addEventListener('pointerdown', (e) => {
            vResizer.setPointerCapture(e.pointerId);
            vResizer.classList.add('dragging');
            const startX = e.clientX;
            const startW = state.sidePanelWidth;
            const onMove = (me) => {
              applySidePanelWidth(startW + (me.clientX - startX));
              resizeRollCanvases();
            };
            const onUp = (ue) => {
              vResizer.classList.remove('dragging');
              try { vResizer.releasePointerCapture(ue.pointerId); } catch (err) {}
              vResizer.removeEventListener('pointermove', onMove);
              vResizer.removeEventListener('pointerup', onUp);
            };
            vResizer.addEventListener('pointermove', onMove);
            vResizer.addEventListener('pointerup', onUp);
          });
        }

        const hResizer = document.getElementById('horizResizer');
        if (hResizer) {
          hResizer.addEventListener('pointerdown', (e) => {
            hResizer.setPointerCapture(e.pointerId);
            hResizer.classList.add('dragging');
            const stageEl = document.getElementById('rightStage');
            const onMove = (me) => {
              if (!stageEl) return;
              const rect = stageEl.getBoundingClientRect();
              const ratio = Math.max(0.25, Math.min(0.78, (me.clientY - rect.top) / Math.max(100, rect.height)));
              state.splitTopRatio = ratio;
              document.getElementById('paneRoll').style.flex = String(ratio);
              document.getElementById('paneSheet').style.flex = String(1 - ratio);
              resizeRollCanvases();
            };
            const onUp = (ue) => {
              hResizer.classList.remove('dragging');
              try { hResizer.releasePointerCapture(ue.pointerId); } catch (err) {}
              hResizer.removeEventListener('pointermove', onMove);
              hResizer.removeEventListener('pointerup', onUp);
            };
            hResizer.addEventListener('pointermove', onMove);
            hResizer.addEventListener('pointerup', onUp);
          });
        }

on('showFull','click',()=>switchSheet('full'));
        on('showVocals','click',()=>switchSheet('vocals'));
        on('showInstruments','click',()=>switchSheet('instruments'));
        on('addInstrument','click',addInstrumentPanel);
        on('sheetVoiceFilter', 'change', (e) => {
          partFilters[state.sheetKind]=state.sheetVoiceFilter = e.target.value;
          switchSheet(state.sheetKind);
        });

        on('arrangementTypeSelect', 'change', (e) => {
pushUndo();           state.arrangementType = e.target.value;
          renderLiveSheetMusic();
          saveProjectToStorage();
        });

        on('btnSheetZoomOut', 'click', () => {
          state.sheetZoom = Math.max(0.6, Math.round((state.sheetZoom - 0.1) * 10) / 10);
          document.getElementById('sheetZoomLabel').textContent = Math.round(state.sheetZoom * 100) + '%';
          renderLiveSheetMusic();
        });

        on('btnSheetZoomIn', 'click', () => {
          state.sheetZoom = Math.min(1.6, Math.round((state.sheetZoom + 0.1) * 10) / 10);
          document.getElementById('sheetZoomLabel').textContent = Math.round(state.sheetZoom * 100) + '%';
          renderLiveSheetMusic();
        });

on('btnExportXmlScore','click',()=>exportMusicXmlFile(true));
        on('btnExportAbcScore','click',()=>exportAbcFile(true));

on('btnPrintScore','click',printScore);

        on('btnOpenImport', 'click', () => openModal('importModal'));
        on('btnOpenExport', 'click', () => openModal('exportModal'));
        on('btnOpenKeys', 'click', () => openModal('keysModal'));

        document.querySelectorAll('[data-close-modal]').forEach(btn => {
          btn.addEventListener('click', () => closeModal(btn.getAttribute('data-close-modal')));
        });

        document.querySelectorAll('.modal-backdrop').forEach(bd => {
          bd.addEventListener('click', (e) => {
            if (e.target === bd) bd.classList.remove('open');
          });
        });

        on('sheetFileInput', 'change', (e) => {
          if(/\.pdf$/i.test(e.target.files?.[0]?.name)){readPDF(e.target.files[0]);e.target.value='';return}
          const file = e.target.files?.[0];
          if (!file) return;
          const name = file.name.toLowerCase();
          if (name.endsWith('.mid') || name.endsWith('.midi')) {
            const reader = new FileReader();
            reader.onload = () => parseMidiBinary(reader.result);
            reader.readAsArrayBuffer(file);
          } else {
            const reader = new FileReader();
            reader.onload = () => {
              const text = String(reader.result || '');
              if (text.includes('<score-partwise') || name.endsWith('.xml') || name.endsWith('.musicxml')) {
                parseMusicXml(text);
              } else {
                parseAbcNotation(text);
              }
            };
            reader.readAsText(file);
          }
          e.target.value = '';
        });

        on('btnParseAbc', 'click', () => {
          parseAbcNotation(document.getElementById('abcPasteArea')?.value || '');
        });

        on('btnLoadSampleAbc', 'click', () => {
          const area = document.getElementById('abcPasteArea');
          if (area) {
            area.value = 'X:1\nT:Quartet Chorale Sample\nM:4/4\nL:1/8\nK:C\nV:1 name="Tenor"\nG4 A4 | B4 c4 | d4 c2 B2 | c8 |\nV:2 name="Lead"\nE4 F4 | G4 G4 | G4 F4 | E8 |\nV:3 name="Baritone"\nC4 C4 | D4 E4 | B,4 D4 | C8 |\nV:4 name="Bass"\nC,4 F,4 | G,4 E,4 | G,4 G,,4 | C,8 |';
          }
        });

        on('btnExportWav', 'click', exportOfflineWav);
        on('btnExportXmlModal', 'click', exportMusicXmlFile);
        on('btnExportAbcModal', 'click', exportAbcFile);

        on('btnSaveJson', 'click', () => {
          saveProjectToStorage();
          downloadTextFile((state.title||'symphonix-project')+'.json',snapshot(),'application/json');
          showToast('Saved .json project');
        });

        on('btnLoadJsonTrigger', 'click', () => document.getElementById('jsonFileInput')?.click());
        on('jsonFileInput', 'change', (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            if (openScore(String(reader.result||''))) {

              syncControlsFromState();
              refreshAllViews();
              closeModal('exportModal');
              showToast('Loaded .json project');
            } else {
              showToast('Invalid project file');
            }
          };
          reader.readAsText(file);
          e.target.value = '';
        });

        on('btnDownloadApp', 'click', () => {
if(BUILD.target==='web')downloadTextFile('Symphonix-Offline.html',originalApp,'text/html');else checkRelease(true,true);


        });

        window.addEventListener('keydown', (e) => {
if(byId('studioDialog').open||document.querySelector('.modal-backdrop.open')||!byId('projectChooserScreen').classList.contains('hidden'))return;
          const tag = document.activeElement?.tagName;
          if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
            if (e.key === 'Escape') document.activeElement.blur();
            return;
          }
          if(!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.shiftKey&&/^[1-7]$/.test(e.key)&&!e.target.isContentEditable){e.preventDefault();chooseLength(+e.key-1);return}
          if(panWithArrows(e))return;
          const ctrl = e.ctrlKey || e.metaKey;

          if (e.code === 'Space') {
            e.preventDefault();
            togglePlayPause();
          } else if (e.key === 'Enter' || e.key === 'Home') {
            e.preventDefault();
            stopPlayback(true);
          } else if (!ctrl && (e.key === 'r' || e.key === 'R')) {
            e.preventDefault();
            rewindPlayback(e.shiftKey);
          } else if (ctrl && (e.key === 'b' || e.key === 'B')) {
            e.preventDefault();
            splitAtPlayhead();
          } else if (ctrl && (e.key === 'z' || e.key === 'Z')) {
            e.preventDefault();
            if (e.shiftKey) redo(); else undo();
          } else if (ctrl && (e.key === 'y' || e.key === 'Y')) {
            e.preventDefault();
            redo();
          } else if (ctrl && (e.key === 'c' || e.key === 'C')) {
            e.preventDefault();
            copySelectedNotes();
          } else if (ctrl && (e.key === 'x' || e.key === 'X')) {
            e.preventDefault();
            cutSelectedNotes();
          } else if (ctrl && (e.key === 'v' || e.key === 'V')) {
            e.preventDefault();
            pasteClipboardNotes();
          } else if (ctrl && (e.key === 'd' || e.key === 'D')) {
            e.preventDefault();
            duplicateSelectedNotes();
          } else if (ctrl && (e.key === 'a' || e.key === 'A')) {
            e.preventDefault();
            state.selectedIds.clear();
            state.notes.filter(n => n.voiceId === state.activeVoiceId).forEach(n => state.selectedIds.add(n.id));
            updateSelectionBadge();
            drawAllCanvases();
          } else if (e.key === 'Delete' || e.key === 'Backspace') {
            e.preventDefault();
            deleteSelectedNotes();
          } else if (e.key === 'Escape') {
            state.selectedIds.clear();
            updateSelectionBadge();
            drawAllCanvases();
            document.querySelectorAll('.modal-backdrop.open').forEach(m => m.classList.remove('open'));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            transposeNotes(e.shiftKey ? 12 : 1, true);
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            transposeNotes(e.shiftKey ? -12 : -1, true);
          } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
if(e.altKey)stepMs(-1);else nudgeSelectedTiming(e.shiftKey?-1:-minTile());
          } else if (e.key === 'ArrowRight') {
            e.preventDefault();
if(e.altKey)stepMs(1);else nudgeSelectedTiming(e.shiftKey?1:minTile());
          } else if (e.key === '[') {
            e.preventDefault();
            adjustDuration(-1);
          } else if (e.key === ']') {
            e.preventDefault();
            adjustDuration(1);
          } else if (!ctrl && (e.key === 'b' || e.key === 'B')) {
            setTool('draw');
          } else if (!ctrl && (e.key === 'v' || e.key === 'V')) {
            setTool('select');
          } else if (!ctrl && (e.key === 'e' || e.key === 'E')) {
            setTool('erase');
          } else if (!ctrl && (e.key === 'h' || e.key === 'H')) {
            setTool('pan');
          } else if (!ctrl && (e.key === 'g' || e.key === 'G')) {
            document.getElementById('btnGhost')?.click();
          } else if (!ctrl && (e.key === 'l' || e.key === 'L')) {
            document.getElementById('btnLoop')?.click();
          } else if (!ctrl && (e.key === 'm' || e.key === 'M')) {
            const v = state.voices.find(x => x.id === state.activeVoiceId);
if(v){pushUndo();v.mute=!v.mute;renderSideChannels();saveProjectToStorage()}
          } else if (!ctrl && (e.key === 's' || e.key === 'S')) {
            const v = state.voices.find(x => x.id === state.activeVoiceId);
if(v){pushUndo();v.solo=!v.solo;renderSideChannels();saveProjectToStorage()}
          } else if (e.key === 'Tab') {
            e.preventDefault();
            document.getElementById('btnToggleSideCh')?.click();
          } else if (e.key === 'F7') {
            e.preventDefault();
            setViewMode('roll');
          } else if (e.key === 'F8') {
            e.preventDefault();
            setViewMode('split');
          } else if (e.key === 'F9') {
            e.preventDefault();
            setViewMode('sheet');
          } else if (e.key === '?' || e.key === 'F1') {
            e.preventDefault();
            openModal('keysModal');
          }
        });
      }


// Audio and MIDI
let metro=false,countIn=false,counting=0;
