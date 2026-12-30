'use strict'
const CampusChase=(()=>{
  // Coordinates in the central panel of campus-panorama, independent of window size.
  const gate='M170 467 C155 314 257 330 378 286 Q454 265 560 248'
  const track=' C655 238 728 273 708 295 C693 321 750 326 765 279 C728 175 1020 162 1042 232 C1060 335 805 350 765 279'
  const lunch=' C779 340 802 351 751 393 Q710 433 847 445'
  const pond='M246 201 C27 171 45 307 174 281 S284 236 315 250 Q375 293 378 286 Q454 265 560 248'
  const garden='M170 467 C250 465 283 542 399 498 Q365 447 456 439 C453 516 620 517 724 468 Q755 450 847 445'
  const courses=[
    ['上学小径','教学楼',200,gate],
    ['池塘探险','操场',300,pond+' Q755 207 765 279'],
    ['操场绕圈','食堂',500,'M560 248'+track+lunch],
    ['花园小径','食堂',350,garden],
    ['环校挑战','食堂',800,gate+track+lunch]
  ]
  const items=['📕 作业本','🧢 帽子','✏️ 铅笔','🧤 手套','🎀 发带']
  const pick=a=>a[Math.floor(Math.random()*a.length)]
  let nextInvite=0
  function mount(map,people,log,hooks) {
    const students=people.filter(p=>p.role==='同学')
    const me=students.find(p=>p.resident)||students[0]||people[0]
    const others=students.filter(p=>p!==me)
    const pet=Outings.companionInfo(log,true)
    let panel,banner,frame,timer
    function dismiss(){
      banner?.remove()
      banner=null
    }
    function close(){
      cancelAnimationFrame(frame)
      panel?.close()
      panel?.remove()
      panel=null
      hooks.resume()
    }
    function request(host,person,item,accept,decline){
      host.innerHTML=`<div class="chaseRequest">${person?Characters.draw(person):'🎒'}
        <div><strong></strong><br>${pet.name}叼走了我的${item}，能帮我追回来吗？</div>
        <button class="chaseYes">我来帮你</button><button class="chaseNo">下次吧</button></div>`
      host.querySelector('strong').textContent=(person?.name||'值日生')+' 正在求助'
      host.querySelector('.chaseYes').onclick=accept
      host.querySelector('.chaseNo').onclick=decline
    }
    function invite(){
      if(!map.isConnected||document.hidden||log.noEvents||Date.now()<nextInvite||!hooks.ready()||
          document.querySelector('dialog[open],:popover-open')||Math.random()>.35) return
      nextInvite=Date.now()+180000
      const person=pick(others),item=pick(items)
      banner=document.createElement('aside')
      banner.className='chaseInvite'
      map.parentNode.append(banner)
      request(banner,person,item,()=>start('CHASE',person,item),dismiss)
      timer=setTimeout(dismiss,16000)
    }
    const interval=setInterval(invite,30000)
    function start(mode,person=pick(others),item=pick(items)){
      if(panel) return
      dismiss()
      hooks.suspend()
      panel=document.createElement('dialog')
      panel.className='chaseDialog'
      panel.setAttribute('aria-label','校园大追逐')
      document.body.append(panel)
      panel.oncancel=e=>{e.preventDefault();close()}
      panel.onkeydown=e=>e.stopPropagation()
      if(mode==='HELP') request(panel,person,item,()=>run(false,person,item),close)
      else run(mode==='RACE',person,item)
      panel.showModal()
    }
    function run(race,person,item){
      const [title,end,total,d]=pick(courses)
      const motion=!document.body.classList.contains('still')&&!matchMedia('(prefers-reduced-motion: reduce)').matches
      const words=['ball','fish','book','bell','food','gate','flower','jump','play','love','run','dance','hello','spin','sleep']
      const route=`<path d="${d}" fill="none" stroke-linecap="round"`
      panel.classList.add('playing')
      panel.innerHTML=`<div class="chaseBar"><strong>${race?'萌宠赛跑':'萌宠大追捕'} · ${title}</strong>
        <div class="chaseProgress"><i></i><b></b></div><span>🏁 ${end} · ${total} 米</span>
        <button class="chasePause">暂停</button><button class="chaseExit">退出</button></div>
        <div class="chaseView"><div class="chaseWorld">
          <svg viewBox="0 0 1120 560" preserveAspectRatio="none">
            ${route} stroke="#754320" stroke-width="22"/>
            ${route} stroke="#ffca52" stroke-width="18"/>
            ${route} stroke="#fff5c9" stroke-width="12"/>
            ${route} stroke="#b47536" stroke-width="4" stroke-dasharray="5 12"/>
            ${route} class="chaseGap" stroke="#ff873a" stroke-width="12"/>
            ${route} class="chaseDone" stroke="#6dcab0" stroke-width="12"/>
          </svg>
          <div class="chaseFlag">🏁</div>
          <div class="chasePlayer"><b>我</b>${me?Characters.draw(me,true):'🏃'}</div>
          <div class="chasePet"><b>${pet.name}</b>${pet.art}<em>${race?'':item.split(' ')[0]}</em></div>
        </div>
        <svg class="chaseMini" viewBox="0 0 1120 560">${route} stroke="#ffe6a0" stroke-width="22"/>
          <circle fill="#ff872e" r="34"/><circle fill="#62ffda" r="28"/></svg>
        </div>
        <div class="chaseDesk"><div><strong class="chaseDistance"></strong><small class="chaseMeters"></small></div>
          <div><div class="chaseType"></div><small class="chaseHint"></small></div>
          <div><strong class="chaseCombo"></strong><small>${race?'抢先冲过终点':'追回 '+item}</small></div></div>`
      const get=s=>panel.querySelector(s)
      const path=get('.chaseDone'),length=path.getTotalLength()
      const point=m=>path.getPointAtLength(length*m/total)
      const place=(el,p)=>{
        el.style.left=p.x/11.2+'%'
        el.style.top=p.y/5.6+'%'
      }
      place(get('.chaseFlag'),point(total))
      // Orient each chevron along the local tangent, including the track crossing.
      const arrows=document.createElementNS('http://www.w3.org/2000/svg','g')
      for(let s=55;s<length-30;s+=90){
        const p=path.getPointAtLength(s),q=path.getPointAtLength(s+1)
        const arrow=document.createElementNS(arrows.namespaceURI,'path')
        arrow.setAttribute('transform',`translate(${p.x} ${p.y}) rotate(${Math.atan2(q.y-p.y,q.x-p.x)*180/Math.PI})`)
        arrow.setAttribute('d','M-4 -5 L3 0 L-4 5')
        arrow.setAttribute('stroke','#80421f')
        arrow.setAttribute('stroke-width','3')
        arrows.append(arrow)
      }
      path.after(arrows)
      for(let m=100;m<total;m+=100){
        const sign=document.createElement('span')
        sign.className='chaseSign'
        sign.textContent=m+'m'
        get('.chaseWorld').prepend(sign)
        place(sign,point(m))
      }
      let player=0,target=0,rival=race?0:total*.18,elapsed=0,last=0,paused=false,started=false
      let word=pick(words),pos=0,combo=0,correct=0,errors=0
      const duration=45+total/20
      function render(){
        const a=point(player),b=point(rival)
        place(get('.chasePlayer'),a)
        place(get('.chasePet'),b)
        const gap=rival-player
        get('.chasePet').classList.toggle('near',Math.hypot(a.x-b.x,a.y-b.y)<65)
        for(const [selector,p] of [['circle',b],['circle:last-child',a]]){
          const dot=get('.chaseMini '+selector)
          dot.setAttribute('cx',p.x)
          dot.setAttribute('cy',p.y)
        }
        get('.chaseGap').style.strokeDasharray=length*rival/total+' '+length
        path.style.strokeDasharray=length*player/total+' '+length
        get('.chaseProgress i').style.width=player/total*100+'%'
        get('.chaseProgress b').style.left=rival/total*100+'%'
        get('.chaseDistance').textContent=gap===0?'并肩奔跑':(gap<0?'领先 ':'还差 ')+Math.ceil(Math.abs(gap))+' 米'
        get('.chaseMeters').textContent='我 '+Math.floor(player)+' 米 · 宠物 '+Math.floor(rival)+' 米'
        if(started&&motion){
          const zoom=Math.min(1.55,880/(Math.abs(a.x-b.x)+1),430/(Math.abs(a.y-b.y)+1))
          const shift=n=>Math.max(1-zoom,Math.min(0,.5-n*zoom))*100
          get('.chaseWorld').style.transform=`translate(${shift((a.x+b.x)/2240)}%,${shift((a.y+b.y)/1120)}%) scale(${zoom})`
        }
      }
      function prompt(wrong=false){
        get('.chaseType').innerHTML=paused?'已暂停':`<span>${word.slice(0,pos)}</span><b class="${wrong?'miss':''}">${word[pos]}</b>${word.slice(pos+1)}`
        get('.chaseHint').textContent=paused?'按空格继续':wrong?'再试一次，按 '+word[pos].toUpperCase():started?'连续打对加速 · 空格暂停':'照着字母打，第一键出发！'
        get('.chaseCombo').textContent='连击 × '+combo
      }
      function finish(won){
        panel.onkeydown=e=>e.stopPropagation()
        const message=race?(won?'你先冲线啦！':'宠物先到啦！'):won?'追回了'+item+'！':'还差 '+Math.ceil(rival-player)+' 米就追上了！'
        get('.chasePlayer').dataset.motion=won?'wave':''
        get('.chasePet').classList.remove('running')
        if(won&&!race){
          get('.chasePlayer b').textContent=item.split(' ')[0]
          get('.chasePet em').remove()
        }
        get('.chasePause').hidden=true
        get('.chaseDesk').innerHTML=`<div><strong>${message}</strong><small></small></div>
          <div>打对 ${correct} 次 · 准确率 ${Math.round(100*correct/(correct+errors))}%</div>
          <button class="chaseAgain">再来一局</button>`
        get('.chaseDesk small').textContent=won&&!race?(person?.name||'值日生')+'说，谢谢你！':'用时 '+Math.ceil(elapsed)+' 秒'
        get('.chaseAgain').onclick=()=>run(race,person,item)
        get('.chaseAgain').focus()
        audio.cue(won?'discover':'landing')
      }
      function tick(now){
        if(paused) return
        const dt=Math.max(0,(now-last)/1000)
        last=now
        elapsed+=dt
        rival=Math.min(total,rival+dt*total*(race?1:.82)/duration)
        player=Math.min(target,player+dt*total/6)
        get('.chasePlayer').dataset.motion=motion&&player<target?'run':''
        render()
        if(race?player>=total:player>=rival) return finish(true)
        if(rival>=total) return finish(false)
        frame=requestAnimationFrame(tick)
      }
      function pause(){
        paused=!paused
        cancelAnimationFrame(frame)
        get('.chasePause').textContent=paused?'继续':'暂停'
        get('.chasePet').classList.toggle('running',motion&&started&&!paused)
        get('.chasePlayer').dataset.motion=''
        prompt()
        last=performance.now()
        if(started&&!paused) frame=requestAnimationFrame(tick)
      }
      get('.chaseExit').onclick=close
      if(panel.open) get(".chasePause").focus()
      get('.chasePause').onclick=pause
      panel.onkeydown=e=>{
        e.stopPropagation()
        if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.repeat) return
        if(e.key===' '){e.preventDefault();return pause()}
        if(paused||!/^[a-z]$/i.test(e.key)) return
        e.preventDefault()
        if(!started){
          started=true
          last=performance.now()
          get('.chasePet').classList.toggle('running',motion)
          frame=requestAnimationFrame(tick)
        }
        if(e.key.toLowerCase()!==word[pos]){
          errors++
          combo=0
          return prompt(true)
        }
        correct++
        combo++
        audio.hit(pos)
        const complete=++pos===word.length
        target=Math.min(total,target+total/duration*(1+Math.min(combo,10)*.035+(complete ? .7 : 0)))
        if(complete){
          pos=0
          word=pick(words.filter(w=>w!==word))
        }
        prompt()
      }
      prompt()
      render()
    }
    return {start,destroy(){
      clearInterval(interval)
      clearTimeout(timer)
      dismiss()
      if(panel) close()
    }}
  }
  return {mount}
})()
