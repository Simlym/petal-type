const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

async function check(browser){
  const p=await browser.newPage({viewport:{width:1050,height:660},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',error=>errors.push(error.message))
  p.setDefaultTimeout(9000)
  const click=s=>p.click(s)
  const press=k=>p.keyboard.press(k)
  const scene=async name=>{
    for(const [width,height] of [[900,610],[1920,1080],[1050,660]]){
      await p.setViewportSize({width,height})
      if(name==='map') await p.waitForFunction(()=>document.querySelector('.campusVista').scrollLeft===innerWidth)
      await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve))))
      const bad=await p.evaluate(()=>{
        const issues=[]
        const controls=document.querySelectorAll(document.querySelector('dialog[open]')?'dialog[open] .exit,dialog[open] #switchPlan,dialog[open] #goSchool':'.mapBar>button,.dayHead button,.classTabs:not(.mapBar)>button,.sceneTabs button,.venueNow button,.classWelcome button,.wordTrigger,.classLobby .pupil')
        for(const b of controls){
          if(!b.getClientRects().length || b.disabled) continue
          const r=b.getBoundingClientRect()
          if(!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)) || r.x<0 || r.right>innerWidth+1) issues.push(b.id||b.textContent)
        }
        const last=document.querySelector('.schoolPlanner tbody tr:last-child')
        if(last && last.getBoundingClientRect().bottom>last.closest('dialog').getBoundingClientRect().bottom) issues.push('last period clipped')
        if(document.documentElement.scrollWidth>innerWidth || document.documentElement.scrollHeight>innerHeight+1) issues.push('page overflow')
        return issues
      })
      if(bad.length) errors.push([name,width,bad])
    }
    if(process.env.CLASS_SHOTS) await p.screenshot({path:path.join(process.env.CLASS_SHOTS,name+'.jpg'),quality:92})
  }
  await p.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href,{timeout:30000})
  await click('.schoolClock')
  await p.fill('[type=datetime-local]','2026-06-01T08:47')
  await p.selectOption('.schoolPlanner select','0')
  await click('#applyTime')
  await click('.schoolPlanner .exit')
  await scene('map')
  await click('.followTime')
  await scene('student')
  await click('.wallClock')
  await scene('clock')
  await press('8')
  await p.waitForSelector('#editHours')
  await scene('week')
  await press('8')
  await click('.schoolPlanner .exit')
  assert.match(await p.textContent('.schoolClock small'),/09:20 数学/)
  await press('2')
  await scene('teacher')
  await press('3')
  await scene('principal')
  await press('1')
  await press('6')
  await press('4')
  await press('1')
  await scene('cat')
  await press('0')
  await press('6')
  await press('7')
  await press('1')
  await scene('check')
  await press('0')
  await p.keyboard.type('chen')
  await scene('practice')
  await press('0')
  await click('#campusHome')
  for(const [trip,name] of [[13,'lunch'],[8,'library'],[4,'gate'],[5,'field']]){
    await click('.landmark[data-trip="'+trip+'"]')
    await scene(name)
    assert.match(await p.textContent('.venueNow'),/学生.*08:47.*教学楼/)
    await click('.venueNow button')
    await p.waitForSelector('.classLobby')
    await click('#campusHome')
  }
  assert.deepEqual(errors,[])
  console.log('Campus day navigation and hit targets passed at three viewport sizes.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try{await check(browser)}finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
