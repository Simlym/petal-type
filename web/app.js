'use strict'
const $ = selector => document.querySelector(selector)
const icon = id => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'
const audio = window.PetalAudio
const dialog = $('dialog')
const book = {learn: lessons, song: songs}
// Older clients discard unfamiliar games and music. Import once, leaving
// those profiles intact so switching versions cannot overwrite new records.
const storageKey = 'petalType.v4'
const defaults = {music: false, effects: true, mute: false, animate: true, step: 570,
  learn: 0, song: 0, runs: {}, awards: {}, page: 'learn',
  correct: 0, attempts: 0, weak: {}, waterings: 0, instrument: 'bell',
  difficulty: 0, records: {}, theme:'auto', loopMode:'single', musicVolume:100, effectsVolume:80}
function validState(saved) {
  return saved && Number.isInteger(saved.learn) && Number.isInteger(saved.song) &&
      lessons[saved.learn] && songs[saved.song] && saved.runs && saved.awards &&
      [saved.correct, saved.attempts, saved.waterings].every(n => Number.isSafeInteger(n) && n >= 0) &&
      [390,570,780].includes(saved.step) && saved.weak && typeof saved.weak === 'object'
}
let state = defaults, unreadable = false
try {
  const raw = Profiles.store.getItem(storageKey) ??
    Profiles.store.getItem('petalType.v3') ?? Profiles.store.getItem('petalType.v2')
  const saved = JSON.parse(raw)
  if (validState(saved)) {
    state = {...defaults, ...saved}
  } else if (raw !== null) throw Error()
} catch { unreadable = true; $('#saveError').hidden = false }
const instruments = {bell: '八音盒', piano: '钢琴', harp: '竖琴', flute: '长笛'}
const themes = {off:'关闭', auto:'跟随场景', meadow:'花园午后', sky:'晚安星星', pond:'荷叶舞曲', road:'晨光小路', rally:'海风冲刺', orchard:'花园巡逻', campus:'早安校园'}
const playlist = Object.keys(themes).filter(name => name !== 'off' && name !== 'auto')
if (!Object.hasOwn(themes, state.theme) || state.theme === 'off') state.theme = 'auto'
if (!['single','list','shuffle'].includes(state.loopMode)) state.loopMode = 'single'
if (!Number.isInteger(state.musicVolume) || state.musicVolume < 0 || state.musicVolume > 100) state.musicVolume = 100
if (!Number.isInteger(state.effectsVolume) || state.effectsVolume < 0 || state.effectsVolume > 100) state.effectsVolume = 80
if (!Object.hasOwn(instruments, state.instrument)) state.instrument = 'bell'
if (![0,1,2].includes(state.difficulty)) state.difficulty = 0
state.records = Object.fromEntries(Object.entries(state.records || {}).filter(([id,n]) =>
  /^(sky|pond|road|rally|orchard)[0-2]$/.test(id) && Number.isSafeInteger(n) && n > 0))
state.gameRecords = GameRecords.load(state.gameRecords)
state.paces = Object.fromEntries(Object.entries(state.paces || {}).filter(([id,n]) =>
  /^(rally|orchard)[0-2]$/.test(id) && Number.isInteger(n) && n % 6 === 0 && n >= 30*(1 + Number(id.at(-1))) && n <= 180))
audio.instrument(state.instrument)
function save() {
  if (unreadable) return
  try { Profiles.store.setItem(storageKey, JSON.stringify(state)) }
  catch { $('#saveError').hidden = false }
}

let page, id, task, run, demoIndex = -1, demoTimer, consecutive = 0, memory = false
const musical = () => page === 'song'
const watering = () => page === 'water'
const letters = $('#letters')
const board = $('#board')
const keycaps = new Map()
const space = '空格'
const signal = label => {
  $('#speech').textContent = label
}
for (const row of ['1234567890', 'QWERTYUIOP', 'ASDFGHJKL;', 'ZXCVBNM,./', ' ']) {
  const line = document.createElement('div')
  board.append(line)
  for (const char of row) {
    const cap = document.createElement('kbd')
    cap.textContent = char === ' ' ? space : char
    if (char === 'F' || char === 'J') cap.className = 'home'
    keycaps.set(char, cap)
    line.append(cap)
  }
}

