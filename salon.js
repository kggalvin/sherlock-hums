// Etched scenery. The actors sit between two layers of the same drawing.
const ink='#252522',chalk='#f8f7f1',pearl='#e2e1da',grey='#b2b1aa'
const times=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('')
const group=(t,s)=>'<g transform="'+t+'">'+s+'</g>'
const at=(x,y,s)=>group('translate('+x+' '+y+')',s)
const pair=s=>s+group('translate(1000 0) scale(-1 1)',s)
const path=(d,f='none',w=1.6)=>'<path d="'+d+'" fill="'+f+'" stroke-width="'+w+'"/>'
const box=(x,y,w,h,f='none',r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+f+'" rx="'+r+'"/>'
const dot=(x,y,r,f=chalk)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'"/>'
const svg=s=>'<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 1000 640" preserveAspectRatio="none" fill="none" stroke="'+ink+'" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round">'+s+'</svg>'
const hatch='url(#salon-hatch)'
function clock(){
 const hours='XII I II III IV V VI VII VIII IX X XI'.split(' ')
 return at(500,112,dot(3,5,67,grey)+dot(0,0,66,ink)+dot(0,0,62,chalk)+dot(0,0,59,hatch)+dot(0,0,55,chalk)+dot(0,0,37,pearl)+dot(0,0,34,chalk)+
   times(60,i=>group('rotate('+i*6+')',path('M0 -54v'+(i%5?3:6),'none',i%5?.8:1.9)))+
   hours.map((v,i)=>group('rotate('+i*30+')','<text y="-39" fill="'+ink+'" font-family="Georgia,serif" font-size="12" stroke="none" text-anchor="middle">'+v+'</text>')).join('')+
   path('M0 12 -2 -6 -22 -28 -12 -9 -7 -5Z M0 9 -2 -25 0 -46 2 -25Z',ink)+dot(0,0,4)+dot(0,0,1,ink))
}
function windowPane(){
 return at(666,66,
   box(-11,-9,219,346,grey)+box(-5,-4,207,336,chalk)+box(0,0,198,328,'url(#salon-sky)')+
   dot(134,55,33,chalk)+path('M6 42h65l-11 4h44M120 57h69M146 60h37M29 82h52l-21 4h41',chalk,.8)+
   times(17,i=>dot(9+i*11,12+i*33%79,.76,chalk))+
   path('M0 169V112L19 97 43 118V91H46L51 55 56 91H60V125L79 110H87V101H94V110L111 125V116H129L141 103 155 115H168V97H175V115L198 124V201H0Z','#5c5c59')+
   path('M0 183 18 163H22V140H31V162L43 172 73 145 121 167V145H126V135H135V145H141V174H168V160L186 135 198 155V232H0Z',ink)+
   times(10,i=>box(6+i*19,155+(i*5%3)*8,4,9,chalk))+
   box(94,0,10,328,chalk)+box(0,88,198,8,chalk)+box(0,213,198,8,chalk)+
   path('M-6 -2Q12 78 -10 140L-19 287 11 305 35 286 10 141Q45 76 43 -2Z',hatch)+
   path('M5 3Q25 77 1 139L0 285M17 6Q35 70 6 138L23 285M29 9Q35 38 27 60')+
   box(-10,136,24,9,grey)+box(-14,323,224,13,chalk))
}
function bookshelf(){
 return at(153,60,box(-8,-6,205,308,grey)+box(0,0,189,292,ink)+
   times(4,j=>at(4,j*69,
     times(15,i=>{
       const h=29+(i*19+j*17)%31
       return at(12*i,66-h,box(0,0,11,h,[pearl,grey,hatch,chalk][(i+j)%4])+path('M1 5h9M1 8h9M1 '+(h-7)+'h9','none',.8))
     })+box(-7,66,195,5,chalk)))+
   box(-10,-8,209,10,chalk)+box(-11,287,210,9,chalk)+
   box(-16,239,219,122,grey)+box(-23,270,232,46,ink)+
   times(28,i=>box(-19+8*i,274,8,31,chalk)+(i%7===2||i%7===6?'':box(-14+8*i,274,5,18,ink)))+
   box(-26,306,238,9,grey))
}
function mirror(){
 return at(252,171,
   '<ellipse rx="104" ry="121" fill="'+ink+'"/><ellipse rx="87" ry="105" fill="'+pearl+'"/>'+
   path('M-74 44 -1 -100 19 -100 -62 67Z M-33 72 39 -71 46 -67 -25 74Z',chalk,0)+
   times(20,i=>dot(95*Math.cos(i*Math.PI/10),112*Math.sin(i*Math.PI/10),6.2,chalk))+
   path('M-121 106H121V122H-121Z',chalk)+box(-105,122,210,96,hatch)+box(-91,134,182,41,pearl)+dot(0,154,6,ink))
}
function curtain(){
 return path('M0 0H493Q371 90 221 91Q192 159 126 189L202 451H0Z',grey)+
   path('M0 0H398Q251 55 182 47Q148 118 108 149L134 188Q49 166 0 147Z',hatch)+
   times(7,i=>path('M'+(24+i*45)+' 1Q'+(46+i*22)+' 106 '+(61+i*9)+' 177L'+(22+i*24)+' 447','none',i%2?3:1))+
   path('M0 0Q206 136 491 0Q225 156 0 21Z',ink)+
   path('M22 158Q88 196 147 170L147 183Q83 214 22 174Z',chalk)+
   path('M143 180Q194 202 162 238M147 182Q200 197 167 239M155 257 159 237 170 237 177 257Z',chalk)+dot(164,236,5)
}
function rack(){
 return at(85,156,
   path('M-7 296 -3 12H3L7 296Z',ink)+
   path('M-3 78Q-48 54 -34 32Q-26 23 -21 42M3 102Q49 60 38 41Q32 31 26 42','none',5)+
   path('M0 55Q-28 36 -13 19M0 61Q23 39 16 28','none',3)+
   dot(-21,42,4,ink)+dot(26,42,4,ink)+dot(0,2,7,ink)+
   box(-7,11,14,6,grey)+box(-8,107,16,7,grey)+
   path('M-6 276Q0 296 -35 312L-42 323H-30L0 299 30 323H42L35 312Q0 296 6 276Z',ink)+
   '<path d="M-1 120 -2 266" stroke="#fff" stroke-width=".8"/>')
}
export function backdrop(scene=0){
 return svg('<defs><pattern id="salon-hatch" width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="'+pearl+'" stroke="none"/><path d="M0 5 5 0" stroke-width=".6"/></pattern>'+
   '<linearGradient id="salon-sky" x2="0" y2="1"><stop stop-color="#8c8d90"/><stop offset=".5" stop-color="#e8e7df"/></linearGradient>'+
   '<radialGradient id="salon-shade"><stop stop-color="#fffdf7"/><stop offset="1" stop-color="#d6d6cf"/></radialGradient></defs>'+
   box(0,0,1000,640,'url(#salon-shade)')+
   times(38,i=>path('M'+(i*27)+' 0v430','none',.28))+
   pair(path('M0 0 128 41V393L0 511Z',hatch)+path('M0 0 128 41H500V0Z',pearl)+
     path('M0 11 129 48H500M0 20 128 53H500M0 37 124 64V395L0 521M21 57 106 82V364L21 432Z'))+
   box(0,340,1000,120,pearl)+times(12,i=>box(5+83*i,352,76,87,hatch))+
   box(0,337,1000,8,chalk)+
   pair(box(364,45,21,369,hatch)+box(358,42,33,11,chalk)+box(358,58,33,6,pearl))+
   box(389,200,222,216,grey)+box(411,231,178,178,ink)+box(377,188,246,14,chalk)+box(386,203,228,6,hatch)+
   (scene===1?mirror():bookshelf())+windowPane()+
   (scene===2?pair(curtain()):'')+clock()+rack())
}
export function table(){
 return svg(path('M-8 505Q500 405 1008 505V640H-8Z',ink)+
   path('M-8 505Q500 405 1008 505V571Q500 657 -8 571Z',chalk)+
   times(14,i=>path('M0 '+(514+i*4)+'Q500 '+(426+i*15)+' 1000 '+(514+i*4),'none',.25))+
   path('M0 581Q500 667 1000 581L1000 594Q500 681 0 594Z',grey)+
   times(50,i=>at(i*20,585+172*(i/50)*(1-i/50),path('M1 0 8 9 15 0','none',1))))
}
