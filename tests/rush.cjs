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

  // Drive the application's RAF loop, including every frame of the countdown.
  const start = Date.UTC(2026, 0, 1)
  await page.clock.install({time: new Date(start)})
  await page.clock.pauseAt(new Date(start + 60000))
  const advance = ms => page.clock.runFor(ms)
  const click = s => page.locator(s).click()
  const text = s => page.locator(s).textContent()
  const attr = (s, name) => page.locator(s).getAttribute(name)
  const phase = async expected => assert.equal(await attr('#rush', 'data-phase'), expected)
  const type = s => page.keyboard.type(s.toLowerCase())
  const enter = i => click('[data-game="' + i + '"]')
  const raceKey = () => attr('#race-keys .needed', 'data-key')
  const badges = async n => {
    assert.equal((await text('#arcade-badges')).replace(/\s/g, '').match(/\d+\/\d+/)?.[0], n + '/21')
  }
  await page.goto('https://test.local/')
  await openActivity(page,'arcade')
  await badges(0)

  async function launch(space = false) {
    await phase('ready')
    await type('fj')
    await phase('ready')
    if (space) await page.keyboard.press('Space')
    else await click('#launch')
    await advance(2800)
    await type('asdf')
    await phase('countdown')
    await advance(400)
    await phase('playing')
  }

  async function pauseAndResume(escape) {
    await click('#pause')
    await phase('paused')
    const clock = await text('#clock')
    await type('asdf')
    await page.clock.fastForward(40000)
    assert.equal(await text('#clock'), clock)
    await phase('paused')
    if (escape) await page.keyboard.press('Escape')
    else await click('#continue')
    await advance(100)
    await phase('playing')
  }

  async function result(win, accuracy) {
    await advance(500)
    await phase('result')
    assert.equal(await attr('#rush', 'data-win'), String(win))
    if (accuracy) assert.equal((await text('#accuracy')).trim(), accuracy)
    if (win) assert(Number(await text('#rate')) > 0)
  }

  async function race(keys) {
    for (let n = 0; n < keys; n++) {
      const key = await raceKey()
      assert.match(key, /^[A-Z ]$/)
      await type(key)
      await advance(160)
    }
  }

  async function defend() {
    const lanes = new Set()
    for (let n = 0; n < 9; n++) {
      // Allow for a gap before the next wave.
      const target = page.locator('.bug.priority[data-lane]')
      for (let i = 0; i < 50 && !await target.count(); i++) await advance(100)
      assert.equal(await target.count(), 1, 'Missing recommended target ' + (n + 1))
      lanes.add(await target.getAttribute('data-lane'))
      const word = await target.getAttribute('data-word')
      assert.match(word, /^[A-Z]+$/)
      await type(word)
      await advance(300)
    }
    assert.equal(lanes.size, 3)
  }

  // Inactivity, finishing after the leader, and inaccurate typing all lose.
  await enter(3)
  await launch()
  await page.clock.fastForward(35000)
  await phase('playing')
  assert.match(await text('#clock'), /争第二/)
  await advance(1200)
  await result(false)
  await click('#replay')
  await launch(true)
  await page.clock.fastForward(30500)
  await race(15)
  await result(false, '100%')
  await click('#replay')
  await launch()
  const firstRow = await text('#race-keys')
  assert.equal(firstRow.length, 9)
  await type((await raceKey()) === 'A' ? 'xxx' : 'aaa')
  for (let i = 0; i < firstRow.length; i++) {
    assert.equal(await text('#race-keys'), firstRow)
    assert.equal(await page.locator('#race-keys .typed').count(), i)
    assert.equal(await raceKey(), firstRow[i])
    await race(1)
  }
  assert.equal((await text('#race-keys')).length, 6)
  assert.equal(await page.locator('#race-keys b:first-child.needed').count(), 1)
  await race(6)
  await result(false, '83%')
  await click('#lobby')
  await enter(4)
  await launch()
  await page.clock.fastForward(60000)
  await result(false)
  await click('#lobby')
  await badges(0)

  for (let level = 0; level < 3; level++) {
    await click('[data-level="' + level + '"]')
    for (const game of [3, 4]) {
      await enter(game)
      await launch(game === 4)
      await pauseAndResume(game === 3)
      if (game === 3) await race([15, 30, 45][level])
      else await defend()
      await result(true, '100%')
      if (game === 3 && level === 2) {
        await click('#push')
        await phase('ready')
        assert.equal(await text('#pace'), '96 键/分')
      }
      await click('#lobby')
      await badges(level * 2 + game - 2)
    }
  }
  await page.reload()
  await openActivity(page,'arcade')
  await badges(6)
  assert.equal(await attr('[data-level][aria-pressed=true]', 'data-level'), '2')
  await enter(3)
  assert.equal(await text('#pace'), '96 键/分')
  await click('#slower')
  assert(await page.isDisabled('#slower'))
  for (let i=0;i<15;i++) await click('#faster')
  assert.equal(await text('#pace'), '180 键/分')
  assert(await page.isDisabled('#faster'))
  await launch()
  assert.match(await text('#objective'), /0 \/ 90 键/)
  assert.ok(await page.isHidden('body > header'))
  await click('#pause')
  await phase('paused')
  await click('#continue')
  await phase('playing')
  await page.evaluate(() => document.dispatchEvent(new KeyboardEvent('keydown',{key:'a', isComposing:true})))
  await phase('paused')
  assert.match(await text('#speech'), /英文输入法/)
  assert.deepEqual(errors, [])
  console.log('Passed all 6 timed rounds, countdown, pause, failures, accuracy and saved badges.')
}

async function main() {
  const executablePath = process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
  const browser = await chromium.launch({executablePath})
  try { await check(browser) } finally { await browser.close() }
}
main().catch(err => { console.error(err); process.exitCode = 1 })
