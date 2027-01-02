import '@fontsource-variable/instrument-sans'
import './style.css'
import { bodiesOf, bodyOf, CANVAS, CHARACTERS, CLOSET, CLOSET_MEN, CONFLICTS, DECOR, decorParts, EARRINGS, FABRICS, FIGURE, FIRST_CLOSET, FIRST_CLOSET_MEN, FIRST_HATS, fits, HAIR, HAIR_COLORS, HOUSE, isDressed, isHim, ITEMS, NEW_MEN, OUTFITS, ownPair, PRINTS, RAIL_ORDER, ROOM, ROOM_PAINTS, SKINS, STARTER, STARTER_MEN, wornOpen } from './catalog.js'
import * as sound from './sound.js'
import { drawAvatar, drawBody, drawFace, drawOutfit, drawThumb, itemAt, itemBox, plainDecor, warm } from './art.js'
import { createAlive } from './alive.js'
import { colorName, css, potOf } from './color.js'
import { CHALLENGES, heroOf } from './challenges.js'
import { deliver, hasLook, HERO, howOf, isDesigner, isHouse, isOpen, level, LEVELS, lookWorn, named, next, record, tagOf } from './designer.js'
import { createArc } from './arc.js'
import { createPalette } from './palette.js'
import { createClosetRoom } from './closet-room.js'
import { createDeck } from './deck.js'
import { EXTRA } from './twists.js'
import { createMaker } from './photo.js'
import { cleanLook, cleanPerson, decorateCards, defaultLook, makeCard, nameFor } from './cards.js'

const $ = (id) => document.getElementById(id)
const [room, stage, figure, avatar, rail, cast, closet, grip, tabs, chips, grid, editor, sheet, tip] =
  ['room', 'stage', 'figure', 'avatar', 'rail', 'cast', 'closet', 'grip', 'tabs', 'chips', 'grid', 'editor', 'sheet', 'tip'].map($)

/* ---------- state: character, clothes and closet only, kept in this browser ---------- */

const KEY = 'dressing-room-v1'
const GAME = `${KEY}.game`
// other: who is dressed on the other side, women or men, and what they wear.
const state = { ...cleanPerson({}), other: null, worn: {}, looks: {}, owned: [], me: null, meHim: null,  decor: plainDecor(), decorHim: plainDecor(true), tipSeen: false, swiped: false, dragged: false }
// Designer looks first, then one tab for each kind of clothes.
const DEPARTMENTS = [CLOSET, CLOSET_MEN].map((closet) => [{ name: 'Designer', groups: [] }, ...closet])
let TABS = DEPARTMENTS[0]
let tab = 0
let group = null // null = all
let editing = null // item id
let mode = 'color' // or 'print'
let home = true // in the closet, not in the store
let before = {} // what she wore when she came to the store
let kept = null // her own outfit, while a whole look is tried on over it
let parked = null // what was being tried on in the other department: { worn, before, kept, recolored }
let recolored = {} // her own colors, for pieces that a tried-on outfit shows in others
let panel = null // the open sheet: 'me' or 'decor'
let part = DECOR[0].id // the part of the closet being decorated
let opener = null // what to focus again when the panel closes
let game = null // a style challenge being dressed for: { left, last, clock, stash }

const him = () => isHim(state.who)
const lookOf = (id) => ({ ...defaultLook(id), ...state.looks[id] })
const isWorn = (id) => state.worn[ITEMS.get(id).slot] === id
const owns = (id) => state.owned.includes(id)
const own = (ids) => { state.owned = [...new Set([...state.owned, ...ids])] }
const locked = () => Object.values(state.worn).filter((id) => !isOpen(id)) // designer pieces, only tried on
const trying = () => Object.values(state.worn).filter((id) => !owns(id))

// The outfit without things that are only being tried on: what they replaced comes back.
function keptOutfit() {
  if (kept && trying().length) return kept
  let worn = Object.fromEntries(Object.entries(state.worn).filter(([, id]) => owns(id)))
  for (const slot of Object.keys(state.worn)) if (!worn[slot])
    for (const s of [slot, ...(CONFLICTS[slot] ?? [])]) {
      const id = before[s]
      if (id && owns(id) && !worn[s] && !(CONFLICTS[s] ?? []).some((o) => worn[o])) worn = { ...worn, [s]: id }
    }
  return worn
}

function restore() {
  state.hats = state.earrings = true
  state.men = 2 // which of the men's first pieces were given
  const dress = (ids) => Object.fromEntries(ids.map((id) => [ITEMS.get(id).slot, id]))
  state.other = { ...cleanPerson({ who: 'him-curls' }), worn: dress(STARTER_MEN) }
  let saved = null
  try { saved = JSON.parse(localStorage.getItem(KEY)) } catch { /* private mode or damaged data */ }
  if (!saved?.worn) {
    state.worn = dress(STARTER)
    state.owned = [...new Set([...FIRST_CLOSET, ...FIRST_CLOSET_MEN])]
    return
  }
  // Keep only what the catalog still knows.
  const known = (worn, side) => dress(Object.values(worn).filter((id) => ITEMS.has(id) && isOpen(id) && fits(id, side)))
  Object.assign(state, cleanPerson(saved))
  state.worn = known(saved.worn, him())
  const { other } = saved
  if (other?.worn && isHim(other.who) !== him()) state.other = { ...cleanPerson(other), worn: known(other.worn, !him()) }
  else if (him()) state.other = { ...cleanPerson({}), worn: dress(STARTER) }
  for (const [id, look] of Object.entries(saved.looks ?? {})) {
    const clean = cleanLook(id, look)
    if (clean) state.looks[id] = clean
  }
  for (const mine of ['me', 'meHim']) if (saved[mine]?.skin && isHim(saved[mine].who) === (mine === 'meHim')) state[mine] = cleanPerson(saved[mine])
  // Saves from before the store: what she wore or had colored is hers.
  if (Array.isArray(saved.owned)) state.owned = [...new Set(saved.owned.filter((id) => ITEMS.has(id) && isOpen(id)))]
  else state.owned = FIRST_CLOSET
  own(Object.values(state.worn))
  if (!Array.isArray(saved.owned)) own(Object.keys(state.looks))
  for (const decor of ['decor', 'decorHim']) for (const { id, color, options, pick, own: painted } of DECOR) {
    const v = saved[decor]?.[id]
    if (color ? ROOM_PAINTS.includes(v) || (painted && v === 'painted') : options ? Object.hasOwn(options, v ?? '') : pick && (v === 'on' || v === 'off')) state[decor][id] = v
  }
  // Closets from before the hat rack get its first hats, once.
  if (!saved.hats) own(FIRST_HATS)
  // From before earrings came off: she has on the ones she was painted with.
  if (!saved.earrings) {
    own(EARRINGS)
    const she = him() ? state.other : state
    she.worn = { ...ownPair(she.who), ...she.worn }
  }
  // And closets from before the men moved in get theirs.
  if (!saved.men) own(FIRST_CLOSET_MEN)
  else if (saved.men !== 2) own(NEW_MEN)
  own(Object.values(state.other.worn))
  state.tipSeen = !!saved.tipSeen
  state.swiped = !!saved.swiped
  state.dragged = !!saved.dragged
}
let saveTimer
function save() {
  noteStep()
  clearTimeout(saveTimer)
  saveTimer = setTimeout(() => {
    try { localStorage.setItem(KEY, JSON.stringify({ ...state, ...(game ? game.stash : { worn: home ? state.worn : keptOutfit() }) })) } catch { /* playing without saving is fine */ }
    keepGame()
  }, 150)
}

