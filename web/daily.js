'use strict'
window.Daily = (() => {
  const size=10
  let group
  const reasons={weak:'再练一练',due:'到期复习',course:'当前课程',known:'温故知新'}
  const day=()=>{
    const d=new Date()
    return [d.getFullYear(),d.getMonth()+1,d.getDate()].join('-')
  }
  const allowed=keys=>typeof keys==='string' && /^[A-Z0-9;,./ ]{1,32}$/.test(keys)
  const valid=p=>p?.day===day() && Array.isArray(p.tasks) && p.tasks.length===size &&
    p.tasks.every(t=>allowed(t?.keys) && Object.hasOwn(reasons,t.reason) &&
      typeof t.title==='string' && typeof t.course==='string' &&
      (!t.item || (t.item.keys===t.keys && (!t.item.pinyin || typeof t.item.pinyin==='string')))) &&
    Number.isInteger(p.index) && p.index>=0 && p.index<=size &&
    Number.isInteger(p.pos) && p.pos>=0 && (p.index===size || p.pos<p.tasks[p.index].keys.length) &&
    p.attempt && typeof p.attempt==='object' && !Array.isArray(p.attempt) &&
    Number.isInteger(p.clean) && p.clean>=0 && p.clean<=p.index
  const current=()=>valid(Learning.daily())?Learning.daily():null
  const mix=PracticeUtils.shuffled
  const plain=s=>PracticeUtils.syllable(s).toUpperCase()
  const display=k=>k===' '?'空格':k
  function lesson(n,focus) {
    const {keys,title}=lessons[state.learn]
    const chunk=Array.from({length:4},(_,i)=>keys[(n*3+i)%keys.length])
    if (focus) chunk[0]=chunk[2]=focus
    return {title:focus?'找一找 '+display(focus):title,keys:chunk.join(''),course:'learn'+state.learn}
  }
  function word(w) {
    if (!w) return
    return {title:w.text,keys:w.keys,item:{keys:w.keys,text:w.text,pinyin:w.pinyin||''},
      course:[w.pinyin?'zh':'en',w.book,w.unit].join('/')}
  }
  function resolve(r,i) {
    const [kind,a,b,...tail]=r.id.split('/')
    if (kind==='key' && /^[A-Z0-9;,./ ]$/.test(r.id.slice(4))) return lesson(i,r.id.slice(4))
    if (kind==='en') return word(School.bank('en').find(w=>w.keys===a))
    if (kind==='zh' && a) return word(School.bank('zh').find(w=>w.text===a && w.keys===b))
    if (kind==='sound') {
      const w=SchoolChinese.find(w=>w.pinyin.split(' ').some(s=>plain(s)===a))
      if (w) return {...word(w),focus:a.toLowerCase()}
      if (/^[A-Z]{1,8}$/.test(a)) return {title:'拼音 '+a.toLowerCase(),keys:a,course:'sound',sound:a}
    }
    if (kind!=='question') return
    const question=tail.join('/')
    const course=a+'/'+b
    if (a==='math') {
      const q=Homework.review(question,Number(b))
      if (q) return {title:q.name,keys:q.answer,course,question}
    } else {
      const bank=School.bank(a)
      const task=word(bank.find(w=>w.book===b && w.text===question))
      if (task) return {...task,course,question}
    }
  }
  function build() {
    const entries=Learning.entries()
    const tasks=[],used=new Set()
    function add(task,reason,campus=false) {
      if (!task || !allowed(task.keys) || used.has(task.keys)) return
      used.add(task.keys)
      tasks.push({...task,reason,campus})
    }
    // Reserve six review slots, including overdue items even with many weak keys.
    const weak=entries.filter(r=>r.score>1)
    const due=entries.filter(r=>r.score===1).sort((a,b)=>a.due-b.due)
    // Mix distinct skills before adding more of the same kind of review.
    const seen=new Set()
    const first=[],rest=[]
    for (const r of weak) {
      const kind=r.id.split('/')[0]
      if (seen.has(kind)) rest.push(r)
      else first.push(r)
      seen.add(kind)
    }
    const focus=first.concat(rest)
    const review=[...focus.slice(0,4),...due.slice(0,2),...focus.slice(4),...due.slice(2)]
    for (const r of review) {
      if (tasks.length===6) break
      add(resolve(r,tasks.length),r.score>1?'weak':'due',r.campus)
    }
    for (const r of mix(entries.filter(r=>!r.score && r.streak>=3))) {
      const count=tasks.length
      add(resolve(r,count),'known',r.campus)
      if (tasks.length>count) break
    }
    // A brand-new child starts with familiar keys, not the default third-grade book.
    const active=state.wordRounds?.['course-'+School.identity()] || state.useWords
    const words=active?mix(School.pool()):[]
    for (let i=0;tasks.length<size;i++) {
      if (words.length && i%2===0) {
        add(word(words.pop()),'course')
        continue
      }
      const task=lesson(i)
      // Try other sequences before repeating a beginner's four-key exercise.
      for (let j=0;j<12 && used.has(task.keys);j++) {
        const pool=lessons[state.learn].keys
        task.keys=Array.from({length:4},()=>pool[Math.floor(Math.random()*pool.length)]).join('')
      }
      if (used.has(task.keys)) tasks.push({...task,reason:'course'})
      else add(task,'course')
    }
    return {day:day(),tasks:mix(tasks),index:0,pos:0,clean:0,attempt:{}}
  }
  function clearCampus(plan) {
    if (!valid(plan)) return
    const next={...plan,tasks:plan.tasks.map((t,i)=>t.campus?{...lesson(i),reason:'course'}:t)}
    if (plan.tasks[plan.index]?.campus) { next.pos=0;next.attempt={} }
    return next
  }
  function refresh() {
    const p=current()
    const n=p?.index || 0
    $('#today small').textContent=n===size?'今天已完成 ✓':n || p?.pos || p?.attempt.retry?'继续练习 · '+n+' / '+size:'为你选题 · '+size+' 题'
  }
  function init() {
    $('#today').onclick=open
    refresh()
    window.addEventListener('focus',refresh)
    function midnight() {
      const now=new Date()
      const next=new Date(now.getFullYear(),now.getMonth(),now.getDate()+1)
      setTimeout(()=>{refresh();midnight()},next-now+50)
    }
    midnight()
  }
  function open() {
    let p=current()
    if (!p) {
      p=build()
      Learning.saveDaily(p)
    }
    if (p.index===size) return done(p)
    popup('<div class="dailyPanel"><h2>今日推荐练习</h2><p id="dailyIntro"></p><div id="dailyList"></div><button class="primary" id="dailyStart"></button></div>')
    $('#dailyIntro').textContent=Profiles.name()+' · '+(p.index?'已完成 '+p.index+' / '+size+' 题，今天还剩 '+(size-p.index)+' 题。':'跟花花一起练 '+size+' 题，随时可以停下来。')
    for (const reason of Object.keys(reasons)) {
      const group=p.tasks.filter(t=>t.reason===reason)
      if (!group.length) continue
      const row=document.createElement('div')
      const label=document.createElement('b')
      label.textContent=reasons[reason]
      const sample=document.createElement('span')
      sample.textContent=[...new Set(group.map(t=>t.focus||t.title))].slice(0,3).join('、')
      const count=document.createElement('strong')
      count.textContent=group.length+' 题'
      row.append(label,sample,count)
      $('#dailyList').append(row)
    }
    $('#dailyStart').textContent=p.index||p.pos||p.attempt.retry?'继续练习':'开始练习'
    $('#dailyStart').onclick=()=>{
      if (current()!==p) return open()
      start(p)
    }
  }
  function practice(entries,back,backLabel) {
    const tasks=[]
    // Alternate both directions of a confusion, away from the saved daily plan.
    const letters=entries.map(r=>r.id.startsWith('key/')?r.id.slice(4):'')
    if (letters.length===2 && letters.every(k=>k.length===1 && allowed(k))) {
      const [a,b]=letters
      for (const pattern of ['0011','0101','1001','1010']) {
        const keys=[...pattern].map(n=>letters[+n]).join('')
        tasks.push({title:display(a)+' 和 '+display(b),keys,course:'pair',reason:'weak'})
      }
    }
    for (const r of tasks.length?[]:entries) {
      if (r.final) {
        const examples=SchoolChinese.filter(w=>w.pinyin.split(' ').some(s=>plain(s).endsWith(r.final)))
        for (const w of mix(examples).slice(0,2)) tasks.push({...word(w),focus:r.final.toLowerCase(),reason:'weak'})
        continue
      }
      let t=r.garden || resolve(r,tasks.length)
      const raw=r.id.slice(r.id.indexOf('/')+1)
      if (r.id.startsWith('key/') && /^[0-9]$/.test(raw)) t={title:'数字键 '+raw,keys:raw.repeat(3),course:'numbers'}
      if (r.id.startsWith('zh//')) t={title:'拼音跟打',keys:r.id.slice(4),course:'sound',item:{text:'',keys:r.id.slice(4),pinyin:r.id.slice(4)}}
      if (!t && r.id.startsWith('en/')) t={title:'英语跟打',keys:raw,course:'en',item:{text:'',keys:raw}}
      if (!t || !allowed(t.keys)) continue
      tasks.push({...t,reason:r.score===1?'due':r.score?'weak':'known',campus:r.campus||false})
      if (tasks.length===5) break
    }
    if (!tasks.length) return false
    if (tasks.length===1 && letters[0]?.length===1) {
      const k=letters[0]
      for (let i=1;i<4;i++) {
        const keys=lesson(i,k).keys
        tasks.push({...tasks[0],keys:i%2?[...keys].reverse().join(''):keys})
      }
    }
    start({tasks,index:0,pos:0,clean:0,attempt:{},back,backLabel})
    return true
  }
  function precision(m) {
    const keys=lessons[state.learn].keys
    const tasks=Array.from({length:m.goal/5},(_,i)=>({
      title:m.rule,keys:Array.from({length:5},(_,j)=>keys[(i*5+j)%keys.length]).join(''),
      course:'precision',reason:'course'
    }))
    popup('')
    start({tasks,index:0,pos:0,clean:0,attempt:{},mission:m,backLabel:'返回成长任务',
      back:()=>{dialog.close();Honors.open(m.id)}})
  }
  function start(p) {
      group=p.back?p:null
      $('article').innerHTML='<div id="dailyRun" class="dailyPanel" tabindex="-1"><h2>今日推荐练习</h2><div class="dailyTrack"></div><p id="dailyReason"></p><strong id="dailyTitle"></strong><div id="dailyKeys"></div><p role="status" id="dailyTip"></p><div class="choices"><button id="dailyStop">稍后继续</button><button id="dailyHint">看一眼</button></div></div>'
      if (group) {
        $('#dailyRun h2').textContent=p.mission?.name||'针对练习'
        $('#dailyStop').textContent=p.backLabel||'返回报告'
      }
      $('#dailyStop').onclick=p.back || (()=>dialog.close())
      $('#dailyHint').onclick=()=>{
        if (!group && current()!==p) return open()
        p.attempt.hinted=true
        if (!group) Learning.saveDaily(p)
        paint(p)
      }
      $('#dailyRun').focus()
      paint(p)
      Learning.cue()
  }
  function paint(p,miss=false) {
    const t=p.tasks[p.index]
    const recall=!!t.question || (t.item?.text && t.reason!=='course' && !(group && t.focus))
    const reveal=!recall || p.attempt.hinted
    $('.dailyTrack').innerHTML=p.tasks.map((_,i)=>'<i class="'+(i<p.index?'past':i===p.index?'now':'')+'"></i>').join('')
    $('#dailyReason').textContent='第 '+(p.index+1)+' / '+p.tasks.length+' 题 · '+reasons[t.reason]+(t.focus?' · '+t.focus:'')
    $('#dailyTitle').textContent=t.title
    const keys=$('#dailyKeys')
    keys.replaceChildren()
    for (let i=0;i<t.keys.length;i++) {
      const el=document.createElement('span')
      el.textContent=i<p.pos||reveal?display(t.keys[i]):'·'
      el.className=i<p.pos?'past':i===p.pos?'now':''
      keys.append(el)
    }
    $('#dailyHint').hidden=!!reveal
    const finger=fingerFor(t.keys[p.pos])
    const hand=finger===8?'':finger<4?'左手':'右手'
    const guide=finger<0?'按顺序打出上面的键':'用'+hand+fingers[finger]+'按下 '+display(t.keys[p.pos])+' 键'
    $('#dailyTip').textContent=miss?'再试一次，下一键是 '+display(t.keys[p.pos]):
      t.item?.pinyin?(reveal?t.item.pinyin:'拼出完整拼音，ü 用 V，不打声调'):
      t.item?'输入英文，跟着粉色格子走':t.question?'请输入计算结果':guide
  }
  function key(e) {
    if (!$('#dailyRun') || e.isComposing || e.keyCode===229 || !/^[a-z0-9;,./ ]$/i.test(e.key)) return
    if (e.key===' ' && document.activeElement.matches('button')) return
    e.preventDefault()
    const p=group || current()
    if (!p || p.index===p.tasks.length) return open()
    const t=p.tasks[p.index], pos=p.pos, attempt=p.attempt
    const actual=e.key.toUpperCase(), target=t.keys[pos], correct=actual===target
    if(!group || p.mission) {
      const stats=p.stats??={correct:0,attempts:0}
      stats.attempts++
      if(correct) stats.correct++
    }
    if (!correct) attempt.error=true
    // Commit the cursor and the learning event together, including on the final key.
    if (correct && ++p.pos===t.keys.length) {
      if (!attempt.error && !attempt.hinted) p.clean++
      p.index++
      p.pos=0
      p.attempt={}
    }
    Learning.press({module:group?'targeted':'daily',course:t.course,pos,attempt,actual,target,item:t.item,
      questionTask:t.question?t:undefined,campus:t.campus,hinted:!!attempt.hinted,
      recall:!!t.item?.text && t.reason!=='course' && !(group && t.focus),soundOnly:t.sound})
    if (correct) audio.hit(pos)
    if (p.index===p.tasks.length) {
      audio.win()
      if (group) {
        group=null
        if(p.mission) {
          const passed=PracticeStats.accuracy(p.stats)>=(p.mission.key==='perfect'?100:95)
          const gained=Missions.complete(p.stats)
          save()
          popup(`<div class="dailyPanel"><h2>${passed?'挑战成功！':'再试一次吧'}</h2>
            <p>正确 ${p.stats.correct} / ${p.stats.attempts} 键 · 准确率 ${PracticeStats.percent(p.stats)}</p>
            ${gained.length?Honors.result(gained):''}
            <div class="choices"><button id="returnReport">返回成长任务</button><button id="retryGoal" class="primary">再练一次</button></div></div>`)
          $('#returnReport').onclick=p.back
          $('#retryGoal').onclick=()=>precision(p.mission)
          return
        }
        popup('<div class="dailyPanel"><h2>这组练完啦！</h2><p>完成 '+p.index+' 题，'+p.clean+' 题一次打对。</p><button class="primary" id="returnReport">返回家长中心</button></div>')
        if(p.backLabel) $('#returnReport').textContent=p.backLabel
        $('#returnReport').onclick=p.back
        return
      }
      return done(p,true)
    }
    if (correct && p.pos===0) audio.cue('step')
    refresh()
    paint(p,!correct)
  }
  function done(p,fresh=false) {
    const gained=fresh?Missions.complete(p.stats,{plan:true}):[]
    if(fresh) save()
    refresh()
    popup('<div class="dailyPanel"><img src="icon.svg" width="76" alt=""><h2>今天的练习完成啦！</h2><p>完成 '+size+' 题，其中 '+p.clean+' 题一次打对，没有用提示。</p><p>明天再来，花花会为你选新题。</p><button id="dailyDone" class="primary">完成</button></div>')
    if(gained.length || Missions.active()?.key==='plans') $('#dailyDone').insertAdjacentHTML('beforebegin',Honors.result(gained))
    $('#dailyDone').onclick=()=>dialog.close()
  }
  return {init,open,refresh,key,clearCampus,practice,precision}
})()
