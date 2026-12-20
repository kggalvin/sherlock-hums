import {stylePlate} from './identities.js?v=307e5605548a'
import {acts,countIn,parts,book,role,verbs,words,clamp,fresh,visible,tick,action,instruction} from './repertoire.mjs?v=307e5605548a'
import {plate,clearCuts} from './plates.js?v=307e5605548a'
import {Tracker,safe} from './tracking.js'
import {Room} from './room.js'
import {mount,validCard} from './improv.js?v=7ff94a6'
const $=id=>document.getElementById(id)
const devices=$('devices'),panel=devices.parentElement
const face=$('print'),initial=()=>({p:[.5,.5],seen:false,manual:false,jaw:false})
const media=new Map(),signals=new Map(),held=new Set()
let state=null,room,tracker,live,pad=initial(),manualUntil=0,trackValue,course,revision=-1
let last=0,transmitted=0,audio,beat=-1,event=-1,sung=-1,painted=-1
const me=()=>room.ids.indexOf(room.id)
const inputs=()=>room.ids.map(id=>signals.get(id)||initial())
const videos=()=>room.ids.map(id=>media.get(id)?.video)
const tell=t=>$('signal').textContent=t
const active=(id,v)=>$(id).setAttribute('aria-pressed',v)
const set=(el,msg)=>{if(el.textContent!==msg)el.textContent=msg}
function tone(note,length=.12){
 if(!audio||audio.state!=='running'||$('sound').getAttribute('aria-pressed')!=='true')return
 const o=audio.createOscillator(),f=audio.createGain(),t=audio.currentTime
 o.type='sine';o.frequency.value=146.83*2**(note/12)
 f.gain.setValueAtTime(0,t);f.gain.linearRampToValueAtTime(.094,t+.018);f.gain.exponentialRampToValueAtTime(.0001,t+length)
 o.connect(f).connect(audio.destination);o.start();o.stop(t+length+.02)
}
$('sound').onclick=async()=>{
 if(!window.AudioContext)return tell('Tones unavailable.')
 audio??=new AudioContext()
 await audio.resume()
 active('sound',$('sound').getAttribute('aria-pressed')!=='true')
 tone(12)
}
for(const [j,q] of book.entries()){
 const link=document.createElement('a')
 link.href='#'+q.id
 link.innerHTML=`<div class="label"><span>Fig. ${j+1}</span><span>${q.kind==='none'?'improv':q.kind}</span></div><canvas width="500" height="300"></canvas><b>${q.name}</b>`
 link.onclick=e=>{e.preventDefault();choose(j)}
 stylePlate(link.querySelector('canvas'),j)
 $('plates').append(link)
 $('game').add(new Option(q.name,j))
}
function reconnect(){
 if(tracker)tracker.close()
 tracker=null;trackValue=null
 const kind=book[state?.game]?.kind
 if(live&&kind&&kind!=='none'){
   const video=media.get(room.id)?.video
   if(video)tracker=new Tracker(video,kind,(v,msg)=>{trackValue=v;tell(msg)})
 }else tell('')
}
function person(id){
 if(media.has(id))return media.get(id)
 const el=document.createElement('div'),video=document.createElement('video'),cap=document.createElement('span')
 el.className='actor';video.className='empty';video.playsInline=true;video.autoplay=true;video.muted=id===room.id
 el.append(video,cap);$('people').append(el)
 const a={el,video,cap};media.set(id,a);return a
}
function roster(ids){
 for(const [id,a] of media)if(!ids.includes(id)){a.video.srcObject=null;a.el.remove();media.delete(id);signals.delete(id)}
 ids.forEach((id,i)=>{
   const a=person(id);a.cap.textContent=(i+1)+(room.id===id?' · You':'')
   $('people').append(a.el)
 })
 $('network').textContent=ids.length===1?'Solo · 1–5 players':ids.length+' / 5 · '+room.code
 if(room.host&&state)choose(state.game,state.slow)
}
function setup(){
 room=new Room({
   stream(id,stream){
     const {video}=person(id)
     video.srcObject=stream;const cam=!!stream?.getVideoTracks().length
     video.classList.toggle('empty',!cam)
     if(stream)video.play().catch(()=>{video.controls=true})
     if(id===room.id&&cam!==live){
       live=cam;reconnect()
       if(!cam){pad=initial();signals.set(id,pad)}
     }
   },
   media({mic,cam,busy,error}){
     devices.hidden=!state&&!cam&&!mic&&!busy
     active('cam',cam);active('mic',mic)
     $('cam').disabled=$('mic').disabled=busy
     if(error)tell(error)
   },
   status(t){$('network').textContent=t},
   ready(code){
     $('join').hidden=$('invite').hidden=true;$('leave').hidden=$('copy').hidden=false
     $('copy').textContent=code+' · Copy link'
     $('network').textContent='Room open · '+code
   },
   admit:()=>confirm('Admit a player to this room? They will see and hear any enabled cameras and microphones.'),
   roster,
   receive(type,data,id){
     if(type==='input'){
       const value=safe(data)
       if(value)signals.set(id,value)
     }
     if(type==='action'&&room.host&&state&&data?.game===state.game)dispatch(data.type,data.value,room.ids.indexOf(id))
     if(type==='frame'&&!room.host){
       if(data===null){if(state)show(null);return}
       if(!data||!Number.isInteger(data.game)||!book[data.game]||data.n!==room.ids.length)return
       if(state?.game!==data.game||state?.serial!==data.serial)show(data)
       else state=data
       if(data.card&&data.rev!==revision&&validCard(data.card)){course?.update(data.card);revision=data.rev}
     }
   },
   end(reason){
     live=false;tracker?.close();tracker=null
     $('copy').hidden=$('leave').hidden=true;$('join').hidden=$('invite').hidden=false
     const game=state?.game
     state=null;signals.clear();setup();choose(game??null);$('network').textContent=reason
   }
 })
 roster(room.ids)
}
setup()
$('invite').onclick=()=>room.open()
$('join').onclick=()=>$('door').showModal()
$('door').querySelector('button[type=button]').onclick=()=>$('door').close()
$('door').querySelector('form').onsubmit=e=>{
 e.preventDefault()
 const code=$('door').querySelector('input').value.toUpperCase()
 $('door').close()
 if(live||room.mesh.tracks.audio){room.close('Joining with camera and mic off')}
 room.open(code)
}
$('copy').onclick=async()=>{
 const url=new URL('./?join='+room.code,location.href)
 try{await navigator.clipboard.writeText(url.href);$('network').textContent='Room link copied'}catch{$('network').textContent='Share '+room.code}
}
$('leave').onclick=()=>room.close('Left room · camera and mic off')
$('cam').onclick=()=>room.mesh.toggleCam()
$('mic').onclick=()=>room.mesh.toggleMic()
function dispatch(type,value,index=me()){
 if(!state||state.over)return
 if(!room.host)return room.emit('action',{game:state.game,type,value})
 if(type==='begin'){if(state.waiting){state.waiting=false;state.a=state.t}return}
 if(type==='card'&&state.game===11&&validCard(value)){
   state.card=value;state.rev=(state.rev||0)+1;course?.update(value)
 }else action(state,inputs(),index,type,value)
}
function button(title,type,value,hold=false){
 const b=document.createElement('button')
 b.textContent=title;b.dataset.key=value;b.dataset.kind=type
 if(hold){
   const toggle=on=>{
     if(on){held.add(value);pad.seen=true}else held.delete(value)
     b.classList.toggle('active',on)
   }
   b.onpointerdown=e=>{b.setPointerCapture(e.pointerId);toggle(true)}
   b.onlostpointercapture=b.onpointercancel=b.onpointerup=()=>toggle(false)
   b.onkeydown=e=>{if(['Space','Enter'].includes(e.code)){e.preventDefault();toggle(true)}}
   b.onkeyup=b.onblur=()=>toggle(false)
 }else b.onclick=()=>dispatch(type,value)
 $('controls').append(b)
}
$('color').onclick=()=>{
 const bw=document.body.classList.toggle('bw')
 active('color',!bw);$('color').textContent=bw?'B&W':'Color'
}
let controlsKey='',position
function compose(s){
 const isMine=role(s)===me(),count=countIn(s)
 const key=[s.turn,s.waiting,isMine].join()
 face.classList.toggle('awake',!!s.awake)
 if(key!==controlsKey){
   controlsKey=key
   $('controls').replaceChildren()
   $('slow').hidden=!!s.awake
   if(s.awake){
     acts.forEach((name,i)=>button(name,'act',i))
     $('how').textContent='Drag the face or use the arrow keys. Cue an action together. Restart clears the prints.'
   }else if(!s.waiting&&isMine)button('Print · '+words[verbs[s.k]],'pose',s.k)
 }
 set($('cue'),s.waiting?'Camera or paper?':instruction(s,me()))
 set($('tally'),s.waiting?'Five cuts · one face':s.awake?'5 / 5 · Perform':
   'Cut '+(s.turn+1)+' / 5 · '+(count?'Ready in '+count:'Hold now'))
 set($('takes'),s.awake?'Drag to move':s.waiting?'Live camera or paper cutouts':'Seat '+(role(s)+1)+' · '+parts[s.k])
 for(const b of $('controls').children){
   b.disabled=!s.awake&&!!count
   if(s.awake)activeButton(b,+b.dataset.key===s.act)
 }
 if(!s.awake&&!s.waiting&&count!==beat){beat=count;tone(count?9:17)}
}
function activeButton(b,on){if(b.getAttribute('aria-pressed')!==String(on))b.setAttribute('aria-pressed',on)}
function show(s){
 clearCuts()
 position=null;controlsKey=''
 document.body.dataset.game=s?String(s.game):'catalog'
 $('printShop').hidden=s?.game!==0
 $('memory').textContent=s?.game===0?'Five cropped stills stay in each browser for this round. Restart or leave to clear them.':''
 $('begin').textContent=s?.game===0?'Start countdown':'Begin'
 state=s;painted=-1;event=-1;beat=-1;sung=-1;held.clear();pad=initial();manualUntil=0;revision=-1
 course?.close();course=null
 $('rehearse').hidden=true;$('rehearse').replaceChildren()
 $('play').hidden=!s;$('catalog').hidden=!!s
 if(!s)$('catalog').prepend(devices)
 else panel.append(devices)
 devices.hidden=!s&&!room.mesh.tracks.audio&&!room.mesh.tracks.video&&!room.mesh.waiting.size
 history.replaceState(null,'',location.pathname+(s?'#'+book[s.game].id:''))
 reconnect()
 if(!s)return
 const j=s.game,q=book[j]
 $('begin').hidden=!s.waiting
 $('game').value=j;$('number').textContent='Fig. '+(j+1)+' / 12'
 $('game').disabled=$('home').disabled=$('slow').disabled=$('restart').disabled=$('again').disabled=!room.host
 $('again').textContent=room.host?'Another round ↻':'Waiting for the host'
 $('name').textContent=q.name;$('tag').textContent=q.tag;$('how').textContent=q.how
 $('controls').replaceChildren();$('box').hidden=j===11;$('prompt').hidden=j!==11
 $('slow').hidden=false;active('slow',s.slow)
 if(j===0){
   $('name').innerHTML='<span>Exquisite</span> <span>Assembly</span>'
   if(s.waiting)$('how').textContent='Turn on Camera for temporary face crops, or leave it off for paper. After 3, 2, 1 hold the pose or tap Print.'
   compose(s)
 }
 if(j===1)button('Hold open','hold','jaw',true)
 if(j===2){button('Blink','hold','blink',true);button('Steal','hold','pinch',true)}
 if(j===3)button('Stamp','stamp',0)
 if(j===6){button('Light','choice',1);button('Dark','choice',0)}
 if(j===7)button('Beat','beat',0)
 if(j===8)for(let k=0;k<5;k++)button(String(k+1),'guess',k)
 if(j===11){
   $('rehearse').hidden=false
   course=mount($('rehearse'),value=>dispatch('card',value),s.n,(name,direction,line)=>{
     $('assignment').textContent=name;$('direction').textContent=direction
     $('returned').textContent=line
   })
   $('quick').onclick=()=>course.advance()
   $('another').onclick=()=>course.change()
 }
 $('finish').hidden=true
}
function choose(game,slow=false){
 if(!room.host)return tell('The host chooses the next experiment.')
 const s=game===null?null:{...fresh(game,room.ids.length,slow),serial:Math.random(),waiting:[0,5,7,8].includes(game)}
 show(s)
 if(s&&game===11)course.open()
 if(room.links.size)room.emit('frame',s?visible(s):null)
 window.scrollTo(0,0)
}
$('game').onchange=e=>choose(+e.target.value)
$('home').onclick=()=>choose(null)
$('begin').onclick=()=>dispatch('begin')
$('again').onclick=$('restart').onclick=()=>choose(state.game,state.slow)
$('slow').onclick=()=>choose(state.game,!state.slow)
function move(e){
 const box=face.getBoundingClientRect()
 if(state?.awake){
   const cx=((e.clientX-box.x)/box.width*1000-257)/486
   const cy=((e.clientY-box.y)/box.height*600-204)/188
   position=[clamp(cx),clamp(cy)]
   return
 }
 pad={manual:true,seen:true,p:[clamp((e.clientX-box.x)/box.width),clamp((e.clientY-box.y)/box.height)]}
 manualUntil=performance.now()+2300
}
face.onpointerdown=e=>{face.setPointerCapture(e.pointerId);move(e)}
face.onpointermove=e=>{if(face.hasPointerCapture(e.pointerId))move(e)}
face.onkeydown=e=>{
 if(!e.key.startsWith('Arrow'))return
 e.preventDefault()
 if(state?.awake)pad.p=position||state.center
 pad={manual:true,seen:true,p:[clamp(pad.p[0]+.04*((e.key==='ArrowRight')-(e.key==='ArrowLeft'))),clamp(pad.p[1]+.055*((e.key==='ArrowDown')-(e.key==='ArrowUp')))]}
 if(state?.awake)position=pad.p
 manualUntil=performance.now()+3000
}
function frame(now){
 const dt=Math.min(.15,(now-last)/1000);last=now
 if(state){
   const z=state.game
   const value={...initial(),...trackValue,seen:!!trackValue||pad.seen}
   if(!trackValue||now<manualUntil)Object.assign(value,pad)
   if(z===1&&!live)value.seen=true
   if(value.pose&&!value.manual)value.p=value.pose[state.joint]||[.5,.5]
   for(const k of held)value[k]=true
   signals.set(room.id,value)
   const rows=inputs()
   if(position&&state.awake&&(room.host||now-transmitted>64)){
     dispatch('move',position);position=null
   }
   if(room.host)tick(state,rows,dt)
   if(now-transmitted>64&&room.ids.length>1){
     room.emit('input',value)
     if(room.host)room.emit('frame',visible(state))
     transmitted=now
   }
   const s=room.host?visible(state):state
   if(s.n===rows.length){
     const elapsed=s.t-s.a
     if(s.event!==event){
       if(event>=0)tone(7+s.points%6*2,.3)
       event=s.event;beat=-1
     }
     if(!s.waiting&&z===7&&Math.floor(elapsed/.6)!==beat&&elapsed<2.4){
       beat=Math.floor(elapsed/.6);tone(beat===0?19:12)
     }
     if(z===1&&now-sung>285&&!s.over){
       rows.forEach((q,j)=>{if(q.jaw)tone(7+j*4+s.turn%3*2,.38)})
       if(rows.length===1&&s.turn%2)tone(14+s.turn%3*2,.38)
       sung=now
     }
     if(z!==11){
       $('begin').hidden=!s.waiting
       if(z===0)compose(s)
       else {
         set($('cue'),s.waiting?'Ready when you are':instruction(s,me()))
         set($('tally'),s.points+' '+(s.points===1?'point':'points')+' · '+(s.feedback||'Take one'))
         for(const b of $('controls').children){
           b.disabled=!!s.waiting||(z===3||z===7||z===8)&&role(s)!==me()||z===8&&elapsed<3.6||z===6&&(s.ready.includes(me())||!!s.result)
         }
       }
     }
     if(s.over){
       $('finish').hidden=false;set($('result'),s.points+' / '+s.turn+' together')
     }else if(now-painted>40){
       painted=now
       plate(face,s,rows,videos(),me())
     }
   }
 }else if(room.host&&room.ids.length>1&&now-transmitted>300){
   room.emit('frame',null);transmitted=now
 }
 requestAnimationFrame(frame)
}
const first=book.findIndex(q=>q.id===location.hash.slice(1))
if(first!==-1)choose(first)
const code=new URLSearchParams(location.search).get('join')
if(/^[A-Z]{3}$/.test(code||'')){$('door').querySelector('input').value=code;$('door').showModal()}
window.onpagehide=()=>{clearCuts();room.close();tracker?.close();course?.close();audio?.close()}
window.onpageshow=e=>{if(e.persisted)location.reload()}
window.onblur=()=>held.clear()
requestAnimationFrame(frame)
