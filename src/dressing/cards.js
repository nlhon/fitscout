// A finished look as a card: its name, points, trade code and picture.
import { CHARACTERS, CONFLICTS, HAIR, HAIR_COLORS, ITEMS, PRINTS, SKINS } from './catalog.js'
import { PAINTS, isColor, swatch } from './color.js'
import { drawPortrait, makeCanvas, plainDecor } from './art.js'

export const CARD = { w: 750, h: 1050 }
const LIMIT = 60
const KEY = 'dressing-room-cards-v1'

// Names are picked from these, never typed, so nothing personal can end up on
// a card that is passed around. Only add to the ends: codes refer to them.
const FIRST = ['Sunday', 'Rooftop', 'Paper', 'Rainy day', 'Front row', 'Corner shop', 'Backstage', 'Garden', 'Late train', 'Birthday', 'Museum', 'Holiday']
const LAST = ['parade', 'errand', 'encore', 'postcard', 'matinee', 'riot', 'daydream', 'detour', 'picnic', 'disco', 'portrait', 'getaway']

export const STATS = [
  { id: 'bold', name: 'Bold', why: 'Bright colors and lots of prints.' },
  { id: 'match', name: 'Match', why: 'Colors that belong together.' },
  { id: 'layers', name: 'Layers', why: 'How many pieces she is wearing.' },
  { id: 'feel', name: 'Feel', why: 'Different fabrics in one look.' },
]

const any = (list) => list[Math.floor(Math.random() * list.length)]
export const newName = () => [Math.floor(Math.random() * FIRST.length), Math.floor(Math.random() * LAST.length)]
export const title = (card) => `${FIRST[card.name[0]]} ${LAST[card.name[1]]}`

export const defaultLook = (id) => {
  const it = ITEMS.get(id)
  return { color: it.color, shade: it.shade, fabric: it.fabrics[0], print: it.print ?? 'plain', over: false }
}
/** A saved or received look, or null if it does not fit the item. */
export function cleanLook(id, look) {
  const it = ITEMS.get(id)
  if (!it?.fabrics.includes(look?.fabric) || !isColor(look.color) || !(look.shade >= 0 && look.shade <= 100)) return null
  return { color: look.color, shade: Math.round(look.shade), fabric: look.fabric, print: it.printable && Object.hasOwn(PRINTS, look.print) ? look.print : 'plain', over: !!look.over }
}

/** Someone's hair, tidied: only what the lists know, and no scarf on those who never had one. */
export function cleanPerson({ who, hair, dye, skin }) {
  const c = CHARACTERS.find((p) => p.id === who) ?? CHARACTERS[0]
  const tone = SKINS.some((s) => s.id === skin) ? skin : null
  let style = HAIR.some((h) => h.id === hair) && (hair !== 'scarf' || c.scarf) ? hair : 'own'
  // Her own hair is painted together with her own skin, so another skin color needs another hairstyle.
  if (tone && (style === 'own' || style === 'scarf')) style = 'waves'
  return { who: c.id, skin: tone, hair: style, dye: style !== 'scarf' && HAIR_COLORS.some((h) => h.id === dye) ? dye : null }
}

export function makeCard(person, worn, lookOf, name = newName()) {
  const looks = Object.fromEntries(Object.values(worn).map((id) => [id, cleanLook(id, lookOf(id))]))
  return { ...cleanPerson(person), worn: { ...worn }, looks, name }
}

/* ---------- trade codes ---------- */

