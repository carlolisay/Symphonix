import fs from 'node:fs'
import {stripTypeScriptTypes} from 'node:module'
import {createHash} from 'node:crypto'
import {png,ico,logoURL} from './icons.mjs'
export const read=p=>fs.readFileSync(p,'utf8').replaceAll('\r\n','\n')
const config=JSON.parse(read('studio.json')),env=process.env
export const spec={...config,repo:env.GITHUB_REPOSITORY||config.repo,version:JSON.parse(read('package.json')).version,appId:env.APP_ID||config.appId,appleURL:env.APPLE_STORE_URL||config.appleURL,playURL:env.PLAY_STORE_URL||config.playURL,updaterPublicKey:env.UPDATER_PUBLIC_KEY||config.updaterPublicKey}
if(env.GITHUB_REF_TYPE==='tag'&&env.GITHUB_REF_NAME!=='v'+spec.version)throw Error('Tag must match package.json')
if(!/^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*){2,}$/.test(spec.appId))throw Error('Use lowercase reverse DNS app ID')
export async function build(target='web'){
 const dir=target==='web'?'dist':'build/'+target
 fs.mkdirSync(dir,{recursive:true})
 const css=['base','mobile','rehearsal'].map(p=>read('src/ui/'+p+'.css')).join('\n')
 const parts=JSON.parse(read('src/order.json')).map(name=>{
  let code=read('src/'+name)
  if(name.endsWith('.ts'))code=stripTypeScriptTypes(code)
  return '// src/'+name+'\n'+code
 })
 let bridge=''
 if(target!=='web'){
   const esbuild=await import('esbuild')
   bridge=(await esbuild.build({entryPoints:['native/'+target+'.ts'],bundle:true,write:false,format:'iife',minify:true,target:'es2022'})).outputFiles[0].text
 }
 const settings={...spec,target,updater:!!spec.updaterPublicKey}
 const js=bridge+';'+'\n(function () {\n"use strict";\nconst BUILD='+JSON.stringify(settings)+';\n'+parts.join('\n')+'\n    })();'
 new Function(js)
 // Keep the web download self-contained. Native WebViews load local modules under their CSP.
 const pdfFiles={'pdfModule':'pdf.min.mjs','pdfWorker':'pdf.worker.min.mjs'}
 const vendor='vendor/pdfjs/'
 let embedded=''
 if(target==='web'){
   embedded='<script type="text/plain" id="pdfLicense">'+read(vendor+'LICENSE')+'</script>\n'
   for(const [id,name] of Object.entries(pdfFiles)){
     embedded+='<script type="application/octet-stream" id="'+id+'">'+fs.readFileSync(vendor+name).toString('base64')+'</script>\n'
   }
 }else{
   for(const name of [...Object.values(pdfFiles),'LICENSE'])fs.copyFileSync(vendor+name,dir+'/'+name)
 }
 const html=read('src/index.html').replaceAll('{{STUDIO_LOGO}}',logoURL).replace('<!-- STYLES -->',()=>'<style>\n'+css+'\n</style>').replace('<!-- SCRIPT -->',()=>embedded+'<script>\n'+js.replace(/<\/script/gi,'<\\/script')+'\n  </script>')
 const out=(path,value)=>fs.writeFileSync(dir+'/'+path,value)
 if(target==='web'){
   out('Symphonix-Studio.html',html)
   out('index.html',html.replace('</head>','<link rel="manifest" href="./manifest.webmanifest"><link rel="apple-touch-icon" href="./icon-192.png"></head>'))
   for(const n of [192,512])out('icon-'+n+'.png',png(n))
   out('app.ico',ico())
   out('manifest.webmanifest',JSON.stringify({name:'Symphonix Studio',short_name:'Symphonix',start_url:'./',scope:'./',display:'standalone',theme_color:'#020d36',background_color:'#0b0e14',icons:[192,512].map(n=>({src:'./icon-'+n+'.png',sizes:n+'x'+n,type:'image/png'}))}))
   out('sw.js',read('src/sw.js').replace('CACHE_VERSION',createHash('sha256').update(html).digest('hex').slice(0,14)))
 }else out('index.html',html)
 console.log('Built '+dir+' · '+spec.version)
 return html
}
if(process.argv[1]?.endsWith('build.mjs'))await build()

