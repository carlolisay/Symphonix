import {read} from './build.mjs'
import {stripTypeScriptTypes} from 'node:module'
import {spawnSync} from 'node:child_process'
import {png,ico} from './icons.mjs'
import {readdirSync} from 'node:fs'
import assert from 'node:assert/strict'
for(const path of ['package.json','studio.json','src/order.json','src-tauri/tauri.conf.json','src-tauri/capabilities/main.json','capacitor.config.json','dist/manifest.webmanifest'])JSON.parse(read(path))
for(const file of readdirSync('scripts').filter(n=>n.endsWith('.mjs'))){
 const result=spawnSync(process.execPath,['--check','scripts/'+file])
 assert.equal(result.status,0,result.stderr.toString())
}
for(const name of ['mobile','desktop','database']){
 const code=stripTypeScriptTypes(read('native/'+name+'.ts'))
 const result=spawnSync(process.execPath,['--input-type=module','--check'],{input:code})
 assert.equal(result.status,0,result.stderr.toString())
}
assert.equal(png(192,true)[25],2)
assert.equal(ico().readUInt16LE(2),1)
assert(!read('dist/Symphonix-Studio.html').includes('src="http'))
console.log('Configuration, icon generation and script syntax checked.')
