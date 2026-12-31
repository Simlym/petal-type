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
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n))
  const commands='ball fish book bell food gate flower jump play love run dance hello spin sleep'
    .split(' ').map(word=>({keys:word.toUpperCase(),text:'宠物口令'}))
  function banks(){
    const en=SchoolEnglish.filter(w=>w.book===School.book())
    const zh=SchoolChinese.filter(w=>w.book===School.book())
    const seen=new Set()
    const review=[...School.bank('en'),...School.bank('zh'),...commands].filter(w=>{
      const id=w.pinyin?w.text+'/'+w.keys:w.keys
      if(seen.has(id)||!/^[A-Z]{1,18}$/.test(w.keys)||!Learning.hasMistake(w)) return false
      seen.add(id)
      return true
    })
    return {pet:commands,en,zh,review}
  }
  const styles=[
    {say:'喵，跟得上吗？',speed:1.35,icon:'🐾'},
    {say:'飞盘！等我一下！',speed:.48,icon:'🥏'},
    {say:'先吃口胡萝卜～',speed:0,icon:'🥕'}
  ]
  let nextInvite=0
  function mount(map,people,log,hooks) {
    const students=people.filter(p=>p.role==='同学')
    const me=students.find(p=>p.resident)||students[0]||people[0]
    const others=students.filter(p=>p!==me)
    const pet=Outings.companionInfo(log,true)
    const companion=[0,1,2].includes(log.companion)?log.companion:0
    const style=styles[companion]
    let panel,banner,frame,timer,autoPause
    const hidden=()=>{if(document.hidden) autoPause?.()}
    const blur=()=>autoPause?.()
    window.addEventListener('blur',blur)
    document.addEventListener('visibilitychange',hidden)
    function dismiss(){
      banner?.remove()
      banner=null
    }
    function close(){
      cancelAnimationFrame(frame)
      autoPause=null
      Learning.pause()
      panel?.close()
      panel?.remove()
      panel=null
      hooks.resume()
    }
    function request(host,person,item,accept,decline){
      host.innerHTML=`<div class="chaseRequest">${person?Characters.draw(person):'🎒'}
        <div><strong></strong>${pet.name}叼走了我的<span>${item}，</span><br>能帮我追回来吗？</div>
        <div class="chaseActions"><button class="chaseYes">我来帮你</button><button class="chaseNo">下次吧</button></div></div>`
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
    function run(race,person,item,initialBank='en'){
      const [title,end,total,d]=pick(courses)
      const motion=!document.body.classList.contains('still')&&!matchMedia('(prefers-reduced-motion: reduce)').matches
      const pools=banks()
      const labels={pet:'口令',en:School.book()+'英语',zh:School.book()+'拼音',review:'错词 '+pools.review.length}
      let practice=pools[initialBank].length?initialBank:pools.en.length?'en':'pet'
      let entry,word,parts,pace,attempt
      const route=`<path d="${d}" fill="none" stroke-linecap="round"`
      panel.classList.add('playing')
      panel.classList.toggle('stillChase',!motion)
      panel.innerHTML=`<div class="chaseBar"><strong>${race?'萌宠赛跑':'萌宠大追捕'} · ${title}</strong>
        <div class="chaseProgress"><i></i><b></b></div><span>🏁 ${end} · ${total} 米</span>
        <button class="chasePause">暂停</button><button class="chaseExit">退出</button></div>
        <div class="chaseView">
          <div class="chaseChoices" aria-label="选择题库">
            ${Object.keys(labels).map(key=>`<button data-bank="${key}" ${pools[key].length?'':'disabled'}>${labels[key]}</button>`).join('')}
          </div>
          <div class="chaseWorld">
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
          <div class="chasePet"><span class="chaseSpeech"></span><b>${pet.name}</b>${pet.art}<em>${race?'':item.split(' ')[0]}</em></div>
        </div>
        <svg class="chaseMini" viewBox="0 0 1120 560">${route} stroke="#ffe6a0" stroke-width="22"/>
          <circle fill="#ff872e" r="34"/><circle fill="#62ffda" r="28"/></svg>
        </div>
        <div class="chaseDesk"><div><strong class="chaseDistance"></strong><small class="chaseMeters"></small></div>
          <div><div class="chaseMeaning"></div><div class="chaseType"></div><small class="chaseHint"></small></div>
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
      let pos=0,combo=0,correct=0,errors=0,velocity=0,wait=0,rested=false
      let surprise=total*(.25+Math.random()*.15),surpriseTime=0
      function nextWord(){
        const pool=pools[practice]
        entry=pick(pool.length===1?pool:pool.filter(w=>w!==entry))
        word=entry.keys.toLowerCase()
        parts=entry.pinyin?Classroom.syllables({name:entry.text,py:entry.pinyin}):[word]
        if(parts.join('')!==word) parts=[word]
        attempt={}
        pos=0
        get('.chaseMeaning').textContent=entry.text+(entry.pinyin?' · '+entry.pinyin:'')
        get('.chaseType').style.setProperty('--letters',Math.max(7,word.length+parts.length-1))
      }
      function choose(key){
        if(started||!pools[key].length) return
        practice=key
        const history=log.chase?.pace?.[key]
        pace=Number.isFinite(history)?clamp(history,22,180):55
        for(const button of panel.querySelectorAll('[data-bank]')){
          button.setAttribute('aria-pressed',button.dataset.bank===key)
        }
        nextWord()
        prompt()
      }
      get('.chaseChoices').onclick=e=>{
        if(e.target.dataset.bank) choose(e.target.dataset.bank)
      }
      const duration=45+total/20
      const runner=get('.chasePlayer'),animal=get('.chasePet'),world=get('.chaseWorld')
      const child=ChaseMotion.student(get('.chasePlayer .figure'),me)
      const petMotion=PetMotion.mount(get('.chasePet .petPal'))
      const prize=get('.chasePet em')
      // Sample a short arc rather than a single pixel at sharp joins.
      function direction(m){
        const distance=length*m/total
        const from=path.getPointAtLength(Math.max(0,distance-9))
        const to=path.getPointAtLength(Math.min(length,distance+12))
        return [to.x-from.x,to.y-from.y]
      }
      const space=76*total/length
      function render(dt=0){
        const gap=rival-player
        // Leave one body length between the sprites at contact. Take that
        // space along the curve so neither lands in the flower beds on turns.
        // The route paint, meters and mini-map always show the exact positions.
        const separation=Math.hypot(gap,space)
        const rear=clamp((player+rival-separation)/2,0,total-separation)
        const p=race?player:rear,r=race?rival:rear+separation
        const a=point(p),b=point(r)
        const playerHeading=direction(p),petHeading=direction(r)
        const markers=[point(rival),point(player)]
        // In a race the lead can change. Open two lanes perpendicular to
        // the track near a pass, starting side by side at the whistle.
        if(race&&Math.abs(gap)<space*2){
          const [vx,vy]=direction((player+rival)/2)
          const angle=Math.atan2(vx,-vy)*Math.min(1,elapsed*2)
          const offset=38*clamp(2-Math.abs(gap)/space,0,1)
          const x=offset*Math.cos(angle),y=offset*Math.sin(angle)
          a.x-=x
          b.x+=x
          a.y-=y
          b.y+=y
        }
        const dx=b.x-a.x,dy=b.y-a.y
        place(runner,a)
        place(animal,b)
        runner.classList.toggle('labelBeside',dy<0&&Math.abs(dx)<55&&dy>-135)
        animal.classList.toggle('labelBeside',dy>0&&Math.abs(dx)<65&&dy<135)
        if(dt&&motion){
          child.step(dt,...playerHeading,velocity*duration/total)
          if(wait||(surpriseTime&&!style.speed)){
            petMotion.rest()
            prize.style.cssText=''
          }else{
            const paceFactor=clamp(pace/55,.75,1.4)*(surpriseTime?style.speed:1)
            const mouth=petMotion.step(dt,...petHeading,true,paceFactor)
            prize.style.left=mouth.x/1.2+'%'
            prize.style.top=mouth.y/1.39+'%'
          }
        }
        for(const [selector,p] of [['circle',markers[0]],['circle:last-child',markers[1]]]){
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
          const zoom=Math.max(1,Math.min(1.85-.7*Math.min(1,Math.abs(gap)/(.42*total)),930/(Math.abs(dx)+1),560/(Math.abs(dy)+212)))
          const shift=n=>Math.max(1-zoom,Math.min(0,.5-n*zoom))*100
          world.style.transform=`translate(${shift((a.x+b.x)/2240)}%,${shift((a.y+b.y-118)/1120)}%) scale(${zoom})`
          world.style.setProperty('--label-scale',1/Math.sqrt(zoom))
        }
      }
      function prompt(wrong=false){
        let offset=0
        get('.chaseType').innerHTML=paused?'已暂停':parts.map(part=>{
          const i=pos-offset
          offset+=part.length
          if(i<0) return part
          if(i>=part.length) return `<span>${part}</span>`
          return `<span>${part.slice(0,i)}</span><b class="${wrong?'miss':''}">${part[i]}</b>${part.slice(i+1)}`
        }).join('<i class="chaseSyllableGap"></i>')
        get('.chaseHint').textContent=paused?'按空格继续':wrong?'再试一次，按 '+word[pos].toUpperCase():started?'连续打对加速 · 空格暂停':'照着字母打，第一键出发！'
        get('.chaseCombo').textContent='连击 × '+combo
      }
      function finish(won){
        autoPause=null
        Learning.pause()
        panel.onkeydown=e=>e.stopPropagation()
        // Smooth speeds separately for each bank. Very short runs are too noisy.
        const measured=clamp(correct*60/elapsed,22,180)
        const nextPace=elapsed<5||correct<5?pace:Math.round(.65*pace+.35*measured)
        const reward=hooks.settle({practice,pace:nextPace,won,person:race?null:person,item,me,companion})
        get('.chaseSpeech').textContent=''
        const message=race?(won?'你先冲线啦！':'宠物先到啦！'):won?'追回了'+item+'！':'还差 '+Math.ceil(rival-player)+' 米就追上了！'
        child.rest()
        petMotion.rest()
        prize.style.cssText=''
        if(won) Characters.react(runner,'cheer')
        get('.chaseBar').classList.remove('sprint')
        if(won&&!race){
          get('.chasePet em').remove()
          const thanks=document.createElement('div')
          thanks.className='chaseThanks'+(motion?' animated':'')
          thanks.innerHTML=`${person?Characters.draw(person):'🎒'}<span>${item.split(' ')[0]}</span><b></b>`
          thanks.querySelector('b').textContent=(person?.name||'值日生')+'：谢谢你帮我找回来！'
          Characters.react(thanks,'thanks')
          get('.chaseView').append(thanks)
        }
        get('.chasePause').hidden=true
        get('.chaseDesk').innerHTML=`<div><strong>${message}</strong><small></small></div>
          <div>打对 ${correct} 次 · 准确率 ${Math.round(100*correct/(correct+errors))}%<small>${reward}</small></div>
          <button class="chaseAgain">再来一局</button>`
        get('.chaseDesk small').textContent='用时 '+Math.ceil(elapsed)+' 秒 · '+Math.round(correct*60/Math.max(1,elapsed))+' 字母/分'
        get('.chaseAgain').onclick=()=>run(race,person,item,practice)
        get('.chaseAgain').focus()
        audio.cue(won?'discover':'landing')
      }
      // Each correct key earns distance. Ease into that distance so releasing
      // the keyboard gives a short coast but never moves past the earned point.
      function advance(dt){
        elapsed+=dt
        const gap=rival-player
        if(!race&&!rested&&gap>total*.31&&rival<total*.85){
          rested=true
          wait=4
        }
        if(!wait&&rival>=surprise&&rival<total*.93){
          surpriseTime=1.6
          surprise=rival+total*(.22+Math.random()*.16)
        }
        const speed=wait?0:surpriseTime?style.speed:1
        rival=Math.min(total,rival+dt*total*(race?1:.82)/duration*pace/55*speed)
        wait=Math.max(0,wait-dt)
        surpriseTime=Math.max(0,surpriseTime-dt)
        const desired=Math.min(total/6,(target-player)*2.8)
        velocity+=(desired-velocity)*(1-Math.exp(-dt*8))
        player=Math.min(target,player+velocity*dt)
        if(target-player<.01){player=target;velocity=0}
      }
      function tick(now){
        if(paused) return
        let remaining=Math.max(0,(now-last)/1000)
        const dt=remaining
        last=now
        // Split long frames to settle the first crossing, even on slow devices.
        while(remaining>0){
          const step=Math.min(.04,remaining)
          advance(step)
          remaining-=step
          if(player>=(race?total:rival)||rival>=total) break
        }
        const sprint=total-Math.max(rival,player)<=Math.min(50,total*.15)
        get('.chaseBar').classList.toggle('sprint',sprint)
        const speech=wait?'我等等你！':surpriseTime?style.icon+' '+style.say:sprint?'最后冲刺！':''
        if(get('.chaseSpeech').textContent!==speech) get('.chaseSpeech').textContent=speech
        render(dt)
        if(race?player>=total:player>=rival) return finish(true)
        if(rival>=total) return finish(false)
        frame=requestAnimationFrame(tick)
      }
      autoPause=()=>{if(started&&!paused) pause()}
      function pause(){
        paused=!paused
        Learning.pause()
        cancelAnimationFrame(frame)
        get('.chasePause').textContent=paused?'继续':'暂停'
        panel.classList.toggle('paused',paused)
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
          Learning.pause()
          get('.chasePause').focus()
          get('.chaseChoices').hidden=true
          last=performance.now()
          frame=requestAnimationFrame(tick)
        }
        Learning.press({module:'campus',course:'chase/'+practice,campus:true,
          actual:e.key.toUpperCase(),target:entry.keys[pos],item:entry,pos,attempt})
        if(e.key.toLowerCase()!==word[pos]){
          velocity*=.55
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
          nextWord()
        }
        prompt()
      }
      choose(practice)
      render()
    }
    return {start,destroy(){
      window.removeEventListener('blur',blur)
      document.removeEventListener('visibilitychange',hidden)
      clearInterval(interval)
      clearTimeout(timer)
      dismiss()
      if(panel) close()
    }}
  }
  return {mount}
})()
