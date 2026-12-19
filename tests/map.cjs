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
  for(const [width,height] of [[900,610],[900,850],[1200,800],[1920,1009],[2560,1080]]) {
    await page.setViewportSize({width,height})
    const issues=await page.evaluate(()=>{
      const bad=[]
      const map=document.querySelector('.campusMap')
      const rect=map.getBoundingClientRect()
      if(rect.width<innerWidth*.97 || rect.height<innerHeight*.64) bad.push('map too small')
      if(document.documentElement.scrollWidth>innerWidth || document.documentElement.scrollHeight>innerHeight+1) bad.push('overflow')
      for(const b of map.querySelectorAll('button')) {
        const target=b.getBoundingClientRect()
        const label=b.firstChild.getBoundingClientRect()
        if(label.left<target.left || label.right>target.right || label.bottom>rect.bottom) bad.push(b.textContent)
        for(const r of [label,target]) {
          const hit=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)
          if(hit?.closest('button')!==b) bad.push('unreachable '+b.textContent)
        }
      }
      return bad
    })
    assert.deepEqual(issues,[],width+' x '+height+': '+issues)
  }
  await page.setViewportSize({width:900,height:610})
  const places={0:'.seats',4:'.morning',5:'.playtime',6:'.runner',7:'.parcel',8:'.scene8',9:'.scene9',
    10:'[data-chapter]',11:'.scene11',12:'.shopSlip',13:'.tray',14:'.outingChoices .petPal',15:'.outingChoices',
    16:'.outingChoices',cottage:'.myRoom',closet:'#wearer'}
  assert.equal(await page.locator('.landmark').count(),Object.keys(places).length)
  for(const [id,scene] of Object.entries(places)) {
    await click(`.landmark[data-trip="${id}"]`)
    await page.waitForSelector(scene)
    if(id!=='0') {
      assert.equal(await page.getAttribute('.sceneTabs [aria-pressed=true]','data-scene'),id)
      assert.ok(await page.locator('.campusBar').evaluate(el=>el.scrollWidth<=el.clientWidth))
    }
    await click('#campusHome')
  }
  const tab=id=>click(`[data-scene="${id}"]`)
  const groups=[[4,7,9],[5,6],[8,10,11],[12,13],[14,'cottage','closet'],[15,16]]
  for(const group of groups) {
    await click(`.landmark[data-trip="${group[0]}"]`)
    for(const id of [...group.slice(1),group[0]]) {
      await tab(id)
      await page.waitForSelector(places[id])
      assert.equal(await page.getAttribute('.sceneTabs [aria-pressed=true]','data-scene'),String(id))
    }
    await click('#campusHome')
  }
  // Changing buildings must also cancel any pending answer animation.
  await page.clock.install()
  await click('.landmark[data-trip="12"] span')
  await page.keyboard.type(await page.textContent('.spelling div'))
  await tab(13)
  await page.clock.runFor(1200)
  await page.waitForSelector('.tray')
  assert.equal(await page.textContent('.sceneTabs b'),'1 / 5')
  await click('#campusHome')
  await click('#mapAlbum')
  await page.waitForSelector('.album')
  await click('#campusHome')
  assert.deepEqual(errors,[])
  console.log('Passed full-window map, 16 building and label targets, direct navigation and return.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
