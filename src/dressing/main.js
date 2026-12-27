import '@fontsource-variable/instrument-sans'
import './style.css'
import { CANVAS, CHARACTERS, CLOSET, CONFLICTS, FABRICS, FIGURE, ITEMS, PRINTS, RAIL_ORDER, ROOM, STARTER } from './catalog.js'
import { drawAvatar, drawFace, drawThumb, itemAt, itemBox } from './art.js'
import { colorName, css } from './color.js'
import { createArc } from './arc.js'
import { createPalette } from './palette.js'
import { createClosetRoom } from './closet-room.js'
import { createDeck } from './deck.js'
import { cleanLook, defaultLook, makeCard } from './cards.js'

const $ = (id) => document.getElementById(id)
const [room, stage, avatar, rail, cast, closet, grip, tabs, chips, grid, editor, tip] =
  ['room', 'stage', 'avatar', 'rail', 'cast', 'closet', 'grip', 'tabs', 'chips', 'grid', 'editor', 'tip'].map($)

/* ---------- state: character and outfit only, kept in this browser ---------- */

const KEY = 'dressing-room-v1'
const state = { who: CHARACTERS[0].id, worn: {}, looks: {}, tipSeen: false, swiped: false, dragged: false }
let tab = 0
let group = null // null = all
let editing = null // item id
let mode = 'color' // or 'print'
let opener = null // what to focus again when the panel closes

const lookOf = (id) => ({ ...defaultLook(id), ...state.looks[id] })
const isWorn = (id) => state.worn[ITEMS.get(id).slot] === id

function restore() {
  let saved = null
  try { saved = JSON.parse(localStorage.getItem(KEY)) } catch { /* private mode or damaged data */ }
  if (!saved?.worn) {
    for (const id of STARTER) state.worn[ITEMS.get(id).slot] = id
    return
  }
  // Keep only what the catalog still knows.
  for (const id of Object.values(saved.worn)) if (ITEMS.has(id)) state.worn[ITEMS.get(id).slot] = id
  for (const [id, look] of Object.entries(saved.looks ?? {})) {
    const clean = cleanLook(id, look)
    if (clean) state.looks[id] = clean
  }
  if (CHARACTERS.some((c) => c.id === saved.who)) state.who = saved.who
  state.tipSeen = !!saved.tipSeen
  state.swiped = !!saved.swiped
  state.dragged = !!saved.dragged
}
let saveTimer
function save() {
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* playing without saving is fine */ }
  }, 150)
}

/* ---------- camera ---------- */

let shot = 0
let finale = false // showing the finished look
async function aim() {
  const mine = ++shot
  if (finale) return aimAtRoom()
  const id = editing
  const box = id ? await itemBox(ITEMS.get(id), state.who) : null
  if (mine !== shot) return
  const W = room.clientWidth
  const H = room.clientHeight
  // The sheet may still be sliding, so use where it will end up.
  const bottom = id ? H - editor.offsetHeight + 14 : H * (closet.classList.contains('tall') ? 0.24 : 0.55)
  // Leave the rail clear when zoomed in; stay centred when showing everything.
  const view = id ? { x: 92, y: 52, w: W - 104, h: bottom - 60 } : { x: 0, y: 48, w: W, h: bottom - 58 }
  const t = box ?? FIGURE
  const full = Math.min(view.w / FIGURE.w, view.h / FIGURE.h)
  const k = id ? Math.min(view.w / (t.w * 1.12), view.h / (t.h * 1.12), full * 4, 1.4) : full
  const x = view.x + view.w / 2 - (t.x + t.w / 2) * k
  const y = view.y + view.h / 2 - (t.y + t.h / 2) * k
  avatar.style.transform = `translate(${x}px, ${y}px) scale(${k})`
}

