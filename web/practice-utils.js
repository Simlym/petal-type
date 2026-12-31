'use strict'
const PracticeUtils=(()=>{
  function shuffleInPlace(list) {
    for(let i=list.length-1;i>0;i--) {
      const j=Math.floor(Math.random()*(i+1))
      ;[list[i],list[j]]=[list[j],list[i]]
    }
    return list
  }
  const shuffled=source=>shuffleInPlace([...source])
  // Convert ü before removing tone marks. Keep the original reading for display.
  const syllable=py=>py.toLowerCase().normalize('NFD').replaceAll('u\u0308','v')
    .replace(/[\u0300-\u036f]/g,'')
  const letters=py=>syllable(py).replace(/[\s']/g,'')
  const keys=py=>letters(py).toUpperCase()
  return {shuffleInPlace,shuffled,syllable,letters,keys}
})()
