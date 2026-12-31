// A round belongs to its screen. Only records and difficulty survive leaving it.
window.Arcade = (() => {
  'use strict'
  const {levels} = ArcadeCatalog
  const frog = `<svg class="froggie" viewBox="0 0 40 32" aria-hidden="true" stroke-linejoin="round">
    <ellipse cx="20" cy="29" rx="17" ry="2.5" fill="#226849" opacity=".35" stroke="none"/>
    <path fill="#8dc936" d="M8 28Q1 29 3 24Q4 21 9 22L12 17H28L31 22Q36 21 37 24Q39 29 32 28Z"/>
    <ellipse cx="20" cy="24" fill="#fff2bb" rx="9" ry="5"/>
    <path fill="#a9e052" d="M5 11C2 -1 17 -2 17 6H23C24 -2 39 -1 35 11C47 28 -7 28 5 11Z"/>
    <g fill="#fff"><circle cx="11" cy="8" r="5"/><circle cx="29" cy="8" r="5"/></g>
    <path d="M11 7v2M29 7v2M16 15q4 5 8 0" stroke-width="2.2"/>
    <path d="M7 15h4m18 0h4" stroke="#fc926c" stroke-width="3"/>
  </svg>`
  const star = `<svg class="star-shape" viewBox="0 0 60 60" aria-hidden="true"><path fill="#ffdb44" d="M27 6Q30 0 33 6L40 19 55 21Q61 22 56 27L46 37 49 52Q50 58 44 55L30 48 16 55Q10 58 11 52L14 37 4 27Q-1 22 5 21L20 19Z"/><path d="M9 25L23 23 30 10" stroke="#fff9bd" stroke-width="4"/></svg>`
  const letter = `<svg class="envelope" viewBox="0 0 42 32" aria-hidden="true"><rect x="2" y="3" width="38" height="26" rx="3" fill="#fff6d7"/><path d="M3 6l18 14 18-14M3 27l12-11m12 0 12 11"/><path fill="#ff6c85" d="M21 23C6 14 18 9 21 14C24 9 36 14 21 23Z"/></svg>`

  const cat = '<img alt="小猫" src="cat.svg">'
  const root = () => $('#arcade')
  const {shuffle} = GameBank
  let round, frame, lastTime, current
  // One owner for input, pause and cleanup. Each mode keeps its own clock.
  function activate(mode) {
    for(const name of ['key','pause','togglePause','leave','theme']) {
      if(typeof mode?.[name]!=='function') throw Error('Missing arcade handler: '+name)
    }
    leave()
    current=mode
  }
  function leave() {
    const old=current
    current=null
    GameCoach.leave()
    old?.leave()
  }
  function mount() {
    leave()
    audioSettings()
    ArcadeLobby.render(root(),start)
  }
  function start(game,previous=0) {
    leave()
    const d = state.difficulty
    if (game.open) return game.open(game.art,d,mount)
    const choice=game.bank && GameBank.choice()
    const bank=choice && GameBank.resolve(choice,d)
    if(bank && !bank.items.length) {
      mount()
      return BankPicker.open(start,game)
    }
    activate(standard)
    const pace=bank && choice.adaptive ? ArcadePace.create(d,previous) : null
    round = {d, game, bank, pace, art:game.art, subject:bank?.subject || GameRecords.type(game.art,d),
      correct:0, attempts:0, elapsed:0, ...ArcadeCatalog.objective(game,d,bank), progress:0, score:0, streak:0, jumps:0, paused:false}
    audioSettings()
    root().innerHTML = `<div class="play-world"><div class="line game-top">
      <button class="pick" id="lobby">‹ 返回</button><h1>${game.name}<small>${levels[d]}</small></h1>
      <span id="mission"></span><span id="paceHint" hidden></span>
      <span id="goal"></span><button id="pause" class="circle" title="暂停或继续（Esc）" aria-label="暂停"><svg viewBox="0 0 24 24"><path d="M8 5v14m8 0V5" stroke-width="4"/></svg></button>
      </div><div class="arena"><div id="field" class="scene ${game.art}"><div class="play-space"></div></div>
      <div id="rest" hidden><button class="primary" id="continue">${icon('play')}继续游戏</button></div></div>
      <div class="game-foot"><b id="score"></b><b id="combo"></b></div></div>`
    $('#lobby').onclick = mount
    $('#pause').onclick = togglePause
    $('#continue').onclick = togglePause
    signal(game.line)
    $('#field').style.backgroundImage = 'url("'+game.background+'")'
    GameCoach.mount()
    game.play.init(round)
    round.origin=performance.now()
    Learning.cue()
    stats()
    resumeRound()
  }
  const paceLabels=['慢慢来','放轻松','自适应','很熟练','挑战中']
  function paceStatus(r) {
    const level=r.pace.level
    const badge=$('.game-top small')
    if(badge.dataset.pace!==String(level)) {
      badge.dataset.pace=level
      badge.textContent=levels[r.d]+' · '+paceLabels[level+2]
    }
    const target=level<0 && !r.busy && r.progress<r.goal && r.game.play.hintKey?.(r)
    $('#mission').hidden=!!target
    const hint=$('#paceHint')
    hint.hidden=!target
    if(target) {
      const i=fingerFor(target)
      hint.textContent=(i<4?'左手':'右手')+fingers[i]+' 按 '+target
    }
  }
  function stats() {
    const r = round
    if(r.pace) paceStatus(r)
    $('#goal').textContent = r.progress + ' / ' + r.goal + ' ' + r.unit
    $('#score').textContent = '得分 ' + r.score
    $('#combo').textContent = r.game.jumps ? '跳了 ' + r.jumps + ' 步' : '连击 × ' + r.streak
  }
  function good(points = 10, effect) {
    round.streak++
    round.score += points + (round.game.bonus ? Math.min(round.streak-1, 5) : 0)
    audio.hit(round.streak-1, effect)
    hop()
    signal(round.streak % 8 === 0 ? '小爪子都要跟不上你啦！' : round.game.line)
  }
  function miss(hint) {
    round.streak = 0
    signal(hint)
  }
  function finish() {
    const {game,d,goal,score,subject,verb,unit,pace} = round
    const missed=round.missedKeys
    const summary=GameRecords.finish(round,true)
    const {earned,improved,result:metrics,best}=summary
    const roundLabel=round.bank?GameRecords.practiceLabel(subject):GameRecords.labels[subject]
    const old=round.bank?0:state.records[game.art+d] || 0
    const message=earned?'获得新奖章':improved && score>old?'新纪录！':'最好 '+Math.max(old,best.score)+' 分'
    leave()
    audioSettings()
    audio.win()
    signal(!earned ? '这次也完成啦，要不要换个游戏？' : '这枚奖章送给你，猜猜下次会遇见什么？')
    const result = (verb || '完成了')+' '+goal+' '+unit
    root().innerHTML = `<div class="play-world victory"><div class="game-end">
      <div class="medal">${star}</div><h2>${result}！</h2>
      <p>${game.name} · ${levels[d]}　<b>${score} 分</b>　${message}</p>
      <div class="roundStats">${roundLabel}　${metrics.speed} 正确键/分　准确率 ${PracticeStats.percent(metrics)}</div>
      <div class="choices"><button id="lobby">换个游戏</button><button id="replay" class="primary">再玩一次</button>
      ${d+1<levels.length ? '<button id="harder">试试' + levels[d+1] + '</button>' : ''}</div></div></div>`
    GameFeedback.show($('.game-end'),missed,summary)
    $('.play-world').style.backgroundImage = 'url("'+game.background+'")'
    $('#lobby').onclick = mount
    $('#replay').onclick = () => start(game,pace?.level)
    if ($('#harder')) $('#harder').onclick = () => { state.difficulty++; save(); start(game) }
  }
  function stopRound() {
    round?.game.play.leave?.(round)
    cancelAnimationFrame(frame)
    round = null
  }
  function pause() {
    if (!round || round.paused) return
    cancelAnimationFrame(frame)
    round.held=performance.now()
    GameCoach.pause(true)
    round.paused = true
    audioSettings()
    $('#rest').hidden = false
    $('#pause').innerHTML = icon('play')
    $('#pause').setAttribute('aria-label','继续')
    signal('休息一下吧，按 Esc 或点继续就能回来。')
  }
  function togglePause() {
    if (!round) return
    if (!round.paused) return pause()
    round.origin+=performance.now()-round.held
    GameCoach.pause(false)
    round.paused = false
    Learning.cue()
    audioSettings()
    $('#rest').hidden = true
    $('#pause').innerHTML = '<svg viewBox="0 0 24 24"><path d="M8 5v14m8 0V5" stroke-width="4"/></svg>'
    $('#pause').setAttribute('aria-label','暂停')
    signal(round.game.line)
    resumeRound()
  }
  // Keep timed targets and settling boards on the same pause/leave clock as stars.
  function resumeRound() {
    if (!round.game.play.tick) return round.game.resume?.()
    lastTime = performance.now()
    function tick(now) {
      const dt = Math.max(0, now-lastTime)
      lastTime = now
      if (round.game.play.tick(round,dt)) {
        stats()
        if (!round.busy && round.progress >= round.goal) return finish()
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  function key(char) {
    if (!round || round.paused || round.busy) return
    round.game.play.key(char,round,record)
    GameCoach.respond()
    stats()
    if (!round.busy && round.progress >= round.goal) finish()
  }
  function sparkle(el) {
    if (!state.animate) return
    const rect = el.getBoundingClientRect()
    const burst = document.createElement('span')
    burst.className = 'spark'
    burst.textContent = '✦'
    burst.style.left = rect.left + rect.width/2 - 10 + 'px'
    burst.style.top = rect.top + 'px'
    document.body.append(burst)
    setTimeout(() => burst.remove(),500)
  }
  // The first tier parks each falling letter until the player is ready.
  // A missed star respawns in the other tiers. Earned points never disappear.
  function fly() {
    lastTime = performance.now()
    function tick(t) {
      const dt = Math.max(0, Math.min(t-lastTime, 100))
      lastTime = t
      for (const s of round.stars) {
        s.y += dt/s.period
        if (s.y > 1) {
          if (round.d === 0) s.y = 1
          else {
            GameCoach.timeout()
            round.streak = 0
            sky.spawn(s)
            stats()
          }
        }
        s.el.style.top = (15 + 70*s.y) + '%'
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
  }
  function record(c,target,item,pos) {
    const elapsed=performance.now()-round.origin
    const activeMs=elapsed-round.elapsed
    if(round.pace) {
      const ms=elapsed-Math.max(round.elapsed,round.lastTimeout || 0)
      round.pace.press(c===target,ms)
    }
    round.elapsed=elapsed
    GameFeedback.record(round,c,target)
    round.attempts++
    if (c===target) round.correct++
    if(round.bank && round.subject==='letters') item=undefined
    const campus=round.bank?.source==='names'
    if(campus && item) item={...item,text:''}
    Learning.press({module:round.game.art,campus,course:round.d+'/'+round.subject,activeMs,attempt:round.attempt ||= {},
      actual:c,target,item,pos})
  }
  const sky = {
    init() {
      const n = round.d+2
      $('#mission').textContent = round.d ? '先接最下面的星星吧！' : '按 D、F、J、K 中亮出的字母'
      round.pool = ['DFJK','ASDFGHJKL','ABCDEFGHIJKLMNOPQRSTUVWXYZ'][round.d]
      round.stars = []
      for (let i=0;i<n;i++) {
        const el = document.createElement('div')
        el.className = 'falling'
        el.style.left = 100*(i+.5)/n + '%'
        el.innerHTML = star + '<b></b>'
        $('.play-space').append(el)
        const s = {el}
        round.stars.push(s)
        this.spawn(s)
        s.y = .12 + .45*i/(n-1)
      }
    },
    spawn(s) {
      const used = round.stars.map(other => other.key)
      const choices=shuffle(round.pool).filter(c=>!used.includes(c))
      s.key = Math.random()<.5 ? Learning.prefer(choices,Learning.keyScore)[0] : choices[0]
      s.el.lastChild.textContent = s.key
      s.y = 0
      s.el.style.top = '15%'
      s.period = [8200,7400,5200][round.d] * (.88 + Math.random() * .25)
    },
    key(c) {
      const s = round.stars.find(star => star.key === c)
      record(c,s?.key ?? null)
      if (!s) return miss('挑一颗星星，按它肚子里的字母。')
      sparkle(s.el)
      good(10 + Math.round(5 * s.y))
      round.progress++
      this.spawn(s)
    }
  }


  const pond = {
    distance(a,b) {
      const w = round.width
      return Math.abs(a%w-b%w) + Math.abs(Math.floor(a/w)-Math.floor(b/w))
    },
    init() {
      round.width = 3+round.d
      round.cells = shuffle(['ASDFGHJKL','ERUIASDFJKL;', 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'][round.d]).slice(0, 3*round.width)
      round.at = round.width
      round.steps = 0
      const field = $('.play-space')
      field.style.setProperty('--cols', round.width)
      field.innerHTML = '<div class="pads">' + round.cells.map(c =>
        `<div class="pad" data-letter="${c}"><b>${c}</b></div>`).join('') + '</div><div class="jumper">' + frog + '</div>'
      this.target()
      this.draw()
      $('#mission').textContent = '上下左右跳，步数越少得分越高'
    },
    target() {
      const possibles = round.cells.map((c,i) => i).filter(i => this.distance(i, round.at) >= 2)
      const choices=shuffle(possibles)
      round.flower = Math.random()<.5 ? Learning.prefer(choices,i=>Learning.keyScore(round.cells[i]))[0] : choices[0]
      round.min = this.distance(round.flower, round.at)
      round.steps = 0
    },
    draw() {
      $('#field').querySelectorAll('.pad').forEach((el,i) => {
        el.classList.toggle('near',this.distance(round.at,i)===1)
        el.classList.toggle('here',round.at===i)
        el.classList.toggle('bloom',round.flower===i)
      })
      const player = $('.jumper')
      player.style.left = 10 + (round.at%round.width+.5) * 80 / round.width + '%'
      player.style.top = 8 + (Math.floor(round.at/round.width)+.5) * 84 / 3 + '%'
      if (state.animate) player.firstChild.animate([{transform:'translateY(0)'},{transform:'translateY(-42%)'},{transform:'translateY(0)'}], {duration:220})
    },
    key(c) {
      const to = round.cells.indexOf(c)
      const legal=to>=0 && this.distance(to,round.at)===1
      record(c,legal?c:null)
      if (!legal) {
        const near = round.cells.filter((_,i) => this.distance(i,round.at)===1)
        return miss('只跳到旁边亮着的荷叶哦！试试 ' + near.join('、') + '。')
      }
      round.at = to
      round.jumps++
      round.steps++
      if (to === round.flower) {
        good(30 + Math.max(0, 30-(round.steps-round.min)*5))
        if (round.progress+1<round.goal) audio.cue('water')
        sparkle($('.bloom'))
        round.progress++
        this.target()
      } else {
        audio.hit(round.steps)
        signal(round.game.line)
      }
      this.draw()
    }
  }
  const road = {
    hintKey:r=>r.queue[r.progress].keys[r.offset],
    init() {
      if(round.bank) $('.play-world').classList.add('bankRound')
      round.queue = GameBank.draw(round.bank || GameBank.mail(round.d),round.goal)
      if(round.pace) GameBank.adjustNext(round.bank,round.queue,0,round.pace.level)
      round.offset = 0
      round.mistakes = 0
      $('.play-space').innerHTML = `<div class="postcard"><div>${letter}<strong></strong></div><div id="spelling"></div></div>
        <div class="postbox"><i></i>✉</div><div class="courier">${cat}${letter}</div>`
      $('#mission').textContent = round.bank?GameBank.labels[round.bank.source]:['跟着粉色字母拼英文','用英文键盘打拼音，不用选字','记得用空格分开单词哦！'][round.d]
      this.draw()
    },
    draw() {
      const {keys:word,text:meaning} = round.queue[round.progress]
      $('.postcard strong').textContent = meaning
      GameBank.showKeys($('#spelling'),round.queue[round.progress],round.offset)
      const courier = $('#field .courier')
      courier.style.left = (8 + 78 * (round.progress + round.offset/word.length)/round.goal) + '%'
      if (state.animate) courier.firstChild.animate([{transform:'translateY(0)'},{transform:'translateY(-15%)'},{transform:'translateY(0)'}],{duration:175})
    },
    key(c) {
      const target = round.queue[round.progress].keys
      const letter = target[round.offset]
      record(c,letter,round.queue[round.progress],round.offset)
      if (letter !== c) {
        round.mistakes++
        return miss('下一步按 ' + (letter === ' ' ? '空格' : letter) + '，小猫在等你哦！')
      }
      // Keep different word lengths comparable. Every delivery is worth
      // 100 points, including a 30-point accuracy bonus.
      const base = n => Math.floor(n*70/target.length)
      good(base(round.offset+1) - base(round.offset))
      if (++round.offset === target.length) {
        round.score += Math.max(0, 30 - round.mistakes*5)
        round.mistakes = 0
        round.progress++
        round.offset = 0
        if (round.progress<round.goal) {
          if(round.pace) GameBank.adjustNext(round.bank,round.queue,round.progress,round.pace.level)
          audio.cue('step')
        }
        sparkle($('.postcard strong'))
        signal('信送到啦！我们再出发吧。')
      }
      if (round.progress < round.goal) this.draw()
    }
  }
  const games = [
    {art:'sky', play:sky, resume:fly, bonus:true, trim:'#654795', verb:'接住了', name:'星星接住啦', unit:'颗星', goals:[10,16,24],
      line:'按下星星里的字母，接住它！', modes:['中排 4 键 · 星星会等你','中排字母 · 慢速下落','26 个字母 · 快速下落']},
    {art:'pond', play:pond, jumps:true, trim:'#326d36', verb:'采到了', name:'青蛙跳荷叶', unit:'朵花', goals:[3,4,5],
      line:'按相邻荷叶的字母，去采花！', modes:['9 片荷叶 · 采 3 朵花','12 片荷叶 · 采 4 朵花','15 片荷叶 · 采 5 朵花']},
    {art:'road', play:road, bank:true, subject:d=>d===1?'zh':'en', trim:'#a33821', verb:'送出了', name:'小猫快递员', unit:'封信', goals:[4,5,6],
      line:'拼出信封上的词，送信到家！', modes:['英文短词 · 4 封信','中文拼音 · 5 封信','英文短语 · 6 封信']},
    {art:'rally', name:'海风赛车', timed:true, trim:'#145f89',
      hint:d=>'30 秒争冠 · '+Rush.paceFor('rally',d)+' 键/分', open:Rush.open},
    {art:'orchard', name:'花园保卫战', timed:true, trim:'#84420b',
      hint:()=>'快速挑战 · 绘本冒险', open:Rush.open}
  ]
  games.forEach(ArcadeCatalog.register)
  registerPicnicGames({good,miss,shuffle})
  const standard={
    key,pause,togglePause,leave:stopRound,
    theme:()=>round?.paused?'paused':round?.art || 'meadow',
    acceptsDigits:()=>round?.bank?.items.some(w=>/^[0-9]$/.test(w.keys))
  }
  return {mount,activate,leave,
    key:char=>current?.key(char),
    pause:()=>current?.pause(),
    togglePause:()=>current?.togglePause(),
    theme:()=>current?.theme() || 'meadow',
    acceptsDigits:()=>!!current?.acceptsDigits?.(),
    composing:()=>{if(current?.pauseOnComposition) current.pause()}
  }
})()
