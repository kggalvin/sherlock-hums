import {Room} from './room.js?v=c936af3646cc'
import {Stage,symbol,symbols,symbolAt,visibleFrom} from './stage.js?v=c936af3646cc'
import {ClubVoice} from './club-voice.js?v=c936af3646cc'
import {linesFor,reply} from './agents.js?v=c936af3646cc'

const $=id=>document.getElementById(id)
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c])
const markup=(el,value)=>{if(el._markup!==value){el.innerHTML=value;el._markup=value}}
const shapes={
 circle:'<circle cx="12" cy="12" r="5"/><circle cx="12" cy="2.5" r="1.6"/><circle cx="12" cy="21.5" r="1.6"/><circle cx="2.5" cy="12" r="1.6"/><circle cx="21.5" cy="12" r="1.6"/>',
 across:'<path d="M1 12Q12 -2 23 12Q12 26 1 12Z"/><circle cx="12" cy="12" r="4"/>',
 invite:'<circle cx="9" cy="7" r="4"/><path d="M2 21v-2q0-6 7-6t7 6v2M19 8v6m-3-3h6"/>',
 phone:'<path d="M3 3Q0 10 8 17T21 21l1-4-6-3-2 2q-4-2-6-6l2-2-3-6Z"/>',
 edit:'<path d="M4 16 16 4q2-2 4 0t0 4L8 20l-5 1Zm10-10 4 4"/>',
 mic:'<rect x="8" y="2" width="8" height="13" rx="4"/><path d="M5 11a7 7 0 0 0 14 0M12 18v4m-4 0h8"/>',
 cam:'<rect x="2" y="6" width="13" height="12" rx="2"/><path d="m15 10 7-4v12l-7-4"/>',
 sound:'<path d="M3 8h5l5-5v18l-5-5H3Z M16 8q4 4 0 8m3-11q7 7 0 14"/>',
 leave:'<path d="M10 3H3v18h7m-2-9h14m-5-5 5 5-5 5"/>',
 plus:'<path d="M5 12h14M12 5v14"/>',send:'<path d="m3 4 18 8-18 8 3-8Zm3 8h14"/>',
 space:'<path d="M3 5v14m18-14v14M6 12h12m-9-3-3 3 3 3m6-6 3 3-3 3"/>',
 drag:'<path d="M3 12h18m-4-4 4 4-4 4M7 8l-4 4 4 4M12 3v18M9 6l3-3 3 3m-6 12 3 3 3-3"/>'
}
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round">'+shapes[k]+'</svg>'
for(const el of document.querySelectorAll('[data-icon]'))el.innerHTML=icon(el.dataset.icon)
const btn=(label,action,cls='btn',v='')=>'<button class="'+cls+'" data-do="'+action+'" data-val="'+esc(v)+'">'+esc(label)+'</button>'
const streams=new Map(),tally=new Set()
let s,room,stage,local={},mode='circle',speaking=null,audible=true,puzzle=null,chatter=0,playOnConnect=false
let panel='',status='',noticeTimer,warned=false
const get=id=>s?.seats.find(q=>q.id===id)
const host=()=>s?.me===s?.host
const mySeat=()=>get(s?.me)
const partner=()=>get(s?.pair)
const other=()=>get(s?.incoming||s?.outgoing||s?.pair)
const number=q=>s.seats.indexOf(q)+1
const voice=new ClubVoice({
 onSpeaking:(id,on)=>{speaking=on?id:null;paintTable()},
 onHum:id=>{
  const q=partner()
  if(!q?.agent||q.id!==id||!audible||!local.mic)return
  if(puzzle&&canSee(q))actor(linesFor(q.name)['hint'+symbolAt(mySeat().angle)])
  else actor(linesFor(q.name).story)
 }
})
function watchHum(){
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
 $('you').title='Edit screen name'
}
function setView(view){
 mode=view
 for(const id of ['circle','across'])$(id).setAttribute('aria-pressed',String(id===view))
 $('floor').dataset.view=view
 $('dragHint').innerHTML=view==='circle'?icon('drag')+'Drag yourself around the circle.':icon('drag')+'Drag the panorama or tap the arrows.'
 paintTable()
}
function showTable(){
 $('desk').scrollTop=0
 if(matchMedia('(max-width:900px)').matches)
   requestAnimationFrame(()=>$('stage').scrollIntoView({block:'start',behavior:'instant'}))
}
function createStage(){
 return new Stage($('stage'),{
  onMove:angle=>room?.move(angle),
  onSelect:id=>dial(id),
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
 stage.set({mode,me:s.me,pair:s.pair,selected:other()?.id,players:s.seats.map(q=>({
   ...q,avatar:q.portrait,bot:q.agent,stream:streams.get(q.id)||null,
   speaking:q.id===speaking,muted:true,number:number(q)
 }))})
}
// One physical jack per occupied seat, with distinct sockets even when two
// people drag to the same spot. The end of each cord follows its jack.
function switchboard(){
 const map=new Map()
 for(const q of s.seats){
   const k=Math.round(q.angle/45)
   const position=[0,1,-1,2,-2,3,-3,4].map(d=>(8+d+k)%8).find(n=>!map.has(n))
   map.set(position,q)
 }
 const active=other()
 let html=''
 for(let i=0;i<8;i++){
   const q=map.get(i),angle=i*Math.PI/4
   const pos='left:'+(50+34.8*Math.sin(angle))+'%;top:'+(50-34.8*Math.cos(angle))+'%'
   if(!q){html+='<span aria-hidden="true" class="jack empty" style="'+pos+'"><span class="jackLight"></span></span>';continue}
   const self=q.id===s.me,live=q===active
   const label=self?'Your seat':(live?(s.incoming?'Answer ':'Hang up on '):q.avail?'Call ':'Busy · ')+q.name
   html+='<button data-do="dial" data-jack="'+esc(q.id)+'" style="'+pos+'" class="jack'+(self?' self':live?' live':'')+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" '+(self||(!live&&(!q.avail||active))?'disabled':'')+'><span class="jackLight">'+number(q)+'</span></button>'
 }
 markup($('jacks'),html)
 const hook=$('hook')
 hook.disabled=!active&&!freeGuest()
 hook.classList.toggle('live',!!s.pair||!!s.outgoing)
 const action=s.incoming?'Answer':s.outgoing?'Cancel':s.pair?'Hang up':'Call'
 hook.querySelector('b').textContent=action
 hook.title=hook.disabled?'Add an agent or wait for a free line':action+' '+(active||freeGuest()).name
 hook.setAttribute('aria-label',hook.title)
}
function freeGuest(){
 const options=s.seats.filter(q=>q.avail&&q.id!==s.me)
 return options.find(q=>canSee(q))||options[0]
}
function directory(){
 const a=host()
 $('roomCode').hidden=s.solo
 $('roomCode').textContent=s.ready?s.code:'Invite'
 $('add').hidden=$('space').hidden=!a
 $('add').disabled=s.seats.length>=8
 $('add').lastChild.textContent=$('add').disabled?'Full · 8/8':'Add agent'
 $('myName').textContent=mySeat().name
 $('roomLabel').textContent=other()?'Private line':'Switchboard · '+s.seats.length+' / 8'
 markup($('directory'),s.seats.map(q=>{
  const own=q.id===s.me
  const role=own?'You':!q.avail?'Busy':q.agent?'AI':'Live'
  return '<div class="guest'+(own?' own':'')+'"><button class="guestLink" data-do="'+(own?'rename':'dial')+'" data-id="'+esc(q.id)+'" aria-label="'+esc(own?'Edit your name':'Call '+q.name)+'" '+(!own&&!q.avail?'disabled':'')+'><span class="num">'+number(q)+'</span><b>'+
    esc(q.name)+'</b><small>'+role+'</small>'+icon(own?'edit':'phone')+'</button>'+
    (q.agent&&a?'<button class="remove" data-do="remove" data-id="'+esc(q.id)+'" aria-label="Remove '+esc(q.name)+'" title="Remove '+esc(q.name)+'">×</button>':'')+'</div>'
 }).join(''))
}
function setReceiver(){
 watchHum()
 // Stage video elements are always muted. Only this one device can ever
 // receive a speaker stream and the old one is detached before a new call.
 const el=$('receiver'),q=partner()
 const stream=q&&!q.agent&&q.pair===s.me?streams.get(q.id):null
 const source=stream?.getAudioTracks().some(t=>t.readyState==='live')?stream:null
 el.muted=!audible||!source
 if(el.srcObject!==source){el.pause();el.srcObject=source}
 if(audible&&source&&el.paused)el.play().catch(()=>{
   if(el.srcObject===source)$('listen').hidden=false
 })
 $('listen').hidden=true
}
function dial(id){
 const q=get(id)
 if(!q)return
 if(q.id===s.me)return
 if(audible)voice.unlock()
 if(s.incoming===id)return room.answer(true)
 if(s.pair===id||s.outgoing===id)return room.hangup()
 if(other())return notice('Hang up before calling someone else.')
 if(!q.avail)return notice('That line is busy.')
 room.call(id)
}
function say(sender,line){
 const row=document.createElement('p'),label=document.createElement('b')
 label.textContent=sender+'　'
 row.append(label,document.createTextNode(line))
 const log=$('messages')
 log.append(row)
 if(log.children.length>32)log.firstChild.remove()
 log.scrollTop=log.scrollHeight
}
function actor(text){
 const q=partner()
 if(!q?.agent)return
 say(q.name,text)
 if(audible)voice.speak(q.id,q.name,text)
}
function link(){
 const q=other()
 $('resting').hidden=!!q
 $('line').hidden=!q
 $('talk').hidden=!s.pair
 if(!q)return
 const tag=s.incoming?'Incoming call':s.outgoing?'Ringing…':q.agent?'Connected · AI':'Connected · Live'
 markup($('connection'),'<div class="linkbar"><h2>'+esc(q.name)+'</h2>'+
   (!s.incoming?btn(s.pair?'Hang up':'Cancel','end','btn hang'):'')+'</div><p class="led">'+tag+'</p>'+
   (s.incoming?'<div class="inline">'+btn('Answer','answer','btn gold')+btn('Decline','end','btn hang')+'</div>':'')+
   (s.pair?'<p class="sub">'+(q.agent?(local.mic&&audible?'Hum a steady note to hear '+(puzzle?'a clue.':'a story.')+' Sound stays on this device.':'Ask for a story, a dare or a clue.'):local.mic?'Your mic goes to this line only.':'Use text or turn on your mic.')+'</p>':''))
}
function update(state){
 const previous=s
 s=state
 const changed=previous?.pair!==s.pair
 for(const id of streams.keys())if(!get(id))streams.delete(id)
 if(changed){
   voice.stop();puzzle=null;chatter=0
   $('messages').replaceChildren();$('message').value=''
 }
 switchboard();directory();link();setReceiver();paintTable()
 if((s.pair||s.incoming||s.outgoing)!==(previous?.pair||previous?.incoming||previous?.outgoing)&&other())showTable()
 if(changed&&partner()){
   if(playOnConnect)beginGame()
   else if(partner().agent)actor(linesFor(partner().name).hello)
 }
 if(s.pair||!other())playOnConnect=false
 if(s.incoming&&s.incoming!==previous?.incoming){
   if($('panel').open)close()
   notice(other().name+' is calling. Tap Answer to connect.')
 }
 refreshGame()
 if(panel==='invite')inviteState()
}
function createRoom(){
 const r=new Room({
  onState:value=>{if(room===r)update(value)},
  onLocal:info=>{if(room!==r)return;local=info;watchHum();renderControls();if(s)link();if(info.error)notice(info.error)},
  onStream:(id,stream)=>{if(room!==r)return;if(stream)streams.set(id,stream);else streams.delete(id);setReceiver();paintTable()},
  onMessage:({from,text})=>{if(from===s?.pair)say(partner().name,text)},
  onGame:move=>{if(room===r)receiveGame(move)},
  onStatus:(type,message)=>{
   if(room!==r)return
   status=message||''
   if(type==='closed'&&room===r&&s)return endSession(message)
   if(type==='error')notice(message)
   if(panel==='invite')inviteState()
  }
 })
 return r
}

// A round starts with the wall behind the partner, never your own.
// Moving far enough to expose a new panel starts a fresh exchange.
function canSee(q){
 return visibleFrom(mySeat().angle,q.angle)&&visibleFrom(q.angle,mySeat().angle)
}
function positions(){
 const q=partner()
 return q?[q.id,symbolAt(mySeat().angle),symbolAt(q.angle),canSee(q)].join('/'):null
}
function beginGame(request=true){
 const q=partner()
 if(!q)return
 setView('across')
 puzzle={key:positions(),step:canSee(q)?'offer':'move',note:''}
 link()
 if(q.agent)actor(linesFor(q.name)[canSee(q)?'hint'+symbolAt(mySeat().angle):'blind'])
 else if(request)room.game({kind:'ask'})
 refreshGame()
 $('messages').scrollTop=$('messages').scrollHeight
 showTable()
}
function receiveGame({from,kind,pick}){
 if(from!==s?.pair||partner().agent)return
 if(kind==='ask'){
   say(partner().name,'Want to play Blind Spot? Tell me what’s behind me.')
   if(!puzzle)beginGame(false)
 }else if(kind==='clue')say(partner().name,'I see '+symbols[pick]+' behind you.')
 else if(kind==='guess')say(partner().name,'I think I have '+symbols[pick]+' behind me.')
}
function choose(pick){
 const q=partner()
 if(!q||!puzzle||positions()!==puzzle.key||!canSee(q))return
 const mine=symbolAt(mySeat().angle),theirs=symbolAt(q.angle)
 const lines=linesFor(q.name)
 if(puzzle.step==='offer'){
   if(pick!==theirs){
     puzzle.note='Look at the wall behind '+q.name+'. Try another symbol.'
     if(q.agent)actor(lines.wrong)
   }else{
     if(!q.agent&&!room.game({kind:'clue',pick}))return
     say('You','I see '+symbols[pick]+' behind you.')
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
 if(!q)return
 if(puzzle&&positions()!==puzzle.key){
   puzzle={key:positions(),step:canSee(q)?'moved':'move',note:''}
   voice.stop()
 }
 const caption='<div class="score"><h3>Blind Spot</h3><small>'+tally.size+' / 8 found</small></div>'
 const move='<div class="inline moves">'+btn('← Move','move','btn',-45)+btn('Move →','move','btn',45)+'</div>'
 let html=caption
 if(!puzzle)html+='<p>Can you find the symbol behind your own seat? Ask your partner.</p>'+btn('Trade clues','play','btn gold')
 else{
   const key=puzzle.step
   if(key==='move'||key==='moved')html+=key==='move'?'<p>Too close to see both panels. Move farther apart.</p>':'<p>New view. Get a fresh clue before you guess.</p>'+btn('Trade clues','play','btn gold')
   else if(key==='solved')html+='<p class="won">Matched! '+esc(q.name)+' has '+symbols[symbolAt(q.angle)]+'. You have '+symbols[symbolAt(mySeat().angle)]+'.</p><p>'+(tally.size===8?'All eight found. The walls have no secrets left.':'Move to a new seat or call someone else.')+'</p>'
   else html+='<p>'+(key==='offer'?'What’s behind '+esc(q.name)+'?':q.agent?'Use the clue. What’s behind you?':'Ask your partner. What’s behind you?')+'</p>'+
     (mode!=='across'?btn('Look across','across','btn gold'):
     '<div class="glyphs">'+symbols.map((name,i)=>'<button data-do="pick" data-val="'+i+'">'+symbol(i)+'<span>'+name+'</span></button>').join('')+'</div>')+
     '<p class="feedback" role="status">'+esc(puzzle.note)+'</p>'+
     (q.agent?btn('Repeat clue','hint','hint'):'')
   html+=move
 }
 markup($('game'),html)
}
function sendMessage(event){
 event.preventDefault()
 const input=$('message'),text=input.value.trim(),q=partner()
 if(!q||!text)return
 if(!q.agent&&!room.send(text))return
 input.value='';say('You',text)
 if(!q.agent)return
 if(/\b(hint|clue|behind|blind spot|symbol)\b/i.test(text))return beginGame()
 const i=symbols.findIndex(v=>v.toLowerCase()===text.toLowerCase())
 if(puzzle&&i>=0)return choose(i)
 actor(reply(q.name,text,chatter++))
}
$('messageForm').onsubmit=sendMessage
function invite(){
 modal('invite','Invite a guest','<p>Anyone with the link can enter an open seat. Share privately. The host must keep this tab open.</p>'+
  '<div id="share"></div><div class="inline">'+btn('Join another club','join','subtle')+'</div>')
 if(host()&&!s.ready)room.publish()
 inviteState()
}
function inviteState(){
 const share=$('share')
 if(!s||!share)return
 const url=new URL('./',location.href)
 url.hash='join='+s.code
 const full=s.seats.length>=8
 markup(share,(full?'<p class="warning">All eight seats are occupied. The host can remove an agent to make room.</p>':'')+
  (s.ready?'<label>Club code <strong>'+esc(s.code)+'</strong></label><input id="inviteLink" readonly aria-label="Club invitation" value="'+esc(url.href)+'">'+btn('Copy invitation','copy','btn gold'):
   '<p>'+esc(status||'Opening the club…')+'</p>'+(host()?btn('Retry','publish','btn'):'')))
}
function signin(code=''){
 modal('join','Join a club','<form id="admission"><label>Club code<input id="joinCode" required maxlength="12" autocomplete="off" value="'+esc(code)+'" autocapitalize="characters"></label>'+
  '<label>Your screen name<input id="joinName" maxlength="24" autocomplete="nickname" required></label>'+
  '<p>Camera and mic start off. Camera is visible to the room. Audio connects one pair at a time.</p>'+
  '<button class="btn gold" type="submit">Join club</button></form>')
 $(code?'joinName':'joinCode').focus()
 $('admission').onsubmit=async event=>{
  event.preventDefault()
  const button=event.target.querySelector('button')
  if(button.disabled)return
  const attempt=createRoom(),name=$('joinName').value,club=$('joinCode').value
  button.disabled=true;button.textContent='Connecting…'
  room=attempt
  try{
   await attempt.join(club,name)
   if(room!==attempt||panel!=='join')return attempt.close()
   history.replaceState(null,'',location.pathname)
   close()
  }catch(e){
   if(room!==attempt||panel!=='join')return
   room=null;attempt.close()
   $('dialogError').textContent=e.message
   button.disabled=false;button.textContent='Join club'
  }
 }
}
function rename(){
 modal('rename','Your name','<form id="nickname"><label>Screen name<input id="name" value="'+esc(mySeat().name)+'" maxlength="24" required></label><button class="btn gold">Save name</button></form>')
 $('name').select()
 $('nickname').onsubmit=e=>{e.preventDefault();if(room.rename($('name').value))close()}
}
function help(){
 modal('help','The club rules',
  '<h3>Take a seat</h3><p>Drag yourself in Circle. In Across, drag the panorama or tap the arrows to move your seat and see a different part of the wall. The arrow keys work too. The host can add agents, remove them with × or re-space the circle.</p>'+
  '<h3>One private line</h3><p>Tap a face or a number to call. Click the center phone to answer or hang up. Speak with one person at a time, or type. Agents reply with recorded lines. With your mic on, hum a steady note for a story or a game clue. Hum detection runs locally without transcription. Try asking for a story, a dare or a clue.</p>'+
  '<h3>Blind Spot</h3><p>Look across. The wall behind you is hidden. Tell your partner what’s behind them, then use their clue to name your own symbol. Move to find all eight. You can ignore the game and keep talking.</p>'+
  '<h3>Camera &amp; mic</h3><p>The whole room sees your camera cutout. It’s a visual effect and parts of the background may show through. Mic audio goes only to your current human partner. The club makes no recording.</p>'+
  btn('Got it','close','btn gold'))
}
function cleanup(){
 voice.close()
 $('receiver').pause();$('receiver').srcObject=null
 const old=room
 room=null;s=null;local={};puzzle=null
 old?.close()
 stage?.close();stage=null
 streams.clear();tally.clear()
}
function endSession(message){
 cleanup()
 modal('ended','The club has closed','<p>'+esc(message||'Your camera and mic are off.')+'</p>'+btn('Start again','reset','btn gold'))
}
function fresh(){
 cleanup()
 history.replaceState(null,'',location.pathname)
 location.reload()
}
function start(){
 stage=createStage()
 const code=new URLSearchParams(location.hash.slice(1)).get('join')||new URLSearchParams(location.search).get('join')
 if(code||location.search==='?enter')signin(code||'')
 else {room=createRoom();room.solo('Guest',3)}
}
function leave(){
 modal('leave','Leave the club?','<p>'+(host()&&!s.solo?'Leaving closes the club for everyone. ':'')+'Your camera and mic will turn off.</p><div class="inline">'+btn('Stay','close')+btn('Leave club','exit','btn hang')+'</div>')
}
document.addEventListener('click',async e=>{
 const el=e.target.closest('button[data-do]')
 if(!el||el.disabled)return
 const k=el.dataset.do,v=el.dataset.val
 if(e.detail>1&&['add','dial','hook','answer','end','change','challenge','pick'].includes(k))return
 if(k==='close'){
   if(!s||panel==='join')return fresh()
   return close()
 }
 if(k==='exit'){cleanup();location.assign('../');return}
 if(k==='reset')return fresh()
 if(k==='join')return modal('change','Leave this club?', '<p>Your camera and microphone will turn off. '+(host()?'The current room will close for everyone.':'')+'</p><div class="inline">'+btn('Stay','close')+btn('Leave and join','change','btn hang')+'</div>')
 if(k==='change'){cleanup();location.replace(location.pathname+'?enter');return}
 if(k==='copy'){
   try{await navigator.clipboard.writeText($('inviteLink').value);el.textContent='Copied ✓'}
   catch{$('inviteLink').select();notice('Copy the selected link.')}
   return
 }
 if(k==='help')return help()
 if(!s)return
 if(k==='invite')return invite()
 if(k==='publish')return room.publish()
 if(k==='leave')return leave()
 if(k==='rename')return rename()
 if(k==='remove')return room.removeBot(el.dataset.id)
 if(k==='add')return room.addBot()
 if(k==='space')return room.space()
 if(k==='dial')return dial(el.dataset.jack||el.dataset.id)
 if(k==='hook')return dial((other()||freeGuest())?.id)
 if(k==='answer')return dial(s.incoming)
 if(k==='end')return room.hangup()
 if(k==='mic')return room.toggleMic()
 if(k==='cam'){
   if(!local.cam)notice($('cam').title)
   return room.toggleCam()
 }
 if(k==='listen')return setReceiver()
 if(k==='sound'){
   audible=!audible
   if(!audible)voice.stop()
   else voice.unlock()
   setReceiver();renderControls();link()
   return
 }
 if(k==='circle'||k==='across'){setView(k);refreshGame();return}
 if(k==='move'){showTable();return room.move(mySeat().angle+Number(v))}
 if(k==='challenge'){
   if(partner())return beginGame()
   if(other())return notice('Connect or hang up before playing.')
   const person=freeGuest()
   if(!person)return notice('Add an agent or wait for a free line.')
   playOnConnect=true
   return dial(person.id)
 }
 if(k==='play')return beginGame()
 if(k==='pick')return choose(+v)
 if(k==='hint'&&partner()?.agent&&canSee(partner()))return actor(linesFor(partner().name)['hint'+symbolAt(mySeat().angle)])
})
document.addEventListener('keydown',e=>{
 if(!s||$('panel').open||e.defaultPrevented||e.target.closest('input,textarea,select,[data-seat]'))return
 if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();room.move(mySeat().angle+(e.key==='ArrowLeft'?-45:45))}
})
$('panel').addEventListener('cancel',e=>{if(!s||panel==='join'){e.preventDefault();fresh()}})
window.addEventListener('pagehide',cleanup)
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
start()
