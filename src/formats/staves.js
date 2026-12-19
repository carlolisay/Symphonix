// Binary staff projection, barline search and notehead candidates, in staff-space units.
function readStaves(ctx){
 const {width:w,height:h}=ctx.canvas,px=ctx.getImageData(0,0,w,h).data;
 const ink=new Uint8Array(w*h),rows=new Int32Array(h);
 for(let i=0;i<ink.length;i++)if(px[i*4+3]>120&&px[i*4]<176){ink[i]=1;rows[Math.floor(i/w)]++}
 const lines=[];
 for(let y=0;y<h;y++)if(rows[y]>w*.27){
  let a=y;while(y<h&&rows[y]>w*.27)y++;lines.push((a+y-1)/2)
 }
 const staffs=[];
 for(let i=0;i+4<lines.length;i++){
  const y=lines[i],s=(lines[i+4]-y)/4;
  if(s<4||s>w/22||[1,2,3].some(j=>Math.abs(lines[i+j]-y-s*j)>s*.21))continue;
  let left=w,right=0;
  for(let x=0;x<w;x++){
   let hits=0;for(let j=0;j<5;j++){const k=Math.round(lines[i+j])*w+x;if(ink[k]||ink[k-w]||ink[k+w])hits++}
   if(hits>=4){left=Math.min(left,x);right=x}
  }
  if(right-left<w*.25)continue;
  const bars=[],heads=[];
  for(let x=left;x<=right;x++){
   let hits=0;for(let t=0;t<4*s;t++)hits+=ink[(Math.round(y)+t)*w+x];
   if(hits>=3.85*s&&x>left+4*s&&x<right-s&&(!bars.length||x-bars.at(-1)>3*s))bars.push(x)
  }
  const score=(x,cy)=>{
   let inside=0,margin=0,mid=0,outer=0;
   for(const v of [-.30,-.17,.17,.30]){
    let k=Math.round(cy+v*s)*w+x;
    for(const u of [-.4,-.28,.28,.4])inside+=ink[k+Math.round((u-v*.32)*s)]||0;
    for(const u of [-.96,-.82,.82,.96])margin+=ink[k+Math.round(u*s)]||0;
    for(const u of [-.1,.1])mid+=ink[k+Math.round(u*s)]||0;
   }
   for(const v of [-.76,-.64,.64,.76])for(const u of [-.22,0,.22])outer+=ink[Math.round(cy+v*s)*w+x+Math.round(u*s)]||0;
   if(inside<9||margin>7||outer>5)return 0;
   return inside+mid*.38-margin*.82-outer*.9
  }
  const candidates=[];
  for(let j=-4;j<=12;j++){
   const cy=y+j*s/2;
   for(let x=Math.ceil(left+3.8*s);x<right-.55*s;x++){
    const q=score(x,cy);
    if(q>=11.6)candidates.push({x,y:cy,j,q})
   }
  }
  for(const p of candidates.sort((a,b)=>b.q-a.q)){
   if(heads.some(n=>Math.abs(n.x-p.x)<s*.85&&Math.abs(p.j-n.j)<2))continue;
   let hollow=0;
   for(const v of [-.19,.19])for(const u of [-.15,0,.15])if(!ink[Math.round(p.y+v*s)*w+p.x+Math.round(u*s)])hollow++;
   heads.push({...p,d:hollow>=4?16:8})
  }
  staffs.push({y,s,left,right,bars,heads});i+=4
 }
 return staffs
}
