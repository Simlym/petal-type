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
  await click('nav [data-page=classroom]')
  await click('.school[data-trip]')
  const log=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('petalType.classroom.v1')).life)
  await page.clock.install()
  await click('#classEvent')
  await click('[value=skip]')
  assert.equal(await page.locator('#eventStatus').count(),0)
  for(let round=0;round<4;round++) {
    await click('#classEvent')
    await click(round?'[value=practice]':'[value=timed]')
    await page.waitForSelector('#eventStatus')
    if(!round) {
      await page.clock.fastForward(61000)
      assert.match(await page.textContent('#eventStatus'),/时间到/)
    }
    await page.keyboard.type('xiaoyu')
    await page.waitForSelector('#classEvent')
    assert.equal((await log()).classBonus.count,Math.min(3,round+1))
  }
  await click('#classEvent')
  await click('[value=timed]')
  await page.waitForSelector('#eventStatus')
  await page.keyboard.press('Escape')
  await click("#classGrowth")
  assert.equal((await log()).classGrowth,16)
  assert.equal(await page.locator("#growthBoard .earned").count(),2)
  await click("#growthBoard button")
  await click('#campusHome')
  await click('#parentCenter')
  await click('#toggleEvents')
  await page.reload()
  await click('.school[data-trip]')
  assert.equal(await page.locator('#classEvent').count(),0)
  assert.deepEqual(errors,[])
  console.log('Passed small class, timeout, practice, reward cap, exit and parental setting.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
