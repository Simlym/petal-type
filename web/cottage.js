'use strict'
const Cottage = (() => {
  // The first choice in each row is always available, including on old saves.
  const furniture=[
    ['墙纸',['奶油','蜜桃','薄荷'],[0,30,30]],
    ['地毯',['暖黄','玫瑰','海蓝'],[0,40,40]],
    ['窗边',['绿叶','向日葵','仙人掌'],[0,60,60]]
  ]
  const seasons=[
    ['春日花雨','🌸',['春风','花瓣','嫩芽','燕子','春雨']],
    ['夏日阵雨','💧',['雨伞','彩虹','雷雨','荷叶','蝉鸣']],
    ['秋日落叶','🍁',['枫叶','丰收','桂花','秋风','稻田']],
    ['冬日飘雪','❄️',['雪花','雪人','围巾','手套','冰雪']]
  ]
  const season=log=>Number.isInteger(log?.season) && seasons[log.season]?log.season:
    Math.floor(((new Date().getMonth()+10)%12)/3)
  function weather(log) {
    const n=season(log)
    return `<div class="weather sky${n}" aria-hidden="true">${Array.from({length:n===1?45:19},(_,i)=>
      `<i style="left:${i*37%100}%;top:${i*53%100}%;animation-delay:-${i*1.67}s">${n===1?'':seasons[n][1]}</i>`).join('')}</div>`
  }

  const rooms=['卧室','阳台','宠物角','荣誉墙']
  const categories=['起居','花木','宠物','摆件']
  // Name, price, width as a percentage of the scene, starter position.
  const items=[
    ['橡木书桌',0,25,[0,80,61]],['藤蔓书架',120,27],['贝壳沙发',150,23],['暖光床头柜',0,17,[0,42,60]],
    ['郁金香',0,18,[1,22,73]],['雏菊水壶',35,12],['藤编秋千',200,32],['柠檬树',95,23],
    ['软绵小窝',0,23,[2,29,77]],['小鱼食碗',35,13],['猫爬架',160,28],['玩具篮',70,18],
    ['红宝石杯',180,18],['星光勋章',100,14],['地球仪',80,12],['闹钟',80,9]
  ]
  const key=i=>i===14?'3-1':i===15?'3-2':'item-'+i
  const owned=(log,i)=>!items[i][1] || log.furniture.includes(key(i))
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
  function position(i,room,x,y) {
    const r=items[i][2]/2
    return {room,x:clamp(x,r,100-r),y:clamp(y,r*1.5,100-r*1.5)}
  }
  function setup(log) {
    if(!Array.isArray(log.furniture)) log.furniture=[]
    if(!Array.isArray(log.placed)) log.placed=[]
    const layout=Array.isArray(log.layout)?log.layout:null
    log.layout=items.map((item,i)=>{
      if(!owned(log,i)) return null
      if(!layout) {
        if(i>=14 && i===log.placed[3]+13) return position(i,0,85,52)
        return item[3]?position(i,...item[3]):null
      }
      const p=layout[i]
      return p && Number.isInteger(p.room) && rooms[p.room] && Number.isFinite(p.x) && Number.isFinite(p.y)
        ?position(i,p.room,p.x,p.y):null
    })
  }
  function sprite(i) {
    return `<i class="houseSprite" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100/3}%" aria-hidden="true"></i>`
  }
  function scene(log,badge,room,interactive) {
    const [wall,rug,plant]=furniture.map(([,choices],i)=>choices.findIndex((_,j)=>j===log.placed[i] && log.furniture.includes(i+'-'+j)))
    const piece=interactive?'button':'div'
    return `<div class="myRoom view${room}">
      ${room===0?`<div class="wallTint tint${wall}"></div><div class="wovenRug rug${rug}"></div>
        <span class="wallSticker">${badge||'🌷'}</span><span class="potPlant">${['🌿','🌻','🌵'][plant]||'🌿'}</span>`:''}
      ${room===1?weather(log):''}
      ${room===2?`<div class="roomPet">${Outings.companion(log)}</div>`:''}
      ${room===3?`<div class="honors"><b>我的荣誉墙</b><small>故事 ${log.level} / 3 章</small>
        <strong>${'★'.repeat(log.level)}${'☆'.repeat(3-log.level)}</strong></div>`:''}
      ${log.layout.map((p,i)=>p?.room===room?`<${piece} class="roomPiece" data-piece="${i}" aria-label="${items[i][0]}" style="left:${p.x}%;top:${p.y}%;width:${items[i][2]}%;z-index:${Math.round(p.y*10)}">${sprite(i)}</${piece}>`:'').join('')}
    </div>`
  }
  function preview(log,badge) {
    setup(log)
    return scene(log,badge,0,false)
  }
  function open({log,root,header,bind,leave,save,badge}) {
    leave()
    setup(log)
    let room=0, category=0
    function catalog() {
      if(category===4) return `<div class="roomTools">
        ${furniture.map(([name,choices,prices],i)=>`<div><b>${name}</b>${choices.map((title,j)=>{
          const price=log.furniture.includes(i+'-'+j)?0:prices[j]
          const selected=(log.placed[i]||0)===j
          return `<button data-place="${i}-${j}" aria-pressed="${selected}" ${price>log.coins?'disabled':''}>${title}<small>${price?price+' 币':selected?'使用中':'已拥有'}</small></button>`
        }).join('')}</div>`).join('')}
        <b>阳台与校园的季节</b>
        <div class="seasonPicker">${['自动','春','夏','秋','冬'].map((s,i)=>`<button data-season="${i-1}" aria-pressed="${i===0?!seasons[log.season]:log.season===i-1}">${s}</button>`).join('')}</div>
      </div>`
      return `<div class="shopGrid">${items.map(([name,price],i)=>{
        if(Math.floor(i/4)!==category) return ''
        const cost=owned(log,i)?0:price, p=log.layout[i]
        const label=cost?cost>log.coins?'差 '+(cost-log.coins)+' 币':cost+' 币购买':
          !p?'摆放':p.room===room?'收起':'从'+rooms[p.room]+'搬来'
        return `<button data-buy="${i}" ${cost>log.coins?'disabled':''}>${sprite(i)}<strong>${name}</strong><small>${label}</small></button>`
      }).join('')}</div>`
    }
    function render(message='拖动家具摆放，松手自动保存') {
      root.innerHTML=header('','cottage')+`<div class="lifeHub cottage">
        <div class="roomPage">
          <div class="roomTabs">${rooms.map((name,i)=>`<button data-room="${i}" aria-pressed="${room===i}">${name}</button>`).join('')}</div>
          ${scene(log,badge(),room,true)}
          <div class="roomNote" role="status">${message}</div>
        </div>
        <div class="houseShop">
          <div class="shopHead"><strong>家具铺</strong><b>🪙 ${log.coins} 校园币</b></div>
          <div class="shopTabs">${[...categories,'装饰'].map((s,i)=>`<button data-shelf="${i}" aria-pressed="${category===i}">${s}</button>`).join('')}</div>
          ${catalog()}
        </div>
      </div>`
      bind()
      const actions=(attr,fn)=>root.querySelectorAll('[data-'+attr+']').forEach(b=>b.onclick=()=>fn(b.dataset[attr]))
      actions('room',id=>{room=category=+id;render()})
      actions('shelf',id=>{category=+id;render()})
      actions('season',id=>{log.season=+id;room=1;save();render('阳台和校园 · '+seasons[season(log)][0])})
      actions('place',id=>{
        const [i,j]=id.split('-').map(Number)
        const cost=log.furniture.includes(id)?0:furniture[i][2][j]
        if(cost>log.coins) return
        if(cost) { log.coins-=cost;log.furniture.push(id) }
        log.placed[i]=j
        room=0
        save()
        render('卧室换上了'+furniture[i][1][j]+(cost?' · −'+cost+' 币':''))
      })
      actions('buy',id=>{
        const i=+id,[name,price]=items[i]
        const cost=owned(log,i)?0:price
        if(cost>log.coins) return
        if(cost) { log.coins-=cost;log.furniture.push(key(i)) }
        const hide=log.layout[i]?.room===room
        log.layout[i]=hide?null:vacancy(i)
        save()
        render(hide?name+'已收起，可随时摆回':(cost?'−'+cost+' 币 · ':'')+name+'已放入'+rooms[room]+'，拖动调整位置')
      })
      root.querySelectorAll('[data-piece]').forEach(enableDrag)
    }
    function vacancy(i) {
      const slots=[[50,75],[18,76],[81,72],[36,66],[65,70],[50,48]]
      const score=([x,y])=>Math.min(...log.layout.map((p,j)=>p?.room===room?
        Math.hypot(x-p.x,(y-p.y)/1.5)-items[j][2]/2:Infinity))
      return position(i,room,...slots.sort((a,b)=>score(b)-score(a))[0])
    }
    function enableDrag(el) {
      const i=+el.dataset.piece
      let start
      function move(x,y) {
        const p=log.layout[i]=position(i,room,x,y)
        el.style.left=p.x+'%'
        el.style.top=p.y+'%'
        el.style.zIndex=Math.round(p.y*10)
      }
      el.onpointerdown=e=>{
        if(!e.isPrimary || e.button!==0) return
        const rect=el.parentElement.getBoundingClientRect()
        start={...log.layout[i],dx:e.clientX,dy:e.clientY,rect,id:e.pointerId}
        el.setPointerCapture(e.pointerId)
        el.classList.add('moving')
      }
      el.onpointermove=e=>{
        if(start?.id!==e.pointerId) return
        move(start.x+100*(e.clientX-start.dx)/start.rect.width,start.y+100*(e.clientY-start.dy)/start.rect.height)
      }
      el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
        if(start?.id!==e.pointerId) return
        if(e.type!=='pointerup') move(start.x,start.y)
        start=null
        el.classList.remove('moving')
        save()
      }
      el.onkeydown=e=>{
        const step={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
        if(!step) return
        e.preventDefault()
        const {x,y}=log.layout[i]
        move(x+step[0],y+step[1])
        save()
      }
    }
    render()
  }
  return {open,preview,weather,words:seasons.flatMap(s=>s[2]),current:log=>seasons[season(log)]}
})()