// A wider view of the figure in the room, which must fill the screen above the bar.
function aimAtRoom() {
  const [W, H] = [room.clientWidth, room.clientHeight - $('bar').offsetHeight + 2]
  const k = Math.max(((H - 40) * 0.92) / (FIGURE.h * ROOM.scale), W / ROOM.w, H / ROOM.h)
  const feet = ROOM.origin.y + (FIGURE.floor + 10) * ROOM.scale
  const x = W / 2 - (ROOM.w / 2) * k
  const y = Math.min(0, Math.max(H - ROOM.h * k, H - 12 - feet * k))
  $('pieces').style.setProperty('--unit', 1 / k)
  $('scene').style.transform = $('pieces').style.transform = `translate(${x}px, ${y}px) scale(${k})`
  avatar.style.transform = `translate(${x + ROOM.origin.x * k}px, ${y + ROOM.origin.y * k}px) scale(${k * ROOM.scale})`
}

/* ---------- drawing the screen ---------- */

const PENCIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19l1-4.2L16.2 4.6a1.6 1.6 0 0 1 2.3 0l.9.9a1.6 1.6 0 0 1 0 2.3L9.2 18Z"/><path d="M14.4 6.4l3.2 3.2"/></svg>'

function paintAvatar() {
  const names = RAIL_ORDER.filter((s) => state.worn[s]).map((s) => ITEMS.get(state.worn[s]).name)
  avatar.setAttribute('aria-label', names.length ? `Avatar wearing ${names.join(', ')}` : 'Avatar in a plain base layer')
  return drawAvatar(avatar, state.who, state.worn, lookOf)
}

function renderRail() {
  const ids = RAIL_ORDER.map((s) => state.worn[s]).filter(Boolean)
  rail.replaceChildren(...ids.map((id) => {
    const it = ITEMS.get(id)
    // Reuse the row so its picture does not blink.
    const old = rail.querySelector(`[data-id="${id}"]`)?.parentElement
    const li = old ?? document.createElement('li')
    if (!old) li.innerHTML = `<button type="button" data-id="${id}" aria-label="Edit ${it.name}"><span class="pic"><canvas width="156" height="156"></canvas></span><span class="name">${it.name}</span></button>`
    li.firstChild.classList.toggle('on', id === editing)
    drawThumb(li.querySelector('canvas'), it, lookOf(id))
    return li
  }))
}

function renderTabs() {
  tabs.innerHTML = CLOSET.map((c, i) => `<button type="button" role="tab" id="tab-${i}" aria-controls="grid" aria-selected="${i === tab}" tabindex="${i === tab ? 0 : -1}" data-i="${i}">${c.name}</button>`).join('')
  grid.setAttribute('aria-labelledby', `tab-${tab}`)
}
function renderChips() {
  chips.innerHTML = [null, ...CLOSET[tab].groups.map((g) => g.name)]
    .map((n) => `<button type="button" class="chip" aria-pressed="${n === group}" data-group="${n ?? ''}">${n ?? 'All'}</button>`).join('')
}
function renderGrid() {
  const items = CLOSET[tab].groups.filter((g) => !group || g.name === group).flatMap((g) => g.items)
  grid.innerHTML = items.map((it) => `<button type="button" class="tile" data-id="${it.id}"><span class="pic"><canvas width="300" height="300"></canvas><i class="edit">${PENCIL}</i></span><span class="name">${it.name}</span></button>`).join('')
  grid.scrollTop = 0
  markTiles()
  for (const tile of grid.children) drawThumb(tile.querySelector('canvas'), ITEMS.get(tile.dataset.id), lookOf(tile.dataset.id))
}
function markTiles() {
  for (const tile of grid.children) {
    const on = isWorn(tile.dataset.id)
    const { name } = ITEMS.get(tile.dataset.id)
    tile.classList.toggle('on', on)
    tile.setAttribute('aria-pressed', on)
    tile.setAttribute('aria-label', on ? `${name}, wearing. Edit` : `Put on ${name}`)
  }
}
function renderCast() {
  cast.innerHTML = CHARACTERS.map((c) => `<button type="button" data-who="${c.id}" aria-label="${c.look}"><canvas width="132" height="132"></canvas></button>`).join('')
  for (const b of cast.children) drawFace(b.firstChild, b.dataset.who)
  markCast()
}
const markCast = () => { for (const b of cast.children) b.setAttribute('aria-pressed', b.dataset.who === state.who) }
const say = (text) => { $('say').textContent = text }

