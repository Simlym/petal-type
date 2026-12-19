'use strict'
// Each outing supplies a fresh round. Classroom owns the keyboard, timing and saves.
const Outings = (() => {
  const goods=[
    ['铅笔','✏️'],['尺子','📏'],['笔记本','📓'],['彩笔','🖍️'],['剪刀','✂️'],['画笔','🖌️'],
    ['牛奶','🥛'],['面包','🍞'],['苹果','🍎'],['饼干','🍪'],['香蕉','🍌'],['果汁','🧃']
  ]
  const names=list=>list.map(([name])=>name)
  function shop({log,num,shuffle,students,item,esc}) {
    const customers=shuffle(students.slice())
    const orders=[goods.slice(0,6),goods.slice(6),goods].map((stock,i)=>({
      who:customers[i%customers.length], goods:shuffle(stock.slice()).slice(0,2)
    }))
    const level=()=>1+Number(log.sales>=3)+Number(log.sales>=9)
    log.sales=num(log.sales)
    const start=level()
    return {
      queue:customers.length?orders.flatMap(order=>names(order.goods).map(item)):[],
      draw(i) {
        const {who,goods}=orders[Math.floor(i/2)]
        return `<div class="awning"></div>
          <div class="lifePerson">${Characters.draw(who,true)}</div>
          <div class="shopSlip"><small>第 ${Math.floor(i/2)+1} 单　·　${esc(who.name)}</small>
            <strong>我想买${names(goods).join('和')}。</strong>
            <div class="itemRow">${goods.map(([name,icon],j)=>`<div class="${j===i%2?'picked':j<i%2?'packed':''}"><span>${icon}</span>${name}</div>`).join('')}</div>
          </div>
          <div class="shopDesk"><b>${['','实习店员','小小店长','明星店长'][level()]}　·　已送出 ${log.sales} 单</b>
            <div class="paperBag"><span>${i%2?goods[0][1]:''}</span>花瓣小店</div></div>`
      },
      success(i) {
        if(state.animate) {
          const icon=$('.picked span'), from=icon.getBoundingClientRect(), to=$('.paperBag').getBoundingClientRect()
          const x=to.left+to.width/2-from.left-from.width/2
          const y=to.top-from.top
          icon.animate([{}, {transform:`translate(${x*.55}px,-4vh) rotate(18deg)`},
            {transform:`translate(${x}px,${y}px) scale(.4)`,opacity:0}],{duration:760,easing:'ease-in-out',fill:'forwards'})
        }
        if(i%2===0) return '装进小袋子啦！'
        log.sales++
        $('.shopSlip strong').textContent='谢谢你！下次再来。'
        return '订单完成！'
      },
      result:()=>level()>start?'升级啦！累计送出 '+log.sales+' 单':'今天送出 3 袋商品！'
    }
  }
  const menu=[
    [['米饭','🍚'],['面条','🍜'],['玉米','🌽'],['饺子','🥟']],
    [['鸡腿','🍗'],['煎蛋','🍳'],['豆腐','🍲'],['虾仁','🍤']],
    [['西兰花','🥦'],['胡萝卜','🥕'],['青菜','🥬'],['黄瓜','🥒']],
    [['西瓜','🍉'],['梨子','🍐'],['葡萄','🍇'],['橙子','🍊']]
  ]
  function lunch({log,num,choose,students,item,esc}) {
    const dishes=menu.map(choose)
    const friend=choose(students)
    const who=friend?esc(friend.name):'花花'
    const labels=['主食','蛋白质','蔬菜','水果']
    return {
      queue:[...names(dishes),'谢谢您'].map(item),
      draw(i) {
        return `<div class="lifePerson">${friend?Characters.draw(friend,true):'<img src="cat.svg" alt="花花">'}</div>
          <div class="lunchSlip"><small>${who} 的午餐</small>
          <strong>${i<4?'请给我一份'+dishes[i][0]+'。':'接过餐盘，和食堂阿姨说声谢谢吧！'}</strong>
          <div class="tray">${dishes.map(([name,icon],j)=>`<div class="${j===i?'serving':''}">
            <span>${j<=i?icon:'·'}</span>${j<=i?name:labels[j]}</div>`).join('')}</div></div>`
      },
      success(i) {
        if(i<4) return labels[i]+'上盘了！'
        log.meals=num(log.meals)+1
        $('.lunchSlip strong').textContent='不客气，慢慢吃！'
        return '开饭啦！'
      },
      result:()=>'午餐配好啦！累计送出 '+log.meals+' 份'
    }
  }
  const list=[
    {title:'校园小店',caption:'为同学打包文具和点心',icon:'🛍️',words:names(goods),start:shop},
    {title:'快乐食堂',caption:'配好午餐，记得说谢谢',icon:'🍱',words:[...names(menu.flat()),'谢谢您'],start:lunch}
  ]
  return {list}
})()
