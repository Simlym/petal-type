'use strict'
const SchoolTime=(()=>{
  const days=['周一','周二','周三','周四','周五','周六','周日']
  const places=['教学楼','音乐教室','操场','食堂','图书馆','校门口']
  const subjects=['语文','数学','英语','音乐','体育','美术','科学','自习','班会','信息课','手工']
  const locations=new Map([['音乐',1],['体育',2],['大课间',2],['社团活动',2],['午餐',3],['阅读',4],['到校',5],['放学',5]])
  const games=['自由练习','语文','数学','英语']
  function course(name='') {
    return {name,teacher:'',place:locations.get(name)||0,game:Math.max(0,games.indexOf(name))}
  }
  function defaults() {
    const week=[
      '语文 数学 英语 音乐 体育 科学','数学 语文 体育 英语 美术 自习',
      '英语 数学 语文 科学 音乐 体育','语文 英语 数学 美术 科学 手工','数学 语文 美术 英语 体育 班会'
    ].map(row=>row.split(' '))
    return [
      [450,480,'到校'],[480,500,'早读'],[510,550,1],[560,600,2],[600,630,'大课间'],
      [630,670,3],[680,720,4],[720,780,'午餐'],[780,840,'午休'],[840,880,5],
      [890,930,6],[940,980,'社团活动']
    ].map(([start,end,label])=>({start,end,label,cells:days.map((_,i)=>course(i>=5?'':typeof label==='number'?week[i][label-1]:label))}))
  }
  function valid(rows) {
    return Array.isArray(rows) && rows.length===12 && rows.every((r,i)=>r &&
      Number.isInteger(r.start) && r.start>=(i?rows[i-1].end:0) && Number.isInteger(r.end) &&
      r.end>r.start && r.end<1440 && Array.isArray(r.cells) && r.cells.length===7 &&
      r.cells.every(c=>c && [c.name,c.teacher].every(v=>typeof v==='string' && v.length<=10) &&
        Number.isInteger(c.place) && places[c.place] && Number.isInteger(c.game) && games[c.game]))
  }
  const pad=n=>String(n).padStart(2,'0')
  const time=m=>pad(Math.floor(m/60))+':'+pad(m%60)
  const dateKey=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-')
  const day=d=>(d.getDay()+6)%7
  const minute=d=>d.getHours()*60+d.getMinutes()
  function state(rows,d) {
    const i=day(d),m=minute(d),today=rows.filter(r=>r.cells[i].name)
    const row=today.find(r=>m>=r.start && m<r.end)
    const next=today.find(r=>r.start>m)
    const idle=!today.length?(i>=5?'周末自由活动':'自由活动'):!next?'放学':next===today[0]?'上学前':'课间'
    const current=row?row.cells[i]:course(idle)
    const period=typeof row?.label==='number'?'第'+row.label+'节':''
    return {...current,period,remaining:row?row.end-m:next?next.start-m:0,
      next:next?time(next.start)+' '+next.cells[i].name:'',stamp:days[i]+' '+time(m),
      key:dateKey(d)+'/'+(row?.start??idle)}
  }
  function nextLesson(rows,d) {
    for(let offset=0;offset<=7;offset++){
      const target=new Date(d)
      target.setDate(d.getDate()+offset)
      const row=rows.find(r=>typeof r.label==='number' && r.cells[day(target)].name && (offset || r.start>minute(d)))
      if(row) {
        target.setHours(Math.floor(row.start/60),row.start%60,0,0)
        return target
      }
    }
  }
  // Simulation lasts for this play session only. Daily rewards still use real dates.
  let clock=null
  const now=()=>clock?new Date(clock.base+(Date.now()-clock.at)*clock.rate):new Date()
  function setClock(date,rate=1) {clock=date?{base:+date,at:Date.now(),rate}:null}

  function setDial(dial,d) {
    const seconds=d.getSeconds()
    dial.style.setProperty('--hour',(minute(d)+seconds/60)*.5+'deg')
    dial.style.setProperty('--minute',(d.getMinutes()+seconds/60)*6+'deg')
    dial.style.setProperty('--second',seconds*6+'deg')
  }

  function create({root,data,saveClass,begin,esc,shuffle}) {
    const initial=defaults()
    let rows=initial
    if(valid(data.timetable)) rows=data.timetable.map((r,i)=>({...r,label:initial[i].label}))
    let timer,button,board,original,last,face,teacherLabel,originalTeacher
    const current=()=>state(rows,now())
    let lastMinute,poster,showAction,venueTimer
    function travel(){
      const place=current().place
      if(place===1) showPage('musicRoom')
      else begin([0,null,5,13,8,4][place])
    }
    function refresh(force=true) {
      const d=now(),s=state(rows,d)
      const m=minute(d)
      if(face || root.querySelector("#wallTime")) {
        if(face) {
          face.title=s.stamp+' · 查看校园时间'
          face.setAttribute('aria-label',face.title)
        }
        root.querySelectorAll('.schoolDial').forEach(dial=>setDial(dial,d))
        const readout=root.querySelector('#wallTime')
        if(readout) readout.textContent=s.stamp+':'+pad(d.getSeconds())
      }
      if(!force && lastMinute===s.stamp && last===s.key) return
      lastMinute=s.stamp
      const switched=last!==s.key
      if(last && last!==s.key && !document.hidden) audio.cue('schoolBell')
      last=s.key
      if(button) {
        setDial(button.querySelector('.schoolDial'),d)
        button.querySelector('b').textContent=(clock?.rate===0?'Ⅱ ':clock?'▶ ':'')+s.stamp+' · '+s.name
        button.querySelector('small').textContent=s.next?'接下来  '+s.next:'查看一周课表'
        const row=rows.find(r=>m>=r.start && m<r.end && r.cells[day(d)].name)
        button.style.setProperty('--elapsed',row?(m-row.start)/(row.end-row.start)*100+'%':'0%')
        button.title='查看课表'+(s.next?' · 接下来 '+s.next:'')
      }
      showAction?.(s,places[s.place],travel)
      if(poster) {
        const i=day(d)
        const lessons=rows.filter(r=>typeof r.label==='number')
        const grid=lessons.some(r=>r.cells[i].name)?lessons.map(r=>
          `<span class="${m>=r.start && m<r.end?'inClass':''}">${esc(r.cells[i].name)||'—'}</span>`).join(''):
          '<em>自由活动</em>'
        poster.innerHTML=`<b>${days[i]} · 课程表 ›</b>${grid}`
      }
      const pin=root.querySelector('.campusMap .scheduled')
      const target=(s.remaining || s.name==='放学') && root.querySelector(['.landmark.school','#musicHouse','.landmark[data-trip="5"]','.landmark[data-trip="13"]','.landmark[data-trip="8"]','.landmark[data-trip="4"]'][s.place])
      if(pin!==target) {
        pin?.classList.remove('scheduled')
        if(target) target.classList.add('scheduled')
      }
      if(board) {
        const room=board.closest('.lesson')
        room.classList.toggle('lunchBreak',s.name==='午休')
        room.classList.toggle('betweenClasses',s.name==='课间')
        if(teacherLabel) teacherLabel.textContent=s.teacher||originalTeacher
        const topic=['', '古诗 · 拼音 · 词语','口算 · 数列 · 比大小','Words · 拼写 · 翻译'][s.game]
        const html=s.remaining?`<small>${s.period || s.stamp} · 还剩 ${s.remaining} 分钟</small>
          <strong>${esc(s.name)}</strong><div>${topic?'<button class="quickQuiz">'+topic+' ›</button>':places[s.place]}${!teacherLabel && s.teacher?' · '+esc(s.teacher):''}</div>`:original
        if(board.innerHTML!==html) {
          board.innerHTML=html
          const launch=board.querySelector('.quickQuiz')
          if(launch) launch.onclick=()=>planner('quiz')
        }
      }
      const status=root.querySelector('#schoolStatus')
      root.querySelectorAll('.schoolPlanner tbody tr').forEach((tr,j)=>{
        const row=rows[j]
        for(const td of tr.querySelectorAll('td')) {
          const today=td.cellIndex===day(d)+1
          td.classList.toggle('today',today)
          td.classList.toggle('inClass',today && m>=row.start && m<row.end)
        }
      })
      if(status) {
        root.querySelector('#goSchool').textContent='前往'+places[s.place]+' ›'
        if(switched && s.game) root.querySelector('[data-subject="'+s.game+'"]')?.click()
      }
      if(status) {
        const jump=!s.next && nextLesson(rows,d)
        const next=s.next || (jump?days[day(jump)]+' '+time(minute(jump))+' '+state(rows,jump).name:'暂无安排')
        status.querySelector('.currentCourse').textContent=[s.period,s.name,places[s.place],s.teacher].filter(Boolean).join(' · ')
        status.querySelector('.upcoming').textContent=(s.remaining?'还剩 '+s.remaining+' 分钟　':'')+'接下来 '+next
        const lineup=root.querySelector('.dayLessons')
        if(lineup) {
          const i=day(d)
          lineup.innerHTML=rows.filter(r=>typeof r.label==='number' && r.cells[i].name).map(r=>
            '<div class="'+(m>=r.end?'past':m>=r.start?'present':'')+'"><small>'+time(r.start)+'</small><b>'+esc(r.cells[i].name)+'</b></div>').join('') || '<p>今天没有课，去校园走走吧！</p>'
        }
      }
    }
    // Visits keep their own typing session. Changing periods only updates the
    // invitation; the player decides when to leave the current activity.
    function venue(tabs) {
      clearInterval(venueTimer)
      const bar=tabs.parentElement,here=tabs.getAttribute('aria-label')
      let status=bar.querySelector('.venueNow')
      if(!status) {
        status=document.createElement('div')
        status.className='venueNow'
        status.innerHTML='<span></span><button></button>'
        tabs.after(status)
      }
      const label=status.querySelector('span'),go=status.querySelector('button')
      go.onclick=travel
      let stamp
      function render(){
        if(!status.isConnected) return clearInterval(venueTimer)
        const s=current()
        if(stamp===s.stamp) return
        stamp=s.stamp
        const role=data.life.roles?.active||'学生'
        label.textContent=role+' · '+s.stamp
        go.hidden=places[s.place]===here
        go.textContent='去'+places[s.place]+' ›'
        status.title=s.name+(s.next?' · 接下来 '+s.next:'')
      }
      render()
      venueTimer=setInterval(render,1000)
    }
    function stop() {
      clearInterval(venueTimer)
      clearInterval(timer)
      last=null
      root.querySelector('.schoolPlanner')?.remove()
    }
    function attach(host,chalk=null,action=null) {
      stop()
      showAction=action
      board=chalk
      original=board?.innerHTML
      const room=host.closest('.lesson')
      face=poster=null
      if(room) {
        face=document.createElement('button')
        face.className='wallClock schoolDial'
        face.innerHTML='<i></i>'
        face.onclick=()=>planner()
        poster=document.createElement('button')
        poster.className='wallSchedule'
        poster.title='查看和编辑一周课程表'
        poster.onclick=()=>planner('week')
        room.append(face,poster)
      }
      teacherLabel=room?.querySelector('.lectern > span')
      originalTeacher=teacherLabel?.textContent
      button=null
      if(!room || room.classList.contains('classLobby')) {
        button=document.createElement('button')
        button.className='schoolClock'
        button.onclick=()=>planner()
        button.innerHTML=`<i class="schoolDial" aria-hidden="true"></i>
          <span><b></b><small></small></span>`
        const strip=document.createElement('div')
        strip.className='dayHead'
        strip.append(button)
        host.prepend(strip)
        if(!room) {
          const go=document.createElement('button')
          go.className='followTime'
          go.onclick=travel
          showAction=(s,place)=>{
            go.textContent='去'+place+' ›'
            go.title='空格 · '+s.name+(s.next?'　接下来 '+s.next:'')
          }
          strip.append(go)
        }
      }
      refresh()
      timer=setInterval(()=>refresh(false),1000)
    }
    function planner(view='today') {
      let weekly=view==='week'
      const box=document.createElement('dialog')
      box.className='schoolPlanner'
      box.setAttribute('aria-label','校园时间与课表')
      root.append(box)
      box.onclose=()=>box.remove()
      const close=()=>{box.remove();refresh()}
      function screen(title,body,back=close) {
        box.innerHTML=`<header><h2>${title}</h2><button class="exit">${back===close?'关闭':'返回'}</button></header>${body}`
        box.querySelector('.exit').onclick=back
        box.scrollTop=0
      }
      const find=s=>box.querySelector(s)
      function main() {
        const d=now(),s=state(rows,d)
        const jump=nextLesson(rows,d)
        const week=`
          <table><thead><tr><th>作息</th>${days.map(day=>'<th>'+day+'</th>').join('')}</tr></thead>
          <tbody>${rows.map((r,j)=>`<tr><th>${typeof r.label==='number'?'第'+r.label+'节':r.label}<small>${time(r.start)}–${time(r.end)}</small></th>
          ${r.cells.map((c,k)=>`<td><button data-row="${j}" data-day="${k}" title="${places[c.place]} ${esc(c.teacher)}">${esc(c.name)||'＋'}</button></td>`).join('')}</tr>`).join('')}</tbody></table>`
        const controls=`
          <section class="nowCard">
            <div class="schoolDial" aria-hidden="true"><i></i></div>
            <div id="schoolStatus"><div><b id="wallTime"></b> <small>${clock?clock.rate?clock.rate+' 倍速':'已暂停':'跟随系统'}</small></div> <strong class="currentCourse"></strong> <span class="upcoming"></span></div>
            <button id="goSchool">前往${places[s.place]} ›</button>
          </section>
          <div class="timeSteps"><button id="pauseTime">${clock?.rate===0?'继续':'暂停'}</button>
          <button id="nextLesson" ${jump?'':'disabled'}>下一节</button><button id="tomorrow">明天</button>
          ${weekly?'<small>点格子编辑课程</small><button id="editHours">调整作息</button>':''}
          <button id="switchPlan">${weekly?'返回今天':'一周课表'} ›</button></div>`
        const settings=`<div class="clockTools"><b>校时</b><input aria-label="日期时间" type="datetime-local" value="${dateKey(d)}T${time(minute(d))}" required>
          <select aria-label="时间速度">${[0,1,10,60].map(n=>`<option value="${n}" ${n===(clock?.rate??1)?'selected':''}>${n?n+' 倍速':'暂停'}</option>`).join('')}</select>
          <button id="applyTime">应用</button><button id="systemTime">跟随系统</button></div>`
        const today=`<div class="dayLessons"></div>
          <div class="plannerLine"><h3>随堂挑战</h3><small>每轮 5 题 · 全部答对 +5 校园币</small></div>
          <div class="subjectTabs">${[1,2,3].map(n=>`<button data-subject="${n}">${games[n]}</button>`).join('')}</div>
          <div class="gameChoices"></div>`
        screen(weekly?'一周课表':'今日课表',controls+(weekly?week:today)+settings)
        find('#switchPlan').onclick=()=>{weekly=!weekly;main();find('#switchPlan').focus()}
        ClassKeys.mark(find('#switchPlan'),'8')
        ClassKeys.mark(find('#nextLesson'),'9')
        ClassKeys.mark(find('#goSchool'),'7')
        refresh()
        const change=(date,rate=clock?.rate??1)=>{setClock(date,rate);main()}
        find('#applyTime').onclick=()=>{
          const input=find('input')
          if(input.reportValidity()) change(new Date(input.value),+find('select').value)
        }
        find('#systemTime').onclick=()=>change(null)
        find('#pauseTime').onclick=()=>change(now(),clock?.rate===0?1:0)
        find('#nextLesson').onclick=()=>change(nextLesson(rows,now()))
        find('#tomorrow').onclick=()=>{const t=now();t.setDate(t.getDate()+1);change(t)}
        find('#goSchool').onclick=()=>{
          close()
          travel()
        }
        if(weekly) return bindWeek()
        const tabs=box.querySelectorAll('[data-subject]')
        tabs.forEach(b=>b.onclick=()=>{
          const n=+b.dataset.subject
          tabs.forEach(t=>t.setAttribute('aria-pressed',t===b))
          const choices=find('.gameChoices')
          choices.innerHTML=SchoolQuiz.names[n].map(name=>'<button>'+name+' ›</button>').join('')
          ClassKeys.planner(box)
          choices.querySelectorAll('button').forEach((el,k)=>el.onclick=()=>play(n,k))
        })
        tabs[(s.game||1)-1].click()
      }
      function bindWeek() {
        find('#editHours').onclick=hours
        box.querySelectorAll('[data-row]').forEach(b=>b.onclick=()=>edit(+b.dataset.row,+b.dataset.day))
      }
      function save(next) {
        const old=data.timetable
        data.timetable=next
        if(!saveClass(data)) {data.timetable=old;find('output').textContent='保存失败，请检查存储空间';return}
        rows=next
        main()
      }
      function edit(j,k) {
        const r=rows[j],c=r.cells[k]
        const options=list=>list.map((v,i)=>`<option value="${i}">${v}</option>`).join('')
        screen(days[k]+' · '+time(r.start)+'–'+time(r.end),`
          <form><label>课程或活动<input name="subject" list="courseNames" maxlength="10" required value="${esc(c.name)}"></label>
          <datalist id="courseNames">${subjects.map(v=>'<option>'+v+'</option>').join('')}</datalist>
          <label>任课老师<input name="teacher" maxlength="10" value="${esc(c.teacher)}"></label>
          <label>上课地点<select name="place">${options(places)}</select></label>
          <label>关联练习<select name="game">${options(games)}</select></label>
          <button>保存课程</button> <button type="button">删除课程</button><output></output></form>`,main)
        const f=find('form'),fields=f.elements
        const sync=v=>{fields.place.value=v.place;fields.game.value=v.game}
        sync(c)
        fields.subject.oninput=()=>sync(course(fields.subject.value.trim()))
        function update(value) {
          const next=structuredClone(rows)
          next[j].cells[k]=value
          save(next)
        }
        f.onsubmit=e=>{
          e.preventDefault()
          const name=fields.subject.value.trim()
          if(!name) return find('output').textContent='请输入课程名称'
          update({name,teacher:fields.teacher.value.trim(),place:+fields.place.value,game:+fields.game.value})
        }
        find('[type=button]').onclick=()=>update(course())
      }
      function hours() {
        screen('调整作息',`<form>${rows.map(r=>`<label>${typeof r.label==='number'?'第'+r.label+'节':r.label}
          <input type="time" required value="${time(r.start)}"> 至 <input type="time" required value="${time(r.end)}"></label>`).join('')}
          <button>保存作息</button><output></output></form>`,main)
        find('form').onsubmit=e=>{
          e.preventDefault()
          const values=[...box.querySelectorAll('input')].map(el=>el.valueAsNumber/60000)
          const next=rows.map((r,i)=>({...r,start:values[2*i],end:values[2*i+1]}))
          if(!valid(next)) return find('output').textContent='请按先后顺序设置时段，时间不能重叠。'
          save(next)
        }
      }
      function play(n,k) {
        SchoolQuiz.play({n,k,screen,find,main,shuffle,log:data.life,save:()=>{
          if(!saveClass(data)) return false
          const wallet=root.querySelector('#mapMall')
          if(wallet) wallet.textContent='🪙 '+data.life.coins+' · 校园商城'
          const badge=root.querySelector('#classGrowth')
          if(badge) {
            root.querySelector('.classPrizes')?.remove()
            badge.outerHTML=ClassGrowth.badge(data.life)
            root.querySelector('#classGrowth').onclick=()=>ClassGrowth.show(root,data.life)
          }
          return true
        }})
      }
      main()
      box.showModal()
      if(view==='quiz' && current().game) play(current().game,0)
    }
    return {attach,stop,current,venue,week:()=>planner('week'),practice:()=>planner('quiz'),
      lessonsOn:d=>rows.filter(r=>typeof r.label==='number').map(r=>r.cells[day(d)].name).filter(Boolean)}
  }
  return {create,defaults,state,nextLesson,valid,now,setDial}
})()
