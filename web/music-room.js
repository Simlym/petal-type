'use strict'

function musicRoom() {
  const current = songs[state.song]
  $('#playPiano span').textContent = state.runs['song'+state.song]?.pos ? '继续演奏' : '开始演奏'
  $('#playPiano').title = current.title
  $('#playPiano').onclick = () => showPage('song',state.song)
  $('#musicStand').onclick = () => showPage('song')
  $('#recordingDesk').onclick = () => showPage('studio')
  $('#backCampus').onclick = () => showPage('classroom')
  $('#instrumentRack').onclick = () => {
    popup('<h2>选一个音色，点一点试听</h2><div class="choices roomTones">' +
      Object.entries(instruments).map(([id,name]) =>
        '<button data-tone="'+id+'" aria-pressed="'+(state.instrument===id)+'">'+name+'</button>'
      ).join('') + '</div><div class="choices"><button class="primary" id="tonePlay">开始演奏</button></div>')
    const buttons = dialog.querySelectorAll('[data-tone]')
    for (const button of buttons) button.onclick = () => {
      state.instrument = button.dataset.tone
      audio.instrument(state.instrument)
      audio.note(current.pitches[0])
      for (const b of buttons) b.setAttribute('aria-pressed',b===button)
      save()
    }
    $('#tonePlay').onclick = $('#playPiano').onclick
  }
  $('#musicAwards').onclick = () => {
    const earned = songs.filter((song,i)=>state.awards['song'+i])
    popup('<h2>演奏成就 · '+earned.length+' / '+songs.length+'</h2><p>'+
      (earned.length ? '你已经弹完了这些曲子' : '完整弹完一首曲子，就能点亮它的奖章！')+
      '</p><div class="roomMedals">'+songs.map((song,i)=>
        '<button data-piece="'+i+'">'+(state.awards['song'+i]?'🏅':'○')+' '+song.title+'</button>'
      ).join('')+'</div>')
    for (const b of dialog.querySelectorAll('[data-piece]')) b.onclick = () => showPage('song',+b.dataset.piece)
  }
  $('#musicBook').onclick = () => {
    popup('<h2>音乐小知识</h2><div class="roomFacts">'+
      '<p><b>钢琴</b>　按下琴键，里面的小锤会敲击琴弦。琴弦振动，就发出了声音。</p>'+
      '<p><b>长笛</b>　吹过吹孔时，笛管里的空气会振动。按住不同的音孔，就能改变音高。</p>'+
      '<p><b>音色</b>　同一个音，用钢琴和长笛来演奏，听起来有什么不同？</p></div>'+
      '<div class="choices"><button id="tryTones">换个音色听听</button></div>')
    $('#tryTones').onclick = $('#instrumentRack').onclick
  }
}
