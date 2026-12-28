// How a look is judged for a challenge: four marks out of 25. Every point that is
// lost has a reason, and every reason can be explained and put right, in the
// voice of a stylist who teaches. No pictures here, so it can be tuned alone.
import { CLOSET, CLOSET_MEN, CONFLICTS, FABRICS, fits, isHim, ITEMS, PRINTS } from './catalog.js'
import { colorName, swatch } from './color.js'
import { isOpen } from './designer.js'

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
  'crop-jacket': [2.4, 1.8, 'playful'], bomber: [2.8, 1.3, 'playful'], 'faux-fur': [4.5, 2.6, 'statement playful'], blazer: [2.5, 2.6, 'tailored'], 'power-blazer': [2.5, 2.8, 'statement tailored'],
  trench: [3.4, 2.5, 'tailored'], 'wool-coat': [5, 2.5, 'tailored'], duster: [1.5, 2.1, 'romantic'], cape: [4, 3, 'statement'], cardigan: [2.8, 1.7, 'romantic'],
  'quilted-coat': [5, 3.2, 'statement tailored'], 'puffer-vest': [4.2, 1.8, 'statement playful'], 'rib-capelet': [2.8, 2.7, 'statement'], 'two-tone-blazer': [2.6, 3.1, 'statement tailored'],
  'cape-trench': [3.2, 2.7, 'statement tailored'], 'knit-cape-dress': [3.4, 2.9, 'statement romantic'], 'goddess-gown': [2.2, 3.9, 'statement romantic long'], 'draped-gown': [1.9, 3.5, 'statement romantic'],
  'wrap-trousers': [2.4, 2.6, 'tailored'], 'column-trousers': [2.4, 2.7, 'tailored'], 'knit-boots': [2.4, 2.4, 'heel boots statement'], 'wrap-boots': [2.7, 2.5, 'heel boots statement'],
  'pyramid-bag': [0, 2.8, 'statement tailored'], 'envelope-clutch': [0, 3.6, 'statement'], satchel: [0, 2.5, 'tailored'], 'mini-bag': [0, 2.7, 'tailored'], 'pouch-bag': [0, 2.8, 'statement'], 'facet-bag': [0, 3.1, 'statement'], 'flap-bag': [0, 2.6, 'tailored'],
  'low-sneakers': [1, 1, ''], 'chunky-sneakers': [1, 0.9, 'playful'], 'ballet-flats': [0.6, 2, 'romantic'], loafers: [1, 2.3, 'tailored'],
  'pointed-heels': [0.5, 3, 'thin tailored'], 'strappy-heels': [0.2, 3.1, 'thin open romantic'], 'platform-heels': [0.4, 2.6, 'heel statement playful'], 'slingback-heels': [0.3, 2.9, 'thin open romantic'], 'lace-up-heels': [0.2, 2.9, 'thin open statement romantic'], 'ball-heels': [0.3, 2.7, 'heel open statement'],
  'ankle-boots': [1.6, 2.1, 'heel boots tailored'], 'knee-boots': [2.2, 2.2, 'heel boots tailored'], 'thigh-boots': [2.8, 2.5, 'heel boots statement'],
  'top-handle-bag': [0, 2.6, 'tailored'], 'chain-bag': [0, 2.8, ''], 'crescent-bag': [0, 2.1, 'playful'], 'box-clutch': [0, 3.3, 'statement'], 'bucket-bag': [0, 1.9, 'romantic'], 'shoulder-bag': [0, 2, ''], 'canvas-tote': [0, 1.1, ''],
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
const AREA = { dress: 4, outer: 3, bottom: 2.4, top: 2, shoes: 1, bag: 0.8, legwear: 0.8, scarf: 0.6, hat: 0.6 }
const SMALL = ['hat', 'glasses', 'necklace', 'bracelet', 'gloves', 'belt', 'scarf']
// How much warmth suits the weather, from and to.
const WARMTH = { hot: [0.5, 3.3], warm: [1.8, 5.2], mild: [5, 8.8], cool: [8.2, 12.5], cold: [11, 18] }

/* ---------- colors ---------- */

