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
  assert.deepEqual(errors,[])
}
chromium.launch({executablePath:process.env.CHROMIUM_PATH}).then(async browser=>{
  try {await check(browser);console.log('Arcade practice banks OK')}
  finally {await browser.close()}
}).catch(e=>{console.error(e);process.exitCode=1})
