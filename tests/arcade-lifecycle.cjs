const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const openActivity=require('./open-activity.cjs')

async function check(browser) {
  const page=await browser.newPage()
  page.setDefaultTimeout(10000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(process.env.ARCADE_TEST_URL || pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await openActivity(page,'arcade')
  await page.evaluate(()=>{
    window.events=[]
    const log=name=>()=>events.push(name)
    Arcade.activate({key:c=>events.push(c),theme:()=>'meadow',acceptsDigits:()=>true,
      pauseOnComposition:true,pause:log('pause'),togglePause:log('toggle'),leave:log('leave')})
    try {Arcade.activate({})} catch {events.push('rejected')}
  })
  await page.keyboard.type('z4')
  await page.keyboard.press('Escape')
  const log=await page.evaluate(()=>{
    Arcade.composing()
    Arcade.mount()
    Arcade.leave()
    Arcade.key('F')
    return events
  })
  assert.deepEqual(log,['rejected','Z','4','toggle','pause','leave'])
  await page.click('[data-art=orchard]')
  await page.click('#adventure')
  assert.deepEqual(await page.evaluate(()=>[Rush.active(),GardenStory.active(),Arcade.acceptsDigits()]),[false,true,true])
  await page.click('#story-exit')
  assert.deepEqual(await page.evaluate(()=>[Rush.active(),GardenStory.active(),Arcade.acceptsDigits()]),[true,false,false])
  await page.click('#lobby')
  await page.click('[data-art=road]')
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(()=>Arcade.theme()),'paused')
  await page.click('#lobby')
  assert.equal(await page.evaluate(()=>Arcade.theme()),'meadow')
  assert.deepEqual(errors,[])
}
chromium.launch({executablePath:process.env.CHROMIUM_PATH}).then(async browser=>{
  try {await check(browser);console.log('Passed controller ownership, input, pause, exit and mode switches.')}
  finally {await browser.close()}
}).catch(e=>{console.error(e);process.exitCode=1})
