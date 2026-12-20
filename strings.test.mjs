import assert from 'node:assert/strict'
import {test} from 'node:test'
import {fingertips,nearest,flip,tension,valid,tips} from './strings.mjs'

const points=Array.from({length:21},(_,i)=>({x:i/25,y:i/21}))
test('Only five corresponding fingertips are transmitted in mirrored camera coordinates',()=>{
 const hand=fingertips(points)
 assert.ok(valid(hand))
 assert.deepEqual(hand,tips.map(i=>[1-points[i].x,points[i].y]))
 assert.deepEqual(flip(flip(hand)),hand)
 for(const bad of [null,points,[],[...hand,hand[0]],Array(5).fill([1.01,.5]),Array(5).fill([NaN,0])])assert.ok(!valid(bad))
})
test('Tracking follows the nearer hand even if detection order changes',()=>{
 const hand=fingertips(points)
 assert.deepEqual(nearest([points.map(p=>({...p,y:1})),points],hand),hand)
 assert.equal(nearest([],hand),null)
})
test('Stretch changes tuning and each string has its own pitch',()=>{
 const a=[.8,.6],b=[.12,.52],pulled=[.9,.52]
 assert.ok(tension(a,pulled,0).pitch>tension(a,b,0).pitch)
 assert.equal(new Set(tips.map((_,i)=>tension(a,b,i).pitch)).size,5)
})
