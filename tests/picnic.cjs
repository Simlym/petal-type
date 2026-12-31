const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const openActivity=require('./open-activity.cjs')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:610}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(7000)
  const click=s=>page.click(s)
  const type=c=>page.keyboard.type(c.toLowerCase())
  const text=s=>page.textContent(s)
  const tick=ms=>page.clock.fastForward(ms)
  const time=Date.now()
  await page.clock.install({time:new Date(time)})
  await page.clock.pauseAt(new Date(time+60000))
  await page.goto(process.env.ARCADE_TEST_URL || pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await openActivity(page,'arcade')
  await click('.machineNext')
  const start=art=>click('[data-art='+art+']')
  // All fruit identical: guaranteed refill cascades, capped at three waves.
  await page.evaluate(()=>{window.originalRandom=Math.random;Math.random=()=>.25})
  await page.evaluate(()=>{
    window.sounds=[]
    const {cue,hit}=audio
    audio.cue=name=>{sounds.push(name);return cue(name)}
    audio.hit=(index,name)=>{sounds.push(name);return hit(index,name)}
  })
  const sounds=()=>page.evaluate(()=>window.sounds.splice(0))
  await start('fruit')
  const pick=()=>text('.produce span')
  await type(await pick())
  await page.keyboard.press('Escape')
  await tick(8000)
  await type('d')
  assert.equal(await text('#score'),'得分 150')
  await click('#continue')
  for(let i=0;i<6;i++) await tick(400)
  assert.deepEqual(await sounds(),['fruitPop','fruitPop','fruitCheer','fruitPop','fruitCheer'])
  assert.equal(await text('#score'),'得分 900')
  assert.equal(await text('#goal'),'1 / 10 组')
  assert.equal(await page.locator('.produce span').count(),30)
  await type(await pick())
  await click('#lobby')
  await page.evaluate(()=>{Math.random=window.originalRandom;state.animate=false})
  await sounds()
  await start('mole')
  const target=()=>text('.burrow.up b')
  const first=await target()
  await tick(10000)
  assert.equal(await target(),first)
  await type(first==='F'?'J':'F')
  await type(first)
  assert.deepEqual(await sounds(),['moleUp','moleMiss','moleHit','moleUp'])
  await click('#lobby')
  for (let d=0;d<3;d++) {
    await click('[data-level="'+d+'"]')
    for (const art of ['fruit','mole']) {
      const fruit=art==='fruit'
      await start(art)
      const goal=(fruit?[10,16,22]:[12,18,26])[d]
      const pool=['DFJK','ASDFGHJKL','ABCDEFGHIJKLMNOPQRSTUVWXYZ'][d]
      if (!fruit) {
        assert.equal(await page.locator('.burrow').count(),pool.length)
        const key=await target()
        await page.keyboard.press('Escape')
        await tick(8000)
        await type(key)
        assert.equal(await target(),key)
        await click('#continue')
        if (d) {
          await tick(4000)
          assert.notEqual(await target(),key)
        }
      }
      await type(' ')
      assert.equal(await text('#score'),'得分 0')
      const seen=new Set()
      for (let n=0;n<goal;n++) {
        await tick(100)
        const key=await (fruit?pick():target())
        assert.ok(pool.includes(key))
        seen.add(key)
        if (fruit) {
          assert.equal(await page.locator('.produce').count(),[30,35,48][d])
          assert.ok((await page.locator('.produce span').allTextContents()).filter(k=>k===key).length>=2)
        }
        await type(key)
        if (fruit) {
          for(let i=0;i<6 && await page.locator('.fruitTray[aria-busy]').count();i++) await tick(100)
        }
      }
      if (!fruit) assert.equal(seen.size,pool.length)
      assert.ok(await page.isVisible('.game-end'))
      const last=await page.evaluate(id=>state.gameRecords[id].last,art+d+'.letters')
      assert.deepEqual([last.correct,last.attempts],[goal,goal+1])
      assert.ok(last.score>=goal*10)
      await click('#lobby')
    }
  }
  await page.reload()
  await openActivity(page,'arcade')
  assert.match(await text('#arcade-badges'),/6 \/ 21/)
  assert.deepEqual(errors,[])
}
chromium.launch({executablePath:process.env.CHROMIUM_PATH}).then(async browser=>{
  try {await check(browser);console.log('Fruit cascades, mole timing, pause, six levels and saved medals OK')}
  finally {await browser.close()}
}).catch(e=>{console.error(e);process.exitCode=1})
