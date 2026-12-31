'use strict'
const Classmates=(()=>{
  const traits=['活泼度','主动性','专注力','热心度','好奇心','竞争意识','社交意愿','责任感','幽默感']
  const skills=['语文','数学','英语','打字','体育','音乐','美术','科学','生活']
  const activityNames=['','语文','数学','英语','运动','乐器','午餐']
  const activityWords={
    4:[['跑步','paobu'],['跳绳','tiaosheng'],['足球','zuqiu'],['接力','jieli'],['篮球','lanqiu']],
    5:[['钢琴','gangqin'],['小提琴','xiaotiqin'],['架子鼓','jiazigu'],['长笛','changdi'],['吉他','jita']],
    6:[['米饭','mifan'],['青菜','qingcai'],['鸡蛋','jidan'],['牛奶','niunai'],['豆腐','doufu']]
  }
  const bonds=['友好度','默契度','信任度','竞争度','学习互助','玩伴值','熟悉度']
  const hobbies=['阅读','运动','音乐','绘画','科学','种植']
  const gifts=['小猫贴纸','彩色铅笔','星星卡片','向日葵']
  const types=['活泼开朗','积极主动','安静认真','热心助人','充满好奇','喜欢挑战','喜欢交友','认真负责','幽默风趣']
  const levels=['初次认识','普通同学','熟悉同学','好朋友','亲密好友','最佳伙伴']
  const level=n=>levels[[10,30,50,70,90,101].findIndex(v=>n<v)]
  const random=(min,max)=>min+Math.floor(Math.random()*(max-min+1))
  const score=n=>Number.isInteger(n) && n>=0 && n<=100
  const pair=(a,b)=>[a.schoolId,b.schoolId].sort().join(':')
  const initial=()=>({values:[10,0,0,0,0,0,0],history:[]})
  const fresh=()=>({values:Array.from({length:18},()=>random(30,90)),locks:[],grow:true,
    hobby:random(0,5),gift:random(0,3),job:'',birthday:''})
  function validProfile(n) {
    return n && Array.isArray(n.values) && n.values.length===18 && n.values.every(score) &&
      Array.isArray(n.locks) && n.locks.every(v=>Number.isInteger(v)&&v>=0&&v<18) &&
      Number.isInteger(n.hobby) && hobbies[n.hobby] && Number.isInteger(n.gift) && gifts[n.gift] &&
      typeof n.job==='string' && typeof n.birthday==='string'
  }
  function prepare(data) {
    const before=JSON.stringify([data.people,data.friendships])
    const ids=new Set()
    for(const p of data.people.filter(p=>p.role==='同学')){
      if(typeof p.schoolId!=='string' || !/^[a-z0-9-]{8,60}$/.test(p.schoolId) || ids.has(p.schoolId))
        p.schoolId=Array.from(crypto.getRandomValues(new Uint32Array(4)),v=>v.toString(36)).join('-')
      ids.add(p.schoolId)
      if(!validProfile(p.npc)) p.npc=fresh()
    }
    data.friendships=Object.fromEntries(Object.entries(data.friendships||{}).filter(([key,r])=>{
      const [a,b,...rest]=key.split(':')
      return !rest.length && ids.has(a) && ids.has(b) && a<b && Array.isArray(r?.values) &&
        r.values.length===7 && r.values.every(score) && Array.isArray(r.history) &&
        r.history.length<=12 && r.history.every(v=>typeof v==='string' && v.length<=120)
    }))
    return before!==JSON.stringify([data.people,data.friendships])
  }
  function connect(data,a,b,message,deltas) {
    const key=pair(a,b),previous=data.friendships[key]||initial()
    data.friendships[key]={
      values:previous.values.map((v,i)=>Math.min(100,v+(deltas[i]||0))),
      history:[SchoolTime.now().toLocaleDateString('zh-CN')+' · '+message,...previous.history].slice(0,12)
    }
  }
  function create({data,root,isNew,schedule,saveClass,esc,shuffle,visit,neighbor,go}) {
    const students=data.people.filter(p=>p.role==='同学')
    const me=students.find(p=>p.resident)
    const relation=(p,a=me)=>data.friendships[pair(a,p)]||initial()
    const labels=p=>types.map((t,i)=>[t,p.npc.values[i]]).sort((a,b)=>b[1]-a[1]).slice(0,2).map(v=>v[0]).join(' · ')
    const locations=['教学楼','音乐教室','操场','食堂','图书馆','校门口','成长小屋','花园']
    const leisure=s=>['课间','周末自由活动','自由活动','社团活动'].includes(s.name)
    function status(p,s=schedule.current()) {
      const d=SchoolTime.now(),hour=d.getHours(),v=p.npc.values
      const free=leisure(s)
      let place=s.place
      if(free) place=v[0]>=80?2:v[0]<=40?4:[4,2,1,0,4,7][p.npc.hobby]
      else if(!s.inSchool) place=6
      const energy=Math.max(15,95-(hour%6)*9+(s.name==='午休'?5:0))
      const hunger=90-(hour<12?Math.max(0,hour-7):hour<18?hour-12:hour-18)*12
      const interest=s.game?v[8+s.game]:v[4]
      const focus=Math.round((v[2]+energy+interest)/3)
      const action=place===6?'在家休息':free?['课间聊天','练琴','运动','吃饭','阅读','散步','休息','照顾花草'][place]:s.name
      return {place,action,energy,hunger,interest,focus,mood:energy<55?'有点累':relation(p).values[0]>=50?'很开心':'轻松'}
    }
    const chance=(p,n)=>(status(p).focus+3*p.npc.values[8+n])/4
    let timer,liveQuestion
    function takeQuestion(){
      const current=schedule.current(),q=liveQuestion
      liveQuestion=null
      if(q && q.key===current.key && q.game===current.game) return q.batch
    }
    function stop(){liveQuestion=null;clearInterval(timer);root.querySelector('dialog.palBook')?.remove()}
    function attach(host,room=false,callPupil) {
      // Changing the camera or the active role should not draw another question.
      let carried=room && takeQuestion()
      stop()
      if(!me) return
      const peers=students.filter(p=>p!==me)
      if(!room) {
        if(peers.length) attachWalkers(host,peers)
        return
      }
      const book=document.createElement('button')
      book.className='openPals'
      book.textContent='同学录'
      book.onclick=()=>open()
      host.append(book)
      const seats=[...host.querySelectorAll('.pupil[data-index]')]
      const teacher=data.people.find(p=>p.role==='老师')
      const mine=seats.find(el=>data.people[el.dataset.index]===me)
      mine?.classList.add('myDesk')
      if(!peers.length || host.classList.contains('atRecess')) return
      const call=document.createElement('button')
      call.className='palCall'
      call.hidden=true
      host.append(call)
      const durations=[10,8,8]
      let speaker,batch,snapshot,step=0,left=0
      function updateTimer(){
        const countdown=call.querySelector('time')
        if(!countdown) return
        const seconds=left+(step%3===1?durations[1]:0)
        countdown.textContent=seconds+' 秒'
        countdown.style.setProperty('--remaining',seconds/(durations[0]+durations[1]))
      }
      function tick(){
        if(!host.isConnected || document.hidden || root.querySelector('dialog[open]')) return
        const s=schedule.current()
        if(!s.inSchool) {
          liveQuestion=null
          snapshot=null
          return
        }
        const lesson=s.game
        if(snapshot!==s.key+':'+lesson || (lesson && step%3 && !liveQuestion)) step=0
        else if(--left>0) {
          updateTimer()
          return
        }
        const phase=step++%3
        left=lesson?durations[phase]:4
        if(!phase) {
          snapshot=s.key+':'+lesson
          const pool=lesson?seats.filter(el=>!el.querySelector('.eventToken,.pupilNote'))
            .map(el=>data.people[el.dataset.index]).filter(p=>p!==me && p.role==='同学') : peers
          const weight=p=>random(0,100)+p.npc.values[1]+(lesson?status(p).focus:p.npc.values[6]+relation(p).values[0])
          speaker=(pool.length?pool:peers).map(p=>[p,weight(p)]).sort((a,b)=>b[1]-a[1])[0][0]
          batch=lesson && !data.life.noEvents?(carried||SchoolQuiz.classroom(lesson,shuffle)):null
          carried=null
          liveQuestion=batch?{key:s.key,game:lesson,batch}:null
        }
        host.querySelectorAll('.palBubble').forEach(el=>el.remove())
        if(data.life.noEvents){call.hidden=true;return}
        const p=speaker,v=p.npc.values
        let caption,mark
        call.removeAttribute('data-stage')
        if(lesson){
          const [,answer,,item]=batch[0]
          const {task,word}=SchoolQuiz.boardQuestion(lesson,batch[0])
          if(phase===2) liveQuestion=null
          const correct=phase===2 && random(1,100)<=chance(p,s.game)
          const reply=phase===2 && !correct?SchoolQuiz.distractor(lesson,answer,item):answer
          const student=host.dataset.role==='学生'
          const called=student && step%9===8
          const stage=['ask',called?'called':'hand',correct?'right':'retry'][phase]
          const face=phase===0?(host.classList.contains('fromFront')?teacher:null):called?me:p
          const label=['老师提问',called?'请回答':'举手了','回答'][phase]
          const who=phase===0?label:face.name+' '+label
          const hint=student && phase!==2
          const verdict=correct?'答对了':reply?'答错了':'没答出'
          const note=phase===2 && lesson===1 && SchoolQuiz.confusion(item)?.note
          caption=who+'，'+task+' '+word+(phase===2?'，'+verdict+' '+(reply||'')+(correct?'':'，正解 '+answer):hint?'，点击或按空格举手':'')
          call.dataset.stage=stage
          // One sound per board change, never on the one-second countdown.
          if(host.dataset.role==='老师')
            audio.cue(['classAsk','handUp',correct?'classReply':'classThink'][phase])
          const action=student?'空格举手':host.dataset.role==='老师'?'课堂提问':'查看同学'
          call.innerHTML=SchoolQuiz.boardContent({face,who,hand:stage==='hand',task:note||task,word},esc)+
            (phase===2?`<div class="boardResult" style="--letters:${Math.max(reply?.length||0,answer.length)}">
              <b>${correct?'✓':reply?'✕':'?'} ${verdict}</b>
              ${!correct && reply?'<del>'+esc(reply)+'</del>':''}
              <strong>${correct?'':'<small>正解</small> '}${esc(answer)}</strong></div>`:
              `<div class="boardAction"><small>${student?SchoolQuiz.raisedHand:''}${action}</small><time></time></div>`)
          updateTimer()
          mark=phase===0?'•••':called?'!':phase===1?'':correct?'✓':'?'
          call.onclick=()=>{if(!callPupil?.(hint?me:p)) open(p,'学习')}
        } else {
          const bond=relation(p).values
          const invite=v[5]+bond[3]>v[3]+bond[1]?'比赛':v[4]+bond[2]>v[6]+bond[5]?'互助':'合作'
          caption=p.name+' 邀你'+invite+' ›'
          call.textContent=caption
          mark='👋'
          call.onclick=()=>open(p,invite)
        }
        call.hidden=false
        call.setAttribute('aria-label',caption)
        call.title=lesson?'':caption
        const active=call.dataset.stage==='called'?me:p
        const seat=seats.find(el=>data.people[el.dataset.index]===active)
        if(seat && !seat.querySelector('.eventToken')) {
          const bubble=document.createElement('span')
          bubble.className='palBubble'
          bubble.textContent=mark
          if(lesson) {
            bubble.dataset.stage=call.dataset.stage
            if(call.dataset.stage==='hand') bubble.innerHTML=SchoolQuiz.raisedHand
          }
          bubble.title=caption
          bubble.onclick=e=>{e.stopPropagation();open(active)}
          seat.append(bubble)
        }
      }
      tick()
      timer=setInterval(tick,1000)
    }
    function attachWalkers(host,peers) {
      const map=host.querySelector('.campusMap')
      // Follow the track, keeping the lower stretch clear of the playground button.
      const track=[[69,49],[70,43],[74,39],[79,36],[84,35],[89,36],
        [93,39],[94,45],[92,50],[87,46],[82,45],[77,46],[72,52]]
      const waiting=shuffle(peers.slice()),walkers=[]
      let seconds=0
      function clear(){
        for(const {person,el} of walkers){
          el.remove()
          waiting.push(person)
        }
        walkers.length=0
        seconds=0
      }
      function show(){
        const count=Math.min(peers.length,random(2,3))
        const first=waiting.shift()
        const buddy=waiting.findIndex(p=>relation(p,first).values[0]>=50)
        const team=[first]
        if(buddy>=0) team.push(...waiting.splice(buddy,1))
        team.push(...waiting.splice(0,count-team.length))
        const start=random(0,track.length-1)
        team.forEach((person,i)=>{
          const paired=buddy>=0 && i<2
          const el=document.createElement('button')
          el.type='button'
          el.className='palWalker'
          el.dataset.student=person.schoolId
          el.innerHTML=Characters.draw(person,true)
          el.title=person.name+' · 大课间 · 操场'+(paired?' · 结伴同行':'')
          el.setAttribute('aria-label',el.title)
          el.onclick=()=>open(person,null,null,el.title)
          map.append(el)
          const gap=paired?i:buddy>=0?7:Math.floor(i*track.length/count)
          walkers.push({person,el,paired,at:(start+gap)%track.length})
        })
      }
      function tick(){
        if(!host.isConnected || document.hidden) return
        const s=schedule.current()
        if(!s.inSchool || s.name!=='大课间'){
          if(walkers.length) clear()
          return
        }
        if(root.querySelector('dialog[open]')) return
        if(walkers.some(w=>w.el.matches(':focus-visible,:hover'))) return
        if(seconds===60){
          if(waiting.length) clear()
          seconds=0
        }
        if(!walkers.length) show()
        if(seconds%4===0){
          const walking=seconds%20!==0
          walkers.forEach((w,i)=>{
            const {el}=w
            if(walking) w.at=(w.at+1)%track.length
            const [x,y]=track[w.at]
            el.style.left=x+'%'
            el.style.top=y+'%'
            delete el.dataset.say
            if(!walking && seconds && i===(seconds/20-1)%walkers.length)
              el.dataset.say=w.paired?'一起走吧！':'嗨！👋'
            el.dataset.motion=el.dataset.say?'wave':walking?'run':'idle'
          })
        }
        seconds++
      }
      tick()
      timer=setInterval(tick,1000)
    }
    function open(person,invite,relay,notice='') {
      if(!me) return
      // An untouched sample class must not create a roster in a new player profile.
      if(isNew && saveClass(data)) isNew=false
      const box=document.createElement('dialog')
      box.className='palBook'
      box.setAttribute('aria-label','我的同学录')
      root.append(box)
      box.onclose=()=>box.remove()
      const find=s=>box.querySelector(s)
      const on=(s,fn)=>find(s).onclick=fn
      const avatar=p=>'<div class="palFace">'+Characters.draw(p)+'</div>'
      const name=p=>esc(p.name)+(students.some(q=>q!==p && q.name===p.name)?' · '+(students.indexOf(p)+1)+'号':'')
      const friend=p=>p===me?'我':level(relation(p).values[0])
      function show(title,content,back) {
        const album=find('.palGrid')
        if(album) albumTop=album.scrollTop
        box.innerHTML=`<header>${back?'<button id="palBack">‹ 返回</button>':''}<strong>${title}</strong><button id="palClose">关闭</button></header>
          ${content}<output role="status"></output>`
        if(back) on('#palBack',back)
        on('#palClose',()=>box.close())
        box.scrollTop=0
      }
      function commit(change,next){
        const previousEvent=data.life.roles?.festival
        const old=students.map(p=>structuredClone(p.npc)),links=structuredClone(data.friendships)
        change()
        if(saveClass(data)) return next()
        students.forEach((p,i)=>p.npc=old[i])
        if(previousEvent) data.life.roles.festival=previousEvent
        data.friendships=links
        find('output').textContent='本机保存失败，请检查存储空间'
      }
      const mate=neighbor()
      const categories=['综合',...skills]
      function standings(skill){
        const rows=students.map(p=>({p,score:skill?p.npc.values[8+skill]:
          p.npc.values.slice(9).reduce((sum,v)=>sum+v,0)})).sort((a,b)=>b.score-a.score)
        rows.forEach((row,i)=>{
          row.rank=i && rows[i-1].score===row.score?rows[i-1].rank:i+1
        })
        return rows
      }
      const mine=rows=>rows.find(row=>row.p===me)
      function board(skill,back){
        show('班级风云榜 · '+students.length+' 人',`
          <div class="palTools">${categories.map((label,i)=>`<button data-rank="${i}">${label}</button>`).join('')}</div>
          <p class="palStanding" aria-live="polite"></p>
          <small>综合分为九项能力之和 · 同分并列 · 仅代表游戏能力</small>
          <div class="palRankList" tabindex="0" role="region" aria-label="班级排名名单">
            <table class="palRanks"><thead><tr><th>名次</th><th>同学</th><th>能力值</th></tr></thead><tbody></tbody></table>
          </div>`,back)
        const buttons=box.querySelectorAll('[data-rank]')
        function select(i){
          find('.palRankList').scrollTop=0
          const rows=standings(i),self=mine(rows)
          buttons.forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.rank===i)))
          find('.palStanding').textContent=`我的${categories[i]}排名　 第 ${self.rank} 名 · ${self.score} / ${i?100:900} 分`
          find('tbody').innerHTML=rows.map(({p,score,rank})=>`
            <tr ${p===me?'class="palSelf"':''}><td>${rank}</td><td>${name(p)}${p===me?'（我）':''}</td><td>${score}</td></tr>`).join('')
        }
        buttons.forEach(b=>b.onclick=()=>select(+b.dataset.rank))
        select(skill)
      }
      let query='',mode=0,albumTop=0
      function list(){
        show(`我的同学录 <small>${students.length} 人</small>`,`
          <div class="palSearch">
            <input type="search" placeholder="搜索姓名" aria-label="搜索姓名">
            <div role="group" aria-label="筛选同学">${['全班','好友','同桌','共同回忆'].map((t,i)=>`<button data-filter="${i}">${t}</button>`).join('')}</div>
            <button id="palBoard"><span aria-hidden="true">🏆</span> 风云榜</button>
          </div><section class="palGrid" aria-label="同学相册"></section>`)
        find('#palClose').insertAdjacentHTML('beforebegin','<button id="palBatch" title="批量设置" aria-label="批量设置">⚙</button>')
        on('#palBoard',()=>board(0,list))
        const grid=find('.palGrid'),search=find('input'),tabs=box.querySelectorAll('[data-filter]')
        search.value=query
        const isFriend=p=>p!==me && relation(p).values[0]>=50
        function filter(){
          query=search.value
          tabs.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)))
          grid.innerHTML=[me,...students.filter(p=>p!==me)].filter(p=>p.name.includes(query.trim()) &&
            [true,isFriend(p),p===mate,relation(p).history.length][mode]).map(p=>{
              const badge=p===me?'我':p===mate?'同桌':isFriend(p)?'好友':''
              return `<button data-pal="${students.indexOf(p)}" title="${name(p)}">
                ${avatar(p)}<span>${name(p)}</span>${badge?`<small data-badge="${badge}">${badge}</small>`:''}</button>`
            }).join('')||'<p>没有符合条件的同学</p>'
          grid.scrollTop=0
          grid.querySelectorAll('button').forEach(b=>b.onclick=()=>card(students[b.dataset.pal]))
        }
        search.oninput=filter
        tabs.forEach((b,i)=>b.onclick=()=>{mode=i;filter()})
        on('#palBatch',batch)
        filter()
        grid.scrollTop=albumTop
      }
      function batch(){
        show('全班虚拟属性',`<p>只随机生成未锁定的数值，保留关系和回忆。</p>
          <form>能力范围 <input type="number" min="0" max="100" value="30" required> 至 <input type="number" min="0" max="100" value="90" required>
          <label><input type="checkbox"> 同时随机性格</label><button>确认应用到全班</button></form>`,list)
        find('form').onsubmit=e=>{
          e.preventDefault()
          const [a,b,all]=e.target.elements
          if(+a.value>+b.value) return find('output').textContent='最低值不能大于最高值'
          commit(()=>students.forEach(({npc:n})=>n.values=n.values.map((v,i)=>n.locks.includes(i)?v:i>=9?random(+a.value,+b.value):all.checked?random(20,95):v)),list)
        }
      }
      const stats=(keys,v)=>keys.map((key,i)=>`<label>${key}<meter min="0" max="100" value="${v[i]}"></meter> ${v[i]}</label>`).join('')
      function card(p,notice='',result=null){
        const self=p===me,n=p.npc,r=relation(p),s=status(p)
        const friends=students.filter(q=>q!==p && q!==me && (relation(q,p).history.length || relation(q,p).values[0]>=50 || q.npc.hobby===n.hobby))
          .sort((a,b)=>relation(b,p).values[0]-relation(a,p).values[0]).slice(0,4)
        const titles=['学习搭档','课间玩伴','竞赛伙伴'].filter((_,i)=>r.values[[4,5,3][i]]>=20)
        const action=(id,icon,label)=>`<button id="pal${id}"><span aria-hidden="true">${icon}</span>${label}</button>`
        show(`${name(p)} <small>${p===mate?'同桌 · ':''}${friend(p)}</small>`,`
          <section class="palHero palProfile">${avatar(p)}
            ${self?`<div><b>${labels(p)}</b><p>${locations[s.place]} · ${esc(s.action)}</p>
              <button id="palBoard">🏆 班级风云榜</button></div>`:`
            <div class="palActionsGrid">
              ${action('Chat','💬','聊天')}${action('Gift','🎁','送礼物')}
              ${action('Home','🏠','邀请做客')}${action('Go','📍','去'+locations[s.place])}
              ${action('Help','🤝','互助')}${action('Team','🧩','合作')}${action('Race','🏅','比赛')}
              ${students.length>=3?action('Group','🏃','三人接力'):''}
            </div>`}
          </section>
          <div class="palDetails">
          ${notice?`<p class="palNotice" role="status">${esc(notice)}</p>`:''}
          ${result?`<section class="palResult" role="status"><strong>我的排名</strong>
            ${result.changes.map(line=>`<div>${line}</div>`).join('')}
            <button id="palBoard">班级风云榜</button></section>`:''}
          ${self?'':`
          <details><summary>共同回忆 · ${r.history.length}</summary>${r.history.map(h=>'<p>'+esc(h)+'</p>').join('')||'<p>一起聊聊天，留下第一条回忆吧。</p>'}</details>
          <details><summary>我们的关系 <small>友好度 ${r.values[0]}</small></summary>${titles.join(' · ')}<div class="palStats">${stats(bonds,r.values)}</div></details>`}
          <details><summary>个人资料 <small>${hobbies[n.hobby]}</small></summary>
            <p>${esc(n.job)||'学生'} · ${labels(p)} · 喜欢${gifts[n.gift]} ${esc(n.birthday)}</p>
            <p>${locations[s.place]} · ${esc(s.action)} · ${s.mood}</p>
            <div class="palStats">${stats(['精力','饱腹','专注','兴趣'],[s.energy,s.hunger,s.focus,s.interest])}</div>
            ${self?'<p>可在个人档案里切换主角。</p>':''}</details>
          <details><summary>性格与能力</summary><p>虚拟游戏设定</p><div class="palStats">${stats([...traits,...skills],n.values)}</div></details>
          <details><summary>朋友圈</summary>${friends.map(q=>`<button data-peer="${students.indexOf(q)}">${name(q)} · ${relation(q,p).values[0]>=50?'好友':relation(q,p).history.length?'队友':'同好'}</button>`).join(' ')||'还没有结识同好'}</details>
          </div>`,list)
        find('#palClose').insertAdjacentHTML('beforebegin','<button id="palEdit" title="调整属性" aria-label="调整属性">⚙</button>')
        box.querySelectorAll('[data-peer]').forEach(b=>b.onclick=()=>card(students[b.dataset.peer]))
        on('#palEdit',()=>edit(p))
        if(result) on('#palBoard',()=>board(result.skill,()=>card(p,notice,result)))
        if(self) return on('#palBoard',()=>board(0,()=>card(p)))
        if(find('#palGroup')) on('#palGroup',()=>{
          const partner=friends[0]||students.find(q=>q!==me && q!==p)
          choose(p,'接力',partner)
        })
        on('#palGo',()=>{box.close();go(s.place)})
        on('#palHome',()=>{box.close();visit(p)})
        on('#palChat',()=>chat(p))
        on('#palGift',()=>gift(p))
        for(const [id,mode] of [['Help','互助'],['Team','合作'],['Race','比赛']]) on('#pal'+id,()=>choose(p,mode))
      }
      function edit(p){
        const n=structuredClone(p.npc),r=relation(p)
        const options=(items,value)=>items.map((t,i)=>`<option value="${i}" ${value===i?'selected':''}>${t}</option>`).join('')
        const inputs=(items,values,lock)=>items.map((t,i)=>`<label>${t}<input type="number" aria-label="${t}" min="0" max="100" required value="${values[i]}">
          ${lock?`<input type="checkbox" aria-label="锁定${t}" ${n.locks.includes(i)?'checked':''}>`:''}</label>`).join('')
        show('调整属性 · '+name(p),`<form><div class="palTools">
          <label>职务 <input id="palJob" maxlength="10" value="${esc(n.job)}"></label>
          <label>生日 <input id="palBirth" maxlength="5" placeholder="月-日" value="${esc(n.birthday)}"></label>
          <label>兴趣 <select id="palHobby">${options(hobbies,n.hobby)}</select></label>
          <label>喜欢 <select id="palLike">${options(gifts,n.gift)}</select></label></div>
          <h3>游戏设定 · 0～100，勾选锁定自动变化</h3>
          <div class="palTools"><select id="palType"><option value="">性格模板</option>${options(types,-1)}</select>
          <button type="button" id="palRandom">随机生成</button><button type="button" id="palReset">恢复均衡</button>
          <label><input type="checkbox" id="palGrow" ${n.grow?'checked':''}>自然成长</label></div>
          <div class="palStats" id="palValues">${inputs([...traits,...skills],n.values,true)}</div>
          ${p===me?'':'<h3>与我的关系</h3><div class="palStats" id="palLinks">'+inputs(bonds,r.values,false)+'</div>'}
          <button id="palSave">保存属性</button></form>`,()=>card(p))
        const fields=[...box.querySelectorAll('#palValues input[type=number]')]
        function fill(fn){fields.forEach((el,i)=>{if(!el.nextElementSibling.checked) el.value=fn(i)})}
        on('#palRandom',()=>fill(()=>random(30,90)))
        on('#palReset',()=>fill(()=>60))
        find('#palType').onchange=e=>{if(e.target.value!=='') fill(i=>i>=9?fields[i].value:i===+e.target.value?100:50)}
        find('form').onsubmit=e=>{
          e.preventDefault()
          n.values=fields.map(el=>+el.value)
          n.locks=fields.flatMap((el,i)=>el.nextElementSibling.checked?[i]:[])
          n.job=find('#palJob').value
          n.birthday=find('#palBirth').value
          n.hobby=+find('#palHobby').value
          n.gift=+find('#palLike').value
          n.grow=find('#palGrow').checked
          commit(()=>{
            p.npc=n
            if(p!==me) data.friendships[pair(me,p)]={...r,values:[...box.querySelectorAll('#palLinks input')].map(el=>+el.value)}
          },()=>card(p,'已保存游戏属性'))
        }
      }
      function reward(p,text,change,{skill,partner,eventRound,reaction='cheer'}={}){
        const before=skill && [skill,0].map(i=>mine(standings(i)))
        commit(()=>{
          if(eventRound && relay && partner){
            data.life.roles.festival={...data.life.roles.festival,finished:true,winner:me.name}
          }
          connect(data,me,p,text,change)
          if(partner){
            connect(data,me,partner,text,change)
            connect(data,p,partner,text,change)
          }
          if(skill) for(const q of [me,p,partner].filter(Boolean)){
            const i=8+skill,n=q.npc
            if(n.grow && !n.locks.includes(i)) n.values[i]=Math.min(100,n.values[i]+1)
          }
        },()=>{
          if(eventRound) relay.saved()
          const changes=skill && [skill,0].map((i,j)=>{
            const old=before[j],now=mine(standings(i)),delta=old.rank-now.rank
            const points=old.score===now.score?now.score:old.score+' → '+now.score
            const rank=delta?`第 ${old.rank} 名 → 第 ${now.rank} 名（${delta>0?'上升':'下降'} ${Math.abs(delta)} 名）`:`第 ${now.rank} 名（不变）`
            return `${categories[i]}　${points} 分 · ${rank}`
          })
          card(p,text+' · 友好度 '+relation(p).values[0],skill?{skill,changes}:null)
          Characters.react(find('.palProfile'),reaction)
        })
      }
      function chat(p){
        const topic=hobbies[p.npc.hobby]
        show('和'+name(p)+'聊天',`<div class="palHero">${avatar(p)}<b>我最喜欢${topic}，你呢？</b></div>
          <button id="palYes">下次一起吧</button> <button id="palShare">我喜欢${hobbies[me.npc.hobby]}</button>`,()=>card(p))
        Characters.react(find('.palHero'),'think')
        on('#palYes',()=>reward(p,'约好一起'+topic,[2,1,1,0,0,1,2]))
        on('#palShare',()=>reward(p,'互相分享了兴趣爱好',[1,0,2,0,0,0,3]))
      }
      function gift(p){
        show('送一张手绘卡片',gifts.map((g,i)=>`<button data-gift="${i}">${g}</button>`).join(' '),()=>card(p))
        box.querySelectorAll('[data-gift]').forEach(b=>b.onclick=()=>{
          const favorite=+b.dataset.gift===p.npc.gift
          reward(p,'送出'+b.textContent+(favorite?'，是最喜欢的图案！':'，收到了谢谢！'),[favorite?4:1,0,1,0,0,0,1],{reaction:favorite?'cheer':'thanks'})
        })
      }
      function choose(p,mode,partner){
        show(name(p)+(partner?'、'+name(partner):'')+' · '+mode,'<p>选一门课，和同学完成三题挑战。</p>'+skills.slice(0,3).map((t,i)=>`<button data-duo="${i+1}">${t}</button>`).join(' '),()=>card(p))
        box.querySelectorAll('[data-duo]').forEach(b=>b.onclick=()=>play(p,mode,+b.dataset.duo,partner))
      }
      function play(p,mode,n,partner,eventRound=false){
        const questions=(activityWords[n]?shuffle([...activityWords[n]]):SchoolQuiz.questions(n,0,shuffle)).slice(0,3)
        const skill=[0,1,2,3,5,6,9][n]
        let i=0,points=0,rival=0
        const race=mode==='比赛',team=mode==='合作'||!!partner,bond=relation(p).values
        function draw(){
          const [prompt,answer,,item]=questions[i]
          const word=item?.text||prompt
          const title=n===1?`请输入「${word}」的拼音`:n===3?`「${word}」用英语怎么写？`:prompt
          const actor=partner && i===2?partner:p
          const chance=Math.round((actor.npc.values[8+skill]*3+status(actor).focus)/4)
          if(partner && i!==1) {
            const right=random(1,100)<=chance
            show('接力 · '+(i+1)+'/3',`<div class="palHero">${avatar(actor)}<b>${name(actor)}${right?' 答出了 '+answer:' 需要你帮忙'}</b></div>
              <h2>${title}</h2><button id="passBaton">${right?'传给下一棒':'帮忙作答'}</button>`,()=>card(p))
            on('#passBaton',()=>{
              if(!right) return answerTurn()
              i++
              if(i===3) finish()
              else draw()
            })
            return
          }
          answerTurn()
          function answerTurn(){
            const success=random(1,100)<=chance
            const assisting=team && random(1,100)<=Math.min(100,chance+bond[1]/2+bond[4]/5)
            const example=answer==='baiyun'?'小猫 → xiaomao':'白云 → baiyun'
            const instruction=n===2?'输入数字':n===3?'输入英文单词':`拼音连着写，不加声调和空格。例：${example}`
            show(mode+' · '+activityNames[n]+' '+(i+1)+'/3',`<div class="palHero">${avatar(p)}<b>${name(p)} · ${race?'我们比比谁答对得多！':team?'我来帮你找线索！':'请你教教我吧！'}</b></div>
              <h2 id="palQuestion">${title}</h2><p id="palInstruction">${instruction}${assisting?'<br>搭档提示：'+answer.slice(0,Math.ceil(answer.length/2))+'…':''}</p>
              <form><input required autocomplete="off" spellcheck="false" aria-label="我的答案" aria-describedby="palQuestion palInstruction" placeholder="${n===2||n===3?instruction:'输入拼音'}"><button>提交答案</button></form>`,()=>card(p))
            SchoolQuiz.track(find('input'),questions[i][3],assisting)
            find('input').focus()
            find('form').onsubmit=e=>{
              e.preventDefault()
              const right=find('input').value.trim().toLowerCase()===answer
              audio.cue(right?'step':'retry')
              if(!race && !right){find('output').textContent='提示：'+answer+'，再试一次吧';find('input').dataset.hinted='true';find('input').select();return}
              points+=Number(right)
              rival+=Number(success)
              i++
              const report=race?'我 '+points+' ∶ '+rival+' '+name(p):'共同完成 '+i+' 题'
              show(mode+' · '+report,`<h2>${right?'答对啦！':'再接再厉'} ${answer}</h2>
                <p>${name(p)}${race?success?'也答出了 '+answer:'还在思考':team?'和你击掌庆祝！':'说「我学会了！」'}</p>
                <button id="palNext">${i<3?'下一题':'完成挑战'}</button>`,()=>card(p))
              on('#palNext',()=>i<3?draw():finish())
            }
          }
        }
        function finish(){
          reward(p,activityNames[n]+mode+(race?' · '+points+' 比 '+rival:'完成'),
            race?[1,0,0,3,1,1,1]:team?[2,4,1,0,1,2,1]:[2,1,3,0,3,0,1],{skill,partner,eventRound})
        }
        draw()
      }
      if(relay) play(person,'接力',relay.kind,relay.partner,true)
      else if(!person) list()
      else if(invite && invite!=='学习') choose(person,invite)
      else if(invite) play(person,'互助',schedule.current().game||1)
      else card(person,notice)
      box.showModal()
    }
    return {chance,focus:p=>status(p).focus,open,attach,stop,takeQuestion,relay:([p,partner],kind,saved)=>open(p,null,{partner,kind,saved}),location:p=>locations[status(p).place],deskMate:()=>open(neighbor())}
  }
  return {prepare,create,connect}
})()
