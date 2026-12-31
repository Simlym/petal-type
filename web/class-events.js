'use strict'
const ClassEvents=(()=>{
  const tasks=[
    ['nap','午睡大作战','💤','拼出名字，叫醒打瞌睡的同学',5,1.3],
    ['wave','谁在举手','🙋','拼出举手同学的名字，请他回答',6,1],
    ['missing','谁不见了','🪑','记住亮起的座位，等同学离开后默写名字',3,1.8],
    ['cat','教室来客','🐈','找到小猫，点它藏身的课桌，再拼出姓名',4,1.6],
    ['plane','纸飞机传递','✈️','拼出收件人的名字，把纸飞机传下去',5,1.15],
    ['duty','纪律委员','🤫','点击正在说话的同学，再拼名字提醒他',4,1.5],
    ['check','校长突击检查','🏅','依次完成点名、叫醒同学和默写',3,1.55],
    ['party','同学生日会','🎂','先为寿星送祝福，再拼名字邀请小伙伴',5,1.25],
    ['riddle','神秘同学','🔍','按座位线索找到同学，点击后拼出姓名',3,1.7]
  ].map(([id,name,icon,goal,size,pace])=>({id,name,icon,goal,size,pace}))
  function pick(log,shuffle) {
    const recent=Array.isArray(log.classRecent)?log.classRecent:[]
    const pool=tasks.filter(t=>!recent.includes(t.id))
    const task=shuffle(pool.length?pool:tasks.slice())[0]
    log.classRecent=[task.id,...recent].slice(0,3)
    return task
  }
  function recordFor(log,id) {
    const row=log.classRecords?.[id]
    if(row && [row.best,row.bestLetters,row.last,row.letters,row.count].every(x=>Number.isFinite(x) && x>0)) return row
  }
  function prepare(log,task,pupils,shuffle,keys) {
    const list=shuffle(pupils.slice()).slice(0,task.size)
    const letters=list.reduce((n,p)=>n+keys(p).length,0)
    const prev=recordFor(log,task.id)
    const roll=Math.random()
    const [min,max]=roll<.3?[1.2,1.4]:roll<.75?[1,1.2]:roll<.95?[.85,1]:[.75,.85]
    const factor=prev?.misses>=2?1.25+Math.random()*.2:min+Math.random()*(max-min)
    const limit=prev?.last>0?Math.max(3,Math.ceil(prev.last*letters/prev.letters*factor)):
      Math.max(10,Math.ceil(letters*task.pace+list.length*2))
    return {task,list,letters,limit,index:0,elapsed:0,errors:0}
  }
  function phase(r) {
    return r.task.id==='check'?['wave','nap','recall'][r.index]:r.task.id
  }
  function clock(r,root) {
    let last=performance.now()
    function tick() {
      const now=performance.now()
      const dt=now-last
      last=now
      if(!document.hidden && !document.querySelector('dialog[open]')) {
        if(r.study>0) {
          r.study=Math.max(0,r.study-dt)
          if(!r.study) {
            r.hidePupil()
            r.hidePupil=null
            r.paused=false
          }
        } else if(!r.paused) r.elapsed+=dt/1000
      }
      const status=root.querySelector('#eventStatus')
      if(!status) return
      const left=Math.ceil(r.limit-r.elapsed)
      const time=r.study?'记忆中':left>0?left+' 秒':'时间到，可继续'
      const label=r.task.name+' · '+(r.index+1)+'/'+r.list.length+' · '+time
      if(status.textContent!==label) status.textContent=label
    }
    const id=setInterval(tick,100)
    document.addEventListener('visibilitychange',tick)
    tick()
    return {pause(value){tick();r.paused=value},stop(){clearInterval(id);document.removeEventListener('visibilitychange',tick)}}
  }
  const seconds=x=>x.toFixed(1)+' 秒'
  function finish(data,save,r) {
    const log=data.life,id=r.task.id,day=new Date().toDateString()
    const old=recordFor(log,id),n=log.classBonus?.day===day?log.classBonus.count:0
    const before={coins:log.coins,nursery:log.nursery,classBonus:log.classBonus,classRecords:log.classRecords,classGrowth:log.classGrowth}
    const time=Math.max(.1,r.elapsed),ok=time<=r.limit
    const best=old?.best*r.letters/old?.bestLetters
    const record=!!best && Math.round((best-time)*10)>0 && Math.round(time*10)<Math.round(best*10)
    const bonus=n<3?(record?7:5):0
    log.classRecords={...log.classRecords,[id]:{
      last:time,letters:r.letters,misses:ok?0:(old?.misses||0)+1,
      best:!best || time<best?time:old.best,bestLetters:!best || time<best?r.letters:old.bestLetters,
      count:(old?.count||0)+1
    }}
    ClassGrowth.add(log,3)
    log.coins+=bonus
    if(!n) Nursery.grant(log,[0])
    if(n<3) log.classBonus={day,count:n+1}
    const saved=save(data)
    if(!saved) Object.assign(log,before)
    if(!saved) return '<h2>完成挑战</h2><p>本次用时 '+seconds(time)+'，记录和奖励未保存，请检查本机存储空间。</p>'
    const normalized=old && (old.letters!==r.letters || old.bestLetters!==r.letters)
    return `<small>${r.task.name} · ${r.letters} 个字母</small>
      <h2>${ok?'挑战成功！':'超时后也完成啦！'}</h2>
      <dl><dt>限定时间</dt><dd>${r.limit} 秒</dd><dt>本次用时</dt><dd>${seconds(time)}</dd>
      <dt>上次用时</dt><dd>${old?seconds(old.last*r.letters/old.letters):'首次挑战'}</dd>
      <dt>个人最佳</dt><dd>${seconds(Math.min(time,best||time))}</dd>
      <dt>准确率</dt><dd>${Math.round(100*r.letters/(r.letters+r.errors))}%</dd></dl>
      ${normalized?'<small>上次与最佳用时已按本轮字母数折算</small>':''}
      ${!old && id==='wave'?'<p>已解锁班级合影挥手动作</p>':''}
      ${record?'<strong class="newBest">🏆 新纪录！快了 '+seconds(best-time)+'</strong>':''}
      <p>${bonus?'校园币 +'+bonus+(!n?' · 雏菊种子 +1':''):'今日额外奖励已领完'} · 成长 +3</p>`
  }
  function album(log) {
    return tasks.map(t=>{
      const score=recordFor(log,t.id)
      return `<button data-game="${t.id}"><span class="eventTitle"><span>${t.icon}</span>${t.name}</span>
        <small>${score?'完成 '+score.count+' 次 · '+score.bestLetters+' 字母<br>最佳 '+seconds(score.best):'尚未收集'}</small></button>`
    }).join('')
  }
  return {tasks,pick,prepare,phase,clock,finish,album,recordFor}
})()
