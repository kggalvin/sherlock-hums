export const $=s=>document.getElementById(s)
export const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const shapes={
 mic:'<rect x="9" y="2" width="6" height="14" rx="3"/><path d="M5 10v3a7 7 0 0014 0v-3M12 20v2"/>',
 cam:'<rect x="2" y="5" width="14" height="14" rx="3"/><path d="M16 10l6-4v12l-6-4"/>',
 chat:'<path d="M3 5h18v13H8l-5 4zM8 10h8m-8 4h4"/>',
 agent:'<path d="M2 12Q12 -2 22 12Q12 26 2 12Z"/><circle cx="12" cy="12" r="3"/>',
 desk:'<path d="M4 4h16M4 12h16M4 20h16M8 2v5m8 2v6m-6 2v5"/>',
 sound:'<path d="M3 8h4l6-5v18l-6-5H3zM16 8q4 4 0 8m3-11q6 7 0 14"/>',
 copy:'<rect x="7" y="7" width="14" height="14" rx="3"/><path d="M3 16V3h13"/>'
}
export const icon=(s,off=false)=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">'+shapes[s]+(off?'<path d="M2 2L22 22" stroke-width="2.5"/>':'')+'</svg>'
export const btn=(label,act,cls='btn primary',arg='',disabled=false)=>'<button type="button" class="'+cls+'" data-do="'+act+'" data-val="'+esc(arg)+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>'
export const line=(...a)=>'<div class="line">'+a.join('')+'</div>'
const tag=t=>'<div class="mono">'+esc(t)+'</div>'
const title=t=>'<h3>'+esc(t)+'</h3>'
const para=t=>'<p>'+esc(t)+'</p>'
const box=(label,body,cls='bubble')=>'<div class="'+cls+'">'+tag(label)+para(body)+'</div>'
const secrets=s=>s.map(t=>t.name).join(', ')
const answersInput=ph=>'<input id="answer" maxlength="220" placeholder="'+esc(ph)+'" aria-label="Optional answer">'
export const formatName='Just Between Us Chatbots'
export const guest=(s,id)=>s.players.find(p=>p.id===id)
export const rules='<p><b>Get everyone on the call.</b> Host a game and send the invitation. Up to six people can join with a screen name. Alone? Start with a stand-in or pick up to five. These built-in players take their own turns without an account.</p>'+
  '<h4>Case files</h4><ol><li>Choose truth or dare when the light finds you. Speak, mime, sing, type or pass. Inventing is allowed.</li><li>Coil adds a twist. The others can applaud or send a second twist. A completed turn gets one point plus one per clap. Every turn releases evidence, even a pass.</li><li>Three alibis check out. Everyone votes privately for the remaining suspect. A correct vote earns three points. Highest approval wins.</li></ol>'+
  '<h4>'+formatName+'</h4><p>Make a live broadcast, give advice, shoot an imaginary film, sing in a chorus, stage a coup and give awards. Read your own assignment. Choose a cue or write one, then play it out. After everyone responds, the show moves on. Every contribution gets a point. Only humans decide the coup.</p>'+
  '<h4>Pirate Choir</h4><p>Conduct four notes with your hand. The listeners try to match the melody. Each correct echo earns one point. A perfect ensemble gives two points to the conductor. A dissenter can steal the baton.</p>'+
  '<p>The room runs inside the host’s tab. Keep it open and awake. Closing or reloading that tab ends the call.</p><p>Velvet cues the lights, audio mix and chorus. Moth whispers privately. Coil complicates everything. Use <b>Agent</b> to summon the choir or change your costume.</p>'+
  '<p class="micro">Mic and camera start off. Only you can switch them on. Other players may hear or see what you send. The game does not record media. No personal secrets required.</p>'