// why: the color theory. use: how to use it with real clothes.
export const SCHEMES = {
  neutral: { name: 'All neutrals', fit: 0.8, why: 'Black, white, grey, denim, and earth tones have so little color that they never clash. With no color to look at, the eye goes to shape and texture instead.', use: 'Wearing all neutrals? Mix something matte, something shiny, and something rough, or it can look flat.' },
  one: { name: 'One color', fit: 1, why: 'One color from head to toe is called monochromatic. Nothing cuts the outline in half, so the eye travels straight up to your face.', use: 'Want to look taller or calmer? Wear one color in light and dark shades.' },
  accent: { name: 'One accent', fit: 1, why: 'Quiet neutrals and a single color. The eye always goes to the brightest spot first, so you decide what people notice.', use: 'Put the accent where you want attention: a scarf brings it to your face, a shoe takes it to your walk.' },
  near: { name: 'Neighbors', fit: 1, why: 'These colors sit side by side on the color wheel, which is called analogous. They share a base color, so they blend the way leaves or a sunset do.', use: 'Unsure what goes with a favorite color? Take one step either way on the color wheel.' },
  opposite: { name: 'Opposites', fit: 0.95, why: 'These colors face each other on the color wheel, which is called complementary. Each makes the other look brighter, so the outfit has energy.', use: 'Wear opposites in unequal amounts. Mostly one and a touch of the other looks chosen, while half and half can look like a uniform.' },
  contrast: { name: 'Contrast', fit: 0.78, why: 'These two colors are too far apart to blend and too close to spark. The eye jumps between them.', use: 'When two colors argue, let one take most of the outfit and shrink the other to a shoe or a bag.' },
  triad: { name: 'Three-way', fit: 0.85, why: 'Three colors spread evenly around the color wheel, which is called a triad. It is lively, and it needs a clear leader.', use: 'Borrow a rule from interior design: about 60% main color, 30% second color, 10% accent.' },
  mix: { name: 'Many colors', fit: 0.45, why: 'Several colors ask for attention at once, so the eye finds no place to rest and people remember the noise, not you.', use: 'Pick your favorite color in the outfit, repeat it once, and make everything else neutral.' },
}
const gap = (a, b) => Math.abs(((a - b + 540) % 360) - 180)
// Metals, denim blue and earth tones go with everything, and so do black and white.
function isNeutral({ color, shade, fabric }) {
  const { h, c } = swatch(color)
  return fabric === 'metal' || c <= 0.075 || (c <= 0.095 && h >= 45 && h <= 95) || shade > 88 || shade < 5
}
function schemeOf(pieces) {
  const hues = []
  for (const p of pieces.filter((q) => !q.neutral)) {
    const near = hues.find((o) => gap(o, p.hue) <= 35)
    if (near === undefined) hues.push(p.hue)
  }
  const gaps = hues.flatMap((a, i) => hues.slice(i + 1).map((b) => gap(a, b)))
  if (!hues.length) return 'neutral'
  if (hues.length === 1) return pieces.some((p) => p.neutral) ? 'accent' : 'one'
  if (Math.max(...gaps) <= 80) return 'near'
  if (hues.length === 2) return gaps[0] >= 115 ? 'opposite' : 'contrast'
  return hues.length === 3 && Math.min(...gaps) >= 75 ? 'triad' : 'mix'
}

/* ---------- reading a look ---------- */

const clamp = (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v))
const list = (words) => (words.length < 2 ? words.join('') : `${words.slice(0, -1).join(', ')} and ${words.at(-1)}`)
const upper = (s) => s.slice(0, 1).toUpperCase() + s.slice(1)
const clothName = (f) => FABRICS[f].name.toLowerCase()
const names = (pieces) => list(pieces.map((p) => p.name))

// reads: how it often comes across. why: the psychology of it. off: what is
// missing. by: the piece that does the work. use: something for real life.
const largest = (r, test) => r.pieces.find(test)
export const MOODS = {
  strong: { name: 'Sure', reads: 'sure of yourself', off: 'Could look more sure of itself', by: (r) => largest(r, (p) => p.is.has('tailored')), does: 'clear lines are often read as clear decisions',
    why: 'Straight seams, a firm shoulder, and dark next to light draw clear lines, and people often read clear lines as clear decisions.', use: 'On a day you need courage, start with the piece that has the most structure and build around it.' },
  soft: { name: 'Soft', reads: 'warm and open', off: 'Could look warmer', by: (r) => largest(r, (p) => p.is.has('romantic') || ['silk', 'knit', 'wool'].includes(p.look.fabric)), does: 'soft surfaces and shapes that move look approachable',
    why: 'Knit, silk, light shades, and shapes that move look touchable, and what looks touchable often comes across as approachable.', use: 'When you want people to open up, wear something soft near your face, such as a knit or a silk scarf.' },
  bold: { name: 'Bold', reads: 'bold', off: 'Could be bolder', by: (r) => r.statements[0] ?? largest(r, (p) => p.vivid > 0.5), does: 'people remember one strong thing',
    why: 'People remember one strong thing, not ten small ones. A single brave color or shape gives them something to remember you by.', use: 'Feeling shy about a bold piece? Keep the rest quiet, and wear it at home for an hour first. It will feel like yours by the time you leave.' },
  calm: { name: 'Calm', reads: 'calm', off: 'Could look calmer', by: () => null, does: 'few colors and few extras leave the attention on you',
    why: 'Every bright color, print, and extra asks for a look. With fewer of them, attention settles on your face and your words.', use: 'When you will be the one talking, keep the brightest thing in the outfit close to your face.' },
  play: { name: 'Playful', reads: 'playful', off: 'Could be more playful', by: (r) => largest(r, (p) => p.look.print !== 'plain') ?? largest(r, (p) => p.is.has('playful')), does: 'a little surprise invites people to talk to you',
    why: 'A print, a bright color, or an unexpected shape is a small surprise. It gives people an easy reason to smile and start talking.', use: 'Wear one conversation starter to a party. It does half the introductions for you.' },
  polish: { name: 'Polished', reads: 'polished', off: 'Could look more finished', by: (r) => r.has('bag') ?? largest(r, (p) => ['necklace', 'bracelet', 'belt'].includes(p.slot)), does: 'finishing touches show that you thought it through',
    why: 'Shoes, a bag, and one piece of jewelry are small, but people read them as care, and care is often taken for competence.', use: 'Before you leave, check three things: shoes, bag, one extra. That is what turns clothes into an outfit.' },
}

