const fs=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')
const assert=require('node:assert/strict')
const ctx=vm.createContext({state:{}})
ctx.window=ctx
for(const file of ['practice-utils','chinese','english','materials','school','school-quiz']){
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
const word=text=>ctx.SchoolChinese.find(w=>w.text===text)
for(const [text,wrong] of [['睡觉','shuijue'],['音乐','yinle'],['快乐','kuaiyue'],['雨珠','yuzu'],['明天','mintian']]){
  const w=word(text)
  assert.equal(quiz.distractor(1,w.keys.toLowerCase(),w),wrong)
}
assert.equal(quiz.confusion(word('睡觉')).note,'“觉”读 jiào')
assert.equal(quiz.distractor(1,'qidi',word('汽笛')),undefined)
assert.equal(quiz.distractor(3,'apple',null),'aple')
assert.equal(quiz.distractor(2,'21',null),'22')
let contrasts=0
for(const w of ctx.SchoolChinese){
  const wrong=quiz.distractor(1,w.keys.toLowerCase(),w)
  if(!wrong) continue
  contrasts++
  const parts=w.pinyin.replace(/[üǖǘǚǜ]/g,'v').normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(' ')
  assert.notEqual(wrong,w.keys.toLowerCase())
  assert.ok(parts.some((_,i)=>wrong.startsWith(parts.slice(0,i).join('')) && wrong.endsWith(parts.slice(i+1).join(''))),w.text)
}
Object.assign(ctx.state,{subject:'zh',grade:'三',term:'上',group:word('睡觉').unit})
const draw=()=>quiz.classroom(1,v=>v)[0][3]
const sequence=Array.from({length:4},draw)
assert.equal(sequence[0].text,'睡觉')
assert.ok(sequence.slice(0,3).every(w=>quiz.confusion(w)))
assert.ok(sequence.every((w,i)=>w.unit===ctx.state.group && w!==sequence[i-1]))
ctx.state.group=word('早晨').unit
ctx.Learning={hasMistake:w=>w.text==='孔雀'}
assert.equal(draw().text,'孔雀')
console.log('Verified 20 books, '+units+' units and '+contrasts+' pinyin contrasts.')
