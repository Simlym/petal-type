'use strict'
const Honors=(()=>{
  const hall=document.querySelector('#honors')
  const {levels,subjects}=Speed
  const zones=['萌芽森林','阳光草原','蔚蓝海岸','未来都市','浩瀚星空']
  const zone=i=>[5,10,12,15,20].findIndex(limit=>i<limit)
  let tab=0, selected
  function progress() {
    const best=Speed.best(),lv=Speed.level(best),next=levels[lv]
    return {best,lv,next,title:lv?'Lv.'+lv+' '+levels[lv-1].name:'速度新芽',
      gap:next?'再快 '+(next.goal-best)+' 键/分 · '+next.name:'速度王国全部点亮'}
  }
  function refresh() {
    const {lv,title,gap}=progress()
    const b=document.querySelector('#honorButton')
    b.innerHTML=medalArt(lv?lv-1:20)+'<span>荣誉馆<small>'+title+'</small></span>'
    b.title=title+' · '+gap
    b.onclick=()=>open()
  }
  function badge(m) {
    const mark=m.subject?subjects[m.subject]:Speed.events.includes(m)?'★':''
    return medalArt(m.art,mark)
  }
  function featured(gained) {
    return gained.filter(m=>levels.includes(m)).at(-1)||gained[0]
  }
  function result(gained=[]) {
    const {lv,title,gap}=progress()
    const medal=featured(gained)
    const text=medal?'新勋章 · '+medal.name+(gained.length>1?' 等 '+gained.length+' 枚':''):title+' · '+gap
    return `<button type="button" class="honorResult ${medal?'awarded':''}" data-honor="${medal?.id||''}" title="打开荣誉馆">${medal?badge(medal):medalArt(lv?lv-1:20)}${text} ›</button>`
  }
  function games() {
    const owned=GameRecords.medals()
    return ArcadeCatalog.list().flatMap((game,i)=>ArcadeCatalog.levels.map((label,d)=>({
      id:game.art+d,name:game.name+' · '+label,art:20,rule:'完成'+label+'难度',group:game.name,owned:owned.has(game.art+d)
    })))
  }
  function open(id) {
    const groups=[levels,Speed.events,Speed.trials,games()]
    tab=Math.max(0,groups.findIndex(list=>list.some(m=>m.id===id)))
    selected=id || levels[Math.max(0,Speed.level(Speed.best())-1)].id
    Learning.pause()
    if(page==='arcade') Arcade.pause()
    if(page==='studio') Studio.stop()
    if(!hall.open) hall.showModal()
    render()
  }
  function render() {
    const d=state.speed,{lv,title,best,next,gap}=progress()
    const groups=[levels,Speed.events,Speed.trials,games()]
    const list=groups[tab]
    const owned=m=>m.owned??Object.hasOwn(d.earned,m.id)
    const count=arr=>arr.filter(owned).length+' / '+arr.length
    const active=list.find(m=>m.id===selected)||list.find(m=>!owned(m))||list[0]
    hall.innerHTML=`<div class="hallTop"><h2>我的荣誉馆</h2><button class="testStart">速度挑战 ›</button><button class="hallClose" aria-label="关闭荣誉馆">×</button></div>
      <div class="hallHero">${medalArt(lv?lv-1:20)}<div><strong>${title}</strong>　最快 ${best} 键/分
      <progress value="${best}" max="${next?.goal||best}"></progress>${gap}</div>
      <div class="hallBests">${Object.entries(subjects).map(([s,name])=>`<span>${name}<b>${d.best[s]??'—'}</b></span>`).join('')}</div></div>
      <div class="hallTabs">${['速度等级','速度专项','分类测速','游戏奖章'].map((label,i)=>`<button aria-pressed="${tab===i}">${label} <small>${count(groups[i])}</small></button>`).join('')}</div>
      <div class="hallBody"><div class="shelves"></div><div class="honorDetail" aria-live="polite"></div></div>`
    hall.querySelector('.hallClose').onclick=()=>hall.close()
    hall.querySelector('.testStart').onclick=SpeedTest.setup
    hall.querySelectorAll('.hallTabs button').forEach((btn,i)=>btn.onclick=()=>{
      tab=i
      selected=null
      render()
      hall.querySelectorAll('.hallTabs button')[i].focus()
    })
    const shelves=hall.querySelector('.shelves')
    let group,row
    for(const [i,m] of list.entries()) {
      const label=[zones[zone(i)],'速度专项',subjects[m.subject],m.group][tab]
      if(group!==label) {
        group=label
        const h=document.createElement('h3')
        h.textContent=label
        row=document.createElement('div')
        shelves.append(h,row)
      }
      const btn=document.createElement('button')
      btn.className=owned(m)?'lit':'locked'
      btn.setAttribute('aria-pressed','false')
      btn.innerHTML=badge(m)+'<b></b><small></small>'
      btn.querySelector('b').textContent=tab===3?ArcadeCatalog.levels[i%3]:m.name
      btn.querySelector('small').textContent=tab===0?'Lv.'+(i+1)+' · '+m.goal:owned(m)?'已获得':'待解锁'
      btn.onclick=()=>{
        shelves.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
        btn.setAttribute('aria-pressed','true')
        selected=m.id
        const record=tab===2?d.trial[m.subject]||0:best
        const date=tab!==3 && owned(m)?new Date(d.earned[m.id]).toLocaleDateString('zh-CN'):''
        const detail=hall.querySelector('.honorDetail')
        detail.innerHTML=badge(m)+`<strong></strong><b>${owned(m)?'已获得 '+date:'待解锁'}</b><div>${m.rule}</div>
          ${tab===0||tab===2?`<progress max="${m.goal}" value="${record}"></progress>最快 ${record} 键/分`:''}
          ${tab!==3?'<small>单轮至少 30 秒<br>准确率达到 95%</small>':''}`
        detail.querySelector('strong').textContent=m.name
      }
      row.append(btn)
      if(active===m) btn.click()
    }
    const chosen=shelves.querySelector('[aria-pressed=true]')
    if(chosen.offsetTop+chosen.offsetHeight>shelves.clientHeight) shelves.scrollTop=chosen.offsetTop-44
  }
  document.addEventListener('click',e=>{
    const b=e.target.closest('[data-honor]')
    if(b) open(b.dataset.honor)
  })
  return {refresh,result,open,render,featured,badge}
})()
