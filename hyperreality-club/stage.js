import {portrait} from './people.js?v=c936af3646cc'
import {symbol,symbols,buildBays,engrave} from './panorama.js?v=c936af3646cc'
export {portrait,symbol,symbols}
const wrap=a=>((a%360)+360)%360
const signed=a=>wrap(a+180)-180
export const symbolAt=angle=>Math.floor(wrap(Number(angle)+22.5)/45)
export const visibleFrom=(viewer,seat)=>Math.abs(signed(symbolAt(seat)*45-viewer))>=80
import {Portraits as Cutouts} from './portrait-feed.js?v=c936af3646cc'
const clamp=(v,a,b)=>Math.min(Math.max(v,a),b)
const px=n=>n.toFixed(2)+'px'
const unit=a=>({x:Math.sin(a*Math.PI/180),y:-Math.cos(a*Math.PI/180)})
const place=(el,x,y,w)=>{el.style.left=px(x);el.style.top=px(y);if(w!==undefined)el.style.width=px(w)}
const make=(type,name,parent)=>{
 const el=document.createElement(type);el.className=name;parent.append(el);return el
}
const point=(a,b,n)=>({x:a.x+(b.x-a.x)*n,y:a.y+(b.y-a.y)*n})

// Preserve true seat angles for calls, clues and the participant being
// dragged. Nudge overlapping paper silhouettes tangentially around them.
function displayAngles(players,me,view){
 const slots=new Map([[me,view]])
 const others=players.filter(q=>q.id!==me)
   .map(q=>({id:q.id,delta:wrap(q.angle-view)})).sort((a,b)=>a.delta-b.delta)
 const spacing=players.length>6?31:players.length>4?34:37
 let last=0
 for(let i=0;i<others.length;i++){
   const q=others[i]
   last=clamp(q.delta,last+spacing,360-(others.length-i)*spacing)
   slots.set(q.id,view+last)
 }
 return slots
}

function lead(g,a,b,hot,w,bend){
 const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)
 if(d<6)return
 const x=dy/d,y=-dx/d
 const start=point(a,b,Math.min(.35,bend/d))
 const p=new Path2D();p.moveTo(start.x,start.y)
 const coils=hot?Math.max(3,Math.round(d/12)):0
 for(let j=0;j<coils;j++){
   const t=(j+.16)/coils,r=Math.min(5,w*.007)
   const u=point(start,b,t),v=point(start,b,t+.7/coils)
   p.bezierCurveTo(u.x+x*r*2,u.y+y*r*2,v.x-x*r*2,v.y-y*r*2,v.x,v.y)
 }
 p.lineTo(b.x,b.y)
 g.lineCap='round'
 for(const [thick,col] of (hot?[[8,'#140a1ecd'],[5.5,'#db3320'],[2,'#ff9364']]:[[4,'#08090bc9'],[2,'#b58e55b0']])){
   g.lineWidth=thick*clamp(w/700,.55,1.12);g.strokeStyle=col;g.stroke(p)
 }
}

