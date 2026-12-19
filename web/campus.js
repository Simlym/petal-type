'use strict'
// The classroom owns the roster and typing session. These views use the same people.
const Campus = (() => {
  const themes = ['原木','樱花','海洋','星空','彩虹']
  const stickers = ['','🌸','🐳','🌙','🌈']
  const today = () => new Date().toDateString()
  const number = n => Number.isSafeInteger(n) && n>=0 ? n : 0
  const index = (n,list) => number(n)<list.length ? number(n) : 0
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
    function bar(title) {
      return `<div class="classTabs campusBar"><button id="campusHome">‹ 校园地图</button><strong>${title}</strong><button id="manage">管理名单</button></div>`
    }
    function bind() {
      $('#campusHome').onclick=map
      $('#manage').onclick=()=>edit(data)
    }
    function map() {
      leave()
      const stats=daily(data)
      root.innerHTML=`<div class="classTabs campusBar"><strong>快乐校园</strong>
        <span>${esc(data.school)} · ${esc(data.group)}</span>
        <button id="openLife">校园生活</button>
        <button id="openReport">家长报告</button>
        <button id="decorate">★ ${number(data.stars)}　装扮教室</button>
        <button id="manage">${data.demo?'示例班级 · ':''}管理名单</button></div>
        <div class="campusMap">
          <button class="pin gate" data-trip="4">早安打招呼</button>
          <button class="pin school" data-trip="0">我的班级</button>
          <button class="pin sports" data-trip="5">操场找朋友</button>
          <button class="pin house" id="closet">换装小屋</button>
          <button class="pin gamesDay" data-trip="6">校园运动会</button>
          <button class="pin post" data-trip="7">校园小信使</button>
        </div>
        <div class="daily"><strong>今日任务<small>每项奖励一颗星</small></strong>
        ${stats.map(t=>`<button data-trip="${t.mode}" class="${t.complete?'achieved':''}">
          ${t.title}　${t.goal?(t.complete?'✓ ': '')+t.count+' / '+t.goal:'添加同学'}
          <span><i style="width:${t.goal?100*t.count/t.goal:0}%"></i></span></button>`).join('')}</div>`
      root.querySelectorAll('[data-trip]').forEach(b=>b.onclick=()=>begin(+b.dataset.trip))
      $('#closet').onclick=()=>wardrobe(0)
      $('#openLife').onclick=()=>life().hub()
      $('#openReport').onclick=()=>life().report()
      $('#decorate').onclick=()=>arrange()
      $('#manage').onclick=()=>edit(data)
    }
    function wardrobe(i,tab=0,original=null) {
      if(!people.length) return edit(data)
      const p=people[i]
      const options={
        cut:['经典校服','水手服','连帽衫','爱心条纹','牛仔背带','运动外套','小熊衫'],
        outfit:['藏青','薄荷绿','草莓粉','晴空蓝','柠檬黄','香芋紫','蜜橙','奶油白','青苹果','樱桃红'],
        bottom:['原搭配','百褶裙','短裤','长裤','同色裙','牛仔裤'],
        shoes:['可可棕','米白','樱花粉','海蓝','松绿','橘黄'],
        clip:['无配饰','小花','星星','蝴蝶结','小皇冠','爱心','绿叶','小兔子','蝴蝶']
      }
      const keys=['avatar',...Object.keys(options)]
      original??=Object.fromEntries(keys.map(key=>[key,p[key]]))
      const active=Number.isInteger(p.avatar)&&p.avatar>=0&&p.avatar<32?p.avatar:p.face
      const choices=key=>`<div class="wearChoices ${key}">${options[key].map((name,n)=>{
        const sample=key==='outfit'?`<i style="background:${Characters.colors[n]}"></i>`:
          portrait({...p,[key]:n},key!=='cut',key)
        return `<button data-kind="${key}" data-value="${n}" aria-pressed="${index(p[key],options[key])===n}">${sample}${name}</button>`
      }).join('')}</div>`
      const tabs=['头像','上衣','裤裙和鞋','配饰']
      function content() {
        if(!tab) return `<div class="faceGrid">${Array.from({length:32},(_,n)=>`<button data-kind="avatar" data-value="${n}" aria-pressed="${active===n}" aria-label="头像 ${n+1}" title="头像 ${n+1}">${Characters.thumbnail(n)}</button>`).join('')}</div>`
        if(tab===1) return `<h3>款式</h3>${choices('cut')}<h3>颜色</h3>${choices('outfit')}`
        if(tab===2) return `<h3>裤裙</h3>${choices('bottom')}<h3>鞋子</h3>${choices('shoes')}`
        return `<div class="clipGrid">${options.clip.map((name,n)=>`<button data-kind="clip" data-value="${n}" aria-pressed="${index(p.clip,options.clip)===n}">${Characters.thumbnail(active,n)}${name}</button>`).join('')}</div>`
      }
      root.innerHTML=bar('换装小屋')+`<div class="dressing">
        <div class="mirror">${portrait(p,true)}<strong>${esc(p.name)}</strong></div>
        <div class="fittings"><div class="wearRow"><label>给谁换装？
        <select id="wearer">${people.map((q,j)=>`<option value="${j}" ${i===j?'selected':''}>${j+1} · ${esc(q.name)}（${q.role}）</option>`).join('')}</select></label>
        <button id="rollLook">随机搭配</button></div>
        <div class="wearTabs">${tabs.map((t,n)=>`<button data-tab="${n}" aria-pressed="${tab===n}">${t}</button>`).join('')}</div>
        <div class="wearOptions">${content()}</div>
        <div class="wearRow"><button id="undoLook">还原搭配</button>
        ${tab===0?'<button id="autoFace">自动头像</button>':''}
        <button id="wearDone">穿好啦，回教室</button></div></div></div>`
      bind()
      $('#wearer').onchange=e=>wardrobe(+e.target.value,tab)
      function apply(changes) {
        const updated={...p,...changes}
        const copy=people.slice()
        copy[i]=updated
        if(!saveClass({...data,people:copy})) return
        Object.assign(p,changes)
        wardrobe(i,tab,original)
      }
      root.querySelectorAll('[data-tab]').forEach(b=>b.onclick=()=>wardrobe(i,+b.dataset.tab,original))
      root.querySelectorAll('[data-kind]').forEach(b=>b.onclick=()=>apply({[b.dataset.kind]:+b.dataset.value}))
      if(!tab) $('#autoFace').onclick=()=>apply({avatar:undefined})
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
    return {map,arrange,bar,bind,manage:()=>edit(data)}
  }
  return {open,record,decor}
})()
