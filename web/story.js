window.GardenStory = (() => {
  'use strict'
  const {seeds,pests,levels,create,chapters,bosses,upgrades}=StoryBattle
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
  const seedArt=id=>sprite(id<6?id:id+6)
  const pestArt=id=>sprite(id<6?id+6:id+9)
  const cardKeys=[0,1,2,3,4,5,-1,6,7,8]
  const best=()=>Number.isSafeInteger(state.storyEndless) && state.storyEndless>0?state.storyEndless:0
  const scenes=['day','moon','pond','snow','volcano','rainbow']
  const totalStars=()=>levels.reduce((n,_,i)=>n+stars(i),0)
  function ranks() {
    const total=totalStars()
    return seeds.map((_,i)=>Number(total>=5+i*5)+Number(total>=60+i*10))
  }
  function trophies() {
    const prizes=bosses.map((id,i)=>stars(i*10+9)?
      `<span title="${pests[id]}奖杯" aria-label="${pests[id]}奖杯">${pestArt(id)}</span>`:'').join('')
    return prizes?defs+`<div class="story-shelf">${prizes}</div>`:''
  }
  const letters='FJDKSLA;GHQWERTYUIOPZXCVBNM'
  let review,completed,companion,lastShot,lastStep,lastBite
  const selectPrompt='点击左侧卡片选择植物'
  const flying=new Set([4,6,7,12])
  function practice() {
    const missed=School.mode()==='letters'
      ? [...letters].filter(Learning.hasMistake).map(keys=>({keys}))
      : School.pool().filter(Learning.hasMistake)
    if (!missed.length) {
      $('.story-tip').textContent='当前范围没有待复习的错题。可以换个分组，或继续冒险。'
      return
    }
    start(1,false,missed)
  }
  const badges=[
    [1,2,3,8,4,9,5,10,7,11],
    [12,15,3,7,13,10,15,12,13,16],
    [14,17,7,3,17,15,9,14,13,18],
    [3,7,14,8,12,15,3,13,9,19],
    [4,8,9,17,4,6,12,10,13,20],
    [13,14,10,3,17,15,5,0,4,21]
  ]
  let chapter
  function open(exit) {
    Arcade.activate(GardenStory)
    back=exit
    chapter=chapters.findLastIndex((_,i)=>!i||stars(i*10-1))
    document.body.classList.add('story-open')
    map()
  }
  function map() {
    cancelAnimationFrame(frame)
    phase='map'
    battle=null
    audioSettings()
    const first=chapter*10
    root().innerHTML=defs+`<div class="story-head"><button id="story-exit">‹ 快速挑战</button>
      <strong>绘本冒险</strong><b>★ ${totalStars()} / ${levels.length*3}</b>
      <button id="story-guide">植物图鉴</button><button id="story-review">错题保卫战</button><button id="endless">无尽挑战 · 最高 ${best()} 波</button></div>
      <div id="story-book"></div>
      <div class="story-map ${scenes[chapter]}">${StoryScenes.scenery(chapter)}<div class="chapter-tabs">${chapters.map((name,i)=>
        `<button data-chapter="${i}" aria-pressed="${chapter===i}">${i+1}　${name}</button>`).join('')}</div>
      <div class="story-path">${StoryScenes.trail()}${levels.slice(first,first+10).map(([name],j)=>{
        const i=first+j, locked=i&&!stars(i-1)
        const [x,y]=StoryScenes.stops[j]
        return `<button style="left:${x}%;top:${y}%" class="${!locked&&!stars(i)?'next-stop':''} ${j===9?'final-stop':''}" data-stage="${i+1}" ${locked?'disabled':''}>
        <span class="story-medallion">${sprite(badges[chapter][j])}</span><b>${i+1} · ${name}</b>
        <small>${stars(i)?'★'.repeat(stars(i))+'☆'.repeat(3-stars(i)):locked?'待解锁':'出发 ›'}</small></button>`
      }).join('')}</div></div>
      <div class="story-tip">${first&&!stars(first-1)?'先守住第 '+first+' 关，即可进入'+chapters[chapter]+'。':'打字并守住花园得一星，准确率达到 90% 再得一星，同时剩余至少三颗心得三星。'}</div>`
    School.controls($('#story-book'),true,()=>{})
    $('#story-exit').onclick=back
    $('#story-guide').onclick=guide
    $('#story-review').onclick=practice
    $('#endless').onclick=()=>start(1,true)
    root().querySelectorAll('[data-chapter]').forEach(el=>el.onclick=()=>{chapter=+el.dataset.chapter; map()})
    root().querySelectorAll('[data-stage]').forEach(el=>el.onclick=()=>start(+el.dataset.stage))
  }
  function guide() {
    const growth=ranks()
    root().innerHTML=defs+`<div class="story-head"><button id="guide-back">‹ 选关</button>
      <strong>植物图鉴</strong><b>★ ${totalStars()} · 升级增加生命或爆炸伤害</b></div>
      <div class="plant-book">${seeds.map(([name,cost,unlock,tip],id)=>`
      <article data-plant="${id}" class="${growth[id]===2?'rare-bud':''}">${seedArt(id)}<div><b>${name}　☀ ${cost}</b><p>${id===0?'每 8 秒产阳光，白天 25，月夜 15':tip}</p>
      <small>${unlock===1||stars(unlock-2)?['★ '+(5+id*5)+' 升级','已升级 · ★ '+(60+id*10)+' 变色','稀有 · 星光装'][growth[id]]:'第 '+unlock+' 关解锁'}</small></div></article>`).join('')}</div>`
    $('#guide-back').onclick=map
  }
  const tips=['先选豆豆苗，种在箭头所在行的左侧。开战后打字收阳光。','栗子卫士放前排，给豆豆苗争取时间。','冰晶花可以让蜗牛走得更慢。','铁甲虫很耐打，试试同一行种两株豆豆苗。','爆爆果能炸开周围九格，等小虫靠近再用。','跳跳虫会跳过第一株植物。','飞行蜂只能用针刺球、打字或爆爆果对付。','试试先种雏菊，再用阳光补齐防线。','每 10、20、30 连击分别触发加速、冰冻和花瓣雨。','甲虫王蓄力时拼完目标打断冲撞，别让它越过左侧！']
  // A clear counts only after the typing goal. The quiet repair period has
  // no enemies or deadline and preserves the active word and retry state.
  function goal() {
    const [low,high]=[[8,20],[20,35],[30,45],[40,55],[50,70],[60,90]][battle.chapter]
    return Math.round(low+(high-low)*((battle.level-1)%10)/9)
  }
  function needsPractice() {
    return review?completed<5:correct<goal()
  }
  function cleared() {
    return !battle.endless && battle.hearts>0 && battle.cleared===battle.total
  }
  function hint() {
    if (review) return '拼完 5 个错题目标并守住花园。复习不改变冒险星级。'
    if (battle.endless) return '每两波选一次强化，每五波遇到首领。撑得越久，敌人越强！'
    const n=battle.level
    if (n===60) return '彩虹蝶后会回复生命并换行，拼完目标打断她！'
    if (n===50) return '熔岩龙王会喷火伤害整行，拼完目标打断它！'
    if (n===40) return '冰晶鹿王会冻结全部植物，拼完目标解冻！'
    if (n>50) return '彩虹格让植物加速 60%，每波会换位置。'
    if (n>40) return '熔岩格无法播种，每波移动一次，已种植物安全。'
    if (n>30) return '寒风会冻住植物，拼完一个目标就能解冻。'
    if (n===20) return '飞蛾女王会偷走 100 阳光，拼完目标打断她！'
    if (n===30) return '潮汐蟹王会伤害全场植物，拼完目标阻止潮水！'
    if (n===15) return '双生玫瑰可以同时照顾自己和相邻一行。'
    if (n===22) return '横行蟹走到中途会换行，小心旁边的防线。'
    return tips[n-1] || (n<=20?'月夜雏菊只产 15 阳光。闪光蛾会加速，试试瞌睡菇。':'左侧两列是陆地，蓝色水面可以种水晶莲。')
  }
  function start(level,endless=false,missed=null) {
    phase='ready'
    selected=null
    review=missed
    completed=0
    lastShot=lastStep=lastBite=-1
    companion=Classroom.storyCompanion()
    battle=create(level,effect,endless,ranks())
    if (!endless && !review) chapter=battle.chapter
    audioSettings()
    const cards=endless || level>=11?cardKeys:cardKeys.slice(0,7)
    views=new Map()
    pool=School.mode()==='letters'?[]:School.pool()
    correct=tries=streak=lastKey=remainder=messageUntil=0
    word=null
    root().innerHTML=defs+`<div class="story-head"><button id="story-map">‹ 选关</button>
      <strong>${review?'错题保卫战':endless?'无尽挑战':level+' · '+levels[level-1][0]}</strong><span id="story-pal" title="${companion.name}每打对 10 键送 25 阳光">${companion.art}<small></small></span><b id="story-wave"></b><b id="story-hearts"></b><button id="story-pause" disabled>暂停</button></div>
      <div class="story-field ${scenes[battle.chapter]}">${StoryScenes.scenery(battle.chapter)}<div id="story-note"></div>
      <div id="story-leader" hidden><b></b><progress aria-label="首领生命"></progress><span></span></div><div class="story-deck ${cards.length>7?"extended":""}"><strong id="story-sun"></strong>
      ${cards.map((i,k)=>{
        const [name,cost,unlock,tip]=seeds[i]||['铲子',0,1,'开战前全退，开战后退一半']
        const locked=!endless && level<unlock
        return `<button data-seed="${i}" aria-pressed="false" title="${locked?'第 '+unlock+' 关解锁':i===0&&battle.chapter===1?'每 8 秒产 15 阳光':tip}" ${locked?'disabled':''}>
        <small>${(k+1)%10}</small>${i===-1?StoryArt.shovel:seedArt(i)}<span>${name}<br>${locked?unlock+' 关':cost||'移除'}</span></button>`
      }).join('')}</div>
      <div class="story-grid">${Array.from({length:45},(_,i)=>`<button class="${battle.water(i)?'water-tile':''}" aria-label="第 ${Math.floor(i/9)+1} 行第 ${i%9+1} 列"></button>`).join('')}</div>
      <span id="story-cursor" aria-hidden="true" hidden></span>
      <div id="story-overlay" hidden></div></div>
      <div class="story-foot"><b id="story-prompt">${selectPrompt}</b><span id="story-info"></span><button id="story-go">开始守卫</button></div>`
    tiles=[...root().querySelectorAll('.story-grid button')]
    tiles.forEach((tile,i)=>tile.onclick=()=>{
      if (!['ready','play'].includes(phase)) return
      if (selected===null) return note('请先选择植物或铲子')
      const error=battle.plant(i,selected)
      if (!error && selected>=0 && selected!==4) audio.cue('sprout')
      note(error||hint())
      render()
    })
    const cursor=$('#story-cursor')
    const field=cursor.parentElement
    field.onpointermove=e=>{
      cursor.hidden=e.pointerType==='touch'
      if (cursor.hidden) return
      const rect=field.getBoundingClientRect()
      cursor.style.left=(e.clientX-rect.left-field.clientLeft)+'px'
      cursor.style.top=(e.clientY-rect.top-field.clientTop)+'px'
    }
    field.onpointerleave=()=>{cursor.hidden=true}
    field.oncontextmenu=e=>{
      if (selected===null || !['ready','play'].includes(phase)) return
      e.preventDefault()
      deselect()
    }
    root().querySelectorAll('[data-seed]').forEach(el=>el.onclick=()=>select(+el.dataset.seed))
    $('#story-map').onclick=()=>map()
    $('#story-pause').onclick=pause
    $('#story-go').onclick=()=>{
      $('#story-go').hidden=true
      $('#story-pause').disabled=false
      nextWord()
      note('输入下方高亮字母，收集阳光并攻击小虫。')
      resume()
    }
    note(hint())
    render()
  }
  function deselect() {
    selected=null
    $('#story-cursor').replaceChildren()
    $('.story-deck [aria-pressed=true]')?.setAttribute('aria-pressed','false')
    if (phase==='ready') $('#story-prompt').textContent=selectPrompt
    note(hint())
  }
  function select(i) {
    const button=root().querySelector('[data-seed="'+i+'"]')
    if (!button || button.disabled) return
    if (selected===i) return deselect()
    selected=i
    audio.cue('pickSeed')
    $('#story-cursor').replaceChildren(button.querySelector('.story-art').cloneNode(true))
    root().querySelectorAll('[data-seed]').forEach(el=>el.setAttribute('aria-pressed',el===button))
    note(button.title+' · 右键或再点卡片取消')
    if (phase==='ready') $('#story-prompt').textContent=button.title
  }
  function note(text) {
    $('#story-note').textContent=text
    messageUntil=battle.time+3
  }
  function nextWord() {
    const difficulty=battle.endless?battle.wave:battle.level
    const list=review || (pool.length?pool:[...letters.slice(0,2+difficulty*3)].map(keys=>({keys})))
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
    if (!['ready','play','choice'].includes(phase)) return
    if (phase==='choice' && /^[123]$/.test(c)) return pick(battle.choices[+c-1])
    if (phase==='choice') return
    if (/^[0-9]$/.test(c) && cleared()) return
    if (/^[0-9]$/.test(c)) return select(cardKeys[(+c+9)%10])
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
      if (correct%10===0) {
        battle.sun+=25
        if (state.animate) $('#story-pal').animate([{scale:1},{scale:1.25},{scale:1}],450)
      }
      streak++
      audio.hit(streak-1)
      const done=++pos===word.keys.length
      if (cleared() && !needsPractice()) return finish('won')
      battle.type(streak,done?pos:0)
      if (done) {
        completed++
        if (cleared() && !needsPractice()) return finish('won')
        if (correct%10 && word.keys.length>1) audio.cue('step')
        nextWord()
      } else prompt()
      if (correct%10===0) {
        audio.cue('treasure')
        note(companion.name+'送来 25 阳光！'+(streak%5===0?' 连击再加 15！':''))
      } else if (streak%5===0 && streak%30!==0) note(streak+' 连击！阳光 +15')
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
        if (cleared()) {
          battle.time+=.05
          continue
        }
        const result=battle.step()
        if (battle.endless && correct && battle.cleared>best()) {
          state.storyEndless=battle.cleared
          save()
        }
        if (result==='won' && needsPractice()) {
          if (selected!==null) deselect()
          $('.story-field').classList.add('repairing')
          root().querySelectorAll('.story-grid button,[data-seed]').forEach(el=>el.disabled=true)
          continue
        }
        if (result==='choice') return chooseUpgrade()
        if (result) return finish(result)
      }
      render()
    }
    movePests()
    frame=requestAnimationFrame(loop)
  }
  // Interpolate the last 50 ms simulation step without redrawing the HUD.
  function movePests() {
    for (const m of battle.bugs) {
      const el=views.get(m)
      const x=m.prevX+(m.x-m.prevX)*remainder/50
      el.style.transform='translateX('+((x-.5)*100)+'%)'
      if (!state.animate || flying.has(m.id) || m.charge || m.sleep>battle.time) continue
      const stride=x*5+m.row*.37
      const lift=(1-Math.cos(stride*2*Math.PI))*.5
      el.firstChild.style.transform=`translateY(${-3*lift}%) scale(${1.025-.05*lift},${.975+.05*lift})`
    }
  }
  function chooseUpgrade() {
    phase='choice'
    render()
    $('#story-pause').disabled=true
    const box=$('#story-overlay')
    box.hidden=false
    box.innerHTML=`<div class="story-choices"><h2>守住第 ${battle.cleared} 波！选一项强化</h2>
      ${battle.choices.map((id,k)=>`<button data-upgrade="${id}">${seedArt([0,2,8,7,1,3][id])}
        <b>${k+1} · ${upgrades[id][0]}</b><small>${upgrades[id][1]}</small></button>`).join('')}</div>`
    box.querySelectorAll('button').forEach(el=>el.onclick=()=>pick(+el.dataset.upgrade))
  }
  function pick(id) {
    if (phase!=='choice') return
    battle.choose(id)
    audio.cue('boost')
    $('#story-pause').disabled=false
    note('获得'+upgrades[id][0]+'！下一波即将到来。')
    render()
    resume()
  }
  function overlay(title,detail,label,action,earned=0) {
    const box=$('#story-overlay')
    box.hidden=false
    const prizes=Array.from({length:earned},(_,i)=>`<span style="--n:${i}">★</span>`).join('')
    box.innerHTML=`<div class="${earned?'story-won':''}">${earned?StoryArt.chest:sprite(0)}<h2>${title}${earned?' '+prizes:''}</h2><p>${detail}</p><button>${label}</button></div>`
    box.querySelector('button').onclick=action
  }
  function finish(result) {
    cancelAnimationFrame(frame)
    phase='end'
    $('#story-pause').disabled=true
    render()
    const {level,hearts}=battle
    if (result!=='won' || battle.endless) audio.cue('settle')
    else if (review) audio.win()
    if (review) return overlay(result==='won'?'复习完成！':'小虫溜进花园了',
      '拼完 '+completed+' 个目标 · 准确率 '+rate()+'%','返回选关',map)
    if (battle.endless) return overlay('守住了 '+battle.cleared+' 波！',
      '最高 '+best()+' 波 · '+(correct?'准确率 '+rate()+'%':'打对一个键才能记录成绩'),'再战一局',()=>start(1,true))
    const win=result==='won' && correct>0
    const count=rate()<90?1:hearts>=3?3:2
    const prizes=[]
    if(win && count===3 && stars(level-1)<3) prizes.push(4+Math.floor(Math.random()*3))
    if(win && level%10===0 && !stars(level-1)) prizes.push(7)
    const seedsWon=prizes.length ? Classroom.grantSeeds(prizes) : []
    if (win) {
      state.storyStars=levels.map((_,i)=>i===level-1?Math.max(stars(i),count):stars(i))
      save()
      audio.cue('treasure')
      audio.win()
    }
    if (win && state.animate) {
      for (const plant of battle.plants.values()) views.get(plant).animate([
        {translate:'0 0'},{translate:'0 -20%'},{translate:'0 0'}
      ],{duration:420,iterations:3})
    }
    const reward=win && level%10===0?' · 荣誉墙已点亮'+pests[bosses[level/10-1]]+'奖杯':''
    const unlock=seeds.find(s=>s[2]===level+1)
    const next=win && level<levels.length
    overlay(win?'守住花园啦！':hearts?'记得打字收集阳光哦':'小虫溜进花园了',
      `正确 ${correct} 键 · 准确率 ${rate()}%${seedsWon.map(i=>' · 获得'+Nursery.plants[i][1]+'种子').join('')}${reward}${next&&unlock?' · 下一关解锁'+unlock[0]:''}`,
      next?'下一关':'再玩一次',()=>start(next?level+1:level),win?count:0)
  }
  function effect(kind,p,m) {
    if (kind==='wave') return note('新一波来了！阳光 +50，留意右侧箭头')
    if (kind==='leak') return audio.cue('leak')
    if (kind==='bite') {
      if (battle.time-lastBite>.25) {
        lastBite=battle.time
        audio.cue('chomp')
      }
      return
    }
    if (kind==='jump') audio.cue('hop')
    if (kind==='snow') {
      audio.cue('frost')
      return note('植物冻住了！拼完目标来解冻。')
    }
    if (kind==='burst') audio.cue('blast')
    if (kind==='shot' && battle.time-lastShot>.23) {
      audio.cue(p.id===3?'frost':'seedShot')
      lastShot=battle.time
    }
    if (kind==='special') {
      const text=['冲撞！','阳光被偷走了！','潮水袭来！','冰雪袭来！快打字解冻！','火焰喷发！','蝶后换行了！'][bosses.indexOf(p.id)]
      note(text)
      if (state.animate) $('.story-grid').animate([{filter:'brightness(1.6)'},{filter:'none'}],450)
      return
    }
    if (kind==='rain') note('彩虹花瓣雨！')
    if (!state.animate) return
    const grid=$('.story-grid')
    if (kind==='shot') views.get(p)?.animate([{scale:1},{scale:'.84 1.08',rotate:'-8deg'},{scale:1}],230)
    if (kind==='burst' || kind==='rain') {
      for (let i=0;i<16;i++) {
        const petal=document.createElement('span')
        petal.className='story-petal'
        petal.style.left=(p?p.x/9*100:i*6+4)+'%'
        petal.style.top=(p?(p.row+.5)*20:0)+'%'
        grid.append(petal)
        const a=i*Math.PI/8
        const x=p?Math.cos(a)*12:Math.sin(i)*4
        const y=p?Math.sin(a)*20:55
        petal.animate([{transform:'scale(.4)'},{transform:`translate(${x}vw,${y}vh) rotate(380deg)`,opacity:0}],
          {duration:p?490:930,delay:p?0:i%5*55,easing:'ease-out'}).finished.then(()=>petal.remove())
      }
    }
    const el=document.createElement('span')
    el.className='story-fx '+kind
    if (kind==='shot') el.dataset.plant=p.id
    el.textContent=({sun:battle.chapter===1?'☀ +15':'☀ +25',burst:'✹',rain:'✿　✿　✿　✿　✿',hit:'✦',jump:'↑'})[kind]||''
    el.style.left=(p?p.x/9*100:50)+'%'
    el.style.top=(p?(p.row+.5)*20:20)+'%'
    grid.append(el)
    const end=m?{left:m.x/9*100+'%',top:(m.row+.5)*20+'%'}:{translate:'0 -32px',opacity:0}
    el.animate([{},end],m?190:580).finished.then(()=>el.remove())
  }
  function render() {
    const b=battle
    const set=(id,text)=>{const el=$(id); if(el.textContent!==text) el.textContent=text}
    set('#story-pal small',companion.name+' · '+(10-correct%10)+' 键 +25')
    set('#story-wave',review?'复习 '+Math.min(completed,5)+' / 5':'第 '+b.wave+' / '+(b.endless?'∞':b.total)+' 波')
    if (!b.endless && !review) {
      set('#story-wave',(cleared() && phase!=='end'?'修复花园':b.wave+'/'+b.total+' 波')+' · '+Math.min(correct,goal())+'/'+goal()+' 键')
    }
    set('#story-hearts','♥'.repeat(b.hearts)+'♡'.repeat(Math.max(0,3-b.hearts)))
    set('#story-sun','☀ '+b.sun)
    set('#story-info',phase==='ready'?'按数字选卡':streak+' 连击 · '+rate()+'% '+b.buff)
    const boss=b.bugs.find(m=>bosses.includes(m.id))
    const meter=$('#story-leader')
    const visible=!!boss && boss.hp>0
    meter.hidden=!visible
    $('#story-note').hidden=visible
    if (visible) {
      set('#story-leader b',pests[boss.id]+'　'+boss.hp+' / '+boss.max)
      const bar=meter.querySelector('progress')
      bar.max=boss.max
      bar.value=boss.hp
      meter.classList.toggle('danger',!!boss.charge)
      set('#story-leader span',boss.charge?Math.ceil(boss.charge-b.time)+' 秒内拼完目标，打断技能！':
        b.time<messageUntil?$('#story-note').textContent:'首领蓄力时拼完目标可打断技能')
    } else if (b.time>=messageUntil) set('#story-note','打字收阳光并攻击最前方的小虫 · 5 连击多得 15 阳光')
    if (cleared() && phase!=='end') {
      set('#story-note','守住啦！不限时，再'+(review?'拼完 '+(5-completed)+' 题':'打对 '+(goal()-correct)+' 键')+'就能修复花园。')
    }
    const live=new Set([...b.plants.values(),...b.bugs])
    for (const [unit,el] of views) if (!live.has(unit)) {
      if (unit.tile===undefined && state.animate && unit.x>=0) {
        el.classList.add('departing')
        el.animate([{scale:1},{scale:1.15,offset:.28},{translate:'0 -42%',rotate:'24deg',scale:.1,opacity:0}],340)
          .finished.then(()=>el.remove())
      } else el.remove()
      views.delete(unit)
    }
    tiles.forEach((tile,i)=>{
      if (b.chapter===4) tile.classList.toggle('lava-tile',b.lava(i))
      if (b.chapter===5) tile.classList.toggle('prism-tile',b.prism(i))
      if (i%9===8) tile.classList.toggle('incoming',!cleared() && b.rows.includes(Math.floor(i/9)))
    })
    function draw(u,tile) {
      let el=views.get(u)
      if (!el) {
        el=document.createElement('span')
        el.className=tile?'story-unit':'story-unit pest'
        if (tile && u.rank===2) el.classList.add('rare-bud')
        if (tile) el.dataset.plant=u.id
        el.title=tile?seeds[u.id][0]:pests[u.id]
        el.innerHTML=(tile?seedArt(u.id):pestArt(u.id))+'<i></i>'
        if (!tile && bosses.includes(u.id)) {
          el.classList.add('story-boss')
          audio.cue('leader')
          note(pests[u.id]+'登场！')
          if (state.animate) meter.animate([{scale:'.9',opacity:.8},{scale:1,opacity:1}],300)
          if (state.animate) el.animate([{scale:0,rotate:'-25deg'},{scale:1.4,offset:.7},{scale:1}],560)
        }
        ;(tile||$('.story-grid')).append(el)
        views.set(u,el)
      }
      if (tile) el.classList.toggle('frozen-bud',!!u.frozen)
      if (!tile) {
        el.classList.toggle('flying',flying.has(u.id))
        if (!flying.has(u.id) && b.time-lastStep>.42 &&
            Math.floor(u.prevX*5+u.row*.37)>Math.floor(u.x*5+u.row*.37)) {
          lastStep=b.time
          audio.cue('scuttle')
        }
        el.style.top=u.row*20+'%'
        el.classList.toggle('charging',!!u.charge)
        el.classList.toggle('sleeping',u.sleep>b.time)
        el.classList.toggle('frosted',u.slow>b.time || b.buff==='冰冻')
      }
      if (state.animate && Number(el.dataset.hp)>u.hp) el.animate([{filter:'brightness(1.8)'},{filter:'none'}],210)
      if (Number(el.dataset.hp)!==u.hp) el.dataset.hp=u.hp
      el.lastChild.style.width=70*Math.max(0,u.hp/u.max)+'%'
    }
    b.plants.forEach((p,i)=>draw(p,tiles[i]))
    b.bugs.forEach(m=>draw(m))
  }
  const togglePause=()=>phase==='paused'?resume():pause()
  return {open,leave,key,pause,trophies,togglePause,toggle:togglePause,
    pauseOnComposition:true,acceptsDigits:()=>true,
    active:()=>!!back,theme:()=>phase==='paused'?'paused':'journey'+(battle?.chapter??chapter)}
})()
