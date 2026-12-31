const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const openActivity=require('./open-activity.cjs')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:1080,height:690}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(7000)
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  const garden=()=>openActivity(page,'garden')
  const count=async(bees,wings)=>page.waitForFunction(([b,w])=>
    document.querySelectorAll('.pollinators .honeyBee').length===b&&
    document.querySelectorAll('.pollinators .gardenButterfly').length===w,[bees,wings])
  await garden()
  await count(1,1)
  const wing=page.locator('.gardenButterfly')
  await wing.evaluate(el=>{
    el.getAnimations().forEach(a=>a.cancel())
    el.style.left='40%'
    el.style.top='52%'
  })
  const box=await wing.boundingBox()
  await page.mouse.click(box.x+box.width/2,box.y+box.height/2)
  assert.equal(await page.locator('.seedTray').count(),0)
  await page.click('[data-sow]')
  await page.locator('[data-seed]').first().click()
  await page.evaluate(()=>{
    const key='petalType.classroom.v1',data=JSON.parse(Profiles.store.getItem(key))
    data.life.drops=30
    data.life.nursery.beds=Array.from({length:21},(_,i)=>({
      id:'daisy',water:i<2?4:3,site:[10+i%7*13,25+Math.floor(i/7)*25,0]
    }))
    Profiles.store.setItem(key,JSON.stringify(data))
  })
  await page.reload()
  await garden()
  await count(1,1)
  for(let i=2;i<21;i++) {
    await page.locator('[data-tend="'+i+'"]').evaluate(el=>el.click())
    if(i===2) await count(2,2)
    if(i===5) await count(3,3)
    if(i===10) await count(5,4)
  }
  await count(6,6)
  const types=await page.locator('.pollinators i').evaluateAll(es=>es.map(e=>e.dataset.variant))
  assert.ok(new Set(types).size>=7)
  await page.waitForFunction(()=>document.querySelector('.gardenButterfly').getAnimations().length>0)
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.waitForFunction(()=>!document.querySelector('.pollinators').getAnimations({subtree:true}).length)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.waitForFunction(()=>document.querySelector('.gardenButterfly').getAnimations().length>0)
  const first=page.locator('[data-tend="0"]')
  const pot=await first.boundingBox()
  await first.click()
  await page.waitForSelector('.pollinators .leaving')
  await page.waitForFunction(pot=>{
    const r=document.querySelector('.honeyBee:not(.leaving)').parentElement.getBoundingClientRect()
    return Array.from(document.querySelectorAll('.honeyBee:not(.leaving)')).some(el=>{
      const a=el.getAnimations()[0]
      if(!a) return false
      const end=new DOMMatrix(a.effect.getKeyframes().at(-1).transform)
      return Math.abs(r.x+parseFloat(el.style.left)+end.e-pot.x-pot.width/2)<2&&
        Math.abs(r.y+parseFloat(el.style.top)+end.f-pot.y-pot.height/2)<2
    })
  },pot)
  await count(5,4)
  await page.locator('#harvestAll').evaluate(el=>el.click())
  await count(1,1)
  assert.deepEqual(errors,[])
  console.log('Garden visitor counts, varieties, reduced motion and departures passed.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
