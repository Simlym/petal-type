'use strict'
// Read only workbook metadata, string cells and the selected worksheet.
// No external links, formulas, styles or macros are evaluated.
window.Workbook=(()=>{
  const limit=4*1024*1024
  const decoder=new TextDecoder('utf-8',{fatal:true})
  function check(ok) {
    if (!ok) throw Error('无法读取工作簿，请另存为未加密的 .xlsx 文件。')
  }
  function archive(bytes) {
    const view=new DataView(bytes)
    const u16=p=>view.getUint16(p,true)
    const u32=p=>view.getUint32(p,true)
    let end=bytes.byteLength-22
    while (end>=0 && end>=bytes.byteLength-65557 && u32(end)!==0x06054b50) end--
    check(end>=0 && u32(end)===0x06054b50 && u16(end+10)<=1000)
    const entries=new Map()
    let pos=u32(end+16)
    for (let i=0;i<u16(end+10);i++) {
      check(u32(pos)===0x02014b50)
      const len=u16(pos+28)
      const name=decoder.decode(new Uint8Array(bytes,pos+46,len))
      entries.set(name,pos)
      pos+=46+len+u16(pos+30)+u16(pos+32)
    }
    return async name=>{
      const p=entries.get(name)
      check(p!==undefined && !(u16(p+8)&1))
      const start=u32(p+42),method=u16(p+10),size=u32(p+24)
      check(u32(start)===0x04034b50 && [0,8].includes(method))
      if (size>limit) throw Error('工作表过大，请单独保存需要的两列。')
      const data=new Uint8Array(bytes,start+30+u16(start+26)+u16(start+28),u32(p+20))
      const output=new Uint8Array(size)
      if (method===0) {
        check(data.length===size)
        output.set(data)
      } else {
        const stream=new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
        let n=0
        for await (const chunk of stream) {
          check(n+chunk.length<=size)
          output.set(chunk,n)
          n+=chunk.length
        }
        check(n===size)
      }
      const xml=decoder.decode(output)
      check(!/<!DOCTYPE/i.test(xml))
      const doc=new DOMParser().parseFromString(xml,'application/xml')
      check(!doc.querySelector('parsererror'))
      return doc
    }
  }
  const tags=(el,name)=>Array.from(el.getElementsByTagNameNS('*',name))
  const text=el=>tags(el,'t').filter(t=>t.parentNode.localName!=='rPh').map(t=>t.textContent).join('')
  async function open(file) {
    if (file.size>limit) throw Error('Excel 文件请控制在 4 MB 以内。')
    const read=archive(await file.arrayBuffer())
    const book=await read('xl/workbook.xml')
    const rels=tags(await read('xl/_rels/workbook.xml.rels'),'Relationship')
    const sheets=[]
    for (const sheet of tags(book,'sheet')) {
      const id=Array.from(sheet.attributes).find(a=>a.localName==='id')?.value
      const rel=rels.find(r=>r.getAttribute('Id')===id)
      if (!rel?.getAttribute('Type')?.endsWith('/worksheet') || rel.getAttribute('TargetMode')==='External') continue
      const path=rel.getAttribute('Target').replace(/^\/xl\//,'')
      sheets.push({name:sheet.getAttribute('name'),path:'xl/'+path})
    }
    check(sheets.length)
    let strings
    async function rows(index) {
      const doc=await read(sheets[index].path)
      const result=[]
      for (const row of tags(doc,'row')) {
        const pair=['','']
        for (const cell of tags(row,'c')) {
          const col=cell.getAttribute('r')?.match(/^([AB])\d+$/)?.[1]
          if (!col) continue
          if (tags(cell,'f').length) throw Error('第 '+row.getAttribute('r')+' 行含公式，请先粘贴为值。')
          const type=cell.getAttribute('t')
          let value=tags(cell,'v')[0]?.textContent||''
          if (type==='s') {
            strings??=tags(await read('xl/sharedStrings.xml'),'si').map(text)
            check(/^\d+$/.test(value) && strings[+value]!==undefined)
            value=strings[+value]
          } else if (type==='inlineStr') value=text(cell)
          check(value.length<=200)
          pair[col==='A'?0:1]=value.trim().replace(/[\t\r\n]+/g,' ')
        }
        if (pair.some(Boolean)) result.push(pair)
        if (result.length>501) throw Error('每张表最多 500 项和一行表头。')
      }
      if (!result.length) throw Error('这张表的 A、B 列没有内容。')
      return result
    }
    return {sheets,rows}
  }
  return {open}
})()
