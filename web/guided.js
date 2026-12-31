'use strict'
// A scheduled lesson has one question queue shared by the two camera views.
function guidedLesson({root,data,me,staff,schedule,shuffle,saveClass,esc,pals,keys,switchTo,role}){
  const log=data.life
  const names=['','语文','数学','英语']
  const stages=['老师示范','课堂点名','听写','随堂测验','随堂测验']
  const match=(run,s)=>run && run.key===s.key && run.n===s.game && run.owner===me?.schoolId &&
    Array.isArray(run.rows) && run.rows.length===5 && run.rows.every(r=>Array.isArray(r) &&
      [r[0],r[1]].every(v=>typeof v==='string' && v.length>0 && v.length<=150) &&
      (!r[3] || ['keys','book','text'].every(k=>typeof r[3][k]==='string'))) &&
    Array.isArray(run.results) && run.results.length<=5 && run.results.every(v=>['独立','订正','示范','带练'].includes(v))
  function label(s){
    if(!s.game || s.place!==0 || !me || role()===2) return ''
    const count=match(log.guided,s)?log.guided.results.length:0
    return count===5?'本课小结':(role()?'带练':'跟课')+' '+(count+1)+'/5'
  }
  function start(restart=false){
    const s=schedule.current()
    if(!label(s)) return
    const n=s.game
    let run=log.guided
    function save(next,extra={}){
      if(!saveClass({...data,life:{...log,...extra,guided:next}})) return false
      run=next
      Object.assign(log,extra,{guided:next})
      const b=root.querySelector('#followClass')
      if(b && s.key===schedule.current().key) b.textContent=label(s)
      return true
    }
    if(restart || !match(run,s)){
      const rows=SchoolQuiz.questions(n,0,shuffle)
      // Keep the same volunteer even when the player switches cameras.
      const peers=[...root.querySelectorAll('.classLobby .pupil')].map(el=>data.people[el.dataset.index]).filter(p=>p!==me && p.role==='同学')
      const called=peers.length && Math.random()<.5?shuffle(peers)[0]:me
      if(!save({key:s.key,n,owner:me.schoolId,called:called.schoolId,rows,results:[]})) return
    }
    const room=root.querySelector('.classLobby')
    const index=()=>run.results.length
    const current=()=>schedule.current().key===s.key && schedule.current().game===n
    function change(){
      if(!current()) return
      const next=1-role()
      switchTo(next)
      if(role()===next) start()
    }
    function record(value,extra){
      return save({...run,results:[...run.results,value],help:false},extra)
    }
    if(role() && index()<5){
      const guided={
        next:()=>index()<5 && current()?run.rows[index()]:null,
        title:()=>names[n]+' · 带练 '+(index()+1)+'/5',
        record:report=>record('带练',{lastLesson:report}),
        change, current, summary:()=>student(true)
      }
      teachClass({room,data,pals,subject:n,initial:[guided.next()],esc,shuffle,keys,saveClass,schedule,guided})
      return
    }
    student(index()===5)
    function student(ended){
      const box=document.createElement('dialog')
      box.className='study'
      box.setAttribute('aria-label','随堂课程')
      room.append(box)
      box.innerHTML='<header><b></b><button class="swap">F2　换身份</button><button class="leave">Esc　退出</button></header><section class="studyBoard"></section><div class="studyLine" role="status"></div><footer></footer>'
      const find=q=>box.querySelector(q)
      const board=find('section'),line=find('.studyLine'),bar=find('footer')
      const teacher=s.teacher || staff[1]?.name || '代课老师'
      const synth=window.speechSynthesis
      let speech,again,advance,showText
      function stop(){
        if(speech){speech.onerror=null;synth.cancel();speech=null}
      }
      function close(){
        stop()
        room.querySelectorAll('.studyCalled').forEach(el=>el.classList.remove('studyCalled'))
        box.remove()
      }
      function swap(){
        if(!current()){line.textContent='本节课已结束，请先完成手中的题。';return}
        close()
        change()
      }
      find('.leave').onclick=close
      find('.swap').onclick=swap
      box.oncancel=e=>{e.preventDefault();close()}
      box.onkeydown=e=>{
        e.stopPropagation()
        if(e.isComposing || e.keyCode===229 || e.ctrlKey || e.altKey || e.metaKey) return
        const fn={F2:swap,Escape:close,F3:again,F4:showText,Enter:advance}[e.key]
        if(!fn || e.key==='Enter' && e.target.tagName==='BUTTON') return
        e.preventDefault()
        if(!e.repeat) fn()
      }
      function button(label,fn){
        const b=document.createElement('button')
        b.textContent=label
        b.onclick=fn
        bar.append(b)
        return b
      }
      function summary(){
        stop()
        again=showText=null
        find('.swap').hidden=true
        room.querySelectorAll('.studyCalled').forEach(el=>el.classList.remove('studyCalled'))
        box.classList.add('studyEnd')
        find('header b').textContent=names[n]+' · 本课小结'
        const counts=['独立','订正','带练'].map(k=>run.results.filter(v=>v===k).length)
        const rows=run.results.map((v,i)=>'<li><span>'+esc(run.rows[i][0])+'</span><b>'+esc(run.rows[i][1])+'</b><em>'+v+'</em></li>')
        board.innerHTML='<h2>完成 '+index()+' / 5 题</h2><p>独立答对 '+counts[0]+'　订正 '+counts[1]+'　老师带练 '+counts[2]+'</p><ol>'+rows.join('')+'</ol>'
        line.textContent=''
        bar.replaceChildren()
        advance=close
        button('回车　回教室',close).focus()
        if(current() && index()===5) button('再上一轮',()=>{close();start(true)})
      }
      function question(){
        if(!current() || index()===5) return summary()
        const i=index(),[q,a,,item]=run.rows[i]
        const dictation=i===2
        const cue=item?.text || q
        let helped=!!run.help
        again=showText=null
        const peer=i===1 && data.people.find(p=>p.schoolId===run.called && p!==me && p.role==='同学')
        const speaker=peer || me
        room.querySelectorAll('.studyCalled').forEach(el=>el.classList.remove('studyCalled'))
        room.querySelector('.pupil[data-index="'+data.people.indexOf(speaker)+'"]')?.classList.add('studyCalled')
        find('header b').textContent=names[n]+'　'+(i+1)+' / 5　'+stages[i]
        const instruction=['','输入拼音，ü 用 v','输入数字','输入英文单词'][n]
        board.innerHTML='<small></small><b></b><span></span>'
        board.firstChild.textContent=teacher+' · '+stages[i]
        board.querySelector('b').textContent=cue
        board.lastChild.textContent=i===0 && n===1 && item?.pinyin?item.pinyin+'　'+a:i===0?a:instruction
        const demo=n===1?'看拼音，连起来打，声调不用输入。':n===2?
          (q.includes('+')?'把两个数相加，输入结果。':'用前面的数减去后面的数，输入结果。'):'先读一遍单词，再照着拼写。'
        line.textContent=i===0?demo:peer?
          peer.name+' 正在思考，'+me.name+'，请你帮忙！':i===1?me.name+'，请你来回答！':dictation?'听老师读题，写出答案。':'独立完成这道题，加油！'
        bar.innerHTML='<input maxlength="120" aria-label="课堂答案" autocomplete="off" spellcheck="false">'
        const input=find('input')
        input.placeholder=instruction
        if(i===0 || helped) input.dataset.hinted='true'
        SchoolQuiz.track(input,item)
        input.focus()
        function submit(){
          if(!input.value.trim()){input.focus();return}
          if(input.value.trim().toLowerCase()!==a.toLowerCase()){
            stop()
            audio.cue('retry')
            helped=true
            input.dataset.hinted='true'
            if(!run.help) save({...run,help:true})
            line.textContent='再试试，照着黑板订正。'
            board.querySelector('b').textContent=cue
            board.lastChild.textContent=a
            input.focus()
            input.select()
            return
          }
          if(!record(i===0?'示范':helped?'订正':'独立')){
            line.textContent='保存失败，请检查存储空间后重新提交。'
            return
          }
          stop()
          again=showText=null
          board.querySelector('b').textContent=cue
          board.lastChild.textContent=a
          if(index()===5) audio.win()
          else audio.cue('step')
          line.textContent=helped?'订正完成！':peer?peer.name+'：谢谢你，我学会了！':'答对啦！'
          bar.replaceChildren()
          advance=question
          button(!current() || index()===5?'回车　看小结':'回车　下一题',advance).focus()
        }
        advance=submit
        button('回车　提交',submit)
        if(!dictation) return
        const lang=n===3?'en':'zh'
        const voice=!state.mute && state.effects && state.effectsVolume && window.SpeechSynthesisUtterance &&
          synth?.getVoices().find(v=>v.localService && v.lang.toLowerCase().startsWith(lang))
        function textMode(){
          stop()
          board.querySelector('b').textContent=cue
          line.textContent=voice?'看题作答。':'静音或未找到本地语音，改为看题作答。'
          input.focus()
        }
        if(!voice) return textMode()
        showText=textMode
        again=()=>{
          stop()
          board.querySelector('b').textContent='♪　听一听'
          line.textContent='听老师读题，写出答案。'
          const words=n===3?a:cue.replace('−','减').replace('+','加').replace(/ = .*/,'')
          speech=new SpeechSynthesisUtterance(words)
          speech.voice=voice
          speech.lang=voice.lang
          speech.rate=.82
          speech.volume=state.effectsVolume/100
          speech.onerror=()=>{if(box.isConnected) textMode()}
          try {synth.speak(speech)} catch {textMode()}
          input.focus()
        }
        button('F3　重听',again)
        button('F4　看题',showText)
        again()
      }
      box.showModal()
      if(ended) summary()
      else question()
    }
  }
  return {label,start}
}
