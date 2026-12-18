// Only the host tab maintains the roster. PeerJS introduces control channels.
// Camera tracks, accepted calls, text and game moves go directly between seats.
import {Lines} from './lines.js?v=c936af3646cc'
import {agentNames} from './agents.js?v=c936af3646cc'

const iceServers=[{urls:'stun:stun.l.google.com:19302'}]
const label='hyperreality-club-v1'
const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const roll=n=>[...crypto.getRandomValues(new Uint8Array(n))].map(b=>chars[b%32]).join('')
const clean=(s,n=24)=>typeof s==='string'?s.replace(/[<>\p{Cc}\p{Cf}]/gu,' ').replace(/\s+/g,' ').trim().slice(0,n):''
const require=(ok,message)=>{if(!ok)throw Error(message)}
const degrees=n=>((Math.round(n*10)/10%360)+360)%360
const noop=()=>{}
const free=s=>!!s&&!s.pair&&!s.incoming&&!s.outgoing
const reset=s=>{s.pair=s.incoming=s.outgoing=s.line=null;s.expires=0}
const emptySeat='That seat is no longer here.'
const closed='This club has closed. Ask the host for a new link.'

function gap(seats){
  const sorted=seats.map(q=>q.angle).sort((a,b)=>a-b)
  let width=0,angle=0
  sorted.forEach((a,i)=>{
    const arc=(sorted[i+1]??sorted[0]+360)-a
    if(arc>width){width=arc;angle=(a+arc/2)%360}
  })
  return angle
}
function distribute(seats){
  const n=seats.length
  // Clockwise from twelve o’clock. Mirror the left and right seats.
  const order=[[],[0],[0,1],[0,2,1],[0,2,3,1],[0,3,4,1,2],
    [0,3,5,1,4,2],[0,4,5,2,6,1,3],[0,4,6,2,7,1,5,3]][n]
  seats.forEach((s,i)=>{s.angle=360*order[i]/n})
}

// Authority for local and shared games alike. A socket owns one immutable id.
// Requests never carry a trusted sender, host flag or permission to capture.
export class Roster {
  constructor(name,count=0){
    this.seats=[]
    this.host=this.add(name).id
    for(let i=0;i<Math.min(7,count);i++)this.bot()
  }
  find(id){return this.seats.find(q=>q.id===id)}
  name(raw,except){
    const name=clean(raw)
    require(name,'Enter a name.')
    require(!this.seats.some(q=>q!==except&&q.name.toLowerCase()===name.toLowerCase()),'That name is taken. Try another.')
    return name
  }
  add(raw,portrait=null){
    require(this.seats.length<8,'The club is full. The host can free an agent seat.')
    const name=this.name(raw)
    const available=[7,6,5,4,3,2,1,0].find(i=>!this.seats.some(q=>q.portrait===i))
    const agent=portrait!=null
    if(agent){
      const occupied=this.seats.find(q=>q.portrait===portrait)
      if(occupied)occupied.portrait=available
    }
    const seat={id:roll(12),name,portrait:portrait??available,agent,angle:gap(this.seats)}
    reset(seat)
    this.seats.push(seat)
    if(!this.manual)distribute(this.seats)
    return seat
  }
  bot(index){
    const options=agentNames.map((_,i)=>i).filter(i=>!this.seats.some(q=>q.name.toLowerCase()===agentNames[i].toLowerCase()||(q.agent&&q.portrait===i)))
    const pick=index??options[0]
    require(options.includes(pick),'Choose an available agent.')
    return this.add(agentNames[pick],pick)
  }
  release(seat){
    const other=this.find(seat.pair||seat.incoming||seat.outgoing)
    if(other)reset(other)
    reset(seat)
  }
  remove(seat){
    this.release(seat)
    this.seats=this.seats.filter(q=>q!==seat)
    if(!this.manual)distribute(this.seats)
  }
  link(a,b){
    reset(a);reset(b)
    a.pair=b.id;b.pair=a.id
    a.line=b.line=roll(20)
  }
  act(id,a){
    const me=this.find(id)
    require(me&&!me.agent,emptySeat)
    const host=()=>require(id===this.host,'Only the host can do that.')
    const other=this.find(a.id)
    switch(a.op){
      case 'call':
        require(other&&other!==me,emptySeat)
        require(free(me),'End your current call first.')
        require(free(other),'That line is busy.')
        if(other.agent)this.link(me,other)
        else{
          me.outgoing=other.id;other.incoming=me.id
          me.expires=other.expires=Date.now()+25000
        }
        break
      case 'answer':
        require(other&&me.incoming===other.id&&other.outgoing===id&&me.expires>Date.now(),'That call ended.')
        if(a.yes===true)this.link(me,other)
        else this.release(me)
        break
      case 'end':
        require(a.id&&(me.pair||me.incoming||me.outgoing)===a.id,'That call already ended.')
        this.release(me)
        break
      case 'move':
        require(Number.isFinite(a.angle),'Choose a position on the ring.')
        me.angle=degrees(a.angle);this.manual=true
        break
      case 'rename':me.name=this.name(a.name,me);break
      case 'space':host();this.manual=false;distribute(this.seats);break
      case 'add':host();this.bot(a.portrait);break
      case 'remove':host();require(other?.agent,'Choose an agent to remove.');this.remove(other);break
      default:throw Error('Invalid club action.')
    }
  }
  view(id){
    const me=this.find(id)
    return {host:this.host,me:id,pair:me.pair,incoming:me.incoming,outgoing:me.outgoing,
      seats:this.seats.map(q=>({id:q.id,name:q.name,agent:q.agent,portrait:q.portrait,angle:q.angle,
        pair:q.pair,avail:free(q)}))}
  }
}

