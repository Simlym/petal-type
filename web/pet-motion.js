'use strict'
// One 120 x 139 rig for all outdoor pets. The caller owns the clock so pausing
// a chase or interrupting a walk also freezes the stride.
const PetMotion=(()=>{
  const tau=2*Math.PI
  const species=[
    {rate:2.35,coat:'#ffbc6f',shade:'#d78749',tail:'M39 95 Q4 92 7 62 Q8 48 17 55'},
    {rate:2.6,coat:'#d8945a',shade:'#b5693f',tail:'M39 95 Q11 91 9 66'},
    {rate:2.05,coat:'#fffbee',shade:'#e9cbc2',tail:'M34 96 Q13 82 22 100'}
  ]
  function body(n){
    const {coat,shade,tail}=species[n]
    const paw=color=>`<g class="palLeg" fill="none">
      <path stroke-width="17"/><path stroke="${color}" stroke-width="11.5"/>
      <path stroke="#fff7df" stroke-width="10"/></g>`
    return `<g class="palTail" fill="none"><path d="${tail}" stroke-width="17"/>
      <path d="${tail}" stroke="${coat}" stroke-width="11"/></g>
      <g class="palWalk">
        <g class="palBrush" fill="none">
          <path stroke-width="19"/><path stroke="${coat}" stroke-width="13"/>
          <path stroke="#fff3d7" stroke-width="12" stroke-dasharray="10 120"/>
        </g>
        ${paw(shade)}${paw(shade)}
        <g class="palSpine">
          <rect x="-37" y="-19" width="74" height="40" rx="20"/>
          <path d="M-23 11 Q-1 26 25 10" stroke-width="7" stroke="#fff1d2" fill="none"/>
          ${n===0?'<path d="M-17 -14l3 7M-6 -15l2 10M5 -14v6" stroke-width="5" stroke="#e88944"/>':''}
        </g>
        ${paw(coat)}${paw(coat)}
      </g>`
  }
  function mount(svg){
    const n=+svg.dataset.pet
    const walk=svg.querySelector('.palWalk')
    const spine=walk.querySelector('.palSpine')
    const brush=walk.querySelector('.palBrush').children
    const legs=Array.from(walk.querySelectorAll('.palLeg'),g=>g.children)
    // Copy the equipped head, including the friendship bell and crown. Keep
    // the seated original untouched for tricks, naps and pointer reactions.
    const head=svg.querySelector('.palHead').cloneNode(true)
    head.setAttribute('class','palMovingHead')
    walk.append(head)
    const face=head.querySelector('.palFeatures')
    const ears=head.querySelectorAll('.palEar')
    const shadow=svg.querySelector('ellipse')
    let phase=0,side=1,away=false
    function rest(){
      if(!svg.classList.contains('travelling')) return
      svg.classList.remove('travelling')
      svg.style.scale=''
      shadow.removeAttribute('transform')
    }
    // A walking pet alternates diagonal pairs. A running cat gathers its
    // hind legs under the body then reaches forward, landing front paws first.
    function step(dt,dx,dy,run,pace=1){
      svg.classList.add('travelling')
      const length=Math.hypot(dx,dy)||1
      if(Math.abs(dx)>.12*length) side=Math.sign(dx)
      svg.style.scale=side+' 1'
      const across=Math.abs(dx)/length,depth=dy/length
      const rear=depth<(away?-.72:-.84)
      if(away!==rear){
        away=rear
        face.style.display=away?'none':''
        // Put the shoulders between the head and the viewer on uphill bends.
        if(away) walk.prepend(head)
        else walk.append(head)
      }
      const hop=n===2, bound=run||hop
      phase=(phase+dt*pace*(run?species[n].rate:hop?1.55:1.85))%1
      const t=phase*tau,swing=Math.cos(t)
      const lift=bound?(1+swing)*(hop?10:5):2+2*Math.cos(2*t)
      const span=(.48+.52*across)*(1+(bound ? .17 : 0)*swing)
      const pitch=(bound?Math.sin(t)*(hop?13:8):2*swing)+depth*9
      const hip=60-19*span,y=94-lift
      spine.setAttribute('transform',`translate(60 ${y}) rotate(${pitch}) scale(${span} 1)`)
      shadow.setAttribute('transform',`translate(60 131) scale(${1-lift*.018} 1) translate(-60 -131)`)
      const wag=Math.sin(t*(n===1?2:1)-.6)*(n===1?18:8)
      const tail=hop?`M${hip-16} ${y-6}l4 3`:
        `M${hip-29} ${y-(run?29:42)+wag} Q${hip-35} ${y+wag} ${hip} ${y}`
      for(const path of brush) path.setAttribute('d',tail)
      legs.forEach(([outline,leg,toe],i)=>{
        const front=i%2===1,far=i<2,sign=front?1:-1
        const angle=t+(bound?(far&&!hop ? .57 : 0)+(front?0:-.6):(far?Math.PI:0))
        const sweep=Math.cos(angle)
        const reach=sign*sweep*(bound?(sweep>0?24:11):14)
        const fold=Math.max(0,-sign*Math.sin(angle))
        const root=(front?60+19*span:hip)+(far?5:-5)
        const base=y+4+sign*(pitch*.32+depth*5)
        const x=root+reach*(.35+.65*across)
        const foot=123-(far?4:0)-Math.max(0,lift-(bound?3:2)+fold*(bound?11:8)-depth*reach*.35)
        const knee=(root+x)/2-sign*(4+fold*3)
        const d=`M${root} ${base} Q${knee} ${(base+foot)/2-3} ${x} ${foot} h4`
        outline.setAttribute('d',d)
        leg.setAttribute('d',d)
        toe.setAttribute('d',`M${x} ${foot}h4`)
      })
      const nod=pitch*.55+2*Math.sin(t)
      const cx=60+across*(21+span*6),cy=y-24+depth*9+pitch*.35
      head.setAttribute('transform',`translate(${cx} ${cy}) rotate(${nod}) scale(.9) translate(-60 -68)`)
      face.setAttribute('transform',`translate(${across*14} ${depth*4}) scale(${1-.1*across} 1)`)
      ears.forEach(ear=>ear.setAttribute('transform',`rotate(${(hop?19:7)*Math.sin(t-.8)} 35 46)`))
      // A carried object follows the mouth and peeks out beside the
      // cheek in rear view instead of covering the back of the head.
      return {x:60+side*(cx-60+(away?31:7*across)),y:cy+13}
    }
    return {step,rest}
  }
  return {body,mount}
})()
