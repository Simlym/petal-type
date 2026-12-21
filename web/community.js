'use strict'
// Classmates carry their own home in the roster, just like outfits and practice.
// Street numbers are for navigation only. They can change when seats change.
const Community = (() => {
  const wishes=[
    ['sunflower','xiang ri kui pen zai'],['books','gu shi shu'],['drum','xiao gu'],
    ['scope','xing kong wang yuan jing'],['bowl','xiao yu shi wan'],['can','chu ju shui hu']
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
        if(p.resident) return `<button data-visit="${n}" title="回到我的小屋">
          ${Characters.draw(p,true)}<span><b>${n+1} · ${esc(p.name)}</b><em>我</em>回家</span></button>`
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
    root.querySelectorAll('[data-visit]').forEach(el=>el.onclick=()=>{
      const person=students[+el.dataset.visit]
      visit(person.resident?null:person,page)
    })
  }

  function spelling(panel,course,entries,finish) {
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

  function letter({root,owner,log,day,esc,save,render,flowers,items,types,sprite,buy}) {
    const home=owner.home, i=types.indexOf(home.wish)
    const [title,cost]=items[i]
    const complete=home.taskDay===day()
    const sent=home.pieces.some(p=>p.type===home.wish)
    const choices=flowers.filter(f=>f.key!==home.windowFlower)
    const card=document.createElement('dialog')
    card.className='houseLetter'
    card.innerHTML=`<button class="closeLetter" aria-label="关闭">×</button>
      <strong>${esc(owner.name)}的心愿 · ${rank(owner)} ♥ ${points(owner)}</strong>
      <div class="wishArt">${sprite(i)}</div>
      <b>${sent?'谢谢你送我的':'我想要'}${title}！</b>
      <button id="wishBuy" ${sent||cost>log.coins?'disabled':''}>${sent?'心愿已实现':cost>log.coins?'还差 '+(cost-log.coins)+' 币':'试摆并送出 · '+cost+' 币'}</button>
      ${complete?'<div class="writeWish">今天的心愿卡已写好，明天再来吧！</div>':`<div class="classPrompt" id="writeCard"></div>
        <small>写好心愿卡可得 5 校园币和 1 点友情</small>`}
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
  return {street,letter,points,wishes,host,taskName,task}
})()
