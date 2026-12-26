'use strict'
// Coordinates are percentages of the 3:2 room. A walking point is the
// resident's feet. Poses never replace the last walkable point.
const Bedroom=(()=>{
  // Bed hit area (centre, width), followed by the painted pillow and tilt.
  const beds={
    cottage:[18,50,33,[11,42,-47]],forest:[83,51,27,[84,42,-6]],
    moon:[20,52,30,[16,44,-49]],sea:[51,45,36,[60,36,48]],
    iris:[86,50,26,[87,41,-7]],berry:[84,52,28,[85,43,5]],
    music:[17,46,33,[10,37,-38]]
  }
  const seats=['sofa','couch','bench','desk','study','theme-0','theme-4','theme-8','theme-12']
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,Math.round(v)))
  const point=(x,y)=>({x:clamp(x,10,90),y:clamp(y,64,98)})
  const distance=(a,b)=>Math.hypot(a.x-b.x,(a.y-b.y)/1.5)
  const key=p=>p.y*100+p.x

  function grid(blocks) {
    const free=new Map()
    for(let y=64;y<=98;y++) for(let x=10;x<=90;x++) {
      if(!blocks.some(b=>Math.abs(b.x-x)<b.w*.42+3 && Math.abs(b.base-y)<b.w*.16+2))
        free.set(key({x,y}),{x,y})
    }
    function nearest(points,target) {
      let best, min=Infinity
      for(const p of points) {
        const d=distance(p,target)
        if(d<min) {best=p;min=d}
      }
      return best
    }
    // Prefer straight segments so a horizontal walk never zigzags.
    function clear(a,b) {
      const count=Math.max(Math.abs(b.x-a.x),Math.abs(b.y-a.y))
      let prev=a
      for(let i=1;i<=count;i++) {
        const p=point(a.x+(b.x-a.x)*i/count,a.y+(b.y-a.y)*i/count)
        if(!free.has(key(p)) || !free.has(prev.y*100+p.x) || !free.has(p.y*100+prev.x)) return false
        prev=p
      }
      return true
    }
    // Search only the connected floor. Never cut diagonally across corners.
    function route(start,target) {
      if(clear(start,target)) return [target]
      const queue=[start], previous=new Map([[start,null]])
      for(let i=0;i<queue.length;i++) {
        const p=queue[i], k=key(p)
        if(k===key(target)) break
        for(const dx of [-1,0,1]) for(const dy of [-1,0,1]) {
          const next=free.get(k+dx+100*dy)
          if(!next || previous.has(next) || !free.has(k+dx) || !free.has(k+100*dy)) continue
          previous.set(next,p)
          queue.push(next)
        }
      }
      const path=[]
      for(let p=nearest(queue,target);p!==start;p=previous.get(p)) path.push(p)
      const turns=[]
      let from=start
      while(path.length) {
        const i=path.findIndex(p=>clear(from,p))
        from=path[i]
        turns.push(from)
        path.length=i
      }
      return turns
    }
    return {route,clear,spawn:p=>free.get(key(p)) || nearest(free.values(),p)}
  }

  function enter({person,player,plan,find,width,name,note,positions}) {
    const floor=person.parentElement, blocks=[], actions=new Map()
    if(!plan?.modular) {
      const [x,y,w,pillow]=beds[plan?.id] || beds.cottage
      const bed=document.createElement('button')
      bed.className='builtInBed'
      bed.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%'
      floor.append(bed)
      const block={x,y,w,base:y+10}
      blocks.push(block)
      actions.set(bed,{...block,pillow,label:'床',sleep:true})
    }
    for(const el of floor.querySelectorAll('button[data-piece]')) {
      const piece=find(+el.dataset.piece), {type,point:{x,y}}=piece
      const w=width(piece), base=y+w*.39
      const block={x,y,w,base}
      if(!['globe','clock','medal','books','cup','score','can'].includes(type)) {
        blocks.push(block)
        el.style.zIndex=Math.round(base*10)
      }
      if(type==='oakBed'||seats.includes(type))
        actions.set(el,{...block,piece,desk:type==='desk'||type==='study',label:name(piece),sleep:type==='oakBed',flip:piece.flip,upright:piece.upright})
    }
    const world=grid(blocks)
    let feet=world.spawn(point(parseFloat(person.style.left)+9,100-parseFloat(person.style.bottom)))
    let frame, active
    function place(p) {
      if(feet && p.x!==feet.x) person.dataset.facing=p.x<feet.x?'left':'right'
      feet=p
      person.style.left=p.x-9+'%'
      person.style.bottom=100-p.y+'%'
      person.style.zIndex=Math.round(p.y*10)+1
      positions.set(0,{left:p.x-9,bottom:100-p.y})
    }
    function stop() {
      cancelAnimationFrame(frame)
      active=null
      person.dataset.motion='idle'
      person.querySelector('.reading')?.remove()
      delete person.dataset.pose
      person.style.removeProperty('--pose-scale')
      person.style.removeProperty('--tilt')
      if(feet) place(world.spawn(point(feet.x,feet.y)))
    }
    function move(left,bottom,walk=false,action=null) {
      stop()
      if(!feet) return note('地板太挤啦，先收起一些家具吧')
      const target=point(left+9,100-bottom)
      if(!walk && !world.clear(feet,target)) return
      const path=world.route(feet,target)
      const end=path.at(-1)||feet
      if(action && distance(end,target)>7) return note(action.label+'旁边没有空位，挪一挪家具吧')

      function arrive() {
        place(end)
        person.dataset.motion='idle'
        if(!action) return
        active=action
        const {x,y,w,sleep,flip,upright,label,desk}=action
        person.dataset.pose=desk?'desk':sleep?(upright?'upright':'bed'):'seat'
        person.dataset.motion=sleep?'sleep':'sit'
        person.dataset.facing=flip?'left':'right'
        let cx=x, cy=y-5
        if(desk) {
          person.insertAdjacentHTML('beforeend',Characters.reading(player))
          cx=x+(flip?1:-1)*w*.09
          cy=Math.min(84,y+w*.46)
        } else if(sleep) {
          // Anchor just the face to the pillow. Leave the painted quilt visible.
          const [px,py,tilt]=action.pillow || (upright
            ?[x,y-w*.32,-7]
            :[x+(flip?1:-1)*w*.245,y-w*.09,flip?54:-54])
          cx=px
          cy=py
          person.style.setProperty('--pose-scale',Math.min(.68,w/48))
          person.style.setProperty('--tilt',tilt+'deg')
        }
        person.style.left=cx-9+'%'
        person.style.bottom=100-Math.max(12,cy)-18.5+'%'
        person.style.zIndex=Math.round(action.base*10)+2
        note((sleep?'晚安，做个好梦':desk?'坐在'+label+'前':'坐上了'+label)+' · 点地板起身')
      }
      if(!walk || !path.length || !state.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return arrive()
      person.dataset.motion='run'
      let last=performance.now(), index=0
      function tick(now) {
        if(!person.isConnected) return
        let budget=Math.max(0,now-last)*.045
        last=now
        while(index<path.length && distance(feet,path[index])<=budget) {
          budget-=distance(feet,path[index])
          place(path[index++])
        }
        if(index===path.length) arrive()
        else {
          const next=path[index], t=budget/distance(feet,next)
          place({x:feet.x+(next.x-feet.x)*t,y:feet.y+(next.y-feet.y)*t})
          frame=requestAnimationFrame(tick)
        }
      }
      frame=requestAnimationFrame(tick)
    }
    if(feet) place(feet)
    for(const [el,a] of actions) {
      el.title=a.label+' · '+(a.sleep?'睡觉':'坐下')
      el.setAttribute('aria-label',el.title)
      el.onclick=()=>{
        if(active===a) return stop()
        note('走到'+a.label+'旁边')
        move(a.x-9,100-a.base-a.w*.16-3,true,a)
      }
    }
    return {move,stop,actions,resting:()=>active}
  }
  return {enter,grid}
})()
