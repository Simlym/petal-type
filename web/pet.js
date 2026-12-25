// The wrapper stays in the layout so the typing hint and reward hop keep their place.
const Huahua = (() => {
  const cat = document.querySelector('#huahua')
  const image = cat.querySelector('img')
  const draw = catMotion(cat.querySelector('canvas'))
  let facing = 1, phase = 0
  const friend = cat.closest('.friend')
  const yarn = document.querySelector('#yarn')
  const still = () => document.body.classList.contains('still')
  let area, position, grip, frame, timer, route

  const canPlay = () => !still() && !document.hidden && friend.getClientRects().length > 0
  function measure() {
    const box = cat.parentElement.getBoundingClientRect()
    const card = document.querySelector('.sheet:not([hidden])').getBoundingClientRect()
    const width = document.documentElement.clientWidth
    const top = friend.getBoundingClientRect().top
    const size = Math.min(box.width * .76, Math.max(52, (card.left - 12)/1.14))
    // At 30% of nuzzle, scaling and rotating around the bottom extends
    // the image ~0.612 widths from center, farther than the held swing.
    const edge = size * .62 + 1
    area = {
      home:{x:box.left + box.width/2, y:box.top + box.height/2},
      speech:document.querySelector('#speech').getBoundingClientRect(),
      size, scale:size / box.width, edge, right:width - edge,
      leftLane:card.left - size/2 - 6, rightLane:card.right + size/2 + 6,
      top:top + size*.42 + 3, path:card.top - size*.42 - 3,
      bottom:innerHeight - size*.48 - 1
    }
    position ??= area.home
  }

  // Connect the two strips of lawn via the ledge above the exercise card.
  const clamp = (v,min,max) => Math.max(min,Math.min(v,max))
  function garden(x,y) {
    const a = area
    x = clamp(x,a.edge,a.right)
    y = clamp(y,a.top,a.bottom)
    if (y > a.path && x > a.leftLane && x < a.rightLane) {
      if (a.leftLane >= a.edge && x - a.leftLane < y - a.path && x < innerWidth/2) x = a.leftLane
      else if (a.rightLane <= a.right && a.rightLane - x < y - a.path && x >= innerWidth/2) x = a.rightLane
      else y = a.path
    }
    return {x,y}
  }

  function pose(name) {
    if (cat.dataset.pose === name) return
    cat.dataset.pose = name
    const moving = ['run','pounce','bat'].includes(name)
    cat.classList.toggle('moving',moving)
    if (!moving) image.src = 'cat.svg' + (name ? '#' + name : '')
  }

  function place(point, direction = 0) {
    const {home,scale,speech,edge} = area
    const {x,y} = point
    position = point
    cat.style.translate = (x-home.x) + 'px ' + (y-home.y) + 'px'
    cat.style.scale = point === home ? '' : scale
    if (direction) facing = Math.sign(direction)
    image.style.scale = facing > 0 ? '-1 1' : ''
    friend.classList.toggle('crossing', point !== home && x+edge > speech.left && x-edge < speech.right && y-edge < speech.bottom)
  }

  function stop() {
    cancelAnimationFrame(frame)
    frame = null
    clearTimeout(timer)
  }

  function reset() {
    stop()
    if (grip) {
      const {owner,id} = grip
      grip = null
      if (owner.hasPointerCapture(id)) owner.releasePointerCapture(id)
    }
    position = null
    cat.style.translate = cat.style.scale = image.style.scale = ''
    friend.classList.remove('crossing')
    yarn.hidden = true
    pose('')
    if (canPlay()) timer = setTimeout(stroll, 18000)
  }

  function travel(goal, speed, done) {
    const a = area
    route = []
    const sameSide = (position.x <= a.leftLane && goal.x <= a.leftLane) ||
                     (position.x >= a.rightLane && goal.x >= a.rightLane)
    if (!sameSide) {
      if (position.y > a.path) route.push({x:position.x,y:a.path})
      if (goal.y > a.path) route.push({x:goal.x,y:a.path})
    }
    route.push(goal)
    // Mouse moves can arrive faster than frames. Retarget the running chase.
    if (frame && cat.dataset.pose === 'run') return
    stop()
    pose('run')
    draw(facing,phase,'run')
    let previous = performance.now()
    function step(now) {
      const elapsed = clamp(now-previous,0,50) / 1000
      const distance = speed * elapsed
      previous = now
      const next = route[0]
      const dx = next.x-position.x, dy = next.y-position.y
      const length = Math.hypot(dx,dy)
      if (!yarn.hidden && route.length === 1 && length <= area.size*.8) return pounce(next)
      phase += elapsed * Math.min(25,speed/area.size*5)
      if (length <= distance) {
        place(route.shift(),dx)
        if (!route.length) return done()
      } else {
        place({x:position.x+dx*distance/length,y:position.y+dy*distance/length},dx)
      }
      draw(facing,phase,'run')
      frame = requestAnimationFrame(step)
    }
    frame = requestAnimationFrame(step)
  }

  function rest(happy = true) {
    stop()
    yarn.hidden = true
    pose(happy ? 'happy' : '')
    timer = setTimeout(() => {
      pose('')
      if (grip) return
      if (!position || position === area.home) return reset()
      timer = setTimeout(() => travel(area.home,390,reset), 2200)
    }, 950)
  }

  function stroll() {
    if (document.querySelector('dialog[open]') || !document.hasFocus() ||
        ['arcade','studio','song'].includes(document.body.dataset.page) || cat.matches(':hover,:focus')) return reset()
    measure()
    if (area.leftLane < area.edge) {
      return travel(garden(area.edge,area.path),110,() => rest(false))
    }
    const y = area.path + (.45 + Math.random()*.5)*(area.bottom-area.path)
    travel(garden(area.leftLane,y),155,() => rest(false))
  }

  function ball(goal,roll = 0) {
    const offset = area.size * (.38 + roll)
    yarn.style.left = goal.x + goal.face*offset + 'px'
    yarn.style.top = goal.y + area.size*.28 + 'px'
    yarn.style.rotate = goal.face*roll*area.size/area.radius + 'rad'
  }

  function pounce(goal) {
    const start = position
    const began = performance.now()
    const height = Math.min(15, Math.max(0,(Math.min(start.y,goal.y)-area.top)*72/area.size + 5))
    pose('pounce')
    if (!grip) audio.cue('catch')
    function play(now) {
      const t = now-began
      if (t < 300) {
        const u = t/300
        place({x:start.x+(goal.x-start.x)*u,y:start.y+(goal.y-start.y)*u},goal.face)
        draw(facing,phase,'pounce',0,4*u*(1-u)*height)
      } else if (t < 1400) {
        pose('bat')
        place(goal,goal.face)
        // Two swipes. The ball rolls out on contact and the paw hooks it back.
        const beat = (t-300)%550
        const reach = Math.sin(Math.PI*clamp(beat/400,0,1))
        const roll = Math.sin(Math.PI*clamp((beat-95)/400,0,1))
        draw(facing,phase+t*.009,'bat',reach)
        ball(goal,roll*.105)
      } else return rest()
      frame = requestAnimationFrame(play)
    }
    frame = requestAnimationFrame(play)
  }

  function chase(event) {
    yarn.hidden = false
    const {size,leftLane,rightLane,path,edge,right} = area
    yarn.style.width = Math.round(size*.29) + 'px'
    area.radius = Math.round(size*.29)/2
    const target = garden(event.clientX,event.clientY)
    // Reserve room for the full swipe on the current patch of grass.
    const min = target.y > path && target.x >= rightLane ? rightLane : edge
    const max = target.y > path && target.x <= leftLane ? leftLane : right
    const face = target.x < position.x ? -1 : 1
    const room = Math.min(max-min, size*.13)
    const x = face > 0 ? clamp(target.x-size*.38,min,max-room) : clamp(target.x+size*.38,min+room,max)
    const goal = garden(x,target.y-size*.28)
    goal.face = face
    ball(goal)
    travel(goal,Math.max(540,innerWidth*.62),() => pounce(goal))
  }

  cat.onclick = event => {
    if (!event.detail || still()) {
      audio.cue('pat')
      reset()
      rest()
    }
  }
  document.addEventListener('pointerdown', event => {
    if (grip || event.button !== 0 || !event.isPrimary) return
    const owner = event.target.closest('#huahua')
    const lawn = event.target.matches('body, main, .friend')
    if (!owner && !lawn) return reset()
    if (!canPlay()) return
    event.preventDefault()
    stop()
    measure()
    yarn.hidden = true
    grip = {owner:owner || event.target,id:event.pointerId,cat:!!owner,x:event.clientX,y:event.clientY,start:position}
    grip.owner.setPointerCapture(grip.id)
    if (owner) pose('held')
    else {
      audio.cue('toss')
      chase(event)
    }
  })
  document.addEventListener('pointermove', event => {
    if (event.pointerId !== grip?.id) return
    if (!grip.cat) return chase(event)
    const dx = event.clientX-grip.x, dy = event.clientY-grip.y
    if (!grip.moved && Math.hypot(dx,dy) < 5) return
    grip.moved = true
    place(garden(grip.start.x+dx,grip.start.y+dy))
  })
  document.addEventListener('pointerup', event => {
    if (event.pointerId !== grip?.id) return
    const held = grip.cat
    if (held) audio.cue(grip.moved ? 'landing' : 'pat')
    grip = null
    if (held || yarn.hidden) rest()
  })
  for (const type of ['pointercancel','lostpointercapture']) {
    document.addEventListener(type, event => { if (event.pointerId === grip?.id) reset() })
  }
  for (const type of ['resize','blur','scroll','keydown','visibilitychange']) window.addEventListener(type,reset,true)
  return {reset}
})()
