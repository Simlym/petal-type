'use strict'
// The saved report contains aggregate game results, never a student ranking.
function lessonReport(report,esc){
  const {stamp,total,first,helped,written,participants,reviews}=report
  if(typeof stamp!=='string' || ![total,first,helped,written,participants].every(Number.isSafeInteger)
    || !Array.isArray(reviews)) return ''
  const rows=reviews.slice(0,5).filter(q=>typeof q==='string')
  return `<p>${esc(stamp)} · ${participants} 人参与 · 共 ${total} 题</p>
    <div class="askStats"><span><b>${first}</b>首次答对</span><span><b>${helped}</b>帮助后答对</span><span><b>${written}</b>板书订正</span></div>
    ${rows.length?'<h4>值得再练</h4>'+rows.map(q=>'<p>'+esc(q)+'</p>').join(''):'<p>没有待复习的题目，试试新题吧！</p>'}`
}
// One question stays on the board until the teacher ends the round.
function teachClass({guided,schedule,room,data,pals,subject,initial,called,esc,shuffle,keys,saveClass,back}) {
  const seats=[...room.querySelectorAll('.pupil')].map(el=>({el,p:data.people[el.dataset.index]}))
    .filter(s=>s.p.role==='同学')
  if(!seats.length) return
  const box=document.createElement('dialog')
  box.className='teach'
  box.setAttribute('aria-label','课堂提问')
  room.append(box)
  box.innerHTML='<div class="askBoard"></div><div class="askSeats"></div><div class="askReply"></div><div class="askBar"></div><button class="askExit">Esc　结束提问</button>'
  const find=q=>box.querySelector(q)
  const board=find('.askBoard'),targets=find('.askSeats'),reply=find('.askReply'),bar=find('.askBar')
  const names=['','语文','数学','英语']
  const teacher=data.people.find(p=>p.role==='老师')
  const valid=t=>t && names[t.n] && Number.isInteger(t.n) && [t.q,t.a].every(v=>typeof v==='string' && v.length && v.length<=120)
  const saved=Array.isArray(data.life.askBank)?data.life.askBank.filter(valid):[]
  const history=p=>Array.isArray(p.npc.lessons)?p.npc.lessons.filter(valid):[]
  const same=(a,b)=>a.n===b.n && a.q===b.q && a.a===b.a
  let task,selected,answer,correct,phase,actions,typed='',hands=[],candidates=[],last,original
  let completed=0,praised=null
  const start=schedule.current(),participants=new Set(),review=[]
  const stats={stamp:start.stamp,total:0,first:0,helped:0,written:0,participants:0,reviews:[]}
  const group=(SeatPlan.valid(data.seatPlan)?data.seatPlan:SeatPlan.automatic(data.people.filter(p=>p.role==='同学').length)).group
  let cooldown=0,event,volunteer,attempts,assisted,wrote,report
  function neighbor(s){
    const {row,column}=s.el.dataset
    return seats.filter(t=>{
      const d=t.el.dataset
      return d.row===row && Math.abs(d.column-column)===1 &&
        Math.floor((column-1)/group)===Math.floor((d.column-1)/group)
    }).sort((a,b)=>b.p.npc.values[3]-a.p.npc.values[3])[0]
  }
  function summary(){
    reset()
    board.replaceChildren()
    controls('summary',[
      ...(review.length?[['r','再练错题',()=>retry(review[0])]]:[]),
      ['Enter',back?'返回身份面板':'回教室',finish]
    ],'<section class="askReport"><h2>课堂小结</h2>'+lessonReport(report,esc)+'</section>')
    actions['0']=actions.Enter
  }
  function retry({s,t}){
    pinned=s
    prepare(t)
  }
  function next(){
    if(guided){
      const row=guided.next()
      if(row) return prepare(fromRow(subject,row))
      finish()
      return guided.summary()
    }
    if(schedule.current().key!==start.key) return summary()
    if(!data.life.noEvents && !cooldown && Math.random()<.08){
      const pool=seats.flatMap(s=>history(s.p).filter(t=>!t.ok && t.n===subject && !same(t,task)).map(t=>({s,t})))
      if(pool.length){cooldown=3;return retry(random(pool))}
    }
    prepare(fromRow(subject,SchoolQuiz.classroom(subject,shuffle)[0]))
  }
  let pinned=seats.find(s=>s.p===called)
  const random=a=>a[Math.floor(Math.random()*a.length)]
  const pick=a=>random(a.length>1?a.filter(s=>s!==last):a)
  const fromRow=(n,[q,a,,item])=>({n,q,a:String(a),item})
  let handTimer
  function reset(){
    clearTimeout(handTimer)
    if(original) {
      selected.el.querySelector('.portrait').replaceWith(original)
      original=null
    }
    seats.forEach(s=>{
      s.el.classList.remove('askStand','askPick')
      if(s.el.querySelector('[data-reaction]')) Characters.react(s.el)
    })
    targets.replaceChildren()
    reply.textContent=''
    board.classList.remove('expanded')
    reply.classList.remove('uncertain')
  }
  function finish(){
    reset()
    observer.disconnect()
    box.remove()
    back?.()
  }
  box.oncancel=e=>{e.preventDefault();finish()}
  find('.askExit').onclick=finish
  function swap(){
    if(!guided.current()) return
    finish()
    guided.change()
  }
  if(guided){
    const b=document.createElement('button')
    b.className='askSwap'
    b.textContent='F2　换身份'
    b.onclick=swap
    box.append(b)
  }
  function align(el,anchor){
    const r=anchor.getBoundingClientRect(),b=box.getBoundingClientRect()
    Object.assign(el.style,{left:r.left-b.left+'px',top:r.top-b.top+'px',width:r.width+'px',height:r.height+'px'})
  }
  function layout(){
    align(board,room.querySelector('.chalk'))
    for(const s of seats) if(s.target?.isConnected) align(s.target,s.el)
    if(selected && reply.textContent) {
      const r=selected.el.getBoundingClientRect()
      reply.style.left=Math.max(reply.offsetWidth/2+5,Math.min(innerWidth-reply.offsetWidth/2-5,r.left+r.width/2))+'px'
      reply.style.top=r.top-5+'px'
    }
  }
  const observer=new ResizeObserver(layout)
  observer.observe(room)
  function controls(stage,buttons,extra=''){
    phase=stage
    actions={}
    bar.innerHTML=extra
    for(const [key,label,fn,id] of buttons){
      const b=document.createElement('button')
      if(id) b.id=id
      b.textContent=label
      ClassKeys.mark(b,key,key===' '?'空格':key==='Enter'?'回车':key.toUpperCase())
      actions[key]=b
      b.onclick=fn
      bar.append(b)
    }
    box.focus({preventScroll:true})
    layout()
  }
  function show(stage,label,detail,person){
    const {n,q,a,item}=task
    const arithmetic=n===2 && /^[\d +−=?]+$/.test(q)
    const prompt=item||arithmetic?SchoolQuiz.boardQuestion(n,[q,a,null,item]):{task:names[n]+'提问',word:q}
    const graded=stage==='write'||stage==='right'
    const note=graded && n===1 && SchoolQuiz.confusion(item)?.note
    const face=person||teacher
    const who=person?person.name:teacher?teacher.name.replace(/老师$/,'')+'老师':'老师提问'
    board.dataset.stage=stage
    board.classList.toggle('expanded',(!arithmetic && prompt.word.length>7) || detail.length>16 || /[\u4e00-\u9fff]{8}/.test(detail))
    board.innerHTML=SchoolQuiz.boardContent({
      face,who,task:note||prompt.task,word:prompt.word,
      hand:stage==='choose' && hands.some(s=>s.p===person)
    },esc)+`<div class="teacherCue" style="--letters:${Math.max(1,detail.length)}">
      <b>${esc(label)}</b><strong>${esc(detail)}</strong></div>`
  }
  function prepare(t){
    reset()
    // History entries omit textbook metadata. Resolve the exact word when possible.
    const item=t.item||([1,3].includes(t.n) && (t.n===1?SchoolChinese:SchoolEnglish)
      .find(w=>w.keys===t.a.toUpperCase() && (t.q===w.text || t.q.endsWith('　'+w.text))))
    task={...t,item}
    subject=t.n
    show('prepare',pinned?'请你回答':'准备提问','回车出题',pinned?.p)
    const source=guided?guided.title():item?item.book+' · '+item.unit:''
    controls('prepare',guided?[['Enter','出题',ask]]:[
      ['Enter','出题',ask],['2','换题',()=>prepare(fromRow(subject,SchoolQuiz.classroom(subject,shuffle)[0]))],
      ['3','选题库',()=>bank(subject)],['4','自定义',custom]
    ],source?'<span class="askSource">'+esc(source)+'</span>':'')
    actions['1']=actions.Enter
    actions[' ']=actions.Enter
  }
  function panel(html){
    controls('edit',[])
    bar.innerHTML='<form class="askEditor">'+html+'<button type="button" class="cancelEdit">返回</button></form>'
    find('.cancelEdit').onclick=()=>prepare(task)
    find('form').onsubmit=e=>e.preventDefault()
    find('select,input,button[type=submit]')?.focus()
  }
  const subjects=n=>names.slice(1).map((name,i)=>'<option value="'+(i+1)+'" '+(n===i+1?'selected':'')+'>'+name+'</option>').join('')
  function bank(n){
    panel('<h3>选一道题</h3><select aria-label="课程">'+subjects(n)+'</select> <select aria-label="题型"></select><div class="askList"></div>')
    const [course,kind]=box.querySelectorAll('select')
    course.onchange=()=>bank(+course.value)
    const words=n===2?[]:(n===1?SchoolChinese:SchoolEnglish).filter(w=>w.book===School.book())
    const units=[...new Set(words.map(w=>w.unit))]
    const types=[...SchoolQuiz.names[n],'我的题目','全班错题',...units]
    kind.innerHTML=types.map((v,i)=>'<option value="'+i+'">'+esc(v)+'</option>').join('')
    function list(){
      const k=+kind.value
      const rows=k===3?saved.filter(t=>t.n===n):k===4?data.people.filter(p=>p.npc).flatMap(history).filter(t=>t.n===n && !t.ok):
        k>=5?words.filter(w=>w.unit===units[k-5]).map(item=>({n,q:item.text,a:item.keys.toLowerCase(),item})):
        SchoolQuiz.questions(n,k,shuffle).map(r=>fromRow(n,r))
      const area=find('.askList')
      area.textContent=rows.length?'':'还没有记录'
      const seen=new Set()
      for(const t of rows){
        if(seen.has(t.q)) continue
        seen.add(t.q)
        const b=document.createElement('button')
        b.type='button'
        b.textContent=t.q
        b.onclick=()=>prepare(t)
        area.append(b)
      }
    }
    kind.onchange=list
    list()
  }
  function custom(){
    panel('<h3>自己出题</h3><select aria-label="课程">'+subjects(subject)+'</select><input required maxlength="48" placeholder="问题" name="question"><input required maxlength="32" placeholder="参考答案" name="answer"><label><input type="checkbox" checked> 保存到我的题目</label> <button type="submit">使用</button><output></output>')
    const form=find('form')
    form.question.focus()
    form.onsubmit=e=>{
      e.preventDefault()
      const t={n:+find('select').value,q:form.question.value.trim(),a:form.answer.value.trim()}
      if(!valid(t)) {find('output').textContent='请填写题目和答案';return}
      if(find('[type=checkbox]').checked && !saved.some(s=>same(t,s))){
        const next=[t,...saved].slice(0,100)
        const life={...data.life,askBank:next}
        if(!saveClass({...data,life})){find('output').textContent='未保存，请检查存储空间';return}
        data.life.askBank=next
        saved.splice(0,saved.length,...next)
      }
      prepare(t)
    }
  }
  function ask(){
    reset()
    typed=''
    attempts=new Map()
    assisted=wrote=false
    volunteer=null
    event=null
    // Roll once before the teacher starts typing. Leave two quiet rounds after an event.
    if(cooldown) cooldown--
    else if(!data.life.noEvents && Math.random()<.2){
      event=random(['抢答','求助','追问'])
      cooldown=2
    }
    hands=seats.filter(s=>{
      const {p}=s
      const willingness=.45*p.npc.values[1]+.3*pals.focus(p)+.25*p.npc.values[8+subject]
      return Math.random()*275<willingness+(s===praised?45:0)
    })
    praised=null
    if(pinned) {const s=pinned;pinned=null;return call(s)}
    if(event==='抢答'){
      const eager=seats.map(s=>({s,score:s.p.npc.values[5]+s.p.npc.values[1]+Math.random()*80}))
      volunteer=eager.sort((a,b)=>b.score-a.score)[0].s
      if(!hands.includes(volunteer)) hands.push(volunteer)
    }
    audio.cue('classAsk')
    if(hands.length) {
      const first=Math.min(...hands.map(s=>(100-s.p.npc.values[1])*9))
      handTimer=setTimeout(()=>{
        if(box.open && !document.hidden) audio.cue('handUp')
      },Math.max(220,first))
    }
    for(const s of seats){
      const b=document.createElement('button')
      s.target=b
      b.tabIndex=-1
      b.setAttribute('aria-label','请'+s.p.name+'回答')
      if(hands.includes(s)) {
        b.innerHTML=s===volunteer?'<i class="eager">我来！</i>':'<i>'+SchoolQuiz.raisedHand+'</i>'
        b.style.setProperty('--think',Math.round((100-s.p.npc.values[1])*9)+'ms')
      }
      b.onclick=()=>call(s)
      targets.append(b)
    }
    controls('choose',[
      [' ',volunteer?'请抢答同学':hands.length?'选举手同学':'随机点名',()=>call(volunteer||pick(hands.length?hands:seats))],
      ['1',room.querySelector('.turn')?'本页随机':'全班随机',()=>call(pick(seats))],['Enter','确认',()=>{if(selected) call(selected)}]
    ],'<span class="askName"></span>')
    filter()
  }
  function filter(){
    candidates=seats.filter(s=>keys(s.p).startsWith(typed))
    select(candidates[0])
  }
  function select(s){
    selected=s
    for(const peer of seats) peer.el.classList.toggle('askPick',peer===s)
    show('choose',hands.length+' 人举手',s?s.p.py:'请退格重选',s?.p)
    find('.askName').textContent=typed||'输入拼音 / 方向键选座'
  }
  function move(key){
    if(key==='Tab'){
      const list=hands.filter(s=>candidates.includes(s))
      if(list.length) select(list[(list.indexOf(selected)+1)%list.length])
      return
    }
    if(!selected) return
    const horizontal=['ArrowLeft','ArrowRight'].includes(key)
    const direction=['ArrowLeft','ArrowUp'].includes(key)?-1:1
    const origin=selected.el.getBoundingClientRect()
    let best=Infinity,next=selected
    for(const s of candidates){
      const r=s.el.getBoundingClientRect()
      const dx=r.left+r.width/2-origin.left-origin.width/2,dy=r.top-origin.top
      const along=(horizontal?dx:dy)*direction
      if(along<1 || (horizontal && s.el.dataset.row!==selected.el.dataset.row)) continue
      const score=along+Math.abs(horizontal?dy:dx)*.8
      if(score<best){best=score;next=s}
    }
    select(next)
  }
  function mistake({n,a,item}){
    if(/^\d+$/.test(a)) return String(+a+random(+a>1?[1,-1,2]:[1,2]))
    return SchoolQuiz.distractor(n,a,item)||'还没想出来'
  }
  function call(s,hint=false){
    reset()
    if(attempts.size) assisted=true
    selected=last=s
    const {el,p}=s
    const previous=history(p).find(t=>same(t,task))
    const bonus=previous?(previous.ok?14:8):0
    const chance=pals.chance(p,subject)+bonus+(hint?25:0)
    correct=(hint && correct) || Math.random()*100<Math.min(99,chance)
    answer=correct?task.a:mistake(task)
    if(!correct && answer===task.a) answer='请再提示一下'
    attempts.set(s,correct && !(hint && attempts.get(s)===false))
    const mate=neighbor(s)
    const uncertain=!hint && !data.life.noEvents && p.npc.values[1]<45
    const request=event==='求助' && !assisted && !correct && mate
    show('answer',request?'想请同桌帮忙':hint?'提示 '+task.a[0]+'…':previous?'再次回答':'请判题',answer,p)
    original=el.querySelector('.portrait')
    const wrap=document.createElement('div')
    wrap.innerHTML=Characters.draw(p,true)
    const figure=wrap.querySelector('.figure')
    figure.setAttribute('class','portrait figure rollReply')
    figure.setAttribute('viewBox','-5 -3 110 112')
    original.replaceWith(figure)
    audio.cue(hint?'pen':'classReply')
    el.classList.add('askStand')
    reply.classList.toggle('uncertain',uncertain)
    reply.textContent=p.name+'：'+(uncertain?'我想是……':s===volunteer?'我知道！':'')+answer
    const buttons=[['j','正确',()=>judge(true),'yesAnswer'],['f','再想想',()=>judge(false),'noAnswer']]
    if(!hint) buttons.push(['h','提示',()=>call(s,true)])
    if(mate && !correct && !assisted) buttons.push(['b',request?'请同桌帮忙':'同桌',()=>call(mate),'askMate'])
    if(seats.length>1) buttons.push(['n','请人补充',()=>call(pick(seats))])
    buttons.push(['e','讲解',explain])
    controls('answer',buttons)
    actions['1']=actions.j
    actions['2']=actions.f
    actions.j.focus({preventScroll:true})
  }
  function judge(yes){
    if(yes!==correct){audio.cue('retry');show('review','再判断 · 正解',task.a,selected.p);return}
    if(!correct) return explain()
    done()
  }
  function respond(mood){
    Characters.react(selected.el,mood)
    Characters.react(board,mood)
  }
  function explain(){
    audio.cue('pen')
    wrote=true
    show('write',correct?'板书讲解':answer==='还没想出来'?'没答出 · 正解':'答错了 · 正解',task.a,selected.p)
    respond('think')
    controls('write',[['Enter','提交',submit]],'<input aria-label="板书" placeholder="输入参考答案" autocomplete="off" spellcheck="false">')
    const input=find('input')
    input.focus()
    SchoolQuiz.track(input,task.item,true)
    function submit(){
      if(input.value.trim().toLowerCase()!==task.a.toLowerCase()){
        input.select()
        audio.cue('retry')
        show('review','再试一次 · 正解',task.a,selected.p)
        return
      }
      done()
    }
  }
  function done(){
    completed++
    const {p}=selected
    const {n,q,a}=task
    const old=[]
    for(const [s,ok] of attempts){
      participants.add(s)
      old.push([s.p.npc,s.p.npc.lessons])
      s.p.npc.lessons=[{n,q,a,ok},...history(s.p).filter(t=>!same(t,task))].slice(0,24)
      const i=review.findIndex(r=>r.s===s && same(r.t,task))
      if(i>=0) review.splice(i,1)
      if(!ok) review.unshift({s,t:task})
    }
    stats.total=completed
    stats.participants=participants.size
    stats[wrote?'written':assisted?'helped':'first']++
    stats.reviews=[...new Set(review.map(r=>r.t.q))].slice(0,5)
    report={...stats}
    const savedOK=guided?guided.record(report):saveClass({...data,life:{...data.life,lastLesson:report}})
    if(savedOK) audio.cue('step')
    if(savedOK) data.life.lastLesson=report
    else for(const [npc,lessons] of old) npc.lessons=lessons
    show(savedOK?'right':'review',savedOK?(correct?'✓ 答对了':'✓ 已订正'):'记录未保存',a,p)
    respond(correct?'cheer':'thanks')
    reply.textContent=correct?'⭐ '+p.name+' 答对了':'我记住了！'+a
    const curious=!guided && event==='追问' && p.npc.values[4]>=45 && schedule.current().key===start.key
    if(curious) reply.textContent=p.name+'：老师，能再考我一题吗？'
    controls('done',[
      ['Enter',guided?(guided.next()?'下一题':'本课小结'):schedule.current().key===start.key?'再来一题':'下课小结',next,'nextAsk'],
      ...(curious?[['q','再问一题',()=>{pinned=selected;prepare(fromRow(subject,SchoolQuiz.classroom(subject,shuffle)[0]))}]]:[]),
      ['p',correct?'表扬':'鼓励',()=>{
        praised=selected
        respond('thanks')
        seats.forEach((s,i)=>{
          if(s!==selected) Characters.react(s.el,'clap',(i*73)%270)
        })
        reply.textContent=p.name+'：谢谢老师！'
        actions.p.disabled=true
        layout()
      }],
      ['0','课堂小结',guided?()=>{finish();guided.summary()}:summary]
    ],'<span>已完成 '+completed+' 题</span>')
  }
  box.onkeydown=e=>{
    e.stopPropagation()
    if(e.isComposing || e.keyCode===229 || e.ctrlKey || e.altKey || e.metaKey) return
    if(guided && e.key==='F2'){e.preventDefault();if(!e.repeat) swap();return}
    if(e.key==='Escape'){e.preventDefault();if(phase==='edit') prepare(task);else finish();return}
    if(phase==='edit' || (phase==='write' && e.key!=='Enter')) return
    if(phase==='write' && e.target.tagName==='BUTTON') return
    const k=e.key.length===1?e.key.toLowerCase():e.key
    if(phase==='choose' && (/^[a-z]$/.test(k)||k==='Backspace')){
      typed=k==='Backspace'?typed.slice(0,-1):(typed+k).slice(0,40)
      filter()
      if(k!=='Backspace' && !e.repeat) {
        if(candidates.length) audio.hit(typed.length-1)
        else audio.cue('retry')
      }
    } else if(phase==='choose' && (k.startsWith('Arrow')||k==='Tab')) move(k)
    else if(actions[k]) {if(!e.repeat) actions[k].click()}
    else return
    e.preventDefault()
  }
  box.showModal()
  prepare(fromRow(subject,initial[0]))
}
