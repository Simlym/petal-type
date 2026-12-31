'use strict'
// Only completed rounds supply evidence. Never combine a speed and an
// accuracy from different rounds, or reconstruct streaks from record slots.
const Speed=(()=>{
  const subjects={letters:'字母',en:'英语',zh:'拼音',passage:'文章'}
  const thresholds=[5,10,15,20,25,30,40,50,60,70,80,90,100,120,140,160,180,200,220,250]
  const names='慢慢小蜗牛 快乐小乌龟 勤奋小蚂蚁 灵巧小松鼠 蹦跳小白兔 活力小猫咪 飞奔小猎犬 疾风小骏马 草原小猎豹 闪电小雄鹰 极速小海豚 飞翔小隼 极速赛车手 高铁驾驶员 喷气飞行员 火箭小队长 流星追逐者 星际旅行家 光速挑战者 光速传说'.split(' ')
  const levels=thresholds.map((goal,i)=>({id:'lv'+i,name:names[i],art:i,goal,rule:goal+' 正确键/分'}))
  const events=[
    ['初次加速','首次刷新个人认证纪录',12],
    ['稳定输出','连续三轮达到首轮的速度等级',13],
    ['超越昨天','比同类上一次认证快 10 键/分',14],
    ['突飞猛进','七天内同类认证提升 20 键/分',15],
    ['又快又准','60 键/分，全部正确',9,60,100],
    ['完美闪电','100 键/分，全部正确',18,100,100],
    ['极速大师','150 键/分，准确率至少 98%',17,150,98],
    ['耐力选手','标准测速连续 3 分钟，每分钟至少 60 键',7],
    ['持久飞驰','标准测速连续 5 分钟，每分钟至少 100 键',16],
    ['十指如飞','200 键/分，准确率至少 95%',19,200,95]
  ].map(([name,rule,art,goal,accuracy],i)=>({id:'event'+i,name,rule,art,goal,accuracy}))
  const trials=Object.entries(subjects).flatMap(([subject,label])=>[30,60,100].map((goal,i)=>({
    id:subject+goal,subject,goal,name:label+['新星','先锋','达人'][i],art:[5,9,12][i],
    rule:'标准测速 · '+label+' '+goal+' 键/分'
  })))
  const medals=[...levels,...events,...trials]
  const count=n=>Number.isSafeInteger(n)&&n>=0
  const level=n=>thresholds.filter(t=>n>=t).length
  const best=()=>Math.max(0,...Object.values(state.speed.best))
  function init() {
    const old=state.speed
    const data=state.speed={earned:{},best:{},trial:{},last:{},recent:[],series:[]}
    for(const m of medals) {
      const at=old?.earned?.[m.id]
      if(count(at) && at<=8640000000000000) data.earned[m.id]=at
    }
    for(const key of ['best','trial','last']) for(const s in subjects) {
      const v=old?.[key]?.[s]
      if(count(v)) data[key][s]=v
    }
    if(Array.isArray(old?.series)) data.series=old.series.filter(count).slice(-2)
    if(Array.isArray(old?.recent)) data.recent=old.recent.filter(r=>r && Object.hasOwn(subjects,r.subject) && count(r.at) && count(r.speed)).slice(-128)
    if(!old) {
      const history=[]
      for(const [id,row] of Object.entries(state.gameRecords)) {
        for(const r of [row.best,row.fastest,row.accurate,row.last]) if(r?.won) history.push({...r,subject:id.split('.')[1]})
      }
      for(const r of history.sort((a,b)=>a.at-b.at)) award(r.subject,r,null,true)
      if(Object.keys(data.earned).length) save()
    }
    Honors.refresh()
  }
  function award(subject,r,minutes,historical=false) {
    const d=state.speed, gained=[]
    const {correct,attempts,elapsed}=r
    if(!Object.hasOwn(subjects,subject) || !count(correct) || !count(attempts) ||
      correct>attempts || !attempts || !Number.isFinite(elapsed) || elapsed<30000 || correct*100<attempts*95) {
      if(!historical) d.series=[]
      return gained
    }
    const speed=Math.floor(PracticeStats.rawSpeed(r))
    const at=historical?Math.min(r.at,Date.now()):Date.now()
    function add(m) {
      if(Object.hasOwn(d.earned,m.id)) return
      d.earned[m.id]=at
      gained.push(m)
    }
    const previous=best()
    d.best[subject]=Math.max(d.best[subject]||0,speed)
    for(const m of levels) if(speed>=m.goal) add(m)
    for(const m of events) if(m.goal && speed>=m.goal && correct*100>=attempts*m.accuracy) add(m)
    if(historical) return gained
    if(previous && speed>previous) add(events[0])
    d.series.push(level(speed))
    if(d.series.length===3) {
      const base=d.series.shift()
      if(base && d.series.every(n=>n>=base)) add(events[1])
    }
    if(speed>=d.last[subject]+10) add(events[2])
    d.last[subject]=speed
    d.recent=d.recent.filter(r=>r.at<=at && at-r.at<=7*86400000)
    if(d.recent.some(r=>r.subject===subject && speed>=r.speed+20)) add(events[3])
    // A newer, slower result is a better baseline and expires later.
    d.recent=d.recent.filter(r=>r.subject!==subject || r.speed<speed)
    d.recent.push({subject,at,speed})
    if(Object.hasOwn(d.earned,'event3')) d.recent=[]
    if(minutes) {
      d.trial[subject]=Math.max(d.trial[subject]||0,speed)
      for(const m of trials) if(subject===m.subject && speed>=m.goal) add(m)
      if(minutes.some((_,i)=>i>=2 && minutes.slice(i-2,i+1).every(n=>n>=60))) add(events[7])
      if(minutes.length===5 && minutes.every(n=>n>=100)) add(events[8])
    }
    Honors.refresh()
    return gained
  }
  function track(run,elapsed,correct) {
    // Old word rounds have no timings for the already typed prefix.
    if(!run.speedRound && (run.index || run.pos)) return
    const r=run.speedRound??={correct:0,attempts:0,elapsed:0}
    r.elapsed+=elapsed||0
    r.correct+=Number(correct)
    r.attempts++
  }
  return {init,award,track,level,best,levels,subjects,events,trials}
})()
