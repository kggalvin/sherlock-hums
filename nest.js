// A continuous section through a root system. Both lanes are the same
// path with a slight offset so two exchanging messengers stay legible.
const count=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
export function tunnel(x){
 const a=x*2*Math.PI
 return [.5+.347*Math.cos(a)+.032*Math.sin(3*a),.48+.275*Math.sin(a)-.035*Math.cos(4*a)]
}
export function nest(){
 let seed=42
 const roll=()=>((seed=seed*16807%2147483647)/2147483647)
 const path='M'+count(241,i=>tunnel(i/240).map((u,j)=>Math.round(u*(j?640:1000))).join(',')+' ')+'Z'
 return `<svg viewBox="0 0 1000 640" aria-hidden="true">
 <defs><pattern id="loam" width="95" height="90" patternUnits="userSpaceOnUse"><rect width="95" height="90" fill="#622219"/>
 ${count(90,i=>`<ellipse cx="${roll()*95}" cy="${roll()*90}" rx="${roll()*3}" ry="${roll()*1.5}" fill="${i%3?'#35182a':'#c5622c'}"/>`)}</pattern></defs>
 <rect width="1000" height="640" fill="url(#loam)"/>
 <g fill="none" stroke-linecap="round">
 ${count(17,i=>`<path d="M${i*64} -10q${roll()*200-100} 80 0 210t0 400" stroke="#ed8956" stroke-width="${roll()*6}"/>`)}
 ${['M340 -60Q200 130 198 280T-20 470','M1050 124Q742 90 706 480T470 680','M610 -80Q660 270 409 340T208 710'].map(d=>`<path d="${d}" stroke="#2c101a" stroke-width="78"/><path d="${d}" stroke="#ce5b28" stroke-width="63"/>`).join('')}
 <path d="${path}" stroke="#3c0c17" stroke-width="181"/><path d="${path}" stroke="#d55626" stroke-width="168"/>
 <path d="${path}" stroke="#fcbb74" stroke-width="139"/><path d="${path}" stroke="#ffd990" stroke-width="110"/>
 <path d="${path}" stroke="#af492e" stroke-width="2" stroke-dasharray="3 10"/>
 </g>
 <ellipse cx="500" cy="307" rx="134" ry="77" fill="#341421"/>
 ${count(30,i=>`<ellipse cx="${395+roll()*205}" cy="${273+roll()*68}" rx="13" ry="7" transform="rotate(${roll()*32-16} 490 309)" fill="#fff1b5" stroke="#7e411d" stroke-width="2"/>`)}
 <path d="M440 332L425 267 466 290 500 242 534 290 574 267 560 332Z" fill="#e7a222" stroke="#361417" stroke-width="6"/>
 <path d="M453 299L549 313 M465 314L544 289" stroke="#3c0f17" stroke-width="4"/>
 </svg>`
}
const body=`<svg viewBox="0 0 160 160" class="formic" aria-hidden="true">
 <g fill="none" stroke="#271615" stroke-width="3" stroke-linecap="round">
 <path d="M70 54L38 26 9 23M92 51L105 17 127 3"/>
 <circle cx="9" cy="23" r="3"/><circle cx="127" cy="3" r="3"/>
 ${count(6,i=>`<path class="foot" d="M75 108L${5+i*26} ${89+(i%2)*12}l${i<3?-19:19} 48h${i<3?-10:10}" style="animation-delay:-${i%2*.19}s"/>`)}
 </g>
 <g fill="#251615" stroke="#110c09" stroke-width="2"><ellipse cx="70" cy="105" rx="24" ry="17"/><ellipse cx="39" cy="108" rx="11" ry="6"/><ellipse cx="8" cy="103" rx="29" ry="23"/></g>
 <path d="M-12 94Q1 80 21 91M4 81Q23 100 4 125M21 85Q36 103 21 121M58 101Q68 91 79 98" fill="none" stroke="#d46b37" stroke-width="3"/>
 </svg>`
export class Procession{
 constructor(grid,screens,command,stage){
   this.screens=screens
   if(stage)return
   const form=this.form=document.createElement('form')
   form.className='trailPost'
   form.innerHTML='<div><b>Next crossing</b><button type="button">Turn around ↶</button></div><div><input required maxlength="96" aria-label="Note to next ant" placeholder="Leave a note for the next ant…"><button>Carry</button></div><small></small><details><summary>Received</summary><p></p></details>'
   grid.parentElement.after(form)
   const field=form.querySelector('input')
   form.querySelector('button').onclick=()=>command('ant',{action:'turn'})
   form.onsubmit=async e=>{
     e.preventDefault()
     const line=field.value
     if(await command('ant',{action:'carry',line})&&field.value===line)field.value=''
   }
 }
 set(s){
   this.state=s;this.since=performance.now()
   for(const a of this.screens.values())if(!a.el.querySelector('.formic'))a.el.insertAdjacentHTML('afterbegin',body)
   const box=s.show?.mine?.box
   if(this.form){
     this.form.hidden=!box
     if(box){
       const f=this.form,letters=box.mail.map(q=>q.from+' — '+q.line)
       f.querySelector('small').textContent=box.next?'Carrying “'+box.next+'”':box.sent?'Delivered to '+box.sent:'Your ant swaps hints automatically.'
       f.querySelector('summary').textContent=letters[0]||'Waiting for another ant…'
       f.querySelector('p').textContent=letters.slice(1).join('\n')||'No earlier notes.'
       for(const el of f.querySelectorAll('button,input'))el.disabled=s.paused||s.show.finished
     }
   }
   cancelAnimationFrame(this.frame)
   const move=now=>{
     const dt=now-this.since
     s.players.forEach(({id},i)=>{
       const step=s.show?.trail?.[i]||{x:i/s.players.length,v:0}
       const a=this.screens.get(id)
       if(!a)return
       const lap=step.x+dt*step.v
       const [x,y]=tunnel(lap)
       const w=s.players.length>5?.147:.181
       a.el.style.left=x*100+'%';a.el.style.top=(y+(step.v<0?.034:-.034))*100+'%'
       a.el.style.width=w*100+'%'
       if(step.v)a.el.classList.toggle('turned',tunnel(lap+step.v*110)[0]<x)
       a.el.classList.toggle('contact',s.now+dt-step.last<1250)
       a.el.classList.toggle('carrying',s.me===id&&!!box?.next)
       a.seat={x,y:y+w*.8,w}
     })
     if(!s.paused&&!s.show?.finished&&!matchMedia('(prefers-reduced-motion: reduce)').matches)this.frame=requestAnimationFrame(move)
   }
   move(this.since)
 }
 close(){
   cancelAnimationFrame(this.frame);this.form?.remove()
   for(const a of this.screens.values()){
     a.el.querySelector('.formic')?.remove()
     a.el.classList.remove('turned','contact')
   }
 }
}
