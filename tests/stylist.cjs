const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

async function check(browser){
  const page=await browser.newPage({viewport:{width:900,height:610}})
  page.setDefaultTimeout(5000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const click=s=>page.click(s)
  const read=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('petalType.classroom.v1')))
  const open=async()=>{
    await click('.landmark:has-text("生活小屋")')
    await click('[data-scene="closet"]')
  }
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>localStorage.setItem('petalType.classroom.v1',JSON.stringify({
    school:'小学',group:'三年级',people:[
      {name:'小花',gender:'女',role:'同学',py:'hua',lit:false,avatar:1,cut:3,outfit:2,bottom:4,trim:0},
      {name:'小林',gender:'男',role:'同学',py:'lin',lit:true,avatar:12}
    ]
  })))
  await click('nav [data-page=classroom]')
  await open()
  // Every lock mask, including empty slots and automatically colored skirts.
  await page.evaluate(()=>{
    for(let mask=0;mask<64;mask++){
      const locks=new Set(Stylist.groups.filter((_,i)=>mask & (1<<i)).map(([k])=>k))
      for(let i=0;i<60;i++){
        const p={face:0,cut:i%15,outfit:i%10,bottom:i%13,trim:0,sole:i%9,shoes:i%10,bag:i%7,neck:i%5,clip:i%12}
        const current=Stylist.snapshot(p)
        const style=i%6-1
        const next=Stylist.mix(p,locks,style)
        if(!next){
          if(locks.size<6)throw Error('Unnecessary dead end: '+mask)
          continue
        }
        const result=Stylist.snapshot({...p,...next.changes})
        if(Stylist.same(result,current))throw Error('Repeated look')
        for(const [k,,color] of Stylist.groups){
          if(locks.has(k)&&(result[k]!==current[k]||(color&&result[color]!==current[color])))throw Error('Lock changed: '+k)
          if(!mask&&!result.dress&&style>=0&&result[k]&&!Stylist.styles[style][k].includes(result[k]))throw Error('Wrong style: '+k)
        }
        if(result.dress&&style>=0&&!Dresses.get(result.dress).styles.includes(style))throw Error('Wrong dress style')
        if(!mask&&result.neck&&result.bag)throw Error('Crowded accessories')
        if(Stylist.readFavorites([next.changes]).length!==1&&!mask)throw Error('Invalid IDs')
      }
    }
  })
  await click('[data-wear-category="5"]')
  await click('[data-tab="6"]')
  await click('[data-lock=bottom]')
  await click('[data-lock=neck]')
  await click('[data-style="2"]')
  const first=(await read()).people[0]
  assert.equal(first.bottom,4)
  assert.equal(first.trim,3)
  assert.equal(first.neck,undefined)
  await click('#saveLook')
  assert.ok(await page.isDisabled('#saveLook'))
  const saved=(await read()).favoriteLooks[0]
  assert.equal(saved.avatar,undefined)
  assert.equal(saved.design,undefined)
  assert.equal(saved.lookLocks,undefined)
  await page.reload()
  await open()
  await click('[data-wear-category="5"]')
  await click('[data-tab="6"]')
  assert.equal(await page.locator('[data-lock][aria-pressed=true]').count(),2)
  for(const k of ['cut','sole','clip','bag'])await click('[data-lock='+k+']')
  assert.ok(await page.isDisabled('#rollLook'))
  await click('#unlockAll')
  await click('#nextWearer')
  await click('[data-wear-category="7"]')
  await click('[data-favorite="0"]')
  const other=(await read()).people[1]
  for(const [k,v] of Object.entries(saved))assert.equal(other[k],v)
  assert.equal(other.avatar,12)
  assert.equal(other.lit,true)
  await click('#undoLook')
  assert.equal((await read()).people[1].cut,undefined)
  await click('[data-wear-category="5"]')
  for(let i=0;i<3;i++){
    await click('[data-look="'+i+'"]')
    await click('#saveLook')
  }
  await click('[data-wear-category="7"]')
  await click('[data-shelf="1"]')
  await click('[data-remove="3"]')
  await click('.removePrompt button:first-of-type')
  assert.equal((await read()).favoriteLooks.length,4)
  await click('[data-remove="3"]')
  await click('.removePrompt button:last-child')
  assert.equal((await read()).favoriteLooks.length,3)
  assert.equal(await page.locator('[data-favorite]').count(),3)
  assert.deepEqual(errors,[])
  console.log('Passed all 64 lock masks, styles, reload, one-click reuse, pagination and removal.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try{await check(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
