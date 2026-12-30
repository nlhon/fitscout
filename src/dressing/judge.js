// How a look is judged for a challenge: four marks out of 25. Every point that is
// lost has a reason with a name, and stylist.js puts it into words. No pictures
// here, so it can be tuned alone.
import { CLOSET, CLOSET_MEN, fits, isHim, ITEMS } from './catalog.js'
import { swatch } from './color.js'
import { isDesigner, isOpen } from './designer.js'

export const MARKS = [
  { id: 'creativity', name: 'Creativity' },
  { id: 'weather', name: 'Weather' },
  { id: 'event', name: 'Event' },
  { id: 'goal', name: 'Goal and best dressed' },
]
const FULL = 25
// Small misses cost more than their share, so that a careful look stands out.
const STRICT = 2

/* ---------- what is known about each piece ---------- */

// id: [warmth, how dressy 0-4, notes]. A piece that is missing here counts as
// an ordinary one. Notes: statement, tailored, romantic, playful; for shoes
// also thin (a thin heel), heel (any other heel), open; for glasses, shades.
const FACTS = {
  'corset-top': [1, 3, 'statement tailored'], 'drape-top': [1.5, 3, 'statement romantic'], 'boxy-tee': [1.5, 1.1, ''], 'baby-tee': [1, 0.9, 'playful'],
  'button-shirt': [2, 2.3, 'tailored'], 'wrap-blouse': [2, 2.4, 'romantic'], 'crew-sweater': [3.8, 1.5, 'romantic'], turtleneck: [3.8, 2.3, 'tailored'], 'ribbed-tank': [0.5, 0.9, ''], 'silk-cami': [0.6, 2.2, 'romantic'],
  'straight-jeans': [2.4, 1.9, ''], 'wide-jeans': [2.4, 1.8, ''], 'pleated-trousers': [2.4, 2.6, 'tailored'], 'slim-pants': [2.2, 2.2, 'tailored'], 'cargo-pants': [2.4, 1.6, 'statement playful'],
  'mini-skirt': [0.5, 1.9, 'playful'], 'pleated-midi': [1.5, 2.3, 'romantic'], 'slip-skirt': [1.4, 2.3, 'romantic'], 'bubble-skirt': [0.6, 2.3, 'statement playful'], 'tailored-shorts': [0.5, 1.7, 'tailored'],
  'shift-mini': [2, 2.2, 'tailored'], 'skater-dress': [2, 1.9, 'playful romantic'], 'balloon-mini': [1.3, 2.9, 'statement playful'], 'slip-midi': [1.8, 2.6, 'romantic'], 'shirt-dress': [3, 2.1, 'tailored'],
  'column-maxi': [2.4, 3.4, 'tailored long'], 'tiered-maxi': [2.5, 1.9, 'romantic long'], 'slit-gown': [2.4, 3.6, 'statement long'],
  'teddy-crop': [3.8, 1.7, 'playful'], 'crop-jacket': [2.4, 1.8, 'playful'], bomber: [2.8, 1.3, 'playful'], 'faux-fur': [4.5, 2.6, 'statement playful'], blazer: [2.5, 2.6, 'tailored'], 'power-blazer': [2.5, 2.8, 'statement tailored'],
  trench: [3.4, 2.5, 'tailored'], 'wool-coat': [5, 2.5, 'tailored'], duster: [1.5, 2.1, 'romantic'], cape: [4, 3, 'statement'], cardigan: [2.8, 1.7, 'romantic'],
  'quilted-coat': [5, 3.2, 'statement tailored'], 'puffer-vest': [4.2, 1.8, 'statement playful'], 'rib-capelet': [2.8, 2.7, 'statement'], 'two-tone-blazer': [2.6, 3.1, 'statement tailored'],
  'cape-trench': [3.2, 2.7, 'statement tailored'], 'knit-cape-dress': [3.4, 2.9, 'statement romantic'], 'goddess-gown': [2.2, 3.9, 'statement romantic long'], 'draped-gown': [1.9, 3.5, 'statement romantic'],
  'wrap-trousers': [2.4, 2.6, 'tailored'], 'column-trousers': [2.4, 2.7, 'tailored'], 'knit-boots': [2.4, 2.4, 'heel boots statement'], 'wrap-boots': [2.7, 2.5, 'heel boots statement'],
  'pyramid-bag': [0, 2.8, 'statement tailored'], 'envelope-clutch': [0, 3.6, 'statement'], satchel: [0, 2.5, 'tailored'], 'mini-bag': [0, 2.7, 'tailored'], 'pouch-bag': [0, 2.8, 'statement'], 'facet-bag': [0, 3.1, 'statement'], 'flap-bag': [0, 2.6, 'tailored'],
  'low-sneakers': [1, 1, ''], 'chunky-sneakers': [1, 0.9, 'playful'], 'ballet-flats': [0.6, 2, 'romantic'], loafers: [1, 2.3, 'tailored'],
  'pointed-heels': [0.5, 3, 'thin tailored'], 'strappy-heels': [0.2, 3.1, 'thin open romantic'], 'platform-heels': [0.4, 2.6, 'heel statement playful'], 'slingback-heels': [0.3, 2.9, 'thin open romantic'], 'lace-up-heels': [0.2, 2.9, 'thin open statement romantic'], 'ball-heels': [0.3, 2.7, 'heel open statement'],
  'swirl-pumps': [0.7, 3.1, 'heel statement tailored'], 'fold-slingbacks': [0.4, 2.8, 'thin open tailored'], 'tie-sandals': [0.2, 3.3, 'thin open romantic'], 'pillow-mules': [0.3, 2.5, 'heel open statement playful'],
  'swirl-knit-boots': [2.2, 2.5, 'heel boots statement'], 'fold-boots': [2.4, 2.7, 'heel boots statement'], 'arch-boots': [1.8, 1.5, 'boots statement playful'], 'riding-boots': [2.4, 1.9, 'boots tailored'], 'spiral-thigh-boots': [2.8, 2.7, 'heel boots statement'],
  'ankle-boots': [1.6, 2.1, 'heel boots tailored'], 'knee-boots': [2.2, 2.2, 'heel boots tailored'], 'thigh-boots': [2.8, 2.5, 'heel boots statement'],
  'top-handle-bag': [0, 2.6, 'tailored'], 'chain-bag': [0, 2.8, ''], 'crescent-bag': [0, 2.1, 'playful'], 'box-clutch': [0, 3.3, 'statement'], 'bucket-bag': [0, 1.9, 'romantic'], 'shoulder-bag': [0, 2, ''], 'canvas-tote': [0, 1.1, ''],
  'gold-hoops': [0, 2.4, ''], 'amber-drops': [0, 2.4, ''], 'carved-drops': [0, 2.6, ''], 'tortoise-hoops': [0, 1.8, ''],
  'chunky-chain': [0, 2.5, 'statement'], 'layered-chains': [0, 2.4, ''], 'crystal-choker': [0, 3.2, 'statement romantic'], 'bib-necklace': [0, 2.5, 'statement playful'], 'pearl-necklace': [0, 2.7, 'romantic'], pendant: [0, 2.2, ''],
  'bangle-stack': [0, 2.3, 'playful'], 'sculpted-cuff': [0, 2.7, 'statement tailored'],
  'bubble-boucle': [4, 2, 'statement playful'], 'quilt-puffer': [4.7, 1.8, 'statement playful'], 'bubble-navy': [4.1, 2, 'statement'], 'gloss-puffer': [4.8, 1.8, 'statement playful'], 'stripe-puffer': [4.9, 1.6, 'statement'], 'braid-jacket': [4.4, 2.7, 'statement romantic'],
  'ombre-coat': [3.8, 3.7, 'statement tailored'], 'hooded-cape': [4.6, 2.8, 'statement romantic'], 'vinyl-coat': [2.9, 3, 'statement tailored'], 'lace-duster': [2.2, 2.9, 'statement romantic'], 'braid-poncho': [4, 2.6, 'statement'],
  'crochet-crop': [0.8, 2.7, 'statement romantic'], 'knit-bandeau': [0.5, 2.1, 'romantic'], 'rib-hoodie': [3.8, 1.3, ''], 'slash-sweater': [2.7, 1.6, 'statement playful'], 'zip-vest': [2.4, 2.2, 'tailored'],
  'pleat-trousers': [2.5, 2.3, 'tailored'], 'crease-trousers': [2.3, 2.6, 'tailored'], 'mermaid-skirt': [2.7, 3.4, 'statement romantic long'], 'abstract-skirt': [1.8, 2.9, 'statement romantic long'], 'lace-skirt': [1.4, 2.8, 'romantic long'],
  'cocoon-dress': [4, 2.6, 'statement'], 'pompom-dress': [3.4, 2.9, 'statement playful'], 'box-bag': [0, 2.7, 'tailored'], 'sun-hat': [0.3, 2.9, 'statement'], 'visor-shades': [0, 2, 'statement playful shades'],
  'wide-brim-hat': [0.3, 2.2, 'statement'], 'head-wrap': [0.5, 1.8, ''], beret: [0.8, 1.9, 'romantic'], 'bucket-hat': [0.4, 0.9, 'playful'], 'ball-cap': [0.3, 0.6, 'playful'],
  'shield-shades': [0, 1.7, 'statement playful shades'], 'round-glasses': [0, 2.1, ''], 'cat-sunglasses': [0, 2, 'playful shades'],
  'opera-gloves': [1, 3.4, 'statement'], 'corset-belt': [0.4, 2.5, 'statement tailored'], 'chain-belt': [0, 2.4, ''], 'slim-belt': [0, 2.1, 'tailored'],
  'neck-scarf': [1, 2.1, 'romantic'], fishnets: [0.3, 1.9, 'playful'], tights: [1, 2.2, ''],
  // Menswear.
  'crew-tee': [1.4, 1.1, ''], 'boxy-crew': [1.6, 1, ''], 'rolled-shirt': [2, 2.7, 'tailored'], 'camp-shirt': [1.3, 1.8, 'romantic'], 'leaf-shirt': [1.4, 2.2, 'statement playful'], 'knit-polo': [1.8, 2.2, 'romantic'],
  'roll-neck': [3.8, 2.8, 'tailored'], 'track-top': [3.4, 1.3, 'playful'], 'indigo-jeans': [2.4, 1.9, ''], 'washed-jeans': [2.4, 1.8, ''], 'damask-jeans': [2.4, 2.2, 'statement'], 'crease-chinos': [2.2, 2.4, 'tailored'],
  'flannel-trousers': [2.7, 2.6, 'tailored'], 'wide-pleats': [2.3, 2.7, 'tailored'], 'pleated-navy': [2.4, 2.7, 'tailored'], 'pleated-brown': [2.4, 2.7, 'tailored'], 'tapered-trousers': [2.4, 2.6, 'tailored'], 'field-cargos': [2.4, 1.2, 'playful'],
  'work-trousers': [2.4, 1.4, ''], 'chino-shorts': [0.6, 1.5, 'tailored'], 'pleated-shorts': [0.6, 1.7, 'tailored'], 'peak-blazer': [2.6, 3.2, 'statement tailored'], 'double-blazer': [2.8, 3.4, 'tailored'], 'zip-jacket': [3, 3.1, 'statement tailored'],
  'slim-trousers': [2.3, 3, 'tailored'], 'double-trousers': [2.4, 3.2, 'tailored'], 'zip-suit-trousers': [2.4, 3, 'tailored'], 'suede-trucker': [3, 1.9, ''], 'chore-jacket': [2.8, 1.5, 'playful'], 'racing-bomber': [3.4, 2, 'statement'],
  'biker-jacket': [3.2, 2.1, 'statement'], 'cloud-puffer': [4.9, 1.9, 'statement playful'], 'swirl-shirt': [1.2, 2.5, 'statement romantic'], 'court-sneakers': [1, 1.7, ''], 'low-tops': [1, 1.2, ''], 'retro-sneakers': [1, 1.2, 'playful'],
  'trail-runners': [1.1, 0.9, 'playful'], 'suede-sneakers': [1, 1.3, 'playful'], 'stripe-sneakers': [1, 1.3, ''], 'penny-loafers': [1, 2.7, 'tailored'], 'bit-loafers': [1, 2.9, 'tailored'], 'derby-shoes': [1.1, 3.2, 'tailored'],
  'chelsea-boots': [1.6, 2.8, 'boots tailored'], 'lug-boots': [2, 1.9, 'boots statement'], 'slide-sandals': [0.2, 0.8, 'open'], 'fisherman-sandals': [0.3, 1.3, 'open'], 'sling-bag': [0, 1.8, 'playful'], 'box-chain': [0, 2.3, ''],
  'steel-watch': [0, 2.6, 'tailored'], 'cord-bracelet': [0, 1.8, 'playful'], 'dress-belt': [0, 2.5, 'tailored'],
  'stitch-cap': [0.4, 1.1, 'playful'], 'rib-beanie': [1.2, 1.2, 'playful'], 'newsboy-cap': [0.8, 2.1, 'playful'], 'felt-fedora': [0.7, 2.8, 'statement tailored'],
  'curb-chain': [0, 2.3, 'statement'], 'facet-pendant': [0, 2.5, 'statement'], 'dial-watch': [0, 2.9, 'tailored'], 'square-belt': [0, 2.7, 'tailored'], 'brass-belt': [0, 2.3, 'statement'],
  'crossbody-bag': [0, 2.2, 'tailored'], 'leather-briefcase': [0, 2.9, 'tailored'], 'quilted-duffel': [0, 2, 'statement playful'],
}
// What a fabric does to the warmth and to how dressy it is.
const CLOTH = {
  cotton: [1, 0], linen: [0.7, -0.1], denim: [1.05, -0.3], silk: [0.9, 0.3], wool: [1.25, 0.1], knit: [1.2, -0.2], leather: [1.05, 0],
  metal: [1, 0.2], enamel: [1, 0], sheer: [0.6, 0], opaque: [1, 0],
}
// How much of the picture each kind of piece takes up.
const AREA = { dress: 4, outer: 3, bottom: 2.4, top: 2, vest: 1.6, shoes: 1, bag: 0.8, legwear: 0.8, scarf: 0.6, hat: 0.6 }
const SMALL = ['hat', 'glasses', 'necklace', 'bracelet', 'gloves', 'belt', 'scarf']
// How much warmth suits the weather, from and to.
const WARMTH = { hot: [0.5, 3.3], warm: [1.8, 5.2], mild: [5, 8.8], cool: [8.2, 12.5], cold: [11, 18] }

