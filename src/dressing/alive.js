// Small movements of the figure: she breathes, tilts her head, her loose hair
// follows a moment later, she blinks, and she dips a little when something new goes on.
// It only moves the layers that art.js painted. At rest they are the picture itself.
import { CANVAS, FIGURE } from './catalog.js'

export const LOOSE = 450 // hair below this line swings, above it moves with the head
const HAIR_END = 1300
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
  const shut = layer(0, LOOSE) // the head with its eyes closed
  const [body, bag] = [layer(0, CANVAS.h), layer(0, CANVAS.h)]
  const [backTurns, headTurns] = [back, head].map((l) => group(l.top, l.low))
  headTurns.append(shut)
  const all = group(backTurns, body, headTurns, bag)
  all.className = 'living'
  figure.append(all)
  for (const l of [back, head]) l.low.style.transformOrigin = `0 0`
  all.style.transformOrigin = `${FIGURE.x + FIGURE.w / 2}px ${FIGURE.floor}px`

  const ctx = Object.fromEntries(Object.entries({ hair: back.whole, body, head: head.whole, bag, shut }).map(([k, c]) => [k, c.getContext('2d')]))
  let him = false
  let blinks = false
  let blink = 0 // when the eyes started to close
  let on = false

  // Everything that moves, in degrees and canvas units, with how fast it is going.
  const tilt = { at: 0, to: 0, speed: 0 }
  const swing = { at: 0, speed: 0 }
  const dip = { at: 0, speed: 0 }
  let much = 0 // 0 at rest, 1 when moving freely
  let lidsAt = 0 // when she blinks again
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
    if (now > blink + 400 && now > lidsAt) {
      blink = now
      // Now and then twice in a row.
      lidsAt = now + (Math.random() < 0.15 ? 420 : 2400 + Math.random() * 3200)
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
    // Eyes close fast, stay closed for a moment and open a little slower.
    const since = now - blink
    const closed = since < 60 ? since / 60 : since < 130 ? 1 : 1 - (since - 130) / 110
    shut.style.opacity = blinks && much > 0.5 && !calm.matches ? Math.min(1, Math.max(0, closed)) : 0
    const drift = Math.sin(t * 1.3) * 0.5 * much
    head.low.style.transform = `skewX(${swing.at * much + drift}deg)`
    back.low.style.transform = `skewX(${swing.at * much * 0.8 + drift}deg)`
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
    /** Shows what was just painted. moves: whether this one can move; fresh: something new is on. */
    show({ moves, blinks: can, isHim, fresh }) {
      blinks = can
      him = isHim
      on = moves
      figure.classList.toggle('alive', moves)
      if (!moves) return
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
