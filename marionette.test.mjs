import {test} from 'node:test'
import assert from 'node:assert/strict'
import {Puppet} from './marionette.mjs'
test('Raising a control string pulls its joint while the limbs retain their length',()=>{
 const doll=new Puppet(225)
 const tips=[85,145,225,315,390].map(x=>[x,355])
 for(let i=0;i<120;i++)doll.advance(1/60,tips)
 const wrist=doll.nodes[7].y
 tips[0][1]=70
 for(let i=0;i<120;i++)doll.advance(1/60,tips)
 assert.ok(doll.nodes[7].y<wrist-60)
 for(const [a,b,len] of doll.bones){
   const p=doll.nodes[a],q=doll.nodes[b]
   assert.ok(Math.abs(Math.hypot(p.x-q.x,p.y-q.y)-len)<4)
 }
 for(let i=0;i<160;i++)doll.advance(.05,tips.map(([x,y],j)=>[x,(i*j*15)%440]))
 assert.ok(doll.nodes.every(p=>p.y<=1110&&p.y>0&&Number.isFinite(p.x)))
})
