const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
async function check(browser) {
  const page=await browser.newPage({viewport:{width:1000,height:700}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(5000)
  const click=s=>page.click(s)
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>localStorage.setItem('petalType.classroom.v1',JSON.stringify({
    school:'小学',group:'一班',people:[{name:'小雨',py:'xiao yu',role:'同学',gender:'女',lit:false}]
  })))
  await page.clock.install({time:new Date('2026-06-01T08:35:00')})
  await page.reload()
  await click('.school[data-trip]')
  const log=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('petalType.classroom.v1')).life)
  await page.keyboard.press('2')
  await click('[popovertarget=classMore]')
  await click('#classEvent')
  await click('[data-action="1"]')
  assert.equal(await page.locator('#eventStatus').count(),0)
  await page.evaluate(()=>{
    const play=audio.cue
    window.foundCount=0
    audio.cue=name=>{
      if(name==='discover') foundCount++
      play(name)
    }
  })
  const games=['nap','wave','missing','cat','plane','duty','check','party','riddle','nap']
  for(const [i,id] of games.entries()) {
    await click('#eventAlbum')
    await click('[data-game="'+id+'"]')
    await click('[data-action="0"]')
    await page.waitForSelector('#eventStatus')
    if(['cat','duty','riddle'].includes(id)) {
      const before=await page.evaluate(()=>foundCount)
      await click('.pupil')
      assert.equal(await page.evaluate(()=>foundCount),before+1)
    }
    if(id==='missing') {
      await page.clock.fastForward(2300)
      assert.equal(await page.locator('.pupil.gone').count(),1)
    }
    if(!i) {
      await page.clock.fastForward(61000)
      assert.match(await page.textContent('#eventStatus'),/时间到/)
    }
    await page.keyboard.type('xiaoyu')
    await page.clock.fastForward(1200)
    await page.waitForSelector('.classCard dl')
    assert.equal((await log()).classBonus.count,Math.min(3,i+1))
    assert.ok((await log()).classRecords[id].best>0)
    if(i===9) assert.equal(await page.locator('.newBest').count(),1)
    await click('[data-action="1"]')
  }
  await click('[popovertarget=classMore]')
  await click('#classEvent')
  await click('[data-action="0"]')
  await page.keyboard.press('Escape')
  await click('#classGrowth')
  assert.equal((await log()).classGrowth,40)
  assert.equal(await page.locator('#growthBoard .earned').count(),3)
  await click('#growthBoard button')
  await click('#schoolDay')
  await page.keyboard.type('xiaoyu')
  await page.clock.fastForward(1200)
  await click('#backClass')
  await click('#schoolDay')
  await click('#nextStage')
  if(await page.locator('.classCard').count()) await click('[data-action="1"]')
  await page.keyboard.type('xiaoyu')
  if(await page.isVisible('.bookReview')) {
    await page.clock.runFor(2500)
    await page.keyboard.press('1')
    await page.clock.fastForward(1000)
    await page.clock.runFor(2500)
  }
  await page.clock.fastForward(1200)
  await click('#nextStage')
  if(await page.locator('.classCard').count()) await click('[data-action="1"]')
  await page.waitForSelector('.gradePage')
  assert.match(await page.textContent('.gradeCourse'),/小老师/)
  for(let i=0;i<3;i++) {
    await page.keyboard.press('j')
    if((await page.textContent('.gradeTools')).includes('再看看')) {
      await page.keyboard.press('f')
      await page.keyboard.type(await page.textContent('.gradeTools .spelling'))
    }
  }
  await page.waitForSelector('.gradePage.ready')
  await page.keyboard.press('Enter')
  await click('.gradeYes')
  await page.waitForSelector('.classCard')
  assert.match(await page.textContent('.classCard'),/下课啦/)
  assert.equal((await log()).classRun,undefined)
  await click('[data-action="0"]')
  await click('#campusHome')
  await click('#parentCenter')
  await click('#toggleEvents')
  await page.reload()
  await click('.school[data-trip]')
  assert.equal(await page.locator('#classEvent').count(),0)
  // Repeat with three seats to exercise transitions within a timed round.
  await page.evaluate(()=>{
    const name='petalType.classroom.v1'
    const d=JSON.parse(localStorage.getItem(name))
    d.life.noEvents=false
    d.people.push(...['小花','小明'].map((name,i)=>({name,py:i?'xiao ming':'xiao hua',role:'同学',gender:'女',lit:false})))
    localStorage.setItem(name,JSON.stringify(d))
  })
  await page.reload()
  await click('.school[data-trip]')
  for(const id of ['check','plane','cat','missing']) {
    await click('#eventAlbum')
    await click('[data-game="'+id+'"]')
    await click('[data-action="0"]')
    for(let j=0;j<3;j++) {
      if(id==='cat') await click('.pupil:has(.eventToken)')
      const name=await page.textContent('.focusSeat span')
      if(id==='missing') {
        await page.clock.fastForward(2300)
        assert.equal(await page.textContent('.gone span'),'')
        assert.equal(await page.getAttribute('.gone','title'),null)
      }
      await page.keyboard.type({'小明':'xiaoming','小花':'xiaohua','小雨':'xiaoyu'}[name])
      await page.clock.fastForward(1200)
    }
    await page.waitForSelector('.classCard dl')
    await click('[data-action="1"]')
  }
  assert.deepEqual(errors,[])
  console.log('Passed nine challenges, classroom stages, timeout, record, reward cap, exit and parental setting.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
