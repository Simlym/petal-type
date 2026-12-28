const openActivity = require('./open-activity.cjs')
const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:610}})
  page.setDefaultTimeout(4000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const click=s=>page.click(s)
  const type=s=>page.keyboard.type(s)
  const key='petalType.learning.v1'
  const read=()=>page.evaluate(k=>JSON.parse(Profiles.store.getItem(k)),key)
  const enter=label=>Promise.all([page.waitForNavigation(),page.locator('#profiles button').filter({hasText:label}).first().click()])
  const reset=async scope=>{
    for (const id of ['settings','resetProgress',scope,'confirmReset','resetDone']) await click('#'+id)
  }
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await click('[data-page=vocab]')
  const word=await page.evaluate(()=>{
    const run=state.wordRounds['course-'+School.identity()]
    run.tricky=[run.words[0]]
    state.weak={Z:4}
    state.records={rally0:78}
    state.page='learn'
    save()
    localStorage.setItem('petalType.classroom.v1',JSON.stringify({
      school:'花瓣小学',group:'一班',people:[],life:{practice:{窗户:{weight:3,sound:'chuang'}},
        homework:{'math/1':{weak:[['+:12:7',2]]}}}
    }))
    return School.pool()[run.words[0]].keys
  })
  await page.reload()
  await openActivity(page,'learn')
  const start=await read()
  assert.equal(start.general.items['key/Z'].weight,4)
  assert.equal(start.general.items['en/'+word].weight,2)
  assert.equal(start.campus.items['sound/CHUANG'].weight,3)
  assert.equal(start.campus.items['question/math/1/+:12:7'].weight,2)
  await page.reload()
  await openActivity(page,'learn')
  assert.deepEqual(await read(),start)
  const first=await page.evaluate(()=>task.keys[0])
  await click('#focusPractice')
  assert.equal(await page.getAttribute('#focusPractice','aria-pressed'),'true')
  await type('xx')
  assert.ok(await page.isVisible('.tryAgain kbd.lit'))
  await page.reload()
  await openActivity(page,'learn')
  await type(first)
  const data=await read()
  const hits=data.general.recent
  assert.equal(hits[0].actual,'X')
  assert.equal(hits[0].target,first)
  assert.ok(Number.isInteger(hits[0].ms))
  assert.deepEqual(hits.map(e=>e.first),[true,false,false])
  assert.equal(data.general.items['key/'+first].independent,0)
  assert.equal(data.general.items['key/'+first].weight,2)
  assert.equal(await page.evaluate(()=>state.records.rally0),78)

  await click('[data-page=vocab]')
  await click('#v-mode')
  await click('#v-hint')
  await type(word)
  assert.equal((await read()).general.items['en/'+word].independent,0)
  await click('#settings')
  await click('#learningProfile')
  await click('.studyTypes button:last-child')
  assert.match(await page.textContent('.studyRows'),/待巩固/)
  await click('#studyBack')
  await click('#ok')
  await page.evaluate(()=>{
    const now=Date.now()
    const item={keys:'YUN',text:'云',pinyin:'yún'}
    const run=()=>{
      const attempt={}
      for (const [pos,c] of [...item.keys].entries())
        Learning.press({module:'campus',campus:true,course:'11',item,pos,attempt,target:c,actual:c,recall:true})
    }
    const clock=Date.now
    try {
      Date.now=()=>now
      run()
      run()
      if (Learning.entries().find(r=>r.id==='sound/YUN').due!==now+86400000) throw Error('same-day promotion')
      Date.now=()=>now+86400000
      run()
      if (Learning.entries().find(r=>r.id==='sound/YUN').due!==now+4*86400000) throw Error('spaced review')
      Learning.press({module:'campus',campus:true,course:'11',attempt:{},target:'Q',actual:'W'})
      if (!Learning.wordScore({keys:'QUIZ'})) throw Error('campus key not shared')
    } finally { Date.now=clock }
  })
  await openActivity(page,'arcade')
  await click('[data-game="0"]')
  await type('z')
  const ambiguous=(await read()).general.recent.at(-1)
  assert.equal(ambiguous.module,'sky')
  assert.equal(ambiguous.target,null)
  assert.equal(ambiguous.correct,false)
  await click('#lobby')
  await click('[data-page=learn]')
  const original=await read()
  await click('#profileButton')
  await page.locator('#profiles button').filter({hasText:'新朋友'}).click()
  await page.fill('#profiles input','小云')
  await enter('创建并进入')
  assert.equal(await read(),null)
  await openActivity(page,'learn')
  await type('xx')
  assert.equal((await read()).general.recent.length,2)
  await reset('resetAll')
  assert.deepEqual((await read()).general.items,{})
  await click('#profileButton')
  await enter('我的花园')
  assert.deepEqual(await read(),original)
  await reset('resetCampus')
  assert.deepEqual((await read()).general,original.general)
  assert.deepEqual((await read()).campus,{items:{},recent:[]})
  await page.reload()
  await enter('我的花园')
  assert.deepEqual((await read()).campus.items,{})
  await page.evaluate(k=>Profiles.store.setItem(k,'{bad'),key)
  await page.reload()
  await enter('我的花园')
  await click('[data-page=learn]')
  await type('x')
  assert.equal(await page.evaluate(k=>Profiles.store.getItem(k),key),'{bad')
  assert.deepEqual(errors,[])
  console.log('Passed migration, retry, hints, scheduling, cross-module priorities, profile isolation, reset and corruption protection.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
