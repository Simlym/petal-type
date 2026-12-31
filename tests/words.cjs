const openActivity = require('./open-activity.cjs')
// Run with Node + Playwright. Set CHROMIUM_PATH to use a system browser.
const assert = require('node:assert/strict')
const path = require('node:path')
const fs = require('node:fs')
const {chromium} = require('playwright')

async function check(browser) {
  const page = await browser.newPage({viewport: {width: 900, height: 650}})
  const web = path.resolve(__dirname, '../web')
  const errors = []
  page.setDefaultTimeout(5000)
  page.on('pageerror', e => errors.push(e.message))
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    const file = path.resolve(web, '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname))
    if (url.origin === 'https://test.local' && file.startsWith(web + path.sep) &&
        fs.statSync(file, {throwIfNoEntry: false})?.isFile()) {
      return route.fulfill({path: file})
    }
    errors.push(url.href)
    return route.abort()
  })

  const start = Date.UTC(2026, 0, 1)
  await page.clock.install({time:new Date(start)})
  await page.clock.pauseAt(new Date(start+60000))
  const click = s => page.locator(s).click()
  const text = s => page.locator(s).textContent()
  const attr = (s,name) => page.locator(s).getAttribute(name)
  const type = keys => page.keyboard.type(keys.toLowerCase())
  const select = (panel,name,value) => page.selectOption(panel+' select[name="'+name+'"]',value)
  await page.goto('https://test.local/')
  await click('nav [data-page="vocab"]')
  const lists = await page.evaluate(() => ({en:SchoolEnglish, zh:SchoolChinese}))
  const groups = {}
  for (const [subject,list] of Object.entries(lists)) {
    for (const entry of list) {
      assert.match(entry.book,/^[一二三四五][上下]$/)
      assert(entry.text.trim() && entry.unit.trim())
      assert.match(entry.keys,/^[A-Z]+$/)
      const spelled = subject === 'en' ? entry.word :
        entry.pinyin.replace(/[üǖǘǚǜ]/g,'v').normalize('NFD').replace(/[\u0300-\u036f ]/g,'')
      assert.equal(entry.keys,spelled.toUpperCase(),entry.text)
    }
    await click('#vocab [data-subject="'+subject+'"]')
    for (const grade of '一二三四五') {
      await select('#vocab','grade',grade)
      for (const term of '上下') {
        await select('#vocab','term',term)
        const expected = list.filter(w => w.book===grade+term)
        assert(expected.length>=5)
        assert.equal(await page.evaluate(()=>School.pool().length),expected.length)
        const target = await text('#v-answer')
        assert(expected.some(w=>w.keys===target),grade+term+' '+target)
      }
    }
    await select('#vocab','grade','三')
    await select('#vocab','term','上')
    const unit = list.find(w=>w.book==='三上').unit
    const items = groups[subject] = list.filter(w=>w.book==='三上' && w.unit===unit)
    await select('#vocab','group',unit)
    const first = await text('#v-answer')
    assert(items.some(w => w.keys===first))
    await type(first[0])
    await select('#vocab','group','')
    await select('#vocab','group',unit)
    await page.reload()
    await page.click('nav [data-page=vocab]')
    assert.equal(await text('#v-answer'),first)
    assert.equal(await text('#v-answer .done'),first[0])
    await click('#v-mode')
    assert.equal(await page.locator('#v-keys .lit').count(),0)
    await click('#v-hint')
    assert.equal(await text('#v-keys .lit'),first[1])
    await type(first[1]==='Q'?'P':'Q')
    assert.equal(await text('#v-answer .current'),first[1])
    await type(first.slice(1))
    await click('#v-mode')
    for (let n=1;n<5;n++) {
      const keys = await text('#v-answer')
      const item = items.find(w=>w.keys===keys)
      assert(item,keys)
      assert.equal(await text('#v-reading'),item.pinyin || item.word)
      await type(keys)
    }
    assert.equal(await page.locator('.v-results div').count(),5)
    await click('#v-review')
    assert.equal(await text('#v-answer'),first)
    await type(first)
    assert.equal(await text('#v-answer'),first)
    for (let i=0;i<4;i++) await type(first)
    await click('#v-challenge')
    await click('[data-game="3"]')
    assert.equal(await attr('#rush-book button[aria-pressed="true"]','data-subject'),subject)
    assert.equal(await page.inputValue('#rush-book [name="group"]'),unit)
    await click('#lobby')
    await click('nav [data-page="vocab"]')
    await click('#v-next')
  }

  await openActivity(page,'arcade')
  for (const [subject,items] of Object.entries(groups)) {
    for (const game of [3,4]) {
      await click('[data-game="'+game+'"]')
      await click('#rush-book [data-subject="'+subject+'"]')
      await select('#rush-book','group',items[0].unit)
      await click('#launch')
      await page.clock.fastForward(3200)
      assert.equal(await attr('#rush','data-phase'),'playing')
      if (game === 3) {
        // Race words longer than 9 letters use a sliding key window.
        for (let i=0;i<20 && await attr('#rush','data-phase')==='playing';i++) {
          const banner = await text('#race-banner')
          const word = items.find(w=>banner===(w.pinyin ? w.text+' · '+w.pinyin : w.text))
          assert(word,banner)
          assert.equal(await text('#race-keys'),word.keys.slice(0,9))
          await type(word.keys)
          await page.clock.fastForward(250)
        }
      } else {
        for (let i=0;i<9;i++) {
          const key = await attr('.bug.priority','data-word')
          const meaning = await text('.bug.priority small')
          assert(items.some(w=>w.keys===key && w.text===meaning),key+' '+meaning)
          await type(key)
          await page.clock.fastForward(250)
        }
      }
      assert.equal(await attr('#rush','data-win'),'true')
      assert.equal(await text('#accuracy'),'100%')
      await click('#lobby')
    }
  }
  assert.deepEqual(errors,[])
  console.log('Passed '+lists.en.length+' English words, '+lists.zh.length+' Chinese words, 20 books, recall, review, resume and all 4 word game runs.')
}

async function main() {
  const executablePath = process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
  const browser = await chromium.launch({executablePath})
  try { await check(browser) } finally { await browser.close() }
}
main().catch(err => { console.error(err); process.exitCode = 1 })
