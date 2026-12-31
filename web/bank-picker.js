'use strict'
// Draft choices are private to this dialog until the player starts a game.
const BankPicker = (() => {
  function open(start,game) {
    const games=ArcadeCatalog.list().filter(g=>g.bank)
    const draft=GameBank.choice()
    let art=game?.art || games.find(g=>g.art===draft.art)?.art || games[0].art
    let level=state.difficulty
    popup(`<section id="bankPicker">
      <h2>游戏练习内容</h2>
      <div class="bankGames" role="group" aria-label="选择游戏"></div>
      <div class="bankTypes" role="group" aria-label="选择题库"></div>
      <div class="bankFilters"></div>
      <div class="bankSample" role="status"></div>
      <div class="bankActions"><div class="switch" role="group" aria-label="练习难度"></div>
      <button id="bankStart" class="primary">开始游戏 ›</button></div>
    </section>`)
    const root=$('#bankPicker')
    const find=s=>root.querySelector(s)
    function option(container,key,value,title,select,image) {
      const b=document.createElement('button')
      b.type='button'
      b.dataset[key]=value
      if(image) {
        const icon=document.createElement('img')
        icon.src=image
        icon.alt=''
        b.append(icon)
      }
      b.append(title)
      b.onclick=()=>{select();update()}
      find(container).append(b)
    }
    for(const g of games) option('.bankGames','bankGame',g.art,g.name,()=>art=g.art,g.cabinet)
    for(const [source,label] of Object.entries(GameBank.labels)) {
      option('.bankTypes','source',source,label,()=>{draft.source=source;filters()})
    }
    ArcadeCatalog.levels.forEach((name,i)=>option('.switch','bankLevel',i,name,()=>level=i))
    function filters() {
      find('.bankFilters').replaceChildren()
    }
    function update() {
      for(const [key,value] of Object.entries({bankGame:art,source:draft.source,bankLevel:level})) {
        for(const button of root.querySelectorAll('button')) if(key in button.dataset)
          button.setAttribute('aria-pressed',button.dataset[key]===String(value))
      }
      const bank=GameBank.resolve(draft,level)
      const game=ArcadeCatalog.get(art)
      find('.bankSample').textContent=bank ? GameBank.preview(bank) : game.modes[level]
      find('#bankStart').disabled=!!bank && !bank.items.length
    }
    find('#bankStart').onclick=()=>{
      state.arcadeBank={...draft,art}
      state.difficulty=level
      save()
      dialog.close()
      start(ArcadeCatalog.get(art))
    }
    filters()
    update()
    find('.bankGames [aria-pressed=true]').focus()
  }
  return {open}
})()