/* ---------- colors ---------- */

// fit: how well the colors sit together.
export const SCHEMES = {
  neutral: { name: 'All neutrals', fit: 0.8 },
  one: { name: 'One color', fit: 1 },
  accent: { name: 'One accent', fit: 1 },
  near: { name: 'Neighbors', fit: 1 },
  opposite: { name: 'Opposites', fit: 0.95 },
  contrast: { name: 'Contrast', fit: 0.78 },
  triad: { name: 'Three-way', fit: 0.85 },
  mix: { name: 'Many colors', fit: 0.45 },
}
const gap = (a, b) => Math.abs(((a - b + 540) % 360) - 180)
// Metals, denim blue and earth tones go with everything, and so do black and white.
function isNeutral({ color, shade, fabric }) {
  const { h, c } = swatch(color)
  return fabric === 'metal' || c <= 0.075 || (c <= 0.095 && h >= 45 && h <= 95) || shade > 88 || shade < 5
}
// Pieces of about the same hue, together. The largest comes first.
function huesOf(pieces) {
  const hues = []
  for (const p of pieces.filter((q) => !q.neutral)) {
    const near = hues.find(([o]) => gap(o.hue, p.hue) <= 35)
    if (near) near.push(p)
    else hues.push([p])
  }
  return hues
}
function schemeOf(pieces) {
  const hues = huesOf(pieces).map(([p]) => p.hue)
  const gaps = hues.flatMap((a, i) => hues.slice(i + 1).map((b) => gap(a, b)))
  if (!hues.length) return 'neutral'
  if (hues.length === 1) return pieces.some((p) => p.neutral) ? 'accent' : 'one'
  if (Math.max(...gaps) <= 80) return 'near'
  if (hues.length === 2) return gaps[0] >= 115 ? 'opposite' : 'contrast'
  return hues.length === 3 && Math.min(...gaps) >= 75 ? 'triad' : 'mix'
}

