'use strict'
const CampusPet=(()=>{
  // The same head, markings and accessories as the pet in the cottage.
  function body(n) {
    const tail=['M39 95 Q4 92 7 62 Q8 48 17 55','M39 95 Q11 91 9 66','M34 96 Q13 82 22 100'][n]
    const leg=(x,far)=>`<path class="stride${far?' far':''}" d="M${x} 97 v24 q0 9 7 9 h6 q9 0 3-9 l-2-23"/>`
    return `<g class="palTail" fill="none"><path d="${tail}" stroke-width="17"/>
      <path d="${tail}" stroke="${['#ffbc6f','#d8945a','#fffbee'][n]}" stroke-width="11"/></g>
      <g class="palWalk">${leg(34,true)}${leg(79,false)}
        <rect x="21" y="74" width="78" height="39" rx="19"/>
        ${leg(25,false)}${leg(72,true)}</g>`
  }
  const tricks={
    JUMP:'跳一跳', HELLO:'打招呼', RUN:'快跑', SLEEP:'睡觉',
    DANCE:'跳舞', SPIN:'转圈', LOVE:'送爱心', PLAY:'玩玩具'
  }
  const campusWords={BALL:'球',FISH:'鱼',FOOD:'食物',BOOK:'书',FLOWER:'花',GATE:'大门',BELL:'铃铛'}
  const words={...tricks,...campusWords}
  const keys=Object.keys(words)
  const sounds={
    JUMP:'landing',RUN:'paws',SLEEP:'nap',DANCE:'dance',SPIN:'toss',PLAY:'toss',
    FISH:'water',BALL:'catch',FOOD:'nibble',BOOK:'turn',FLOWER:'leaves',BELL:'go',
    WATER:'water',BUTTERFLY:'leaves',DIG:'paws'
  }
  const clamp=(n,a,b)=>Math.max(a,Math.min(n,b))
  const pick=list=>list[Math.floor(Math.random()*list.length)]
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const still=()=>reduced.matches||document.body.classList.contains('still')

  // Each child gets one discovery greeting per destination in this session.
  const discovered=new Set()
  const outings={
    garden:['哇！发现新大陆啦！点我一起玩吧！','闻闻，小花好香呀！','我来帮你找花苞！'],
    district:['哇！这里藏着一座小镇！','猜猜谁住在这里？','一起去串门吧！']
  }
  function mount(map,log,save,visit,people,settleChase) {
    const {name,food,foodIcon,icon,toy,greeting,art,patSound}=Outings.companionInfo(log,true)
    const found=new Set(keys.filter(k=>Array.isArray(log.petWords)&&log.petWords.includes(k)))
    map.insertAdjacentHTML('beforeend',`
      <div class="mapPal">
        <button class="patPal" aria-label="摸摸${name}" aria-expanded="false">
          ${art}<span role="status"></span>
        </button>
        <i aria-hidden="true"></i>
      </div>
      <span class="mapToy" hidden aria-hidden="true">${icon}</span>
      <div class="palProp" hidden aria-hidden="true"></div>
      <div class="palActions" hidden>
        <button class="throwToy">${icon} 扔${toy}</button>
        <button class="palBook">口令本</button>
        <button class="startChase">🐾 追宠物</button>
        <button class="visitPets">照顾萌宠 ›</button>
      </div>
      <div class="palWords" hidden>
        <button aria-label="收起口令本">×</button>
        <strong></strong>
        <section aria-label="口令分类">
          <button data-page-words="campus">逛校园</button>
          <button data-page-words="tricks">做动作</button>
        </section>
        <div></div>
        <small>点一格看提示，敲英文收集爪印！</small>
        <section aria-label="校园追逐">
          <button data-chase="CHASE">CHASE 追</button>
          <button data-chase="HELP">HELP 帮</button>
          <button data-chase="RACE">RACE 赛</button>
        </section>
      </div>`)
    const get=s=>map.querySelector(s)
    const pal=get('.mapPal'), pat=get('.patPal'), speech=get('.patPal span')
    const menu=get('.palActions'), book=get('.palWords'), ball=get('.mapToy')
    const effect=get('.mapPal i')
    const prop=get('.palProp')
    let w,h,size,x,y,obstacles,grip,frame,timer,goal,typed='',turn=0,rubbing=0
    const vista=map.closest('.campusVista')
    const sides={garden:vista.querySelector('.gardenSide'),district:vista.querySelector('.district')}
    const garden=sides.garden
    const gardenMenu=document.createElement('div')
    gardenMenu.className='gardenPalActions'
    gardenMenu.hidden=true
    gardenMenu.innerHTML=`<button data-play="flower">去看花</button><button data-play="chase">追蝴蝶</button>
      <button data-play="help">种花提示</button><button id="petMission" data-play="mission">宠物小任务</button>`
    garden.append(gardenMenu)
    let area='school',schoolPoint,progress=1
    const stops={garden:[.82,.82],district:[.05,.78]}
    const near=()=>pat.matches(':hover')||!menu.hidden||!book.hidden||!gardenMenu.hidden
    const point=(u,v)=>({x:w*u,y:h*v})
    function measure() {
      if(area!=='school') {
        w=sides[area].clientWidth
        h=map.clientHeight
        size=pat.offsetHeight
        obstacles=[]
        place(safe(point(...stops[area])))
        return
      }
      const u=w?x/w:.335,v=h?y/h:.63
      w=map.clientWidth
      h=map.clientHeight
      size=pat.offsetHeight
      const rect=map.getBoundingClientRect()
      obstacles=[...map.querySelectorAll('.landmark span')].map(el=>{
        const r=el.getBoundingClientRect()
        return {l:r.left-rect.left-size*.45,r:r.right-rect.left+size*.45,
          t:r.top-rect.top-4,b:r.bottom-rect.top+size}
      })
      place(safe(point(u,v)))
    }
    // Keep the pet's feet on the map and leave the location labels clickable.
    function safe(p) {
      const inset=area==='garden'?w*.12+size*.5:size*.55
      const a=clamp(p.x,inset,w-inset)
      let b=clamp(p.y,size+6,h-6)
      for(const o of obstacles) {
        if(a>o.l&&a<o.r&&b>o.t&&b<o.b)
          b=o.b>h-6||b-o.t<o.b-b?o.t:o.b
      }
      return {x:a,y:b}
    }
    function place(p) {
      x=p.x
      y=p.y
      pal.style.left=x+'px'
      pal.style.top=y+'px'
    }
    function positionPanel(panel) {
      const left=x<w/2?x+size*.48:x-size*.48-panel.offsetWidth
      panel.style.left=clamp(left,6,w-panel.offsetWidth-6)+'px'
      panel.style.top=clamp(y-size*.20-panel.offsetHeight/2,6,h-panel.offsetHeight-6)+'px'
    }
    let promptWord=''
    function say(text,word='') {
      promptWord=word
      speech.hidden=!text
      speech.textContent=text
      if(!text) return
      const half=speech.offsetWidth/2+5
      const height=pat.querySelector('svg').getBoundingClientRect().height
      let lift=['jump','spin'].includes(pal.dataset.pose)?height*.48:0
      let center=clamp(x,half,w-half)
      for(const o of obstacles) {
        const top=y-height-lift-speech.offsetHeight
        const l=o.l+size*.45,r=o.r-size*.45
        if(top>o.b-size+9||top+speech.offsetHeight<o.t||center+half<l||center-half>r) continue
        const side=x>r?r+half:l-half
        if(side>=half&&side<=w-half&&Math.abs(side-x)<half-14) {
          center=side
          continue
        }
        lift+=top+speech.offsetHeight-o.t+4
      }
      speech.style.left=(pat.offsetWidth/2+center-x)+'px'
      speech.style.setProperty('--tip',(x-center)+'px')
      speech.style.setProperty('--lift',lift+'px')
      speech.classList.toggle('below',y-height-lift<speech.offsetHeight+10)
    }
    function close() {
      menu.hidden=book.hidden=gardenMenu.hidden=true
      pat.setAttribute('aria-expanded','false')
    }
    function pose(action) {
      pal.dataset.pose=action
      effect.textContent=({love:'♥',sleep:'Z ᶻ',dance:'♫',hello:'✦',happy:'♥',jump:'★',held:'!',spin:'✧'})[action]||''
    }
    function stop() {
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      goal=null
      ball.hidden=true
      prop.hidden=true
    }
    function later(fn,ms) {
      clearTimeout(timer)
      timer=setTimeout(()=>{if(map.isConnected) fn()},ms)
    }
    function rest() {
      pose('idle')
      say('')
      later(wander,area==='garden'?1300+Math.random()*2300:2800+Math.random()*3200)
    }
    function respond(action,text,ms=2300,word='') {
      stop()
      pose('idle')
      void pat.offsetWidth
      pose(action)
      say(text,word)
      later(rest,ms)
    }
    function move(target,fast,done,roam=false) {
      goal=safe(target)
      // Cross the central lawn below the school, even from the pond or track.
      const school=obstacles[0]
      const route=[]
      if(roam) {
        for(const edge of [school.l-size*.85,school.r+size*.85]) {
          if(edge>Math.min(x,goal.x)&&edge<Math.max(x,goal.x)) {
            const lineY=y+(goal.y-y)*(edge-x)/(goal.x-x)
            if(lineY<school.b) route.push({x:edge,y:school.b})
          }
        }
        if(x>goal.x) route.reverse()
        // Enter the pitch from the left bend, clear of the playground label.
        const pitch=places[1]
        const onPitch=p=>Math.abs(p.x-w*pitch.at[0])<1&&Math.abs(p.y-h*pitch.at[1])<1
        if(onPitch(goal)) route.push(point(.72,.49))
        if(onPitch({x,y})) route.unshift(point(.72,.49))
      }
      pose(fast?'run':'walk')
      let prev=performance.now()
      function step(now) {
        if(!map.isConnected) return
        const next=route[0]||goal
        const dx=next.x-x,dy=next.y-y,d=Math.hypot(dx,dy)
        const advance=Math.min(50,now-prev)*size*(fast ? .006 : .00165)
        prev=now
        const turnDistance=grip&&!grip.held?size*.1:1
        if(Math.abs(dx)>turnDistance) pal.classList.toggle('left',dx<0)
        if(still()||(!route.length&&d<=advance)) {
          place(goal)
          goal=null
          return done()
        }
        if(d<=advance) place(route.shift())
        else place({x:x+dx*advance/d,y:y+dy*advance/d})
        frame=requestAnimationFrame(step)
      }
      step(prev)
    }
    // Coordinates are fractions of campus-garden.png. The drop area follows
    // the illustration, while the pet stands on the bank, path or grass.
    const places=[
      {word:'FISH',invite:'去池塘看鱼',pose:'fish',at:[.108,.516],zone:[.067,.40,.218,.52],item:`
        <svg viewBox="0 0 60 42"><path d="M37 20 Q55 1 57 7 L54 20 L58 34 Q49 36 37 23" fill="#ffaf32"/>
        <ellipse cx="23" cy="21" rx="20" ry="13" fill="#ff8039"/><path d="M23 9 Q31 22 21 33" stroke="#fff6d6" stroke-width="7" fill="none"/>
        <circle cx="13" cy="18" r="3" fill="#502d20" stroke="none"/></svg>`,
        lines:[['嘘，小鱼游过来啦！','咕噜，咕噜，吐泡泡啦！'],['荷叶下面藏着谁？','一条金色的小鱼！']]},
      {word:'BALL',invite:'去操场踢球',pose:'kick',at:[.777,.439],zone:[.675,.319,.963,.584],item:`
        <svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="22" fill="#fffdf4"/>
        <path fill="#354255" d="M24 14 34 21 30 32H18L14 21Z M18 4H30L24 9Z M3 17L9 19 3 26Z M45 17L39 19 45 26Z M9 40L14 35 18 45Z M39 40L34 35 30 45Z"/>
        <path stroke-width="1.5" fill="none" d="M24 7V14 M7 18L14 21 M41 18L34 21 M14 36L18 32 M34 36L30 32"/></svg>`,
        lines:[['看我瞄准球门！','进球啦！给我击个掌！'],['三、二、一，起脚！','好球！再来一脚？']]},
      {word:'FOOD',invite:'去食堂找吃的',pose:'eat',at:[.885,.818],zone:[.735,.59,.948,.89],item:foodIcon,
        lines:[['闻闻，什么这么香？','找到'+food+'啦！啊呜～'],['肚子咕咕叫了……','谢谢食堂阿姨！']]},
      {word:'BOOK',invite:'去图书馆读书',pose:'read',at:[.137,.348],zone:[.125,.17,.28,.40],item:'📖',
        lines:[['翻开第一页……','小熊找到回家的路啦！'],['今天读什么呢？','这本书里有一座城堡！']]},
      {word:'FLOWER',invite:'去小屋赏花',pose:'garden',at:[.38,.886],zone:[.365,.59,.592,.934],item:'🦋',
        lines:[['花丛里有动静！','蝴蝶停在鼻尖上啦！'],['小蝴蝶，等等我！','一起去闻闻花香吧！']]},
      {word:'GATE',invite:'去校门口迎接同学',pose:'wave',at:[.158,.788],zone:[.068,.61,.259,.975],item:'👋',
        lines:[['校门开啦！','早呀，今天也一起玩！'],['听见脚步声啦！','放学一起回家吧！']]},
      {word:'BELL',invite:'去教学楼听铃声',pose:'bell',at:[.604,.482],zone:[.312,.12,.637,.503],item:'🔔',
        lines:[['叮铃铃，上课啦！','竖起耳朵听讲！'],['下课铃响啦！','去操场跑一圈吧！']]}
    ]
    const previous=new Map()
    const destinations=new Map(places.map(place=>[place.word,place]))
    function clue(word) {
      return word[0]+' ·'.repeat(word.length-1)
    }
    function invite(word,here=false) {
      const place=destinations.get(word)
      if(!place) return '想看我'+words[word]+'？敲 '+word
      if(found.has(word)) return '还记得“'+words[word]+'”吗？'+clue(word)
      if(here) return '“'+words[word]+'”是 '+word+'，敲敲看！'
      return '敲 '+word+'，'+place.invite+'！'
    }
    let visits=0
    function explore(place,reward,fromDrop=false) {
      if(fromDrop || reward!==undefined) audio.cue(sounds[place.word] || patSound)
      stop()
      const lines=pick(place.lines.filter(line=>line!==previous.get(place)))
      previous.set(place,lines)
      pose(place.pose)
      const commanded=reward!==undefined
      const hint=!commanded&&visits++%2===0
      say(commanded?place.word+' · '+words[place.word]+reward:lines[0])
      prop.className='palProp '+place.pose
      prop.innerHTML=place.item
      prop.style.left=x+'px'
      prop.style.top=y+'px'
      prop.hidden=false
      later(()=>{
        if(place.pose==='kick') pose('jump')
        if(place.pose==='eat') pose('happy')
        if(hint) say(invite(place.word,true),place.word)
        else say(lines[1])
        later(()=>{prop.hidden=true;rest()},hint?3700:2450)
      },2100)
    }
    const lawn=()=>garden.querySelector('.gardenHost[data-view="0"]:not(.arranging,.panorama) .beds')
    const plants=()=>Array.from(lawn()?.querySelectorAll('[data-tend]')||[])
    function center(el) {
      const r=el.getBoundingClientRect(), base=garden.getBoundingClientRect()
      return {x:r.left+r.width/2-base.left,y:r.top+r.height/2-base.top}
    }
    // Each insect picks its own destination, flight arc and resting time.
    const insects=Array.from(garden.querySelectorAll('.pollinators i'))
    const flights=new Map()
    function fly(bug) {
      if(area!=='garden'||!map.isConnected) return
      const flight=flights.get(bug)
      if(!lawn()||still()||document.hidden) {
        flight.timer=setTimeout(()=>fly(bug),1500)
        return
      }
      const bee=bug===insects[1], start=center(bug)
      flight.animation?.cancel()
      const flowers=plants().filter(el=>el.matches('.ripe')&&el!==flight.last)
      const flower=flowers.length&&Math.random()<(bee ? .88 : .64)?pick(flowers):null
      flight.last=flower
      const dest=flower?center(flower):point(.08+Math.random()*.84,.32+Math.random()*.56)
      if(flower) dest.y-=bug.offsetHeight*.62
      const arc=(Math.random()-.5)*h*.34
      const steps=bee?12:20
      const frames=Array.from({length:steps+1},(_,i)=>{
        const t=i/steps, curve=Math.sin(t*Math.PI)
        const u=start.x+(dest.x-start.x)*t
        const v=start.y+(dest.y-start.y)*t+curve*(arc+Math.sin(t*Math.PI*4)*h*(bee ? .02 : .055))
        return {left:u+'px',top:clamp(v,h*.22,h*.95)+'px',
          transform:'rotate('+(i%2?10:-10)+'deg) scaleX('+(i%2&&!bee ? .68 : 1)+')'}
      })
      const duration=(bee?1300:2200)+Math.hypot(start.x-dest.x,start.y-dest.y)*3
      flight.animation=bug.animate(frames,{duration,easing:'ease-in-out'})
      flight.animation.onfinish=()=>{
        bug.style.left=dest.x+'px'
        bug.style.top=dest.y+'px'
        flight.timer=setTimeout(()=>fly(bug),(flower?1000:350)+Math.random()*1700)
      }
    }
    function endFlights() {
      for(const [bug,flight] of flights) {
        clearTimeout(flight.timer)
        if(flight.animation) {
          flight.animation.onfinish=null
          flight.animation.cancel()
        }
        bug.style.left=bug.style.top=''
      }
      flights.clear()
    }
    function gardenTrip(mode,chosen) {
      stop()
      close()
      typed=''
      say('')
      const flowers=plants()
      const chase=mode==='chase'
      const bloom=flowers.filter(el=>el.matches('.ripe'))
      const flower=chosen||(mode==='flower'?pick(bloom.length?bloom:flowers):null)
      const target=chase?center(insects[0]):flower?center(flower):point(.24+Math.random()*.52,.39+Math.random()*.44)
      if(chase&&!still()) {
        const flight=flights.get(insects[0])
        clearTimeout(flight.timer)
        flight.animation?.pause()
        flight.timer=setTimeout(()=>fly(insects[0]),2200)
      }
      const spots=flowers.map(center)
      // Stand beside a plant, keeping its tap target accessible.
      let best,score=Infinity
      for(let i=0;i<36;i++) {
        const a=i*2.4, r=size*(i<2 ? .85 : .75+Math.random()*1.65)
        const p=safe({x:target.x+Math.cos(a)*r,y:clamp(target.y+size*.48+Math.sin(a)*r,size+h*.17,h-8)})
        const covers=spots.some(q=>Math.abs(p.x-q.x)<size*.74&&Math.abs(p.y-size*.5-q.y)<size*.78)
        const cost=(covers?w:0)+Math.hypot(p.x-target.x,p.y-size*.5-target.y)
        if(cost<score) {best=p;score=cost}
      }
      move(best,chase||Math.abs(best.x-x)>w*.32,()=>{
        if(!lawn()) return rest()
        if(chase) {
          const flight=flights.get(insects[0])
          clearTimeout(flight.timer)
          fly(insects[0])
          return respond('jump',pick(['好痒！蝴蝶差点落在我鼻子上！','小蝴蝶，下次带我一起飞吧！']))
        }
        if(flower?.isConnected) {
          const title=flower.dataset.flower
          const line=flower.matches('.ripe')?title+'开啦！凑近闻闻，真香！':
            flower.dataset.stage==='3'?title+'有花苞了，快开啦！':title+'还在长呢，给它浇点水吧！'
          return respond('happy',line)
        }
        if(mode==='flower') return respond('hello','点一块草地种花吧，我来陪它长大！')
        if(Math.random()<.55) return rest()
        respond('hello',pick(['这边的草软绵绵的！','听，蜜蜂在嗡嗡唱歌！','点我一起玩追蝴蝶吧！']))
      })
    }
    gardenMenu.onclick=e=>{
      const action=e.target.dataset.play
      if(!action) return
      close()
      if(action==='mission') {rest();return GardenStudy.mission()}
      if(action==='help') return respond('hello','点草地播种，点花浇水或收获，拖动能移栽！',5300)
      gardenTrip(action)
    }
    garden.addEventListener('pointerdown',e=>{
      if(!gardenMenu.hidden&&!gardenMenu.contains(e.target)&&!pal.contains(e.target)) {close();rest()}
    })
    // Visit each site once before repeating, starting with pond, pitch and canteen.
    let tour=places.slice()
    function wander() {
      if(still()||grip||near()||document.hidden||document.querySelector('dialog[open]')) return later(wander,2200)
      if(area==='garden') {
        if(!lawn()||garden.querySelector('.seedTray,.beds.dragging,.gardenMenu:not([hidden])')) return later(wander,1500)
        return gardenTrip(pick(['walk','walk','flower','chase']))
      }
      if(area==='district') return move(safe(point(.05,y>h*.55 ? .38 : .78)),false,rest)
      if(++turn%4===0) {
        const hints=keys.filter(k=>!found.has(k))
        const word=pick([pick(hints.length?hints:keys),pick(places).word,''])
        return respond('hello',word?invite(word):'按住空地，逗我玩！',3200,word)
      }
      if(!tour.length) tour=places.slice()
      const options=turn<=3?tour.filter(p=>places.indexOf(p)<3):tour
      const away=options.filter(p=>Math.abs(p.at[0]*w-x)>size)
      const place=turn===1?places[0]:pick(away.length?away:options)
      tour.splice(tour.indexOf(place),1)
      const dest=point(...place.at)
      move(dest,Math.abs(dest.x-x)>w*.36,()=>explore(place),true)
    }
    function chase(p,message='接住啦！♥',roam=false) {
      const target=safe(p)
      ball.hidden=false
      ball.style.left=target.x+'px'
      ball.style.top=target.y+'px'
      if(goal) { goal=target; return }
      // Keep the running pose between nearby samples of a slow drag.
      if(grip) clearTimeout(timer)
      say('')
      move(target,true,()=>{
        if(grip) return later(()=>pose('happy'),140)
        audio.cue('catch')
        respond('jump',message)
      },roam)
    }
    function play(word='',fresh=false) {
      stop()
      close()
      typed=''
      const target=point(x<w/2?.66:.335,.63)
      const reward=fresh?' 🐾 '+found.size+'/'+keys.length:''
      const place=destinations.get(word)
      if(fresh) audio.cue('discover')
      if(!place) audio.cue(word ? sounds[word] || patSound : 'toss')
      if(place) {
        say('')
        const dest=point(...place.at)
        if(Math.hypot(dest.x-x,dest.y-y)<2) return explore(place,reward)
        move(dest,true,()=>explore(place,reward),true)
      } else if(word==='RUN') {
        say('')
        move(target,true,()=>respond('happy','RUN · 跑到啦！'+reward),true)
      } else if(!word||word==='PLAY') {
        const from={x,y}
        chase(target,word?'PLAY · 接住啦！'+reward:'接住啦！♥',true)
        if(!still()) ball.animate([
          {transform:`translate(${from.x-target.x}px,${from.y-target.y}px)`},
          {transform:`translate(${(from.x-target.x)*.5}px,${(from.y-target.y)*.5-h*.17}px) rotate(180deg)`},
          {transform:'rotate(360deg)'}
        ],{duration:Math.min(500,Math.hypot(x-target.x,y-target.y)/size*120)})
      } else respond(word.toLowerCase(),word+' · '+words[word]+reward,word==='SLEEP'?5200:2800)
    }
    const pages={campus:campusWords,tricks}
    function showPage(page) {
      for(const tab of book.querySelectorAll('[data-page-words]')) {
        const id=tab.dataset.pageWords
        const list=Object.keys(pages[id])
        tab.setAttribute('aria-pressed',String(id===page))
        tab.textContent=(id==='campus'?'逛校园':'做动作')+' '+list.filter(k=>found.has(k)).length+'/'+list.length
      }
      get('.palWords div').innerHTML=Object.keys(pages[page]).map(k=>`<button data-word="${k}" class="${found.has(k)?'known':''}">
        ${found.has(k)?'🐾 '+k:clue(k)}<small>${words[k]}</small></button>`).join('')
      positionPanel(book)
    }
    for(const tab of book.querySelectorAll('[data-page-words]')) tab.onclick=()=>showPage(tab.dataset.pageWords)
    function openBook(e) {
      audio.cue('turn')
      stop()
      pose('idle')
      say('')
      menu.hidden=true
      book.hidden=false
      get('.palWords strong').textContent='秘密口令  '+found.size+' / '+keys.length
      showPage('campus')
      if(!e.detail) get('.palWords button').focus({preventScroll:true})
    }
    get('.palBook').onclick=openBook
    get('.palWords button').onclick=e=>{close(); if(!e.detail) pat.focus(); rest()}
    get('.palWords div').onclick=e=>{
      const word=e.target.closest('button')?.dataset.word
      if(!word) return
      close()
      if(!e.detail) pat.focus()
      respond('hello','敲 '+word+' · '+(destinations.get(word)?.invite||words[word]),8000,word)
    }
    get('.visitPets').onclick=visit
    get('.throwToy').onclick=e=>{if(!e.detail) pat.focus(); play()}
    function gardenKey(e) {
      const host=lawn()
      if(!host) {typed='';return}
      if(e.key==='Escape') {typed='';stop();close();return rest()}
      if(!/^[a-z]$/i.test(e.key)&&!(typed&&e.key==='Backspace')) return
      e.preventDefault()
      stop()
      close()
      typed=e.key==='Backspace'?typed.slice(0,-1):typed+e.key.toUpperCase()
      if(!typed) return rest()
      const word=Object.keys(GardenStudy.commands).find(w=>w.startsWith(typed))
      if(!word) {
        typed=''
        return respond('hello','试试 FLOWER，一起闻花香！')
      }
      if(e.key!=='Backspace') audio.hit(typed.length-1)
      if(word!==typed) {
        stop()
        pose('idle')
        say(typed+' ·'.repeat(word.length-typed))
        return later(()=>{typed='';rest()},7000)
      }
      typed=''
      audio.cue(sounds[word])
      const [action,text]=GardenStudy.commands[word]
      if(word==='BUTTERFLY'||word==='FLOWER') return gardenTrip(word==='FLOWER'?'flower':'chase')
      respond(action,text,3000)
      if(word==='WATER' && !still()) {
        for(const el of host.querySelectorAll('[data-tend] .shoot')) {
          el.animate([{transform:'rotate(-7deg)'},{transform:'rotate(7deg)'},{transform:'rotate(0)'}],{duration:500,iterations:2})
        }
      }
    }
    const commands={CHASE:'追宠物',HELP:'帮助同学',RACE:'和宠物赛跑'}
    const prompts={...words,...commands}
    const pursuit=CampusChase.mount(map,people,log,{
      ready:()=>area==='school'&&!grip&&!typed&&book.hidden&&menu.hidden,
      suspend(){stop();close();typed='';pose('idle');say('')},
      settle:settleChase,
      resume:rest
    })
    for(const button of book.querySelectorAll('[data-chase]')){
      button.onclick=()=>pursuit.start(button.dataset.chase)
    }
    get('.startChase').onclick=()=>pursuit.start('HELP')
    function key(e) {
      if(area==='travel'||grip||e.isComposing||e.keyCode===229||document.querySelector('dialog[open]')||
        e.target.closest('input,textarea,select,[contenteditable]')) return
      if(area==='garden') return gardenKey(e)
      if(area!=='school') return
      if(e.key==='Escape') {
        if(!book.hidden||!menu.hidden) pat.focus()
        typed=''
        stop()
        close()
        return rest()
      }
      if(!/^[a-z]$/i.test(e.key)&&!(e.key==='Backspace'&&typed)) return
      e.preventDefault()
      stop()
      close()
      pose('idle')
      if(e.key==='Backspace') typed=typed.slice(0,-1)
      else typed+=e.key.toUpperCase()
      if(!typed) return rest()
      const matches=Object.keys(prompts).filter(k=>k.startsWith(typed))
      const guided=matches.includes(promptWord)
      const match=guided?promptWord:matches[0]
      if(!match) {
        const prefix=typed.slice(0,-1)
        const hint=promptWord&&promptWord.startsWith(prefix)?promptWord:Object.keys(prompts).find(k=>k.startsWith(prefix))||'JUMP'
        typed=''
        return respond('hello','再试试 '+hint+' · '+prompts[hint],5000,hint)
      }
      if(e.key!=='Backspace') audio.hit(typed.length-1)
      if(Object.hasOwn(commands,typed)) return pursuit.start(typed)
      if(typed===match) {
        const fresh=!found.has(match)
        if(fresh) {
          found.add(match)
          log.petWords=[...found]
          save()
        }
        return play(match,fresh)
      }
      const text=!guided&&matches.length>1?typed+' · '+matches.map(k=>prompts[k]).join(' / '):
        typed+' _'.repeat(match.length-typed.length)+' · '+prompts[match]
      say(text,guided?match:'')
      later(()=>{typed='';respond('hello','试试 '+match+'！',4000,match)},9000)
    }
    function pointer(e) {
      const rect=map.getBoundingClientRect()
      return {x:e.clientX-rect.left-map.clientLeft,y:e.clientY-rect.top-map.clientTop}
    }
    function pet() {
      audio.cue(patSound)
      const open=menu.hidden&&book.hidden
      close()
      respond('happy',greeting+' '+pick(['好舒服呀！','再摸摸我吧！','喜欢你 ♥']))
      if(open) {
        menu.hidden=false
        pat.setAttribute('aria-expanded','true')
        positionPanel(menu)
      }
    }
    // Dropping the pet by a flower starts a visit without tending or harvesting it.
    pat.onpointerdown=e=>{
      if(area!=='garden'||!e.isPrimary||e.button!==0||!lawn()) return
      stop()
      typed=''
      grip={id:e.pointerId,x,y,px:e.clientX,py:e.clientY}
      pat.setPointerCapture(e.pointerId)
    }
    pat.onpointermove=e=>{
      if(area!=='garden'||grip?.id!==e.pointerId) return
      const dx=e.clientX-grip.px,dy=e.clientY-grip.py
      if(!grip.moved&&Math.hypot(dx,dy)<6) return
      if(!grip.moved) {
        grip.moved=true
        close()
        say('')
        pose('held')
      }
      place(safe({x:grip.x+dx,y:clamp(grip.y+dy,size+h*.16,h-6)}))
    }
    pat.onpointerup=e=>{
      if(area!=='garden'||grip?.id!==e.pointerId) return
      const moved=grip.moved
      grip=null
      if(!moved) return
      const click=pat.onclick
      pat.onclick=null
      setTimeout(()=>pat.onclick=click,0)
      const r=garden.getBoundingClientRect()
      const distance=el=>{
        const p=center(el)
        return Math.hypot(e.clientX-r.left-p.x,e.clientY-r.top-p.y)
      }
      const nearest=plants().sort((a,b)=>distance(a)-distance(b))[0]
      if(nearest&&distance(nearest)<size*.8) return gardenTrip('flower',nearest)
      if(distance(insects[0])<size*.7) return gardenTrip('chase')
      respond('jump',pick(['我喜欢这片草地！','来找找哪朵花最香？','把我拖到花旁边试试看！']))
    }
    pat.onpointercancel=pat.onlostpointercapture=e=>{
      if(area!=='garden'||grip?.id!==e.pointerId) return
      grip=null
      rest()
    }
    pat.onclick=e=>{
      if(area==='garden') {
        const open=gardenMenu.hidden
        typed=''
        close()
        audio.cue(patSound)
        if(!open) return rest()
        const ready=plants().filter(el=>el.matches('.ripe')).length
        respond('happy',ready?'有 '+ready+' 株花开啦！一起去看看？':pick(['今天想玩什么呀？','要不要一起追蝴蝶？','摸摸头，好舒服呀！']))
        gardenMenu.hidden=false
        positionPanel(gardenMenu)
        pat.setAttribute('aria-expanded','true')
        if(!e.detail) gardenMenu.querySelector('button').focus({preventScroll:true})
        return
      }
      if(area!=='school') {
        audio.cue(patSound)
        return respond('happy',pick(outings[area].slice(1)))
      }
      if(!e.detail&&!grip) {typed='';pet()}
    }
    map.onpointerdown=e=>{
      if(area!=='school'||grip||e.button!==0||!e.isPrimary) return
      const held=pat.contains(e.target)
      if(!held&&e.target!==map) return
      e.preventDefault()
      // Pointer play must not leave a keyboard focus ring on the next word.
      pat.blur()
      typed=''
      stop()
      const p=pointer(e)
      grip={id:e.pointerId,held,px:p.x,py:p.y,x,y}
      map.setPointerCapture(e.pointerId)
      if(held) {
        pose('held')
        say('')
      } else {
        close()
        audio.cue('toss')
        chase(p)
      }
    }
    map.onpointermove=e=>{
      const p=pointer(e)
      if(!grip) {
        if(pat.contains(e.target)&&!typed&&menu.hidden&&book.hidden) {
          if(pal.dataset.pose==='walk') {stop();rest()}
          rubbing+=Math.min(12,Math.abs(e.movementX)+Math.abs(e.movementY))
          if(rubbing>size*1.4) {
            rubbing=0
            audio.cue('rub')
            respond('love',greeting+' 好舒服呀 ♥')
          }
        } else rubbing=0
        if(Math.hypot(p.x-x,p.y-y+size/2)<size*3) {
          pal.style.setProperty('--look',clamp((p.x-x)/size*6,-5,5)+'px')
          pal.style.setProperty('--tilt',clamp((p.x-x)/size*7,-10,10)+'deg')
        }
        return
      }
      if(e.pointerId!==grip.id) return
      const dx=p.x-grip.px,dy=p.y-grip.py
      if(!grip.held) {
        // Measure from the last accepted pointer position, before safe() can
        // snap a tiny movement to the opposite side of a landmark label.
        const threshold=goal?3:clamp(size*.15,8,10)
        if(Math.hypot(dx,dy)<threshold) return
        grip.px=p.x
        grip.py=p.y
        return chase(p)
      }
      if(!grip.moved&&Math.hypot(dx,dy)<5) return
      grip.moved=true
      close()
      place({x:clamp(grip.x+dx,size*.45,w-size*.45),y:clamp(grip.y+dy,size,h)})
    }
    map.onpointerup=e=>{
      if(e.pointerId!==grip?.id) return
      const {held,moved}=grip
      grip=null
      if(held&&!moved) return pet()
      if(held) {
        const p=pointer(e)
        const site=places.find(({zone:[l,t,r,b]})=>p.x>=l*w&&p.x<=r*w&&p.y>=t*h&&p.y<=b*h)
        if(site) {
          const dest=point(...site.at)
          // Land at the drop point, then take the last few steps to the activity.
          return move(dest,true,()=>explore(site,undefined,true))
        }
        place(safe({x,y}))
        audio.cue('landing')
        respond('jump',pick(['落地啦！','这里风景真好！','再飞一次！']))
      } else if(!goal) {
        audio.cue('catch')
        respond('jump','接住啦！♥')
      }
    }
    map.onlostpointercapture=map.onpointercancel=e=>{
      if(e.pointerId!==grip?.id) return
      grip=null
      stop()
      place(safe({x,y}))
      rest()
    }
    function follow(fraction) {
      const next=fraction===1?'school':fraction===0?'garden':fraction===2?'district':'travel'
      if(next===area&&area!=='travel') return
      if(area!=='travel') {
        if(area==='garden') endFlights()
        stop()
        close()
        typed=''
        grip=null
        say('')
        if(area==='school') schoolPoint=[x/w,y/h]
        else stops[area]=[x/w,y/h]
      }
      const left=fraction<progress
      progress=fraction
      area=next
      if(area==='travel') {
        // Move in viewport coordinates while the three maps scroll underneath.
        if(pal.parentNode!==vista) vista.append(pal)
        if(!still()) {
          if(pal.dataset.pose!=='run') pose('run')
          later(()=>pose('idle'),150)
        } else pose('idle')
        const t=Math.abs(fraction-1)
        const width=vista.clientWidth,height=map.clientHeight
        const [u,v]=stops[fraction<1?'garden':'district']
        const start=(width-map.clientWidth)/2+schoolPoint[0]*map.clientWidth
        const end=clamp(u*width,size*.55,width-size*.55)
        const bottom=clamp(v*height,size+6,height-6)
        pal.classList.toggle('left',left)
        pal.style.left=(vista.scrollLeft+start*(1-t)+end*t)+'px'
        pal.style.top=(height*schoolPoint[1]*(1-t)+bottom*t)+'px'
        return
      }
      if(area==='school') {
        map.insertBefore(pal,ball)
        measure()
        place(safe(point(...schoolPoint)))
        return rest()
      }
      sides[area].append(pal)
      measure()
      if(area==='garden') for(const bug of insects) {
        flights.set(bug,{})
        fly(bug)
      }
      const id=Profiles.name()+'/'+area
      if(discovered.has(id)) return rest()
      discovered.add(id)
      audio.cue('discover')
      respond('jump',outings[area][0],3500)
    }
    measure()
    const resize=new ResizeObserver(()=>{
      if(area==='travel') return follow(progress)
      const surface=area==='school'?map:sides[area]
      if(w===surface.clientWidth&&h===map.clientHeight) return
      stop()
      close()
      typed=''
      measure()
      rest()
    })
    resize.observe(map)
    resize.observe(vista)
    const starter=['BALL','FISH','FOOD'].find(k=>!found.has(k))||pick(keys)
    respond('hello',invite(starter),4300,starter)
    return {key,follow,stop(){pursuit.destroy();stop();endFlights();resize.disconnect()}}
  }
  return {body,mount}
})()
