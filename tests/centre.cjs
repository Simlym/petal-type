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
    if(await page.isVisible('#friends')) await click('#friends')
    await click('#community')
  }
  const fits=async()=>assert.ok(await page.evaluate(()=>document.querySelector('#classroom').getBoundingClientRect().bottom<=innerHeight && document.documentElement.scrollWidth<=innerWidth))
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>{
    state.awards.learn0=true
    save()
    const people=Array.from({length:41},(_,i)=>({name:['小雨','小雨','乐乐','明明','可可','小兰'][i%6],gender:'未设置',role:i===40?'老师':'同学',py:'xiao yu',lit:false}))
    Profiles.store.setItem('petalType.classroom.v1',JSON.stringify({school:'小学',group:'一班',people,life:{coins:200}}))
  })
  await click('nav [data-page=classroom]')
  await community()

  await fits()
  await click('#classCentre')
  await page.evaluate(()=>{
    const write=Profiles.store.setItem
    Profiles.store.setItem=()=>{Profiles.store.setItem=write;throw Error('quota')}
  })
  await click('#buildHall')
  assert.equal((await read()).life.coins,200)
  for(let i=0;i<4;i++) await click('#buildHall')
  assert.ok(await page.isVisible('#useHall'))
  await click('[data-centre="1"]')
  await click('[data-theme="2"]')
  await click('#buySet')
  assert.ok(await page.isDisabled('#buySet'))
  assert.equal((await read()).life.coins,20)
  await click('#closeCentre')
  await click('#ownHome')
  await click('#roomEdit')
  await click('#warehouse')
  await click('[data-move="16"]')
  await click('#themeShop')
  await click('[data-centre="2"]')
  await click('#saveMemory')
  assert.ok(await page.isDisabled('#saveMemory'))
  await click('#closeCentre')
  await click('[data-move="16"]')
  await page.reload()
  await community()
  await click('#classCentre')
  assert.ok(await page.isVisible('#useHall'))
  await click('[data-centre="2"]')
  await page.selectOption('#memoryPage','0')
  assert.ok(await page.isVisible('.classCentre [data-type="theme-8"]'))
  assert.equal((await read()).life.pieces.find(p=>p.id===16).point,null)
  assert.deepEqual(errors,[])
  console.log('Passed construction, rollback, theme sets and independent memories.')
}

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