/* ---------- dressing ---------- */

// An outfit with one more item, less whatever that replaces.
function withItem(worn, id) {
  const { slot } = ITEMS.get(id)
  const next = { ...worn, [slot]: id }
  for (const other of CONFLICTS[slot] ?? []) delete next[other]
  return next
}
function putOn(id, teach = true) {
  const it = ITEMS.get(id)
  state.worn = withItem(state.worn, id)
  changed()
  say(`${it.name} on`)
  rail.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest' })
  if (teach && !state.tipSeen) showTip(id)
}
function changed() {
  paintAvatar()
  renderRail()
  markTiles()
  save()
}

function become(who) {
  state.who = who
  markCast()
  paintAvatar()
  save()
  say(CHARACTERS.find((c) => c.id === who).look)
}

/* ---------- swipe the figure to mix and match ---------- */

// Swiping changes whatever was touched: the character by the head, otherwise
// the garment under the finger, or the usual one for that height.
function flick(y, id, by) {
  hideTip(false)
  state.swiped = true
  if (y < FIGURE.chin) {
    const i = CHARACTERS.findIndex((c) => c.id === state.who)
    return become(CHARACTERS[(i + by + CHARACTERS.length) % CHARACTERS.length].id)
  }
  const slot = id ? ITEMS.get(id).slot : y < FIGURE.waist ? 'top' : y < FIGURE.ankle ? 'bottom' : 'shoes'
  const all = [...ITEMS.values()].filter((it) => it.slot === slot).map((it) => it.id)
  const at = all.indexOf(state.worn[slot])
  putOn(all[at < 0 ? 0 : (at + by + all.length) % all.length], false)
}

/* ---------- first-time tips ---------- */

function showTip(id) {
  const thumb = rail.querySelector(`[data-id="${id}"] .pic`)
  if (!thumb) return
  tip.className = ''
  tip.textContent = 'Tap it to change its color.'
  tip.hidden = false
  const a = room.getBoundingClientRect()
  const b = thumb.getBoundingClientRect()
  tip.style.left = `${b.right - a.left + 12}px`
  tip.style.top = `${b.top - a.top + b.height / 2}px`
}
function showSwipeTip() {
  tip.className = 'low'
  tip.textContent = 'Swipe the figure to mix and match.'
  tip.hidden = false
  tip.style.left = '50%'
  tip.style.top = 'calc(55% - 52px)'
}
function showDragTip() {
  tip.className = 'low'
  tip.textContent = 'Drag clothes onto her, or tap them.'
  tip.hidden = false
  tip.style.left = '50%'
  tip.style.top = 'calc(100% - 146px)'
}
function hideTip(learned) {
  tip.hidden = true
  if (learned && !state.tipSeen && tip.className !== 'low') {
    state.tipSeen = true
    save()
  }
}

/* ---------- edit panel ---------- */

const palette = createPalette($('palette'), (color) => restyle({ color }))
const fabrics = createArc($('fabrics'), { onPick: (i) => restyle({ fabric: ITEMS.get(editing).fabrics[i] }) })
$('prints').innerHTML = Object.entries(PRINTS).map(([id, p]) => `<button type="button" data-print="${id}"><i style="${id === 'plain' ? '' : `background-image:url(${import.meta.env.BASE_URL}wardrobe/prints/${id}.png)`}"></i><span>${p.name}</span></button>`).join('')
const SHADES = ['lightest', 'light', 'medium', 'dark', 'darkest']
// The shade slider rides a shallow arc: height of the curve at 0..1 across.
const arcY = (t) => 12 + 22 * (2 * t - 1) ** 2
for (const p of room.querySelectorAll('#shade-arc path')) p.setAttribute('d', `M14 ${arcY(0)}Q110 ${2 * arcY(0.5) - arcY(0)} 206 ${arcY(1)}`)
const shade = $('shade')

