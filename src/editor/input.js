      function setupCanvasEvents() {
        const grid = document.getElementById('gridCanvas');
        const ruler = document.getElementById('rulerCanvas');
        const keys = document.getElementById('keysCanvas');
        const scrollArea = document.getElementById('rollScrollArea');
        if (!grid || !ruler || !keys || !scrollArea) return;

byId('posReadout').onclick=timePanel;
        ruler.addEventListener('pointerdown', (e) => {
          beginScrub();
          ruler.setPointerCapture(e.pointerId);
          const rect = ruler.getBoundingClientRect();
          const x = e.clientX - rect.left;
          setPlayheadFromGridX(x, e.altKey);
          dragState = { mode: 'playhead', source: 'ruler' };
        });

        ruler.addEventListener('pointermove', (e) => {
          if (!dragState || dragState.mode !== 'playhead') return;
          const rect = ruler.getBoundingClientRect();
          setPlayheadFromGridX(e.clientX - rect.left, e.altKey);
        });

        const finishRulerPointer = (e) => {
          if (dragState && dragState.mode === 'playhead' && dragState.source === 'ruler') {
            try { ruler.releasePointerCapture(e.pointerId); } catch (err) {}
dragState=null;finishScrub();
          }
        };
        ruler.addEventListener('pointerup', finishRulerPointer);
        ruler.addEventListener('pointercancel', finishRulerPointer);

        keys.addEventListener('pointerdown', (e) => {
          const rect = keys.getBoundingClientRect();
          const row = Math.floor((e.clientY - rect.top) / state.rowHeight);
          const midi = Math.max(MIN_MIDI, Math.min(MAX_MIDI, MAX_MIDI - row));
          const v = state.voices.find(x => x.id === state.activeVoiceId);
          if (v) synth.previewNote(v, midi, 4);
        });

        grid.addEventListener('pointermove', (e) => {
          const rect = grid.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;

          if (!dragState) {
if(isNearPlayheadLine(x)&&!hitTestNote(x,y)&&!e.altKey){
              grid.style.cursor = 'ew-resize';
              return;
            }
            if (state.tool === 'pan') {
              grid.style.cursor = 'grab';
              return;
            }
            if (state.tool === 'erase') {
              grid.style.cursor = 'not-allowed';
              return;
            }
            const hit = hitTestNote(x, y);
            if (hit && (hit.edge === 'left' || hit.edge === 'right')) {
              grid.style.cursor = 'ew-resize';
            } else if (hit) {
              grid.style.cursor = 'move';
            } else {
              grid.style.cursor = state.tool === 'select' ? 'crosshair' : 'cell';
            }
            return;
          }

          if (dragState.mode === 'playhead') {
            setPlayheadFromGridX(x, e.altKey);
            return;
          }

          if (dragState.mode === 'pan') {
            scrollArea.scrollLeft = dragState.startScrollLeft - (e.clientX - dragState.clientX);
            scrollArea.scrollTop = dragState.startScrollTop - (e.clientY - dragState.clientY);
            return;
          }

          if (dragState.mode === 'erase') {
            const hit = hitTestNote(x, y);
            if (hit) {
              state.notes = state.notes.filter(n => n.id !== hit.note.id);
              state.selectedIds.delete(hit.note.id);
              drawAllCanvases();
              renderSideChannels();
            }
            return;
          }

          if (dragState.mode === 'marquee') {
            dragState.curX = x;
            dragState.curY = y;
            const minX = Math.min(dragState.startX, x);
            const maxX = Math.max(dragState.startX, x);
            const minY = Math.min(dragState.startY, y);
            const maxY = Math.max(dragState.startY, y);

            state.selectedIds.clear();
            state.notes.forEach(n => {
              if (n.voiceId !== state.activeVoiceId) return;
              const nx1 = n.start * state.tickWidth;
              const nx2 = (n.start + n.duration) * state.tickWidth;
              const row = MAX_MIDI - n.midi;
              const ny1 = row * state.rowHeight;
              const ny2 = ny1 + state.rowHeight;
              if (nx2 >= minX && nx1 <= maxX && ny2 >= minY && ny1 <= maxY) {
                state.selectedIds.add(n.id);
              }
            });
            updateSelectionBadge();
            drawAllCanvases();
            return;
          }

if(['draw_create','resize_right','resize_left','move'].includes(dragState.mode))dragTiles(x,y,e.altKey);

        });

        grid.addEventListener('pointerdown', (e) => {
          grid.setPointerCapture(e.pointerId);
          const rect = grid.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;

          if (e.button === 1 || state.tool === 'pan') {
            dragState = {
              mode: 'pan',
              clientX: e.clientX,
              clientY: e.clientY,
              startScrollLeft: scrollArea.scrollLeft,
              startScrollTop: scrollArea.scrollTop
            };
            grid.style.cursor = 'grabbing';
            return;
          }

if(isNearPlayheadLine(x)&&!hitTestNote(x,y)&&!e.altKey&&e.button===0&&state.tool!=='erase'){
beginScrub();setPlayheadFromGridX(x);
            dragState = { mode: 'playhead', source: 'grid' };
            return;
          }

          if (e.button === 2 || state.tool === 'erase') {
            const hit = hitTestNote(x, y);
            pushUndo();
            if (hit) {
              state.notes = state.notes.filter(n => n.id !== hit.note.id);
              state.selectedIds.delete(hit.note.id);
            }
            dragState = { mode: 'erase' };
            drawAllCanvases();
            renderSideChannels();
            return;
          }

          const hit = hitTestNote(x, y);

          if (hit && (hit.edge === 'right' || hit.edge === 'left')) {
            pushUndo();
            if (!state.selectedIds.has(hit.note.id)) {
              state.selectedIds.clear();
              state.selectedIds.add(hit.note.id);
              updateSelectionBadge();
            }
            const targets = state.notes.filter(n => state.selectedIds.has(n.id));
            dragState = {
              mode: hit.edge === 'right' ? 'resize_right' : 'resize_left',
startX:x,startY:y,primaryId:hit.note.id,

              items: targets.map(n => ({ note: n, origStart: n.start, origDur: n.duration }))
            };
            drawAllCanvases();
            return;
          }

          if (hit && hit.edge === 'body') {
            if (e.shiftKey) {
              if (state.selectedIds.has(hit.note.id)) state.selectedIds.delete(hit.note.id);
              else state.selectedIds.add(hit.note.id);
              updateSelectionBadge();
              drawAllCanvases();
              return;
            }
            pushUndo();
            if (!state.selectedIds.has(hit.note.id)) {
              state.selectedIds.clear();
              state.selectedIds.add(hit.note.id);
              updateSelectionBadge();
            }
            const v = state.voices.find(vx => vx.id === state.activeVoiceId);
            if (v) synth.previewNote(v, hit.note.midi, hit.note.duration);
            const targets = state.notes.filter(n => state.selectedIds.has(n.id));
            dragState = {
              mode: 'move',
              primaryId: hit.note.id,
              startX: x,
              startY: y,
items:targets.map(n=>({note:n,origStart:n.start,origDur:n.duration,origMidi:n.midi}))
            };
            drawAllCanvases();
            return;
          }

          if (state.tool === 'select') {
            if (!e.shiftKey) state.selectedIds.clear();
            updateSelectionBadge();
            dragState = { mode: 'marquee', startX: x, startY: y, curX: x, curY: y };
            drawAllCanvases();
            return;
          }

          const row = Math.floor(y / state.rowHeight);
          const midi = Math.max(MIN_MIDI, Math.min(MAX_MIDI, MAX_MIDI - row));
const aligned=magnet(x/state.tickWidth,[0],new Set(),0,getTotalTicks()-minTile(),e.altKey);
          const startTick=aligned.tick;
          const initialDur=Math.min(getTotalTicks()-startTick,Math.max(minTile(),state.defaultDuration||4));

          pushUndo();
          const newNote = {
            id: genId(),
            voiceId: state.activeVoiceId,
            midi,
            start: startTick,
            duration: initialDur,
            lyric: ''
          };
          state.notes.push(newNote);
          state.selectedIds.clear();
          state.selectedIds.add(newNote.id);
          updateSelectionBadge();

          const v = state.voices.find(vx => vx.id === state.activeVoiceId);
          if (v) synth.previewNote(v, midi, initialDur);

          dragState = {
            mode: 'draw_create',
            note: newNote,
anchorTick:startTick,startX:x,
            didDragLength: false
          };
tileStatus(newNote,aligned.label);drawAllCanvases();
        });

        const finishPointer = (e) => {
          if (!dragState) return;
          const wasPlayhead = dragState.mode === 'playhead';
          try { grid.releasePointerCapture(e.pointerId); } catch (err) {}
          dragState = null;
          if (wasPlayhead) {
finishScrub();drawAllCanvases();
            updateSheetPlayhead();
            return;
          }
        updateSelectionBadge();renderSideChannels();
          renderLiveSheetMusic();
          saveProjectToStorage();
        };

        grid.addEventListener('pointerup', finishPointer);
        grid.addEventListener('pointercancel', finishPointer);
        grid.addEventListener('contextmenu', (e) => e.preventDefault());

        scrollArea.addEventListener('wheel', (e) => {
          if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const rect = scrollArea.getBoundingClientRect();
            const mouseX = e.clientX - rect.left + scrollArea.scrollLeft - 68;
            const anchorTick = Math.max(0, mouseX / state.tickWidth);
            const factor = e.deltaY < 0 ? 1.15 : 0.87;
            setZoomX(state.tickWidth * factor);
            scrollArea.scrollLeft = Math.max(0, anchorTick * state.tickWidth - (e.clientX - rect.left - 68));
          } else if (e.altKey) {
            e.preventDefault();
            const factor = e.deltaY < 0 ? 1.12 : 0.89;
            setZoomY(state.rowHeight * factor);
          } else if (e.shiftKey) {
            e.preventDefault();
            scrollArea.scrollLeft += e.deltaY;
          }
        }, { passive: false });

        let pinchDist = 0;
        scrollArea.addEventListener('touchstart', (e) => {
          if (e.touches.length === 2) {
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            pinchDist = Math.hypot(dx, dy);
          }
        }, { passive: true });

        scrollArea.addEventListener('touchmove', (e) => {
          if (e.touches.length === 2 && pinchDist > 0) {
            e.preventDefault();
            const dx = e.touches[0].clientX - e.touches[1].clientX;
            const dy = e.touches[0].clientY - e.touches[1].clientY;
            const newDist = Math.hypot(dx, dy);
            const ratio = newDist / pinchDist;
            pinchDist = newDist;
            setZoomX(state.tickWidth * ratio);
          }
        }, { passive: false });
      }

      function setZoomX(newTickWidth) {
        state.tickWidth = Math.max(5, Math.min(48, newTickWidth));
        const lbl = document.getElementById('zoomXLabel');
        if (lbl) lbl.textContent = Math.round((state.tickWidth / 16) * 100) + '%';
        resizeRollCanvases();
      }

      function setZoomY(newRowHeight) {
        state.rowHeight = Math.max(12, Math.min(36, Math.round(newRowHeight)));
        const lbl = document.getElementById('zoomYLabel');
        if (lbl) lbl.textContent = Math.round((state.rowHeight / 20) * 100) + '%';
        resizeRollCanvases();
      }

      function fitZoomToViewport() {
        const scrollArea = document.getElementById('rollScrollArea');
        if (!scrollArea) return;
        const availW = Math.max(300, scrollArea.clientWidth - 76);
        setZoomX(availW / Math.max(1, getTotalTicks()));
      }
