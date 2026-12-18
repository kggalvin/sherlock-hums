export const symbols=['Moon','Star','Eye','Key','Flame','Heart','Crown','Spiral']
const glyphs=[
'M76 73C32 75 25 35 54 10A41 41 0 1 0 91 57Q86 69 76 73ZM74 18L79 31L92 36L79 41L74 55L69 41L55 36L69 31Z',
'M50 4L63 34L96 36L71 58L79 91L50 73L21 91L29 58L4 36L37 34Z',
'M2 50Q50 -13 98 50Q50 113 2 50ZM15 50Q50 95 85 50Q50 5 15 50ZM70 50A20 20 0 1 1 30 50A20 20 0 1 1 70 50M60 44A6 6 0 1 0 48 44A6 6 0 1 0 60 44',
'M35 56A25 25 0 1 1 46 66L21 92L8 79ZM66 22A13 13 0 1 0 66 48A13 13 0 1 0 66 22Z',
'M47 94C4 76 14 45 34 33Q25 50 39 55Q61 39 46 6Q72 20 67 46Q79 41 78 30C104 70 68 91 55 94Q69 80 51 55Q48 68 40 73Q36 84 47 94',
'M50 91C43 83 5 59 5 34C5 8 35 3 50 26C65 3 95 8 95 34C95 59 57 83 50 91Z',
'M7 24L31 45L50 12L69 45L93 24L82 72H18ZM20 78H80V88H20ZM50 42L42 53L50 64L58 53Z',
'M54 51C60 35 39 33 34 47C29 65 50 76 64 66C85 51 70 20 48 20C19 20 8 53 24 73C46 99 89 84 93 48'
]
export function symbol(i){
 const spiral=i===7
 return `<svg viewBox="0 0 100 100" focusable="false" aria-hidden="true"><g fill="${spiral?'none':'currentColor'}" fill-rule="evenodd" stroke="${spiral?'currentColor':'none'}" stroke-width="11" stroke-linecap="round"><path d="${glyphs[i]||glyphs[0]}"/>${i===3?'<path d="M21 80L36 95L43 88L34 79L40 73L31 64Z"/>':''}</g></svg>`
}

// Each bay shares a horizon and spans 45 degrees. Columns hide the joins.
// The front rail is part of the same table as the plan view.
const each=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
function bay(k){
 const theme=['#146076','#295e72','#4d4072','#88466b','#8d4452','#4b4859','#23635d','#2d405b'][k]
 const seq=n=>Math.abs(Math.sin(n*197.94+k*174.76)*147.711)%1
 const towers=each(13,i=>{
   const x=i*19+7,h=32+Math.floor(155*seq(i+8))
   return `<g transform="translate(${x},${338-h})">
    <path d="M-6 ${h}V0H0V-12H5V-30H7V-12H12V0H17V${h}" fill="${i%2?'#182a40':'#26293e'}"/>
    <path d="M-6 ${h}V0H0V-12H5V-24" stroke="#e5996a" opacity=".5" fill="none" stroke-width="1.8"/>
    ${each(Math.floor(h/13),j=>`<path d="M0 ${4+j*12}v6m7 -6v6" stroke="${seq(i*j+4)>.7?'#fec17a':'#6f7477'}" opacity=".75" stroke-width="3"/>`)}</g>`
 })
 const drape=`<path d="M0 0H119Q69 14 43 85Q29 139 28 247Q34 335 43 395H0Z" fill="#541e36"/>
   <path d="M0 0H115C56 22 50 124 24 220Q13 148 0 0Z" fill="#943549"/>
   <path d="M0 0H42Q18 87 21 225L9 364L0 394Z" fill="#361833"/>
   <path d="M30 217Q29 99 79 19L100 0Q31 34 30 217Z" fill="#c45649"/>
   <path d="M6 211Q28 218 36 205L40 227L33 235L32 273L25 291L22 272L28 235L3 229Z" fill="#e2a351"/>
   <path d="M34 211Q39 33 123 0M2 219L33 223" stroke="#ffd17e" stroke-width="3" fill="none"/>
   <path d="M1 0H9V405H1Z" fill="#281d2a" stroke="#c78956" stroke-width="2"/>
   <path d="M18 12V165M18 133L30 155L17 192L7 155Z" fill="#ffdf8e" stroke="#bd753c" stroke-width="2"/>`
 return `<svg viewBox="0 0 240 420" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id="clubSky${k}" x2="0" y2="1"><stop stop-color="#0f1a35"/><stop offset=".54" stop-color="${theme}"/><stop offset=".79" stop-color="#e77859"/><stop offset="1" stop-color="#141529"/></linearGradient>
      <radialGradient id="clubLamp${k}"><stop stop-color="#ffd984" stop-opacity=".9"/><stop offset="1" stop-color="#ff8044" stop-opacity="0"/></radialGradient>
    </defs>
    <path d="M0 0H240V420H0Z" fill="url(#clubSky${k})"/>
    ${each(27,i=>`<circle cx="${30+seq(9+i)*180}" cy="${36+seq(i+3)*185}" r="${.6+seq(i+4)*1.25}" fill="#ffe6ba" opacity=".74"/>`)}
    ${towers}
    <path d="M9 343H231V420H9Z" fill="#142131"/>
    ${each(26,i=>`<path d="M${seq(i)*201},${344+seq(i+4)*44}h${3+seq(i+9)*54}" stroke="#ffc183" stroke-width="1.5" opacity=".35"/>`)}
    <path d="M26 343V122Q25 43 120 19Q216 43 214 122V343M0 314H240" stroke="#e9a857" stroke-width="4" opacity=".76" fill="none"/>
    <path d="M35 351V136Q41 51 120 32Q205 56 205 139V354" stroke="#371f2f" stroke-width="6" fill="none"/>
    <path d="M0 0H240V56L120 14L0 56Z" fill="#151729"/>
    ${drape}<g transform="translate(240 0) scale(-1 1)">${drape}</g>
    <ellipse cx="18" cy="154" rx="35" ry="88" fill="url(#clubLamp${k})"/>
    <ellipse cx="222" cy="154" rx="35" ry="88" fill="url(#clubLamp${k})"/>
    <path d="M0 391H240V420H0Z" fill="#522638" stroke="#cb883e" stroke-width="5"/>
    <path d="M0 387H240M0 400H240" stroke="#ffcf83" stroke-width="2"/>
   </svg>`
}
export function buildBays(wall){
 return symbols.map((name,k)=>{
   const panel=document.createElement('div')
   panel.className='hcBay'
   panel.innerHTML=bay(k)+'<div class="hcSigil"></div>'
   wall.append(panel)
   return {panel,emblem:panel.lastChild,name,k}
 })
}

