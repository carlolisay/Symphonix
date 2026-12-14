import {crc32,deflateSync} from 'node:zlib'
const word=x=>{const b=Buffer.alloc(4);b.writeUInt32BE(x);return b}
const chunk=(key,bytes)=>{const block=Buffer.concat([Buffer.from(key),bytes]);return Buffer.concat([word(bytes.length),block,word(crc32(block))])}

// The ribbon and note share one closed outline on a 416-unit square.
// Each row contains two cubic control points and the next endpoint.
const start=[309,136]
const curves=[
 [334,106,331,53,273,45],
 [212,35,111,71,99,136],
 [90,183,131,204,210,226],
 [210,248,210,270,210,292],
 [169,271,110,306,110,343],
 [110,390,225,381,227,318],
 [227,289,227,260,227,231],
 [317,263,325,300,227,345],
 [287,330,349,292,338,234],
 [328,181,246,177,166,138],
 [138,124,145,115,171,105],
 [222,83,309,82,309,136]
]
const path='M'+start+' C'+curves.join(' ')+' Z'
export const logo='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 416 416"><rect width="416" height="416" rx="96" fill="#020d36"/><path fill="#48f9a0" d="'+path+'"/></svg>'
export const logoURL='data:image/svg+xml,'+encodeURIComponent(logo)

// Scan-convert the same curves for native launchers without external packages.
export function png(w,rgb=false,scale=1){
 const buf=Buffer.alloc((w*4+1)*w)
 const samples=w<256?8:4
 const size=w*samples
 const rows=Array.from({length:size},()=>[])
 const map=n=>((n/416-.5)*scale+.5)*size
 let [x,y]=start.map(map)
 for(const curve of curves){
   const [a,b,c,d,e,f]=curve.map(map)
   const x0=x,y0=y
   for(let i=1;i<=96;i++){
     const t=i/96,s=1-t
     const at=(p,q,r,u)=>s*s*s*p+3*s*s*t*q+3*s*t*t*r+t*t*t*u
     const nx=at(x0,a,c,e),ny=at(y0,b,d,f)
     for(let j=Math.ceil(Math.min(y,ny)-.5);j<Math.max(y,ny)-.5;j++){
       rows[j].push(x+(j+.5-y)*(nx-x)/(ny-y))
     }
     x=nx;y=ny
   }
 }
 const count=new Uint16Array(w*w)
 rows.forEach((xs,j)=>{
   xs.sort((a,b)=>a-b)
   for(let i=0;i<xs.length;i+=2){
     for(let k=Math.ceil(xs[i]-.5);k<xs[i+1]-.5;k++)
       count[Math.floor(j/samples)*w+Math.floor(k/samples)]++
   }
 })
 for(let i=0;i<count.length;i++){
   const p=count[i]/(samples*samples)
   const k=4*i+Math.floor(i/w)+1
   buf[k]=Math.round(2+70*p)
   buf[k+1]=Math.round(13+236*p)
   buf[k+2]=Math.round(54+106*p)
   buf[k+3]=255
 }
 let raw=buf
 if(rgb){raw=Buffer.alloc((w*3+1)*w);for(let j=0;j<w;j++)for(let i=0;i<w;i++){const k=j*(w*4+1)+i*4+1;raw.set(buf.subarray(k,k+3),j*(w*3+1)+i*3+1)}}
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([word(w),word(w),Buffer.from([8,rgb?2:6,0,0,0])])),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
export function ico(){
 const img=png(256),h=Buffer.from('00000100010000000000010020000000000016000000','hex')
 h.writeUInt32LE(img.length,14);return Buffer.concat([h,img])
}

