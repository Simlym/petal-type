'use strict'
const FashionShow=(()=>{
  const poses={idle:'微笑',wave:'挥手',tilt:'歪头',taDa:'亮相',jump:'跳跃',run:'奔跑'}
  const W=2400,H=1500
  let sheets
  // file:// images taint a canvas. Load the bundled copies only for classic heads.
  function portraits(){
    if(!sheets)sheets=new Promise((resolve,reject)=>{
      const script=document.createElement('script')
      script.onload=()=>resolve(window.photoSheets)
      script.onerror=()=>{sheets=null;reject(Error('头像载入失败'))}
      script.src='art/photo-sheets.js'
      document.head.append(script)
    })
    return sheets
  }
  async function capture(stage,background){
    // Freeze live joint transforms before any asynchronous image loading.
    const copy=stage.cloneNode(true)
    copy.style.removeProperty("position")
    copy.style.removeProperty("left")
    const joints=stage.querySelectorAll('g[class]')
    copy.querySelectorAll('g[class]').forEach((node,i)=>{
      const css=getComputedStyle(joints[i])
      if(css.display==='none')node.style.display='none'
      if(css.opacity!=='1')node.style.opacity=css.opacity
      if(css.transform!=='none'&&!node.hasAttribute('transform')){
        node.style.transformOrigin=css.transformOrigin
        node.style.transform=css.transform
      }
    })
    copy.setAttribute('width',W)
    copy.setAttribute('height',H)
    const images=copy.querySelectorAll('image')
    if(images.length){
      const assets=await portraits()
      const defs=copy.querySelector('defs')
      const seen=new Set()
      for(const image of images){
        const sheet=image.getAttribute('href')==='art/pupils.png'?'pupils':'faces'
        if(!seen.has(sheet)){
          const source=image.cloneNode(false)
          source.removeAttribute('style')
          source.id='sheet-'+sheet
          source.setAttribute('href',assets[sheet])
          defs.append(source)
          seen.add(sheet)
        }
        const use=document.createElementNS(copy.namespaceURI,'use')
        use.setAttribute('href','#sheet-'+sheet)
        use.setAttribute('style',image.getAttribute('style'))
        image.replaceWith(use)
      }
    }
    const img=new Image()
    img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(copy))
    await img.decode()
    const canvas=document.createElement('canvas')
    canvas.width=W
    canvas.height=H
    const ctx=canvas.getContext('2d')
    if(background){
      // Local file previews cannot read a canvas containing file:// images.
      if(location.protocol==='file:'){
        const sky=ctx.createLinearGradient(0,0,0,H)
        sky.addColorStop(0,'#aee6ff')
        sky.addColorStop(.45,'#fff6cf')
        sky.addColorStop(1,'#8cbd72')
        ctx.fillStyle=sky
        ctx.fillRect(0,0,W,H)
      }else{
        const scene=new Image()
        scene.src=background
        await scene.decode()
        const width=scene.naturalWidth*H/scene.naturalHeight
        ctx.drawImage(scene,(W-width)/2,0,width,H)
      }
    }
    ctx.drawImage(img,0,0)
    return canvas.toDataURL('image/png')
  }
  async function save(src){
    const native=window.go?.main?.PhotoStore
    if(native)return await native.Save(src.split(',')[1])?'照片已保存':'已取消保存'
    const link=document.createElement('a')
    link.href=src
    link.download='花瓣时光-'+Date.now()+'.png'
    link.click()
    return '已开始下载照片'
  }
  function open(root,people,first,mode,esc,back){
    let cast=[first],active=first,page=0,query='',frame=0,elapsed=0,last=0,playing=false
    const actions=new Map([[first,'wave']])
    const pageSize=8
    const stageTime=5600
    const reduced=document.body.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches
    root.innerHTML=`<div class="classTabs showBar">
      <button id="toCloset">‹ 换装小屋</button>
      <button data-show="runway">班级时装秀</button><button data-show="photo">拍照合影</button>
      <strong id="showLead"></strong></div>
      <div class="showRoom">
        <div class="showLeft">
          <div class="lens"><svg id="showStage" viewBox="0 0 1000 625" fill="none" stroke="none" stroke-width="1" stroke-linejoin="round" stroke-linecap="round">
            <defs><clipPath id="photoFrame"><rect width="1000" height="625"/></clipPath></defs>
            <g clip-path="url(#photoFrame)"><g id="backdrop"></g><g id="performers"></g></g></svg>
          </div>
          <div class="showSettings"><div class="sets">${Scenery.names.map((name,i)=>`<button data-set="${i}">${name}</button>`).join('')}</div>
          <div class="showControls"><span class="transport"><button id="prevModel" aria-label="上一位">‹</button>
            <button id="playShow">开始走秀</button><button id="nextModel" aria-label="下一位">›</button></span>
            <button id="takePhoto">拍一张</button></div></div>
        </div>
        <aside class="castPanel">
          <div class="castHeader"><b id="castTitle"></b><button id="selectClass">全班</button><button id="solo">只留我</button></div>
          <input type="search" id="findModel" placeholder="找同学，输入名字或拼音" aria-label="找同学">
          <div class="castList"></div>
          <div class="castPages"><button id="prevCast" aria-label="上一页">←</button><span></span><button id="nextCast" aria-label="下一页">→</button></div>
          <div class="castHeader"><b id="poseTitle"></b><button id="samePose">大家一起</button></div>
          <div class="castPoses">${Object.entries(poses).map(([key,label])=>`<button data-action="${key}">${label}</button>`).join('')}</div>
        </aside>
      </div>
      <dialog class="printPhoto" aria-label="照片预览"><img alt="刚拍的照片"><div>
        <button id="retake">返回重拍</button><span role="status"></span><button id="savePhoto">保存到本地</button></div></dialog>`
    const find=s=>root.querySelector(s)
    const all=s=>root.querySelectorAll(s)
    const stage=find('#showStage'),actors=find('#performers'),dialog=find('.printPhoto')
    const pressed=(s,v)=>all(s).forEach(b=>b.setAttribute('aria-pressed',b.getAttribute(s.slice(1,-1))===String(v)))
    const pose=id=>actions.get(id)||'idle'
    function roster(){
      const match=people.map((_,i)=>i).filter(i=>!query||people[i].name.includes(query)||(people[i].py||'').toLowerCase().replace(/\s/g,'').includes(query))
      const total=Math.max(1,Math.ceil(match.length/pageSize))
      page=(page+total)%total
      find('.castList').innerHTML=match.slice(page*pageSize,page*pageSize+pageSize).map(i=>{
        const p=people[i],n=cast.indexOf(i)
        return `<div class="castMember ${active===i?'current':''}">
          <button data-model="${i}" aria-pressed="${n>=0}" title="${esc(p.name)}">${Characters.thumbnail(p.avatar??p.face,p.clip,p.design)}<span>${esc(p.name)}</span></button>
          ${n<0?'':`<button data-drop="${i}" aria-label="移除${esc(p.name)}" ${cast.length===1?'disabled':''}>×</button>`}</div>`
      }).join('')||'<small>没有找到同学</small>'
      find('.castPages span').textContent=(page+1)+' / '+total
      find('#nextCast').disabled=find('#prevCast').disabled=total===1
      all('[data-model]').forEach(b=>b.onclick=()=>{
        const i=+b.dataset.model
        if(!cast.includes(i))cast.push(i)
        focus(i)
      })
      all('[data-drop]').forEach(b=>b.onclick=()=>{
        const i=+b.dataset.drop
        cast=cast.filter(x=>x!==i)
        focus(active===i?cast[0]:active)
      })
    }
    function labels(){
      const solo=mode==='runway'
      find('#castTitle').textContent=(solo?'出场':'合影')+' · '+cast.length+' 人'
      find('#showLead').textContent=solo?(cast.indexOf(active)+1)+' / '+cast.length+'　'+people[active].name:'选同学加入合影，点人物摆造型'
      find('#poseTitle').textContent=people[active].name+'的动作'
      find('#solo').textContent=active===first?'只留我':'只留这位'
      find('.transport').hidden=!solo
      find('#prevModel').disabled=find('#nextModel').disabled=cast.length===1
      find('#playShow').textContent=playing?'暂停':elapsed?'继续走秀':'开始走秀'
      pressed('[data-show]',mode)
      pressed('[data-action]',pose(active))
      all('[data-model]').forEach(b=>b.parentElement.classList.toggle('current',+b.dataset.model===active))
    }
    const place=(x,y,h)=>`translate(${x} ${y}) scale(${h/156}) translate(-58 -150)`
    function actor(i,x,y,h){
      const body=Characters.draw(people[i],true).replace('<svg ', '<svg width="116" height="156" style="width:116px;height:156px;overflow:visible;stroke:none;fill:none" ')
      return `<g class="model" transform="${place(x,y,h)}" data-person="${i}" data-motion="${pose(i)}">${body}</g>`
    }
    function draw(){
      if(mode==='runway')actors.innerHTML=actor(active,500,562,478)
      else{
        const n=cast.length,rows=n<=4?1:Math.max(2,Math.round(Math.sqrt(n/2.45))),cols=Math.ceil(n/rows)
        const h=Math.min(480,rows===1?1350/cols:Math.min(1330/cols,524/rows))
        const gap=Math.min(916/cols,h*.71)
        actors.innerHTML=cast.map((i,k)=>{
          // Balance rows so the last person never stands in a row alone.
          const row=Math.floor(k*rows/n),start=Math.ceil(row*n/rows)
          const count=Math.ceil((row+1)*n/rows)-start
          const floor=rows===1?558:305+((rows-1)/2-row)*h*1.02+h*.45
          return actor(i,500+(k-start-(count-1)/2)*gap,floor,h)
        }).join('')
        // Hold a flattering frame of each action, including the top of a jump.
        actors.querySelectorAll('.model').forEach(el=>{
          el.onclick=()=>{active=+el.dataset.person;labels()}
          el.getAnimations({subtree:true}).forEach(a=>{
            a.pause()
            a.currentTime={jump:490,wave:230,run:294}[el.dataset.motion]||0
          })
        })
      }
      labels()
    }
    function focus(i){
      pause()
      elapsed=0
      active=i
      draw()
      roster()
    }
    function pause(){
      cancelAnimationFrame(frame)
      playing=false
      actors.getAnimations({subtree:true}).forEach(a=>a.pause())
      labels()
    }
    function tick(now){
      if(!playing||!stage.isConnected||root.hidden)return
      elapsed+=Math.min(80,now-last)
      last=now
      if(elapsed>=stageTime){
        const next=cast.indexOf(active)+1
        elapsed=0
        if(next===cast.length){
          playing=false
          draw()
          find('#playShow').textContent='再走一次'
          return
        }
        active=cast[next]
        draw()
      }
      const el=actors.firstElementChild
      const enter=Math.min(1,elapsed/2200),exit=Math.max(0,(elapsed-4250)/1350)
      const moving=enter<1||exit>0
      if(!reduced){
        const step=enter*(2-enter)
        el.setAttribute('transform',place(500-56*(1-step)+680*exit,424+138*step-95*exit,218+260*step-120*exit))
        const name=moving?'walk':pose(active)
        if(el.dataset.motion!==name)el.dataset.motion=name
      }
      frame=requestAnimationFrame(tick)
    }
    function play(){
      if(!elapsed){
        active=cast[0]
        draw()
      }
      actors.getAnimations({subtree:true}).forEach(a=>a.play())
      playing=true
      labels()
      last=performance.now()
      frame=requestAnimationFrame(tick)
    }
    function setScene(n){
      find('#backdrop').innerHTML=Scenery.draw(n)
      pressed('[data-set]',n)
    }
    all('[data-set]').forEach(b=>b.onclick=()=>setScene(+b.dataset.set))
    all('[data-show]').forEach(b=>b.onclick=()=>{mode=b.dataset.show;focus(active)})
    all('[data-action]').forEach(b=>b.onclick=()=>{
      actions.set(active,b.dataset.action)
      focus(active)
    })
    find('#samePose').onclick=()=>{
      cast.forEach(i=>actions.set(i,pose(active)))
      focus(active)
    }
    find('#selectClass').onclick=()=>{cast=people.map((_,i)=>i);focus(active)}
    find('#solo').onclick=()=>{cast=[active];focus(active)}
    find('#findModel').oninput=e=>{query=e.target.value.toLowerCase().replace(/\s/g,'');page=0;roster()}
    find('#prevCast').onclick=()=>{page--;roster()}
    find('#nextCast').onclick=()=>{page++;roster()}
    const step=n=>focus(cast[(cast.indexOf(active)+cast.length+n)%cast.length])
    find('#prevModel').onclick=()=>step(-1)
    find('#nextModel').onclick=()=>step(1)
    find('#playShow').onclick=()=>playing?pause():play()
    find('#toCloset').onclick=()=>{pause();back(active)}
    const preview=dialog.querySelector('img'),status=dialog.querySelector('span'),saveButton=find('#savePhoto')
    find('#takePhoto').onclick=async()=>{
      if(mode==='runway')pause()
      saveButton.disabled=true
      preview.hidden=true
      status.textContent='正在冲洗照片…'
      dialog.showModal()
      try{
        preview.src=await capture(stage)
        preview.hidden=false
        status.textContent=W+' × '+H+' · PNG'
        saveButton.disabled=false
      }catch{
        status.textContent='拍照失败，请返回重拍'
      }
    }
    find('#retake').onclick=()=>dialog.close()
    saveButton.onclick=async()=>{
      saveButton.disabled=true
      try{status.textContent=await save(preview.src)}
      catch{status.textContent='保存失败，请重试'}
      finally{saveButton.disabled=false}
    }
    setScene(0)
    page=Math.floor(first/pageSize)
    roster()
    draw()
  }
  return {open,capture,save}
})()
