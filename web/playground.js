'use strict'
const Playground = (() => {
  // Both the answer delay and the runner's last stride belong to game time.
  function clock() {
    let id, due, remaining, callback
    function clear() {
      clearTimeout(id)
      callback=null
    }
    function start(fn,delay) {
      clear()
      callback=fn
      due=performance.now()+delay
      id=setTimeout(()=>{callback=null;fn()},delay)
    }
    function freeze(paused) {
      if(!callback) return
      if(paused) {
        clearTimeout(id)
        remaining=Math.max(0,due-performance.now())
      } else start(callback,remaining)
    }
    return {start,freeze,clear}
  }

  const names=['简单','普通','挑战']
  const rules={
    5:['邀请 3 位同学','邀请 5 位同学','邀请 8 位同学，先试着默写'],
    6:['只打每个字的拼音首字母','打出完整姓名拼音','默写姓名，需要时可看提示'],
    16:['每个摊位 3 题','每个摊位 4 题','每个摊位 6 题，试试 90 秒内完成']
  }
  function round(log,mode,choice) {
    const saved=log.playLevels?.[mode]
    const level=Number.isInteger(saved) && names[saved]?saved:(mode===5?0:1)
    const timed=mode===16 && level===2
    // Rewards are already granted by SchoolLife and Campus. Only report the change.
    const startCoins=log.coins, startDrops=log.drops
    let started=null,elapsed=0,attempts=0,correct=0,combo=0,peak=0,summary=''
    const time=()=>elapsed+(started===null?0:performance.now()-started)
    function freeze(paused) {
      if(paused) {
        elapsed=time()
        started=null
      } else if(started===null && !summary) started=performance.now()
    }
    function press(hit) {
      attempts++
      if(hit) correct++
      combo=hit?combo+1:0
      peak=Math.max(peak,combo)
    }
    function finish(count) {
      if(summary) return
      freeze(true)
      const id=[mode,level,choice??0,count].join('-')
      const records=log.playBest
      const old=Number.isSafeInteger(records?.[id])?records[id]:0
      log.playBest={...records,[id]:Math.max(old,peak)}
      const percent=Math.round(100*correct/Math.max(1,attempts))
      const pace=Math.round(correct*60000/Math.max(1000,elapsed))
      const award=peak>old?'新纪录！':'最佳连击 '+old
      summary=`<div class="playStats">
        <div><b>${percent}%</b>准确率</div><div><b>${pace}</b>正确键/分</div>
        <div><b>${peak}</b>最高连击</div><div><b>${Math.ceil(elapsed/1000)} 秒</b>用时</div>
        <small>${names[level]} · ${award}　校园币 +${log.coins-startCoins}　水滴 +${log.drops-startDrops}${timed && elapsed<=90000?'　限时达成！':''}</small>
      </div>`
    }
    return {level,timed,freeze,press,finish,
      breakCombo(){combo=0},
      get combo(){return combo},
      get summary(){return summary},
      get remaining(){return Math.max(0,90-Math.floor(time()/1000))},
      choose(index){log.playLevels={...log.playLevels,[mode]:index}}
    }
  }

  function fullscreen(root,selector) {
    let screen=''
    function syncScreen() {
      const button=root.querySelector(selector)
      root.classList.toggle('playFocus',!!screen)
      if(!button) return
      button.setAttribute('aria-pressed',String(!!screen))
      button.textContent=screen==='focus'?'退出专注':screen?'退出全屏':'全屏'
      button.toggleAttribute('data-focus',screen==='focus')
    }
    document.addEventListener('fullscreenchange',()=>{
      if(screen==='browser' && !document.fullscreenElement) {
        screen=''
        syncScreen()
      }
    })
    function restore() {
      const previous=screen
      screen=''
      syncScreen()
      if(previous==='desktop') window.runtime.WindowUnfullscreen()
      if(previous==='browser' && document.fullscreenElement) document.exitFullscreen().catch(()=>{})
    }
    async function toggle() {
      if(screen) return restore()
      if(window.runtime?.WindowFullscreen && window.runtime.WindowUnfullscreen) {
        window.runtime.WindowFullscreen()
        screen='desktop'
      } else {
        screen='browser'
        try {
          await document.documentElement.requestFullscreen()
          if(!screen && document.fullscreenElement) await document.exitFullscreen()
        } catch {
          // Embedded browsers may deny exclusive fullscreen. Keep the compact HUD.
          if(screen) screen='focus'
        }
      }
      syncScreen()
    }
    function bind() {
      root.querySelector(selector).onclick=toggle
      syncScreen()
    }
    return {bind,restore,active:()=>!!screen}
  }
  function create(root) {
    const menu=document.getElementById('playPause')
    const levels=document.getElementById('playLevels')
    const screen=fullscreen(root,'#playFull')
    let session, frozen=[], ticker
    function pause(dialog=menu) {
      if(!session || menu.open || levels.open || (!session.active && dialog===menu)) return
      session.freeze(true)
      frozen=root.getAnimations({subtree:true}).filter(a=>a.playState==='running')
      frozen.forEach(a=>a.pause())
      dialog.showModal()
    }
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden && !document.querySelector('dialog[open]')) pause()
    })
    function resume() {
      if(menu.open) menu.close()
      if(levels.open) levels.close()
      frozen.forEach(a=>a.play())
      frozen=[]
      session.freeze(false)
    }
    function key(e) {
      if(!session) return false
      if(menu.open || levels.open) return true
      if(e.key!=='Escape' || e.isComposing) return false
      e.preventDefault()
      if(screen.active()) screen.restore()
      else pause()
      return true
    }
    function update() {
      const badge=root.querySelector('#playCombo')
      if(!badge) return
      const {combo,timed,remaining}=session.score
      badge.textContent='连击 '+combo+(timed?(remaining?' · '+remaining+' 秒':' · 继续加油'):'')
      badge.classList.toggle('streak',combo>=5)
    }
    function mount(options) {
      clearInterval(ticker)
      session=options
      const {score,mode,active}=session
      if(active) score.freeze(false)
      const bar=root.querySelector('.campusBar')
      bar.insertAdjacentHTML('beforeend',`<div id="playTools">
        ${active?'<output id="playCombo" aria-live="off"></output>':''}
        <button id="playLevel" aria-label="选择难度">${names[score.level]} ▾</button>
        <button id="playSound"></button>
        ${session.active?'<button id="playHold" title="暂停游戏">暂停</button>':''}
        <button id="playFull"></button></div>`)
      if(active) {
        update()
        if(score.timed) ticker=setInterval(update,500)
      }
      root.querySelector('#playLevel').onclick=()=>{
        levels.innerHTML='<h2>选择难度</h2>'+rules[mode].map((tip,i)=>
          `<button data-level="${i}" aria-pressed="${score.level===i}"><b>${names[i]}</b>${tip}</button>`
        ).join('')+'<p>'+(active?'更换难度将重新开始，已得奖励保留。':'选择难度开始新一轮。')+'</p><button id="levelBack">返回</button>'
        levels.querySelectorAll('[data-level]').forEach((b,i)=>b.onclick=()=>{
          if(active && i===score.level) return resume()
          score.choose(i)
          session.restart()
        })
        levels.querySelector('#levelBack').onclick=resume
        pause(levels)
      }
      const sound=root.querySelector('#playSound')
      const syncSound=()=>{
        sound.innerHTML=icon(state.mute?'mute':'speaker')
        sound.setAttribute('aria-label',state.mute?'打开声音':'静音')
      }
      sound.onclick=()=>{document.getElementById('sound').click();syncSound()}
      syncSound()
      if(session.active) root.querySelector('#playHold').onclick=()=>pause()
      screen.bind()
      levels.oncancel=menu.oncancel=e=>{e.preventDefault();resume()}
      menu.querySelector('#playResume').onclick=resume
      menu.querySelector('#playRestart').onclick=session.restart
      menu.querySelector('#playLeave').onclick=session.exit
    }
    function leave(keepScreen) {
      if(!session) return
      clearInterval(ticker)
      if(levels.open) levels.close()
      if(menu.open) menu.close()
      frozen=[]
      session=null
      if(!keepScreen) screen.restore()
      root.querySelector('#playTools')?.remove()
    }
    return {mount,leave,key,update}
  }
  return {create,clock,round,fullscreen}
})()
