'use strict'
// Each document is bound to one profile. Keep the two reset scopes separate,
// but resolve priorities across both when choosing practice material.
window.Learning = (() => {
  const storage = 'petalType.learning.v1'
  const empty = () => ({items:{}, recent:[]})
  const fresh = () => ({version:1, general:empty(), campus:empty()})
  let data = fresh(), locked = false, since = null
  const warn = () => {
    const warning=document.querySelector('#saveError')
    if (locked) warning.textContent='学习档案无法读取，原记录已保留。本次练习不会更新学习档案。'
    warning.hidden=false
  }
  const normalize = s => s.toLowerCase().normalize('NFD').replaceAll('u\u0308','v')
    .replace(/[\u0300-\u036f\s']/g,'').toUpperCase()
  const wordId = item => item.pinyin ? 'zh/'+item.text+'/'+item.keys : 'en/'+item.keys
  const questionId = (course,id) => 'question/'+course+'/'+id
  const keyId = key => 'key/'+key
  const soundId = sound => 'sound/'+normalize(sound)
  const blank = () => ({weight:0,independent:0,streak:0,last:0,due:0})
  function flush() {
    if (locked) return
    try { Profiles.store.setItem(storage,JSON.stringify(data)) }
    catch { warn() }
  }
  function seed(bucket,id,weight) {
    if (!Number.isInteger(weight) || weight<=0 || bucket.items[id]?.weight>=weight) return
    bucket.items[id]={...blank(),weight:Math.min(weight,6)}
  }
  function fingerprint(pool) {
    let hash=0
    for (const item of pool) for (const c of item.keys+':'+item.text+'|')
      hash=Math.imul(hash ^ c.charCodeAt(0),16777619)
    return hash
  }
  function migrate(state) {
    for (const [k,w] of Object.entries(state.weak)) seed(data.general,keyId(k),w)
    for (const [course,run] of Object.entries(state.wordRounds || {})) {
      if (!Array.isArray(run?.tricky) || !course.startsWith('course-')) continue
      const [subject,book,...group]=course.slice(7).split('/')
      const pool=(subject==='zh'?SchoolChinese:SchoolEnglish).filter(w=>
        w.book===book && (!group.join('/') || w.unit===group.join('/')))
      if (fingerprint(pool)!==run.fingerprint) continue
      for (const i of run.tricky) if (Number.isInteger(i) && pool[i]) seed(data.general,wordId(pool[i]),2)
    }
    // Never invent historical timings, attempts or independent successes.
    const raw=Profiles.store.getItem('petalType.classroom.v1')
    if (!raw) return
    let school
    try { school=JSON.parse(raw) } catch { return }
    function importSound(r) {
      if (typeof r?.sound==='string') seed(data.campus,soundId(r.sound),r.weight)
    }
    for (const p of Array.isArray(school?.people)?school.people:[]) importSound(p?.practice)
    for (const r of Object.values(school?.life?.practice || {})) importSound(r)
    for (const [course,h] of Object.entries(school?.life?.homework || {}))
      for (const pair of Array.isArray(h?.weak)?h.weak:[])
        if (typeof pair?.[0]==='string') seed(data.campus,questionId(course,pair[0]),pair[1])
  }
  function valid(saved) {
    return !(saved?.version!==1 || ![saved.general,saved.campus].every(b=>
        Array.isArray(b?.recent) && PracticeStats.valid(b.stats) && b.items && !Array.isArray(b.items) &&
        typeof b.items==='object' && Object.values(b.items).every(r=>
          Object.keys(blank()).every(k=>Number.isSafeInteger(r?.[k]) && r[k]>=0))))
  }
  function open(state) {
    try {
      const raw=Profiles.store.getItem(storage)
      if (raw===null) {
        migrate(state)
        if (Object.keys(data.general.items).length || Object.keys(data.campus.items).length) flush()
        return
      }
      const saved=JSON.parse(raw)
      if (!valid(saved)) throw Error()
      PracticeStats.prepare(saved.general)
      PracticeStats.prepare(saved.campus)
      data=saved
    } catch { locked=true; warn() }
  }
  function reset(all,resetClass) {
    if (locked) throw Error('Unreadable learning profile')
    const raw=Profiles.store.getItem(storage)
    const next=all?fresh():{...data,campus:empty()}
    if (!all && next.daily) next.daily=Daily.clearCampus(next.daily)
    Profiles.store.setItem(storage,JSON.stringify(next))
    try { resetClass() }
    catch (error) {
      if (raw===null) Profiles.store.removeItem(storage)
      else Profiles.store.setItem(storage,raw)
      throw error
    }
    data=next
  }

  function update(bucket,id,correct,independent,now) {
    const r=bucket.items[id] ||= blank()
    if (!correct) {
      r.lastMiss=now
      r.weight=Math.min(6,r.weight+2)
      r.streak=0
      r.due=now+5*60000
    } else {
      // Credit a clean run in the other scope without mutating its history.
      // Removing campus data also removes credit earned only on campus.
      const other=(bucket===data.general?data.campus:data.general).items[id]
      if (other?.weight) {
        if (r.creditFor!==(other.lastMiss||0)) r.credit=0
        r.creditFor=other.lastMiss||0
        r.credit=(r.credit||0)+1
      }
      r.weight=Math.max(0,r.weight-1)
      if (!independent) {
        if (!r.due || r.due<=now) r.due=now+86400000
        r.last=now
        return
      }
      r.independent++
      // Repeating a key within a round must not promote it through several days.
      if (!r.streak || now>=r.due) {
        r.streak=Math.min(5,r.streak+1)
        r.due=now+[0,1,3,7,15,30][r.streak]*86400000
      }
    }
    r.last=now
  }
  function priority(id,includeDue=true) {
    const a=data.general.items[id], b=data.campus.items[id]
    if (!a && !b) return 0
    const latest=!a || (b && b.last>a.last)?b:a
    const left=(r,other)=>r ? r.weight-(other?.creditFor===(r.lastMiss||0)?other.credit:0) : 0
    return Math.max(0,left(a,b),left(b,a))*2 + (includeDue && latest.due && latest.due<=Date.now()?1:0)
  }
  const keyScore = k => priority(keyId(k))
  function knownPriority(id) {
    if (data.general.items[id] || data.campus.items[id]) return priority(id)
  }
  function wordScore(item) {
    const sounds=item.pinyin?.split(/[\s']+/) || []
    return priority(wordId(item))*4 + Math.max(0,...sounds.map(s=>priority(soundId(s))))*2 +
      Math.max(0,...[...item.keys].map(keyScore))
  }
  // Start from a shuffled list. Only promote a few entries so the rest stay varied.
  function prefer(list,score,count=1) {
    const ranked=list.map((value,index)=>({index,score:score(value)}))
      .filter(x=>x.score>0).sort((a,b)=>b.score-a.score).slice(0,count)
    const first=new Set(ranked.map(x=>x.index))
    return [...ranked.map(x=>list[x.index]),...list.filter((_,i)=>!first.has(i))]
  }
  function cue() { since=performance.now() }
  function pause() { since=null }
  // Timed games may end between keystrokes, e.g. when the final bug escapes.
  function finishClock(ms) {
    if (ms>0) {
      PracticeStats.count(data.general,{at:Date.now(),timeOnly:true},ms)
      flush()
    }
  }
  window.addEventListener('blur',pause)
  document.addEventListener('visibilitychange',pause)
  function log(bucket,event,activeMs) {
    const ms=since===null?null:Math.round(performance.now()-since)
    const duration=activeMs ?? (ms!==null && ms<=30000?ms:null)
    if (event.actual!==undefined) PracticeStats.count(bucket,event,duration)
    bucket.recent.push({...event,ms:duration})
    if (bucket.recent.length>160) bucket.recent.shift()
    cue()
    // Bound the cost of synchronous local saves, retaining keys and weak items first.
    if (bucket===data.campus && Object.keys(bucket.items).length>2400) {
      const oldest=Object.keys(bucket.items).filter(k=>k.startsWith('question/math/') || k.startsWith('zh//')).sort((a,b)=>
        bucket.items[a].weight-bucket.items[b].weight || bucket.items[a].last-bucket.items[b].last)
      for (const id of oldest.slice(0,60)) delete bucket.items[id]
    }
    flush()
    return duration
  }
  // attempt belongs to one prompt. For resumable exercises it lives on the run.
  function press({module,course,target,actual,correct=target===actual,item,pos=0,attempt,activeMs,
                  hinted=false,recall=false,campus=false,questionTask,soundOnly}) {
    const bucket=campus?data.campus:data.general
    const now=Date.now()
    const first=!attempt.retry
    const independent=correct && first && !hinted
    if (target && first && !(correct && hinted)) update(bucket,keyId(target),correct,independent,now)
    if (questionTask && !attempt.graded && (!correct || pos+1===questionTask.keys.length)) {
      if (!correct || !hinted) {
        const id=questionId(course,questionTask.question)
        update(bucket,id,correct,independent,now)
        bucket.items[id].label=questionTask.title
      }
      attempt.graded=true
    }
    let sound=soundOnly,word,soundPair
    if (soundOnly) {
      if (!correct && !attempt.soundMiss) {
        update(bucket,soundId(soundOnly),false,false,now)
        attempt.soundMiss=true
      }
      if (correct && pos+1===soundOnly.length && !attempt.soundMiss)
        update(bucket,soundId(soundOnly),true,false,now)
    }
    if (item) {
      word=wordId(item)
      let end=0
      sound=item.pinyin?.split(/[\s']+/).find(s=>(end+=normalize(s).length)>pos)
      // Only flag a possible final-sound contrast at a known syllable boundary.
      // A typo elsewhere in the word is not evidence for in/ing confusion.
      if (first && !correct && item.pinyin && pos>0) {
        let offset=0
        for (const syllable of item.pinyin.split(/[\s']+/)) {
          const part=normalize(syllable)
          offset+=part.length
          const final=part.match(/(IN|EN|AN)(G?)$/)
          if (!final || !item.keys[offset]) continue
          const extra=!final[2] && pos===offset && actual==='G'
          const missing=final[2] && pos===offset-1 && actual===item.keys[offset]
          if (extra || missing) soundPair=final[1].toLowerCase()
        }
      }
      if (hinted) attempt.helped=true
      if (hinted || !recall) attempt.guided=true
      if (!correct && !attempt.missed) update(bucket,word,false,false,now)
      if (!correct) attempt.missed=true
      if (sound && !correct && attempt.soundMiss!==end) {
        update(bucket,soundId(sound),false,false,now)
        attempt.soundMiss=end
      }
      if (correct && !attempt.helped && sound && pos+1===end && attempt.soundMiss!==end)
        update(bucket,soundId(sound),true,!attempt.guided,now)
      if (correct && pos+1===item.keys.length) {
        if (!attempt.missed && !attempt.helped) update(bucket,word,true,!attempt.guided,now)
        delete attempt.helped
        delete attempt.missed
        delete attempt.guided
        delete attempt.soundMiss
      }
    }
    // Campus activities already pay per item. Daily review can use campus
    // material outside those activities, so check the module, not the bucket.
    if (!locked && correct && actual && module!=='campus' && module!=='correction') {
      const count=rewardProgress()+1
      data.general.coinKeys=count===10 && Classroom.typingCoin()?0:Math.min(9,count)
    }
    attempt.retry=!correct
    return log(bucket,{at:now,module,course,target,actual,correct,first,independent,word,sound,soundPair,pos},activeMs)
  }
  function grade(course,q,correct,now=Date.now()) {
    const id=questionId(course,q.id)
    update(data.campus,id,correct,correct,now)
    data.campus.items[id].label=q.name
    flush()
  }
  function question(course,q,yes,expected,first) {
    const now=Date.now(), correct=yes===expected
    // For an incorrect worksheet answer, wait for the child to finish the correction.
    if (first && (!correct || expected)) grade(course,q,correct,now)
    log(data.campus,{at:now,module:'homework',course,question:q.id,yes,expected,correct,first,independent:first && correct})
  }
  function homework(course) {
    const prefix=questionId(course,'')
    return Object.keys(data.campus.items).filter(id=>id.startsWith(prefix) && priority(id))
      .map(id=>id.slice(prefix.length))
  }
  function entries() {
    const ids=new Set([...Object.keys(data.general.items),...Object.keys(data.campus.items)])
    return [...ids].map(id=>{
      const a=data.general.items[id], b=data.campus.items[id]
      const latest=!a || (b && b.last>a.last)?b:a
      return {id,label:latest.label,score:priority(id),last:latest.last,due:latest.due,
        streak:latest.streak,campus:latest===b,
        independent:(a?.independent||0)+(b?.independent||0)}
    }).sort((a,b)=>b.score-a.score || b.last-a.last)
  }
  function keyWeight(k) { return locked?undefined:data.general.items[keyId(k)]?.weight }
  function saveDaily(plan) {
    data.daily=plan
    flush()
  }
  function rewardProgress() {
    const n=data.general.coinKeys
    return Number.isInteger(n) && n>=0 && n<10?n:0
  }
  return {valid,untilDrop:()=>10-rewardProgress(),report:n=>PracticeStats.report([data.general,data.campus],n),daily:()=>data.daily,saveDaily,finishClock,totals:()=>PracticeStats.summary([data.general,data.campus]),grade,keyWeight,entries,open,reset,fingerprint,cue,pause,press,question,homework,keyScore,wordScore,prefer,
    hasMistake:item=>priority(typeof item==='string'?keyId(item):wordId(item),false)>0,
    wordPriority:item=>knownPriority(wordId(item)),
    questionScore:(course,id)=>knownPriority(questionId(course,id))}
})()
