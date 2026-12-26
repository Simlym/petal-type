'use strict'
// Coordinates are percentages of the 3:2 room. A walking point is the
// resident's feet. Poses never replace the last walkable point.
const Bedroom=(()=>{
  // Only the introductory room has a fixed bed (768 x 512 background).
  const fixedEdge=[[10,248],[45,246],[60,248],[80,244],[105,239],[126,238],[148,241],[192,237],[223,228],[263,236]]

  // Coordinates on the rendered square sprite, in 150ths. For side beds,
  // record the start of the duvet and the front mattress edge. For end-on
  // beds record the centre line and the folded edge below the pillow.
  const seams={
    forest:[76,80,106,86,52],moon:[73,80,106,75,51],sea:[66,80,103,64,52],
    iris:[70,72,97,86,47],berry:[72,70,96,75,48],music:[70,70,96,64,48],
    igloo:[64,65,98,75,52],mill:[65,64,98,75,52],gardenCourt:[66,76,105,75,53],
    pumpkin:[67,71,97,75,57],balloon:[66,72,105,75,53],submarine:[67,68,98,75,56],
    rocket:[65,71,103,78,67],bamboo:[68,64,97,75,65],cookie:[65,68,101,73,64],
    oasis:[76,64,98,77,66],express:[61,71,99,75,66],toadstool:[68,73,109,70,67],
    beacon:[63,77,108,81,72],dino:[64,68,102,75,69],hive:[66,61,100,66,71],
    wizard:[62,61,96,80,71],rainbow:[68,79,109,75,69],voyage:[65,73,103,68,70],
    paleo:[57,72,108,84,53],petClinic:[65,68,103,75,55],rescue:[60,70,94,66,58],
    starLab:[67,66,98,84,55],patisserie:[67,62,107,75,60],atelier:[68,61,102,65,58]
  }
  function clip(points,width,height) {
    return 'polygon('+points.map(([x,y])=>x*100/width+'% '+y*100/height+'%').join(',')+')'
  }

  // Split the original art at paint time. The lower layer remains in place.
  // The foreground samples the very same pixels over the sleeping resident.
  function tuckIn(floor,action) {
    const {x,y,w,base,piece,flip,upright}=action
    const quilt=document.createElement('div')
    quilt.className='bedQuilt'
    quilt.setAttribute('aria-hidden','true')
    let cx,cy,angle,scale
    if(!piece) {
      const {pillow:[px,py,tilt],edge}=action
      const style=getComputedStyle(floor)
      quilt.style.background=style.background
      quilt.style.inset='0'
      quilt.style.clipPath=clip([...edge,[edge.at(-1)[0],py+92],[edge[0][0],py+92]],768,512)
      cx=px/7.68
      cy=py/5.12
      angle=tilt
      scale=.76
    } else {
      const [a,b,front,middle,fold]=seams[piece.skin] || [65,69,102,75,56]
      const px=upright?middle:a-27, py=upright?fold-15:b-1
      const edge=upright
        ?[[middle-40,fold+11],[middle-29,fold+4],[middle-15,fold+1],[middle,fold],[middle+20,fold+2],[middle+40,fold+10],[middle+40,fold+54],[middle-40,fold+54]]
        :[[a-55,front-1],[a-22,front-1],[a-20,b+16],[a-16,b+10],[a-9,b+4],[a,b],[a+36,b],[a+36,front+14],[a-55,front+14]]
      quilt.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%;aspect-ratio:1;translate:-50% -50%;scale:'+(flip?-1:1)+' 1'
      quilt.append(action.sprite.cloneNode(true))
      quilt.style.clipPath=clip(edge,150,150)
      cx=x+(flip?-1:1)*w*(px/150-.5)
      cy=y+w*1.5*(py/150-.5)
      angle=upright?-7:flip?52:-52
      scale=w/44
    }
    quilt.style.zIndex=Math.round(base*10)+3
    floor.append(quilt)
    floor.style.setProperty('--pillow',cx+'% '+cy+'%')
    return {cx,cy,angle,scale,quilt}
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
      const [x,y,w]=[18,50,33]
      const bed=document.createElement('button')
      bed.className='builtInBed'
      bed.style.cssText='left:'+x+'%;top:'+y+'%;width:'+w+'%'
      floor.append(bed)
      const block={x,y,w,base:y+10}
      blocks.push(block)
      actions.set(bed,{...block,pillow:[82,215,-30],edge:fixedEdge,label:'床',sleep:true})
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
        actions.set(el,{...block,piece,sprite:el.firstElementChild,desk:type==='desk'||type==='study',label:name(piece),sleep:type==='oakBed',flip:piece.flip,upright:piece.upright})
    }
    const world=grid(blocks)
    let feet=world.spawn(point(parseFloat(person.style.left)+9,100-parseFloat(person.style.bottom)))
    let frame, active, quilt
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
      if(active?.sleep) {
        quilt.remove()
        quilt=null
        floor.style.removeProperty('--pillow')
      }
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
          const pose=tuckIn(floor,action)
          quilt=pose.quilt
          cx=pose.cx
          cy=pose.cy
          person.style.setProperty('--pose-scale',pose.scale)
          person.style.setProperty('--tilt',pose.angle+'deg')
        }
        person.style.left=cx-9+'%'
        person.style.bottom=100-(sleep?cy:Math.max(12,cy))-18.5+'%'
        person.style.zIndex=Math.round(action.base*10)+2
        note(sleep?'':(desk?'坐在'+label+'前':'坐上了'+label)+' · 点地板起身')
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
