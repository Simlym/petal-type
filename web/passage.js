'use strict'
// A passage has its own cursor. Switching to five-word rounds leaves it intact.
window.Passage=(()=>{
  function open(unit,pool,back) {
    const zh=unit.subject==='zh'
    const parts=pool.map((w,i)=>w.keys+(!zh && i<pool.length-1?' ':''))
    const length=parts.reduce((sum,p)=>sum+p.length,0)
    const fingerprint=Learning.fingerprint(pool)
    const saved=state.passages??={}
    let run=saved[unit.id]
    const fresh=()=>({fingerprint,index:0,pos:0,correct:0,errors:0,ms:0,attempt:{},missed:[]})
    if (run?.fingerprint!==fingerprint || !Number.isInteger(run.index) || run.index<0 ||
        run.index>parts.length || !Number.isInteger(run.pos) || run.pos<0 ||
        run.pos>=(parts[run.index]?.length??1) || !Array.isArray(run.missed) || !run.attempt)
      run=saved[unit.id]=fresh()
    const box=$('#v-content')
    box.innerHTML=`<section id="passage">
      <div class="line"><h1></h1><b id="passCount"></b><button id="passBack">分组练习</button></div>
      <progress id="passProgress"></progress>
      <div id="passText"></div><p id="passReading"></p>
      <div id="passKeys"></div><div id="passAction" class="choices"></div>
    </section>`
    $('#passage h1').textContent=unit.name
    $('#passProgress').max=length
    $('#passBack').onclick=back
    function paint(gained) {
      $('#passCount').textContent=run.correct+' / '+length+' 键'
      $('#passProgress').value=run.correct
      const word=pool[run.index]
      if (!word) return finish(gained)
      if (run.pos===0) {
        const strip=$('#passText')
        strip.replaceChildren()
        for (let i=Math.max(0,run.index-3);i<Math.min(pool.length,run.index+6);i++) {
          const el=document.createElement(i===run.index?'mark':'span')
          el.textContent=zh?pool[i].text:pool[i].word
          if (i<run.index) el.className='read'
          strip.append(el)
        }
        const active=strip.querySelector('mark')
        strip.scrollLeft=active.offsetLeft+active.offsetWidth/2-strip.clientWidth/2
        $('#passReading').textContent=zh?word.pinyin:word.text
      }
      const keys=parts[run.index]
      const start=Math.floor(run.pos/12)*12
      $('#passKeys').replaceChildren()
      for (let i=start;i<Math.min(start+12,keys.length);i++) {
        const tile=document.createElement('span')
        tile.textContent=keys[i]===' '?'␣':keys[i]
        tile.className=i===run.pos?'target':i<run.pos?'read':''
        $('#passKeys').append(tile)
      }
      const key=keys[run.pos]
      const finger=fingerFor(key)
      $('#passAction').textContent=key===' '?'按空格，接着打下一个词':
        '用'+(finger<4?'左手':'右手')+fingers[finger]+'按 '+key
    }
    function finish(gained) {
      const weak=[...new Set(run.missed)]
      $('#passText').textContent='整篇完成！'
      $('#passReading').textContent='准确率 '+Math.floor(length*100/(length+run.errors))+'% · 按错 '+run.errors+' 次'+
        (run.ms>=1000?' · 每分钟 '+Math.round(length*60000/run.ms)+' 键':'')
      $('#passKeys').textContent=weak.length?'再练一练 '+weak.map(k=>k===' '?'空格':k).slice(0,8).join('、'):'每一下都按对了！'
      $('#passAction').innerHTML=Honors.result(gained)+'<button id="passAgain">再练一遍</button>'+
        (weak.length?'<button class="primary" id="passDrill">练错键</button>':'')
      $('#passAgain').onclick=()=>{
        run=saved[unit.id]=fresh()
        save()
        begin()
      }
      if (weak.length) $('#passDrill').onclick=()=>{
        popup('')
        Daily.practice(weak.slice(0,5).map(k=>({id:'key/'+k,score:2})),()=>dialog.close())
        $('#dailyStop').textContent='返回跟打'
      }
      signal('整篇练完啦，放松一下手指吧！')
    }
    function begin() {
      Learning.cue()
      signal(zh?'跟着拼音连续输入，不用打声调和空格。':'按原顺序输入，词间按一次空格，标点不用打。')
      paint()
    }
    begin()
    return char=>{
      const item=pool[run.index]
      if (!item) return
      const target=parts[run.index][run.pos]
      run.ms+=Learning.press({module:'vocab',course:'passage/'+unit.id,target,actual:char,
        item:target===' '?undefined:item,pos:run.pos,attempt:run.attempt})||0
      state.attempts++
      if (char!==target) {
        run.errors++
        if (!run.missed.includes(target)) run.missed.push(target)
        signal('再找一找，按下粉色的键。')
      } else {
        state.correct++
        run.correct++
        audio.hit(run.pos)
        if (++run.pos===parts[run.index].length) {
          run.index++
          if (run.index<parts.length) audio.cue('step')
          run.pos=0
          run.attempt={}
        }
        if (run.index===parts.length) audio.win()
        else signal('慢慢来，保持自己的节奏。')
      }
      const gained=run.index===parts.length?Missions.round('passage',{correct:run.correct,attempts:run.correct+run.errors,elapsed:run.ms}):[]
      save()
      paint(gained)
    }
  }
  return {open}
})()
