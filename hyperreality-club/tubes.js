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
    if(!this.analyser||this.track.muted||this.track.readyState!=='live')samples.fill(0)
    else this.analyser.getFloatTimeDomainData(samples)
  }
}

// A short rolling trace in each direction. Each frame advances a block of
// signed PCM peaks. Silence gives an exactly straight centreline.
const BLOCK=6, STEPS=180
class Signal {
  raw=new Float32Array(512)
  trace=new Float32Array(STEPS)
  push(){
    const {trace,raw}=this
    trace.copyWithin(BLOCK,0,STEPS-BLOCK)
    for(let i=0;i<BLOCK;i++){
      let peak=0
      const stop=Math.floor((i+1)*raw.length/BLOCK)
      for(let j=Math.floor(i*raw.length/BLOCK);j<stop;j++)
        if(Math.abs(raw[j])>Math.abs(peak))peak=raw[j]
      trace[BLOCK-1-i]=Math.abs(peak)<.008?0:Math.tanh(peak*3.2)
    }
  }
}

// A rounded bend inside the centre. Even neighbouring seats pass through
// the central aperture, and both ends can rotate independently.
function path(a,b,c,r){
  const dir=p=>{
    const t=Math.min(.32,r*.9/(Math.hypot(p.x-c.x,p.y-c.y)||1))
    return {x:c.x+t*(p.x-c.x),y:c.y+t*(p.y-c.y)}
  }
  const l=dir(a),h=dir(b)
  const line=(a,b,t)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t})
  const points=[]
  for(let i=0;i<STEPS;i++){
    const t=i/(STEPS-1)
    if(t<.42)points.push(line(a,l,t/.42))
    else if(t>.58)points.push(line(h,b,(t-.58)/.42))
    else{
      const u=(t-.42)/.16
      points.push(line(line(l,c,u),line(c,h,u),u))
    }
  }
  return points
}

export class Tubes {
  constructor(canvas,voice){
    this.canvas=canvas
    this.voice=voice
    this.local=new Input()
    this.remote=new Input()
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)')
  }
  set(s,anchors,w,h,across){
    const dpr=Math.min(devicePixelRatio||1,2),m=Math.min(w,h)
    const c=this.canvas
    if(c.width!==Math.round(w*dpr))c.width=Math.round(w*dpr)
    if(c.height!==Math.round(h*dpr))c.height=Math.round(h*dpr)
    this.g=c.getContext('2d')
    this.g.setTransform(dpr,0,0,dpr,0,0)
    const hub={x:w/2,y:h*(across?.805:.5)}
    const r=Math.max(16,m*.047)
    Object.assign(this,{hub,w,h,r,across})
    const me=s.players.find(p=>p.id===s.me)
    const them=s.players.find(p=>p.id===s.pair)
    if(this.partner!==s.pair){
      this.partner=s.pair
      this.outgoing=new Signal()
      this.incoming=new Signal()
    }
    this.agent=them?.bot
    const ctx=this.voice?.audio
    this.local.set(ctx,them&&me.stream)
    this.remote.set(ctx,them?.stream)
    this.links=[]
    if(!across)for(const q of s.players){
      if(!q.pair||q.id===s.me||q.pair===s.me||q.id>q.pair)continue
      const a=anchors.get(q.id),b=anchors.get(q.pair)
      if(a&&b)this.links.push({points:path(a,b,hub,r)})
    }
    if(them){
      const a=across?{x:w/2,y:h+3}:anchors.get(me.id)
      // An out-of-frame partner can still be heard, but remains unseen.
      const b=anchors.get(them.id)||(across?hub:null)
      if(a&&b)this.links.push({points:path(a,b,hub,r),mine:true})
    }
    this.draw()
    if(!them||this.reduced.matches){
      cancelAnimationFrame(this.frame)
      this.frame=null
    }else if(!this.frame)this.frame=requestAnimationFrame(this.tick)
  }
  tick=now=>{
    if(!this.partner)return
    this.frame=requestAnimationFrame(this.tick)
    if(now-(this.last||0)<15)return
    if(now-this.last>350){
      this.outgoing.trace.fill(0)
      this.incoming.trace.fill(0)
    }
    this.last=now
    this.local.sample(this.outgoing.raw)
    if(this.agent)this.voice?.sample?.(this.incoming.raw)
    else this.remote.sample(this.incoming.raw)
    this.outgoing.push()
    this.incoming.push()
    this.draw()
  }
  draw(){
    const {g,hub,r,w,h}=this
    g.clearRect(0,0,w,h)
    if(!this.across||this.partner){
      g.beginPath()
      g.arc(hub.x,hub.y,r,0,Math.PI*2)
      g.fillStyle='rgba(255,255,255,.44)';g.fill()
      g.strokeStyle='rgba(30,30,30,.53)';g.lineWidth=1;g.stroke()
    }
    const size=Math.min(24,Math.max(12,r*.6))
    g.lineCap=g.lineJoin='round'
    for(const {points,mine} of this.links){
      g.beginPath()
      for(const p of points)g.lineTo(p.x,p.y)
      g.strokeStyle=mine?'#242424':'#505050a8';g.lineWidth=size+2;g.stroke()
      g.strokeStyle=mine?'#fafafa':'#ddd';g.lineWidth=size;g.stroke()
      g.beginPath()
      for(let i=0;i<STEPS;i++){
        const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(STEPS-1,i+1)]
        const dx=b.x-a.x,dy=b.y-a.y
        const v=mine?this.outgoing.trace[i]+this.incoming.trace[STEPS-1-i]:0
        const gain=size*.43*Math.max(-1,Math.min(1,v))/(Math.hypot(dx,dy)||1)
        g.lineTo(p.x-gain*dy,p.y+gain*dx)
      }
      g.strokeStyle=mine?'#202020':'#999';g.lineWidth=mine?1.65:1;g.stroke()
    }
  }
  close(){
    cancelAnimationFrame(this.frame)
    this.local.set(null);this.remote.set(null)
  }
}
