      function syncActiveRegionKeyUI() {
        const regIdx = getRegionIndexAtTick(state.playheadTick);
        const reg = state.regions[regIdx];
        if (!reg) return;
if(byId('regionKeyBadge'))byId('regionKeyBadge').textContent='Key';

        const keySel = document.getElementById('songKeySelect');
        if (keySel && document.activeElement !== keySel && keySel.value !== reg.key) {
          keySel.value = reg.key;
        }
        lastActiveRegionKey = reg.key;
      }

      // Slice any region at the exact playhead position (anywhere in any bar or region)
      function splitAtPlayhead() {
        normalizeRegions();
        const totalTicks = getTotalTicks();
const sliceTick=clampTime(state.playheadTick,.5,totalTicks-.5);


        const regIdx = state.regions.findIndex(r => sliceTick > r.startTick + 0.01 && sliceTick < r.endTick - 0.01);
        if (regIdx < 0) {
          showToast('Move playhead inside a region (not right on a boundary) to slice');
          return;
        }

        const targetReg = state.regions[regIdx];
        pushUndo();

        // Also slice any sustained note tiles crossing sliceTick
        const straddling = state.notes.filter(n => n.start < sliceTick - 0.01 && (n.start + n.duration) > sliceTick + 0.01);
        const newPieces = [];
        straddling.forEach(n => {
const leftDur=sliceTick-n.start,rightDur=n.start+n.duration-sliceTick;
          if(leftDur>=minTile()&&rightDur>=minTile()){


            n.duration = leftDur;
            newPieces.push({
              id: genId(),
              voiceId: n.voiceId,
              midi: n.midi,
              start: sliceTick,
              duration: rightDur,
              lyric: n.lyric || ''
            });
          }
        });
        if (newPieces.length) state.notes.push(...newPieces);

        const leftReg = {
          id: targetReg.id,
          startTick: targetReg.startTick,
          endTick: sliceTick,
          key: targetReg.key
        };
        const rightReg = {
          id: 'reg_' + Date.now(),
          startTick: sliceTick,
          endTick: targetReg.endTick,
          key: targetReg.key
        };
        state.regions.splice(regIdx, 1, leftReg, rightReg);
state.playheadTick=sliceTick;if(state.isPlaying)resetClock();

        syncControlsFromState();
        refreshAllViews();
        saveProjectToStorage();
showToast('Split at '+formatTickPosition(sliceTick)+' · Choose a new key');
      }
