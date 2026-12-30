const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
async function check(browser){
  const page=await browser.newPage({viewport:{width:1100,height:680},reducedMotion:'reduce'})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.clock.install({time:new Date('2026-06-01T08:20:00')})
  await page.clock.pauseAt(new Date('2026-06-01T08:21:00'))
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>{
    const people=Array.from({length:13},(_,i)=>({name:'同学'+i,py:'hua',role:'同学',gender:'女',lit:false,resident:i===0}))
    const data={school:'小学',group:'一班',people}
    Classmates.prepare(data)
    for(const p of people.slice(1)){
      p.npc.values[0]=90
      for(const q of people.slice(1)) if(p!==q) Classmates.connect(data,p,q,'一起玩',[60])
    }
    Profiles.store.setItem('petalType.classroom.v1',JSON.stringify(data))
  })
  await page.reload()
  const walkers=page.locator('.schoolSide .palWalker')
  const read=()=>walkers.evaluateAll(els=>els.map(el=>[el.dataset.student,el.title,el.style.left,el.style.top]))
  assert.equal(await walkers.count(),0)
  async function advance(time){
    await page.clock.setSystemTime(new Date('2026-06-01T'+time))
    await page.clock.runFor(1000)
  }
  await advance('10:00:00')
  const start=await read()
  assert.ok(start.length>=2 && start.length<=3)
  assert.equal(new Set(start.map(r=>r[0])).size,start.length)
  assert.ok(start.every(r=>!r[1].startsWith('同学0 ') && r[1].includes('操场')))
  assert.match(start[0][1],/结伴同行/)
  assert.match(start[1][1],/结伴同行/)
  assert.equal(await page.locator('.palWalker[data-say]').count(),0)
  const visible=await walkers.evaluateAll(els=>els.findIndex(el=>{
    const r=el.getBoundingClientRect()
    return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
  }))
  assert.ok(visible>=0)
  await walkers.nth(visible).click({timeout:3000})
  assert.ok((await page.textContent('.palBook header')).includes(start[visible][1].split(' ')[0]))
  assert.ok(await page.isVisible('#palChat'))
  await page.clock.runFor(4000)
  assert.deepEqual(await read(),start)
  await page.locator('#palClose').click()
  await page.mouse.move(0,0)
  await page.clock.runFor(8000)
  assert.ok((await read()).some((r,i)=>r[2]!==start[i][2] || r[3]!==start[i][3]))
  await page.clock.runFor(12000)
  assert.equal(await page.locator('.palWalker[data-say][data-motion=wave]').count(),1)
  for(let step=0;step<10;step++){
    assert.ok(await page.locator('.landmark[data-trip="5"]').evaluate(el=>{
      const r=el.getBoundingClientRect()
      return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
    }))
    await page.clock.runFor(4000)
  }
  assert.ok((await read()).some(r=>!start.some(t=>t[0]===r[0])))
  for(const time of ['10:30:00','12:00:00','15:45:00','16:30:00']){
    await advance(time)
    assert.equal(await walkers.count(),0)
  }
  console.log('Passed big-break-only visibility, small groups, walking, cards and rotation.')
  assert.deepEqual(errors,[])
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
