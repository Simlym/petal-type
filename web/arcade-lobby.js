'use strict'
// Map insertion order controls presentation only. Save keys use art + difficulty.
const ArcadeCatalog = (() => {
  const entries = new Map()
  const levels = ['轻松','进阶','高手']
  function register(game) {
    const {art,play,open,goals,modes} = game
    if (typeof art!=='string' || !/^[a-z][a-z0-9-]*$/.test(art) || entries.has(art)) throw Error('Invalid arcade ID: '+art)
    if (open ? typeof open!=='function' || typeof game.hint!=='function' :
      typeof play?.init!=='function' || typeof play.key!=='function' ||
      goals?.length!==levels.length || modes?.length!==levels.length)
      throw Error('Incomplete arcade game: '+art)
    entries.set(art,{background:'art/'+art+'.webp',cabinet:'art/arcade/'+art+'.webp',trim:'#21665f',...game})
  }
  function savedGame(key) {
    if (/^\d$/.test(key.slice(-1)) && Number(key.at(-1))<levels.length) return entries.get(key.slice(0,-1))
  }
  function objective(game,d,bank) {
    if(game.wordGoals && bank && bank.subject!=='letters')
      return {goal:game.wordGoals[d],unit:'个词',verb:'拼出了'}
    return {goal:game.goals[d],unit:game.unit,verb:game.verb}
  }
  return {register,objective,levels,savedGame,get:id=>entries.get(id),list:()=>[...entries.values()]}
})()

const ArcadeLobby = (() => {
  let selected
  function recordText({art,timed},d,bank) {
    const best = GameRecords.best(art,d,bank?.subject,!!bank)
    const old = !bank && state.records[art+d]
    if (timed) {
      const label = GameRecords.labels[School.mode()]
      if (best) return label+' ★ '+best.speed+' 键/分'
      return old ? '历史 '+old+' 键/分' : label+'挑战 ›'
    }
    if (old && (!best || old>best.score)) return '历史 '+old+' 分'
    return best ? '最好 '+best.score+' 分' : '开始游戏 ›'
  }
  function render(root,start) {
    const d = state.difficulty
    const medals = GameRecords.medals()
    const {levels} = ArcadeCatalog
    const machines = ArcadeCatalog.list()
    const choice=GameBank.choice()
    const practice=GameBank.resolve(choice,d)
    const arrows = machines.length>5
    root.innerHTML = `<div class="arcadeRoom">
      <div class="arcadeWindow" aria-hidden="true"></div>
      <div class="arcadeBar">
        <button id="backDistrict">‹ 回社区</button><h1>游戏中心</h1>
        <button id="chooseBank" aria-haspopup="dialog">练习内容 · ${GameBank.labels[choice.source]} ▾</button>
        <div class="switch" role="group" aria-label="游戏难度">${levels.map((label,i) =>
          `<button data-level="${i}" aria-pressed="${i===d}">${label}</button>`).join('')}</div>
        <button id="arcade-badges">🏆 奖章 ${medals.size} / ${machines.length*levels.length} · 查看纪录 ›</button>
      </div>
      <div class="cabinets">${machines.map((game,i) => {
        const {art,name,modes,hint,cabinet,trim} = game
        const bank=game.bank && practice
        const task=bank && ArcadeCatalog.objective(game,d,bank)
        const tip=bank?GameBank.labels[choice.source]+' · '+task.goal+task.unit:modes?modes[d]:hint(d)
        return `<button data-game="${i}" data-art="${art}" style="--trim:${trim}">
          <img src="${cabinet}" alt="" draggable="false">
          <b>${medals.has(art+d) ? '🏅' : ''}${name}</b>
          <span class="machineInfo"><small>${tip}</small>
            <span class="record">${recordText(game,d,bank)}</span></span>
        </button>`
      }).join('')}</div>
      ${arrows ? '<button class="machinePrev" aria-label="向左查看游戏">‹</button><button class="machineNext" aria-label="向右查看游戏">›</button>' : ''}
    </div>`
    $('#backDistrict').onclick = () => showPage('classroom','district')
    $('#chooseBank').onclick=()=>BankPicker.open(start)
    $('#arcade-badges').onclick = GameRecords.show
    root.querySelectorAll('[data-level]').forEach(btn => {
      btn.onclick = () => {
        state.difficulty = +btn.dataset.level
        save()
        render(root,start)
        root.querySelector('[data-level][aria-pressed=true]').focus({preventScroll:true})
      }
    })
    const row = root.querySelector('.cabinets')
    const buttons = [...row.children]
    const step = () => buttons[0].getBoundingClientRect().width
    function center(button) {
      row.scrollLeft = button.offsetLeft + (button.offsetWidth-row.clientWidth)/2
    }
    if (selected && arrows) center(buttons.find(b=>b.dataset.art===selected) || buttons[0])
    for (const [i,button] of buttons.entries()) {
      button.onclick = () => {
        selected = button.dataset.art
        start(ArcadeCatalog.get(selected))
      }
      button.onfocus = () => {
        if (button.matches(':focus-visible')) center(button)
      }
      button.onkeydown = event => {
        const target = {ArrowLeft:i-1,ArrowRight:i+1,Home:0,End:buttons.length-1}[event.key]
        if (target==null) return
        event.preventDefault()
        buttons[target]?.focus({preventScroll:true})
      }
    }
    if (!arrows) return
    const prev = root.querySelector('.machinePrev'), next = root.querySelector('.machineNext')
    function sync() {
      const max = row.scrollWidth-row.clientWidth
      prev.disabled = row.scrollLeft<1
      next.disabled = row.scrollLeft>=max-1
      selected = buttons[Math.round((row.scrollLeft+row.clientWidth/2)/step()-.5)]?.dataset.art
    }
    row.onscroll = sync
    prev.onclick = () => row.scrollLeft -= row.clientWidth
    next.onclick = () => row.scrollLeft += row.clientWidth
    sync()
    let drag
    row.onpointerdown = e => {
      if (!e.isPrimary || e.button!==0 || e.pointerType==='touch') return
      drag = {id:e.pointerId,x:e.clientX,left:row.scrollLeft}
    }
    row.onpointermove = e => {
      if (drag?.id!==e.pointerId || !(e.buttons&1)) return
      if (!row.hasPointerCapture(e.pointerId)) {
        if (Math.abs(e.clientX-drag.x)<6) return
        // Capture on the row, so releasing a drag never activates a cabinet.
        row.setPointerCapture(e.pointerId)
      }
      row.scrollLeft = drag.left+drag.x-e.clientX
    }
    row.onpointerup = row.onpointercancel = row.onlostpointercapture = () => { drag=null }
  }
  return {render}
})()
