'use strict'
// Classmates carry their own home in the roster, just like outfits and practice.
// A plot follows its house. Street order is independent of classroom seats.
const Community = (() => {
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
    {id:'forest',name:'森林树屋',desk:17,lamp:86}, {id:'moon',name:'星月阁楼',desk:80,lamp:21},
    {id:'sea',name:'海湾小屋',desk:19,lamp:74}, {id:'iris',name:'紫藤花园',desk:47,lamp:86},
    {id:'berry',name:'草莓小屋',desk:18,lamp:81}, {id:'music',name:'琴声小筑',desk:82,lamp:15},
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
      .map(([id,name,work])=>({id,name,work,desk:83,lamp:43,modular:true}))
  ]
  const modularPlans=plans.filter(p=>p.modular)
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
  function defaultPlot(id) {
    const atlas=Math.floor(id/6)%(plans.length/6)
    return atlas?atlas*block+id+1:id
  }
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
    const {pending,total}=progress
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
    const order=new Set(Array.isArray(log.streetOrder)?log.streetOrder.filter(id=>id===0 || validPlot(id)):[])
    const needed=new Set([...occupants.keys(),...pending])
    const size=total?Math.max(6,students.length):students.length
    for(let id=0;id<size;id++) order.add(needed.has(id)?id:defaultPlot(id))
    for(const id of needed) order.add(id)
    // When the roster shrinks, remove unused plots before occupied ones.
    for(const id of [...order].reverse()) {
      if(order.size<=size) break
      if(!needed.has(id)) order.delete(id)
    }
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
  function housing(options,page,id,board,won=false) {
    const {root,students,esc,log,visit,shuffle}=options
    const {waiting,keys,pending,total,unlocked,goal}=board
    const plan=plotPlan(id)
    const preview=`<div class="housePair">${thumbnail({plan:plan.id})}<i class="houseArt ${plan.id}" role="img" aria-label="${plan.name}卧室"></i></div>`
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
      get('#movePlan').onchange=e=>{
        const chosen=house({plan:e.target.value})
        get('.houseIcon').className='facade houseIcon '+chosen.id
        get('.houseArt').className='houseArt '+chosen.id
        get('.houseArt').setAttribute('aria-label',chosen.name+'卧室')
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
        panel.close()
        visit(person,page)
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
        panel.close()
        street(options,page)
        housing(options,page,id,neighborhood(students,log),true)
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
    if(pending.has(id) || keys) assign()
    else ready()
    panel.showModal()
  }
  function street(options,page=0,moving=null,message='') {
    const {root,header,bind,students,esc,visit,day,manage}=options
    const board=neighborhood(students,options.log)
    const {order,occupants,pending,keys,total:count,unlocked,goal}=board
    const total=Math.max(1,Math.ceil(order.length/6))
    page=Math.min(page,total-1)
    const start=page*6
    const arranging=moving!==null
    const hint=moving===-1?'先点一套已解锁的小屋':`已选 ${moving+1} 号，点目标门牌互换位置`
    const progress=!board.waiting.length?'全部好友已入住':keys?'用已有钥匙选房':goal?`选房挑战 · 第 ${unlocked+1} 档 · ${goal} 键/分`:pending.size?'点击小屋分配好友':'全部好友已入住'
    root.innerHTML=header('','cottage')+`<div class="lifeHub village">
      <div class="streetBar">
        <button id="ownHome">‹ 我的小屋</button><strong>成长社区</strong><button id="classCentre">班级中心</button><button id="classGarden">班级花园</button>
        <button id="prevStreet" ${page?'':'disabled'} aria-label="上一条街">‹</button>
        <select id="streetNo" aria-label="选择街道">${Array.from({length:total},(_,i)=>
          `<option value="${i}" ${page===i?'selected':''}>第 ${i+1} 街${students.length?` · ${i*6+1}–${Math.min(i*6+6,order.length)} 号`:""}</option>`).join('')}</select>
        <button id="nextStreet" ${page===total-1?'disabled':''} aria-label="下一条街">›</button>
      </div>
      ${count?`<div class="housingBar"><b>已解锁　${unlocked} / ${count}</b>
        <span role="status">${message || (arranging?hint:progress)}</span>
        ${pending.size || occupants.size>1?`<button id="neighbors">${arranging?'取消换位':'做邻居'}</button>`:''}</div>`:''}
      <div class="villageMap">${Array.from({length:6},(_,i)=>{
        const n=start+i,id=order[n],p=occupants.get(id)
        if(id===undefined || !students.length) return '<div class="vacant"></div>'
        const plan=id===0?house(options.log):p?house(p.home):plotPlan(id), ready=pending.has(id)
        const available=p || ready
        const inactive=!p && (!board.waiting.length || (!ready && !keys && !goal))
        const action=arranging?`data-swap-home="${n}" ${moving===n?'aria-pressed="true"':''} ${moving===-1 && !available?'disabled':''}`:
          p?`data-visit="${students.indexOf(p)}"`:inactive?'disabled':`data-${ready?'assign':'locked'}="${id}"`
        const label=p?.resident?'我的小屋':p?esc(p.name):plan.name
        const status=arranging?(moving===n?'已选':moving>=0?'换位':''):
          p?.resident?'回家':p?`Lv.${level(p)+1} ♥ ${points(p)} ${p.home?.taskDay===day()?'✓':'✉'}`:inactive?'':ready?'分配':keys?'选房':'挑战'
        return `<button ${action} data-door="${n}" class="facade ${plan?.id || 'own'}${id===0?' residentHouse':''}" title="${plan?.name || '我的小屋'}">
          ${p && !p.resident?decorations(p)+Characters.draw(p,true):''}
          <span><b>${n+1} · ${label}</b>${status?`<em>${status}</em>`:''}</span>
        </button>`
      }).join('')}</div>
      ${students.length?'':'<div class="emptyStreet">在「管理名单」中添加同学，就能来这里串门啦。<button id="addNeighbors">管理名单</button></div>'}
    </div>`
    bind()
    const get=id=>root.querySelector('#'+id)
    if(get('neighbors')) get('neighbors').onclick=()=>street(options,page,arranging?null:-1)
    root.querySelectorAll('[data-swap-home]').forEach(el=>el.onclick=()=>{
      const target=+el.dataset.swapHome
      if(moving===-1 || moving===target) return street(options,page,moving===target?-1:target)
      const next=order.slice()
      ;[next[moving],next[target]]=[next[target],next[moving]]
      if(!saveStreet(options,board,next)) {
        root.querySelector('.housingBar [role=status]').textContent='换位未保存，请重新选位置'
        return
      }
      street(options,page,null,`${moving+1} 号和 ${target+1} 号已换位`)
    })
    root.querySelectorAll('[data-locked],[data-assign]').forEach(el=>el.onclick=()=>
      housing(options,page,order[+el.dataset.door],board))
    get('classCentre').onclick=options.centre
    get('classGarden').onclick=options.publicGarden
    get('ownHome').onclick=()=>visit(null,page)
    if(!students.length) get('addNeighbors').onclick=manage
    get('streetNo').onchange=e=>street(options,+e.target.value,moving)
    get('prevStreet').onclick=()=>street(options,page-1,moving)
    get('nextStreet').onclick=()=>street(options,page+1,moving)
    root.querySelectorAll('[data-visit]').forEach(el=>el.onclick=()=>{
      const person=students[+el.dataset.visit]
      visit(person.resident?null:person,page)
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
      input=''
      attempt={}
      Learning.cue()
      paint()
    }
  }

  function letter({root,owner,changeTheme,log,day,esc,save,render,flowers,items,types,sprite,buy}) {
    const home=owner.home, i=types.indexOf(home.wish)
    const [title,cost]=items[i]
    const complete=home.taskDay===day()
    const sent=home.pieces.some(p=>p.type===home.wish)
    const choices=flowers.filter(f=>f.key!==home.windowFlower)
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
      <div class="giftRow">${choices.length?`<select aria-label="送花">${choices.map(f=>`<option value="${f.key}">${f.title}</option>`).join('')}</select>
        <button id="giveFlower">分享花苗</button>`:flowers.length?'已经收到你的花苗啦':'闯关或弹完一首乐曲，就能分享花苗。'}</div>
      <small>花苗会出现在同学的庭院，原花留在你的花园。</small>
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
    if(choices.length) card.querySelector('#giveFlower').onclick=()=>{
      const old=home.windowFlower, hearts=points(owner)
      home.windowFlower=card.querySelector('[aria-label=送花]').value
      if(!old) home.hearts=hearts+1
      close()
      if(!save()) {
        home.windowFlower=old
        home.hearts=hearts
        return render('花苗未能保存')
      }
      render(old?'庭院换上新花啦！':'收到第一株花苗 · 友情 +1',6)
    }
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
    const name=p=>`${students.indexOf(p)+1} · ${esc(p.name)}`
    const choices=students.filter(p=>p!==resident && p!==visitor)
    panel.setAttribute('aria-labelledby','visitTitle')
    panel.innerHTML=`<button class="closeLetter" aria-label="关闭">×</button>
      <strong id="visitTitle">${visitor?'正在做客':'邀请同学来做客'}</strong>
      <div class="visitPair">
        <div>${Characters.draw(resident,true)}<small>主人</small><b>${name(resident)}（我）</b></div>
        <span aria-hidden="true">→</span>
        <div id="visitGuest"></div>
      </div>
      <div class="guestRow" ${visitor?'hidden':''}>
        <select aria-label="选择来客">${choices.map(p=>`<option value="${students.indexOf(p)}">${name(p)}　♥ ${points(p)}</option>`).join('')}</select>
        <button id="inviteFriend">邀请来玩</button>
      </div>
      ${visitor?`<div class="visitActions">${choices.length?'<button id="swapGuest">换同学</button>':''}<button id="endVisit">送客</button></div>`:''}
      <small>到想去的房间，点来客一起做任务。</small>`
    const get=id=>panel.querySelector('#'+id)
    const row=panel.querySelector('.guestRow'), select=row.querySelector('select')
    const preview=p=>get('visitGuest').innerHTML=`${Characters.draw(p,true)}<small>来客</small><b>${name(p)}</b>`
    preview(visitor || choices[0])
    select.onchange=()=>preview(students[+select.value])
    panel.querySelector('.closeLetter').onclick=()=>panel.close()
    get('inviteFriend').onclick=()=>{panel.close();invite(students[+select.value])}
    if(visitor) {
      get('endVisit').onclick=()=>{panel.close();invite(null)}
      if(get('swapGuest')) get('swapGuest').onclick=()=>{
        panel.querySelector('.visitActions').hidden=true
        row.hidden=false
        get('visitTitle').textContent='邀请另一位同学'
        select.onchange()
        select.focus()
      }
    }
    panel.showModal()
  }
  function taskName(log,room,day) {
    return log.visits?.[room]===day()?'✓ 已完成':errands[room][0]
  }
  function task({root,log,visitor,room,esc,day,save,render}) {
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
      log.visits={...old,[room]:day()}
      visitor.home={...home,hearts:points(visitor)+1}
      log.coins+=5
      log.drops++
      if(!save()) {
        log.visits=old
        visitor.home=home
        log.coins-=5
        log.drops--
        return render('未能保存，请再试一次')
      }
      render(title+'完成 · 校园币 +5 · 水滴 +1 · 友情 +1')
    })
  }
  return {street,letter,plans,thumbnail,modularPlans,decorations,points,wishes,host,taskName,task,house,ladder,address}
})()
