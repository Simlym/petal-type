const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

async function check(browser){
  const page=await browser.newPage({viewport:{width:900,height:610}})
  page.setDefaultTimeout(5000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  const click=s=>page.click(s)
  const select=(k,n)=>click(`[data-${k}="${n}"]`)
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('petalType.classroom.v1')))
  const open=async()=>{
    await click('.landmark:has-text("生活小屋")')
    await select('scene','closet')
  }
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>localStorage.setItem('petalType.classroom.v1',JSON.stringify({
    school:'小学',group:'三年级',favoriteLooks:[Atelier.looks[0].items],people:[
      {name:'小花',gender:'女',role:'同学',py:'hua',lit:false,avatar:1,cut:3,outfit:2,bottom:5,trim:4},
      {name:'小林',gender:'男',role:'同学',py:'lin',lit:true,avatar:12,cut:8,bottom:6}
    ]
  })))
  await click('nav [data-page=classroom]')
  await open()
  await select('wear-category',5)
  for(let part=0;part<4;part++){
    await select('part',part)
    assert.equal(await page.locator('[data-look]').count(),3)
    await select('look',part*3)
    assert.equal((await read()).people[0].dress,part?part*3-2:0)
  }
  await click('#undoLook')
  await select('wear-category',1)
  await select('tab',8)
  const rack=page.locator('.dressRack')
  assert.equal(await rack.locator('button').count(),9)
  for(const [width,height] of [[1440,880],[900,610]]){
    await page.setViewportSize({width,height})
    assert.ok(await page.locator('.wearOptions').evaluate(el=>el.scrollHeight===el.clientHeight&&el.scrollWidth===el.clientWidth))
  }
  for(let n=1;n<=9;n++){
    await click(`[data-kind=dress][data-value="${n}"]`)
    const p=(await read()).people[0]
    assert.deepEqual([p.dress,p.cut,p.outfit,p.bottom,p.trim],[n,3,2,5,4])
    assert.equal(await page.locator('.mirror .trouser').count(),0)
    assert.equal(await page.locator('.mirror .gown .dressLining').count(),1)
    for(const [pose,body,veil] of [['run','dressStep','tulleStep'],['jump','dressJump','tulleJump']]){
      await select('pose',pose)
      const names=await page.locator('.mirror .gown,.mirror .dressOverlay').evaluateAll(els=>els.map(el=>getComputedStyle(el).animationName))
      assert.deepEqual(names,[body,veil])
    }
  }
  await click('#rollLook')
  assert.ok((await read()).people[0].dress)
  await select('wear-category',5)
  await select('tab',6)
  await select('style',5)
  const chosen=(await read()).people[0]
  assert.ok(chosen.dress>=1&&chosen.dress<=6)
  await select('lock','dress')
  await click('#rollLook')
  await click('#saveLook')
  const saved=(await read()).favoriteLooks[0]
  assert.equal(saved.dress,chosen.dress)
  assert.equal(saved.bottom,undefined)
  await page.reload()
  await open()
  await click('#nextWearer')
  await select('wear-category',7)
  assert.equal(await page.locator('[data-favorite]').count(),2)
  await select('favorite',0)
  const other=(await read()).people[1]
  assert.deepEqual([other.dress,other.cut,other.bottom,other.avatar],[saved.dress,8,6,12])
  await select('wear-category',1)
  await select('tab',8)
  await click('[data-kind=dress][data-value="0"]')
  assert.equal(await page.locator('.mirror .knee .trouser').count(),2)
  await select('wear-category',7)
  await select('favorite',0)
  await select('favorite',1)
  assert.equal((await read()).people[1].dress,0)
  await page.evaluate(()=>{
    for(let n=1;n<=9;n++){
      const p=Dresses.looks[n-1].items
      const groups=Stylist.groupsFor(p)
      for(let mask=0;mask<32;mask++){
        const locks=new Set(groups.filter((_,i)=>mask&(1<<i)).map(([k])=>k))
        const look=Stylist.mix(p,locks,-1,true)
        if(mask===31){
          if(look)throw Error('All locks ignored')
          continue
        }
        const result=Stylist.snapshot({...p,...look.changes})
        if(Stylist.same(p,result))throw Error('Repeated look')
        for(const [k,,color] of groups){
          if(locks.has(k)&&(result[k]!==p[k]||(color&&result[color]!==p[color])))throw Error('Changed '+k)
        }
      }
    }
  })
  assert.deepEqual(errors,[])
  console.log('Passed 9 dresses, layered motion, 12 outfit slots, 32 lock masks, legacy saves and cross-person reuse.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try{await check(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
