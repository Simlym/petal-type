const openActivity = require('./open-activity.cjs')
// Capture the three interface images used in README.md.
// Run with Node + Playwright. Set CHROMIUM_PATH to override browser detection.
const fs = require('node:fs')
const path = require('node:path')
const {chromium} = require('playwright')

async function main() {
  const root = path.resolve(__dirname, '..')
  const web = path.join(root, 'web')
  const output = path.join(root, 'docs', 'screenshots')
  fs.mkdirSync(output, {recursive: true})

  const candidates = [
    process.env.CHROMIUM_PATH,
    'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
    'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    '/usr/bin/chromium'
  ].filter(Boolean)
  const executablePath = candidates.find(file => fs.existsSync(file))
  const browser = await chromium.launch({executablePath, headless: true})

  try {
    const page = await browser.newPage({
      viewport: {width: 1200, height: 800},
      deviceScaleFactor: 1
    })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    page.setDefaultTimeout(10000)
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      const file = path.resolve(web, '.' + decodeURIComponent(
        url.pathname === '/' ? '/index.html' : url.pathname
      ))
      if (url.origin === 'https://test.local' && file.startsWith(web + path.sep) &&
          fs.statSync(file, {throwIfNoEntry: false})?.isFile()) {
        return route.fulfill({path: file})
      }
      errors.push(url.href)
      return route.abort()
    })

    const start = Date.UTC(2026, 0, 1)
    await page.clock.install({time: new Date(start)})
    await page.clock.pauseAt(new Date(start + 60000))
    await page.goto('https://test.local/')

    await openActivity(page,'learn')
    const firstKeys = await page.evaluate(() => lessons[0].keys.slice(0, 3).toLowerCase())
    await page.keyboard.type(firstKeys)
    await page.screenshot({path: path.join(output, 'typing.png'), fullPage: true})

    await page.click('nav [data-page="vocab"]')
    const answer = (await page.locator('#v-answer').textContent()).trim()
    await page.keyboard.type(answer.slice(0, Math.min(3, answer.length - 1)).toLowerCase())
    await page.screenshot({path: path.join(output, 'vocabulary.png'), fullPage: true})

    await openActivity(page,'arcade')
    await page.click('[data-game="3"]')
    await page.click('#launch')
    await page.clock.runFor(3200)
    for (let i = 0; i < 7; i++) {
      const key = await page.locator('#race-keys .needed').first().getAttribute('data-key')
      await page.keyboard.press(key === ' ' ? 'Space' : key.toLowerCase())
      await page.clock.runFor(150)
    }
    await page.screenshot({path: path.join(output, 'racing.png'), fullPage: true})

    if (errors.length) throw new Error(errors.join('\n'))
    console.log('Saved typing.png, vocabulary.png and racing.png to docs/screenshots/.')
  } finally {
    await browser.close()
  }
}

main().catch(error => {
  console.error(error)
  process.exitCode = 1
})
