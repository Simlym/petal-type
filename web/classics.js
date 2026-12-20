'use strict'
// Clothing in the original save order. Geometry is shared by thumbnails and live figures.
const Classics=(()=>{
  const cream='#fff8e7', gold='#ffcf62', ink='#573341', blue='#355479'
  const path=(d,fill,stroke='none',w=.7)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
  const line=(d,c,w=1)=>path(d,'none',c,w)
  const dot=(x,y,r,c,b='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${b}" stroke-width=".55"/>`
  const at=(x,y,s,art)=>`<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`
  const pair=s=>s+'<g transform="translate(100 0) scale(-1 1)">'+s+'</g>'
  const seam=d=>`<path fill="none" stroke="#fff4cb" stroke-width=".65" stroke-dasharray="1.3 1.1" d="${d}"/>`
  const star=path('M0 -8L2.6 -3L8 -2L4 2L5 8L0 5L-5 8L-4 2L-8 -2L-2.6 -3Z',gold,'#a65433')+
    path('M0 -6L0 0L-5 -1L-2 -2Z',cream)+path('M0 0L4 6L0 4L-4 6Z','#ea8a40')
  const heart=path('M0 8C-17 -2 -6 -12 0 -5C6 -12 17 -2 0 8Z','#f35e78','#a83350')+line('M-5 -2Q-5 -5-3 -4','#ffddd3',2)
  const bow=(c,b)=>path('M-2 0L-8 10L-3 9L-1 12L1 3L5 11L7 8L11 9L3 0Z',c,b)+
    path('M0 -2Q-14 -12-12 -1Q-13 10 0 2Q13 10 12 -1Q14 -12 0 -2Z',c,b)+
    path('M-9 -2L0 0L-8 3L-5 0M9 -2L0 0L8 3L5 0','#70264166')+dot(0,0,3,gold,b)+dot(-1,-1,1,cream)
  function animal(rabbit){
    const c=rabbit?cream:'#ffca85',b='#803f3a'
    return (rabbit?path('M-8 -2C-15 -16 -6 -18 -3 -5H3C6 -18 15 -16 8 -2Z',c,b)+line('M-8 -10L-6 -5M8 -10L6 -5','#f99499',2):
      dot(-8,-4,4,c,b)+dot(8,-4,4,c,b)+dot(-8,-4,2,'#ce8167')+dot(8,-4,2,'#ce8167'))+
      path('M-11 1C-11 -10 11 -10 11 1C11 11 -11 11 -11 1Z',c,b)+
      dot(-4,0,1.3,ink)+dot(4,0,1.3,ink)+dot(-7,3,1.5,'#ff9c96')+dot(7,3,1.5,'#ff9c96')+
      dot(0,3,3.5,cream)+dot(0,2,1.35,rabbit?'#ee7589':ink)+line('M-2 4Q-1 5 0 3Q1 5 2 4',ink,.75)
  }
  function top(p,fabric,dark,light,bowTie){
    const n=p.cut, covered=!!p.neck
    const roomy=[2,5,8,9].includes(n)
    const shape=roomy?'M42 78Q31 78 27 87L30 94Q25 111 30 113Q50 117 70 113Q75 111 70 94L73 87Q69 78 58 78L50 85Z':
      'M42 78Q32 80 29 86L32 95L29 110Q50 116 71 110L68 95L71 86Q68 80 58 78L50 85Z'
    const base=path(shape,fabric,dark,.88)+pair(path('M30 87Q36 94 36 104L41 102L33 109L31 109L33 95Z','#52264022'))+
      line(roomy?'M30 110Q50 114 70 110':'M31 108Q50 113 69 108',light,1.5)
    const collar=pair(path('M42 78L50 85Q46 95 39 90L34 82Z',cream,'#a96a63')+line('M38 83Q41 91 46 87','#e8b3a3',.8))
    const rib=path('M40 79Q50 92 60 79L64 81Q50 100 36 81Z',cream,dark)
    const zip=line('M50 87V113',cream,2)+line('M50 90V113',dark,.55)+dot(50,94,1.7,gold,ink)
    const motif=art=>covered||p.bag?at(38.5,102.5,.54,art):at(50,100,.94,art)
    switch(n){
      case 1:return base+path('M41 78L50 86L59 78L70 83Q64 93 50 98Q36 93 30 83Z',cream,dark)+
        line('M34 84Q38 90 50 95Q62 90 66 84',dark,1.3)+line('M38 84L50 91L62 84',light)+
        (covered?'':at(50,94,.94,bow('#f3556a','#983448')))+at(63,104,.44,star)
      case 2:return base+path('M40 77Q29 70 26 83Q25 91 50 94Q75 91 74 83Q71 70 60 77L50 85Z',light,dark)+
        path('M31 81L50 87L69 81Q63 91 50 92Q37 91 31 81',dark)+
        path('M40 98H60Q60 103 66 106L65 111Q50 114 35 111L34 106Q40 103 40 98Z',fabric,dark)+seam('M37 108Q50 111 63 108')+
        (covered?'':pair(dot(42,90,1.7,gold,dark)+line('M42 90L41 99',cream,1.5)+dot(41,99,1.1,dark)))
      case 3:return base+rib+line('M34 93Q50 97 66 93M33 101Q50 105 67 101',cream,3.6)+motif(heart)
      case 4:return base+rib+pair(path('M35 81L40 80L45 96H37Z','#5178aa',blue)+seam('M38 83L41 92'))+
        path('M36 92Q50 94 64 92L66 103L71 111Q50 116 29 111L34 103Z','#537caa',blue)+
        pair(dot(39,95,1.8,gold,blue))+path('M43 98H57V106L50 109L43 106Z','#658fbd',blue)+seam('M45 100V105L50 107L55 105V100')+at(50,103,.42,heart)
      case 5:return base+path('M29 89L50 99L71 89L70 96L50 106L30 96Z',cream)+
        line('M29 88L50 98L71 88',dark,2)+pair(line('M32 109L40 104',dark,2)+line('M33 110L41 105',cream))+
        path('M38 77L50 85L62 77L65 84L50 92L35 84Z',light,dark)+zip
      case 6:return base+collar+motif(animal(false))+pair(dot(34,104,1,gold))
      case 7:return base+collar+path('M35 81L50 94L65 81L69 85L50 101L31 85Z',dark)+
        line('M34 84L50 97L66 84',light,1.4)+pair(path('M40 93L47 101L40 109L33 101Z',cream)+
          line('M32 96L44 109M35 108L46 96','#e4a55c',.85))+path('M50 98L55 104L50 110L45 104Z',light)
      case 8:return base+rib+pair(path('M29 85L36 81L40 91L30 98Z',cream)+line('M31 99L37 94',gold,2))+
        motif(star)+line('M32 109Q50 114 68 109',cream,1.6)
      case 9:return base+pair(path('M41 78L50 86L40 94L34 82Z',light,dark)+
        path('M33 94H46V104L40 107L33 104Z',fabric,dark)+path('M33 94H46V97L40 100L33 97Z',light,dark)+dot(40,97,1,gold,ink)+seam('M35 100V103L40 105L44 103V100'))+
        line('M50 87V114',dark,2)+seam('M52 89V112')+[91,100,109].map(y=>dot(49,y,1.25,gold,ink)).join('')
      case 10:return base+rib+line('M33 97Q47 104 67 95M33 101Q47 108 67 99M33 105Q47 112 67 103',light,.9)+
        motif(path('M-5 4V-5L7 -8V3H5V-4L-3 -2V4Z',cream,ink)+dot(-6,5,3.3,cream,ink)+dot(4,3,3.3,cream,ink))+at(62,94,.41,star)
      case 11:return base+collar+motif(animal(true))+pair(path('M31 106Q35 110 40 107L39 111L31 110Z',cream))
      default:return base+collar+line('M50 89V111',dark,1.4)+dot(50,106,1,cream)+
        path('M57 96H66V102L62 105L57 102Z',light,dark)+line('M58 98H65',cream,1.5)+
        (covered?'':bowTie?at(50,89,.92,bow('#e84e67','#972c48')):path('M46 86H54L52 91L54 100L50 104L46 100L48 91Z','#ec485d','#972c48')+line('M48 95L52 93',gold))
    }
  }
  function skirt(n,fabric,dark,light){
    const fold=pair(path('M38 111L30 126L36 128ZM46 111L43 129H47Z','#31204035')+line('M39 114L36 125','#ffffff66',1.25))
    if(n===8)return path('M29 114H71L80 127Q76 134 69 130Q65 135 58 132Q50 137 42 132Q35 135 31 130Q24 134 20 127Z',cream,'#b88076')+
      path('M33 106H67Q76 114 80 125Q75 130 68 126Q62 132 56 128Q50 132 44 128Q38 132 32 126Q25 130 20 125Q24 114 33 106Z',fabric,dark)+
      fold+line('M24 122Q50 129 76 122',cream,1.6)+seam('M26 119Q50 126 74 119')+at(69,119,.47,bow(light,dark))
    if(![1,4,9].includes(n))return ''
    const body=path('M33 106H67Q70 115 77 126Q50 134 23 126Q30 115 33 106Z',fabric,dark,.9)
    if(n===9)return body+pair(line('M34 112L29 127M42 112L39 129',cream,1.6)+line('M39 112L35 128',gold,.7))+
      line('M50 112V129M30 116Q50 120 70 116M26 123Q50 128 74 123',cream,1.7)+line('M28 120Q50 125 72 120',gold,.8)+fold
    if(n===4)return body+fold+path('M26 122Q50 129 74 122L76 125Q50 132 24 125Z',cream)+at(64,118,.52,heart)+seam('M30 119Q50 124 70 119')
    return body+pair([0,1,2].map(i=>{
      const x=32+6*i,t=24+8.6*i,y=126+i*1.2
      return path(`M${x} 110L${t} ${y}l8 1L${x+5} 110Z`,fabric,dark,.5)+
        path(`M${x} 111L${t} ${y}l2 .3Z`,light)
    }).join(''))+seam('M26 124Q50 131 74 124')
  }
  function trousers(n,fabric,dark,light,tall){
    const shorts=n===2||n===7
    const end=tall?133:137
    if(shorts){
      const cargo=n===7
      const shape=cargo?'M32 107H51L48 128Q37 130 26 126Z':'M32 107H51L48 124Q39 128 29 124Z'
      return {shorts:path(shape,fabric,dark,.9)+
        (cargo?path('M28 116H43V124L36 126L28 124Z',light,dark)+path('M28 116H43V119L36 121L28 119Z',fabric,dark)+dot(36,119,1,gold,ink):
        line('M31 122Q39 125 46 123',light,2)+line('M32 119Q38 118 40 112',dark)+dot(34,115,1,gold))}
    }
    if(![3,5,6,12].includes(n))return {}
    const stripe=n===6||n===12
    const panel=d=>`<g class="trouser">${path(d,fabric,dark,.9)}</g>`
    const thigh=panel('M31 126V109H51L48 120V126')+
      (stripe?line('M34 113V126',cream,1.7):line('M32 120Q39 118 40 112',dark,1.2))+
      (n===12?line('M34 117V122','#ffbd56',2):n===5?seam('M32 122Q40 120 42 113')+dot(34,117,1,gold):n===6?line('M37 114V126',light,1.5):line('M40 120V126',light,.8))
    const shin=panel(`M31 124Q31 130 33 ${end}H47L48 124`)+
      (stripe?line(`M34 124L35 ${end-1}`,cream,1.7):line(`M40 124L41 ${end-1}`,light,.8))+
      (n===6?line(`M37 124L38 ${end-1}`,light,1.5):'')+
      (tall?'':n===5?path('M32 132L48 133V138L32 137Z',light,dark)+seam('M34 135L46 136'):
        n===12?path('M32 133Q40 135 47 133V138H33Z',fabric,dark):line('M34 135L46 136',dark,.7))
    return {thigh,shin}
  }
  function socks(n,c){
    if(n===2)return ''
    const sock=path('M35 127Q41 129 47 127L46 141H35Z','#fffaf0','#986a63')
    if([4,6,7].includes(n))return sock+path('M34 128Q36 124 39 127Q41 124 43 127Q47 124 48 128Q50 132 45 131Q43 134 40 131Q36 133 34 130Z','#fffefb','#aa796f')+line('M35 133Q40 135 47 133','#f792a4')
    if(n===1||n===5||n===8)return sock+line('M36 130Q41 131 46 130M36 132Q41 133 46 132',c,1.2)
    return sock+path('M34 127Q41 128 48 127V131Q41 132 34 131Z',cream,'#b78577')+line('M37 128V130M40 128V130M43 128V130M46 128V130','#e3bfa4',.7)
  }
  function shoes(n,c){
    const rubber=[1,5,8].includes(n), b='#573341'
    const sole=path('M28 143Q37 145 48 143V147Q38 149 28 146Z',rubber?cream:'#654151',ink)
    const glint=line('M31 142Q32 140 35 140','#ffffffac',1.3)
    const toe=path('M35 137Q41 140 46 137Q49 140 48 145Q37 147 28 144Q27 139 35 137Z',c,b,.9)
    const laces=line('M34 137L40 139M32 139L37 141',cream,1.35)
    switch(n){
      case 1:return path('M35 134Q41 138 47 135L48 145H28Q26 140 35 134Z',c,b)+sole+laces+
        path('M41 142L43 138L47 137L45 141Z',cream)+line('M31 145H38','#dfa66f',.8)
      case 2:return path('M32 130L47 129L48 142L34 141Z',c,b)+toe+sole+
        path('M32 127Q35 125 38 127Q42 125 45 127Q50 126 49 131Q48 134 44 132Q41 135 38 132Q32 135 31 131Z',cream,'#976855')+
        line('M43 133V142','#ffffff70',1.1)+dot(36,135,1.5,gold,b)+glint
      case 3:return sole+toe+path('M34 135L47 136V139L33 138Z',c,b)+path('M35 135H40V139H35Z',gold,b)+line('M37 137H39',b)+glint
      case 4:return sole+toe+at(38,139,.43,animal(true))+line('M30 143Q35 145 45 144',cream,.8)
      case 5:return path('M34 132Q40 134 47 132L48 145H28Q27 140 34 138Z',c,b)+sole+laces+
        line('M35 134Q41 136 46 134',cream,1.6)+at(44,139,.36,star)+path('M28 143Q28 140 32 140L35 144Z',cream)
      default:return sole+toe+glint+line('M34 138Q37 140 37 145','#ffffff77',.7)+seam('M30 143Q38 146 46 143')
    }
  }
  function clip(n){
    switch(n){
      case 1:return [0,60,120,180,240,300].map(a=>`<g transform="rotate(${a})">${path('M0 0C-13 -13 13 -13 0 0Z','#ff9fb4','#a64760')}</g>`).join('')+dot(0,0,4,gold,ink)+dot(-1,-1,1.5,cream)
      case 2:return at(0,0,1.3,star)+at(10,7,.48,star)
      case 3:return bow('#f57491','#943350')
      case 4:return path('M-10 6L-12 -6L-5 -1L0 -9L5 -1L12 -6L10 6Z',gold,'#ae6230')+line('M-9 4H9','#e78c36',3)+dot(0,1,3,'#ef6380',cream)+[-12,0,12].map(x=>dot(x,x?-6:-9,1.8,cream,'#aa6735')).join('')
      case 5:return at(0,0,1.25,heart)+at(9,-5,.43,star)
      case 6:return path('M0 7Q-18 5-13 -8Q0 -7 0 7Q-1 -9 12 -10Q16 3 0 7Z','#8ed67e','#30654e')+line('M-10 -5L0 7L9 -6','#e3f799',1.6)+dot(0,6,3,gold,ink)
      case 7:return animal(true)
      case 8:return path('M0 -3C-15 -19 -17 -4 -10 0C-14 10 -2 11 0 3C3 11 14 10 10 0C17 -4 15 -19 0 -3Z','#80ddfa','#5d4e88')+path('M0 0Q-12 -12-9 -3L-2 2Q-10 1-7 6L0 3L7 6Q10 1 2 2L9 -3Q12 -12 0 0','#c3acff')+line('M0 -4V5',ink,2.1)+dot(0,-3,2,gold,ink)
      default:return ''
    }
  }
  function neck(n){
    switch(n){
      case 1:return path('M36 79L50 86L64 79L62 86L53 91L61 101L52 98L49 94L43 102L41 98L47 91L38 86Z','#df4153','#9d293f')+
        line('M39 82L49 88L61 82','#ff9681',1.4)+path('M46 88L53 87L54 92L48 94Z','#fb605e','#96273d')
      case 2:return path('M51 89L59 86L64 104L56 106Z','#efa23c','#a14b34')+line('M56 100L62 98M56 103L63 101',cream,1.45)+
        line('M57 106L58 108M60 105L61 107M63 104L64 106','#ae613e',1.4)+path('M34 80Q50 85 66 80Q70 88 65 92Q50 96 35 92Q31 87 34 80Z','#ffbc52','#a75c3b')+
        line('M35 85Q50 90 65 85',cream,2)+line('M36 89Q50 93 64 89','#dd7838')
      case 3:return at(50,88,1.17,bow('#ad89e7','#5e478d'))
      case 4:return line('M38 81L50 98L62 81','#874344',4)+line('M38 81L50 98L62 81','#ff9950',2.5)+dot(50,99,6.4,gold,'#b66a28')+dot(50,99,5,'#e99136',cream)+at(50,99,.51,star)
      default:return ''
    }
  }
  function bag(n){
    const c=['','#fc91a8','#ffcd55','#80bbf5','#72d1b3','#ba9bed'][n]
    if(!c)return ''
    const strap='M34 84Q49 102 69 107'
    const flap=path('M-10 -5Q0 6 10 -5L10 -7Q0 -10 -10 -7Z',cream,ink)
    let body=''
    switch(n){
      case 1:body=path('M-11 0Q-12 -9 0 -8Q12 -9 11 0Q10 10 0 10Q-10 10 -11 0Z',c,ink)+seam('M-8 1Q0 14 8 1')+flap+at(0,1,.56,Atelier.berry);break
      case 2:body=dot(0,0,10.5,c,ink)+dot(0,0,8.3,'#ffaf3f',cream)+line('M-8 0H8M0 -8V8M-6 -6L6 6M6 -6L-6 6',cream,1.3)+path('M0 -9Q4 -16 10 -11Q7 -6 0 -9Z','#76ba74',ink);break
      case 3:body=path('M-11 -5Q-11 -9 -5 -9H6Q11 -9 11 -4V6Q11 9 7 9H-7Q-11 9-11 5Z',c,ink)+line('M-9 -4H9',blue)+path('M-6 5Q-10 0 -4 0Q0 -7 4 0Q10 0 6 5Z',cream,blue)+at(7,-4,.41,star);break
      case 4:body=path('M-9 -8H9L12 5Q12 10 0 9Q-12 10 -12 5Z',c,ink)+seam('M-9 5Q0 8 9 5')+flap+dot(0,0,2.4,gold,ink);break
      case 5:body=path('M-11 -5Q0 -12 11 -5V6Q0 12 -11 6Z',c,ink)+line('M-9 -2L-1 7M-4 -5L7 6M8 -2L0 7M3 -5L-8 6','#eadaff',1.1)+flap+at(0,0,.56,bow('#8760b9',ink))
    }
    return line(strap,ink,3.2)+line(strap,c,1.85)+`<g class="pendant">${at(69,111,.94,body)}</g>`
  }
  return {top,skirt,trousers,socks,shoes,clip,neck,bag}
})()
