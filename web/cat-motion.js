// Side view, drawn on the same pixel grid at every window scale. Facing right.
function catMotion(canvas) {
  const ctx = canvas.getContext('2d')
  const ink = '#63362c', fur = '#ffb453', stripe = '#e77a39', cream = '#fff8e7'
  function rect(color,x,y,w,h) {
    ctx.fillStyle = color
    ctx.fillRect(Math.round(x),Math.round(y),w,h)
  }
  function stroke(color,width,...points) {
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.beginPath()
    for (const [x,y] of points) ctx.lineTo(x,y)
    ctx.stroke()
  }
  function head(x,y) {
    ctx.save()
    ctx.translate(Math.round(x),Math.round(y))
    // Ears and forehead
    rect(ink,15,0,6,14)
    rect(ink,11,4,5,9)
    rect('#ff998c',16,3,3,7)
    rect(ink,0,0,6,15)
    rect(ink,5,3,4,11)
    rect(ink,2,7,21,20)
    rect(ink,0,12,25,12)
    rect(ink,4,24,17,5)
    rect(ink,21,17,6,7)
    rect(fur,2,2,3,13)
    rect(fur,4,5,3,12)
    rect(fur,2,14,21,8)
    rect(fur,4,9,17,16)
    rect(fur,6,23,13,4)
    rect('#ff9385',3,5,2,5)
    rect(stripe,11,9,3,5)
    rect(stripe,16,9,2,3)
    rect(stripe,2,15,5,2)
    rect(stripe,2,19,4,2)
    rect(cream,13,21,10,4)
    rect(cream,9,24,10,3)
    rect(cream,20,19,5,3)
    rect('#492b29',17,15,4,6)
    rect('#fff',18,16,2,2)
    rect('#ff9082',12,20,4,2)
    rect(ink,24,17,3,3)
    rect(ink,22,22,3,1)
    rect(ink,16,23,5,1)
    rect(ink,17,25,4,1)
    // Blossom and bell
    rect(ink,-2,7,10,6)
    rect(ink,0,5,6,10)
    rect('#ff6985',-1,8,8,4)
    rect('#ff6985',1,6,4,8)
    rect('#ffeb78',2,9,3,3)
    rect(ink,10,29,6,6)
    rect('#ffcf36',11,30,4,4)
    ctx.restore()
  }

  return function draw(facing,phase,mode,reach = 0,lift = 0) {
    const running = mode === 'run'
    const playing = mode === 'bat'
    const wave = Math.sin(phase)
    const bob = running ? 2*Math.cos(phase*2) : 0
    const hip = 34+bob
    const shoulder = 33+bob + (playing ? 5 : 0)
    ctx.setTransform(1,0,0,1,0,0)
    ctx.clearRect(0,0,canvas.width,canvas.height)
    ctx.fillStyle = '#542d2738'
    ctx.beginPath()
    ctx.ellipse(37,76,23-lift*.45,3,0,0,Math.PI*2)
    ctx.fill()
    ctx.setTransform(facing,0,0,1,facing < 0 ? 72 : 0,22-Math.round(lift))

    function leg(front,far) {
      const root = front ? 45 : 25
      const y = front ? shoulder : hip
      const angle = phase + (front ? 0 : Math.PI+.48) + (far ? Math.PI : 0)
      // Feet travel backwards while planted, then fold up on the return stroke.
      const swing = running ? Math.cos(angle)*11 : front ? 4 : -4
      const fold = running ? Math.max(0,-Math.sin(angle))*8 : 0
      let x = root+swing+(far ? -2 : 1)
      let foot = 51-fold-(far ? 2 : 0)
      if (front && !far && playing) {
        x = 48+reach*10
        foot = 51-6*Math.sin(reach*Math.PI)
      } else if (mode === 'pounce') {
        x = front ? (far ? 55 : 61) : (far ? 14 : 19)
        foot = front ? 48 : 45
      }
      const joint = [(x+root)/2+(front ? -4 : 5), (foot+y)/2-1]
      const points = [[root,y],joint,[x-2,foot],[x+1,foot]]
      stroke(ink,9,...points)
      stroke(far ? '#d77539' : fur,5,...points)
      stroke(far ? '#ffdaaa' : cream,5,[x-2,foot],[x+1,foot])
    }

    const tail = [[24,hip],[15,hip-4],[9,hip-10+wave*3],[6,hip-18+wave*4],[8,hip-21+wave*4]]
    stroke(ink,10,...tail)
    stroke(fur,6,...tail)
    stroke(stripe,6,tail[2],[10,tail[2][1]+1])
    stroke(cream,6,...tail.slice(-2))
    leg(false,true)
    leg(true,true)
    stroke(ink,23,[25,hip],[44,shoulder])
    stroke(fur,19,[25,hip],[44,shoulder])
    stroke('#ffe1ad',6,[27,hip+6],[44,shoulder+6])
    for (const x of [25,31,37]) rect(stripe,x,hip-9,3,x===31 ? 6 : 4)
    leg(false,false)
    leg(true,false)
    stroke(ink,8,[40,shoulder-8],[49,shoulder+1],[55,shoulder+1])
    stroke('#4dad70',5,[40,shoulder-8],[49,shoulder+1],[55,shoulder+1])
    head(39,shoulder-26+(playing ? reach*2 : 0))
  }
}
