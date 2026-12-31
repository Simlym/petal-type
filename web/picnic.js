'use strict'
function registerPicnicGames({good,miss,shuffle}) {
  const rows = ['QWERTYUIOP','ASDFGHJKL','ZXCVBNM']
  const pools = ['DFJK',rows[1],rows.join('')]
  const fruit = ['apple','orange','grapes','pear','berry']
  const background = 'art/picnic.webp'
  const drawKeys = d => Learning.prefer(shuffle(pools[d]),Learning.keyScore,2)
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
    const keys=drawKeys(r.d)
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
    $('#mission').textContent='选一组相连的水果，按它的字母'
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
    if (r.chain===1) good(points)
    else {
      r.score+=points
      audio.hit(r.streak+r.chain)
    }
    $('#mission').textContent=(r.chain>1?r.chain+' 重连锁！':'摘到 '+cells.length+' 颗果子')+'　+'+points+' 分'
    r.wait=175
  }
  const harvest = {
    init(r) {
      r.cols=6+r.d
      r.height=r.d===2?6:5
      r.cells=[]
      $('.play-space').innerHTML='<div class="fruitFrame"><div class="fruitTray"></div></div>'
      r.tray=$('.fruitTray')
      r.tray.parentElement.style.setProperty('--cols',r.cols)
      r.tray.parentElement.style.setProperty('--rows',r.height)
      drop(r,[])
      showChoices(r,clusters(r))
    },
    key(c,r,record) {
      const group=r.choices.get(c)
      record(c,group?c:null)
      if (!group) return miss('找一找，按水果上亮着的字母。')
      r.progress++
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
    art:'fruit',name:'水果消消乐',background,trim:'#ad3843',play:harvest,unit:'组',verb:'摘到了',
    line:'落下后新连成 4 颗就会自动消除，最多 3 重连锁！',
    goals:[10,16,22],modes:['定位 4 键 · 摘 10 组','中排字母 · 摘 16 组','26 个字母 · 摘 22 组']
  })

  function emerge(r) {
    if (!r.deck.length) {
      r.deck=drawKeys(r.d)
      if (r.deck[0]===r.target) r.deck.push(r.deck.shift())
    }
    r.target=r.deck.shift()
    r.attempt={}
    r.hole=r.holes.get(r.target)
    r.hole.classList.remove('caught')
    r.hole.classList.add('up')
    r.duration=[0,3600,2200][r.d]+r.extra
    r.remaining=r.duration
    $('#mission').textContent='地鼠冒头啦！按 '+r.target
    r.hole.style.setProperty('--time',1)
  }
  const mole = {
    init(r) {
      r.extra=0
      r.deck=[]
      r.holes=new Map()
      const lines=r.d===2?rows:[pools[r.d]]
      $('.play-space').innerHTML='<div class="moleGarden tier'+r.d+'">'+lines.map(line=>
        '<div>'+[...line].map(k=>'<div class="burrow"><i></i><b>'+k+'</b></div>').join('')+'</div>'
      ).join('')+'</div>'
      for (const el of document.querySelectorAll('.burrow')) r.holes.set(el.textContent,el)
      emerge(r)
    },
    key(c,r,record) {
      record(c,r.target)
      if (c!==r.target) return miss('看冒头的地鼠，下方的字母是 '+r.target+'。')
      r.progress++
      good(10+(r.duration?Math.round(5*r.remaining/r.duration):0))
      r.extra=Math.max(0,r.extra-250)
      r.hole.classList.remove('up')
      r.hole.classList.add('caught')
      emerge(r)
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
      r.deck.push(r.target)
      r.extra=Math.min(2000,r.extra+500)
      miss('慢一点也没关系，下一只会多等一会儿。')
      emerge(r)
      return true
    }
  }
  ArcadeCatalog.register({
    art:'mole',name:'键盘打地鼠',background,trim:'#19634e',play:mole,unit:'只地鼠',verb:'找到了',
    line:'按地鼠下方的字母，试试不用低头看键盘！',
    goals:[12,18,26],modes:['D F J K · 地鼠会等你','中排 9 键 · 反应练习','三排 26 个字母']
  })
}
