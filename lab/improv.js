import {cards,reply} from './improv-cards.mjs?v=7ff94a6'
const text=(s,n=250)=>typeof s==='string'&&s.length<=n
const valid=c=>!!c&&text(c.name,65)&&text(c.focus,50)&&text(c.tradition,50)&&text(c.play,360)&&text(c.solo,360)&&Number.isInteger(c.min)&&c.min>=2&&c.min<=5
export function validCard(v){
 return valid(v?.card)&&Number.isInteger(v.beat)&&v.beat>=0&&text(v.line,200)&&text(v.cue)
}
export function mount(root,send,n,prompt){
 let current,session,voice=false,alive=true,working=false
 const key='little-games/improv/1'
 let local=[]
 try{local=JSON.parse(localStorage.getItem(key)||'[]').filter(valid).slice(0,100)}catch{}
 const all=[...cards,...local]
 root.innerHTML=`<div class="catalogue"><div>
 <h3>Exercise index</h3>
 <input type="search" placeholder="Name, focus or tradition" aria-label="Find exercises">
 <select aria-label="Filter exercise index"><option>All traditions</option><option>After Viola Spolin</option><option>After Augusto Boal</option><option>After Keith Johnstone</option><option>Classroom games</option><option>My exercises</option></select>
 <p class="mono" id="matches"></p><div class="collection"></div>
 <details><summary>Write an exercise</summary>
 <form id="author"><input name="title" required maxlength="65" placeholder="Exercise name"><textarea name="play" required maxlength="360" placeholder="Rule for the room"></textarea><textarea name="solo" required maxlength="360" placeholder="Solo version"></textarea><button>Save here &amp; share with cast</button></form></details>
 </div><div><small id="tradition"></small><h3 id="title"></h3>
 <p id="task"></p><details><summary id="alt"></summary><p id="second"></p></details>
 <div class="offer" aria-live="polite"><p id="line"></p><p id="answer"></p></div>
 <form id="offers"><input maxlength="200" placeholder="Your line for the room (optional)" aria-label="Your line">
 <button class="hot">Next offer</button><button type="button" id="pass">Pass / new exercise</button></form>
 <button id="speak" aria-pressed="false">Voice</button>
 <button id="ai" aria-pressed="false">Use on-device AI</button>
 <p id="partner" class="mono"></p>
 <small>Fictional situations only. Pass whenever you like. Custom cards stay in this browser until you play them. All offers go to the cast.</small>
 </div></div>`
 const $=id=>root.querySelector('#'+id)
 const search=root.querySelector('input'),filter=root.querySelector('select'),list=root.querySelector('.collection')
 function listCards(){
   list.replaceChildren()
   for(const c of all){
     if(filter.selectedIndex&&c.tradition!==filter.value)continue
     if(!Object.values(c).join(' ').toLowerCase().includes(search.value.toLowerCase()))continue
     const b=document.createElement('button'),small=document.createElement('small')
     b.textContent=c.name
     small.textContent=c.focus+' · solo / '+c.min+'+'
     b.append(small);b.onclick=()=>start(c);list.append(b)
   }
   $('matches').textContent=list.children.length+' exercises'
 }
 function start(card){
   send({card,beat:0,line:'',cue:'Begin when you are ready.'})
 }
 listCards();search.oninput=filter.onchange=listCards
 $('author').onsubmit=e=>{
   e.preventDefault()
   const f=new FormData(e.target)
   const card={name:f.get('title'),play:f.get('play'),solo:f.get('solo'),tradition:'My exercises',focus:'Custom',min:2}
   if(!valid(card))return
   local.unshift(card);all.unshift(card)
   try{localStorage.setItem(key,JSON.stringify(local.slice(0,100)))}catch{$('partner').textContent='Storage unavailable. This card lasts until reload.'}
   search.value='';filter.value='My exercises';listCards();start(card);e.target.reset()
 }
 $('pass').onclick=()=>start(all[(Math.max(0,all.findIndex(c=>c.name===current?.card.name))+1)%all.length])
 function speak(line){
   if(!voice||!window.speechSynthesis)return
   speechSynthesis.cancel()
   const msg=new SpeechSynthesisUtterance(line);msg.rate=.95
   speechSynthesis.speak(msg)
 }
 $('speak').disabled=!window.speechSynthesis
 $('speak').onclick=()=>{
   voice=!voice;$('speak').setAttribute('aria-pressed',voice)
   if(voice)speak($('task').textContent)
   else speechSynthesis.cancel()
 }
 const fallback=()=>{$('partner').textContent='Rule-based partner · '+(window.LanguageModel?'Optional browser AI may download a model.':'Browser AI unavailable here.')}
 fallback()
 $('ai').disabled=!window.LanguageModel
 $('ai').onclick=async()=>{
   if(session){session.destroy();session=null;fallback()}
   else{
     $('ai').disabled=true;$('partner').textContent='Preparing the local model…'
     try{
       if(await LanguageModel.availability()==='unavailable')throw Error()
       session=await LanguageModel.create({initialPrompts:[{role:'system',content:'You are a generous English-speaking improv acting partner. Answer in character in a single performable line under 25 words. Accept a detail, then complicate it. Keep fictional scenes suitable for a mixed-age class.'}]})
       if(!alive){session.destroy();return}
       $('partner').textContent='On-device AI partner'
     }catch{if(alive)$('partner').textContent='No local model available. Using the rule-based partner.'}
   }
   if(alive){$('ai').setAttribute('aria-pressed',!!session);$('ai').disabled=false}
 }
 $('offers').onsubmit=async e=>{
   e.preventDefault()
   if(working||!current)return
   const v=current,line=e.target.querySelector('input').value.trim()
   let cue=reply(v.card,v.beat,line)
   if(session){
     working=true;$('partner').textContent='Listening…'
     try{
       const out=await session.prompt([$('task').textContent,v.cue,line||'Offer a change.'].join('\n'),{signal:AbortSignal.timeout(12000)})
       if(out.trim())cue=out.trim().slice(0,250)
       if(alive)$('partner').textContent='On-device AI partner'
     }catch{if(alive)$('partner').textContent='Using a rule-based offer this turn.'}
     working=false
   }
   if(alive&&current===v){
     send({card:v.card,beat:v.beat+1,line,cue});e.target.reset()
   }
 }
 return {
   open(){start(cards[0])},
   advance(){$('offers').requestSubmit()},
   change(){start(all[Math.floor(Math.random()*all.length)])},
   update(v){
     if(!validCard(v))return
     current=v
     const c=v.card,solo=n<c.min
     $('title').textContent=c.name;$('tradition').textContent=c.tradition+' · '+c.focus
     $('task').textContent=solo?c.solo:c.play
     $('alt').textContent=solo?'Group rule · '+c.min+'+':'Solo rule'
     $('second').textContent=solo?c.play:c.solo
     $('line').textContent=v.line?'Cast — '+v.line:''
     $('answer').textContent='Understudy — '+v.cue
     prompt(c.name,$('task').textContent,v.beat?v.cue:'')
     speak(v.beat?v.cue:$('task').textContent)
   },
   close(){alive=false;session?.destroy();if(voice)speechSynthesis.cancel()}
 }
}
