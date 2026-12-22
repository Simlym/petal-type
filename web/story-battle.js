// Board coordinates are in tiles. Simulation time advances in 50 ms steps.
window.StoryBattle = (() => {
  const seeds = [
    ['阳光雏菊',50,1,'每 8 秒产 25 阳光'],
    ['豆豆苗',100,1,'持续攻击前方小虫'],
    ['栗子卫士',50,2,'挡住地面小虫'],
    ['冰晶花',150,3,'攻击并减速'],
    ['爆爆果',150,5,'立即炸开周围九格'],
    ['针刺球',125,7,'穿透整排，可击中飞蜂']
  ]
  const pests = ['毛毛虫','大蜗牛','铁甲虫','跳跳虫','飞行蜂','甲虫王']
  // Each string is a wave in spawn order, indexed into pests.
  const levels = [
    ['初见花田','00','000'],
    ['蜗牛小径','001','010'],
    ['露珠清晨','010','1001','101'],
    ['蓝甲来袭','020','0120','2010'],
    ['果香满园','1000','2200','01210'],
    ['蹦跳草丛','0301','2030','31023'],
    ['蜂鸣午后','0401','2403','40321'],
    ['晚风巡游','10234','34012','42403'],
    ['守卫花篱','24130','32341','40423','21243'],
    ['甲虫王来了','30214','41023','21342','50134']
  ]
  function create(level, effect) {
    const [, ...waves] = levels[level-1]
    const plants = new Map(), bugs = []
    const b = {sun:300, hearts:3, wave:0, total:waves.length, time:0, plants, bugs, level}
    let queue, next, boost=0, chill=0
    function prepare() {
      queue = [...waves[b.wave++]].map((id,i)=>({id:+id,row:(level+2*i+b.wave-1)%5}))
      b.rows = queue.map(q=>q.row)
      next = b.time+1
    }
    prepare()
    function plant(tile,id) {
      if (id===6) {
        const p = plants.get(tile)
        if (!p) return '这里没有植物'
        b.sun += Math.floor(seeds[p.id][1]*(b.time ? .5 : 1))
        plants.delete(tile)
        return
      }
      if (plants.has(tile)) return '这里已经有植物了'
      const [,cost,unlock] = seeds[id]
      if (level<unlock) return '种子还没解锁'
      if (cost>b.sun) return '打字收集更多阳光吧'
      const row=Math.floor(tile/9), x=tile%9+.5
      if (id===4) {
        if (!b.time) return '等小虫靠近再引爆吧'
        const targets=bugs.filter(m=>m.hp>0 && Math.abs(m.row-row)<=1 && Math.abs(m.x-x)<=1.5)
        if (!targets.length) return '请在小虫附近使用'
        targets.forEach(m=>m.hp-=12)
        effect('burst',{x,row})
      } else {
        const hp=id===2?28:6
        plants.set(tile,{id,x,row,hp,max:hp,cool:id===0?8:0})
      }
      b.sun-=cost
    }
    function type(streak,length) {
      if (streak%5===0) b.sun+=15
      if (streak%30===0) {
        bugs.forEach(m=>m.hp-=5)
        effect('rain')
      } else if (streak%30===20) chill=b.time+5
      else if (streak%30===10) boost=b.time+5
      if (!length) return
      b.sun+=10*Math.min(length,10)
      const target=bugs.find(m=>m.charge) || bugs.find(m=>m.hp>0)
      if (target) {
        target.hp-=Math.min(length,5)
        target.charge=0
        effect('hit',target)
      }
    }
    function step() {
      b.time+=.05
      if (queue.length && b.time>=next) {
        const {id,row}=queue.shift()
        const hp=[6,13,17,8,7,60][id]
        bugs.push({id,row,x:8.95,hp,max:hp,slow:0,attack:0,alarm:b.time+6})
        next=b.time+Math.max(1.5,3-level*.15)
      }
      bugs.sort((a,c)=>a.x-c.x)
      for (const p of plants.values()) {
        if (p.id===2) continue
        p.cool-=boost>b.time ? .1 : .05
        if (p.cool>0) continue
        if (!p.id) {
          b.sun+=25
          p.cool=8
          effect('sun',p)
          continue
        }
        for (const m of bugs) {
          if (m.hp<=0 || m.row!==p.row || m.x<p.x-.5 || (m.id===4 && p.id!==5)) continue
          if (p.id===3) m.slow=b.time+2
          m.hp-=p.id===1?2:1
          p.cool=1
          effect('shot',p,m)
          if (p.id!==5) break
        }
      }
      for (const m of bugs) {
        if (m.hp<=0) continue
        if (m.id===5 && m.x>2 && b.time>=m.alarm) {
          m.charge=b.time+5
          m.alarm=b.time+12
        }
        if (m.charge) {
          if (b.time<m.charge) continue
          m.x-=1.5
          m.charge=0
        }
        const tile=m.row*9+Math.floor(m.x)
        const p=plants.get(tile)
        if (p && m.id!==4) {
          if (m.id===3 && !m.jumped) {
            m.jumped=true
            m.x-=1
            effect('jump',m)
          } else if (b.time>=m.attack) {
            p.hp-=m.id===5?5:2
            m.attack=b.time+.9
            if (p.hp<=0) plants.delete(tile)
          }
        } else {
          const speed=[.39,.28,.36,.52,.57,.32][m.id]
          m.x-=speed*.05*(Math.max(chill,m.slow)>b.time ? .5 : 1)
        }
        if (m.x<0) {
          b.hearts=Math.max(0,b.hearts-(m.id===5?3:1))
          m.hp=0
          effect('leak',m)
        }
      }
      for (let i=bugs.length-1;i>=0;i--) if (bugs[i].hp<=0) bugs.splice(i,1)
      b.buff=chill>b.time?'冰冻':boost>b.time?'加速':''
      if (!b.hearts) return 'lost'
      if (!queue.length && !bugs.length) {
        if (b.wave===waves.length) return 'won'
        b.sun+=50
        prepare()
        next+=3
        effect('wave')
      }
    }
    return Object.assign(b,{step,plant,type})
  }
  return {create,seeds,pests,levels}
})()
