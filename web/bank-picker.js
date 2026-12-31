'use strict'
// Draft choices are private to this dialog until the player starts a game.
const BankPicker = (() => {
  function open(start,game,draft=GameBank.choice(),level=state.difficulty) {
    const games=ArcadeCatalog.list().filter(g=>g.bank)
    let art=game?.art || games.find(g=>g.art===draft.art)?.art || games[0].art
    popup(`<section id="bankPicker">
      <h2>游戏练习内容</h2>
      <div class="bankGames" role="group" aria-label="选择游戏"></div>
      <div class="bankTypes" role="group" aria-label="选择题库"></div>
      <div class="bankFilters"></div>
      <div class="bankSample" role="status"></div>
      <div class="bankActions"><div class="switch" role="group" aria-label="练习难度"></div>
      <label class="paceSwitch" title="根据正确率和反应速度调整后续题目、提示和等待时间">
        <input type="checkbox" id="bankAdaptive">自动调节</label>
      <button id="bankStart" class="primary">开始游戏 ›</button></div>
    </section>`)
    const root=$('#bankPicker')
    const find=s=>root.querySelector(s)
    const adaptive=find('#bankAdaptive')
    adaptive.checked=draft.adaptive
    adaptive.onchange=()=>{draft.adaptive=adaptive.checked}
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
      option('.bankTypes','source',source,label,()=>{
        if(draft.source!==source) draft.unit=''
        draft.source=source
        filters()
      })
    }
    ArcadeCatalog.levels.forEach((name,i)=>option('.switch','bankLevel',i,name,()=>level=i))
    function filters() {
      const box=find('.bankFilters')
      box.replaceChildren()
      function select(key,title,options) {
        const field=document.createElement('select')
        field.dataset.filter=key
        field.setAttribute('aria-label',title)
        for(const [id,label] of options) field.add(new Option(label,id))
        field.value=draft[key]
        field.onchange=()=>{
          draft[key]=field.value
          if(key==='book') {draft.unit='';filters()}
          update()
        }
        box.append(field)
      }
      const {source,book,list}=draft
      if(source==='zh' || source==='en') {
        select('book','册次',GameBank.books(source).map(b=>[b,b[0]+'年级'+b[1]+'册']))
        select('unit','分组',[['','整册练习'],...GameBank.units(source,book).map(u=>[u,u])])
      } else if(source==='review') {
        select('lang','错词语种',[['en','英语'],['zh','中文拼音']])
      } else if(source==='sounds') {
        select('pair','易混韵母',Object.entries(GameBank.contrasts))
      } else if(source==='custom') {
        const lists=Materials.lists()
        const item=lists.find(l=>l.id===list)
        const options=lists.map(l=>[l.id,(l.subject==='zh'?'拼音 · ':'英语 · ')+l.name])
        if(!item) {draft.list='';options.unshift(['','请选择词库'])}
        select('list','我的词库',options)
        const edit=document.createElement('button')
        edit.id='bankEdit'
        edit.textContent=item?'管理 / 导入':'新建 / 导入'
        edit.onclick=()=>Materials.edit(item,id=>open(start,ArcadeCatalog.get(art),{...draft,list:id},level))
        box.append(edit)
      }
    }
    function update() {
      for(const [key,value] of Object.entries({bankGame:art,source:draft.source,bankLevel:level})) {
        for(const button of root.querySelectorAll('button')) if(key in button.dataset)
          button.setAttribute('aria-pressed',button.dataset[key]===String(value))
      }
      const bank=GameBank.resolve(draft,level)
      const game=ArcadeCatalog.get(art)
      find('.paceSwitch').hidden=!bank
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
