import fs from 'node:fs'
import path from 'node:path'
import {createHash} from 'node:crypto'
import {spec} from './build.mjs'
const dir='release'
fs.mkdirSync(dir,{recursive:true})
const hash=p=>createHash('sha256').update(fs.readFileSync(p)).digest('hex')
const write=(name,value)=>fs.writeFileSync(path.join(dir,name),JSON.stringify(value,null,2))
const root='https://github.com/'+spec.repo+'/releases/download/v'+spec.version+'/'
if(process.argv[2]==='windows'){
 const bundle='src-tauri/target/release/bundle'
 const pick=(folder,ext)=>{
   const f=fs.readdirSync(bundle+'/'+folder).find(f=>f.endsWith(ext))
   if(!f)throw Error('Missing '+ext)
   return bundle+'/'+folder+'/'+f
 }
 const exe=pick('nsis','.exe'),msi=pick('msi','.msi')
 for(const [p,name] of [[exe,'Symphonix-Setup.exe'],[msi,'Symphonix.msi']])fs.copyFileSync(p,dir+'/'+name)
 if(spec.updaterPublicKey){
   const entry=(p,name)=>({url:root+name,signature:fs.readFileSync(p+'.sig','utf8').trim()})
   const nsis=entry(exe,'Symphonix-Setup.exe'),wix=entry(msi,'Symphonix.msi')
   write('latest.json',{version:spec.version,pub_date:new Date().toISOString(),notes:'Symphonix Studio '+spec.version,platforms:{'windows-x86_64':nsis,'windows-x86_64-nsis':nsis,'windows-x86_64-msi':wix}})
 }
}else{
 const apk='Symphonix-Android.apk'
 if(fs.existsSync(dir+'/'+apk))write('android-update.json',{version:spec.version,url:root+apk,sha256:hash(dir+'/'+apk)})
 const files=fs.readdirSync(dir).filter(f=>f!=='checksums.txt').sort()
 fs.writeFileSync(dir+'/checksums.txt',files.map(f=>hash(dir+'/'+f)+'  '+f).join('\n')+'\n')
}
