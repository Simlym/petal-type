'use strict'
// Each outing supplies a fresh round. Classroom owns the keyboard, timing and saves.
const Outings = (() => {
  const goods=[
    ['铅笔','✏️'],['尺子','📏'],['笔记本','📓'],['彩笔','🖍️'],['剪刀','✂️'],['画笔','🖌️'],
    ['牛奶','🥛'],['面包','🍞'],['苹果','🍎'],['饼干','🍪'],['香蕉','🍌'],['果汁','🧃']
  ]
  const names=list=>list.map(([name])=>name)
  function shop({log,num,shuffle,students,item,esc}) {
    const customers=shuffle(students.slice())
    const orders=[goods.slice(0,6),goods.slice(6),goods].map((stock,i)=>({
      who:customers[i%customers.length], goods:shuffle(stock.slice()).slice(0,2)
    }))
    const level=()=>1+Number(log.sales>=3)+Number(log.sales>=9)
    log.sales=num(log.sales)
    const start=level()
    return {
      queue:customers.length?orders.flatMap(order=>names(order.goods).map(item)):[],
      draw(i) {
        const {who,goods}=orders[Math.floor(i/2)]
        return `<div class="awning"></div>
          <div class="lifePerson">${Characters.draw(who,true)}</div>
          <div class="shopSlip"><small>第 ${Math.floor(i/2)+1} 单　·　${esc(who.name)}</small>
            <strong>我想买${names(goods).join('和')}。</strong>
            <div class="itemRow">${goods.map(([name,icon],j)=>`<div class="${j===i%2?'picked':j<i%2?'packed':''}"><span>${icon}</span>${name}</div>`).join('')}</div>
          </div>
          <div class="shopDesk"><b>${['','实习店员','小小店长','明星店长'][level()]}　·　已送出 ${log.sales} 单</b>
            <div class="paperBag"><span>${i%2?goods[0][1]:''}</span>花瓣小店</div></div>`
      },
      success(i) {
        if(state.animate) {
          const icon=$('.picked span'), from=icon.getBoundingClientRect(), to=$('.paperBag').getBoundingClientRect()
          const x=to.left+to.width/2-from.left-from.width/2
          const y=to.top-from.top
          icon.animate([{}, {transform:`translate(${x*.55}px,-4vh) rotate(18deg)`},
            {transform:`translate(${x}px,${y}px) scale(.4)`,opacity:0}],{duration:760,easing:'ease-in-out',fill:'forwards'})
        }
        if(i%2===0) return '装进小袋子啦！'
        log.sales++
        $('.shopSlip strong').textContent='谢谢你！下次再来。'
        return '订单完成！'
      },
      result:()=>level()>start?'升级啦！累计送出 '+log.sales+' 单':'今天送出 3 袋商品！'
    }
  }
  const menu=[
    [['米饭','🍚'],['面条','🍜'],['玉米','🌽'],['饺子','🥟']],
    [['鸡腿','🍗'],['煎蛋','🍳'],['豆腐','🍲'],['虾仁','🍤']],
    [['西兰花','🥦'],['胡萝卜','🥕'],['青菜','🥬'],['黄瓜','🥒']],
    [['西瓜','🍉'],['梨子','🍐'],['葡萄','🍇'],['橙子','🍊']]
  ]
  function lunch({log,num,choose,students,item,esc}) {
    const dishes=menu.map(choose)
    const friend=choose(students)
    const who=friend?esc(friend.name):'花花'
    const labels=['主食','蛋白质','蔬菜','水果']
    return {
      queue:[...names(dishes),'谢谢您'].map(item),
      draw(i) {
        return `<div class="lifePerson">${friend?Characters.draw(friend,true):'<img src="cat.svg" alt="花花">'}</div>
          <div class="lunchSlip"><small>${who} 的午餐</small>
          <strong>${i<4?'请给我一份'+dishes[i][0]+'。':'接过餐盘，和食堂阿姨说声谢谢吧！'}</strong>
          <div class="tray">${dishes.map(([name,icon],j)=>`<div class="${j===i?'serving':''}">
            <span>${j<=i?icon:'·'}</span>${j<=i?name:labels[j]}</div>`).join('')}</div></div>`
      },
      success(i) {
        if(i<4) return labels[i]+'上盘了！'
        log.meals=num(log.meals)+1
        $('.lunchSlip strong').textContent='不客气，慢慢吃！'
        return '开饭啦！'
      },
      result:()=>'午餐配好啦！累计送出 '+log.meals+' 份'
    }
  }
  const pets=[
    ['小猫咪咪','小鱼','🐟','毛线球','🧶'],
    ['小狗豆豆','狗粮','🥣','飞盘','🥏'],
    ['小兔团团','青草','🌿','皮球','⚽']
  ]
  function petArt(n,bond) {
    const fur=['#ffbc6f','#d8945a','#fffbee'][n]
    const ear=[
      '<path d="M19 59Q11 5 28 22L50 40" fill="#ffbf7b"/><path d="M25 50L24 32L37 44" fill="#ff9086" stroke="none"/>',
      '<path d="M44 37Q21 19 13 52T29 83Z" fill="#975837"/>',
      '<ellipse cx="40" cy="33" rx="13" ry="31"/><ellipse cx="40" cy="33" rx="6" ry="22" fill="#ffa9ac" stroke="none"/>'
    ][n]
    const pair=s=>s+'<g transform="translate(120 0) scale(-1 1)">'+s+'</g>'
    return `<svg class="petPal" viewBox="0 0 120 139" aria-hidden="true">
      <ellipse cx="60" cy="131" rx="50" ry="6" fill="#64342042" stroke="none"/>
      <g fill="${fur}" stroke="#673e31">
        <rect x="29" y="78" width="62" height="52" rx="24"/>
        <ellipse cx="60" cy="110" rx="19" ry="18" fill="#fff8e7" stroke="none"/>
        ${pair('<ellipse cx="32" cy="123" rx="14" ry="9"/><path d="M33 101q0 19 14 13l2-10"/>')}
        ${pair(ear)}
        <path d="M17 70Q17 37 60 37T103 70Q106 99 60 99T17 70Z"/>
        ${n===0?'<path d="M49 43l3 8m8-9v10m11-9-3 8" stroke="#df8149" stroke-width="5"/>':''}
        ${pair('<ellipse cx="33" cy="80" rx="8" ry="4" stroke="none" fill="#ff9c90"/><g class="palEye"><ellipse cx="42" cy="69" rx="5" ry="7" fill="#553128"/><circle cx="41" cy="66" r="2" fill="white" stroke="none"/></g>')}
        <path d="M56 75q4-3 8 0l-4 4Z" fill="#a75745"/><path d="M51 81q5 6 9-2q4 8 9 2" fill="none"/>
        ${bond>=4?'<path d="M33 95Q60 103 87 95L84 103Q60 112 36 103Z" fill="#52c9b0"/><circle cx="60" cy="107" r="5" fill="#ffcd51"/>':''}
        ${bond>=12?'<path d="M47 39L43 23L53 29L60 18L67 29L77 23L73 39Z" fill="#ffd357"/>':''}
      </g></svg>`
  }
  const bondLevel=n=>n<4?'初次相识':n<12?'好朋友':'最佳拍档'
  function petCare({choice,log,num,item,choose}) {
    const [name,food,foodIcon,toy,toyIcon]=pets[choice]
    const bed=choose([['小窝','🧺'],['毯子','🧣'],['枕头','🛏️']])
    const steps=[['肚子咕咕叫，喂我吃点东西吧！',food,foodIcon],['吃饱了，想喝点水。','清水','💧'],
      ['陪我玩一会儿吧！',toy,toyIcon],['困了，帮我准备睡觉吧！',...bed]]
    log.bonds=pets.map((_,i)=>num(log.bonds?.[i]))
    const bond=()=>log.bonds[choice]
    return {
      queue:steps.map(s=>item(s[1])),
      draw(i) {
        return `<div class="petStage">${petArt(choice,bond())}<b>♥</b></div>
          <div class="lifeCard"><small>${name}　·　${bondLevel(bond())}　♥ ${bond()}</small>
          <strong>${steps[i][0]}</strong>
          <div class="careTool">${steps[i][2]} ${steps[i][1]}</div>
          <div class="lifeTrail">${['喂食','喝水','玩耍','休息'].map((s,j)=>`<b class="${j<=i?'reached':''}">${j<i?'✓':s}</b>`).join('')}</div></div>`
      },
      success(i) {
        log.bonds[choice]++
        $('.petStage').innerHTML=petArt(choice,bond())+'<b>♥ +1</b>'
        $('.lifeCard strong').textContent=['真香！','好清凉！','再来一次！','晚安，好梦！'][i]
        return '亲密度 +1'
      },
      result:()=>name+(bond()===4?'戴上了铃铛！':bond()===12?'戴上了小皇冠！':'做了一个甜甜的梦！')
    }
  }
  const list=[
    {title:'校园小店',caption:'为同学打包文具和点心',icon:'🛍️',words:names(goods),start:shop},
    {title:'快乐食堂',caption:'配好午餐，记得说谢谢',icon:'🍱',words:[...names(menu.flat()),'谢谢您'],start:lunch},
    {title:'校园萌宠',caption:'喂食、玩耍，陪伴小伙伴',icon:'🐾',start:petCare,
      words:[...pets.flatMap(p=>[p[1],p[3]]),'清水','小窝','毯子','枕头'],
      prompt:'今天想陪谁玩？',tip:'4 颗心戴铃铛，12 颗心戴皇冠',
      options:(log,num)=>pets.map(([title,,food,,toy],i)=>{
        const hearts=num(log.bonds?.[i])
        return {title,icon:petArt(i,hearts),caption:'喜欢 '+food+' 和 '+toy,progress:bondLevel(hearts)+' ♥ '+hearts}
      })}
  ]
  return {list}
})()