// The classroom replaces its contents when entering or leaving a house.
let cottageTrack, lastCottage=null, cottageFailed=false
const cottageEnabled=()=>state.cottageMusic ?? (state.music && state.theme==='auto')
function inCottage() {
  return page==='classroom' && !!$('#classroom > .cottage')
}
new MutationObserver(()=>{
  const current=$('#classroom > .cottage')
  if(current!==lastCottage) {
    lastCottage=current
    audioSettings()
  }
}).observe($('#classroom'),{childList:true})
$('#classroom').addEventListener('click',e=>{
  if(!e.target.closest('#cottageMusic')) return
  state.cottageMusic=cottageFailed || !cottageEnabled()
  cottageFailed=false
  save()
  audioSettings()
})
function applyMusicVolume() {
  const level = state.musicVolume / 100
  audio.volume(level)
  if (cottageTrack) cottageTrack.volume = level
}
function audioSettings() {
  const scene = page === 'arcade' ? Arcade.theme() : page === 'classroom' ? 'campus' : 'meadow'
  const house=inCottage(), enabled=cottageEnabled()
  const paused=state.mute || document.hidden || !document.hasFocus()
  const toggleMusic=$('#cottageMusic')
  if(toggleMusic) {
    toggleMusic.setAttribute('aria-pressed',String(enabled))
    toggleMusic.textContent='♫ 小屋音乐 · '+(enabled?(state.mute?'已静音':'开'):'关')
  }
  const playCottage = house && enabled && !paused
  if (playCottage && !cottageTrack) {
    cottageTrack=new Audio('cottage.mp3')
    cottageTrack.loop=true
  }
  applyMusicVolume()
  audio.effectsVolume(state.effectsVolume / 100)
  if(playCottage) {
    cottageFailed=false
    if(cottageTrack.paused) cottageTrack.play().catch(error=>{
      if(error.name!=='AbortError' && inCottage() && $('#cottageMusic')) {
        cottageFailed=true
        $('#cottageMusic').textContent='♫ 点击重试'
      }
    })
  } else cottageTrack?.pause()
  const fixedTheme=state.theme!=='auto' && state.cottageMusic==null
  audio.settings((!house || fixedTheme) && state.music && !['song','library','studio'].includes(page) && scene !== 'paused',
    state.effects, state.theme === 'auto' ? (scene === 'paused' ? 'meadow' : scene) : state.theme,
    state.loopMode, playlist)
  audio.pause(paused)
  const toggle = $('#sound')
  toggle.innerHTML = icon(state.mute ? 'mute' : 'speaker')
  toggle.title = state.mute ? '打开声音' : '全部静音'
  toggle.setAttribute('aria-label', toggle.title)
}
// Reserve half a round for tricky keys and interleave keys the child
// already met. A successful press gradually retires a tricky key.
function waterSequence() {
  const candidates = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789;,./ '].filter(k=>fingerFor(k)>=0 && Learning.keyScore(k))
  const learned = lessons.filter((_, i) => state.awards['learn'+i]).map(l => l.keys).join('')
  const pool = [...new Set('FJ' + learned + candidates.join(''))]
  const focus = pool.filter(k => Learning.keyScore(k)).sort((a,b) => Learning.keyScore(b) - Learning.keyScore(a))
  const pick = () => pool[Math.floor(Math.random() * pool.length)]
  let keys = ''
  for (let i = 0; i < 4; i++) keys += (focus.length ? focus[i % focus.length] : pick()) + pick()
  return keys
}
function showPage(name, index) {
  stopDemo()
  if (page === 'classroom') Classroom.leave()
  if (page === 'arcade') Arcade.leave()
  if (page === 'studio') Studio.stop()
  if (dialog.open) dialog.close()
  page = name === 'song' && index == null ? 'library' : name
  memory = false
  const exercise = ['learn','water','song'].includes(page)
  const nav = {water:'garden', library:'song', studio:'song'}[page] || page
  for (const panel of document.querySelectorAll('main > section')) {
    panel.hidden = panel.id !== (exercise ? 'exercise' : page)
  }
  for (const tab of document.querySelectorAll('nav button')) {
    tab.setAttribute('aria-pressed', String(tab.dataset.page === nav))
  }
  document.body.dataset.page = page
  $('#today').hidden=!['learn','vocab','garden','water'].includes(page)
  document.body.classList.toggle('still', !state.animate)
  Huahua.reset()
  audioSettings()
  if (page === 'garden') return drawGarden(index === 'song' ? 'song' : 'learn')
  state.page = page
  if (!exercise) {
    save()
    if (page === 'library') return library()
    if (page === 'classroom') return Classroom.mount()
    if (page === 'vocab') return Vocab.mount()
    if (page === 'studio') return Studio.mount()
    if (page === 'arcade') return Arcade.mount()
  }
  index ??= state[page]
  id = watering() ? 'water' : page + index
  run = state.runs[id]
  if (watering()) {
    const keys = /^[A-Z0-9;,./ ]{8}$/.test(run?.keys) ? run.keys : waterSequence()
    task = {title:'浇水练习',keys,hint:'帮花园浇浇水，和学过的按键再见个面吧！'}
  } else {
    state[page] = index
    task = book[page][index]
  }
  if (!run || !Number.isInteger(run.pos) || run.pos < 0 || run.pos >= task.keys.length || !Array.isArray(run.review)) {
    run = state.runs[id] = {pos: 0, review: []}
  }
  if (watering()) run.keys = task.keys
  Learning.cue()
  save()
  $('#pick').innerHTML = watering() ? icon('leaf') + '回花园' : musical() ?
    icon('music') + '选曲' + icon('down') : icon('flag') + '第 ' + (index + 1) + ' 关' + icon('down')
  $('#pick').title = watering() ? '回花园' : musical() ? '选择乐曲' : '选择关卡'
  $('#exercise h1').textContent = task.title
  $('#demo').hidden = !musical()
  board.firstChild.hidden = !/[0-9]/.test(task.keys)
  board.lastChild.hidden = !task.keys.includes(' ')
  $('#exercise').classList.toggle('with-space', !board.lastChild.hidden)
  signal(task.hint)
  paint()
}

function hand(index) {
  const thumb = index === 8
  const left = index < 4 || thumb
  const finger = left ? index : 7 - index
  // A view of the back of the hand, with the thumb on the inside.
  return '<svg class="hand" aria-hidden="true" viewBox="0 0 42 42"><g transform="' +
    (left ? '' : 'translate(42 0) scale(-1 1)') + '">' +
    [14, 7, 3, 6].map((top, i) => '<rect x="' + (2 + i*7) + '" y="' + top +
      '" width="7" height="' + (27-top) + '" rx="3.5" ' + (i === finger ? 'class="pink"' : '') + '/>').join('') +
    '<path d="M2 22v4q0 6 7 10v3h16v-3q4-2 7-7l7-10c2-4-2-7-5-4l-4 5v-2"/>' +
    (thumb ? '<path class="pink" d="M30 20l4-5c3-3 7 0 5 4l-6 9"/>' : '') +
    '</g></svg>'
}

