// Small articulated engravings. The two claws, rather than the centre of
// the bounding box, are the anchors on the sloping shoulder.
const paper='#fffef9',metal='#cccac1',soot='#171715'
const times=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const path=(d,fill=paper,w=1.64)=>`<path d="${d}" fill="${fill}" stroke-width="${w}"/>`
const pen=(d,w=.9)=>path(d,'none',w)
const ring=(x,y,r,fill=paper,w=1.6)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke-width="${w}"/>`
const oval=(x,y,a,b,f=paper,w=1.2)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" stroke-width="${w}"/>`
const group=(t,body)=>`<g transform="${t}">${body}</g>`
const at=(x,y,what)=>group(`translate(${x} ${y})`,what)
const rot=(a,what)=>group(`rotate(${a})`,what)
const ticks=(n,r,d)=>times(n,i=>rot(i*360/n,pen(`M0 ${-r}v${d}`,.85)))
function hinge(x,y,r=6){
 return at(x,y,ring(0,0,r,metal)+ring(-1,-1,r*.68)+ring(-1,-1,r*.3,soot,.7)+pen('M-3 2 2-3',.75))
}
function rod(x,y,u,v,w=4){
 const len=Math.hypot(x-u,y-v).toFixed(2)
 return at(x,y,rot(Math.atan2(v-y,u-x)*180/Math.PI,
   path(`M0 -${w}H${len}V${w}H0Z`)+pen(`M0 ${w*.52}H${len}M4 -${w}V${w}M${len-5} -${w}V${w}`)+
   times(Math.max(0,Math.floor((len-12)/3)),i=>pen(`M${6+i*3} ${w}l2 -2`,.65))))
}
function leg(x,y,kx,ky,fx,fy){
 return rod(x,y,kx,ky,5)+rod(kx,ky,fx,fy,3)+rod(kx+4,ky,fx+5,fy,1.7)+hinge(kx,ky,7.6)+hinge(fx,fy,5)+
 at(fx,fy,path('M-14 11 -6 3H6L15 11Q9 6 3 10L2 17 -3 10Q-9 6-14 11Z',metal)+
   [-11,-1,9].map((d,i)=>at(d,6+i,path('M-5 0Q-11 4 -8 12L-3 6 3 5 4 0Z')+pen('M-6 3 -3 5M-3 0 1 3'))).join(''))
}
const spiral=times(17,i=>rot(i*10,group('scale('+Math.pow(.863,i).toFixed(3)+')',
  path('M-25-25H25V25H-25Z',i%2?paper:metal,.87)+pen('M-24 -25 -16 -25 -24 6Z',.8))))
