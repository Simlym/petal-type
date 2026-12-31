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
  // Compare whole syllables, never replace lettering across a character boundary.
  // Tone-only contrasts cannot be distinguished by the keyboard exercise.
  const readings={
    觉:'jiao jue',乐:'le yue',长:'chang zhang',重:'zhong chong',朝:'chao zhao',行:'xing hang',
    角:'jiao jue',参:'can shen',柏:'bai bo',落:'luo la',盛:'sheng cheng',
    称:'chen cheng',泊:'bo po',调:'tiao diao',模:'mo mu',纤:'xian qian'
  }
  const sounds=new Map()
  for(const pair of [
    'zi zhi','ci chi','si shi','zu zhu','cu chu','su shu','zai zhai','zao zhao','san shan',
    'sao shao','zhan zan','zhang zang','zhun zun','chun cun','chao cao','chen cen',
    'shui sui','shou sou','chong cong','zhou zou','chuan cuan',
    'an ang','ban bang','dan dang','fan fang','gan gang','han hang','lan lang','man mang',
    'pan pang','shan shang','tan tang','wan wang','yan yang','zhan zhang','jian jiang','qian qiang',
    'xian xiang','lian liang','guan guang','huan huang','chuan chuang',
    'chen cheng','fen feng','hen heng','men meng','ren reng','shen sheng','wen weng','zhen zheng',
    'bin bing','jin jing','lin ling','min ming','qin qing','xin xing','yin ying',
    'na la','nan lan','nao lao','ni li','niu liu','ning ling','lv lu'
  ]){
    const [a,b]=pair.split(' ')
    if(!sounds.has(a)) sounds.set(a,b)
    if(!sounds.has(b)) sounds.set(b,a)
  }
  function confusion(item) {
    if(!item?.pinyin) return
    const syllables=item.pinyin.split(' ')
    const keys=syllables.map(s=>s.replace(/[üǖǘǚǜ]/g,'v').normalize('NFD').replace(/[\u0300-\u036f]/g,''))
    if(keys.length!==item.text.length || keys.join('')!==item.keys.toLowerCase()) return
    let candidate
    for(const [i,key] of keys.entries()){
      const char=item.text[i],pair=readings[char]?.split(' ')
      const other=pair?.includes(key) && pair.find(s=>s!==key)
      const alternative=other||sounds.get(key)
      if(!alternative || (candidate && !other)) continue
      const wrong=keys.map((v,j)=>i===j?alternative:v).join('')
      candidate={wrong,note:'“'+char+'”读 '+syllables[i],polyphone:!!other}
      if(other) break
    }
    return candidate
  }
  // Draw only from the current book. A unit selection belongs to its own language.
  const last=new Map()
  const turns=new Map()
  function textbook(n,shuffle,classroom=false) {
    const lang=n===1?'zh':'en',book=School.book()
    const unit=School.subject()===lang && !Materials.active()?state.group:''
    const all=(n===1?SchoolChinese:SchoolEnglish).filter(w=>w.book===book)
    const selected=unit?all.filter(w=>w.unit===unit):[]
    const pool=selected.length?selected:all
    if(!pool.length) return
    const id=[lang,book,unit].join('/')
    let batch=shuffle(pool.slice())
    if(classroom && n===1) {
      const turn=turns.get(id)||0
      turns.set(id,(turn+1)%4)
      // Three focused turns and one open draw. The first favours polyphones and past errors.
      if(turn!==3) {
        const rank=w=>{
          if(w.keys===last.get(id)) return -1
          const mix=confusion(w)
          if(!turn && (mix?.polyphone || (typeof Learning!=='undefined' && Learning.hasMistake(w)))) return 2
          return mix?1:0
        }
        batch=batch.map(w=>({w,score:rank(w)})).sort((a,b)=>b.score-a.score).map(entry=>entry.w)
      }
    }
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
  const raisedHand=`<svg viewBox="0 0 28 28" aria-hidden="true">
    <path fill="#ffcf64" stroke="#864119" stroke-width="1.6" stroke-linejoin="round"
      d="M9 15V6a2 2 0 0 1 4 0v6-8a2 2 0 0 1 4 0v8-6a2 2 0 0 1 4 0v7-4a2 2 0 0 1 4 0v7c0 13-13 13-17 6l-5-8c-1-3 2-4 4-2Z"/>
  </svg>`
  // The teacher is already at the lectern in the student view.
  const chalkBook=`<svg viewBox="0 0 72 59" aria-hidden="true" fill="none" stroke="#fffde2" stroke-linejoin="round" stroke-linecap="round" stroke-width="2.5">
    <g transform="rotate(-7 34 32)">
      <path d="M35 25Q24 17 9 19L9 46Q24 44 35 51Q45 44 61 46L61 19Q47 17 35 25V51"/>
      <path d="M6 24L4 50Q20 48 35 54Q49 48 65 50L64 24M15 27l13 3m-13 4 10 2m17-6 12-3m-12 10 8-2" stroke-width="1.8"/>
    </g>
    <path stroke="#ffdf82" d="M22 4l4 8M10 11l6 3M44 4l-4 7M31 2l1 6M60 4q1 6 7 7-6 1-7 7-1-6-7-7 6-1 7-7Z"/>
  </svg>`
  const chalkLine=`<svg viewBox="0 0 120 9" preserveAspectRatio="none" aria-hidden="true"><path
    d="M2 6Q52 -1 118 4M21 7Q57 3 90 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>`
  function boardQuestion(n,[prompt,,,item]) {
    return {task:['','写出拼音','算一算','写出英文'][n],word:item?.text||prompt}
  }
  function boardContent({face,who,hand,task,word},esc) {
    const length=/^[\d +−=?]+$/.test(word)?6.5:word.length
    return `<div class="boardSpeaker">
        ${face?`<i aria-hidden="true">${Characters.draw(face)}${hand?raisedHand:''}</i>`:chalkBook}
        <b>${esc(who)}</b>
      </div>
      <div class="boardPrompt">
        <b>${esc(task)}</b>
        <span style="--length:${length}">${esc(word)}${chalkLine}</span>
      </div>`
  }
  function classroom(n,shuffle){
    return (n===1 && typeof School!=='undefined' && textbook(n,shuffle,true)) || questions(n,0,shuffle)
  }
  function distractor(n,answer,item) {
    if(/^\d+$/.test(answer)) return String(Number(answer)+1)
    if(n===1) return confusion(item)?.wrong
    if(n===3 && /^[a-z]{3,}$/i.test(answer)) {
      if(/([a-z])\1/i.test(answer)) return answer.replace(/([a-z])\1/i,'$1')
      if(/e$/i.test(answer)) return answer.slice(0,-1)
      const i=1+Math.floor(Math.random()*(answer.length-2))
      return answer.slice(0,i)+answer.slice(i+1)
    }
  }
  function track(input,item,hinted=false) {
    const attempt={}
    if(item) Learning.cue()
    input.addEventListener('input',e=>{
      if(e.isComposing || e.inputType!=='insertText' || !/^[a-z0-9]$/i.test(e.data||'')) return
      const pos=input.selectionStart-1
      // The key sound must not give away the answer before submission.
      if(pos>=0) audio.hit(pos)
      if(typeof item?.keys!=='string' || !/^[a-z]$/i.test(e.data)) return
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
          audio.cue('retry')
          find('output').textContent='再试一次！提示：'+answer
          const input=find('input')
          if(input) {input.dataset.hinted='true';input.select()}
          return
        }
        i++
        if(i===round.length) audio.win()
        else audio.cue('step')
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
  return {names,questions,classroom,boardQuestion,boardContent,chalkLine,raisedHand,play,track,confusion,distractor}
})()
