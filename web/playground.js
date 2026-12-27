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

  function create(root) {
    const menu=document.getElementById('playPause')
    let session, screen='', frozen=[]
    function syncScreen() {
      const button=root.querySelector('#playFull')
      if(!button) return
      button.setAttribute('aria-pressed',String(!!screen))
      button.textContent=screen==='focus'?'退出专注':screen?'退出全屏':'全屏'
      root.classList.toggle('playFocus',!!screen)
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
    function pause() {
      if(!session?.active || menu.open) return
      session.freeze(true)
      frozen=root.getAnimations({subtree:true}).filter(a=>a.playState==='running')
      frozen.forEach(a=>a.pause())
      menu.showModal()
    }
    document.addEventListener('visibilitychange',()=>{
      if(document.hidden && !document.querySelector('dialog[open]')) pause()
    })
    function resume() {
      menu.close()
      frozen.forEach(a=>a.play())
      frozen=[]
      session.freeze(false)
    }
    function key(e) {
      if(!session) return false
      if(menu.open) return true
      if(e.key!=='Escape' || e.isComposing) return false
      e.preventDefault()
      if(screen) restore()
      else pause()
      return true
    }
    function mount(options) {
      session=options
      const bar=root.querySelector('.campusBar')
      bar.insertAdjacentHTML('beforeend',`<div id="playTools">
        <button id="playSound"></button>
        ${session.active?'<button id="playHold" title="暂停游戏">暂停</button>':''}
        <button id="playFull"></button></div>`)
      const sound=root.querySelector('#playSound')
      const syncSound=()=>{
        sound.innerHTML=icon(state.mute?'mute':'speaker')
        sound.setAttribute('aria-label',state.mute?'打开声音':'静音')
      }
      sound.onclick=()=>{document.getElementById('sound').click();syncSound()}
      syncSound()
      if(session.active) root.querySelector('#playHold').onclick=pause
      root.querySelector('#playFull').onclick=toggle
      syncScreen()
      menu.oncancel=e=>{e.preventDefault();resume()}
      menu.querySelector('#playResume').onclick=resume
      menu.querySelector('#playRestart').onclick=session.restart
      menu.querySelector('#playLeave').onclick=session.exit
    }
    function leave(keepScreen) {
      if(!session) return
      if(menu.open) menu.close()
      frozen=[]
      session=null
      if(!keepScreen) restore()
      root.querySelector('#playTools')?.remove()
    }
    return {mount,leave,key}
  }
  return {create,clock}
})()