// A challenge that is being played is saved too, with its clock. A phone may close the
// page at any time, and then the player goes on from the same moment.
const FRESH = 3 * 3600e3 // for this long
function keepGame() {
  try {
    if (!game && !deck.partying) return localStorage.removeItem(GAME)
    const { left, cost, change: turn, back } = game ?? {}
    localStorage.setItem(GAME, JSON.stringify({ at: Date.now(), deck: deck.note(), dressing: game && { left, cost, turn, back, guest: room.classList.contains('guest'), person: person(), worn: state.worn, looks: state.looks } }))
  } catch { /* playing without saving is fine */ }
}
function resumeGame() {
  try {
    const saved = JSON.parse(localStorage.getItem(GAME))
    if (!saved || Date.now() - saved.at > FRESH) return localStorage.removeItem(GAME)
    const plan = deck.from(saved.deck)
    if (!saved.dressing) return deck.resume()
    const { left, cost, turn, back, guest, person: who, worn, looks } = saved.dressing
    startDressing(plan, { ...who, worn, looks }, guest ? who : undefined)
    Object.assign(game, { left, cost, change: turn, back })
    if (plan.seconds && left <= 0) tick() // the question at the end is still open
    else {
      tick()
      deck.brief(true)
    }
  } catch (err) {
    console.warn(`The challenge could not go on: ${err.message}`)
    try { localStorage.removeItem(GAME) } catch { /* private mode */ }
  }
}
addEventListener('pagehide', () => game && keepGame())
document.addEventListener('visibilitychange', () => document.hidden && game && keepGame())

/* ---------- undo ---------- */

// Every change to the look ends in save(), so that is where steps are noted: what
// she wears, the colors, and who she is. Going from room to room starts afresh.
let steps = []
let now = ''
let sliding = false // a slide along the shades is one step, however long it is
const stepNow = () => JSON.stringify({ person: person(), me: state.me, meHim: state.meHim, worn: state.worn, looks: state.looks, kept, recolored })
function noteStep() {
  if (sliding) return
  const next = stepNow()
  if (next === now) return
  steps = [...steps.slice(-39), now]
  now = next
  $('undo').hidden = false
}
function forget() {
  steps = []
  now = stepNow()
  $('undo').hidden = true
}
function undo() {
  if (!steps.length) return
  const was = state.looks
  now = steps.pop()
  const { person: who, ...rest } = JSON.parse(now)
  ;({ kept, recolored } = rest)
  Object.assign(state, who, { me: rest.me, meHim: rest.meHim, worn: rest.worn, looks: rest.looks })
  $('undo').hidden = !steps.length
  hideTip(false)
  palette.clear()
  if (editing && !isWorn(editing)) closeEditor()
  if (editing) {
    refreshEditor()
    fabrics.set(ITEMS.get(editing).fabrics.indexOf(lookOf(editing).fabric))
  }
  sound.play('off')
  changed()
  renderMe()
  // The pictures in the store wear the colors too.
  for (const c of grid.querySelectorAll('[data-id] canvas')) {
    const { id } = c.closest('[data-id]').dataset
    if (JSON.stringify(was[id]) !== JSON.stringify(state.looks[id])) drawThumb(c, ITEMS.get(id), lookOf(id), him())
  }
  if (home) closetRoom.render()
  say('Undone')
}

/* ---------- camera ---------- */

const HEAD = { x: 215, y: 0, w: 570, h: 620 }
let shot = 0
async function aim() {
  living.wake()
  const mine = ++shot
  const id = editing
  const box = id ? await itemBox(ITEMS.get(id), state.who) : panel === 'me' ? HEAD : null
  if (mine !== shot) return
  const W = room.clientWidth
  const H = room.clientHeight
  room.style.setProperty('--bar', `${$('bar').offsetHeight}px`)
  // Panels may still be sliding, so use where they will end up.
  const bottom = id ? H - editor.offsetHeight + 14 : panel ? H - sheet.offsetHeight : home ? H - $('bar').offsetHeight + 2 : H * (closet.classList.contains('tall') ? 0.24 : 0.55)
  const [w, h] = [ROOM.w, ROOM.h]
  if (home && !box) {
    // The figure in the room, or for decorating as much of the room as fits.
    const k = Math.max(W / w, bottom / h, panel ? 0 : ((bottom - 40) * 0.92) / (FIGURE.h * ROOM.scale))
    const feet = ROOM.origin.y + (FIGURE.floor + 10) * ROOM.scale
    const low = panel && part !== 'floor' && part !== 'rug' ? 0 : bottom - 12 - feet * k
    return place(k, W / 2 - (w / 2) * k, Math.min(0, Math.max(bottom - h * k, low)))
  }
  // Leave the rail clear when zoomed in; stay centred when showing everything.
  const left = home || panel ? 8 : 92
  const view = box ? { x: left, y: 52, w: W - left - 12, h: bottom - 60 } : { x: 0, y: home ? 48 : 58, w: W, h: bottom - (home ? 58 : 68) }
  const t = box ?? FIGURE
  const full = Math.min(view.w / FIGURE.w, view.h / FIGURE.h)
  const k = box ? Math.min(view.w / (t.w * 1.12), view.h / (t.h * 1.12), full * 4, 1.4) : full
  const x = view.x + view.w / 2 - (t.x + t.w / 2) * k
  const y = view.y + view.h / 2 - (t.y + t.h / 2) * k
  if (!home) return void (figure.style.transform = `translate(${x}px, ${y}px) scale(${k})`)
  // In the closet the room must still fill the view.
  const s = Math.max(k / ROOM.scale, W / w, bottom / h)
  const at = (o, size, c, v) => Math.min(0, Math.max(v - size * s, c - o * s))
  place(s, at(ROOM.origin.x + (t.x + t.w / 2) * ROOM.scale, w, view.x + view.w / 2, W), at(ROOM.origin.y + (t.y + t.h / 2) * ROOM.scale, h, view.y + view.h / 2, bottom))
}
// Which hat shelves no button covers: small screens have the buttons in front of them.
let view = null
let clear = ''
function inView([cx, bottom, w, h]) {
  if (!view) return true
  const [left, right, top] = [view.x + (cx - w / 2) * view.k, view.x + (cx + w / 2) * view.k, view.y + (bottom - h) * view.k]
  return ['me', 'decorate', 'cards-open'].every((id) => {
    const b = $(id)
    return b.offsetTop + b.offsetHeight < top + 6 || b.offsetLeft > right - 8 || b.offsetLeft + b.offsetWidth < left + 8
  })
}
// Puts the room at x, y and the figure in it.
function place(k, x, y) {
  if (home && !editing && !panel) {
    view = { k, x, y }
    const now = ROOM.hats.map(inView).join()
    if (now !== clear) closetRoom.render()
    clear = now
  }
  $('pieces').style.setProperty('--unit', 1 / k)
  $('scene').style.transform = $('pieces').style.transform = `translate(${x}px, ${y}px) scale(${k})`
  figure.style.transform = `translate(${x + ROOM.origin.x * k}px, ${y + ROOM.origin.y * k}px) scale(${k * ROOM.scale})`
}

/* ---------- drawing the screen ---------- */

const PLUS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="plus" d="M12 6v12M6 12h12"/><path class="tick" d="M6 12.5l4 4 8-9"/></svg>'
const PENCIL = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 19l1-4.2L16.2 4.6a1.6 1.6 0 0 1 2.3 0l.9.9a1.6 1.6 0 0 1 0 2.3L9.2 18Z"/><path d="M14.4 6.4l3.2 3.2"/></svg>'

const person = () => cleanPerson(state)
const same = (a, b) => !!a && !!b && ['who', 'hair', 'dye', 'skin'].every((k) => a[k] === b[k])
// The player has a photo avatar in each department.
const meOf = (side) => state[side ? 'meHim' : 'me']
const isMe = () => same(meOf(him()), person())
// Still while a piece is being changed, and behind a window.
const living = createAlive(figure, () => !!editing || !!document.querySelector('dialog[open]'))
function paintAvatar() {
  const names = RAIL_ORDER.filter((s) => state.worn[s]).map((s) => ITEMS.get(state.worn[s]).name)
  avatar.setAttribute('aria-label', names.length ? `Avatar wearing ${names.join(', ')}` : 'Avatar in a plain base layer')
  return drawAvatar(avatar, person(), state.worn, lookOf, living).finally(() => figure.classList.remove('waiting'))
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
    drawThumb(li.querySelector('canvas'), it, lookOf(id), him())
    return li
  }))
  renderOpeners()
}