/* ---------- reading a look ---------- */

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))

// by: the piece that does most of the work.
const largest = (r, test) => r.pieces.find(test)
export const MOODS = {
  strong: { name: 'Sure', by: (r) => largest(r, (p) => p.is.has('tailored')) },
  soft: { name: 'Soft', by: (r) => largest(r, (p) => p.is.has('romantic') || ['silk', 'knit', 'wool'].includes(p.look.fabric)) },
  bold: { name: 'Bold', by: (r) => r.statements[0] ?? largest(r, (p) => p.vivid > 0.5) },
  calm: { name: 'Calm', by: () => null },
  play: { name: 'Playful', by: (r) => largest(r, (p) => p.look.print !== 'plain') ?? largest(r, (p) => p.is.has('playful')) },
  polish: { name: 'Polished', by: (r) => r.has('bag') ?? largest(r, (p) => ['necklace', 'bracelet', 'belt'].includes(p.slot)) },
}

function read(card) {
  // Earrings are for the player's own pleasure so far: they cost and earn nothing.
  const pieces = Object.values(card.worn).filter((id) => ITEMS.get(id).slot !== 'earrings').map((id) => {
    const it = ITEMS.get(id)
    const look = card.looks[id]
    const [warm, dressy, notes] = FACTS[id] ?? [it.slot === 'outer' ? 3 : 1, 2, '']
    const [keeps, lifts] = CLOTH[look.fabric] ?? [1, 0]
    const { h, c } = swatch(look.color)
    const neutral = isNeutral(look)
    return {
      id, look, item: it, slot: it.slot, name: it.name.toLowerCase(), hue: h, neutral, area: AREA[it.slot] ?? 0.4, small: SMALL.includes(it.slot),
      warm: warm * keeps, dressy: clamp(dressy + lifts, 0, 4), is: new Set(notes.split(' ')),
      vivid: neutral ? 0 : clamp((c * (1 - Math.abs(look.shade - 50) / 75)) / 0.19),
      recolored: look.color !== it.color || Math.abs(look.shade - it.shade) > 12,
      own: look.color !== it.color || Math.abs(look.shade - it.shade) > 12 || look.fabric !== it.fabrics[0] || look.print !== (it.print ?? 'plain'),
    }
  }).sort((a, b) => b.area - a.area)
  const area = pieces.reduce((t, p) => t + p.area, 0) || 1
  const share = (of) => pieces.reduce((t, p) => t + p.area * +of(p), 0) / area
  const has = (slot) => pieces.find((p) => p.slot === slot)
  const count = (test) => pieces.filter(test).length
  const big = pieces.filter((p) => p.area >= 2)
  const scheme = schemeOf(pieces)
  const prints = [...new Set(pieces.filter((p) => p.look.print !== 'plain').map((p) => p.look.print))]
  const spread = big.length > 1 ? Math.max(...big.map((p) => p.look.shade)) - Math.min(...big.map((p) => p.look.shade)) : 0
  const statements = pieces.filter((p) => p.is.has('statement'))
  const extras = count((p) => p.small)
  const dressy = share((p) => p.dressy)
  const missing = [!has('dress') && !has('top') && !has('vest') && 'a top', !has('dress') && !has('bottom') && 'a bottom', !has('shoes') && 'shoes'].filter(Boolean)
  const bright = share((p) => p.vivid)
  const moods = {
    strong: 0.6 * share((p) => p.is.has('tailored')) + 0.3 * share((p) => p.look.shade > 60) + (spread > 35 ? 0.15 : 0) + 0.15 * +!!pieces.find((p) => p.is.has('thin') || p.is.has('heel')) + 0.12 * share((p) => p.look.fabric === 'leather'),
    soft: 0.5 * share((p) => p.is.has('romantic')) + 0.35 * share((p) => p.look.shade < 42) + 0.3 * share((p) => ['silk', 'knit', 'wool'].includes(p.look.fabric)),
    bold: 0.55 * bright + 0.3 * Math.min(2, statements.length) + (prints.length ? 0.15 : 0),
    calm: 1.05 - 0.6 * bright - 0.12 * statements.length - 0.15 * prints.length - (scheme === 'mix' ? 0.3 : 0) - 0.1 * Math.max(0, extras - 2),
    play: 0.6 * share((p) => p.is.has('playful')) + (prints.length ? 0.35 : 0) + 0.5 * bright,
    polish: 0.55 * clamp((dressy - 1) / 2) + (has('bag') ? 0.15 : 0) + (extras >= 1 && extras <= 3 ? 0.15 : 0) + 0.15 * SCHEMES[scheme].fit,
  }
  for (const id of Object.keys(moods)) moods[id] = pieces.length ? clamp(moods[id]) : 0
  return { him: isHim(card.who), pieces, has, share, count, scheme, prints, spread, statements, extras, dressy, missing, bright, moods, hues: huesOf(pieces), warm: pieces.reduce((t, p) => t + p.warm, 0), cloth: [...new Set(pieces.map((p) => p.look.fabric))] }
}

