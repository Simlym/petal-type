'use strict'
// Copy to web/ and load after arcade.js, before app.js. Pick a permanent
// ID and change the cabinet, scene, goals and input rules before publishing.
;(()=>{
  function draw(r) {
    const item=r.queue[r.progress]
    r.title.textContent=item.text
    GameBank.showKeys(r.keysBox,item,r.offset)
  }
  function next(r) {
    r.offset=0
    if(r.pace) GameBank.adjustNext(r.bank,r.queue,r.progress,r.pace.level)
    draw(r)
  }
  const play={
    init(r) {
      const pool=r.bank || GameBank.keyboard(['home','middle','letters'][r.d])
      r.queue=GameBank.draw(pool,r.goal)
      const space=document.querySelector('.play-space')
      space.closest('.play-world').classList.add('bankRound')
      space.innerHTML='<div class="postcard"><div><strong></strong></div><div id="spelling"></div></div>'
      r.title=space.querySelector('strong')
      r.keysBox=space.querySelector('#spelling')
      document.querySelector('#mission').textContent='按顺序打出卡片上的键'
      next(r)
    },
    hintKey:r=>r.queue[r.progress].keys[r.offset],
    key(char,r,record) {
      const item=r.queue[r.progress]
      const target=item.keys[r.offset]
      // Single keys have no word identity. Keep one attempt across retries.
      record(char,target,r.subject==='letters'?undefined:item,r.offset)
      if(char!==target) {
        r.streak=0
        signal('再找找 '+target+' 键吧！')
        return
      }
      r.score+=10
      audio.hit(r.streak++)
      if(++r.offset<item.keys.length) return draw(r)
      if(++r.progress<r.goal) next(r)
      // The framework handles completion, records, feedback and replay.
    }
  }
  ArcadeCatalog.register({
    art:'practice-card',name:'键盘卡片',play,bank:true,
    cabinet:'art/arcade/road.webp',background:'art/road.webp',
    line:'跟着下划线打字吧！',unit:'张卡片',goals:[4,6,8],wordGoals:[3,4,5],
    modes:['定位键 · 4 张卡片','中排 · 6 张卡片','全部字母 · 8 张卡片']
  })
})()
