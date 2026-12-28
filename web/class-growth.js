'use strict'
const ClassGrowth=(()=>{
  const levels=[
    [0,'新学期','🌱','成长树'],[10,'勤奋班级','🪴','窗台盆栽'],
    [25,'快乐班级','🚩','流动红旗'],[50,'团结班级','📚','图书角'],
    [100,'明星班级','🏆','荣誉奖杯'],[200,'梦想班级','📷','合影纪念题字']
  ]
  function points(log) {
    return Number.isSafeInteger(log.classGrowth) && log.classGrowth>0?log.classGrowth:0
  }
  function add(log,n=1) {log.classGrowth=points(log)+n}
  function level(log) {return levels.filter(([n])=>n<=points(log)).length}
  function badge(log) {
    const rank=level(log)
    const items=levels.slice(1,Math.min(rank,5)).map(([,name,icon,item])=>
      `<span title="${item}">${icon}</span>`).join('')
    return `<button id="classGrowth" aria-label="班级成长，第 ${rank} 级">${['🌱','🌿','🌳','🌳','🌸','🌸'][rank-1]} Lv.${rank}</button>
      <div class="classPrizes" aria-hidden="true">${items}</div>`
  }
  function show(root,log) {
    const rank=level(log),total=points(log),next=levels[rank]
    const panel=document.createElement('dialog')
    panel.id='growthBoard'
    panel.setAttribute('aria-label','班级荣誉墙')
    const records=ClassEvents.tasks.map(task=>{
      const score=ClassEvents.recordFor(log,task.id)
      return score?`<li><span>${task.icon} ${task.name}</span><small>${score.bestLetters} 字母</small><b>${score.best.toFixed(1)} 秒</b></li>`:''
    }).join('')
    panel.innerHTML=`<div class="growthHero">
        <h2>班级荣誉墙</h2>
        <strong><b>Lv.${rank}</b> ${levels[rank-1][1]}</strong>
        <div class="growthMeter"><progress aria-label="成长值" max="${Math.max(total,next?.[0]||200)}" value="${total}"></progress>
          <span>${total} 成长值</span></div>
        <p>${next?'再得 <b>'+(next[0]-total)+'</b> 点，解锁「'+next[3]+'」':'全班已集齐六项荣誉！'}</p>
      </div>
      <div class="growthSwitch">
        <label><input type="radio" name="growthView" checked>班级荣誉 · ${rank}/${levels.length}</label>
        ${records?'<label><input type="radio" name="growthView" id="showBests">挑战最佳纪录</label>':''}
      </div>
      <div class="growthPages" tabindex="0">
        <div class="growthAwards">
          <ol>${levels.map(([n,name,icon,item])=>`<li class="${total>=n?'earned':''}">
            <span aria-hidden="true">${icon}</span><strong>${name}</strong><small>${item}</small>
            ${total>=n?'<b aria-label="已获得">✓</b>':'<b>'+n+' 点</b>'}</li>`).join('')}</ol>
          <p>点名一次、收发或批改一本作业 <b>+1</b><br>完成课堂小事件额外 <b>+3</b></p>
        </div>
        ${records?`<ol class="growthBests">${records}</ol>`:''}
      </div>
      <form method="dialog"><button>回教室</button></form>`
    root.append(panel)
    panel.onclose=()=>panel.remove()
    panel.showModal()
  }
  return {level,add,badge,show}
})()
