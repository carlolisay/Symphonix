import {crc32,deflateSync} from 'node:zlib'
import {writeFileSync} from 'node:fs'
const word=x=>{const b=Buffer.alloc(4);b.writeUInt32BE(x);return b}
const chunk=(key,bytes)=>{const block=Buffer.concat([Buffer.from(key),bytes]);return Buffer.concat([word(bytes.length),block,word(crc32(block))])}
export function png(w,rgb=false){
 const buf=Buffer.alloc((w*4+1)*w)
 for(let y=0;y<w;y++)for(let x=0;x<w;x++){
   const u=x/w*64,v=y/w*64,h=21-(u-21)*.2
   const head=Math.hypot((u-17)*.87,v-45)<6||Math.hypot((u-42)*.87,v-40)<6
   const beam=u>=19&&u<=48&&v>=h-3&&v<h+4
   const stems=(u>=19&&u<=23&&v>=h&&v<=45)||(u>=44&&u<=48&&v>=h&&v<=40)
   buf.set(head?[255,191,122,255]:beam||stems?[255,123,42,255]:[17,23,36,255],(4*w+1)*y+1+4*x)
 }
 let raw=buf
 if(rgb){raw=Buffer.alloc((w*3+1)*w);for(let j=0;j<w;j++)for(let i=0;i<w;i++){const k=j*(w*4+1)+i*4+1;raw.set(buf.subarray(k,k+3),j*(w*3+1)+i*3+1)}}
 return Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',Buffer.concat([word(w),word(w),Buffer.from([8,rgb?2:6,0,0,0])])),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))])
}
export function ico(){
 const img=png(256),h=Buffer.from('00000100010000000000010020000000000016000000','hex')
 h.writeUInt32LE(img.length,14);return Buffer.concat([h,img])
}
