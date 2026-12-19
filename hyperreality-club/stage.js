import {Tubes} from './tubes.js?v=a5eaf21e5740'
import {portrait} from './people.js?v=a5eaf21e5740'
import {Portraits} from './portrait-feed.js?v=a5eaf21e5740'
import {symbol,symbols,symbolAt,seatNumber,wrap,signed,unit,frustum,drawFields,mix} from './panorama.js?v=a5eaf21e5740'
export {portrait,symbol,symbols,symbolAt}
export {canSeePanel} from './panorama.js?v=a5eaf21e5740'

const clamp=(v,a,b)=>Math.min(Math.max(v,a),b)
const px=n=>n.toFixed(2)+'px'
const place=(el,x,y,w)=>{el.style.left=px(x);el.style.top=px(y);if(w!==undefined)el.style.width=px(w)}
const make=(type,name,parent)=>{
 const el=document.createElement(type);el.className=name;parent.append(el);return el
}
const color=n=>'rgb('+mix(1<<(n-1)).rgb.join(',')+')'
const numberLabel=q=>seatNumber(q.number)
// Preserve true seat angles for connections, clues and the participant being
// dragged. Nudge overlapping portraits tangentially around them.
function displayAngles(players,me,view){
 const slots=new Map([[me,view]])
 const others=players.filter(q=>q.id!==me)
   .map(q=>({id:q.id,delta:wrap(q.angle-view)})).sort((a,b)=>a.delta-b.delta)
 const spacing=players.length>6?25:players.length>4?28:30
 let last=0
 for(let i=0;i<others.length;i++){
   const q=others[i]
   last=clamp(q.delta,last+spacing,360-(others.length-i)*spacing)
   slots.set(q.id,view+last)
 }
 return slots
}