function restyle(patch) {
  if (!editing) return
  state.looks[editing] = { ...lookOf(editing), ...patch }
  refreshEditor()
  queuePaint()
  save()
}
let queued = false
function queuePaint() {
  if (queued) return
  queued = true
  requestAnimationFrame(async () => {
    await paintAvatar()
    queued = false
    // Catch anything that changed while the figure was being drawn.
    const id = editing
    if (id) for (const c of room.querySelectorAll(`[data-id="${id}"] canvas`)) drawThumb(c, ITEMS.get(id), lookOf(id))
    if (id && painted !== JSON.stringify(state.looks[id])) {
      painted = JSON.stringify(state.looks[id])
      queuePaint()
    }
  })
}
let painted = ''

function refreshEditor() {
  const it = ITEMS.get(editing)
  const look = lookOf(editing)
  $('ed-name').textContent = it.name
  const show = it.printable ? mode : 'color'
  $('ed-color').textContent = colorName(look.color)
  $('ed-color').hidden = show !== 'color'
  palette.set(look.color, look.shade)
  $('palette').hidden = show !== 'color'
  $('prints').hidden = show !== 'print'
  $('modes').hidden = !it.printable
  for (const b of $('modes').children) b.setAttribute('aria-pressed', b.dataset.mode === show)
  // Print samples sit on the garment's own color.
  $('prints').style.setProperty('--cloth', css(look.color, look.shade))
  for (const b of $('prints').children) b.setAttribute('aria-pressed', b.dataset.print === look.print)
  shade.value = look.shade
  const word = SHADES[Math.min(4, Math.floor(look.shade / 20))]
  shade.setAttribute('aria-valuetext', word)
  $('shade-name').textContent = word
  $('shades').innerHTML = [0, 20, 40, 60, 80, 100].map((s) => `<stop offset="${s}%" stop-color="${css(look.color, s)}"/>`).join('')
  const knob = room.querySelector('#shade-arc circle')
  knob.setAttribute('cx', 14 + 1.92 * look.shade)
  knob.setAttribute('cy', arcY(look.shade / 100))
  $('tuck').hidden = !it.tuck
  for (const b of $('tuck').children) {
    b.setAttribute('aria-pressed', look.over === (b.dataset.over === '1'))
    b.disabled = !state.worn.bottom
  }
}

function openEditor(id, from) {
  hideTip(true)
  if (!editing) opener = from
  editing = id
  $('fabrics').innerHTML = ITEMS.get(id).fabrics.map((f) => `<span class="pill" data-name="${FABRICS[f].name}">${FABRICS[f].name}</span>`).join('')
  layoutArcs()
  refreshEditor()
  fabrics.set(ITEMS.get(id).fabrics.indexOf(lookOf(id).fabric))
  room.classList.add('editing')
  editor.inert = false
  closet.inert = true
  for (const b of rail.querySelectorAll('button')) b.classList.toggle('on', b.dataset.id === id)
  rail.querySelector('.on')?.scrollIntoView({ block: 'nearest' })
  $('ed-name').focus({ preventScroll: true })
  aim()
}
function closeEditor() {
  if (!editing) return
  const id = editing
  editing = null
  room.classList.remove('editing')
  editor.inert = true
  closet.inert = false
  for (const b of rail.querySelectorAll('.on')) b.classList.remove('on')
  const back = opener?.isConnected ? opener : room.querySelector(`[data-id="${id}"]`)
  ;(back ?? tabs.children[tab]).focus({ preventScroll: true })
  opener = null
  aim()
}

