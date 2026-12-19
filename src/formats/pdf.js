let pdfLibPromise;
function loadPDFLib(){
 if(!pdfLibPromise)pdfLibPromise=(async()=>{
  const src=id=>URL.createObjectURL(new Blob([Uint8Array.from(atob(byId(id).textContent),x=>x.charCodeAt(0))],{type:'text/javascript'}));
  const url=BUILD.target==='web'?src('pdfModule'):new URL('./pdf.min.mjs',location.href).href,lib=await import(url);if(BUILD.target==='web')URL.revokeObjectURL(url);
  lib.GlobalWorkerOptions.workerSrc=BUILD.target==='web'?src('pdfWorker'):new URL('./pdf.worker.min.mjs',location.href).href;return lib
 })();
 return pdfLibPromise
}
function choosePDF(){
 const f=document.createElement('input');f.type='file';f.accept='.pdf,application/pdf';f.onchange=()=>{if(f.files[0])readPDF(f.files[0])};f.click()
}
async function readPDF(file){
 closeModal('importModal');stopPlayback(false);
 const body=panel('Import sheet music','<div id="pdfReview"><p id="pdfName"></p><p id="pdfProgress">Opening PDF on this device…</p></div>');
 const root=byId('pdfReview'),info=byId('pdfProgress'),dlg=byId('studioDialog');
 byId('pdfName').textContent=file.name;
 let doc,task,alive=true;
 dlg.addEventListener('close',()=>{alive=false;task?.destroy()},{once:true});
 try{
  const lib=await loadPDFLib();if(!alive)return;
  task=lib.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false,useWasm:false,useSystemFonts:true,disableFontFace:false});
  doc=await task.promise;if(!alive)return;
  const pages=new Map();
  const attachments=await doc.getAttachments();
  const xml=Object.values(attachments||{}).find(a=>/\.(musicxml|xml)$/i.test(a.filename)&&new TextDecoder().decode(a.content).includes('<score-partwise'));
  root.insertAdjacentHTML('beforeend',`
   <div class="pdfTools"><button class="btn" id="pdfPrev">‹</button><strong id="pdfCount"></strong><button class="btn" id="pdfNext">›</button>
   <button class="btn" id="pdfAll">Scan all pages</button><label><input type="checkbox" id="pdfMarks" checked> Show notes</label>
   <button class="btn" id="pdfUndo">Undo edit</button><button class="btn" id="pdfReset">Rescan page</button></div>
   <div class="pdfTools"><label>Staves per system <select id="pdfN">${[1,2,3,4,5,6,7,8].map(i=>'<option>'+i+'</option>').join('')}</select></label>
   <label>Key <select id="pdfKey"></select></label><label>Meter <select id="pdfMeter"><option>4/4</option><option>3/4</option><option>2/4</option><option>6/8</option></select></label>
   <label>Tempo <input type="number" id="pdfBpm" min="40" max="240" value="104" style="width:66px"></label></div>
   <div id="pdfRoles" class="pdfTools"></div>
   <p>Check the blue circles. Click a missing head to add it, or select a circle to edit or remove it. Review rhythms, accidentals and bar lines. Simple printed scores work best.</p>
   <div id="pdfEdit" class="pdfTools"></div><div id="pdfPaper"><canvas id="pdfCanvas"></canvas></div>
   <div class="pdfTools"><button class="btn btn-primary" id="pdfAccept">Create new score</button><button class="btn" id="pdfSavePage">Keep as reference</button><span id="pdfSummary"></span></div>
   <p>Only scanned pages are converted. Each staff becomes a separate track. Notes start as quarters or halves. Add rests with the gap control. Lyrics, repeats, beams and ties need manual review. Up to 64 bars per project.</p>`);
  if(xml)action(root,'Use embedded MusicXML',()=>{dlg.close();startEmptyProject('EMPTY','Imported score');parseMusicXml(new TextDecoder().decode(xml.content))});
  const el=k=>root.querySelector('#pdf'+k),canvas=el('Canvas'),ctx=canvas.getContext('2d'),key=el('Key'),meter=el('Meter'),count=el('N');
  Object.entries(SONG_KEYS).forEach(([id,k])=>key.add(new Option(k.label,id)));key.value=state.songKey||'C_maj';meter.value=state.timeSig;el('Bpm').value=state.bpm;
  let page=1,base,selected=null,undo=[],roles=[],busy=false;
  function setup(){
   const n=+count.value;roles=[];el('Roles').replaceChildren();
   for(let i=0;i<n;i++){
    const box=document.createElement('label'),clef=document.createElement('select'),name=document.createElement('input');
    name.value=n===4?['Tenor','Lead','Baritone','Bass'][i]:'Part '+(i+1);name.maxLength=32;name.style.width='94px';
    for(const [label,value] of [['Treble',38],['Treble 8vb',31],['Bass',26],['Alto',32],['Tenor',30]])clef.add(new Option(label,value));
    clef.value=n===4?(i<2?'31':'26'):n===2&&i===1?'26':'38';
    clef.onchange=draw;box.append((i+1)+' ',name,clef);el('Roles').append(box);roles.push({name,clef})
   }
   if(base)draw()
  }
  function pitch(staff,p){
   const step=+roles[staff%roles.length].clef.value-p.j;
   const fifths=SONG_KEYS[key.value].fifths,idx=step%7;
   const altered=(fifths>0?[3,0,4,1,5,2,6]:[6,2,5,1,4,0,3]).slice(0,Math.abs(fifths)).includes(idx);
   return 12*(Math.floor(step/7)+1)+[0,2,4,5,7,9,11][idx]+(altered?Math.sign(fifths):0)+(p.shift||0)
  }
  function layout(){
   const notes=[],n=roles.length,tpb={'4/4':32,'3/4':24,'6/8':24,'2/4':16}[meter.value];
   let start=0;
   for(const [,staves] of [...pages].sort((a,b)=>a[0]-b[0])){
    for(let j=0;j<staves.length;j+=n){
     const system=staves.slice(j,j+n),ref=system[0];let finish=start;
     const edges=[ref.left,...ref.bars,ref.right+1];
     for(let b=0;b<edges.length-1;b++){
      let length=0;
      system.forEach((s,i)=>{
       let t=0,prev=-Infinity,last=0;
       for(const p of s.heads.filter(p=>p.x>=edges[b]&&p.x<edges[b+1]).sort((a,b)=>a.x-b.x)){
        if(p.x-prev>s.s*.55){last=t+(p.gap||0);prev=p.x}
        notes.push({part:i,start:finish+last,midi:pitch(i,p),duration:p.d});
        t=Math.max(t,last+p.d)
       }
       length=Math.max(length,t)
      });
      finish+=edges.length>2?Math.max(tpb,length):length
     }
     start=finish
    }
   }
   return {notes,bars:Math.max(1,Math.ceil(start/tpb)),tpb}
  }
  function draw(){
   if(!base||!pages.has(page))return;
   ctx.drawImage(base,0,0);
   const staves=pages.get(page);
   if(el('Marks').checked)staves.forEach((s,i)=>{
    ctx.lineWidth=2;ctx.strokeStyle='#0baf9e88';
    for(const x of s.bars)ctx.strokeRect(x-1,s.y,2,4*s.s);
    for(const p of s.heads){
     ctx.beginPath();ctx.arc(p.x,p.y,s.s*.72,0,2*Math.PI);ctx.fillStyle=selected?.p===p?'#f97316aa':'#0ea5e955';ctx.fill();ctx.strokeStyle=selected?.p===p?'#e55500':'#0284c7';ctx.stroke()
    }
   });
   const {notes,bars}=layout();
   el('Summary').textContent=pages.size+' of '+doc.numPages+' pages · '+notes.length+' notes · '+bars+' bars';
   el('Accept').disabled=!notes.length||bars>64||busy;
   info.textContent=bars>64?'Over 64 bars. Remove extra detections or scan fewer pages.':!staves.length?'No clear five-line staves found. Use the PDF as a reference or try a straighter scan.':staves.length+' staves on this page. Set the number grouped together in each system.';
   const edit=el('Edit');edit.replaceChildren();
   if(selected){
    const {p,s}=selected;
    edit.append(midiToName(pitch(staves.indexOf(s),p))+' ');
    for(const delta of [-1,1])action(edit,delta<0?'− semitone':'+ semitone',()=>{stash();p.shift=(p.shift||0)+delta;draw()});
    for(const [prop,label] of [['d','Length'],['gap','Gap before']]){
     const pick=document.createElement('select');if(prop==='gap')pick.add(new Option('None',0));
     lengths.forEach((l,i)=>pick.add(new Option(l,32/2**i)));pick.value=String(p[prop]||0);
     pick.onchange=()=>{stash();p[prop]=+pick.value;draw()};edit.append(label,pick)
    }
    action(edit,'Remove',()=>{stash();s.heads.splice(s.heads.indexOf(p),1);selected=null;draw()})
   }else edit.append('Select a note on the page to edit it.');
   el('Undo').disabled=!undo.length;
  }
  function stash(){undo.push(structuredClone(pages.get(page)));if(undo.length>20)undo.shift()}
  el('Undo').onclick=()=>{if(undo.length){pages.set(page,undo.pop());selected=null;draw()}};
  canvas.onclick=e=>{
   if(busy||!el('Marks').checked)return;
   const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*canvas.width/r.width,y=(e.clientY-r.top)*canvas.height/r.height;
   const s=pages.get(page)?.slice().sort((a,b)=>Math.abs(y-a.y-2*a.s)-Math.abs(y-b.y-2*b.s))[0];
   if(!s||x<s.left||x>s.right||Math.abs(y-s.y-2*s.s)>5*s.s)return;
   let p=s.heads.slice().sort((a,b)=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y))[0];
   if(!p||Math.hypot(x-p.x,y-p.y)>s.s*.7){stash();const j=Math.round(2*(y-s.y)/s.s);p={x,y:s.y+j*s.s/2,j,d:8};s.heads.push(p)}
   selected={s,p};draw()
  };
  async function render(num,display){
   const pg=await doc.getPage(num),v=pg.getViewport({scale:1}),vp=pg.getViewport({scale:Math.min(1800/v.width,3000/v.height)});
   const buf=document.createElement('canvas');buf.width=Math.ceil(vp.width);buf.height=Math.ceil(vp.height);
   const c=buf.getContext('2d',{willReadFrequently:true});
   await pg.render({canvasContext:c,viewport:vp}).promise;
   if(!pages.has(num))pages.set(num,readStaves(c));
   if(display){base=buf;page=num;selected=null;undo=[];canvas.width=buf.width;canvas.height=buf.height}
   pg.cleanup()
  }
  async function load(num,all=false){
   if(busy)return;busy=true;
   try{
    el('Accept').disabled=true;
    if(all)for(let i=1;i<=doc.numPages&&alive;i++){if(pages.has(i))continue;info.textContent='Scanning page '+i+' of '+doc.numPages+'…';await render(i,false)}
    else {info.textContent='Reading page '+num+'…';await render(num,true)}
    el('Count').textContent=page+' / '+doc.numPages;el('Prev').disabled=page<=1;el('Next').disabled=page>=doc.numPages;
    busy=false;draw()
   }catch(e){busy=false;info.textContent='Could not scan this page. '+e.message}
  }
  el('Prev').onclick=()=>load(page-1);el('Next').onclick=()=>load(page+1);
  el('All').onclick=()=>load(page,true);el('Reset').onclick=()=>{if(!busy){pages.delete(page);load(page)}};
  count.onchange=setup;key.onchange=meter.onchange=el('Marks').onchange=draw;
  el('Accept').onclick=()=>{
   const {notes,bars,tpb}=layout(),bpm=+el('Bpm').value;
   if(!notes.length||bars>64||busy)return;
   if(bpm<40||bpm>240){info.textContent='Tempo must be between 40 and 240.';return}
   const parts=createEnsembleVoices('QUARTET');
   const voices=roles.map((r,i)=>({...parts[i%4],id:'pdf_'+i,name:r.name.value.trim()||'Part '+(i+1),short:(r.name.value.trim()||'P'+(i+1)).slice(0,4),range:'A0–C8'}));
   if(notes.some(p=>p.midi<21||p.midi>108)){info.textContent='Check clefs and pitches. A note is outside the piano range.';return}
   const data={title:file.name.replace(/\.pdf$/i,''),arrangementType:'PDF transcription',ensembleType:'EMPTY',songKey:key.value,bpm,bars,timeSig:meter.value,voices,activeVoiceId:voices[0].id,regions:[{id:'r1',startTick:0,endTick:bars*tpb,key:key.value}],notes:notes.map(({part,...p},i)=>({...p,id:'pdfnote'+i,voiceId:voices[part].id,lyric:''}))};
   if(openScore(JSON.stringify(data))){dlg.close();setViewMode('split');showToast('Imported '+notes.length+' editable notes')}else info.textContent='Unable to create this score. Check note ranges.'
  };
  el('SavePage').onclick=()=>{
   if(!base||busy)return;
   if(!projectId||!byId('projectChooserScreen').classList.contains('hidden'))startEmptyProject('EMPTY',file.name.replace(/\.pdf$/i,''));
   const ref=byId('pdfReference');ref.querySelector('img').src=base.toDataURL();ref.hidden=false;dlg.close()
  };
  setup();await load(1)
 }catch(e){info.textContent='Unable to open PDF. '+e.message}
}
