// Run with Node + Playwright, optionally set CHROMIUM_PATH.
const assert = require('node:assert/strict')
const {chromium} = require('playwright')
const path = require('node:path')
const window = {}
global.window = window
require('../web/story-battle.js')
const {create} = window.StoryBattle

// An attainable 40 keys/minute strategy for each stage, including the boss.
for (let n=1;n<=60;n++) {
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
    const leader=game.bugs.find(m=>[5,7,9,10,11,12].includes(m.id))
    if (leader) boss=leader.id
  }
  assert.equal(result,'won','stage '+n)
  assert.equal(boss,({10:5,20:7,30:9,40:10,50:11,60:12})[n]??null)
}
const snow=create(31,()=>{},false,[0,2])
snow.plant(0,1)
assert.equal(snow.plants.get(0).hp,10)
for (let i=0;i<161;i++) snow.step()
assert.equal(snow.plants.get(0).frozen,true)
snow.type(1,1)
assert.equal(snow.plants.get(0).frozen,false)
const lava=create(41,()=>{})
assert.ok(lava.plant(3,1))
assert.equal(lava.sun,400)
const rainbow=create(51,()=>{})
assert.ok(rainbow.prism(1))
rainbow.plant(1,0)
rainbow.plant(0,0)
for (let i=0;i<110;i++) rainbow.step()
assert.equal(rainbow.sun,325)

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
  const checkEdges=async selector=>{
    for (const [width,height] of [[900,610],[1366,768],[1920,1080],[2560,1080]]) {
      await page.setViewportSize({width,height})
      const box=await page.locator(selector).boundingBox()
      assert.equal(box.x,0)
      assert.equal(box.width,width)
      assert.ok(await page.evaluate(()=>document.documentElement.scrollHeight<=innerHeight &&
        document.documentElement.scrollWidth<=innerWidth))
      if (selector==='.story-map') assert.ok(await page.evaluate(()=>{
        const tabs=document.querySelector('.chapter-tabs').getBoundingClientRect()
        const stages=Array.from(document.querySelectorAll('[data-stage]'),el=>el.getBoundingClientRect())
        return stages.every((a,i)=>a.top>=tabs.bottom && a.bottom<innerHeight &&
          stages.every((b,j)=>i===j || a.right<=b.left || a.left>=b.right || a.bottom<=b.top || a.top>=b.bottom))
      }),'stage overlap at '+width)
    }
    await page.setViewportSize({width:900,height:650})
  }
  await click('nav [data-page=arcade]')
  await enter()
  await checkEdges('.story-map')
  assert.equal(await page.locator('[data-stage]:disabled').count(),9)
  await click('#story-review')
  assert.match(await text('.story-tip'),/没有待复习/)
  await page.evaluate(()=>Profiles.store.setItem('petalType.classroom.v1',JSON.stringify({
    school:'小学',group:'一年级',people:[],life:{companion:2}
  })))
  await click('[data-stage="1"]')
  await checkEdges('.story-field')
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
  assert.match(await text('#story-pal'),/小兔团团/)
  assert.equal(await text('#story-sun'),'☀ 310')
  await tile(1)
  await tile(37)
  await page.clock.runFor(22000)
  assert.match(await text('#story-overlay'),/守住花园啦！ ★★★/)
  assert.equal(await page.locator('.story-chest').count(),1)
  assert.equal(await page.locator('.story-won h2 span').count(),3)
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
    await click('#story-review')
    await click('#story-go')
    assert.equal(await text('#story-prompt mark'),target)
    await click('#story-map')
  }
  await click('[data-subject="letters"]')
  const weak=await page.evaluate(()=>[...'ABCDEFGHIJKLMNOPQRSTUVWXYZ;'].filter(Learning.hasMistake))
  await click('#story-review')
  for (const i of [10,28,19]) await tile(i)
  await click('#story-go')
  for (let i=0;i<20;i++) {
    const key=await text('#story-prompt mark')
    assert.ok(weak.includes(key))
    await page.keyboard.press(key.toLowerCase())
  }
  await tile(1)
  await tile(37)
  await page.clock.runFor(30000)
  assert.match(await text('#story-overlay'),/复习完成/)
  await click('#story-map')
  assert.equal(await page.locator('[data-stage]:disabled').count(),8)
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
  // In a fully unlocked profile all six chapter tracks should be reachable.
  await page.evaluate(()=>{ state.storyStars=Array(60).fill(3); state.animate=false; state.music=true; save() })
  await click('nav [data-page=arcade]')
  await enter()
  for (let i=0;i<6;i++) {
    await click('[data-chapter="'+i+'"]')
    assert.equal(await page.evaluate(()=>Arcade.theme()),'journey'+i)
  }
  await click('[data-stage="60"]')
  await tile(1)
  assert.equal(await page.locator('.story-unit .story-art').evaluate(el=>getComputedStyle(el).animationName),'none')
  await click('#story-go')
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(()=>Arcade.theme()),'paused')
  await page.keyboard.press('Escape')
  assert.equal(await page.evaluate(()=>Arcade.theme()),'journey5')
  await click('nav [data-page=classroom]')
  await click('#openLife')
  await click('[data-trip="cottage"]')
  await click('[data-room="3"]')
  assert.equal(await page.locator('.story-shelf span').count(),6)
  await click('[data-room="0"]')
  assert.equal(await page.locator('.story-shelf').count(),0)
  assert.deepEqual(errors,[])
  console.log('Passed 60 stages, upgrades, endless records, loss, planting, pause, stars, reload and vocabulary.')
}
chromium.launch({executablePath:process.env.CHROMIUM_PATH}).then(async browser=>{
  try {await check(browser)} finally {await browser.close()}
})