function read(card) {
  const pieces = Object.values(card.worn).map((id) => {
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
  const missing = [!has('dress') && !has('top') && 'a top', !has('dress') && !has('bottom') && 'a bottom', !has('shoes') && 'shoes'].filter(Boolean)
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
  return { him: isHim(card.who), pieces, has, share, count, scheme, prints, spread, statements, extras, dressy, missing, bright, moods, warm: pieces.reduce((t, p) => t + p.warm, 0), cloth: [...new Set(pieces.map((p) => p.look.fabric))] }
}

/* ---------- what the place asks for ---------- */

const thin = (r) => r.has('shoes')?.is.has('thin')
// yes: what works. off: the short reason for lost points. why: the lesson.
const RULES = {
  tailored: { ok: (r) => r.pieces.some((p) => p.area >= 2 && p.is.has('tailored')), yes: 'You brought a tailored piece, and that sharp line speaks before you do.', off: 'No tailored piece', why: 'Tailoring means shoulders and seams that hold their own shape. It makes everything around it look more deliberate.', no: 'Add one tailored piece, such as a blazer, a button shirt, or pleated trousers.' },
  long: { ok: (r) => r.pieces.some((p) => p.is.has('long')), yes: 'A floor-length hem is exactly what black tie asks for.', off: 'No long hem for black tie', why: 'Black tie is a promise to the host that you made an effort. For a dress, the long hem is the clearest sign of it.', no: 'Black tie usually means a long dress.' },
  grass: { ok: (r) => !thin(r), yes: 'These shoes will stay on top of the lawn, so you can move and enjoy yourself.', off: 'Thin heels on grass', why: 'A thin heel puts your weight on a tiny point, and it sinks into grass. You would spend the party on tiptoe.', no: 'Try flats, a block heel, or boots.' },
  notwhite: { ok: (r) => !r.pieces.some((p) => p.area >= 3 && p.look.shade < 12 && p.look.print === 'plain'), yes: 'You left white to the couple. That is good manners in cloth.', off: 'White at a wedding', why: 'At many weddings white belongs to the couple. In photos, even a pale cream can look white.', no: 'Choose a color for the largest piece.' },
  bag: { ok: (r) => r.has('bag'), yes: 'You have a bag for what you need to carry, so your hands are free.', off: 'Nothing to carry things in', why: 'Full hands make anyone look rushed. A bag lets you arrive with your hands free and your shoulders down.', no: 'Add a bag.' },
  statement: { ok: (r) => r.statements.length || r.bright > 0.55, yes: 'There is something here to remember you by.', off: 'Nothing to remember it by', why: 'In a full room, people keep one picture of you. A strong shape, big jewelry, or one brave color decides which picture that is.', no: 'Add one statement piece.' },
  easy: { ok: (r) => !thin(r), yes: 'You can say yes to anything in these shoes.', off: 'Thin heels are hard work here', why: 'You look at ease when you are at ease. If you are watching your step, everyone can see it.', no: 'Try flats or boots.' },
  walk: { ok: (r) => r.has('shoes') && !r.has('shoes').is.has('thin') && !r.has('shoes').is.has('open') && (!r.has('shoes').is.has('heel') || r.has('shoes').is.has('boots')), yes: 'You can walk far in these shoes, and a steady walk looks confident.', off: 'Hard shoes for a long walk', why: 'Sore feet change your walk, your posture, and your mood. A closed shoe with a steady base protects all three.', no: 'Try sneakers, loafers, flats, or boots.' },
  stand: { ok: (r) => !thin(r), yes: 'You can stand all night in these shoes.', off: 'Thin heels for three hours', why: 'Standing still is harder on your feet than walking. A wider heel spreads your weight.', no: 'Boots or a platform are kinder.' },
  plain: { ok: (r) => !r.pieces.some((p) => p.area >= 2 && p.look.print !== 'plain'), yes: 'Plain color stays clear from the last row, so people watch you and not your clothes.', off: 'A busy print on a big screen', why: 'Fine prints can flicker on camera, and from far away they blur. Blocks of plain color stay clear.', no: 'Choose plain colors for the large pieces.' },
}

// The same rule in menswear, where it asks for something else.
const HIS = {
  long: { ok: (r) => !!(r.has('outer')?.item.suit && r.has('bottom')?.item.suit), yes: 'A suit from shoulder to hem is what black tie asks of you.', off: 'No suit for black tie', why: 'Black tie is a promise to the host that you made an effort. In menswear, a jacket and trousers that belong together are the clearest sign of it.', no: 'Wear a suit jacket with suit trousers, in one dark color.' },
  tailored: { ...RULES.tailored, no: 'Add one tailored piece, such as a suit jacket, a crisp shirt, or pleated trousers.' },
}
const ruleOf = (id, r) => (r.him && HIS[id]) || RULES[id]

/* ---------- the four marks ---------- */

// Each judge gives { good, rule, issues }. good: what works. rule: something to
// use in real life. An issue is [cost, short reason, why it matters, what to do].
// Costs are shares of the mark, and what is left of 1 becomes the points.
const LAYERS = 'Layer up in threes: something thin on the skin, something warm over it, and something that stops wind and rain on top.'
const BRIMS = ['wide-brim-hat', 'sun-hat', 'bucket-hat', 'ball-cap', 'stitch-cap', 'newsboy-cap', 'felt-fedora']
function weather(r, w) {
  const [lo, hi] = WARMTH[w.feel]
  const issues = []
  const add = (...issue) => issues.push(issue)
  const legs = r.has('legwear')?.is.has('playful') === false || r.pieces.some((p) => p.is.has('boots') && p.id !== 'ankle-boots') || (r.has('bottom') && r.has('bottom').warm > 2) || r.pieces.some((p) => p.is.has('long'))
  if (r.warm < lo) {
    const cost = (lo - r.warm) / (lo * 0.75 + 1.5)
    if (!r.has('outer')) add(cost, `Too light for ${w.temp}`, 'Layers keep you warm by trapping air between them, so two light pieces can beat one thick one. When you are cold, your shoulders creep up, and that hides your confidence.', 'Add a coat or jacket.')
    else if (!legs) add(cost, `Bare legs at ${w.temp}`, 'A coat cannot make up for bare legs. When half of you is cold, all of you feels cold.', 'Add tights, trousers, or tall boots.')
    else add(cost, `A little cold for ${w.temp}`, 'Wool and knit are full of tiny air pockets that hold your warmth. Smooth cotton and silk have very few.', 'Change one large piece to wool or knit.')
  }
  // A coat can come off again, so its warmth counts for less. In rain and snow it stays.
  const coat = r.has('outer')
  const wet = w.rain || w.snow
  const most = r.pieces.filter((p) => p !== coat).sort((a, b) => b.warm - a.warm)[0]
  const under = Math.max(0, r.warm - (coat?.warm ?? 0) - hi)
  const over = Math.min(0.6, (under + 0.4 * (r.warm - hi - under)) / 6)
  if (r.warm > hi) add(over, `Too warm for ${w.temp}`, 'When you are too hot you tug at your clothes, and people notice that before they notice the outfit.', coat && wet && most ? `Keep the ${coat.name} for the ${w.rain ? 'rain' : 'snow'}, and wear something lighter than the ${most.name}.` : coat ? `Leave off the ${coat.name}, or choose a lighter one.` : 'Choose linen, cotton, or silk.')
  const shoes = r.has('shoes')
  if (w.rain) {
    if (shoes?.is.has('open')) add(0.22, 'Open shoes in the rain', 'Wet feet stay cold for hours, and wet leather loses its shape. A closed shoe looks after you and itself.', 'Try boots or loafers.')
    if (!coat) add(0.2, 'No coat for the rain', 'A coat is the first thing people see on a rainy day, so let it be part of the outfit and not an afterthought.', 'Add a trench or a jacket.')
    const silk = r.pieces.find((p) => ['outer', 'shoes', 'bag', 'hat'].includes(p.slot) && p.look.fabric === 'silk')
    if (silk) add(0.12, `Silk ${silk.name} in the rain`, 'Water can leave rings on silk that do not come out easily.', `Make the ${silk.name} leather or cotton.`)
  }
  if (w.snow && !shoes?.is.has('boots')) add(0.25, 'No boots for the snow', 'Snow comes over the edge of a low shoe and melts there. A boot closes that gap.', 'Wear boots.')
  if (w.sun && !BRIMS.includes(r.has('hat')?.id) && !r.pieces.some((p) => p.is.has('shades'))) add(0.12, 'No shade from the sun', 'If you squint, your face looks tense. A brim or sunglasses lets it relax, and protects your skin and eyes.', 'Add a hat with a brim, or sunglasses.')
  if (w.wind && ['wide-brim-hat', 'sun-hat', 'felt-fedora'].includes(r.has('hat')?.id)) add(0.12, 'A wide brim in the wind', 'A wide brim works like a sail. You would hold on to it all day.', 'Try a beret or a head wrap.')
  const heavy = ['hot', 'warm'].includes(w.feel) && r.pieces.find((p) => p.area >= 2 && ['wool', 'knit', 'leather'].includes(p.look.fabric))
  if (heavy) add(w.feel === 'hot' ? 0.2 : 0.1, `${upper(clothName(heavy.look.fabric))} holds the heat`, 'Air has to pass through a fabric to cool you. Linen has the most open weave, so it stays comfortable even though it creases.', `Make the ${heavy.name} ${heavy.item.fabrics.find((f) => ['linen', 'cotton', 'silk'].includes(f)) ?? 'a lighter piece'}.`)
  const layers = [...r.pieces].filter((p) => p.warm >= 1).sort((a, b) => b.warm - a.warm).slice(0, 2)
  const right = r.warm >= lo && r.warm <= hi
  const hot = ['hot', 'warm'].includes(w.feel)
  return {
    issues,
    good: right ? (hot ? 'This is light enough to keep you cool, and comfort shows in how you stand.' : layers.length && w.feel !== 'mild' ? `The ${names(layers)} will keep you warm, so you can stand tall instead of hunching.` : 'This is the right weight for a mild day. You can forget about the weather and enjoy yourself.') : w.rain && coat ? `The ${coat.name} keeps the rain off, so you arrive as put together as you left.` : '',
    rule: w.rain || w.snow || ['cool', 'cold'].includes(w.feel) ? LAYERS : hot ? 'On a hot day, read the fabric label before you look at the cut. Linen, cotton, and silk let air through. Many polyesters do not.' : 'On a mild day, dress for the coldest hour you will be outside, with a top layer that looks good on and off.',
  }
}

const LEVELS = ['very relaxed', 'casual', 'smart', 'dressy', 'black tie']
function event(r, c) {
  const [lo, hi] = c.dress
  const off = r.pieces.map((p) => ({ p, by: p.dressy < lo ? p.dressy - lo : p.dressy > hi ? p.dressy - hi : 0 })).filter((o) => Math.abs(o.by) > 0.15).sort((a, b) => Math.abs(b.by) * b.p.area - Math.abs(a.by) * a.p.area)
  const mean = off.reduce((t, { p, by }) => t + p.area * (Math.abs(by) - 0.15), 0) / r.pieces.reduce((t, p) => t + p.area, 1)
  const worst = Math.max(0, ...off.map((o) => Math.abs(o.by)))
  const met = c.rules.map((id) => ruleOf(id, r)).filter((x) => x.ok(r))
  const level = LEVELS[Math.round((lo + hi) / 2)]
  const issues = c.rules.map((id) => ruleOf(id, r)).filter((x) => !x.ok(r)).map((x) => [0.2, x.off, x.why, x.no])
  if (off.length) {
    const low = off[0].by < 0
    const which = names(off.filter((o) => o.by < 0 === low).slice(0, 2).map((o) => o.p))
    issues.push(low
      ? [mean * 0.8 + worst * 0.14, `Too casual here: ${which}`, `This room is ${level}. People often read your level of dress as how much the moment matters to you, so matching it is a quiet way of showing respect.`, `Swap the ${which} for something dressier.`]
      : [mean * 0.8 + worst * 0.14, `Too dressy here: ${which}`, `This room is ${level}. When you are much dressier than everyone else, people can feel a distance before you say hello.`, `Swap the ${which} for something more relaxed.`])
  }
  if (r.missing.length) issues.push([r.missing.length * 0.3, `Not finished: no ${list(r.missing).replace(/\ba /g, '')}`, 'An outfit is judged as a whole, so a gap is the first thing the eye finds.', `Add ${list(r.missing)}.`])
  return {
    issues,
    good: met[0]?.yes ?? (off.length ? '' : `${upper(level)} is the right level for this room. You look like you belong here.`),
    rule: lo + hi > 6 ? 'For formal events, get three things right and the rest follows: the length of the hem, the quality of the fabric, and the shoes.' : lo + hi > 4.4 ? 'Not sure what to wear? Picture what people there wear on a normal day, and go one step dressier. One step shows respect. Three steps can look like a costume.' : 'For relaxed plans, let the fabric be casual and keep the fit neat. That is the difference between relaxed and careless.',
  }
}

function goal(r, c) {
  const got = c.moods.map((id) => ({ id, v: clamp(r.moods[id] / 0.7) }))
  const point = r.statements.length === 1 || r.statements.length === 2 ? 1 : r.statements.length > 2 ? 0.45 : r.bright > 0.45 || r.prints.length === 1 ? 0.8 : 0.35
  const scheme = SCHEMES[r.scheme]
  const whole = r.missing.length ? 0.6 : 1
  const third = (0.38 / 3) * whole
  const issues = [
    ...got.map(({ id, v }) => [0.31 * whole * (1 - v), MOODS[id].off, MOODS[id].why, '']),
    [third * (1 - point), r.statements.length > 2 ? `${r.statements.length} statement pieces compete` : 'No clear star', 'Think of an outfit as a photograph. It needs one focal point, and everything else is there to support it.', r.statements.length > 2 ? 'Choose one star, and make the others quiet.' : 'Add one statement piece.'],
    [third * (1 - scheme.fit), `Colors: ${scheme.name.toLowerCase()}`, scheme.why, scheme.use],
    r.him
      ? [third * 0.5 * +!(r.has('bag') || r.has('belt')), 'No belt or bag', 'A belt or a bag repeats the leather of your shoes higher up, which makes the outfit look planned.', 'Add a belt, or a bag.']
      : [third * 0.5 * +!r.has('bag'), 'No bag', 'A bag repeats a color or a texture lower down, which makes the outfit look planned.', 'Add a bag.'],
    [third * 0.5 * +!(r.extras >= 1 && r.extras <= 3), r.extras > 3 ? `${r.extras} small extras` : 'No finishing touch', r.extras > 3 ? 'Each extra pulls the eye somewhere new. Past three, they cancel each other out.' : 'One small thing near your face or wrist tells people that you finished on purpose.', r.extras > 3 ? 'Take one off.' : 'Add jewelry or a belt.'],
  ]
  if (whole < 1) issues.push([0.4, 'The look is not finished', 'Until the basics are there, people see what is missing and not what you wanted to say.', `Add ${list(r.missing)}.`])
  const shown = got.filter((g) => g.v > 0.7)
  const by = shown.map((g) => MOODS[g.id].by(r)).find(Boolean)
  const told = shown.length && (MOODS[shown[0].id].by(r) ? shown[0] : shown.find((g) => g.id === 'calm') ?? shown[0])
  return {
    issues,
    good: told ? `You come across as ${list(shown.map((g) => MOODS[g.id].reads))}.${by && told.id !== 'calm' ? ` Thank the ${by.name}: ${MOODS[told.id].does}.` : ` ${upper(MOODS[told.id].does)}.`}` : '',
    rule: MOODS[[...got].sort((a, b) => a.v - b.v)[0].id].use,
  }
}

function creativity(r) {
  const own = r.count((p) => p.own)
  const levels = r.pieces.filter((p) => p.area >= 1).map((p) => p.dressy)
  const highLow = levels.length > 1 && Math.max(...levels) - Math.min(...levels) >= 0.9
  const colors = { neutral: 0.45, mix: 0.4, one: 0.85, accent: 0.8, near: 1, opposite: 1, contrast: 0.75, triad: 1 }[r.scheme]
  const cloths = list(r.cloth.slice(0, 3).map(clothName))
  const whole = r.missing.length ? 0.6 : 1
  // [weight, how well, what works, short reason, why it matters, what to do]
  const parts = [
    [0.28, clamp(own / 4), `You changed ${own === 1 ? 'one piece' : `${own} pieces`} to suit you. That is the difference between wearing clothes and having a style.`, own ? `Only ${own} ${own === 1 ? 'piece is' : 'pieces are'} made your own` : 'Everything is as it came off the rack', 'Style is a set of choices. When you choose the color and the fabric yourself, the outfit starts to say something only you would say.', 'Tap a piece and change its color, print, or fabric.'],
    [0.26, colors, `Your colors follow a plan, ${SCHEMES[r.scheme].name.toLowerCase()}, so they look chosen.`, r.scheme === 'mix' ? 'Too many colors' : r.scheme === 'contrast' ? 'Two colors that argue' : 'Color could do more', r.scheme === 'mix' || r.scheme === 'contrast' ? SCHEMES[r.scheme].why : 'You are playing it safe with color. One more color that is related to the first adds depth without adding risk.', 'Try two neighbors or two opposites on the color wheel.'],
    [0.2, clamp((r.cloth.length - 1) / 3), `You mixed ${cloths}. Different surfaces catch the light differently, and that looks rich even in quiet colors.`, r.cloth.length === 1 ? `Everything is ${cloths}` : 'Room for more texture', 'Texture is the quiet way to look interesting. Smooth next to rough gives the eye something to discover up close.', 'Mix something smooth with something rough, such as silk with denim.'],
    [0.14, r.prints.length === 1 || (r.prints.length === 2 && r.scheme !== 'mix') || r.statements.length ? 1 : 0.2, r.statements.length ? `The ${r.statements[0].name} gives the look its own signature.` : 'The print gives the look its own signature.', r.prints.length > 1 ? 'The prints compete' : 'No print or special shape', 'One unexpected thing is enough to make an outfit yours. It works because the rest is calm.', 'Try one print or one unusual shape.'],
    [0.12, highLow ? 1 : 0.25, 'You mixed dressy with casual. It looks confident, because you are not hiding behind a dress code.', 'Everything is equally dressy', 'Stylists call it high and low: one dressy piece beside one relaxed piece. It keeps an outfit from looking like a set you bought together.', 'Mix one dressy piece with one casual piece.'],
  ]
  const top = parts.reduce((a, b) => (b[0] * b[1] > a[0] * a[1] ? b : a))
  const issues = parts.map(([weight, v, , ...words]) => [weight * (1 - v) * whole, ...words])
  if (whole < 1) issues.push([0.4, 'The look is not finished', 'Finish the basics first. Surprises work best on top of something complete.', `Add ${list(r.missing)}.`])
  return {
    issues,
    good: r.pieces.length && top[1] > 0.6 ? top[2] : '',
    rule: 'Getting dressed and it feels plain? Change just one thing: a color, a texture, or a shape. One is a signature. Three is a costume.',
  }
}

const JUDGES = { creativity: (r) => creativity(r), weather: (r, c, w) => weather(r, w), event: (r, c) => event(r, c), goal: (r, c) => goal(r, c) }

/**
 * The marks for a look: { total, scheme, marks: { creativity: { value, good, rule,
 * issues: [{ lost, label, why, fix }] }, ... } }, where value and every lost add
 * up to 25. w is one of the challenge's weathers.
 */
export function judge(card, challenge, w) {
  const r = read(card)
  const marks = {}
  for (const { id } of MARKS) {
    const { issues, ...words } = JUDGES[id](r, challenge, w)
    const real = issues.filter(([cost]) => cost > 0.0001).sort((a, b) => b[0] - a[0])
    const cost = real.reduce((t, [c]) => t + c, 0)
    const value = r.pieces.length ? Math.round(FULL * Math.max(0.08, clamp(1 - cost) ** STRICT)) : 0
    // Share out the lost points in whole numbers that add up.
    let [left, rest] = [FULL - value, cost]
    const shared = real.map(([c, label, why, fix]) => {
      const lost = rest > 0 ? Math.round((left * c) / rest) : 0
      left -= lost
      rest -= c
      return { lost, label, why, fix }
    })
    marks[id] = { ...words, value, issues: shared.filter((x) => x.lost > 0) }
  }
  return { marks, scheme: r.scheme, total: MARKS.reduce((t, { id }) => t + marks[id].value, 0) }
}

/* ---------- advice: changes that were tried on ---------- */

const asSold = (it) => ({ color: it.color, shade: it.shade, fabric: it.fabrics[0], print: it.print ?? 'plain', over: !!it.over })
const TRY_COLORS = ['Emerald', 'Red', 'Cobalt', 'Mustard', 'Rose', 'Teal', 'Orange', 'Violet', 'Azure', 'Olive']
// Every single change to a look: another piece, one more, one less, a new color, fabric or print.
function changes(card) {
  const all = []
  const put = (worn, looks, words, texture) => all.push({ card: { ...card, worn, looks }, words, texture })
  const has = Object.values(card.worn)
  const cloth = has.map((id) => card.looks[id].fabric)
  for (const it of ITEMS.values()) {
    if (has.includes(it.id) || !isOpen(it.id) || !fits(it.id, isHim(card.who))) continue
    const worn = { ...card.worn }
    const out = [it.slot, ...(CONFLICTS[it.slot] ?? [])].filter((s) => worn[s]).map((s) => { const id = worn[s]; delete worn[s]; return ITEMS.get(id).name.toLowerCase() })
    worn[it.slot] = it.id
    const name = `the ${it.name.toLowerCase()}`
    put(worn, { ...card.looks, [it.id]: asSold(it) }, out.length ? `Swap the ${list(out)} for ${name}.` : `Add ${name}.`, cloth.includes(it.fabrics[0]) ? '' : clothName(it.fabrics[0]))
  }
  for (const [slot, id] of Object.entries(card.worn)) {
    const [it, look] = [ITEMS.get(id), card.looks[id]]
    const name = it.name.toLowerCase()
    const turn = (patch, words) => put(card.worn, { ...card.looks, [id]: { ...look, ...patch } }, words)
    if (!['dress', 'top', 'bottom', 'shoes'].includes(slot)) { const { [slot]: _, ...worn } = card.worn; put(worn, card.looks, `Leave off the ${name}.`) }
    for (const f of it.fabrics) if (f !== look.fabric) turn({ fabric: f }, `Make the ${name} in ${clothName(f)}.`)
    if (it.ways) {
      for (const [way, color, shade] of it.ways) if (color !== look.color || shade !== look.shade) turn({ color, shade }, `Make the ${name} ${way.toLowerCase()}.`)
    } else if (look.fabric !== 'metal') {
      for (const color of TRY_COLORS) if (color !== look.color) turn({ color, shade: 50 }, `Make the ${name} ${color.toLowerCase()}.`)
      turn({ color: 'Grey', shade: 92 }, `Make the ${name} black.`)
      if (look.shade < 60) turn({ shade: 74 }, `Take the ${name} darker, to a deep ${colorName(look.color).toLowerCase()}.`)
      if (look.shade > 40) turn({ shade: 28 }, `Take the ${name} lighter, to a pale ${colorName(look.color).toLowerCase()}.`)
    }
    if (it.printable) for (const print of Object.keys(PRINTS)) if (print !== look.print) turn({ print }, print === 'plain' ? `Make the ${name} plain.` : `Give the ${name} a ${PRINTS[print].name.toLowerCase().replace(/s$/, '')} print.`)
  }
  return all
}
/**
 * For the biggest loss in each mark, the one change that helps most, tried on and
 * judged again: { creativity: { words, gain, mark }, ... }. gain: points on the total,
 * mark: on this mark. A mark that no single change helps is left out.
 */
export function advise(card, challenge, w) {
  const now = judge(card, challenge, w)
  const best = {}
  if (!Object.keys(card.worn).length) return best
  const used = new Set()
  const tried = changes(card).map((c) => ({ ...c, then: judge(c.card, challenge, w) }))
  for (const { id } of [...MARKS].sort((a, b) => now.marks[a.id].value - now.marks[b.id].value)) {
    const issue = now.marks[id].issues[0]
    if (!issue) continue
    let top = 0
    for (const { words, texture, then } of tried) {
      const gain = then.total - now.total
      const mark = then.marks[id].value - now.marks[id].value
      const less = issue.lost - (then.marks[id].issues.find((x) => x.label === issue.label || x.why === issue.why)?.lost ?? 0)
      // It has to help with the reason that is explained, and with the whole look.
      if (gain < 1 || mark < 1 || less < Math.max(1, issue.lost * 0.3) || used.has(words)) continue
      const score = less * 3 + mark * 2 + gain
      if (score > top) [top, best[id]] = [score, { words: id === 'creativity' && texture ? `${words} The ${texture} is a new texture here.` : words, gain, mark }]
    }
    if (best[id]) used.add(tried.find((t) => best[id].words.startsWith(t.words)).words)
  }
  return best
}

/* ---------- fit and proportion ---------- */

const LOOSE = new Set(['boxy-tee', 'crew-sweater', 'drape-top', 'wide-jeans', 'pleated-trousers', 'cargo-pants', 'wrap-trousers', 'column-trousers', 'rib-hoodie', 'slash-sweater', 'pleat-trousers', 'crease-trousers', 'pleated-midi', 'bubble-skirt', 'boxy-crew', 'camp-shirt', 'wide-pleats', 'field-cargos', 'work-trousers', 'pleated-brown'])
const SHORT = new Set(['crop-jacket', 'bomber', 'faux-fur', 'rib-capelet', 'bubble-boucle', 'quilt-puffer', 'bubble-navy', 'gloss-puffer', 'stripe-puffer', 'braid-jacket', 'suede-trucker', 'racing-bomber', 'biker-jacket', 'cloud-puffer', 'chore-jacket'])
const FULL_DRESS = new Set(['knit-cape-dress', 'balloon-mini', 'skater-dress', 'tiered-maxi', 'shirt-dress'])
/** What the shapes do together: { see, use }. It gives no points. */
export function proportion(card) {
  const { top, bottom, dress, outer, belt } = card.worn
  const name = (id) => ITEMS.get(id).name.toLowerCase()
  if (dress) return belt
    ? { see: `The ${name(belt)} marks a waist on the ${name(dress)}, so the shape reads as two clear parts.`, use: 'A dress that feels like a sack often needs a belt, not a smaller size.' }
    : FULL_DRESS.has(dress)
      ? { see: `The ${name(dress)} has its volume in one place. Keep what goes over it short or slim, so that shape stays the star.`, use: 'With a full skirt, choose a jacket that ends at the waist.' }
      : { see: `The ${name(dress)} makes one long, unbroken line from shoulder to hem.`, use: 'Check a long line from the side as well. The shoulder seam should sit at the end of your shoulder, because that is the hardest thing to alter.' }
  if (!top || !bottom) return null
  if (outer && SHORT.has(outer)) return { see: `The ${name(outer)} ends near the waist, which leaves a long, clear line below.`, use: 'Where a hem ends, the eye stops. Choose that spot on purpose.' }
  if (card.looks[top].over) return { see: `The ${name(top)} hangs over the ${name(bottom)}, which splits the outfit in half. That looks relaxed.`, use: 'Tuck in just the front and the split moves up to about one third, two thirds. Most eyes like that better than half and half.' }
  if (LOOSE.has(top) && LOOSE.has(bottom)) return { see: `The ${name(top)} and the ${name(bottom)} are both roomy. Tucking in keeps a waist, so the volume looks chosen.`, use: 'When everything is loose, show one narrow point: a wrist, an ankle, or the waist.' }
  if (LOOSE.has(top) !== LOOSE.has(bottom)) { const [wide, slim] = LOOSE.has(top) ? [top, bottom] : [bottom, top]; return { see: `You paired the roomy ${name(wide)} with the closer ${name(slim)}, and one balances the other.`, use: 'Volume on one half, a closer fit on the other. It is the easiest balance to repeat with clothes you own.' } }
  return { see: `The ${name(top)} is tucked in, so the outfit divides into about one third above and two thirds below.`, use: 'Try the rule of thirds in your mirror: tuck, then untuck, and see how the balance moves.' }
}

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
export function houseLook(him = false) {
  const by = (slot) => any([...ITEMS.values()].filter((it) => it.slot === slot && isOpen(it.id) && fits(it.id, him))).id
  const chances = him ? { outer: 0.65, bag: 0.4, necklace: 0.25, bracelet: 0.5, hat: 0.15, glasses: 0.2, belt: 0.2 } : { outer: 0.55, bag: 0.8, necklace: 0.3, bracelet: 0.2, hat: 0.2, glasses: 0.2, scarf: 0.15, legwear: 0.2, belt: 0.15, gloves: 0.08 }
  const slots = [...(!him && Math.random() < 0.4 ? ['dress'] : ['top', 'bottom']), 'shoes', ...Object.entries(chances).filter(([, chance]) => Math.random() < chance).map(([s]) => s)]
  const worn = Object.fromEntries(slots.map((s) => [s, by(s)]))
  const lead = any(LEADS)
  const second = Math.random() < 0.5 ? lead : any(LEADS)
  const [ground, other] = [any(NEUTRALS), any(NEUTRALS)]
  const star = any(slots.filter((s) => ['dress', 'top', 'bottom', 'outer'].includes(s)))
  const printed = Math.random() < 0.3 ? any(slots.filter((s) => s !== star)) : null
  const looks = Object.fromEntries(slots.map((s) => {
    const it = ITEMS.get(worn[s])
    const kept = ['necklace', 'bracelet', 'glasses'].includes(s)
    const [color, shade] = it.ways ? any(it.ways).slice(1) : kept ? [it.color, it.shade] : s === star ? [lead, 38 + Math.floor(Math.random() * 30)] : ['shoes', 'bag', 'scarf', 'hat'].includes(s) && Math.random() < 0.4 ? [second, 52] : any([ground, ground, other])
    return [worn[s], { color, shade, fabric: any(it.fabrics), print: s === printed && it.printable ? any(['leopard', 'dots', 'stripes', 'check', 'floral']) : 'plain', over: !!it.over }]
  }))
  return { worn, looks }
}
/** The best of a few outfits for this challenge. */
export function rivalLook(challenge, w, tries, him = false) {
  const who = him ? 'him-curls' : 'copper' // only for the rules of that side
  return Array.from({ length: tries }, () => houseLook(him)).map((look) => ({ look, total: judge({ who, ...look }, challenge, w).total })).reduce((a, b) => (b.total > a.total ? b : a)).look
}
/** Pieces without facts, for checking after adding some. */
export const unknown = () => [...CLOSET, ...CLOSET_MEN].flatMap((c) => c.groups.flatMap((g) => g.items)).map((it) => it.id).filter((id) => !FACTS[id])
