'use strict'
// Follow a gap between desk groups in the current camera's projection.
const ClassAisle=(()=>{
  function path(plan,project,column) {
    const cols=plan.grid[0].length
    const gaps=[]
    for(let c=plan.group;c<cols;c+=plan.group) gaps.push(c)
    if(!gaps.length) return []
    const col=column===undefined?gaps[Math.floor(Math.random()*gaps.length)]:
      gaps.reduce((a,b)=>Math.abs(a-.5-column)<Math.abs(b-.5-column)?a:b)
    const all=SeatPlan.positions(plan,true)
    return plan.grid.map((_,r)=>{
      const left=all[r*cols+col-1],right=all[r*cols+col]
      const {x,y,depth}=project({...left,offset:(left.offset+right.offset)/2})
      return {left:x+'%',top:y+'%',width:(4+depth*.65)*left.width+'%'}
    }).sort((a,b)=>parseFloat(a.top)-parseFloat(b.top))
  }
  function walk(room,route,source,person) {
    if(!route.length || !source || !state.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const actor=document.createElement('div')
    actor.className='aisleWalker'
    actor.setAttribute('aria-hidden','true')
    actor.innerHTML=Characters.draw(person,true)
    room.append(actor)
    const box=room.getBoundingClientRect(),rect=source.getBoundingClientRect()
    const origin={left:(rect.left+rect.width/2-box.left)*100/box.width+'%',top:(rect.bottom-box.top)*100/box.height+'%',width:route[0].width}
    source.classList.add('onTour')
    const steps=[origin,{...route[0],top:origin.top},...route]
    const animation=actor.animate([...steps,steps.at(-1),...steps.reverse()],{duration:1800+route.length*930,easing:'ease-in-out'})
    const stop=()=>{
      animation.cancel()
      actor.remove()
      source.classList.remove('onTour')
    }
    animation.onfinish=stop
    return stop
  }
  function idle(room,people,kind) {
    const pupils=[...room.querySelectorAll('.pupil')].filter(b=>people[b.dataset.index].role==='同学' && !b.querySelector('.palBubble'))
    if(!pupils.length) return
    const seat=pupils[Math.floor(Math.random()*pupils.length)]
    const nap=kind==='nap'
    const note=document.createElement('strong')
    note.className='pupilNote'
    note.textContent=nap?'Z z …':'我来！'
    seat.append(note)
    seat.classList.add(nap?'napping':'asking')
    if(!nap && room.classList.contains('fromFront')) seat.dataset.motion='wave'
    return ()=>{
      note.remove()
      seat.classList.remove('napping','asking')
      if(!nap) delete seat.dataset.motion
    }
  }
  function beside(seats,point) {
    const distance=seat=>Math.hypot(parseFloat(seat.style.getPropertyValue('--x'))-parseFloat(point.left),
      parseFloat(seat.style.getPropertyValue('--y'))-parseFloat(point.top))
    return seats.reduce((a,b)=>distance(a)<distance(b)?a:b)
  }
  function deliver(room,route,seat,rep,source,responding) {
    const y=parseFloat(seat.style.getPropertyValue('--y'))
    const steps=route.filter(step=>parseFloat(step.top)<=y+.01)
    const last=steps.at(-1)
    if(!last) return
    source?.classList.add('onTour')
    const actor=document.createElement('div')
    actor.className='aisleWalker delivering'
    actor.setAttribute('aria-hidden','true')
    actor.innerHTML=Characters.draw(rep,true)+'<b>课代表</b>'
    Object.assign(actor.style,last)
    room.append(actor)
    if(!responding && state.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      actor.classList.add('walking')
      actor.animate([{...steps[0],top:'27%',left:'50%'},{...steps[0],top:'27%'},...steps],
        {duration:400+steps.length*170,easing:'ease-out'}).onfinish=()=>actor.classList.remove('walking')
    }
  }
  // Feet travel between the back edge of one desk and the next row.
  // Measure the projected tops too: they overhang the legs on both sides.
  function pickupPath(room,seat,front) {
    const floor=room.getBoundingClientRect()
    const x=value=>(value-floor.left)*100/floor.width
    const y=value=>(value-floor.top)*100/floor.height
    const rows=new Map()
    for(const desk of room.querySelectorAll('.pupil')) {
      const box=desk.getBoundingClientRect(),top=desk.querySelector('.deskTop').getBoundingClientRect()
      const key=desk.dataset.row
      if(!rows.has(key)) rows.set(key,{top:y(top.top),bottom:y(box.bottom),desks:[]})
      rows.get(key).desks.push({desk,left:x(Math.min(top.left,box.left)),right:x(Math.max(top.right,box.right))})
    }
    const order=[...rows.values()].sort((a,b)=>a.top-b.top)
    order.forEach((row,i)=>{
      for(const {desk} of row.desks) desk.style.zIndex=2*i+2
    })
    const origin=rows.get(seat.dataset.row)
    const path=front?order.slice(order.indexOf(origin)):order.slice(0,order.indexOf(origin)+1).reverse()
    let centre=parseFloat(seat.style.getPropertyValue('--x'))
    const points=[]
    for(const row of path) {
      const desks=row.desks.sort((a,b)=>a.left-b.left)
      const size=desks[0].right-desks[0].left
      const width=size*.84
      const gaps=[]
      let left=0
      for(const {right,left:edge} of [...desks,{left:100,right:100}]) {
        // Leave space for both shoes. At the walls stay near the desks.
        if(edge-left>=size*.45) {
          const margin=Math.min((edge-left)/2,size*.73)
          const lane=Math.min(edge-margin,Math.max(left+margin,centre))
          gaps.push(lane)
        }
        left=Math.max(left,right)
      }
      const lane=gaps.reduce((a,b)=>Math.abs(a-centre)<=Math.abs(b-centre)?a:b)
      const clearance=(row.bottom-row.top)*.25
      const near=front?row.top-clearance:row.bottom+clearance
      const far=front?row.bottom+clearance:row.top-clearance
      if(!points.length) points.push([centre,near,width])
      points.push([lane,near,width],[lane,far,width])
      centre=lane
    }
    const end=front?[50,98,10]:[36,32,7]
    points.push([centre,end[1],points.at(-1)[2]],end)
    return {points,order}
  }
  function pickup(room,seat,p,front) {
    const {points,order}=pickupPath(room,seat,front)
    const actor=document.createElement('div')
    actor.className='aisleWalker pickup'
    actor.innerHTML=Characters.draw(p,true)+'<b></b>'
    actor.querySelector('b').textContent=p.name
    room.querySelector('.seats').append(actor)
    const aspect=room.clientWidth/room.clientHeight
    const offsets=[0]
    points.slice(1).forEach(([a,b],i)=>offsets.push(offsets[i]+Math.hypot((a-points[i][0])*aspect,b-points[i][1])))
    let progress=0,goal=0,frame
    function place(value) {
      progress=value
      const distance=value*offsets.at(-1)
      let i=1
      while(i<points.length-1 && offsets[i]<distance) i++
      const t=(distance-offsets[i-1])/(offsets[i]-offsets[i-1]||1)
      const [x,y,w]=points[i].map((v,j)=>points[i-1][j]*(1-t)+v*t)
      actor.style.left=x+'%'
      actor.style.top=y+'%'
      actor.style.width=w+'%'
      actor.style.zIndex=1+2*order.filter(row=>row.bottom<y).length
    }
    actor.hidden=true
    function move(to,duration,arrived) {
      if(goal===to && !arrived) return
      goal=to
      cancelAnimationFrame(frame)
      actor.hidden=false
      seat.classList.add('onTour')
      const start=performance.now(),from=progress
      // A burst of letters may queue most of the trip in one frame.
      // Limit speed to 75% of room height per second, including corners.
      duration=Math.max(duration,Math.abs(to-from)*offsets.at(-1)/.075)
      const animate=state.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches
      let previous=start,elapsed=0
      function step(now) {
        if(!actor.isConnected) return
        // Don't jump ahead when a slow paint or a hidden window skips frames.
        elapsed+=Math.min(34,Math.max(0,now-previous))
        previous=now
        const t=animate?Math.min(1,elapsed/duration):1
        place(from+(to-from)*t)
        actor.classList.toggle('walking',t<1)
        if(t<1) frame=requestAnimationFrame(step)
        else {
          if(!to) {
            actor.hidden=true
            seat.classList.remove('onTour')
          }
          arrived?.()
        }
      }
      step(start)
    }
    return {actor,move}
  }
  function recess(room,route,people) {
    const seats=[...room.querySelectorAll('.pupil')].filter(b=>people[b.dataset.index].role==='同学')
    const chats=['一起跳绳吗？','好呀！','我也来！']
    const points=route.length?route:[{left:'20%',top:'33%',width:'5%'},{left:'26%',top:'33%',width:'5%'}]
    const offset=Math.max(0,Math.floor((points.length-3)/2))
    let last=-Infinity
    for(const point of points.slice(offset)) {
      const y=parseFloat(point.top)
      if(route.length && y-last<10) continue
      if(!seats.length || !chats.length) break
      last=y
      const desk=beside(seats,point)
      seats.splice(seats.indexOf(desk),1)
      const p=people[desk.dataset.index]
      const button=document.createElement('button')
      button.className='aisleWalker chatting'
      button.setAttribute('aria-label','和'+p.name+'聊天')
      button.innerHTML=Characters.draw(p,true)+'<b>'+chats.shift()+'</b>'
      Object.assign(button.style,point)
      // Leave room for the next walker even on a wide screen. Speak over the vacated desk.
      const previous=points[points.indexOf(point)-1]
      if(previous) button.style.maxWidth=(y-parseFloat(previous.top))*.65+'cqh'
      button.classList.toggle('talkLeft',parseFloat(desk.style.getPropertyValue('--x'))<parseFloat(point.left))
      button.dataset.motion='wave'
      button.onclick=()=>desk.click()
      room.append(button)
      desk.classList.add('onTour')
    }
  }
  return {path,walk,idle,beside,deliver,pickup,recess}
})()