// A coat, a jacket or a vest that opens has a button beside the figure for it.
const kindOf = ({ slot, group }) => (slot === 'vest' ? 'vest' : group === 'Coats' ? 'coat' : 'jacket')
const canOpen = (it) => !!it.opens
function renderOpeners() {
  const items = RAIL_ORDER.map((s) => state.worn[s]).filter(Boolean).map((id) => ITEMS.get(id)).filter(canOpen)
  // Under a closed coat there is no vest to be seen.
  if (items.length > 1 && !wornOpen(items[0], lookOf(items[0].id))) items.length = 1
  $('openers').innerHTML = items.map((it) => {
    const open = wornOpen(it, lookOf(it.id))
    const words = it.opens[1] === 'Open' ? `${open ? 'Close' : 'Open'} ${kindOf(it)}` : it.opens[+!open]
    return `<button type="button" data-id="${it.id}" aria-label="${words}: ${it.name}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${open ? 'M3 12h6M6 9l3 3-3 3M21 12h-6M18 9l-3 3 3 3M12 4v16' : 'M9 12H3M6 9l-3 3 3 3M15 12h6M18 9l3 3-3 3M12 4v16'}"/></svg>${words}</button>`
  }).join('')
}

function renderTabs() {
  tabs.innerHTML = TABS.map((c, i) => `<button type="button" role="tab" id="tab-${i}" aria-controls="grid" aria-selected="${i === tab}" tabindex="${i === tab ? 0 : -1}" data-i="${i}">${c.name}</button>`).join('')
  grid.setAttribute('aria-labelledby', `tab-${tab}`)
}
const DESIGNER = 'Designer' // the chip for a tab's designer pieces
const piecesIn = (tab) => tab.groups.flatMap((g) => g.items)
function renderChips() {
  chips.hidden = !tab
  chips.innerHTML = [null, ...(piecesIn(TABS[tab]).some((it) => isDesigner(it.id)) ? [DESIGNER] : []), ...TABS[tab].groups.map((g) => g.name)]
    .map((n) => `<button type="button" class="chip" aria-pressed="${n === group}" data-group="${n ?? ''}">${n ?? 'All'}</button>`).join('')
}
const badge = (house, open, tag) => `<b class="badge${open ? '' : ' shut-off'}">${open ? (house ? HOUSE.name : 'Designer') : tag}</b>`
const LOCK = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 11V8.5a4.5 4.5 0 0 1 9 0V11"/><rect x="6" y="11" width="12" height="8.5" rx="1"/></svg>'
// Where the player stands, and exactly what comes next.
function progress() {
  const to = next()
  const mine = to?.looks.filter((o) => o.him === him()) ?? []
  const words = to ? `<b>${to.need}</b> points to ${named(mine.length ? mine : to.looks)}` : 'You are at the top level.'
  return `<div class="progress"><p><b>Level ${level()}, ${LEVELS[level() - 1].name}</b><span>${words}</span></p><i style="--part:${to?.part ?? 1}"></i><p class="how">${to ? 'Play style challenges to earn points. New looks go straight to your closet.' : `${record.points} points`}</p></div>`
}
let boutique = false // inside House of Nova, in the Designer tab
const outfitTile = (o) => `<div class="tile whole" data-outfit="${o.id}"><button type="button" class="try"><span class="pic"><canvas width="330" height="540"></canvas><i class="edit">${PENCIL}</i>${badge(o.house, hasLook(o), tagOf(o))}</span><span class="name">${o.name}</span></button><button type="button" class="add">${hasLook(o) ? PLUS : LOCK}</button></div>`
// Pictures take time and memory, so they are drawn when they come into view.
const drawer = new IntersectionObserver((seen) => {
  for (const { target, isIntersecting } of seen) if (isIntersecting) {
    drawer.unobserve(target)
    const it = ITEMS.get(target.dataset.id)
    it ? drawThumb(target.querySelector('canvas'), it, lookOf(it.id), him()) : drawOutfit(target.querySelector('canvas'), outfitOf(target))
  }
}, { root: grid, rootMargin: '200px' })
function renderOutfits() {
  const nova = OUTFITS.filter((o) => o.house && o.him === him())
  const have = nova.filter(hasLook).length
  const mine = OUTFITS.filter((o) => !o.house && o.him === him())
  if (boutique) grid.innerHTML = `<div class="house-head"><button type="button" class="house-back">Designer</button><h2 tabindex="-1">${HOUSE.name}</h2><p>${HOUSE.line}</p><p class="how">${have} of ${nova.length} looks are yours</p></div>${HOUSE.drops.map((d) => {
    const c = CHALLENGES.find((x) => x.drop === d.id)
    const hero = nova.find((o) => (o.twin ?? o.id) === heroOf(c, him()))
    return `<div class="drop"><h3>${d.name}</h3><p>${d.line}</p></div>${nova.filter((o) => o.drop === d.id).map(outfitTile).join('')}<button type="button" class="house-play" data-play="${c.id}"><span><b>${c.name}</b><small>${hasLook(hero) ? `You earned ${hero.name}. Play again for points.` : `Score ${HERO} to earn ${hero.name}`}</small></span><i>Play</i></button>`
  }).join('')}`
  else grid.innerHTML = `<button type="button" class="house-door"><canvas width="330" height="540" aria-hidden="true"></canvas><span><b>${HOUSE.name}</b><small>${HOUSE.line}</small><small>${have} of ${nova.length} looks are yours</small><i>Enter</i></span></button>${progress()}${mine.map(outfitTile).join('')}`
  grid.scrollTop = 0
  markTiles()
  if (!boutique) drawOutfit(grid.querySelector('.house-door canvas'), nova.find((o) => (o.twin ?? o.id) === (him() ? 'red-gloss' : 'red-train')))
  drawer.disconnect()
  for (const tile of grid.querySelectorAll('.tile')) drawer.observe(tile)
}
function enter(on) {
  boutique = on
  renderOutfits()
  grid.querySelector(on ? 'h2' : '.house-door').focus({ preventScroll: true })
}
const outfitOf = (tile) => OUTFITS.find((o) => o.id === tile.dataset.outfit)
const wearsAll = ({ worn }) => Object.keys({ ...worn, ...state.worn }).every((s) => s === 'earrings' || worn[s] === state.worn[s])
function renderGrid() {
  if (!tab && !game) return renderOutfits()
  // In a challenge the Designer tab has single pieces: a whole look would do the
  // dressing for the player. What is still locked comes last, to play for.
  const items = !tab ? TABS.flatMap(piecesIn).filter((it) => isDesigner(it.id))
    : group === DESIGNER ? piecesIn(TABS[tab]).filter((it) => isDesigner(it.id))
    : TABS[tab].groups.filter((g) => !group || g.name === group).flatMap((g) => g.items)
  if (game) items.sort((a, b) => isOpen(b.id) - isOpen(a.id))
  grid.innerHTML = items.map((it) => `<div class="tile${game && !isOpen(it.id) ? ' closed' : ''}" data-id="${it.id}"><button type="button" class="try"><span class="pic"><canvas width="300" height="300"></canvas><i class="edit">${PENCIL}</i>${isDesigner(it.id) ? badge(it.house, isOpen(it.id), tagOf(it.id)) : ''}</span><span class="name">${it.name}</span></button><button type="button" class="add">${isOpen(it.id) ? PLUS : LOCK}</button></div>`).join('')
  grid.scrollTop = 0
  markTiles()
  drawer.disconnect()
  for (const tile of grid.children) drawer.observe(tile)
}
function markTiles() {
  for (const tile of grid.querySelectorAll('.tile')) {
    const outfit = outfitOf(tile)
    if (outfit) {
      const on = wearsAll(outfit)
      const [pick, add] = tile.children
      tile.classList.toggle('on', on)
      pick.setAttribute('aria-pressed', on)
      pick.setAttribute('aria-label', on ? `${outfit.name}, wearing. Edit` : `Try on the ${outfit.house ? HOUSE.name : 'designer'} look ${outfit.name}${hasLook(outfit) ? '' : `, ${howOf(outfit)}`}`)
      add.setAttribute('aria-pressed', Object.values(outfit.worn).every(owns))
      add.setAttribute('aria-label', hasLook(outfit) ? `All of ${outfit.name} in my closet` : `${outfit.name} ${howOf(outfit)}`)
      continue
    }
    const on = isWorn(tile.dataset.id)
    const { name } = ITEMS.get(tile.dataset.id)
    tile.classList.toggle('on', on)
    const [pick, add] = tile.children
    pick.setAttribute('aria-pressed', on)
    pick.setAttribute('aria-label', game && !isOpen(tile.dataset.id) ? `${name} ${howOf(tile.dataset.id)}` : on ? `${name}, wearing. Edit` : `Try on ${name}${isDesigner(tile.dataset.id) ? `, ${isHouse(tile.dataset.id) ? HOUSE.name : 'designer'}` : ''}`)
    add.setAttribute('aria-pressed', owns(tile.dataset.id))
    add.setAttribute('aria-label', isOpen(tile.dataset.id) ? `${name} in my closet` : `${name} ${howOf(tile.dataset.id)}`)
  }
  // Leaving with something that is not hers yet needs a decision.
  const some = !game && trying().length > 0
  $('finish').textContent = game ? 'I’m ready' : locked().length ? 'Play to unlock' : some ? 'Wear it' : 'My closet'
  $('leave').hidden = !some
  $('dept').hidden = !!game
}

