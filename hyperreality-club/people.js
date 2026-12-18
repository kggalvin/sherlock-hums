// Silkscreen busts for the eight switchboard operators. Large blocks of colour
// carry a silhouette at phone size. Fine lapel and jewellery work shows across.
const ink='#151329',ivory='#fff1c8',gold='#ffc354',mint='#71e3ce',coral='#ff6650',rose='#f48aae',sky='#98d6ec',violet='#b79af4',wine='#802449',blue='#334b87',green='#1f8079'
const cx=105
const run=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
const g=(t,s)=>`<g transform="${t}">${s}</g>`
const mirror=s=>g('translate(210 0) scale(-1 1)',s)
const pair=s=>s+mirror(s)
const p=(d,f=ink,s=ink,w=3)=>`<path d="${d}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
const stroke=(d,color=ink,w=3)=>p(d,'none',color,w)
const o=(x,y,r,f,s=ink,w=2)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
const e=(x,y,rx,ry,f,s=ink,w=2)=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${f}" stroke="${s}" stroke-width="${w}"/>`
const star=(x,y,r,f)=>g(`translate(${x} ${y}) scale(${r/10})`,p('M0 -11Q1 -2 9 0Q1 1 0 11Q-1 1 -9 0Q-2 -1 0 -11Z',f,'none'))
const jewel=(x,y,c)=>o(x,y,7,c)+o(x-1,y-1,3,ivory,'none')
const curl=(x,y,r,c,d)=>o(x,y,r,c,ink,3)+g(`translate(${x} ${y}) scale(${r/15})`,stroke('M-8 6A11 11 0 0 1 1 -10Q11 -10 9 0C8 6 -3 6 -1 0',d,2.5))
const flesh=['#95492f','#f4b57c','#f9cc9a','#bb674b','#da804d','#a56247','#ffe8b7','#a991dc']
const tint=['#632e35','#c86e4b','#ed805d','#7e3033','#8e4031','#5f3332','#dc8968','#704c9c']
const velvet=['#332142','#152855','#613362','#602351','#254969','#164a4b','#382765','#2a437a']
const satin=[mint,sky,coral,rose,gold,'#96d981',violet,mint]

function shoulders(n,skin,shade){
 const coat=velvet[n],silk=satin[n]
 let cloth=p('M8 221Q7 183 36 172L79 153L84 128H126L131 153L174 172Q203 183 202 221Q104 238 8 221Z',coat,ink,5)
   +pair(p('M9 220Q10 187 35 176L64 165L33 187L25 222Z',silk,'none'))
   +p('M83 134L78 166Q100 195 131 165L127 132Z',skin)
   +p('M83 140Q103 162 127 141L128 153Q105 173 80 156Z',shade,'none')
 if([1,4,6,7].includes(n)){
   cloth+=p('M76 156L104 168L134 156L115 227H96Z',ivory)
      +pair(p('M77 149L54 167L71 171L49 180L98 227L105 226Z',silk,ink,3)
       +stroke('M76 160L97 219',ivory,2)
       +run(4,i=>stroke(`M${20+i*6} 219l7 -24`,silk,1.6)))
      +p('M105 175L85 166L83 190L105 182L126 190L125 166Z',n===4?mint:coral)
      +jewel(105,178,gold)+o(105,201,3,ink)+o(105,214,3,ink)
   if(n===6)cloth+=pair(run(4,i=>star(27+i*9,213-(i%2)*15,5+i%2*2,gold)))
   if(n===4)cloth+=pair(run(4,i=>o(31+i*10,184+i*8,4,coral,ivory,1)))
   if(n===7)cloth+=pair(g('translate(34 187)',run(4,i=>p(`M${i*8} 29V${16-i*3}h4V29Z`,i<3?mint:coral,ink,1))))
 }else if(n===0||n===3){
   cloth+=p('M61 164Q105 188 149 164L119 226L90 227Z',n===0?coral:gold)
   cloth+=pair(run(5,i=>g(`translate(${32+i*10} ${191-i*7}) rotate(${-50+i*4})`,
     p('M0 36Q-26 -3 -3 -44Q18 -17 0 36Z',i%2?silk:ivory,ink,2)+stroke('M0 30L-3 -26',n===0?green:wine,1.7))))
   cloth+=run(9,i=>o(69+i*9,165+Math.sin(i/8*Math.PI)*16,4.4,ivory,ink,1.5))
   cloth+=jewel(105,189,silk)+pair(run(4,i=>star(72+i*7,197+i*6,5,ivory)))
 }else{
   cloth+=pair(run(7,i=>stroke(`M${16+i*12} 218l8 -${17+4*i}`,silk,3)))
     +p('M56 149Q105 166 150 148L157 173Q121 203 55 181L47 169Z',silk,ink,4)
     +stroke('M57 165Q98 182 145 158M65 177Q107 191 149 170',ink,2.4)
     +p('M82 182L68 222L87 226L97 186Z',n===5?gold:violet)+jewel(105,186,gold)
 }
 return cloth
}

