// The open closet: drag clothes onto her, or off her, or tap to put them on.
import { play } from './sound.js'
import { CANVAS, fits, ITEMS, RACKS as WOMEN, RACKS_MEN, ROOM } from './catalog.js'
import { drawRoom, itemAt, pieceCanvas, railSize } from './art.js'

const SLIP = 22 // how far a finger may slide in a tap, in pixels
const PLUS = '<path d="M12 5v14M5 12h14"/>'
const ARROW = '<path d="M9 5l7 7-7 7"/>'

/**
 * hooks: lift() a drag began, worn() the outfit, wear(outfit) try one on, keep(id) it was changed
 * for good, lookOf(id), putOn(outfit, id) the outfit with an item added, owned(id), decor(),
 * him() the closet shows menswear, inView(box) no button covers this place, edit(id) a worn piece was tapped, shop(slot, rack) she wants more of these.
 */
export function createClosetRoom({ stage, scene, avatar, layer, racks }, hooks) {
  let rack = 0
  let RACKS = WOMEN
  const page = { rail: 0, shoes: 0 }
  let drawing = 0

  const mine = () => [...ITEMS.values()].filter((it) => fits(it.id, hooks.him()) && hooks.owned(it.id))
  const inSlots = (slots) => mine().filter((it) => slots.includes(it.slot)).map((it) => it.id)
  // A suit hangs together, on a rack of its own.
  const onRack = ({ slots, suit = false }) => mine().filter((it) => slots.includes(it.slot) && !!it.suit === suit).map((it) => it.id)
  // Bags that do not fit on their shelf hang with the extras.
  const spare = () => inSlots(['bag']).slice(ROOM.bags.length)
  // Hats have a rack of their own, with more room for each.
  const hatRack = () => RACKS[rack].slots.includes('hat')
  const hanging = () => (hatRack() ? ROOM.rail.hats : ROOM.rail)
  const railItems = () => [...onRack(RACKS[rack]), ...(RACKS[rack].spare ? spare() : [])]
  const pages = (list, size) => Math.max(1, Math.ceil(list.length / size))

  // Every place in the closet with the item that lives there. The place of a
  // worn item stays empty, so it is clear where it came from.
  function places() {
    const { at } = hanging()
    page.rail = Math.min(page.rail, pages(railItems(), at.length) - 1)
    page.shoes = Math.min(page.shoes, pages(inSlots(['shoes']), ROOM.shoes.length) - 1)
    const rail = railItems().slice(page.rail * at.length, (page.rail + 1) * at.length).map((id, i) => ({ id, rail: at[i] }))
    const shelf = (key, slots, from = 0, boxes = ROOM[key]) => inSlots(slots).slice(from, from + boxes.length).map((id, i) => ({ id, box: boxes[i] }))
    // The shelves show some of the hats, until all of them are on the rail.
    return [...rail, ...shelf('hats', ['hat'], 0, hatRack() ? [] : ROOM.hats.filter(hooks.inView)), ...shelf('bags', ['bag']), ...shelf('shoes', ['shoes'], page.shoes * ROOM.shoes.length)]
  }

  function round(data, label, x, y, icon) {
    const b = document.createElement('button')
    b.type = 'button'
    b.className = 'more'
    Object.assign(b.dataset, data)
    b.setAttribute('aria-label', label)
    b.style.left = `${x}px`
    b.style.top = `${y}px`
    b.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${icon}</svg>`
    return b
  }

  async function render() {
    sides()
    const mine = ++drawing
    const all = places()
    const worn = hooks.worn()
    const pieces = await Promise.all(all.map(async ({ id, rail, box }) => {
      const it = ITEMS.get(id)
      if (worn[it.slot] === id) return null
      let canvas
      const b = document.createElement('button')
      b.type = 'button'
      b.className = 'piece'
      b.dataset.id = id
      b.setAttribute('aria-label', `Put on ${it.name}`)
      let [x, y, w, h] = [0, 0, 0, 0]
      if (rail) {
        canvas = await pieceCanvas(it, hooks.lookOf(id), ...(await railSize(it)))
        if (!canvas) return null
        // A finger-wide strip each, even where clothes overlap.
        const { step } = hanging()
        ;[x, y, w, h] = [rail - step / 2, ROOM.rail.y - 10, step, Math.max(180, canvas.height + ROOM.rail.drop)]
        canvas.style.top = `${ROOM.rail.drop + 10 - canvas.pad}px`
      } else {
        const size = await pieceCanvas(it, hooks.lookOf(id), 1)
        if (!size) return null
        const k = Math.min(box[2] / (size.width - 24), box[3] / (size.height - 24))
        canvas = await pieceCanvas(it, hooks.lookOf(id), k)
        ;[x, y, w, h] = [box[0] - box[2] / 2, box[1] - box[3], box[2], box[3]]
        canvas.style.top = `${h - canvas.height + canvas.pad}px`
      }
      b.append(canvas)
      Object.assign(b.style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` })
      return b
    }))
    if (mine !== drawing) return
    // An empty hanger or shelf offers a trip to the store.
    const hung = all.filter((p) => p.rail).map((p) => p.rail)
    const shod = all.filter((p) => ROOM.shoes.includes(p.box)).length
    const free = hanging().at[hung.length]
    await drawRoom(scene.getContext('2d'), hooks.decor(), free ? [...hung, free] : hung, hooks.him())
    if (mine !== drawing) return
    const focus = document.activeElement?.closest?.('#pieces button')?.dataset
    const extra = []
    const { name, slots } = RACKS[rack]
    if (pages(railItems(), hanging().at.length) > 1) extra.push(round({ more: 'rail' }, `More ${name.toLowerCase()}`, 1384, ROOM.rail.y - 32, ARROW))
    if (free) extra.push(round({ add: slots[0] }, `Add ${name.toLowerCase()} from the store`, free, ROOM.rail.y + 150, PLUS))
    if (pages(inSlots(['shoes']), ROOM.shoes.length) > 1) extra.push(round({ more: 'shoes' }, 'More shoes', 1372, 1328, ARROW))
    if (shod < ROOM.shoes.length) extra.push(round({ add: 'shoes' }, 'Add shoes from the store', ROOM.shoes[shod][0], ROOM.shoes[shod][1] - 95, PLUS))
    layer.replaceChildren(...pieces.filter(Boolean), ...extra)
    if (focus) (layer.querySelector(focus.id ? `[data-id="${focus.id}"]` : focus.more ? `[data-more="${focus.more}"]` : `[data-add="${focus.add}"]`) ?? racks.children[rack]).focus({ preventScroll: true })
    for (const b of racks.children) b.setAttribute('aria-pressed', +b.dataset.i === rack)
  }

  // Other racks when someone from the other side moves in.
  function sides() {
    const now = hooks.him() ? RACKS_MEN : WOMEN
    if (now === RACKS && racks.children.length) return
    RACKS = now
    rack = page.rail = page.shoes = 0
    racks.innerHTML = RACKS.map((r, i) => `<button type="button" data-i="${i}">${r.name}</button>`).join('')
  }
  sides()
  racks.addEventListener('click', (e) => {
    if (!e.target.dataset.i) return
    rack = +e.target.dataset.i
    page.rail = 0
    play('slide')
    render()
  })
  layer.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b) return
    if (b.dataset.add) return hooks.shop(b.dataset.add, RACKS[rack].name)
    if (b.dataset.more) {
      const n = b.dataset.more === 'rail' ? pages(railItems(), hanging().at.length) : pages(inSlots(['shoes']), ROOM.shoes.length)
      page[b.dataset.more] = (page[b.dataset.more] + 1) % n
      play('slide')
      return render()
    }
    // Keyboard and screen reader. Taps are handled when the finger lifts.
    if (e.detail === 0) finishWith(hooks.putOn(hooks.worn(), b.dataset.id), b.dataset.id)
  })

  function finishWith(outfit, id) {
    hooks.wear(outfit)
    hooks.keep(id)
    render()
  }

  // Go to the rack where an item lives, so that it can be seen going back.
  function reveal(id) {
    const { slot } = ITEMS.get(id)
    const r = RACKS.findIndex((q) => onRack(q).includes(id) || (q.spare && spare().includes(id)))
    if (r >= 0) {
      rack = r
      page.rail = Math.floor(railItems().indexOf(id) / hanging().at.length)
    } else if (slot === 'shoes') page.shoes = Math.floor(inSlots(['shoes']).indexOf(id) / ROOM.shoes.length)
  }

  /* ---------- dragging ---------- */

  let drag = null
  const onFigure = (e) => {
    const box = avatar.getBoundingClientRect()
    return [((e.clientX - box.left) / box.width) * CANVAS.w, ((e.clientY - box.top) / box.height) * CANVAS.h]
  }
  const overHer = (e) => {
    const [x, y] = onFigure(e)
    return x > 250 && x < 750 && y > -20 && y < CANVAS.h
  }

  async function lift() {
    const d = drag
    const it = ITEMS.get(d.id)
    d.live = true
    hooks.lift()
    d.source?.classList.add('lifted')
    stage.classList.add('dragging')
    const k = avatar.getBoundingClientRect().width / CANVAS.w
    const canvas = await pieceCanvas(it, hooks.lookOf(d.id), k * Math.min(2, devicePixelRatio), undefined, false)
    if (d !== drag || !canvas) return
    const by = Math.min(2, devicePixelRatio)
    canvas.className = 'ghost'
    Object.assign(canvas.style, { width: `${canvas.width / by}px`, height: `${canvas.height / by}px` })
    stage.append(canvas)
    d.ghost = canvas
    follow(d.last)
  }
  function follow(e) {
    const d = drag
    d.last = e
    const over = overHer(e)
    if (over !== d.over) {
      d.over = over
      // Over her, it is simply on. Away from her, it is off.
      hooks.wear(over ? d.on : d.off)
      d.ghost?.classList.toggle('on', over)
    }
    if (!d.ghost) return
    const box = stage.getBoundingClientRect()
    d.ghost.classList.toggle('on', over)
    // Above the finger, so that it is not hidden by it.
    const up = d.touch ? 0.75 : 0.5
    d.ghost.style.transform = `translate(${e.clientX - box.left - d.ghost.offsetWidth / 2}px, ${e.clientY - box.top - Math.min(d.ghost.offsetHeight * up, d.ghost.offsetHeight / 2 + 60)}px)`
  }
  function drop(commit) {
    const d = drag
    drag = null
    if (!d) return
    d.ghost?.remove()
    d.source?.classList.remove('lifted')
    stage.classList.remove('dragging')
    if (!commit) return void (d.live && hooks.wear(d.before))
    // A finger that slid a little was still a tap.
    if (d.live && Math.hypot(d.last.clientX - d.x, d.last.clientY - d.y) < SLIP) {
      if (!d.source) hooks.wear(d.before)
      d.live = false
    }
    if (!d.live) return d.source ? finishWith(d.on, d.id) : hooks.edit(d.id) // a tap
    const outfit = d.over ? d.on : d.off
    if (!d.over && !d.source) reveal(d.id)
    if (d.over || !d.source) finishWith(outfit, d.id)
  }

  const down = (e) => {
    if (drag || !e.isPrimary || e.button > 0 || e.target.closest('#bar, .more, #top button')) return
    const mine = itemAt(...onFigure(e))
    const source = mine ? null : e.target.closest('.piece')
    const id = mine ?? source?.dataset.id
    if (!id) return
    e.preventDefault()
    const before = { ...hooks.worn() }
    const off = { ...before }
    if (mine) delete off[ITEMS.get(id).slot]
    drag = { id, source, before, off, on: mine ? before : hooks.putOn(before, id), over: !!mine, x: e.clientX, y: e.clientY, pointer: e.pointerId, touch: e.pointerType !== 'mouse', live: false, last: e }
    stage.setPointerCapture(e.pointerId)
  }
  const move = (e) => {
    if (e.pointerId !== drag?.pointer) return
    if (!drag.live) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 7) return
      lift()
    }
    follow(e)
  }

  return {
    render,
    pick: { down, move, up: (e) => e.pointerId === drag?.pointer && drop(true), cancel: () => drop(false) },
    get busy() { return !!drag },
  }
}
