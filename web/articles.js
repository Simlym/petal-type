'use strict'
const Articles=(()=>{
  const chineseBooks=[
    ['rain','雨后的小路','雨停了，我穿上小雨鞋，沿着石子路去看花。叶尖上的水珠轻轻一跳，落在了我的鞋面上。'],
    ['boat','纸船的旅行','午后，我和妹妹在小溪边放纸船。她的船上坐着一只小小的瓢虫，我的船里装了三粒草籽。水流带着两只船绕过青石，穿过桥洞。我们沿着岸边跑，一直跑到柳树下，才发现瓢虫早已飞回了妹妹的帽檐。'],
    ['night','夜晚的观察簿','上个星期，我决定给院子里的牵牛花画一幅画。可是每天放学回家，花朵都已经收起了小喇叭。它们究竟在什么时候开放呢？周末，我把闹钟拨到了清晨五点。窗外的天空刚刚泛白，几朵紫色的小花已经探出了头。我拿起铅笔，在观察簿上画下第一朵花，又在旁边写下时间。接下来的一个小时里，每隔十分钟，我就添上一幅小画。把书页快速翻动，纸上的花也慢慢开了。'],
    ['ducks','池塘点名','池塘里有{5|五}只小鸭。我数来数去，怎么只有{4|四}只？水草动了一下，最后一只顶着绿帽子钻了出来。'],
    ['toast','早餐的笑脸','我把香蕉切成{6|六}片，挑了{2|两}片做眼睛。爸爸用果酱画了一条弯弯的嘴，面包就笑了。'],
    ['shadow','我的长腿朋友','傍晚，我朝着太阳走，影子跟在身后。我突然转身往回跑，这回它跑到了我的前头！'],
    ['bell','风的来信','窗台上挂着{3|三}只小铃铛。叮，叮，叮！我还没看见树叶动，就知道风来了。'],
    ['mittens','手套去哪了','出门前，我只找到一只手套。奶奶指指我的帽子。我把帽子翻过来，另一只手套正躲在里面睡觉呢。'],
    ['bus','开往春天的车','周六早上，我和爷爷坐上了{7|七}路公交车。每过一站，爷爷就让我找一种新颜色。到了第{4|四}站，我看见一片金黄的油菜花。爷爷拉了一下我的衣袖，说：“到啦，今天我们就在这里画画。”'],
    ['bookshop','会旅行的书','图书角有一本特别的书，封底贴着一张地图。每个借书的人都可以在读完它的地方画一颗星。第{12|十二}颗星是我画的，位置在操场边的大树下。第二天，那颗星旁边多了一只铅笔画的小鸟。'],
    ['echo','山谷里的回答','走到山谷口，弟弟朝远处喊了一声：“你好！”过了一会儿，山那边也传来一声问候。妈妈说，声音撞上远处的岩壁，又传回我们的耳朵里。弟弟想了想，又朝山谷喊：“谢谢你告诉我！”'],
    ['relay','最后一棒','接力赛每队有{4|四}名选手，我跑最后一棒。等在白线旁的时候，我的手心全是汗。小林跑近了，大声喊我的名字。我接过棒，使劲往前冲。跑过终点后，我才发现，队友们一直在草地上陪着我跑。'],
    ['dumplings','月牙饺子','冬至那天，外婆教我包饺子。她把面皮放在掌心，舀上馅，对折，再轻轻捏出{5|五}道褶子。我也学着捏，饺子却像个圆鼓鼓的小钱包。外婆说：“正好，把今天的好心情都装进去吧！”'],
    ['museum','给未来的信','整理旧教室时，我们在讲台背后发现了一个铁盒。盒盖上写着：“请在{10|十}年后打开。”老师算了算，今天正好是约定的日子。盒子里有一张手绘的校园地图，还有一封信。写信的同学想知道，当年种下的小树能不能给大家遮阳了。我们把桌子搬到窗边，拍了一张照片。照片里，树枝一直伸到二楼，窗玻璃上落满了摇晃的绿影。'],
    ['moon','白天的月亮','午饭后，我抬头看见蓝天里挂着半个月亮。它淡得像一小片没有擦干净的粉笔印。月亮怎么白天就来上班了？我把问题写进了科学笔记。老师带我们用手电筒照着白球，慢慢转动身体，看看从不同方向能看见多少亮面。原来，月亮绕着地球运行，升起和落下的时间每天都在变化。只要它在地平线上方，亮面又足够明显，白天也有机会看见它。'],
    ['market','只用一张纸的集市','班级集市开始前，每个小组只能领到{1|一}张大白纸。有人想做招牌，有人要写价目表，还有人打算折几个纸袋。眼看大家越说越急，小雨把纸铺在地上，用铅笔分成了{8|八}格。我们留下中间的部分写店名，把两边剪成小卡片，直接挂在商品旁。至于纸袋，我们找来了读过的旧报纸。集市结束时，那张白纸还剩下小小的一角，刚好够写一句“谢谢光临”。'],
    ['weather','操场上的气象站','为了知道校园里哪里最凉快，我们选了{3|三}个地点：操场边、花坛旁和教学楼后面。第一天，小安带回的温度比别人高出许多。我们跑过去看，发现他的温度计正晒着太阳。大家商量后，决定在同一时间，把相同的温度计挂在离地一样高、通风又没有阳光直射的地方。过了几天，我们把记录画成折线图。原来，最凉快的地方也会随着风向改变。'],
    ['station','小站的蓝椅子','小镇的车站只有一排蓝椅子。每到周五，卖花的阿姨就把花篮放在最靠窗的那一把上面，等傍晚的火车。有一次，我问她为什么不坐下来。她笑着说，花也坐了一路车，该看看窗外了。后来我离开小镇，到很远的地方上学。放假回家时，刚走出车厢，我就看见候车室的窗户后面挤着一束向日葵。隔着玻璃，它们把一张张金黄的脸转向了站台。'],
  ]
  const englishBooks=[
    ['kite','A Red Kite','My red kite is up in the sky. I run across the grass. My dog runs with me.'],
    ['seeds','A Pocket of Seeds','On the first day of spring, Ben found a paper bag in his coat. It held six tiny seeds. He planted them in a row by the kitchen door. Every morning he counted the green tips. On Friday, he counted seven!'],
    ['map','The Sound Map','Our teacher asked us to draw a map of the park without looking at it. We sat under a tree and closed our eyes. I heard a bicycle bell to my left, so I drew a little circle there. Behind me, a ball bounced three times. A duck called from the pond. When we opened our eyes and compared our maps, we found a trail of tiny circles that led all the way to the gate.'],
    ['baker','A Trip to the Baker',"Then old Mrs. Rabbit took a basket and her umbrella, and went through the wood to the baker's. She bought a loaf of brown bread and five currant buns.",'Peter Rabbit · Beatrix Potter'],
    ['shoes','Two Lost Shoes',"Peter was most dreadfully frightened; he rushed all over the garden, for he had forgotten the way back to the gate. He lost one of his shoes among the cabbages, and the other shoe amongst the potatoes.",'Peter Rabbit · Beatrix Potter'],
    ['mouse','A Locked Door',"He found a door in a wall; but it was locked, and there was no room for a fat little rabbit to squeeze underneath. An old mouse was running in and out over the stone doorstep, carrying peas and beans to her family in the wood. Peter asked her the way to the gate, but she had such a large pea in her mouth that she could not answer.",'Peter Rabbit · Beatrix Potter'],
    ['daisy','The White Rabbit',"So she was considering in her own mind (as well as she could, for the hot day made her feel very sleepy and stupid), whether the pleasure of making a daisy-chain would be worth the trouble of getting up and picking the daisies, when suddenly a White Rabbit with pink eyes ran close by her.",'Alice in Wonderland · Lewis Carroll'],
    ['tunnel','Down the Rabbit Hole',"In another moment down went Alice after it, never once considering how in the world she was to get out again. The rabbit-hole went straight on like a tunnel for some way, and then dipped suddenly down, so suddenly that Alice had not a moment to think about stopping herself before she found herself falling down a very deep well. Either the well was very deep, or she fell very slowly, for she had plenty of time as she went down to look about her and to wonder what was going to happen next.",'Alice in Wonderland · Lewis Carroll'],
    ['jar','The Empty Jar',"Either the well was very deep, or she fell very slowly, for she had plenty of time as she went down to look about her and to wonder what was going to happen next. First, she tried to look down and make out what she was coming to, but it was too dark to see anything; then she looked at the sides of the well, and noticed that they were filled with cupboards and book-shelves; here and there she saw maps and pictures hung upon pegs. She took down a jar from one of the shelves as she passed; it was labelled 'ORANGE MARMALADE', but to her great disappointment it was empty: she did not like to drop the jar for fear of killing somebody, so managed to put it into one of the cupboards as she fell past it.",'Alice in Wonderland · Lewis Carroll'],
    ['pond','Across the Pond','We saw {3|three} frogs on a log. I took one step closer. Splash! Now the log was empty.'],
    ['buns','Warm Buns','Dad made {12|twelve} little buns. We put {6|six} in a blue box and took them to our new neighbors.'],
    ['shell','A Shell in My Shoe','I took off my shoes at the door. A tiny pink shell fell out. It had come all the way home from the beach with me.'],
    ['drum','A Rainy Concert','Rain tapped on the roof. My sister tapped on a pot. I joined in with {2|two} wooden spoons. Our cat left the room.'],
    ['post','A Letter for Sam','Our school has a little post office. Every Friday, {2|two} students sort the mail and walk from room to room. Today I had a letter for Sam. The address was a picture of a tree. I knew just where to find him.'],
    ['hike','The Blue Trail','We followed the blue marks along the forest path. After {20|twenty} minutes, we came to a bridge. A sign asked us to cross quietly. Halfway across, we saw why. A family of ducks was asleep on the bank below.'],
    ['radio','On the Air','At {8|eight} in the morning, the red light came on in our school radio room. I looked down at my notes and forgot the first line. From the other side of the glass, Maya smiled and waved. I waved back and said, "Good morning, Maya!" A moment later I remembered that the whole school could hear me. By lunchtime, everyone was asking if they could say hello to a friend on the radio, too.'],
    ['bridge','A Bridge of Paper','Our challenge was to build a bridge between {2|two} piles of books using a single sheet of paper. We laid the sheet flat and put a toy car in the middle. The paper bent, and the car rolled onto the floor. Then I noticed the folds in the fan on my desk. We folded the paper back and forth and tried again. This time the bridge held the car, a small train, and a very surprised toy elephant.'],
    ['bakery','The Window Seat','Every Saturday, I sit by the bakery window and sketch the people who walk past. One morning a girl in a green hat stopped to look at my drawing. She opened her bag and took out a little book of her own. There on the first page was a picture of the bakery. Behind the glass sat a boy with a pencil in his hand. We spent the rest of the morning drawing each other.'],
  ]
  const books=[...chineseBooks,...englishBooks].map(([id,title,body,source],i)=>{
    const zh=i<chineseBooks.length
    const length=body.replace(/\{(\d+)\|[^}]+\}/g,'$1').length
    const level=zh?(length<=65?0:length<=120?1:2):(length<=160?0:length<=350?1:2)
    return {id,title,body,source,lang:zh?'中文':'英文',level:['初级','中级','高级'][level]}
  })
  const english=b=>b.lang==='英文'||(b.id==='custom'&&/[a-z]/i.test(b.body)&&!/[一-鿿]/.test(b.body))
  const settingsFor=lang=>state.articleOptions[lang]
  function prepare(book){
    const options=settingsFor(book.lang)
    let text=book.body
    if(book.id==='custom'){
      if(!options.numbers) text=text.replace(/\p{Nd}/gu,'')
    }else{
      // Keep sentences grammatical when learners skip the number keys.
      text=text.replace(/\{(\d+)\|([^}]+)\}/g,(_,digits,words)=>options.numbers?digits:words)
    }
    if(!options.punctuation) text=text.replace(/\p{P}/gu,'')
    text=text.replace(/ +/g,' ').trim()
    return options.exact?text:text.toLowerCase()
  }
  function controls(label){
    const options=settingsFor(tab)
    const toggle=(key,title)=>`<label><input type="checkbox" name="${key}" ${options[key]?'checked':''}> ${title}</label>`
    return `<div class="artOptions"><b>${label}</b>
      ${tab==='英文'?toggle('exact','区分大小写'):''}
      ${toggle('punctuation','练习标点')}${toggle('numbers','练习数字')}</div>`
  }
  function bindOptions(shelf,refresh){
    shelf.querySelectorAll('.artOptions input').forEach(el=>el.onchange=()=>{
      settingsFor(tab)[el.name]=el.checked
      save()
      refresh()
    })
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
    const saved=state.articleOptions
    state.articleOptions={}
    for(const lang of ['中文','英文','自定义']){
      const old=saved?.[lang]
      state.articleOptions[lang]={exact:lang!=='英文'||old?.exact!==false,
        punctuation:old?.punctuation!==false,numbers:old?.numbers!==false}
    }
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
      shelf.innerHTML=controls('自定义练习')+`<textarea aria-label="自定义文章" maxlength="5000" placeholder="在这里粘贴中文或英文文章…"></textarea>
        <div class="artBar"><small>最多 5000 字符，连续空白合并为空格。离开文章练习后清除正文。</small>
        <button class="artStart" disabled>开始练习</button></div>`
      const input=shelf.querySelector('textarea'), btn=shelf.querySelector('button')
      input.value=draft
      input.oninput=()=>{
        draft=input.value
        btn.disabled=!prepare(custom())
        btn.textContent=btn.disabled&&draft.trim()?'过滤后无内容':'开始练习'
      }
      const custom=()=>({id:'custom',lang:'自定义',title:'自定义文章',body:draft.trim().replace(/\s+/g,' ').normalize()})
      input.oninput()
      bindOptions(shelf,input.oninput)
      btn.onclick=()=>start(custom())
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
      const paged=!saved
      if(paged&&list.includes(daily)) list.unshift(...list.splice(list.indexOf(daily),1))
      const visible=paged?list.slice(offset,offset+3):list
      const pager=paged&&list.length>3?`<div class="artPager">
        <button id="artPrev" aria-label="上一页" ${offset===0?'disabled':''}>‹</button>
        <span>${1+offset/3} / ${Math.ceil(list.length/3)}</span>
        <button id="artNext" aria-label="下一页" ${offset+3>=list.length?'disabled':''}>›</button>
      </div>`:''
      const settings=saved?'':controls(list.length+' 篇'+tab+'短文')
      shelf.innerHTML=settings+(saved?'':`<div class="artBar"><div class="artLevels">${['全部','初级','中级','高级'].map(t=>`<button aria-pressed="${level===t}">${t}</button>`).join('')}</div>
        ${pager}<button id="artRandom">随机一篇 ↻</button></div>`)+
        (visible.map(b=>{
          const starred=state.articleStars.includes(b.id)
          const body=prepare(b)
          const count=english(b)?body.split(' ').length+' 词':size({body})+' 字符'
          return `<div class="artRow"><button class="artStar" aria-label="收藏${b.title}" aria-pressed="${starred}">${starred?'★':'☆'}</button>
            <div class="artBook"><b>${b.title}</b> <small>${b.level} · ${count}</small>
            ${!saved&&daily===b?'<em>今日推荐</em>':''}<div>${body}</div>${b.source?'<cite>'+b.source+'</cite>':''}</div>
            <button class="artStart" data-read="${b.id}">开始练习 ›</button></div>`
        }).join('')||'<p>点击文章旁的 ☆ 即可收藏。</p>')
      if(!saved) bindOptions(shelf,library)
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
    const options=settingsFor(book.lang)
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
    const hint=en?'直接输入英文 · Esc 暂停 · 退格键回退':'按上方文字输入，输错时请重打当前字符。'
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
