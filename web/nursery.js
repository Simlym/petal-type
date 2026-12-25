'use strict'
const Nursery=(()=>{
  // Stable keys are also used for the corresponding movable cottage pieces.
  const plants=[
    ['daisy','雏菊',3,4],['sun','向日葵',5,5],['tulips','郁金香',7,6],['rose','玫瑰',9,8],
    ['lily','百合',12,10],['blue','绣球花',16,12],['cherry','樱花树',24,16],['rainbow','彩虹花',30,20],
    ['star','星星花',0,6,[0,1]],['moon','月亮花',0,8,[2,4]],
    ['crystal','水晶花',0,10,[4,5]],['heart','爱心花',0,12,[3,6]]
  ]
  const stages=['播种','发芽','长叶','花苞','开花']
  const prizes=['爱心花牌','小风车','小鸟屋','金水壶']
  const landmarks=[[10,'🦋','蝴蝶花丛'],[20,'⛲','小喷泉'],[30,'🐦','小鸟乐园'],[50,'🫖','花园茶会'],[80,'🌈','彩虹拱门'],[100,'🏰','梦想城堡']]
  const tabs=['我的花圃','种子商店','鲜花图鉴','班级花园']
  const art=i=>`<i class="botanical" aria-hidden="true" style="background-position:${i%4*100/3}% ${Math.floor(i/4)*100/3}%"></i>`
  // The last four atlas cells are class decorations, not additional plants.
  const flower=i=>plants[i][4]?`<i class="botanical hybrid ${plants[i][0]}" aria-hidden="true"></i>`:art(4+i)
  const num=v=>Number.isSafeInteger(v) && v>0?v:0
  function read(raw) {
    const counts=key=>plants.map(([id])=>num(raw?.[key]?.[id]))
    const beds=Array.from({length:GardenLayout.capacity(raw?.beds)},(_,j)=>{
      const bed=raw?.beds?.[j], i=plants.findIndex(([id])=>id===bed?.id)
      return i<0?null:{id:bed.id,water:Math.min(plants[i][3],num(bed.water))}
    })
    const table=key=>Object.fromEntries(counts(key).map((n,i)=>[plants[i][0],n]))
    const layout=GardenLayout.valid(raw?.layout,beds.length)?raw.layout:null
    return {beds,layout,seeds:table('seeds'),harvest:table('harvest'),stock:table('stock'),shared:table('shared')}
  }
  function grant(log,seeds) {
    const garden=read(log.nursery)
    for(const i of seeds) garden.seeds[plants[i][0]]++
    log.nursery=garden
  }
  function confirmAction(modal,title,message,action,send) {
    const box=document.createElement('dialog')
    box.className='gardenConfirm'
    box.innerHTML='<h2></h2><p></p><button autofocus>取消</button> <button id="confirmBloom"></button>'
    box.querySelector('h2').textContent=title
    box.querySelector('p').textContent=message
    box.querySelector('#confirmBloom').textContent=action
    modal.append(box)
    box.onkeydown=e=>e.stopPropagation()
    box.onclose=()=>box.remove()
    box.querySelector('button').onclick=()=>box.close()
    box.querySelector('#confirmBloom').onclick=()=>{box.close();send()}
    box.showModal()
  }
  // Preview the cost while held. Release writes once, even when the flower opens.
  function holdToWater(button,limit,apply) {
    button.onpointerdown=e=>{
      if(e.button!==0 || !e.isPrimary) return
      const label=button.querySelector('small'), original=label.textContent
      const click=button.onclick
      let count=0,timer
      function preview() {
        if(!button.isConnected) return
        label.textContent='松开浇 '+(++count)+' 滴'
        if(count<limit) timer=setTimeout(preview,220)
      }
      timer=setTimeout(preview,450)
      button.setPointerCapture(e.pointerId)
      function cancel() {
        clearTimeout(timer)
        label.textContent=original
        button.onpointerup=button.onlostpointercapture=button.onpointercancel=null
        window.removeEventListener('blur',cancel)
      }
      window.addEventListener('blur',cancel)
      button.onlostpointercapture=button.onpointercancel=cancel
      button.onpointerup=event=>{
        cancel()
        if(!count) return
        const r=button.getBoundingClientRect()
        button.onclick=ev=>ev.preventDefault()
        if(event.clientX>=r.left && event.clientX<=r.right && event.clientY>=r.top && event.clientY<=r.bottom) apply(count)
        else setTimeout(()=>button.onclick=click,0)
      }
    }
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
    function waterPot(g,j,amount=1) {
      const b=g.beds[j], [,name,,need]=plants.find(([id])=>id===b.id)
      b.water+=amount
      const note=b.water===need?'开花啦！再点一下收获。':'还要 '+(need-b.water)+' 滴水就会开花。'
      commit(g,name+note,{drops:amount,changed:[j],cue:b.water>=need?'sprout':'water'})
    }
    // Spend and grant in one profile write. The editor and garden may share this object.
    function commit(next,message,{coins=0,drops=0,person=null,bloom=-1,changed=[],cue='treasure'}={}) {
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
      audio.cue(cue)
      draw(message,changed)
      for(const j of changed) {
        const button=modal.querySelector('[data-tend="'+j+'"],[data-sow="'+j+'"]')
        if(!button) continue
        if(changed.length===1 && !waterBed) button.focus({preventScroll:true})
        button.classList.add(button.classList.contains('ripe')?'flowerPop':'gardenSplash')
      }
    }
    function draw(message='',changed=[]) {
      modal.classList.remove('arranging','panorama')
      const g=read(log.nursery), coins=num(log.coins), drops=num(log.drops)
      const kinds=Object.values(g.harvest).filter(Boolean).length
      const level=1+Math.floor((g.beds.length-6)/2)
      const limit=level*2
      const total=Object.values(g.shared).reduce((a,b)=>a+b,0)
      const next=landmarks.find(([n])=>n>total)
      const free=!kinds && !g.beds.some(Boolean)
      const packet=i=>g.seeds[plants[i][0]]
      const price=i=>(packet(i) || (free && i===0))?0:plants[i][2]
      const basicComplete=plants.slice(0,7).every(([id])=>g.harvest[id])
      const parents=i=>plants[i][4]?.map(index=>plants[index])
      const unlocked=i=>packet(i)>0 || (parents(i)?parents(i).every(([id])=>g.stock[id]>0):i!==7 || basicComplete)
      function seedLabel(i) {
        if(empty<0) return '花盆已满'
        if(free && i===0) return '免费播种'
        if(packet(i)) return '种子 ×'+packet(i)+' · 播种'
        if(parents(i)) return parents(i).map(([,name])=>name).join('＋')
        if(!unlocked(i)) return '收获前 7 种解锁'
        return coins<price(i)?'差 '+(price(i)-coins)+' 币':price(i)+' 币播种'
      }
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
        const fill=host && !ready && need-b.water>1 && drops>=need-b.water
        return `${fill?'<div class="potActions">':''}<button data-tend="${j}" class="${ready?'ripe':dry?'dry':''}" ${dry&&!host?'disabled':''}>
          ${ready?flower(i):art(step)}<b>${name} · ${stages[step]}</b><progress value="${b.water}" max="${need}"></progress>
          <small>${ready?'收获鲜花':dry?(host?'练习浇水':'去花园练习赚水滴'):'浇 1 滴 · '+b.water+' / '+need}</small></button>${fill?`<button data-fill="${j}" aria-label="浇满${name}，用 ${need-b.water} 滴">浇满 · ${need-b.water} 滴</button></div>`:''}`
      }
      const body=()=>{
        if(tab===4) return GardenStudy.field()
        if(tab===0) return `<div class="beds">${g.beds.map(pot).join('')}</div>`
        if(tab===1) return `<div class="seedGrid">${plants.map(([,name,,need],i)=>
          `<button data-seed="${i}" ${empty<0||coins<price(i)||!unlocked(i)?'disabled':''}>${flower(i)}
            <b>${name} · ${need} 滴</b><small>${seedLabel(i)}</small></button>`).join('')}</div>`
        if(tab===2) return `<div class="seedGrid">${plants.map(([id,name],i)=>
          `<button data-bloom="${i}" aria-pressed="${chosen===i}" class="${g.harvest[id]?'':'undiscovered'}">${flower(i)}<b>${name}</b>
          <small>${g.harvest[id]?'收获 '+g.harvest[id]+' · 剩 '+g.stock[id]:'尚未收获'}</small></button>`).join('')}</div>
          <div class="flowerSend">${host?'<button id="flowerInfo">花朵知识</button>':''}<select aria-label="鲜花去向"><option value="yard">我的庭院</option><option value="class">班级花园</option>
          ${students.map((p,i)=>p.resident?'':`<option value="${i}">送给 ${i+1} · ${esc(p.name)}</option>`).join('')}</select>
          <button id="sendBloom" ${g.stock[plants[chosen][0]]?'':'disabled'}>送出 1 盆${plants[chosen][1]}</button></div>`
        return `<div class="classBed"><div class="gardenPrizes">${prizes.map((name,i)=>
          `<span class="${total>=2*i+1?'':'undiscovered'}">${art(i+12)}${total>=2*i+1?name:2*i+1+' 盆解锁'}</span>`).join('')}</div>
          <div class="gardenMilestones">${landmarks.map(([n,icon,label])=>`<span class="${total<n?'locked':''}"><i>${icon}</i>${total<n?n+' 盆':label}</span>`).join('')}</div>
          <div class="gardenRow">${plants.map(([id,name],i)=>`<span class="${g.shared[id]?'':'undiscovered'}">${flower(i)}${name} ×${g.shared[id]}</span>`).join('')}</div></div>`
      }
      const packets=Object.values(g.seeds).reduce((a,b)=>a+b,0)
      const balance=`🪙 ${coins}　💧 ${drops}　🌱 ${packets}`
      const tools=`<button id="editGarden">布置</button><button id="viewGarden">全景</button>
          ${level<4?`<button id="expandGarden" ${kinds<limit?'disabled':''}>${kinds<limit?'扩建 '+kinds+'/'+limit+' 种':'扩建 +2 盆'}</button>`:''}
          <button class="classBorder" data-class-bed><b>班级 · ${total} 盆</b></button>
          ${growing.length?`<button id="waterAll" ${drops<growing.length?'disabled':''}>每盆浇 1 滴 · 需 ${growing.length} 滴</button>`:''}
          ${ripe.length?`<button id="harvestAll">收获全部 · ${ripe.length} 盆</button>`:''}`
      // During watering keep the other pots and the navigation in place.
      const beds=modal.querySelector('.beds')
      if(host && !tab && changed.length && beds) {
        modal.querySelector('.nurseryHead span').textContent=balance
        modal.querySelector('.gardenTools').innerHTML=tools
        modal.querySelector('[role=status]').textContent=message
        for(const j of changed) beds.children[j].outerHTML=pot(g.beds[j],j)
        for(const j of growing) {
          if(changed.includes(j)) continue
          const left=needFor(g.beds[j])-g.beds[j].water
          if(!drops || (left>drops && beds.children[j].matches('.potActions')))
            beds.children[j].outerHTML=pot(g.beds[j],j)
        }
      } else {
        modal.dataset.view=tab
        modal.innerHTML=`<div class="nurseryHead"><strong>${host?'梦幻花园 · Lv.'+level:'种植园'}</strong><span>${balance}</span>
          ${host?'<button id="water">💧 浇水练习</button>':'<button id="leaveGarden">完成</button>'}</div>
          <div class="gardenTabs">${(host?[...tabs,'键盘花田']:tabs).map((name,i)=>`<button data-nursery="${i}" aria-pressed="${tab===i}">${name}</button>`).join('')}
          ${host?'<button id="leaveGarden">回校园 ›</button>':''}</div>
          ${host && !tab?`<div class="gardenTools">
            ${tools}
          </div>`:''}
          ${body()}<div role="status">${message||[
            !drops&&growing.length&&host?'点缺水的花盆开始练习，完成后自动浇 1 滴水。':'练习按对 10 次得 1 滴水，离开后植物不会枯萎。',
            empty<0?'花盆已满，先收获开花的植物吧。':'将播进 '+(slot+1)+' 号花盆 · 优先用奖励种子。杂交花需要配方中的两种库存各 1 盆。',
            '已收集 '+kinds+' / '+plants.length+' 种 · 选一盆花送给同学、放进庭院或建设班级花园。',
            '全班已种下 '+total+' 盆花 · '+(next?'再送 '+(next[0]-total)+' 盆解锁'+next[2]:'所有装饰都已解锁！'),
            '点字母或数字练习。空盆表示没练过，橙色标记提醒复习，分天巩固可以开花。'
          ][tab]}</div>`
      }
      if(tab===0) {
        const field=modal.querySelector('.beds')
        field.dataset.count=g.beds.length
        if(host) {
          if(g.layout || g.beds.length>6) GardenLayout.arrange(field,g.layout||GardenLayout.defaults(g.beds.length))
          const task=document.createElement('button')
          task.id='petMission'
          task.textContent='宠物小任务'
          task.onclick=GardenStudy.mission
          modal.querySelector('[role=status]').append(task)
          modal.querySelector('#editGarden').onclick=()=>GardenLayout.edit(modal,g,layout=>{
            g.layout=layout
            commit(g,'花盆的位置保存好啦！',{cue:'step'})
          },()=>draw())
          modal.querySelector('#viewGarden').onclick=()=>{
            modal.classList.add('panorama')
            field.inert=true
            const exit=modal.querySelector('#viewGarden')
            exit.textContent='退出全景'
            exit.onclick=()=>draw()
            exit.focus()
          }
          const expand=modal.querySelector('#expandGarden')
          if(expand) expand.onclick=()=>{
            if(kinds<limit) return
            g.beds.push(null,null)
            g.layout=null
            commit(g,'新添了两个花盆！已为你重新排好花台。')
          }
        }
      }
      const on=(key,fn)=>modal.querySelectorAll('[data-'+key+']').forEach(el=>el.onclick=()=>fn(+el.dataset[key]))
      modal.querySelector('#leaveGarden').onclick=host?done:()=>modal.close()
      if(host) modal.querySelector('#water').onclick=()=>showPage('water')
      if(host && !tab) modal.querySelector('[data-class-bed]').onclick=()=>{tab=3;draw()}
      const waterAll=modal.querySelector('#waterAll'), harvestAll=modal.querySelector('#harvestAll')
      if(waterAll) waterAll.onclick=()=>{
        if(drops<growing.length) return
        growing.forEach(j=>g.beds[j].water++)
        commit(g,'浇好了 '+growing.length+' 盆花，开花的可以收获啦！',{drops:growing.length,changed:growing,cue:'water'})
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
        if(parents(i) && !packet(i)) {
          const [[a,first],[b,second]]=parents(i)
          const note='用库存中的'+first+'和'+second+'各 1 盆培育'+name+'，立即种入 '+(slot+1)+' 号花盆。'
          return confirmAction(modal,'培育'+name,note,'确认培育',()=>{
            g.stock[a]--
            g.stock[b]--
            g.beds[slot]={id,water:0}
            tab=0
            commit(g,name+'播种成功，浇水看看它的样子吧！',{cue:'sprout'})
          })
        }
        if(packet(i) && !(free && i===0)) g.seeds[plants[i][0]]--
        g.beds[slot]={id,water:0}
        tab=0
        commit(g,name+(drops?'种好了，点花盆浇水吧！':host?'种好了，点花盆练习赚水滴吧！':'种好了，去花园练习赚水滴吧！'),{coins:cost,cue:'sprout'})
      })
      on('tend',j=>{
        const b=g.beds[j], i=plants.findIndex(([id])=>id===b.id)
        const [,name,,need]=plants[i]
        if(b.water<need) {
          if(!drops) {
            if(host) showPage('water',{waterBed:{slot:j,id:b.id,name}})
            return
          }
          waterPot(g,j)
        } else {
          harvest(g,j)
          commit(g,'收获了'+name+'！去鲜花图鉴看看吧。')
        }
      })
      if(host && tab===0 && drops) {
        on('fill',j=>{
          const cost=needFor(g.beds[j])-g.beds[j].water
          if(cost>0 && drops>=cost) waterPot(g,j,cost)
        })
        for(const j of growing) {
          const button=modal.querySelector('[data-tend="'+j+'"]')
          holdToWater(button,Math.min(drops,needFor(g.beds[j])-g.beds[j].water),n=>waterPot(g,j,n))
        }
      }
      on('bloom',i=>{chosen=i;draw()})
      if(tab===4) GardenStudy.bind(modal)
      if(tab===2) {
        if(host) modal.querySelector('#flowerInfo').onclick=()=>GardenStudy.card(chosen)
        const select=modal.querySelector('select')
        select.value=recipient
        select.onchange=()=>recipient=select.value
        modal.querySelector('#sendBloom').onclick=()=>{
          const [id,name]=plants[chosen]
          if(!g.stock[id]) return
          const to=select.selectedOptions[0].textContent
          confirmAction(modal,'确认送花','将 1 盆'+name+'送到「'+to+'」，库存会减少 1 盆。','确认送出',()=>{
            g.stock[id]--
            if(recipient==='class') {
              g.shared[id]++
              tab=3
              commit(g,'班级花园多了一盆'+name+'！'+(next && next[0]===total+1?'解锁了'+next[2]+'！':''))
            } else {
              const person=students[+recipient]
              commit(g,person?'已送到'+esc(person.name)+'的庭院 · 友情 +1 · “谢谢你的'+name+'！”':'已放入我的庭院，可在装修模式移动或收起。',{person,bloom:chosen})
            }
          })
        }
      }
    }
    const targetBed=host && waterBed && initial.beds[waterBed.slot]
    if(targetBed && targetBed.id===waterBed.id && targetBed.water<needFor(targetBed) && num(log.drops))
      waterPot(initial,waterBed.slot)
    else if(targetBed && !num(log.drops)) draw('还差 '+Learning.untilDrop()+' 次正确按键就有水啦，点花盆继续练习。')
    else draw()
    waterBed=null
    if(!host) modal.showModal()
  }
  return {plants,art,flower,open,grant}
})()