/* ---------- what the place asks for ---------- */

const thin = (r) => r.has('shoes')?.is.has('thin')
// The words for these are in stylist.js, under the same names.
const RULES = {
  tailored: (r) => r.pieces.some((p) => p.area >= 2 && p.is.has('tailored')),
  long: (r) => r.pieces.some((p) => p.is.has('long')),
  grass: (r) => !thin(r),
  notwhite: (r) => !r.pieces.some((p) => p.area >= 3 && p.look.shade < 12 && p.look.print === 'plain'),
  bag: (r) => r.has('bag'),
  statement: (r) => r.statements.length || r.bright > 0.55,
  easy: (r) => !thin(r),
  walk: (r) => r.has('shoes') && !r.has('shoes').is.has('thin') && !r.has('shoes').is.has('open') && (!r.has('shoes').is.has('heel') || r.has('shoes').is.has('boots')),
  stand: (r) => !thin(r),
  plain: (r) => !r.pieces.some((p) => p.area >= 2 && p.look.print !== 'plain'),
}

// The same rule in menswear, where it asks for something else.
const HIS = {
  long: (r) => !!(r.has('outer')?.item.suit && r.has('bottom')?.item.suit),
}
const ruleOf = (id, r) => (r.him && HIS[id]) || RULES[id]

