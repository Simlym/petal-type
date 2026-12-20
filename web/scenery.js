'use strict'
// All sets share the same 1000 × 625 camera and floor line.
const Scenery=(()=>{
  const names=['花瓣剧场','彩虹花园','星月城堡','夏日海岸']
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const path=(d,c,b='none',w=1)=>`<path d="${d}" fill="${c}" stroke="${b}" stroke-width="${w}"/>`
  const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
  const at=(x,y,s,item)=>`<g transform="translate(${x} ${y}) scale(${s})">${item}</g>`
  const pair=s=>s+'<g transform="translate(1000 0) scale(-1 1)">'+s+'</g>'
  const grad=(k,a,b)=>`<linearGradient id="${k}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`
  const star=path('M0 -23Q3 -3 18 0Q3 3 0 23Q-3 3 -18 0Q-3 -3 0 -23','#fff8be')
  const flower=repeat(5,i=>`<g transform="rotate(${i*72})">${dot(0,-12,9,'#fff8e5')}</g>`)+dot(0,0,8,'#ffc347')
  const cloud=path('M0 0C-20 0 -23 -33 3 -35C7 -71 47 -75 60 -52C90 -67 115 -46 114 -25C145 -29 145 0 132 0Z','#ffffffbf')
  function theater(){
    const drape=path('M0 0H247Q229 222 93 284Q152 375 136 478Q62 506 0 476Z','url(#velvet)','#a44260',5)+
      path('M60 0H170Q159 192 63 278Q106 98 60 0M24 290Q58 329 80 487H32Z','#bb3760')+
      path('M6 275Q49 288 106 260L113 285Q59 316 0 305Z','#ffcf70','#be6b48',3)+at(88,286,1.2,flower)
    return `<defs>${grad('velvet','#ee7199','#a72e59')}${grad('carpet','#e98093','#ffb8a8')}</defs>`+
      pair(path('M191 0L420 463H34L141 0Z','#fff9d756'))+
      path('M229 432V275A271 241 0 0 1 771 275V432Z','#ffded0','#fff9d5',19)+
      path('M238 432V277A262 233 0 0 1 762 277V432Z','url(#skyStage)','#efaa66',4)+
      repeat(25,i=>dot(500+271*Math.cos(i*Math.PI/24),276-242*Math.sin(i*Math.PI/24),5,'#fffdeb'))+
      path('M0 411H1000V625H0Z','url(#floorStage)')+
      path('M341 411H659L948 625H52Z','url(#carpet)','#ffdb90',7)+
      pair(path('M360 412L105 625','none','#fff9dc',4)+repeat(8,i=>dot(315-i*38,443+i*25,5+i*.8,'#fff8cd'))+drape)+
      pair(path('M0 0Q143 203 471 0Z','url(#velvet)','#ffd685',7)+path('M68 0Q166 145 404 0Z','#d74970'))+
      at(500,37,1.7,flower)+pair(at(196,216,1.1,star)+at(282,140,.65,star)+at(210,350,.7,star))
  }
  function garden(){
    return ['#fa91a6','#ffca75','#fff498','#93ddb3','#8bbce9','#c7aff8'].map((c,i)=>
      path(`M${84+i*17} 424A${416-i*17} ${365-i*17} 0 0 1 ${916-i*17} 424`,'none',c,18)).join('')+
      at(54,139,1.4,cloud)+at(728,162,1.8,cloud)+at(358,87,.62,cloud)+
      path('M0 334Q203 276 450 391Q748 245 1000 330V625H0Z','#78c79e')+
      path('M0 397Q400 334 1000 393V625H0Z','url(#floorStage)')+
      pair(repeat(9,i=>path(`M${i*36} 420v-87l10 -10 10 10v87Z`,'#fffbe1'))+path('M0 351H318V364H0ZM0 390H318V402H0Z','#fff4d5')+
        repeat(10,i=>dot(i*31,438,30+i%3*9,i%2?'#5db68b':'#82d191')+at(20+i*31,418+i%2*20,.55,flower)))+
      pair(repeat(7,i=>at(i*27,586+20*Math.sin(i*3.8),1.5-i*.1,flower)+dot(i*30,558+i%3*19,9,'#ff94ab')))+
      path('M0 15Q245 186 472 0M528 0Q740 185 1000 15','none','#fffef5',3)+
      pair(repeat(8,i=>`<g transform="translate(${20+i*54} ${27+64*Math.sin(i*.43)}) rotate(${i*9-31})">${path('M-19 0H19L0 42Z',['#ff8c9e','#fff09a','#ffb67a','#bb9ae8'][i%4])}</g>`))
  }
  function castle(){
    const tower=path('M-41 0V-156H41V0Z','#9a8ed7','#665994',3)+path('M-56 -149L0 -268L56 -149Z','#6257a3','#ffd996',5)+
      path('M0 -267V-305L48 -291L0 -279','#ff91ba','#ffe1a3',3)+
      repeat(3,i=>path(`M-10 ${-96+44*i}v-18a10 10 0 0 1 20 0v18Z`,'#ffdc94'))+at(0,-270,.7,star)
    return repeat(73,i=>dot(i*137%1000,i*i*19%376,1+i%3,'#fffbd3bd'))+
      dot(763,108,74,'#fff2b1')+dot(790,87,66,'#635caa')+
      pair(at(65,421,1.1,tower)+at(153,437,.79,tower)+at(253,422,.52,tower)+at(182,115,.88,star)+at(343,76,.55,star))+
      path('M0 402Q500 360 1000 402V625H0Z','url(#floorStage)')+
      '<ellipse cx="500" cy="501" rx="452" ry="99" fill="#dcd0ff" stroke="#fff3bb" stroke-width="7"/>'+
      pair(repeat(7,i=>dot(12+i*36,548+45*Math.sin(i*.32),34+i%3*7,'#a19bde')+at(22+i*36,550+40*Math.sin(i*.32),.74,star)))
  }
  function beach(){
    const boat=path('M-64 0H64L45 25H-45Z','#ca685d')+path('M-48 -8L-3 -98V-8Z','#fffce5')+path('M3 -73L42 -8H3Z','#ffb156')
    return dot(773,98,56,'#ffec9c')+at(60,158,1.6,cloud)+at(638,134,1,cloud)+
      path('M0 310H1000V625H0Z','#55c7d3')+
      at(166,324,1,boat)+at(865,342,.61,boat)+
      repeat(5,i=>path(`M0 ${378+i*14}q65 -16 125 0t125 0t125 0t125 0t125 0t125 0t125 0t125 0`,'none','#dcfdf9',3))+
      path('M-10 437Q246 383 488 433T1010 437V635H-10Z','url(#floorStage)','#fff9ea',14)+
      pair(path('M-21 503Q85 296 12 111L-14 104Q38 277 -52 436Z','#b56e52')+
      path('M-20 131Q88 -48 206 65Q95 51 14 133Q179 52 208 199Q104 121 15 139Q127 164 89 265Q57 178 -20 155Z','#3fb099')+
      at(54,554,1.35,flower)+at(107,578,.72,flower)+at(163,555,.77,star))
  }
  function draw(n){
    const [a,b,c,d]=[['#ffacba','#fff4cd','#fbc887','#ffe8c4'],['#7dd9ed','#f8fcde','#c2e790','#94d899'],['#393870','#ac95e9','#a398e8','#7974bf'],['#70d5ee','#fff5d4','#fff0bf','#f6c988']][n]
    return `<defs>${grad('skyStage',a,b)}${grad('floorStage',c,d)}</defs><rect width="1000" height="625" fill="url(#skyStage)"/>`+[theater,garden,castle,beach][n]()
  }
  return {names,draw}
})()