function paint(miss = false) {
  const playing = demoIndex >= 0
  const pos = playing ? demoIndex : run.pos
  const start = Math.floor(pos / 8) * 8
  const target = task.keys[pos]
  const hide = memory && !miss && !playing
  const end = task.keys.length
  $('#total').innerHTML = '<b>' + run.pos + '</b> / ' + end
  $('.track div').style.width = (100 * run.pos / end) + '%'
  $('#demo').innerHTML = playing ? icon('stop') + '停止' : icon('play') + '听示范'
  letters.innerHTML = [...task.keys.slice(start, start+8)].map((char, i) => {
    const n = start + i
    const cls = n < pos ? 'done' : n === pos ? 'current' : ''
    let face = char === ' ' ? '<small>空格</small>' : char
    if (musical()) {
      if (n < pos) face = '<img src="icon.svg" alt="已弹">'
      else if (hide || (memory && !playing && n > pos)) face = '♪'
      face = '<span style="--pitch:' + task.pitches[n] + '">' + face + '</span>'
    }
    return '<div class="tile ' + cls + '">' + face + '</div>'
  }).join('')
  const reduced = page==='learn' && !state.fullHints && !miss && !run.retry && !run.peek &&
    (state.learn>=80 || (state.learn>=40 && pos%4!==0 && (run.errors||0)*4<=pos))
  keycaps.forEach((el, char) => {
    el.classList.toggle('lit', !hide && !reduced && char === target)
    el.classList.toggle('tuned', musical() && task.range.includes(char))
  })
  const index = fingerFor(target)
  const hint = (index === 8 ? '' : index < 4 ? '左手' : '右手') + fingers[index]
  const prompt = $('#guide')
  if (playing) prompt.innerHTML = icon('music') + '仔细听，跟着音符找一找键位'
  else if (hide) prompt.innerHTML = '记得下一个音吗？试一试吧！'
  else prompt.innerHTML = hand(index) + '<span>用 <strong>' + hint + '</strong> 按下 <strong>' +
    (target === ' ' ? space : target) + '</strong> 键</span>'
  if (page==='learn') {
    if (reduced) {
      prompt.innerHTML = '<span>试试自己找键位</span><button id="peek">提示这一次</button>'
      $('#peek').onclick=()=>{run.peek=true; paint()}
    }
    const toggle=document.createElement('button')
    toggle.id='hintMode'
    toggle.textContent=state.fullHints?'始终提示':'自动提示'
    toggle.onclick=()=>{state.fullHints=!state.fullHints;save();paint()}
    prompt.append(toggle)
  }
  if (musical() && !playing) {
    const selector = document.createElement('select')
    selector.id = 'instrument'
    selector.setAttribute('aria-label', '演奏音色')
    selector.innerHTML = Object.entries(instruments).map(([name,label]) =>
      '<option value="' + name + '">' + label + '</option>').join('')
    selector.value = state.instrument
    selector.onchange = () => {
      state.instrument = selector.value
      audio.instrument(state.instrument)
      audio.note(task.pitches[run.pos])
      selector.blur()
      save()
    }
    prompt.append(selector)
    const btn = document.createElement('button')
    btn.id = 'memory'
    btn.textContent = memory ? '显示提示' : '挑战记忆'
    btn.onclick = () => {
      memory = !memory
      paint()
      signal(memory ? '记住旋律，试着把音符弹出来吧！' : task.hint)
    }
    prompt.append(btn)
  }
}

function hop() {
  if (!state.animate) return
  $('.pet').getAnimations().forEach(a => a.cancel())
  $('.pet').animate([{transform:'translateY(0)'},{transform:'translateY(-10px) rotate(-4deg)'},{transform:'translateY(0)'}], {duration:290})
}
function press(char) {
  const target = task.keys[run.pos]
  const elapsed=Learning.press({module:page,course:id,target,actual:char,pos:run.pos,attempt:run,hinted:!!run.peek})
  if (page==='learn') {
    run.ms=(run.ms||0)+(elapsed||0)
    run.streak=char===target?(run.streak||0)+1:0
    run.longest=Math.max(run.longest||0,run.streak)
    if (char!==target) run.errors=(run.errors||0)+1
    delete run.peek
  }
  // Maintain the v4 field for older clients. Only Learning schedules reviews.
  const weight=Learning.keyWeight(target)
  if (weight!==undefined && (weight || state.weak[target])) state.weak[target]=weight
  state.attempts++
  if (char !== target) {
    if (!run.review.includes(target)) run.review.push(target)
    save()
    paint(true)
    signal('没关系，看看亮起来的键，再试一次！')
    return
  }
  state.correct++
  if (musical()) audio.note(task.pitches[run.pos])
  else audio.hit(run.pos)
  hop()
  run.pos++
  if (run.pos === task.keys.length) return finish()
  if (state.animate) {
    const rect = $('.current').getBoundingClientRect()
    const spark = document.createElement('span')
    spark.className = 'spark'
    spark.textContent = musical() ? '♫' : '✦'
    spark.style.left = (rect.right - 15) + 'px'
    spark.style.top = (rect.top - 10) + 'px'
    document.body.append(spark)
    setTimeout(() => spark.remove(), 500)
  }
  paint()
  signal(run.pos === task.keys.length / 2 ? '已经一半啦，手指放松，慢慢来。' :
    run.pos === task.keys.length - 1 ? '还差最后一下，花儿就开啦！' :
    memory ? '听听看，下一个音在哪里？' : task.hint)
  save()
}

function stopDemo() {
  clearTimeout(demoTimer)
  audio.stopDemo()
  if (demoIndex < 0) return
  demoIndex = -1
  Learning.cue()
  paint()
  signal(memory ? '轮到你啦！想不起来就按「显示提示」。' : task.hint)
}
$('#demo').onclick = () => {
  if (demoIndex >= 0) return stopDemo()
  const start = run.pos
  signal(state.mute ? '静音示范中，点右上角的喇叭可以打开声音。' : '我来弹一遍，先听听看！')
  audio.demo(task.pitches.slice(start), state.step, task.beats.slice(start))
  demoIndex = start
  let nextBeat = performance.now()
  function tick() {
    paint()
    hop()
    nextBeat += task.beats[demoIndex] * state.step
    demoTimer = setTimeout(() => {
      if (++demoIndex >= task.keys.length) stopDemo()
      else tick()
    }, Math.max(0, nextBeat - performance.now()))
  }
  tick()
}

