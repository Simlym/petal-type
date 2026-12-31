const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:1050,height:660}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(4500)
  const click=s=>page.click(s)
  const enter=async id=>{
    await click('#eventAlbum')
    await click('[data-game="'+id+'"]')
    await click('[data-action="0"]')
  }
  const log='petalType.classroom.v1'
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await click('nav [data-page=classroom]')
  await click('.landmark.school')
  await page.evaluate(k=>{
    const data=JSON.parse(localStorage.getItem(k))
    data.people.forEach(p=>p.lit=true)
    localStorage.setItem(k,JSON.stringify(data))
  },log)
  await page.reload()
  await click('.landmark.school')
  await page.clock.install()
  const games={nap:5,wave:6,missing:3,cat:4,plane:5,duty:4,check:3,party:5,riddle:3}
  for(const [id,n] of Object.entries(games)) {
    await enter(id)
    for(let i=0;i<n;i++) {
      const phase=id==='check'?['wave','nap','recall'][i]:id
      assert.equal(await page.getAttribute('.lesson','data-phase'),phase)
      assert.equal(await page.locator('.lesson .seat i:visible').count(),0)
      assert.equal(await page.locator('.pupil').count(),45)
      assert.equal(await page.locator('.visitor').count(),id==='check'?1:0)
      if(phase==='riddle') {
        assert.ok(await page.isVisible('.fromFront .portrait'))
        const [row,col]=(await page.textContent('.classPrompt b')).match(/\d+/g).map(Number)
        const ids=await page.locator('.pupil[data-row="'+row+'"]').evaluateAll(els=>
          els.sort((a,b)=>a.getBoundingClientRect().x-b.getBoundingClientRect().x).map(el=>el.dataset.index))
        assert.equal(await page.locator('.rowHint').count(),5)
        await click('.pupil[data-index="'+ids[col%ids.length]+'"]')
        assert.match(await page.textContent('.classPrompt small'),/再找/)
        await click('.pupil[data-index="'+ids[col-1]+'"]')
        assert.equal(await page.locator('.rowHint').count(),0)
      }
      if(['cat','duty','party','plane','nap'].includes(phase)) {
        const token=page.locator('.eventToken')
        assert.equal(await token.count(),1)
        const inside=await token.evaluate(t=>{
          const a=t.getBoundingClientRect(),b=t.closest('.pupil').getBoundingClientRect()
          return a.x+a.width/2>b.x && a.right-a.width/2<b.right && a.y+a.height/2>b.y && a.bottom-a.height/2<b.bottom
        })
        if(phase!=='plane' || i===0) assert.ok(inside,phase+' marker inside target seat')
        if(['cat','duty'].includes(phase)) {
          const index=await page.getAttribute('.pupil:has(.eventToken)','data-index')
          await click('.pupil:not(:has(.eventToken))')
          assert.equal(await page.locator('.spelling').count(),0)
          await token.click()
          assert.equal(await page.getAttribute('.focusSeat','data-index'),index)
        }
      }
      if(phase==='nap') {
        await page.clock.fastForward(4500)
        assert.equal(await page.locator('.napping [class=schoolLids]').evaluateAll(els=>els.every(e=>getComputedStyle(e).opacity==='1')),true)
        assert.equal(await page.locator('.napping .schoolEyes').evaluateAll(els=>els.every(e=>getComputedStyle(e).opacity==='0')),true)
        assert.equal(await page.locator('.napping[data-motion=wave]').count(),0)
      }
      if(phase==='wave') assert.ok(await page.isVisible('.calling .schoolGreeting'))
      const answer=await page.locator('.focusSeat').evaluate((el,k)=>JSON.parse(localStorage.getItem(k)).people[el.dataset.index].py.toLowerCase().normalize('NFD').replace(/u\u0308/g,'v').replace(/[^a-z]/g,''),log)
      if(phase==='missing') {
        await page.clock.fastForward(2300)
        assert.equal(await page.textContent('.gone span'),'')
      }
      await page.keyboard.type(answer)
      assert.ok(await page.isVisible('.pupil.answer'))
      if(phase==='party'){
        assert.equal(await page.locator('.pupil [data-reaction=clap]').count(),44)
        assert.equal(await page.getAttribute('.answer .rollReply','data-reaction'),i?'cheer':'thanks')
      }
      assert.equal(await page.locator('.napping,.gone,.calling,.eventToken').count(),0)
      await page.clock.fastForward(1200)
    }
    await page.waitForSelector('.classCard dl')
    await click('[data-action="1"]')
    console.log('Passed',id,n)
  }
  await page.evaluate(k=>{
    const d=JSON.parse(localStorage.getItem(k))
    d.people=d.people.filter(p=>p.role==='同学').slice(0,5)
    d.people.forEach(p=>p.design={hair:1,eyes:3})
    d.seatPlan={group:2,grid:[[true,false,true,true],[false,true,false,true]]}
    localStorage.setItem(k,JSON.stringify(d))
  },log)
  await page.setViewportSize({width:900,height:610})
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.reload()
  await click('.landmark.school')
  await enter('riddle')
  assert.deepEqual(await page.locator('.pupil[data-row="1"]').evaluateAll(els=>els.map(el=>el.dataset.clue)),['3','2','1'])
  await click('#backClass')
  await enter('nap')
  assert.equal(await page.locator('.napping .schoolEyes').evaluate(el=>getComputedStyle(el).opacity),'0')
  assert.equal(await page.locator('.napping .schoolLids').evaluate(el=>getComputedStyle(el).opacity),'1')
  assert.deepEqual(errors,[])
  console.log('Passed custom faces, gaps and reduced motion.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
