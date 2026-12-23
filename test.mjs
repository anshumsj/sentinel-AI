import test,{after} from 'node:test'
import {once} from 'node:events'
import assert from 'node:assert/strict'
process.env.PORT='0'
process.env.DEMO_DB=':memory:'
const {server}=await import('./server.mjs')
await once(server,'listening')
after(()=>server.close())
const endpoint='http://127.0.0.1:'+server.address().port+'/api'
async function api(data,status=200){
  const response=await fetch(endpoint,data?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}:{})
  assert.equal(response.status,status)
  return response.json()
}
const id='CUS-10482'
const sample=r=>r.cases.find(c=>c.id===id)
test('seeded case and model',async()=>{
  const r=await api({op:'reset'})
  assert.equal(r.cases.length,12)
  assert.equal(sample(r).risk,87)
  assert.equal(sample(r).complaints,3)
})
test('policy gate, duplicate decisions and outcome tracking',async()=>{
  await api({op:'reset'})
  const approve={op:'approve',id,offer:5000}
  const blocked=await api(approve)
  assert.equal(sample(blocked).status,'Pending')
  assert.match(blocked.events[0].message,/Blocked/)
  await api({op:'evaluate',id},400)
  approve.offer=2000
  assert.equal(sample(await api(approve)).status,'Approved')
  await api(approve,400)
  const result=await api({op:'evaluate',id})
  assert.ok(sample(result).outcome)
  assert.equal(result.events.filter(e=>e.actor==='Simulator'&&e.id===id).length,1)
  await api({op:'evaluate',id},400)
})
test('new case, input validation and rejection',async()=>{
  const data={op:'new',drop:0,count:0,card:0,salary:0}
  await api({...data,drop:110},400)
  const r=await api(data)
  const id=r.selected
  assert.ok(r.cases.find(c=>c.id===id).risk<10)
  await api({op:'approve',id,offer:-5},400)
  await api({op:'reject',id})
  await api({op:'approve',id,offer:0},400)
  await api({op:'evaluate',id},400)
})
