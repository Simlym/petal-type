const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

async function check(browser) {
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(4000)
  const click=s=>page.click(s)
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  assert.deepEqual(await page.locator('nav button').allTextContents(),['快乐校园','打字闯关','词语练习'])
  const house=await page.locator('#musicHouse').boundingBox()
  const campus=await page.locator('.campusMap').boundingBox()
  await page.mouse.click(house.x+house.width/2,house.y+house.height/2-campus.height*.07)
  await click('#backCampus')
  await click('#returnDistrict')
  await page.waitForSelector('.mapBar[data-scene=district]')
  assert.equal(await page.isVisible('#manage'),false)
  await click('#gameBuilding img')
  await click('#backDistrict')
  await page.waitForSelector('.mapBar[data-scene=district]')
  await click('#backSchool')
  await page.waitForSelector('.mapBar[data-scene=school]')
  assert.equal(await page.isVisible('#manage'),true)
  await page.reload()
  const groups={'教学楼':[0],'图书馆':[8,10,15,11],'操场':[5,6,16],'校门口':[4,9,7],
    '生活小屋':['closet',14],'食堂':[13,12]}
  const openPlace=name=>page.locator('.landmark').filter({hasText:name}).click()
  const places={0:'.seats',4:'.morning',5:'.playtime',6:'.runner',7:'.parcel',8:'.scene8',9:'.scene9',
    10:'[data-chapter]',11:'.scene11',12:'.shopSlip',13:'.tray',14:'.outingChoices .petPal',15:'.outingChoices',
    16:'.outingChoices',cottage:'.myRoom',closet:'#wearer'}
  const ids=async selector=>page.locator(selector).evaluateAll(buttons=>buttons.map(b=>b.dataset.trip))
  const expected=Object.keys(places).sort()
  assert.equal(await page.locator('.campusMap .landmark').count(),7)
  assert.deepEqual(await page.locator('.campusMap .landmark span').allTextContents(),[...Object.keys(groups),"音乐小屋"])
  assert.deepEqual(await ids('.campusMap [data-trip]'),Object.values(groups).map(g=>String(g[0])))
  for(const [width,height] of [[900,610],[900,850],[900,960],[1200,800],[1920,1009],[2560,1080]]) {
    await page.setViewportSize({width,height})
    // ResizeObserver restores the current panel after the viewport changes.
    await page.waitForFunction(()=>{
      const vista=document.querySelector('.campusVista')
      return vista.scrollLeft===vista.clientWidth
    })
    const issues=await page.evaluate(()=>{
      const bad=[]
      const map=document.querySelector('.campusMap')
      const rect=map.getBoundingClientRect()
      const bar=document.querySelector('.mapBar')
      if(bar.scrollWidth>bar.clientWidth) bad.push('toolbar overflow')
      if(document.documentElement.scrollWidth>innerWidth || document.documentElement.scrollHeight>innerHeight+1) bad.push('overflow')
      for(const b of map.querySelectorAll('.landmark span')) {
        const r=b.getBoundingClientRect()
        const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
        if(!b.contains(hit) || r.left<rect.left || r.right>rect.right || r.top<rect.top || r.bottom>rect.bottom) bad.push(b.textContent)
        const music=b.closest('#musicHouse')
        const building=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2-rect.height*(music ? .07 : .13))
        if(building.closest('.landmark')!==music) bad.push('building click: '+b.textContent)
      }
      return bad
    })
    assert.deepEqual(issues,[],width+' x '+height+': '+issues)
    const vista=await page.locator('.campusVista').boundingBox()
    assert.equal(vista.x,0)
    assert.equal(vista.width,width)
    await openPlace('教学楼')
    const room=await page.locator('.room').boundingBox()
    assert.ok(room.x>=0 && room.y+room.height<=height)
    await click('#campusHome')
  }
  await page.setViewportSize({width:900,height:610})
  await page.waitForFunction(()=>document.querySelector('.campusVista').scrollLeft===innerWidth)
  await click('.patPal')
  assert.match(await page.textContent('.patPal span'),/喵/)
  const start=await page.locator('.patPal').boundingBox()
  await click('.throwToy')
  await page.waitForSelector('.mapPal[data-pose=jump]')
  assert.ok((await page.locator('.patPal').boundingBox()).x>start.x)
  assert.match(await page.textContent('.patPal span'),/接住/)
  await page.emulateMedia({reducedMotion:'reduce'})
  await click('.patPal')
  await click('.throwToy')
  assert.equal(await page.locator('.mapPal').getAttribute('data-pose'),'jump')
  assert.ok(Math.abs((await page.locator('.patPal').boundingBox()).x-start.x)<2)
  await page.emulateMedia({reducedMotion:'no-preference'})
  await click('.patPal')
  await click('.visitPets')
  await page.waitForSelector(places[14])
  await click('#campusHome')
  await click('#openLife')
  assert.deepEqual((await ids('.directory [data-trip]')).sort(),expected)
  for(const [name,group] of Object.entries({...groups,'成长社区':['cottage']})){
    const row=page.locator('.directoryRow').filter({hasText:name})
    assert.deepEqual(await row.locator('button').evaluateAll(bs=>bs.map(b=>b.dataset.trip)),group.map(String))
  }
  await click('[data-trip="cottage"]')
  assert.equal((await page.textContent('.lifeBar strong')).trim(),'我的成长小屋')
  assert.equal(await page.locator('.sceneTabs').count(),0)
  await click('#campusHome')
  for(const [name,group] of Object.entries(groups)) {
    await openPlace(name)
    for(const id of group){
      if(id!==group[0]) await click('[data-scene="'+id+'"]')
      await page.waitForSelector(places[id])
      assert.equal(await page.textContent('#campusHome'),'‹ 地图')
      if(id!==0){
        const tabs=page.locator('.sceneTabs')
        assert.equal(await tabs.getAttribute('aria-label'),name)
        assert.equal(await page.locator('#campusHome + .sceneTabs > button:first-child').count(),1)
        assert.deepEqual(await tabs.locator('button').evaluateAll(bs=>bs.map(b=>b.dataset.scene)),group.map(String))
        assert.equal(await page.getAttribute('.sceneTabs [aria-pressed=true]','data-scene'),String(id))
        assert.ok(await page.locator('.campusBar').evaluate(el=>el.scrollWidth<=el.clientWidth),name)
      }
    }
    await click('#campusHome')
  }
  await page.clock.install()
  await openPlace('食堂')
  await click('[data-scene="12"]')
  await page.keyboard.type(await page.textContent('.spelling div'))
  await click('[data-scene="13"]')
  await page.clock.runFor(1200)
  await page.waitForSelector('.tray')
  assert.equal(await page.textContent('.sceneTabs b'),'1 / 5')
  await click('#campusHome')
  await click('#mapAlbum')
  await page.waitForSelector('.album')
  await click('#campusHome')
  assert.deepEqual(errors,[])
  console.log('Passed map and classroom alignment, seven locations, unique activity assignments, directory and navigation.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
