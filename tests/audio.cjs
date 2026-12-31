const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const path=require('node:path')

async function check(browser) {
  const page=await browser.newPage()
  await page.addScriptTag({path:path.resolve(__dirname,'../web/interaction-samples.js')})
  // Render through the actual mixer without depending on an audio device.
  async function render(names,settings={}) {
    await page.addScriptTag({path:path.resolve(__dirname,'../web/audio.js')})
    return page.evaluate(async ({names,settings})=>{
      const ctx=new OfflineAudioContext(2,48000,48000)
      window.AudioContext=function(){return ctx}
      const audio=window.PetalAudio
      audio.settings(false,settings.enabled??true)
      audio.effectsVolume(settings.volume??.8)
      audio.unlock()
      if(settings.paused) audio.pause(true)
      for(const name of names) {
        if(name==='win') audio.win()
        else if(name==='fruitPop'||name==='moleHit') audio.hit(3,name)
        else audio.cue(name)
      }
      const samples=(await ctx.startRendering()).getChannelData(0)
      return samples.reduce((sum,v)=>sum+v*v,0)
    },{names,settings})
  }
  const picnic=['fruitPop','fruitCheer','moleUp','moleHit','moleMiss']
  for(const name of [...picnic,'classAsk','handUp','classReply','classThink',
    'step','settle','nap','toss','catch','nibble','water','dance','win',
    'puppy','bunny','rub','landing','paws','leaves','turn','switch','discover','retry','deskMove']) {
    assert.ok(await render([name])>0,name)
  }
  const pat=await render(['pat'])
  assert.ok(pat>0)
  assert.ok(Math.abs(await render(['pat','pat','pat'])-pat)<pat*1e-5)
  assert.ok(await render(['pat'],{volume:.2})<pat)
  for(const settings of [{paused:true},{volume:0},{enabled:false}]) {
    assert.equal(await render([...picnic,'step','pat','win','retry','deskMove'],settings),0)
  }
  console.log('Passed synthesized effects, pat rate limit, volume, pause and mute.')
}

;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
