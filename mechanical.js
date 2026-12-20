// An articulated engraving, seen from just above and facing the player's ear.
// The crouch puts the two sets of talons on a line sloping down to the right.
const paper='#fffef9',silver='#d5d3cc',steel='#938f86',ink='#181714'
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const path=(d,fill=paper,w=1.12)=>`<path d="${d}" fill="${fill}" stroke-width="${w}"/>`
const pen=(d,w=.56)=>path(d,'none',w)
const ring=(x,y,r,f=paper,w=1)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke-width="${w}"/>`
const oval=(x,y,a,b,f=paper,w=.87)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke-width="${w}"/>`
const group=(t,body)=>`<g transform="${t}">${body}</g>`
const at=(x,y,what)=>group(`translate(${x} ${y})`,what)
const rot=(a,what)=>group(`rotate(${a})`,what)
const ticks=(n,r,d)=>pen(times(n,i=>{
 const a=i*Math.PI*2/n,s=Math.sin(a),c=Math.cos(a)
 return `M${(s*r).toFixed(2)} ${(c*r).toFixed(2)}l${(-s*d).toFixed(2)} ${(-c*d).toFixed(2)}`
}),.54)
const slot=(x,y,r=2)=>ring(x,y,r,paper,.65)+pen(`M${x-r*.7} ${y+r*.7}l${r*1.4} -${r*1.4}`,.8)
function bearing(x,y,r=6){
 return at(x,y,ring(1.5,1,r,steel)+ring(0,0,r)+ring(0,0,r*.73,silver,.6)+
   ring(0,0,r*.53,ink,.5)+slot(-.35,-.3,r*.33))
}
function strut(x,y,u,v,w=3){
 const len=Math.hypot(x-u,y-v),l=+len.toFixed(2)
 return at(x,y,rot(Math.atan2(v-y,u-x)*180/Math.PI,
   path(`M0 -${w}H${l}V${w}H0Z`)+
   pen(`M0 ${w*.43}H${l}M5 -${w}V${w}M${l-5} -${w}V${w}`)+
   pen(times(Math.max(0,Math.floor((len-12)/2.32)),j=>`M${6+j*2.32} ${w}l1.6 -${w*.57}`),.44)))
}
function leg(x,y,kx,ky,fx,fy){
 return strut(x,y,kx,ky,4.4)+strut(kx,ky,fx,fy,2.8)+strut(kx+2,ky-6,fx+3,fy-5,1.6)+
   pen(`M${x} ${y}Q${kx-32} ${ky-6} ${fx-6} ${fy}`,.94)+
   bearing(x,y,7)+bearing(kx,ky,6)+bearing(fx,fy,5.5)+
   at(fx,fy,rot(9,
    path('M-4 0 -15 8 -13 12 4 10 16 12 15 9 4 1Z',silver)+
    pen('M-13 9 -2 3 10 9M-8 9 1 5 3 9')+
    [-15,-5,5].map((x,j)=>at(x,8+j%2*1.6,
      path('M3 -1Q-11 -3 -14 12Q-9 6 -5 6L1 4Z')+
      pen('M-12 9Q-7 1 -1 1M-5 1 -4 5M-7 2 -6 6')+slot(1,1,1.8))).join('')+
    path('M12 8Q24 5 25 15L19 11 12 12Z')+slot(14,10)))
}
function hand(x,y,a){
 return at(x,y,rot(a,
   path('M-4 0 -12 10 -9 15 -1 6 9 14 12 8 4 0Z',silver)+
   path('M-12 9Q-20 28-7 40Q-14 26-7 13Z M8 8Q20 18 8 33Q12 20 4 12Z')+
   path('M-3 5Q-10 19 -3 30Q-4 20 1 8Z',silver)+
   pen('M-10 12Q-16 23-10 34M9 11Q15 20 10 29M-7 6 -3 4 7 8')+
   slot(-10,12,2.1)+slot(9,11,2.1)+bearing(0,0,4.8)))
}
function orrery(){
 return at(25,141,rot(-15,ring(0,0,17)+ring(0,0,14,'none')+oval(0,0,6,17,'none')+
   oval(0,0,23,6,'none',1.1)+oval(0,0,22,4,'none')+pen('M0-24V23')+ring(0,-23,1.7)+ring(0,0,3,ink)))
}
function arms(i){
 const y=[77,54,78,94,61,89,78,59][i]
 const holding=i===0||i===5
 const wrist=[148,123,137,160,153,137,121,162][i]
 // The far arm reaches around the head. The near elbow rises above the back.
 const far=strut(113,115,42,100,3.4)+strut(42,100,19,holding?113:144,2.7)+bearing(42,100,5.5)+
   (holding?hand(19,113,-14)+orrery():hand(19,144,-18))
 const near=pen(`M148 95C197 126 255 ${y-61} 214 139M156 103C215 121 259 ${y-53} 217 135`,.75)+
   strut(155,102,232,y,5)+strut(232,y,209,wrist,3.25)+strut(226,y+2,202,wrist-2,1.5)+
   bearing(232,y,7)+bearing(155,102,10)+hand(207,wrist,[-1,-42,37,4,22,-26,-34,10][i])
 return {near,far}
}
// An open truss, with either an escapement or a spiral deep inside it.
function cage(i){
 const shutter=times(13,j=>rot(j*11,group('scale('+Math.pow(.854,j).toFixed(3)+')',
   path('M-19-19H19V19H-19Z',j%2?paper:silver,.68)+pen('M-18-19 -12-19 -18 6Z',.46))))
 const clock=ring(0,0,20,ink)+ring(0,0,17)+ticks(32,17,4)+ring(0,0,12,steel,.6)+
   times(6,k=>rot(60*k,ring(0,-8,3.65,ink,.44)))+bearing(0,0,5)
 return path('M87 101 148 70 192 94 180 145 126 174 83 142Z',silver)+
   path('M92 113 154 85 182 99 174 143 122 165 89 141Z',ink)+
   path('M92 113 108 132 107 153 89 141Z',steel,.7)+
   path('M148 81 164 106 161 139 108 134 111 100Z',silver)+
   pen(times(14,j=>'M'+(109+j*3.6)+' 130l'+(16-j*.6)+' -27'),.48)+
   pen(times(9,j=>'M'+(101+j*2)+' 141l-2 6'),.46)+
   group('translate(139 129) rotate(-16) skewX(-9)',i%2?shutter:clock)+
   strut(88,138,108,162,2.5)+strut(107,162,164,156,3)+strut(163,156,186,109,3.4)+
   strut(109,161,124,113,2.4)+strut(109,162,168,97,1.45)+strut(164,157,108,110,1.85)+
   strut(165,157,163,98,2.4)+strut(86,138,100,97,2.2)+
   bearing(86,138,5)+bearing(163,155,5)+bearing(109,161,5.5)
}
function spine(i){
 const vertebrae=times(10,j=>{
   const a=(j*11-98)*Math.PI/180
   return at(144+51*Math.cos(a),94+43*Math.sin(a),rot(j*11-8,
     (i%3===1&&j>2?path('M-3-3 4-18 3-2Z',silver):'')+
     path('M-6-4 -3-8 3-7 6-2 4 6 -3 6Z',silver)+pen('M-5 -3 3 -3 5 0M-4 4 4 4')+slot(0,1,1.8)))
 })
 return path('M113 61Q170 27 196 85L191 117 160 97 128 88Z',steel)+
   pen('M120 61Q171 30 193 86M135 70Q175 50 192 90M142 79Q173 64 190 93')+
   vertebrae+
   times(6,j=>at(0,j*7,rot(2-j*.7,path('M189 75Q191 87 157 98L158 94Q185 85 189 75Z',paper,.85))))
}
function aerial(x,y,a,l){
 return at(x,y,rot(a,pen('M0 2V-'+l,1)+times(5,j=>oval(0,-3-j*1.65,3.3,1.45,silver,.54))+
   ring(0,-l,2.2)+ring(0,-l,1,ink,.55)))
}
function crown(i){
 const open=i===0||i===2||i===4||i===7
 const dome=path('M49 78C43 53 66 25 95 23C133 20 150 51 137 78L109 96Z')+
   path('M112 27Q151 40 137 78L119 79Q134 56 112 27Z',silver)+
   pen(times(13,j=>`M${119+Math.min(j,5)*2} ${34+j*3}l${4+Math.min(j,5)} 8`),.45)
 const brain=pen('M54 60Q55 49 64 48T70 36Q89 35 78 46Q70 54 78 60M60 57Q58 53 65 53T75 41M72 33Q86 27 88 36T93 45Q84 53 86 59M85 29Q98 24 98 36Q93 47 104 47Q114 45 111 55M99 29Q109 29 110 39T119 43M113 34C125 40 118 53 121 58Q130 60 125 70M88 40Q96 41 93 34M84 47Q78 52 84 59M101 51Q96 59 105 61M119 46Q113 48 117 54T113 65M101 32Q101 41 106 43M64 59Q73 61 70 55M73 36 72 32M110 36 113 42',.9)+
   path('M58 46Q91 10 116 36Q91 15 55 54Z',silver,.86)+
   path('M84 26 89 25 109 58 102 57Z')+pen('M87 27 105 57')+slot(100,51)
 const metal=pen('M55 60Q73 15 111 33Q126 42 121 70M57 56Q70 27 100 27M72 59Q84 22 108 35M109 36 111 57')+
   path('M55 52Q87 38 131 58L132 64Q95 46 52 58Z',silver)+
   times(6,j=>slot(62+j*12,49+(j-2)**2*.96,1.55))+
   (i===1||i===5?at(101,30,rot(24,times(7,j=>oval(0,-j*2.1,6,2.6,paper,.72))+bearing(0,-18,5))):
     path('M81 41Q86 25 126 13L105 33 101 42Z',silver)+pen('M86 38 117 18 98 39'))
 return dome+(open?brain:metal)+
   (open?aerial(126,41,53,23)+aerial(67,41,-29,18):'')+
   (i>3?path('M106 54Q133 45 164 25L128 66Z',silver)+pen('M116 54 157 31 126 59Z'):'')+
   path('M48 68Q80 39 138 64L133 74 55 80Z',silver)+pen('M50 68Q82 44 138 66')
}
// Small, deep-set optics under a brow plate. No sclera or specular highlights.
function lens(x,y,r,iris){
 return at(x,y,group(`scale(${r/19} 1) skewY(-8)`,
   ring(4,0,20,steel)+ring(1,0,20,silver)+ring(-2,1,19)+
   at(-2,1,ticks(39,18,3.3))+ring(-2,1,14,ink)+ring(-3,1,11,steel,.6)+
   (iris?ring(-4,1,9,ink)+oval(-6,1,1.25,6,silver,.55):
     ring(-4,1,8,silver,.8)+ring(-5,1,6,ink)+ring(-6,1,2,silver,.5))+
   pen('M-20 -2 Q-6 -12 13 -5M-19 -6Q-2 -19 13 -8',.83)))
}
function skull(i){
 const bite=i===0||i===3||i===4||i===7
 const teeth=bite?
   times(8,j=>at(49+j*4.55,104+j*.5,path(`M0 0l-1 ${j%3===0?10:6} 4 -4 1 -4Z`,paper,.55))):
   path('M44 107 87 106 81 119 45 116Z',silver,.8)+
   times(9,j=>at(47+j*3.8,108,rot(j-5,path('M0 0h1.45l-1 8H-1Z',ink,.44))))+
   (i===2||i===5?path('M49 117 40 136 44 115ZM76 119 79 137 83 117Z'):'')
 const grill=path('M56 88 110 86 101 113 76 129 47 119Z',silver)+
   path('M49 104 84 108 94 98 84 121 46 116Z',ink)+teeth+
   '<g data-mouth="jaw">'+path('M46 116 81 120 105 98 95 119 78 129 48 122Z')+
   pen('M48 119 80 124 98 110M54 119v3M59 120v3M64 121v3M69 121v4M74 122v4')+'</g>'+
   path('M60 84 69 81 56 111 41 115Z')+pen('M60 89 52 107 44 113M54 104 58 101')+
   path('M81 102 111 75 113 91 100 109 93 113 85 125 86 111Z',silver)+
   pen('M88 107 110 82M93 105 100 99M100 97 104 98')+slot(98,104)+
   pen(times(6,j=>'M'+(99+j*1.9)+' '+(95-j*1.85)+'l3 2.8'),.43)
 return crown(i)+grill+
   strut(92,76,141,57,3)+bearing(134,61,10)+aerial(140,65,75,18)+
   path('M48 65 82 57 120 67 108 92 93 85 65 89 39 78Z',steel)+
   lens(51,76,13,i%3===2)+lens(87,79,i%3===2?22:18,i%3!==2)+
   (i===1||i===7?at(83,80,rot(i===1?5:-11,
     oval(0,0,15,13,ink)+times(5,j=>at(0,j*4-8,
       path('M-11 0H11L9 2H-9Z',silver,.45))))):'')+
   path('M32 64Q41 54 64 55L74 63 107 53 122 60 112 69Q93 59 70 72L64 73Q55 61 32 64Z',silver)+
   pen('M35 62 57 59 69 69 105 57 118 61M47 61 62 62')+slot(68,63)+slot(110,60)+
   (i===2||i===6?at(79,47,group('scale(.5)',lens(0,0,19,false))):'')+
   (i===3||i===7?path('M113 73 123 68 115 110 98 126 109 100Z')+pen('M116 76 112 108 102 119'):'')
}
export function machine(avatar){
 const i=Number(avatar)%8
 const {near,far}=arms(i)
 return `<svg class="shoulderArt automaton" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 232" stroke="${ink}" fill="${paper}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  ${far}${spine(i)}${leg(104,148,53,153,92,183)}
  ${cage(i)}${leg(166,150,129,175,168,200)}
  ${near}<g class="skull" transform="rotate(${[-5,-13,7,-7,-12,5,-1,5][i]} 123 69)">${skull(i)}</g>
 </svg>`
}
function flare(x,y,angle){
 return at(x,y,rot(angle,
   path('M0-3Q-22-14-36-9L-27-5Q-51-6-64-22L-60-12Q-85-14-102-31Q-92-6-74-5L-88-3Q-60 13-44 7L-50 13Q-23 15 0 3Z','#f04d19',1.25)+
   path('M0-1Q-22 -6 -33 0L-43-4 -38 0Q-70-2 -78-10Q-59 7 -33 4L-36 8 -1 2Z','#fff0ab',.75)+
   pen('M-94-15l-11-8M-52 14l-11-2M-64-19l-13-5',1.3)))
}
export function discharge(i){
 if(!(i%2))return '<g class="discharge fire">'+group('translate(48 76) scale(1.7)',flare(0,0,13))+flare(83,79,-7)+'</g>'
 return '<g class="discharge arc">'+path('M76 113Q59 111 37 124L14 127 2 123 9 130 2 139Q25 130 49 129L77 117Z','#ef755e')+
   group('translate(6 130) scale(1.44) translate(-40 -93)',
     path('M40 93 7 74 12 90 -27 51 -23 66 -76 23 -31 78 -35 60 22 105 14 84Z','#aff0ff',1.3)+
     pen('M-33 70 -58 68 -60 74 -81 60M6 87 -10 96 -16 95 -27 103M-17 61 -17 43 -30 32',1.25)+
     pen('M38 92 10 79 18 96 -32 57 -28 69 -71 30',.72))+'</g>'
}
