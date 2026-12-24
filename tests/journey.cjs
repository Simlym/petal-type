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
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>{
    state.awards.learn0=true
    save()
    const people=Array.from({length:41},(_,i)=>({name:['小雨','小雨','乐乐','明明','可可','小兰'][i%6],gender:'未设置',role:i===40?'老师':'同学',py:'xiao yu',lit:false}))
    people[1].resident=true
    people[2].home={plot:7,plan:"forest",hearts:10}
    Profiles.store.setItem('petalType.classroom.v1',JSON.stringify({school:'小学',group:'一班',people,life:{coins:60,houseKeys:1}}))
  })
  await click('nav [data-page=classroom]')
  await community()
  const discovery=['rocket','bamboo','cookie','oasis','express','toadstool']
  await page.selectOption('#streetNo','2')
  for(const theme of discovery) assert.equal(await page.locator('[data-locked].'+theme).count(),1)
  await page.selectOption('#streetNo','1')
  assert.match(await page.locator('[data-visit="2"]').getAttribute('class'),/forest/)
  assert.equal(await page.locator('[data-visit="2"] .homeTrim circle').count(),12)
  await click('[data-locked].igloo')
  assert.equal(await page.locator('#movePlan option').count(),18)
  await page.selectOption('#movePlan','balloon')
  await page.selectOption('#moveIn','0')
  await click('#confirmHome')
  const bed='.myRoom [data-type=oakBed]'
  assert.equal(await page.locator(bed).count(),1)
  const theme=async plan=>{
    await click('#letter')
    await page.selectOption('#newPlan',plan)
    await click('#changePlan')
    await page.waitForSelector('.myRoom.'+plan)
  }
  for(const plan of [...discovery,'igloo','mill','gardenCourt','pumpkin','balloon','submarine']) {
    await theme(plan)
    await click('#roomEdit')
    await click('#suitePicker')
    await click('#matchSuite')
    assert.equal(await page.locator('.suitePreview .suite').count(),3)
    assert.ok(await page.locator(".suitePreview [data-type=oakBed] svg").evaluate(el=>el.clientWidth>100))
    await page.locator('#upright').check()
    await page.locator('#placeSuite').check()
    const atlas=discovery.includes(plan)?'discovery':'front'
    assert.equal(await page.locator('.suitePreview image[href="art/beds-'+atlas+'.png"]').count(),1)
    await click('#applySuite')
    assert.equal((await read()).people[0].home.pieces.find(p=>p.type==='oakBed').upright,true)
    assert.equal((await read()).people[0].home.pieces.find(p=>p.type==='desk').skin,plan)
    await click('#roomEdit')
    assert.equal(await page.locator(bed).count(),1)
    assert.match(await page.locator('.myRoom').evaluate(el=>getComputedStyle(el).backgroundImage),/rooms-/)
  }
  await click('#roomEdit')
  await click('#suitePicker')
  await page.selectOption('[data-style="0"]','mill')
  await click('#cancelSuite')
  assert.equal((await read()).people[0].home.pieces.find(p=>p.type==='oakBed').skin,'submarine')
  await click(bed)
  await click('[data-edit=flip]')
  await click('[data-edit=store]')
  await click('#roomEdit')
  await theme('forest')
  await theme('igloo')
  assert.equal(await page.locator(bed).count(),0)
  const home=(await read()).people[0].home
  assert.equal(home.pieces.filter(p=>p.type==='oakBed').length,1)
  assert.equal(home.pieces.find(p=>p.type==='oakBed').flip,true)
  assert.equal(home.plot,1207)
  assert.deepEqual(errors,[])
  console.log('Passed journey themes, legacy home, upgrades and bed storage.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
