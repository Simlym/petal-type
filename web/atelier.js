'use strict'
// All garments use the character's 100-unit canvas. The right limbs mirror the left.
const Atelier = (() => {
  const looks=[
    {name:'樱花校园',note:'水手领 · 百褶裙',colors:['#fbdee7','#33395d','#f381a2'],items:{cut:12,outfit:2,bottom:10,trim:1,sole:6,shoes:0,clip:9,neck:0,bag:0}},
    {name:'草莓甜心',note:'泡泡袖 · 花边裙',colors:['#ffe6db','#e4495c','#fff8dd'],items:{cut:13,outfit:9,bottom:11,trim:10,sole:7,shoes:7,clip:10,neck:0,bag:6}},
    {name:'活力少年',note:'连帽衫 · 束脚裤',colors:['#d4f2ed','#258e84','#ffb950'],items:{cut:14,outfit:1,bottom:12,trim:1,sole:8,shoes:4,clip:11,neck:0,bag:0}}
  ]
  const pair=s=>s+'<g transform="translate(100 0) scale(-1 1)">'+s+'</g>'
  const berry=`<path fill="#f34f61" stroke="#982b4e" d="M-6 -2C-6 -8 6 -8 6 -2C6 1 3 7 0 7S-6 1-6 -2Z"/>
    <path fill="#68b66f" stroke="#327556" d="M0 -5Q-3 -9-6 -6L-3 -5L-6 -2L-2 -3L0 -1L2 -4L6 -3L4 -6L2 -6L2 -9L0 -9Z"/>
    <path stroke="#ffefad" stroke-linecap="round" d="M-3 0v.7M0 3v.7M3 0v.7"/>`
  const flower=`<g fill="#ffacc4" stroke="#ad4167" stroke-width=".65">${[0,72,144,216,288].map(a=>`<path transform="rotate(${a})" d="M0 1Q-6 -6-2 -7L0 -6L2 -7Q6 -6 0 1Z"/>`).join('')}<circle r="2" fill="#ffdf84"/></g>`
  function headpiece(clip){
    if(clip===9)return `<g transform="translate(26 31) rotate(-22)"><path fill="#c94668" stroke="#902f58" d="M0 0L-9 10L-4 9L-2 13L2 1L9 11L10 6L13 5L3 -1Z"/><path fill="#ff8da6" stroke="#96365a" d="M0 0Q-14 -13 -11 3Q-10 8 0 2Q12 9 11 -4Q10 -9 0 0Z"/>${flower}</g>`
    if(clip===10)return `<g transform="translate(25 31) rotate(-22)"><g transform="translate(6 -4) scale(.7)">${flower}</g>${berry}</g>`
    if(clip===11)return `<g stroke="#213854" stroke-width=".86"><path fill="#23405c" d="M13 31Q16 5 49 4Q82 3 87 31Q52 21 13 31Z"/>
      <path fill="#32af9c" d="M28 28Q30 7 49 4Q66 7 69 27Z"/><ellipse cx="49" cy="4" rx="4" ry="2" fill="#ffbe54"/>
      <path fill="#ffd16a" d="M13 31Q40 17 86 29Q80 36 59 33Q29 29 13 31Z"/><path fill="#257f7d" d="M13 31Q39 18 86 29Q77 31 60 30Q35 27 13 31Z"/>
      <path fill="#fff5dc" d="M48 9L50 14L56 15L51 18L52 23L48 20L43 23L44 18L40 15L46 14Z"/></g>`
    return ''
  }
  function top(p,fabric,dark,light){
    const base=`fill="${fabric}" stroke="${dark}"`
    if(p.cut===12)return `<path fill="#fffaf0" stroke="#846473" d="M42 78Q30 80 28 87L31 97L28 109Q50 115 72 109L69 97L72 87Q70 80 58 78L50 89Z"/>
      <path fill="#e8d7d8" stroke="none" d="M30 89L37 106L63 106L70 89L68 104L71 109Q50 115 29 109L32 103Z"/>
      <path fill="#343856" stroke="#252747" d="M42 78L50 88L58 78L70 83Q64 94 50 98Q36 94 30 83Z"/>
      <path fill="none" stroke="#fff6df" stroke-width="1.1" d="M34 84Q39 91 50 94Q61 91 66 84"/>
      <path fill="none" stroke="#565175" stroke-width="2" d="M30 108Q50 112 70 108"/>
      ${!p.neck?`<g ${base}><path d="M48 94L42 105L47 103L49 106L51 96L56 106L57 103L62 104L53 93Z"/>
      <path d="M50 93Q36 82 38 97Q38 101 50 96Q63 102 62 92Q62 85 50 93Z"/><path stroke="${light}" d="M40 92L48 94M60 92L52 94"/><circle cx="50" cy="94" r="3.2" fill="#ffd26b"/></g>`:''}`
    if(p.cut===13)return `<path ${base} d="M42 78L32 83L35 106Q50 110 65 106L68 83L58 78L50 86Z"/>
      ${pair('<path fill="#fff9df" stroke="#bc7169" d="M42 78L32 82Q35 95 45 92L50 86Z"/><path fill="none" stroke="#faada3" stroke-dasharray="1 1" d="M35 83Q39 94 48 87"/>')}
      <path fill="#ffb493" stroke="#ab4555" d="M34 102Q50 105 66 102L67 108Q50 112 33 108Z"/>
      ${p.neck?'':`<g transform="translate(50 90) scale(.64)">${berry}</g><circle cx="50" cy="99" r="1.3" fill="#fff7da" stroke="#952842"/>`}`
    if(p.cut===14)return `<path ${base} d="M40 78Q28 80 28 89L31 97L28 109Q28 115 50 114Q72 115 72 109L69 97L72 89Q72 80 60 78L50 87Z"/>
      <path fill="#263654" d="M29 93L50 102L71 93L70 110Q50 117 30 110Z"/>
      <path fill="none" stroke="#ffcb65" stroke-width="2" d="M30 94L50 102L70 94"/>
      <path fill="#fef6df" stroke="#3e5262" d="M39 77Q22 71 29 86L49 95L71 86Q78 71 61 77L50 86Z"/>
      <path fill="${light}" stroke="${dark}" d="M34 80L50 86L66 80L50 92Z"/>
      <path stroke="#fffbec" stroke-width="1.3" d="M50 94V113${p.neck?'':'M42 91L41 98M58 91L59 98'}M34 108L40 104M66 108L60 104"/>
      <path stroke="${light}" stroke-width="1.2" fill="none" d="M31 109Q50 114 69 109"/>`
    return ''
  }
  function skirt(n,fabric,dark,light){
    if(n===10)return `<path fill="${dark}" d="M33 106H67L79 126Q50 137 21 126Z"/>
      ${pair([0,1,2].map(i=>{
        const x=32+i*6,y=125+i*1.55
        return `<path fill="${fabric}" stroke="${dark}" stroke-width=".46" d="M${x} 108h5.8L${32+9*i} ${y+2}l-10 -1.7Z"/><path fill="${light}" opacity=".62" stroke="none" d="M${x+1} 111L${25+9*i} ${y}l-2 -.4Z"/>`
      }).join(''))}
      <path d="M24 123Q50 132 76 123" fill="none" stroke="#fff4dd" stroke-width="1.15"/><g transform="translate(68 120) scale(.51)">${flower}</g>`
    if(n===11)return `<path fill="#fff6de" stroke="#c17269" d="M32 108H68L82 126q-3 7-9 4q-5 6-11 2q-6 5-12 1q-6 4-12-1q-6 4-11-2q-6 3-9-4Z"/>
      <path fill="${fabric}" stroke="${dark}" d="M34 104Q22 110 18 124Q23 129 30 126Q36 132 43 128Q50 132 57 128Q64 132 70 126Q77 129 82 124Q78 110 66 104Z"/>
      ${pair(`<path fill="${dark}" opacity=".5" stroke="none" d="M35 109Q26 122 27 126L32 127Z"/><path stroke="#ffe4ce" fill="none" stroke-dasharray="1.3 1.2" d="M21 122Q32 127 50 127"/>`)}
      <path fill="#fff9e9" stroke="#c17269" d="M36 107L30 120Q35 125 40 123Q50 129 60 123Q65 125 70 120L64 107Z"/>
      <path fill="none" stroke="#f49e94" d="M35 119Q50 125 65 119"/>
      ${[39,50,61].map((x,i)=>`<g transform="translate(${x} ${i===1?116:115}) scale(.48)">${berry}</g>`).join('')}`
    return ''
  }
  function purse(){
    return `<path d="M33 84Q48 101 71 108" fill="none" stroke="#973f50" stroke-width="3"/><path d="M33 84Q48 101 71 108" fill="none" stroke="#ffd297" stroke-width="1.65"/>
      <g class="pendant"><g transform="translate(71 111) rotate(14) scale(1.28)">${berry}<path fill="none" stroke="#ffac96" d="M-4 -1Q-4 2-2 3"/></g></g>`
  }
  return {looks,berry,top,skirt,purse,headpiece}
})()
