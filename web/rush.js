// Timed games share a single, pause-aware active clock. Before handling a
// keystroke advance the simulation to that instant, even between frames.
window.Rush = (() => {
  'use strict'
  const titles = ['海风赛车','花园保卫战']
  const kinds = ['rally','orchard']
  const levels = ['轻松','进阶','高手']
  const paceFor = (g,d) => state.paces[kinds[g]+d] || (d+1)*30
  const sprite = (name, cls='') => `<img class="${cls}" src="art/${name}.svg" alt="">`
  const root = () => document.getElementById('rush')
  const active = () => !!game
  const theme = () => game.phase === 'paused' ? 'paused' : game.art
  function random(source) {
    const pick=list=>list[Math.floor(Math.random()*list.length)]
    if (Math.random()<.5) return pick(source)
    const score=typeof source==='string'?Learning.keyScore:Learning.wordScore
    const focus=[...source].filter(x=>score(x)>0)
    return pick(focus.length?focus:source)
  }
  function record(c,item,pos,holder) {
    const activeMs=game.elapsed-(game.lastInput||0)
    game.lastInput=game.elapsed
    Learning.press({module:game.art,activeMs,course:game.d+'/'+(game.items.length?School.identity():'letters'),
      target:item.keys[pos],actual:c,item:game.items.length?item:null,pos,attempt:holder.attempt ||= {}})
  }
  const timeText = ms => (Math.ceil(Math.max(0,ms)/100)/10).toFixed(1)
  const pauseIcon = '<svg viewBox="0 0 24 24"><path d="M8 5v14m8 0V5" stroke-width="4"/></svg>'
  let game, frame

  const cover = () => StoryArt.defs + StoryArt.sprite(0) + StoryArt.sprite(8)
  function cards(d) {
    const art = [
      sprite('kart-rabbit','tiny-rival') + sprite('kart-cat','main-racer'),
      cover()
    ]
    return '<div class="sprints">' + titles.map((title,g) => {
      const best = GameRecords.best(kinds[g],d)
      const label = GameRecords.labels[School.mode()]
      const old = state.records[kinds[g]+d]
      return `<button data-game="${3+g}">
        <span class="rush-cover ${kinds[g]}">${art[g]}</span>
        <span class="sprint-intro"><b>${title}</b>
        <small>${g ? '快速挑战 · 绘本冒险' : '30 秒争冠 · '+paceFor(g,d)+' 键/分'}</small>
        <span class="rush-link">${best ? label+' ★ ' + best.speed + ' 键/分' : old ? '历史 '+old+' 键/分' : label+'挑战'} ›</span></span>
      </button>`
    }).join('') + '</div>'
  }

  function leave() {
    cancelAnimationFrame(frame)
    game = null
  }

  function open(g, d, lobby) {
    leave()
    const art = kinds[g]
    game = {g,d,lobby,art,id:art+d,pace:paceFor(g,d),phase:'ready',
      correct:0, attempts:0, streak:0, longest:0, elapsed:0, cue:null}
    const car = !g
    audioSettings()
    signal(car ? '粉色小猫车是你的！每打对一个键，就向前冲一段。' :
      '三条小路都要守住哦！先找亮着黄箭头的小虫。')
    $('#arcade').innerHTML = `<div id="rush" class="${art}" data-phase="ready">
      <div class="line game-top">
        <button class="pick" id="lobby">‹ 返回</button><h1>${titles[g]}</h1><small>${levels[d]}</small>
        ${car?'':'<button id="adventure">绘本冒险 ›</button>'}<span class="rush-best"></span>
      </div>
      <div id="rush-book"></div>
      <div class="brief">
        <div class="brief-picture terrain">${car ? sprite('kart-rabbit','tiny-rival')+sprite('kart-cat','main-racer') :
          cover()}</div>
        <div class="instructions">
          <b>${car ? '冲过黑白终点线' : '守护 3 朵花，挡住 3 波小虫'}</b>
          <p id="brief-goal"></p>
          <p>${car ? '蓝车 30 秒冲线，黄车 36 秒冲线。拿第一就赢！' :
            '每漏一只少一颗心。守到最后还有心就赢！'}</p>
        </div>
      </div>
      <div class="launch-row"><div class="pace-dial"><span>目标键速</span>
        <button class="circle" id="slower" aria-label="减速">−</button><b id="pace"></b>
        <button class="circle" id="faster" aria-label="加速">+</button>
      </div><button class="primary" id="launch">${icon('play')}按空格开始</button></div>
    </div>`
    $('#lobby').onclick = lobby
    if (g) $('#adventure').onclick = () => {
      leave()
      GardenStory.open(() => open(g,d,lobby))
    }
    $('#launch').onclick = launch
    $('#slower').onclick = () => setPace(-6)
    $('#faster').onclick = () => setPace(6)
    School.controls($('#rush-book'), true, () => setPace(0))
    setPace(0)
  }
  function setPace(delta) {
    const min = 30*(1+game.d)
    game.pace = Math.max(min, Math.min(180, game.pace+delta))
    const {d,g,pace} = game
    if (delta) {
      state.paces[game.id] = pace
      save()
    }
    $('#slower').disabled = pace === min
    $('#faster').disabled = pace === 180
    $('#pace').textContent = pace + ' 键/分'
    game.subject = School.mode()
    const best=GameRecords.best(game.art,d)
    const label=GameRecords.labels[game.subject]
    $('.rush-best').textContent=best ? label+'最佳 '+best.speed+' 键/分 · '+PracticeStats.percent(best)
      : label+' · 准确率达到 90% 可争奖章'
    game.items = game.subject === 'letters' ? [] : School.pool()
    if (g) {
      $('#brief-goal').textContent = game.items.length ?
        '按小虫头上的提示拼完整个词，越往后越快。' :
        `拼完小虫头上的 ${2+d} 个字母就能击退它，越往后越快。`
    } else {
      game.words = game.items.length ? wordRace(game.items,pace/2) : [{keys:letters(pace/2,d),text:''}]
      game.goal = game.words.reduce((sum,word)=>sum+word.keys.length,0)
      $('#brief-goal').textContent = game.items.length ?
        `拼完 ${game.words.length} 个词，共 ${game.goal} 键，词与词之间不用按空格。` :
        `按顺序打对 ${game.goal} 个键，${d ? '练习全部字母' : '只练中排字母'}。`
    }
  }

  function phase(name) {
    game.phase = name
    root().dataset.phase = name
  }
  function launch() {
    if (game.phase !== 'ready') return
    if (game.subject !== 'letters' && !game.items.length) return signal('请换一个有词语的分组。')
    const {g,d,lobby} = game
    root().innerHTML = `<div class="line game-top">
        <button class="pick" id="lobby">‹ 返回</button><h1>${titles[g]}</h1><small>${levels[d]}</small>
        <span id="standing"></span><span id="clock"></span>
        <button class="circle" id="pause" aria-label="暂停" title="暂停游戏（Esc）">${pauseIcon}</button>
      </div>
      <div class="rush-stage">
        <div class="rush-track terrain"></div>
        ${g ? '' : '<div id="race-keys" aria-label="从左向右输入"></div>'}
        <div id="count-in"></div>
        <div id="hold" hidden><button class="primary" id="continue">${icon('play')}继续挑战</button></div>
      </div>
      <div class="live"><span id="objective"></span><span id="chain"></span>
        <span id="velocity"></span><span id="aim"></span>
      </div>`
    $('#lobby').onclick = lobby
    $('#pause').onclick = togglePause
    $('#continue').onclick = togglePause
    phase('countdown')
    game.mode = g ? orchard : rally
    game.mode.init()
    stats()
    game.origin = performance.now()+3000
    loop()
  }
  function loop() {
    sync()
    if (game && (game.phase === 'countdown' || game.phase === 'playing')) frame = requestAnimationFrame(loop)
  }
  function sync() {
    const elapsed = performance.now()-game.origin
    if (elapsed < 0) {
      const n = Math.ceil(-elapsed/1000)
      if (game.cue !== n) {
        game.cue = n
        $('#count-in').textContent = n
        audio.cue('tick')
      }
      return
    }
    if (game.phase === 'countdown') {
      phase('playing')
      Learning.cue()
      $('#count-in').hidden = true
      audio.cue('go')
      signal(game.g ? '先打黄箭头指的字母，守住三条路！' : '出发！看粉色按键，追上蓝车！')
    }
    game.elapsed = elapsed
    game.mode.update()
    if (game.phase !== 'playing') return
    const second = Math.floor(elapsed/1000)
    if (second !== game.lastSecond) {
      game.lastSecond = second
      stats()
    }
  }
  function timer(ms) {
    const label = game.g ? '小虫抵达' : game.elapsed < 30000 ? '争第一' : '争第二'
    const display = label + '  ' + timeText(ms) + ' 秒'
    const clock = $('#clock')
    if (clock.textContent !== display) clock.textContent = display
    const tick = Math.ceil(ms/1000)
    clock.classList.toggle('urgent',tick<=5)
    if (tick!==game.beep) {
      game.beep = tick
      if (tick>0 && tick<=5 && game.phase==='playing') audio.cue('hurry')
    }
  }
  function pause() {
    if (!game || !['playing','countdown'].includes(game.phase)) return
    sync()
    if (game.phase === 'result') return
    game.held = performance.now()
    game.prev = game.phase
    phase('paused')
    cancelAnimationFrame(frame)
    $('#hold').hidden = false
    $('#pause').innerHTML = icon('play')
    $('#pause').setAttribute('aria-label','继续')
    $('#pause').title = '继续挑战（Esc）'
    audioSettings()
    signal('已暂停，准备好后按 Esc 或点继续。')
  }
  function togglePause() {
    if (game.phase !== 'paused') return pause()
    game.origin += performance.now() - game.held
    phase(game.prev)
    Learning.cue()
    $('#hold').hidden = true
    $('#pause').innerHTML = pauseIcon
    $('#pause').setAttribute('aria-label','暂停')
    $('#pause').title = '暂停游戏（Esc）'
    signal(game.g ? '看箭头，先挡住最靠近花朵的小虫。' : '看前方的粉色按键，继续冲！')
    audioSettings()
    loop()
  }
  function key(c) {
    if (game.phase === 'ready' && c === ' ') return launch()
    if (!['countdown','playing'].includes(game.phase)) return
    sync()
    if (game.phase !== 'playing') return
    game.attempts++
    game.mode.key(c)
    if (game.phase === 'playing') stats()
  }
  function hit() {
    game.correct++
    game.streak++
    game.longest = Math.max(game.longest, game.streak)
    audio.hit(game.streak-1)
    if (game.streak%5 === 0) {
      audio.cue('boost')
      hop()
      signal(game.streak + ' 连击！' + (game.g ? '继续保护小花！' : '小猫车冲起来啦！'))
    } else if (game.streak===1) signal(game.g ? '先拼完一只小虫，再打下一只。' : '按粉色的键，追上前面的车！')
  }
  function wrong(expected,el) {
    game.streak = 0
    signal('看清再按，下一个是 ' + (expected===' ' ? '空格' : expected) + '！')
    if (state.animate && el) el.animate([
      {transform:'translateX(-5px)'},{transform:'translateX(5px)'},{transform:'translateX(0)'}
    ],{duration:150})
  }
  function rate() { return PracticeStats.speed(game) }
  function accuracy() { return PracticeStats.percent(game) }
  function stats() {
    $('#chain').textContent = '连击 × ' + game.streak
    $('#velocity').textContent = (game.elapsed>=1000 ? rate() : '—') + ' 键/分'
    $('#aim').textContent = '准确率 ' + accuracy()
  }

  // Fill the race with whole words. Prefer an exact fit to the 30-second
  // target; when the chosen group has e.g. only even lengths, round up.
  function wordRace(pool, goal) {
    const lengths = [...new Set(pool.map(item=>item.keys.length))]
    const fits = [true]
    let n = 0
    while (n < goal || !fits[n]) {
      n++
      fits.push(lengths.some(len=>fits[n-len]))
    }
    const words = []
    while (n) {
      const possible = pool.filter(item => fits[n-item.keys.length])
      const unused = possible.filter(item=>!words.includes(item))
      const fresh = possible.filter(item=>item !== words.at(-1))
      const choice = random(unused.length ? unused : fresh.length ? fresh : possible)
      words.push(choice)
      n -= choice.keys.length
    }
    return words
  }
  function letters(n,d) {
    const pool = d === 0 ? 'ASDFGHJKL' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
    let keys = ''
    while (keys.length < n) keys += random(pool.replace(keys.at(-1)||'',''))
    return keys
  }
  const label = word => word.text + (word.pinyin ? ' · '+word.pinyin : '')
  const rally = {
    init() {
      game.index = game.offset = 0
      $('.rush-track').innerHTML = `<div class="checker"></div>${['rabbit','cat','chick'].map((name,i)=>
        `<div id="kart-${name}" class="kart" style="--lane:${36+i*22}%">${sprite('kart-'+name)}</div>`
      ).join('')}<div id="race-banner"></div>`
      this.draw()
      this.update()
    },
    draw() {
      const item = game.words[game.index]
      const offset = game.offset
      const start = Math.min(Math.max(0,offset-1),Math.max(0,item.keys.length-9))
      $('#race-keys').innerHTML = [...item.keys.slice(start,start+9)].map((c,i)=>{
        const status = start+i === offset ? 'needed' : start+i<offset ? 'typed' : ''
        return `<b class="${status}" data-key="${c}">${c===' '?'空格':c}</b>`
      }).join('')
      $('#race-banner').textContent = item.text ? label(item) : '你是粉色小猫车'
      $('#objective').textContent = game.correct + ' / ' + game.goal + ' 键'
      $('#kart-cat').style.left = (8 + 81*game.correct/game.goal) + '%'
    },
    update() {
      const t = game.elapsed
      const leader = Math.min(t/30000,1)
      const rival = Math.min(t/36000,1)
      $('#kart-rabbit').style.left = (8 + 81*leader) + '%'
      $('#kart-chick').style.left = (8 + 81*rival) + '%'
      const player = game.correct/game.goal
      const standing = '第 ' + (1 + Number(player < leader) + Number(player < rival)) + ' 名'
      if ($('#standing').textContent !== standing) $('#standing').textContent = standing
      timer(t<30000 ? 30000-t : 36000-t)
      if (t>=30000 && !game.passed) {
        game.passed = true
        signal('蓝车冲线了！还有机会超过黄车。')
      }
      if (t>=36000) {
        game.elapsed = 36000
        finish(false,'时间到啦',`还差 ${game.goal-game.correct} 键就到终点。试试慢一点的速度！`)
      }
    },
    key(c) {
      const item = game.words[game.index]
      const target = item.keys[game.offset]
      record(c,item,game.offset,game)
      if (target!==c) return wrong(target,$('#race-keys .needed'))
      hit()
      game.offset++
      const kart = $('#kart-cat')
      if (state.animate) {
        kart.classList.remove('jet')
        void kart.offsetWidth
        kart.classList.add('jet')
      }
      if (game.correct === game.goal) {
        kart.style.left = '89%'
        const first = game.elapsed<30000
        return finish(first,first ? '小猫第一个冲线！' : '第二名，冲线啦！',
          first ? '比蓝车快了 ' + timeText(30000-game.elapsed)+' 秒。' : '离第一名只差 ' +timeText(game.elapsed-30000)+' 秒。')
      }
      if (game.offset === item.keys.length) {
        if (item.keys.length>1 && game.streak%5) audio.cue('step')
        game.index++
        game.offset = 0
      }
      this.draw()
    }
  }

  function shuffled(source) {
    const list = [...source]
    for (let i=list.length-1;i>0;i--) {
      const j = Math.floor(Math.random()*(i+1))
      ;[list[i],list[j]] = [list[j],list[i]]
    }
    return list
  }
  const orchard = {
    init() {
      game.wave = 0
      game.hearts = 3
      game.caught = 0
      game.seen = new Set()
      $('.rush-track').innerHTML = [0,1,2].map(lane=>
        `<div class="garden-lane" style="top:${20+lane*30}%">${sprite('blossom','guard')}</div>`
      ).join('')
      this.wave(0)
      this.update()
    },
    wave(start) {
      game.wave++
      game.lock = null
      game.bugs = []
      const order = shuffled([0,1,2])
      const initial = new Set()
      const paths = document.querySelectorAll('.garden-lane')
      let accumulated = 0
      for (const lane of order) {
        let word
        if (game.items.length) {
          const unused = game.items.filter(w => !game.bugs.some(b=>b.word===w))
          const options = unused.filter(w => !initial.has(w.keys[0]))
          const fresh = options.filter(w => !game.seen.has(w))
          word = random(fresh.length ? fresh : options.length ? options : unused.length ? unused : game.items)
          game.seen.add(word)
        } else {
          do { word = {keys:letters(2+game.d, game.d)} } while (initial.has(word.keys[0]))
        }
        initial.add(word.keys[0])
        const el = document.createElement('div')
        el.className = 'bug'
        el.dataset.lane = lane
        el.dataset.word = word.keys
        el.innerHTML = sprite(lane===order[1]?'snail':'beetle')+'<div class="bug-tag"></div>'
        paths[lane].append(el)
        const duration = word.keys.length*60000/game.pace
        accumulated += duration
        game.bugs.push({lane,el,word,pos:0,start,duration:accumulated})
      }
      // Three successive deadlines within each wave. The first target
      // gets a little reading time. Later waves fly closer to target pace.
      const factor = [1.28,1.1,1][game.wave-1]
      game.bugs.forEach((b,i)=>{
        b.x = [64,75,86][i]
        b.end = start + (b.duration*.85 + accumulated*.15)*factor
      })
      this.mark()
    },
    mark() {
      const current = game.lock || game.bugs[0]
      for (const b of game.bugs) {
        const selected = current === b
        b.el.classList.toggle('priority', selected)
        const tag = b.el.querySelector('.bug-tag')
        const letters = b.word.keys
        tag.innerHTML = '<span class="solved">'+letters.slice(0,b.pos)+'</span>' +
          (selected ? '<strong>'+letters[b.pos]+'</strong>'+letters.slice(b.pos+1) : letters)
        if (b.word.text) {
          const t = document.createElement('small')
          t.textContent = b.word.text
          tag.prepend(t)
        }
        tag.style.setProperty('--word-size', Math.max(6,letters.length))
      }
      $('#standing').textContent = '♥'.repeat(game.hearts) + '♡'.repeat(3-game.hearts)
      $('#objective').textContent = '第 ' + game.wave + ' / 3 波　击退 ' + game.caught
    },
    remove(b) {
      b.el.remove()
      if (game.lock===b) game.lock = null
      game.bugs.splice(game.bugs.indexOf(b),1)
      if (!game.hearts) return finish(false,'小虫溜进了花园',`你击退了 ${game.caught} 只。下次先打黄箭头标记的目标！`)
      if (!game.bugs.length) {
        if (game.wave===3) return finish(true,'守住花园啦！',`击退 ${game.caught} 只小虫，保住了 ${game.hearts} 颗心。`)
        this.wave(Math.min(game.elapsed,b.end))
        signal('第 ' + game.wave + ' 波来了，小虫加快了脚步！')
      } else this.mark()
    },
    update() {
      while (game.bugs.length && game.bugs[0].end <= game.elapsed) {
        game.hearts--
        game.streak = 0
        audio.cue('leak')
        signal('少了一颗心！先看最靠近花朵的小虫。')
        this.remove(game.bugs[0])
        if (game.phase==='result') return
      }
      for (const b of game.bugs) {
        const remaining = (b.end-game.elapsed)/(b.end-b.start)
        b.el.style.left = (14 + (b.x-14)*remaining)+'%'
        b.el.classList.toggle('danger',remaining<.23)
      }
      timer(game.bugs[0].end - game.elapsed)
    },
    key(c) {
      const b = game.lock || game.bugs.find(b=>b.word.keys[0]===c) || game.bugs[0]
      const expected = b.word.keys[b.pos]
      record(c,b.word,b.pos,b)
      if (c!==expected) return wrong(expected,b.el.querySelector('.bug-tag'))
      hit()
      game.lock = b
      b.pos++
      if (state.animate) {
        const spark = document.createElement('i')
        spark.className = 'pollen'
        const lane = b.el.parentNode
        lane.append(spark)
        const target = b.el.style.left
        spark.animate([{left:'7%'},{left:target}],{duration:145}).onfinish = ()=>spark.remove()
        lane.querySelector('.guard').animate([{scale:1},{scale:1.14},{scale:1}],{duration:200})
      }
      if (b.pos===b.word.keys.length) {
        game.caught++
        audio.cue('pop')
        this.remove(b)
        if (game.phase==='playing') this.update()
      } else this.mark()
    }
  }

  function finish(reached, title, detail) {
    phase('result')
    cancelAnimationFrame(frame)
    const {g,d,lobby,pace,longest} = game
    const win = reached && PracticeStats.qualified(game)
    root().dataset.win = String(win)
    Learning.finishClock(game.elapsed-(game.lastInput||0))
    const {earned,improved}=GameRecords.finish(game,win)
    if (win) audio.win()
    else audio.cue('settle')
    consecutive++
    const tip = win ? earned ? '获得新奖章！' : improved ? '刷新了这类输入的纪录！' : '挑战成功，试试再加快一点！' :
      reached ? '再练准一点，准确率到 90% 就能拿奖章。' : '再来一次，试试超过刚才的自己！'
    signal(consecutive%3===0 ? '完成三轮了，先放松手指，看看远处吧。' : tip)
    const item = g ? 'blossom' : 'kart-cat'
    root().innerHTML = `<div class="rush-end">${sprite(item)}
      <h2>${title}</h2><p>${GameRecords.labels[game.subject]} · ${detail} ${earned ? '★ 获得奖章' : win ? (improved?'★ 新纪录':'挑战成功') : reached ? '准确率达到 90% 可得奖章。' : ''}</p>
      <div class="recap">
        <div><b id="rate">${rate()}</b>正确键 / 分</div><div><b id="accuracy">${accuracy()}</b>准确率</div>
        <div><b>${longest}</b>最高连击</div><div><b>${timeText(game.elapsed)}s</b>用时</div>
      </div>
      <div class="choices"><button id="lobby">换个游戏</button><button class="primary" id="replay">再试一次</button>
      ${win && pace<180 ? '<button id="push">加速 6 键/分</button>' : ''}</div></div>`
    $('#lobby').onclick = lobby
    $('#replay').onclick = () => open(g,d,lobby)
    if ($('#push')) $('#push').onclick = () => { open(g,d,lobby); setPace(6) }
  }
  return {active,theme,cards,open,key,leave,pause,togglePause}
})()
