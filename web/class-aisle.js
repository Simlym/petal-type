'use strict'
// Follow a gap between desk groups in the current camera's projection.
const ClassAisle=(()=>{
  function path(plan,project) {
    const cols=plan.grid[0].length
    const gaps=[]
    for(let c=plan.group;c<cols;c+=plan.group) gaps.push(c)
    if(!gaps.length) return []
    const col=gaps[Math.floor(Math.random()*gaps.length)]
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
  return {path,walk}
})()
