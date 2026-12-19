      function midiToDiatonicStep(midi, keyCode) {
        const kd = getKeyDef(keyCode);
        const oct = Math.floor(midi / 12) - 1;
        const pc = midi % 12;
        const sharpMap = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6];
        const flatMap  = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6];
        const stepInOct = kd.useFlats ? flatMap[pc] : sharpMap[pc];
        return oct * 7 + stepInOct;
      }

      function renderKeySignatureMarks(svgParts, xStart, fifths, trebleTopY, bassTopY, trebleBottomStep, bassBottomStep, stepPx) {
        const sharpStepsTreble = [38, 35, 39, 36, 33, 37];
        const flatStepsTreble  = [34, 37, 33, 36, 32, 35];
        const sharpStepsBass   = [24, 21, 25, 22, 19, 23];
        const flatStepsBass    = [20, 23, 19, 22, 18, 21];
        const countAcc = Math.abs(fifths || 0);
        const sym = (fifths || 0) >= 0 ? '♯' : '♭';
        for (let k = 0; k < countAcc; k++) {
          const kx = xStart + k * 8.5;
          const tStep = (fifths || 0) >= 0 ? sharpStepsTreble[k] : flatStepsTreble[k];
          const bStep = (fifths || 0) >= 0 ? sharpStepsBass[k] : flatStepsBass[k];
          const ty = (trebleTopY + 36) - (tStep - trebleBottomStep) * stepPx;
          const by = (bassTopY + 36) - (bStep - bassBottomStep) * stepPx;
          svgParts.push(`<text x="${kx}" y="${ty + 4}" font-size="12.5" font-weight="700" fill="#0f172a">${sym}</text>`);
          svgParts.push(`<text x="${kx}" y="${by + 4}" font-size="12.5" font-weight="700" fill="#0f172a">${sym}</text>`);
        }
        return countAcc * 8.5;
      }

      // Rests are derived from the union of sounding intervals on each displayed staff.
      // Keep note times unmodified. Only notation rounds to the nearest 64th.
      function staffRests(notes, start, span) {
        const end=start+span, gaps=[];
        let cursor=start;
        for(const n of notes){
          if(n.start>=end)break;
          const stop=Math.min(end,n.start+n.duration);
          if(stop<=cursor)continue;
          if(n.start>cursor)gaps.push([cursor,n.start]);
          cursor=stop;
        }
        if(cursor<end)gaps.push([cursor,end]);
        if(cursor===start)return [{offset:0,duration:span,wholeBar:true}];
        const result=[], compound=state.timeSig==='6/8',beat=compound?12:8;
        for(const [from,to] of gaps){
          if((to-from)*msPerTick()<=3.000001)continue;
          let pos=Math.round((from-start)*2)/2;
          const last=Math.round((to-start)*2)/2;
          while(pos<last){
            const left=last-pos;
            let duration;
            if(!compound&&span===32&&pos%16===0&&left>=16)duration=16;
            else {
              const limit=Math.min(left,beat-pos%beat);
              duration=[12,8,6,4,3,2,1.5,1,.5].find(d=>{
                if(d>limit)return false;
                if(d===12)return compound&&pos%beat===0;
                if(d===8&&compound&&pos%beat!==0)return false;
                return pos%beat===0||pos%d===0&&![6,3,1.5].includes(d);
              })||.5;
            }
            result.push({offset:pos,duration});pos+=duration;
          }
        }
        return result;
      }
      function restMark(rest,x,top,staff,bar){
        const d=rest.duration,dotted=!rest.wholeBar&&[12,6,3,1.5].includes(d);
        const base=rest.wholeBar?32:dotted?d/1.5:d;
        const name=rest.wholeBar?'Measure':(dotted?'Dotted ':'')+({16:'Half',8:'Quarter',4:'Eighth',2:'16th',1:'32nd',0.5:'64th'})[base];
        let shape='';
        if(base>=16){
          shape='<rect x="-5.5" y="'+(base===32?-9:-4.5)+'" width="11" height="4.5"/>';
        }else if(base===8){
          shape='<path d="M-4 -14 L4 -5 Q-1 0 4 5 Q-3 2 -1 10 Q-10 1 0 2 L-4 -3 Q1 -7 -4 -14Z"/>';
        }else{
          const flags=Math.round(Math.log2(8/base)),y=-5-(flags-1)*4.5;
          shape='<path d="M4 '+y+'l'+(-4-1.5*(flags-1))+' '+(14+9*(flags-1))+'" fill="none" stroke="currentColor" stroke-width="1.5"/>';
          for(let k=0;k<flags;k++){
            const fy=y+k*8.5,fx=4-k*1.8;
            shape+='<path d="M'+fx+' '+fy+'q-5 6 -9 1q4 2 9 -1Z"/><circle cx="'+(fx-7.5)+'" cy="'+fy+'" r="2.25"/>';
          }
        }
        if(dotted)shape+='<circle cx="8.5" cy="-4.5" r="1.75"/>';
        return '<g class="score-rest" data-staff="'+staff+'" data-bar="'+(bar+1)+'" data-offset="'+rest.offset+'" data-duration="'+d+'" transform="translate('+x+' '+(top+18)+')" color="#182638" fill="#182638"><title>'+name+' rest</title>'+shape+'</g>';
      }
      let panUntil=0;
      function panWithArrows(e){
        const direction={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
        if(!direction||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||document.activeElement?.isContentEditable)return false;
        if(state.selectedIds.size&&getSelectedNotes().length)return false;
        e.preventDefault();
        const sheet=state.viewMode==='sheet',area=byId(sheet?'sheetScrollWrap':'rollScrollArea');
        const factor=e.shiftKey?4:1;
        area.scrollLeft+=direction[0]*factor*(sheet?52:Math.max(24,Math.min(96,state.tickWidth*3)));
        area.scrollTop+=direction[1]*factor*(sheet?48:state.rowHeight*2);
        panUntil=performance.now()+2000;
        return true;
      }
let sheetBars=[],lastSystem=-1,systemHeight=230;
const staffGap=208;
function renderLiveSheetMusic(){
  sheetBars=[];lastSystem=-1;
        const container = document.getElementById('sheetSvgContainer');
        const titleDisp = document.getElementById('sheetTitleDisplay');
        const metaDisp = document.getElementById('sheetMetaDisplay');
        const legendEl = document.getElementById('sheetLegend');
        if (!container) return;
        normalizeRegions();

        const firstReg = state.regions[0];
        const kd = getKeyDef(firstReg ? firstReg.key : state.songKey);
        if (titleDisp) titleDisp.textContent = state.title || 'Untitled Arrangement';
        if (metaDisp) {
const prefix=state.sheetKind==='instruments'?'Instruments • ':(state.sheetKind==='full'?'Full score':'Vocals')+' • '+(state.arrangementType?state.arrangementType+' • ':'');
          const keySummary='Key of '+kd.label;


          metaDisp.textContent = prefix + keySummary + ' • ♩ = ' + state.bpm + ' BPM • ' + state.timeSig + ' Time';
        }

        const visibleVoices=selectedParts();
const vocalParts=visibleVoices.filter(v=>kindOf(v)==='vocals');
        const groups=[];
        if(vocalParts.length)groups.push({label:'Vocals',parts:vocalParts,kind:'vocals'});
        for(const v of visibleVoices.filter(v=>kindOf(v)==='instruments')){
          groups.push({label:v.name,parts:[v],kind:'instruments'});
        }



        if (legendEl) {
          legendEl.innerHTML = visibleVoices.map(v =>
            `<span class="legend-chip"><span class="legend-dot" style="background:${v.color};"></span>${escapeHtml(v.name)} (${escapeHtml(instrumentNames[v.inst]||v.short)})</span>`
          ).join('');
        }

        const tpb = getTicksPerBar();
        const barsPerSystem = 2;
        const systems = Math.max(1, Math.ceil(state.bars / barsPerSystem));
if(!groups.length){container.replaceChildren();return}
        const sysHeight=systemHeight=230+staffGap*(groups.length-1);
const leftMargin=116;
const keySigWidth=Math.max(...state.regions.map(r=>Math.abs(getKeyDef(r.key).fifths)))*9.5+24;
        const usableWidth=980-leftMargin-keySigWidth-28;


        const svgW = 980;
        const svgH = systems * sysHeight + 36;

        const trebleBottomStep = 30;
        const bassBottomStep = 18;
        const stepPx = 4.5;

        const svgParts = [`<svg id="choralScoreSvg" viewBox="0 0 ${svgW} ${svgH}" style="width:${Math.round(state.sheetZoom * 100)}%; height:auto; display:block; margin:0 auto;">`];

        for (let s = 0; s < systems; s++) {
const systemKey=getKeyDef(getRegionAtTick(s*barsPerSystem*tpb)?.key);
          const barWidth=usableWidth/Math.min(barsPerSystem,state.bars-s*barsPerSystem);
          svgParts.push('<g class="score-system" data-system="'+s+'">');
          for(let row=0;row<groups.length;row++){
            const group=groups[row],pitched=new Set(group.parts.map(v=>v.id));
            const topY=30+s*sysHeight+row*staffGap;
          const trebleTopY = topY + 38;
          const bassTopY = topY + 128;
            const label=group.label||'Instrument';
            const color=group.kind==='vocals'?'#6b3f25':'#185e76';
            const pieces=label.length>13?label.match(/.{1,13}(?:\s|$)|.{1,13}/g):[label];
            svgParts.push('<g class="score-row" data-kind="'+group.kind+'" data-row="'+row+'"><title>'+escapeHtml(label)+'</title>');
            for(let k=0;k<Math.min(3,pieces.length);k++){
              const name=k===2&&pieces.length>3?pieces[k].slice(0,11)+'…':pieces[k].trim();
              svgParts.push('<text x="54" y="'+(trebleTopY+67+(k-(Math.min(3,pieces.length)-1)/2)*14)+'" text-anchor="middle" font-family="Georgia, serif" font-size="13" font-weight="bold" fill="'+color+'">'+escapeHtml(name)+'</text>');
            }
            if(row>0)svgParts.push('<line x1="'+leftMargin+'" x2="'+leftMargin+'" y1="'+(trebleTopY-staffGap+126)+'" y2="'+trebleTopY+'" stroke="#94a3b8"/>');
          svgParts.push(`<line x1="${leftMargin}" y1="${trebleTopY}" x2="${leftMargin}" y2="${bassTopY + 36}" stroke="#0f172a" stroke-width="2" />`);
          svgParts.push(`<text x="${leftMargin - 12}" y="${trebleTopY + 32}" font-size="40" font-family="Georgia, serif" fill="#0f172a" text-anchor="end">𝄞</text>`);
          svgParts.push(`<text x="${leftMargin - 12}" y="${bassTopY + 30}" font-size="34" font-family="Georgia, serif" fill="#0f172a" text-anchor="end">𝄢</text>`);

          for (let l = 0; l < 5; l++) {
            const ty = trebleTopY + l * 9;
            const by = bassTopY + l * 9;
            svgParts.push(`<line x1="${leftMargin}" y1="${ty}" x2="${svgW - 14}" y2="${ty}" stroke="#334155" stroke-width="1" />`);
            svgParts.push(`<line x1="${leftMargin}" y1="${by}" x2="${svgW - 14}" y2="${by}" stroke="#334155" stroke-width="1" />`);
          }

          renderKeySignatureMarks(svgParts, leftMargin + 8, systemKey.fifths, trebleTopY, bassTopY, trebleBottomStep, bassBottomStep, stepPx);

          if (s === 0) {
            const [num, den] = state.timeSig.split('/');
            const tsX = leftMargin + keySigWidth - 6;
            svgParts.push(`<text x="${tsX}" y="${trebleTopY + 15}" font-size="15" font-weight="700" font-family="Georgia, serif" fill="#0f172a">${num}</text>`);
            svgParts.push(`<text x="${tsX}" y="${trebleTopY + 33}" font-size="15" font-weight="700" font-family="Georgia, serif" fill="#0f172a">${den}</text>`);
            svgParts.push(`<text x="${tsX}" y="${bassTopY + 15}" font-size="15" font-weight="700" font-family="Georgia, serif" fill="#0f172a">${num}</text>`);
            svgParts.push(`<text x="${tsX}" y="${bassTopY + 33}" font-size="15" font-weight="700" font-family="Georgia, serif" fill="#0f172a">${den}</text>`);
          }

          for (let b = 0; b < barsPerSystem; b++) {
            const barIdx = s * barsPerSystem + b;
            if (barIdx >= state.bars) break;
            const barStartX = leftMargin + keySigWidth + 14 + b * barWidth;
            const barEndX = barStartX + barWidth;
            const barStartTick = barIdx * tpb;
            const barEndTick = barStartTick + tpb;
            const barReg = getRegionAtTick(barStartTick);
            const barKd = getKeyDef(barReg && barReg.key);
const prevReg=barIdx?getRegionAtTick(barStartTick-.001):null;
            const isBarKeyChange=b>0&&prevReg?.key!==barReg?.key;


if(row===0)svgParts.push(`<text x="${barStartX + 2}" y="${trebleTopY - 8}" font-size="10" font-weight="700" fill="#64748b">${barIdx + 1}</text>`);
            let barNotesLeftPad = 14;
            if (isBarKeyChange) {
              svgParts.push(`<line x1="${barStartX - 3}" y1="${trebleTopY}" x2="${barStartX - 3}" y2="${bassTopY + 36}" stroke="#0f172a" stroke-width="1.2" />`);
              const sigSpan = renderKeySignatureMarks(svgParts, barStartX + 4, barKd.fifths, trebleTopY, bassTopY, trebleBottomStep, bassBottomStep, stepPx);

              barNotesLeftPad = 12 + sigSpan;
            }
            svgParts.push(`<line x1="${barEndX}" y1="${trebleTopY}" x2="${barEndX}" y2="${bassTopY + 36}" stroke="#334155" stroke-width="${barIdx === state.bars - 1 ? 2.4 : 1.1}" />`);

            const layout={left:barStartX,right:barEndX,x:barStartX+barNotesLeftPad,top:trebleTopY-7,bottom:bassTopY+43,system:s};
if(row===0)sheetBars.push(layout);
            else sheetBars[barIdx].bottom=layout.bottom;
            const changes=state.regions.filter((r,i)=>i&&r.startTick>barStartTick&&r.startTick<barEndTick&&r.key!==state.regions[i-1].key);
            for(const r of changes){
              const x=layout.x+(r.startTick-barStartTick)/tpb*(layout.right-layout.x);
              svgParts.push('<text x="'+x+'" y="'+(trebleTopY-23)+'" font-size="11" fill="#334155" text-anchor="middle">'+escapeHtml(getKeyDef(r.key).label)+'</text>');
            }
            const accidentals=new Map(),lyrics=new Map();

            const nextKey=getRegionAtTick(barEndTick)?.key;
            const nextPad=nextKey===getRegionAtTick(barEndTick-.001)?.key?14:12+Math.abs(getKeyDef(nextKey).fifths)*8.5;
            const space=layout.right-layout.x+(b===0&&barIdx+1<state.bars?nextPad:0);
            const barNotes=state.notes.filter(n=>n.start<barEndTick-1e-8&&n.start+n.duration>barStartTick+1e-8&&pitched.has(n.voiceId))
              .map(n=>{
                const start=Math.max(n.start,barStartTick),end=Math.min(n.start+n.duration,barEndTick);
                return {...n,start,duration:end-start,carryIn:n.start<barStartTick-1e-8,carryOut:n.start+n.duration>barEndTick+1e-8};
              }).sort((a,b)=>a.start-b.start||b.midi-a.midi);
            if(pitched.size){
              for(const treble of [true,false]){
                const staff=treble?'treble':'bass',top=treble?trebleTopY:bassTopY;
                const intervals=barNotes.filter(n=>(n.midi>=60)===treble);
                for(const rest of staffRests(intervals,barStartTick,tpb)){
                  const x=rest.wholeBar?(layout.left+layout.right)/2:layout.x+(rest.offset+rest.duration*.5)/tpb*space;
                  svgParts.push(restMark(rest,Math.min(layout.right-7,x),top,staff,barIdx));
                }
              }
            }

            barNotes.forEach(n => {
              const v = state.voices.find(vx => vx.id === n.voiceId);
              const color = v ? v.color : '#0f172a';
              const rel = (n.start - barStartTick) / tpb;
              const nx=layout.x+rel*space;


              const isTreble = n.midi >= 60;
              const noteReg = getRegionAtTick(n.start);
              const step = midiToDiatonicStep(n.midi, noteReg && noteReg.key);
              const ny = isTreble
                ? (trebleTopY + 36) - (step - trebleBottomStep) * stepPx
                : (bassTopY + 36) - (step - bassBottomStep) * stepPx;

              const isHollow = n.duration >= 16;
              const hasStem = n.duration < 32;
const flags=Math.max(0,Math.min(4,Math.round(Math.log2(8/(isDottedTicks(n.duration)?n.duration/1.5:n.duration)))));
              const dotted = isDottedTicks(n.duration);

              if (isTreble) {
                for (let ls = 28; ls >= step; ls -= 2) {
                  const ly = (trebleTopY + 36) - (ls - trebleBottomStep) * stepPx;
                  svgParts.push(`<line x1="${nx - 9}" y1="${ly}" x2="${nx + 9}" y2="${ly}" stroke="#334155" stroke-width="1.15" />`);
                }
                for (let ls = 40; ls <= step; ls += 2) {
                  const ly = (trebleTopY + 36) - (ls - trebleBottomStep) * stepPx;
                  svgParts.push(`<line x1="${nx - 9}" y1="${ly}" x2="${nx + 9}" y2="${ly}" stroke="#334155" stroke-width="1.15" />`);
                }
              } else {
                for (let ls = 28; ls <= step; ls += 2) {
                  const ly = (bassTopY + 36) - (ls - bassBottomStep) * stepPx;
                  svgParts.push(`<line x1="${nx - 9}" y1="${ly}" x2="${nx + 9}" y2="${ly}" stroke="#334155" stroke-width="1.15" />`);
                }
                for (let ls = 16; ls >= step; ls -= 2) {
                  const ly = (bassTopY + 36) - (ls - bassBottomStep) * stepPx;
                  svgParts.push(`<line x1="${nx - 9}" y1="${ly}" x2="${nx + 9}" y2="${ly}" stroke="#334155" stroke-width="1.15" />`);
                }
              }

              svgParts.push(`<g class="sheet-note-group" data-note-id="${n.id}">`);
              const key=getKeyDef(noteReg?.key),d=step%7;
              const natural=(Math.floor(step/7)+1)*12+[0,2,4,5,7,9,11][d];
              const alter=n.midi-natural;
              const signature=changes.some(c=>c.startTick<=n.start)?barKd.fifths:key.fifths;
              const expected=(signature>0?[3,0,4,1,5,2,6]:[6,2,5,1,4,0,3]).slice(0,Math.abs(signature)).includes(d)?Math.sign(signature):0;
              if((accidentals.get(step)??expected)!==alter){
                svgParts.push('<text x="'+(nx-8)+'" y="'+(ny+4)+'" font-size="14" text-anchor="end" fill="#182638">'+(alter>0?'♯':alter<0?'♭':'♮')+'</text>');
              }
              accidentals.set(step,alter);
              svgParts.push(`<ellipse class="notehead-shape" cx="${nx}" cy="${ny}" rx="5.2" ry="3.8" transform="rotate(-18 ${nx} ${ny})" fill="${isHollow ? '#ffffff' : color}" stroke="${color}" stroke-width="1.7" />`);

              if (hasStem) {
                const stemUp = isTreble ? (n.midi < 71) : (n.midi < 50);
                const sx = stemUp ? nx + 4.6 : nx - 4.6;
                const sy2 = stemUp ? ny - 26 : ny + 26;
                svgParts.push(`<line x1="${sx}" y1="${ny}" x2="${sx}" y2="${sy2}" stroke="${color}" stroke-width="1.5" />`);
              for(let k=0;k<flags;k++){
                const dir=stemUp?1:-1,y=sy2+k*dir*5;
                svgParts.push('<path d="M '+sx+' '+y+' q 9 '+(dir*6)+' 5 '+(dir*13)+'" fill="none" stroke="'+color+'" stroke-width="1.7"/>')
              }


              }

              if (dotted) {
                svgParts.push(`<circle cx="${nx + 8.5}" cy="${ny - 1.5}" r="1.8" fill="${color}" />`);
              }

              if(n.carryIn||n.carryOut){
                const ty=ny+(n.midi<(isTreble?71:50)?6:-6),curve=ty>ny?6:-6;
                const arc=(a,b)=>{if(b>a+2)svgParts.push('<path d="M'+a+' '+ty+' Q'+((a+b)/2)+' '+(ty+curve)+' '+b+' '+ty+'" stroke="'+color+'" stroke-width="1.4" fill="none"/>')};
                if(n.carryIn)arc(layout.left+1,nx-3);
                if(n.carryOut)arc(nx+4,layout.right-2);
              }
              if (n.lyric&&!n.carryIn) {
const lane=n.start+'/'+isTreble;
                const lyricY=(isTreble?trebleTopY+56:bassTopY+58)+(lyrics.get(lane)||0)*12;
                lyrics.set(lane,(lyrics.get(lane)||0)+1);
                svgParts.push(`<text x="${nx}" y="${lyricY}" font-size="10.5" font-weight="700" fill="#1e293b" text-anchor="middle">${escapeHtml(n.lyric)}</text>`);
              }
              svgParts.push(`</g>`);
            });
          }
            svgParts.push('</g>');
          }
          svgParts.push('</g>');
        }

        svgParts.splice(1,0,`<line id="sheetPlayheadLine" x1="-20" y1="20" x2="-20" y2="210" stroke="#22c55e" stroke-width="2" />`);
        svgParts.push(`</svg>`);
sheetBars.forEach((b,i)=>{const next=sheetBars[i+1];b.to=next?.system===b.system?next.x:b.right});

        container.innerHTML = svgParts.join('');paintSheetLoop();
        bindSheetSeek(byId('choralScoreSvg'));

        container.querySelectorAll('.sheet-note-group').forEach(el => {
          el.addEventListener('click', () => {
            const id = el.getAttribute('data-note-id');
            const note = state.notes.find(x => x.id === id);
            if (!note) return;
            const v = state.voices.find(vx => vx.id === note.voiceId);
            if (v) synth.previewNote(v, note.midi, note.duration);
            const nextLyric = window.prompt('Edit vocal syllable / lyric for ' + midiToName(note.midi) + ':', note.lyric || '');
            if (nextLyric !== null) {
              pushUndo();
              note.lyric = nextLyric.trim();
              renderLiveSheetMusic();
              drawAllCanvases();
              saveProjectToStorage();
            }
          });
        });

        updateSheetPlayhead();
      }

function bindSheetSeek(svg){
  let pointer=null;
  function locate(e){
    const matrix=svg.getScreenCTM();if(!matrix)return;
    const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix.inverse());
    const system=Math.max(0,Math.min(Math.floor((p.y-8)/systemHeight),Math.floor((sheetBars.length-1)/2)));
    const i=system*2+(sheetBars[system*2+1]&&p.x>=sheetBars[system*2+1].x?1:0);
    const bar=sheetBars[i];if(!bar)return;
    const frac=Math.max(0,Math.min(1,(p.x-bar.x)/(bar.to-bar.x)));
    seekMs((i+frac)*getTicksPerBar()*msPerTick())
  }
  svg.onpointerdown=e=>{
    if(e.button!==0||pointer!==null||e.target.closest('.sheet-note-group'))return;
    pointer=e.pointerId;svg.setPointerCapture(pointer);beginScrub();locate(e)
  };
  svg.onpointermove=e=>{if(pointer===e.pointerId)locate(e)};
  svg.onpointerup=svg.onpointercancel=svg.onlostpointercapture=e=>{
    if(pointer!==e.pointerId)return;
    pointer=null;finishScrub()
  }
}
function updateSheetPlayhead(follow=false){
  const line=byId('sheetPlayheadLine'),tpb=getTicksPerBar();
  const i=Math.min(state.bars-1,Math.floor(state.playheadTick/tpb)),bar=sheetBars[i];
  if(!bar||!line)return;
  const x=bar.x+(state.playheadTick/tpb-i)*(bar.to-bar.x);
  line.setAttribute('x1',x);line.setAttribute('x2',x);
  line.setAttribute('y1',bar.top);line.setAttribute('y2',bar.bottom);
  if(follow&&prefs.follow&&state.viewMode!=='roll'){
    const sc=byId('sheetScrollWrap'),bounds=sc.getBoundingClientRect(),pos=line.getBoundingClientRect();
    if(lastSystem!==bar.system){
      const active=state.voices.find(v=>v.id===state.activeVoiceId);
      const parts=selectedParts();
      const instruments=parts.filter(v=>kindOf(v)==='instruments');
      const activeIndex=instruments.indexOf(active);
      const row=activeIndex<0?0:activeIndex+Number(parts.length>instruments.length);
      const scale=pos.height/(bar.bottom-bar.top);
      const target=pos.top+(pos.height>bounds.height?row*staffGap*scale:0);
      if(target<bounds.top||target+Math.min(bounds.height,140*scale)>bounds.bottom||pos.height<=bounds.height&&pos.bottom>bounds.bottom)sc.scrollTop+=target-bounds.top-20;
    }
    if(pos.left<bounds.left||pos.left>bounds.right-20)sc.scrollLeft+=pos.left-bounds.left-50;
    lastSystem=bar.system
  }
}
