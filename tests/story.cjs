// Run with Node + Playwright, optionally set CHROMIUM_PATH.
const assert = require('node:assert/strict')
const {chromium} = require('playwright')
const path = require('node:path')
const window = {}
global.window = window
require('../web/story-battle.js')
const {create} = window.StoryBattle

// An attainable 40 keys/minute strategy for each stage, including the boss.
for (let n=1;n<=30;n++) {
  const game=create(n,()=>{})
  let result, keys=0, boss=null
  for (let i=0;i<4000 && !result;i++) {
    if (i%30===0) game.type(++keys,1)
    for (const row of [...game.rows,0,1,2,3,4]) if (!game.plants.has(row*9)) game.plant(row*9,1)
    if (n>=7) for (let row=0;row<5;row++) if (!game.plants.has(row*9+1)) game.plant(row*9+1,5)
    result=game.step()
    if (result==='choice') {
      assert.equal(new Set(game.choices).size,3)
      const at=game.time
      assert.equal(game.step(),'choice')
      assert.equal(game.time,at)
      game.choose(game.choices[0])
      result=null
    }
    const leader=game.bugs.find(m=>[5,7,9].includes(m.id))
    if (leader) boss=leader.id
  }
  assert.equal(result,'won','stage '+n)
  assert.equal(boss,({10:5,20:7,30:9})[n]??null)
}
// A completed prompt interrupts the boss, partial spelling does not.
const bossGame=create(10,()=>{})
const king={id:5,row:2,x:4,hp:60,charge:8}
bossGame.bugs.push(king)
bossGame.type(1,0)
assert.equal(king.charge,8)
bossGame.type(2,2)
assert.equal(king.charge,0)
assert.equal(king.hp,58)
bossGame.step()
assert.equal(bossGame.plant(22,4),undefined)
assert.equal(king.hp,46)
assert.equal(bossGame.sun,170)

const moon=create(20,()=>{})
moon.plant(0,0)
for (let i=0;i<161;i++) moon.step()
assert.equal(moon.sun,365)
moon.bugs.push({id:7,x:8,row:0,hp:60,alarm:100,charge:1})
moon.step()
assert.equal(moon.sun,265)
const queen=moon.bugs.find(m=>m.id===7)
queen.charge=moon.time+2
queen.sleep=moon.time+1
moon.step()
assert.ok(Math.abs(queen.charge-moon.time-2)<.0001)
const pond=create(30,()=>{})
assert.ok(pond.plant(12,1))
assert.equal(pond.plant(12,8),undefined)
pond.bugs.push({id:9,x:8,row:0,hp:60,alarm:100,charge:1})
for (let i=0;i<21;i++) pond.step()
assert.equal(pond.plants.get(12).hp,3)
const empty=create(1,()=>{})
assert.ok(empty.plant(0,5))
assert.equal(empty.sun,300)
let result
for (let i=0;i<3000 && !result;i++) result=empty.step()
assert.equal(result,'lost')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:650}})
  const errors=[]
  page.on('pageerror', e=>errors.push(e.message))
  const web=path.resolve(__dirname,'../web')
  await page.route('**/*',route=>{
    const url=new URL(route.request().url())
    assert.equal(url.origin,'https://test.local')
    return route.fulfill({path:path.join(web,url.pathname)})
  })
  const start=Date.UTC(2026,0,1)
  await page.clock.install({time:new Date(start)})
  await page.clock.pauseAt(new Date(start+60000))
  await page.goto('https://test.local/index.html')
  const click=s=>page.locator(s).click({timeout:4000})
  const text=s=>page.locator(s).textContent()
  const enter=async()=>{
    await click('[data-game="4"]')
    await click('#adventure')
  }
  await click('nav [data-page=arcade]')
  await enter()
  assert.equal(await page.locator('[data-stage]:disabled').count(),9)
  await click('[data-stage="1"]')
  assert.equal(await page.locator('.story-grid button').count(),45)
  const tile=i=>click('.story-grid button:nth-child('+i+')')
  await tile(10)
  await page.keyboard.press('7')
  await tile(10)
  assert.equal(await text('#story-sun'),'☀ 300')
  await page.keyboard.press('2')
  for (const i of [10,28,19]) await tile(i)
  await click('#story-go')
  await page.keyboard.press('Escape')
  await page.clock.runFor(2000)
  assert.equal(await page.locator('.pest').count(),0)
  await page.keyboard.press('Escape')
  for (let i=0;i<20;i++) await page.keyboard.press((await text('#story-prompt mark')).toLowerCase())
  await tile(1)
  await tile(37)
  await page.clock.runFor(22000)
  assert.match(await text('#story-overlay'),/守住花园啦！ ★★★/)
  await page.reload()
  await enter()
  assert.equal(await page.locator('[data-stage]:disabled').count(),8)
  for (const subject of ['en','zh']) {
    await click('[data-subject="'+subject+'"]')
    await click('[data-stage="2"]')
    await click('#story-go')
    const target=await text('#story-prompt mark')
    await page.keyboard.press(';')
    assert.equal(await text('#story-prompt mark'),target)
    await page.keyboard.press(target.toLowerCase())
    assert.match(await text('#story-info'),/50%/)
    await page.evaluate(()=>{
      Object.defineProperty(document,'hasFocus',{configurable:true,value:()=>false})
      window.dispatchEvent(new Event('blur'))
      delete document.hasFocus
    })
    assert.match(await text('#story-overlay'),/继续/)
    await click('#story-map')
  }
  await click('[data-subject="letters"]')
  await click('#story-guide')
  assert.equal(await page.locator('.plant-book article').count(),9)
  await click('#guide-back')
  await click('[data-chapter="1"]')
  assert.equal(await page.locator('[data-stage]:disabled').count(),10)
  await click('#endless')
  for (const i of [10,28,1]) await tile(i)
  await click('#story-go')
  for (let i=0;i<20;i++) await page.keyboard.press((await text('#story-prompt mark')).toLowerCase())
  await tile(19)
  await tile(37)
  await page.clock.runFor(40000)
  assert.equal(await page.locator('[data-upgrade]').count(),3)
  await page.keyboard.press('1')
  assert.equal(await page.locator('#story-overlay').isVisible(),false)
  await click('#story-map')
  await page.reload()
  await enter()
  assert.match(await text('#endless'),/最高 2 波/)
  assert.equal(await page.locator('[data-stage]:disabled').count(),8)
  await click('#story-exit')
  await click('#lobby')
  assert.equal(await page.locator('.story-open').count(),0)
  for (const scope of ['resetCampus','resetAll']) {
    for (const id of ['settings','resetProgress',scope,'confirmReset','resetDone']) await click('#'+id)
    const {storyStars:saved,storyEndless}=await page.evaluate(()=>JSON.parse(Profiles.store.getItem('petalType.v4')))
    assert.equal(storyEndless,scope==='resetAll'?0:2)
    assert.equal(saved[0],scope==='resetAll'?undefined:3)
  }
  assert.deepEqual(errors,[])
  console.log('Passed 30 stages, upgrades, endless records, loss, planting, pause, stars, reload and vocabulary.')
}
chromium.launch({executablePath:process.env.CHROMIUM_PATH}).then(async browser=>{
  try {await check(browser)} finally {await browser.close()}
})
