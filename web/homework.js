'use strict'
// A question is identified by the textbook entry or by integer arithmetic
// operands. Recompute the answer whenever a saved exercise comes back.
const Homework = (() => {
  const random=max=>1+Math.floor(Math.random()*max)
  const pick=list=>list[random(list.length)-1]
  const sounds=[['zh','z'],['ch','c'],['sh','s'],['ang','an'],['ing','in'],['eng','en'],['l','n'],['b','d'],['p','b'],['t','d']]
  function misprint(answer,zh) {
    const parts=answer.split(' ')
    const index=random(parts.length)-1
    const word=parts[index]
    const changes=[]
    if(zh) {
      for(const [a,b] of sounds) {
        if(word.includes(a)) changes.push(word.replace(a,b))
        else if(word.includes(b)) changes.push(word.replace(b,a))
      }
    }
    const pos=random(word.length)-1
    const before=word.slice(0,pos), after=word.slice(pos+1)
    const variants=[before+word[pos]+word[pos].toLowerCase()+after]
    if(word.length>1) variants.push(before+after)
    if(after && word[pos]!==after[0]) variants.push(before+after[0]+word[pos]+after.slice(1))
    const vowel=word.search(/[aeiou]/)
    if(vowel>=0) variants.push(word.replace(/[aeiou]/,pick([...'aeiou'].filter(c=>c!==word[vowel]))))
    parts[index]=changes.length && random(2)===1?pick(changes):pick(variants)
    return parts.join(' ')
  }

  function family(grade,index) {
    if(grade===6) return index%2?'decimal':'percent'
    if(grade===5) return index%2?'product':'decimal'
    if(grade===4 || (grade===3 && index%2===0)) return 'product'
    return 'sum'
  }
  function operands(grade,type) {
    if(type==='percent') return ['%',random(20)*20,random(19)*5]
    if(type==='decimal') return [pick(['d+','d-']),random(500),random(99)]
    if(type==='product') return [pick(['*','/']),grade===3?random(9):random(89)+10,random(8)+1]
    const total=random(grade===1?19:99)+1
    return [pick(['+','-']),total,random(total-1)]
  }
  function arithmetic([op,a,b]) {
    // Generate exact divisions and use integer tenths for decimal operations.
    const [expression,result]={
      '+':[(a-b)+' + '+b,a],
      '-':[a+' − '+b,a-b],
      '*':[a+' × '+b,a*b],
      '/':[a*b+' ÷ '+b,a],
      'd+':[a/10+' + '+b/10,(a+b)/10],
      'd-':[(a+b)/10+' − '+b/10,a/10],
      '%':[a+' × '+b+'%',a*b/100]
    }[op]
    const tenths=Math.round(result*10)
    const step=pick(op.startsWith('d')?[1,2,10,20]:[10,20,30,100])
    const wrong=tenths>=step && random(2)===1?tenths-step:tenths+step
    return {id:[op,a,b].join(':'),name:expression+' =',answer:String(result),wrong:String(wrong/10)}
  }
  function restore(id,grade,type) {
    const [op,x,y]=id.split(':')
    const a=Number(x), b=Number(y)
    if(!Number.isInteger(a)||!Number.isInteger(b)||a<1||b<1) return
    const valid={
      sum:['+','-'].includes(op) && a<=(grade===1?20:100) && b<a,
      product:['*','/'].includes(op) && (grade===3?a<=9:a>=11 && a<=99) && b>=2 && b<=9,
      decimal:['d+','d-'].includes(op) && a<=500 && b<=99,
      percent:op==='%' && a<=400 && a%20===0 && b<=95 && b%5===0
    }
    if(valid[type] && id===[op,a,b].join(':')) return arithmetic([op,a,b])
  }

  function create({history,grade,words,zh,letters,shuffle,learning,course}) {
    const size=grade?5:3
    const limit=size*5
    const recent=Array.isArray(history.recent)?history.recent.filter(x=>typeof x==='string').slice(-limit):[]
    const weak=new Map()
    for(const entry of Array.isArray(history.weak)?history.weak.slice(-40):[]) {
      if(Array.isArray(entry) && typeof entry[0]==='string' && Number.isInteger(entry[1]) && entry[1]>0)
        weak.set(entry[0],Math.min(4,entry[1]))
    }
    const pool=grade?null:new Map(words.map(w=>[w.text,w]))
    const used=new Set()
    function word(id) {
      const w=pool.get(id)
      const answer=zh?w.pinyin.split(' ').map(letters).join(' '):w.word
      return {id,name:w.text,py:w.pinyin,answer,wrong:misprint(answer,zh)}
    }
    function draw() {
      // Reserve at most one slot for a past mistake after its cooldown.
      const candidates=new Set([...weak.keys(),...(learning?.homework(course)||[])])
      const score=id=>learning?.questionScore(course,id) ?? weak.get(id)
      const due=shuffle([...candidates].filter(id=>score(id)>0 && !recent.includes(id) && !used.has(id)))
        .sort((a,b)=>score(b)-score(a))
      let review
      let questions
      if(grade) {
        const slots=shuffle(Array.from({length:size},(_,i)=>family(grade,i)))
        for(const id of due) {
          for(const type of slots) {
            review=restore(id,grade,type)
            if(review) {slots.splice(slots.indexOf(type),1);break}
          }
          if(review) break
        }
        questions=review?[review]:[]
        for(const type of slots) {
          let q
          do {q=arithmetic(operands(grade,type))}
          while(used.has(q.id)||recent.includes(q.id)||questions.some(other=>other.id===q.id))
          questions.push(q)
        }
      } else {
        const id=due.find(id=>pool.has(id))
        if(id) review=word(id)
        // A small unit can run out. Fall back to the least recently seen words.
        let ids=shuffle([...pool.keys()].filter(key=>key!==id))
        if (learning) ids=learning.prefer(ids,key=>learning.wordScore(pool.get(key)))
        ids.sort((a,b)=>recent.lastIndexOf(a)-recent.lastIndexOf(b))
        questions=ids.slice(0,review?size-1:size).map(word)
        if(review) questions.push(review)
        else review=questions.find(q=>weak.has(q.id))
      }
      for(const q of questions) used.add(q.id)
      const perfect=random(8)===1
      // Keep one correct answer on mixed pages and favour typing the review item.
      const mixed=shuffle(questions.filter(q=>q!==review))
      if(review) mixed.unshift(review)
      return shuffle(mixed.map((q,i)=>{
        const wrong=!perfect && (i===0 || (i>1 && random(5)<=2))
        return {q,shown:wrong?q.wrong:q.answer}
      }))
    }
    function record({q,missed}) {
      recent.push(q.id)
      if(recent.length>limit) recent.shift()
      history.recent=recent
      const score=learning ? Math.floor(learning.questionScore(course,q.id)/2)
        : (weak.get(q.id)||0)+(missed?2:-1)
      weak.delete(q.id)
      if(score>0) weak.set(q.id,Math.min(score,4))
      if(weak.size>40) weak.delete(weak.keys().next().value)
      history.weak=[...weak]
    }
    return {draw,record}
  }
  function review(id,grade) {
    if (!Number.isInteger(grade) || grade<1 || grade>6) return
    return restore(id,grade,family(grade,0)) || restore(id,grade,family(grade,1))
  }
  return {create,review}
})()
