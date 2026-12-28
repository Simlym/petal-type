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
  await click('nav [data-page=classroom]')
  await click('.school[data-trip]')
  for(let i=0;i<2;i++) {
    await click('#patrol')
    assert.equal(await page.locator('.aisleWalker .figure').count(),1)
    assert.equal(await page.locator('.lectern.onTour').count(),1)
    await click('#viewLesson')
    assert.equal(await page.locator('.aisleWalker').count(),0)
  }
  await click('#patrol')
  await page.keyboard.type('chen')
  assert.equal(await page.locator('.onTour,#patrol').count(),0)
  await page.keyboard.press('Escape')
  await click('#arrange')
  assert.equal(await page.locator('#patrol').count(),0)
  await click('#seatDone')
  await page.emulateMedia({reducedMotion:'reduce'})
  await click('#viewLesson')
  assert.equal(await page.locator('#patrol').count(),0)
  assert.deepEqual(errors,[])
  console.log('Passed teacher patrol, both views, typing interruption and reduced motion.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
