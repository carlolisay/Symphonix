import fs from 'node:fs'
import {spawnSync} from 'node:child_process'
import {read,build,spec} from './build.mjs'
import {png} from './icons.mjs'
const platform=process.argv[2]
if(!['ios','android'].includes(platform))throw Error('Choose ios or android')
const cap=(cmd)=>{const r=spawnSync(process.execPath,['node_modules/@capacitor/cli/bin/capacitor',cmd,platform],{stdio:'inherit'});if(r.status!==0)throw Error('Capacitor '+cmd+' failed')}
const change=(p,fn)=>fs.writeFileSync(p,fn(read(p)))
const major=spec.version.split(/[.-]/).map(Number)
const code=Number(process.env.BUILD_NUMBER||major[0]*1000000+major[1]*1000+major[2]+1)
if(!Number.isSafeInteger(code)||code<=0)throw Error('Set a positive BUILD_NUMBER')
const display=major.slice(0,3).join('.')
await build('mobile')
change('capacitor.config.json',s=>JSON.stringify({...JSON.parse(s),appId:spec.appId},null,2))
if(!fs.existsSync(platform))cap('add')
if(platform==='android'){
 const java='android/app/src/main/java/'+spec.appId.replaceAll('.','/')+'/'
 if(!fs.existsSync(java))throw Error('Application ID changed. Generate the native project in a clean checkout.')
 fs.writeFileSync(java+'StudioPrint.java',read('native/android/StudioPrint.java').replace('APP_PACKAGE',spec.appId))
 change(java+'MainActivity.java',s=>s.includes('StudioPrint.class')?s:s.replace(/extends BridgeActivity\s*\{/, 'extends BridgeActivity { @Override public void onCreate(android.os.Bundle state) {registerPlugin(StudioPrint.class);super.onCreate(state);}'))
 change('android/app/build.gradle',s=>s.replace(/versionCode \d+/,'versionCode '+code).replace(/versionName ["'][^"']+["']/,'versionName "'+spec.version+'"')+(s.includes('studio-signing.gradle')?'':"\napply from: 'studio-signing.gradle'\n"))
 fs.copyFileSync('native/android/signing.gradle','android/app/studio-signing.gradle')
 const res='android/app/src/main/res/'
 for(const [d,size] of Object.entries({mdpi:48,hdpi:72,xhdpi:96,xxhdpi:144,xxxhdpi:192})){
  for(const name of ['ic_launcher','ic_launcher_round','ic_launcher_foreground']){
    const dir=res+'mipmap-'+d
    fs.mkdirSync(dir,{recursive:true})
    fs.writeFileSync(dir+'/'+name+'.png',name.endsWith('foreground')?png(size*2.25,false,0.68):png(size))
  }
 }
}else{
 const app='ios/App/App/'
 const delegate=app+'AppDelegate.swift'
 change(delegate,s=>s.includes('class StudioController')?s:s+'\n'+read('native/ios/StudioController.swift'))
 change(app+'Base.lproj/Main.storyboard',s=>s.replace('customClass="CAPBridgeViewController" customModule="Capacitor"','customClass="StudioController" customModule="App" customModuleProvider="target"'))
 if(!read(app+'Base.lproj/Main.storyboard').includes('StudioController'))throw Error('Review Main.storyboard bridge class before shipping')
 change('ios/App/App.xcodeproj/project.pbxproj',s=>s.replace(/MARKETING_VERSION = [^;]+;/g,'MARKETING_VERSION = '+display+';').replace(/CURRENT_PROJECT_VERSION = [^;]+;/g,'CURRENT_PROJECT_VERSION = '+code+';'))
 const icon=app+'Assets.xcassets/AppIcon.appiconset/'
 for(const item of JSON.parse(read(icon+'Contents.json')).images)if(item.filename)fs.writeFileSync(icon+item.filename,png(Math.round(parseFloat(item.size)*parseFloat(item.scale||'1')) ,true))
}
cap('sync')

