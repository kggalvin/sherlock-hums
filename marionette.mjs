// A small planar string theatre. Dimensions are in millimetres on a 1 m stage.
// A rigid triangulated trunk, two-link limbs and five unilateral constraints.
// A thread pulls when taut. A slack one cannot push. Integrate at 120 Hz.
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
const joints=[[0,0],[-54,77],[54,77],[-33,205],[33,205],[-95,145],[95,145],[-135,208],[135,208],[-56,298],[56,298],[-69,407],[69,407]]
const hinges=[[1,5],[5,7],[2,6],[6,8],[3,9],[9,11],[4,10],[10,12]]
const pairs=[...hinges,[0,1],[0,2],[1,2],[1,3],[2,4],[3,4],[0,4],[0,3],[1,4],[2,3]]
const link=[7,9,0,10,8]
export class Puppet{
 constructor(x){
   this.nodes=joints.map(([a,b],i)=>({x:x+a,y:655+b,px:x+a,py:655+b,w:i===0?.6:i<5?.43:1}))
   this.bones=pairs.map(([a,b])=>[a,b,Math.hypot(joints[a][0]-joints[b][0],joints[a][1]-joints[b][1])])
   this.time=0
 }
 advance(dt,tips){
   this.time+=Math.min(.08,dt)
   if(!this.lines)this.lines=tips.map(([x,y],i)=>({x,y,n:link[i]}))
   while(this.time>=1/120){
     this.time-=1/120
     for(const p of this.nodes){
       const {x,y}=p
       p.x+=clamp(x-p.px,-9,9)*.984;p.y+=clamp(y-p.py,-9,9)*.984+.235
       p.px=x;p.py=y
     }
     for(const [i,l] of this.lines.entries()){
       l.x+=(tips[i][0]-l.x)*.19;l.y+=(tips[i][1]-l.y)*.19
       // A control bar takes up part of the travel to keep the cast below the hands.
       l.length=[592,620,286,620,592][i]+Math.max(0,345-l.y)*.53
     }
     for(let pass=0;pass<12;pass++){
       for(const l of this.lines){
         const p=this.nodes[l.n],dx=p.x-l.x,dy=p.y-l.y,d=Math.hypot(dx,dy)
         if(d>l.length){
           const k=(d-l.length)/d*.52
           p.x-=dx*k;p.y-=dy*k
         }
       }
       for(const [i,j,len] of this.bones){
         const a=this.nodes[i],b=this.nodes[j],dx=b.x-a.x,dy=b.y-a.y
         const d=Math.hypot(dx,dy)||1,k=(d-len)/(d*(a.w+b.w))
         a.x+=dx*k*a.w;a.y+=dy*k*a.w;b.x-=dx*k*b.w;b.y-=dy*k*b.w
       }
       for(const p of this.nodes){
         if(p.y>1110){p.y=1110;p.px=p.x+(p.px-p.x)*.55}
         p.x=clamp(p.x,20,980);p.y=Math.max(270,p.y)
       }
     }
   }
 }
}
const ink='#211c19',ivory='#fff6dc',gold='#d09538',red='#a6291a',blue='#193e50'
function pen(g){
 const path=(d,fill,stroke=ink,w=2.2)=>{
   const p=new Path2D(d)
   if(fill){g.fillStyle=fill;g.fill(p)}
   if(stroke){g.lineWidth=w;g.strokeStyle=stroke;g.stroke(p)}
 }
 const oval=(x,y,a,b,c=ink,s=ink,w=1.8)=>{
   g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2)
   if(c){g.fillStyle=c;g.fill()}
   if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke()}
 }
 return {path,oval}
}
function figure(g,p,m){
 const {path,oval}=pen(g),q=p.nodes,dye=m?blue:red
 const pivot=(a,b)=>{
   g.translate(a.x,a.y);g.rotate(Math.atan2(b.y-a.y,b.x-a.x)-Math.PI/2)
 }
 function pin(x,y){oval(x,y,8,8,gold);oval(x,y,3,3,ink)}
 function limb(i){
   const [u,v]=hinges[i],a=q[u],b=q[v],L=Math.hypot(a.x-b.x,a.y-b.y)
   g.save();pivot(a,b);g.scale(i%4<2?1:-1,L/100)
   const paint=i%2?i>=4?ink:ivory:dye
   path('M-9 0 Q-26 14 -13 50 L-8 96 Q0 109 9 96 L13 54 Q26 15 9 0Z',paint)
   for(let r=-2;r<=2;r++)path(`M${r*4} 7q${r*4} 17 0 51`,null,paint===ivory?gold:ivory,1)
   path('M-15 63H15L17 75H-17Z',gold)
   path('M-15 70H15',null,ink,1)
   if(i%2){
     if(i>=4)path('M10 98Q6 116 -19 116L-46 114Q-56 104 -30 101L-7 90Z',ink)
     else path('M7 94Q20 107 17 117L11 116Q9 137 -5 133L-10 106 -7 91Z',ivory)
   }
   pin(0,0);pin(0,100);g.restore()
 }
 for(const i of [4,5,6,7,0,2])limb(i)
 g.save();pivot(q[0],{x:(q[3].x+q[4].x)/2,y:(q[3].y+q[4].y)/2});if(m)g.scale(-1,1)
 path('M-55 78 Q-24 143 -61 220 Q-20 253 0 222 Q20 252 61 220 Q22 145 55 78Z',dye)
 for(let i=-4;i<=4;i++)path(`M${i*10} 91 Q${i*6} 160 ${i*12} 221`,null,gold,1.8)
 path('M-56 75L0 165 56 75 14 56 -17 56Z',ivory)
 for(let i=-7;i<=7;i++)path(`M${i*3} 61L${i*7.8} 91 0 131Z`,null,ink,1.1)
 path('M-37 158 Q0 178 37 158L38 179 Q0 193 -38 179Z',ink)
 oval(0,175,13,13,gold);pin(0,175)
 for(let x of [-53,53])pin(x,78)
 if(!m){
   // A commedia bird mask in a folded crimson hat.
   path('M-39 10Q-41 -35 7 -29Q52 -22 36 30L20 68 -23 72Z',ink)
   path('M-18 8Q33 -14 37 14L92 43 31 36 17 62 -11 60Z',ivory)
   path('M24 26L82 40M20 50L5 50',null,ink,2)
   oval(10,19,12,8);oval(14,18,3,3,gold)
   path('M-53 4L-77 -38Q-36 -29 -16 -56L4 -31 63 -38 38 -6Z',red)
   path('M-65 -26Q-10 3 53 -28L37 -9 -52 3Z',gold)
   for(let k=0;k<8;k++)path(`M-35 -19Q-100 -94 -104 ${k*8-29}Q-82 -83 -35 -19`,null,ink,1.4)
 }else{
   // The surveyor carries a small brass orrery above a carved moon.
   oval(0,17,46,50,gold)
   path('M42 -3Q-21 -27 -10 34Q-4 62 31 52Q-6 96 -41 42Q-66 -23 7 -39Z',blue)
   for(let j=0;j<14;j++){g.save();g.rotate(j*.32-2.5);path('M-3 -44L0 -66 4 -45',gold);g.restore()}
   path('M22 -5L57 28 28 31 37 46 17 58Q0 50 0 32Z',ivory)
   path('M-1 15Q13 4 28 14Q13 26 -1 15ZM20 40L35 39',ink)
   oval(18,14,3,3,ivory);oval(-29,17,7,7,ivory)
   oval(-19,-57,22,23,null,ink);oval(-19,-57,37,8,null,ink);oval(-19,-57,11,11,red)
 }
 g.restore()
 for(const i of [1,3])limb(i)
}
export class Theatre{
 cast=[new Puppet(250),new Puppet(750)]
 draw(g,hands,dt,inks){
   const {path,oval}=pen(g)
   g.lineJoin='round'
   path('M0 445H1000M0 450H1000M0 1129H1000',null,ink,1.5)
   for(let i=-28;i<=28;i++)path(`M${500+i*23} 1130L${500+i*43} 1200`,null,ink,1)
   for(let i=0;i<8;i++)path(`M0 ${1132+i*i*1.4}H1000`,null,ink,1)
   for(let side=0;side<2;side++){
     g.save();if(side){g.translate(1000,0);g.scale(-1,1)}
     path('M0 450H260Q141 542 47 805Q106 932 97 1128H0Z',ink)
     for(let i=0;i<23;i++)path(`M${i*11} 450Q${i*4} 577 ${i*2} 805 Q${i*4.6} 1000 ${i*4} 1125`,null,i%3?red:gold,1.7)
     path('M0 796L55 805V828L0 816Z',gold)
     g.restore()
     const tips=hands[side],d=this.cast[side]
     if(!tips)continue
     d.advance(dt,tips)
     oval(d.nodes[0].x,1132,110,9,'#22191830',null)
     for(const [i,[x,y]] of tips.entries()){
       const l=d.lines[i],p=d.nodes[l.n],slack=Math.max(0,l.length-Math.hypot(p.x-x,p.y-y))
       const s=`M${x} ${y} Q${(x+p.x)/2+slack*.25} ${(y+p.y)/2+slack*.6} ${p.x} ${p.y}`
       path(s,null,ivory,3.7);path(s,null,ink,1.65)
       oval(x,y,9,9,inks[side][i],ivory,2.5)
     }
     figure(g,d,side)
   }
 }
}
