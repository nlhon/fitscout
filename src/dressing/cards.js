// A finished look as a card: its name, trade code and picture.
import { CHARACTERS, CONFLICTS, fits, HAIR, HAIR_COLORS, HOUSE, isHim, ITEMS, PRINTS, RETIRED, SKINS } from './catalog.js'
import { CHALLENGES } from './challenges.js'
import { isColor } from './color.js'
import { lookWorn } from './designer.js'
import { drawPortrait, makeCanvas, plainDecor } from './art.js'
import { rivalLook, traits } from './judge.js'

export const CARD = { w: 750, h: 1050 }
const LIMIT = 60
const KEY = 'dressing-room-cards-v1'

// Names are picked from these, never typed, so nothing personal can end up on
// a card that is passed around. Only add to the ends: codes refer to them.
const FIRST = ['Sunday', 'Rooftop', 'Paper', 'Rainy day', 'Front row', 'Corner shop', 'Backstage', 'Garden', 'Late train', 'Birthday', 'Museum', 'Holiday']
const LAST = ['parade', 'errand', 'encore', 'postcard', 'matinee', 'riot', 'daydream', 'detour', 'picnic', 'disco', 'portrait', 'getaway']

const any = (list) => list[Math.floor(Math.random() * list.length)]
export const newName = () => [Math.floor(Math.random() * FIRST.length), Math.floor(Math.random() * LAST.length)]
// A look dressed for a challenge is called after it: the third part of its name says which.
const played = (name) => CHALLENGES.find((c) => c.id === name[2])
export const nameFor = (challenge) => [0, 0, challenge.id]
export const isPlayed = (card) => !!played(card.name)
export const title = (card) => played(card.name)?.name ?? `${FIRST[card.name[0]]} ${LAST[card.name[1]]}`

export const defaultLook = (id) => {
  const it = ITEMS.get(id)
  return { color: it.color, shade: it.shade, fabric: it.fabrics[0], print: it.print ?? 'plain', over: !!it.over }
}
/** A saved or received look, or null if it does not fit the item. */
export function cleanLook(id, look) {
  const it = ITEMS.get(id)
  if (!it?.fabrics.includes(look?.fabric) || !isColor(look.color) || !(look.shade >= 0 && look.shade <= 100)) return null
  // Pieces of a house come only in their own colors.
  const [, color, shade] = it.ways ? it.ways.find(([, c, s]) => c === look.color && s === Math.round(look.shade)) ?? it.ways[0] : ['', look.color, Math.round(look.shade)]
  return { color, shade, fabric: look.fabric, print: it.printable && Object.hasOwn(PRINTS, look.print) ? look.print : 'plain', over: !!look.over }
}

/** Someone's hair, tidied: only what the lists know, and no scarf on those who never had one. */
export function cleanPerson({ who, hair, dye, skin }) {
  const gone = Object.hasOwn(RETIRED, who ?? '') && RETIRED[who]
  if (gone) [who, skin, hair] = [gone.who, skin ?? gone.skin, HAIR.some((h) => h.id === hair && h.id !== 'own' && h.id !== 'scarf') ? hair : gone.hair]
  const c = CHARACTERS.find((p) => p.id === who) ?? CHARACTERS[0]
  const tone = SKINS.some((s) => s.id === skin) ? skin : null
  // Men have only their own hair so far, in any color.
  if (c.him) return { who: c.id, skin: tone, hair: 'own', dye: HAIR_COLORS.some((h) => h.id === dye) ? dye : null }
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
const asPainted = (who) => (CHARACTERS.find((c) => c.id === who)?.scarf ? 'scarf' : 'own')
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
    if (!(CHARACTERS.some((c) => c.id === who) || Object.hasOwn(RETIRED, who)) || !(name[0] in FIRST) || !(name[1] in LAST)) return null
    const [worn, looks] = [{}, {}]
    for (const [id, color, shade, fabric, print, over] of items) {
      const look = cleanLook(id, { color, shade, fabric, print, over })
      const slot = ITEMS.get(id)?.slot
      if (!look || !fits(id, isHim(who)) || worn[slot] || (CONFLICTS[slot] ?? []).some((s) => worn[s])) return null
      worn[slot] = id
      looks[id] = look
    }
    return Object.keys(worn).length ? { ...cleanPerson({ who, hair: hair ?? asPainted(who), dye, skin }), worn, looks, name: [+name[0], +name[1], ...(played(name) ? [name[2]] : [])] } : null
  } catch {
    return null
  }
}

/* ---------- cards from the house ---------- */

/** The rival's look for a challenge: the best of a few. not: who the player is. */
export function rivalCard(challenge, weather, tries, not, asks) {
  const him = isHim(not)
  const { worn, looks } = rivalLook(challenge, weather, tries, him, asks)
  return makeCard({ who: any(CHARACTERS.filter((c) => c.id !== not && !!c.him === him)).id, hair: any(HAIR.filter((h) => h.id !== 'scarf')).id }, worn, (id) => looks[id], nameFor(challenge))
}

/* ---------- the collection, kept in this browser ---------- */

export function loadCards() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    return saved.map(({ code, from }) => ({ ...decode(code), from: ['trade', 'rival', 'idea'].includes(from) ? from : 'me' })).filter((c) => c.who).slice(0, LIMIT)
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

// Cards in this album are shown in these closets, hers and his, however they are decorated.
let decors = [plainDecor(), plainDecor(true)]
export function decorateCards(...next) {
  if (JSON.stringify(next) === JSON.stringify(decors)) return
  decors = structuredClone(next)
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
  await drawPortrait(ctx, art, card, card.worn, (id) => card.looks[id], defaultLook, decors[+isHim(card.who)])
  ctx.restore()
  const designer = lookWorn(card.worn)
  if (designer) {
    const mark = designer.house ? HOUSE.name.toUpperCase() : 'DESIGNER'
    ctx.font = `650 21px ${FONT}`
    ctx.letterSpacing = '3px'
    const w = ctx.measureText(mark).width + 30
    ctx.fillStyle = '#111'
    ctx.fillRect(art.x + 20, art.y + 20, w, 40)
    ctx.fillStyle = '#fff'
    ctx.textAlign = 'left'
    ctx.fillText(mark, art.x + 36, art.y + 48)
    ctx.letterSpacing = '0px'
  }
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
  traits(card).forEach(([name, word], i) => {
    const x = 26 + ((i + 0.5) * art.w) / 4
    ctx.font = `500 24px ${FONT}`
    ctx.fillText(name, x, 958)
    ctx.font = `650 31px ${FONT}`
    ctx.fillText(word, x, 998, art.w / 4 - 14)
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

/** The card in words, for people who cannot see the picture. */
export function describe(card) {
  const wearing = Object.values(card.worn).map((id) => ITEMS.get(id).name).join(', ')
  return `${title(card)}. ${lookWorn(card.worn) ? (lookWorn(card.worn).house ? `${HOUSE.name} look. ` : 'Designer look. ') : ''}Wearing ${wearing}. ${traits(card).map(([name, word]) => `${name}: ${word}`).join(', ')}.`
}
