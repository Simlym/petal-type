const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:610}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(3500)
  const click=s=>page.click(s)
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('petalType.classroom.v1')).life)
  const enter=async()=>{
    await click('#openLife')
    await click('[data-trip="cottage"]')
  }
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>localStorage.setItem('petalType.classroom.v1',JSON.stringify({
    school:'小学',group:'一年级',people:[],life:{coins:170,furniture:['3-1'],placed:[0,0,0,1],drops:3}
  })))
  await click('nav [data-page=classroom]')
  await enter()
  assert.equal(await page.locator('.roomSpot').count(),0)
  await page.waitForSelector('[data-piece="14"]')
  await click('[data-buy="2"]')
  assert.equal((await read()).coins,20)
  assert.ok(await page.isDisabled('[data-buy="1"]'))
  const chair=page.locator('[data-piece="2"]')
  const rect=await chair.boundingBox()
  const room=await page.locator('.myRoom').boundingBox()
  await page.mouse.move(rect.x+rect.width/2,rect.y+rect.height/2)
  await page.mouse.down()
  await page.mouse.move(room.x+room.width*.21,room.y+room.height*.65,{steps:6})
  await page.mouse.up()
  const point=(await read()).layout[2]
  assert.ok(Math.abs(point.x-21)<1 && Math.abs(point.y-65)<1)
  await page.reload()
  await enter()
  assert.deepEqual((await read()).layout[2],point)
  await chair.press('ArrowRight')
  assert.equal((await read()).layout[2].x,point.x+1)
  await click('[data-room="1"]')
  await click('[data-shelf="0"]')
  await click('[data-buy="2"]')
  assert.equal((await read()).layout[2].room,1)
  await click('[data-buy="2"]')
  assert.equal((await read()).layout[2],null)
  await click('[data-buy="2"]')
  assert.equal((await read()).coins,20)
  assert.equal((await read()).drops,3)
  for(const [width,height] of [[800,550],[900,610],[1280,720],[1440,790]]) {
    await page.setViewportSize({width,height})
    for(let i=0;i<4;i++) {
      await click('[data-room="'+i+'"]')
      assert.ok(await page.evaluate(()=>document.querySelector('#classroom').getBoundingClientRect().bottom<=innerHeight && document.documentElement.scrollWidth<=innerWidth))
    }
  }
  assert.deepEqual(errors,[])
  console.log('Passed cottage purchases, legacy items, drag, keyboard, storage, moving and layouts.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
