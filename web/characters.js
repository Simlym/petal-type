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
    const accessory=[
      '',
      '<path fill="#ff8da0" d="M0 -5C-7 -14 -12 -3 -6 0C-13 7 -2 11 0 5C4 12 13 5 6 0C13 -5 5 -13 0 -5Z"/><circle r="3" fill="#ffec87"/>',
      '<path fill="#ffdb66" d="M0 -10L3 -3L10 -3L5 2L6 9L0 6L-6 9L-5 2L-10 -3L-3 -3Z"/>',
      '<path fill="#f46a86" d="M0 -2Q-12 -12 -11 -3L-10 4Q-10 9 0 3Q11 9 11 4L11 -4Q11 -11 0 -2Z"/><path d="M-7 -2L0 1L7 -2" fill="none"/><circle r="3" fill="#ffbbaf"/>',
      '<path fill="#ffca43" d="M-10 5L-12 -7L-5 -2L0 -10L5 -2L12 -7L10 5Z"/><circle r="2.6" fill="#ff578c"/>',
      '<path fill="#ff7792" d="M0 9C-22 -3 -7 -15 0 -6C7 -15 22 -3 0 9Z"/>',
      '<path fill="#8cdd80" d="M0 7Q-18 4 -12 -8Q1 -7 0 7Q-2 -6 12 -9Q16 6 0 7Z"/>',
      '<path fill="#ffe8d3" d="M-7 1C-19 -20 -5 -22 -2 -3H2C4 -22 18 -20 7 1Q12 12 0 12Q-12 12 -7 1Z"/><path d="M-4 4h1m6 0h1" stroke-width="2"/>',
      '<path fill="#7dd3ff" d="M-11 -8Q-6 -11 0 -1Q7 -12 11 -8Q14 0 8 2Q12 12 0 6Q-12 12 -8 2Q-14 0 -11 -8Z"/><path d="M0 -4V6" stroke-width="2"/>'
    ][Number.isInteger(p.clip)?p.clip:0]
    return `<g class="schoolHead" style="--blink-delay:-${(face*719+serial*397)%3600}ms">
      ${p.design?Faces.draw(p.design):`<g transform="translate(50 76) scale(${scale}) translate(${-x} ${-y})">
        <image href="art/${extra?'faces':'pupils'}.png" width="1254" height="1254" style="clip-path:${mask}"/>
        ${live?expression(face):''}
      </g>`}
      ${accessory?`<g transform="translate(${face===0?'33 35':'28 31'}) rotate(-25) scale(.61)" stroke="#813c52" stroke-width=".9">${accessory}</g>`:''}
    </g>`
  }

  function shirt(style,dark,light) {
    const neck='<path fill="#fff7eb" stroke="#ae6860" d="M42 79Q50 91 58 79L62 81Q50 98 38 81Z"/>'
    switch(style) {
      case 7:return neck+'<path fill="#fff6e2" d="M38 80L50 97L62 80L56 78L50 85L43 78Z"/><path fill="#ffe9ba" d="M34 98L42 91L50 98L58 91L66 98L58 105L50 98L42 105Z"/>'
      case 8:return neck+'<path fill="#fff6d6" d="M32 83Q50 100 68 83L69 89Q50 106 31 89Z"/><path d="M50 88L52 94H59L54 98L56 105L50 101L44 105L46 98L41 94H48Z" fill="#ffcc39"/>'
      case 9:return neck+'<path d="M50 86V112M35 96H44V103H35ZM56 96H65V103H56Z" stroke="#fff" fill="none" stroke-width="1.5"/><path fill="#faf5df" d="M33 82L40 80L48 93L37 89ZM67 82L60 80L52 93L63 89Z"/>'
      case 10:return neck+'<path fill="#fff4cb" d="M42 79L50 86L58 79L61 83L50 92L39 83Z"/><path d="M45 100L59 95V101L45 106Z" fill="#fff5cc"/><circle cx="42" cy="102" r="4" fill="#fff"/><circle cx="60" cy="97" r="4" fill="#fff"/>'
      case 11:return neck+'<path fill="white" d="M44 95Q38 81 47 87L50 94L54 86Q62 82 56 95Q66 108 50 108Q34 108 44 95Z"/><path d="M46 100h1m6 0h1" stroke-width="2"/>'
      case 1: return neck+`<path stroke="${dark}" fill="#fff8e8" d="M42 78L50 85L58 78L69 84L64 92L50 97L36 92L31 84Z"/><path fill="none" stroke="${dark}" stroke-width="1.5" d="M34 85L38 90L50 94L62 90L66 85"/><path fill="#eb4c60" d="M47 94L50 92L53 94L57 105L50 102L43 105Z"/>`
      case 2: return neck+`<path stroke="${dark}" fill="${light}" d="M41 79Q22 73 30 89Q34 94 50 89Q66 94 70 89Q78 73 59 79Q50 94 41 79Z"/><path stroke="white" stroke-width="1.6" d="M44 89V96M56 89V96"/><path stroke="${dark}" fill="${light}" d="M42 99H58L64 106Q50 110 36 106Z"/>`
      case 3: return neck+'<path fill="#fffdf0" stroke="none" d="M32 92H68V96H32ZM31 100H69V104H31Z"/><path fill="#f45864" d="M50 105Q33 94 44 92Q48 91 50 95Q54 89 58 93Q64 97 50 105Z"/>'
      case 4: return neck+`<path fill="#466797" stroke="#213864" d="M34 83L39 81L43 93H57L61 81L66 83L63 94L69 112Q50 116 31 112L37 94Z"/><g fill="#ffe07b"><circle cx="41" cy="95" r="1.6"/><circle cx="59" cy="95" r="1.6"/></g><path fill="#6997c2" stroke="#29486d" d="M43 98H57V105L50 108L43 105Z"/>`
      case 5: return neck+`<path fill="white" stroke="none" d="M31 88L50 97L69 88V93L50 102L31 93Z"/><path stroke="${dark}" stroke-width="1.5" d="M50 85V113"/><circle fill="#ffe799" cx="50" cy="90" r="2"/>`
      case 6: return neck+`<path fill="#fff5df" stroke="${dark}" d="M42 78Q50 87 58 78Q69 82 59 89Q52 92 50 86Q48 92 41 89Q31 82 42 78Z"/><g fill="#ffe4bc"><circle cx="41" cy="95" r="3"/><circle cx="59" cy="95" r="3"/><ellipse cx="50" cy="101" rx="11" ry="8"/></g><path d="M45 100h1m8 0h1" stroke-width="2"/><ellipse fill="#7c3e36" cx="50" cy="103" rx="1.5" ry="1"/>`
      default: return ''
    }
  }
  function draw(p,full=false,detail='') {
    const id='fabric'+serial++
    const outfit=Number.isInteger(p.outfit) && palettes[p.outfit] ? p.outfit : 0
    const [light,mid,dark]=palettes[outfit]
    const fabric=`url(#${id})`
    const bow=p.face<8 || p.face===14 || (p.face>=16 && p.face<=21) || p.face===28 || p.face===29
    const adult=p.face===14 || p.face===15 || p.face>=28
    const top=shirt(p.cut,dark,light)
    const bottom=[1,2,3,4,5,6,7,8,9].includes(p.bottom)?p.bottom:adult?3:bow?1:2
    const trim=Number.isInteger(p.trim)?palettes[p.trim-1]?.[1]:null
    const lower=trim||'#3b3858'
    const shoe=['#69424a','#fffaf0','#ee7589','#527abd','#479480','#ffb447','#aa7ade','#ca3747','#25293c','#83cde9'][Number.isInteger(p.shoes)?p.shoes:0] || '#69424a'
    const extra=Number.isInteger(p.sole)?[
      '', '<path d="M29 145H47M35 140L40 141M33 142L38 143" stroke="white" stroke-width="1.5"/>',
      `<path fill="${shoe}" d="M34 130H47V141H34Z"/><path stroke="#ffefcc" stroke-width="3" d="M34 130H47"/>`,
      `<path d="M34 137Q39 135 46 140" stroke="${shoe}" stroke-width="3"/><circle cx="35" cy="138" r="2" fill="#ffca39"/>`,
      '<path d="M38 142Q29 133 38 134Q45 130 45 135L43 142Z" fill="#fff4ed"/><path d="M38 138h1m3 0h1"/>',
      `<path fill="${shoe}" d="M34 135H47V143H34Z"/><path stroke="white" d="M29 145H47M34 137H41M34 140H41"/>`
    ][p.sole]:''
    const waving=`<g class="schoolGreeting" stroke="${dark}">
      <path d="M33 84Q29 83 18 90L19 101Q28 101 34 94" fill="${fabric}"/>
      <g class="schoolWrist">
        <path fill="#ffd4ae" stroke="#914e38" d="M11 81C7 77 6 67 10 67Q15 64 18 74Q22 70 22 74Q22 79 19 81Z"/>
        <path fill="${fabric}" d="M10 81L20 78L25 94Q26 101 19 101Q13 101 13 96Z"/>
        <path d="M11 84L21 81" stroke="#fff5de" stroke-width="2"/>
      </g>
    </g>`
    const arm=`<g stroke="#733e36" stroke-width=".8">
      <path fill="#ffd4ae" d="M18 103Q11 108 13 113Q17 119 22 114Q25 111 23 108L23 105Z"/>
      <path fill="${fabric}" stroke="${dark}" d="M36 85Q31 80 25 87Q19 94 15 104Q16 108 24 110L36 94Z"/>
      <path stroke="#fff6da" stroke-width="2" fill="none" d="M17 101Q19 104 26 106"/>
    </g>`
    const leg=`<path fill="#ffcead" d="M36 115H48L46 141H36Z"/>
      <path fill="#fffaf0" d="M35 127Q41 129 47 127L46 141H35Z"/>
      <path fill="${shoe}" d="M35 138Q40 141 46 138Q49 142 47 146Q37 149 29 146Q27 140 35 138Z"/>
      <path d="M31 144Q36 146 45 144" stroke="#e8b299" fill="none"/>${extra||''}`
    const crop={cut:'9 76 82 40',bottom:'20 110 60 30',shoes:'22 128 56 22',sole:'22 128 56 22',bag:'16 78 68 50',neck:'21 73 58 34'}[detail]
    return `<svg class="${crop?'sample':full?'figure':'portrait'}" viewBox="${crop || (full?'-8 -3 116 156':'-5 -3 110 112')}" stroke-linejoin="round">
      <defs><linearGradient id="${id}" x1="0" x2="0.28" y1="0" y2="1">
        <stop stop-color="${light}"/><stop offset=".64" stop-color="${mid}"/><stop offset="1" stop-color="${dark}"/>
      </linearGradient></defs>
      ${full?`<ellipse class="shoeShadow" cx="50" cy="147" rx="26" ry="3.4" fill="#60412e42"/>`:''}
      <g class="schoolBody" stroke="#573341" stroke-width=".85">
        ${full?`<g class="schoolLegs"><g class="stride">${leg}</g><g transform="translate(100 0) scale(-1 1)"><g class="stride">${leg}</g></g>
          <g fill="${lower}">
          ${bottom===6?'<path d="M31 106H69L69 137H53L50 117L47 137H31Z"/><path d="M34 113V136M66 113V136" stroke="white" stroke-width="2"/>':
          bottom===7?'<path d="M32 106H68L73 128H52L50 117L48 128H27Z"/><path fill="#ead9b9" d="M31 116H41V123H31ZM59 116H69V123H59Z"/>':
          bottom===8?'<path d="M32 106H68L79 127Q73 133 66 129Q58 134 50 130Q42 134 34 129Q27 133 21 127Z"/><path stroke="#ffedde" stroke-width="2" fill="none" d="M27 121Q50 127 73 121"/>':
          bottom===9?'<path d="M33 107H67L74 127Q50 132 26 127Z"/><path fill="none" stroke="#fff5df" opacity=".7" stroke-width="1.6" d="M30 117H70M28 123H72M40 112L37 127M50 112V128M60 112L63 127"/>':
          bottom===3?'<path d="M32 106H68L67 139H52L50 116L48 139H33Z"/>':
          bottom===4?`<path fill="${trim||fabric}" d="M33 107H67L76 127Q50 133 24 127Z"/><path fill="none" stroke="#fff5db" stroke-width="2" d="M27 124Q50 129 73 124"/>`:
          bottom===5?`<path fill="${trim||'#486c99'}" d="M32 106H68L68 136H52L50 117L48 136H32Z"/><path stroke="#95c8fa" stroke-width="4" d="M33 134H47M53 134H67"/>`:
          bottom===1?'<path d="M33 106H67L73 124Q50 130 27 124Z"/><path stroke="#79759a" d="M39 111L36 124M50 112V125M61 111L64 124"/>':
          '<path d="M32 107H68L69 124Q62 127 53 125L50 117L47 125Q38 127 31 124Z"/>'}</g></g>`:''}
        <g class="schoolArm">${arm}</g><g transform="translate(100 0) scale(-1 1)">${arm}</g>
        <path d="M43 70H57V86L50 91L43 86Z" fill="#ffc59f"/>
        <path fill="${fabric}" stroke="${dark}" d="M43 79Q33 80 29 86L32 95L29 111Q48 116 71 111L68 95L71 86Q67 81 57 79L50 85Z"/>
        <path d="M31 108Q50 112 69 108" stroke="${light}" stroke-width="1.3" fill="none"/>
        ${top || `<path fill="#fffcf1" stroke="#996269" stroke-width=".6" d="M43 78L50 85L57 78L64 81Q62 88 55 90L50 86L45 90Q38 88 36 81Z"/>
        ${bow?'<path fill="#e7434a" stroke="#932b38" d="M50 86Q38 79 40 87L41 92Q43 94 50 89Q59 95 59 90L60 85Q60 80 50 86Z"/><circle fill="#ff7962" cx="50" cy="87" r="2.4"/>':
        '<path fill="#e7474b" stroke="#9c2c40" d="M46 86L50 84L54 86L52 90L54 99L50 103L46 99L48 90Z"/>'}
        <path fill="#fff6dc" stroke="${dark}" d="M57 95H65V101L61 103L57 101Z"/>
        <path stroke="${mid}" d="M58 97H64"/>`}
        ${!crop||detail==='bag'?bag(p):''}
        ${!crop||detail==='neck'?neckwear(p):''}
        ${crop?'':head(p,true)}
        ${full?waving:''}
      </g>
    </svg>`
  }
  function bag(p) {
    const c=Number.isInteger(p.bag)&&['','#f68ea5','#ffbf49','#69b6ec','#7ed6b7','#ae95eb'][p.bag]
    if(!c)return ''
    return `<path d="M34 84L65 111" stroke="#5e3848" stroke-width="4"/><path d="M34 84L65 111" stroke="${c}" stroke-width="2.6"/>
      <rect x="54" y="102" width="22" height="18" rx="${p.bag%2?8:3}" fill="${c}"/>
      <path fill="#fff9e2" d="M55 106Q65 116 75 106Q73 103 65 103Q57 103 55 106Z"/><circle cx="65" cy="111" r="2" fill="#ffd759"/>`
  }
  function neckwear(p) {
    return Number.isInteger(p.neck)&&[
      '', '<path fill="#dc4457" d="M37 79L50 86L63 79L58 89L54 91L61 103L50 96L42 101L47 91L40 89Z"/>',
      '<path fill="#fbb952" d="M33 81Q50 87 67 81L65 91L60 92L64 106L56 107L52 92L34 90Z"/><path stroke="white" stroke-width="2" fill="none" d="M34 86Q50 90 66 86M56 101L62 100"/>',
      '<path fill="#9968db" d="M50 85Q27 69 36 94L50 90Q72 101 64 81Z"/><circle fill="#ffe486" cx="50" cy="87" r="4"/>',
      '<path stroke="#ffc458" stroke-width="2" fill="none" d="M38 81L50 99L62 81"/><circle fill="#ffce55" cx="50" cy="100" r="5"/><path d="M50 97V103" stroke="white" stroke-width="2"/>'
    ][p.neck]||''
  }
  function thumbnail(avatar,clip=0,design=null) {
    return `<svg viewBox="-6 -4 112 99" stroke="none">${head({avatar,clip,design})}</svg>`
  }
  return {draw,thumbnail,colors:palettes.map(row=>row[1])}
})()
