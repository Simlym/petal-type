const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
let random=[]
const events=vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../web/class-events.js'),'utf8')+'\nClassEvents',
  {Math:Object.assign(Object.create(Math),{random:()=>random.shift()})})
const [task]=events.tasks
const log={classRecords:{nap:{letters:10,last:40,best:40,bestLetters:10,count:1}}}
const limit=(roll,width=10)=>{
  random=[roll,.5]
  return events.prepare(log,task,['a'.repeat(width)],a=>a,a=>a).limit
}
assert.deepEqual([limit(.1),limit(.5),limit(.8),limit(.99)],[52,44,37,32])
assert.equal(limit(.99,20),64)
log.classRecords.nap.misses=2
assert.equal(limit(.99),54)
delete log.classRecords
assert.equal(limit(.1),limit(.9))
const recent=Array.from({length:10},()=>events.pick(log,a=>a).id)
for(let i=0;i+4<=recent.length;i++) assert.equal(new Set(recent.slice(i,i+4)).size,4)
console.log('Passed adaptive time ranges, workload scaling, relief after timeouts and event rotation.')
