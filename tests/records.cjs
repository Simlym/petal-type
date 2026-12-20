const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:610}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(4000)
  const click=s=>page.locator(s).click()
  const text=s=>page.textContent(s)
  const type=s=>page.keyboard.type(s.toLowerCase())
  const read=()=>page.evaluate(()=>JSON.parse(Profiles.store.getItem('petalType.v4')))
  const totals=()=>page.evaluate(()=>Learning.totals())
  const enter=name=>Promise.all([page.waitForNavigation(),page.locator('#profiles button').filter({hasText:name}).first().click()])
  const time=Date.UTC(2026,0,1)
  await page.clock.install({time:new Date(time)})
  await page.clock.pauseAt(new Date(time+60000))
  const tick=ms=>page.clock.fastForward(ms)
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>{
    state.records={sky0:190,rally0:121,orchard2:88}
    state.page='arcade'
    state.attempts=123
    state.correct=100
    save()
  })
  await page.reload()
  const legacy=(await read()).records
  await click('#arcade-badges')
  assert.equal(await page.locator('.legacyRecord').count(),2)
  assert.match(await text('.recordTable'),/121/)
  await click('#dismiss')
  await click('[data-game="0"]')
  await tick(1000)
  await type('x')
  await click('#pause')
  await tick(40000)
  await type('fff')
  await click('#continue')
  for (let i=0;i<10;i++) {
    await tick(500)
    await type(await page.locator('.falling b').first().textContent())
  }
  const sky=(await read()).gameRecords['sky0.letters'].best
  assert.deepEqual([sky.correct,sky.attempts,sky.elapsed,sky.speed,sky.accuracy],[10,11,6000,100,90])
  assert.match(await text('.roundStats'),/100 正确键/)
  const sum=await totals()
  assert.deepEqual([sum.attempts,sum.correct,sum.elapsed,sum.speed,sum.first,sum.firstCorrect],[11,10,6000,100,10,9])
  await click('#lobby')
  for (const subject of ['letters','en','zh']) {
    await click('[data-game="3"]')
    await click('#rush-book [data-subject="'+subject+'"]')
    assert.doesNotMatch(await text('.rush-best'),/最佳/)
    await click('#launch')
    await tick(3200)
    for(let i=0;i<60 && await page.getAttribute('#rush','data-phase')==='playing';i++) {
      await tick(subject==='zh'?400:250)
      await type(await page.getAttribute('#race-keys .needed','data-key'))
    }
    assert.equal(await page.getAttribute('#rush','data-win'),'true')
    await click('#lobby')
    assert.match(await text('#arcade-badges'),/3\s*\/\s*15/)
  }
  await page.reload()
  const before=await read()
  assert.deepEqual(before.records,legacy)
  for(const subject of ['letters','en','zh']) {
    const row=before.gameRecords['rally0.'+subject]
    assert.equal(row.best.accuracy,100)
    assert.equal(row.best.speed,Math.round(row.best.correct*60000/row.best.elapsed))
    assert.deepEqual(row.best,row.fastest)
    assert.deepEqual(row.best,row.accurate)
  }
  assert.equal(before.correct,100)
  await click('[data-game="3"]')
  for (const subject of ['zh','en','letters']) {
    await click('#rush-book [data-subject="'+subject+'"]')
    assert.ok((await text('.rush-best')).includes(before.gameRecords['rally0.'+subject].best.speed+' 键/分'))
  }
  await click('#lobby')
  await page.evaluate(()=>{
    const play=(score,correct,attempts,elapsed)=>GameRecords.finish({art:'sky',d:1,subject:'letters',score,correct,attempts,elapsed},true)
    play(180,16,20,10000)
    play(140,16,17,20000)
    play(150,16,16,30000)
    GameRecords.finish({art:'rally',d:0,subject:'en',correct:9,attempts:15,elapsed:1000},false)
  })
  const current=await read()
  const split=current.gameRecords['sky1.letters']
  assert.deepEqual([split.best.score,split.fastest.score,split.accurate.score],[180,140,150])
  assert.deepEqual(current.gameRecords['rally0.en'].best,before.gameRecords['rally0.en'].best)
  assert.equal(current.gameRecords['rally0.en'].last.won,false)
  await page.reload()
  await click('#arcade-badges')
  await click('.recordFilters button:nth-child(2)')
  await page.selectOption('.recordFilters select','fastest')
  assert.match(await text('.recordTable'),/140/)
  await click('#dismiss')
  const original=await totals()
  await click('#profileButton')
  await page.locator('#profiles button').filter({hasText:'新朋友'}).click()
  await page.fill('#profiles input','小星')
  await enter('创建并进入')
  await click('[data-page=arcade]')
  assert.deepEqual((await read()).gameRecords,{})
  assert.equal((await totals()).attempts,0)
  await page.evaluate(()=>GameRecords.finish({art:'sky',d:0,subject:'letters',score:80,correct:10,attempts:11,elapsed:8000},true))
  for(const id of ['settings','resetProgress','resetCampus','confirmReset','resetDone']) await click('#'+id)
  assert.equal((await read()).gameRecords['sky0.letters'].best.score,80)
  for(const id of ['settings','resetProgress','resetAll','confirmReset','resetDone']) await click('#'+id)
  assert.deepEqual((await read()).gameRecords,{})
  await click('#profileButton')
  await enter('我的花园')
  assert.deepEqual((await read()).gameRecords,current.gameRecords)
  assert.deepEqual((await read()).records,legacy)
  assert.deepEqual(await totals(),original)
  const persisted=await page.evaluate(()=>({...localStorage}))
  await click('#profileButton')
  await enter('游客体验')
  await type('fj')
  await page.evaluate(()=>GameRecords.finish({art:'sky',d:0,subject:'letters',score:88,correct:10,attempts:11,elapsed:8000},true))
  assert.deepEqual(await page.evaluate(()=>({...localStorage})),persisted)
  assert.deepEqual(errors,[])
  console.log('Passed legacy medals, input types, record metrics, clocks, filters, profiles and reset scopes.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
