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
    panel.innerHTML=`<h2>班级荣誉墙</h2>
      <strong>Lv.${rank} · ${levels[rank-1][1]} · ${total} 成长值</strong>
      <progress max="${next?.[0]||200}" value="${total}"></progress>
      <p>${next?'再得 '+(next[0]-total)+' 点，解锁'+next[3]:'全班已集齐六项荣誉！'}</p>
      <ol>${levels.map(([n,name,icon,item])=>`<li class="${total>=n?'earned':''}"><span>${icon} ${name}</span><small>${item}</small><b>${total>=n?'✓':n+' 点'}</b></li>`).join('')}</ol>
      <p>每次点名、收发或批改一本作业 +1<br>完成一次课堂小事件额外 +3</p>
      <form method="dialog"><button>回教室</button></form>`
    root.append(panel)
    panel.onclose=()=>panel.remove()
    panel.showModal()
  }
  return {level,add,badge,show}
})()
