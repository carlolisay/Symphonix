// Version 1 is a bounded ZIP containing flat JSON entries. No paths are extracted.
const enc=new TextEncoder(),dec=new TextDecoder('utf-8',{fatal:true})
function crc32(bytes:Uint8Array){
  let c=-1
  for(const b of bytes){c^=b;for(let i=0;i<8;i++)c=(c>>>1)^((c&1)?0xedb88320:0)}
  return (c^-1)>>>0
}
function little(...fields:number[]){
  const out:number[]=[]
  for(let i=0;i<fields.length;i+=2)for(let j=0;j<fields[i];j++)out.push((fields[i+1]>>>(8*j))&255)
  return new Uint8Array(out)
}
async function pack(files:Record<string,unknown>){
  const blocks:BlobPart[]=[],directory:BlobPart[]=[]
  let size=0,ds=0,count=0
  for(const [name,value] of Object.entries(files)){
    const key=enc.encode(name),raw=enc.encode(JSON.stringify(value))
    let data=raw,method=0
    try{
      const compressed=await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()
      if(compressed.byteLength<raw.length){data=new Uint8Array(compressed);method=8}
    }catch{}
    const common=little(2,20,2,0,2,method,2,0,2,33,4,crc32(raw),4,data.length,4,raw.length,2,key.length,2,0)
    blocks.push(little(4,0x04034b50),common,key,data)
    directory.push(little(4,0x02014b50,2,20),common,little(2,0,2,0,2,0,4,0,4,size),key)
    size+=30+key.length+data.length;ds+=46+key.length;count++
  }
  return new Blob([...blocks,...directory,little(4,0x06054b50,2,0,2,0,2,count,2,count,4,ds,4,size,2,0)],{type:'application/zip'})
}
async function unpack(blob:Blob){
  if(blob.size>64000000)throw Error('Package exceeds 64 MB')
  const a=new Uint8Array(await blob.arrayBuffer()),v=new DataView(a.buffer)
  const u=(i:number)=>v.getUint16(i,true),l=(i:number)=>v.getUint32(i,true)
  let p=0,total=0
  const files=Object.create(null)
  while(l(p)===0x04034b50){
    const method=u(p+8),crc=l(p+14),len=l(p+18),size=l(p+22),key=dec.decode(a.slice(p+30,p+30+u(p+26)))
    total+=size
    if(total>64000000||!['manifest.json','project.json','samples.json'].includes(key)||files[key]||u(p+6)!==0||![0,8].includes(method))throw Error('Invalid archive')
    p+=30+u(p+26)+u(p+28)
    let raw=a.slice(p,p+len);p+=len
    if(method===8){
      const reader=new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader()
      raw=new Uint8Array(size);let n=0
      while(true){const {done,value}=await reader.read();if(done)break;raw.set(value,n);n+=value.length}
      if(n!==size)throw Error('Truncated project')
    }
    if(raw.length!==size||crc32(raw)!==crc)throw Error('Invalid checksum')
    files[key]=JSON.parse(dec.decode(raw))
  }
  if(l(p)!==0x02014b50||l(a.length-22)!==0x06054b50||files['manifest.json']?.version!==1)throw Error('Invalid package')
  return files
}
async function projectBlob(kind:string,score=JSON.parse(snapshot())){
  const files:Record<string,unknown>={'manifest.json':{version:1,kind,app:BUILD.version,created:new Date().toISOString()}}
  if(kind==='symphlib'){
    const samples=score.voices.filter(v=>v.sample).map(v=>({name:v.name,sample:v.sample}))
    if(!samples.length)throw Error('Load a recorded voice under Playback first.')
    files['samples.json']=samples
  }else{
    if(kind==='symphtpl'){score.notes=[];score.title='Untitled · '+score.title}
    files['project.json']=score
  }
  return pack(files)
}
async function savePackage(kind:string){
  try{const name=state.title||'Arrangement';await deliver(name+'.'+kind,await projectBlob(kind))}
  catch(err){showToast(err.message)}
}
async function importPackage(file:File){
  if(file.size>64000000)throw Error('File exceeds 64 MB')
  if(file.name.toLowerCase().endsWith('.json')){
    if(!openScore(await file.text()))throw Error('Invalid JSON project')
    return
  }
  const data=await unpack(file),kind=data['manifest.json'].kind
  if(kind==='symphlib'){
    if(!projectId)throw Error('Open a project first')
    const d=JSON.parse(snapshot())
    for(const s of data['samples.json']){
      if(!s.sample)throw Error('Invalid recorded voice')
      const v=createEnsembleVoices('EMPTY')[0]
      d.voices.push({...v,id:genId(),name:s.name,inst:'sample',sample:s.sample})
    }
    validateScore(JSON.stringify(d));pushUndo();state.voices=d.voices;commit()
  }else if(!['symph','symphtpl','symphbak'].includes(kind)||!openScore(JSON.stringify(data['project.json'])))throw Error('Invalid score')
}
function openFile(){
  const f=document.createElement('input');f.type='file'
  if(BUILD.target!=='mobile')f.accept='.symph,.symphbak,.symphtpl,.symphlib,.json,.zip,.pdf'
  f.onchange=async()=>{try{if(f.files[0]){if(/\.pdf$/i.test(f.files[0].name))return readPDF(f.files[0]);await importPackage(f.files[0]);showToast('Opened file')}}catch(e){alert('Could not open file. '+e.message)}}
  f.click()
}
async function deliver(filename:string,blob:Blob){
  filename=filename.replace(/[<>:"/\\|?*\x00-\x1f]/g,'_')
  try{
    if(window.nativeStudio)return await window.nativeStudio.save(filename,blob,prefs.folder)
    const url=URL.createObjectURL(blob),a=document.createElement('a')
    a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000)
  }catch(e){alert('Export failed. '+e.message)}
}
