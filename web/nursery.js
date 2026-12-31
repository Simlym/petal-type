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
  const shoot=step=>`<i class="shoot" aria-hidden="true" style="background-position:${step%2*100}% ${step>1?100:0}%"></i>`
  const num=v=>Number.isSafeInteger(v) && v>0?v:0
  function read(raw) {
    const counts=key=>plants.map(([id])=>num(raw?.[key]?.[id]))
    const beds=Array.from(Array.isArray(raw?.beds)?raw.beds:[],bed=>{
      const i=plants.findIndex(([id])=>id===bed?.id)
      return i<0?null:{id:bed.id,water:Math.min(plants[i][3],num(bed.water)),site:bed.site}
    })
    // Import the former decorative meadow once, as living seedlings.
    if(Array.isArray(raw?.meadow)) for(const p of raw.meadow) {
      if(!Array.isArray(p)||p.length!==3||!p.every(Number.isInteger)||!plants[p[0]]) continue
      const [i,x,y]=p
      beds.push({id:plants[i][0],water:Math.ceil(plants[i][3]/4),site:GardenLayout.clamp(x,y,0)})
    }
    GardenLayout.restore(beds,raw?.layout)
    const table=key=>Object.fromEntries(counts(key).map((n,i)=>[plants[i][0],n]))
    return {beds,seeds:table('seeds'),harvest:table('harvest'),stock:table('stock'),shared:table('shared')}
  }
  const rainbowUnlocked=g=>plants.slice(0,7).every(([id])=>num(g?.harvest?.[id]))
  function seedCatalog(log) {
    const g=log.nursery
    return plants.map(([id,name,price,water],i)=>({
      id,name,price,water,image:flower(i),count:num(g?.seeds?.[id]),
      locked:id==='rainbow' && !rainbowUnlocked(g)
    }))
  }
  function buySeed(log,id,save) {
    const item=seedCatalog(log).find(p=>p.id===id)
    if(!item?.price || item.locked || log.coins<item.price) return '无法购买这包种子'
    const previous=log.nursery
    log.nursery=read(previous)
    log.nursery.seeds[id]++
    log.coins-=item.price
    if(!save()) {
      log.nursery=previous
      log.coins+=item.price
      return '保存失败，未扣币'
    }
    audio.cue('treasure')
    return '已购买 1 包'+item.name+'种子，花费 '+item.price+' 校园币'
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
  // A tap tends the plant, a stationary hold previews water, and movement takes priority.
  function gesture(button,field,{limit=0,water,drop,seed=false}) {
    button.onpointerdown=e=>{
      if(e.button!==0||!e.isPrimary) return
      const label=button.querySelector('small'), original=label.textContent
      const target=button.closest('.potActions')||button
      const rect=field.getBoundingClientRect()
      let count=0,timer,marker
      function preview() {
        if(!button.isConnected) return
        label.textContent='松开浇 '+(++count)+' 滴'
        if(count<limit) timer=setTimeout(preview,220)
      }
      if(limit) timer=setTimeout(preview,450)
      function reset() {
        clearTimeout(timer)
        label.textContent=original
        button.onpointermove=button.onpointerup=button.onlostpointercapture=button.onpointercancel=null
        window.removeEventListener('blur',reset)
        target.classList.remove('dragPlant')
        target.style.transform=''
        field.classList.remove('dragging')
        marker?.remove()
      }
      function inside(t) {
        return t.clientX>=rect.left&&t.clientX<=rect.right&&t.clientY>=rect.top&&t.clientY<=rect.bottom
      }
      button.setPointerCapture(e.pointerId)
      window.addEventListener('blur',reset)
      button.onlostpointercapture=button.onpointercancel=reset
      button.onpointermove=t=>{
        const dx=t.clientX-e.clientX,dy=t.clientY-e.clientY
        if(!marker&&Math.hypot(dx,dy)<7) return
        if(!marker) {
          clearTimeout(timer)
          label.textContent=original
          field.classList.add('dragging')
          target.classList.add('dragPlant')
          marker=document.createElement('i')
          marker.className='landing'
          if(seed) marker.append(button.querySelector('.botanical').cloneNode(true))
          field.append(marker)
        }
        if(!seed) target.style.transform='translate('+dx+'px,'+dy+'px)'
        marker.hidden=!inside(t)
        marker.style.left=(t.clientX-rect.left)+'px'
        marker.style.top=(t.clientY-rect.top)+'px'
      }
      button.onpointerup=t=>{
        reset()
        if(!count&&!marker) return
        const click=button.onclick
        button.onclick=ev=>ev.preventDefault()
        setTimeout(()=>button.onclick=click,0)
        if(marker) {
          if(inside(t)) drop(t)
        } else water(count)
      }
    }
  }
  function panelHead(title,actions,closeLabel) {
    return `<div class="panelHead"><b>${title}</b>${actions}
      <div class="panelPages" hidden><button aria-label="上一页">‹</button><span></span><button aria-label="下一页">›</button></div>
      <button data-nursery="0" aria-label="${closeLabel}">×</button></div>`
  }
  function paginate(box,selected=0) {
    const grid=box.querySelector('.seedGrid,.seedStrip')
    if(!grid) return
    const cards=[...grid.children], pager=box.querySelector('.panelPages')
    const [prev,next]=pager.querySelectorAll('button')
    let first=selected, size=0
    function show(index) {
      first=Math.floor(index/size)*size
      cards.forEach((card,i)=>card.hidden=i<first||i>=first+size)
      pager.hidden=size>=cards.length
      prev.disabled=first===0
      next.disabled=first+size>=cards.length
      pager.querySelector('span').textContent=(1+first/size)+' / '+Math.ceil(cards.length/size)
    }
    function fit() {
      if(!box.isConnected || !grid.clientWidth) return
      const css=getComputedStyle(grid)
      const columns=css.gridTemplateColumns.split(' ').length
      const gap=parseFloat(css.rowGap)
      const available=parseFloat(getComputedStyle(box).maxHeight)-(box.scrollHeight-grid.offsetHeight)-6
      const height=Math.max(...cards.map(card=>card.offsetHeight))
      const rows=Math.max(1,Math.floor((available+gap)/(height+gap)))
      size=columns*rows
      show(first)
    }
    prev.onclick=()=>show(first-size)
    next.onclick=()=>show(first+size)
    fit()
    new ResizeObserver(fit).observe(box)
  }
  function open({log,students,save,esc,done,tab=0,host,target,waterBed,summary}) {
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
    let lawn=initial.beds[waterBed?.slot]?.site[2]??0, repeat=false
    let chosen=Math.max(0,first), recipient=target && students.includes(target)?String(students.indexOf(target)):'yard'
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
      commit(g,name+note,{drops:amount,changed:[j],cue:'water'})
    }
    // Spend and grant in one profile write. The editor and garden may share this object.
    function commit(next,message,{coins=0,drops=0,person=null,bloom=-1,changed=[],cue='treasure',planted=false}={}) {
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
      if(host && planted && repeat) modal.querySelector('.seedShop').click()
      for(const j of changed) {
        const button=modal.querySelector('[data-tend="'+j+'"],[data-sow="'+j+'"]')
        if(!button) continue
        if(changed.length===1 && !waterBed) button.focus({preventScroll:true})
        button.classList.add(button.classList.contains('ripe')?'flowerPop':'gardenSplash')
      }
      if(host && drops) modal.dispatchEvent(new CustomEvent('watered',{detail:changed}))
    }
    function draw(message='',changed=[]) {
      modal.classList.remove('arranging','panorama')
      modal.onclick=modal.onkeydown=null
      let pendingSite=null
      const g=read(log.nursery), coins=num(log.coins), drops=num(log.drops)
      const kinds=Object.values(g.harvest).filter(Boolean).length
      const all=g.beds.filter(Boolean)
      const last=all.reduce((n,b)=>Math.max(n,b.site[2]),0)
      lawn=Math.min(lawn,last+(all.length?1:0))
      const visible=[]
      g.beds.forEach((b,j)=>{if(b&&(!host||b.site[2]===lawn)) visible.push(j)})
      const total=Object.values(g.shared).reduce((a,b)=>a+b,0)
      const next=landmarks.find(([n])=>n>total)
      const free=!kinds && !g.beds.some(Boolean)
      const packet=i=>g.seeds[plants[i][0]]
      const price=i=>(packet(i) || (free && i===0))?0:plants[i][2]
      const basicComplete=rainbowUnlocked(g)
      const parents=i=>plants[i][4]?.map(index=>plants[index])
      const unlocked=i=>packet(i)>0 || (parents(i)?parents(i).every(([id])=>g.stock[id]>0):i!==7 || basicComplete)
      function seedLabel(i) {
        if(free && i===0) return '免费播种'
        if(packet(i)) return '种子 ×'+packet(i)+' · 播种'
        if(parents(i)) return parents(i).map(([,name])=>name).join('＋')
        if(!unlocked(i)) return '收获前 7 种解锁'
        return coins<price(i)?'差 '+(price(i)-coins)+' 币':price(i)+' 币播种'
      }
      const growing=[],ripe=[]
      for(const j of visible) (g.beds[j].water<needFor(g.beds[j])?growing:ripe).push(j)
      const empty=g.beds.indexOf(null)
      const slot=empty<0?g.beds.length:empty
      const pot=(b,j)=>{
        const i=plants.findIndex(([id])=>id===b.id), [,name,,need]=plants[i]
        const step=Math.floor(4*b.water/need), ready=step===4
        const dry=!ready&&!drops
        const fill=host && !ready && need-b.water>1 && drops>=need-b.water
        return `${fill?'<div class="potActions">':''}<button data-tend="${j}" data-flower="${name}" data-stage="${step}" class="${ready?'ripe':dry?'dry':''}" ${dry&&!host?'disabled':''}>
          ${ready?flower(i):host?shoot(step):art(step)}<span class="potLabel"><b>${name} · ${stages[step]}</b><progress value="${b.water}" max="${need}"></progress>
          <small>${ready?'收获鲜花':dry?(host?'练习浇水 · '+b.water+' / '+need:'去花园练习赚水滴'):'浇 1 滴 · '+b.water+' / '+need}</small></span></button>${fill?`<button data-fill="${j}" aria-label="浇满${name}，用 ${need-b.water} 滴">浇满 · ${need-b.water} 滴</button></div>`:''}`
      }
      const body=(view=tab)=>{
        if(view===4) return GardenStudy.field()
        if(view===0) return `<div class="beds">${visible.map(j=>pot(g.beds[j],j)).join('')}${host?'':'<button class="emptyBed" data-sow="'+slot+'">＋ 播种</button>'}</div>`
        if(view===1) return `<div class="seedGrid">${plants.map(([,name,,need],i)=>
          `<button data-seed="${i}" ${coins<price(i)||!unlocked(i)?'disabled':''}>${flower(i)}
            <b>${name} · ${need} 滴</b><small>${seedLabel(i)}</small></button>`).join('')}</div>`
        if(view===2) return `<div class="seedGrid">${plants.map(([id,name],i)=>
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
      summary?.({count:all.length,kinds,total:plants.length,drops,packets})
      const tools=`<button id="gardenMore" aria-expanded="false" title="园艺工具">🧰 工具</button>
        <div class="gardenMenu" hidden>
          <div><button id="prevLawn" aria-label="上一片草地" ${lawn?'':'disabled'}>‹</button>
            <b>草地 ${lawn+1}</b><button id="nextLawn" ${lawn>=last&&!visible.length?'disabled':''}>${lawn<last?'下一片 ›':'＋ 新草地'}</button></div>
          ${growing.length?`<button id="waterAll" ${drops<growing.length?'disabled':''}>全部浇水 · ${growing.length} 滴</button>`:''}
          ${ripe.length?`<button id="harvestAll">全部收获 · ${ripe.length} 株</button>`:''}
          <button id="editGarden" ${visible.length?'':'disabled'}>整理花株</button><button id="viewGarden">欣赏全景</button>
        </div>`
      // During watering keep the other pots and the navigation in place.
      const beds=modal.querySelector('.beds')
      if(host&&!tab) closeTray()
      if(host && !tab && changed.length && beds) {
        modal.querySelector('.gardenTools').innerHTML=tools
        modal.querySelector('[role=status]').textContent=message
        for(const j of changed) beds.children[visible.indexOf(j)].outerHTML=pot(g.beds[j],j)
        for(const j of growing) {
          if(changed.includes(j)) continue
          const left=needFor(g.beds[j])-g.beds[j].water
          if(!drops || (left>drops && beds.children[visible.indexOf(j)].matches('.potActions')))
            beds.children[visible.indexOf(j)].outerHTML=pot(g.beds[j],j)
        }
      } else {
        modal.dataset.view=tab
        const header=!host?`<div class="nurseryHead"><strong>种植园</strong><span>${balance}</span><button id="leaveGarden">完成</button></div>
          <div class="gardenTabs">${tabs.map((name,i)=>`<button data-nursery="${i}" aria-pressed="${tab===i}">${name}</button>`).join('')}</div>`
          :`<div class="nurseryHead"><div class="gardenTools">${tools}</div></div>
            <div class="gardenPlaces">
              <button class="seedShop" data-sow="${slot}">
                <svg viewBox="0 0 627 627" aria-hidden="true">
                  <g fill="#ffdaac"><ellipse cx="319" cy="272" rx="16" ry="16"/><ellipse cx="376" cy="258" rx="14" ry="16"/></g>
                  <path d="M308 274q11 9 22-5 M367 260q10 8 19-5" stroke="#542614" stroke-width="5" stroke-linecap="round"/>
                </svg><b>种子小铺</b></button>
              <button id="water"><b>浇水练习</b></button>
              <button data-nursery="2"><b>鲜花图鉴</b></button>
              <button data-nursery="4"><b>键盘花田</b></button>
              <button class="mapSign east" id="leaveGarden" aria-keyshortcuts="ArrowRight"><b>回校园</b></button>
            </div>`
        const status=`<div role="status">${message||[
            host?(visible.length?'轻点浇水或收获，拖动换位置。':free?'点草地种下第一朵雏菊，首包免费。':'点草地选位置，或把种子拖到草地上。'):'练习按对 10 次得 1 滴水，离开后植物不会枯萎。',
            '自动选择空地播种。优先用奖励种子，杂交花需要两种库存各 1 盆。',
            '已收集 '+kinds+' / '+plants.length+' 种 · 选一盆花送给同学、放进庭院或建设班级花园。',
            '全班已种下 '+total+' 盆花 · '+(next?'再送 '+(next[0]-total)+' 盆解锁'+next[2]:'所有装饰都已解锁！'),
            '点字母或数字练习。空盆表示没练过，橙色标记提醒复习，分天巩固可以开花。'
          ][tab]}</div>`
        modal.innerHTML=header+body(host?0:tab)
        if(host && tab) {
          const title=tab===4?'键盘花田':tab===3?'班级贡献':'鲜花图鉴'
          const actions=tab===2?`<button data-nursery="3">班级贡献 · ${total} 盆</button>`:tab===3?'<button data-nursery="2">回鲜花图鉴</button>':''
          modal.insertAdjacentHTML('beforeend',`<section class="gardenPanel" aria-label="${title}">${panelHead(title,actions,'关闭'+title)}${body()}${status}</section>`)
          paginate(modal.querySelector('.gardenPanel'),chosen)
          const field=modal.querySelector('.beds')
          GardenLayout.arrange(field,visible.map(j=>g.beds[j].site))
          field.inert=true
          modal.onclick=e=>{if(e.target===modal) {tab=0;draw()}}
          modal.querySelector('#gardenMore').onclick=()=>{tab=0;draw();modal.querySelector('#gardenMore').click()}
        } else modal.insertAdjacentHTML('beforeend',status)
      }
      if(tab===0) {
        const field=modal.querySelector('.beds')
        if(host) {
          const points=visible.map(j=>g.beds[j].site)
          GardenLayout.arrange(field,points)
          const menu=modal.querySelector('.gardenMenu'), more=modal.querySelector('#gardenMore')
          const setMenu=open=>{
            menu.hidden=!open
            more.setAttribute('aria-expanded',String(open))
          }
          more.onclick=()=>{closeTray();setMenu(menu.hidden)}
          modal.onclick=e=>{if(!e.target.closest('.gardenTools')) setMenu(false)}
          modal.onkeydown=e=>{
            if(e.key!=='Escape') return
            if(!menu.hidden) {setMenu(false);more.focus()}
            else if(modal.querySelector('.seedTray')) {closeTray();modal.querySelector('[data-sow]').focus()}
          }
          field.onclick=e=>{
            if(e.target!==field) return
            if(!menu.hidden) return setMenu(false)
            const site=GardenLayout.site(field,e,lawn)
            if(points.some(p=>GardenLayout.overlap(p,site))) return draw('这里离其他花太近了，换块空地试试。')
            tray(site)
          }
          for(const j of visible) {
            const button=field.querySelector('[data-tend="'+j+'"]')
            const b=g.beds[j]
            gesture(button,field,{
              limit:Math.min(drops,needFor(b)-b.water),
              water:n=>waterPot(g,j,n),
              drop:event=>{
                const site=GardenLayout.site(field,event,lawn)
                const hit=visible.find(k=>k!==j&&GardenLayout.overlap(g.beds[k].site,site))
                if(hit===undefined) b.site=site
                else [b.site,g.beds[hit].site]=[g.beds[hit].site,b.site]
                commit(g,hit===undefined?'已移栽到新位置。':'两株花交换了位置。',{cue:'step'})
              }
            })
          }
          modal.querySelector('#prevLawn').onclick=()=>{lawn--;draw()}
          modal.querySelector('#nextLawn').onclick=()=>{lawn++;draw()}
          const status=modal.querySelector('[role=status]')
          status.classList.toggle('gardenWarning',/保存失败|太近|已经有花|还差/.test(message))
          modal.querySelector('#editGarden').onclick=()=>GardenLayout.edit(modal,points,layout=>{
            visible.forEach((j,i)=>g.beds[j].site=layout[i])
            commit(g,'花株的位置保存好啦！',{cue:'step'})
          },()=>draw())
          modal.querySelector('#viewGarden').onclick=()=>{
            modal.classList.add('panorama')
            field.inert=true
            const exit=modal.querySelector('#viewGarden')
            modal.querySelector('.gardenTools').replaceChildren(exit)
            exit.textContent='退出全景'
            exit.onclick=()=>draw()
            exit.focus()
          }
        }
      }
      const on=(key,fn)=>modal.querySelectorAll('[data-'+key+']').forEach(el=>el.onclick=()=>fn(+el.dataset[key]))
      if(!host) modal.querySelector('#leaveGarden').onclick=()=>modal.close()
      else {
        modal.querySelector('#leaveGarden').onclick=done
        modal.querySelector('#water').onclick=()=>showPage('water')
      }
      const waterAll=modal.querySelector('#waterAll'), harvestAll=modal.querySelector('#harvestAll')
      if(waterAll) waterAll.onclick=()=>{
        if(drops<growing.length) return
        growing.forEach(j=>g.beds[j].water++)
        commit(g,'浇好了 '+growing.length+' 株花，开花的可以收获啦！',{drops:growing.length,changed:growing,cue:'water'})
      }
      if(harvestAll) harvestAll.onclick=()=>{
        ripe.forEach(j=>harvest(g,j))
        commit(g,'收获了 '+ripe.length+' 株鲜花，已放进图鉴！')
      }
      on('nursery',i=>{tab=host && i===tab?0:i;draw()})
      function closeTray() {
        modal.querySelector('.seedTray')?.remove()
        modal.querySelector('.plantSpot')?.remove()
        pendingSite=null
      }
      function tray(site) {
        closeTray()
        pendingSite=site
        const field=modal.querySelector('.beds')
        const box=document.createElement('section')
        box.className='gardenPanel seedTray'
        box.setAttribute('aria-label','种子小铺')
        if(site) {
          const marker=document.createElement('i')
          marker.className='plantSpot'
          marker.style.left=site[0]+'%'
          marker.style.top=site[1]+'%'
          field.append(marker)
        }
        const order=plants.map((_,i)=>i)
        const rank=i=>free&&i===0?-1:packet(i)?0:unlocked(i)&&coins>=price(i)?1:2
        order.sort((a,b)=>rank(a)-rank(b))
        const hint=rank(order[0])===2?'去打字闯关，赚种子和校园币吧！':site?'选一种花种在这里':'拖到草地上，或轻点自动播种'
        box.innerHTML=panelHead('种子小铺 · '+hint,`<label><input type="checkbox" ${repeat?'checked':''}>连续播种</label>`,'收起种子')+`
          <div class="seedStrip">${order.map(i=>`<button data-seed="${i}" ${rank(i)===2?'disabled':''}>
            <i class="packetArt">${flower(i)}</i><b>${plants[i][1]}</b><small>${seedLabel(i)}</small></button>`).join('')}</div>`
        modal.append(box)
        box.querySelector('input').onchange=e=>repeat=e.target.checked
        const strip=box.lastElementChild
        box.querySelector('[data-nursery]').onclick=closeTray
        if(site) {
          const y=15+site[1]*.81
          box.classList.toggle('belowSpot',y<50)
          box.style.maxHeight=(Math.max(y,100-y)-12)+'cqh'
        }
        paginate(box)
        for(const button of strip.children) {
          const i=+button.dataset.seed
          button.onclick=()=>sow(i)
          gesture(button,field,{seed:true,drop:event=>{
            const point=GardenLayout.site(field,event,lawn)
            if(visible.some(j=>GardenLayout.overlap(g.beds[j].site,point))) return draw('这里已经有花了，换块空地试试。')
            pendingSite=point
            sow(i)
          }})
        }
      }
      on('sow',()=>{
        if(!host) {tab=1;return draw()}
        if(tab) {tab=0;draw();return modal.querySelector('.seedShop').click()}
        modal.querySelector('.gardenMenu').hidden=true
        modal.querySelector('#gardenMore').setAttribute('aria-expanded','false')
        if(modal.querySelector('.seedTray')) closeTray()
        else tray(null)
      })
      function plant(id) {
        const site=pendingSite||GardenLayout.vacant(all.map(b=>b.site),lawn)
        g.beds[slot]={id,water:0,site}
        lawn=site[2]
        tab=0
      }
      on('seed',sow)
      function sow(i) {
        if(!unlocked(i) || coins<price(i)) return
        const [id,name]=plants[i]
        const cost=price(i)
        if(parents(i) && !packet(i)) {
          const [[a,first],[b,second]]=parents(i)
          const note='用库存中的'+first+'和'+second+'各 1 盆培育'+name+'，立即种在草地上。'
          return confirmAction(modal,'培育'+name,note,'确认培育',()=>{
            g.stock[a]--
            g.stock[b]--
            plant(id)
            commit(g,name+'播种成功，浇水看看它的样子吧！',{cue:'leaves',planted:true})
          })
        }
        if(packet(i) && !(free && i===0)) g.seeds[plants[i][0]]--
        plant(id)
        commit(g,name+(drops?'种好了，点花株浇水吧！':host?'种好了，点花株练习赚水滴吧！':'种好了，去花园练习赚水滴吧！'),{coins:cost,cue:'leaves',planted:true})
      }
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
    else if(targetBed && !num(log.drops)) draw('还差 '+Learning.untilDrop()+' 次正确按键就有水啦，点花株继续练习。')
    else draw()
    waterBed=null
    if(!host) modal.showModal()
  }
  return {plants,art,flower,open,grant,seedCatalog,buySeed}
})()
