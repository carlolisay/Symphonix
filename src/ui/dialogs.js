function preparePrint(){
  renderLiveSheetMusic();
  const pages=byId('printPages'),svg=byId('choralScoreSvg');
pages.replaceChildren();if(!svg)return;
  const header=document.createElement('header');
  header.innerHTML='<h1>'+escapeHtml(state.title)+'</h1><p>'+escapeHtml(byId('sheetMetaDisplay').textContent)+'</p>'+byId('sheetLegend').innerHTML;
  pages.append(header);
  for(let i=0;i<Math.ceil(state.bars/2);i++){
  const rows=svg.querySelectorAll('.score-system[data-system="'+i+'"] > .score-row');
  for(let first=0;first<rows.length;first+=4){
    const part=svg.cloneNode(false);part.removeAttribute('id');part.removeAttribute('style');
    const count=Math.min(4,rows.length-first);
    for(let j=first;j<first+count;j++)part.append(rows[j].cloneNode(true));

    part.setAttribute('viewBox','0 '+(i*systemHeight+8+first*staffGap)+' 980 '+(230+staffGap*(count-1)));part.style.overflow='hidden';pages.append(part)
  }
  }
}
function printScore(){if(!selectedParts().length)return showToast('Add a part to the selected sheet first');preparePrint();if(window.nativeStudio?.print)window.nativeStudio.print().catch(e=>alert(String(e)));else window.print()}
function commit(){syncControlsFromState();refreshAllViews();saveProjectToStorage()}
function action(parent,label,fn){
  const b=document.createElement('button');b.className='btn';b.textContent=label;b.onclick=fn;parent.append(b);return b
}
function panel(title,html){
  const d=byId('studioDialog');
  byId('dialogTitle').textContent=title;byId('dialogBody').innerHTML=html;
  if(!d.open)d.showModal();d.scrollTop=0;return byId('dialogBody')
}
function projects(){
const body=panel('Projects & recovery','<p>Saved on this device. Export a .symph copy before moving or uninstalling the app. Restoring creates a new project.</p>');
  const keys=new Set(memoryStorage.keys());
  try{Object.keys(localStorage).forEach(k=>keys.add(k))}catch{}
  const date=k=>Number(safeGetStorage(k+'.date'))||0;
const list=[...keys].filter(k=>k.startsWith(archivePrefix)&&!k.endsWith('.date')&&!k.includes('.bak')&&!k.includes('.history')).sort((a,b)=>date(b)-date(a));
  if(!list.length)body.append('No projects saved yet.');
  for(const k of list){
    let d;try{d=validateScore(safeGetStorage(k))}catch{d=null}
    const id=k.slice(archivePrefix.length),row=document.createElement('div');row.className='srow';
    row.innerHTML='<span>'+escapeHtml(d?.title||'Untitled')+(id===projectId?' · Current':'')+'<small>'+(d?d.notes.length+' notes · '+d.timeSig:'Unreadable score')+(date(k)?' · '+new Date(date(k)).toLocaleString():'')+'</small></span>';
    const open=(raw,id)=>{if(openScore(raw,id))byId('studioDialog').close();else alert('Unable to open that version.')};
    if(d)action(row,'Open',()=>open(safeGetStorage(k),id));
recoveryActions(row,k,open);
    if(id!==projectId)action(row,'Delete',()=>{
      if(!confirm('Delete this project and its backup from this browser?'))return;
for(const key of keys)if(key===k||key.startsWith(k+'.'))vaultRemove(key);
if(id===safeGetStorage(STORAGE_KEY+'.id')){vaultRemove(STORAGE_KEY);vaultRemove(STORAGE_KEY+'.id');byId('btnResumeSaved').style.display='none'}

      projects()
    });
    body.append(row)
  }
}
function saveCopy(){
  const title=prompt('Name the new project',state.title+' (copy)');
  if(title?.trim()){openScore(JSON.stringify({...JSON.parse(snapshot()),title:title.trim()}));showToast('Editing a new copy')}
}
function backup(){
storageIssue=false;rotateBackup(archivePrefix+projectId,snapshot());lastBackup=Date.now();
flushVault().then(()=>showToast(storageIssue?'Export a backup file':'Recovery point saved'))

}
