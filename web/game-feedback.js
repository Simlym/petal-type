'use strict'
// Transient evidence for the result screen. Keep unidentified targets out of
// drills (several fruits, stars or lily pads may be legal at the same time).
const GameFeedback=(()=>{
  function record(round,actual,target) {
    GameCoach.record(actual,target)
    if(actual===target || !target) return
    const missed=round.missedKeys ||= new Map()
    missed.set(target,(missed.get(target)||0)+1)
  }
  function show(host,missed,{result,best,earned,improved,gained}) {
    const weak=[...(missed || [])].sort((a,b)=>b[1]-a[1]).slice(0,3)
    const stars=!result.won?0:result.accuracy>=98?3:result.accuracy>=90?2:1
    const panel=document.createElement('div')
    panel.className='gameFeedback'
    const guide=document.createElement('div')
    guide.className='roundGuide'
    guide.setAttribute('aria-hidden','true')
    const {peer,teacher}=Classroom.gameCast()
    guide.innerHTML=Characters.draw(result.won?peer:teacher)
    if(state.animate) Characters.react(guide,!result.won?'think':earned||improved?'cheer':'clap')
    const note=document.createElement('div')
    const rating=document.createElement('strong')
    rating.textContent=stars?'★'.repeat(stars)+'☆'.repeat(3-stars):'再试一次'
    if(stars) rating.setAttribute('aria-label','本局 '+stars+' 星')
    const message=document.createElement('div')
    if(weak.length) {
      message.textContent='目标键失误　'+weak.map(([k,n])=>(k===' '?'空格':k)+' × '+n).join('、')
    } else if(!result.attempts) message.textContent='先试着按下第一个提示键吧！'
    else if(result.accuracy===100) message.textContent='打出的 '+result.correct+' 个键全对啦！'
    else message.textContent='打对了 '+result.correct+' 个键，先看准目标再按。'
    note.append(rating,message)
    if(gained?.length) note.insertAdjacentHTML('beforeend',Honors.result(gained))
    panel.append(guide,note)
    if(weak.length) {
      const button=document.createElement('button')
      button.textContent='练练错键'
      button.onclick=()=>{
        popup('')
        const entries=weak.map(([key])=>({id:'key/'+key,score:2}))
        if(!Daily.practice(entries,()=>dialog.close(),'返回游戏成绩')) dialog.close()
      }
      panel.append(button)
    } else if(best && host.classList.contains('rush-end')) {
      const personal=document.createElement('span')
      personal.textContent='最佳 '+best.speed+' 键/分'
      panel.append(personal)
    }
    host.querySelector('.choices').before(panel)
    consecutive++
    if(consecutive%3===0) signal('完成三轮啦，伸伸手，看看远处吧。')
  }
  return {record,show}
})()
