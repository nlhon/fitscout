// How a card match is scored: the four numbers, the themes, and the reason for
// each point. No pictures here, so it can be run and tuned on its own.
import { FABRICS, ITEMS, PRINTS } from './catalog.js'
import { colorName, swatch } from './color.js'

export const STATS = [
  { id: 'bold', name: 'Bold', why: 'Bright colors, and up to two prints.' },
  { id: 'match', name: 'Match', why: 'Colors that belong together.' },
  { id: 'layers', name: 'Layers', why: 'A coat, scarf or tights over the outfit, with one or two extras. More extras cost points.' },
  { id: 'feel', name: 'Feel', why: 'A different fabric for each piece. Repeats cost points.' },
]
export const CLUE = 12 // points for each thing a theme asks for

const clamp = (v) => Math.max(10, Math.min(99, Math.round(v)))
const upper = (s) => s[0].toUpperCase() + s.slice(1)
const list = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`)
const vivid = (l) => swatch(l.color).c * (1 - Math.abs(l.shade - 50) / 75)
const nameOf = (id) => ITEMS.get(id).name.toLowerCase()

/** Each number of a card, with the reason for it: { bold: { value, why }, ... } */
export function explain(card) {
  const ids = Object.values(card.worn)
  const pieces = ids.map((id) => ({ id, slot: ITEMS.get(id).slot, look: card.looks[id], v: vivid(card.looks[id]) }))
  const total = pieces.reduce((t, p) => t + p.v, 0)

  // The piece that is seen first: a bright dress before bright glasses.
  const eye = (p) => p.v * (['outer', 'top', 'bottom', 'dress'].includes(p.slot) ? 1 : 0.6)
  const loud = pieces.reduce((a, b) => (eye(b) > eye(a) ? b : a))
  const prints = pieces.map((p) => p.look.print).filter((p) => p !== 'plain')
  const kinds = [...new Set(prints)]
  const printed = prints.length ? `, plus ${kinds.length > 1 ? `${kinds.length} prints` : PRINTS[kinds[0]].name.toLowerCase()}` : ''
  const color = `${colorName(loud.look.color).replace(' mix', '')} ${nameOf(loud.id)}`
  const bold = {
    value: clamp(10 + (total / pieces.length) * 270 + Math.min(2, prints.length) * 9),
    why: (loud.v > 0.08 ? color : 'Quiet colors') + (printed || (loud.v > 0.08 ? '' : ', no prints')),
  }

  const angle = (p) => (swatch(p.look.color).h * Math.PI) / 180
  const pull = Math.hypot(pieces.reduce((t, p) => t + p.v * Math.cos(angle(p)), 0), pieces.reduce((t, p) => t + p.v * Math.sin(angle(p)), 0))
  const calm = total <= 0.04
  const agree = calm ? 0.85 : pull / total
  const match = {
    value: clamp(20 + 74 * agree - Math.max(0, kinds.length - 1) * 9),
    why: kinds.length > 2 ? `${kinds.length} prints compete` : calm ? 'Calm neutrals' : agree > 0.85 ? 'One color family' : agree > 0.5 ? 'Colors mostly agree' : agree > 0.3 ? 'A mix of colors' : 'Colors pull apart',
  }

  const has = (slot) => pieces.find((p) => p.slot === slot)
  const over = ['outer', 'scarf', 'legwear'].map(has).filter(Boolean)
  const extras = pieces.filter((p) => ['hat', 'glasses', 'necklace', 'bracelet', 'gloves', 'belt', 'bag'].includes(p.slot)).length
  const layers = {
    value: clamp(24 + (has('outer') ? 28 : 0) + (has('scarf') ? 15 : 0) + (has('legwear') ? 15 : 0) + Math.min(2, extras) * 9 - Math.max(0, extras - 2) * 12),
    why: extras > 2 ? `${extras} extras are too many` : over.length ? upper(list(over.map((p) => nameOf(p.id)))) + (extras ? `, ${extras} extra${extras > 1 ? 's' : ''}` : '') : extras ? `${extras} extra${extras > 1 ? 's' : ''}, no coat or scarf` : 'No coat, scarf or extras',
  }

  const cloth = [...new Set(pieces.map((p) => p.look.fabric))]
  const share = (cloth.length - 1) / (Math.max(3, pieces.length) - 1)
  const feel = {
    value: clamp(6 + 70 * share),
    why: cloth.length === 1 ? `All ${FABRICS[cloth[0]].name.toLowerCase()}` : cloth.length > 3 ? `${cloth.length} fabrics in ${pieces.length} pieces` : upper(list(cloth.map((f) => FABRICS[f].name.toLowerCase()))),
  }
  return { bold, match, layers, feel }
}
export const points = (card) => Object.fromEntries(Object.entries(explain(card)).map(([id, s]) => [id, s.value]))

/* ---------- themes ---------- */

// A clue is met if any one piece fits it.
const wears = (...ids) => (id) => ids.includes(id)
const slot = (name) => (id) => ITEMS.get(id).slot === name
const cloth = (...names) => (id, look) => names.includes(look.fabric)
const print = (...names) => (id, look) => names.includes(look.print)
const bright = (id, look) => vivid(look) > 0.14
const pale = (id, look) => look.shade < 30
const dark = (id, look) => look.shade > 72
const boots = wears('ankle-boots', 'knee-boots', 'thigh-boots')
const HEELS = ['pointed-heels', 'strappy-heels', 'platform-heels', 'slingback-heels', 'lace-up-heels', 'ball-heels']
const heels = wears(...HEELS)

export const THEMES = [
  { id: 'storm', name: 'Stormy walk', clues: [['a coat or jacket', slot('outer')], ['boots', boots], ['a hat with a brim', wears('bucket-hat', 'ball-cap', 'wide-brim-hat')]] },
  { id: 'gallery', name: 'Gallery opening', clues: [['something dark', dark], ['heels', heels], ['glasses or jewelry', (id) => ['glasses', 'necklace', 'bracelet'].includes(ITEMS.get(id).slot)]] },
  { id: 'market', name: 'Flower market', clues: [['a floral print', print('floral')], ['a dress or skirt', (id) => ITEMS.get(id).slot === 'dress' || ['mini-skirt', 'pleated-midi', 'slip-skirt', 'bubble-skirt'].includes(id)], ['a bag', slot('bag')]] },
  { id: 'dance', name: 'Dance floor', clues: [['a bright color', bright], ['silk or metal', cloth('silk', 'metal')], ['heels', heels]] },
  { id: 'snow', name: 'First snow', clues: [['wool or knit', cloth('wool', 'knit')], ['a scarf or tights', wears('neck-scarf', 'tights', 'fishnets')], ['boots', boots]] },
  { id: 'meeting', name: 'Big meeting', clues: [['a blazer or button shirt', wears('blazer', 'power-blazer', 'button-shirt')], ['trousers or pants', wears('pleated-trousers', 'slim-pants', 'cargo-pants')], ['loafers or heels', wears('loafers', ...HEELS)]] },
  { id: 'beach', name: 'Beach morning', clues: [['linen', cloth('linen')], ['shades', wears('cat-sunglasses', 'shield-shades')], ['shorts or a short skirt or dress', wears('tailored-shorts', 'mini-skirt', 'bubble-skirt', 'shift-mini', 'skater-dress', 'balloon-mini')]] },
  { id: 'coffee', name: 'Coffee date', clues: [['stripes, dots or a check', print('stripes', 'dots', 'check')], ['a beret or scarf', wears('beret', 'neck-scarf')], ['flats or loafers', wears('ballet-flats', 'loafers')]] },
  { id: 'rock', name: 'Rock concert', clues: [['leather', cloth('leather')], ['leopard or brushstrokes', print('leopard', 'brush')], ['jeans or a mini skirt', wears('straight-jeans', 'wide-jeans', 'mini-skirt')]] },
  { id: 'lazy', name: 'Lazy afternoon', clues: [['something pale', pale], ['knit or cotton', cloth('knit', 'cotton')], ['sneakers or flats', wears('low-sneakers', 'chunky-sneakers', 'ballet-flats')]] },
]

/** What a card has that the theme asks for: { bonus, met: ['boots', ...] } */
export function suits(card, theme) {
  const met = theme.clues.filter(([, fits]) => Object.values(card.worn).some((id) => fits(id, card.looks[id]))).map(([name]) => name)
  return { met, bonus: met.length * CLUE }
}
const KEY = 'dressing-room-match-v1'
/**
 * Three different themes, one for each round. They stay the same until a match
 * starts, so there is time to dress for them. fresh: forget them.
 */
export function nextThemes(fresh) {
  try {
    if (fresh) localStorage.removeItem(KEY)
    const kept = JSON.parse(localStorage.getItem(KEY)).map((id) => THEMES.find((t) => t.id === id))
    if (kept.length === 3 && new Set(kept).size === 3 && kept.every(Boolean)) return kept
  } catch { /* none kept */ }
  const themes = newThemes()
  try {
    localStorage.setItem(KEY, JSON.stringify(themes.map((t) => t.id)))
  } catch { /* not kept, then */ }
  return themes
}
export function newThemes() {
  const left = [...THEMES]
  return [0, 1, 2].map(() => left.splice(Math.floor(Math.random() * left.length), 1)[0])
}
export const wants = (theme) => theme.clues.map(([name]) => name)