/* ---------- the four marks ---------- */

// Each judge gives { good, rule, issues }. good: the best thing about it, as
// [key, detail]. rule: the key of a lesson for real life. An issue is [cost, key,
// detail]. stylist.js has the words for every key. Costs are shares of the mark,
// and what is left of 1 becomes the points.
const BRIMS = ['wide-brim-hat', 'sun-hat', 'bucket-hat', 'ball-cap', 'stitch-cap', 'newsboy-cap', 'felt-fedora']
function weather(r, w) {
  const [lo, hi] = WARMTH[w.feel]
  const issues = []
  const add = (...issue) => issues.push(issue)
  const legs = r.has('legwear')?.is.has('playful') === false || r.pieces.some((p) => p.is.has('boots') && p.id !== 'ankle-boots') || (r.has('bottom') && r.has('bottom').warm > 2) || r.pieces.some((p) => p.is.has('long'))
  if (r.warm < lo) add((lo - r.warm) / (lo * 0.75 + 1.5), !r.has('outer') ? 'light' : !legs ? 'legs' : 'thinner')
  // A coat can come off again, so its warmth counts for less. In rain and snow it stays.
  const coat = r.has('outer')
  const wet = w.rain || w.snow
  const most = r.pieces.filter((p) => p !== coat).sort((a, b) => b.warm - a.warm)[0]
  const under = Math.max(0, r.warm - (coat?.warm ?? 0) - hi)
  if (r.warm > hi) add(Math.min(0.6, (under + 0.4 * (r.warm - hi - under)) / 6), 'heat', { coat, wet, most })
  const shoes = r.has('shoes')
  if (w.rain) {
    if (shoes?.is.has('open')) add(0.22, 'wetfeet')
    if (!coat) add(0.2, 'nocoat')
    const silk = r.pieces.find((p) => ['outer', 'shoes', 'bag', 'hat'].includes(p.slot) && p.look.fabric === 'silk')
    if (silk) add(0.12, 'wetsilk', silk)
  }
  if (w.snow && !shoes?.is.has('boots')) add(0.25, 'snow')
  if (w.sun && !BRIMS.includes(r.has('hat')?.id) && !r.pieces.some((p) => p.is.has('shades'))) add(0.12, 'sun')
  if (w.wind && ['wide-brim-hat', 'sun-hat', 'felt-fedora'].includes(r.has('hat')?.id)) add(0.12, 'gust')
  const hot = ['hot', 'warm'].includes(w.feel)
  const heavy = hot && r.pieces.find((p) => p.area >= 2 && ['wool', 'knit', 'leather'].includes(p.look.fabric))
  if (heavy) add(w.feel === 'hot' ? 0.2 : 0.1, 'heavy', heavy)
  const layers = [...r.pieces].filter((p) => p.warm >= 1).sort((a, b) => b.warm - a.warm).slice(0, 2)
  const right = r.warm >= lo && r.warm <= hi
  return {
    issues,
    good: right ? (hot ? ['cool'] : layers.length && w.feel !== 'mild' ? ['layers', layers] : ['mild']) : w.rain && coat ? ['coat', coat] : null,
    rule: wet || ['cool', 'cold'].includes(w.feel) ? 'layers' : hot ? 'hot' : 'mild',
  }
}

