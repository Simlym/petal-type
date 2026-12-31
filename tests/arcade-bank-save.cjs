const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
const openActivity=require('./open-activity.cjs')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:610}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(10000)
  const click=s=>page.click(s)
  const text=s=>page.textContent(s)
  const lobby=async()=>{
    await page.reload()
    await openActivity(page,'arcade')
  }
  await page.goto(process.env.ARCADE_TEST_URL || pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>{
    const old={rounds:2,best:{at:7000,score:382,elapsed:3000,attempts:12,correct:11,won:true}}
    state.records={road0:355}
    state.gameRecords={'road0.en':old,'road0.en.other':old,'pond0.en.bank':old,'road0.en.bank.extra':old}
    const roster={school:'实验小学',group:'一班',people:[
      {name:'吕乐',role:'同学',gender:'未设置',py:'lǚ yuè',lit:false},
      {name:'李华',role:'老师',gender:'未设置',py:'li hua',lit:false}
    ]}
    Profiles.store.setItem('petalType.classroom.v1',JSON.stringify(roster))
    save()
  })
  await lobby()
  assert.match(await text('#chooseBank'),/经典玩法/)
  assert.deepEqual(await page.evaluate(()=>Object.keys(state.gameRecords)),['road0.en'])
  await click('#chooseBank')
  await click('[data-source=names]')
  await click('#dismiss')
  assert.match(await text('#chooseBank'),/经典玩法/)
  await click('#chooseBank')
  await click('[data-source=names]')
  await click('#bankStart')
  assert.equal(await text('.postcard strong'),'吕乐')
  assert.equal(await text('#spelling'),'LVYUE')
  await page.keyboard.type('lvyue'.repeat(4))
  await page.waitForSelector('.game-end')
  assert.doesNotMatch(await text('.game-end'),/获得新奖章/)
  assert.ok(await page.evaluate(()=>{
    const raw=Profiles.store.getItem('petalType.learning.v1')
    return !raw.includes('吕乐') && !Profiles.store.getItem('petalType.v4').includes('吕乐') &&
      !!JSON.parse(raw).campus.items['zh//LVYUE']
  }))
  await lobby()
  assert.match(await text('#chooseBank'),/同学姓名/)
  assert.match(await text('#arcade-badges'),/1 \/ 21/)
  assert.deepEqual(await page.evaluate(()=>[state.records.road0,state.gameRecords['road0.en'].best.score,
    state.gameRecords['road0.zh.bank'].best.correct]),[355,382,20])
  await click('#arcade-badges')
  assert.match(await text('.recordTable'),/自选 · 拼音/)
  await click('#dismiss')
  await page.evaluate(()=>{
    state.arcadeBank={source:'custom',list:'custom-12345'}
    save()
  })
  await lobby()
  await click('[data-art=road]')
  assert.ok(await page.isDisabled('#bankStart'))
  await click('#dismiss')
  await page.evaluate(()=>{
    state.arcadeBank={source:'home',art:'mole',adaptive:false}
    save()
  })
  await click('#profileButton')
  const choose=name=>page.locator('#profiles button').filter({hasText:name}).first().click()
  const enter=name=>Promise.all([page.waitForNavigation(),choose(name)])
  await choose('新朋友')
  await page.getByRole('textbox',{name:'昵称'}).fill('小红')
  await enter('创建并进入')
  assert.deepEqual(await page.evaluate(()=>[GameBank.choice().source,GameBank.choice().adaptive,GameRecords.medals().size]),['classic',true,0])
  await click('#profileButton')
  await enter('我的花园')
  assert.deepEqual(await page.evaluate(()=>[GameBank.choice().source,GameBank.choice().adaptive,GameRecords.medals().size]),['home',false,1])
  assert.deepEqual(errors,[])
}
chromium.launch({executablePath:process.env.CHROMIUM_PATH}).then(async browser=>{
  try {await check(browser);console.log('Passed arcade legacy saves, manual name readings, privacy, medals and profile isolation.')}
  finally {await browser.close()}
}).catch(e=>{console.error(e);process.exitCode=1})
