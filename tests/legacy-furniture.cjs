const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:610}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(4500)
  const click=s=>page.click(s)
  const read=()=>page.evaluate(()=>JSON.parse(Profiles.store.getItem('petalType.classroom.v1')))
  const community=async()=>{
    await click('#openLife')
    await click('[data-trip="cottage"]')
    await click('#community')
  }
  const fits=async()=>assert.ok(await page.evaluate(()=>document.querySelector('#classroom').getBoundingClientRect().bottom<=innerHeight && document.documentElement.scrollWidth<=innerWidth))
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>{
    state.awards.learn0=true
    save()
    const people=Array.from({length:41},(_,i)=>({name:['小雨','小雨','乐乐','明明','可可','小兰'][i%6],gender:'未设置',role:i===40?'老师':'同学',py:'xiao yu',lit:false}))
    Profiles.store.setItem('petalType.classroom.v1',JSON.stringify({school:'小学',group:'一班',people,life:{coins:100,plan:"rainbow",pieces:[{id:16,type:"theme-8",point:null,size:100}],publicRooms:{0:2},memories:[{date:"2025-01-01"}]}}))
  })
  await click('nav [data-page=classroom]')
  await community()

  await fits()
  assert.equal(await page.locator('#classCentre').count(),0)
  await click('#ownHome')
  await click('#roomEdit')
  assert.equal(await page.locator('#themeShop,#buySet').count(),0)
  assert.equal(await page.locator('#suitePicker').count(),0)
  await click('[data-shelf="-1"]')
  assert.equal(await page.locator('[data-suite]').count(),30)
  await click('#warehouse')
  await click('[data-move="16"]')
  await click('#roomEdit')
  const sofa=page.locator('.myRoom [data-type="theme-8"]')
  await sofa.press('Enter')
  assert.equal(await page.locator('dialog[open]').count(),0)
  await page.reload()
  await community()
  await click('#ownHome')
  assert.ok(await sofa.isVisible())
  const {life}=await read()
  assert.equal(life.coins,100)
  assert.equal(life.publicRooms[0],2)
  assert.equal(life.memories.length,1)
  assert.deepEqual(errors,[])
  console.log('Passed matching furniture and legacy item placement after reload.')
}

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
