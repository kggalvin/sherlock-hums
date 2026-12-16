// Speech is controlled per device. Only local English synthesis and bundled clips are used.
export const greetings=Object.freeze({
  Midge:'I clap for a living.',
  Hector:'I distrust the butter.',
  Pixel:'I can hear a crooked note.',
  Lulu:'Even my silence has vibrato.',
  Dizzy:'I object to the next question.',
  Moss:'If I whisper, the walls lean in.',
  Moth:'Welcome. I have a role for you.',
  Coil:'The plot just thickened.',
  Velvet:'Let me hear your smallest hum.'
})

// Local voice slot, pitch, rate, then the playback speed for shared recordings.
// Individual greetings and desk lines are already voiced in character.
const personas={
 Midge:[0,1.26,1.15,1.13], Hector:[1,.70,.86,.86], Pixel:[2,1.42,1.12,1.20],
 Lulu:[3,1.16,.86,1.05], Dizzy:[4,1.07,1.23,1.09], Moss:[5,.84,.91,.93],
 Moth:[6,1.09,1.01,1.02], Coil:[7,.89,1.07,.98], Velvet:[8,.74,.91,.90]
}
let recordings
async function bank(){
 if(!recordings){
  recordings=Promise.all([import('./voice-index.js'),fetch(new URL('./voices.mp3',import.meta.url)).then(r=>{
    if(!r.ok)throw Error('Voice clips unavailable')
    return r.arrayBuffer()
  })]).catch(err=>{recordings=null;throw err})
 }
 return recordings
}
function native(){
 try{
   if(typeof SpeechSynthesisUtterance!=='function')return []
   return window.speechSynthesis.getVoices().filter(v=>v.localService===true&&/^en(?:[-_]|$)/i.test(v.lang))
 }catch{return []}
}
// Mouth opening follows the real envelope of the clip wherever available.
function envelope(buffer){
 const data=buffer.getChannelData(0), step=Math.floor(buffer.sampleRate/25), levels=[]
 for(let i=0;i<data.length;i+=step){
  let sum=0
  for(let j=i;j<Math.min(i+step,data.length);j++)sum+=data[j]*data[j]
  levels.push(Math.min(1,Math.sqrt(sum/step)*9))
 }
 return levels
}
function animate(el,rate,buffer){
 el?.classList.add('is-speaking')
 const lip=el?.querySelector('[data-mouth]')
 if(!lip?.animate||window.matchMedia('(prefers-reduced-motion: reduce)').matches)return
 const kind=lip.dataset.mouth
 const levels=buffer?envelope(buffer):[.15,.92,.53,.07,.76,.55,1,.28,.09,.61,.85,.22,.15]
 const frames=levels.map(q=>{
   let y=.35+q*1.09,down=0
   if(kind==='jaw'||kind==='aria'){y=.52+q*.62;down=1.8*q}
   if(kind==='moustache'){y=.8+.48*q;down=-4*q}
   if(kind==='lips'||kind==='microphone')y=.43+q*1.32
   if(kind==='smirk')y=.68+q*.55
   return {transform:'translateY('+down+'px) scale('+(1.04-.11*q)+','+y+')'}
 })
 lip.style.transformBox='fill-box';lip.style.transformOrigin='50% 25%'
 return lip.animate(frames,{duration:(buffer?buffer.duration*1000:820)/rate,iterations:buffer?1:Infinity})
}

