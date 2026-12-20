import {parts,role,loop} from './repertoire.mjs'
const paper='#f4f1e7',ink='#191914',red='#da381a',blue='#123ca0',grey='#bbb7a9',tau=Math.PI*2
const colors=[red,blue,'#146741','#822e52','#695200']
export function plate(canvas,s,inputs,videos=[],player=0,small=false){
 const g=canvas.getContext('2d'),d=s.t-s.a,i=role(s),v=inputs[i],n=inputs.length
 g.setTransform(canvas.width/1000,0,0,canvas.height/600,0,0)
 g.fillStyle=paper;g.fillRect(0,0,1000,600)
 g.lineJoin='round'
 function dot(x,y,r,f=ink,o=null,w=1,h=r){
   g.beginPath();g.ellipse(x,y,r,h,0,0,tau)
   if(f){g.fillStyle=f;g.fill()}
   if(o){g.strokeStyle=o;g.lineWidth=w;g.stroke()}
 }
 function line(points,c=ink,w=1,fill){
   g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y))
   if(fill){g.fillStyle=fill;g.fill()}
   g.lineWidth=w;g.strokeStyle=c;g.stroke()
 }
 function path(p,f=paper,c=ink,w=2){
   const q=new Path2D(p)
   if(f){g.fillStyle=f;g.fill(q)}
   g.lineWidth=w;g.strokeStyle=c;g.stroke(q)
 }
 function text(t,x,y,size=22,c=ink,align='center'){
   if(small)return
   g.font=size+'px Mono,monospace';g.textAlign=align;g.fillStyle=c;g.fillText(t,x,y)
 }
 function rays(x,y,a,b,num,c=ink,offset=0){
   for(let j=0;j<num;j++){
     const u=tau*j/num
     line([[x+a*Math.cos(u),y+a*Math.sin(u)],[x+b*Math.cos(u+offset),y+b*Math.sin(u+offset)]],c,j%4?1.3:2.4)
   }
 }
 function ring(x,y,r,c=ink){
   for(let j=0;j<9;j++)dot(x,y,r+j*5,null,c,1.55)
 }
 function cross(x,y,r,c=red){
   dot(x,y,r,null,c,3);line([[x-r-20,y],[x+r+20,y]],c,2);line([[x,y-r-20],[x,y+r+20]],c,2)
 }
 function print(x,y,w,h,draw){
   g.save();g.translate(x,y);g.scale(w/200,h/100);draw();g.restore()
 }
 function eye(closed,color=blue){
   if(!closed){
     path('M-100 0 Q-5 -88 99 0Q7 83 -100 0Z',paper,ink,3)
     dot(0,0,38,color,ink,2)
     rays(0,0,12,37,64,paper,.025);dot(0,0,19);dot(-9,-7,6,paper)
   }
   for(let j=0;j<10;j++){
     path(`M-99 ${j*.7}Q-2 ${-90-j*3} 99 ${j}`,null,ink,1)
     path(`M-99 0Q-7 ${(closed?24:80)+j*3} ${96-j*2} ${j*2}`,null,ink,j?1:4)
   }
   for(let j=0;j<34;j++){
     const x=-98+j*5.9,y=(1-x*x/10000)*(closed?12:-44)
     line([[x,y],[x+x*.12,y-10-8*Math.sin(j*.7)]],ink,1.2)
   }
 }
 function lips(open){
   path('M-100 0Q-31 -53 0 -36Q33 -56 100 0Q0 103 -100 0Z',red)
   for(let a=-85;a<=85;a+=5)line([[a*.87,-36+a*a*.0034],[a,0],[a*.91,47-a*a*.0047]],ink,1)
   path(open?'M-86 0Q0 -55 86 0Q0 74 -86 0Z':'M-86 0Q0 -4 86 0Q0 7 -86 0Z',ink)
   if(open)for(let j=-4;j<4;j++){
     const x=j*14
     path(`M${x} ${-24+x*x/210}h13v13q-6 4 -13 0Z`,paper,ink,1)
   }
 }
 function organ(part,v,j){
   if(part===0){
     for(let k=0;k<60;k++)path(`M${-90+k*3} 20q-12 -${v.brow?65:31} 32 -${36+10*Math.sin(k/10)}`,null,ink,1.8)
   }else if(part<3)eye(v.blink,colors[(j+part)%5])
   else if(part===3){
     path('M-16 -43Q-14 -13 -63 18Q-70 34 -31 33L3 41 56 33Q80 21 35 10L23 -30',paper)
     for(let k=0;k<20;k++)path(`M${k*2-15} -32q-8 34 -${34-k} 62`,null,ink,1)
     for(let x of [-34,35])dot(x,29,15,ink,null,1,4)
   }else lips(v.jaw)
 }
 // Pixel sources and landmarks both refer to the centre square, mirrored.
 function image(j,x,y,w,h,centre=[.5,.5],size=1,alpha=1){
   const video=videos[j]
   if(!video||video.readyState<2||!video.srcObject?.getVideoTracks().length)return false
   const W=video.videoWidth,H=video.videoHeight,m=Math.min(W,H)
   g.save();g.beginPath();g.rect(x-w/2,y-h/2,w,h);g.clip()
   g.globalAlpha=alpha;g.filter='grayscale(1) contrast(1.26)'
   g.translate(x,y);g.scale(-1,1)
   const sw=Math.max(.04,size)*m,sh=sw*h/w
   g.drawImage(video,(W-m)/2+(1-centre[0])*m-sw/2,(H-m)/2+centre[1]*m-sh/2,sw,sh,-w/2,-h/2,w,h)
   g.restore();return true
 }
 function cut(part,j,x,y,w,h){
   const q=inputs[j],face=q.face
   g.save()
   g.beginPath();g.ellipse(x,y,w/2,h/2,0,0,tau);g.clip()
   dot(x,y,w/2,paper,null,1,h/2)
   const use=face&&image(j,x,y,w,h,face[part],face[6]*[.93,.42,.42,.47,.68][part])
   if(!use)print(x,y,w*.86,h*.7,()=>organ(part,q,j))
   g.restore();dot(x,y,w/2,null,ink,2,h/2)
 }
 const pos=p=>[p[0]*1000,p[1]*600]
 function hand(q,j){
   if(q.seen||small){const [x,y]=pos(q.p);dot(x,y,15,colors[j],paper,3);text(j+1,x,y+6,17,paper)}
 }
 switch(s.game){
 case 0:{
   rays(500,300,232,630,184,ink,.35)
   for(let j=0;j<13;j++)dot(500,300,261-j*6,paper,ink,1,296-j*7)
   const features=[[497,109,232,95],[374,224,223,133],[626,224,223,133],[498,329,146,136],[500,460,274,136]]
   features.forEach(([x,y,w,h],k)=>{
     const j=(k+s.offset)%n,dir=k===2||k===3?1:-1
     cut(k,j,x,y,w,h)
     if(k===s.k)dot(x,y,w/2+4,null,red,8,h/2+4)
     const end=dir<0?116:884
     line([[x+dir*w*.5,y],[end,y]],red,3)
     if(!small){
       g.fillStyle=paper;g.fillRect(end-84,y-41,168,81)
       text(parts[k],end,y-7,24);text('No. '+(j+1),end,y+23,22,colors[j])
     }
   });break
 }
 case 1:{
   for(let j=0;j<2;j++){
     const x=250+500*j
     const voices=inputs.map((_,a)=>a).filter(a=>a%2===j)
     const voice=voices[Math.floor(s.turn/2)%voices.length]??-1
     const open=voice===-1?s.turn%2===1:inputs[voice].jaw
     for(let k=0;k<24;k++)dot(x,300,235-k*6,null,j?blue:ink,1.8,260-k*8)
     if(voice===-1)print(x,300,356,222,()=>lips(open))
     else cut(4,voice,x,300,390,230)
     text(voice<0?'Mirror':'No. '+(voice+1),x,33,23)
     text((j+s.turn)%2?'REST':'SING',x,580,24)
   }break
 }
 case 2:{
   const witness=(i+1)%n
   rays(500,192,157,430,122,ink)
   if(n>1)cut(1,witness,500,192,531,252)
   else print(500,192,492,271,()=>eye(s.blind))
   line([[105,464],[895,464]],ink,3);ring(895,464,35)
   const x=105+s.fill*790
   dot(x,464,49,red,ink,2);dot(x-11,446,10,paper);break
 }
 case 3:{
   for(let a=0;a<15;a++)dot(500,300,a*35,null,grey,1.5,a*21)
   const show=s.stamps.length<3||d<1.15
   s.stamps.forEach((p,j)=>{
     if(!show&&j>=s.step)return
     const [x,y]=pos(p)
     ring(x,y,30);dot(x,y,30,red);text(j+1,x,y+10,30,paper)
   })
   hand(v,i);break
 }
 case 4:{
   const shape=v.pose||[[.5,.16],[.22,.54],[.75,.64],[.32,.44],[.68,.39],[.41,.76],[.58,.73],[.28,.95],[.67,.95]]
   if(!v.manual&&v.seen)image(i,500,300,600,600,[.5,.5],1,.39)
   const nodes=shape.map((p,j)=>v.manual&&s.joint===j?v.p:p)
   for(let j=1;j<9;j++){
     const other=nodes[[0,3,4,0,0,0,0,5,6][j]],p=nodes[j]
     if(p&&other){line([pos(p),pos(other)],ink,10);line([pos(p),pos(other)],paper,5)}
   }
   nodes.forEach((p,j)=>{if(p)dot(...pos(p),j===0?39:16,j===s.joint?red:paper,ink,3)})
   cross(...pos(s.target),75);break
 }
 case 5:{
   const x=880*Math.min(d/2.75,1)+60,y=s.target[1]*600
   for(let j=0;j<28;j++)dot(500,300,40+j*6.2,null,ink,2,36+j*10)
   const left=s.turn%2
   if(d<1.13||d>1.68)dot(left?1000-x:x,y,33,red,ink,2)
   line([[left?60:940,v.p[1]*600-84],[left?60:940,v.p[1]*600+84]],blue,21)
   text('IN',left?914:86,57);text('OUT',left?86:914,57);break
 }
 case 6:{
   for(let j=0;j<2;j++){
     const x=j?663:337
     for(let k=0;k<56;k++)dot(x,302,34+9*k,null,j?blue:ink,2)
     dot(x,302,98,s.result?.[j]?paper:ink,red,5)
     if(!s.result)print(x,300,147,92,()=>eye(s.ready.includes(j)))
   }break
 }
 case 7:{
   const x=160+Math.min(1,d/3)*800
   for(let j=0;j<5;j++){
     const px=160+j*160
     rays(px,300,31,75,55,j===4?red:ink)
     dot(px,300,32,j===4?red:ink)
   }
   if(d<1.89)line([[x,62],[x,534]],blue,6)
   else line([[800,78],[800,522]],red,4)
   text('1      2      3      4      ?',480,490,38);break
 }
 case 8:{
   if(d>=3&&d<3.6){g.fillStyle=grey;g.fillRect(0,0,1000,600);break}
   for(let j=0;j<5;j++){
     const x=103+198*j,k=s.marks[j]??j%4
     dot(x,306,93,paper,ink,2,166)
     cut(1+j%2,j%n,x,280,172,103)
     cut(4,j%n,x,386,119,71)
     const r=42
     rays(x,141,20,r+9,21,ink)
     dot(x,141,r,paper,ink,2)
     for(let l=0;l<=k;l++)dot(x+(l-k/2)*18,141,7,red)
     text(j+1,x,534,36)
   }break
 }
 case 9:{
   for(let j=0;j<60;j++)dot(...pos(loop(j/60*tau)),5,grey)
   if(s.trail.length)for(let k=-3;k<4;k++)line(s.trail.map(([x,y])=>[1000*x+k*5,600*y+k*3]),k?ink:red,k?1.8:4)
   cross(...pos(s.target),45)
   inputs.forEach(hand);break
 }
 case 10:{
   g.save();g.globalCompositeOperation='multiply'
   inputs.forEach((q,j)=>{
     const [x,y]=pos(q.p)
     if(!image(j,x,y,825,825,q.p,1,.47)){
       g.save();g.translate(x,y);g.rotate((j-1)*.12)
       for(let k=0;k<24;k++)dot(0,0,100+k*4,null,colors[j],2,130+k*5)
       print(-64,-55,112,57,()=>eye(false));print(64,-55,112,57,()=>eye(false))
       print(0,64,146,80,()=>lips(q.jaw));g.restore()
     }
   })
   g.restore();cross(...pos(s.target),88)
   inputs.forEach(hand);break
 }
 case 11:{
   for(let j=0;j<Math.max(n,2);j++){
     const w=1000/Math.max(n,2),x=w*(j+.5)
     g.save();g.beginPath();g.rect(x-w*.46,37,w*.92,526);g.clip()
     if(!image(j,x,300,w*.92,526,w<370?[.5,.5]:[.5,.48],Math.min(1,w/560))){
       for(let k=0;k<40;k++)line([[x-w*.5,0],[x+w*.5,k*30]],ink,1.6)
       dot(x,300,w*.41,paper,ink,2,214)
       print(x,267,w*.69,138,()=>eye(false))
       print(x,387,w*.47,90,()=>lips(j%2))
     }
     g.restore()
   }break
 }
 }
 if(!small&&s.fill>0){g.fillStyle=red;g.fillRect(0,586,1000*s.fill,14)}
}
