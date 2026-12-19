'use strict'
// Separate SVG layers share the same eye line and chin anchor as the classic heads.
const Faces = (()=>{
  const lists={
    hair:['双马尾','丸子头','长直发','双团子','学生头','麻花辫','侧马尾','微卷发','碎短发','小卷毛','西瓜头','侧分','刺猬头','运动头','小揪揪','短刘海'],
    tone:['墨黑','栗棕','焦糖','红茶','深蓝','葡萄','亚麻','银灰'],
    shape:['圆脸','鹅蛋脸','瓜子脸','方圆脸','小包子'],
    eyes:['星光','月牙','眨眼','杏仁','豆豆'],
    smile:['开心','微笑','惊喜','吐舌','小虎牙'],
    specs:['无眼镜','黑圆框','玫瑰框','蓝方框','金丝框','紫椭圆','半框'],
    cheek:['桃粉','雀斑','爱心','星星','无腮红']
  }
  const colors=['#34303d','#63382b','#a35833','#883c43','#374e74','#694982','#bb8352','#9294a3']
  const fields=Object.keys(lists)
  function normalize(d) {
    return Object.fromEntries(fields.map(k=>[k,Number.isInteger(d?.[k]) && lists[k][d[k]] ? d[k]:0]))
  }
  function key(p) {
    return p.design?'d'+Object.values(normalize(p.design)).join('-'):'a'+(p.avatar??p.face)
  }
  function fresh(p,used,seed) {
    const boy=p.gender==='男'
    for(let i=0;i<800;i++){
      const n=(seed+i)%800
      const design=normalize({hair:(boy?8:0)+n%8,tone:Math.floor(n/8)%8,
        shape:(n+Math.floor(n/64))%5,eyes:Math.floor(n/5)%5,smile:(n+Math.floor(n/320))%5,
        specs:n%3===0?1+Math.floor(n/3)%6:0,cheek:n%5})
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
  function draw(input) {
    const {hair:h,tone,shape,eyes,smile,specs,cheek}=normalize(input)
    const id='locks'+serial++, ink='#462833', color=colors[tone]
    const pair=s=>s+'<g transform="translate(100 0) scale(-1 1)">'+s+'</g>'
    const lock=`url(#${id})`
    const bun='<circle cx="22" cy="21" r="15"/><path d="M11 24Q10 8 27 11" fill="none" stroke="#fff" opacity=".26" stroke-width="3"/>'
    const tail='<path d="M26 26C-1 18 6 47 4 54Q1 63 12 71Q6 60 17 53Q28 44 26 26Z"/><circle cx="20" cy="29" r="5" fill="#f4919d"/>'
    const braid='<path d="M20 49Q5 54 14 63Q6 70 16 74Q13 82 23 89L22 76Q29 71 21 65Q27 57 20 49Z"/><circle cx="18" cy="76" r="3.5" fill="#ff939e"/>'
    const back=[pair(tail),'<circle cx="51" cy="14" r="14"/>','<path d="M16 39Q15 68 10 82Q28 90 50 75Q77 90 90 82L84 39Z"/>',pair(bun),'<rect x="14" y="27" width="72" height="46" rx="15"/>',pair(braid),tail,pair('<path d="M25 29Q2 34 12 52Q2 63 13 70Q9 85 27 83Q18 76 29 68Z"/>')][h]||''
    const fringe=h===15?'M16 45Q15 10 50 12Q85 12 84 45L74 34L67 36L61 30L52 35L48 30L40 35L32 30L27 37Z':[
      'M16 48L20 24Q50 -2 80 24L84 48Q67 40 63 26Q60 34 54 38L55 30Q42 41 26 40L30 34Z',
      'M16 50L18 23Q43 -2 80 22L84 49Q70 43 61 24Q49 40 21 41Z',
      'M16 47L18 23Q50 -3 82 23L84 47L76 37H60L57 31L56 38H41L39 32L38 38H24Z',
      'M16 49L18 24Q50 -1 81 24L84 49Q65 41 50 25Q41 39 16 49Z'
    ][h%4]
    const crown=h===12?'<path d="M16 34L10 25L20 26L16 15L32 18L32 8L47 13L59 3L60 13L76 9L75 21L87 17L82 36Q50 21 16 34Z"/>':h===9?Array.from({length:6},(_,i)=>`<circle stroke="none" cx="${20+i*12}" cy="${28-12*Math.sin(i*.63)}" r="11"/>`).join(''):h===14?'<path d="M42 16Q30 -1 55 3L49 8Q57 1 65 5L55 17Z"/>':''
    const jaw=['M18 41Q13 75 50 76Q87 75 82 41','M19 41Q22 74 50 76Q78 74 81 41','M19 41Q14 64 50 76Q86 64 81 41','M18 41L19 60Q20 76 50 76Q80 76 81 60L82 41','M18 41Q4 74 50 76Q96 74 82 41'][shape]
    const eye=`<ellipse cx="37" cy="50" rx="7.8" ry="8.5" fill="white" stroke="none"/><ellipse cx="37" cy="50" rx="5.6" ry="7.5" fill="#4a2530"/><ellipse cx="37" cy="54" rx="3.8" ry="2.6" fill="#ac6539" stroke="none"/><circle cx="35" cy="47" r="2.3" fill="white" stroke="none"/><circle cx="40" cy="52" r="1" fill="white" stroke="none"/><path d="M28 46Q37 38 44 46" stroke-width="1.7" fill="none"/>`
    const closed='<path d="M30 52Q36 43 43 52" fill="none" stroke-width="2.3"/>'
    const mouth=['<path d="M43 61Q50 59 57 61Q50 79 43 61Z" fill="#eb7980"/>','<path d="M44 62Q50 68 56 62" fill="none" stroke-width="1.4"/>','<ellipse cx="50" cy="64" rx="3.6" ry="4.5" fill="#dd7375"/>','<path d="M44 62Q50 65 56 62Q54 75 48 65Z" fill="#f37b90"/>','<path d="M43 61H57Q51 75 43 61Z" fill="#d65a64"/><path d="M46 61L49 65L51 61" fill="white"/>'][smile]
    const frame=['','#392b32','#bd4859','#315489','#ae7230','#74519d','#523b3b'][specs]
    const lens=specs===3?'<rect x="25" y="42" width="22" height="17" rx="4"/>':specs===6?'<path d="M25 46Q27 63 40 58Q47 56 47 46"/>':`<ellipse cx="36" cy="50" rx="11" ry="${specs===5?8:10.5}"/>`
    return `<g stroke="${ink}" stroke-width=".9" stroke-linejoin="round" stroke-linecap="round">
      <defs><radialGradient id="${id}" cx=".38" cy=".22" r=".8"><stop stop-color="${color}"/><stop offset=".55" stop-color="${color}"/><stop offset="1" stop-color="#291c30"/></radialGradient>
      <radialGradient id="${id}s"><stop stop-color="#fff2db"/><stop offset="1" stop-color="#ffcfb0"/></radialGradient></defs>
      <g fill="${lock}">${back}<ellipse cx="50" cy="38" rx="35" ry="31"/></g>
      <g fill="#ffc5a1">${pair('<ellipse cx="19" cy="52" rx="6" ry="7"/>')}</g>
      <path fill="url(#${id}s)" d="${jaw}Q71 18 50 17Q28 18 18 41Z"/>
      ${cheek===4?'':pair('<ellipse cx="27" cy="59" rx="6" ry="3" fill="#ff8792" opacity=".48" stroke="none"/>'+['','<path d="M24 58h.4m3 2h.4m2 -2h.4" stroke="#a65d47"/>','<path fill="#ea5c79" stroke="none" d="M27 58Q21 54 27 63Q33 54 27 58"/>','<path fill="#ffdc54" stroke="none" d="M27 55L28 58H31L29 60L30 63L27 61L24 63L25 60L23 58H26Z"/>'][cheek])}
      ${pair('<path d="M30 40Q35 37 41 39" fill="none" stroke="#8b5044" stroke-width="1.2"/>')}
      ${eyes===2?eye+'<g transform="translate(100 0) scale(-1 1)">'+closed+'</g>':pair([eye,closed,eye,'<g transform="translate(0 15) scale(1 .7)">'+eye+'</g>','<ellipse cx="37" cy="50" rx="3" ry="5" fill="#45222a"/>'][eyes])}
      ${mouth}
      <g fill="${lock}"><path d="${fringe}" stroke="none"/>${crown}
      <path d="M23 25Q30 15 41 14M46 14L50 13" stroke="white" stroke-width="3.2" opacity=".23" fill="none"/>
      ${h===13?'<path fill="#ffc547" d="M16 29Q50 17 84 29L84 36Q50 25 16 36Z"/>':''}
      ${h===1?'<path d="M32 17Q50 11 68 17" fill="none" stroke="#ef9099" stroke-width="3"/>':''}</g>
      ${frame?`<g fill="none" stroke="${frame}" stroke-width="1.7">${pair(lens+'<path d="M25 48L19 46"/>')}<path d="M47 49Q50 47 53 49"/></g>`:''}
    </g>`
  }
  return {draw,lists,colors,normalize,key,fresh,separate}
})()