export class Stage {
 slots=new Map()
 constructor(root,callbacks={}){
   this.root=root;this.cb=callbacks
   this.cuts=new Portraits((id,state)=>{
     const slot=this.slots.get(id)
     if(!slot)return
     slot.el.dataset.camera=state
     this.cb.onCutout?.(id,state)
   })
   this.scene=make('div','hcScene',root)
   this.top=make('canvas','hcField',this.scene)
   this.wall=make('div','hcRoom',this.scene)

   this.panels=symbols.map((name,k)=>{
     const panel=make('div','hcBay',this.wall)
     const emblem=make('div','hcSigil',panel)
     emblem.setAttribute('role','img')
     return {panel,k,name,emblem}
   })
   this.rail=make('div','hcRail',this.wall)
   this.empty=make('p','hcEmpty',this.wall)
   this.empty.textContent='Move or widen your view to see another seat.'
   this.cords=make('canvas','hcCords',root)
   this.tubes=new Tubes(this.cords,callbacks.voice)
   this.layer=make('div','hcLayer',root)
   this.keys=make('div','hcKeys',root)
   this.keys.setAttribute('role','group')
   this.keys.setAttribute('aria-label','Move your chair')
   for(const step of [-1,1]){
     const arrow=make('button','hcArrow',this.keys)
     arrow.type='button'
     arrow.setAttribute('aria-label',step<0?'Move counterclockwise':'Move clockwise')
     arrow.title=arrow.getAttribute('aria-label')
     arrow.innerHTML=`<svg viewBox="0 0 32 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path transform="translate(${step<0?32:0} 0) scale(${step} 1)" d="M4 17Q14 8 27 12M20 4L28 12L19 18"/></svg>`
     arrow.onclick=()=>this.move(this.angle()+step*22.5,true)
   }
   this.events=new AbortController()
   const bind=(name,fn)=>root.addEventListener(name,fn.bind(this),{signal:this.events.signal})
   bind('pointerdown',this.down);bind('pointermove',this.drag)
   for(const name of ['pointerup','pointercancel','lostpointercapture'])bind(name,this.up)
   bind('keydown',this.keyboard)
   this.resize=new ResizeObserver(()=>this.arrange());this.resize.observe(root)
 }
 keyboard(e){
   if(!this.s||!e.target.closest('.hcSeat,.hcArrow'))return
   const n=({ArrowLeft:-1,ArrowRight:1,ArrowUp:1,ArrowDown:-1})[e.key]
   if(n){e.preventDefault();this.move(this.angle()+n*(e.shiftKey?7.5:45),true)}
 }
 bearing(e){
   const r=this.root.getBoundingClientRect()
   return wrap(Math.atan2(e.clientX-r.left-r.width/2,r.top+r.height/2-e.clientY)*180/Math.PI)
 }
 down(e){
   if(!this.s||!e.isPrimary||e.button!==0||e.target.closest('.hcKeys,#roomMode'))return
   const node=e.target.closest('.hcSeat')
   if(!this.across&&node?.dataset.seat!==this.s.me)return
   const target=node||this.scene
   target.setPointerCapture(e.pointerId)
   this.pointer={id:e.pointerId,target,start:e.clientX,angle:this.angle(),delta:signed(this.angle()-this.bearing(e))}
   this.root.classList.add('hcTurning')
 }
 drag(e){
   const ptr=this.pointer
   if(ptr?.id!==e.pointerId)return
   const diff=e.clientX-ptr.start
   if(this.across&&!ptr.moved&&Math.abs(diff)<5)return
   ptr.moved=true
   ptr.last=this.across?ptr.angle-diff*(this.span*2)/this.root.clientWidth:this.bearing(e)+ptr.delta
   this.move(ptr.last,false)
 }
 up(e){
   const p=this.pointer
   if(p?.id!==e.pointerId)return
   this.pointer=null
   this.root.classList.remove('hcTurning')
   if(p.moved){
     this.cancelClick=performance.now()+300
     this.move(p.last,true)
   }
 }
 angle(){return this.local??this.self?.angle??0}
 move(angle,commit){
   if(!this.s||!this.self)return
   this.local=wrap(angle)
   this.arrange()
   this.cb.onMove?.(this.local,commit)
   clearTimeout(this.hold)
   if(commit)this.hold=setTimeout(()=>{this.local=null;this.arrange()},380)
 }
 add(q){
   const el=make('button','hcSeat',this.layer)
   el.type='button';el.dataset.seat=q.id
   const bust=make('span','clubBust',el)
   const art=make('span','hcMask',bust)
   const video=make('video','hcSource',bust)
   video.muted=video.defaultMuted=true;video.autoplay=video.playsInline=true
   video.hidden=true
   const camera=make('canvas','hcCamera',bust)
   const name=make('span','hcLabel',el)
   const number=make('b','hcNum',name),who=make('span','hcWho',name)
   el.addEventListener('click',e=>{
     if(e.detail&&performance.now()<this.cancelClick)return
     if(this.s.me!==q.id)this.cb.onSelect?.(q.id)
   })
   if(!q.bot&&q.id!==this.s.me&&this.cb.personIcon){
     const badge=make('span','hcPerson',name)
     badge.innerHTML=this.cb.personIcon
   }
   const slot={el,bust,art,video,camera,name,number,who}
   this.slots.set(q.id,slot)
   return slot
 }
 discard(id){
   const q=this.slots.get(id)
   this.cuts.remove(id)
   q.video.srcObject=null
   q.el.remove();this.slots.delete(id)
 }
 set(s){
   if(!s?.players)return
   const entering=s.mode!==this.s?.mode
   this.s=s
   this.across=s.mode==='across'
   this.root.dataset.stage=s.mode
   this.self=s.players.find(q=>q.id===s.me)
   this.wall.hidden=this.keys.hidden=!this.across
   this.top.hidden=this.across
   if(entering&&!this.across)for(const {emblem} of this.panels){
     emblem.hidden=true;emblem.replaceChildren()
     emblem.removeAttribute('aria-label');delete emblem.dataset.symbol
   }
   for(const id of this.slots.keys())if(!s.players.some(q=>q.id===id))this.discard(id)
   for(const [index,q] of s.players.entries()){
     const a=this.slots.get(q.id)||this.add(q)
     const self=q.id===s.me
     a.el.classList.toggle('hcOwn',self)
     a.el.classList.toggle('hcHot',q.id===s.selected||q.id===s.pair)
     a.el.classList.toggle('hcSpeaking',!!q.speaking)
     a.el.hidden=this.across&&self
     const avatar=q.avatar??q.portrait??index
     if(a.avatar!==avatar){a.art.innerHTML=portrait(avatar);a.avatar=avatar}
     a.who.textContent=self?'YOU':''
     a.number.textContent=numberLabel(q)
     a.el.classList.toggle('hcHuman',!self&&!q.bot)
     a.el.style.setProperty('--ink',color(q.number))
     this.root.closest('#club')?.style.setProperty('--seat'+q.number,color(q.number))
     const title=self?numberLabel(q)+' YOU. Drag or use the arrow keys to move.':(s.pair===q.id?'Disconnect from ':q.avail?'Connect to ':'Occupied · ')+numberLabel(q)+(q.bot?' · AI voice':' · Person')
     a.el.setAttribute('aria-pressed',String(s.pair===q.id))
     a.el.classList.toggle('hcBusy',!self&&!q.avail&&s.pair!==q.id)
     a.el.title=title;a.el.setAttribute('aria-label',title)
     const track=q.stream?.getVideoTracks().find(t=>t.readyState==='live'&&t.enabled)
     if(a.track!==track){
       this.cuts.remove(q.id)
       a.track=track
       a.video.srcObject=track?q.stream:null
       if(track){
         a.video.muted=true
         a.video.play().catch(()=>{})
         this.cuts.bind(q.id,a.video,a.camera)
       }
     }
   }
   this.arrange()
 }
 arrange(){
   const root=this.root
   const w=root.clientWidth,h=root.clientHeight,m=Math.min(w,h)
   if(!m||!this.s||!this.self)return
   const view=this.angle()
   const players=this.s.players.map(q=>q.id===this.s.me?{...q,angle:view}:q)
   const anchors=new Map()
   if(this.across) this.drawAcross(players,view,w,h,m,anchors)
   else {
     const n=players.length,radius=m*.37
     drawFields(this.top,players,radius)
     const display=displayAngles(players,this.s.me,view)
     for(const q of players){
       const angle=display.get(q.id), vec=unit(angle)
       const width=m*(n>6?.173:n>4?.189:.203)
       const x=w*.5+vec.x*radius,y=h*.5+vec.y*radius
       const lx=w*.5+vec.x*m*.242,ly=h*.5+vec.y*m*.242
       this.position(q,x,y,width,angle,lx,ly)
       anchors.set(q.id,{x:lx,y:ly})
     }
   }
   this.tubes.set(this.s,anchors,w,h,this.across)
 }
 drawAcross(players,view,w,h,m,anchors){
   const frame=frustum({...this.self,angle:view})
   this.span=frame.span
   // Project the same physical chairs and wall landmarks through the
   // camera frame. A narrow aperture can leave the frame empty.
   const halfWidth=w*.5
   const project=a=>halfWidth*(1+frame.project(a))
   const others=players.filter(q=>q.id!==this.s.me && frame.contains(q.angle))
   const order=others.sort((a,b)=>frame.relative(a.angle)-frame.relative(b.angle))
   this.empty.hidden=order.length!==0
   const panelSize=clamp(m*.074,25,60)
   for(const {panel,k,name,emblem} of this.panels){
     const show=frame.contains(k*45)&&symbolAt(view)!==k
     panel.hidden=emblem.hidden=!show
     if(!show){
       if(emblem.dataset.symbol){
         emblem.removeAttribute('aria-label'); delete emblem.dataset.symbol
         emblem.removeAttribute('title');emblem.replaceChildren()
       }
       continue
     }
     const x=clamp(project(k*45),panelSize*.7,w-panelSize*.7)
     const edge=(x/halfWidth-1)**2
     place(panel,x,(.128+.048*edge)*h,panelSize)
     const residents=order.filter(p=>symbolAt(p.angle)===k)
     if(!emblem.dataset.symbol){
       emblem.dataset.symbol=name
       emblem.innerHTML=symbol(k)+'<span class="hcResidents"></span>'
     }
     const ids=residents.map(numberLabel).join(' · ')
     emblem.lastChild.textContent=ids
     emblem.title=name+(ids?' behind '+ids:'')
     emblem.setAttribute('aria-label',emblem.title)
     emblem.classList.toggle('hcLinked',residents.some(p=>p.id===this.s.selected||p.id===this.s.pair))
   }
   for(const q of players) this.slots.get(q.id).el.hidden=!order.includes(q)
   const width=Math.min(w/(order.length+.25),h*.345,w*.405)
   // Keep the silhouettes legible at the crop edge and for near neighbours.
   const gap=width*.84
   let last=-Infinity
   order.forEach((q,i)=>{
     const x=clamp(project(q.angle),Math.max(last+gap,width*.51),w-width*.51-(order.length-1-i)*gap)
     last=x
     const edge=(x/halfWidth-1)**2
     const y=h*(.58+edge*.094)
     this.position(q,x,y-width*.54,width,0,x,y+8)
     anchors.set(q.id,{x,y:y+8})
   })
 }
 position(q,x,y,width,angle,lx,ly){
   const a=this.slots.get(q.id)
   a.el.hidden=false
   place(a.el,x,y,width)
   a.el.style.setProperty('--head-angle',angle+'deg')
   a.el.style.zIndex=q.id===this.s.me?'6':q.id===this.s.selected?'5':'3'
   place(a.name,width/2+lx-x,width*116/210+ly-y)
 }
 close(){
   this.resize.disconnect();this.events.abort();clearTimeout(this.hold)
   for(const key of this.slots.keys())this.discard(key)
   this.tubes.close();this.cuts.close()
   for(const node of [this.scene,this.layer,this.keys,this.cords])node.remove()
   this.s=null
 }
}
