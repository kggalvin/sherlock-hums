import {test} from 'node:test'
import assert from 'node:assert/strict'
import {create,add,change,view} from './engine.mjs'
import {scripts} from './cinema.mjs'
import {common,rooms,filmProps,roomIndex} from './scenes.mjs'
const start=12000
function room(n=3,format='murder'){
 const {r,p}=create('ABC','one',false,start,format,true)
 for(let i=1;i<n;i++)add(r,'guest'+i,start)
 const act=(seat,op,b={},time=start)=>change(r,r.players[seat],{op,turn:r.current,...b},time)
 act(0,'start')
 return {r,p,act}
}
test('Room props have a single owner, stale moves fail and leaving returns a hat',()=>{
 const {r,p,act}=room()
 act(0,'reset')
 const hat={item:'hat',action:'wear',rev:0,wearer:r.players[1].id}
 assert.throws(()=>act(0,'prop',hat))
 act(1,'prop',hat)
 assert.throws(()=>act(2,'prop',{...hat,wearer:r.players[2].id}))
 assert.throws(()=>act(2,'prop',{item:'hat',action:'return',rev:1}))
 act(1,'leave')
 assert.equal(view(r,p,start).props.hat.wearer,null)
 act(0,'prop',{item:'hat',action:'drop',x:.1,y:.2,rev:2})
 assert.equal(r.props.hat.x,.1)
 act(0,'resetProps')
 assert.equal(r.props.hat.x,null)
})

test('The host can change the room and premise without changing the deal',()=>{
 const {r,p,act}=room()
 const deal=structuredClone(r.take)
 assert.throws(()=>act(1,'setRoom',{setting:3}))
 for(const setting of [-2,rooms.length,1.5,'2'])assert.throws(()=>act(0,'setRoom',{setting}))
 assert.equal(rooms.length,6)
 for(const [i,[,premise,...items]] of rooms.entries()){
   act(0,'setRoom',{setting:i})
   for(const player of r.players){
     const s=view(r,player,start)
     assert.equal(roomIndex(s),i)
     assert.equal(s.show.scene,premise)
     assert.equal(new Set([...common,...items]).size,6)
     for(const prop of [...common,...items])assert.ok(s.props[prop])
   }
 }
 act(0,'setRoom',{setting:-1})
 assert.equal(roomIndex(view(r,p,start)),0)
 assert.deepEqual(r.take,deal)
 assert.throws(()=>act(0,'switchGame',{format:'snap'}))
})

test('All scripts support two to eight readers, props and actor cues',()=>{
 assert.equal(scripts.length,10)
 for(let n=2;n<=8;n++){
   const {r,p,act}=room(n,'film')
   const current=()=>view(r,p,start).show
   for(const scene of [-1,scripts.length,1.25,'2'])assert.throws(()=>act(0,'cut',{action:'select',scene}))
   assert.throws(()=>act(1,'cut',{action:'select',scene:2}))
   for(const [scene,script] of scripts.entries()){
     act(0,'cut',{action:'select',scene})
     const s=current()
     assert.equal(s.set,script.set)
     const total=Math.max(n,script.roles.length)
     assert.equal(s.roles.length,total)
     assert.equal(s.count,script.lines.length+total-script.roles.length)
     assert.equal(filmProps[s.set].length,2)
     for(const item of filmProps[s.set]){
       const wearer=r.players[1].id
       act(1,'prop',{action:'wear',item,wearer,rev:r.props[item].rev})
       assert.equal(view(r,p,start).props[item].wearer,wearer)
       act(1,'prop',{action:'return',item,rev:r.props[item].rev})
     }
     act(0,'cut',{action:'next'})
     const speakers=new Set()
     for(let i=0;i<s.count;i++){
       const cue=current()
       assert.equal(cue.index,i)
       assert.ok(cue.text&&cue.direction)
       const actor=r.players.findIndex(q=>q.id===cue.actor)
       assert.ok(actor>=0)
       speakers.add(actor)
       assert.throws(()=>act((actor+1)%total,'submit'))
       act(actor,'submit')
     }
     assert.equal(speakers.size,total)
     assert.equal(r.phase,'wrapped')
   }
 }
})

test('A trio can borrow an actor, return its prop and restore the same two readers',()=>{
 const {r,p,act}=room(2,'film')
 const original=r.players.map(q=>q.id)
 const trio=scripts.findIndex(s=>s.roles.length===3)
 act(0,'cut',{action:'select',scene:trio})
 const standIn=view(r,p,start).show.standIn
 assert.ok(standIn&&r.players[2].bot)
 act(0,'prop',{action:'wear',item:'cup',wearer:standIn,rev:0})
 act(0,'cut',{action:'select',scene:0})
 assert.deepEqual(r.players.map(q=>q.id),original)
 assert.equal(r.props.cup.wearer,null)
 act(0,'cut',{action:'select',scene:trio})
 act(0,'reset')
 assert.deepEqual(r.players.map(q=>q.id),original)
})
