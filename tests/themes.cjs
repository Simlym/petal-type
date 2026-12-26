const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:610}})
  page.setDefaultTimeout(5000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const click=s=>page.click(s)
  const read=()=>page.evaluate(()=>JSON.parse(Profiles.store.getItem('petalType.classroom.v1')))
  const street=async()=>{
    await click('#community')
  }
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>{
    state.awards.learn0=true
    save()
    const people=Array.from({length:10},(_,i)=>({name:'小雨',gender:'未设置',role:'同学',py:'xiao yu',lit:false,resident:i===0}))
    for(let i=1;i<=8;i++) people[i].home={plot:i,plan:'forest',hearts:5}
    const life={coins:60,streetOrder:people.map((_,i)=>i)}
    Profiles.store.setItem('petalType.classroom.v1',JSON.stringify({school:'小学',group:'一班',people,life}))
  })
  await click('nav [data-page=classroom]')
  await click('#openLife')
  await click('[data-trip="cottage"]')
  await street()
  assert.equal(await page.locator('#switchStreet').count(),0)
  assert.equal(await page.locator('[data-visit]').count(),9)
  const names=await page.locator('.villageMap [data-locked]').evaluateAll(els=>els.map(el=>el.title))
  assert.equal(new Set(names).size,30)
  const door=await page.getAttribute('[data-locked].atelier','data-door')
  await click('[data-locked].atelier')
  assert.equal(await page.locator('.housing .suite').count(),3)
  await click('#startHouse')
  for(let i=0;i<25 && await page.isVisible('#correct');i++){
    const word=(await page.locator('#visitKeys .syllable').allTextContents()).join('').replace(/[^a-z]/gi,'')
    await page.keyboard.type(word.toLowerCase())
  }
  await click('#confirmHome')
  await street()
  assert.equal(await page.locator('.villageMap').evaluate(el=>el.scrollLeft>0),true)
  await click('.villageMap .igloo')
  await page.selectOption('#swapResident','9')
  const before=(await read()).people[9].home
  await click('#changeHouse')
  await page.waitForSelector('.myRoom.igloo')
  const after=await read()
  assert.equal(after.people[9].home.plot,before.plot)
  assert.equal(after.people[9].home.pieces.filter(p=>p.skin==='atelier').length,3)
  assert.equal(after.people[1].home.hearts,5)
  assert.deepEqual(after.life.streetOrder.slice(0,9),[0,1,2,3,4,5,6,7,8])
  await street()
  await click('.villageMap .mill')
  await page.selectOption('#swapResident','9')
  await page.check('#matchHouse')
  await click('#changeHouse')
  assert.equal((await read()).people[9].home.pieces.filter(p=>p.skin==='mill').length,3)
  await street()
  assert.equal(await page.locator('[data-visit]').count(),10)
  assert.equal(await page.getAttribute('[data-visit="9"]','data-door'),door)
  assert.deepEqual(errors,[])
  console.log('Passed 30 themes, 10 seats, repeated styles, challenge, full street and rehousing.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
