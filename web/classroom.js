'use strict'
const Classroom = (() => {
  const root = document.getElementById('classroom')
  const editor = document.getElementById('roster')
  const storage = 'petalType.classroom.v1'
  const modes = new Map([[0,'自由点名'],[1,'课堂点名'],[2,'分发作业'],[17,'批改作业'],[3,'班级合影']])
  const roles = ['同学','老师','校长']
  const genders = ['未设置','女','男']
  const esc = value => value.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('"','&quot;')
  const reading = name => pinyinPro.pinyin(name, {surname:'head'})
  const letters=PracticeUtils.letters
  const student = p => p.role === '同学'
  const keys = p => letters(p.py)
  // Keep manual readings authoritative. Recover missing spaces only if all
  // letters can be matched to the characters in order.
  function syllables(p) {
    const parts=p.py.split(/[\s']+/).map(letters).filter(Boolean)
    const chars=[...p.name].filter(c=>/\p{Script=Han}/u.test(c))
    if(chars.length<=parts.length) return parts
    const raw=parts.join('')
    const standard=reading(chars.join('')).split(' ').map(letters)
    if(standard.join('')===raw) return standard
    const sounds=chars.map(c=>pinyinPro.pinyin(c,{multiple:true,type:'array'}).map(letters))
    function match(i,pos) {
      if(i===chars.length) return pos===raw.length?[]:null
      for(const s of new Set(sounds[i])) {
        if(!raw.startsWith(s,pos)) continue
        const rest=match(i+1,pos+s.length)
        if(rest) return [s,...rest]
      }
    }
    return match(0,0)||parts
  }
  function segmented(p,show,input=typed) {
    let offset=0
    return syllables(p).map(s=>{
      const pos=input.length-offset
      offset+=s.length
      if(!show && pos<=0) return ''
      const done=s.slice(0,Math.max(0,pos))
      const rest=show?s.slice(Math.max(0,pos)):''
      const active=pos>=0 && pos<s.length
      return `<span class="syllable${active?' now':''}">${done?'<em>'+done+'</em>':''}${active&&show?'<mark>'+rest[0]+'</mark>'+rest.slice(1):rest}</span>`
    }).join('')
  }
  const label = p => p.name + (student(p) ? '' : ' · ' + p.role)
  const extraNames='苏念 林嘉树 江若晴 李明远 沈乐乐 许知行 何佳宁 高宇航 陆心怡 郭子昂 吴欣悦 郑元凯 唐小满 韩一鸣 白云舒 孟星辰 胡安安 梁博文 谢清禾 叶子轩 宋依然 彭天宇 赵可可 黄嘉豪 夏雨桐 程思源 杨柳 袁浩宇 孙晓彤 马志远 姜小鹿 丁一帆 罗诗琪 顾晨 方甜甜'
  const demo = {school:'花瓣小学', group:'三年级（2）班', demo:true,
    people:('陈思涵 张宇轩 林可欣 赵晨阳 周雨桐 刘浩然 王佳怡 孙梓轩 李小雨 徐子豪 王芳 周建国 '+extraNames).split(' ').map((name,i) => ({
      name, gender:i%2 ? '男':'女', role:i===10?'老师':i===11?'校长':'同学', py:reading(name), lit:false
    }))}
  function valid(d) {
    const short = s => typeof s === 'string' && s.trim() && s.length <= 30
    return d && short(d.school) && short(d.group) && (d.communityName===undefined || short(d.communityName)) && Array.isArray(d.people) &&
      d.people.length <= 200 && d.people.every(p => p && short(p.name) && p.name.length <= 10 &&
        roles.includes(p.role) && genders.includes(p.gender) && typeof p.lit === 'boolean' &&
        typeof p.py === 'string' && p.py.length <= 60 && /^[a-z]{1,40}$/.test(keys(p)))
  }
  let data, people, mode, start, queue, done, typed, chosen, peek, responding, recall = false
  function playerRoster(raw) {
    const archive=raw===null?structuredClone(demo):JSON.parse(raw)
    if(!valid(archive)) throw Error()
    return {archive,students:archive.people.filter(student)}
  }
  function refreshPlayer() {
    const tab=root.querySelector('.living:not(.visitingHome) [data-room][aria-pressed=true]')
    const dressing=!!root.querySelector('#wearer')
    mount()
    if(tab && root.querySelector('.campusMap')) {
      life.cottage()
      root.querySelector('[data-room="'+tab.dataset.room+'"]').click()
    } else if(dressing) root.querySelector('[data-trip="closet"]')?.click()
  }
  function saveClass(d) {
    try { Profiles.store.setItem(storage, JSON.stringify(d)); return true }
    catch { $('#saveError').hidden = false; return false }
  }
  let identities, pals, schedule, campus, fieldOrder, life, grading, fromFront
  let desks, teacher, principal, plan, capacity
  function updateSeats() {
    desks=people.filter(p=>p!==teacher && p!==principal)
    const rank=p=>Number.isInteger(p.deskRank)?p.deskRank:Infinity
    desks.sort((a,b)=>rank(a)-rank(b))
    plan=SeatPlan.valid(data.seatPlan)?data.seatPlan:SeatPlan.automatic(desks.length)
    capacity=SeatPlan.positions(plan).length
  }
  function mount(home=true,waterBed) {
    leave()
    people=null
    let isNew
    try {
      const stored=Profiles.store.getItem(storage)
      isNew=stored===null
      data = JSON.parse(stored) ?? structuredClone(demo)
      if (!valid(data)) throw Error()
    } catch {
      root.innerHTML = '班级档案无法读取，原存档已保留。<button>从备份恢复</button>'
      root.querySelector('button').onclick = () => edit({...demo,people:[]})
      return
    }
    people = data.people
    // Append only to the original sample class. Keep existing character indices and progress.
    const legacyDemo=data.demo && people.length===12 && demo.people.slice(0,12).every(q=>
      people.some(p=>p.name===q.name && p.role===q.role))
    if(legacyDemo) people.push(...structuredClone(demo.people.slice(12)))
    // Keep one player on the person record so a seat change cannot change who plays.
    const player=people.find(p=>student(p) && p.resident===true) || people.find(student)
    for(const p of people) {
      if(p===player) p.resident=true
      else delete p.resident
    }
    const counts = Array(32).fill(0)
    for (const [i,p] of people.entries()) {
      const boy = p.gender === '男' || (p.gender === '未设置' && i%2 === 1)
      const choices = student(p)
        ? boy ? [8,9,10,11,12,13,22,23,24,25,26,27] : [0,1,2,3,4,5,6,7,16,17,18,19,20,21]
        : boy ? [15,30,31] : [14,28,29]
      if (!choices.includes(p.face)) p.face = choices.reduce((a,b)=>counts[a]<=counts[b]?a:b)
      counts[p.face]++
    }
    const migrated=Classmates.prepare(data)
    if((Faces.separate(people) || legacyDemo || migrated) && !isNew) saveClass(data)
    schedule=SchoolTime.create({root,data,saveClass,begin,esc,shuffle})
    pals=Classmates.create({data,root,isNew,schedule,saveClass,esc,shuffle,visit:p=>life.cottage(p),
      go:id=>{
        if(id===1) return showPage('musicRoom')
        if(id===6) return life.cottage()
        if(id===7) return campus.map({garden:true})
        begin([0,null,5,13,8,4][id])
      },
      neighbor(){
        const list=people.filter(student).sort((a,b)=>(a.deskRank??Infinity)-(b.deskRank??Infinity))
        const layout=SeatPlan.valid(data.seatPlan)?data.seatPlan:SeatPlan.automatic(list.length)
        const size=SeatPlan.positions(layout).length
        const index=list.indexOf(player),offset=index-index%size
        const slots=SeatPlan.ordered(layout,offset),mine=slots[index-offset]
        const pos=slots.findIndex(s=>s.row===mine.row && Math.abs(s.col-mine.col)===1 &&
          Math.floor(s.col/layout.group)===Math.floor(mine.col/layout.group))
        return pos<0?null:list[offset+pos]
      }})
    campus=Campus.open({attachRoles:host=>identities.attach(host),pals,schedule,root,data,begin,edit,portrait,esc,saveClass,leave,life:()=>life})
    life=SchoolLife.open({root,data,campus,begin,esc,shuffle,letters,syllables,leave,saveClass})
    identities=SchoolRoles.create({keys,data,root,schedule,pals,esc,shuffle,saveClass,begin,manage:campus.manage,
      refreshRoom(){fromFront=identities.active==='老师';draw()}})
    Missions.campus(data,false)
    if(home) campus.map({garden:home==='garden',streetPosition:home==='district'?0:null,waterBed})
    else begin(0)
  }
  const playground=Playground.create(root)
  const lessonScreen=Playground.fullscreen(root,'#expandLesson')
  const onField=n=>[5,6,16].includes(n)
  let playChoice,score
  const initials=()=>mode===6 && score?.level===0
  const inputKeys=p=>initials()?syllables(p).map(s=>s[0]).join(''):keys(p)
  const recalling=()=>challenge?['recall','missing'].includes(ClassEvents.phase(challenge)):course?false:score?score.recall:recall
  function setupPlay(active=!!target()) {
    playground.mount({
      active,score,mode,
      restart:()=>{saveClass(data);begin(mode,playChoice)},
      exit:()=>campus.map(),
      freeze:paused=>{
        if(paused) Learning.pause()
        else Learning.cue()
        if(active) score.freeze(paused)
        timer.freeze(paused)
        life.freezeRunner(paused)
      }
    })
  }
  const timer=Playground.clock()
  let challenge,challengeClock,lobby,featured,course,photoReturn
  function endChallenge() {
    challengeClock?.stop()
    challengeClock=null
    challenge=null
  }
  function showPanel(content,actions,back) {
    const box=document.createElement('dialog')
    box.className='classCard'
    box.innerHTML=content+'<footer>'+actions.map(([label],i)=>`<button data-action="${i}">${label}</button>`).join('')+'</footer>'
    ClassKeys.card(box)
    root.append(box)
    box.onclick=e=>{
      const button=e.target.closest('button')
      if(!button) return
      box.remove()
      if(button.dataset.game) return launch(ClassEvents.tasks.find(t=>t.id===button.dataset.game))
      actions[+button.dataset.action][1]()
    }
    box.oncancel=()=>{box.remove();back?.()}
    box.showModal()
  }
  const home=()=>begin(0)
  function launch(task,run=null) {
    const round=ClassEvents.prepare(data.life,task,people.filter(student),shuffle,keys)
    showPanel(`<small>课堂挑战 · ${round.limit} 秒</small><h2>${task.icon} ${task.name}</h2>
      <p>${task.goal}，共 ${round.list.length} 位。</p><small>时间到也能继续，按 Esc 退出</small>`,
      [['开始挑战',()=>begin(0,{round,run})],run?['跳过',()=>nextStage(run)]:['回教室',home]],home)
  }
  function runStage(run) {
    const stage=run.steps[run.at]
    if(typeof stage==='string' && data.life.noEvents) return nextStage(run)
    if(typeof stage==='string') return launch(ClassEvents.tasks.find(t=>t.id===stage),run)
    begin(stage,{run})
  }
  function nextStage(run) {
    run.at++
    run.done=0
    if(run.at===run.steps.length) {
      delete data.life.classRun
      saveClass(data)
      audio.cue('schoolBell')
      return showPanel(`<small>今天我当小老师</small><h2>下课啦！</h2>
        <p>点名 ${run.ids.length} 人 · ${run.collect?'收':'发'}作业 ${run.ids.length} 本 · 批改 1 本</p>
        <p>谢谢你帮忙，全班可以休息啦！</p>`,[['回教室',home],['再上一节',startCourse]],home)
    }
    saveClass(data)
    runStage(run)
  }
  function startCourse() {
    if(!lobby && !data.life.noEvents) featured=ClassEvents.pick(data.life,shuffle)
    const ids=shuffle(people.map((p,i)=>student(p)?i:-1).filter(i=>i>=0)).slice(0,5)
    const steps=[1,2,17]
    if(featured) steps.splice(Math.random()<.5?1:2,0,featured.id)
    const run={ids,steps,at:0,done:0,collect:Math.random()<.5}
    data.life.classRun=run
    saveClass(data)
    audio.cue('schoolBell')
    runStage(run)
  }
  function welcome() {
    const log=data.life,run=log.classRun
    const resume=Number.isInteger(run?.at) && Number.isInteger(run.done) && run.done>=0 &&
      Array.isArray(run.ids) && run.done<=run.ids.length && run.ids.length &&
      run.ids.every(i=>Number.isInteger(i) && people[i] && student(people[i])) &&
      Array.isArray(run.steps) && run.steps[run.at]!==undefined && run.steps.every(step=>[1,2,17].includes(step) || ClassEvents.tasks.some(t=>t.id===step))
    const room=root.querySelector('.lesson')
    const board=room.querySelector('.chalk')
    const role=identities.active
    room.dataset.role=role
    room.classList.toggle('atRecess',recess)
    const teaching=role==='老师', inspecting=role==='校长'
    const primary=teaching?(resume?'继续上课 · '+(run.at+1)+'/'+run.steps.length:'开始上课'):inspecting?'校园活动':'我的课桌'
    const game=i=>`<button data-mode="${i}">${modes.get(i)}</button>`
    board.innerHTML=`<small>${esc(data.school)} · ${esc(data.group)}</small>
      <strong>${recess?'课间十分钟':teaching?'今天我当小老师':inspecting?'班级巡视':'我的班级'}</strong>
      <div>${!desks.length?'先添加同学，开始上课吧':recess?'点点过道里的同学，打个招呼吧':'点击人物查看档案'}</div>`
    room.insertAdjacentHTML('beforeend',`
      <div class="classWelcome">
        <button id="classAction" aria-keyshortcuts="Space"></button>
        <button id="schoolDay">${recess?'回到课堂':desks.length?primary:'管理名单'}</button>
        <button popovertarget="classMore">更多 ▴</button>
      </div>
      <div id="classMore" popover>
        ${teaching?game(2)+game(17):''}
        ${role==='学生'?'':'<button id="arrange">调座位</button>'}
        ${game(3)}
        ${featured?`<button id="classEvent">${featured.name} ${featured.icon} ›</button>`:''}
      </div>
      ${featured?'<button id="eventAlbum" class="deskBook" title="班级趣事簿">趣事簿</button>':''}`)
    room.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>begin(+b.dataset.mode))
    if($('#arrange')) $('#arrange').onclick=()=>{swapHistory=[];arrange()}
    $('#schoolDay').onclick=()=>{
      if(recess) {recess=false;audio.cue('schoolBell');draw();return}
      if(!people.some(student)) return edit(data)
      if(!teaching) return identities.open(inspecting?'festival':'desk')
      if(!resume) return startCourse()
      runStage(run)
    }
    const follow=document.createElement('button')
    follow.id='followClass'
    ClassKeys.mark(follow,';')
    follow.onclick=()=>identities.guided.start()
    pals.attach(room,true,identities.call)
    // The clock can change the invitation, never interrupt an answer or force a trip.
    let occupied
    schedule.attach(room,board,(s,place,travel)=>{
      if(occupied!==s.inSchool) {
        occupied=s.inSchool
        room.classList.toggle('vacant',!occupied)
        room.querySelector('.seats').inert=!occupied
        if(!occupied) {
          recess=false
          room.classList.remove('atRecess')
          const call=room.querySelector('.palCall')
          if(call) call.hidden=true
          room.querySelectorAll('.palBubble').forEach(el=>el.remove())
        }
        $('#schoolDay').textContent=!desks.length?'管理名单':recess?'回到课堂':primary
        patrol()
      }
      follow.textContent=occupied && !recess?identities.guided.label(s):''
      follow.hidden=!follow.textContent
      const action=$('#classAction')
      let label=teaching?'课堂提问':inspecting?'巡视校园':'举手回答'
      let run=()=>identities.open(inspecting?'inspect':'call')
      if(!s.inSchool) {
        label='查看课表'
        run=schedule.week
      } else if(s.place!==0 && s.remaining) {
        label='去'+place
        run=travel
      } else if(!desks.length) {
        label='添加同学'
        run=()=>edit(data)
      } else if(recess) {
        label='同学录'
        run=()=>pals.open()
      } else if(s.name==='课间') {
        label='去课间'
        run=()=>$('#recess')?.click()
      } else if(s.name==='午休' && !inspecting && !data.life.noEvents) {
        label='午睡大作战'
        run=()=>launch(ClassEvents.tasks.find(t=>t.id==='nap'))
      }
      action.textContent=label
      action.title=s.next?'接下来 '+s.next:label
      action.onclick=run
    })
    identities.attach(room)
    const group=document.createElement('span')
    group.className='todayGroup'
    group.textContent=data.school+' · '+data.group
    room.querySelector('.dayHead').append(follow,group)
    room.querySelector('.openPals')?.classList.add('deskBook')
    $('#classMore').addEventListener('click',e=>{
      if(e.target.closest('button') && e.currentTarget.matches(':popover-open')) e.currentTarget.hidePopover()
    })
    if(featured) {
      $('#classEvent').onclick=()=>launch(featured)
      $('#eventAlbum').onclick=()=>showPanel('<h2>班级趣事簿</h2><small>选择一项挑战，收集个人纪录</small><section>'+ClassEvents.album(log)+'</section>',[['回教室',()=>{}]])
      const seat=!recess && shuffle([...room.querySelectorAll('.pupil:not(:has(.palBubble))')])[0]
      if(seat) {
        const marker={cat:deskCat,plane:paperPlane,party:cake}[featured.id] || featured.icon
        seat.insertAdjacentHTML('beforeend','<u data-prop="'+featured.id+'" class="eventToken" title="'+featured.name+'">'+marker+'</u>')
        seat.querySelector('u').onclick=e=>{e.stopPropagation();launch(featured)}
      }
    }
  }
  // A desk keeps its stored student-side coordinates when the camera turns.
  // Count the actual desks in each row from the viewer's left, skipping gaps.
  function markCoordinates() {
    const rows=new Map()
    for(const el of root.querySelectorAll('.pupil')) {
      const row=el.dataset.row
      if(!rows.has(row)) rows.set(row,[])
      rows.get(row).push(el)
    }
    for(const [row,desks] of rows) {
      desks.sort((a,b)=>b.dataset.column-a.dataset.column)
      desks.forEach((el,i)=>{
        el.dataset.clue=i+1
        el.querySelector('.deskTop').dataset.seat=i+1
      })
      const first=desks[0]
      first.insertAdjacentHTML('beforeend','<small class="rowHint">'+row+'排</small>')
      if(first.getBoundingClientRect().left<first.querySelector('.rowHint').offsetWidth+8) {
        desks.at(-1).append(first.querySelector('.rowHint'))
        desks.at(-1).querySelector('.rowHint').classList.add('rightHint')
      }
    }
  }
  const deskCat=`<svg viewBox="0 0 60 54" aria-hidden="true" fill="#ef9c42" stroke="#63391e" stroke-width="2.3" stroke-linejoin="round">
    <path d="M7 21 6 4Q8 0 21 11Q30 8 39 11Q53 0 54 4L53 21Q62 47 30 47Q-2 47 7 21Z"/>
    <path d="m10 9 2 10 6-6m32-4-2 10-6-6" fill="#ed8b80" stroke="none"/>
    <path d="m21 11 5 9-1-10h10l-1 10 5-9M7 25l9 4-10 1m47-5-9 4 10 1" fill="#b35823" stroke="none"/>
    <ellipse cx="30" cy="36" rx="15" ry="9" fill="#fff4dc" stroke="none"/>
    <path d="M19 25v4m22-4v4" stroke-width="5" stroke-linecap="round"/>
    <path d="m27 31 3 3 3-3ZM22 36q4 5 8-2 4 7 8 2" fill="#6a3c29" stroke-width="1.5"/>
    <g fill="#fff4dc"><ellipse cx="15" cy="46" rx="8" ry="6"/><ellipse cx="45" cy="46" rx="8" ry="6"/></g>
  </svg>`
  const paperPlane=`<svg viewBox="0 0 54 46" fill="#fffcdf" stroke="#29516b" stroke-width="2.4" stroke-linejoin="round" aria-hidden="true">
    <path d="M2 18 51 3 35 39 22 30 13 42 15 25Z"/>
    <path d="M13 42 15 25 51 3 22 30Z" fill="#89c8e0"/><path d="m22 30 13 9"/>
  </svg>`
  const cake=`<svg viewBox="0 0 50 48" aria-hidden="true" fill="#fff6d7" stroke="#723731" stroke-width="2" stroke-linejoin="round">
    <path d="M22 20V9h6v11" fill="#72c6b0"/><path d="M25 1q8 9 0 9t0-9" fill="#ffd046" stroke="#b54d0e"/>
    <rect x="5" y="18" width="40" height="25" rx="5"/><path fill="#e76073" d="M5 30h40v6H5z"/>
    <path d="M5 26q4 4 8 0 5-4 8 0 4 4 8 0 4-4 8 0 4 4 8 0v-5Q44 15 25 15T5 21Z" fill="#ffa9b5"/>
    <path d="M1 42h48l-6 4H7z" fill="#9bd4de"/>
  </svg>`
  const invitation=`<svg viewBox="0 0 50 38" aria-hidden="true" fill="#fff4d9" stroke="#743925" stroke-width="2.5">
    <rect x="2" y="2" width="46" height="34" rx="4"/><path d="M3 4 25 23 47 4" fill="#ffd0b6"/>
    <path d="M25 16C18 5 7 17 25 29 43 17 32 5 25 16" fill="#ef6076" stroke-width="1.5"/>
  </svg>`
  function sceneTask() {
    const r=challenge,kind=ClassEvents.phase(r)
    const seat=root.querySelector('.pupil[data-index="'+people.indexOf(chosen)+'"]')
    const status=root.querySelector('.chalk strong')
    status.id='eventStatus'
    if(!seat || responding) return
    const token={nap:'Zzz',cat:deskCat,plane:paperPlane,duty:'•••',party:r.index?invitation:cake}[kind]
    if(token) seat.insertAdjacentHTML('beforeend','<u class="eventToken">'+token+'</u>')
    if(kind==='nap') seat.classList.add('napping')
    if(kind==='wave') seat.classList.add('calling')
    if(kind==='plane' && r.origin && state.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const plane=seat.querySelector('u'),to=plane.getBoundingClientRect()
      plane.animate([{transform:`translate(${r.origin.x-to.x}px,${r.origin.y-to.y}px) rotate(-30deg)`},{transform:'none'}],{duration:600})
    }
    const panel=root.querySelector('.classPrompt')
    if(kind==='missing') {
      r.waiting=true
      seat.classList.add('focusSeat')
      seat.classList.add('remember')
      seat.removeAttribute('title')
      panel.innerHTML='<b>记住亮起的同学，等他离开再拼名字</b>'
      r.study=2200
      r.hidePupil=()=>{
        seat.classList.add('gone')
        seat.classList.remove('remember')
        seat.setAttribute('aria-label','空座位')
        seat.querySelector('span').textContent=''
        r.waiting=false
        prompt('谁不见了？拼出刚才的名字')
      }
    } else if(['cat','duty','riddle'].includes(kind)) {
      r.waiting=true
      if(kind==='riddle') markCoordinates()
      const hint=kind==='riddle'?`从讲台往后第 ${seat.dataset.row} 排，左起第 ${seat.dataset.clue} 个座位`:kind==='cat'?'点击小猫藏身的课桌':'点击冒出对话泡的同学'
      seat.classList.remove('focusSeat')
      delete seat.dataset.motion
      panel.innerHTML='<b>'+hint+'</b><small role="status">方向键选座，回车确认</small>'
      root.querySelectorAll('.pupil').forEach(el=>el.onclick=()=>{
        if(!r.waiting) return
        if(el!==seat) {audio.cue('retry');panel.querySelector('small').textContent='再找找看';return}
        audio.cue('discover')
        r.waiting=false
        root.querySelectorAll('[data-clue]').forEach(el=>delete el.dataset.clue)
        root.querySelectorAll('.rowHint').forEach(el=>el.remove())
        prompt()
      })
    }
  }
  function finishEvent(r) {
    const result=ClassEvents.finish(data,saveClass,r)
    const run=course
    if(run) {
      run.at++
      run.done=0
      saveClass(data)
    }
    endChallenge()
    audio.win()
    showPanel(result,run?[['继续上课',()=>runStage(run)],['回教室',home]]:
      [['再来一次',()=>launch(r.task)],['回教室',home]],home)
  }
  let patrolTimer,stopWalk,pupilTimer,stopPupil
  function stopPatrol() {
    clearTimeout(patrolTimer)
    clearTimeout(pupilTimer)
    stopPupil?.()
    stopPupil=null
    stopWalk?.()
    stopWalk=null
  }
  function leave(keepScreen=false,keepLesson=false) {
    endChallenge()
    course=null
    lobby=false
    photoReturn=false
    stopPatrol()
    if(!keepLesson && lessonScreen.active()) lessonScreen.restore()
    playground.leave(keepScreen===true)
    score=null
    pals?.stop()
    schedule?.stop()
    campus?.stopPet()
    grading=null
    pickup=null
    timer.clear()
    responding=false
    life?.stop()
  }
  const shuffle=PracticeUtils.shuffleInPlace
  let attempt
  function newPrompt() { attempt={}; Learning.cue() }
  function begin(n,chapter) {
    newPrompt()
    leave(onField(n),n<=2)
    playChoice=chapter
    if(onField(n)) {
      score=Playground.round(data.life,n,chapter)
      score.recall=score.level===2 && n!==16
    }
    mode = n
    recess=false
    if(n!==2) delivery=0
    course=chapter?.run
    challenge=chapter?.round
    lobby=n===0 && !chapter
    // Clue games need a specific side of the room. Ordinary activities keep the player's camera.
    fromFront=challenge?!['cat','duty'].includes(challenge.task.id):n===1 || (n<=2 && identities.active==='老师')
    if(course && n===2) delivery=course.collect?2:0
    if(course && n===17) chapter=undefined
    teacher=people.find(p=>p.role==='老师')
    principal=people.find(p=>p.role==='校长')
    updateSeats()
    if(!course && plan.group>=plan.grid[0].length) delivery=0
    if(lobby) {
      featured=!data.life.noEvents && people.some(student)?ClassEvents.pick(data.life,shuffle):null
      if(featured) saveClass(data)
    }
    start = done = 0
    typed = ''
    chosen = null
    peek = false
    if(n===17) {
      const day=new Date().toDateString()
      const seen=p=>Number(p.visits?.[n]===day)
      const pupils=course?[people[course.ids[0]]]:shuffle(people.filter(student)).sort((a,b)=>seen(a)-seen(b)).slice(0,5)
      tabs()
      grading=Grading.open({root,pupils,manage:campus.manage,shuffle,esc,letters,segmented,life,mathGrade:chapter,guided:!!course,restart:grade=>course?nextStage(course):begin(n,grade),finish(p,q,last){
        if(course && last) delete data.life.classRun
        ClassGrowth.add(data.life)
        const prize=Campus.record(data,p,n)
        const coins=life.complete(q,last,!!prize,n)
        if(saveClass(data) && prize) Missions.campus(data)
        return prize+' '+coins
      }})
      return
    }
    if(n>=6) {
      queue=life.prepare(n,chapter,score?.level)
      if(queue) draw()
      else if(n===16) setupPlay(false)
      return
    }
    queue = people.filter(p => ![1,2,5].includes(mode) || student(p))
    if ([2,4,5].includes(mode)) {
      shuffle(queue)
      if (mode>=4) {
        const day=new Date().toDateString()
        const seen=p=>Number(p.visits?.[mode]===day)
        queue.sort((a,b)=>seen(a)-seen(b))
        queue=queue.slice(0,mode===4?5:[3,5,8][score.level])
        fieldOrder=shuffle(queue.slice())
      }
    }
    if(course && !challenge) {
      queue=course.ids.map(i=>people[i])
      done=course.done
    }
    if(challenge) chosen=challenge.list[0]
    if (target()) start = pageOf(target())
    draw()
    if(challenge) {
      challenge.paused=!!challenge.study
      challengeClock=ClassEvents.clock(challenge,root)
    }
  }

  const portrait = Characters.draw
  const free = () => mode === 0
  const photo = () => mode === 3
  const target = () => free() ? chosen : queue[done]
  const matches = () => people.filter(p => keys(p).startsWith(typed))
  const pageOf = p => Math.floor(Math.max(0,desks.indexOf(p))/capacity)*capacity
  function outdoors() {
    const gate=mode===4
    const p=target()
    const group=gate && p ? [p] : fieldOrder
    const badge=q=>esc(label(q))+(group.some(other=>other!==q && q.name===other.name)?' · '+(people.indexOf(q)+1)+'号':'')
    const role=identities.active
    const gateLine=role==='校长'?'校门巡视 · 确认'+(p?badge(p):'')+'到校':role==='老师'?'迎接'+(p?badge(p):'')+'入校':'早上好，一起进校吧！'
    const fieldLine=role==='校长'?'检查跳绳队员名单':role==='老师'?'请同学排好队，准备跳绳':'邀请同学来跳绳'
    const task=!p ? (gate?'大家都到校啦！':'伙伴到齐，一起跳绳吧！') :
      gate ? gateLine : fieldLine+' · '+badge(p)
    root.innerHTML=campus.bar(done+' / '+queue.length,mode)+`
      <div class="field ${gate?'morning':'playtime'}">
        ${Cottage.weather(data.life)}
        <strong class="talk">${queue.length?task:'先在名单里添加同学吧'}${score?.summary||''}</strong>
        <div class="friends ${group.length>5?'crowd':group.length>3?'team':''} ${!p && !gate ? 'jumping' : ''}">${group.map(q=>`<button class="buddy ${gate && q===p?'invited':queue.indexOf(q)<done?'joined':''}" ${!gate && p && state.animate?'data-motion="idle"':''} data-index="${people.indexOf(q)}" ${gate||!p?'disabled':''}>
          ${portrait(q,true)}<span>${badge(q)}</span></button>`).join('')}</div>
        ${!gate && !p && queue.length?'<div class="rope"></div>':''}
      </div><div class="classPrompt"></div>`
    campus.bind()
    if (p) {
      if(gate) return prompt()
      root.querySelectorAll('.buddy').forEach(b=>b.onclick=()=>{
        if(responding) return
        if(people[+b.dataset.index]!==p) return prompt('再找找，看看名字牌！')
        b.classList.add('invited')
        prompt('找到了！打完拼音就能一起跳绳啦')
      })
      return prompt('点一点要找的同学，也可以直接打拼音')
    }
    $('.classPrompt').innerHTML=queue.length?
      '<button id="anotherTrip">再来一轮</button><button id="backMap">看看今日任务</button><button id="dayPlan">校园的一天</button>':
      '<button id="addPeople">管理名单</button>'
    if (!queue.length) $('#addPeople').onclick=()=>edit(data)
    else {
      $('#anotherTrip').onclick=()=>begin(mode)
      $('#backMap').onclick=campus.map
      $('#dayPlan').onclick=life.schedule
    }
  }
  function tabs(content='') {
    const lesson=mode<=2
    root.innerHTML = `<div class="classTabs">
      ${lobby?'<button id="campusHome">‹ 地图</button>':
        `<button id="backClass">${challenge?'退出挑战':'‹ 教室'}</button>`}
      ${lesson && !lobby?`<span class="lessonContext">${identities.active}　·　${challenge?challenge.task.name:course?'课堂任务':modes.get(mode)}</span>`:''}
      ${lesson && !lobby && !course && !challenge?'<button id="recall" hidden></button>':''}
      ${lesson?'<button id="expandLesson"></button>':''}</div>`+content
    if(lobby) campus.bind()
    else {
      $('#backClass').onclick=home
      if(lesson || photo()) ClassKeys.mark($('#backClass'),'0')
    }
    if(lesson) lessonScreen.bind()
  }
  let swapHistory=[]
  function arrange(first=null,message='') {
    leave()
    updateSeats()
    const space=desks.length<=capacity?plan.grid.length*plan.grid[0].length>desks.length:start+capacity>desks.length
    const label=first===null?(space?'拖到虚线处搬桌，拖到同学处换座':'拖动同学换座，或点选两个座位'):
      '已选 '+esc(people[first].name)+(space?'，点虚线处搬桌或点同学换座':'，再选一个座位')
    root.innerHTML=`<div class="classTabs styles">
      <button id="campusHome">‹ 地图</button>
      <div class="seatTools"><button id="findSeat">找同学</button><button id="quickSeat">快捷排座</button><button id="undoSeat" ${swapHistory.length?"":"disabled"}>撤销</button></div>
      <button id="editPlan">编辑布局</button>
      <strong>🪙 ${data.life.coins}</strong>
      ${campus.themeList().map(({name,icon,cost,active,owned},i)=>`<button data-style="${i}" aria-pressed="${active}" ${!owned && cost>data.life.coins?'disabled':''}>${icon}${name}${owned?'':'<small>'+cost+' 币</small>'}</button>`).join('')}
      <button id="seatDone">回教室</button></div>`+room(message||label,true)
    campus.bind()
    turnPages(()=>arrange(first))
    $('#seatDone').onclick=()=>begin(0)
    ClassKeys.mark($('#seatDone'),'0')
    $('#editPlan').onclick=()=>SeatPlan.edit(root,SeatPlan.valid(data.seatPlan)?data.seatPlan:null,desks,plan=>{
      if(!saveClass({...data,seatPlan:plan})) return false
      audio.cue('deskMove')
      data.seatPlan=plan
      start=0
      swapHistory=[]
      arrange()
      return true
    })
    $('#undoSeat').onclick=()=>{
      const last=swapHistory.at(-1)
      if(!last) return
      if(last.order) {
        start=last.start
        return saveOrder(last.order,'已撤销换座',true)
      }
      if(!saveClass({...data,seatPlan:last.plan})) return arrange(null,'撤销未保存')
      audio.cue('deskMove')
      data.seatPlan=last.plan
      swapHistory.pop()
      start=last.start
      arrange(null,'已撤销搬桌')
    }
    $('#quickSeat').onclick=()=>{
      const dialog=document.createElement('dialog')
      dialog.id='seatOptions'
      dialog.setAttribute('aria-label','快捷排座')
      const selected=first===null?null:people[first]
      const movable=desks.filter(p=>!p.seatLocked)
      dialog.innerHTML=`<h2>快捷排座</h2>
        <p>全班 ${desks.length} 人 · 已锁定 ${desks.length-movable.length} 人</p>
        <button id="lockDesk" ${selected?'':'disabled'}>${selected?(selected.seatLocked?'解锁 ':'锁定 ')+esc(selected.name):'先选一位同学再锁定'}</button>
        <button id="shuffleDesks" ${movable.length<2?'disabled':''}>随机换座</button>
        <button id="nameOrder">按名单顺序排座</button>
        <p>锁定的同学不参与以上两种排座，仍可手动换座。</p>
        <button id="packDesks">空地集中到最后</button>
        <small>保留同学顺序，重新摆放所有课桌。</small>
        <form method="dialog"><button>返回</button></form>`
      root.append(dialog)
      dialog.onclose=()=>dialog.remove()
      dialog.showModal()
      $('#lockDesk').onclick=()=>{
        selected.seatLocked=!selected.seatLocked
        if(!saveClass(data)) {
          selected.seatLocked=!selected.seatLocked
          return arrange(null,'锁定状态未保存')
        }
        audio.cue('switch')
        arrange(null,esc(selected.name)+(selected.seatLocked?' 已锁定':' 已解锁'))
      }
      function reorder(list) {
        let i=0
        saveOrder(desks.map(p=>p.seatLocked?p:list[i++]),'已重新排座，可撤销')
      }
      $('#shuffleDesks').onclick=()=>{
        const list=shuffle([...movable])
        if(list.every((p,i)=>p===movable[i])) list.push(list.shift())
        reorder(list)
      }
      $('#nameOrder').onclick=()=>reorder(people.filter(p=>movable.includes(p)))
      $('#packDesks').onclick=()=>{
        const next={...plan,locations:{}}
        if(desks.length<=capacity) next.grid=plan.grid.map(row=>row.map(()=>true))
        saveLayout(next,'空地已集中到最后，可撤销')
      }
    }
    $('#findSeat').onclick=()=>{
      const dialog=document.createElement('dialog')
      dialog.id='seatSearch'
      dialog.setAttribute('aria-label','找同学')
      dialog.innerHTML='<form method="dialog"><input type="search" placeholder="姓名或拼音" aria-label="姓名或拼音" autofocus><button>关闭</button></form><div></div>'
      root.append(dialog)
      const input=dialog.querySelector('input'),results=dialog.querySelector('div')
      input.oninput=()=>{
        const q=input.value.trim()
        results.replaceChildren()
        let slots
        desks.forEach((p,i)=>{
          if(i%capacity===0) slots=SeatPlan.ordered(plan,i)
          if(!p.name.includes(q) && !keys(p).includes(letters(q))) return
          const slot=slots[i%capacity],button=document.createElement('button')
          button.textContent=p.name+' · '+(desks.length>capacity?Math.floor(i/capacity)+1+'页 ':'')+(slot.row+1)+'排'+(slot.col+1)+'列'
          button.onclick=()=>{
            dialog.close()
            start=pageOf(p)
            arrange(people.indexOf(p))
          }
          results.append(button)
        })
        if(!results.childElementCount) results.textContent='没有找到这位同学'
      }
      dialog.onclose=()=>dialog.remove()
      input.oninput()
      dialog.showModal()
    }
    function saveOrder(order,message,undo=false) {
      const previous=desks.map(p=>p.deskRank)
      order.forEach((p,i)=>p.deskRank=i)
      if(!saveClass(data)) {
        desks.forEach((p,i)=>p.deskRank=previous[i])
        return arrange(null,'换座未保存，请检查本机存储空间')
      }
      audio.cue('deskMove')
      if(undo) swapHistory.pop()
      else swapHistory.push({order:desks,start})
      arrange(null,message)
    }
    function swap(a,b) {
      if(a===b) return arrange()
      const left=people[a],right=people[b]
      const order=desks.map(p=>p===left?right:p===right?left:p)
      saveOrder(order,esc(left.name)+' 和 '+esc(right.name)+' 已换座')
    }
    root.querySelectorAll('.pupil').forEach(b=>{
      const j=+b.dataset.index
      b.dataset.swap=j
      if(people[j].seatLocked) b.classList.add("lockedDesk")
      b.classList.toggle('focusSeat',first===j)
      b.onclick=()=>{
        if(first===null) {audio.cue('switch');return arrange(j)}
        swap(first,j)
      }
    })
    function drop(a,target) {
      if(target.dataset.swap!==undefined) return swap(a,+target.dataset.swap)
      const index=desks.indexOf(people[a])-start
      if(index<0 || index>=capacity) return arrange(a,'请在同一页内搬桌')
      const next=SeatPlan.move(plan,start,index,+target.dataset.floor,desks.length<=capacity)
      if(!next) return
      saveLayout(next,esc(people[a].name)+' 搬到了第 '+target.dataset.row+' 排 '+target.dataset.column+' 列')
    }
    function saveLayout(next,message) {
      if(!saveClass({...data,seatPlan:next})) return arrange(null,'搬桌未保存，请检查本机存储空间')
      swapHistory.push({plan:data.seatPlan,start})
      audio.cue('deskMove')
      data.seatPlan=next
      arrange(null,message)
    }
    root.querySelectorAll('[data-floor]').forEach(b=>{
      b.onclick=()=>first===null?arrange(null,'先点一位同学，再点虚线处搬桌'):drop(first,b)
    })
    SeatPlan.enableDrag(root.querySelector('.seats'),drop)
    if(first!==null) root.querySelector('.focusSeat')?.focus({preventScroll:true})
    root.querySelectorAll('[data-style]').forEach(b=>b.onclick=()=>{
      campus.applyTheme(+b.dataset.style,message=>arrange(first,message))
    })
  }
  function project(slot) {
    const {offset}=slot
    const depth=fromFront?4-slot.depth:slot.depth
    const x=fromFront?49-offset*(5.3+depth*.91):52+offset*(4.52+depth*.9)
    const y=fromFront?33+11.25*depth+.72*depth**2:39+10*depth+.69*depth**2
    // Reserve the far edge for the platform. Keep the near row anchored
    // and project aisle walkers and empty drag targets with the desks.
    const center=fromFront?49:52
    return {x:center+(x-center)*.94,y:90+(y-90)*.9,depth}
  }
  function seatPosition(slot) {
    const {row,col,width,height}=slot
    const {x,y,depth}=project(slot)
    return `data-row="${row+1}" data-column="${col+1}" style="--x:${x}%;--y:${y}%;--depth:${depth};--wait:-${(row*3.29+col*1.77)%14}s;--dw:${width};--dh:${height}"`
  }
  function seating(list,slots) {
    return list.map(p=>{
      const index=people.indexOf(p)
      const place=p===teacher?'lectern':p===principal?'visitor':'pupil'
      let location=''
      if(place==='pupil') {
        // Seat numbers always count from the blackboard. Rotate both axes for the teacher.
        location=seatPosition(slots[desks.indexOf(p)-start]) + ` data-idle="${(index*17+3)%7}"`
      }
      const standing=p===principal || (fromFront && p===teacher)
      return `<button class="seat ${place} ${standing?'standing':''}" data-index="${index}"
        ${location} title="${lobby?'查看档案 · ':''}${esc(label(p))}">
        ${!fromFront && place==='pupil'?Characters.reading(p):portrait(p,standing,'desk')}
        ${standing?'':'<div class="deskTop" aria-hidden="true"></div>'}
        <span>${esc(label(p))}</span>
        ${mode===2 && queue.indexOf(p)>=0 && queue.indexOf(p)<done?'<b class="delivered">✓</b>':''}</button>`
    }).join('')
  }
  function room(board,editing=false) {
    const pages=Math.ceil(desks.length/capacity)
    const staff=[]
    if(lobby || (free() && !challenge && !editing)){
      if(!fromFront && teacher) staff.push(teacher)
      if(lobby && identities.active==='校长' && principal) staff.push(principal)
      if(!lobby && chosen && !student(chosen) && !staff.includes(chosen)) staff.push(chosen)
    } else if(challenge?.task.id==='check' && principal) staff.push(principal)
    const seated=desks.slice(start,start+capacity)
    const slots=SeatPlan.ordered(plan,start)
    const occupied=new Set(slots.slice(0,seated.length).map(slot=>slot.cell))
    const floor=editing && desks.length?SeatPlan.positions(plan,pages===1)
      .filter(slot=>!occupied.has(slot.cell)).map(slot=>
        `<button class="seat floorSpot" data-floor="${slot.cell}" aria-label="搬到第${slot.row+1}排第${slot.col+1}列" ${seatPosition(slot)}>＋</button>`).join(''):''
    return `<div class="room lesson ${fromFront?'fromFront':'fromBack'}">
      ${Campus.decor(data)}
      ${editing?"":ClassGrowth.badge(data.life)}
      <div class="chalk"><strong>${board}</strong><div class="classPrompt"></div></div>
      ${pages>1 ? `<div class="turn"><button id="prev" aria-label="上一页">‹</button>${1+start/capacity} / ${pages}<button id="next" aria-label="下一页">›</button></div>`:''}
      <div class="seats">${seating(seated.concat(staff),slots)}${floor}</div>
      ${!teacher && !fromFront?'<div class="seat lectern emptyDesk"><div class="deskTop"></div><span>讲台</span></div>':''}
    </div>`
  }
  function turnPages(redraw) {
    if(!$('#prev')) return
    const pages=Math.ceil(desks.length/capacity)
    const turn=step=>{
      if(responding) return
      audio.cue('turn')
      start=(start+capacity*(pages+step))%(capacity*pages)
      redraw()
    }
    $('#prev').onclick=()=>turn(-1)
    $('#next').onclick=()=>turn(1)
  }
  // Keep the roster and desk order intact. Only the photo uses a centred front row.
  function classPhoto(title,full) {
    const staff=people.filter(p=>!student(p))
    const pupils=people.filter(student)
    const n=people.length
    const rows=Math.max(1,Math.ceil(Math.sqrt(n/3)))
    const cols=Math.ceil(n/rows)
    const front=Math.max(0,Math.ceil(n/rows)-staff.length)
    const left=Math.floor(front/2)
    const order=[...pupils.slice(front),...pupils.slice(0,left),...staff,...pupils.slice(left,front)]
    const date=(ClassGrowth.level(data.life)===6?'梦想班级 · ':'')+new Date().toLocaleDateString('zh-CN',{year:'numeric',month:'long',day:'numeric'})
    let at=0
    const wave=!!ClassEvents.recordFor(data.life,'wave')
    const tiers=Array.from({length:rows},(_,r)=>{
      const count=Math.floor((n-at)/(rows-r))
      const row=order.slice(at,at+count)
      at+=count
      return `<div class="photoTier">${row.map(p=>`<button class="seat ${student(p)?'':'staffSeat'} ${p.lit?'':'dim'}"
        ${wave && p.lit && student(p)?'data-motion="wave"':''} data-index="${people.indexOf(p)}" title="${esc(label(p))}" ${p.lit?'disabled':''}>
        ${portrait(p,false,wave && p.lit && student(p)?'desk':'')}<span>${esc(p.name)}</span></button>`).join('')}</div>`
    }).join('')
    return `<div class="room photo ${full?'complete':''}" style="--rows:${rows};--cols:${Math.max(cols,4)}">
      <div class="photoTitle"><strong>${title}</strong><small>${full?date:'班级合影 · 已点亮 '+people.filter(p=>p.lit).length+' / '+n}</small></div>
      <div class="seats">${tiers}</div>
      ${full ? '<div class="confetti" aria-hidden="true">'+Array.from({length:42},(_,i)=>
        `<i style="left:${i*37%100}%;background:hsl(${i*85%360} 90% 70%);animation-delay:${i%9/10}s"></i>`).join('')+'</div>':''}
      </div><div class="classPrompt"></div>`
  }
  // Use the same row order as the preview, independent of window size and zoom.
  async function printClassPhoto() {
    const stage=document.createElementNS('http://www.w3.org/2000/svg','svg')
    stage.setAttribute('viewBox','0 0 2400 1500')
    stage.setAttribute('aria-hidden','true')
    stage.style.position='fixed'
    stage.style.left='-10000px'
    const rows=[...root.querySelectorAll('.photoTier')]
    const title=root.querySelector('.photoTitle strong').textContent
    const date=root.querySelector('.photoTitle small').textContent
    const gap=Math.min(405,1060/rows.length)
    const step=Math.min(480,2180/Math.max(...rows.map(row=>row.childElementCount)))
    const font=Math.min(43,step/4,gap*.23)
    const heading=Math.min(64,1920/title.length)
    const ribbon=Math.max(900,heading*title.length+110)
    stage.innerHTML=`<defs></defs>
      <rect x="18" y="18" width="2364" height="1464" rx="62" fill="none" stroke="#fff1c8" stroke-width="36"/>
      <rect x="39" y="39" width="2322" height="1422" rx="44" fill="none" stroke="#a46432" stroke-width="6"/>
      <g text-anchor="middle" font-family="Microsoft YaHei, sans-serif" font-weight="bold">
        <rect x="${1200-ribbon/2}" y="70" width="${ribbon}" height="152" rx="68" fill="#185e54" stroke="#ffe4a4" stroke-width="8"/>
        <text x="1200" y="148" font-size="${heading}" fill="white">${esc(title)}</text>
        <text x="1200" y="198" font-size="34" fill="#ffe6a7">班级合影　·　${esc(date)}</text>
      </g>`
    rows.forEach((row,r)=>{
      const y=1420-(rows.length-r-1)*gap
      const tier=document.createElementNS(stage.namespaceURI,'g')
      tier.innerHTML=`<rect x="82" y="${y-font*1.4}" width="2236" height="${font*1.55}" rx="18" fill="#ab6337" stroke="#ffda98" stroke-width="7"/>`
      Array.from(row.children).forEach((seat,c)=>{
        const x=1200+(c-(row.childElementCount-1)/2)*step
        const person=seat.querySelector('svg').cloneNode(true)
        if(seat.dataset.motion) person.setAttribute('data-motion',seat.dataset.motion)
        person.removeAttribute('class')
        person.setAttribute('x',x-step/2)
        person.setAttribute('y',y-gap*.98)
        person.setAttribute('width',step)
        person.setAttribute('height',gap*.98-font*1.18)
        tier.append(person)
        const name=seat.querySelector('span').textContent
        const size=Math.min(font,step*.86/name.length)
        tier.insertAdjacentHTML('beforeend',`<rect x="${x-step*.46}" y="${y-font*1.4}" width="${step*.92}" height="${font*1.4}" rx="${font*.6}" fill="#fff5d7"/>
          <text x="${x}" y="${y-font*.7+size*.35}" font-size="${size}" font-weight="bold" text-anchor="middle" font-family="Microsoft YaHei, sans-serif" fill="#583622">${esc(name)}</text>`)
      })
      stage.append(tier)
    })
    document.body.append(stage)
    try { return await FashionShow.capture(stage,'art/field.png') }
    finally { stage.remove() }
  }
  function patrol() {
    stopPatrol()
    const room=root.querySelector('.lesson')
    if(!room || !free()) return
    room.querySelector('#recess')?.remove()
    room.querySelector('#patrol')?.remove()
    room.querySelectorAll('.chatting').forEach(b=>b.remove())
    room.querySelectorAll('.onTour').forEach(b=>b.classList.remove('onTour'))
    if(room.classList.contains('vacant') || chosen || typed || responding || challenge) return
    if(recess) {
      ClassAisle.recess(room,ClassAisle.path(plan,project),people)
      if(lobby) return
    }
    const toggle=document.createElement('button')
    toggle.id='recess'
    toggle.textContent=recess?'上课啦':'去课间'
    toggle.setAttribute('aria-pressed',recess)
    toggle.onclick=()=>{
      audio.cue('schoolBell')
      recess=!recess
      draw()
    }
    const controls=room.querySelector('#classMore')||room
    controls.append(toggle)
    if(recess) return
    let turn=0
    function activity() {
      if(!room.isConnected) return
      if(!document.hidden && !document.querySelector('dialog[open]') && !room.querySelector('.aisleWalker')) {
        const kind=turn++%2?'nap':'wave'
        stopPupil=ClassAisle.idle(room,people,kind)
      }
      pupilTimer=setTimeout(()=>{
        stopPupil?.()
        stopPupil=null
        pupilTimer=setTimeout(activity,8500)
      },5200)
    }
    if(state.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
      pupilTimer=setTimeout(activity,8000)
    if(!teacher || !lobby || !fromFront) return
    const route=ClassAisle.path(plan,project)
    if(!route.length || !state.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const button=document.createElement('button')
    button.id='patrol'
    button.textContent='老师巡视'
    controls.append(button)
    const tour=()=>{
      clearTimeout(patrolTimer)
      stopWalk?.()
      stopPupil?.()
      stopPupil=null
      if(!room.isConnected || document.hidden || document.querySelector('dialog[open]')) return
      const source=room.querySelector('.classWelcome')
      stopWalk=ClassAisle.walk(room,ClassAisle.path(plan,project).reverse(),source,teacher)
      patrolTimer=setTimeout(tour,45000)
    }
    button.onclick=tour
    patrolTimer=setTimeout(tour,18000)
  }
  let delivery=0,recess=false
  let pickup
  const deliveryLabels=['上台领作业','课代表发作业','课代表收作业']
  const comments=[
    {label:'太棒了',mood:'joy',reply:'耶！我做到了！',time:860,eyes:5,smile:0},
    {label:'有进步',mood:'proud',reply:'下次还要进步！',time:1100,eyes:2,smile:1},
    {label:'再想想',mood:'think',reply:'我再检查一遍！',time:1450,eyes:4,smile:5}
  ]
  function reviewBook(p) {
    const panel=$('.classPrompt')
    root.querySelectorAll('#recall,#delivery,.turn button').forEach(b=>b.disabled=true)
    panel.innerHTML=`<div class="bookReview">${esc(p.name)} 正在走向讲台…</div>`
    pickup.move(1,220,()=>{
      audio.cue('turn')
      panel.innerHTML=`<div class="bookReview"><div>给 ${esc(p.name)} 的作业写句评语</div>
        ${comments.map(c=>`<button>${c.label}</button>`).join('')}</div>`
      ClassKeys.card(panel)
      panel.querySelectorAll('button').forEach((button,i)=>{
        button.onclick=()=>finishCall(p,comments[i])
      })
    })
  }
  function takeBook(comment,reward) {
    const {actor,move}=pickup
    const p=target()
    if(p.design) {
      actor.classList.add('customFace')
      actor.querySelector('.figure').outerHTML=portrait({...p,design:{...p.design,eyes:comment.eyes,smile:comment.smile}},true)
    }
    actor.dataset.mood=comment.mood
    actor.querySelector('b').textContent=comment.label
    actor.insertAdjacentHTML('beforeend','<span>'+comment.reply+'</span>')
    const panel=$('.classPrompt')
    panel.innerHTML=`<div class="bookReview" role="status">${esc(target().name)} · ${comment.label}<small>${reward}</small></div>`
    timer.start(()=>move(0,comment.time,advance),950)
  }
  function homework() {
    pickup=null
    const room=root.querySelector('.lesson')
    const button=document.createElement('button')
    button.id='delivery'
    button.textContent=deliveryLabels[delivery]+' ⇄'
    button.disabled=responding
    button.onclick=()=>{
      audio.cue('switch')
      delivery=(delivery+1)%deliveryLabels.length
      draw()
    }
    if(!course && queue.length>1 && plan.group<plan.grid[0].length) $('#expandLesson').before(button)
    if(!target()) return
    const rep=queue.at(-1)
    const desk=p=>room.querySelector('.pupil[data-index="'+people.indexOf(p)+'"]')
    const seat=desk(target())
    if(!seat) return
    if(!delivery) {
      pickup=ClassAisle.pickup(room,seat,target(),fromFront)
      return
    }
    if(rep===target()) return
    const route=ClassAisle.path(plan,project,+seat.dataset.column-1)
    ClassAisle.deliver(room,route,seat,rep,desk(rep),responding)
  }
  function draw() {
    stopPatrol()
    if(mode>=6) {
      life.draw(done,prompt,score?.summary)
      if(onField(mode)) setupPlay()
      return
    }
    if(mode>=4) {
      outdoors()
      if(mode===5) setupPlay()
      return
    }
    const lit = people.filter(p => p.lit).length
    const full = people.length && lit === people.length
    const title = esc(data.school+' · '+data.group)
    const board = free() ? (recess?'课间 · '+esc(data.group):title) : `${mode===2 && delivery?deliveryLabels[delivery]:modes.get(mode)}　${done} / ${queue.length}`
    const stage=course?'第 '+(course.at+1)+'/'+course.steps.length+' 项 · ':''
    tabs(photo()?classPhoto(title,full):room(stage+(free()?'自由点名 · 输入姓名拼音':board)))
    if(!photo()) {
      const scene=root.querySelector('.lesson')
      if(challenge) scene.classList.add(fromFront?'rollBook':'bookDelivery')
      else {
        scene.classList.add('furnished',lobby?'classLobby':'classPractice')
        if(!lobby) schedule.attach(scene)
      }
    }
    if(mode===2) homework()
    if(!photo()) $('#classGrowth').onclick=()=>ClassGrowth.show(root,data.life)
    if(challenge) {
      const room=root.querySelector('.lesson')
      room.dataset.game=challenge.task.id
      room.dataset.phase=ClassEvents.phase(challenge)
      room.querySelector('.turn')?.remove()
    }
    else turnPages(draw)
    root.querySelectorAll('.seat[data-index]').forEach(b=> b.onclick = () => {
      if (challenge || (!free() && !photo()) || responding) return
      audio.cue('switch')
      const p = people[+b.dataset.index]
      if(lobby) {
        if(student(p)) return pals.open(p)
        return showPanel(`<div class="staffPortrait">${portrait(p)}</div>
          <h2>${esc(label(p))}</h2><small>${esc(p.py)}</small>
          <p>${esc(data.school)} · ${esc(data.group)}</p>`,[['回教室',()=>{}]])
      }
      if(photo()) {
        begin(0,'free')
        photoReturn=true
      }
      chosen = p
      newPrompt()
      start = pageOf(p)
      typed = ''
      peek = false
      draw()
    })
    const panel = $('.classPrompt')
    if(lobby) {
      welcome()
      ClassKeys.lobby(root.querySelector('.classLobby'),identities,schedule)
      return
    }
    if (!queue.length) {
      panel.innerHTML = '<button>请先添加'+([1,2].includes(mode)?'同学':'班级成员')+'，点这里管理名单</button>'
      panel.firstChild.onclick = () => edit(data)
    } else if (photo()) {
      panel.textContent = '点一点还没点亮的伙伴，打出姓名拼音，邀请大家来合影！'
      if(full) {
        panel.innerHTML='<span role="status">全员到齐，笑一笑！</span><button id="saveGroup">保存班级合影</button>'
        const button=$('#saveGroup'),status=panel.querySelector('span')
        button.onclick=async()=>{
          button.disabled=true
          status.textContent='正在制作合影…'
          try {
            const png=await printClassPhoto()
            if(button.isConnected) status.textContent=await FashionShow.save(png)
          } catch { status.textContent='合影保存失败，请重试' }
          finally { button.disabled=false }
        }
      }
    } else if (!target() && !free()) {
      if(course) {
        const next=course.steps[course.at+1]
        const task=next===2?(course.collect?'收作业':'发作业'):next===17?'批改作业':ClassEvents.tasks.find(t=>t.id===next)?.name
        panel.innerHTML='<b>'+(mode===1?'同学们到齐啦！':'作业齐了！')+'</b><button id="nextStage">'+task+' ›</button>'
        $('#nextStage').onclick=()=>nextStage(course)
        return
      }
      panel.innerHTML = `🎉 ${mode===2?delivery===2?'作业都收齐啦':'作业都送到啦':'点名完成'}！<button id="againClass">再来一轮</button><button id="seeClass">看看合影</button>`
      $('#againClass').onclick = () => begin(mode)
      $('#seeClass').onclick = () => begin(3)
    } else {
      prompt()
      if(challenge) sceneTask()
    }
  }
  function prompt(message='') {
    if(pickup) {
      pickup.move(typed.length/inputKeys(target()).length,220)
      message ||= '拼出姓名，请同学上台领作业'
    }
    if(challenge) {
      const kind=ClassEvents.phase(challenge)
      message ||= ({
        party:challenge.index?'拼出姓名，邀请同学来庆生':'拼出寿星的名字，送上祝福',
        missing:'谁不见了？拼出刚才的名字',nap:'拼出名字，叫醒这位同学',
        cat:'找到小猫了！拼出课桌主人的名字',duty:'拼出名字，提醒这位同学轻声说话',
        wave:'拼出举手同学的名字，请他回答',plane:'拼出收件人的名字，传递纸飞机',
        riddle:'找对了！拼出这位同学的名字',recall:'默写姓名拼音，可以点「看一眼」'
      })[kind]
    }
    const exact = free() && !chosen && typed ? matches().filter(p=>keys(p)===typed) : []
    const p = target() || (typed && matches()[0])
    const show = !recalling() || peek
    const spelling=initials()?{py:inputKeys(p),name:''}:p
    const hint=initials()?'每个字只打拼音首字母':mode===2?(delivery===2?'拼出姓名，收回作业本':'拼出姓名，送出作业本'):mode<=1?(p?'输入拼音，不加空格和声调':'点击同学，或直接输入姓名拼音'):'用英文键盘，不打空格和声调，ü 按 V'
    $('.classPrompt').classList.toggle('nameRecall',!!(p && !challenge && mode<=1 && !typed && !show))
    $('.classPrompt').innerHTML = `<div class="assignment${p && mode<=2?' focusName':''}">${mode===2?'<b class="copybook">作业本</b>':''}
      <div>${p?(challenge && ClassEvents.phase(challenge)==='missing' && !peek && !responding?'？':esc(p.name)):'自由点名'}<small>${p && show?esc(p.py):mode>=6?'打出拼音':'打出姓名拼音'}</small></div></div>
      <div class="spelling"><div>${p && (typed || show) ? segmented(spelling,show):p?(mode>=6?'试着拼出拼音':'试着拼出这个名字'):'想认识哪位同学？'}</div>
      <small role="status">${message || (exact.length>1?'有同音的名字，点选一位吧':exact.length?'按回车确认，或继续输入':free()&&!chosen&&typed?'继续输入，随时可以换一位伙伴':hint)}</small></div>
      <div class="classActions">${mode>2?'<button id="recall"></button>':''}
      ${recalling()?'<button id="peek">看一眼</button>':''}
      ${free() && (typed||chosen)?'<button id="clearCall">重选</button>':''}</div>
      ${exact.length?`<div class="twins">${exact.map(p=>`<button data-pick="${people.indexOf(p)}">${esc(label(p))} · ${people.indexOf(p)+1}号</button>`).join('')}</div>`:''}`
    if(mode<=2 && p && show && p.name.length<=5) {
      const parts=root.querySelectorAll('.spelling .syllable')
      if(parts.length===[...p.name].length) {
        root.querySelector('.assignment').classList.add('aligned')
        parts[0].parentNode.classList.add('paired')
        parts.forEach((el,i)=>el.dataset.han=[...p.name][i])
      }
    }
    root.querySelector('#locatePupil')?.remove()
    if(mode<=2 && p && desks.includes(p) && start!==pageOf(p)) {
      const jump=document.createElement('button')
      jump.id='locatePupil'
      jump.textContent='回到第 '+(pageOf(p)/capacity+1)+' 页'
      jump.onclick=()=>{ start=pageOf(p);draw() }
      root.querySelector('.turn').append(jump)
    }
    const toggle=root.querySelector('#recall')
    if(toggle) {
      toggle.hidden=!!(course || challenge)
      toggle.textContent=(recalling()?'默写':'跟打')+' ⇄'
      toggle.onclick = () => {
        audio.cue('switch')
        if(score) score.recall=!score.recall
        else recall=!recall
        peek=false
        prompt()
      }
    }
    if ($('#peek')) $('#peek').onclick = () => { audio.cue('pen'); attempt.helped=true; peek=true; prompt() }
    if(challenge) $('#clearCall').remove()
    if(mode<=2) ClassKeys.practice(root)
    if ($('#clearCall')) $('#clearCall').onclick = () => {
      newPrompt()
      chosen=null
      typed=''
      peek=false
      prompt()
    }
    root.querySelectorAll('[data-pick]').forEach(b=> b.onclick = () => finishCall(people[+b.dataset.pick]))
    root.querySelectorAll('.seat').forEach(b=>{
      const person=people[+b.dataset.index]
      b.classList.toggle('focusSeat',person===p)
      if(free() && !fromFront && !challenge && b.classList.contains('pupil')){
        // Only the classmate being greeted turns round. Leave the desks in place.
        const face=b.querySelector('.portrait')
        if(person===p && !face) b.insertAdjacentHTML('afterbegin',portrait(person,false,'desk'))
        if(person!==p) face?.remove()
      }

      if(person===p && student(person) && fromFront && (!challenge || responding || ClassEvents.phase(challenge)==='wave')) b.dataset.motion='wave'
      else delete b.dataset.motion
    })
    if(!challenge && mode<=1) {
      const previous=root.querySelector('.pupil:has([data-reaction=think])')
      const thinking=attempt.misses>=2 && root.querySelector('.pupil.focusSeat')
      if(previous && previous!==thinking) Characters.react(previous)
      if(thinking) Characters.react(thinking,'think')
    }
    if(mode===5) {
      const buddy=root.querySelector('.buddy[data-index="'+people.indexOf(p)+'"]')
      if(typed) buddy.classList.add('invited')
      buddy.style.setProperty('--approach',typed.length/keys(p).length)
    }
    if(mode>=6) life.move(done,typed.length,inputKeys(p).length)
  }
  function finishCall(p,comment) {
    if (responding) return
    if(mode===2 && !delivery && !comment) {
      if(start!==pageOf(p)) { start=pageOf(p); draw() }
      return reviewBook(p)
    }
    challengeClock?.pause(true)
    if(challenge?.task.id==='plane') challenge.origin=root.querySelector('.eventToken')?.getBoundingClientRect()
    responding = true
    chosen = p
    if(mode>=6) {
      life.complete(p,done===queue.length-1,false,mode,initials())
      if(score && done===queue.length-1) score.finish(queue.length)
      if(people.includes(p)) p.lit=true
      prompt()
      life.success(done)
      root.querySelectorAll('.classActions button').forEach(b=>b.disabled=true)
      if(done===queue.length-1) audio.win()
      else if(mode!==14) audio.cue(mode===6?'boost':'step')
      timer.start(advance,900)
      return
    }
    start = pageOf(p)
    p.lit = true
    if(course && !challenge) course.done=done+1
    if(mode<=2) ClassGrowth.add(data.life)
    const prize=Campus.record(data,p,mode)
    const coins=life.complete(p,!free() && done===queue.length-1,!!prize,mode)
    if(score && done===queue.length-1) score.finish(queue.length)
    if(saveClass(data) && prize) Missions.campus(data)
    if(comment) {
      if(done===queue.length-1) audio.win()
      else audio.cue('flip')
      return takeBook(comment,(prize || '✓ '+p.name+' 已点亮')+'　'+coins)
    }
    if(mode>=4) prompt()
    else draw()
    const seat = root.querySelector(`[data-index="${people.indexOf(p)}"]`)
    if(mode>=4) seat.classList.add('invited')
    if(challenge) {
      const x=seat.getBoundingClientRect().left
      seat.classList.toggle('replyLeft',x>root.getBoundingClientRect().left+root.clientWidth*.65)
    }
    seat.classList.add('answer')
    if(mode<=1 && fromFront && student(p)) {
      // Reveal the uniform below the waist as the pupil rises behind the desk.
      const figure=seat.querySelector('.portrait')
      figure.outerHTML=portrait(p,true,'desk')
      const standing=seat.querySelector('.figure')
      standing.setAttribute('viewBox','-5 -3 110 112')
      standing.setAttribute('class','portrait figure rollReply')
    }
    if(mode===4 || mode===5) Characters.react(seat,mode===4?'thanks':'cheer')
    if(challenge && ClassEvents.phase(challenge)==='party') {
      Characters.react(seat,challenge.index?'cheer':'thanks')
      root.querySelectorAll('.pupil:not(.answer)').forEach((peer,i)=>Characters.react(peer,'clap',i%4*50))
    }
    if(mode>=4) $('.talk').textContent=mode===4?'早上好，'+p.name+'！':'好呀，我来了！'
    else seat.insertAdjacentHTML('beforeend', `<b>${challenge?({party:challenge.index?'我来啦！':'谢谢祝福！',cat:'找到啦！',nap:'我醒啦！',duty:'我会轻声说话',plane:'接住啦！'}[ClassEvents.phase(challenge)]||'到！'):mode===2 && delivery===2?'交好啦！':mode===2?'谢谢你！':student(p)?'到！':'你好呀！'}</b>`)
    const panel = $('.classPrompt')
    if (mode===2) {
      const book = $('.copybook')
      const rep=root.querySelector('.delivering')
      const origin=book.getBoundingClientRect()
      const frame=element=>{
        const rect=element.getBoundingClientRect()
        return {transform:`translate(${rect.left+rect.width/2-origin.left-origin.width/2}px,${rect.top+rect.height/2-origin.top-origin.height/2}px) rotate(-12deg) scale(.72)`}
      }
      const frames=[rep?frame(rep):{},frame(seat)]
      if(state.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches)
        book.animate(delivery===2?frames.reverse():frames,{duration:640,fill:'forwards',easing:'ease-in-out'})
    }
    panel.querySelector('.spelling small').textContent = (prize || '✓ '+p.name+' 已点亮')+'　'+coins
    panel.querySelectorAll('button').forEach(b=>b.disabled=true)
    if(!free() && done===queue.length-1) audio.win()
    else audio.cue(prize?'treasure':mode===2?'flip':'step')
    timer.start(advance,1100)
  }
  function advance() {
    newPrompt()
    timer.clear()
    responding=false
    if(challenge) {
      const round=challenge
      if(++round.index===round.list.length) return finishEvent(round)
      round.waiting=false
      chosen=round.list[round.index]
      typed=''
      peek=false
      start=pageOf(chosen)
      draw()
      challengeClock.pause(!!round.study)
      return
    }
    if(photoReturn) return begin(3)
    if (!free()) done++
    chosen = null
    typed = ''
    peek = false
    if (mode<6 && target()) start = pageOf(target())
    draw()
  }
  function moveSeat(key) {
    const seats=[...root.querySelectorAll('.lesson .pupil:not(:disabled),.lesson .floorSpot,.photo .seat:not(:disabled)')]
    // Rebuilding the room during a swap can release native button focus.
    const current=seats.includes(document.activeElement)?document.activeElement:seats.find(s=>s.matches('[data-swap].focusSeat'))
    if(!current) return (seats.find(s=>s.matches('.myDesk'))||seats[0])?.focus()
    const dx={ArrowLeft:-1,ArrowRight:1}[key]||0
    const dy={ArrowUp:-1,ArrowDown:1}[key]||0
    const center=el=>{
      const rect=el.getBoundingClientRect()
      return [rect.x+rect.width/2,rect.y+rect.height/2]
    }
    const [x,y]=center(current)
    let best=Infinity,next
    for(const seat of seats) {
      const [u,v]=center(seat)
      const along=dx*(u-x)+dy*(v-y),across=Math.abs(dy*(u-x)-dx*(v-y))
      const sameRow=seat.dataset.row?seat.dataset.row===current.dataset.row:seat.parentElement===current.parentElement
      if(along<1 || (dx ? !sameRow : sameRow)) continue
      const cost=along+across*.75
      if(cost<best) {best=cost;next=seat}
    }
    next?.focus({preventScroll:true})
  }
  function key(e) {
    if(!editor.open && ClassKeys.key(root,e)) return
    if (e.defaultPrevented || editor.open || root.querySelector('dialog[open]')) return
    if(playground.key(e)) return
    if(e.key==='Escape' && !e.isComposing && lessonScreen.active()) {
      e.preventDefault()
      lessonScreen.restore()
      return
    }
    const viewing=root.querySelector('.living.viewing')
    if(viewing && !e.defaultPrevented && !e.isComposing) {
      const control={Escape:'#roomView',ArrowLeft:'[data-step="-1"]',ArrowRight:'[data-step="1"]'}[e.key]
      if(control) {
        e.preventDefault()
        viewing.querySelector(control).click()
        return
      }
    }
    const onMap=root.querySelector('.mapBar[data-scene="school"]')
    const inRoom=root.querySelector('.classLobby')
    const arranging=root.querySelector('#seatDone')
    const picking=challenge?.waiting && ['cat','duty','riddle'].includes(ClassEvents.phase(challenge))
    const seatNavigation=inRoom || picking || arranging || root.querySelector('.photo')
    if((seatNavigation || onMap) && !e.defaultPrevented && !e.isComposing && e.keyCode!==229 &&
       !e.repeat && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey &&
       !root.querySelector(':popover-open') && !e.target.closest('input,textarea,select,[contenteditable]')) {
      if(seatNavigation && /^Arrow(Up|Down|Left|Right)$/.test(e.key)) {
        e.preventDefault()
        return moveSeat(e.key)
      }
      if(!inRoom && !onMap && !picking) {
        if(e.key==='Escape') {
          e.preventDefault()
          return (arranging || $('#backClass')).click()
        }
        return
      }
      if(picking) {
        if(e.key==='Escape') home()
        return
      }
      if(/^[123]$/.test(e.key)) {
        e.preventDefault()
        return identities.switchTo(Number(e.key)-1)
      }
      if(e.key===' ' && !e.target.closest('button,a')) {
        e.preventDefault()
        return root.querySelector(inRoom?'#classAction':'.followTime')?.click()
      }
      if(inRoom && e.key==='Escape') {
        e.preventDefault()
        return $('#campusHome').click()
      }
    }
    if (root.querySelector('.campusMap')) return campus.mapKey(e)
    if (grading) return grading.key(e)
    if(!challenge && ClassKeys.browse(root,e,(typed || attempt?.missed) && !responding)) return
    if(lobby && (e.defaultPrevented || e.keyCode===229 || e.isComposing ||
       root.querySelector(':popover-open') || e.target.closest('input,textarea,select,[contenteditable]'))) return
    if(lobby && e.key==='Enter' && !document.activeElement.matches('button')) {
      e.preventDefault()
      return $('#schoolDay').click()
    }
    if(challenge && e.key==='Escape') return home()
    if(challenge?.waiting) return
    const wearer=root.querySelector('#wearer')
    if (wearer) {
      if (e.isComposing || e.keyCode===229 || e.shiftKey || document.activeElement.matches('input,textarea,select,[contenteditable]') || root.querySelector('.dedup')) return
      const step={ArrowLeft:-1,ArrowRight:1}[e.key]
      if (!step) return
      e.preventDefault()
      wearer.selectedIndex=(wearer.selectedIndex+step+wearer.length)%wearer.length
      wearer.dispatchEvent(new Event('change'))
      return
    }
    if (/^[123]$/.test(e.key) && !e.isComposing && !e.ctrlKey && !e.altKey && !e.metaKey) {
      const option=root.querySelectorAll('.playChoices [data-option],.scene16 + .lifePrompt .guess')[Number(e.key)-1]
      if(option) {
        e.preventDefault()
        option.click()
        return
      }
    }
    if (!root.querySelector('.spelling')) return
    if (e.isComposing || e.keyCode===229) {
      $('.spelling small').textContent='请切换到英文输入法'
      return
    }
    if (!/^[a-z]$/i.test(e.key) && !['Backspace','Enter','Escape'].includes(e.key)) return
    if (e.key==='Enter' && document.activeElement.matches('button')) return
    e.preventDefault()
    document.activeElement.blur()
    if (responding) {
      advance()
      if (challenge?.waiting || root.querySelector('dialog[open]') || !root.querySelector('.spelling')) return
    }
    if (!free() && !target()) return
    if (e.key==='Escape') {
      if(challenge) return begin(0)
      newPrompt()
      typed=''
      chosen=null
      return prompt()
    }
    if (e.key==='Backspace') {
      attempt.misses=0
      attempt.guided=true
      if(score && typed) {
        score.breakCombo()
        playground.update()
      }
      typed=typed.slice(0,-1)
      return prompt()
    }
    const pool = target() ? [target()] : matches()
    if (e.key==='Enter') {
      const exact = pool.filter(p=>inputKeys(p)===typed)
      if (exact.length===1) finishCall(exact[0])
      else if (exact.length>1) prompt('有同音的名字，点选一位吧')
      return
    }
    const next = typed+e.key.toLowerCase()
    const options = pool.filter(p=>inputKeys(p).startsWith(next))
    const q=target() || (pool.length===1 ? pool[0] : null)
    // Initials count as key practice only. Do not grade the full name or its syllables.
    const expected=q?inputKeys(q).toUpperCase():''
    const item=q && !initials() ? {text:people.includes(q)?'':q.name,keys:expected,pinyin:syllables(q).join(' ')} : null
    Learning.press({module:'campus',course:String(mode),campus:true,attempt,item,pos:typed.length,
      actual:e.key.toUpperCase(),target:expected[typed.length] ?? null,correct:options.length>0,
      hinted:peek,recall:recalling() && !peek})
    life.press(initials()?null:q,typed.length,options.length>0)
    if(score) {
      score.press(options.length>0)
      playground.update()
    }
    if (!options.length) {
      if(mode<=2) audio.cue('retry')
      if(challenge) challenge.errors++
      if(mode<=2 && q && (attempt.misses=(attempt.misses||0)+1)>=2)
        return prompt('再试一次，下一键是 '+expected[typed.length])
      if ((mode===14 || mode===16) && (!recalling() || peek)) {
        return prompt('再试一次，下一键是 '+inputKeys(target())[typed.length].toUpperCase())
      }
      return prompt('这个字母不太对，再试一试吧！')
    }
    attempt.misses=0
    typed=next
    audio.hit(typed.length)
    if (options.length===1 && inputKeys(options[0])===typed) return finishCall(options[0])
    if (mode<6 && start!==pageOf(options[0])) { start=pageOf(options[0]); draw() }
    else prompt()
  }


  function edit(source) {
    let draft = structuredClone(source)
    editor.innerHTML = `<div class="rosterBar"><strong>班级档案</strong>
      <button id="backup">备份当前存档</button><button id="restore">恢复备份</button>
      <input type="file" accept=".json" hidden><button id="emptyClass">清空名单</button></div>
      <div class="rosterBar rosterNames"><label>学校 <input id="schoolName" maxlength="30"></label>
      <label>班级 <input id="groupName" maxlength="30"></label>
      <label>社区 <input id="communityName" maxlength="30" placeholder="成长社区"></label></div>
      <div id="namePreview"></div>
      <textarea rows="2" placeholder="从 Excel 粘贴，每行一人，按姓名、性别、身份、拼音排列。只填姓名也可以。&#10;例如　陈思涵　女　同学　chen si han"></textarea>
      <div class="rosterBar"><button id="addRow">＋ 单个添加</button><button id="parse">粘贴到名单</button>
      <span id="warnings" role="status"></span></div>
      <div class="rosterRows"></div>
      <div class="rosterBar"><small>仅保存在本机。请核对读音，备份文件含姓名，请妥善保管。</small>
      <button id="cancelClass">取消</button><button id="saveClass">保存班级</button></div>`
    const rows = $('.rosterRows'), batch = editor.querySelector('textarea')
    const warn = msg => $('#warnings').textContent = msg
    function review() {
      const names = draft.people.map(p=>p.name)
      rows.querySelectorAll('small').forEach((s,i)=>{
        const name = names[i]
        s.textContent = names.indexOf(name)!==names.lastIndexOf(name)?'重名':
          [...name].some(c=>pinyinPro.pinyin(c,{multiple:true,type:'array'}).length>1)?'多音字':''
      })
      warn(names.length+' 人 · 保存前可修改拼音')
    }
    function render() {
      const options = (items,v)=>items.map(t=>`<option ${t===v?'selected':''}>${t}</option>`).join('')
      rows.innerHTML = draft.people.map((p,i)=>`<div>
        ${i+1}<input aria-label="姓名" maxlength="10" value="${esc(p.name)}" placeholder="姓名">
        <select aria-label="性别">${options(genders,p.gender)}</select>
        <select aria-label="身份">${options(roles,p.role)}</select>
        <input aria-label="拼音" maxlength="60" value="${esc(p.py)}" placeholder="自动生成拼音">
        <small></small><button>移除</button></div>`).join('')
      Array.from(rows.children).forEach((row,i)=>{
        const [name,gender,role,py,flag,remove] = row.children
        const p = draft.people[i]
        name.oninput = () => {
          p.name=name.value.trim()
          p.py=py.value=reading(p.name)
          p.lit=false
          delete p.practice
        }
        name.onchange=review
        gender.onchange=()=>p.gender=gender.value
        role.onchange=()=>p.role=role.value
        py.oninput=()=>{p.py=py.value.trim();delete p.practice}
        remove.onclick=()=>{draft.people.splice(i,1); render()}
      })
      review()
    }
    function previewNames() {
      const value=id=>$(id).value.trim()
      $('#namePreview').textContent=[value('#schoolName')||'学校',value('#groupName')||'班级',value('#communityName')||'成长社区'].join('  ·  ')
    }
    $('.rosterNames').oninput=previewNames
    function loadDraft(d) {
      draft=d
      $('#schoolName').value=d.school
      $('#groupName').value=d.group
      $('#communityName').value=d.communityName ?? ''
      previewNames()
      batch.value=''
      render()
    }
    loadDraft(draft)
    if (draft.demo) warn('首次添加会替换示例名单')
    function append(list) {
      if (list.length+(draft.demo?0:draft.people.length)>200) return warn('每班最多 200 人')
      if (draft.demo) {
        draft.people=[]
        delete draft.rewards
        delete draft.stars
        delete draft.decor
        const personal={}
        for(const key of ['coins','drops','dropProgress','furniture','placed','layout','pieces','memories','nursery','season','stickers','badge'])
          if(draft.life?.[key]!==undefined) personal[key]=draft.life[key]
        draft.life=personal
      }
      draft.demo=false
      draft.people.push(...list)
      render()
      rows.lastElementChild.querySelector('input').focus()
    }
    $('#addRow').onclick=()=>append([{name:'',py:'',gender:'未设置',role:'同学',lit:false}])
    $('#parse').onclick=()=>{
      if (!batch.value.trim()) return warn('请先粘贴名单')
      const list=[]
      for (const line of batch.value.split(/\r?\n/)) {
        if (!line.trim()) continue
        const [name,g,r,...rest]=(line.includes('\t')?line.split('\t'):line.trim().split(/[\s,，]+/)).map(t=>t.trim())
        if (name==='姓名') continue
        const gender=g||'未设置',role=r||'同学'
        if (!genders.includes(gender)||!roles.includes(role)||!name||name.length>10)
          return warn('请检查第 '+(list.length+1)+' 人的姓名、性别和身份')
        const custom=rest.join(' ').trim()
        list.push({name,gender,role,py:custom && /^[a-z]+$/.test(letters(custom))?custom:reading(name),lit:false})
      }
      if (!list.length) return warn('没有找到姓名')
      if (list.length+(draft.demo?0:draft.people.length)>200) return warn('每班最多 200 人')
      append(list)
      batch.value=''
    }
    $('#emptyClass').onclick=()=>{draft.people=[];draft.demo=false;render();warn('保存后才会清空，可取消')}
    $('#backup').onclick=()=>{
      const a=document.createElement('a')
      a.href=URL.createObjectURL(new Blob([JSON.stringify(source)],{type:'application/json'}))
      a.download='花瓣打字-班级备份.json'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),30000)
    }
    const file=editor.querySelector('[type=file]')
    $('#restore').onclick=()=>file.click()
    file.onchange=async()=>{
      if (!file.files.length) return
      try {
        if (file.files[0].size>8*1024*1024) throw Error()
        const d=JSON.parse(await file.files[0].text())
        if (!valid(d)) throw Error()
        loadDraft(d)
        warn('已预览备份，保存后替换')
      } catch { warn('备份无效，名单未变更') }
      file.value=''
    }
    $('#cancelClass').onclick=()=>editor.close()
    $('#saveClass').onclick=()=>{
      if (batch.value.trim()) return warn('请先点「粘贴到名单」')
      draft.school=$('#schoolName').value.trim()
      draft.group=$('#groupName').value.trim()
      draft.communityName=$('#communityName').value.trim()
      if (!draft.communityName) delete draft.communityName
      draft.demo=false
      if (!valid(draft)) return warn('请补全学校、班级、姓名和有效拼音')
      if (!saveClass(draft)) return warn('本机存储失败，请检查磁盘空间')
      editor.close()
      mount(false)
    }
    editor.onclose=()=>editor.replaceChildren()
    editor.showModal()
  }
  function resetProgress() {
    const raw=Profiles.store.getItem(storage)
    if(!raw) return
    const profile=JSON.parse(raw)
    if(!valid(profile)) throw Error('Invalid classroom archive')
    for(const k of ['stars','unlockedThemes','decor','life','rewards']) delete profile[k]
    for(const p of profile.people) {
      p.lit=false
      delete p.visits
      delete p.home
      delete p.practice
    }
    Profiles.store.setItem(storage,JSON.stringify(profile))
  }
  function gameCast() {
    const roster=people || []
    const peer=roster.find(p=>student(p) && !p.resident)
    const adult=roster.find(p=>p.role==='老师')
    return {peer:peer || {face:0,outfit:2},teacher:adult || {face:14,outfit:4}}
  }
  // Always read the active profile, even before the classroom has been mounted.
  function storyCompanion() {
    let archive
    try { archive=JSON.parse(Profiles.store.getItem(storage)) }
    catch { return Outings.companionInfo({}) }
    return Outings.companionInfo(valid(archive) && archive.life || {})
  }
  function grantSeeds(seeds) {
    try {
      const archive=JSON.parse(Profiles.store.getItem(storage)) ?? structuredClone(demo)
      if(!valid(archive)) throw Error()
      Nursery.grant(archive.life??={},seeds)
      if(saveClass(archive)) return seeds
    } catch { $('#saveError').hidden=false }
    return []
  }
  let coinTimer
  function typingCoin() {
    // Other pages may have changed the garden since the last campus visit.
    try {
      const raw=Profiles.store.getItem(storage)
      const archive=raw===null?structuredClone(demo):JSON.parse(raw)
      if(!valid(archive)) throw Error()
      const account=archive.life ??= {}
      if(typeof account!=='object' || Array.isArray(account)) throw Error()
      const coins=account.coins ?? 0
      if(!Number.isSafeInteger(coins+1) || coins<0) throw Error()
      const water=account.drops ?? 0
      if(!Number.isSafeInteger(water+1) || water<0) throw Error()
      account.coins=coins+1
      account.drops=water+1
      if(!saveClass(archive)) return false
      if(page==='water' && $('#gardenDrops')) {
        $('#gardenDrops').textContent=account.drops
        $('#mapMall').textContent='🪙 '+account.coins+' · 校园商城'
      }
      const note=$('#typingCoin') || document.body.appendChild(document.createElement('div'))
      note.id='typingCoin'
      note.setAttribute('role','status')
      note.textContent='按对 10 次 · 🪙 +1　💧 +1 · 共 '+account.coins+' 币'
      note.hidden=false
      clearTimeout(coinTimer)
      coinTimer=setTimeout(()=>note.hidden=true,1500)
      return true
    } catch {
      $('#saveError').hidden=false
      return false
    }
  }
  return {mount,leave,key,visitHome:()=>life.cottage(),resetProgress,gameCast,storyCompanion,grantSeeds,typingCoin,playerRoster,refreshPlayer,segmented,syllables}
})()