function layoutArcs() {
  const W = room.clientWidth
  const R = Math.round(W * 0.95)
  editor.style.setProperty('--R', `${R}px`)
  fabrics.layout({ radius: R - 32, top: 32, space: 10 })
}

/* ---------- finish look: the stage opens like a pair of closet doors ---------- */

let act = 0
async function finish() {
  const mine = ++act
  closeEditor()
  hideTip(false)
  finale = true
  room.classList.add('finishing')
  for (const el of [rail, cast, closet, $('finish')]) el.inert = true
  $('bar').inert = $('pieces').inert = false
  aim()
  // Paint the closet while the doors draw themselves in.
  const painted = closetRoom.render()
  await Promise.all([painted, new Promise((done) => setTimeout(done, 550))])
  if (mine !== act) return
  room.classList.add('finished')
  $('keep').focus({ preventScroll: true })
  if (!state.dragged) setTimeout(() => mine === act && !state.dragged && !deck.open && showDragTip(), 1100)
  say(`Look finished. ${avatar.getAttribute('aria-label')} in the closet`)
}
function backToDressing() {
  if (!finale) return
  act++
  closetRoom.pick.cancel()
  hideTip(false)
  finale = false
  $('bar').inert = $('pieces').inert = true
  room.classList.remove('finishing', 'finished')
  for (const el of [rail, cast, closet, $('finish')]) el.inert = false
  $('finish').focus({ preventScroll: true })
  aim()
}

const closetRoom = createClosetRoom({ stage, scene: $('scene'), avatar, layer: $('pieces'), racks: $('racks') }, {
  worn: () => state.worn,
  lookOf,
  putOn: withItem,
  lift: () => hideTip(false),
  wear(worn) {
    state.worn = worn
    paintAvatar()
  },
  keep(id) {
    state.dragged = true
    hideTip(false)
    changed()
    say(`${ITEMS.get(id).name} ${isWorn(id) ? 'on' : 'off'}`)
  },
})

/* ---------- cards ---------- */

const deck = createDeck($('deck'), {
  wear(card) {
    state.who = card.who
    state.worn = { ...card.worn }
    Object.assign(state.looks, structuredClone(card.looks))
    markCast()
    renderGrid()
    changed()
    if (finale) closetRoom.render()
    say('Wearing the look from this card')
  },
  count(n) {
    $('cards-open').textContent = n ? `Cards ${n}` : 'Cards'
  },
})
$('cards-open').addEventListener('click', () => { hideTip(false); deck.list() })
$('keep').addEventListener('click', () => {
  hideTip(false)
  if (!Object.keys(state.worn).length) return say('Put something on her first')
  deck.keep(makeCard(state.who, state.worn, lookOf))
})

/* ---------- events ---------- */

$('finish').addEventListener('click', finish)
$('restyle').addEventListener('click', backToDressing)

grid.addEventListener('click', (e) => {
  const tile = e.target.closest('.tile')
  if (!tile) return
  isWorn(tile.dataset.id) ? openEditor(tile.dataset.id, tile) : putOn(tile.dataset.id)
})
rail.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (b) openEditor(b.dataset.id, b)
})
rail.addEventListener('scroll', () => hideTip(false))
cast.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (b) become(b.dataset.who)
})
const onFigure = (e) => {
  const box = avatar.getBoundingClientRect()
  return [((e.clientX - box.left) / box.width) * CANVAS.w, ((e.clientY - box.top) / box.height) * CANVAS.h]
}
let swipe = null
let swiped = false
stage.addEventListener('pointerdown', (e) => {
  swiped = false
  if (finale) return room.classList.contains('finished') && closetRoom.pick.down(e)
  swipe = e.target.closest('#rail, #cast, button') || editing || finale ? null : { x: e.clientX, y: e.clientY }
})
stage.addEventListener('pointermove', (e) => {
  if (finale) return closetRoom.pick.move(e)
  if (!swipe) return
  const [dx, dy] = [e.clientX - swipe.x, e.clientY - swipe.y]
  if (Math.abs(dx) < 36 || Math.abs(dx) < Math.abs(dy) * 1.4) return
  const [x, y] = onFigure({ clientX: swipe.x, clientY: swipe.y })
  swipe = null
  swiped = true
  flick(y, itemAt(x, y), dx < 0 ? 1 : -1)
})
for (const type of ['pointerup', 'pointercancel']) stage.addEventListener(type, (e) => {
  swipe = null
  type === 'pointerup' ? closetRoom.pick.up(e) : closetRoom.pick.cancel()
})
stage.addEventListener('click', (e) => {
  if (e.target.closest('#rail, #cast, button') || swiped || finale) return
  const id = itemAt(...onFigure(e))
  id ? openEditor(id, null) : closeEditor()
})
tip.addEventListener('click', () => hideTip(true))

