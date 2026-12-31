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
        return `<div class="customer"><div class="lifePerson">${Characters.draw(who,true)}</div></div>
          <div class="shopSlip"><small>${esc(who.name)}　·　第 ${Math.floor(i/2)+1} 单</small>
            <strong>我想买${names(goods).join('和')}。</strong>
            <div class="itemRow">${goods.map(([name,icon],j)=>`<div class="${j===i%2?'picked':j<i%2?'packed':''}"><span>${icon}</span>${name}<b>${j===i%2?"正在打包":j<i%2?"✓ 已装袋":"待打包"}</b></div>`).join('')}</div>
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
    const role=log.roles?.active
    const activity=role==='老师'?'带队用餐':role==='校长'?'检查午餐搭配':'自选午餐'
    const labels=['主食','蛋白质','蔬菜','水果']
    return {
      queue:[...names(dishes),'谢谢您'].map(item),
      draw(i) {
        return `<div class="customer"><div class="lifePerson">${friend?Characters.draw(friend,true):'<img src="cat.svg" alt="花花">'}</div></div>
          <div class="lunchSlip"><small>${activity} · ${who} 的午餐</small>
          <strong>${i<4?(role==='校长'?'核对'+labels[i]+' · ':role==='老师'?'请帮同学领取':'请给我一份')+dishes[i][0]+'。':'接过餐盘，和食堂阿姨说声谢谢吧！'}</strong>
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
  const petSounds=['pat','puppy','bunny']
  const pets=[
    ['小猫咪咪','小鱼','🐟','毛线球','🧶'],
    ['小狗豆豆','狗粮','🥣','飞盘','🥏'],
    ['小兔团团','青草','🌿','皮球','⚽']
  ]
  function petArt(n,bond,outside=false) {
    const fur=['#ffbc6f','#d8945a','#fffbee'][n]
    const ear=[
      '<path d="M19 59Q11 5 28 22L50 40" fill="#ffbf7b"/><path d="M25 50L24 32L37 44" fill="#ff9086" stroke="none"/>',
      '<path d="M44 37Q21 19 13 52T29 83Z" fill="#975837"/>',
      '<ellipse cx="40" cy="33" rx="13" ry="31"/><ellipse cx="40" cy="33" rx="6" ry="22" fill="#ffa9ac" stroke="none"/>'
    ][n]
    const pair=s=>s+'<g transform="translate(120 0) scale(-1 1)">'+s+'</g>'
    return `<svg class="petPal" data-pet="${n}" viewBox="0 0 120 139" aria-hidden="true">
      <ellipse cx="60" cy="131" rx="50" ry="6" fill="#64342042" stroke="none"/>
      <g fill="${fur}" stroke="#673e31">
        ${outside?PetMotion.body(n):''}
        <g class="palSeat">
        <rect x="29" y="78" width="62" height="52" rx="24"/>
        <ellipse cx="60" cy="110" rx="19" ry="18" fill="#fff8e7" stroke="none"/>
        ${pair('<ellipse cx="32" cy="123" rx="14" ry="9"/><path class="palPaw" d="M33 101q0 19 14 13l2-10"/>')}
        </g>
        <g class="palHead">
        ${pair('<g class="palEar">'+ear+'</g>')}
        <path d="M17 70Q17 37 60 37T103 70Q106 99 60 99T17 70Z"/>
        ${n===0?'<path d="M49 43l3 8m8-9v10m11-9-3 8" stroke="#df8149" stroke-width="5"/>':''}
        <g class="palFeatures">
        ${pair('<ellipse cx="33" cy="80" rx="8" ry="4" stroke="none" fill="#ff9c90"/><g class="palEye"><ellipse cx="42" cy="69" rx="5" ry="7" fill="#553128"/><circle cx="41" cy="66" r="2" fill="white" stroke="none"/></g>')}
        <path d="M56 75q4-3 8 0l-4 4Z" fill="#a75745"/><path d="M51 81q5 6 9-2q4 8 9 2" fill="none"/>
        ${outside&&n===0?'<path d="M29 78L11 75M29 84L13 88M90 78L107 75M90 84L105 88" stroke-width="2.3"/>':''}
        </g>
        ${bond>=4?'<path d="M33 95Q60 103 87 95L84 103Q60 112 36 103Z" fill="#52c9b0"/><circle cx="60" cy="107" r="5" fill="#ffcd51"/>':''}
        ${bond>=12?'<path d="M47 39L43 23L53 29L60 18L67 29L77 23L73 39Z" fill="#ffd357"/>':''}
        </g>
      </g></svg>`
  }
  const bondLevel=n=>n<4?'初次相识':n<12?'好朋友':'最佳拍档'
  const bondGoal=n=>n<4?'再得 '+(4-n)+' 颗心戴上铃铛':n<12?'再得 '+(12-n)+' 颗心戴上皇冠':'已戴上小皇冠'
  function petCare({choice,log,num,item,choose}) {
    const [name,food,foodIcon,toy,toyIcon]=pets[choice]
    const bed=choose([['小窝','🧺'],['毯子','🧣'],['枕头','🛏️']])
    const steps=[['肚子咕咕叫，喂我吃点东西吧！',food,foodIcon],['吃饱了，想喝点水。','清水','💧'],
      ['陪我玩一会儿吧！',toy,toyIcon],['困了，帮我准备睡觉吧！',...bed]]
    log.bonds=pets.map((_,i)=>num(log.bonds?.[i]))
    const bond=()=>log.bonds[choice]
    const initial=bond()
    const status=()=>`<div><b>${name}</b> · ${bondLevel(bond())}<strong>♥ ${bond()}</strong></div>
      <progress value="${bond()}" max="${bond()<4?4:12}" aria-label="亲密度"></progress><small>${bondGoal(bond())}</small>`
    return {
      queue:steps.map(s=>item(s[1])),
      draw(i) {
        return `<button class="petStage" aria-label="摸摸${name}" title="摸摸我">${petArt(choice,bond())}<b>♥</b><small>摸摸我</small></button>
          <div class="careBoard">
            <div class="bondStatus">${status()}</div>
            <strong class="petSpeech" role="status">${steps[i][0]}</strong>
            <div class="careSteps">${['喂食','喝水','玩耍','休息'].map((s,j)=>`<div class="${j<i?'done':j===i?'careActive':''}"><span>${steps[j][2]}</span>${s}</div>`).join('')}</div>
            <div class="careHint">打出「<b>${steps[i][1]}</b>」的拼音</div>
          </div><div class="careTool" aria-hidden="true">${steps[i][2]}</div>`
      },
      bind(scene) {
        const pet=scene.querySelector('.petStage')
        pet.onclick=()=>{
          if(scene.classList.contains('lifeDone')) return
          audio.cue(petSounds[choice])
          pet.classList.remove('petted')
          void pet.offsetWidth
          pet.classList.add('petted')
          pet.querySelector('b').textContent=['喵～ ♥','汪汪 ♥','蹭蹭 ♥'][choice]
        }
      },
      move(i,fraction) {
        $('.careTool').style.setProperty('--progress',fraction)
      },
      success(i) {
        audio.cue(['nibble','water','catch','nap'][i])
        log.companion=choice
        log.bonds[choice]++
        $('.petStage').classList.remove('petted')
        $('.petStage').innerHTML=petArt(choice,bond())+'<b>♥ +1</b>'
        $('.bondStatus').innerHTML=status()
        $('.careSteps .careActive').className='done'
        $('.petSpeech').textContent=['真香！','好清凉！','真好玩！','晚安，好梦！'][i]
        $('.careHint').textContent='♥ 亲密度 +1'
        return '亲密度 +1'
      },
      souvenir:()=>petArt(choice,bond()),
      result:()=>name+(initial<4 && bond()>=4?'戴上了铃铛！':initial<12 && bond()>=12?'戴上了小皇冠！':'做了一个甜甜的梦！')
    }
  }
  const cases=[
    ['消失的水杯','🥤','运动会后，水杯去哪儿了？',[
      ['同学最后一次喝水时，听到了比赛的发令声。','操场','图书馆','美术室'],
      ['跑道旁有成排的座位，大家在这里给选手加油。','看台','花坛','讲台'],
      ['杯盖和天空一个颜色，哪一只才对？','蓝色','黄色','红色']
    ],'看台上找到了蓝色水杯！'],
    ['神秘的脚印','🐾','窗台上的小客人是谁？',[
      ['窗台上有泥印，昨晚什么天气让地面变湿了？','下雨','晴天','刮风'],
      ['四个小脚趾，中间有软软的肉垫，印子像什么？','梅花','竹叶','月牙'],
      ['小客人轻轻跳上窗台，喵地叫了一声。','小猫','小狗','小鸟']
    ],'原来是小猫来躲雨！'],
    ['书里的信','✉️','是谁留下了感谢信？',[
      ['信里说“谢谢你帮我还书”。先去哪儿问问？','图书馆','操场','食堂'],
      ['哪张卡能查到这本书是谁借的？','借书证','贺卡','车票'],
      ['借书人画了一棵树，名字里有两个木字，姓什么？','林','王','李']
    ],'找到了！是林同学写的感谢信。']
  ]
  function puzzle(answers,shuffle,panel,prompt) {
    const [answer]=answers
    panel.innerHTML=`<span role="status">先选答案，再打拼音</span>${shuffle(answers.slice()).map((s,i)=>`<button class="guess" aria-label="${s}" data-key="${i+1}">${s}</button>`).join('')}`
    panel.querySelectorAll('.guess').forEach(b=>b.onclick=()=>{
      if(b.textContent===answer) {
        audio.cue('step')
        $('.mystery strong').textContent='猜对了！打出「'+answer+'」的拼音吧。'
        prompt()
      } else {
        b.disabled=true
        panel.querySelector('span').textContent='再读一遍线索吧！'
      }
    })
  }
  function detective({choice,log,shuffle,item}) {
    const [title,icon,,clues,ending]=cases[choice]
    log.cases=cases.map((_,i)=>log.cases?.[i]===true)
    return {
      queue:clues.map(c=>item(c[1])),
      draw(i) {
        return `<div class="mystery">
          <div class="cluePicture">${icon}<span>🔎</span></div>
          <div><small>侦探手记　·　${title}</small>
          <div class="lifeTrail">${clues.map((c,j)=>`<b class="${j<i?'reached':''}">${j<i?c[1]:'线索 '+(j+1)}</b>`).join('')}</div>
          <strong>${clues[i][0]}</strong></div></div>`
      },
      puzzle:(i,panel,prompt)=>puzzle(clues[i].slice(1),shuffle,panel,prompt),
      success(i) {
        if(i===clues.length-1) log.cases[choice]=true
        return '记下了一条线索！'
      },
      result:()=>ending
    }
  }
  const stalls=[
    ['放飞气球','🎈','拼出祝福，让气球升空',['快乐','平安','勇敢','健康','友爱','幸福','进步','自信']],
    ['池塘捞鱼','🐠','拼出词语，把小鱼捞进桶',['荷花','小溪','水草','浪花','涟漪','池塘','河流','清澈']],
    ['趣味灯谜','🏮','选出谜底，拼音点灯',[
      ['千条线，万条线，落进水里看不见。','雨','云','太阳'],
      ['有面没有口，有脚没有手，上面摆着书和笔。','课桌','椅子','书包'],
      ['白天看不见，夜晚眨眼睛，满天亮晶晶。','星星','太阳','灯笼'],
      ['身体细又长，穿着木衣裳，越写个子越矮。','铅笔','毛笔','钢笔'],
      ['两片小耳朵，两条细长腿，架在鼻子上，看书更清楚。','眼镜','耳机','帽子'],
      ['小小屋子没门窗，打开都是知识宝藏，翻开一页又一页。','书本','书桌','文具盒']
    ]]
  ]
  const stallArt=i=>`<img alt="" src="art/${['wishes','goldfish','lantern'][i]}.svg">`
  function fair({choice,log,num,item,shuffle,students,level=1}) {
    const host=students[choice] || students[0]
    const [title,,,pool]=stalls[choice]
    const turns=shuffle(pool.slice()).slice(0,[3,4,6][level])
    const riddles=choice===2
    const queue=turns.map(t=>item(riddles?t[1]:t))
    log.stamps=stalls.map((_,i)=>num(log.stamps?.[i]))
    return {
      queue,
      draw(i) {
        const sign=`<div class="fairSign">${title}${queue.map((q,j)=>`<b class="${j<i?'won':j===i?'playing':''}">${j<i?'✓':j+1}</b>`).join('')}</div>`
        const greeter=host?`<div class="fairHost" aria-hidden="true" data-motion="${state.animate?'idle':''}">${Characters.draw(host,true)}</div>`:''
        return `<div class="fairGround stall${choice}">${sign}${greeter}
          ${riddles?`<div class="mystery">${stallArt(2)}<div><small>猜一猜，这是什么？</small>
          <strong>${turns[i][0]}</strong></div></div>`:`
          ${choice===1?'<div class="fishNet">🪣</div>':''}
          <div class="fairTarget">${stallArt(choice)}<b>${queue[i].name}</b></div>`}
        </div>`
      },
      puzzle:riddles?(i,panel,prompt)=>puzzle(turns[i].slice(1),shuffle,panel,prompt):null,
      move(i,fraction) {
        $(riddles?'.mystery':'.fairTarget').style.setProperty('--progress',fraction)
        const greeter=$('.fairHost')
        if(greeter && state.animate) greeter.dataset.motion=fraction===1?'jump':fraction>=.5?'wave':'idle'
      },
      success(i) {
        if(i===queue.length-1) log.stamps[choice]++
        $('.fairSign .playing').textContent='✓'
        return ['祝福送上天啦！','小鱼入桶啦！','答对啦！'][choice]
      },
      souvenir:()=>stallArt(choice),
      result:()=>title+'盖章成功！集齐 '+log.stamps.filter(Boolean).length+' / 3 枚章'
    }
  }
  const list=[
    {title:'校园小店',caption:'为同学打包文具和点心',icon:'🛍️',words:names(goods),start:shop},
    {title:'快乐食堂',caption:'配好午餐，记得说谢谢',icon:'🍱',words:[...names(menu.flat()),'谢谢您'],start:lunch},
    {title:'校园萌宠',caption:'喂食、玩耍，陪伴小伙伴',icon:'🐾',start:petCare,
      words:[...pets.flatMap(p=>[p[1],p[3]]),'清水','小窝','毯子','枕头'],
      theme:'playChoices petChoices',prompt:'今天想陪谁玩？',tip:'4 颗心戴铃铛，12 颗心戴皇冠',
      options:(log,num)=>pets.map(([title],i)=>{
        const hearts=num(log.bonds?.[i])
        return {title,icon:petArt(i,hearts),caption:bondGoal(hearts),progress:bondLevel(hearts)+' ♥ '+hearts,action:'陪它玩'}
      })},
    {title:'校园小侦探',caption:'读线索，解开三个谜题',icon:'🔎',start:detective,
      words:cases.flatMap(c=>c[3].map(q=>q[1])),prompt:'翻开一本侦探手记',tip:'每个谜题有三条线索',
      options:log=>cases.map(([title,icon,caption],i)=>({title,icon,caption,progress:log.cases?.[i]===true?'✓ 已解开':'去调查'}))},
    {title:'校园游园会',caption:'逛摊位，集齐三枚印章',icon:'🎪',start:fair,
      words:stalls.flatMap(s=>s[3].map(t=>Array.isArray(t)?t[1]:t)),theme:'playChoices fairChoices',
      prompt:'选一个摊位玩吧！',tip:cards=>'每轮 4 题　·　已收集 '+cards.filter(c=>c.stamped).length+' / 3 种印章',
      options:(log,num)=>stalls.map(([title,,caption],i)=>{
        const n=num(log.stamps?.[i])
        return {title,icon:stallArt(i),caption,stamped:n>0,progress:n?'✓ 已盖章 × '+n:'待盖章',action:n?'再玩一轮':'去挑战'}
      })}
  ]
  function companionInfo(log,outside=false) {
    const i=Number.isInteger(log.companion) && pets[log.companion]?log.companion:0
    const [name,food,foodIcon,toy,icon]=pets[i]
    return {name,food,foodIcon,toy,icon,patSound:petSounds[i],greeting:['喵～','汪汪！','蹭蹭～'][i],
      art:petArt(i,Number.isSafeInteger(log.bonds?.[i])?log.bonds[i]:0,outside)}
  }
  return {list,companionInfo,companion:log=>companionInfo(log).art}
})()
