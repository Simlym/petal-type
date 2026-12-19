const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const path=require('node:path')
const {pathToFileURL}=require('node:url')

async function check(browser){
  const page=await browser.newPage({viewport:{width:900,height:610}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  page.setDefaultTimeout(4000)
  const click=s=>page.click(s)
  const select=(k,n)=>click(`[data-${k}="${n}"]`)
  const pick=(k,n)=>click(`[data-kind="${k}"][data-value="${n}"]`)
  const people=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('petalType.classroom.v1')).people)
  const count=()=>page.evaluate(()=>new Set(JSON.parse(localStorage.getItem('petalType.classroom.v1')).people.map(Faces.key)).size)
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>localStorage.setItem('petalType.classroom.v1',JSON.stringify({
    school:'测试小学',group:'三年级',people:Array.from({length:200},(_,i)=>({
      name:'同学'+i,py:'tong xue',gender:'女',role:'同学',lit:i===0,face:0
    }))
  })))
  await click('nav [data-page=classroom]')
  assert.equal(await count(),200)
  await click('#closet')
  await select('tab',4)
  for(const [part,key] of ['hair','tone','shape','eyes','smile','specs','cheek'].entries()){
    await select('part',part)
    await click(`[data-feature="${key}"][data-value="2"]`)
    assert.equal((await people())[0].design[key],2)
  }
  await select('tab',1)
  await pick('cut',11)
  await select('tab',2)
  await pick('bottom',9)
  await select('part',1)
  await pick('trim',6)
  await select('part',2)
  await pick('sole',3)
  await pick('shoes',8)
  await select('tab',3)
  await select('part',1)
  await pick('neck',4)
  await select('part',2)
  await pick('bag',5)
  const first=(await people())[0]
  assert.deepEqual([first.cut,first.bottom,first.trim,first.sole,first.shoes,first.neck,first.bag],[11,9,6,3,8,4,5])
  await page.reload()
  await click('#closet')
  assert.deepEqual((await people())[0],first)
  await select('tab',0)
  for(const i of [1,2]){
    await page.selectOption('#wearer',String(i))
    await pick('avatar',31)
  }
  await select('tab',4)
  await click('#distinct')
  await click('#cancelFaces')
  assert.equal(await count(),199)
  await click('#distinct')
  await click('#confirmFaces')
  assert.equal(await count(),200)
  assert.deepEqual((await people())[0],first)
  await click('#wearDone')
  await select('mode',3)
  assert.equal(await page.locator('.photo .seat').count(),200)
  assert.deepEqual(errors,[])
  console.log('Passed 200-person uniqueness, custom face layers, clothing, reload, duplicate repair and photo.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
