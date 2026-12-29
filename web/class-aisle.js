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
  function walk(room,route,source,person,book=false) {
    if(!route.length || !source || !state.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const actor=document.createElement('div')
    actor.className='aisleWalker'
    actor.setAttribute('aria-hidden','true')
    actor.innerHTML=Characters.draw(person,true)+(book?'<b>作业</b>':'')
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
  function idle(room,route,people,kind) {
    const pupils=[...room.querySelectorAll('.pupil')].filter(b=>people[b.dataset.index].role==='同学')
    if(!pupils.length) return
    if(kind==='duty' && route.length>1) {
      const nearest=beside(pupils,route.at(-1))
      return walk(room,route.reverse(),nearest,people[nearest.dataset.index],true)
    }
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
  return {path,walk,idle,beside,deliver,recess}
})()
