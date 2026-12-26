const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const {pathToFileURL} = require('node:url')
const path = require('node:path')
const openActivity = require('./open-activity.cjs')

async function check(browser) {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(30000)
  await page.goto(process.env.ARCADE_TEST_URL || pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await openActivity(page,'arcade')
  const capture = async name=>{
    if (process.env.ARCADE_SHOTS) await page.screenshot({path:path.join(process.env.ARCADE_SHOTS,name+'.png')})
  }
  const machines = page.locator('.cabinets button')
  assert.deepEqual(await machines.locator('b').allTextContents(),
    ['星星接住啦','青蛙跳荷叶','小猫快递员','海风赛车','花园保卫战'])
  for (const [width,height] of [[900,610],[2560,1080],[1366,768]]) {
    await page.setViewportSize({width,height})
    await page.mouse.move(0,0)
    assert.ok(await page.locator('.arcadeRoom button').evaluateAll(buttons=>buttons.every(button=>{
      const r=button.getBoundingClientRect()
      return r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight &&
        button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    })))
    await capture('center-'+width)
  }
  await page.focus('#arcade-badges')
  await page.keyboard.press('Tab')
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.machineInfo')).opacity==='1')
  await page.keyboard.press('Enter')
  for (const [i,art] of ['sky','pond','road','rally','orchard'].entries()) {
    if (i) await machines.nth(i).click()
    if (i>=3) {
      await page.click('#launch')
      await page.waitForSelector('#count-in',{state:'hidden'})
    }
    const surface = page.locator(i<3?'#field':'.rush-track')
    assert.ok((await surface.evaluate(el=>getComputedStyle(el).backgroundImage)).includes(art+'.webp'))
    await capture(art)
    await page.click('#lobby')
  }
  await page.click('#backDistrict')
  await page.waitForSelector('.mapBar[data-scene=district]')
  assert.deepEqual(errors,[])
}
chromium.launch({executablePath:process.env.CHROMIUM_PATH}).then(async browser=>{
  try { await check(browser); console.log('Game center OK') }
  finally { await browser.close() }
}).catch(e=>{console.error(e);process.exitCode=1})