export class Voices {
 constructor(){
   this.enabled=false
   this.current=null
   this.queue=[]
   this.seen=new Set()
   native() // Prompt browsers that populate the device voice list asynchronously.
 }
 get available(){return native().length>0}
 enable(on){
   this.enabled=!!on
   if(!on){this.stop();return false}
   // Prime on a deliberate user gesture. No microphone access or uploads.
   try{
     const Audio=window.AudioContext||window.webkitAudioContext
     if(Audio)this.context??=new Audio()
     if(this.context?.state==='suspended')this.ready=this.context.resume().catch(()=>{})
   }catch{}
   return this.available
 }
 speak({id,name,text,el,avatar}){
   if(!this.enabled||typeof text!=='string'||!text.trim())return false
   text=text.trim().slice(0,400)
   const key=JSON.stringify([id,name,text])
   if(this.seen.has(key))return false
   this.seen.add(key)
   if(this.seen.size>64)this.seen.delete(this.seen.values().next().value)
   if(this.queue.length>=5)this.queue.shift()
   this.queue.push({name,text,el,avatar,queuedAt:Date.now()})
   this.next()
   return true
 }
 stop(){
   this.queue.length=0
   this.seen.clear()
   if(this.current)this.finish(this.current,true)
 }
 finish(job,cancel=false){
   if(this.current!==job)return
   this.current=null
   clearTimeout(job.timer)
   job.el?.classList.remove('is-speaking')
   job.anim?.cancel()
   if(job.u){
     job.u.onstart=job.u.onend=job.u.onerror=job.u.onboundary=null
     if(cancel)window.speechSynthesis?.cancel()
   }
   if(job.node){
     job.node.onended=null
     if(cancel)try{job.node.stop()}catch{}
     job.node.disconnect()
   }
   this.next()
 }
 next(){
   if(this.current||!this.enabled)return
   let job
   do{job=this.queue.shift()}while(job&&(Date.now()-job.queuedAt>8500||job.el?.isConnected===false))
   if(!job)return
   this.current=job
   const options=native()
   const [slot,pitch,rate,speed]=Object.hasOwn(personas,job.name)?personas[job.name]:[job.avatar||0,1,1,1]
   const fallback=()=>{
     if(this.current!==job||job.fallback)return
     job.fallback=true
     clearTimeout(job.timer)
     if(job.u){
       job.u.onstart=job.u.onend=job.u.onerror=job.u.onboundary=null
       job.u=null
       window.speechSynthesis?.cancel()
     }
     this.recorded(job,speed)
   }
   if(!options.length)return fallback()
   try{
     const u=job.u=new SpeechSynthesisUtterance(job.text)
     u.voice=options[slot%options.length];u.lang=u.voice.lang
     u.pitch=pitch;u.rate=rate;u.volume=.86
     u.onstart=()=>{
       if(this.current!==job||job.fallback||job.started)return
       job.started=true
       clearTimeout(job.timer)
       job.anim=animate(job.el,rate)
       job.timer=setTimeout(()=>this.finish(job,true),Math.min(23000,3500+job.text.length*130))
     }
     u.onboundary=()=>{
       if(job.anim&&job.anim.currentTime%500>170)job.anim.currentTime=0
     }
     u.onend=()=>this.finish(job)
     u.onerror=()=>job.started?this.finish(job):fallback()
     job.timer=setTimeout(fallback,2000)
     window.speechSynthesis.speak(u)
   }catch{fallback()}
 }
 async recorded(job,speed){
   // The local bank contains authored lines only. Never substitute unrelated
   // words for an unrecorded line. It stays visible in the caption track.
   job.timer=setTimeout(()=>this.finish(job,true),5500)
   const ctx=this.context
   try{
     if(ctx?.state==='suspended'&&this.ready)await this.ready
     if(this.current!==job)return
     if(!ctx||ctx.state!=='running')throw Error('Captions')
     const [{clips},bytes]=await bank()
     if(this.current!==job)return
     const clip=Object.hasOwn(clips,job.text)?clips[job.text]:null
     if(!clip)throw Error('Captions')
     const [start,end,actor]=clip
     const buffer=await ctx.decodeAudioData(bytes.slice(start,end))
     if(this.current!==job)return
     const node=job.node=ctx.createBufferSource(),gain=ctx.createGain()
     const rate=actor?1:speed
     node.buffer=buffer;node.playbackRate.value=rate;gain.gain.value=.88
     node.connect(gain);gain.connect(ctx.destination)
     node.onended=()=>this.finish(job)
     node.start()
     job.anim=animate(job.el,rate,buffer)
     clearTimeout(job.timer)
     job.timer=setTimeout(()=>this.finish(job,true),1000+1000*buffer.duration/rate)
   }catch{
     if(this.current!==job)return
     clearTimeout(job.timer)
     job.anim=animate(job.el,speed)
     job.timer=setTimeout(()=>this.finish(job),Math.min(3500,750+job.text.length*35))
   }
 }
}
