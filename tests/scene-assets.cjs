const assert=require('node:assert/strict')
const {chromium}=require('playwright')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
async function check(browser){
  const page=await browser.newPage({viewport:{width:900,height:610}})
  page.setDefaultTimeout(12000)
  const requests=new Set(),errors=[]
  page.on('request',r=>requests.add(new URL(r.url()).pathname.split('/').pop()))
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(process.env.ARCADE_TEST_URL || pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.waitForSelector('#returnDistrict')
  await page.waitForLoadState('networkidle')
  assert.ok(requests.has('campus-panorama.png'))
  for(const file of ['meadow.png','game-center.png','town-west.png','road.webp'])
    assert.ok(!requests.has(file),file+' requested on campus')
  const sample=()=>page.evaluate(()=>{
    const images=performance.getEntriesByType('resource').filter(r=>/\.(svg|png|webp|jpg)$/.test(r.name))
    return {requests:images.length,encodedBytes:images.reduce((n,r)=>n+r.encodedBodySize,0)}
  })
  console.log('Campus',await sample())
  await page.click('#returnDistrict')
  await page.waitForFunction(()=>document.querySelector('#gameBuilding img').naturalWidth>0)
  await page.click('#gameBuilding img')
  await page.click('[data-art=road]')
  await page.waitForLoadState('networkidle')
  assert.ok(requests.has('road.webp'))
  console.log('Through first game',await sample())
  await page.click('#lobby')
  await page.click('#backDistrict')
  await page.waitForFunction(()=>document.querySelector('#gameBuilding img').naturalWidth>0)
  assert.equal(await page.locator('#arcade > *').count(),0)
  await page.click('nav [data-page=learn]')
  await page.waitForLoadState('networkidle')
  assert.ok(requests.has('meadow.png'))
  assert.deepEqual(errors,[])
}
chromium.launch({executablePath:process.env.CHROMIUM_PATH}).then(async browser=>{
  try {await check(browser);console.log('Passed deferred scene assets and arcade teardown.')}
  finally {await browser.close()}
}).catch(e=>{console.error(e);process.exitCode=1})
