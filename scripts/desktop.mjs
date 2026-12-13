import {build,spec,read} from './build.mjs'
import {ico,png} from './icons.mjs'
import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
await build('desktop')
fs.mkdirSync('src-tauri/icons',{recursive:true})
fs.writeFileSync('src-tauri/icons/icon.ico',ico());fs.writeFileSync('src-tauri/icons/icon.png',png(512))
const config={version:spec.version,identifier:spec.appId}
if(spec.updaterPublicKey){
 if(!spec.repo)throw Error('Configure repo in studio.json')
 if(!process.env.TAURI_SIGNING_PRIVATE_KEY)throw Error('Set both updater signing keys or neither')
 config.plugins={updater:{pubkey:spec.updaterPublicKey.trim(),endpoints:['https://github.com/'+spec.repo+'/releases/latest/download/latest.json'],windows:{installMode:'passive'}}}
 config.bundle={createUpdaterArtifacts:true}
}
fs.writeFileSync('build/desktop-config.json',JSON.stringify(config))
const result=spawnSync(process.execPath,['node_modules/@tauri-apps/cli/tauri.js','build','--config','build/desktop-config.json'],{stdio:'inherit'})
if(result.status!==0)throw Error('Native desktop build failed')
