const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
async function check(browser){
  const page=await browser.newPage({viewport:{width:900,height:650}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.setDefaultTimeout(7000)
  const read=()=>page.evaluate(()=>JSON.parse(Profiles.store.getItem('petalType.classroom.v1')))
  const click=s=>page.click(s)
  await page.clock.setFixedTime(new Date('2026-06-01T08:35:00'))
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href,{timeout:30000})
  await page.evaluate(()=>{
    const people=['小雨','小花','小花'].map(name=>({name,py:'hua',role:'同学',gender:'女',lit:false}))
    Profiles.store.setItem('petalType.classroom.v1',JSON.stringify({school:'小学',group:'一班',people}))
  })
  await page.reload({timeout:30000})
  const students=(await read()).people
  assert.equal(new Set(students.map(p=>p.schoolId)).size,3)
  assert.equal(await page.locator('.schoolSide :is(.openPals,.palCall)').count(),0)
  assert.equal(await page.locator('.schoolSide .palWalker').count(),2)
  assert.ok(await page.isVisible('.schoolSide .roleEntry'))
  assert.ok(await page.isVisible('.schoolSide .schoolClock'))
  await click('.school[data-trip]')
  assert.ok(await page.isVisible('.classLobby .palCall'))
  await click('.openPals')
  await click('[data-pal="1"]')
  await click('#palEdit')
  await page.fill('[aria-label="数学"]','99')
  await click('[aria-label="锁定数学"]')
  await page.fill('[aria-label="友好度"]','55')
  await click('#palSave')
  await click('#palChat')
  await click('#palYes')
  await click('#palGift')
  await click('[data-gift="0"]')
  await click('#palTeam')
  await click('[data-duo="2"]')
  for(let i=0;i<3;i++){
    const [a,op,b]=(await page.textContent('.palBook h2')).split(' ')
    await page.fill('[aria-label="我的答案"]',String(op==='+'?+a+ +b:a-b))
    await page.keyboard.press('Enter')
    await click('#palNext')
  }
  const archive=await read()
  const [link]=Object.values(archive.friendships)
  assert.equal(link.history.length,3)
  assert.ok(link.values[0]>55)
  assert.equal(archive.people[1].npc.values[10],99)
  assert.equal(archive.people[1].npc.locks[0],10)
  await click('#palBack')
  await click('#palBatch')
  await page.fill('.palBook input[type=number]:nth-of-type(1)','0')
  await page.fill('.palBook input[type=number]:nth-of-type(2)','0')
  await click('.palBook form button')
  assert.equal((await read()).people[1].npc.values[10],99)
  assert.equal((await read()).people[2].npc.values[10],0)
  await page.evaluate(()=>{
    const key='petalType.classroom.v1',data=JSON.parse(Profiles.store.getItem(key))
    data.people[1].name='小云'
    data.people[1].deskRank=0
    Profiles.store.setItem(key,JSON.stringify(data))
  })
  await page.reload({timeout:30000})
  assert.deepEqual((await read()).friendships,archive.friendships)
  await click('.school[data-trip]')
  assert.equal(await page.locator('.myDesk').count(),1)
  await click('.wallClock')
  await page.fill('.schoolPlanner input','2026-06-01T09:25')
  await page.selectOption('.schoolPlanner select','0')
  await click('#applyTime')
  await click('.schoolPlanner .exit')
  await page.waitForSelector('.palBubble')
  await click('.openPals')
  await click('[data-pal="1"]')
  assert.match(await page.textContent('.palBook header'),/小云.*好朋友/)
  await click('#palGroup')
  await click('[data-duo="2"]')
  for(let i=0;i<3;i++){
    if(i!==1){
      const needsHelp=(await page.textContent('#passBaton'))==='帮忙作答'
      await click('#passBaton')
      if(!needsHelp) continue
    }
    const [a,op,b]=(await page.textContent('.palBook h2')).split(' ')
    await page.fill('[aria-label="我的答案"]',String(op==='+'?+a+ +b:a-b))
    await page.keyboard.press('Enter')
    await click('#palNext')
  }
  assert.equal(Object.keys((await read()).friendships).length,3)
  await click('#palHome')
  await click('#houseGuest')
  await page.keyboard.type('qianbi')
  await page.keyboard.type('bihe')
  await page.waitForSelector('#houseGuest')
  assert.equal(Object.values((await read()).friendships)[0].history.length,5)
  const links=(await read()).friendships
  await page.evaluate(()=>{
    const key='petalType.classroom.v1',data=JSON.parse(Profiles.store.getItem(key))
    delete data.people[0].resident
    data.people[2].resident=true
    Profiles.store.setItem(key,JSON.stringify(data))
  })
  await page.reload({timeout:30000})
  await click('.school[data-trip]')
  await click('.openPals')
  assert.match(await page.textContent('[data-pal="2"]'),/我/)
  await click('[data-pal="1"]')
  assert.match(await page.textContent('.palBook summary'),/回忆 · 1/)
  assert.deepEqual((await read()).friendships,links)
  for(const mode of ['#palRace','#palHelp']){
    await click(mode)
    await click('[data-duo="2"]')
    for(let i=0;i<3;i++){
      const [a,op,b]=(await page.textContent('.palBook h2')).split(' ')
      await page.fill('[aria-label="我的答案"]',String(op==='+'?Number(a)+Number(b):a-b))
      await page.keyboard.press('Enter')
      await click('#palNext')
    }
  }
  assert.match(await page.textContent('.palBook summary'),/回忆 · 3/)
  assert.deepEqual(errors,[])
  console.log('Passed migration, locks, independent relationships, teamwork, rename, seat change, classroom and visits.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
