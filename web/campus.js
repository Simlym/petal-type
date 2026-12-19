'use strict'
// The classroom owns the roster and typing session. These views use the same people.
const Campus = (() => {
  const themes = ['原木','樱花','海洋','星空','彩虹']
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
    {name:'生活小屋',color:'#a13b66',ids:['closet','cottage',14],x:48,y:88},
    {name:'食堂',color:'#99591e',ids:[13,12],x:81,y:86}
  ]
  const specials={
    0:['我的班级','点名、发作业、合影','🏫'],4:['早安打招呼','向老师和同学问好','👋'],
    5:['操场找朋友','邀请同学来跳绳','🤝'],closet:['换装小屋','挑头像、换衣服','🎀'],
    cottage:['我的小屋','选家具、换季节','🏡']
  }
  const tasks = [
    {mode:4,title:'早安问好',goal:5},
    {mode:5,title:'邀请伙伴',goal:3},
    {mode:2,title:'分发作业',goal:5}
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
    data.stars=number(data.stars)+1
    return '★ 完成「'+task.title+'」，获得一颗星！'
  }
  function decor(data) {
    const n=index(data.decor,themes)
    return n ? `<div class="classDecor theme${n}"><span>${stickers[n]}</span><span>${stickers[n]}</span></div>`:''
  }
  function open({root,data,begin,edit,portrait,esc,saveClass,leave,life}) {
    const people=data.people
    const save=()=>saveClass(data)
    const activity=id=>specials[id] || life().activity(id)
    function visit(id) {
      if(id==='closet') {
        if(people.length) leave()
        return wardrobe(0)
      }
      if(id==='cottage') return life().cottage()
      begin(Number(id))
    }
    function choices(ids) {
      return ids.map(id=>{
        const [title,hint,icon]=activity(id)
        return `<button data-trip="${id}" title="${hint}"><i aria-hidden="true">${icon}</i>${title}</button>`
      }).join('')
    }
    function landmarks() {
      return areas.map(({name,color,ids,x,y})=>{
        const style=`--x:${x}%;--y:${y}%;--area:${color}`
        if(ids.length===1) return `<button class="landmark school" data-trip="${ids[0]}" style="${style}">
          <span>${name} · ${activity(ids[0])[0]}</span></button>`
        return `<details class="landmark" style="${style}">
          <summary><span>${name}</span></summary>
          <div class="placeMenu ${y>50?'above':''}">${choices(ids)}</div>
        </details>`
      }).join('')
    }
    function directory() {
      return areas.map(({name,color,ids})=>`<div class="directoryRow" style="--area:${color}">
        <strong>${name}</strong>${choices(ids)}</div>`).join('')
    }
    function bindTrips() {
      root.querySelectorAll('[data-trip]').forEach(b=>b.onclick=()=>visit(b.dataset.trip))
    }
    function sceneTabs(id,progress='') {
      const {name,color,ids}=areas.find(area=>area.ids.includes(id))
      return `<div class="sceneTabs" role="group" aria-label="${name}" style="--area:${color}">
        <strong>${name}</strong>${ids.map(n=>`<button data-scene="${n}" aria-pressed="${id===n}">${activity(n)[0]}</button>`).join('')}
        ${progress?`<b>${progress}</b>`:''}</div>`
    }
    function bindTabs() {
      root.querySelectorAll('[data-scene]').forEach(b=>b.onclick=()=>{
        // An active game shouldn't restart on a stray click. Multi-stage games
        // can return to their own chapter or activity picker.
        const id=b.dataset.scene
        if(b.getAttribute('aria-pressed')==='true' && !['10','14','15','16'].includes(id)) return
        visit(id)
      })
    }
    function bar(title,id) {
      return `<div class="classTabs campusBar"><button id="campusHome">‹ 校园地图</button>
        ${id==null?`<strong>${title}</strong>`:sceneTabs(id,title)}<button id="manage">管理名单</button></div>`
    }
    function bind() {
      bindTabs()
      $('#campusHome').onclick=map
      $('#manage').onclick=()=>edit(data)
    }
    function map() {
      leave()
      const stats=daily(data)
      const trip=life().itinerary()
      root.innerHTML=`<div class="classTabs campusBar mapBar"><strong>快乐校园</strong>
        <span>${esc(data.school)} · ${esc(data.group)}</span>
        <button id="openLife">活动目录</button>
        <button id="mapAlbum">🪙 ${number(data.life.coins)} · 收藏册</button>
        <button id="decorate">★ ${number(data.stars)}　装扮教室</button>
        <button id="openReport">家长报告</button>
        <button id="manage">${data.demo?'示例班级 · ':''}管理名单</button></div>
        <div class="campusMap daylight${trip.count}">
          ${Cottage.weather(data.life)}
          ${landmarks()}
        </div>
        <div class="daily"><button id="dayPlan">${trip.label} ›</button><strong>今日任务<small>每项奖励一颗星</small></strong>
        ${stats.map(t=>`<button data-trip="${t.mode}" class="${t.complete?'achieved':''}">
          ${t.title}　${t.goal?(t.complete?'✓ ': '')+t.count+' / '+t.goal:'添加同学'}
          <span><i style="width:${t.goal?100*t.count/t.goal:0}%"></i></span></button>`).join('')}</div>`
      bindTrips()
      const atlas=root.querySelector('.campusMap')
      atlas.onclick=e=>{
        const opened=atlas.querySelector('details[open]')
        if(opened && !opened.contains(e.target)) opened.open=false
      }
      atlas.onkeydown=e=>{
        if(e.key!=='Escape') return
        const opened=atlas.querySelector('details[open]')
        if(opened) {
          opened.open=false
          opened.querySelector('summary').focus()
        }
      }
      $('#mapAlbum').onclick=life().album
      $('#dayPlan').onclick=life().schedule
      $('#openLife').onclick=()=>life().hub()
      $('#openReport').onclick=()=>life().report()
      $('#decorate').onclick=()=>arrange()
      $('#manage').onclick=()=>edit(data)
    }
    function wardrobe(i,tab=0,original=null,part=0) {
      if(!people.length) return edit(data)
      const p=people[i]
      const options={
        cut:['经典校服','水手服','连帽衫','爱心条纹','牛仔背带','运动外套','小熊衫','菱格背心','星星队服','牛仔外套','音乐衫','小兔衫'],
        outfit:['藏青','薄荷绿','草莓粉','晴空蓝','柠檬黄','香芋紫','蜜橙','奶油白','青苹果','樱桃红'],
        bottom:['原搭配','百褶裙','短裤','长裤','同色裙','牛仔裤','运动裤','工装裤','花边裙','格子裙'],
        trim:['原色','藏青','薄荷','草莓','晴空','柠檬','香芋','蜜橙','奶油','青果','樱桃'],
        shoes:['可可棕','米白','樱花粉','海蓝','松绿','橘黄','紫藤','红莓','黑色','湖蓝'],
        sole:['小皮鞋','运动鞋','雪地靴','搭扣鞋','兔兔鞋','高帮鞋'],
        neck:['无','红领巾','围巾','大领结','金牌'],
        bag:['无','草莓包','柠檬包','天空包','薄荷包','香芋包'],
        clip:['无配饰','小花','星星','蝴蝶结','小皇冠','爱心','绿叶','小兔子','蝴蝶']
      }
      const keys=['avatar','design',...Object.keys(options)]
      original??=Object.fromEntries(keys.map(key=>[key,p[key]]))
      const design=Faces.normalize(p.design||Faces.fresh(p,new Set(),i*13))
      const active=Number.isInteger(p.avatar)&&p.avatar>=0&&p.avatar<32?p.avatar:p.face
      const choices=key=>`<div class="wearChoices ${key}">${options[key].map((name,n)=>{
        const sample=key==='outfit'||key==='trim'?`<i style="background:${Characters.colors[key==='trim'?n-1:n]||'white'}"></i>`:
          portrait({...p,[key]:n},key!=='cut',key)
        return `<button data-kind="${key}" data-value="${n}" aria-pressed="${index(p[key],options[key])===n}">${sample}${name}</button>`
      }).join('')}</div>`
      const tabs=['经典头像','上衣','裤裙和鞋','配饰','捏脸']
      const sections=[[],[],['裤裙','裤裙颜色','鞋款'],['发饰','领饰','挎包'],['发型','发色','脸型','眼睛','嘴型','眼镜','脸颊']][tab]
      function content() {
        if(!tab) return `<div class="faceGrid">${Array.from({length:32},(_,n)=>`<button data-kind="avatar" data-value="${n}" aria-pressed="${!p.design&&active===n}" aria-label="头像 ${n+1}" title="头像 ${n+1}">${Characters.thumbnail(n)}</button>`).join('')}</div>`
        if(tab===4){
          const key=Object.keys(Faces.lists)[part]
          return `<div class="mixGrid">${Faces.lists[key].map((name,n)=>`<button data-feature="${key}" data-value="${n}" aria-pressed="${!!p.design&&design[key]===n}">${Characters.thumbnail(active,0,{...design,[key]:n})}${name}</button>`).join('')}</div>`
        }
        if(tab===1) return `<h3>款式</h3>${choices('cut')}<h3>颜色</h3>${choices('outfit')}`
        if(tab===2) return (part===0?choices('bottom'):part===1?choices('trim'):choices('sole'))+'<h3>鞋子颜色</h3>'+choices('shoes')
        if(part) return choices(part===1?'neck':'bag')
        return `<div class="clipGrid">${options.clip.map((name,n)=>`<button data-kind="clip" data-value="${n}" aria-pressed="${index(p.clip,options.clip)===n}">${Characters.thumbnail(active,n,p.design)}${name}</button>`).join('')}</div>`
      }
      root.innerHTML=bar('','closet')+`<div class="dressing">
        <div class="mirror">${portrait(p,true)}<strong>${esc(p.name)}</strong></div>
        <div class="fittings"><div class="wearRow">
        <button id="prevWearer" aria-label="上一位" aria-keyshortcuts="ArrowLeft" title="上一位（←）">←</button>
        <select id="wearer" aria-label="给谁换装？">${people.map((q,j)=>`<option value="${j}" ${i===j?'selected':''}>${j+1} · ${esc(q.name)}（${q.role}）</option>`).join('')}</select>
        <button id="nextWearer" aria-label="下一位" aria-keyshortcuts="ArrowRight" title="下一位（→）">→</button>
        <small>${i+1} / ${people.length}</small>
        <button id="rollLook">随机搭配</button></div>
        <div class="wearTabs">${[4,0,1,2,3].map(n=>`<button data-tab="${n}" aria-pressed="${tab===n}">${tabs[n]}</button>`).join('')}</div>
        ${sections.length?`<div class="wearParts">${sections.map((t,n)=>`<button data-part="${n}" aria-pressed="${part===n}">${t}</button>`).join('')}</div>`:''}
        <div class="wearOptions">${content()}</div>
        <div class="wearRow"><button id="undoLook">还原搭配</button>
        ${tab===0?'<button id="autoFace">自动头像</button>':''}
        ${tab===4?'<button id="newFace">换个脸</button><button id="distinct">全班去重</button>':''}
        <button id="wearDone">穿好啦，回教室</button></div></div></div>`
      bind()
      function switchTo(next) {
        if(next===i) return
        const scroll=root.querySelector('.wearOptions').scrollTop
        wardrobe(next,tab,null,part)
        root.querySelector('.wearOptions').scrollTop=scroll
      }
      $('#wearer').onchange=e=>switchTo(+e.target.value)
      $('#prevWearer').onclick=()=>switchTo((i+people.length-1)%people.length)
      $('#nextWearer').onclick=()=>switchTo((i+1)%people.length)
      function apply(changes) {
        const updated={...p,...changes}
        const copy=people.slice()
        copy[i]=updated
        if(!saveClass({...data,people:copy})) return
        Object.assign(p,changes)
        wardrobe(i,tab,original,part)
      }
      root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>wardrobe(i,+b.dataset.tab,original))
      root.querySelectorAll('[data-part]').forEach(b=>b.onclick=()=>wardrobe(i,tab,original,+b.dataset.part))
      root.querySelectorAll('[data-feature]').forEach(b=>b.onclick=()=>apply({design:{...design,[b.dataset.feature]:+b.dataset.value}}))
      root.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>apply(b.dataset.kind==='avatar'?{avatar:+b.dataset.value,design:undefined}:{[b.dataset.kind]:+b.dataset.value}))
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
      $('#rollLook').onclick=()=>apply(Object.fromEntries(Object.entries(options).map(([k,list])=>[k,Math.floor(Math.random()*list.length)])))
      $('#undoLook').onclick=()=>apply(original)
      $('#wearDone').onclick=()=>begin(0)
    }

    function arrange(start=0,first=null) {
      leave()
      const stars=number(data.stars)
      const pages=Math.max(1,Math.ceil(people.length/12))
      const list=people.slice(start,start+12)
      root.innerHTML=bar('调座位 · 装扮教室')+`<div class="room">${decor(data)}
        <div class="chalk"><small>选两个座位交换，自动保存</small><strong>${first===null?'想和谁坐一起？':'已选 '+esc(people[first].name)}</strong></div>
        <div class="turn"><button id="prev">‹</button>${1+start/12} / ${pages}<button id="next">›</button></div>
        <div class="seats" style="--cols:${Math.min(6,Math.ceil(list.length/2)||1)}">
        ${list.map((p,i)=>`<button class="seat ${first===start+i?'focusSeat':''}" data-swap="${start+i}">${portrait(p)}<span>${start+i+1} · ${esc(p.name)}</span></button>`).join('')}</div></div>
        <div class="classPrompt styles"><strong>★ ${stars}</strong>
        ${themes.map((t,i)=>`<button data-style="${i}" aria-pressed="${index(data.decor,themes)===i}" ${stars<i?'disabled':''}>${stickers[i]}${t}${stars<i?' '+i+'★':''}</button>`).join('')}
        <button id="seatDone">回教室</button></div>`
      bind()
      $('#prev').onclick=()=>arrange((start+12*(pages-1))%(12*pages),first)
      $('#next').onclick=()=>arrange((start+12)%(12*pages),first)
      $('#seatDone').onclick=()=>begin(0)
      root.querySelectorAll('[data-swap]').forEach(b=>b.onclick=()=>{
        const j=+b.dataset.swap
        if(first===null) return arrange(start,j)
        ;[people[first],people[j]]=[people[j],people[first]]
        save()
        arrange(start)
      })
      root.querySelectorAll('[data-style]').forEach(b=>b.onclick=()=>{
        data.decor=+b.dataset.style
        save()
        arrange(start,first)
      })
    }
    return {map,arrange,bar,bind,sceneTabs,bindTabs,directory,bindTrips,manage:()=>edit(data)}
  }
  return {open,record,decor}
})()
