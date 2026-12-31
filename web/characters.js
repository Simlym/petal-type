'use strict'
// A common chin anchor keeps the neck, shoulders and uniform aligned at every size.
const Characters = (() => {
  // Chin centre in pupils.png, top of cell, left/right hair bounds, long hair depth.
  const heads = [
    [191,248,18,18,338,64],[490,248,30,342,627,13],[782,250,0,650,900,0],[1087,245,30,960,1212,89],
    [185,555,343,15,318,78],[488,557,345,324,630,84],[787,562,342,635,935,12],[1093,559,344,945,1235,10],
    [184,860,642,42,314,0],[484,860,648,360,601,0],[787,858,642,645,925,0],[1092,860,650,963,1212,0],
    [181,1163,942,40,312,0],[479,1163,941,349,606,0],[780,1165,936,660,898,0],[1090,1156,940,966,1210,0],
    [167,303,23,13,309,0],[473,303,27,315,630,0],[764,307,17,631,935,23],[1098,299,30,936,1254,0],
    [174,605,345,14,321,0],[487,605,328,323,633,0],[787,605,337,650,911,0],[1099,605,320,941,1246,0],
    [169,912,622,10,316,0],[477,909,631,323,621,0],[787,908,622,628,937,0],[1098,911,618,955,1236,0],
    [172,1228,935,0,313,0],[481,1222,928,314,641,0],[789,1228,927,643,924,0],[1103,1228,928,951,1245,0]
  ]
  // Sprite coordinates: left/right eye centres, eye radius, mouth top centre and half-width.
  // A missing eye is already smiling shut in the drawing.
  const features = [
    [149,186,228,183,23,191,211,15],[446,185,529,182,23,490,210,15],
    [738,189,821,186,23,781,214,15],[1047,179,1126,178,22,1087,206,15],
    [139,491,224,486,23,185,516,15],[441,491,521,487,23,485,516,15],
    [744,496,829,496,23,789,523,15],[1052,494,1131,494,22,1092,521,15],
    [142,793,225,793,22,185,822,16],[442,793,523,793,22,483,822,16],
    [739,792,825,792,22,783,821,17],[1047,795,1133,793,22,1091,822,17],
    [137,1097,222,1094,22,181,1124,16],[437,1095,519,1094,22,478,1123,17],
    [738,1095,820,1095,21,780,1126,16],[0,0,0,0,0,1091,1117,21],
    [119,219,214,219,27,167,256,18],[426,222,518,221,26,473,256,17],
    [717,226,809,226,27,764,262,17],[1052,218,1142,216,27,1099,254,17],
    [125,518,221,518,27,174,556,18],[437,517,534,514,28,487,556,19],
    [735,515,836,514,27,787,555,22],[1049,513,1146,512,27,1099,553,21],
    [119,822,219,822,27,168,863,21],[425,819,529,819,27,478,858,20],
    [733,817,0,0,27,787,854,22],[1049,818,1147,818,26,1098,860,22],
    [120,1120,223,1120,27,173,1170,25],[431,1114,529,1114,27,482,1162,24],
    [734,1106,838,1105,27,789,1161,29],[1050,1104,1153,1104,28,1103,1162,33]
  ]
  function expression(face) {
    const [lx,ly,rx,ry,r,x,y,w]=features[face]
    const lid=(cx,cy)=>cx?`<g transform="translate(${cx} ${cy}) scale(${r/23})">
      <path d="M-26 -5Q-23 -9 -19 -13C-9 -26 13 -26 21 -12L26 -5Q22 22 0 20Q-22 22 -26 -5"/>
      <path d="M-17 5Q0 -12 17 5" fill="none" stroke="#492626" stroke-width="5" stroke-linecap="round"/>
    </g>`:''
    const h=heads[face][1]-y-(face>=28?22:face>=16?18:14)
    const skin=face<14?'#fbd6c0':face===15||face>=30?'#fcc4a1':'#facdb3'
    return `<g fill="${skin}" stroke="none">
      <g class="schoolLids" opacity="0">${lid(lx,ly)}${lid(rx,ry)}</g>
      <g class="schoolSpeech" opacity="0" transform="translate(${x} ${y}) scale(${w/16} ${h/24})">
        <path d="M-18 1Q-18 -4 0 -3Q18 -4 18 1Q18 27 0 27Q-18 27 -18 1"/>
        <g class="schoolMouth">
          <path d="M-15 2Q0 4 15 2Q13 23 0 23Q-13 23 -15 2Z" fill="#ab3e41" stroke="#712b25" stroke-width="2"/>
          <path d="M-11 14Q0 7 11 14Q0 30 -11 14" fill="#ff948d"/>
        </g>
      </g>
    </g>`
  }
  const palettes = [
    ['#595678','#32314e','#25223f'],['#83dfc9','#39ad98','#21756b'],
    ['#ffa9bc','#ed6c90','#b44168'],['#91ceff','#589ce5','#3965af'],
    ['#ffe68c','#ffbf44','#d18729'],['#dcd0ff','#9b83e1','#614baf'],
    ['#ffd1ac','#ff905e','#c4503a'],['#fffef8','#fff1d6','#caa57f'],
    ['#cbeb95','#80bc5b','#487a39'],['#f38889','#db414b','#9e2b3d']
  ]
  let serial=0
  function head(p,live=false) {
    const face=Number.isInteger(p.avatar) && heads[p.avatar] ? p.avatar : p.face
    const [x,y,top,left,right,depth]=heads[face]
    const extra=face>=16
    const scale=extra?Math.min(.27,75/(y-top)):.31
    // Keep braids beside the shoulders, remove the baked-in shirt below the jaw.
    const side=depth>20?94:64
    const mask=`polygon(${left}px ${top}px,${right}px ${top}px,${right}px ${y+depth}px,
      ${x+side}px ${y+depth}px,${x+side}px ${y+depth*.45}px,${x+24}px ${y}px,
      ${x-24}px ${y}px,${x-side}px ${y+depth*.45}px,${x-side}px ${y+depth}px,${left}px ${y+depth}px)`
    const accessory=Classics.clip(p.clip)
    return `<g class="schoolHead" style="--blink-delay:-${(face*719+serial*397)%3600}ms">
      ${p.design?Faces.draw(p.design):`<g transform="translate(50 76) scale(${scale}) translate(${-x} ${-y})">
        <image href="art/${extra?'faces':'pupils'}.png" width="1254" height="1254" style="clip-path:${mask}"/>
        ${live?expression(face):''}
      </g>`}
      ${Atelier.headpiece(p.clip)}${Dresses.crown(p.clip)}
      ${accessory?`<g transform="translate(${face===0?'33 35':'28 31'}) rotate(-25) scale(.61)" stroke="#813c52" stroke-width=".9">${accessory}</g>`:''}
    </g>`
  }

  const wearsBow=p=>p.face<8 || p.face===14 || (p.face>=16 && p.face<=21) || p.face===28 || p.face===29
  function bottomFor(p){
    if(Number.isInteger(p.bottom)&&p.bottom>=1&&p.bottom<=12)return p.bottom
    return p.face===14 || p.face===15 || p.face>=28?3:wearsBow(p)?1:2
  }
  function draw(p,full=false,detail='') {
    const id='fabric'+serial++
    const outfit=Number.isInteger(p.outfit) && palettes[p.outfit] ? p.outfit : 0
    const dress=['cut','bottom','shoes','sole'].includes(detail)?null:Dresses.get(p.dress)
    const sample=detail==='dress'
    const [light,mid,dark]=dress?.tone||palettes[outfit]
    const fabric=`url(#${id})`
    const bow=wearsBow(p)
    const bottom=dress?0:bottomFor(p)
    const trim=Number.isInteger(p.trim)?palettes[p.trim-1]:null
    const [hemLight,lower,hemDark]=trim||(bottom===5?['#80a9d3','#486c99','#344c75']:bottom===4?palettes[outfit]:palettes[0])
    const hem='url(#'+id+'hem)'
    const shoe=['#69424a','#fffaf0','#ee7589','#527abd','#479480','#ffb447','#aa7ade','#ca3747','#25293c','#83cde9'][Number.isInteger(p.shoes)?p.shoes:0] || '#69424a'
    const sole=Number.isInteger(p.sole)&&p.sole>=0&&p.sole<=8?p.sole:0
    const leather='url(#'+id+'shoe)'
    const crop={dress:'5 75 90 67',cut:'8 74 84 44',bottom:'15 102 70 40',shoes:'23 126 54 24',sole:'23 126 54 24',bag:'16 78 68 50',neck:'21 73 58 36'}[detail]
    const gown=dress&&full?Dresses.skirt(p.dress,fabric):null
    const torso=dress?Dresses.bodice(p.dress,fabric,p.neck):Atelier.top(p,fabric,dark,light)||Classics.top(p,fabric,dark,light,bow)
    const contrast=dress?[7,9].includes(p.dress):[4,7,12,13].includes(p.cut)
    const sleeve=contrast?'#fff9ed':'url(#'+id+'sleeve)'
    const cuff=dress?dress.trim:p.cut===12?'#343856':p.cut===14?'#263654':p.cut===9?light:dark
    const edge=contrast?'#a46868':dark
    const sporty=!dress&&[5,8,14].includes(p.cut)
    // Keep the bent elbow continuous behind the shirt. Only the hand pivots
    // above the hair, with its base tucked under the cuff at (13, 78).
    const greeting=(full&&!crop)||detail==='desk'
    const puff=dress?!dress.long:[3,6,11,13].includes(p.cut)
    const waveSleeve=greeting?`<g class="raisedSleeve"><g id="${id}arm" stroke="${edge}">
      ${puff?`<path fill="#ffdab5" stroke="#954e42" d="M9 77Q9 101 20 98L29 94L24 86L18 89L17 77Z"/>
        <path fill="${sleeve}" d="M39 83Q31 76 21 86Q19 91 25 97Q35 100 39 90Z"/>
        <path fill="${fabric}" d="M20 86Q20 93 25 97L28 95Q23 90 23 84Z"/>
        <path stroke="${dress?dress.trim:'#f7c5af'}" fill="none" d="M26 86Q28 91 32 91"/>`:
        `<path fill="${sleeve}" d="M38 82Q32 79 20 88Q18 85 18 78L8 79C9 99 14 103 25 98L38 92Z"/>
        <path fill="#652748" opacity=".12" stroke="none" d="M11 91Q15 99 24 95L34 89L34 93L25 97Q14 103 11 91Z"/>
        <path fill="none" opacity=".55" d="M20 88L18 92"/>
        ${sporty?'<path fill="none" stroke="#fff8de" stroke-width="2" d="M32 84L22 90"/>':''}`}
    </g></g>`:''
    const waveHand=greeting?`<g class="schoolGreeting" stroke="${edge}">
      <clipPath id="${id}front"><path d="M0 69H20V89L24 102H0Z"/></clipPath>
      <use href="#${id}arm" clip-path="url(#${id}front)"/>
      <g class="schoolWrist">
        <path fill="#ffdab5" stroke="#954e42" d="M10 78L9 76C6 73 6 66 8 66Q9 65 10 67Q11 62 14 66Q17 64 17 71Q21 67 20 72Q20 74 16 77L16 78"/>
        <path fill="none" stroke="#e79a78" stroke-width=".65" d="M16 71Q14 71 14 73"/>
      </g>
      ${puff?`<path fill="${fabric}" d="M8 77Q12 75 18 76L18 80Q13 79 8 81Z"/><circle cx="14" cy="78" r="1.8" fill="#ffde88"/>`:`<path fill="${cuff}" d="M7 77Q12 75 18 76L19 81Q13 80 8 82Z"/>
        <path fill="none" stroke="${sporty?'#ffcb65':'#fff3dc'}" stroke-width="1.15" d="M8 79.5Q13 77.6 18 78.5"/>`}
    </g>`:''
    function arm(){
      return `<g class="shoulder" stroke="${edge}">
        <g class="forearm">
          ${sample?'':'<path fill="#ffdab5" stroke="#954e42" d="M20 97L15 106C10 112 15 117 19 115Q22 114 22 112Q26 110 24 108L23 108L28 99Z"/>'}
          ${puff?'':`<path fill="${sleeve}" d="M18 95Q15 99 14 105Q17 109 24 110L30 98Z"/>
          <path fill="${cuff}" d="M15 102Q19 106 25 106L24 110Q17 110 13 105Z"/>
          <path fill="none" stroke="${sporty?'#ffcb65':'#fff3dc'}" stroke-width="1.1" d="M15 104Q19 107 24 108"/>`}
        </g>
        ${puff?`<path fill="${sleeve}" d="M36 84C25 75 16 91 17 97Q20 103 28 102L37 93Z"/><path fill="${fabric}" d="M17 95Q21 100 29 99L28 103Q19 103 16 98Z"/><path stroke="${dress?dress.trim:'#f7c5af'}" fill="none" d="M25 87Q21 91 22 95"/>`:
        `<path fill="${sleeve}" d="M36 85Q28 76 18 95Q14 103 24 104Q29 104 37 91Q39 88 36 85Z"/>
        <path fill="${sleeve}" stroke="none" d="M18 96L16 101Q19 104 25 105L29 99Z"/>
        ${sporty?'<path fill="none" stroke="#fff8de" stroke-width="2.4" d="M31 83Q26 84 19 98"/>':''}`}
        </g>`
    }
    const shoes=`<g class="ankle">
      ${sole<6?Classics.shoes(sole,leather):sole===8?`<path fill="${shoe}" d="M34 133Q40 135 47 133L48 144H28Q27 140 34 138Z"/><path fill="#fff6dd" d="M28 142Q35 145 48 143V147Q37 149 28 146Q26 144 28 142Z"/>
      <path stroke="#fff" stroke-width="1.4" d="M34 137L40 139M33 139L38 141"/><path stroke="#ffbf4d" stroke-width="2" d="M42 141L46 137"/>`:
      `<path fill="${leather}" d="M35 138Q40 141 46 138Q49 142 47 146Q37 149 29 146Q27 140 35 138Z"/>
      <path d="M31 144Q36 146 45 144" stroke="#e8b299" fill="none"/>
      <path fill="#432c42" d="M29 145Q37 148 47 145V147Q38 149 29 147Z"/>
      <path fill="${shoe}" d="M35 136Q40 138 46 136L47 138Q40 141 34 138Z"/><circle cx="35" cy="138" r="1.65" fill="#ffdb80"/>
      ${sole===7?`<g transform="translate(35 138) scale(.34)">${Atelier.berry}</g>`:''}
      <path d="M31 143Q32 141 35 141" stroke="white" fill="none" opacity=".7"/>`}
      </g>`
    const footOnly=detail==='sole'||detail==='shoes'
    const garment=footOnly?{}:Classics.trousers(bottom,hem,hemDark,hemLight,sole===2&&detail!=='bottom')
    const skirt=gown?.layers||Atelier.skirt(bottom,hem,hemDark,hemLight)||Classics.skirt(bottom,hem,hemDark,hemLight)
    // Joint at y=124. Hide covered skin and socks under trousers to avoid edge leaks.
    const skin=footOnly?'':'<path fill="#ffcead" d="M36 117H47L46 141H36Z"/>'
    const stocking=garment.shin?'':skin+Classics.socks(sole,shoe)
    const leg=`<g class="stride">
      ${garment.thigh||''}
      <g class="knee">
        ${detail==='bottom'?'':stocking}
        ${garment.shin||''}
        ${detail==='bottom'?'':shoes}
      </g>
      ${garment.shorts||''}
    </g>`
    const mirror='translate(100 0) scale(-1 1)'
    const upper=!footOnly&&detail!=='bottom'
    return `<svg class="${crop?'sample':full?'figure':'portrait'}" viewBox="${crop || (full?'-8 -3 116 156':'-5 -3 110 112')}" stroke-linejoin="round" stroke-linecap="round">
      <defs><linearGradient id="${id}" x1="0" x2="0.28" y1="0" y2="1">
        <stop stop-color="${light}"/><stop offset=".64" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/>
      </linearGradient>
      ${contrast?'':`<linearGradient id="${id}sleeve" href="#${id}" gradientUnits="userSpaceOnUse" x1="20" y1="81" x2="25" y2="109"/>`}
      ${full?`<linearGradient id="${id}shoe" x2=".2" y2="1">
        <stop stop-color="${shoe}"/><stop offset=".55" stop-color="${shoe}"/><stop offset="1" stop-color="${shoe}" style="stop-color:color-mix(in srgb,${shoe} 68%,#391f3a)"/>
      </linearGradient><linearGradient id="${id}hem" gradientUnits="userSpaceOnUse" x1="46" y1="106" x2="50" y2="135"><stop stop-color="${hemDark}"/><stop offset=".45" stop-color="${lower}"/><stop offset="1" stop-color="${hemLight}"/></linearGradient>`:''}</defs>
      ${full&&!crop?`<ellipse class="shoeShadow" cx="50" cy="147" rx="26" ry="3.4" fill="#60412e42"/>`:''}
      <g class="schoolBody" stroke="#573341" stroke-width=".85">
        ${full&&(!crop||!upper||sample)?`<g class="schoolLegs">
          ${sample?'':`<g class="near">${leg}</g><g class="far" transform="${mirror}">${leg}</g>`}
          ${footOnly?'':skirt?`<g class="skirt${dress?' gown':''}" fill="${hem}" stroke="${hemDark}">${skirt}</g>`:`<path fill="${hem}" stroke="none" d="M32 107H68V115Q50 118 32 115Z"/>`}
        </g>`:''}
        ${upper?`<g class="chest" style="--cloth:${sleeve};--band:${cuff};--seam:${edge};--lower:${puff?'#ffdab5':sleeve}">
          <g class="near schoolArm">${arm()}</g><g class="far" transform="${mirror}">${arm()}</g>
          ${waveSleeve}
          ${sample?'':'<path d="M43 70H57V86L50 91L43 86Z" fill="#ffc59f"/>'}
          ${torso}${gown?.belt||''}
          ${!crop||detail==='bag'?(p.bag===6?Atelier.purse():Classics.bag(p.bag)):''}
          ${!crop||detail==='neck'?Classics.neck(p.neck):''}
          ${crop?'':head(p,true)}
          ${waveHand}
        </g>`:''}
      </g>
    </svg>`
  }
  // Classic portraits only have a front view. Match their silhouette to
  // the layered hairstyles used by the avatar editor.
  function rearHead(p) {
    const face=Number.isInteger(p.avatar) && heads[p.avatar] ? p.avatar : p.face
    const hair=[0,4,1,2,2,7,3,4,8,10,9,11,9,18,1,11,4,3,5,1,7,2,8,11,9,10,18,12,2,1,11,18][face] ?? 8
    const design=p.design || {hair,tone:[5,7,10,12].includes(face)?1:face===15?7:[9,0,1,8][face%4]}
    const clip=Classics.clip(p.clip)
    const pin=clip || (!p.design && [2,3,6,8,16,20,23,28].includes(face)
      ? '<path d="M-13 0H13" stroke="#ffdd84" stroke-width="7" stroke-linecap="round"/><path d="M0 -10L3 -3L11 -2L5 3L7 11L0 7L-7 11L-5 3L-11 -2L-3 -3Z" fill="#ff989a"/>':'')
    return `<g class="readingHead">
      ${Faces.draw(design,'rear')}
      ${pin?`<g transform="translate(72 30) rotate(25) scale(.7)" stroke="#844638">${pin}</g>`:''}
      ${!p.design && face===0?[23,77].map(x=>`<g transform="translate(${x} 23)" fill="#ed829c" stroke="#9a4057">
        <path d="M0 0Q-10 -11 -9 0T0 0Q10 -11 9 0T0 0Z"/><circle r="3" fill="#ffb2ba"/></g>`).join(''):''}
      </g>`
  }
  function reading(p) {
    const [light,mid,dark]=Dresses.get(p.dress)?.tone || palettes[p.outfit] || palettes[0]
    const id='chair'+serial++
    return `<svg class="reading" viewBox="0 0 100 142" aria-hidden="true" stroke="#643922" stroke-linejoin="round">
      <defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="#ffda92"/><stop offset=".45" stop-color="#d68a46"/><stop offset="1" stop-color="#99542c"/></linearGradient></defs>
      <ellipse cx="50" cy="134" rx="35" ry="5" fill="#69351544" stroke="none"/>
      <path d="M25 105L22 133H28L33 105M75 105L78 133H72L67 105" fill="url(#${id})"/>
      <rect x="20" y="100" width="60" height="12" rx="5" fill="url(#${id})"/>
      <path d="M28 71L18 58Q7 58 10 72L20 86H80L90 72Q93 58 82 58L72 71" fill="${mid}"/>
      <path d="M25 104L27 74Q50 53 73 74L75 104Z" fill="${mid}" stroke="${dark}"/>
      <path d="M29 72L50 87L71 72" stroke="${light}" stroke-width="4" fill="none"/>
      ${rearHead(p)}
      <path d="M22 112L19 88Q50 80 81 88L78 112H73V99H27V112Z" fill="url(#${id})"/>
      <path d="M24 90Q50 84 76 90" fill="none" stroke="#ffdd9b" stroke-width="2"/>
      <circle cx="26" cy="94" r="1.5"/><circle cx="74" cy="94" r="1.5"/>
    </svg>`
  }
  function thumbnail(avatar,clip=0,design=null) {
    return `<svg viewBox="-6 -4 112 99" stroke="none">${head({avatar,clip,design})}</svg>`
  }
  // Only build the extra limbs for actors actually reacting. Keep the original
  // arms (including any held props) intact for the next pose.
  const reactions={clap:'鼓掌',cheer:'欢呼',think:'思考',thanks:'感谢'}
  function react(host,mood,delay=0) {
    const svg=host?.querySelector('svg.figure,svg.portrait')
    const chest=svg?.querySelector('.chest')
    if(!chest || svg.dataset.reaction===mood) return
    chest.querySelector('.gesture')?.remove()
    delete svg.dataset.reaction
    svg.style.removeProperty('--reply-lag')
    if(!Object.hasOwn(reactions,mood)) return
    svg.dataset.reaction=mood
    svg.style.setProperty('--reply-lag',delay+'ms')
    const cheer=mood==='cheer', think=mood==='think', clap=mood==='clap'
    const hand=cheer || think?
      '<path d="M-4 2Q-8 -1 -6 -6Q-6 -9 -3 -8Q-2 -11 1 -9Q5 -10 6 -6Q9 -3 5 1L4 3Z"/><path d="M6 -5Q0 -7 1 -3L4 -2" fill="none"/>':
      '<path d="M-4 2Q-8 -1 -6 -9Q-6 -12 -4 -11Q-3 -15 -1 -13Q1 -15 2 -12Q5 -13 5 -6Q9 -9 7 -4L4 2Z"/><path d="M5 -6L3 -3M-3 -11V-7M0 -12V-8" fill="none" stroke="#d78d6d"/>'
    // Local coordinates for one arm. The two forearms rotate at the elbows,
    // keeping the wrists connected even at the widest point of a clap.
    const limb=cheer?
      '<path d="M35 84Q28 79 18 77L12 88Q22 98 34 94Z"/><g class="gestureElbow" style="transform-origin:17px 84px"><path class="gestureLower" d="M23 84Q17 95 11 84L5 65L16 63Z"/><g transform="translate(10 65) rotate(-16)">':
      '<path d="M33 82Q23 79 21 94Q20 105 33 101L39 90Z"/><g class="gestureElbow" style="transform-origin:28px 97px"><path class="gestureLower" d="M24 93Q23 105 33 102L47 92L40 83Z"/><g transform="translate(43 87) rotate(20)">'
    const arm=limb+'<g fill="#ffdab5" stroke="#944936">'+hand+'</g><path d="M-6 0Q0 2 6 0V4Q0 6 -6 4Z" fill="var(--band)"/></g></g>'
    const star='<path d="M0 -10Q1 -2 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -2 0 -10Z" fill="#ffdf38" stroke="#be6515" stroke-width="1.2"/>'
    const heart='<path d="M0 7C-17 -3 -5 -12 0 -6C6 -12 16 -3 0 7Z" fill="#ff6686" stroke="#ae3151"/><path d="M-5 -4L-4 -5" stroke="white" stroke-width="1.8"/>'
    const accent=think?
      '<g transform="translate(88 20)" fill="#fffbe7" stroke="#866040"><circle r="10"/><circle cx="-6" cy="13" r="2.6"/><path d="M-3 -3C-3 -8 5 -7 3 -2Q0 0 0 2M0 5V5.1" fill="none" stroke-width="2.4"/></g>':
      clap?'<path d="M37 78L33 73M63 78L67 73M50 79V75" stroke="#ffac16" stroke-width="2.5"/>':
      '<g transform="translate(8 26) rotate(-17)">'+(cheer?star:heart)+'</g><g transform="translate(91 13) scale(.8) rotate(15)">'+(cheer?star:heart)+'</g>'
    chest.insertAdjacentHTML('beforeend',`<g class="gesture" aria-hidden="true" pointer-events="none" stroke="var(--seam)" fill="var(--cloth)">
      <g class="gestureArm">${arm}</g>
      ${think?'':'<g transform="translate(100 0) scale(-1 1)"><g class="gestureArm">'+arm+'</g></g>'}
      <g class="gestureMark">${accent}</g>
    </g>`)
  }
  return {react,reactions,draw,reading,rearHead,thumbnail,bottomFor,colors:palettes.map(row=>row[1])}
})()
