const {chromium}=require('playwright')
const assert=require('node:assert/strict')
const {pathToFileURL}=require('node:url')
const path=require('node:path')

async function check(browser) {
  const page=await browser.newPage({viewport:{width:900,height:610}})
  page.setDefaultTimeout(4000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const click=s=>page.click(s)
  const read=()=>page.evaluate(()=>JSON.parse(Profiles.store.getItem('petalType.classroom.v1')))
  const offset=()=>page.locator('.campusVista').evaluate(el=>el.scrollLeft-el.clientWidth)
  const settled=index=>page.waitForFunction(i=>{
    const vista=document.querySelector('.campusVista')
    return vista.scrollLeft===i*vista.clientWidth && !vista.querySelector(':scope > .mapPal')
  },index)
  async function pan(x,y,dx,dy) {
    await page.mouse.move(x,y)
    await page.mouse.down({button:'right'})
    await page.mouse.move(x+dx,y+dy,{steps:8})
    await page.mouse.up({button:'right'})
    assert.equal(await page.locator('.panning').count(),0)
    const position=1+await offset()/page.viewportSize().width
    if(Math.abs(position-Math.round(position))<.15) await settled(Math.round(position))
  }
  await page.goto(pathToFileURL(path.resolve(__dirname,'../web/index.html')).href)
  await page.evaluate(()=>{
    const people=['小雨','明明','小兰'].map(name=>({name,gender:'未设置',role:'同学',py:'xiao yu',lit:false}))
    people[0].resident=true
    people[1].home={plan:'moon',hearts:7}
    Profiles.store.setItem('petalType.classroom.v1',JSON.stringify({
      school:'小学',group:'一班',people,life:{coins:60,streetOrder:[2,0,1,3,4,5]}
    }))
  })
  await click('nav [data-page=classroom]')
  assert.equal(await page.locator('#toDistrict').count(),0)
  const enter=()=>pan(page.viewportSize().width-40,300,80-page.viewportSize().width,0)
  const pal=await page.locator('.mapPal').elementHandle()
  const initial=await pal.boundingBox()
  const panorama=()=>page.evaluate(()=>['.gardenLawn','.campusMap','.districtLawn'].map(selector=>{
    const {top,height}=document.querySelector(selector).getBoundingClientRect()
    return [top,height]
  }))
  const [bounds]=await panorama()
  const aligned=async()=>assert.deepEqual(await panorama(),[bounds,bounds,bounds])
  const follow=async selector=>{
    await page.waitForSelector(selector+' > .mapPal')
    assert.ok(await pal.evaluate((el,s)=>el.parentElement.matches(s),selector))
    assert.equal(await page.locator('.mapPal').count(),1)
    assert.equal((await pal.boundingBox()).width,initial.width)
  }
  await pan(40,300,450,0)
  await follow('.campusVista')
  await aligned()
  assert.equal((await page.locator('.dayHead').boundingBox()).x,0)
  const midway=await pal.boundingBox()
  assert.ok(midway.x>initial.x && midway.x+midway.width<900)
  await pan(40,300,820,0)
  assert.equal(await offset(),-900)
  await follow('.gardenSide')
  await aligned()
  assert.ok(await page.isHidden('.dayHead'))
  assert.equal(await page.textContent('.mapBar strong'),'我的花园')
  assert.ok(await page.isHidden('#openLife'))
  assert.ok(await page.isVisible('.gardenSummary'))
  assert.ok((await pal.boundingBox()).x>midway.x)
  assert.match(await page.textContent('.patPal span'),/新大陆/)
  await click('#leaveGarden')
  await follow('.campusMap')
  assert.equal(await page.textContent('.mapBar strong'),'快乐校园')
  assert.ok(await page.isVisible('#openLife'))
  assert.equal(await page.locator('#decorate').count(),0)
  assert.equal(await offset(),0)
  await click('#toGarden')
  await follow('.gardenSide')
  assert.equal(await page.textContent('.patPal span'),'')
  await click('.patPal')
  assert.equal(await pal.getAttribute('data-pose'),'happy')
  assert.equal(await offset(),-900)
  await pan(850,300,-820,0)
  assert.equal(await offset(),0)
  const before=await read()
  await pan(820,300,-400,0)
  assert.equal(await offset(),400)
  await follow('.campusVista')
  await aligned()
  await pan(750,390,-560,-135)
  assert.equal(await offset(),900)
  await follow('.district')
  await aligned()
  assert.equal(await page.textContent('.mapBar strong'),'成长社区')
  assert.ok(await page.isHidden('#openLife'))
  assert.equal(await page.locator('.streetBar #classGarden').count(),0)
  assert.match(await page.textContent('.patPal span'),/小镇/)
  const streetLeft=()=>page.locator('.campusVista').evaluate(el=>el.scrollLeft-2*innerWidth)
  assert.equal(await streetLeft(),0)
  assert.equal(await page.locator('.residentHouse').getAttribute('data-door'),'1')
  assert.equal(await page.locator('[data-visit="1"]').getAttribute('data-door'),'0')
  await pan(340,440,0,-200)
  assert.equal(await streetLeft(),0)
  const streetLayers=()=>page.evaluate(()=>{
    const left=selector=>document.querySelector(selector).getBoundingClientRect().left
    const next='.townBlock:nth-child(2) .townLandscape'
    return [left('.districtLawn'),left('.townPlot'),left(next),left('[data-door="7"]')]
  })
  const layouts=await page.locator('.townBlock').evaluateAll(blocks=>blocks.map(block=>({
    road:block.querySelector('svg > path').getAttribute('d'),
    trees:[...block.querySelectorAll('.townLandscape i')].map(i=>i.style.left).join(','),
    houses:[...block.querySelectorAll('.townPlot')].map(el=>el.style.getPropertyValue('--y')).join(','),
    orientation:getComputedStyle(block.querySelector('.townLandscape')).transform
  })))
  assert.ok(layouts.every(layout=>layout.orientation==='none'))
  for(const key of ['road','houses','trees']) assert.equal(new Set(layouts.slice(0,5).map(l=>l[key])).size,5)
  const layers=await streetLayers()
  const scenes=await page.locator('.townLandscape').evaluateAll(els=>Promise.all(els.slice(0,5).map(async el=>{
    const bg=getComputedStyle(el,'::before')
    const props=[...el.querySelectorAll('i[style*=".webp"]')]
    const img=new Image()
    img.src=props[0].style.backgroundImage.slice(5,-2)
    await img.decode()
    return [bg.backgroundImage,bg.transform,img.src.split('/').pop(),new Set(props.map(p=>p.style.backgroundPosition)).size]
  })))
  assert.equal(scenes[0][0],'none') // The first street reveals the original districtLawn.
  assert.deepEqual(scenes.map(scene=>scene[2]),['sakura','star','sun','bell','laurel'].map(name=>'town-'+name+'.webp'))
  assert.ok(scenes.every(scene=>scene[3]===4))
  scenes.slice(1).forEach(([image,transform],i)=>{
    assert.match(image,/campus-panorama/)
    assert.equal(transform==='none',i%2===1)
  })
  await page.mouse.wheel(0,200)
  await page.waitForFunction(()=>document.querySelector('.campusVista').scrollLeft-2*innerWidth===200)
  assert.deepEqual(await streetLayers(),layers.map(x=>x-200))
  await pan(50,250,500,120)
  assert.deepEqual(await streetLayers(),layers.map(x=>x+300))
  assert.equal(await streetLeft(),-300)
  assert.equal(await page.locator('.streetHint').count(),0)
  assert.ok(await page.evaluate(()=>Math.abs(document.querySelector('.districtLawn').getBoundingClientRect().left-document.querySelector('.campusMap').getBoundingClientRect().right)<1))
  await pan(50,250,600,0)
  assert.equal(await offset(),0)
  assert.deepEqual(await read(),before)
  await enter()
  await page.waitForFunction(()=>document.querySelector('.campusVista').scrollLeft===1800)
  assert.equal(await streetLeft(),0)
  await page.mouse.wheel(0,-200)
  await page.waitForFunction(()=>document.querySelector('.campusVista').scrollLeft-2*innerWidth===0)
  for(const [width,height] of [[900,720],[1500,720],[1920,720],[1920,980],[1280,720]]) {
    await page.setViewportSize({width,height})
    await page.waitForFunction(()=>document.querySelector('.campusVista').scrollLeft===2*innerWidth)
    assert.ok(await page.evaluate(()=>{
      const sign=document.querySelector('#backSchool').getBoundingClientRect()
      const map=document.querySelector('.townStreet .villageMap')
      if(Math.abs(map.getBoundingClientRect().bottom-innerHeight)>1 || map.offsetWidth!==map.clientWidth) return false
      if(map.querySelectorAll('.townBlock:first-child .townPlot').length!==7) return false
      if(!map.querySelector('.townLandscape svg') || map.scrollWidth<=map.clientWidth || map.scrollHeight>map.clientHeight) return false
      const plot=document.querySelector('.townPlot').getBoundingClientRect()
      if(sign.right>plot.left || sign.bottom>innerHeight || plot.width>innerWidth/5) return false
      const school=document.querySelector('.campusMap').getBoundingClientRect()
      if(Math.abs(school.bottom-innerHeight)>1 || document.querySelector('.townStreet .streetBar')) return false
      const garden=document.querySelector('.gardenLawn').getBoundingClientRect()
      return Math.abs(document.querySelector('.districtLawn').getBoundingClientRect().left-school.right)<1 &&
        Math.abs(garden.right-school.left)<1 && Math.abs(garden.bottom-school.bottom)<1
    }))
    assert.ok(await page.locator('.townPlot').evaluateAll(plots=>plots.every(plot=>{
      const image=plot.querySelector('.houseSprite').getBoundingClientRect()
      const caption=plot.querySelector('span').getBoundingClientRect()
      const person=plot.querySelector('.figure')?.getBoundingClientRect()
      const surface=getComputedStyle(plot)
      const bounds=plot.getBoundingClientRect()
      return surface.backgroundImage==='none' && surface.borderTopWidth==='0px' &&
        image.width>=plot.clientWidth*.95 && caption.bottom>image.bottom &&
        caption.top>image.top+image.height*.7 && (!person || person.bottom<=caption.top) &&
        [...plot.parentElement.querySelectorAll('.townPlot')].every(other=>{
          const r=other.getBoundingClientRect()
          return other===plot || r.right<=bounds.left || r.left>=bounds.right || r.top>=bounds.bottom || r.bottom<=bounds.top
        })
    })),String(width))
  }
  assert.equal(await page.locator('#classCentre').count(),0)
  await page.dragAndDrop('[data-visit="1"]','[data-door="3"]')
  assert.deepEqual((await read()).life.streetOrder.slice(0,4),[3,0,1,2])
  async function build(selector) {
    await click(selector)
    await click('#startHouse')
    for(let i=0;i<22 && await page.isVisible('#correct');i++) {
      const word=(await page.locator('#visitKeys .syllable').allTextContents()).join('').replace(/[^a-z]/gi,'')
      await page.keyboard.type(word.toLowerCase())
    }
    await page.waitForSelector('#confirmHome')
  }
  await build('[data-locked="1"]')
  await click('.closeLetter')
  await page.reload()
  await enter()
  await click('[data-assign="1"]')
  await click('#confirmHome')
  await page.waitForSelector('.visitingHome')
  const after=await read()
  assert.equal(after.people[1].home.hearts,7)
  assert.equal(after.people[2].home.plot,1)
  assert.equal(after.life.coins,60)
  await click('#community')
  assert.equal(await page.locator('[data-visit="2"]').getAttribute('data-door'),'2')
  await click('#campusHome')
  await click('#returnDistrict')
  await settled(2)
  assert.equal(await page.locator('.streetBar #ownHome').count(),0)
  await click('#backSchool')
  await settled(1)
  assert.equal(await offset(),0)
  await click('#returnDistrict')
  await settled(2)
  await page.locator('.campusVista').evaluate(el=>el.scrollLeft+=60)
  await click('#districtHome')
  assert.equal(await page.textContent('#campusHome'),'‹ 回社区')
  await click('#campusHome')
  assert.equal(await streetLeft(),60)
  const house=await page.locator('.residentHouse').boundingBox()
  await page.mouse.click(house.x+house.width/2,house.y+house.height*.75)
  await page.waitForSelector('.living:not(.visitingHome)')
  assert.equal(await page.textContent('#campusHome'),'‹ 回社区')
  assert.equal(await page.locator('[data-scene]').count(),0)
  await click('#campusHome')
  await page.waitForFunction(()=>document.querySelector('.campusVista').scrollLeft===2*innerWidth+60)
  assert.equal(await streetLeft(),60)
  assert.equal(await page.locator('.residentHouse').getAttribute('data-door'),'1')
  await page.evaluate(()=>{
    const people=Array.from({length:8},(_,i)=>({
      name:'同学'+i,gender:'未设置',role:'同学',py:'tong xue',lit:false,resident:i===0,
      home:i>0 && i<7?{plan:Community.plans[i-1].id,plot:i}:undefined
    }))
    Profiles.store.setItem('petalType.classroom.v1',JSON.stringify({school:'小学',group:'一班',people,
      life:{streetOrder:people.map((_,i)=>i)}}))
  })
  await page.reload()
  await click('nav [data-page=classroom]')
  await click('#returnDistrict')
  await settled(2)
  await pan(1200,300,-1180,0)
  await settled(3)
  await page.mouse.wheel(0,100000)
  await page.waitForFunction(()=>document.querySelector('.streetPicker').selectedIndex===document.querySelector('.townBlock:last-child').parentElement.childElementCount-1)
  assert.ok(await page.locator('.townPlot').last().evaluate(el=>el.getBoundingClientRect().right<=innerWidth))
  await page.selectOption('.streetPicker','1')
  await settled(3)
  assert.match(await page.textContent('.streetPicker option:checked'),/8–14/)
  assert.ok(await page.locator('[data-door="7"]').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight))
  await build('[data-door="7"][data-locked]')
  await click('#confirmHome')
  await page.waitForSelector('.visitingHome')
  assert.equal((await read()).people[7].home.plot,7)
  await click('#campusHome')
  await settled(3)
  await page.waitForFunction(()=>document.querySelector('.streetPicker').selectedIndex===1)
  assert.equal(await page.getAttribute('[data-visit="7"]','data-door'),'7')
  assert.deepEqual(errors,[])
  console.log('Passed district panning, legacy street order, swaps, building, reload, visits and shortcuts.')
}
;(async()=>{
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH})
  try {await check(browser)} finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
