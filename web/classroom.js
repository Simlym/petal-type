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
  const letters = py => py.toLowerCase().normalize('NFD').replaceAll('u\u0308','v')
    .replace(/[\u0300-\u036f\s']/g,'')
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
  const demo = {school:'花瓣小学', group:'三年级（2）班', demo:true,
    people:'陈思涵 张宇轩 林可欣 赵晨阳 周雨桐 刘浩然 王佳怡 孙梓轩 李小雨 徐子豪 王芳 周建国'.split(' ').map((name,i) => ({
      name, gender:i%2 ? '男':'女', role:roles[Math.max(0,i-9)], py:reading(name), lit:false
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
  let campus, fieldOrder, life, grading
  function mount(home=true,waterBed) {
    leave()
    try {
      data = JSON.parse(Profiles.store.getItem(storage)) ?? structuredClone(demo)
      if (!valid(data)) throw Error()
    } catch {
      root.innerHTML = '班级档案无法读取，原存档已保留。<button>从备份恢复</button>'
      root.querySelector('button').onclick = () => edit({...demo,people:[]})
      return
    }
    people = data.people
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
    if(Faces.separate(people)) saveClass(data)
    campus=Campus.open({root,data,begin,edit,portrait,esc,saveClass,leave,life:()=>life})
    life=SchoolLife.open({root,data,campus,begin,esc,shuffle,letters,syllables,leave,saveClass})
    if(home) campus.map({garden:home==='garden',streetPosition:home==='district'?0:null,waterBed})
    else begin(0)
  }
  const playground=Playground.create(root)
  const onField=n=>[5,6,16].includes(n)
  let playChoice,score
  const initials=()=>mode===6 && score?.level===0
  const inputKeys=p=>initials()?syllables(p).map(s=>s[0]).join(''):keys(p)
  const recalling=()=>score?score.recall:recall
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
  function leave(keepScreen=false) {
    playground.leave(keepScreen===true)
    score=null
    campus?.stopPet()
    grading=null
    timer.clear()
    responding=false
    life?.stop()
  }
  function shuffle(list) {
    for(let i=list.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[list[i],list[j]]=[list[j],list[i]]
    }
    return list
  }
  let attempt
  function newPrompt() { attempt={}; Learning.cue() }
  function begin(n,chapter) {
    newPrompt()
    leave(onField(n))
    playChoice=chapter
    if(onField(n)) {
      score=Playground.round(data.life,n,chapter)
      score.recall=score.level===2 && n!==16
    }
    mode = n
    start = done = 0
    typed = ''
    chosen = null
    peek = false
    if(n===17) {
      const day=new Date().toDateString()
      const seen=p=>Number(p.visits?.[n]===day)
      const pupils=shuffle(people.filter(student)).sort((a,b)=>seen(a)-seen(b)).slice(0,5)
      tabs()
      grading=Grading.open({root,pupils,shuffle,esc,letters,segmented,life,mathGrade:chapter,restart:grade=>begin(n,grade),finish(p,q,last){
        const prize=Campus.record(data,p,n)
        const coins=life.complete(q,last,!!prize,n)
        saveClass(data)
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
    queue = people.filter(p => ![2,5].includes(mode) || student(p))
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
    if (target()) start = pageOf(target())
    draw()
  }

  const portrait = Characters.draw
  const free = () => mode === 0
  const photo = () => mode === 3
  const target = () => free() ? chosen : queue[done]
  const matches = () => people.filter(p => keys(p).startsWith(typed))
  const pageOf = p => Math.floor(people.indexOf(p)/12)*12
  function outdoors() {
    const gate=mode===4
    const p=target()
    const group=gate && p ? [p] : fieldOrder
    const badge=q=>esc(label(q))+(group.some(other=>other!==q && q.name===other.name)?' · '+(people.indexOf(q)+1)+'号':'')
    const task=!p ? (gate?'大家都到校啦！':'伙伴到齐，一起跳绳吧！') :
      gate ? (student(p)?'早上好，一起进校吧！':'早上好，今天也要加油哦！') :
      '邀请'+badge(p)+'来跳绳吧！'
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
    const lit=people.filter(p=>p.lit).length
    root.innerHTML = `<div class="classTabs">
      <button id="campusHome">‹ 地图</button>
      ${[...modes].map(([i,m])=>`<button data-mode="${i}" aria-pressed="${mode===i}">${m}${i===3?'　'+lit+'/'+people.length:''}</button>`).join('')}
      <button id="arrange">调座位</button></div>`+content
    campus.bind()
    $('#arrange').onclick=()=>campus.arrange(start)
    root.querySelectorAll('[data-mode]').forEach(b=> b.onclick = () => begin(+b.dataset.mode))
  }
  function draw() {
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
    const list = photo() ? people : people.slice(start,start+12)
    const pages = Math.ceil(people.length/12)
    const cols = photo() ? Math.min(10,Math.max(4,Math.ceil(Math.sqrt(list.length*2)))) : Math.min(6,Math.ceil(list.length/2)||1)
    const rows = Math.max(1, Math.ceil(list.length/cols))
    const board = photo() ? full ? '全员到齐，笑一笑！' : `点亮了 ${lit} / ${people.length} 位伙伴` :
      free() ? '今天想叫谁呀？' : `${modes.get(mode)}　${done} / ${queue.length}`
    tabs(`
      <div class="room ${photo()?'photo':''}">
        ${Campus.decor(data)}
        <div class="chalk"><small>${title}</small><strong>${board}</strong></div>
        ${!photo() && pages>1 ? `<div class="turn"><button id="prev">‹</button>${1+start/12} / ${pages}<button id="next">›</button></div>`:''}
        <div class="seats" style="--cols:${cols};--rows:${rows}">
        ${list.map(p=>`<button class="seat ${photo()&&!p.lit?'dim':''}" data-index="${people.indexOf(p)}" title="${esc(label(p))}" ${photo()&&p.lit?'disabled':''}>
          ${portrait(p)}<span>${esc(label(p))}</span>${p.lit&&!photo()?'<i>★</i>':''}
          ${mode===2 && queue.slice(0,done).includes(p)?'<b class="delivered">✓</b>':''}</button>`).join('')}
        </div>
        ${photo() && full ? '<div class="confetti" aria-hidden="true">'+Array.from({length:42},(_,i)=>
          `<i style="left:${i*37%100}%;background:hsl(${i*85%360} 90% 70%);animation-delay:${i%9/10}s"></i>`).join('')+'</div>':''}
      </div>
      <div class="classPrompt"></div>`)
    if ($('#prev')) {
      $('#prev').onclick = () => { start = (start+12*(pages-1))%(12*pages); draw() }
      $('#next').onclick = () => { start = (start+12)%(12*pages); draw() }
    }
    root.querySelectorAll('.seat').forEach(b=> b.onclick = () => {
      if ((!free() && !photo()) || responding) return
      const p = people[+b.dataset.index]
      if (photo()) begin(0)
      chosen = p
      newPrompt()
      start = pageOf(p)
      typed = ''
      peek = false
      draw()
    })
    const panel = $('.classPrompt')
    if (!queue.length) {
      panel.innerHTML = '<button>请先添加'+(mode===2?'同学':'班级成员')+'，点这里管理名单</button>'
      panel.firstChild.onclick = () => edit(data)
    } else if (photo()) {
      panel.innerHTML = full ? '🌸 全班合影完成！每一颗星星都是你亲手点亮的。' : '点一点还没点亮的伙伴，打出姓名拼音，邀请大家来合影！'
    } else if (!target() && !free()) {
      panel.innerHTML = `🎉 ${mode===2?'作业都送到啦':'点名完成'}！<button id="againClass">再来一轮</button><button id="seeClass">看看合影</button>`
      $('#againClass').onclick = () => begin(mode)
      $('#seeClass').onclick = () => begin(3)
    } else prompt()
  }
  function prompt(message='') {
    const exact = free() && !chosen && typed ? matches().filter(p=>keys(p)===typed) : []
    const p = target() || (typed && matches()[0])
    const show = !recalling() || peek
    const hint=initials()?'每个字只打拼音首字母':'用英文键盘，不打空格和声调，ü 按 V'
    const spelling=initials()?{py:inputKeys(p),name:''}:p
    $('.classPrompt').innerHTML = `<div class="assignment">${mode===2?'<b class="copybook">作业本</b>':''}
      <div>${p?esc(p.name):'自由点名'}<small>${p && show?esc(p.py):mode>=6?'打出拼音':'打出姓名拼音'}</small></div></div>
      <div class="spelling"><div>${p && (typed || show) ? segmented(spelling,show):p?(mode>=6?'试着拼出拼音':'试着拼出这个名字'):'直接打字，或点选一位伙伴'}</div>
      <small role="status">${message || (exact.length>1?'有同音的名字，点选一位吧':exact.length?'按回车确认，或继续输入':free()&&!chosen&&typed?'继续输入，随时可以换一位伙伴':hint)}</small></div>
      <div class="classActions"><button id="recall">${recalling()?'默写':'跟打'} ⇄</button>
      ${recalling()?'<button id="peek">看一眼</button>':''}
      ${free() && (typed||chosen)?'<button id="clearCall">重选</button>':''}</div>
      ${exact.length?`<div class="twins">${exact.map(p=>`<button data-pick="${people.indexOf(p)}">${esc(label(p))} · ${people.indexOf(p)+1}号</button>`).join('')}</div>`:''}`
    $('#recall').onclick = () => {
      if(score) score.recall=!score.recall
      else recall=!recall
      peek=false
      prompt()
    }
    if ($('#peek')) $('#peek').onclick = () => { attempt.helped=true; peek=true; prompt() }
    if ($('#clearCall')) $('#clearCall').onclick = () => begin(0)
    root.querySelectorAll('[data-pick]').forEach(b=> b.onclick = () => finishCall(people[+b.dataset.pick]))
    root.querySelectorAll('.seat').forEach(b=>b.classList.toggle('focusSeat',people[+b.dataset.index]===p))
    if(mode===5) {
      const buddy=root.querySelector('.buddy[data-index="'+people.indexOf(p)+'"]')
      if(typed) buddy.classList.add('invited')
      buddy.style.setProperty('--approach',typed.length/keys(p).length)
    }
    if(mode>=6) life.move(done,typed.length,inputKeys(p).length)
  }
  function finishCall(p) {
    if (responding) return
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
    const prize=Campus.record(data,p,mode)
    const coins=life.complete(p,!free() && done===queue.length-1,!!prize,mode)
    if(score && done===queue.length-1) score.finish(queue.length)
    saveClass(data)
    if(mode>=4) prompt()
    else draw()
    const seat = root.querySelector(`[data-index="${people.indexOf(p)}"]`)
    if(mode>=4) seat.classList.add('invited')
    seat.classList.add('answer')
    if(mode>=4) $('.talk').textContent=mode===4?'早上好，'+p.name+'！':'好呀，我来了！'
    else seat.insertAdjacentHTML('beforeend', `<b>${mode===2?'谢谢你！':student(p)?'到！':'你好呀！'}</b>`)
    const panel = $('.classPrompt')
    if (mode===2) {
      const book = $('.copybook')
      const a = book.getBoundingClientRect(), b = seat.getBoundingClientRect()
      if (state.animate) book.animate([{},{transform:`translate(${b.left+b.width/2-a.left-a.width/2}px,${b.bottom-a.bottom}px) rotate(-12deg) scale(.72)`}],{duration:640,fill:'forwards',easing:'ease-in-out'})
    }
    panel.querySelector('.spelling small').textContent = (prize || '★ '+p.name+' 已点亮')+'　'+coins
    panel.querySelectorAll('button').forEach(b=>b.disabled=true)
    if(!free() && done===queue.length-1) audio.win()
    else audio.cue(prize?'treasure':mode===2?'flip':'step')
    timer.start(advance,1100)
  }
  function advance() {
    newPrompt()
    timer.clear()
    responding=false
    if (!free()) done++
    chosen = null
    typed = ''
    peek = false
    if (mode<6 && target()) start = pageOf(target())
    draw()
  }
  function key(e) {
    if (editor.open || root.querySelector('.houseLetter[open]')) return
    if(playground.key(e)) return
    const viewing=root.querySelector('.living.viewing')
    if(viewing && !e.defaultPrevented && !e.isComposing) {
      const control={Escape:'#roomView',ArrowLeft:'[data-step="-1"]',ArrowRight:'[data-step="1"]'}[e.key]
      if(control) {
        e.preventDefault()
        viewing.querySelector(control).click()
        return
      }
    }
    if (root.querySelector('.campusMap')) return campus.petKey(e)
    if (grading) return grading.key(e)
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
      if (!root.querySelector('.spelling')) return
    }
    if (!free() && !target()) return
    if (e.key==='Escape') {
      newPrompt()
      typed=''
      chosen=null
      return prompt()
    }
    if (e.key==='Backspace') {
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
      if ((mode===14 || mode===16) && (!recalling() || peek)) {
        return prompt('再试一次，下一键是 '+inputKeys(target())[typed.length].toUpperCase())
      }
      return prompt('这个字母不太对，再试一试吧！')
    }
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
        if (file.files[0].size>500000) throw Error()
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
    for(const k of ['stars','decor','life','rewards']) delete profile[k]
    for(const p of profile.people) {
      p.lit=false
      delete p.visits
      delete p.home
      delete p.practice
    }
    Profiles.store.setItem(storage,JSON.stringify(profile))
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
        $('#mapAlbum').textContent='🪙 '+account.coins+' · 收藏册'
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
  return {mount,leave,key,resetProgress,storyCompanion,grantSeeds,typingCoin,playerRoster,refreshPlayer,segmented,syllables}
})()
