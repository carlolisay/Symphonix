// A synchronous read cache fronts a serialized durable write queue.
type Changes = [string,string|null][]
type Vault = { entries():Promise<[string,string][]>, write(batch:Changes):Promise<void> }
let vault:Vault|null=null
let writes:Promise<void>=Promise.resolve()
const pending=new Map<string,string|null>()
let saveTimer=0
const failedKeys=new Set<string>()
async function browserDB():Promise<Vault>{
  const db=await new Promise<IDBDatabase>((resolve,reject)=>{
    const req=indexedDB.open('symphonix-v1',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('kv')
    req.onsuccess=()=>resolve(req.result)
    req.onerror=()=>reject(req.error)
  })
  return {
    entries:()=>new Promise((resolve,reject)=>{
      const tx=db.transaction('kv'),s=tx.objectStore('kv'),k=s.getAllKeys(),v=s.getAll()
      tx.oncomplete=()=>resolve(k.result.map((key,i)=>[String(key),v.result[i]]))
      tx.onabort=()=>reject(tx.error)
    }),
    write:batch=>new Promise((resolve,reject)=>{
      const tx=db.transaction('kv','readwrite'),s=tx.objectStore('kv')
      for(const [k,v] of batch)v===null?s.delete(k):s.put(v,k)
      tx.oncomplete=()=>resolve()
      tx.onabort=()=>reject(tx.error)
    })
  }
}
async function openVault(){
  try{
    vault=window.nativeStudio?await window.nativeStudio.db():await browserDB()
    for(const [k,v] of await vault.entries())memoryStorage.set(k,v)
    if(!memoryStorage.has(STORAGE_KEY+'.migrated')){
      try{for(const k of Object.keys(localStorage))if(k.startsWith(STORAGE_KEY)&&!memoryStorage.has(k))vaultPut(k,localStorage.getItem(k))}catch{}
      vaultPut(STORAGE_KEY+'.migrated','1')
    }
  }catch(err){
    console.warn('Database unavailable',err);vault=null
    if(window.nativeStudio)alert('Native storage is unavailable. Back up any new work as a .symph file before closing.')
  }
  addEventListener('pagehide',flushVault)
  document.addEventListener('visibilitychange',()=>{if(document.hidden)flushVault()})
}
function vaultPut(k:string,s:string){
  memoryStorage.set(k,s)
  if(!vault){
    try{localStorage.setItem(k,s);queueMicrotask(()=>saveIndicator(true));return true}
    catch{storageIssue=true;return false}
  }
  pending.set(k,s);scheduleSave();return true
}
function scheduleSave(){if(!saveTimer)saveTimer=setTimeout(flushVault,80)}
function vaultRemove(k:string){
  memoryStorage.delete(k)
  try{localStorage.removeItem(k)}catch{}
  if(vault){pending.set(k,null);scheduleSave()}
}
function saveIndicator(ok:boolean){
  const label=byId('saveStatus')
  label.textContent=ok?'Saved locally':'Save failed · Export a copy'
  label.style.color=ok?'':'#ffae79'
}
function flushVault(){
  clearTimeout(saveTimer);saveTimer=0
  if(!vault||!pending.size)return writes
  const batch:Changes=[...pending];pending.clear()
  writes=writes.then(async()=>{
    try{await vault.write(batch);for(const [k] of batch)failedKeys.delete(k);storageIssue=failedKeys.size>0;saveIndicator(!storageIssue)}
    catch(error){for(const [k] of batch)failedKeys.add(k);console.error(error);storageIssue=true;saveIndicator(false);showToast('Save failed. Export your project.')}
  })
  return writes
}
function rotateBackup(key:string,raw:string){
  const count=prefs.keep
  for(let i=5;i>count;i--)if(memoryStorage.has(key+'.bak'+i))vaultRemove(key+'.bak'+i)
  for(let i=count;i>=2;i--){
    const prev=safeGetStorage(key+'.bak'+(i===2?'':i-1))
    if(prev)vaultPut(key+'.bak'+i,prev)
  }
  vaultPut(key+'.bak',raw)
}
function recoveryActions(row:HTMLElement,key:string,open:Function){
  for(let i=1;i<=5;i++){
    const raw=safeGetStorage(key+'.bak'+(i===1?'':i))
    if(raw)action(row,'Restore '+i,()=>open(raw))
  }
}
