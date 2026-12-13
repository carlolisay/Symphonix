import {Capacitor,registerPlugin} from '@capacitor/core'
import {Directory,Filesystem} from '@capacitor/filesystem'
import {Share} from '@capacitor/share'
import {Browser} from '@capacitor/browser'
import {Network} from '@capacitor/network'
import {CapacitorSQLite,SQLiteConnection} from '@capacitor-community/sqlite'
import {schema,query,commands} from './database'
const printPlugin=registerPlugin<any>('StudioPrint')
window.nativeStudio={
 os:Capacitor.getPlatform(),
 print:()=>printPlugin.print(),
 network:async()=>(await Network.getStatus()).connectionType,
 open:(url:string)=>Browser.open({url}),
 async db(){
  const sql=new SQLiteConnection(CapacitorSQLite)
  const db=await sql.createConnection('studio',false,'no-encryption',1,false)
  await db.open()
  await db.execute(schema)
  return {entries:async()=>((await db.query(query)).values||[]).map(r=>[r.k,r.v]),
    write:batch=>db.executeSet(commands(batch),true)}
 },
 async save(name:string,blob:Blob){
  const data=await new Promise<string>((resolve,reject)=>{
   const f=new FileReader();f.onload=()=>resolve(String(f.result).split(',')[1]);f.onerror=()=>reject(f.error);f.readAsDataURL(blob)
  })
  const file=await Filesystem.writeFile({path:'exports/'+name,data,directory:Directory.Cache,recursive:true})
  await Share.share({title:name,files:[file.uri],dialogTitle:'Save or share your music'})
 }
}
