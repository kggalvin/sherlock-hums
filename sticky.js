import {stringCamera} from './string-camera.js?v=6cd0b41cb32c'
import {fingers,inks,nearest,flip,tension,clamp,Instrument} from './strings.mjs'
import {Duet} from './duet.js?v=6cd0b41cb32c'

const $=id=>document.getElementById(id)
const stage=$('stage'),dialog=$('dialog'),sound=new Instrument()
const wire=$('wires').getContext('2d')
const base=[[.52,.155],[.803,.324],[.885,.494],[.818,.661],[.66,.812]]
const bases=[[.26,.36],[.45,.415],[.49,.53],[.46,.635],[.385,.708]]
const originalHint=$('hint').textContent
const video=side=>$(side).querySelector('video')
const canvas=side=>$(side).querySelector('canvas')
const label=(side,s)=>$(side).querySelector('span').textContent=s
const paper=(side,hand)=>{
 const c=canvas(side),g=c.getContext('2d')
 const key=JSON.stringify(hand)
 if(c.dataset.hand===key)return
 c.dataset.hand=key
 g.setTransform(640,0,0,640,0,0)
 g.clearRect(0,0,1,1)
 if(!hand)return
 const end=side==='left'?hand:flip(hand)
 if(side==='right')g.setTransform(-640,0,0,640,640,0)
 const delta=u=>end.reduce((d,p,i)=>d+(p[u]-base[i][u])*.17,0)
 const x=delta(0),y=delta(1)
 g.lineCap=g.lineJoin='round'
 function bones(i){
   const a=bases[i],b=end[i]
   const ax=a[0]+x,ay=a[1]+y
   g.beginPath();g.moveTo(ax,ay)
   g.quadraticCurveTo((ax+b[0])*.5,(ay+b[1])*.5-.017,...b)
 }
 const palm=new Path2D('M-.5 .43L.065 .43Q.133 .38 .26 .357L.46 .389Q.535 .519 .471 .669L.38 .728Q.246 .76 .078 .665L-.5 .69Z')
 for(const outline of [true,false]){
   g.strokeStyle=g.fillStyle=outline?'#161817':'#f9f8f1'
   g.save();g.translate(x,y);g.fill(palm);g.lineWidth=outline ? .035:.022;g.stroke(palm);g.restore()
   end.forEach((point,i)=>{bones(i);g.lineWidth=(i===0 ? .108:i===4 ? .07:.086)+(outline ? .01:0);g.stroke()})
 }
 g.strokeStyle='#73736e';g.lineWidth=.0026
 end.forEach(([bx,by],i)=>{
   const [ax,ay]=[bases[i][0]+x,bases[i][1]+y]
   for(const f of [.44,.71]){
     const mx=ax+(bx-ax)*f,my=ay+(by-ay)*f
     g.beginPath();g.arc(mx,my,.018,0,2*Math.PI);g.stroke()
   }
   bones(i);g.stroke()
 })
 g.save();g.translate(x,y)
 for(let i=0;i<11;i++){
   g.beginPath();g.moveTo(-.5,.452+.018*i);g.quadraticCurveTo(.12,.47+i*.017,.36,.405+.028*i);g.stroke()
 }
 g.restore()
}
let duet,side='left',remote='right',liveCam=false,local=base,other=null,otherAt=0,drawing=true
let lastSend=0,lastSeen=0,drag,enableMirror=false,muted=false
const strings=fingers.map(()=>({level:0,last:0}))
function status(message){$('status').textContent=message}
function pressed(id,on,word){
 $(id).setAttribute('aria-pressed',String(on))
 $(id).textContent=word+(on?' on':' off')
}
async function audible(force=false){
 if(!force&&muted)return
 if(!force&&sound.enabled&&sound.ctx?.state==='running')return
 try{await sound.enable();pressed('sound',true,'Sound')}
 catch{status('Tap Sound to enable audio.')}
}
function pluck(i,share=true){
 strings[i].level=1
 if(share)duet.send({pluck:i})
}
function stopTracking(){
 liveCam=false;lastSeen=0;local=side==='left'?base:flip(base);drag=null
}
function stream(id,stream){
 const v=video(id)
 if(v.srcObject!==stream)v.srcObject=stream
 v.muted=id===side
 v.hidden=!stream?.getVideoTracks().length
 if(stream)v.play().catch(()=>{})
 if(id!==side)return
 if(!stream?.getVideoTracks().length){
   stopTracking()
   $('hint').textContent=originalHint
 }else if(!liveCam){
   local=null;liveCam=true
   $('hint').textContent='Finding your hand… Keep your palm in the square.'
 }
}
function track(hands){
 const candidate=nearest(hands,local)
 if(!candidate)return
 if(!local)$('hint').textContent='Bend a finger or pull the strings apart. Keys 1–5 pluck individual notes.'
 lastSeen=performance.now();local=candidate
}
$('mask').onchange=()=>duet.mesh.camera?.feed.setMode($('mask').value)
function setup(){
 duet=new Duet({
   maskCamera:source=>stringCamera(source,$('mask').value,track,(message,mode)=>{
     if(mode)$('mask').value=mode
     status(message)
   }),
   media(m){
     pressed('mic',m.mic,'Mic');pressed('camera',m.cam,'Camera')
     $('mic').disabled=$('camera').disabled=m.busy
     if(m.error)status(m.error)
   },
   stream,mediaStatus(s){if(s==='failed')status('Restoring video…');if(s==='connected')status('Duet · '+duet.room)},
   waiting(room,host){
     if(!host)local=flip(base)
     side=host?'left':'right';remote=host?'right':'left'
     label(side,'You');label(remote,'Mirror')
     $('join').hidden=$('host').hidden=true;$('leave').hidden=false
     status(host?'Opening room…':'Joining '+room+'…')
   },
   ready(room){
     $('copy').hidden=false;$('copy').textContent=room+' · Copy link'
     status('Waiting for a partner')
   },
   pending(){status('Waiting for the host to admit you')},
   ask(yes,no){
     $('joinForm').hidden=true;$('request').hidden=false
     $('accept').onclick=()=>{dialog.close();yes();audible()}
     cancel=no;dialog.showModal()
   },
   live(){
     $('copy').hidden=true
     label(remote,'Partner')
     status('Duet · '+duet.room);other=null;otherAt=0
   },
   fingers(data,virtual){otherAt=performance.now();other=data;drawing=virtual},
   note:i=>pluck(i,false),
   end(reason){
     stopTracking();local=base;dialog.close()
     sound.mute();pressed('sound',false,'Sound')
     for(const id of ['left','right']){video(id).srcObject=null;video(id).hidden=true}
     side='left';remote='right';other=null;drawing=true;enableMirror=false
     label(side,'You');label(remote,'Mirror')
     $('copy').hidden=$('leave').hidden=true
     $('join').hidden=$('host').hidden=false
     status(reason||'Solo · Mirror partner')
     if(!leaving)setup()
     history.replaceState(null,'',location.pathname)
   }
 })
}
setup()
function openRoom(code){
 if(duet.closed)setup()
 if(liveCam||duet.mesh.tracks.audio||duet.mesh.waiting.size){
   // Keep the solo preview on the host side. Nobody sees it before admission.
   if(code)duet.end()
 }
 duet.open(code)
}
let cancel=()=>{}
function askJoin(value=''){
 cancel=()=>{}
 $('joinForm').hidden=false;$('request').hidden=true
 $('code').value=value;dialog.showModal();$('code').focus()
}
$('host').onclick=()=>openRoom('')
$('join').onclick=()=>askJoin()
$('joinForm').onsubmit=e=>{
 e.preventDefault()
 const code=$('code').value.toUpperCase()
 dialog.close();openRoom(code);audible()
}
$('cancel').onclick=()=>{dialog.close();cancel()}
dialog.oncancel=()=>cancel()
$('copy').onclick=async()=>{
 const url=new URL('#'+duet.room,location.href).href
 try{await navigator.clipboard.writeText(url);status('Copied · Waiting for a partner')}
 catch{status('Share code '+duet.room)}
}
$('leave').onclick=()=>duet.end()
$('sound').onclick=()=>{
 muted=!!sound.enabled
 if(muted){sound.mute();pressed('sound',false,'Sound')}else audible(true)
}
$('mic').onclick=()=>duet.mesh.toggleMic()
$('camera').onclick=()=>{if(!liveCam)audible();duet.mesh.toggleCam()}
for(const [i,name] of fingers.entries()){
 const button=document.createElement('button')
 button.style.setProperty('--note',inks[i]);button.textContent=name
 button.title='Pluck '+name+' · '+(i+1)
 button.onclick=()=>{audible();pluck(i)}
 document.querySelector('.notes').append(button)
}
window.addEventListener('keydown',e=>{
 if(!dialog.open&&!e.repeat&&/^[1-5]$/.test(e.key)){audible();pluck(+e.key-1)}
})
function point(e){
 const box=$(side).getBoundingClientRect()
 return [(e.clientX-box.x)/box.width,(e.clientY-box.y)/box.height]
}
stage.onpointerdown=e=>{
 if(!e.isPrimary||e.button!==0)return
 audible();enableMirror=true
 if(liveCam)return
 const [x,y]=point(e)
 const distances=local.map(([a,b])=>Math.hypot(x-a,y-b))
 const index=distances.findIndex(d=>d===Math.min(...distances)&&d<.11)
 drag={x,y,hand:local,i:index}
 stage.setPointerCapture(e.pointerId)
 if(index>=0)pluck(index)
}
stage.onpointermove=e=>{
 if(!e.isPrimary||!drag||liveCam)return
 const [x,y]=point(e)
 local=drag.hand.map(([a,b],i)=>drag.i<0||i===drag.i?
  [clamp(a+x-drag.x,.035,.965),clamp(b+y-drag.y,.035,.965)]:[a,b])
}
stage.onlostpointercapture=stage.onpointercancel=()=>{drag=null}
function mirror(now){
 const h=local?(side==="left"?local:flip(local)):base
 return flip(h.map(([x,y],i)=>{
   const t=now*.0015+i*.87
   return [clamp(x*.44+base[i][0]*.56+(enableMirror ? .04*Math.sin(t):0)),
     clamp(y*.46+base[i][1]*.54+(enableMirror ? .055*Math.cos(t*1.35):0))]
 }))
}
let previous=0
function draw(now){
 const dt=clamp((now-previous)/1000,.001,.12);previous=now
 if(liveCam&&local&&now-lastSeen>280){
   local=null;$('hint').textContent='Show a hand to reconnect the strings.'
 }
 if(duet.paired&&now-lastSend>40){
   duet.send({tips:local,drawing:!liveCam});lastSend=now
 }
 const partner=duet.paired?(now-otherAt<650?other:null):side==='left'?mirror(now):flip(mirror(now))
 paper(side,liveCam?null:local)
 paper(remote,!duet.paired||drawing?partner:null)
 const left=side==='left'?local:partner,right=side==='right'?local:partner
 const width=stage.clientWidth,unit=width/2.2
 const dpr=Math.min(2,window.devicePixelRatio||1)
 const w=Math.round(width*dpr)
 if(wire.canvas.width!==w){wire.canvas.width=w;wire.canvas.height=Math.round(unit*dpr)}
 wire.setTransform(dpr,0,0,dpr,0,0);wire.clearRect(0,0,width,unit)
 const both=left&&right
 if(stage.dataset.strings!==String(both?5:0))stage.dataset.strings=both?5:0
 for(const [i,v] of strings.entries()){
   const a=left?.[i],b=right?.[i],info=both?tension(a,b,i):null
   const color=inks[i]
   if(info){
     const motion=v.a?Math.hypot(a[0]-v.a[0],a[1]-v.a[1],b[0]-v.b[0],b[1]-v.b[1]):0
     if(motion>.026&&now-v.last>110){
       v.level=Math.max(v.level,clamp(motion*9));v.last=now
     }
     const x=a[0]*unit,y=a[1]*unit,X=(1.2+b[0])*unit,Y=b[1]*unit
     const wobble=Math.sin(now*.052+i)*v.level*unit*.047
     const sag=unit*.055/(.62+info.length)
     wire.beginPath();wire.moveTo(x,y)
     wire.bezierCurveTo(x+(X-x)*.33,y+sag+wobble,X-(X-x)*.33,Y+sag-wobble,X,Y)
     wire.strokeStyle='#ffffffa0';wire.lineWidth=4+v.level*2;wire.stroke()
     wire.strokeStyle=color;wire.lineWidth=1.8+v.level*2;wire.stroke()
   }
   for(const [end,offset] of [[a,0],[b,1.2]])if(end){
     wire.beginPath();wire.arc((offset+end[0])*unit,end[1]*unit,Math.max(3,unit*.012)+v.level*3,0,2*Math.PI)
     wire.fillStyle=color;wire.fill();wire.strokeStyle='#fff';wire.lineWidth=1.2;wire.stroke()
   }
   v.a=both?a:null;v.b=both?b:null
   sound.play(i,info,v.level,$('voice').value)
   v.level*=Math.exp(-dt*6.2)
 }
 requestAnimationFrame(draw)
}
let leaving=false
window.addEventListener('pagehide',()=>{leaving=true;duet.end();sound.close()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
document.addEventListener('visibilitychange',()=>{if(document.hidden&&sound.enabled){sound.mute();pressed('sound',false,'Sound')}})
if(/^#[A-Z]{3}$/i.test(location.hash))askJoin(location.hash.slice(1))
requestAnimationFrame(draw)
