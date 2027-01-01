'use strict'
// Small enamel illustrations, all drawn in the same local coordinate system.
const medalArt=(()=>{
  const path=(d,c)=>`<path d="${d}" fill="${c}"/>`
  const dot=(x,y,r,c)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
  const mirror=s=>s+'<g transform="translate(100 0) scale(-1 1)">'+s+'</g>'
  const ink='#462c32',gold='#ffce42',milk='#fff6da',pink='#ff908c',red='#fa5744',blue='#48caff'
  const eyes=mirror(dot(40,49,2,ink)+path('M33 54h5',pink))+path('M46 55q4 5 8 0','none')
  const face=(color,ears,mark='')=>mirror(ears)+path('M25 49C25 18 75 18 75 49C75 76 25 76 25 49Z',color)+mark+eyes
  const ear=c=>path('M29 40Q17 5 44 30Z',c)
  const wing=path('M47 52Q28 20 18 27L24 38L19 37L28 51L24 51Q33 62 48 60',milk)
  const flame=path('M41 60L40 78L50 72L54 82L61 57',gold)
  const star=path('M50 23L58 39L77 42L63 55L66 73L50 64L34 73L37 55L23 42L42 39Z',gold)
  const art=[
    dot(43,49,19,'#f28b43')+path('M42 49q5 5 7-1c0-13-20-10-16 4q3 10 16 6','none')+path('M25 67Q56 68 57 45Q72 39 72 51L69 67Q55 76 25 67M60 44L58 33M69 44L73 32',gold)+dot(58,32,4,milk)+dot(73,32,4,milk)+dot(60,32,1,ink)+dot(75,32,1,ink),
    mirror(dot(31,62,8,'#abe378'))+dot(48,49,21,'#4fbe83')+path('M29 40L44 36L53 47L45 59H29M44 36V29M45 59L48 70','none')+dot(66,45,13,'#cbef6f')+dot(69,43,2,ink)+path('M65 50q5 4 10 0','none'),
    mirror(path('M42 38Q43 20 33 20M40 54L25 50M43 58L33 68M49 63L46 74','none')+dot(33,20,3,gold))+dot(52,58,11,red)+dot(50,41,16,'#fb8259')+mirror(dot(43,40,2,ink))+path('M47 46q3 4 6 0','none'),
    face('#f19846',ear('#a74e2f'),path('M34 58Q50 41 66 58Q50 76 34 58',milk)+path('M47 57v7h6v-7',milk)),
    face(milk,path('M35 37C13 12 43 5 44 35',milk)+path('M36 24l3 8',pink)),
    face('#ffb64c',ear(gold),mirror(path('M26 50L20 48M27 54L20 56M44 30L45 36','none'))),
    face(milk,path('M39 33Q25 18 21 51Q28 59 39 33','#a56035'),dot(39,47,8,'#ffbc6e')+dot(50,53,3,ink)),
    mirror(ear('#ce7443'))+path('M33 50Q27 22 50 28Q76 24 66 52C86 83 16 83 33 50','#e29353')+path('M31 40Q34 17 62 26L48 40L49 32Z','#774235')+eyes+mirror(dot(44,64,1,ink)),
    face(gold,dot(32,31,9,gold)+dot(32,31,4,ink),mirror(dot(33,43,2,ink)+dot(41,36,2,ink)+path('M37 50L40 58','none'))),
    mirror(wing)+path('M32 47Q48 13 66 44L70 66L59 62L52 70L41 62L30 66',milk)+mirror(path('M37 40L48 45','none')+dot(42,45,2,ink))+path('M41 51Q51 41 60 51L50 63Z',gold),
    path('M19 61L30 60Q38 32 54 32L52 22L66 31Q77 32 73 42L81 47Q53 46 46 61L55 70L39 66L27 75L31 65Z',blue)+dot(65,38,2,ink),
    path('M41 44L18 28L37 53L25 70L52 59L75 70L62 49L77 22L54 40Z','#78a6ce')+dot(51,45,10,milk)+path('M48 46L62 48L52 54Z',gold)+dot(53,43,2,ink),
    path('M22 61L24 48L35 45L45 32H61L70 45L79 50V61Z',red)+path('M40 45L47 36H59L65 45Z',blue)+mirror(dot(35,61,8,ink)+dot(35,61,3,milk)),
    path('M22 62Q31 34 58 29H71V63Z',milk)+path('M32 48L48 35H55L49 48ZM58 38H69V46H58Z',blue)+path('M29 55H71L71 60H26Z','#4489db'),
    path('M31 67L20 55L38 56L49 44L22 34L29 29L59 35Q85 17 72 39L64 46L70 72L64 77L54 54L41 65L42 78Z',milk)+path('M58 37L64 43',red),
    '<g transform="rotate(32 50 50)">'+flame+path('M39 49L28 67L50 60L72 67L61 49',red)+path('M39 60Q31 40 50 17Q69 40 61 60Z',milk)+path('M41 30L50 17L59 30Z',red)+dot(50,43,6,blue)+'</g>',
    path('M25 54L72 22L61 41L79 32L54 67Z','#ff8941')+'<g transform="translate(11 25) scale(.64)">'+star+'</g>',
    dot(50,46,18,blue)+path('M25 47Q50 39 75 47Q88 53 69 60Q50 67 31 60Q12 53 25 47','#b7a2ff')+mirror(dot(35,53,3,gold))+dot(50,54,3,milk),
    path('M55 20L27 54H45L39 79L74 41H55L66 20Z',gold),
    path('M23 35L39 45L50 23L61 45L77 35L68 65H32Z',gold)+path('M32 60H68V67H32Z','#ff934c')+path('M50 39L57 49L50 57L43 49Z','#f9568c')+mirror(dot(23,34,4,milk))+dot(50,23,4,milk),
    star,
    // Apple, mole, frog and garden shield.
    path('M49 35Q29 21 25 42C20 55 37 78 50 69C66 78 82 51 73 39Q65 26 49 35Z',red)+path('M50 35Q51 22 46 19','none')+path('M51 29Q54 15 71 21Q65 32 51 29','#99df57')+'<path d="M32 46Q33 40 38 39" fill="none" stroke="white" stroke-width="4"/>'+eyes,
    path('M24 61C21 12 79 12 76 61','#985135')+dot(50,54,12,milk)+mirror(dot(39,43,3,ink))+dot(50,49,5,pink)+path('M45 56Q50 62 55 56','none')+path('M19 66Q32 54 46 62Q68 53 81 66Z','#c88946')+mirror(dot(33,60,6,'#ffb48e')),
    dot(50,49,25,'#8fd24a')+mirror(dot(37,34,10,'#8fd24a')+dot(37,34,7,milk)+dot(38,35,3,ink)+dot(32,49,3,pink))+path('M31 60Q50 48 69 60Q50 82 31 60Z',milk)+path('M41 47Q50 56 59 47','none'),
    path('M26 30Q40 30 50 20Q60 30 74 30Q78 60 50 76Q22 60 26 30Z',gold)+path('M32 36L50 28L68 36Q68 56 50 68Q32 56 32 36Z','#4baf71')+path('M45 56Q31 37 61 38Q63 60 45 56L40 61L54 45',milk),
    // Target, gem, calendar, checklist, book and speech bubble.
    dot(50,48,24,milk)+dot(50,48,18,red)+dot(50,48,12,milk)+dot(50,48,6,red)+path('M50 48L73 25L68 24L77 16L78 23L84 24L76 32L74 27',gold),
    path('M24 40L36 27H64L76 40L50 69Z',blue)+path('M25 40H75M36 28L42 40L50 67L59 40L64 28M42 40L50 27L59 40','none'),
    path('M28 29H72V66H28Z',milk)+path('M28 29H72V39H28ZM38 24V33M62 24V33',red)+path('M39 51L46 57L61 44','none'),
    path('M32 26H68V68H32Z',milk)+path('M42 23H58V32H42Z',gold)+path('M39 42L42 45L47 39M51 43H61M39 55L42 58L47 52M51 56H61','none'),
    mirror(path('M50 33Q36 24 25 30V61Q37 58 50 66Z',milk)+path('M32 41L43 43M32 49L43 51','none')),
    path('M26 40C26 18 74 18 74 40V51Q74 62 49 60L35 69L38 60Q26 58 26 49Z',milk)+dot(39,43,2,ink)+dot(50,43,2,ink)+dot(61,43,2,ink),
    path('M30 43H70V68H30Z',milk)+path('M22 45L50 22L78 45Z',red)+path('M44 68V51H56V68Z',gold),
    dot(40,40,13,gold)+dot(40,40,5,milk)+path('M47 50L53 45L74 62L68 68L64 64L60 68L55 63L59 59Z',gold),
    path('M50 68C-9 27 38 15 50 36C62 15 109 27 50 68Z',pink),
    path('M29 29H71L66 46Q62 58 50 58Q38 58 34 46ZM50 58V66M38 66H62',gold)+mirror(path('M30 34H23Q21 50 36 50','none'))+dot(50,42,6,milk)
  ]
  return (i,mark='')=>{
    const color=['#4ab780','#eb8a37','#338bde','#9970ef','#49369e'][i<5?0:i<10?1:i<12?2:i<15?3:4]
    return `<svg class="enamel" aria-hidden="true" viewBox="0 0 100 112" stroke="#743e25" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
      ${mirror(path('M27 72L17 108L34 101L44 110L50 80',i<10?red:'#7362c9'))}
      ${dot(50,51,46,'#c77b2a')+dot(50,47,45,'#ffe995')+dot(50,47,39,gold)+dot(50,47,35,color)}
      <path d="M17 45A33 33 0 0 1 81 36Q53 22 17 45" stroke="none" fill="white" opacity=".24"/>
      <g stroke="${ink}">${art[i]}</g>
      ${mirror(path('M15 31l2 7 6 2-6 2-2 7-2-7-6-2 6-2Z','white'))}
      <path d="M34 11Q50 3 64 10" stroke="white" stroke-width="4" fill="none"/>
      ${mark?`<rect x="28" y="73" width="44" height="20" rx="8" fill="#fff6d0"/><text x="50" y="89" fill="#54381b" stroke="none" font-size="16" font-weight="900" text-anchor="middle">${mark}</text>`:''}
    </svg>`
  }
})()
