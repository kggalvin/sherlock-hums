// These scopes only read samples already present at an endpoint. Neither
// audio nor meter data is sent to the other occupants of the room.
class Input {
  set(ctx, stream) {
    const track=stream?.getAudioTracks().find(t=>t.enabled && t.readyState==='live')
    if(this.track===track && this.analyser?.context===ctx)return
    this.source?.disconnect()
    this.track=this.source=this.analyser=null
    if(!ctx || !track)return
    try {
      this.analyser=ctx.createAnalyser()
      this.analyser.fftSize=1024
      this.source=ctx.createMediaStreamSource(new MediaStream([track]))
      this.source.connect(this.analyser)
      this.track=track
    } catch { this.analyser=null }
  }
  sample(samples){
    if(!this.analyser||!this.track.enabled||this.track.muted||this.track.readyState!=='live')samples.fill(0)
    else this.analyser.getFloatTimeDomainData(samples)
  }
}

// Both traces start at their own speaker. The signed peaks shape the line
// and each matching block's RMS travels with it as colour.
const BLOCK=6, FRAMES=30, STEPS=BLOCK*FRAMES
class Signal {
  raw=new Float32Array(512)
  trace=new Float32Array(STEPS)
  power=new Float32Array(FRAMES)
  clear(){
    this.trace.fill(0)
    this.power.fill(0)
  }
  push(){
    const {trace,raw,power}=this
    trace.copyWithin(BLOCK,0,STEPS-BLOCK)
    power.copyWithin(1,0,FRAMES-1)
    let energy=0
    for(let i=0;i<BLOCK;i++){
      let peak=0
      const stop=Math.floor((i+1)*raw.length/BLOCK)
      for(let j=Math.floor(i*raw.length/BLOCK);j<stop;j++){
        energy+=raw[j]*raw[j]
        if(Math.abs(raw[j])>Math.abs(peak))peak=raw[j]
      }
      trace[BLOCK-1-i]=Math.abs(peak)<.008?0:Math.tanh(peak*2.5)
    }
    const rms=Math.sqrt(energy/raw.length)
    power[0]=rms<.004?0:rms
  }
}

const inks=[[53,27,236],[107,14,247],[206,0,192],[252,16,91],[255,94,0]]
const colours=Array.from({length:101},(_,i)=>{
  const v=i/25,k=Math.min(3,Math.floor(v))
  const rgb=inks[k].map((c,j)=>Math.round(c+(inks[k+1][j]-c)*(v-k)))
  return 'rgb('+rgb.join(',')+')'
})

// Parameterise the arc along its chord. Adjacent labels bow inward. When
// the seats cross a diameter, a shallow S bend avoids a sudden side flip.
function arc(a,b,w,h,across,order,mine){
  const dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy)||1
  const nx=-dy/d,ny=dx/d,m=Math.min(w,h)
  const inward=((w/2-a.x)*nx+(h/2-a.y)*ny)/m
  const side=across?(mine?1:Math.sign(dx)||1):Math.tanh((inward+order*.08)/.036)
  const bend=across?Math.min(d*.16,m*.075):Math.min(12+d*.27,m*.073)
  const wave=Math.min(d*.115,m*.023,22)
  // Subsample short links by an exact divisor of a moving PCM block.
  const stride=d>600?1:d>310?2:d>175?3:6
  const points=[]
  for(let k=0;k<=STEPS;k+=stride){
    const t=k/STEPS
    const offset=4*t*(1-t)*bend*(side+(1-side*side)*(2*t-1)*1.45)
    const envelope=Math.min(1,t*8,(1-t)*8)
    points.push({x:a.x+dx*t+nx*offset,y:a.y+dy*t+ny*offset,
      vx:nx*wave*envelope,vy:ny*wave*envelope})
  }
  return {a,b,points,stride,mine}
}

// Draw a single continuous path. A moving average of adjacent points rounds
// the waveform without creating a separate baseline underneath it.
function stroke(g,link,outgoing,incoming){
  const {a,b,points,stride,mine}=link
  let x=a.x,y=a.y
  g.beginPath()
  g.moveTo(x,y)
  for(let i=1;i<points.length-1;i++){
    const p=points[i]
    let value=0
    if(mine){
      let peak=0
      for(let j=i*stride;j<(i+1)*stride;j++){
        const sample=outgoing.trace[j]+incoming.trace[STEPS-1-j]
        value+=sample
        if(Math.abs(sample)>Math.abs(peak))peak=sample
      }
      // Keep brief consonants while softening the jumps between peaks.
      value=Math.max(-1,Math.min(1,.55*peak+.45*value/stride))
    }
    const px=p.x+p.vx*value,py=p.y+p.vy*value
    g.quadraticCurveTo(x,y,(x+px)/2,(y+py)/2)
    x=px;y=py
  }
  g.quadraticCurveTo(x,y,b.x,b.y)
  g.stroke()
}