export class Stage {
 slots=new Map()
 constructor(root,callbacks={}){
   this.root=root;this.cb=callbacks
   this.cuts=new Cutouts((id,state)=>{
     const slot=this.slots.get(id)
     if(!slot)return
     slot.el.dataset.camera=state
     this.cb.onCutout?.(id,state)
   })
   this.scene=make('div','hcScene',root)
   this.top=make('canvas','hcField',this.scene)
   this.wall=make('div','hcRoom',this.scene)
   this.panels=buildBays(this.wall)
   make('div','hcRail',this.wall)
   make('div','hcTexture',this.scene)
   this.cords=make('canvas','hcCords',root)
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
   this.resize=new ResizeObserver(()=>this.arrange(true));this.resize.observe(root)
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
   if(!this.s||!e.isPrimary||e.button!==0||e.target.closest('#switchboard,.hcKeys'))return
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
   ptr.last=this.across?ptr.angle-diff*246/this.root.clientWidth:this.bearing(e)+ptr.delta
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
     if(a.avatar!==avatar){a.art.innerHTML=portrait(avatar);a.avatar=avatar;a.el.style.setProperty('--delay',(-.4-avatar*.73)+'s')}
     a.who.textContent=self?'You':q.name
     a.number.textContent=q.number||index+1
     const title=self?'Your chair. Drag or use left and right arrow keys.':(s.pair===q.id?'Connected to ':'Call ')+q.name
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
   this.arrange(true)
 }
 arrange(repaint=false){
   const root=this.root
   const w=root.clientWidth,h=root.clientHeight,m=Math.min(w,h)
   if(!m||!this.s)return
   const view=this.angle()
   const across=this.across
   if(repaint&&!across)engrave(this.top)
   const W=across?clamp(.255*m,Math.min(124,m*.328),200):clamp(.267*m,Math.min(124,m*.323),248)
   root.style.setProperty('--board-size',px(W))
   root.style.setProperty('--board-x',px(w/2))
   root.style.setProperty('--board-y',px(across?h*.791:h/2))
   const anchors=new Map(),guides=[]
   if(across){
     for(const {panel,k,name,emblem} of this.panels){
       const rel=signed(k*45-180-view)
       const show=visibleFrom(view,k*45)
       const residents=show?this.s.players.filter(p=>p.id!==this.s.me&&symbolAt(p.angle)===k):[]
       const selected=residents.some(p=>p.id===this.s.selected||p.id===this.s.pair)
       panel.style.left=(50+100*rel/246)+'%'
       panel.style.width='calc(18.293% + 1.25px)'
       if(emblem.hidden===show||!emblem.dataset.ready){
          emblem.dataset.ready='1'
          emblem.hidden=!show
          emblem.innerHTML=show?symbol(k)+'<span class="hcResidents"></span>':''
          if(show){emblem.setAttribute('aria-label',name);emblem.setAttribute('role','img');emblem.dataset.symbol=name}
          else{emblem.removeAttribute('aria-label');emblem.removeAttribute('role');delete emblem.dataset.symbol}
       }
       emblem.classList.toggle('hcLinked',selected)
       if(show){
         const numbers=residents.map(p=>p.number||this.s.players.indexOf(p)+1)
         emblem.lastChild.textContent=numbers.join(' · ')
         const behind=residents.length?' behind '+residents.map(p=>p.name).join(', '):''
         emblem.setAttribute('aria-label',name+behind)
         emblem.title=name+behind
       }
     }
     const others=this.s.players.filter(q=>q.id!==this.s.me).map(q=>({q,delta:signed(q.angle-view-180)})).sort((a,b)=>a.delta-b.delta)
     const n=others.length
     const width=Math.min(w/(n+.22)*1.02,h*.34)
     const gap=Math.min(width*.96,w/(n+.15))
     let last=-Infinity
     others.forEach(({q,delta},i)=>{
       const x=clamp(.5*w+w*delta/246,Math.max(last+gap,width*.52),w-width*.52-(n-1-i)*gap)
       last=x
       const edge=Math.abs(x-w*.5)/w*2
       const y=h*(.592+edge*edge*.105)
       this.position(q,x,y-width*.535,width,0,y+3,true)
       anchors.set(q.id,{x,y:y+14})
       if((q.id===this.s.selected||q.id===this.s.pair)&&visibleFrom(view,q.angle)){
         const bx=w*(.5+signed(symbolAt(q.angle)*45-180-view)/246)
         if(Math.abs(bx-x)>width*.17)guides.push({from:{x:bx,y:.14*h},to:{x,y:y-width*.82}})
       }
     })
   }else{
     const n=this.s.players.length
     const display=displayAngles(this.s.players,this.s.me,view)
     for(const q of this.s.players){
       const angle=display.get(q.id)
       const vec=unit(angle)
       const width=m*(n>6?.195:n>4?.211:.232)
       const radius=m*.363
       const x=w*.5+vec.x*radius,y=h*.5+vec.y*radius
       const lx=w*.5+vec.x*m*.236,ly=h*.5+vec.y*m*.236
       this.position(q,x,y,width,angle,ly,false,lx)
       anchors.set(q.id,{x:lx,y:ly})
     }
   }
   this.wires(w,h,m,W,anchors,guides)
 }
 position(q,x,y,width,angle,ly,across,lx=x){
   const a=this.slots.get(q.id)
   place(a.el,x,y,width)
   a.el.style.setProperty('--head-angle',angle+'deg')
   a.el.style.setProperty('--caption-size',px(clamp(Math.min(this.root.clientWidth,this.root.clientHeight)*.0205,10,16)))
   a.el.style.zIndex=q.id===this.s.me?'6':q.id===this.s.selected?'5':'3'
   place(a.name,width/2+lx-x,width*.5524+ly-y)
 }
 wires(w,h,m,W,anchors,guides){
   const c=this.cords,dpr=Math.min(2,devicePixelRatio||1)
   if(c.width!==Math.round(w*dpr)||c.height!==Math.round(h*dpr)){c.width=Math.round(w*dpr);c.height=Math.round(h*dpr)}
   const g=c.getContext('2d')
   g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,w,h)
   for(const {from:a,to:b} of guides){
     const path=new Path2D()
     const mid=(a.y+b.y)*.5
     path.moveTo(a.x,a.y);path.bezierCurveTo(a.x,mid,b.x,mid,b.x,b.y)
     g.save();g.lineWidth=2;g.strokeStyle='#ffc684'
     g.shadowColor='#43101f';g.shadowBlur=2
     g.setLineDash([3,5]);g.stroke(path);g.restore()
   }
   const r=this.root.getBoundingClientRect()
   const active=this.s.pair||this.s.selected
   const jacks=this.root.querySelectorAll('[data-jack]')
   for(const jack of jacks){
     const id=jack.dataset.jack,point=anchors.get(id)
     if(!point)continue
     const z=jack.getBoundingClientRect()
     const socket={x:z.left-r.left+z.width/2,y:z.top-r.top+z.height/2}
     const hot=active&&(id===this.s.me||id===active)
     if(this.across&&!hot)continue
     lead(g,socket,point,hot,m,W*.102)
   }
 }
 close(){
   this.resize.disconnect();this.events.abort();clearTimeout(this.hold)
   for(const key of this.slots.keys())this.discard(key)
   this.cuts.close()
   for(const node of [this.scene,this.layer,this.keys,this.cords])node.remove()
   this.s=null
 }
}
