import assert from 'node:assert/strict'
import test from 'node:test'
import { groupRings } from '../src/rings.mjs'

test('new rings are created only when needed and the outside fills first',()=>{
  for(const [n,expected] of [[0,[]],[1,[1]],[5,[5]],[8,[8]],[9,[4,5]],[16,[8,8]],[17,[5,6,6]]]){
    assert.deepEqual(groupRings(Array(n)).map(r=>r.length),expected)
  }
})

test('all projects appear once, in order, with at most eight per ring',()=>{
  for(let n=1;n<=200;n++){
    const input=Array.from({length:n},(_,i)=>i)
    const rings=groupRings(input)
    const sizes=rings.map(r=>r.length)
    assert.deepEqual(rings.flat(),input)
    assert.equal(rings.length,Math.ceil(n/8))
    assert.ok(Math.max(...sizes)<=8)
    assert.ok(Math.max(...sizes)-Math.min(...sizes)<=1)
  }
})
