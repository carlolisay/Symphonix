      function getCanvasMetrics() {
        const totalTicks = getTotalTicks();
        const gridW = Math.max(400, Math.ceil(totalTicks * state.tickWidth));
        const gridH = TOTAL_KEYS * state.rowHeight;
        return { totalTicks, gridW, gridH };
      }

      function resizeRollCanvases() {
        const ruler = document.getElementById('rulerCanvas');
        const keys = document.getElementById('keysCanvas');
        const grid = document.getElementById('gridCanvas');
        const stage = document.getElementById('rollStage');
        if (!ruler || !keys || !grid || !stage) return;

        const { gridW, gridH } = getCanvasMetrics();
        const dpr = Math.min(2, window.devicePixelRatio || 1);

        stage.style.width = (68 + gridW) + 'px';
        stage.style.height = (36 + gridH) + 'px';

        ruler.style.width = gridW + 'px';
        ruler.style.height = '36px';
        ruler.width = Math.round(gridW * dpr);
        ruler.height = Math.round(36 * dpr);

        keys.style.width = '68px';
        keys.style.height = gridH + 'px';
        keys.width = Math.round(68 * dpr);
        keys.height = Math.round(gridH * dpr);

        grid.style.width = gridW + 'px';
        grid.style.height = gridH + 'px';
        grid.width = Math.round(gridW * dpr);
        grid.height = Math.round(gridH * dpr);

        drawAllCanvases();
      }

      function drawAllCanvases() {paintLoop();syncLength();
        drawRulerCanvas();
        drawKeysCanvas();
        drawGridCanvas();
        positionRoll();
      }

      function drawRulerCanvas() {
        const canvas = document.getElementById('rulerCanvas');
        if (!canvas) return;
        normalizeRegions();
        const ctx = canvas.getContext('2d');
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const { totalTicks, gridW } = getCanvasMetrics();
        const tpb = getTicksPerBar();
        const activeRegIdx = getRegionIndexAtTick(state.playheadTick);

        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.fillStyle = '#141824';
        ctx.fillRect(0, 0, gridW, 36);

        // The ruler shows musical time only. Key changes remain editable.
        ctx.font='10px "Segoe UI", sans-serif';
        ctx.textBaseline='middle';ctx.fillStyle='#91a3bd';
        const spacing=msPerTick()*86/state.tickWidth;
        const step=[10,20,50,100,200,500,1000,2000,5000,10000,20000,30000,60000].find(n=>n>=spacing)||60000;
        for(let ms=0;ms<totalTicks*msPerTick();ms+=step){
          const x=ms/msPerTick()*state.tickWidth;
          ctx.fillText(clockText(ms),x+5,8);
        }

        ctx.font = '700 10.5px "Segoe UI", sans-serif';
        ctx.textBaseline = 'middle';

        for (let t = 0; t <= totalTicks; t += 8) {
          const x = t * state.tickWidth;
          const isBar = (t % tpb) === 0;
          ctx.strokeStyle = isBar ? '#475569' : '#263047';
          ctx.lineWidth = isBar ? 1.5 : 1;
          ctx.beginPath();
          ctx.moveTo(x, isBar ? 16 : 24);
          ctx.lineTo(x, 36);
          ctx.stroke();

          if (isBar && t < totalTicks) {
            const barNum = Math.floor(t / tpb) + 1;
            ctx.fillStyle = '#cbd5e1';
            ctx.fillText('Bar ' + barNum, x + 5, 26);
          }
        }

        ctx.restore();
      }

      function drawKeysCanvas() {
        const canvas = document.getElementById('keysCanvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const activeVoice = state.voices.find(v => v.id === state.activeVoiceId);
        const isBeatbox = activeVoice && activeVoice.inst === 'beatbox';
        const activeReg = getRegionAtTick(state.playheadTick);
        const regKey = activeReg ? activeReg.key : state.songKey;

        ctx.save();
        ctx.scale(dpr, dpr);
        ctx.font = '700 10px "Segoe UI", sans-serif';
        ctx.textBaseline = 'middle';

        for (let i = 0; i < TOTAL_KEYS; i++) {
          const midi = MAX_MIDI - i;
          const y = i * state.rowHeight;
          const black = isBlackKey(midi);
          const tonic = isTonicPitch(midi, regKey);

          ctx.fillStyle = black ? '#171c2b' : '#e2e8f0';
          ctx.fillRect(0, y, 68, state.rowHeight);

          if (tonic && !isBeatbox) {
            ctx.fillStyle = '#f97316';
            ctx.fillRect(0, y, 4, state.rowHeight);
          }

          ctx.strokeStyle = '#334155';
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          ctx.moveTo(0, y + state.rowHeight);
          ctx.lineTo(68, y + state.rowHeight);
          ctx.stroke();

          const label = isBeatbox && BEATBOX_NAMES[midi]
            ? BEATBOX_NAMES[midi].slice(0, 9)
            : midiToName(midi, regKey);

          ctx.fillStyle = black ? '#94a3b8' : (tonic ? '#c2410c' : '#0f172a');
          ctx.textAlign = 'right';
          ctx.fillText(label, 62, y + state.rowHeight / 2);
        }
        ctx.restore();
      }

      function drawGridCanvas() {
        const canvas = document.getElementById('gridCanvas');
        if (!canvas) return;
        normalizeRegions();
        const ctx = canvas.getContext('2d');
        const dpr = Math.min(2, window.devicePixelRatio || 1);
        const { totalTicks, gridW, gridH } = getCanvasMetrics();
        const tpb = getTicksPerBar();

        ctx.save();
        ctx.scale(dpr, dpr);

        state.regions.forEach(reg => {
          const rx = reg.startTick * state.tickWidth;
          const rw = (reg.endTick - reg.startTick) * state.tickWidth;
          for (let i = 0; i < TOTAL_KEYS; i++) {
            const midi = MAX_MIDI - i;
            const y = i * state.rowHeight;
            const black = isBlackKey(midi);
            const inKey = isPitchInKey(midi, reg.key);

            ctx.fillStyle = black
              ? '#0c1018'
              : (inKey ? '#121826' : '#0e131e');
            ctx.fillRect(rx, y, rw, state.rowHeight);

            if (isTonicPitch(midi, reg.key)) {
              ctx.strokeStyle = 'rgba(249, 115, 22, 0.28)';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(rx, y + state.rowHeight);
              ctx.lineTo(rx + rw, y + state.rowHeight);
              ctx.stroke();
            } else {
              ctx.strokeStyle = '#182032';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(rx, y + state.rowHeight);
              ctx.lineTo(rx + rw, y + state.rowHeight);
              ctx.stroke();
            }
          }
        });

        for (let t = 0; t <= totalTicks; t += 1) {
          const x = t * state.tickWidth;
          const isBar = (t % tpb) === 0;
          const isBeat = (t % 8) === 0;
          const isEighth = (t % 4) === 0;
          const isSixteenth = (t % 2) === 0;

          if (!isSixteenth && state.tickWidth < 11) continue;
          if (!isEighth && state.tickWidth < 6) continue;

          ctx.strokeStyle = isBar
            ? '#3b4a6b'
            : isBeat
              ? '#26324b'
              : isEighth
                ? '#1c2538'
                : isSixteenth
                  ? '#151c2c'
                  : '#111724';
          ctx.lineWidth = isBar ? 1.5 : 1;
          ctx.beginPath();
          ctx.moveTo(x, 0);
          ctx.lineTo(x, gridH);
          ctx.stroke();
        }

        for (let r = 1; r < state.regions.length; r++) {
          const sx = state.regions[r].startTick * state.tickWidth;
          ctx.save();
          ctx.strokeStyle = '#f97316';
          ctx.lineWidth = 2;
          ctx.setLineDash([5, 4]);
          ctx.beginPath();
          ctx.moveTo(sx, 0);
          ctx.lineTo(sx, gridH);
          ctx.stroke();
          ctx.restore();
        }

        if (state.ghostEnabled) {
          state.notes.forEach(n => {
            if (n.voiceId === state.activeVoiceId) return;
            const v = state.voices.find(x => x.id === n.voiceId);
            if (!v || v.mute) return;
            const row = MAX_MIDI - n.midi;
            if (row < 0 || row >= TOTAL_KEYS) return;
            const x = n.start * state.tickWidth;
            const w = Math.max(4, n.duration * state.tickWidth - 1);
            const y = row * state.rowHeight + 2;
            const h = Math.max(6, state.rowHeight - 4);

            ctx.fillStyle = hexToRgba(v.color, 0.16);
            ctx.strokeStyle = hexToRgba(v.color, 0.38);
            ctx.lineWidth = 1;
            roundRectPath(ctx, x, y, w, h, 4);
            ctx.fill();
            ctx.stroke();
          });
        }

        const activeVoice = state.voices.find(v => v.id === state.activeVoiceId);
        const activeColor = activeVoice ? activeVoice.color : '#38bdf8';

        ctx.font = '700 10px "Segoe UI", sans-serif';
        ctx.textBaseline = 'middle';

        state.notes.forEach(n => {
          if (n.voiceId !== state.activeVoiceId) return;
          const row = MAX_MIDI - n.midi;
          if (row < 0 || row >= TOTAL_KEYS) return;
          const x = n.start * state.tickWidth;
          const w = Math.max(5, n.duration * state.tickWidth - 1);
          const y = row * state.rowHeight + 1.5;
          const h = Math.max(7, state.rowHeight - 3);
          const selected = state.selectedIds.has(n.id);
          const dotted = isDottedTicks(n.duration);

          ctx.fillStyle = selected ? '#38bdf8' : activeColor;
          roundRectPath(ctx, x, y, w, h, 4);
          ctx.fill();

          if(outOfRange(n,activeVoice)){ctx.fillStyle='#ffdd68';ctx.fillRect(x,y,Math.min(5,w),h);}
          ctx.strokeStyle = selected ? '#ffffff' : (dotted ? '#fde047' : 'rgba(255,255,255,0.45)');
          ctx.lineWidth = selected ? 1.8 : 1.1;
          ctx.stroke();

          if (w > 22) {
            ctx.fillStyle = selected ? '#082f49' : '#ffffff';
            ctx.textAlign = 'left';
            const noteReg = getRegionAtTick(n.start);
            const lbl = midiToName(n.midi, noteReg && noteReg.key) + (dotted ? '•' : '') + (n.lyric ? ' "' + n.lyric + '"' : '');
            ctx.save();
            ctx.beginPath();
            ctx.rect(x + 2, y, w - 4, h);
            ctx.clip();
            ctx.fillText(lbl, x + 5, y + h / 2);
            ctx.restore();
          }
        });

        if (dragState && dragState.mode === 'marquee') {
          const rx = Math.min(dragState.startX, dragState.curX);
          const ry = Math.min(dragState.startY, dragState.curY);
          const rw = Math.abs(dragState.curX - dragState.startX);
          const rh = Math.abs(dragState.curY - dragState.startY);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 1.2;
          ctx.fillRect(rx, ry, rw, rh);
          ctx.strokeRect(rx, ry, rw, rh);
        }

        ctx.restore();
      }

      function roundRectPath(ctx, x, y, w, h, r) {
        const rad = Math.min(r, w / 2, h / 2);
        ctx.beginPath();
        ctx.moveTo(x + rad, y);
        ctx.arcTo(x + w, y, x + w, y + h, rad);
        ctx.arcTo(x + w, y + h, x, y + h, rad);
        ctx.arcTo(x, y + h, x, y, rad);
        ctx.arcTo(x, y, x + w, y, rad);
        ctx.closePath();
      }

      function hexToRgba(hex, alpha) {
        const clean = (hex || '#38bdf8').replace('#', '');
        const num = parseInt(clean.length === 3
          ? clean.split('').map(c => c + c).join('')
          : clean, 16);
        const r = (num >> 16) & 255;
        const g = (num >> 8) & 255;
        const b = num & 255;
        return 'rgba(' + r + ',' + g + ',' + b + ',' + alpha + ')';
      }

      let dragState = null;

      // Project timing uses eight ticks per quarter. Convert tolerance at the current tempo.
