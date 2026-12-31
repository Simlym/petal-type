const {chromium} = require('playwright')
const assert = require('node:assert/strict')
const {pathToFileURL} = require('node:url')
const path = require('node:path')
const openActivity = require('./open-activity.cjs')

async function check(browser) {
  const page = await browser.newPage({viewport:{width:1100,height:700}})
  const errors = []
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(process.env.ARCADE_TEST_URL || pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>{
    // This cabinet exists in the test page only. Reuse artwork to test registration without a new asset.
    ArcadeCatalog.register({
      art:'test-eight',name:'第八台',cabinet:'art/arcade/sky.webp',background:'art/sky.webp',
      modes:['练习 F','练习 F','练习 F'],goals:[1,2,3],unit:'次',line:'按 F',
      play:{
        init(){ document.querySelector('#field').textContent='F' },
        key(c,r,record){
          record(c,'F')
          if (c==='F') {r.progress++; r.score+=10}
        }
      }
    })
    state.records.sky0=150
  })
  await openActivity(page,'arcade')
  const row = page.locator('.cabinets')
  const eighth = page.locator('[data-art=test-eight]')
  const medals = page.locator('#arcade-badges')
  assert.match(await medals.textContent(),/1 \/ 24/)
  assert.equal(await row.locator('button').count(),8)
  await page.click('.machineNext')
  await page.waitForSelector('.machineNext:disabled')
  await page.click('.machinePrev')
  await page.waitForSelector('.machinePrev:disabled')
  const r=await row.boundingBox()
  await page.mouse.move(r.x+r.width*.86,r.y+r.height*.5)
  await page.mouse.down()
  await page.mouse.move(r.x+r.width*.12,r.y+r.height*.5,{steps:8})
  await page.mouse.up()
  await page.waitForSelector('.machineNext:disabled')
  assert.equal(await row.isVisible(),true)
  await eighth.focus()
  await page.keyboard.press('Home')
  await page.waitForSelector('.machinePrev:disabled')
  for(let i=0;i<7;i++) await page.keyboard.press('ArrowRight')
  assert.ok(await eighth.evaluate(el=>el===document.activeElement))
  await page.waitForSelector('.machineNext:disabled')
  await page.keyboard.press('Enter')
  assert.equal(await page.textContent('#field'),'F')
  await page.keyboard.press('f')
  await page.click('#lobby')
  assert.match(await medals.textContent(),/2 \/ 24/)
  assert.match(await eighth.textContent(),/10 分/)
  await medals.click()
  assert.match(await page.textContent('.recordTable'),/第八台字母10/)
  assert.deepEqual(await page.evaluate(()=>{
    const saved = JSON.parse(Profiles.store.getItem('petalType.v4'))
    const loaded = GameRecords.load({...saved.gameRecords,'fake0.letters':{rounds:1}})
    return [saved.records.sky0,loaded['test-eight0.letters'].best.score,Object.keys(loaded).length]
  }),[150,10,1])
  await page.click('#dismiss')
  await page.evaluate(()=>{
    const {list}=ArcadeCatalog
    ArcadeCatalog.list=()=>list().slice(0,3)
    Arcade.mount()
  })
  const centered = await row.evaluate(el=>{
    const first=el.firstElementChild.getBoundingClientRect()
    const last=el.lastElementChild.getBoundingClientRect()
    return Math.abs(first.left+last.right-innerWidth)<2
  })
  assert.ok(centered)
  assert.equal(await page.locator('.machineNext').count(),0)
  assert.deepEqual(errors,[])
}
chromium.launch({executablePath:process.env.CHROMIUM_PATH}).then(async browser=>{
  try { await check(browser); console.log('Eighth cabinet, scrolling, controls and scores OK') }
  finally { await browser.close() }
}).catch(e=>{console.error(e);process.exitCode=1})
