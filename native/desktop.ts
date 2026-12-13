import Database from '@tauri-apps/plugin-sql'
import {open,save} from '@tauri-apps/plugin-dialog'
import {writeFile} from '@tauri-apps/plugin-fs'
import {openUrl} from '@tauri-apps/plugin-opener'
import {check} from '@tauri-apps/plugin-updater'
import {relaunch} from '@tauri-apps/plugin-process'
import {join} from '@tauri-apps/api/path'
import {schema,query,commands} from './database'
window.nativeStudio={
 os:'windows',open:openUrl,
 async db(){
  const db=await Database.load('sqlite:studio.db')
  await db.execute(schema)
  return {entries:async()=> (await db.select<any[]>(query)).map(r=>[r.k,r.v]),
   async write(batch){for(const q of commands(batch))await db.execute(q.statement,q.values)}}
 },
 folder:()=>open({directory:true,multiple:false}),
 async save(name,blob,folder){
   const path=await save({defaultPath:folder?await join(folder,name):name})
   if(path)await writeFile(path,new Uint8Array(await blob.arrayBuffer()))
 },
 async update(root,version){
   const release=await check({timeout:20000})
   if(!release||release.version.replace(/^v/,'')!==version)throw Error('This version has no matching signed stable build. See release history.')
   await release.downloadAndInstall()
   await relaunch()
 }
}
