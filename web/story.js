window.GardenStory = (() => {
  'use strict'
  const {seeds,pests,levels,create}=StoryBattle
  const {defs,sprite}=StoryArt
  const root=()=>$('#arcade')
  let back, frame, last, remainder, battle, phase, selected, pool, word, pos, attempt
  let correct, tries, streak, lastKey, views, tiles, messageUntil
  const stars=i=>[1,2,3].includes(state.storyStars?.[i])?state.storyStars[i]:0
  const rate=()=>tries?Math.floor(correct*100/tries):0
  function leave() {
    cancelAnimationFrame(frame)
    document.body.classList.remove('story-open')
    back=battle=views=tiles=null
    phase=''
  }
  function open(exit) {
    back=exit
    document.body.classList.add('story-open')
    map()
  }
  function map() {
    cancelAnimationFrame(frame)
    phase='map'
    battle=null
    audioSettings()
    root().innerHTML=defs+`<div class="story-head"><button id="story-exit">‹ 快速挑战</button>
      <strong>花园保卫战 · 绘本冒险</strong><b>★ ${levels.reduce((n,_,i)=>n+stars(i),0)} / 30</b></div>
      <div id="story-book"></div>
      <div class="story-map"><h2>第一章　阳光草坪</h2>
      <div class="story-path">${levels.map(([name],i)=>`<button data-stage="${i+1}" ${i&&!stars(i-1)?'disabled':''}>
        ${sprite([1,2,3,8,4,9,5,10,7,11][i])}<b>${i+1} · ${name}</b>
        <small>${stars(i)?'★'.repeat(stars(i))+'☆'.repeat(3-stars(i)):i&&!stars(i-1)?'待解锁':'开始 ›'}</small></button>`).join('')}</div></div>
      <div class="story-tip">打字并守住花园得一星，准确率达到 90% 再得一星，满心且准确率达标得三星。</div>`
    School.controls($('#story-book'),true,()=>{})
    $('#story-exit').onclick=()=>{const exit=back; leave(); exit()}
    root().querySelectorAll('[data-stage]').forEach(el=>el.onclick=()=>start(+el.dataset.stage))
  }
  const tips=['先选豆豆苗，种在箭头所在行的左侧。开战后打字收阳光。','栗子卫士放前排，给豆豆苗争取时间。','冰晶花可以让蜗牛走得更慢。','铁甲虫很耐打，试试同一行种两株豆豆苗。','爆爆果能炸开周围九格，等小虫靠近再用。','跳跳虫会跳过第一株植物。','飞行蜂只能用针刺球、打字或爆爆果对付。','试试先种雏菊，再用阳光补齐防线。','每 10、20、30 连击分别触发加速、冰冻和花瓣雨。','甲虫王蓄力时拼完目标打断冲撞，别让它越过左侧！']
  function start(level) {
    phase='ready'
    battle=create(level,effect)
    views=new Map()
    pool=School.mode()==='letters'?[]:School.pool()
    correct=tries=streak=lastKey=remainder=messageUntil=0
    word=null
    root().innerHTML=defs+`<div class="story-head"><button id="story-map">‹ 选关</button>
      <strong>${level} · ${levels[level-1][0]}</strong><b id="story-wave"></b><b id="story-hearts"></b><button id="story-pause" disabled>暂停</button></div>
      <div class="story-field"><div id="story-note"></div><div class="story-deck"><strong id="story-sun"></strong>
      ${[...seeds,['铲子',0,1,'开战前全退，开战后退一半']].map(([name,cost,unlock,tip],i)=>
        `<button data-seed="${i}" title="${level<unlock?'第 '+unlock+' 关解锁':tip}" ${level<unlock?'disabled':''}>
        <small>${i+1}</small>${i===6?'♠':sprite(i)}<span>${name}<br>${level<unlock?unlock+' 关':cost||'移除'}</span></button>`).join('')}</div>
      <div class="story-grid">${Array.from({length:45},(_,i)=>`<button aria-label="第 ${Math.floor(i/9)+1} 行第 ${i%9+1} 列"></button>`).join('')}</div>
      <div id="story-overlay" hidden></div></div>
      <div class="story-foot"><b id="story-prompt"></b><span id="story-info"></span><button id="story-go">开始守卫</button></div>`
    tiles=[...root().querySelectorAll('.story-grid button')]
    tiles.forEach((tile,i)=>tile.onclick=()=>{
      if (!['ready','play'].includes(phase)) return
      const error=battle.plant(i,selected)
      note(error||tips[level-1])
      render()
    })
    root().querySelectorAll('[data-seed]').forEach(el=>el.onclick=()=>select(+el.dataset.seed))
    $('#story-map').onclick=map
    $('#story-pause').onclick=pause
    $('#story-go').onclick=()=>{
      $('#story-go').hidden=true
      $('#story-pause').disabled=false
      nextWord()
      note('输入下方高亮字母，收集阳光并攻击小虫。')
      resume()
    }
    select(1)
    note(tips[level-1])
    render()
  }
  function select(i) {
    const button=$('[data-seed="'+i+'"]')
    if (!button || button.disabled) return
    selected=i
    root().querySelectorAll('[data-seed]').forEach(el=>el.setAttribute('aria-pressed',el===button))
    note(button.title)
    if (phase==='ready') $('#story-prompt').textContent=button.title
  }
  function note(text) {
    $('#story-note').textContent=text
    messageUntil=battle.time+3
  }
  function nextWord() {
    const letters='FJDKSLA;GHQWERTYUIOPZXCVBNM'.slice(0,Math.min(27,2+battle.level*3))
    const list=pool.length?pool:[...letters].map(keys=>({keys}))
    const score=w=>pool.length?Learning.wordScore(w):Learning.keyScore(w.keys)
    const other=list.filter(w=>w.keys!==word?.keys)
    const focus=other.filter(w=>score(w)>0)
    const choices=focus.length && Math.random()<.5?focus:other.length?other:list
    word=choices[Math.floor(Math.random()*choices.length)]
    pos=0
    attempt={}
    prompt()
  }
  function prompt() {
    $('#story-prompt').innerHTML=`<span>${word.text||'收集阳光'} ${word.pinyin||''}</span> <i>${word.keys.slice(0,pos)}</i><mark>${word.keys[pos]}</mark>${word.keys.slice(pos+1)}`
  }
  function key(c) {
    if (!['ready','play'].includes(phase)) return
    if (/^[1-7]$/.test(c)) return select(+c-1)
    if (phase!=='play') return
    const target=word.keys[pos]
    Learning.press({module:'orchard',course:'story/'+(pool.length?School.identity():'letters'),
      target,actual:c,item:pool.length?word:null,pos,attempt,activeMs:Math.round((battle.time-lastKey)*1000)})
    lastKey=battle.time
    tries++
    if (c!==target) {
      streak=0
      note('再试一次，按 '+target)
    } else {
      correct++
      streak++
      audio.hit(streak-1)
      const done=++pos===word.keys.length
      battle.type(streak,done?pos:0)
      if (done) nextWord()
      else prompt()
      if (streak%5===0 && streak%30!==0) note(streak+' 连击！阳光 +15')
    }
    render()
  }
  function pause() {
    if (phase!=='play') return
    cancelAnimationFrame(frame)
    phase='paused'
    audioSettings()
    overlay('休息一下','按 Esc 继续守卫花园','继续',resume)
  }
  function resume() {
    phase='play'
    $('#story-overlay').hidden=true
    audioSettings()
    Learning.cue()
    last=performance.now()
    frame=requestAnimationFrame(loop)
  }
  function loop(now) {
    remainder+=Math.min(250,now-last)
    last=now
    if (remainder>=50) {
      while (remainder>=50) {
        remainder-=50
        const result=battle.step()
        if (result) return finish(result)
      }
      render()
    }
    frame=requestAnimationFrame(loop)
  }
  function overlay(title,detail,label,action) {
    const box=$('#story-overlay')
    box.hidden=false
    box.innerHTML=`<div>${sprite(0)}<h2>${title}</h2><p>${detail}</p><button>${label}</button></div>`
    box.querySelector('button').onclick=action
  }
  function finish(result) {
    phase='end'
    $('#story-pause').disabled=true
    render()
    const {level,hearts}=battle
    const win=result==='won' && correct>0
    const count=rate()<90?1:hearts===3?3:2
    if (win) {
      state.storyStars=levels.map((_,i)=>i===level-1?Math.max(stars(i),count):stars(i))
      save()
      audio.win()
    }
    const unlock=seeds.find(s=>s[2]===level+1)
    const next=win && level<levels.length
    overlay(win?'守住花园啦！ '+'★'.repeat(count):hearts?'记得打字收集阳光哦':'小虫溜进花园了',
      `正确 ${correct} 键 · 准确率 ${rate()}%${next&&unlock?' · 下一关解锁'+unlock[0]:''}`,
      next?'下一关':'再玩一次',()=>start(next?level+1:level))
  }
  function effect(kind,p,m) {
    if (kind==='wave') return note('新一波来了！阳光 +50，留意右侧箭头')
    if (kind==='leak') return audio.cue('leak')
    if (kind==='rain') note('彩虹花瓣雨！')
    if (!state.animate) return
    const grid=$('.story-grid')
    const el=document.createElement('span')
    el.className='story-fx '+kind
    el.textContent=({sun:'☀ +25',burst:'✹',rain:'✿　✿　✿　✿　✿',hit:'✦',jump:'↑'})[kind]||''
    el.style.left=(p?p.x/9*100:50)+'%'
    el.style.top=(p?(p.row+.5)*20:20)+'%'
    grid.append(el)
    const end=m?{left:m.x/9*100+'%'}:{translate:'0 -32px',opacity:0}
    el.animate([{},end],m?190:580).finished.then(()=>el.remove())
  }
  function render() {
    const b=battle
    const set=(id,text)=>{const el=$(id); if(el.textContent!==text) el.textContent=text}
    set('#story-wave','第 '+b.wave+' / '+b.total+' 波')
    set('#story-hearts','♥'.repeat(b.hearts)+'♡'.repeat(3-b.hearts))
    set('#story-sun','☀ '+b.sun)
    set('#story-info',phase==='ready'?'数字 1–7 选卡':streak+' 连击 · '+rate()+'% '+b.buff)
    const boss=b.bugs.find(m=>m.id===5)
    if (boss && boss.hp>0) set('#story-note','甲虫王 '+boss.hp+' / '+boss.max+(boss.charge?'　快拼完目标，打断冲撞！':''))
    else if (b.time>=messageUntil) set('#story-note','打字收阳光并攻击最前方的小虫 · 5 连击多得 15 阳光')
    const live=new Set([...b.plants.values(),...b.bugs])
    for (const [unit,el] of views) if (!live.has(unit)) {
      el.remove()
      views.delete(unit)
    }
    tiles.forEach((tile,i)=>{
      if (i%9===8) tile.classList.toggle('incoming',b.rows.includes(Math.floor(i/9)))
    })
    function draw(u,tile) {
      let el=views.get(u)
      if (!el) {
        el=document.createElement('span')
        el.className=tile?'story-unit':'story-unit pest'
        el.title=tile?seeds[u.id][0]:pests[u.id]
        el.innerHTML=sprite(u.id+(tile?0:6))+'<i></i>'
        if (!tile) el.style.top=u.row*20+'%'
        ;(tile||$('.story-grid')).append(el)
        views.set(u,el)
      }
      if (!tile) el.style.left=(u.x-.5)/9*100+'%'
      el.lastChild.style.width=70*Math.max(0,u.hp/u.max)+'%'
    }
    b.plants.forEach((p,i)=>draw(p,tiles[i]))
    b.bugs.forEach(m=>draw(m))
  }
  return {open,leave,key,pause,toggle:()=>phase==='paused'?resume():pause(),
    active:()=>!!back,theme:()=>phase==='paused'?'paused':'orchard'}
})()
