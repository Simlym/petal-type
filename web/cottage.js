'use strict'
const Cottage = (() => {
  // The first choice in each row is always available, including on old saves.
  const furniture=[
    ['墙纸',['奶油','蜜桃','薄荷'],[0,30,30]],
    ['地毯',['暖黄','玫瑰','海蓝'],[0,40,40]],
    ['窗边',['绿叶','向日葵','仙人掌'],[0,60,60]],
    ['书桌',['台灯','地球仪','闹钟'],[0,80,80]]
  ]
  const seasons=[
    ['春日花雨','🌸',['春风','花瓣','嫩芽','燕子','春雨']],
    ['夏日阵雨','💧',['雨伞','彩虹','雷雨','荷叶','蝉鸣']],
    ['秋日落叶','🍁',['枫叶','丰收','桂花','秋风','稻田']],
    ['冬日飘雪','❄️',['雪花','雪人','围巾','手套','冰雪']]
  ]
  const season=log=>Number.isInteger(log?.season) && seasons[log.season]?log.season:
    Math.floor(((new Date().getMonth()+10)%12)/3)
  function weather(log) {
    const n=season(log)
    return `<div class="weather sky${n}" aria-hidden="true">${Array.from({length:n===1?45:19},(_,i)=>
      `<i style="left:${i*37%100}%;top:${i*53%100}%;animation-delay:-${i*1.67}s">${n===1?'':seasons[n][1]}</i>`).join('')}</div>`
  }
  function interior(selected,badge,pet,log) {
    const [wall,rug,plant,desk]=selected
    const paint=['#ffedbc','#ffd7ce','#c8f0dd'][wall]
    const fabric=['#f3ad45','#e98596','#63b8d0'][rug]
    return `<div class="myRoom">
      <div class="bayWindow">${weather(log)}</div>
      <svg class="furnish" viewBox="0 0 600 480" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <pattern id="roomWall" patternUnits="userSpaceOnUse" width="36" height="36">
            <rect width="36" height="36" fill="${paint}"/><circle cx="12" cy="12" r="3.6" fill="#fff" opacity=".5"/>
          </pattern>
          <pattern id="roomFloor" patternUnits="userSpaceOnUse" width="160" height="72">
            <rect width="160" height="72" fill="#eab478"/><path d="M0 0H160M0 36H160M120 0V36M40 36V72" stroke="#bc8053" stroke-width="2"/>
          </pattern>
        </defs>
        <path fill="url(#roomWall)" fill-rule="evenodd" d="M0 0H600V331H0Z M62 57H312V234H62Z"/>
        <path fill="url(#roomFloor)" d="M0 328H600V480H0Z"/>
        <g stroke="#955635" stroke-width="4">
          <path d="M0 310H600V330H0" fill="#ffdb96"/>
          <rect x="60" y="55" width="254" height="180" rx="8" fill="none" stroke="#b17445" stroke-width="15"/>
          <path d="M187 58V235M64 139H309" stroke="#fff3d8" stroke-width="10"/>
          <rect x="37" y="231" width="300" height="14" rx="7" fill="#ffcd84"/>
          <path d="M31 38H341" stroke-width="9"/>
          <path d="M43 40H122Q125 112 70 159L90 228H32ZM332 40H252Q253 109 302 159L284 228H345Z" fill="#71c8b6"/>
          <path d="M40 156L72 152M302 152L339 156" stroke="#ffed9e" stroke-width="10"/>
          <rect x="394" y="52" width="132" height="117" rx="10" fill="#e9a363"/>
          <rect x="404" y="62" width="112" height="97" rx="5" fill="#fff9e4"/>
          <ellipse cx="267" cy="399" rx="213" ry="62" fill="${fabric}"/>
          <ellipse cx="267" cy="399" rx="195" ry="52" stroke="#fff4d9" stroke-dasharray="9 8"/>
          <path d="M308 268H561V372H539V293H330V368H308Z" fill="#b87543"/>
          <rect x="430" y="280" width="118" height="88" rx="6" fill="#ffca7f"/>
          <path d="M430 326H548M482 306H496M482 345H496"/>
          <rect x="294" y="260" width="280" height="22" rx="7" fill="#ffda94"/>
          ${desk===0?'<path d="M368 197V253M346 256H390" stroke-width="9"/><path d="M356 212V232" stroke-width="3"/><circle cx="356" cy="233" r="4" fill="#ffd535"/><path d="M344 175H392L406 213H330Z" fill="#ffbe57"/><path d="M344 205H394" stroke="#fff0ad" stroke-width="6"/>':''}
          <path d="M453 260V206H469V260Z" fill="#77c7b9"/><path d="M469 260V197H491V260Z" fill="#e98d7f"/>
          <path d="M494 204L512 200L526 256L508 260Z" fill="#f2c549"/>
          <path d="M74 295H145L134 352H85Z" fill="#ef9164"/>
          <rect x="66" y="285" width="85" height="16" rx="6" fill="#ffc679"/>
        </g></svg>
      <span class="wallSticker">${badge||'🌷'}</span><span class="potPlant">${['🌿','🌻','🌵'][plant]}</span>
      <span class="onDesk">${['','🌏','⏰'][desk]}</span>
      <div class="roomPet">${pet}</div>
    </div>`
  }
  function open({log,root,header,bind,leave,save,badge}) {
    leave()
    const owned=log.furniture=Array.isArray(log.furniture)?log.furniture:[]
    const selected=log.placed=furniture.map(([,items],i)=>{
      const j=log.placed?.[i]
      return Number.isInteger(j) && j>0 && j<items.length && owned.includes(i+'-'+j)?j:0
    })
    function render(message='选择喜欢的家具，自动保存') {
      root.innerHTML=header('','cottage')+`<div class="lifeHub cottage">
        <div>${interior(selected,badge(),Outings.companion(log),log)}
          <div class="seasonPicker">${['自动',...seasons.map(s=>s[0])].map((s,i)=>`<button data-season="${i-1}" aria-pressed="${i===0?!seasons[log.season]:log.season===i-1}">${s}</button>`).join('')}</div></div>
        <div class="roomTools"><strong role="status">${message}</strong>
          ${furniture.map(([name,items,costs],i)=>`<div><b>${name}</b>${items.map((item,j)=>{
            const price=owned.includes(i+'-'+j)?0:costs[j]
            return `<button data-place="${i}-${j}" aria-pressed="${selected[i]===j}" ${price>log.coins?'disabled':''}>${item}<small>${price?price+' 币':selected[i]===j?'✓ 使用中':'已拥有'}</small></button>`
          }).join('')}</div>`).join('')}
        </div></div>`
      bind()
      root.querySelectorAll('[data-season]').forEach(b=>b.onclick=()=>{
        log.season=+b.dataset.season
        save()
        render('窗外和校园 · '+seasons[season(log)][0])
      })
      root.querySelectorAll('[data-place]').forEach(b=>b.onclick=()=>{
        const key=b.dataset.place
        const [i,j]=key.split('-').map(Number)
        const cost=owned.includes(key)?0:furniture[i][2][j]
        if(cost>log.coins || selected[i]===j) return
        if(cost) {
          log.coins-=cost
          owned.push(key)
        }
        selected[i]=j
        save()
        render('换上了'+furniture[i][1][j]+(cost?'　−'+cost+' 币':''))
      })
    }
    render()
  }
  return {open,weather,words:seasons.flatMap(s=>s[2]),current:log=>seasons[season(log)]}
})()