function chooseTab(i) {
  tab = i
  group = null
  renderTabs()
  renderChips()
  renderGrid()
  tabs.children[i].scrollIntoView({ block: 'nearest', inline: 'center' })
}
tabs.addEventListener('click', (e) => e.target.dataset.i && chooseTab(+e.target.dataset.i))
tabs.addEventListener('keydown', (e) => {
  const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
  if (!by) return
  chooseTab((tab + by + CLOSET.length) % CLOSET.length)
  tabs.children[tab].focus()
})
chips.addEventListener('click', (e) => {
  const chip = e.target.closest('.chip')
  if (!chip) return
  group = chip.dataset.group || null
  for (const c of chips.children) c.setAttribute('aria-pressed', c === chip)
  renderGrid()
})

$('modes').addEventListener('click', (e) => {
  if (!e.target.dataset.mode) return
  mode = e.target.dataset.mode
  refreshEditor()
})
$('prints').addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (b) restyle({ print: b.dataset.print })
})
shade.addEventListener('input', () => restyle({ shade: +shade.value }))
$('tuck').addEventListener('click', (e) => e.target.dataset.over && restyle({ over: e.target.dataset.over === '1' }))
$('done').addEventListener('click', closeEditor)
$('off').addEventListener('click', () => {
  const it = ITEMS.get(editing)
  delete state.worn[it.slot]
  closeEditor()
  changed()
  say(`${it.name} off`)
})
addEventListener('keydown', (e) => e.key === 'Escape' && !deck.open && (finale ? backToDressing() : closeEditor()))

// The closet opens taller by tapping or dragging its handle.
function stretch(tall) {
  closet.classList.toggle('tall', tall)
  $('finish').hidden = tall
  grip.setAttribute('aria-expanded', tall)
  grip.setAttribute('aria-label', tall ? 'Shrink closet' : 'Expand closet')
  hideTip(false)
  aim()
}
let pull = null
let pulled = false
grip.addEventListener('pointerdown', (e) => {
  pull = e.clientY
  pulled = false
  grip.setPointerCapture(e.pointerId)
})
grip.addEventListener('pointermove', (e) => {
  if (pull === null || Math.abs(e.clientY - pull) < 24) return
  stretch(e.clientY < pull)
  pull = null
  pulled = true
})
grip.addEventListener('pointercancel', () => { pull = null })
grip.addEventListener('click', () => {
  pull = null
  if (!pulled) stretch(!closet.classList.contains('tall'))
  pulled = false
})

/* ---------- start ---------- */

let settled = false
const resized = new ResizeObserver(() => {
  layoutArcs()
  if (settled) hideTip(false)
  settled = true
  aim()
})

restore()
renderTabs()
renderChips()
renderGrid()
renderRail()
renderCast()
resized.observe(room)
paintAvatar().then(() => room.classList.add('ready'))
if (!state.swiped) showSwipeTip()
$('bar').inert = $('pieces').inert = true
