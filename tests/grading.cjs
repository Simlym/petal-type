const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')
async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:610}})
  page.setDefaultTimeout(2500)
  const errors=[]
  page.on('pageerror',e=>{console.error(e);errors.push(e.message)})
  const click=s=>page.click(s)
  const key=k=>page.keyboard.press(k)
  const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('petalType.classroom.v1')))
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await click('nav [data-page=classroom]')
  await click('.landmark.school')
  await click('[data-mode="17"]')
  await click('.gradeCourse [data-subject=zh]')
  await page.selectOption('.gradeCourse [name=grade]','五')
  await page.selectOption('.gradeCourse [name=term]','下')
  await page.selectOption('.gradeCourse [name=group]',{index:2})
  for(let i=0;i<5;i++) {
    for(let j=0;j<3;j++) {
      const [shown,answer]=await page.locator('.gradeRow.checking').evaluate(row=>{
        const q=School.pool().find(w=>w.text===row.firstChild.textContent)
        return [row.querySelector('span').textContent.replaceAll(' ',''),q.keys.toLowerCase()]
      })
      const ok=shown===answer
      await key(ok?'f':'j')
      assert.match(await page.textContent('.gradeTools'),/再看看/)
      if(i%2) await click(ok?'.gradeYes':'.gradeNo')
      else await key(ok?'j':'f')
      if(!ok) {
        const parts=page.locator('.gradeTools .syllable')
        assert.equal(await parts.count(),(await page.textContent('.checking b')).length)
        assert.equal(await parts.nth(1).evaluate(el=>getComputedStyle(el,'::before').borderRadius),'50%')
        assert.equal(await page.textContent('.gradeTools mark'),answer[0])
        await key('x'===answer[0]?'y':'x')
        assert.match(await page.textContent('.gradeTools'),/再试/)
        await page.keyboard.type(answer)
      }
    }
    await page.waitForSelector('.gradePage.ready')
    assert.match(await page.locator('.gradePage').evaluate(el=>getComputedStyle(el).cursor),/stamp-cursor\.svg.*20 34/)
    if(i%2) {
      await click('.gradeTools button:last-child')
      await page.locator('.gradePage').click({position:{x:5,y:5}})
      assert.match(await page.textContent('.gradeSeal'),/加油/)
    } else await key('Enter')
    await page.waitForSelector('.gradeSeal')
    assert.doesNotMatch(await page.locator('.gradePage').evaluate(el=>getComputedStyle(el).cursor),/stamp-cursor/)
    assert.equal((await saved()).people.filter(p=>p.visits?.[17]).length,i+1)
    if(i<4) await click('.gradeYes')
  }
  assert.equal(Object.keys((await saved()).rewards).length,1)
  const records=(await saved()).life.homework['zh/五下']
  assert.equal(records.recent.length,15)
  assert.ok(records.weak.length>0)
  await click('#campusHome')
  await click('#showTasks')
  await click('.daily [data-trip="17"].achieved')
  await page.waitForSelector('.checking')
  await click('[data-mode="2"]')
  await page.waitForSelector('.copybook')
  const profile=await saved()
  profile.people=profile.people.filter(p=>p.visits?.[17]).slice(0,1)
  async function reload() {
    await page.evaluate(data=>localStorage.setItem('petalType.classroom.v1',JSON.stringify(data)),profile)
    await page.reload()
    await click('nav [data-page=classroom]')
    await click('.landmark.school')
    await click('[data-mode="17"]')
  }
  await reload()
  for(let j=0;j<3;j++) {
    await key('f')
    if(await page.locator('.checking .crossed').count()) await page.keyboard.type(await page.textContent('.gradeTools strong'))
    else await key('j')
  }
  await click('.gradeTools button:nth-child(3)')
  await key('Enter')
  await page.waitForSelector('.gradeSeal')
  assert.equal(Object.keys((await saved()).rewards).length,1)
  const practice=(await saved()).life.practice
  const select=async(name,value)=>page.selectOption('.gradeCourse [name='+name+']',value)
  await click('.gradeCourse [data-subject=en]')
  await select('grade','一')
  await select('term','上')
  await select('group','问候')
  async function checkBook(grade) {
    const questions=await page.locator('.gradeRow b').allTextContents()
    assert.equal(new Set(questions).size,grade?5:3)
    for(const question of questions) {
      let answer
      if(!grade) {
        answer=await page.evaluate(text=>SchoolEnglish.find(w=>w.book==='一上' && w.unit==='问候' && w.text===text).word,question)
      } else {
        const [left,op,right]=question.split(' ')
        const a=Number(left), b=parseFloat(right)
        const result={'+':a+b,'−':a-b,'×':a*b/(right.endsWith('%')?100:1),'÷':a/b}[op]
        assert.ok(result>=0 && Number.isFinite(result))
        if(grade<=2) assert.ok(Math.max(a,b,result)<=(grade===1?20:100))
        if(grade<5 || op==='÷') assert.ok(Number.isInteger(result))
        answer=String(Math.round(result*10)/10)
      }
      const ok=answer===await page.textContent('.checking span')
      await key(ok?'j':'f')
      if(!ok) {
        assert.equal(await page.textContent('.gradeTools strong'),answer)
        await key(grade?(answer.startsWith('0')?'1':'0'):'z')
        assert.match(await page.textContent('.gradeTools'),/再试/)
        await page.keyboard.type(answer.toLowerCase())
      }
    }
    await key('Enter')
    await page.waitForSelector('.gradeSeal')
  }
  // Exercise a perfect book with no corrections, including the reward path.
  await page.evaluate(()=>{
    const random=Math.random
    try {
      Math.random=()=>0
      document.querySelector('[data-mode="17"]').click()
    } finally { Math.random=random }
  })
  for(let i=0;i<3;i++) await key('j')
  assert.match(await page.textContent('.gradeTools'),/全对/)
  await key('Enter')
  await page.waitForSelector('.gradeSeal')
  const perfect=(await saved()).life.homework['en/一上']
  assert.deepEqual(perfect.weak,[])
  await click('.gradeYes')
  const next=await page.locator('.gradeRow b').allTextContents()
  assert.ok(next.every(name=>!perfect.recent.includes(name)))
  await checkBook(0)
  await click('.gradeCourse [data-subject=math]')
  for(let grade=1;grade<=6;grade++) {
    await select('mathGrade',String(grade))
    await checkBook(grade)
  }
  assert.deepEqual((await saved()).life.practice,practice)
  await click('.gradeCourse [data-subject=en]')
  assert.equal(await page.inputValue('.gradeCourse [name=group]'),'问候')
  profile.people=[]
  await reload()
  await page.waitForSelector('.gradeTools button')
  await click('.gradeTools button')
  assert.ok(await page.locator('#roster').isVisible())
  assert.deepEqual(errors,[])
  console.log('Passed grading, corrections, stamps and daily reward.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
