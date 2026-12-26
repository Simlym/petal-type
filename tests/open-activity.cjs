module.exports = async function openActivity(page, name) {
  if (name === 'learn') return page.click('nav [data-page=learn]')
  await page.click('nav [data-page=classroom]')
  if (name === 'arcade') {
    await page.click('#returnDistrict')
    return page.click('#gameBuilding img')
  }
  if (name === 'garden' || name === 'water') {
    await page.click('#toGarden')
    await page.waitForSelector('.mapBar[data-scene=garden]')
    if (name === 'water') await page.click('#water')
    return
  }
  await page.click('#musicHouse')
  await page.click(name === 'studio' ? '#recordingDesk' : '#musicStand')
}