const sum = (text) => {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619)
  return (h >>> 0).toString(36).slice(-4).padStart(4, '0')
}
// Codes from before hairstyles have no hair in them: she is as she was painted.
const asPainted = (who) => (CHARACTERS.find((c) => c.id === who).scarf ? 'scarf' : 'own')
const hairCode = ({ who, hair, dye, skin }) => (skin ? [hair, dye, skin] : hair === asPainted(who) && !dye ? [] : [hair, dye])
export function encode(card) {
  const items = Object.values(card.worn).sort().map((id) => {
    const l = card.looks[id]
    return [id, l.color, l.shade, l.fabric, l.print, l.over ? 1 : 0]
  })
  const body = btoa(JSON.stringify([card.who, card.name, items, ...hairCode(card)])).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '')
  return `LOOK.${body}.${sum(body)}`
}
/** Finds a code in any pasted text. Returns a card, or null. */
export function decode(text) {
  const m = /LOOK\.([\w-]{20,4000})\.([a-z0-9]{4})/.exec(String(text).replace(/\s+/g, ''))
  if (!m || sum(m[1]) !== m[2]) return null
  try {
    const [who, name, items, hair, dye, skin] = JSON.parse(atob(m[1].replaceAll('-', '+').replaceAll('_', '/')))
    if (!CHARACTERS.some((c) => c.id === who) || !(name[0] in FIRST) || !(name[1] in LAST)) return null
    const [worn, looks] = [{}, {}]
    for (const [id, color, shade, fabric, print, over] of items) {
      const look = cleanLook(id, { color, shade, fabric, print, over })
      const slot = ITEMS.get(id)?.slot
      if (!look || worn[slot] || (CONFLICTS[slot] ?? []).some((s) => worn[s])) return null
      worn[slot] = id
      looks[id] = look
    }
    return Object.keys(worn).length ? { ...cleanPerson({ who, hair: hair ?? asPainted(who), dye, skin }), worn, looks, name: [+name[0], +name[1]] } : null
  } catch {
    return null
  }
}

/* ---------- points ---------- */

const clamp = (v) => Math.max(10, Math.min(99, Math.round(v)))
export function points(card) {
  const looks = Object.values(card.looks)
  const paint = looks.map((l) => {
    const { h, c } = swatch(l.color)
    const vivid = c * (1 - Math.abs(l.shade - 50) / 75)
    return { h: (h * Math.PI) / 180, vivid }
  })
  const total = paint.reduce((t, p) => t + p.vivid, 0)
  const pull = Math.hypot(paint.reduce((t, p) => t + p.vivid * Math.cos(p.h), 0), paint.reduce((t, p) => t + p.vivid * Math.sin(p.h), 0))
  const prints = looks.filter((l) => l.print !== 'plain').map((l) => l.print)
  const kinds = new Set(prints).size
  return {
    bold: clamp((total / looks.length) * 330 + prints.length * 12),
    match: clamp(28 + 66 * (total > 0.04 ? pull / total : 1) - Math.max(0, kinds - 1) * 9),
    layers: clamp(8 + looks.length * 11),
    feel: clamp(6 + new Set(looks.map((l) => l.fabric)).size * 19),
  }
}

/** A look put together by the house, to play against. */
export function houseCard() {
  const by = (slot) => any([...ITEMS.values()].filter((it) => it.slot === slot)).id
  const slots = [...(Math.random() < 0.4 ? ['dress'] : ['top', 'bottom']), 'shoes', ...['outer', 'hat', 'bag', 'glasses', 'scarf', 'legwear'].filter(() => Math.random() < 0.38)]
  const worn = Object.fromEntries(slots.map((s) => [s, by(s)]))
  const lookOf = (id) => {
    const it = ITEMS.get(id)
    return { color: any(PAINTS), shade: 25 + Math.floor(Math.random() * 45), fabric: any(it.fabrics), print: Math.random() < 0.35 ? any(Object.keys(PRINTS)) : 'plain', over: false }
  }
  return makeCard({ who: any(CHARACTERS).id, hair: any(HAIR).id }, worn, lookOf)
}

/* ---------- the collection, kept in this browser ---------- */

