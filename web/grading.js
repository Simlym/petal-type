'use strict'
const Grading = (() => {
  const stamps=['✿ 真棒','★ 优秀','♥ 加油']
  const replies=['我收到小红花啦！','谢谢小老师的星星！','我会继续努力的！']
  const grades=[...'一二三四五六']
  function drawCourse(box,mathGrade,restart) {
    School.controls(box,false,()=>restart())
    const controls=box.querySelector('.school-controls')
    const buttons=controls.querySelector('.switch')
    buttons.insertAdjacentHTML('beforeend','<button data-subject="math" aria-pressed="'+!!mathGrade+'">数学口算</button>')
    if(!mathGrade) {
      buttons.lastChild.onclick=()=>restart(grades.indexOf(School.book()[0])+1)
      return
    }
    const current=buttons.querySelector('[aria-pressed=true]')
    current.setAttribute('aria-pressed',false)
    current.onclick=()=>restart()
    controls.querySelectorAll('select').forEach(el=>el.remove())
    controls.insertAdjacentHTML('beforeend','<select aria-label="数学年级" name="mathGrade">'+
      grades.map((g,i)=>'<option value="'+(i+1)+'">'+g+'年级</option>').join('')+'</select><span>每本 5 题 · 随机出题</span>')
    const select=controls.querySelector('select')
    select.value=mathGrade
    select.onchange=()=>restart(Number(select.value))
  }
  function open({root,pupils,shuffle,esc,letters,segmented,life,finish,mathGrade,restart,manage,guided}) {
    root.insertAdjacentHTML('beforeend','<div class="gradeCourse"></div><div class="gradeDesk"></div><div class="classPrompt gradeTools"></div>')
    const desk=root.querySelector('.gradeDesk'), tools=root.querySelector('.gradeTools')
    if(!pupils.length) {
      desk.innerHTML='<strong>还没有作业本，请先在管理名单里添加同学。</strong>'
      tools.innerHTML='<button>管理名单</button>'
      tools.firstChild.onclick=manage
      return null
    }
    if(guided) root.querySelector('.gradeCourse').textContent='小老师 · 批改一本作业'
    else drawCourse(root.querySelector('.gradeCourse'),mathGrade,restart)
    const subject=mathGrade?'math':School.subject()
    const zh=subject==='zh'
    const title={zh:'语文',en:'英语',math:'数学'}[subject]
    const kind={zh:'拼音',en:'单词',math:'答案'}[subject]
    desk.dataset.subject=subject
    const course=subject+'/'+(mathGrade||Materials.active()?.id||School.book())
    const history=life.homeworkHistory(course)
    const deck=Homework.create({history,course,learning:Learning,grade:mathGrade,words:mathGrade?null:School.pool(),zh,letters,shuffle})
    let book=0, rows, line, fixing, typed, stamp, lastFix, corrected=0
    const last=()=>book===pupils.length-1
    const note=msg=>{tools.querySelector('[role=status]').textContent=msg}
    function turn() {
      lastFix=null
      line=0
      stamp=0
      fixing=false
      rows=deck.draw()
      const p=pupils[book]
      desk.innerHTML=`<aside><div class="gradeStack">${title}<br>作业本</div>待批改 · ${pupils.length-book}</aside>
        <div class="gradePage">
          <div class="gradeTitle">${title}作业本 <small>${esc(p.name)}</small></div>
          ${rows.map(({q,shown})=>`<div class="gradeRow"><b>${q.name}</b><span>${shown}</span><em></em></div>`).join('')}
          <div class="gradeFoot">小老师签章</div>
        </div>
        <aside><div class="gradeStudent">${Characters.draw(p)}</div>
          <strong>${esc(p.name)}</strong><div class="gradeBubble">请帮我检查${kind}吧！</div>
          <b>已批改 · ${book} / ${pupils.length}</b></aside>`
      highlight()
      audio.cue('flip')
    }
    function highlight() {
      Learning.cue()
      tools.innerHTML='<div role="status"></div><button class="gradeNo">F　✗ 有错</button><button class="gradeYes">J　✓ 正确</button>'
      tools.querySelector('.gradeNo').onclick=()=>judge(false)
      tools.querySelector('.gradeYes').onclick=()=>judge(true)
      desk.querySelectorAll('.gradeRow')[line].classList.add('checking')
      note('第 '+(line+1)+' 题 · 「'+rows[line].q.name+'」的'+kind+'写对了吗？')
    }
    function judge(yes) {
      const {shown,q}=rows[line]
      Learning.question(course,q,yes,shown===q.answer,!rows[line].missed)
      if(yes!==(shown===q.answer)) {
        rows[line].missed=true
        return note('再看看「'+q.name+'」，正确'+kind+'是 '+q.answer)
      }
      if(yes) return mark()
      fixing=true
      typed=''
      desk.querySelector('.checking span').classList.add('crossed')
      tools.innerHTML='<div role="status"></div><strong class="spelling"></strong>'
      hint()
    }
    function hint() {
      const {q}=rows[line]
      note('请订正「'+q.name+'」的'+kind+(zh?'，不打空格和声调，ü 按 V':''))
      const i=typed.length
      tools.querySelector('strong').innerHTML=zh?segmented(q,true,typed):
        '<em>'+q.answer.slice(0,i)+'</em><mark>'+q.answer[i]+'</mark>'+q.answer.slice(i+1)
    }
    function mark() {
      const row=desk.querySelector('.checking')
      const {q}=rows[line]
      if (fixing && !rows[line].missed) Learning.grade(course,q,true)
      row.classList.remove('checking')
      row.querySelector('em').textContent=fixing?q.answer:'✓'
      if(fixing) {
        corrected++
        lastFix=zh?q:null
        fixing=false
      }
      deck.record(rows[line])
      life.save()
      audio.cue('pen')
      if(++line<rows.length) return highlight()
      tools.innerHTML='<div role="status">选印章，再点作业本盖章，或按回车</div>'+stamps.map(s=>`<button>${s}</button>`).join('')
      if(rows.every(({q,shown})=>shown===q.answer)) {
        desk.querySelector('.gradeBubble').textContent='全对啦！谢谢小老师！'
        note('这本全对！选印章，点作业本或按回车')
      }
      const buttons=tools.querySelectorAll('button')
      buttons.forEach((b,i)=>b.onclick=()=>{
        stamp=i
        b.blur()
        buttons.forEach((el,j)=>el.setAttribute('aria-pressed',i===j))
      })
      buttons[0].click()
      const page=desk.querySelector('.gradePage')
      page.classList.add('ready')
      page.onclick=e=>seal(e)
    }
    function seal(e) {
      line++
      const page=desk.querySelector('.gradePage')
      page.onclick=null
      page.classList.remove('ready')
      const rect=page.getBoundingClientRect()
      const pos=e?[e.clientX-rect.left-page.clientLeft,e.clientY-rect.top-page.clientTop]:[rect.width*.78,rect.height*.88]
      page.insertAdjacentHTML('beforeend',`<b class="gradeSeal" style="--x:${pos[0]}px;--y:${pos[1]}px;rotate:${Math.random()*24-12}deg">${stamps[stamp]}</b>`)
      audio.cue('stamp')
      if(last()) audio.win()
      const reward=finish(pupils[book],lastFix,last())
      desk.querySelector('.gradeBubble').textContent=replies[stamp]
      desk.querySelector('.gradeStudent').classList.add('happy')
      desk.querySelector('aside:last-child b').textContent='已批改 · '+(book+1)+' / '+pupils.length
      desk.querySelector('aside:first-child').textContent=last()?'全部批完啦！':'待批改 · '+(pupils.length-book-1)
      tools.innerHTML=`<div role="status">${last()?'本轮订正了 '+corrected+' 题！ ':''}${reward}</div><button class="gradeYes">${last()?(guided?'下课啦':'再来一轮'):'下一本 ↵'}</button>`
      tools.querySelector('button').onclick=()=>{if(last()) return restart(mathGrade); book++; turn()}
    }
    function key(e) {
      if(document.activeElement.matches('select')) return
      if(e.isComposing || e.keyCode===229) return note('请切换到英文输入法')
      const k=e.key.toLowerCase()
      if(k==='enter' && document.activeElement.matches('button')) return
      if(line>=rows.length) {
        if(k!=='enter') return
        e.preventDefault()
        if(line===rows.length) seal()
        else tools.querySelector('button').click()
        return
      }
      if(!(fixing && mathGrade?/^[0-9.]$/:/^[a-z]$/).test(k) && k!=='backspace') return
      e.preventDefault()
      document.activeElement.blur()
      if(!fixing) {
        if(k==='j'||k==='f') judge(k==='j')
        return
      }
      if(k==='backspace') {typed=typed.slice(0,-1); return hint()}
      const {q}=rows[line]
      const answer=letters(q.answer)
      const ok=answer[typed.length]===k
      if(!ok && !rows[line].missed) {
        Learning.grade(course,q,false)
        rows[line].missed=true
      }
      const keys=answer.toUpperCase()
      Learning.press({module:'correction',course,campus:true,target:keys[typed.length],actual:k.toUpperCase(),
        pos:typed.length,attempt:rows[line].attempt ||= {},item:mathGrade?null:{keys,text:q.name,pinyin:q.py}})
      life.press(zh?q:null,typed.length,ok)
      if(!ok) return note('再试一次，下一位是 '+answer[typed.length].toUpperCase())
      typed+=k
      audio.hit(typed.length)
      if(typed===answer) mark()
      else hint()
    }
    turn()
    return {key}
  }
  return {open}
})()
