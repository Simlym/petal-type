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

  const rooms=['卧室','阳台','宠物角','荣誉墙','客厅','书房','庭院','音乐房']
  const categories=['起居','花木','宠物','摆件','装饰','客厅','学习','庭院','乐器']
  // Name, price, width as a percentage of the scene, starter position.
  const themeNames=['蘑菇椅','树桩桌','橡果灯','绿叶书柜','月牙椅','星空桌','星星灯','云朵书柜','珊瑚沙发','贝壳桌','小鱼缸','鲸鱼书柜','樱花长椅','樱花茶桌','樱花盆景','樱花屏风']
  const items=[
    ['橡木书桌',0,25,[0,80,61]],['藤蔓书架',120,27],['贝壳沙发',150,23],['暖光床头柜',0,17,[0,42,60]],
    ['郁金香',0,18,[1,22,73]],['雏菊水壶',35,12],['藤编秋千',200,32],['柠檬树',95,23],
    ['软绵小窝',0,23,[2,29,77]],['小鱼食碗',35,13],['猫爬架',160,28],['玩具篮',70,18],
    ['红宝石杯',180,18],['星光勋章',100,14],['地球仪',80,12],['闹钟',80,9],
    ['薄荷沙发',150,30],['花茶几',65,20],['花边落地灯',45,18],['红色收音机',35,12],
    ['绿灯书桌',110,25],['小黑板',70,20],['故事书',10,10],['星空望远镜',95,21],
    ['蔷薇长椅',90,27],['向日葵盆栽',15,14],['苹果树',120,27],['小鸟喷泉',85,20],
    ['三角钢琴',180,29],['大提琴',80,19],['乐谱架',35,14],['小鼓',20,13],
    ...Nursery.plants.map(([,title])=>[title+'花盆',null,15]),
    ...themeNames.map((name,i)=>[name,null,[24,22,16,24][i%4]]),
    ['星格橡木床',null,32]
  ]
  const key=i=>i===14?'3-1':i===15?'3-2':'item-'+i
  const owned=(log,i)=>!items[i][1] || log.furniture.includes(key(i))
  // Permanent catalogue keys, independent of artwork order and display names.
  const themeStart=32+Nursery.plants.length
  const types=['desk','shelf','sofa','lamp','tulip','can','swing','lemon',
    'nest','bowl','tower','basket','cup','medal','globe','clock',
    'couch','tea','floorLamp','radio','study','board','books','scope',
    'bench','sunflower','apple','fountain','piano','cello','score','drum',
    ...Nursery.plants.map(([id])=>'bloom-'+id),...themeNames.map((_,i)=>'theme-'+i),'oakBed']
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v))
  function position(piece,room,x,y) {
    const r=items[types.indexOf(piece.type)][2]*piece.size/200
    return {room,x:clamp(x,r,100-r),y:clamp(y,r*1.5,100-r*1.5)}
  }
  // Styles belong to the three starter pieces. Changing a style never adds a duplicate.
  const starter=['oakBed','lamp','desk']
  function recommended(plan,upright=false) {
    // The carriage has a lower wall/floor seam than the other bedrooms.
    const offset=plan.id==='express'?7:['beacon','dino','voyage','rainbow','paleo','petClinic','rescue','starLab','patisserie','atelier'].includes(plan.id)?4:0
    return [upright?[16,64+offset]:[18,65+offset],[upright?34:41,63+offset],[83,62+offset]]
  }
  function styleStarter(pieces,plan) {
    const layout=recommended(plan)
    starter.forEach((type,index)=>{
      const p=pieces.find(item=>item.type===type)
      if(!p) return
      p.skin=plan.id
      p.point=position(p,0,...layout[index])
    })
  }
  function setup(log) {
    if(!Array.isArray(log.furniture)) log.furniture=[]
    if(!Array.isArray(log.placed)) log.placed=[]
    const fresh=!Array.isArray(log.pieces)
    if(fresh) {
      // Original saves used placed[3], then a single layout slot per sprite.
      log.pieces=[]
      const plan=Community.house(log)
      items.forEach((item,i)=>{
        if(item[1]===null || !owned(log,i)) return
        let point=null
        if(Array.isArray(log.layout)) point=log.layout[i]
        else if(i>=14 && i===log.placed[3]+13) point={room:0,x:85,y:52}
        else if(item[3]) {
          const [room,x,y]=item[3]
          point={room,x:plan?.[types[i]] ?? x,y}
        }
        log.pieces.push({id:i,type:types[i],point,size:100})
      })
    }
    if(Community.house(log)?.modular && !log.pieces.some(p=>p?.type==='oakBed')) {
      // Keep custom layouts clear when converting an already furnished home.
      const id=log.pieces.reduce((n,p)=>Number.isSafeInteger(p?.id)?Math.max(n,p.id+1):n,16)
      const plan=Community.house(log)
      const bed={id,type:'oakBed',size:100,point:null,skin:log.plan}
      log.pieces.push(bed)
      // Classic rooms used to have a painted bed. Replace it once, without
      // re-placing a bed the player has explicitly put in storage.
      if(plan.cell!==undefined && !fresh) {
        const layout=recommended(plan)
        bed.point=position(bed,0,...layout[0])
        for(const p of log.pieces) {
          const i=starter.indexOf(p.type)
          if(i<1 || p.id!==types.indexOf(p.type) || p.skin || p.point?.room!==0 || p.size!==100 || p.flip) continue
          if(p.point.y!==items[types.indexOf(p.type)][3][2]) continue
          p.skin=plan.id
          p.point=position(p,0,...layout[i])
        }
      }
    }
    if(fresh && Community.house(log)?.modular) styleStarter(log.pieces,Community.house(log))
    const ids=new Set()
    log.pieces=log.pieces.filter(p=>{
      if(!types.includes(p?.type) || !Number.isSafeInteger(p.id) || p.id<0 || ids.has(p.id)) return false
      ids.add(p.id)
      p.size=Number.isInteger(p.size)?clamp(p.size,70,130):100
      const a=p.point
      p.point=Number.isInteger(a?.room) && rooms[a.room] && Number.isFinite(a.x) && Number.isFinite(a.y)
        ?position(p,a.room,a.x,a.y):null
      return true
    })
  }
  function style(piece) {
    const {x,y}=piece.point
    const width=items[types.indexOf(piece.type)][2]*piece.size/100
    return 'left:'+x+'%;top:'+y+'%;width:'+width+'%;z-index:'+Math.round(y*10)+';scale:'+(piece.flip?-1:1)+' 1'
  }
  function addBloom(home,index) {
    setup(home)
    const id=home.pieces.reduce((next,p)=>Math.max(next,p.id+1),16)
    const p={id,type:'bloom-'+Nursery.plants[index][0],size:100}
    const slots=[[15,76],[74,65],[28,58],[52,55],[85,81],[35,81],[59,77],[12,54]]
    const yard=home.pieces.filter(q=>q.point?.room===6)
    const distance=([x,y])=>Math.min(...yard.map(q=>Math.hypot(q.point.x-x,(q.point.y-y)/1.5)))
    p.point=position(p,6,...slots.sort((a,b)=>distance(b)-distance(a))[0])
    home.pieces.push(p)
  }
  function sprite(i,skin,upright=false) {
    const col=starter.indexOf(types[i])
    const plan=skin && Community.modularPlans.find(p=>p.id===skin)
    if(col>=0 && plan && plan.cell!==undefined) {
      const file=[upright?'classic-front':'beds-classic','classic-lamps','classic-desks'][col]
      const x=plan.cell%3*512, y=plan.cell<3?0:512
      return `<i class="houseSprite suite"><svg aria-hidden="true" style="width:100%;height:100%" viewBox="${x} ${y} 512 512"><image width="1536" height="1024" href="art/${file}.png"/></svg></i>`
    }
    const row=plan?.row
    if(row>=0 && col>=0) {
      if(col===0 && upright) {
        const n=row%6, next=row>=6
        const file=['beds-front','beds-discovery','beds-wonder','beds-career'][Math.floor(row/6)]
        const split=[501,508,497,501][Math.floor(row/6)]
        const x=next?n%3*512:[31,512,993][n%3], y=n<3?0:split
        return `<i class="houseSprite suite"><svg aria-hidden="true" style="width:100%;height:100%" viewBox="${x} ${y} 512 ${n<3?split:1024-split}"><image width="1536" height="1024" href="art/${file}.png"/></svg></i>`
      }
      // Atlas columns have different widths to fit the bed and narrow lamp.
      const [file,left,right]=[
        ['north',610,960],['autumn',610,960],['sky',610,960],
        ['orbit',660,910],['oasis',647,902],['rail',651,902],
        ['coast',637,900],['spell',618,900],['sail',644,904],
        ['field',620,898],['watch',644,914],['atelier',632,869]
      ][Math.floor(row/2)]
      const [x,w]=[[0,left],[left,right-left],[right,1536-right]][col]
      const ratio=col===1?(100*w/512)+'%':'100%'
      const height=col===1?'100%':(51200/w)+'%'
      return `<i class="houseSprite suite"><svg aria-hidden="true" style="width:${ratio};height:${height}" viewBox="${x} ${row%2*512} ${w} 512" preserveAspectRatio="none"><image width="1536" height="1024" href="art/set-${file}.png"/></svg></i>`
    }
    if(types[i]==='oakBed') return '<i class="houseSprite oakBed"></i>'
    if(i>=themeStart) return `<i class="houseSprite themed" style="background-position:${(i-themeStart)%4*100/3}% ${Math.floor((i-themeStart)/4)*100/3}%"></i>`
    if(i>=32) return Nursery.flower(i-32)
    const cell=i%16
    return `<i class="houseSprite ${i>=16?'moreArt':''}" style="background-position:${i%4*100/3}% ${Math.floor(cell/4)*100/3}%" aria-hidden="true"></i>`
  }
  function scene(log,badge,room,interactive,trial,selected,occupants='',plan=null) {
    const [wall,rug,plant]=furniture.map(([,choices],i)=>choices.findIndex((_,j)=>j===log.placed[i] && log.furniture.includes(i+'-'+j)))
    const pieces=trial?[...log.pieces,trial]:log.pieces
    return `<div class="myRoom view${room}${room===0 && plan?" houseArt "+plan.id:""}">
      ${room===0?`<div class="wallTint tint${wall}"></div><div class="wovenRug rug${rug}"></div>
        <span class="wallSticker">${badge||'🌷'}</span><span class="potPlant">${['🌿','🌻','🌵'][plant]||'🌿'}</span>`:''}
      ${room===1 || room===6?weather(log):''}
      ${occupants}
      ${room===2 && interactive?`<div class="roomPet">${Outings.companion(log)}</div>`:''}
      ${room===3?`<div class="honors"><b>我的荣誉墙</b><small>故事 ${log.level} / 3 章</small>
        <strong>${'★'.repeat(log.level)}${'☆'.repeat(3-log.level)}</strong></div>`:''}
      ${pieces.map(p=>{
        if(p.point?.room!==room || (p.type==='oakBed' && !plan?.modular)) return ''
        const i=types.indexOf(p.type), tag=(occupants || (interactive && (!trial || trial===p)))?'button':'div'
        return `<${tag} class="roomPiece ${selected===p.id?'selected':''}" data-piece="${p.id}" data-type="${p.type}" aria-label="${items[i][0]}" style="${style(p)}">${sprite(i,p.skin,p.upright)}</${tag}>`
      }).join('')}
    </div>`
  }
  function preview(log,badge) {
    setup(log)
    return scene(log,badge,0,false,null,null,'',Community.house(log))
  }
  // The centre shares the profile wallet, but public fixtures never enter a private inventory.
  function centre({log,save,day,esc,badge,students},tab=0,room=0,done=()=>{}) {
    const hall=document.createElement('dialog')
    hall.className='nursery classCentre'
    hall.setAttribute('aria-label','班级中心')
    document.body.append(hall)
    let project=0,theme=0,page=-1,changed=false
    const projects=[
      ['班级图书馆',5,[22,1,20,23]],
      ['校园音乐厅',7,[31,30,29,28]],
      ['花园茶会',6,[25,24,17,26]]
    ]
    const count=v=>Number.isSafeInteger(v)&&v>0?v:0
    const records=()=>Array.isArray(log.memories)?log.memories.filter(a=>a&&Number.isInteger(a.room)&&rooms[a.room]&&typeof a.date==='string'&&Array.isArray(a.pieces)):[]
    const layout=(indices,r)=>indices.map((i,j)=>{
      const p={id:j,type:types[i],size:100}
      p.point=position(p,r,...[[68,77],[16,65],[88,56],[41,74]][j])
      return p
    })
    const display=(indices,r)=>scene({...log,pieces:layout(indices,r)},badge(),r,false)
    function commit(patch,msg) {
      const before=Object.fromEntries(Object.keys(patch).map(k=>[k,log[k]]))
      Object.assign(log,patch)
      if(!save()) {
        Object.assign(log,before)
        return draw('保存失败，未修改余额和记录')
      }
      audio.cue('treasure')
      changed=true
      draw(msg)
    }
    function draw(message='') {
      const [name,r,ids]=projects[project]
      const stage=Math.min(4,count(log.publicRooms?.[project]))
      const cost=[10,20,30,40][stage]
      const set=Array.from({length:4},(_,j)=>themeStart+theme*4+j)
      const missing=set.filter(i=>!log.pieces.some(p=>p.type===types[i]))
      const price=missing.length*20
      const album=records()
      const entry=album[page]
      const today=day()
      const totals=Learning.totals()
      const record=entry || {date:today,plan:log.plan,room,correct:totals.correct,awards:Object.keys(state.awards).length,
        hearts:students.reduce((n,p)=>n+Community.points(p),0),level:log.level,season:season(log),
        pieces:log.pieces.filter(p=>p.point?.room===room),placed:log.placed,furniture:log.furniture,sticker:badge()}
      const view={...record,level:Math.min(3,count(record.level))}
      setup(view)
      const saved=album.some(a=>a.date===today&&a.room===room)
      const choose=(key,names,active)=>`<div class="centreChoices">${names.map((s,i)=>`<button data-${key}="${i}" aria-pressed="${i===active}">${s}</button>`).join('')}</div>`
      const action=(id,label,disabled)=>`<button id="${id}" ${disabled?'disabled':''}>${label}</button>`
      const preview=tab===0?display(ids.slice(0,stage),r):tab===1?display(set,4):
        scene(view,typeof record.sticker==='string'?esc(record.sticker):'',record.room,false,null,null,'',Community.house(view))
      hall.innerHTML=`<div class="nurseryHead"><strong>班级中心</strong><span>🪙 ${log.coins} 校园币</span><button id="closeCentre">完成</button></div>
        ${choose('centre',['公共建设','主题套装','成长纪念册'],tab)}
        <div class="centreBody">${preview}<div class="centreSide">
        ${tab===0?`${choose('project',projects.map(p=>p[0]),project)}
          <b>${name} · ${stage} / 4</b>
          ${stage===4?'<strong class="hallComplete">已建成</strong>':
            `<small>下一件 · ${items[ids[stage]][0]}</small>${action('buildHall','建设 · '+cost+' 币',cost>log.coins)}`}`:
          tab===1?`${choose('theme',['森林童话','星空之夜','海洋之梦','樱花茶会'],theme)}
          <b>已收藏 ${4-missing.length} / 4</b>
          ${action('buySet',price?'补齐套装 · '+price+' 币':'已集齐',!price||log.coins<price)}`:
          `<select id="memoryPage" aria-label="翻阅纪念册"><option value="-1">今天的新一页</option>${album.map((a,i)=>`<option value="${i}" ${i===page?'selected':''}>${esc(a.date)} · ${rooms[a.room]}</option>`).join('')}</select>
          ${entry?'':`<select id="memoryRoom" aria-label="选择记录房间">${rooms.map((s,i)=>`<option value="${i}" ${room===i?'selected':''}>${s}</option>`).join('')}</select>`}
          <b>${esc(record.date)} · ${rooms[record.room]}</b>
          <div>累计按对 ${count(record.correct)} 次<br>通关 ${count(record.awards)} 项<br>友情 ♥ ${count(record.hearts)}</div>
          ${entry?'':action('saveMemory',saved?'今天已记录':'保存这一页',saved)}`}
        </div></div>
        <div role="status">${message||['每次建设添置一件公共家具，集齐四件即可建成。','每件 20 币，购买后在自己小屋的「我的仓库」中摆放。','每天每间房可记录一次，保留最近 30 页。'][tab]}</div>`
      const get=id=>hall.querySelector('#'+id)
      const on=(key,fn)=>hall.querySelectorAll('[data-'+key+']').forEach(el=>el.onclick=()=>{fn(+el.dataset[key]);draw()})
      on('centre',i=>tab=i)
      on('project',i=>project=i)
      on('theme',i=>theme=i)
      get('closeCentre').onclick=()=>hall.close()
      if(get('buildHall')) get('buildHall').onclick=()=>{
        if(log.coins<cost) return
        commit({coins:log.coins-cost,publicRooms:{...log.publicRooms,[project]:stage+1}},name+'添置了'+items[ids[stage]][0])
      }
      if(get('buySet')) get('buySet').onclick=()=>{
        if(!price||log.coins<price) return
        const start=log.pieces.reduce((n,p)=>Math.max(n,p.id+1),16)
        commit({coins:log.coins-price,pieces:log.pieces.concat(missing.map((i,j)=>({type:types[i],id:start+j,size:100,point:null})))},'已放入我的仓库，快去装修吧！')
      }
      if(get('memoryPage')) get('memoryPage').onchange=e=>{page=+e.target.value;draw()}
      if(get('memoryRoom')) get('memoryRoom').onchange=e=>{room=+e.target.value;draw()}
      if(get('saveMemory')) get('saveMemory').onclick=()=>{
        if(!saved) commit({memories:[structuredClone(record),...album].slice(0,30)},'已保存，可从翻阅菜单查看。')
      }
    }
    hall.onclose=()=>{hall.remove();done(changed)}
    draw()
    hall.showModal()
  }
  function neighborhood(options,view) {
    const {log,students,esc,save}=options
    // A visit replaces the entire map. Keep only the street position for the indoor shortcut.
    const visit=p=>open(options,p,{scrollTop:view.scrollTop,fromDistrict:!!view.host || view.fromDistrict})
    function changeHouse(person,plan,match) {
      const previous=person.home
      person.home={...structuredClone(previous),plan:plan.id}
      setup(person.home)
      if(match) styleStarter(person.home.pieces,plan)
      if(save()) return true
      person.home=previous
      return false
    }
    function refresh() {
      view.updateBalance?.()
      neighborhood(options,view)
    }
    function centreFromStreet() {
      if(view.host) setup(log)
      centre(options,0,0,changed=>{if(view.host && changed) refresh()})
    }
    function publicGarden() {
      if(view.host) setup(log)
      Nursery.open({log,students,esc,save,tab:3,done:refresh})
    }
    Community.street({...options,visit,preview,changeHouse,centre:centreFromStreet,publicGarden},view)
  }
  function open(options,owner=null,street={scrollTop:0},room=0) {
    const {log,root,header,bind,leave,save,badge,students,esc,day}=options
    leave()
    const showStreet=()=>neighborhood(options,street)
    if(owner && (!students.includes(owner) || owner.resident || !Community.house(owner.home))) return showStreet()
    let home=owner?owner.home:log
    setup(home)
    if(owner && !Community.wishes.some(([key])=>key===home.wish)) {
      home.wish=Community.wishes[students.indexOf(owner)%Community.wishes.length][0]
    }
    let category=room>=4?room+1:room, editing=false, warehouse=false, selected=null, trial=null
    // The first four rooms share the initial background. Warm up the other four.
    new Image().src='art/cottage-annex.png'
    const history=[]
    const find=id=>trial?.id===id?trial:home.pieces.find(p=>p.id===id)
    const name=p=>{
      const plan=Community.modularPlans.find(item=>item.id===p.skin)
      return plan && starter.includes(p.type)?plan.name+['床','灯柜','书桌'][starter.indexOf(p.type)]:items[types.indexOf(p.type)][0]
    }
    const snapshot=()=>structuredClone(home.pieces)
    function commit(before,message,undo=false) {
      if(!save()) {
        home.pieces=before
        selected=null
        return render('保存失败，已恢复原来的布置')
      }
      if(undo) history.pop()
      else {
        history.push(before)
        if(history.length>20) history.shift()
      }
      render(message)
    }
    function recommend(preset) {
      const plan=Community.house(home)
      const draft=snapshot()
      const pieces=starter.map(type=>draft.find(p=>p.type===type))
      const panel=document.createElement('dialog')
      panel.className='houseLetter suitePicker'
      panel.innerHTML=`<strong>${plan.name} · 推荐搭配</strong><div class="suitePreview"></div>
        <div class="suiteChoices">${['床','灯柜','书桌'].map((label,i)=>`
          <label>${label}<select data-style="${i}"><option value="">基础款</option>
          ${Community.modularPlans.map(p=>`<option value="${p.id}">${p.name}${p===plan?' ★':''}</option>`).join('')}</select></label>`).join('')}</div>
        <div class="suiteLayout"><label><input id="upright" type="checkbox"> 床头靠墙竖摆</label>
          <label><input id="placeSuite" type="checkbox"> 搬回推荐位置</label></div>
        <div class="giftRow"><button id="matchSuite">整套推荐</button><button id="cancelSuite">取消</button><button id="applySuite">确认搭配</button></div>`
      root.append(panel)
      const place=panel.querySelector('#placeSuite')
      const upright=panel.querySelector('#upright')
      upright.checked=!!pieces[0]?.upright
      upright.onchange=()=>preview()
      const selects=[...panel.querySelectorAll('select')]
      const preview=()=>{
        upright.disabled=!selects[0].value
        if(upright.disabled) upright.checked=false
        const layout=recommended(plan,upright.checked)
        pieces.forEach((p,i)=>{
          if(!p) return
          p.skin=selects[i].value
          if(i===0) p.upright=upright.checked
          p.point=place.checked?position(p,0,...layout[i]):home.pieces.find(q=>q.id===p.id).point
        })
        panel.querySelector('.suitePreview').innerHTML=scene({...home,pieces:draft},'',0,false,null,null,'',plan)
      }
      selects.forEach((el,i)=>{
        el.disabled=!pieces[i]
        el.value=preset || pieces[i]?.skin || ''
        el.onchange=preview
      })
      place.checked=!!preset && pieces.some(p=>p && p.point?.room!==0)
      place.onchange=preview
      panel.querySelector('#matchSuite').onclick=()=>{
        selects.forEach(el=>el.value=plan.id)
        preview()
      }
      panel.querySelector('#cancelSuite').onclick=()=>panel.close()
      panel.querySelector('#applySuite').onclick=()=>{
        panel.close()
        const before=snapshot()
        home.pieces=draft
        selected=null
        commit(before,'搭配已保存 · 可撤销')
      }
      panel.onclose=()=>panel.remove()
      preview()
      panel.showModal()
    }
    function catalog() {
      if(warehouse) return `<div class="inventory">${home.pieces.filter(p=>p.type!=='oakBed' || Community.house(home)?.modular).map(p=>{
        const here=p.point?.room===room
        return `<button data-move="${p.id}">${sprite(types.indexOf(p.type),p.skin,p.upright)}<strong>${name(p)}</strong>
          <small>${here?'收起':p.point?'从'+rooms[p.point.room]+'搬来':'摆放'}</small></button>`
      }).join('')}</div>`
      if(category===-1) {
        const current=Community.house(home)
        const styles=[current,...Community.modularPlans.filter(p=>p!==current)]
        return `<div class="suiteGallery"><b>${styles.length} 套 · 点选预览，可单件混搭</b>${styles.map(p=>
          `<button data-suite="${p.id}"><strong>${p.name}</strong><small>${p===current?'本屋配套':'试搭'}</small>
            ${starter.map(type=>sprite(types.indexOf(type),p.id)).join('')}</button>`).join('')}</div>`
      }
      if(category===4) return `<div class="roomTools">
        ${furniture.map(([name,choices,prices],i)=>`<div><b>${name}</b>${choices.map((title,j)=>{
          const price=home.furniture.includes(i+'-'+j)?0:prices[j]
          const selected=(home.placed[i]||0)===j
          return `<button data-place="${i}-${j}" aria-pressed="${selected}" ${price>log.coins?'disabled':''}>${title}<small>${price?price+' 币':selected?'使用中':'已拥有'}</small></button>`
        }).join('')}</div>`).join('')}
        ${owner?'<b>赠送装饰将使用我的校园币</b>':`<b>阳台与校园的季节</b>
        <div class="seasonPicker">${['自动','春','夏','秋','冬'].map((s,i)=>`<button data-season="${i-1}" aria-pressed="${i===0?!seasons[log.season]:log.season===i-1}">${s}</button>`).join('')}</div>`}
      </div>`
      return `<div class="shopGrid">${items.map(([title,price],i)=>{
        if(Math.floor(i/4)!==(category>4?category-1:category)) return ''
        const cost=price || 30
        return `<button data-buy="${i}" ${cost>log.coins?'disabled':''}>${sprite(i)}<strong>${title}</strong>
          <small>${cost>log.coins?'差 '+(cost-log.coins)+' 币':cost+' 币试摆'}</small></button>`
      }).join('')}</div>`
    }
    let visitor=null
    const player=students.find(p=>p.resident===true) || students[0]
    const door=Community.address(students,log,owner)
    const guest=()=>owner || player
    const outdoors=()=>room===1 || room===6
    const positions=new Map()
    function residentLeft() {
      const objects=home.pieces.filter(p=>p.point?.room===room)
      const space=x=>Math.min(...objects.map(p=>
        Math.hypot(x-p.point.x,(74-p.point.y)/1.5)-items[types.indexOf(p.type)][2]*p.size/200))
      const spots=[39,24,12,45]
      return (spots.find(x=>space(x)>10) ?? spots.sort((a,b)=>space(b)-space(a))[0])-9
    }
    function residents() {
      const p=guest()
      return `${p?`<button id="resident" style="left:${positions.get(room)?.left ?? residentLeft()}%;bottom:${positions.get(room)?.bottom ?? 8}%" data-motion="idle" title="拖动人物，或点地板移动" aria-label="和${esc(p.name)}打招呼，方向键移动">${Characters.draw(p,true)}</button>`:''}
        ${visitor?`<button id="houseGuest" data-motion="wave">${Characters.draw(visitor,true)}<small></small></button>`:''}
        <button id="homePet" aria-label="摸摸${Outings.companionInfo(log).name}">${Outings.companion(log)}</button>
        ${room===3 && !owner ? GardenStory.trophies() : ''}
        ${sceneControls()}`
    }
    function residentLabel() {
      const p=guest()
      const title=p?door+' 号 · '+esc(p.name)+(owner?'家':'（我）'):'我的小屋'
      return owner?`<strong class="homeName">${title}</strong>`:
        `<button class="homeName" id="chooseHome" title="选择我的住宅主题" aria-label="${title} · 换房">${Community.thumbnail(log)}<span>${title}</span></button>`
    }
    function chooseHome() {
      const panel=document.createElement('dialog')
      panel.className='houseLetter homeChooser'
      panel.setAttribute('aria-label','我的住宅主题')
      const themes=[{id:'',name:'最初的小屋'},...Community.plans]
      let current=Community.house(log) || themes[0], draft
      panel.innerHTML=`<button class="closeLetter" aria-label="关闭">×</button>
        <div class="homeFilter"><strong>选一套自己的小屋</strong>
          <select aria-label="筛选住宅" id="homeGroup">
            <option value="">全部住宅</option>
            ${Community.groups.map((name,i)=>`<option value="${i}">${name}</option>`).join('')}
          </select></div>
        <div class="housePair"></div><small class="jobNote" aria-live="polite"></small>
        <div class="houseOptions">${themes.map(t=>`<button data-home="${t.id}">${Community.thumbnail({plan:t.id})}${t.name}</button>`).join('')}</div>
        <label><input type="checkbox"> 同时换上推荐床、灯柜和书桌，并重排这三件</label>
        <button id="saveHome"></button>`
      root.append(panel)
      const pair=panel.querySelector('.housePair'), match=panel.querySelector('input')
      const apply=panel.querySelector('#saveHome')
      const buttons=panel.querySelectorAll('[data-home]')
      function paint() {
        match.disabled=!current.modular
        draft={...log,plan:current.id,pieces:snapshot()}
        setup(draft)
        if(current.modular && match.checked) styleStarter(draft.pieces,current)
        pair.innerHTML=Community.thumbnail(draft)+preview(draft,badge())
        panel.querySelector('.jobNote').textContent=current.work || ''
        apply.textContent='住进'+current.name
        for(const b of buttons) b.setAttribute('aria-pressed',String(b.dataset.home===current.id))
      }
      for(const b of buttons) b.onclick=()=>{
        current=themes.find(t=>t.id===b.dataset.home)
        paint()
      }
      const group=panel.querySelector('#homeGroup')
      group.onchange=()=>{
        const index=Number(group.value)
        panel.querySelector(".houseOptions").classList.toggle("sixHomes",index>0)
        buttons.forEach((b,i)=>{
          const section=i===0?0:Math.floor((i-1)/6)
          b.hidden=group.value!=='' && section!==index
        })
        if(group.value!=='' && buttons[themes.indexOf(current)].hidden) {
          current=themes[index*6+1]
          paint()
        }
        panel.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest'})
      }
      match.onchange=paint
      apply.onclick=()=>{
        panel.close()
        const old=log.plan, pieces=log.pieces
        log.plan=draft.plan
        log.pieces=draft.pieces
        if(!save()) {
          log.plan=old
          log.pieces=pieces
          return render('主题未保存，已恢复原来的布置')
        }
        history.length=0
        if(old!==log.plan) resetBedroom()
        room=category=0
        render(current.modular && draft.pieces.some(p=>p.type==='oakBed' && !p.point)?'新床在我的仓库里，可在装修时摆放':'已入住'+current.name)
      }
      panel.querySelector('.closeLetter').onclick=()=>panel.close()
      panel.onclose=()=>panel.remove()
      paint()
      panel.showModal()
      panel.querySelector('[aria-pressed=true]').scrollIntoView({block:'nearest'})
    }
    function sceneControls() {
      if(owner || !outdoors()) return ''
      return '<button class="sceneChip" id="plantHere">种植园</button>'
    }
    function controls() {
      const canInvite=!owner && students.length>1
      const community=`<button id="community">${canInvite?'':Community.thumbnail(log)}成长社区</button>`
      if(owner) return `<div class="visitTools"><button id="roomEdit">帮忙布置</button>${community}</div>
        <button id="returnHome">‹ 回到我家</button>`
      return `${canInvite?`<div class="visitTools" role="group" aria-label="好友">${community}<button id="invite">${visitor?'管理来客':'邀请同学'}</button></div>`:community}
        <button id="cottageMusic" aria-pressed="false">♫ 小屋音乐</button>`
    }
    function garden(tab=0) {
      Nursery.open({log,students,esc,save,tab,target:owner,done:()=>{
        if(owner && home!==owner.home) {
          home=owner.home
          room=6
          category=7
        }
        history.length=0
        render()
      }})
    }
    let bedroom
    function resetBedroom() {
      bedroom?.stop()
      bedroom=null
      positions.delete(0)
    }
    function living() {
      const get=id=>root.querySelector('#'+id)
      const note=text=>{
        const el=root.querySelector('.roomMessage')
        el.textContent=text
        for(const a of el.getAnimations()) a.currentTime=0
      }
      const p=guest(), pet=get('homePet'), pal=Outings.companionInfo(log)
      const page=root.querySelector('.roomPage')
      const toggles=page.querySelectorAll('[aria-controls]')
      function closeMenus(except) {
        for(const button of toggles) {
          const menu=get(button.getAttribute('aria-controls'))
          if(!menu || button===except || menu.contains(except)) continue
          menu.hidden=true
          button.setAttribute('aria-expanded','false')
        }
      }
      page.onclick=e=>closeMenus(e.target.closest('button,select'))
      page.onkeydown=e=>{
        if(e.key!=='Escape') return
        page.querySelector('[aria-expanded=true]')?.focus()
        closeMenus()
      }
      for(const button of toggles) button.onclick=e=>{
        // The global typing shortcut handler blurs focus after button clicks.
        e.stopPropagation()
        closeMenus(button)
        const menu=get(button.getAttribute('aria-controls'))
        menu.hidden=!menu.hidden
        button.setAttribute('aria-expanded',String(!menu.hidden))
        if(!menu.hidden) menu.querySelector('select,button').focus({preventScroll:true})
      }
      if(owner) get('returnHome').onclick=()=>open(options,null,street,room)
      if(get('plantHere')) get('plantHere').onclick=()=>garden()
      get('community').onclick=showStreet
      if(get('invite')) {
        get('invite').onclick=()=>Community.host({root,students,resident:p,visitor,esc,
          invite(next) {
            visitor=next
            render(next?'欢迎'+esc(next.name)+'！点来客一起做任务':'下次再一起玩吧！')
          }})
        if(visitor) {
          const guestButton=get('houseGuest')
          guestButton.querySelector('small').textContent=visitor.name+' · '+Community.taskName(log,room,day)
          guestButton.onclick=()=>{
            if(log.visits?.[room]===day()) return note('今天已完成，换个房间再试试吧！')
            Community.task({root,log,visitor,room,esc,day,save,render})
          }
        }
      }
      if(!owner) get('chooseHome').onclick=chooseHome
      if(owner) get('letter').onclick=()=>Community.letter({root,owner,day,esc,log,save,items,types,sprite,sendFlowers:()=>garden(2),
        changeTheme:plan=>{
          const old=home.plan, before=snapshot()
          home.plan=plan
          setup(home)
          if(!save()) {
            home.plan=old
            home.pieces=before
            return render('主题未保存，请重试')
          }
          history.length=0
          if(old!==home.plan) resetBedroom()
          room=category=0
          const stored=Community.house(home).modular && home.pieces.some(p=>p.type==='oakBed' && !p.point)
          render('换上了'+Community.house(home).name+(stored?' · 橡木床在同学仓库里':' · 家具位置保留'))
        },
        render:(msg,next)=>{
          if(next!==undefined) {room=next;category=next>=4?next+1:next}
          render(msg)
        },
        buy:i=>{
          editing=true
          category=Math.floor(i/4)+(i>=16?1:0)
          render()
          root.querySelector('[data-buy="'+i+'"]').click()
        }})
      if(p) {
        const person=get('resident'), floor=person.parentElement
        if(room===0) bedroom=Bedroom.enter({person,player:p,plan:Community.house(home),find,name,note,positions,
          width:p=>items[types.indexOf(p.type)][2]*p.size/100})
        let drag, moved=false
        function move(left,bottom,walking=false) {
          if(bedroom) return bedroom.move(left,bottom,walking)
          const point={left:clamp(left,1,81),bottom:clamp(bottom,1,30)}
          if(parseFloat(person.style.left)===point.left && parseFloat(person.style.bottom)===point.bottom) return
          positions.set(room,point)
          person.style.left=point.left+'%'
          person.style.bottom=point.bottom+'%'
          person.dataset.motion=walking && state.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches?'run':'idle'
        }
        person.ontransitionend=e=>{
          if(!bedroom && e.target===person && person.dataset.motion==='run') person.dataset.motion='idle'
        }
        floor.onclick=e=>{
          if(e.target.closest('button,select,.roomPopup') || !e.detail) return
          const box=floor.getBoundingClientRect()
          const y=(e.clientY-box.top)*100/box.height
          if(y>=65) move((e.clientX-box.left)*100/box.width-9,99-y,true)
        }
        person.onpointerdown=e=>{
          if(!e.isPrimary || e.button!==0) return
          moved=false
          if(bedroom && person.dataset.motion==='run') bedroom.stop()
          const box=floor.getBoundingClientRect(), rect=person.getBoundingClientRect()
          drag={id:e.pointerId,x:e.clientX,y:e.clientY,box,left:rect.left-box.left,bottom:box.bottom-rect.bottom}
          person.setPointerCapture(e.pointerId)
        }
        person.onpointermove=e=>{
          if(drag?.id!==e.pointerId) return
          const dx=e.clientX-drag.x, dy=e.clientY-drag.y
          if(!moved && Math.hypot(dx,dy)<5) return
          moved=true
          move((drag.left+dx)*100/drag.box.width,(drag.bottom-dy)*100/drag.box.height)
        }
        person.onlostpointercapture=()=>{drag=null}
        person.onkeydown=e=>{
          const delta={ArrowLeft:[-3,0],ArrowRight:[3,0],ArrowUp:[0,3],ArrowDown:[0,-3]}[e.key]
          if(!delta || drag || e.ctrlKey || e.metaKey || e.altKey) return
          e.preventDefault()
          bedroom?.stop()
          move(parseFloat(person.style.left)+delta[0],parseFloat(person.style.bottom)+delta[1])
        }
        person.onclick=e=>{
          if(moved && e.detail) return
          if(bedroom?.resting()) return bedroom.stop()
          if(person.dataset.motion==='run') bedroom?.stop()
          audio.cue('step')
          e.currentTarget.dataset.motion=e.currentTarget.dataset.motion==='wave'?'idle':'wave'
          note(p.name+(owner?'：欢迎来我家玩！':'：点地板，我就走过去！'))
        }
      }
      function callPet(piece) {
        const {type,point:{x,y}}=piece
        audio.cue(({nest:'nap',bowl:'nibble',basket:'catch',tea:'water',couch:'nap',bench:'nap'})[type] || 'landing')
        pet.classList.add('visiting')
        const beside=bedroom?.resting()?.piece===piece
        pet.style.left=clamp(x-7+(beside?(x>50?-10:10):0),0,86)+'%'
        pet.style.bottom=clamp(97-y,1,71)+'%'
        note(pal.name+petActions[type]+'，点它回来')
      }
      pet.onclick=()=>{
        const seat=bedroom?.resting()?.piece
        if(seat && Object.hasOwn(petActions,seat.type) && !pet.classList.contains('visiting')) return callPet(seat)
        audio.cue(pal.patSound)
        pet.classList.remove('visiting')
        pet.style.removeProperty('left')
        pet.style.removeProperty('bottom')
        note(pal.greeting+' '+pal.name+'想和你玩！')
        if(state.animate) pet.animate([{translate:'0 0'},{translate:'0 -22%'},{translate:'0 0'}],420)
      }
      const petActions={nest:'蜷进小窝打盹',bowl:'吃起了'+pal.food,tower:'爬上了猫爬架',basket:'找到喜欢的玩具',
        sofa:'跳上了沙发',swing:'坐上了秋千',couch:'在沙发上伸懒腰',tea:'来参加下午茶',bench:'坐在长椅上晒太阳'}
      for(const el of root.querySelectorAll('button[data-piece]')) {
        const piece=find(+el.dataset.piece), type=piece.type
        if(bedroom?.actions.has(el)) continue
        if(type==='oakBed' || (owner && (type.startsWith('theme-') || type.startsWith('bloom-')))) {
          el.title=(owner?owner.name+'的':'')+name(piece)
          el.setAttribute('aria-label',el.title)
          el.onclick=()=>note(el.title)
          continue
        }
        if(type.startsWith('theme-')) {
          el.title=name(piece)+' · 主题套装'
          el.onclick=()=>centre(options,1,room,changed=>{if(changed){history.length=0;render()}})
          continue
        }
        if(type.startsWith('bloom-')) {
          el.title=name(piece)+' · 鲜花图鉴'
          el.onclick=()=>garden(2)
          continue
        }
        const action=Object.hasOwn(petActions,type)?'呼唤'+pal.name:
          type==='lamp'||type==='floorLamp'?'切换灯光':['piano','cello','drum'].includes(type)?'演奏':''
        el.title=name(piece)+(action?' · '+action:'')
        el.setAttribute('aria-label',el.title)
        el.onclick=()=>{
          if(!action) return note(name(piece))
          if(Object.hasOwn(petActions,type)) return callPet(piece)
          if(type==='lamp' || type==='floorLamp') {
            audio.cue('switch')
            const dim=el.parentElement.classList.toggle('evening')
            return note(dim?'晚安，点灯回到白天':'早上好！')
          }
          audio.hit(types.indexOf(type))
          note(name(piece)+' ♪')
        }
      }
    }
    function toolbar() {
      const p=find(selected)
      if(!editing) return controls()
      return `<div class="pieceTools">
        ${p?`<b>${name(p)} ${p.size}%</b>
          <button data-edit="flip">翻转</button>
          <button data-edit="less" ${p.size<=70?'disabled':''}>缩小</button>
          <button data-edit="more" ${p.size>=130?'disabled':''}>放大</button>
          ${trial?`<button data-edit="pay">${owner?'送出':'购买'} · ${items[types.indexOf(p.type)][1]||30} 币</button>
            <button data-edit="cancel">取消</button>`:'<button data-edit="store">收起</button>'}`:'<b>拖动摆放 · 点家具编辑</b>'}
        ${trial?'':`<button data-edit="undo" ${history.length?'':'disabled'}>撤销</button>`}
      </div>`
    }
    function currentScene() {
      return scene(owner?{...log,pieces:home.pieces,furniture:home.furniture,placed:home.placed}:log,
        owner?'🌻':badge(),room,editing,trial,selected,editing?'':(owner && !room?Community.decorations(owner):'')+residents(),Community.house(home))
    }
    function switchRoom() {
      bedroom?.stop()
      bedroom=null
      const stage=root.querySelector('.myRoom')
      const template=document.createElement('template')
      template.innerHTML=currentScene()
      const next=template.content.firstElementChild
      // Keep the animated characters mounted across rooms.
      const keep='#resident,#homePet,#houseGuest'
      const previous=getComputedStyle(stage).background
      for(const child of [...stage.children]) if(!child.matches(keep)) child.remove()
      for(const child of [...next.children]) {
        if(!child.matches(keep)) stage.append(child)
        else if(child.id==='resident') {
          const resident=stage.querySelector('#resident')
          delete resident.dataset.facing
          resident.style.cssText=child.style.cssText
          resident.dataset.motion='idle'
        }
      }
      const pet=stage.querySelector('#homePet')
      pet.classList.remove('visiting')
      pet.style.removeProperty('left')
      pet.style.removeProperty('bottom')
      stage.className=next.className
      if(state.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
        const backdrop=document.createElement('div')
        backdrop.className='oldBackdrop'
        backdrop.style.background=previous
        stage.prepend(backdrop)
        backdrop.animate({opacity:[1,0]},240).onfinish=()=>backdrop.remove()
      }
      for(const tab of root.querySelectorAll('[data-room]')) tab.setAttribute('aria-pressed',String(+tab.dataset.room===room))
      root.querySelector('.roomMessage').textContent=''
      living()
    }
    function render(message='') {
      bedroom?.stop()
      bedroom=null
      const title=owner?esc(owner.name)+'的成长小屋':'我的成长小屋'
      root.innerHTML=header(Community.thumbnail(home)+' '+title)+`<div class="lifeHub cottage ${owner?'visitingHome':''} ${editing?'':'living'}">
        <div class="roomPage">
          <div class="roomTabs">${editing?'':residentLabel()}
            ${rooms.map((title,i)=>`<button data-room="${i}" aria-pressed="${room===i}" ${trial?'disabled':''}>${title}</button>`).join('')}
            ${owner && !editing?`<button id="letter" aria-label="查看${esc(owner.name)}的心愿，友情 ${Community.points(owner)}">查看心愿　♥ ${Community.points(owner)}</button>`:
              `<button id="roomEdit" ${trial?'disabled':''}>${editing?'完成':'装修'}</button>`}</div>
          ${currentScene()}
          <div class="roomNote">${toolbar()}</div>
          <span class="roomMessage" role="status">${message}</span>
        </div>
        ${editing?`<div class="houseShop" ${trial?'inert':''}>
          <div class="shopHead"><button id="warehouse">${warehouse?'回家具铺':owner?'同学仓库':'我的仓库'}</button>${room===0 && Community.house(home)?.modular?'<button id="suitePicker">推荐搭配</button>':owner?residentLabel():''}${owner?'':'<button id="themeShop">套装</button>'}<b>${owner?'我的币 ':''}🪙 ${log.coins}</b></div>
          ${warehouse?'':`<div class="shopTabs">${room===0 && Community.house(home)?.modular?`<button data-shelf="-1" aria-pressed="${category===-1}">配套</button>`:''}${categories.map((s,i)=>`<button data-shelf="${i}" aria-pressed="${category===i}">${s}</button>`).join('')}</div>`}
          ${catalog()}
        </div>`:''}
      </div>`
      bind()
      if(street.fromDistrict) {
        const back=root.querySelector('#campusHome')
        back.textContent='‹ 回社区'
        back.onclick=()=>options.returnDistrict(street.scrollTop ?? 0)
      }
      const actions=(attr,fn)=>root.querySelectorAll('[data-'+attr+']').forEach(b=>b.onclick=()=>fn(b.dataset[attr]))
      root.querySelector('#roomEdit').onclick=()=>{
        editing=!editing
        if(editing && room===0 && Community.house(home)?.modular) {category=-1;warehouse=false}
        selected=null
        render()
      }
      actions('room',id=>{
        if(!editing && room===+id) return
        room=+id;category=room>=4?room+1:room;selected=null
        if(editing && room===0 && Community.house(home)?.modular) category=-1
        if(editing) render()
        else switchRoom()
      })
      if(!editing) return living()
      const picker=root.querySelector('#suitePicker')
      if(picker) picker.onclick=()=>recommend()
      actions('suite',recommend)
      if(!owner) root.querySelector('#themeShop').onclick=()=>centre(options,1,room,changed=>{
        if(changed) {history.length=0;warehouse=true;render()}
      })
      root.querySelector('#warehouse').onclick=()=>{warehouse=!warehouse;render()}
      actions('shelf',id=>{category=+id;render()})
      actions('season',id=>{
        const old=log.season
        log.season=+id
        if(!save()) {log.season=old;return render('季节未保存')}
        audio.cue('leaves')
        room=1;selected=null;render('阳台和校园 · '+seasons[season(log)][0])
      })
      actions('place',id=>{
        const [i,j]=id.split('-').map(Number)
        const cost=home.furniture.includes(id)?0:furniture[i][2][j]
        if(cost>log.coins) return
        const old=home.placed.slice()
        if(cost) {log.coins-=cost;home.furniture.push(id)}
        home.placed[i]=j
        if(!save()) {
          if(cost) {log.coins+=cost;home.furniture.pop()}
          home.placed=old
          return render('装饰未保存，未扣币')
        }
        audio.cue(cost?'treasure':'turn')
        room=0;selected=null;render('卧室换上了'+furniture[i][1][j])
      })
      actions('buy',id=>{
        if(trial || (items[id][1]||30)>log.coins) return
        selected=home.pieces.reduce((next,p)=>Math.max(next,p.id+1),16) // IDs 0–15 are reserved for legacy saves.
        trial={id:selected,type:types[id],size:100}
        trial.point=vacancy(trial)
        render(owner?'送给'+esc(owner.name)+'，确认后扣自己的币':'拖动试摆，确认购买才扣币')
      })
      actions('move',id=>{
        const before=snapshot(), p=find(+id)
        p.point=p.point?.room===room?null:vacancy(p)
        selected=p.point?p.id:null
        commit(before,p.point?'已摆放':'已收起')
      })
      actions('edit',action=>{
        const p=find(selected), before=snapshot()
        if(action==='cancel') {trial=selected=null;return render()}
        if(action==='pay') {
          const cost=items[types.indexOf(p.type)][1]||30
          if(!trial || cost>log.coins) return
          const wish=owner && trial.type===home.wish && !home.pieces.some(p=>p.type===home.wish)
          const hearts=owner && Community.points(owner)
          if(wish) home.hearts=hearts+2
          log.coins-=cost
          home.pieces.push(trial)
          if(!save()) {
            log.coins+=cost
            home.pieces.pop()
            if(wish) home.hearts=hearts
            return render('保存失败，未扣币')
          }
          audio.cue('treasure')
          trial=null
          history.length=0
          return render((owner?'已送出':'已买下')+name(p)+' · −'+cost+' 币'+(wish?' · 友情 +2':''))
        }
        if(action==='undo') {
          home.pieces=history.at(-1)
          selected=null
          return commit(before,'已撤销',true)
        }
        if(action==='store') {p.point=null;selected=null}
        else if(action==='flip') p.flip=!p.flip
        else {
          p.size=clamp(p.size+(action==='more'?10:-10),70,130)
          p.point=position(p,room,p.point.x,p.point.y)
        }
        if(trial) render()
        else commit(before)
      })
      root.querySelectorAll('button[data-piece]').forEach(enableDrag)
    }
    function vacancy(piece) {
      const slots=[[16,74],[78,61],[50,52],[35,65],[68,77],[50,80]]
      const reserved=[[63,82]]
      if(guest()) reserved.push([residentLeft()+9,75])

      const score=([x,y])=>Math.min(...reserved.map(([a,b])=>Math.hypot(x-a,(y-b)/1.5)-8),
        ...home.pieces.map(({point:p,type,size})=>p?.room===room?
        Math.hypot(x-p.x,(y-p.y)/1.5)-items[types.indexOf(type)][2]*size/200:Infinity))
      return position(piece,room,...slots.sort((a,b)=>score(b)-score(a))[0])
    }
    function enableDrag(el) {
      const id=+el.dataset.piece, p=find(id)
      let start
      function move(x,y) {
        p.point=position(p,room,x,y)
        el.style.cssText=style(p)
      }
      function finish(before) {
        selected=id
        if(!trial && before) commit(before)
        else render()
        root.querySelector('[data-piece="'+id+'"]')?.focus({preventScroll:true})
      }
      el.onpointerdown=e=>{
        if(!e.isPrimary || e.button!==0) return
        start={...p.point,dx:e.clientX,dy:e.clientY,rect:el.parentElement.getBoundingClientRect(),id:e.pointerId,before:snapshot()}
        el.setPointerCapture(e.pointerId)
        el.classList.add('moving')
      }
      el.onpointermove=e=>{
        if(start?.id!==e.pointerId) return
        move(start.x+100*(e.clientX-start.dx)/start.rect.width,start.y+100*(e.clientY-start.dy)/start.rect.height)
      }
      el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
        if(start?.id!==e.pointerId) return
        const {x,y,before}=start
        start=null
        el.classList.remove('moving')
        if(e.type!=='pointerup') return move(x,y)
        finish(x===p.point.x && y===p.point.y?null:before)
      }
      el.onclick=e=>{if(!e.detail) finish()}
      el.onkeydown=e=>{
        const step={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
        if(!step || start) return
        e.preventDefault()
        const before=snapshot()
        move(p.point.x+step[0],p.point.y+step[1])
        finish(before)
      }
    }
    render(owner?'正在拜访'+esc(owner.name)+'的小屋':'')
  }
  return {open,neighborhood,addBloom,preview,weather,words:seasons.flatMap(s=>s[2]),current:log=>seasons[season(log)]}
})()
