const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:610}})
  page.setDefaultTimeout(5500)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  const click=s=>page.click(s)
  const shot=async name=>{
    if(process.env.ARCADE_SHOTS) await page.screenshot({path:path.join(process.env.ARCADE_SHOTS,name+'.png')})
  }
  await page.goto(process.env.ARCADE_TEST_URL || pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await click('#honorButton')
  await page.waitForTimeout(820)
  await shot('hall')
  assert.equal(await page.locator('.shelves button').count(),20)
  for(const [i,n] of [20,10,12,21].entries()) {
    await page.locator('.hallTabs button').nth(i).click()
    assert.equal(await page.locator('.shelves button').count(),n)
  }
  await click('.testStart')
  await click('.testOptions:nth-of-type(2) button')
  await click('.testStart')
  await shot('trial')
  await page.evaluate(()=>{
    const t=performance.now()
    window.jump=ms=>{performance.now=()=>t+ms}
    jump(0)
  })
  const type=async n=>{
    for(let i=0;i<n;i++) await page.keyboard.type((await page.textContent('#speedKeys b:first-child')).toLowerCase())
  }
  await type(15)
  await page.keyboard.press('Escape')
  await page.evaluate(()=>jump(60000))
  await page.keyboard.type('z')
  await page.keyboard.press('Escape')
  await type(15)
  await page.evaluate(()=>jump(90001))
  await page.waitForSelector('.again')
  await page.waitForTimeout(900)
  assert.equal(await page.locator('.honorStage .portrait[data-reaction]').count(),2)
  assert.equal(await page.locator('.honorStage .petPal').count(),1)
  await shot('won')
  await page.emulateMedia({reducedMotion:'reduce'})
  assert.equal(await page.locator('.prize>svg').evaluate(el=>getComputedStyle(el).animationName),'none')
  assert.equal(await page.locator('.medalStars i').first().evaluate(el=>getComputedStyle(el).animationName),'none')
  await page.emulateMedia({reducedMotion:'no-preference'})
  assert.equal(await page.locator('.earnedStrip button').count(),21)
  assert.equal(await page.evaluate(()=>Object.keys(state.missions.earned).length),9)
  assert.equal(await page.evaluate(()=>Speed.best()),60)
  assert.equal(await page.evaluate(()=>Object.keys(state.speed.earned).length),12)
  await click('.honorResult')
  assert.equal(await page.locator('.shelves .lit').count(),9)
  if(process.env.ARCADE_SHOTS) { await page.waitForTimeout(900); await shot('honors') }
  await click('.hallClose')
  await page.reload()
  assert.match(await page.textContent('#honorButton'),/猎豹/)
  await shot('home')
  assert.deepEqual(await page.evaluate(()=>{
    const play=(correct,attempts,elapsed)=>Speed.award('en',{correct,attempts,elapsed}).length
    return [play(130,130,29999),play(94,99,30000),play(95,100,60000),state.speed.best.en,Speed.level(99.99)]
  }),[0,0,4,95,12])
  await page.evaluate(()=>{
    delete state.speed
    state.gameRecords={ 'sky0.letters':{rounds:1,best:{won:true,score:100,correct:50,attempts:51,elapsed:30000,at:123456}} }
    save()
  })
  await page.reload()
  assert.deepEqual(await page.evaluate(()=>[Speed.best(),state.speed.earned.lv12,state.speed.earned.lv13??null]),[100,123456,null])
  assert.deepEqual(await page.evaluate(()=>{
    const qualify=minutes=>Speed.award('passage',{correct:minutes.reduce((a,b)=>a+b),attempts:500,elapsed:300000},minutes).map(m=>m.id)
    const uneven=qualify([120,120,20,120,120])
    const even=qualify([100,100,100,100,100])
    const repeat=qualify([100,100,100,100,100])
    return [uneven.includes('event7'),even.includes('event7'),even.includes('event8'),repeat.includes('event8')]
  }),[false,true,true,false])
  for(const id of ['settings','resetProgress','resetCampus','confirmReset','resetDone']) await click('#'+id)
  assert.equal(await page.evaluate(()=>Speed.best()),100)
  await click('nav [data-page=learn]')
  await page.evaluate(()=>{run.ms=31000})
  await page.keyboard.type(await page.evaluate(()=>task.keys.toLowerCase()))
  await click('article .honorResult')
  assert.ok(await page.isVisible('#honors'))
  await click('.hallClose')
  assert.ok(await page.isVisible('#again'))
  assert.deepEqual(errors,[])
}
chromium.launch({executablePath:process.env.CHROMIUM_PATH}).then(async browser=>{
  try {await check(browser);console.log('Passed honors, timed input, pauses, persistence, exact thresholds and migration.')}
  finally {await browser.close()}
}).catch(e=>{console.error(e);process.exitCode=1})
