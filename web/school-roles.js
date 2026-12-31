'use strict'
// Role is a view of the class. Switching it never replaces the resident student.
const SchoolRoles=(()=>{
  const roles=['学生','老师','校长']
  const subjects=['','语文','数学','英语']
  const stages=['待完成','待批改','请订正','已通过','已颁奖']
  const events=['','图书馆 · 拼音接力','教学楼 · 速算接力','英语角 · 单词接力','操场 · 运动接力','音乐教室 · 乐器接力','食堂 · 午餐接力']
  const honors=['勤学之星','坚持之星','小小探索家']
  const text=v=>typeof v==='string' && v.length<=80
  const matches=(v,answer)=>v.trim().toLowerCase()===answer
  function valid(w) {
    return w && [1,2,3].includes(w.subject) && Number.isInteger(w.stage) && stages[w.stage] &&
      Array.isArray(w.tasks) && w.tasks.length===3 && w.tasks.every(t=>Array.isArray(t) && text(t[0]) && text(t[1])) &&
      Array.isArray(w.answers) && w.answers.length===3 && w.answers.every(text) && text(w.note) && text(w.date) && text(w.award)
  }
  function create({data,root,schedule,pals,esc,shuffle,saveClass,begin,manage,refreshRoom,keys:nameKeys}) {
    const pupils=data.people.filter(p=>p.role==='同学')
    const me=pupils.find(p=>p.resident)
    const staff=[me,...roles.slice(1).map(role=>data.people.find(p=>p.role===role))]
    const log=data.life
    const raw=log.roles
    let role=roles.includes(raw?.active)?roles.indexOf(raw.active):0
    const records={}
    // Student progress follows the resident. Staff progress belongs to the class.
    const points={}
    for(const key of ['teacher','principal',...pupils.map(p=>p.schoolId)]){
      const n=raw?.points?.[key]
      points[key]=Number.isSafeInteger(n) && n>0?n:0
    }
    const keys=[me?.schoolId,'teacher','principal']
    for(const p of pupils){
      const list=raw?.records?.[p.schoolId]
      if(Array.isArray(list)) records[p.schoolId]=list.filter(valid).slice(0,10)
    }
    const entrants=event=>event?.team?.map(id=>pupils.find(p=>p.schoolId===id))||[]
    const validEvent=event=>event && Number.isInteger(event.kind) && events[event.kind] &&
      (!event.finished || text(event.winner)) && Array.isArray(event.team) && (event.team.length===0 || (event.team.length===2 &&
        new Set(event.team).size===2 && entrants(event).every(Boolean)))
    let festival=validEvent(raw?.festival)?raw.festival:null
    const history=()=>records[me.schoolId]||[]
    const work=()=>history()[0]
    const title=()=>roles[role]+' · '+(staff[role]?.name||['未选主角','代课老师','值班校长'][role])
    const today=()=>SchoolTime.now().toLocaleDateString('zh-CN')
    let entry
    function update(){
      const w=me && work()
      const pending=w && [[0,2],[1],[3]][role].includes(w.stage)
      entry.textContent=roles[role]+' ▾'+(pending?' ●':'')
      const person=staff[role]
      if(person){
        entry.insertAdjacentHTML('afterbegin',Characters.thumbnail(person.avatar??person.face,person.clip,person.design))
      }
      entry.title=title()+' · 1 学生 / 2 老师 / 3 校长'+(w?' · '+stages[w.stage]:'')
      entry.setAttribute('aria-label',entry.title)
      const flag=root.querySelector('.classLobby .roleFlag')
      if(flag) {
        const award=history().find(item=>item.award)
        flag.hidden=!award
        flag.title=award?me.name+' · '+award.award:''
      }
    }
    function attach(host){
      entry=document.createElement('button')
      entry.className='roleEntry'
      entry.onclick=()=>open()
      host.querySelector('.dayHead').prepend(entry)
      if(me && host.classList.contains('classLobby')){
        const flag=document.createElement('button')
        flag.className='roleFlag'
        flag.textContent='★'
        flag.onclick=()=>open('awards')
        host.append(flag)
        if(role!==0) host.querySelector('.myDesk')?.classList.remove('myDesk')
        const seat=host.querySelector(role===2?'.visitor':'.myDesk')
        if(seat){
          const tag=document.createElement('b')
          tag.className='deskTag'
          tag.textContent='我'
          tag.title=['打开我的课桌','教师办公室','校长室'][role]
          tag.onclick=e=>{e.stopPropagation();open('desk')}
          seat.append(tag)
        }
      }
      update()
    }
    function persist({nextRole=role,list,coins=0,event=festival,earned=[0,0,0]},done,report){
      const updated=list?{...records,[me.schoolId]:list}:records
      const scores={...points}
      keys.forEach((key,i)=>{if(key) scores[key]+=earned[i]})
      const next={active:roles[nextRole],records:updated,festival:event,points:scores}
      const balance=log.coins+coins
      if(!saveClass({...data,life:{...log,roles:next,coins:balance}})){
        report('没有保存成功，请检查本机存储空间后重试。')
        return
      }
      festival=event
      if(role!==nextRole) audio.cue('switch')
      role=nextRole
      Object.assign(points,scores)
      log.roles=next
      log.coins=balance
      if(list) records[me.schoolId]=list
      const wallet=root.querySelector('#mapMall')
      if(wallet) wallet.textContent='🪙 '+balance+' · 校园商城'
      update()
      done()
    }
    function switchTo(nextRole){
      if(nextRole===role || !roles[nextRole]) return
      persist({nextRole},()=>{
        if(root.querySelector('.classLobby')) refreshRoom()
      },msg=>alert(msg))
    }
    function teach(called,back){
      if(!root.querySelector('.classLobby.fromFront:not(.atRecess)')) begin(0)
      const subject=schedule.current().game||(School.subject()==='zh'?1:3)
      teachClass({schedule,room:root.querySelector('.classLobby'),data,pals,subject,called,back,
        initial:pals.takeQuestion()||SchoolQuiz.classroom(subject,shuffle),esc,shuffle,saveClass,keys:nameKeys})
    }
    function open(start,called){
      if(start==='call' && role===1 && pupils.length) return teach(called)
      const box=document.createElement('dialog')
      box.className='rolePanel'
      box.setAttribute('aria-label','校园身份')
      root.append(box)
      const find=s=>box.querySelector(s)
      const on=(s,fn)=>{const el=find(s);if(el) el.onclick=fn}
      let ticker
      const close=()=>{clearInterval(ticker);box.remove()}
      box.onclose=close
      function screen(label,html,back=home){
        clearInterval(ticker)
        box.innerHTML=`<header>${back?'<button id="roleBack">‹ 返回</button>':''}<strong>${label}</strong>
          <button id="roleClose">关闭</button></header>${html}<output role="status"></output>`
        on('#roleBack',back)
        on('#roleClose',close)
        ClassKeys.roles(box)
        box.scrollTop=0
      }
      const commit=(changes,done)=>persist(changes,done,msg=>find('output').textContent=msg)
      function change(w,coins=0){
        const earned=w.stage===3?[3,2,0]:w.stage===4?[0,0,2]:[0,0,0]
        commit({list:[w,...history().slice(1)],coins,earned},()=>{
          audio.cue(w.stage===4?'treasure':w.stage===3?'stamp':w.stage===2?'pen':'turn')
          home()
        })
      }
      const action=(id,label)=>`<button id="${id}">${label}</button>`
      const currentSubject=()=>schedule.current().game||(School.subject()==='zh'?1:3)
      const options=n=>subjects.slice(1).map((v,i)=>`<option value="${i+1}" ${i+1===n?'selected':''}>${v}</option>`).join('')
      function home(){
        const w=me && work(),s=schedule.current()
        const menus=[
          [['myDesk','我的课桌'],['raiseHand','举手回答'],['packBag','整理书包'],['studentCard','我的学生证']],
          [['askPupil','课堂提问'],['rollCall','点名册'],['deliver','分发作业'],['planLesson','备课表']],
          [['inspect','巡视校园'],['planLesson','安排课程'],['honorList','学生荣誉册'],['classWall','班级荣誉墙']]
        ]
        const label=role===0?w?['写作业','查看提交','订正作业','查看评语','查看奖状'][w.stage]:'打开作业本':
          role===1?!w || w.stage===4?'布置作业':w.stage===1?'批改作业':'查看作业':w?.stage===3?'颁发荣誉':'查看学习记录'
        const summary=role===0
          ? (w?subjects[w.subject]+'作业 · '+stages[w.stage]:'暂无作业')
          : role===1
            ? '全班 '+pupils.length+' 人 · '+(w?.stage===1?'有作业待批改':log.lastLesson?'可查看上次课堂小结':'可开始课堂提问')
            : '全班 '+pupils.length+' 人 · 班级成长 Lv.'+ClassGrowth.level(log)+(w?.stage===3?' · 有荣誉待颁发':'')
        screen('校园身份 · '+esc(data.group),`
          <div class="roleTabs">${roles.map((name,i)=>`<button data-identity="${i}" aria-pressed="${i===role}">
            <span>${staff[i]?Characters.draw(staff[i]):['🎒','📚','🏫'][i]}</span><div><b>${name} · Lv.${1+Math.floor((points[keys[i]]||0)/10)}</b><small>${esc(staff[i]?.name||['请选择学生','代课老师','值班校长'][i])}</small></div></button>`).join('')}</div>
          ${!me?action('addStudent','添加学生'):`<div class="roleBoard">
          <small>${esc(s.stamp)} · ${esc(s.name)}　 /　${['我的班级','教师办公室','校长室'][role]}</small>
          <h2>${esc(staff[role]?.name||roles[role])} · ${['我的学习','教学安排','班级概况'][role]}</h2>
          <p>${summary}</p></div>
          <div class="roleActions roleMenu">${action('roleWork',label)}${menus[role].map(row=>action(...row)).join('')}</div>
          <button id="schoolFestival">校园活动 · ${festival?events[festival.kind]+' · '+(festival.finished?'已完成':festival.team.length?'待参赛':'待组队'):'校长发起接力赛'} ›</button>
          ${role && data.life.lastLesson?'<details class="lastLesson"><summary>上次课堂小结</summary>'+lessonReport(data.life.lastLesson,esc)+'</details>':''}
          <p>${roles[role]}经验 ${points[keys[role]]%10} / 10　·　作业通过和颁奖可提升身份等级</p>`}`,null)
        box.querySelectorAll('[data-identity]').forEach(b=>b.onclick=()=>{
          const nextRole=+b.dataset.identity
          if(nextRole===role) return
          commit({nextRole},()=>{
            if(!root.querySelector('.classLobby')) return home()
            close()
            refreshRoom()
          })
        })
        on('#addStudent',()=>{close();manage()})
        on('#roleWork',()=>{
          if(role===1 && (!w || w.stage===4)) return assign()
          if(!w) return awards()
          if(!role && [0,2].includes(w.stage)) return write(w)
          review(w)
        })
        on('#schoolFestival',festivalPage)
        on('#myDesk',desk)
        on('#raiseHand',()=>recite())
        on('#packBag',bag)
        on('#studentCard',awards)
        on('#askPupil',()=>{close();teach(null,()=>open())})
        on('#rollCall',()=>{
          screen('点名册 · '+esc(data.group),`
            <p>按名单顺序，依次打出全班同学的姓名拼音。</p>
            ${action('classRoll','课堂点名')}
            <p>自己选择一位同学，或直接输入姓名拼音。</p>
            ${action('freeRoll','自由点名')}`)
          on('#classRoll',()=>{close();begin(1)})
          on('#freeRoll',()=>{close();begin(0,'free')})
        })
        on('#deliver',()=>{close();begin(2)})
        on('#planLesson',()=>{close();schedule.week()})
        on('#inspect',inspect)
        on('#honorList',awards)
        on('#classWall',()=>{close();ClassGrowth.show(root,log)})
      }
      function festivalPage(){
        const team=entrants(festival)
        const others=pupils.filter(p=>p!==me)
        const options=others.map((p,i)=>`<option value="${i}">${i+1} · ${esc(p.name)}</option>`).join('')
        const canStart=role===2 && others.length>=2 && (!festival || festival.finished)
        const canJoin=role===0 && team.length===2 && !festival.finished && !team.includes(me)
        const canPick=role===1 && festival && !festival.finished && others.length>=2
        screen('校园活动 · 三人接力',`<div class="roleBoard">
          <small>校长选项目 → 老师组队 → 学生参加接力</small>
          <h2>${festival?events[festival.kind]:'选择本次校园活动'}</h2>
          <p>${others.length<2?'班里至少需要三名学生。':!festival?'请校长发起比赛。':festival.finished?'接力完成！':'请老师挑选两名同学，学生跑第二棒。'}</p>
          ${team.length?`<b>${esc(team[0].name)} → ${esc(festival.finished?festival.winner||'学生':me.name)} → ${esc(team[1].name)}</b>`:''}</div>
          ${canStart?'<select id="festivalKind">'+events.slice(1).map((t,i)=>'<option value="'+(i+1)+'">'+t+'</option>').join('')+'</select>'+action('announce','发布比赛'):''}
          ${canPick?'<label>第一棒 <select id="firstRunner">'+options+'</select></label> <label>第三棒 <select id="lastRunner">'+options+'</select></label>'+action('pickTeam','确认组队'):''}
          ${canJoin?action('runRelay','参加接力'):''}
          ${team.includes(me) && !festival.finished?'当前主角已在队伍里，请老师重新组队。':''}`)
        on('#announce',()=>commit({event:{kind:+find('#festivalKind').value,team:[]}},home))
        if(canPick) find('#lastRunner').selectedIndex=1
        on('#pickTeam',()=>{
          const a=others[+find('#firstRunner').value],b=others[+find('#lastRunner').value]
          if(a===b) return find('output').textContent='请选择两名不同的同学。'
          commit({event:{kind:festival.kind,team:[a.schoolId,b.schoolId]}},home)
        })
        on('#runRelay',()=>{
          close()
          pals.relay(team,festival.kind,()=>{festival=log.roles.festival})
        })
      }
      function assign(){
        let tasks
        screen('给'+esc(me.name)+'布置作业',`
          <label>选择课程 <select id="assignSubject">${options(currentSubject())}</select></label>
          ${action('reroll','换一组')}<ol class="taskSheet"></ol>
          ${action('assignWork','确认布置')}`)
        function generate(){
          tasks=SchoolQuiz.questions(+find('select').value,0,shuffle).slice(0,3).map(([q,a])=>[q,a])
          find('ol').innerHTML=tasks.map(([q,a])=>`<li>${esc(q)} <b>${esc(a)}</b></li>`).join('')
        }
        find('select').onchange=generate
        on('#reroll',generate)
        generate()
        on('#assignWork',()=>{
          const w={subject:+find('select').value,tasks,answers:['','',''],stage:0,date:today(),award:'',note:''}
          commit({list:[w,...history()].slice(0,10)},()=>{audio.cue('turn');home()})
        })
      }
      function write(w){
        screen(subjects[w.subject]+'作业 · '+['','拼音不加声调','填写数字','填写英文单词'][w.subject],`
          <p>${esc(w.note)}</p><form><ol class="taskSheet">${w.tasks.map(([q,a],i)=>`
            <li><label>${esc(q)} <input aria-label="第${i+1}题" maxlength="40" required autocomplete="off" value="${esc(w.answers[i])}"
              ${w.stage===2 && matches(w.answers[i],a)?'readonly':''}></label></li>`).join('')}</ol>
            <button id="handIn">交给老师</button></form>`)
        find('form').onsubmit=e=>{
          e.preventDefault()
          const answers=[...box.querySelectorAll('input')].map(el=>el.value.trim())
          if(answers.some(a=>!a)) return find('output').textContent='请把三题都答完。'
          change({...w,answers,stage:1,note:'已提交，等待老师批改。'})
        }
      }
      function review(w,back=home){
        const marking=role===1 && w.stage===1
        const award=role===2 && w.stage===3
        const wrong=w.tasks.flatMap(([,a],i)=>matches(w.answers[i],a)?[]:[i+1])
        screen(subjects[w.subject]+' · '+stages[w.stage],`
          <p>${esc(me.name)}　${esc(w.date)}　${esc(w.note)}</p>
          <ol class="taskSheet">${w.tasks.map(([q,a],i)=>`<li>${esc(q)} <b>${esc(w.answers[i])||'未作答'}
            ${marking||w.stage>=2?wrong.includes(i+1)?' · 参考 '+esc(a):' ✓':''}</b></li>`).join('')}</ol>
          ${marking?`<input aria-label="评语" maxlength="40" placeholder="写一句鼓励的话"> ${action('markWork',wrong.length?'退回订正':'通过 · 奖励 5 校园币')}`:''}
          ${award?`<select aria-label="荣誉称号">${honors.map(t=>'<option>'+t+'</option>').join('')}</select> ${action('awardWork','确认颁奖')}`:''}
          ${w.award?`<div class="certificate">★　${esc(me.name)}　·　${esc(w.award)}　★</div>`:''}`,back)
        on('#markWork',()=>{
          const note=(wrong.length?'请订正第 '+wrong.join('、')+' 题。':'三题全对，获得 5 校园币！')+find('input').value.trim()
          change({...w,stage:wrong.length?2:3,note},wrong.length?0:5)
        })
        on('#awardWork',()=>change({...w,stage:4,award:find('select').value}))
      }
      function awards(){
        screen(esc(me.name)+' · '+esc(data.group),`<div class="roleBoard"><h2>${esc(me.npc.job)||'学生'} · ${esc(data.school)}</h2>
          <p>${subjects.slice(1).map((v,i)=>v+' '+me.npc.values[i+9]).join('　')}　·　游戏能力</p>
          <p>最近十份作业 · ${history().filter(w=>w.award).length} 枚奖章</p></div>
          ${history().map((w,i)=>`<button class="workRecord" data-work="${i}">${esc(w.date)}　${subjects[w.subject]}　${esc(w.award)||stages[w.stage]} ›</button>`).join('')||'<p>还没有作业，切换到老师身份开始布置吧。</p>'}`)
        box.querySelectorAll('[data-work]').forEach(b=>b.onclick=()=>review(history()[b.dataset.work],awards))
      }
      function desk(){
        screen('我的课桌 · '+esc(me.name),`<section class="deskView">
          <div class="schoolDial" aria-hidden="true"><i></i></div><div class="deskLesson"></div><div class="deskTeacher">${staff[1]?Characters.draw(staff[1],true):''}</div>
          <div class="deskSurface">${action('deskText','课本')}${action('deskWrite','作业本')}${action('deskBag','书包')}</div></section>
          <div class="roleActions">${action('deskRaise','举手回答')}${action('deskFriend','找同桌')}${action('deskCard','学生证')}${action('fullClass','全班视角')}</div>`)
        function sync(){
          if(!box.isConnected) return clearInterval(ticker)
          const s=schedule.current()
          SchoolTime.setDial(find('.schoolDial'),SchoolTime.now())
          find('.deskLesson').textContent=s.stamp+' · '+s.name
          find('#deskText').textContent=(subjects[s.game]||'自选')+'课本'
        }
        sync()
        ticker=setInterval(sync,1000)
        on('#deskRaise',()=>recite())
        on('#deskText',()=>{close();schedule.practice()})
        on('#deskWrite',()=>{
          const w=work()
          if(!w) return awards()
          if([0,2].includes(w.stage)) return write(w)
          review(w,desk)
        })
        on('#deskBag',bag)
        on('#deskCard',awards)
        on('#deskFriend',()=>{close();pals.deskMate()})
        on('#fullClass',()=>{close();begin(0)})
      }
      function bag(){
        const tomorrow=SchoolTime.now()
        tomorrow.setDate(tomorrow.getDate()+1)
        const courses=schedule.lessonsOn(tomorrow)
        const special=new Map([['体育','运动鞋'],['音乐','乐谱'],['美术','画笔'],['手工','彩纸']])
        const supply=name=>special.get(name)||name+'书'
        const required=[...new Set(courses.map(supply))]
        const items=shuffle([...new Set([...required,'语文书','数学书','英语书','运动鞋','乐谱','画笔','彩纸','科学书','字典'])])
        screen('整理书包 · 明天',`<div class="roleBoard"><h2>${tomorrow.toLocaleDateString('zh-CN')} · 周${'日一二三四五六'[tomorrow.getDay()]}</h2>
          <p>${courses.map(esc).join('　')||'明天没有课程，可以轻装出发。'}</p></div>
          ${required.length?`<p>只装明天上课需要的物品，同一件只带一次。</p><div class="bagItems">${items.map((t,i)=>`<button aria-pressed="false" data-item="${i}">${esc(t)}</button>`).join('')}</div>
          ${action('checkBag','检查书包')}`:''}`)
        box.querySelectorAll('[data-item]').forEach(b=>b.onclick=()=>b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true'))
        on('#checkBag',()=>{
          const packed=[...box.querySelectorAll('[data-item][aria-pressed=true]')].map(b=>items[b.dataset.item])
          const missing=required.filter(t=>!packed.includes(t)),extra=packed.filter(t=>!required.includes(t))
          audio.cue(missing.length || extra.length?'retry':'step')
          find('output').textContent=[missing.length?'还要带 '+missing.join('、'):'',extra.length?'取出 '+extra.join('、'):''].join(' ').trim()||'全部正确！明天的书包准备好了。'
        })
      }
      function recite(fresh=false){
        const n=currentSubject(),bank=(!fresh && pals.takeQuestion())||SchoolQuiz.classroom(n,shuffle),[,a,,item]=bank[0]
        const {task,word}=SchoolQuiz.boardQuestion(n,bank[0])
        const source=item?item.book+' · '+item.unit:'随堂练习'
        screen(`<i aria-hidden="true">${Characters.draw(me)}</i>
          <span>${esc(me.name)} · 举手回答<small>${subjects[n]} · ${esc(source)}</small></span>`,`
          <div class="roleBoard boardPrompt">
            <b>${task}</b>
            <h2>${esc(word)}${SchoolQuiz.chalkLine}</h2>
          </div>
          <form>
            <input required aria-label="回答" autocomplete="off" spellcheck="false" autocapitalize="off"
              inputmode="${n===2?'numeric':'text'}" placeholder="${['','输入拼音','输入数字','输入英文单词'][n]}">
            <button>提交 ↵</button>
            <p>${['','不用标声调，ü 用 v 表示','只需填写计算结果','大小写都可以'][n]} · 按回车提交</p>
          </form>
          <div id="another"></div>`,start==='call'?null:home)
        const input=find('input')
        function result(ok){
          if(find('#nextAsk')) return
          audio.cue(ok?'step':'retry')
          find('form').hidden=true
          const output=find('output')
          if(n===1 && item?.pinyin) find('.boardPrompt b').textContent=item.pinyin
          output.innerHTML=ok?'<b>✓ 答对了</b> '+esc(a):
            '<span>✕ 答错了　'+esc(input.value.trim())+'</span><b>正确答案</b> '+esc(a)
          find('#another').innerHTML=action('nextAsk','再来一题 ↵')
          find('#another').prepend(output)
          Characters.react(find('header'),ok?'cheer':'think')
          if(staff[1]){
            find('#another').insertAdjacentHTML('afterbegin','<i class="answerTeacher" aria-hidden="true">'+Characters.draw(staff[1])+'</i>')
            Characters.react(find('.answerTeacher'),ok?'clap':'thanks')
          }
          on('#nextAsk',()=>recite(true))
          find('#nextAsk').focus()
        }
        SchoolQuiz.track(input,item)
        input.focus()
        find('form').onsubmit=e=>{e.preventDefault();result(matches(input.value,a))}
      }
      function inspect(){
        const groups=new Map()
        for(const p of pupils){
          const site=pals.location(p)
          if(!groups.has(site)) groups.set(site,[])
          groups.get(site).push(p.name)
        }
        screen('校园巡视 · '+esc(schedule.current().stamp),`<p>全班 ${pupils.length} 名学生 · 按当前课表和活动统计</p>
          ${[...groups].map(([site,names])=>`<details open><summary>${site} · ${names.length} 人</summary><p>${names.map(esc).join('、')}</p></details>`).join('')}
          ${action('seeRoster','查看同学档案')}`)
        on('#seeRoster',()=>{close();pals.open()})
      }
      if(!me) home()
      else if(start==='inspect') inspect()
      else if(start==='festival') festivalPage()
      else if(start==='call') recite()
      else if(start==='awards') awards()
      else if(start==='desk' && role===0) desk()
      else home()
      const preferred=find('form input')
      box.showModal()
      preferred?.focus()
    }
    const guided=guidedLesson({root,data,me,staff,schedule,shuffle,saveClass,esc,pals,keys:nameKeys,switchTo,role:()=>role})
    return {guided,attach,open,switchTo,get active(){return roles[role]},call(p){
      if(role===1 || (role===0 && p===me)) open('call',p)
      else if(role===2) pals.open(p)
      else return false
      return true
    }}
  }
  return {create}
})()
