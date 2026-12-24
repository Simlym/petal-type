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
  const prefixFor = id => id === original.id ? '' : 'garden.' + id + '.'
  const prefix = prefixFor(current.id)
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

  const newId = ()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
  const keys = ['petalType.v4','petalType.v3','petalType.v2','petalType.learning.v1','petalType.classroom.v1']
  function pack(p) {
    const data = {}
    for (const key of keys) {
      const raw = localStorage.getItem(prefixFor(p.id)+key)
      if (raw !== null) data[key] = JSON.parse(raw)
    }
    return {name:p.name,avatar:p.avatar,archived:!!p.archived,data}
  }
  function download(items) {
    const file = {format:'petal-type',version:1,created:new Date().toISOString(),profiles:items.map(pack)}
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(file)],{type:'application/json'}))
    a.download = '花瓣打字-'+file.created.slice(0,10)+'-'+items.length+'份.json'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),30000)
  }
  function validate(p) {
    if (typeof p.name!=='string' || !p.name.trim() || p.name.length>12 || !avatars.includes(p.avatar) ||
        typeof p.archived!=='boolean' || !p.data || typeof p.data!=='object' || Array.isArray(p.data) ||
        Object.keys(p.data).some(k=>!keys.includes(k))) throw Error()
    const key = keys.slice(0,3).find(k=>Object.hasOwn(p.data,k))
    if (key) {
      const s = p.data[key]
      if (!validState(s) || (s.customLists && !Materials.validLists(s.customLists))) throw Error()
    }
    if (keys[3] in p.data && !Learning.valid(p.data[keys[3]])) throw Error()
    if (keys[4] in p.data) Classroom.playerRoster(JSON.stringify(p.data[keys[4]]))
  }
  function restore(items,replace) {
    const updated = list.map(p=>replace && p===current ? {...p,archived:true} : p)
    const written = []
    let first
    try {
      for (const item of items) {
        const id = newId()
        let name = item.name
        for (let n=2;updated.some(p=>p.name===name);n++) name=item.name.slice(0,12-String(n).length-1)+' '+n
        const archived = items.length>1 && item.archived
        if (!archived) first ??= id
        updated.push({id,name,avatar:item.avatar,archived})
        for (const [k,value] of Object.entries(item.data)) {
          const key = prefixFor(id)+k
          localStorage.setItem(key,JSON.stringify(value))
          written.push(key)
        }
      }
      if (!first) throw Error()
      commit(updated)
    } catch (error) {
      for (const k of written) localStorage.removeItem(k)
      throw error
    }
    enter(first)
  }
  function preview(file) {
    if (file.format!=='petal-type' || file.version!==1 || !Array.isArray(file.profiles) ||
        !visible(file.profiles).length || !Number.isFinite(Date.parse(file.created))) throw Error()
    file.profiles.forEach(validate)
    screen('恢复预览 · '+new Date(file.created).toLocaleDateString())
    note('同名档案会自动加编号。批量导入会保留归档状态。')
    const select = document.createElement('select')
    select.setAttribute('aria-label','选择恢复档案')
    file.profiles.forEach(({name,avatar,archived,data},i)=>{
      const s = data[keys[0]] || data[keys[1]] || data[keys[2]]
      select.add(new Option(avatar+name+(archived?'（已归档）':'')+' · '+Object.keys(s?.awards||{}).length+' 项通关 · '+(data[keys[4]]?.people.length||0)+' 人',i))
    })
    panel.append(select)
    const chosen = ()=>[file.profiles[select.selectedIndex]]
    button('导入为新档案',()=>restore(chosen(),false),'primary')
    if (file.profiles.length>1) button('导入全部 '+file.profiles.length+' 份',()=>restore(file.profiles,false))
    button('替换当前档案',()=>{
      const items=chosen()
      screen('改用「'+items[0].name+'」？')
      note('当前档案「'+current.name+'」将自动归档，可在管理档案中恢复。')
      button('取消',()=>preview(file))
      button('归档并替换',()=>restore(items,true),'primary')
    })
    button('返回',backup)
  }
  function backup() {
    screen('备份与恢复')
    if (current===guest) note('请切换到正式档案后再备份或恢复。')
    else {
      note('含学习、音乐、游戏、校园和设置。备份可能包含真实姓名，请妥善保管，只恢复可信文件。')
      button('导出当前档案',()=>download([current]))
      button('导出全部（含归档）',()=>download(list))
      const input=document.createElement('input')
      input.type='file'
      input.accept='.json'
      input.hidden=true
      panel.append(input)
      button('选择备份文件',()=>input.click(),'primary')
      input.onchange=async()=>{
        const file=input.files[0]
        if (!file) return
        input.value=''
        try {
          if (file.size>32*1024*1024) throw Error()
          const data=JSON.parse(await file.text(),(k,v)=>{
            if (['__proto__','constructor','prototype'].includes(k) || /[<"]/.test(k) ||
                (typeof v==='string' && /<[/!a-z]/i.test(v))) throw Error()
            return v
          })
          if (panel.open && input.isConnected) preview(data)
        } catch { if (input.isConnected) note('备份无效、版本不兼容或超过 32 MB。原档案未变动。') }
      }
    }
    button('关闭',()=>panel.close())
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
      if (!choosing && current!==guest) button('设置主角',()=>edit(list.find(p=>p.id===current.id),true))
      button('🎈 游客体验',()=>enter(guest.id)).title = '本次练习不保存'
      button('管理档案',()=>picker(true))
      if (!choosing) button('返回练习',()=>panel.close())
    }
  }
  function edit(p,focusPlayer=false) {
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
    const rosterKey='petalType.classroom.v1'
    const player=document.createElement('select')
    player.id='profilePlayer'
    let raw,roster
    try {
      raw=p?localStorage.getItem(prefixFor(p.id)+rosterKey):null
      roster=Classroom.playerRoster(raw)
      const field=document.createElement('label')
      field.textContent='校园主角'
      const selected=Math.max(0,roster.students.findIndex(q=>q.resident===true))
      roster.students.forEach((q,i)=>player.add(new Option((i+1)+' · '+q.name,i,false,i===selected)))
      if(!roster.students.length) {
        player.add(new Option('请先在快乐校园添加同学'))
        player.disabled=true
      }
      field.append(player)
      panel.append(field)
      if(roster.archive.demo) note('当前使用示例名单，添加自己的班级后可重新选择主角。')
    } catch {
      note('班级名单无法读取，请在快乐校园恢复备份后再设置主角。')
    }
    const initialPlayer=player.value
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
      const id=p?.id ?? newId()
      const changed=roster && player.value!==initialPlayer
      const key=prefixFor(id)+rosterKey
      if(changed) {
        if(localStorage.getItem(key)!==raw) return message.textContent='班级已更新，请重新打开档案选择主角。'
        for(const person of roster.archive.people) delete person.resident
        roster.students[+player.value].resident=true
        localStorage.setItem(key,JSON.stringify(roster.archive))
      }
      try {
        commit(p?list.map(item=>item===p ? {...p,name,avatar} : item):[...list,{id,name,avatar}])
      } catch(error) {
        if(changed) {
          if(raw===null) localStorage.removeItem(key)
          else localStorage.setItem(key,raw)
        }
        throw error
      }
      if (p) {
        if (p.id===current.id) {
          Object.assign(current,{name,avatar})
          badge()
          if(changed && !choosing && document.body.dataset.page==='classroom') Classroom.refreshPlayer()
        }
        picker()
      } else {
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
    if(focusPlayer && player.isConnected && !player.disabled) player.focus()
    else input.focus()
  }
  if (choosing || blocked) panel.setAttribute('closedby','none')
  panel.addEventListener('cancel',e=>{ if (choosing || blocked) e.preventDefault() })
  panel.addEventListener('keydown',e=>{
    if (e.key==='Escape' && (choosing || blocked)) e.preventDefault()
    e.stopPropagation()
  })
  if (!choosing && !blocked) badge()
  return {backup,store, name:()=>current.name, open:()=>picker(), start(run) {
    if (choosing || blocked) picker()
    else run()
  }}
})()
