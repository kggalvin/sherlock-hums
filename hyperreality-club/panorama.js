// Angles are clockwise from twelve. Lengths in plan are in circle radii.
// near and far are percentages of the diameter at the two tangent lines.
export const wrap = a => ((a % 360) + 360) % 360
export const signed = a => wrap(a + 180) - 180
const deg = Math.PI / 180
export const symbolAt = angle => Math.floor(wrap(angle + 22.5) / 45)
export const seatNumber = n => String(n).padStart(2,'0')
export const unit = a => ({ x:Math.sin(a * deg), y:-Math.cos(a * deg) })

// The very same edge functions drive the overhead projection and the
// intersection of the viewing rays with the opposite wall.
export function frustum({angle, near=0, far=75}) {
  const eye = unit(angle)
  const a = near / 100, b = far / 100
  const halfWidth = depth => a + (b - a) * depth / 2
  const depth = p => 1 - p.x * eye.x - p.y * eye.y
  const offset = p => p.x * eye.y - p.y * eye.x
  // For a wall point d degrees from the opposite chair, depth=1+cos(d),
  // offset=sin(d). Solve offset=halfWidth(depth) using t=tan(d/2).
  // The first solution bounds the far arc. A wide near edge may also
  // intersect the wall beside the viewer; that arc is behind the frame.
  const span = 2 * Math.atan(b / (1 + Math.sqrt(Math.max(0,1-a*b)))) / deg
  const relative = bearing => signed(bearing - angle - 180)
  return {
    eye, depth, halfWidth, offset, span, relative,
    contains: bearing => Math.abs(relative(bearing)) <= span + 1e-6,
    // Horizontal coordinate in the forward frame, -1 at left to +1 at right.
    project: bearing => {
      const angle = relative(bearing)*deg
      return Math.sin(angle)/halfWidth(1 + Math.cos(angle))
    },
    sides: [depth, p=>halfWidth(depth(p))-offset(p), p=>halfWidth(depth(p))+offset(p)]
  }
}
export function canSeePanel(viewer, guest) {
  const frame = frustum(viewer)
  const bay = symbolAt(guest.angle)
  return bay !== symbolAt(viewer.angle) && frame.contains(guest.angle) && frame.contains(bay*45)
}
// Equal parts on a painter's colour wheel. The primaries red, yellow and
// blue are 120 degrees apart. Their midpoints are orange, green and violet.
// Computing a colour from a *set* makes it independent of painting order.
const pigments = [120,240,0,206,282,56,332,158]
const wheel = [
  [255,63,69], [255,101,47], [255,151,25], [255,192,13],
  [255,220,6], [156,216,32], [42,197,92], [33,195,183],
  [48,121,255], [111,86,242], [175,76,223], [244,73,158]
]
const mixes = new Map()
export function mix(mask) {
  if (mixes.has(mask)) return mixes.get(mask)
  let x=0, y=0, n=0
  pigments.forEach((h,i)=>{
    if (mask & (1<<i)) { x+=Math.cos(h*deg); y+=Math.sin(h*deg); n++ }
  })
  if (!n) return {fill:'white',rgb:[255,255,255]}
  const hue = wrap(Math.atan2(y,x)/deg)/30
  const k = Math.floor(hue)%12, t=hue-Math.floor(hue)
  const strength = Math.min(1, Math.hypot(x,y) / Math.sqrt(n*.53))
  const alpha = 1 - .58**n
  const rgb = wheel[k].map((c,i)=>{
    const value = c + t*(wheel[(k+1)%12][i]-c)
    return Math.round(value*strength + (1-strength)*[125,130,140][i])
  })
  const onWhite = rgb.map(c=>Math.round(c*alpha + (1-alpha)*255))
  const color = {rgb,fill:'rgb('+onWhite.join(',')+')'}
  mixes.set(mask,color)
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
  const stamp=[w,h,dpr,radius,...players.flatMap(p=>[p.angle,p.near,p.far])].join('/')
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
  for (const [i,seat] of players.entries()) {
    const {sides}=frustum(seat), bit=1<<i
    for (let j=0;j<bit;j++) {
      const poly=polys[bit+j]=sides.reduce(clip,polys[j])
      if(poly.length<3) continue
      g.beginPath()
      g.moveTo(poly[0].x,poly[0].y)
      for(let p=1;p<poly.length;p++)g.lineTo(poly[p].x,poly[p].y)
      g.closePath()
      g.fillStyle=mix(bit+j).fill
      g.fill()
    }
  }
  g.lineWidth=1/radius
  g.strokeStyle='rgba(33,33,33,.62)'
  g.beginPath();g.arc(0,0,1,0,2*Math.PI);g.stroke()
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
