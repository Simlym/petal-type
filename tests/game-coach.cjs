const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const openActivity=require('./open-activity.cjs')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:610}})
  page.setDefaultTimeout(12000)
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  const click=s=>page.click(s)
  const type=s=>page.keyboard.type(s.toLowerCase())
  const shot=async name=>{
    if(process.env.ARCADE_SHOTS) {
      await page.waitForTimeout(350)
      await page.screenshot({path:path.join(process.env.ARCADE_SHOTS,'coach-'+name+'.png')})
    }
  }
  const face=page.locator('.coachFace')
  const mood=()=>face.getAttribute('data-mood')
  const fit=async()=>{
    const hit=await page.evaluate(()=>{
      const bounds=Array.from(document.querySelectorAll('.coachFace,#speech'),e=>e.getBoundingClientRect())
      const counters=Array.from(document.querySelectorAll('.game-foot b,.live span'))
      return counters.filter(el=>{
        const r=el.getBoundingClientRect()
        return bounds.some(b=>b.left<r.right && b.right>r.left && b.top<r.bottom && b.bottom>r.top)
      }).map(el=>el.id)
    })
    assert.deepEqual(hit,[])
  }
  await page.goto(process.env.ARCADE_TEST_URL || pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>{
    const {archive}=Classroom.playerRoster(null)
    archive.life={companion:1}
    archive.people[1].avatar=11
    Profiles.store.setItem('petalType.classroom.v1',JSON.stringify(archive))
  })
  await openActivity(page,'arcade')
  await click('#chooseBank')
  await click('[data-bank-game=mole]')
  await click('[data-source=home]')
  await click('#bankStart')
  assert.equal(await mood(),'ready')
  assert.equal(await page.evaluate(()=>Classroom.gameCast().peer.avatar),11)
  const next=()=>page.textContent('.burrow.up b')
  const hit=async n=>{for(let i=0;i<n;i++) await type(await next())}
  await type('zz')
  assert.equal(await mood(),'think')
  assert.match(await page.textContent('#speech'),/手食指/)
  await shot('teacher')
  await fit()
  await hit(1)
  assert.equal(await mood(),'thanks')
  await hit(2)
  assert.equal(await mood(),'clap')
  await hit(2)
  assert.equal(await mood(),'dance')
  assert.equal(await face.locator('svg').getAttribute('data-pet'),'1')
  assert.match(await page.textContent('#speech'),/豆豆/)
  await shot('pet')
  await page.keyboard.press('Escape')
  assert.ok(await face.evaluate(el=>el.classList.contains('resting')))
  await type('z')
  assert.equal(await mood(),'dance')
  await page.keyboard.press('Escape')
  await hit(5)
  assert.equal(await mood(),'cheer')
  await shot('cheer')
  await hit(2)
  await page.waitForSelector('.game-end')
  assert.equal(await face.count(),0)
  assert.deepEqual(await page.evaluate(()=>{
    const r=state.gameRecords['mole0.letters.bank'].last
    return [r.correct,r.attempts,r.score]
  }),[12,14,120])
  await click('#lobby')
  await page.evaluate(()=>state.animate=false)
  await click('[data-art=road]')
  await type('zz')
  assert.equal(await mood(),'think')
  assert.equal(await face.locator('[data-reaction]').count(),0)
  await click('#lobby')
  await page.evaluate(()=>state.animate=true)
  await click('[data-art=rally]')
  await click('#launch')
  await page.waitForSelector('#rush[data-phase=playing]')
  await type('zz')
  await shot('race')
  await fit()
  assert.equal(await mood(),'think')
  await click('#lobby')
  assert.equal(await face.count(),0)
  await click('[data-level="1"]')
  await click('[data-art=mole]')
  await hit(2)
  const score=await page.textContent('#score')
  await page.waitForSelector('.coachFace[data-mood=listen]')
  assert.equal(await page.textContent('#score'),score)
  await hit(1)
  assert.equal(await mood(),'listen')
  await hit(2)
  assert.equal(await mood(),'clap')
  await click('#lobby')
  assert.deepEqual(errors,[])
}
chromium.launch({executablePath:process.env.CHROMIUM_PATH}).then(async browser=>{
  try {await check(browser);console.log('Passed cast, streaks, retries, pause, animation preference, counters and exit.')}
  finally {await browser.close()}
}).catch(e=>{console.error(e);process.exitCode=1})