/* ---------- character and hair ---------- */

const face = (attr, id, name, label = name) => `<button type="button" data-${attr}="${id}" aria-label="${label}"><canvas width="132" height="132"></canvas>${name ? `<span>${name}</span>` : ''}</button>`
function renderMe() {
  const on = state.worn.earrings ? { id: state.worn.earrings, look: lookOf(state.worn.earrings) } : null
  drawFace($('me').firstElementChild, { ...person(), on }, 1.1)
  for (const b of room.querySelectorAll('[data-side]')) b.setAttribute('aria-pressed', (b.dataset.side === 'men') === him())
  if (panel !== 'me') return
  if (!cast.children.length) {
    cast.innerHTML = '<button type="button" data-who="me"><canvas width="132" height="132"></canvas><span></span></button>' + CHARACTERS.map((c) => face('who', c.id, '', c.look)).join('')
    $('hair').innerHTML = HAIR.map((h) => face('hair', h.id, h.name)).join('')
    $('dyes').innerHTML = [{ id: '', name: 'Natural' }, ...HAIR_COLORS].map((h) => `<button type="button" class="paint" data-dye="${h.id}" aria-label="${h.name}"></button>`).join('')
    $('skins').innerHTML = [{ id: '', name: 'As painted' }, ...SKINS].map((k) => `<button type="button" class="paint" data-skin="${k.id}" aria-label="${k.name}"></button>`).join('')
  }
  const c = CHARACTERS.find((p) => p.id === state.who)
  if ($('bodies').dataset.him !== String(him())) {
    $('bodies').dataset.him = him()
    $('bodies').innerHTML = bodiesOf(him()).map((b) => `<button type="button" data-body="${b.id}" aria-label="${b.name}, ${b.says}"><canvas width="186" height="228"></canvas><span>${b.name}</span></button>`).join('')
  }
  for (const b of $('bodies').children) {
    b.setAttribute('aria-pressed', b.dataset.body === bodyOf(state))
    drawBody(b.firstChild, { ...person(), shape: b.dataset.body })
  }
  $('hair').hidden = him() // men have only their own hair so far
  for (const b of cast.children) b.hidden = b.dataset.who !== 'me' && isHim(b.dataset.who) !== him()
  const me = cast.children[0]
  const made = meOf(him())
  me.classList.toggle('new', !made)
  me.setAttribute('aria-label', made ? 'Me. Tap again to change.' : 'Make an avatar of me from a photo')
  me.lastChild.textContent = 'Me'
  me.setAttribute('aria-pressed', isMe())
  if (made) drawFace(me.firstChild, made)
  for (const b of [...cast.children].slice(1).filter((x) => !x.hidden)) {
    b.setAttribute('aria-pressed', b.dataset.who === state.who && !isMe())
    drawFace(b.firstChild, cleanPerson({ who: b.dataset.who }))
  }
  cast.classList.toggle('many', him())
  const now = cast.querySelector('[aria-pressed=true]')
  if (now) cast.scrollLeft = now.offsetLeft - cast.offsetLeft - (cast.clientWidth - now.offsetWidth) / 2
  if (!him()) for (const b of $('hair').children) {
    b.hidden = b.dataset.hair === 'scarf' && !c.scarf
    b.setAttribute('aria-pressed', b.dataset.hair === state.hair)
    if (!b.hidden) drawFace(b.firstChild, { ...cleanPerson({ ...person(), hair: b.dataset.hair }), on })
  }
  for (const b of $('dyes').children) {
    const rgb = HAIR_COLORS.find((h) => h.id === b.dataset.dye)?.rgb ?? c.color
    b.style.setProperty('--paint', `rgb(${rgb})`)
    b.setAttribute('aria-pressed', b.dataset.dye === (state.dye ?? ''))
    b.disabled = state.hair === 'scarf'
  }
  for (const b of $('skins').children) {
    b.style.setProperty('--paint', `rgb(${SKINS.find((k) => k.id === b.dataset.skin)?.rgb ?? c.skin})`)
    b.setAttribute('aria-pressed', b.dataset.skin === (state.skin ?? ''))
  }
  $('bare').disabled = !state.worn.hat && state.hair !== 'scarf'
}
// To the other side: someone else is dressed, in their own clothes, and the
// store shows their department. What is being tried on here waits for a return.
function cross(side) {
  if (him() === side) return
  const there = state.other
  let settled = state.worn
  if (game) {
    settled = game.stash.worn
    game.stash.worn = there.worn
    ;[state.worn, game.away] = [game.away ?? {}, state.worn]
  } else if (home) state.worn = there.worn
  else {
    settled = keptOutfit()
    const now = { worn: state.worn, before, kept, recolored }
    const back = parked ?? { worn: there.worn, before: { ...there.worn }, kept: null, recolored: {} }
    parked = now
    state.worn = back.worn
    ;({ before, kept, recolored } = back)
  }
  figure.classList.add('waiting')
  state.other = { ...person(), worn: settled }
  Object.assign(state, cleanPerson(there))
  const { name } = TABS[tab]
  TABS = DEPARTMENTS[+side]
  chooseTab(Math.max(0, TABS.findIndex((c) => c.name === name)))
  changed()
  forget()
  renderMe()
  if (home) closetRoom.render()
}
// Colors that were only tried on go back.
function uncolor(colors) {
  for (const [id, look] of Object.entries(colors)) look ? state.looks[id] = look : delete state.looks[id]
}
function restylePerson(patch, text) {
  if (patch.who) cross(isHim(patch.who))
  const mine = isMe() && !patch.who
  const was = ownPair(state.who).earrings
  Object.assign(state, cleanPerson({ ...person(), ...patch, shape: patch.shape === undefined || patch.skin !== undefined ? state.shape : patch.shape }))
  // Someone else comes with earrings of their own, unless the player picked a pair or took them off.
  if (patch.who && !him() && state.worn.earrings === was) {
    const { earrings, ...rest } = state.worn
    state.worn = { ...rest, ...ownPair(state.who) }
    renderRail()
    markTiles()
  }
  if (mine) state[him() ? 'meHim' : 'me'] = person()
  paintAvatar()
  renderMe()
  save()
  say(text)
}

/* ---------- decorating the closet ---------- */

