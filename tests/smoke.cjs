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
  await page.goto('https://test.local/')
  const click = s => page.locator(s).click()
  const text = s => page.locator(s).textContent()
  const count = async n => assert.equal(await text('#total b'), String(n))
  const garden = () => click('nav [data-page="garden"]')
  const flower = (kind, i) => `#garden [data-kind="${kind}"][data-i="${i}"]`
  const {lessons, songs} = await page.evaluate(() => ({lessons, songs}))
  assert.equal(lessons.length, 100)
  assert.equal(songs.length, 12)
  for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ ') {
    assert(lessons.some(l => l.keys.includes(c)), 'Missing ' + c)
  }
  for (const {keys, beats, pitches, title} of songs) {
    assert.equal(beats.length, keys.length, title)
    assert.equal(pitches.length, keys.length, title)
    assert(beats.every(b => Number.isFinite(b) && b > 0), title)
    assert(pitches.every(p => Number.isInteger(p) && p >= 0 && p <= 7), title)
  }

  // Prefer v0.3 when both old versions were used, leaving the originals intact.
  const v3 = await page.evaluate(() => {
    const old = JSON.stringify({...state, page:'arcade', records:{sky1:124}, difficulty:1, song:11})
    localStorage.clear()
    localStorage.setItem('petalType.v2', JSON.stringify({...state, page:'learn'}))
    localStorage.setItem('petalType.v3', old)
    return old
  })
  await page.reload()
  assert.match(await text('#arcade-badges'), /1\s*\/\s*15/)
  assert.match(await text('[data-game="0"]'), /124/)
  await click('[data-level="2"]')
  assert.equal(await page.evaluate(() => localStorage.getItem('petalType.v3')), v3)
  assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('petalType.v4')).difficulty), 2)
  await page.reload()
  assert.equal(await page.getAttribute('[data-level="2"]', 'aria-pressed'), 'true')

  // A v0.2 profile predates the expanded song library.
  await page.evaluate(() => {
    localStorage.clear()
    localStorage.setItem('petalType.v2', JSON.stringify({
    music: false, effects: true, mute: true, animate: true, step: 570,
    learn: 1, song: 1, page: 'learn', correct: 18, attempts: 19, weak: {D: 3}, waterings: 0,
    runs: {learn1: {pos: 2, review: ['D']}}, awards: {learn0: true, song0: true}
    }))
  })
  await page.reload()
  await count(2)
  const oldData = await page.evaluate(() => localStorage.getItem('petalType.v2'))
  await page.keyboard.type('k')
  await page.reload()
  await count(3)
  assert.equal(await page.evaluate(() => localStorage.getItem('petalType.v2')), oldData)
  assert.equal(await text('#exercise h1'), lessons[1].title)
  assert.equal(await page.getAttribute('#sound', 'title'), '打开声音')
  await garden()
  assert.match(await text('#garden'), /\b2\s*\/\s*112\b/)
  assert((await text(flower('learn', 0))).includes(lessons[0].prize))
  await click('#musicFlowers')
  assert((await text(flower('song', 0))).includes(songs[0].prize))
  await page.evaluate(() => localStorage.clear())
  await page.reload()

  await page.keyboard.type('x')
  await count(0)
  assert.match(await text('#guide'), /左手食指/)
  await page.keyboard.press('f')
  await page.keyboard.down('j')
  await page.keyboard.down('j')
  await page.keyboard.up('j')
  await count(2)
  await page.reload()
  await count(2)
  await click('#pick')
  await click('.list [data-i="1"]')
  await count(0)
  await click('#pick')
  await click('.list [data-i="0"]')
  await count(2)
  await click('#reset')
  await count(0)

  async function complete(list) {
    for (const [i, item] of list.entries()) {
      assert.equal(await text('#exercise h1'), item.title)
      const board = await page.locator('#board').boundingBox()
      assert(board.x >= 0 && board.x + board.width <= 900 && board.y + board.height <= 651,
        'Keyboard clipped in ' + item.title + ' ' + JSON.stringify(board))
      for (const [n, char] of [...item.keys].entries()) {
        await count(n)
        const key = char === ' ' ? '空格' : char
        assert.equal(await text('#board .lit'), key)
        assert.equal(await text('#letters .current'), key)
        await page.keyboard.press(char.toLowerCase())
      }
      assert((await text('dialog[open] h2')).includes(item.prize))
      await click(i + 1 < list.length ? '#advance' : '#visit')
    }
  }
  await click('#hintMode')
  await complete(lessons)
  const beds = await page.locator('#garden [data-kind="learn"]:visible').evaluateAll(nodes => {
    const distinct = prop => new Set(nodes.map(n => n[prop])).size
    return [nodes.length, distinct('offsetLeft'), distinct('offsetTop')]
  })
  assert.deepEqual(beds, [100, 4, 25])
  await click(flower('learn', 0))
  await page.keyboard.type(lessons[0].keys.toLowerCase())
  await click('#again')
  await count(0)

  await click('#settings')
  await page.selectOption('select[name="step"]', '390')
  await click('#ok')
  await click('nav [data-page="song"]')
  await click('#library [data-song="0"]')
  await click('#demo')
  await page.keyboard.press('f')
  await count(0)
  await page.keyboard.press('Escape')
  await click('#memory')
  assert.equal(await page.locator('#board .lit').count(), 0)
  await page.keyboard.press('z')
  assert.equal(await text('#board .lit'), 'F')
  await click('#memory')
  await click('#demo')
  await page.waitForFunction(() => document.querySelector('#demo').textContent.includes('听示范'),
    null, {timeout: 390 * songs[0].beats.reduce((sum, b) => sum + b, 0) + 3000})
  await count(0)
  await complete(songs)
  await page.reload()
  await garden()
  assert.match(await text('#garden'), /112\s*\/\s*112/)
  await click(flower('learn', 0))
  await page.keyboard.press('x')
  await garden()
  await click('#water')
  const review = await page.evaluate(() => task.keys)
  assert.equal(review.length, 8)
  assert.equal(review[0], 'F')
  await page.keyboard.press(review[0].toLowerCase())
  await page.reload()
  await count(1)
  assert.equal(await page.evaluate(() => task.keys), review)
  await page.keyboard.type(review.slice(1).toLowerCase())
  assert.match(await text('dialog[open] h2'), /浇水 1 次/)
  await click('#visit')
  assert.match(await text('#garden'), /112\s*\/\s*112/)
  await click('#musicFlowers')
  assert.equal(await page.locator('#garden [data-kind="song"]:visible').count(), songs.length)
  for (const [i, song] of songs.entries()) {
    assert((await text(flower('song', i))).includes(song.prize), song.title)
  }
  await click(flower('song', 0))
  assert.equal(await text('#exercise h1'), songs[0].title)
  await click('#sound')
  await click('#demo')
  assert.match(await text('#speech'), /静音/)
  assert.equal(await page.getAttribute('#sound', 'title'), '打开声音')
  await click('#demo')
  await click('#sound')
  await click('#settings')
  assert.equal(await page.inputValue('select[name="step"]'), '390')
  assert.deepEqual(errors, [])
  console.log('Passed 100 lessons, 12 songs, v0.2 and v0.3 saves, restart, persistence, awards and controls.')
}

async function main() {
  const executablePath = process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
  const browser = await chromium.launch({executablePath})
  try { await check(browser) } finally { await browser.close() }
}
main().catch(err => { console.error(err); process.exitCode = 1 })
