'use strict'
const ClassEvents=(()=>{
  const tasks=[
    {name:'上课铃响了',goal:'叫到',size:3},
    {name:'紧急发作业',goal:'发作业给',size:5,book:true},
    {name:'谁在举手',goal:'请举手的同学回答，共',size:2},
    {name:'叫醒瞌睡虫',goal:'叫醒',size:2,nap:true},
    {name:'老师抽查',goal:'默写姓名拼音，共',size:3,recall:true},
    {name:'合影倒计时',goal:'邀请未点亮的同学，共',size:3,photo:true}
  ]
  const today=()=>new Date().toDateString()
  const count=log=>log.classBonus?.day===today()?log.classBonus.count:0
  function reward(data,save,pace) {
    const log=data.life,n=count(log)
    const before={coins:log.coins,nursery:log.nursery,classBonus:log.classBonus,classPace:log.classPace}
    log.classPace=Math.min(4,Math.max(.6,pace))
    if(n<3) {
      log.coins+=5
      if(n===0) Nursery.grant(log,[0])
      log.classBonus={day:today(),count:n+1}
    }
    if(!save(data)) {
      Object.assign(log,before)
      return '完成！奖励未保存'
    }
    return n>=3?'完成！今日额外奖励已领完':n?'完成！校园币 +5':'完成！校园币 +5 · 雏菊种子 +1'
  }
  function open(root,data,pupils,shuffle,keys,begin) {
    const task=shuffle(tasks.filter(t=>!t.photo||pupils.some(p=>!p.lit)))[0]
    const list=shuffle(pupils.filter(p=>!task.photo||!p.lit)).slice(0,task.size)
    const letters=list.reduce((sum,p)=>sum+keys(p).length,0)
    const seconds=Math.max(15,Math.ceil(letters*(Number(data.life.classPace)||1.25)*(task.recall?1.5:1)+list.length*2))
    const dialog=document.createElement('dialog')
    dialog.id='classInvite'
    dialog.setAttribute('aria-labelledby','eventTitle')
    dialog.innerHTML=`<small>课堂小事件</small><h2 id="eventTitle">${task.name}</h2>
      <p>${task.goal} ${list.length} 位同学</p>
      <p>${count(data.life)<3?'完成得 5 校园币，今日首次再得一包雏菊种子':'今日额外奖励已领完，可继续练习'}</p>
      <form method="dialog"><button value="timed">${seconds} 秒挑战</button>
      <button value="practice">不限时</button><button value="skip">稍后再说</button></form>
      <small>超时可继续，不扣校园币</small>`
    root.append(dialog)
    dialog.onclose=()=>{
      dialog.remove()
      if(!root.querySelector('#classEvent') || !['timed','practice'].includes(dialog.returnValue)) return
      begin({task,list,letters,limit:dialog.returnValue==='timed'?seconds:0,index:0,elapsed:0})
    }
    dialog.showModal()
  }
  function clock(round,root) {
    let last=performance.now()
    const tick=()=>{
      const now=performance.now()
      if(!document.hidden && !document.querySelector('dialog[open]')) round.elapsed+=(now-last)/1000
      last=now
      const status=root.querySelector('#eventStatus')
      if(!status) return
      const left=Math.ceil(round.limit-round.elapsed)
      const time=!round.limit?'不限时':left>0?left+' 秒':'时间到，可继续'
      status.textContent=round.task.name+' · '+(round.index+1)+'/'+round.list.length+' · '+time
    }
    tick()
    return setInterval(tick,250)
  }
  return {open,clock,reward}
})()