const HIS_STYLES = ['loft', 'study', 'court'] // first in his list
// Her closet or his: each keeps its own look.
const decor = () => (him() ? state.decorHim : state.decor)
function renderParts() {
  const parts = decorParts(decor())
  if (!parts.some((d) => d.id === part)) part = DECOR[0].id
  $('parts').innerHTML = parts.filter((d) => d.color || d.pick).map((d) => `<button type="button" class="chip" data-part="${d.id}" aria-pressed="${d.id === part}">${d.name}</button>`).join('')
}
function renderDecor() {
  renderParts()
  const d = DECOR.find((p) => p.id === part)
  const now = decor()[part]
  $('choices').className = d.color ? 'paints' : 'words'
  $('choices').setAttribute('aria-label', d.name)
  $('choices').innerHTML = d.color
    ? (d.own ? `<button type="button" class="paint" data-choice="painted" aria-pressed="${now === 'painted'}" aria-label="As painted" style="--paint:linear-gradient(135deg, ${d.own[0]} 50%, ${d.own[1]} 50%)"></button>` : '') + ROOM_PAINTS.slice(d.own ? 1 : 0).map((p) => { const [name, shade] = p.split(' '); return `<button type="button" class="paint" data-choice="${p}" aria-pressed="${p === now}" aria-label="${colorName(name)}, shade ${shade}" style="--paint:${css(name, +shade)}"></button>` }).join('')
    : Object.entries(d.options ?? { on: 'Show', off: 'Hide' }).sort(([a], [b]) => (d.id === 'style' && him() ? HIS_STYLES.includes(b) - HIS_STYLES.includes(a) : 0)).map(([id, name]) => `<button type="button" class="btn" data-choice="${id}" aria-pressed="${id === now}">${name}</button>`).join('')
}

function openSheet(name) {
  hideTip(false)
  panel = name
  room.classList.add('sheeted')
  $('about-me').hidden = name !== 'me'
  $('about-closet').hidden = name !== 'decor'
  sheet.setAttribute('aria-label', name === 'me' ? 'Character and hair' : 'Decorate the closet')
  name === 'me' ? renderMe() : renderDecor()
  settleFocus()
  $('sheet-done').focus({ preventScroll: true })
  aim()
}
function closeSheet() {
  if (!panel) return
  const back = panel === 'me' ? 'me' : 'decorate'
  panel = null
  room.classList.remove('sheeted')
  settleFocus()
  $(back).focus({ preventScroll: true })
  aim()
}
// Only what is on screen can be reached.
function settleFocus() {
  const busy = !!(editing || panel)
  rail.inert = home || !!panel
  closet.inert = $('go').inert = $('dept').inert = home || busy
  $('bar').inert = $('pieces').inert = $('decorate').inert = !home || busy
  $('me').inert = $('cards-open').inert = busy
  editor.inert = !editing
  sheet.inert = !panel
}

const say = (text) => { $('say').textContent = text }

/* ---------- dressing ---------- */

// An outfit with one more item, less whatever that replaces.
function withItem(worn, id) {
  const { slot } = ITEMS.get(id)
  const next = { ...worn, [slot]: id }
  for (const other of CONFLICTS[slot] ?? []) delete next[other]
  return next
}
// Heard when a piece goes on. The outfit is whole with shoes and a dress, or with a top and a bottom.
const isWhole = (w) => !!(w.shoes && (w.dress || ((w.top || w.vest) && w.bottom)))
let whole = false
function hear(id) {
  const now = isWhole(state.worn)
  sound.play('wear', { slot: ITEMS.get(id).slot, fabric: lookOf(id).fabric, steps: Object.keys(state.worn).length, whole: now && !whole })
}
function putOn(id, teach = true) {
  const it = ITEMS.get(id)
  state.worn = withItem(state.worn, id)
  hear(id)
  changed()
  say(`${it.name} on`)
  rail.querySelector(`[data-id="${id}"]`)?.scrollIntoView({ block: 'nearest' })
  if (teach && !state.tipSeen && !home) showTip(id)
}
function putOnOutfit({ name, worn, looks, lead }) {
  if (!home) kept = keptOutfit()
  for (const id of Object.values(worn)) if (owns(id) && !(id in recolored)) recolored[id] = state.looks[id] ?? null
  state.worn = { ...(state.worn.earrings && { earrings: state.worn.earrings }), ...worn }
  Object.assign(state.looks, structuredClone(looks))
  sound.play('outfit')
  changed()
  say(`${name} on`)
  if (!state.tipSeen && !home) showTip(lead)
}
function changed() {
  whole = isWhole(state.worn)
  paintAvatar()
  renderRail()
  markTiles()
  renderAsks()
  if (panel) renderMe()
  save()
}

// Someone else: the player's own skin and hair do not go along.
function become(who) {
  cross(isHim(who))
  restylePerson(state.skin ? { who, skin: null, hair: 'own', dye: null } : { who }, CHARACTERS.find((c) => c.id === who).look)
}

/* ---------- swipe the figure to mix and match ---------- */

// Swiping changes whatever was touched: the character by the head, otherwise
// the garment under the finger, or the usual one for that height.
function flick(y, id, by) {
  hideTip(false)
  state.swiped = true
  if (y < FIGURE.chin) {
    if (room.classList.contains('guest')) return // friends keep the avatar they picked
    const cast = CHARACTERS.filter((c) => !!c.him === him())
    const i = cast.findIndex((c) => c.id === state.who)
    return become(cast[(i + by + cast.length) % cast.length].id)
  }
  const slot = id && ITEMS.get(id).slot !== 'vest' ? ITEMS.get(id).slot : y < FIGURE.waist ? 'top' : y < FIGURE.ankle ? 'bottom' : 'shoes'
  const all = [...ITEMS.values()].filter((it) => it.slot === slot && isOpen(it.id) && fits(it.id, him())).map((it) => it.id)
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
  tip.style.top = 'calc(55% - 92px)'
}
function showDragTip() {
  tip.className = 'low'
  tip.textContent = `Drag clothes onto ${him() ? 'him' : 'her'}, or tap them.`
  tip.hidden = false
  tip.style.left = '50%'
  tip.style.top = 'calc(100% - 146px)'
}
let noteTimer = 0
function showNote(words) {
  clearTimeout(noteTimer)
  noteTimer = setTimeout(() => tip.textContent === words && hideTip(false), 3500)
  tip.className = 'low'
  tip.textContent = words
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

const palette = createPalette($('palette'), (paint) => restyle(paint), (words) => {
  $('mixed').firstElementChild.textContent = words || 'Tap colors to mix them'
  $('mix-clear').hidden = !words
})
const fabrics = createArc($('fabrics'), { onPick: (i) => restyle({ fabric: ITEMS.get(editing).fabrics[i] }) })
$('prints').innerHTML = Object.entries(PRINTS).map(([id, p]) => `<button type="button" data-print="${id}"><i style="${id === 'plain' ? '' : `background-image:url(${import.meta.env.BASE_URL}wardrobe/prints/${id}.png)`}"></i><span>${p.name}</span></button>`).join('')
const SHADES = ['lightest', 'light', 'medium', 'dark', 'darkest']
// The shade slider rides a shallow arc: height of the curve at 0..1 across.
const arcY = (t) => 16 + 22 * (2 * t - 1) ** 2
for (const p of room.querySelectorAll('#shade-arc path')) p.setAttribute('d', `M20 ${arcY(0)}Q150 ${2 * arcY(0.5) - arcY(0)} 280 ${arcY(1)}`)
const shade = $('shade')

function restyle(patch) {
  if (!editing) return
  if (!('shade' in patch) || 'color' in patch) sound.play('fabric' in patch ? 'fabric' : 'paint')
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
    if (id) for (const c of room.querySelectorAll(`:is(#rail, #grid) [data-id="${id}"] canvas`)) drawThumb(c, ITEMS.get(id), lookOf(id), him())
    if (id && shownLook !== JSON.stringify(state.looks[id])) {
      shownLook = JSON.stringify(state.looks[id])
      queuePaint()
    }
  })
}
let shownLook = ''

