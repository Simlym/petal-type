const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
async function check(browser){
  const p=await browser.newPage({viewport:{width:1050,height:660},reducedMotion:'reduce'})
  const errors=[]
  p.on('pageerror',e=>{errors.push(e.stack);console.error(e.stack)})
  const click=s=>p.click(s),press=k=>p.keyboard.press(k)
  const read=()=>p.evaluate(()=>JSON.parse(Profiles.store.getItem('petalType.classroom.v1')).life.guided)
  const snap=async name=>{if(process.env.CLASS_SHOTS)await p.screenshot({path:path.join(process.env.CLASS_SHOTS,name+'.jpg')})}
  p.setDefaultTimeout(8000)
  await p.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href,{timeout:30000})
  async function time(t){
    await click('.schoolClock')
    await p.fill('[type=datetime-local]','2026-06-01T'+t)
    await p.selectOption('.schoolPlanner select','0')
    await click('#applyTime')
    await click('.schoolPlanner .exit')
  }
  await time('08:47')
  await click('.followTime')
  await p.waitForSelector('#followClass')
  await snap('entry')
  await press(';')
  await p.waitForSelector('.study input:focus')
  const {rows}=await read()
  const answer=async i=>{
    await p.keyboard.type(rows[i][1])
    await press('Enter')
    assert.equal((await read()).results.length,i+1)
    await press('Enter')
  }
  await snap('demo')
  await answer(0)
  await snap('called')
  await press('F2')
  await p.waitForSelector('.askBoard')
  assert.equal(await p.textContent('.askBoard .boardPrompt span'),rows[1][3]?.text||rows[1][0])
  await snap('lead')
  await press('Enter')
  await press('1')
  await press('e')
  await p.keyboard.type(rows[1][1])
  await press('Enter')
  assert.deepEqual((await read()).results,['示范','带练'])
  await p.evaluate(()=>state.mute=true)
  await press('F2')
  await p.waitForSelector('.study input')
  await snap('listen')
  assert.match(await p.textContent('.studyLine'),/看题/)
  await p.keyboard.type('zzz')
  await press('Enter')
  assert.equal((await read()).results.length,2)
  await snap('correct')
  await answer(2)
  await press('Escape')
  await press('/')
  await p.keyboard.type('class')
  await p.waitForSelector('.study input')
  await answer(3)
  await answer(4)
  await p.waitForSelector('.studyEnd')
  assert.deepEqual((await read()).results,['示范','带练','订正','独立','独立'])
  await snap('summary')
  await press('Escape')
  await time('09:25')
  await click('#followClass')
  assert.equal((await read()).n,2)
  assert.equal((await read()).results.length,0)
  await press('Escape')
  // Stub the operating system voice list so even headless Chromium exercises dictation.
  await p.evaluate(()=>{
    state.mute=false
    state.effects=true
    state.effectsVolume=65
    window.spoken=[]
    Object.defineProperty(window,'speechSynthesis',{value:{
      getVoices:()=>[{localService:false,lang:'en-US'},{localService:true,lang:'en-GB'}],
      speak:u=>spoken.push([u.lang,u.text]),cancel:()=>{}
    }})
    window.SpeechSynthesisUtterance=class {constructor(text){this.text=text}}
  })
  await time('10:35')
  await press(';')
  assert.equal((await read()).n,3)
  const english=(await read()).rows
  for(let i=0;i<2;i++){
    await p.keyboard.type(english[i][1])
    await press('Enter')
    await press('Enter')
  }
  await press('F3')
  assert.deepEqual(await p.evaluate(()=>spoken),Array(2).fill(['en-GB',english[2][1]]))
  await press('F4')
  assert.equal(await p.textContent('.studyBoard b'),english[2][3].text)
  await press('Escape')
  await time('12:05')
  assert.equal(await p.isVisible('#followClass'),false)
  assert.deepEqual(errors,[])
  console.log('Guided lesson passed')
}
;(async()=>{
  const b=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try{await check(b)}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
