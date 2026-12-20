import {scripts} from './cinema.mjs?v=f5655ce48ba6'
import {btn,line,esc,guest,programme,renderBoard,renderFile} from './ui.js?v=995bac9b348a'
export const games=[
 ['murder','Midnight Murder','Find the killer'],
 ['shoulder','Over Your Shoulder','Catch a lie'],
 ['mystery','The Missing Hum','Truth or dare'],
 ['jam','Borrowed Voices','Trade voices'],
 ['radio','Pirate Choir','Copy four notes'],
 ['film','Cold Read','Stage a scene'],
 ['snap','Shape Tag','Match a silhouette'],
 ['show','Just Between Us Chatbots','Improv in six acts']
]
const instructions={
 film:'Choose a scene and rotate the cast. Turn on your camera and mic when ready. Read your cue, then pass the line. The host can advance, go back or change scenes. Computer parts use available device voices. No recording is made.',
 snap:'The host can choose Hands only before starting. Turn your camera on after choosing. Everyone gets the same eight targets in Shape Snap. Play solo for a personal score. In Tag, one player strikes a pose and everyone else copies it. Take turns leading. On each snap you score up to 100 for overlap. Empty space and spill count against you. If a pose is missed, the turn is skipped. Stand-ins are simulated.',
 murder:'One player is the killer. Show your alibi or fake one. Two people claim the same prop. Check the witness clue, question them and vote. The killer escapes on a tie.',
 shoulder:'Choose a gift. When the agents return, mime it. Check the other player’s mime against your agent’s claim. Tap your agent to switch shoulders. Correct guess +2. Clear mime +1.',
 mystery:'Tell a truth, take a dare or pass. Each turn clears a suspect. Vote for the one left.',
 jam:'Enable the mix to hear effects. Trade controls, then let the AI take over. Your mic sends plain audio. Use headphones to monitor yourself.',
 radio:'Conduct four notes. Everyone else copies. A match scores one. A perfect group earns the conductor two.',
 show:'Choose a line or improvise one. Perform it. Six scenes, then awards.'
}
export function help(format){
 const items=games.filter(([k])=>!format||format===k)
 return items.map(([k,n])=>'<details '+(format?'open':'')+'><summary>'+n+'</summary><p>'+instructions[k]+'</p></details>').join('')+
   '<p class="micro">Make it up. Pass anytime. Ask before recording. Mic and camera start off.</p>'
}
export function menu(op,selected){
 return games.map(([k,n,hint])=>'<button class="choice" data-do="'+op+'" data-val="'+k+'"><b>'+n+'</b><span>'+(k===selected?'Replay':hint)+' ↗</span></button>').join('')
}
export const gameTitle=s=>s.format==='film'?'Cold Read':s.format==='snap'?'Shape Tag':s.format==='murder'?'Midnight Murder':programme(s)
const title=s=>'<h3>'+esc(s)+'</h3>'
const sub=s=>'<p>'+esc(s)+'</p>'
const tag=s=>'<div class="mono">'+esc(s)+'</div>'
const pass=()=>btn('Pass','pass','link')
const next=(host,label='Next')=>host?line(btn(label+' →','cut','link'),btn('Pause','pause','textLink')):''
const choices=(arr,act='submit')=>arr.map((label,i)=>btn(label,act,'candidate',i)).join('')
const input=ph=>'<input id="answer" maxlength="220" placeholder="'+esc(ph)+'" aria-label="Optional answer">'
const files=(name,html)=>html?'<details><summary>'+esc(name)+'</summary>'+html+'</details>':''
const marks={
 key:'<circle cx="21" cy="20" r="12"/><circle cx="21" cy="20" r="7"/><path d="M27 30 53 56 57 52 51 46 56 41 52 37 47 42 42 37 46 33 42 29 38 33 31 26Z"/>',
 glove:'<path d="M22 54V44L8 26Q7 20 12 22L20 28V12Q22 5 26 12V26 7Q29 2 32 7V26 10Q36 5 39 10V27 17Q43 11 46 17V33L41 44V54ZM22 45H41M25 48V53M30 48V53M35 48V53"/>',
 rose:'<path d="M31 60Q39 42 30 27 8 27 13 10Q21 2 36 6 54 9 45 25L30 31M14 12Q40 30 38 12Q35 2 24 14Q37 17 30 11M36 42Q45 33 53 35L35 49M34 51Q17 53 13 35Q26 36 34 51"/>',
 cane:'<path d="M38 58V20C38 2 13 2 13 18A3 3 0 0 0 20 18C20 10 32 11 32 20L34 58ZM32 24H38M34 52H38M32 29H38"/>',
 watch:'<circle cx="32" cy="37" r="21"/><circle cx="32" cy="37" r="18"/><circle cx="32" cy="9" r="5"/><path d="M32 25V37L40 44M28 15H36M16 37h3M45 37h3"/>',
 fan:'<path d="M32 57 4 20Q30 -6 60 20ZM32 57 14 14M32 57 24 9M32 57V8M32 57 41 9M32 57 51 13M13 32Q33 16 51 32"/>',
 scarf:'<path d="M9 14Q41 -4 55 15L40 30 49 49 34 56 27 36 18 54 6 45 20 25ZM15 12L37 54M22 9L44 51M32 8L45 24M43 8L49 20M18 32L25 41M12 39L22 47"/>',
 ring:'<circle cx="32" cy="39" r="18"/><circle cx="32" cy="39" r="14"/><path d="M32 25 16 11 23 4H41L48 11ZM16 11H48M23 4L32 25 41 4"/>',
 midnight:'<circle cx="32" cy="32" r="27"/><circle cx="32" cy="32" r="23"/><path d="M32 12V32L28 16M13 32h4M47 32h4M32 47v4M20 14l3 5M44 14l-3 5M20 50l3-5M44 50l-3-5"/>',
 verdict:'<path d="M20 13 36 29 47 18 31 2ZM16 16 33 33 36 29 20 13ZM31 3 47 19 50 16 34 0ZM6 50 27 27 31 31 10 54ZM24 54H55L58 60H21Z"/>'
}
export function prop(name){
 return '<svg class="stageProp" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(marks[name]||marks.midnight)+'</svg>'
}
function murder(s,stage,host){
 const t=s.show,m=stage?null:t.mine
 if(t.finished){
   return tag(t.caught?'Caught':t.accused?'Wrong guest':'Tie · killer escapes')+
    title(t.killer+' did it.')+t.votes.map(q=>'<div class="player"><span>'+esc(q.name)+'</span>→ '+esc(q.vote)+'</div>').join('')+
    (host?line(btn('Deal again','cut'),btn('Games','games','btn bordered')):'')
 }
 if(s.phase==='alibi'){
   if(!m)return title('Seal your alibis')+sub(t.scene)
   return tag('Private · '+(m.killer?'Killer':'Innocent'))+title(m.killer?'Fake an alibi.':'Show your alibi.')+sub(t.scene)+
     (m.submitted?sub('Sealed. Waiting for the others…'):choices(m.choices.map(q=>'I had the '+q+'.'))+pass())
 }
 const hint='Only one '+t.clue.prop+'. It was '+t.clue.detail+'.'
 return tag(m?.killer?'Killer · divert suspicion':'Witness clue')+(s.props&&!stage?btn('Open the witness letter','witness','btn bordered'):title(hint))+
   (m&&!m.submitted?sub('Question the pair. Tap the killer.'):tag(m?'Vote sealed':'Discuss and vote'))+
   '<div class="suspects">'+t.claims.map((q,i)=>{
     const match=q.prop===t.clue.prop
     const disabled=!m||m.submitted||s.players[i].id===s.me
     return '<button class="candidate'+(match?' duplicate':'')+'" data-do="submit" data-val="'+i+'" '+(disabled?'disabled':'')+'>'+prop(q.prop)+'<b>'+esc(q.name)+'</b><span>'+esc(q.label)+'</span></button>'
   }).join('')+'</div>'+(m&&!m.submitted?pass():'')
}
function shoulder(s,stage,host){
 const t=s.show,m=stage?null:t.mine
 const who=t.partners.find(q=>q.id===s.me)?.name
 if(t.finished)return title(t.sub)+tag(t.foiled+' correct · '+t.fooled+' fooled')+
   (!stage?line(btn('Receipts ↓','credits','link'),host?btn('Games','games'):''):'')
 if(s.phase==='huddle')return title('They’re conspiring.')+sub('At least one label is a lie.')+next(host,'Call back')
 if(s.phase==='unmask')return title('The truth')+t.receipts.map(q=>'<div class="receipt"><strong>+'+q.points+'</strong><b>'+esc(q.partner)+(q.actual===q.claim?' told the truth':' lied')+'</b><p>'+esc(q.sender+' → '+q.name+' · '+q.actual)+'</p></div>').join('')+next(host,t.bar===t.limit?'Scores':'Next')
 if(!m)return title(s.phase==='pack'?'Choose a gift':'Watch the mime')
 if(s.phase==='pack'){
   if(t.submitted)return title('Gift sealed')+sub(m.packed||'Your partner picked.')
   return title('Pick a secret gift.')+'<div class="gifts">'+t.choices.map((q,i)=>'<button class="candidate" data-do="submit" data-val="'+i+'">'+esc(q)+(i===m.suggestion?'<small>'+esc(who)+'’s pick</small>':'')+'</button>').join('')+'</div>'+btn('Let '+who+' pick','pass','link')
 }
 return tag('Mime for '+m.recipient)+title(m.packed)+
   tag('Watch '+m.sender)+(m.hint?sub(m.hint):sub('Watch their hands.'))+
   '<div class="claim"><b>'+esc(who)+'</b> “'+esc(m.claim)+'.”</div>'+
   (t.submitted?tag(m.vote||'Passed'):line(btn('Trust','submit','btn primary',0),btn('Bluff','submit','btn bordered',1))+pass())
}
export function board(s,stage){
 const host=!stage&&s.host===s.me,t=s.show
 if(s.paused)return title('Paused')+sub('Call still live.')+(host?btn('Resume','pause'):'')
 if(t?.film){
   const cast=t.roles.map((role,i)=>'<div class="player"><span>'+esc(role.name)+'</span><b>'+esc(role.id===s.me?'You':guest(s,role.id).name)+'</b></div>').join('')
   if(t.finished)return title('Cut.')+sub(t.title)+(host?btn('Another take','film','btn primary','reset'):'')+cast
   if(s.phase==='casting')return (host?scripts.map((script,i)=>btn(script.title,'scene','candidate'+(t.script===i?' selected':''),i)).join(''):title(t.title))+
    sub(t.note)+cast+(host?line(btn('Recast','film','btn bordered','rotate'),btn('Action','film','btn primary','next')):sub('Waiting for action.'))
   const mine=t.actor===s.me&&!stage,role=t.roles.find(q=>q.id===t.actor),next=t.index===t.count-1?'Cut':'Next line'
   return tag((t.index+1)+' / '+t.count+' · '+role.name)+title(mine?'Your line':guest(s,t.actor).name)+
    '<blockquote>'+esc(t.text)+'</blockquote><p><i>'+esc(t.direction)+'</i></p>'+
    (t.sound?tag('Sound · '+t.sound):'')+
    line(host?btn('Back','film','btn bordered','back'):'',host?btn(next,'film','btn primary','next'):mine?btn(next,'submit'):'')+
    (host?btn('Change scene','film','link','reset'):'')
 }
 if(t?.snap){
   if(s.phase==='lineup')return ''+
     (host?line(btn('Body','input','smallbtn '+(!t.hands?'picked':''),'body'),btn('Hands only','input','smallbtn '+(t.hands?'picked':''),'hands')):'')+
     sub(t.hands?'Tap Hands. Only a drawn silhouette is shared.':'Tap Cam. Step back until your hands fit.')+
     (host?'<div class="modes"><div>'+btn('Shape Snap','playShapes','btn primary wide','random')+sub(t.solo?'Eight shapes. One camera.':'Same shape. Same beat.')+
       '</div><div>'+btn('Tag','playShapes','btn bordered wide','tag')+sub(t.solo?'Trade poses with an AI.':'Trade poses.')+'</div></div>':sub('Waiting for the host.'))
   const scores=s.players.filter(p=>!t.solo||!p.bot).sort((a,b)=>b.score-a.score)
   const winners=scores.filter(q=>q.score===scores[0].score)
   return (t.finished?title(t.solo?scores[0].score+' / 800':!scores[0].score?'No matches':winners.length!==1?'Tie!':winners[0].name==='You'?'You win':winners[0].bot&&s.demo&&s.players.length===2?'AI partner wins':winners[0].name+' wins'):tag('Score'))+
    scores.map(q=>'<div class="player"><span>'+(q.bot&&s.demo&&s.players.length===2?'AI partner':esc(q.name)+(q.bot?' · AI':''))+'</span><b>'+q.score+'</b></div>').join('')+
    (host?t.finished?line(btn('Play again','cut'),btn('Games','games','btn bordered')):btn('Pause','pause','link'):'')
 }
 if(s.phase==='lobby'){
   if((s.format==='snap'||s.format==='film')&&host)return title('Get in frame.')+sub('Invite friends or add a stand-in.')+
    line(btn(s.players.length===1?'Play with AI':s.format==='film'?'Cast →':'Warm up →','start'),s.standins?.length?btn('+ AI','bot','btn bordered'):'')+
    s.players.filter(q=>q.bot).map(q=>'<div class="player"><span>'+esc(q.name)+'</span>'+btn('Remove','remove','warning',q.id)+'</div>').join('')
   if(!host)return title('Waiting for the host')+sub(gameTitle(s))
   return '<div class="formats">'+games.map(([k,n])=>btn(n,'format','smallbtn '+(s.format===k?'picked':''),k)).join('')+'</div>'+
    (s.format==='mystery'?'<select id="casePick" aria-label="Case">'+s.cases.map((c,i)=>'<option value="'+i+'" '+(s.case.index===i?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select>':'')+
    line(btn('Start →','start'),s.standins?.length?btn('+ AI','bot','btn bordered'):'')+
    (s.format==='murder'&&s.players.length<3?sub('AI fills empty seats.'):'')+
    s.players.filter(q=>q.bot).map(q=>'<div class="player"><span>'+esc(q.name)+'</span>'+btn('Remove','remove','warning',q.id)+'</div>').join('')
 }
 if(t?.murder)return murder(s,stage,host)
 if(t?.shoulder)return shoulder(s,stage,host)
 if(t?.jam&&!t.finished)return tag(t.progression)+title(t.title)+sub(t.line)+next(host,s.phase==='duet'?'Finish':'Next')
 if(t?.music&&!t.finished){
   const heard=!!t.musicCue
   const cue=t.leak||(heard?t.submitted?'Conduct or echo the melody.':'Which shape?':t.submitted?'Follow the conductor.':'Choose a shape. Conduct it.')
   return tag(t.progression)+title(t.title)+sub(cue)+
     (heard?'<div class="pitchPlot">'+t.musicCue.map(n=>'<i style="bottom:'+((n-50)*4)+'%"></i>').join('')+'</div>'+(stage?'':btn('Replay','repeat','link')):'')+
     (!stage&&!t.submitted?choices(t.choices)+pass():'')+next(host)
 }
 if(t&&!t.finished){
   return tag(t.progression)+title(t.title)+sub(stage?t.sub:t.task)+
    (!stage&&!t.submitted?choices(t.choices)+input('Your line')+line(btn('Send','post'),pass()):'')+
    (t.answers||[]).map(q=>'<p><b>'+esc(q.name)+'</b> '+esc(q.line)+'</p>').join('')+next(host)
 }
 if(!t&&s.phase==='choose'){
   const mine=s.me===s.actor&&!stage
   return title(mine?'Your turn':guest(s,s.actor).name+'’s turn')+sub(s.case.intro)+
     (mine?line(btn('Truth','pick','btn primary','truth'),btn('Dare','pick','btn bordered','dare'))+pass():'')
 }
 if(!t&&s.phase==='act'){
   const mine=s.me===s.actor&&!stage,a=s.act
   return tag((mine?'Your':guest(s,s.actor).name+'’s')+' '+a.kind)+title(a.prompt)+sub([a.twist,a.extra].filter(Boolean).join(' '))+
     (mine&&s.secret?tag('Private clue')+sub(s.secret.body):'')+(a.response?sub(a.response):'')+
     (mine?input('Your line')+line(btn('Done','done'),pass()):stage?'':line(
       btn('Applaud · '+a.claps,'clap','btn primary','',a.clapped),
       s.config.autoTwist&&!a.extra?btn('Twist','twist','btn bordered'):''))
 }
 if(!t&&s.phase==='vote'){
   const me=guest(s,s.me)
   return tag('Vote · '+s.players.filter(q=>q.voted).length+' / '+s.players.length)+title(s.case.question)+
     (stage?'':me?.voted?sub('Vote sealed'):s.case.suspects.map((q,i)=>
     '<button class="candidate" data-do="ballot" data-val="'+i+'"><b>'+esc(q.name)+'</b><small>'+esc(q.alibi)+'</small></button>').join(''))+
     (host?btn('Close vote','reveal','link'):'')
 }
 return renderBoard(s,stage)
}
export function file(s,stage){
 const t=s.show
 if(!t&&s.phase==='lobby')return ''
 if(t?.film||t?.murder||t?.snap)return ''
 if(t?.shoulder)return files('Scores',s.players.map(q=>'<div class="player">'+esc(q.name)+' + '+esc(t.partners.find(p=>p.id===q.id)?.name)+'<b>'+q.score+'</b></div>').join(''))
 if(t?.jam)return files('Channels',renderFile(s,stage))
 if(t?.music)return files('Scores',s.players.map(q=>'<div class="player">'+esc(q.name)+'<b>'+q.score+'</b></div>').join(''))
 if(t)return (s.phase==='choir'?'<div class="keyboard">'+['Do','Re','Mi','Sol','La'].map((c,j)=>btn(c,'note','smallbtn',[55,57,59,62,64][j])).join('')+'</div>':'')+files('Scene',sub(t.sub)+(t.leak?sub(t.leak):''))
 return s.phase==='vote'?renderFile(s,stage):files('Clues · '+s.evidence.length+' / 3',renderFile(s,stage))
}
