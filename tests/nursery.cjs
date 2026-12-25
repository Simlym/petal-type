const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:610}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(4000)
  const click=s=>page.click(s)
  const read=()=>page.evaluate(()=>JSON.parse(Profiles.store.getItem('petalType.classroom.v1')))
  const garden=async()=>{
    await click('nav [data-page=garden]')
  }
  const fail=()=>page.evaluate(()=>{
    const write=Profiles.store.setItem
    Profiles.store.setItem=()=>{Profiles.store.setItem=write;throw Error('quota')}
  })
  const fits=()=>page.evaluate(()=>document.querySelector('.nursery').scrollHeight<=document.querySelector('.nursery').clientHeight+1 && document.documentElement.scrollWidth<=innerWidth)
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.keyboard.type('xFJJFFJF')
  await page.reload()
  await click('nav [data-page=garden]')
  await click('#water')
  for(let i=0;i<3;i++) await page.keyboard.type(await page.evaluate(()=>task.keys[run.pos]))
  assert.equal((await read()).life.drops,1)
  await garden()
  const lawn=await page.locator('.gardenLawn').elementHandle()
  await click('[data-sow="2"]')
  assert.ok(await page.isDisabled('[data-seed="7"]'))
  await click('[data-seed="0"]')
  assert.equal((await read()).life.coins,1)
  await fail()
  await click('[data-tend="2"]')
  assert.equal((await read()).life.drops,1)
  await click('[data-tend="2"]')
  assert.match(await page.textContent('[data-tend="2"]'),/练习浇水/)
  assert.ok(await lawn.evaluate(el=>el.isConnected))
  await click('#leaveGarden')
  await page.evaluate(()=>{
    const key='petalType.classroom.v1', a=JSON.parse(Profiles.store.getItem(key))
    Object.assign(a.life,{coins:150,drops:120})
    a.people=a.people.slice(0,2)
    a.life.houseKeys=1
    Profiles.store.setItem(key,JSON.stringify(a))
  })
  await page.reload()
  await garden()
  for(let i=0;i<4;i++) await click('[data-tend="2"]')
  assert.equal((await read()).life.nursery.stock.daisy,1)
  await click('[data-nursery="2"]')
  await click('#sendBloom')
  await page.keyboard.press('Escape')
  assert.equal((await read()).life.nursery.stock.daisy,1)
  await fail()
  await click('#sendBloom')
  await click('#confirmBloom')
  assert.equal((await read()).life.nursery.stock.daisy,1)
  await click('#sendBloom')
  await click('#confirmBloom')
  assert.equal((await read()).life.pieces.at(-1).type,'bloom-daisy')
  assert.ok(await page.isDisabled('#sendBloom'))
  for(let i=1;i<=6;i++){
    await click('[data-nursery="1"]')
    await click('[data-seed="'+i+'"]')
  }
  await click('[data-nursery="1"]')
  assert.ok(await page.isDisabled('[data-seed="0"]'))
  await click('[data-nursery="0"]')
  for(let j=0;j<6;j++){
    const need=[5,6,8,10,12,16][j]
    for(let n=0;n<=need;n++) await click('[data-tend="'+j+'"]')
  }
  await click('[data-nursery="1"]')
  assert.ok(await page.isEnabled('[data-seed="7"]'))
  await click('[data-seed="7"]')
  assert.equal((await read()).life.nursery.beds[0].id,'rainbow')
  await click('[data-nursery="2"]')
  await click('[data-bloom="1"]')
  await page.selectOption('.flowerSend select','1')
  await click('#sendBloom')
  await click('#confirmBloom')
  assert.equal((await read()).people[1].home.pieces.at(-1).type,'bloom-sun')
  assert.equal((await read()).people[1].home.hearts,1)
  await click('[data-bloom="2"]')
  await page.selectOption('.flowerSend select','class')
  await click('#sendBloom')
  await click('#confirmBloom')
  assert.equal((await read()).life.nursery.shared.tulips,1)
  assert.equal((await read()).life.drops,60)
  for(const [width,height] of [[800,550],[900,610],[1280,720]]) {
    await page.setViewportSize({width,height})
    for(let i=0;i<4;i++){
      await click('[data-nursery="'+i+'"]')
      assert.ok(await fits(),width+' tab '+i)
    }
  }
  await click('#leaveGarden')
  await click('nav [data-page=classroom]')
  await click('#openLife')
  await click('[data-trip=cottage]')
  await click('[data-room="6"]')
  assert.ok(await page.isVisible('[data-type=bloom-daisy]'))
  await click('#plantHere')
  await click('#leaveGarden')
  await click('#community')
  await click('#classGarden')
  assert.match(await page.textContent('.gardenRow'),/郁金香 ×1/)
  await click('#leaveGarden')
  await click('[data-locked="1"]')
  await click('#confirmHome')
  await click('[data-room="6"]')
  assert.ok(await page.isVisible('[data-type=bloom-sun]'))
  await page.evaluate(()=>Classroom.grantSeeds([7]))
  await garden()
  const coins=(await read()).life.coins
  await click('[data-sow="1"]')
  await fail()
  await click('[data-seed="7"]')
  assert.equal((await read()).life.nursery.seeds.rainbow,1)
  await click('[data-sow="1"]')
  await click('[data-seed="7"]')
  assert.equal((await read()).life.nursery.seeds.rainbow,0)
  assert.equal((await read()).life.coins,coins)
  assert.equal((await read()).life.nursery.beds[1].id,'rainbow')
  // A rainbow earned through the story does not replace the missing cherry tree.
  await page.evaluate(()=>{
    const key='petalType.classroom.v1',a=JSON.parse(Profiles.store.getItem(key))
    const g=a.life.nursery
    g.harvest.cherry=0
    g.harvest.rainbow=1
    g.beds=[{id:'daisy',water:2},{id:'sun',water:4},{id:'rose',water:8},null,null,null]
    a.life.drops=0
    a.life.coins=100
    Profiles.store.setItem(key,JSON.stringify(a))
    state.runs.water={keys:'FJFJFJFJ',pos:0,review:[]}
    save()
  })
  await garden()
  await click('[data-nursery="1"]')
  assert.ok(await page.isDisabled('[data-seed="7"]'))
  await click('[data-nursery="0"]')
  assert.ok(await page.isDisabled('#waterAll'))
  await click('[data-tend="0"]')
  const keys=await page.evaluate(()=>task.keys)
  assert.equal(keys.length,10)
  assert.equal(keys.slice(0,8),'FJFJFJFJ')
  await page.keyboard.type(keys.toLowerCase())
  await page.waitForSelector('.gardenHost .beds')
  assert.equal((await read()).life.nursery.beds[0].water,3)
  assert.equal((await read()).life.drops,0)
  await click('#leaveGarden')
  await click('#toGarden')
  assert.equal((await read()).life.nursery.beds[0].water,3)
  await page.evaluate(()=>{
    const key='petalType.classroom.v1',a=JSON.parse(Profiles.store.getItem(key))
    a.life.drops=2
    Profiles.store.setItem(key,JSON.stringify(a))
  })
  await garden()
  const original=await read()
  await fail()
  await click('#waterAll')
  assert.deepEqual(await read(),original)
  const untouched=await page.locator('[data-tend="2"]').elementHandle()
  await click('#waterAll')
  assert.ok(await untouched.evaluate(el=>el.isConnected))
  assert.equal((await read()).life.drops,0)
  assert.equal(await page.locator('.beds .ripe').count(),3)
  await fail()
  await click('#harvestAll')
  assert.equal((await read()).life.nursery.beds.filter(Boolean).length,3)
  await click('#harvestAll')
  const final=(await read()).life.nursery
  assert.equal(final.beds.filter(Boolean).length,0)
  for(const id of ['daisy','sun','rose']){
    assert.equal(final.stock[id],original.life.nursery.stock[id]+1)
    assert.equal(final.harvest[id],original.life.nursery.harvest[id]+1)
  }
  await page.evaluate(()=>{
    const key='petalType.classroom.v1',a=JSON.parse(Profiles.store.getItem(key))
    a.life.nursery.beds[0]={id:'sun',water:0}
    a.life.nursery.beds[1]={id:'rose',water:7}
    a.life.drops=6
    Profiles.store.setItem(key,JSON.stringify(a))
  })
  await garden()
  await click('[data-fill="0"]')
  assert.equal((await read()).life.drops,1)
  await page.hover('[data-tend="1"]')
  await page.mouse.down()
  await page.waitForFunction(()=>document.querySelector('[data-tend="1"]').textContent.includes('松开'))
  await page.mouse.up()
  assert.equal((await read()).life.drops,0)
  assert.equal((await read()).life.nursery.beds[1].water,8)
  assert.deepEqual(errors,[])
  console.log('Passed nursery, rewards, collection, rollback, gifting, class garden and layouts.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