export function engrave(field){
 const dpr=Math.min(2,devicePixelRatio||1)
 const W=field.clientWidth,H=field.clientHeight,S=Math.min(W,H)
 if(!S||field.width===Math.round(W*dpr)&&field.height===Math.round(H*dpr)&&field.dataset.drawn)return
 field.width=Math.round(W*dpr);field.height=Math.round(H*dpr);field.dataset.drawn='yes'
 const c=field.getContext('2d')
 const gradient=(g,stops)=>{stops.forEach(([n,color])=>g.addColorStop(n,color));return g}
 const radial=(r,stops)=>gradient(c.createRadialGradient(0,0,0,0,0,r),stops)
 const path=(d,stroke,width=1,fill)=>{
  const p=new Path2D(d)
  if(fill){c.fillStyle=fill;c.fill(p)}
  if(stroke){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}
 }
 const disk=(r,fill,outline,width=1)=>{
  c.beginPath();c.arc(0,0,r,0,Math.PI*2)
  if(fill){c.fillStyle=fill;c.fill()}
  if(outline){c.lineWidth=width;c.strokeStyle=outline;c.stroke()}
 }
 const fan=(n,f)=>{
   c.save()
   for(let i=0;i<n;i++){f(i);c.rotate(2*Math.PI/n)}
   c.restore()
 }
 const unit=dpr*S/1000
 c.setTransform(unit,0,0,unit,field.width/2,field.height/2)
 const dark='#0c1822',shine='#f9d690'
 const metal=gradient(c.createLinearGradient(-427,-344,405,382),[[0,'#45291b'],[.15,'#ffdf8d'],[.23,'#a66333'],[.47,'#ffd988'],[.54,'#7e4a30'],[.68,'#cf844c'],[.84,'#f6d783'],[1,'#4c231e']])
 c.fillStyle=radial(830,[[.38,'#535053'],[.66,'#242335'],[.96,'#0b111d']])
 c.fillRect(-3000,-3000,6000,6000)
 fan(32,i=>{
   path('M0 -365L-154 -1560H154Z','#c5944b39',2,i%2?'#160e213f':'#25424548')
   path('M0 -430L-40 -680L0 -760L40 -680Z M0 -459L-20 -670L0 -718L20 -670Z','#daaf6f2c',2)
   path('M0 -464L9 -504L0 -543L-9 -504Z',null,0,'#daa56445')
 })
 for(const r of [455,460,514,542,552,657,673,678])disk(r,null,'#dfb17534',2)
 disk(438,radial(438,[[.8,'#070710ef'],[1,'#07071000']]))
 disk(402,'#0a0d19')
 disk(396,metal)
 disk(390,'#251320')
 disk(387,radial(392,[[.7,'#151823'],[.91,'#522932'],[.98,'#813b28'],[1,'#c57d3c']]))
 disk(374,null,'#eca5568c',2)
 disk(367,metal)
 disk(361,'#101926')
 disk(353,radial(359,[[0,'#0b1e26'],[.4,'#145152'],[.66,'#155557'],[.87,'#0c3e43'],[1,'#03272d']]),'#ba8755',3)
 fan(24,i=>{
   path('M0 -340Q-25 -307 -40 -300Q-5 -276 0 -204Q5 -276 40 -300Q25 -307 0 -340Z','#bead6b53',1.4,i%3?'#53d5a30b':'#6ad9cf10')
   path('M-17 -306L0 -326L17 -306L0 -274Z M0 -290V-315','#d1b36365',1.7)
 })
 for(const r of [178,185,231,235,309,322,337])disk(r,null,'#daaf5e77',1.7)
 fan(160,i=>path(`M0 -186V-${i%5?192:199}`,i%5?'#e5c8807a':shine,1.6))
 fan(8,()=>{
    path('M0 -212L-8 -197L0 -179L8 -197Z','#fbdb91',1.4,'#204743')
    path('M-7 -313H7M0 -323V-303',metal,4)
 })
 disk(173,null,dark,7)
 disk(170,null,metal,2)
 disk(157,'#111d25',metal,5)
}