function popup(html) {
  Learning.pause()
  stopDemo()
  if (page === 'studio') Studio.stop()
  if (page === 'arcade') Arcade.pause()
  $('article').innerHTML = html
  dialog.showModal()
}
function finish() {
  const fresh = !state.awards[id]
  if (watering()) state.waterings++
  else state.awards[id] = true
  delete state.runs[id]
  const current = state[page]
  const next = watering() ? 0 : current + 1
  const more = !watering() && next < book[page].length
  let result=''
  if (page==='learn') {
    const accuracy=Math.round(100*run.pos/(run.pos+(run.errors||0)))
    const speed=run.ms>=1000?' · 每分钟 '+Math.round(run.pos*60000/run.ms)+' 键':''
    const best=state.lessonBest??={}
    best[id]=Math.max(best[id]||0,accuracy)
    result='<p>准确率 '+accuracy+'%'+speed+' · 最长连对 '+run.longest+' 键</p>'
  }
  if (more) state[page] = next
  save()
  consecutive++
  audio.win()
  const review = run.review.filter(c => typeof c === 'string' && c.length === 1 && task.keys.includes(c)).slice(0,3)
  const note = review.length ? '你找到了 ' + review.map(c => c === ' ' ? space : c).join('、') + '，坚持试一试就能做到！' : '每一下都按对了，真棒！'
  const rest = consecutive % 3 === 0 ? '<p>已经完成 3 轮啦，伸伸手，看看远处吧。</p>' : ''
  const heading = watering() ? '已经浇水 ' + state.waterings + ' 次啦！' : fresh ? '种出了' + task.prize + '！' : '又完成了一轮！'
  popup('<div class="reward">' + plant(page, watering() ? state.waterings % lessons.length : current, true) + '</div><h2>' +
    heading + '</h2>' + result + '<p>' + note + '</p>' + rest +
    '<div class="choices"><button id="again">再玩一次</button><button id="visit">去花园</button>' +
    (result && review.length ? '<button id="retryKeys">练错键</button>' : '') +
    (more ? '<button class="primary" id="advance">' + (musical() ? '下一首' : '下一关') + '</button>' : '') + '</div>')
  if ($('#retryKeys')) $('#retryKeys').onclick=()=>{
    showPage(page,current)
    popup('')
    Daily.practice(review.map(k=>({id:'key/'+k})),()=>dialog.close())
    $('#dailyStop').textContent='返回关卡'
  }
  $('#again').onclick = () => showPage(page, current)
  $('#visit').onclick = () => showPage('garden', page)
  if (more) $('#advance').onclick = () => showPage(page, next)
  // Escape and the close button return to the just-finished exercise.
  dialog.oncancel = () => showPage(page, current)
  dialog.onclose = () => { dialog.oncancel = null; dialog.onclose = null }
  signal('太棒了！你让花园更美啦！')
}

function picker() {
  if (musical()) return showPage('song')
  popup('<h2>选择关卡</h2><select id="chapter" aria-label="课程章节"></select><div class="list"></div>')
  const select=$('#chapter')
  chapters.forEach((name,i)=>select.add(new Option((i*10+1)+'–'+(i*10+10)+' · '+name,i)))
  select.selectedIndex=Math.floor(state.learn/10)
  select.onchange=()=>{
    const start=select.selectedIndex*10
    $('.list').innerHTML=lessons.slice(start,start+10).map((lesson,n)=>{
      const i=start+n
      const score=state.lessonBest?.['learn'+i]
      return '<button data-i="'+i+'" class="'+(state.learn===i?'selected':'')+'"><em>'+(i+1)+'</em>'+
        lesson.title+'<small>'+(score?'最佳 '+Number(score)+'%':lesson.keys.length+' 键')+'</small>'+
        (state.awards['learn'+i]?icon('check'):'')+'</button>'
    }).join('')
  }
  select.onchange()
  $('.list').onclick = event => {
    const btn = event.target.closest('button')
    if (btn) showPage(page, +btn.dataset.i)
  }
  $('.selected').scrollIntoView({block:'nearest'})
}

