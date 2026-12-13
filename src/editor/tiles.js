let magnetMs=10;
      const minTile=()=>1/msPerTick();
      const clampTime=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
      function magnet(raw,offsets,excluded,lo,hi,bypass){
        const scale=msPerTick();
        let best=Infinity, target, label='';
        function consider(value,edge,source){
          const delta=value-edge,dist=Math.abs(delta)*scale;
          if(dist>magnetMs+1e-8||dist>=best||raw+delta<lo-1e-9||raw+delta>hi+1e-9)return;
          target=raw+delta;best=dist;label=source
        }
        if(!bypass&&state.snap>0){
          for(const offset of offsets){
            const edge=raw+offset;
            consider(Math.round(edge/state.snap)*state.snap,edge,'Grid');
            for(const n of state.notes){
              if(excluded.has(n.id)||(!state.ghostEnabled&&n.voiceId!==state.activeVoiceId))continue;
              consider(n.start,edge,'Note start');
              consider(n.start+n.duration,edge,'Note end')
            }
          }
        }
        return {tick:clampTime(target??(Math.round(raw*scale)/scale),lo,hi),label}
      }
      const timingHint='Arrow keys pan · Shift pans faster · Select a tile to edit · Esc clears selection';
      function tileStatus(n,label=''){
        const el=byId('statusLeft');
        if(!n){el.textContent=timingHint;return}
        const ms=msPerTick();
        el.textContent=midiToName(n.midi)+'   ·   Start '+clockText(n.start*ms)+'   ·   End '+clockText((n.start+n.duration)*ms)+'   ·   Length '+Math.round(n.duration*ms)+' ms'+(label?'   ·   Aligned to '+label.toLowerCase():'')
      }
      function tilePanel(){
        const sel=getSelectedNotes();
        if(sel.length!==1)return showToast('Select one tile to edit its timing');
        const n=sel[0],scale=msPerTick(),start=Math.round(n.start*scale),length=Math.max(1,Math.round(n.duration*scale));
        panel('Note timing · '+midiToName(n.midi),'<p>Enter exact values to bypass automatic alignment.</p><form id="tileForm"><div class="actions"><label>Start (ms)<br><input id="tileStart" type="number" required min="0" step="1"></label><label>Length (ms)<br><input id="tileLength" type="number" required min="1" step="1"></label></div><p id="tileError"></p><button class="btn btn-primary">Apply timing</button></form>');
        const x=byId('tileStart'),w=byId('tileLength');
        x.value=start;w.value=length;
        byId('tileForm').onsubmit=e=>{
          e.preventDefault();
          const s=+x.value===start?n.start:+x.value/scale,d=+w.value===length?n.duration:+w.value/scale;
          if((s+d-getTotalTicks())*scale>.500001||s>=getTotalTicks()){byId('tileError').textContent='The note must end by '+clockText(getTotalTicks()*scale)+'.';return}
          pushUndo();n.start=s;n.duration=Math.min(d,getTotalTicks()-s);state.defaultDuration=n.duration;
          byId('studioDialog').close();commit()
        };x.select()
      }
      function dragTiles(x,y,bypass){
        const d=dragState, ms=msPerTick(),total=getTotalTicks(),min=minTile();
        if(d.mode==='draw_create'){
          if(!d.didDragLength&&Math.abs(x-d.startX)<2)return;
          d.didDragLength=true;
          const forward=x/state.tickWidth>=d.anchorTick||d.anchorTick<min;
          const res=magnet(x/state.tickWidth,[0],new Set([d.note.id]),forward?d.anchorTick+min:0,forward?total:d.anchorTick-min,bypass);
          d.note.start=Math.min(d.anchorTick,res.tick);
          d.note.duration=Math.abs(res.tick-d.anchorTick);
          state.defaultDuration=d.note.duration;
          tileStatus(d.note,res.label);drawAllCanvases();return
        }
        const primary=d.items.find(i=>i.note.id===d.primaryId),move=d.mode==='move',left=d.mode==='resize_left';
        const anchor=primary.origStart+(!move&&!left?primary.origDur:0);
        let lo=-Infinity,hi=Infinity;
        for(const item of d.items){
          const end=item.origStart+item.origDur;
          lo=Math.max(lo,move||left?-item.origStart:min-item.origDur);
          hi=Math.min(hi,left?item.origDur-min:total-end)
        }
        const exclude=new Set(d.items.map(i=>i.note.id));
        const raw=anchor+(x-d.startX)/state.tickWidth;
        const res=magnet(raw,move?[0,primary.origDur]:[0],exclude,anchor+lo,anchor+hi,bypass);
        const delta=x===d.startX?0:res.tick-anchor;
        const rows=Math.round((y-d.startY)/state.rowHeight);
        for(const i of d.items){
          if(move||left)i.note.start=i.origStart+delta;
          if(move){
            const midi=clampTime(i.origMidi-rows,MIN_MIDI,MAX_MIDI);
            if(i===primary&&i.note.midi!==midi)synth.previewNote(state.voices.find(v=>v.id===i.note.voiceId),midi,2);
            i.note.midi=midi
          }else i.note.duration=i.origDur+(left?-delta:delta)
        }
        if(!move)state.defaultDuration=primary.note.duration;
        tileStatus(primary.note,x===d.startX?'':res.label);drawAllCanvases()
      }

      function isNearPlayheadLine(x) {
        const playX = state.playheadTick * state.tickWidth;
return Math.abs(x-playX)<=2.5;
      }

function setPlayheadFromGridX(x){seekMs(x/state.tickWidth*msPerTick())}

      function hitTestNote(x, y) {
        const activeNotes = state.notes.filter(n => n.voiceId === state.activeVoiceId);
        for (let i = activeNotes.length - 1; i >= 0; i--) {
          const n = activeNotes[i];
          const row = MAX_MIDI - n.midi;
          const ny = row * state.rowHeight;
          if (y >= ny && y <= ny + state.rowHeight) {
            const nx = n.start * state.tickWidth;
            const nw = Math.max(6, n.duration * state.tickWidth);
            if (x >= nx - 3 && x <= nx + nw + 3) {
              const edgeZone = Math.min(8, nw * 0.28);
              if (x <= nx + edgeZone) return { note: n, edge: 'left' };
              if (x >= nx + nw - edgeZone) return { note: n, edge: 'right' };
              return { note: n, edge: 'body' };
            }
          }
        }
        return null;
      }
