const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:1920,height:1080},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(10000)
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  const click=s=>page.click(s)
  const visit=async (selector,name,scene)=>{
    if(selector) await click(selector)
    const stage=page.locator(scene)
    await stage.waitFor()
    const game=['class','grading','photo','gate','dialogue','mail','words','story','detective','pets','review','lunch','shop','closet','fashion','song','studio'].includes(name) || name.endsWith('-game')
    assert.equal(await page.isHidden('body > header'),game,name)
    if(game) assert.equal(await page.locator('main').evaluate(el=>el.getBoundingClientRect().top),0,name)
    for(const [width,height] of [[900,650],[2560,1080],[1920,1080]]) {
      await page.setViewportSize({width,height})
      const panel=['.gardenSide','.campusMap','.district'].indexOf(scene)
      if(panel>=0) await page.waitForFunction(index=>{
        const vista=document.querySelector('.campusVista')
        return vista.scrollLeft===index*vista.clientWidth
      },panel)
      const issues=await stage.evaluate(el=>{
        const problems=[]
        const rect=el.getBoundingClientRect()
        if(Math.abs(rect.x)>1 || Math.abs(rect.right-innerWidth)>1) problems.push([rect.x,rect.right])
        if(document.documentElement.scrollWidth>innerWidth) problems.push('horizontal scroll')
        if(rect.bottom>innerHeight+1) problems.push('stage bottom '+rect.bottom)
        for(const bar of document.querySelectorAll('#classroom:not([hidden]) > :is(.classTabs,.classPrompt,.gradeCourse)')) {
          if(bar.scrollWidth>bar.clientWidth+1) problems.push(bar.className+' overflow')
          if(bar.getBoundingClientRect().bottom>innerHeight+1) problems.push(bar.className+' bottom')
        }
        return problems
      })
      if(issues.length) errors.push({name,width,issues})
    }
    if(process.env.CAMPUS_SHOTS) await page.screenshot({path:path.join(process.env.CAMPUS_SHOTS,name+'.jpg')})
  }
  await visit(null,'map','.campusMap')
  await visit('#toGarden','garden','.gardenSide')
  await click('#leaveGarden')
  await visit('#returnDistrict','district','.district')
  await visit('#gameBuilding img','arcade','.arcadeRoom')
  await click('#backDistrict')
  await click('#backSchool')
  await visit('.landmark.school','class','.lesson')
  await visit('[data-mode="17"]','grading','.gradeDesk')
  await visit('[data-mode="3"]','photo','.photo')
  await click('#campusHome')
  await visit('#openLife','directory','.activityGrid')
  await visit('#dayPlan','schedule','.schoolDay')
  await visit('#lifeReport','report','.lifeReport')
  await click('#lifeHome')
  for(const [id,name,selector] of [
    [4,'gate','.morning'],[9,'dialogue','.scene9'],[7,'mail','.scene7'],
    [8,'words','.scene8'],[10,'story','.storyHub'],[15,'detective','.outingChoices'],
    [11,'review','.scene11'],[14,'pets','.outingChoices'],[13,'lunch','.scene13'],
    [12,'shop','.scene12'],['closet','closet','.dressing'],['cottage','house','.living']
  ]) {
    await visit('.directory [data-trip="'+id+'"]',name,selector)
    if([14,15].includes(id)) await visit('[data-option="0"]',name+'-game','.scene'+id)
    if(id===10) await visit('[data-chapter="0"]','story-game','.scene10')
    if(id==='cottage') await visit('#roomEdit','decorate','.lifeHub.cottage')
    if(id==='closet') {
      await visit('#catwalk','fashion','.showRoom')
      await click('#toCloset')
    }
    await click('#campusHome')
    await click('#openLife')
  }
  await click('#campusHome')
  await visit('#mapMall','mall','.mall')
  await click('#campusHome')
  await visit('#musicHouse','music','#musicRoom')
  await visit('#playPiano','song','#exercise')
  await visit('#pick','library','#library')
  await click('#backRoom')
  await visit('#recordingDesk','studio','#studio')
  assert.deepEqual(errors,[])
  console.log('Passed edge-to-edge campus scenes at 900, 1920 and 2560 pixels.')
}

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
