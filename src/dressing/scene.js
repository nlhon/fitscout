// A challenge played out in its place: everyone arrives, the cards slide in and the
// scores count up one mark at a time, and then the place reacts. A tap goes on to the
// next part, and Skip to the result. It says nothing about the outcome before the end.
import { createAlive } from './alive.js'
import { drawActor, makeCanvas, scenePicture } from './art.js'
import { CANVAS } from './catalog.js'
import { picture } from './cards.js'
import { PLACE, SCENES } from './scenes.js'
import { play as hear } from './sound.js'

const SIZE = 0.56 // how large the figure's canvas is up front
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
    let over = false
    let rush = false
    let since = performance.now()

    const size = () => {
      const { clientWidth: w, clientHeight: h } = root
      const k = Math.max(w / PLACE.w, h / PLACE.h)
      // The floor always stays in view; what is too much goes at the top and the sides.
      place.style.transform = `translate(${(w - PLACE.w * k) / 2}px, ${h - PLACE.h * k}px) scale(${k})`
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
      const k = (y - spec.far) / (spec.near - spec.far)
      actor.el.style.zIndex = Math.round(y)
      actor.el.style.transform = `translate(${x}px, ${y}px) scale(${k * SIZE})`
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
      const actor = { card, body, shade, foot, el: div('actor', shade, body), at: { x: 470, y: spec.back } }
      body.style.transformOrigin = `500px ${foot}px`
      actor.el.hidden = true
      actors.push(actor)
      floor.append(actor.el)
      if (alive) { alive.busy = true; alive.living.wake() }
      return actor
    }
    /** Walks to a place on the floor. */
    async function walk(actor, to, ms) {
      const from = { ...actor.at }
      actor.el.hidden = false
      const steps = Math.max(2, Math.round(ms / 330))
      let heard = 0
      await play(ms, (t) => {
        // Even steps, and a soft stop.
        const e = 1 - (1 - t) ** 1.35
        const stride = t * steps * Math.PI
        const n = Math.floor(t * steps)
        if (n > heard && n < steps) { heard = n; noise('step', { near: e }) }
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
        noise('evening')
        await Promise.all([
          play(2400, (t) => { floor.style.transform = `scale(${mix(1.07, 1, smooth(t))})` }),
          ...all.map(async (a, i) => {
            put(a, { x: mix(470, spots[i].x, 0.5), y: spec.back })
            await play(1 + i * 380)
            a.el.animate([{ opacity: 0 }, { opacity: 1 }], 350)
            await walk(a, spots[i], 2000)
          }),
        ])
        await play(500)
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
          caption(name)
          noise('tick')
          extras.forEach((el, i) => { el.textContent = points[i] < 0 ? `−${-points[i]}` : `+${points[i]}` })
          const last = n === beats.length - 1
          await play(last ? BEAT * 1.25 : BEAT, (t) => {
            const e = Math.min(1, t * 1.6)
            totals.forEach((el, i) => { el.textContent = Math.round(sums[i] + points[i] * e) })
          })
          points.forEach((p, i) => { sums[i] += p })
        }
        const top = Math.max(...sums)
        totals.forEach((el, i) => el.classList.toggle('best', sums[i] === top))
        extras.forEach((el) => { el.textContent = ' ' })
        await play(550)
      },
      /**
       * How it ends. front: the cards of those up front, all the same size, and behind:
       * everyone else. joy: 0 to 1, how much confetti.
       */
      async react(front, behind, title, line, joy, sound) {
        part()
        const [ahead, rest] = [[], []]
        for (const c of front) ahead.push(await actorOf(c, front.length === 1))
        for (const c of behind) rest.push(await actorOf(c))
        if (over) return
        caption(title, line)
        noise(sound)
        const spots = lineup(ahead.length)
        if (ahead.length === 1 && rest.length === 1) spots[0].x = 395 // room for the other one
        const sides = [{ x: 742, y: 1160 }, { x: 180, y: 1160 }, { x: 600, y: 1090 }]
        const come = (a, to) => {
          // Those who were not there yet come in from their side.
          if (a.el.hidden) put(a, { x: to.x < 470 ? -260 : PLACE.w + 260, y: to.y })
          return walk(a, to, 900)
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
            if (joy < 1) return
            // Two small jumps for joy.
            for (const high of [58, 30]) await play(high * 7, (t) => put(a, { lift: Math.sin(t * Math.PI) * high, squash: t > 0.85 || t < 0.1 ? 0.012 : 0 }))
            put(a, {})
          }),
          ...rest.map((a, i) => come(a, sides[i])),
        ])
      },
    }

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
      floor.prepend(wall, ...spec.lights.map(([x, y, d], i) => {
        const glow = document.createElement('i')
        glow.style.cssText = `left:${x - d}px;top:${y - d}px;width:${d * 2}px;height:${d * 2}px;animation-delay:${-((i * 0.77) % 3)}s`
        return glow
      }))
      root.classList.add('lit')
      await run(scene)
    } catch (err) {
      console.warn(`The scene stopped: ${err.message}`)
    } finally {
      on = null
      if (lead) lead.busy = false
      watch.disconnect()
      dialog.classList.remove('on-scene')
      root.remove()
    }
  }
  return { open, get on() { return !!on } }
}
