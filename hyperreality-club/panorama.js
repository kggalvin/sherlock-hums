// Angles are clockwise from twelve. Lengths in plan are in circle radii.
// Near and Far are percentages of the diameter at the near plane and opposite seat.
export const wrap = a => ((a % 360) + 360) % 360
export const signed = a => wrap(a + 180) - 180
const deg = Math.PI / 180
export const symbolAt = angle => Math.floor(wrap(angle + 22.5) / 45)
export const seatNumber = n => String(n)
export const unit = a => ({ x:Math.sin(a * deg), y:-Math.cos(a * deg) })

// Leave the tips inside the viewport, including the two vertical seats.
export const trackRadius=.335
const extension=.15/trackRadius

// The very same edge functions drive the overhead projection and the
// intersection of the viewing rays with the opposite wall.
export function frustum({angle, near=0, far=75}) {
  const eye = unit(angle)
  const a = near / 100, b = far / 100
  // Move the near plane behind the head. A ray is tangent to the track
  // at halfWidth(0)*b = 1. Stay just inside that limit for wide lenses.
  const maxReach=b>1?2*(1-a*b)/(b*b-1):Infinity
  const reach=Math.min(extension,.9975*maxReach)
  const halfWidth = depth => a + (b - a) * (depth + reach) / (2 + reach)
  const depth = p => 1 - p.x * eye.x - p.y * eye.y
  const offset = p => p.x * eye.y - p.y * eye.x
  // For a wall point d degrees from the opposite chair, depth=1+cos(d),
  // offset=sin(d). Solve offset=halfWidth(depth) using t=tan(d/2).
  // The first solution bounds the far arc. A wide near edge may also
  // intersect the wall beside the viewer; that arc is behind the frame.
  const span = 2 * Math.atan(b / (1 + Math.sqrt(Math.max(0,1-halfWidth(0)*b)))) / deg
  const relative = bearing => signed(bearing - angle - 180)
  return {
    eye, depth, halfWidth, offset, span, relative, reach,
    contains: bearing => Math.abs(relative(bearing)) <= span + 1e-6,
    // Horizontal coordinate in the forward frame, -1 at left to +1 at right.
    project: bearing => {
      const angle = relative(bearing)*deg
      return Math.sin(angle)/halfWidth(1 + Math.cos(angle))
    },
    sides: [p=>depth(p)+reach, p=>halfWidth(depth(p))-offset(p), p=>halfWidth(depth(p))+offset(p)]
  }
}
export function canSeePanel(viewer, guest) {
  const frame = frustum(viewer)
  const bay = symbolAt(guest.angle)
  return bay !== symbolAt(viewer.angle) && frame.contains(guest.angle) && frame.contains(bay*45)
}
// Coloured lights. Add energies per channel in linear space, then
// compress the highlights and balance white against the full cast.
// Unlike source-over painting, the result is independent of drawing order.
const lights=[
  [255,202,3],[36,103,255],[255,36,78],[0,206,160],
  [159,65,255],[255,106,16],[0,185,253],[249,49,166]
]
const powers=lights.map(c=>c.map(v=>(v/255)**2))
const energy=Array.from({length:256},(_,mask)=>[0,1,2].map(k=>
  powers.reduce((sum,p,i)=>sum+((mask&(1<<i))?p[k]:0),0)))
const white={rgb:[255,255,255],fill:'white'}
const mixes=new Map()
const expose=x=>-Math.expm1(-2*x)
export function mix(mask,all=255) {
  if(!mask)return white
  if(!(all&(all-1)))all=255 // A lone light retains its colour.
  if(mask===all)return white
  const key=(all<<8)|mask
  if(mixes.has(key))return mixes.get(key)
  const rgb=energy[mask].map((v,k)=>{
    const total=energy[all][k]
    const ratio=total?expose(v)/expose(total):0
    return Math.round(255*(.16+.84*Math.sqrt(ratio)))
  })
  const color={rgb,fill:'rgb('+rgb.join(',')+')'}
  mixes.set(key,color)
  return color
}

