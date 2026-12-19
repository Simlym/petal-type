// One book and group shared by study, racing, and defence. Letter mode is
// an independent choice so a visit to study does not change a race setup.
window.School = (() => {
  const grades = ['一','二','三','四','五']
  const all = () => subject() === 'en' ? window.SchoolEnglish : window.SchoolChinese
  const subject = () => state.subject === 'zh' ? 'zh' : 'en'
  const mode = () => state.useWords ? subject() : 'letters'
  const grade = () => grades.includes(state.grade) ? state.grade : '三'
  const term = () => state.term === '下' ? '下' : '上'
  const book = () => grade()+term()
  const identity = () => [subject(),book(),state.group||''].join('/')
  const pool = () => all().filter(w => w.book === book() && (!state.group || w.unit === state.group))
  function controls(box, letters, changed) {
    const language = letters ? mode() : subject()
    const list = (all() || []).filter(w => w.book === book())
    const groups = [...new Set(list.map(w=>w.unit))]
    if (!groups.includes(state.group)) state.group = ''
    const options = (items,value) => items.map(([id,name]) =>
      `<option value="${id}" ${id===value?'selected':''}>${name}</option>`).join('')
    const subjects = [['en','英语单词'],['zh','中文拼音']]
    if (letters) subjects.unshift(['letters','字母'])
    box.innerHTML = `<div class="school-controls">
      <div class="switch">${subjects.map(([id,name])=>`<button data-subject="${id}" aria-pressed="${language===id}">${name}</button>`).join('')}</div>
      ${language==='letters' ? '<span>也可以选单词或拼音来挑战</span>' : `
        <select aria-label="年级" name="grade">${options(grades.map(g=>[g,g+'年级']),grade())}</select>
        <select aria-label="学期" name="term">${options([['上','上册'],['下','下册']],term())}</select>
        <select aria-label="词汇分组" name="group">${options([['','全部 · '+list.length+' 词'],...groups.map(g=>[g,g])],state.group)}</select>`}
    </div>`
    function update() {
      save()
      controls(box,letters,changed)
      changed()
    }
    box.querySelectorAll('[data-subject]').forEach(button => {
      button.onclick = () => {
        const lang = button.dataset.subject
        if (lang === language) return
        if (letters) state.useWords = lang !== 'letters'
        if (lang !== 'letters' && subject() !== lang) {
          state.subject = lang
          state.group = ''
        }
        update()
      }
    })
    box.querySelectorAll('select').forEach(el => {
      el.onchange = () => {
        if (el.name !== 'group') state.group = ''
        state[el.name] = el.value
        update()
      }
    })
  }
  return { controls, subject, mode, pool, book, identity }
})()
