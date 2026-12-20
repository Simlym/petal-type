'use strict'
window.ParentReport=(()=>{
  let range,tab,metric,selected,category,filter
  const metrics=['练习时间','正确键速','按键准确率','首次正确率']
  const states=['待复习','待巩固','已掌握']
  const kinds={key:'键位',en:'英语',zh:'拼音词语',sound:'音节',question:'作业'}
  const pretty=k=>k===' '?'空格':k
  const date=s=>s.slice(5).replace('-','/')
  const dueDate=t=>t?new Date(t).toLocaleDateString('zh-CN'):'—'
  const status=r=>r.due && r.due<=Date.now()?0:r.score>1||r.streak<3?1:2
  const keyRow=k=>({id:'key/'+k,score:2})
  function node(parent,tag,text,cls) {
    const el=document.createElement(tag)
    if (text!==undefined) el.textContent=text
    if (cls) el.className=cls
    parent.append(el)
    return el
  }
  function button(parent,text,action,pressed,cls) {
    const b=node(parent,'button',text,cls)
    b.onclick=action
    if (pressed!==undefined) b.setAttribute('aria-pressed',String(pressed))
    return b
  }
  function drill(parent,items) {
    if (!items.length) return
    const b=button(parent,'练一组',()=>{
      if (!Daily.practice(items,draw)) { b.textContent='题库暂无此题';b.disabled=true }
    },undefined,'practiceGroup')
    return b
  }
  function open() {
    range=7;tab=metric=0;selected=null;category=null;filter=''
    draw()
  }
  function draw() {
    const report=Learning.report(range)
    const entries=Learning.entries()
    popup('<section id="parentsPanel"><div class="parentHeading"><h2>家长中心</h2><span></span><div></div></div><div class="parentTabs"></div><div id="parentContent"></div></section>')
    dialog.scrollTop=0
    $('.parentHeading span').textContent=Profiles.name()
    if (tab!==2) for (const n of [7,30]) button($('.parentHeading div'),'近 '+n+' 天',()=>{
      range=n
      selected=null
      draw()
    },range===n && tab!==2)
    const tabs=$('.parentTabs')
    ;['学习趋势','弱键与混淆','掌握情况'].forEach((title,i)=>button(tabs,title,()=>{tab=i;draw()},tab===i))
    button(tabs,'游戏纪录 ›',()=>{
      GameRecords.show()
      button($('article'),'返回家长中心',draw,undefined,'pick')
    })
    const box=$('#parentContent')
    if (tab===0) trends(box,report,entries)
    if (tab===1) keyboard(box,report)
    if (tab===2) mastery(box,entries)
  }
  function value(r,i) {
    if (i===0) return r.elapsed?r.elapsed/1000:null
    if (i===1) return r.elapsed?PracticeStats.speed({elapsed:r.elapsed,correct:r.timedCorrect}):null
    return PracticeStats.accuracy(i===2?r:{attempts:r.first,correct:r.firstCorrect})
  }
  function format(r,i) {
    const v=value(r,i)
    if (v===null) return '—'
    if (i===0) {
      const seconds=Math.max(1,Math.round(v))
      return (seconds>=60?Math.floor(seconds/60)+' 分 ':'')+seconds%60+' 秒'
    }
    return v+(i===1?' 键/分':'%')
  }
  function weakKeys(detail) {
    return Object.entries(detail.keys).filter(([,k])=>k.first>k.firstCorrect)
      .sort(([,a],[,b])=>(b.first-b.firstCorrect)-(a.first-a.firstCorrect) || a.first-b.first)
      .map(([k])=>k)
  }
  function trends(box,{days,total,detail},entries) {
    const active=days.filter(d=>d.attempts || d.elapsed)
    const title=node(box,'div',undefined,'parentLine')
    node(title,'strong',date(days[0].day)+' — '+date(days.at(-1).day))
    node(title,'span','练习 '+active.length+' 天 · 按对 '+total.correct+' / '+total.attempts+' 键')
    const cards=node(box,'div',undefined,'parentMetrics')
    metrics.forEach((name,i)=>{
      const b=button(cards,name,()=>{metric=i;draw()},metric===i)
      node(b,'b',format(total,i))
    })
    const chart=node(box,'div',undefined,'parentChart')
    const info=node(box,'div',undefined,'parentDay')
    const max=metric>=2?100:Math.max(1,...days.map(d=>value(d,metric)||0))
    function select(i) {
      for (const col of chart.children) col.setAttribute('aria-pressed',String(+col.dataset.index===i))
      const d=days[i]
      info.textContent=date(d.day)+'　'+metrics[metric]+' '+format(d,metric)+'　'+
        (d.attempts?'按对 '+d.correct+' / '+d.attempts+' 键':'没有按键记录')
    }
    days.forEach((d,i)=>{
      const v=value(d,metric)
      const col=button(chart,'',()=>select(i))
      col.dataset.index=i
      col.title=d.day+' '+metrics[metric]+' '+format(d,metric)
      col.setAttribute('aria-label',col.title)
      col.onfocus=col.onmouseenter=()=>select(i)
      const bar=node(col,'i')
      if (v!==null) bar.style.height=Math.max(3,100*v/max)+'%'
      else bar.className='noData'
      if (range===7 || i%7===0 && i<27 || i===29) node(col,'small',range===7?date(d.day):d.day.slice(-2))
    })
    select(active.length?days.indexOf(active.at(-1)):days.length-1)
    const line=node(box,'div',undefined,'parentAction')
    const keys=weakKeys(detail).slice(0,5)
    const review=entries.filter(r=>r.score)
    const items=keys.length?keys.map(keyRow):review.length?review:[...new Set(lessons[state.learn].keys)].map(keyRow)
    node(line,'strong',keys.length?'建议练习 '+keys.map(pretty).join('、'):review.length?'建议复习档案中的薄弱内容':'巩固第 '+(state.learn+1)+' 关 · '+lessons[state.learn].title)
    drill(line,items)
    const comparable=active.filter(d=>value(d,metric)!==null)
    const half=Math.floor(comparable.length/2)
    let note=active.length?'点选指标查看每天的变化，短横线表示缺少数据。':'这段时间还没有打字记录。完成练习后再来查看趋势。'
    if (half) {
      const first=PracticeStats.combine(comparable.slice(0,half))
      const last=PracticeStats.combine(comparable.slice(-half))
      note='对比有记录的练习日，最早 '+half+' 天的'+metrics[metric]+'为 '+format(first,metric)+'，最近 '+half+' 天为 '+format(last,metric)+'。'
    }
    node(box,'p',note,'parentNote')
  }
  function keyboard(box,{detail,total}) {
    const {keys,pairs,sounds}=detail
    const ranked=weakKeys(detail)
    if (!selected) selected=ranked[0]||Object.keys(keys)[0]||'F'
    node(box,'p','首次正确率　灰色 少于 5 次　绿色 ≥ 95%　黄色 ≥ 80%　红色 < 80%','parentNote')
    const board=node(box,'div',undefined,'heatBoard')
    for (const row of ['1234567890','QWERTYUIOP','ASDFGHJKL;','ZXCVBNM,./',' ']) {
      const strip=node(board,'div')
      for (const k of row) {
        const count=keys[k]?.first||0, hits=keys[k]?.firstCorrect||0
        const fraction=count?hits/count:0
        const b=button(strip,pretty(k),()=>{selected=k;draw()},selected===k,
          count<5?'few':fraction>=.95?'steady':fraction>=.8?'warm':'hot')
        b.title=pretty(k)+' · 首次按对 '+hits+' / '+count
        b.dataset.key=k
      }
    }
    const line=node(box,'div',undefined,'parentAction')
    const r=keys[selected]
    node(line,'strong',pretty(selected)+' 键 · '+(r?'首次按对 '+r.firstCorrect+' / '+r.first+' 次　按键准确率 '+PracticeStats.percent(r):'暂无记录'))
    drill(line,[keyRow(selected)])
    const wrap=node(box,'div',undefined,'pairList')
    node(wrap,'b','常见混淆')
    const top=Object.entries(pairs).filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1]).slice(0,4)
    const finals=Object.entries(sounds).filter(([,n])=>n>=2).sort((a,b)=>b[1]-a[1])
    if (!top.length && !finals.length) node(wrap,'p','没有重复出现的混淆。','parentNote')
    for (const [pair,n] of top) {
      const row=node(wrap,'div',undefined,'parentLine')
      node(row,'span',pretty(pair[0])+' → '+pretty(pair[1])+'　首次按错 '+n+' 次')
      drill(row,[...pair].map(keyRow))
    }
    for (const [sound,n] of finals) {
      const row=node(wrap,'div',undefined,'parentLine')
      node(row,'span',sound+' / '+sound+'g　音节交界处疑似混淆 '+n+' 次')
      drill(row,[sound,sound+'g'].map(s=>({id:'sound/'+s.toUpperCase(),final:s.toUpperCase(),score:2})))
    }
    node(box,'p','明细覆盖 '+detail.seen+' / '+total.attempts+' 次按键。旧版仅保留部分明细，目标不明确的输入不归入具体键。拼音提示仅反映输入表现。','parentNote')
  }
  function mastery(box,entries) {
    const rows=entries.filter(r=>!filter || r.id.startsWith(filter+'/'))
    const line=node(box,'div',undefined,'parentLine')
    node(line,'strong','当前掌握情况 · 全部历史')
    const select=node(line,'select')
    select.setAttribute('aria-label','内容类型')
    for (const [k,v] of Object.entries({'':'全部内容',...kinds})) select.add(new Option(v,k))
    select.value=filter
    select.onchange=()=>{filter=select.value;category=null;draw()}
    const lists=states.map((_,i)=>rows.filter(r=>status(r)===i))
    if (category===null) category=Math.max(0,lists.findIndex(a=>a.length))
    const cards=node(box,'div',undefined,'parentMetrics')
    states.forEach((name,i)=>{
      const b=button(cards,name,()=>{category=i;draw()},category===i)
      node(b,'b',lists[i].length+' 项')
    })
    const items=lists[category]
    const action=node(box,'div',undefined,'parentAction')
    node(action,'strong',items.length?states[category]+' · 选取前 '+Math.min(5,items.length)+' 项练习':'暂无这类记录')
    drill(action,items)
    const list=node(box,'div',undefined,'masterList')
    for (const r of items) {
      const [kind,name,...rest]=r.id.split('/')
      const label=kind==='question'?r.label||rest.slice(1).join('/'):kind==='key'?pretty(r.id.slice(4)):
        kind==='en'?r.id.slice(3):name||rest[0]
      const row=node(list,'div',undefined,'parentLine')
      node(row,'b',kinds[kind]+' · '+label)
      node(row,'span','独立答对 '+r.independent+' 次　复习 '+dueDate(r.due))
      drill(row,[r])
    }
    node(box,'p','到期内容优先列为待复习。没有弱项权重且通过至少三个复习阶段的内容列为已掌握，其余列为待巩固。','parentNote')
  }
  return {open}
})()
