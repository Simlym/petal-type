'use strict'
// Classmates carry their own home in the roster, just like outfits and practice.
// Street numbers are for navigation only. They can change when seats change.
const Community = (() => {
  const wishes=[
    ['sunflower','xiangrikui penzai'],['books','gushi shu'],['drum','xiaogu'],
    ['scope','wangyuanjing'],['bowl','xiaoyushiwan'],['can','chuju shuihu']
  ]
  const points=p=>Number.isSafeInteger(p.home?.hearts) && p.home.hearts>=0?p.home.hearts:0
  const rank=p=>['新邻居','好伙伴','好朋友','知心好友'][[2,5,10].filter(n=>points(p)>=n).length]
  function street(options,page=0) {
    const {root,header,bind,students,esc,visit,day,manage}=options
    const total=Math.max(1,Math.ceil(students.length/6))
    const start=page*6
    root.innerHTML=header('','cottage')+`<div class="lifeHub village">
      <div class="streetBar">
        <button id="ownHome">‹ 我的小屋</button><strong>成长社区</strong><button id="classCentre">班级中心</button><button id="classGarden">班级花园</button>
        <button id="prevStreet" ${page?'':'disabled'} aria-label="上一条街">‹</button>
        <select id="streetNo" aria-label="选择街道">${Array.from({length:total},(_,i)=>
          `<option value="${i}" ${page===i?'selected':''}>第 ${i+1} 街${students.length?` · ${i*6+1}–${Math.min(i*6+6,students.length)} 号`:""}</option>`).join('')}</select>
        <button id="nextStreet" ${page===total-1?'disabled':''} aria-label="下一条街">›</button>
      </div>
      <div class="villageMap">${Array.from({length:6},(_,i)=>{
        const n=start+i,p=students[n]
        if(!p) return '<div class="vacant"><span>空屋</span></div>'
        return `<button data-visit="${n}" title="拜访${esc(p.name)} · ${rank(p)}">
          ${Characters.draw(p,true)}<span><b>${n+1} · ${esc(p.name)}</b><em>♥ ${points(p)}</em>${p.home?.taskDay===day()?'✓':'✉'}</span>
        </button>`
      }).join('')}</div>
      ${students.length?'':'<div class="emptyStreet">在「管理名单」中添加同学，就能来这里串门啦。<button id="addNeighbors">管理名单</button></div>'}
    </div>`
    bind()
    const get=id=>root.querySelector('#'+id)
    get('classCentre').onclick=options.centre
    get('classGarden').onclick=options.publicGarden
    get('ownHome').onclick=()=>visit(null,page)
    if(!students.length) get('addNeighbors').onclick=manage
    get('streetNo').onchange=e=>street(options,+e.target.value)
    get('prevStreet').onclick=()=>street(options,page-1)
    get('nextStreet').onclick=()=>street(options,page+1)
    root.querySelectorAll('[data-visit]').forEach(el=>el.onclick=()=>visit(students[+el.dataset.visit],page))
  }

  function letter({root,owner,log,day,letters,esc,save,render,flowers,items,types,sprite,buy}) {
    const home=owner.home, i=types.indexOf(home.wish)
    const [title,cost]=items[i]
    const complete=home.taskDay===day()
    const keys=letters(owner.py+' '+wishes.find(w=>w[0]===home.wish)[1]).toUpperCase()
    const sent=home.pieces.some(p=>p.type===home.wish)
    const choices=flowers.filter(f=>f.key!==home.windowFlower)
    const card=document.createElement('dialog')
    card.className='houseLetter'
    card.innerHTML=`<button class="closeLetter" aria-label="关闭">×</button>
      <strong>${esc(owner.name)}的心愿 · ${rank(owner)} ♥ ${points(owner)}</strong>
      <div class="wishArt">${sprite(i)}</div>
      <b>${sent?'谢谢你送我的':'我想要'}${title}！</b>
      <button id="wishBuy" ${sent||cost>log.coins?'disabled':''}>${sent?'心愿已实现':cost>log.coins?'还差 '+(cost-log.coins)+' 币':'试摆并送出 · '+cost+' 币'}</button>
      <div class="writeWish">${complete?'今天的心愿卡已写好，明天再来吧！':`照着拼音写下「${esc(owner.name)} · ${title}」<br>完成得 5 币和 1 颗心
        <button id="writeCard" aria-label="输入心愿拼音"><em></em><mark></mark><span></span></button>`}</div>
      <div class="giftRow">${choices.length?`<select aria-label="送花">${choices.map(f=>`<option value="${f.key}">${f.title}</option>`).join('')}</select>
        <button id="giveFlower">分享花苗</button>`:flowers.length?'已经收到你的花苗啦':'闯关或弹完一首乐曲，就能分享花苗。'}</div>
      <small>花苗会出现在同学的庭院，原花留在你的花园。</small>`
    root.append(card)
    const close=()=>card.close()
    card.onclose=()=>card.remove()
    card.querySelector('.closeLetter').onclick=close
    card.querySelector('#wishBuy').onclick=()=>{close();buy(i)}
    if(choices.length) card.querySelector('#giveFlower').onclick=()=>{
      const old=home.windowFlower, hearts=points(owner)
      home.windowFlower=card.querySelector('select').value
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
    const line=card.querySelector('#writeCard')
    line.focus()
    let pos=0
    const draw=()=>{
      line.firstChild.textContent=keys.slice(0,pos).toLowerCase()
      line.querySelector('mark').textContent=keys.charAt(pos).toLowerCase()
      line.lastChild.textContent=keys.slice(pos+1).toLowerCase()
    }
    draw()
    const attempt={}
    Learning.cue()
    card.onkeydown=e=>{
      if(e.ctrlKey || e.altKey || e.metaKey || e.isComposing || !/^[a-z]$/i.test(e.key) || e.target.matches('select')) return
      e.preventDefault()
      if(e.repeat || pos>=keys.length) return
      const actual=e.key.toUpperCase(),target=keys[pos]
      Learning.press({module:'campus',course:'community',campus:true,actual,target,pos,attempt,hinted:true})
      line.classList.toggle('miss',actual!==target)
      if(actual!==target) return
      pos++
      draw()
      if(pos!==keys.length) return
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
    }
  }
  const errands=[
    ['整理书桌','把铅笔放回笔盒','铅笔','qianbi','笔盒','bihe'],
    ['照料花草','给阳台的花浇水','水壶','shuihu','鲜花','xianhua'],
    ['喂小伙伴','准备宠物的小餐盘','食物','shiwu','餐盘','canpan'],
    ['擦亮荣誉墙','把奖牌挂回墙上','奖牌','jiangpai','荣誉','rongyu'],
    ['准备茶会','给朋友端上水果','苹果','pingguo','茶杯','chabei'],
    ['整理书架','把故事书放回原处','故事','gushi','书架','shujia'],
    ['种一棵树','给小树苗培土','树苗','shumiao','泥土','nitu'],
    ['合奏小曲','一起练习新乐曲','钢琴','gangqin','乐谱','yuepu']
  ]
  function host({root,log,students,resident,visitor,room,rooms,esc,day,save,render,invite}) {
    const panel=document.createElement('dialog')
    panel.className='houseLetter visitPanel'
    root.append(panel)
    const close=()=>panel.close()
    panel.onclose=()=>panel.remove()
    const [title,hint,a,first,b,second]=errands[room]
    const done=i=>log.visits?.[i]===day()
    panel.innerHTML=`<button class="closeLetter" aria-label="关闭">×</button>
      <strong>邀请同学来做客</strong>
      <div class="guestRow"><select aria-label="选择来客">${students.map((p,i)=>p===resident?'':`<option value="${i}" ${p===visitor?'selected':''}>${i+1} · ${esc(p.name)}　♥ ${points(p)}</option>`).join('')}</select>
      <button id="inviteFriend">${visitor?'换位同学':'邀请来玩'}</button>
      ${visitor?'<button id="endVisit">送客</button>':''}</div>
      <div class="errands">${rooms.map((name,i)=>`<button data-errand="${i}" aria-pressed="${i===room}">${name}<small>${done(i)?'✓ 已完成':errands[i][0]}</small></button>`).join('')}</div>
      <div class="writeWish">${visitor?`和${esc(visitor.name)}一起${hint}。${done(room)?'今天已完成，换间房继续吧！':`<br>${a} · ${b}<button id="visitKeys" aria-label="拼写委托词语"><em></em><mark></mark><span></span></button>`}`:'先邀请一位同学，再一起拼写房间里的词语。'}</div>
      <small>每间房每天首次完成得 5 币、1 滴水和 1 点友情。换同学不重复发奖。</small>`
    panel.querySelector('.closeLetter').onclick=close
    const select=panel.querySelector('select')
    panel.querySelector('#inviteFriend').onclick=()=>{close();invite(students[+select.value],room)}
    if(visitor) panel.querySelector('#endVisit').onclick=()=>{close();invite(null,room)}
    panel.querySelectorAll('[data-errand]').forEach(el=>el.onclick=()=>{close();invite(visitor || students[+select.value],+el.dataset.errand)})
    panel.showModal()
    const line=panel.querySelector('#visitKeys')
    if(!line) return
    const keys=first+second, attempt={}
    let pos=0
    function paint() {
      line.firstChild.textContent=keys.slice(0,pos)
      line.querySelector('mark').textContent=keys.charAt(pos)
      line.lastChild.textContent=keys.slice(pos+1)
    }
    paint()
    line.focus()
    Learning.cue()
    panel.onkeydown=e=>{
      if(e.repeat || e.ctrlKey || e.altKey || e.metaKey || e.isComposing || e.target===select || !/^[a-z]$/i.test(e.key) || pos>=keys.length) return
      e.preventDefault()
      const actual=e.key.toUpperCase(),target=keys[pos].toUpperCase()
      Learning.press({module:'campus',course:'visit',campus:true,actual,target,pos,attempt,hinted:true})
      line.classList.toggle('miss',actual!==target)
      if(actual!==target) return
      pos++
      paint()
      if(pos!==keys.length) return
      close()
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
    }
  }
  return {street,letter,points,wishes,host}
})()
