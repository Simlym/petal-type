const fs=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')
const assert=require('node:assert/strict')
const ctx=vm.createContext({state:{}})
ctx.window=ctx
for(const file of ['chinese','english','materials','school','school-quiz']){
  vm.runInContext(fs.readFileSync(path.resolve(__dirname,'../web/'+file+'.js'),'utf8'),ctx)
}
const quiz=vm.runInContext('SchoolQuiz',ctx)
const shuffle=list=>list.reverse()
let units=0
for(const [n,subject,bank] of [[1,'zh',ctx.SchoolChinese],[3,'en',ctx.SchoolEnglish]]){
  for(const grade of '一二三四五') for(const term of '上下'){
    const book=grade+term,words=bank.filter(w=>w.book===book)
    assert.ok(words.length>=5)
    for(const group of new Set(words.map(w=>w.unit))){
      Object.assign(ctx.state,{subject,grade,term,group})
      const round=quiz.questions(n,0,shuffle)
      assert.equal(round.length,5)
      for(const [prompt,answer,,w] of round){
        assert.ok(words.includes(w) && w.unit===group && prompt.endsWith(w.text))
        assert.equal(answer,w.keys.toLowerCase())
      }
      assert.notEqual(round[0][1],quiz.questions(n,0,shuffle)[0][1])
      if(n===3) for(const [word,answer,choices] of quiz.questions(n,1,shuffle)){
        assert.ok(words.some(w=>w.word===word && w.text===answer && w.unit===group))
        assert.ok(choices.includes(answer) && new Set(choices).size===3)
      }
      units++
    }
  }
}
console.log('Verified 20 books and '+units+' units.')
