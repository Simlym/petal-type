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
  // A swap can only affect future cards within the current pass through
  // the deck. Never reorder an imported passage or repeat a boundary card.
  function adjustNext(bank,queue,index,level) {
    if(!level || bank.ordered || index>=queue.length-1) return
    const size=bank.items.length
    const end=Math.min(index+1+Math.abs(level)*2,queue.length,index+size-index%size)
    function cost(item) {
      if(bank.subject!=='letters') return item.keys.length
      return keySets.home.includes(item.keys)?0:keySets.middle.includes(item.keys)?1:2
    }
    let best=index
    for(let i=index+1;i<end;i++) {
      if(queue[i]===queue[index-1] || queue[index]===queue[i+1]) continue
      if((cost(queue[i])-cost(queue[best]))*level>0) best=i
    }
    if(best!==index) [queue[index],queue[best]]=[queue[best],queue[index]]
  }
  const labels={classic:'经典玩法',smart:'智能推荐',weak:'易错按键',review:'错词复习',
    home:'定位 F J',middle:'中排字母',letters:'全部字母',symbols:'数字标点',
    en:'英语教材',zh:'中文拼音',sounds:'易混拼音',names:'同学姓名',custom:'我的词库'}
  const textbook=lang=>lang==='zh'?SchoolChinese:SchoolEnglish
  const books=lang=>[...new Set(textbook(lang).map(w=>w.book))]
  const units=(lang,book)=>[...new Set(textbook(lang).filter(w=>w.book===book).map(w=>w.unit))]
  const contrasts={in:'in / ing',en:'en / eng',an:'an / ang'}
  function choice() {
    const s=state.arcadeBank
    const source=typeof s?.source==='string' && Object.hasOwn(labels,s.source)?s.source:'classic'
    const book=books('zh').includes(s?.book)?s.book:School.book()
    return {source,art:s?.art,book,adaptive:s?.adaptive!==false,
      unit:['zh','en'].includes(source) && units(source,book).includes(s?.unit)?s.unit:'',
      lang:['zh','en'].includes(s?.lang)?s.lang:School.subject(),
      pair:typeof s?.pair==='string' && Object.hasOwn(contrasts,s.pair)?s.pair:'in',
      list:typeof s?.list==='string'?s.list:Materials.lists()[0]?.id || ''}
  }
  function names() {
    try {
      const {students}=Classroom.playerRoster(Profiles.store.getItem('petalType.classroom.v1'))
      return students.map(p=>{
        const parts=Classroom.syllables(p)
        return {text:p.name,keys:parts.join('').toUpperCase(),pinyin:parts.join(' ')}
      })
    } catch {return []}
  }
  function review(lang,includeDue) {
    const seen=new Set()
    return School.bank(lang).filter(item=>{
      const id=lang==='en'?item.keys:item.text+'/'+item.keys
      if(seen.has(id) || !(includeDue?Learning.wordPriority(item)>0:Learning.hasMistake(item))) return false
      seen.add(id)
      return true
    })
  }
  function resolve({source,book,unit,lang,pair,list},d=0) {
    if(Object.hasOwn(keySets,source)) return keyboard(source)
    const words=(subject,items,empty,ordered=false)=>({source,subject,items,empty,ordered})
    switch(source) {
      case 'en': case 'zh':
        return words(source,textbook(source).filter(w=>w.book===book && (!unit || w.unit===unit)),'本组暂无内容，请换一组。')
      case 'sounds':
        return words('zh',SchoolChinese.filter(w=>w.pinyin.split(/[\s']+/).some(s=>{
          const sound=s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
          return sound.endsWith(pair) || sound.endsWith(pair+'g')
        })),'暂无这组拼音。')
      case 'names':
        return words('zh',names(),'请先在校园的花名册里添加同学和拼音。')
      case 'custom': {
        const l=Materials.lists().find(l=>l.id===list)
        return l?words(l.subject,Materials.words(l),'',l.ordered):words('en',[],'请先新建或选择一个词库。')
      }
      case 'review':
        return words(lang,review(lang,false),'这个语种暂时没有错词，试试其他题库吧！')
      case 'smart': case 'weak': {
        const keys=[...keySets.letters+keySets.symbols]
        if(source==='weak') return {...keyboard(source,keys.filter(k=>Learning.hasMistake(k))),empty:'暂时没有易错按键，试试中排字母吧！'}
        for(const subject of [lang,lang==='en'?'zh':'en']) {
          const items=review(subject,true)
          if(items.length) return words(subject,items)
        }
        const focus=keys.filter(k=>Learning.keyScore(k)>0)
        return keyboard(source,focus.length?focus:[keySets.home,keySets.middle,keySets.letters][d])
      }
      default: return null
    }
  }
  function preview(bank) {
    if(!bank.items.length) return bank.empty
    if(bank.subject==='letters') return bank.items.map(item=>item.keys).join('  ')
    return (bank.ordered?'按顺序 · ':'')+bank.items.length+' 项 · '+
      bank.items.slice(0,3).map(w=>w.text+' '+(w.pinyin || w.word)).join('　')
  }
  function showKeys(box,item,offset) {
    const breaks=new Set()
    let pos=0
    for(const s of item.pinyin?.split(/[\s']+/) || []) {
      pos+=s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').length
      breaks.add(pos)
    }
    box.replaceChildren(...[...item.keys].map((key,i)=>{
      const b=document.createElement('b')
      b.className=i<offset?'sent':i===offset?'needed':''
      if(breaks.has(i)) b.classList.add('syllableStart')
      if(key===' ') b.classList.add('space')
      b.textContent=key===' '?'空格':key
      return b
    }))
  }
  return {shuffle,mail,keySets,keyboard,draw,adjustNext,choice,resolve,labels,preview,books,units,contrasts,showKeys}
})()
