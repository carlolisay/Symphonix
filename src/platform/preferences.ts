const defaults={theme:'Midnight',language:'English',snap:10,grid:4,follow:true,rate:0,latency:'interactive',sink:'',keep:3,interval:60,auto:true,wifi:false,channel:'stable',repo:'',folder:'',skip:''}
let prefs={...defaults}
function applyPrefs(){
  try{prefs={...defaults,...JSON.parse(safeGetStorage(STORAGE_KEY+'.settings')||'{}')}}catch{}
  document.documentElement.dataset.theme=prefs.theme
  magnetMs=Number(prefs.snap);state.snap=Number(prefs.grid)
  byId('snapSelect').value=String(state.snap)
  byId('magnetLabel').textContent=state.snap?'±'+magnetMs+' ms':'Off'
  byId('snapSelect').title='Align within '+magnetMs+' ms. Alt bypasses alignment.'
  byId('btnDownloadApp').textContent=BUILD.target==='web'?'Download offline app':'Release history'
  const fil=prefs.language==='Filipino'
  const names={File:'File',Edit:'Baguhin',View:'Tingin',Arrange:'Ayos',Playback:'Patugtog',Analyze:'Suriin',Library:'Aklatan',Help:'Tulong'}
  byId('tabGroup').querySelectorAll('button').forEach(b=>{
    b.dataset.origin=b.dataset.origin||b.textContent
    b.textContent=fil?names[b.dataset.origin]||b.dataset.origin:b.dataset.origin
  })
  byId('showFull').textContent=fil?'Buong piyesa':'Full score'
  byId('showVocals').textContent=fil?'Boses':'Vocals'
  byId('showInstruments').textContent=fil?'Instrumento':'Instruments'
}
function storePrefs(){vaultPut(STORAGE_KEY+'.settings',JSON.stringify(prefs))}
function preferences(){
  const form=panel('Preferences','<p>Symphonix Studio '+BUILD.version+' · '+(vault?(window.nativeStudio?'SQLite':'IndexedDB'):'Browser storage')+'</p>')
  const inputs={}
  function field(k:string,label:string,choices?:any[]){
    const row=document.createElement('label');row.className='srow'
    const caption=document.createElement('span');caption.textContent=label
    const el=document.createElement(choices?'select':'input')
    if(choices)for(const option of choices)el.add(new Option(String(Array.isArray(option)?option[1]:option),String(Array.isArray(option)?option[0]:option)))
    if(typeof prefs[k]==='boolean'){el.type='checkbox';el.checked=prefs[k]}else el.value=String(prefs[k])
    row.append(caption,el);form.append(row);inputs[k]=el;return el
  }
  const heading=(name:string)=>{let h=document.createElement('h3');h.textContent=name;form.append(h)}
  heading('Workspace')
  field('theme','Theme',['Midnight','Ocean','Plum'])
  field('language','Navigation language',['English','Filipino'])
  field('snap','Alignment tolerance (ms)',[0,1,3,5,10,15,20,30,50])
  field('grid','Default grid',[[0,'Free'],[1,'1/32'],[2,'1/16'],[4,'1/8'],[8,'1/4'],[16,'1/2'],[32,'1/1']])
  field('follow','Follow playback')
  heading('Audio · restart to apply')
  field('rate','Sample rate (Hz)',[[0,'Device default'],44100,48000])
  field('latency','Buffer / latency preference',['interactive','balanced','playback'])
  if(window.AudioContext&&'setSinkId' in AudioContext.prototype){
    const sel=field('sink','Audio output',[['','Default']])
    navigator.mediaDevices?.enumerateDevices().then(ds=>{for(const d of ds.filter(d=>d.kind==='audiooutput'&&d.deviceId))sel.add(new Option(d.label||'Output '+sel.length,d.deviceId));sel.value=prefs.sink}).catch(()=>{})
  }
  heading('Storage · edits autosave locally')
  field('interval','Automatic backup interval (seconds)',[15,30,60,120,300])
  field('keep','Recovery points per project',[1,2,3,4,5])
  if(window.nativeStudio?.folder){
    const input=field('folder','Default export folder');input.readOnly=true
    action(form,'Select folder',async()=>{input.value=await window.nativeStudio.folder()||input.value})
  }
  heading('Updates')
  if(!BUILD.repo)field('repo','Public GitHub repository (owner/name)')
  else form.append(document.createTextNode(BUILD.repo))
  field('auto','Check on startup')
  field('wifi','Require confirmed Wi-Fi before in-app download')
  field('channel','Release channel',['stable','beta'])
  const actions=document.createElement('div');actions.className='actions';form.append(actions)
  action(actions,'Save preferences',()=>{
    for(const [k,el] of Object.entries(inputs) as [string,any][])prefs[k]=typeof defaults[k]==='boolean'?el.checked:typeof defaults[k]==='number'?Number(el.value):el.value.trim()
    storePrefs();applyPrefs();byId('studioDialog').close();showToast('Preferences saved')
  })
  action(actions,'Check now',()=>{if(inputs.repo){prefs.repo=inputs.repo.value.trim();storePrefs()}checkRelease(true)})
}
