'use strict'
// Use raw counters for comparisons and aggregation. Round only for display.
window.PracticeStats = (() => {
  const rawSpeed = ({correct,elapsed}) => elapsed>0 ? correct*60000/elapsed : 0
  const speed = counts => Math.round(rawSpeed(counts))
  const accuracy = ({correct,attempts}) => attempts ? Math.floor(correct*100/attempts) : null
  const percent = counts => counts.attempts ? accuracy(counts)+'%' : '—'
  const qualified = ({correct,attempts}) => attempts>0 && correct*10>=attempts*9
  const empty = () => ({correct:0,attempts:0,elapsed:0,first:0,firstCorrect:0,timedCorrect:0})
  function add(total,part) {
    for (const k of Object.keys(empty())) total[k]+=part[k]
    return total
  }
  const dateKey=date=>[date.getFullYear(),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-')
  const details=()=>({seen:0,keys:{},pairs:{},sounds:{}})
  const isKey=k=>typeof k==='string' && /^[A-Z0-9;,./ ]$/.test(k)
  function track(d,e) {
    if (!isKey(e.actual)) return
    d.seen++
    if (!isKey(e.target)) return
    const k=d.keys[e.target] ||= {attempts:0,correct:0,first:0,firstCorrect:0}
    k.attempts++
    if (e.correct) k.correct++
    if (!e.first) return
    k.first++
    if (e.correct) { k.firstCorrect++; return }
    const pair=e.target+e.actual
    d.pairs[pair]=(d.pairs[pair]||0)+1
    if (['in','an','en'].includes(e.soundPair)) d.sounds[e.soundPair]=(d.sounds[e.soundPair]||0)+1
  }
  // Earlier versions kept daily totals but only a rolling sample of targets.
  function previous(bucket,day,limit) {
    const d=details()
    const events=bucket.recent.filter(e=>isKey(e?.actual) && dateKey(new Date(e.at))===day)
    if (limit) for (const e of events.slice(-limit)) track(d,e)
    return d
  }
  // Capture the available legacy sample before newer attempts push it off the log.
  function prepare(bucket) {
    for (const [day,row] of Object.entries(bucket.stats?.days||{})) {
      const d=row.detail
      const map=x=>x && typeof x==='object' && !Array.isArray(x)
      const n=x=>Number.isSafeInteger(x) && x>=0 && x<=row.attempts
      if (!d || !n(d.seen) || !map(d.keys) || !map(d.pairs) || !map(d.sounds) ||
        !Object.entries(d.keys).every(([k,v])=>isKey(k) && v && n(v.attempts) && n(v.correct) &&
          n(v.first) && n(v.firstCorrect) && v.firstCorrect<=v.first && v.correct<=v.attempts) ||
        !Object.entries(d.pairs).every(([k,v])=>k.length===2 && isKey(k[0]) && isKey(k[1]) && n(v)) ||
        !Object.entries(d.sounds).every(([k,v])=>['in','an','en'].includes(k) && n(v)))
        row.detail=previous(bucket,day,row.attempts)
    }
  }
  function count(bucket,event,ms) {
    const stats=bucket.stats ||= {total:empty(),days:{}}
    const day=dateKey(new Date(event.at))
    if (!stats.days[day]) {
      stats.days[day]=empty()
      const dates=Object.keys(stats.days).sort()
      if (dates.length>31) delete stats.days[dates.find(d=>d!==day)]
    }
    const delta=event.timeOnly ? {...empty(),elapsed:ms} :
      {attempts:1,correct:+event.correct,elapsed:ms??0,
      first:+event.first,firstCorrect:+(event.first && event.correct),timedCorrect:+(event.correct && ms!==null)}
    const row=stats.days[day]
    row.detail ||= previous(bucket,day,row.attempts)
    track(row.detail,event)
    add(stats.total,delta)
    add(stats.days[day],delta)
  }
  function summary(buckets) {
    const counts=empty()
    for (const bucket of buckets) if (bucket.stats) add(counts,bucket.stats.total)
    return {...counts,speed:speed({correct:counts.timedCorrect,elapsed:counts.elapsed})}
  }
  function report(buckets,length) {
    const total=empty(), detail=details()
    const today=new Date()
    const days=Array.from({length},(_,i)=>{
      const date=new Date(today.getFullYear(),today.getMonth(),today.getDate()-length+1+i)
      const day=dateKey(date), counts=empty()
      for (const bucket of buckets) {
        const row=bucket.stats?.days[day]
        if (!row) continue
        add(counts,row)
        const d=row.detail || previous(bucket,day,row.attempts)
        detail.seen+=d.seen
        for (const [key,k] of Object.entries(d.keys)) {
          const dest=detail.keys[key] ||= {attempts:0,correct:0,first:0,firstCorrect:0}
          for (const field of Object.keys(dest)) dest[field]+=k[field]
        }
        for (const field of ['pairs','sounds']) for (const [key,n] of Object.entries(d[field]))
          detail[field][key]=(detail[field][key]||0)+n
      }
      add(total,counts)
      return {day,...counts}
    })
    return {days,total,detail}
  }
  function valid(stats) {
    const validCounts=r=>Object.keys(empty()).every(k=>Number.isFinite(r?.[k]) && r[k]>=0)
    return stats===undefined || (validCounts(stats?.total) && stats.days && typeof stats.days==='object' &&
      !Array.isArray(stats.days) && Object.values(stats.days).every(validCounts))
  }
  function combine(rows) { return rows.reduce(add,empty()) }
  return {combine,prepare,report,speed,rawSpeed,accuracy,percent,qualified,count,summary,valid}
})()

window.GameRecords = (() => {
  const labels={letters:'字母',en:'英语',zh:'拼音'}
  const practiceLabel=subject=>'自选 · '+(subject==='letters'?'按键':labels[subject])
  const {levels} = ArcadeCatalog
  const timed=art=>ArcadeCatalog.get(art)?.timed
  const type=(art,d)=>timed(art)?School.mode():ArcadeCatalog.get(art)?.subject?.(d) || 'letters'
  const key=(art,d,subject,practice)=>art+d+'.'+subject+(practice?'.bank':'')
  const get=(art,d,subject=type(art,d),practice=false)=>state.gameRecords[key(art,d,subject,practice)]
  const best=(art,d,subject,practice)=>get(art,d,subject,practice)?.best
  function medals() {
    const owned=new Set(Object.keys(state.records))
    for (const [id,row] of Object.entries(state.gameRecords)) if (row.best) owned.add(id.split('.')[0])
    return owned
  }
  // v4 records stay intact. A historical timed value has no reliable input type.
  function load(raw) {
    const result={}
    for (const [id,row] of Object.entries(raw||{})) {
      const [slot,subject,variant,extra]=id.split('.')
      const game=ArcadeCatalog.savedGame(slot)
      if (!game || extra!==undefined || !Object.hasOwn(labels,subject) || !Number.isSafeInteger(row?.rounds) || row.rounds<1) continue
      if (variant!==undefined) {
        if (variant!=='bank' || !game.bank) continue
      } else if (!game.timed && subject!==type(game.art,+slot.at(-1))) continue
      const clean={rounds:row.rounds}
      for (const field of ['best','fastest','accurate','last']) {
        const r=row[field]
        if (!r || ![r.correct,r.attempts,r.score,r.at].every(n=>Number.isSafeInteger(n)&&n>=0) ||
            r.correct>r.attempts || !Number.isFinite(r.elapsed) || r.elapsed<0) continue
        clean[field]={...r,speed:PracticeStats.speed(r),accuracy:PracticeStats.accuracy(r)}
      }
      result[id]=clean
    }
    return result
  }
  const compareAccuracy=(a,b)=>a.correct*b.attempts-b.correct*a.attempts
  const compareSpeed=(a,b)=>PracticeStats.rawSpeed(a)-PracticeStats.rawSpeed(b) || compareAccuracy(a,b)
  function beats(art,result,prev) {
    if (!prev) return true
    if (timed(art)) return compareSpeed(result,prev)>0
    return (result.score-prev.score || compareAccuracy(result,prev) || compareSpeed(result,prev))>0
  }
  function finish({art,d,subject,bank,score=0,correct,attempts,elapsed},won) {
    const earned=won && !medals().has(art+d)
    const id=key(art,d,subject,!!bank)
    const row=state.gameRecords[id] ||= {rounds:0}
    const result={correct,attempts,elapsed,score,won,at:Date.now()}
    result.speed=PracticeStats.speed(result)
    result.accuracy=PracticeStats.accuracy(result)
    row.rounds++
    row.last=result
    let improved=false
    if (won) {
      improved=beats(art,result,row.best)
      if (improved) row.best=result
      if (PracticeStats.qualified(result) && (!row.fastest || compareSpeed(result,row.fastest)>0))
        row.fastest=result
      if (!row.accurate || (compareAccuracy(result,row.accurate) || compareSpeed(result,row.accurate))>0)
        row.accurate=result
    }
    const gained=won?Missions.round(subject,result):[]
    save()
    return {earned,improved,result,best:row.best,gained}
  }

  function show() {
    let d=state.difficulty, field='best'
    popup('<h2>游戏纪录</h2><div class="recordFilters"><div class="switch"></div>'+
      '<select aria-label="查看纪录"><option value="best">最佳成绩</option><option value="fastest">最快键速</option>'+
      '<option value="accurate">最高准确率</option><option value="last">最近一局</option></select></div>'+
      '<div class="recordTable" tabindex="0" aria-label="各游戏纪录"><table></table></div><p class="recordNote"></p>')
    const tabs=$('.recordFilters .switch')
    levels.forEach((level,i)=>{
      const btn=document.createElement('button')
      btn.textContent=level
      btn.onclick=()=>{d=i; draw()}
      tabs.append(btn)
    })
    $('.recordFilters select').onchange=e=>{field=e.target.value;draw()}
    function draw() {
      for (const [i,b] of [...tabs.children].entries()) b.setAttribute('aria-pressed',String(d===i))
      const box=$('.recordTable')
      const table=box.querySelector('table')
      table.replaceChildren()
      function line(values,legacy=false) {
        const row=table.insertRow()
        if (legacy) row.className='legacyRecord'
        for (const value of values) {
          const cell=document.createElement(row.rowIndex===0?'th':'td')
          cell.textContent=value
          row.append(cell)
        }
      }
      line(['游戏','输入','分数','正确键/分','准确率'])
      for (const {art,name} of ArcadeCatalog.list()) {
        const types=timed(art)?Object.keys(labels):[type(art,d)]
        for (const subject of types) {
          const r=get(art,d,subject)?.[field]
          line([name,labels[subject],!timed(art)&&r?r.score:'—',r?.speed??'—',r?PracticeStats.percent(r):'—'])
        }
        for (const subject of Object.keys(labels)) {
          const practice=get(art,d,subject,true)
          if(!practice) continue
          const r=practice[field]
          line([name,practiceLabel(subject),r?.score??'—',r?.speed??'—',r?PracticeStats.percent(r):'—'])
        }
        const old=state.records[art+d]
        if (old && field==='best') line([name,'历史',timed(art)?'—':old,timed(art)?old:'—','—'],true)
      }
      box.scrollTop=0
      $('.recordNote').textContent={
        best:'普通游戏比得分，限时挑战比正确键速。历史纪录单独保留。每个游戏的每档难度只计一枚奖章。',
        fastest:'只比较通关且准确率达到 90% 的对局。每行数据来自同一局。',
        accurate:'只比较通关对局。准确率相同时，保留正确键速较快的一局。',
        last:'包括未达标的限时挑战。主动退出不计入完整对局。'
      }[field]
    }
    draw()
  }
  return {labels,practiceLabel,load,best,type,medals,finish,show}
})()
