import {build,read} from './build.mjs'
import fs from 'node:fs'
import {createServer} from 'node:http'
import {spawn} from 'node:child_process'
import {pathToFileURL} from 'node:url'
import os from 'node:os'
import assert from 'node:assert/strict'
const root=fs.mkdtempSync(os.tmpdir()+'/symph-')
const html=(await build()).replace('runStartupSequence();startUpdates();','runStartupSequence();')
const file=root+'/test.html'
const end=html.lastIndexOf('    })();')
assert(end>0)
fs.writeFileSync(file,html.slice(0,end)+read('tests/browser.js')+'\n'+html.slice(end))
const url=pathToFileURL(file).href
let results
const edge='C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'
if(fs.existsSync(edge)){
 const server=createServer()
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve))
 const address='http://127.0.0.1:'+server.address().port
 const report=Promise.withResolvers()
 server.on('request',(req,res)=>{
  if(req.method==='POST'){let data='';req.on('data',c=>data+=c);req.on('end',()=>{res.end('ok');report.resolve(data)});return}
  if(req.url!=='/'){res.writeHead(404);res.end();return}
  res.setHeader('Content-Type','text/html; charset=utf-8')
  res.end(read(file).replace('<head>',`<head><script>
  const sendTest=x=>fetch('/report',{method:'POST',body:JSON.stringify(x)});
  window.addEventListener('error',e=>sendTest([e.message+' at '+e.lineno]));
  window.addEventListener('unhandledrejection',e=>sendTest([String(e.reason)]));
  const watch=setInterval(()=>{if(document.body?.dataset.finished){clearInterval(watch);sendTest(JSON.parse(document.body.textContent))}},50)
  </script>`))
 })
 const child=spawn(edge,['--headless','--no-first-run','--disable-background-networking','--disable-gpu','--user-data-dir='+root+'/profile',address],{stdio:'ignore'})
 const timer=setTimeout(()=>report.reject(Error('Browser timed out')),26000)
 try{results=JSON.parse(await report.promise)}finally{clearTimeout(timer);child.kill();server.closeAllConnections();server.close()}
}else{
 const {chromium}=await import('playwright')
 const browser=await chromium.launch()
 try{const page=await browser.newPage();page.on('pageerror',console.error);await page.goto(url);await page.waitForSelector('body[data-finished=yes]');results=JSON.parse(await page.textContent('body'))}finally{await browser.close()}
}
const issues=results.filter(x=>!x.startsWith('PASS '))
console.log(results.length+' checks',issues)
assert.deepEqual(issues,[])
assert(results.length>=110)
