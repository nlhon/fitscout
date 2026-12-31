// A challenge played out in its place: everyone arrives, the cards slide in and the
// scores count up one mark at a time, and then the place reacts. A tap goes on to the
// next part, and Skip to the result. It says nothing about the outcome before the end.
import { createAlive } from './alive.js'
import { drawActor, drawParts, makeCanvas, scenePicture } from './art.js'
import { CANVAS } from './catalog.js'
import { picture } from './cards.js'
import { PLACE, SCENES } from './scenes.js'
import { play as hear } from './sound.js'
import { createRunway, poseAt } from './walk.js'

const SIZE = 0.56 // how large the figure's canvas is up front
const STRIDE = 78 // how far a foot goes ahead, in the units of the figure's canvas
const BEAT = 780 // milliseconds for each mark
const calm = matchMedia('(prefers-reduced-motion: reduce)')
const smooth = (t) => t * t * (3 - 2 * t)
const mix = (a, b, t) => a + (b - a) * t

/** Whether this challenge has a scene that can be shown. */
export const hasScene = (id) => Object.hasOwn(SCENES, id) && !calm.matches
/** Gets the picture early, so that nobody waits for it later. */
export const readyScene = (id) => { if (hasScene(id)) scenePicture(SCENES[id].file) }

/** ui: div, text, strong, button and face from deck.js. */
export function createScenes(dialog, { div, text, strong, button, face }) {
  let on = null // the scene that is running
  let lead = null // the one figure that breathes, blinks and tilts its head
  let runway // draws people while they walk; null where that cannot be done
  dialog.addEventListener('cancel', (e) => { if (on) { e.preventDefault(); on.skip() } })
  dialog.addEventListener('close', () => on?.skip())

  function leading() {
    if (lead) return lead
    const el = div('body')
    lead = { el, busy: false }
    lead.living = createAlive(el, () => !lead.busy)
    return lead
  }

  /**
   * Opens the place for a challenge and hands it to run(scene). Resolves when that is
   * done or skipped, and always: without its picture there is simply no scene.
   */
  async function open(id, run) {
    const spec = SCENES[id]
    const floor = div('floor')
    const place = div('place', floor)
    const dim = div('dim')
    const cards = div('scene-cards')
    const bar = div('scene-bar')
    const skip = button('Skip', () => scene.skip(), 'scene-skip')
    const root = div('scene', place, dim, cards, bar, skip)
    const actors = []
    if (runway === undefined || runway?.lost) runway = createRunway(Object.assign(makeCanvas(8, 8), { className: 'runway' }))
    let walking = false
    let over = false
    let rush = false
    let since = performance.now()

    const size = () => {
      const { clientWidth: w, clientHeight: h } = root
      const k = Math.max(w / PLACE.w, h / PLACE.h)
      // The floor always stays in view; what is too much goes at the top and the sides.
      if (runway) {
        const sharp = Math.min(1.7, k * (window.devicePixelRatio || 1))
        Object.assign(runway.canvas, { width: Math.round(PLACE.w * sharp), height: Math.round(PLACE.h * sharp) })
      }
      place.style.transform = `translate(${(w - PLACE.w * k) / 2}px, ${h - PLACE.h * k}px) scale(${k})`
    }
    const scale = (y) => ((y - spec.far) / (spec.near - spec.far)) * SIZE
    /** From now on people are drawn on the runway, until rest(). */
    function onRunway() {
      if (!runway || walking) return
      walking = true
      const draw = () => {
        if (!walking) return
        runway.clear(PLACE)
        for (const a of actors.filter((a) => a.model && !a.el.hidden).sort((a, b) => a.at.y - b.at.y)) {
          const s = scale(a.at.y)
          runway.draw(a.model, poseAt(a.model.g, a.phase, a.much, a.stride, a.pose), [a.at.x - 500 * s, a.at.y - a.foot * s, s], a)
        }
        if (!over) requestAnimationFrame(draw)
      }
      draw()
      runway.canvas.style.opacity = 1
      root.classList.add('walking')
    }
    /** Everyone stands, so the painted figures take over again. */
    async function rest() {
      if (!walking) return
      root.classList.remove('walking')
      await play(170, (t) => { runway.canvas.style.opacity = 1 - t })
      walking = false
      if (lead) lead.busy = true
    }
    /** Runs frame(0 to 1) for this long. A tap jumps to its end. */
    const play = (ms, frame = () => {}) => new Promise((done) => {
      const began = performance.now()
      const step = () => {
        const t = rush || over ? 1 : Math.min(1, (performance.now() - began) / ms)
        frame(t)
        t < 1 ? requestAnimationFrame(step) : done()
      }
      step()
    })
    const noise = (...what) => { if (!rush && !over) hear(...what) }
    const part = () => { rush = false; since = performance.now() }
    const caption = (title, line) => bar.replaceChildren(strong(title), ...(line ? [text(line)] : []))

    function put(actor, to) {
      const { x, y, lift = 0, lean = 0, squash = 0 } = Object.assign(actor.at, { lift: 0, lean: 0, squash: 0 }, to)
      actor.el.style.zIndex = Math.round(y)
      actor.el.style.transform = `translate(${x}px, ${y}px) scale(${scale(y)})`
      actor.body.style.transform = `translate(-500px, ${-actor.foot - lift}px) rotate(${lean}deg) scaleY(${1 - squash})`
      actor.shade.style.opacity = 1 - Math.min(0.6, lift / 260)
    }
    /** Someone in the place, still out of view. first: gets the moving figure. */
    async function bring(card, first) {
      const had = actors.find((a) => a.card === card)
      if (had) return had
      const alive = first ? leading() : null
      const still = makeCanvas(CANVAS.w, CANVAS.h)
      const foot = await drawActor(still, card, card.worn, (it) => card.looks[it], alive?.living)
      const body = alive?.el ?? div('body', still)
      const shade = div('shade')
      const actor = { card, body, shade, foot, el: div('actor', shade, body), at: { x: 470, y: PLACE.h }, phase: 0.05, much: 0, stride: 0, pose: 0, closed: 0, seen: 1 }
      if (runway) actor.model = runway.model(await drawParts(card, card.worn, (it) => card.looks[it]))
      body.style.transformOrigin = `500px ${foot}px`
      actor.el.hidden = true
      actors.push(actor)
      floor.append(actor.el)
      if (alive) { alive.busy = !runway; alive.living.wake() }
      return actor
    }
    /** How far back someone starts to be there in this many steps. */
    const back = (y, steps) => spec.far + 1 / (1 / (y - spec.far) + (steps * 2 * STRIDE * SIZE) / ((spec.near - spec.far) * (y - spec.far)))
    /** Walks to a place on the floor like a model. coming: is walking already. */
    async function stride(actor, to, coming) {
      const from = { ...actor.at }
      const [a, b] = [1 / (from.y - spec.far), 1 / (to.y - spec.far)]
      const room = (spec.near - spec.far) / (2 * SIZE)
      const reach = Math.max(from.y, to.y) - spec.far
      const steps = Math.max(1, Math.round((Math.abs(a - b) * room * reach) / STRIDE), Math.round(Math.abs(to.x - from.x) / 110))
      const ms = steps * actor.model.g.pace * 1000
      const way = a >= b ? 1 : -1 // or backwards
      const began = actor.phase
      actor.el.hidden = false
      let heard = 0
      await play(ms, (t) => {
        const y = spec.far + 1 / mix(a, b, t)
        actor.stride = Math.max(12, Math.min(84, ((y - spec.far) * Math.abs(a - b) * room) / steps))
        actor.phase = began + (way * t * steps) / 2
        actor.much = (coming ? 1 : smooth(Math.min(1, (t * ms) / 300))) * (1 - smooth(Math.max(0, Math.min(1, 1 - ((1 - t) * ms) / 420))))
        if (coming) {
          actor.seen = Math.min(1, (t * ms) / 150)
          // One slow blink on the way.
          const s = t * ms - 1000
          actor.closed = s < 0 ? 0 : s < 260 ? s / 260 : s < 370 ? 1 : Math.max(0, 1 - (s - 370) / 380)
        }
        const n = Math.floor(t * steps)
        if (n > heard) { heard = n; noise('step', { near: t, soft: spec.soft }) }
        put(actor, { x: mix(from.x, to.x, smooth(t)), y })
      })
      Object.assign(actor, { much: 0, closed: 0, seen: 1 })
    }
    /** Puts a hip out, to one side (1) or the other (-1), and holds it. 0 is standing. */
    const strike = async (actor, side, hold = 0) => {
      const [from, to] = [actor.pose, side * (actor.model.him ? 0.5 : 1)]
      await play(420, (t) => { actor.pose = mix(from, to, smooth(t)) })
      if (hold) await play(hold)
    }
    /** The photographers at the sides. */
    async function flashes(ms) {
      if (spec.extra !== 'flash') return
      let next = 0
      await play(ms, (t) => {
        if (t * ms < next || rush || over) return
        next = t * ms + 340 + Math.random() * 260
        const f = document.createElement('i')
        const left = Math.random() < 0.5
        f.className = 'flash'
        f.style.cssText = `left:${left ? 205 + Math.random() * 90 : 650 + Math.random() * 90}px;top:${840 + Math.random() * 130}px`
        floor.append(f)
        f.animate([{ opacity: 0, scale: 0.4 }, { opacity: 1, scale: 1, offset: 0.2 }, { opacity: 0, scale: 0.8 }], 300).finished.then(() => f.remove(), () => {})
        noise('shutter')
      })
    }
    /** The same, for a browser that cannot draw the walk. */
    async function hop(actor, to, ms) {
      const from = { ...actor.at }
      actor.el.hidden = false
      const steps = Math.max(2, Math.round(ms / 330))
      let heard = 0
      await play(ms, (t) => {
        // Even steps, and a soft stop.
        const e = 1 - (1 - t) ** 1.35
        const stride = t * steps * Math.PI
        const n = Math.floor(t * steps)
        if (n > heard && n < steps) { heard = n; noise('step', { near: e, soft: spec.soft }) }
        const soft = Math.min(1, (1 - t) * 4)
        put(actor, { x: mix(from.x, to.x, e), y: mix(from.y, to.y, e), lift: Math.abs(Math.sin(stride)) * 16 * soft, lean: Math.sin(stride) * 1.3 * soft })
      })
    }
    // Side by side, the more people the further back.
    const lineup = (n) => ({ 1: [[470, 1425]], 2: [[300, 1405], [640, 1405]], 3: [[225, 1310], [470, 1370], [718, 1310]], 4: [[212, 1290], [388, 1215], [565, 1290], [738, 1215]] }[n]).map(([x, y]) => ({ x, y }))
    const actorOf = async (card, first) => actors.find((a) => a.card === card) ?? bring(card, first && !actors.some((a) => a.body === lead?.el))

    const scene = {
      spec,
      caption,
      get over() { return over },
      skip() { over = true },
      /** Paints everything there will be to see, so that nothing has to be waited for later. */
      async prepare(cards, first) {
        part()
        const wait = new Promise((done) => setTimeout(done, 5000))
        for (const card of cards) await Promise.race([Promise.all([bring(card, card === first), picture(card)]), wait])
      },
      /** Everyone comes in from the back. */
      async arrive(people, title, line) {
        part()
        caption(title, line)
        const spots = lineup(people.length)
        const all = []
        for (const card of people) all.push(await actorOf(card, people.length === 1))
        if (over) return
        noise(spec.hear ?? 'evening')
        await Promise.all([
          play(2400, (t) => { floor.style.transform = `scale(${mix(1.07, 1, smooth(t))})` }),
          flashes(3600),
          ...all.map(async (a, i) => {
            put(a, { x: mix(470, spots[i].x, 0.6), y: back(spots[i].y, 5) })
            await play(1 + i * 380)
            if (!a.model) return hop(a, spots[i], 2000)
            onRunway()
            await stride(a, spots[i], true)
            await strike(a, i % 2 ? -1 : 1, 450)
            await strike(a, 0)
          }),
        ])
        await rest()
        await play(200)
      },
      /**
       * The cards slide in and the marks are counted. rows: [{ name, card, hidden }],
       * beats: [{ name, points: [one for each row] }], in the order they are told.
       */
      async count(rows, beats) {
        part()
        caption('The scores')
        const sums = rows.map(() => 0)
        const totals = rows.map(() => strong('0'))
        const extras = rows.map(() => text(' ', 'plus'))
        const shown = rows.map(({ card, hidden }) => (hidden ? div('card flip', div('back'), face(card)) : face(card)))
        const sides = rows.map(({ name }, i) => div('side', text(name, 'who'), shown[i], totals[i], extras[i]))
        cards.dataset.n = rows.length
        cards.replaceChildren(...sides)
        noise('flip')
        await play(550, (t) => {
          const e = 1 - (1 - t) ** 3
          dim.style.opacity = e
          sides.forEach((s, i) => { s.style.transform = `translateX(${(1 - e) * (i % 2 ? 130 : -130)}%)` })
        })
        if (rows.some((r) => r.hidden)) {
          noise('flip', {}, 0.1)
          for (const s of shown) s.classList.add('open')
          await play(900)
        }
        for (const [n, { name, points }] of beats.entries()) {
          const last = n === beats.length - 1
          if (last && spec.before) {
            caption(spec.before)
            await play(1100)
          }
          caption(name)
          noise('tick')
          extras.forEach((el, i) => { el.textContent = points[i] < 0 ? `−${-points[i]}` : `+${points[i]}` })
          await play(last ? BEAT * 1.25 : BEAT, (t) => {
            const e = Math.min(1, t * 1.6)
            totals.forEach((el, i) => { el.textContent = Math.round(sums[i] + points[i] * e) })
          })
          points.forEach((p, i) => { sums[i] += p })
        }
        const top = Math.max(...sums)
        totals.forEach((el, i) => el.classList.toggle('best', sums[i] === top))
        extras.forEach((el) => { el.textContent = ' ' })
        if (lead && runway) lead.busy = false // holds still again before the next walk
        await play(550)
      },
      /**
       * How it ends. front: the cards of those up front, all the same size, and behind:
       * everyone else. joy: 0 to 1, how much confetti.
       */
      async react(front, behind, title, line, joy, sound) {
        part()
        const [ahead, others] = [[], []]
        for (const c of front) ahead.push(await actorOf(c, front.length === 1))
        for (const c of behind) others.push(await actorOf(c))
        if (over) return
        caption(title, line)
        noise(sound)
        const spots = lineup(ahead.length)
        if (ahead.length === 1 && others.length === 1) spots[0].x = 395 // room for the other one
        const sides = [{ x: 742, y: 1160 }, { x: 180, y: 1160 }, { x: 600, y: 1090 }]
        const come = (a, to) => {
          const isNew = a.el.hidden
          // Those who were not there yet come in from the back, or else from their side.
          if (isNew) put(a, a.model ? { x: mix(470, to.x, 0.8), y: back(to.y, 3) } : { x: to.x < 470 ? -260 : PLACE.w + 260, y: to.y })
          return a.model ? stride(a, to, isNew) : hop(a, to, 900)
        }
        onRunway()
        if (spec.spot && ahead.length === 1) {
          const light = div('spot')
          light.style.setProperty('--x', `${spots[0].x}px`)
          place.append(light)
        }
        const paper = joy ? confetti(joy) : null
        await Promise.all([
          play(350, (t) => {
            dim.style.opacity = 1 - t
            cards.style.opacity = 1 - t
            cards.style.transform = `translateY(${-t * 40}px)`
          }),
          play(1100, (t) => { if (ahead.length === 1) floor.style.transform = `scale(${mix(1, 1.05, smooth(t))})` }),
          play(3000, (t) => paper?.(t * 3)),
          ...ahead.map(async (a, i) => {
            await come(a, spots[i])
            if (a.model) {
              // One pose for the cameras, and the winner gives them the other side too.
              if (joy || ahead.length === 1) await strike(a, i % 2 ? -1 : 1, 550)
              if (joy === 1) await strike(a, -1, 450)
              return strike(a, 0)
            }
            if (joy < 1) return
            // Two small jumps for joy.
            for (const high of [58, 30]) await play(high * 7, (t) => put(a, { lift: Math.sin(t * Math.PI) * high, squash: t > 0.85 || t < 0.1 ? 0.012 : 0 }))
            put(a, {})
          }),
          ...others.map((a, i) => come(a, sides[i])),
          flashes(2600),
        ])
        await rest()
        await play(300)
      },
    }

    const fall = (many, petals) => Array.from({ length: many }, (_, i) => {
      const flake = document.createElement('i')
      const near = i % 3 === 0 // these are bigger and faster, and in front of everyone
      const d = near ? 9 + Math.random() * 6 : 4 + Math.random() * 5
      const ms = (near ? 7000 : 11000) + Math.random() * 5000
      flake.className = petals ? 'flake petal' : 'flake'
      flake.style.cssText = `left:${Math.random() * PLACE.w}px;top:-24px;width:${d}px;height:${petals ? d * 0.6 : d}px;opacity:${near ? 0.85 : 0.7};z-index:${near ? 6000 : 1};--drift:${Math.random() * 120 - 60}px;animation-duration:${ms}ms;animation-delay:${-Math.random() * ms}ms`
      return flake
    })
    function confetti(joy) {
      const c = Object.assign(makeCanvas(PLACE.w, PLACE.h), { className: 'paper' })
      const ctx = c.getContext('2d')
      place.append(c)
      // Shot up from both sides, then it floats down.
      const bits = Array.from({ length: Math.round(130 * joy) }, (_, i) => {
        const left = i % 2
        const [turn, force] = [0.95 + Math.random() * 0.5, 1150 + Math.random() * 1050]
        return { x: left ? 60 : PLACE.w - 60, y: 1180, vx: Math.cos(turn) * force * (left ? 1 : -1), vy: -Math.sin(turn) * force, w: 9 + Math.random() * 9, h: 14 + Math.random() * 10, spin: 3 + Math.random() * 7, at: Math.random() * 6, wait: Math.random() * 0.25, color: spec.party[i % spec.party.length] }
      })
      return (s) => {
        ctx.clearRect(0, 0, c.width, c.height)
        for (const b of bits) {
          const t = s - b.wait
          if (t <= 0) continue
          // Air slows it down, so it ends up falling at an even speed.
          const slow = (1 - Math.exp(-2.6 * t)) / 2.6
          const [x, y] = [b.x + b.vx * slow + Math.sin(b.at + t * 3) * 16, b.y + b.vy * slow + 330 * (t - slow)]
          ctx.save()
          ctx.globalAlpha = Math.min(1, Math.max(0, (3 - s) * 2))
          ctx.translate(x, y)
          ctx.rotate(b.at + b.spin * t * 0.5)
          ctx.scale(1, Math.cos(b.at + b.spin * t))
          ctx.fillStyle = b.color
          ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h)
          ctx.restore()
        }
      }
    }

    root.addEventListener('click', () => { if (performance.now() - since > 400) rush = true })
    on = scene
    if (!dialog.open) dialog.showModal()
    dialog.append(root)
    dialog.classList.add('on-scene')
    size()
    const watch = new ResizeObserver(size)
    watch.observe(root)
    skip.focus({ preventScroll: true })
    try {
      const picture = await scenePicture(spec.file)
      if (!picture) return
      const wall = makeCanvas(PLACE.w, PLACE.h)
      wall.getContext('2d').drawImage(picture, 0, 0, PLACE.w, PLACE.h)
      if (runway) floor.append(runway.canvas)
      floor.prepend(wall, ...spec.lights.map(([x, y, d, hue], i) => {
        const glow = document.createElement('i')
        glow.style.cssText = `left:${x - d}px;top:${y - d}px;width:${d * 2}px;height:${d * 2}px;animation-delay:${-((i * 0.77) % 3)}s`
        if (hue) {
          glow.className = 'hue'
          glow.style.setProperty('--hue', hue)
        }
        return glow
      }), ...({ snow: fall(54), petals: fall(20, true) }[spec.extra] ?? []))
      root.classList.add('lit')
      await run(scene)
    } catch (err) {
      console.warn(`The scene stopped: ${err.message}`)
    } finally {
      on = null
      over = true
      walking = false
      for (const a of actors) if (a.model && runway) runway.free(a.model)
      if (lead) lead.busy = false
      watch.disconnect()
      dialog.classList.remove('on-scene')
      root.remove()
    }
  }
  return { open, get on() { return !!on } }
}
