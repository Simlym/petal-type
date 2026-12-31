'use strict'
// The uniform, shoes and joint pivots come from Characters.draw. Keep the
// camera upright and turn the limbs into the bend, not the whole portrait.
const ChaseMotion=(()=>{
  const turn=(node,degrees,x,y)=>node?.setAttribute('transform',`rotate(${degrees} ${x} ${y})`)
  function student(svg,person){
    if(!svg) return {step(){},rest(){}}
    const get=s=>svg.querySelector(s)
    const body=get('.schoolBody'),chest=get('.chest'),head=get('.schoolHead')
    const shadow=get('.shoeShadow'),skirt=get('.skirt'),bag=get('.pendant')
    const limbs=['near','far'].map(side=>{
      const joint=name=>get('.'+side+' .'+name)
      return {arm:joint('shoulder'),elbow:joint('forearm'),thigh:joint('stride'),knee:joint('knee'),shoe:joint('ankle')}
    })
    // Let the near sleeve swing in front of the uniform, below the chin.
    const sleeve=get('.near.schoolArm')
    chest.insertBefore(sleeve,head)
    head.insertAdjacentHTML('afterend',`<g class="chaseBack">
      <path d="M34 83Q50 74 66 83L70 109Q50 116 30 109Z" fill="#b35046" stroke="#622f34" stroke-width="2"/>
      <rect x="31" y="82" width="38" height="29" rx="8" fill="#ef7856"/>
      <path d="M32 94Q50 102 68 94M37 105H63" fill="none" stroke="#9f4342" stroke-width="2"/>
      <circle cx="50" cy="98" r="3.5" fill="#ffdf78"/>
      <g transform="translate(0 7)">${Characters.rearHead(person)}</g>
    </g>`)
    const back=get('.chaseBack')
    let cycle=0,power=0,away=false
    function rest(){
      if(!svg.classList.contains('striding')) return
      for(const group of [body,chest,head,back,shadow,skirt,bag,...limbs.flatMap(Object.values)])
        group?.removeAttribute('transform')
      svg.classList.remove('striding','away')
      power=0
      away=false
    }
    function step(dt,dx,dy,speed){
      const length=Math.hypot(dx,dy)||1
      const across=dx/length
      // Hysteresis keeps the rear view steady near a diagonal.
      away=dy/length<(away?-.72:-.84)
      svg.classList.toggle('away',away)
      svg.classList.add('striding')
      power+=(Math.min(1,speed*1.6)-power)*(1-Math.exp(-dt*14))
      if(speed<.02&&power<.03) return rest()
      cycle=(cycle+dt*(1.15+Math.min(1.75,speed*.84)))%1
      const t=cycle*2*Math.PI, swing=Math.cos(t), lift=(1+Math.cos(2*t+.55))*power
      const lean=across*power
      body.setAttribute('transform',`translate(0 ${-lift*3})`)
      shadow.setAttribute('transform',`translate(50 147) scale(${1-lift*.14} 1) translate(-50 -147)`)
      turn(chest,lean*14+power*swing*3,50,111)
      turn(away?back:head,-lean*8-power*swing*4,50,76)
      turn(skirt,lean*7-5*power*Math.sin(t),50,109)
      turn(bag,16*swing*power,66,103)
      limbs.forEach(({arm,elbow,thigh,knee,shoe},i)=>{
        // Far joints are mirrored in the original artwork. Push off, fold
        // the trailing knee and extend the foot again before the next plant.
        const side=i?-1:1
        const drive=swing*side
        const fold=Math.max(0,-side*Math.sin(t+.25))
        const forward=side*lean
        const angle=forward*(-11-45*drive)
        const bend=forward*(14+59*fold)
        const high=power*(1-Math.abs(across))*(1+drive)
        thigh.setAttribute('transform',`translate(${7*Math.abs(lean)} ${-6*high}) rotate(${angle} 41 114)`)
        turn(knee,bend,40,124)
        const toe=forward>.05?-1:1
        shoe.setAttribute('transform',`translate(41 138) rotate(${(-angle-bend)*.68}) scale(${toe} 1) translate(-41 -138)`)
        turn(arm,forward*38*drive-power*(3+16*drive),32,87)
        turn(elbow,-forward*54-power*13,23,98)
      })
    }
    return {step,rest}
  }
  return {student}
})()
