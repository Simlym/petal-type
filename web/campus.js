'use strict'
// The classroom owns the roster and typing session. These views use the same people.
const Campus = (() => {
  const themes = ['原木','樱花','海洋','星空','彩虹']
  const prices = [0,50,100,150,200]
  const stickers = ['','🌸','🐳','🌙','🌈']
  const today = () => new Date().toDateString()
  const number = n => Number.isSafeInteger(n) && n>=0 ? n : 0
  const index = (n,list) => number(n)<list.length ? number(n) : 0
  // One home for each activity. Coordinates mark the paths in campus-garden.png.
  const areas=[
    {name:'教学楼',color:'#19705d',ids:[0],x:50,y:46},
    {name:'图书馆',color:'#704888',ids:[8,10,15,11],x:21.5,y:38},
    {name:'操场',color:'#24629d',ids:[5,6,16],x:82,y:52},
    {name:'校门口',color:'#a34b26',ids:[4,9,7],x:16,y:87},
    {name:'生活小屋',color:'#a13b66',ids:['closet',14],x:48,y:88},
    {name:'食堂',color:'#99591e',ids:[13,12],x:81,y:86}
  ]
  const specials={
    0:['我的班级','点名、发作业、批改、合影','🏫'],4:['早安打招呼','向老师和同学问好','👋'],
    5:['操场找朋友','邀请同学来跳绳','🤝'],closet:['换装小屋','挑头像、换衣服','🎀'],
    cottage:['我的成长小屋','布置八个房间，和同学、萌宠一起玩','🏡']
  }
  // Small illustrated activity icons use the same palette on Windows and the web.
  const tripArt={
    0:'<path fill="#ffdf99" d="M4 11h24v17H4z"/><path fill="#ef8979" d="M2 12L16 3l14 9z"/><path fill="#9fded1" d="M13 28v-9h6v9M7 16h2v5H7zM23 16h2v5h-2z"/><circle cx="16" cy="12" r="3" fill="white"/>',
    4:'<circle cx="16" cy="16" r="8" fill="#ffd05d"/><path d="M16 2v3m0 22v3M2 16h3m22 0h3M6 6l2 2m16 16 2 2M6 26l2-2M24 8l2-2M13 17q3 4 6 0"/>',
    5:'<path d="M6 12C5 34 27 34 26 12"/><path stroke="#cc5970" stroke-width="5" d="M6 12V5m20 7V5"/>',
    6:'<path fill="#ffc65f" d="M10 5h12v8q0 8-6 8t-6-8zM10 8H4q0 8 6 8m12-8h6q0 8-6 8M16 21v5m-6 1h12"/>',
    7:'<path fill="#ffefcb" d="M3 7h26v18H3z"/><path fill="#f9aea0" d="M3 7l13 11L29 7z"/>',
    8:'<path fill="#b9dfed" d="M3 6q8-2 13 3 5-5 13-3v20q-8-2-13 2-5-4-13-2z"/><path d="M16 9v19M7 12h5m8 0h5M7 17h4m9 0h4"/>',
    9:'<path fill="#ffe3a0" d="M5 5h22v17H15l-7 6v-6H5z"/><path stroke-width="3" d="M11 14h.1m5 0h.1m5 0h.1"/>',
    10:'<path fill="#9cd485" d="M16 26V15Q4 17 3 5q13-1 13 10 3-10 13-8-1 10-13 10"/><path d="M8 27h16"/>',
    11:'<circle cx="16" cy="16" r="13" fill="#f69b9c"/><circle cx="16" cy="16" r="8" fill="white"/><circle cx="16" cy="16" r="3" fill="#ffb32f"/>',
    12:'<path fill="#ffbaad" d="M6 10h20l2 18H4z"/><path d="M11 13V8a5 5 0 0 1 10 0v5"/>',
    13:'<path fill="#fffcdf" d="M5 16Q16 1 27 16z"/><path fill="#a7dbce" d="M3 16h26q-2 11-13 11T3 16z"/><path d="M17 11L28 3"/>',
    14:'<path d="M7 23q9-19 18 0c0 7-6 3-9 3s-9 4-9-3z"/><circle cx="6" cy="13" r="3"/><circle cx="14" cy="7" r="3"/><circle cx="22" cy="8" r="3"/><circle cx="27" cy="15" r="3"/>',
    15:'<circle cx="13" cy="13" r="10" fill="#bce6eb"/><path d="M21 21l7 7" stroke-width="5"/><path d="M8 13q0-4 4-5" stroke="white"/>',
    16:'<path fill="#ffeec8" d="M5 16h22v12H5z"/><path d="M2 16L16 6l14 10zM12 28l4-11 4 11zM16 6V2h7l-7 4"/>',
    closet:'<path d="M13 7a3 3 0 1 1 3 3v4L3 23q-1 3 2 3h22q3 0 2-3l-13-9"/>'
  }
  const tasks = [
    {mode:4,title:'早安问好',goal:5},
    {mode:5,title:'邀请伙伴',goal:3},
    {mode:2,title:'分发作业',goal:5},
    {mode:17,title:'批改作业',goal:5}
  ]
  function daily(data) {
    const date=today()
    return tasks.map(t=>{
      const pool=data.people.filter(p=>t.mode===4 || p.role==='同学')
      const goal=Math.min(pool.length,t.goal)
      const count=Math.min(goal,pool.filter(p=>p.visits?.[t.mode]===date).length)
      return {...t,goal,count,complete:goal>0 && count===goal}
    })
  }
  function record(data,p,mode) {
    const i=tasks.findIndex(t=>t.mode===mode)
    if(i<0) return ''
    const date=today()
    if(!p.visits || typeof p.visits!=='object' || Array.isArray(p.visits)) p.visits={}
    p.visits[mode]=date
    const task=daily(data)[i]
    if(!task.complete || data.rewards?.[mode]===date) return ''
    if(!data.rewards || typeof data.rewards!=='object' || Array.isArray(data.rewards)) data.rewards={}
    data.rewards[mode]=date
    const log=data.life??={}
    Nursery.grant(log,[Math.floor(Math.random()*4)])
    log.drops=number(log.drops)+2
    return '完成「'+task.title+'」，种子 +1、水滴 +2！'
  }
  function decor(data) {
    const n=index(data.decor,themes)
    return n ? `<div class="classDecor theme${n}"><span>${stickers[n]}</span><span>${stickers[n]}</span></div>`:''
  }
  function open({attachRoles,pals,schedule,root,data,begin,edit,portrait,esc,saveClass,leave,life}) {
    // Older saves unlocked every theme up through their star count.
    const legacy=number(data.stars)
    const owned=Array.isArray(data.unlockedThemes)?data.unlockedThemes:[]
    data.unlockedThemes=themes.map((_,i)=>i).filter(i=>i<=legacy || i===data.decor || owned.includes(i))
    if(Object.hasOwn(data,'stars')) {
      delete data.stars
      saveClass(data)
    }
    const communityName=Community.nameOf(data)
    const people=data.people
    const save=()=>saveClass(data)
    const activity=id=>specials[id] || life().activity(id)
    function visit(id) {
      if(id==='closet') {
        if(people.length) leave()
        return wardrobe(Math.max(0,people.findIndex(p=>p.resident)))
      }
      if(id==='cottage') return life().cottage()
      begin(Number(id))
    }
    function choices(ids) {
      return ids.map(id=>{
        const [title,hint]=activity(id)
        return `<button data-trip="${id}" title="${hint}">${id==='cottage'?Community.thumbnail(data.life):`<svg class="tripArt" viewBox="0 0 32 32" aria-hidden="true">${tripArt[id]}</svg>`}${title}</button>`
      }).join('')
    }
    function landmarks(stats) {
      return areas.map(({name,color,ids,x,y})=>{
        const style=`--x:${x}%;--y:${y}%;--area:${color}`
        const first=ids[0]
        const count=stats.filter(t=>!t.complete && t.goal && (ids.includes(t.mode) || (first===0 && [2,17].includes(t.mode)))).length
        return `<button ${count?'title="还有 '+count+' 项今日任务"':''} class="landmark${first===0?' school':''}" data-trip="${first}" style="${style}">
          <span ${count?'data-tasks="'+count+'"':''}>${name}</span></button>`
      }).join('')
    }
    function directory() {
      const groups=[...areas,{name:communityName,color:'#176d59',ids:['cottage']}]
      return groups.map(({name,color,ids})=>`<div class="directoryRow" style="--area:${color}">
        <strong title="${esc(name)}">${esc(name)}</strong>${choices(ids)}</div>`).join('')
    }
    function bindTrips() {
      root.querySelectorAll('[data-trip]').forEach(b=>b.onclick=()=>visit(b.dataset.trip))
    }
    function sceneTabs(id,progress='') {
      const {name,color,ids}=areas.find(area=>area.ids.includes(id))
      return `<div class="sceneTabs" role="group" aria-label="${name}" title="${id==='closet'?'← → 切换人物，↑ ↓ 切换分类':'← → 切换活动'}" style="--area:${color}">
        ${ids.map(n=>`<button data-scene="${n}" aria-pressed="${id===n}">${activity(n)[0]}</button>`).join('')}
        ${progress?`<b>${progress}</b>`:''}</div>`
    }
    function bindTabs() {
      const tabs=root.querySelector('.campusBar > .sceneTabs')
      if(tabs) {
        ClassKeys.mark(root.querySelector('#campusHome'),'0')
        schedule.venue(tabs)
      }
      root.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>{
        // An active game shouldn't restart on a stray click. Multi-stage games
        // can return to their own chapter or activity picker.
        const id=b.dataset.scene
        if(b.getAttribute('aria-pressed')==='true' && !['10','14','15','16'].includes(id)) return
        visit(id)
      })
    }
    function bar(title,id) {
      return `<div class="classTabs campusBar"><button id="campusHome">‹ 地图</button>
        ${id==null?`<strong>${title}</strong>`:sceneTabs(id,title)}${id==='closet'?'<button id="catwalk">时装秀</button><button id="groupPhoto">拍照合影</button>':''}</div>`
    }
    function bind() {
      bindTabs()
      $('#campusHome').onclick=map
    }
    let pet,viewportObserver
    function stopPet() {
      viewportObserver?.disconnect()
      pet?.stop()
      pet=null
    }
    function connectMap(streetPosition,garden,waterBed) {
      const vista=root.querySelector('.campusVista')
      const district=vista.querySelector('.districtHost')
      const returnDistrict=vista.querySelector('#returnDistrict')
      const west=vista.querySelector('.gardenHost')
      const bar=root.querySelector('.mapBar')
      const panels=()=>root.querySelectorAll('.mapBar :popover-open,#dailyPanel:popover-open')
      const scenes=['garden','school','district']
      function syncScene(index) {
        if(bar.dataset.scene===scenes[index]) return
        panels().forEach(panel=>panel.hidePopover())
        bar.dataset.scene=scenes[index]
        const title=bar.querySelector('strong')
        title.textContent=title.title=['我的花园','快乐校园',communityName][index]
      }
      const slide=index=>vista.scrollTo({left:index*vista.clientWidth,
        behavior:matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('still')?'instant':'smooth'})
      const back=(origin)=>{
        slide(1)
        origin.focus({preventScroll:true})
      }
      const updateBalance=()=>$('#mapMall').textContent='🪙 '+number(data.life.coins)+' · 校园商城'
      const building=vista.querySelector('#gameBuilding img')
      const load=()=>{
        if(!building.hasAttribute('src')) building.src='art/game-center.png'
        if(!district.firstElementChild) life().district({host:district,homeButton:bar.querySelector('#districtHome'),info:bar.querySelector('.districtInfo'),
          back:()=>back(returnDistrict),updateBalance})
      }
      returnDistrict.onclick=()=>{
        load()
        slide(2)
        district.querySelector('#backSchool').focus({preventScroll:true})
      }
      let fraction=garden?0:streetPosition==null?1:2,drag=null
      syncScene(fraction)
      function settleChase({practice,pace,won,person,item,me,companion}){
        const log=data.life,previous=log.chase
        const date=today()
        const wins=previous?.date===date?number(previous.wins):0
        const reward=won&&wins<3
        const before={chase:previous,coins:log.coins,bonds:log.bonds}
        const links=data.friendships
        log.chase={date,wins:wins+Number(reward),practice,
          pace:{...previous?.pace,[practice]:pace}}
        if(reward){
          log.coins=number(log.coins)+5
          log.bonds=[0,1,2].map(i=>number(log.bonds?.[i])+Number(i===companion))
          if(person&&me){
            data.friendships={...links}
            Classmates.connect(data,me,person,'一起追回了'+item,[2,0,1])
          }
        }
        if(!save()){
          Object.assign(log,before)
          data.friendships=links
          return '本次未能保存'
        }
        if(!won) return '加油，下次再试！'
        if(!reward) return '今日三次奖励已领完'
        updateBalance()
        return '校园币 +5 · 亲密度 +1'+(person&&me?' · 已记入同学录':'')
      }
      pet=CampusPet.mount(vista.querySelector('.campusMap'),data.life,save,()=>visit(14),people,settleChase)
      const toGarden=vista.querySelector('#toGarden')
      const showGarden=()=>{
        if(!west.firstElementChild) Nursery.open({host:west,waterBed,log:data.life,students:people.filter(p=>p.role==='同学'),esc,
          summary:({count,kinds,total,drops,packets})=>{
            bar.querySelector('.gardenSummary').innerHTML=`花株 ${count}　图鉴 ${kinds}/${total}　💧 水滴 <b id="gardenDrops">${drops}</b>　🌱 种子 ${packets}`
          },
          save:()=>{if(!save()) return false;updateBalance();district.replaceChildren();return true},done:()=>back(toGarden)})
      }
      toGarden.onclick=()=>{
        showGarden()
        slide(0)
        west.querySelector('#leaveGarden,[data-nursery="0"]').focus({preventScroll:true})
      }
      vista.scrollLeft=fraction*vista.clientWidth
      if(garden) {
        showGarden()
        waterBed=null // Reopening the west map must never spend another drop.
      }
      if(streetPosition!=null) {
        load()
        vista.scrollLeft=(2+streetPosition)*vista.clientWidth
        fraction=vista.scrollLeft/vista.clientWidth
      }
      const follow=()=>{
        pet.follow(Math.min(2,fraction))
        const shift=Math.max(0,vista.scrollLeft-2*vista.clientWidth)
        district.parentElement.style.setProperty('--street-offset',shift+'px')
        const picker=bar.querySelector('.streetPicker')
        if(picker) picker.selectedIndex=Math.min(picker.length-1,Math.round(shift/vista.clientWidth))
      }
      follow()
      let viewportWidth=vista.clientWidth
      viewportObserver=new ResizeObserver(()=>{
        // The initial observation can arrive after a keyboard slide has started.
        if(viewportWidth===vista.clientWidth) return
        viewportWidth=vista.clientWidth
        vista.scrollLeft=Math.round(fraction*viewportWidth)
        follow()
      })
      viewportObserver.observe(vista)
      vista.onscroll=()=>{
        // A resize can clamp scrollLeft before the observer restores the selected map.
        if(!viewportWidth || vista.clientWidth!==viewportWidth || page!=='classroom') return
        const nearest=Math.round(vista.scrollLeft/viewportWidth)
        // Fractional CSS pixels at non-default zoom can leave a tiny offset.
        fraction=Math.abs(vista.scrollLeft-nearest*viewportWidth)<1?nearest:vista.scrollLeft/viewportWidth
        if(fraction>1) load()
        if(fraction<1) showGarden()
        else west.replaceChildren()
        follow()
        syncScene(Math.min(2,nearest))
      }
      vista.oncontextmenu=e=>e.preventDefault()
      vista.onpointerdown=e=>{
        if(e.button!==2 || e.buttons!==2) return
        e.preventDefault()
        vista.scrollTo({left:vista.scrollLeft,behavior:'instant'})
        vista.setPointerCapture(e.pointerId)
        vista.classList.add('panning')
        drag={id:e.pointerId,x:e.clientX+vista.scrollLeft}
      }
      vista.onpointermove=e=>{
        if(e.pointerId!==drag?.id) return
        if(!(e.buttons&2)) return end(e)
        vista.scrollLeft=drag.x-e.clientX
      }
      function end(e) {
        if(e.pointerId!==drag?.id) return
        drag=null
        const width=vista.clientWidth
        const nearest=Math.round(vista.scrollLeft/width)*width
        if(Math.abs(vista.scrollLeft-nearest)<width*.15) slide(nearest/width)
        vista.classList.remove('panning')
        if(vista.hasPointerCapture(e.pointerId)) vista.releasePointerCapture(e.pointerId)
      }
      vista.onpointerup=vista.onpointercancel=vista.onlostpointercapture=end
    }
    function map({streetPosition,garden=false,waterBed}={}) {
      leave()
      const stats=daily(data)
      const completed=stats.filter(t=>t.complete).length
      const trip=life().itinerary()
      root.innerHTML=`<div class="classTabs campusBar mapBar"><strong></strong>
        <span class="schoolGroup" title="${esc(data.school)} · ${esc(data.group)}">${esc(data.school)} · ${esc(data.group)}</span>
        <span class="gardenSummary"></span>
        <div class="districtInfo"></div>
        <button id="districtHome">我的小屋</button>
        <button id="showTasks" style="--done:${100*completed/stats.length}%" popovertarget="dailyPanel">今日任务 ${completed}/${stats.length} ▾</button>
        <button id="openLife">活动目录</button>
        <button id="mapMall">🪙 ${number(data.life.coins)} · 校园商城</button>
        <button id="parentCenter" popovertarget="parentPanel">家长中心 ${icon('down')}</button>
        <div id="parentPanel" popover>
          <b>家长中心</b>
          <button id="manage">管理名单<small>${data.demo?'示例班级 · ':''}学校、班级、社区名称与备份</small></button>
          <button id="managePals">同学属性<small>性格、能力与关系</small></button>
          <button id="toggleEvents" aria-pressed="${!data.life.noEvents}">课堂小事件<small>${data.life.noEvents?'已关闭':'已开启'} · 点击切换</small></button>
          <button id="openReport">家长报告<small>最近七天的校园练习</small></button>
          <button id="allPractice">学习概览<small>各模块统计与易错键</small></button>
        </div></div>
        <div class="mapStatus"></div>
        <div class="campusVista"><section class="gardenSide" aria-label="我的花园">
          <div class="mapLawn gardenLawn" aria-hidden="true"></div><div class="pollinators" aria-hidden="true"></div><div class="gardenHost"></div>
        </section><div class="schoolSide"><div class="campusMap">
          ${Cottage.weather(data.life)}
          ${landmarks(stats)}
          <button class="landmark venue" id="musicHouse" style="--x:69.3%;--y:32.5%;--area:#546297"><span>音乐小屋</span></button>
        </div>
        <button class="mapSign west" id="toGarden" aria-keyshortcuts="ArrowLeft"><b>去花园</b></button>
        <button class="mapSign east" id="returnDistrict" aria-keyshortcuts="ArrowRight" title="${esc(communityName)}"><b>${esc(communityName)}</b></button>
        <section class="daily" id="dailyPanel" popover aria-label="今日任务">
        <strong>今日任务<small>每项 +10 币，首项再奖 50 币</small></strong>
        <button id="dayPlan">${trip.label} ›</button>
        ${stats.map(t=>`<button data-trip="${t.mode}" class="${t.complete?'achieved':''}">
          ${t.title}　${t.goal?(t.complete?'✓ ': '')+t.count+' / '+t.goal:'添加同学'}
          <span><i style="width:${t.goal?100*t.count/t.goal:0}%"></i></span></button>`).join('')}
        <button id="goalLink"></button></section></div>
        <section class="district" aria-label="${esc(communityName)}"><div class="mapLawn districtLawn" aria-hidden="true"></div><div class="districtHost"></div>
          <button class="landmark venue" id="gameBuilding" style="--x:44%;--y:91%;--area:#a64816"><img draggable="false" decoding="async" alt=""><span>游戏中心</span></button>
        </section></div>`
      const goalLink=root.querySelector('#goalLink')
      const refreshGoal=()=>{
        const m=Missions.next()
        goalLink.textContent='成长任务 · '+m.name+'　'+Missions.current(m)+' / '+m.goal+' ›'
      }
      root.querySelector('#dailyPanel').addEventListener('beforetoggle',refreshGoal)
      refreshGoal()
      goalLink.onclick=()=>{
        root.querySelector('#dailyPanel').hidePopover()
        Honors.open(Missions.next().id)
      }
      connectMap(streetPosition,garden,waterBed)
      const status=root.querySelector('.mapStatus')
      schedule.attach(status)
      pals.attach(root.querySelector('.schoolSide'))
      attachRoles(status)
      $('#managePals').onclick=()=>{
        $('#parentPanel').hidePopover()
        if(people.some(p=>p.resident)) pals.open()
        else edit(data)
      }
      bindTrips()
      $('#musicHouse').onclick=()=>showPage('musicRoom')
      $('#gameBuilding').onclick=()=>showPage('arcade')
      $('#mapMall').onclick=()=>life().mall($('.mapBar').dataset.scene==='garden'?'garden':'art')
      $('#dayPlan').onclick=life().schedule
      $('#openLife').onclick=()=>life().hub()
      $('#openReport').onclick=()=>life().report()
      $('#allPractice').onclick=()=>{ $('#parentPanel').hidePopover();ParentReport.open() }
      $('#toggleEvents').onclick=()=>{
        data.life.noEvents=!data.life.noEvents
        if(!saveClass(data)) data.life.noEvents=!data.life.noEvents
        $('#toggleEvents').setAttribute('aria-pressed',!data.life.noEvents)
        $('#toggleEvents small').textContent=(data.life.noEvents?'已关闭':'已开启')+' · 点击切换'
      }
      $('#manage').onclick=()=>{ $('#parentPanel').hidePopover();edit(data) }
    }
    let pose='idle',styleIndex=-1
    const {options}=Stylist
    const looks=[...Atelier.looks.map(x=>({...x,items:{...x.items,dress:0}})),...Dresses.looks]
    const collections=['经典校园','公主礼服','梦幻蓬蓬','花园日常']
    const wardrobeCategories=[
      {name:'头像',tabs:[0,4]},
      {name:'服装',tabs:[1,2,9,8,3]},
      {name:'搭配',tabs:[5,6]},
      {name:'收藏夹',tabs:[7]}
    ]
    let favorites=Stylist.readFavorites(data.favoriteLooks)
    function wardrobe(i,tab=0,original=null,part=0,message='') {
      if(!people.length) return edit(data)
      const p=people[i]
      const current=Stylist.snapshot(p)
      const groups=Stylist.groupsFor(p)
      const locks=new Set(groups.filter(([k])=>Array.isArray(p.lookLocks)&&p.lookLocks.includes(k)).map(([k])=>k))
      const saved=favorites.some(x=>Stylist.same(x,current))
      const allLocked=locks.size===groups.length
      const pages=Math.ceil(favorites.length/3)
      if(tab===7)part=Math.min(part,Math.max(0,pages-1))
      const keys=['avatar','design',...Object.keys(options)]
      original??=Object.fromEntries(keys.map(key=>[key,p[key]]))
      const design=Faces.normalize(p.design||Faces.fresh(p,new Set(),i*13))
      const active=Number.isInteger(p.avatar)&&p.avatar>=0&&p.avatar<32?p.avatar:p.face
      const choices=key=>`<div class="wearChoices ${key}">${options[key].map((name,n)=>{
        const sample=key==='outfit'||key==='trim'?`<i style="background:${Characters.colors[key==='trim'?n-1:n]||'white'}"></i>`:
          portrait({...p,[key]:n},key!=='cut',key)
        return `<button data-kind="${key}" data-value="${n}" aria-pressed="${index(p[key],options[key])===n}">${sample}${name}</button>`
      }).join('')}</div>`
      const tabs=['经典头像','上衣','裤裙','配饰','捏脸','套装',locks.size?`风格与锁定（${locks.size}）`:'风格与锁定','收藏夹','连衣裙','鞋子']
      const category=wardrobeCategories.find(group=>group.tabs.includes(tab))
      const sections={3:['发饰','领饰','挎包'],4:['发型','发色','脸型','眼睛','嘴型','眼镜','脸颊']}[tab]||[]
      function content() {
        if(tab===8)return `<div class="dressRack">${Dresses.list.map(({name,tone},j)=>
          `<button data-kind="dress" data-value="${j+1}" aria-pressed="${current.dress===j+1}" style="--wash:${tone[0]}">
            <span>${portrait({...p,dress:j+1,neck:0},true,'dress')}</span>${name}</button>`).join('')}</div>`
        if(tab===6)return `<div class="stylePanel">
          <div class="styleChoices" role="group" aria-label="搭配风格">${['随心',...Stylist.styles.map(x=>x.name)].map((name,n)=>
            `<button data-style="${n-1}" aria-pressed="${styleIndex===n-1}">${name}</button>`).join('')}</div>
          <div class="lockHint"><span>${allLocked?'全部锁住了，点一件解锁吧': '点一下锁住款式和颜色，再点「智能搭配」'}</span>
          <button id="unlockAll" ${locks.size?'':'disabled'}>全部解锁</button></div>
          <div class="lockGrid">${groups.map(([k,label])=>{
            const on=locks.has(k)
            const sample=!current[k]&&['clip','neck','bag'].includes(k)?'—':
              k==='clip'?Characters.thumbnail(active,current.clip,p.design):portrait(p,k!=='cut',k)
            return `<button data-lock="${k}" aria-pressed="${on}" aria-label="${label} · ${options[k][current[k]]}">
              <span class="lockSample">${sample}</span>
              <span>${label}<small>${options[k][current[k]]}</small></span>
              <svg class="padlock" viewBox="0 0 24 24" aria-hidden="true"><path d="${on?'M7 11V7a5 5 0 0 1 10 0v4':'M7 11V7a5 5 0 0 1 10 0'}"/><rect x="4" y="11" width="16" height="11" rx="3"/><path d="M12 15v3"/></svg>
            </button>`
          }).join('')}</div>
        </div>`
        if(tab===7){
          if(!favorites.length)return '<div class="emptyCloset"><b>♡</b><strong>收藏喜欢的搭配</strong><span>穿好后点上方「收藏」，就能在这里一键换上啦。</span></div>'
          return `<div class="savedPanel">
            <div class="savedHead"><strong>全班收藏 · ${favorites.length} 套</strong><span>点人物换上这套</span>
            ${pages>1?`<button data-shelf="-1" aria-label="上一页">←</button>${part+1} / ${pages}<button data-shelf="1" aria-label="下一页">→</button>`:''}</div>
            <div class="savedGrid">${favorites.slice(part*3,part*3+3).map((items,j)=>{
              const n=part*3+j
              return `<div><button data-favorite="${n}" aria-pressed="${Stylist.same(items,current)}">
                <span>${portrait({...p,...items},true)}</span><b>${items.dress?options.dress[items.dress]:options.outfit[items.outfit]+' · '+options.cut[items.cut]}</b>
              </button><button data-remove="${n}" aria-label="移除收藏 ${n+1}">移除</button></div>`
            }).join('')}</div>
          </div>`
        }
        if(tab===5) return `<div class="lookGrid">${looks.slice(part*3,part*3+3).map(({name,items,note,colors},j)=>{
          const n=part*3+j
          const selected=Stylist.same(Stylist.snapshot(items),current)
          return `<button data-look="${n}" aria-pressed="${selected}" style="--wash:${colors[0]}">
            <span>${portrait({...p,...items},true)}</span>
            <b>${name}</b><small>${note}</small>
            <span class="lookColors">${colors.map(c=>`<i style="background:${c}"></i>`).join('')}</span>
          </button>`
        }).join('')}</div>`
        if(!tab) return `<div class="faceGrid">${Array.from({length:32},(_,n)=>`<button data-kind="avatar" data-value="${n}" aria-pressed="${!p.design&&active===n}" aria-label="头像 ${n+1}" title="头像 ${n+1}">${Characters.thumbnail(n)}</button>`).join('')}</div>`
        if(tab===4){
          const key=Object.keys(Faces.lists)[part]
          return `<div class="mixGrid">${Faces.lists[key].map((name,n)=>`<button data-feature="${key}" data-value="${n}" aria-pressed="${!!p.design&&design[key]===n}">${Characters.thumbnail(active,0,{...design,[key]:n})}${name}</button>`).join('')}</div>`
        }
        if(tab===1) return `<h3>款式</h3>${choices('cut')}<h3>颜色</h3>${choices('outfit')}`
        if(tab===2) return `<h3>款式</h3>${choices('bottom')}<h3>颜色</h3>${choices('trim')}`
        if(tab===9) return `<h3>款式</h3>${choices('sole')}<h3>颜色</h3>${choices('shoes')}`
        if(part) return choices(part===1?'neck':'bag')
        return `<div class="clipGrid">${options.clip.map((name,n)=>`<button data-kind="clip" data-value="${n}" aria-pressed="${index(p.clip,options.clip)===n}">${Characters.thumbnail(active,n,p.design)}${name}</button>`).join('')}</div>`
      }
      root.innerHTML=bar('','closet')+`<div class="dressing">
        <div class="tryOn">
          <div class="mirror" data-motion="${pose}">${portrait(p,true)}${message?`<span role="status" class="styleNote">${message}</span>`:''}<strong>${esc(p.name)}</strong></div>
          <div class="poses" role="group" aria-label="动作预览">
          ${Object.entries({idle:'站立',wave:'挥手',run:'跑步',jump:'跳跃',...Characters.reactions}).map(([key,title])=>
            `<button data-pose="${key}" aria-pressed="${key===pose}">${title}</button>`).join('')}
          </div>
        </div>
        <div class="fittings"><div class="wearRow">
        <button id="prevWearer" aria-label="上一位" aria-keyshortcuts="ArrowLeft" title="上一位（←）">←</button>
        <select id="wearer" aria-label="给谁换装？">${people.map((q,j)=>`<option value="${j}" ${i===j?'selected':''}>${j+1} · ${esc(q.name)}（${q.resident?'我':q.role}）</option>`).join('')}</select>
        <button id="nextWearer" aria-label="下一位" aria-keyshortcuts="ArrowRight" title="下一位（→）">→</button>
        <small>${i+1} / ${people.length}</small>
        <button id="rollLook" ${allLocked?'disabled':''}>${allLocked?'全部已锁':'智能搭配'}</button>
        <button id="saveLook" ${saved?'disabled':''}>${saved?'♥ 已收藏':'♡ 收藏'}</button></div>
        <div class="wearTabs" role="group" aria-label="换装分类">${wardrobeCategories.map(group=>
          `<button data-wear-category="${group.tabs[0]}" aria-pressed="${category===group}">${group.name}</button>`).join('')}</div>
        ${category.tabs.length>1?`<div class="wearSubTabs" role="group" aria-label="${category.name}选项">${category.tabs.map(n=>
          `<button data-tab="${n}" aria-pressed="${tab===n}">${tabs[n]}</button>`).join('')}</div>`:''}
        ${tab===5?`<div class="wearParts collections">${collections.map((name,j)=>`<button data-part="${j}" aria-pressed="${part===j}">${name}</button>`).join('')}</div>`:''}
        ${sections.length?`<div class="wearParts">${sections.map((t,n)=>`<button data-part="${n}" aria-pressed="${part===n}">${t}</button>`).join('')}</div>`:''}
        <div class="wearOptions">${content()}</div>
        <div class="wearRow"><button id="undoLook">还原搭配</button>
        ${tab===8?`<button data-kind="dress" data-value="0" ${current.dress?'':'disabled'}>换回上衣和裤裙</button>`:''}
        ${tab===0?'<button id="autoFace">自动头像</button>':''}
        ${tab===4?'<button id="newFace">换个脸</button><button id="distinct">全班去重</button>':''}
        <button id="wearDone">穿好啦，回教室</button></div></div></div>`
      bind()
      const show=mode=>FashionShow.open(root,people,i,mode,esc,next=>wardrobe(next,tab,next===i?original:null,part))
      $('#catwalk').onclick=()=>show('runway')
      $('#groupPhoto').onclick=()=>show('photo')
      function switchTo(next) {
        if(next===i) return
        const scroll=root.querySelector('.wearOptions').scrollTop
        wardrobe(next,tab,null,part)
        root.querySelector('.wearOptions').scrollTop=scroll
      }
      $('#wearer').onchange=e=>switchTo(+e.target.value)
      $('#prevWearer').onclick=()=>switchTo((i+people.length-1)%people.length)
      $('#nextWearer').onclick=()=>switchTo((i+1)%people.length)
      function apply(changes,note) {
        // A dress replaces both garment slots, but never overwrites their saved pieces.
        if('dress' in changes&&!!changes.dress!==!!current.dress){
          if(locks.has('cut')||locks.has('bottom')||locks.has('dress'))
            changes={...changes,lookLocks:[...locks].filter(k=>!['cut','bottom','dress'].includes(k))}
        }
        const updated={...p,...changes}
        const copy=people.slice()
        copy[i]=updated
        if(!saveClass({...data,people:copy})) return
        audio.cue('turn')
        if(changes.dress===0&&Stylist.styles[styleIndex]?.dressOnly)styleIndex=-1
        if(changes.dress&&styleIndex===2)styleIndex=-1
        Object.assign(p,changes)
        wardrobe(i,tab,original,part,note)
      }
      const mirror=root.querySelector('.mirror')
      Characters.react(mirror,pose)
      root.querySelectorAll('[data-pose]').forEach(b=>b.onclick=()=>{
        pose=b.dataset.pose
        mirror.dataset.motion=pose
        Characters.react(mirror,pose)
        root.querySelectorAll('[data-pose]').forEach(btn=>btn.setAttribute('aria-pressed',btn===b))
      })
      root.querySelectorAll('[data-look]').forEach(b=>b.onclick=()=>apply(looks[b.dataset.look].items))
      for(const attribute of ['data-wear-category','data-tab']){
        root.querySelectorAll(`[${attribute}]`).forEach(button=>button.onclick=()=>{
          if(button.getAttribute('aria-pressed')==='true')return
          const next=button.getAttribute(attribute)
          wardrobe(i,+next,original)
          root.querySelector(`[${attribute}="${next}"]`).focus()
        })
      }
      root.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>wardrobe(i,tab,original,+b.dataset.part))
      root.querySelectorAll('[data-feature]').forEach(b=>b.onclick=()=>apply({design:{...design,[b.dataset.feature]:+b.dataset.value}}))
      root.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>{
        const {kind,value}=b.dataset
        if(kind==='avatar')return apply({avatar:+value,design:undefined})
        const changes={[kind]:+value}
        if(current.dress&&['cut','outfit','bottom','trim'].includes(kind))changes.dress=0
        apply(changes)
      })
      if(!tab) $('#autoFace').onclick=()=>apply({avatar:undefined,design:undefined})
      if(tab===4){
        $('#newFace').onclick=()=>apply({design:Faces.fresh(p,new Set(people.map(Faces.key)),Math.floor(Math.random()*800))})
        $('#distinct').onclick=()=>{
          const copy=structuredClone(people)
          const total=Faces.separate(copy,true)
          const box=$('.wearOptions')
          box.innerHTML=`<div class="dedup">${total?`将替换 ${total} 个重复头像，优先保留手选的形象。服装和名单不变。<button id="confirmFaces">确认更换</button>`:'大家的头像都不一样！'}<button id="cancelFaces">返回</button></div>`
          $('#cancelFaces').onclick=()=>wardrobe(i,tab,original,part)
          if(total) $('#confirmFaces').onclick=()=>{
            if(!saveClass({...data,people:copy}))return
            people.forEach((q,j)=>Object.assign(q,copy[j]))
            wardrobe(i,tab,null,part)
          }
        }
      }
      function roll(){
        if((tab===8||Stylist.styles[styleIndex]?.dressOnly)&&(locks.has('cut')||locks.has('bottom')))
          return wardrobe(i,tab,original,part,'请先解锁上衣和裤裙')
        const chosen=tab===8&&styleIndex===2?-1:styleIndex
        const look=Stylist.mix(p,locks,chosen,tab===8)
        if(look)apply(look.changes,look.name)
        else wardrobe(i,tab,original,part,'换个风格或解锁吧')
      }
      $('#rollLook').onclick=roll
      root.querySelectorAll('[data-style]').forEach(b=>b.onclick=()=>{
        styleIndex=+b.dataset.style
        if(allLocked)wardrobe(i,tab,original,part)
        else roll()
      })
      root.querySelectorAll('[data-lock]').forEach(b=>b.onclick=()=>{
        const k=b.dataset.lock
        if(locks.has(k))locks.delete(k)
        else locks.add(k)
        apply({lookLocks:[...locks]})
      })
      if(tab===6)$('#unlockAll').onclick=()=>apply({lookLocks:[]})
      function saveShelf(next,note,page){
        if(!saveClass({...data,favoriteLooks:next}))return
        audio.cue('step')
        favorites=data.favoriteLooks=next
        wardrobe(i,tab,original,page,note)
      }
      $('#saveLook').onclick=()=>saveShelf([current,...favorites],'♥ 已放入收藏夹',tab===7?0:part)
      root.querySelectorAll('[data-favorite]').forEach(b=>b.onclick=()=>apply(favorites[+b.dataset.favorite],'已换上收藏'))
      root.querySelectorAll('[data-shelf]').forEach(b=>b.onclick=()=>wardrobe(i,tab,original,(part+pages+Number(b.dataset.shelf))%pages))
      root.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{
        const n=+b.dataset.remove
        const box=b.parentElement
        box.innerHTML='<div class="removePrompt"><strong>从收藏夹移除？</strong><button>保留</button><button>确认移除</button></div>'
        box.querySelector('button').onclick=()=>wardrobe(i,tab,original,part)
        box.querySelector('button:last-child').onclick=()=>saveShelf(favorites.filter((_,j)=>j!==n),'已移除收藏',part)
      })
      $('#undoLook').onclick=()=>apply(original)
      $('#wearDone').onclick=()=>begin(0)
    }

    function themeList() {
      return themes.map((name,i)=>({name,icon:stickers[i],cost:prices[i],
        owned:data.unlockedThemes.includes(i),active:index(data.decor,themes)===i}))
    }
    function applyTheme(i,done) {
      const theme=themeList()[i]
      if(!theme || theme.active) return
      const cost=theme.owned?0:theme.cost
      const commit=()=>{
        if(data.life.coins<cost) return
        const old=data.decor
        if(cost) data.unlockedThemes.push(i)
        data.life.coins-=cost
        data.decor=i
        if(!save()) {
          data.decor=old
          data.life.coins+=cost
          if(cost) data.unlockedThemes.pop()
          return done('保存失败，未扣币')
        }
        done('已换上'+theme.name+'主题'+(cost?' · −'+cost+' 币':''))
      }
      if(!cost) return commit()
      if(data.life.coins<cost) return
      const panel=document.createElement('dialog')
      panel.className='houseLetter'
      panel.innerHTML=`<strong>${theme.icon} ${theme.name}教室</strong>
        <div>花 ${cost} 校园币永久解锁并换上？</div>
        <div>购买后还剩 ${data.life.coins-cost} 币，以后免费切换。</div>
        <div><button id="cancelTheme">取消</button> <button id="buyTheme">确认解锁</button></div>`
      root.append(panel)
      panel.onclose=()=>panel.remove()
      panel.querySelector('#cancelTheme').onclick=()=>panel.close()
      panel.querySelector('#buyTheme').onclick=()=>{panel.close();commit()}
      panel.showModal()
    }
    function entrances(vista,scene) {
      if(scene==='school') return [...vista.querySelectorAll('.campusMap .landmark')]
      if(scene==='garden') return [...vista.querySelectorAll('.gardenPlaces button:not(.mapSign)')]
      const street=root.querySelector('.streetPicker').selectedIndex
      const block=vista.querySelectorAll('.townBlock')[street]
      const doors=[...block.querySelectorAll('[data-door]')]
      if(!street) doors.unshift(vista.querySelector('#gameBuilding'))
      return doors
    }
    function moveOnMap(e,buttons) {
      const current=document.activeElement
      if(!buttons.includes(current)) return cycleButtons(e,buttons)
      e.preventDefault()
      const [dx,dy]={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
      const center=button=>{
        const r=button.getBoundingClientRect()
        return [r.left+r.width/2,r.top+r.height/2]
      }
      const [x,y]=center(current)
      let next,best=Infinity
      for(const button of buttons) {
        if(button.disabled || !button.getClientRects().length) continue
        const [u,v]=center(button)
        const ahead=dx*(u-x)+dy*(v-y),offset=Math.abs(dy*(u-x)-dx*(v-y))
        // Ignore small differences in height between neighbors on the same row.
        if(ahead<=offset*.45) continue
        const cost=Math.hypot(ahead,offset)+offset
        if(cost<best) {best=cost;next=button}
      }
      next?.focus({preventScroll:true})
    }
    function mapKey(e) {
      const vista=root.querySelector('.campusVista')
      if(vista && navigationKey(e) && !e.repeat && /^(Arrow(Left|Right|Up|Down)|PageUp|PageDown|Escape)$/.test(e.key)) {
        const scene=root.querySelector('.mapBar').dataset.scene
        const panel=vista.querySelector('.gardenPanel')
        const horizontal=e.key==='ArrowLeft' || e.key==='ArrowRight'
        // Native horizontal scrolling can leave the map halfway between two signs.
        if(horizontal) e.preventDefault()
        if(e.key==='Escape') {
          if(!panel && document.activeElement.matches('.landmark,.gardenPlaces button:not(.mapSign),[data-door]')) {
            e.preventDefault()
            document.activeElement.blur()
            return
          }
        } else if(vista.matches('.panning') || vista.querySelector('.arranging,.panorama,.seedTray,.beds.dragging,.gardenMenu:not([hidden]),.palActions:not([hidden]),.palWords:not([hidden]),.gardenPalActions:not([hidden])')) return
        else if(panel) {
          if(horizontal || e.key.startsWith('Page')) {
            e.preventDefault()
            const prev=e.key==='ArrowLeft' || e.key==='PageUp'
            panel.querySelector('.panelPages:not([hidden]) button:'+(prev?'first-child':'last-child'))?.click()
          }
          return
        } else if(e.key.startsWith('Arrow')) {
          const buttons=entrances(vista,scene)
          if(!horizontal || buttons.includes(document.activeElement)) return moveOnMap(e,buttons)
          const signs={school:['#toGarden','#returnDistrict'],garden:[null,'#leaveGarden'],district:['#backSchool',null]}
          const sign=signs[scene][Number(e.key==='ArrowRight')]
          if(sign) vista.querySelector(sign)?.click()
          return
        }
        if(scene==='district' && e.key.startsWith('Page')) {
          const picker=root.querySelector('.streetPicker')
          e.preventDefault()
          const index=picker.selectedIndex+(e.key==='PageUp'?-1:1)
          if(picker.options[index]) {
            if(vista.contains(document.activeElement)) document.activeElement.blur()
            picker.selectedIndex=index
            picker.dispatchEvent(new Event('change'))
          }
          return
        }
      }
      if(vista && vista.scrollLeft<.5*vista.clientWidth && e.key==='Escape' && !e.target.closest('dialog')) {
        const close=vista.querySelector('.gardenPanel [data-nursery="0"]')
        if(close) return close.click()
      }
      if(vista && vista.scrollLeft<=1.5*vista.clientWidth) return pet?.key(e)
    }
    return {themeList,applyTheme,map,stopPet,mapKey,bar,bind,sceneTabs,bindTabs,directory,bindTrips,manage:()=>edit(data)}
  }
  return {open,record,decor}
})()