function refreshEditor() {
  const it = ITEMS.get(editing)
  const look = lookOf(editing)
  $('ed-name').textContent = it.name
  const show = it.ways || (mode === 'print' && !it.printable) ? 'color' : mode
  $('ed-color').textContent = it.ways ? it.ways.find(([, c, s]) => c === look.color && s === look.shade)?.[0] ?? '' : colorName(potOf(look.color, look.shade))
  $('ways').hidden = !it.ways
  $('ways-note').hidden = !it.house
  $('shade-arc').hidden = !!it.ways
  if (it.ways) $('ways').innerHTML = it.ways.map(([name, c, s]) => `<button type="button" data-way="${c} ${s}" aria-label="${name}" aria-pressed="${c === look.color && s === look.shade}" style="--way:${css(c, s)}"></button>`).join('')
  $('ed-color').hidden = show !== 'color'
  palette.set(look.color, look.shade, show === 'mix')
  $('palette').hidden = show === 'print' || !!it.ways
  $('mixed').hidden = show !== 'mix'
  $('prints').hidden = show !== 'print'
  $('modes').hidden = !!it.ways
  $('modes').lastElementChild.hidden = !it.printable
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
  knob.setAttribute('cx', 20 + 2.6 * look.shade)
  knob.setAttribute('cy', arcY(look.shade / 100))
  $('tuck').hidden = !it.tuck && !canOpen(it)
  $('tuck').setAttribute('aria-label', it.opens ? 'How it is worn' : 'How the top sits')
  const ways = it.opens ?? ['Tuck in', 'Wear over']
  for (const [i, b] of [...$('tuck').children].entries()) {
    b.textContent = ways[i]
    b.dataset.over = +(it.opens ? !!i !== !!it.over : i)
  }
  for (const b of $('tuck').children) {
    b.setAttribute('aria-pressed', look.over === (b.dataset.over === '1'))
    b.disabled = !it.opens && !state.worn.bottom
  }
  renderOpeners()
}

function openEditor(id, from) {
  hideTip(true)
  if (!editing) opener = from
  editing = id
  palette.clear()
  $('fabrics').innerHTML = ITEMS.get(id).fabrics.map((f) => `<span class="pill" data-name="${FABRICS[f].name}">${FABRICS[f].name}</span>`).join('')
  layoutArcs()
  refreshEditor()
  fabrics.set(ITEMS.get(id).fabrics.indexOf(lookOf(id).fabric))
  room.classList.add('editing')
  settleFocus()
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
  settleFocus()
  for (const b of rail.querySelectorAll('.on')) b.classList.remove('on')
  const back = opener?.isConnected ? opener : home ? $('store') : rail.querySelector(`[data-id="${id}"]`)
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

/* ---------- between the closet and the store: the stage closes and opens like closet doors ---------- */

let act = 0
async function goHome() {
  const mine = ++act
  closeEditor()
  closeSheet()
  hideTip(false)
  home = true
  before = {}
  if (parked) uncolor(parked.recolored)
  parked = null
  room.classList.add('home')
  settleFocus()
  aim()
  // Paint the closet while the doors draw themselves in.
  await Promise.all([closetRoom.render(), new Promise((done) => setTimeout(done, 550))])
  if (mine !== act) return
  sound.play('doors')
  room.classList.add('open')
  if (!state.dragged) setTimeout(() => mine === act && !state.dragged && !deck.open && !panel && !editing && showDragTip(), 1100)
}
function goShopping(slot, rack) {
  if (!home) return
  act++
  closetRoom.pick.cancel()
  closeEditor()
  closeSheet()
  hideTip(false)
  home = false
  sound.play('doors')
  before = { ...state.worn }
  kept = null
  recolored = {}
  forget()
  room.classList.remove('home', 'open')
  settleFocus()
  const named = TABS.findIndex((c) => c.name === rack)
  if (named >= 0) chooseTab(named)
  const i = named >= 0 ? -1 : TABS.findIndex((c) => c.groups.some((g) => g.slot === slot))
  // Accessories are many, so go straight to the right ones.
  if (i >= 0) chooseTab(i, new Set(TABS[i].groups.map((g) => g.slot)).size > 1 ? TABS[i].groups.find((g) => g.slot === slot).name : null)
  markTiles()
  tabs.children[tab].focus({ preventScroll: true })
  aim()
  if (!state.swiped) showSwipeTip()
}
function leaveStore(keep) {
  const got = trying().map((id) => ITEMS.get(id).name)
  const shut = locked().length > 0
  const hero = CHALLENGES.find((c) => c.hero && heroOf(c, him()) === lookWorn(state.worn)?.id && !record.granted.includes(heroOf(c, him())))?.id
  if (keep) own(Object.values(state.worn).filter(isOpen))
  if (!keep || shut) {
    state.worn = keptOutfit()
    uncolor(recolored)
  }
  recolored = {}
  kept = null
  changed()
  forget()
  goHome()
  $('store').focus({ preventScroll: true })
  if (keep && shut) deck.play(hero)
  else say(!got.length ? 'Back in your closet' : keep ? `${got.join(', ')} added to your closet` : `Left ${got.join(', ')} in the store`)
}

const closetRoom = createClosetRoom({ stage, scene: $('scene'), avatar, layer: $('pieces'), racks: $('racks') }, {
  worn: () => state.worn,
  owned: owns,
  him,
  inView,
  decor,
  edit: (id) => openEditor(id, null),
  shop: goShopping,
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
    isWorn(id) ? hear(id) : sound.play('off')
    changed()
    say(`${ITEMS.get(id).name} ${isWorn(id) ? 'on' : 'off'}`)
  },
})

/* ---------- getting dressed for a style challenge ---------- */

