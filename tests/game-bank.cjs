const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const context=vm.createContext({
  Learning:{
    keyScore:key=>key==='J'?4:0,wordScore:()=>0,
    prefer:(list,score)=>list.sort((a,b)=>score(b)-score(a))
  },
  pinyinPro:{pinyin:()=>''}
})
const run=file=>vm.runInContext(fs.readFileSync(path.join(__dirname,'../web/'+file+'.js'),'utf8'),context)
run('practice-utils')
run('game-bank')
const bank=vm.runInContext('GameBank',context)
const home=bank.keyboard('home')
assert.equal(bank.draw(home,7).map(q=>q.keys).join(''),'JFJFJFJ')
assert.equal(home.items.map(q=>q.keys).join(''),'FJ')
assert.equal(bank.draw({...home,ordered:true},5).map(q=>q.keys).join(''),'FJFJF')
assert.equal(bank.draw({items:[]},10).length,0)
assert.equal(bank.draw(bank.keyboard('custom','Z'),4).length,4)
for (const d of [0,1,2]) {
  const mail=bank.mail(d)
  assert.equal(mail.subject,d===1?'zh':'en')
  const batch=bank.draw(mail,6)
  assert.equal(new Set(batch).size,6)
  assert.ok(batch.every(q=>q.text && /^[A-Z ]+$/.test(q.keys) && !!q.pinyin===(d===1)))
}
console.log('Passed classic mail, single keys, ordering, deck refill and empty banks.')
context.window=context
context.state={arcadeBank:{source:['custom']}}
context.Materials={lists:()=>[]}
context.School={book:()=>'三上',subject:()=>'zh',bank:()=>[]}
run('english')
run('chinese')
assert.equal(bank.choice().source,'classic')
for(const source of ['zh','en']) {
  for(const book of bank.books(source)) {
    const groups=bank.units(source,book)
    assert.ok(groups.length)
    for(const unit of groups) {
      const {items}=bank.resolve({source,book,unit})
      assert.ok(items.length && items.every(w=>w.book===book && w.unit===unit && /^[A-Z]+$/.test(w.keys)))
    }
  }
}
assert.equal(bank.resolve({source:'smart',lang:'zh'}).items[0].keys,'J')
assert.equal(bank.resolve({source:'custom',list:'deleted'}).items.length,0)
console.log('Passed textbook units, smart fallback and stale selections.')
