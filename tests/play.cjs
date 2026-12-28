const openActivity = require('./open-activity.cjs')
// Run with Node + Playwright. Uses only the rendered game board and normal inputs.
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
    const file = path.resolve(web, '.' + (url.pathname === '/' ? '/index.html' : url.pathname))
    if (url.origin === 'https://test.local' && file.startsWith(web + path.sep) &&
        fs.statSync(file, {throwIfNoEntry: false})?.isFile()) return route.fulfill({path: file})
    errors.push(url.href)
    return route.abort()
  })
  const click = s => page.locator(s).click()
  const text = s => page.locator(s).textContent()
  const type = keys => page.keyboard.type(keys.toLowerCase())
  const nav = name => openActivity(page,name)
  await page.goto('https://test.local/')
  await nav('learn')
  await type('fj')
  await click('#settings')
  await page.selectOption('select[name="theme"]', 'auto')
  assert.equal(await page.inputValue('[name=loopMode]'), 'single')
  await page.selectOption('[name=loopMode]', 'list')
  await page.fill('[name=musicVolume]', '37')
  assert.equal(await text('#volumeValue'), '37%')
  assert.equal(await page.inputValue('[name=effectsVolume]'), '80')
  await page.fill('[name=effectsVolume]', '65')
  assert.equal(await text('#effectsValue'), '65%')
  await click('[name=effects]')
  assert(await page.isDisabled('[name=effectsVolume]'))
  await click('[name=effects]')
  assert(await page.isEnabled('[name=effectsVolume]'))
  assert.equal(await page.inputValue('[name=musicVolume]'), '37')
  await click('#ok')
  await click('#sound')
  await click('#sound')
  await nav('arcade')

  async function stars(goal) {
    const front = () => page.locator('.falling b').first().textContent()
    await page.keyboard.press('Escape')
    await type(await front())
    assert.equal(await text('#score'), '得分 0')
    await click('#continue')
    for (let i = 0; i < goal; i++) await type(await front())
  }
  async function pond(goal) {
    // Walk horizontally then vertically to the flower, recomputing when it moves.
    for (let i = 0; i < goal; i++) {
      const route = await page.locator('.pad').evaluateAll(pads => {
        const cols = pads.length / 3
        let at = pads.findIndex(p => p.matches('.here'))
        const flower = pads.findIndex(p => p.matches('.bloom'))
        if (at < 0 || flower < 0 || at === flower) throw Error('Invalid pond layout')
        let keys = ''
        while (at !== flower) {
          const dx = flower % cols - at % cols
          at += dx ? Math.sign(dx) : Math.sign(flower - at) * cols
          keys += pads[at].dataset.letter
        }
        return keys
      })
      await type(route)
    }
  }
  async function road(goal) {
    for (let i = 0; i < goal; i++) {
      const word = (await text('#spelling')).replaceAll('空格', ' ')
      assert.match(word, /^[A-Z ]+$/)
      await type(word)
    }
  }
  for (let level = 0; level < 3; level++) {
    await click('[data-level="' + level + '"]')
    for (const [i, game] of [stars, pond, road].entries()) {
      const card = '[data-game="' + i + '"]'
      await click(card)
      const goal = Number((await text('#goal')).match(/\/\s*(\d+)/)[1])
      assert.equal(goal, [[10,16,24],[3,4,5],[4,5,6]][i][level])
      await game(goal)
      const score = await text('.game-end b')
      assert(parseInt(score) > 0)
      await click('#lobby')
      await page.reload()
      await openActivity(page,'arcade')
      assert.equal(await page.getAttribute('[data-level][aria-pressed=true]', 'data-level'), String(level))
      assert((await text(card + ' .record')).includes(score))
    }
  }
  assert.match(await text('#arcade-badges'), /9\s*\/\s*15/)
  await click('#settings')
  assert.equal(await page.inputValue('select[name="theme"]'), 'auto')
  assert.equal(await page.inputValue('[name=loopMode]'), 'list')
  assert.equal(await page.inputValue('[name=musicVolume]'), '37')
  assert.equal(await page.inputValue('[name=effectsVolume]'), '65')
  await click('#ok')
  await click('[data-game="0"]')
  await click('#pause')
  assert(await page.isVisible('#continue'))
  await click('#lobby')
  await nav('learn')
  assert.equal(await text('#total b'), '2')

  await nav('song')
  await click('#openStudio')
  await click('[data-voice="harp"]')
  await type('asdf')
  await click('#studio-undo')
  await click('.studio-key[data-tone="7"]')
  assert.equal(await text('.studio-roll'), 'ASD;')
  await click('#studio-play')
  assert.equal(await text('#studio-play'), '停止')
  await page.waitForFunction(() => document.querySelector('#studio-play').textContent === '回放')
  await click('[data-sheet="1"]')
  await type('jk')
  await page.reload()
  await openActivity(page,'studio')
  assert.equal(await text('.studio-roll'), 'JK')
  assert.equal(await page.getAttribute('[data-voice="harp"]', 'aria-pressed'), 'true')
  await click('[data-sheet="0"]')
  assert.equal(await text('.studio-roll'), 'ASD;')
  await click('#studio-clear')
  assert.equal(await text('.studio-roll'), 'ASD;')
  await click('#studio-clear')
  assert.equal(await text('.studio-roll'), '')
  await page.reload()
  await openActivity(page,'studio')
  await click('#studio-undo')
  assert.equal(await text('.studio-roll'), 'ASD;')
  await click('#studio-play')
  await click('#studio-back')
  await click('[data-song="0"]')
  await type('f')
  assert.equal(await text('#total b'), '1')
  await click('#pick')
  await nav('learn')
  assert.equal(await text('#total b'), '2')
  await nav('song')
  await click('#openStudio')
  assert.equal(await text('#studio-play'), '回放')
  assert.equal(await text('.studio-roll'), 'ASD;')
  assert.deepEqual(errors, [])
  console.log('Passed all 9 arcade rounds, pause, records, composition, replay, undo and navigation.')
}

async function main() {
  const executablePath = process.env.CHROMIUM_PATH || (fs.existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
  const browser = await chromium.launch({executablePath})
  try { await check(browser) } finally { await browser.close() }
}
main().catch(err => { console.error(err); process.exitCode = 1 })