function casework(i){
 const sides=i%3===0?'M-43 -20 -17 -37 25 -35 40 -10 32 27 0 38 -34 26Z':
   i%3===1?'M-35 -35 35 -35 35 35 -35 35Z':'M0 -41 37 -23 37 22 0 39 -37 22 -37 -22Z'
 const doors=i%3===1?path('M-33 -30 -53 -21 -52 23 -33 30Z M34 -30 54 -36 55 29 34 34Z')+
   pen('M-49-18V21 M47 -31V24 M39 -18h9v10h-9Z M-46-4h9v9h-9Z'):''
 return at(115,126,rot([-10,-6,9,-4,6,12,-8,4][i],
    doors+group('translate(7 -4)',path(sides,metal))+path(sides)+pen('M-34-22 0 32 34-20 -33-20 1 33')+
    (i%2?path('M-28-28H28V28H-28Z',soot)+spiral:
      ring(0,0,29,soot)+ring(0,0,25,paper,1)+ticks(36,25,3)+group('scale(.62)',spiral)+ring(0,0,6,soot)+ring(-1,-2,2,paper,.6))+
    [[-30,-20],[-29,21],[28,-21],[27,21]].map(([x,y])=>hinge(x,y,3.4)).join('')+
    pen('M-20 29H15M-16 31H13M-12 33H11')) )
}
function antenna(x,y,a,n){
 return at(x,y,rot(a,pen('M0 1V-'+n,1.4)+times(4,i=>oval(0,-4-i*2.1,3.6,1.75,metal,.72))+ring(0,-n,3.1)+ring(0,-n,1,soot)))
}
function lens(x,y,r,pupil){
 return at(x,y,group(`scale(${r/18})`,
  ring(3,1,19,metal)+ring(0,0,18)+ticks(28,18,3)+ring(0,0,14)+
  (pupil?ring(-3,1,8,soot)+ring(-6,-3,2.6,paper,.2)+pen('M-11 5Q-2 15 8 7'):
    ring(0,0,11,metal)+ring(0,0,8)+ring(0,0,5,soot)+ring(-1,-2,1.45,paper,.3))))
}
function brain(){
 return path('M63 56C56 45 64 30 73 29C85 14 120 21 128 29C151 35 148 61 136 68L98 73Z')+
   pen('M68 48Q62 37 74 33Q85 31 78 40T84 51M69 36Q80 38 71 43M83 27Q80 36 91 35T94 44Q85 42 85 50M90 26Q99 24 102 31C108 40 117 26 122 34S117 42 112 40Q104 40 108 53M111 25Q121 24 132 35M111 28Q101 27 101 36M96 38Q103 37 101 48M134 37Q144 42 139 52T130 59Q129 52 135 48T131 42Q125 43 123 53Q118 62 114 49M127 38Q119 41 118 49M91 30Q99 32 96 27',1.28)+
   times(11,j=>pen(`M${99+j*3} ${50-j*.2}l6 -9`,.63))+
   path('M58 56 66 49Q100 42 143 57L142 63Q110 51 64 58Z',metal)+
   path('M80 27 87 24 103 48 94 47Z')+pen('M85 27 97 45')+hinge(96,44,3)
}
function arm(i){
 const open=i%2
 const trinket=open?
   pen('M-11 16V-6H11V17M-8 16V-3H8V17',2)+ring(0,-5,3.5):
   group('rotate(-20)',ring(0,0,19)+ring(0,0,15,'none')+oval(0,0,7,19,'none')+
    oval(0,0,25,7,'none',1.8)+oval(0,0,24,4,'none')+pen('M0-26V26')+ring(0,-24,2.5))
 return rod(139,107,172,85)+rod(172,85,186,132)+hinge(172,85,7)+hinge(144,104,9)+
   at(187,126,rot(open?-13:18,trinket))+hinge(187,142,5.5)+
   pen('M181 141q-12-3-7-13M193 140q8-3 6-14',2.5)+
   rod(78,106,37,98,5)+rod(37,98,19,137,3.8)+hinge(78,106,8)+hinge(37,98,6)+hinge(19,137,5)+
   at(19,137,rot(i%2?-35:-17,path('M-4 3 -11 11 -9 27 -6 12 0 9 7 13 7 30 12 11 4 3Z',metal)+hinge(-9,12,2.5)+hinge(9,11,2.5)))
}
function face(i){
 const spring=i%2,third=i===2||i===5
 const shell=spring?
   path('M56 62C57 20 133 27 136 56Q140 79 106 90L72 85Z')+
   pen('M73 45Q80 29 121 43 M85 41Q104 31 130 50')+
   times(6,j=>oval(107-j*.9,39-j*3.7,8,2.6,paper,1.1))+lens(101,13,11,true):
   brain()+antenna(132,37,40,23)+antenna(79,30,-37,21)
 const jaw=spring?
   path('M57 69Q92 87 124 60 110 93 76 90L60 82Z')+
   path('M68 77Q93 86 116 70 93 96 68 77Z',soot,1):
   path('M64 68 112 63 123 76 95 96 61 86Z',metal)+
   path('M61 73 109 75 118 66 112 83 90 91 63 85Z')+
   path('M62 77 103 78 111 74 104 83 70 84Z',soot)+times(6,j=>path(`M${66+j*6} 78h5l-2 5Z`,paper,.74))
 return shell+hinge(132,65,11)+antenna(141,61,65,17)+
   (i>=4?path('M60 50Q38 26 48 13L78 42ZM110 39 150 15 132 47Z',metal)+pen('M48 14 67 46M148 17 123 45'):'')+
   jaw+path('M62 52Q99 42 124 52L132 71 106 71 85 63 75 69 55 63Z',metal)+
   lens(65,59,third?14:17,spring)+lens(100,57,third?15:20,spring)+
   (third?lens(81,38,12,true):'')+
   (i===3||i===6?path('M45 47 119 38 121 45 75 55Z',soot):'')+
   '<g data-mouth="jaw">'+pen('M76 86Q89 93 102 85',2.3)+'</g>'
}
function flare(x,y){
 return at(x,y,rot(14,
   path('M0-3Q-22-14-36-9L-27-5Q-51-6-64-22L-60-12Q-85-14-102-31Q-92-6-74-5L-88-3Q-60 13-44 7L-50 13Q-23 15 0 3Z','#f37030',1.5)+
   path('M0-1Q-22 -6 -33 0L-43-4 -38 0Q-70-2 -78-10Q-59 7 -33 4L-36 8 -1 2Z','#fff0ab',.75)+
   pen('M-94-15l-11-8M-52 14l-11-2M-64-19l-13-5',1.3)))
}
function discharge(i){
 if(!(i%2))return '<g class="discharge fire">'+flare(64,60)+group('translate(100 57) scale(.74) rotate(19)',flare(0,0))+'</g>'
 return '<g class="discharge arc">'+path('M96 80Q83 78 68 86L47 90 35 86 43 93 35 101Q57 93 76 91L97 84Z','#ef755e')+
  path('M40 93 7 74 12 90 -27 51 -23 66 -76 23 -31 78 -35 60 22 105 14 84Z','#b9f3ff',1.4)+
  pen('M-33 70 -58 68 -60 74 -81 60M6 87 -10 96 -16 95 -27 103M-17 61 -17 43 -30 32',1.6)+
  pen('M38 92 10 79 18 96 -32 57 -28 69 -71 30',.72)+'</g>'
}
export function machine(avatar){
 const i=Number(avatar)%8
 return `<svg class="shoulderArt automaton" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 220 220" stroke="${soot}" fill="${paper}" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
  ${leg(103,148,61,160,87,181)}${leg(134,150,165,172,140,194)}
  ${casework(i)}${arm(i)}
  ${rod(118,99,100,72,7)}${hinge(118,99,6)}
  <g class="headWorks">${face(i)}${discharge(i)}</g>
 </svg>`
}
