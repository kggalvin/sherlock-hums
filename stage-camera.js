// Reuse the local Graphogram segmenter. Only its portrait + matte track
// goes to WebRTC. Keep the video element playing for voice and jam audio.
import {Portraits,portraitFeed} from './hyperreality-club/portrait-feed.js?v=995bac9b348a'
export {portraitFeed}
export class StageCameras extends Portraits {
 constructor(){
   super()
   this.links=new Map()
 }
 sync(seat){
   const track=seat.stream?.getVideoTracks()[0]
   if(seat.track===track)return
   this.remove(seat.id)
   if(!track)return
   const canvas=seat.canvas??=document.createElement('canvas')
   canvas.className='cutout'
   canvas.hidden=true
   seat.film.after(canvas)
   seat.track=track
   this.bind(seat.id,seat.film,canvas)
   this.links.set(seat.id,seat)
 }
 draw(job){
   const state=super.draw(job)
   const seat=this.links.get(job.video.parentElement?.dataset.player)
   if(!seat)return state
   seat.lastFrame=performance.now()
   seat.matte=state
   seat.canvas.hidden=state==='loading'
   seat.mask.hidden=!seat.canvas.hidden
   seat.onMatte?.(state==='active'?job.output:null)
   if(seat.el.classList.contains('self')){
     const badge=seat.el.querySelector('.matteStatus')
     if(badge)badge.textContent=state==='fallback'?'Fixed crop':state==='loading'?'Masking…':''
   }
   // Use the outline for a rough head anchor. No face recognition or landmarks.
   if(state==='active'&&(!seat.sampleAt||seat.lastFrame-seat.sampleAt>120)){
     seat.sampleAt=seat.lastFrame
     const {width:w,data}=job.output
     let top=null
     for(let y=3;y<w*.63;y+=3){
       let left=w,right=0
       for(let x=1;x<w;x+=3)if(data[4*(y*w+x)+3]>144){left=Math.min(left,x);right=x}
       if(right-left<.085*w)continue
       top??=y
       if(y-top<w*.15)continue
       const width=Math.max(.2,Math.min(.61,(right-left)/w))
       const x=(right+left)/2/w
       const old=seat.head||{x,y:top/w,width}
       seat.head={x:.65*old.x+.35*x,y:.6*old.y+.4*top/w,width:.6*old.width+.4*width}
       seat.adjust?.()
       break
     }
   }else if(state!=='active'&&seat.head){seat.head=null;seat.adjust?.()}
   return state
 }
 remove(id){
   super.remove(id)
   const seat=this.links.get(id)
   if(!seat)return
   this.links.delete(id)
   seat.track=seat.matte=seat.lastFrame=seat.head=undefined
   seat.canvas.hidden=true
   seat.mask.hidden=false
   const badge=seat.el.querySelector('.matteStatus')
   if(badge)badge.textContent=''
 }
}
