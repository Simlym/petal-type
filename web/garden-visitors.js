'use strict'
const GardenVisitors=(()=>{
  const butterfly=`<i class="gardenButterfly">
        <svg viewBox="0 0 64 56">
          <defs>
            <radialGradient id="gardenBlue" cx="90%" cy="60%" r="85%">
              <stop stop-color="var(--light)"/><stop offset=".45" stop-color="var(--middle)"/>
              <stop offset="1" stop-color="var(--edge)"/>
            </radialGradient>
            <g id="gardenWing" fill="url(#gardenBlue)" stroke="#30265b" stroke-linejoin="round">
              <path stroke-width="3" d="M31 30Q11 22 9 37C7 44 14 43 14 48Q18 53 21 49Q29 55 31 37Z"/>
              <path stroke-width="3" d="M31 34C19 31 9 35 5 22S0 1 10 5Q25 10 31 30Z"/>
              <path fill="none" stroke="var(--vein)" opacity=".65" d="M30 31L8 10M30 31L6 20M30 31L11 28M30 34L12 40M30 34L21 48"/>
              <path fill="#30265b" stroke="none" d="M5 21Q-5 -6 18 9Q3 4 10 23Z"/>
              <g fill="#fffbe5" stroke="none">
                <circle cx="7" cy="9" r="2"/><circle cx="7" cy="16" r="1.5"/><circle cx="13" cy="9" r="1.2"/>
              </g>
              <circle cx="17" cy="42" r="3" fill="#ffbb76" stroke-width="2"/>
            </g>
          </defs>
          <g class="butterflyWings">
            <use href="#gardenWing"/><use href="#gardenWing" transform="translate(64 0) scale(-1 1)"/>
          </g>
          <path d="M32 25Q32 17 25 13M32 25Q32 17 39 13" fill="none" stroke="#291d47" stroke-width="1.8" stroke-linecap="round"/>
          <ellipse cx="32" cy="34" rx="2.6" ry="12" fill="#281e47"/>
          <circle cx="32" cy="24" r="3.2" fill="#392950"/>
        </svg>
      </i>`
  const bee=`<i class="honeyBee">
        <svg viewBox="0 0 64 56" stroke="#492537" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
          <defs>
            <linearGradient id="gardenHoney" x2="0" y2="1">
              <stop stop-color="#fff6a2"/><stop offset=".45" stop-color="#ffcb33"/><stop offset="1" stop-color="#ed8322"/>
            </linearGradient>
          </defs>
          <path d="M23 44L18 50M33 44L31 51M42 42L45 47M48 26Q48 14 56 16M43 24Q41 15 45 12" fill="none"/>
          <g class="beeWings" fill="#edffff" fill-opacity=".87" stroke="#537191">
            <path d="M34 28C23 8 37 0 41 7Q46 16 34 28Z"/>
            <path d="M34 28C9 29 5 10 14 7Q26 3 34 28Z"/>
            <path d="M16 14L30 25" opacity=".5"/>
          </g>
          <path fill="url(#gardenHoney)" d="M4 38L10 34C15 19 41 19 46 33S22 55 10 40Z"/>
          <path fill="none" stroke-width="6" d="M22 27Q16 36 23 45M34 27Q28 37 34 45"/>
          <circle cx="46" cy="33" r="11" fill="url(#gardenHoney)"/>
          <ellipse cx="50" cy="32" rx="3.5" ry="4.6" fill="#321d31" stroke="none"/>
          <circle cx="51" cy="30" r="1.4" fill="white" stroke="none"/>
          <path stroke="#ff9055" stroke-width="3" d="M42 37h3"/>
        </svg>
      </i>`
  const colors={
    blue:['#b6fff9','#38d9fc','#5860dc','#373584'],
    pink:['#fff2dc','#ff99ba','#cd3880','#9b336c'],
    orange:['#fff6a3','#ff9e32','#f04b25','#9c331c'],
    violet:['#ffdcfc','#cb99ff','#7743d7','#59318f'],
    lemon:['#fffde0','#ffe852','#f7a323','#b36c13'],
    gold:['#fffef5','#ffdf6f','#dc7900','#9b5617']
  }
  const varieties=Object.keys(colors).slice(0,5)
  const pick=list=>list[Math.floor(Math.random()*list.length)]
  const clamp=(x,min,max)=>Math.max(min,Math.min(max,x))
  let serial=0
  function create(kind,index) {
    const isBee=kind==='bee'
    const template=document.createElement('template')
    // SVG paint servers and <use> references share the document's ID space.
    template.innerHTML=(isBee?bee:butterfly).replaceAll('gardenBlue','blue'+serial)
      .replaceAll('gardenWing','wing'+serial).replaceAll('gardenHoney','honey'+serial)
    serial++
    const el=template.content.firstElementChild
    if(isBee) el.dataset.variant=index%3===1?'bumble':'honey'
    else {
      const variant=index===5&&Math.random()<.25?'gold':varieties[index%5]
      el.dataset.variant=variant
      colors[variant].forEach((color,i)=>el.style.setProperty(['--light','--middle','--edge','--vein'][i],color))
    }
    const speed=.86+Math.random()*.28
    el.style.setProperty('--beat',((isBee ? .094:.43)*speed)+'s')
    el.style.setProperty('--size',(.88+Math.random()*.2).toFixed(2))
    return {el,isBee,speed}
  }
  function mount(garden,{center,still,reduced,chase}) {
    const layer=garden.querySelector('.pollinators')
    const host=garden.querySelector('.gardenHost')
    const bugs=[]
    const all=()=>bugs.filter(b=>!b.leaving)
    const butterflies=()=>all().filter(b=>{
      if(b.isBee) return false
      const {x}=center(b.el)
      return x>0&&x<layer.clientWidth
    })
    const flowers=()=>Array.from(host.querySelectorAll('.beds [data-tend].ripe'))
    const randomPoint=()=>({x:layer.clientWidth*(.12+Math.random()*.76),y:layer.clientHeight*(.3+Math.random()*.55)})
    const edge=()=>({x:Math.random()<.5?-45:layer.clientWidth+45,y:layer.clientHeight*(.25+Math.random()*.6)})
    function place(b,p) {
      b.el.style.left=p.x+'px'
      b.el.style.top=p.y+'px'
    }
    function cancel(b) {
      clearTimeout(b.timer)
      if(b.animation) {
        b.animation.onfinish=null
        b.animation.cancel()
        b.animation=null
      }
    }
    function remove(b) {
      cancel(b)
      b.el.remove()
      bugs.splice(bugs.indexOf(b),1)
    }
    function roam(b) {
      if(still()||!layer.isConnected) return
      if(document.hidden||!layer.clientWidth) {
        b.timer=setTimeout(()=>roam(b),1200)
        return
      }
      const available=flowers().filter(f=>!bugs.some(other=>other.slot===f.dataset.tend))
      const flower=Math.random()<(b.isBee ? .88 : .55)&&pick(available)
      if(flower) visit(b,flower)
      else fly(b,randomPoint())
    }
    function visit(b,flower) {
      const p=center(flower)
      p.y-=b.el.offsetHeight*.55
      fly(b,p,flower.dataset.tend)
    }
    function fly(b,dest,slot=null) {
      const {el,isBee}=b
      const start=center(el)
      cancel(b)
      b.slot=slot
      el.classList.remove('landed')
      place(b,start)
      const h=layer.clientHeight,w=layer.clientWidth
      dest.y=clamp(dest.y,h*.2,h*.94)
      const dx=dest.x-start.x,dy=dest.y-start.y,distance=Math.hypot(dx,dy)
      const direction=Math.sign(dx)||1
      if(isBee) el.firstElementChild.style.scale=direction+' 1'
      const duration=((isBee?720:1450)+distance*(isBee?3:4))*b.speed*(b.leaving ? .7:1)
      const steps=Math.ceil(duration/60)
      const lift=Math.min(distance*.25,h*(isBee ? .07 : .14))
      const sway=isBee?0:Math.min(w*.045,distance*.18)*(Math.random()<.5?-1:1)
      const cycles=duration/(isBee?610:970)
      const frames=Array.from({length:steps+1},(_,i)=>{
        const t=i/steps,curve=Math.sin(t*Math.PI)
        const wave=Math.sin(t*cycles*2*Math.PI)
        const u=dx*t+sway*curve*Math.sin(t*2*Math.PI)
        const v=dy*t-lift*curve*(1+wave*(isBee ? .15 : .36))
        const tilt=curve*(isBee ? direction*(6+wave*4) : direction*32+wave*14)
        return {transform:`translate(${u}px,${Math.max(v,h*.2-start.y)}px) rotate(${tilt}deg)`}
      })
      b.animation=el.animate(frames,{duration,easing:'ease-in-out'})
      b.animation.onfinish=()=>{
        if(b.leaving) return remove(b)
        place(b,dest)
        el.classList.toggle('landed',slot!==null)
        b.timer=setTimeout(()=>roam(b),(slot!==null?1000:250)+Math.random()*1500)
      }
    }
    function sync() {
      if(!host.matches('[data-view="0"]:not(.arranging)')||!layer.clientWidth) return
      const blooms=flowers()
      const [bees,wings]=blooms.length>=21?[6,6]:blooms.length>=11?[5,4]:
        blooms.length>=6?[3,3]:blooms.length>=3?[2,2]:[1,1]
      for(const [kind,count] of [['butterfly',wings],['bee',bees]]) {
        const group=all().filter(b=>b.isBee===(kind==='bee'))
        for(const b of group.slice(count)) {
          b.leaving=true
          b.el.classList.add('leaving')
          if(still()) remove(b)
          else fly(b,edge())
        }
        for(let i=group.length;i<count;i++) {
          const b=create(kind,i)
          bugs.push(b)
          layer.append(b.el)
          place(b,still()?randomPoint():i?edge():{x:layer.clientWidth*(b.isBee ? .66:.24),y:layer.clientHeight*(b.isBee ? .68:.47)})
          if(!still()) b.timer=setTimeout(()=>roam(b),i*160+Math.random()*220)
        }
      }
      for(const b of all()) {
        if(b.slot!=null&&!blooms.some(f=>f.dataset.tend===b.slot)&&!still()) fly(b,randomPoint())
      }
    }
    function scatter(b) {
      const {x,y}=center(b.el)
      const w=layer.clientWidth,h=layer.clientHeight
      fly(b,{x:clamp(x+(x>w/2?-1:1)*w*(.1+Math.random()*.2),w*.1,w*.9),y:y-h*(.1+Math.random()*.18)})
    }
    function attract(p,flower) {
      const b=nearest(all().filter(b=>b.isBee),p)
      if(!b) return
      if(flower) visit(b,flower)
      else fly(b,p)
    }
    function watered({detail}) {
      if(still()) return
      sync()
      const pots=detail.map(j=>host.querySelector('[data-tend="'+j+'"]')).filter(Boolean)
      const points=pots.map(center)
      for(const b of butterflies()) {
        if(points.some(p=>distance(b,p)<layer.clientHeight*.32)) scatter(b)
      }
      const bloom=pots.find(f=>f.matches('.ripe'))
      if(bloom) attract(center(bloom),bloom)
      else if(points.length===1) attract(points[0])
    }
    function distance(b,p) {
      const q=center(b.el)
      return Math.hypot(q.x-p.x,q.y-p.y)
    }
    function nearest(list,p) {
      return list.sort((a,b)=>distance(a,p)-distance(b,p))[0]
    }
    function click(e) {
      if(still()||!host.matches('[data-view="0"]:not(.arranging,.panorama)')) return
      const flower=e.target.closest('.beds .ripe')
      if(flower) {
        const p=center(flower)
        // Harvest replaces the bed synchronously. Visit its former position.
        requestAnimationFrame(()=>{
          if(!flower.isConnected&&bugs.length&&!still()) attract(p)
        })
        return
      }
      if(!e.target.matches('.beds,.gardenHost')||host.querySelector('.seedTray,.gardenMenu:not([hidden])')) return
      const r=garden.getBoundingClientRect(),p={x:e.clientX-r.left,y:e.clientY-r.top}
      const b=nearest(butterflies(),p)
      if(!b||distance(b,p)>b.el.offsetWidth*.52) return
      e.stopPropagation()
      if(Math.random()<.32) chase(b)
      else scatter(b)
    }
    function hold(b) {
      if(still()) return
      clearTimeout(b.timer)
      b.animation?.pause()
      b.timer=setTimeout(()=>release(b),2200)
    }
    function release(b) {
      if(!still()&&bugs.includes(b)&&!b.leaving) scatter(b)
    }
    let width,height,paused
    function refresh() {
      if(!layer.clientWidth) return
      if(width===layer.clientWidth&&height===layer.clientHeight&&paused===still()) return sync()
      width=layer.clientWidth
      height=layer.clientHeight
      paused=still()
      for(const b of bugs.slice()) {
        if(b.leaving) remove(b)
        else {
          cancel(b)
          b.slot=null
          b.el.classList.remove('landed')
          place(b,randomPoint())
          if(!still()) roam(b)
        }
      }
      sync()
    }
    const observer=new MutationObserver(refresh)
    const resize=new ResizeObserver(refresh)
    function start() {
      observer.observe(host,{childList:true,attributes:true,attributeFilter:['data-view','class']})
      observer.observe(document.body,{attributes:true,attributeFilter:['class']})
      reduced.addEventListener('change',refresh)
      resize.observe(layer)
      garden.addEventListener('click',click,true)
      host.addEventListener('watered',watered)
      refresh()
    }
    function stop() {
      observer.disconnect()
      resize.disconnect()
      reduced.removeEventListener('change',refresh)
      garden.removeEventListener('click',click,true)
      host.removeEventListener('watered',watered)
      bugs.slice().forEach(remove)
    }
    return {start,stop,hold,release,butterflies}
  }
  return {mount}
})()

