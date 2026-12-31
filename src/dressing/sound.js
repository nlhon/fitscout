// Every sound in the game, made on the spot from tones and noise: there are no sound files.
// Small things are quiet and short, and big ones are rare, so that a win still means something.
const KEY = 'dressing-room-sound-v1'
let on = true
try { on = localStorage.getItem(KEY) !== 'off' } catch { /* private mode */ }

let ctx = null
let out = null
let hiss = null
let last = -1
let touched = false
for (const type of ['pointerup', 'click', 'keydown']) document.addEventListener(type, () => { touched = true }, { capture: true, once: true })
// Browsers allow sound only after a first touch, so nothing is set up before one.
function ready() {
  const Context = window.AudioContext ?? window.webkitAudioContext
  if (!Context) return false
  if (!ctx) {
    ctx = new Context()
    out = ctx.createDynamicsCompressor()
    const level = ctx.createGain()
    level.gain.value = 2.4
    out.connect(level).connect(ctx.destination)
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return true
}
const fade = (node, at, length, loud, attack) => {
  const g = ctx.createGain()
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(loud, at + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, at + length)
  node.connect(g).connect(out)
}
/** One tone, that may glide to another. After is in seconds from now. */
function tone(hz, after, length, loud = 0.12, { to = hz, type = 'sine', attack = 0.005 } = {}) {
  const at = ctx.currentTime + after
  const o = ctx.createOscillator()
  o.type = type
  o.frequency.setValueAtTime(hz, at)
  if (to !== hz) o.frequency.exponentialRampToValueAtTime(to, at + length)
  fade(o, at, length, loud, attack)
  o.start(at)
  o.stop(at + length + 0.02)
}
/** A breath of noise around one pitch: cloth, air, a brush. */
function breath(hz, after, length, loud = 0.12, { to = hz, q = 0.8, attack = 0.02 } = {}) {
  if (!hiss) {
    hiss = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate)
    const d = hiss.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
  }
  const at = ctx.currentTime + after
  const s = ctx.createBufferSource()
  s.buffer = hiss
  s.loop = true
  const f = ctx.createBiquadFilter()
  f.type = 'bandpass'
  f.Q.value = q
  f.frequency.setValueAtTime(hz, at)
  if (to !== hz) f.frequency.exponentialRampToValueAtTime(to, at + length)
  s.connect(f)
  fade(f, at, length, loud, attack)
  s.start(at, Math.random() * 0.5)
  s.stop(at + length + 0.02)
}
// Five notes that sound well in any order.
const note = (step) => 523.25 * 2 ** (([0, 2, 4, 7, 9][((step % 5) + 5) % 5] + 12 * Math.floor(step / 5)) / 12)
const bell = (step, after, length = 0.5, loud = 0.09) => {
  tone(note(step), after, length, loud)
  tone(note(step) * 2, after, length * 0.6, loud * 0.35)
}
const click = (hz, after, loud = 0.16) => {
  tone(hz, after, 0.05, loud, { to: hz * 0.6, type: 'triangle', attack: 0.001 })
  breath(hz * 3, after, 0.025, loud * 0.7, { attack: 0.001 })
}