function event(r, c, asks) {
  const [lo, hi] = c.dress
  const off = r.pieces.map((p) => ({ p, by: p.dressy < lo ? p.dressy - lo : p.dressy > hi ? p.dressy - hi : 0 })).filter((o) => Math.abs(o.by) > 0.15).sort((a, b) => Math.abs(b.by) * b.p.area - Math.abs(a.by) * a.p.area)
  const mean = off.reduce((t, { p, by }) => t + p.area * (Math.abs(by) - 0.15), 0) / r.pieces.reduce((t, p) => t + p.area, 1)
  const worst = Math.max(0, ...off.map((o) => Math.abs(o.by)))
  const met = c.rules.filter((id) => ruleOf(id, r)(r))
  const issues = c.rules.filter((id) => !met.includes(id)).map((id) => [0.2, id])
  if (off.length) {
    const low = off[0].by < 0
    issues.push([mean * 0.8 + worst * 0.14, low ? 'casual' : 'formal', { off: off.filter((o) => o.by < 0 === low).slice(0, 2).map((o) => o.p), slight: worst < 0.55, level: Math.round((lo + hi) / 2) }])
  }
  if (r.missing.length) issues.push([r.missing.length * 0.3, 'missing'])
  const done = asks.find((a) => a.ok(r))
  for (const a of asks) if (!a.ok(r)) issues.push([0.25, 'ask', a])
  // No praise for shoes that are not there.
  const praise = met.find((id) => r.has('shoes') || !['grass', 'easy', 'walk', 'stand'].includes(id))
  return { issues, good: done ? ['ask', done] : praise ? [praise] : off.length || r.missing.length ? null : ['level'], rule: lo + hi > 6 ? 'formal' : lo + hi > 4.4 ? 'smart' : 'casual' }
}

function goal(r, c) {
  const got = c.moods.map((id) => ({ id, v: clamp(r.moods[id] / 0.7) }))
  const point = r.statements.length === 1 || r.statements.length === 2 ? 1 : r.statements.length > 2 ? 0.45 : r.bright > 0.45 || r.prints.length === 1 ? 0.8 : 0.35
  const whole = r.missing.length ? 0.6 : 1
  const third = (0.38 / 3) * whole
  const issues = [
    ...got.map(({ id, v }) => [0.31 * whole * (1 - v), id, v]),
    [third * (1 - point), r.statements.length > 2 ? 'stars' : 'star'],
    [third * (1 - SCHEMES[r.scheme].fit), 'color'],
    r.him ? [third * 0.5 * +!(r.has('bag') || r.has('belt')), 'nobelt'] : [third * 0.5 * +!r.has('bag'), 'nobag'],
    [third * 0.5 * +!(r.extras >= 1 && r.extras <= 3), r.extras > 3 ? 'extras' : 'extra'],
  ]
  if (whole < 1) issues.push([0.4, 'unfinished'])
  const shown = got.filter((g) => (g.id === 'calm' ? g.v > 0.95 && !r.prints.length : g.v > 0.7)).map((g) => g.id)
  const by = shown.map((id) => MOODS[id].by(r)).find(Boolean)
  const told = shown.length && (MOODS[shown[0]].by(r) ? shown[0] : shown.includes('calm') ? 'calm' : shown[0])
  return { issues, good: told ? ['moods', { shown, by: told === 'calm' ? null : by, told }] : null, rule: [...got].sort((a, b) => a.v - b.v)[0].id }
}

