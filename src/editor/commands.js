      function updateSelectionBadge() {
        const badge = document.getElementById('selectionBadge');
const selected=getSelectedNotes();
        if(badge)badge.textContent=selected.length===1?'Timing · ms':selected.length+' sel';
        tileStatus(selected.length===1?selected[0]:null);
      }

      function getSelectedNotes() {
        return state.notes.filter(n => state.selectedIds.has(n.id));
      }

      function deleteSelectedNotes() {
        const sel = getSelectedNotes();
        if (!sel.length) return;
        pushUndo();
        state.notes = state.notes.filter(n => !state.selectedIds.has(n.id));
        state.selectedIds.clear();
        updateSelectionBadge();
        refreshAllViews();
        saveProjectToStorage();
      }

      function copySelectedNotes() {
        const sel = getSelectedNotes();
        if (!sel.length) {
          showToast('Select notes first');
          return;
        }
        const minStart = Math.min(...sel.map(n => n.start));
        state.clipboard = sel.map(n => ({
          midi: n.midi,
          offset: n.start - minStart,
          duration: n.duration,
          lyric: n.lyric || ''
        }));
        showToast('Copied ' + sel.length + ' note' + (sel.length === 1 ? '' : 's'));
      }

      function cutSelectedNotes() {
        copySelectedNotes();
        deleteSelectedNotes();
      }

      function pasteClipboardNotes() {
        if (!state.clipboard.length) {
          showToast('Clipboard is empty');
          return;
        }
        pushUndo();
const span=Math.max(...state.clipboard.map(n=>n.offset+n.duration));
        const baseTick=magnet(state.playheadTick,[0,span],new Set(),0,Math.max(0,getTotalTicks()-span),false).tick;
        state.selectedIds.clear();
        state.clipboard.forEach(item => {
const start=baseTick+item.offset;if(start>=getTotalTicks())return;
          const id = genId();
          state.notes.push({
            id,
            voiceId: state.activeVoiceId,
            midi: item.midi,
            start,
duration:Math.min(item.duration,getTotalTicks()-start),
            lyric: item.lyric
          });
          state.selectedIds.add(id);
        });
        updateSelectionBadge();
        refreshAllViews();
        saveProjectToStorage();
        showToast('Pasted ' + state.clipboard.length + ' note' + (state.clipboard.length === 1 ? '' : 's'));
      }

      function duplicateSelectedNotes() {
        const sel = getSelectedNotes();
        if (!sel.length) return;
        pushUndo();
        const minStart = Math.min(...sel.map(n => n.start));
        const maxEnd = Math.max(...sel.map(n => n.start + n.duration));
const span=maxEnd-minStart;
        if(maxEnd+span>getTotalTicks()+1e-8){showToast('Add a bar for the duplicate');return}
        state.selectedIds.clear();
        sel.forEach(n => {
          const id = genId();
          state.notes.push({
            id,
            voiceId: n.voiceId,
            midi: n.midi,
start:n.start+span,
            duration: n.duration,
            lyric: n.lyric || ''
          });
          state.selectedIds.add(id);
        });
        updateSelectionBadge();
        refreshAllViews();
        saveProjectToStorage();
      }

      function transposeNotes(semis, onlySelected = true) {
        const targets = onlySelected && state.selectedIds.size > 0
          ? getSelectedNotes()
          : state.notes.filter(n => n.voiceId === state.activeVoiceId);
        if (!targets.length) return;
        pushUndo();
        targets.forEach(n => {
          n.midi = Math.max(MIN_MIDI, Math.min(MAX_MIDI, n.midi + semis));
        });
        refreshAllViews();
        saveProjectToStorage();
      }

      function adjustDuration(deltaTicks) {
        const sel = getSelectedNotes();
        if (sel.length > 0) {
          pushUndo();
          sel.forEach(n => {
            n.duration = Math.max(0.5, Math.min(getTotalTicks() - n.start, n.duration + deltaTicks));
            state.defaultDuration = n.duration;
          });
          refreshAllViews();
          saveProjectToStorage();
        } else {
          state.defaultDuration = Math.max(0.5, Math.min(32, (state.defaultDuration || 4) + deltaTicks));
          syncLength();showToast('Default draw length: ' + state.defaultDuration + '/32');
        }
      }

      function nudgeSelectedTiming(deltaTicks) {
        const sel = getSelectedNotes();
        if (!sel.length) return;
const shift=clampTime(deltaTicks,-Math.min(...sel.map(n=>n.start)),getTotalTicks()-Math.max(...sel.map(n=>n.start+n.duration)));
        if(!shift)return;
        pushUndo();sel.forEach(n=>n.start+=shift);

        refreshAllViews();
        saveProjectToStorage();
      }
