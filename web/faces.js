'use strict'
// Separate SVG layers share the same eye line and chin anchor as the classic heads.
const Faces = (()=>{
  const lists={
    hair:['双马尾','丸子头','长直发','双团子','学生头','麻花辫','侧马尾','微卷发','碎短发','小卷毛','西瓜头','侧分','刺猬头','运动头','小揪揪','短刘海','双丫髻','高马尾','清爽短发','偏分短发'],
    tone:['墨黑','栗棕','焦糖','红茶','深蓝','葡萄','亚麻','银灰','青丝','乌茶'],
    shape:['圆脸','鹅蛋脸','瓜子脸','方圆脸','小包子'],
    eyes:['星光','月牙','眨眼','杏仁','豆豆','笑眼','桃花','清澈'],
    smile:['开心','微笑','惊喜','吐舌','小虎牙','抿嘴'],
    specs:['无眼镜','黑圆框','玫瑰框','蓝方框','金丝框','紫椭圆','半框'],
    cheek:['桃粉','雀斑','爱心','星星','无腮红']
  }
  const colors=['#34303d','#63382b','#a35833','#883c43','#374e74','#694982','#bb8352','#9294a3','#263045','#473435']
  const fields=Object.keys(lists)
  function normalize(d) {
    return Object.fromEntries(fields.map(k=>[k,Number.isInteger(d?.[k]) && lists[k][d[k]] ? d[k]:0]))
  }
  function key(p) {
    return p.design?'d'+Object.values(normalize(p.design)).join('-'):'a'+(p.avatar??p.face)
  }
  function fresh(p,used,seed) {
    const boy=p.gender==='男' || (p.gender==='未设置' && seed%2===1)
    const styles=boy?[8,9,10,11,12,13,14,15,18,19]:[0,1,2,3,4,5,6,7,16,17]
    for(let i=0;i<800;i++){
      const n=(seed+i)%800
      // 10 hairstyles × 4 natural tones × 5 outlines × 4 expressions.
      const group=Math.floor(n/10)
      const design=normalize({hair:styles[n%10],tone:[0,9,8,1][group%4],
        shape:Math.floor(group/4)%5,eyes:(boy?[7,3,5,0]:[0,3,5,6])[(Math.floor(group/20)+n)%4],
        smile:[1,0,5,1,0,4,1][n%7],specs:n%7===3?[1,3,4][group%3]:0,
        cheek:n%6===1?1:n%6===4?4:0})
      if(!used.has(key({design}))) return design
    }
  }
  function separate(people,manual=false) {
    const used=new Set()
    const ordered=[...people].sort((a,b)=>Number(!!b.design||b.avatar!=null)-Number(!!a.design||a.avatar!=null))
    let count=0
    ordered.forEach((p,i)=>{
      if(used.has(key(p)) && (manual || (!p.design && p.avatar==null))){
        p.design=fresh(p,used,i*13)
        count++
      }
      used.add(key(p))
    })
    return count
  }
  let serial=0
  function draw(input,view) {
    const {hair:h,tone,shape,eyes,smile,specs,cheek}=normalize(input)
    const id='locks'+serial++, ink='#462833', color=colors[tone]
    const pair=s=>s+'<g transform="translate(100 0) scale(-1 1)">'+s+'</g>'
    const lock=`url(#${id})`
    const bun='<circle cx="22" cy="21" r="15"/><path d="M11 24Q10 8 27 11" fill="none" stroke="#fff" opacity=".26" stroke-width="3"/>'
    const tail='<path d="M26 26C-1 18 6 47 4 54Q1 63 12 71Q6 60 17 53Q28 44 26 26Z"/><circle cx="20" cy="29" r="5" fill="#f4919d"/>'
    const braid='<path d="M20 49Q5 54 14 63Q6 70 16 74Q13 82 23 89L22 76Q29 71 21 65Q27 57 20 49Z"/><circle cx="18" cy="76" r="3.5" fill="#ff939e"/>'
    const knot='<path d="M19 30C-1 10 26 -3 33 16Q39 29 19 30Z"/><path d="M14 19Q17 11 25 12" stroke="#fff" opacity=".28" stroke-width="2" fill="none"/>'
    const back=h===16?pair(knot):h===17?'<path d="M46 17C42 -9 85 0 88 26S88 59 97 64Q72 66 71 36Z"/><ellipse cx="56" cy="12" rx="10" ry="6" fill="#e56a63"/>':[pair(tail),'<circle cx="51" cy="14" r="14"/>','<path d="M16 39Q15 68 10 82Q28 90 50 75Q77 90 90 82L84 39Z"/>',pair(bun),'<rect x="14" y="27" width="72" height="46" rx="15"/>',pair(braid),tail,pair('<path d="M25 29Q2 34 12 52Q2 63 13 70Q9 85 27 83Q18 76 29 68Z"/>')][h]||''
    if(view==='rear') return `<g stroke="${ink}" stroke-width=".9" stroke-linejoin="round" fill="${lock}">
      <defs><radialGradient id="${id}" cx=".38" cy=".24" r=".78"><stop stop-color="${color}"/>
        <stop offset="1" stop-color="#291c30"/></radialGradient></defs>
      <g transform="translate(50 0) scale(1.11 1.05) translate(-50 0)">${back}</g>
      <ellipse cx="18" cy="51" rx="6" ry="8" fill="#ffccac"/>
      <ellipse cx="82" cy="51" rx="6" ry="8" fill="#ffccac"/>
      <path d="M15 39C15 -5 85 -5 85 39Q86 59 70 67L71 63Q64 70 49 71L52 68Q34 71 26 60L27 65Q15 57 15 39Z"/>
      ${[8,12,18].includes(h)?'<path d="M19 25L14 13L33 17L36 5L48 12L62 2L61 13L79 10L76 26" stroke="none"/>':
        h===9?'<path d="M16 40Q3 26 19 20Q19 4 37 10Q49 -4 60 9Q77 4 79 21Q95 25 84 40" stroke="none"/>':
        [11,19].includes(h)?'<path d="M61 10Q59 25 35 32M64 12Q72 15 78 28" fill="none" stroke="#ffd7b5" opacity=".34" stroke-width="3"/>':''}
      <g fill="none" stroke="#ffe3c8" opacity=".16" stroke-linecap="round">
        <path d="M23 28Q33 14 48 16M55 16Q70 18 76 29" stroke-width="3"/>
        <path d="M20 36Q25 21 41 20M56 20Q71 24 75 34M24 43Q25 58 37 62M77 40Q76 55 66 61"/>
      </g>
    </g>`
    const fringe=h===18?'M16 48Q11 9 50 8Q89 9 84 48L74 32L69 36L62 28Q52 36 39 36L44 30Q33 36 25 36Z':
      h===19?'M16 48Q10 11 50 8Q88 9 84 48Q72 40 67 25Q48 39 28 36L35 31Q24 34 16 48Z':
      h===15?'M16 45Q15 10 50 12Q85 12 84 45L74 34L67 36L61 30L52 35L48 30L40 35L32 30L27 37Z':[
      'M16 48L20 24Q50 -2 80 24L84 48Q67 40 63 26Q60 34 54 38L55 30Q42 41 26 40L30 34Z',
      'M16 50L18 23Q43 -2 80 22L84 49Q70 43 61 24Q49 40 21 41Z',
      'M16 47L18 23Q50 -3 82 23L84 47L76 37H60L57 31L56 38H41L39 32L38 38H24Z',
      'M16 49L18 24Q50 -1 81 24L84 49Q65 41 50 25Q41 39 16 49Z'
    ][h%4]
    const crown=h===12?'<path d="M16 34L10 25L20 26L16 15L32 18L32 8L47 13L59 3L60 13L76 9L75 21L87 17L82 36Q50 21 16 34Z"/>':h===9?Array.from({length:6},(_,i)=>`<circle stroke="none" cx="${20+i*12}" cy="${28-12*Math.sin(i*.63)}" r="11"/>`).join(''):h===14?'<path d="M42 16Q30 -1 55 3L49 8Q57 1 65 5L55 17Z"/>':''
    const jaw=[
      'M18 41C15 63 27 76 50 76S85 63 82 41',
      'M20 41C20 62 33 76 50 76S80 62 80 41',
      'M19 41C18 60 30 69 44 75Q50 77 56 75C70 69 82 60 81 41',
      'M18 41L19 57Q20 74 50 76Q80 74 81 57L82 41',
      'M18 41C18 50 12 55 18 64Q25 76 50 76T82 64C88 55 82 50 82 41'
    ][shape]
    const lid=eyes===7?'M28 49C30 41 42 41 44 49Q36 42 28 49Z':'M26 45Q28 47 31 45C36 41 43 44 44 49Q37 41 28 50Z'
    const eye=`<g stroke="none">
      <path d="M28 49Q35 39 44 48Q45 58 36 58Q28 58 28 49" fill="#fffdf9"/>
      <ellipse cx="36" cy="51" rx="5.9" ry="7" fill="url(#${id}e)"/>
      <ellipse cx="36" cy="50" rx="3.8" ry="5" fill="#302333"/>
      <path d="M33 55Q36 58 39 55" stroke="#ffcb87" stroke-width="1.1" fill="none"/>
      <circle cx="34" cy="47.5" r="2.1" fill="#fff"/><circle cx="39" cy="52" r="1" fill="#fff"/>
      <path d="${lid}" fill="${ink}"/>
    </g>`
    const closed='<path d="M29 52Q35 43 43 52" fill="none" stroke-width="2.3"/>'
    const almond='<g transform="translate(0 12.75) scale(1 .75)">'+eye+'</g>'
    const expression=[eye,closed,eye,almond,'<ellipse cx="36" cy="51" rx="3" ry="4" fill="#45222a"/><circle cx="35" cy="49" r="1" fill="white" stroke="none"/>',
      '<path d="M28 49Q36 56 43 49M29 50L27 50" fill="none" stroke-width="2.2"/>',
      '<g transform="rotate(10 36 51)">'+almond+'<path d="M28 49L25 47" stroke-width="1.6"/></g>',eye][eyes]
    const mouths=[
      '<path d="M44 62Q50 63 56 62C55 71 45 71 44 62Z" fill="#ae4850"/><path d="M46 66Q50 64 54 66Q50 71 46 66" fill="#ff9993" stroke="none"/>',
      '<path d="M45 63Q50 68 55 63" fill="none" stroke-width="1.45"/>',
      '<ellipse cx="50" cy="65" rx="2.8" ry="3.4" fill="#dd7375"/>',
      '<path d="M47 64V66A3 3 0 0 0 53 66V64" fill="#ff8991"/><path d="M44 62Q50 66 56 62" fill="none"/>',
      '<path d="M44 62H56Q51 75 44 62Z" fill="#d65a64"/><path d="M46 62L49 65L51 62" fill="white" stroke-width=".5"/>',
      '<path d="M45 64Q48 66 50 64Q52 66 55 64" stroke-width="1.4" fill="none"/>'
    ]
    const frame=['','#392b32','#bd4859','#315489','#ae7230','#74519d','#523b3b'][specs]
    const lens=specs===3?'<rect x="25" y="42" width="22" height="17" rx="4"/>':specs===6?'<path d="M25 46Q27 63 40 58Q47 56 47 46"/>':`<ellipse cx="36" cy="50" rx="11" ry="${specs===5?8:10.5}"/>`
    return `<g stroke="${ink}" stroke-width=".9" stroke-linejoin="round" stroke-linecap="round">
      <defs><radialGradient id="${id}" cx=".38" cy=".22" r=".8"><stop stop-color="${color}"/><stop offset=".55" stop-color="${color}"/><stop offset="1" stop-color="#291c30"/></radialGradient>
      <radialGradient id="${id}s"><stop stop-color="#fff6eb"/><stop offset="1" stop-color="#ffd6bd"/></radialGradient>
      <linearGradient id="${id}e" x2="0" y2="1"><stop stop-color="#251d2d"/><stop offset="1" stop-color="#bf7143"/></linearGradient>
      <radialGradient id="${id}b"><stop stop-color="#ff7881" stop-opacity=".66"/><stop offset="1" stop-color="#ff8792" stop-opacity="0"/></radialGradient></defs>
      <g fill="${lock}"><g class="hairBack">${back}</g><ellipse cx="50" cy="38" rx="35" ry="31"/></g>
      <g fill="#ffc5a1">${pair('<ellipse cx="19" cy="52" rx="6" ry="7"/>')}</g>
      <path fill="url(#${id}s)" d="${jaw}Q71 18 50 17Q28 18 18 41Z"/>
      ${cheek===4?'':pair(`<ellipse cx="27" cy="59" rx="8" ry="4.7" fill="url(#${id}b)" stroke="none"/>`+['','<path d="M24 58h.4m3 2h.4m2 -2h.4" stroke="#a65d47"/>','<path fill="#ea5c79" stroke="none" d="M27 58Q21 54 27 63Q33 54 27 58"/>','<path fill="#ffdc54" stroke="none" d="M27 55L28 58H31L29 60L30 63L27 61L24 63L25 60L23 58H26Z"/>'][cheek])}
      ${pair('<path d="M30 40Q35 37 41 39" fill="none" stroke="#8b5044" stroke-width="1.2"/>')}
      <g class="${eyes===1||eyes===5?'':'schoolEyes'}">${eyes===2?eye:pair(expression)}</g>
      ${eyes===1||eyes===5?'':`<g class="schoolLids" opacity="0">${eyes===2?closed:pair(closed)}</g>`}
      ${eyes===2?'<g transform="translate(100 0) scale(-1 1)">'+closed+'</g>':''}
      <path d="M49 58Q50 59 51 58" stroke="#e89c80" fill="none"/>
      <path class="restingMouth" display="none" d="M46 64Q50 66 54 64" fill="none" stroke-width="1.6"/>
      <g class="schoolMouth">${mouths[smile]}
        ${smile===1||smile===5?`<g class="schoolSpeech" opacity="0">${mouths[0]}</g>`:''}
      </g>
      <g fill="${lock}"><path d="${fringe}" stroke="none"/>${crown}
      <path d="M21 26Q31 11 47 13L42 15L49 15Q33 18 21 26M58 14Q71 15 77 25L68 20L69 22Z" fill="white" stroke="none" opacity=".19"/>
      ${pair('<path d="M16 39Q16 51 23 56L22 42L26 32Z" stroke="none"/>')}
      ${h===16?pair('<path d="M18 28L13 46M19 28L17 40" stroke="#e94f52" stroke-width="2"/><circle cx="18" cy="27" r="4" fill="#df4049"/><circle cx="18" cy="27" r="2" fill="#ffe796" stroke="none"/>'):''}
      ${h===13?'<path fill="#ffc547" d="M16 29Q50 17 84 29L84 36Q50 25 16 36Z"/>':''}
      ${h===1?'<path d="M32 17Q50 11 68 17" fill="none" stroke="#ef9099" stroke-width="3"/>':''}</g>
      ${frame?`<g fill="none" stroke="${frame}" stroke-width="1.7">${pair(lens+'<path d="M25 48L19 46"/>')}<path d="M47 49Q50 47 53 49"/></g>`:''}
    </g>`
  }
  return {draw,lists,colors,normalize,key,fresh,separate}
})()
