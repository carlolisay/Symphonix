      function getKeyDef(keyCode) {
        return SONG_KEYS[keyCode || state.songKey] || SONG_KEYS.C_maj;
      }

      function formatTickPosition(tick) {
        const tpb = getTicksPerBar();
        const safeTick = Math.max(0, Math.min(getTotalTicks(), Number(tick) || 0));
        const bar = Math.floor(safeTick / tpb) + 1;
        const beat = Math.floor((safeTick % tpb) / 8) + 1;
        const sub = Math.round(safeTick % 8);
        return 'B' + bar + '.' + beat + (sub ? (':' + sub) : '');
      }

      function normalizeRegions() {
        const totalTicks = Math.max(1, getTotalTicks());
        if (!Array.isArray(state.regions) || !state.regions.length) {
          state.regions = [{ id: 'reg_1', startTick: 0, endTick: totalTicks, key: state.songKey || 'C_maj' }];
          return;
        }
        const sorted = state.regions
          .map((r, i) => {
            const hasTicks = r.startTick != null || r.endTick != null;
            const rawStart = hasTicks ? Number(r.startTick) : (Number(r.startBar) || 0) * getTicksPerBar();
            const rawEnd = hasTicks ? Number(r.endTick) : (Number(r.endBar) || state.bars) * getTicksPerBar();
            return {
              id: r.id || ('reg_' + (i + 1)),
              startTick: Math.max(0, Math.min(totalTicks - 0.5, isNaN(rawStart) ? 0 : rawStart)),
              endTick: Math.max(0.5, Math.min(totalTicks, isNaN(rawEnd) ? totalTicks : rawEnd)),
transposeFrom:r.transposeFrom,
              key: SONG_KEYS[r.key] ? r.key : (state.songKey || 'C_maj')
            };
          })
          .sort((a, b) => a.startTick - b.startTick);

        const cleaned = [];
        let cursor = 0;
        for (let i = 0; i < sorted.length; i++) {
          const r = sorted[i];
          if (r.endTick <= cursor + 0.01) continue;
          const start = cursor;
          const end = (i === sorted.length - 1) ? totalTicks : Math.max(start + 0.5, Math.min(totalTicks, r.endTick));
          cleaned.push({ id: r.id, startTick: start, endTick: end, transposeFrom:r.transposeFrom, key: r.key });
          cursor = end;
          if (cursor >= totalTicks - 0.01) break;
        }
        if (!cleaned.length) {
          cleaned.push({ id: 'reg_1', startTick: 0, endTick: totalTicks, key: state.songKey || 'C_maj' });
        } else {
          cleaned[cleaned.length - 1].endTick = totalTicks;
        }
        state.regions = cleaned;
      }

      function getRegionIndexAtTick(tick) {
        normalizeRegions();
        const totalTicks = getTotalTicks();
        const t = Math.max(0, Math.min(totalTicks - 0.001, Number(tick) || 0));
        const idx = state.regions.findIndex(r => t >= r.startTick - 0.0001 && t < r.endTick - 0.0001);
        return idx >= 0 ? idx : Math.max(0, state.regions.length - 1);
      }

      function getRegionAtTick(tick) {
        return state.regions[getRegionIndexAtTick(tick)] || state.regions[0];
      }

      function isPitchInKey(midi, keyCode) {
        const kd = getKeyDef(keyCode);
        const intervals = kd.mode === 'min' ? MINOR_INTERVALS : MAJOR_INTERVALS;
        const pc = ((midi % 12) - kd.tonic + 12) % 12;
        return intervals.includes(pc);
      }

      function isTonicPitch(midi, keyCode) {
        const kd = getKeyDef(keyCode);
        return (midi % 12) === kd.tonic;
      }

      function midiToName(midi, keyCode) {
        const kd = getKeyDef(keyCode);
        const names = kd.useFlats ? FLAT_NAMES : SHARP_NAMES;
        const oct = Math.floor(midi / 12) - 1;
        return names[midi % 12] + oct;
      }

      function isBlackKey(midi) {
        return [1, 3, 6, 8, 10].includes(midi % 12);
      }

      function getTicksPerBar() {
        switch (state.timeSig) {
          case '3/4': return 24;
          case '6/8': return 24;
          case '2/4': return 16;
          default: return 32;
        }
      }

      function getTotalTicks() {
        return Math.max(1, state.bars) * getTicksPerBar();
      }

      function formatDurationLabel(ticks) {
        const clean = Math.round(ticks * 100) / 100;
        const map = {
          32: '1/1 Whole',
          24: '1/2• Dotted Half',
          16: '1/2 Half',
          12: '1/4• Dotted Quarter',
          8:  '1/4 Quarter',
          6:  '1/8• Dotted Eighth',
          4:  '1/8 Eighth',
          3:  '1/16• Dotted 16th',
          2:  '1/16 Sixteenth',
          1:  '1/32 Thirty-Second',
          0.5:'1/64 Sixty-Fourth'
        };
        return map[clean] || (clean + '/32 Custom');
      }

      function isDottedTicks(ticks) {
        const r = Math.round(ticks * 100) / 100;
        return r === 3 || r === 6 || r === 12 || r === 24 || r === 48;
      }

      function showToast(msg) {
        const el = document.getElementById('toast');
        if (!el) return;
        el.textContent = msg;
        el.classList.add('show');
        clearTimeout(showToast._t);
        showToast._t = setTimeout(() => el.classList.remove('show'), 2200);
      }

      function createEnsembleVoices(type) {
        if (type === 'QUARTET') {
          return [
            { id: 'q_tenor',    short: 'TEN',  name: 'Tenor',    range: 'F3–C5', color: '#ec4899', inst: 'vocal_aah', volume: 0.85, mute: false, solo: false },
            { id: 'q_lead',     short: 'LEAD', name: 'Lead',     range: 'C3–G4', color: '#f97316', inst: 'vocal_aah', volume: 0.92, mute: false, solo: false },
            { id: 'q_baritone', short: 'BARI', name: 'Baritone', range: 'G2–E4', color: '#14b8a6', inst: 'vocal_ooh', volume: 0.84, mute: false, solo: false },
            { id: 'q_bass',     short: 'BASS', name: 'Bass',     range: 'C2–C4', color: '#6366f1', inst: 'vocal_doo', volume: 0.90, mute: false, solo: false },
            { id: 'q_piano',    short: 'PNO',  name: 'Piano',    range: 'A0–C8', color: '#eab308', inst: 'piano',     volume: 0.65, mute: false, solo: false }
          ];
        }
        if (type === 'EMPTY') {
          return [
            { id: 'voice_1', short: 'V1', name: 'Voice 1', range: 'A0–C8', color: '#f43f5e', inst: 'vocal_aah', volume: 0.86, mute: false, solo: false }
          ];
        }
        return [
          { id: 'soprano', short: 'SOP', name: 'Soprano', range: 'C4–A5', color: '#f43f5e', inst: 'vocal_aah', volume: 0.88, mute: false, solo: false },
          { id: 'alto',    short: 'ALT', name: 'Alto',    range: 'G3–D5', color: '#f59e0b', inst: 'vocal_ooh', volume: 0.84, mute: false, solo: false },
          { id: 'tenor',   short: 'TEN', name: 'Tenor',   range: 'C3–G4', color: '#10b981', inst: 'vocal_ooh', volume: 0.84, mute: false, solo: false },
          { id: 'bass',    short: 'BAS', name: 'Bass',    range: 'E2–C4', color: '#3b82f6', inst: 'vocal_doo', volume: 0.90, mute: false, solo: false },
          { id: 'beatbox', short: 'BBX', name: 'Beatbox', range: 'Perc',  color: '#a855f7', inst: 'beatbox',   volume: 0.82, mute: false, solo: false }
        ];
      }
