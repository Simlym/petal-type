'use strict'
const SchoolLife = (() => {
  const activities = [
    ['校园运动会','四棒往返，合作冲线','🏃'],
    ['校园小信使','帮老师送出一份包裹','✉️'],
    ['校园词语','每轮认识五个校园词','📚'],
    ['日常对话','读一读，接一句','💬'],
    ['校园故事','完成三章故事，收集星星','🌱'],
    ['错音复习','再练练容易按错的拼音','🎯'],
    ...Outings.list.map(a=>[a.title,a.caption,a.icon])
  ]
  const periods=[
    ['清晨','🌤️',[4,9]],
    ['上午','📚',[8,7,10]],
    ['午间','🍱',[13,12]],
    ['下午','🎪',[16,6,5]],
    ['放学后','🌇',[14,15]]
  ]
  const stickers = [
    ['🍓','草莓甜心',25],['🐳','蓝鲸邮局',40],['🌻','太阳花',50],
    ['🎈','气球派对',60],['🦄','独角兽',80],['🏰','云端城堡',100]
  ]
  const locations = ['教室','操场','图书馆','办公室','音乐教室','美术教室','体育馆','校门口','医务室','食堂']
  const objects = ['铅笔盒','作业本','橡皮','课本','水杯','跳绳','足球','画笔','书包','红领巾']
  const words = [...locations,...objects,'值日生','升旗','早读','课间','放学','同桌','讲台','黑板','窗户','拼音','朗读','练习','排队','铃声','校服','运动会','接力棒','终点','绿叶','花盆']
  const exchanges = [
    ['早上好！','早上好'],['今天谁值日？','我来值日'],['一起去操场吗？','好呀，一起去'],['你想玩什么？','我们跳绳吧'],
    ['我能借支笔吗？','给你'],['谢谢你！','不客气'],['我来擦黑板。','我来扫地'],['放学啦！','明天见'],
    ['一起看书吗？','去图书馆吧'],['你准备好了吗？','准备好了'],['快到终点啦！','加油'],['我的水杯呢？','在讲台上'],
    ['下课了！','休息一下吧'],['今天读什么？','读一首诗吧'],['老师来了。','老师好'],['今天星期几？','今天星期三']
  ]
  const chapters = [
    ['窗边的小种子','教室窗台上有一个空花盆。我们种点什么呢？',[
      ['先找一个能晒到太阳的地方。','窗台'],['把小小的种子放进土里。','种子'],['土有些干，给它喝点水吧！','浇水']]],
    ['第一片绿叶','几天后，泥土里冒出了一个绿色的小尖尖。',[
      ['快来看！泥土里有什么？','小芽'],['小芽长出了第一片……','绿叶'],['同桌也想看看，快邀请她。','一起看吧']]],
    ['花开的早晨','今天，值日生发现了一朵小花。',[
      ['花朵是什么颜色的？','粉红色'],['给花盆画一张小卡片吧。','画笔'],['把开花的好消息告诉大家！','我们的花开了']]]
  ]
  const clean = s=>s.replace(/[，。！？、]/g,'')
  // Common neutral tones that the bundled dictionary reads in isolation.
  const readings=new Map([
    ['饺子','jiǎo zi'],['橙子','chéng zi'],['葡萄','pú tao'],['毯子','tǎn zi'],
    ['谢谢您','xiè xie nín'],['星星','xīng xing']
  ])
  const phrases=new Set([...exchanges.map(pair=>pair[1]),'谢谢您','一起看吧','我们的花开了'])
  const phrase = name=>({name,py:readings.get(name) || pinyinPro.pinyin(clean(name))})
  const catalog = [...new Set([...words,...Cottage.words,...Outings.list.flatMap(a=>a.words),...exchanges.map(x=>x[1]),...chapters.flatMap(c=>c[2].map(x=>x[1]))])].map(phrase)
  const item = name=>catalog.find(q=>q.name===name)
  const reviewWords = [...new Map([...SchoolChinese.map(w=>({name:w.text,py:w.pinyin})),...catalog].map(q=>[q.name,q])).values()]
  const num = x=>Number.isSafeInteger(x)&&x>=0?x:0
  const day = (ago=0)=>{
    const d=new Date()
    d.setDate(d.getDate()-ago)
    return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
  }
  const rate = r=>PracticeStats.percent({attempts:num(r?.keys),correct:num(r?.keys)-num(r?.errors)})
  function open({data,root,campus,begin,esc,shuffle,letters,syllables,leave,saveClass}) {
    const people=data.people
    const students=people.filter(p=>p.role==='同学')
    const staff=people.filter(p=>p.role!=='同学')
    const save=()=>saveClass(data)
    const obj=x=>x && typeof x==='object' && !Array.isArray(x)?x:{}
    const log=data.life=obj(data.life)
    log.days=obj(log.days)
    log.practice=obj(log.practice)
    log.level=Math.min(3,num(log.level))
    log.step=num(log.step)%3
    if(log.level===3) log.step=0
    log.coins=num(log.coins)
    log.drops=num(log.drops)
    log.dropProgress=num(log.dropProgress)%3
    log.stickers=Array.isArray(log.stickers)?stickers.map((_,i)=>log.stickers[i]===true):[]
    const badge=()=>log.stickers[log.badge] && Number.isInteger(log.badge)?stickers[log.badge][0]:''
    let chapter=0, mode, queue, lines, actor, mistakes, round, startAt, reward, parcel, outing
    const nameOf=n=>activities[n-6][0]
    const choose=list=>list[Math.floor(Math.random()*list.length)]
    function today() {
      const key=day()
      if(!log.days[key]) {
        for(const d of Object.keys(log.days)) if(d<day(29)) delete log.days[d]
      }
      return log.days[key]=obj(log.days[key])
    }
    function record(key,amount=1) {
      const r=today()
      r[key]=num(r[key])+amount
    }
    function practice(q) {
      // Name data follows the person when seats change and is removed with the roster entry.
      if(people.includes(q)) return q.practice=obj(q.practice)
      return log.practice[q.name]=obj(log.practice[q.name])
    }
    function studyItem(q) {
      return {text:people.includes(q)?'':q.name,keys:letters(q.py).toUpperCase(),pinyin:q.py}
    }
    const rank=q=>Learning.wordScore(studyItem(q))
    function pending() {
      return [...people,...reviewWords].filter(q=>{
        const legacy=people.includes(q)?q.practice:log.practice[q.name]
        return Learning.wordPriority(studyItem(q)) ?? num(legacy?.weight)
      }).sort((a,b)=>rank(b)-rank(a))
    }
    function reset() { mistakes=new Set() }
    reset()
    function homeworkHistory(course) {
      const records=log.homework=obj(log.homework)
      return records[course]=obj(records[course])
    }
    function press(q,pos,correct) {
      record('keys')
      if(round) round.keys++
      if(correct) return save()
      record('errors')
      if(round) round.errors++
      if(!q) return save()
      let end=0
      const sound=syllables(q).find(s=>(end+=s.length)>pos)
      const r=practice(q)
      r.sound=sound || letters(q.py)
      if(!mistakes.has(q)) r.weight=Math.floor((Learning.wordPriority(studyItem(q)) ?? 4)/2)
      mistakes.add(q)
      save()
    }
    function earn(amount) {
      log.coins+=amount
      if(round) round.earned+=amount
      record('earned',amount)
    }
    function complete(q,last=false,daily=false,activity=mode,initials=false) {
      record('finished')
      if(q && !initials && !mistakes.has(q)) {
        const r=practice(q)
        const score=Learning.wordPriority(studyItem(q))
        r.weight=score===undefined ? Math.max(0,num(r.weight)-1) : Math.floor(score/2)
      }
      reset()
      log.dropProgress=(log.dropProgress+1)%3
      const drops=Number(log.dropProgress===0)+Number(last)
      log.drops+=drops
      if(round) round.drops+=drops
      if(last) {
        const i=periods.findIndex(([, ,choices])=>choices.includes(activity))
        if(i>=0) {
          const r=today()
          r.periods=obj(r.periods)
          r.periods[i]=activity
        }
      }
      const firstTask=daily && !today().taskBonus
      if(firstTask) today().taskBonus=true
      const amount=(people.includes(q)?2:phrases.has(q?.name)?5:3)
        +(last?20:0)+(firstTask?50:0)
      earn(amount)
      return '校园币 +'+amount+(drops?' · 水滴 +'+drops:'')
    }
    function stop() { stepTimer.clear();round=null;reset() }
    function header(title,id) {
      return `<div class="classTabs campusBar lifeBar"><button id="campusHome">‹ 地图</button>
        ${id==null?`<strong>${title}</strong>`:campus.sceneTabs(id,title)}<button id="wallet" title="校园币 · 贴纸收藏册">🪙 ${log.coins} · 收藏册</button><button id="lifeHome">活动目录</button><button id="lifeReport">家长报告</button></div>`
    }
    function bind() {
      campus.bindTabs()
      $('#campusHome').onclick=campus.map
      $('#wallet').onclick=album
      $('#lifeHome').onclick=hub
      $('#lifeReport').onclick=report
      if($('#dayPlan')) $('#dayPlan').onclick=schedule
      root.querySelectorAll('[data-life]').forEach(b=>b.onclick=()=>begin(+b.dataset.life))
    }
    function itinerary() {
      const done=log.days[day()]?.periods
      const marks=periods.map(([, ,choices],i)=>choices.includes(done?.[i])?done[i]:null)
      const count=marks.filter(Boolean).length
      return {marks,count,next:marks.indexOf(null),label:'校园的一天　'+count+' / '+periods.length}
    }
    function schedule() {
      leave()
      const {marks,count,next}=itinerary()
      const title=n=>n===4?'早安打招呼':n===5?'操场找朋友':nameOf(n)
      root.innerHTML=header('校园的一天')+`<div class="lifeHub schoolDay daylight${count}">
        <div class="lifeWelcome"><strong>${next<0?'今天的旅程完成啦！':'每站任选一项，玩完一轮就能点亮'}</strong>
          <span>${Cottage.current(log)[0]}　${count} / ${periods.length} 站</span></div>
        <div class="route">${periods.map(([name,icon,choices],i)=>`<div class="${marks[i]?'visited':i===next?'upNext':''}">
          <span>${icon}</span><strong>${name}</strong>
          ${choices.map(n=>`<button data-life="${n}" class="${marks[i]===n?'chosenTrip':''}">${title(n)}</button>`).join('')}
          <b>${marks[i]?'✓ 已点亮':i===next?'下一站':'自由选择'}</b>
        </div>`).join('')}</div>
        <div class="dayNote">今天拼完了 ${num(log.days[day()]?.finished)} 项，赚到 ${num(log.days[day()]?.earned)} 枚校园币。随时可以休息，明天再出发！</div>
        </div>`
      bind()
    }
    function album() {
      leave()
      root.innerHTML=header('贴纸收藏册')+`<div class="lifeHub album">
        <div class="lifeWelcome"><strong>给小屋的相框换张贴纸</strong><span id="albumCount"></span></div>
        <div class="albumBody">
          <div class="albumPreview">${Cottage.preview(log,badge())}
            <div><strong role="status"></strong><button id="visitRoom">去成长小屋 ›</button></div>
          </div>
          <div class="lifeCards">${stickers.map(([icon,name],i)=>`
            <button data-sticker="${i}"><span>${icon}</span><strong>${name}</strong><small></small></button>`).join('')}</div>
        </div>
        <small>拼姓名 +2，词语 +3，短句 +5，完成一轮 +20。每天首个星星任务 +50，故事每章首次完成 +100。</small>
        </div>`
      bind()
      $('#visitRoom').onclick=cottage
      const cards=root.querySelectorAll('[data-sticker]')
      const frame=$('.album .wallSticker')
      function refresh(message) {
        $('#albumCount').textContent='已收藏 '+log.stickers.filter(Boolean).length+' / '+stickers.length
        $('#wallet').textContent='🪙 '+log.coins+' · 收藏册'
        $('.albumPreview strong').textContent=message
        frame.textContent=badge()||'🌷'
        cards.forEach((card,i)=>{
          const owned=log.stickers[i], active=owned && log.badge===i
          const cost=stickers[i][2]
          card.disabled=!owned && log.coins<cost
          card.classList.toggle('owned',!!owned)
          card.setAttribute('aria-pressed',String(!!active))
          card.querySelector('small').textContent=active?'✓ 已贴上 · 取下':owned?(badge()?'换上':'贴上'):
            card.disabled?'还差 '+(cost-log.coins)+' 币':cost+' 币兑换并贴上'
        })
      }
      refresh(badge()?'已贴上「'+stickers[log.badge][1]+'」':'当前是默认小花')
      cards.forEach((card,i)=>card.onclick=()=>{
        const [,name,cost]=stickers[i]
        const purchase=!log.stickers[i]
        if(purchase) {
          if(log.coins<cost) return
          log.coins-=cost
          log.stickers[i]=true
        }
        log.badge=!purchase && log.badge===i?null:i
        save()
        refresh(log.badge===null?'已取下，恢复默认小花':(purchase?'−'+cost+' 币 · ':'')+'已贴上「'+name+'」')
        if(!matchMedia('(prefers-reduced-motion: reduce)').matches)
          frame.animate([{transform:'scale(.6)'},{transform:'scale(1.6) rotate(-10deg)'},{transform:'scale(1)'}],480)
      })
    }
    function hub() {
      leave()
      stop()
      root.innerHTML=header('校园生活')+`<div class="lifeHub activityGrid">
        <div class="lifeWelcome"><strong>${badge()} ${esc(data.group)} · 今天去哪儿？</strong><span>故事 ${log.level} / 3　待复习 ${pending().length} 项</span><button id="dayPlan">${itinerary().label} ›</button></div>
        <div class="directory">${campus.directory()}</div></div>`
      bind()
      campus.bindTrips()
    }
    const homeOptions={communityName:Community.nameOf(data),log,shuffle,root,header,bind,leave,save,badge,students,esc,begin,letters,day,manage:campus.manage,
      returnDistrict:streetPosition=>campus.map({streetPosition})}
    const cottage=()=>Cottage.open(homeOptions)
    const district=view=>Cottage.neighborhood(homeOptions,view)
    function report() {
      leave()
      stop()
      const days=Array.from({length:7},(_,i)=>day(6-i))
      const total=k=>days.reduce((sum,d)=>sum+num(log.days[d]?.[k]),0)
      const max=Math.max(1,...days.map(d=>num(log.days[d]?.keys)))
      const weak=pending()
      root.innerHTML=header('家长报告 · 近七天')+`<div class="lifeReport">
        <div class="lifeNumbers">${[['按键次数',total('keys')],['按键准确率',rate({keys:total('keys'),errors:total('errors')})],['完成练习项',total('finished')],['接力完赛',total('races')]].map(([k,v])=>`<div>${k}<b>${v}</b></div>`).join('')}</div>
        <div class="lifeColumns"><div><strong>每天按键次数</strong>
          <div class="lifeChart">${days.map(d=>{
            const n=num(log.days[d]?.keys)
            return `<div><b>${n}</b><i style="height:${n/max*66}%"></i>${d===day()?'今天':d.slice(5)}</div>`
          }).join('')}</div></div><div><strong>待复习 · ${weak.length} 项</strong>
          <div class="weakList">${weak.slice(0,5).map(q=>`<div>${esc(q.name)} <b>${esc(String(practice(q).sound||''))}</b></div>`).join('')||'暂时没有待复习的内容。'}</div>
          <button data-life="11">去复习</button></div></div>
        <small><button id="campusParents">家长中心 ›</button> 仅统计升级后的校园练习。准确率按正确输入键占比计算，重复练习也计入。待复习列出容易按错的目标音节，不能据此判断发音。数据保存在本机。</small></div>`
      bind()
      $('#campusParents').onclick=ParentReport.open
    }
    function story() {
      leave()
      stop()
      root.innerHTML=header('',10)+`<div class="lifeHub storyHub">
        <div class="lifeWelcome"><strong>我们的小花园 · 一颗种子，三段故事</strong><span>每章首次完成 +1 ★</span></div>
        <div class="lifeCards">${chapters.map(([title,intro],i)=>`<button data-chapter="${i}" ${i>log.level?'disabled':''}>
          <span>${['🪴','🌱','🌸'][i]}</span><strong>第${i+1}章 · ${title}</strong><small>${intro}</small>
          <b>${i<log.level?'已完成 · 重温':i===log.level?'继续故事 '+log.step+' / 3':'完成上一章解锁'}</b></button>`).join('')}</div></div>`
      bind()
      root.querySelectorAll('[data-chapter]').forEach(b=>b.onclick=()=>begin(10,+b.dataset.chapter))
    }
    function options(n,activity) {
      const cards=activity.options(log,num)
      const tip=typeof activity.tip==='function'?activity.tip(cards):activity.tip
      root.innerHTML=header('',n)+`<div class="lifeHub storyHub outingChoices ${activity.theme||''}">
        <div class="lifeWelcome"><strong>${activity.prompt}</strong><span>${tip}</span></div>
        <div class="lifeCards">${cards.map(({icon,title,caption,progress,action},i)=>`<button data-option="${i}">
          <span>${icon}</span><strong>${title}</strong><small>${caption}</small><b>${progress}</b>
          ${action?`<em data-key="${i+1}">${action} ›</em>`:''}</button>`).join('')}</div></div>`
      bind()
      root.querySelectorAll('[data-option]').forEach(b=>b.onclick=()=>begin(n,+b.dataset.option))
    }
    function prepare(n,c,level) {
      mode=n
      if(n===10 && c==null) {story();return null}
      const activity=Outings.list[n-12]
      if(activity?.options && c==null) {options(n,activity);return null}
      chapter=c
      startAt=0
      lines=[]
      reward=''
      actor=choose(students)||choose(people)||{face:0}
      round={keys:0,errors:0,earned:0,drops:0}
      outing=null
      if(activity) {
        outing=activity.start({log,num,choose,shuffle,students,item,esc,choice:c,level})
        queue=outing.queue
      } else if(n===6) {
        const team=Learning.prefer(shuffle(students.slice()),rank,2)
        queue=team.length?Array.from({length:4},(_,i)=>team[i%team.length]):[]
      } else if(n===7) {
        const route=choose([['课本','图书馆'],['足球','操场'],['画笔','美术教室'],['作业本','办公室'],['跳绳','体育馆']])
        parcel=route[0]
        actor=choose(staff)||actor
        queue=[item(parcel),item(route[1]),actor]
        lines=['帮我找到要送的物品。','包裹收好了！送到哪里呢？','到了！打出收件人的姓名。']
        if(!people.length) queue=[]
      } else if(n===8) {
        queue=[choose(Cottage.current(log)[2]),...Learning.prefer(shuffle(words.slice()),w=>rank(item(w)),2).slice(0,4)].map(item)
      } else if(n===9) {
        const chats=Learning.prefer(shuffle(exchanges.slice()),x=>rank(item(x[1])),2).slice(0,4)
        queue=chats.map(x=>item(x[1]))
        lines=chats.map(x=>x[0])
      } else if(n===10) {
        startAt=chapter===log.level?log.step:0
        const scenes=chapters[chapter][2].slice(startAt)
        queue=scenes.map(x=>item(x[1]))
        lines=scenes.map(x=>x[0])
      } else {
        queue=pending().slice(0,5)
        // Reinforce the same sound in another word, without marking it as a mistake.
        const sounds=new Set(queue.map(q=>practice(q).sound))
        const related=shuffle(catalog.filter(q=>!queue.includes(q) && q.py.split(' ').some(s=>sounds.has(letters(s)))))
        if(queue.length && queue.length<5 && related.length) queue.push(related[0])
      }
      return queue
    }
    function draw(i,prompt,summary) {
      const q=queue[i]
      const title=mode===10?chapters[chapter][0]:nameOf(mode)
      root.innerHTML=header(q?(startAt+i+1)+' / '+(startAt+queue.length):'',mode)+
        '<div class="lifeScene scene'+mode+'"></div><div class="classPrompt lifePrompt"></div>'
      bind()
      const scene=$('.lifeScene'), panel=$('.lifePrompt')
      if(!q) {
        const empty=!queue.length
        const message=empty?(mode===11?'没有待复习的内容啦！':'请先在班级名单中添加同学。'):
          outing?outing.result():['四棒接力成功！','包裹送到啦！','校园词语练完啦！','对话完成！','这一章读完啦！','复习完成！'][mode-6]
        const details=summary || (empty?'':`<div>${reward}　校园币 +${round.earned}　准确率 ${rate(round)}</div>
          <small>💧 水滴 +${round.drops} · 可在「我的花园」浇花</small>`)
        scene.innerHTML=`<div class="lifeResult"><span>${outing?.souvenir?.() || (empty?'🌼':mode===6?'🏆':'🎉')}</span><strong>${message}</strong>${details}</div>`
        panel.innerHTML=`<button id="goLife">活动目录</button><button id="dayPlan">${itinerary().label}</button>${empty?mode===11?'<button data-life="8">练校园词语</button>':'<button id="openRoster">管理名单</button>':
          `<button data-life="${mode}">${mode===10?'故事目录':mode===11?'查看待练项':Outings.list[mode-12]?.options?'再选一次':'再来一轮'}</button>`}`
        if(outing?.souvenir) {
          panel.querySelector('[data-life]').textContent=mode===14?'换个伙伴':'换个摊位'
          const replay=document.createElement('button')
          replay.className='outingReplay'
          replay.textContent=mode===14?'再陪它玩':'再玩一轮'
          replay.onclick=()=>begin(mode,chapter)
          panel.append(replay)
        }
        bind()
        $('#goLife').onclick=hub
        if($('#openRoster')) $('#openRoster').onclick=campus.manage
        return
      }
      if(outing) {
        scene.innerHTML=outing.draw(i)
        outing.bind?.(scene)
        if(outing.puzzle) return outing.puzzle(i,panel,prompt)
      } else if(mode===6) {
        scene.classList.toggle('returnLeg',i%2===1)
        const next=queue[i+1]
        scene.innerHTML=`<div class="relayTeam">${queue.map((runner,j)=>`<span class="${j===i?'activeLeg':''}">${j<i?'✓':j+1+'棒'}　${esc(runner.name)}</span>`).join('')}</div>
          <div class="finishLine ${next?'exchange':'finishTape'}"></div>
          ${next?`<div class="nextRunner" ${state.animate?'data-motion="wave"':''}>${Characters.draw(next,true)}<small>下一棒</small></div>`:''}
          <div class="runner">${Characters.draw(q,true)}</div>
          <strong class="meters"></strong>`
        const grip=scene.querySelector(i%2?'.runner .near .forearm':'.runner .far .forearm')
        grip.insertAdjacentHTML('afterbegin',`<g class="baton">
          <g transform="rotate(-24 18 110)">
            <rect x="15.5" y="91" width="5" height="25" rx="2.5" fill="#ef4e3c" stroke="#a83428"/>
            <path d="M16 95H20M16 99H20" stroke="#fff1cd" stroke-width="2"/>
          </g></g>`)
      } else {
        const person=people.includes(q)?q:actor
        const sound=mode===11 && num(practice(q).weight)?esc(String(practice(q).sound||'')):''
        const text=mode===8?(i?'读一读，再打出词语的拼音。':Cottage.current(log)[0]+' · 季节词语'):mode===11?(sound?'这次留意「'+sound+'」的拼法。':'换个词，再练一次相同的音节。'):lines[i]
        scene.innerHTML=`<div class="lifePerson">${Characters.draw(person,true)}</div>
          <div class="lifeCard"><small>${mode===7?'寄送单 · '+parcel:mode===9?esc(actor.name||'同学')+' 说':title}</small>
          <strong>${text}</strong><div>${mode===9?'我说　':''}${esc(q.name)}</div>
          <div class="lifeTrail">${(mode===7?['取件','送达','签收']:queue.map((_,j)=>j+1+startAt)).map((label,j)=>`<b class="${j<=i?'reached':''}">${j<i?'✓':label}</b>`).join('')}</div></div>
          ${mode===7?'<div class="parcel">📦</div>':''}
          ${mode===10?`<div class="storyPlant">${['🪴','🌱','🌸'][chapter]}</div>`:''}`
      }
      prompt()
    }
    const stepTimer=Playground.clock()
    function move(i,pos,length) {
      if(outing?.move) return outing.move(i,pos/length)
      if(mode!==6 || !$('.runner')) return
      const m=Math.floor(100*pos/length)
      const runner=$('.runner')
      runner.style.left=(i%2?90-m*.81:9+m*.81)+'%'
      const teammate=$('.nextRunner')
      if(teammate && state.animate) teammate.dataset.motion=m>=70?'run':'wave'
      $('.meters').textContent=(i*100+m)+' / 400 米'
      if(!pos) {
        stepTimer.clear()
        delete runner.dataset.step
        delete runner.dataset.motion
      } else if(state.animate && runner.dataset.step!==String(pos)) {
        runner.dataset.step=pos
        runner.dataset.motion='run'
        stepTimer.start(()=>delete runner.dataset.motion,480)
      }
    }
    function success(i) {
      const last=i===queue.length-1
      if(mode===10 && chapter===log.level) {
        log.step++
        if(last) {
          log.level++
          log.step=0
          data.stars=num(data.stars)+1
          earn(100)
          reward='首次通关 +1 ★'
        }
      }
      const feedback=outing?.success(i)
      if(mode===6 && last) record('races')
      $('#wallet').textContent='🪙 '+log.coins+' · 收藏册'
      $('.lifeScene').classList.add('lifeDone')
      $('.spelling small').textContent=mode===6?(last?'冲线啦！':'交棒给 '+queue[i+1].name+'！'):feedback||reward||'拼对啦！'
      save()
    }
    return {homeworkHistory,save,hub,report,schedule,itinerary,album,cottage,district,activity:id=>activities[id-6],prepare,draw,press,complete,move,success,stop,freezeRunner:stepTimer.freeze}
  }
  return {open}
})()
