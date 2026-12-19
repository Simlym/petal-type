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
  const list=[
    {title:'校园小店',caption:'为同学打包文具和点心',icon:'🛍️',words:names(goods),start:shop}
  ]
  return {list}
})()
