'use strict'
// Keep letters free for names until the player explicitly opens the word controls.
const ClassKeys=(()=>{
  function mark(button,key,caption=key) {
    if(!button) return
    button.dataset.keyCap=caption
    button.setAttribute('aria-keyshortcuts',key)
  }
  function number(host,selector) {
    const buttons=[...host.querySelectorAll(selector)].filter(b=>!b.hidden && !b.disabled)
    buttons.slice(0,10).forEach((b,i)=>mark(b,String((i+1)%10)))
  }
  function allowed(e) {
    return !e.defaultPrevented && !e.isComposing && e.keyCode!==229 && !e.repeat &&
      !e.ctrlKey && !e.metaKey && !e.altKey &&
      !e.target.closest('input,textarea,select,[contenteditable]')
  }
  function activate(host,e) {
    if(!host || !allowed(e) || e.shiftKey || !/^\d$/.test(e.key)) return false
    const button=host.querySelector('button[data-key-cap="'+e.key+'"]:not([disabled]):not([hidden])')
    if(!button || !button.getClientRects().length) return false
    e.preventDefault()
    button.click()
    return true
  }
  function roles(box) {
    mark(box.querySelector('#roleClose'),'Escape','Esc')
    mark(box.querySelector('#roleBack'),'Backspace','⌫')
    // Form answers, course selectors and comments always own their input.
    if(box.querySelector('input,select,textarea')) return
    number(box,'button:not(header button)')
  }
  function card(box) {
    number(box,'button')
  }
  function planner(box) {
    number(box,'.subjectTabs button,.gameChoices button')
    mark(box.querySelector('#goSchool'),'7')
  }
  function practice(root) {
    number(root,'.classTabs #recall,.classTabs #delivery,.classActions button')
  }
  function commands(room,identities,schedule) {
    const role=identities.active
    const deskWord=room.classList.contains('atRecess')?'BACK':role==='学生'?'DESK':role==='老师'?'TEACH':'TEAM'
    const roleAction=role==='老师'?['ASK','课堂提问','🙋']:role==='校长'?['CHECK','巡视校园','🔎']:['HAND','举手回答','🙋']
    const items=[
      [...roleAction,()=>identities.open(role==='校长'?'inspect':'call')],
      [deskWord,room.querySelector('#schoolDay').textContent,'🎒','#schoolDay'],
      ['TIME','校园时间','🕒','.schoolClock','4'],
      ['FRIEND','同学录','👋','.openPals','5'],
      ['GAME','趣事簿','🎲','#eventAlbum','6'],
      ['PHOTO','班级合影','📷','#classMore [data-mode="3"]','7'],
      ['ROLE','身份与任务','🏫','.roleEntry','8'],
      ['STAR','荣誉墙','⭐','#classGrowth','9'],
      ['CLASS','随堂课程','📚','#followClass:not([hidden])',';'],
      ['BOOK','随堂练习','📖',()=>schedule.practice()],
      ['MAP','校园地图','🗺️',()=>document.getElementById('campusHome').click()]
    ]
    return items.filter(([, , ,action])=>typeof action==='function'||room.querySelector(action))
  }
  function open(room,items,identities) {
    const box=document.createElement('dialog')
    box.className='classWords'
    box.setAttribute('aria-label','教室口令')
    box.innerHTML=`<header><strong>教室口令</strong><button type="button">关闭</button></header>
      <p>拼完单词就能行动，也可以直接点选。</p>
      <section></section><output aria-live="polite"></output>
      <footer>1 学生　2 老师　3 校长　·　回到教室后用方向键选座，回车确认</footer>`
    const close=box.querySelector('header button')
    mark(close,'Escape','Esc')
    close.onclick=()=>box.close()
    box.onclose=()=>box.remove()
    let typed=''
    const output=box.querySelector('output')
    const choices=items.map(([word,label,icon,action,shortcut])=>{
      const b=document.createElement('button')
      b.innerHTML='<span aria-hidden="true"></span><b></b><small></small>'
      b.firstChild.textContent=icon
      b.lastChild.textContent=label
      if(shortcut) mark(b,shortcut)
      b.onclick=()=>{
        box.close()
        if(typeof action==='function') action()
        else room.querySelector(action)?.click()
      }
      box.querySelector('section').append(b)
      return {b,word}
    })
    function paint(message) {
      for(const {word,b} of choices) {
        const matches=word.startsWith(typed)
        const n=matches?typed.length:0
        b.classList.toggle('faded',!matches)
        b.querySelector('b').innerHTML='<em>'+word.slice(0,n)+'</em>'+word.slice(n)
      }
      output.textContent=message || (typed?'已输入 '+typed+'　·　退格键修改':'输入首字母试试　·　退格键修改')
    }
    box.onkeydown=e=>{
      if(!allowed(e)) return
      if(/^[123]$/.test(e.key)) {
        e.preventDefault()
        box.close()
        return identities.switchTo(Number(e.key)-1)
      }
      if(!/^[a-z]$/i.test(e.key) && e.key!=='Backspace') return
      e.preventDefault()
      if(e.key==='Backspace') {typed=typed.slice(0,-1);return paint()}
      const next=typed+e.key.toUpperCase()
      const match=choices.find(row=>row.word.startsWith(next))
      if(!match) {
        audio.cue('retry')
        const hint=choices.find(row=>row.word.startsWith(typed)).word
        return paint('再试一次　'+hint+'　·　下一个字母 '+hint[typed.length])
      }
      typed=next
      audio.hit(typed.length-1)
      if(typed===match.word) match.b.click()
      else paint()
    }
    paint()
    room.append(box)
    box.showModal()
    choices[0].b.focus({preventScroll:true})
  }
  function lobby(room,identities,schedule) {
    const launcher=document.createElement('button')
    launcher.className='wordTrigger'
    launcher.innerHTML='<span aria-hidden="true">⌨</span> 口令'
    mark(launcher,'/')
    launcher.onclick=()=>open(room,commands(room,identities,schedule),identities)
    room.append(launcher)
    mark(room.querySelector('#classAction'),'Space','空格')
    mark(room.querySelector('#schoolDay'),'Enter','回车')
    mark(room.querySelector('[popovertarget="classMore"]'),'0')
    // Keep 7 for the photo in every role, even when the teacher has extra actions.
    let keyNumber=1
    for(const b of room.querySelectorAll('#classMore button')) {
      if(keyNumber===7) keyNumber++
      mark(b,b.dataset.mode==='3'?'7':String(keyNumber++))
    }
    for(const [,label,,selector,key] of commands(room,identities,schedule)) {
      if(!key) continue
      const b=room.querySelector(selector)
      b.dataset.lobbyKey=key
      b.setAttribute('aria-keyshortcuts',key)
      b.title=(b.title||label)+' · '+key
    }
    room.addEventListener('focusin',e=>{
      room.classList.toggle('selectSeat',e.target.matches('.pupil'))
    })
    room.addEventListener('focusout',()=>room.classList.remove('selectSeat'))
  }
  function key(root,e) {
    if(!allowed(e)) return false
    const dialog=root.querySelector('dialog[open]')
    if(dialog) {
      const back=dialog.querySelector('#roleBack')
      if(back && e.key==='Backspace') {
        e.preventDefault()
        back.click()
        return true
      }
      return activate(dialog,e)
    }
    const menu=root.querySelector('#classMore:popover-open')
    if(menu) {
      if(e.key==='0') {e.preventDefault();menu.hidePopover();return true}
      return activate(menu,e)
    }
    if(root.querySelector(':popover-open')) return false
    const room=root.querySelector('.classLobby')
    if(room) {
      const target={';':'#followClass:not([hidden])','/':'.wordTrigger','0':'[popovertarget="classMore"]',PageUp:'#prev',PageDown:'#next','9':'#classGrowth'}[e.key]
      const button=/^[4-8]$/.test(e.key)
        ?room.querySelector('button[data-lobby-key="'+e.key+'"]')
        :target && room.querySelector(target)
      if(!button) return false
      e.preventDefault()
      button.click()
      return true
    }
    if(root.querySelector('.lesson,.photo') && activate(root.querySelector('.classTabs'),e)) return true
    const scene=root.querySelector('.classPractice,.lesson[data-game]')
    return scene && activate(scene,e)
  }
  function browse(root,e,typing) {
    if(!/^(Arrow(Left|Right|Up|Down)|PageUp|PageDown|Escape|0)$/.test(e.key) ||
       e.repeat || !navigationKey(e) || root.querySelector('.dedup')) return false
    if(e.key==='0') {
      const bar=root.querySelector('.campusBar')
      return bar && activate(bar,e)
    }
    if(e.key==='Escape') {
      if(typing && root.querySelector('.spelling')) return false
      if(!root.querySelector('.mall,.activityGrid,.campusBar > .sceneTabs,.showRoom')) return false
      e.preventDefault()
      root.querySelector('#toCloset,#campusHome').click()
      return true
    }
    const horizontal=e.key==='ArrowLeft' || e.key==='ArrowRight'
    const page=e.key.startsWith('Page')
    const prev=e.key==='ArrowLeft' || e.key==='PageUp'
    if(page || (horizontal && root.querySelector('.showRoom'))) {
      const selector=page
        ? (prev?'#prevShelf,#prevCast,[data-shelf="-1"]':'#nextShelf,#nextCast,[data-shelf="1"]')
        : (prev?'#prevModel':'#nextModel')
      const button=root.querySelector(selector)
      if(!button?.getClientRects().length) return false
      e.preventDefault()
      button.click()
      return true
    }
    if(horizontal && !root.querySelector('#wearer')) {
      if(cycleButtons(e,root.querySelectorAll('.sceneTabs button[data-scene],.mallNav [data-section]'),true)) return true
    }
    if(!horizontal && cycleButtons(e,root.querySelectorAll('[data-wear-category]'),true)) return true
    return cycleButtons(e,root.querySelectorAll('.directory [data-trip],.storyHub .lifeCards button'))
  }
  return {lobby,card,roles,practice,key,browse,mark,planner}
})()
