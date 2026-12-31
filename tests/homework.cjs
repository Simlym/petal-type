const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const read=file=>fs.readFileSync(path.join(__dirname,'../web',file+'.js'),'utf8')
let seed=437
const math=Object.create(Math)
math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32)
const window={}
const Homework=vm.runInNewContext(read('practice-utils')+'\n'+read('english')+'\n'+read('chinese')+'\n'+read('homework')+'\nHomework',{window,Math:math})
const shuffle=list=>{
  for(let i=list.length-1;i>0;i--) {
    const j=Math.floor(math.random()*(i+1))
    ;[list[i],list[j]]=[list[j],list[i]]
  }
  return list
}
const letters=s=>s.replace(/[üǖǘǚǜ]/g,'v').normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const en={words:window.SchoolEnglish.filter(w=>w.book==='三上')}
const zh={zh:true,words:window.SchoolChinese.filter(w=>w.book==='三上')}
for(const course of [en,zh,...[1,2,3,4,5,6].map(grade=>({grade}))]) {
  let history={},perfect=0,target
  const size=course.grade?5:3
  for(let round=0;round<60;round++) {
    history=JSON.parse(JSON.stringify(history))
    const deck=Homework.create({...course,history,shuffle,letters})
    for(let book=0;book<5;book++) {
      const rows=deck.draw()
      const index=round*5+book
      assert.equal(rows.length,size)
      assert.equal(new Set(rows.map(r=>r.q.name)).size,size)
      assert.ok(rows.every(({q})=>!history.recent?.includes(q.id)))
      assert.ok(rows.every(({q})=>q.wrong!==q.answer && q.wrong.length))
      assert.ok(rows.some(({q,shown})=>shown===q.answer))
      if(rows.every(({q,shown})=>shown===q.answer)) perfect++
      if(!index) {
        target=rows[0].q
        rows[0].missed=true
      }
      if(index===6 || index===12) {
        const repeat=rows.find(r=>r.q.id===target.id)
        assert.equal(repeat.q.answer,target.answer)
        assert.equal(repeat.q.name,target.name)
      }
      rows.forEach(deck.record)
      assert.ok(history.recent.length<=size*5)
      assert.equal(history.weak[0]?.[1]||0,index<6?2:index<12?1:0)
    }
  }
  assert.ok(perfect>15 && perfect<60)
}
for(const course of [en,zh]) {
  const history={}
  const words=course.words.slice(0,6)
  const variants=new Set()
  for(let i=0;i<60;i++) {
    const deck=Homework.create({...course,words,history,shuffle,letters})
    const previous=history.recent?.slice(-3)||[]
    const rows=deck.draw()
    assert.ok(rows.every(r=>!previous.includes(r.q.id)))
    for(const {q} of rows) if(q.id===words[0].text) variants.add(q.wrong)
    rows.forEach(deck.record)
  }
  assert.ok(variants.size>=3)
}
console.log('Passed 2,400 books across courses, cooldown, reinforcement, perfect pages and small groups.')
