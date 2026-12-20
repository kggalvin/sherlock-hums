import {backdrop,table} from './salon.js?v=e9b7b435186d'
const ink='#181815',paper='#fffef6'
const svg=(view,body)=>'<svg viewBox="'+view+'" aria-hidden="true" fill="'+paper+'" stroke="'+ink+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+body+'</svg>'
const props={
 hat:{name:'Top hat',x:.085,y:.192,width:.145,art:svg('0 0 140 99',
  '<path fill="#181815" d="M6 68Q70 84 134 64Q140 83 79 91Q13 92 6 68Z"/><path fill="#292925" d="M30 13Q67 22 111 10L104 76Q68 89 37 78Z"/><ellipse cx="70" cy="12" rx="41" ry="7" fill="#46463f"/><path fill="#aaa99f" d="M36 60Q71 68 106 57L105 70Q69 79 37 72Z"/><path d="M42 23 47 57M50 26 52 57M12 72Q73 92 130 68" stroke="#f1f0e8" fill="none" stroke-width="1.3"/><path d="M93 61 102 58 102 67 94 69Z"/>')},
 pipe:{name:'Pipe',x:.231,y:.869,width:.135,art:svg('0 0 130 74',
  '<path d="M9 20Q39 34 55 20Q49 49 56 51Q68 51 77 34Q90 12 122 13L122 20Q94 20 88 40Q69 73 34 68Q10 65 9 20Z" fill="#272724"/><ellipse cx="32" cy="20" rx="24" ry="8" fill="#bbb9ac"/><ellipse cx="32" cy="20" rx="18" ry="4" fill="#181815"/><path d="M17 33Q17 55 29 57M44 61Q62 63 73 48M91 27Q103 16 117 16" fill="none" stroke="#faf9ee"/><path d="M69 45 80 52 85 45 75 39Z"/>')},
 lens:{name:'Magnifier',x:.663,y:.868,width:.103,art:svg('0 0 100 110',
  '<path d="M57 58 69 51 94 100Q91 108 82 105Z" fill="#252522"/><path d="M56 63 70 54 75 64 61 73Z"/><circle cx="38" cy="36" r="32" fill="#fff" fill-opacity=".38" stroke-width="7"/><circle cx="38" cy="36" r="32" fill="none" stroke-width="2" stroke="#eee"/><path d="M18 35Q23 13 43 15" fill="none" stroke="white" stroke-width="4"/>')},
 knife:{name:'Stage knife',x:.844,y:.87,width:.176,art:svg('0 0 170 48',
  '<path d="M4 33 105 12 109 36Q33 52 4 33Z"/><path d="M4 33Q43 43 108 30L109 36Q34 52 4 33Z" fill="#9c9b94"/><path d="M104 14 151 5Q168 3 165 17L161 23 111 31Z" fill="#292925"/><path d="M100 7 105 6 113 39 107 40Z"/><circle cx="121" cy="20" r="3"/><circle cx="149" cy="14" r="3"/>')}
}
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
function layer(grid,name,tag='div'){
 const el=document.createElement(tag)
 el.className=name;grid.append(el)
 return el
}
function place(el,x,y,w){
 el.style.left=(100*x)+'%';el.style.top=(100*y)+'%';el.style.width=(100*w)+'%'
}
function seats(n){
 const rows=n<=4?[n]:[Math.floor(n/2),Math.ceil(n/2)]
 return rows.flatMap((count,row)=>Array.from({length:count},(_,i)=>{
   const back=rows.length===2&&row===0
   const w=back?.215:rows.length===2?.235:[0,.394,.37,.3,.241][count]
   const gap=back?.207:rows.length===2?.225:Math.min(.39,.855/count)
   const x=.544+(i-(count-1)/2)*gap-(back?.055:0)
   const y=back?.46:.751+.29*(x-.5)**2
   return {x,y,w,back}
 }))
}
export class Parlour{
 constructor(grid,screens,command,stage,inspect){
   Object.assign(this,{grid,screens,command,stage})
   grid.classList.add('parlour')
   this.wall=layer(grid,'scenery')
   this.front=layer(grid,'oak')
   this.front.innerHTML=table()
   this.note=layer(grid,'letter','button')
   this.note.hidden=true
   this.note.disabled=!!stage
   this.note.title='Inspect the witness letter'
   this.note.setAttribute('aria-label',this.note.title)
   this.note.innerHTML=svg('0 0 144 76','<path d="M5 6H139V70H5Z"/><path d="M6 69 61 24H83L139 69M5 6 71 48 139 6Z"/><circle cx="72" cy="43" r="12" fill="#232320"/><text x="72" y="49" text-anchor="middle" font-family="Georgia" font-size="18" stroke="none">?</text>')
   this.note.onclick=inspect
   this.items={}
   for(const [key,p] of Object.entries(props)){
     const el=this.items[key]=layer(grid,'object','button')
     el.innerHTML=p.art;el.dataset.item=key;el.disabled=!!stage
     if(!stage)this.bind(key,el)
   }
 }
 bind(key,el){
   const post=(action,data={},rev=this.state.props[key].rev)=>this.command('prop',{item:key,action,rev,...data})
   const toggle=()=>{
     const item=this.state.props[key]
     post(item.wearer?'return':'wear',{wearer:this.state.me})
   }
   el.onclick=e=>{if(e.detail===0)toggle()}
   el.onpointerdown=e=>{
     if(this.drag||!e.isPrimary||e.button!==0)return
     e.preventDefault()
     el.setPointerCapture(e.pointerId)
     this.drag={el,x:e.clientX,y:e.clientY,rev:this.state.props[key].rev,id:e.pointerId}
   }
   const pos=e=>{
     const box=this.grid.getBoundingClientRect()
     return {x:clamp((e.clientX-box.left)/box.width,.082,.918),y:clamp((e.clientY-box.top)/box.height,.084,.915)}
   }
   el.onpointermove=e=>{
     const d=this.drag
     if(!d||d.el!==el||d.id!==e.pointerId)return
     if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<5)return
     d.moved=true
     const {x,y}=pos(e)
     el.classList.add('carried');place(el,x,y,props[key].width)
   }
   el.onpointerup=e=>{
     const d=this.drag
     if(!d||d.el!==el||d.id!==e.pointerId)return
     this.drag=null
     el.classList.remove('carried')
     if(d.rev!==this.state.props[key].rev)return this.position(key)
     if(!d.moved)return toggle()
     const {x,y}=pos(e)
     const q=this.state.players.find(q=>{
       if(q.id!==this.state.me&&!q.bot)return false
       const a=this.screens.get(q.id).seat
       return Math.abs(a.x-x)<a.w*.28&&Math.abs(a.y-a.w*.8-y)<a.w*.49
     })
     post(q?'wear':'drop',q?{wearer:q.id}:{x,y},d.rev).then(()=>this.position(key))
   }
   el.onlostpointercapture=el.onpointercancel=()=>{
     if(this.drag?.el===el){this.drag=null;el.classList.remove('carried');this.position(key)}
   }
   el.onkeydown=e=>{
     if(e.key==='Escape'){e.preventDefault();post('return');return}
     if(!e.key.startsWith('Arrow'))return
     e.preventDefault()
     const item=this.state.props[key]
     const x=(item.x??props[key].x)+.03*((e.key==='ArrowRight')-(e.key==='ArrowLeft'))
     const y=(item.y??props[key].y)+.03*((e.key==='ArrowDown')-(e.key==='ArrowUp'))
     post('drop',{x:clamp(x,.082,.918),y:clamp(y,.085,.91)})
   }
 }
 position(key){
   const p=props[key],item=this.state.props[key],el=this.items[key]
   if(this.drag?.el===el)return
   const owner=this.screens.get(item.wearer)
   el.classList.toggle('worn',!!owner)
   const label=p.name+(owner?' · Return':' · Wear or drag')
   el.title=label;el.setAttribute('aria-label',label)
   if(!owner)return place(el,item.x??p.x,item.y??p.y,p.width)
   const {x,y,w,back}=owner.seat
   const left=owner.el.classList.contains('shoulder-left')
   const head=owner.head
   const dx=head?(owner.el.classList.contains('self')?1-head.x:head.x)-.5:
     owner.track?0:owner.el.classList.contains('has-partner')?(left?.07:-.07):0
   const cx=x+dx*w,cy=y+((head?.y??(owner.track?.02:.085))-1)*w*1.5625
   const size=w*(head?.width??(owner.track?.49:.37))
   const sign=left?-1:1
   el.classList.toggle('reverse',left)
   if(key==='hat')place(el,cx,Math.max(size*.31,cy+.025*size),size*1.47)
   if(key==='pipe')place(el,cx-sign*.34*size,cy+size*2.06,size*.93)
   if(key==='lens')place(el,cx+sign*.27*size,cy+size*1.48,size*.78)
   if(key==='knife')place(el,x-sign*w*.32,y-.22*w,w*.6)
   el.style.zIndex=back?'4':'8'
 }
 update(s){
   this.state=s
   const scene=s.format==='murder'?s.round?((s.round-1)%3):0:['show','jam','radio'].includes(s.format)?2:s.format==='shoulder'?1:0
   if(this.scene!==scene){this.scene=scene;this.wall.innerHTML=backdrop(scene)}
   const layout=seats(s.players.length)
   for(const [i,q] of s.players.entries()){
     const a=this.screens.get(q.id)
     const {x,y,w,back}=a.seat=layout[i]
     place(a.el,x,y,w)
     a.el.classList.toggle('rear',back)
     a.adjust=()=>{for(const key in this.items)if(this.state.props[key].wearer===q.id)this.position(key)}
   }
   this.note.hidden=!s.show?.murder||!s.show.clue
   for(const key in this.items){
     if(!s.props[key].wearer)this.items[key].style.removeProperty('z-index')
     this.position(key)
   }
 }
 close(){
   this.grid.classList.remove('parlour')
   for(const el of [this.wall,this.front,this.note,...Object.values(this.items)])el.remove()
   for(const a of this.screens.values()){
     a.adjust=null
     a.el.classList.remove('rear')
     for(const prop of ['left','top','width'])a.el.style.removeProperty(prop)
   }
 }
}
