      function parseAbcNotation(abcText) {
        const lines = abcText.split(/\r?\n/);
let parsedTitle='',abcKey='',abcBpm=0;const importedVoices=state.voices.slice(),voiceNames=new Map();
        let parsedTimeSig = state.timeSig;
        let defaultLen = 0.125;
        let currentVoiceIdx = 0;
        const voiceMap=new Map(),cursors=new Map();
        const importedNotes = [];
        let maxTick = 0;

        const pitchBase = { C: 60, D: 62, E: 64, F: 65, G: 67, A: 69, B: 71 };

        lines.forEach(rawLine => {
          const line = rawLine.trim();
          if (!line || line.startsWith('%')) return;
          if (line.startsWith('T:')) {
            parsedTitle = line.slice(2).trim();
            return;
          }
if(line.startsWith('K:')){abcKey=Object.keys(SONG_KEYS).find(k=>abcKeyName(SONG_KEYS[k])===line.slice(2).trim());return}
if(line.startsWith('Q:')){abcBpm=Number(line.split('=').at(-1));return}
          if (line.startsWith('M:')) {
            const m = line.slice(2).trim();
            if (['4/4', '3/4', '6/8', '2/4'].includes(m)) parsedTimeSig = m;
            return;
          }
          if (line.startsWith('L:')) {
            const parts = line.slice(2).trim().split('/');
            if (parts.length === 2 && Number(parts[1]) > 0) {
              defaultLen = Number(parts[0]) / Number(parts[1]);
            }
            return;
          }
          if (line.startsWith('V:')) {
            const token = line.slice(2).trim().split(/\s+/)[0];
            if (!voiceMap.has(token)) {
              voiceMap.set(token,voiceMap.size);
            }
            currentVoiceIdx = voiceMap.get(token);
voiceNames.set(currentVoiceIdx,line.match(/name="([^"]+)"/)?.[1]);
            return;
          }
          if (/^[A-Za-z]:/.test(line)) return;

const voice=partAt(importedVoices,currentVoiceIdx,voiceNames.get(currentVoiceIdx));
          if (!voice) return;
          let cursor=cursors.get(currentVoiceIdx)||0;

          const tokenRegex = /([\^_=]?)([A-Ga-gz])([,']*)(\d*(?:\/\d*)?)/g;
          let match;
          while ((match = tokenRegex.exec(line)) !== null) {
            const acc = match[1];
            const letter = match[2];
            const octMarks = match[3];
            const lenStr = match[4];

            let mult = 1;
            if (lenStr) {
              if (lenStr.includes('/')) {
                const [numS, denS] = lenStr.split('/');
                const num = numS ? Number(numS) : 1;
                const den = denS ? Number(denS) : 2;
                mult = num / den;
              } else {
                mult = Number(lenStr);
              }
}
const ticks=Math.max(.5,Math.round(defaultLen*64*mult)/2);


            if (letter === 'z') {
              cursor += ticks;
maxTick=Math.max(maxTick,cursor);
              continue;
            }

            const upper = letter.toUpperCase();
            let midi = pitchBase[upper] + (letter === upper ? 0 : 12);
            for (let c = 0; c < octMarks.length; c++) {
              if (octMarks[c] === "'") midi += 12;
              if (octMarks[c] === ',') midi -= 12;
            }
            if (acc === '^') midi += 1;
            if (acc === '_') midi -= 1;
            midi = Math.max(MIN_MIDI, Math.min(MAX_MIDI, midi));

            importedNotes.push({
              id: genId(),
              voiceId: voice.id,
              midi,
              start: cursor,
              duration: ticks,
              lyric: ''
            });
            cursor += ticks;
            if (cursor > maxTick) maxTick = cursor;
          }
          cursors.set(currentVoiceIdx,cursor);
        });

        if (!importedNotes.length) {
          showToast('No notes found in ABC text');
          return;
        }

pushUndo();state.voices=importedVoices;if(abcKey)state.songKey=abcKey;if(abcBpm>=40&&abcBpm<=240)state.bpm=abcBpm;
        if (parsedTitle) state.title = parsedTitle;
        state.timeSig = parsedTimeSig;
        const tpb = getTicksPerBar();
        state.bars = Math.max(1, Math.min(64, Math.ceil(maxTick / tpb)));
        state.regions = [{ id: 'reg_1', startTick: 0, endTick: getTotalTicks(), key: state.songKey }];
        state.loopEnabled=false;state.loopA=0;state.loopB=null;state.loopFull=false;state.notes = importedNotes;
        state.selectedIds.clear();
        syncControlsFromState();
        refreshAllViews();
        saveProjectToStorage();
        closeModal('importModal');
        showToast('Imported ' + importedNotes.length + ' notes from ABC');
      }

      function parseMusicXml(xmlText) {
        const parser = new DOMParser();
        const doc = parser.parseFromString(xmlText, 'application/xml');
        const parts = Array.from(doc.querySelectorAll('part'));
        if (!parts.length) {
          showToast('Invalid MusicXML file');
          return;
        }

        const stepToSemi = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
        const importedNotes = [];
        let maxTick = 0;

        const workTitle=doc.querySelector('work-title, movement-title');
const importedVoices=state.voices.slice(),names=Array.from(doc.querySelectorAll('score-part part-name'));

        parts.forEach((part, pIdx) => {
const voice=partAt(importedVoices,pIdx,names[pIdx]?.textContent);
          if (!voice) return;
          let divisions = 8;
let cursor=0,lastStart=0;const ties=new Map();

          part.querySelectorAll('measure').forEach(measure => {
            const divEl = measure.querySelector('attributes > divisions');
            if (divEl) divisions = Math.max(1, Number(divEl.textContent) || 8);

let measureEnd=cursor;
            measure.querySelectorAll(':scope > note, :scope > backup, :scope > forward').forEach(noteEl => {
              const isChord = Boolean(noteEl.querySelector('chord'));
              const isRest = Boolean(noteEl.querySelector('rest'));
              const durVal = Number(noteEl.querySelector('duration')?.textContent || divisions);
              const ticks = Math.max(.001, durVal*8/divisions);
              if(!Number.isFinite(ticks))return;
              if(noteEl.localName!=='note'){cursor+=ticks*(noteEl.localName==='backup'?-1:1);measureEnd=Math.max(measureEnd,cursor);return}
              const noteStart = isChord ? lastStart : cursor;
              lastStart=noteStart;


              if (!isRest) {
                const step = noteEl.querySelector('pitch > step')?.textContent?.trim() || 'C';
                const alter = Number(noteEl.querySelector('pitch > alter')?.textContent || 0);
                const octave = Number(noteEl.querySelector('pitch > octave')?.textContent || 4);
                const lyricText = noteEl.querySelector('lyric > text')?.textContent?.trim() || '';
                const midi = Math.max(MIN_MIDI, Math.min(MAX_MIDI, (octave + 1) * 12 + (stepToSemi[step] || 0) + alter));
                const key=(noteEl.querySelector('voice')?.textContent||1)+'/'+midi;
                let n=noteEl.querySelector('tie[type="stop"]')&&ties.get(key);
                if(n)n.duration+=ticks;
                else{n={id:genId(),voiceId:voice.id,midi,start:noteStart,duration:ticks,lyric:lyricText};importedNotes.push(n)}
                if(noteEl.querySelector('tie[type="start"]'))ties.set(key,n);else ties.delete(key);

              }

              if (!isChord) {
                cursor += ticks;
measureEnd=Math.max(measureEnd,cursor);maxTick=Math.max(maxTick,cursor);
              }
            });
cursor=measureEnd;});
        });

        if (!importedNotes.length) {
          showToast('No pitched notes found in MusicXML');
          return;
        }

        pushUndo();
        if(workTitle?.textContent.trim())state.title=workTitle.textContent.trim();
        const meter=doc.querySelector('time > beats')?.textContent+'/'+doc.querySelector('time > beat-type')?.textContent;
        if(['4/4','3/4','6/8','2/4'].includes(meter))state.timeSig=meter;
        const tempo=Number(doc.querySelector('sound[tempo]')?.getAttribute('tempo'));
        if(tempo>=40&&tempo<=240)state.bpm=tempo;
state.voices=importedVoices;
const fifth=doc.querySelector('key fifths'),minor=doc.querySelector('key mode')?.textContent==='minor';
if(fifth)state.songKey=Object.keys(SONG_KEYS).find(k=>SONG_KEYS[k].fifths===Number(fifth.textContent)&&minor===(SONG_KEYS[k].mode==='min'))||state.songKey;
        const tpb = getTicksPerBar();
        state.bars = Math.max(1, Math.min(64, Math.ceil(maxTick / tpb)));
        state.regions = [{ id: 'reg_1', startTick: 0, endTick: getTotalTicks(), key: state.songKey }];
        state.loopEnabled=false;state.loopA=0;state.loopB=null;state.loopFull=false;state.notes = importedNotes;
        state.selectedIds.clear();
        syncControlsFromState();
        refreshAllViews();
        saveProjectToStorage();
        closeModal('importModal');
        showToast('Imported ' + importedNotes.length + ' notes from MusicXML');
      }

      function parseMidiBinary(arrayBuffer) {
        const bytes = new Uint8Array(arrayBuffer);
        if (bytes.length < 14 || String.fromCharCode(...bytes.slice(0, 4)) !== 'MThd') {
          showToast('Invalid Standard MIDI file');
          return;
        }
        const division = (bytes[12] << 8) | bytes[13];
if(!division||division&32768)return showToast('Unsupported MIDI timebase');
        let pos = 14;
let trackIdx=0,midiTempo=0,midiMeter='';const importedVoices=state.voices.slice();
        const importedNotes = [];
        let maxTick = 0;

        while (pos + 8 <= bytes.length) {
          const chunkId = String.fromCharCode(...bytes.slice(pos, pos + 4));
          const chunkLen = ((bytes[pos + 4] << 24) >>> 0) | (bytes[pos + 5] << 16) | (bytes[pos + 6] << 8) | bytes[pos + 7];
          pos += 8;
if(chunkLen<0||pos+chunkLen>bytes.length)return showToast('Invalid MIDI chunk');
          if (chunkId === 'MTrk') {
const voice=partAt(importedVoices,trackIdx),before=importedNotes.length;let hasProgram=false;
            let absMidiTicks = 0;
            let runningStatus = 0;
            const activeMap = new Map();
            let p = pos;
            const end = Math.min(bytes.length, pos + chunkLen);

            while (p < end) {
              let delta = 0;
              while (p < end) {
                const b = bytes[p++];
                delta = (delta << 7) | (b & 0x7f);
                if (!(b & 0x80)) break;
              }
              absMidiTicks += delta;
              if (p >= end) break;
              let status = bytes[p];
              if (status & 0x80) {
                runningStatus = status;
                p++;
              } else {
                status = runningStatus;
              }
              const type = status & 0xf0;
              if (type === 0x90 || type === 0x80) {
                const pitch = bytes[p++];
                const vel = bytes[p++];
                if (type === 0x90 && vel > 0) {
                  activeMap.set(pitch, absMidiTicks);
                } else if (activeMap.has(pitch) && voice) {
                  const st = activeMap.get(pitch);
                  activeMap.delete(pitch);
                  const start32 = Math.round((st / division) * 16)/2;
                  const dur32 = Math.max(.5, Math.round(((absMidiTicks - st) / division) * 16)/2);

                  const midi = Math.max(MIN_MIDI, Math.min(MAX_MIDI, pitch));
                  importedNotes.push({
                    id: genId(),
                    voiceId: voice.id,
                    midi,
                    start: start32,
                    duration: dur32,
                    lyric: ''
                  });
                  if (start32 + dur32 > maxTick) maxTick = start32 + dur32;
                }
              } else if (type === 0xa0 || type === 0xb0 || type === 0xe0) {
                p += 2;
              } else if (type === 0xc0 || type === 0xd0) {
if(type===0xc0)hasProgram=true;p+=1;
              } else if (status === 0xff) {
const meta=bytes[p++];
                let mLen = 0;
                while (p < end) {
                  const b = bytes[p++];
                  mLen = (mLen << 7) | (b & 0x7f);
                  if (!(b & 0x80)) break;
                }
if(mLen<0||p+mLen>end)return showToast('Invalid MIDI event');
if(meta===81&&mLen===3&&!midiTempo)midiTempo=Math.round(60000000/((bytes[p]<<16)+(bytes[p+1]<<8)+bytes[p+2]));
if(meta===88&&mLen>=2&&!midiMeter)midiMeter=bytes[p]+'/'+2**bytes[p+1];
p+=mLen;
}else if(type===0xf0){let len=0;while(p<end){const b=bytes[p++];len=len*128+(b&127);if(!(b&128))break}p+=len}
else return showToast('Invalid MIDI event');

            }
if(importedNotes.length>before||hasProgram)trackIdx++;else if(trackIdx>=state.voices.length)importedVoices.pop();
          }
          pos += chunkLen;
        }

        if (!importedNotes.length) {
          showToast('No playable MIDI notes found');
          return;
        }

pushUndo();state.voices=importedVoices;if(midiTempo>=40&&midiTempo<=240)state.bpm=midiTempo;if(['4/4','3/4','2/4','6/8'].includes(midiMeter))state.timeSig=midiMeter;
        const tpb = getTicksPerBar();
        state.bars = Math.max(1, Math.min(64, Math.ceil(maxTick / tpb)));
        state.regions = [{ id: 'reg_1', startTick: 0, endTick: getTotalTicks(), key: state.songKey }];
        state.loopEnabled=false;state.loopA=0;state.loopB=null;state.loopFull=false;state.notes = importedNotes;
        state.selectedIds.clear();
        syncControlsFromState();
        refreshAllViews();
        saveProjectToStorage();
        closeModal('importModal');
        showToast('Imported ' + importedNotes.length + ' MIDI notes');
      }
