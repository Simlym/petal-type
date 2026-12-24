const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:610}})
  page.setDefaultTimeout(4000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const click=s=>page.click(s)
  const read=()=>page.evaluate(()=>JSON.parse(Profiles.store.getItem('petalType.classroom.v1')))
  const offset=()=>page.locator('.campusVista').evaluate(el=>el.scrollLeft)
  async function pan(x,y,dx,dy) {
    await page.mouse.move(x,y)
    await page.mouse.down({button:'right'})
    await page.mouse.move(x+dx,y+dy,{steps:8})
    await page.mouse.up({button:'right'})
    assert.equal(await page.locator('.panning').count(),0)
  }
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>{
    const people=['小雨','明明','小兰'].map(name=>({name,gender:'未设置',role:'同学',py:'xiao yu',lit:false}))
    people[0].resident=true
    people[1].home={plan:'moon',hearts:7}
    Profiles.store.setItem('petalType.classroom.v1',JSON.stringify({
      school:'小学',group:'一班',people,life:{coins:60,streetOrder:[2,0,1,3,4,5]}
    }))
  })
  await click('nav [data-page=classroom]')
  assert.equal(await page.locator('#toDistrict').count(),0)
  const enter=()=>pan(page.viewportSize().width-40,300,80-page.viewportSize().width,0)
  const before=await read()
  await pan(820,300,-400,0)
  assert.equal(await offset(),400)
  await pan(750,390,-560,-135)
  assert.equal(await offset(),900)
  const streetTop=()=>page.locator('.villageMap').evaluate(el=>el.scrollTop)
  assert.equal(await streetTop(),0)
  assert.equal(await page.locator('.residentHouse').getAttribute('data-door'),'1')
  assert.equal(await page.locator('[data-visit="1"]').getAttribute('data-door'),'0')
  await pan(340,440,0,-200)
  assert.equal(await streetTop(),0)
  await page.mouse.wheel(0,200)
  await page.waitForFunction(()=>document.querySelector('.villageMap').scrollTop===200)
  await pan(50,250,800,120)
  assert.equal(await offset(),0)
  assert.deepEqual(await read(),before)
  await enter()
  await page.waitForFunction(()=>document.querySelector('.campusVista').scrollLeft===900)
  assert.equal(await streetTop(),200)
  await page.mouse.wheel(0,-200)
  await page.waitForFunction(()=>document.querySelector('.villageMap').scrollTop===0)
  for(const width of [900,1500,1920,1280]) {
    await page.setViewportSize({width,height:720})
    await page.waitForFunction(()=>document.querySelector('.campusVista').scrollLeft===innerWidth)
    assert.ok(await page.evaluate(()=>{
      const bar=document.querySelector('.streetBar').getBoundingClientRect()
      const daily=document.querySelector('.daily').getBoundingClientRect()
      const plot=document.querySelector('.townPlot').getBoundingClientRect()
      if(Math.abs(bar.bottom-innerHeight)>1 || bar.top!==daily.top || plot.width>innerWidth/5) return false
      const edge=document.querySelector('.campusMap').getBoundingClientRect().right
      return Math.abs(document.querySelector('.districtLawn').getBoundingClientRect().left-edge)<1
    }))
    assert.ok(await page.locator('.townPlot').evaluateAll(plots=>plots.every(plot=>{
      const image=plot.querySelector('.facade').getBoundingClientRect()
      const caption=plot.querySelector('span').getBoundingClientRect()
      const plaque=plot.querySelector('.housePlaque')?.getBoundingClientRect()
      const person=plot.querySelector('.figure')?.getBoundingClientRect()
      return image.width>=plot.clientWidth*.95 && image.bottom>caption.bottom &&
        caption.top>image.top+image.height*.7 && (!person || person.bottom<=caption.top) &&
        (!plaque || (plaque.top>image.top && plaque.bottom<image.top+image.height*.25))
    })),String(width))
  }
  await click('#classCentre')
  await click('#closeCentre')
  await page.dragAndDrop('[data-visit="1"]','[data-door="3"]')
  assert.deepEqual((await read()).life.streetOrder.slice(0,4),[3,0,1,2])
  await click('[data-locked="1"]')
  await click('#startHouse')
  for(let i=0;i<22 && await page.isVisible('#correct');i++) {
    const word=(await page.locator('#visitKeys .syllable').allTextContents()).join('').replace(/[^a-z]/gi,'')
    await page.keyboard.type(word.toLowerCase())
  }
  await page.waitForSelector('#confirmHome')
  await click('.closeLetter')
  await page.reload()
  await enter()
  await click('[data-assign="1"]')
  await click('#confirmHome')
  await page.waitForSelector('.visitingHome')
  const after=await read()
  assert.equal(after.people[1].home.hearts,7)
  assert.equal(after.people[2].home.plot,1)
  assert.equal(after.life.coins,60)
  await click('#community')
  assert.equal(await page.locator('[data-visit="2"]').getAttribute('data-door'),'2')
  await click('#campusHome')
  await click('#returnDistrict')
  assert.equal(await page.locator('.streetBar #ownHome').count(),0)
  await click('#backSchool')
  assert.equal(await offset(),0)
  await click('#returnDistrict')
  await page.locator('.villageMap').evaluate(el=>el.scrollTop=60)
  const house=await page.locator('.residentHouse').boundingBox()
  await page.mouse.click(house.x+house.width/2,house.y+house.height*.75)
  await page.waitForSelector('.living:not(.visitingHome)')
  assert.equal(await page.textContent('#campusHome'),'‹ 回社区')
  assert.equal(await page.locator('[data-scene]').count(),0)
  await click('#campusHome')
  await page.waitForFunction(()=>document.querySelector('.campusVista').scrollLeft===innerWidth)
  assert.equal(await streetTop(),60)
  assert.equal(await page.locator('.residentHouse').getAttribute('data-door'),'1')
  assert.deepEqual(errors,[])
  console.log('Passed district panning, legacy street order, swaps, building, reload, visits and shortcuts.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
