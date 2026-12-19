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
  await click('nav [data-page=classroom]')
  const groups={'教学楼':[0],'图书馆':[8,10,15,11],'操场':[5,6,16],'校门口':[4,9,7],
    '生活小屋':['closet','cottage',14],'食堂':[13,12]}
  const openPlace=name=>page.locator('summary').filter({hasText:name}).click()
  const places={0:'.seats',4:'.morning',5:'.playtime',6:'.runner',7:'.parcel',8:'.scene8',9:'.scene9',
    10:'[data-chapter]',11:'.scene11',12:'.shopSlip',13:'.tray',14:'.outingChoices .petPal',15:'.outingChoices',
    16:'.outingChoices',cottage:'.myRoom',closet:'#wearer'}
  const ids=async selector=>page.locator(selector).evaluateAll(buttons=>buttons.map(b=>b.dataset.trip))
  const expected=Object.keys(places).sort()
  assert.equal(await page.locator('.landmark').count(),6)
  assert.deepEqual((await ids('.campusMap [data-trip]')).sort(),expected)
  for(const [width,height] of [[900,610],[900,850],[1200,800],[1920,1009],[2560,1080]]) {
    await page.setViewportSize({width,height})
    for(const name of Object.keys(groups)) {
      if(name!=='教学楼') await openPlace(name)
      const issues=await page.evaluate(()=>{
        const bad=[]
        const map=document.querySelector('.campusMap')
        const rect=map.getBoundingClientRect()
        if(rect.width<innerWidth*.97 || rect.height<innerHeight*.64) bad.push('map too small')
        if(document.documentElement.scrollWidth>innerWidth || document.documentElement.scrollHeight>innerHeight+1) bad.push('overflow')
        for(const b of map.querySelectorAll('.landmark span,details[open] button')) {
          const r=b.getBoundingClientRect()
          const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
          if(!b.contains(hit) || r.left<rect.left || r.right>rect.right || r.top<rect.top || r.bottom>rect.bottom) bad.push(b.textContent)
        }
        return bad
      })
      assert.deepEqual(issues,[],width+' x '+height+' '+name+': '+issues)
      if(name!=='教学楼') {
        assert.deepEqual(await ids('details[open] button'),groups[name].map(String))
        await page.keyboard.press('Escape')
        assert.equal(await page.locator('details[open]').count(),0)
      }
    }
  }
  await page.setViewportSize({width:900,height:610})
  await openPlace('图书馆')
  await openPlace('操场')
  assert.equal(await page.locator('details[open]').count(),1)
  await page.locator('.campusMap').click({position:{x:15,y:15}})
  assert.equal(await page.locator('details[open]').count(),0)
  await click('#openLife')
  assert.deepEqual((await ids('.directory [data-trip]')).sort(),expected)
  for(const [name,group] of Object.entries(groups)){
    const row=page.locator('.directoryRow').filter({hasText:name})
    assert.deepEqual(await row.locator('button').evaluateAll(bs=>bs.map(b=>b.dataset.trip)),group.map(String))
  }
  await click('#campusHome')
  for(const [name,group] of Object.entries(groups)) {
    for(const id of group) {
      if(name!=='教学楼') await openPlace(name)
      await click('.campusMap [data-trip="'+id+'"]')
      await page.waitForSelector(places[id])
      if(id!==0){
        const tabs=page.locator('.sceneTabs')
        assert.equal(await tabs.getAttribute('aria-label'),name)
        assert.deepEqual(await tabs.locator('button').evaluateAll(bs=>bs.map(b=>b.dataset.scene)),group.map(String))
        assert.equal(await page.getAttribute('.sceneTabs [aria-pressed=true]','data-scene'),String(id))
        assert.ok(await page.locator('.campusBar').evaluate(el=>el.scrollWidth<=el.clientWidth),name)
        const next=group[(group.indexOf(id)+1)%group.length]
        await click('[data-scene="'+next+'"]')
        await page.waitForSelector(places[next])
      }
      await click('#campusHome')
    }
  }
  await page.clock.install()
  await openPlace('食堂')
  await click('.placeMenu [data-trip="12"]')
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
  console.log('Passed full-window map, six locations, unique activity assignments, directory and navigation.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
