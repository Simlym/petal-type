// Original music, instruments and offline interaction samples.
window.PetalAudio = (() => {
  'use strict'
  const scale = [0, 2, 4, 5, 7, 9, 11, 12]
  const hits = [0, 4, 7, 9, 7, 4, 2, 12]
  const themes = {
    meadow: { bpm: 76, steps: 8, play: meadow },
    campus: { bpm: 96, steps: 8, play: campus },
    sky: { bpm: 62, steps: 6, play: sky },
    pond: { bpm: 114, steps: 6, play: pond },
    road: { bpm: 88, steps: 8, play: road },
    rally: { bpm: 144, steps: 8, play: rally },
    orchard: { bpm: 108, steps: 8, play: orchard }
  }
  // Six eight-bar variations for the picture-book chapters. The melody
  // takes its rhythm from the rests, the bass follows the chord roots.
  const journeys = [
    [104,[0,5,7,0,9,5,7,0],[12,16,19,null,16,14,12,null]],
    [72,[9,5,0,7,9,2,5,7],[16,null,14,12,null,9,null,12]],
    [94,[5,0,2,7,5,9,7,0],[12,14,16,19,null,21,19,16]],
    [82,[2,9,5,0,2,5,7,9],[21,null,17,16,14,null,12,14]],
    [128,[9,9,5,7,9,2,5,7],[9,9,null,12,16,null,14,12]],
    [116,[0,7,9,5,0,5,7,0],[12,16,19,24,21,19,16,14]]
  ]
  journeys.forEach(([bpm,bass,tune],i)=>{
    themes['journey'+i]={bpm,steps:8,play(bar,step,time) {
      const root=bass[bar]-24
      if (step===0 || step===4) play('music',root+(step?7:0),time,1.45,.034,-.16)
      const pitch=tune[(step+(bar%4)*2)%8]
      if (pitch!==null) play('music',pitch-(bar%2?12:0),time,.78,.022,.12)
      if (step===6 && bar%2) play('music',root+12,time,1.2,.025,-.12)
    }}
  })
  // One call per event. Notes are [delay, semitones above C4, duration, gain, pitch bend].
  const cues = {
    schoolBell: [[0,12,.75,.065],[.35,7,.95,.06]],
    classAsk: [[0,4,.31,.047],[.115,11,.45,.036]],
    handUp: [[0,7,.19,.042,2],[.085,16,.43,.043],[.105,23,.22,.011]],
    classReply: [[0,12,.33,.046],[.095,9,.29,.036],[.21,16,.58,.042]],
    classThink: [[0,12,.32,.041],[.14,7,.5,.038]],
    // Leave room for the last keystroke before answering it.
    step: [[.085,12,.24,.059],[.155,16,.33,.048]],
    settle: [[0,7,.35,.055],[.16,4,.43,.05],[.32,0,.62,.048]],
    pickSeed: [[0,6,.085,.023,9]],
    scuttle: [[0,-14,.065,.015,-7],[.082,-9,.05,.009,-5]],
    chomp: [[0,-5,.09,.035,-14],[.065,3,.065,.018,-16]],
    hop: [[0,-4,.14,.023,15],[.105,10,.16,.017,-10]],
    sprout: [[0,3,.18,.035,5],[.075,10,.23,.025,3]],
    seedShot: [[0,9,.08,.012,-6]],
    frost: [[0,19,.22,.03],[.07,24,.3,.022]],
    blast: [[0,-10,.29,.06,-15],[.08,-3,.21,.039,-12]],
    leader: [[0,-15,.44,.05],[.16,-8,.5,.05],[.36,-3,.68,.045]],
    treasure: [[0,7,.18,.045],[.07,12,.23,.04],[.14,19,.42,.04]],
    flip: [[0, 10, .09, .027, -8], [.045, 15, .11, .025, -12]],
    pen: [[0, 14, .065, .035, -5], [.05, 9, .12, .04, 9]],
    stamp: [[0, -6, .16, .09, -17], [.055, -12, .19, .055, -8]],
    tick: [[0, 7, .33, .052]],
    go: [[0, 7, .45, .055], [.07, 12, .55, .053], [.14, 16, .82, .052]],
    hurry: [[0, 9, .28, .042], [.13, 12, .36, .037]],
    boost: [[0, 0, .4, .041, 4], [.06, 7, .43, .039, 5], [.12, 12, .54, .037, 7]],
    pop: [[0, 2, .35, .052, 13]],
    leak: [[0, 4, .51, .042, -7], [.12, -3, .55, .034, -4]]
  }
  // Interaction sounds are small, locally rendered layers. Each layer has
  // start and length (seconds), initial and final Hz, level, attack time and optional pulse rate.
  // A negative frequency denotes the cutoff of a filtered rustle.
  const gestures = {
    fruitPop: [[0,.085,-4100,-620,.105,.003],[0,.095,310,1160,.078,.004],
      [.038,.09,535,1470,.05,.005],[.079,.065,790,1760,.034,.004]],
    // A small chorus of rising voices over the second and third cascades.
    fruitCheer: [[0,.31,-2300,-960,.06,.073],[0,.34,390,810,.033,.061,12],
      [.025,.32,478,990,.027,.055,15],[.06,.29,568,1130,.021,.048,10]],
    moleUp: [[.085,.11,175,685,.044,.012],[.085,.085,-940,-1800,.04,.01]],
    moleHit: [[0,.105,238,66,.11,.002],[0,.055,-3200,-430,.135,.002],
      [.034,.071,960,1690,.038,.009],[.089,.083,1410,770,.028,.007]],
    moleMiss: [[0,.14,-510,-3500,.115,.061],[.055,.1,-2500,-440,.07,.025]],
    rub: [[0,.67,-660,-310,.042,.09],[.02,.61,123,107,.026,.08,24],[.04,.43,247,218,.009,.075,24]],
    nap: [[0,.74,-740,-210,.049,.18],[.05,.68,173,109,.012,.16]],
    toss: [[0,.26,-460,-1750,.055,.115],[.04,.19,210,387,.012,.08]],
    catch: [[0,.17,218,99,.068,.005],[0,.115,-1350,-420,.058,.005],[.115,.13,246,139,.03,.004]],
    landing: [[0,.13,-930,-360,.066,.009],[0,.16,173,98,.046,.006],[.066,.12,193,112,.023,.008]],
    paws: [[0,.09,-900,-355,.064,.008],[.08,.09,-1050,-370,.055,.008],[.19,.115,-720,-300,.055,.008]],
    leaves: [[0,.25,-1750,-530,.056,.053],[.095,.31,-930,-1730,.037,.077],[.095,.19,320,394,.018,.012]],
    turn: [[0,.21,-770,-2090,.045,.08],[.077,.18,-1750,-590,.045,.022]],
    dance: [[0,.17,235,189,.045,.008],[.094,.15,-1290,-560,.048,.009],[.215,.18,350,284,.034,.008],[.31,.16,-1350,-420,.044,.01]],
    discover: [[0,.32,-1150,-450,.035,.07],[.04,.37,392,392,.02,.022],[.15,.45,587,587,.015,.026]],
    retry: [[0,.16,330,215,.037,.009],[.055,.13,247,185,.023,.008]],
    deskMove: [[0,.22,-970,-350,.075,.045],[.01,.18,145,102,.023,.025,27],[.16,.12,185,92,.054,.004]],
    switch: [[0,.065,610,296,.029,.003],[.008,.086,-1390,-400,.046,.004]]
  }
  const samples = window.PetalSamples || {}
  const buffers = new Map()
  let nextPat = 0

  function gestureBuffer(name) {
    if (buffers.has(name)) return buffers.get(name)
    if (Object.hasOwn(samples, name)) {
      const bytes = atob(samples[name])
      const buffer = context.createBuffer(1, bytes.length / 2, 24000)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < data.length; i++) {
        const pcm = bytes.charCodeAt(i * 2) | (bytes.charCodeAt(i * 2 + 1) << 8)
        data[i] = (pcm << 16 >> 16) / 32768
      }
      buffers.set(name, buffer)
      return buffer
    }
    const layers = gestures[name]
    const rate = context.sampleRate
    const length = Math.max(...layers.map(([start, duration]) => start + duration))
    const buffer = context.createBuffer(1, Math.ceil(rate * length), rate)
    const data = buffer.getChannelData(0)
    // Repeatable noise keeps the texture and volume consistent across devices.
    let seed = 17
    for (const [start, duration, from, to, gain, attack, pulse] of layers) {
      const offset = Math.floor(start * rate)
      let phase = 0, filtered = 0
      for (let i = 0; i < duration * rate; i++) {
        const t = i / rate, progress = t / duration
        const hz = from + (to - from) * progress
        let sample
        if (from < 0) {
          seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
          const alpha = 1 - Math.exp(2 * Math.PI * hz / rate)
          filtered += alpha * (seed / 2147483648 - 1 - filtered)
          sample = filtered
        } else {
          phase += 2 * Math.PI * hz / rate
          sample = Math.sin(phase)
          if (pulse) sample *= .64 + .36 * Math.sin(2 * Math.PI * pulse * (start + t))
        }
        const envelope = t < attack ? Math.sin(Math.PI * .5 * t / attack) ** 2 :
          ((duration - t) / (duration - attack)) ** 3
        data[offset + i] += gain * envelope * sample
      }
    }
    buffers.set(name, buffer)
    return buffer
  }
  let firstTheme = 'meadow', currentTheme = firstTheme, loopMode = 'single', playlist = []
  // Keep the music boost separate so loud passages don't duck key sounds.
  const musicBoost = 8
  let musicGain, musicLevel = musicBoost
  let effectsGain, effectsLevel = 1, musicDuck
  // Eight bars, each voiced from bass to treble, with a little answering melody.
  const chords = [
    [-24, -5, 4, 7], [-19, -3, 2, 7], [-15, 0, 4, 7], [-19, -5, 2, 4],
    [-19, -3, 0, 7], [-20, -5, 0, 4], [-22, -3, 0, 5], [-17, -5, 2, 9]
  ]
  const melody = [12, 9, 7, 4, 9, 7, 5, 2]
  let context, limiter, timer, musicStep = 0, nextBeat = 0, demo
  let paused = false, music = false, sfx = true
  let instrument = 'bell'
  const groups = { music: new Set(), sfx: new Set(), demo: new Set(), keys: new Set() }

  // The outer gain is independent of the note envelope, so a cancelled note
  // can fade out even in the middle of its attack, or before its scheduled start.
  function silence(group) {
    for (const voice of groups[group]) voice.fade()
  }

  function createVoice(group, pan) {
    const voices = groups[group]
    if (voices.size >= 10) voices.values().next().value.fade()
    const out = context.createGain()
    const stereo = context.createStereoPanner()
    stereo.pan.value = pan
    out.connect(stereo).connect(group === 'music' ? musicGain : group === 'sfx' ? effectsGain : limiter)
    const sources = []
    const voice = {
      fade() {
        const now = context.currentTime
        out.gain.setTargetAtTime(0, now, 0.006)
        for (const source of sources) source.stop(now + 0.045)
        voices.delete(voice)
      }
    }
    voices.add(voice)
    function cleanup() {
      voices.delete(voice)
      out.disconnect()
      stereo.disconnect()
    }
    return {sources, out, cleanup}
  }

  function gesture(name, now, rate = 1) {
    if (['pat','puppy','bunny','rub'].includes(name)) {
      if (now < nextPat) return
      nextPat = now + (name === 'rub' ? .65 : 1.1)
    }
    const source = context.createBufferSource()
    source.buffer = gestureBuffer(name)
    source.playbackRate.value = rate
    const {sources, out, cleanup} = createVoice('sfx', 0)
    source.connect(out)
    sources.push(source)
    source.onended = cleanup
    source.start(now)
  }

  function play(group, semitones, time, duration, volume, pan = 0, bend = 0) {
    if (!context || paused || !Number.isFinite(semitones)) return
    const {sources, out, cleanup} = createVoice(group, pan)
    const hz = 261.625565 * 2 ** (semitones / 12)
    function partial(ratio, level, attack, length, sustain = 0) {
      const osc = context.createOscillator()
      const amp = context.createGain()
      osc.frequency.value = hz * ratio
      if (bend) {
        osc.frequency.setValueAtTime(hz * ratio, time)
        osc.frequency.exponentialRampToValueAtTime(hz * ratio * 2 ** (bend / 12), time + 0.095)
      }
      amp.gain.setValueAtTime(0, time)
      amp.gain.linearRampToValueAtTime(volume * level, time + attack)
      if (sustain > 0) {
        amp.gain.linearRampToValueAtTime(volume * level * 0.75, time + sustain)
        // A gentle five-cycle-per-second vibrato on sustained flute notes.
        osc.detune.setValueAtTime(0, time + 0.12)
        for (let t = 0.17, cents = 7; t < sustain; t += 0.1, cents = -cents) {
          osc.detune.linearRampToValueAtTime(cents, time + t)
        }
      }
      amp.gain.exponentialRampToValueAtTime(0.00001, time + duration * length)
      osc.connect(amp).connect(out)
      osc.start(time)
      osc.stop(time + duration * length + 0.01)
      sources.push(osc)
    }
    if (group === 'music') {
      partial(1, 1, 0.038, 1)
      partial(2.003, 0.18, 0.015, 0.58)
    } else if (group === 'sfx' || instrument === 'bell') {
      // A rounded mallet sound with two short, slightly inharmonic bell tones.
      partial(1, 1, 0.009, 1)
      partial(2.006, 0.29, 0.006, 0.53)
      partial(4.017, 0.09, 0.005, 0.26)
    } else if (instrument === 'piano') {
      // A pair of almost unison strings with a brighter hammer attack.
      partial(1, 0.65, 0.005, 1)
      partial(1.002, 0.22, 0.008, 0.92)
      partial(2.001, 0.36, 0.004, 0.78)
      partial(3.004, 0.21, 0.003, 0.52)
      partial(5.012, 0.095, 0.003, 0.25)
    } else if (instrument === 'harp') {
      // The higher harmonics disappear quickly after the initial pluck.
      partial(1, 0.84, 0.012, 1)
      partial(2, 0.18, 0.004, 0.43)
      partial(3, 0.37, 0.004, 0.21)
      partial(5, 0.15, 0.003, 0.12)
      partial(7, 0.07, 0.002, 0.08)
    } else if (instrument === 'flute') {
      const hold = duration - 0.27
      partial(1, 0.57, 0.07, 1, hold)
      partial(2.004, 0.09, 0.085, 1, hold)
      partial(3, 0.06, 0.05, 1, hold)
    }
    sources[0].onended = cleanup
  }

  function playNote(group, pitch, time, interval = 0.48) {
    const duration = { bell: 1.75, piano: 2.25, harp: 2.9, flute: Math.max(0.4, interval + 0.17) }
    play(group, scale[pitch], time, duration[instrument], 0.12)
  }

  // A two-note school bell call, answered by a skipping melody.
  const campusBars = [
    [-24,16,12,7,9],[-19,14,11,7,2],[-15,12,9,4,7],[-19,9,12,14,9],
    [-24,16,12,7,16],[-15,19,16,12,9],[-17,14,11,7,9],[-24,12,7,4,0]
  ]
  function campus(bar, step, time) {
    const [bass,a,b,c,d]=campusBars[bar]
    if (step===0 || step===4) play('music',bass+(step?7:0),time,2.35,.041,-.14)
    if (step===2 || step===6) play('music',bass+12,time,1.1,.018,.2)
    const note=[a,null,b,null,c,d,null,bar%2===0?b:null][step]
    if (note!==null) play('music',note,time,step<3?1.85:1.1,.025,.09)
  }

  function meadow(bar, step, time) {
    const chord = chords[bar]
    if (step === 0) play('music', chord[0], time, 3.7, 0.058)
    if ([1, 2, 4, 5, 7].includes(step)) {
      const string = [0, 1, 2, 0, 3, 2, 0, 1][step]
      play('music', chord[string], time, 2.4, 0.031, string === 2 ? 0.23 : -0.23)
    }
    if (step === 3 || (step === 6 && bar % 2 === 0)) {
      play('music', step === 3 ? melody[bar] : chord[2], time, 2.7, 0.023, 0.12)
    }
  }

  // A slow three-beat sway, with a distant echo on alternating bars.
  const skyChords = [
    [-15, 0, 7, 16], [-19, -3, 4, 12], [-24, -5, 2, 14], [-17, -1, 2, 7],
    [-15, -5, 0, 12], [-20, -5, 4, 16], [-19, -3, 0, 19], [-17, -5, 2, 14]
  ]
  function sky(bar, step, time) {
    const [bass, low, mid, high] = skyChords[bar]
    if (step === 0) play('music', bass, time, 5.2, 0.038)
    if (step === 1) play('music', low, time, 3.5, 0.024, -0.26)
    if (step === 2) play('music', mid, time, 3.7, 0.021, 0.23)
    if (step === 3) play('music', high, time, 3.8, 0.019, -0.14)
    if (step === 5 && bar % 2 === 0) play('music', high, time, 2.1, 0.009, 0.46)
  }

  // Two bouncing groups of three, exchanging little calls across the pond.
  const pondPhrases = [
    [-19, 9, 12, 7], [-17, 7, 9, 2], [-15, 7, 4, 0], [-24, 4, 7, 2],
    [-19, 5, 9, 12], [-22, 9, 5, 2], [-17, 2, 7, 9], [-24, 7, 4, 0]
  ]
  function pond(bar, step, time) {
    const [bass, first, skip, last] = pondPhrases[bar]
    if (step === 0 || step === 3) play('music', step ? bass + 7 : bass, time, 1.55, 0.043)
    if (step === 0) play('music', first, time, 1.4, 0.024, -0.19)
    if (step === 2) play('music', skip, time, 0.97, 0.022, -0.19)
    if (step === 3) play('music', last, time, 1.8, 0.027, 0.18)
    if (step === 5 && bar % 2 === 0) play('music', skip, time, 1.05, 0.017, 0.26)
  }

  // Walking bass and light offbeat chords under a dotted marching tune.
  const roadPhrases = [
    [-24, 4, 7, 12], [-20, 11, 9, 7], [-19, 5, 7, 9], [-17, 7, 2, 4],
    [-24, 4, 7, 12], [-15, 12, 14, 16], [-17, 14, 11, 7], [-24, 4, 2, 0]
  ]
  function road(bar, step, time) {
    const [bass, start, pickup, finish] = roadPhrases[bar]
    if (step === 0 || step === 4) play('music', step ? bass + 7 : bass, time, 2.4, 0.048)
    if (step === 2 || step === 6) {
      play('music', bass + 12, time, 1.3, 0.022, -0.17)
      play('music', bass + 19, time, 1.3, 0.017, -0.17)
    }
    if (step === 0) play('music', start, time, 2.3, 0.027, 0.13)
    if (step === 3) play('music', pickup, time, 1.2, 0.021, 0.13)
    if (step === 4) play('music', finish, time, 2.8, 0.026, 0.13)
  }

  // A syncopated bass with answering runs up the scale on the straights.
  const rallyPhrases = [
    [-24, 4, 7, 9, 12], [-17, 11, 7, 2, 7], [-15, 9, 12, 16, 12], [-19, 9, 5, 4, 5],
    [-24, 4, 7, 9, 12], [-17, 14, 11, 7, 11], [-19, 12, 9, 5, 9], [-17, 7, 2, 7, 11]
  ]
  function rally(bar, step, time) {
    const [root, first, second, third, last] = rallyPhrases[bar]
    if (step % 2 === 0) {
      play('music', root + [0, 7, 12, 7][step / 2], time, 1.03, 0.043)
    }
    if (step === 0) play('music', first, time, 1.55, 0.026, -0.13)
    if (step === 3) play('music', second, time, 0.93, 0.024, -0.13)
    if (step === 4) play('music', third, time, 1.2, 0.023, 0.14)
    if (step === 6) play('music', last, time, 1.12, 0.025, 0.14)
    if (step === 7 && bar % 2) play('music', third, time, 0.76, 0.017, 0.25)
  }

  // A little marching patrol. The response gets busier every two bars
  // before the final pickup leads back to the opening A minor chord.
  const orchardPhrases = [
    [-15, 0, 4, 7], [-20, -1, 4, 2], [-19, 0, 5, 9], [-24, 4, 7, 12],
    [-22, 5, 9, 12], [-15, 4, 9, 12], [-19, 9, 12, 14], [-20, 11, 7, 4]
  ]
  function orchard(bar, step, time) {
    const [root, call, answer, high] = orchardPhrases[bar]
    if (step === 0 || step === 4) play('music', step ? root + 7 : root, time, 1.85, 0.044)
    if (step === 2 || step === 6) play('music', root + 12, time, 0.86, 0.026, -0.12)
    if (step === 0) play('music', call, time, 1.8, 0.025, 0.14)
    if (step === 4) play('music', answer, time, 1.5, 0.024, 0.14)
    if (bar >= 2 && step === 6) play('music', high, time, 1.24, 0.022, 0.18)
    if (bar >= 4 && step === 3) play('music', high, time, 0.79, 0.02, -0.18)
    if (bar >= 6 && (step === 1 || step === 7)) play('music', answer, time, 0.74, 0.018, -0.18)
  }

  // JS only fills a short look-ahead queue. The audio clock times each note.
  function schedule() {
    clearTimeout(timer)
    if (!context || context.state !== 'running' || paused || !(music || demo)) return
    const now = context.currentTime
    if (music) {
      if (nextBeat < now) nextBeat = now + 0.04
      while (nextBeat < now + 0.15) {
        const track = themes[currentTheme]
        track.play(Math.floor(musicStep / track.steps), musicStep % track.steps, nextBeat)
        musicStep = (musicStep + 1) % (track.steps * 8)
        nextBeat += 30 / track.bpm
        if (musicStep === 0 && playlist.length > 1) {
          if (loopMode === 'list') {
            currentTheme = playlist[(playlist.indexOf(currentTheme) + 1) % playlist.length]
          } else if (loopMode === 'shuffle') {
            const others = playlist.filter(name => name !== currentTheme)
            currentTheme = others[Math.floor(Math.random() * others.length)]
          }
        }
      }
    }
    if (demo && demo.time < now) demo.time = now
    while (demo && demo.time < now + 0.15) {
      const beats = demo.beats[demo.index]
      const interval = demo.step * (Number.isFinite(beats) && beats > 0 ? beats : 1)
      playNote('demo', demo.notes[demo.index++], demo.time, interval)
      demo.time += interval
      if (demo.index >= demo.notes.length) demo = null
    }
    if (music || demo) timer = setTimeout(schedule, 70)
  }

  function unlock() {
    if (!window.AudioContext) return
    if (!context) {
      context = new AudioContext({ latencyHint: 'interactive' })
      limiter = context.createDynamicsCompressor()
      limiter.threshold.value = -16
      limiter.knee.value = 8
      limiter.ratio.value = 8
      musicGain = context.createGain()
      musicGain.gain.value = musicLevel
      const musicLimiter = context.createDynamicsCompressor()
      musicLimiter.threshold.value = -9
      musicLimiter.knee.value = 6
      musicLimiter.ratio.value = 12
      musicDuck = context.createGain()
      musicGain.connect(musicLimiter).connect(musicDuck).connect(context.destination)
      effectsGain = context.createGain()
      effectsGain.gain.value = effectsLevel
      const effectsLimiter = context.createDynamicsCompressor()
      effectsLimiter.threshold.value = -13
      effectsLimiter.knee.value = 6
      effectsLimiter.ratio.value = 12
      effectsGain.connect(effectsLimiter).connect(context.destination)
      const master = context.createGain()
      master.gain.value = 0.48
      limiter.connect(master).connect(context.destination)
      context.onstatechange = schedule
    }
    if (context.state !== 'running' && !paused) context.resume().catch(() => {})
    schedule()
  }

  function stopDemo() {
    demo = null
    silence('demo')
    schedule()
  }

  return {
    unlock,
    volume(level) {
      musicLevel = musicBoost * level * level
      if (musicGain) musicGain.gain.setTargetAtTime(musicLevel, context.currentTime, 0.015)
    },
    effectsVolume(level) {
      effectsLevel = 5 * level * level
      if (effectsGain) effectsGain.gain.setTargetAtTime(effectsLevel, context.currentTime, 0.015)
    },
    settings(background, effects, theme = 'meadow', mode = 'single', tracks = []) {
      const selected = Object.hasOwn(themes, theme) ? theme : 'meadow'
      playlist = tracks
      music = background
      sfx = effects
      // Reapplying settings on focus must preserve the playlist position.
      if (!music || firstTheme !== selected || loopMode !== mode) {
        silence('music')
        nextBeat = musicStep = 0
        firstTheme = currentTheme = selected
        loopMode = mode
      }
      if (!sfx) silence('sfx')
      schedule()
    },
    pause(value) {
      if (paused === value) return
      paused = value
      if (paused) {
        demo = null
        for (const group of Object.keys(groups)) silence(group)
        clearTimeout(timer)
      } else if (context) unlock()
    },
    hit(index, effect) {
      if (!context || paused || !sfx || !effectsLevel) return
      const now = context.currentTime
      if (music) {
        // Each keystroke postpones recovery without restarting the fade.
        const gain = musicDuck.gain
        gain.cancelAndHoldAtTime(now)
        gain.setTargetAtTime(0.55, now, 0.025)
        gain.setTargetAtTime(1, now + 0.32, 0.25)
      }
      if (effect) return gesture(effect, now, 1 + .045 * Math.min(index, 6))
      play('sfx', hits[index % hits.length], now, 1.05, 0.078)
    },
    cue(name) {
      if (!context || paused || !sfx || !effectsLevel) return
      const now = context.currentTime
      if (Object.hasOwn(samples, name) || Object.hasOwn(gestures, name)) return gesture(name, now)
      if (!Object.hasOwn(cues, name)) return
      for (const [delay, pitch, duration, volume, bend] of cues[name]) {
        play('sfx', pitch, now + delay, duration, volume * 0.75, 0, bend)
      }
    },
    win() {
      if (!context || paused || !sfx || !effectsLevel) return
      const start = context.currentTime + 0.14
      ;[4, 7, 12, 16, 19].forEach((pitch, i) => {
        play('sfx', pitch, start + i * 0.115, i === 4 ? 2.3 : 1.45, 0.05, (i - 2) * 0.12)
      })
    },
    instrument(name) {
      if (['bell', 'piano', 'harp', 'flute'].includes(name)) instrument = name
    },
    note(pitch) {
      if (context) playNote('keys', pitch, context.currentTime)
    },
    demo(pitches, stepMs, beats = []) {
      stopDemo()
      if (!context || paused || !pitches.length || !(stepMs > 0)) return
      demo = { notes: [...pitches], beats: [...beats], index: 0,
        time: context.currentTime, step: stepMs / 1000 }
      schedule()
    },
    stopDemo
  }
})()
