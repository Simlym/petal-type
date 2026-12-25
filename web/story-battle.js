// Board coordinates are in tiles. Simulation time advances in 50 ms steps.
window.StoryBattle = (() => {
  const seeds = [
    ['阳光雏菊',50,1,'每 8 秒产 25 阳光'],
    ['豆豆苗',100,1,'持续攻击前方小虫'],
    ['栗子卫士',50,2,'挡住地面小虫'],
    ['冰晶花',150,3,'攻击并减速'],
    ['爆爆果',150,5,'立即炸开周围九格'],
    ['针刺球',125,7,'穿透整排，可击中飞蜂'],
    ['瞌睡菇',75,11,'每 4 秒催眠一只地面小虫 2 秒'],
    ['双生玫瑰',200,15,'同时攻击本行和相邻行各一个目标'],
    ['水晶莲',100,21,'水陆两用，发射水珠并修复相邻植物']
  ]
  const pests = ['毛毛虫','大蜗牛','铁甲虫','跳跳虫','飞行蜂','甲虫王','闪光蛾','飞蛾女王','横行蟹','潮汐蟹王','冰晶鹿王','熔岩龙王','彩虹蝶后']
  const bosses = [5,7,9,10,11,12]
  const chapters = ['阳光草坪','月光花园','荷塘小岛','冰雪森林','火山山谷','彩虹城堡']
  const upgrades = [
    ['金色晨露','立即获得 180 阳光'],
    ['叶片护盾','所有在场植物回复满血并增加 6 点生命上限'],
    ['爱心果','恢复一颗心，满心时增加一颗，最多五颗'],
    ['花粉加速','本局植物行动速度提高 20%'],
    ['丰收','本局每次拼完目标额外获得 5 阳光'],
    ['冰凉微风','本局小虫移动速度降低 15%']
  ]
  // Hex digits index pests in spawn order. Each string is one wave.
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
    ['甲虫王来了','30214','41023','21342','50134'],
    ['蘑菇夜灯','100','1203','30120'],
    ['萤光小径','060','3160','21063'],
    ['月下花篱','1306','6023','06132'],
    ['星影池畔','4021','1463','43610'],
    ['玫瑰绽放','0060','16031','26120','62136'],
    ['银色露珠','4062','30261','40641','16423'],
    ['飞蛾舞会','6060','60613','42460','63626'],
    ['林间晚风','21236','40621','33640','12364'],
    ['月光守望','63420','12634','64412','326146'],
    ['飞蛾女王','61430','64312','06143','70163'],
    ['莲花渡口','010','3102','60231'],
    ['横行沙滩','080','8310','08132'],
    ['浅滩拾贝','0183','2081','81320','32480'],
    ['水边花圃','8610','18430','62183','80312'],
    ['螃蟹巡游','8080','12838','31380','82481'],
    ['涟漪回廊','46830','86321','42803','86413'],
    ['碧波竞速','38106','60843','83431','608438'],
    ['小岛集市','82314','43618','84820','688321'],
    ['潮水将至','23486','86123','43618','682431','384268'],
    ['潮汐蟹王','08241','68321','24836','61842','90318'],
    ['初雪松林','1010','2031','61230','20163'],
    ['雪花小路','6140','8132','36301','20463'],
    ['冰湖倒影','80321','21360','46312','02086'],
    ['雪松哨岗','21631','60843','61263','30218'],
    ['北风车站','41860','33208','81643','224316'],
    ['银白山坡','60863','16024','21863','643803'],
    ['冰凌长廊','21248','63412','48623','216238'],
    ['极光之夜','43608','82013','23461','60218','321046'],
    ['鹿角山口','84206','82146','30628','41468','206831'],
    ['冰晶鹿王','62310','31862','48120','36214','a6103'],
    ['火山入口','0320','61023','41362','32168'],
    ['暖石栈道','18603','43128','62103','31846'],
    ['流火溪谷','41126','68301','22460','36028'],
    ['赤红高地','31608','12348','46283','130628'],
    ['灰烬营地','42361','82104','28316','463820'],
    ['火花瀑布','86601','32186','02483','62481','304218'],
    ['熔岩迷宫','24168','41236','63823','48123','324168'],
    ['喷泉石桥','81263','33684','68412','13862','648231'],
    ['龙鳞洞穴','66281','24318','61846','38142','863124'],
    ['熔岩龙王','48123','62481','13826','28163','b3106'],
    ['彩虹阶梯','80431','12603','32804','42068'],
    ['宝石花园','36184','48601','63182','21486'],
    ['云朵门廊','18624','34620','28146','346182'],
    ['星光舞台','42863','68123','14632','81264','431628'],
    ['七彩喷泉','28163','10468','41682','63218','823461'],
    ['蝴蝶回廊','41368','48213','21864','64382','224863'],
    ['水晶塔楼','31628','68142','42836','63128','643821'],
    ['花冠大厅','32816','64328','46218','13286','486213'],
    ['云端钟楼','23186','44826','62318','28643','32168','126843'],
    ['彩虹蝶后','13682','48126','62318','86142','31268','c6184']
  ]
  function create(level, effect, endless=false, ranks=[]) {
    const [, ...waves] = levels[level-1]
    const plants = new Map(), bugs = []
    const chapter=Math.floor((level-1)/10)
    const b = {sun:chapter?400:300, hearts:3, wave:0, total:waves.length, time:0, plants, bugs, level,
      chapter,endless,cleared:0,choices:[],perks:[],water:tile=>chapter===2 && [1,3].includes(Math.floor(tile/9)) && tile%9>=2}
    // Chapter terrain changes only between waves. Existing plants survive lava.
    b.lava=tile=>chapter===4 && tile%9===2+(Math.floor(tile/9)+b.wave)%6
    b.prism=tile=>chapter===5 && tile%9===(Math.floor(tile/9)+b.wave)%5
    let frostAt=8
    function freeze(all) {
      const candidates=[...plants.values()].filter(p=>!p.frozen)
      if (!candidates.length) return
      for (const plant of all?candidates:[candidates[Math.floor(b.time)%candidates.length]]) plant.frozen=true
      effect('snow')
    }
    let queue, next, boost=0, chill=0, haste=1, bonus=0, speedFactor=1
    function offer() {
      const options=upgrades.map((_,i)=>i).filter(i=>i===0 || (i===2 ? b.hearts<5 : b.perks.filter(k=>k===i).length<3))
      if (options.length<3) options.push(...[1,4].filter(i=>!options.includes(i)))
      for (let i=0;i<3;i++) b.choices.push(options.splice(Math.floor(Math.random()*options.length),1)[0])
    }
    function choose(id) {
      if (!b.choices.includes(id)) return
      b.choices=[]
      b.perks.push(id)
      if (id===0) b.sun+=180
      if (id===1) plants.forEach(p=>{p.max+=6; p.hp=p.max})
      if (id===2) b.hearts++
      if (id===3) haste+=.2
      if (id===4) bonus+=5
      if (id===5) speedFactor-=.15
    }
    function prepare() {
      b.wave++
      let wave=waves[b.wave-1]
      if (endless) {
        const types='00123648'.slice(0,Math.min(8,b.wave+2))
        wave=Array.from({length:Math.min(12,3+Math.floor(b.wave/2))},()=>types[Math.floor(Math.random()*types.length)]).join('')
        if (b.wave%5===0) wave=bosses[(b.wave/5-1)%bosses.length].toString(16)+wave
      }
      queue = [...wave].map((id,i)=>({id:parseInt(id,16),row:(level+2*i+b.wave-1)%5}))
      b.rows = queue.map(q=>q.row)
      next = b.time+1
    }
    prepare()
    function plant(tile,id) {
      if (id===-1) {
        const p = plants.get(tile)
        if (!p) return '这里没有植物'
        b.sun += Math.floor(seeds[p.id][1]*(b.time ? .5 : 1))
        plants.delete(tile)
        return
      }
      if (plants.has(tile)) return '这里已经有植物了'
      if (b.lava(tile)) return '这里有熔岩，请换一格'
      const rank=ranks[id]||0
      const [,cost,unlock] = seeds[id]
      if (!endless && level<unlock) return '种子还没解锁'
      if (cost>b.sun) return '打字收集更多阳光吧'
      const row=Math.floor(tile/9), x=tile%9+.5
      if (b.water(tile) && id!==8 && id!==4) return '水中请种水晶莲，左侧两列可种陆地植物'
      if (id===4) {
        if (!b.time) return '等小虫靠近再引爆吧'
        const targets=bugs.filter(m=>m.hp>0 && Math.abs(m.row-row)<=1 && Math.abs(m.x-x)<=1.5)
        if (!targets.length) return '请在小虫附近使用'
        targets.forEach(m=>m.hp-=12+rank*2)
        effect('burst',{x,row})
      } else {
        const hp=(id===2?28:6)+rank*2
        plants.set(tile,{id,rank,tile,x,row,hp,max:hp,cool:id===0?8:0})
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
      for (const p of plants.values()) p.frozen=false
      b.sun+=bonus+10*Math.min(length,10)
      const target=bugs.find(m=>m.hp>0 && m.charge) || bugs.find(m=>m.hp>0)
      if (target) {
        target.hp-=Math.min(length,5)
        target.charge=0
        effect('hit',target)
      }
    }
    function step() {
      if (b.choices.length) return 'choice'
      b.time+=.05
      if (chapter===3 && b.time>=frostAt) {
        freeze(false)
        frostAt+=9
      }
      if (queue.length && b.time>=next) {
        const {id,row}=queue.shift()
        const hp=Math.ceil([6,13,17,8,7,60,9,72,14,92,98,108,120][id]*(endless?1+.09*(b.wave-1):1))
        bugs.push({id,row,x:8.95,hp,max:hp,slow:0,attack:0,sleep:0,alarm:b.time+6})
        next=b.time+(endless ? Math.max(.65,2.5-b.wave*.09) : Math.max(1.5,3-level*.15))
      }
      bugs.sort((a,c)=>a.x-c.x)
      for (const p of plants.values()) {
        if (p.id===2 || p.frozen) continue
        p.cool-=haste*(b.prism(p.tile)?1.6:1)*(boost>b.time ? .1 : .05)
        if (p.cool>0) continue
        if (!p.id) {
          b.sun+=chapter===1 ? 15 : 25
          p.cool=8
          effect('sun',p)
          continue
        }
        if (p.id===8 && (!p.heal || b.time>=p.heal)) {
          for (const other of plants.values()) {
            if (other!==p && Math.abs(other.x-p.x)<=1 && Math.abs(other.row-p.row)<=1)
              other.hp=Math.min(other.max,other.hp+1)
          }
          p.heal=b.time+4
        }
        let direct=false, side=false
        for (const m of bugs) {
          const same=m.row===p.row
          if (m.hp<=0 || m.x<p.x-.5 || (m.id===4 && p.id!==5)) continue
          if (!same && (p.id!==7 || Math.abs(m.row-p.row)>1 || side)) continue
          if (same && direct && p.id!==5) continue
          if (p.id===3) m.slow=b.time+2
          if (p.id===6) m.sleep=b.time+2
          m.hp-=[1,7,8].includes(p.id)?2:1
          p.cool=p.id===6?4:1
          effect('shot',p,m)
          if (same) direct=true
          else side=true
          if (p.id!==5 && (p.id!==7 || (direct && side))) break
        }
      }
      for (const m of bugs) {
        if (m.hp<=0) continue
        m.prevX=m.x
        if (m.sleep>b.time) {
          if (m.charge) m.charge+=.05
          m.alarm+=.05
          continue
        }
        if (m.id===8 && m.x<5 && !m.switched) {
          m.row+=m.row===4?-1:1
          m.switched=true
          effect('jump',m)
        }
        if (bosses.includes(m.id) && m.x>2 && b.time>=m.alarm) {
          m.charge=b.time+5
          m.alarm=b.time+12
        }
        if (m.charge) {
          if (b.time<m.charge) continue
          if (m.id===5) m.x-=1.5
          if (m.id===7) b.sun=Math.max(0,b.sun-100)
          if (m.id===9) plants.forEach((p,tile)=>{
            p.hp-=3
            if (p.hp<=0) plants.delete(tile)
          })
          if (m.id===10) freeze(true)
          if (m.id===11) plants.forEach((p,tile)=>{
            if (p.row===m.row && (p.hp-=6)<=0) plants.delete(tile)
          })
          if (m.id===12) {
            m.hp=Math.min(m.max,m.hp+15)
            m.row=(m.row+2)%5
          }
          effect('special',m)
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
            p.hp-=bosses.includes(m.id)?5:2
            effect('bite',m)
            m.attack=b.time+.9
            if (p.hp<=0) plants.delete(tile)
          }
        } else {
          const speed=m.id===6 && m.x<4.5 ? .72 : [.39,.28,.36,.52,.57,.32,.48,.29,.42,.26,.25,.24,.23][m.id]
          m.x-=speed*speedFactor*.05*(Math.max(chill,m.slow)>b.time ? .5 : 1)
        }
        if (m.x<0) {
          b.hearts=Math.max(0,b.hearts-(bosses.includes(m.id)?b.hearts:1))
          m.hp=0
          effect('leak',m)
        }
      }
      for (let i=bugs.length-1;i>=0;i--) if (bugs[i].hp<=0) bugs.splice(i,1)
      b.buff=chill>b.time?'冰冻':boost>b.time?'加速':''
      if (!b.hearts) return 'lost'
      if (!queue.length && !bugs.length) {
        b.cleared=b.wave
        if (!endless && b.wave===waves.length) return 'won'
        b.sun+=50
        prepare()
        next+=3
        effect('wave')
        if ((endless || chapter>0) && b.cleared%2===0) {
          offer()
          return 'choice'
        }
      }
    }
    return Object.assign(b,{step,plant,type,choose})
  }
  return {create,seeds,pests,levels,chapters,bosses,upgrades}
})()