function back(n){
 switch(n){
 case 0:return pair(run(5,i=>curl([45,39,47,66,91][i],[114,83,53,35,31][i],[26,27,27,24,24][i],ink,wine)))+e(105,85,64,73,ink)
 case 1:return p('M56 120L40 63L67 35L132 19L170 42L154 115Z',ink)
 case 2:return p('M23 139L37 39L92 20L154 23L177 49L189 149L129 170L60 155Z',ink)+pair(p('M45 62L27 134L46 124L37 151L60 136Z',violet,'none'))
 case 3:return pair(run(4,i=>curl(45+i*6,126-i*30,26,ivory,'#c88856')))+e(107,81,64,62,ivory)
 case 4:return e(105,76,62,61,ink)+pair(o(47,87,20,blue))
 case 5:return pair(run(4,i=>curl(52+i*9,134-i*30,28,ink,green)))+e(106,73,66,60,ink)
 case 6:return pair(p('M87 70Q52 9 10 25Q7 75 35 107Q13 141 35 165Q76 155 96 114Z',violet,ink,4)+p('M13 30Q59 46 77 91Q51 53 25 74Z',gold)+e(36,64,12,16,ink)+star(36,64,10,ivory)+p('M65 112L33 154L36 126Z',coral))
 default:return pair(run(4,i=>stroke(`M74 ${128+i*8}Q${4+i*3} ${175-i*4} 34 76`,i%2?mint:blue,5)))+e(105,86,67,65,ink)+pair(stroke('M72 48L44 15',mint,5)+jewel(44,15,coral))
 }
}

function hair(n){
 switch(n){
 case 0:return p('M46 90Q46 43 71 22Q112 6 149 37L165 76L145 62L128 78L100 54L76 76L65 65Z',ink)+
   p('M45 71Q56 34 92 32Q136 22 165 69Q101 41 45 71Z',gold)+pair(stroke('M63 54L73 44L79 52L90 40',coral,4))+jewel(105,44,mint)+
   g('translate(81 34) rotate(-28)',p('M0 0Q-32 -30 -42 -12Q-39 10 0 0Z',coral))+star(105,47,9,ivory)
 case 1:return p('M46 96Q53 73 39 48Q30 20 63 26C91 23 136 -19 162 30Q182 46 153 100L139 56Q92 84 70 58L58 91Z',ink)+
   p('M54 53Q49 25 85 30Q133 -5 154 33Q148 21 105 48Q87 65 54 53Z',blue,'none')+stroke('M69 43Q95 45 118 24M109 53Q137 35 148 40',sky,3)
 case 2:return p('M47 111L35 45Q93 3 162 37L167 97L138 65L98 73L91 52L60 81Z',ink)+
   p('M48 75L56 40L136 29L112 56L91 62L84 51Z',violet,'none')+stroke('M58 64L69 43M127 44L144 41',rose,4)+
   pair(g('translate(53 110)',p('M-5 0L8 10L-6 29L-21 11Z',mint)+star(-7,11,7,ivory)))
 case 3:return pair(curl(65,60,22,ivory,'#bf7852'))+curl(96,43,28,ivory,'#cd8547')+curl(138,43,25,ivory,'#cc894c')+
   p('M54 70Q94 56 161 61L155 72Q92 64 53 81Z',gold)+g('translate(151 62) rotate(22)',p('M0 0C-20 -41 7 -65 16 -63Q38 -34 0 0Z',mint)+stroke('M0 -2L14 -53',green,3))+jewel(148,65,coral)
 case 4:return g('rotate(-9 105 67)',p('M59 55L53 12Q103 4 154 11L148 55Z',green,ink,5)+p('M57 39Q102 48 151 38L148 55H59Z',coral)+e(105,58,87,13,ink)+stroke('M25 59Q107 68 182 58',gold,3)+star(133,30,11,ivory))
 case 5:return pair(curl(61,61,22,ink,green))+curl(94,43,27,ink,mint)+curl(138,53,24,ink,green)+
    p('M80 39L56 16Q83 1 96 30Q98 1 128 5Q136 31 98 42Z',mint)+stroke('M69 20L94 38L118 12',green,3)+star(132,51,6,ivory)
 case 6:return p('M61 81Q53 25 106 22Q154 25 149 77L123 62L105 82L85 60Z',ink)+
    pair(stroke('M97 47Q76 1 57 12',gold,4)+jewel(57,12,gold))+p('M105 22L118 52L105 67L93 50Z',mint)+star(105,50,9,ivory)
 default:return p('M55 70Q66 25 105 21Q149 27 154 70L124 60L103 73L85 58Z',blue)+
    run(4,i=>stroke(`M${66+i*9} 56Q${95+i*6} 29 ${127+i*5} 48`,i%2?mint:sky,3))+
    pair(e(43,100,18,30,coral)+e(41,100,10,19,gold)+stroke('M44 77Q50 29 100 25',ink,5))+star(102,56,8,ivory)
 }
}

