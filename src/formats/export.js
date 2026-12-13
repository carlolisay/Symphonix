      function exportMusicXmlFile(sheetOnly=false) {
        const parts=sheetOnly===true?selectedParts():state.voices;
        const suffix=sheetOnly===true?'-'+state.sheetKind:'';
        if(!parts.length)return showToast('No parts on this sheet');
        const kd = getKeyDef();
        const [beats, beatType] = state.timeSig.split('/');
        const semiToXml = [
          { step: 'C', alter: 0 }, { step: 'C', alter: 1 }, { step: 'D', alter: 0 },
          { step: 'E', alter: -1 }, { step: 'E', alter: 0 }, { step: 'F', alter: 0 },
          { step: 'F', alter: 1 }, { step: 'G', alter: 0 }, { step: 'A', alter: -1 },
          { step: 'A', alter: 0 }, { step: 'B', alter: -1 }, { step: 'B', alter: 0 }
        ];
        const tpb = getTicksPerBar();

        let xml = `<?xml version="1.0" encoding="UTF-8"?>\n<score-partwise version="3.1">\n  <work><work-title>${escapeHtml(state.title)}</work-title></work>\n  <part-list>\n`;
        parts.forEach((v, idx) => {
          xml += `    <score-part id="P${idx + 1}"><part-name>${escapeHtml(v.name)}</part-name></score-part>\n`;
        });
        xml += `  </part-list>\n`;

        parts.forEach((v, idx) => {
          xml += `  <part id="P${idx + 1}">\n`;
          for (let b = 0; b < state.bars; b++) {
            xml += `    <measure number="${b + 1}">\n`;
            if (b === 0) {
              xml += `      <attributes><divisions>480</divisions><key><fifths>${kd.fifths}</fifths><mode>${kd.mode==='min'?'minor':'major'}</mode></key><time><beats>${beats}</beats><beat-type>${beatType}</beat-type></time></attributes>\n`;
 if(idx===0)xml+='<direction><direction-type><words>♩ = '+state.bpm+'</words></direction-type><sound tempo="'+state.bpm+'"/></direction>';
            }
            const bStart = b * tpb;
            const bEnd = bStart + tpb;
            const lanes=[[]];
            const pieces=state.notes.filter(n=>n.voiceId===v.id&&n.start<bEnd&&n.start+n.duration>bStart)
              .map(n=>({n,start:Math.max(n.start,bStart),end:Math.min(n.start+n.duration,bEnd)}))
              .sort((a,b)=>a.start-b.start||b.end-a.end);
            for(const p of pieces){
              let lane=lanes.find(l=>l.at(-1)?.start===p.start)||lanes.find(l=>!l.length||l.at(-1).end<=p.start);
              if(!lane){lane=[];lanes.push(lane)}
              if(lane.at(-1)?.start===p.start)lane.at(-1).group.push(p.n);
              else lane.push({...p,group:[p.n]});
            }
            lanes.forEach((lane,j)=>{
              if(j)xml+='<backup><duration>'+tpb*60+'</duration></backup>';
              let cursor=bStart;
              const rest=t=>{if(t>cursor)xml+='<note><rest/><duration>'+Math.round((t-cursor)*60)+'</duration><voice>'+(j+1)+'</voice></note>'};
              for(const g of lane){
                rest(g.start);
                g.group.forEach((n,k)=>{
                  const info=semiToXml[n.midi%12],oct=Math.floor(n.midi/12)-1;
                  const stop=n.start<bStart,start=n.start+n.duration>bEnd;
                  const tie=tag=>(stop?'<'+tag+' type="stop"/>':'')+(start?'<'+tag+' type="start"/>':'');
                  xml+='<note>'+(k?'<chord/>':'')+'<pitch><step>'+info.step+'</step>'+(info.alter?'<alter>'+info.alter+'</alter>':'')+'<octave>'+oct+'</octave></pitch><duration>'+Math.max(1,Math.round((Math.min(n.start+n.duration,bEnd)-g.start)*60))+'</duration>'+tie('tie')+'<voice>'+(j+1)+'</voice>'+(start||stop?'<notations>'+tie('tied')+'</notations>':'')+(n.lyric&&!stop?'<lyric><text>'+escapeHtml(n.lyric)+'</text></lyric>':'')+'</note>';
                });
                cursor=g.end;
              }
              rest(bEnd);
            });

            xml += `    </measure>\n`;
          }
          xml += `  </part>\n`;
        });
        xml += `</score-partwise>`;

        downloadTextFile((state.title || 'symphonix-score') + suffix + '.musicxml', xml, 'application/vnd.recordare.musicxml+xml');
        showToast('Exported .musicxml');
      }

      function exportAbcFile(sheetOnly=false) {
        const parts=sheetOnly===true?selectedParts():state.voices;
        const suffix=sheetOnly===true?'-'+state.sheetKind:'';
        if(!parts.length)return showToast('No parts on this sheet');
        const kd = getKeyDef();
        const tpb = getTicksPerBar();
        const pitchNames = ['C', '^C', 'D', '_E', 'E', 'F', '^F', 'G', '_A', 'A', '_B', 'B'];
        let abc = `X:1\nT:${state.title}\nM:${state.timeSig}\nL:1/32\nQ:1/4=${state.bpm}\nK:${abcKeyName(kd)}\n`;

        parts.forEach((v, idx) => {
          abc += `V:${idx + 1} name="${v.name}"\n`;
          for (let b = 0; b < state.bars; b++) {
            const bStart = b * tpb;
            const bEnd = bStart + tpb;
            const bNotes = state.notes
              .filter(n => n.voiceId === v.id && n.start >= bStart && n.start < bEnd)
              .sort((a, c) => a.start - c.start);
            let cursor = bStart;
            let barStr = '';
            bNotes.forEach(n => {
              if (n.start > cursor) {
                barStr += 'z' + Math.round(n.start - cursor) + ' ';
              }
              const pc = n.midi % 12;
              const oct = Math.floor(n.midi / 12) - 1;
              let sym = pitchNames[pc];
              if (oct >= 5) {
                sym = sym.toLowerCase() + "'".repeat(oct - 5);
              } else if (oct <= 3) {
                sym = sym + ','.repeat(4 - oct);
              }
              barStr += sym + Math.max(1, Math.round(n.duration)) + ' ';
              cursor = Math.max(cursor, n.start + n.duration);
            });
            if (cursor < bEnd) {
              barStr += 'z' + Math.round(bEnd - cursor) + ' ';
            }
            abc += barStr.trim() + ' | ';
          }
          abc += '\n';
        });

        downloadTextFile((state.title || 'symphonix-score') + suffix + '.abc', abc, 'text/plain');
        showToast('Exported .abc');
      }

      async function exportOfflineWav() {
        const OfflineCtx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
        if (!OfflineCtx) {
          showToast('OfflineAudioContext not supported in this browser');
          return;
        }
        showToast('Rendering WAV audio...');
        const secPerTick = (60 / state.bpm) / 8;
        const totalSec = getTotalTicks() * secPerTick + 0.6;
        const sampleRate = 44100;
        const offCtx = new OfflineCtx(2, Math.ceil(totalSec * sampleRate), sampleRate);
        const noiseBuf = synth.createNoiseBuffer(offCtx);

        state.notes.forEach(n => {
          const v = state.voices.find(vx => vx.id === n.voiceId);
          if (!v || !isVoiceAudible(v)) return;
          synth.triggerNote(offCtx, noiseBuf, v, n.midi, n.start * secPerTick, n.duration * secPerTick);
        });

        const rendered = await offCtx.startRendering();
        const wavBlob = audioBufferToWavBlob(rendered);
await deliver((state.title||'Mix')+'.wav',wavBlob);






      }

      function audioBufferToWavBlob(buffer) {
        const numCh = buffer.numberOfChannels;
        const sampleRate = buffer.sampleRate;
        const len = buffer.length * numCh * 2;
        const ab = new ArrayBuffer(44 + len);
        const view = new DataView(ab);
        const writeStr = (off, s) => { for (let i = 0; i < s.length; i++) view.setUint8(off + i, s.charCodeAt(i)); };

        writeStr(0, 'RIFF');
        view.setUint32(4, 36 + len, true);
        writeStr(8, 'WAVE');
        writeStr(12, 'fmt ');
        view.setUint32(16, 16, true);
        view.setUint16(20, 1, true);
        view.setUint16(22, numCh, true);
        view.setUint32(24, sampleRate, true);
        view.setUint32(28, sampleRate * numCh * 2, true);
        view.setUint16(32, numCh * 2, true);
        view.setUint16(34, 16, true);
        writeStr(36, 'data');
        view.setUint32(40, len, true);

        let offset = 44;
        for (let i = 0; i < buffer.length; i++) {
          for (let ch = 0; ch < numCh; ch++) {
            const sample = Math.max(-1, Math.min(1, buffer.getChannelData(ch)[i]));
            view.setInt16(offset, sample < 0 ? sample * 0x8000 : sample * 0x7fff, true);
            offset += 2;
          }
        }
        return new Blob([ab], { type: 'audio/wav' });
      }

      function downloadTextFile(filename, content, mime) {
return deliver(filename,new Blob([content],{type:mime}));






      }
