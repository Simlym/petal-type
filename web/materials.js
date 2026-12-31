'use strict'
// Custom units stay inside the current profile. Never render pasted text as markup.
window.Materials=(()=>{
  const plain=py=>py.toLowerCase().normalize('NFD').replaceAll('u\u0308','v')
    .replace(/[\u0300-\u036f ']/g,'').toUpperCase()
  const safe=s=>typeof s==='string' && /^[^<>&"\r\n\t,]{1,24}$/.test(s)
  function validLists(lists) {
    return Array.isArray(lists) && new Set(lists.map(l=>l.id)).size===lists.length &&
      lists.every(l=>/^custom-\d+$/.test(l.id) && safe(l.name) && ['zh','en'].includes(l.subject) &&
        typeof l.ordered==='boolean' && Array.isArray(l.words) && l.words.length>0 && l.words.length<=500 &&
        l.words.every(w=>safe(w.text) && typeof w.keys==='string' && /^[A-Z]{1,32}$/.test(w.keys) &&
          (l.subject==='en'?typeof w.word==='string' && /^[a-zA-Z]+$/.test(w.word) && w.keys===w.word.toUpperCase() && !w.pinyin
            : /^[\u3400-\u9fff]+$/.test(w.text) && safeReading(w.pinyin) && plain(w.pinyin)===w.keys)))
  }
  const safeReading=s=>typeof s==='string' && /^[a-züāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜńňǹḿ ']{1,60}$/i.test(s)
  const lists=()=>state.customLists||[]
  const active=()=>lists().find(l=>l.id===state.group && l.subject===School.subject())
  const words=l=>l.words.map(w=>({...w,book:l.id,unit:l.id}))
  function parse(source,zh,article) {
    const lines=article ? (source.match(zh?/[\u3400-\u9fff]+/g:/[a-zA-Z]+/g)||[]) : source.trim().split(/\r?\n/)
    const items=[]
    for (const line of lines) {
      if (!line.trim()) continue
      const [a,b,extra]=line.split(/[\t,]/).map(s=>s.trim())
      if (!a || extra!==undefined) throw Error('每行最多两列，请检查「'+line.slice(0,15)+'」。')
      if (zh) {
        if (!/^[\u3400-\u9fff]+$/.test(a)) throw Error('首列请填写汉字，或选择短文模式。')
        const py=(b||pinyinPro.pinyin(a)).trim().replace(/ +/g,' ')
        const keys=plain(py)
        if (!safeReading(py) || !/^[A-Z]+$/.test(keys)) throw Error('请检查「'+a+'」的拼音。')
        if (keys.length>32 && !b) {
          const mid=Math.floor(a.length/2)
          items.push(...parse(a.slice(0,mid)+'\n'+a.slice(mid),true,false))
        } else items.push({text:a,pinyin:py,keys})
      } else {
        if (!/^[a-z]+$/i.test(a)) throw Error('首列请填英文单词，或选择短文模式。')
        items.push({text:b||a,word:a,keys:a.toUpperCase()})
      }
      if (items.length>500) throw Error('每组最多 500 项，请分组导入。')
    }
    if (!items.length) throw Error('请先输入练习内容，并确认语种。')
    return items
  }
  function edit(item,onDone) {
    popup(`<div id="materials"><h2>我的词库</h2>
      <select id="myLists" aria-label="已有词库"><option value="">新建词库</option></select>
      <input id="unitName" maxlength="24" placeholder="词库名称" aria-label="词库名称">
      <p><select id="unitLang"><option value="en">英语</option><option value="zh">中文拼音</option></select>
      <select id="unitMode"><option value="table">词表</option><option value="article">短文 / 古诗</option></select>
      <label><input type="checkbox" id="ordered"> 按原顺序练习</label></p>
      <p id="unitHelp"></p><input id="unitFile" type="file" accept=".xlsx,.csv,.tsv,.txt">
      <p id="sheetTools" hidden><select id="unitSheet" aria-label="工作表"></select>
      <label><input type="checkbox" id="unitSkip"> 跳过表头</label></p>
      <textarea id="unitText" rows="7" aria-label="词表内容" spellcheck="false"></textarea>
      <p role="status" id="unitStatus"></p>
      <div class="choices"><button id="unitRemove">删除</button><button id="unitPreview">整理并校对</button>
      <button class="primary" id="unitSave">保存并练习</button></div></div>`)
    const select=$('#myLists'),lang=$('#unitLang'),mode=$('#unitMode'),order=$('#ordered')
    const input=$('#unitText'),status=$('#unitStatus'),name=$('#unitName')
    for (const l of lists()) select.add(new Option(l.name,l.id))
    if(onDone) $('#unitSave').textContent='保存并返回游戏选题'
    select.value=item?.id||''
    select.onchange=()=>edit(lists().find(l=>l.id===select.value),onDone)
    name.value=item?.name||''
    lang.value=item?.subject||School.subject()
    order.checked=!!item?.ordered
    const print=words=>words.map(w=>w.pinyin?w.text+'\t'+w.pinyin:w.word+'\t'+w.text).join('\n')
    input.value=item?print(item.words):''
    function help() {
      $('#unitHelp').textContent=mode.value==='article'?'粘贴原文，中文按标点分句，英文按单词拆分。':
        '可导入 .xlsx 的 A、B 列，粘贴两列或导入无表头文本，每行一项，制表符或逗号分隔。'+
        (lang.value==='zh'?'汉字和拼音，留空自动注音。':'英文单词和中文释义，释义可省略。')
    }
    lang.onchange=help
    mode.onchange=()=>{order.checked=mode.value==='article';help()}
    help()
    const sheet=$('#unitSheet'),skip=$('#unitSkip'),tools=$('#sheetTools')
    let request=0
    function failure(error) {
      status.textContent=error.name==='Error'?error.message:'读取失败，请检查文件格式或复制两列粘贴。'
    }
    $('#unitFile').onchange=async e=>{
      const f=e.target.files[0]
      if (!f) return
      e.target.value=''
      const token=++request
      tools.hidden=true
      status.textContent='正在读取文件…'
      const title=f.name.replace(/\.[^.]+$/,'').slice(0,24)
      try {
        if (!/\.xlsx$/i.test(f.name)) {
          if (f.size>256*1024) throw Error('请使用 256 KB 以内的 UTF-8 文本。')
          const source=await f.text()
          if (request!==token) return
          input.value=source
          if (!name.value) name.value=title
          status.textContent='文本已读取，请校对后保存。'
          return
        }
        const book=await Workbook.open(f)
        if (request!==token) return
        sheet.replaceChildren()
        book.sheets.forEach((s,i)=>sheet.add(new Option(s.name,i)))
        tools.hidden=false
        sheet.onchange=async()=>{
          const id=++request
          skip.disabled=true
          try {
            const rows=await book.rows(sheet.selectedIndex)
            if (id!==request) return
            skip.disabled=false
            skip.checked=/^(单词|英文|英语|英文单词|汉字|词语|中文|word|english|chinese)$/i.test(rows[0][0])
            skip.onchange=()=>{
              const lines=rows.slice(+skip.checked)
              input.value=lines.map(pair=>pair.join('\t').trimEnd()).join('\n')
              lang.value=/[\u3400-\u9fff]/.test(lines[0]?.[0])?'zh':'en'
              mode.value='table'
              help()
              if (!name.value) name.value=title
              status.textContent='已读取 A、B 列共 '+lines.length+' 项，请核对语种和表头。'
            }
            skip.onchange()
          } catch (error) {if (id===request) failure(error)}
        }
        await sheet.onchange()
      } catch (error) {if (token===request) failure(error)}
    }
    function apply(next,group,subject) {
      try {
        const updated={...state,customLists:next,group,subject}
        if(onDone) {
          const changed=item && state.group===item.id && (!group || subject!==item.subject)
          updated.group=changed?'':state.group
          updated.subject=state.subject
        }
        if (item && !group) {
          updated.passages={...state.passages}
          delete updated.passages[item.id]
          updated.wordRounds=Object.fromEntries(Object.entries(state.wordRounds||{}).filter(([id])=>!id.endsWith('/'+item.id)))
        }
        if (unreadable) throw Error()
        Profiles.store.setItem(storageKey,JSON.stringify(updated))
        Object.assign(state,updated)
      } catch {return status.textContent='未能保存，请检查本机存储空间。'}
      dialog.close()
      if(onDone) return onDone(group)
      Vocab.mount()
    }
    $('#unitRemove').hidden=!item
    $('#unitRemove').onclick=e=>{
      e.target.textContent='确认删除此词库'
      e.target.onclick=()=>apply(lists().filter(l=>l!==item),'',School.subject())
    }
    function submit(preview) {
      try {
        if (input.value.length>100000) throw Error('请分组导入，每次不超过十万字符。')
        const words=parse(input.value,lang.value==='zh',mode.value==='article')
        const l={id:item?.id||'custom-'+Date.now(),name:name.value.trim()||'我的练习',subject:lang.value,ordered:order.checked,words}
        if (!validLists([l])) throw Error('请检查名称或释义（最多 24 字）和拼写（最多 32 键），避免使用特殊符号。')
        if (preview) {
          input.value=print(words)
          mode.value='table'
          help()
          status.textContent='共 '+words.length+' 项，可直接修改第二列后保存。'
        } else apply([...lists().filter(v=>v!==item),l],l.id,l.subject)
      } catch (e) {status.textContent=e.message}
    }
    $('#unitPreview').onclick=()=>submit(true)
    $('#unitSave').onclick=()=>submit(false)
  }
  return {lists,active,words,validLists,edit}
})()
