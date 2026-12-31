const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const path=require('node:path')
const {pathToFileURL}=require('node:url')

async function check(browser){
  const page=await browser.newPage({viewport:{width:900,height:610}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(4000)
  const click=s=>page.click(s)
  const select=(k,n)=>click(`[data-${k}="${n}"]`)
  const pick=(k,n)=>click(`[data-kind="${k}"][data-value="${n}"]`)
  const people=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('petalType.classroom.v1')).people)
  const count=()=>page.evaluate(()=>new Set(JSON.parse(localStorage.getItem('petalType.classroom.v1')).people.map(Faces.key)).size)
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>localStorage.setItem('petalType.classroom.v1',JSON.stringify({
    school:'测试小学',group:'三年级',people:Array.from({length:200},(_,i)=>({
      name:'同学'+i,py:'tong xue',gender:'女',role:'同学',lit:i===0,face:0
    }))
  })))
  await click('nav [data-page=classroom]')
  assert.equal(await count(),200)
  await click('.landmark:has-text("生活小屋")')
  await click('[data-scene="closet"]')
  await select('tab',4)
  const current=()=>page.inputValue('#wearer')
  await select('part',3)
  await page.keyboard.press('ArrowLeft')
  assert.equal(await current(),'199')
  await page.keyboard.press('ArrowRight')
  assert.equal(await current(),'0')
  await page.keyboard.press('PageDown')
  assert.equal(await current(),'0')
  await page.selectOption('#wearer','10')
  await page.keyboard.press('PageUp')
  assert.equal(await current(),'10')
  await click('[data-feature="eyes"][data-value="6"]')
  assert.equal((await people())[10].design.eyes,6)
  await click('#undoLook')
  await page.selectOption('#wearer','0')
  await click('#nextWearer')
  assert.equal(await current(),'1')
  await click('#prevWearer')
  assert.equal(await current(),'0')
  await page.keyboard.down('ArrowRight')
  await page.keyboard.down('ArrowRight')
  await page.keyboard.up('ArrowRight')
  assert.equal(await current(),'2')
  await page.selectOption('#wearer','0')
  for(const [part,key] of ['hair','tone','shape','eyes','smile','specs','cheek'].entries()){
    await select('part',part)
    await click(`[data-feature="${key}"][data-value="2"]`)
    assert.equal((await people())[0].design[key],2)
  }
  await select('wear-category',1)
  await pick('cut',11)
  await select('tab',2)
  await pick('bottom',9)
  await pick('trim',6)
  await select('tab',9)
  await pick('sole',3)
  await pick('shoes',8)
  await select('tab',3)
  await select('part',1)
  await pick('neck',4)
  await select('part',2)
  await pick('bag',5)
  const first=(await people())[0]
  assert.deepEqual([first.cut,first.bottom,first.trim,first.sole,first.shoes,first.neck,first.bag],[11,9,6,3,8,4,5])
  await page.reload()
  await click('.landmark:has-text("生活小屋")')
  await click('[data-scene="closet"]')
  assert.deepEqual((await people())[0],first)
  await select('wear-category',5)
  for(const [width,height] of [[1440,780],[1280,720],[900,610]]){
    await page.setViewportSize({width,height})
    assert.ok(await page.locator('.wearOptions').evaluate(el=>{
      const bounds=el.getBoundingClientRect()
      return el.scrollHeight===el.clientHeight && el.scrollWidth===el.clientWidth &&
        [...el.querySelectorAll('[data-look]')].every(card=>{
          const box=card.getBoundingClientRect()
          return box.bottom<=bounds.bottom && box.top>=bounds.top && card.scrollHeight<=card.clientHeight
        })
    }))
  }
  const mirror=page.locator('.mirror')
  const animation=sel=>mirror.locator(sel).first().evaluate(el=>getComputedStyle(el).animationName)
  const unchanged=await people()
  for(const [pose,parts] of [['cheer',2],['think',1],['thanks',2],['clap',2]]){
    await select('pose',pose)
    assert.equal(await mirror.locator('[data-reaction='+pose+'] .gestureArm').count(),parts)
    assert.ok(await mirror.locator('.schoolArm').isHidden())
    await mirror.locator('.gestureMark').waitFor({state:'visible'})
  }
  assert.equal(await animation('.gestureElbow'),'palmsMeet')
  await select('pose','idle')
  assert.equal(await mirror.locator('.gesture').count(),0)
  assert.ok(await mirror.locator('.schoolArm').isVisible())
  assert.deepEqual(await people(),unchanged)
  for(const [n,cut,bottom,sole,clip] of [[0,12,10,6,9],[1,13,11,7,10],[2,14,12,8,11]]){
    await select('look',n)
    const worn=(await people())[0]
    assert.deepEqual([worn.cut,worn.bottom,worn.sole,worn.clip],[cut,bottom,sole,clip])
    assert.deepEqual(worn.design,first.design)
    assert.equal(await mirror.locator('.stride .knee .ankle').count(),2)
    assert.equal(await mirror.locator('.skirt').count(),n===2?0:1)
    await select('pose','wave')
    assert.ok(await mirror.locator('.schoolGreeting').isVisible())
    assert.ok(await mirror.locator('.raisedSleeve').isVisible())
    assert.equal(await animation('.schoolWrist'),'schoolWave')
    assert.equal(await animation('.raisedSleeve'),'none')
    await select('pose','run')
    assert.ok(await mirror.locator('.raisedSleeve').isHidden())
    assert.equal(await animation('.stride'),'takeStep')
    assert.equal(await animation('.knee'),'bendKnee')
    const delays=await mirror.locator('.stride').evaluateAll(legs=>legs.map(el=>getComputedStyle(el).animationDelay))
    assert.notEqual(delays[0],delays[1])
    await select('pose','jump')
    assert.equal(await animation('.schoolBody'),'liftOff')
    assert.deepEqual((await people())[0],worn)
  }
  assert.equal(await mirror.locator('.knee .trouser').count(),2)
  await select('wear-category',1)
  await pick('cut',1)
  assert.equal(await mirror.getAttribute('data-motion'),'jump')
  assert.equal((await people())[0].bottom,12)
  await click('#undoLook')
  assert.deepEqual((await people())[0],first)
  // Rotate every original piece through a mixed outfit on the live SVG rig.
  const issues=await page.evaluate(()=>{
    const problems=[]
    for(let i=0;i<12;i++){
      const bottom=i%9+1, sole=i%6
      const p={face:0,cut:i,bottom,sole,outfit:i%10,trim:i%11,shoes:i%10,clip:i%8+1,bag:i%5+1,neck:i%4+1}
      const node=document.createElement('div')
      node.innerHTML=Characters.draw(p,true)
      if(/undefined|NaN/.test(node.innerHTML) || node.querySelectorAll('.stride .knee .ankle').length!==2 ||
         node.querySelectorAll('.knee .trouser').length!==([3,5,6].includes(bottom)?2:0) ||
         !node.querySelector('.pendant') || !node.querySelector('.schoolWrist')) problems.push(i)
    }
    return problems
  })
  assert.deepEqual(issues,[])
  await select('wear-category',0)
  for(const i of [1,2]){
    await page.selectOption('#wearer',String(i))
    await pick('avatar',31)
  }
  await select('tab',4)
  await click('#distinct')
  await page.keyboard.press('ArrowRight')
  assert.equal(await current(),'2')
  await click('#cancelFaces')
  assert.equal(await count(),199)
  await click('#distinct')
  await click('#confirmFaces')
  assert.equal(await count(),200)
  assert.deepEqual((await people())[0],first)
  await click('#wearDone')
  await click('[popovertarget="classMore"]')
  await select('mode',3)
  assert.equal(await page.locator('.photo .seat').count(),200)
  assert.deepEqual(errors,[])
  console.log('Passed 200-person uniqueness, custom face layers, clothing, reload, duplicate repair and photo.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
