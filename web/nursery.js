'use strict'
const Nursery=(()=>{
  // Stable keys are also used for the corresponding movable cottage pieces.
  const plants=[
    ['daisy','雏菊',3,4],['sun','向日葵',5,5],['tulips','郁金香',7,6],['rose','玫瑰',9,8],
    ['lily','百合',12,10],['blue','绣球花',16,12],['cherry','樱花树',24,16],['rainbow','彩虹花',30,20]
  ]
  const stages=['播种','发芽','长叶','花苞','开花']
  const prizes=['爱心花牌','小风车','小鸟屋','金水壶']
  const tabs=['我的花圃','种子商店','鲜花图鉴','班级花园']
  const art=i=>`<i class="botanical" aria-hidden="true" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100/3}%"></i>`
  const num=v=>Number.isSafeInteger(v) && v>0?v:0
  function read(raw) {
    const counts=key=>plants.map(([id])=>num(raw?.[key]?.[id]))
    const beds=Array.from({length:6},(_,j)=>{
      const bed=raw?.beds?.[j], i=plants.findIndex(([id])=>id===bed?.id)
      return i<0?null:{id:bed.id,water:Math.min(plants[i][3],num(bed.water))}
    })
    const table=key=>Object.fromEntries(counts(key).map((n,i)=>[plants[i][0],n]))
    return {beds,seeds:table('seeds'),harvest:table('harvest'),stock:table('stock'),shared:table('shared')}
  }
  function grant(log,seeds) {
    const garden=read(log.nursery)
    for(const i of seeds) garden.seeds[plants[i][0]]++
    log.nursery=garden
  }
  function open({log,students,save,esc,done,tab=0,host,target,waterBed}) {
    const modal=host || document.createElement('dialog')
    modal.classList.add('nursery')
    if(!host) {
      modal.setAttribute('aria-label','种植园')
      document.body.append(modal)
      modal.onclose=()=>{modal.remove();done()}
    }
    const initial=read(log.nursery)
    const stock=initial.stock
    const first=plants.findIndex(([id])=>stock[id])
    let slot=0, chosen=Math.max(0,first), recipient=target && students.includes(target)?String(students.indexOf(target)):'yard'
    const needFor=b=>plants.find(([id])=>id===b.id)[3]
    function harvest(g,j) {
      const {id}=g.beds[j]
      g.beds[j]=null
      g.harvest[id]++
      g.stock[id]++
      chosen=plants.findIndex(p=>p[0]===id)
    }
    function waterOne(g,j) {
      const b=g.beds[j], [,name,,need]=plants.find(([id])=>id===b.id)
      b.water++
      const note=b.water===need?'开花啦！再点一下收获。':'还要 '+(need-b.water)+' 滴水就会开花。'
      commit(g,name+note,{drops:1,changed:[j]})
    }
    // Spend and grant in one profile write. The editor and garden may share this object.
    function commit(next,message,{coins=0,drops=0,person=null,bloom=-1,changed=[]}={}) {
      const old={coins:log.coins,drops:log.drops,nursery:log.nursery,pieces:log.pieces}
      const previous=person?.home
      log.coins=num(log.coins)-coins
      log.drops=num(log.drops)-drops
      log.nursery=next
      if(bloom>=0) {
        const target=person?structuredClone(previous && typeof previous==='object' && !Array.isArray(previous)?previous:{}):structuredClone(log)
        Cottage.addBloom(target,bloom)
        if(person) {
          target.hearts=Community.points(person)+1
          person.home=target
        } else log.pieces=target.pieces
      }
      if(!save()) {
        Object.assign(log,old)
        if(person) person.home=previous
        return draw('保存失败，已恢复原来的花圃和余额')
      }
      draw(message,changed)
      for(const j of changed) {
        const button=modal.querySelector('[data-tend="'+j+'"],[data-sow="'+j+'"]')
        if(!button) continue
        if(changed.length===1 && !waterBed) button.focus({preventScroll:true})
        button.classList.add(button.classList.contains('ripe')?'flowerPop':'gardenSplash')
      }
    }
    function draw(message='',changed=[]) {
      const g=read(log.nursery), coins=num(log.coins), drops=num(log.drops)
      const kinds=Object.values(g.harvest).filter(Boolean).length
      const total=Object.values(g.shared).reduce((a,b)=>a+b,0)
      const free=!kinds && !g.beds.some(Boolean)
      const packet=i=>g.seeds[plants[i][0]]
      const price=i=>(packet(i) || (free && i===0))?0:plants[i][2]
      const basicComplete=plants.slice(0,7).every(([id])=>g.harvest[id])
      const unlocked=i=>i!==7 || basicComplete || packet(i)>0
      const growing=[],ripe=[]
      g.beds.forEach((b,j)=>{
        if(b) (b.water<needFor(b)?growing:ripe).push(j)
      })
      const empty=g.beds.indexOf(null)
      if(slot<0 || g.beds[slot]) slot=empty
      const pot=(b,j)=>{
        if(!b) return `<button class="emptyBed" data-sow="${j}">${art(0)}<b>＋ 选种子</b><small>${free?'首包雏菊免费':'空花盆 · '+(j+1)}</small></button>`
        const i=plants.findIndex(([id])=>id===b.id), [,name,,need]=plants[i]
        const step=Math.floor(4*b.water/need), ready=step===4
        const dry=!ready&&!drops
        return `<button data-tend="${j}" class="${ready?'ripe':dry?'dry':''}" ${dry&&!host?'disabled':''}>
          ${art(ready?i+4:step)}<b>${name} · ${stages[step]}</b><progress value="${b.water}" max="${need}"></progress>
          <small>${ready?'收获鲜花':dry?(host?'练习浇水':'去花园练习赚水滴'):'浇 1 滴 · '+b.water+' / '+need}</small></button>`
      }
      const body=()=>{
        if(tab===0) return `<div class="beds">${g.beds.map(pot).join('')}</div>`
        if(tab===1) return `<div class="seedGrid">${plants.map(([,name,,need],i)=>
          `<button data-seed="${i}" ${empty<0||coins<price(i)||!unlocked(i)?'disabled':''}>${art(4+i)}
            <b>${name} · ${need} 滴</b><small>${!unlocked(i)?'收获前 7 种解锁':empty<0?'花盆已满':free && i===0?'免费播种':packet(i)?'种子 ×'+packet(i)+' · 播种':coins<price(i)?'差 '+(price(i)-coins)+' 币':price(i)+' 币播种'}</small></button>`).join('')}</div>`
        if(tab===2) return `<div class="seedGrid">${plants.map(([id,name],i)=>
          `<button data-bloom="${i}" aria-pressed="${chosen===i}" class="${g.harvest[id]?'':'undiscovered'}">${art(i+4)}<b>${name}</b>
          <small>${g.harvest[id]?'收获 '+g.harvest[id]+' · 剩 '+g.stock[id]:'尚未收获'}</small></button>`).join('')}</div>
          <div class="flowerSend"><select aria-label="鲜花去向"><option value="yard">我的庭院</option><option value="class">班级花园</option>
          ${students.map((p,i)=>p.resident?'':`<option value="${i}">送给 ${i+1} · ${esc(p.name)}</option>`).join('')}</select>
          <button id="sendBloom" ${g.stock[plants[chosen][0]]?'':'disabled'}>送出 1 盆${plants[chosen][1]}</button></div>`
        return `<div class="classBed"><div class="gardenPrizes">${prizes.map((name,i)=>
          `<span class="${total>=2*i+1?'':'undiscovered'}">${art(i+12)}${total>=2*i+1?name:2*i+1+' 盆解锁'}</span>`).join('')}</div>
          <div class="gardenRow">${plants.map(([id,name],i)=>`<span class="${g.shared[id]?'':'undiscovered'}">${art(i+4)}${name} ×${g.shared[id]}</span>`).join('')}</div></div>`
      }
      const packets=Object.values(g.seeds).reduce((a,b)=>a+b,0)
      const display=plants.map(([id],i)=>g.shared[id]?art(i+4):'').join('')+
        prizes.map((_,i)=>total>=2*i+1?art(i+12):'').join('')
      const balance=`🪙 ${coins}　💧 ${drops}　🌱 ${packets}`
      const tools=`<button class="classBorder" data-class-bed><b>班级花园 · ${total} 盆</b>${display}</button>
          ${growing.length?`<button id="waterAll" ${drops<growing.length?'disabled':''}>每盆浇 1 滴 · 需 ${growing.length} 滴</button>`:''}
          ${ripe.length?`<button id="harvestAll">收获全部 · ${ripe.length} 盆</button>`:''}`
      // During watering keep the other pots and the navigation in place.
      const beds=modal.querySelector('.beds')
      if(host && !tab && changed.length && beds) {
        modal.querySelector('.nurseryHead span').textContent=balance
        modal.querySelector('.gardenTools').innerHTML=tools
        modal.querySelector('[role=status]').textContent=message
        for(const j of changed) beds.children[j].outerHTML=pot(g.beds[j],j)
        if(!drops) for(const j of growing) {
          if(!changed.includes(j)) beds.children[j].outerHTML=pot(g.beds[j],j)
        }
      } else {
        modal.dataset.view=tab
        modal.innerHTML=`<div class="nurseryHead"><strong>${host?'梦幻花园':'种植园'}</strong><span>${balance}</span>
          ${host?'<button id="water">💧 浇水练习</button>':''}<button id="leaveGarden">${host?'回校园 ›':'完成'}</button></div>
          <div class="gardenTabs">${tabs.map((name,i)=>`<button data-nursery="${i}" aria-pressed="${tab===i}">${name}</button>`).join('')}</div>
          ${host && !tab?`<div class="gardenTools">
            ${tools}
          </div>`:''}
          ${body()}<div role="status">${message||[
            !drops&&growing.length&&host?'点缺水的花盆开始练习，完成后自动浇 1 滴水。':'练习按对 10 次得 1 滴水，离开后植物不会枯萎。',
            empty<0?'花盆已满，先收获开花的植物吧。':'优先使用奖励种子，选中后播进 '+(slot+1)+' 号花盆。',
            '已收集 '+kinds+' / 8 种 · 选一盆花送给同学、放进庭院或建设班级花园。',
            '全班已种下 '+total+' 盆花 · 从鲜花图鉴送花，解锁花园装饰。'
          ][tab]}</div>`
      }
      const on=(key,fn)=>modal.querySelectorAll('[data-'+key+']').forEach(el=>el.onclick=()=>fn(+el.dataset[key]))
      modal.querySelector('#leaveGarden').onclick=host?done:()=>modal.close()
      if(host) modal.querySelector('#water').onclick=()=>showPage('water')
      if(host && !tab) modal.querySelector('[data-class-bed]').onclick=()=>{tab=3;draw()}
      const waterAll=modal.querySelector('#waterAll'), harvestAll=modal.querySelector('#harvestAll')
      if(waterAll) waterAll.onclick=()=>{
        if(drops<growing.length) return
        growing.forEach(j=>g.beds[j].water++)
        commit(g,'浇好了 '+growing.length+' 盆花，开花的可以收获啦！',{drops:growing.length,changed:growing})
      }
      if(harvestAll) harvestAll.onclick=()=>{
        ripe.forEach(j=>harvest(g,j))
        commit(g,'收获了 '+ripe.length+' 盆鲜花，已放进图鉴！')
      }
      on('nursery',i=>{tab=i;draw()})
      on('sow',j=>{slot=j;tab=1;draw()})
      on('seed',i=>{
        if(slot<0 || !unlocked(i) || coins<price(i)) return
        const [id,name]=plants[i]
        const cost=price(i)
        if(packet(i) && !(free && i===0)) g.seeds[plants[i][0]]--
        g.beds[slot]={id,water:0}
        tab=0
        commit(g,name+(drops?'种好了，点花盆浇水吧！':host?'种好了，点花盆练习赚水滴吧！':'种好了，去花园练习赚水滴吧！'),{coins:cost})
      })
      on('tend',j=>{
        const b=g.beds[j], i=plants.findIndex(([id])=>id===b.id)
        const [,name,,need]=plants[i]
        if(b.water<need) {
          if(!drops) {
            if(host) showPage('water',{waterBed:{slot:j,id:b.id,name}})
            return
          }
          waterOne(g,j)
        } else {
          harvest(g,j)
          commit(g,'收获了'+name+'！去鲜花图鉴看看吧。')
        }
      })
      on('bloom',i=>{chosen=i;draw()})
      if(tab===2) {
        const select=modal.querySelector('select')
        select.value=recipient
        select.onchange=()=>recipient=select.value
        modal.querySelector('#sendBloom').onclick=()=>{
          const [id,name]=plants[chosen]
          if(!g.stock[id]) return
          g.stock[id]--
          if(recipient==='class') {
            g.shared[id]++
            tab=3
            commit(g,'班级花园多了一盆'+name+'！')
          } else {
            const person=students[+recipient]
            commit(g,person?'已送到'+esc(person.name)+'的庭院 · 友情 +1':'已放入我的庭院，可在装修模式移动或收起。',{person,bloom:chosen})
          }
        }
      }
    }
    const targetBed=host && waterBed && initial.beds[waterBed.slot]
    if(targetBed && targetBed.id===waterBed.id && targetBed.water<needFor(targetBed) && num(log.drops))
      waterOne(initial,waterBed.slot)
    else if(targetBed && !num(log.drops)) draw('还差 '+Learning.untilDrop()+' 次正确按键就有水啦，点花盆继续练习。')
    else draw()
    waterBed=null
    if(!host) modal.showModal()
  }
  return {plants,art,open,grant}
})()
