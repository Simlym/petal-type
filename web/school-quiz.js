'use strict'
const SchoolQuiz=(()=>{
  const names=[[],['拼音小能手','古诗接龙','反义词配对'],['口算快车','找规律','比大小'],['单词拼写','看词选义','看图选词']]
  const words=[
    ['苹果','pingguo','apple','🍎'],['小猫','xiaomao','cat','🐱'],['书本','shuben','book','📖'],
    ['太阳','taiyang','sun','☀️'],['月亮','yueliang','moon','🌙'],['香蕉','xiangjiao','banana','🍌'],
    ['雨伞','yusan','umbrella','☂️'],['小鱼','xiaoyu','fish','🐟'],['星星','xingxing','star','⭐'],
    ['西瓜','xigua','watermelon','🍉'],['小狗','xiaogou','dog','🐶'],['小鸟','xiaoniao','bird','🐦']
  ]
  const poetry=[
    ['床前明月光','疑是地上霜'],['举头望明月','低头思故乡'],['春眠不觉晓','处处闻啼鸟'],
    ['白日依山尽','黄河入海流'],['欲穷千里目','更上一层楼'],['锄禾日当午','汗滴禾下土'],
    ['千山鸟飞绝','万径人踪灭'],['小时不识月','呼作白玉盘']
  ]
  const opposite=[['高','低'],['远','近'],['冷','热'],['快','慢'],['轻','重'],['开','关'],['左','右'],['长','短']]
  // Draw only from the current book. A unit selection belongs to its own language.
  const last=new Map()
  function textbook(n,shuffle) {
    const lang=n===1?'zh':'en',book=School.book()
    const unit=School.subject()===lang && !Materials.active()?state.group:''
    const all=(n===1?SchoolChinese:SchoolEnglish).filter(w=>w.book===book)
    const selected=unit?all.filter(w=>w.unit===unit):[]
    const pool=selected.length?selected:all
    if(!pool.length) return
    const id=[lang,book,unit].join('/')
    const batch=shuffle(pool.slice())
    if(batch.length>1 && batch[0].keys===last.get(id)) batch.push(batch.shift())
    last.set(id,batch[0].keys)
    while(batch.length<5) batch.push(...shuffle([...pool]))
    return batch.slice(0,5).map(w=>[book+' · '+w.unit+'　'+w.text,w.keys.toLowerCase(),null,w])
  }
  function questions(n,k,shuffle) {
    if((!k && n===1 || k<=1 && n===3) && typeof School!=='undefined') {
      const batch=textbook(n,shuffle)
      if(batch && !k) return batch
      if(batch) return batch.map(([,,,item])=>{
        const other=[...new Set(batch.map(row=>row[3].text))].filter(t=>t!==item.text)
        if(other.length<2) {
          for(const w of SchoolEnglish) {
            if(w.book===item.book && w.text!==item.text && !other.includes(w.text)) other.push(w.text)
            if(other.length===2) break
          }
        }
        return [item.word,item.text,shuffle([item.text,...shuffle(other).slice(0,2)])]
      })
    }
    const random=max=>Math.floor(Math.random()*max)
    if(n===2) return Array.from({length:5},()=>{
      const a=random(50)+1,b=random(50)+1
      if(k===2) {
        const c=random(5)?b:a
        return [a+' ？ '+c,a===c?'=':a>c?'>':'<',['<','=','>']]
      }
      if(k===1) {
        const step=random(9)+1
        return [[a,a+step,a+2*step,'？'].join('，'),String(a+3*step)]
      }
      return random(2)?[a+' + '+b+' = ?',String(a+b)]:[Math.max(a,b)+' − '+Math.min(a,b)+' = ?',String(Math.abs(a-b))]
    })
    const bank=n===1 && k?[poetry,opposite][k-1]:words
    return shuffle([...bank]).slice(0,5).map(row=>{
      if(!k) return [row[3]+' '+row[0],row[n===1?1:2]]
      const index=n===1?1:k===1?0:2
      const prompt=n===1?row[0]+(k===1?'，……':' 的反义词是？'):row[k===1?2:3]
      const choices=shuffle(bank.filter(v=>v!==row)).slice(0,2).map(v=>v[index])
      return [prompt,row[index],shuffle([...choices,row[index]])]
    })
  }
  function distractor(batch) {
    const answer=batch[0][1]
    if(/^\d+$/.test(answer)) return String(Number(answer)+1)
    return batch.find(row=>row[1]!==answer)?.[1]||answer+'x'
  }
  function track(input,item,hinted=false) {
    if(!item) return
    const attempt={}
    Learning.cue()
    input.addEventListener('input',e=>{
      if(e.isComposing || e.inputType!=='insertText' || !/^[a-z]$/i.test(e.data||'')) return
      const pos=input.selectionStart-1
      if(pos<0 || pos>=item.keys.length) return
      Learning.press({module:'campus',campus:true,course:'class/'+item.book,attempt,item,pos,
        target:item.keys[pos],actual:e.data.toUpperCase(),recall:true,hinted:hinted || !!input.dataset.hinted})
    })
  }
  function play({n,k,screen,find,main,shuffle,log,save}) {
    const round=questions(n,k,shuffle)
    let i=0
    function draw(){
      if(i===round.length) {
        const coins=log.coins,growth=log.classGrowth
        log.coins+=5
        ClassGrowth.add(log)
        const saved=save()
        if(!saved) {log.coins=coins;log.classGrowth=growth}
        screen('挑战完成',`<section class="quizCard"><h2>五题全对！</h2><p>${saved?'校园币 +5 · 班级成长 +1':'未能保存奖励，请检查存储空间'}</p><button id="again">再来一轮</button></section>`,main)
        find('#again').onclick=()=>play({n,k,screen,find,main,shuffle,log,save})
        return
      }
      const [prompt,answer,choices,item]=round[i]
      screen(names[n][k]+' · '+(i+1)+' / 5',`<section class="quizCard"><progress value="${i}" max="5"></progress>
        <h2>${prompt}</h2>${choices?'<div></div>':`<form><input aria-label="答案" required autocomplete="off" spellcheck="false" placeholder="${n===1?'输入拼音，不加声调':n===2?'输入数字':'输入英文单词'}"><button>提交</button></form>`}
        <output aria-live="polite"></output></section>`,main)
      const check=value=>{
        if(value.trim().toLowerCase()!==answer) {
          find('output').textContent='再试一次！提示：'+answer
          const input=find('input')
          if(input) {input.dataset.hinted='true';input.select()}
          return
        }
        i++
        draw()
      }
      if(choices) for(const choice of choices) {
        const button=document.createElement('button')
        button.textContent=choice
        button.onclick=()=>check(choice)
        find('.quizCard div').append(button)
        ClassKeys.mark(button,String(find('.quizCard div').childElementCount))
      }
      else {
        track(find('input'),item)
        find('input').focus()
        find('form').onsubmit=e=>{e.preventDefault();check(find('input').value)}
      }
    }
    draw()
  }
  return {names,questions,play,track,distractor}
})()