async function peerAddress(code){
  const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(label+code))
  return 'hclub-'+[...new Uint8Array(bytes).slice(0,16)].map(n=>n.toString(16).padStart(2,'0')).join('')
}
function wire(conn,message){
  if(!conn?.open)return false
  try{conn.send(JSON.stringify(message));return true}catch{return false}
}
function packet(data){
  if(typeof data!=='string'||data.length>40000)return null
  try{return JSON.parse(data)}catch{return null}
}
function game(data){
  if(data?.kind==='ask')return {kind:'ask'}
  if(['clue','guess'].includes(data?.kind)&&Number.isInteger(data.pick)&&data.pick>=0&&data.pick<=7)
    return {kind:data.kind,pick:data.pick}
}
const bounded=(q,n,ms)=>{
  const now=Date.now()
  while(q[0]<=now-ms)q.shift()
  if(q.length>=n)return false
  q.push(now);return true
}

export class Room {
  constructor({onState=noop,onLocal=noop,onStream=noop,onMessage=noop,onGame=noop,onStatus=noop}={}){
    Object.assign(this,{onState,onLocal,onStream,onMessage,onGame,onStatus})
    this.links=new Set()
    this.inbox=[];this.outbox=[]
    this.pending=[]
    this.closed=false;this.ready=false
  }
  async solo(name,count=3){return this._start(name,count,true)}
  async host(name,count=0){return this._start(name,count,false)}
  _start(name,count,solo){
    require(!this.closed&&!this.started,'Open a new room first.')
    this.board=new Roster(name,count)
    this.started=true;this.soloMode=solo;this.code=roll(8)
    this._broadcast()
    if(!solo)this.publish()
    return this.state
  }
  publish(){
    if(!this.board||this.closed||this.peer||this.opening)return this.state
    this.soloMode=false
    this._broadcast()
    this._network(true)
    return this.state
  }
  join(code,name){
    if(this.started||this.closed)return Promise.reject(Error('Open a new room first.'))
    this.code=String(code||'').toUpperCase().replace(/[ -]/g,'')
    this.name=clean(name)
    if(!/^[A-Z2-9]{8}$/.test(this.code)||!this.name)return Promise.reject(Error('Enter your name and the eight-character club code.'))
    this.started=true
    return new Promise((resolve,reject)=>{
      this.accept=resolve;this.reject=reject
      this._network(false)
    })
  }
  async _network(host){
    this.opening=true
    this.onStatus('pending',host?'Opening invitations…':'Calling the club…')
    this.timeout=setTimeout(()=>this._networkError('The host or signalling service is unavailable. Please try again.'),16000)
    try{
      const [{Peer},id]=await Promise.all([import('./peer.js?v=c936af3646cc'),peerAddress(this.code)])
      if(this.closed||!this.opening)return
      const options={secure:true,debug:0,config:{iceServers}}
      const peer=this.peer=host?new Peer(id,options):new Peer(options)
      peer.on('call',call=>call.close())
      peer.on('connection',c=>host?this._incoming(c):c.close())
      peer.on('open',()=>{
        if(this.peer!==peer||this.closed)return
        if(host){
          clearTimeout(this.timeout)
          this.opening=false;this.ready=true
          this._broadcast()
          this.onStatus('open','Invitations are open.')
        }else if(!this.conn)this._outgoing(peer.connect(id,{label,serialization:'binary',reliable:true}))
      })
      peer.on('disconnected',()=>{
        if(this.closed||this.peer!==peer)return
        if(host){
          this.ready=false;this._broadcast()
          this.onStatus('offline','Invitations are offline. Existing calls can continue.')
          clearTimeout(this.reconnect)
          this.reconnect=setTimeout(()=>{try{if(!this.closed&&peer.disconnected)peer.reconnect()}catch{}},2500)
        }
      })
      peer.on('error',e=>{
        if(this.peer!==peer||this.closed)return
        if(this.opening)this._networkError(e.type==='peer-unavailable'?'That club is unavailable. Ask the host to keep it open.':'Could not reach the club network. Try again.')
      })
      peer.on('close',()=>{
        if(!this.closed&&this.peer===peer)this._networkError(closed)
      })
      this.clock=setInterval(()=>this._heartbeat(),2000)
    }catch{this._networkError('Invitations need WebRTC and HTTPS or localhost.')}
  }
  _networkError(message){
    if(this.closed)return
    if(this.board){
      this.ready=this.opening=false
      clearTimeout(this.timeout);clearInterval(this.clock);clearTimeout(this.reconnect)
      const peer=this.peer;this.peer=null
      for(const link of [...this.links])this._remove(link)
      peer?.destroy()
      this._broadcast()
      this.onStatus('offline',message)
    }else this.close(message)
  }
  _incoming(conn){
    if(this.closed||conn.label!==label||conn.serialization!=='binary'||this.links.size>=12){conn.close();return}
    const link={conn,last:Date.now(),rate:[],controls:[]}
    this.links.add(link)
    const lost=()=>this._remove(link)
    conn.on('close',lost);conn.on('error',lost)
    conn.on('open',()=>this._watch(conn,lost))
    conn.on('data',raw=>{
      if(this.closed||!this.links.has(link)||!conn.open)return
      const m=packet(raw)
      // Joining seven existing browsers can generate a burst of hundreds of
      // ICE candidates. Keep room actions on their own, much smaller budget.
      if(!m||!bounded(link.rate,640,1000)){lost();return}
      link.last=Date.now()
      try{
        if(!link.id){
          require(m.type==='join','Sign in to the club.')
          link.id=this.board.add(m.name).id
          this._broadcast()
        }else if(m.type==='leave')lost()
        else if(m.type==='action'){
          if(m.action?.op!=='end')require(bounded(link.controls,48,1000),'Slow down for a moment.')
          this._action(link.id,m.action)
        }
        else if(m.type==='signal')this._relay(link.id,m.to,m.data)
      }catch(e){
        wire(conn,{type:'error',message:e.message})
        if(!link.id)setTimeout(lost,350)
      }
    })
  }
  _outgoing(conn){
    this.conn=conn
    this.last=Date.now()
    const lost=()=>this.close(closed)
    conn.on('close',lost);conn.on('error',lost)
    conn.on('open',()=>{this._watch(conn,lost);wire(conn,{type:'join',name:this.name})})
    conn.on('data',raw=>{
      if(this.closed)return
      const m=packet(raw)
      if(!m)return
      this.last=Date.now()
      if(m.type==='state'){
        if(this.state&&this.state.me!==m.state.me)return lost()
        this._apply(m.state,m.line)
        if(this.opening){
          clearTimeout(this.timeout)
          this.opening=false
          this.accept(this.state)
          this.accept=this.reject=null
          this.onStatus('open','Joined the club.')
        }
      }else if(m.type==='closed')lost()
      else if(m.type==='signal')this.lines?.signal(m.from,m.data)
      else if(m.type==='error'){
        if(!this.state)this.close(m.message)
        else this.onStatus('error',m.message)
      }
    })
  }
  _watch(conn,lost){
    const pc=conn.peerConnection
    pc?.addEventListener('connectionstatechange',()=>{
      if(['disconnected','failed','closed'].includes(pc.connectionState))lost()
    })
  }
  _heartbeat(){
    const now=Date.now()
    if(this.board){
      for(const link of this.links){
        if(now-link.last>12000)this._remove(link)
        else if(link.id)wire(link.conn,{type:'ping'})
      }
      for(const q of this.board.seats)if(q.outgoing&&q.expires<=now){
        this.board.release(q)
        this._broadcast()
      }
    }else if(this.state){
      if(now-this.last>12000)this.close('Lost contact with the host.')
      else wire(this.conn,{type:'pong'})
    }
  }
  _remove(link){
    if(!this.links.delete(link))return
    link.conn.close()
    const seat=this.board.find(link.id)
    if(seat){this.board.remove(seat);this._broadcast()}
  }
  _broadcast(){
    if(this.closed)return
    const apply=id=>{
      const state={...this.board.view(id),code:this.code,ready:this.ready,solo:this.soloMode}
      return {type:'state',state,line:this.board.find(id).line}
    }
    for(const link of this.links)if(link.id)wire(link.conn,apply(link.id))
    const m=apply(this.board.host)
    this._apply(m.state,m.line)
  }
  _relay(from,to,data){
    if(!data||typeof data!=='object'||!this.board.find(to)||from===to)return
    if(to===this.board.host)this.lines?.signal(from,data)
    else wire([...this.links].find(l=>l.id===to)?.conn,{type:'signal',from,data})
  }
  _apply(s,line){
    const prev=this.state
    this.state=s
    if(!this.lines){
      this.lines=new Lines({selfId:s.me,iceServers,onStream:this.onStream,onLocal:this.onLocal,
        send:(to,data)=>this.board?this._relay(s.me,to,data):wire(this.conn,{type:'signal',to,data}),
        onData:(id,p)=>this._data(id,p),
        onStatus:(id,state)=>{
          if(['failed','disconnected'].includes(state)&&this.state?.pair===id&&!this.closed){
            this.hangup()
            this.onStatus('error','Your private line dropped. Try calling again.')
          }
        }})
    }
    const human=s.seats.find(q=>q.id===s.pair&&q.pair===s.me&&!q.agent)
    if(prev?.pair&&!s.pair)this.consent=null
    this.lines.sync(s.seats.filter(q=>!q.agent).map(q=>q.id))
    if(human&&human.id===this.consent&&line)this.lines.pair(human.id,line)
    else this.lines.pair(null,null)
    this.onState(s)
  }
  _action(id,a){
    this.board.act(id,a)
    this._broadcast()
  }
  _do(action){
    try{
      require(!this.closed&&this.state,closed)
      if(this.board)this._action(this.board.host,action)
      else require(wire(this.conn,{type:'action',action}),closed)
      return true
    }catch(e){this.onStatus('error',e.message);return false}
  }
  rename(name){return this._do({op:'rename',name:clean(name)})}
  addBot(portrait){return this._do({op:'add',portrait})}
  removeBot(id){return this._do({op:'remove',id})}
  space(){return this._do({op:'space'})}
  move(angle){
    if(!Number.isFinite(angle))return false
    this.nextAngle=degrees(angle)
    if(!this.throttle){
      this.throttle=setTimeout(()=>{
        this.throttle=null
        if(this.nextAngle!=null)this._do({op:'move',angle:this.nextAngle})
      },65)
      const a=this.nextAngle;this.nextAngle=null
      return this._do({op:'move',angle:a})
    }
    return true
  }
  call(id){
    if(this.state?.pair||this.state?.outgoing||this.state?.incoming)return false
    this.consent=id
    return this._do({op:'call',id})
  }
  answer(yes=true){
    const id=this.state?.incoming
    if(!id)return false
    this.consent=yes?id:null
    return this._do({op:'answer',id,yes})
  }
  hangup(){
    this.consent=null
    this.lines?.pair(null,null)
    const s=this.state,id=s?.pair||s?.incoming||s?.outgoing
    return !!id&&this._do({op:'end',id})
  }
  toggleMic(){return this.lines?.toggleMic()}
  toggleCam(){return this.lines?.toggleCam()}
  _data(from,m){
    if(this.closed||from!==this.state?.pair||!bounded(this.inbox,8,2500))return
    if(m.type==='say'&&clean(m.text,240))this.onMessage({from,text:clean(m.text,240)})
    if(m.type==='game'&&game(m))this.onGame({from,...game(m)})
  }
  _private(data){
    if(!data||!this.state?.pair||!this.lines?.line||this.closed)return false
    if(!bounded(this.outbox,8,2500)){this.onStatus('error','Give the line a moment.');return false}
    // A game prompt may be sent on the very same frame as "Answer".
    // Hold it only for this exact call while the peer confirms the nonce.
    this.pending.push({line:this.lines.line,data,expires:Date.now()+3000})
    this._flush()
    return true
  }
  _flush(){
    clearTimeout(this.retry)
    while(this.pending.length&&!this.closed){
      const first=this.pending[0]
      if(first.line===this.lines.line){
        if(first.expires<Date.now())this.onStatus('error','That message did not reach the other line. Try again.')
        else if(!this.lines.send(first.data)){
          this.retry=setTimeout(()=>this._flush(),60)
          return
        }
      }
      this.pending.shift()
    }
  }
  send(value){const text=clean(value,240);return this._private(text&&{type:'say',text})}
  game(value){const m=game(value);return this._private(m&&{type:'game',...m})}
  close(reason){
    if(this.closed)return
    this.closed=true
    clearInterval(this.clock);clearTimeout(this.timeout);clearTimeout(this.throttle);clearTimeout(this.reconnect)
    clearTimeout(this.retry);this.pending.length=0
    this.lines?.close()
    if(this.conn)wire(this.conn,{type:'leave'})
    for(const link of this.links)wire(link.conn,{type:'closed'})
    this.links.clear()
    this.conn?.close()
    this.peer?.destroy()
    this.reject?.(Error(reason||closed))
    this.state=null
    if(reason)this.onStatus('closed',reason)
  }
}