// Clip convex cells analytically. Each intersection is drawn after its
// constituent fields. At eight seats there are at most 255 tiny polygons.
function clip(poly, side) {
  const out=[]
  let a=poly.at(-1)
  if(!a) return out
  let da=side(a)
  for(const b of poly) {
    const db=side(b)
    if ((da<0)!==(db<0)) {
      const t=da/(da-db)
      out.push({x:a.x+(b.x-a.x)*t, y:a.y+(b.y-a.y)*t})
    }
    if (db>=0) out.push(b)
    a=b; da=db
  }
  return out
}
export function drawFields(canvas,players,radius) {
  const w=canvas.clientWidth, h=canvas.clientHeight
  const dpr=Math.min(2,window.devicePixelRatio||1)
  const seats=[...players].sort((a,b)=>a.number-b.number)
  const all=(1<<seats.length)-1
  const stamp=[w,h,dpr,radius,...seats.flatMap(p=>[p.angle,p.near,p.far])].join('/')
  if(canvas.dataset.frame===stamp || !w || !h) return
  canvas.dataset.frame=stamp
  if(canvas.width!==Math.round(w*dpr)) canvas.width=Math.round(w*dpr)
  if(canvas.height!==Math.round(h*dpr)) canvas.height=Math.round(h*dpr)
  const g=canvas.getContext('2d')
  g.setTransform(1,0,0,1,0,0)
  g.fillStyle='white'
  g.fillRect(0,0,canvas.width,canvas.height)
  g.setTransform(dpr*radius,0,0,dpr*radius,canvas.width/2,canvas.height/2)
  const X=(w/2+1)/radius, Y=(h/2+1)/radius
  const polys=[[{x:-X,y:-Y},{x:X,y:-Y},{x:X,y:Y},{x:-X,y:Y}]]
  for (const [i,seat] of seats.entries()) {
    const {sides}=frustum(seat), bit=1<<i
    for (let j=0;j<bit;j++) {
      const poly=polys[bit+j]=sides.reduce(clip,polys[j])
      if(poly.length<3) continue
      g.beginPath()
      g.moveTo(poly[0].x,poly[0].y)
      for(let p=1;p<poly.length;p++)g.lineTo(poly[p].x,poly[p].y)
      g.closePath()
      g.fillStyle=mix(bit+j,all).fill
      g.fill()
    }
  }
  // Mark the tip itself even when a second beam crosses it at full white.
  for(const [i,seat] of seats.entries()){
    const {reach,halfWidth}=frustum(seat)
    const length=Math.min(.21,reach)
    const a=halfWidth(-reach),b=halfWidth(length-reach)
    if(length<=0)continue
    g.save()
    g.globalAlpha=Math.max(0,1-a/.2)
    g.rotate(seat.angle*deg)
    g.translate(0,-1-reach)
    const color=lights[i].join(',')
    const tip=g.createLinearGradient(0,0,0,length)
    tip.addColorStop(0,'rgb('+color+')')
    tip.addColorStop(1,'rgba('+color+',0)')
    g.fillStyle=tip
    g.beginPath()
    g.moveTo(-a,0);g.lineTo(a,0);g.lineTo(b,length);g.lineTo(-b,length);g.closePath()
    g.fill()
    g.restore()
  }
}

export const symbols=['Moon','Star','Eye','Key','Flame','Heart','Crown','Spiral']
const glyphs=[
  'M13 2a10 10 0 1 0 9 13A9 9 0 0 1 13 2Z',
  'M12 2l3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5 1.2-7-5-5 7-1Z',
  'M1 12q11-16 22 0Q12 28 1 12ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  'M12 11a5 5 0 1 1 1 1L4 21M8 17l3 3M5 20l2 2',
  'M12 2c8 6 10 12 7 16a8.4 8.4 0 0 1-14-1q-2-4 2-10l2 5q4-4 3-10ZM12 13q-6 9 0 9t0-9',
  'M12 21C9 18 2 14 2 8a5.5 5.5 0 0 1 10-3 5.5 5.5 0 0 1 10 3c0 6-7 10-10 13Z',
  'M2 6l5 5 5-8 5 8 5-5-3 11H5ZM5 21h14',
  'M12 12c2-2 4 3 0 4-6 1-8-9 0-10 11-1 12 16-1 16A10 10 0 0 1 13 2'
]
export function symbol(i) {
  return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"><path d="'+glyphs[i]+'"/></svg>'
}