// What the player chose and not just put on: { n, clash, designer, all }. A change
// counts if it works: when colors argue, only the leading one and the neutrals do.
// A designer piece counts as it is when it is mixed with basics, one for each basic.
function choices(r) {
  const size = (group) => group.reduce((t, p) => t + p.area, 0)
  const lead = r.hues.length ? r.hues.reduce((a, b) => (size(b) > size(a) ? b : a)) : []
  const argue = ['mix', 'contrast'].includes(r.scheme)
  const clash = r.count((p) => p.recolored && argue && !p.neutral && !lead.includes(p))
  const basics = r.count((p) => !isDesigner(p.id))
  const asMade = r.pieces.filter((p) => isDesigner(p.id) && !p.own)
  const changed = r.count((p) => p.own)
  return { n: changed - clash + Math.min(asMade.length, basics), changed, clash, designer: basics ? asMade[0] : null, all: r.pieces.length > 0 && asMade.length === r.pieces.length }
}
function creativity(r) {
  const own = choices(r)
  const levels = r.pieces.filter((p) => p.area >= 1).map((p) => p.dressy)
  const highLow = levels.length > 1 && Math.max(...levels) - Math.min(...levels) >= 0.9
  // Quiet colors count for more when the fabrics are rich.
  const colors = { neutral: 0.45 + 0.4 * clamp((r.cloth.length - 1) / 2), mix: 0.4, one: 0.85, accent: 0.8, near: 1, opposite: 1, contrast: 0.75, triad: 1 }[r.scheme]
  const whole = r.missing.length ? 0.6 : 1
  // [weight, how well, what works, what is wrong, detail]
  const parts = [
    [0.28, clamp(own.n / 4), 'own', 'own', own],
    [0.26, colors, 'hues', ['mix', 'contrast'].includes(r.scheme) ? 'hues' : r.scheme === 'neutral' ? 'quiet' : 'safe'],
    [0.2, clamp((r.cloth.length - 1) / 3), 'cloths', 'texture'],
    [0.14, r.prints.length === 1 || (r.prints.length === 2 && r.scheme !== 'mix') || r.statements.length ? 1 : 0.2, 'signature', r.prints.length > 1 ? 'prints' : 'signature'],
    [0.12, highLow ? 1 : 0.25, 'highlow', 'highlow'],
  ]
  // Of what works well, a different thing for different looks.
  const well = parts.filter(([, v]) => v >= 0.75)
  const top = well[r.pieces.reduce((t, p) => t + Math.round(p.look.shade) + p.id.length, 0) % well.length]
  const issues = parts.map(([weight, v, , key, detail]) => [weight * (1 - v) * whole, key, detail])
  if (whole < 1) issues.push([0.4, 'unfinished'])
  return { issues, good: top ? [top[2], top[4]] : null, rule: 'one' }
}

const JUDGES = { creativity: (r) => creativity(r), weather: (r, c, w) => weather(r, w), event: (r, c, w, asks) => event(r, c, asks), goal: (r, c) => goal(r, c) }

/**
 * The marks for a look: { total, look, marks: { creativity: { value, good, rule,
 * issues: [{ lost, key, detail }] }, ... } }, where value and every lost add
 * up to 25. w is one of the challenge's weathers. lately: the pieces of the player's
 * last challenges. Two or more large ones that are not among them add a little to
 * creativity (fresh), so that one winning formula does not stay the best one.
 * asks: the special requests from twists.js, which count in the event.
 */
const FRESH = 2
export function judge(card, challenge, w, lately = [], asks = []) {
  const r = read(card)
  const marks = {}
  for (const { id } of MARKS) {
    const { issues, ...found } = JUDGES[id](r, challenge, w, asks)
    const real = issues.filter(([cost]) => cost > 0.0001).sort((a, b) => b[0] - a[0])
    const cost = real.reduce((t, [c]) => t + c, 0)
    const plain = r.pieces.length ? Math.round(FULL * Math.max(0.08, clamp(1 - cost) ** STRICT)) : 0
    const tried = id === 'creativity' && lately.length && !r.missing.length && r.count((p) => p.area >= 0.8 && !lately.includes(p.id)) >= 2
    const value = tried ? Math.min(FULL, plain + FRESH) : plain
    // Share out the lost points in whole numbers that add up.
    let [left, rest] = [FULL - value, cost]
    const shared = real.map(([c, key, detail]) => {
      const lost = rest > 0 ? Math.round((left * c) / rest) : 0
      left -= lost
      rest -= c
      return { lost, key, detail }
    })
    marks[id] = { ...found, fresh: value - plain, value, issues: shared.filter((x) => x.lost > 0) }
  }
  return { marks, look: r, total: MARKS.reduce((t, { id }) => t + marks[id].value, 0) }
}

/** Whether a look does what was asked. */
export const does = (card, ask) => ask.ok(read(card))
/** How dressy a piece is by itself, or -1 if it is wrong for this place or weather. */
export function dressyOf(id, c, w) {
  const [warm, dressy, notes] = FACTS[id] ?? [1, 2, '']
  const is = notes.split(' ')
  const shoe = ITEMS.get(id).slot === 'shoes'
  const thin = is.includes('thin') && c.rules.some((x) => ['grass', 'easy', 'stand'].includes(x))
  const far = shoe && c.rules.includes('walk') && (is.includes('open') || is.includes('thin') || (is.includes('heel') && !is.includes('boots')))
  const hot = ['hot', 'warm'].includes(w.feel) && warm > 2.4
  const wet = shoe && ((w.rain && is.includes('open')) || (w.snow && !is.includes('boots')))
  return thin || far || hot || wet ? -1 : dressy
}

