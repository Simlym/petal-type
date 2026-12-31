'use strict'
// Resolve a bank once per round. Items follow the School/Learning word shape.
// Single-key drills have no word identity and never create vocabulary records.
const GameBank = (() => {
  const shuffle = source => {
    const deck = [...source]
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i+1))
      ;[deck[i],deck[j]] = [deck[j],deck[i]]
    }
    return deck
  }
  const lettersToDeliver = [
    'CAT猫 DOG狗 SUN太阳 RED红色 BOX盒子 BEE蜜蜂 TEA茶 EGG鸡蛋 KEY钥匙 SKY天空 MOON月亮 FISH鱼 BOOK书 MILK牛奶 DUCK鸭子 CAKE蛋糕 TREE树 BIRD小鸟 KITE风筝 STAR星星 FROG青蛙 LION狮子 SNOW雪 BLUE蓝色 WISH愿望 PLAY玩',
    'HUA花 CAO草 SHUI水 XIAOMAO小猫 HUADUO花朵 SHUGUO蔬果 TIANKONG天空 FENG风 XINGXING星星 PINGGUO苹果 HUOCHE火车 MIANBAO面包 CAIHONG彩虹 XUEHUA雪花 HEYE荷叶 XIAONIAO小鸟 TAIYANG太阳 YUELIANG月亮 XIAOYU小鱼 SHULIN树林 HULI狐狸 XIAOTU小兔 HAIYANG海洋 FANGZI房子 HUAER花儿 FENGZHENG风筝',
    'BLUE_SKY蓝天 RED_ROSE红玫瑰 I_CAN_RUN我会跑 MY_PET我的宠物 LITTLE_CAT小猫 OPEN_IT打开它 GREEN_TEA绿茶 WHITE_SNOW白雪 GOOD_DAY美好的一天 HAVE_FUN玩得开心 LET_US_GO我们走吧 PINK_HAT粉色帽子 FLY_HIGH高高飞 UP_AND_DOWN上上下下 HAPPY_DOG快乐的小狗 HELLO_MOM妈妈好 SWIM_FAST游得快 ICE_CREAM冰淇淋 GOOD_LUCK祝你好运 I_LIKE_YOU我喜欢你 MAKE_A_WISH许个愿 SING_A_SONG唱首歌 AT_HOME在家里 MY_FRIEND我的朋友'
  ].map(bank => bank.split(' ').map(item => {
    const [,word,meaning] = item.match(/^([A-Z_]+)(.+)$/)
    return {keys:word.replaceAll('_',' '), text:meaning}
  }))
  function mail(d) {
    const items=lettersToDeliver[d].map(item=>{
      if(d!==1) return item
      const py=pinyinPro.pinyin(item.text,{toneType:'none'})
      return {...item,pinyin:py.replaceAll(' ','').toUpperCase()===item.keys?py:item.keys}
    })
    return {subject:d===1?'zh':'en',items}
  }
  const keySets={home:'FJ',middle:'ASDFGHJKL',letters:'ABCDEFGHIJKLMNOPQRSTUVWXYZ',symbols:'1234567890;,./'}
  function keyboard(source,keys=keySets[source]) {
    return {source,subject:'letters',items:[...keys].map(keys=>({keys,text:'按键练习'}))}
  }
  function draw(bank,count) {
    const {items,ordered,subject}=bank
    if(!items.length) return []
    const score=subject==='letters'?item=>Learning.keyScore(item.keys):Learning.wordScore
    const result=[]
    while(result.length<count) {
      const batch=ordered?items:Learning.prefer(shuffle(items),score,2)
      if(!ordered && batch.length>1 && batch[0]===result.at(-1)) batch.push(batch.shift())
      result.push(...batch.slice(0,count-result.length))
    }
    return result
  }
  const labels={classic:'经典玩法',home:'定位 F J',middle:'中排字母',letters:'全部字母',symbols:'数字标点'}
  function choice() {
    const s=state.arcadeBank
    return {source:Object.hasOwn(labels,s?.source)?s.source:'classic',art:s?.art}
  }
  function resolve({source}) {
    return Object.hasOwn(keySets,source)?keyboard(source):null
  }
  function preview(bank) {
    return bank.items.map(item=>item.keys).join('  ')
  }
  return {shuffle,mail,keySets,keyboard,draw,choice,resolve,labels,preview}
})()
