'use strict'
function registerPicnicGames({good,miss,shuffle}) {
  const rows = ['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']
  const pools = ['DFJK',rows[1],rows.join('')]
  const fruit = ['apple','orange','grapes','pear','berry']
  const background = 'art/picnic.webp'
  function drawKeys(r) {
    if(!r.pace) return Learning.prefer(shuffle(r.keys || pools[r.d]),Learning.keyScore,2)
    const batch=GameBank.draw(r.bank,r.bank.items.length)
    GameBank.adjustNext(r.bank,batch,0,r.pace.level)
    return batch.map(q=>q.keys)
  }
  const wordGoals=[3,4,5]
  function prepare(r) {
    if(!r.bank) return
    if(r.subject==='letters') {
      r.keys=r.bank.items.map(q=>q.keys).join('')
      return
    }
    r.queue=GameBank.draw(r.bank,r.goal)
    if(r.pace) GameBank.adjustNext(r.bank,r.queue,0,r.pace.level)
    r.offset=0
    $('.play-world').classList.add('bankRound')
    $('.play-space').insertAdjacentHTML('afterbegin','<div class="bankPrompt"><strong></strong><div id="spelling"></div></div>')
  }
  function prompt(r) {
    const item=r.queue[r.progress]
    $('.bankPrompt strong').textContent=item.text
    GameBank.showKeys($('#spelling'),item,r.offset)
    return item.keys[r.offset]
  }
  function advance(r) {
    if(r.queue && ++r.offset<r.queue[r.progress].keys.length) return false
    r.progress++
    if(r.pace && r.queue) GameBank.adjustNext(r.bank,r.queue,r.progress,r.pace.level)
    r.offset=0
    return true
  }
  const randomFruit = r => fruit[Math.floor(Math.random() * (r.d ? 5 : 4))]

  // Scan four-way neighbours only. Object identity survives a fall, so a group
  // sliding down intact can be distinguished from a newly joined cluster.
  function clusters(r) {
    const groups = [], seen = new Set()
    r.cells.forEach((seed,i)=>{
      if (seen.has(i)) return
      const indices = [i]
      seen.add(i)
      for (const j of indices) {
        for (const k of [j-r.cols,j+r.cols,j-1,j+1]) {
          if (Math.abs(j%r.cols-k%r.cols)>1 || seen.has(k) || r.cells[k]?.kind!==seed.kind) continue
          seen.add(k)
          indices.push(k)
        }
      }
      groups.push(indices.map(k=>r.cells[k]))
    })
    return groups
  }
  function showChoices(r,groups) {
    // Even a checkerboard has a move, without an unbounded shuffle loop.
    if (groups.every(g=>g.length===1)) {
      r.cells[1].kind=r.cells[0].kind
      groups=clusters(r)
    }
    if(r.progress>=r.goal) {r.busy=false;return}
    const keys=r.queue?[prompt(r)]:drawKeys(r)
    if(r.pace && !r.queue) keys.length=Math.min(keys.length,r.pace.choices())
    r.choices=new Map()
    for (const group of groups.sort((a,b)=>b.length-a.length)) {
      const key=group.length>1 && keys.length ? keys.shift() : ''
      if (key) r.choices.set(key,group)
      for (const cell of group) {
        cell.group=group
        cell.el.className='produce '+cell.kind
        if (key) {
          const label=document.createElement('span')
          label.textContent=key
          cell.el.append(label)
        }
      }
    }
    r.tray.removeAttribute('aria-busy')
    $('#mission').textContent=r.queue?'拼完整个词，摘下这组水果':r.keys?'按水果上亮着的键':'选一组相连的水果，按它的字母'
    if (r.busy) {
      // The child cannot answer while the fruit is falling.
      r.origin=performance.now()-r.elapsed
      r.busy=false
    }
  }
  function drop(r,cleared) {
    const empty=new Set(cleared)
    for (const cell of cleared) cell.el.remove()
    for (let x=0;x<r.cols;x++) {
      let bottom=r.height-1
      function put(cell,y) {
        const el=cell.el
        el.style.setProperty('--x',x)
        el.style.setProperty('--y',bottom)
        el.style.setProperty('--fall',y-bottom)
        el.className='produce '+cell.kind+(y===bottom?'':' fallingFruit')
        r.cells[bottom*r.cols+x]=cell
        bottom--
      }
      for (let y=bottom;y>=0;y--) {
        const cell=r.cells[y*r.cols+x]
        if (cell && !empty.has(cell)) put(cell,y)
      }
      for (let y=-1;bottom>=0;y--) {
        const el=document.createElement('b')
        r.tray.append(el)
        put({el,kind:randomFruit(r)},y)
      }
    }
  }
  function burst(r,cells) {
    r.cleared=cells
    for (const cell of cells) cell.el.classList.add('popping')
    const points=cells.length*5*r.chain
    if (r.chain===1) good(points,'fruitPop')
    else {
      r.score+=points
      audio.hit(r.chain+2,'fruitPop')
      audio.cue('fruitCheer')
    }
    $('#mission').textContent=(r.chain>1?r.chain+' 重连锁！':'摘到 '+cells.length+' 颗果子')+'　+'+points+' 分'
    r.wait=175
  }
  const harvest = {
    hintKey:r=>r.choices.keys().next().value,
    init(r) {
      r.cols=6+r.d
      r.height=r.d===2?6:5
      r.cells=[]
      $('.play-space').innerHTML='<div class="fruitFrame"><div class="fruitTray"></div></div>'
      prepare(r)
      r.tray=$('.fruitTray')
      r.tray.parentElement.style.setProperty('--cols',r.cols)
      r.tray.parentElement.style.setProperty('--rows',r.height)
      drop(r,[])
      showChoices(r,clusters(r))
    },
    key(c,r,record) {
      const group=r.choices.get(c)
      const item=r.queue?.[r.progress]
      const onlyChoice=r.bank && r.choices.size===1?r.choices.keys().next().value:null
      const target=item?.keys[r.offset] || (group?c:onlyChoice)
      record(c,target,item,r.offset)
      if (!group) return miss('找一找，按水果上亮着的键。')
      if(!advance(r)) {
        good()
        const next=prompt(r)
        r.choices=new Map([[next,group]])
        for(const cell of group) cell.el.firstChild.textContent=next
        return
      }
      r.busy=true
      r.chain=1
      r.tray.setAttribute('aria-busy','true')
      for (const cell of r.cells) cell.el.textContent=''
      burst(r,group)
    },
    tick(r,dt) {
      if (!r.busy) return
      r.wait-=dt
      if (state.animate && r.wait>0) return
      if (r.cleared) {
        drop(r,r.cleared)
        r.cleared=null
        r.wait=290
        return
      }
      const groups=clusters(r)
      const joined=groups.filter(g=>g.length>=4 && g.some(c=>!c.group || c.group!==g[0].group))
      if (joined.length && r.chain<3) {
        for (const g of groups) for (const cell of g) cell.group=g
        r.chain++
        burst(r,joined.flat())
      } else showChoices(r,groups)
      return true
    }
  }
  ArcadeCatalog.register({
    art:'fruit',bank:true,wordGoals,name:'水果消消乐',background,trim:'#ad3843',play:harvest,unit:'组',verb:'摘到了',
    line:'落下后新连成 4 颗就会自动消除，最多 3 重连锁！',
    goals:[10,16,22],modes:['定位 4 键 · 摘 10 组','中排字母 · 摘 16 组','26 个字母 · 摘 22 组']
  })

  function emerge(r) {
    if(r.queue) r.target=prompt(r)
    else {
      if (!r.deck.length) {
        r.deck=drawKeys(r)
        if (r.deck[0]===r.target) r.deck.push(r.deck.shift())
      }
      r.target=r.deck.shift()
      r.attempt={}
    }
    const previous=r.hole
    r.hole=r.holes.get(r.target)
    if(previous===r.hole && state.animate) {
      r.hole.firstChild.animate([{translate:'0 22%'},{translate:'0 0'}],{duration:190})
    }
    r.hole.classList.remove('caught')
    r.hole.classList.add('up')
    audio.cue('moleUp')
    const base=[0,3600,2200][r.d]
    r.duration=r.pace?r.pace.duration(base):base+r.extra
    r.remaining=r.duration
    $('#mission').textContent='地鼠冒头啦！按 '+r.target
    r.hole.style.setProperty('--time',1)
  }
  const mole = {
    hintKey:r=>r.target,
    init(r) {
      r.extra=0
      r.deck=[]
      r.holes=new Map()
      const garden=document.createElement('div')
      $('.play-space').replaceChildren(garden)
      prepare(r)
      const lines=r.queue?rows:r.keys?['1234567890',rows[0],rows[1]+';',rows[2]+',./']
        .map(line=>[...line].filter(k=>r.keys.includes(k)).join('')).filter(Boolean)
        :r.d===2?rows:[pools[r.d]]
      garden.className='moleGarden tier'+r.d
      if(r.bank) {
        garden.classList.add('practiceHoles')
        garden.style.setProperty('--lines',lines.length)
        garden.style.setProperty('--widest',Math.max(4,...lines.map(s=>s.length)))
      }
      for(const line of lines) {
        const row=document.createElement('div')
        garden.append(row)
        for(const k of line) {
          const hole=document.createElement('div')
          hole.className='burrow'
          hole.innerHTML='<i></i><b></b>'
          hole.lastChild.textContent=k
          row.append(hole)
          r.holes.set(k,hole)
        }
      }
      emerge(r)
    },
    key(c,r,record) {
      record(c,r.target,r.queue?.[r.progress],r.offset)
      if (c!==r.target) {
        audio.cue('moleMiss')
        return miss('看冒头的地鼠，下方的键是 '+r.target+'。')
      }
      if(advance(r)) r.attempt={}
      good(10+(r.duration?Math.round(5*r.remaining/r.duration):0),'moleHit')
      r.extra=Math.max(0,r.extra-250)
      r.hole.classList.remove('up')
      r.hole.classList.add('caught')
      if(r.progress<r.goal) emerge(r)
    },
    tick(r,dt) {
      if (!r.d) return
      r.remaining-=dt
      if (r.remaining>0) {
        r.hole.style.setProperty('--time',r.remaining/r.duration)
        return
      }
      r.hole.classList.remove('up')
      // Revisit skipped letters before starting another pass through the keyboard.
      if(!r.queue) r.deck.push(r.target)
      if(r.pace) {
        r.lastTimeout=performance.now()-r.origin
        r.pace.timeout()
      } else r.extra=Math.min(2000,r.extra+500)
      GameCoach.timeout()
      miss('慢一点也没关系，下一只会多等一会儿。')
      emerge(r)
      return true
    }
  }
  ArcadeCatalog.register({
    art:'mole',bank:true,wordGoals,name:'键盘打地鼠',background,trim:'#19634e',play:mole,unit:'只地鼠',verb:'找到了',
    line:'按地鼠下方的字母，试试不用低头看键盘！',
    goals:[12,18,26],modes:['D F J K · 地鼠会等你','中排 9 键 · 反应练习','三排 26 个字母']
  })
}