function plant(kind, i, open, drops=0) {
  const pot=['#e98c57','#72badc','#ae91de','#f48795','#eeb244'][Math.min(4,drops)]
  // Each prize uses its own petal count, profile and colour.
  const styles = kind === 'song'
    ? [[279,5,8,10],[193,7,6,11],[42,5,4,11],[348,8,6,9],
       [205,5,4,10],[320,6,5,11],[26,6,6,10],[225,8,5,9],
       [4,5,8,9],[62,9,4,10],[186,7,6,8],[285,8,5,11]]
    : [[345,5,8,10],[48,12,3,10],[225,5,6,10],[6,5,7,10],
       [38,14,3,11],[95,6,5,8],[203,9,6,10],[330,5,9,10],
       [265,5,7,8],[355,7,7,9],[186,5,4,11],[26,10,4,10],
       [341,8,7,10],[52,16,2,10],[125,6,5,11],[276,5,8,10]]
  const [base, petals, width, height] = styles[i%styles.length]
  const tone=base+Math.floor(i/styles.length)*47
  const pale = kind === 'learn' && [1,5,14].includes(i)
  const middle = kind === 'learn' && i === 4 ? '#80432c' : '#ffce46'
  const petalsSVG = Array.from({length:petals}, (_,n) => {
    const colour = kind === 'song' && i === 11 ? n*45 : kind === 'learn' && i === 15 && (n===2 || n===3) ? 40 : tone
    const light = pale ? 98 : 74 + (n%2)*4
    return '<ellipse cx="25" cy="10" rx="' + width + '" ry="' + height +
      '" transform="rotate(' + 360*n/petals + ' 25 18)" fill="hsl(' + colour + ',92%,' + light +
      '%)" stroke="hsl(' + colour + ',63%,' + (pale ? 66 : 50) + '%)"/>'
  }).join('')
  const top = open ? petalsSVG + '<circle cx="25" cy="18" r="6" fill="' + middle +
    '" stroke="#b86a2a"/><path d="M22 17h2" stroke="#fff7bb" stroke-width="2"/>' : ''
  return '<svg class="plant" viewBox="0 -3 50 64" aria-hidden="true"><path stroke="#538851" fill="#9ed162" d="M25 50V' +
    (open ? 18 : 36) + 'V42Q8 41 7 28Q23 28 25 42Q27 28 43 28Q42 41 25 42Z"/>' +
    top + '<path d="M12 43h26l-3 15H15z" stroke="#965631" fill="'+pot+'"/><path d="M10 41h30v6H10z" stroke="#965631" fill="#ffb47e"/>' +
    (drops?'<text x="25" y="56" text-anchor="middle" font-size="9" fill="#fff9cf">'+(drops>=4?'★':'♥')+'</text>':'')+'</svg>'
}
function drawGarden(kind) {
  const water=Classroom.gardenWater()
  const earned = Object.keys(state.awards).length
  signal(earned ? '你已经种出了 ' + earned + ' 朵花，来看看它们吧！' : '完成一关或一首曲子，就能种下一朵花。')
  $('#garden').innerHTML = '<div class="line"><h1>我的花园</h1><span>开花 ' + earned + ' / ' + (lessons.length+songs.length) +
    '</span><button id="openNursery">种植园</button><div class="switch"><button id="learnFlowers" aria-pressed="' + (kind === 'learn') + '">闯关花田</button>' +
    '<button id="musicFlowers" aria-pressed="' + (kind === 'song') + '">音乐花田</button></div>' +
    '<button id="useDrops" aria-pressed="false" title="练习按对 10 次得 1 滴，校园每拼完 3 项得 1 滴，每轮再得 1 滴">💧 浇花 × '+water.drops+'</button>' +
    '<button id="water" title="优先练习按错过的键"><svg viewBox="0 0 40 40"><path d="M20 3Q16 9 9 19a13 13 0 1 0 22 0Z" fill="#72ceff" stroke="#307499"/><path d="M12 23q-1 6 5 8" stroke="white"/></svg>浇水练习 · ' + state.waterings + '</button></div><div class="flowers">' +
    book[kind].map((lesson,i) => {
      const open = state.awards[kind+i]
      const num = kind === 'learn' ? '第 ' + (i+1) + ' 关' : '乐曲 ' + (i+1)
      const n=water.pots[kind+i]
      const count=Number.isSafeInteger(n)&&n>0?n:0
      return '<button data-kind="' + kind + '" data-i="' + i + '" title="' + num + ' · ' + lesson.title + ' · 已浇 '+count+' 滴">' +
        (count?'<small class="potDrops'+(count>=4?' potGold':'')+'">💧'+count+'</small>':'')+plant(kind,i,open,count) + (open ? lesson.prize : num) + '</button>'
    }).join('') + '</div>'
  $('#openNursery').onclick=()=>Classroom.nursery(()=>drawGarden(kind))
  const use=$('#useDrops')
  use.onclick=()=>{
    if(!water.drops) return signal('练习按对 10 次得 1 滴水，校园每拼完 3 项得 1 滴，每轮再得 1 滴。')
    const on=use.getAttribute('aria-pressed')!=='true'
    use.setAttribute('aria-pressed',String(on))
    use.textContent=on?'取消浇花':'💧 浇花 × '+water.drops
    signal(on?'点一盆花用掉 1 滴水，浇满 4 滴换上金星花盆！':'点击花盆，继续练习。')
  }
  $('#water').onclick = () => showPage('water')
  $('#learnFlowers').onclick = () => drawGarden('learn')
  $('#musicFlowers').onclick = () => drawGarden('song')
  $('.flowers').onclick = event => {
    const btn = event.target.closest('button')
    if(!btn) return
    if(use.getAttribute('aria-pressed')!=='true') return showPage(kind,+btn.dataset.i)
    const bed=kind+btn.dataset.i
    const scroll=$('.flowers').scrollTop
    const result=Classroom.gardenWater(bed)
    drawGarden(kind)
    $('.flowers').scrollTop=scroll
    if(!result.success) return signal('没有浇水，请检查水滴和存档。')
    const flower=$('.flowers [data-i="'+btn.dataset.i+'"]')
    flower.focus({preventScroll:true})
    if(state.animate) flower.querySelector('.plant').animate([{transform:'scale(.8)'},{transform:'scale(1.16)'},{transform:'scale(1)'}],500)
    signal('浇好啦！这盆已浇 '+result.pots[bed]+' 滴，'+(result.pots[bed]>=4?'金星花盆闪闪发光！':'再浇 '+(4-result.pots[bed])+' 滴换金星花盆。'))
  }
}

