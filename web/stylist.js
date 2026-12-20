'use strict'
// Saved looks contain clothing only. Keep the existing numeric wardrobe IDs.
const Stylist=(()=>{
  const options={
    cut:['经典校服','水手服','连帽衫','爱心条纹','牛仔背带','运动外套','小熊衫','菱格背心','星星队服','牛仔外套','音乐衫','小兔衫','樱花水手','草莓泡袖','活力连帽'],
    outfit:['藏青','薄荷绿','草莓粉','晴空蓝','柠檬黄','香芋紫','蜜橙','奶油白','青苹果','樱桃红'],
    bottom:['原搭配','百褶裙','短裤','长裤','同色裙','牛仔裤','运动裤','工装裤','花边裙','格子裙','樱花百褶','草莓花边','束脚裤'],
    trim:['原色','藏青','薄荷','草莓','晴空','柠檬','香芋','蜜橙','奶油','青果','樱桃'],
    shoes:['可可棕','米白','樱花粉','海蓝','松绿','橘黄','紫藤','红莓','黑色','湖蓝'],
    sole:['小皮鞋','运动鞋','雪地靴','搭扣鞋','兔兔鞋','高帮鞋','玛丽珍','草莓皮鞋','拼色跑鞋'],
    neck:['无','红领巾','围巾','大领结','金牌'],
    bag:['无','草莓包','柠檬包','天空包','薄荷包','香芋包','草莓果实'],
    clip:['无配饰','小花','星星','蝴蝶结','小皇冠','爱心','绿叶','小兔子','蝴蝶','樱花结','小草莓','棒球帽','玫瑰花冠','星月发梳','雪花头冠','蝶翼发夹'],
    dress:['换回分装',...Dresses.list.map(d=>d.name)]
  }
  const groups=[
    ['cut','上衣','outfit'],['bottom','裤裙','trim'],['sole','鞋袜','shoes'],
    ['clip','发饰'],['neck','领饰'],['bag','挎包']
  ]
  const keys=Object.keys(options)
  const dressGroups=[['dress','连衣裙'],...groups.slice(2)]
  const groupsFor=p=>Dresses.get(p.dress)?dressGroups:groups
  const dressKeys=['dress','sole','shoes','clip','neck','bag']
  const valid=(k,n)=>Number.isInteger(n)&&n>=0&&n<options[k].length
  const snapshot=p=>{
    const visible=Dresses.get(p.dress)?dressKeys:keys
    const items=Object.fromEntries(visible.map(k=>[k,valid(k,p[k])?p[k]:0]))
    if(items.dress)return items
    // Resolve automatic choices before sharing a look or changing its top.
    items.bottom=Characters.bottomFor(p)
    if(!items.trim) {
      if(items.bottom===4) items.trim=items.outfit+1
      else if(items.bottom!==5) items.trim=1
    }
    return items
  }
  const same=(a,b)=>keys.every(k=>a[k]===b[k])
  const readFavorites=list=>Array.isArray(list)?list.filter(x=>x&&
    (x.dress?dressKeys:keys).every(k=>valid(k,x[k]??(k==='dress'?0:null)))).map(snapshot):[]
  // Silhouettes belong to styles. Accent colors are chosen separately below.
  const styles=[
    {name:'学院',cut:[0,1,7,12],bottom:[1,2,3,9,10],sole:[0,3,6],clip:[1,2,3,9],neck:[1,3],bag:[3,4,5]},
    {name:'甜心',cut:[3,6,11,12,13],bottom:[1,4,8,10,11],sole:[3,4,6,7],clip:[1,3,4,5,7,9,10],neck:[3],bag:[1,5,6]},
    {name:'运动',cut:[2,5,8,14],bottom:[2,6,7,12],sole:[1,5,8],clip:[2,11],neck:[4],bag:[]},
    {name:'郊游',cut:[2,3,4,9,10],bottom:[2,4,5,7,8],sole:[1,3,5],clip:[1,2,6,8],neck:[],bag:[2,3,4]},
    {name:'暖冬',cut:[2,7,9,10,14],bottom:[3,5,9,12],sole:[2,5],clip:[2,4,7,9],neck:[2],bag:[1,3,5]},
    {name:'公主',dressOnly:true}
  ]
  // Each palette uses the top color index, lower trim index (one-based), and shoe index.
  const palettes=[
    {name:'樱花牛奶',styles:[0,1],outfit:[2,7],trim:[1,3,8],shoes:[0,1,2],clip:[1,3,5,7,9],neck:[],bag:[1]},
    {name:'海盐蓝',styles:[0,2,3],outfit:[0,3,7],trim:[1,4,8],shoes:[1,3,8],clip:[2,8],neck:[1,4],bag:[3]},
    {name:'薄荷苏打',styles:[2,3],outfit:[1,7],trim:[1,2,8],shoes:[1,4],clip:[6,11],neck:[4],bag:[4]},
    {name:'草莓奶油',styles:[0,1],outfit:[9,7],trim:[1,8,10],shoes:[0,1,7],clip:[3,5,7,10],neck:[1],bag:[1,6]},
    {name:'香芋星光',styles:[0,1,4],outfit:[5,7],trim:[1,6,8],shoes:[1,6],clip:[2,4,8],neck:[3],bag:[5]},
    {name:'蜂蜜柠檬',styles:[1,3,4],outfit:[4,7],trim:[1,5,8],shoes:[0,1,5],clip:[2,4,7],neck:[2],bag:[2]},
    {name:'蜜橙可可',styles:[2,3,4],outfit:[6,7],trim:[1,7,8],shoes:[0,1,5],clip:[2,7],neck:[2,4],bag:[2]},
    {name:'青苹果',styles:[2,3],outfit:[8,1,7],trim:[1,2,9],shoes:[1,4],clip:[6,11],neck:[],bag:[4]},
    {name:'晴空雪夜',styles:[0,2,4],outfit:[0,3,7],trim:[1,4,8],shoes:[0,1,9],clip:[2,8],neck:[2,4],bag:[3]}
  ]
  const pick=list=>list[Math.floor(Math.random()*list.length)]
  const accents=['clip','neck','bag']
  const neutral={outfit:[0,7],trim:[0,1,8],shoes:[0,1,8]}
  function mixDress(current,locks,styleIndex){
    const allowed=Dresses.list.filter((d,i)=>locks.has('dress')?i+1===current.dress:
      styleIndex===-1||d.styles.includes(styleIndex))
    if(!allowed.length||dressGroups.every(([k])=>locks.has(k)))return null
    const score=d=>Number(locks.has('sole')&&d.shoes.includes(current.shoes))+
      Number(locks.has('clip')&&d.clips.includes(current.clip))+
      Number(locks.has('bag')&&current.bag&&d.bags.includes(current.bag))
    const best=Math.max(...allowed.map(score))
    const fits=allowed.filter(d=>score(d)===best)
    const d=pick(fits)
    const choices={
      dress:allowed.map(x=>Dresses.list.indexOf(x)+1),
      sole:d.soles,shoes:d.shoes,clip:d.clips,neck:[0,3],bag:d.bags
    }
    const changes={}
    if(!locks.has('dress'))changes.dress=Dresses.list.indexOf(d)+1
    if(!locks.has('sole')){
      changes.sole=pick(d.soles)
      changes.shoes=pick(d.shoes)
    }
    if(!locks.has('clip'))changes.clip=pick(d.clips)
    if(!locks.has('neck'))changes.neck=0
    if(!locks.has('bag'))changes.bag=locks.has('neck')&&current.neck?0:pick(d.bags)
    if(same(current,{...current,...changes})){
      const k=['clip','shoes','bag','dress','neck'].find(key=>key in changes&&choices[key].some(v=>v!==current[key]))
      if(!k)return null
      changes[k]=pick(choices[k].filter(v=>v!==current[k]))
    }
    return {changes,name:Dresses.get(changes.dress??current.dress).theme}
  }
  function mix(person,locks,styleIndex=-1,dressPage=false){
    const current=snapshot(person)
    const princess=styles[styleIndex]?.dressOnly
    const separatesLocked=locks.has('cut')||locks.has('bottom')
    if(princess&&separatesLocked)return null
    const dressChance=styleIndex===1 ? .45 : .22
    if(locks.has('dress')||princess||(!separatesLocked&&styleIndex!==2&&
      (dressPage||Math.random()<dressChance)))return mixDress(current,locks,styleIndex)
    const free=groups.filter(([k])=>!locks.has(k))
    if(!free.length)return null
    // Score only locked pieces. With no locks every style has an equal chance.
    const pool=[]
    styles.forEach((style,i)=>{
      if(style.dressOnly)return
      if(styleIndex!==-1&&styleIndex!==i)return
      palettes.forEach(colors=>{
        // A locked color can carry over to another style (e.g. pink sportswear).
        let score=colors.styles.includes(i)?2:0
        for(const [k,,color] of groups){
          if(!locks.has(k)||(!color&&!current[k]))continue
          if(style[k].includes(current[k]))score+=color?4:2
          if(color&&!neutral[color].includes(current[color]))score+=colors[color].includes(current[color])?6:-3
          if(!color&&colors[k].includes(current[k]))score+=3
        }
        pool.push({style,colors,score})
      })
    })
    const best=Math.max(...pool.map(x=>x.score))
    const fits=pool.filter(x=>x.score===best)
    const style=pick([...new Set(fits.map(x=>x.style))])
    const {colors}=pick(fits.filter(x=>x.style===style))
    const result={...current}
    for(const [k,,color] of free){
      if(!color){result[k]=0;continue}
      result[k]=pick(style[k])
      result[color]=pick(colors[color])
    }
    if(!locks.has('cut')&&result.outfit===7&&Math.random()<.6)
      result.outfit=pick(colors.outfit.filter(n=>n!==7))
    // Reserve busy pieces for matching outfits and keep broad areas distinct.
    if(!locks.has('bottom')){
      if(result.cut===13&&style.bottom.includes(11)) result.bottom=11
      else if(result.bottom===11) result.bottom=8
      if(result.cut===4&&style.bottom.includes(5))result.bottom=5
      if(result.bottom===5)result.trim=0
      else if(result.bottom===11)result.trim=result.outfit+1
      else if(result.outfit+1===result.trim&&result.bottom!==4)
        result.trim=pick(colors.trim.filter(n=>n!==result.trim))
    }
    if(!locks.has('cut')&&locks.has('bottom')){
      if(result.bottom===11&&style.cut.includes(13)){
        result.cut=13
        result.outfit=result.trim-1
      }
      if(result.trim===result.outfit+1&&result.bottom!==11)
        result.outfit=pick(colors.outfit.filter(n=>n!==result.outfit))
    }
    const available=k=>{
      if(k==='neck'&&(result.bag||[1,12,13].includes(result.cut)))return []
      if(k==='bag'&&result.neck)return []
      return style[k].filter(n=>colors[k].includes(n))
    }
    const room=()=>accents.filter(k=>result[k]).length<2
    const winter=style===styles[4]
    const order=winter?['neck','clip','bag']:['clip','bag','neck']
    for(const k of order){
      if(locks.has(k)||!room())continue
      const choices=available(k)
      if(!choices.length)continue
      if(k==='clip'||(winter&&k==='neck')||Math.random()<.45)
        result[k]=pick(choices)
    }
    // Repeated taps should still change something when only one slot is free.
    if(same(result,current)){
      const alternatives=free.flatMap(([k,,color])=>{
        const choices=color?style[k]:[0,...(room()||current[k]?available(k):[])]
        return choices.filter(n=>n!==current[k]).map(n=>[k,n])
      })
      if(alternatives.length){
        const [k,n]=pick(alternatives)
        result[k]=n
      }else{
        // Only empty accessory slots remain. Prefer a matching small accent.
        const k=accents.find(key=>!locks.has(key))
        result[k]=pick(colors[k])??pick(style[k])??(k==='neck'?4:3)
      }
    }
    const changes={dress:0}
    for(const [k,,color] of free){
      changes[k]=result[k]
      if(color)changes[color]=result[color]
    }
    // A linked same-color skirt must not change with its unlocked top.
    if(locks.has('bottom')&&current.bottom===4&&!person.trim&&changes.outfit!==undefined)
      changes.trim=current.trim
    return {changes,name:colors.name+' · '+style.name}
  }
  return {options,groups,groupsFor,styles,snapshot,same,readFavorites,mix}
})()