export class Tubes {
  constructor(canvas,voice){
    this.canvas=canvas
    this.voice=voice
    this.local=new Input()
    this.remote=new Input()
    this.outgoing=new Signal()
    this.incoming=new Signal()
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)')
    this.reduced.addEventListener('change',this.motion)
  }
  set(s,anchors,w,h,across){
    const dpr=Math.min(devicePixelRatio||1,2)
    const c=this.canvas
    if(c.width!==Math.round(w*dpr))c.width=Math.round(w*dpr)
    if(c.height!==Math.round(h*dpr))c.height=Math.round(h*dpr)
    this.g=c.getContext('2d')
    this.g.setTransform(dpr,0,0,dpr,0,0)
    this.w=w;this.h=h
    const me=s.players.find(p=>p.id===s.me)
    const them=s.players.find(p=>p.id===s.pair)
    if(this.partner!==s.pair){
      this.partner=s.pair
      this.outgoing.clear()
      this.incoming.clear()
    }
    this.agent=them?.bot
    const ctx=this.voice?.audio
    this.local.set(ctx,them&&me.stream)
    this.remote.set(ctx,this.agent?null:them?.stream)
    this.links=[]
    // Bystanders see a static connection only when both ends are in view.
    for(const q of s.players){
      if(!q.pair||q.id===s.me||q.pair===s.me||q.id>q.pair)continue
      const a=anchors.get(q.id),b=anchors.get(q.pair)
      const peer=s.players.find(p=>p.id===q.pair)
      if(a&&b&&peer)this.links.push(arc(a,b,w,h,across,q.number<peer.number?1:-1,false))
    }
    if(them){
      const a=across?{x:w/2,y:h+3}:anchors.get(me.id)
      const b=anchors.get(them.id)
      if(a&&b)this.links.push(arc(a,b,w,h,across,me.number<them.number?1:-1,true))
    }
    this.motion()
  }
  motion=()=>{
    if(!this.g)return
    if(!this.partner||this.reduced.matches){
      cancelAnimationFrame(this.frame)
      this.frame=null
      this.outgoing.clear()
      this.incoming.clear()
    }else if(!this.frame)this.frame=requestAnimationFrame(this.tick)
    this.draw()
  }
  tick=now=>{
    if(!this.partner)return
    this.frame=requestAnimationFrame(this.tick)
    if(now-(this.last||0)<15)return
    if(now-this.last>350){
      this.outgoing.clear()
      this.incoming.clear()
    }
    this.last=now
    this.local.sample(this.outgoing.raw)
    if(this.agent&&this.voice?.sample)this.voice.sample(this.incoming.raw)
    else this.remote.sample(this.incoming.raw)
    this.outgoing.push()
    this.incoming.push()
    const active=this.incoming.trace.some(Boolean)||this.outgoing.trace.some(Boolean)
    if(active||this.active)this.draw()
    this.active=active
  }
  tint({a,b}){
    const gradient=this.g.createLinearGradient(a.x,a.y,b.x,b.y)
    for(let i=0;i<FRAMES;i++){
      const rms=Math.hypot(this.outgoing.power[i],this.incoming.power[FRAMES-1-i])
      const level=Math.min(1,(rms*5)**.78)
      gradient.addColorStop(i/(FRAMES-1),colours[Math.round(100*level)])
    }
    return gradient
  }
  draw(){
    const {g,w,h}=this
    g.clearRect(0,0,w,h)
    g.lineCap=g.lineJoin='round'
    const weight=Math.min(3,Math.max(2.15,Math.min(w,h)*.0036))
    for(const link of this.links){
      g.lineWidth=link.mine?weight:1.5
      g.strokeStyle=link.mine?this.tint(link):'rgba(64,49,156,.52)'
      stroke(g,link,this.outgoing,this.incoming)
    }
  }
  close(){
    cancelAnimationFrame(this.frame)
    this.reduced.removeEventListener('change',this.motion)
    this.local.set(null);this.remote.set(null)
  }
}