// Hand-drawn miniature album covers. Each motif is keyed to the score's position.
function cover(i) {
  if ([0,2].includes(i)) return '<img alt="" src="' + (i ? 'icon' : 'cat') + '.svg">'
  const shapes = [
    '',
    '<path fill="#68caff" d="M20 3Q16 9 9 19a13 13 0 1 0 22 0Z"/><path d="M12 23q-1 6 5 8" stroke="white"/>',
    '',
    '<path fill="#ffbc40" d="M29 14l9 4-8 4Z"/><path fill="#7bcafb" d="M4 15l10 4C13 5 31 5 32 16Q35 32 17 32Q5 31 4 15Z"/><path fill="#fff8d5" d="M9 26Q17 17 21 24Q23 30 9 26Z"/><path d="M26 15v1" stroke-width="3"/>',
    '<path fill="#ffdb48" d="M20 3l6 11 12 2-9 9 2 11-11-5-11 5 2-11-9-9 12-2Z"/><path d="M16 19v3m8-3v3"/>',
    '<path fill="white" d="M10 18C0 -1 18 -3 17 15H23C22 -3 40 -1 30 18C48 43 -8 43 10 18Z"/><path stroke="#ff9aab" d="M11 8l2 5m16-5-2 5"/><path d="M14 22v2m12-2v2m-7 3h2"/>',
    '<g fill="#ffad42"><circle cx="9" cy="12" r="6"/><circle cx="31" cy="12" r="6"/><ellipse cx="20" cy="21" rx="16" ry="14"/></g><path fill="#fff5cc" d="M10 28C10 21 30 21 30 28Q20 39 10 28Z"/><path d="M20 7v7m-5-6v3m10-3v3M6 20l3 2m25-2-3 2M14 18v2m12-2v2m-7 5h2"/>',
    '<path fill="#ffda5e" d="M21 3a16 16 0 1 0 16 21Q18 27 21 3Z"/><path fill="#fff" d="M30 5l2 5 4 1-4 1-2 5-2-5-4-1 4-1Z"/>',
    '<path fill="#ffc82a" d="M10 10H3q0 12 10 12M30 10h7q0 12-10 12M10 6h20Q30 24 22 25v6h6v4H12v-4h6v-6Q10 24 10 6Z"/><path stroke="#fff" d="M14 11l1 6"/>',
    '<path fill="white" d="M20 16C38 -2 44 23 24 23M20 16C2 -2 -4 23 16 23"/><circle cx="20" cy="25" r="9" fill="#f5ed57"/><circle cx="20" cy="14" r="5" fill="#8e6550"/><path d="M17 10l-3-5M23 10l3-5"/>',
    '<path fill="#fff" d="M2 19L37 5 25 35l-7-9-6 6-1-10Z"/><path fill="#8ddff5" d="M11 22L37 5 18 26l-6 6Z"/>',
    '<g stroke-width="4"><path d="M4 27a16 16 0 1 1 32 0" stroke="#eb676a"/><path d="M8 27a12 12 0 1 1 24 0" stroke="#ffbc30"/><path d="M12 27a8 8 0 1 1 16 0" stroke="#85c86c"/><path d="M16 27a4 4 0 1 1 8 0" stroke="#54bcea"/></g><path fill="white" d="M6 33C-3 33 3 24 6 26Q12 18 15 27Q22 33 14 33ZM27 33C19 33 24 24 27 26Q32 18 35 27Q42 33 35 33Z"/>'
  ]
  return '<svg aria-hidden="true" viewBox="0 0 40 40">' + shapes[i] + '</svg>'
}
function library() {
  const active = state.song
  const colors = [28,197,340,149,47,315,25,248,45,88,195,348]
  const finished = songs.filter((s,i) => state.awards['song'+i]).length
  signal('选一首曲子弹给我听，或者自己写一首吧！')
  $('#library').innerHTML = '<div class="line"><h1>我的曲库</h1><span>已弹完　' + finished + ' / ' + songs.length +
    '</span><button id="openStudio">' + icon('music') + '小小作曲家 ›</button></div>' +
    '<div class="albums">' + songs.map((song,i) => {
      const savedPos = state.runs['song'+i]?.pos
      const pos = Number.isInteger(savedPos) && savedPos > 0 && savedPos < song.keys.length ? savedPos : 0
      const progress = pos ? '继续 · ' + pos + '/' + song.keys.length : song.range.length + ' 键 · ' + song.keys.length + ' 音'
      return '<button data-song="' + i + '" style="--hue:' + colors[i] + '"' + (active === i ? ' class="recent"' : '') +
        '><span class="cover">' + cover(i) + '</span><span>' + song.title +
        '<small>' + progress + '</small></span>' + (state.awards['song'+i] ? icon('check') : '') + '</button>'
    }).join('') + '</div>'
  $('.albums').onclick = event => {
    const btn = event.target.closest('button')
    if (btn) showPage('song', +btn.dataset.song)
  }
  $('#openStudio').onclick = () => showPage('studio')
}
function practiceSummary() {
  const totals=Learning.totals()
  const speed=totals.elapsed ? totals.speed+' 正确键/分' : '键速 —'
  const seconds=Math.round(totals.elapsed/1000)
  const duration=Math.floor(seconds/60)+' 分 '+seconds%60+' 秒'
  const first=PracticeStats.percent({correct:totals.firstCorrect,attempts:totals.first})
  return `<details id="practiceStats">
    <summary>练习统计</summary>
    升级后练习 ${duration}　${speed}<br>
    按对 ${totals.correct} / ${totals.attempts} 键　准确率 ${PracticeStats.percent(totals)}　首次正确率 ${first}<br>
    闯关、浇水、乐曲和词语累计按对 ${state.correct} 次　准确率 ${PracticeStats.percent(state)}
  </details>`
}
function settings() {
  popup(`<div class="settingsPanel">
    <h2>设置</h2>
    <div class="options">
      <label>${icon('music')}背景音乐<select name="theme">
        ${Object.entries(themes).map(([key,label]) => `<option value="${key}">${label}</option>`).join('')}
      </select></label>
      <label>${icon('restart')}循环模式<select name="loopMode">
        <option value="single">单曲循环</option><option value="list">列表循环</option><option value="shuffle">随机播放</option>
      </select></label>
      <label>${icon('speaker')}音乐音量
        <input type="range" name="musicVolume" aria-label="音乐音量" min="0" max="100" value="${state.musicVolume}">
        <span id="volumeValue">${state.musicVolume}%</span>
      </label>
      <div class="effectsRow">
        <label>${icon('speaker')}按键与过关
          <input type="range" name="effectsVolume" aria-label="按键与过关音量" min="0" max="100" value="${state.effectsVolume}" ${state.effects?'':'disabled'}>
          <span id="effectsValue">${state.effectsVolume}%</span>
        </label>
        <input type="checkbox" name="effects" aria-label="按键与过关音效" ${state.effects?'checked':''}>
      </div>
      <label>${icon('leaf')}小猫与按键动画<input type="checkbox" name="animate" ${state.animate?'checked':''}></label>
      <label>${icon('play')}乐曲示范速度<select name="step">
        <option value="780">慢慢听</option><option value="570">正常</option><option value="390">轻快</option>
      </select></label>
    </div>
    <div class="settingsLinks">
      <button id="todaySettings">今日推荐</button>
      <button id="learningProfile">学习档案</button>
      <button id="backup">备份恢复</button>
      <button id="parents">家长中心</button>
    </div>
    <div class="settingsFooter">
      <button id="settingsHelp">使用帮助</button>
      <button id="resetProgress">重置进度</button>
      <button class="primary" id="ok">完成</button>
    </div>
  </div>`)
  $('.options select[name="step"]').value = state.step
  $('.options select[name="theme"]').value = state.music ? state.theme : 'off'
  $('.options select[name="loopMode"]').value = state.loopMode
  const effectsSlider = $('.options input[name="effectsVolume"]')
  effectsSlider.oninput = () => {
    state.effectsVolume = effectsSlider.valueAsNumber
    $('#effectsValue').textContent = state.effectsVolume + '%'
    audio.effectsVolume(state.effectsVolume / 100)
  }
  $('.options input[name="musicVolume"]').oninput = event => {
    state.musicVolume = event.target.valueAsNumber
    $('#volumeValue').textContent = state.musicVolume + '%'
    applyMusicVolume()
  }
  $('.options').onchange = event => {
    const el = event.target
    if (el.name === 'musicVolume') return save()
    if (el === effectsSlider) {
      audio.hit(0)
      return save()
    }
    if (el.name === 'effects') effectsSlider.disabled = !el.checked
    if (el.name === 'theme') {
      delete state.cottageMusic
      state.music = el.value !== 'off'
      if (state.music) state.theme = el.value
    } else if (el.name === 'loopMode') state.loopMode = el.value
    else state[el.name] = el.type === 'checkbox' ? el.checked : +el.value
    document.body.classList.toggle('still', !state.animate)
    Huahua.reset()
    audioSettings()
    save()
  }
  $('#ok').onclick = () => dialog.close()
  $('#settingsHelp').onclick = () => {
    $('article').innerHTML = `<h2>使用帮助</h2>
      <p>用实体键盘练习时，请切到英文输入法，无需按 Shift。</p>
      <p>列表循环和随机播放从所选曲目或当前场景配乐开始，之后轮播七首背景音乐。成长小屋的专属配乐始终单曲循环。</p>
      <p>音乐音量也控制小屋配乐。调整按键与过关音量可试听按键声。打字时背景音乐会暂时降低，停止输入后自动恢复。乐曲示范音量独立。</p>
      <p>点主界面右上角的喇叭可全部静音。</p>
      <div class="choices"><button class="primary" id="helpBack">返回设置</button></div>`
    $('#helpBack').onclick = settings
  }
  $('#backup').onclick = () => { dialog.close(); Profiles.backup() }
  $('#todaySettings').onclick = Daily.open
  $('#parents').onclick = ParentReport.open
  $('#learningProfile').onclick = learningPanel
  $('#resetProgress').onclick = resetPanel
}
function learningPanel() {
  const rows=Learning.entries()
  $('article').innerHTML='<h2>学习档案</h2>'+practiceSummary()+'<div class="studyTypes"></div>'+
    '<div class="studyRows"></div><p>独立答对按首次作答统计。跟打可练键位，词语和音节需默写才计入独立答对。</p>'+
    '<button class="primary" id="studyBack">返回设置</button>'
  const groups=[['键位',['key']],['词语',['en','zh']],['音节',['sound']],['作业',['question']]]
  const date=t=>t?new Date(t).toLocaleDateString('zh-CN'):'—'
  const box=$('.studyRows')
  for (const [label,types] of groups) {
    const list=rows.filter(r=>types.includes(r.id.split('/')[0]))
    const button=document.createElement('button')
    button.textContent=label+' '+list.length
    $('.studyTypes').append(button)
    button.onclick=()=>{
      for (const tab of $('.studyTypes').children) tab.setAttribute('aria-pressed',String(tab===button))
      box.replaceChildren()
      box.scrollTop=0
      if (!list.length) { box.textContent='还没有记录，完成练习后再来看看吧。'; return }
      function row(values) {
        const line=document.createElement('div')
        for (const text of values) {
          const cell=document.createElement('span')
          cell.textContent=text
          line.append(cell)
        }
        box.append(line)
      }
      row(['内容','独立答对','最近练习','下次复习'])
      for (const r of list) {
        const [type,name,...rest]=r.id.split('/')
        let title=name===' '?'空格':name
        if (type==='question') title=r.label || rest.slice(1).join('/')
        if (type==='zh') title=name||rest[0]
        if (type==='sound') title=name.toLowerCase()
        row([title,r.independent,date(r.last),r.score>1?'待巩固':r.score?'已到期':date(r.due)])
      }
    }
  }
  $('.studyTypes button').click()
  $('#studyBack').onclick=settings
}
function resetPanel(){
  $('article').innerHTML=`<h2>重置哪些进度？</h2>
    <div class="resetChoices">
      <button id="resetCampus">仅重置校园<small>清除合影点亮、任务、星星、校园币、水滴、花盆装饰、贴纸、家具、活动记录、教室装饰解锁、故事、错音、校园报告和学习档案中的校园与作业记录。</small></button>
      <button id="resetAll">重置全部学习进度<small>包括校园，以及打字闯关、词语练习、乐曲练习、花园、游戏成绩、奖章、累计统计和学习档案。</small></button>
    </div>
    <p>两种方式都保留班级名单、座位、人物搭配、自创乐曲和设置。</p>
    <button id="cancelReset" class="primary">取消</button>`
  $('#cancelReset').onclick=()=>dialog.close()
  $('#resetCampus').onclick=()=>confirmReset(false)
  $('#resetAll').onclick=()=>confirmReset(true)
}
function confirmReset(all){
  const scope=all?'全部学习进度':'校园进度'
  $('article').innerHTML=`<h2>确定重置${scope}？</h2>
    <p>重置后无法撤销。${all?'所有练习将从头开始。':'其他练习进度不会改变。'}</p>
    <p>保留班级名单、座位、人物搭配、自创乐曲和设置。</p>
    <div class="progressActions"><button class="primary" id="cancelReset">取消</button>
    <button id="confirmReset">确认重置${scope}</button></div><p id="resetError" role="alert"></p>`
  $('#cancelReset').onclick=()=>dialog.close()
  $('#cancelReset').focus()
  $('#confirmReset').onclick=()=>{
    const next={...state,learn:0,song:0,runs:{},awards:{},correct:0,attempts:0,weak:{},
      waterings:0,records:{},gameRecords:{},storyStars:[],storyEndless:0,lessonBest:{},passages:{},wordRounds:{},page:'learn'}
    try {
      if (all && unreadable) throw Error()
      const previous=Profiles.store.getItem(storageKey)
      if(all) Profiles.store.setItem(storageKey,JSON.stringify(next))
      try { Learning.reset(all,Classroom.resetProgress) }
      catch(error) {
        if(all) {
          if(previous===null) Profiles.store.removeItem(storageKey)
          else Profiles.store.setItem(storageKey,previous)
        }
        throw error
      }
    } catch {
      $('#resetError').textContent='重置失败，请检查班级存档和本机存储空间。'
      return
    }
    if(all) state=next
    Daily.refresh()
    showPage(all?'learn':'classroom')
    popup(`<h2>${scope}已重置</h2><p>名单和人物搭配已保留。</p><button class="primary" id="resetDone">开始练习</button>`)
    $('#resetDone').onclick=()=>dialog.close()
  }
}
$('#dismiss').onclick = () => {
  if ($('#again')) $('#again').click()
  else dialog.close()
}
$('#profileButton').onclick = () => {
  Learning.pause()
  stopDemo()
  if (page === 'studio') Studio.stop()
  if (page === 'arcade') Arcade.pause()
  Profiles.open()
}
$('#settings').onclick = settings
$('#pick').onclick = () => watering() ? showPage('garden') : picker()
$('#reset').onclick = () => {
  delete state.runs[id]
  showPage(page, state[page])
}
$('#sound').onclick = () => {
  stopDemo()
  if (page === 'studio') Studio.stop()
  state.mute = !state.mute
  audioSettings()
  save()
}
document.querySelectorAll('nav button').forEach(btn => {
  btn.onclick = () => showPage(btn.dataset.page)
})
document.addEventListener('pointerdown', () => audio.unlock())
document.addEventListener('click', event => {
  if (event.target.closest('button') && !document.querySelector('dialog[open]')) document.activeElement.blur()
})
document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.altKey || event.metaKey) return
  if (event.repeat && !(page==='classroom' && ['ArrowLeft','ArrowRight'].includes(event.key) && $('#wearer'))) return
  audio.unlock()
  if (dialog.open) return Daily.key(event)
  if (['garden','library'].includes(page)) return
  if (page === 'classroom') return Classroom.key(event)
  if (event.key === 'Escape') {
    if (page === 'arcade') return Arcade.togglePause()
    if (page === 'studio') return Studio.stop()
    return stopDemo()
  }
  if (event.isComposing || event.keyCode === 229) {
    if (page === 'arcade' && (Rush.active() || GardenStory.active())) Arcade.pause()
    signal('请切换到英文输入法，再试一次。')
    return
  }
  if (page === 'arcade' && GardenStory.active() && /^[0-9]$/.test(event.key)) return GardenStory.key(event.key)
  if (!/^[a-z;,./ ]$/i.test(event.key) && !((page==="learn" || watering()) && /^[0-9]$/.test(event.key))) return
  if (event.key === ' ' && document.activeElement.matches('button,select')) return
  event.preventDefault()
  if (demoIndex >= 0) return
  document.activeElement.blur()
  const char = event.key.toUpperCase()
  if (page === 'studio') return Studio.key(char)
  if (page === 'vocab') return Vocab.key(char)
  if (page === 'arcade') return Arcade.key(char)
  press(char)
})
function focusChanged() {
  if (document.hidden || !document.hasFocus()) {
    stopDemo()
    if (page === 'studio') Studio.stop()
    if (page === 'arcade') Arcade.pause()
  }
  audioSettings()
}
window.addEventListener('blur', focusChanged)
window.addEventListener('focus', focusChanged)
document.addEventListener('visibilitychange', focusChanged)
const home = ['song','water','studio','library','arcade','vocab','classroom'].includes(state.page) ? state.page : 'learn'
Profiles.start(()=>{
  Learning.open(state)
  Daily.init()
  showPage(home,state[home])
})
