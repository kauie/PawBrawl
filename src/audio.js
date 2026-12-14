// All cues are synthesized locally. No microphone access or remote assets.
let ctx,
  master,
  noise,
  enabled = true,
  volume = 0.55
const voices = new Set()
export function silence() {
  for (const source of voices) source.stop()
  voices.clear()
}
export function mix(on, level) {
  enabled = on
  volume = level
  if (!enabled || !volume) silence()
  if (master)
    master.gain.setTargetAtTime(enabled ? volume : 0, ctx.currentTime, 0.008)
}
export function unlock() {
  if (!enabled || document.hidden || !window.AudioContext) return
  if (!ctx) {
    try {
      ctx = new AudioContext()
      const limiter = ctx.createDynamicsCompressor()
      limiter.threshold.value = -14
      limiter.ratio.value = 8
      master = ctx.createGain()
      master.gain.value = volume
      master.connect(limiter).connect(ctx.destination)
      noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate)
      const data = noise.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    } catch {
      ctx = null
      return
    }
  }
  if (ctx.state !== 'running') ctx.resume().catch(() => {})
}
for (const event of ['pointerdown', 'click', 'keydown', 'drop'])
  document.addEventListener(event, unlock, { capture: true, passive: true })
document.addEventListener('visibilitychange', () => {
  if (!ctx) return
  if (document.hidden) {
    silence()
    ctx.suspend().catch(() => {})
  } else unlock()
})
// Each voice has a pitch curve, attack and decay, with optional stereo motion.
function voice(type, curve, length, level, delay = 0, attack = 0.008, pan = 0) {
  if (voices.size >= 24) return
  const start = ctx.currentTime + delay
  const src =
    type === 'noise' ? ctx.createBufferSource() : ctx.createOscillator()
  let output = src
  if (type === 'noise') {
    src.buffer = noise
    output = ctx.createBiquadFilter()
    output.type = 'bandpass'
    output.Q.value = 1.1
    src.connect(output)
  } else src.type = type
  const freq = output.frequency
  freq.setValueAtTime(curve[0], start)
  for (let i = 1; i < curve.length; i++)
    freq.exponentialRampToValueAtTime(
      curve[i],
      start + (length * i) / (curve.length - 1),
    )
  const env = ctx.createGain()
  env.gain.setValueAtTime(0.0001, start)
  env.gain.linearRampToValueAtTime(level, start + attack)
  env.gain.exponentialRampToValueAtTime(0.0001, start + length)
  output.connect(env)
  if (pan && ctx.createStereoPanner) {
    const stereo = ctx.createStereoPanner()
    stereo.pan.setValueAtTime(-pan, start)
    stereo.pan.linearRampToValueAtTime(pan, start + length * 0.7)
    env.connect(stereo).connect(master)
  } else env.connect(master)
  voices.add(src)
  src.onended = () => {
    voices.delete(src)
    src.disconnect()
    env.disconnect()
  }
  if (type === 'noise') src.start(start, Math.random() * (2 - length))
  else src.start(start)
  src.stop(start + length + 0.01)
}
function bell(delay = 0) {
  for (const [freq, gain] of [
    [812, 0.21],
    [1210, 0.115],
    [1864, 0.055],
    [2664, 0.035],
  ])
    voice('sine', [freq, freq * 0.996], 1.12, gain, delay, 0.003)
  voice('noise', [4500, 1400], 0.095, 0.18, delay)
}
function crowd(duration) {
  voice('noise', [430, 800, 650], duration, 0.31, 0, 0.29)
  voice('noise', [2100, 1400], duration, 0.1, 0.04, 0.26)
  for (let i = 0; i < 5; i++)
    voice(
      'triangle',
      [310 + i * 47, 470 + i * 61, 360 + i * 43],
      duration * 0.8,
      0.024,
      i * 0.055,
      0.18,
    )
}
function animal(cat, delay = 0, level = 1) {
  if (cat) {
    for (const h of [1, 2, 3])
      voice(
        'triangle',
        [440, 670, 625, 430, 315].map((f) => f * h),
        0.63,
        (0.16 * level) / h,
        delay,
        0.105,
      )
  } else
    for (const t of [delay, delay + 0.22]) {
      voice('sawtooth', [160, 275, 142, 98], 0.24, 0.092 * level, t, 0.033)
      voice('noise', [620, 1240, 470], 0.23, 0.35 * level, t, 0.035)
      voice('triangle', [283, 425, 220], 0.19, 0.12 * level, t, 0.025)
    }
}
export function cue(name, dir = 1) {
  if (!enabled || !ctx || !volume || document.hidden) return
  switch (name) {
    case 'bell':
      bell()
      break
    case 'start':
      bell()
      crowd(1.65)
      break
    case 'slip':
      voice('noise', [330, 2000, 580], 0.27, 0.53, 0, 0.08, dir * 0.75)
      break
    case 'hit':
    case 'clash':
    case 'win': {
      const heavy = name === 'win',
        pitch = 125 + Math.random() * 65
      voice(
        'sine',
        [pitch, heavy ? 34 : 55],
        heavy ? 0.41 : 0.21,
        0.6,
        0,
        0.003,
      )
      voice(
        'noise',
        [1450 + Math.random() * 900, 165],
        0.17,
        0.65,
        0,
        0.004,
        dir * 0.24,
      )
      voice('triangle', [315, 82], 0.11, 0.17, 0.012)
      if (heavy) bell(0.24)
      break
    }
    case 'cat':
    case 'dog':
      crowd(1.85)
      animal(name === 'cat', 0.09)
      break
    case 'both':
      ;[523, 659, 784, 1046].forEach((f, i) =>
        voice('sine', [f], 0.62, 0.15, i * 0.115),
      )
      animal(true, 0.36, 0.58)
      animal(false, 0.91, 0.48)
      break
    case 'person':
      for (const t of [0, 0.225]) {
        voice('sine', [215, 44], 0.29, 0.56, t)
        voice('noise', [1280, 190], 0.24, 0.42, t)
      }
      voice('triangle', [460, 520, 140, 205, 80], 0.69, 0.22, 0.33)
      bell(0.72)
      break
    default:
      voice('triangle', [340, 298], 0.25, 0.16)
      voice('sine', [235, 410], 0.42, 0.15, 0.22)
  }
}
