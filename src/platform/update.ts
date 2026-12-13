function repository(){return BUILD.repo||prefs.repo}
function validRepo(repo:string){return /^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo)&&!repo.includes('..')}
function newer(a:string,b:string){
  const parse=(s:string)=>s.replace(/^v/,'').split(/[.-]/)
  const x=parse(a),y=parse(b)
  for(let i=0;i<3;i++)if(+x[i]!==+y[i])return +x[i]>+y[i]
  if(!x[3]||!y[3])return !x[3]&&!!y[3]
  return +(x[4]||0)>+(y[4]||0)
}
function external(url:string){
  if(!/^https:\/\/(github\.com|apps\.apple\.com|play\.google\.com)\//.test(url))throw Error('Unknown origin')
  if(window.nativeStudio)return window.nativeStudio.open(url)
  window.open(url,'_blank','noopener,noreferrer')
}
function releaseHistory(){
  if(!validRepo(repository()))return preferences()
  external('https://github.com/'+repository()+'/releases')
}
let checking=false
async function checkRelease(manual=false,history=false){
  if(history)return releaseHistory()
  if(checking)return
  const repo=repository()
  if(!validRepo(repo)){if(manual){preferences();showToast('Enter owner/repository in Preferences')}return}
  checking=true
  try{
    const res=await fetch('https://api.github.com/repos/'+repo+'/releases?per_page=30',{cache:'no-store',signal:AbortSignal.timeout(12000)})
    if(!res.ok)throw Error('Release feed unavailable ('+res.status+')')
    const items=(await res.json()).filter(r=>!r.draft&&(!r.prerelease||prefs.channel==='beta')&&/^v\d+\.\d+\.\d+(-beta\.\d+)?$/.test(r.tag_name)&&newer(r.tag_name,BUILD.version))
    const release=items.sort((a,b)=>newer(a.tag_name,b.tag_name)?-1:1)[0]
    if(!release){if(manual)alert('No newer release. Current version '+BUILD.version);return}
    if(!manual&&(release.tag_name===prefs.skip||byId('studioDialog').open||state.isPlaying))return
    const tag=release.tag_name,root='https://github.com/'+repo+'/releases/download/'+tag+'/'
    const body=panel('Update available · '+tag,'<p>Current version '+BUILD.version+'</p>')
    const notes=document.createElement('p');notes.style.whiteSpace='pre-wrap';notes.textContent=(release.body||'Maintenance release').slice(0,2000);body.append(notes)
    const host=window.nativeStudio,os=host?.os||'web'
    const apk=release.assets.find(a=>a.name==='Symphonix-Android.apk')
    const store=os==='ios'?BUILD.appleURL:BUILD.playURL
    const canInstall=os==='windows'&&BUILD.updater&&!release.prerelease&&release.assets.some(a=>a.name==='latest.json')
    const label=canInstall?'Download signed update':os==='android'&&apk&&!store?'Open APK download':store&&os!=='web'&&os!=='windows'?'Open store':'View release'
    action(body,label,async()=>{
      try{
        if(projectId){saveProjectToStorage();backup();await flushVault();if(storageIssue||failedKeys.size)throw Error('Export a project backup first')}
        if(prefs.wifi&&(canInstall||label==='Open APK download')&&(await host?.network?.()||navigator.connection?.type)!=='wifi')throw Error('Wi-Fi cannot be confirmed. Check the network or change Preferences.')
        if(canInstall)await host.update(root+'latest.json',tag.slice(1))
        else if(label==='Open store')await external(store)
        else if(label==='Open APK download')await external(root+apk.name)
        else await external('https://github.com/'+repo+'/releases/tag/'+tag)
      }catch(err){alert(String(err))}
    })
    action(body,'Later',()=>byId('studioDialog').close())
    action(body,'Skip version',()=>{prefs.skip=tag;storePrefs();byId('studioDialog').close()})
  }catch(err){if(manual)alert('Could not check for updates. You can keep working offline. '+String(err))}
  finally{checking=false}
}
function startUpdates(){
  applyPrefs()
  if(prefs.auto&&navigator.onLine)setTimeout(()=>checkRelease(),2500)
  addEventListener('online',()=>{if(prefs.auto)checkRelease()})
  if(BUILD.target==='web'&&location.protocol==='https:'&&'serviceWorker' in navigator)
    navigator.serviceWorker.register('./sw.js').catch(()=>{})
}
