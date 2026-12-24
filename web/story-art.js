// Shared vector artwork. Each character is drawn on a 100-unit square.
window.StoryArt = (() => {
  const repeat = (n, draw) => Array.from({length:n}, (_,i)=>draw(i)).join('')
  const paints = {
    leaf:['#e4ff83','#79c73e','#218264'], honey:['#fffda0','#ffca38','#ed7725'],
    berry:['#ffb5bf','#fa5676','#bf375e'], ice:['#efffff','#76eaff','#4889d3'],
    cream:['#fff','#fff8df','#ffc998'], wood:['#ffd395','#d88340','#8c4635'],
    grape:['#ebcaff','#aa81ed','#5952aa'], sky:['#c1f7ff','#4dc2ea','#376da1']
  }
  const fill = color => 'url(#story-'+color+')'
  const oval = (x,y,a,b,c) => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill(c)}"/>`
  const path = (d,c) => `<path d="${d}" fill="${c?fill(c):'none'}"/>`
  const pair = shape => shape+'<g transform="translate(100 0) scale(-1 1)">'+shape+'</g>'
  const face = (x,y,s=1) => `<g transform="translate(${x} ${y}) scale(${s})" stroke="none">
    ${pair('<ellipse cx="30" cy="7" rx="7" ry="4" fill="#ff8284" opacity=".78"/><g class="bud-eye"><ellipse cx="37" cy="0" rx="4.4" ry="6.4" fill="#462d39"/><circle cx="36" cy="-2" r="1.9" fill="white"/><circle cx="38" cy="3" r=".9" fill="#ffdfbf"/></g>')}
    <path d="M45 6q5 7 10 0" fill="none" stroke="#5d3433" stroke-width="2.7"/></g>`
  const sprout = pair(path('M50 91Q13 98 9 69Q38 63 50 91Z','leaf')+path('M49 90l-23-12'))
  const petals = (color,n) => repeat(n,i=>`<g transform="rotate(${360*i/n} 50 42)">${oval(50,19,12,16,color)}</g>`)
  const buds = path('M50 87Q37 62 54 43','leaf')+sprout
  const shine = '<ellipse cx="35" cy="30" rx="9" ry="5" transform="rotate(-25 35 30)" fill="white" opacity=".65" stroke="none"/>'
  const antenna = pair(path('M39 47Q38 14 23 13')+oval(22,13,5,5,'honey'))
  const feet = pair(oval(29,82,13,8,'wood'))
  const crown = path('M26 31L16 6L38 17L50 2L62 17L84 6L74 31Z','honey')+oval(50,20,5,6,'berry')
  const wings = pair(path('M48 58C-3 95 3 49 18 52C-13 14 24 5 48 44Z','grape')+oval(20,37,7,9,'ice'))
  const claws = pair(path('M28 73Q3 77 13 47M33 69L9 83M36 78L20 92')+
    path('M22 54Q-3 51 5 25L14 35L21 22Q35 39 22 54Z','berry'))
  const crab = claws+oval(50,60,32,24,'berry')+face(0,58)
  const characters = [
    buds+petals('cream',9)+oval(50,42,26,25,'honey')+shine+face(10,41,.8),
    buds+oval(46,43,34,31,'leaf')+path('M65 36Q78 41 86 31V61Q80 54 65 57','leaf')+oval(86,46,9,16,'leaf')+oval(88,46,4,10,'wood')+shine+face(-2,47,.85),
    sprout+path('M50 8C46 25 10 29 12 63C14 105 87 102 88 63C89 35 57 25 50 8Z','wood')+path('M13 68Q50 80 87 68Q80 95 50 93Q19 94 13 68Z','cream')+face(0,51)+pair(path('M30 39l11 4')),
    buds+repeat(6,i=>`<g transform="rotate(${i*60} 50 44)">${path('M50 2L65 24L50 49L35 24Z','ice')}</g>`)+oval(50,44,25,24,'sky')+face(10,43,.8),
    path('M52 37Q42 8 74 7')+path('M50 23Q21 28 21 5Q47 1 50 23Z','leaf')+oval(50,57,37,34,'berry')+face(0,57)+shine+path('M66 12L79 12L85 2L87 14L98 20L84 22L79 31L75 19Z','honey'),
    sprout+repeat(9,i=>`<g transform="rotate(${i*40} 50 52)">${path('M42 25L50 7L58 25Z','cream')}</g>`)+oval(50,52,34,34,'leaf')+pair(path('M30 27Q15 49 32 75'))+face(0,51)+oval(49,17,14,10,'berry'),
    feet+oval(78,62,17,19,'leaf')+oval(59,60,21,23,'honey')+antenna+oval(35,54,30,29,'leaf')+face(-10,54,.9),
    oval(52,78,44,12,'honey')+oval(63,48,32,32,'berry')+path('M40 55C25 23 86 12 83 50S42 70 53 48Q60 36 68 50')+oval(26,62,22,24,'honey')+face(-9,60,.7),
    feet+antenna+oval(52,57,41,32,'sky')+oval(41,59,31,24,'cream')+face(-4,62,.9)+path('M7 50Q10 12 48 19Q81 20 83 51Z','sky')+path('M33 19L31 48H51L56 19Z','ice'),
    pair(path('M42 68Q12 32 6 52L25 88H8','leaf'))+antenna+oval(50,54,31,26,'leaf')+face(0,54)+feet,
    pair(oval(50-24,29,17,24,'ice'))+oval(50,57,40,28,'honey')+path('M59 32Q73 56 59 82L72 79Q85 56 72 36Z','wood')+face(-12,57)+shine,
    feet+oval(50,57,45,34,'grape')+oval(50,62,33,24,'cream')+face(-10,62,1.2)+pair(path('M27 46l14 6'))+crown,
    sprout+oval(50,63,27,27,'cream')+path('M9 49C6 6 80 -22 92 49Q50 64 9 49Z','grape')+
      oval(35,29,9,8,'cream')+oval(66,34,7,6,'cream')+pair(path('M32 64q5 8 10 0'))+path('M47 74q3 3 6 0'),
    buds+pair(oval(28,41,24,25,'berry')+path('M8 33Q26 20 46 43M19 38Q27 31 40 36')+face(0,45,.56)),
    oval(50,81,46,12,'leaf')+pair(path('M49 81Q9 83 5 42Q47 47 49 81Z','ice'))+
      path('M50 7Q3 61 50 80Q97 61 50 7Z','ice')+face(15,48,.7)+shine,
    wings+antenna+oval(50,57,20,29,'honey')+face(15,48,.7),
    wings+oval(50,57,25,32,'ice')+face(10,52,.8)+crown,
    crab,crab+crown+pair(path('M32 45l9 4')),
    pair(path('M38 44L15 23L13 4L23 19L30 6L29 24L45 34Z','ice')+
      oval(19,45,14,10,'sky'))+oval(50,56,33,34,'ice')+face(0,52)+oval(50,67,7,4,'grape')+crown,
    pair(path('M33 39L5 13L9 53L26 46Z','honey'))+oval(50,54,39,34,'berry')+
      oval(50,70,25,15,'honey')+pair(oval(40,67,3,4,'wood'))+face(0,46)+crown,
    pair(path('M50 48Q-15 -13 9 53Q-1 98 48 75Z','berry')+oval(20,41,9,13,'honey')+
      oval(23,66,11,10,'ice'))+oval(50,57,24,34,'grape')+face(10,53,.8)+crown
  ]
  const defs = '<svg class="defs" aria-hidden="true"><defs>'+Object.entries(paints).map(([id,c])=>
    `<radialGradient id="story-${id}" cx=".36" cy=".22" r=".8"><stop stop-color="${c[0]}"/><stop offset=".67" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></radialGradient>`
  ).join('')+characters.map((body,i)=>`<symbol id="bud${i}" viewBox="0 0 100 100"><g stroke="#593b36" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`).join('')+'</defs></svg>'
  const sprite = i => `<svg class="story-art" aria-hidden="true"><use href="#bud${i}"/></svg>`
  const chest=`<svg class="story-chest" viewBox="0 0 160 124" aria-hidden="true">
    <g stroke="#743f2d" stroke-width="4" stroke-linejoin="round">
      <ellipse fill="#c886402e" stroke="none" cx="80" cy="116" rx="74" ry="7"/>
      <g class="story-lid">
        <path fill="#db6837" d="M18 66V31Q18 12 38 12H122Q142 12 142 31V66Z"/>
        <rect x="26" y="22" width="108" height="38" rx="10" fill="#873b30"/>
        <path fill="none" stroke="#ffda64" d="M23 58V30Q23 17 37 17H123Q137 17 137 32V58"/>
      </g>
      <g class="story-loot" fill="#ffd454" stroke="#c47b20">
        ${repeat(7,i=>oval(29+i*17,63-Math.sin(i*.52)*12,12,13,'honey'))}
      </g>
      <path fill="#d96335" d="M17 62H143L138 111H22Z"/>
      <path stroke="#ff9e55" d="M25 83H135M26 99H134"/>
      <path fill="#ffce56" d="M14 59H146V71H134V112H121V71H39V112H26V71H14Z"/>
      <rect x="64" y="61" width="32" height="31" rx="7" fill="#ffe186"/>
      <path d="M80 69L88 77L80 85L72 77Z" fill="#37ced0"/>
    </g></svg>`
  const shovel=`<svg class="story-art" viewBox="0 0 100 100" aria-hidden="true">
    <g transform="rotate(40 50 50)" stroke="#593b36" stroke-width="3.2" stroke-linejoin="round">
      ${path('M44 18H56V66H44Z','wood')}
      <path fill-rule="evenodd" fill="${fill('berry')}" d="M35 1H65Q69 1 68 7Q66 27 50 27Q34 27 32 7Q31 1 35 1ZM41 9H59Q57 19 50 19Q43 19 41 9Z"/>
      ${path('M44 49H56L59 57L75 59Q76 88 50 101Q24 88 25 59L41 57Z','ice')}
      <path d="M50 61V89Q65 80 68 65Z" fill="#42699a" opacity=".4" stroke="none"/>
      <path d="M32 66Q33 75 39 81" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/>
      ${oval(50,56,3,3,'honey')}
    </g></svg>`
  return {defs,sprite,chest,shovel}
})()
