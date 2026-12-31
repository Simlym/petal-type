'use strict'
// Each game owns its score and streak. The coach follows actual keystrokes,
// including those within a single word, without writing to either archive.
const GameCoach=(()=>{
  let live
  function mount() {
    leave()
    const face=document.createElement('span')
    face.className='coachFace'
    face.setAttribute('aria-hidden','true')
    $('#speech').before(face)
    const {peer,teacher}=Classroom.gameCast()
    const pet=Classroom.storyCompanion()
    live={face,pet,peer,teacher,arts:{pet:pet.art},hits:0,errors:0}
    pose('peer','ready')
  }
  function pose(role,mood) {
    const {face,arts}=live
    if(face.dataset.role===role && face.dataset.mood===mood) return
    if(!arts[role]) arts[role]=Characters.draw(live[role])
    face.innerHTML=arts[role]
    face.dataset.role=role
    face.dataset.mood=mood
    if(state.animate && role!=='pet' && mood!=='ready') Characters.react(face,mood)
  }
  function record(actual,target) {
    if(live) live.answer={correct:actual===target,target}
  }
  // Respond only after the play handler has supplied its own instructions.
  function respond() {
    if(!live?.answer) return
    const {correct,target}=live.answer
    live.answer=null
    if(!correct) {
      live.hits=0
      live.errors++
      pose('teacher','think')
      if(live.errors>=2 && target) {
        const i=fingerFor(target)
        if(i>=0) signal('试试用'+(i===8?'':i<4?'左手':'右手')+fingers[i]+'按 '+(target===' '?'空格':target))
      }
      return
    }
    const n=++live.hits
    if(live.errors) {
      live.errors=0
      pose('teacher','thanks')
      signal('找对了！继续照这个节奏来。')
    } else if(n%10===0) {
      pose('peer','cheer')
      signal('连对 '+n+' 键！我们一起欢呼！')
    } else if(n%5===0) {
      pose('pet','dance')
      signal(live.pet.name+'为你加油！连对 '+n+' 键')
    } else if(n===3) {
      pose('peer','clap')
      signal('连对三键，给你鼓鼓掌！')
    }
  }
  function timeout() {
    if(!live) return
    live.hits=0
    live.errors=0
    pose('pet','listen')
  }
  function pause(value) {
    if(live) live.face.classList.toggle('resting',value)
  }
  function leave() {
    live?.face.remove()
    live=null
  }
  return {mount,record,respond,timeout,pause,leave}
})()
