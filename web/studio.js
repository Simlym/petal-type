// Mini sequencer. Each note stores its pitch and elapsed ms since the preceding attack.
window.Studio = (() => {
  'use strict'
  const letters = 'ASDFJKL;'
  const syllables = ['Do', 'Re', 'Mi', 'Fa', 'Sol', 'La', 'Si', 'Do']
  const instruments = {bell:'八音盒', piano:'钢琴', harp:'竖琴', flute:'长笛'}
  const limit = 32
  let root, work, keys, slots, timer, glow, erasePending, lastPress
  let cursor = -1
  const current = () => work.sheets[work.index]
  const local = id => root.querySelector('#studio-' + id)
  const svg = name => '<svg aria-hidden="true"><use href="#' + name + '"/></svg>'

  function load() {
    const saved = state.composition
    const read = key => [0,1,2].map(i => {
      const notes = saved?.[key]?.[i]
      return Array.isArray(notes) ? notes.slice(0,limit).filter(n =>
        Array.isArray(n) && Number.isInteger(n[0]) && n[0]>=0 && n[0]<8 &&
        Number.isFinite(n[1]) && n[1]>=0 && n[1]<=2000) : []
    })
    return {sheets:read('sheets'), backup:read('backup'),
      index:[0,1,2].includes(saved?.index) ? saved.index : 0}
  }

  function mount() {
    stop()
    root = document.querySelector('#studio')
    state.composition = work = load()
    if (!Object.hasOwn(instruments, state.instrument)) state.instrument = 'bell'
    audio.instrument(state.instrument)
    root.innerHTML = `
      <div class="line studio-head">
        <button class="pick" id="studio-back"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M20 12H4m7-7-7 7 7 7"/></svg>返回</button>
        <h2>小小作曲家</h2>
        <div class="studio-voices" role="group" aria-label="选择乐器">
          ${Object.entries(instruments).map(([key,label]) => '<button data-voice="'+key+'">'+label+'</button>').join('')}
        </div>
      </div>
      <div class="studio-paper">
        <div class="studio-tools">
          <div class="studio-sheets" role="group" aria-label="我的乐谱">
            ${[0,1,2].map(i => '<button data-sheet="'+i+'">乐谱 '+(i+1)+'</button>').join('')}
          </div>
          <span id="studio-total" role="status"></span>
          <button id="studio-undo">${svg('restart')}撤销</button>
          <button id="studio-clear">清空</button>
          <button id="studio-play" class="primary"></button>
        </div>
        <div class="studio-roll" aria-label="记录的音符">${'<span></span>'.repeat(limit)}</div>
      </div>
      <div class="studio-rack" role="group" aria-label="彩虹琴键">
        ${[...letters].map((char,i) => `<button class="studio-key" data-tone="${i}" aria-label="${char} ${syllables[i]}${i===7?' 高音':''}" style="--pitch:${i}">
          <b>${char}</b><small>${syllables[i]}</small>
          <svg class="studio-star" viewBox="0 0 14 16" aria-hidden="true"><path d="M6 0H8V4H10V6H14V9H10V11H8V15H6V11H4V9H0V6H4V4H6Z"/></svg>
        </button>`).join('')}
      </div>`
    slots = root.querySelectorAll('.studio-roll span')
    keys = root.querySelectorAll('.studio-key')
    local('back').onclick = () => showPage('song')
    local('play').onclick = togglePlay
    local('clear').onclick = clear
    local('undo').onclick = undo
    for (const el of root.querySelectorAll('[data-sheet]')) {
      el.onclick = () => {
        const next = Number(el.dataset.sheet)
        if (next === work.index) return
        stop()
        work.index = next
        save()
        refresh()
        welcome()
      }
    }
    for (const el of root.querySelectorAll('[data-voice]')) {
      el.onclick = () => {
        state.instrument = el.dataset.voice
        audio.instrument(state.instrument)
        voices()
        save()
        if (cursor < 0) audio.note(4)
      }
    }
    keys.forEach((el,i) => { el.onclick = () => key(letters[i]) })
    voices()
    refresh()
    welcome()
  }

  function welcome() {
    signal('用键盘或点琴键编一段旋律，我会帮你记下来！')
  }

  function voices() {
    for (const el of root.querySelectorAll('[data-voice]')) {
      el.setAttribute('aria-pressed',String(el.dataset.voice === state.instrument))
    }
  }

  function refresh() {
    const notes = current()
    for (const el of root.querySelectorAll('[data-sheet]')) {
      el.setAttribute('aria-pressed',String(Number(el.dataset.sheet) === work.index))
    }
    local('total').textContent = notes.length + ' / ' + limit
    const canRestore = !notes.length && work.backup[work.index].length
    local('undo').disabled = !notes.length && !canRestore
    local('undo').innerHTML = svg('restart') + (canRestore ? '恢复' : '撤销')
    local('clear').disabled = !notes.length
    local('clear').textContent = erasePending ? '确认清空' : '清空'
    const play = local('play')
    play.disabled = !notes.length
    play.innerHTML = cursor>=0 ? svg('stop')+'停止' : svg('play')+'回放'
    slots.forEach((el,i) => {
      const pitch = notes[i]?.[0]
      el.textContent = letters[pitch] || ''
      el.dataset.tone = String(pitch ?? '')
      el.className = cursor === i ? 'sounding' : cursor<0 && i === notes.length ? 'waiting' : ''
    })
  }

  function sound(pitch) {
    audio.note(pitch)
    hop()
    clearTimeout(glow)
    keys.forEach((el,i) => el.classList.toggle('ring',i === pitch))
    glow = setTimeout(() => keys[pitch].classList.remove('ring'), 190)
  }

  function key(char) {
    if (char === 'Escape') return stop()
    const pitch = letters.indexOf(char.toUpperCase())
    if (pitch < 0 || char.length !== 1) return
    if (cursor >= 0 || erasePending) stop()
    sound(pitch)
    const notes = current()
    if (notes.length === limit) {
      signal('乐谱满啦！换一张乐谱就能继续记录。')
      return
    }
    const now = performance.now()
    const gap = lastPress == null ? 420 : Math.min(2000, Math.round(now-lastPress))
    notes.push([pitch,notes.length ? gap : 0])
    lastPress = now
    refresh()
    save()
    signal(notes.length === limit ? '一首完整的小曲诞生啦，点回放听听看！' :
      state.mute ? '正在静音记录，点喇叭就能听到琴声。' : '点回放听听看，还可以换一种乐器哦！')
  }

  function undo() {
    stop()
    if (current().length) current().pop()
    else work.sheets[work.index] = work.backup[work.index].splice(0)
    save()
    refresh()
    welcome()
  }

  function clear() {
    if (!erasePending) {
      stop()
      signal('要清空这张乐谱吗？再点一次确认。')
      erasePending = setTimeout(() => { stop(); welcome() }, 4500)
    } else {
      stop()
      work.backup[work.index] = current().splice(0)
      save()
      signal('乐谱清空啦，想找回来就点「恢复」。')
    }
    refresh()
  }

  function stop() {
    if (cursor >= 0 || erasePending) welcome()
    clearTimeout(timer)
    clearTimeout(erasePending)
    clearTimeout(glow)
    lastPress = erasePending = null
    cursor = -1
    if (!root) return
    keys.forEach(el => el.classList.remove('ring'))
    refresh()
  }

  function togglePlay() {
    if (cursor >= 0) { stop(); welcome(); return }
    stop()
    const notes = current()
    if (!notes.length) return
    signal(state.mute ? '正在静音回放，点喇叭就能听到琴声。' : '听听你写的旋律，跟着拍手吧！')
    let next = performance.now()
    function tick() {
      if (++cursor === notes.length) {
        stop()
        signal('这是你自己写的音乐！再给它换种音色吧。')
        return
      }
      sound(notes[cursor][0])
      refresh()
      next += notes[cursor+1]?.[1] ?? 650
      timer = setTimeout(tick,Math.max(0,next-performance.now()))
    }
    tick()
  }
  return { mount, key, stop }
})()
