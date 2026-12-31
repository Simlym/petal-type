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
    ['星星接住啦','青蛙跳荷叶','小猫快递员','海风赛车','花园保卫战','水果消消乐','键盘打地鼠'])
  for (const [width,height] of [[900,610],[2560,1080],[1366,768]]) {
    await page.setViewportSize({width,height})
    await page.mouse.move(0,0)
    const visible=selector=>page.locator(selector).evaluateAll(buttons=>buttons.every(button=>{
      const r=button.getBoundingClientRect()
      return r.left>=0 && r.right<=innerWidth && r.bottom<=innerHeight &&
        button.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }))
    assert.ok(await visible('.arcadeRoom button:not([data-game]), .cabinets button:nth-child(-n+5)'))
    await page.click('.machineNext')
    assert.ok(await visible('.cabinets button:nth-last-child(-n+5)'))
    await page.click('.machinePrev')
    await page.mouse.move(0,0)
    await capture('center-'+width)
  }
  await page.focus('#arcade-badges')
  await page.keyboard.press('Tab')
  await page.waitForFunction(()=>getComputedStyle(document.querySelector('.machineInfo')).opacity==='1')
  await page.keyboard.press('Enter')
  for (const [i,art] of ['sky','pond','road','rally','orchard','fruit','mole'].entries()) {
    if (i) await machines.nth(i).click()
    const timed=art==='rally' || art==='orchard'
    if (timed) {
      await page.click('#launch')
      await page.waitForSelector('#count-in',{state:'hidden'})
    }
    const surface = page.locator(timed?'.rush-track':'#field')
    assert.ok((await surface.evaluate(el=>getComputedStyle(el).backgroundImage)).includes((i>=5?'picnic':art)+'.webp'))
    for (const [width,height] of [[900,610],[2560,1080],[1366,768]]) {
      await page.setViewportSize({width,height})
      const bounds=await surface.boundingBox()
      assert.ok(await page.isHidden('body > header'))
      assert.ok(bounds.width>=width*.98 && bounds.height>=height*(art==='rally' ? .73 : .98),
        art+' should fill the game area at '+width)
      assert.ok(await page.locator('#pause,#lobby,.fruitFrame,.burrow b,.falling,.pad,.postcard,.kart,.bug-tag,#race-keys b,#speech').evaluateAll(nodes=>
        nodes.every(el=>{
          const r=el.getBoundingClientRect()
          return r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight
        })),art+' controls and targets should fit at '+width)
    }
    await page.locator('.play-world').evaluate(el=>Promise.all(el.getAnimations().map(a=>a.finished)))
    await capture(art)
    await page.click('#lobby')
    assert.ok(await page.isVisible('body > header'))
  }
  await page.click('#backDistrict')
  await page.waitForSelector('.mapBar[data-scene=district]')
  assert.deepEqual(errors,[])
}
chromium.launch({executablePath:process.env.CHROMIUM_PATH}).then(async browser=>{
  try { await check(browser); console.log('Game center OK') }
  finally { await browser.close() }
}).catch(e=>{console.error(e);process.exitCode=1})
