'use strict'
// Classmates carry their own home in the roster, just like outfits and practice.
// A plot follows its house. Street order is independent of classroom seats.
const Community = (() => {
  const nameOf=data=>data.communityName || '成长社区'
  const wishes=[
    ['sunflower','xiang ri kui pen zai'],['books','gu shi shu'],['drum','xiao gu'],
    ['scope','xing kong wang yuan jing'],['bowl','xiao yu shi wan'],['can','chu ju shui hu']
  ]
  const points=p=>Number.isSafeInteger(p.home?.hearts) && p.home.hearts>=0?p.home.hearts:0
  const stages=['入住','彩旗','暖灯','金星']
  const thresholds=[2,5,10]
  const level=p=>thresholds.filter(n=>points(p)>=n).length
  const rank=p=>['新邻居','好伙伴','好朋友','知心好友'][level(p)]
  function progress(p) {
    const n=level(p)
    return '小屋 Lv.'+(n+1)+' · '+(n===thresholds.length?'金星小屋已满级':'再得 '+(thresholds[n]-points(p))+' 点友情解锁'+stages[n+1])
  }
  function decorations(p) {
    const n=level(p)
    if(!n) return ''
    const flags=Array.from({length:12},(_,i)=>{
      const x=25+i*50,y=4+32*x*(600-x)/360000
      return `<g transform="translate(${x} ${y})">
        <path d="M-13 0H13L0 23Z" fill="${['#ed7259','#ffcc5b','#63c8b8'][i%3]}" stroke="#fff1cc" stroke-width="2"/>
        ${n>=2?'<circle cx="25" cy="5" r="6" fill="#fffcba" stroke="#ffbc50" stroke-width="2"/>':''}</g>`
    }).join('')
    return `<svg class="homeTrim" aria-hidden="true" viewBox="0 0 600 58"><path d="M0 4Q300 20 600 4" fill="none" stroke="#855330" stroke-width="4"/>${flags}
      ${n>=3?'<path d="M300 3l8 16 18 2-13 13 3 18-16-9-16 9 3-18-13-13 18-2Z" fill="#ffcb46" stroke="#fff5cc" stroke-width="4"/>':''}</svg>`
  }
  const plans=[
    ...[['forest','森林树屋'],['moon','星月阁楼'],['sea','海湾小屋'],
      ['iris','紫藤花园'],['berry','草莓小屋'],['music','琴声小筑']]
      .map(([id,name],cell)=>({id,name,cell,desk:83,lamp:41,modular:true})),
    ...[['igloo','极光冰屋'],['mill','向日葵风车'],['gardenCourt','江南小院'],
      ['pumpkin','南瓜暖屋'],['balloon','云端气球'],['submarine','珊瑚潜艇'],
      ['rocket','星际火箭舱'],['bamboo','熊猫竹舍'],['cookie','糖霜饼屋'],
      ['oasis','绿洲宫殿'],['express','雪山列车'],['toadstool','萤火蘑菇屋'],
      ['beacon','海角灯塔'],['dino','恐龙谷'],['hive','蜂蜜小屋'],
      ['wizard','魔法书塔'],['rainbow','彩虹城堡'],['voyage','寻宝帆船'],
      ['paleo','化石研究所','古生物学家从化石里寻找远古生命的线索。'],
      ['petClinic','动物医院','兽医检查小动物的身体，帮助它们恢复健康。'],
      ['rescue','消防站','消防员练习救援，也教大家预防火灾。'],
      ['starLab','星空天文台','天文学家用望远镜观察星空，记录天体的变化。'],
      ['patisserie','甜品工坊','甜品师称量材料，试出松软可口的配方。'],
      ['atelier','画家工作室','画家观察光影，调出窗外田野的颜色。']]
      .map(([id,name,work],row)=>({id,name,work,row,desk:83,lamp:43,modular:true}))
  ]
  const modularPlans=plans
  const house=home=>plans.find(plan=>plan.id===home?.plan)
  function thumbnail(home) {
    return `<i aria-hidden="true" class="facade houseIcon ${house(home)?.id || 'own'}"></i>`
  }
  const planChoices=current=>plans.map(plan=>
    `<option value="${plan.id}" ${plan===current?'selected':''}>${plan.name}</option>`).join('')
  // Each atlas reserves six styles × 200 plots. Keep older IDs stable even
  // when a pending unlock was saved before the next atlas existed.
  const block=6*200
  const plotPlan=id=>id?plans[6*Math.floor((id-1)/block)+(id-1)%6]:null
  // A class can have 200 students, even if everyone chooses the same style.
  const validPlot=id=>Number.isInteger(id) && id>0 && id<=200*plans.length
  function ladder(students,log) {
    const friends=students.filter(p=>!p.resident)
    const waiting=friends.filter(p=>!house(p.home))
    const keys=Number.isSafeInteger(log.houseKeys) && log.houseKeys>0?log.houseKeys:0
    const pending=new Set(Array.isArray(log.openPlots)?log.openPlots.filter(validPlot):[])
    const total=friends.length, unlocked=Math.min(total,total-waiting.length+keys+pending.size)
    const goal=30+Math.round(60*unlocked/Math.max(1,total-1))
    return {waiting,keys,pending,total,unlocked,goal:unlocked<total?goal:null}
  }
  function neighborhood(students,log) {
    const progress=ladder(students,log)
    const {pending}=progress
    const occupants=new Map([[0,students.find(p=>p.resident)]])
    // Preserve existing plots first, then match older saves by bedroom style.
    const unmatched=[]
    for(const p of students) {
      if(p.resident || !house(p.home)) continue
      const id=p.home.plot
      if(validPlot(id) && !occupants.has(id) && !pending.has(id)) occupants.set(id,p)
      else unmatched.push(p)
    }
    for(const p of unmatched) {
      const index=plans.indexOf(house(p.home))
      let id=Math.floor(index/6)*block+index%6+1
      while(occupants.has(id) || pending.has(id)) id+=6
      occupants.set(id,p)
    }
    // Keep saved door numbers, including moves to the far end of the community.
    const saved=students.length && Array.isArray(log.streetOrder)?log.streetOrder:[]
    const order=new Set(saved.filter(id=>id===0 || validPlot(id)))
    const needed=new Set([...occupants.keys(),...pending])
    if(students.length && !order.size) {
      // Reconstruct door numbers for older saves without an explicit street order.
      const size=progress.total?Math.max(6,students.length):students.length
      for(let id=0;id<size;id++) {
        const atlas=Math.floor(id/6)%(plans.length/6)
        order.add(needed.has(id) || !atlas?id:atlas*block+id+1)
      }
      for(const id of needed) order.add(id)
      for(const id of [...order].reverse()) {
        if(order.size<=size) break
        if(!needed.has(id)) order.delete(id)
      }
    } else if(students.length) {
      for(const id of needed) order.add(id)
    }
    // Leave each style available for selection even when classmates share it.
    const available=new Set()
    for(const id of order) if(!occupants.has(id)) available.add(plotPlan(id))
    plans.forEach((plan,index)=>{
      if(available.has(plan)) return
      let id=Math.floor(index/6)*block+index%6+1
      while(order.has(id)) id+=6
      order.add(id)
    })
    return {...progress,occupants,order:[...order]}
  }
  function address(students,log,owner) {
    const {occupants,order}=neighborhood(students,log)
    return order.findIndex(id=>owner?occupants.get(id)===owner:id===0)+1
  }
  function saveStreet({log,save},board,order=board.order) {
    const previous=log.streetOrder
    log.streetOrder=order
    const oldPlots=[]
    for(const [id,p] of board.occupants) if(id) {
      oldPlots.push([p,p.home.plot])
      p.home.plot=id
    }
    if(save()) return true
    log.streetOrder=previous
    for(const [p,plot] of oldPlots) p.home.plot=plot
    return false
  }
  const practice=['花园 hua yuan','小屋 xiao wu','阳光 yang guang','朋友 peng you','星星 xing xing',
    '树叶 shu ye','窗户 chuang hu','书桌 shu zhuo','海浪 hai lang','月亮 yue liang','鲜花 xian hua','草地 cao di']
    .map(text=>text.split(' ')).map(([name,...parts])=>({name,py:parts.join(' ')}))
  function housing(options,view,id,board,won=false,medal=null) {
    const {root,students,esc,log,visit,shuffle}=options
    const {waiting,keys,pending,total,unlocked,goal}=board
    const plan=plotPlan(id)
    const pair=p=>thumbnail({plan:p.id})+options.preview({plan:p.id},'')
    const preview=`<div class="housePair" aria-label="${plan.name}卧室">${pair(plan)}</div>`
    const panel=document.createElement('dialog')
    panel.className='houseLetter visitPanel housing'
    panel.setAttribute('aria-label','好友小屋')
    root.append(panel)
    let timer
    const get=selector=>panel.querySelector(selector)
    function show(content) {
      clearInterval(timer)
      panel.onkeydown=null
      panel.innerHTML='<button class="closeLetter" aria-label="关闭">×</button>'+content
      get('.closeLetter').onclick=()=>panel.close()
    }
    panel.onclose=()=>{clearInterval(timer);panel.remove()}
    function assign() {
      show(`<strong>${won?'挑战成功！':'邀请好友入住'} <select id="movePlan" aria-label="住宅主题">${planChoices(plan)}</select></strong>${preview}
        <label>入住好友　<select id="moveIn">${waiting.map(p=>`<option value="${students.indexOf(p)}">${students.indexOf(p)+1} · ${esc(p.name)}</option>`).join('')}</select></label>
        <button id="confirmHome">确认入住并拜访</button><small role="status">也可以稍后回来分配小屋。</small>`)
      if(medal) get('[role=status]').textContent='新勋章 · '+medal.name+'　可稍后分配小屋'
      get('#movePlan').onchange=e=>{
        const chosen=house({plan:e.target.value})
        get('.housePair').innerHTML=pair(chosen)
        get('.housePair').setAttribute('aria-label',chosen.name+'卧室')
      }
      get('#confirmHome').onclick=()=>{
        const person=students[+get('#moveIn').value], old=person.home
        if(!waiting.includes(person) || house(old)) return
        person.home={...old,plan:get('#movePlan').value,plot:id}
        const previous=log.openPlots
        if(pending.has(id)) log.openPlots=[...pending].filter(plot=>plot!==id)
        else log.houseKeys-- // Unspent key from a previous version.
        if(!saveStreet(options,board)) {
          person.home=old
          log.openPlots=previous
          log.houseKeys=keys
          get('[role=status]').textContent='保存失败，小屋仍可分配，请重试。'
          return
        }
        Missions.campus(options.data)
        audio.cue('treasure')
        panel.close()
        visit(person)
      }
    }
    function ready(message='') {
      show(`<strong>${plan.name} · 第 ${unlocked+1} / ${total} 档</strong>${preview}
        <b>60 秒内按对 ${goal} 键，解锁这套小屋</b>
        <div>按提示输入拼音，按错不计数。达标即可入住。</div>
        <small>每位好友一档 · 起步 30 键/分 · 最高 90 键/分</small>
        <button id="startHouse">开始计时</button><small role="status">${message}</small>`)
      get('#startHouse').onclick=start
    }
    function start() {
      show(`<strong>第 ${unlocked+1} 档 · <span id="remaining"></span></strong>
        <progress max="${goal}" value="0"></progress><b id="correct"></b><div class="classPrompt"></div>`)
      let correct=0
      const deadline=performance.now()+60000
      function tick() {
        if(!panel.open || !panel.isConnected) {clearInterval(timer);return false}
        const seconds=Math.ceil((deadline-performance.now())/1000)
        if(seconds<=0) {
          audio.cue('settle')
          ready('本轮按对 '+correct+' 键，还差 '+(goal-correct)+' 键，再试一次吧！')
          return false
        }
        get('#remaining').textContent='剩余 '+seconds+' 秒'
        return true
      }
      function score() {
        get('progress').value=correct
        get('#correct').textContent='已按对 '+correct+' / '+goal+' 键'
      }
      function win() {
        const previous=log.openPlots
        log.openPlots=[...pending,id]
        if(!saveStreet(options,board)) {
          log.openPlots=previous
          show('<strong>挑战成功，保存失败</strong><button id="retryKey">重新保存小屋</button>')
          get('#retryKey').onclick=win
          return
        }
        const gained=Missions.campus(options.data,false)
        audio.win()
        panel.close()
        street(options,view)
        housing(options,view,id,neighborhood(students,log),true,gained.find(m=>m.key==='homes'))
      }
      get('.closeLetter').focus()
      score()
      tick()
      timer=setInterval(tick,200)
      const words=[]
      let length=0
      while(length<goal) {
        for(const word of shuffle(practice.slice())) {
          words.push(word)
          length+=word.py.replaceAll(' ','').length
          if(length>=goal) break
        }
      }
      spelling(panel,'community',words,win,()=>{
        if(!tick()) return true
        correct++
        score()
        if(correct===goal) {win();return true}
      })
    }
    if(!waiting.length || (!goal && !pending.has(id) && !keys)) {
      const friends=[...board.occupants].filter(([plot])=>plot)
      show(`<strong>${plan.name}</strong>${preview}
        ${plan.work?`<small>${plan.work}</small>`:''}
        ${friends.length?`<label>给好友换房　<select id="swapResident">${friends.map(([plot,p])=>
          `<option value="${students.indexOf(p)}">${board.order.indexOf(plot)+1} 号 · ${esc(p.name)}（${house(p.home).name}）</option>`).join('')}</select></label>
          ${plan.modular?'<label><input id="matchHouse" type="checkbox"> 换上配套床、灯柜和书桌并重排这三件</label>':''}
          <button id="changeHouse">确认换房并拜访</button>`:''}
        <small role="status">${waiting.length?'点「分配」邀请好友入住':friends.length?'保留门牌、家具和友情进度':'添加同学后可以邀请好友入住'}</small>`)
      if(friends.length) get('#changeHouse').onclick=()=>{
        const person=students[+get('#swapResident').value]
        if(!options.changeHouse(person,plan,get('#matchHouse')?.checked)) {
          get('[role=status]').textContent='换房未保存，请重试'
          return
        }
        panel.close()
        visit(person)
      }
    }
    else if(pending.has(id) || keys) assign()
    else ready()
    panel.showModal()
  }
  const groups=['经典小屋','旅行','探索','奇遇','职业梦想']
  // Each stretch of road uses the same coordinates for the SVG paths and the
  // feet of the houses. Door numbers and ownership still come from streetOrder.
  // Each plot records its doorstep and the junction on the main path.
  // Neighboring paths meet at y=335 with a horizontal tangent.
  // Map the original scenery slots to the four cells of each painted sheet:
  // tree, bench, plaza landmark and flower bed. Other plants and fences are shared.
  const themedCells={1:0,5:1,4:2,8:3}
  const streetArt=['sakura','star','sun','bell','laurel']
  const layouts=[
    {
      road:'C282 337 353 289 473 332 S699 288 877 325 Q968 356 1031 304 C1090 260 1120 335 1205 335',
      plots:[[224,246,283,332],[466,209,463,328],[755,226,757,315],[1030,253,1031,304],
        [311,518,319,321],[715,521,601,344],[1010,502,951,337]],
      props:[[1,94,249,131],[3,341,248,106],[0,594,208,125],[1,900,230,143],[8,1144,278,90],
        [5,145,476,123],[0,459,511,132],[8,406,542,72],[2,899,529,95],[3,1117,542,122],[1,181,622,125],[8,823,614,92]],
      plaza:[600,345,135]
    },{
      road:'C120 335 175 286 324 305 S521 401 687 378 S938 275 1060 310 Q1150 335 1205 335',
      plots:[[180,209,218,304],[530,265,474,347],[926,218,964,308],
        [185,508,121,324],[407,545,366,313],[728,514,781,358],[1036,475,989,305]],
      props:[[1,338,239,151],[8,278,266,75],[3,422,242,88],[0,754,246,131],[2,812,257,78],
        [5,1090,254,132],[2,294,471,83],[8,315,496,70],[1,551,548,146],[3,901,518,114],[0,1115,593,118]],
      plaza:[655,381,128]
    },{
      road:'C163 335 226 413 386 367 S524 282 655 299 S879 397 1020 366 Q1146 335 1205 335',
      plots:[[159,260,106,343],[428,222,485,324],[676,201,635,297],[1010,266,951,375],
        [252,524,295,384],[590,476,644,298],[925,545,850,359]],
      props:[[2,302,247,96],[8,337,271,79],[1,836,229,153],[3,1130,282,109],
        [0,106,521,139],[8,379,593,90],[5,451,511,120],[2,784,479,94],[8,728,502,94],[1,1090,533,147]],
      plaza:[342,369,130]
    },{
      road:'C112 335 233 402 372 365 C558 315 692 305 815 327 S1045 335 1205 335',
      plots:[[232,251,171,361],[618,203,541,328],[1021,237,1074,338],
        [188,520,252,377],[451,495,394,359],[781,552,695,317],[1063,507,998,340]],
      props:[[3,98,264,110],[1,407,251,158],[8,475,272,80],[3,761,200,108],[8,895,206,81],
        [2,287,544,91],[8,332,571,87],[1,593,513,142],[5,918,514,123],[2,1130,594,82]],
      plaza:[833,328,136]
    },{
      road:'C161 335 222 298 355 312 C505 328 539 391 685 386 S972 335 1205 335',
      plots:[[175,211,112,328],[429,239,375,315],[730,270,805,374],[1063,205,994,347],
        [340,508,269,310],[648,548,574,374],[977,510,1048,341]],
      props:[[1,303,239,133],[8,262,265,72],[2,561,254,95],[1,899,216,129],[3,947,244,95],
        [0,137,502,147],[8,188,530,84],[5,487,490,115],[3,781,558,122],[2,845,504,92],[8,1127,472,90]],
      plaza:[552,362,130]
    }
  ]
  const blockSize=layouts[0].plots.length
  function streetLayout(section) {
    const layout=layouts[section%layouts.length]
    if(section<layouts.length) return layout
    // Keep later blocks distinct without moving homes between visits.
    const plots=layout.plots.map(([x,y,u,v],i)=>[
      x+(section*13+i*7)%29-14,y+(section*7+i*11)%23-11,u,v
    ])
    const props=layout.props.map(([cell,x,y,w],i)=>[
      cell,x,y+(section*11+i*5)%37-18,w
    ])
    return {...layout,plots,props}
  }
  function sprite(sheet,cell,cols,rows,format='png') {
    return `background-image:url(art/town-${sheet}.${format});background-size:${cols*100}% ${rows*100}%;background-position:${cell%cols*100/(cols-1)}% ${Math.floor(cell/cols)*100/(rows-1)}%`
  }
  function exterior(plan) {
    const index=plans.indexOf(plan)
    if(index<0) return sprite('green',6,3,3)
    if(index>=15 && index<18) return sprite('extra',index-15,3,2)
    // Measured gutters on the two hand-painted sheets differ by a few pixels.
    const west=index<15, cell=west?index:index-18
    const edges=west?[0,344,653,960,1291,1619]:[0,326,649,964,1280,1619]
    const rows=[0,317,620,947], col=cell%5, row=Math.floor(cell/5)
    const w=edges[col+1]-edges[col], h=rows[row+1]-rows[row]
    return `background-image:url(art/town-${west?'west':'east'}.png);background-size:${161900/w}% ${97100/h}%;background-position:${edges[col]*100/(1619-w)}% ${rows[row]*100/(971-h)}%`
  }
  function landscape(section,{road,plots,props,plaza},count) {
    const entry=!section?'M53 685 C28 549 22 390 203 355':
      section%layouts.length===0?'M-5 335 C75 335 109 374 203 355':'M-5 335 '
    const main=entry+road
    const lanes=plots.slice(0,count).map(([x,y,u,v],i)=>{
      const bend=(section+i)%2?38:-38
      return `M${x} ${y-6} Q${(x+u)/2+bend} ${(y+v)/2} ${u} ${v}`
    }).join(' ')
    const paths=([thick,thin],color)=>`<path d="${main}" stroke="${color}" stroke-width="${thick}"/><path d="${lanes}" stroke="${color}" stroke-width="${thin}"/>`
    const sheet=streetArt[section%streetsigns.length]
    const greenery=cell=>sheet && cell in themedCells
      ?sprite(sheet,themedCells[cell],2,2,'webp'):sprite('green',cell,3,3)
    const scenery=[...props,[4,plaza[0],plaza[1]+20,plaza[2]]]
    return `<div class="townLandscape" aria-hidden="true">
      <svg viewBox="0 0 1200 660" preserveAspectRatio="none" stroke-linecap="round">
        <defs><pattern id="paving${section}" width="53" height="30" patternUnits="userSpaceOnUse" patternTransform="scale(.72)">
          <rect width="53" height="30" fill="#e8b87e"/>
          <path d="M1 3L6 1H23Q27 5 24 13H4Z M28 2H49L52 11L48 14H29Z M-3 16H10L12 27L0 29H-3 M14 17L35 15L39 26L17 29Z M42 17H56V28H41Z" fill="#ffdfae" stroke="#fff0c8" stroke-width="1.3"/>
          <path d="M28 2H49L52 11L48 14H29Z M14 17L35 15L39 26L17 29Z" fill="#efbf91"/>
        </pattern></defs>
        ${paths([46,29],'#79803766')}${paths([41,24],'#ce9c65')}
        ${plaza?`<ellipse cx="${plaza[0]}" cy="${plaza[1]}" rx="110" ry="51" fill="url(#paving${section})" stroke="#ce9c65" stroke-width="3"/>`:''}
        ${paths([38,21],'url(#paving'+section+')')}
      </svg>
      <span class="wings"></span>
      ${scenery.map(([cell,x,y,w])=>`<i style="left:${x/12}%;top:${y/6.6}%;width:${w/12}%;${greenery(cell)}"></i>`).join('')}
    </div>`
  }
  const streetsigns=['樱花街','星光街','向日葵街','风铃街','月桂街','彩虹街']
  function streetName(i) {
    const number=Math.floor(i/streetsigns.length)
    return streetsigns[i%streetsigns.length]+(number?' '+(number+1)+' 区':'')
  }
  function townBlocks(doors,blocks,name) {
    return blocks.map((layout,section)=>{
      const start=section*blockSize
      const houses=doors.slice(start,start+blockSize)
      const sign=section?'':`<div class="townGate" aria-hidden="true"><b>${name}</b></div>`
      return `<div class="townBlock">${landscape(section,layout,houses.length)}${sign}${houses.join('')}</div>`
    }).join('')
  }
  function street(options,view) {
    const {header,bind,students,esc,visit,day,manage}=options
    const root=view.host || options.root
    const board=neighborhood(students,options.log)
    const {occupants,pending,keys,total:count,unlocked,goal}=board
    const {order}=board
    const progress=keys?'可用钥匙选房':goal?`挑战 ${goal} 键/分`:pending.size?'点小屋分配好友':''
    const status=students.length?`<div class="housingBar"><span role="status">${count?`已解锁 ${unlocked}/${count}　${board.waiting.length?progress:''}`:''}</span></div>`:
      '<button id="addNeighbors">添加同学</button>'
    const streets=Math.ceil(order.length/blockSize)
    const blocks=Array.from({length:streets},(_,i)=>streetLayout(i))
    const picker=`<select class="streetPicker" aria-label="切换街区" title="选择街区">
      ${Array.from({length:streets},(_,i)=>{
        const first=i*blockSize+1, last=Math.min(order.length,first+blockSize-1)
        return `<option value="${i}">${streetName(i)} · ${first===last?first:first+'–'+last} 号</option>`
      }).join('')}</select>`
    const neighbors=order.flatMap((id,n)=>{
      const p=occupants.get(id)
      if(!p || p.resident) return []
      const wish=p.home.wish && !p.home.pieces?.some(piece=>piece.type===p.home.wish)
      const news=wish?'有心愿':p.home.taskDay===day()?'今日已互动':'去串门'
      return [`<button data-neighbor="${n}">${n+1} 号 · ${esc(p.name)}<small>${news} ›</small></button>`]
    })
    const notice=`<button id="townNews" popovertarget="townBoard">公告栏</button>
      <section popover id="townBoard" aria-label="社区公告栏">
        <b>${esc(options.communityName)}</b>
        <p>已入住 ${occupants.size-1} 户同学 · 待分配 ${pending.size} 栋</p>
        ${neighbors.join('') || '<p>给同学选好小屋，就可以去串门啦！</p>'}
      </section>`
    if(view.host) view.info.innerHTML=status+picker+notice
    const doors=order.map((id,n)=>{
        const p=occupants.get(id)
        const plan=id===0?house(options.log):p?house(p.home):plotPlan(id), ready=pending.has(id)
        const available=p || ready
        const inactive=!p && (!board.waiting.length || (!ready && !keys && !goal))
        const action=p?`data-visit="${students.indexOf(p)}"`:inactive?`data-preview="${n}"`:`data-${ready?'assign':'locked'}="${id}"`
        const houseName=plan?.name || '最初的小屋'
        const label=p?.resident?'我的小屋':p?esc(p.name):houseName
        const hint=p?.resident?'回家':p?`Lv.${level(p)+1} ♥ ${points(p)} ${p.home?.taskDay===day()?'✓':'✉'}`:inactive?(occupants.size>1?'换房':'预览'):ready?'分配':keys?'选房':'建房'
        const figure=p && !p.resident?decorations(p)+Characters.draw(p,true):''
        const plaque=`${n+1} · ${houseName}`
        const [x,y]=blocks[Math.floor(n/blockSize)].plots[n%blockSize]
        const empty=n%3===0?sprite('green',7,3,3):sprite('extra',2+n%3,3,2)
        return `<button ${action} ${available?'draggable="true"':''} data-door="${n}" class="townPlot ${p && !p.resident && p.home.taskDay!==day()?'awaitingVisit':''} ${plan?.id||'own'}${id===0?' residentHouse':''}${available?' built':''}" title="${houseName}"
          style="--x:${x/12}%;--y:${y/6.6}%" aria-label="${plaque} ${p?label+' ':''}${hint}">
          <i class="houseSprite" style="${exterior(plan)}"></i>
          ${available?figure:`<i class="construction" style="${empty}"></i>`}
          <b class="housePlaque">${plaque}</b>
          <span><b>${label}</b><em>${hint}</em></span>
        </button>`
    })
    root.innerHTML=(view.host?'':header(esc(options.communityName)))+`<div class="${view.host?'townStreet':'lifeHub village'}">
      ${view.host?'<button class="mapSign west" id="backSchool" aria-keyshortcuts="ArrowLeft"><b>回校园</b></button>':
        `<div class="streetBar"><button id="ownHome">‹ 我的小屋</button>${status}${picker}${notice}<button id="classGarden">班级花园</button></div>`}
      <div class="villageMap" aria-label="社区门牌">${townBlocks(doors,blocks,esc(options.communityName))}</div>
    </div>`
    if(!view.host) bind()
    const get=id=>root.querySelector('#'+id)
    const map=root.querySelector('.villageMap')
    const select=(view.info||root).querySelector('.streetPicker')
    ;(view.info||root).querySelectorAll('[data-neighbor]').forEach(button=>button.onclick=()=>{
      const n=+button.dataset.neighbor
      view.streetPosition=Math.floor(n/blockSize)
      visit(occupants.get(order[n]))
    })
    // The campus and its streets share a single horizontal scroll position.
    const scroller=map.closest('.campusVista') || map
    const start=()=>view.host?2*scroller.clientWidth:0
    const position=()=>Math.max(0,(scroller.scrollLeft-start())/scroller.clientWidth)
    select.onchange=()=>{scroller.scrollLeft=start()+select.selectedIndex*scroller.clientWidth}
    map.onwheel=e=>{
      if(e.ctrlKey || e.defaultPrevented) return
      e.preventDefault()
      const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
      const unit=e.deltaMode===1?16:e.deltaMode===2?scroller.clientWidth:1
      scroller.scrollLeft=Math.max(Math.min(start(),scroller.scrollLeft),scroller.scrollLeft+delta*unit)
    }
    if(!view.host) {
      let width=map.clientWidth
      map.scrollLeft=(view.streetPosition || 0)*width
      let current=position()
      map.onscroll=()=>{
        if(!map.isConnected || map.clientWidth!==width) return
        current=position()
        select.selectedIndex=Math.min(streets-1,Math.round(current))
      }
      new ResizeObserver(()=>{
        if(!map.clientWidth || width===map.clientWidth) return
        width=map.clientWidth
        map.scrollLeft=current*width
      }).observe(map)
    }
    select.selectedIndex=Math.min(streets-1,Math.round(position()))
    map.parentElement.addEventListener('click',()=>{
      view.streetPosition=position()
    },true)
    function swap(moving,target) {
      view.streetPosition=position()
      const next=order.slice()
      ;[next[moving],next[target]]=[next[target],next[moving]]
      if(!saveStreet(options,board,next)) {
        ;(view.info||root).querySelector('.housingBar [role=status]').textContent='换位未保存，请重新拖动'
        return
      }
      audio.cue('turn')
      street(options,view)
    }
    let source,highlight
    function mark(el) {
      if(el===highlight) return
      highlight?.classList.remove('dropTarget')
      highlight=el
      highlight?.classList.add('dropTarget')
    }
    map.ondragstart=e=>{
      source=e.target.closest('[data-door][draggable=true]')
      if(!source) return e.preventDefault()
      e.dataTransfer.effectAllowed='move'
      e.dataTransfer.setData('text/plain',source.dataset.door)
      source.classList.add('dragging')
    }
    map.ondragover=e=>{
      if(!source) return
      const target=e.target.closest('[data-door]')
      mark(target===source?null:target)
      if(highlight) e.preventDefault()
    }
    map.ondragleave=e=>{
      if(!map.contains(e.relatedTarget)) mark(null)
    }
    map.ondragend=()=>{
      mark(null)
      source?.classList.remove('dragging')
      source=null
    }
    map.ondrop=e=>{
      if(!source) return
      e.preventDefault()
      const target=e.target.closest('[data-door]')
      if(target && target!==source) swap(+source.dataset.door,+target.dataset.door)
    }
    root.querySelectorAll('[data-locked],[data-assign],[data-preview]').forEach(el=>el.onclick=()=>{
      const id=order[+el.dataset.door]
      housing(options,view,id,board)
    })
    if(view.host) {
      get('backSchool').onclick=view.back
      view.homeButton.onclick=()=>{
        view.streetPosition=position()
        visit(null)
      }
    } else {
      get('classGarden').onclick=options.publicGarden
      get('ownHome').onclick=()=>visit(null)
    }
    if(!students.length) (view.info||root).querySelector('#addNeighbors').onclick=manage
    root.querySelectorAll('[data-visit]').forEach(el=>el.onclick=()=>{
      const person=students[+el.dataset.visit]
      visit(person.resident?null:person)
    })
  }

  function spelling(panel,course,entries,finish,onCorrect) {
    const words=entries.map(entry=>{
      const parts=Classroom.syllables(entry)
      return {...entry,py:parts.join(' '),keys:parts.join('')}
    })
    const prompt=panel.querySelector('.classPrompt')
    prompt.innerHTML=`<div class="assignment"><div id="visitWord"><span></span><small></small></div></div>
      <div class="spelling"><div id="visitKeys"></div><small role="status"></small></div>`
    const label=prompt.querySelector('#visitWord span'), progress=prompt.querySelector('#visitWord small')
    const line=prompt.querySelector('#visitKeys'), status=prompt.querySelector('[role=status]')
    let index=0, input='', attempt={}
    function paint(message='') {
      const word=words[index]
      label.textContent=word.name
      progress.textContent=`第 ${index+1} / ${words.length} 词`
      line.innerHTML=Classroom.segmented(word,true,input)
      status.textContent=message || '用英文键盘，不打空格和声调'
    }
    paint()
    Learning.cue()
    panel.onkeydown=e=>{
      if(e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.isComposing || e.target.matches('select') || !/^[a-z]$/i.test(e.key)) return
      e.preventDefault()
      e.stopPropagation()
      const word=words[index], actual=e.key.toUpperCase(),target=word.keys[input.length].toUpperCase()
      Learning.press({module:'campus',course,campus:true,actual,target,pos:input.length,attempt,hinted:true,
        item:word.personal?null:{text:word.name,keys:word.keys.toUpperCase(),pinyin:word.py}})
      if(actual!==target) return paint('再试一次，下一键是 '+target)
      if(onCorrect?.()) return
      input+=e.key.toLowerCase()
      audio.hit(input.length)
      if(input!==word.keys) return paint()
      if(++index===words.length) return finish()
      audio.cue('step')
      input=''
      attempt={}
      Learning.cue()
      paint()
    }
  }

  function letter({root,owner,changeTheme,log,day,esc,save,render,sendFlowers,items,types,sprite,buy}) {
    const home=owner.home, i=types.indexOf(home.wish)
    const [title,cost]=items[i]
    const complete=home.taskDay===day()
    const sent=home.pieces.some(p=>p.type===home.wish)
    const card=document.createElement('dialog')
    card.className='houseLetter'
    card.innerHTML=`<button class="closeLetter" aria-label="关闭">×</button>
      <strong>${esc(owner.name)}的心愿 · ${rank(owner)} ♥ ${points(owner)}</strong>
      <small>${progress(owner)}</small>
      <div class="wishArt">${sprite(i)}</div>
      <b>${sent?'谢谢你送我的':'我想要'}${title}！</b>
      <button id="wishBuy" ${sent||cost>log.coins?'disabled':''}>${sent?'心愿已实现':cost>log.coins?'还差 '+(cost-log.coins)+' 币':'试摆并送出 · '+cost+' 币'}</button>
      ${complete?'<div class="writeWish">今天的心愿卡已写好，明天再来吧！</div>':`<div class="classPrompt" id="writeCard"></div>
        <small>写好心愿卡可得 5 校园币和 1 点友情</small>`}
      <div class="giftRow"><button id="giveFlower">从鲜花图鉴送花</button></div>
      <div class="giftRow"><select id="newPlan" aria-label="住宅主题">${planChoices(house(home))}</select>
        <button id="changePlan">更换主题</button></div>`
    root.append(card)
    const close=()=>card.close()
    card.onclose=()=>card.remove()
    card.querySelector('.closeLetter').onclick=close
    card.querySelector('#changePlan').onclick=()=>{
      const next=card.querySelector('#newPlan').value
      close()
      changeTheme(next)
    }
    card.querySelector('#wishBuy').onclick=()=>{close();buy(i)}
    card.querySelector('#giveFlower').onclick=()=>{close();sendFlowers()}
    card.showModal()
    if(complete) return
    const py=wishes.find(w=>w[0]===home.wish)[1]
    spelling(card,'community',[{name:owner.name,py:owner.py,personal:true},{name:title,py}],()=>{
      const old=home.taskDay, hearts=points(owner)
      home.taskDay=day()
      home.hearts=hearts+1
      log.coins+=5
      close()
      if(!save()) {
        home.taskDay=old
        home.hearts=hearts
        log.coins-=5
        return render('保存失败，请再试一次')
      }
      audio.win()
      render('心愿卡写好啦 · 校园币 +5 · 友情 +1')
    })
  }
  const errands=[
    ['整理书桌','把铅笔放回笔盒','铅笔','qianbi','笔盒','bihe'],
    ['照料花草','给阳台的花浇水','水壶','shuihu','鲜花','xianhua'],
    ['喂小伙伴','准备宠物的小餐盘','食物','shiwu','餐盘','canpan'],
    ['擦亮荣誉墙','把奖牌挂回墙上','奖牌','jiangpai','荣誉','rongyu'],
    ['准备茶会','给朋友端上水果','苹果','pingguo','茶杯','chabei'],
    ['整理书架','把故事书放回原处','故事','gushi','书架','shujia'],
    ['种一棵树','给小树苗培土','树苗','shumiao','泥土','nitu'],
    ['合奏小曲','练习新乐曲','钢琴','gangqin','乐谱','yuepu']
  ]
  function host({root,students,resident,visitor,esc,invite}) {
    const panel=document.createElement('dialog')
    panel.className='houseLetter visitPanel'
    root.append(panel)
    panel.onclose=()=>panel.remove()
    const name=p=>students.some(q=>q!==p && q.name===p.name)?`${students.indexOf(p)+1} · ${esc(p.name)}`:esc(p.name)
    const choices=students.filter(p=>p!==resident && p!==visitor)
    panel.setAttribute('aria-labelledby','visitTitle')
    panel.innerHTML=`<button class="closeLetter" aria-label="关闭">×</button>
      <strong id="visitTitle">${visitor?'正在做客':'邀请同学来做客'}</strong>
      ${visitor?`<div class="visitActions">${Characters.draw(visitor,true)}<b>${name(visitor)}</b>
        ${choices.length?'<button id="swapGuest">换同学</button>':''}<button id="endVisit">送客</button></div>`:''}
      <div class="guestGrid" ${visitor?'hidden':''}>${choices.map(p=>
        `<button data-guest="${students.indexOf(p)}">${Characters.draw(p,true)}<span>${name(p)}</span></button>`).join('')}</div>
      <small>到想去的房间，点来客一起做任务。</small>`
    const grid=panel.querySelector('.guestGrid')
    panel.querySelector('.closeLetter').onclick=()=>panel.close()
    grid.onclick=e=>{
      const button=e.target.closest('[data-guest]')
      if(button) {panel.close();invite(students[+button.dataset.guest])}
    }
    if(visitor) {
      panel.querySelector('#endVisit').onclick=()=>{panel.close();invite(null)}
      if(choices.length) panel.querySelector('#swapGuest').onclick=()=>{
        panel.querySelector('.visitActions').hidden=true
        grid.hidden=false
        panel.querySelector('#visitTitle').textContent='邀请另一位同学'
        grid.firstElementChild.focus()
      }
    }
    panel.showModal()
  }
  function taskName(log,room,day) {
    return log.visits?.[room]===day()?'✓ 已完成':errands[room][0]
  }
  function task({root,log,visitor,room,esc,day,save,render,data}) {
    const [title,hint,a,first,b,second]=errands[room]
    const panel=document.createElement('dialog')
    panel.className='houseLetter visitPanel'
    panel.setAttribute('aria-labelledby','visitTitle')
    panel.innerHTML=`<button class="closeLetter" aria-label="关闭">×</button>
      <strong id="visitTitle">${title}</strong>
      <div>和${esc(visitor.name)}一起${hint}。</div>
      <div class="classPrompt"></div>
      <small>今日首次完成可得 5 校园币、1 滴水和 1 点友情</small>`
    root.append(panel)
    panel.onclose=()=>panel.remove()
    panel.querySelector('.closeLetter').onclick=()=>panel.close()
    panel.showModal()
    spelling(panel,'visit',[{name:a,py:first},{name:b,py:second}],()=>{
      panel.close()
      const old=log.visits, home=visitor.home
      const player=data?.people.find(p=>p.resident)
      const previous=data?.friendships
      if(player && previous){
        data.friendships={...previous}
        Classmates.connect(data,player,visitor,'小屋做客 · '+title,[1,2,1,0,0,3,1])
      }
      log.visits={...old,[room]:day()}
      visitor.home={...home,hearts:points(visitor)+1}
      log.coins+=5
      log.drops++
      if(!save()) {
        if(previous) data.friendships=previous
        log.visits=old
        visitor.home=home
        log.coins-=5
        log.drops--
        return render('未能保存，请再试一次')
      }
      Missions.campus(data)
      audio.win()
      render(title+'完成 · 校园币 +5 · 水滴 +1 · 友情 +1')
      Characters.react(root.querySelector('#houseGuest'),'clap')
    })
  }
  return {nameOf,street,letter,plans,groups,thumbnail,modularPlans,decorations,points,wishes,host,taskName,task,house,ladder,address}
})()
