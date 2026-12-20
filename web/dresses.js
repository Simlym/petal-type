'use strict'
// IDs are stable across class backups. The first shoe, hairpiece and bag form the featured look.
const Dresses=(()=>{
  const list=[
    {name:'玫瑰公主裙',theme:'玫瑰舞会',note:'珍珠花冠 · 玫瑰裙',tone:['#ffe5e8','#f4809e','#af395e'],trim:'#ffedaf',clips:[12,9,3],soles:[6,3],shoes:[2,1,7],bags:[0,1],styles:[1,5]},
    {name:'星月礼裙',theme:'月光城堡',note:'星月发梳 · 星河纱',tone:['#b8c9ff','#635bbc','#302862'],trim:'#ffdf88',clips:[13,2,4],soles:[3,6],shoes:[6,8,1],bags:[0,5],styles:[5]},
    {name:'冰晶雪裙',theme:'霜雪花园',note:'雪花头冠 · 冰晶裙',tone:['#edffff','#80d9f5','#397cbe'],trim:'#ffffff',clips:[14,8,2],soles:[2,6],shoes:[1,9,3],bags:[0,3],styles:[4,5],long:true},
    {name:'莓果蛋糕裙',theme:'莓果派对',note:'草莓发卡 · 三层花边',tone:['#ffdfce','#f35d72','#a32c4c'],trim:'#fff6dd',clips:[10,3,9],soles:[7,6,4],shoes:[7,2,1],bags:[6,0,1],styles:[1,5]},
    {name:'紫藤花仙裙',theme:'紫藤花园',note:'蝶翼发夹 · 花瓣纱',tone:['#f6ddff','#bb8ce7','#7850a5'],trim:'#fff1bc',clips:[15,8,1],soles:[6,3],shoes:[6,1,2],bags:[0,5],styles:[1,5]},
    {name:'蜜桃芭蕾裙',theme:'桃心芭蕾',note:'缎带蝴蝶结 · 轻纱裙',tone:['#fff0cf','#ffac95','#cc5f76'],trim:'#fff8ef',clips:[3,5,9],soles:[6,3],shoes:[2,1,0],bags:[0,1],styles:[1,5]},
    {name:'向日葵裙',theme:'阳光野餐',note:'嫩叶发夹 · 太阳花',tone:['#fff6b7','#ffc14b','#b66c32'],trim:'#fffbee',clips:[6,1,2],soles:[3,1,0],shoes:[0,1,5],bags:[2,0,4],styles:[3]},
    {name:'海盐水手裙',theme:'海风学园',note:'星星发卡 · 风琴褶',tone:['#bad9ff','#5475b4','#273a6a'],trim:'#fff6df',clips:[2,3,8],soles:[0,6,1],shoes:[0,1,3],bags:[3,0],styles:[0,3]},
    {name:'薄荷兔兔裙',theme:'薄荷森林',note:'兔耳发卡 · 背带裙',tone:['#d5fff1','#69cbb4','#307a74'],trim:'#fff4d5',clips:[7,6,1],soles:[4,6,3],shoes:[1,4,0],bags:[0,4],styles:[1,3]}
  ]
  const get=n=>Number.isInteger(n)?list[n-1]:undefined
  const looks=list.map(({theme,note,tone,clips,soles,shoes,bags,trim},i)=>({
    name:theme,note,colors:[tone[0],tone[1],trim],
    items:{dress:i+1,clip:clips[0],sole:soles[0],shoes:shoes[0],bag:bags[0],neck:0}
  }))
  const ivory='#fff9eb',gold='#ffdb74'
  const path=(d,fill,stroke='none',w=.7)=>`<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${w}"/>`
  const line=(d,c,w=1)=>path(d,'none',c,w)
  const dot=(x,y,r,c,b='none')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${b}" stroke-width=".5"/>`
  const at=(x,y,s,art,r=0)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${s})">${art}</g>`
  const pair=s=>s+'<g transform="translate(100 0) scale(-1 1)">'+s+'</g>'
  const pearls=(d,c=ivory)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="1.55" stroke-dasharray=".1 2.65" stroke-linecap="round"/>`
  const star=path('M0 -5Q.8 -1 4 0Q1 1 0 5Q-1 1 -4 0Q-1 -1 0 -5Z',gold,'#c08544',.36)
  const rose=path('M-3 -1Q-8 -6 -10 -2Q-7 2 -3 1M3 1Q8 5 10 1Q8 -2 3 -1','#75bd88','#557959',.45)+
    path('M-4 0Q-6 -4 -2 -4Q0 -7 3 -4Q7 -3 4 1Q5 5 1 4Q-3 7 -4 3Q-7 2 -4 0Z','#ff7897','#b13659')+
    path('M-3 -1Q1 -5 3 -1Q4 2 0 3Q-3 2 -1 -1L1 0Q1 -2 -3 -1','#bc2453')+line('M-3 0Q-3 3 0 3','#ffd1d1',.9)
  const snow=line('M0 -5V5M-4 -2.5L4 2.5M-4 2.5L4 -2.5M-2 -4L0 -2L2 -4M-2 4L0 2L2 4','#fff',1.15)
  const daisy=Array.from({length:8},(_,i)=>at(0,0,1,path('M0 0Q-4 -6 0 -6Q4 -6 0 0','#ffe160','#ec9133',.5),45*i)).join('')+dot(0,0,2.8,'#8b4937')+dot(-1,-1,.7,gold)
  const butterfly=path('M0 0C-14 -17 -15 -2 -8 1C-15 9 -4 13 0 4C5 13 15 9 8 1C16 -2 14 -17 0 0Z','#caa8ff','#71429a',1)+
    path('M-2 1Q-13 -8 -9 -1L-3 3L-8 5L-3 6ZM2 1Q13 -8 9 -1L3 3L8 5L3 6Z','#fff2dd')+line('M0 -1V5',gold,2)
  const moon=path('M3 -8A9 9 0 1 0 8 5Q-6 6 3 -8Z',gold,'#a96937')+at(6,-2,.95,star)
  function crown(n){
    if(n===13)return at(26,28,.89,moon,-12)+at(36,23,.76,star)+at(31,36,.55,star)
    if(n===15)return at(24,28,.9,butterfly,-28)+at(36,24,.66,star)
    if(n!==12&&n!==14)return ''
    const ice=n===14,c=ice?'#caffff':gold,b=ice?'#387ca9':'#ab6838'
    return at(50,15,.93,path('M-17 3L-17 -8L-9 -3L-6 -10L-3 -6L0 -14L4 -6L7 -10L10 -3L17 -8L16 4Q0 0 -17 4Z',c,b,.9)+
      line('M-15 1Q0 -3 15 1',ivory,1.7)+[-17,0,17].map(x=>dot(x,x?-8:-14,1.65,ivory,b)).join('')+
      (ice?dot(0,-4,5,'#5aa2ef',ivory)+at(0,-4,.94,snow):at(0,-3,1,rose)+at(-9,-1,.69,rose)+at(9,-1,.69,rose)))
  }
  function ribbon(c,b){
    return path('M-2 0L-7 10L-3 8L-1 11L0 3L4 11L5 8L9 9L2 0Z',c,b)+
      path('M0 -1Q-12 -11 -10 0Q-11 8 0 2Q11 8 10 0Q12 -11 0 -1Z',c,b)+
      line('M-7 -1L-2 1M7 -1L2 1','#fff8ea',1)+dot(0,0,2.6,gold,b)
  }
  function bodice(n,fabric,neck){
    const {tone:[light,mid,dark],trim}=get(n)
    const base=path('M42 78Q33 80 30 85L34 104Q50 109 66 104L70 85L58 78L50 84Z',fabric,dark,.87)+
      pair(path('M32 87L39 102L35 103Z','#44224f29'))
    const collar=pair(path('M42 78L50 85Q46 95 38 90L33 82Z',ivory,dark)+line('M36 83Q41 91 47 87',mid,.8))
    const belt=path('M33 100Q50 104 67 100L68 106Q50 110 32 106Z',n===8?'#ec5163':trim,dark)+line('M34 102Q50 106 66 102','#fff',.85)
    const jewel=neck?'':dot(50,91,3.3,dark,trim)+dot(49,90,1,ivory)
    let front
    switch(n){
      case 1:front=path('M33 81Q43 81 50 88Q57 81 67 81L64 89L50 99L36 89Z',light,dark)+pearls('M34 84Q50 103 66 84')+(neck?'':at(50,90,.95,rose));break
      case 2:front=path('M34 81L50 91L66 81L59 99L50 102L41 99Z',dark)+line('M34 81L50 92L66 81',gold,1.5)+at(50,96,.93,star)+pair(dot(39,94,1,trim));break
      case 3:front=path('M31 82Q50 89 69 82L65 90L61 89L50 99L39 89L35 90Z','#eaffff',dark)+dot(50,91,5,mid)+at(50,91,.92,snow);break
      case 4:front=collar+pair(line('M39 92L40 100',trim,2))+(!neck?at(50,93,.64,Atelier.berry):'');break
      case 5:front=pair(path('M31 81Q49 82 50 99Q33 100 31 81Z',light,dark)+line('M35 85L45 94',ivory,1.3))+(neck?'':at(50,91,.71,butterfly));break
      case 6:front=path('M32 81Q43 79 50 89Q57 79 68 81Q64 94 50 99Q36 94 32 81Z',trim,dark)+line('M44 90L56 99M56 90L44 99M43 94L55 102M57 94L45 102',mid,1.25)+pearls('M34 83Q50 98 66 83',dark);break
      case 7:front=collar+at(50,94,.89,daisy);break
      case 8:front=path('M31 82L41 78L50 86L59 78L69 82L50 99Z',ivory,dark)+line('M35 83L50 95L65 83',dark,1.55)+(neck?'':at(50,91,.8,ribbon('#ed5465','#a23547')));break
      case 9:front=collar+pair(path('M34 82L39 80L44 99H37Z',mid,dark)+dot(40,94,1.8,gold,dark))+jewel;break
    }
    return base+front+belt
  }
  // Each overlay sits on the same waist seam. It moves a little later than the lining.
  function skirt(n,fabric){
    const {tone:[light,mid,dark],trim}=get(n)
    const wide='M34 102C25 106 16 116 13 130Q50 144 87 130C84 116 75 106 66 102Z'
    const bell='M34 103Q23 108 18 127Q50 140 82 127Q77 108 66 103Z'
    const pleats=pair(path('M37 107L24 130L31 132ZM45 107L39 134L44 134Z','#45205b30')+line('M39 110L34 128','#fff8ec70',1.6))
    const lace=path('M20 121Q13 124 13 130Q16 136 23 133Q28 139 35 136Q42 141 50 138Q58 141 65 136Q72 139 77 133Q84 136 87 130L80 121Z',ivory,dark)
    const scallop='M34 102Q17 111 15 126Q21 131 27 128Q33 135 42 130Q50 135 58 130Q67 135 73 128Q79 131 85 126Q83 111 66 102Z'
    const trail=(art,scale=1)=>[[24,124],[36,128],[50,130],[64,128],[76,124]].map(([x,y],i)=>at(x,y,scale*(i%2?.7:1),art,(i-2)*7)).join('')
    let base,outer,belt=''
    switch(n){
      case 1:
        base=lace+path(wide,fabric,dark)+pleats+pearls('M16 129Q50 141 84 129')
        outer=pair(path('M34 102Q19 108 13 126Q27 134 40 122Q48 115 50 103Z',light,dark)+
          line('M16 124Q33 130 48 106',mid,1.6)+pearls('M18 122Q33 126 46 107')+at(28,125,.89,rose))+
          at(50,129,.95,rose)
        belt=at(50,105,1.1,ribbon('#dc547e',dark))+at(50,105,.86,rose)
        break
      case 2:
        base=path(wide,fabric,dark)+pleats+line('M15 129Q50 141 85 129',gold,1.5)+trail(star,.92)
        outer=path('M34 102Q16 116 14 130Q31 128 49 119Q68 109 68 103Z','#b6a6ff96',trim)+
          path('M35 104Q56 130 86 129Q82 111 66 103Z','#928ce8ab',trim)+pearls('M22 124Q39 120 54 112',gold)+at(68,118,.55,moon)+at(33,116,.63,star)
        belt=at(50,105,.72,moon)
        break
      case 3:
        base=path('M34 102Q24 115 19 135Q50 142 81 135Q75 116 66 102Z',fabric,dark)+pleats+trail(snow,.82)+line('M22 133Q50 140 78 133',ivory,1.5)
        outer=pair(path('M34 103Q20 111 13 132L26 127L31 131L42 118L50 106Z','#f5ffffad',ivory)+
          path('M34 105L18 128L28 123L33 126L43 111Z','#9fefff9c')+at(30,117,.76,snow))
        belt=dot(50,105,4.7,dark,ivory)+at(50,105,.92,snow)
        break
      case 4:
        base=lace+path(scallop,fabric,dark)+pearls('M18 125Q50 136 82 125')
        outer=path('M32 105Q20 112 17 121Q24 127 31 123Q37 130 44 125Q50 130 56 125Q63 130 69 123Q76 127 83 121Q80 112 68 105Z',trim,dark)+
          path('M34 102Q24 107 20 116Q26 122 33 117Q41 124 50 118Q59 124 67 117Q74 122 80 116Q76 107 66 102Z',fabric,dark)+
          pearls('M24 114Q50 122 76 114')+[27,39,50,61,73].map((x,i)=>at(x,120+(2-Math.abs(i-2))*1.5,.41,Atelier.berry)).join('')
        belt=at(50,104,.84,ribbon(trim,dark))
        break
      case 5:
        base=path(scallop,fabric,dark)+pleats+pearls('M17 125Q50 137 83 125')
        outer=pair(path('M35 103Q17 109 12 124Q33 126 43 105Z',light,dark)+path('M40 104Q27 115 27 130Q45 126 51 105Z','#eacaff',dark))+
          path('M43 104Q36 122 50 131Q64 122 57 104Z',fabric,dark)+at(50,123,.65,star)+pair(at(24,119,.44,butterfly,-22))
        belt=at(50,105,.92,butterfly)
        break
      case 6:
        base=path('M33 104Q20 107 9 122Q16 129 25 126Q32 132 41 129Q50 134 59 129Q68 132 75 126Q84 129 91 122Q80 107 67 104Z',trim,dark)+
          path('M33 104L12 120Q50 137 88 120L67 104Z',fabric,dark)
        outer=path('M33 103Q18 109 10 118Q22 125 31 121Q41 129 50 124Q59 129 69 121Q78 125 90 118Q82 109 67 103Z','#ffe6dcdf',dark)+
          pair(line('M35 106L22 118M41 107L34 120M46 107L44 122',mid,1.4))+pearls('M15 117Q50 130 85 117')
        belt=at(50,105,.92,ribbon('#f9788b',dark))
        break
      case 7:
        base=path(bell,fabric,dark)+pair(line('M34 110L26 128M43 110L39 132',trim,1.7))+line('M25 115Q50 121 75 115M21 123Q50 131 79 123',trim,1.7)
        outer=path('M35 104L29 119Q35 123 41 121Q50 127 59 121Q65 123 71 119L65 104Z',ivory,dark)+at(50,115,1,daisy)+pair(at(28,125,.6,daisy))
        belt=at(35,105,.7,ribbon('#7cc59a','#386458'))
        break
      case 8:
        base=path(bell,dark,dark)
        outer=pair([0,1,2].map(i=>path(`M${33+6*i} 104L${19+10*i} ${127+i*2}l10 2L${38+6*i} 104Z`,fabric,dark)).join(''))+
          line('M22 123Q50 134 78 123M21 126Q50 137 79 126',ivory,1.3)+at(32,120,.9,star)
        break
      case 9:
        base=path(bell,fabric,dark)+line('M21 125Q50 137 79 125',trim,2.6)
        outer=pair(path('M28 115C20 104 28 103 32 113C34 103 41 105 36 114Z',ivory,dark)+path('M25 114L39 112L41 122Q35 128 24 123Z',trim,dark)+
          dot(30,118,1,dark)+dot(36,117,1,dark)+dot(33,120,1.3,'#ed899c'))
        belt=at(50,105,.72,ribbon('#ff9d96','#a65565'))
        break
    }
    return {layers:`<g class="dressLining">${base}</g><g class="dressOverlay">${outer}</g>`,belt}
  }
  return {list,get,looks,crown,bodice,skirt}
})()
