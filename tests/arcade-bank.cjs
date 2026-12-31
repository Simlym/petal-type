const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const openActivity=require('./open-activity.cjs')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:610}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.setDefaultTimeout(10000)
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await openActivity(page,'arcade')
  const click=s=>page.click(s)
  const pick=async (art,source)=>{
    await click('#chooseBank')
    await click('[data-bank-game="'+art+'"]')
    await click('[data-source="'+source+'"]')
    await click('[data-bank-level="0"]')
  }
  await pick('road','home')
  if(process.env.ARCADE_SHOTS) await page.screenshot({path:path.join(process.env.ARCADE_SHOTS,'bank.png')})
  await click('#bankStart')
  for(let i=0;i<4;i++) {
    const key=await page.textContent('#spelling .needed')
    assert.match(key,/^[FJ]$/)
    await page.keyboard.press(key)
  }
  await click('#lobby')
  assert.match(await page.textContent('#chooseBank'),/定位/)
  assert.deepEqual(await page.evaluate(()=>Object.keys(state.gameRecords)),['road0.letters.bank'])
  const course=await page.evaluate(()=>School.identity())
  await pick('road','weak')
  assert.ok(await page.isDisabled('#bankStart'))
  await click('[data-source=en]')
  await page.selectOption('[data-filter=book]','一上')
  await page.selectOption('[data-filter=unit]','问候')
  assert.match(await page.textContent('.bankSample'),/6 项/)
  await click('#bankStart')
  assert.ok(await page.evaluate(()=>SchoolEnglish.some(w=>w.unit==='问候' && w.keys===$('#spelling').textContent)))
  await click('#lobby')
  await pick('road','sounds')
  for(const pair of ['in','en','an']) {
    await page.selectOption('[data-filter=pair]',pair)
    assert.ok(await page.isEnabled('#bankStart'))
  }
  await click('[data-source=custom]')
  assert.ok(await page.isDisabled('#bankStart'))
  await click('#bankEdit')
  await page.fill('#unitName','水果')
  await page.selectOption('#unitLang','en')
  await page.fill('#unitText','apple,苹果')
  await click('#unitSave')
  assert.match(await page.textContent('.bankSample'),/苹果 apple/)
  await click('#bankStart')
  assert.equal(await page.textContent('#spelling'),'APPLE')
  await page.keyboard.type('zapple')
  await click('#lobby')
  assert.equal(await page.evaluate(()=>School.identity()),course)
  await pick('road','review')
  await page.selectOption('[data-filter=lang]','en')
  assert.match(await page.textContent('.bankSample'),/1 项/)
  await click('[data-source=weak]')
  assert.equal(await page.textContent('.bankSample'),'A')
  await click('[data-source=smart]')
  assert.match(await page.textContent('.bankSample'),/苹果/)
  await click('[data-source=names]')
  assert.ok(await page.isEnabled('#bankStart'))
  await click('#bankStart')
  assert.ok(await page.locator('#spelling .syllableStart').count())
  await click('#lobby')
  for(const art of ['fruit','mole']) {
    await pick(art,'custom')
    await click('#bankStart')
    const target=art==='fruit'?'.produce span':'.burrow.up b'
    await page.keyboard.type('az')
    assert.equal(await page.textContent(target),'P')
    if(process.env.ARCADE_SHOTS) {
      await page.waitForTimeout(700)
      await page.screenshot({path:path.join(process.env.ARCADE_SHOTS,art+'-bank.png')})
    }
    await page.keyboard.press('Escape')
    await page.keyboard.type('p')
    assert.equal(await page.locator('#spelling .sent').count(),1)
    await click('#continue')
    for(let i=0;i<3;i++) {
      for(const c of i?'APPLE':'PPLE') {
        assert.equal(await page.textContent(target),c)
        assert.equal(await page.textContent('#spelling .needed'),c)
        await page.keyboard.type(c.toLowerCase())
      }
    }
    await page.waitForSelector('.game-end')
    const last=await page.evaluate(art=>state.gameRecords[art+'0.en.bank'].last,art)
    assert.deepEqual([last.correct,last.attempts],[15,16])
    await click('#lobby')
    await pick(art,'symbols')
    await click('#bankStart')
    for(let i=0;i<5;i++) {
      const k=await page.textContent(target)
      assert.match(k,/^[0-9;,./]$/)
      await page.keyboard.type(k)
      assert.match(await page.textContent('#goal'),new RegExp('^'+(i+1)+' /'))
    }
    await click('#lobby')
  }
  assert.deepEqual(errors,[])
}
chromium.launch({executablePath:process.env.CHROMIUM_PATH}).then(async browser=>{
  try {await check(browser);console.log('Arcade practice banks OK')}
  finally {await browser.close()}
}).catch(e=>{console.error(e);process.exitCode=1})