function face(n){
 const skin=flesh[n],shade=tint[n]
 const eyes=pair(p(n===1||n===5?'M64 92Q81 78 97 94Q80 112 64 92Z':'M61 87Q78 79 96 95Q75 115 61 87Z',ivory,ink,2.5)
   +o(81,93,7.6,n===0||n===3?green:blue)+o(81,92,4.2,ink)+o(83,90,2.3,ivory,'none'))
 const base=pair(e(54,104,11,16,skin)+stroke('M49 104Q54 96 58 106',shade,2.4)+g('translate(54 119)',[0,2,3,6].includes(n)?e(0,6,7,14,'none',gold,4):jewel(0,0,mint)))+
   p('M55 65Q61 33 106 36Q157 36 156 86L150 118Q147 138 116 153Q103 160 90 153Q64 137 60 117Z',skin,ink,4)+
   p('M60 75Q64 126 92 143L111 153L92 151L66 130L59 113Z',shade,'none')+
   pair(p('M64 104L92 109L75 119Z',n===7?blue:coral,'none')+stroke('M70 109L80 111',ivory,1.3))+
   pair(stroke(n===1?'M65 78L80 76L94 82':'M65 80Q82 69 94 80',ink,5))+
   p('M105 92L96 116L113 115Z',shade,'none')+stroke('M101 101L96 116L107 118',ink,2)
 const glasses=[1,4,5].includes(n)?pair(o(78,93,18,'none',ink,5)+o(78,93,18,'none',n===5?mint:gold,2)+stroke('M60 91L53 85',ink,3)+stroke('M67 86L73 81',ivory,2))+stroke('M97 92Q106 86 114 92',ink,4):
  n===2?pair(p('M55 86L100 86L88 104H68Z','none',wine,5))+stroke('M100 88H110',wine,3):''
 const mouth=p(n===3?'M84 126Q102 122 125 126Q114 145 93 139Z':'M84 126Q97 119 104 125Q114 120 127 126Q103 150 84 126Z',n===1||n===4?wine:coral,ink,2.5)+
    p('M90 126Q105 130 120 126Q107 137 90 126Z',ivory,'none')+stroke('M101 136H110',rose,2)
 const moustache=n===1||n===4?pair(p('M105 124Q102 116 82 121Q69 127 69 115C57 133 85 137 105 124Z',ink)):''
 return base+hair(n)+`<g class="hcEyes">${eyes}</g>`+glasses+`<g class="hcMouth" data-mouth="smirk">${mouth}</g>`+moustache
}
export function portrait(index=0){
 const n=(Number(index)>>>0)%8
 return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" viewBox="0 0 210 232" fill="none" stroke-linecap="round" stroke-linejoin="round">
  ${back(n)}${shoulders(n,flesh[n],tint[n])}${face(n)}
 </svg>`
}
