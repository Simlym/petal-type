const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const openActivity=require('./open-activity.cjs')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:610}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(12000)
  const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8')
  // Register before app.js validates the save, including on reload. No
  // production assets or permanent cabinet entries are needed for the test.
  await page.route('**/app.js',route=>route.fulfill({contentType:'application/javascript',
    body:read('templates/arcade-game.js')+'\n'+read('web/app.js')}))
  await page.goto(process.env.ARCADE_TEST_URL || pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  const click=s=>page.click(s)
  const type=s=>page.keyboard.type(s.toLowerCase())
  const answer=()=>page.textContent('#spelling')
  await openActivity(page,'arcade')
  await click('.machineNext')
  await click('[data-art=practice-card]')
  await page.keyboard.press('Escape')
  await type(await answer())
  assert.equal(await page.textContent('#goal'),'0 / 4 张卡片')
  await click('#continue')
  for(let n=0;n<4;n++) await type(await answer())
  await page.waitForSelector('.gameFeedback')
  await click('#lobby')
  for(const source of ['symbols','zh']) {
    await click('#chooseBank')
    await click('[data-bank-game=practice-card]')
    await click('[data-source='+source+']')
    await click('#bankStart')
    await type('  ')
    assert.ok(await page.isVisible('#paceHint'))
    for(let n=0;n<(source==='zh'?3:4);n++) await type(await answer())
    await page.waitForSelector('.gameFeedback button')
    await click('#lobby')
  }
  await page.reload()
  assert.deepEqual(await page.evaluate(()=>Object.keys(state.gameRecords).sort()),
    ['practice-card0.letters','practice-card0.letters.bank','practice-card0.zh.bank'])
  assert.equal(await page.evaluate(()=>GameRecords.medals().size),1)
  assert.deepEqual(errors,[])
}
chromium.launch({executablePath:process.env.CHROMIUM_PATH}).then(async browser=>{
  try {await check(browser);console.log('Passed standalone template, three input modes and save reload.')}
  finally {await browser.close()}
}).catch(e=>{console.error(e);process.exitCode=1})
