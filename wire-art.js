// The same CC0 wireframe rig as Graphogram, served with this edition so
// opening a show does not depend on another site's availability.
import {portrait as head} from './portraits/people.js?v=e585a27fa6e7'
const seats=[1,2,4,3,5,1,7,8]
export function portrait(index=0){
  return head(index,undefined,seats[index],'wireframe')
}

export function bureau(){
  const face=(index,x,y,w)=>portrait(index).replace('<svg ','<svg x="'+x+'" y="'+y+'" width="'+w+'" height="'+(232*w/210)+'" ')
  const waves=[]
  for(let i=-3;i<=3;i++){
    const points=[]
    for(let x=-120;x<=120;x++){
      const y=36*Math.sin(x*.134+i*.29)*Math.exp(-x*x/3500)
      points.push([x,y.toFixed(2)])
    }
    waves.push('<polyline points="'+points.join(' ')+'"/>')
  }
  return `<svg viewBox="0 0 620 536" fill="none" stroke="#222" stroke-width="1.55" aria-hidden="true">
    <circle cx="306" cy="260" r="228"/>
    <path d="M306 6v26m0 456v26M78 260H52m482 0h26"/>
    <path d="M133 300 305 38 482 300Z" fill="#e8eefc" stroke="none"/>
    <path d="M482 300 215 422 305 38Z" fill="#cbfbde" opacity=".72" stroke="none"/>
    <circle cx="128" cy="262" r="113" fill="white"/>
    <circle cx="472" cy="173" r="113" fill="white"/>
    ${face(1,43,168,170)}
    ${face(2,387,79,170)}
    <g transform="rotate(-44 300 258)">
      <path d="M289 406h22v71h-22z" fill="white"/>
      <rect x="281" y="452" width="38" height="139" rx="12" fill="#8dbaff" stroke-width="2"/>
      <path d="M291 464v114M281 474h38"/>
      <circle cx="300" cy="258" r="154" fill="white" stroke-width="2"/>
      <circle cx="300" cy="258" r="142" fill="#fff1f7"/>
    </g>
    ${face(5,179,124,242)}
    <g transform="translate(171 436)" stroke-width="1.35" stroke-linejoin="round">${waves.join('')}</g>
    <circle cx="51" cy="436" r="4" fill="white"/><circle cx="291" cy="436" r="4" fill="white"/>
  </svg>`
}
