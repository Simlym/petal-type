'use strict'
// A 12 by 6 lawn. Each pot occupies three columns and two rows.
const GardenLayout=(()=>{
  const capacities=[6,8,10,12]
  const capacity=beds=>Array.isArray(beds)&&capacities.includes(beds.length)?beds.length:6
  const overlap=([x,y],[a,b])=>Math.abs(x-a)<3 && Math.abs(y-b)<2
  function defaults(n) {
    const cols=n===6?3:4
    return Array.from({length:n},(_,j)=>[
      n===6?[0,5,9][j%3]:j%4*3,
      Math.floor(j/cols)*(n>8?2:4)
    ])
  }
  function valid(points,n) {
    return Array.isArray(points)&&points.length===n&&points.every((p,i)=>
      Array.isArray(p)&&p.length===2&&p.every(Number.isInteger)&&p[0]>=0&&p[0]<=9&&p[1]>=0&&p[1]<=4&&
      points.slice(0,i).every(q=>!overlap(p,q)))
  }
  function arrange(field,points) {
    field.classList.add('laidOut')
    points.forEach(([x,y],j)=>field.children[j].style.gridArea=(y+1)+' / '+(x+1)+' / span 2 / span 3')
  }
  function edit(root,g,save,cancel) {
    const field=root.querySelector('.beds'), bar=root.querySelector('.gardenTools')
    const hint=root.querySelector('[role=status]')
    let points=g.layout||defaults(g.beds.length)
    const history=[]
    root.classList.add('arranging')
    bar.innerHTML='<button id="undoPlot">撤销</button><button id="resetPlot">整齐排列</button><button id="cancelPlot">取消</button><button id="savePlot">保存布置</button>'
    const undo=bar.querySelector('#undoPlot')
    function render() {
      arrange(field,points)
      undo.disabled=!history.length
      hint.textContent='拖动花盆或用方向键移动，放到另一盆上可以交换位置。'
    }
    function change(next) {
      if(!valid(next,points.length)) {
        hint.textContent='这里放不下，试试旁边的空地吧。'
        return
      }
      history.push(points)
      points=next
      render()
    }
    function move(j,x,y) {
      const next=points.slice()
      next[j]=[Math.max(0,Math.min(9,x)),Math.max(0,Math.min(4,y))]
      const hit=points.findIndex((p,i)=>i!==j && overlap(p,next[j]))
      if(hit>=0) {
        next[hit]=points[j]
        next[j]=points[hit]
      }
      change(next)
    }
    undo.onclick=()=>{points=history.pop();render()}
    bar.querySelector('#resetPlot').onclick=()=>change(defaults(points.length))
    bar.querySelector('#cancelPlot').onclick=cancel
    bar.querySelector('#savePlot').onclick=()=>save(points)
    Array.from(field.children).forEach((item,j)=>{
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
        button.onpointermove=t=>button.style.translate=(t.clientX-e.clientX)+'px '+(t.clientY-e.clientY)+'px'
        button.onlostpointercapture=()=>{
          button.classList.remove('movingPot')
          button.style.translate=''
          button.onpointermove=button.onpointerup=null
        }
        button.onpointerup=t=>{
          if(t.clientX<r.left||t.clientX>r.right||t.clientY<r.top||t.clientY>r.bottom) return
          move(j,points[j][0]+Math.round(12*(t.clientX-e.clientX)/r.width),
            points[j][1]+Math.round(6*(t.clientY-e.clientY)/r.height))
        }
      }
    })
    render()
  }
  return {capacity,defaults,valid,arrange,edit}
})()
