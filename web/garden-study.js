'use strict'
const GardenStudy=(()=>{
  const notes=[
    ['chú jú','daisy','雏菊中间的黄色圆盘，其实由许多小花组成。'],
    ['xiàng rì kuí','sunflower','幼小的向日葵会跟着太阳转，成熟的花盘大多朝东。'],
    ['yù jīn xiāng','tulip','郁金香可以从地下的鳞茎长出新芽。'],
    ['méi gui','rose','玫瑰的茎上有皮刺，观察时要保护好小手。'],
    ['bǎi hé','lily','百合花有六片花被，花药上常有醒目的花粉。'],
    ['xiù qiú huā','hydrangea','有些绣球花会因土壤酸碱度和铝元素的变化而改变颜色。'],
    ['yīng huā shù','cherry tree','樱花树的花常在春天成簇开放，谢花时花瓣会飘落。'],
    ['cǎi hóng huā','rainbow flower','这是花园里的幻想花。试着找一找花瓣上有哪些颜色！'],
    ['xīng xing huā','star flower','雏菊和向日葵培育的幻想花，数一数它的星星有几个角。'],
    ['yuè liang huā','moon flower','郁金香和百合培育的幻想花，弯弯的花瓣像一轮新月。'],
    ['shuǐ jīng huā','crystal flower','百合和绣球花培育的幻想花，花瓣就像闪亮的晶体。'],
    ['ài xīn huā','heart flower','玫瑰和樱花树培育的幻想花，心形花瓣可以用来表达感谢。']
  ]
  const labels=['没练过','发芽','长叶','花苞','开花']
  function field() {
    const records=new Map(Learning.entries().map(r=>[r.id,r]))
    const tile=k=>{
      const r=records.get('key/'+k)
      const stage=!r?0:r.streak>=3?4:r.streak>=2?3:r.independent>=3?2:1
      const hint=labels[stage]+(r?.score?' · 待复习':'')
      return `<button data-letter="${k}" class="${r?.score?'reviewKey':''}" title="${hint}" aria-label="${k} · ${hint}">${Nursery.art(stage)}<b>${k}</b></button>`
    }
    return '<div class="keyGarden">'+['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map(row=>
      '<div>'+[...row].map(tile).join('')+'</div>').join('')+'</div>'
  }
  function practice(entry,tab,chosen) {
    popup('')
    // Targeted practice can earn water. Reopen the archive before editing it again.
    dialog.onclose=()=>{
      dialog.onclose=null
      showPage('garden')
      if(tab) document.querySelector('.gardenHost [data-nursery="'+tab+'"]').click()
      if(tab===2) document.querySelector('.gardenHost [data-bloom="'+chosen+'"]').click()
    }
    Daily.practice([entry],()=>dialog.close(),'回花园')
  }
  function card(i) {
    const name=Nursery.plants[i][1], [py,en,fact]=notes[i]
    popup(`<div class="flowerLesson">${Nursery.flower(i)}<h2>${name}</h2><b>${py} · ${en}</b><p>${fact}</p>
      <div class="choices"><button id="flowerPY">练拼音</button><button id="flowerEN">练英文</button></div></div>`)
    const spell=(keys,title)=>practice({id:'garden/'+i,garden:{keys:keys.toUpperCase(),title,course:'garden'}},2,i)
    $('#flowerPY').onclick=()=>spell(py.normalize('NFD').replace(/[\u0300-\u036f ]/g,''),name+' · '+py)
    $('#flowerEN').onclick=()=>spell(en,name+' · '+en)
  }
  const commands={
    WATER:['wave','💧 练习打字，收集水滴！','💧','挥手打水'],
    FLOWER:['garden','好香呀，我闻到花香啦！','🌸','闻花'],
    BUTTERFLY:['jump','小蝴蝶，等等我！','🦋','追蝴蝶'],
    SLEEP:['sleep','在花香里打个盹……','🌙','睡觉'],
    DIG:['fish','找种子，去看看今日任务！','🌱','找种子'],
    DANCE:['dance','一起跳支花园舞吧！','🎵','跳舞']
  }
  function mission() {
    const words=Object.keys(commands)
    let word=words[Math.floor(Math.random()*words.length)]
    const option=key=>{
      const [,,icon,label]=commands[key]
      return `<button data-command="${key}" aria-pressed="${key===word}"><span aria-hidden="true">${icon}</span>${key}<small>${label}</small></button>`
    }
    popup(`<div class="petMission"><h2>宠物小任务</h2>
      <p>选一个口令练习，也可以回到花圃直接输入。</p>
      <div class="petCommands" role="group" aria-label="选择宠物口令">${words.map(option).join('')}</div>
      <div class="choices"><button id="skipMission">下次再玩</button><button id="tryMission" class="primary">开始练习</button></div></div>`)
    const options=dialog.querySelectorAll('[data-command]')
    options.forEach(button=>{
      button.onclick=()=>{
        word=button.dataset.command
        options.forEach(el=>el.setAttribute('aria-pressed',el===button))
      }
    })
    $('#skipMission').onclick=()=>dialog.close()
    $('#tryMission').onclick=()=>practice({id:'garden/'+word,garden:{keys:word,title:'宠物口令 · '+word,course:'garden'}},0)
  }
  function bind(root) {
    root.querySelectorAll('[data-letter]').forEach(el=>{
      el.onclick=()=>practice({id:'key/'+el.dataset.letter},4)
    })
  }
  return {field,bind,card,commands,mission}
})()
