// Small movements of the figure: she breathes, tilts her head, her loose hair
// follows a moment later, she blinks, and she dips a little when something new goes on.
// It only moves the layers that art.js painted. At rest they are the picture itself.
import { CANVAS, FIGURE } from './catalog.js'

export const LOOSE = 450 // hair below this line swings, above it moves with the head
const HAIR_END = 1300
// Blinks in milliseconds: a slow one, a pause, a slow one, a pause, two quick ones, a pause.
// Lids go down faster than they come up again, as real ones do.
const SLOW = { down: 260, shut: 110, up: 380, pause: 3000 }
const QUICK = { down: 90, shut: 40, up: 130, pause: 3000 }
const BLINKS = [SLOW, SLOW, { ...QUICK, pause: 110 }, QUICK]
const calm = matchMedia('(prefers-reduced-motion: reduce)')

const layer = (from, h) => {
  const c = document.createElement('canvas')
  c.width = CANVAS.w
  c.height = h
  c.style.top = `${from}px`
  c.setAttribute('aria-hidden', 'true')
  return c
}
const group = (...inside) => {
  const g = document.createElement('div')
  g.append(...inside)
  return g
}

/** figure: the element that holds the still picture. rest() says when to hold still. */
export function createAlive(figure, rest) {
  // Hair is in two parts, so that the lower one can swing from the line where they meet.
  const [back, head] = [0, 1].map(() => ({ whole: layer(0, HAIR_END), top: layer(0, LOOSE + 2), low: layer(LOOSE, HAIR_END - LOOSE) }))
  const shut = layer(0, LOOSE) // the lids, on their way down
  const [body, bag] = [layer(0, CANVAS.h), layer(0, CANVAS.h)]
  const [backTurns, headTurns] = [back, head].map((l) => group(l.top, l.low))
  headTurns.append(shut)
  const all = group(backTurns, body, headTurns, bag)
  all.className = 'living'
  figure.append(all)
  for (const l of [back, head]) l.low.style.transformOrigin = `0 0`
  all.style.transformOrigin = `${FIGURE.x + FIGURE.w / 2}px ${FIGURE.floor}px`

  const ctx = Object.fromEntries(Object.entries({ hair: back.whole, body, head: head.whole, bag, shut: layer(0, LOOSE) }).map(([k, c]) => [k, c.getContext('2d')]))
  const closed = ctx.shut // the head with its eyes closed
  let him = false
  let lids = null // where they are
  let blink = -1e6 // when the eyes started to close
  let on = false

  // Everything that moves, in degrees and canvas units, with how fast it is going.
  const tilt = { at: 0, to: 0, speed: 0 }
  const swing = { at: 0, speed: 0 }
  const dip = { at: 0, speed: 0 }
  let much = 0 // 0 at rest, 1 when moving freely
  let lidsAt = 0 // when she blinks again
  let which = -1 // of BLINKS
  let next = 0 // when the head turns again
  let last = 0
  let frame = 0
  const spring = (s, to, pull, drag, dt) => {
    s.speed += ((to - s.at) * pull - s.speed * drag) * dt
    s.at += s.speed * dt
  }

  function step(now) {
    frame = 0
    if (calm.matches) return settle()
    const dt = Math.min(0.034, (now - last) / 1000)
    last = now
    const still = rest()
    much += ((still ? 0 : 1) - much) * Math.min(1, dt * (still ? 14 : 3))
    if (still && much < 0.004) much = 0
    if (now > next) {
      // To one side, then the other, now and then back to the middle.
      const far = him ? 1.9 : 2.8
      const side = Math.abs(tilt.to) < 0.4 ? (Math.random() < 0.5 ? -1 : 1) : -Math.sign(tilt.to)
      tilt.to = Math.random() < 0.3 ? 0 : side * far * (0.6 + Math.random() * 0.4)
      next = now + 2200 + Math.random() * 2200
    }
    if (now > lidsAt) {
      if (now - lidsAt > 1000) which = -1 // she has only just begun to move
      which = (which + 1) % BLINKS.length
      const { down, shut: hold, up, pause } = BLINKS[which]
      blink = now
      lidsAt = now + down + hold + up + pause
    }
    spring(tilt, tilt.to, 7, 5, dt)
    // Hair hangs straight down, so it lags behind the tilt and swings past it.
    spring(swing, tilt.at * 0.85 - tilt.speed * 0.25, 26, 4.2, dt)
    spring(dip, 0, 190, 15, dt)
    draw(now)
    if (much || Math.abs(dip.at) > 0.0004 || Math.abs(dip.speed) > 0.01) wake()
    else draw(now)
  }
  function settle() {
    much = dip.at = dip.speed = 0
    draw(0)
  }
  function draw(now) {
    const t = now / 1000
    const breath = Math.sin((t * 2 * Math.PI) / 4.2) * much
    const turn = tilt.at * much
    all.style.transform = `scale(${1 + dip.at * 0.5}, ${1 + breath * 0.0032 - dip.at})`
    const [x, y] = him ? [528, 372] : [490, 455]
    const by = `translate(${turn * (him ? 0.4 : 1.5)}px, ${-breath * 1.6}px) rotate(${turn}deg)`
    for (const g of [backTurns, headTurns]) {
      g.style.transformOrigin = `${x}px ${y}px`
      g.style.transform = by
    }
    const since = now - blink
    const { down, shut: hold, up } = BLINKS[Math.max(0, which)]
    lower(lids && much > 0.5 && !calm.matches ? (since < down ? since / down : 1 - (since - down - hold) / up) : 0)
    const drift = Math.sin(t * 1.3) * 0.5 * much
    head.low.style.transform = `skewX(${swing.at * much + drift}deg)`
    back.low.style.transform = `skewX(${swing.at * much * 0.8 + drift}deg)`
  }
  // The lids come down over the eyes, and the lashes with them. far: 0 open, 1 closed.
  function lower(far) {
    const f = Math.min(1, Math.max(0, far))
    shut.style.opacity = f ? 1 : 0
    if (!f || f === lids.at) return
    lids.at = f
    const c = shut.getContext('2d')
    const { x, y, w, h, lines, lash, behind, place: p } = lids
    // From where the face was painted to where it is.
    const to = (x, y, w, h) => [x * p.w + p.x, y * p.h + p.y, w * p.w, h * p.h]
    c.clearRect(...to(x - 2, y - 2, w + 4, h + 4))
    const ease = f * f * (3 - 2 * f)
    // Behind glasses they only fade.
    c.globalAlpha = behind || !lines?.length ? ease : 1
    if (f === 1 || c.globalAlpha < 1) c.drawImage(closed.canvas, ...to(x, y, w, h), ...to(x, y, w, h))
    else {
      // One column of pixels at a time, so that nothing shows between them.
      const at = (v) => Math.round((y + v) * p.h + p.y)
      const column = new Map(lines.map((l) => [l.x, l]))
      const [from, end] = [lines[0].x, lines.at(-1).x + 1].map((v) => Math.round((x + v) * p.w + p.x))
      for (let col = from; col < end; col++) {
        const l = column.get(Math.floor((col + 0.5 - p.x) / p.w - x))
        if (!l) continue
        const line = l.from + (l.to - l.from) * ease
        const [top, low] = [at(l.top), at(line)]
        if (low > top) c.drawImage(closed.canvas, col, top, 1, low - top, col, top, 1, low - top)
        c.drawImage(lash, l.x, 0, 1, h, col, at(line - l.to), 1, Math.round(h * p.h))
      }
    }
    c.globalAlpha = 1
  }
  function wake() {
    if (frame || !on || calm.matches || document.hidden) return
    frame = requestAnimationFrame(step)
  }
  document.addEventListener('visibilitychange', () => { last = performance.now(); wake() })
  document.addEventListener('close', () => { last = performance.now(); wake() }, true) // a window
  calm.addEventListener('change', () => (calm.matches ? settle() : wake()))

  return {
    ctx,
    /** Shows what was just painted. eyes: the lids, with their lashes and lines (lashes() in art.js); fresh: something new is on. */
    show({ eyes, isHim, fresh }) {
      shut.getContext('2d').clearRect(0, 0, CANVAS.w, LOOSE)
      lids = eyes
      him = isHim
      on = true
      figure.classList.add('alive')
      for (const l of [back, head]) for (const [c, y] of [[l.top, 0], [l.low, LOOSE]]) {
        const to = c.getContext('2d')
        to.clearRect(0, 0, c.width, c.height)
        to.drawImage(l.whole, 0, -y)
      }
      if (fresh && !rest() && !calm.matches) dip.speed = 0.5
      if (!frame) last = performance.now()
      wake()
    },
    /** Call when rest() may have changed. */
    wake() {
      if (!frame) last = performance.now()
      wake()
    },
  }
}
