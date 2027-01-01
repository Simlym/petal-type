'use strict'
// Each milestone has a stable ID, a source of evidence and a playable route.
// Store counts, not the names of children, typed words or lists of mistakes.
const Missions=(()=>{
  const medals=[]
  const categories=['准确率','坚持练习','英语','拼音','建设与任务']
  function series(category,key,label,art,goals,names,rule,action) {
    names.split(' ').forEach((name,i)=>{
      const goal=goals[i]
      medals.push({id:'goal-'+key+goal,key,category,group:label,art,goal,name,rule:rule(goal),action,rank:String(goal)})
    })
  }
  const lengths=[5,10,20,30,50]
  series(0,'steady','稳稳打 · 95%',25,lengths,'认真新芽 稳稳起步 沉着小将 精准射手 稳准达人',n=>'一轮按对 '+n+' 键，准确率至少 95%','练准确率')
  series(0,'perfect','一键不错 · 100%',26,lengths,'全对新星 十全十美 专心小将 百发百中 完美之星',n=>'一轮按对 '+n+' 键，全程无错','练准确率')
  series(1,'days','累计练习天数',27,[1,3,7,14,30,60,100],'迈出第一步 三日新芽 一周之星 坚持小将 满月勋章 常青树 百日伙伴',n=>'累计练习 '+n+' 天，每天完成一轮即可','去闯关')
  series(1,'plans','今日推荐练习',28,[1,3,7],'今日小满 计划能手 习惯之星',n=>'累计 '+n+' 天完成今日推荐的 10 题','今日推荐')
  series(1,'articles','文章练习',28,[1,5,20],'初读花园 书页收藏家 阅读小达人',n=>'完整打完 '+n+' 篇文章，每篇至少 20 个非空字符，可重练','练文章')
  series(2,'en','英语单词',29,[1,5,10,25,50,100],'遇见单词 单词小苗 字母伙伴 英语向导 单词探险家 单词收藏家',n=>'在词语练习拼完 '+n+' 个英语单词，可重练','练英语')
  series(3,'zh','中文拼音',30,[1,5,10,25,50,100],'拼音初识 拼音小苗 声韵伙伴 拼音向导 拼音探险家 拼音小博士',n=>'在词语练习拼完 '+n+' 个拼音词，可重练','练拼音')
  series(4,'homes','成长社区 · 建房',31,[1,3,5],'第一座小屋 邻里新街 小小建筑师',n=>'建房挑战解锁 '+n+' 套好友小屋','去建房')
  series(4,'move','邀请好友入住',32,[1],'新邻居',()=>'为一位同学分配已解锁的小屋','去分配')
  series(4,'visits','小屋合作',33,[1,3],'好客小主人 合作能手',n=>'邀请同学，在 '+n+' 个不同房间完成来客任务','去小屋')
  series(4,'campus','校园今日任务',34,[1,4],'校园帮手 全勤小队长',n=>'一天内完成 '+n+' 项校园今日任务','看今日任务')
  const current=m=>{
    if(owned(m)) return m.goal
    if(m.key==='campus' && state.missions.campusDay!==today()) return 0
    return Math.min(m.goal,state.missions.counts[m.key]||0)
  }
  const owned=m=>Object.hasOwn(state.missions.earned,m.id)
  const active=()=>medals.find(m=>m.id===state.missions.active&&!owned(m))
  const next=()=>active() ||
    medals.find(m=>!owned(m)) || medals[0]
  const today=()=>new Date().toDateString()
  function init() {
    const old=state.missions
    const d=state.missions={counts:{},earned:{},dates:[],plans:[]}
    if(old?.campusDay===today()) d.campusDay=today()
    for(const m of medals) {
      const v=old?.counts?.[m.key],at=old?.earned?.[m.id]
      if(Number.isSafeInteger(v)&&v>0) d.counts[m.key]=v
      if(Number.isSafeInteger(at)&&at>0&&at<=8640000000000000) d.earned[m.id]=at
      if(old?.active===m.id) d.active=m.id
    }
    for(const [key,max] of [['dates',100],['plans',7]]) {
      if(Array.isArray(old?.[key])) d[key]=[...new Set(old[key].filter(v=>typeof v==='string' && v.length<32))].slice(0,max)
    }
  }
  function check() {
    const gained=medals.filter(m=>!owned(m)&&current(m)>=m.goal)
    for(const m of gained) state.missions.earned[m.id]=Date.now()
    if(gained.length) Honors.refresh()
    return gained
  }
  function complete(r,{words=0,subject,plan=false}={}) {
    const {counts,dates,plans}=state.missions
    const day=today()
    if(!plan && !r?.correct && !words) return []
    if(!dates.includes(day)&&dates.length<100) dates.push(day)
    if(plan&&!plans.includes(day)&&plans.length<7) plans.push(day)
    counts.days=dates.length
    counts.plans=plans.length
    if(words && ['zh','en'].includes(subject)) counts[subject]=Math.min(100,(counts[subject]||0)+words)
    if(r?.correct>0 && r.correct<=r.attempts) {
      if(r.correct*100>=r.attempts*95) counts.steady=Math.max(counts.steady||0,r.correct)
      if(r.correct===r.attempts) counts.perfect=Math.max(counts.perfect||0,r.correct)
    }
    return check()
  }
  function article(length) {
    const counts=state.missions.counts
    if(length<20) return []
    counts.articles=Math.min(20,(counts.articles||0)+1)
    return check()
  }
  function round(subject,r,words=0) {
    return [...(r?Speed.award(subject,r):[]),...complete(r,{subject,words})]
  }
  // Reconcile the saved campus state. Moving furniture, reloading a scene
  // or replaying a completed task cannot inflate these high-water marks.
  function campus(data,notify=true) {
    const log=data.life||{}
    const board=Community.ladder(data.people.filter(p=>p.role==='同学'),log)
    const tasks=[2,4,5,17].filter(mode=>data.rewards?.[mode]===today()).length
    const visits=Object.keys(log.visits||{}).filter(k=>/^[0-7]$/.test(k)&&log.visits[k]).length
    const evidence={homes:board.unlocked,move:board.total-board.waiting.length,visits,campus:tasks}
    const {counts}=state.missions
    if(state.missions.campusDay!==today()) {
      state.missions.campusDay=today()
      counts.campus=0
    }
    let changed=false
    for(const [k,n] of Object.entries(evidence)) if(n>(counts[k]||0)) {
      counts[k]=n
      changed=true
    }
    if(!changed) return []
    const gained=check()
    save()
    if(notify && gained.length) announce(gained)
    return gained
  }
  let timer
  function announce(gained) {
    const el=document.querySelector('#missionNotice')
    const medal=gained.at(-1)
    el.innerHTML=Honors.badge(medal)+'新勋章 · '+medal.name
    el.hidden=false
    clearTimeout(timer)
    timer=setTimeout(()=>el.hidden=true,3700)
  }
  function start(m) {
    state.missions.active=m.id
    save()
    document.querySelector('#honors').close()
    if(m.category===0) {
      showPage('learn')
      return Daily.precision(m)
    }
    if(m.key==='plans') {
      showPage('learn')
      return Daily.open()
    }
    if(m.key==='articles') return showPage('articles')
    if(m.key==='days') return showPage('learn')
    if(m.key==='en'||m.key==='zh') {
      if(School.subject()!==m.key) {state.subject=m.key;state.group=''}
      return showPage('vocab')
    }
    if(m.key==='move'||m.key==='homes') return showPage('classroom','district')
    showPage('classroom')
    if(m.key==='campus') document.querySelector('#showTasks')?.click()
    else Classroom.visitHome()
  }
  return {categories,medals,init,complete,article,round,campus,current,next,active,owned,start}
})()
