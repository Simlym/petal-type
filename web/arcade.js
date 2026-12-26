// A round belongs to its screen. Only records and difficulty survive leaving it.
window.Arcade = (() => {
  'use strict'
  const levels = ['轻松', '进阶', '高手']
  const games = [
    {art:'sky', name:'星星接住啦', unit:'颗星', goals:[10,16,24],
      line:'按下星星里的字母，接住它！', modes:['中排 4 键 · 星星会等你','中排字母 · 慢速下落','26 个字母 · 快速下落']},
    {art:'pond', name:'青蛙跳荷叶', unit:'朵花', goals:[3,4,5],
      line:'按相邻荷叶的字母，去采花！', modes:['9 片荷叶 · 采 3 朵花','12 片荷叶 · 采 4 朵花','15 片荷叶 · 采 5 朵花']},
    {art:'road', name:'小猫快递员', unit:'封信', goals:[4,5,6],
      line:'拼出信封上的词，送信到家！', modes:['英文短词 · 4 封信','中文拼音 · 5 封信','英文短语 · 6 封信']}
  ]
  const words = [
    'CAT猫 DOG狗 SUN太阳 RED红色 BOX盒子 BEE蜜蜂 TEA茶 EGG鸡蛋 KEY钥匙 SKY天空 MOON月亮 FISH鱼 BOOK书 MILK牛奶 DUCK鸭子 CAKE蛋糕 TREE树 BIRD小鸟 KITE风筝 STAR星星 FROG青蛙 LION狮子 SNOW雪 BLUE蓝色 WISH愿望 PLAY玩',
    'HUA花 CAO草 SHUI水 XIAOMAO小猫 HUADUO花朵 SHUGUO蔬果 TIANKONG天空 FENG风 XINGXING星星 PINGGUO苹果 HUOCHE火车 MIANBAO面包 CAIHONG彩虹 XUEHUA雪花 HEYE荷叶 XIAONIAO小鸟 TAIYANG太阳 YUELIANG月亮 XIAOYU小鱼 SHULIN树林 HULI狐狸 XIAOTU小兔 HAIYANG海洋 FANGZI房子 HUAER花儿 FENGZHENG风筝',
    'BLUE_SKY蓝天 RED_ROSE红玫瑰 I_CAN_RUN我会跑 MY_PET我的宠物 LITTLE_CAT小猫 OPEN_IT打开它 GREEN_TEA绿茶 WHITE_SNOW白雪 GOOD_DAY美好的一天 HAVE_FUN玩得开心 LET_US_GO我们走吧 PINK_HAT粉色帽子 FLY_HIGH高高飞 UP_AND_DOWN上上下下 HAPPY_DOG快乐的小狗 HELLO_MOM妈妈好 SWIM_FAST游得快 ICE_CREAM冰淇淋 GOOD_LUCK祝你好运 I_LIKE_YOU我喜欢你 MAKE_A_WISH许个愿 SING_A_SONG唱首歌 AT_HOME在家里 MY_FRIEND我的朋友'
  ].map(bank => bank.split(' ').map(item => {
    const [,word,meaning] = item.match(/^([A-Z_]+)(.+)$/)
    return {word:word.replaceAll('_',' '), meaning}
  }))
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
  const shuffle = source => {
    const deck = [...source]
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i+1))
      ;[deck[i],deck[j]] = [deck[j],deck[i]]
    }
    return deck
  }
  let round, frame, lastTime
  function mount() {
    leave()
    audioSettings()
    const d = state.difficulty
    const medals = GameRecords.medals()
    // Left to right, matching the five painted machines.
    const machines = [...games, ...Rush.cabinets(d)]
    root().innerHTML = `<div class="arcadeRoom">
      <div class="arcadeBar">
        <button id="backDistrict">‹ 回社区</button><h1>游戏中心</h1>
        <div class="switch" role="group" aria-label="游戏难度">${levels.map((label,i) =>
          `<button data-level="${i}" aria-pressed="${i===d}">${label}</button>`).join('')}</div>
        <button id="arcade-badges">🏆 奖章 ${medals.size} / 15 · 查看纪录 ›</button>
      </div>
      <div class="cabinets">${machines.map(({name,art,modes,hint},i) => {
        const best = GameRecords.best(art,d)
        const old = state.records[art+d]
        const label = GameRecords.labels[School.mode()]
        const record = modes
          ? old && (!best || old>best.score) ? '历史 '+old+' 分' : best ? '最好 '+best.score+' 分' : '开始游戏 ›'
          : best ? label+' ★ '+best.speed+' 键/分' : old ? '历史 '+old+' 键/分' : label+'挑战 ›'
        return `<button data-game="${i}">
          <b>${medals.has(art+d) ? '🏅' : ''}${name}</b>
          <span class="machineInfo"><small>${modes ? modes[d] : hint}</small>
            <span class="record">${record}</span></span>
        </button>`
      }).join('')}</div></div>`
    $('#backDistrict').onclick = () => showPage('classroom','district')
    $('#arcade-badges').onclick = GameRecords.show
    root().querySelectorAll('[data-level]').forEach(btn => {
      btn.onclick = () => {
        state.difficulty = +btn.dataset.level
        save()
        mount()
        root().querySelector('[data-level][aria-pressed=true]').focus({preventScroll:true})
      }
    })
    root().querySelectorAll('[data-game]').forEach(btn => btn.onclick = () => start(+btn.dataset.game))
  }
  function start(index) {
    leave()
    if (index >= games.length) return Rush.open(index - games.length, state.difficulty, mount)
    const game = games[index], d = state.difficulty
    round = {index, d, game, art:game.art, subject:GameRecords.type(game.art,d),
      correct:0, attempts:0, elapsed:0, goal:game.goals[d], progress:0, score:0, streak:0, jumps:0, paused:false}
    audioSettings()
    root().innerHTML = `<div class="line game-top">
      <button class="pick" id="lobby">‹ 返回</button><h1>${game.name}</h1><small>${levels[d]}</small>
      <span id="goal"></span><button id="pause" class="circle" title="暂停或继续（Esc）" aria-label="暂停"><svg viewBox="0 0 24 24"><path d="M8 5v14m8 0V5" stroke-width="4"/></svg></button>
      </div><div class="arena"><div id="field" class="scene ${game.art}"></div>
      <div id="rest" hidden><button class="primary" id="continue">${icon('play')}继续游戏</button></div></div>
      <div class="game-foot"><b id="score"></b><span id="mission"></span><b id="combo"></b></div>`
    $('#lobby').onclick = mount
    $('#pause').onclick = togglePause
    $('#continue').onclick = togglePause
    signal(game.line)
    ;[sky, pond, road][index].init()
    round.origin=performance.now()
    Learning.cue()
    stats()
    if (index === 0) fly()
  }
  function stats() {
    const r = round
    $('#goal').textContent = r.progress + ' / ' + r.goal + ' ' + r.game.unit
    $('#score').textContent = '得分 ' + r.score
    $('#combo').textContent = r.index === 1 ? '跳了 ' + r.jumps + ' 步' : '连击 × ' + r.streak
  }
  function good(points = 10) {
    round.streak++
    round.score += points + (round.index === 0 ? Math.min(round.streak-1, 5) : 0)
    audio.hit(round.streak-1)
    hop()
    signal(round.streak % 8 === 0 ? '小爪子都要跟不上你啦！' : round.game.line)
  }
  function miss(hint) {
    round.streak = 0
    signal(hint)
  }
  function finish() {
    const {game,index,d,goal,score,subject} = round
    const {earned,improved,result:metrics,best}=GameRecords.finish(round,true)
    const old=state.records[game.art+d] || 0
    const message=earned?'获得新奖章':improved && score>old?'新纪录！':'最好 '+Math.max(old,best.score)+' 分'
    leave()
    audioSettings()
    audio.win()
    consecutive++
    signal(consecutive % 3 ? (!earned ? '这次也完成啦，要不要换个游戏？' : '这枚奖章送给你，猜猜下次会遇见什么？') : '完成三轮啦，伸伸手，看看远处吧。')
    const result = [`接住了 ${goal} 颗星星`, `采到了 ${goal} 朵花`, `送出了 ${goal} 封信`][index]
    root().innerHTML = `<div class="game-end">
      <div class="medal">${star}</div><h2>${result}！</h2>
      <p>${game.name} · ${levels[d]}　<b>${score} 分</b>　${message}</p>
      <div class="roundStats">${GameRecords.labels[subject]}　${metrics.speed} 正确键/分　准确率 ${PracticeStats.percent(metrics)}</div>
      <div class="choices"><button id="lobby">换个游戏</button><button id="replay" class="primary">再玩一次</button>
      ${d<2 ? '<button id="harder">试试' + levels[d+1] + '</button>' : ''}</div></div>`
    $('#lobby').onclick = mount
    $('#replay').onclick = () => start(index)
    if ($('#harder')) $('#harder').onclick = () => { state.difficulty++; save(); start(index) }
  }
  function leave() {
    GardenStory.leave()
    Rush.leave()
    cancelAnimationFrame(frame)
    round = null
  }
  function pause() {
    if (GardenStory.active()) return GardenStory.pause()
    if (Rush.active()) return Rush.pause()
    if (!round || round.paused) return
    cancelAnimationFrame(frame)
    round.held=performance.now()
    round.paused = true
    audioSettings()
    $('#rest').hidden = false
    $('#pause').innerHTML = icon('play')
    $('#pause').setAttribute('aria-label','继续')
    signal('休息一下吧，按 Esc 或点继续就能回来。')
  }
  function togglePause() {
    if (GardenStory.active()) return GardenStory.toggle()
    if (Rush.active()) return Rush.togglePause()
    if (!round) return
    if (!round.paused) return pause()
    round.origin+=performance.now()-round.held
    round.paused = false
    Learning.cue()
    audioSettings()
    $('#rest').hidden = true
    $('#pause').innerHTML = '<svg viewBox="0 0 24 24"><path d="M8 5v14m8 0V5" stroke-width="4"/></svg>'
    $('#pause').setAttribute('aria-label','暂停')
    signal(round.game.line)
    if (round.index === 0) fly()
  }
  function key(char) {
    if (GardenStory.active()) return GardenStory.key(char)
    if (Rush.active()) return Rush.key(char)
    if (!round || round.paused) return
    ;[sky, pond, road][round.index].key(char)
    stats()
    if (round.progress >= round.goal) finish()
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
    round.elapsed=elapsed
    round.attempts++
    if (c===target) round.correct++
    Learning.press({module:round.game.art,course:round.d+'/'+round.subject,activeMs,attempt:round.attempt ||= {},
      actual:c,target,item,pos})
  }
  function roadItem({meaning,word}) {
    if (round.d!==1) return {text:meaning,keys:word}
    const py=pinyinPro.pinyin(meaning,{toneType:'none'})
    return {text:meaning,keys:word,pinyin:py.replaceAll(' ','').toUpperCase()===word?py:word}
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
        $('#field').append(el)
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
      const field = $('#field')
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
    init() {
      round.queue = Learning.prefer(shuffle(words[round.d]),q=>Learning.wordScore(roadItem(q)),2).slice(0, round.goal)
      round.offset = 0
      round.mistakes = 0
      $('#field').innerHTML = `<div class="postcard"><div>${letter}<strong></strong></div><div id="spelling"></div></div>
        <div class="postbox"><i></i>✉</div><div class="courier">${cat}${letter}</div>`
      $('#mission').textContent = ['跟着粉色字母拼英文','用英文键盘打拼音，不用选字','记得用空格分开单词哦！'][round.d]
      this.draw()
    },
    draw() {
      const {word,meaning} = round.queue[round.progress]
      $('.postcard strong').textContent = meaning
      $('#spelling').innerHTML = [...word].map((c,i) => {
        const cls = i<round.offset ? 'sent' : i===round.offset ? 'needed' : ''
        return `<b class="${cls}${c===' '?' space':''}">${c===' '?'空格':c}</b>`
      }).join('')
      const courier = $('#field .courier')
      courier.style.left = (8 + 78 * (round.progress + round.offset/word.length)/round.goal) + '%'
      if (state.animate) courier.firstChild.animate([{transform:'translateY(0)'},{transform:'translateY(-15%)'},{transform:'translateY(0)'}],{duration:175})
    },
    key(c) {
      const target = round.queue[round.progress].word
      const letter = target[round.offset]
      record(c,letter,roadItem(round.queue[round.progress]),round.offset)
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
        if (round.progress<round.goal) audio.cue('step')
        sparkle($('.postcard strong'))
        signal('信送到啦！我们再出发吧。')
      }
      if (round.progress < round.goal) this.draw()
    }
  }
  const theme = () => GardenStory.active() ? GardenStory.theme() : Rush.active() ? Rush.theme() : round?.paused ? 'paused' : round?.game.art || 'meadow'
  return {mount,key,pause,togglePause,leave,theme}
})()
