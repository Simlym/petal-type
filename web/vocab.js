// One shuffle bag and one in-progress exercise per course selection.
window.Vocab = (() => {
  'use strict'
  const perRound = 5
  let passage, root, pool, run, zh, fingerprint
  const el = name => root.querySelector('#v-' + name)
  const current = () => pool[run.words[run.index]]
  const reading = word => zh ? word.pinyin : (word.word || word.keys.toLowerCase())
  function shuffled(values) {
    const copy = values.slice()
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i+1))
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
    }
    return copy
  }

  function mount() {
    root = document.querySelector('#vocab')
    root.innerHTML = '<div id="v-filters"></div><div id="v-content"></div>'
    School.controls(el('filters'), false, load)
    load()
  }

  function load() {
    passage=null
    zh = School.subject() === 'zh'
    pool = School.pool()
    if (!pool.length) {
      el('content').textContent = '换一组词语试试吧。'
      signal('这一组还没有词语。')
      return
    }
    // Indices are valid only while the word list is unchanged.
    fingerprint = Learning.fingerprint(pool)
    if (!state.wordRounds || typeof state.wordRounds !== 'object') state.wordRounds = {}
    const id = 'course-' + School.identity()
    run = state.wordRounds[id]
    if (!validRun()) {
      run = state.wordRounds[id] = {fingerprint, ordered:!!Materials.active()?.ordered, bag:[], words:[]}
      start()
    } else if (run.index === run.words.length) summary()
    else draw()
  }

  function validRun() {
    const ids = list => Array.isArray(list) && list.every(n => Number.isInteger(n) && n>=0 && n<pool.length)
    return run && !!run.ordered===!!Materials.active()?.ordered &&
      (!run.ordered || (Number.isInteger(run.cursor) && run.cursor>=0 && run.cursor<pool.length)) &&
      run.fingerprint === fingerprint && ids(run.bag) && ids(run.words) &&
      run.words.length>0 && run.words.length<=perRound && ids(run.tricky) && Number.isInteger(run.index) &&
      run.index>=0 && run.index<=run.words.length && Number.isInteger(run.pos) &&
      run.pos>=0 && (run.index === run.words.length || run.pos < current().keys.length)
  }

  function nextWords() {
    const words = []
    if (run.ordered) {
      const start=(run.cursor||0)%pool.length
      run.cursor=start+perRound>=pool.length?0:start+perRound
      return Array.from({length:Math.min(perRound,pool.length-start)},(_,i)=>start+i)
    }
    run.bag = Learning.prefer(run.bag,i=>Learning.wordScore(pool[i]),2)
    while (words.length < perRound) {
      if (!run.bag.length) run.bag = Learning.prefer(shuffled(pool.map((_,i) => i)),i=>Learning.wordScore(pool[i]),2)
      // Avoid repeating the previous word at bag boundaries, including tiny groups.
      let index = run.bag.findIndex(i => !words.includes(i) && !run.words.includes(i))
      if (index < 0) index = run.bag.findIndex(i => !words.includes(i))
      if (index < 0) index = run.bag.findIndex(i => i !== words.at(-1))
      words.push(run.bag.splice(Math.max(index,0),1)[0])
    }
    return words
  }

  function start(words = nextWords()) {
    Object.assign(run, {words, index:0, pos:0, tricky:[], attempt:{}})
    save()
    draw()
  }

  function draw() {
    el('content').innerHTML = `
      <div class="v-word">
        <div class="v-count">
          <div id="v-progress"></div>
          <b id="v-count"></b>
        </div>
        <div class="v-center"><h2 id="v-meaning"></h2><span id="v-reading"></span></div>
        <button id="v-shuffle">${icon('restart')}换一组</button>
      </div>
      <div id="v-answer"></div>
      <div class="v-line">
        <button id="v-mode"></button>
        <div id="v-tip" role="status"></div>
        <button id="v-hint">看一眼</button>
      </div>
      <div id="v-keys" aria-hidden="true">${['QWERTYUIOP','ASDFGHJKL;','ZXCVBNM,./'].map(line =>
        '<div>' + [...line].map(c=>'<kbd class="' + ('FJ'.includes(c)?'home':'') + '">' + c + '</kbd>').join('') + '</div>'
      ).join('')}</div>`
    const unit=Materials.active()
    if (unit) {
      const wrap=document.createElement('div')
      wrap.className='unitActions'
      el('shuffle').replaceWith(wrap)
      wrap.innerHTML='<button id="v-shuffle">换一组</button><button id="v-passage">整篇跟打</button>'
      el('passage').onclick=()=>{passage=Passage.open(unit,pool,load)}
    }
    el('shuffle').onclick = () => start()
    el('mode').onclick = () => {
      if (state.wordRecall) run.attempt.guided=true
      state.wordRecall = !state.wordRecall
      save()
      prompt()
    }
    el('hint').onclick = () => {
      run.attempt.hinted = true
      save()
      paint(true)
      signal('送你一个字母，下一步再试试自己拼！')
    }
    prompt()
  }

  function prompt() {
    Learning.cue()
    run.attempt ||= {guided:run.pos>0}
    const item = current()
    el('meaning').textContent = item.text
    el('meaning').classList.toggle('v-long', item.text.length > 7)
    el('count').textContent = '第 ' + (run.index + 1) + ' / ' + run.words.length + ' 词'
    el('progress').innerHTML = run.words.map((_,i) =>
      i < run.index ? '<img src="icon.svg" alt="">' : '<span' + (i === run.index ? ' class="here"' : '') + '></span>'
    ).join('')
    el('mode').textContent = state.wordRecall ? '显示答案' : '试试默写'
    el('hint').hidden = !state.wordRecall
    paint()
    if (state.wordRecall) signal('看中文，拼出' + (zh ? '拼音' : '英文') + '。忘记了就点「看一眼」！')
    else if (zh) signal(item.keys.includes('V') ? '拼音里的 ü 用 V 来打，声调不用打。' : '照着拼音按字母，声调和空格不用打。')
    else signal('看单词，按顺序打出字母，不用按 Shift。')
  }

  function paint(hint = false) {
    const item = current()
    const pos = run.pos
    const target = item.keys[pos]
    const masked = state.wordRecall && !hint
    el('reading').textContent = state.wordRecall ? (zh ? '写拼音' : '写英文') : reading(item)
    const answer = el('answer')
    const wide = item.keys.length > 16
    answer.style.setProperty('--slots', Math.max(8, wide ? 15 : item.keys.length))
    answer.classList.toggle('v-two', wide)
    // Very long compounds scroll one two-line section at a time.
    const offset = Math.floor(pos/30)*30
    answer.innerHTML = [...item.keys.slice(offset,offset+30)].map((c, i) => {
      const n = offset+i
      const cls = n < pos ? 'done' : n === pos ? 'current' : ''
      const show = !state.wordRecall || n < pos || (n === pos && hint)
      return '<span class="tile ' + cls + '">' + (show ? c : '·') + '</span>'
    }).join('')
    const finger = fingerFor(target)
    const name = (finger < 4 ? '左手' : '右手') + fingers[finger]
    el('tip').innerHTML = masked ? '试着拼出下一个字母' :
      hand(finger) + '<span>用 <b>' + name + '</b> 按下 <b>' + target + '</b> 键</span>'
    el('keys').querySelectorAll('kbd').forEach(key => key.classList.toggle('lit', !masked && key.textContent === target))
  }

  function key(char) {
    if (passage) return passage(char)
    if (!pool.length || run.index >= run.words.length) return
    const word = current()
    const target = word.keys[run.pos]
    Learning.press({module:'vocab',course:School.identity(),target,actual:char,item:word,pos:run.pos,
      attempt:run.attempt,hinted:!!run.attempt.hinted,recall:state.wordRecall})
    run.attempt.hinted=false
    state.attempts++
    if (target !== char) {
      const id = run.words[run.index]
      if (!run.tricky.includes(id)) run.tricky.push(id)
      save()
      paint(true)
      signal('慢慢来，看看亮起来的字母。')
      return
    }
    state.correct++
    audio.hit(run.pos)
    hop()
    if (++run.pos < word.keys.length) {
      paint()
      if (zh && !state.wordRecall && word.keys[run.pos] === 'V') signal('拼音里的 ü 用 V 来打。')
      else signal(run.pos === word.keys.length-1 ? '还差一个字母啦！' : '找对了，继续拼！')
    } else {
      run.pos = 0
      run.attempt = {}
      if (++run.index < run.words.length) {
        audio.cue('step')
        prompt()
        signal('拼对了！下一个词是「' + current().text + '」。')
      } else {
        audio.win()
        consecutive++
        summary()
      }
    }
    save()
  }

  function summary() {
    signal(consecutive && consecutive%3 === 0 ? '完成三轮了，休息一下，看看远处吧。' : '这一组都拼好啦，读一读你刚写的词吧！')
    el('content').innerHTML = `
      <div class="v-finish">
        <h2><img src="icon.svg" alt="">${run.words.length===5?'五个词':'这一组'}，全都拼好啦！</h2>
        <div class="v-results">${run.words.map(i => '<div class="' + (run.tricky.includes(i) ? 'v-review' : '') +
          '"><b></b><span></span></div>').join('')}</div>
        <p>${run.tricky.length ? '橙色的词可以再练一遍。' : '每个字母都按对了！'}</p>
        <div class="choices">
          <button id="v-repeat">再练这组</button>
          ${run.tricky.length ? '<button id="v-review">复习错词</button>' : ''}
          <button id="v-challenge">限时挑战</button>
          <button class="primary" id="v-next">下一组</button>
        </div>
      </div>`
    el('content').querySelectorAll('.v-results div').forEach((card,i) => {
      const word = pool[run.words[i]]
      card.querySelector('b').textContent = word.text
      card.querySelector('span').textContent = reading(word)
    })
    el('repeat').onclick = () => start(run.ordered?run.words:shuffled(run.words))
    if (run.tricky.length) el('review').onclick = () => {
      const focus = shuffled(run.tricky)
      start(Array.from({length:perRound}, (_,i) => focus[i % focus.length]))
    }
    const unit=Materials.active()
    if (unit) {
      const btn=document.createElement('button')
      btn.textContent='整篇跟打'
      btn.id='v-passage'
      btn.onclick=()=>{passage=Passage.open(unit,pool,load)}
      el('next').before(btn)
    }
    el('next').onclick = () => start()
    el('challenge').onclick = () => {
      state.useWords = true
      showPage('arcade')
      signal('已选好' + (zh ? '拼音' : '英语') + '词库，试试赛车或花园保卫战吧！')
    }
  }

  return {mount, key}
})()