// Everything in the wardrobe can be worn. Her own outfit and the colors of her
// own clothes are put aside, and come back afterwards.
// guest: who gets dressed in a game with friends. The player's own avatar comes back too.
function startDressing({ challenge, weather, seconds, asks, change }, card, guest) {
  // A card of the other side is played by the last one dressed there. Afterwards the player is back.
  const back = him()
  if (card ?? guest) cross(isHim((card ?? guest).who))
  const stash = { worn: home ? state.worn : keptOutfit(), looks: state.looks }
  if (guest) {
    Object.assign(stash, person())
    Object.assign(state, cleanPerson(guest))
    figure.classList.add('waiting')
  }
  if (home) goShopping()
  else {
    closeEditor()
    closeSheet()
  }
  if (parked) uncolor(parked.recolored)
  parked = null
  hideTip(false)
  game = { challenge, left: seconds, last: performance.now(), stash, back: back === him() ? null : back, clock: seconds && setInterval(tick, 200), weather, asks, change: change ? Math.round(seconds * 0.55) : null, done: 0 }
  state.worn = openPart(card?.worn ?? ownPair(state.who))
  const only = asks.find((a) => a.only)?.only
  if (only && !card) state.worn = withItem(state.worn, only)
  state.looks = structuredClone({ ...stash.looks, ...card?.looks })
  before = {}
  kept = null
  room.classList.add('challenge')
  room.classList.toggle('guest', !!guest)
  $('brief').hidden = false
  $('brief-name').textContent = challenge.name
  renderAsks()
  $('clock').textContent = seconds ? '' : 'Brief'
  chooseTab(1)
  changed()
  forget()
  tick()
}
// The requests with a check mark for each one that is done, and the weather.
function renderAsks() {
  if (!game) return
  const card = { who: state.who, worn: state.worn, looks: Object.fromEntries(Object.values(state.worn).map((id) => [id, lookOf(id)])) }
  const done = game.asks.map((a) => deck.does(card, a))
  const { temp, sky } = game.weather
  $('brief-sky').textContent = [...game.asks.map((a, i) => `${done[i] ? '✓ ' : ''}${a.short}`), `${game.asks.length ? temp.split(' / ')[0] : temp}, ${sky}`].join(' · ')
  if (done.filter(Boolean).length > game.done) sound.play('add', {}, 0.15)
  game.done = done.filter(Boolean).length
}
// Halfway, the plans may change. A little extra time makes it fair.
let turnTimer = 0
function change() {
  game.change = null
  const news = deck.turn()
  if (!news) return
  if (news.weather) game.weather = news.weather
  game.left += EXTRA
  renderAsks()
  sound.play('up')
  $('news').replaceChildren(Object.assign(document.createElement('b'), { textContent: news.title }), ` ${news.words} You get ${EXTRA} more seconds.`)
  $('news').hidden = false
  say($('news').textContent)
  clearTimeout(turnTimer)
  turnTimer = setTimeout(() => { $('news').hidden = true }, 7000)
}
function tick() {
  if (!game?.clock) return
  const now = performance.now()
  // The clock waits while the brief is open or the page is out of sight.
  if (!deck.open && !$('late').open && !document.hidden) {
    const was = Math.ceil(game.left)
    game.left -= Math.min(1, (now - game.last) / 1000)
    const is = Math.ceil(game.left)
    if (is !== was && [60, 30, 10].includes(is)) say(`${is} seconds left`)
    if (is !== was && is && (is <= 10 || is === 30)) sound.play('tick')
  }
  game.last = now
  if (now - (game.noted ?? 0) > 2000) {
    game.noted = now
    keepGame()
  }
  if (game.change && game.left <= game.change) change()
  const left = Math.max(0, Math.ceil(game.left))
  $('clock').textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`
  $('brief').classList.toggle('hurry', left <= 30)
  if (!left && !$('late').open) timeUp()
}
// Nobody loses a look to the clock: a little more time costs a few points.
const MORE = { seconds: 30, points: 5 }
function timeUp() {
  const dressed = isDressed(state.worn)
  sound.play('up')
  $('news').hidden = true
  $('late-words').textContent = isWhole(state.worn) ? 'Are you happy with your look?' : dressed ? 'Your look is not finished yet.' : 'There is nothing on yet.'
  $('late-more').lastElementChild.textContent = `${MORE.seconds} more seconds, ${MORE.points} points off`
  $('late-go').textContent = dressed ? 'Compete now' : 'Stop here'
  $('late-save').replaceChildren(...(dressed ? [deck.saver(makeCard(person(), state.worn, lookOf, nameFor(game.challenge)), 'quiet', 'me')] : []))
  $('late').showModal()
  $('late-title').focus()
}
$('late').addEventListener('cancel', (e) => e.preventDefault())
$('late-more').addEventListener('click', () => {
  $('late').close()
  if (!game) return
  game.left = MORE.seconds
  game.cost = (game.cost ?? 0) + MORE.points
  game.last = performance.now()
  tick()
  say(`${MORE.seconds} more seconds`)
})
$('late-go').addEventListener('click', () => { $('late').close(); stopDressing(true) })
/** Shows the result, or with quit just goes back to the closet. */
function stopDressing(late, quit = false) {
  if (!game) return
  clearInterval(game.clock)
  const card = makeCard(person(), state.worn, lookOf, nameFor(game.challenge))
  Object.assign(state, game.stash)
  const { back } = game
  const { cost = 0 } = game
  const spare = game.clock && !cost ? Math.max(0, Math.floor(game.left)) : 0
  game = null
  $('news').hidden = true
  room.classList.remove('challenge', 'guest')
  $('brief').hidden = true
  stretch(false)
  renderTabs()
  renderGrid()
  changed()
  goHome()
  renderMe()
  if (back !== null) cross(back)
  forget()
  if (!quit) deck.result(card, late, spare, cost)
}

/* ---------- designer looks ---------- */

// What the player may wear of an outfit from a card.
const openPart = (worn) => Object.fromEntries(Object.entries(worn).filter(([, id]) => isOpen(id)))
// Puts looks that just opened in the closet, new pieces in the look's colors.
function receive() {
  const looks = deliver()
  for (const o of looks) for (const id of Object.values(o.worn)) if (!owns(id)) {
    state.looks[id] = { ...o.looks[id] }
    own([id])
  }
  if (looks.length) save()
  // Of a design for both, only the one for this side is shown.
  return looks.filter((o) => (o.twin ? him() : !him() || !looks.some((t) => t.twin === o.id)))
}

/* ---------- cards ---------- */

const deck = createDeck($('deck'), {
  // Trying on in the mirror sense: on the player's own avatar, on the one in the closet, or as on the card.
  // Clothes stay on their side, so a card of a man dresses the last man, or the player as one.
  choices: (card) => [
    { on: 'me', name: 'Me', about: meOf(isHim(card.who)) ? 'Your photo avatar' : 'Make an avatar from your photo first' },
    ...(isMe() && isHim(card.who) === him() ? [] : [{ on: 'avatar', name: 'My avatar', about: 'The face and hair stay, only the clothes change' }]),
    { on: 'card', name: 'The whole look', about: 'Face, hair and clothes, as on the card' },
  ],
  wear(card, on) {
    const side = isHim(card.who)
    if (on === 'me' && !meOf(side)) return maker.open(null, { then: () => deck.wear(card, 'me'), him: side, only: true })
    cross(side)
    // The body the player picked stays, unless they take the whole look.
    if (on !== 'avatar') Object.assign(state, on === 'me' ? { ...meOf(side), shape: state.shape } : cleanPerson(card))
    const worn = openPart(card.worn)
    const shut = Object.values(card.worn).filter((id) => !isOpen(id))
    // Where a locked piece leaves a gap, her own clothes stay on.
    if (shut.length && !worn.dress) for (const s of ['top', 'bottom', 'dress']) if (!worn[s] && state.worn[s] && !(CONFLICTS[s] ?? []).some((o) => worn[o])) worn[s] = state.worn[s]
    state.worn = worn
    own(Object.values(worn))
    for (const id of Object.values(card.worn)) if (isOpen(id)) state.looks[id] = { ...card.looks[id] }
    renderGrid()
    changed()
    renderMe()
    home ? closetRoom.render() : goHome()
    if (shut.length) showNote(`${ITEMS.get(shut[0]).name} ${howOf(shut[0])}.`)
    say('Wearing the look from this card')
  },
  who: () => state.who,
  photos: () => [state.me, state.meHim].filter(Boolean).map(cleanPerson),
  receive() {
    const looks = receive()
    if (looks.length) {
      renderGrid()
      closetRoom.render()
    }
    return looks
  },
  wearLook(look) {
    cross(look.him)
    putOnOutfit(look)
    recolored = {}
    closetRoom.render()
  },
  dress: startDressing,
  note: keepGame,
  quit: () => stopDressing(false, true),
  closed() {
    // Reading time does not count.
    if (game) game.last = performance.now()
  },
  count(n) {
    $('cards-open').textContent = n ? `Cards ${n}` : 'Cards'
  },
})

/* ---------- the player as an avatar ---------- */

const maker = createMaker($('maker'), {
  done(made) {
    state[isHim(made.who) ? 'meHim' : 'me'] = made
    restylePerson(made, 'This is you')
    if (home) closetRoom.render()
  },
})

const showSound = () => { $('sound').setAttribute('aria-pressed', sound.isOn()) }
$('sound').addEventListener('click', () => { sound.turn(!sound.isOn()); showSound(); say(`Sound ${sound.isOn() ? 'on' : 'off'}`) })
showSound()
$('cards-open').addEventListener('click', () => { hideTip(false); deck.list() })
$('keep').addEventListener('click', () => {
  hideTip(false)
  if (!isDressed(state.worn)) return say(`Put something on ${him() ? 'him' : 'her'} first`)
  deck.keep(makeCard(person(), state.worn, lookOf))
})

/* ---------- events ---------- */

$('news').addEventListener('click', () => { $('news').hidden = true })
$('finish').addEventListener('click', () => (game ? stopDressing(false) : leaveStore(true)))
$('brief').addEventListener('click', () => { hideTip(false); deck.brief() })
$('play').addEventListener('click', () => { hideTip(false); deck.play() })
$('leave').addEventListener('click', () => leaveStore(false))
$('store').addEventListener('click', () => goShopping())
$('me').addEventListener('click', () => openSheet('me'))
$('decorate').addEventListener('click', () => openSheet('decor'))
for (const b of room.querySelectorAll('[data-side]')) b.addEventListener('click', () => {
  hideTip(false)
  cross(b.dataset.side === 'men')
  say(him() ? 'Men' : 'Women')
  aim() // the sheet may be lower now
})
$('sheet-done').addEventListener('click', closeSheet)
$('hair').addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (b) restylePerson({ hair: b.dataset.hair }, HAIR.find((h) => h.id === b.dataset.hair).name)
})
$('dyes').addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (b) restylePerson({ dye: b.dataset.dye || null }, b.getAttribute('aria-label'))
})
$('skins').addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (b) restylePerson({ skin: b.dataset.skin || null }, `Skin tone: ${b.getAttribute('aria-label')}`)
})
$('bodies').addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (b) restylePerson({ shape: b.dataset.body }, `Silhouette ${b.getAttribute('aria-label')}`)
})
$('bare').addEventListener('click', () => {
  delete state.worn.hat
  if (state.hair === 'scarf') state.hair = 'own'
  changed()
  if (home) closetRoom.render()
  $('sheet-done').focus({ preventScroll: true })
  say('Hats and head scarf off')
})
$('parts').addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  part = b.dataset.part
  const at = $('parts').scrollLeft
  renderDecor()
  $('parts').scrollLeft = at
  const now = $('parts').querySelector(`[data-part=${part}]`)
  now.scrollIntoView({ block: 'nearest', inline: 'center' })
  now.focus({ preventScroll: true })
  aim()
})
$('choices').addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  decor()[part] = b.dataset.choice
  for (const o of $('choices').children) o.setAttribute('aria-pressed', o === b)
  if (part === 'style') renderParts() // each style has its own parts
  closetRoom.render()
  decorateCards(state.decor, state.decorHim)
  save()
})

grid.addEventListener('click', (e) => {
  if (e.target.closest('.house-door')) return enter(true)
  if (e.target.closest('.house-back')) return enter(false)
  const house = e.target.closest('.house-play')
  if (house) return deck.play(house.dataset.play)
  const tile = e.target.closest('.tile')
  if (!tile) return
  const outfit = outfitOf(tile)
  if (outfit) {
    const ids = Object.values(outfit.worn)
    if (e.target.closest('.add') && hasLook(outfit)) {
      const had = ids.every(owns)
      sound.play(had ? 'off' : 'add')
      // New pieces come in the colors of the outfit; her own keep theirs.
      if (!had) for (const id of ids) if (!owns(id)) state.looks[id] = { ...outfit.looks[id] }
      had ? state.owned = state.owned.filter((o) => !ids.includes(o)) : own(ids)
      changed()
      return say(`${outfit.name} ${had ? 'taken out of' : 'added to'} your closet`)
    }
    return wearsAll(outfit) ? openEditor(outfit.lead, tile.firstElementChild) : putOnOutfit(outfit)
  }
  const { id } = tile.dataset
  if (e.target.closest('.add') && isOpen(id)) {
    sound.play(owns(id) ? 'off' : 'add')
    owns(id) ? state.owned = state.owned.filter((o) => o !== id) : own([id])
    markTiles()
    save()
    return say(`${ITEMS.get(id).name} ${owns(id) ? 'added to' : 'taken out of'} your closet`)
  }
  if (game && !isOpen(id)) {
    sound.play('locked')
    return showNote(`${ITEMS.get(id).name} ${howOf(id)}.`)
  }
  if (tip.className === 'low') hideTip(false)
  const pick = tile.firstElementChild
  isWorn(id) ? openEditor(id, pick) : putOn(id)
})
rail.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (b) openEditor(b.dataset.id, b)
})
rail.addEventListener('scroll', () => hideTip(false))
cast.addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (!b) return
  if (b.dataset.who !== 'me') return become(b.dataset.who)
  const made = meOf(him())
  if (!made || isMe()) return maker.open(made, { him: him() })
  restylePerson(made, 'This is you')
})
const onFigure = (e) => {
  const box = avatar.getBoundingClientRect()
  return [((e.clientX - box.left) / box.width) * CANVAS.w, ((e.clientY - box.top) / box.height) * CANVAS.h]
}
let swipe = null
let swiped = false
stage.addEventListener('pointerdown', (e) => {
  // A touch that starts in the closet is handled there, not as a click.
  swiped = home && !editing && !panel
  if (swiped) return room.classList.contains('open') && closetRoom.pick.down(e)
  swipe = e.target.closest('#rail, button') || editing || panel || home ? null : { x: e.clientX, y: e.clientY }
})
stage.addEventListener('pointermove', (e) => {
  if (home) return closetRoom.pick.move(e)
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
  if (e.target.closest('#rail, #top, button') || swiped) return
  if (panel) return closeSheet()
  const id = itemAt(...onFigure(e))
  id ? openEditor(id, null) : closeEditor()
})
tip.addEventListener('click', () => hideTip(true))

function chooseTab(i, chip = null) {
  tab = i
  boutique = false // the tab always opens on its front page
  group = chip
  renderTabs()
  renderChips()
  renderGrid()
  tabs.children[i].scrollIntoView({ block: 'nearest', inline: 'center' })
}
tabs.addEventListener('click', (e) => e.target.dataset.i && chooseTab(+e.target.dataset.i))
tabs.addEventListener('keydown', (e) => {
  const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
  if (!by) return
  chooseTab((tab + by + TABS.length) % TABS.length)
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
  palette.clear()
  refreshEditor()
})
$('prints').addEventListener('click', (e) => {
  const b = e.target.closest('button')
  if (b) restyle({ print: b.dataset.print })
})
$('ways').addEventListener('click', (e) => {
  const way = e.target.dataset.way
  if (!way) return
  const [color, s] = way.split(' ')
  restyle({ color, shade: +s })
  $('ways').querySelector('[aria-pressed="true"]').focus({ preventScroll: true })
})
$('mix-clear').addEventListener('click', () => { palette.clear(); $('ed-name').focus({ preventScroll: true }) })
$('undo').addEventListener('click', undo)
$('openers').addEventListener('click', (e) => {
  const { id } = e.target.closest('button')?.dataset ?? {}
  if (!id) return
  sound.play('fabric')
  state.looks[id] = { ...lookOf(id), over: !lookOf(id).over }
  say(wornOpen(ITEMS.get(id), lookOf(id)) ? 'Open' : 'Closed')
  renderRail()
  for (const c of grid.querySelectorAll(`[data-id="${id}"] canvas`)) drawThumb(c, ITEMS.get(id), lookOf(id), him())
  paintAvatar()
  save()
  $('openers').querySelector(`[data-id="${id}"]`)?.focus({ preventScroll: true })
})
shade.addEventListener('change', () => sound.play('paint'))
shade.addEventListener('input', () => restyle({ shade: +shade.value }))
// Some phones move a slider only by its handle, so a finger anywhere on it is followed here.
const slide = (e) => {
  const box = shade.getBoundingClientRect()
  const to = Math.round(Math.min(100, Math.max(0, ((((e.clientX - box.left) / box.width) * 300 - 20) / 260) * 100)))
  if (to !== +shade.value) restyle({ shade: to })
}
shade.addEventListener('pointerdown', (e) => {
  if (e.button > 0 || !e.isPrimary) return
  e.preventDefault()
  sliding = true
  shade.setPointerCapture(e.pointerId)
  slide(e)
})
shade.addEventListener('pointermove', (e) => sliding && slide(e))
for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) shade.addEventListener(type, () => {
  if (!sliding) return
  sliding = false
  sound.play('paint')
  save()
})
shade.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false })
$('tuck').addEventListener('click', (e) => e.target.dataset.over && restyle({ over: e.target.dataset.over === '1' }))
$('done').addEventListener('click', closeEditor)
$('off').addEventListener('click', () => {
  const it = ITEMS.get(editing)
  delete state.worn[it.slot]
  sound.play('off')
  closeEditor()
  changed()
  if (home) closetRoom.render()
  say(`${it.name} off`)
})
addEventListener('keydown', (e) => {
  if (e.key !== 'Escape' || deck.open || maker.isOpen) return
  e.preventDefault() // or the same key would close the brief again
  if ($('late').open) return // that needs an answer
  editing ? closeEditor() : panel ? closeSheet() : game ? deck.brief() : home || leaveStore(false)
})

// The store opens taller by tapping or dragging its handle.
function stretch(tall) {
  closet.classList.toggle('tall', tall)
  $('go').hidden = tall
  grip.setAttribute('aria-expanded', tall)
  grip.setAttribute('aria-label', tall ? 'Shrink store' : 'Expand store')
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

let laidOut = false
const resized = new ResizeObserver(() => {
  layoutArcs()
  if (laidOut) hideTip(false)
  laidOut = true
  aim()
})

restore()
TABS = DEPARTMENTS[+him()]
receive()
forget()
decorateCards(state.decor, state.decorHim)
renderTabs()
renderChips()
renderGrid()
renderRail()
renderMe()
resized.observe(room)
paintAvatar().then(() => room.classList.add('ready'))
// Once the closet is open, whoever is in the other department gets dressed too.
goHome().then(() => setTimeout(() => game || warm(state.other, state.other.worn, lookOf), 300))
resumeGame()
