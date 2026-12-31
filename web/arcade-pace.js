'use strict'
// Each round owns its observations. A correction is practice, not a new
// reaction-time sample. No names, keys or timings are kept in the save.
const ArcadePace=(()=>{
  function create(d,previous=0) {
    const fast=[1400,1000,700][d]
    const slow=[3200,2400,1600][d]
    let level=Math.sign(previous)
    let samples=[],consecutive=0,retry=false
    function shift(step) {
      level=Math.max(-2,Math.min(2,level+step))
      samples=[]
      if(step) consecutive=0
    }
    function press(correct,ms) {
      const first=!retry
      retry=!correct
      consecutive=correct?0:consecutive+1
      if(consecutive>=2) return shift(-1)
      if(!first) return
      samples.push({correct,ms})
      if(samples.length<4) return
      const right=samples.filter(s=>s.correct)
      if(right.length<=2 || right.filter(s=>s.ms>=slow).length>=3) return shift(-1)
      // A single long look at a new word shouldn't dominate the whole batch.
      if(right.length===4 && right.filter(s=>s.ms<=fast).length>=3) return shift(1)
      if(right.length===4 && level<0 && right.every(s=>s.ms<slow)) return shift(1)
      shift(0)
    }
    function timeout() {
      retry=false
      shift(-1)
    }
    function duration(base) {
      return Math.round(base*[1.55,1.25,1,.9,.8][level+2])
    }
    function choices() {
      return Math.max(1,[4,6,8][d]+level*2)
    }
    return {press,timeout,duration,choices,get level(){return level}}
  }
  return {create}
})()
