'use strict'
const GardenLayout=(()=>{
  // Percentage coordinates on a lawn. Further lawns are created on demand.
  const clamp=(x,y,page)=>[Math.max(5,Math.min(95,Math.round(x))),Math.max(10,Math.min(90,Math.round(y))),page]
  const overlap=([x,y,p],[a,b,q])=>p===q&&Math.abs(x-a)<9&&Math.abs(y-b)<17
  const valid=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isSafeInteger)&&p[0]>=5&&p[0]<=95&&p[1]>=10&&p[1]<=90&&p[2]>=0
  function site(field,e,page) {
    const r=field.getBoundingClientRect()
    return clamp(100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height,page)
  }
  function register(used,p) {
    if(!used.has(p[2])) used.set(p[2],[])
    used.get(p[2]).push(p)
  }
  function vacant(points,page) {
    const used=new Map()
    for(const p of points) register(used,p)
    return findSpace(used,page)
  }
  function findSpace(used,page,near) {
    for(;;page++) {
      const row=used.get(page)||[]
      if(near&&!row.some(p=>overlap(p,near))) return near
      const choices=Array.from({length:50},(_,i)=>[5+i%10*10,10+Math.floor(i/10)*20,page])
      const [x,y]=near||[50,50]
      const distance=([a,b])=>4*(x-a)**2+(y-b)**2
      const free=choices.sort((a,b)=>distance(a)-distance(b)).find(p=>!row.some(q=>overlap(p,q)))
      if(free) return free
      near=null
    }
  }
  function restore(beds,layout) {
    const used=new Map()
    for(const [j,b] of beds.entries()) {
      if(!b) continue
      const old=layout?.[j]
      const legacy=Array.isArray(old)&&old.length===2&&old.every(Number.isFinite)
      const preferred=valid(b.site)&&b.site[2]<Number.MAX_SAFE_INTEGER?b.site:legacy?clamp((old[0]+1.5)*100/12,(old[1]+1)*100/6,0):null
      const page=preferred?.[2]??0
      b.site=findSpace(used,page,preferred)
      register(used,b.site)
    }
  }
  function arrange(field,points) {
    points.forEach(([x,y],j)=>{
      const item=field.children[j]
      item.style.left=x+'%'
      item.style.top=y+'%'
      item.classList.toggle('nearEdge',y<25)
    })
  }
  function edit(root,initial,save,cancel) {
    const field=root.querySelector('.beds'), bar=root.querySelector('.gardenTools')
    const hint=root.querySelector('[role=status]')
    let points=initial
    const history=[]
    root.classList.add('arranging')
    field.onclick=null
    bar.innerHTML='<button id="undoPlot">撤销</button><button id="resetPlot">整齐排列</button><button id="cancelPlot">取消</button><button id="savePlot">保存布置</button>'
    const undo=bar.querySelector('#undoPlot')
    function render() {
      arrange(field,points)
      undo.disabled=!history.length
      hint.textContent='拖动花株或用方向键移动，放到另一株上可以交换位置。'
    }
    function change(next) {
      if(next.some((p,i)=>next.slice(0,i).some(q=>overlap(p,q)))) {
        hint.textContent='这里放不下，试试旁边的空地吧。'
        return
      }
      history.push(points)
      points=next
      render()
    }
    function move(j,x,y) {
      const next=points.slice()
      next[j]=clamp(x,y,points[j][2])
      const hit=points.findIndex((p,i)=>i!==j && overlap(p,next[j]))
      if(hit>=0) {
        next[hit]=points[j]
        next[j]=points[hit]
      }
      change(next)
    }
    undo.onclick=()=>{points=history.pop();render()}
    bar.querySelector('#resetPlot').onclick=()=>{
      const cols=Math.min(11,Math.ceil(Math.sqrt(points.length*2)),points.length)
      const rows=Math.ceil(points.length/cols)
      if(rows>5) {hint.textContent='花株较多，请手动调整位置。';return}
      change(points.map((p,i)=>clamp(50+(i%cols-(cols-1)/2)*Math.min(16,100/cols),50+(Math.floor(i/cols)-(rows-1)/2)*20,p[2])))
    }
    bar.querySelector('#cancelPlot').onclick=cancel
    bar.querySelector('#savePlot').onclick=()=>save(points)
    Array.from(field.children).slice(0,points.length).forEach((item,j)=>{
      // Replace action handlers so editing never waters or harvests.
      const button=(item.querySelector('[data-tend]')||item).cloneNode(true)
      item.replaceWith(button)
      button.disabled=false
      button.querySelector('small').textContent='拖动 · '+(j+1)+' 号'
      button.onkeydown=e=>{
        if(e.key==='Escape') return cancel()
        const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key]
        if(!step) return
        e.preventDefault()
        e.stopPropagation()
        move(j,points[j][0]+step[0],points[j][1]+step[1])
      }
      button.onpointerdown=e=>{
        if(!e.isPrimary || e.button!==0) return
        const r=field.getBoundingClientRect()
        button.setPointerCapture(e.pointerId)
        button.classList.add('movingPot')
        button.onpointermove=t=>button.style.transform='translate('+(t.clientX-e.clientX)+'px,'+(t.clientY-e.clientY)+'px)'
        button.onlostpointercapture=()=>{
          button.classList.remove('movingPot')
          button.style.transform=''
          button.onpointermove=button.onpointerup=null
        }
        button.onpointerup=t=>{
          if(t.clientX<r.left||t.clientX>r.right||t.clientY<r.top||t.clientY>r.bottom) return
          move(j,points[j][0]+100*(t.clientX-e.clientX)/r.width,
            points[j][1]+100*(t.clientY-e.clientY)/r.height)
        }
      }
    })
    render()
  }
  return {arrange,edit,site,vacant,restore,clamp,overlap}
})()
