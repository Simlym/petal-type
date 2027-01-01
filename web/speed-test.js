'use strict'
const SpeedTest=(()=>{
  const hall=document.querySelector('#honors')
  const find=s=>hall.querySelector(s)
  const passage='The sun is up and the garden is warm A little bird sings in the apple tree We run down the path to the lake Two ducks swim past us in the blue water I wave to my friends and we walk home together '
  let round,frame,subject='letters',seconds=60
  function stop() {
    cancelAnimationFrame(frame)
    round=null
    Learning.pause()
  }
  function setup() {
    stop()
    hall.innerHTML=`<div class="hallTop"><h2>速度挑战</h2><button class="backHall">返回荣誉馆</button></div>
      <div class="testPage">${medalArt(15)}<h2>选一条跑道，试试你的速度</h2>
      <div class="testOptions"></div><div class="testOptions"></div>
      <p>每分钟正确键数决定等级，准确率达到 95% 才能认证。<br>英文文章词间按空格，拼音不打声调。暂停时间不计入成绩。</p>
      <button class="testStart">开始测速</button></div>`
    find('.backHall').onclick=Honors.render
    function options(row,items,value,choose) {
      for(const [key,label] of Object.entries(items)) {
        const b=document.createElement('button')
        b.textContent=label
        b.setAttribute('aria-pressed',String(key===String(value)))
        b.onclick=()=>{
          row.querySelector('[aria-pressed=true]').setAttribute('aria-pressed','false')
          b.setAttribute('aria-pressed','true')
          choose(key)
        }
        row.append(b)
      }
    }
    const rows=hall.querySelectorAll('.testOptions')
    options(rows[0],Speed.subjects,subject,s=>subject=s)
    options(rows[1],{30:'30 秒',60:'1 分钟',180:'3 分钟',300:'5 分钟'},seconds,s=>seconds=+s)
    find('.testStart').onclick=start
  }
  function start() {
    const bank=subject==='letters'?GameBank.keyboard('letters'):GameBank.mail(subject==='zh'?1:0)
    const items=GameBank.shuffle(bank.items)
    const text=subject==='passage'?passage.toUpperCase():items.map(w=>w.keys).join('')
    const prompts=subject==='zh'||subject==='en'?items.flatMap(w=>Array(w.keys.length).fill(w.text+' · '+w.keys)):[]
    hall.innerHTML=`<div class="hallTop"><h2>${Speed.subjects[subject]}测速</h2><button class="testPause">暂停</button><button class="backHall">退出测速</button></div>
      <div class="testPage"><strong id="timeLeft"></strong><progress max="${seconds}"></progress>
      <b id="testWord"></b><div id="speedKeys"></div><h2 id="testHint">准备好后按第一个键，开始计时</h2><p id="testScore"></p></div>`
    find('.testPause').onclick=toggle
    find('.backHall').onclick=setup
    round={text,prompts,correct:0,attempts:0,elapsed:0,origin:null,paused:false,minutes:Array(Math.floor(seconds/60)).fill(0),attempt:{}}
    find('.testPause').focus()
    paint()
    clock()
  }
  function paint() {
    const r=round
    find('#testWord').textContent=r.prompts[r.correct%r.text.length] || (subject==='passage'?'␣ 表示空格':'字母不分大小写')
    const shown=Array.from({length:12},(_,i)=>r.text[(r.correct+i)%r.text.length])
    find('#speedKeys').innerHTML=shown.map(c=>'<b>'+(c===' '?'␣':c)+'</b>').join('')
    find('#testScore').textContent='正确 '+r.correct+' 键　准确率 '+PracticeStats.percent(r)
  }
  function clock() {
    const r=round
    if(r.origin!==null) r.elapsed=Math.min(seconds*1000,performance.now()-r.origin)
    if(r.elapsed>=seconds*1000) {
      finish()
      return false
    }
    find('#timeLeft').textContent=Math.ceil(seconds-r.elapsed/1000)+' 秒'
    find('progress').value=r.elapsed/1000
    return true
  }
  function tick() {
    if(round && !round.paused && clock()) frame=requestAnimationFrame(tick)
  }
  function toggle() {
    const r=round
    if(!r || !clock()) return
    r.paused=!r.paused
    find('.testPause').textContent=r.paused?'继续':'暂停'
    find('#testWord').style.visibility=find('#speedKeys').style.visibility=r.paused?'hidden':'visible'
    find('#testHint').textContent=r.paused?'已暂停，按 Esc 继续':'跟着高亮的键打字'
    if(r.paused) {
      cancelAnimationFrame(frame)
      r.origin=null
      Learning.pause()
    } else if(r.attempts) {
      r.origin=performance.now()-r.elapsed
      tick()
    }
  }
  function key(e) {
    const r=round
    if(!r || e.ctrlKey || e.metaKey || e.altKey) return
    if(e.key==='Escape') {
      e.preventDefault()
      if(!e.repeat) toggle()
      return
    }
    if(r.paused || e.key.length!==1) return
    e.preventDefault()
    if(e.repeat || e.isComposing || e.keyCode===229 || !clock()) return
    audio.unlock()
    if(r.origin===null) {
      r.origin=performance.now()
      tick()
    }
    const actual=e.key.toUpperCase(),target=r.text[r.correct%r.text.length]
    Learning.press({module:'speed',course:subject,actual,target,attempt:r.attempt,activeMs:r.elapsed-(r.last||0)})
    r.last=r.elapsed
    r.attempts++
    if(actual===target) {
      if(r.minutes.length) r.minutes[Math.floor(r.elapsed/60000)]++
      audio.hit(r.correct%8)
      r.correct++
    }
    find('#testHint').textContent=actual===target?'保持节奏，先看准再按':'再试一次，按 '+(target===' '?'空格':target)
    paint()
  }
  function finish() {
    const r=round
    stop()
    Learning.finishClock(r.elapsed-r.last)
    const gained=[...Speed.award(subject,r,r.minutes),...Missions.complete(r)]
    save()
    const ok=PracticeStats.accuracy(r)>=95
    hall.innerHTML=`<div class="hallTop"><h2>测速完成</h2><button class="backHall">返回荣誉馆</button></div>
      <div class="testPage ${gained.length?'medalWin':''}">${gained.length?Honors.ceremony(Honors.featured(gained)):medalArt(20)}
      <h2>${Speed.subjects[subject]} · ${Math.floor(PracticeStats.rawSpeed(r))} 正确键/分</h2>
      <p>${seconds} 秒　正确 ${r.correct} / ${r.attempts} 键　准确率 ${PracticeStats.percent(r)}</p>
      <b>${ok?'通过认证':'本轮未认证，准确率达到 95% 就可以啦！'}</b>
      ${Honors.result(gained)}
      ${gained.length>1?'<div class="earnedStrip">'+gained.map(m=>'<button data-honor="'+m.id+'" title="'+m.name+'" aria-label="'+m.name+'">'+Honors.badge(m)+'</button>').join('')+'</div>':''}
      <div class="testOptions"><button class="again">再测一次</button><button class="changeTest">换个挑战</button></div></div>`
    find('.again').onclick=start
    find('.changeTest').onclick=setup
    find('.backHall').onclick=Honors.render
    audio.cue(gained.length?'treasure':'step')
  }
  const pause=()=>{if(round && !round.paused) toggle()}
  hall.addEventListener('keydown',e=>{e.stopPropagation();key(e)})
  hall.addEventListener('close',stop)
  hall.addEventListener('compositionstart',pause)
  window.addEventListener('blur',pause)
  document.addEventListener('visibilitychange',()=>{if(document.hidden) pause()})
  return {setup}
})()
