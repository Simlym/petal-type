const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:610}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.setDefaultTimeout(4000)
  const click=s=>page.click(s)
  const shot=async name=>{
    if(process.env.ARCADE_SHOTS) {
      await page.waitForTimeout(820)
      await page.screenshot({path:path.join(process.env.ARCADE_SHOTS,name+'.png')})
    }
  }
  const read=()=>page.evaluate(()=>JSON.parse(Profiles.store.getItem('petalType.v4')).showcase)
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>{
    Speed.award('en',{correct:70,attempts:70,elapsed:60000},[70])
    state.records.fruit0=50
    state.showcase={slots:['lv0','lv0','lv19','missing'],worn:'lv19'}
    save()
  })
  await page.reload()
  await click('#honorButton')
  assert.equal(await page.locator('#wornMedal svg').count(),0)
  assert.equal(await page.locator('.displayPreview svg').count(),1)
  await click('.shelves .locked')
  assert.equal(await page.locator('#wearMedal').count(),0)
  const select=i=>page.locator('.shelves button').nth(i).click()
  await select(8)
  await click('#wearMedal')
  await click('#placeMedal')
  await select(5)
  await click('#placeMedal')
  assert.equal(await page.getAttribute('.shelves [data-worn]','data-medal'),'lv8')
  await shot('display')
  for(const [width,height] of [[800,550],[1280,720],[900,610]]) {
    await page.setViewportSize({width,height})
    assert.ok(await page.evaluate(()=>['.hallTop','.hallTabs','.honorDetail','.bar'].every(selector=>{
      const el=document.querySelector(selector)
      return el.scrollWidth<=el.clientWidth+1
    })))
  }
  await select(9)
  await click('#placeMedal')
  await click('#cancelSwap')
  assert.deepEqual(await read(),{slots:['lv0','lv8','lv5'],worn:'lv8'})
  await page.locator('.hallTabs button').filter({hasText:'游戏奖章'}).click()
  await click('.shelves .lit')
  await click('#placeMedal')
  await click('.displayOptions button:has(svg)')
  assert.deepEqual(await read(),{slots:['fruit0','lv8','lv5'],worn:'lv8'})
  await click('.hallClose')
  await page.reload()
  assert.equal(await page.locator('#wornMedal svg').count(),1)
  for(const s of ['#openLife','[data-trip=cottage]','[data-room="3"]'])await click(s)
  await page.waitForSelector('.myRoom.view3 .medalRack')
  assert.equal(await page.locator('.medalRack svg').count(),3)
  assert.match(await page.textContent('.honors'),/故事/)
  await shot('wall')
  await click('.medalRack [data-honor="lv8"]')
  await click('#wearMedal')
  await click('#placeMedal')
  await click('.hallClose')
  assert.equal(await page.locator('#wornMedal svg').count(),0)
  assert.equal(await page.locator('.medalRack svg').count(),2)
  assert.deepEqual(errors,[])
}
chromium.launch({executablePath:process.env.CHROMIUM_PATH}).then(async browser=>{
  try {await check(browser);console.log('Passed wearable badges, wall placement, replacement, persistence and removal.')}
  finally {await browser.close()}
}).catch(e=>{console.error(e);process.exitCode=1})