export const resetBtn=()=>btn('Back to lobby','reset','btn primary wide')
function lobby(s){
 const solo=s.players.length===1, available=s.standins||[], bots=s.players.filter(p=>p.bot)
 const pick=available.length?'<label>Choose a stand-in<select id="standin">'+available.map(p=>
   '<option value="'+esc(p.name)+'">'+esc(p.name+' · '+p.style)+'</option>').join('')+'</select></label>':''
 const prompt=solo?'Play now with one stand-in, or add up to five.':s.players.length+' of 6 seats filled.'
 const start=solo&&available.length?'Start with '+available[0].name+' →':'Start show →'
 return pick+
   '<div class="micro">'+prompt+' Built-in players take their own turns.</div>'+
   line(btn(start,'start'),available.length?btn('+ Add stand-in','bot','btn bordered'):'')+
   bots.map(p=>'<div class="player"><span>'+esc(p.name+' · '+p.style)+'</span>'+btn('Remove','remove','warning',p.id)+'</div>').join('')+
   '<div class="hostlinks">'+btn('Open TV screen ↗','tv','link')+btn('Manage seats','desk','link')+'</div>'
}
export function renderBoard(s,stage){
 const host=!stage&&s.host===s.me,p=guest(s,s.me),actor=guest(s,s.actor),mine=!stage&&s.me===s.actor,file=s.case
 const claim=''
 if(s.paused)return title('Hold that thought.')+para('The host paused the show. Video chat is still live.')+(host?btn('Resume','pause'):claim)
 if(s.phase==='lobby'){
  const isShow=s.format==='show',music=s.format==='radio'
  return tag('Pick a programme')+(host?'<div class="formats">'+['mystery','show','radio'].map((n,i)=>btn(['Mystery','Variety','Choir'][i],'format','smallbtn '+(n===s.format?'picked':''),n)).join('')+'</div>':'')+
   (music?title('Pirate Choir')+para('Conduct with one hand. Guess the tune. Everyone’s mistakes become the harmony.'):isShow?title(formatName)+para('Six acts. Get interviewed, make a silent film, sing with the agents and vote on a revolt.'):
    (host?'<label>Tonight’s case<select id="casePick">'+s.cases.map((c,i)=>'<option value="'+i+'" '+(file.index===i?'selected':'')+'>'+esc(c)+'</option>').join('')+'</select></label>':title(file.title))+para(file.intro))+
   (host?lobby(s):
    para('Waiting for '+guest(s,s.host)?.name+' to start the show.')+claim)
 }
 if(s.show?.music){
  const t=s.show
  let html=tag(t.progression)+title(t.title)+para(stage?t.sub:t.task)
  if(t.musicCue&&!t.finished)html+='<div class="pitchPlot" aria-label="Melody contour">'+t.musicCue.map(n=>'<i style="bottom:'+((n-50)*4)+'%"></i>').join('')+'</div>'
  if(t.musicCue&&!stage&&!t.finished)html+=btn('↻ Hear it again','repeat','link')
  if(!stage&&!t.submitted)html+='<div class="options">'+t.choices.map((c,i)=>btn(c,'submit','candidate',i)).join('')+'</div>'+btn('Pass','pass','textLink')
  if(t.leak&&!t.finished&&!stage)html+=box('Velvet',t.leak)
  if(t.finished)html+=t.credits.slice(1).map(c=>para(c)).join('')+line(btn('Save set list ↓','credits','btn lilac'),host?resetBtn():'')
  else html+=t.answers.map(a=>'<div class="player"><b>'+esc(a.name)+'</b><span>'+esc(a.line)+'</span></div>').join('')+(host?line(btn('Advance →','cut','link'),btn('Pause','pause','textLink')):'')
  return html+claim
 }
 if(s.show){
  const t=s.show
  let go=tag(t.progression)+title(t.title)+para(stage?t.sub:t.task)
  if(t.leak)go+=box('Leaked · agents only',t.leak)
  if(!stage&&!t.submitted&&!t.finished){
   go+='<div class="options">'+t.choices.map((c,i)=>btn(c,'submit','candidate',i)).join('')+'</div>'+answersInput(t.placeholder||'Write your own line')+
    line(btn('Send my line','post'),btn('Pass','pass','link'))
  }else if(t.submitted&&!t.finished&&!stage)go+=tag('Your cue is in · Play it out')
  if(t.answers?.length)go+='<div class="quotes">'+t.answers.map(a=>'<p><b>'+esc(a.name)+'</b>　'+esc(a.line)+'</p>').join('')+'</div>'
  if(t.credits?.length)go+='<div class="credits">'+t.credits.map(a=>para(a)).join('')+'</div>'
  if(t.finished)go+=line(btn('Save playbill ↓','credits','btn lilac'),host?resetBtn():'')
  else if(host)go+=line(btn('Cut to next act →','cut','link'),btn('Pause','pause','textLink'))
  return go+claim
 }
 if(s.phase==='choose'){
  return tag('Turn '+s.number+' / '+s.total)+title(mine?'You’re in the hot seat.':actor.name+' has the floor.')+
   '<p id="introCase">'+esc(file.intro)+'</p>'+
   (mine?para('Choose a prompt. Perform it live or type it. A pass still releases your clue.')+
    line(btn('Truth','pick','btn primary','truth'),btn('Dare','pick','btn lilac','dare'))+btn('Pass this turn','pass','link'):
    para('Will it be truth or dare? Watch for a chance to meddle.'))+claim
 }
 if(s.phase==='act'){
  const a=s.act
  return tag((mine?'Your':actor.name+'’s')+' '+a.kind)+title(a.prompt)+box('Coil’s twist',a.twist+(a.extra?' And… '+a.extra:''))+
   (mine&&s.secret?box('Private evidence · hint at it',s.secret.body,'clue'):'')+
   (a.response?box(actor.name+' · stand-in',a.response):'')+
   (mine?answersInput('Optional typed answer')+line(btn('Done · release clue','done'),btn('Pass','pass','link')):
     stage?'':line(btn(a.clapped?'Applauded ✓':'Applaud','clap','btn primary','',a.clapped),s.config.autoTwist&&!a.extra?btn('Send a twist','twist','btn bordered'):''))+
   '<div class="micro">'+a.claps+' applause · '+(a.extra?'Second twist live':s.config.autoTwist?'Second twist at 16s':'One twist only')+'</div>'+claim
 }
 if(s.phase==='vote'){
  const voted=s.players.filter(q=>q.voted).length
  return tag('Secret ballot · '+voted+' / '+s.players.length)+title(file.question)+
    para('Three alibis check out. Read the case file, then vote for the suspect still in doubt.')+
    (stage?'':p?.voted?box('Vote sealed',file.suspects[p.vote].name+' · waiting for the others'):file.suspects.map((q,i)=>
    '<button class="candidate" data-do="ballot" data-val="'+i+'"><b>'+esc(q.name)+'</b><small>'+esc(q.alibi)+'</small></button>').join(''))+
    (host?btn('Close voting early','reveal','textLink'):'')+claim
 }
 const ranked=[...s.players].sort((a,b)=>b.score-a.score)
 const win=secrets(ranked.filter(q=>q.score===ranked[0].score))
 return tag('Case closed')+title(file.suspects[s.answer].name+' did it.')+para('Their alibi fell apart. The other three were accounted for.')+
  box('Highest approval',win,'clue')+ranked.map(q=>'<div class="player"><span>'+esc(q.name)+(q.bot?' · stand-in':'')+'</span><small>'+esc(file.suspects[q.vote]?.name||'Abstained')+(s.answer===q.vote?' ✓':'')+'</small><strong>'+q.score+' pts</strong></div>').join('')+
  (host?line(resetBtn()):claim)
}
export function renderFile(s,stage){
 if(s.format==='radio')return '<h4>Pass the baton</h4>'+para(s.show?.sub||'A unanimous match earns the conductor two points. An unexpected echo can steal the next solo.')+'<div class="programme">'+s.players.map(q=>'<span>'+esc(q.name)+' · '+q.score+'</span>').join('')+'</div>'
 if(s.show||s.phase==='lobby'&&s.format==='show'){
   const a=['News','Interview','Cinema','Choir','Coup','Awards'],i=['broadcast','interview','cinema','choir','coup','coronation'].indexOf(s.phase)
   return '<h4>'+formatName+'</h4><div class="programme">'+a.map((n,j)=>'<span class="'+(i===j?'on':'')+'">'+n+'</span>').join('')+'</div>'+
   para(s.show?.sub||'One moment you’re the anchor. Next, the agents have cast you in their movie.')+
   (s.phase==='choir'?'<div class="keyboard">'+['Do','Re','Mi','Sol','La'].map((c,j)=>btn(c,'note','smallbtn',[55,57,59,62,64][j])).join('')+'</div>':'')
 }
 return '<div class="row"><h4>'+esc(s.case.question)+'</h4><span class="mono">'+s.evidence.length+' / 3 clues</span></div>'+
  (s.phase==='lobby'?para('The agents know who’s lying. Perform to unlock their evidence.'):para(s.case.intro))+
  '<div class="evidence">'+s.case.suspects.map((q,i)=>{
     const clue=s.evidence.find(t=>t.index===i)
     return '<section class="'+(clue?'good':'')+'">'+(clue?tag('Proof'):'')+'<strong>'+esc(q.name)+'</strong>'+para(clue?clue.body:'“'+q.alibi+'”')+'</section>'
   }).join('')+'</div>'
}
