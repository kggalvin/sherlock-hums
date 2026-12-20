// A script is a list of still shots. Role index, blocking, dialogue, optional sound.
export const scripts=[
 {title:'Romeo & Juliet',set:'verona',roles:['Juliet','Romeo'],
  note:'After Shakespeare · II.ii',lines:[
   [0,'Look down into the street.','O Romeo, Romeo! Wherefore art thou Romeo?','bell'],
   [0,'Test the words under your breath.','Deny thy father and refuse thy name.'],
   [1,'Stay hidden. Ask the audience.','Shall I hear more, or shall I speak at this?'],
   [0,'Grip the sill as if it might give way.','I could give up Capulet tonight. Would you know me in the morning?'],
   [1,'Step into the light.','Call me by the name you wish I had.'],
   [0,'Listen for someone in the next room.','Who is there? You heard me speaking to myself.','knock'],
   [1,'Take something from your pocket.','I carry my name on a scrap of paper. Watch me tear it.'],
   [0,'Reach for the falling pieces.','I know that voice. If they see you here, they will kill you.'],
   [1,'Say it quietly enough to make her lean in.','Then come a little closer.']
  ]},
 {title:'The Last Train',set:'train',roles:['Passenger','Clerk'],
  note:'An original two-hander · New York, 1911',lines:[
   [1,'Put a finger on a name in the ledger.','You bought two tickets yesterday.','rails'],
   [0,'Do not look up.','I would like to return the one by the window.'],
   [1,'Hold the ticket to the light.','It was punched in Albany at six this morning.'],
   [0,'Count out coins, one at a time.','My wife died in March.'],
   [1,'Look directly into the camera.','She asked me for a pencil.'],
   [0,'Stop counting.','Did she write anything down?','bell'],
   [1,'Turn the ledger around.','An address. She said you would know the way.'],
   [0,'Leave the money.','Keep the second ticket. I can walk from here.','rails']
  ]}
]
function mark(r,now){
 const t=r.take
 r.current='film-'+r.round+'-'+ ++t.revision
 r.focus=r.chant=null;r.since=now
 r.phase=t.finished?'wrapped':t.index<0?'casting':'rolling'
}
export function begin(r,now){
 r.round++;r.paused=false
 r.take={film:true,index:-1,script:0,offset:0,revision:0,finished:false}
 mark(r,now)
}
export const tick=()=>false
const cast=r=>r.players.filter(p=>!p.gone)
function scriptOf(r){
 const t=r.take,script=scripts[t.script],seats=cast(r)
 const players=seats.map((_,i)=>seats[(t.offset+i)%seats.length].id)
 // A live chorus for larger casts. Give each witness one cutaway.
 const inserts=players.slice(2).map((_,j)=>[j+2,'Speak to the lens, then turn away.',
   (t.script?['I found the pencil.','That train ran empty.','I heard him buy the tickets.','She wore a veil.','I saw her board.','I know that address.']:
    ['Someone is in the garden.','Keep the shutters closed.','That boy has come before.','I heard a name.','The gate is open.','I will say nothing.'])[j]])
 return {...script,players,lines:[...script.lines.slice(0,4),...inserts,...script.lines.slice(4)]}
}
export function command(r,p,b,now){
 const t=r.take,{players,lines}=scriptOf(r)
 if(b.op==='cut'){
   if(b.action==='select'&&[0,1].includes(b.scene)){
     t.script=b.scene;t.index=-1;t.finished=false
   }else if(b.action==='rotate'&&t.index<0)t.offset=(t.offset+1)%players.length
   else if(b.action==='back'&&t.index>=0){t.index--;t.finished=false}
   else if(b.action==='reset'){t.index=-1;t.finished=false}
   else if(b.action==='next'&&!t.finished)t.index++
   else throw Error('Choose a scene.')
 }else if(b.op==='submit'&&players[lines[t.index]?.[0]]===p.id)t.index++
 else throw Error('The current actor or director can advance.')
 t.finished=t.index>=lines.length
 mark(r,now)
}
export function view(r){
 const {title,set,note,roles,players,lines}=scriptOf(r),t=r.take
 const [seat,direction,text,sound]=lines[t.index]||[]
 return {...t,title,set,note,roles:players.map((id,i)=>({id,name:roles[i]||'Witness '+(i-1)})),
  direction,text,sound,actor:players[seat],count:lines.length,answers:[]}
}
