import {PropShelf} from './parlour.js?v=e42f444b5d06'
import {filmProps} from './scenes.mjs?v=e42f444b5d06'
// Static photographic cut-outs and hard cuts. No transitions between cues.
export class FilmStage{
 constructor(grid,screens,command,stage){
   this.props=new PropShelf(grid,screens,command,stage)
   this.grid=grid;this.screens=screens
   grid.classList.add('movie')
   this.card=document.createElement('div')
   this.card.className='slate';grid.append(this.card)
 }
 update(s){
   const t=s.show||{title:'Cold Read',index:-1,set:'train',roles:s.players.map(q=>({id:q.id,name:q.name}))}
   this.grid.dataset.set=t.set
   this.card.textContent=t.finished?'End':t.title+'   /   '+(t.index<0?'Cast':(t.index+1)+' of '+t.count)
   const active=t.roles.findIndex(q=>q.id===t.actor)
   for(const [i,role] of t.roles.entries()){
     const a=this.screens.get(role.id)
     const slot=active>1?(i===active?0:i===0?active:i):i
     const x=slot===0?29:slot===1?72:10+80*(slot-1.5)/(t.roles.length-2)
     a.el.style.setProperty('--place',x+'%')
     a.seat={x:x/100,w:slot===0?.56:slot===1?.53:.18,y:slot===0?1.04:slot===1?1.02:.38}
     a.el.dataset.slot=slot
     a.el.dataset.costume=i===0?'ruff':i===1?'lapels':'witness'
     a.el.querySelector('.caption').textContent=role.name
     a.el.classList.toggle('onCue',i===active)
     if(!a.el.querySelector('.wardrobe')){
       const coat=document.createElement('div')
       coat.className='wardrobe';a.el.append(coat)
     }
   }
   if(s.props){
     const [a,b]=filmProps[t.set]
     this.props.display(s,{[a]:[.095,.84],[b]:[.905,.84]})
   }
 }
 close(){
   this.props.clear()
   this.card.remove();this.grid.classList.remove('movie')
   delete this.grid.dataset.set
   for(const {el} of this.screens.values()){
     el.style.removeProperty('--place');delete el.dataset.slot;delete el.dataset.costume
     el.querySelector('.wardrobe')?.remove()
     el.classList.remove('onCue')
   }
 }
}
export function foley(choir,kind){
 if(!kind)return
 const group=choir._group('film',2.6,.23)
 if(!group)return
 const c=choir.ctx
 function strike(hz,delay,duration,volume,end=hz){
   const osc=c.createOscillator(),gain=c.createGain(),start=group.t+delay
   osc.frequency.setValueAtTime(hz,start)
   osc.frequency.exponentialRampToValueAtTime(end,start+duration)
   gain.gain.setValueAtTime(.0001,start)
   gain.gain.linearRampToValueAtTime(volume,start+.008)
   gain.gain.exponentialRampToValueAtTime(.0001,start+duration)
   osc.connect(gain).connect(group.input);group.play(osc,delay,duration)
 }
 if(kind==='fog')for(const f of [83,123,166,207])strike(f,.18,2.35,.069,f*.98)
 if(kind==='dial')for(let i=0;i<5;i++)strike(1120-i*44,i*.155,.081,.064,570)
 if(kind==='bell')for(const ratio of [1,2.01,2.74,4.13])strike(339*ratio,0,2.5,.13/ratio)
 if(kind==='knock')for(const time of [0,.24,.65]){strike(155,time,.16,.21,60);strike(752,time,.07,.08,119)}
 if(kind==='rails'){
   for(let i=0;i<10;i++)strike(i%2?127:87,.18*i+(i%2?.05:0),.16,.15,48)
   for(const f of [293,349,392])strike(f,.55,1.8,.048,f*.91)
 }
}
