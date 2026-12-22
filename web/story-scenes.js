// Map and battle share the same horizon. Paths use the same coordinates as
// the stage buttons, even when the window changes aspect ratio.
window.StoryScenes = (() => {
  const repeat=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
  const stops=[[11,25],[30,18],[49,25],[68,18],[87,25],
    [87,69],[68,79],[49,69],[30,79],[11,69]]
  const road='M110 100 C200 100 210 72 300 72 S400 100 490 100 S590 72 680 72 S780 100 870 100 C992 100 992 276 870 276 S770 316 680 316 S580 276 490 276 S390 316 300 316 S200 276 110 276'
  function trail() {
    return `<svg class="story-road" viewBox="0 0 1000 400" preserveAspectRatio="none" aria-hidden="true">
      <path d="${road}" stroke="#61442266" stroke-width="30" transform="translate(0 4)"/>
      <path d="${road}" stroke="#ae713a" stroke-width="28"/>
      <path d="${road}" stroke="#ffefbe" stroke-width="25"/>
      <path d="${road}" stroke="#efc07a" stroke-width="21"/>
      <path d="${road}" stroke="#fff3bf" stroke-width="3" stroke-linecap="round" stroke-dasharray="7 9"/>
    </svg>`
  }
  const palettes=[
    ['#fb7397','#fff6e1','#579a44','#a6d956'],
    ['#b7a0fe','#fff395','#36466c','#6c86a7'],
    ['#ff9cd5','#fffad7','#0f8c85','#8ade93'],
    ['#9ce1ff','#fff','#457999','#b6eded'],
    ['#ff9954','#ffdc64','#743849','#b04f3c'],
    ['#ff9ace','#fffac4','#8e5ac7','#e4a8f2']
  ]
  function scenery(chapter) {
    const [pink,light,shade,leaf]=palettes[chapter]
    const flower=repeat(6,i=>`<ellipse cy="-8" rx="5" ry="8" transform="rotate(${60*i})"/>`)+
      '<circle r="5" fill="#ffbc37"/>'
    const bush=repeat(10,i=>`<g transform="translate(${i*155-15} ${664+Math.sin(i*12)*10})">
      <ellipse rx="112" ry="39" fill="${shade}"/><ellipse cy="-3" rx="85" ry="30" fill="${leaf}"/>
      ${repeat(4,j=>`<g transform="translate(${j*40-60} ${-20+Math.cos(i+j*3)*15}) scale(${j%2 ? .6 : 1})" fill="${j%2?pink:light}">${flower}</g>`)}</g>`)
    const reeds=repeat(8,i=>`<path transform="translate(${i*8} 0) rotate(${i*8-20})" d="M0 0Q-24 -85 1 -132Q16 -65 0 0" fill="${i%2?leaf:shade}"/>`)
    const edge=`<g transform="translate(-16 664)">${reeds}<g transform="translate(54 -75) scale(1.6)" fill="${pink}">${flower}</g></g>`
    const pond=`<path fill="#237985" d="M0 231Q177 145 394 220T866 216T1400 195V660H0Z"/>
      <path fill="#72dcdc" d="M0 242Q177 156 394 231T866 227T1400 206V660H0Z"/>
      <path fill="#399ec3" d="M0 250Q177 164 394 239T866 235T1400 214V660H0Z"/>
      ${repeat(85,i=>`<ellipse cx="${i*97%1400}" cy="${336+i*83%288}" rx="${(i%5+2)*5}" ry="2" fill="#b9fff9" opacity=".45"/>`)}`+repeat(22,i=>`<g transform="translate(${i*173%1390} ${240+i*131%380})">
      <ellipse rx="32" ry="12" fill="#dafffd77"/><ellipse rx="28" ry="10" fill="#52ac61"/>
      <ellipse cy="-3" rx="28" ry="10" fill="#9be16d"/>
      <g transform="translate(-6 -10) scale(.7)" fill="#ffd6eb">${flower}</g></g>`)
    const sparks=repeat(55,i=>`<path transform="translate(${i*151%1390} ${(i*107+25)%612}) scale(${.3+(i%4)*.21})"
      fill="${light}" d="M0 -13Q1 -1 9 0Q1 1 0 13Q-1 1 -9 0Q-1 -1 0 -13"/>`)
    return `<svg class="story-scenery" viewBox="0 0 1400 660" preserveAspectRatio="none" aria-hidden="true">
      ${chapter===2?pond:''}<g opacity=".8">${sparks}</g>${bush}${edge}
      <g transform="translate(1400 0) scale(-1 1)">${edge}</g></svg>`
  }
  return {scenery,trail,stops}
})()
