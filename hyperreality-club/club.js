import {Room} from './room.js?v=801105e22ab8'
import {Stage,symbol,symbols,symbolAt,canSeePanel} from './stage.js?v=801105e22ab8'
import {ClubVoice} from './club-voice.js?v=801105e22ab8'
import {SpeechInput} from './speech-input.js?v=801105e22ab8'
import {Conversation} from './conversation.js?v=801105e22ab8'
import {linesFor,reply} from './agents.js?v=801105e22ab8'

const $=id=>document.getElementById(id)
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const markup=(el,value)=>{if(el._markup!==value){el.innerHTML=value;el._markup=value}}
const shapes={
 down:'<path d="m5 9 7 7 7-7"/>',
 human:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2c0-8 16-8 16 0v2z"/>',
 circle:'<circle cx="12" cy="12" r="5"/><circle cx="12" cy="2.5" r="1.6"/><circle cx="12" cy="21.5" r="1.6"/><circle cx="2.5" cy="12" r="1.6"/><circle cx="21.5" cy="12" r="1.6"/>',
 across:'<path d="M1 12Q12 -2 23 12Q12 26 1 12Z"/><circle cx="12" cy="12" r="4"/>',
 invite:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2q0-6 7-6t7 6v2M19 8v6m-3-3h6"/>',
 panel:'<rect x="2.5" y="4" width="19" height="16" rx="1"/><path d="M15 4v16"/>',
 mic:'<rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3"/>',
 cam:'<rect x="2" y="5" width="13" height="14" rx="2"/><path d="m15 10 7-4v12l-7-4z"/>',
 sound:'<path d="M3 9h4l5-5v16l-5-5H3Z M16 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
 leave:'<path d="M10 3H4a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h6M8 12h13m-5-5 5 5-5 5"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',send:'<path d="m3 4 18 8-18 8 3-8Zm3 8h14"/>',
 space:'<path d="M3 5v14m18-14v14M6 12h12m-9-3-3 3 3 3m6-6 3 3-3 3"/>',
 drag:'<path d="M3 12h18m-4-4 4 4-4 4M7 8l-4 4 4 4M12 3v18M9 6l3-3 3 3m-6 12 3 3 3-3"/>'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+shapes[k]+'</svg>'
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
const btn=(label,action,cls='btn',v='')=>'<button class="'+cls+'" data-do="'+action+'" data-val="'+esc(v)+'">'+esc(label)+'</button>'
const streams=new Map(),tally=new Set()
let s,room,stage,local={},mode='circle',speaking=null,audible=true,puzzle=null,chatter=0,playOnConnect=false
let panel='',status='',noticeTimer,warned=false,rejoinTimer
let preview=null,previewTimer,lastSpeech=null,speechRequest=0
const get=id=>s?.seats.find(q=>q.id===id)
const host=()=>s?.me===s?.host
const projected=q=>preview&&q&&(q.id===s.me||(q.agent&&preview.linked))?{...q,near:preview.near,far:preview.far}:q
const mySeat=()=>projected(get(s?.me))
const partner=()=>get(s?.pair)
const number=q=>s.seats.findIndex(t=>t.id===q.id)+1
const label=q=>String(number(q))
const seat=q=>'Seat '+label(q)
const voice=new ClubVoice({
 onSpeaking:(id,on)=>{speaking=on?id:null;watchSpeech();paintTable()},
 onHum:id=>{
  const q=partner()
  if(!q?.agent||q.id!==id||!audible||!local.mic)return
  if(puzzle&&canSee(q))actor(linesFor(q.name)['hint'+symbolAt(mySeat().angle)])
  else actor(linesFor(q.name).story)
 }
})
const conversation=new Conversation()
let resumeTimer,voicing=false,question=null,voiceStatus=''
const agentStatus=text=>{if($('agentState').textContent!==text)$('agentState').textContent=text}
const ear=new SpeechInput(agentStatus,(id,text)=>{
 if(partner()?.agent&&s.pair===id&&local.mic&&!room.intent&&!room.ending)submitText(text)
})
function watchSpeech(){
 clearTimeout(resumeTimer)
 const q=partner()
 const mic=q?.agent&&local.mic&&$('transcribe').checked&&!document.hidden&&
   !room.intent&&!room.ending&&streams.get(s.me)?.getAudioTracks().find(t=>t.readyState==='live')
 if(!mic||voicing||speaking||question){
   ear.stop()
   agentStatus(question?.status||(voicing&&!speaking?voiceStatus:''))
   return
 }
 const delay=voice.quietUntil-performance.now()
 if(delay>0){resumeTimer=setTimeout(watchSpeech,delay+10);return}
 ear.start(q.id,mic,voice.audio)
}
$('transcribe').onchange=watchSpeech
$('improvise').onchange=()=>{
 if(!$('improvise').checked){
   question=null
   conversation.close()
   watchSpeech()
 }
}
document.addEventListener('visibilitychange',watchSpeech)
function watchHum(){
 watchSpeech()
 const q=partner()
 if(q?.agent&&local.mic&&audible)voice.listen(q.id,streams.get(s.me))
 else voice.listen(null)
}
function notice(message){
 if($('panel').open){$('dialogError').textContent=message;return}
 clearTimeout(noticeTimer)
 $('notice').textContent=message
 $('notice').hidden=false
 noticeTimer=setTimeout(()=>$('notice').hidden=true,3800)
}
function modal(key,title,body){
 panel=key
 $('dialogTitle').textContent=title
 $('inside').innerHTML=body
 $('dialogError').textContent=''
 if(!$('panel').open)$('panel').showModal()
}
function close(){panel='';$('panel').close()}
$('panel').onclose=()=>{if(!$('panel').open)panel=''}
function renderControls(){
 for(const [id,flag,word] of [['mic',local.mic,'Mic'],['cam',local.cam,'Camera'],['sound',audible,'Sound']]){
   $(id).setAttribute('aria-pressed',String(!!flag))
   $(id).lastElementChild.textContent=word+(flag?' on':' off')
   $(id).disabled=id!=='sound'&&!!local.busy
 }
}
// Local changes update the picture on every input. Room coalesces network
// traffic, so older snapshots may arrive while a slider is still moving.
function syncPov(){
 const q=mySeat()
 $('agentLink').hidden=!host()
 $('syncAgents').checked=host()&&(preview?.linked??!!s.syncAgents)
 for(const key of ['near','far']){
   if($(key).valueAsNumber!==q[key])$(key).value=q[key]
   $(key+'Value').textContent=q[key]+'%'
 }
}
function setPov(near,far){
 if(!s)return
 const linked=host()&&$('syncAgents').checked
 preview={near,far,linked}
 clearTimeout(previewTimer)
 previewTimer=setTimeout(()=>{
   preview=null
   if(s){syncPov();paintTable();refreshGame()}
 },1800)
 syncPov();paintTable();refreshGame()
 room.pov(near,far,linked)
}
for(const key of ['near','far'])$(key).oninput=()=>setPov($('near').valueAsNumber,$('far').valueAsNumber)
$('syncAgents').onchange=()=>setPov($('near').valueAsNumber,$('far').valueAsNumber)
$('resetPov').onclick=()=>setPov(0,75)
// A personal display preference. It never alters anyone's lens or room state.
const paletteKey='hyperreality.circle.colors.v1'
function colorControls(){
 const light=$('light').valueAsNumber
 $('lightValue').textContent=(light>0?'+':'')+light+'%'
 try{localStorage.setItem(paletteKey,JSON.stringify({blend:$('blend').value,light}))}catch{}
 paintTable()
}
try{
 const saved=JSON.parse(localStorage.getItem(paletteKey))
 if(saved&&[...$('blend').options].some(o=>o.value===saved.blend)){
   $('blend').value=saved.blend
   if(Number.isFinite(saved.light))$('light').value=saved.light
 }
}catch{}
$('blend').onchange=$('light').oninput=colorControls
$('resetColors').onclick=()=>{
 $('blend').value='balanced';$('light').value=0;colorControls()
}
colorControls()
function dragHint(){
 const text=mode==='across'?'Drag to move around the room.':
   host()&&s?.seats.some(q=>q.agent)?'Drag YOU or an agent.':'Drag YOU to move.'
 markup($('dragHint'),icon('drag')+text)
}
function setView(view){
 mode=view
 for(const id of ['circle','across'])$(id).setAttribute('aria-pressed',String(id===view))
 $('floor').dataset.view=view
 dragHint()
 paintTable()
}
function showPanel(visible){
 if(visible)$('messages').after($('agentState'))
 else $('floor').append($('agentState'))
 $('desk').hidden=!visible
 $('sidebar').setAttribute('aria-expanded',String(visible))
 $('sidebar').title=visible?'Hide panel':'Show panel'
 if(visible){
   $('sidebar').classList.remove('unread')
   $('messages').scrollTop=$('messages').scrollHeight
 }
}
function showTable(){
 $('desk').scrollTop=0
 if(matchMedia('(max-width:900px)').matches)
   requestAnimationFrame(()=>$('stage').scrollIntoView({block:'start',behavior:'instant'}))
}
function createStage(){
 return new Stage($('stage'),{
  personIcon:icon('human'),
  onMove:angle=>room?.move(angle),
  onMoveAgent:(id,angle,commit)=>room?.placeAgent(id,angle,commit),
  onSelect:toggleTube,
  voice,
  onCutout:(id,state)=>{
   if(id===s?.me&&state==='fallback'&&!warned){
     warned=true
     notice('Using a fixed camera cutout. Parts of your background may show.')
   }
  }
 })
}
function paintTable(){
 if(!s||!stage)return
 stage.set({mode,blend:$('blend').value,light:$('light').valueAsNumber,
   host:host(),game:!!puzzle,me:s.me,pair:s.pair,selected:s.pair,players:s.seats.map(q=>({
   ...projected(q),name:label(q)+(q.id===s.me?' YOU':''),
   avatar:q.portrait,bot:q.agent,stream:streams.get(q.id)||null,
   speaking:q.id===speaking,muted:true,number:number(q)
 }))})
}
function freeGuest(){
 const options=s.seats.filter(q=>q.avail&&q.id!==s.me)
 return options.find(q=>canSee(q))||options[0]
}
function directory(){
 const a=host()
 const n=s.seats.filter(q=>!q.agent).length
 const mode=s.demo?'Public test':s.solo?'Solo':'Invite only'
 $('roomMode').hidden=false
 $('roomMode').firstElementChild.textContent=mode+(s.solo?'':' · '+(s.ready?n+(n===1?' person':' people'):'Offline'))
 $('roomMode').title='Room options'
 $('roomCode').hidden=s.solo||s.demo
 $('roomCode').textContent=s.ready?s.code:'Invite'
 $('add').hidden=$('space').hidden=!a
 $('add').disabled=s.seats.length>=8
 $('add').lastChild.textContent=$('add').disabled?'Full · 8/8':'Add agent'
 $('roomLabel').textContent='Seats · '+s.seats.length+' / 8'
 markup($('directory'),s.seats.map(q=>{
  const own=q.id===s.me,live=q.id===s.pair,busy=!q.avail&&!live
  const title=own?label(q)+' YOU':(live?'Disconnect from ':busy?'Occupied · ':'Connect to ')+label(q)+(q.agent?' · AI voice':' · Person')
  return '<div class="guest'+(own?' own':'')+'"><button class="guestLink" data-do="tube" data-id="'+esc(q.id)+'" aria-label="'+title+'" title="'+title+'" aria-pressed="'+live+'" '+(own||busy?'disabled':'')+'><span class="num">'+label(q)+(own?' YOU':q.agent?'':icon('human'))+'</span></button>'+
    (q.agent&&a?'<button class="remove" data-do="remove" data-id="'+esc(q.id)+'" aria-label="Remove '+seat(q)+'" title="Remove '+seat(q)+'">×</button>':'')+'</div>'
 }).join(''))
}
function setReceiver(){
 watchHum()
 // Stage video elements are always muted. Only this one device can ever
 // receive a speaker stream and the old one is detached before a new connection.
 const el=$('receiver'),q=partner()
 const stream=q&&!q.agent&&q.pair===s.me?streams.get(q.id):null
 const source=stream?.getAudioTracks().some(t=>t.readyState==='live')?stream:null
 el.muted=!audible||!source
 if(el.srcObject!==source){el.pause();el.srcObject=source}
 if(audible&&source&&el.paused)el.play().then(()=>{
   if(el.srcObject===source)$('listen').hidden=true
 }).catch(()=>{
   if(el.srcObject===source&&audible)$('listen').hidden=false
 })
 if(!audible||(!q?.agent&&(!source||!el.paused)))$('listen').hidden=true
}
$('mono').onchange=()=>$('stage').classList.toggle('monochrome',$('mono').checked)
function toggleTube(id){
 const q=get(id)
 if(!q||id===s.me)return
 if(s.pair===id){room.disconnect();watchSpeech();return}
 if(!q.avail)return notice(label(q)+' is already connected.')
 if(audible)voice.unlock()
 room.connect(id)
 watchSpeech()
}
function say(sender,line){
 const row=document.createElement('p'),label=document.createElement('b')
 if(sender!=='YOU'){
   label.dataset.partner=''
   if($('desk').hidden)$('sidebar').classList.add('unread')
 }
 label.textContent=sender+'　'
 row.append(label,document.createTextNode(line))
 const log=$('messages')
 log.append(row)
 if(log.children.length>32)log.firstChild.remove()
 log.scrollTop=log.scrollHeight
}
function silence(){
 speechRequest++
 voicing=false
 voice.stop()
 watchSpeech()
}
async function speakLast(){
 const q=partner()
 if(!q?.agent||!audible||!lastSpeech)return
 const token=++speechRequest
 voicing=true
 watchSpeech()
 $('listen').hidden=true
 const played=await voice.speak(q.id,q.name,lastSpeech)
 if(token===speechRequest){voicing=false;watchSpeech()}
 if(!played&&token===speechRequest&&audible&&s?.pair===q.id){
   $('listen').hidden=false
   notice('Voice playback failed. Check your sound and tap Enable sound to retry.')
 }
}
function actor(text,generated=false){
 const q=partner()
 if(!q?.agent)return
 conversation.cancel()
 question=null
 voiceStatus=generated?(voice.voiceReady?'Preparing voice…':'Loading local voice · 18 MB…'):''
 say(label(q),text)
 lastSpeech=text
 if(audible)speakLast()
 else watchSpeech()
}
function link(){
 const q=partner()
 const agent=q||s.seats.find(t=>t.avail&&t.agent)
 $('idle').hidden=!!q
 $('talk').hidden=!q
 $('detach').hidden=!q
 $('hear').hidden=!agent?.agent
 $('hear').lastElementChild.textContent=q?'Replay voice':agent?'Hear '+label(agent):''
 $('connection').textContent=q?'Chat · '+label(q):'Chat'
 if(q){
   $('detach').textContent=label(q)+' ×'
   $('detach').title='Disconnect from '+label(q)
   $('detach').setAttribute('aria-label',$('detach').title)
 }
}
function update(state){
 const previous=s
 s=state
 const changed=previous?.pair!==s.pair
 for(const id of streams.keys())if(!get(id))streams.delete(id)
 if(changed){
   question=null;conversation.reset();voiceStatus=''
   silence();lastSpeech=null;puzzle=null;chatter=0
   $('listen').hidden=true;$('sidebar').classList.remove('unread')
   $('messages').replaceChildren();$('message').value=''
 }else if(s.pair&&previous.seats.findIndex(q=>q.id===s.pair)!==number(partner())-1){
   for(const el of $('messages').querySelectorAll('[data-partner]'))el.textContent=label(partner())+'　'
 }
 dragHint();syncPov();directory();link();setReceiver();paintTable()
 if(changed&&partner()){
   showTable()
   if(playOnConnect)beginGame()
   else if(partner().agent)actor(linesFor(partner().name).hello)
   else notice('Connected to '+label(partner())+'. Tap the same number to disconnect.')
 }
 if(changed)playOnConnect=false
 refreshGame()
 if(panel==='invite')inviteState()
}
function createRoom(){
 const r=new Room({
  onState:value=>{if(room===r)update(value)},
  onLocal:info=>{if(room!==r)return;local=info;watchHum();renderControls();if(s)link();if(info.error)notice(info.error)},
  onStream:(id,stream)=>{if(room!==r)return;if(stream)streams.set(id,stream);else streams.delete(id);setReceiver();paintTable()},
  onMessage:({from,text})=>{if(room===r&&from===s?.pair)say(label(partner()),text)},
  onGame:move=>{if(room===r)receiveGame(move)},
  onStatus:(type,message)=>{
   if(room!==r)return
   status=message||''
   if(type==='closed'&&s){
     if(s.demo)return rejoin()
     return endSession(message)
   }
   if(type==='error'){playOnConnect=false;watchSpeech();notice(message)}
   if(panel==='invite')inviteState()
  }
 })
 return r
}

// A round starts with the wall behind the partner, never your own.
// Moving far enough to expose a new panel starts a fresh exchange.
function canSee(q){
 const them=projected(q)
 return canSeePanel(mySeat(),them)&&canSeePanel(them,mySeat())
}
function positions(){
 const q=partner()
 return q?[q.id,symbolAt(mySeat().angle),symbolAt(q.angle),canSee(q)].join('/'):null
}
function beginGame(){
 const q=partner()
 if(!q)return
 showPanel(true)
 puzzle={key:positions(),step:canSee(q)?'offer':'move',note:''}
 setView('across')
 link()
 if(q.agent)actor(linesFor(q.name)[canSee(q)?'hint'+symbolAt(mySeat().angle):'blind'])
 else room.game({kind:'ask'})
 refreshGame()
 $('messages').scrollTop=$('messages').scrollHeight
 showTable()
}
function receiveGame({from,kind,pick}){
 if(from!==s?.pair||partner().agent)return
 if(kind==='ask'){
   say(label(partner()),'Want to play Blind Spot? Tell me what’s behind me.')
   if(!puzzle)notice('Open Help to join Blind Spot.')
 }else if(kind==='clue')say(label(partner()),'I see '+symbols[pick]+' behind you.')
 else if(kind==='guess')say(label(partner()),'I think I have '+symbols[pick]+' behind me.')
}
function choose(pick){
 const q=partner()
 if(!q||!puzzle||positions()!==puzzle.key||!canSee(q))return
 const mine=symbolAt(mySeat().angle),theirs=symbolAt(q.angle)
 const lines=linesFor(q.name)
 if(puzzle.step==='offer'){
   if(pick!==theirs){
     puzzle.note='Look at the wall behind '+seat(q)+'. Try another symbol.'
     if(q.agent)actor(lines.wrong)
   }else{
     if(!q.agent&&!room.game({kind:'clue',pick}))return
     say('YOU','I see '+symbols[pick]+' behind you.')
     if(q.agent)actor(lines.right)
     puzzle.step='guess';puzzle.note=''
   }
 }else if(puzzle.step==='guess'){
   if(!q.agent&&!room.game({kind:'guess',pick}))return
   if(pick===mine){
     tally.add(mine);puzzle.step='solved';puzzle.note=''
     if(q.agent)actor(lines.solved)
   }else puzzle.note='That isn’t behind you. Try again.'
 }
 refreshGame()
}
function refreshGame(){
 const q=partner()
 $('desk').classList.toggle('playing',!!puzzle)
 $('game').hidden=!puzzle
 if(!q||!puzzle)return
 if(positions()!==puzzle.key){
   puzzle={key:positions(),step:canSee(q)?'moved':'move',note:''}
   silence()
 }
 const caption='<div class="score"><h3>Blind Spot</h3><small>'+tally.size+' / 8 found</small></div>'
 const move='<div class="inline moves">'+btn('← Move','move','btn',-45)+btn('Move →','move','btn',45)+'</div>'
 let html=caption+btn('Exit game','exitGame','hint')
 const key=puzzle.step
 if(key==='move'||key==='moved')html+=key==='move'?'<p>Move opposite each other or widen your view.</p>':'<p>New view. Get a fresh clue before you guess.</p>'+btn('Trade clues','play','btn gold')
 else if(key==='solved')html+='<p class="won">Matched! '+seat(q)+' has '+symbols[symbolAt(q.angle)]+'. You have '+symbols[symbolAt(mySeat().angle)]+'.</p><p>'+(tally.size===8?'All eight found. The walls have no secrets left.':'Move to a new seat or connect to another seat.')+'</p>'
 else html+='<p>'+(key==='offer'?'What’s behind '+seat(q)+'?':q.agent?'Use the clue. What’s behind you?':'Ask your partner. What’s behind you?')+'</p>'+
   (mode!=='across'?btn('Look across','across','btn gold'):
   '<div class="glyphs">'+symbols.map((name,i)=>'<button data-do="pick" data-val="'+i+'">'+symbol(i)+'<span>'+name+'</span></button>').join('')+'</div>')+
   '<p class="feedback" role="status">'+esc(puzzle.note)+'</p>'+
   (q.agent?btn('Repeat clue','hint','hint'):'')
 html+=move
 markup($('game'),html)
}
async function improvise(q,text){
 const turn=question={status:'Thinking…'}
 silence()
 try{
   const answer=await conversation.ask(q.portrait,text,status=>{
     if(turn===question){turn.status=status;watchSpeech()}
   })
   if(answer&&question===turn&&partner()?.id===q.id)actor(answer,true)
 }catch{
   if(question!==turn||partner()?.id!==q.id)return
   actor(reply(q.name,text,chatter++))
   notice('Local chat unavailable. Playing a scripted reply.')
 }
}
function submitText(text){
 const q=partner()
 if(!q||!text)return
 if(!q.agent&&!room.send(text))return false
 say('YOU',text)
 if(!q.agent)return
 if(/\b(hint|clue|behind me|blind spot|symbol)\b/i.test(text))return beginGame()
 const i=symbols.findIndex(v=>v.toLowerCase()===text.toLowerCase())
 if(puzzle&&i>=0)return choose(i)
 const cue=text.toLowerCase().replace(/[.!?]+$/,'').trim()
 const line=/^(hello|hi|hey)$/.test(cue)?'hello':
   /^(?:tell me |give me )?(?:a )?story$/.test(cue)?'story':
   /^(?:give me )?(?:a )?dare(?: me)?$/.test(cue)?'dare':null
 if(line)return actor(linesFor(q.name)[line])
 if(!$('improvise').checked)return actor(reply(q.name,text,chatter++))
 improvise(q,text)
}
$('messageForm').onsubmit=event=>{
 event.preventDefault()
 const input=$('message'),text=input.value.trim()
 if(text&&partner()&&submitText(text)!==false)input.value=''
}
function options(){
 return '<div class="inline">'+(s.demo?'':btn('Public test room','switch','btn','demo'))+
   (s.solo?'':btn('Open solo','switch','btn','solo'))+
   (s.demo?btn('Start invite-only room','switch','btn','private'):'')+
   btn('Join by code','join','subtle')+'</div>'
}
function invite(rooms=false){
 const title=s.demo?'Public test room':s.solo&&rooms?'Solo':'Invite-only room'
 const description=s.demo?'Open this same link on another device to join. Anyone here can see a camera you turn on.':
   s.solo&&rooms?'This table is on your device. Invite someone to open a room with its own code.':
   'Anyone with this link can enter an open seat. Share privately and keep the host tab open.'
 if(rooms&&s.solo)return modal('rooms',title,'<p>'+description+'</p>'+btn('Invite','invite','btn gold')+options())
 modal('invite',title,'<p>'+description+'</p><div id="share"></div>'+options())
 if(host()&&!s.ready&&!s.demo)room.publish()
 inviteState()
}
function inviteState(){
 const share=$('share')
 if(!s||!share)return
 const url=new URL('./',location.href)
 if(!s.demo)url.hash='join='+s.code
 const full=s.seats.length>=8&&(!s.demo||!s.seats.some(q=>q.agent&&q.avail))
 const details=s.demo?'':'<label>Club code <strong>'+esc(s.code)+'</strong></label>'
 markup(share,(full?'<p class="warning">All eight seats are occupied.</p>':'')+
  (s.ready?details+'<input id="inviteLink" readonly aria-label="Club invitation" value="'+esc(url.href)+'">'+btn('Copy invitation','copy','btn gold'):
   '<p>'+esc(status||'Opening the club…')+'</p>'+(host()&&!s.demo?btn('Retry','publish','btn'):'')))
}
function signin(code=''){
 modal('join','Join a club','<form id="admission"><label>Club code<input id="joinCode" required maxlength="12" autocomplete="off" value="'+esc(code)+'" autocapitalize="characters"></label>'+
  '<p>You’ll get a seat number. Camera and mic start off. Camera is visible to the room. Audio connects one pair at a time.</p>'+
  '<button class="btn gold" type="submit">Join club</button></form>'+
  '<div class="inline" id="expired" hidden>'+btn('Join public test room','reset','btn')+btn('Open solo','solo','subtle')+'</div>')
 if(code)$('admission').querySelector('button').focus()
 else $('joinCode').focus()
 $('admission').onsubmit=async event=>{
  event.preventDefault()
  const button=event.target.querySelector('button')
  if(button.disabled)return
  const attempt=createRoom(),club=$('joinCode').value
  $('expired').hidden=true;$('dialogError').textContent=''
  button.disabled=true;button.textContent='Connecting…'
  room=attempt
  try{
   voice.unlock()
   await attempt.join(club,'')
   if(room!==attempt||panel!=='join')return attempt.close()
   history.replaceState(null,'',location.pathname+'#join='+encodeURIComponent(s.code))
   close()
  }catch(e){
   if(room!==attempt||panel!=='join')return
   room=null;attempt.close()
   $('expired').hidden=false
   $('dialogError').textContent=/unavailable|closed|lost contact/i.test(e.message)?
     'Couldn’t reach this room. Ask the host for a fresh link or open the public test room on both devices.':e.message
   button.disabled=false;button.textContent='Join club'
  }
 }
}
function help(){
 modal('help','Hyperreality Club',
  '<h3>Audio connections</h3><p>Tap a free number or face to connect or switch partners. Tap your partner again to disconnect. An active mic stays on when you switch and turns off when you disconnect. Only you and your partner see the line pulse with sound.</p>'+
  '<h3>Voices</h3><p>Tap Hear, turn on your mic and wait for Listening. Say “tell me a story” or “give me a dare,” then pause. English speech recognition runs on your device while connected to an agent. Switch it off in Settings. You can also type, or hum one steady note for a story or clue.</p>'+
  '<p>Ask something else and the agent improvises with a small local AI. It can make things up. Its short conversation memory clears when you change partners. Models download on first use. See Settings for sizes and controls.</p>'+
  '<h3>Point of view</h3><p>Drag YOU in Circle or drag the view in Across. The arrow keys work too. Near and Far set the width behind your head and opposite you, as percentages of the circle’s diameter. Hosts can drag agents in Circle. To see two overlap, drag one onto another and look Across. Re-space restores even spacing.</p>'+
  '<h3>Circle colors</h3><p>Balanced blends the seat colors as you move. Additive mixes light, Subtractive mixes paints and Multiply stacks tinted layers. Overlap light has the strongest effect where everyone’s view intersects. These settings are yours alone.</p>'+
  '<h3>Camera and mic</h3><p>Everyone sees your camera cutout. Parts of your background may show. Only your current human partner can hear your mic. A new incoming connection starts with your mic off.</p>'+
  '<h3>Blind Spot</h3><p>Trade clues about the symbols behind you. Move opposite your partner or widen both views. Match agent widths to yours to see each other more easily.</p>'+
  btn('Play Blind Spot','challenge','btn gold'))
}
function cleanup(){
 clearTimeout(rejoinTimer);clearTimeout(noticeTimer);$('notice').hidden=true
 clearTimeout(previewTimer);preview=null
 speechRequest++;lastSpeech=null
 const old=room
 room=null;s=null;local={};puzzle=null
 clearTimeout(resumeTimer);ear.close();voicing=false
 question=null;conversation.close();agentStatus('')
 voice.close()
 $('receiver').pause();$('receiver').srcObject=null
 old?.close()
 stage?.close();stage=null
 streams.clear();tally.clear()
}
function endSession(message){
 cleanup()
 modal('ended','The club has closed','<p>'+esc(message||'Your camera and mic are off.')+'</p>'+btn('Join public test room','reset','btn gold')+' '+btn('Open solo','solo','subtle'))
}
function fresh(mode='demo'){
 cleanup()
 const url=new URL('./',location.href)
 if(mode==='solo'||mode==='private')url.search='?'+mode
 if(mode==='enter')url.search='?enter'
 history.replaceState(null,'',url.href)
 location.reload()
}
function waiting(text,failed=false){
 $('waiting').hidden=!text
 $('club').inert=!!text
 $('waiting').querySelector('h2').textContent=text
 $('waiting').querySelector('[data-do=reset]').hidden=!failed
}
function rejoin(){
 if($('panel').open)close()
 cleanup()
 renderControls()
 waiting('The host left. Rejoining with camera and mic off…')
 // Let the broker release the previous host ID before a new election.
 rejoinTimer=setTimeout(()=>{
   stage=createStage()
   setView('circle')
   demo(true)
 },1400)
}
async function demo(rejoining=false){
 if(!rejoining)waiting('Joining the public test room…')
 const r=room=createRoom()
 try{
   await r.demo()
   if(room!==r)return
   waiting('')
   if(rejoining)notice('Rejoined the public room. Your number may have changed.')
 }catch(e){
   if(room!==r)return
   room=null;r.close()
   waiting(e.message||'Couldn’t join the public room.',true)
 }
}
function start(){
 stage=createStage()
 const args=new URLSearchParams(location.search)
 const code=new URLSearchParams(location.hash.slice(1)).get('join')||args.get('join')
 if(code||args.has('enter'))signin(code||'')
 else if(args.has('solo')||args.has('private')){
   room=createRoom()
   room.solo('',3)
   if(args.has('private'))invite()
 }else demo()
}
function leave(){
 modal('leave','Leave the club?','<p>'+(host()&&!s.solo?(s.demo?'The other players will reconnect with new seat numbers. ':'Leaving closes the club for everyone. '):'')+'Your camera and mic will turn off.</p><div class="inline">'+btn('Stay','close')+btn('Leave club','exit','btn hang')+'</div>')
}
document.addEventListener('click',async e=>{
 const el=e.target.closest('button[data-do]')
 if(!el||el.disabled)return
 const k=el.dataset.do,v=el.dataset.val
 if(e.detail>1&&['add','change','challenge','pick'].includes(k))return
 if(k==='close'){
   if(!s||panel==='join')return fresh()
   return close()
 }
 if(k==='exit'){cleanup();location.assign('../');return}
 if(k==='reset')return fresh()
 if(k==='solo')return fresh('solo')
 if(k==='rooms')return invite(true)
 if(k==='switch')return modal('change','Leave this room?','<p>Your camera and mic will turn off. '+(host()&&!s.solo&&!s.demo?'Your invite-only room will close.':'')+'</p><div class="inline">'+btn('Stay','close')+btn('Switch rooms','go','btn gold',v)+'</div>')
 if(k==='go')return fresh(v)
 if(k==='join')return modal('change','Leave this club?', '<p>Your camera and microphone will turn off. '+(host()&&!s.demo&&!s.solo?'The current room will close for everyone.':'')+'</p><div class="inline">'+btn('Stay','close')+btn('Leave and join','change','btn hang')+'</div>')
 if(k==='change')return fresh('enter')
 if(k==='copy'){
   try{await navigator.clipboard.writeText($('inviteLink').value);el.textContent='Copied ✓'}
   catch{$('inviteLink').select();notice('Copy the selected link.')}
   return
 }
 if(k==='help')return help()
 if(k==='sidebar')return showPanel($('desk').hidden)
 if(!s)return
 if(k==='invite'){voice.unlock();return invite()}
 if(k==='publish')return room.publish()
 if(k==='leave')return leave()
 if(k==='remove')return room.removeBot(el.dataset.id)
 if(k==='add')return room.addBot()
 if(k==='space'){stage.local=null;return room.space()}
 if(k==='tube')return toggleTube(el.dataset.id)
 if(k==='end')return room.disconnect()
 if(k==='mic'){voice.unlock();return room.toggleMic()}
 if(k==='cam'){
   if(!local.cam)notice(s.demo?'Everyone in the public room can see your camera cutout. Some background may show.':$('cam').title)
   return room.toggleCam()
 }
 if(k==='hear'||k==='listen'||k==='sound'){
   audible=k==='sound'?!audible:true
   if(!audible)silence()
   else voice.unlock()
   renderControls();setReceiver();paintTable()
   if(!audible)return
   if(k==='hear'&&!s.pair)return toggleTube(s.seats.find(q=>q.agent&&q.avail)?.id)
   return speakLast()
 }
 if(k==='circle'||k==='across'){setView(k);refreshGame();return}
 if(k==='move'){showTable();return stage.step(Number(v))}
 if(k==='exitGame'){
   puzzle=null;paintTable();refreshGame();return
 }
 if(k==='challenge'){
   close();showPanel(true)
   if(partner())return beginGame()
   const person=freeGuest()
   if(!person)return notice('Add an agent or wait for a free seat.')
   playOnConnect=true
   return toggleTube(person.id)
 }
 if(k==='play')return beginGame()
 if(k==='pick')return choose(+v)
 if(k==='hint'&&partner()?.agent&&canSee(partner()))return actor(linesFor(partner().name)['hint'+symbolAt(mySeat().angle)])
})
document.addEventListener('keydown',e=>{
 if(!s||$('panel').open||e.defaultPrevented||e.target.closest('input,textarea,select,[data-seat]'))return
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();stage.step((e.key==='ArrowLeft'?-1:1)*(e.shiftKey?5:45))}
})
$('panel').addEventListener('cancel',e=>{if(!s||panel==='join'){e.preventDefault();fresh()}})
window.addEventListener('pagehide',cleanup)
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
start()