export function loadCards() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    return saved.map(({ code, from }) => ({ ...decode(code), from: ['trade', 'rival'].includes(from) ? from : 'me' })).filter((c) => c.who).slice(0, LIMIT)
  } catch {
    return []
  }
}
export function saveCards(cards) {
  try {
    localStorage.setItem(KEY, JSON.stringify(cards.map((c) => ({ code: encode(c), from: c.from }))))
    return true
  } catch {
    return false
  }
}
export const isFull = (cards) => cards.length >= LIMIT

/* ---------- the picture ---------- */

const FONT = "'Instrument Sans Variable', system-ui, sans-serif"
const pictures = new Map()

// Cards in this album are shown in this closet, however it is decorated.
let decor = plainDecor()
export function decorateCards(next) {
  if (JSON.stringify(next) === JSON.stringify(decor)) return
  decor = { ...next }
  pictures.clear()
}

/** The card as a 750 x 1050 canvas. Copies of the same card share one. */
export function picture(card) {
  const code = encode(card)
  if (!pictures.has(code)) {
    // One at a time, so that a full collection does not freeze the page.
    const job = (picture.last ?? Promise.resolve()).then(() => paint(card))
    picture.last = job.catch(() => {})
    pictures.set(code, job)
    if (pictures.size > LIMIT + 20) pictures.delete(pictures.keys().next().value)
  }
  return pictures.get(code)
}

/** The same card painted twice as large, for looking at it up close. */
export const closeUp = (card) => paint(card, 2)

async function paint(card, scale = 1) {
  const c = makeCanvas(CARD.w * scale, CARD.h * scale)
  const ctx = c.getContext('2d')
  ctx.scale(scale, scale)
  await document.fonts?.load(`600 40px ${FONT}`).catch(() => {})
  ctx.beginPath()
  ctx.roundRect(0, 0, CARD.w, CARD.h, 40)
  ctx.fillStyle = '#fff'
  ctx.fill()
  const art = { x: 26, y: 66, w: CARD.w - 52, h: 772 }
  ctx.save()
  ctx.beginPath()
  ctx.roundRect(art.x, art.y, art.w, art.h, 20)
  ctx.clip()
  await drawPortrait(ctx, art, card, card.worn, (id) => card.looks[id], defaultLook, decor)
  ctx.restore()
  ctx.strokeStyle = '#111'
  ctx.lineWidth = 4
  ctx.beginPath()
  ctx.roundRect(art.x, art.y, art.w, art.h, 20)
  ctx.stroke()
  ctx.fillStyle = '#111'
  ctx.textAlign = 'center'
  ctx.font = `650 24px ${FONT}`
  ctx.letterSpacing = '7px'
  ctx.fillText('AURRA STYLE', CARD.w / 2 + 3, 47)
  ctx.letterSpacing = '0px'
  ctx.font = `600 46px ${FONT}`
  ctx.fillText(title(card), CARD.w / 2, 898)
  const p = points(card)
  STATS.forEach((s, i) => {
    const x = 26 + ((i + 0.5) * art.w) / 4
    ctx.font = `650 54px ${FONT}`
    ctx.fillText(p[s.id], x, 974)
    ctx.font = `500 25px ${FONT}`
    ctx.fillText(s.name, x, 1010)
  })
  ctx.lineWidth = 2
  ctx.strokeStyle = '#d0d0d0'
  for (const i of [1, 2, 3]) {
    const x = 26 + (i * art.w) / 4
    ctx.beginPath()
    ctx.moveTo(x, 932)
    ctx.lineTo(x, 1012)
    ctx.stroke()
  }
  ctx.beginPath()
  ctx.roundRect(1, 1, CARD.w - 2, CARD.h - 2, 39)
  ctx.stroke()
  return c
}

/** Points in words, for people who cannot see the picture. */
export function describe(card) {
  const p = points(card)
  const wearing = Object.values(card.worn).map((id) => ITEMS.get(id).name).join(', ')
  return `${title(card)}. Wearing ${wearing}. ${STATS.map((s) => `${s.name} ${p[s.id]}`).join(', ')}.`
}
