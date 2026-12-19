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
  const txt=s=>page.textContent(s)
  const mode=n=>click(`[data-life="${n}"]`)
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('petalType.classroom.v1')).life)
  const solve=async()=>{
    const word=await txt('.spelling div')
    assert.match(word,/^[a-z]+$/)
    await page.keyboard.type(word)
    await page.clock.runFor(1120)
  }
  const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth &&
    document.querySelector('#classroom').getBoundingClientRect().bottom<=innerHeight))
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.clock.install()
  await page.clock.pauseAt(new Date(Date.now()+60000))
  await click('nav [data-page=classroom]')
  await click('.gate')
  for(let i=0;i<5;i++) await solve()
  assert.equal((await read()).coins,80)
  await click('#anotherTrip')
  for(let i=0;i<5;i++) await solve()
  assert.equal((await read()).coins,110)
  await click('#backMap')
  await click('#openLife')
  await click('#wallet')
  await fits()
  await click('[data-sticker="5"]')
  assert.ok(await page.isDisabled('[data-sticker="0"]'))
  await click('[data-sticker="5"]')
  await click('[data-sticker="5"]')
  await page.reload()
  await click('#openLife')
  assert.equal((await read()).coins,10)
  assert.match(await txt('.lifeWelcome'),/🏰/)
  await mode(10)
  for(const expected of [139,168]) {
    await click('[data-chapter="0"]')
    for(let i=0;i<3;i++) await solve()
    assert.equal((await read()).coins,expected)
    await mode(10)
  }
  await click('#lifeHome')
  await fits()
  await mode(12)
  await fits()
  await page.keyboard.type('xq')
  await page.keyboard.press('Escape')
  for(let i=0;i<6;i++) {
    assert.equal(await page.locator('.packed').count(),i%2)
    await solve()
  }
  assert.equal((await read()).sales,3)
  assert.match(await txt('.lifeResult'),/升级/)
  await click('#goLife')
  await mode(13)
  for(let i=0;i<4;i++) {
    assert.equal(await page.locator('.serving').count(),1)
    await solve()
  }
  assert.equal(await txt('.spelling div'),'xiexienin')
  await solve()
  assert.equal((await read()).meals,1)
  await click('#goLife')
  await mode(14)
  await fits()
  for(let j=0;j<3;j++) {
    await click('[data-option="2"]')
    await fits()
    for(let i=0;i<4;i++) await solve()
    assert.equal((await read()).bonds[2],(j+1)*4)
    await mode(14)
  }
  assert.match(await txt('[data-option="2"]'),/最佳拍档/)
  await click('#lifeHome')
  await mode(15)
  for(const [index,keys] of [['0',['操场','看台','蓝色']],['1',['下雨','梅花','小猫']],['2',['图书馆','借书证','林']]]) {
    await click(`[data-option="${index}"]`)
    for(const key of keys) {
      await fits()
      assert.equal(await page.locator('.spelling').count(),0)
      await page.locator('.guess').filter({hasNotText:key}).first().click()
      assert.match(await txt('.lifePrompt'),/再读/)
      await page.getByRole('button',{name:key,exact:true}).click()
      await solve()
    }
    assert.ok((await read()).cases[index])
    await mode(15)
  }
  await click('#lifeHome')
  await mode(16)
  for(let j=0;j<3;j++) {
    await click(`[data-option="${j}"]`)
    for(let i=0;i<4;i++) {
      if(j===2) {
        const hint=await txt('.mystery strong')
        const answer=({千:'雨',有:'课桌',白:'星星',身:'铅笔',两:'眼镜',小:'书本'})[hint[0]]
        await page.getByRole('button',{name:answer,exact:true}).click()
      } else {
        await page.keyboard.type((await txt('.spelling div'))[0])
        assert.ok(await page.locator('.fairTarget').evaluate(el=>+el.style.getPropertyValue('--progress')>0))
        await page.keyboard.press('Backspace')
      }
      await solve()
    }
    await mode(16)
  }
  assert.deepEqual((await read()).stamps,[1,1,1])
  await click('#lifeHome')
  await click('#openCottage')
  await fits()
  assert.equal((await read()).companion,2)
  assert.match(await txt('.wallSticker'),/🏰/)
  const coins=(await read()).coins
  for(const n of [1,0,1]) await click(`[data-place="0-${n}"]`)
  await page.reload()
  await click('#openLife')
  await click('#openCottage')
  assert.equal((await read()).coins,coins-30)
  assert.equal(await page.getAttribute('[data-place="0-1"]','aria-pressed'),'true')
  for(let i=-1;i<4;i++) {
    await click(`[data-season="${i}"]`)
    await fits()
  }
  await click('#campusHome')
  await page.waitForSelector('.campusMap .sky3')
  await click('#openLife')
  await mode(8)
  assert.match(await txt('.lifeCard strong'),/冬日飘雪/)
  await click('#lifeHome')
  assert.deepEqual(errors,[])
  console.log('Passed campus rewards, sticker purchases and persistence.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
