'use strict'
// The original garden owns the original keys, including the v2/v3 fallback.
// Bind storage once per document so late callbacks cannot write to another child.
window.Profiles = (() => {
  const directory = 'petalType.profiles.v1'
  const next = 'petalType.openOnce'
  const avatars = ['🐱','🐰','🐶','🐼','🦊','🐸','🐥','🐨']
  const original = {id:'original', name:'我的花园', avatar:avatars[0]}
  const guest = {id:'guest', name:'游客', avatar:'🎈'}
  const panel = document.querySelector('#profiles')
  const trigger = document.querySelector('#profileButton')
  const visible = list => list.filter(p => !p.archived)
  let list, snapshot, requested, blocked = false

  try {
    snapshot = localStorage.getItem(directory)
    list = snapshot === null ? [original] : JSON.parse(snapshot)
    if (!Array.isArray(list) || !visible(list).length ||
        !list.some(p => p.id === original.id) ||
        new Set(list.map(p => p.id)).size !== list.length ||
        list.some(p => !/^(original|[a-f0-9]{32})$/.test(p.id) ||
          typeof p.name !== 'string' || !avatars.includes(p.avatar))) throw Error()
    requested = sessionStorage.getItem(next)
    sessionStorage.removeItem(next)
  } catch {
    blocked = true
    list = [original]
  }

  const gardens = visible(list)
  const selected = requested === guest.id ? guest : gardens.find(p => p.id === requested)
  const current = selected || gardens[0]
  const choosing = !selected && gardens.length > 1
  const prefix = current.id === original.id ? '' : 'garden.' + current.id + '.'
  const memory = new Map()
  const store = {
    getItem(key) {
      if (blocked || choosing) return null
      return current === guest ? memory.get(key) ?? null : localStorage.getItem(prefix + key)
    },
    setItem(key,value) {
      if (blocked || choosing) throw Error()
      if (current === guest) memory.set(key,value)
      else localStorage.setItem(prefix + key,value)
    },
    removeItem(key) {
      if (blocked || choosing) throw Error()
      if (current === guest) memory.delete(key)
      else localStorage.removeItem(prefix + key)
    }
  }

  function commit(updated) {
    if (blocked || localStorage.getItem(directory) !== snapshot) throw Error()
    const raw = JSON.stringify(updated)
    localStorage.setItem(directory,raw)
    snapshot = raw
    list = updated
  }
  function enter(id) {
    if (!choosing && current.id === id) return panel.close()
    sessionStorage.setItem(next,id)
    location.reload()
  }
  function screen(title) {
    panel.replaceChildren()
    const heading = document.createElement('h2')
    heading.textContent = title
    panel.append(heading)
    if (!panel.open) panel.showModal()
    panel.scrollTop = 0
  }
  function note(message) {
    const text = document.createElement('p')
    text.textContent = message
    panel.append(text)
    return text
  }
  function button(label,action,style='',parent=panel) {
    const el = document.createElement('button')
    el.type = 'button'
    el.className = style
    el.textContent = label
    el.onclick = () => {
      try { action() }
      catch {
        const warning = note('操作未完成，请重新打开应用并检查本机存储空间。')
        warning.role = 'alert'
        warning.scrollIntoView()
      }
    }
    parent.append(el)
    return el
  }
  function grid() {
    const box = document.createElement('div')
    box.className = 'profileGrid'
    panel.append(box)
    return box
  }
  function badge() {
    trigger.textContent = current.avatar
    trigger.title = current.name + ' · 切换档案'
    trigger.setAttribute('aria-label',trigger.title)
  }
  function picker(manage=false) {
    if (blocked) {
      screen('暂时无法读取档案')
      note('为保护已有数据，已暂停写入。请检查本机存储后重试。')
      button('重试',()=>location.reload())
      return
    }
    screen(manage ? '管理本地档案' : '今天是谁来练习呀？')
    if (!choosing && current === guest) note('切换档案或关闭应用后，游客进度会清空。')
    const box = grid()
    for (const p of visible(list)) {
      const active = !choosing && p.id === current.id
      const card = button(p.name,()=>manage ? edit(p) : enter(p.id),'profileCard',box)
      const icon = document.createElement('span')
      icon.textContent = p.avatar
      card.prepend(icon)
      if (active) card.setAttribute('aria-current','true')
    }
    button('＋ 新朋友',()=>edit(),'profileCard',box)
    if (manage) {
      for (const p of list.filter(p=>p.archived)) {
        button('恢复 ' + p.avatar + ' ' + p.name,()=>{
          commit(list.map(item=>item===p ? {...p,archived:false} : item))
          picker(true)
        })
      }
      button('返回选择',()=>picker())
    } else {
      button('🎈 游客体验',()=>enter(guest.id)).title = '本次练习不保存'
      button('管理档案',()=>picker(true))
      if (!choosing) button('返回练习',()=>panel.close())
    }
  }
  function edit(p) {
    screen(p ? '编辑档案' : '欢迎新朋友')
    const input = document.createElement('input')
    const label=document.createElement('label')
    label.textContent='昵称'
    input.type='text'
    input.placeholder = '请输入昵称（最多 12 个字符）'
    input.setAttribute('aria-label','昵称')
    input.maxLength = 12
    input.value = p?.name || ''
    label.append(input)
    panel.append(label)
    const box = grid()
    let avatar = p?.avatar || avatars[list.length % avatars.length]
    function select(value) {
      avatar = value
      for (const el of box.children) el.setAttribute('aria-pressed',String(el.textContent === avatar))
    }
    avatars.forEach(value=>button(value,()=>select(value),'profileAvatar',box))
    select(avatar)
    const message = note('')
    message.role='alert'
    input.oninput=()=>{message.textContent=''}
    const submit = button(p ? '保存' : '创建并进入',()=>{
      const name = input.value.trim()
      if (!name) {
        message.textContent='请填写昵称。'
        input.focus()
        return
      }
      if (list.some(item=>item!==p && item.name===name)) return message.textContent = '这个昵称已有档案，请换一个或恢复原档案。'
      if (p) {
        commit(list.map(item=>item===p ? {...p,name,avatar} : item))
        if (p.id===current.id) {
          Object.assign(current,{name,avatar})
          badge()
        }
        picker()
      } else {
        const id = Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
        commit([...list,{id,name,avatar}])
        enter(id)
      }
    },'primary')
    input.onkeydown = e => { if (e.key==='Enter' && !e.isComposing) submit.click() }
    button('取消',()=>picker(!!p))
    if (p && visible(list).length>1) button('归档',()=>{
      screen('归档「' + p.name + '」？')
      note('归档后会从选择页隐藏。学习进度、游戏纪录和校园数据都会保留，可在管理档案中恢复。')
      button('取消',()=>edit(p))
      button('确认归档',()=>{
        commit(list.map(item=>item===p ? {...p,archived:true} : item))
        if (!choosing && current.id===p.id) location.reload()
        else picker(true)
      })
    })
    input.focus()
  }
  if (choosing || blocked) panel.setAttribute('closedby','none')
  panel.addEventListener('cancel',e=>{ if (choosing || blocked) e.preventDefault() })
  panel.addEventListener('keydown',e=>{
    if (e.key==='Escape' && (choosing || blocked)) e.preventDefault()
    e.stopPropagation()
  })
  if (!choosing && !blocked) badge()
  return {store, name:()=>current.name, open:()=>picker(), start(run) {
    if (choosing || blocked) picker()
    else run()
  }}
})()
