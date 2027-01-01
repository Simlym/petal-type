'use strict'
const Articles=(()=>{
  const books=[
    ['rain','雨后的小路','雨停了，我穿上小雨鞋，沿着石子路去看花。叶尖上的水珠轻轻一跳，落在了我的鞋面上。'],
    ['boat','纸船的旅行','午后，我和妹妹在小溪边放纸船。她的船上坐着一只小小的瓢虫，我的船里装了三粒草籽。水流带着两只船绕过青石，穿过桥洞。我们沿着岸边跑，一直跑到柳树下，才发现瓢虫早已飞回了妹妹的帽檐。'],
    ['night','夜晚的观察簿','上个星期，我决定给院子里的牵牛花画一幅画。可是每天放学回家，花朵都已经收起了小喇叭。它们究竟在什么时候开放呢？周末，我把闹钟拨到了清晨五点。窗外的天空刚刚泛白，几朵紫色的小花已经探出了头。我拿起铅笔，在观察簿上画下第一朵花，又在旁边写下时间。接下来的一个小时里，每隔十分钟，我就添上一幅小画。把书页快速翻动，纸上的花也慢慢开了。'],
    ['kite','A Red Kite','My red kite is up in the sky. I run across the grass. My dog runs with me.'],
    ['seeds','A Pocket of Seeds','On the first day of spring, Ben found a paper bag in his coat. It held six tiny seeds. He planted them in a row by the kitchen door. Every morning he counted the green tips. On Friday, he counted seven!'],
    ['map','The Sound Map','Our teacher asked us to draw a map of the park without looking at it. We sat under a tree and closed our eyes. I heard a bicycle bell to my left, so I drew a little circle there. Behind me, a ball bounced three times. A duck called from the pond. When we opened our eyes and compared our maps, we found a trail of tiny circles that led all the way to the gate.'],
    ['baker','A Trip to the Baker',"Then old Mrs. Rabbit took a basket and her umbrella, and went through the wood to the baker's. She bought a loaf of brown bread and five currant buns.",'Peter Rabbit · Beatrix Potter'],
    ['shoes','Two Lost Shoes',"Peter was most dreadfully frightened; he rushed all over the garden, for he had forgotten the way back to the gate. He lost one of his shoes among the cabbages, and the other shoe amongst the potatoes.",'Peter Rabbit · Beatrix Potter'],
    ['mouse','A Locked Door',"He found a door in a wall; but it was locked, and there was no room for a fat little rabbit to squeeze underneath. An old mouse was running in and out over the stone doorstep, carrying peas and beans to her family in the wood. Peter asked her the way to the gate, but she had such a large pea in her mouth that she could not answer.",'Peter Rabbit · Beatrix Potter'],
    ['daisy','The White Rabbit',"So she was considering in her own mind (as well as she could, for the hot day made her feel very sleepy and stupid), whether the pleasure of making a daisy-chain would be worth the trouble of getting up and picking the daisies, when suddenly a White Rabbit with pink eyes ran close by her.",'Alice in Wonderland · Lewis Carroll'],
    ['tunnel','Down the Rabbit Hole',"In another moment down went Alice after it, never once considering how in the world she was to get out again. The rabbit-hole went straight on like a tunnel for some way, and then dipped suddenly down, so suddenly that Alice had not a moment to think about stopping herself before she found herself falling down a very deep well. Either the well was very deep, or she fell very slowly, for she had plenty of time as she went down to look about her and to wonder what was going to happen next.",'Alice in Wonderland · Lewis Carroll'],
    ['jar','The Empty Jar',"Either the well was very deep, or she fell very slowly, for she had plenty of time as she went down to look about her and to wonder what was going to happen next. First, she tried to look down and make out what she was coming to, but it was too dark to see anything; then she looked at the sides of the well, and noticed that they were filled with cupboards and book-shelves; here and there she saw maps and pictures hung upon pegs. She took down a jar from one of the shelves as she passed; it was labelled 'ORANGE MARMALADE', but to her great disappointment it was empty: she did not like to drop the jar for fear of killing somebody, so managed to put it into one of the cupboards as she fell past it.",'Alice in Wonderland · Lewis Carroll']
  ].map(([id,title,body,source],i)=>({
    id,title,body,source,lang:i<3?'中文':'英文',
    level:['初级','中级','高级'][i<3?i:body.length<=160?0:body.length<=350?1:2]
  }))
  const english=b=>b.lang==='英文'||(b.id==='custom'&&/[a-z]/i.test(b.body)&&!/[一-鿿]/.test(b.body))
  const options={exact:true,punctuation:true}
  const prepare=book=>{
    if(book.lang!=='英文') return book.body
    let text=book.body
    if(!options.punctuation) text=text.replace(/\p{P}/gu,'').replace(/ +/g,' ').trim()
    return options.exact?text:text.toLowerCase()
  }
  const root=document.querySelector('#articles')
  const find=id=>books.find(b=>b.id===id)
  const size=b=>[...b.body.replace(/\s/g,'')].length
  let tab,draft,level,session,offset
  function leave(){
    clearInterval(session?.timer)
    session=null
    draft=''
    root.replaceChildren()
  }
  function mount(){
    offset=0
    tab=state.articleLanguage==='英文'?'英文':'中文'
    level='全部'
    draft=''
    state.articleStars=Array.isArray(state.articleStars)?state.articleStars.filter(find):[]
    state.articleHistory=Array.isArray(state.articleHistory)?state.articleHistory.filter(r=>r &&
      (find(r.id)||r.id==='custom') && [r.speed,r.accuracy,r.ms,r.date].every(Number.isFinite)).slice(0,20):[]
    library()
  }
  const tabs=['中文','英文','自定义','我的收藏','最近练习']
  function library(){
    clearInterval(session?.timer)
    session=null
    root.innerHTML=`<div class="artBar"><h1>${tab==='英文'?'English Library':'文章练习'}</h1><div class="artTabs">${tabs.map(t=>`<button aria-pressed="${t===tab}">${t}</button>`).join('')}</div></div>
      <div id="artShelf"></div>`
    root.querySelectorAll('.artTabs button').forEach((btn,i)=>btn.onclick=()=>{
      offset=0
      tab=tabs[i]
      if(i<2){state.articleLanguage=tab;save()}
      level='全部'
      library()
    })
    const shelf=$('#artShelf')
    if(tab==='自定义'){
      shelf.innerHTML=`<textarea aria-label="自定义文章" maxlength="5000" placeholder="在这里粘贴中文或英文文章…"></textarea>
        <div class="artBar"><small>最多 5000 字符，连续空白合并为空格。离开文章练习后清除正文。</small>
        <button class="artStart" disabled>开始练习</button></div>`
      const input=shelf.querySelector('textarea'), btn=shelf.querySelector('button')
      input.value=draft
      input.oninput=()=>{
        draft=input.value
        btn.disabled=!draft.trim()
      }
      input.oninput()
      btn.onclick=()=>start({id:'custom',title:'自定义文章',body:draft.trim().replace(/\s+/g,' ').normalize()})
      return
    }
    if(tab==='最近练习'){
      shelf.innerHTML=state.articleHistory.map(r=>`<div class="artRow"><b>${find(r.id)?.title||'自定义文章'}</b><small>${new Date(r.date).toLocaleDateString()}</small>
        <span>${r.speed} ${r.en?'WPM':'字符/分'} · ${r.accuracy}% · ${clock(r.ms)}</span>
        ${find(r.id)?'<button data-read="'+r.id+'">再练一次</button>':'<small>正文未保存</small>'}</div>`).join('')||'<p>完成第一篇文章后，这里会显示最近 20 次成绩。</p>'
    }else{
      const saved=tab==='我的收藏'
      const pool=books.filter(b=>saved?state.articleStars.includes(b.id):b.lang===tab)
      const now=new Date()
      const daily=pool[Math.floor(Date.UTC(now.getFullYear(),now.getMonth(),now.getDate())/86400000)%pool.length]
      const list=pool.filter(b=>level==='全部'||level===b.level)
      const paged=tab==='英文'
      if(paged&&list.includes(daily)) list.unshift(...list.splice(list.indexOf(daily),1))
      const visible=paged?list.slice(offset,offset+3):list
      const pager=paged&&list.length>3?`<div class="artPager">
        <button id="artPrev" aria-label="上一页" ${offset===0?'disabled':''}>‹</button>
        <span>${1+offset/3} / ${Math.ceil(list.length/3)}</span>
        <button id="artNext" aria-label="下一页" ${offset+3>=list.length?'disabled':''}>›</button>
      </div>`:''
      const settings=tab==='英文'?`<div class="artOptions">
        <b>${list.length} 篇英文短文</b>
        <label><input type="checkbox" name="exact" ${options.exact?'checked':''}> 区分大小写</label>
        <label><input type="checkbox" name="punctuation" ${options.punctuation?'checked':''}> 练习标点</label>
        </div>`:''
      shelf.innerHTML=settings+(saved?'':`<div class="artBar"><div class="artLevels">${['全部','初级','中级','高级'].map(t=>`<button aria-pressed="${level===t}">${t}</button>`).join('')}</div>
        ${pager}<button id="artRandom">随机一篇 ↻</button></div>`)+
        (visible.map(b=>{
          const starred=state.articleStars.includes(b.id)
          const count=english(b)?b.body.split(' ').length+' 词':size(b)+' 字符'
          return `<div class="artRow"><button class="artStar" aria-label="收藏${b.title}" aria-pressed="${starred}">${starred?'★':'☆'}</button>
            <div class="artBook"><b>${b.title}</b> <small>${b.level} · ${count}</small>
            ${!saved&&daily===b?'<em>今日推荐</em>':''}<div>${b.body}</div>${b.source?'<cite>'+b.source+'</cite>':''}</div>
            <button class="artStart" data-read="${b.id}">开始练习 ›</button></div>`
        }).join('')||'<p>点击文章旁的 ☆ 即可收藏。</p>')
      shelf.querySelectorAll('.artOptions input').forEach(el=>el.onchange=()=>{options[el.name]=el.checked})
      if(pager){
        $('#artPrev').onclick=()=>{offset-=3;library()}
        $('#artNext').onclick=()=>{offset+=3;library()}
      }
      if(!saved) $('#artRandom').onclick=()=>start(list[Math.floor(Math.random()*list.length)])
      shelf.querySelectorAll('.artLevels button').forEach(btn=>btn.onclick=()=>{level=btn.textContent;offset=0;library()})
      shelf.querySelectorAll('.artStar').forEach((btn,i)=>btn.onclick=()=>{
        const id=visible[i].id
        state.articleStars=state.articleStars.includes(id)?state.articleStars.filter(k=>k!==id):[...state.articleStars,id]
        save()
        library()
      })
    }
    shelf.querySelectorAll('[data-read]').forEach(btn=>btn.onclick=()=>start(find(btn.dataset.read)))
  }
  function clock(ms){
    const sec=Math.floor(ms/1000)
    return [Math.floor(sec/60),sec%60].map(n=>String(n).padStart(2,'0')).join(':')
  }
  function stats(s){
    const ms=Math.round(s.elapsed+(s.since===null?0:performance.now()-s.since))
    const speed=Math.round(60000*s.pos/Math.max(1000,ms)/(s.en?5:1))
    const accuracy=s.attempts?Math.floor(1000*s.correct/s.attempts)/10:100
    $('#artSpeed').textContent=speed
    $('#artAccuracy').textContent=accuracy+'%'
    $('#artTime').textContent=clock(ms)
    return {ms,speed,accuracy,en:s.en}
  }
  function pause(){
    if(!session||session.paused) return
    const s=session
    if(s.since!==null) s.elapsed+=performance.now()-s.since
    s.since=null
    s.paused=true
    s.input.disabled=true
    s.input.value=''
    $('#artPause').textContent='继续'
    $('#artHint').textContent='已暂停，点击继续练习'
    stats(s)
  }
  function start(book){
    clearInterval(session?.timer)
    const en=english(book)
    const target=prepare(book)
    root.innerHTML=`<div class="artBar"><button id="artBack">‹ 文章库</button><h1>${book.title}</h1><button id="artReset">↻ 重新开始</button></div>
      <div id="artStats">
        <span><strong id="artSpeed"></strong> ${en?'WPM':'字符/分'}</span>
        <span><strong id="artAccuracy"></strong> 准确率</span>
        <span><strong id="artTime"></strong> 用时</span>
        <span id="artCount"></span></div>
      <progress aria-label="文章进度"></progress><div class="artPage ${en?'englishPage':''}">
        <div id="artText"></div>
        <input aria-label="打字输入" autocapitalize="off" autocomplete="off" spellcheck="false" placeholder="在这里输入原文，首字开始计时">
      </div>
      <div class="artBar"><p id="artHint" role="status"></p><button id="artPause">暂停</button></div>`
    const input=root.querySelector('input'), area=$('#artText'), bar=root.querySelector('progress')
    const chars=[...target]
    const s=session={input,en,pos:0,attempts:0,correct:0,elapsed:0,since:null,paused:false}
    const hint=en?'直接输入英文 · Esc 暂停 · 退格键回退':'按原文输入，注意大小写和标点。输错时请重打当前字符。'
    let word,active
    const nodes=chars.map((c,i)=>{
      const span=document.createElement('span')
      span.textContent=c
      if(en&&c!==' '){
        if(!i||chars[i-1]===' '){
          word=document.createElement('span')
          word.className='artWord'
          area.append(word)
        }
        word.append(span)
      }else{
        if(en) span.dataset.space=''
        area.append(span)
      }
      return span
    })
    bar.max=chars.length
    function paint(error=false){
      const node=nodes[s.pos]
      node.className=error?'wrong':'current'
      if(en){
        active?.classList.remove('activeWord')
        active=node.closest('.artWord')
        active?.classList.add('activeWord')
      }
      $('#artHint').textContent=error?'请重新输入「'+(chars[s.pos]===' '?'空格':chars[s.pos])+'」':en&&chars[s.pos]===' '?'按空格键继续':hint
      bar.value=s.pos
      $('#artCount').textContent=s.pos+' / '+chars.length
      const top=node.offsetTop-area.clientHeight/2+node.offsetHeight/2
      if(Math.abs(area.scrollTop-top)>2) area.scrollTop=top
      stats(s)
    }
    function accept(text){
      if(session!==s||s.paused||!text) return
      if(en&&/[一-鿿]/.test(text)){
        $('#artHint').textContent='请切换到英文输入法后继续'
        return
      }
      if(s.since===null) s.since=performance.now()
      for(const c of text.normalize()){
        s.attempts++
        if((book.lang==='英文'&&!options.exact?c.toLowerCase():c)!==chars[s.pos]) return paint(true)
        nodes[s.pos++].className='typed'
        s.correct++
        if(s.pos===chars.length) return finish(book,s)
      }
      paint()
    }
    // IME pre-edit text belongs to the input until the candidate is committed.
    let composing=false
    input.addEventListener('compositionstart',()=>{
      composing=true
      if(s.since===null) s.since=performance.now()
    })
    input.addEventListener('compositionend',e=>{
      composing=false
      input.value=''
      accept(e.data)
    })
    input.oninput=e=>{
      if(composing||e.isComposing) return
      const text=input.value
      input.value=''
      accept(text)
    }
    input.onpaste=input.ondrop=e=>e.preventDefault()
    input.onkeydown=e=>{
      if(composing||e.isComposing) return
      if(e.key==='Escape') return pause()
      if(e.key==='Backspace'&&s.pos){
        nodes[s.pos].className=''
        s.pos--
        paint()
      }
    }
    $('#artBack').onclick=library
    $('#artReset').onclick=()=>start(book)
    $('#artPause').onclick=()=>{
      if(!s.paused) return pause()
      s.paused=false
      input.disabled=false
      $('#artPause').textContent='暂停'
      paint()
      input.focus()
    }
    area.onclick=()=>s.paused?$('#artPause').click():input.focus()
    if(en){
      input.onblur=()=>{if(session===s&&!s.paused) $('#artHint').textContent='点击正文继续输入'}
      input.onfocus=()=>{if(session===s) paint()}
    }
    s.timer=setInterval(()=>{if(s.since!==null) stats(s)},300)
    paint()
    input.focus()
  }
  function finish(book,s){
    clearInterval(s.timer)
    session=null
    const result=stats(s)
    state.articleHistory.unshift({...result,date:Date.now(),id:book.id})
    state.articleHistory.length=Math.min(20,state.articleHistory.length)
    const gained=Missions.article(size({body:prepare(book)}))
    save()
    root.innerHTML=`<div class="artResult"><h1>练习完成 · ${book.title}</h1>
      <div class="artSummary"><strong>${result.speed} ${s.en?'WPM':'字符/分'}</strong><span>准确率 ${result.accuracy}%</span><span>用时 ${clock(result.ms)}</span></div><p>输入错误 ${s.attempts-s.correct} 次</p>
      ${gained.length?'<b>新勋章</b><div>'+gained.map(m=>`<button data-award="${m.id}">${Honors.badge(m)}${m.name}</button>`).join('')+'</div>':''}
      <button id="artBack">返回文章库</button><button id="artReset" class="artStart">再练一次</button></div>`
    root.querySelectorAll('[data-award]').forEach(btn=>btn.onclick=()=>Honors.open(btn.dataset.award))
    $('#artBack').onclick=library
    $('#artReset').onclick=()=>start(book)
  }
  return {mount,leave,pause}
})()