/** How dressy a look is, from 0 to 4, and how warm. */
export const measure = (card) => { const { dressy, warm } = read(card); return { dressy, warm } }

/** A look in four words, for its card. */
export function traits(card) {
  const r = read(card)
  const mood = Object.entries(r.moods).reduce((a, b) => (b[1] > a[1] ? b : a))[0]
  return [
    ['Weather', r.warm < 3.5 ? 'Hot' : r.warm < 6 ? 'Warm' : r.warm < 9 ? 'Mild' : r.warm < 13 ? 'Cool' : 'Cold'],
    ['Dress', ['Relaxed', 'Casual', 'Smart', 'Dressy', 'Black tie'][Math.round(r.dressy)]],
    ['Mood', MOODS[mood].name],
    ['Color', SCHEMES[r.scheme].name],
  ]
}

/* ---------- the rival ---------- */

const any = (from) => from[Math.floor(Math.random() * from.length)]
const NEUTRALS = [['Grey', 92], ['Grey', 6], ['Stone', 14], ['Sand', 28], ['Camel', 48], ['Cocoa', 70], ['Slate', 60]]
const LEADS = ['Red', 'Tomato', 'Orange', 'Mustard', 'Emerald', 'Teal', 'Azure', 'Cobalt', 'Violet', 'Magenta', 'Rose', 'Clay', 'Olive']

/** An outfit from everything the player could wear, in colors that were chosen together: { worn, looks }. */
export function houseLook(him = false, only = null) {
  const by = (slot) => any([...ITEMS.values()].filter((it) => it.slot === slot && isOpen(it.id) && fits(it.id, him))).id
  const chances = him ? { outer: 0.65, bag: 0.4, necklace: 0.25, bracelet: 0.5, hat: 0.15, glasses: 0.2, belt: 0.2 } : { outer: 0.55, bag: 0.8, necklace: 0.3, bracelet: 0.2, hat: 0.2, glasses: 0.2, scarf: 0.15, legwear: 0.2, belt: 0.15, gloves: 0.08 }
  const must = only && ITEMS.get(only).slot
  const slots = [...(!him && !['top', 'bottom'].includes(must) && Math.random() < 0.4 ? ['dress'] : ['top', 'bottom']), 'shoes', ...Object.entries(chances).filter(([s, chance]) => s === must || Math.random() < chance).map(([s]) => s)]
  const worn = Object.fromEntries(slots.map((s) => [s, s === must ? only : by(s)]))
  const lead = any(LEADS)
  const second = Math.random() < 0.5 ? lead : any(LEADS)
  const [ground, other] = [any(NEUTRALS), any(NEUTRALS)]
  const star = any(slots.filter((s) => ['dress', 'top', 'bottom', 'outer'].includes(s)))
  const printed = Math.random() < 0.3 ? any(slots.filter((s) => s !== star)) : null
  const looks = Object.fromEntries(slots.map((s) => {
    const it = ITEMS.get(worn[s])
    const kept = ['necklace', 'bracelet', 'glasses'].includes(s)
    const [color, shade] = it.ways ? any(it.ways).slice(1) : kept ? [it.color, it.shade] : s === star ? [lead, 38 + Math.floor(Math.random() * 30)] : ['shoes', 'bag', 'scarf', 'hat'].includes(s) && Math.random() < 0.4 ? [second, 52] : any([ground, ground, other])
    return [worn[s], { color, shade, fabric: any(it.fabrics), print: s === printed && it.printable ? any(['leopard', 'dots', 'stripes', 'check', 'floral']) : 'plain', over: it.opens && Math.random() < 0.4 ? !it.over : !!it.over }]
  }))
  return { worn, looks }
}
/** The best of a few outfits for this challenge. */
export function rivalLook(challenge, w, tries, him = false, asks = []) {
  const who = him ? 'him-curls' : 'copper' // only for the rules of that side
  // The rival got the same requests, and nearly always does them.
  const only = asks.find((a) => a.only)?.only
  const looks = []
  for (let i = 0; i < 300 && looks.length < tries; i++) {
    const look = houseLook(him, only)
    if (i > 280 || asks.every((a) => a.ok(read({ who, ...look })))) looks.push(look)
  }
  return looks.map((look) => ({ look, total: judge({ who, ...look }, challenge, w, [], asks).total })).reduce((a, b) => (b.total > a.total ? b : a)).look
}
/** Pieces without facts, for checking after adding some. */
export const unknown = () => [...CLOSET, ...CLOSET_MEN].flatMap((c) => c.groups.flatMap((g) => g.items)).map((it) => it.id).filter((id) => !FACTS[id])
