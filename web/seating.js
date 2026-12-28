'use strict'
// Coordinates are stored as seen facing the blackboard, independent of the camera.
const SeatPlan=(()=>{
  const maxRows=10, maxCols=12
  function automatic(count) {
    const n=Math.max(1,Math.min(45,count))
    const cols=Math.min(9,Math.ceil(Math.sqrt(n*1.8)))
    return {group:Math.min(3,cols),grid:Array.from({length:Math.ceil(n/cols)},()=>Array(cols).fill(true))}
  }
  function valid(plan) {
    const {grid,group}=plan||{}
    return Array.isArray(grid) && grid.length>0 && grid.length<=maxRows &&
      Number.isInteger(group) && group>=1 && group<=maxCols &&
      grid.every(row=>Array.isArray(row) && row.length===grid[0].length && row.length>=group &&
        row.length<=maxCols && row.every(v=>typeof v==='boolean')) && grid.some(row=>row.includes(true))
  }
  function positions({grid,group},includeFloor=false) {
    const rows=grid.length, cols=grid[0].length
    const spaces=Math.floor((cols-1)/group)
    const span=cols+spaces*.65
    const width=Math.min(1,10.3/span)
    const height=4/Math.max(4,rows-1)
    const seats=[]
    grid.forEach((line,row)=>line.forEach((enabled,col)=>{
      if(!enabled && !includeFloor) return
      const offset=(col+.65*Math.floor(col/group)-(span-1)/2)*width
      seats.push({cell:row*cols+col,row,col,offset,width,height,depth:2+(row-(rows-1)/2)*height})
    }))
    return seats
  }
  // Each page keeps its own desk locations, independent of the roster and camera.
  function ordered(plan,start) {
    const slots=positions(plan)
    const cells=plan.locations?.[start]
    if(!Array.isArray(cells)) return slots
    const remaining=new Map(slots.map(slot=>[slot.cell,slot]))
    const result=[]
    for(const cell of cells) {
      if(!remaining.has(cell)) continue
      result.push(remaining.get(cell))
      remaining.delete(cell)
    }
    return result.concat([...remaining.values()])
  }
  function move(plan,start,index,cell,singlePage) {
    const next=structuredClone(plan)
    const cells=ordered(plan,start).map(slot=>slot.cell)
    const old=cells[index],target=cells.indexOf(cell)
    if(target<0) {
      if(!singlePage) return
      const cols=plan.grid[0].length
      next.grid[Math.floor(old/cols)][old%cols]=false
      next.grid[Math.floor(cell/cols)][cell%cols]=true
    } else cells[target]=old
    cells[index]=cell
    next.locations={...plan.locations,[start]:cells}
    return next
  }
  function edit(root,saved,desks,save) {
    const count=desks.length
    const dialog=document.createElement('dialog')
    dialog.id='seatEditor'
    dialog.setAttribute('aria-labelledby','seatHeading')
    dialog.innerHTML=`<h2 id="seatHeading">编辑座位布局</h2>
      <div class="planControls">
        <label>预设<select id="preset"><option value="">选择布局</option><option value="2">双人同桌</option><option value="3">三人一组</option><option value="1">考试单桌</option></select></label>
        <label>排数<select id="planRows"></select></label>
        <label>列数<select id="planCols"></select></label>
        <label>每组列数<select id="planGroup"></select></label>
      </div>
      <p>从讲台开始排座。左侧可调每排座位数，虚线处不摆课桌。改变行列或增减位置会重新排座。</p>
      <div class="planBoard">讲 台</div><label id="previewPages">预览第<select id="previewPage"></select>页</label>
      <div id="planGrid"></div>
      <output id="planStatus" aria-live="polite"></output>
      <footer><button id="resetPlan">恢复自动排座</button><button id="cancelPlan">取消</button>
        <button id="savePlan">保存布局</button></footer>`
    root.append(dialog)
    const find=id=>dialog.querySelector('#'+id)
    const rows=find('planRows'),cols=find('planCols'),group=find('planGroup')
    const grid=find('planGrid')
    let auto=!saved, plan=structuredClone(saved||automatic(count))
    function options(max,n,min=1) {
      return Array.from({length:max-min+1},(_,i)=>`<option value="${i+min}" ${i+min===n?'selected':''}>${i+min}</option>`).join('')
    }
    function status() {
      const total=positions(plan).length
      const pages=total?Math.ceil(count/total):0
      const page=find('previewPage'),current=Math.min(pages,+page.value||1)
      find('previewPages').hidden=pages<=1
      page.innerHTML=options(pages,current)
      const start=Math.max(0,current-1)*total
      const names=new Map(ordered(plan,start).map((slot,i)=>[slot.cell,desks[start+i]?.name]))
      grid.querySelectorAll('[data-cell]').forEach(cell=>{
        const on=cell.getAttribute('aria-pressed')==='true'
        const name=on?names.get(+cell.dataset.index)||'':''
        cell.classList.toggle('floor',on && !name)
        cell.textContent=name
        const [r,c]=cell.dataset.cell.split(',').map(Number)
        cell.title=(r+1)+' 排 '+(c+1)+' 列 '+(name||'地板')
        cell.setAttribute('aria-label',cell.title)
      })
      find('savePlan').disabled=!total
      find('planStatus').textContent=!total?'请至少保留一个座位':
        (auto?'自动排座 · ':'')+count+' 人 · 每页 '+Math.min(total,count)+' 座 · '+(count>total?'共 '+pages+' 页':'不摆桌 '+(total-count)+' 处')
    }
    function render() {
      const n=plan.grid[0].length
      rows.innerHTML=options(maxRows,plan.grid.length)
      cols.innerHTML=options(maxCols,n)
      group.innerHTML=options(n,plan.group)
      grid.innerHTML=plan.grid.map((line,r)=>`<div class="planRow">
        <label>第 ${r+1} 排<select data-count="${r}">${options(n,line.filter(Boolean).length,0)}</select> 座</label>
        ${line.map((on,c)=>`<button data-index="${r*n+c}" data-cell="${r},${c}" aria-label="第 ${r+1} 排第 ${c+1} 列" aria-pressed="${on}"
          class="${c && c%plan.group===0?'aisle':''}"></button>`).join('')}
      </div>`).join('')
      status()
    }
    find('previewPage').onchange=status
    find('preset').onchange=e=>{
      const group=+e.target.value
      if(!group) return
      const cols=group===3?9:group===2?8:7
      const rows=Math.max(1,Math.ceil(Math.min(count,45)/cols))
      plan={group,grid:Array.from({length:rows},()=>Array(cols).fill(true))}
      auto=false
      e.target.value=''
      find('previewPage').value='1'
      render()
    }
    rows.onchange=cols.onchange=group.onchange=()=>{
      auto=false
      if(+rows.value!==plan.grid.length || +cols.value!==plan.grid[0].length) delete plan.locations
      plan.group=Math.min(+group.value,+cols.value)
      plan.grid=Array.from({length:+rows.value},(_,r)=>Array.from({length:+cols.value},(_,c)=>plan.grid[r]?.[c]??true))
      render()
    }
    grid.onchange=e=>{
      const r=+e.target.dataset.count
      const n=+e.target.value, line=plan.grid[r], left=Math.floor((line.length-n)/2)
      auto=false
      delete plan.locations
      plan.grid[r]=line.map((_,c)=>c>=left && c<left+n)
      render()
      grid.querySelectorAll('select')[r].focus()
    }
    grid.onclick=e=>{
      const button=e.target.closest('[data-cell]')
      if(!button) return
      auto=false
      const [r,c]=button.dataset.cell.split(',').map(Number)
      const line=plan.grid[r]
      delete plan.locations
      line[c]=!line[c]
      button.setAttribute('aria-pressed',line[c])
      grid.querySelectorAll('select')[r].value=line.filter(Boolean).length
      status()
    }
    find('resetPlan').onclick=()=>{auto=true;plan=automatic(count);render()}
    find('cancelPlan').onclick=()=>dialog.close()
    find('savePlan').onclick=()=>{
      if(!valid(plan)) return
      if(!save(auto?undefined:plan)) find('planStatus').textContent='未能保存，请检查本机存储空间'
      else dialog.close()
    }
    dialog.onclose=()=>dialog.remove()
    render()
    dialog.showModal()
  }
  function enableDrag(container,swap) {
    let active=null, suppressClick=false
    container.onpointerdown=e=>{
      const seat=e.target.closest('[data-swap]')
      if(!seat || !e.isPrimary || e.button!==0 || active) return
      suppressClick=false
      active={seat,id:e.pointerId,x:e.clientX,y:e.clientY}
      seat.setPointerCapture(e.pointerId)
    }
    container.onpointermove=e=>{
      if(!active || active.id!==e.pointerId) return
      const {seat,x,y}=active
      const dx=e.clientX-x,dy=e.clientY-y
      if(!suppressClick && Math.hypot(dx,dy)<6) return
      suppressClick=true
      seat.classList.add('dragSeat')
      seat.style.transform=`translate(${dx}px,${dy}px)`
      const target=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-swap],[data-floor]')
      if(target!==active.target) {
        active.target?.classList.remove('dropSeat')
        active.target=target
        target?.classList.add('dropSeat')
      }
    }
    function end(e) {
      if(!active || active.id!==e.pointerId) return
      if(e.type==='pointerup') container.onpointermove(e)
      const {seat,target}=active
      active=null
      seat.classList.remove('dragSeat')
      seat.style.transform=''
      target?.classList.remove('dropSeat')
      if(target && e.type==='pointerup') swap(+seat.dataset.swap,target)
    }
    container.onpointercancel=container.onlostpointercapture=container.onpointerup=end
    container.addEventListener('click',e=>{
      if(suppressClick && e.detail) e.stopPropagation()
    },true)
  }
  return {automatic,valid,positions,ordered,move,edit,enableDrag}
})()