const CLOTH = { silk: [5200, 0.16], sheer: [5600, 0.14], leather: [1100, 0.17], denim: [1700, 0.2], knit: [1300, 0.2], wool: [1500, 0.2] }
const SOUNDS = {
  tap: () => tone(1250, 0, 0.045, 0.09, { to: 850 }),
  // steps: how many pieces are on. Each is one note higher, and a whole outfit rings.
  wear({ slot, fabric, steps, whole }) {
    if (slot === 'shoes') [0, 0.11].forEach((t, i) => click(i ? 620 : 700, t))
    else if (slot === 'bag') [0, 0.06].forEach((t) => click(1900, t, 0.09))
    else if (fabric === 'metal' || fabric === 'enamel') [9, 11, 12].forEach((n, i) => tone(note(n), i * 0.045, 0.25, 0.04))
    else {
      const [hz, length] = CLOTH[fabric] ?? [2600, 0.18]
      breath(hz, 0, length, 0.15, { to: hz * 1.5 })
      breath(hz * 1.2, 0.09, length, 0.09, { to: hz * 0.8 })
    }
    bell(steps - 1, 0.07, 0.32, 0.055)
    if (whole) [0, 2, 3, 5].forEach((n, i) => bell(n, 0.2 + i * 0.06, 0.7, 0.05))
  },
  outfit() {
    breath(2200, 0, 0.35, 0.16, { to: 5200 })
    ;[0, 2, 3, 5].forEach((n, i) => bell(n, 0.12 + i * 0.07, 0.7, 0.065))
  },
  off() {
    breath(2600, 0, 0.18, 0.12, { to: 1100 })
    tone(note(1), 0.03, 0.16, 0.05, { to: note(-1) })
  },
  // Hangers along the rail.
  slide() {
    breath(3000, 0, 0.16, 0.08, { to: 5200, q: 2 })
    ;[0.02, 0.08].forEach((t) => tone(2900, t, 0.05, 0.025, { type: 'triangle' }))
  },
  doors: () => breath(420, 0, 0.55, 0.22, { to: 1300, attack: 0.2 }),
  paint: () => tone(note(Math.floor(Math.random() * 4)), 0, 0.12, 0.08, { to: note(6), attack: 0.004 }),
  fabric: () => breath(2400, 0, 0.2, 0.13, { to: 3800 }),
  locked: () => [0, 0.1].forEach((t) => tone(190, t, 0.09, 0.1, { to: 130, type: 'triangle' })),
  add: () => [2, 5].forEach((n, i) => bell(n, i * 0.08, 0.35, 0.07)),
  // A camera, then a shimmer.
  card() {
    click(1500, 0, 0.13)
    click(1000, 0.08, 0.13)
    ;[5, 7, 8, 10].forEach((n, i) => bell(n, 0.2 + i * 0.05, 0.5, 0.04))
  },
  begin: () => [0, 2, 5].forEach((n, i) => bell(n, i * 0.13, i === 2 ? 0.7 : 0.25, 0.09)),
  // Heels on a stone floor or shoes on grass, closer and closer.
  step: ({ near = 1, soft } = {}) => (soft ? breath(900 + Math.random() * 200, 0, 0.12, 0.05 + near * 0.08) : click(760 + Math.random() * 60, 0, 0.05 + near * 0.08)),
  // A mild night, and lights that come on.
  evening() {
    breath(500, 0, 2.2, 0.06, { to: 900, attack: 0.7 })
    ;[0, 3, 5, 7].forEach((n, i) => bell(n, 0.2 + i * 0.24, 0.9, 0.035))
  },
  // A bright day, with a bird or two.
  morning() {
    breath(900, 0, 2, 0.045, { to: 1500, attack: 0.7 })
    ;[0.3, 0.42, 1.1, 1.2, 1.3].forEach((t, i) => tone(2500 + (i % 2) * 420, t, 0.09, 0.02, { to: 3100 - (i % 2) * 300, attack: 0.01 }))
    ;[2, 5].forEach((n, i) => bell(n, 0.7 + i * 0.2, 0.7, 0.03))
  },
  // A band warming up behind the crowd.
  stage() {
    breath(700, 0, 2.4, 0.05, { to: 1200, attack: 0.6 })
    ;[0.2, 0.7, 1.2, 1.7].forEach((t) => tone(120, t, 0.22, 0.16, { to: 48, attack: 0.002 }))
    ;[0.45, 0.95, 1.45, 1.95].forEach((t) => breath(6500, t, 0.05, 0.04, { attack: 0.001 }))
    ;[0, 2, 3, 5].forEach((n, i) => tone(note(n - 5), 0.2 + i * 0.5, 0.45, 0.04, { type: 'triangle', attack: 0.01 }))
  },
  // Two wooden sticks in the salsa rhythm, and a few notes over them.
  salsa() {
    ;[0, 0.3, 0.6, 1, 1.2].forEach((t) => tone(2300, 0.15 + t * 1.2, 0.06, 0.1, { to: 2100, type: 'triangle', attack: 0.001 }))
    ;[0.15, 0.51, 0.87, 1.23, 1.59, 1.95].forEach((t) => breath(5200, t, 0.06, 0.035, { attack: 0.004 }))
    ;[0, 3, 5, 3, 7].forEach((n, i) => tone(note(n - 5), 0.15 + i * 0.36, 0.3, 0.05, { type: 'triangle', attack: 0.006 }))
  },
  // One press photographer.
  shutter() {
    click(1700, 0, 0.07)
    click(1100, 0.05, 0.06)
  },
  tick: () => click(880, 0, 0.14),
  up: () => [5, 3].forEach((n, i) => bell(n, i * 0.18, 0.6, 0.1)),
  flip: () => breath(700, 0, 0.32, 0.18, { to: 2600, attack: 0.08 }),
  win() {
    ;[0, 2, 3, 5, 7].forEach((n, i) => bell(n, i * 0.1, i === 4 ? 1.2 : 0.4, 0.1))
    ;[0, 3, 5].forEach((n) => tone(note(n - 5), 0.45, 1, 0.05, { type: 'triangle', attack: 0.03 }))
  },
  // It ends on an open note: there is more to come.
  near: () => [0, 2, 1, 3].forEach((n, i) => bell(n - 2, i * 0.16, i === 3 ? 0.9 : 0.3, 0.07)),
  level() {
    ;[0, 2, 3, 5, 7, 8, 10].forEach((n, i) => bell(n, i * 0.08, i === 6 ? 1.6 : 0.5, 0.09))
    for (let i = 0; i < 8; i++) tone(note(10 + ((i * 3) % 7)), 0.6 + i * 0.07, 0.3, 0.025)
  },
}

/** Plays a sound by name. wait: seconds from now. */
export function play(name, about = {}, wait = 0) {
  if (!on || !touched) return
  last = performance.now()
  if (wait) return void setTimeout(() => play(name, about), wait * 1000)
  try { if (ready()) SOUNDS[name](about) } catch { /* the game goes on without sound */ }
}
export const isOn = () => on
export function turn(next) {
  on = next
  try { localStorage.setItem(KEY, on ? 'on' : 'off') } catch { /* private mode */ }
  if (on) play('add')
}
// A button without a sound of its own gets the small one.
document.addEventListener('click', (e) => {
  if (!e.target.closest?.('button, summary')) return
  const at = performance.now()
  setTimeout(() => last < at && play('tap'))
}, true)
