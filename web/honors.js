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
    const catalog=collection().filter(owned)
    const lookup=id=>catalog.find(m=>m.id===id)
    const saved=state.showcase
    const slots=Array.isArray(saved?.slots)?saved.slots:[]
    const worn=lookup(saved?.worn)
    state.showcase={worn:worn?.id,slots:[...new Set(slots.filter(lookup))].slice(0,3)}
    const pin=document.querySelector('#wornMedal')
    pin.innerHTML=worn?badge(worn):''
    pin.title=worn?'已佩戴 · '+worn.name:''
    const rack=document.querySelector('.medalRack')
    if(rack) rack.innerHTML=slotsHTML()
  }
  function owned(m) {
    return m.action?Missions.owned(m):m.owned??Object.hasOwn(state.speed.earned,m.id)
  }
  const groupsOf=()=>[levels,Speed.events,Speed.trials,games(),Missions.medals]
  const collection=()=>groupsOf().flat()
  function slotsHTML() {
    const catalog=collection()
    return Array.from({length:3},(_,i)=>{
      const m=catalog.find(item=>item.id===state.showcase.slots[i])
      const label=m?m.name.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;'):'选择上墙勋章'
      return `<button data-honor="${m?.id||''}" title="${label}" aria-label="${label}">${m?badge(m):'＋'}</button>`
    }).join('')
  }
  function wall() {
    return '<div class="medalRack" aria-label="小屋勋章">'+slotsHTML()+'</div>'
  }
  function controls(detail,m) {
    const panel=document.createElement('div')
    panel.className='displayOptions'
    detail.append(panel)
    function update() {
      const {worn,slots}=state.showcase
      const wearing=worn===m.id,placed=slots.includes(m.id)
      panel.innerHTML=`<button aria-pressed="${wearing}" id="wearMedal">${wearing?'摘下':'佩戴'}</button>
        <button aria-pressed="${placed}" id="placeMedal">${placed?'取下':'上墙'} · ${slots.length}/3</button>`
      panel.querySelector('#wearMedal').onclick=()=>{
        state.showcase.worn=wearing?undefined:m.id
        changed('#wearMedal')
      }
      panel.querySelector('#placeMedal').onclick=()=>{
        if(!placed && slots.length===3) {
          panel.innerHTML='<small>选一枚替换</small>'+slotsHTML()+'<button id="cancelSwap">取消</button>'
          panel.querySelectorAll('[data-honor]').forEach((btn,i)=>{
            btn.removeAttribute('data-honor')
            btn.onclick=()=>{
              slots[i]=m.id
              changed('#placeMedal')
            }
          })
          panel.querySelector('#cancelSwap').onclick=update
          panel.querySelector('button').focus()
          return
        }
        if(placed) slots.splice(slots.indexOf(m.id),1)
        else slots.push(m.id)
        changed('#placeMedal')
      }
    }
    function changed(selector) {
      refresh()
      save()
      update()
      panel.querySelector(selector).focus()
      hall.querySelector('.shelves [data-worn]')?.removeAttribute('data-worn')
      if(state.showcase.worn) hall.querySelector('.shelves [data-medal="'+state.showcase.worn+'"]')?.setAttribute('data-worn','')
      hall.querySelector('.displayPreview').innerHTML='小屋荣誉墙 '+slotsHTML()
      audio.cue('step')
    }
    update()
  }
  function badge(m) {
    const mark=m.rank || (m.subject?subjects[m.subject]:Speed.events.includes(m)?'★':'')
    return medalArt(m.art,mark)
  }
  function featured(gained) {
    return gained.filter(m=>levels.includes(m)).at(-1)||gained[0]
  }
  function confetti() {
    return '<span class="medalStars" aria-hidden="true">'+Array.from({length:16},(_,i)=>
      `<i style="--angle:${i*22.5}deg;--delay:${(i%3)*85}ms"></i>`).join('')+'</span>'
  }
  function ceremony(m) {
    const {peer,teacher}=Classroom.gameCast()
    const pet=Classroom.storyCompanion()
    function actor(person,reaction) {
      const host=document.createElement('span')
      host.innerHTML=Characters.draw(person)
      Characters.react(host,reaction)
      return host.outerHTML
    }
    return `<div class="honorStage" aria-hidden="true">${actor(peer,'cheer')}
      <div class="prize">${confetti()}${badge(m)}</div>
      ${actor(teacher,'clap')}<span class="honorPet">${pet.art}</span></div>`
  }
  function result(gained=[]) {
    const {lv,title,gap}=progress()
    const medal=gained.find(m=>m.id===state.missions.active)||featured(gained)
    const goal=Missions.active()
    const progressText=goal?goal.name+' · '+Missions.current(goal)+' / '+goal.goal:title+' · '+gap
    const remaining=goal?'　目标 '+Missions.current(goal)+' / '+goal.goal:''
    const text=medal?'新勋章 · '+medal.name+(gained.length>1?' 等 '+gained.length+' 枚':'')+remaining:progressText
    const link=medal||goal
    return `<button type="button" class="honorResult ${medal?'awarded':''}" data-honor="${link?.id||''}" title="打开荣誉馆">${medal?confetti():''}${link?badge(link):medalArt(lv?lv-1:20)}${text} ›</button>`
  }
  function games() {
    const owned=GameRecords.medals()
    return ArcadeCatalog.list().flatMap((game,i)=>ArcadeCatalog.levels.map((label,d)=>({
      id:game.art+d,name:game.name+' · '+label,art:({sky:16,pond:23,road:5,rally:12,orchard:24,fruit:21,mole:22})[game.art]??20,rank:label,rule:'完成'+label+'难度',group:game.name,owned:owned.has(game.art+d)
    })))
  }
  function open(id) {
    const groups=groupsOf()
    tab=Math.max(0,groups.findIndex(list=>list.some(m=>m.id===id)))
    selected=id || levels[Math.max(0,Speed.level(Speed.best())-1)].id
    Learning.pause()
    if(page==='arcade') Arcade.pause()
    if(page==='articles') Articles.pause()
    if(page==='studio') Studio.stop()
    if(!hall.open) hall.showModal()
    render()
  }
  function render() {
    const d=state.speed,{lv,title,best,next,gap}=progress()
    const groups=groupsOf()
    const mission=tab===4
    const target=Missions.medals.find(m=>m.id===selected)||Missions.next()
    const category=i=>Missions.medals.filter(m=>m.category===i)
    const list=mission?category(target.category):groups[tab]
    const count=arr=>arr.filter(owned).length+' / '+arr.length
    const active=mission?target:list.find(m=>m.id===selected)||list.find(m=>!owned(m))||list[0]
    const categories=mission && Missions.categories.map((label,i)=>{
      const items=category(i)
      return `<button aria-pressed="${i===target.category}">${medalArt(items[0].art)}<span>${label}<small>${count(items)}</small></span></button>`
    }).join('')
    hall.innerHTML=`<div class="hallTop"><h2>我的荣誉馆</h2><div class="displayPreview" aria-label="小屋荣誉墙">小屋荣誉墙 ${slotsHTML()}</div><button class="testStart">速度挑战 ›</button><button class="hallClose" aria-label="关闭荣誉馆">×</button></div>
      ${mission?'<div class="taskGroups">'+categories+'</div>':`<div class="hallHero">${medalArt(lv?lv-1:20)}<div><strong>${title}</strong>　最快 ${best} 键/分
      <progress value="${best}" max="${next?.goal||best}"></progress>${gap}</div>
      <div class="hallBests">${Object.entries(subjects).map(([s,name])=>`<span>${name}<b>${d.best[s]??'—'}</b></span>`).join('')}</div></div>`}
      <div class="hallTabs">${['速度等级','速度专项','分类测速','游戏奖章','成长任务'].map((label,i)=>`<button aria-pressed="${tab===i}">${label} <small>${count(groups[i])}</small></button>`).join('')}</div>
      <div class="hallBody"><div class="shelves"></div><div class="honorDetail" aria-live="polite"></div></div>`
    hall.querySelector('.hallClose').onclick=()=>hall.close()
    hall.querySelector('.testStart').onclick=SpeedTest.setup
    hall.querySelectorAll('.hallTabs button').forEach((btn,i)=>btn.onclick=()=>{
      tab=i
      selected=null
      render()
      hall.querySelectorAll('.hallTabs button')[i].focus()
    })
    hall.querySelectorAll('.taskGroups button').forEach((button,i)=>button.onclick=()=>{
      const items=category(i)
      selected=(items.find(m=>!owned(m))||items[0]).id
      render()
      hall.querySelectorAll('.taskGroups button')[i].focus()
    })
    const shelves=hall.querySelector('.shelves')
    let group,row
    for(const [i,m] of list.entries()) {
      const label=[zones[zone(i)],'速度专项',subjects[m.subject],m.group,m.group][tab]
      if(group!==label) {
        group=label
        const h=document.createElement('h3')
        h.textContent=label
        row=document.createElement('div')
        shelves.append(h,row)
      }
      const btn=document.createElement('button')
      btn.className=owned(m)?'lit':'locked'
      btn.dataset.medal=m.id
      btn.toggleAttribute('data-worn',state.showcase.worn===m.id)
      btn.setAttribute('aria-pressed','false')
      btn.innerHTML=badge(m)+'<b></b><small></small>'
      btn.querySelector('b').textContent=tab===3?ArcadeCatalog.levels[i%3]:m.name
      btn.querySelector('small').textContent=tab===0?'Lv.'+(i+1)+' · '+m.goal:owned(m)?'已获得':mission?Missions.current(m)+' / '+m.goal:'待解锁'
      btn.onclick=()=>{
        shelves.querySelector('[aria-pressed=true]')?.setAttribute('aria-pressed','false')
        btn.setAttribute('aria-pressed','true')
        selected=m.id
        const record=tab===2?d.trial[m.subject]||0:best
        const date=tab!==3 && owned(m)?new Date((mission?state.missions:d).earned[m.id]).toLocaleDateString('zh-CN'):''
        const detail=hall.querySelector('.honorDetail')
        detail.innerHTML=badge(m)+`<strong></strong><b>${owned(m)?'已获得 '+date:'待解锁'}</b><div>${m.rule}</div>
          ${tab===0||tab===2?`<progress max="${m.goal}" value="${record}"></progress>最快 ${record} 键/分`:''}
          ${mission?`<progress max="${m.goal}" value="${Missions.current(m)}"></progress>
          <small>进度 ${Missions.current(m)} / ${m.goal}</small>${owned(m)?'':'<button class="startMission">'+m.action+' ›</button>'}`:tab!==3?'<small>单轮至少 30 秒<br> 准确率达到 95%</small>':''}`
        detail.querySelector('strong').textContent=m.name
        if(owned(m)) controls(detail,m)
        else if(mission) detail.querySelector('.startMission').onclick=()=>Missions.start(m)
        detail.scrollTop=0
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
  return {ceremony,wall,refresh,result,open,render,featured,badge}
})()
